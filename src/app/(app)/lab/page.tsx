import Link from "next/link";
import { db } from "@/lib/db";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  PrimaryButtonLink,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { LAB_STATUS_LABELS, LAB_STATUS_COLORS } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "", label: "Բոլորը" },
  { key: "ORDERED", label: "Պատվիրված" },
  { key: "IN_PROGRESS", label: "Ընթացքի մեջ" },
  { key: "COMPLETED", label: "Ավարտված" },
];

export default async function LabPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;

  const orders = await db.labOrder.findMany({
    where: status ? { status } : undefined,
    include: {
      patient: true,
      doctor: true,
      results: { include: { testType: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <PageHeader
        title="Լաբորատորիա"
        subtitle="Հետազոտությունների պատվերներ և արդյունքներ"
        action={
          <PrimaryButtonLink href="/lab/new">+ Նոր պատվեր</PrimaryButtonLink>
        }
      />

      <div className="flex gap-1.5 mb-4 no-print">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key ? `/lab?status=${f.key}` : "/lab"}
            className={`px-3 py-1.5 rounded-full text-sm border ${
              (status ?? "") === f.key
                ? "bg-sky-600 text-white border-sky-600"
                : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card>
        {orders.length === 0 ? (
          <EmptyState message="Պատվերներ չկան" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className={thCls}>Ամսաթիվ</th>
                  <th className={thCls}>Հիվանդ</th>
                  <th className={thCls}>Հետազոտություններ</th>
                  <th className={thCls}>Պատվիրող բժիշկ</th>
                  <th className={thCls}>Կարգավիճակ</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className={trCls}>
                    <td className={tdCls}>
                      <Link
                        href={`/lab/${o.id}`}
                        className="text-sky-600 font-medium hover:underline whitespace-nowrap"
                      >
                        {formatDateTime(o.createdAt)}
                      </Link>
                    </td>
                    <td className={tdCls}>
                      {o.patient.lastName} {o.patient.firstName}
                    </td>
                    <td className={`${tdCls} max-w-md`}>
                      <span className="line-clamp-1">
                        {o.results.map((r) => r.testType.name).join(", ")}
                      </span>
                    </td>
                    <td className={tdCls}>
                      {o.doctor.lastName} {o.doctor.firstName}
                    </td>
                    <td className={tdCls}>
                      <Badge className={LAB_STATUS_COLORS[o.status]}>
                        {LAB_STATUS_LABELS[o.status]}
                      </Badge>
                    </td>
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
