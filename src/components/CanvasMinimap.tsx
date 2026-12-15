import React, { useMemo, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import {
  CanvasEdge,
  CanvasNode,
  CardTone,
  EdgeTone,
  NodeType,
  NoteTone,
  ShapeTone,
} from '../types';

export interface MinimapNodeDimensions {
  width: number;
  height: number;
}

interface CanvasMinimapProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  nodeDims: Record<string, MinimapNodeDimensions>;
  selectedNodeIds: string[];
  viewport: { x: number; y: number; zoom: number };
  containerSize: { width: number; height: number };
  onNavigateViewport: (
    next: { x: number; y: number; zoom: number },
    commit: boolean
  ) => void;
  onFitView: () => void;
  onClose: () => void;
}

const CARD_TONE_HEX: Record<CardTone, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  cyan: '#06b6d4',
  teal: '#14b8a6',
  orange: '#f97316',
  rose: '#f43f5e',
  slate: '#71717a',
};

const DEFAULT_NODE_HEX: Partial<Record<NodeType, string>> = {
  campaign: '#3b82f6',
  adset: '#8b5cf6',
  ad: '#f59e0b',
  whatsapp: '#10b981',
  landing_page: '#06b6d4',
  spreadsheet: '#14b8a6',
  stage: '#71717a',
  audience: '#a855f7',
  kpi: '#3b82f6',
  chart: '#3b82f6',
  table: '#06b6d4',
  note: '#eab308',
  text: '#a1a1aa',
  mindmap: '#38bdf8',
  frame: '#52525b',
  shape: '#3b82f6',
  drawing: '#60a5fa',
  sales_funnel: '#38bdf8',
  value_ladder: '#f59e0b',
  blog: '#10b981',
  email: '#f97316',
  automation: '#8b5cf6',
  checkout: '#f59e0b',
  webinar: '#f43f5e',
  social: '#06b6d4',
  instagram: '#ec4899',
  community: '#14b8a6',
  checklist: '#10b981',
};

const NOTE_TONE_HEX: Record<NoteTone, string> = {
  yellow: '#eab308',
  mint: '#10b981',
  sky: '#38bdf8',
  peach: '#f97316',
  slate: '#94a3b8',
};

const SHAPE_TONE_HEX: Record<ShapeTone, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  cyan: '#06b6d4',
  rose: '#f43f5e',
  slate: '#94a3b8',
};

const EDGE_TONE_HEX: Record<EdgeTone, string> = {
  blue: '#60a5fa',
  emerald: '#34d399',
  violet: '#a78bfa',
  amber: '#fbbf24',
  cyan: '#22d3ee',
  slate: '#94a3b8',
};

function getEstimatedHeight(node: CanvasNode): number {
  if (node.height && node.height > 0) return node.height;
  switch (node.type) {
    case 'frame':
      return 560;
    case 'sales_funnel':
      return 420;
    case 'value_ladder':
      return 380;
    case 'table':
      return 240;
    case 'chart':
      return 230;
    case 'mindmap':
      return 42;
    case 'text':
      return 44;
    case 'note':
      return 150;
    case 'checklist':
      return 210;
    default:
      return 165;
  }
}

function getNodeMinimapColor(node: CanvasNode): string {
  if (node.type === 'mindmap' && node.mindmapColor) return node.mindmapColor;
  if (node.type === 'drawing' && node.strokeColor) return node.strokeColor;
  if (node.type === 'note' && node.tone) return NOTE_TONE_HEX[node.tone];
  if (node.type === 'shape' && node.shapeTone) return SHAPE_TONE_HEX[node.shapeTone];
  if (node.accentColor) return CARD_TONE_HEX[node.accentColor];
  return DEFAULT_NODE_HEX[node.type] ?? '#71717a';
}

const MAP_W = 224;
const MAP_H = 136;
const MAP_PAD = 10;

interface DragSession {
  minX: number;
  minY: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  grabOffsetWx: number;
  grabOffsetWy: number;
  lastViewport: { x: number; y: number; zoom: number };
}

