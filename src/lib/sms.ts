import { db } from "./db";
import { formatDate, formatTime } from "./format";

/**
 * Pluggable SMS layer.
 *
 * SMS_PROVIDER=log     — default: no real sending, messages are stored in the
 *                        DB with status LOGGED so the flow can be tested.
 * SMS_PROVIDER=twilio  — real sending via Twilio REST API
 *                        (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, SMS_FROM).
 *
 * Adding a local Armenian provider (Dexatel, Nikita…) = one more case in
 * `deliver()` below.
 */

type DeliveryResult = { ok: boolean; error?: string };

async function deliver(phone: string, body: string): Promise<DeliveryResult> {
  const provider = process.env.SMS_PROVIDER ?? "log";

  if (provider === "log") {
    console.log(`[sms:log] → ${phone}: ${body}`);
    return { ok: true };
  }

  if (provider === "twilio") {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.SMS_FROM;
    if (!sid || !token || !from) {
      return { ok: false, error: "Twilio env vars missing" };
    }
    try {
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization:
              "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: phone, From: from, Body: body }),
        }
      );
      if (!res.ok) {
        const text = await res.text();
        return { ok: false, error: `Twilio ${res.status}: ${text.slice(0, 300)}` };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  }

  return { ok: false, error: `Unknown SMS_PROVIDER: ${provider}` };
}

export async function sendSms(opts: {
  phone: string;
  body: string;
  kind?: string;
  appointmentId?: string;
  patientId?: string;
}) {
  const provider = process.env.SMS_PROVIDER ?? "log";
  const result = await deliver(opts.phone, opts.body);

  return db.smsMessage.create({
    data: {
      phone: opts.phone,
      body: opts.body,
      kind: opts.kind ?? "MANUAL",
      provider,
      status: result.ok ? (provider === "log" ? "LOGGED" : "SENT") : "FAILED",
      error: result.error,
      appointmentId: opts.appointmentId,
      patientId: opts.patientId,
    },
  });
}

type ReminderAppointment = {
  id: string;
  startsAt: Date;
  patient: { id: string; firstName: string; lastName: string; phone: string | null };
  doctor: { firstName: string; lastName: string };
};

export function buildReminderText(a: ReminderAppointment): string {
  return (
    `Հարգելի ${a.patient.firstName} ${a.patient.lastName}, հիշեցնում ենք՝ ` +
    `${formatDate(a.startsAt)} ժ. ${formatTime(a.startsAt)}-ին ունեք ընդունելություն ` +
    `բժ. ${a.doctor.lastName} ${a.doctor.firstName}ի մոտ։ «Վիտա Կլինիկա»`
  );
}

export async function sendAppointmentReminder(a: ReminderAppointment) {
  if (!a.patient.phone) {
    return { skipped: true as const, reason: "no-phone" };
  }
  const msg = await sendSms({
    phone: a.patient.phone,
    body: buildReminderText(a),
    kind: "REMINDER",
    appointmentId: a.id,
    patientId: a.patient.id,
  });
  return { skipped: false as const, message: msg };
}

/**
 * Auto-reminders: every 30 min, find SCHEDULED appointments starting
 * 20–28h from now that don't yet have a REMINDER message, and send one.
 * Dedup is by the existing SmsMessage row, so each appointment gets
 * exactly one auto-reminder (~a day before).
 */
async function runReminderSweep() {
  const now = Date.now();
  const from = new Date(now + 20 * 3600_000);
  const to = new Date(now + 28 * 3600_000);

  const appointments = await db.appointment.findMany({
    where: {
      status: "SCHEDULED",
      startsAt: { gte: from, lt: to },
      smsMessages: { none: { kind: "REMINDER" } },
      patient: { phone: { not: null } },
    },
    include: { patient: true, doctor: true },
  });

  for (const a of appointments) {
    try {
      await sendAppointmentReminder(a);
      console.log(`[sms] Reminder queued for appointment ${a.id}`);
    } catch (e) {
      console.error(`[sms] Reminder failed for ${a.id}:`, e);
    }
  }
}

const globalFlags = globalThis as unknown as { vitaSmsTimer?: boolean };

/** Start the reminder loop (idempotent across dev HMR reloads). */
export function scheduleSmsReminders() {
  if (process.env.SMS_REMINDERS_ENABLED === "false") return;
  if (globalFlags.vitaSmsTimer) return;
  globalFlags.vitaSmsTimer = true;

  const run = () => runReminderSweep().catch((e) => console.error("[sms]", e));
  setTimeout(run, 15_000); // shortly after boot
  setInterval(run, 30 * 60 * 1000);
}
