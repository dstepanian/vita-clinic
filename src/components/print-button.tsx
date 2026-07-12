"use client";

export function PdfButton({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 no-print"
    >
      ⬇ Ներբեռնել PDF
    </a>
  );
}

export function PrintButton({ label = "Տպել" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg px-4 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 no-print"
    >
      🖨 {label}
    </button>
  );
}
