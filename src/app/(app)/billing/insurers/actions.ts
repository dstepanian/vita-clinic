"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";

export async function createInsurer(formData: FormData) {
  await assertRole(...MODULE_ACCESS.billing);

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Անվանումը պարտադիր է");

  const insurer = await db.insurer.create({
    data: {
      name,
      phone: String(formData.get("phone") ?? "").trim() || null,
      contract: String(formData.get("contract") ?? "").trim() || null,
    },
  });

  await audit("INSURER_CREATE", {
    entity: "Insurer",
    entityId: insurer.id,
    summary: `Նոր ապահովագրական՝ «${name}»`,
  });

  revalidatePath("/billing/insurers");
}

export async function toggleInsurer(id: string, active: boolean) {
  await assertRole(...MODULE_ACCESS.billing);
  await db.insurer.update({ where: { id }, data: { active } });
  revalidatePath("/billing/insurers");
}
