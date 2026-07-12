"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertRole } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { formatAMD } from "@/lib/format";

export async function createExpense(formData: FormData) {
  await assertRole("ADMIN");

  const amount = Number(formData.get("amount"));
  const category = String(formData.get("category") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  if (!amount || amount <= 0 || !category) throw new Error("Սխալ տվյալներ");

  const expense = await db.expense.create({
    data: {
      amount,
      category,
      date: date ? new Date(date) : new Date(),
      notes: String(formData.get("notes") ?? "").trim() || null,
    },
  });

  await audit("EXPENSE_CREATE", {
    entity: "Expense",
    entityId: expense.id,
    summary: `Ծախս՝ ${category}, ${formatAMD(amount)}`,
  });

  revalidatePath("/expenses");
  revalidatePath("/reports");
}

export async function deleteExpense(id: string) {
  await assertRole("ADMIN");
  const expense = await db.expense.delete({ where: { id } });
  await audit("EXPENSE_DELETE", {
    entity: "Expense",
    entityId: id,
    summary: `Ջնջվել է ծախսը՝ ${expense.category}, ${formatAMD(expense.amount)}`,
  });
  revalidatePath("/expenses");
  revalidatePath("/reports");
}
