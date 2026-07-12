export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Վիտա Կլինիկա"
    >
      <defs>
        <linearGradient id="vita-bg" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0" stopColor="#0ea5e9" />
          <stop offset="1" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      {/* badge */}
      <rect width="64" height="64" rx="15" fill="url(#vita-bg)" />
      {/* medical cross */}
      <path
        d="M26 14a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v8h8a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-8v8a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-8h-8a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4h8v-8Z"
        fill="white"
      />
      {/* heartbeat pulse across the horizontal arm */}
      <polyline
        points="16,32 24,32 28,25 33,39 37,29 40,32 48,32"
        fill="none"
        stroke="#0369a1"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  size = 40,
  dark = false,
}: {
  size?: number;
  /** dark = rendered on a dark background (sidebar) */
  dark?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={size} />
      <div>
        <div
          className={`font-bold leading-tight ${dark ? "text-white" : "text-slate-800"}`}
        >
          Վիտա Կլինիկա
        </div>
        <div className={`text-[11px] ${dark ? "text-slate-400" : "text-slate-500"}`}>
          Կառավարման համակարգ
        </div>
      </div>
    </div>
  );
}
