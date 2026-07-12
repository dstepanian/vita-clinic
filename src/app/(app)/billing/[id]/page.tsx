import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Card, Badge } from "@/components/ui";
import { PrintButton, PdfButton } from "@/components/print-button";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_COLORS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/labels";
import { formatAMD, formatDateTime } from "@/lib/format";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { addPayment, cancelInvoice } from "../actions";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(...MODULE_ACCESS.billing);
  const { id } = await params;
  const invoice = await db.invoice.findUnique({
    where: { id },
    include: {
      patient: true,
      items: true,
      insurer: true,
      payments: { orderBy: { paidAt: "asc" } },
    },
  });
  if (!invoice) notFound();

  const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const due = Math.max(0, invoice.total - invoice.insurerAmount - paid);
  const open = invoice.status === "UNPAID" || invoice.status === "PARTIAL";

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6 no-print">
        <Link href="/billing" className="text-sm text-sky-600 hover:underline">
          ← Բոլոր հաշիվները
        </Link>
        <div className="flex gap-2">
          <PdfButton href={`/api/pdf/invoice/${invoice.id}`} />
          <PrintButton label="Տպել կտրոնը" />
          {open && (
            <form action={cancelInvoice.bind(null, invoice.id)}>
              <button
                type="submit"
                className="text-sm font-medium rounded-lg px-4 py-2 border border-red-300 text-red-600 bg-white hover:bg-red-50"
              >
                Չեղարկել հաշիվը
              </button>
            </form>
          )}
        </div>
      </div>

      <Card className="p-8 print-area">
        <div className="text-center border-b border-slate-200 pb-4 mb-6">
          <div className="font-bold text-lg text-slate-800">Վիտա Կլինիկա</div>
          <div className="text-sm text-slate-500">
            Հաշիվ №{invoice.number} · {formatDateTime(invoice.createdAt)}
          </div>
        </div>

        <div className="flex justify-between items-start mb-6 text-sm">
          <div>
            <div className="text-slate-500">Հիվանդ</div>
            <div className="font-medium text-slate-800">
              {invoice.patient.lastName} {invoice.patient.firstName} (№
              {invoice.patient.cardNumber})
            </div>
          </div>
          <Badge className={INVOICE_STATUS_COLORS[invoice.status]}>
            {INVOICE_STATUS_LABELS[invoice.status]}
          </Badge>
        </div>

        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left py-2 font-medium text-slate-500">
                Ծառայություն
              </th>
              <th className="text-right py-2 font-medium text-slate-500">Քնկ</th>
              <th className="text-right py-2 font-medium text-slate-500">Գին</th>
              <th className="text-right py-2 font-medium text-slate-500">
                Գումար
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it) => (
              <tr key={it.id} className="border-b border-slate-100">
                <td className="py-2 text-slate-800">{it.name}</td>
                <td className="py-2 text-right">{it.qty}</td>
                <td className="py-2 text-right">{formatAMD(it.price)}</td>
                <td className="py-2 text-right font-medium">
                  {formatAMD(it.price * it.qty)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="py-2 text-right font-semibold">
                Ընդամենը՝
              </td>
              <td className="py-2 text-right font-bold text-base">
                {formatAMD(invoice.total)}
              </td>
            </tr>
            {invoice.insurerAmount > 0 && (
              <tr>
                <td colSpan={3} className="py-1 text-right text-slate-500">
                  Ապահովագրություն ({invoice.insurer?.name},{" "}
                  {invoice.coveragePercent}%)՝
                </td>
                <td className="py-1 text-right text-sky-700 font-medium">
                  {formatAMD(invoice.insurerAmount)}
                </td>
              </tr>
            )}
            <tr>
              <td colSpan={3} className="py-1 text-right text-slate-500">
                Վճարված՝
              </td>
              <td className="py-1 text-right text-green-700 font-medium">
                {formatAMD(paid)}
              </td>
            </tr>
            {due > 0 && invoice.status !== "CANCELLED" && (
              <tr>
                <td colSpan={3} className="py-1 text-right text-slate-500">
                  Մնացորդ՝
                </td>
                <td className="py-1 text-right text-red-600 font-semibold">
                  {formatAMD(due)}
                </td>
              </tr>
            )}
          </tfoot>
        </table>

        {invoice.payments.length > 0 && (
          <div className="mb-6">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Վճարումներ
            </div>
            <ul className="text-sm space-y-1">
              {invoice.payments.map((p) => (
                <li key={p.id} className="flex justify-between">
                  <span className="text-slate-600">
                    {formatDateTime(p.paidAt)} ·{" "}
                    {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
                  </span>
                  <span className="font-medium">{formatAMD(p.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {open && (
        <Card className="p-6 mt-6 no-print">
          <h2 className="font-semibold text-slate-800 mb-4">
            Ընդունել վճարում
          </h2>
          <form
            action={addPayment.bind(null, invoice.id)}
            className="flex flex-wrap items-end gap-3"
          >
            <div>
              <label htmlFor="amount">Գումար (֏)</label>
              <input
                id="amount"
                name="amount"
                type="number"
                min={1}
                max={due}
                defaultValue={due}
                required
                className="w-40"
              />
            </div>
            <div>
              <label htmlFor="method">Եղանակ</label>
              <select id="method" name="method" className="w-40">
                <option value="CASH">Կանխիկ</option>
                <option value="CARD">Քարտ</option>
                <option value="TRANSFER">Փոխանցում</option>
              </select>
            </div>
            <button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
            >
              Գրանցել վճարումը
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
