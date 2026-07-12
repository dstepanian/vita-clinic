import Link from "next/link";
import { db } from "@/lib/db";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  PrimaryButtonLink,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { INVOICE_STATUS_LABELS, INVOICE_STATUS_COLORS } from "@/lib/labels";
import { formatAMD, formatDateTime } from "@/lib/format";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "Բոլորը" },
  { key: "UNPAID", label: "Չվճարված" },
  { key: "PARTIAL", label: "Մասնակի" },
  { key: "PAID", label: "Վճարված" },
];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireRole(...MODULE_ACCESS.billing);
  const { status } = await searchParams;

  const invoices = await db.invoice.findMany({
    where: status ? { status } : undefined,
    include: { patient: true, payments: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <PageHeader
        title="Հաշիվներ"
        subtitle="Վճարումներ և հաշվարկներ"
        action={
          <div className="flex gap-2">
            <Link
              href="/billing/debtors"
              className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              Պարտապաններ
            </Link>
            <Link
              href="/billing/insurers"
              className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              Ապահովագրություն
            </Link>
            <a
              href="/api/export/invoices"
              className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              ⬇ Excel (CSV)
            </a>
            <PrimaryButtonLink href="/billing/new">+ Նոր հաշիվ</PrimaryButtonLink>
          </div>
        }
      />

      <div className="flex gap-1.5 mb-4 no-print">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/billing?status=${f.key}` : "/billing"}
            className={`px-3 py-1.5 rounded-full text-sm border ${
              (status ?? "") === f.key
                ? "bg-sky-600 text-white border-sky-600"
                : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card>
        {invoices.length === 0 ? (
          <EmptyState message="Հաշիվներ չկան" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>№</th>
                  <th className={thCls}>Ամսաթիվ</th>
                  <th className={thCls}>Հիվանդ</th>
                  <th className={thCls}>Գումար</th>
                  <th className={thCls}>Վճարված</th>
                  <th className={thCls}>Կարգավիճակ</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
                  return (
                    <tr key={inv.id} className={trCls}>
                      <td className={tdCls}>
                        <Link
                          href={`/billing/${inv.id}`}
                          className="text-sky-600 font-medium hover:underline"
                        >
                          №{inv.number}
                        </Link>
                      </td>
                      <td className={tdCls}>{formatDateTime(inv.createdAt)}</td>
                      <td className={tdCls}>
                        <Link
                          href={`/patients/${inv.patientId}`}
                          className="hover:text-sky-600"
                        >
                          {inv.patient.lastName} {inv.patient.firstName}
                        </Link>
                      </td>
                      <td className={`${tdCls} font-medium`}>
                        {formatAMD(inv.total)}
                      </td>
                      <td className={tdCls}>{formatAMD(paid)}</td>
                      <td className={tdCls}>
                        <Badge className={INVOICE_STATUS_COLORS[inv.status]}>
                          {INVOICE_STATUS_LABELS[inv.status]}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
