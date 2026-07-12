import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { PageHeader, Card, EmptyState } from "@/components/ui";
import { BarChart } from "@/components/bar-chart";
import { PAYMENT_METHOD_LABELS, MONTH_NAMES } from "@/lib/labels";
import { formatAMD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");

  const sp = await searchParams;
  const now = new Date();
  const [year, month] = sp.month
    ? sp.month.split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1];

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const range = { gte: start, lt: end };

  const [payments, visits, newPatients, invoices, expenses, doctors] =
    await Promise.all([
      db.payment.findMany({ where: { paidAt: range } }),
      db.visit.findMany({ where: { date: range }, include: { doctor: true } }),
      db.patient.count({ where: { createdAt: range } }),
      db.invoice.findMany({
        where: { createdAt: range },
        include: { items: true, visit: true, labOrder: true },
      }),
      db.expense.aggregate({ where: { date: range }, _sum: { amount: true } }),
      db.user.findMany({ where: { role: "DOCTOR" } }),
    ]);

  const totalRevenue = payments.reduce((s, p) => s + p.amount, 0);
  const totalExpenses = expenses._sum.amount ?? 0;
  const profit = totalRevenue - totalExpenses;

  // billed amount per doctor (via visit or lab order) → commission
  const billedByDoctor = new Map<string, number>();
  for (const inv of invoices) {
    if (inv.status === "CANCELLED") continue;
    const docId = inv.visit?.doctorId ?? inv.labOrder?.doctorId;
    if (!docId) continue;
    billedByDoctor.set(docId, (billedByDoctor.get(docId) ?? 0) + inv.total);
  }
  // revenue by day of the month
  const daysInMonth = new Date(year, month, 0).getDate();
  const revenueByDay = Array.from({ length: daysInMonth }, (_, i) => ({
    label: String(i + 1),
    value: 0,
    title: `${i + 1} ${MONTH_NAMES[month - 1].toLowerCase()}ի`,
  }));
  for (const p of payments) {
    revenueByDay[p.paidAt.getDate() - 1].value += p.amount;
  }
  revenueByDay.forEach((d) => {
    d.title = `${d.title}: ${formatAMD(d.value)}`;
  });

  // new vs returning: patient's first-ever visit inside this month = new
  const monthPatientIds = [...new Set(visits.map((v) => v.patientId))];
  const firstVisits = await db.visit.groupBy({
    by: ["patientId"],
    where: { patientId: { in: monthPatientIds } },
    _min: { date: true },
  });
  const newPatientVisitors = firstVisits.filter(
    (f) => f._min.date! >= start && f._min.date! < end
  ).length;
  const returningVisitors = monthPatientIds.length - newPatientVisitors;
  const returnRate =
    monthPatientIds.length > 0
      ? Math.round((returningVisitors / monthPatientIds.length) * 100)
      : 0;

  const commissionRows = doctors
    .map((d) => {
      const billed = billedByDoctor.get(d.id) ?? 0;
      return {
        name: `${d.lastName} ${d.firstName}`,
        pct: d.commissionPercent,
        billed,
        commission: Math.round((billed * d.commissionPercent) / 100),
      };
    })
    .filter((r) => r.billed > 0 || r.pct > 0)
    .sort((a, b) => b.billed - a.billed);

  // revenue by method
  const byMethod = new Map<string, number>();
  for (const p of payments) {
    byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + p.amount);
  }

  // visits by doctor
  const byDoctor = new Map<string, number>();
  for (const v of visits) {
    const name = `${v.doctor.lastName} ${v.doctor.firstName}`;
    byDoctor.set(name, (byDoctor.get(name) ?? 0) + 1);
  }
  const doctorRows = [...byDoctor.entries()].sort((a, b) => b[1] - a[1]);
  const maxDoctorVisits = Math.max(1, ...doctorRows.map(([, n]) => n));

  // billed services (top)
  const byService = new Map<string, { qty: number; sum: number }>();
  for (const inv of invoices) {
    if (inv.status === "CANCELLED") continue;
    for (const it of inv.items) {
      const cur = byService.get(it.name) ?? { qty: 0, sum: 0 };
      byService.set(it.name, {
        qty: cur.qty + it.qty,
        sum: cur.sum + it.price * it.qty,
      });
    }
  }
  const serviceRows = [...byService.entries()]
    .sort((a, b) => b[1].sum - a[1].sum)
    .slice(0, 10);

  // month picker options: last 12 months
  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
    };
  });
  const currentValue = `${year}-${String(month).padStart(2, "0")}`;

  return (
    <div>
      <PageHeader
        title="Հաշվետվություններ"
        subtitle={`${MONTH_NAMES[month - 1]} ${year}`}
        action={
          <form action="/reports" className="flex items-center gap-2">
            <select name="month" defaultValue={currentValue}>
              {monthOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
            >
              Ցույց տալ
            </button>
          </form>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Եկամուտ</div>
          <div className="text-2xl font-bold text-slate-800">
            {formatAMD(totalRevenue)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Ծախսեր</div>
          <div className="text-2xl font-bold text-slate-800">
            {formatAMD(totalExpenses)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Շահույթ</div>
          <div
            className={`text-2xl font-bold ${profit >= 0 ? "text-green-700" : "text-red-600"}`}
          >
            {formatAMD(profit)}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Այցեր</div>
          <div className="text-2xl font-bold text-slate-800">{visits.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Նոր հիվանդներ</div>
          <div className="text-2xl font-bold text-slate-800">{newPatients}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 mb-1">Հաշիվներ</div>
          <div className="text-2xl font-bold text-slate-800">
            {invoices.filter((i) => i.status !== "CANCELLED").length}
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Եկամուտ ըստ օրերի</h2>
          <span className="text-sm text-slate-500">
            Վերադարձող հիվանդներ՝{" "}
            <span className="font-semibold text-slate-700">{returnRate}%</span>
            <span className="text-slate-400">
              {" "}
              ({returningVisitors} վերադարձող / {newPatientVisitors} նոր)
            </span>
          </span>
        </div>
        <div className="p-5">
          <BarChart
            data={revenueByDay}
            formatValue={(v) => formatAMD(v)}
          />
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Այցեր ըստ բժիշկների</h2>
          </div>
          {doctorRows.length === 0 ? (
            <EmptyState message="Տվյալներ չկան" />
          ) : (
            <div className="p-5 space-y-3">
              {doctorRows.map(([name, count]) => (
                <div key={name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-700">{name}</span>
                    <span className="font-semibold">{count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-500 rounded-full"
                      style={{ width: `${(count / maxDoctorVisits) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Եկամուտ ըստ վճարման եղանակի
            </h2>
          </div>
          {byMethod.size === 0 ? (
            <EmptyState message="Վճարումներ չկան" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {[...byMethod.entries()].map(([method, sum]) => (
                <li
                  key={method}
                  className="px-5 py-3 flex justify-between text-sm"
                >
                  <span className="text-slate-700">
                    {PAYMENT_METHOD_LABELS[method] ?? method}
                  </span>
                  <span className="font-semibold">{formatAMD(sum)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Բժիշկների կոմիսիաներ
            </h2>
          </div>
          {commissionRows.length === 0 ? (
            <EmptyState message="Տվյալներ չկան" />
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Բժիշկ
                  </th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Հաշվարկված ծառայություններ
                  </th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    %
                  </th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Կոմիսիա
                  </th>
                </tr>
              </thead>
              <tbody>
                {commissionRows.map((r) => (
                  <tr key={r.name} className="border-t border-slate-100">
                    <td className="px-5 py-3 text-sm text-slate-700">{r.name}</td>
                    <td className="px-5 py-3 text-sm text-right">
                      {formatAMD(r.billed)}
                    </td>
                    <td className="px-5 py-3 text-sm text-right">{r.pct}%</td>
                    <td className="px-5 py-3 text-sm text-right font-medium">
                      {formatAMD(r.commission)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Թոփ ծառայություններ
            </h2>
          </div>
          {serviceRows.length === 0 ? (
            <EmptyState message="Տվյալներ չկան" />
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Ծառայություն
                  </th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Քանակ
                  </th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase px-5 py-3">
                    Գումար
                  </th>
                </tr>
              </thead>
              <tbody>
                {serviceRows.map(([name, { qty, sum }]) => (
                  <tr key={name} className="border-t border-slate-100">
                    <td className="px-5 py-3 text-sm text-slate-700">{name}</td>
                    <td className="px-5 py-3 text-sm text-right">{qty}</td>
                    <td className="px-5 py-3 text-sm text-right font-medium">
                      {formatAMD(sum)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
