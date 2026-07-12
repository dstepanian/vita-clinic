import { db } from "@/lib/db";
import { requireRole } from "@/lib/authz";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  LOGIN: "Մուտք",
  LOGIN_FAILED: "Ձախողված մուտք",
  PATIENT_CREATE: "Հիվանդի գրանցում",
  PATIENT_UPDATE: "Հիվանդի խմբագրում",
  VISIT_CREATE: "Այց",
  APPOINTMENT_CREATE: "Ընդունելություն",
  APPOINTMENT_STATUS: "Կարգավիճակի փոփոխում",
  INVOICE_CREATE: "Հաշիվ",
  INVOICE_CANCEL: "Հաշվի չեղարկում",
  PAYMENT_ADD: "Վճարում",
  LAB_ORDER_CREATE: "Լաբ. պատվեր",
  LAB_COMPLETE: "Լաբ. ավարտ",
  LAB_CANCEL: "Լաբ. չեղարկում",
  INVENTORY_CREATE: "Նոր ապրանք",
  STOCK_MOVE: "Պահեստի շարժ",
  STAFF_CREATE: "Նոր աշխատակից",
  STAFF_ENABLE: "Հաշվի միացում",
  STAFF_DISABLE: "Հաշվի անջատում",
  STAFF_PASSWORD_RESET: "Գաղտնաբառի փոփոխում",
  DOCUMENT_UPLOAD: "Փաստաթղթի վերբեռնում",
  DOCUMENT_DELETE: "Փաստաթղթի ջնջում",
};

function actionColor(action: string): string {
  if (action === "LOGIN_FAILED") return "bg-red-100 text-red-800";
  if (action.endsWith("_CANCEL") || action.endsWith("_DELETE") || action === "STAFF_DISABLE")
    return "bg-amber-100 text-amber-800";
  if (action === "LOGIN") return "bg-slate-100 text-slate-600";
  return "bg-sky-100 text-sky-800";
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  await requireRole("ADMIN");
  const { action } = await searchParams;

  const logs = await db.auditLog.findMany({
    where: action ? { action } : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Գործողությունների մատյան"
        subtitle="Ով, երբ և ինչ է արել համակարգում"
      />

      <Card>
        {logs.length === 0 ? (
          <EmptyState message="Գրառումներ չկան" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Ամսաթիվ</th>
                  <th className={thCls}>Աշխատակից</th>
                  <th className={thCls}>Գործողություն</th>
                  <th className={thCls}>Մանրամասն</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className={trCls}>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className={tdCls}>{log.userName}</td>
                    <td className={tdCls}>
                      <Badge className={actionColor(log.action)}>
                        {ACTION_LABELS[log.action] ?? log.action}
                      </Badge>
                    </td>
                    <td className={`${tdCls} max-w-md`}>
                      <span className="line-clamp-2">{log.summary ?? "—"}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