export const CanvasMinimap: React.FC<CanvasMinimapProps> = ({
  nodes,
  edges,
  nodeDims,
  selectedNodeIds,
  viewport,
  containerSize,
  onNavigateViewport,
  onFitView,
  onClose,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);

  const safeW = Math.max(containerSize.width, 320);
  const safeH = Math.max(containerSize.height, 240);

  // Current visible canvas viewport in world coordinates
  const viewRect = useMemo(
    () => ({
      x: -viewport.x / viewport.zoom,
      y: -viewport.y / viewport.zoom,
      w: safeW / viewport.zoom,
      h: safeH / viewport.zoom,
    }),
    [viewport.x, viewport.y, viewport.zoom, safeW, safeH]
  );

  // Precompute normalized node geometry
  const nodeBoxes = useMemo(() => {
    const map = new Map<
      string,
      {
        node: CanvasNode;
        x: number;
        y: number;
        w: number;
        h: number;
        cx: number;
        cy: number;
        color: string;
      }
    >();
    for (const node of nodes) {
      const w = Math.max(nodeDims[node.id]?.width ?? node.width ?? 160, 24);
      const h = Math.max(nodeDims[node.id]?.height ?? getEstimatedHeight(node), 20);
      map.set(node.id, {
        node,
        x: node.x,
        y: node.y,
        w,
        h,
        cx: node.x + w / 2,
        cy: node.y + h / 2,
        color: getNodeMinimapColor(node),
      });
    }
    return map;
  }, [nodes, nodeDims]);

  // World bounding box = union of all nodes + current viewport + generous padding
  const projection = useMemo(() => {
    let minX = viewRect.x;
    let minY = viewRect.y;
    let maxX = viewRect.x + viewRect.w;
    let maxY = viewRect.y + viewRect.h;

    for (const box of nodeBoxes.values()) {
      if (box.x < minX) minX = box.x;
      if (box.y < minY) minY = box.y;
      if (box.x + box.w > maxX) maxX = box.x + box.w;
      if (box.y + box.h > maxY) maxY = box.y + box.h;
    }

    const margin = 220;
    minX -= margin;
    minY -= margin;
    maxX += margin;
    maxY += margin;

    const worldW = Math.max(maxX - minX, 600);
    const worldH = Math.max(maxY - minY, 400);

    const innerW = MAP_W - MAP_PAD * 2;
    const innerH = MAP_H - MAP_PAD * 2;
    const scale = Math.min(innerW / worldW, innerH / worldH);

    const drawnW = worldW * scale;
    const drawnH = worldH * scale;
    const offsetX = MAP_PAD + (innerW - drawnW) / 2;
    const offsetY = MAP_PAD + (innerH - drawnH) / 2;

    return { minX, minY, scale, offsetX, offsetY };
  }, [nodeBoxes, viewRect]);

  const toMapX = (wx: number) =>
    projection.offsetX + (wx - projection.minX) * projection.scale;
  const toMapY = (wy: number) =>
    projection.offsetY + (wy - projection.minY) * projection.scale;

  const clientToWorld = (
    clientX: number,
    clientY: number,
    proj: Pick<DragSession, 'minX' | 'minY' | 'scale' | 'offsetX' | 'offsetY'>
  ) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const mx = ((clientX - rect.left) / rect.width) * MAP_W;
    const my = ((clientY - rect.top) / rect.height) * MAP_H;
    return {
      wx: (mx - proj.offsetX) / proj.scale + proj.minX,
      wy: (my - proj.offsetY) / proj.scale + proj.minY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    if (e.button !== 0) return;

    const pt = clientToWorld(e.clientX, e.clientY, projection);
    if (!pt) return;

    const isInsideLens =
      pt.wx >= viewRect.x &&
      pt.wx <= viewRect.x + viewRect.w &&
      pt.wy >= viewRect.y &&
      pt.wy <= viewRect.y + viewRect.h;

    // If user grabs inside the current viewport lens, keep grab offset so dragging feels anchored.
    // Otherwise immediately center viewport on clicked world coordinate and let them continue dragging.
    const grabOffsetWx = isInsideLens ? pt.wx - viewRect.x : viewRect.w / 2;
    const grabOffsetWy = isInsideLens ? pt.wy - viewRect.y : viewRect.h / 2;

    const nextViewX = pt.wx - grabOffsetWx;
    const nextViewY = pt.wy - grabOffsetWy;
    const nextViewport = {
      x: Math.round(-nextViewX * viewport.zoom),
      y: Math.round(-nextViewY * viewport.zoom),
      zoom: viewport.zoom,
    };

    dragSessionRef.current = {
      ...projection,
      grabOffsetWx,
      grabOffsetWy,
      lastViewport: nextViewport,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (!isInsideLens) {
      onNavigateViewport(nextViewport, false);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const session = dragSessionRef.current;
    if (!session) return;
    e.stopPropagation();

    const pt = clientToWorld(e.clientX, e.clientY, session);
    if (!pt) return;

    const nextViewX = pt.wx - session.grabOffsetWx;
    const nextViewY = pt.wy - session.grabOffsetWy;
    const nextViewport = {
      x: Math.round(-nextViewX * viewport.zoom),
      y: Math.round(-nextViewY * viewport.zoom),
      zoom: viewport.zoom,
    };
    session.lastViewport = nextViewport;
    onNavigateViewport(nextViewport, false);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const session = dragSessionRef.current;
    if (!session) return;
    e.stopPropagation();
    dragSessionRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onNavigateViewport(session.lastViewport, true);
  };

  const frames = useMemo(
    () => Array.from(nodeBoxes.values()).filter((b) => b.node.type === 'frame'),
    [nodeBoxes]
  );
  const items = useMemo(
    () => Array.from(nodeBoxes.values()).filter((b) => b.node.type !== 'frame'),
    [nodeBoxes]
  );

  const lensX = toMapX(viewRect.x);
  const lensY = toMapY(viewRect.y);
  const lensW = Math.max(viewRect.w * projection.scale, 10);
  const lensH = Math.max(viewRect.h * projection.scale, 8);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      data-palette-scroll="true"
      className="w-[226px] overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121212]/94 shadow-2xl backdrop-blur-xl select-none"
    >
      {/* Slim Header */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-2.5 py-1.5">
        <div className="flex items-center gap-1.5">
          <span className="font-display text-[11px] font-semibold tracking-tight text-zinc-200">
            Minimapa
          </span>
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 tabular-nums">
            {items.length}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onFitView}
            title="Enquadrar toda a lousa (Shift+1)"
            className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Maximize2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Ocultar minimapa (M)"
            aria-label="Ocultar minimapa"
            className="flex h-5 w-5 items-center justify-center rounded text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Interactive SVG Map */}
      <div className="relative bg-[#0c0c0c]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className={`block h-[136px] w-full touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onFitView();
          }}
        >
          {/* Subtle reference crosshair dots */}
          <defs>
            <pattern
              id="minimap-grid"
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="0.6" fill="rgba(255,255,255,0.06)" />
            </pattern>
          </defs>
          <rect width={MAP_W} height={MAP_H} fill="url(#minimap-grid)" />

          {/* Layer 1: Frames */}
          {frames.map((box) => (
            <rect
              key={box.node.id}
              x={toMapX(box.x)}
              y={toMapY(box.y)}
              width={Math.max(box.w * projection.scale, 6)}
              height={Math.max(box.h * projection.scale, 6)}
              rx={2.5}
              fill={box.color}
              fillOpacity={0.08}
              stroke={selectedSet.has(box.node.id) ? '#ffffff' : box.color}
              strokeOpacity={selectedSet.has(box.node.id) ? 0.9 : 0.4}
              strokeWidth={selectedSet.has(box.node.id) ? 1.2 : 0.8}
              strokeDasharray="2.5 2"
            />
          ))}

          {/* Layer 2: Edges */}
          {edges.map((edge) => {
            const from = nodeBoxes.get(edge.from);
            const to = nodeBoxes.get(edge.to);
            if (!from || !to) return null;
            const stroke =
              edge.color ||
              (edge.tone ? EDGE_TONE_HEX[edge.tone] : undefined) ||
              '#60a5fa';
            return (
              <line
                key={edge.id}
                x1={toMapX(from.cx)}
                y1={toMapY(from.cy)}
                x2={toMapX(to.cx)}
                y2={toMapY(to.cy)}
                stroke={stroke}
                strokeOpacity={0.42}
                strokeWidth={0.9}
              />
            );
          })}

          {/* Layer 3: Content Nodes */}
          {items.map((box) => {
            const isSel = selectedSet.has(box.node.id);
            const w = Math.max(box.w * projection.scale, 3.5);
            const h = Math.max(box.h * projection.scale, 2.5);
            return (
              <rect
                key={box.node.id}
                x={toMapX(box.x)}
                y={toMapY(box.y)}
                width={w}
                height={h}
                rx={1.4}
                fill={box.color}
                fillOpacity={isSel ? 0.95 : 0.72}
                stroke={isSel ? '#ffffff' : 'rgba(9,9,11,0.7)'}
                strokeWidth={isSel ? 1.3 : 0.45}
              />
            );
          })}

          {/* Layer 4: Active Viewport Lens */}
          <rect
            x={lensX}
            y={lensY}
            width={lensW}
            height={lensH}
            rx={2.5}
            fill="rgba(56, 189, 248, 0.11)"
            stroke="#38bdf8"
            strokeWidth={1.35}
          />
        </svg>

        {items.length === 0 && frames.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="text-[10px] font-medium text-zinc-500">
              Lousa vazia
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
