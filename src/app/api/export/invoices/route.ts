import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { MODULE_ACCESS } from "@/lib/authz";
import { toCsv, csvResponse } from "@/lib/csv";
import { INVOICE_STATUS_LABELS } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  if (!(MODULE_ACCESS.billing as readonly string[]).includes(session.role)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // optional ?month=YYYY-MM filter
  const month = req.nextUrl.searchParams.get("month");
  let where = {};
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    where = { createdAt: { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) } };
  }

  const invoices = await db.invoice.findMany({
    where,
    include: { patient: true, payments: true },
    orderBy: { number: "asc" },
  });

  const csv = toCsv(
    ["Հաշիվ №", "Ամսաթիվ", "Հիվանդ", "Քարտ №", "Գումար (դր.)", "Վճարված (դր.)", "Կարգավիճակ"],
    invoices.map((inv) => [
      inv.number,
      formatDateTime(inv.createdAt),
      `${inv.patient.lastName} ${inv.patient.firstName}`,
      inv.patient.cardNumber,
      inv.total,
      inv.payments.reduce((s, p) => s + p.amount, 0),
      INVOICE_STATUS_LABELS[inv.status] ?? inv.status,
    ])
  );

  return csvResponse(csv, month ? `invoices-${month}.csv` : "invoices.csv");
}
