import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignHorizontalJustifyStart,
  AlignStartHorizontal,
  AlignStartVertical,
  Award,
  BarChart3,
  Bold,
  BookOpen,
  Circle,
  Copy,
  CornerDownRight,
  Diamond,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Filter,
  Frame,
  GitBranch,
  GitBranchPlus,
  Globe,
  Grid3X3,
  Hand,
  Instagram,
  Italic,
  Keyboard,
  Laptop,
  Layers,
  LayoutGrid,
  ListChecks,
  Mail,
  Map as MapIcon,
  Maximize2,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Mouse,
  MousePointer2,
  Pencil,
  PlaySquare,
  RectangleHorizontal,
  Redo2,
  Shapes,
  Share2,
  ShoppingCart,
  SlidersHorizontal,
  Spline,
  Square,
  StickyNote,
  Table2,
  Target,
  Trash2,
  TrendingUp,
  Type,
  Undo2,
  Users,
  Video,
  Wand2,
  ScanSearch,
  Workflow,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CanvasEdge,
  CanvasNode,
  CardTone,
  ChartDatum,
  ChartKind,
  ClientBoard,
  DiagramTemplate,
  DrawingPoint,
  EdgeTone,
  NodeType,
  NoteTone,
  PortSide,
  ShapeKind,
  ShapeTone,
} from '../types';
import { CanvasNodeCard, buildSmoothSvgPath } from './CanvasNodeCard';
import { NodeInspector } from './NodeInspector';
import { BoardInsightsPanel } from './BoardInsightsPanel';
import { auditBoard } from '../lib/flowAudit';
import { BoardTextFlowModal, TextFlowModalTab } from './BoardTextFlowModal';
import { KeyboardShortcutsPanel } from './KeyboardShortcutsPanel';
import { mergePlan, type Plan } from '../lib/flowEdit';
import { CanvasMinimap } from './CanvasMinimap';
import { BoardExportModal, BoardExportRequest } from './BoardExportModal';
import {
  computeAutoLayout,
  getConnectedFlowComponents,
  getConnectedFlowNodeIds,
} from '../lib/autoLayout';
import { compressImageFile } from '../lib/firestoreSanitize';
import {
  copyBoardAsPng,
  exportBoardAsPdf,
  exportBoardAsPng,
} from '../lib/boardExport';
import { PLAN_DEFINITIONS, PlanId, PlanLimits } from '../config/plans';

interface StrategicCanvasProps {
  board: ClientBoard;
  folderName?: string | null;
  animateFlow: boolean;
  onAddNode: (node: CanvasNode) => void;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateNodesBatch: (patches: Record<string, Partial<CanvasNode>>) => void;
  onDeleteNodesBatch: (nodeIds: string[]) => void;
  onAddNodesAndEdgesBatch: (newNodes: CanvasNode[], newEdges?: CanvasEdge[]) => void;
  onReplaceNodesAndEdgesBatch?: (newNodes: CanvasNode[], newEdges?: CanvasEdge[]) => void;
  onAddEdge: (edge: CanvasEdge) => void;
  onUpdateEdge: (edgeId: string, patch: Partial<CanvasEdge>) => void;
  onUpdateEdgesBatch: (patches: Record<string, Partial<CanvasEdge>>) => void;
  onDeleteEdge: (edgeId: string) => void;
  onViewportChange: (viewport: { x: number; y: number; zoom: number }) => void;
  onNotify?: (msg: string) => void;
  requestAddNodeSignal?: { type: NodeType; nonce: number } | null;
  requestTextFlowSignal?: { tab: TextFlowModalTab; nonce: number } | null;
  requestExportSignal?: number;
  onUndo?: () => boolean;
  onRedo?: () => boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onBreakHistoryCoalesce?: () => void;
  diagramTemplates?: DiagramTemplate[];
  onSaveDiagramTemplate?: (tpl: DiagramTemplate) => void;
  onDeleteDiagramTemplate?: (id: string) => void;
  planId?: PlanId;
  planLimits?: PlanLimits;
  onRequestUpgrade?: (reason: string) => void;
}

interface NodeDimensions {
  width: number;
  height: number;
}

type CanvasTool = 'select' | 'pan' | 'draw' | 'text';
type DockFlyout = 'funnel' | 'shapes' | 'all_tools' | null;
type NavInputMode = 'trackpad' | 'mouse';

const BOARD_MAX_NODES = 120;
const BOARD_WARN_NODES = 96;
const BOARD_CRIT_NODES = 112;
const BOARD_MAX_EDGES = 240;
const BOARD_WARN_EDGES = 192;
const BOARD_CRIT_EDGES = 224;
const BOARD_MAX_DOC_BYTES = 1_048_576;
const BOARD_WARN_DOC_BYTES = 740_000;
const BOARD_CRIT_DOC_BYTES = 900_000;

const EDGE_COLORS: Record<EdgeTone, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  cyan: '#06b6d4',
  slate: '#64748b',
};

const DRAW_COLORS = [
  { label: 'Azul', hex: '#60a5fa' },
  { label: 'Esmeralda', hex: '#34d399' },
  { label: 'Âmbar', hex: '#fbbf24' },
  { label: 'Rosa', hex: '#fb7185' },
  { label: 'Violeta', hex: '#a78bfa' },
  { label: 'Branco', hex: '#f8fafc' },
];

const MINDMAP_COLORS = [
  { label: 'Azul', hex: '#3b82f6' },
  { label: 'Magenta', hex: '#d946ef' },
  { label: 'Verde', hex: '#10b981' },
  { label: 'Âmbar', hex: '#f59e0b' },
  { label: 'Ciano', hex: '#06b6d4' },
  { label: 'Rosa', hex: '#f43f5e' },
  { label: 'Violeta', hex: '#8b5cf6' },
  { label: 'Cinza', hex: '#94a3b8' },
];

const DRAW_WIDTHS = [2, 4, 7];

const SHAPE_OPTIONS: {
  kind: ShapeKind;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { kind: 'rounded', label: 'Etapa', desc: 'Retângulo suave', Icon: RectangleHorizontal },
  { kind: 'rect', label: 'Processo', desc: 'Bloco reto', Icon: Square },
  { kind: 'diamond', label: 'Decisão', desc: 'Condição Sim/Não', Icon: Diamond },
  { kind: 'circle', label: 'Ponto', desc: 'Início ou nó', Icon: Circle },
  { kind: 'pill', label: 'Terminal', desc: 'Início / Fim', Icon: RectangleHorizontal },
  { kind: 'parallelogram', label: 'Dados', desc: 'Entrada / Saída', Icon: Layers },
];

const SHAPE_TONE_SWATCHES: { tone: ShapeTone; swatch: string; label: string }[] = [
  { tone: 'blue', swatch: 'bg-blue-500', label: 'Azul' },
  { tone: 'emerald', swatch: 'bg-emerald-500', label: 'Verde' },
  { tone: 'violet', swatch: 'bg-violet-500', label: 'Violeta' },
  { tone: 'amber', swatch: 'bg-amber-500', label: 'Âmbar' },
  { tone: 'cyan', swatch: 'bg-cyan-500', label: 'Ciano' },
  { tone: 'rose', swatch: 'bg-rose-500', label: 'Rosa' },
  { tone: 'slate', swatch: 'bg-slate-500', label: 'Grafite' },
];

const NOTE_SWATCHES: { tone: NoteTone; swatch: string }[] = [
  { tone: 'yellow', swatch: 'bg-amber-400' },
  { tone: 'mint', swatch: 'bg-emerald-400' },
  { tone: 'sky', swatch: 'bg-sky-400' },
  { tone: 'peach', swatch: 'bg-orange-400' },
  { tone: 'slate', swatch: 'bg-slate-400' },
];

const CARD_TONE_SWATCHES: { tone: CardTone; swatch: string; label: string }[] = [
  { tone: 'blue', swatch: 'bg-blue-500', label: 'Azul' },
  { tone: 'emerald', swatch: 'bg-emerald-500', label: 'Esmeralda' },
  { tone: 'violet', swatch: 'bg-violet-500', label: 'Roxo' },
  { tone: 'amber', swatch: 'bg-amber-500', label: 'Âmbar' },
  { tone: 'cyan', swatch: 'bg-cyan-500', label: 'Ciano' },
  { tone: 'teal', swatch: 'bg-teal-500', label: 'Turquesa' },
  { tone: 'orange', swatch: 'bg-orange-500', label: 'Laranja' },
  { tone: 'rose', swatch: 'bg-rose-500', label: 'Rosa' },
  { tone: 'slate', swatch: 'bg-zinc-500', label: 'Grafite' },
];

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

const COLORABLE_CARD_TYPES = new Set<NodeType>([
  'campaign',
  'adset',
  'ad',
  'whatsapp',
  'landing_page',
  'spreadsheet',
  'lead_form',
  'stage',
  'audience',
  'kpi',
  'chart',
  'table',
  'frame',
  'blog',
  'email',
  'automation',
  'checkout',
  'webinar',
  'social',
  'instagram',
  'community',
  'checklist',
]);

interface PaletteDragState {
  type: NodeType;
  label: string;
  accent?: string;
  Icon: React.ComponentType<{ className?: string }>;
  options?: { shapeKind?: ShapeKind; shapeTone?: ShapeTone };
  startX: number;
  startY: number;
  curX: number;
  curY: number;
  isDragging: boolean;
}

