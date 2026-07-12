import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { createVisit } from "../../../actions";
import { RxRows } from "./rx-rows";
import { ClinicalFields } from "./clinical-fields";
import { ageLabel } from "@/lib/format";

export default async function NewVisitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ appointmentId?: string }>;
}) {
  const session = await requireRole(...MODULE_ACCESS.clinical);
  const { id } = await params;
  const { appointmentId } = await searchParams;

  const [patient, doctors, templates, icdCodes, medications] =
    await Promise.all([
      db.patient.findUnique({ where: { id } }),
      db.user.findMany({
        where: { role: "DOCTOR", active: true },
        orderBy: { lastName: "asc" },
      }),
      db.visitTemplate.findMany({ orderBy: { name: "asc" } }),
      db.icdCode.findMany({ orderBy: { code: "asc" } }),
      db.medication.findMany({ orderBy: { name: "asc" } }),
    ]);
  if (!patient) notFound();

  const createWithPatient = createVisit.bind(null, id);
  const defaultDoctorId =
    session.role === "DOCTOR" ? session.id : doctors[0]?.id;

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Նոր այց"
        subtitle={`${patient.lastName} ${patient.firstName} · №${patient.cardNumber} · ${ageLabel(patient.dob)}`}
      />

      {patient.allergies && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-2">
          ⚠️ <strong>Ալերգիաներ՝</strong> {patient.allergies}
        </div>
      )}

      <form action={createWithPatient}>
        {appointmentId && (
          <input type="hidden" name="appointmentId" value={appointmentId} />
        )}
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <div>
              <label htmlFor="doctorId">Բժիշկ</label>
              <select
                id="doctorId"
                name="doctorId"
                defaultValue={defaultDoctorId}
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
            <ClinicalFields
              templates={templates}
              icdCodes={icdCodes.map((c) => ({ code: c.code, name: c.name }))}
            />
            <div>
              <label htmlFor="notes">Նշումներ</label>
              <textarea id="notes" name="notes" rows={2} className="w-full" />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-slate-800 mb-4">
              Կենսական ցուցանիշներ
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <div>
                <label htmlFor="temperature">Ջերմ. °C</label>
                <input id="temperature" name="temperature" inputMode="decimal" className="w-full" />
              </div>
              <div>
                <label htmlFor="pulse">Զարկերակ</label>
                <input id="pulse" name="pulse" inputMode="numeric" className="w-full" />
              </div>
              <div>
                <label htmlFor="bpSystolic">Ճնշում վերին</label>
                <input id="bpSystolic" name="bpSystolic" inputMode="numeric" className="w-full" />
              </div>
              <div>
                <label htmlFor="bpDiastolic">Ճնշում ստորին</label>
                <input id="bpDiastolic" name="bpDiastolic" inputMode="numeric" className="w-full" />
              </div>
              <div>
                <label htmlFor="weight">Քաշ, կգ</label>
                <input id="weight" name="weight" inputMode="decimal" className="w-full" />
              </div>
              <div>
                <label htmlFor="height">Հասակ, սմ</label>
                <input id="height" name="height" inputMode="decimal" className="w-full" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold text-slate-800 mb-4">Դեղատոմս</h2>
            <RxRows
              medications={medications.map((m) => m.name)}
              allergies={patient.allergies}
            />
          </Card>

          <div className="flex justify-end">
            <SubmitButton>Պահպանել այցը</SubmitButton>
          </div>
        </div>
      </form>
    </div>
  );
}
