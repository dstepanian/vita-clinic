/**
 * Server-rendered SVG bar chart (single measure over time).
 * Marks per dataviz spec: thin bars, rounded data-ends anchored to the
 * baseline, recessive grid, selective direct label (max value only),
 * native <title> tooltips.
 */
export function BarChart({
  data,
  color = "#2a78d6",
  height = 160,
  formatValue = (v: number) => String(v),
}: {
  data: { label: string; value: number; title?: string }[];
  color?: string;
  height?: number;
  formatValue?: (v: number) => string;
}) {
  if (data.length === 0) return null;

  const W = 640;
  const H = height;
  const PAD_L = 8;
  const PAD_R = 8;
  const PAD_T = 18;
  const PAD_B = 18;

  const max = Math.max(...data.map((d) => d.value), 1);
  const innerW = W - PAD_L - PAD_R;
  const gap = 2;
  const barW = Math.max(2, innerW / data.length - gap);
  const maxIdx = data.findIndex((d) => d.value === max);

  const x = (i: number) => PAD_L + (innerW / data.length) * i + gap / 2;
  const barH = (v: number) => ((H - PAD_T - PAD_B) * v) / max;

  // label roughly every 5th tick to avoid collisions
  const labelEvery = Math.max(1, Math.ceil(data.length / 8));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      <line
        x1={PAD_L}
        y1={H - PAD_B}
        x2={W - PAD_R}
        y2={H - PAD_B}
        stroke="#c3c2b7"
        strokeWidth="1"
      />
      {data.map((d, i) => {
        const h = barH(d.value);
        const r = Math.min(4, barW / 2, h);
        const bx = x(i);
        const by = H - PAD_B - h;
        return (
          <g key={i}>
            {d.value > 0 && (
              <path
                d={`M ${bx} ${H - PAD_B}
                    L ${bx} ${by + r}
                    Q ${bx} ${by} ${bx + r} ${by}
                    L ${bx + barW - r} ${by}
                    Q ${bx + barW} ${by} ${bx + barW} ${by + r}
                    L ${bx + barW} ${H - PAD_B} Z`}
                fill={color}
              >
                <title>{d.title ?? `${d.label}: ${formatValue(d.value)}`}</title>
              </path>
            )}
            {i === maxIdx && d.value > 0 && (
              <text
                x={bx + barW / 2}
                y={by - 5}
                textAnchor="middle"
                fontSize="10"
                fill="#52514e"
              >
                {formatValue(d.value)}
              </text>
            )}
            {i % labelEvery === 0 && (
              <text
                x={bx + barW / 2}
                y={H - 5}
                textAnchor="middle"
                fontSize="9"
                fill="#898781"
              >
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
