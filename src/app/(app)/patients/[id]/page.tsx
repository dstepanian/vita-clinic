import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, Badge, EmptyState, PrimaryButtonLink } from "@/components/ui";
import {
  GENDER_LABELS,
  LAB_STATUS_LABELS,
  LAB_STATUS_COLORS,
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_COLORS,
} from "@/lib/labels";
import { formatDate, formatDateTime, ageLabel, formatAMD } from "@/lib/format";
import { uploadDocument, deleteDocument } from "./documents/actions";
import { VitalsChart, type VitalSeries } from "@/components/vitals-chart";

export const dynamic = "force-dynamic";

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="text-slate-800 font-medium text-right">
        {value || "—"}
      </span>
    </div>
  );
}

export default async function PatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      visits: {
        include: { doctor: true, prescriptions: true },
        orderBy: { date: "desc" },
      },
      labOrders: {
        include: { results: { include: { testType: true } } },
        orderBy: { createdAt: "desc" },
      },
      invoices: { orderBy: { createdAt: "desc" } },
      appointments: {
        include: { doctor: true },
        orderBy: { startsAt: "desc" },
        take: 10,
      },
      documents: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!patient) notFound();

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            {patient.lastName} {patient.firstName} {patient.middleName ?? ""}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Քարտ №{patient.cardNumber} · {GENDER_LABELS[patient.gender]} ·{" "}
            {formatDate(patient.dob)} ({ageLabel(patient.dob)})
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/patients/${patient.id}/edit`}
            className="inline-flex items-center text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
          >
            Խմբագրել
          </Link>
          <Link
            href={`/appointments/new?patientId=${patient.id}`}
            className="inline-flex items-center text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
          >
            Գրանցել ընդունելության
          </Link>
          <PrimaryButtonLink href={`/patients/${patient.id}/visits/new`}>
            + Նոր այց
          </PrimaryButtonLink>
        </div>
      </div>

      {(patient.allergies || patient.chronic) && (
        <div className="mb-6 space-y-2">
          {patient.allergies && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-2">
              ⚠️ <strong>Ալերգիաներ՝</strong> {patient.allergies}
            </div>
          )}
          {patient.chronic && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-2">
              <strong>Քրոնիկ՝</strong> {patient.chronic}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: info card */}
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold text-slate-800 mb-3">Տվյալներ</h2>
            <InfoRow label="Հեռախոս" value={patient.phone} />
            <InfoRow label="Էլ. փոստ" value={patient.email} />
            <InfoRow label="Հասցե" value={patient.address} />
            <InfoRow label="Անձնագիր" value={patient.documentId} />
            <InfoRow label="Արյան խումբ" value={patient.bloodType} />
            <InfoRow label="Գրանցվել է" value={formatDate(patient.createdAt)} />
            {patient.notes && (
              <p className="mt-3 text-sm text-slate-600 bg-slate-50 rounded-lg p-3">
                {patient.notes}
              </p>
            )}
          </Card>

          <Card>
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Հաշիվներ</h2>
            </div>
            {patient.invoices.length === 0 ? (
              <EmptyState message="Հաշիվներ չկան" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {patient.invoices.slice(0, 8).map((inv) => (
                  <li key={inv.id}>
                    <Link
                      href={`/billing/${inv.id}`}
                      className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 text-sm"
                    >
                      <span className="text-slate-700">
                        №{inv.number} · {formatDate(inv.createdAt)}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="font-medium">
                          {formatAMD(inv.total)}
                        </span>
                        <Badge className={INVOICE_STATUS_COLORS[inv.status]}>
                          {INVOICE_STATUS_LABELS[inv.status]}
                        </Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Middle+right: visits & labs */}
        <div className="lg:col-span-2 space-y-6">
          {(() => {
            const chrono = [...patient.visits].reverse();
            const pick = (
              f: (v: (typeof chrono)[number]) => number | null
            ): { date: Date; value: number }[] =>
              chrono
                .filter((v) => f(v) != null)
                .map((v) => ({ date: v.date, value: f(v)! }));

            const bp: VitalSeries[] = [
              { name: "Վերին", color: "#2a78d6", points: pick((v) => v.bpSystolic) },
              { name: "Ստորին", color: "#1baf7a", points: pick((v) => v.bpDiastolic) },
            ];
            const weight: VitalSeries[] = [
              { name: "Քաշ", color: "#2a78d6", points: pick((v) => v.weight) },
            ];
            const temp: VitalSeries[] = [
              { name: "Ջերմ.", color: "#2a78d6", points: pick((v) => v.temperature) },
            ];
            const hasAny =
              bp[0].points.length >= 2 ||
              weight[0].points.length >= 2 ||
              temp[0].points.length >= 2;
            if (!hasAny) return null;

            return (
              <Card className="p-5">
                <h2 className="font-semibold text-slate-800 mb-3">
                  Ցուցանիշների դինամիկա
                </h2>
                <div className="grid md:grid-cols-2 gap-3">
                  <VitalsChart title="Զարկ. ճնշում" unit="մմ ս.ս." series={bp} />
                  <VitalsChart title="Քաշ" unit="կգ" series={weight} />
                  <VitalsChart title="Ջերմաստիճան" unit="°C" series={temp} />
                </div>
              </Card>
            );
          })()}
          <Card>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">
                Այցերի պատմություն ({patient.visits.length})
              </h2>
            </div>
            {patient.visits.length === 0 ? (
              <EmptyState message="Այցեր դեռ չկան" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {patient.visits.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={`/patients/${patient.id}/visits/${v.id}`}
                      className="block px-5 py-3 hover:bg-slate-50"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-slate-800">
                          {formatDateTime(v.date)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {v.doctor.lastName} {v.doctor.firstName}
                        </span>
                      </div>
                      <div className="text-sm text-slate-600 mt-0.5 truncate">
                        {v.diagnosis || v.complaint || "—"}
                      </div>
                      {v.prescriptions.length > 0 && (
                        <div className="text-xs text-slate-400 mt-0.5">
                          💊 {v.prescriptions.map((r) => r.medication).join(", ")}
                        </div>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">
                Լաբորատոր հետազոտություններ
              </h2>
              <Link
                href={`/lab/new?patientId=${patient.id}`}
                className="text-sm text-sky-600 hover:underline"
              >
                + Նոր պատվեր
              </Link>
            </div>
            {patient.labOrders.length === 0 ? (
              <EmptyState message="Լաբորատոր պատվերներ չկան" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {patient.labOrders.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/lab/${o.id}`}
                      className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-800 font-medium">
                          {formatDateTime(o.createdAt)}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {o.results.map((r) => r.testType.name).join(", ")}
                        </div>
                      </div>
                      <Badge className={LAB_STATUS_COLORS[o.status]}>
                        {LAB_STATUS_LABELS[o.status]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Փաստաթղթեր</h2>
            </div>
            {patient.documents.length === 0 ? (
              <EmptyState message="Փաստաթղթեր չկան" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {patient.documents.map((d) => (
                  <li
                    key={d.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <a
                      href={`/api/documents/${d.id}`}
                      target="_blank"
                      className="text-sky-600 hover:underline truncate"
                    >
                      📄 {d.title}
                    </a>
                    <span className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-slate-400">
                        {formatDate(d.createdAt)}
                      </span>
                      <form action={deleteDocument.bind(null, d.id)}>
                        <button
                          type="submit"
                          className="text-xs text-slate-400 hover:text-red-500"
                        >
                          Ջնջել
                        </button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <form
              action={uploadDocument.bind(null, patient.id)}
              className="px-5 py-4 border-t border-slate-100 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-40">
                <label htmlFor="doc-title">Անվանում</label>
                <input id="doc-title" name="title" className="w-full" />
              </div>
              <div>
                <label htmlFor="doc-file">Ֆայլ *</label>
                <input id="doc-file" name="file" type="file" required className="text-sm" />
              </div>
              <button
                type="submit"
                className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2"
              >
                Վերբեռնել
              </button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
