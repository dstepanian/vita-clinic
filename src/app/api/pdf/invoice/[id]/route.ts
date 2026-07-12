import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { MODULE_ACCESS } from "@/lib/authz";
import {
  createPdf,
  pdfToBuffer,
  drawHeader,
  drawField,
  drawSection,
  drawTable,
  amd,
} from "@/lib/pdf";
import { formatDateTime } from "@/lib/format";
import {
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/labels";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  if (!(MODULE_ACCESS.billing as readonly string[]).includes(session.role)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const { id } = await params;
  const invoice = await db.invoice.findUnique({
    where: { id },
    include: {
      patient: true,
      items: true,
      payments: { orderBy: { paidAt: "asc" } },
    },
  });
  if (!invoice) return new NextResponse("Not found", { status: 404 });

  const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const due = Math.max(0, invoice.total - paid);

  const doc = createPdf();
  drawHeader(doc, `Հաշիվ №${invoice.number}`);

  drawField(
    doc,
    "Հիվանդ",
    `${invoice.patient.lastName} ${invoice.patient.firstName} (Քարտ №${invoice.patient.cardNumber})`
  );
  drawField(doc, "Ամսաթիվ", formatDateTime(invoice.createdAt));
  drawField(
    doc,
    "Կարգավիճակ",
    INVOICE_STATUS_LABELS[invoice.status] ?? invoice.status
  );

  drawSection(doc, "Ծառայություններ");
  drawTable(
    doc,
    [
      { header: "Ծառայություն", width: 245 },
      { header: "Քնկ", width: 50, align: "right" },
      { header: "Գին", width: 100, align: "right" },
      { header: "Գումար", width: 100, align: "right" },
    ],
    invoice.items.map((it) => [
      it.name,
      String(it.qty),
      amd(it.price),
      amd(it.price * it.qty),
    ])
  );

  doc.moveDown(0.6);
  const right = { align: "right" as const };
  doc.font("Arm-Bold").fontSize(11).text(`Ընդամենը՝ ${amd(invoice.total)}`, right);
  doc
    .font("Arm")
    .fontSize(10)
    .fillColor("#16a34a")
    .text(`Վճարված՝ ${amd(paid)}`, right);
  if (due > 0 && invoice.status !== "CANCELLED") {
    doc.fillColor("#dc2626").text(`Մնացորդ՝ ${amd(due)}`, right);
  }
  doc.fillColor("#0f172a");

  if (invoice.payments.length > 0) {
    drawSection(doc, "Վճարումներ");
    drawTable(
      doc,
      [
        { header: "Ամսաթիվ", width: 200 },
        { header: "Եղանակ", width: 195 },
        { header: "Գումար", width: 100, align: "right" },
      ],
      invoice.payments.map((p) => [
        formatDateTime(p.paidAt),
        PAYMENT_METHOD_LABELS[p.method] ?? p.method,
        amd(p.amount),
      ])
    );
  }

  doc.moveDown(2);
  doc
    .fontSize(9)
    .fillColor("#64748b")
    .text("Շնորհակալություն «Վիտա Կլինիկա» դիմելու համար։");

  const buffer = await pdfToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename=invoice-${invoice.number}.pdf`,
    },
  });
}
