"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { dayRange, formatDateTime } from "@/lib/format";
import { audit } from "@/lib/audit";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/labels";

export async function createAppointment(formData: FormData) {
  await requireSession();

  const patientId = String(formData.get("patientId") ?? "");
  const doctorId = String(formData.get("doctorId") ?? "");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const duration = Number(formData.get("duration") ?? 30);
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!patientId || !doctorId || !date || !time) {
    throw new Error("Պարտադիր դաշտերը լրացված չեն");
  }

  const startsAt = new Date(`${date}T${time}`);
  const endsAt = new Date(startsAt.getTime() + duration * 60_000);

  // Double-booking guard: reject if the doctor already has an active
  // appointment overlapping [startsAt, endsAt).
  const sameDay = await db.appointment.findMany({
    where: {
      doctorId,
      startsAt: dayRange(startsAt),
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startsAt: true, duration: true },
  });
  const conflict = sameDay.find((a) => {
    const aEnd = new Date(a.startsAt.getTime() + a.duration * 60_000);
    return a.startsAt < endsAt && aEnd > startsAt;
  });
  if (conflict) {
    const params = new URLSearchParams({
      error: "conflict",
      conflictTime: `${String(conflict.startsAt.getHours()).padStart(2, "0")}:${String(conflict.startsAt.getMinutes()).padStart(2, "0")}`,
      patientId,
      doctorId,
      date,
      time,
      duration: String(duration),
      ...(reason ? { reason } : {}),
    });
    redirect(`/appointments/new?${params}`);
  }

  const appointment = await db.appointment.create({
    data: { patientId, doctorId, startsAt, duration, reason },
  });

  await audit("APPOINTMENT_CREATE", {
    entity: "Appointment",
    entityId: appointment.id,
    summary: `Գրանցում ${formatDateTime(startsAt)}-ին`,
  });

  revalidatePath("/appointments");
  redirect(`/appointments?date=${date}`);
}

export async function sendReminder(appointmentId: string) {
  await requireSession();

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: { patient: true, doctor: true },
  });
  if (!appointment) throw new Error("Ընդունելությունը չի գտնվել");

  const { sendAppointmentReminder } = await import("@/lib/sms");
  await sendAppointmentReminder(appointment);

  revalidatePath(`/appointments/${appointmentId}`);
}

export async function setAppointmentStatus(
  id: string,
  status: string,
  returnTo: string
) {
  await requireSession();
  await db.appointment.update({ where: { id }, data: { status } });
  await audit("APPOINTMENT_STATUS", {
    entity: "Appointment",
    entityId: id,
    summary: `Կարգավիճակ՝ ${APPOINTMENT_STATUS_LABELS[status] ?? status}`,
  });
  revalidatePath("/appointments");
  revalidatePath("/");
  redirect(returnTo);
}
