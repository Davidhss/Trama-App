import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { CanvasNode, ContinuityOffer, DiagramTemplate, ValueLadderStep } from '../types';
import { CurrencyInput, MARKETING_OPTIONS, SelectOrCustom } from './SmartInputs';

const STEP_COLOR_PALETTE = [
  { label: 'Ciano', hex: '#06b6d4' },
  { label: 'Azul', hex: '#3b82f6' },
  { label: 'Violeta', hex: '#8b5cf6' },
  { label: 'Esmeralda', hex: '#10b981' },
  { label: 'Âmbar', hex: '#f59e0b' },
  { label: 'Laranja', hex: '#f97316' },
  { label: 'Rosa', hex: '#f43f5e' },
  { label: 'Turquesa', hex: '#14b8a6' },
  { label: 'Grafite', hex: '#71717a' },
];

export const VALUE_LADDER_PRESETS: {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  steps: () => ValueLadderStep[];
  continuity: () => ContinuityOffer;
}[] = [
  {
    id: 'brunson',
    label: 'Clássica Russell Brunson',
    title: 'Escada de Valor',
    subtitle: 'Ascensão do cliente: Isca → Front-End → Core → Back-End + Continuidade',
    steps: () => [
      {
        id: `vl-${Date.now()}-1`,
        tier: 'Isca / Lead Magnet',
        name: 'E-book / Diagnóstico',
        price: 'Grátis',
        description: 'Atração e captura de leads',
        color: '#06b6d4',
      },
      {
        id: `vl-${Date.now()}-2`,
        tier: 'Front-End',
        name: 'Produto de Entrada',
        price: 'R$ 47',
        description: 'Gera primeiros compradores',
        color: '#3b82f6',
      },
      {
        id: `vl-${Date.now()}-3`,
        tier: 'Meio / Core',
        name: 'Curso / Programa Principal',
        price: 'R$ 997',
        description: 'Transformação principal',
        color: '#8b5cf6',
      },
      {
        id: `vl-${Date.now()}-4`,
        tier: 'Back-End',
        name: 'Mentoria / High Ticket',
        price: 'R$ 12.000',
        description: 'Acompanhamento exclusivo',
        color: '#f59e0b',
      },
    ],
    continuity: () => ({
      enabled: true,
      title: 'Continuidade · Comunidade / Assinatura',
      price: 'R$ 97/mês',
      description: 'Receita recorrente em todos os níveis',
      color: '#10b981',
    }),
  },
  {
    id: 'agency',
    label: 'Serviço / Agência / B2B',
    title: 'Escada de Valor B2B',
    subtitle: 'Diagnóstico → Projeto Entrada → Fee Mensal → Consultoria Board',
    steps: () => [
      {
        id: `vl-${Date.now()}-1`,
        tier: 'Isca',
        name: 'Auditoria Gratuita',
        price: 'Grátis',
        description: 'Raio-X de conta e funil',
        color: '#06b6d4',
      },
      {
        id: `vl-${Date.now()}-2`,
        tier: 'Front-End',
        name: 'Setup & Implantação',
        price: 'R$ 2.500',
        description: 'Estruturação inicial',
        color: '#3b82f6',
      },
      {
        id: `vl-${Date.now()}-3`,
        tier: 'Core',
        name: 'Gestão Full Performance',
        price: 'R$ 5.000/mês',
        description: 'Operação e escala',
        color: '#8b5cf6',
      },
      {
        id: `vl-${Date.now()}-4`,
        tier: 'Back-End',
        name: 'Conselho / Equity',
        price: 'R$ 15.000+',
        description: 'Crescimento estratégico',
        color: '#f59e0b',
      },
    ],
    continuity: () => ({
      enabled: true,
      title: 'Retainer / Acompanhamento Mensal',
      price: 'Recorrente',
      description: 'Base previsível de MRR',
      color: '#10b981',
    }),
  },
  {
    id: 'blank',
    label: 'Limpa (vazia)',
    title: 'Escada de Valor',
    subtitle: '',
    steps: () => [],
    continuity: () => ({
      enabled: false,
      title: 'Produto Contínuo',
      price: '',
      description: '',
      color: '#10b981',
    }),
  },
];

