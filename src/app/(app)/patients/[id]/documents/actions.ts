"use server";

import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

export async function uploadDocument(patientId: string, formData: FormData) {
  await requireSession();

  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) throw new Error("Ֆայլ ընտրված չէ");
  if (file.size > 20 * 1024 * 1024) throw new Error("Ֆայլը չափազանց մեծ է (մաքս. 20ՄԲ)");

  const title =
    String(formData.get("title") ?? "").trim() || file.name;

  const safeName = file.name.replace(/[^\w.\-()԰-֏ ]+/g, "_");
  const fileName = `${Date.now()}-${safeName}`;
  const dir = path.join(UPLOADS_DIR, patientId);
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, fileName);

  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, bytes);

  const doc = await db.document.create({
    data: {
      patientId,
      title,
      fileName: safeName,
      filePath: path.relative(UPLOADS_DIR, filePath),
      mimeType: file.type || "application/octet-stream",
    },
  });

  await audit("DOCUMENT_UPLOAD", {
    entity: "Document",
    entityId: doc.id,
    summary: `Վերբեռնվել է «${title}»`,
  });

  revalidatePath(`/patients/${patientId}`);
}

export async function deleteDocument(docId: string) {
  await requireSession();

  const doc = await db.document.findUnique({ where: { id: docId } });
  if (!doc) return;

  await db.document.delete({ where: { id: docId } });
  await audit("DOCUMENT_DELETE", {
    entity: "Document",
    entityId: docId,
    summary: `Ջնջվել է «${doc.title}»`,
  });
  try {
    await unlink(path.join(UPLOADS_DIR, doc.filePath));
  } catch {
    // file already gone — record removal is what matters
  }

  revalidatePath(`/patients/${doc.patientId}`);
}
