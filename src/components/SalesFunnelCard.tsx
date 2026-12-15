import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Filter,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CanvasNode, DiagramTemplate, SalesFunnelStage } from '../types';
import { PercentInput } from './SmartInputs';
import {
  computeSalesFunnelMetrics,
  syncFunnelStagesConversions,
} from '../lib/funnelMath';

const STAGE_COLOR_PALETTE = [
  { label: 'Azul', hex: '#3b82f6' },
  { label: 'Ciano', hex: '#06b6d4' },
  { label: 'Violeta', hex: '#8b5cf6' },
  { label: 'Esmeralda', hex: '#10b981' },
  { label: 'Âmbar', hex: '#f59e0b' },
  { label: 'Laranja', hex: '#f97316' },
  { label: 'Rosa', hex: '#f43f5e' },
  { label: 'Turquesa', hex: '#14b8a6' },
  { label: 'Grafite', hex: '#71717a' },
];

export const SALES_FUNNEL_PRESETS: {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  stages: () => SalesFunnelStage[];
}[] = [
  {
    id: 'classic',
    label: 'Clássico (ToFu → BoFu)',
    title: 'Funil de Vendas',
    subtitle: 'Jornada de aquisição até conversão',
    stages: () => [
      {
        id: `fs-${Date.now()}-1`,
        name: 'Topo · Atração',
        description: 'Anúncios, Blog/SEO e Conteúdo',
        value: '10.000 visitantes',
        conversion: '100%',
        color: '#3b82f6',
      },
      {
        id: `fs-${Date.now()}-2`,
        name: 'Meio · Captura & Nutrição',
        description: 'Landing Page, Isca e E-mail',
        value: '1.800 leads',
        conversion: '18%',
        color: '#06b6d4',
      },
      {
        id: `fs-${Date.now()}-3`,
        name: 'Fundo · Oportunidade',
        description: 'WhatsApp, Webinar ou Demonstração',
        value: '420 qualificados',
        conversion: '23%',
        color: '#8b5cf6',
      },
      {
        id: `fs-${Date.now()}-4`,
        name: 'Conversão · Clientes',
        description: 'Checkout / Fechamento Comercial',
        value: '96 vendas',
        conversion: '22,8%',
        color: '#10b981',
      },
    ],
  },
  {
    id: 'perpetual',
    label: 'Funil Perpétuo',
    title: 'Funil Perpétuo',
    subtitle: 'Tráfego direto → Página → Checkout → Upsell',
    stages: () => [
      {
        id: `fs-${Date.now()}-1`,
        name: 'Tráfego Pago',
        description: 'Meta Ads + Google Ads',
        value: '5.000 cliques',
        conversion: '100%',
        color: '#3b82f6',
      },
      {
        id: `fs-${Date.now()}-2`,
        name: 'Página de Vendas / VSL',
        description: 'Oferta principal + provas sociais',
        value: '3.600 views',
        conversion: '72%',
        color: '#8b5cf6',
      },
      {
        id: `fs-${Date.now()}-3`,
        name: 'Checkout + Order Bump',
        description: 'Recuperação via E-mail & WhatsApp',
        value: '450 iniciados',
        conversion: '12,5%',
        color: '#f59e0b',
      },
      {
        id: `fs-${Date.now()}-4`,
        name: 'Compra + Upsell',
        description: 'Cliente ativo + oferta complementar',
        value: '135 vendas',
        conversion: '30%',
        color: '#10b981',
      },
    ],
  },
  {
    id: 'b2b',
    label: 'Comercial B2B / SDR',
    title: 'Funil Comercial B2B',
    subtitle: 'MQL → SQL → Reunião → Contrato',
    stages: () => [
      {
        id: `fs-${Date.now()}-1`,
        name: 'Leads Captados (MQL)',
        description: 'Formulário + Inbound + Outbound',
        value: '600 leads',
        conversion: '100%',
        color: '#3b82f6',
      },
      {
        id: `fs-${Date.now()}-2`,
        name: 'Qualificação SDR (SQL)',
        description: 'Cadência WhatsApp + E-mail',
        value: '210 qualificados',
        conversion: '35%',
        color: '#06b6d4',
      },
      {
        id: `fs-${Date.now()}-3`,
        name: 'Reunião / Diagnóstico',
        description: 'Apresentação de proposta',
        value: '115 reuniões',
        conversion: '55%',
        color: '#f59e0b',
      },
      {
        id: `fs-${Date.now()}-4`,
        name: 'Contratos Fechados',
        description: 'Onboarding + Recorrência',
        value: '34 clientes',
        conversion: '29,5%',
        color: '#10b981',
      },
    ],
  },
  {
    id: 'blank',
    label: 'Limpo (vazio)',
    title: 'Funil de Vendas',
    subtitle: '',
    stages: () => [],
  },
];

