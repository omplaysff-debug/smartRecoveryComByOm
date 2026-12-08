import React, { useState } from 'react';

export function LostVsFoundChart({
  data,
}: {
  data: { month: string; lost: number; found: number; recovered: number }[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    4,
    ...data.flatMap((d) => [d.lost, d.found, d.recovered])
  );

  const width = 640;
  const height = 240;
  const padLeft = 36;
  const padBottom = 32;
  const padTop = 16;
  const chartW = width - padLeft - 16;
  const chartH = height - padTop - padBottom;
  const groupW = chartW / Math.max(1, data.length);
  const barW = Math.min(18, Math.max(10, groupW * 0.22));

  const gridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-5 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-blue-600" />
            Lost Items
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-violet-500" />
            Found Items
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-xs bg-emerald-500" />
            Recovered
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
            {data[hoveredIdx].month}: {data[hoveredIdx].lost} lost · {data[hoveredIdx].found} found ·{' '}
            {data[hoveredIdx].recovered} recovered
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Lost versus found and recovered items by month"
      >
        {gridSteps.map((step) => {
          const y = padTop + chartH - step * chartH;
          const label = Math.round(step * maxVal);
          return (
            <g key={step}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - 16}
                y2={y}
                stroke="#E2E8F0"
                strokeDasharray={step === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {label}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const cx = padLeft + idx * groupW + groupW / 2;
          const hLost = (d.lost / maxVal) * chartH;
          const hFound = (d.found / maxVal) * chartH;
          const hRec = (d.recovered / maxVal) * chartH;

          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - barW * 1.65}
                y={padTop}
                width={barW * 3.3}
                height={chartH}
                fill={hoveredIdx === idx ? '#F8FAFC' : 'transparent'}
                rx={4}
              />
              <rect
                x={cx - barW * 1.55}
                y={padTop + chartH - hLost}
                width={barW}
                height={Math.max(2, hLost)}
                rx={3}
                fill="#2563EB"
              />
              <rect
                x={cx - barW * 0.45}
                y={padTop + chartH - hFound}
                width={barW}
                height={Math.max(2, hFound)}
                rx={3}
                fill="#8B5CF6"
              />
              <rect
                x={cx + barW * 0.65}
                y={padTop + chartH - hRec}
                width={barW}
                height={Math.max(2, hRec)}
                rx={3}
                fill="#10B981"
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-medium"
              >
                {d.month}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function CategoryDistributionChart({
  data,
}: {
  data: { category: string; lostCount: number; foundCount: number; recoveredCount: number }[];
}) {
  const top = data.slice(0, 6);
  const maxVal = Math.max(2, ...top.map((d) => d.lostCount + d.foundCount));

  return (
    <div className="space-y-3.5">
      {top.map((row) => {
        const total = row.lostCount + row.foundCount;
        const lostPct = (row.lostCount / maxVal) * 100;
        const foundPct = (row.foundCount / maxVal) * 100;
        return (
          <div key={row.category} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 truncate">{row.category}</span>
              <span className="font-mono tabular-nums text-slate-500 shrink-0">
                {row.lostCount} lost · {row.foundCount} found ({total})
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${lostPct}%` }}
                className="bg-blue-600 h-full transition-all"
                title={`Lost: ${row.lostCount}`}
              />
              <div
                style={{ width: `${foundPct}%` }}
                className="bg-violet-400 h-full transition-all"
                title={`Found: ${row.foundCount}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function RecoveryRateDonut({
  rate,
  recovered,
  total,
}: {
  rate: number;
  recovered: number;
  total: number;
}) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, rate));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#EEF2FF"
            strokeWidth="12"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#2563EB"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {clamped}%
          </span>
          <span className="text-[11px] text-slate-500">Resolved</span>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div>
          <p className="text-xs text-slate-500">Recovered Items</p>
          <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {recovered}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Total Reports Tracked</p>
          <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {total}
          </p>
        </div>
      </div>
    </div>
  );
}
