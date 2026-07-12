import { formatDate } from "@/lib/format";

type Point = { date: Date; value: number };
export type VitalSeries = { name: string; color: string; points: Point[] };

/**
 * Small server-rendered SVG trend chart for patient vitals.
 * Palette (validated): series-1 #2a78d6, series-2 #1baf7a; chrome per
 * dataviz reference (muted #898781, grid #e1e0d9, baseline #c3c2b7).
 */
export function VitalsChart({
  title,
  unit,
  series,
}: {
  title: string;
  unit: string;
  series: VitalSeries[];
}) {
  const drawn = series.filter((s) => s.points.length >= 2);
  if (drawn.length === 0) return null;

  const W = 320;
  const H = 120;
  const PAD_L = 34;
  const PAD_R = 10;
  const PAD_T = 10;
  const PAD_B = 20;

  const all = drawn.flatMap((s) => s.points.map((p) => p.value));
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.15;
  max += span * 0.15;

  const x = (i: number, len: number) =>
    PAD_L + ((W - PAD_L - PAD_R) * i) / Math.max(len - 1, 1);
  const y = (v: number) =>
    PAD_T + (H - PAD_T - PAD_B) * (1 - (v - min) / (max - min));

  const gridVals = [min + (max - min) * 0.25, min + (max - min) * 0.75];
  const firstDate = drawn[0].points[0].date;
  const lastDate = drawn[0].points[drawn[0].points.length - 1].date;

  const fmt = (v: number) =>
    Number.isInteger(v) ? String(v) : v.toFixed(1);

  return (
    <div className="border border-slate-200 rounded-lg p-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-slate-600">
          {title}
          <span className="text-slate-400 font-normal"> · {unit}</span>
        </span>
        {drawn.length > 1 && (
          <span className="flex gap-3">
            {drawn.map((s) => (
              <span key={s.name} className="flex items-center gap-1 text-[10px] text-slate-500">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ background: s.color }}
                />
                {s.name}{" "}
                <span className="font-semibold text-slate-700">
                  {fmt(s.points[s.points.length - 1].value)}
                </span>
              </span>
            ))}
          </span>
        )}
        {drawn.length === 1 && (
          <span className="text-[10px] text-slate-500">
            վերջինը՝{" "}
            <span className="font-semibold text-slate-700">
              {fmt(drawn[0].points[drawn[0].points.length - 1].value)}
            </span>
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title}>
        {gridVals.map((gv) => (
          <g key={gv}>
            <line
              x1={PAD_L}
              y1={y(gv)}
              x2={W - PAD_R}
              y2={y(gv)}
              stroke="#e1e0d9"
              strokeWidth="1"
            />
            <text
              x={PAD_L - 4}
              y={y(gv) + 3}
              textAnchor="end"
              fontSize="8"
              fill="#898781"
            >
              {fmt(gv)}
            </text>
          </g>
        ))}
        <line
          x1={PAD_L}
          y1={H - PAD_B}
          x2={W - PAD_R}
          y2={H - PAD_B}
          stroke="#c3c2b7"
          strokeWidth="1"
        />

        {drawn.map((s) => (
          <g key={s.name}>
            <polyline
              points={s.points
                .map((p, i) => `${x(i, s.points.length)},${y(p.value)}`)
                .join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {s.points.map((p, i) => (
              <circle
                key={i}
                cx={x(i, s.points.length)}
                cy={y(p.value)}
                r="4"
                fill={s.color}
                stroke="#ffffff"
                strokeWidth="2"
              >
                <title>{`${formatDate(p.date)} — ${s.name}: ${fmt(p.value)} ${unit}`}</title>
              </circle>
            ))}
          </g>
        ))}

        <text x={PAD_L} y={H - 6} fontSize="8" fill="#898781">
          {formatDate(firstDate)}
        </text>
        <text x={W - PAD_R} y={H - 6} fontSize="8" fill="#898781" textAnchor="end">
          {formatDate(lastDate)}
        </text>
      </svg>
    </div>
  );
}
