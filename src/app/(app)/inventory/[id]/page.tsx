import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Card, Badge, EmptyState } from "@/components/ui";
import { MOVEMENT_TYPE_LABELS } from "@/lib/labels";
import { formatDate, formatDateTime } from "@/lib/format";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { recordMovement } from "../actions";

export const dynamic = "force-dynamic";

const TYPE_COLORS: Record<string, string> = {
  IN: "bg-green-100 text-green-800",
  OUT: "bg-red-100 text-red-800",
  ADJUST: "bg-blue-100 text-blue-800",
};

export default async function InventoryItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(...MODULE_ACCESS.inventory);
  const { id } = await params;
  const item = await db.inventoryItem.findUnique({
    where: { id },
    include: { movements: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!item) notFound();

  return (
    <div className="max-w-3xl">
      <div className="mb-4 no-print">
        <Link href="/inventory" className="text-sm text-sky-600 hover:underline">
          ← Պահեստ
        </Link>
      </div>
      <PageHeader
        title={item.name}
        subtitle={`${item.category ?? ""} · Մնացորդ՝ ${item.quantity} ${item.unit}${
          item.expiryDate ? ` · Պիտանելի մինչև ${formatDate(item.expiryDate)}` : ""
        }`}
      />

      <Card className="p-6 mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Գրանցել շարժ</h2>
        <form
          action={recordMovement.bind(null, item.id)}
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label htmlFor="type">Տեսակ</label>
            <select id="type" name="type" className="w-44">
              <option value="IN">Մուտք (համալրում)</option>
              <option value="OUT">Ելք (ծախս)</option>
              <option value="ADJUST">Ճշգրտում (նոր մնացորդ)</option>
            </select>
          </div>
          <div>
            <label htmlFor="qty">Քանակ</label>
            <input
              id="qty"
              name="qty"
              type="number"
              min={1}
              required
              className="w-28"
            />
          </div>
          <div className="flex-1 min-w-48">
            <label htmlFor="reason">Պատճառ / նշում</label>
            <input id="reason" name="reason" className="w-full" />
          </div>
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5"
          >
            Գրանցել
          </button>
        </form>
      </Card>

      <Card>
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Շարժերի պատմություն</h2>
        </div>
        {item.movements.length === 0 ? (
          <EmptyState message="Շարժեր չկան" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {item.movements.map((m) => (
              <li
                key={m.id}
                className="px-5 py-3 flex items-center justify-between text-sm"
              >
                <div>
                  <span className="text-slate-500 mr-3">
                    {formatDateTime(m.createdAt)}
                  </span>
                  {m.reason && <span className="text-slate-600">{m.reason}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={TYPE_COLORS[m.type]}>
                    {MOVEMENT_TYPE_LABELS[m.type]}
                  </Badge>
                  <span className="font-semibold w-16 text-right">
                    {m.type === "OUT" ? "−" : m.type === "IN" ? "+" : ""}
                    {m.qty} {item.unit}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
