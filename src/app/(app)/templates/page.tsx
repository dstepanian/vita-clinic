import { db } from "@/lib/db";
import { requireRole, MODULE_ACCESS } from "@/lib/authz";
import { PageHeader, Card, EmptyState, SubmitButton } from "@/components/ui";
import { createTemplate, deleteTemplate } from "./actions";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  await requireRole(...MODULE_ACCESS.clinical);

  const templates = await db.visitTemplate.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Այցի ձևանմուշներ"
        subtitle="Հաճախակի այցերի պատրաստի լրացումներ բժիշկների համար"
      />

      <Card className="p-6 mb-6">
        <h2 className="font-semibold text-slate-800 mb-4">Նոր ձևանմուշ</h2>
        <form action={createTemplate} className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="name">Անվանում *</label>
              <input id="name" name="name" required className="w-full" />
            </div>
            <div>
              <label htmlFor="specialty">Մասնագիտություն</label>
              <input id="specialty" name="specialty" className="w-full" />
            </div>
          </div>
          <div>
            <label htmlFor="complaint">Գանգատներ</label>
            <textarea id="complaint" name="complaint" rows={2} className="w-full" />
          </div>
          <div>
            <label htmlFor="examination">Օբյեկտիվ զննում</label>
            <textarea id="examination" name="examination" rows={2} className="w-full" />
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="diagnosis">Ախտորոշում</label>
              <input id="diagnosis" name="diagnosis" className="w-full" />
            </div>
            <div>
              <label htmlFor="icdCode">ՀՄԴ-10</label>
              <input id="icdCode" name="icdCode" className="w-full" />
            </div>
          </div>
          <div>
            <label htmlFor="treatment">Բուժում</label>
            <textarea id="treatment" name="treatment" rows={2} className="w-full" />
          </div>
          <div className="flex justify-end">
            <SubmitButton>Ավելացնել</SubmitButton>
          </div>
        </form>
      </Card>

      {templates.length === 0 ? (
        <Card>
          <EmptyState message="Ձևանմուշներ չկան" />
        </Card>
      ) : (
        <div className="space-y-4">
          {templates.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-800">
                    {t.name}
                    {t.specialty && (
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        {t.specialty}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-slate-600 mt-1">
                    {t.diagnosis}
                    {t.icdCode ? ` (${t.icdCode})` : ""}
                  </div>
                  {t.treatment && (
                    <div className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {t.treatment}
                    </div>
                  )}
                </div>
                <form action={deleteTemplate.bind(null, t.id)}>
                  <button
                    type="submit"
                    className="text-xs text-slate-400 hover:text-red-500"
                  >
                    Ջնջել
                  </button>
                </form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
