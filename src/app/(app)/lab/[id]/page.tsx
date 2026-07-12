import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, Badge } from "@/components/ui";
import { PrintButton, PdfButton } from "@/components/print-button";
import {
  LAB_STATUS_LABELS,
  LAB_STATUS_COLORS,
  LAB_FLAG_LABELS,
} from "@/lib/labels";
import { formatDateTime, formatDate, ageLabel } from "@/lib/format";
import { saveLabResults, cancelLabOrder } from "../actions";

export const dynamic = "force-dynamic";

const FLAG_COLORS: Record<string, string> = {
  NORMAL: "text-green-700",
  LOW: "text-amber-600",
  HIGH: "text-red-600",
};

export default async function LabOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await db.labOrder.findUnique({
    where: { id },
    include: {
      patient: true,
      doctor: true,
      results: { include: { testType: true } },
      invoice: true,
    },
  });
  if (!order) notFound();

  const editable = order.status === "ORDERED" || order.status === "IN_PROGRESS";

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6 no-print">
        <Link href="/lab" className="text-sm text-sky-600 hover:underline">
          ← Բոլոր պատվերները
        </Link>
        <div className="flex gap-2">
          {order.status === "COMPLETED" && (
            <>
              <PdfButton href={`/api/pdf/lab/${order.id}`} />
              <PrintButton label="Տպել արդյունքները" />
            </>
          )}
          {editable && (
            <form action={cancelLabOrder.bind(null, order.id)}>
              <button
                type="submit"
                className="text-sm font-medium rounded-lg px-4 py-2 border border-red-300 text-red-600 bg-white hover:bg-red-50"
              >
                Չեղարկել
              </button>
            </form>
          )}
        </div>
      </div>

      <Card className="p-8 print-area">
        <div className="text-center border-b border-slate-200 pb-4 mb-6">
          <div className="font-bold text-lg text-slate-800">Վիտա Կլինիկա</div>
          <div className="text-sm text-slate-500">
            Լաբորատոր հետազոտության արդյունքներ
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mb-6">
          <div>
            <span className="text-slate-500">Հիվանդ՝ </span>
            <span className="font-medium">
              {order.patient.lastName} {order.patient.firstName} (№
              {order.patient.cardNumber})
            </span>
          </div>
          <div>
            <span className="text-slate-500">Ծնն.՝ </span>
            <span className="font-medium">
              {formatDate(order.patient.dob)} ({ageLabel(order.patient.dob)})
            </span>
          </div>
          <div>
            <span className="text-slate-500">Պատվեր՝ </span>
            <span className="font-medium">{formatDateTime(order.createdAt)}</span>
          </div>
          <div>
            <span className="text-slate-500">Բժիշկ՝ </span>
            <span className="font-medium">
              {order.doctor.lastName} {order.doctor.firstName}
            </span>
          </div>
          <div className="col-span-2 no-print flex items-center gap-3">
            <Badge className={LAB_STATUS_COLORS[order.status]}>
              {LAB_STATUS_LABELS[order.status]}
            </Badge>
            {order.invoice && (
              <Link
                href={`/billing/${order.invoice.id}`}
                className="text-sm text-sky-600 hover:underline"
              >
                Հաշիվ №{order.invoice.number} →
              </Link>
            )}
          </div>
        </div>

        <form action={saveLabResults.bind(null, order.id)}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 font-medium text-slate-500">
                  Հետազոտություն
                </th>
                <th className="text-left py-2 font-medium text-slate-500 w-36">
                  Արդյունք
                </th>
                <th className="text-left py-2 font-medium text-slate-500">Միավոր</th>
                <th className="text-left py-2 font-medium text-slate-500">Նորմա</th>
                <th className="text-left py-2 font-medium text-slate-500 w-32">
                  Գնահատում
                </th>
              </tr>
            </thead>
            <tbody>
              {order.results.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2.5 text-slate-800">{r.testType.name}</td>
                  <td className="py-2.5 pr-2">
                    {editable ? (
                      <input
                        name={`value_${r.id}`}
                        defaultValue={r.value ?? ""}
                        className="w-full !py-1"
                      />
                    ) : (
                      <span className={`font-semibold ${r.flag ? FLAG_COLORS[r.flag] : ""}`}>
                        {r.value ?? "—"}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-slate-500">
                    {r.testType.unit || "—"}
                  </td>
                  <td className="py-2.5 text-slate-500">
                    {r.testType.refRange || "—"}
                  </td>
                  <td className="py-2.5">
                    {editable ? (
                      <select
                        name={`flag_${r.id}`}
                        defaultValue={r.flag ?? ""}
                        className="w-full !py-1"
                      >
                        <option value="">—</option>
                        <option value="NORMAL">Նորմա</option>
                        <option value="LOW">Ցածր</option>
                        <option value="HIGH">Բարձր</option>
                      </select>
                    ) : r.flag ? (
                      <span className={FLAG_COLORS[r.flag]}>
                        {LAB_FLAG_LABELS[r.flag]}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {order.notes && (
            <p className="mt-4 text-sm text-slate-600">
              <span className="text-slate-500">Նշումներ՝ </span>
              {order.notes}
            </p>
          )}

          {editable && (
            <div className="flex justify-end gap-2 mt-6 no-print">
              <button
                type="submit"
                className="text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
              >
                Պահպանել (ընթացքի մեջ)
              </button>
              <button
                type="submit"
                name="complete"
                value="1"
                className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg px-4 py-2"
              >
                Պահպանել և ավարտել
              </button>
            </div>
          )}
        </form>

        {order.status === "COMPLETED" && (
          <div className="mt-10 pt-4 border-t border-slate-200 flex justify-between text-sm text-slate-600">
            <span>
              Ամսաթիվ՝ {order.completedAt ? formatDate(order.completedAt) : ""}
            </span>
            <span>Ստորագրություն՝ ____________</span>
          </div>
        )}
      </Card>
    </div>
  );
}
