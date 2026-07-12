"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Result = { type: string; label: string; sub: string; href: string };

const TYPE_ICONS: Record<string, string> = {
  patient: "🧑‍⚕️",
  invoice: "💳",
  appointment: "📅",
};

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        setQuery("");
        setResults([]);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const search = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (q.trim().length < 2) {
        setResults([]);
        return;
      }
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          setResults(await res.json());
          setHighlight(0);
        }
      } catch {
        /* ignore */
      }
    }, 200);
  };

  const go = (r: Result) => {
    setOpen(false);
    router.push(r.href);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-start justify-center pt-24 no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl overflow-hidden">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            search(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter" && results[highlight]) {
              go(results[highlight]);
            }
          }}
          placeholder="Որոնել հիվանդ, հաշիվ… (Esc՝ փակել)"
          className="w-full !border-0 !ring-0 !rounded-none px-4 py-3.5 text-base border-b !border-b-slate-200"
        />
        {results.length > 0 && (
          <ul className="max-h-80 overflow-y-auto border-t border-slate-100">
            {results.map((r, i) => (
              <li key={r.href}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    go(r);
                  }}
                  onMouseEnter={() => setHighlight(i)}
                  className={`w-full text-left px-4 py-2.5 flex items-center gap-3 ${
                    i === highlight ? "bg-sky-50" : ""
                  }`}
                >
                  <span>{TYPE_ICONS[r.type] ?? "🔎"}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-800 truncate">
                      {r.label}
                    </span>
                    <span className="block text-xs text-slate-500 truncate">
                      {r.sub}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {query.trim().length >= 2 && results.length === 0 && (
          <div className="px-4 py-3 text-sm text-slate-500">
            Ոչինչ չի գտնվել
          </div>
        )}
      </div>
    </div>
  );
}
