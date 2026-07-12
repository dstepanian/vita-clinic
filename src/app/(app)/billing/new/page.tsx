import { db } from "@/lib/db";
import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { PatientPicker } from "@/components/patient-picker";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { ageLabel } from "@/lib/format";
import { createInvoice } from "../actions";
import { InvoiceItems } from "./invoice-items";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  await requireRole(...MODULE_ACCESS.billing);
  const { patientId } = await searchParams;

  const [initialPatient, services, insurers] = await Promise.all([
    patientId ? db.patient.findUnique({ where: { id: patientId } }) : null,
    db.service.findMany({
      where: { active: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    db.insurer.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="max-w-2xl">
      <PageHeader title="Նոր հաշիվ" />
      <Card className="p-6">
        <form action={createInvoice} className="space-y-5">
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

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="insurerId">Ապահովագրական ընկերություն</label>
              <select id="insurerId" name="insurerId" defaultValue="" className="w-full">
                <option value="">Չկա (հիվանդը վճարում է ամբողջը)</option>
                {insurers.map((ins) => (
                  <option key={ins.id} value={ins.id}>
                    {ins.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="coveragePercent">Ծածկույթ, %</label>
              <input
                id="coveragePercent"
                name="coveragePercent"
                type="number"
                min={0}
                max={100}
                defaultValue={0}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label>Ծառայություններ *</label>
            <InvoiceItems
              services={services.map((s) => ({
                id: s.id,
                name: s.name,
                category: s.category,
                price: s.price,
              }))}
            />
          </div>

          <div className="flex justify-end">
            <SubmitButton>Ստեղծել հաշիվը</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
