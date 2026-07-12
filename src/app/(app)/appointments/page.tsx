import Link from "next/link";
import { db } from "@/lib/db";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  PrimaryButtonLink,
} from "@/components/ui";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
  MONTH_NAMES,
  WEEKDAY_NAMES_SHORT,
} from "@/lib/labels";
import { formatTime, formatDateLong, dayRange, toDateInput } from "@/lib/format";

export const dynamic = "force-dynamic";

type Search = { date?: string; doctorId?: string; view?: string };

function qs(params: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const view = sp.view === "week" ? "week" : "day";
  const selectedDate = sp.date ? new Date(sp.date) : new Date();
  const dateStr = toDateInput(selectedDate);

  // week bounds (Monday-based)
  const weekStart = new Date(selectedDate);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const step = view === "week" ? 7 : 1;
  const prev = new Date(selectedDate);
  prev.setDate(prev.getDate() - step);
  const next = new Date(selectedDate);
  next.setDate(next.getDate() + step);

  const [doctors, appointments, pendingRequests] = await Promise.all([
    db.user.findMany({
      where: { role: "DOCTOR", active: true },
      orderBy: { lastName: "asc" },
    }),
    db.appointment.findMany({
      where: {
        startsAt:
          view === "week" ? { gte: weekStart, lt: weekEnd } : dayRange(selectedDate),
        ...(sp.doctorId ? { doctorId: sp.doctorId } : {}),
      },
      include: { patient: true, doctor: true, visit: true },
      orderBy: { startsAt: "asc" },
    }),
    db.bookingRequest.count({ where: { status: "PENDING" } }),
  ]);

  const shownDoctors = sp.doctorId
    ? doctors.filter((d) => d.id === sp.doctorId)
    : doctors;

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const subtitle =
    view === "week"
      ? `${weekStart.getDate()} ${MONTH_NAMES[weekStart.getMonth()].toLowerCase()}ի — ${new Date(weekEnd.getTime() - 1).getDate()} ${MONTH_NAMES[new Date(weekEnd.getTime() - 1).getMonth()].toLowerCase()}ի, ${weekStart.getFullYear()}`
      : formatDateLong(selectedDate);

  const base = { doctorId: sp.doctorId, view: sp.view };

  return (
    <div>
      <PageHeader
        title="Ընդունելություններ"
        subtitle={subtitle}
        action={
          <div className="flex gap-2">
            <Link
              href="/appointments/requests"
              className={`inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border ${
                pendingRequests > 0
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              🌐 Օնլայն հայտեր{pendingRequests > 0 ? ` (${pendingRequests})` : ""}
            </Link>
            <Link
              href="/appointments/calls"
              className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              📞 Զանգերի ցուցակ
            </Link>
            <PrimaryButtonLink href={`/appointments/new?date=${dateStr}`}>
              + Նոր գրանցում
            </PrimaryButtonLink>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6 no-print">
        <div className="flex items-center gap-1">
          <Link
            href={`/appointments${qs({ ...base, date: toDateInput(prev) })}`}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
          >
            ←
          </Link>
          <form action="/appointments" className="flex items-center gap-2">
            {sp.doctorId && (
              <input type="hidden" name="doctorId" value={sp.doctorId} />
            )}
            {sp.view && <input type="hidden" name="view" value={sp.view} />}
            <input type="date" name="date" defaultValue={dateStr} />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
            >
              Ցույց տալ
            </button>
          </form>
          <Link
            href={`/appointments${qs({ ...base, date: toDateInput(next) })}`}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
          >
            →
          </Link>
        </div>
        <Link
          href={`/appointments${qs({ ...base })}`}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm"
        >
          Այսօր
        </Link>

        {/* view toggle */}
        <div className="flex rounded-lg border border-slate-300 overflow-hidden">
          <Link
            href={`/appointments${qs({ doctorId: sp.doctorId, date: sp.date })}`}
            className={`px-3 py-2 text-sm ${view === "day" ? "bg-sky-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            Օր
          </Link>
          <Link
            href={`/appointments${qs({ doctorId: sp.doctorId, date: sp.date, view: "week" })}`}
            className={`px-3 py-2 text-sm ${view === "week" ? "bg-sky-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            Շաբաթ
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Link
            href={`/appointments${qs({ date: sp.date, view: sp.view })}`}
            className={`px-3 py-1.5 rounded-full text-sm border ${!sp.doctorId ? "bg-sky-600 text-white border-sky-600" : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"}`}
          >
            Բոլորը
          </Link>
          {doctors.map((d) => (
            <Link
              key={d.id}
              href={`/appointments${qs({ date: sp.date, view: sp.view, doctorId: d.id })}`}
              className={`px-3 py-1.5 rounded-full text-sm border ${sp.doctorId === d.id ? "bg-sky-600 text-white border-sky-600" : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"}`}
            >
              {d.lastName} {d.firstName[0]}.
            </Link>
          ))}
        </div>
      </div>

      {view === "day" ? (
        /* ── Day view: column per doctor ─────────────────── */
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: `repeat(${Math.max(shownDoctors.length, 1)}, minmax(240px, 1fr))`,
          }}
        >
          {shownDoctors.map((doc) => {
            const docAppointments = appointments.filter(
              (a) => a.doctorId === doc.id
            );
            return (
              <Card key={doc.id} className="overflow-hidden">
                <div className="px-4 py-3 bg-slate-800 text-white">
                  <div className="font-medium text-sm">
                    {doc.lastName} {doc.firstName}
                  </div>
                  <div className="text-xs text-slate-300">
                    {doc.specialty ?? ""} · {docAppointments.length} գրանցում
                  </div>
                </div>
                {docAppointments.length === 0 ? (
                  <EmptyState message="Գրանցումներ չկան" />
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {docAppointments.map((a) => (
                      <li key={a.id}>
                        <Link
                          href={`/appointments/${a.id}`}
                          className="block px-4 py-3 hover:bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-800">
                              {formatTime(a.startsAt)}
                            </span>
                            <Badge className={APPOINTMENT_STATUS_COLORS[a.status]}>
                              {APPOINTMENT_STATUS_LABELS[a.status]}
                            </Badge>
                          </div>
                          <div className="text-sm text-slate-700 mt-0.5">
                            {a.patient.lastName} {a.patient.firstName}
                          </div>
                          {a.reason && (
                            <div className="text-xs text-slate-400 truncate">
                              {a.reason}
                            </div>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        /* ── Week view: column per day ────────────────────── */
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(7, 1fr)" }}>
          {weekDays.map((day) => {
            const dayStr = toDateInput(day);
            const isToday = dayStr === toDateInput(new Date());
            const dayAppointments = appointments.filter(
              (a) => toDateInput(a.startsAt) === dayStr
            );
            return (
              <Card key={dayStr} className="overflow-hidden min-w-0">
                <Link
                  href={`/appointments${qs({ doctorId: sp.doctorId, date: dayStr })}`}
                  className={`block px-3 py-2 text-center ${isToday ? "bg-sky-600 text-white" : "bg-slate-800 text-white"}`}
                >
                  <div className="text-xs opacity-80">
                    {WEEKDAY_NAMES_SHORT[day.getDay()]}
                  </div>
                  <div className="font-semibold text-sm">{day.getDate()}</div>
                </Link>
                {dayAppointments.length === 0 ? (
                  <div className="py-6 text-center text-slate-300 text-xs">—</div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {dayAppointments.map((a) => (
                      <li key={a.id}>
                        <Link
                          href={`/appointments/${a.id}`}
                          className={`block px-2 py-1.5 hover:bg-slate-50 border-l-2 ${
                            a.status === "CANCELLED" || a.status === "NO_SHOW"
                              ? "border-slate-200 opacity-50"
                              : a.status === "COMPLETED"
                                ? "border-green-400"
                                : "border-sky-400"
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-700">
                            {formatTime(a.startsAt)}
                          </div>
                          <div className="text-xs text-slate-600 truncate">
                            {a.patient.lastName} {a.patient.firstName[0]}.
                          </div>
                          {!sp.doctorId && (
                            <div className="text-[10px] text-slate-400 truncate">
                              {a.doctor.lastName}
                            </div>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
