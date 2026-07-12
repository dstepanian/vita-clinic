import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { PatientPicker } from "@/components/patient-picker";
import { formatAMD, ageLabel } from "@/lib/format";
import { createLabOrder } from "../actions";

export default async function NewLabOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const session = await requireSession();
  const { patientId } = await searchParams;

  const [initialPatient, doctors, testTypes] = await Promise.all([
    patientId ? db.patient.findUnique({ where: { id: patientId } }) : null,
    db.user.findMany({
      where: { role: "DOCTOR", active: true },
      orderBy: { lastName: "asc" },
    }),
    db.labTestType.findMany({
      where: { active: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
  ]);

  const categories = [...new Set(testTypes.map((t) => t.category ?? "Այլ"))];

  return (
    <div className="max-w-2xl">
      <PageHeader title="Նոր լաբորատոր պատվեր" />
      <Card className="p-6">
        <form action={createLabOrder} className="space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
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
              <label htmlFor="doctorId">Պատվիրող բժիշկ</label>
              <select
                id="doctorId"
                name="doctorId"
                defaultValue={session.role === "DOCTOR" ? session.id : doctors[0]?.id}
                className="w-full"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.lastName} {d.firstName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label>Հետազոտություններ *</label>
            <div className="space-y-4 border border-slate-200 rounded-lg p-4">
              {categories.map((cat) => (
                <div key={cat}>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                    {cat}
                  </div>
                  <div className="grid md:grid-cols-2 gap-2">
                    {testTypes
                      .filter((t) => (t.category ?? "Այլ") === cat)
                      .map((t) => (
                        <label
                          key={t.id}
                          className="flex items-center gap-2 text-sm font-normal text-slate-700 mb-0 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            name="testTypeId"
                            value={t.id}
                            className="w-4 h-4"
                          />
                          {t.name}
                          <span className="text-slate-400 text-xs ml-auto">
                            {formatAMD(t.price)}
                          </span>
                        </label>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="notes">Նշումներ</label>
            <textarea id="notes" name="notes" rows={2} className="w-full" />
          </div>

          <div className="flex justify-end">
            <SubmitButton>Ստեղծել պատվերը</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
