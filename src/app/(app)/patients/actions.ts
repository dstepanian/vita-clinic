"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { withUniqueRetry } from "@/lib/numbering";

function str(fd: FormData, key: string): string | null {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
}

function patientData(fd: FormData) {
  const firstName = str(fd, "firstName");
  const lastName = str(fd, "lastName");
  const dob = str(fd, "dob");
  const gender = str(fd, "gender");
  if (!firstName || !lastName || !dob || !gender) {
    throw new Error("Պարտադիր դաշտերը լրացված չեն");
  }
  return {
    firstName,
    lastName,
    middleName: str(fd, "middleName"),
    dob: new Date(dob),
    gender,
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    documentId: str(fd, "documentId"),
    bloodType: str(fd, "bloodType"),
    allergies: str(fd, "allergies"),
    chronic: str(fd, "chronic"),
    notes: str(fd, "notes"),
  };
}

export async function createPatient(formData: FormData) {
  await requireSession();
  const data = patientData(formData);

  const patient = await withUniqueRetry(async () => {
    const last = await db.patient.aggregate({ _max: { cardNumber: true } });
    return db.patient.create({
      data: { ...data, cardNumber: (last._max.cardNumber ?? 1000) + 1 },
    });
  });

  await audit("PATIENT_CREATE", {
    entity: "Patient",
    entityId: patient.id,
    summary: `Նոր հիվանդ՝ ${patient.lastName} ${patient.firstName} (№${patient.cardNumber})`,
  });

  revalidatePath("/patients");
  redirect(`/patients/${patient.id}`);
}

export async function updatePatient(id: string, formData: FormData) {
  await requireSession();
  const patient = await db.patient.update({
    where: { id },
    data: patientData(formData),
  });
  await audit("PATIENT_UPDATE", {
    entity: "Patient",
    entityId: id,
    summary: `Խմբագրվել են ${patient.lastName} ${patient.firstName}ի (№${patient.cardNumber}) տվյալները`,
  });
  revalidatePath(`/patients/${id}`);
  revalidatePath("/patients");
  redirect(`/patients/${id}`);
}

// ── Visits ─────────────────────────────────────────────────

export async function createVisit(patientId: string, formData: FormData) {
  const session = await assertRole(...MODULE_ACCESS.clinical);

  const num = (key: string) => {
    const v = str(formData, key);
    return v ? Number(v.replace(",", ".")) : null;
  };

  const appointmentId = str(formData, "appointmentId");

  const visit = await db.visit.create({
    data: {
      patientId,
      doctorId: str(formData, "doctorId") ?? session.id,
      appointmentId,
      complaint: str(formData, "complaint"),
      examination: str(formData, "examination"),
      diagnosis: str(formData, "diagnosis"),
      icdCode: str(formData, "icdCode"),
      treatment: str(formData, "treatment"),
      notes: str(formData, "notes"),
      temperature: num("temperature"),
      pulse: num("pulse") ? Math.round(num("pulse")!) : null,
      bpSystolic: num("bpSystolic") ? Math.round(num("bpSystolic")!) : null,
      bpDiastolic: num("bpDiastolic") ? Math.round(num("bpDiastolic")!) : null,
      weight: num("weight"),
      height: num("height"),
    },
  });

  // prescriptions arrive as parallel arrays
  const meds = formData.getAll("rx_medication").map(String);
  const dosages = formData.getAll("rx_dosage").map(String);
  const freqs = formData.getAll("rx_frequency").map(String);
  const durations = formData.getAll("rx_duration").map(String);
  const rx = meds
    .map((m, i) => ({
      visitId: visit.id,
      medication: m.trim(),
      dosage: dosages[i]?.trim() || null,
      frequency: freqs[i]?.trim() || null,
      duration: durations[i]?.trim() || null,
    }))
    .filter((r) => r.medication !== "");
  if (rx.length > 0) {
    await db.prescription.createMany({ data: rx });
  }

  if (appointmentId) {
    await db.appointment.update({
      where: { id: appointmentId },
      data: { status: "COMPLETED" },
    });
    revalidatePath("/appointments");
  }

  await audit("VISIT_CREATE", {
    entity: "Visit",
    entityId: visit.id,
    summary: `Գրանցվել է այց${visit.diagnosis ? `, ախտորոշում՝ ${visit.diagnosis}` : ""}`,
  });

  revalidatePath(`/patients/${patientId}`);
  redirect(`/patients/${patientId}/visits/${visit.id}`);
}
