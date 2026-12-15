import React, { useState } from 'react';
import { ClipboardPaste, Copy, GitBranchPlus, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  CanvasEdge,
  CanvasNode,
  CardTone,
  ChartKind,
  ChecklistPriority,
  EdgeTone,
  FunnelPhase,
  NodeStatus,
  NodeType,
  NoteTone,
  ShapeKind,
  ShapeTone,
} from '../types';
import { compressImageFile } from '../lib/firestoreSanitize';
import {
  computeSalesFunnelMetrics,
  syncFunnelStagesConversions,
} from '../lib/funnelMath';
import {
  CurrencyInput,
  MARKETING_OPTIONS,
  PercentInput,
  SelectOrCustom,
} from './SmartInputs';
import { AdPlatformIcon } from './AdPlatformIcon';
import { CHECKLIST_THEME_PRESETS } from './ChecklistCard';
import { DestinationPicker, LeadFormInspector } from './ConversionFlowInspector';

interface NodeInspectorProps {
  node: CanvasNode | null;
  edge: CanvasEdge | null;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onDeleteNode: (nodeId: string) => void;
  onDuplicateNode: (node: CanvasNode) => void;
  onBranchMindmap: (node: CanvasNode) => void;
  onUpdateEdge: (edgeId: string, patch: Partial<CanvasEdge>) => void;
  onDeleteEdge: (edgeId: string) => void;
  onClose: () => void;
}

const PHASES: FunnelPhase[] = [
  'Atração',
  'Consideração',
  'Conversão',
  'Retenção',
  'Estratégia',
];

const STATUSES: { value: NodeStatus; label: string }[] = [
  { value: 'pending', label: 'Pendente' },
  { value: 'in_progress', label: 'Ativo' },
  { value: 'done', label: 'Validado' },
  { value: 'blocked', label: 'Bloqueado' },
];

const NOTE_TONES: { value: NoteTone; label: string; swatch: string }[] = [
  { value: 'yellow', label: 'Âmbar', swatch: 'bg-amber-400' },
  { value: 'mint', label: 'Esmeralda', swatch: 'bg-emerald-400' },
  { value: 'sky', label: 'Azul', swatch: 'bg-sky-400' },
  { value: 'peach', label: 'Laranja', swatch: 'bg-orange-400' },
  { value: 'slate', label: 'Grafite', swatch: 'bg-slate-400' },
];

const EDGE_TONES: { value: EdgeTone; label: string; swatch: string }[] = [
  { value: 'blue', label: 'Tráfego', swatch: 'bg-blue-500' },
  { value: 'emerald', label: 'WhatsApp / Planilha', swatch: 'bg-emerald-500' },
  { value: 'violet', label: 'Público', swatch: 'bg-violet-500' },
  { value: 'amber', label: 'Criativo', swatch: 'bg-amber-500' },
  { value: 'cyan', label: 'Landing Page', swatch: 'bg-cyan-500' },
  { value: 'slate', label: 'Neutro', swatch: 'bg-slate-400' },
];

const CARD_TONES: { value: CardTone; label: string; swatch: string }[] = [
  { value: 'blue', label: 'Azul', swatch: 'bg-blue-500' },
  { value: 'emerald', label: 'Esmeralda', swatch: 'bg-emerald-500' },
  { value: 'violet', label: 'Roxo', swatch: 'bg-violet-500' },
  { value: 'amber', label: 'Âmbar', swatch: 'bg-amber-500' },
  { value: 'cyan', label: 'Ciano', swatch: 'bg-cyan-500' },
  { value: 'teal', label: 'Turquesa', swatch: 'bg-teal-500' },
  { value: 'orange', label: 'Laranja', swatch: 'bg-orange-500' },
  { value: 'rose', label: 'Rosa', swatch: 'bg-rose-500' },
  { value: 'slate', label: 'Grafite', swatch: 'bg-zinc-500' },
];

