import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import {
  createPdf,
  pdfToBuffer,
  drawHeader,
  drawField,
  drawSection,
  drawTable,
  drawSignature,
} from "@/lib/pdf";
import { formatDate, formatDateTime, ageLabel } from "@/lib/format";
import { LAB_FLAG_LABELS } from "@/lib/labels";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const order = await db.labOrder.findUnique({
    where: { id },
    include: {
      patient: true,
      doctor: true,
      results: { include: { testType: true } },
    },
  });
  if (!order) return new NextResponse("Not found", { status: 404 });

  const doc = createPdf();
  drawHeader(doc, "Լաբորատոր հետազոտության արդյունքներ");

  drawField(
    doc,
    "Հիվանդ",
    `${order.patient.lastName} ${order.patient.firstName} (Քարտ №${order.patient.cardNumber})`
  );
  drawField(
    doc,
    "Ծննդյան ամսաթիվ",
    `${formatDate(order.patient.dob)} (${ageLabel(order.patient.dob)})`
  );
  drawField(doc, "Պատվերի ամսաթիվ", formatDateTime(order.createdAt));
  if (order.completedAt) {
    drawField(doc, "Ավարտված", formatDateTime(order.completedAt));
  }
  drawField(
    doc,
    "Պատվիրող բժիշկ",
    `${order.doctor.lastName} ${order.doctor.firstName}`
  );

  drawSection(doc, "Արդյունքներ");
  drawTable(
    doc,
    [
      { header: "Հետազոտություն", width: 165 },
      { header: "Արդյունք", width: 85, align: "right" },
      { header: "Միավոր", width: 80 },
      { header: "Նորմա", width: 90 },
      { header: "Գնահատում", width: 75 },
    ],
    order.results.map((r) => [
      r.testType.name,
      r.value ?? "—",
      r.testType.unit || "—",
      r.testType.refRange || "—",
      r.flag ? (LAB_FLAG_LABELS[r.flag] ?? r.flag) : "—",
    ])
  );

  if (order.notes) {
    drawSection(doc, "Նշումներ");
    doc.font("Arm").fontSize(10).text(order.notes);
  }

  drawSignature(doc, "Լաբորանտ՝ ____________________        ");

  const buffer = await pdfToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=lab-${order.patient.cardNumber}.pdf`,
    },
  });
}
