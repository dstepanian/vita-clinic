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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const { id } = await params;
  const visit = await db.visit.findUnique({
    where: { id },
    include: { patient: true, doctor: true, prescriptions: true },
  });
  if (!visit) return new NextResponse("Not found", { status: 404 });

  const doc = createPdf();
  drawHeader(doc, "Բժշկական այցի քաղվածք");

  drawField(
    doc,
    "Հիվանդ",
    `${visit.patient.lastName} ${visit.patient.firstName} ${visit.patient.middleName ?? ""} (Քարտ №${visit.patient.cardNumber})`
  );
  drawField(
    doc,
    "Ծննդյան ամսաթիվ",
    `${formatDate(visit.patient.dob)} (${ageLabel(visit.patient.dob)})`
  );
  drawField(doc, "Այցի ամսաթիվ", formatDateTime(visit.date));
  drawField(
    doc,
    "Բժիշկ",
    `${visit.doctor.lastName} ${visit.doctor.firstName}${visit.doctor.specialty ? ` (${visit.doctor.specialty})` : ""}`
  );

  const section = (title: string, value?: string | null) => {
    if (!value) return;
    drawSection(doc, title);
    doc.font("Arm").fontSize(10).fillColor("#0f172a").text(value);
  };

  section("Գանգատներ", visit.complaint);
  section("Օբյեկտիվ զննում", visit.examination);

  const vitals: string[] = [];
  if (visit.temperature) vitals.push(`Ջերմաստիճան՝ ${visit.temperature} °C`);
  if (visit.pulse) vitals.push(`Զարկերակ՝ ${visit.pulse}/ր`);
  if (visit.bpSystolic && visit.bpDiastolic)
    vitals.push(`Ճնշում՝ ${visit.bpSystolic}/${visit.bpDiastolic} մմ ս.ս.`);
  if (visit.weight) vitals.push(`Քաշ՝ ${visit.weight} կգ`);
  if (visit.height) vitals.push(`Հասակ՝ ${visit.height} սմ`);
  if (vitals.length) section("Կենսական ցուցանիշներ", vitals.join("   "));

  section(
    "Ախտորոշում",
    visit.diagnosis
      ? visit.icdCode
        ? `${visit.diagnosis} (${visit.icdCode})`
        : visit.diagnosis
      : null
  );
  section("Բուժում / նշանակումներ", visit.treatment);

  if (visit.prescriptions.length > 0) {
    drawSection(doc, "Դեղատոմս");
    drawTable(
      doc,
      [
        { header: "Դեղամիջոց", width: 170 },
        { header: "Դեղաչափ", width: 100 },
        { header: "Հաճախություն", width: 130 },
        { header: "Տևողություն", width: 95 },
      ],
      visit.prescriptions.map((rx) => [
        rx.medication,
        rx.dosage ?? "—",
        rx.frequency ?? "—",
        rx.duration ?? "—",
      ])
    );
  }

  section("Նշումներ", visit.notes);

  drawSignature(
    doc,
    `Բժիշկ՝ ${visit.doctor.lastName} ${visit.doctor.firstName}        `
  );

  const buffer = await pdfToBuffer(doc);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(`visit-${visit.patient.cardNumber}-${formatDate(visit.date)}.pdf`)}`,
    },
  });
}
