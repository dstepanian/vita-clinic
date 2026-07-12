"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { withUniqueRetry } from "@/lib/numbering";

export async function createLabOrder(formData: FormData) {
  const session = await requireSession();

  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? "") || session.id;
  const testTypeIds = formData.getAll("testTypeId").map(String).filter(Boolean);
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!patientId || testTypeIds.length === 0) {
    throw new Error("Ընտրեք հիվանդին և գոնե մեկ հետազոտություն");
  }

  const order = await db.labOrder.create({
    data: {
      patientId,
      doctorId,
      notes,
      results: { create: testTypeIds.map((id) => ({ testTypeId: id })) },
    },
  });

  await audit("LAB_ORDER_CREATE", {
    entity: "LabOrder",
    entityId: order.id,
    summary: `Լաբ. պատվեր, ${testTypeIds.length} հետազոտություն`,
  });

  revalidatePath("/lab");
  redirect(`/lab/${order.id}`);
}

export async function saveLabResults(orderId: string, formData: FormData) {
  await assertRole(...MODULE_ACCESS.clinical);

  const order = await db.labOrder.findUnique({
    where: { id: orderId },
    include: { results: { include: { testType: true } }, invoice: true },
  });
  if (!order) throw new Error("Պատվերը չի գտնվել");

  const updates = order.results.map((r) => {
    const value = String(formData.get(`value_${r.id}`) ?? "").trim() || null;
    const flag = String(formData.get(`flag_${r.id}`) ?? "").trim() || null;
    return db.labResult.update({ where: { id: r.id }, data: { value, flag } });
  });

  const complete = String(formData.get("complete") ?? "") === "1";

  await db.$transaction([
    ...updates,
    db.labOrder.update({
      where: { id: orderId },
      data: complete
        ? { status: "COMPLETED", completedAt: new Date() }
        : { status: "IN_PROGRESS" },
    }),
  ]);

  // Completing the order bills the priced tests automatically (once).
  if (complete && !order.invoice) {
    const items = order.results
      .filter((r) => r.testType.price > 0)
      .map((r) => ({ name: r.testType.name, qty: 1, price: r.testType.price }));
    if (items.length > 0) {
      const invoice = await withUniqueRetry(async () => {
        const last = await db.invoice.aggregate({ _max: { number: true } });
        return db.invoice.create({
          data: {
            number: (last._max.number ?? 0) + 1,
            patientId: order.patientId,
            labOrderId: order.id,
            total: items.reduce((s, it) => s + it.price * it.qty, 0),
            items: { create: items },
          },
        });
      });
      await audit("INVOICE_CREATE", {
        entity: "Invoice",
        entityId: invoice.id,
        summary: `Հաշիվ №${invoice.number} (ավտոմատ, լաբ. պատվերից)`,
      });
      revalidatePath("/billing");
    }
  }

  if (complete) {
    await audit("LAB_COMPLETE", {
      entity: "LabOrder",
      entityId: orderId,
      summary: "Լաբ. պատվերն ավարտված է, արդյունքները մուտքագրված",
    });
  }

  revalidatePath(`/lab/${orderId}`);
  revalidatePath("/lab");
}

export async function cancelLabOrder(orderId: string) {
  await requireSession();
  await db.labOrder.update({
    where: { id: orderId },
    data: { status: "CANCELLED" },
  });
  await audit("LAB_CANCEL", { entity: "LabOrder", entityId: orderId });
  revalidatePath("/lab");
  redirect("/lab");
}
