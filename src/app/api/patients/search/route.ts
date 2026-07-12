import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { ageLabel } from "@/lib/format";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  const patients = await db.patient.findMany({
    where: q
      ? {
          OR: [
            { firstName: { contains: q } },
            { lastName: { contains: q } },
            { phone: { contains: q } },
            ...(Number.isInteger(Number(q)) && q !== ""
              ? [{ cardNumber: Number(q) }]
              : []),
          ],
        }
      : undefined,
    orderBy: { updatedAt: "desc" },
    take: 15,
  });

  return NextResponse.json(
    patients.map((p) => ({
      id: p.id,
      label: `№${p.cardNumber} — ${p.lastName} ${p.firstName}`,
      sub: `${ageLabel(p.dob)}${p.phone ? ` · ${p.phone}` : ""}`,
    }))
  );
}