interface SalesFunnelCardProps {
  node: CanvasNode;
  selected: boolean;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  customTemplates?: DiagramTemplate[];
  onSaveTemplate?: (tpl: DiagramTemplate) => void;
  onDeleteTemplate?: (id: string) => void;
}

export const SalesFunnelCard: React.FC<SalesFunnelCardProps> = ({
  node,
  selected,
  onUpdateNode,
  customTemplates = [],
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const stages = node.funnelStages ?? [];
  const [activeStageId, setActiveStageId] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const activeStage = stages.find((s) => s.id === activeStageId) ?? null;

  const updateStage = (stageId: string, patch: Partial<SalesFunnelStage>) => {
    const nextStages = stages.map((s) => (s.id === stageId ? { ...s, ...patch } : s));
    onUpdateNode(node.id, {
      funnelStages:
        patch.value !== undefined ? syncFunnelStagesConversions(nextStages) : nextStages,
    });
  };

  const addStage = () => {
    const nextColor =
      STAGE_COLOR_PALETTE[stages.length % STAGE_COLOR_PALETTE.length].hex;
    const created: SalesFunnelStage = {
      id: `fs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: `Etapa ${stages.length + 1}`,
      description: '',
      value: '',
      conversion: '',
      color: nextColor,
    };
    onUpdateNode(node.id, { funnelStages: syncFunnelStagesConversions([...stages, created]) });
    setActiveStageId(created.id);
  };

  const removeStage = (stageId: string) => {
    const remaining = stages.filter((s) => s.id !== stageId);
    onUpdateNode(node.id, {
      funnelStages: syncFunnelStagesConversions(remaining),
    });
    if (activeStageId === stageId) setActiveStageId(null);
  };

  const moveStage = (stageId: string, dir: -1 | 1) => {
    const idx = stages.findIndex((s) => s.id === stageId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= stages.length) return;
    const copy = [...stages];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onUpdateNode(node.id, { funnelStages: syncFunnelStagesConversions(copy) });
  };

  const applyPreset = (presetId: string) => {
    const preset = SALES_FUNNEL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdateNode(node.id, {
      title: preset.title,
      subtitle: preset.subtitle,
      funnelStages: syncFunnelStagesConversions(preset.stages()),
    });
    setActiveStageId(null);
    setPresetsOpen(false);
  };

  const applyCustomTemplate = (tpl: DiagramTemplate) => {
    const ts = Date.now();
    const clonedStages: SalesFunnelStage[] = (tpl.funnelStages ?? []).map((s, idx) => ({
      ...s,
      id: `fs-${ts}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    }));
    onUpdateNode(node.id, {
      title: tpl.title || tpl.name,
      subtitle: tpl.subtitle || '',
      funnelStages: clonedStages,
    });
    setActiveStageId(null);
    setPresetsOpen(false);
  };

  const handleSaveCurrentAsTemplate = () => {
    if (!onSaveTemplate) return;
    const cleanName = templateName.trim() || node.title.trim() || 'Meu Funil';
    onSaveTemplate({
      id: `dtpl-sf-${Date.now()}`,
      kind: 'sales_funnel',
      name: cleanName.slice(0, 80),
      title: node.title || cleanName,
      subtitle: node.subtitle ?? '',
      funnelStages: stages.map((s) => ({ ...s })),
    });
    setTemplateName('');
    setSavingTemplate(false);
  };

  // SVG Funnel geometry (data-driven proportional trapezoids + aligned conversion rail)
  const hasAnyMetricsRail =
    stages.some((s) => Boolean(s.value?.trim()) || Boolean(s.conversion?.trim()));
  const svgW = 468;
  const funnelCx = hasAnyMetricsRail ? 190 : svgW / 2;
  const maxTopWidth = hasAnyMetricsRail ? 344 : 412;
  const minProportionalWidth = hasAnyMetricsRail ? 58 : 80;
  const fallbackMinBottomWidth = hasAnyMetricsRail ? 136 : 156;

  const funnelSummary = computeSalesFunnelMetrics(stages, {
    maxTopWidth,
    minProportionalWidth,
    fallbackMinBottomWidth,
  });

  const stageGap = 7;
  const padTop = 10;
  const padBottom = 10;
  const count = Math.max(1, stages.length);
  const widthScale = Math.max(0.65, (node.width || 460) / svgW);
  const targetSvgH =
    node.height && node.height > 180
      ? Math.max(140, (node.height - 132) / widthScale)
      : null;
  const stageH =
    targetSvgH !== null
      ? Math.max(
          44,
          Math.min(
            120,
            Math.round((targetSvgH - padTop - padBottom - Math.max(0, count - 1) * stageGap) / count)
          )
        )
      : 58;
  const svgH = Math.max(
    110,
    padTop + padBottom + stages.length * stageH + Math.max(0, stages.length - 1) * stageGap
  );
  const railLineStartOffset = 6;
  const railTextX = 456;
  const railGuideEndX = 382;
  const activeStageIndex = activeStage ? stages.findIndex((s) => s.id === activeStage.id) : -1;
  const activeStageMetrics =
    activeStageIndex >= 0 ? funnelSummary.stages[activeStageIndex] ?? null : null;

  return (
    <div className="overflow-hidden rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Filter className="h-3.5 w-3.5 shrink-0 text-sky-400" />
          <input
            type="text"
            value={node.title}
            placeholder="Título do funil..."
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
            className="min-w-0 flex-1 bg-transparent font-display text-xs font-semibold text-white placeholder:text-zinc-500 outline-none focus:text-sky-200"
          />
        </div>

        <div
          className="relative flex shrink-0 items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            title="Escolher modelo de funil"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Sparkles className="h-3 w-3" />
            Modelos
          </button>
          <button
            type="button"
            onClick={addStage}
            title="Adicionar etapa ao funil"
            className="inline-flex items-center gap-1 rounded-md bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <Plus className="h-3 w-3" />
            Etapa
          </button>

          {presetsOpen && (
            <div className="absolute top-full right-0 z-40 mt-1.5 w-64 rounded-xl border border-white/12 bg-[#141414] p-2 shadow-2xl">
              {/* Save current structure as reusable template */}
              {onSaveTemplate && (
                <div className="mb-2 border-b border-white/[0.08] pb-2">
                  {savingTemplate ? (
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={templateName}
                        onChange={(e) => setTemplateName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveCurrentAsTemplate();
                          if (e.key === 'Escape') setSavingTemplate(false);
                        }}
                        placeholder="Nome do modelo (ex: Meu Funil SaaS)"
                        className="w-full rounded-md border border-white/12 bg-[#1f1f1f] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSavingTemplate(false)}
                          className="rounded-md px-2 py-1 text-[11px] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveCurrentAsTemplate}
                          className="rounded-md bg-sky-500/20 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/30"
                        >
                          Salvar modelo
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateName(node.title || '');
                        setSavingTemplate(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-left text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/15 hover:text-sky-200"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5 shrink-0" />
                      Salvar atual como modelo
                    </button>
                  )}
                </div>
              )}

              {/* User custom templates */}
              {customTemplates.length > 0 && (
                <div className="mb-2 border-b border-white/[0.08] pb-2">
                  <div className="px-2 py-1 text-[10px] font-medium text-zinc-500">
                    Meus modelos ({customTemplates.length})
                  </div>
                  <div className="max-h-36 space-y-0.5 overflow-y-auto">
                    {customTemplates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-200 transition-colors hover:bg-white/[0.08]"
                      >
                        <button
                          type="button"
                          onClick={() => applyCustomTemplate(tpl)}
                          className="min-w-0 flex-1 truncate text-left hover:text-white"
                          title={tpl.name}
                        >
                          {tpl.name}
                        </button>
                        {onDeleteTemplate && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTemplate(tpl.id);
                            }}
                            title="Excluir modelo"
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-zinc-500 opacity-0 transition-all group-hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-2 py-1 text-[10px] font-medium text-zinc-500">
                Modelos prontos
              </div>
              {SALES_FUNNEL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
                >
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subtitle (editable inline) */}
      <div className="px-4 pt-2.5" onPointerDown={(e) => e.stopPropagation()}>
        <input
          type="text"
          value={node.subtitle ?? ''}
          placeholder="Subtítulo ou objetivo do funil (opcional)..."
          onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
          className="w-full bg-transparent text-[11px] text-zinc-400 placeholder:text-zinc-600 outline-none focus:text-zinc-200"
        />
      </div>

      {/* Visual SVG Tapered Sales Funnel */}
      <div className="px-3.5 pt-2 pb-3">
        {stages.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/10 px-4 py-9 text-center">
            <p className="text-xs font-medium text-zinc-400">Funil vazio — pronto para montar</p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Adicione suas etapas do zero ou escolha um modelo salvo.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={addStage}
                className="inline-flex items-center gap-1 rounded-md bg-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.18]"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar primeira etapa
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setPresetsOpen(true)}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Usar modelo
              </button>
            </div>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={node.title || 'Funil de Vendas'}
          >
            <defs>
              {stages.map((st, idx) => (
                <linearGradient
                  key={st.id}
                  id={`funnel-grad-${node.id}-${idx}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={st.color} stopOpacity="0.92" />
                  <stop offset="100%" stopColor={st.color} stopOpacity="0.62" />
                </linearGradient>
              ))}
            </defs>

            {stages.map((st, idx) => {
              const metrics = funnelSummary.stages[idx];
              const topW = metrics?.topWidth ?? maxTopWidth;
              const botW = metrics?.bottomWidth ?? fallbackMinBottomWidth;

              const yTop = padTop + idx * (stageH + stageGap);
              const yBot = yTop + stageH;
              const xTopL = funnelCx - topW / 2;
              const xTopR = funnelCx + topW / 2;
              const xBotL = funnelCx - botW / 2;
              const xBotR = funnelCx + botW / 2;
              const xMidR = (xTopR + xBotR) / 2;
              const midY = (yTop + yBot) / 2;
              const isStageActive = activeStageId === st.id;

              const points = `${xTopL.toFixed(1)},${yTop} ${xTopR.toFixed(1)},${yTop} ${xBotR.toFixed(1)},${yBot} ${xBotL.toFixed(1)},${yBot}`;

              const labelBudgetW = Math.max(210, Math.min(maxTopWidth, Math.max(topW, botW) + 40));
              const maxChars = Math.max(20, Math.floor((labelBudgetW - 26) / 6.8));
              const truncName =
                st.name.length > maxChars
                  ? `${st.name.slice(0, maxChars - 1)}…`
                  : st.name || `Etapa ${idx + 1}`;
              const valueLine = (st.value ?? '').trim();
              const subLine = st.description
                ? st.description.length > maxChars + 4
                  ? `${st.description.slice(0, maxChars + 3)}…`
                  : st.description
                : '';

              const showIndexInside = topW >= 145;
              const conversionLabel = metrics?.displayConversion || '';
              const topShareLabel = metrics?.autoTopShareLabel || '';

              return (
                <g
                  key={st.id}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveStageId((cur) => (cur === st.id ? null : st.id));
                  }}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  {/* Proportional funnel trapezoid */}
                  <polygon
                    points={points}
                    fill={`url(#funnel-grad-${node.id}-${idx})`}
                    stroke={isStageActive ? '#ffffff' : 'rgba(255,255,255,0.16)'}
                    strokeWidth={isStageActive ? 2 : 1}
                    strokeLinejoin="round"
                  />
                  {/* Gloss top highlight line */}
                  <line
                    x1={xTopL + 3}
                    y1={yTop + 1.5}
                    x2={xTopR - 3}
                    y2={yTop + 1.5}
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth={1.2}
                  />

                  {/* Stage Index */}
                  {showIndexInside && (
                    <text
                      x={xTopL + 12}
                      y={yTop + 17}
                      fill="rgba(255,255,255,0.72)"
                      className="font-mono text-[9.5px] font-semibold select-none"
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </text>
                  )}

                  {/* Primary Stage Name (crisp legibility even on narrow bottom stages) */}
                  <text
                    x={funnelCx}
                    y={valueLine || subLine ? midY - 7 : midY + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    stroke="rgba(9, 10, 14, 0.72)"
                    strokeWidth={3}
                    paintOrder="stroke"
                    className="font-display text-[12.5px] font-semibold select-none"
                  >
                    {truncName}
                  </text>

                  {/* Volume or Description */}
                  {(valueLine || subLine) && (
                    <text
                      x={funnelCx}
                      y={midY + 11}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.92)"
                      stroke="rgba(9, 10, 14, 0.72)"
                      strokeWidth={2.6}
                      paintOrder="stroke"
                      className={`${valueLine ? 'font-mono' : ''} text-[10.5px] select-none`}
                    >
                      {valueLine || subLine}
                    </text>
                  )}

                  {/* Secondary description when volume is also present */}
                  {valueLine && subLine && (
                    <text
                      x={funnelCx}
                      y={yBot - 5}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.7)"
                      stroke="rgba(9, 10, 14, 0.7)"
                      strokeWidth={2.2}
                      paintOrder="stroke"
                      className="text-[8.8px] select-none"
                    >
                      {subLine}
                    </text>
                  )}

                  {/* Right-side automatic conversion rate rail */}
                  {hasAnyMetricsRail && (
                    <g>
                      {xMidR + railLineStartOffset < railGuideEndX && (
                        <line
                          x1={xMidR + railLineStartOffset}
                          y1={midY}
                          x2={railGuideEndX}
                          y2={midY}
                          stroke={
                            isStageActive
                              ? 'rgba(255,255,255,0.45)'
                              : 'rgba(255,255,255,0.14)'
                          }
                          strokeWidth={1}
                          strokeDasharray="2.5 3"
                        />
                      )}
                      <circle
                        cx={Math.min(xMidR + 3, railGuideEndX)}
                        cy={midY}
                        r={2}
                        fill={st.color}
                      />
                      <text
                        x={railTextX}
                        y={
                          topShareLabel || ((idx === 0 || idx === 1) && metrics?.isAutoCalculated)
                            ? midY - 1
                            : midY + 4
                        }
                        textAnchor="end"
                        fill={
                          conversionLabel
                            ? idx === 0
                              ? 'rgba(228,228,231,0.92)'
                              : '#ffffff'
                            : 'rgba(113,113,122,0.8)'
                        }
                        className="font-mono text-[12px] font-semibold select-none tabular-nums"
                      >
                        {conversionLabel || '—'}
                      </text>
                      {idx === 0 && metrics?.isAutoCalculated && (
                        <text
                          x={railTextX}
                          y={midY + 11}
                          textAnchor="end"
                          fill="rgba(161,161,170,0.78)"
                          className="text-[8.5px] select-none"
                        >
                          base topo
                        </text>
                      )}
                      {idx === 1 && metrics?.isAutoCalculated && (
                        <text
                          x={railTextX}
                          y={midY + 11}
                          textAnchor="end"
                          fill="rgba(161,161,170,0.78)"
                          className="text-[8.5px] select-none"
                        >
                          da etapa 1
                        </text>
                      )}
                      {topShareLabel && (
                        <text
                          x={railTextX}
                          y={midY + 11}
                          textAnchor="end"
                          fill="rgba(161,161,170,0.78)"
                          className="font-mono text-[8.5px] select-none tabular-nums"
                        >
                          {topShareLabel} topo
                        </text>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {/* Automatic Overall Funnel Conversion Strip */}
        {funnelSummary.overallRateLabel && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-white/[0.07] px-1 pt-2 text-[11px] text-zinc-400">
            <div className="flex items-center gap-1.5">
              <span>Conversão geral</span>
              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                {funnelSummary.overallRateLabel}
              </span>
            </div>
            {stages.length >= 3 &&
              funnelSummary.bottleneckStageName &&
              funnelSummary.bottleneckStepRateLabel && (
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="text-zinc-500">Maior gargalo:</span>
                  <span className="max-w-[140px] truncate text-zinc-200">
                    {funnelSummary.bottleneckStageName}
                  </span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {funnelSummary.bottleneckStepRateLabel}
                  </span>
                </div>
              )}
          </div>
        )}

        {/* Inline Stage Editor (opens when user clicks any funnel layer) */}
        {activeStage ? (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-2.5 rounded-lg border border-white/[0.1] bg-[#0e0e0e] p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-200">
                Editar etapa {stages.findIndex((s) => s.id === activeStage.id) + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Mover para cima"
                  onClick={() => moveStage(activeStage.id, -1)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Mover para baixo"
                  onClick={() => moveStage(activeStage.id, 1)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Remover etapa"
                  onClick={() => removeStage(activeStage.id)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={activeStage.name}
                placeholder="Nome da etapa"
                onChange={(e) => updateStage(activeStage.id, { name: e.target.value })}
                className="col-span-2 rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
              <input
                type="text"
                value={activeStage.value ?? ''}
                placeholder="Número (ex: 1.500 leads)"
                onChange={(e) => updateStage(activeStage.id, { value: e.target.value })}
                className="rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-sky-400/60 focus:outline-none"
              />
              {activeStageMetrics?.isAutoCalculated ? (
                <div
                  title="Calculado automaticamente com base nos números das etapas"
                  className="flex items-center justify-between gap-1.5 rounded-md border border-sky-500/25 bg-sky-500/[0.08] px-2.5 py-1.5"
                >
                  <span className="text-[10px] font-medium text-sky-300/90">Auto</span>
                  <span className="font-mono text-xs font-semibold text-white tabular-nums">
                    {activeStageMetrics.autoConversionLabel}
                  </span>
                </div>
              ) : (
                <PercentInput
                  compact
                  value={activeStage.conversion ?? ''}
                  placeholder="Taxa (auto ao digitar nº)"
                  onChange={(val) => updateStage(activeStage.id, { conversion: val })}
                />
              )}
              <input
                type="text"
                value={activeStage.description ?? ''}
                placeholder="Canais / ações (ex: Meta Ads, Blog, E-mail)"
                onChange={(e) => updateStage(activeStage.id, { description: e.target.value })}
                className="col-span-2 rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {STAGE_COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => updateStage(activeStage.id, { color: c.hex })}
                    style={{ backgroundColor: c.hex }}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      activeStage.color === c.hex
                        ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0e0e0e]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveStageId(null)}
                className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          selected && (
            <div className="mt-1 text-center text-[10px] text-zinc-500">
              Clique em qualquer camada do funil para editar nome, cor, volume e taxa
            </div>
          )
        )}
      </div>
    </div>
  );
};
