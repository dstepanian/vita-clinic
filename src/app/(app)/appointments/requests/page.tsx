import Link from "next/link";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/session";
import {
  PageHeader,
  Card,
  Badge,
  EmptyState,
  thCls,
  tdCls,
  trCls,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { confirmRequest, rejectRequest } from "./actions";

export const dynamic = "force-dynamic";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireSession();
  const { error } = await searchParams;

  const [pending, recent, doctors] = await Promise.all([
    db.bookingRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { startsAt: "asc" },
    }),
    db.bookingRequest.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.user.findMany({ where: { role: "DOCTOR" } }),
  ]);
  const doctorName = (id: string) => {
    const d = doctors.find((x) => x.id === id);
    return d ? `${d.lastName} ${d.firstName}` : "—";
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-4 no-print">
        <Link href="/appointments" className="text-sm text-sky-600 hover:underline">
          ← Ընդունելություններ
        </Link>
      </div>
      <PageHeader
        title="Օնլայն հայտեր"
        subtitle={`${pending.length} չհաստատված հայտ`}
      />

      {error === "conflict" && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg px-4 py-3">
          ⚠️ Ժամն արդեն զբաղված է իրական գրանցումով։ Մերժեք հայտը կամ
          զանգահարեք հիվանդին՝ այլ ժամ առաջարկելու։
        </div>
      )}

      <Card className="mb-6">
        {pending.length === 0 ? (
          <EmptyState message="Չհաստատված հայտեր չկան" />
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className={thCls}>Ցանկալի ժամ</th>
                <th className={thCls}>Անուն</th>
                <th className={thCls}>Հեռախոս</th>
                <th className={thCls}>Բժիշկ</th>
                <th className={thCls}>Նշում</th>
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {pending.map((r) => (
                <tr key={r.id} className={trCls}>
                  <td className={`${tdCls} font-semibold whitespace-nowrap`}>
                    {formatDateTime(r.startsAt)}
                  </td>
                  <td className={tdCls}>
                    {r.lastName} {r.firstName}
                  </td>
                  <td className={`${tdCls} whitespace-nowrap`}>{r.phone}</td>
                  <td className={tdCls}>{doctorName(r.doctorId)}</td>
                  <td className={`${tdCls} max-w-40`}>
                    <span className="line-clamp-2">{r.notes ?? "—"}</span>
                  </td>
                  <td className={`${tdCls} text-right whitespace-nowrap`}>
                    <form action={confirmRequest.bind(null, r.id)} className="inline">
                      <button
                        type="submit"
                        className="bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg px-3 py-1.5 mr-2"
                      >
                        Հաստատել
                      </button>
                    </form>
                    <form action={rejectRequest.bind(null, r.id)} className="inline">
                      <button
                        type="submit"
                        className="text-xs text-red-600 hover:underline"
                      >
                        Մերժել
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {recent.length > 0 && (
        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Վերջին որոշումները</h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li
                key={r.id}
                className="px-5 py-3 flex items-center justify-between text-sm"
              >
                <span className="text-slate-700">
                  {r.lastName} {r.firstName} · {formatDateTime(r.startsAt)} ·{" "}
                  {doctorName(r.doctorId)}
                </span>
                <Badge
                  className={
                    r.status === "CONFIRMED"
                      ? "bg-green-100 text-green-800"
                      : "bg-slate-100 text-slate-500"
                  }
                >
                  {r.status === "CONFIRMED" ? "Հաստատված" : "Մերժված"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
