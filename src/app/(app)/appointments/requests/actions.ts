"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { withUniqueRetry } from "@/lib/numbering";
import { dayRange, formatDateTime } from "@/lib/format";

export async function confirmRequest(requestId: string) {
  await requireSession();

  const request = await db.bookingRequest.findUnique({ where: { id: requestId } });
  if (!request || request.status !== "PENDING") return;

  // re-check the slot against real appointments
  const slotEnd = new Date(request.startsAt.getTime() + 30 * 60_000);
  const sameDay = await db.appointment.findMany({
    where: {
      doctorId: request.doctorId,
      startsAt: dayRange(request.startsAt),
      status: { notIn: ["CANCELLED", "NO_SHOW"] },
    },
    select: { startsAt: true, duration: true },
  });
  const clash = sameDay.some((a) => {
    const aEnd = new Date(a.startsAt.getTime() + a.duration * 60_000);
    return a.startsAt < slotEnd && aEnd > request.startsAt;
  });
  if (clash) {
    redirect("/appointments/requests?error=conflict");
  }

  // reuse patient by phone, otherwise register a stub to fix on arrival
  let patient = await db.patient.findFirst({ where: { phone: request.phone } });
  if (!patient) {
    patient = await withUniqueRetry(async () => {
      const last = await db.patient.aggregate({ _max: { cardNumber: true } });
      return db.patient.create({
        data: {
          cardNumber: (last._max.cardNumber ?? 1000) + 1,
          firstName: request.firstName,
          lastName: request.lastName,
          phone: request.phone,
          dob: new Date("1900-01-01"),
          gender: "MALE",
          notes:
            "Գրանցվել է օնլայն հայտից — ծննդյան ամսաթիվը և սեռը ճշտել այցի ժամանակ։",
        },
      });
    });
    await audit("PATIENT_CREATE", {
      entity: "Patient",
      entityId: patient.id,
      summary: `Օնլայն հայտից՝ ${patient.lastName} ${patient.firstName} (№${patient.cardNumber}) — տվյալները ճշտել`,
    });
  }

  const appointment = await db.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: request.doctorId,
      startsAt: request.startsAt,
      duration: 30,
      reason: request.notes,
    },
  });

  await db.bookingRequest.update({
    where: { id: requestId },
    data: { status: "CONFIRMED" },
  });

  await audit("BOOKING_CONFIRM", {
    entity: "Appointment",
    entityId: appointment.id,
    summary: `Հաստատվել է օնլայն հայտը՝ ${request.lastName} ${request.firstName}, ${formatDateTime(request.startsAt)}`,
  });

  revalidatePath("/appointments/requests");
  revalidatePath("/appointments");
  revalidatePath("/");
}

export async function rejectRequest(requestId: string) {
  await requireSession();
  const request = await db.bookingRequest.update({
    where: { id: requestId },
    data: { status: "REJECTED" },
  });
  await audit("BOOKING_REJECT", {
    entity: "BookingRequest",
    entityId: requestId,
    summary: `Մերժվել է ${request.lastName} ${request.firstName}ի հայտը`,
  });
  revalidatePath("/appointments/requests");
  revalidatePath("/");
}