interface ValueLadderCardProps {
  node: CanvasNode;
  selected: boolean;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  customTemplates?: DiagramTemplate[];
  onSaveTemplate?: (tpl: DiagramTemplate) => void;
  onDeleteTemplate?: (id: string) => void;
}

export const ValueLadderCard: React.FC<ValueLadderCardProps> = ({
  node,
  selected,
  onUpdateNode,
  customTemplates = [],
  onSaveTemplate,
  onDeleteTemplate,
}) => {
  const steps = node.valueLadderSteps ?? [];
  const continuity: ContinuityOffer = node.continuityOffer ?? {
    enabled: false,
    title: 'Produto Contínuo',
    price: '',
    description: '',
    color: '#10b981',
  };
  const yAxisLabel = node.yAxisLabel || 'Valor';
  const xAxisLabel = node.xAxisLabel || 'Preço';

  const [editingTarget, setEditingTarget] = useState<string | null>(null); // step.id or 'continuity'
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const activeStep =
    editingTarget && editingTarget !== 'continuity'
      ? steps.find((s) => s.id === editingTarget) ?? null
      : null;

  const updateStep = (stepId: string, patch: Partial<ValueLadderStep>) => {
    onUpdateNode(node.id, {
      valueLadderSteps: steps.map((s) => (s.id === stepId ? { ...s, ...patch } : s)),
    });
  };

  const addStep = () => {
    const nextColor =
      STEP_COLOR_PALETTE[steps.length % STEP_COLOR_PALETTE.length].hex;
    const defaultTier =
      steps.length === 0
        ? 'Isca'
        : steps.length === 1
          ? 'Front-End'
          : steps.length === 2
            ? 'Meio / Core'
            : 'Back-End';
    const created: ValueLadderStep = {
      id: `vl-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      tier: defaultTier,
      name: `Produto ${steps.length + 1}`,
      price: '',
      description: '',
      color: nextColor,
    };
    onUpdateNode(node.id, { valueLadderSteps: [...steps, created] });
    setEditingTarget(created.id);
  };

  const removeStep = (stepId: string) => {
    onUpdateNode(node.id, {
      valueLadderSteps: steps.filter((s) => s.id !== stepId),
    });
    if (editingTarget === stepId) setEditingTarget(null);
  };

  const moveStep = (stepId: string, dir: -1 | 1) => {
    const idx = steps.findIndex((s) => s.id === stepId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onUpdateNode(node.id, { valueLadderSteps: copy });
  };

  const updateContinuity = (patch: Partial<ContinuityOffer>) => {
    onUpdateNode(node.id, {
      continuityOffer: { ...continuity, ...patch },
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = VALUE_LADDER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onUpdateNode(node.id, {
      title: preset.title,
      subtitle: preset.subtitle,
      valueLadderSteps: preset.steps(),
      continuityOffer: preset.continuity(),
    });
    setEditingTarget(null);
    setPresetsOpen(false);
  };

  const applyCustomTemplate = (tpl: DiagramTemplate) => {
    const ts = Date.now();
    const clonedSteps: ValueLadderStep[] = (tpl.valueLadderSteps ?? []).map((s, idx) => ({
      ...s,
      id: `vl-${ts}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    }));
    onUpdateNode(node.id, {
      title: tpl.title || tpl.name,
      subtitle: tpl.subtitle || '',
      valueLadderSteps: clonedSteps,
      continuityOffer: tpl.continuityOffer
        ? { ...tpl.continuityOffer }
        : {
            enabled: false,
            title: 'Produto Contínuo',
            price: '',
            description: '',
            color: '#10b981',
          },
      xAxisLabel: tpl.xAxisLabel || node.xAxisLabel || 'Preço',
      yAxisLabel: tpl.yAxisLabel || node.yAxisLabel || 'Valor',
    });
    setEditingTarget(null);
    setPresetsOpen(false);
  };

  const handleSaveCurrentAsTemplate = () => {
    if (!onSaveTemplate) return;
    const cleanName = templateName.trim() || node.title.trim() || 'Minha Escada';
    onSaveTemplate({
      id: `dtpl-vl-${Date.now()}`,
      kind: 'value_ladder',
      name: cleanName.slice(0, 80),
      title: node.title || cleanName,
      subtitle: node.subtitle ?? '',
      valueLadderSteps: steps.map((s) => ({ ...s })),
      continuityOffer: { ...continuity },
      xAxisLabel,
      yAxisLabel,
    });
    setTemplateName('');
    setSavingTemplate(false);
  };

  // SVG Russell Brunson Value Ladder Geometry (supports dynamic vertical height)
  const svgW = 560;
  const widthScale = Math.max(0.65, (node.width || 560) / svgW);
  const svgH =
    node.height && node.height > 200
      ? Math.max(220, Math.min(620, Math.round((node.height - 102) / widthScale)))
      : 310;
  const axisLeft = 42;
  const axisRight = svgW - 18;
  const axisTop = 22;
  const axisBottom = svgH - 34;
  const plotW = axisRight - axisLeft;
  const plotH = axisBottom - axisTop;
  const n = Math.max(1, steps.length);

  // Each step sits at an ascending X & Y coordinate like Russell Brunson's staircase
  const stepPadX = 10;
  const stepGapX = n > 5 ? 6 : 10;
  const stepBoxW = Math.min(138, (plotW - stepPadX * 2 - (n - 1) * stepGapX) / n);
  const stepBoxH = 66;
  const totalStepsW = n * stepBoxW + (n - 1) * stepGapX;
  const startX = axisLeft + (plotW - totalStepsW) / 2;

  const usableRiseH = plotH - stepBoxH - 22;
  const stepCoords = steps.map((st, idx) => {
    const t = n === 1 ? 0.5 : idx / (n - 1);
    const x = startX + idx * (stepBoxW + stepGapX);
    const y = axisBottom - 12 - stepBoxH - t * usableRiseH;
    return { step: st, x, y, w: stepBoxW, h: stepBoxH };
  });

  // Build crisp staircase polyline connecting step risers & treads
  const stairPathPoints: string[] = [];
  if (stepCoords.length > 0) {
    stepCoords.forEach((sc, idx) => {
      const botY = sc.y + sc.h;
      if (idx === 0) {
        stairPathPoints.push(`M ${axisLeft + 6} ${botY}`);
      } else {
        const prev = stepCoords[idx - 1];
        const riserX = (prev.x + prev.w + sc.x) / 2;
        stairPathPoints.push(`L ${riserX} ${prev.y + prev.h}`);
        stairPathPoints.push(`L ${riserX} ${botY}`);
      }
      stairPathPoints.push(`L ${sc.x + sc.w} ${botY}`);
    });
  }

  return (
    <div className="overflow-hidden rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <input
            type="text"
            value={node.title}
            placeholder="Título da escada de valor..."
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
            className="min-w-0 flex-1 bg-transparent font-display text-xs font-semibold text-white placeholder:text-zinc-500 outline-none focus:text-amber-200"
          />
        </div>

        <div
          className="relative flex shrink-0 items-center gap-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => updateContinuity({ enabled: !continuity.enabled })}
            title={
              continuity.enabled
                ? 'Ocultar faixa de produto contínuo'
                : 'Mostrar produto contínuo / recorrência'
            }
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              continuity.enabled
                ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'text-zinc-500 hover:bg-white/[0.07] hover:text-zinc-200'
            }`}
          >
            <Repeat className="h-3 w-3" />
            Contínuo
          </button>
          <button
            type="button"
            onClick={() => setPresetsOpen((v) => !v)}
            title="Modelos de escada de valor"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Sparkles className="h-3 w-3" />
            Modelos
          </button>
          <button
            type="button"
            onClick={addStep}
            title="Adicionar novo degrau de produto"
            className="inline-flex items-center gap-1 rounded-md bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <Plus className="h-3 w-3" />
            Degrau
          </button>

          {presetsOpen && (
            <div className="absolute top-full right-0 z-40 mt-1.5 w-64 rounded-xl border border-white/12 bg-[#141414] p-2 shadow-2xl">
              {/* Save current ladder as reusable custom template */}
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
                        placeholder="Nome do modelo (ex: Escada Infoproduto)"
                        className="w-full rounded-md border border-white/12 bg-[#1f1f1f] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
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
                          className="rounded-md bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/30"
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
                      className="flex w-full items-center gap-2 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-left text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/15 hover:text-amber-200"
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
              {VALUE_LADDER_PRESETS.map((p) => (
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

      {/* Subtitle */}
      <div className="px-4 pt-2" onPointerDown={(e) => e.stopPropagation()}>
        <input
          type="text"
          value={node.subtitle ?? ''}
          placeholder="Subtítulo ou estratégia de ascensão (opcional)..."
          onChange={(e) => onUpdateNode(node.id, { subtitle: e.target.value })}
          className="w-full bg-transparent text-[11px] text-zinc-400 placeholder:text-zinc-600 outline-none focus:text-zinc-200"
        />
      </div>

      {/* Visual Russell Brunson Staircase Diagram */}
      <div className="px-3 pt-1.5 pb-3">
        {steps.length === 0 && !continuity.enabled ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/10 px-4 py-10 text-center">
            <p className="text-xs font-medium text-zinc-400">
              Escada de valor vazia — pronta para montar
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Adicione seus degraus (Isca, Front-End, Core, Back-End) ou aplique um modelo.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={addStep}
                className="inline-flex items-center gap-1 rounded-md bg-white/[0.1] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.18]"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar primeiro degrau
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
          aria-label={node.title || 'Escada de Valor'}
        >
          <defs>
            <marker
              id={`vl-axis-arrow-${node.id}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#71717a" />
            </marker>
            <marker
              id={`vl-cont-arrow-${node.id}`}
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={continuity.color || '#10b981'} />
            </marker>
          </defs>

          {/* Subtle architectural background grid */}
          {[0.25, 0.5, 0.75].map((f) => (
            <line
              key={f}
              x1={axisLeft}
              y1={axisTop + plotH * f}
              x2={axisRight}
              y2={axisTop + plotH * f}
              stroke="rgba(255,255,255,0.045)"
              strokeDasharray="3 4"
            />
          ))}

          {/* Y Axis (Valor ↑) */}
          <line
            x1={axisLeft}
            y1={axisBottom}
            x2={axisLeft}
            y2={axisTop}
            stroke="#52525b"
            strokeWidth={1.6}
            markerEnd={`url(#vl-axis-arrow-${node.id})`}
          />
          <text
            x={16}
            y={axisTop + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${axisTop + plotH / 2})`}
            fill="#a1a1aa"
            className="font-display text-[11px] font-semibold tracking-wide select-none"
          >
            {yAxisLabel}
          </text>

          {/* X Axis (Preço →) */}
          <line
            x1={axisLeft}
            y1={axisBottom}
            x2={axisRight}
            y2={axisBottom}
            stroke="#52525b"
            strokeWidth={1.6}
            markerEnd={`url(#vl-axis-arrow-${node.id})`}
          />
          <text
            x={axisLeft + plotW / 2}
            y={svgH - 10}
            textAnchor="middle"
            fill="#a1a1aa"
            className="font-display text-[11px] font-semibold tracking-wide select-none"
          >
            {xAxisLabel}
          </text>

          {/* Ascending Staircase Support Line */}
          {stairPathPoints.length > 0 && (
            <path
              d={stairPathPoints.join(' ')}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          )}

          {/* Classic Russell Brunson Continuity Trajectory (diagonal dashed arrow across staircase) */}
          {continuity.enabled && (
            <g
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setEditingTarget((cur) => (cur === 'continuity' ? null : 'continuity'));
              }}
              className="cursor-pointer"
            >
              <line
                x1={axisLeft + 24}
                y1={axisBottom - 8}
                x2={axisRight - 14}
                y2={axisTop + 76}
                stroke={continuity.color || '#10b981'}
                strokeOpacity={0.55}
                strokeWidth={2}
                strokeDasharray="6 5"
                markerEnd={`url(#vl-cont-arrow-${node.id})`}
              />
              {/* Continuity Interactive Ribbon sitting cleanly in bottom-right open triangle */}
              <g transform={`translate(${axisRight - 226}, ${axisBottom - 44})`}>
                <rect
                  x={0}
                  y={0}
                  width={216}
                  height={34}
                  rx={8}
                  fill="#0E1714"
                  stroke={
                    editingTarget === 'continuity'
                      ? '#ffffff'
                      : continuity.color || '#10b981'
                  }
                  strokeWidth={editingTarget === 'continuity' ? 1.8 : 1.2}
                />
                <text
                  x={10}
                  y={14}
                  fill={continuity.color || '#34d399'}
                  className="font-display text-[10px] font-semibold select-none"
                >
                  {(continuity.title || 'Produto Contínuo').slice(0, 28)}
                </text>
                <text
                  x={10}
                  y={26}
                  fill="#d4d4d8"
                  className="font-mono text-[9.5px] select-none"
                >
                  {[continuity.price, continuity.description]
                    .filter(Boolean)
                    .join(' · ')
                    .slice(0, 32) || 'Clique para editar recorrência'}
                </text>
              </g>
            </g>
          )}

          {/* Ascending Step Cards */}
          {stepCoords.map(({ step, x, y, w, h }, idx) => {
            const isStepActive = editingTarget === step.id;
            const maxChars = Math.max(10, Math.floor((w - 14) / 6.2));
            const truncTier =
              step.tier.length > maxChars + 2
                ? `${step.tier.slice(0, maxChars + 1)}…`
                : step.tier;
            const truncName =
              step.name.length > maxChars
                ? `${step.name.slice(0, maxChars - 1)}…`
                : step.name || `Degrau ${idx + 1}`;
            const truncPrice =
              (step.price ?? '').length > maxChars + 2
                ? `${step.price!.slice(0, maxChars + 1)}…`
                : step.price ?? '';

            return (
              <g
                key={step.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingTarget((cur) => (cur === step.id ? null : step.id));
                }}
                className="cursor-pointer transition-opacity hover:opacity-95"
              >
                {/* Step Card Surface */}
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={8}
                  fill="#1a1a1a"
                  stroke={isStepActive ? '#ffffff' : step.color}
                  strokeWidth={isStepActive ? 2 : 1.35}
                />
                {/* Top Colored Header Strip */}
                <path
                  d={`M ${x + 8} ${y} H ${x + w - 8} Q ${x + w} ${y} ${x + w} ${y + 8} V ${y + 20} H ${x} V ${y + 8} Q ${x} ${y} ${x + 8} ${y} Z`}
                  fill={step.color}
                  fillOpacity={0.22}
                />
                {/* Tier label */}
                <text
                  x={x + 8}
                  y={y + 13.5}
                  fill={step.color}
                  className="font-display text-[9.5px] font-semibold select-none"
                >
                  {truncTier || `Nível ${idx + 1}`}
                </text>
                {/* Step number */}
                <text
                  x={x + w - 7}
                  y={y + 13.5}
                  textAnchor="end"
                  fill="rgba(255,255,255,0.45)"
                  className="font-mono text-[9px] select-none"
                >
                  {idx + 1}
                </text>
                {/* Product Name */}
                <text
                  x={x + 8}
                  y={y + 36}
                  fill="#ffffff"
                  className="font-display text-[11.5px] font-semibold select-none"
                >
                  {truncName}
                </text>
                {/* Price / Value */}
                <text
                  x={x + 8}
                  y={y + 53}
                  fill={truncPrice ? '#e4e4e7' : '#71717a'}
                  className="font-mono text-[10.5px] font-medium select-none"
                >
                  {truncPrice || 'Definir preço'}
                </text>
              </g>
            );
          })}
        </svg>
        )}

        {/* Inline Editor for Selected Step */}
        {activeStep && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-2 rounded-lg border border-white/[0.1] bg-[#0e0e0e] p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-zinc-200">
                Editar degrau {steps.findIndex((s) => s.id === activeStep.id) + 1}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Mover para a esquerda (menor preço/valor)"
                  onClick={() => moveStep(activeStep.id, -1)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Mover para a direita (maior preço/valor)"
                  onClick={() => moveStep(activeStep.id, 1)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-white/[0.08] hover:text-white"
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="Remover degrau"
                  onClick={() => removeStep(activeStep.id)}
                  className="flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <SelectOrCustom
                compact
                value={activeStep.tier}
                options={MARKETING_OPTIONS.valueLadderTiers}
                placeholder="Tipo do degrau"
                customPlaceholder="Ex: Isca, Front-End..."
                onChange={(val) => updateStep(activeStep.id, { tier: val })}
              />
              <CurrencyInput
                compact
                allowFree
                showPeriodSelector
                periodOptions={['', '/mês', '/ano']}
                value={activeStep.price ?? ''}
                placeholder="0"
                onChange={(val) => updateStep(activeStep.id, { price: val })}
              />
              <input
                type="text"
                value={activeStep.name}
                placeholder="Nome do produto ou oferta"
                onChange={(e) => updateStep(activeStep.id, { name: e.target.value })}
                className="col-span-2 rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
              <input
                type="text"
                value={activeStep.description ?? ''}
                placeholder="Descrição / entrega / objetivo do degrau"
                onChange={(e) => updateStep(activeStep.id, { description: e.target.value })}
                className="col-span-2 rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {STEP_COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => updateStep(activeStep.id, { color: c.hex })}
                    style={{ backgroundColor: c.hex }}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      activeStep.color === c.hex
                        ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0e0e0e]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                Concluir
              </button>
            </div>
          </div>
        )}

        {/* Inline Editor for Continuity Offer */}
        {editingTarget === 'continuity' && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-2 rounded-lg border border-white/[0.1] bg-[#0e0e0e] p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-emerald-300">
                Editar Produto Contínuo (Recorrência)
              </span>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                Concluir
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={continuity.title}
                placeholder="Nome (ex: Clube / Assinatura / Recorrência)"
                onChange={(e) => updateContinuity({ title: e.target.value })}
                className="rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
              <CurrencyInput
                compact
                allowFree
                defaultSuffix="/mês"
                showPeriodSelector
                periodOptions={['/mês', '/ano', '']}
                value={continuity.price ?? ''}
                placeholder="97"
                onChange={(val) => updateContinuity({ price: val })}
              />
              <input
                type="text"
                value={continuity.description ?? ''}
                placeholder="Descrição da recorrência"
                onChange={(e) => updateContinuity({ description: e.target.value })}
                className="col-span-2 rounded-md border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              {STEP_COLOR_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => updateContinuity({ color: c.hex })}
                  style={{ backgroundColor: c.hex }}
                  className={`h-4 w-4 rounded-full transition-transform ${
                    (continuity.color || '#10b981') === c.hex
                      ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0e0e0e]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {!editingTarget && selected && (
          <div className="mt-1 text-center text-[10px] text-zinc-500">
            Clique em qualquer degrau ou na barra Contínuo para editar produtos, preços e cores
          </div>
        )}
      </div>
    </div>
  );
};
