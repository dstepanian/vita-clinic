import Link from "next/link";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { formatTime, formatDateLong, dayRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CallsPage() {
  await requireSession();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const appointments = await db.appointment.findMany({
    where: { startsAt: dayRange(tomorrow), status: "SCHEDULED" },
    include: {
      patient: true,
      doctor: true,
      smsMessages: { where: { kind: "REMINDER" } },
    },
    orderBy: { startsAt: "asc" },
  });

  return (
    <div className="max-w-4xl">
      <div className="mb-4 no-print">
        <Link
          href="/appointments"
          className="text-sm text-sky-600 hover:underline"
        >
          ← Ընդունելություններ
        </Link>
      </div>
      <PageHeader
        title="Վաղվա զանգերի ցուցակ"
        subtitle={`${formatDateLong(tomorrow)} · ${appointments.length} գրանցում`}
      />

      <Card>
        {appointments.length === 0 ? (
          <EmptyState message="Վաղը գրանցումներ չկան" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Ժամ</th>
                <th className={thCls}>Հիվանդ</th>
                <th className={thCls}>Հեռախոս</th>
                <th className={thCls}>Բժիշկ</th>
                <th className={thCls}>SMS հիշեցում</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a.id} className={trCls}>
                  <td className={`${tdCls} font-semibold`}>
                    <Link
                      href={`/appointments/${a.id}`}
                      className="hover:text-sky-600"
                    >
                      {formatTime(a.startsAt)}
                    </Link>
                  </td>
                  <td className={tdCls}>
                    {a.patient.lastName} {a.patient.firstName}
                  </td>
                  <td className={`${tdCls} font-medium whitespace-nowrap`}>
                    {a.patient.phone ?? (
                      <span className="text-red-500">հեռախոս չկա</span>
                    )}
                  </td>
                  <td className={tdCls}>
                    {a.doctor.lastName} {a.doctor.firstName}
                  </td>
                  <td className={tdCls}>
                    {a.smsMessages.length > 0 ? (
                      <Badge className="bg-green-100 text-green-800">
                        Ուղարկված
                      </Badge>
                    ) : (
                      <Badge className="bg-slate-100 text-slate-500">
                        Չուղարկված
                      </Badge>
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
