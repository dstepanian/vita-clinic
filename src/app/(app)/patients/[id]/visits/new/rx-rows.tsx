"use client";

import { useState } from "react";

/** Literal-text allergy check: any comma-separated allergy token appearing
 *  in the medication name (or vice versa). A safety net, not pharmacology. */
function allergyHit(medication: string, allergies: string | null): string | null {
  if (!allergies || medication.trim().length < 3) return null;
  const med = medication.toLowerCase();
  for (const raw of allergies.split(/[,;]/)) {
    const token = raw.trim().toLowerCase();
    if (token.length < 3) continue;
    if (med.includes(token) || token.includes(med)) return raw.trim();
  }
  return null;
}

export function RxRows({
  medications = [],
  allergies = null,
}: {
  medications?: string[];
  allergies?: string | null;
}) {
  const [rows, setRows] = useState([{ key: 0, medication: "" }]);

  return (
    <div className="space-y-2">
      <datalist id="rx-meds">
        {medications.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>

      {rows.map((row, idx) => {
        const hit = allergyHit(row.medication, allergies);
        return (
          <div key={row.key}>
            <div className="grid grid-cols-12 gap-2 items-center">
              <input
                name="rx_medication"
                placeholder="Դեղամիջոց"
                list="rx-meds"
                value={row.medication}
                onChange={(e) =>
                  setRows((rs) =>
                    rs.map((r) =>
                      r.key === row.key
                        ? { ...r, medication: e.target.value }
                        : r
                    )
                  )
                }
                className={`col-span-4 ${hit ? "!border-red-400 !ring-red-300" : ""}`}
              />
              <input name="rx_dosage" placeholder="Դեղաչափ" className="col-span-2" />
              <input
                name="rx_frequency"
                placeholder="Հաճախություն"
                className="col-span-3"
              />
              <input
                name="rx_duration"
                placeholder="Տևողություն"
                className="col-span-2"
              />
              <button
                type="button"
                aria-label="Հեռացնել"
                onClick={() => setRows((r) => r.filter((k) => k.key !== row.key))}
                disabled={rows.length === 1 && idx === 0}
                className="col-span-1 text-slate-400 hover:text-red-500 disabled:opacity-30 text-lg"
              >
                ✕
              </button>
            </div>
            {hit && (
              <p className="text-xs text-red-600 mt-1">
                ⚠️ Հիվանդն ունի գրանցված ալերգիա՝ «{hit}»։ Ստուգեք նշանակումը։
              </p>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={() =>
          setRows((r) => [
            ...r,
            { key: Math.max(...r.map((x) => x.key)) + 1, medication: "" },
          ])
        }
        className="text-sm text-sky-600 hover:underline"
      >
        + Ավելացնել դեղամիջոց
      </button>
    </div>
  );
}
