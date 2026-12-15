import { useState } from 'react';
import { ChartDatum, ChartKind } from '../types';

interface CanvasChartProps {
  kind: ChartKind;
  data: ChartDatum[];
  unit?: string;
}

const PALETTE = [
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#06b6d4',
  '#f43f5e',
  '#6366f1',
  '#14b8a6',
];

function formatNumber(value: number, unit?: string) {
  const formatted =
    Math.abs(value) >= 1000
      ? value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
      : Number.isInteger(value)
        ? String(value)
        : value.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (!unit) return formatted;
  if (unit === 'x' || unit === '%' || unit === 'k') return `${formatted}${unit}`;
  if (unit === 'R$') return `R$ ${formatted}`;
  return `${formatted} ${unit}`;
}

export function CanvasChart({ kind, data, unit }: CanvasChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-white/10 text-xs text-slate-500">
        Adicione pontos de dados ou vincule uma tabela
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Math.abs(d.value)), 1);

  // 1. FUNNEL CHART
  if (kind === 'funnel') {
    const firstVal = Math.max(data[0]?.value || 1, 1);
    return (
      <div className="space-y-2.5 pt-1">
        {data.map((item, idx) => {
          const pctOfTop = Math.max(10, Math.min(100, Math.round((item.value / firstVal) * 100)));
          const stepRate =
            idx > 0 && data[idx - 1].value > 0
              ? `${((item.value / data[idx - 1].value) * 100).toFixed(1).replace('.', ',')}%`
              : '100%';
          const isHovered = hoveredId === item.id;
          const color = PALETTE[idx % PALETTE.length];
          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-300">{item.label}</span>
                <div className="flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-[11px] text-slate-500">{stepRate}</span>
                  <span className="font-semibold text-slate-100">
                    {formatNumber(item.value, unit)}
                  </span>
                </div>
              </div>
              <div className="h-4 w-full overflow-hidden rounded bg-white/[0.06]">
                <div
                  className="h-full rounded transition-all duration-150"
                  style={{
                    width: `${pctOfTop}%`,
                    backgroundColor: color,
                    opacity: isHovered ? 1 : 0.85,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 2. HORIZONTAL BAR CHART
  if (kind === 'horizontal_bar') {
    return (
      <div className="space-y-2 pt-1">
        {data.map((item, idx) => {
          const pct = Math.max(6, Math.round((Math.max(0, item.value) / maxVal) * 100));
          const isHovered = hoveredId === item.id;
          const color = PALETTE[idx % PALETTE.length];
          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="space-y-1"
            >
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium text-slate-300">{item.label}</span>
                <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-100 tabular-nums">
                  {formatNumber(item.value, unit)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded bg-white/[0.06]">
                <div
                  className="h-full rounded transition-all duration-150"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: color,
                    opacity: isHovered ? 1 : 0.85,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 3. PIE & DONUT CHARTS
  if (kind === 'pie' || kind === 'donut') {
    const positiveData = data.map((d) => ({ ...d, v: Math.max(0, d.value) }));
    const total = positiveData.reduce((acc, d) => acc + d.v, 0) || 1;
    const cx = 64;
    const cy = 64;
    const radius = 52;
    const innerRadius = kind === 'donut' ? 30 : 0;

    let cumulativeAngle = -Math.PI / 2;

    const slices = positiveData.map((d, idx) => {
      const fraction = d.v / total;
      const angle = fraction * Math.PI * 2;
      const startAngle = cumulativeAngle;
      const endAngle = cumulativeAngle + angle;
      cumulativeAngle = endAngle;

      const x1 = cx + radius * Math.cos(startAngle);
      const y1 = cy + radius * Math.sin(startAngle);
      const x2 = cx + radius * Math.cos(endAngle);
      const y2 = cy + radius * Math.sin(endAngle);
      const largeArc = angle > Math.PI ? 1 : 0;

      let pathD = '';
      if (fraction >= 0.999) {
        // Full circle
        pathD = `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius} Z`;
      } else if (innerRadius > 0) {
        const ix1 = cx + innerRadius * Math.cos(endAngle);
        const iy1 = cy + innerRadius * Math.sin(endAngle);
        const ix2 = cx + innerRadius * Math.cos(startAngle);
        const iy2 = cy + innerRadius * Math.sin(startAngle);
        pathD = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
      } else {
        pathD = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      }

      return {
        ...d,
        pct: Math.round(fraction * 100),
        color: PALETTE[idx % PALETTE.length],
        pathD,
      };
    });

    const activeSlice = slices.find((s) => s.id === hoveredId) ?? slices[0];

    return (
      <div className="flex items-center gap-3 pt-1">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 128 128" className="h-full w-full">
            {slices.map((s) => {
              const isHov = hoveredId === s.id;
              return (
                <path
                  key={s.id}
                  d={s.pathD}
                  fill={s.color}
                  fillOpacity={hoveredId && !isHov ? 0.45 : 0.92}
                  stroke="#161616"
                  strokeWidth="1.5"
                  onMouseEnter={() => setHoveredId(s.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer transition-opacity duration-150"
                />
              );
            })}
            {kind === 'donut' && (
              <>
                <circle cx={cx} cy={cy} r={innerRadius - 1} fill="#161616" />
                <text
                  x={cx}
                  y={cy - 3}
                  textAnchor="middle"
                  className="fill-white font-mono text-[12px] font-semibold"
                >
                  {activeSlice ? `${activeSlice.pct}%` : ''}
                </text>
                <text
                  x={cx}
                  y={cy + 11}
                  textAnchor="middle"
                  className="fill-slate-400 text-[8.5px]"
                >
                  {activeSlice ? activeSlice.label.slice(0, 10) : 'Total'}
                </text>
              </>
            )}
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          {slices.map((s) => (
            <div
              key={s.id}
              onMouseEnter={() => setHoveredId(s.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="flex cursor-pointer items-center justify-between gap-2 text-[11px]"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-xs"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate text-slate-300">{s.label}</span>
              </div>
              <span className="shrink-0 font-mono text-slate-200 tabular-nums">
                {s.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. LINE & AREA CHARTS
  if (kind === 'line' || kind === 'area') {
    const width = 280;
    const height = 132;
    const padX = 24;
    const padY = 18;
    const chartW = width - padX * 2;
    const chartH = height - padY * 2 - 14;
    const minVal = Math.min(...data.map((d) => d.value), 0);
    const range = Math.max(maxVal - minVal, 1);

    const points = data.map((d, i) => {
      const x =
        data.length === 1
          ? padX + chartW / 2
          : padX + (i / (data.length - 1)) * chartW;
      const y = padY + chartH - ((d.value - minVal) / range) * chartH;
      return { ...d, x, y };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + chartH).toFixed(1)} Z`;

    const activePoint = points.find((p) => p.id === hoveredId) ?? points[points.length - 1];
    const strokeHex = kind === 'area' ? '#10b981' : '#60a5fa';
    const fillHex = kind === 'area' ? '#10b981' : '#3b82f6';

    return (
      <div>
        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
          <span className="truncate">{activePoint.label}</span>
          <span
            className="shrink-0 font-mono font-semibold tabular-nums"
            style={{ color: strokeHex }}
          >
            {formatNumber(activePoint.value, unit)}
          </span>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} className="h-32 w-full overflow-visible">
          {[0, 0.5, 1].map((t) => {
            const y = padY + chartH * t;
            return (
              <line
                key={t}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="1"
              />
            );
          })}
          <path
            d={areaPath}
            fill={fillHex}
            fillOpacity={kind === 'area' ? '0.28' : '0.12'}
          />
          <path
            d={linePath}
            fill="none"
            stroke={strokeHex}
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map((p) => {
            const isHovered = hoveredId === p.id;
            return (
              <g
                key={p.id}
                onMouseEnter={() => setHoveredId(p.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 4.5 : 3.2}
                  fill="#151515"
                  stroke={strokeHex}
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y={height - 2}
                  textAnchor="middle"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {p.label.slice(0, 8)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  // 5. DEFAULT: VERTICAL BAR CHART
  return (
    <div className="pt-2">
      <div className="flex h-32 items-end justify-between gap-2 border-b border-white/10 pb-1">
        {data.map((item, idx) => {
          const pct = Math.max(10, Math.round((Math.max(0, item.value) / maxVal) * 100));
          const isHovered = hoveredId === item.id;
          const color = PALETTE[idx % PALETTE.length];
          return (
            <div
              key={item.id}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <span className="font-mono text-[10px] font-medium text-slate-300 tabular-nums">
                {formatNumber(item.value, unit)}
              </span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-[36px] rounded-t transition-opacity duration-150"
                  style={{
                    height: `${pct}%`,
                    backgroundColor: color,
                    opacity: isHovered ? 1 : 0.85,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        {data.map((item) => (
          <span
            key={item.id}
            className="flex-1 truncate text-center text-[11px] font-medium text-slate-400"
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}
