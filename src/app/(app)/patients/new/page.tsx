import { PageHeader, Card, SubmitButton } from "@/components/ui";
import { createPatient } from "../actions";
import { PatientFields } from "../patient-form";

export default function NewPatientPage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Նոր հիվանդի գրանցում" />
      <Card className="p-6">
        <form action={createPatient} className="space-y-6">
          <PatientFields />
          <div className="flex justify-end">
            <SubmitButton>Գրանցել հիվանդին</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
