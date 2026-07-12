"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";

function str(fd: FormData, key: string): string | null {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
}

export async function createTemplate(formData: FormData) {
  await assertRole(...MODULE_ACCESS.clinical);

  const name = str(formData, "name");
  if (!name) throw new Error("Անվանումը պարտադիր է");

  const tpl = await db.visitTemplate.create({
    data: {
      name,
      specialty: str(formData, "specialty"),
      complaint: str(formData, "complaint"),
      examination: str(formData, "examination"),
      diagnosis: str(formData, "diagnosis"),
      icdCode: str(formData, "icdCode"),
      treatment: str(formData, "treatment"),
    },
  });

  await audit("TEMPLATE_CREATE", {
    entity: "VisitTemplate",
    entityId: tpl.id,
    summary: `Նոր ձևանմուշ՝ «${name}»`,
  });

  revalidatePath("/templates");
}

export async function deleteTemplate(id: string) {
  await assertRole(...MODULE_ACCESS.clinical);
  const tpl = await db.visitTemplate.delete({ where: { id } });
  await audit("TEMPLATE_DELETE", {
    entity: "VisitTemplate",
    entityId: id,
    summary: `Ջնջվել է «${tpl.name}» ձևանմուշը`,
  });
  revalidatePath("/templates");
}
