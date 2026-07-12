import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { updatePatient } from "../../actions";
import { PatientFields } from "../../patient-form";

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const patient = await db.patient.findUnique({ where: { id } });
  if (!patient) notFound();

  const updateWithId = updatePatient.bind(null, id);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={`Խմբագրել՝ ${patient.lastName} ${patient.firstName}`}
        subtitle={`Քարտ №${patient.cardNumber}`}
      />
      <Card className="p-6">
        <form action={updateWithId} className="space-y-6">
          <PatientFields patient={patient} />
          <div className="flex justify-end">
            <SubmitButton>Պահպանել</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
