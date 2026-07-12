import Link from "next/link";
import { db } from "@/lib/db";
import {
  PageHeader,
  Card,
  EmptyState,
  PrimaryButtonLink,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { GENDER_LABELS } from "@/lib/labels";
import { formatDate, ageLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim();

  const patients = await db.patient.findMany({
    where: query
      ? {
          OR: [
            { firstName: { contains: query } },
            { lastName: { contains: query } },
            { phone: { contains: query } },
            ...(Number.isInteger(Number(query))
              ? [{ cardNumber: Number(query) }]
              : []),
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <PageHeader
        title="Հիվանդներ"
        subtitle="Հիվանդների ռեգիստր և բժշկական քարտեր"
        action={
          <div className="flex gap-2">
            <a
              href="/api/export/patients"
              className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
            >
              ⬇ Excel (CSV)
            </a>
            <PrimaryButtonLink href="/patients/new">+ Նոր հիվանդ</PrimaryButtonLink>
          </div>
        }
      />

      <form className="mb-4 no-print" action="/patients">
        <input
          name="q"
          defaultValue={query ?? ""}
          placeholder="Որոնել ըստ անվան, հեռախոսի կամ քարտի համարի..."
          className="w-full max-w-md"
        />
      </form>

      <Card>
        {patients.length === 0 ? (
          <EmptyState message="Հիվանդներ չեն գտնվել" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Քարտ №</th>
                  <th className={thCls}>Անուն Ազգանուն</th>
                  <th className={thCls}>Ծնն. ամսաթիվ</th>
                  <th className={thCls}>Սեռ</th>
                  <th className={thCls}>Հեռախոս</th>
                  <th className={thCls}>Հասցե</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id} className={trCls}>
                    <td className={tdCls}>
                      <Link
                        href={`/patients/${p.id}`}
                        className="text-sky-600 font-medium hover:underline"
                      >
                        №{p.cardNumber}
                      </Link>
                    </td>
                    <td className={tdCls}>
                      <Link
                        href={`/patients/${p.id}`}
                        className="font-medium text-slate-800 hover:text-sky-600"
                      >
                        {p.lastName} {p.firstName} {p.middleName ?? ""}
                      </Link>
                    </td>
                    <td className={tdCls}>
                      {formatDate(p.dob)}{" "}
                      <span className="text-slate-400">({ageLabel(p.dob)})</span>
                    </td>
                    <td className={tdCls}>{GENDER_LABELS[p.gender]}</td>
                    <td className={tdCls}>{p.phone ?? "—"}</td>
                    <td className={tdCls}>{p.address ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