const DEFAULT_CARD_TONE: Partial<Record<NodeType, CardTone>> = {
  campaign: 'blue',
  adset: 'violet',
  ad: 'amber',
  whatsapp: 'emerald',
  landing_page: 'cyan',
  spreadsheet: 'teal',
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
  'lead_form',
  'campaign',
  'adset',
  'ad',
  'whatsapp',
  'landing_page',
  'spreadsheet',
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

const inputClass =
  'mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none';

export const NodeInspector: React.FC<NodeInspectorProps> = ({
  node,
  edge,
  onUpdateNode,
  onDeleteNode,
  onDuplicateNode,
  onBranchMindmap,
  onUpdateEdge,
  onDeleteEdge,
  onClose,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  if (!node && !edge) return null;

  if (edge) {
    return (
      <aside className="flex h-full w-full sm:w-72 max-w-[calc(100vw-24px)] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]/95 text-slate-100 shadow-2xl backdrop-blur-xl lg:w-80">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <h3 className="font-display text-sm font-semibold text-white">
            Direção & Conexão
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar inspetor"
            className="rounded-md p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <label className="block text-xs font-medium text-slate-400">Como o lead passa para o próximo passo</label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'auto', label: 'Automático', hint: 'Linha contínua · sistema faz sozinho', cls: 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200' },
                  { id: 'manual', label: 'Manual', hint: 'Linha tracejada · depende do time', cls: 'border-amber-400/50 bg-amber-400/10 text-amber-200' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateEdge(edge.id, { mode: edge.mode === m.id ? undefined : m.id })}
                  className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    edge.mode === m.id ? m.cls : 'border-white/[0.08] bg-[#0d0d0d] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="block text-xs font-semibold">{m.id === 'auto' ? '⚡ ' : '✋ '}{m.label}</span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug opacity-75">{m.hint}</span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500">Passagens manuais são onde o lead costuma se perder.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">Rótulos prontos</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(
                [
                  ['Clique no anúncio', 'auto'],
                  ['Abre formulário', 'auto'],
                  ['Envio do formulário', 'auto'],
                  ['Chama no WhatsApp', 'auto'],
                  ['Lead cai na planilha', 'auto'],
                  ['Integração automática', 'auto'],
                  ['Comercial aborda', 'manual'],
                  ['Ação manual do time', 'manual'],
                ] as const
              ).map(([label, mode]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onUpdateEdge(edge.id, { label, mode })}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    edge.label === label
                      ? 'border-white/30 bg-white/[0.08] text-white'
                      : 'border-white/[0.08] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">
              Rótulo da direção
            </label>
            <input
              type="text"
              value={edge.label ?? ''}
              onChange={(e) => onUpdateEdge(edge.id, { label: e.target.value })}
              placeholder="Ex: Clique → WhatsApp, Webhook → Planilha..."
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">
              Cor da rota
            </label>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {EDGE_TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => onUpdateEdge(edge.id, { tone: t.value })}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                    (edge.tone ?? 'blue') === t.value
                      ? 'border-blue-500 bg-white/[0.08] text-white'
                      : 'border-white/[0.08] bg-[#0d0d0d] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-sm ${t.swatch}`} />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400">
              Estilo da linha
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-[#0d0d0d] p-1">
              {(
                [
                  { id: 'curved', label: 'Curva' },
                  { id: 'elbow', label: 'Cotovelo' },
                  { id: 'straight', label: 'Reta' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onUpdateEdge(edge.id, { style: item.id })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    (edge.style ?? 'curved') === item.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.08] p-4">
          <button
            type="button"
            onClick={() => onDeleteEdge(edge.id)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remover conexão
          </button>
        </div>
      </aside>
    );
  }

  if (!node) return null;

  const typeLabelMap: Record<CanvasNode['type'], string> = {
    campaign: 'Campanha de Tráfego',
    adset: 'Conjunto de Anúncios',
    ad: 'Anúncio / Criativo',
    whatsapp: 'Funil de WhatsApp',
    landing_page: 'Landing Page / Site',
    spreadsheet: 'Planilha / Base de Leads',
    lead_form: 'Formulário Nativo (Lead Ads)',
    stage: 'Etapa de Jornada',
    audience: 'Público & ICP',
    kpi: 'Tabela de KPIs',
    chart: 'Gráfico Analítico',
    mindmap: 'Nó de Mapa Mental',
    note: 'Nota Estratégica',
    frame: 'Quadro de Fase',
    text: 'Texto Livre',
    shape: 'Forma / Fluxograma',
    table: 'Tabela Editável',
    drawing: 'Desenho Livre',
    sales_funnel: 'Funil de Vendas',
    value_ladder: 'Escada de Valor',
    blog: 'Blog / SEO',
    email: 'E-mail Marketing',
    automation: 'Automação / Fluxo',
    checkout: 'Checkout / Vendas',
    webinar: 'Webinar / Evento / VSL',
    social: 'Conteúdo / Social',
    instagram: 'Instagram · Perfil',
    community: 'Comunidade / Membros',
    checklist: 'Checklist de Tarefas',
  };

  const hasDualMetrics =
    node.type === 'campaign' ||
    node.type === 'adset' ||
    node.type === 'ad' ||
    node.type === 'whatsapp' ||
    node.type === 'landing_page' ||
    node.type === 'spreadsheet' ||
    node.type === 'lead_form' ||
    node.type === 'blog' ||
    node.type === 'email' ||
    node.type === 'automation' ||
    node.type === 'checkout' ||
    node.type === 'webinar' ||
    node.type === 'social' ||
    node.type === 'instagram' ||
    node.type === 'community';

  const hasChecklist =
    node.type === 'stage' ||
    node.type === 'whatsapp' ||
    node.type === 'landing_page' ||
    node.type === 'instagram';

  const applyImageFile = async (file: File) => {
    try {
      const compressed = await compressImageFile(file, 720, 115000);
      if (compressed) {
        onUpdateNode(node.id, { imageUrl: compressed });
        setPasteNotice(null);
      }
    } catch {
      setPasteNotice('Não foi possível processar esta imagem.');
    }
  };

  const handleUploadAdImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await applyImageFile(file);
    e.target.value = '';
  };

  const handleImageInputPaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imageItem = items.find(
      (item) => item.kind === 'file' && item.type.startsWith('image/')
    );
    const file =
      imageItem?.getAsFile() ??
      Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
    if (!file) return;
    e.preventDefault();
    await applyImageFile(file);
  };

  const handlePasteFromClipboardButton = async () => {
    setPasteNotice(null);
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
      setPasteNotice('Pressione Ctrl+V neste campo ou com o bloco selecionado.');
      return;
    }
    try {
      const clipItems = await navigator.clipboard.read();
      for (const item of clipItems) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split('/')[1] || 'png';
          const file = new File([blob], `clipboard.${ext}`, { type: imageType });
          await applyImageFile(file);
          return;
        }
      }
      setPasteNotice('Nenhuma imagem encontrada na área de transferência.');
    } catch {
      setPasteNotice('Use Ctrl+V no campo acima ou com o bloco selecionado.');
    }
  };

  return (
    <aside className="flex h-full w-full sm:w-72 max-w-[calc(100vw-24px)] shrink-0 flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]/95 text-slate-100 shadow-2xl backdrop-blur-xl lg:w-80">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div>
          <div className="text-[11px] font-medium text-blue-400">
            {typeLabelMap[node.type]}
          </div>
          <h3 className="font-display text-sm font-semibold text-white">
            Propriedades do Bloco
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar inspetor"
          className="rounded-md p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Title (hidden for drawing) */}
        {node.type !== 'drawing' && (
          <div>
            <label className="block text-xs font-medium text-zinc-400">
              {node.type === 'text' ? 'Conteúdo do texto' : 'Título'}
            </label>
            {node.type === 'text' ? (
              <textarea
                rows={3}
                value={node.title}
                onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
                className={inputClass}
              />
            ) : (
              <input
                type="text"
                value={node.title}
                onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
                className={inputClass}
              />
            )}
          </div>
        )}

        {/* Color picker for Campaign, Funnel & Card blocks */}
        {COLORABLE_CARD_TYPES.has(node.type) && (
          <div>
            <label className="block text-xs font-medium text-zinc-400">Cor do bloco</label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {CARD_TONES.map((t) => {
                const activeTone = node.accentColor ?? DEFAULT_CARD_TONE[node.type] ?? 'slate';
                return (
                  <button
                    key={t.value}
                    type="button"
                    title={t.label}
                    onClick={() => onUpdateNode(node.id, { accentColor: t.value })}
                    className={`h-6 w-6 rounded-full transition-transform ${t.swatch} ${
                      activeTone === t.value
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* TEXT NODE FIELDS */}
        {node.type === 'text' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Tamanho</label>
              <div className="mt-1 grid grid-cols-4 gap-1 rounded-lg bg-[#0d0d0d] p-1">
                {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { textSize: sz })}
                    className={`rounded-md py-1 text-xs font-medium uppercase ${
                      (node.textSize ?? 'md') === sz
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Alinhamento</label>
              <div className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-[#0d0d0d] p-1">
                {(
                  [
                    { id: 'left', label: 'Esq' },
                    { id: 'center', label: 'Centro' },
                    { id: 'right', label: 'Dir' },
                  ] as const
                ).map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { textAlign: al.id })}
                    className={`rounded-md py-1 text-xs font-medium ${
                      (node.textAlign ?? 'left') === al.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {al.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Cor do texto</label>
              <div className="mt-2 flex items-center gap-2">
                {['#f8fafc', '#93c5fd', '#6ee7b7', '#fcd34d', '#c4b5fd', '#fda4af'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { textColor: hex })}
                    style={{ backgroundColor: hex }}
                    className={`h-6 w-6 rounded-md ${
                      (node.textColor ?? '#f8fafc') === hex
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SHAPE / FLOWCHART FIELDS */}
        {node.type === 'shape' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Formato</label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'rect', label: 'Retângulo' },
                    { id: 'rounded', label: 'Arredondado' },
                    { id: 'diamond', label: 'Decisão (Losango)' },
                    { id: 'circle', label: 'Círculo' },
                    { id: 'pill', label: 'Terminal (Pílula)' },
                    { id: 'parallelogram', label: 'Dados' },
                  ] as { id: ShapeKind; label: string }[]
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { shapeKind: sh.id })}
                    className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      (node.shapeKind ?? 'rounded') === sh.id
                        ? 'border-blue-500 bg-blue-500/15 text-white'
                        : 'border-white/[0.08] bg-[#0d0d0d] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Cor da forma</label>
              <div className="mt-2 flex items-center gap-2">
                {(
                  [
                    { id: 'blue', swatch: 'bg-blue-500' },
                    { id: 'emerald', swatch: 'bg-emerald-500' },
                    { id: 'violet', swatch: 'bg-violet-500' },
                    { id: 'amber', swatch: 'bg-amber-500' },
                    { id: 'cyan', swatch: 'bg-cyan-500' },
                    { id: 'rose', swatch: 'bg-rose-500' },
                    { id: 'slate', swatch: 'bg-slate-500' },
                  ] as { id: ShapeTone; swatch: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { shapeTone: t.id })}
                    className={`h-6 w-6 rounded-md ${t.swatch} ${
                      (node.shapeTone ?? 'blue') === t.id
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Altura ({node.height ?? 92}px)
              </label>
              <input
                type="range"
                min={56}
                max={260}
                step={8}
                value={node.height ?? 92}
                onChange={(e) => onUpdateNode(node.id, { height: Number(e.target.value) })}
                className="mt-1.5 w-full accent-blue-500"
              />
            </div>
          </div>
        )}

        {/* DRAWING FIELDS */}
        {node.type === 'drawing' && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Cor do traço</label>
              <div className="mt-2 flex items-center gap-2">
                {['#f8fafc', '#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#06b6d4'].map(
                  (hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onUpdateNode(node.id, { strokeColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`h-6 w-6 rounded-md ${
                        (node.strokeColor ?? '#60a5fa') === hex
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  )
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Espessura ({node.strokeWidth ?? 3}px)
              </label>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={node.strokeWidth ?? 3}
                onChange={(e) => onUpdateNode(node.id, { strokeWidth: Number(e.target.value) })}
                className="mt-1.5 w-full accent-blue-500"
              />
            </div>
          </div>
        )}

        {/* Status for funnel & stage nodes */}
        {(hasDualMetrics || node.type === 'stage') && (
          <div>
            <label className="block text-xs font-medium text-slate-400">Status</label>
            <select
              value={node.status ?? 'in_progress'}
              onChange={(e) =>
                onUpdateNode(node.id, { status: e.target.value as NodeStatus })
              }
              className={inputClass}
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* CAMPAIGN FIELDS */}
        {node.type === 'campaign' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <DestinationPicker
              value={node.conversionDestination}
              hint="Aparece no card como uma faixa colorida “Leva para”."
              onChange={(v) => onUpdateNode(node.id, { conversionDestination: v })}
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <AdPlatformIcon platform={node.platform} sizeClassName="h-3.5 w-3.5" />
                  <span>Plataforma</span>
                </label>
                <SelectOrCustom
                  value={node.platform ?? ''}
                  options={MARKETING_OPTIONS.adPlatforms}
                  placeholder="Selecione..."
                  customPlaceholder="Ex: Kwai Ads..."
                  onChange={(val) => onUpdateNode(node.id, { platform: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Orçamento</label>
                <CurrencyInput
                  defaultSuffix="/dia"
                  showPeriodSelector
                  periodOptions={['/dia', '/mês', '']}
                  value={node.budget ?? ''}
                  placeholder="200"
                  onChange={(val) => onUpdateNode(node.id, { budget: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Objetivo</label>
              <SelectOrCustom
                value={node.objective ?? ''}
                options={MARKETING_OPTIONS.campaignObjectives}
                placeholder="Selecione o objetivo..."
                customPlaceholder="Ex: Agendamentos..."
                onChange={(val) => onUpdateNode(node.id, { objective: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Estratégia de lance</label>
              <SelectOrCustom
                value={node.bidStrategy ?? ''}
                options={MARKETING_OPTIONS.bidStrategies}
                placeholder="Selecione a estratégia..."
                customPlaceholder="Ex: CBO · Bid Cap..."
                onChange={(val) => onUpdateNode(node.id, { bidStrategy: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Observações</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* ADSET FIELDS */}
        {node.type === 'adset' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <DestinationPicker
              value={node.conversionDestination}
              hint="Use quando este conjunto leva para um destino diferente da campanha."
              onChange={(v) => onUpdateNode(node.id, { conversionDestination: v })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-400">Segmentação / Público</label>
              <textarea
                rows={2}
                value={node.targeting ?? ''}
                onChange={(e) => onUpdateNode(node.id, { targeting: e.target.value })}
                placeholder="Lookalike 2%, Raio 15km, Remarketing 30d..."
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Posicionamento</label>
                <SelectOrCustom
                  value={node.placement ?? ''}
                  options={MARKETING_OPTIONS.placements}
                  placeholder="Selecione..."
                  customPlaceholder="Ex: Stories..."
                  onChange={(val) => onUpdateNode(node.id, { placement: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Verba</label>
                <CurrencyInput
                  defaultSuffix="/dia"
                  showPeriodSelector
                  periodOptions={['/dia', '/mês', '']}
                  value={node.budget ?? ''}
                  placeholder="100"
                  onChange={(val) => onUpdateNode(node.id, { budget: val })}
                />
              </div>
            </div>
          </div>
        )}

        {/* AD FIELDS */}
        {node.type === 'ad' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <DestinationPicker
              value={node.conversionDestination}
              hint="O clique no anúncio abre o quê?"
              onChange={(v) => onUpdateNode(node.id, { conversionDestination: v })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-400">Formato</label>
              <SelectOrCustom
                value={node.adFormat ?? ''}
                options={MARKETING_OPTIONS.adFormats}
                placeholder="Selecione o formato..."
                customPlaceholder="Ex: Vídeo 9:16 · 30s"
                onChange={(val) => onUpdateNode(node.id, { adFormat: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Gancho / Headline</label>
              <textarea
                rows={2}
                value={node.hookText ?? ''}
                onChange={(e) => onUpdateNode(node.id, { hookText: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Preview do Criativo</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="text"
                  value={node.imageUrl?.startsWith('data:') ? '' : node.imageUrl ?? ''}
                  onChange={(e) => onUpdateNode(node.id, { imageUrl: e.target.value })}
                  onPaste={handleImageInputPaste}
                  placeholder={node.imageUrl?.startsWith('data:') ? 'Imagem enviada (Ctrl+V troca)' : 'URL, Ctrl+V ou envie'}
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePasteFromClipboardButton}
                  title="Colar imagem da área de transferência (Ctrl+V)"
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08] hover:text-white"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                </button>
                <label
                  title="Enviar imagem do computador"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <input type="file" accept="image/*" onChange={handleUploadAdImage} className="hidden" />
                </label>
              </div>
              {pasteNotice && (
                <p className="mt-1 text-[10.5px] text-amber-400">{pasteNotice}</p>
              )}
              {node.imageUrl && (
                <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-[#0d0d0d]">
                  <img
                    src={node.imageUrl}
                    alt={node.title}
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    referrerPolicy="no-referrer"
                    className="h-24 w-full object-cover select-none"
                  />
                  <div className="flex items-center justify-end border-t border-white/[0.06] px-2 py-1">
                    <button
                      type="button"
                      onClick={() => onUpdateNode(node.id, { imageUrl: '' })}
                      className="text-[11px] text-rose-400 hover:text-rose-300"
                    >
                      Remover imagem
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* WHATSAPP FIELDS */}
        {node.type === 'whatsapp' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Mensagem automática de entrada
              </label>
              <textarea
                rows={2}
                value={node.entryMessage ?? ''}
                onChange={(e) => onUpdateNode(node.id, { entryMessage: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Roteamento / Atendimento
              </label>
              <input
                type="text"
                value={node.routingMode ?? ''}
                onChange={(e) => onUpdateNode(node.id, { routingMode: e.target.value })}
                placeholder="Ex: Bot Triagem → Vendedor (SLA < 5 min)"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* LANDING PAGE FIELDS */}
        {node.type === 'landing_page' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">URL da página</label>
              <input
                type="text"
                value={node.url ?? ''}
                onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                placeholder="cliente.com.br/oferta"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Objetivo / Oferta</label>
              <input
                type="text"
                value={node.subtitle ?? ''}
                onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Imagem / Print da Página
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="text"
                  value={node.imageUrl?.startsWith('data:') ? '' : node.imageUrl ?? ''}
                  onChange={(e) => onUpdateNode(node.id, { imageUrl: e.target.value })}
                  onPaste={handleImageInputPaste}
                  placeholder={
                    node.imageUrl?.startsWith('data:')
                      ? 'Print anexado (Ctrl+V ou URL troca)'
                      : 'Cole imagem (Ctrl+V), URL ou envie'
                  }
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePasteFromClipboardButton}
                  title="Colar imagem da área de transferência (Ctrl+V)"
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08] hover:text-white"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" />
                </button>
                <label
                  title="Enviar print da Landing Page"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAdImage}
                    className="hidden"
                  />
                </label>
              </div>
              {pasteNotice ? (
                <p className="mt-1 text-[10.5px] text-amber-400">{pasteNotice}</p>
              ) : (
                <p className="mt-1 text-[10px] text-zinc-500">
                  Dica: selecione o bloco da LP e pressione Ctrl+V para colar um print direto.
                </p>
              )}
              {node.imageUrl && (
                <div className="mt-2 overflow-hidden rounded-lg border border-white/10 bg-[#0d0d0d]">
                  <img
                    src={node.imageUrl}
                    alt={node.title}
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    referrerPolicy="no-referrer"
                    className="h-28 w-full object-cover object-top select-none"
                  />
                  <div className="flex items-center justify-between border-t border-white/[0.06] px-2.5 py-1">
                    <span className="text-[10px] text-zinc-500">Visível no bloco da lousa</span>
                    <button
                      type="button"
                      onClick={() => onUpdateNode(node.id, { imageUrl: '' })}
                      className="text-[11px] font-medium text-rose-400 hover:text-rose-300"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* NATIVE LEAD FORM */}
        {node.type === 'lead_form' && <LeadFormInspector node={node} onUpdateNode={onUpdateNode} />}

        {/* SPREADSHEET / CRM FIELDS */}
        {node.type === 'spreadsheet' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Integração / Origem dos dados
              </label>
              <SelectOrCustom
                value={node.integrationTool ?? ''}
                options={MARKETING_OPTIONS.crmTools}
                placeholder="Selecione a ferramenta..."
                customPlaceholder="Ex: Webhook customizado..."
                onChange={(val) => onUpdateNode(node.id, { integrationTool: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Link da planilha / CRM</label>
              <input
                type="url"
                value={node.url ?? ''}
                onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                placeholder="https://docs.google.com/spreadsheets/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Aba / Pipeline</label>
              <input
                type="text"
                value={node.subtitle ?? ''}
                onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Colunas rastreadas (separadas por vírgula)
              </label>
              <input
                type="text"
                value={(node.sheetColumns ?? []).join(', ')}
                onChange={(e) =>
                  onUpdateNode(node.id, {
                    sheetColumns: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Data, Nome, WhatsApp, UTM, Status, Valor"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* BLOG / SEO FIELDS */}
        {node.type === 'blog' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Palavra-chave foco (SEO)</label>
              <input
                type="text"
                value={node.keywordFocus ?? ''}
                onChange={(e) => onUpdateNode(node.id, { keywordFocus: e.target.value })}
                placeholder="Ex: como estruturar funil de vendas"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">URL / Artigo</label>
              <input
                type="text"
                value={node.url ?? ''}
                onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                placeholder="blog.cliente.com.br/artigo"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">CTA / Oferta no artigo</label>
              <input
                type="text"
                value={node.ctaText ?? ''}
                onChange={(e) => onUpdateNode(node.id, { ctaText: e.target.value })}
                placeholder="Ex: Banner para baixar E-book"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Observações</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* EMAIL MARKETING FIELDS */}
        {node.type === 'email' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Assunto / Sequência</label>
              <input
                type="text"
                value={node.emailSubject ?? ''}
                onChange={(e) => onUpdateNode(node.id, { emailSubject: e.target.value })}
                placeholder="Ex: Boas-vindas (5 e-mails) ou Recuperação"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Gatilho de disparo</label>
              <input
                type="text"
                value={node.triggerCondition ?? ''}
                onChange={(e) => onUpdateNode(node.id, { triggerCondition: e.target.value })}
                placeholder="Ex: Cadastrou na LP · Aguarda 24h"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Ferramenta</label>
              <SelectOrCustom
                value={node.integrationTool ?? ''}
                options={MARKETING_OPTIONS.emailTools}
                placeholder="Selecione a ferramenta..."
                customPlaceholder="Outra plataforma de e-mail..."
                onChange={(val) => onUpdateNode(node.id, { integrationTool: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Observações / Copy</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* AUTOMATION / WORKFLOW FIELDS */}
        {node.type === 'automation' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Gatilho / Trigger</label>
              <input
                type="text"
                value={node.triggerCondition ?? ''}
                onChange={(e) => onUpdateNode(node.id, { triggerCondition: e.target.value })}
                placeholder="Ex: Abandono de carrinho ou Tag Lead Quente"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Regra / Condição</label>
              <input
                type="text"
                value={node.routingMode ?? ''}
                onChange={(e) => onUpdateNode(node.id, { routingMode: e.target.value })}
                placeholder="Ex: Se abriu e-mail → Envia oferta · Senão → Reenvia"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Ferramenta</label>
              <SelectOrCustom
                value={node.integrationTool ?? ''}
                options={MARKETING_OPTIONS.automationTools}
                placeholder="Selecione a ferramenta..."
                customPlaceholder="Outra ferramenta..."
                onChange={(val) => onUpdateNode(node.id, { integrationTool: val })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Descrição do fluxo</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* CHECKOUT / SALES FIELDS */}
        {node.type === 'checkout' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Preço / Oferta</label>
                <CurrencyInput
                  allowFree
                  showPeriodSelector
                  periodOptions={['', '/mês', '/ano']}
                  value={node.offerPrice ?? ''}
                  placeholder="197"
                  onChange={(val) => onUpdateNode(node.id, { offerPrice: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Plataforma</label>
                <SelectOrCustom
                  value={node.platform ?? ''}
                  options={MARKETING_OPTIONS.checkoutPlatforms}
                  placeholder="Selecione..."
                  customPlaceholder="Outro gateway..."
                  onChange={(val) => onUpdateNode(node.id, { platform: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Order Bump / Upsell</label>
              <input
                type="text"
                value={node.upsellText ?? ''}
                onChange={(e) => onUpdateNode(node.id, { upsellText: e.target.value })}
                placeholder="Ex: Bump R$ 37 + Upsell Mentoria R$ 497"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">URL do Checkout</label>
              <input
                type="text"
                value={node.url ?? ''}
                onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                placeholder="pay.cliente.com.br/oferta"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Observações</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* WEBINAR / EVENT / VSL FIELDS */}
        {node.type === 'webinar' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Formato</label>
                <SelectOrCustom
                  value={node.eventFormat ?? ''}
                  options={MARKETING_OPTIONS.webinarFormats}
                  placeholder="Selecione..."
                  customPlaceholder="Outro formato..."
                  onChange={(val) => onUpdateNode(node.id, { eventFormat: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Pitch / Oferta</label>
                <CurrencyInput
                  allowFree
                  showPeriodSelector
                  periodOptions={['', '/mês', '/ano']}
                  value={node.offerPrice ?? ''}
                  placeholder="997"
                  onChange={(val) => onUpdateNode(node.id, { offerPrice: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Link / Sala</label>
              <input
                type="text"
                value={node.url ?? ''}
                onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                placeholder="evento.cliente.com.br/aula"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Roteiro / Observações</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* SOCIAL / ORGANIC CONTENT FIELDS */}
        {node.type === 'social' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Canal</label>
                <SelectOrCustom
                  value={node.platform ?? ''}
                  options={MARKETING_OPTIONS.socialChannels}
                  placeholder="Selecione..."
                  customPlaceholder="Outro canal..."
                  onChange={(val) => onUpdateNode(node.id, { platform: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Formato</label>
                <SelectOrCustom
                  value={node.adFormat ?? ''}
                  options={MARKETING_OPTIONS.socialFormats}
                  placeholder="Selecione..."
                  customPlaceholder="Outro formato..."
                  onChange={(val) => onUpdateNode(node.id, { adFormat: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">CTA / Chamada</label>
              <input
                type="text"
                value={node.ctaText ?? ''}
                onChange={(e) => onUpdateNode(node.id, { ctaText: e.target.value })}
                placeholder="Ex: Comente 'FUNIL' ou Link na Bio"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Pauta / Observações</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* INSTAGRAM PROFILE / VISITS FIELDS */}
        {node.type === 'instagram' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">@Perfil</label>
                <input
                  type="text"
                  value={node.url ?? ''}
                  onChange={(e) => onUpdateNode(node.id, { url: e.target.value })}
                  placeholder="@nomedocliente"
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Destino / Foco</label>
                <SelectOrCustom
                  value={node.objective ?? ''}
                  options={[
                    'Visitas no Perfil',
                    'Direct (DM)',
                    'Link na Bio',
                    'Ganho de Seguidores',
                    'Destaques & Bio',
                    'Reels / Stories',
                  ]}
                  placeholder="Selecione..."
                  customPlaceholder="Outro foco..."
                  onChange={(val) => onUpdateNode(node.id, { objective: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                CTA / Link na Bio
              </label>
              <input
                type="text"
                value={node.ctaText ?? ''}
                onChange={(e) => onUpdateNode(node.id, { ctaText: e.target.value })}
                placeholder="Ex: Link na Bio → WhatsApp / Agendamento"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Direct / Automação (ManyChat)
              </label>
              <textarea
                rows={2}
                value={node.entryMessage ?? ''}
                onChange={(e) => onUpdateNode(node.id, { entryMessage: e.target.value })}
                placeholder="Ex: Comentar 'QUERO' ou enviar mensagem no Direct..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Observações (Bio, Fixados, Destaques)
              </label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                placeholder="Ex: 3 posts fixados + destaque de resultados e depoimentos"
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* COMMUNITY / MEMBERS FIELDS */}
        {node.type === 'community' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Plataforma</label>
                <SelectOrCustom
                  value={node.platform ?? ''}
                  options={MARKETING_OPTIONS.communityPlatforms}
                  placeholder="Selecione..."
                  customPlaceholder="Outra plataforma..."
                  onChange={(val) => onUpdateNode(node.id, { platform: val })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Valor / Recorrência</label>
                <CurrencyInput
                  allowFree
                  defaultSuffix="/mês"
                  showPeriodSelector
                  periodOptions={['/mês', '/ano', '']}
                  value={node.offerPrice ?? ''}
                  placeholder="97"
                  onChange={(val) => onUpdateNode(node.id, { offerPrice: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Objetivo / Retenção</label>
              <input
                type="text"
                value={node.objective ?? ''}
                onChange={(e) => onUpdateNode(node.id, { objective: e.target.value })}
                placeholder="Ex: LTV, Onboarding e Upsell para Mentoria"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Entregáveis</label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* DEDICATED CHECKLIST BLOCK INSPECTOR */}
        {node.type === 'checklist' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Tema do Checklist
              </label>
              <SelectOrCustom
                value={node.checklistTheme ?? ''}
                options={CHECKLIST_THEME_PRESETS}
                placeholder="Selecione um tema..."
                customPlaceholder="Ex: Pré-lançamento, Aprovação..."
                onChange={(val) => onUpdateNode(node.id, { checklistTheme: val })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">
                Contexto / Observações
              </label>
              <textarea
                rows={2}
                value={node.description ?? ''}
                onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
                placeholder="Resumo do objetivo deste checklist..."
                className={inputClass}
              />
            </div>

            <div className="space-y-2 border-t border-white/[0.06] pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-400">
                  Tarefas ({(node.checklist ?? []).filter((t) => t.done).length}/
                  {(node.checklist ?? []).length})
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-400">
                  <input
                    type="checkbox"
                    checked={Boolean(node.hideCompletedTasks)}
                    onChange={(e) =>
                      onUpdateNode(node.id, { hideCompletedTasks: e.target.checked })
                    }
                    className="h-3.5 w-3.5 rounded accent-emerald-500"
                  />
                  Ocultar concluídas
                </label>
              </div>

              <div className="space-y-2">
                {(node.checklist ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="space-y-1.5 rounded-lg border border-white/[0.07] bg-[#0d0d0d] p-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() =>
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).map((t) =>
                              t.id === item.id ? { ...t, done: !t.done } : t
                            ),
                          })
                        }
                        className="h-3.5 w-3.5 shrink-0 rounded accent-emerald-500"
                      />
                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).map((t) =>
                              t.id === item.id ? { ...t, text: e.target.value } : t
                            ),
                          })
                        }
                        className="min-w-0 flex-1 bg-transparent text-xs text-zinc-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).filter(
                              (t) => t.id !== item.id
                            ),
                          })
                        }
                        className="rounded p-0.5 text-zinc-500 hover:text-rose-400"
                        title="Remover tarefa"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <select
                        value={item.priority ?? ''}
                        onChange={(e) => {
                          const val = e.target.value as ChecklistPriority | '';
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).map((t) =>
                              t.id === item.id
                                ? { ...t, priority: val || undefined }
                                : t
                            ),
                          });
                        }}
                        className="rounded border border-white/10 bg-[#131313] px-1.5 py-1 text-[10.5px] text-zinc-300 focus:outline-none"
                      >
                        <option value="">Prioridade</option>
                        <option value="high">Alta</option>
                        <option value="medium">Média</option>
                        <option value="low">Baixa</option>
                      </select>
                      <input
                        type="text"
                        value={item.tag ?? ''}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).map((t) =>
                              t.id === item.id ? { ...t, tag: e.target.value } : t
                            ),
                          })
                        }
                        placeholder="Tag"
                        className="rounded border border-white/10 bg-[#131313] px-1.5 py-1 text-[10.5px] text-zinc-300 placeholder:text-zinc-600 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={item.dueDate ?? ''}
                        onChange={(e) =>
                          onUpdateNode(node.id, {
                            checklist: (node.checklist ?? []).map((t) =>
                              t.id === item.id ? { ...t, dueDate: e.target.value } : t
                            ),
                          })
                        }
                        placeholder="Prazo"
                        className="rounded border border-white/10 bg-[#131313] px-1.5 py-1 text-[10.5px] text-zinc-300 placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTaskText.trim()) {
                      e.preventDefault();
                      onUpdateNode(node.id, {
                        checklist: [
                          ...(node.checklist ?? []),
                          {
                            id: `chk-${Date.now()}`,
                            text: newTaskText.trim(),
                            done: false,
                          },
                        ],
                      });
                      setNewTaskText('');
                    }
                  }}
                  placeholder="Adicionar nova tarefa..."
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTaskText.trim()) return;
                    onUpdateNode(node.id, {
                      checklist: [
                        ...(node.checklist ?? []),
                        {
                          id: `chk-${Date.now()}`,
                          text: newTaskText.trim(),
                          done: false,
                        },
                      ],
                    });
                    setNewTaskText('');
                  }}
                  className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] px-2.5 text-zinc-200 hover:bg-white/[0.12] hover:text-white"
                  title="Adicionar tarefa"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SALES FUNNEL DIAGRAM INSPECTOR */}
        {node.type === 'sales_funnel' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            {/* Block size presets & sliders */}
            <div className="space-y-2 rounded-lg border border-white/[0.07] bg-[#0d0d0d] p-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Tamanho do bloco</label>
                <div className="flex items-center gap-1">
                  {[
                    { label: 'P', w: 340, h: undefined },
                    { label: 'M', w: 460, h: undefined },
                    { label: 'G', w: 620, h: undefined },
                    { label: 'XL', w: 840, h: undefined },
                  ].map((sz) => (
                    <button
                      key={sz.label}
                      type="button"
                      onClick={() => onUpdateNode(node.id, { width: sz.w, height: sz.h })}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                        Math.abs(node.width - sz.w) <= 30 && !node.height
                          ? 'bg-sky-500/25 text-sky-200'
                          : 'bg-white/[0.05] text-zinc-400 hover:bg-white/[0.1] hover:text-white'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Largura</span>
                  <span className="font-mono">{Math.round(node.width)}px</span>
                </div>
                <input
                  type="range"
                  min={280}
                  max={1100}
                  step={20}
                  value={Math.min(1100, Math.max(280, Math.round(node.width)))}
                  onChange={(e) => onUpdateNode(node.id, { width: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Altura</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono">
                      {node.height ? `${Math.round(node.height)}px` : 'Auto'}
                    </span>
                    {node.height && (
                      <button
                        type="button"
                        onClick={() => onUpdateNode(node.id, { height: undefined })}
                        className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9.5px] text-zinc-300 hover:bg-white/[0.12]"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={220}
                  max={900}
                  step={20}
                  value={Math.min(900, Math.max(220, Math.round(node.height ?? 380)))}
                  onChange={(e) => onUpdateNode(node.id, { height: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">Subtítulo</label>
              <input
                type="text"
                value={node.subtitle ?? ''}
                onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
                placeholder="Objetivo geral do funil"
                className={inputClass}
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-400">
                Camadas ({(node.funnelStages ?? []).length})
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdateNode(node.id, {
                    funnelStages: [
                      ...(node.funnelStages ?? []),
                      {
                        id: `fs-${Date.now()}`,
                        name: `Etapa ${(node.funnelStages ?? []).length + 1}`,
                        value: '',
                        conversion: '',
                        description: '',
                        color: '#3b82f6',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Camada
              </button>
            </div>
            <div className="space-y-2">
              {(() => {
                const inspectorStages = node.funnelStages ?? [];
                const summary = computeSalesFunnelMetrics(inspectorStages, {
                  maxTopWidth: 344,
                  minProportionalWidth: 56,
                  fallbackMinBottomWidth: 148,
                });
                return (
                  <>
                    {summary.overallRateLabel && (
                      <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0d0d0d] px-2.5 py-1.5 text-[11px]">
                        <span className="text-zinc-400">Conversão geral</span>
                        <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                          {summary.overallRateLabel}
                        </span>
                      </div>
                    )}
                    {inspectorStages.map((st, idx) => {
                      const stMetrics = summary.stages[idx];
                      return (
                        <div
                          key={st.id}
                          className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#0d0d0d] p-2.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-3 w-3 shrink-0 rounded-full"
                              style={{ backgroundColor: st.color }}
                            />
                            <input
                              type="text"
                              value={st.name}
                              placeholder={`Etapa ${idx + 1}`}
                              onChange={(e) =>
                                onUpdateNode(node.id, {
                                  funnelStages: inspectorStages.map((s) =>
                                    s.id === st.id ? { ...s, name: e.target.value } : s
                                  ),
                                })
                              }
                              className="min-w-0 flex-1 rounded border border-white/10 bg-[#161616] px-2 py-1 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateNode(node.id, {
                                  funnelStages: syncFunnelStagesConversions(
                                    inspectorStages.filter((s) => s.id !== st.id)
                                  ),
                                })
                              }
                              className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={st.value ?? ''}
                              placeholder="Número (ex: 1.500)"
                              onChange={(e) =>
                                onUpdateNode(node.id, {
                                  funnelStages: syncFunnelStagesConversions(
                                    inspectorStages.map((s) =>
                                      s.id === st.id ? { ...s, value: e.target.value } : s
                                    )
                                  ),
                                })
                              }
                              className="rounded border border-white/10 bg-[#161616] px-2 py-1 font-mono text-xs text-zinc-200 focus:border-sky-400/60 focus:outline-none"
                            />
                            {stMetrics?.isAutoCalculated ? (
                              <div
                                title="Calculado automaticamente com base nos números do funil"
                                className="flex items-center justify-between gap-1 rounded border border-sky-500/25 bg-sky-500/[0.08] px-2 py-1"
                              >
                                <span className="text-[10px] text-sky-300/90">Auto</span>
                                <span className="font-mono text-xs font-semibold text-white tabular-nums">
                                  {stMetrics.autoConversionLabel}
                                </span>
                              </div>
                            ) : (
                              <PercentInput
                                compact
                                value={st.conversion ?? ''}
                                placeholder="Taxa"
                                onChange={(val) =>
                                  onUpdateNode(node.id, {
                                    funnelStages: inspectorStages.map((s) =>
                                      s.id === st.id ? { ...s, conversion: val } : s
                                    ),
                                  })
                                }
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* VALUE LADDER (RUSSELL BRUNSON) INSPECTOR */}
        {node.type === 'value_ladder' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            {/* Block size presets & sliders */}
            <div className="space-y-2 rounded-lg border border-white/[0.07] bg-[#0d0d0d] p-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Tamanho do bloco</label>
                <div className="flex items-center gap-1">
                  {[
                    { label: 'P', w: 420, h: undefined },
                    { label: 'M', w: 560, h: undefined },
                    { label: 'G', w: 740, h: undefined },
                    { label: 'XL', w: 960, h: undefined },
                  ].map((sz) => (
                    <button
                      key={sz.label}
                      type="button"
                      onClick={() => onUpdateNode(node.id, { width: sz.w, height: sz.h })}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                        Math.abs(node.width - sz.w) <= 35 && !node.height
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'bg-white/[0.05] text-zinc-400 hover:bg-white/[0.1] hover:text-white'
                      }`}
                    >
                      {sz.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Largura</span>
                  <span className="font-mono">{Math.round(node.width)}px</span>
                </div>
                <input
                  type="range"
                  min={340}
                  max={1180}
                  step={20}
                  value={Math.min(1180, Math.max(340, Math.round(node.width)))}
                  onChange={(e) => onUpdateNode(node.id, { width: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] text-zinc-400">
                  <span>Altura</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono">
                      {node.height ? `${Math.round(node.height)}px` : 'Auto'}
                    </span>
                    {node.height && (
                      <button
                        type="button"
                        onClick={() => onUpdateNode(node.id, { height: undefined })}
                        className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9.5px] text-zinc-300 hover:bg-white/[0.12]"
                      >
                        Auto
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={240}
                  max={840}
                  step={20}
                  value={Math.min(840, Math.max(240, Math.round(node.height ?? 420)))}
                  onChange={(e) => onUpdateNode(node.id, { height: Number(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer accent-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">Subtítulo</label>
              <input
                type="text"
                value={node.subtitle ?? ''}
                onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
                placeholder="Resumo da esteira de produtos"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Eixo vertical (Y)</label>
                <input
                  type="text"
                  value={node.yAxisLabel ?? 'Valor'}
                  onChange={(e) => onUpdateNode(node.id, { yAxisLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Eixo horizontal (X)</label>
                <input
                  type="text"
                  value={node.xAxisLabel ?? 'Preço'}
                  onChange={(e) => onUpdateNode(node.id, { xAxisLabel: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-300">Produto Contínuo</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(node.id, {
                      continuityOffer: {
                        enabled: !(node.continuityOffer?.enabled ?? false),
                        title: node.continuityOffer?.title ?? 'Produto Contínuo',
                        price: node.continuityOffer?.price ?? '',
                        description: node.continuityOffer?.description ?? '',
                        color: node.continuityOffer?.color ?? '#10b981',
                      },
                    })
                  }
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                    (node.continuityOffer?.enabled ?? false)
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/[0.06] text-zinc-400'
                  }`}
                >
                  {(node.continuityOffer?.enabled ?? false) ? 'Ativo' : 'Oculto'}
                </button>
              </div>
              {(node.continuityOffer?.enabled ?? false) && (
                <div className="mt-2 space-y-1.5">
                  <input
                    type="text"
                    value={node.continuityOffer?.title ?? ''}
                    placeholder="Nome da recorrência"
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        continuityOffer: {
                          enabled: true,
                          title: e.target.value,
                          price: node.continuityOffer?.price ?? '',
                          description: node.continuityOffer?.description ?? '',
                          color: node.continuityOffer?.color ?? '#10b981',
                        },
                      })
                    }
                    className="w-full rounded border border-white/10 bg-[#0d0d0d] px-2 py-1 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
                  />
                  <CurrencyInput
                    compact
                    allowFree
                    defaultSuffix="/mês"
                    showPeriodSelector
                    periodOptions={['/mês', '/ano', '']}
                    value={node.continuityOffer?.price ?? ''}
                    placeholder="97"
                    onChange={(val) =>
                      onUpdateNode(node.id, {
                        continuityOffer: {
                          enabled: true,
                          title: node.continuityOffer?.title ?? 'Produto Contínuo',
                          price: val,
                          description: node.continuityOffer?.description ?? '',
                          color: node.continuityOffer?.color ?? '#10b981',
                        },
                      })
                    }
                  />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-400">
                Degraus ({(node.valueLadderSteps ?? []).length})
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpdateNode(node.id, {
                    valueLadderSteps: [
                      ...(node.valueLadderSteps ?? []),
                      {
                        id: `vl-${Date.now()}`,
                        tier: 'Novo Nível',
                        name: `Produto ${(node.valueLadderSteps ?? []).length + 1}`,
                        price: '',
                        description: '',
                        color: '#3b82f6',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
                Degrau
              </button>
            </div>
            <div className="space-y-2">
              {(node.valueLadderSteps ?? []).map((st) => (
                <div
                  key={st.id}
                  className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#0d0d0d] p-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: st.color }}
                    />
                    <input
                      type="text"
                      value={st.name}
                      placeholder="Nome do produto"
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          valueLadderSteps: (node.valueLadderSteps ?? []).map((s) =>
                            s.id === st.id ? { ...s, name: e.target.value } : s
                          ),
                        })
                      }
                      className="min-w-0 flex-1 rounded border border-white/10 bg-[#161616] px-2 py-1 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNode(node.id, {
                          valueLadderSteps: (node.valueLadderSteps ?? []).filter(
                            (s) => s.id !== st.id
                          ),
                        })
                      }
                      className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <SelectOrCustom
                      compact
                      value={st.tier}
                      options={MARKETING_OPTIONS.valueLadderTiers}
                      placeholder="Nível"
                      customPlaceholder="Isca / Front / Back"
                      onChange={(val) =>
                        onUpdateNode(node.id, {
                          valueLadderSteps: (node.valueLadderSteps ?? []).map((s) =>
                            s.id === st.id ? { ...s, tier: val } : s
                          ),
                        })
                      }
                    />
                    <CurrencyInput
                      compact
                      allowFree
                      showPeriodSelector
                      periodOptions={['', '/mês', '/ano']}
                      value={st.price ?? ''}
                      placeholder="0"
                      onChange={(val) =>
                        onUpdateNode(node.id, {
                          valueLadderSteps: (node.valueLadderSteps ?? []).map((s) =>
                            s.id === st.id ? { ...s, price: val } : s
                          ),
                        })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DUAL METRICS FOR ALL FUNNEL NODES */}
        {hasDualMetrics && (() => {
          const hasAnyMetric = Boolean(
            node.metricPrimaryLabel ||
              node.metricPrimaryValue ||
              node.metricSecondaryLabel ||
              node.metricSecondaryValue
          );
          const hasMetric1 = Boolean(node.metricPrimaryLabel || node.metricPrimaryValue);
          const hasMetric2 = Boolean(node.metricSecondaryLabel || node.metricSecondaryValue);
          return (
            <div className="space-y-2 border-t border-white/[0.06] pt-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">
                  Indicadores do bloco
                </label>
                {hasAnyMetric && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNode(node.id, {
                        metricPrimaryLabel: '',
                        metricPrimaryValue: '',
                        metricSecondaryLabel: '',
                        metricSecondaryValue: '',
                      })
                    }
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    Limpar tudo
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <div className="grid flex-1 grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={node.metricPrimaryLabel ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, { metricPrimaryLabel: e.target.value })
                      }
                      placeholder="Rótulo 1 (ex: CTR)"
                      className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={node.metricPrimaryValue ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, { metricPrimaryValue: e.target.value })
                      }
                      placeholder="Valor 1"
                      className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    title="Limpar indicador 1"
                    disabled={!hasMetric1}
                    onClick={() =>
                      onUpdateNode(node.id, {
                        metricPrimaryLabel: '',
                        metricPrimaryValue: '',
                      })
                    }
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] transition-colors ${
                      hasMetric1
                        ? 'text-zinc-400 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400'
                        : 'cursor-default opacity-25 text-zinc-600'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="grid flex-1 grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={node.metricSecondaryLabel ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, { metricSecondaryLabel: e.target.value })
                      }
                      placeholder="Rótulo 2 (ex: Leads)"
                      className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={node.metricSecondaryValue ?? ''}
                      onChange={(e) =>
                        onUpdateNode(node.id, { metricSecondaryValue: e.target.value })
                      }
                      placeholder="Valor 2"
                      className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    title="Limpar indicador 2"
                    disabled={!hasMetric2}
                    onClick={() =>
                      onUpdateNode(node.id, {
                        metricSecondaryLabel: '',
                        metricSecondaryValue: '',
                      })
                    }
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] transition-colors ${
                      hasMetric2
                        ? 'text-zinc-400 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400'
                        : 'cursor-default opacity-25 text-zinc-600'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Subtitle for remaining types */}
        {(node.type === 'audience' ||
          node.type === 'kpi' ||
          node.type === 'chart' ||
          node.type === 'mindmap' ||
          node.type === 'frame') && (
          <div>
            <label className="block text-xs font-medium text-slate-400">Subtítulo</label>
            <input
              type="text"
              value={node.subtitle ?? ''}
              onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
              className={inputClass}
            />
          </div>
        )}

        {/* Stage fields */}
        {node.type === 'stage' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Fase</label>
              <select
                value={node.phase ?? 'Atração'}
                onChange={(e) =>
                  onUpdateNode(node.id, { phase: e.target.value as FunnelPhase })
                }
                className={inputClass}
              >
                {PHASES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400">Canal</label>
                <input
                  type="text"
                  value={node.channel ?? ''}
                  onChange={(e) => onUpdateNode(node.id, { channel: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400">Orçamento</label>
                <CurrencyInput
                  defaultSuffix="/dia"
                  showPeriodSelector
                  periodOptions={['/dia', '/mês', '']}
                  value={node.budget ?? ''}
                  placeholder="0"
                  onChange={(val) => onUpdateNode(node.id, { budget: val })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Responsável</label>
              <input
                type="text"
                value={node.owner ?? ''}
                onChange={(e) => onUpdateNode(node.id, { owner: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* Description for stage, mindmap, note */}
        {(node.type === 'stage' || node.type === 'mindmap' || node.type === 'note') && (
          <div>
            <label className="block text-xs font-medium text-slate-400">Descrição</label>
            <textarea
              rows={3}
              value={node.description ?? ''}
              onChange={(e) => onUpdateNode(node.id, { description: e.target.value })}
              className={inputClass}
            />
          </div>
        )}

        {/* Mindmap styling & branching */}
        {node.type === 'mindmap' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Cor do ramo</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {[
                  '#3b82f6',
                  '#d946ef',
                  '#10b981',
                  '#f59e0b',
                  '#06b6d4',
                  '#f43f5e',
                  '#8b5cf6',
                  '#94a3b8',
                ].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { mindmapColor: hex })}
                    style={{ backgroundColor: hex }}
                    className={`h-6 w-6 rounded-full ${
                      (node.mindmapColor || '#3b82f6') === hex
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400">Estilo do nó</label>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0d0d0d] p-1">
                {(
                  [
                    { id: 'clean', label: 'Texto limpo' },
                    { id: 'box', label: 'Caixa com borda' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { mindmapVariant: item.id })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      (node.mindmapVariant ?? 'clean') === item.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateNode(node.id, { mindmapBold: !node.mindmapBold })}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  node.mindmapBold
                    ? 'border-blue-500 bg-blue-500/15 text-white'
                    : 'border-white/10 bg-[#0d0d0d] text-slate-400 hover:text-white'
                }`}
              >
                Negrito
              </button>
              <button
                type="button"
                onClick={() => onUpdateNode(node.id, { mindmapItalic: !node.mindmapItalic })}
                className={`rounded-lg border px-2.5 py-1.5 text-xs italic transition-colors ${
                  node.mindmapItalic
                    ? 'border-blue-500 bg-blue-500/15 text-white'
                    : 'border-white/10 bg-[#0d0d0d] text-slate-400 hover:text-white'
                }`}
              >
                Itálico
              </button>
            </div>

            <button
              type="button"
              onClick={() => onBranchMindmap(node)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-300 hover:bg-blue-500/20"
            >
              <GitBranchPlus className="h-3.5 w-3.5" />
              Criar sub-ramo (Tab)
            </button>
          </div>
        )}

        {/* Note tone */}
        {node.type === 'note' && (
          <div>
            <label className="block text-xs font-medium text-slate-400">Cor da nota</label>
            <div className="mt-2 flex items-center gap-2">
              {NOTE_TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  title={t.label}
                  onClick={() => onUpdateNode(node.id, { tone: t.value })}
                  className={`h-6 w-6 rounded-md ${t.swatch} ${
                    (node.tone ?? 'yellow') === t.value
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Checklist editor */}
        {hasChecklist && (
          <div className="border-t border-white/[0.06] pt-3">
            <label className="block text-xs font-medium text-slate-400">
              Checklist operacional
            </label>
            <div className="mt-2 space-y-1.5">
              {(node.checklist ?? []).map((item) => (
                <div key={item.id} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() =>
                      onUpdateNode(node.id, {
                        checklist: (node.checklist ?? []).map((c) =>
                          c.id === item.id ? { ...c, done: !c.done } : c
                        ),
                      })
                    }
                    className="h-3.5 w-3.5 accent-blue-500"
                  />
                  <input
                    type="text"
                    value={item.text}
                    onChange={(e) =>
                      onUpdateNode(node.id, {
                        checklist: (node.checklist ?? []).map((c) =>
                          c.id === item.id ? { ...c, text: e.target.value } : c
                        ),
                      })
                    }
                    className="min-w-0 flex-1 rounded border border-white/10 bg-[#0d0d0d] px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNode(node.id, {
                        checklist: (node.checklist ?? []).filter((c) => c.id !== item.id),
                      })
                    }
                    className="p-1 text-slate-500 hover:text-rose-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-1.5">
              <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newTaskText.trim()) {
                    onUpdateNode(node.id, {
                      checklist: [
                        ...(node.checklist ?? []),
                        { id: `ck-${Date.now()}`, text: newTaskText.trim(), done: false },
                      ],
                    });
                    setNewTaskText('');
                  }
                }}
                placeholder="Nova tarefa..."
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newTaskText.trim()) return;
                  onUpdateNode(node.id, {
                    checklist: [
                      ...(node.checklist ?? []),
                      { id: `ck-${Date.now()}`, text: newTaskText.trim(), done: false },
                    ],
                  });
                  setNewTaskText('');
                }}
                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Audience fields */}
        {node.type === 'audience' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Segmentos (um por linha)
              </label>
              <textarea
                rows={3}
                value={(node.audienceSegments ?? []).join('\n')}
                onChange={(e) =>
                  onUpdateNode(node.id, {
                    audienceSegments: e.target.value.split('\n').filter((l) => l.trim() !== ''),
                  })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Dores principais (uma por linha)
              </label>
              <textarea
                rows={3}
                value={(node.pains ?? []).join('\n')}
                onChange={(e) =>
                  onUpdateNode(node.id, {
                    pains: e.target.value.split('\n').filter((l) => l.trim() !== ''),
                  })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">
                Canais (separados por vírgula)
              </label>
              <input
                type="text"
                value={(node.channels ?? []).join(', ')}
                onChange={(e) =>
                  onUpdateNode(node.id, {
                    channels: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className={inputClass}
              />
            </div>
          </div>
        )}

        {/* KPI editor */}
        {node.type === 'kpi' && (
          <div className="border-t border-white/[0.06] pt-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-400">Indicadores</label>
              <div className="flex items-center gap-2">
                {(node.kpis ?? []).length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateNode(node.id, { kpis: [] })}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    Limpar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(node.id, {
                      kpis: [
                        ...(node.kpis ?? []),
                        {
                          id: `kp-${Date.now()}`,
                          metric: '',
                          target: '',
                          current: '',
                          trend: 'neutral',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-200 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>
            </div>
            <div className="mt-2 space-y-2.5">
              {(node.kpis ?? []).map((row) => (
                <div
                  key={row.id}
                  className="space-y-1.5 rounded-lg border border-white/[0.08] bg-[#0d0d0d] p-2.5"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={row.metric}
                      placeholder="Nome da métrica (ex: CPL)"
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          kpis: (node.kpis ?? []).map((k) =>
                            k.id === row.id ? { ...k, metric: e.target.value } : k
                          ),
                        })
                      }
                      className="min-w-0 flex-1 rounded border border-white/10 bg-[#161616] px-2 py-1 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      title="Remover indicador"
                      onClick={() =>
                        onUpdateNode(node.id, {
                          kpis: (node.kpis ?? []).filter((k) => k.id !== row.id),
                        })
                      }
                      className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={row.target}
                      placeholder="Meta"
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          kpis: (node.kpis ?? []).map((k) =>
                            k.id === row.id ? { ...k, target: e.target.value } : k
                          ),
                        })
                      }
                      className="rounded border border-white/10 bg-[#161616] px-2 py-1 font-mono text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={row.current}
                      placeholder="Atual"
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          kpis: (node.kpis ?? []).map((k) =>
                            k.id === row.id ? { ...k, current: e.target.value } : k
                          ),
                        })
                      }
                      className="rounded border border-white/10 bg-[#161616] px-2 py-1 font-mono text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <select
                      value={row.trend}
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          kpis: (node.kpis ?? []).map((k) =>
                            k.id === row.id
                              ? { ...k, trend: e.target.value as 'up' | 'down' | 'neutral' }
                              : k
                          ),
                        })
                      }
                      className="rounded border border-white/10 bg-[#161616] px-1.5 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="up">Positiva</option>
                      <option value="neutral">Estável</option>
                      <option value="down">Alerta</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Chart editor */}
        {node.type === 'chart' && (
          <div className="space-y-3 border-t border-white/[0.06] pt-3">
            <div>
              <label className="block text-xs font-medium text-slate-400">Tipo de gráfico</label>
              <div className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-[#0d0d0d] p-1">
                {(
                  [
                    { id: 'bar', label: 'Barras' },
                    { id: 'horizontal_bar', label: 'Horiz.' },
                    { id: 'line', label: 'Linha' },
                    { id: 'area', label: 'Área' },
                    { id: 'pie', label: 'Pizza' },
                    { id: 'donut', label: 'Rosca' },
                    { id: 'funnel', label: 'Funil' },
                  ] as { id: ChartKind; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateNode(node.id, { chartKind: item.id })}
                    className={`rounded-md py-1 text-xs font-medium transition-colors ${
                      (node.chartKind ?? 'bar') === item.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400">Unidade</label>
              <input
                type="text"
                value={node.chartUnit ?? ''}
                onChange={(e) => onUpdateNode(node.id, { chartUnit: e.target.value })}
                placeholder="Ex: x, %, SQLs"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-400">Série de dados</label>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(node.id, {
                      chartData: [
                        ...(node.chartData ?? []),
                        { id: `cd-${Date.now()}`, label: 'Etapa', value: 100 },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ponto
                </button>
              </div>
              <div className="mt-2 space-y-1.5">
                {(node.chartData ?? []).map((datum) => (
                  <div key={datum.id} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={datum.label}
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          chartData: (node.chartData ?? []).map((d) =>
                            d.id === datum.id ? { ...d, label: e.target.value } : d
                          ),
                        })
                      }
                      className="min-w-0 flex-1 rounded border border-white/10 bg-[#0d0d0d] px-2 py-1 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      step="any"
                      value={datum.value}
                      onChange={(e) =>
                        onUpdateNode(node.id, {
                          chartData: (node.chartData ?? []).map((d) =>
                            d.id === datum.id ? { ...d, value: Number(e.target.value) || 0 } : d
                          ),
                        })
                      }
                      className="w-20 rounded border border-white/10 bg-[#0d0d0d] px-2 py-1 text-right font-mono text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNode(node.id, {
                          chartData: (node.chartData ?? []).filter((d) => d.id !== datum.id),
                        })
                      }
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Dimensions */}
        {node.type !== 'drawing' && (
          <div className="border-t border-white/[0.06] pt-3">
            <label className="block text-xs font-medium text-slate-400">
              Largura do bloco ({node.width}px)
            </label>
            <input
              type="range"
              min={node.type === 'value_ladder' ? 420 : node.type === 'sales_funnel' ? 340 : 120}
              max={
                node.type === 'frame' ||
                node.type === 'sales_funnel' ||
                node.type === 'value_ladder'
                  ? 760
                  : node.type === 'table'
                    ? 680
                    : 520
              }
              step={10}
              value={node.width}
              onChange={(e) => onUpdateNode(node.id, { width: Number(e.target.value) })}
              className="mt-1.5 w-full accent-blue-500"
            />
            {node.type === 'frame' && (
              <div className="mt-2.5">
                <label className="block text-xs font-medium text-slate-400">
                  Altura do quadro ({node.height ?? 560}px)
                </label>
                <input
                  type="range"
                  min={260}
                  max={960}
                  step={10}
                  value={node.height ?? 560}
                  onChange={(e) => onUpdateNode(node.id, { height: Number(e.target.value) })}
                  className="mt-1.5 w-full accent-blue-500"
                />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-white/[0.08] p-4">
        <button
          type="button"
          onClick={() => onDuplicateNode(node)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicar
        </button>
        <button
          type="button"
          onClick={() => onDeleteNode(node.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/20"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Excluir
        </button>
      </div>
    </aside>
  );
};
