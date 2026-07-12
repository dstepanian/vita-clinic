import Link from "next/link";
import { db } from "@/lib/db";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { formatAMD, formatDate } from "@/lib/format";
import { sendDebtReminder } from "./actions";

export const dynamic = "force-dynamic";

export default async function DebtorsPage() {
  await requireRole(...MODULE_ACCESS.billing);

  const invoices = await db.invoice.findMany({
    where: { status: { in: ["UNPAID", "PARTIAL"] } },
    include: { patient: true, payments: true },
    orderBy: { createdAt: "asc" },
  });

  const debtors = invoices
    .map((inv) => {
      const paid = inv.payments.reduce((s, p) => s + p.amount, 0);
      const due = inv.total - inv.insurerAmount - paid;
      const days = Math.floor(
        (Date.now() - inv.createdAt.getTime()) / 86400_000
      );
      return { inv, due, days };
    })
    .filter((d) => d.due > 0);

  const totalDue = debtors.reduce((s, d) => s + d.due, 0);

  return (
    <div className="max-w-4xl">
      <div className="mb-4 no-print">
        <Link href="/billing" className="text-sm text-sky-600 hover:underline">
          ← Հաշիվներ
        </Link>
      </div>
      <PageHeader
        title="Պարտապաններ"
        subtitle={`Ընդհանուր պարտք՝ ${formatAMD(totalDue)} · ${debtors.length} հաշիվ`}
      />

      <Card>
        {debtors.length === 0 ? (
          <EmptyState message="Պարտապաններ չկան 🎉" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Հաշիվ</th>
                <th className={thCls}>Հիվանդ</th>
                <th className={thCls}>Հեռախոս</th>
                <th className={thCls}>Ամսաթիվ</th>
                <th className={`${thCls} text-right`}>Պարտք</th>
                <th className={thCls}>Վաղեմություն</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {debtors.map(({ inv, due, days }) => (
                <tr key={inv.id} className={trCls}>
                  <td className={tdCls}>
                    <Link
                      href={`/billing/${inv.id}`}
                      className="text-sky-600 font-medium hover:underline"
                    >
                      №{inv.number}
                    </Link>
                  </td>
                  <td className={tdCls}>
                    {inv.patient.lastName} {inv.patient.firstName}
                  </td>
                  <td className={`${tdCls} whitespace-nowrap`}>
                    {inv.patient.phone ?? "—"}
                  </td>
                  <td className={tdCls}>{formatDate(inv.createdAt)}</td>
                  <td className={`${tdCls} text-right font-semibold text-red-600`}>
                    {formatAMD(due)}
                  </td>
                  <td className={tdCls}>
                    <Badge
                      className={
                        days > 30
                          ? "bg-red-100 text-red-800"
                          : days > 7
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-600"
                      }
                    >
                      {days} օր
                    </Badge>
                  </td>
                  <td className={`${tdCls} text-right`}>
                    {inv.patient.phone && (
                      <form action={sendDebtReminder.bind(null, inv.id)}>
                        <button
                          type="submit"
                          className="text-xs text-sky-600 hover:underline whitespace-nowrap"
                        >
                          📱 SMS հիշեցում
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
