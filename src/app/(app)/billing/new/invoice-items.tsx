"use client";

import { useState } from "react";

type ServiceOption = {
  id: string;
  name: string;
  category: string | null;
  price: number;
};

function fmt(n: number) {
  return n.toLocaleString("en-US").replace(/,/g, " ") + " ֏";
}

export function InvoiceItems({ services }: { services: ServiceOption[] }) {
  const [rows, setRows] = useState<{ key: number; serviceId: string; qty: number }[]>([
    { key: 0, serviceId: "", qty: 1 },
  ]);

  const priceOf = (id: string) => services.find((s) => s.id === id)?.price ?? 0;
  const total = rows.reduce((sum, r) => sum + priceOf(r.serviceId) * r.qty, 0);

  return (
    <div className="space-y-2">
      {rows.map((row, idx) => (
        <div key={row.key} className="grid grid-cols-12 gap-2 items-center">
          <select
            name="item_serviceId"
            value={row.serviceId}
            onChange={(e) =>
              setRows((rs) =>
                rs.map((r) =>
                  r.key === row.key ? { ...r, serviceId: e.target.value } : r
                )
              )
            }
            className="col-span-7"
            required={idx === 0}
          >
            <option value="">Ընտրել ծառայությունը...</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {fmt(s.price)}
              </option>
            ))}
          </select>
          <input
            type="number"
            name="item_qty"
            min={1}
            value={row.qty}
            onChange={(e) =>
              setRows((rs) =>
                rs.map((r) =>
                  r.key === row.key
                    ? { ...r, qty: Math.max(1, Number(e.target.value) || 1) }
                    : r
                )
              )
            }
            className="col-span-2"
          />
          <div className="col-span-2 text-sm text-right font-medium text-slate-700">
            {fmt(priceOf(row.serviceId) * row.qty)}
          </div>
          <button
            type="button"
            aria-label="Հեռացնել"
            onClick={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
            disabled={rows.length === 1}
            className="col-span-1 text-slate-400 hover:text-red-500 disabled:opacity-30 text-lg"
          >
            ✕
          </button>
        </div>
      ))}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() =>
            setRows((rs) => [
              ...rs,
              { key: Math.max(...rs.map((r) => r.key)) + 1, serviceId: "", qty: 1 },
            ])
          }
          className="text-sm text-sky-600 hover:underline"
        >
          + Ավելացնել տող
        </button>
        <div className="text-base font-bold text-slate-800">
          Ընդամենը՝ {fmt(total)}
        </div>
      </div>
    </div>
  );
}
