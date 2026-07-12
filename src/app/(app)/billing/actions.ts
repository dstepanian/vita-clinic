"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { withUniqueRetry } from "@/lib/numbering";
import { formatAMD } from "@/lib/format";

export async function createInvoice(formData: FormData) {
  await assertRole(...MODULE_ACCESS.billing);

  const patientId = String(formData.get("patientId") ?? "");
  if (!patientId) throw new Error("Հիվանդը նշված չէ");

  const serviceIds = formData.getAll("item_serviceId").map(String);
  const qtys = formData.getAll("item_qty").map((v) => Number(v) || 1);

  const chosen = serviceIds
    .map((sid, i) => ({ sid, qty: qtys[i] ?? 1 }))
    .filter((x) => x.sid !== "");
  if (chosen.length === 0) throw new Error("Ընտրեք գոնե մեկ ծառայություն");

  const services = await db.service.findMany({
    where: { id: { in: chosen.map((c) => c.sid) } },
  });
  const byId = new Map(services.map((s) => [s.id, s]));

  const items = chosen
    .filter((c) => byId.has(c.sid))
    .map((c) => {
      const s = byId.get(c.sid)!;
      return { serviceId: s.id, name: s.name, qty: c.qty, price: s.price };
    });
  const total = items.reduce((sum, it) => sum + it.price * it.qty, 0);

  const insurerId = String(formData.get("insurerId") ?? "") || null;
  const coveragePercent = insurerId
    ? Math.min(100, Math.max(0, Number(formData.get("coveragePercent")) || 0))
    : 0;
  const insurerAmount = Math.round((total * coveragePercent) / 100);

  const invoice = await withUniqueRetry(async () => {
    const last = await db.invoice.aggregate({ _max: { number: true } });
    return db.invoice.create({
      data: {
        number: (last._max.number ?? 0) + 1,
        patientId,
        total,
        insurerId,
        coveragePercent,
        insurerAmount,
        // fully covered by the insurer → nothing for the patient to pay
        status: insurerAmount >= total ? "PAID" : "UNPAID",
        items: { create: items },
      },
    });
  });

  await audit("INVOICE_CREATE", {
    entity: "Invoice",
    entityId: invoice.id,
    summary: `Հաշիվ №${invoice.number}, ${formatAMD(total)}`,
  });

  // consume linked inventory (syringes, gloves…) for each billed service
  await deductConsumables(
    items.map((it) => ({ serviceId: it.serviceId, qty: it.qty })),
    invoice.number
  );

  revalidatePath("/billing");
  redirect(`/billing/${invoice.id}`);
}

async function deductConsumables(
  billed: { serviceId: string; qty: number }[],
  invoiceNumber: number
) {
  const links = await db.serviceConsumable.findMany({
    where: { serviceId: { in: billed.map((b) => b.serviceId) } },
    include: { item: true },
  });
  if (links.length === 0) return;

  // total units to deduct per inventory item
  const perItem = new Map<string, number>();
  for (const b of billed) {
    for (const link of links.filter((l) => l.serviceId === b.serviceId)) {
      perItem.set(link.itemId, (perItem.get(link.itemId) ?? 0) + link.qty * b.qty);
    }
  }

  for (const [itemId, qty] of perItem) {
    const item = links.find((l) => l.itemId === itemId)!.item;
    await db.$transaction([
      db.stockMovement.create({
        data: {
          itemId,
          type: "OUT",
          qty,
          reason: `Ավտոմատ ծախս (հաշիվ №${invoiceNumber})`,
        },
      }),
      db.inventoryItem.update({
        where: { id: itemId },
        data: { quantity: Math.max(0, item.quantity - qty) },
      }),
    ]);
  }
  revalidatePath("/inventory");
}

export async function addPayment(invoiceId: string, formData: FormData) {
  await assertRole(...MODULE_ACCESS.billing);

  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "CASH");
  if (!amount || amount <= 0) throw new Error("Սխալ գումար");

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: { payments: true },
  });
  if (!invoice || invoice.status === "CANCELLED") {
    throw new Error("Հաշիվը հասանելի չէ");
  }

  const paidSoFar = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const newPaid = paidSoFar + amount;
  const patientDue = invoice.total - invoice.insurerAmount;

  await db.$transaction([
    db.payment.create({ data: { invoiceId, amount, method } }),
    db.invoice.update({
      where: { id: invoiceId },
      data: { status: newPaid >= patientDue ? "PAID" : "PARTIAL" },
    }),
  ]);

  await audit("PAYMENT_ADD", {
    entity: "Invoice",
    entityId: invoiceId,
    summary: `Վճարում ${formatAMD(amount)} (հաշիվ №${invoice.number})`,
  });

  revalidatePath(`/billing/${invoiceId}`);
  revalidatePath("/billing");
  revalidatePath("/");
}

export async function cancelInvoice(invoiceId: string) {
  await assertRole(...MODULE_ACCESS.billing);
  const invoice = await db.invoice.update({
    where: { id: invoiceId },
    data: { status: "CANCELLED" },
  });
  await audit("INVOICE_CANCEL", {
    entity: "Invoice",
    entityId: invoiceId,
    summary: `Չեղարկվել է հաշիվ №${invoice.number}`,
  });
  revalidatePath(`/billing/${invoiceId}`);
  revalidatePath("/billing");
}

// ── Services (price list) ──────────────────────────────────

export async function saveService(formData: FormData) {
  await assertRole("ADMIN");

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim() || null;
  const price = Number(formData.get("price"));
  if (!name || !Number.isFinite(price) || price < 0) {
    throw new Error("Սխալ տվյալներ");
  }

  if (id) {
    await db.service.update({ where: { id }, data: { name, category, price } });
  } else {
    await db.service.create({ data: { name, category, price } });
  }
  revalidatePath("/services");
  redirect("/services");
}

export async function toggleService(id: string, active: boolean) {
  await assertRole("ADMIN");
  await db.service.update({ where: { id }, data: { active } });
  revalidatePath("/services");
}

// ── Service consumables ────────────────────────────────────

export async function addConsumable(formData: FormData) {
  await assertRole("ADMIN");

  const serviceId = String(formData.get("serviceId") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  const qty = Math.max(1, Number(formData.get("qty")) || 1);
  if (!serviceId || !itemId) throw new Error("Ընտրեք ծառայությունը և ապրանքը");

  await db.serviceConsumable.upsert({
    where: { serviceId_itemId: { serviceId, itemId } },
    update: { qty },
    create: { serviceId, itemId, qty },
  });

  revalidatePath("/services");
}

export async function removeConsumable(id: string) {
  await assertRole("ADMIN");
  await db.serviceConsumable.delete({ where: { id } });
  revalidatePath("/services");
}
