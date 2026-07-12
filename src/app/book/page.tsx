import { db } from "@/lib/db";
import { LogoMark } from "@/components/logo";
import { toDateInput, formatTime, dayRange } from "@/lib/format";
import { WEEKDAY_NAMES_SHORT } from "@/lib/labels";
import { createBookingRequest } from "./actions";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  fields: "Լրացրեք բոլոր պարտադիր դաշտերը։",
  phone: "Հեռախոսահամարը սխալ է։",
  slot: "Ընտրված ժամն անվավեր է։",
  doctor: "Բժիշկը հասանելի չէ։",
  taken: "Ցավոք, այդ ժամն արդեն զբաղված է։ Ընտրեք այլ ժամ։",
  limit: "Այս համարով արդեն կան չհաստատված հայտեր։ Սպասեք զանգի կամ զանգահարեք մեզ։",
};

const WORK_START = 9;
const WORK_END = 18;
const SLOT_MIN = 30;

async function freeSlots(doctorId: string, date: Date): Promise<Date[]> {
  const [appointments, requests] = await Promise.all([
    db.appointment.findMany({
      where: {
        doctorId,
        startsAt: dayRange(date),
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
      },
      select: { startsAt: true, duration: true },
    }),
    db.bookingRequest.findMany({
      where: { doctorId, status: "PENDING", startsAt: dayRange(date) },
      select: { startsAt: true },
    }),
  ]);

  const now = new Date();
  const slots: Date[] = [];
  for (let h = WORK_START; h < WORK_END; h++) {
    for (let m = 0; m < 60; m += SLOT_MIN) {
      const s = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
      const e = new Date(s.getTime() + SLOT_MIN * 60_000);
      if (s <= now) continue;
      const busy =
        appointments.some((a) => {
          const aEnd = new Date(a.startsAt.getTime() + a.duration * 60_000);
          return a.startsAt < e && aEnd > s;
        }) || requests.some((r) => r.startsAt.getTime() === s.getTime());
      if (!busy) slots.push(s);
    }
  }
  return slots;
}

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{
    doctorId?: string;
    date?: string;
    ok?: string;
    error?: string;
  }>;
}) {
  const sp = await searchParams;

  const doctors = await db.user.findMany({
    where: { role: "DOCTOR", active: true },
    orderBy: { lastName: "asc" },
  });

  const selectedDoctor = sp.doctorId
    ? doctors.find((d) => d.id === sp.doctorId)
    : undefined;
  const selectedDate = sp.date ? new Date(sp.date) : undefined;

  const slots =
    selectedDoctor && selectedDate && !isNaN(selectedDate.getTime())
      ? await freeSlots(selectedDoctor.id, selectedDate)
      : [];

  // next 14 days for the date picker
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  return (
    <main className="flex-1 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex mb-3">
            <LogoMark size={56} />
          </div>
          <h1 className="text-2xl font-bold text-slate-800">Վիտա Կլինիկա</h1>
          <p className="text-sm text-slate-500 mt-1">
            Օնլայն գրանցում ընդունելության
          </p>
        </div>

        {sp.ok && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-800 rounded-xl px-5 py-4 text-sm">
            ✅ Ձեր հայտն ընդունված է։ Ընդունարանի աշխատակիցը կզանգահարի ձեզ՝
            գրանցումը հաստատելու համար։
          </div>
        )}
        {sp.error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 rounded-xl px-5 py-4 text-sm">
            ⚠️ {ERRORS[sp.error] ?? "Սխալ տեղի ունեցավ։ Փորձեք կրկին։"}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          {/* Step 1: doctor */}
          <div className="mb-5">
            <div className="text-sm font-semibold text-slate-700 mb-2">
              1. Ընտրեք բժշկին
            </div>
            <div className="flex flex-wrap gap-2">
              {doctors.map((d) => (
                <a
                  key={d.id}
                  href={`/book?doctorId=${d.id}${sp.date ? `&date=${sp.date}` : ""}`}
                  className={`px-4 py-2 rounded-lg border text-sm ${
                    sp.doctorId === d.id
                      ? "bg-sky-600 text-white border-sky-600"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="font-medium">
                    {d.lastName} {d.firstName}
                  </span>
                  {d.specialty && (
                    <span
                      className={
                        sp.doctorId === d.id ? "text-sky-100" : "text-slate-400"
                      }
                    >
                      {" "}
                      · {d.specialty}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>

          {/* Step 2: date */}
          {selectedDoctor && (
            <div className="mb-5">
              <div className="text-sm font-semibold text-slate-700 mb-2">
                2. Ընտրեք օրը
              </div>
              <div className="flex flex-wrap gap-1.5">
                {days.map((d) => {
                  const ds = toDateInput(d);
                  return (
                    <a
                      key={ds}
                      href={`/book?doctorId=${selectedDoctor.id}&date=${ds}`}
                      className={`w-14 py-1.5 rounded-lg border text-center text-sm ${
                        sp.date === ds
                          ? "bg-sky-600 text-white border-sky-600"
                          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span className="block text-[10px] opacity-70">
                        {WEEKDAY_NAMES_SHORT[d.getDay()]}
                      </span>
                      <span className="font-semibold">{d.getDate()}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: slot + contacts */}
          {selectedDoctor && selectedDate && (
            <form action={createBookingRequest}>
              <input type="hidden" name="doctorId" value={selectedDoctor.id} />
              <div className="mb-5">
                <div className="text-sm font-semibold text-slate-700 mb-2">
                  3. Ընտրեք ժամը
                </div>
                {slots.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Այս օրն ազատ ժամեր չկան — ընտրեք այլ օր։
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {slots.map((s) => (
                      <label key={s.toISOString()} className="cursor-pointer mb-0">
                        <input
                          type="radio"
                          name="slot"
                          value={s.toISOString()}
                          required
                          className="peer sr-only"
                        />
                        <span className="inline-block px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-700 peer-checked:bg-sky-600 peer-checked:text-white peer-checked:border-sky-600 hover:bg-slate-50">
                          {formatTime(s)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {slots.length > 0 && (
                <>
                  <div className="text-sm font-semibold text-slate-700 mb-2">
                    4. Ձեր տվյալները
                  </div>
                  <div className="grid sm:grid-cols-3 gap-3 mb-4">
                    <div>
                      <label htmlFor="lastName">Ազգանուն *</label>
                      <input id="lastName" name="lastName" required className="w-full" />
                    </div>
                    <div>
                      <label htmlFor="firstName">Անուն *</label>
                      <input id="firstName" name="firstName" required className="w-full" />
                    </div>
                    <div>
                      <label htmlFor="phone">Հեռախոս *</label>
                      <input
                        id="phone"
                        name="phone"
                        required
                        placeholder="+374 __ ______"
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div className="mb-4">
                    <label htmlFor="notes">Այցի պատճառ (ոչ պարտադիր)</label>
                    <input id="notes" name="notes" className="w-full" />
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-sky-600 hover:bg-sky-700 text-white font-medium rounded-lg px-4 py-3"
                  >
                    Ուղարկել հայտը
                  </button>
                  <p className="text-xs text-slate-400 mt-2 text-center">
                    Հայտը հաստատվում է ընդունարանի զանգով
                  </p>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