const FUNNEL_PALETTE: {
  group: string;
  items: {
    type: NodeType;
    label: string;
    accent: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[];
}[] = [
  {
    group: 'Diagramas Estratégicos',
    items: [
      { type: 'sales_funnel', label: 'Funil de Vendas', accent: 'text-sky-400', Icon: Filter },
      { type: 'value_ladder', label: 'Escada de Valor', accent: 'text-amber-400', Icon: TrendingUp },
    ],
  },
  {
    group: 'Tráfego Pago',
    items: [
      { type: 'campaign', label: 'Campanha', accent: 'text-blue-400', Icon: Megaphone },
      { type: 'adset', label: 'Conjunto', accent: 'text-violet-400', Icon: Target },
      { type: 'ad', label: 'Anúncio', accent: 'text-amber-400', Icon: PlaySquare },
      { type: 'lead_form', label: 'Formulário Nativo', accent: 'text-indigo-300', Icon: ClipboardList },
    ],
  },
  {
    group: 'Conteúdo & Orgânico',
    items: [
      { type: 'instagram', label: 'Instagram (Perfil)', accent: 'text-pink-400', Icon: Instagram },
      { type: 'blog', label: 'Blog / SEO', accent: 'text-emerald-400', Icon: BookOpen },
      { type: 'social', label: 'Conteúdo / Social', accent: 'text-cyan-400', Icon: Share2 },
      { type: 'webinar', label: 'Webinar / Evento', accent: 'text-rose-400', Icon: Video },
    ],
  },
  {
    group: 'Automação & E-mail',
    items: [
      { type: 'email', label: 'E-mail Marketing', accent: 'text-orange-400', Icon: Mail },
      { type: 'automation', label: 'Automação / Fluxo', accent: 'text-violet-400', Icon: Workflow },
      { type: 'whatsapp', label: 'WhatsApp', accent: 'text-emerald-400', Icon: MessageCircle },
      { type: 'spreadsheet', label: 'Planilha / CRM', accent: 'text-teal-400', Icon: FileSpreadsheet },
    ],
  },
  {
    group: 'Conversão & Retenção',
    items: [
      { type: 'landing_page', label: 'Landing Page', accent: 'text-cyan-400', Icon: Globe },
      { type: 'checkout', label: 'Checkout / Vendas', accent: 'text-amber-400', Icon: ShoppingCart },
      { type: 'community', label: 'Comunidade / Membros', accent: 'text-teal-400', Icon: Award },
      { type: 'stage', label: 'Etapa / Ação', accent: 'text-slate-300', Icon: Layers },
    ],
  },
  {
    group: 'Estratégia & Tarefas',
    items: [
      { type: 'checklist', label: 'Checklist de Tarefas', accent: 'text-emerald-400', Icon: ListChecks },
      { type: 'audience', label: 'Público / ICP', accent: 'text-violet-300', Icon: Users },
      { type: 'kpi', label: 'Tabela KPIs', accent: 'text-blue-300', Icon: Table2 },
    ],
  },
];

function getPortPoint(
  node: CanvasNode,
  side: PortSide,
  dims?: NodeDimensions
): { x: number; y: number } {
  const w = dims?.width ?? node.width;
  const h = dims?.height ?? node.height ?? 140;
  switch (side) {
    case 'top':
      return { x: node.x + w / 2, y: node.y };
    case 'right':
      return { x: node.x + w, y: node.y + h / 2 };
    case 'bottom':
      return { x: node.x + w / 2, y: node.y + h };
    case 'left':
      return { x: node.x, y: node.y + h / 2 };
  }
}

function buildEdgePath(
  p1: { x: number; y: number },
  s1: PortSide,
  p2: { x: number; y: number },
  s2: PortSide,
  style: 'curved' | 'straight' | 'elbow' = 'curved',
  isMindmap = false
): { path: string; midX: number; midY: number } {
  if (style === 'straight') {
    return {
      path: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
      midX: (p1.x + p2.x) / 2,
      midY: (p1.y + p2.y) / 2,
    };
  }
  if (style === 'elbow') {
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const r = Math.min(10, Math.abs(dx) / 4, Math.abs(dy) / 2);
    if (r < 2) {
      return {
        path: `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`,
        midX,
        midY,
      };
    }
    const sx = dx >= 0 ? 1 : -1;
    const sy = dy >= 0 ? 1 : -1;
    return {
      path: [
        `M ${p1.x} ${p1.y}`,
        `L ${midX - sx * r} ${p1.y}`,
        `Q ${midX} ${p1.y}, ${midX} ${p1.y + sy * r}`,
        `L ${midX} ${p2.y - sy * r}`,
        `Q ${midX} ${p2.y}, ${midX + sx * r} ${p2.y}`,
        `L ${p2.x} ${p2.y}`,
      ].join(' '),
      midX,
      midY,
    };
  }
  if (isMindmap) {
    const dx = Math.abs(p2.x - p1.x);
    const offset = Math.max(28, dx * 0.52);
    const dir = (side: PortSide) => {
      if (side === 'left') return { dx: -offset, dy: 0 };
      if (side === 'right') return { dx: offset, dy: 0 };
      if (side === 'top') return { dx: 0, dy: -offset };
      return { dx: 0, dy: offset };
    };
    const d1 = dir(s1);
    const d2 = dir(s2);
    const c1x = p1.x + d1.dx;
    const c1y = p1.y + d1.dy;
    const c2x = p2.x + d2.dx;
    const c2y = p2.y + d2.dy;
    const midX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
    const midY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;
    return {
      path: `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`,
      midX,
      midY,
    };
  }
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const offset = Math.min(140, Math.max(52, dist * 0.36));
  const dir = (side: PortSide) => {
    if (side === 'left') return { dx: -offset, dy: 0 };
    if (side === 'right') return { dx: offset, dy: 0 };
    if (side === 'top') return { dx: 0, dy: -offset };
    return { dx: 0, dy: offset };
  };
  const d1 = dir(s1);
  const d2 = dir(s2);
  const c1x = p1.x + d1.dx;
  const c1y = p1.y + d1.dy;
  const c2x = p2.x + d2.dx;
  const c2y = p2.y + d2.dy;
  const midX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
  const midY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;
  return {
    path: `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`,
    midX,
    midY,
  };
}

/**
 * Parses numeric values from table cells (handles Brazilian formats like "R$ 1.250,50", "38%", "4,2x").
 */
function parseTableMetricCell(raw: string): { value: number; detectedUnit?: string } {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return { value: 0 };

  let detectedUnit: string | undefined;
  if (trimmed.includes('R$')) detectedUnit = 'R$';
  else if (trimmed.includes('%')) detectedUnit = '%';
  else if (/x$/i.test(trimmed)) detectedUnit = 'x';

  let numericStr = trimmed.replace(/[^0-9,.\-]/g, '');
  if (!numericStr) return { value: 0, detectedUnit };

  // Handle Brazilian formatting (e.g., 1.250,50 -> 1250.50) vs standard (1250.50)
  if (numericStr.includes(',') && numericStr.includes('.')) {
    if (numericStr.lastIndexOf(',') > numericStr.lastIndexOf('.')) {
      numericStr = numericStr.replace(/\./g, '').replace(',', '.');
    } else {
      numericStr = numericStr.replace(/,/g, '');
    }
  } else if (numericStr.includes(',')) {
    numericStr = numericStr.replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(numericStr)) {
    numericStr = numericStr.replace(/\./g, '');
  }

  const parsed = Number.parseFloat(numericStr);
  return { value: Number.isFinite(parsed) ? parsed : 0, detectedUnit };
}

function extractChartDataFromTable(
  tableNode: CanvasNode,
  colIdx: number
): { data: ChartDatum[]; unit?: string; colLabel: string } {
  const headers = tableNode.tableHeaders ?? ['Categoria', 'Valor'];
  const rows = tableNode.tableRows ?? [];
  const safeCol = Math.min(Math.max(1, colIdx), Math.max(1, headers.length - 1));
  const colLabel = headers[safeCol] || `Coluna ${safeCol + 1}`;

  let detectedUnit: string | undefined;
  const data: ChartDatum[] = rows.map((row, i) => {
    const label = (row.cells[0] ?? '').trim() || `Linha ${i + 1}`;
    const parsed = parseTableMetricCell(row.cells[safeCol] ?? '0');
    if (!detectedUnit && parsed.detectedUnit) {
      detectedUnit = parsed.detectedUnit;
    }
    return {
      id: `cd-${row.id}-${i}`,
      label,
      value: parsed.value,
    };
  });

  return { data, unit: detectedUnit, colLabel };
}

function createNodeTemplate(
  type: NodeType,
  x: number,
  y: number,
  options?: { shapeKind?: ShapeKind; shapeTone?: ShapeTone }
): CanvasNode {
  const id = `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  switch (type) {
    case 'text':
      return {
        id,
        type: 'text',
        x,
        y,
        width: 220,
        title: '',
        textSize: 'lg',
        textAlign: 'left',
        textColor: '#f8fafc',
      };
    case 'shape': {
      const kind = options?.shapeKind ?? 'rounded';
      const tone = options?.shapeTone ?? 'blue';
      const isCircle = kind === 'circle';
      const isDiamond = kind === 'diamond';
      return {
        id,
        type: 'shape',
        x,
        y,
        width: isCircle ? 124 : isDiamond ? 184 : 196,
        height: isCircle ? 124 : isDiamond ? 128 : 88,
        title: '',
        shapeKind: kind,
        shapeTone: tone,
      };
    }
    case 'table':
      return {
        id,
        type: 'table',
        x,
        y,
        width: 340,
        title: 'Nova Tabela',
        tableHeaders: ['Item', 'Valor'],
        tableRows: [
          { id: `tr-${Date.now()}-1`, cells: ['', ''] },
          { id: `tr-${Date.now()}-2`, cells: ['', ''] },
        ],
      };
    case 'campaign':
      return {
        id,
        type: 'campaign',
        x,
        y,
        width: 292,
        title: 'Nova Campanha',
      };
    case 'adset':
      return {
        id,
        type: 'adset',
        x,
        y,
        width: 270,
        title: 'Novo Conjunto',
      };
    case 'ad':
      return {
        id,
        type: 'ad',
        x,
        y,
        width: 270,
        title: 'Novo Anúncio',
      };
    case 'whatsapp':
      return {
        id,
        type: 'whatsapp',
        x,
        y,
        width: 280,
        title: 'Funil de WhatsApp',
        checklist: [],
      };
    case 'landing_page':
      return {
        id,
        type: 'landing_page',
        x,
        y,
        width: 280,
        title: 'Landing Page',
        checklist: [],
      };
    case 'spreadsheet':
      return {
        id,
        type: 'spreadsheet',
        x,
        y,
        width: 280,
        title: 'Planilha / CRM',
        sheetColumns: [],
      };
    case 'lead_form':
      return {
        id,
        type: 'lead_form',
        x,
        y,
        width: 300,
        title: 'Formulário de Cadastro',
        platform: 'Meta Ads',
        leadFormType: 'intent',
        formFields: ['Nome completo', 'Telefone', 'E-mail'],
        formQuestions: [],
      };
    case 'stage':
      return {
        id,
        type: 'stage',
        x,
        y,
        width: 270,
        title: 'Nova Etapa',
        checklist: [],
      };
    case 'audience':
      return {
        id,
        type: 'audience',
        x,
        y,
        width: 270,
        title: 'Público / ICP',
        audienceSegments: [],
        pains: [],
        channels: [],
      };
    case 'kpi':
      return {
        id,
        type: 'kpi',
        x,
        y,
        width: 290,
        title: 'Indicadores (KPIs)',
        kpis: [],
      };
    case 'chart':
      return {
        id,
        type: 'chart',
        x,
        y,
        width: 320,
        title: 'Novo Gráfico',
        chartKind: 'bar',
        chartData: [],
      };
    case 'mindmap':
      return {
        id,
        type: 'mindmap',
        x,
        y,
        width: 280,
        title: 'Ideia Central',
        mindmapVariant: 'box',
        mindmapColor: '#3b82f6',
        textSize: 'lg',
        mindmapBold: true,
      };
    case 'note':
      return {
        id,
        type: 'note',
        x,
        y,
        width: 230,
        title: 'Nota',
        description: '',
        tone: 'yellow',
      };
    case 'frame':
      return {
        id,
        type: 'frame',
        x,
        y,
        width: 360,
        height: 480,
        title: 'Nova Seção',
      };
    case 'sales_funnel':
      return {
        id,
        type: 'sales_funnel',
        x,
        y,
        width: 460,
        title: 'Funil de Vendas',
        subtitle: '',
        funnelStages: [],
      };
    case 'value_ladder':
      return {
        id,
        type: 'value_ladder',
        x,
        y,
        width: 560,
        title: 'Escada de Valor',
        subtitle: '',
        yAxisLabel: 'Valor',
        xAxisLabel: 'Preço',
        valueLadderSteps: [],
        continuityOffer: {
          enabled: false,
          title: 'Produto Contínuo',
          price: '',
          description: '',
          color: '#10b981',
        },
      };
    case 'blog':
      return {
        id,
        type: 'blog',
        x,
        y,
        width: 276,
        title: 'Blog / SEO',
      };
    case 'email':
      return {
        id,
        type: 'email',
        x,
        y,
        width: 276,
        title: 'E-mail Marketing',
      };
    case 'automation':
      return {
        id,
        type: 'automation',
        x,
        y,
        width: 276,
        title: 'Automação / Fluxo',
      };
    case 'checkout':
      return {
        id,
        type: 'checkout',
        x,
        y,
        width: 276,
        title: 'Checkout / Oferta',
      };
    case 'webinar':
      return {
        id,
        type: 'webinar',
        x,
        y,
        width: 276,
        title: 'Webinar / Evento',
      };
    case 'social':
      return {
        id,
        type: 'social',
        x,
        y,
        width: 276,
        title: 'Conteúdo / Social',
      };
    case 'instagram':
      return {
        id,
        type: 'instagram',
        x,
        y,
        width: 284,
        title: 'Instagram · Visitas no Perfil',
        objective: 'Visitas no Perfil',
        checklist: [],
      };
    case 'community':
      return {
        id,
        type: 'community',
        x,
        y,
        width: 276,
        title: 'Comunidade / Membros',
      };
    case 'checklist':
      return {
        id,
        type: 'checklist',
        x,
        y,
        width: 320,
        title: 'Checklist de Tarefas',
        checklistTheme: '',
        accentColor: 'emerald',
        checklist: [],
      };
    default:
      return {
        id,
        type: 'note',
        x,
        y,
        width: 230,
        title: 'Nota',
        description: '',
        tone: 'yellow',
      };
  }
}

export const StrategicCanvas: React.FC<StrategicCanvasProps> = ({
  board,
  folderName = null,
  animateFlow,
  onAddNode,
  onUpdateNode,
  onDeleteNode,
  onUpdateNodesBatch,
  onDeleteNodesBatch,
  onAddNodesAndEdgesBatch,
  onReplaceNodesAndEdgesBatch,
  onAddEdge,
  onUpdateEdge,
  onUpdateEdgesBatch,
  onDeleteEdge,
  onViewportChange,
  onNotify,
  requestAddNodeSignal,
  requestTextFlowSignal,
  requestExportSignal,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onBreakHistoryCoalesce,
  diagramTemplates = [],
  onSaveDiagramTemplate,
  onDeleteDiagramTemplate,
  planId = 'plus',
  planLimits,
  onRequestUpgrade,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const nodeElementsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [nodeDims, setNodeDims] = useState<Record<string, NodeDimensions>>({});

  const [viewport, setViewport] = useState(
    board.viewport ?? { x: 48, y: 56, zoom: 0.74 }
  );
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const [tool, setTool] = useState<CanvasTool>('select');
  const [activeFlyout, setActiveFlyout] = useState<DockFlyout>(null);
  const [selectedShapeTone, setSelectedShapeTone] = useState<ShapeTone>('blue');
  const [drawColor, setDrawColor] = useState('#60a5fa');
  const [drawWidth, setDrawWidth] = useState(3);

  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [autoFlowSeedIds, setAutoFlowSeedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`trama_auto_flows_${board.id}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  // Palette click-and-drag state (drag items straight from the left dock / flyouts onto canvas)
  const [paletteDrag, setPaletteDrag] = useState<PaletteDragState | null>(null);
  const paletteDragRef = useRef<PaletteDragState | null>(null);
  paletteDragRef.current = paletteDrag;
  const didPaletteDragRef = useRef(false);

  const boardRef = useRef(board);
  boardRef.current = board;
  const nodeDimsRef = useRef(nodeDims);
  nodeDimsRef.current = nodeDims;

  // Multi-selection + inline editing + optional floating inspector + Text/Flow modal
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [inlineEditNodeId, setInlineEditNodeId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  useEffect(() => {
    if (inspectorOpen) setInsightsOpen(false);
  }, [inspectorOpen]);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [dismissedCapacityKey, setDismissedCapacityKey] = useState<string | null>(null);
  const dockScrollRef = useRef<HTMLDivElement | null>(null);
  const [dockHasOverflow, setDockHasOverflow] = useState(false);
  const [navMode, setNavMode] = useState<NavInputMode>(() => {
    try {
      const saved = localStorage.getItem('trama_nav_mode');
      if (saved === 'mouse' || saved === 'trackpad') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'trackpad';
  });
  const navModeRef = useRef<NavInputMode>(navMode);
  navModeRef.current = navMode;

  useEffect(() => {
    try {
      localStorage.setItem('trama_nav_mode', navMode);
    } catch {
      // Ignore storage errors
    }
  }, [navMode]);

  useEffect(() => {
    if (!requestExportSignal) return;
    setExportModalOpen(true);
  }, [requestExportSignal]);

  const wheelCommitTimerRef = useRef<number | null>(null);
  const scheduleViewportCommit = useCallback(() => {
    if (wheelCommitTimerRef.current !== null) {
      window.clearTimeout(wheelCommitTimerRef.current);
    }
    wheelCommitTimerRef.current = window.setTimeout(() => {
      wheelCommitTimerRef.current = null;
      onViewportChange(viewportRef.current);
    }, 180);
  }, [onViewportChange]);

  useEffect(() => {
    return () => {
      if (wheelCommitTimerRef.current !== null) {
        window.clearTimeout(wheelCommitTimerRef.current);
      }
    };
  }, []);

  const [minimapOpen, setMinimapOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('trama_minimap_open');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // Ignore storage access errors
    }
    return typeof window !== 'undefined' ? window.innerWidth >= 900 : true;
  });
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  });
  const [textFlowModal, setTextFlowModal] = useState<{
    open: boolean;
    tab: TextFlowModalTab;
  }>({ open: false, tab: 'describe' });

  useEffect(() => {
    try {
      localStorage.setItem('trama_minimap_open', String(minimapOpen));
    } catch {
      // Ignore storage access errors
    }
  }, [minimapOpen]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Só reage a um pedido NOVO (nonce diferente). Antes, qualquer re-render reabria o pop-up.
  // Ao trocar de lousa o canvas remonta: um pedido antigo (> 3s) não deve reabrir o pop-up.
  const lastTextFlowNonceRef = useRef<number | null>(
    requestTextFlowSignal && Date.now() - requestTextFlowSignal.nonce > 3000 ? requestTextFlowSignal.nonce : null
  );
  useEffect(() => {
    if (!requestTextFlowSignal) return;
    if (lastTextFlowNonceRef.current === requestTextFlowSignal.nonce) return;
    lastTextFlowNonceRef.current = requestTextFlowSignal.nonce;
    if (planLimits && !planLimits.allowAiFlow) {
      onRequestUpgrade?.(
        'A IA Lousa ↔ Texto (descrever funil e gerar blocos a partir de texto) está disponível nos planos Pro e Plus.'
      );
      return;
    }
    setTextFlowModal({ open: true, tab: requestTextFlowSignal.tab });
  }, [requestTextFlowSignal, planLimits, onRequestUpgrade]);

  // Marquee selection box (screen coordinates relative to canvas container)
  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
    additive: boolean;
    baseIds: string[];
  } | null>(null);

  // Active freehand drawing stroke (world coordinates)
  const [liveStroke, setLiveStroke] = useState<DrawingPoint[] | null>(null);
  const liveStrokeRef = useRef<DrawingPoint[] | null>(null);
  liveStrokeRef.current = liveStroke;

  // Live edge creation
  const [connecting, setConnecting] = useState<{
    fromNodeId: string;
    fromSide: PortSide;
    cursorX: number;
    cursorY: number;
  } | null>(null);

  const isPanMode = isSpacePressed || tool === 'pan';

  const panStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    button: number;
  } | null>(null);
  const suppressContextMenuRef = useRef(false);

  // Multi-touch screen pan & pinch tracking
  const touchPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const touchPinchRef = useRef<{
    startMidX: number;
    startMidY: number;
    startDist: number;
    originViewport: { x: number; y: number; zoom: number };
  } | null>(null);

  const dragNodesRef = useRef<{
    startClientX: number;
    startClientY: number;
    origins: Record<string, { x: number; y: number }>;
  } | null>(null);

  const resizeStateRef = useRef<{
    nodeId: string;
    nodeType: NodeType;
    handle: 'se' | 'e' | 's';
    startClientX: number;
    startClientY: number;
    originWidth: number;
    originHeight: number;
  } | null>(null);

  // Sync viewport & per-flow auto-organize preferences when switching boards
  useEffect(() => {
    setViewport(board.viewport ?? { x: 48, y: 56, zoom: 0.74 });
    setSelectedNodeIds([]);
    setSelectedEdgeId(null);
    setInlineEditNodeId(null);
    setInspectorOpen(false);
    setActiveFlyout(null);
    try {
      const raw = localStorage.getItem(`trama_auto_flows_${board.id}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setAutoFlowSeedIds(
        Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
      );
    } catch {
      setAutoFlowSeedIds([]);
    }
  }, [board.id]);

  // Measure rendered node heights so ports & marquee bounding boxes stay accurate
  useEffect(() => {
    const measure = () => {
      const next: Record<string, NodeDimensions> = {};
      nodeElementsRef.current.forEach((el, id) => {
        next[id] = { width: el.offsetWidth, height: el.offsetHeight };
      });
      setNodeDims(next);
    };
    const raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [board.nodes]);

  const registerNodeRef = useCallback((nodeId: string, el: HTMLDivElement | null) => {
    if (el) {
      nodeElementsRef.current.set(nodeId, el);
    } else {
      nodeElementsRef.current.delete(nodeId);
    }
  }, []);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const vp = viewportRef.current;
      return {
        x: (clientX - rect.left - vp.x) / vp.zoom,
        y: (clientY - rect.top - vp.y) / vp.zoom,
      };
    },
    []
  );

  const selectedNodeSet = useMemo(() => new Set(selectedNodeIds), [selectedNodeIds]);

  const primarySelectedNode = useMemo(() => {
    if (selectedNodeIds.length !== 1) return null;
    return board.nodes.find((n) => n.id === selectedNodeIds[0]) ?? null;
  }, [board.nodes, selectedNodeIds]);

  const selectedEdge = useMemo(
    () => board.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [board.edges, selectedEdgeId]
  );

  // Close inspector automatically if nothing single is selected
  useEffect(() => {
    if (!primarySelectedNode && !selectedEdge) {
      setInspectorOpen(false);
    }
  }, [primarySelectedNode, selectedEdge]);

  const suppressAutoLayoutUntilRef = useRef(0);
  const prevAutoFlowSigsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    prevAutoFlowSigsRef.current = {};
  }, [board.id]);

  const persistAutoFlowSeeds = useCallback(
    (updater: (prev: string[]) => string[]) => {
      setAutoFlowSeedIds((prev) => {
        const next = Array.from(new Set(updater(prev)));
        try {
          localStorage.setItem(`trama_auto_flows_${board.id}`, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [board.id]
  );

  // Connected flow components on the current board (2+ connected nodes)
  const allFlowComponents = useMemo(
    () => getConnectedFlowComponents(board.nodes, board.edges),
    [board.nodes, board.edges]
  );

  // Only the specific flows where the user enabled auto-organization
  const activeAutoFlows = useMemo(() => {
    if (autoFlowSeedIds.length === 0) return [];
    const seedSet = new Set(autoFlowSeedIds);
    return allFlowComponents.filter((comp) => comp.some((id) => seedSet.has(id)));
  }, [allFlowComponents, autoFlowSeedIds]);

  const autoOrganizedNodeSet = useMemo(
    () => new Set(activeAutoFlows.flat()),
    [activeAutoFlows]
  );

  // Flow belonging to a single selected node (if connected to 1+ other nodes)
  const selectedSingleFlowIds = useMemo(() => {
    if (!primarySelectedNode) return [];
    const ids = getConnectedFlowNodeIds(
      [primarySelectedNode.id],
      board.nodes,
      board.edges
    );
    return ids.length >= 2 ? ids : [];
  }, [primarySelectedNode, board.nodes, board.edges]);

  const isSelectedSingleFlowAuto = useMemo(
    () =>
      selectedSingleFlowIds.length >= 2 &&
      selectedSingleFlowIds.some((id) => autoOrganizedNodeSet.has(id)),
    [selectedSingleFlowIds, autoOrganizedNodeSet]
  );

  // Connected flows intersecting a multi-node bulk selection
  const selectedBulkConnectedIds = useMemo(() => {
    if (selectedNodeIds.length < 2) return [];
    return allFlowComponents
      .filter((comp) => comp.some((id) => selectedNodeSet.has(id)))
      .flat();
  }, [selectedNodeIds.length, allFlowComponents, selectedNodeSet]);

  const isSelectedBulkAuto = useMemo(
    () =>
      selectedBulkConnectedIds.length >= 2 &&
      selectedBulkConnectedIds.some((id) => autoOrganizedNodeSet.has(id)),
    [selectedBulkConnectedIds, autoOrganizedNodeSet]
  );

  // Organize either a scoped subset (selection or single flow) or the whole board
  const runAutoLayoutFor = useCallback(
    (targetNodeIds?: string[]) => {
      const patches = computeAutoLayout(
        boardRef.current.nodes,
        boardRef.current.edges,
        nodeDimsRef.current,
        targetNodeIds && targetNodeIds.length > 0 ? { targetNodeIds } : undefined
      );
      if (Object.keys(patches).length > 0) {
        onBreakHistoryCoalesce?.();
        onUpdateNodesBatch(patches);
      }
    },
    [onUpdateNodesBatch, onBreakHistoryCoalesce]
  );

  const toggleFlowAutoOrganize = useCallback(
    (seedNodeIds: string[]) => {
      const flowIds = getConnectedFlowNodeIds(
        seedNodeIds,
        boardRef.current.nodes,
        boardRef.current.edges
      );
      if (flowIds.length < 2) return;
      const flowSet = new Set(flowIds);
      const currentlyEnabled = autoFlowSeedIds.some((id) => flowSet.has(id));

      if (currentlyEnabled) {
        persistAutoFlowSeeds((prev) => prev.filter((id) => !flowSet.has(id)));
      } else {
        persistAutoFlowSeeds((prev) => [...prev, ...flowIds]);
        requestAnimationFrame(() => runAutoLayoutFor(flowIds));
      }
    },
    [autoFlowSeedIds, persistAutoFlowSeeds, runAutoLayoutFor]
  );

  const clearAllAutoFlows = useCallback(() => {
    persistAutoFlowSeeds(() => []);
  }, [persistAutoFlowSeeds]);

  const handleUndo = useCallback(() => {
    if (!onUndo) return;
    suppressAutoLayoutUntilRef.current = Date.now() + 250;
    const restored = onUndo();
    if (restored) {
      setInlineEditNodeId(null);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
      setActiveFlyout(null);
    }
  }, [onUndo]);

  const handleRedo = useCallback(() => {
    if (!onRedo) return;
    suppressAutoLayoutUntilRef.current = Date.now() + 250;
    const restored = onRedo();
    if (restored) {
      setInlineEditNodeId(null);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
      setActiveFlyout(null);
    }
  }, [onRedo]);

  // Automatically re-organize ONLY specific flows where Auto-Organize is ON when their structure changes
  const activeAutoFlowEntries = useMemo(() => {
    if (activeAutoFlows.length === 0) return [];
    const seedSet = new Set(autoFlowSeedIds);
    return activeAutoFlows.map((comp) => {
      const compSet = new Set(comp);
      const anchorSeed = comp.find((id) => seedSet.has(id)) ?? comp[0];
      const nodeSig = [...comp].sort().join('|');
      const edgeSig = board.edges
        .filter((e) => compSet.has(e.from) && compSet.has(e.to))
        .map((e) => `${e.from}>${e.to}`)
        .sort()
        .join('|');
      return {
        anchorSeed,
        comp,
        sig: `${nodeSig}::${edgeSig}`,
      };
    });
  }, [activeAutoFlows, autoFlowSeedIds, board.edges]);

  useEffect(() => {
    if (activeAutoFlowEntries.length === 0) {
      prevAutoFlowSigsRef.current = {};
      return;
    }

    const prevMap = prevAutoFlowSigsRef.current;
    const nextMap: Record<string, string> = {};
    const changedFlows: string[][] = [];

    for (const entry of activeAutoFlowEntries) {
      nextMap[entry.anchorSeed] = entry.sig;
      if (prevMap[entry.anchorSeed] && prevMap[entry.anchorSeed] !== entry.sig) {
        changedFlows.push(entry.comp);
      }
    }
    prevAutoFlowSigsRef.current = nextMap;

    if (changedFlows.length === 0) return;
    if (Date.now() < suppressAutoLayoutUntilRef.current) return;

    const timer = window.setTimeout(() => {
      if (Date.now() < suppressAutoLayoutUntilRef.current) return;
      changedFlows.forEach((comp) => runAutoLayoutFor(comp));
    }, 90);
    return () => window.clearTimeout(timer);
  }, [activeAutoFlowEntries, runAutoLayoutFor]);

  // Apply an AI-generated flow cleanly onto the canvas (organized + framed in view)
  const handleApplyGeneratedFlow = useCallback(
    (plan: Plan, replaceCurrent: boolean) => {
      const {nodes: rawNodes, edges: rawEdges} = plan;
      const added = new Set(rawNodes.map(n => n.id));
      const internal = rawEdges.filter(e => added.has(e.from) && added.has(e.to));
      const layoutPatches = rawNodes.length ? computeAutoLayout(rawNodes, internal, {}) : {};
      let laidOutNodes = rawNodes.map((n) =>
        layoutPatches[n.id] ? { ...n, ...layoutPatches[n.id] } : { ...n }
      );

      // 2. If appending to an existing non-empty board, place cleanly below existing content
      const existingNodes = boardRef.current.nodes;
      if (rawNodes.length && !replaceCurrent && existingNodes.length > 0) {
        const existingMinX = Math.min(...existingNodes.map((n) => n.x));
        const existingMaxBottom = Math.max(
          ...existingNodes.map(
            (n) => n.y + (nodeDimsRef.current[n.id]?.height ?? n.height ?? 190)
          )
        );
        const genMinX = Math.min(...laidOutNodes.map((n) => n.x));
        const genMinY = Math.min(...laidOutNodes.map((n) => n.y));
        const shiftX = Math.round((existingMinX - genMinX) / 20) * 20;
        const shiftY = Math.round((existingMaxBottom + 160 - genMinY) / 20) * 20;
        laidOutNodes = laidOutNodes.map((n) => ({
          ...n,
          x: n.x + shiftX,
          y: n.y + shiftY,
        }));
      }

      // 3. Insert atomically (1 single Ctrl+Z undo step)
      onBreakHistoryCoalesce?.();
      const merged = mergePlan(boardRef.current, {...plan,nodes:laidOutNodes},!replaceCurrent);
      if(onReplaceNodesAndEdgesBatch){
        suppressAutoLayoutUntilRef.current = Date.now()+800;
        onReplaceNodesAndEdgesBatch(merged.nodes,merged.edges);
      } else if(!plan.changes.length && !replaceCurrent) {
        onAddNodesAndEdgesBatch(laidOutNodes,rawEdges);
      } else return;
      const touched = new Set(plan.changes.map(c=>c.id));
      if(!laidOutNodes.length) {
        if(!touched.size) rawEdges.forEach(e=>{touched.add(e.from);touched.add(e.to)});
        laidOutNodes = merged.nodes.filter(n=>touched.has(n.id));
      }
      setSelectedNodeIds(laidOutNodes.map(n=>n.id));
      setSelectedEdgeId(null);
      setInlineEditNodeId(null);
      setInspectorOpen(false);
      onNotify?.('Fluxo aplicado. Ctrl+Z para desfazer.');

      // 4. Smoothly frame the newly created flow in the viewport
      requestAnimationFrame(() => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || laidOutNodes.length === 0) return;
        const minX = Math.min(...laidOutNodes.map((n) => n.x));
        const minY = Math.min(...laidOutNodes.map((n) => n.y));
        const maxX = Math.max(...laidOutNodes.map((n) => n.x + (n.width || 260)));
        const maxY = Math.max(...laidOutNodes.map((n) => n.y + (n.height ?? 190)));
        const contentW = Math.max(maxX - minX, 320);
        const contentH = Math.max(maxY - minY, 260);
        const padding = 100;
        const zoom = Number(
          Math.min(
            1.0,
            Math.max(
              0.3,
              Math.min(
                (rect.width - padding * 2) / contentW,
                (rect.height - padding * 2) / contentH
              )
            )
          ).toFixed(2)
        );
        const x = (rect.width - contentW * zoom) / 2 - minX * zoom;
        const y = (rect.height - contentH * zoom) / 2 - minY * zoom;
        const next = { x, y, zoom };
        viewportRef.current = next;
        setViewport(next);
        onViewportChange(next);
      });
    },
    [
      onAddNodesAndEdgesBatch,
      onReplaceNodesAndEdgesBatch,
      onBreakHistoryCoalesce,
      onViewportChange,
      onNotify,
    ]
  );

  // Create node centered at an explicit world coordinate (used by drag-from-panel)
  const createNodeAtWorld = useCallback(
    (
      type: NodeType,
      worldX: number,
      worldY: number,
      options?: { shapeKind?: ShapeKind; shapeTone?: ShapeTone }
    ) => {
      const probe = createNodeTemplate(type, 0, 0, options);
      const estH = probe.height ?? (type === 'text' || type === 'mindmap' ? 48 : 130);
      const rawX = worldX - probe.width / 2;
      const rawY = worldY - estH / 2;
      const x = snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX);
      const y = snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY);
      const created: CanvasNode = { ...probe, x, y };

      onAddNode(created);
      setSelectedNodeIds([created.id]);
      setSelectedEdgeId(null);
      setActiveFlyout(null);
      setTool('select');

      if (type === 'text' || type === 'mindmap' || type === 'shape' || type === 'note') {
        setInlineEditNodeId(created.id);
      } else {
        setInlineEditNodeId(null);
      }
    },
    [onAddNode, snapToGrid]
  );

  // Create node at viewport center
  const createNewNodeAtCenter = useCallback(
    (type: NodeType, options?: { shapeKind?: ShapeKind; shapeTone?: ShapeTone }) => {
      const rect = containerRef.current?.getBoundingClientRect();
      const cx = rect ? rect.left + rect.width / 2 : 520;
      const cy = rect ? rect.top + rect.height / 2 : 340;
      const world = screenToWorld(cx, cy);
      const jitter = ((board.nodes.length * 24) % 96) - 36;
      const rawX = world.x - 130 + jitter;
      const rawY = world.y - 70 + jitter;
      const x = snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX);
      const y = snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY);
      const created = createNodeTemplate(type, x, y, options);
      onAddNode(created);
      setSelectedNodeIds([created.id]);
      setSelectedEdgeId(null);
      setActiveFlyout(null);
      setTool('select');

      if (type === 'text' || type === 'mindmap' || type === 'shape' || type === 'note') {
        setInlineEditNodeId(created.id);
      } else {
        setInlineEditNodeId(null);
      }
    },
    [board.nodes.length, onAddNode, screenToWorld, snapToGrid]
  );

  // Start potential drag-and-drop from left dock or flyout palette item
  const startPaletteDrag = useCallback(
    (
      e: React.PointerEvent,
      item: {
        type: NodeType;
        label: string;
        accent?: string;
        Icon: React.ComponentType<{ className?: string }>;
        options?: { shapeKind?: ShapeKind; shapeTone?: ShapeTone };
      }
    ) => {
      if (e.button !== 0) return;
      didPaletteDragRef.current = false;
      setPaletteDrag({
        ...item,
        startX: e.clientX,
        startY: e.clientY,
        curX: e.clientX,
        curY: e.clientY,
        isDragging: false,
      });
    },
    []
  );

  // Window listeners for active drag-from-dock operation
  useEffect(() => {
    if (!paletteDrag) return;

    const onMove = (e: PointerEvent) => {
      const cur = paletteDragRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY);
      const nowDragging = cur.isDragging || dist >= 6;
      if (nowDragging && !cur.isDragging) {
        didPaletteDragRef.current = true;
        setActiveFlyout(null);
      }
      setPaletteDrag({
        ...cur,
        curX: e.clientX,
        curY: e.clientY,
        isDragging: nowDragging,
      });
    };

    const onUp = (e: PointerEvent) => {
      const cur = paletteDragRef.current;
      setPaletteDrag(null);
      if (cur?.isDragging) {
        const rect = containerRef.current?.getBoundingClientRect();
        const droppedOnCanvas =
          rect &&
          e.clientX >= rect.left + 58 &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (droppedOnCanvas) {
          const world = screenToWorld(e.clientX, e.clientY);
          createNodeAtWorld(cur.type, world.x, world.y, cur.options);
        }
        window.setTimeout(() => {
          didPaletteDragRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [paletteDrag !== null, screenToWorld, createNodeAtWorld]);

  // Handle external add-node signal from App
  const lastSignalNonceRef = useRef<number>(0);
  useEffect(() => {
    if (requestAddNodeSignal && requestAddNodeSignal.nonce !== lastSignalNonceRef.current) {
      lastSignalNonceRef.current = requestAddNodeSignal.nonce;
      createNewNodeAtCenter(requestAddNodeSignal.type);
    }
  }, [requestAddNodeSignal, createNewNodeAtCenter]);

  const handleToggleChecklist = useCallback(
    (nodeId: string, itemId: string) => {
      const target = board.nodes.find((n) => n.id === nodeId);
      if (!target || !target.checklist) return;
      onUpdateNode(nodeId, {
        checklist: target.checklist.map((item) =>
          item.id === itemId ? { ...item, done: !item.done } : item
        ),
      });
    },
    [board.nodes, onUpdateNode]
  );

  // Helper: find parent of a mindmap node (via parentNodeId or incoming mindmap edge)
  const findMindmapParent = useCallback(
    (node: CanvasNode): CanvasNode | null => {
      if (node.parentNodeId) {
        const direct = board.nodes.find((n) => n.id === node.parentNodeId);
        if (direct) return direct;
      }
      const incoming = board.edges.find((e) => e.to === node.id);
      if (incoming) {
        const src = board.nodes.find((n) => n.id === incoming.from && n.type === 'mindmap');
        if (src) return src;
      }
      return null;
    },
    [board.nodes, board.edges]
  );

  // Spawn a child branch from a mindmap node (used by Tab key & '+' dot)
  const spawnMindmapChild = useCallback(
    (parentNode: CanvasNode, preferredSide?: 'left' | 'right') => {
      const parentOfParent = findMindmapParent(parentNode);
      const isParentRoot = !parentOfParent;
      const side: 'left' | 'right' =
        preferredSide ??
        (parentOfParent && parentNode.x < parentOfParent.x ? 'left' : 'right');

      const existingChildIds = new Set<string>();
      board.nodes.forEach((n) => {
        if (n.type === 'mindmap' && n.parentNodeId === parentNode.id) {
          existingChildIds.add(n.id);
        }
      });
      board.edges.forEach((e) => {
        if (e.from === parentNode.id) {
          const target = board.nodes.find((n) => n.id === e.to && n.type === 'mindmap');
          if (target) existingChildIds.add(target.id);
        }
      });

      const siblings = board.nodes.filter((n) => {
        if (!existingChildIds.has(n.id)) return false;
        if (side === 'left') return n.x < parentNode.x;
        return n.x >= parentNode.x;
      });

      const parentDims = nodeDims[parentNode.id];
      const parentW = parentDims?.width ?? (isParentRoot ? 180 : 110);
      const parentH = parentDims?.height ?? 34;

      let nextY = parentNode.y + (isParentRoot ? (parentH - 28) / 2 : 0);
      if (siblings.length > 0) {
        const lowest = siblings.reduce((max, n) => {
          const h = nodeDims[n.id]?.height ?? n.height ?? 30;
          return Math.max(max, n.y + h);
        }, -Infinity);
        nextY = lowest + 16;
      }

      const rawX = side === 'left' ? parentNode.x - 190 : parentNode.x + parentW + 68;
      const x = snapToGrid ? Math.round(rawX / 10) * 10 : Math.round(rawX);
      const y = snapToGrid ? Math.round(nextY / 10) * 10 : Math.round(nextY);

      // Cycle vibrant colors on root's direct branches; inherit branch color for sub-branches
      const totalDirectChildren = existingChildIds.size;
      const branchColor = isParentRoot
        ? MINDMAP_COLORS[totalDirectChildren % MINDMAP_COLORS.length].hex
        : parentNode.mindmapColor || '#3b82f6';

      // Preserve existing curve/elbow line style of this mindmap
      const sampleMindmapEdge = board.edges.find(
        (e) => e.from === parentNode.id || e.to === parentNode.id
      );
      const edgeStyle = sampleMindmapEdge?.style === 'elbow' ? 'elbow' : 'curved';

      const child: CanvasNode = {
        id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'mindmap',
        x,
        y,
        width: 260,
        title: 'Novo tópico',
        parentNodeId: parentNode.id,
        mindmapColor: branchColor,
        mindmapVariant: 'clean',
        textSize: 'md',
        mindmapBold: false,
      };

      const edge: CanvasEdge = {
        id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        from: parentNode.id,
        to: child.id,
        fromSide: side,
        toSide: side === 'right' ? 'left' : 'right',
        style: edgeStyle,
        color: branchColor,
      };

      onAddNodesAndEdgesBatch([child], [edge]);
      setSelectedNodeIds([child.id]);
      setSelectedEdgeId(null);
      setInlineEditNodeId(child.id);
    },
    [board.nodes, board.edges, nodeDims, snapToGrid, findMindmapParent, onAddNodesAndEdgesBatch]
  );

  // Recolor a mindmap node + its incoming branch line + all descendant branches atomically
  const recolorMindmapBranch = useCallback(
    (startNode: CanvasNode, hex: string) => {
      const visited = new Set<string>([startNode.id]);
      const queue: string[] = [startNode.id];

      while (queue.length > 0) {
        const curId = queue.shift()!;
        board.nodes.forEach((n) => {
          if (n.type === 'mindmap' && n.parentNodeId === curId && !visited.has(n.id)) {
            visited.add(n.id);
            queue.push(n.id);
          }
        });
        board.edges.forEach((e) => {
          if (e.from === curId && !visited.has(e.to)) {
            const target = board.nodes.find((n) => n.id === e.to && n.type === 'mindmap');
            if (target) {
              visited.add(target.id);
              queue.push(target.id);
            }
          }
        });
      }

      const isRoot = !findMindmapParent(startNode);
      const nodePatches: Record<string, Partial<CanvasNode>> = {};
      if (isRoot) {
        // Recoloring root changes only root's border/dot accent so distinct branch colors stay intact
        nodePatches[startNode.id] = { mindmapColor: hex };
      } else {
        visited.forEach((id) => {
          nodePatches[id] = { mindmapColor: hex };
        });
      }

      const edgePatches: Record<string, Partial<CanvasEdge>> = {};
      if (!isRoot) {
        board.edges.forEach((e) => {
          if (visited.has(e.to)) {
            edgePatches[e.id] = { color: hex };
          }
        });
      }

      onUpdateNodesBatch(nodePatches);
      if (Object.keys(edgePatches).length > 0) {
        onUpdateEdgesBatch(edgePatches);
      }
    },
    [board.nodes, board.edges, findMindmapParent, onUpdateNodesBatch, onUpdateEdgesBatch]
  );

  // Switch all edges in the connected mindmap tree between smooth curve and orthogonal elbow
  const setMindmapTreeEdgeStyle = useCallback(
    (startNode: CanvasNode, style: 'curved' | 'elbow') => {
      const connectedNodes = new Set<string>([startNode.id]);
      const queue: string[] = [startNode.id];
      const mindmapIds = new Set(board.nodes.filter((n) => n.type === 'mindmap').map((n) => n.id));

      while (queue.length > 0) {
        const cur = queue.shift()!;
        board.edges.forEach((e) => {
          if (e.from === cur && mindmapIds.has(e.to) && !connectedNodes.has(e.to)) {
            connectedNodes.add(e.to);
            queue.push(e.to);
          }
          if (e.to === cur && mindmapIds.has(e.from) && !connectedNodes.has(e.from)) {
            connectedNodes.add(e.from);
            queue.push(e.from);
          }
        });
      }

      const edgePatches: Record<string, Partial<CanvasEdge>> = {};
      board.edges.forEach((e) => {
        if (connectedNodes.has(e.from) && connectedNodes.has(e.to)) {
          edgePatches[e.id] = { style };
        }
      });

      if (Object.keys(edgePatches).length > 0) {
        onUpdateEdgesBatch(edgePatches);
      }
    },
    [board.nodes, board.edges, onUpdateEdgesBatch]
  );

  // Enter on mindmap -> creates a sibling under the same parent (or child if root!)
  const handleMindmapEnter = useCallback(
    (node: CanvasNode) => {
      const parent = findMindmapParent(node);
      if (parent) {
        const side: 'left' | 'right' = node.x < parent.x ? 'left' : 'right';
        spawnMindmapChild(parent, side);
      } else {
        spawnMindmapChild(node, 'right');
      }
    },
    [findMindmapParent, spawnMindmapChild]
  );

  // Tab on mindmap -> creates a sub-branch (child) of the current node
  const handleMindmapTab = useCallback(
    (node: CanvasNode) => {
      spawnMindmapChild(node);
    },
    [spawnMindmapChild]
  );

  // Quick-spawn connected next block (funnel cards & flowchart shapes)
  const handleQuickSpawnNext = useCallback(
    (parentNode: CanvasNode, nextType: NodeType) => {
      const siblingCount = board.edges.filter((e) => e.from === parentNode.id).length;
      const parentW = nodeDims[parentNode.id]?.width ?? parentNode.width;
      const rawX = parentNode.x + parentW + 84;
      const rawY = parentNode.y + siblingCount * 130;
      const x = snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX);
      const y = snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY);

      const nextNode = createNodeTemplate(nextType, x, y, {
        shapeKind: parentNode.shapeKind ?? 'rounded',
        shapeTone: parentNode.shapeTone ?? selectedShapeTone,
      });

      // Formulário nativo herda a plataforma da campanha; planilha herda link e colunas do formulário.
      if (nextType === 'lead_form' && parentNode.platform?.trim()) {
        nextNode.platform = parentNode.platform;
      }
      if (nextType === 'spreadsheet' && parentNode.type === 'lead_form') {
        nextNode.title = 'Planilha de Leads';
        if (parentNode.destinationUrl) nextNode.url = parentNode.destinationUrl;
        if (parentNode.integrationTool) nextNode.integrationTool = parentNode.integrationTool;
        const cols = [...(parentNode.formFields ?? []), ...(parentNode.formQuestions ?? [])]
          .map((c) => c.trim())
          .filter(Boolean)
          .slice(0, 6);
        if (cols.length) nextNode.sheetColumns = cols;
      }

      const edgeTone: EdgeTone =
        nextType === 'whatsapp' ||
        nextType === 'spreadsheet' ||
        nextType === 'blog' ||
        nextType === 'community'
          ? 'emerald'
          : nextType === 'landing_page' || nextType === 'social' ||
            nextType === 'lead_form'
            ? 'cyan'
            : nextType === 'adset' || nextType === 'automation' || nextType === 'instagram'
              ? 'violet'
              : nextType === 'ad' ||
                  nextType === 'checkout' ||
                  nextType === 'email' ||
                  nextType === 'webinar'
                ? 'amber'
                : 'blue';

      const defaultLabel =
        nextType === 'whatsapp'
          ? 'Clique → WhatsApp'
          : nextType === 'instagram'
            ? 'Visitas → Instagram'
            : nextType === 'landing_page'
              ? 'Clique → LP'
              : nextType === 'lead_form'
                ? 'Abre formulário'
              : nextType === 'spreadsheet'
                ? 'Lead → Planilha'
                : nextType === 'email'
                  ? 'Dispara E-mail'
                  : nextType === 'automation'
                    ? 'Aciona Automação'
                    : nextType === 'checkout'
                      ? 'Vai para Checkout'
                      : nextType === 'community'
                        ? 'Acesso Membros'
                        : undefined;

      const edge: CanvasEdge = {
        id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        from: parentNode.id,
        to: nextNode.id,
        fromSide: 'right',
        toSide: 'left',
        label: defaultLabel,
        tone: edgeTone,
        style: 'curved',
      };

      onAddNodesAndEdgesBatch([nextNode], [edge]);
      setSelectedNodeIds([nextNode.id]);
      setSelectedEdgeId(null);
      if (nextType === 'shape') {
        setInlineEditNodeId(nextNode.id);
      }
    },
    [board.edges, nodeDims, snapToGrid, selectedShapeTone, onAddNodesAndEdgesBatch]
  );

  // Generate a linked Chart node directly from an editable Table node!
  const handleCreateChartFromTable = useCallback(
    (tableNode: CanvasNode, chartKind: ChartKind, valueColIdx: number) => {
      const { data, unit, colLabel } = extractChartDataFromTable(tableNode, valueColIdx);
      const tableW = nodeDims[tableNode.id]?.width ?? tableNode.width;
      const rawX = tableNode.x + tableW + 84;
      const existingCharts = board.nodes.filter((n) => n.sourceTableId === tableNode.id).length;
      const rawY = tableNode.y + existingCharts * 120;
      const x = snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX);
      const y = snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY);

      const chartNode: CanvasNode = {
        id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'chart',
        x,
        y,
        width: 340,
        title: `${tableNode.title} · ${colLabel}`,
        subtitle: 'Vinculado à tabela',
        chartKind,
        chartUnit: unit,
        chartData: data,
        sourceTableId: tableNode.id,
        sourceTableCol: valueColIdx,
      };

      const edge: CanvasEdge = {
        id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        from: tableNode.id,
        to: chartNode.id,
        fromSide: 'right',
        toSide: 'left',
        label: colLabel,
        tone: 'cyan',
        style: 'curved',
      };

      onAddNodesAndEdgesBatch([chartNode], [edge]);
      setSelectedNodeIds([chartNode.id]);
      setSelectedEdgeId(null);
    },
    [board.nodes, nodeDims, snapToGrid, onAddNodesAndEdgesBatch]
  );

  // Sync chart data from its linked table node
  const handleSyncChartFromTable = useCallback(
    (chartNode: CanvasNode) => {
      if (!chartNode.sourceTableId) return;
      const tableNode = board.nodes.find((n) => n.id === chartNode.sourceTableId);
      if (!tableNode) return;
      const colIdx = chartNode.sourceTableCol ?? 1;
      const { data, unit, colLabel } = extractChartDataFromTable(tableNode, colIdx);
      onUpdateNode(chartNode.id, {
        title: `${tableNode.title} · ${colLabel}`,
        chartData: data,
        chartUnit: unit ?? chartNode.chartUnit,
      });
    },
    [board.nodes, onUpdateNode]
  );

  // Duplicate one or many selected nodes (preserving internal edges between them!)
  const handleDuplicateSelected = useCallback(
    (overrideNode?: CanvasNode) => {
      const targets = overrideNode
        ? [overrideNode]
        : board.nodes.filter((n) => selectedNodeSet.has(n.id));
      if (targets.length === 0) return;

      const idMap = new Map<string, string>();
      const clones: CanvasNode[] = targets.map((node, idx) => {
        const newId = `node-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 4)}`;
        idMap.set(node.id, newId);
        return {
          ...JSON.parse(JSON.stringify(node)),
          id: newId,
          x: node.x + 40,
          y: node.y + 40,
        };
      });

      const cloneEdges: CanvasEdge[] = board.edges
        .filter((e) => idMap.has(e.from) && idMap.has(e.to))
        .map((e, idx) => ({
          ...e,
          id: `edge-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 4)}`,
          from: idMap.get(e.from)!,
          to: idMap.get(e.to)!,
        }));

      onAddNodesAndEdgesBatch(clones, cloneEdges);
      setSelectedNodeIds(clones.map((c) => c.id));
      setSelectedEdgeId(null);
    },
    [board.nodes, board.edges, selectedNodeSet, onAddNodesAndEdgesBatch]
  );

  // Bulk alignment actions
  const handleBulkAlign = useCallback(
    (mode: 'left' | 'top' | 'distribute_h') => {
      const selected = board.nodes.filter((n) => selectedNodeSet.has(n.id));
      if (selected.length < 2) return;
      const patches: Record<string, Partial<CanvasNode>> = {};

      if (mode === 'left') {
        const minX = Math.min(...selected.map((n) => n.x));
        selected.forEach((n) => {
          patches[n.id] = { x: minX };
        });
      } else if (mode === 'top') {
        const minY = Math.min(...selected.map((n) => n.y));
        selected.forEach((n) => {
          patches[n.id] = { y: minY };
        });
      } else if (mode === 'distribute_h') {
        const sorted = [...selected].sort((a, b) => a.x - b.x);
        let cursorX = sorted[0].x;
        sorted.forEach((n, idx) => {
          if (idx > 0) {
            patches[n.id] = { x: Math.round(cursorX) };
          }
          const w = nodeDims[n.id]?.width ?? n.width;
          cursorX += w + 48;
        });
      }

      onUpdateNodesBatch(patches);
    },
    [board.nodes, selectedNodeSet, nodeDims, onUpdateNodesBatch]
  );

  // Selection handler
  const handleSelectNode = useCallback((nodeId: string, additive = false) => {
    setSelectedEdgeId(null);
    setActiveFlyout(null);
    setSelectedNodeIds((prev) => {
      if (additive) {
        return prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId];
      }
      if (prev.length > 1 && prev.includes(nodeId)) {
        // Keep multi-selection intact when clicking one of the selected nodes to drag the group
        return prev;
      }
      return [nodeId];
    });
  }, []);

  // Capture-phase pan shortcuts: Middle-click drag, Right-click drag (outside inputs), and 2-finger touchscreen gestures
  const handleCanvasPointerDownCapture = (e: React.PointerEvent) => {
    // 2-finger touch pan & pinch on touchscreens
    if (e.pointerType === 'touch') {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPointersRef.current.size === 2) {
        const pts = Array.from(touchPointersRef.current.values());
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          dragNodesRef.current = null;
          setMarquee(null);
          panStateRef.current = null;
          setIsPanning(true);
          touchPinchRef.current = {
            startMidX: (pts[0].x + pts[1].x) / 2 - rect.left,
            startMidY: (pts[0].y + pts[1].y) / 2 - rect.top,
            startDist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
            originViewport: { ...viewportRef.current },
          };
          e.stopPropagation();
        }
      }
      return;
    }

    const target = e.target as HTMLElement | null;
    const isInsideUiOverlay = Boolean(
      target?.closest('[data-canvas-ui="true"], [role="dialog"]')
    );
    const isEditable =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);

    if (isInsideUiOverlay) return;

    // Middle mouse button (1) or Right mouse button (2, outside text fields) starts pan from anywhere on canvas
    if (e.button === 1 || (e.button === 2 && !isEditable)) {
      e.preventDefault();
      e.stopPropagation();
      suppressContextMenuRef.current = e.button === 2;
      if (activeFlyout) setActiveFlyout(null);
      setIsPanning(true);
      panStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        originX: viewportRef.current.x,
        originY: viewportRef.current.y,
        button: e.button,
      };
    }
  };

  const handleCanvasContextMenu = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    const isEditable =
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);
    if (suppressContextMenuRef.current || !isEditable) {
      e.preventDefault();
      suppressContextMenuRef.current = false;
    }
  };

  // Pointer down on canvas background (or pan overlay)
  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;

    // Close any open flyout
    if (activeFlyout) setActiveFlyout(null);

    // 1. Spacebar or Hand tool -> Pan canvas
    if (isPanMode) {
      setIsPanning(true);
      panStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        originX: viewportRef.current.x,
        originY: viewportRef.current.y,
        button: 0,
      };
      return;
    }

    // 2. Text tool -> place text node right where clicked & start inline typing
    if (tool === 'text') {
      const world = screenToWorld(e.clientX, e.clientY);
      const x = snapToGrid ? Math.round(world.x / 20) * 20 : Math.round(world.x);
      const y = snapToGrid ? Math.round(world.y / 20) * 20 : Math.round(world.y);
      const textNode = createNodeTemplate('text', x, y);
      textNode.title = '';
      onAddNode(textNode);
      setSelectedNodeIds([textNode.id]);
      setSelectedEdgeId(null);
      setInlineEditNodeId(textNode.id);
      setTool('select');
      return;
    }

    // 3. Draw tool -> begin freehand stroke
    if (tool === 'draw') {
      const world = screenToWorld(e.clientX, e.clientY);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
      setInlineEditNodeId(null);
      setLiveStroke([world]);
      return;
    }

    // 4. Select tool (no Space) -> begin marquee bulk-selection box!
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    setInlineEditNodeId(null);
    setSelectedEdgeId(null);
    if (!e.shiftKey) {
      setSelectedNodeIds([]);
      setInspectorOpen(false);
    }

    setMarquee({
      startX: localX,
      startY: localY,
      curX: localX,
      curY: localY,
      additive: e.shiftKey,
      baseIds: e.shiftKey ? selectedNodeIds : [],
    });
  };

  // Start dragging node(s)
  const handleNodePointerDown = (e: React.PointerEvent, node: CanvasNode) => {
    if (isPanMode || tool === 'draw' || tool === 'text' || e.button !== 0) return;

    onBreakHistoryCoalesce?.();

    // Determine which nodes move together
    const movingIds =
      selectedNodeSet.has(node.id) && selectedNodeIds.length > 1
        ? selectedNodeIds
        : [node.id];

    const origins: Record<string, { x: number; y: number }> = {};
    movingIds.forEach((id) => {
      const target = board.nodes.find((n) => n.id === id);
      if (target) {
        origins[id] = { x: target.x, y: target.y };
      }
    });

    dragNodesRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origins,
    };
  };

  const handleStartConnect = (e: React.PointerEvent, nodeId: string, side: PortSide) => {
    if (isPanMode) return;
    const world = screenToWorld(e.clientX, e.clientY);
    setConnecting({
      fromNodeId: nodeId,
      fromSide: side,
      cursorX: world.x,
      cursorY: world.y,
    });
  };

  const handleFinishConnect = (toNodeId: string, toSide: PortSide) => {
    if (!connecting || connecting.fromNodeId === toNodeId) {
      setConnecting(null);
      return;
    }
    const targetNode = board.nodes.find((n) => n.id === toNodeId);
    const autoTone: EdgeTone =
      targetNode?.type === 'whatsapp' ||
      targetNode?.type === 'spreadsheet' ||
      targetNode?.type === 'blog' ||
      targetNode?.type === 'community'
        ? 'emerald'
        : targetNode?.type === 'landing_page' || targetNode?.type === 'social' ||
            targetNode?.type === 'lead_form'
          ? 'cyan'
          : targetNode?.type === 'adset' ||
              targetNode?.type === 'automation' ||
              targetNode?.type === 'instagram'
            ? 'violet'
            : targetNode?.type === 'ad' ||
                targetNode?.type === 'checkout' ||
                targetNode?.type === 'email' ||
                targetNode?.type === 'webinar'
              ? 'amber'
              : 'blue';

    onAddEdge({
      id: `edge-${Date.now()}`,
      from: connecting.fromNodeId,
      to: toNodeId,
      fromSide: connecting.fromSide,
      toSide,
      tone: autoTone,
      style: 'curved',
    });
    setConnecting(null);
  };

  const handleStartResize = useCallback(
    (e: React.PointerEvent, node: CanvasNode, handle: 'se' | 'e' | 's') => {
      if (isPanMode || tool === 'draw') return;
      const measured = nodeDimsRef.current[node.id];
      const originWidth = node.width || measured?.width || 460;
      const originHeight = node.height ?? measured?.height ?? (node.type === 'frame' ? 560 : 380);
      resizeStateRef.current = {
        nodeId: node.id,
        nodeType: node.type,
        handle,
        startClientX: e.clientX,
        startClientY: e.clientY,
        originWidth,
        originHeight,
      };
      onBreakHistoryCoalesce?.();
    },
    [isPanMode, tool, onBreakHistoryCoalesce]
  );

  const handleSaveTemplateWithToast = useCallback(
    (tpl: DiagramTemplate) => {
      onSaveDiagramTemplate?.(tpl);
      onNotify?.(`Modelo "${tpl.name}" salvo com sucesso.`);
    },
    [onSaveDiagramTemplate, onNotify]
  );

  const handleDeleteTemplateWithToast = useCallback(
    (id: string) => {
      onDeleteDiagramTemplate?.(id);
      onNotify?.('Modelo removido.');
    },
    [onDeleteDiagramTemplate, onNotify]
  );

  const handlePointerMove = (e: React.PointerEvent) => {
    // 0a. Multi-touch screen pan & pinch-to-zoom
    if (e.pointerType === 'touch' && touchPointersRef.current.has(e.pointerId)) {
      touchPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPinchRef.current && touchPointersRef.current.size === 2) {
        const pts = Array.from(touchPointersRef.current.values());
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const curMidX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const curMidY = (pts[0].y + pts[1].y) / 2 - rect.top;
          const curDist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
          const { startMidX, startMidY, startDist, originViewport } = touchPinchRef.current;
          const scaleFactor = curDist / startDist;
          const nextZoom = Number(
            Math.min(2.5, Math.max(0.2, originViewport.zoom * scaleFactor)).toFixed(3)
          );
          const ratio = nextZoom / originViewport.zoom;
          const next = {
            zoom: nextZoom,
            x: curMidX - (startMidX - originViewport.x) * ratio,
            y: curMidY - (startMidY - originViewport.y) * ratio,
          };
          viewportRef.current = next;
          setViewport(next);
        }
        return;
      }
    }

    // 0. Direct block resizing (Sales Funnel, Value Ladder, Frame)
    if (resizeStateRef.current) {
      const rs = resizeStateRef.current;
      const vp = viewportRef.current;
      const dx = (e.clientX - rs.startClientX) / vp.zoom;
      const dy = (e.clientY - rs.startClientY) / vp.zoom;

      const bounds =
        rs.nodeType === 'sales_funnel'
          ? { minW: 280, maxW: 1100, minH: 220, maxH: 900 }
          : rs.nodeType === 'value_ladder'
            ? { minW: 340, maxW: 1180, minH: 240, maxH: 840 }
            : rs.nodeType === 'checklist'
              ? { minW: 260, maxW: 560, minH: 180, maxH: 1200 }
              : { minW: 220, maxW: 1600, minH: 200, maxH: 1400 };

      const patch: Partial<CanvasNode> = {};
      if (rs.handle === 'e' || rs.handle === 'se') {
        const rawW = rs.originWidth + dx;
        const snappedW = snapToGrid ? Math.round(rawW / 20) * 20 : Math.round(rawW);
        patch.width = Math.min(bounds.maxW, Math.max(bounds.minW, snappedW));
      }
      if (rs.handle === 's' || rs.handle === 'se') {
        const rawH = rs.originHeight + dy;
        const snappedH = snapToGrid ? Math.round(rawH / 20) * 20 : Math.round(rawH);
        patch.height = Math.min(bounds.maxH, Math.max(bounds.minH, snappedH));
      }
      onUpdateNode(rs.nodeId, patch);
      return;
    }

    // 1. Panning
    if (panStateRef.current) {
      const { startX, startY, originX, originY } = panStateRef.current;
      const nextX = originX + (e.clientX - startX);
      const nextY = originY + (e.clientY - startY);
      viewportRef.current = { ...viewportRef.current, x: nextX, y: nextY };
      setViewport((prev) => ({
        ...prev,
        x: nextX,
        y: nextY,
      }));
      return;
    }

    // 2. Freehand drawing
    if (liveStrokeRef.current) {
      const world = screenToWorld(e.clientX, e.clientY);
      const pts = liveStrokeRef.current;
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(world.x - prev.x, world.y - prev.y) >= 2.5) {
        setLiveStroke([...pts, world]);
      }
      return;
    }

    // 3. Marquee bulk selection
    if (marquee) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const curX = e.clientX - rect.left;
      const curY = e.clientY - rect.top;
      setMarquee((prev) => (prev ? { ...prev, curX, curY } : null));

      const minScreenX = Math.min(marquee.startX, curX);
      const maxScreenX = Math.max(marquee.startX, curX);
      const minScreenY = Math.min(marquee.startY, curY);
      const maxScreenY = Math.max(marquee.startY, curY);

      if (maxScreenX - minScreenX > 4 || maxScreenY - minScreenY > 4) {
        const vp = viewportRef.current;
        const wMinX = (minScreenX - vp.x) / vp.zoom;
        const wMaxX = (maxScreenX - vp.x) / vp.zoom;
        const wMinY = (minScreenY - vp.y) / vp.zoom;
        const wMaxY = (maxScreenY - vp.y) / vp.zoom;

        const hits = board.nodes
          .filter((n) => {
            if (n.type === 'frame') return false;
            const nw = nodeDims[n.id]?.width ?? n.width;
            const nh = nodeDims[n.id]?.height ?? n.height ?? 110;
            return n.x < wMaxX && n.x + nw > wMinX && n.y < wMaxY && n.y + nh > wMinY;
          })
          .map((n) => n.id);

        if (marquee.additive) {
          const merged = Array.from(new Set([...marquee.baseIds, ...hits]));
          setSelectedNodeIds(merged);
        } else {
          setSelectedNodeIds(hits);
        }
      }
      return;
    }

    // 4. Dragging one or multiple selected nodes
    if (dragNodesRef.current) {
      const vp = viewportRef.current;
      const dx = (e.clientX - dragNodesRef.current.startClientX) / vp.zoom;
      const dy = (e.clientY - dragNodesRef.current.startClientY) / vp.zoom;
      const origins = dragNodesRef.current.origins;
      const ids = Object.keys(origins);

      if (ids.length === 1) {
        const id = ids[0];
        const rawX = origins[id].x + dx;
        const rawY = origins[id].y + dy;
        const x = snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX);
        const y = snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY);
        onUpdateNode(id, { x, y });
      } else if (ids.length > 1) {
        const patches: Record<string, Partial<CanvasNode>> = {};
        ids.forEach((id) => {
          const rawX = origins[id].x + dx;
          const rawY = origins[id].y + dy;
          patches[id] = {
            x: snapToGrid ? Math.round(rawX / 20) * 20 : Math.round(rawX),
            y: snapToGrid ? Math.round(rawY / 20) * 20 : Math.round(rawY),
          };
        });
        onUpdateNodesBatch(patches);
      }
      return;
    }

    // 5. Connecting edge preview
    if (connecting) {
      const world = screenToWorld(e.clientX, e.clientY);
      setConnecting((prev) =>
        prev ? { ...prev, cursorX: world.x, cursorY: world.y } : null
      );
    }
  };

  const handlePointerUp = (e?: React.PointerEvent) => {
    if (e && e.pointerType === 'touch') {
      touchPointersRef.current.delete(e.pointerId);
      if (touchPinchRef.current && touchPointersRef.current.size < 2) {
        touchPinchRef.current = null;
        setIsPanning(false);
        onViewportChange(viewportRef.current);
      }
    }

    if (resizeStateRef.current) {
      resizeStateRef.current = null;
      onBreakHistoryCoalesce?.();
    }

    if (panStateRef.current) {
      panStateRef.current = null;
      setIsPanning(false);
      onViewportChange(viewportRef.current);
    }

    if (liveStrokeRef.current) {
      const pts = liveStrokeRef.current;
      setLiveStroke(null);
      if (pts.length >= 2) {
        const pad = Math.max(drawWidth * 2, 10);
        const minX = Math.min(...pts.map((p) => p.x)) - pad;
        const minY = Math.min(...pts.map((p) => p.y)) - pad;
        const maxX = Math.max(...pts.map((p) => p.x)) + pad;
        const maxY = Math.max(...pts.map((p) => p.y)) + pad;

        // Keep strokes compact for Firestore (cap at 180 points)
        const stride = pts.length > 180 ? Math.ceil(pts.length / 180) : 1;
        const sampled = pts.filter((_, i) => i % stride === 0 || i === pts.length - 1);
        const relativePts: DrawingPoint[] = sampled.map((p) => ({
          x: Number((p.x - minX).toFixed(1)),
          y: Number((p.y - minY).toFixed(1)),
        }));

        const drawingNode: CanvasNode = {
          id: `draw-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          type: 'drawing',
          x: Math.round(minX),
          y: Math.round(minY),
          width: Math.max(24, Math.round(maxX - minX)),
          height: Math.max(24, Math.round(maxY - minY)),
          title: 'Traço livre',
          drawingPoints: relativePts,
          strokeColor: drawColor,
          strokeWidth: drawWidth,
        };
        onAddNode(drawingNode);
      }
    }

    if (marquee) {
      setMarquee(null);
    }

    if (dragNodesRef.current) {
      const draggedIds = Object.keys(dragNodesRef.current.origins);
      dragNodesRef.current = null;
      onBreakHistoryCoalesce?.();
      if (activeAutoFlows.length > 0 && draggedIds.length > 0) {
        const draggedSet = new Set(draggedIds);
        const affectedFlows = activeAutoFlows.filter((comp) =>
          comp.some((id) => draggedSet.has(id))
        );
        if (affectedFlows.length > 0) {
          requestAnimationFrame(() => {
            affectedFlows.forEach((comp) => runAutoLayoutFor(comp));
          });
        }
      }
    }

    if (connecting) {
      setConnecting(null);
    }
  };

  // Intuitive Trackpad (2-finger pan + pinch-to-zoom) & Mouse wheel listener + Safari Gesture support
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Allow nested scrollable panels (inspector, flyouts, dock, modals, textareas, scrollable tables) to scroll naturally
    const hasScrollableAncestor = (
      target: EventTarget | null,
      deltaX: number,
      deltaY: number
    ): boolean => {
      let cur: Element | null = target instanceof Element ? target : null;
      while (cur && cur !== el) {
        if (cur.getAttribute('data-palette-scroll') === 'true') return true;
        const style = window.getComputedStyle(cur);
        const overflowY = style.overflowY;
        const overflowX = style.overflowX;
        const canScrollY =
          (overflowY === 'auto' || overflowY === 'scroll') &&
          cur.scrollHeight > cur.clientHeight + 2;
        const canScrollX =
          (overflowX === 'auto' || overflowX === 'scroll') &&
          cur.scrollWidth > cur.clientWidth + 2;

        if (canScrollY && Math.abs(deltaY) >= Math.abs(deltaX)) {
          const atTop = cur.scrollTop <= 0 && deltaY < 0;
          const atBottom =
            cur.scrollTop + cur.clientHeight >= cur.scrollHeight - 1 && deltaY > 0;
          if (!atTop && !atBottom) return true;
        }
        if (canScrollX && Math.abs(deltaX) > Math.abs(deltaY)) {
          const atLeft = cur.scrollLeft <= 0 && deltaX < 0;
          const atRight =
            cur.scrollLeft + cur.clientWidth >= cur.scrollWidth - 1 && deltaX > 0;
          if (!atLeft && !atRight) return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };

    const handleNativeWheel = (e: WheelEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('[role="dialog"]')) {
        return;
      }

      const isZoomModifier = e.ctrlKey || e.metaKey;

      // Let scrollable side panels/modals/textareas scroll normally unless pinching/zooming
      if (!isZoomModifier && hasScrollableAncestor(e.target, e.deltaX, e.deltaY)) {
        return;
      }

      // Prevent browser page zoom and trackpad horizontal back/forward navigation
      e.preventDefault();

      const scaleUnit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 120 : 1;
      const normX = e.deltaX * scaleUnit;
      const normY = e.deltaY * scaleUnit;

      const shouldZoom =
        isZoomModifier || (navModeRef.current === 'mouse' && Math.abs(normX) < 1);

      if (shouldZoom) {
        const rect = el.getBoundingClientRect();
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;

        const clampedDelta = Math.max(-140, Math.min(140, normY));
        // Trackpad pinch emits small smooth pixel deltas (< 40); mouse wheel notches emit ~100px
        const isTrackpadPinch =
          isZoomModifier && e.deltaMode === 0 && Math.abs(normY) < 40;
        const sensitivity = isTrackpadPinch ? 0.0085 : 0.0022;
        const factor = Math.exp(-clampedDelta * sensitivity);

        const prev = viewportRef.current;
        const nextZoom = Number(
          Math.min(2.5, Math.max(0.2, prev.zoom * factor)).toFixed(3)
        );
        if (nextZoom === prev.zoom) return;

        const ratio = nextZoom / prev.zoom;
        const next = {
          zoom: nextZoom,
          x: cursorX - (cursorX - prev.x) * ratio,
          y: cursorY - (cursorY - prev.y) * ratio,
        };
        viewportRef.current = next;
        setViewport(next);
        scheduleViewportCommit();
        return;
      }

      // Smooth 2D trackpad two-finger pan (or Shift+Scroll horizontal pan)
      const prev = viewportRef.current;
      const panDx = e.shiftKey && Math.abs(normX) < 0.5 ? normY : normX;
      const panDy = e.shiftKey && Math.abs(normX) < 0.5 ? 0 : normY;
      if (panDx === 0 && panDy === 0) return;

      const next = {
        ...prev,
        x: prev.x - panDx,
        y: prev.y - panDy,
      };
      viewportRef.current = next;
      setViewport(next);
      scheduleViewportCommit();
    };

    // macOS Safari trackpad pinch gesture support
    let gestureOriginZoom = 1;
    const handleGestureStart = (e: Event) => {
      e.preventDefault();
      gestureOriginZoom = viewportRef.current.zoom;
    };
    const handleGestureChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale?: number; clientX?: number; clientY?: number };
      if (typeof ge.scale !== 'number') return;
      const rect = el.getBoundingClientRect();
      const cursorX =
        typeof ge.clientX === 'number' ? ge.clientX - rect.left : rect.width / 2;
      const cursorY =
        typeof ge.clientY === 'number' ? ge.clientY - rect.top : rect.height / 2;
      const prev = viewportRef.current;
      const nextZoom = Number(
        Math.min(2.5, Math.max(0.2, gestureOriginZoom * ge.scale)).toFixed(3)
      );
      if (nextZoom === prev.zoom) return;
      const ratio = nextZoom / prev.zoom;
      const next = {
        zoom: nextZoom,
        x: cursorX - (cursorX - prev.x) * ratio,
        y: cursorY - (cursorY - prev.y) * ratio,
      };
      viewportRef.current = next;
      setViewport(next);
      scheduleViewportCommit();
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    el.addEventListener('gesturestart', handleGestureStart, { passive: false });
    el.addEventListener('gesturechange', handleGestureChange, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
      el.removeEventListener('gesturestart', handleGestureStart);
      el.removeEventListener('gesturechange', handleGestureChange);
    };
  }, [scheduleViewportCommit]);

  const adjustZoom = useCallback(
    (delta: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      const cx = rect ? rect.width / 2 : 500;
      const cy = rect ? rect.height / 2 : 340;
      const prev = viewportRef.current;
      const nextZoom = Number(Math.min(2.5, Math.max(0.2, prev.zoom + delta)).toFixed(2));
      const ratio = nextZoom / prev.zoom;
      const next = {
        zoom: nextZoom,
        x: cx - (cx - prev.x) * ratio,
        y: cy - (cy - prev.y) * ratio,
      };
      viewportRef.current = next;
      setViewport(next);
      onViewportChange(next);
    },
    [onViewportChange]
  );

  const resetZoomTo100 = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = rect ? rect.width / 2 : 500;
    const cy = rect ? rect.height / 2 : 340;
    const prev = viewportRef.current;
    const nextZoom = 1;
    const ratio = nextZoom / prev.zoom;
    const next = {
      zoom: nextZoom,
      x: cx - (cx - prev.x) * ratio,
      y: cy - (cy - prev.y) * ratio,
    };
    viewportRef.current = next;
    setViewport(next);
    onViewportChange(next);
  }, [onViewportChange]);

  const focusNodeOnCanvas = useCallback(
    (nodeId: string) => {
      const node = board.nodes.find((n) => n.id === nodeId);
      if (!node) return;
      const rect = containerRef.current?.getBoundingClientRect();
      const w = rect?.width ?? 1200;
      const h = rect?.height ?? 800;
      const dims = nodeDimsRef.current[nodeId];
      const nw = dims?.width ?? node.width ?? 280;
      const nh = dims?.height ?? 220;
      const zoom = Math.max(viewportRef.current.zoom, 0.8);
      // deixa espaço para o painel à direita
      const visibleW = w - 380;
      const next = {
        zoom,
        x: visibleW / 2 - (node.x + nw / 2) * zoom,
        y: h / 2 - (node.y + nh / 2) * zoom,
      };
      viewportRef.current = next;
      setViewport(next);
      onViewportChange(next);
      setSelectedEdgeId(null);
      setSelectedNodeIds([nodeId]);
    },
    [board.nodes, onViewportChange]
  );

  const pinSummaryNote = useCallback(
    (text: string) => {
      const flow = board.nodes.filter((n) => n.type !== 'drawing');
      const minX = flow.length ? Math.min(...flow.map((n) => n.x)) : 0;
      const minY = flow.length ? Math.min(...flow.map((n) => n.y)) : 0;
      const id = `note-${Date.now().toString(36)}`;
      onAddNode({
        id,
        type: 'note',
        x: minX,
        y: minY - 260,
        width: 420,
        title: 'Resumo da estratégia',
        description: text,
        tone: 'yellow',
      });
      onNotify?.('Resumo fixado no topo da lousa');
      setSelectedNodeIds([id]);
    },
    [board.nodes, onAddNode, onNotify]
  );

  const insightsAlertCount = useMemo(
    () => auditBoard(board).filter((i) => i.severity !== 'tip').length,
    [board]
  );

  const fitView = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || board.nodes.length === 0) return;
    const minX = Math.min(...board.nodes.map((n) => n.x));
    const minY = Math.min(...board.nodes.map((n) => n.y));
    const maxX = Math.max(...board.nodes.map((n) => n.x + (nodeDims[n.id]?.width ?? n.width)));
    const maxY = Math.max(
      ...board.nodes.map((n) => n.y + (nodeDims[n.id]?.height ?? n.height ?? 240))
    );
    const contentW = Math.max(maxX - minX, 300);
    const contentH = Math.max(maxY - minY, 300);
    const padding = 96;
    const zoom = Number(
      Math.min(
        1.1,
        Math.max(0.25, Math.min((rect.width - padding * 2) / contentW, (rect.height - padding * 2) / contentH))
      ).toFixed(2)
    );
    const x = (rect.width - contentW * zoom) / 2 - minX * zoom;
    const y = (rect.height - contentH * zoom) / 2 - minY * zoom;
    const next = { x, y, zoom };
    viewportRef.current = next;
    setViewport(next);
    onViewportChange(next);
  }, [board.nodes, nodeDims, onViewportChange]);

  // No celular, abre a lousa enquadrada (sem sobrescrever o viewport salvo no desktop)
  const mobileFitDoneRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 640) return;
    if (mobileFitDoneRef.current === board.id || board.nodes.length === 0) return;
    mobileFitDoneRef.current = board.id;
    const t = window.setTimeout(() => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const minX = Math.min(...board.nodes.map((n) => n.x));
      const minY = Math.min(...board.nodes.map((n) => n.y));
      const maxX = Math.max(...board.nodes.map((n) => n.x + (nodeDims[n.id]?.width ?? n.width)));
      const maxY = Math.max(...board.nodes.map((n) => n.y + (nodeDims[n.id]?.height ?? n.height ?? 240)));
      const cw = Math.max(maxX - minX, 300);
      const ch = Math.max(maxY - minY, 300);
      const pad = 24;
      const usableH = rect.height - 130; // barras de cima e de baixo
      const zoom = Number(Math.min(0.9, Math.max(0.18, Math.min((rect.width - pad * 2 - 44) / cw, usableH / ch))).toFixed(2));
      const next = {
        x: 44 + (rect.width - 44 - cw * zoom) / 2 - minX * zoom,
        y: 62 + (usableH - ch * zoom) / 2 - minY * zoom,
        zoom,
      };
      viewportRef.current = next;
      setViewport(next);
    }, 450);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id, board.nodes.length]);

  const handleMinimapNavigate = useCallback(
    (next: { x: number; y: number; zoom: number }, commit: boolean) => {
      viewportRef.current = next;
      setViewport(next);
      if (commit) {
        onViewportChange(next);
      }
    },
    [onViewportChange]
  );

  // Global keyboard shortcuts (Space pan, Ctrl+/- zoom, Delete bulk, Ctrl+D duplicate, Mindmap Enter/Tab, V/T/P/M tools)
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      return (
        el.tagName === 'INPUT' ||
        el.tagName === 'TEXTAREA' ||
        el.tagName === 'SELECT' ||
        el.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      // Spacebar -> Hold to pan with hand cursor
      if (e.code === 'Space') {
        e.preventDefault();
        if ((e.target as HTMLElement)?.tagName === 'BUTTON') {
          (e.target as HTMLElement).blur();
        }
        if (!e.repeat) {
          setIsSpacePressed(true);
        }
        return;
      }

      // Ctrl/Cmd + Undo/Redo & Zoom shortcuts
      if (e.ctrlKey || e.metaKey) {
        const lowerKey = e.key.toLowerCase();
        if (lowerKey === 'z' || e.code === 'KeyZ') {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
          return;
        }
        if (lowerKey === 'y' || e.code === 'KeyY') {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (e.key === '=' || e.key === '+') {
          e.preventDefault();
          adjustZoom(0.15);
          return;
        }
        if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          adjustZoom(-0.15);
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          resetZoomTo100();
          return;
        }
        if ((lowerKey === 'd' || e.code === 'KeyD') && selectedNodeIds.length > 0) {
          e.preventDefault();
          handleDuplicateSelected();
          return;
        }
        if (lowerKey === 'a' || e.code === 'KeyA') {
          e.preventDefault();
          setSelectedNodeIds(board.nodes.filter((n) => n.type !== 'frame').map((n) => n.id));
          setSelectedEdgeId(null);
          return;
        }
        if (e.shiftKey && (lowerKey === 'e' || e.code === 'KeyE')) {
          e.preventDefault();
          setExportModalOpen(true);
          return;
        }
      }

      // Mindmap Enter / Tab when a single mindmap node is selected (even before inline editing!)
      if (primarySelectedNode && primarySelectedNode.type === 'mindmap') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleMindmapEnter(primarySelectedNode);
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          handleMindmapTab(primarySelectedNode);
          return;
        }
      }

      // Escape resets active tool / selection / modals
      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
        }
        setTool('select');
        setActiveFlyout(null);
        setSelectedNodeIds([]);
        setSelectedEdgeId(null);
        setInlineEditNodeId(null);
        setInspectorOpen(false);
        return;
      }

      // Delete / Backspace removes selected edge or bulk-selected nodes
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdgeId) {
          onDeleteEdge(selectedEdgeId);
          setSelectedEdgeId(null);
        } else if (selectedNodeIds.length === 1) {
          onDeleteNode(selectedNodeIds[0]);
          setSelectedNodeIds([]);
        } else if (selectedNodeIds.length > 1) {
          onDeleteNodesBatch(selectedNodeIds);
          setSelectedNodeIds([]);
        }
        return;
      }

      // ? toggles keyboard shortcuts panel, Shift+1 fits whole board
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '?') {
          e.preventDefault();
          setShortcutsOpen((v) => !v);
          return;
        }
        if (e.shiftKey && (e.key === '!' || e.code === 'Digit1')) {
          e.preventDefault();
          fitView();
          return;
        }
        const key = e.key.toLowerCase();
        if (key === 'v') {
          setTool('select');
          setActiveFlyout(null);
        } else if (key === 't') {
          setTool('text');
          setActiveFlyout(null);
        } else if (key === 'p') {
          setTool('draw');
          setActiveFlyout(null);
        } else if (key === 'h') {
          setTool((cur) => (cur === 'pan' ? 'select' : 'pan'));
          setActiveFlyout(null);
        } else if (key === 'm') {
          e.preventDefault();
          setMinimapOpen((v) => !v);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
        if (panStateRef.current) {
          panStateRef.current = null;
          setIsPanning(false);
          onViewportChange(viewportRef.current);
        }
      }
    };

    const onBlur = () => {
      setIsSpacePressed(false);
      if (panStateRef.current) {
        panStateRef.current = null;
        setIsPanning(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    adjustZoom,
    resetZoomTo100,
    fitView,
    shortcutsOpen,
    handleUndo,
    handleRedo,
    board.nodes,
    selectedNodeIds,
    selectedEdgeId,
    primarySelectedNode,
    handleDuplicateSelected,
    handleMindmapEnter,
    handleMindmapTab,
    onDeleteEdge,
    onDeleteNode,
    onDeleteNodesBatch,
    onViewportChange,
  ]);

  // Global Ctrl+V / Cmd+V clipboard image paste onto selected Landing Page (or Ad) block
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      if (e.defaultPrevented) return;
      if (textFlowModal.open || shortcutsOpen) return;
      if (
        !primarySelectedNode ||
        (primarySelectedNode.type !== 'landing_page' && primarySelectedNode.type !== 'ad')
      ) {
        return;
      }

      const items = Array.from(e.clipboardData?.items ?? []);
      const imageItem = items.find(
        (item) => item.kind === 'file' && item.type.startsWith('image/')
      );
      const file =
        imageItem?.getAsFile() ??
        Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
      if (!file) return;

      e.preventDefault();
      try {
        const compressed = await compressImageFile(file, 720, 115000);
        if (compressed) {
          onUpdateNode(primarySelectedNode.id, { imageUrl: compressed });
          onNotify?.(
            primarySelectedNode.type === 'landing_page'
              ? 'Imagem colada na Landing Page.'
              : 'Imagem colada no Criativo.'
          );
        }
      } catch {
        onNotify?.('Não foi possível colar a imagem da área de transferência.');
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [
    primarySelectedNode,
    textFlowModal.open,
    shortcutsOpen,
    onUpdateNode,
    onNotify,
  ]);

  const frameNodes = useMemo(
    () => board.nodes.filter((n) => n.type === 'frame'),
    [board.nodes]
  );
  const contentNodes = useMemo(
    () => board.nodes.filter((n) => n.type !== 'frame'),
    [board.nodes]
  );

  // Detect left-dock vertical overflow on smaller laptop screens
  useEffect(() => {
    const scrollEl = dockScrollRef.current;
    if (!scrollEl) return;
    const checkOverflow = () => {
      setDockHasOverflow(scrollEl.scrollHeight > scrollEl.clientHeight + 4);
    };
    checkOverflow();
    const ro = new ResizeObserver(checkOverflow);
    ro.observe(scrollEl);
    window.addEventListener('resize', checkOverflow);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', checkOverflow);
    };
  }, []);

  // Warn proactively when approaching either the current plan's block limit OR Firestore's hard limits
  const boardCapacityWarning = useMemo(() => {
    const nodeCount = board.nodes.length;
    const edgeCount = board.edges.length;
    const estimatedBytes = new TextEncoder().encode(JSON.stringify(board)).length;

    const effectiveMaxNodes = Math.min(
      BOARD_MAX_NODES,
      planLimits?.maxNodesPerBoard ?? BOARD_MAX_NODES
    );
    const effectiveWarnNodes = Math.min(
      BOARD_WARN_NODES,
      Math.max(1, Math.floor(effectiveMaxNodes * 0.8))
    );
    const effectiveCritNodes = Math.min(
      BOARD_CRIT_NODES,
      Math.max(effectiveWarnNodes + 1, Math.floor(effectiveMaxNodes * 0.92))
    );
    const isPlanCapped = effectiveMaxNodes < BOARD_MAX_NODES;
    const planLabel = PLAN_DEFINITIONS[planId]?.name ?? 'atual';

    const reasons: string[] = [];
    let level: 'ok' | 'warning' | 'critical' = 'ok';

    if (nodeCount >= effectiveCritNodes) {
      level = 'critical';
      reasons.push(`${nodeCount}/${effectiveMaxNodes} blocos`);
    } else if (nodeCount >= effectiveWarnNodes) {
      level = 'warning';
      reasons.push(`${nodeCount}/${effectiveMaxNodes} blocos`);
    }

    if (edgeCount >= BOARD_CRIT_EDGES) {
      level = 'critical';
      reasons.push(`${edgeCount}/${BOARD_MAX_EDGES} conexões`);
    } else if (edgeCount >= BOARD_WARN_EDGES) {
      if (level !== 'critical') level = 'warning';
      reasons.push(`${edgeCount}/${BOARD_MAX_EDGES} conexões`);
    }

    if (estimatedBytes >= BOARD_CRIT_DOC_BYTES) {
      level = 'critical';
      reasons.push(`${Math.round(estimatedBytes / 1024)} KB / 1.024 KB`);
    } else if (estimatedBytes >= BOARD_WARN_DOC_BYTES) {
      if (level !== 'critical') level = 'warning';
      reasons.push(`${Math.round(estimatedBytes / 1024)} KB / 1.024 KB`);
    }

    if (level === 'ok') return null;

    const hasHeavyImages = estimatedBytes >= BOARD_WARN_DOC_BYTES;
    const atNodePlanCap = isPlanCapped && nodeCount >= effectiveMaxNodes;
    const atHardCap =
      nodeCount >= effectiveMaxNodes ||
      edgeCount >= BOARD_MAX_EDGES ||
      estimatedBytes >= BOARD_MAX_DOC_BYTES;

    return {
      level,
      canUpgrade: isPlanCapped && nodeCount >= effectiveWarnNodes,
      key: `${board.id}:${planId}:${level}`,
      title: atNodePlanCap
        ? `Limite de ${effectiveMaxNodes} blocos do plano ${planLabel} atingido`
        : atHardCap
          ? 'Limite desta lousa atingido'
          : level === 'critical'
            ? 'Lousa muito próxima do limite'
            : 'Lousa chegando perto do limite',
      summary: reasons.join(' · '),
      tip:
        isPlanCapped && nodeCount >= effectiveWarnNodes
          ? `Seu plano ${planLabel} permite até ${effectiveMaxNodes} blocos por lousa. Faça upgrade para expandir até 80 ou 120 blocos por lousa.`
          : hasHeavyImages
            ? 'Imagens coladas pesam mais no salvamento. Remova prints antigos ou divida o fluxo em outra lousa na pasta do cliente (Ctrl+K).'
            : 'Para continuar crescendo sem cortes ao salvar, crie uma nova lousa na pasta do cliente (Ctrl+K).',
    };
  }, [board, planLimits?.maxNodesPerBoard, planId]);

  // Explicit world bounding box for the edges SVG so connectors & arrows never clip during high-res PNG/PDF export
  const edgesSvgBounds = useMemo(() => {
    let minX = -600;
    let minY = -600;
    let maxX = 2000;
    let maxY = 1400;
    for (const node of board.nodes) {
      const w = nodeDims[node.id]?.width ?? node.width ?? 280;
      const h = nodeDims[node.id]?.height ?? node.height ?? 200;
      if (node.x - 360 < minX) minX = node.x - 360;
      if (node.y - 360 < minY) minY = node.y - 360;
      if (node.x + w + 360 > maxX) maxX = node.x + w + 360;
      if (node.y + h + 360 > maxY) maxY = node.y + h + 360;
    }
    return {
      left: Math.floor(minX),
      top: Math.floor(minY),
      width: Math.max(1000, Math.ceil(maxX - minX)),
      height: Math.max(1000, Math.ceil(maxY - minY)),
    };
  }, [board.nodes, nodeDims]);

  const handleRunBoardExport = useCallback(
    async (request: BoardExportRequest) => {
      const worldEl = worldRef.current;
      if (!worldEl) return;

      setIsExporting(true);
      try {
        // Let React commit clean presentation state (no selection rings, no dashed animation)
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });

        const exportOpts = {
          worldEl,
          nodes: boardRef.current.nodes,
          nodeDims: nodeDimsRef.current,
          selectedNodeIds,
          boardTitle: boardRef.current.clientName,
          folderName,
          format: request.format,
          background: request.background,
          quality: request.quality,
          pdfLayout: request.pdfLayout,
          scope: request.scope,
          includeHeader: request.includeHeader,
        };

        if (request.copyToClipboard) {
          await copyBoardAsPng(exportOpts);
          onNotify?.('Imagem PNG copiada para a área de transferência.');
        } else if (request.format === 'pdf') {
          await exportBoardAsPdf(exportOpts);
          onNotify?.('PDF de alta resolução exportado.');
          setExportModalOpen(false);
        } else {
          await exportBoardAsPng(exportOpts);
          onNotify?.('Imagem PNG de alta resolução exportada.');
          setExportModalOpen(false);
        }
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'Não foi possível exportar a lousa.';
        onNotify?.(message);
      } finally {
        setIsExporting(false);
      }
    },
    [selectedNodeIds, folderName, onNotify]
  );

  // Subtle architectural grid scaling with zoom
  const gridStep = Math.max(18, 28 * viewport.zoom);
  const gridBgStyle: React.CSSProperties = {
    backgroundColor: '#0a0a0a',
    backgroundImage:
      'radial-gradient(rgba(161, 161, 170, 0.15) 1px, transparent 1px)',
    backgroundSize: `${gridStep}px ${gridStep}px`,
    backgroundPosition: `${viewport.x}px ${viewport.y}px`,
  };

  const canvasCursorClass = isPanning
    ? 'cursor-grabbing'
    : isPanMode
      ? 'cursor-grab'
      : tool === 'draw'
        ? 'cursor-crosshair'
        : tool === 'text'
          ? 'cursor-text'
          : 'cursor-default';

  const handleNodeDoubleClickInspector = (node: CanvasNode) => {
    if (
      node.type !== 'text' &&
      node.type !== 'shape' &&
      node.type !== 'mindmap' &&
      node.type !== 'note' &&
      node.type !== 'table' &&
      node.type !== 'drawing' &&
      node.type !== 'sales_funnel' &&
      node.type !== 'value_ladder'
    ) {
      setInspectorOpen(true);
    }
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#0a0a0a]">
      {/* Full-Bleed Canvas Viewport */}
      <div
        ref={containerRef}
        data-canvas-bg="true"
        style={gridBgStyle}
        onPointerDownCapture={handleCanvasPointerDownCapture}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={handleCanvasContextMenu}
        className={`relative flex-1 overflow-hidden overscroll-none touch-none select-none ${canvasCursorClass}`}
      >
        {/* Pan Overlay: active whenever Space is held or Hand tool is active */}
        {isPanMode && (
          <div
            className={`absolute inset-0 z-[25] ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          />
        )}

        {/* BOARD CAPACITY WARNING BANNER (Only visible when nearing 120 blocks / 240 edges / 1 MB Firestore cap) */}
        {boardCapacityWarning && dismissedCapacityKey !== boardCapacityWarning.key && (
          <div
            data-canvas-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            role="status"
            className={`absolute top-[62px] left-1/2 z-30 flex w-[min(520px,calc(100vw-96px))] -translate-x-1/2 items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-xl ${
              boardCapacityWarning.level === 'critical'
                ? 'border-rose-500/40 bg-[#161616]/95 text-rose-100'
                : 'border-amber-500/35 bg-[#161616]/95 text-amber-100'
            }`}
          >
            <AlertTriangle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                boardCapacityWarning.level === 'critical' ? 'text-rose-400' : 'text-amber-400'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold">{boardCapacityWarning.title}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    boardCapacityWarning.level === 'critical'
                      ? 'text-rose-300'
                      : 'text-amber-300'
                  }`}
                >
                  {boardCapacityWarning.summary}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-300/90">
                {boardCapacityWarning.tip}
              </p>
              {boardCapacityWarning.canUpgrade && onRequestUpgrade && (
                <button
                  type="button"
                  onClick={() =>
                    onRequestUpgrade(
                      `Você está usando ${boardCapacityWarning.summary} nesta lousa. Faça upgrade para ampliar sua capacidade.`
                    )
                  }
                  className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
                >
                  Fazer upgrade
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDismissedCapacityKey(boardCapacityWarning.key)}
              title="Dispensar aviso"
              aria-label="Dispensar aviso"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* MIRO-STYLE SLIM VERTICAL LEFT DOCK (Strictly bounded between top and bottom HUD bars) */}
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-none absolute top-[62px] bottom-[56px] left-3 z-30 flex items-center gap-2"
        >
          <div className="pointer-events-auto flex max-h-full w-10 flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#141414]/92 shadow-2xl backdrop-blur-xl sm:w-11">
            <div className="relative flex min-h-0 flex-1 flex-col">
              <div
                ref={dockScrollRef}
                data-palette-scroll="true"
                className="no-scrollbar flex min-h-0 flex-1 flex-col items-center gap-0.5 overflow-y-auto overscroll-contain py-1.5 [@media(min-height:740px)]:gap-1 [@media(min-height:740px)]:py-2"
              >
            {/* Select / Marquee */}
            <button
              type="button"
              onClick={() => {
                setTool('select');
                setActiveFlyout(null);
              }}
              title="Selecionar e arrastar em massa (V)"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                tool === 'select' && !isSpacePressed && !activeFlyout
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <MousePointer2 className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            <div className="my-0.5 h-px w-5 shrink-0 bg-white/[0.08] sm:w-6" />

            {/* Funnel / Marketing Blocks Flyout */}
            <button
              type="button"
              onClick={() => {
                setTool('select');
                setActiveFlyout((cur) => (cur === 'funnel' ? null : 'funnel'));
              }}
              title="Marketing, Funis & Automação (Blog, E-mail, Automação, Checkout, Webinar, Social...)"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                activeFlyout === 'funnel'
                  ? 'bg-white/[0.14] text-white'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Megaphone className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Direct Quick-Access: Visual Sales Funnel */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'sales_funnel',
                  label: 'Funil de Vendas',
                  accent: 'text-sky-400',
                  Icon: Filter,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('sales_funnel');
              }}
              title="Funil de Vendas desenhado e personalizável (clique ou arraste)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-sky-400/90 transition-colors hover:bg-white/[0.08] hover:text-sky-300 active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <Filter className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Direct Quick-Access: Russell Brunson Value Ladder */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'value_ladder',
                  label: 'Escada de Valor',
                  accent: 'text-amber-400',
                  Icon: TrendingUp,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('value_ladder');
              }}
              title="Escada de Valor estilo Russell Brunson (clique ou arraste)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-amber-400/90 transition-colors hover:bg-white/[0.08] hover:text-amber-300 active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <TrendingUp className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Editable Table */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'table',
                  label: 'Tabela',
                  accent: 'text-cyan-400',
                  Icon: Table2,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('table');
              }}
              title="Tabela editável (clique ou arraste para a lousa)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <Table2 className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Sticky Note */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'note',
                  label: 'Nota adesiva',
                  accent: 'text-amber-400',
                  Icon: StickyNote,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('note');
              }}
              title="Nota adesiva (clique ou arraste para a lousa)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <StickyNote className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Checklist Block */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'checklist',
                  label: 'Checklist',
                  accent: 'text-emerald-400',
                  Icon: ListChecks,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('checklist');
              }}
              title="Bloco de Checklist de tarefas (clique ou arraste para a lousa)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-emerald-400/90 transition-colors hover:bg-white/[0.08] hover:text-emerald-300 active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <ListChecks className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Free Text */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'text',
                  label: 'Texto livre',
                  accent: 'text-zinc-200',
                  Icon: Type,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                setActiveFlyout(null);
                setTool((cur) => (cur === 'text' ? 'select' : 'text'));
              }}
              title="Texto livre (T · clique ou arraste para a lousa)"
              className={`flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl transition-colors active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                tool === 'text'
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Type className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Shapes & Flowchart Flyout */}
            <button
              type="button"
              onClick={() => {
                setTool('select');
                setActiveFlyout((cur) => (cur === 'shapes' ? null : 'shapes'));
              }}
              title="Formas e Fluxograma livre"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                activeFlyout === 'shapes'
                  ? 'bg-white/[0.14] text-white'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Shapes className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Freehand Draw */}
            <button
              type="button"
              onClick={() => {
                setActiveFlyout(null);
                setTool((cur) => (cur === 'draw' ? 'select' : 'draw'));
              }}
              title="Desenhar à mão livre (P)"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                tool === 'draw'
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Pencil className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Chart */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'chart',
                  label: 'Gráfico',
                  accent: 'text-blue-400',
                  Icon: BarChart3,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('chart');
              }}
              title="Gráfico (clique ou arraste para a lousa)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <BarChart3 className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Mindmap */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'mindmap',
                  label: 'Mapa Mental',
                  accent: 'text-sky-400',
                  Icon: GitBranch,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('mindmap');
              }}
              title="Mapa Mental (clique ou arraste · Enter: irmão · Tab: sub-ramo)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <GitBranch className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            {/* Frame */}
            <button
              type="button"
              onPointerDown={(e) =>
                startPaletteDrag(e, {
                  type: 'frame',
                  label: 'Quadro / Seção',
                  accent: 'text-zinc-300',
                  Icon: Frame,
                })
              }
              onClick={() => {
                if (didPaletteDragRef.current) return;
                createNewNodeAtCenter('frame');
              }}
              title="Quadro / Seção (clique ou arraste para a lousa)"
              className="flex h-7 w-7 shrink-0 cursor-grab items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8"
            >
              <Frame className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>

            <div className="my-0.5 h-px w-5 shrink-0 bg-white/[0.08] sm:w-6" />

            {/* Hand / Pan Tool */}
            <button
              type="button"
              onClick={() => {
                setActiveFlyout(null);
                setTool((cur) => (cur === 'pan' ? 'select' : 'pan'));
              }}
              title="Mover lousa (ou segure Espaço)"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                isPanMode
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Hand className="h-3.5 w-3.5 [@media(min-height:740px)]:h-4 [@media(min-height:740px)]:w-4" />
            </button>
              </div>
              {dockHasOverflow && (
                <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-5 bg-gradient-to-t from-[#141414] to-transparent" />
              )}
            </div>

            {/* Pinned 3-dots "All Tools" overflow button (always visible on any screen height) */}
            <div className="flex shrink-0 flex-col items-center border-t border-white/[0.08] bg-[#141414]/98 py-1.5">
              <button
                type="button"
                onClick={() => {
                  setTool('select');
                  setActiveFlyout((cur) => (cur === 'all_tools' ? null : 'all_tools'));
                }}
                title="Ver todas as ferramentas e blocos da barra lateral"
                aria-label="Mais ferramentas"
                className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors [@media(min-height:740px)]:h-8 [@media(min-height:740px)]:w-8 ${
                  activeFlyout === 'all_tools'
                    ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                    : dockHasOverflow
                      ? 'bg-white/[0.06] text-zinc-200 hover:bg-white/[0.14] hover:text-white'
                      : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* FLYOUT 0: ALL TOOLS (Triggered by pinned 3-dots button) */}
          {activeFlyout === 'all_tools' && (
            <div
              data-palette-scroll="true"
              className="pointer-events-auto max-h-full w-64 max-w-[calc(100vw-72px)] overflow-y-auto overscroll-contain rounded-2xl border border-white/[0.1] bg-[#141414]/98 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="font-display text-xs font-semibold text-white">
                  Todas as Ferramentas
                </span>
                <button
                  type="button"
                  onClick={() => setActiveFlyout(null)}
                  aria-label="Fechar menu de ferramentas"
                  className="rounded p-0.5 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-2.5 px-1 text-[10px] text-zinc-500">
                Clique ou arraste blocos direto para a lousa
              </div>

              <div className="space-y-3">
                {/* Interactive Canvas Tools */}
                <div>
                  <div className="mb-1 px-1 text-[10px] font-semibold tracking-wide text-zinc-500">
                    Navegação & Criação
                  </div>
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTool('select');
                        setActiveFlyout(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium transition-colors ${
                        tool === 'select'
                          ? 'bg-white/[0.1] text-white'
                          : 'text-zinc-200 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <MousePointer2 className="h-3.5 w-3.5 text-zinc-300" />
                        Selecionar
                      </span>
                      <kbd className="font-mono text-[10px] text-zinc-500">V</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool((cur) => (cur === 'pan' ? 'select' : 'pan'));
                        setActiveFlyout(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium transition-colors ${
                        isPanMode
                          ? 'bg-white/[0.1] text-white'
                          : 'text-zinc-200 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Hand className="h-3.5 w-3.5 text-zinc-300" />
                        Mover lousa (Pan)
                      </span>
                      <kbd className="font-mono text-[10px] text-zinc-500">H</kbd>
                    </button>
                    <button
                      type="button"
                      onPointerDown={(e) =>
                        startPaletteDrag(e, {
                          type: 'text',
                          label: 'Texto livre',
                          accent: 'text-zinc-200',
                          Icon: Type,
                        })
                      }
                      onClick={() => {
                        if (didPaletteDragRef.current) return;
                        setTool('text');
                        setActiveFlyout(null);
                      }}
                      className="flex w-full cursor-grab items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing"
                    >
                      <span className="flex items-center gap-2">
                        <Type className="h-3.5 w-3.5 text-zinc-300" />
                        Texto livre
                      </span>
                      <kbd className="font-mono text-[10px] text-zinc-500">T</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool('draw');
                        setActiveFlyout(null);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Pencil className="h-3.5 w-3.5 text-zinc-300" />
                        Desenhar à mão livre
                      </span>
                      <kbd className="font-mono text-[10px] text-zinc-500">P</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveFlyout('funnel')}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Megaphone className="h-3.5 w-3.5 text-blue-400" />
                        Marketing & Funis
                      </span>
                      <span className="text-[10px] text-zinc-500">Abrir →</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveFlyout('shapes')}
                      className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Shapes className="h-3.5 w-3.5 text-zinc-300" />
                        Formas & Fluxograma
                      </span>
                      <span className="text-[10px] text-zinc-500">Abrir →</span>
                    </button>
                  </div>
                </div>

                {/* Quick Canvas Blocks (including bottom dock items like Chart, Mindmap, Frame) */}
                <div>
                  <div className="mb-1 px-1 text-[10px] font-semibold tracking-wide text-zinc-500">
                    Blocos & Diagramas
                  </div>
                  <div className="space-y-0.5">
                    {(
                      [
                        { type: 'sales_funnel', label: 'Funil de Vendas', accent: 'text-sky-400', Icon: Filter },
                        { type: 'value_ladder', label: 'Escada de Valor', accent: 'text-amber-400', Icon: TrendingUp },
                        { type: 'checklist', label: 'Checklist de Tarefas', accent: 'text-emerald-400', Icon: ListChecks },
                        { type: 'table', label: 'Tabela editável', accent: 'text-cyan-400', Icon: Table2 },
                        { type: 'chart', label: 'Gráfico', accent: 'text-blue-400', Icon: BarChart3 },
                        { type: 'mindmap', label: 'Mapa Mental', accent: 'text-sky-400', Icon: GitBranch },
                        { type: 'note', label: 'Nota adesiva', accent: 'text-amber-400', Icon: StickyNote },
                        { type: 'frame', label: 'Quadro / Seção', accent: 'text-zinc-300', Icon: Frame },
                      ] as const
                    ).map(({ type, label, accent, Icon }) => (
                      <button
                        key={type}
                        type="button"
                        onPointerDown={(e) =>
                          startPaletteDrag(e, { type, label, accent, Icon })
                        }
                        onClick={() => {
                          if (didPaletteDragRef.current) return;
                          createNewNodeAtCenter(type);
                        }}
                        className="flex w-full cursor-grab items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing"
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${accent}`} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FLYOUT 1: FUNNEL & MARKETING BLOCKS */}
          {activeFlyout === 'funnel' && (
            <div
              data-palette-scroll="true"
              className="pointer-events-auto max-h-full w-56 max-w-[calc(100vw-72px)] overflow-y-auto overscroll-contain rounded-2xl border border-white/[0.1] bg-[#141414]/96 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="font-display text-xs font-semibold text-white">
                  Marketing & Funis
                </span>
                <button
                  type="button"
                  onClick={() => setActiveFlyout(null)}
                  className="rounded p-0.5 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-2 px-1 text-[10px] text-zinc-500">
                Clique ou arraste para a lousa
              </div>
              <div className="space-y-3">
                {FUNNEL_PALETTE.map((sec) => (
                  <div key={sec.group}>
                    <div className="mb-1 px-1 text-[10px] font-semibold tracking-wide text-zinc-500">
                      {sec.group}
                    </div>
                    <div className="space-y-0.5">
                      {sec.items.map(({ type, label, accent, Icon }) => (
                        <button
                          key={type}
                          type="button"
                          onPointerDown={(e) =>
                            startPaletteDrag(e, { type, label, accent, Icon })
                          }
                          onClick={() => {
                            if (didPaletteDragRef.current) return;
                            createNewNodeAtCenter(type);
                          }}
                          className="flex w-full cursor-grab items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white active:cursor-grabbing"
                        >
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${accent}`} />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FLYOUT 2: SHAPES & FLOWCHART */}
          {activeFlyout === 'shapes' && (
            <div
              data-palette-scroll="true"
              className="pointer-events-auto max-h-full w-56 max-w-[calc(100vw-72px)] overflow-y-auto overscroll-contain rounded-2xl border border-white/[0.1] bg-[#141414]/96 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-1 flex items-center justify-between px-0.5">
                <span className="font-display text-xs font-semibold text-white">
                  Formas & Fluxograma
                </span>
                <button
                  type="button"
                  onClick={() => setActiveFlyout(null)}
                  className="rounded p-0.5 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mb-2 px-0.5 text-[10px] text-zinc-500">
                Clique ou arraste para a lousa
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {SHAPE_OPTIONS.map(({ kind, label, desc, Icon }) => (
                  <button
                    key={kind}
                    type="button"
                    onPointerDown={(e) =>
                      startPaletteDrag(e, {
                        type: 'shape',
                        label,
                        accent: 'text-zinc-200',
                        Icon,
                        options: {
                          shapeKind: kind,
                          shapeTone: selectedShapeTone,
                        },
                      })
                    }
                    onClick={() => {
                      if (didPaletteDragRef.current) return;
                      createNewNodeAtCenter('shape', {
                        shapeKind: kind,
                        shapeTone: selectedShapeTone,
                      });
                    }}
                    className="flex cursor-grab flex-col items-start gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 text-left transition-colors hover:border-white/[0.2] hover:bg-white/[0.07] active:cursor-grabbing"
                  >
                    <Icon className="h-4 w-4 text-zinc-200" />
                    <div className="text-[11px] font-semibold text-zinc-100">{label}</div>
                    <div className="text-[10px] text-zinc-500">{desc}</div>
                  </button>
                ))}
              </div>

              <div className="mt-3 border-t border-white/[0.07] pt-2.5">
                <div className="mb-1.5 text-[10px] font-medium text-zinc-400">Cor padrão</div>
                <div className="flex items-center gap-1.5">
                  {SHAPE_TONE_SWATCHES.map((s) => (
                    <button
                      key={s.tone}
                      type="button"
                      title={s.label}
                      onClick={() => setSelectedShapeTone(s.tone)}
                      className={`h-5 w-5 rounded-full ${s.swatch} transition-transform ${
                        selectedShapeTone === s.tone
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DRAW TOOL MINI-BAR */}
          {tool === 'draw' && (
            <div className="pointer-events-auto flex flex-col gap-2.5 rounded-2xl border border-white/[0.1] bg-[#141414]/96 p-2.5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center gap-1.5">
                {DRAW_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => setDrawColor(c.hex)}
                    style={{ backgroundColor: c.hex }}
                    className={`h-5 w-5 rounded-full transition-transform ${
                      drawColor === c.hex
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between gap-1 border-t border-white/[0.07] pt-2">
                <div className="flex items-center gap-1">
                  {DRAW_WIDTHS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setDrawWidth(w)}
                      title={`Espessura ${w}px`}
                      className={`flex h-6 w-7 items-center justify-center rounded-md transition-colors ${
                        drawWidth === w
                          ? 'bg-white/[0.16] text-white'
                          : 'text-zinc-400 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="rounded-full bg-current"
                        style={{ width: Math.min(14, w * 2 + 4), height: Math.max(2, w) }}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTool('select')}
                  className="rounded-md px-2 py-1 text-[10px] font-medium text-zinc-400 hover:bg-white/[0.07] hover:text-white"
                >
                  Concluir
                </button>
              </div>
            </div>
          )}
        </div>

        {/* CONTEXTUAL BOTTOM-CENTER FLOATING BAR (Lifts above bottom corner capsules on laptop widths to avoid collisions) */}
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          data-palette-scroll="true"
          className="pointer-events-none fixed bottom-14 left-1/2 z-40 max-w-[calc(100vw-112px)] -translate-x-1/2 2xl:bottom-3.5 2xl:max-w-[calc(100vw-540px)]"
        >
          {/* Mode hint for Text / Draw */}
          {(tool === 'text' || tool === 'draw') && selectedNodeIds.length === 0 && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#141414]/95 px-3 py-1.5 text-xs text-zinc-200 shadow-2xl backdrop-blur-xl">
              <span className="h-2 w-2 rounded-full bg-zinc-200" />
              <span className="whitespace-nowrap">
                {tool === 'text'
                  ? 'Clique na lousa para inserir texto'
                  : 'Arraste na lousa para desenhar · Espaço move a tela'}
              </span>
              <button
                type="button"
                onClick={() => setTool('select')}
                className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                Esc
              </button>
            </div>
          )}

          {/* BULK SELECTION BAR (2+ nodes) */}
          {selectedNodeIds.length > 1 && (
            <div className="no-scrollbar pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.12] bg-[#141414]/96 px-2 py-1.5 shadow-2xl backdrop-blur-xl">
              <span className="px-2 font-mono text-xs font-semibold text-zinc-100 whitespace-nowrap tabular-nums">
                {selectedNodeIds.length} selecionados
              </span>
              <div className="h-4 w-px shrink-0 bg-white/10" />
              <button
                type="button"
                onClick={() => handleBulkAlign('left')}
                title="Alinhar à esquerda"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              >
                <AlignStartVertical className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleBulkAlign('top')}
                title="Alinhar ao topo"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              >
                <AlignStartHorizontal className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleBulkAlign('distribute_h')}
                title="Distribuir horizontalmente"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              >
                <AlignHorizontalJustifyStart className="h-3.5 w-3.5" />
              </button>
              <div className="h-4 w-px shrink-0 bg-white/10" />
              <button
                type="button"
                onClick={() => runAutoLayoutFor(selectedNodeIds)}
                title="Organizar apenas os blocos selecionados (mantém o resto da lousa intacto)"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.15]"
              >
                <Wand2 className="h-3.5 w-3.5 text-sky-400" />
                Organizar seleção
              </button>
              {selectedBulkConnectedIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => toggleFlowAutoOrganize(selectedBulkConnectedIds)}
                  title={
                    isSelectedBulkAuto
                      ? 'Auto-organização ativa só neste fluxo (clique para desativar)'
                      : 'Ativar auto-organização automática apenas neste fluxo'
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
                    isSelectedBulkAuto
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Auto fluxo</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isSelectedBulkAuto ? 'bg-emerald-600' : 'bg-zinc-600'
                    }`}
                  />
                </button>
              )}
              <div className="h-4 w-px shrink-0 bg-white/10" />
              <button
                type="button"
                onClick={() => {
                  if (planLimits && !planLimits.allowAiFlow) {
                    onRequestUpgrade?.(
                      'A IA Lousa ↔ Texto está disponível nos planos Pro e Plus.'
                    );
                    return;
                  }
                  setTextFlowModal({ open: true, tab: 'describe' });
                }}
                title="Descrever os blocos selecionados em texto"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              >
                <FileText className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleDuplicateSelected()}
                title="Duplicar seleção (Ctrl+D)"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-200 hover:bg-white/[0.08]"
              >
                <Copy className="h-3.5 w-3.5" />
                Duplicar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNodesBatch(selectedNodeIds);
                  setSelectedNodeIds([]);
                }}
                title="Excluir seleção (Del)"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-400 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir
              </button>
              <button
                type="button"
                onClick={() => setSelectedNodeIds([])}
                title="Limpar seleção"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* SINGLE NODE CONTEXTUAL MINI-BAR */}
          {primarySelectedNode && selectedNodeIds.length === 1 && (
            <div className="no-scrollbar pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.12] bg-[#141414]/96 px-2 py-1.5 shadow-2xl backdrop-blur-xl">
              {/* Quick color swatches for Campaign, Funnel & Card blocks */}
              {COLORABLE_CARD_TYPES.has(primarySelectedNode.type) && (
                <>
                  <div className="flex shrink-0 items-center gap-1 px-1">
                    {CARD_TONE_SWATCHES.map((s) => {
                      const activeTone =
                        primarySelectedNode.accentColor ??
                        DEFAULT_CARD_TONE[primarySelectedNode.type] ??
                        'slate';
                      return (
                        <button
                          key={s.tone}
                          type="button"
                          title={`Cor: ${s.label}`}
                          onClick={() =>
                            onUpdateNode(primarySelectedNode.id, { accentColor: s.tone })
                          }
                          className={`h-4 w-4 rounded-full transition-transform ${s.swatch} ${
                            activeTone === s.tone
                              ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {/* Quick controls by node type */}
              {primarySelectedNode.type === 'shape' && (
                <>
                  <div className="flex shrink-0 items-center gap-1 px-1">
                    {SHAPE_TONE_SWATCHES.map((s) => (
                      <button
                        key={s.tone}
                        type="button"
                        title={s.label}
                        onClick={() =>
                          onUpdateNode(primarySelectedNode.id, { shapeTone: s.tone })
                        }
                        className={`h-4 w-4 rounded-full ${s.swatch} ${
                          (primarySelectedNode.shapeTone ?? 'blue') === s.tone
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {primarySelectedNode.type === 'text' && (
                <>
                  <div className="flex shrink-0 items-center gap-0.5 px-0.5">
                    {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => onUpdateNode(primarySelectedNode.id, { textSize: sz })}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] uppercase ${
                          (primarySelectedNode.textSize ?? 'lg') === sz
                            ? 'bg-zinc-100 font-semibold text-zinc-950'
                            : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                  <div className="flex shrink-0 items-center gap-1 px-1">
                    {DRAW_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          onUpdateNode(primarySelectedNode.id, { textColor: c.hex })
                        }
                        style={{ backgroundColor: c.hex }}
                        className={`h-4 w-4 rounded-full ${
                          (primarySelectedNode.textColor ?? '#f8fafc') === c.hex
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {primarySelectedNode.type === 'note' && (
                <>
                  <div className="flex shrink-0 items-center gap-1 px-1">
                    {NOTE_SWATCHES.map((s) => (
                      <button
                        key={s.tone}
                        type="button"
                        onClick={() => onUpdateNode(primarySelectedNode.id, { tone: s.tone })}
                        className={`h-4 w-4 rounded-full ${s.swatch} ${
                          (primarySelectedNode.tone ?? 'yellow') === s.tone
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {primarySelectedNode.type === 'drawing' && (
                <>
                  <div className="flex shrink-0 items-center gap-1 px-1">
                    {DRAW_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() =>
                          onUpdateNode(primarySelectedNode.id, { strokeColor: c.hex })
                        }
                        style={{ backgroundColor: c.hex }}
                        className={`h-4 w-4 rounded-full ${
                          (primarySelectedNode.strokeColor ?? '#60a5fa') === c.hex
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {primarySelectedNode.type === 'mindmap' && (() => {
                const isRoot = !findMindmapParent(primarySelectedNode);
                const isBox = primarySelectedNode.mindmapVariant
                  ? primarySelectedNode.mindmapVariant === 'box'
                  : isRoot;
                const currentSize = primarySelectedNode.textSize ?? (isBox ? 'lg' : 'md');
                const isBold = primarySelectedNode.mindmapBold ?? isBox;
                const isItalic = Boolean(primarySelectedNode.mindmapItalic);
                const activeColor = primarySelectedNode.mindmapColor || '#3b82f6';
                const sampleEdge = board.edges.find(
                  (e) => e.from === primarySelectedNode.id || e.to === primarySelectedNode.id
                );
                const isElbow = sampleEdge?.style === 'elbow';

                return (
                  <>
                    {/* Font Size */}
                    <div className="flex shrink-0 items-center gap-0.5 px-0.5">
                      {(
                        [
                          { id: 'sm', label: '12' },
                          { id: 'md', label: '14' },
                          { id: 'lg', label: '17' },
                          { id: 'xl', label: '22' },
                        ] as const
                      ).map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          title={`Tamanho ${sz.label}px`}
                          onClick={() =>
                            onUpdateNode(primarySelectedNode.id, { textSize: sz.id })
                          }
                          className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums transition-colors ${
                            currentSize === sz.id
                              ? 'bg-zinc-100 font-semibold text-zinc-950'
                              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>

                    <div className="h-4 w-px shrink-0 bg-white/10" />

                    {/* Bold & Italic */}
                    <button
                      type="button"
                      title="Negrito"
                      onClick={() =>
                        onUpdateNode(primarySelectedNode.id, { mindmapBold: !isBold })
                      }
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isBold
                          ? 'bg-white/15 text-white'
                          : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Itálico"
                      onClick={() =>
                        onUpdateNode(primarySelectedNode.id, { mindmapItalic: !isItalic })
                      }
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isItalic
                          ? 'bg-white/15 text-white'
                          : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </button>

                    <div className="h-4 w-px shrink-0 bg-white/10" />

                    {/* Branch Color Swatches */}
                    <div className="flex shrink-0 items-center gap-1 px-1">
                      {MINDMAP_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          title={`Cor do ramo: ${c.label}`}
                          onClick={() => recolorMindmapBranch(primarySelectedNode, c.hex)}
                          style={{ backgroundColor: c.hex }}
                          className={`h-4 w-4 rounded-full transition-transform ${
                            activeColor === c.hex
                              ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="h-4 w-px shrink-0 bg-white/10" />

                    {/* Node Style: Clean Text vs Boxed */}
                    <button
                      type="button"
                      title={isBox ? 'Mudar para texto limpo' : 'Mudar para caixa com borda'}
                      onClick={() =>
                        onUpdateNode(primarySelectedNode.id, {
                          mindmapVariant: isBox ? 'clean' : 'box',
                        })
                      }
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isBox
                          ? 'bg-white/[0.15] text-white'
                          : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <Square className="h-3.5 w-3.5" />
                    </button>

                    {/* Branch Line Style: Curved vs Orthogonal Elbow */}
                    <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                      <button
                        type="button"
                        title="Linhas curvas orgânicas"
                        onClick={() => setMindmapTreeEdgeStyle(primarySelectedNode, 'curved')}
                        className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                          !isElbow
                            ? 'bg-zinc-100 text-zinc-950'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Spline className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Linhas ortogonais (cotovelo)"
                        onClick={() => setMindmapTreeEdgeStyle(primarySelectedNode, 'elbow')}
                        className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                          isElbow
                            ? 'bg-zinc-100 text-zinc-950'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <CornerDownRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="h-4 w-px shrink-0 bg-white/10" />

                    {/* Quick Branch Triggers */}
                    <button
                      type="button"
                      title="Criar ramificação irmã (Enter)"
                      onClick={() => handleMindmapEnter(primarySelectedNode)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.09]"
                    >
                      <GitBranchPlus className="h-3.5 w-3.5 text-sky-400" />
                      <span className="hidden sm:inline">Enter</span>
                    </button>
                    <button
                      type="button"
                      title="Criar sub-ramo (Tab)"
                      onClick={() => handleMindmapTab(primarySelectedNode)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.09]"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-violet-400" />
                      <span className="hidden sm:inline">Tab</span>
                    </button>
                    <div className="h-4 w-px shrink-0 bg-white/10" />
                  </>
                );
              })()}

              {selectedSingleFlowIds.length >= 2 && (
                <>
                  <button
                    type="button"
                    onClick={() => runAutoLayoutFor(selectedSingleFlowIds)}
                    title="Organizar apenas este fluxo conectado"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-200 whitespace-nowrap transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-sky-400" />
                    <span className="hidden md:inline">Organizar fluxo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlowAutoOrganize(selectedSingleFlowIds)}
                    title={
                      isSelectedSingleFlowAuto
                        ? 'Auto-organizar ativo apenas neste fluxo (clique para desativar)'
                        : 'Ativar auto-organização automática apenas neste fluxo'
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelectedSingleFlowAuto
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Auto</span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isSelectedSingleFlowAuto ? 'bg-emerald-600' : 'bg-zinc-600'
                      }`}
                    />
                  </button>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              {(primarySelectedNode.type === 'sales_funnel' ||
                primarySelectedNode.type === 'value_ladder') && (
                <>
                  <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                    {(primarySelectedNode.type === 'sales_funnel'
                      ? [
                          { label: 'P', w: 340 },
                          { label: 'M', w: 460 },
                          { label: 'G', w: 620 },
                          { label: 'XL', w: 840 },
                        ]
                      : [
                          { label: 'P', w: 420 },
                          { label: 'M', w: 560 },
                          { label: 'G', w: 740 },
                          { label: 'XL', w: 960 },
                        ]
                    ).map((sz) => (
                      <button
                        key={sz.label}
                        type="button"
                        title={`Tamanho ${sz.label} (${sz.w}px)`}
                        onClick={() =>
                          onUpdateNode(primarySelectedNode.id, {
                            width: sz.w,
                            height: undefined,
                          })
                        }
                        className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors ${
                          Math.abs(primarySelectedNode.width - sz.w) <= 35 &&
                          !primarySelectedNode.height
                            ? 'bg-zinc-100 text-zinc-950'
                            : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>
                  <div className="h-4 w-px shrink-0 bg-white/10" />
                </>
              )}

              <button
                type="button"
                onClick={() => setInspectorOpen((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  inspectorOpen
                    ? 'bg-zinc-100 font-semibold text-zinc-950'
                    : 'text-zinc-200 hover:bg-white/[0.08]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Propriedades
              </button>

              <button
                type="button"
                onClick={() => handleDuplicateSelected(primarySelectedNode)}
                title="Duplicar (Ctrl+D)"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-white/[0.08] hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNode(primarySelectedNode.id);
                  setSelectedNodeIds([]);
                }}
                title="Excluir (Del)"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* TRANSFORMED INFINITE CANVAS WORLD */}
        <div
          ref={worldRef}
          data-canvas-bg="true"
          style={{
            transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 h-0 w-0"
        >
          {/* Layer 1: Frames */}
          {frameNodes.map((node) => (
            <div key={node.id} data-export-node-id={node.id}>
              <CanvasNodeCard
                node={node}
                selected={isExporting ? false : selectedNodeSet.has(node.id)}
                isEditingInline={isExporting ? false : inlineEditNodeId === node.id}
                connectingFromNodeId={isExporting ? null : (connecting?.fromNodeId ?? null)}
                onPointerDownDrag={handleNodePointerDown}
                onStartResize={handleStartResize}
                onSelect={handleSelectNode}
                onStartInlineEdit={(id) => setInlineEditNodeId(id)}
                onEndInlineEdit={() =>
                  setInlineEditNodeId((cur) => (cur === node.id ? null : cur))
                }
                onUpdateNode={onUpdateNode}
                onStartConnect={handleStartConnect}
                onFinishConnect={handleFinishConnect}
                onToggleChecklist={handleToggleChecklist}
                onBranchMindmap={spawnMindmapChild}
                onMindmapEnter={handleMindmapEnter}
                onMindmapTab={handleMindmapTab}
                onQuickSpawnNext={handleQuickSpawnNext}
                onCreateChartFromTable={handleCreateChartFromTable}
                onSyncChartFromTable={handleSyncChartFromTable}
                registerNodeRef={registerNodeRef}
              />
            </div>
          ))}

          {/* Layer 2: Directional SVG Connections + Live Drawing Stroke */}
          <svg
            className="pointer-events-none absolute overflow-visible"
            width={edgesSvgBounds.width}
            height={edgesSvgBounds.height}
            viewBox={`${edgesSvgBounds.left} ${edgesSvgBounds.top} ${edgesSvgBounds.width} ${edgesSvgBounds.height}`}
            style={{
              left: edgesSvgBounds.left,
              top: edgesSvgBounds.top,
              zIndex: 6,
            }}
          >
            <defs>
              {(Object.entries(EDGE_COLORS) as [EdgeTone, string][]).map(([tone, hex]) => (
                <marker
                  key={tone}
                  id={`arrow-${tone}`}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={hex} />
                </marker>
              ))}
            </defs>

            {board.edges.map((edge) => {
              const fromNode = board.nodes.find((n) => n.id === edge.from);
              const toNode = board.nodes.find((n) => n.id === edge.to);
              if (!fromNode || !toNode) return null;

              const isMindmapEdge =
                fromNode.type === 'mindmap' && toNode.type === 'mindmap';

              const p1 = getPortPoint(fromNode, edge.fromSide, nodeDims[fromNode.id]);
              const p2 = getPortPoint(toNode, edge.toSide, nodeDims[toNode.id]);
              const { path, midX, midY } = buildEdgePath(
                p1,
                edge.fromSide,
                p2,
                edge.toSide,
                edge.style ?? 'curved',
                isMindmapEdge
              );
              const tone: EdgeTone = edge.tone ?? 'blue';
              const strokeColor =
                edge.color ||
                (isMindmapEdge ? toNode.mindmapColor || '#3b82f6' : EDGE_COLORS[tone]);
              const isSelected = !isExporting && selectedEdgeId === edge.id;
              const isHighlighted =
                !isExporting &&
                (isSelected ||
                  selectedNodeSet.has(edge.from) ||
                  selectedNodeSet.has(edge.to));
              const showFlowAnimation = animateFlow && !isExporting;

              return (
                <g
                  key={edge.id}
                  data-export-edge-from={edge.from}
                  data-export-edge-to={edge.to}
                  className="pointer-events-auto cursor-pointer"
                >
                  <path
                    d={path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="18"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(edge.id);
                      setSelectedNodeIds([]);
                      setInspectorOpen(true);
                    }}
                  />
                  {!isMindmapEdge && (isHighlighted || showFlowAnimation) && (
                    <path
                      d={path}
                      fill="none"
                      stroke={strokeColor}
                      strokeOpacity={isSelected ? 0.28 : 0.14}
                      strokeWidth={7}
                      strokeLinecap="round"
                      className="pointer-events-none"
                    />
                  )}
                  <path
                    d={path}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={
                      isExporting
                        ? 0.9
                        : isMindmapEdge
                          ? isSelected
                            ? 1
                            : 0.92
                          : isHighlighted
                            ? 0.95
                            : showFlowAnimation
                              ? 0.45
                              : 0.65
                    }
                    strokeWidth={isSelected ? 2.8 : isMindmapEdge ? 2.2 : 2}
                    strokeDasharray={edge.mode === 'manual' ? '7 6' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    markerEnd={isMindmapEdge ? undefined : `url(#arrow-${tone})`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(edge.id);
                      setSelectedNodeIds([]);
                      setInspectorOpen(true);
                    }}
                  />
                  {showFlowAnimation && !isMindmapEdge && edge.mode !== 'manual' && (
                    <path
                      d={path}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={2.4}
                      strokeLinecap="round"
                      className="animate-flow-edge pointer-events-none"
                    />
                  )}
                  {(edge.label || edge.mode) && (() => {
                    const isManual = edge.mode === 'manual';
                    const tag = edge.mode ? (isManual ? '✋ MANUAL' : '⚡ AUTO') : '';
                    const text = edge.label ?? '';
                    const textW = text.length * 6.9;
                    const tagW = tag ? tag.length * 6.2 + 12 : 0;
                    const gap = tag && text ? 8 : 0;
                    const total = textW + tagW + gap + 22;
                    const left = -total / 2;
                    return (
                    <g
                      transform={`translate(${midX}, ${midY})`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeIds([]);
                        setInspectorOpen(true);
                      }}
                    >
                      <rect
                        x={left}
                        y={-11.5}
                        width={total}
                        height={23}
                        rx={6}
                        fill="#141414"
                        stroke={isSelected ? strokeColor : isManual ? 'rgba(251,191,36,0.45)' : 'rgba(255,255,255,0.12)'}
                        strokeDasharray={isManual && !isSelected ? '3 3' : undefined}
                        strokeWidth={isSelected ? 1.6 : 1}
                      />
                      {tag && (
                        <>
                          <rect
                            x={left + 5}
                            y={-7.5}
                            width={tagW}
                            height={15}
                            rx={4}
                            fill={isManual ? 'rgba(251,191,36,0.16)' : 'rgba(52,211,153,0.14)'}
                          />
                          <text
                            x={left + 5 + tagW / 2}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={isManual ? '#fcd34d' : '#6ee7b7'}
                            className="font-mono text-[8.5px] font-bold select-none"
                          >
                            {tag}
                          </text>
                        </>
                      )}
                      {text && (
                        <text
                          x={left + (tag ? 5 + tagW + gap : 11) + textW / 2}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="fill-zinc-200 font-mono text-[10.5px] font-medium select-none"
                        >
                          {text}
                        </text>
                      )}
                    </g>
                    );
                  })()}
                </g>
              );
            })}

            {/* Live Connection Draft Preview */}
            {!isExporting && connecting && (() => {
              const fromNode = board.nodes.find((n) => n.id === connecting.fromNodeId);
              if (!fromNode) return null;
              const p1 = getPortPoint(fromNode, connecting.fromSide, nodeDims[fromNode.id]);
              const { path } = buildEdgePath(
                p1,
                connecting.fromSide,
                { x: connecting.cursorX, y: connecting.cursorY },
                'left',
                'curved'
              );
              return (
                <path
                  d={path}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth={2.2}
                  strokeDasharray="6 6"
                  markerEnd="url(#arrow-blue)"
                />
              );
            })()}

            {/* Live Freehand Drawing Stroke Preview */}
            {!isExporting && liveStroke && liveStroke.length > 0 && (
              <path
                d={buildSmoothSvgPath(liveStroke)}
                fill="none"
                stroke={drawColor}
                strokeWidth={drawWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Layer 3: Content Nodes */}
          {contentNodes.map((node) => (
            <div
              key={node.id}
              data-export-node-id={node.id}
              onDoubleClick={() => handleNodeDoubleClickInspector(node)}
            >
              <CanvasNodeCard
                node={node}
                selected={isExporting ? false : selectedNodeSet.has(node.id)}
                isEditingInline={isExporting ? false : inlineEditNodeId === node.id}
                connectingFromNodeId={isExporting ? null : (connecting?.fromNodeId ?? null)}
                onPointerDownDrag={handleNodePointerDown}
                onStartResize={handleStartResize}
                onSelect={handleSelectNode}
                onStartInlineEdit={(id) => {
                  onBreakHistoryCoalesce?.();
                  setInlineEditNodeId(id);
                }}
                onEndInlineEdit={() => {
                  onBreakHistoryCoalesce?.();
                  setInlineEditNodeId((cur) => (cur === node.id ? null : cur));
                }}
                onUpdateNode={onUpdateNode}
                onStartConnect={handleStartConnect}
                onFinishConnect={handleFinishConnect}
                onToggleChecklist={handleToggleChecklist}
                onBranchMindmap={spawnMindmapChild}
                onMindmapEnter={handleMindmapEnter}
                onMindmapTab={handleMindmapTab}
                isMindmapRoot={node.type === 'mindmap' && !findMindmapParent(node)}
                onQuickSpawnNext={handleQuickSpawnNext}
                onCreateChartFromTable={handleCreateChartFromTable}
                onSyncChartFromTable={handleSyncChartFromTable}
                diagramTemplates={diagramTemplates}
                onSaveDiagramTemplate={handleSaveTemplateWithToast}
                onDeleteDiagramTemplate={handleDeleteTemplateWithToast}
                registerNodeRef={registerNodeRef}
              />
            </div>
          ))}
        </div>

        {/* MARQUEE BULK-SELECTION RECTANGLE */}
        {marquee &&
          (Math.abs(marquee.curX - marquee.startX) > 4 ||
            Math.abs(marquee.curY - marquee.startY) > 4) && (
            <div
              className="pointer-events-none absolute z-30 rounded-sm border border-blue-400 bg-blue-500/15"
              style={{
                left: Math.min(marquee.startX, marquee.curX),
                top: Math.min(marquee.startY, marquee.curY),
                width: Math.abs(marquee.curX - marquee.startX),
                height: Math.abs(marquee.curY - marquee.startY),
              }}
            />
          )}

        {/* FLOATING DRAG-FROM-DOCK GHOST PREVIEW */}
        {paletteDrag?.isDragging && (() => {
          const DragIcon = paletteDrag.Icon;
          return (
            <div
              className="pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-xl border border-white/20 bg-[#161616]/95 px-3 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur-xl"
              style={{
                left: paletteDrag.curX,
                top: paletteDrag.curY,
              }}
            >
              <DragIcon className={`h-4 w-4 shrink-0 ${paletteDrag.accent ?? 'text-zinc-200'}`} />
              <span>{paletteDrag.label}</span>
              <span className="ml-1 text-[10px] text-zinc-400">Solte para criar</span>
            </div>
          );
        })()}

        {/* MIRO-STYLE COMPACT BOTTOM-LEFT UNDO / REDO CAPSULE */}
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-3 z-30 flex items-center gap-0.5 rounded-xl border border-white/[0.09] bg-[#141414]/92 p-1 shadow-2xl backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
              canUndo
                ? 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                : 'cursor-not-allowed text-zinc-600'
            }`}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            title="Refazer (Ctrl+Shift+Z)"
            aria-label="Refazer"
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
              canRedo
                ? 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                : 'cursor-not-allowed text-zinc-600'
            }`}
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />
          <button
            type="button"
            onClick={() => setShortcutsOpen((v) => !v)}
            title="Atalhos de teclado (?)"
            aria-label="Atalhos de teclado"
            className={`hidden h-7 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium transition-colors sm:flex ${
              shortcutsOpen
                ? 'bg-zinc-100 text-zinc-950'
                : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Atalhos</span>
          </button>
        </div>

        {/* MIRO-STYLE COMPACT BOTTOM-RIGHT AUTO-ORGANIZE + ZOOM CAPSULE */}
        <div
          data-canvas-ui="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-3 bottom-3 z-30 flex items-center gap-1.5"
        >
          {/* Raio-X da lousa */}
          <div className="flex items-center rounded-xl border border-white/[0.09] bg-[#141414]/92 p-1 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => {
                setInsightsOpen((v) => !v);
                setInspectorOpen(false);
              }}
              title="Raio-X da lousa: pendências do fluxo e resumo da estratégia"
              className={`relative inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium whitespace-nowrap transition-colors lg:px-2.5 ${
                insightsOpen ? 'bg-gold-400 text-black' : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <ScanSearch className={`h-3.5 w-3.5 shrink-0 ${insightsOpen ? '' : 'text-gold-300'}`} />
              <span className="hidden lg:inline">Raio-X</span>
              {insightsAlertCount > 0 && !insightsOpen && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 font-mono text-[9.5px] font-bold text-black">
                  {insightsAlertCount}
                </span>
              )}
            </button>
          </div>

          {/* Scoped Organize Control (Selection / Flow / Whole Board) + Active Per-Flow Auto Indicator */}
          <div className="flex items-center gap-0.5 rounded-xl border border-white/[0.09] bg-[#141414]/92 p-1 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => {
                if (selectedNodeIds.length > 1) {
                  runAutoLayoutFor(selectedNodeIds);
                } else if (selectedSingleFlowIds.length >= 2) {
                  runAutoLayoutFor(selectedSingleFlowIds);
                } else {
                  runAutoLayoutFor();
                }
              }}
              title={
                selectedNodeIds.length > 1
                  ? 'Organizar somente os blocos selecionados'
                  : selectedSingleFlowIds.length >= 2
                    ? 'Organizar somente o fluxo selecionado'
                    : 'Organizar todos os blocos da lousa (Ctrl+Z para desfazer)'
              }
              className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap lg:px-2.5"
            >
              <Wand2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="hidden lg:inline">
                {selectedNodeIds.length > 1
                  ? 'Organizar seleção'
                  : selectedSingleFlowIds.length >= 2
                    ? 'Organizar fluxo'
                    : 'Organizar'}
              </span>
            </button>
            {activeAutoFlows.length > 0 && (
              <>
                <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />
                <button
                  type="button"
                  onClick={clearAllAutoFlows}
                  title="Desativar auto-organização de todos os fluxos ativos"
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.08] px-2 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="hidden md:inline">
                    Auto ({activeAutoFlows.length})
                  </span>
                  <X className="h-3 w-3 opacity-70" />
                </button>
              </>
            )}
          </div>

          {/* Zoom & View Capsule */}
          <div className="flex items-center gap-0.5 rounded-xl border border-white/[0.09] bg-[#141414]/92 p-1 shadow-2xl backdrop-blur-xl">
            <button
              type="button"
              onClick={() => {
                const next: NavInputMode = navMode === 'trackpad' ? 'mouse' : 'trackpad';
                setNavMode(next);
                onNotify?.(
                  next === 'trackpad'
                    ? 'Modo Touchpad: 2 dedos movem a lousa, pinça dá zoom.'
                    : 'Modo Mouse: scroll dá zoom, botão direito/meio move a lousa.'
                );
              }}
              title={
                navMode === 'trackpad'
                  ? 'Modo Touchpad ativo (2 dedos movem · pinça dá zoom). Clique para alternar para Mouse.'
                  : 'Modo Mouse ativo (scroll dá zoom · botão direito/meio move). Clique para alternar para Touchpad.'
              }
              aria-label={
                navMode === 'trackpad' ? 'Modo Touchpad ativo' : 'Modo Mouse ativo'
              }
              className="hidden h-7 items-center gap-1 rounded-lg bg-white/[0.06] px-2 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-white/[0.12] hover:text-white sm:flex"
            >
              {navMode === 'trackpad' ? (
                <Laptop className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <Mouse className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              )}
              <span className="hidden xl:inline">
                {navMode === 'trackpad' ? 'Touchpad' : 'Mouse'}
              </span>
            </button>
            <button
              type="button"
              onClick={fitView}
              title="Enquadrar toda a lousa (Shift+1)"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSnapToGrid((s) => !s)}
              title={snapToGrid ? 'Alinhamento à grade: ativo' : 'Alinhamento à grade: desligado'}
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors sm:flex ${
                snapToGrid
                  ? 'bg-white/[0.12] text-zinc-100'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMinimapOpen((v) => !v)}
              title={minimapOpen ? 'Ocultar minimapa (M)' : 'Mostrar minimapa (M)'}
              aria-label={minimapOpen ? 'Ocultar minimapa' : 'Mostrar minimapa'}
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors sm:flex ${
                minimapOpen
                  ? 'bg-white/[0.12] text-sky-300'
                  : 'text-zinc-400 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-white/[0.08]" />

            <button
              type="button"
              onClick={() => adjustZoom(-0.15)}
              title="Diminuir zoom (Ctrl -)"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetZoomTo100}
              title="Voltar para 100% (Ctrl 0 · Pinça ou Ctrl+Scroll para zoom)"
              className="w-11 rounded-lg py-1 text-center font-mono text-[11px] font-medium text-zinc-200 tabular-nums transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              {Math.round(viewport.zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(0.15)}
              title="Ampliar zoom (Ctrl +)"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* FLOATING BOTTOM-RIGHT MINIMAP (Shifts smoothly left when Properties Inspector is open) */}
        {minimapOpen && (
          <div
            data-canvas-ui="true"
            className={`absolute bottom-[56px] z-30 transition-[right] duration-200 ${
              insightsOpen
                ? 'hidden sm:block sm:right-[340px] lg:right-[372px]'
                : inspectorOpen && (primarySelectedNode || selectedEdge)
                ? 'hidden sm:block sm:right-[308px] lg:right-[340px]'
                : 'right-3'
            }`}
          >
            <CanvasMinimap
              nodes={board.nodes}
              edges={board.edges}
              nodeDims={nodeDims}
              selectedNodeIds={selectedNodeIds}
              viewport={viewport}
              containerSize={containerSize}
              onNavigateViewport={handleMinimapNavigate}
              onFitView={fitView}
              onClose={() => setMinimapOpen(false)}
            />
          </div>
        )}

        {/* RAIO-X DA LOUSA */}
        {insightsOpen && !isExporting && (
          <div
            data-canvas-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute top-[62px] right-3 bottom-[56px] left-3 z-30 sm:left-auto"
          >
            <BoardInsightsPanel
              board={board}
              onClose={() => setInsightsOpen(false)}
              onFocusNode={focusNodeOnCanvas}
              onPinNote={pinSummaryNote}
            />
          </div>
        )}

        {/* FLOATING RIGHT PROPERTIES INSPECTOR (Only when opened) */}
        {inspectorOpen && (primarySelectedNode || selectedEdge) && (
          <div
            data-canvas-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            data-palette-scroll="true"
            className="absolute top-[62px] right-3 bottom-[56px] left-3 z-30 sm:left-auto"
          >
            <NodeInspector
              node={primarySelectedNode}
              edge={selectedEdge}
              onUpdateNode={onUpdateNode}
              onDeleteNode={(id) => {
                onDeleteNode(id);
                setSelectedNodeIds([]);
                setInspectorOpen(false);
              }}
              onDuplicateNode={(node) => handleDuplicateSelected(node)}
              onBranchMindmap={spawnMindmapChild}
              onUpdateEdge={onUpdateEdge}
              onDeleteEdge={(id) => {
                onDeleteEdge(id);
                setSelectedEdgeId(null);
                setInspectorOpen(false);
              }}
              onClose={() => setInspectorOpen(false)}
            />
          </div>
        )}

        {/* BOARD <-> TEXT & TEXT -> FLOW MODAL */}
        <BoardTextFlowModal
          maxNodes={planLimits?.maxNodesPerBoard ?? BOARD_MAX_NODES}
          open={textFlowModal.open}
          initialTab={textFlowModal.tab}
          board={board}
          selectedNodeIds={selectedNodeIds}
          onClose={() => setTextFlowModal((prev) => ({ ...prev, open: false }))}
          onApplyGeneratedFlow={handleApplyGeneratedFlow}
        />

        {/* BOARD PNG / PDF HIGH-RES EXPORT MODAL */}
        <BoardExportModal
          open={exportModalOpen}
          boardTitle={board.clientName}
          folderName={folderName}
          nodes={board.nodes}
          nodeDims={nodeDims}
          selectedNodeIds={selectedNodeIds}
          exporting={isExporting}
          planLimits={planLimits}
          onRequestUpgrade={onRequestUpgrade}
          onClose={() => setExportModalOpen(false)}
          onRunExport={handleRunBoardExport}
        />

        {/* KEYBOARD SHORTCUTS PANEL */}
        <KeyboardShortcutsPanel
          open={shortcutsOpen}
          onClose={() => setShortcutsOpen(false)}
        />
      </div>
    </div>
  );
};
