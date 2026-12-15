import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  ImagePlus,
  Mail,
  MessageCircle,
  Minus,
  PlaySquare,
  Plus,
  RefreshCw,
  Share2,
  ShoppingCart,
  Table2,
  Target,
  Trash2,
  Video,
  Workflow,
  X,
} from 'lucide-react';
import {
  CanvasNode,
  CardTone,
  ChartKind,
  DiagramTemplate,
  DrawingPoint,
  NodeStatus,
  NodeType,
  NoteTone,
  PortSide,
  ShapeTone,
} from '../types';
import { compressImageFile } from '../lib/firestoreSanitize';
import { CampaignCard } from './CampaignCard';
import { DestinationBand, LeadFormCard, normalizeExternalUrl } from './ConversionFlow';
import { CanvasChart } from './CanvasChart';
import { ChecklistCard } from './ChecklistCard';
import { InstagramCard } from './InstagramCard';
import { SalesFunnelCard } from './SalesFunnelCard';
import { ValueLadderCard } from './ValueLadderCard';

interface CanvasNodeCardProps {
  node: CanvasNode;
  selected: boolean;
  isEditingInline?: boolean;
  connectingFromNodeId: string | null;
  onPointerDownDrag: (e: React.PointerEvent, node: CanvasNode) => void;
  onStartResize?: (e: React.PointerEvent, node: CanvasNode, handle: 'se' | 'e' | 's') => void;
  onSelect: (nodeId: string, additive?: boolean) => void;
  onStartInlineEdit?: (nodeId: string) => void;
  onEndInlineEdit?: () => void;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onStartConnect: (e: React.PointerEvent, nodeId: string, side: PortSide) => void;
  onFinishConnect: (nodeId: string, side: PortSide) => void;
  onToggleChecklist: (nodeId: string, itemId: string) => void;
  onBranchMindmap: (node: CanvasNode, side?: 'left' | 'right') => void;
  onMindmapEnter?: (node: CanvasNode) => void;
  onMindmapTab?: (node: CanvasNode) => void;
  isMindmapRoot?: boolean;
  onQuickSpawnNext: (parentNode: CanvasNode, nextType: NodeType) => void;
  onCreateChartFromTable?: (tableNode: CanvasNode, chartKind: ChartKind, valueColIdx: number) => void;
  onSyncChartFromTable?: (chartNode: CanvasNode) => void;
  diagramTemplates?: DiagramTemplate[];
  onSaveDiagramTemplate?: (tpl: DiagramTemplate) => void;
  onDeleteDiagramTemplate?: (id: string) => void;
  registerNodeRef: (nodeId: string, el: HTMLDivElement | null) => void;
}

const SHAPE_TONES: Record<ShapeTone, { fill: string; stroke: string; text: string }> = {
  blue: { fill: 'rgba(37, 99, 235, 0.16)', stroke: '#3b82f6', text: '#eff6ff' },
  emerald: { fill: 'rgba(16, 185, 129, 0.15)', stroke: '#10b981', text: '#ecfdf5' },
  violet: { fill: 'rgba(139, 92, 246, 0.16)', stroke: '#8b5cf6', text: '#f5f3ff' },
  amber: { fill: 'rgba(245, 158, 11, 0.16)', stroke: '#f59e0b', text: '#fffbeb' },
  cyan: { fill: 'rgba(6, 182, 212, 0.16)', stroke: '#06b6d4', text: '#ecfeff' },
  rose: { fill: 'rgba(244, 63, 94, 0.16)', stroke: '#f43f5e', text: '#fff1f2' },
  slate: { fill: 'rgba(30, 41, 59, 0.72)', stroke: '#64748b', text: '#f1f5f9' },
};

const CHART_KIND_OPTIONS: { id: ChartKind; label: string }[] = [
  { id: 'bar', label: 'Barras' },
  { id: 'horizontal_bar', label: 'Horizontal' },
  { id: 'line', label: 'Linha' },
  { id: 'area', label: 'Área' },
  { id: 'pie', label: 'Pizza' },
  { id: 'donut', label: 'Rosca' },
  { id: 'funnel', label: 'Funil' },
];

export function buildSmoothSvgPath(points: DrawingPoint[]): string {
  if (!points || points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${(points[0].x + 0.5).toFixed(1)} ${(points[0].y + 0.5).toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

const STATUS_META: Record<
  NodeStatus,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  pending: { label: 'Pendente', colorClass: 'text-slate-400', Icon: Circle },
  in_progress: { label: 'Ativo', colorClass: 'text-blue-400', Icon: Clock },
  done: { label: 'Validado', colorClass: 'text-emerald-400', Icon: CheckCircle2 },
  blocked: { label: 'Bloqueado', colorClass: 'text-rose-400', Icon: AlertTriangle },
};

const NOTE_TONE_CLASSES: Record<NoteTone, string> = {
  yellow: 'bg-[#171717] border-amber-500/30 text-amber-50',
  mint: 'bg-[#0D1C16] border-emerald-500/30 text-emerald-50',
  sky: 'bg-[#181818] border-sky-500/30 text-sky-50',
  peach: 'bg-[#171717] border-orange-500/30 text-orange-50',
  slate: 'bg-[#1b1b1b] border-slate-700 text-slate-100',
};

const PORTS: { side: PortSide; posClass: string }[] = [
  { side: 'top', posClass: '-top-2 left-1/2 -translate-x-1/2' },
  { side: 'right', posClass: 'top-1/2 -right-2 -translate-y-1/2' },
  { side: 'bottom', posClass: '-bottom-2 left-1/2 -translate-x-1/2' },
  { side: 'left', posClass: 'top-1/2 -left-2 -translate-y-1/2' },
];

function isMissingLegacyAsset(src?: string): boolean {
  return Boolean(src && src.startsWith('/src/assets/images/'));
}

function AdPreviewThumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed || isMissingLegacyAsset(src)) return null;
  return (
    <div className="mt-2.5 h-28 w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#0d0d0d] select-none">
      <img
        src={src}
        alt={alt}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="pointer-events-none h-full w-full object-cover select-none"
      />
    </div>
  );
}

