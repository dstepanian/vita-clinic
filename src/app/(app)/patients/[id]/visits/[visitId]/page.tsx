import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card } from "@/components/ui";
import { PrintButton, PdfButton } from "@/components/print-button";
import { formatDateTime, formatDate, ageLabel, toDateInput } from "@/lib/format";

export const dynamic = "force-dynamic";

function Section({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
        {label}
      </div>
      <div className="text-sm text-slate-800 whitespace-pre-wrap">{value}</div>
    </div>
  );
}

export default async function VisitPage({
  params,
}: {
  params: Promise<{ id: string; visitId: string }>;
}) {
  const { id, visitId } = await params;
  const visit = await db.visit.findUnique({
    where: { id: visitId },
    include: { patient: true, doctor: true, prescriptions: true },
  });
  if (!visit || visit.patientId !== id) notFound();

  const vitals: [string, string | null][] = [
    ["Ջերմաստիճան", visit.temperature ? `${visit.temperature} °C` : null],
    ["Զարկերակ", visit.pulse ? `${visit.pulse}/ր` : null],
    [
      "Զարկ. ճնշում",
      visit.bpSystolic && visit.bpDiastolic
        ? `${visit.bpSystolic}/${visit.bpDiastolic} մմ ս.ս.`
        : null,
    ],
    ["Քաշ", visit.weight ? `${visit.weight} կգ` : null],
    ["Հասակ", visit.height ? `${visit.height} սմ` : null],
  ];
  const filledVitals = vitals.filter(([, v]) => v);

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6 no-print">
        <Link
          href={`/patients/${id}`}
          className="text-sm text-sky-600 hover:underline"
        >
          ← Վերադառնալ քարտին
        </Link>
        <div className="flex gap-2">
          <PdfButton href={`/api/pdf/visit/${visit.id}`} />
          <PrintButton label="Տպել քաղվածքը" />
        </div>
      </div>

      {/* follow-up shortcuts */}
      <div className="flex flex-wrap items-center gap-2 mb-6 no-print">
        <span className="text-sm text-slate-500">Նշանակել կրկնայց՝</span>
        {[
          { label: "+1 շաբաթ", days: 7 },
          { label: "+2 շաբաթ", days: 14 },
          { label: "+1 ամիս", days: 30 },
        ].map((f) => {
          const d = new Date(visit.date);
          d.setDate(d.getDate() + f.days);
          if (d < new Date()) d.setTime(Date.now() + 86400_000);
          return (
            <Link
              key={f.days}
              href={`/appointments/new?patientId=${visit.patientId}&doctorId=${visit.doctorId}&date=${toDateInput(d)}`}
              className="px-3 py-1.5 rounded-full text-sm border bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      <Card className="p-8 print-area">
        <div className="text-center border-b border-slate-200 pb-4 mb-6">
          <div className="font-bold text-lg text-slate-800">Վիտա Կլինիկա</div>
          <div className="text-sm text-slate-500">Բժշկական այցի քաղվածք</div>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-6">
          <div>
            <span className="text-slate-500">Հիվանդ՝ </span>
            <span className="font-medium">
              {visit.patient.lastName} {visit.patient.firstName}{" "}
              {visit.patient.middleName ?? ""}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Քարտ №՝ </span>
            <span className="font-medium">{visit.patient.cardNumber}</span>
          </div>
          <div>
            <span className="text-slate-500">Ծնն. ամսաթիվ՝ </span>
            <span className="font-medium">
              {formatDate(visit.patient.dob)} ({ageLabel(visit.patient.dob)})
            </span>
          </div>
          <div>
            <span className="text-slate-500">Այցի ամսաթիվ՝ </span>
            <span className="font-medium">{formatDateTime(visit.date)}</span>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500">Բժիշկ՝ </span>
            <span className="font-medium">
              {visit.doctor.lastName} {visit.doctor.firstName}
              {visit.doctor.specialty ? ` (${visit.doctor.specialty})` : ""}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          <Section label="Գանգատներ" value={visit.complaint} />
          <Section label="Օբյեկտիվ զննում" value={visit.examination} />

          {filledVitals.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Կենսական ցուցանիշներ
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                {filledVitals.map(([k, v]) => (
                  <span key={k}>
                    <span className="text-slate-500">{k}՝ </span>
                    <span className="font-medium">{v}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <Section
            label="Ախտորոշում"
            value={
              visit.diagnosis
                ? visit.icdCode
                  ? `${visit.diagnosis} (${visit.icdCode})`
                  : visit.diagnosis
                : null
            }
          />
          <Section label="Բուժում / նշանակումներ" value={visit.treatment} />

          {visit.prescriptions.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Դեղատոմս
              </div>
              <table className="w-full text-sm border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Դեղամիջոց</th>
                    <th className="text-left px-3 py-2 font-medium">Դեղաչափ</th>
                    <th className="text-left px-3 py-2 font-medium">Հաճախություն</th>
                    <th className="text-left px-3 py-2 font-medium">Տևողություն</th>
                  </tr>
                </thead>
                <tbody>
                  {visit.prescriptions.map((rx) => (
                    <tr key={rx.id} className="border-t border-slate-200">
                      <td className="px-3 py-2">{rx.medication}</td>
                      <td className="px-3 py-2">{rx.dosage ?? "—"}</td>
                      <td className="px-3 py-2">{rx.frequency ?? "—"}</td>
                      <td className="px-3 py-2">{rx.duration ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Section label="Նշումներ" value={visit.notes} />
        </div>

        <div className="mt-10 pt-4 border-t border-slate-200 flex justify-between text-sm text-slate-600">
          <span>
            Բժիշկ՝ {visit.doctor.lastName} {visit.doctor.firstName}
          </span>
          <span>Ստորագրություն՝ ____________</span>
        </div>
      </Card>
    </div>
  );
}
