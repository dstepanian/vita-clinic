import Link from "next/link";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { Card, Badge, EmptyState } from "@/components/ui";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
} from "@/lib/labels";
import { formatAMD, formatDateLong, formatTime, dayRange } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession();
  const today = dayRange(new Date());
  const isDoctor = session.role === "DOCTOR";

  const [
    todaysAppointments,
    todaysVisitCount,
    todaysPayments,
    patientCount,
    lowStock,
    pendingLabCount,
    unpaidCount,
    pendingBookings,
  ] = await Promise.all([
    db.appointment.findMany({
      // doctors see their own day, everyone else sees the whole clinic
      where: { startsAt: today, ...(isDoctor ? { doctorId: session.id } : {}) },
      include: { patient: true, doctor: true },
      orderBy: { startsAt: "asc" },
    }),
    db.visit.count({
      where: { date: today, ...(isDoctor ? { doctorId: session.id } : {}) },
    }),
    db.payment.aggregate({
      where: { paidAt: today },
      _sum: { amount: true },
    }),
    db.patient.count(),
    db.$queryRaw<
      { id: string; name: string; quantity: number; minQuantity: number; unit: string }[]
    >`SELECT id, name, quantity, minQuantity, unit FROM InventoryItem WHERE quantity <= minQuantity ORDER BY quantity ASC LIMIT 8`,
    db.labOrder.count({ where: { status: { in: ["ORDERED", "IN_PROGRESS"] } } }),
    db.invoice.count({ where: { status: { in: ["UNPAID", "PARTIAL"] } } }),
    db.bookingRequest.count({ where: { status: "PENDING" } }),
  ]);

  const stats = [
    {
      label: isDoctor ? "Իմ ընդունելություններն այսօր" : "Այսօրվա ընդունելություններ",
      value: todaysAppointments.length,
      href: "/appointments",
    },
    {
      label: isDoctor ? "Իմ այցերն այսօր" : "Այսօրվա այցեր",
      value: todaysVisitCount,
      href: "/patients",
    },
    ...(isDoctor
      ? []
      : [
          {
            label: "Այսօրվա մուտքեր",
            value: formatAMD(todaysPayments._sum.amount ?? 0) as string | number,
            href: "/billing",
          },
        ]),
    { label: "Հիվանդներ", value: patientCount, href: "/patients" },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">
          Բարի գալուստ, {session.name}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5 capitalize">
          {formatDateLong(new Date())}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="p-4 hover:border-sky-300 transition-colors h-full">
              <div className="text-xs text-slate-500 mb-1">{s.label}</div>
              <div className="text-2xl font-bold text-slate-800">{s.value}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">
              {isDoctor ? "Իմ օրը" : "Այսօրվա ընդունելություններ"}
            </h2>
            <Link
              href="/appointments"
              className="text-sm text-sky-600 hover:underline"
            >
              Բոլորը →
            </Link>
          </div>
          {todaysAppointments.length === 0 ? (
            <EmptyState message="Այսօր ընդունելություններ չկան" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {todaysAppointments.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/appointments/${a.id}`}
                    className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50"
                  >
                    <div className="w-14 text-sm font-semibold text-slate-700">
                      {formatTime(a.startsAt)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-slate-800 truncate">
                        {a.patient.lastName} {a.patient.firstName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {a.doctor.lastName} {a.doctor.firstName}
                        {a.reason ? ` · ${a.reason}` : ""}
                      </div>
                    </div>
                    <Badge className={APPOINTMENT_STATUS_COLORS[a.status]}>
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Ուշադրություն</h2>
            </div>
            <ul className="divide-y divide-slate-100 text-sm">
              <li className="px-5 py-3 flex justify-between">
                <Link
                  href="/appointments/requests"
                  className="text-slate-700 hover:text-sky-600"
                >
                  Օնլայն հայտեր
                </Link>
                <span
                  className={`font-semibold ${pendingBookings > 0 ? "text-amber-600" : ""}`}
                >
                  {pendingBookings}
                </span>
              </li>
              <li className="px-5 py-3 flex justify-between">
                <Link href="/lab" className="text-slate-700 hover:text-sky-600">
                  Սպասվող լաբ. պատվերներ
                </Link>
                <span className="font-semibold">{pendingLabCount}</span>
              </li>
              <li className="px-5 py-3 flex justify-between">
                <Link
                  href="/billing?status=UNPAID"
                  className="text-slate-700 hover:text-sky-600"
                >
                  Չվճարված հաշիվներ
                </Link>
                <span className="font-semibold">{unpaidCount}</span>
              </li>
            </ul>
          </Card>

          <Card>
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">
                Պահեստի պակասորդ
              </h2>
            </div>
            {lowStock.length === 0 ? (
              <EmptyState message="Պակասորդ չկա" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {lowStock.map((item) => (
                  <li
                    key={item.id}
                    className="px-5 py-3 flex items-center justify-between text-sm"
                  >
                    <span className="text-slate-700 truncate">{item.name}</span>
                    <Badge className="bg-red-100 text-red-800">
                      {item.quantity} {item.unit}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
