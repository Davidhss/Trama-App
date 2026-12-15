import React, { useMemo } from 'react';
import { CanvasEdge, CanvasNode, NodeType } from '../types';

const TYPE_COLOR: Partial<Record<NodeType, string>> = {
  campaign: '#60a5fa',
  adset: '#a78bfa',
  ad: '#fbbf24',
  lead_form: '#818cf8',
  whatsapp: '#34d399',
  landing_page: '#22d3ee',
  spreadsheet: '#2dd4bf',
  instagram: '#f472b6',
  checkout: '#f59e0b',
  email: '#fb923c',
  automation: '#c084fc',
  frame: 'rgba(255,255,255,0.12)',
  note: '#fde68a',
};

/** Miniatura em SVG de uma lousa (para cards da Biblioteca). */
export const BoardMiniPreview: React.FC<{
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  className?: string;
}> = ({ nodes, edges, className }) => {
  const layout = useMemo(() => {
    const visible = nodes.filter((n) => n.type !== 'drawing' && n.type !== 'text');
    if (!visible.length) return null;
    const h = (n: CanvasNode) => (n.type === 'frame' ? (n.height ?? 400) : 170);
    const w = (n: CanvasNode) => n.width ?? 280;
    const minX = Math.min(...visible.map((n) => n.x));
    const minY = Math.min(...visible.map((n) => n.y));
    const maxX = Math.max(...visible.map((n) => n.x + w(n)));
    const maxY = Math.max(...visible.map((n) => n.y + h(n)));
    const pad = 40;
    return {
      visible,
      w,
      h,
      box: `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`,
      byId: new Map(visible.map((n) => [n.id, n])),
    };
  }, [nodes]);

  if (!layout) {
    return <div className={`bg-[#121212] ${className ?? ''}`} />;
  }

  return (
    <svg viewBox={layout.box} preserveAspectRatio="xMidYMid meet" className={`bg-[#121212] ${className ?? ''}`} aria-hidden="true">
      {edges.map((e) => {
        const a = layout.byId.get(e.from);
        const b = layout.byId.get(e.to);
        if (!a || !b) return null;
        const x1 = a.x + layout.w(a);
        const y1 = a.y + layout.h(a) / 2;
        const x2 = b.x;
        const y2 = b.y + layout.h(b) / 2;
        const mx = (x1 + x2) / 2;
        return (
          <path
            key={e.id}
            d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
            fill="none"
            stroke={e.mode === 'manual' ? '#fbbf24' : 'rgba(255,255,255,0.35)'}
            strokeWidth={6}
            strokeDasharray={e.mode === 'manual' ? '18 14' : undefined}
          />
        );
      })}
      {layout.visible.map((n) => {
        const color = TYPE_COLOR[n.type] ?? '#a1a1aa';
        if (n.type === 'frame') {
          return (
            <rect key={n.id} x={n.x} y={n.y} width={layout.w(n)} height={layout.h(n)} rx={24} fill="rgba(255,255,255,0.025)" stroke={color} strokeWidth={4} />
          );
        }
        return (
          <g key={n.id}>
            <rect x={n.x} y={n.y} width={layout.w(n)} height={layout.h(n)} rx={18} fill="#1c1c1c" stroke={color} strokeOpacity={0.55} strokeWidth={4} />
            <rect x={n.x} y={n.y} width={layout.w(n)} height={10} rx={5} fill={color} />
            <rect x={n.x + 22} y={n.y + 40} width={layout.w(n) * 0.55} height={18} rx={9} fill={color} fillOpacity={0.75} />
            <rect x={n.x + 22} y={n.y + 78} width={layout.w(n) * 0.75} height={12} rx={6} fill="rgba(255,255,255,0.18)" />
            <rect x={n.x + 22} y={n.y + 102} width={layout.w(n) * 0.45} height={12} rx={6} fill="rgba(255,255,255,0.1)" />
          </g>
        );
      })}
    </svg>
  );
};
