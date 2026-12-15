export type AppSection = 'home' | 'boards' | 'library' | 'anatomy' | 'prompts' | 'repository';

export type NodeType =
  | 'campaign'
  | 'adset'
  | 'ad'
  | 'whatsapp'
  | 'landing_page'
  | 'spreadsheet'
  | 'lead_form'
  | 'stage'
  | 'audience'
  | 'kpi'
  | 'chart'
  | 'mindmap'
  | 'note'
  | 'frame'
  | 'text'
  | 'shape'
  | 'table'
  | 'drawing'
  | 'sales_funnel'
  | 'value_ladder'
  | 'blog'
  | 'email'
  | 'automation'
  | 'checkout'
  | 'webinar'
  | 'social'
  | 'instagram'
  | 'community'
  | 'checklist';

/** Para onde o anúncio leva a pessoa depois do clique (local de conversão). */
export type ConversionDestination =
  | 'lead_form'
  | 'whatsapp'
  | 'website'
  | 'instagram_direct'
  | 'instagram_profile'
  | 'messenger'
  | 'call';

/** Para onde os dados do formulário nativo são enviados. */
export type LeadDataDestination = 'sheet' | 'crm' | 'whatsapp' | 'email' | 'manual';

/** Tipo de formulário instantâneo da Meta. */
export type LeadFormType = 'volume' | 'intent' | 'conditional';

export type NodeStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export type FunnelPhase =
  | 'Atração'
  | 'Consideração'
  | 'Conversão'
  | 'Retenção'
  | 'Estratégia';

export type ChartKind =
  | 'bar'
  | 'horizontal_bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'funnel';

export type ShapeKind =
  | 'rect'
  | 'rounded'
  | 'diamond'
  | 'circle'
  | 'pill'
  | 'parallelogram';

export type ShapeTone =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'slate';

export type CardTone =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'teal'
  | 'orange'
  | 'rose'
  | 'slate';

export type NoteTone = 'yellow' | 'mint' | 'sky' | 'peach' | 'slate';

export type PortSide = 'top' | 'right' | 'bottom' | 'left';

export type ChecklistPriority = 'low' | 'medium' | 'high';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  priority?: ChecklistPriority;
  tag?: string;
  dueDate?: string;
}

export interface KpiRow {
  id: string;
  metric: string;
  target: string;
  current: string;
  trend: 'up' | 'down' | 'neutral';
}

