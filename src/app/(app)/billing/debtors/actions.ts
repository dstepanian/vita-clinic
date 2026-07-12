"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { assertRole, MODULE_ACCESS } from "@/lib/authz";
import { sendSms } from "@/lib/sms";
import { formatAMD } from "@/lib/format";

export async function sendDebtReminder(invoiceId: string) {
  await assertRole(...MODULE_ACCESS.billing);

  const invoice = await db.invoice.findUnique({
    where: { id: invoiceId },
    include: { patient: true, payments: true },
  });
  if (!invoice || !invoice.patient.phone) return;

  const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const due = invoice.total - invoice.insurerAmount - paid;
  if (due <= 0) return;

  await sendSms({
    phone: invoice.patient.phone,
    body:
      `Հարգելի ${invoice.patient.firstName} ${invoice.patient.lastName}, ` +
      `«Վիտա Կլինիկա»ում ունեք ${formatAMD(due)} չվճարված հաշիվ (№${invoice.number})։ ` +
      `Խնդրում ենք մոտենալ ընդունարան։ Շնորհակալություն։`,
    kind: "DEBT_REMINDER",
    patientId: invoice.patientId,
  });

  revalidatePath("/billing/debtors");
}
