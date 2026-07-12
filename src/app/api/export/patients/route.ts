import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { toCsv, csvResponse } from "@/lib/csv";
import { GENDER_LABELS } from "@/lib/labels";
import { formatDate } from "@/lib/format";

export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });

  const patients = await db.patient.findMany({
    orderBy: { cardNumber: "asc" },
  });

  const csv = toCsv(
    [
      "Քարտ №",
      "Ազգանուն",
      "Անուն",
      "Հայրանուն",
      "Ծնն. ամսաթիվ",
      "Սեռ",
      "Հեռախոս",
      "Հասցե",
      "Արյան խումբ",
      "Ալերգիաներ",
      "Քրոնիկ",
      "Գրանցվել է",
    ],
    patients.map((p) => [
      p.cardNumber,
      p.lastName,
      p.firstName,
      p.middleName,
      formatDate(p.dob),
      GENDER_LABELS[p.gender] ?? p.gender,
      p.phone,
      p.address,
      p.bloodType,
      p.allergies,
      p.chronic,
      formatDate(p.createdAt),
    ])
  );

  return csvResponse(csv, "patients.csv");
}
