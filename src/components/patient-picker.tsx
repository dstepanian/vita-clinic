"use client";

import { useEffect, useRef, useState } from "react";

type Option = { id: string; label: string; sub: string };

/**
 * Type-ahead patient selector. Submits the chosen id via a hidden
 * input (default name "patientId").
 */
export function PatientPicker({
  name = "patientId",
  required = true,
  initial,
}: {
  name?: string;
  required?: boolean;
  initial?: Option | null;
}) {
  const [query, setQuery] = useState(initial?.label ?? "");
  const [selected, setSelected] = useState<Option | null>(initial ?? null);
  const [options, setOptions] = useState<Option[]>([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const search = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/patients/search?q=${encodeURIComponent(q)}`
        );
        if (res.ok) {
          setOptions(await res.json());
          setHighlight(0);
          setOpen(true);
        }
      } catch {
        /* network hiccup — ignore */
      }
    }, 200);
  };

  const choose = (o: Option) => {
    setSelected(o);
    setQuery(o.label);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      <input
        value={query}
        required={required && !selected}
        placeholder="Որոնել՝ անուն, հեռախոս կամ քարտի №..."
        className="w-full"
        onChange={(e) => {
          setQuery(e.target.value);
          setSelected(null);
          search(e.target.value);
        }}
        onFocus={() => {
          if (!selected) search(query);
        }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, options.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter") {
            if (options[highlight]) {
              e.preventDefault();
              choose(options[highlight]);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && options.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
          {options.map((o, i) => (
            <li key={o.id}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(o);
                }}
                onMouseEnter={() => setHighlight(i)}
                className={`w-full text-left px-3 py-2 text-sm ${
                  i === highlight ? "bg-sky-50" : ""
                }`}
              >
                <span className="text-slate-800 font-medium">{o.label}</span>
                <span className="block text-xs text-slate-500">{o.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && options.length === 0 && query.trim() !== "" && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-sm text-slate-500">
          Հիվանդ չի գտնվել —{" "}
          <a href="/patients/new" className="text-sky-600 hover:underline">
            գրանցել նորը
          </a>
        </div>
      )}
    </div>
  );
}
