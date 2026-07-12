"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";

/**
 * PUBLIC action — no session. Creates a PENDING booking request that
 * reception later confirms into a real appointment.
 */
export async function createBookingRequest(formData: FormData) {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const doctorId = String(formData.get("doctorId") ?? "");
  const slot = String(formData.get("slot") ?? ""); // ISO datetime
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 300) || null;

  const fail = (code: string) => {
    redirect(`/book?error=${code}`);
  };

  if (!firstName || !lastName || !phone || !doctorId || !slot) fail("fields");
  if (!/^[+\d\s()-]{6,20}$/.test(phone)) fail("phone");

  const startsAt = new Date(slot);
  if (isNaN(startsAt.getTime()) || startsAt < new Date()) fail("slot");

  const doctor = await db.user.findFirst({
    where: { id: doctorId, role: "DOCTOR", active: true },
  });
  if (!doctor) fail("doctor");

  // crude anti-spam: max 3 open requests per phone
  const openCount = await db.bookingRequest.count({
    where: { phone, status: "PENDING" },
  });
  if (openCount >= 3) fail("limit");

  // slot still free? (active appointments + other pending requests)
  const slotEnd = new Date(startsAt.getTime() + 30 * 60_000);
  const [appointmentClash, requestClash] = await Promise.all([
    db.appointment.findFirst({
      where: {
        doctorId,
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
        startsAt: { gte: new Date(startsAt.getTime() - 60 * 60_000), lt: slotEnd },
      },
    }),
    db.bookingRequest.findFirst({
      where: { doctorId, status: "PENDING", startsAt },
    }),
  ]);
  if (
    requestClash ||
    (appointmentClash &&
      new Date(
        appointmentClash.startsAt.getTime() + appointmentClash.duration * 60_000
      ) > startsAt &&
      appointmentClash.startsAt < slotEnd)
  ) {
    fail("taken");
  }

  await db.bookingRequest.create({
    data: { firstName, lastName, phone, doctorId, startsAt, notes },
  });

  revalidatePath("/appointments/requests");
  redirect("/book?ok=1");
}
