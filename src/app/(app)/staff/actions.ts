"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { ROLE_LABELS } from "@/lib/labels";

async function requireAdmin() {
  const session = await requireSession();
  if (session.role !== "ADMIN") throw new Error("Թույլատրված չէ");
  return session;
}

export async function createStaff(formData: FormData) {
  await requireAdmin();

  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const role = String(formData.get("role") ?? "");

  if (!username || password.length < 6 || !firstName || !lastName || !role) {
    throw new Error("Լրացրեք բոլոր դաշտերը (գաղտնաբառը՝ առնվազն 6 նիշ)");
  }

  const exists = await db.user.findUnique({ where: { username } });
  if (exists) throw new Error("Մուտքանունն արդեն զբաղված է");

  const user = await db.user.create({
    data: {
      username,
      passwordHash: bcrypt.hashSync(password, 10),
      firstName,
      lastName,
      role,
      specialty: String(formData.get("specialty") ?? "").trim() || null,
      phone: String(formData.get("phone") ?? "").trim() || null,
    },
  });

  await audit("STAFF_CREATE", {
    entity: "User",
    entityId: user.id,
    summary: `Նոր աշխատակից՝ ${lastName} ${firstName} (${ROLE_LABELS[role] ?? role})`,
  });

  revalidatePath("/staff");
  redirect("/staff");
}

export async function toggleStaff(id: string, active: boolean) {
  const session = await requireAdmin();
  if (session.id === id) throw new Error("Չեք կարող անջատել ինքներդ ձեզ");
  const user = await db.user.update({ where: { id }, data: { active } });
  await audit(active ? "STAFF_ENABLE" : "STAFF_DISABLE", {
    entity: "User",
    entityId: id,
    summary: `${user.lastName} ${user.firstName} (${user.username})`,
  });
  revalidatePath("/staff");
}

export async function setCommission(id: string, formData: FormData) {
  await requireAdmin();
  const pct = Math.min(100, Math.max(0, Number(formData.get("commissionPercent")) || 0));
  const user = await db.user.update({
    where: { id },
    data: { commissionPercent: pct },
  });
  await audit("STAFF_COMMISSION", {
    entity: "User",
    entityId: id,
    summary: `${user.username}ի կոմիսիան՝ ${pct}%`,
  });
  revalidatePath("/staff");
}

export async function resetPassword(id: string, formData: FormData) {
  await requireAdmin();
  const password = String(formData.get("password") ?? "");
  if (password.length < 6) throw new Error("Գաղտնաբառը՝ առնվազն 6 նիշ");
  const user = await db.user.update({
    where: { id },
    data: { passwordHash: bcrypt.hashSync(password, 10) },
  });
  await audit("STAFF_PASSWORD_RESET", {
    entity: "User",
    entityId: id,
    summary: `Փոխվել է ${user.username}ի գաղտնաբառը`,
  });
  revalidatePath("/staff");
}
