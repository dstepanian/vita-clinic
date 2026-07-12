"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { MOVEMENT_TYPE_LABELS } from "@/lib/labels";

export async function createInventoryItem(formData: FormData) {
  await assertRole(...MODULE_ACCESS.inventory);

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Անվանումը պարտադիր է");

  const expiry = String(formData.get("expiryDate") ?? "");

  const item = await db.inventoryItem.create({
    data: {
      name,
      category: String(formData.get("category") ?? "").trim() || null,
      unit: String(formData.get("unit") ?? "").trim() || "հատ",
      quantity: Number(formData.get("quantity")) || 0,
      minQuantity: Number(formData.get("minQuantity")) || 0,
      expiryDate: expiry ? new Date(expiry) : null,
      supplier: String(formData.get("supplier") ?? "").trim() || null,
    },
  });

  await audit("INVENTORY_CREATE", {
    entity: "InventoryItem",
    entityId: item.id,
    summary: `Նոր ապրանք՝ ${item.name}`,
  });

  revalidatePath("/inventory");
  redirect("/inventory");
}

export async function recordMovement(itemId: string, formData: FormData) {
  await assertRole(...MODULE_ACCESS.inventory);

  const type = String(formData.get("type") ?? "");
  const qty = Number(formData.get("qty"));
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!["IN", "OUT", "ADJUST"].includes(type) || !qty || qty <= 0) {
    throw new Error("Սխալ տվյալներ");
  }

  const item = await db.inventoryItem.findUnique({ where: { id: itemId } });
  if (!item) throw new Error("Ապրանքը չի գտնվել");

  let newQty = item.quantity;
  if (type === "IN") newQty += qty;
  else if (type === "OUT") newQty = Math.max(0, newQty - qty);
  else newQty = qty; // ADJUST sets absolute quantity

  await db.$transaction([
    db.stockMovement.create({ data: { itemId, type, qty, reason } }),
    db.inventoryItem.update({ where: { id: itemId }, data: { quantity: newQty } }),
  ]);

  await audit("STOCK_MOVE", {
    entity: "InventoryItem",
    entityId: itemId,
    summary: `${MOVEMENT_TYPE_LABELS[type]} ${qty} × ${item.name} (մնացորդ՝ ${newQty})`,
  });

  revalidatePath("/inventory");
  revalidatePath(`/inventory/${itemId}`);
  revalidatePath("/");
}
