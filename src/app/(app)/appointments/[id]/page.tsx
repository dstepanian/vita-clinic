import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Card, Badge } from "@/components/ui";
import {
  APPOINTMENT_STATUS_LABELS,
  APPOINTMENT_STATUS_COLORS,
} from "@/lib/labels";
import { formatDateTime, ageLabel } from "@/lib/format";
import { setAppointmentStatus, sendReminder } from "../actions";

export const dynamic = "force-dynamic";

export default async function AppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const appointment = await db.appointment.findUnique({
    where: { id },
    include: {
      patient: true,
      doctor: true,
      visit: true,
      smsMessages: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!appointment) notFound();

  const a = appointment;
  const returnTo = `/appointments/${a.id}`;

  const transitions: { status: string; label: string; cls: string }[] = [];
  if (a.status === "SCHEDULED") {
    transitions.push(
      { status: "ARRIVED", label: "Նշել՝ ժամանել է", cls: "bg-amber-600 hover:bg-amber-700" },
      { status: "CANCELLED", label: "Չեղարկել", cls: "bg-slate-500 hover:bg-slate-600" },
      { status: "NO_SHOW", label: "Չի ներկայացել", cls: "bg-red-600 hover:bg-red-700" }
    );
  } else if (a.status === "ARRIVED") {
    transitions.push({
      status: "IN_PROGRESS",
      label: "Սկսել ընդունելությունը",
      cls: "bg-purple-600 hover:bg-purple-700",
    });
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Ընդունելություն"
        subtitle={formatDateTime(a.startsAt)}
      />

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Badge className={APPOINTMENT_STATUS_COLORS[a.status]}>
            {APPOINTMENT_STATUS_LABELS[a.status]}
          </Badge>
          <span className="text-sm text-slate-500">{a.duration} րոպե</span>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-slate-500 mb-1">Հիվանդ</div>
            <Link
              href={`/patients/${a.patient.id}`}
              className="font-medium text-sky-600 hover:underline"
            >
              {a.patient.lastName} {a.patient.firstName} (№
              {a.patient.cardNumber})
            </Link>
            <div className="text-slate-500 mt-0.5">
              {ageLabel(a.patient.dob)}
              {a.patient.phone ? ` · ${a.patient.phone}` : ""}
            </div>
          </div>
          <div>
            <div className="text-slate-500 mb-1">Բժիշկ</div>
            <div className="font-medium text-slate-800">
              {a.doctor.lastName} {a.doctor.firstName}
            </div>
            <div className="text-slate-500 mt-0.5">
              {a.doctor.specialty ?? ""}
            </div>
          </div>
        </div>

        {a.reason && (
          <div className="text-sm">
            <div className="text-slate-500 mb-1">Այցի պատճառ</div>
            <div className="text-slate-800">{a.reason}</div>
          </div>
        )}

        {a.patient.allergies && (
          <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-2">
            ⚠️ <strong>Ալերգիաներ՝</strong> {a.patient.allergies}
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          {transitions.map((t) => (
            <form
              key={t.status}
              action={setAppointmentStatus.bind(null, a.id, t.status, returnTo)}
            >
              <button
                type="submit"
                className={`text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors ${t.cls}`}
              >
                {t.label}
              </button>
            </form>
          ))}

          {(a.status === "ARRIVED" || a.status === "IN_PROGRESS") &&
            !a.visit && (
              <Link
                href={`/patients/${a.patient.id}/visits/new?appointmentId=${a.id}`}
                className="bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                Ձևակերպել այցը →
              </Link>
            )}

          {a.visit && (
            <Link
              href={`/patients/${a.patient.id}/visits/${a.visit.id}`}
              className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
            >
              Դիտել այցի քաղվածքը →
            </Link>
          )}

          {a.status === "SCHEDULED" && a.patient.phone && (
            <form action={sendReminder.bind(null, a.id)}>
              <button
                type="submit"
                className="text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
              >
                📱 Ուղարկել SMS հիշեցում
              </button>
            </form>
          )}
        </div>

        {a.smsMessages.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
              Ուղարկված SMS-ներ
            </div>
            <ul className="space-y-2">
              {a.smsMessages.map((m) => (
                <li key={m.id} className="text-sm flex items-start gap-2">
                  <Badge
                    className={
                      m.status === "FAILED"
                        ? "bg-red-100 text-red-800"
                        : m.status === "LOGGED"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-green-100 text-green-800"
                    }
                  >
                    {m.status === "FAILED"
                      ? "Ձախողված"
                      : m.status === "LOGGED"
                        ? "Գրանցված (թեստ)"
                        : "Ուղարկված"}
                  </Badge>
                  <span className="text-slate-600">
                    {formatDateTime(m.createdAt)} · {m.body}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
