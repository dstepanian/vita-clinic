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
import { MONTH_NAMES } from "@/lib/labels";
import { formatAMD, formatDateTime } from "@/lib/format";
import { createInsurer, toggleInsurer } from "./actions";

export const dynamic = "force-dynamic";

export default async function InsurersPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireRole(...MODULE_ACCESS.billing);

  const sp = await searchParams;
  const now = new Date();
  const [year, month] = sp.month
    ? sp.month.split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1];
  const range = {
    gte: new Date(year, month - 1, 1),
    lt: new Date(year, month, 1),
  };

  const [insurers, claims] = await Promise.all([
    db.insurer.findMany({ orderBy: { name: "asc" } }),
    db.invoice.findMany({
      where: {
        insurerId: { not: null },
        status: { not: "CANCELLED" },
        createdAt: range,
      },
      include: { patient: true, insurer: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const byInsurer = new Map<string, { name: string; count: number; sum: number }>();
  for (const inv of claims) {
    const cur = byInsurer.get(inv.insurerId!) ?? {
      name: inv.insurer!.name,
      count: 0,
      sum: 0,
    };
    cur.count += 1;
    cur.sum += inv.insurerAmount;
    byInsurer.set(inv.insurerId!, cur);
  }

  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
    };
  });
  const currentValue = `${year}-${String(month).padStart(2, "0")}`;

  return (
    <div className="max-w-5xl">
      <div className="mb-4 no-print">
        <Link href="/billing" className="text-sm text-sky-600 hover:underline">
          ← Հաշիվներ
        </Link>
      </div>
      <PageHeader
        title="Ապահովագրական ընկերություններ"
        subtitle="Պայմանագրեր և ամսական հայցեր (claims)"
      />

      <Card className="p-5 mb-6">
        <h2 className="font-semibold text-slate-800 mb-3">Ավելացնել ընկերություն</h2>
        <form action={createInsurer} className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-48">
            <label htmlFor="name">Անվանում *</label>
            <input id="name" name="name" required className="w-full" />
          </div>
          <div>
            <label htmlFor="phone">Հեռախոս</label>
            <input id="phone" name="phone" className="w-44" />
          </div>
          <div>
            <label htmlFor="contract">Պայմանագիր №</label>
            <input id="contract" name="contract" className="w-40" />
          </div>
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5"
          >
            Ավելացնել
          </button>
        </form>
      </Card>

      <Card className="mb-6">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Ընկերություններ</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr>
              <th className={thCls}>Անվանում</th>
              <th className={thCls}>Հեռախոս</th>
              <th className={thCls}>Պայմանագիր</th>
              <th className={thCls}>Կարգավիճակ</th>
              <th className={thCls}></th>
            </tr>
          </thead>
          <tbody>
            {insurers.map((ins) => (
              <tr key={ins.id} className={trCls}>
                <td className={`${tdCls} font-medium text-slate-800`}>{ins.name}</td>
                <td className={tdCls}>{ins.phone ?? "—"}</td>
                <td className={tdCls}>{ins.contract ?? "—"}</td>
                <td className={tdCls}>
                  <Badge
                    className={
                      ins.active
                        ? "bg-green-100 text-green-800"
                        : "bg-slate-100 text-slate-500"
                    }
                  >
                    {ins.active ? "Ակտիվ" : "Անջատված"}
                  </Badge>
                </td>
                <td className={`${tdCls} text-right`}>
                  <form action={toggleInsurer.bind(null, ins.id, !ins.active)}>
                    <button type="submit" className="text-xs text-sky-600 hover:underline">
                      {ins.active ? "Անջատել" : "Միացնել"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-800">
            Հայցեր՝ {MONTH_NAMES[month - 1]} {year}
          </h2>
          <form action="/billing/insurers" className="flex items-center gap-2">
            <select name="month" defaultValue={currentValue}>
              {monthOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
            >
              Ցույց տալ
            </button>
          </form>
        </div>

        {claims.length === 0 ? (
          <EmptyState message="Այս ամսում ապահովագրական հաշիվներ չկան" />
        ) : (
          <>
            <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap gap-4">
              {[...byInsurer.values()].map((s) => (
                <div key={s.name} className="text-sm">
                  <span className="text-slate-500">{s.name}՝ </span>
                  <span className="font-semibold">{formatAMD(s.sum)}</span>
                  <span className="text-slate-400"> ({s.count} հաշիվ)</span>
                </div>
              ))}
            </div>
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Հաշիվ</th>
                  <th className={thCls}>Ամսաթիվ</th>
                  <th className={thCls}>Հիվանդ</th>
                  <th className={thCls}>Ընկերություն</th>
                  <th className={`${thCls} text-right`}>Ընդամենը</th>
                  <th className={`${thCls} text-right`}>Ապահովագր. մասը</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((inv) => (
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
                      {inv.patient.lastName} {inv.patient.firstName}
                    </td>
                    <td className={tdCls}>{inv.insurer!.name}</td>
                    <td className={`${tdCls} text-right`}>{formatAMD(inv.total)}</td>
                    <td className={`${tdCls} text-right font-medium`}>
                      {formatAMD(inv.insurerAmount)} ({inv.coveragePercent}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Card>
    </div>
  );
}