export interface ChartDatum {
  id: string;
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface TableRowItem {
  id: string;
  cells: string[];
}

export interface DrawingPoint {
  x: number;
  y: number;
}

export interface SalesFunnelStage {
  id: string;
  name: string;
  description?: string;
  value?: string;
  conversion?: string;
  color: string;
}

export interface ValueLadderStep {
  id: string;
  tier: string;
  name: string;
  price?: string;
  description?: string;
  color: string;
}

export interface ContinuityOffer {
  enabled: boolean;
  title: string;
  price?: string;
  description?: string;
  color?: string;
}

export interface DiagramTemplate {
  id: string;
  kind: 'sales_funnel' | 'value_ladder';
  name: string;
  title: string;
  subtitle: string;
  funnelStages?: SalesFunnelStage[];
  valueLadderSteps?: ValueLadderStep[];
  continuityOffer?: ContinuityOffer;
  xAxisLabel?: string;
  yAxisLabel?: string;
}

export interface CanvasNode {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  width: number;
  height?: number;
  title: string;
  subtitle?: string;
  description?: string;
  accentColor?: CardTone;
  status?: NodeStatus;
  phase?: FunnelPhase;
  channel?: string;
  budget?: string;
  owner?: string;
  checklist?: ChecklistItem[];
  checklistTheme?: string;
  hideCompletedTasks?: boolean;
  kpis?: KpiRow[];
  chartKind?: ChartKind;
  chartUnit?: string;
  chartData?: ChartDatum[];
  sourceTableId?: string;
  sourceTableCol?: number;
  tone?: NoteTone;
  audienceSegments?: string[];
  pains?: string[];
  channels?: string[];
  imageUrl?: string;
  // Funnel architecture metadata
  platform?: string;
  objective?: string;
  bidStrategy?: string;
  targeting?: string;
  placement?: string;
  adFormat?: string;
  hookText?: string;
  metricPrimaryLabel?: string;
  metricPrimaryValue?: string;
  metricSecondaryLabel?: string;
  metricSecondaryValue?: string;
  url?: string;
  entryMessage?: string;
  routingMode?: string;
  integrationTool?: string;
  sheetColumns?: string[];
  // Destino da campanha (onde o clique no anúncio leva a pessoa)
  conversionDestination?: ConversionDestination;
  // Formulário nativo (Lead Ads)
  leadFormType?: LeadFormType;
  formFields?: string[];
  formQuestions?: string[];
  leadDataDestination?: LeadDataDestination;
  destinationUrl?: string;
  // Extended marketing vertical fields
  keywordFocus?: string;
  emailSubject?: string;
  triggerCondition?: string;
  offerPrice?: string;
  upsellText?: string;
  eventFormat?: string;
  ctaText?: string;
  // Visual Sales Funnel Diagram
  funnelStages?: SalesFunnelStage[];
  // Russell Brunson Value Ladder Diagram
  valueLadderSteps?: ValueLadderStep[];
  continuityOffer?: ContinuityOffer;
  xAxisLabel?: string;
  yAxisLabel?: string;
  // Free text metadata
  textSize?: 'sm' | 'md' | 'lg' | 'xl';
  textAlign?: 'left' | 'center' | 'right';
  textColor?: string;
  // Shape & flowchart metadata
  shapeKind?: ShapeKind;
  shapeTone?: ShapeTone;
  // Editable table metadata (Firestore-safe: list of row objects, no nested arrays)
  tableHeaders?: string[];
  tableRows?: TableRowItem[];
  // Freehand drawing metadata
  drawingPoints?: DrawingPoint[];
  strokeColor?: string;
  strokeWidth?: number;
  // Mindmap hierarchy & Miro-style minimalist formatting
  parentNodeId?: string;
  mindmapColor?: string;
  mindmapBold?: boolean;
  mindmapItalic?: boolean;
  mindmapVariant?: 'box' | 'clean';
}

export type EdgeTone = 'blue' | 'emerald' | 'violet' | 'amber' | 'cyan' | 'slate';

export interface CanvasEdge {
  id: string;
  from: string;
  to: string;
  fromSide: PortSide;
  toSide: PortSide;
  label?: string;
  style?: 'curved' | 'straight' | 'elbow';
  tone?: EdgeTone;
  color?: string;
  /** Como o lead passa de um bloco ao outro: automático (linha contínua) ou ação manual do time (tracejada). */
  mode?: 'auto' | 'manual';
}

export interface SpaceFolder {
  id: string;
  name: string;
  color: string;
  createdAt?: string;
}

export interface ClientBoard {
  id: string;
  clientName: string;
  segment: string;
  objective: string;
  monthlyBudget: string;
  updatedAt: string;
  folderId?: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
}

export type NoteBlockType =
  | 'paragraph'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bullet'
  | 'numbered'
  | 'todo'
  | 'quote'
  | 'callout'
  | 'divider';

export interface NoteBlock {
  id: string;
  type: NoteBlockType;
  text: string;
  checked?: boolean;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  tone?: 'default' | 'blue' | 'amber' | 'emerald' | 'rose';
}

export interface BoardNotePage {
  id: string;
  title: string;
  blocks: NoteBlock[];
  updatedAt: string;
}

export interface BoardNotepad {
  boardId: string;
  pages: BoardNotePage[];
  updatedAt: string;
}

export type BoardTemplateId =
  | 'whatsapp_funnel'
  | 'lp_funnel'
  | 'lead_form_funnel'
  | 'journey'
  | 'mindmap'
  | 'blank';

export interface AnatomyBlock {
  id: string;
  order: string;
  timing: string;
  name: string;
  goal: string;
  visualDirection: string;
  copyExample: string;
  checkpoints: string[];
}

export interface AdAnatomy {
  id: string;
  title: string;
  format: 'Vídeo Curto (9:16)' | 'Estático (4:5)' | 'Carrossel' | 'Pesquisa & Texto';
  channel: string;
  funnelStage: string;
  benchmarkCtr: string;
  benchmarkHookRate: string;
  benchmarkRoas: string;
  summary: string;
  previewImage?: string;
  blocks: AnatomyBlock[];
  updatedAt: string;
}

export interface PromptItem {
  id: string;
  title: string;
  category:
    | 'Copy de Anúncio'
    | 'Roteiro UGC'
    | 'Pesquisa de Público'
    | 'Análise de Performance'
    | 'Landing Page'
    | 'CRM & Retenção';
  description: string;
  template: string;
  recommendedModel: string;
  favorite: boolean;
  updatedAt: string;
}

export interface VisualReference {
  id: string;
  title: string;
  brand: string;
  channel: 'Meta Ads' | 'TikTok Ads' | 'Google Ads' | 'Landing Page' | 'LinkedIn Ads';
  format: string;
  angle: string;
  imageUrl: string;
  whyItConverts: string;
  keyTakeaways: string[];
  savedAt: string;
}

export interface BestPractice {
  id: string;
  title: string;
  category: 'Tráfego Pago' | 'Criativos' | 'CRO & Funil' | 'Mensuração & KPIs';
  summary: string;
  steps: ChecklistItem[];
  updatedAt: string;
}
