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
import { formatDate } from "@/lib/format";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  await requireRole(...MODULE_ACCESS.inventory);
  const items = await db.inventoryItem.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const soon = new Date();
  soon.setMonth(soon.getMonth() + 2);

  return (
    <div>
      <PageHeader
        title="Պահեստ"
        subtitle="Դեղորայք և ծախսանյութեր"
        action={
          <PrimaryButtonLink href="/inventory/new">
            + Նոր ապրանք
          </PrimaryButtonLink>
        }
      />

      <Card>
        {items.length === 0 ? (
          <EmptyState message="Պահեստը դատարկ է" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Անվանում</th>
                  <th className={thCls}>Կատեգորիա</th>
                  <th className={`${thCls} text-right`}>Քանակ</th>
                  <th className={`${thCls} text-right`}>Նվազագույն</th>
                  <th className={thCls}>Պիտանելիություն</th>
                  <th className={thCls}>Կարգավիճակ</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const low = item.quantity <= item.minQuantity;
                  const expiring =
                    item.expiryDate && new Date(item.expiryDate) <= soon;
                  return (
                    <tr key={item.id} className={trCls}>
                      <td className={tdCls}>
                        <Link
                          href={`/inventory/${item.id}`}
                          className="font-medium text-slate-800 hover:text-sky-600"
                        >
                          {item.name}
                        </Link>
                      </td>
                      <td className={tdCls}>{item.category ?? "—"}</td>
                      <td className={`${tdCls} text-right font-semibold`}>
                        {item.quantity} {item.unit}
                      </td>
                      <td className={`${tdCls} text-right text-slate-400`}>
                        {item.minQuantity} {item.unit}
                      </td>
                      <td className={tdCls}>
                        {item.expiryDate ? (
                          <span className={expiring ? "text-red-600 font-medium" : ""}>
                            {formatDate(item.expiryDate)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={tdCls}>
                        <span className="flex gap-1.5">
                          {low && (
                            <Badge className="bg-red-100 text-red-800">
                              Պակասորդ
                            </Badge>
                          )}
                          {expiring && (
                            <Badge className="bg-amber-100 text-amber-800">
                              Ժամկետը մոտ է
                            </Badge>
                          )}
                          {!low && !expiring && (
                            <Badge className="bg-green-100 text-green-800">
                              Նորմալ
                            </Badge>
                          )}
                        </span>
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
