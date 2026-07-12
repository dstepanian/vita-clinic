import Link from "next/link";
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

const STATUS_LABELS: Record<string, string> = {
  SENT: "Ուղարկված",
  LOGGED: "Գրանցված (թեստ)",
  FAILED: "Ձախողված",
};
const STATUS_COLORS: Record<string, string> = {
  SENT: "bg-green-100 text-green-800",
  LOGGED: "bg-slate-100 text-slate-600",
  FAILED: "bg-red-100 text-red-800",
};

export default async function SmsPage() {
  await requireRole("ADMIN", "RECEPTIONIST");

  const messages = await db.smsMessage.findMany({
    include: { patient: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const provider = process.env.SMS_PROVIDER ?? "log";

  return (
    <div>
      <PageHeader
        title="SMS հաղորդագրություններ"
        subtitle={`Մատակարար՝ ${provider === "log" ? "թեստային ռեժիմ (չի ուղարկվում)" : provider}`}
      />

      {provider === "log" && (
        <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-lg px-4 py-3">
          Թեստային ռեժիմ. հաղորդագրությունները գրանցվում են, բայց չեն
          ուղարկվում։ Իրական ուղարկման համար <code>.env</code> ֆայլում լրացրեք
          SMS մատակարարի տվյալները (SMS_PROVIDER, TWILIO_*)։
        </div>
      )}

      <Card>
        {messages.length === 0 ? (
          <EmptyState message="Հաղորդագրություններ չկան" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Ամսաթիվ</th>
                  <th className={thCls}>Հեռախոս</th>
                  <th className={thCls}>Հիվանդ</th>
                  <th className={thCls}>Տեսակ</th>
                  <th className={thCls}>Տեքստ</th>
                  <th className={thCls}>Կարգավիճակ</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id} className={trCls}>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      {formatDateTime(m.createdAt)}
                    </td>
                    <td className={tdCls}>{m.phone}</td>
                    <td className={tdCls}>
                      {m.patient ? (
                        <Link
                          href={`/patients/${m.patient.id}`}
                          className="hover:text-sky-600"
                        >
                          {m.patient.lastName} {m.patient.firstName}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={tdCls}>
                      {m.kind === "REMINDER" ? "Հիշեցում" : "Ձեռքով"}
                    </td>
                    <td className={`${tdCls} max-w-md`}>
                      <span className="line-clamp-2">{m.body}</span>
                      {m.error && (
                        <span className="block text-xs text-red-600 mt-0.5">
                          {m.error}
                        </span>
                      )}
                    </td>
                    <td className={tdCls}>
                      <Badge className={STATUS_COLORS[m.status]}>
                        {STATUS_LABELS[m.status] ?? m.status}
                      </Badge>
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