function LpPreviewThumb({
  src,
  alt,
  url,
  onClear,
}: {
  src?: string;
  alt: string;
  url?: string;
  onClear?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed || isMissingLegacyAsset(src)) return null;
  return (
    <div className="group/lpimg relative mt-2.5 overflow-hidden rounded-lg border border-white/[0.09] bg-[#0d0d0d] select-none">
      <div className="flex items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.03] px-2.5 py-1">
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
        <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
        <span className="ml-1 truncate font-mono text-[9px] text-zinc-500">
          {url || 'preview da página'}
        </span>
      </div>
      <div className="h-36 w-full overflow-hidden bg-[#0b0b0b]">
        <img
          src={src}
          alt={alt}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="pointer-events-none h-full w-full object-cover object-top select-none"
        />
      </div>
      {onClear && (
        <button
          type="button"
          title="Remover imagem da LP"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/70 text-zinc-300 opacity-0 transition-opacity group-hover/lpimg:opacity-100 hover:bg-rose-500/80 hover:text-white"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

interface CardAccentPalette {
  headerBorder: string;
  headerBg: string;
  icon: string;
  label: string;
  accentText: string;
  action: string;
  boxBorder: string;
  boxBg: string;
  checkDone: string;
  frameBorder: string;
  frameBg: string;
}

const CARD_ACCENT_STYLES: Record<CardTone, CardAccentPalette> = {
  blue: {
    headerBorder: 'border-blue-500/20',
    headerBg: 'bg-blue-500/10',
    icon: 'text-blue-400',
    label: 'text-blue-300',
    accentText: 'text-blue-300',
    action: 'text-blue-400 hover:text-blue-300',
    boxBorder: 'border-blue-500/20',
    boxBg: 'bg-blue-950/30',
    checkDone: 'border-blue-500 bg-blue-500 text-white',
    frameBorder: 'border-blue-500/35',
    frameBg: 'bg-blue-950/15',
  },
  emerald: {
    headerBorder: 'border-emerald-500/25',
    headerBg: 'bg-emerald-500/12',
    icon: 'text-emerald-400',
    label: 'text-emerald-300',
    accentText: 'text-emerald-300',
    action: 'text-emerald-400 hover:text-emerald-300',
    boxBorder: 'border-emerald-500/20',
    boxBg: 'bg-emerald-950/35',
    checkDone: 'border-emerald-500 bg-emerald-500 text-zinc-950',
    frameBorder: 'border-emerald-500/35',
    frameBg: 'bg-emerald-950/15',
  },
  violet: {
    headerBorder: 'border-violet-500/20',
    headerBg: 'bg-violet-500/10',
    icon: 'text-violet-400',
    label: 'text-violet-300',
    accentText: 'text-violet-300',
    action: 'text-violet-400 hover:text-violet-300',
    boxBorder: 'border-violet-500/20',
    boxBg: 'bg-violet-950/30',
    checkDone: 'border-violet-500 bg-violet-500 text-white',
    frameBorder: 'border-violet-500/35',
    frameBg: 'bg-violet-950/15',
  },
  amber: {
    headerBorder: 'border-amber-500/20',
    headerBg: 'bg-amber-500/10',
    icon: 'text-amber-400',
    label: 'text-amber-300',
    accentText: 'text-amber-300',
    action: 'text-amber-400 hover:text-amber-300',
    boxBorder: 'border-amber-500/20',
    boxBg: 'bg-amber-950/30',
    checkDone: 'border-amber-500 bg-amber-500 text-zinc-950',
    frameBorder: 'border-amber-500/35',
    frameBg: 'bg-amber-950/15',
  },
  cyan: {
    headerBorder: 'border-cyan-500/20',
    headerBg: 'bg-cyan-500/10',
    icon: 'text-cyan-400',
    label: 'text-cyan-200',
    accentText: 'text-cyan-300',
    action: 'text-cyan-400 hover:text-cyan-300',
    boxBorder: 'border-cyan-500/20',
    boxBg: 'bg-cyan-950/30',
    checkDone: 'border-cyan-500 bg-cyan-500 text-zinc-950',
    frameBorder: 'border-cyan-500/35',
    frameBg: 'bg-cyan-950/15',
  },
  teal: {
    headerBorder: 'border-teal-500/20',
    headerBg: 'bg-teal-500/10',
    icon: 'text-teal-400',
    label: 'text-teal-300',
    accentText: 'text-teal-300',
    action: 'text-teal-400 hover:text-teal-300',
    boxBorder: 'border-teal-500/20',
    boxBg: 'bg-teal-950/30',
    checkDone: 'border-teal-500 bg-teal-500 text-zinc-950',
    frameBorder: 'border-teal-500/35',
    frameBg: 'bg-teal-950/15',
  },
  orange: {
    headerBorder: 'border-orange-500/20',
    headerBg: 'bg-orange-500/10',
    icon: 'text-orange-400',
    label: 'text-orange-300',
    accentText: 'text-orange-300',
    action: 'text-orange-400 hover:text-orange-300',
    boxBorder: 'border-orange-500/20',
    boxBg: 'bg-orange-950/30',
    checkDone: 'border-orange-500 bg-orange-500 text-zinc-950',
    frameBorder: 'border-orange-500/35',
    frameBg: 'bg-orange-950/15',
  },
  rose: {
    headerBorder: 'border-rose-500/20',
    headerBg: 'bg-rose-500/10',
    icon: 'text-rose-400',
    label: 'text-rose-300',
    accentText: 'text-rose-300',
    action: 'text-rose-400 hover:text-rose-300',
    boxBorder: 'border-rose-500/20',
    boxBg: 'bg-rose-950/30',
    checkDone: 'border-rose-500 bg-rose-500 text-white',
    frameBorder: 'border-rose-500/35',
    frameBg: 'bg-rose-950/15',
  },
  slate: {
    headerBorder: 'border-white/[0.08]',
    headerBg: 'bg-white/[0.04]',
    icon: 'text-zinc-300',
    label: 'text-zinc-200',
    accentText: 'text-zinc-200',
    action: 'text-zinc-300 hover:text-white',
    boxBorder: 'border-white/[0.1]',
    boxBg: 'bg-white/[0.04]',
    checkDone: 'border-zinc-200 bg-zinc-200 text-zinc-950',
    frameBorder: 'border-white/[0.09]',
    frameBg: 'bg-[#111111]/75',
  },
};

const DEFAULT_CARD_TONE: Partial<Record<NodeType, CardTone>> = {
  campaign: 'blue',
  adset: 'violet',
  ad: 'amber',
  whatsapp: 'emerald',
  landing_page: 'cyan',
  spreadsheet: 'teal',
  lead_form: 'violet',
  stage: 'slate',
  audience: 'violet',
  kpi: 'blue',
  chart: 'blue',
  table: 'cyan',
  frame: 'slate',
  sales_funnel: 'blue',
  value_ladder: 'amber',
  blog: 'emerald',
  email: 'orange',
  automation: 'violet',
  checkout: 'amber',
  webinar: 'rose',
  social: 'cyan',
  instagram: 'rose',
  community: 'teal',
  checklist: 'emerald',
};

function MetricStrip({
  l1,
  v1,
  l2,
  v2,
  accentClass = 'text-zinc-100',
  selected = false,
  onClearPrimary,
  onClearSecondary,
}: {
  l1?: string;
  v1?: string;
  l2?: string;
  v2?: string;
  accentClass?: string;
  selected?: boolean;
  onClearPrimary?: () => void;
  onClearSecondary?: () => void;
}) {
  const hasPrimary = Boolean((v1 && v1.trim()) || (l1 && l1.trim()));
  const hasSecondary = Boolean((v2 && v2.trim()) || (l2 && l2.trim()));
  if (!hasPrimary && !hasSecondary) return null;

  return (
    <div
      className={`mt-3 grid gap-2 border-t border-white/[0.07] pt-2.5 ${
        hasPrimary && hasSecondary ? 'grid-cols-2' : 'grid-cols-1'
      }`}
    >
      {hasPrimary && (
        <div className="group/metric relative rounded-lg bg-white/[0.03] px-2.5 py-1.5">
          {onClearPrimary && (
            <button
              type="button"
              title="Remover indicador"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onClearPrimary();
              }}
              className={`absolute top-1 right-1 rounded p-0.5 text-zinc-500 transition-opacity hover:bg-rose-500/15 hover:text-rose-400 ${
                selected ? 'opacity-80' : 'opacity-0 group-hover/metric:opacity-100'
              }`}
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <div className="pr-4 text-[10px] font-medium text-zinc-500">{l1 || 'Métrica'}</div>
          <div className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${accentClass}`}>
            {v1 || '—'}
          </div>
        </div>
      )}
      {hasSecondary && (
        <div className="group/metric relative rounded-lg bg-white/[0.03] px-2.5 py-1.5">
          {onClearSecondary && (
            <button
              type="button"
              title="Remover indicador"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onClearSecondary();
              }}
              className={`absolute top-1 right-1 rounded p-0.5 text-zinc-500 transition-opacity hover:bg-rose-500/15 hover:text-rose-400 ${
                selected ? 'opacity-80' : 'opacity-0 group-hover/metric:opacity-100'
              }`}
            >
              <X className="h-3 w-3" />
            </button>
          )}
          <div className="pr-4 text-[10px] font-medium text-zinc-500">{l2 || 'Indicador'}</div>
          <div className="mt-0.5 font-mono text-xs font-semibold text-zinc-100 tabular-nums">
            {v2 || '—'}
          </div>
        </div>
      )}
    </div>
  );
}

export const CanvasNodeCard: React.FC<CanvasNodeCardProps> = ({
  node,
  selected,
  isEditingInline = false,
  connectingFromNodeId,
  onPointerDownDrag,
  onStartResize,
  onSelect,
  onStartInlineEdit,
  onEndInlineEdit,
  onUpdateNode,
  onStartConnect,
  onFinishConnect,
  onToggleChecklist,
  onBranchMindmap,
  onMindmapEnter,
  onMindmapTab,
  isMindmapRoot = false,
  onQuickSpawnNext,
  onCreateChartFromTable,
  onSyncChartFromTable,
  diagramTemplates = [],
  onSaveDiagramTemplate,
  onDeleteDiagramTemplate,
  registerNodeRef,
}) => {
  const isConnectTarget = connectingFromNodeId !== null && connectingFromNodeId !== node.id;
  const inlineInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [chartPickerOpen, setChartPickerOpen] = useState(false);
  const [selectedMetricCol, setSelectedMetricCol] = useState(1);

  const handleQuickLpImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 720, 115000);
      if (compressed) {
        onUpdateNode(node.id, { imageUrl: compressed });
      }
    } catch {
      // Ignore unreadable image files
    }
    e.target.value = '';
  };

  useEffect(() => {
    if (isEditingInline && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [isEditingInline]);

  useEffect(() => {
    if (!selected) {
      setChartPickerOpen(false);
    }
  }, [selected]);

  const resolvedCardTone: CardTone =
    node.accentColor ?? DEFAULT_CARD_TONE[node.type] ?? 'slate';
  const cardAccent = CARD_ACCENT_STYLES[resolvedCardTone];

  // SPECIAL RENDER 1: FRAME
  if (node.type === 'frame') {
    const hasCustomFrameColor = Boolean(node.accentColor && node.accentColor !== 'slate');
    return (
      <div
        ref={(el) => registerNodeRef(node.id, el)}
        style={{
          transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
          width: node.width,
          height: node.height ?? 560,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.shiftKey);
          onPointerDownDrag(e, node);
        }}
        className={`group absolute top-0 left-0 select-none rounded-2xl border transition-colors ${
          hasCustomFrameColor ? cardAccent.frameBg : 'bg-[#111111]/75'
        } ${
          selected
            ? 'border-zinc-200/70 ring-1 ring-white/20'
            : hasCustomFrameColor
              ? cardAccent.frameBorder
              : 'border-white/[0.07] hover:border-white/[0.14]'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-4 py-3 cursor-grab active:cursor-grabbing ${
            hasCustomFrameColor ? cardAccent.headerBorder : 'border-white/[0.06]'
          }`}
        >
          <div className="min-w-0">
            <h3
              className={`truncate font-display text-xs font-semibold tracking-wide ${
                hasCustomFrameColor ? cardAccent.label : 'text-zinc-200'
              }`}
            >
              {node.title}
            </h3>
            {node.subtitle && (
              <p className="mt-0.5 truncate text-[11px] text-zinc-500">{node.subtitle}</p>
            )}
          </div>
        </div>
        {onStartResize && (
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(node.id, false);
              onStartResize(e, node, 'se');
            }}
            title="Arraste para redimensionar quadro"
            className={`absolute -right-1.5 -bottom-1.5 z-30 flex h-4 w-4 cursor-nwse-resize items-center justify-center rounded-md border border-white/25 bg-[#1a1a1a] shadow-lg transition-opacity ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-[1px] bg-zinc-300" />
          </div>
        )}
      </div>
    );
  }

  // SPECIAL RENDER 2: FREEHAND DRAWING
  if (node.type === 'drawing') {
    const pts = node.drawingPoints ?? [];
    const pathD = buildSmoothSvgPath(pts);
    const w = Math.max(node.width, 20);
    const h = Math.max(node.height ?? 20, 20);
    return (
      <div
        ref={(el) => registerNodeRef(node.id, el)}
        style={{
          transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
          width: w,
          height: h,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.shiftKey);
          onPointerDownDrag(e, node);
        }}
        className={`absolute top-0 left-0 select-none rounded-lg transition-colors ${
          selected
            ? 'z-20 border border-blue-500/80 bg-blue-500/[0.04]'
            : 'z-10 border border-transparent hover:border-white/15'
        }`}
      >
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          className="overflow-visible"
        >
          <path
            d={pathD}
            fill="none"
            stroke="transparent"
            strokeWidth={Math.max((node.strokeWidth ?? 3) + 12, 16)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={pathD}
            fill="none"
            stroke={node.strokeColor ?? '#60a5fa'}
            strokeWidth={node.strokeWidth ?? 3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  // SPECIAL RENDER 3: FREE TEXT BLOCK
  if (node.type === 'text') {
    const sizeClass =
      node.textSize === 'xl'
        ? 'text-3xl font-bold leading-tight'
        : node.textSize === 'lg'
          ? 'text-xl font-semibold leading-snug'
          : node.textSize === 'sm'
            ? 'text-xs leading-relaxed'
            : 'text-base font-medium leading-snug';
    const alignClass =
      node.textAlign === 'center'
        ? 'text-center'
        : node.textAlign === 'right'
          ? 'text-right'
          : 'text-left';

    return (
      <div
        ref={(el) => registerNodeRef(node.id, el)}
        style={{
          transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
          width: node.width,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.shiftKey);
          if (!isEditingInline) {
            onPointerDownDrag(e, node);
          }
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartInlineEdit?.(node.id);
        }}
        className={`group absolute top-0 left-0 rounded-lg px-2.5 py-2 transition-colors ${
          selected
            ? 'z-20 border border-blue-500/80 bg-[#141414]/55 ring-2 ring-blue-500/20'
            : 'z-10 border border-transparent hover:border-white/15'
        }`}
      >
        {isEditingInline ? (
          <textarea
            ref={(el) => {
              inlineInputRef.current = el;
            }}
            rows={Math.max(1, (node.title || '').split('\n').length)}
            value={node.title}
            placeholder="Digite seu texto..."
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
            onBlur={() => onEndInlineEdit?.()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                onEndInlineEdit?.();
              }
            }}
            style={{ color: node.textColor || '#f8fafc' }}
            className={`w-full resize-none bg-transparent font-display placeholder:text-zinc-600 outline-none ${sizeClass} ${alignClass}`}
          />
        ) : (
          <div
            style={{ color: node.title ? node.textColor || '#f8fafc' : undefined }}
            className={`whitespace-pre-wrap break-words font-display select-none ${sizeClass} ${alignClass} ${
              node.title ? '' : 'text-zinc-600'
            }`}
          >
            {node.title || 'Texto'}
          </div>
        )}
      </div>
    );
  }

  // SPECIAL RENDER 4: FREEFORM FLOWCHART SHAPE
  if (node.type === 'shape') {
    const kind = node.shapeKind ?? 'rounded';
    const palette = SHAPE_TONES[node.shapeTone ?? 'blue'];
    const w = node.width;
    const h = node.height ?? (kind === 'circle' ? w : kind === 'diamond' ? 136 : 92);

    return (
      <div
        ref={(el) => registerNodeRef(node.id, el)}
        style={{
          transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
          width: w,
          height: h,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.shiftKey);
          if (!isEditingInline) {
            onPointerDownDrag(e, node);
          }
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartInlineEdit?.(node.id);
        }}
        onPointerUp={(e) => {
          if (isConnectTarget) {
            e.stopPropagation();
            onFinishConnect(node.id, 'left');
          }
        }}
        className={`group absolute top-0 left-0 select-none ${
          selected ? 'z-20' : 'z-10'
        }`}
      >
        {/* Connection Ports */}
        {PORTS.map(({ side, posClass }) => (
          <button
            key={side}
            type="button"
            aria-label={`Conectar porta ${side}`}
            onPointerDown={(e) => {
              e.stopPropagation();
              onStartConnect(e, node.id, side);
            }}
            onPointerUp={(e) => {
              if (isConnectTarget) {
                e.stopPropagation();
                onFinishConnect(node.id, side);
              }
            }}
            className={`absolute ${posClass} z-30 flex h-4 w-4 items-center justify-center rounded-full border-2 border-blue-400 bg-[#0a0a0a] transition-opacity ${
              selected || isConnectTarget
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100'
            } hover:scale-115 cursor-crosshair`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
          </button>
        ))}

        {/* Crisp SVG Geometry */}
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          {kind === 'rect' && (
            <rect
              x={2}
              y={2}
              width={w - 4}
              height={h - 4}
              rx={4}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
            />
          )}
          {kind === 'rounded' && (
            <rect
              x={2}
              y={2}
              width={w - 4}
              height={h - 4}
              rx={16}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
            />
          )}
          {kind === 'pill' && (
            <rect
              x={2}
              y={2}
              width={w - 4}
              height={h - 4}
              rx={Math.min(w, h) / 2}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
            />
          )}
          {kind === 'circle' && (
            <ellipse
              cx={w / 2}
              cy={h / 2}
              rx={w / 2 - 2}
              ry={h / 2 - 2}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
            />
          )}
          {kind === 'diamond' && (
            <polygon
              points={`${w / 2},2 ${w - 2},${h / 2} ${w / 2},${h - 2} 2,${h / 2}`}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
              strokeLinejoin="round"
            />
          )}
          {kind === 'parallelogram' && (
            <polygon
              points={`24,2 ${w - 2},2 ${w - 24},${h - 2} 2,${h - 2}`}
              fill={palette.fill}
              stroke={selected ? '#60a5fa' : palette.stroke}
              strokeWidth={selected ? 2.2 : 1.6}
              strokeLinejoin="round"
            />
          )}
        </svg>

        {/* Centered Label / Inline Editor */}
        <div
          className={`relative z-10 flex h-full w-full items-center justify-center text-center ${
            kind === 'diamond' ? 'px-9 py-5' : kind === 'parallelogram' ? 'px-7 py-3' : 'px-4 py-3'
          }`}
        >
          {isEditingInline ? (
            <textarea
              ref={(el) => {
                inlineInputRef.current = el;
              }}
              rows={2}
              value={node.title}
              placeholder="Escreva..."
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
              onBlur={() => onEndInlineEdit?.()}
              onKeyDown={(e) => {
                if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                  e.preventDefault();
                  e.stopPropagation();
                  onEndInlineEdit?.();
                }
              }}
              style={{ color: palette.text }}
              className="w-full resize-none bg-transparent text-center font-display text-xs font-semibold placeholder:opacity-45 outline-none"
            />
          ) : (
            <span
              style={{ color: palette.text }}
              className={`line-clamp-3 font-display text-xs font-semibold leading-snug ${
                node.title ? '' : 'opacity-35'
              }`}
            >
              {node.title || 'Texto'}
            </span>
          )}
        </div>

        {/* Quick flowchart next shape spawn on selected */}
        {selected && (
          <button
            type="button"
            title="Adicionar próxima etapa do fluxograma"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onQuickSpawnNext(node, 'shape');
            }}
            className="absolute top-1/2 -right-8 z-30 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-blue-500/40 bg-[#141414] text-blue-300 shadow-lg hover:bg-blue-600 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  // SPECIAL RENDER 5: MIRO-STYLE MINIMALIST MINDMAP NODE
  if (node.type === 'mindmap') {
    const accentColor = node.mindmapColor || '#3b82f6';
    const isBox = node.mindmapVariant ? node.mindmapVariant === 'box' : isMindmapRoot;
    const defaultSize = isBox ? 'lg' : 'md';
    const effectiveSize = node.textSize ?? defaultSize;
    const sizeClass =
      effectiveSize === 'xl'
        ? 'text-2xl leading-snug'
        : effectiveSize === 'lg'
          ? 'text-[17px] leading-snug'
          : effectiveSize === 'sm'
            ? 'text-xs leading-relaxed'
            : 'text-[14px] leading-snug';
    const weightClass = (node.mindmapBold ?? isBox) ? 'font-semibold' : 'font-normal';
    const italicClass = node.mindmapItalic ? 'italic' : '';
    const textColor = node.textColor || (isBox ? '#f8fafc' : '#e2e8f0');

    return (
      <div
        ref={(el) => registerNodeRef(node.id, el)}
        style={{
          transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
          minWidth: isBox ? 136 : 44,
          maxWidth: Math.max(node.width || 300, 260),
          borderColor: isBox ? accentColor : selected ? accentColor : 'transparent',
          boxShadow: selected
            ? `0 0 0 2px ${accentColor}38`
            : isBox
              ? '0 8px 24px -12px rgba(0,0,0,0.6)'
              : undefined,
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.shiftKey);
          if (!isEditingInline) {
            onPointerDownDrag(e, node);
          }
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onStartInlineEdit?.(node.id);
        }}
        onPointerUp={(e) => {
          if (isConnectTarget) {
            e.stopPropagation();
            onFinishConnect(node.id, 'left');
          }
        }}
        className={`group absolute top-0 left-0 select-none transition-colors ${
          selected ? 'z-20' : 'z-10'
        } ${
          isBox
            ? 'rounded-lg border-[1.75px] bg-[#141414]/95 px-5 py-2.5'
            : 'rounded-md border px-2 py-0.5 hover:bg-white/[0.04]'
        }`}
      >
        {/* Subtle Miro-style Branch Dots (Left on Root, Right on All) */}
        {isMindmapRoot && (
          <button
            type="button"
            title="Adicionar ramo à esquerda"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onBranchMindmap(node, 'left');
            }}
            style={{ backgroundColor: accentColor }}
            className={`absolute top-1/2 -left-5 z-30 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-full text-white shadow transition-all hover:scale-125 ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <Plus className="h-2.5 w-2.5 stroke-[3]" />
          </button>
        )}

        <button
          type="button"
          title="Adicionar sub-ramo (Tab)"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onBranchMindmap(node, 'right');
          }}
          style={{ backgroundColor: accentColor }}
          className={`absolute top-1/2 ${
            isBox ? '-right-5' : '-right-4'
          } z-30 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-full text-white shadow transition-all hover:scale-125 ${
            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <Plus className="h-2.5 w-2.5 stroke-[3]" />
        </button>

        {/* Inline Editor or Pure Crisp Text */}
        {isEditingInline ? (
          <textarea
            ref={(el) => {
              inlineInputRef.current = el;
            }}
            rows={Math.max(1, (node.title || '').split('\n').length)}
            value={node.title}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
            onBlur={() => onEndInlineEdit?.()}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                e.stopPropagation();
                onMindmapTab?.(node);
              } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                e.stopPropagation();
                onMindmapEnter?.(node);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onEndInlineEdit?.();
              }
            }}
            style={{
              color: textColor,
              minWidth: Math.max(96, Math.min(280, (node.title?.length || 10) * 8.5 + 16)),
            }}
            className={`w-full resize-none bg-transparent font-display outline-none ${sizeClass} ${weightClass} ${italicClass}`}
          />
        ) : (
          <div
            style={{ color: textColor }}
            className={`whitespace-pre-wrap break-words font-display ${sizeClass} ${weightClass} ${italicClass}`}
          >
            {node.title || 'Novo tópico'}
          </div>
        )}
      </div>
    );
  }

  const baseCardStyle =
    node.type === 'note'
      ? NOTE_TONE_CLASSES[node.tone ?? 'yellow']
      : 'bg-[#161616] border-white/[0.09] text-slate-100';

  const statusInfo = node.status ? STATUS_META[node.status] : null;
  const checklist = node.checklist ?? [];
  const completedCount = checklist.filter((c) => c.done).length;

  return (
    <div
      ref={(el) => registerNodeRef(node.id, el)}
      style={{
        transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
        width: node.width,
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect(node.id, e.shiftKey);
        if (!isEditingInline) {
          onPointerDownDrag(e, node);
        }
      }}
      onPointerUp={(e) => {
        if (isConnectTarget) {
          e.stopPropagation();
          onFinishConnect(node.id, 'left');
        }
      }}
      className={`group absolute top-0 left-0 select-none rounded-xl border transition-all duration-150 ${baseCardStyle} ${
        selected
          ? 'z-20 border-blue-500 ring-2 ring-blue-500/35 shadow-[0_12px_36px_-10px_rgba(37,99,235,0.4)]'
          : isConnectTarget
            ? 'z-10 border-blue-400/80 ring-2 ring-blue-500/25'
            : 'z-10 hover:border-white/[0.18] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Connection Ports */}
      {PORTS.map(({ side, posClass }) => (
        <button
          key={side}
          type="button"
          aria-label={`Conectar porta ${side}`}
          onPointerDown={(e) => {
            e.stopPropagation();
            onStartConnect(e, node.id, side);
          }}
          onPointerUp={(e) => {
            if (isConnectTarget) {
              e.stopPropagation();
              onFinishConnect(node.id, side);
            }
          }}
          className={`absolute ${posClass} z-30 flex h-4 w-4 items-center justify-center rounded-full border-2 border-blue-400 bg-[#0a0a0a] transition-opacity ${
            selected || isConnectTarget
              ? 'opacity-100'
              : 'opacity-0 group-hover:opacity-100'
          } hover:scale-115 cursor-crosshair`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
        </button>
      ))}

      {/* Direct Drag Resize Handles for Sales Funnel & Value Ladder */}
      {onStartResize && (node.type === 'sales_funnel' || node.type === 'value_ladder') && (
        <>
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(node.id, false);
              onStartResize(e, node, 'e');
            }}
            title="Arraste para alterar largura"
            className={`absolute top-8 -right-1.5 bottom-8 z-30 w-2.5 cursor-ew-resize rounded-full transition-opacity ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span className="mx-auto mt-1/2 block h-8 w-1 translate-y-4 rounded-full bg-zinc-400/70 hover:bg-white" />
          </div>
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(node.id, false);
              onStartResize(e, node, 's');
            }}
            title="Arraste para alterar altura"
            className={`absolute right-8 -bottom-1.5 left-8 z-30 flex h-2.5 cursor-ns-resize items-center justify-center rounded-full transition-opacity ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <span className="h-1 w-10 rounded-full bg-zinc-400/70 hover:bg-white" />
          </div>
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelect(node.id, false);
              onStartResize(e, node, 'se');
            }}
            title="Arraste para redimensionar bloco"
            className={`absolute -right-2 -bottom-2 z-30 flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-md border border-white/25 bg-[#1a1a1a] shadow-lg transition-all hover:scale-110 hover:border-white/60 ${
              selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 text-zinc-300">
              <path
                d="M2 8L8 2M5.5 8L8 5.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </>
      )}

      {/* 1. CAMPAIGN NODE */}
      {node.type === 'campaign' && (
        <CampaignCard
          node={node}
          selected={selected}
          onUpdateNode={onUpdateNode}
          onQuickSpawnNext={onQuickSpawnNext}
        />
      )}

      {/* 2. AD SET NODE */}
      {node.type === 'adset' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Target className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                Conjunto de Anúncios
              </span>
            </div>
            {node.budget && (
              <span className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${cardAccent.accentText}`}>
                {node.budget}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.targeting && (
              <div className="mt-2 text-xs leading-relaxed text-zinc-300">
                <span className="text-zinc-500">Público: </span>
                {node.targeting}
              </div>
            )}
            {node.placement && (
              <div className="mt-1 text-[11px] text-zinc-400">
                <span className="text-zinc-500">Posicionamento: </span>
                {node.placement}
              </div>
            )}
            <DestinationBand destination={node.conversionDestination} />
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              {node.conversionDestination === 'lead_form' && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickSpawnNext(node, 'lead_form');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-indigo-200"
                >
                  + Formulário
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'ad');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + Anúncio
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. AD / CREATIVE NODE */}
      {node.type === 'ad' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <PlaySquare className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.adFormat ? `Anúncio · ${node.adFormat}` : 'Anúncio'}
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            <AdPreviewThumb src={node.imageUrl} alt={node.title} />
            {node.hookText && (
              <p className="mt-2.5 rounded-lg bg-white/[0.04] px-2.5 py-2 text-xs leading-relaxed text-zinc-300">
                {node.hookText}
              </p>
            )}
            <DestinationBand destination={node.conversionDestination} />
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'lead_form');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-indigo-200"
              >
                + Formulário
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'instagram');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-pink-400 hover:text-pink-300"
              >
                + Instagram
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'whatsapp');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
              >
                + WhatsApp
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'landing_page');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
              >
                + LP
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. WHATSAPP FUNNEL NODE */}
      {node.type === 'whatsapp' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <MessageCircle className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                Funil de WhatsApp
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.entryMessage && (
              <div
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed text-zinc-100 ${cardAccent.boxBorder} ${cardAccent.boxBg}`}
              >
                <div className={`mb-0.5 text-[10px] font-medium ${cardAccent.icon}`}>
                  Mensagem de entrada
                </div>
                {node.entryMessage}
              </div>
            )}
            {node.routingMode && (
              <div className="mt-2 text-xs text-zinc-400">
                <span className="text-zinc-500">Fluxo: </span>
                {node.routingMode}
              </div>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            {checklist.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                <ul className="space-y-1.5">
                  {checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleChecklist(node.id, item.id);
                        }}
                        className="flex w-full items-start gap-2 text-left text-xs"
                      >
                        <span
                          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                            item.done
                              ? cardAccent.checkDone
                              : 'border-zinc-600 bg-transparent'
                          }`}
                        >
                          {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span
                          className={
                            item.done ? 'text-zinc-500 line-through' : 'text-zinc-300'
                          }
                        >
                          {item.text}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-3 flex items-center justify-end border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'spreadsheet');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + Planilha / CRM
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. LANDING PAGE NODE */}
      {node.type === 'landing_page' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Globe className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate font-mono text-[11px] ${cardAccent.label}`}>
                {node.url || 'Landing Page'}
              </span>
            </div>
            <div
              className="flex shrink-0 items-center gap-1.5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <label
                title={
                  node.imageUrl
                    ? 'Trocar imagem da Landing Page (ou selecione o bloco e use Ctrl+V)'
                    : 'Adicionar imagem da Landing Page (ou selecione o bloco e use Ctrl+V)'
                }
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleQuickLpImageUpload}
                  className="hidden"
                />
              </label>
              {statusInfo && (
                <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                  <statusInfo.Icon className="h-3 w-3" />
                  {statusInfo.label}
                </span>
              )}
            </div>
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">{node.subtitle}</p>
            )}
            <LpPreviewThumb
              src={node.imageUrl}
              alt={node.title}
              url={node.url}
              onClear={() => onUpdateNode(node.id, { imageUrl: '' })}
            />
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            {checklist.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                <ul className="space-y-1.5">
                  {checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleChecklist(node.id, item.id);
                        }}
                        className="flex w-full items-start gap-2 text-left text-xs"
                      >
                        <span
                          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                            item.done
                              ? cardAccent.checkDone
                              : 'border-zinc-600 bg-transparent'
                          }`}
                        >
                          {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span
                          className={
                            item.done ? 'text-zinc-500 line-through' : 'text-zinc-300'
                          }
                        >
                          {item.text}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'spreadsheet');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
              >
                + Planilha
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'whatsapp');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + WhatsApp
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FORMULÁRIO NATIVO (Lead Ads) */}
      {node.type === 'lead_form' && (
        <LeadFormCard node={node} selected={selected} onQuickSpawnNext={onQuickSpawnNext} />
      )}

      {/* 6. SPREADSHEET / CRM LEADS NODE */}
      {node.type === 'spreadsheet' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <FileSpreadsheet className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                Planilha / Base de Leads
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.integrationTool && (
              <div className={`mt-1 text-[11px] font-medium ${cardAccent.accentText}`}>
                {node.integrationTool}
              </div>
            )}
            {node.subtitle && (
              <p className="mt-0.5 text-[11px] text-zinc-400">{node.subtitle}</p>
            )}
            {normalizeExternalUrl(node.url) && (
              <a
                href={normalizeExternalUrl(node.url) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                title={node.url}
                className="mt-2 flex min-w-0 items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1.5 text-[11px] text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white"
              >
                <ExternalLink className="h-3 w-3 shrink-0 text-zinc-500" />
                <span className="truncate">{node.url}</span>
                <span className="ml-auto shrink-0 text-[10px] text-zinc-500">abrir planilha</span>
              </a>
            )}

            {/* Visual mini-spreadsheet header */}
            {node.sheetColumns && node.sheetColumns.length > 0 && (
              <div className="mt-3 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0d0d0d]">
                <div className="grid grid-cols-3 divide-x divide-white/[0.06] border-b border-white/[0.06] bg-white/[0.04] text-[10px] font-mono text-zinc-400">
                  {node.sheetColumns.slice(0, 3).map((col, idx) => (
                    <div key={idx} className="truncate px-2 py-1">
                      {col}
                    </div>
                  ))}
                </div>
                {node.sheetColumns.length > 3 && (
                  <div className="grid grid-cols-3 divide-x divide-white/[0.06] text-[10px] font-mono text-zinc-500">
                    {node.sheetColumns.slice(3, 6).map((col, idx) => (
                      <div key={idx} className="truncate px-2 py-1">
                        {col}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
          </div>
        </div>
      )}

      {/* 7. STAGE NODE */}
      {node.type === 'stage' && (
        <div className="overflow-hidden rounded-xl">
          {node.accentColor && node.accentColor !== 'slate' && (
            <div className={`h-1 w-full ${cardAccent.headerBg}`} />
          )}
          <div className="p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className={`truncate font-medium ${
                  node.accentColor && node.accentColor !== 'slate'
                    ? cardAccent.label
                    : 'text-zinc-400'
                }`}
              >
                {[node.phase, node.channel].filter(Boolean).join(' · ') || 'Etapa'}
              </span>
              {statusInfo && (
                <span className={`flex shrink-0 items-center gap-1 font-medium ${statusInfo.colorClass}`}>
                  <statusInfo.Icon className="h-3.5 w-3.5" />
                  {statusInfo.label}
                </span>
              )}
            </div>
            <h4 className="mt-1.5 font-display text-[15px] font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.description && (
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            {(node.budget || node.owner) && (
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-xs text-zinc-400">
                <span className="truncate">{node.owner || ''}</span>
                {node.budget && (
                  <span className="shrink-0 font-mono font-medium text-zinc-200 tabular-nums">
                    {node.budget}
                  </span>
                )}
              </div>
            )}
            {checklist.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-zinc-400">
                  <span>Checklist</span>
                  <span className="font-mono tabular-nums text-zinc-300">
                    {completedCount}/{checklist.length}
                  </span>
                </div>
                <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-blue-500 transition-all duration-150"
                    style={{ width: `${Math.round((completedCount / checklist.length) * 100)}%` }}
                  />
                </div>
                <ul className="space-y-1.5">
                  {checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleChecklist(node.id, item.id);
                        }}
                        className="flex w-full items-start gap-2 text-left text-xs"
                      >
                        <span
                          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                            item.done
                              ? cardAccent.checkDone
                              : 'border-zinc-600 bg-transparent'
                          }`}
                        >
                          {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span className={item.done ? 'text-zinc-500 line-through' : 'text-zinc-300'}>
                          {item.text}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. AUDIENCE NODE */}
      {node.type === 'audience' && (
        <div className="overflow-hidden rounded-xl">
          <div className={`border-b px-4 py-2 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}>
            <div className={`text-[11px] font-semibold ${cardAccent.label}`}>Público & ICP</div>
          </div>
          <div className="p-4">
            <h4 className="font-display text-[15px] font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.subtitle && <p className="mt-0.5 text-xs text-zinc-400">{node.subtitle}</p>}
            {node.audienceSegments && node.audienceSegments.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                <div className="text-[11px] font-semibold text-zinc-400">Segmentos</div>
                <ul className="mt-1.5 space-y-1 text-xs text-zinc-300">
                  {node.audienceSegments.map((seg, i) => (
                    <li key={i}>— {seg}</li>
                  ))}
                </ul>
              </div>
            )}
            {node.pains && node.pains.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-2.5">
                <div className="text-[11px] font-semibold text-zinc-400">Dores principais</div>
                <ul className="mt-1.5 space-y-1 text-xs text-zinc-300">
                  {node.pains.map((pain, i) => (
                    <li key={i}>— {pain}</li>
                  ))}
                </ul>
              </div>
            )}
            {node.channels && node.channels.length > 0 && (
              <div className="mt-3 border-t border-white/[0.06] pt-2.5 text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">Canais: </span>
                {node.channels.join(' · ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. KPI NODE */}
      {node.type === 'kpi' && (
        <div className="overflow-hidden rounded-xl">
          <div className={`border-b px-4 py-2 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}>
            <div className={`text-[11px] font-semibold ${cardAccent.label}`}>Tabela de KPIs</div>
          </div>
          <div className="p-4">
            <h4 className="font-display text-[15px] font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.subtitle && <p className="mt-0.5 text-xs text-zinc-400">{node.subtitle}</p>}
            {(node.kpis ?? []).length === 0 ? (
              <div className="mt-3 rounded-lg border border-dashed border-white/[0.08] px-3 py-3 text-center text-[11px] text-zinc-500">
                Sem indicadores · Abra Propriedades para adicionar
              </div>
            ) : (
              <div className="mt-3 overflow-hidden border-t border-white/[0.06] pt-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-[11px] text-zinc-500">
                      <th className="py-1.5 font-medium">Métrica</th>
                      <th className="py-1.5 text-right font-medium">Meta</th>
                      <th className="py-1.5 text-right font-medium">Atual</th>
                      <th className="w-5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {(node.kpis ?? []).map((row) => (
                      <tr key={row.id} className="group/kpi">
                        <td className="py-2 pr-2 font-medium text-zinc-300">{row.metric || '—'}</td>
                        <td className="py-2 text-right font-mono text-zinc-500 tabular-nums">
                          {row.target || '—'}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono font-semibold tabular-nums">
                          <span
                            className={`inline-flex items-center justify-end gap-0.5 ${
                              row.trend === 'up'
                                ? 'text-emerald-400'
                                : row.trend === 'down'
                                  ? 'text-rose-400'
                                  : 'text-zinc-200'
                            }`}
                          >
                            {row.current || '—'}
                            {row.trend === 'up' && <ArrowUpRight className="h-3 w-3" />}
                            {row.trend === 'down' && <ArrowDownRight className="h-3 w-3" />}
                            {row.trend === 'neutral' && <Minus className="h-3 w-3 text-zinc-500" />}
                          </span>
                        </td>
                        <td className="py-2 pl-1 text-right">
                          <button
                            type="button"
                            title="Excluir indicador"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateNode(node.id, {
                                kpis: (node.kpis ?? []).filter((k) => k.id !== row.id),
                              });
                            }}
                            className={`rounded p-0.5 text-zinc-500 transition-opacity hover:bg-rose-500/15 hover:text-rose-400 ${
                              selected ? 'opacity-75' : 'opacity-0 group-hover/kpi:opacity-100'
                            }`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 10. CHART NODE (7 Chart Types + Table Sync) */}
      {node.type === 'chart' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-4 py-2 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <span className={`text-[11px] font-semibold ${cardAccent.label}`}>
              {CHART_KIND_OPTIONS.find((c) => c.id === (node.chartKind ?? 'bar'))?.label ??
                'Gráfico'}
            </span>
            <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
              {node.sourceTableId && onSyncChartFromTable && (
                <button
                  type="button"
                  title="Atualizar dados a partir da tabela vinculada"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSyncChartFromTable(node);
                  }}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 hover:bg-emerald-500/15"
                >
                  <RefreshCw className="h-2.5 w-2.5" />
                  Sincronizar
                </button>
              )}
              <select
                aria-label="Tipo de gráfico"
                value={node.chartKind ?? 'bar'}
                onChange={(e) =>
                  onUpdateNode(node.id, { chartKind: e.target.value as ChartKind })
                }
                className="rounded border border-white/10 bg-[#0d0d0d] px-1.5 py-0.5 text-[10px] text-zinc-300 focus:border-zinc-400 focus:outline-none"
              >
                {CHART_KIND_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="p-4">
            <h4 className="font-display text-[15px] font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.subtitle && <p className="mt-0.5 text-xs text-zinc-400">{node.subtitle}</p>}
            <div className="mt-3" onPointerDown={(e) => e.stopPropagation()}>
              <CanvasChart
                kind={node.chartKind ?? 'bar'}
                data={node.chartData ?? []}
                unit={node.chartUnit}
              />
            </div>
          </div>
        </div>
      )}

      {/* 12. STICKY NOTE */}
      {node.type === 'note' && (
        <div
          className="p-4"
          onDoubleClick={(e) => {
            e.stopPropagation();
            onStartInlineEdit?.(node.id);
          }}
        >
          <div className="text-[11px] font-medium opacity-70">Nota</div>
          {isEditingInline ? (
            <textarea
              ref={(el) => {
                inlineInputRef.current = el;
              }}
              rows={3}
              value={node.description ?? ''}
              placeholder="Escreva sua anotação..."
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
              onBlur={() => onEndInlineEdit?.()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  onEndInlineEdit?.();
                }
              }}
              className="mt-1 w-full resize-none rounded bg-black/20 p-1.5 text-xs leading-relaxed placeholder:opacity-50 outline-none"
            />
          ) : (
            <>
              <h4 className="mt-1 font-display text-sm font-semibold">{node.title}</h4>
              {node.description ? (
                <p className="mt-1.5 text-xs leading-relaxed opacity-85 whitespace-pre-wrap">
                  {node.description}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] opacity-45">
                  Clique duas vezes para escrever...
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* 13. EDITABLE TABLE NODE (+ Generate Chart from Table) */}
      {node.type === 'table' && (() => {
        const headers = node.tableHeaders ?? ['Categoria', 'Valor'];
        const rows = node.tableRows ?? [];
        const metricColOptions = headers.slice(1);
        const safeMetricCol = Math.min(
          Math.max(1, selectedMetricCol),
          Math.max(1, headers.length - 1)
        );

        const updateHeader = (colIdx: number, value: string) => {
          const nextHeaders = headers.map((h, i) => (i === colIdx ? value : h));
          onUpdateNode(node.id, { tableHeaders: nextHeaders });
        };

        const updateCell = (rowId: string, colIdx: number, value: string) => {
          const nextRows = rows.map((r) =>
            r.id === rowId
              ? { ...r, cells: r.cells.map((c, i) => (i === colIdx ? value : c)) }
              : r
          );
          onUpdateNode(node.id, { tableRows: nextRows });
        };

        const addRow = () => {
          onUpdateNode(node.id, {
            tableRows: [
              ...rows,
              {
                id: `tr-${Date.now()}`,
                cells: headers.map(() => ''),
              },
            ],
          });
        };

        const deleteRow = (rowId: string) => {
          if (rows.length <= 1) return;
          onUpdateNode(node.id, {
            tableRows: rows.filter((r) => r.id !== rowId),
          });
        };

        const addColumn = () => {
          if (headers.length >= 6) return;
          onUpdateNode(node.id, {
            tableHeaders: [...headers, `Col ${headers.length + 1}`],
            tableRows: rows.map((r) => ({ ...r, cells: [...r.cells, ''] })),
            width: Math.min(640, Math.max(node.width, (headers.length + 1) * 110 + 56)),
          });
        };

        const deleteColumn = (colIdx: number) => {
          if (headers.length <= 2) return;
          onUpdateNode(node.id, {
            tableHeaders: headers.filter((_, i) => i !== colIdx),
            tableRows: rows.map((r) => ({
              ...r,
              cells: r.cells.filter((_, i) => i !== colIdx),
            })),
          });
        };

        return (
          <div className="overflow-hidden rounded-xl">
            <div
              className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <Table2 className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
                <input
                  type="text"
                  value={node.title}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
                  className="min-w-0 flex-1 bg-transparent font-display text-xs font-semibold text-white outline-none focus:text-zinc-200"
                />
              </div>

              {onCreateChartFromTable && (
                <div className="relative shrink-0" onPointerDown={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChartPickerOpen((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-white/[0.1] px-2 py-1 text-[11px] font-medium text-zinc-100 transition-colors hover:bg-zinc-100 hover:text-zinc-950 whitespace-nowrap"
                  >
                    <BarChart3 className="h-3 w-3" />
                    Gerar Gráfico
                  </button>

                  {chartPickerOpen && (
                    <div className="absolute top-full right-0 z-40 mt-1.5 w-52 rounded-xl border border-white/12 bg-[#141414] p-2.5 shadow-2xl">
                      {metricColOptions.length > 1 && (
                        <div className="mb-2">
                          <div className="text-[10px] font-medium text-zinc-400">
                            Coluna de valores
                          </div>
                          <select
                            value={safeMetricCol}
                            onChange={(e) => setSelectedMetricCol(Number(e.target.value))}
                            className="mt-1 w-full rounded-md border border-white/10 bg-[#0d0d0d] px-2 py-1 text-xs text-zinc-200 focus:border-zinc-400 focus:outline-none"
                          >
                            {metricColOptions.map((h, idx) => (
                              <option key={idx} value={idx + 1}>
                                {h || `Coluna ${idx + 2}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="mb-1 text-[10px] font-medium text-zinc-400">
                        Escolha o tipo de gráfico
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {CHART_KIND_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              onCreateChartFromTable(node, opt.id, safeMetricCol);
                              setChartPickerOpen(false);
                            }}
                            className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1.5 text-left text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="overflow-x-auto p-2.5" onPointerDown={(e) => e.stopPropagation()}>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08]">
                    {headers.map((header, colIdx) => (
                      <th key={colIdx} className="group/col px-1.5 py-1 text-left">
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={header}
                            placeholder={`Coluna ${colIdx + 1}`}
                            onChange={(e) => updateHeader(colIdx, e.target.value)}
                            className={`w-full min-w-[60px] rounded bg-transparent px-1 py-0.5 text-[11px] font-semibold text-zinc-300 placeholder:text-zinc-600 outline-none focus:bg-[#0d0d0d] focus:ring-1 focus:ring-zinc-400/50 ${
                              colIdx > 0 ? 'text-right' : 'text-left'
                            }`}
                          />
                          {headers.length > 2 && (
                            <button
                              type="button"
                              title="Remover coluna"
                              onClick={() => deleteColumn(colIdx)}
                              className="opacity-0 transition-opacity group-hover/col:opacity-100 text-zinc-500 hover:text-rose-400"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="w-6" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {rows.map((row) => (
                    <tr key={row.id} className="group/row hover:bg-white/[0.02]">
                      {headers.map((_, colIdx) => (
                        <td key={colIdx} className="px-1.5 py-1">
                          <input
                            type="text"
                            value={row.cells[colIdx] ?? ''}
                            placeholder="—"
                            onChange={(e) => updateCell(row.id, colIdx, e.target.value)}
                            className={`w-full min-w-[60px] rounded bg-transparent px-1 py-0.5 text-xs placeholder:text-zinc-700 outline-none focus:bg-[#0d0d0d] focus:ring-1 focus:ring-zinc-400/50 ${
                              colIdx > 0
                                ? 'text-right font-mono text-zinc-200 tabular-nums'
                                : 'text-left text-zinc-300'
                            }`}
                          />
                        </td>
                      ))}
                      <td className="px-1 py-1 text-center">
                        {rows.length > 1 && (
                          <button
                            type="button"
                            title="Remover linha"
                            onClick={() => deleteRow(row.id)}
                            className="opacity-0 transition-opacity group-hover/row:opacity-100 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-white/[0.06] hover:text-white"
                  >
                    <Plus className="h-3 w-3" />
                    Linha
                  </button>
                  {headers.length < 6 && (
                    <button
                      type="button"
                      onClick={addColumn}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-white/[0.06] hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                      Coluna
                    </button>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                  {rows.length}×{headers.length}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 14. INTERACTIVE SALES FUNNEL DIAGRAM */}
      {node.type === 'sales_funnel' && (
        <SalesFunnelCard
          node={node}
          selected={selected}
          onUpdateNode={onUpdateNode}
          customTemplates={diagramTemplates.filter((t) => t.kind === 'sales_funnel')}
          onSaveTemplate={onSaveDiagramTemplate}
          onDeleteTemplate={onDeleteDiagramTemplate}
        />
      )}

      {/* 15. RUSSELL BRUNSON VALUE LADDER DIAGRAM */}
      {node.type === 'value_ladder' && (
        <ValueLadderCard
          node={node}
          selected={selected}
          onUpdateNode={onUpdateNode}
          customTemplates={diagramTemplates.filter((t) => t.kind === 'value_ladder')}
          onSaveTemplate={onSaveDiagramTemplate}
          onDeleteTemplate={onDeleteDiagramTemplate}
        />
      )}

      {/* 16. BLOG / SEO NODE */}
      {node.type === 'blog' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <BookOpen className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                Blog / SEO
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.keywordFocus && (
              <div className="mt-2 text-xs text-zinc-300">
                <span className="text-zinc-500">Palavra-chave: </span>
                <span className={cardAccent.accentText}>{node.keywordFocus}</span>
              </div>
            )}
            {node.url && (
              <div className="mt-1 truncate font-mono text-[11px] text-zinc-400">
                {node.url}
              </div>
            )}
            {node.ctaText && (
              <div className="mt-1.5 text-xs text-zinc-300">
                <span className="text-zinc-500">CTA: </span>
                {node.ctaText}
              </div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'landing_page');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
              >
                + LP / Isca
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'email');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + E-mail
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 17. EMAIL MARKETING NODE */}
      {node.type === 'email' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Mail className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.integrationTool ? `E-mail · ${node.integrationTool}` : 'E-mail Marketing'}
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.emailSubject && (
              <div
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed text-zinc-100 ${cardAccent.boxBorder} ${cardAccent.boxBg}`}
              >
                <div className={`mb-0.5 text-[10px] font-medium ${cardAccent.icon}`}>
                  Assunto / Sequência
                </div>
                {node.emailSubject}
              </div>
            )}
            {node.triggerCondition && (
              <div className="mt-2 text-xs text-zinc-400">
                <span className="text-zinc-500">Gatilho: </span>
                {node.triggerCondition}
              </div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'automation');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-400 hover:text-violet-300"
              >
                + Automação
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'checkout');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + Checkout
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 18. AUTOMATION / WORKFLOW NODE */}
      {node.type === 'automation' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Workflow className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.integrationTool ? `Automação · ${node.integrationTool}` : 'Automação / Fluxo'}
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.triggerCondition && (
              <div
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed text-zinc-100 ${cardAccent.boxBorder} ${cardAccent.boxBg}`}
              >
                <div className={`mb-0.5 text-[10px] font-medium ${cardAccent.icon}`}>
                  Gatilho / Trigger
                </div>
                {node.triggerCondition}
              </div>
            )}
            {node.routingMode && (
              <div className="mt-2 text-xs text-zinc-300">
                <span className="text-zinc-500">Regra / Condição: </span>
                {node.routingMode}
              </div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'email');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-400 hover:text-orange-300"
              >
                + E-mail
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'whatsapp');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
              >
                + WhatsApp
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 19. CHECKOUT / SALES NODE */}
      {node.type === 'checkout' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <ShoppingCart className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.platform ? `Checkout · ${node.platform}` : 'Checkout / Vendas'}
              </span>
            </div>
            {node.offerPrice && (
              <span className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${cardAccent.accentText}`}>
                {node.offerPrice}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.upsellText && (
              <div
                className={`mt-2.5 rounded-lg border px-3 py-2 text-xs leading-relaxed text-zinc-100 ${cardAccent.boxBorder} ${cardAccent.boxBg}`}
              >
                <div className={`mb-0.5 text-[10px] font-medium ${cardAccent.icon}`}>
                  Order Bump / Upsell
                </div>
                {node.upsellText}
              </div>
            )}
            {node.url && (
              <div className="mt-2 truncate font-mono text-[11px] text-zinc-400">{node.url}</div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'automation');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-400 hover:text-violet-300"
              >
                + Pós-venda
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'community');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + Membros
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 20. WEBINAR / EVENT / VSL NODE */}
      {node.type === 'webinar' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Video className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.eventFormat ? `Webinar · ${node.eventFormat}` : 'Webinar / Evento / VSL'}
              </span>
            </div>
            {statusInfo && (
              <span className={`flex shrink-0 items-center gap-1 text-[11px] font-medium ${statusInfo.colorClass}`}>
                <statusInfo.Icon className="h-3 w-3" />
                {statusInfo.label}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.offerPrice && (
              <div className={`mt-2 font-mono text-xs font-semibold tabular-nums ${cardAccent.accentText}`}>
                Pitch / Oferta: {node.offerPrice}
              </div>
            )}
            {node.url && (
              <div className="mt-1.5 truncate font-mono text-[11px] text-zinc-400">{node.url}</div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'checkout');
                }}
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${cardAccent.action}`}
              >
                + Checkout
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 21. SOCIAL / ORGANIC CONTENT NODE */}
      {node.type === 'social' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Share2 className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.platform ? `Social · ${node.platform}` : 'Conteúdo / Social'}
              </span>
            </div>
            {node.adFormat && (
              <span className="shrink-0 text-[11px] text-zinc-400">{node.adFormat}</span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.ctaText && (
              <div className="mt-2 text-xs text-zinc-300">
                <span className="text-zinc-500">CTA: </span>
                <span className={cardAccent.accentText}>{node.ctaText}</span>
              </div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
            <div className="mt-3 flex items-center justify-end gap-3 border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'landing_page');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
              >
                + LP / Link
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickSpawnNext(node, 'whatsapp');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
              >
                + Direct / Whats
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 22. COMMUNITY / MEMBERS / CONTINUITY NODE */}
      {node.type === 'community' && (
        <div className="overflow-hidden rounded-xl">
          <div
            className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Award className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
              <span className={`truncate text-[11px] font-semibold ${cardAccent.label}`}>
                {node.platform ? `Comunidade · ${node.platform}` : 'Comunidade / Membros'}
              </span>
            </div>
            {node.offerPrice && (
              <span className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${cardAccent.accentText}`}>
                {node.offerPrice}
              </span>
            )}
          </div>
          <div className="p-3.5">
            <h4 className="font-display text-sm font-semibold leading-snug text-white">
              {node.title}
            </h4>
            {node.objective && (
              <div className="mt-1.5 text-xs text-zinc-300">
                <span className="text-zinc-500">Objetivo: </span>
                {node.objective}
              </div>
            )}
            {node.description && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{node.description}</p>
            )}
            <MetricStrip
              l1={node.metricPrimaryLabel}
              v1={node.metricPrimaryValue}
              l2={node.metricSecondaryLabel}
              v2={node.metricSecondaryValue}
              accentClass={cardAccent.accentText}
              selected={selected}
              onClearPrimary={() =>
                onUpdateNode(node.id, { metricPrimaryLabel: '', metricPrimaryValue: '' })
              }
              onClearSecondary={() =>
                onUpdateNode(node.id, { metricSecondaryLabel: '', metricSecondaryValue: '' })
              }
            />
          </div>
        </div>
      )}

      {/* 23. DEDICATED CHECKLIST BLOCK */}
      {node.type === 'checklist' && (
        <ChecklistCard
          node={node}
          selected={selected}
          tone={resolvedCardTone}
          cardAccent={cardAccent}
          onUpdateNode={onUpdateNode}
          onStartResize={onStartResize}
          onSelect={onSelect}
        />
      )}

      {/* 24. INSTAGRAM PROFILE / VISITS BLOCK */}
      {node.type === 'instagram' && (
        <InstagramCard
          node={node}
          selected={selected}
          onUpdateNode={onUpdateNode}
          onToggleChecklist={onToggleChecklist}
          onQuickSpawnNext={onQuickSpawnNext}
        />
      )}
    </div>
  );
};
