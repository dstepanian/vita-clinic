import { db } from "@/lib/db";
import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { PatientPicker } from "@/components/patient-picker";
import { createAppointment } from "../actions";
import { toDateInput, ageLabel } from "@/lib/format";

export default async function NewAppointmentPage({
  searchParams,
}: {
  searchParams: Promise<{
    patientId?: string;
    doctorId?: string;
    date?: string;
    time?: string;
    duration?: string;
    reason?: string;
    error?: string;
    conflictTime?: string;
  }>;
}) {
  const sp = await searchParams;

  const [initialPatient, doctors] = await Promise.all([
    sp.patientId
      ? db.patient.findUnique({ where: { id: sp.patientId } })
      : null,
    db.user.findMany({
      where: { role: "DOCTOR", active: true },
      orderBy: { lastName: "asc" },
    }),
  ]);

  return (
    <div className="max-w-xl">
      <PageHeader title="Նոր ընդունելություն" />
      {sp.error === "conflict" && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3">
          ⚠️ Այս բժիշկն արդեն ունի գրանցում{" "}
          {sp.conflictTime ? `ժ. ${sp.conflictTime}-ին` : "այդ ժամին"}, որը
          համընկնում է ընտրված ժամի հետ։ Ընտրեք այլ ժամ։
        </div>
      )}
      <Card className="p-6">
        <form action={createAppointment} className="space-y-4">
          <div>
            <label>Հիվանդ *</label>
            <PatientPicker
              initial={
                initialPatient
                  ? {
                      id: initialPatient.id,
                      label: `№${initialPatient.cardNumber} — ${initialPatient.lastName} ${initialPatient.firstName}`,
                      sub: ageLabel(initialPatient.dob),
                    }
                  : null
              }
            />
          </div>
          <div>
            <label htmlFor="doctorId">Բժիշկ *</label>
            <select
              id="doctorId"
              name="doctorId"
              required
              defaultValue={sp.doctorId}
              className="w-full"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.lastName} {d.firstName}
                  {d.specialty ? ` — ${d.specialty}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="date">Ամսաթիվ *</label>
              <input
                id="date"
                type="date"
                name="date"
                required
                defaultValue={sp.date ?? toDateInput(new Date())}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="time">Ժամ *</label>
              <input
                id="time"
                type="time"
                name="time"
                required
                defaultValue={sp.time}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="duration">Տևող., ր</label>
              <select
                id="duration"
                name="duration"
                defaultValue={sp.duration ?? "30"}
                className="w-full"
              >
                {[15, 20, 30, 45, 60].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="reason">Այցի պատճառ</label>
            <input
              id="reason"
              name="reason"
              defaultValue={sp.reason}
              className="w-full"
            />
          </div>
          <div className="flex justify-end">
            <SubmitButton>Գրանցել</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
