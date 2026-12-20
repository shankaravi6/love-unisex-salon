"use client";

import { inr, inrShort } from "@/lib/format";

export const PALETTE = ["#c2a583", "#9c7a56", "#6b5238", "#7fa092", "#c47f6a", "#8f87b0", "#6f8ca6", "#b3aca1"];

/** Grouped bars: revenue vs expenses per label */
export function BarChart({
  data,
}: {
  data: { label: string; a: number; b: number }[];
}) {
  const W = 640,
    H = 260,
    pad = { l: 48, r: 8, t: 10, b: 28 };
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const gw = iw / Math.max(1, data.length);
  const bw = Math.min(22, gw / 2.6);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue versus expenses bar chart">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} className="stroke-line" strokeDasharray="3 4" />
          <text x={pad.l - 6} y={y(max * t) + 4} textAnchor="end" fontSize="10" className="fill-muted">
            {inrShort(max * t)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = pad.l + gw * i + gw / 2;
        return (
          <g key={d.label}>
            <rect x={cx - bw - 1} y={y(d.a)} width={bw} height={pad.t + ih - y(d.a)} rx="3" fill="#c2a583">
              <title>{`${d.label} revenue: ${inr(d.a)}`}</title>
            </rect>
            <rect x={cx + 1} y={y(d.b)} width={bw} height={pad.t + ih - y(d.b)} rx="3" fill="#c47f6a">
              <title>{`${d.label} expenses: ${inr(d.b)}`}</title>
            </rect>
            <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" className="fill-muted">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function LineChart({ data }: { data: { label: string; value: number }[] }) {
  const W = 640,
    H = 220,
    pad = { l: 48, r: 10, t: 10, b: 26 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${pad.t + ih} L${x(0)},${pad.t + ih} Z`;
  const every = Math.ceil(data.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue trend line chart">
      <defs>
        <linearGradient id="lg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#c2a583" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#c2a583" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} className="stroke-line" strokeDasharray="3 4" />
          <text x={pad.l - 6} y={y(max * t) + 4} textAnchor="end" fontSize="10" className="fill-muted">
            {inrShort(max * t)}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#lg)" />
      <path d={line} fill="none" stroke="#c2a583" strokeWidth="2" strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r="3" fill="#c2a583">
            <title>{`${d.label}: ${inr(d.value)}`}</title>
          </circle>
          {i % every === 0 && (
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" className="fill-muted">
              {d.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function DonutChart({ data }: { data: { label: string; value: number }[] }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  const R = 70,
    r = 44,
    C = 90;
  const starts = data.map((_, i) => data.slice(0, i).reduce((a, b) => a + b.value, 0));
  if (!total) return <p className="py-10 text-center text-sm text-muted">No data for this period</p>;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 180 180" className="h-44 w-44 shrink-0" role="img" aria-label="Pie chart">
        {data.map((d, i) => {
          const a0 = (starts[i] / total) * Math.PI * 2 - Math.PI / 2;
          const a1 = ((starts[i] + d.value) / total) * Math.PI * 2 - Math.PI / 2;
          const full = d.value === total;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const p = (rad: number, a: number) => `${C + rad * Math.cos(a)},${C + rad * Math.sin(a)}`;
          const path = full
            ? `M${C},${C - R} A${R},${R} 0 1 1 ${C - 0.01},${C - R} L${C - 0.01},${C - r} A${r},${r} 0 1 0 ${C},${C - r} Z`
            : `M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z`;
          return (
            <path key={d.label} d={path} fill={PALETTE[i % PALETTE.length]} className="stroke-surface" strokeWidth="2">
              <title>{`${d.label}: ${inr(d.value)} (${((d.value / total) * 100).toFixed(1)}%)`}</title>
            </path>
          );
        })}
        <text x={C} y={C - 2} textAnchor="middle" fontSize="11" className="fill-muted">
          Total
        </text>
        <text x={C} y={C + 14} textAnchor="middle" fontSize="13" fontWeight="600" fill="#f4ede2">
          {inrShort(total)}
        </text>
      </svg>
      <ul className="min-w-40 space-y-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />
              {d.label}
            </span>
            <span className="text-muted">{((d.value / total) * 100).toFixed(0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
