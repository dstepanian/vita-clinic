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
import { formatAMD } from "@/lib/format";
import {
  saveService,
  toggleService,
  addConsumable,
  removeConsumable,
} from "../billing/actions";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const session = await requireRole(...MODULE_ACCESS.services);
  const isAdmin = session.role === "ADMIN";

  const [services, inventoryItems] = await Promise.all([
    db.service.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      include: { consumables: { include: { item: true } } },
    }),
    db.inventoryItem.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Ծառայություններ"
        subtitle="Գնացուցակ"
      />

      {isAdmin && (
        <Card className="p-5 mb-6">
          <h2 className="font-semibold text-slate-800 mb-3">
            Ավելացնել ծառայություն
          </h2>
          <form action={saveService} className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-52">
              <label htmlFor="name">Անվանում *</label>
              <input id="name" name="name" required className="w-full" />
            </div>
            <div>
              <label htmlFor="category">Կատեգորիա</label>
              <input
                id="category"
                name="category"
                list="categories"
                className="w-48"
              />
              <datalist id="categories">
                {[...new Set(services.map((s) => s.category).filter(Boolean))].map(
                  (c) => (
                    <option key={c} value={c!} />
                  )
                )}
              </datalist>
            </div>
            <div>
              <label htmlFor="price">Գին (֏) *</label>
              <input
                id="price"
                name="price"
                type="number"
                min={0}
                required
                className="w-32"
              />
            </div>
            <button
              type="submit"
              className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5"
            >
              Ավելացնել
            </button>
          </form>
        </Card>
      )}

      <Card>
        {services.length === 0 ? (
          <EmptyState message="Ծառայություններ չկան" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Անվանում</th>
                <th className={thCls}>Կատեգորիա</th>
                <th className={`${thCls} text-right`}>Գին</th>
                <th className={thCls}>Կարգավիճակ</th>
                {isAdmin && <th className={thCls}></th>}
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className={trCls}>
                  <td className={`${tdCls} font-medium text-slate-800`}>
                    {s.name}
                  </td>
                  <td className={tdCls}>{s.category ?? "—"}</td>
                  <td className={`${tdCls} text-right font-medium`}>
                    {formatAMD(s.price)}
                  </td>
                  <td className={tdCls}>
                    <Badge
                      className={
                        s.active
                          ? "bg-green-100 text-green-800"
                          : "bg-slate-100 text-slate-500"
                      }
                    >
                      {s.active ? "Ակտիվ" : "Անջատված"}
                    </Badge>
                  </td>
                  {isAdmin && (
                    <td className={`${tdCls} text-right`}>
                      <form action={toggleService.bind(null, s.id, !s.active)}>
                        <button
                          type="submit"
                          className="text-xs text-sky-600 hover:underline"
                        >
                          {s.active ? "Անջատել" : "Միացնել"}
                        </button>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {isAdmin && (
        <Card className="mt-6">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Ծախսանյութերի կապեր
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Հաշիվ կազմելիս կապված ապրանքներն ավտոմատ դուրս են գրվում
              պահեստից
            </p>
          </div>

          <form
            action={addConsumable}
            className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-48">
              <label htmlFor="c-service">Ծառայություն</label>
              <select id="c-service" name="serviceId" required className="w-full">
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-48">
              <label htmlFor="c-item">Ապրանք</label>
              <select id="c-item" name="itemId" required className="w-full">
                {inventoryItems.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="c-qty">Քնկ</label>
              <input
                id="c-qty"
                name="qty"
                type="number"
                min={1}
                defaultValue={1}
                className="w-20"
              />
            </div>
            <button
              type="submit"
              className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2.5"
            >
              Կապել
            </button>
          </form>

          <ul className="divide-y divide-slate-100">
            {services
              .filter((s) => s.consumables.length > 0)
              .map((s) => (
                <li key={s.id} className="px-5 py-3 text-sm">
                  <span className="font-medium text-slate-800">{s.name}</span>
                  <span className="text-slate-400"> → </span>
                  {s.consumables.map((c, i) => (
                    <span key={c.id} className="text-slate-600">
                      {i > 0 && ", "}
                      {c.item.name} ×{c.qty}{" "}
                      <form
                        action={removeConsumable.bind(null, c.id)}
                        className="inline"
                      >
                        <button
                          type="submit"
                          className="text-slate-300 hover:text-red-500"
                          aria-label="Հեռացնել"
                        >
                          ✕
                        </button>
                      </form>
                    </span>
                  ))}
                </li>
              ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
