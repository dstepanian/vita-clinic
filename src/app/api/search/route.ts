import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ageLabel, formatDateTime, formatAMD } from "@/lib/format";
import { MODULE_ACCESS } from "@/lib/authz";

export type SearchResult = {
  type: "patient" | "invoice" | "appointment";
  label: string;
  sub: string;
  href: string;
};

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json([]);

  const isNumber = Number.isInteger(Number(q)) && q !== "";
  const canBilling = (MODULE_ACCESS.billing as readonly string[]).includes(
    session.role
  );

  const [patients, invoices] = await Promise.all([
    db.patient.findMany({
      where: {
        OR: [
          { firstName: { contains: q } },
          { lastName: { contains: q } },
          { phone: { contains: q } },
          ...(isNumber ? [{ cardNumber: Number(q) }] : []),
        ],
      },
      take: 6,
      orderBy: { updatedAt: "desc" },
    }),
    canBilling && isNumber
      ? db.invoice.findMany({
          where: { number: Number(q) },
          include: { patient: true },
          take: 3,
        })
      : Promise.resolve([]),
  ]);

  const results: SearchResult[] = [
    ...patients.map((p) => ({
      type: "patient" as const,
      label: `№${p.cardNumber} — ${p.lastName} ${p.firstName}`,
      sub: `${ageLabel(p.dob)}${p.phone ? ` · ${p.phone}` : ""}`,
      href: `/patients/${p.id}`,
    })),
    ...invoices.map((inv) => ({
      type: "invoice" as const,
      label: `Հաշիվ №${inv.number} — ${formatAMD(inv.total)}`,
      sub: `${inv.patient.lastName} ${inv.patient.firstName} · ${formatDateTime(inv.createdAt)}`,
      href: `/billing/${inv.id}`,
    })),
  ];

  return NextResponse.json(results);
}
