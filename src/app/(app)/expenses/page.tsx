import { db } from "@/lib/db";
import { requireRole } from "@/lib/authz";
import {
  PageHeader,
  Card,
  EmptyState,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { MONTH_NAMES } from "@/lib/labels";
import { formatAMD, formatDate, toDateInput } from "@/lib/format";
import { createExpense, deleteExpense } from "./actions";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  "Աշխատավարձ",
  "Վարձակալություն",
  "Կոմունալ",
  "Դեղորայք և նյութեր",
  "Սարքավորումներ",
  "Գովազդ",
  "Հարկեր",
  "Այլ",
];

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireRole("ADMIN");

  const sp = await searchParams;
  const now = new Date();
  const [year, month] = sp.month
    ? sp.month.split("-").map(Number)
    : [now.getFullYear(), now.getMonth() + 1];
  const range = {
    gte: new Date(year, month - 1, 1),
    lt: new Date(year, month, 1),
  };

  const expenses = await db.expense.findMany({
    where: { date: range },
    orderBy: { date: "desc" },
  });
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const byCategory = new Map<string, number>();
  for (const e of expenses) {
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  }

  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`,
    };
  });

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Ծախսեր"
        subtitle={`${MONTH_NAMES[month - 1]} ${year} · Ընդամենը՝ ${formatAMD(total)}`}
        action={
          <form action="/expenses" className="flex items-center gap-2">
            <select
              name="month"
              defaultValue={`${year}-${String(month).padStart(2, "0")}`}
            >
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

      <Card className="p-5 mb-6">
        <h2 className="font-semibold text-slate-800 mb-3">Գրանցել ծախս</h2>
        <form action={createExpense} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="date">Ամսաթիվ</label>
            <input
              id="date"
              name="date"
              type="date"
              defaultValue={toDateInput(new Date())}
              className="w-40"
            />
          </div>
          <div>
            <label htmlFor="category">Կատեգորիա *</label>
            <select id="category" name="category" required className="w-48">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="amount">Գումար (֏) *</label>
            <input
              id="amount"
              name="amount"
              type="number"
              min={1}
              required
              className="w-36"
            />
          </div>
          <div className="flex-1 min-w-40">
            <label htmlFor="notes">Նշում</label>
            <input id="notes" name="notes" className="w-full" />
          </div>
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5"
          >
            Գրանցել
          </button>
        </form>
      </Card>

      {byCategory.size > 0 && (
        <div className="flex flex-wrap gap-3 mb-4">
          {[...byCategory.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([cat, sum]) => (
              <span
                key={cat}
                className="text-sm bg-white border border-slate-200 rounded-full px-3 py-1"
              >
                {cat}՝ <span className="font-semibold">{formatAMD(sum)}</span>
              </span>
            ))}
        </div>
      )}

      <Card>
        {expenses.length === 0 ? (
          <EmptyState message="Այս ամսում ծախսեր չկան" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Ամսաթիվ</th>
                <th className={thCls}>Կատեգորիա</th>
                <th className={`${thCls} text-right`}>Գումար</th>
                <th className={thCls}>Նշում</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id} className={trCls}>
                  <td className={tdCls}>{formatDate(e.date)}</td>
                  <td className={tdCls}>{e.category}</td>
                  <td className={`${tdCls} text-right font-medium`}>
                    {formatAMD(e.amount)}
                  </td>
                  <td className={tdCls}>{e.notes ?? "—"}</td>
                  <td className={`${tdCls} text-right`}>
                    <form action={deleteExpense.bind(null, e.id)}>
                      <button
                        type="submit"
                        className="text-xs text-slate-400 hover:text-red-500"
                      >
                        Ջնջել
                      </button>
                    </form>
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
