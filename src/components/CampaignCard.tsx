import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  X,
} from 'lucide-react';
import { CanvasNode, CardTone, NodeStatus, NodeType } from '../types';
import { AdPlatformIcon } from './AdPlatformIcon';
import { DestinationBand } from './ConversionFlow';

interface CampaignCardProps {
  node: CanvasNode;
  selected: boolean;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onQuickSpawnNext: (parentNode: CanvasNode, nextType: NodeType) => void;
}

const STATUS_ORDER: NodeStatus[] = ['pending', 'in_progress', 'done', 'blocked'];

const STATUS_META: Record<
  NodeStatus,
  {
    label: string;
    textClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pending: { label: 'Pendente', textClass: 'text-zinc-400', Icon: Circle },
  in_progress: { label: 'Ativa', textClass: 'text-sky-400', Icon: Clock },
  done: { label: 'Validada', textClass: 'text-emerald-400', Icon: CheckCircle2 },
  blocked: { label: 'Pausada', textClass: 'text-rose-400', Icon: AlertTriangle },
};

interface CampaignTheme {
  topBarGradient: string;
  ambientGlow: string;
  emblemBorder: string;
  emblemBg: string;
  accentText: string;
  actionText: string;
  kickerText: string;
}

const TONE_THEMES: Record<CardTone, CampaignTheme> = {
  blue: {
    topBarGradient: 'linear-gradient(90deg, #3b82f6 0%, #60a5fa 55%, rgba(59,130,246,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(59,130,246,0.16) 0%, rgba(59,130,246,0) 68%)',
    emblemBorder: 'border-blue-400/25',
    emblemBg: 'bg-blue-500/12',
    accentText: 'text-blue-300',
    actionText: 'text-blue-400 hover:text-blue-300',
    kickerText: 'text-blue-300/90',
  },
  emerald: {
    topBarGradient: 'linear-gradient(90deg, #10b981 0%, #34d399 55%, rgba(16,185,129,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(16,185,129,0.16) 0%, rgba(16,185,129,0) 68%)',
    emblemBorder: 'border-emerald-400/25',
    emblemBg: 'bg-emerald-500/12',
    accentText: 'text-emerald-300',
    actionText: 'text-emerald-400 hover:text-emerald-300',
    kickerText: 'text-emerald-300/90',
  },
  violet: {
    topBarGradient: 'linear-gradient(90deg, #8b5cf6 0%, #a78bfa 55%, rgba(139,92,246,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(139,92,246,0.16) 0%, rgba(139,92,246,0) 68%)',
    emblemBorder: 'border-violet-400/25',
    emblemBg: 'bg-violet-500/12',
    accentText: 'text-violet-300',
    actionText: 'text-violet-400 hover:text-violet-300',
    kickerText: 'text-violet-300/90',
  },
  amber: {
    topBarGradient: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 55%, rgba(245,158,11,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0) 68%)',
    emblemBorder: 'border-amber-400/25',
    emblemBg: 'bg-amber-500/12',
    accentText: 'text-amber-300',
    actionText: 'text-amber-400 hover:text-amber-300',
    kickerText: 'text-amber-300/90',
  },
  cyan: {
    topBarGradient: 'linear-gradient(90deg, #06b6d4 0%, #22d3ee 55%, rgba(6,182,212,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(6,182,212,0.16) 0%, rgba(6,182,212,0) 68%)',
    emblemBorder: 'border-cyan-400/25',
    emblemBg: 'bg-cyan-500/12',
    accentText: 'text-cyan-300',
    actionText: 'text-cyan-400 hover:text-cyan-300',
    kickerText: 'text-cyan-300/90',
  },
  teal: {
    topBarGradient: 'linear-gradient(90deg, #14b8a6 0%, #2dd4bf 55%, rgba(20,184,166,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(20,184,166,0.15) 0%, rgba(20,184,166,0) 68%)',
    emblemBorder: 'border-teal-400/25',
    emblemBg: 'bg-teal-500/12',
    accentText: 'text-teal-300',
    actionText: 'text-teal-400 hover:text-teal-300',
    kickerText: 'text-teal-300/90',
  },
  orange: {
    topBarGradient: 'linear-gradient(90deg, #f97316 0%, #fb923c 55%, rgba(249,115,22,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(249,115,22,0.16) 0%, rgba(249,115,22,0) 68%)',
    emblemBorder: 'border-orange-400/25',
    emblemBg: 'bg-orange-500/12',
    accentText: 'text-orange-300',
    actionText: 'text-orange-400 hover:text-orange-300',
    kickerText: 'text-orange-300/90',
  },
  rose: {
    topBarGradient: 'linear-gradient(90deg, #f43f5e 0%, #fb7185 55%, rgba(244,63,94,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(244,63,94,0.16) 0%, rgba(244,63,94,0) 68%)',
    emblemBorder: 'border-rose-400/25',
    emblemBg: 'bg-rose-500/12',
    accentText: 'text-rose-300',
    actionText: 'text-rose-400 hover:text-rose-300',
    kickerText: 'text-rose-300/90',
  },
  slate: {
    topBarGradient: 'linear-gradient(90deg, #a1a1aa 0%, #d4d4d8 45%, rgba(161,161,170,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 68%)',
    emblemBorder: 'border-white/[0.14]',
    emblemBg: 'bg-white/[0.06]',
    accentText: 'text-zinc-200',
    actionText: 'text-zinc-300 hover:text-white',
    kickerText: 'text-zinc-300',
  },
};

function resolveCampaignTheme(platform?: string, accentColor?: CardTone): CampaignTheme {
  // Respect explicit non-default color overrides from the user
  if (accentColor && accentColor !== 'blue') {
    return TONE_THEMES[accentColor];
  }

  const p = (platform ?? '').trim().toLowerCase();
  if (!p) return TONE_THEMES.blue;

  const hasMeta =
    p.includes('meta') || p.includes('facebook') || p.includes('instagram') || /\bfb\b|\big\b/.test(p);
  const hasGoogle = p.includes('google') || p.includes('gads') || p.includes('adwords');

  if (hasMeta && hasGoogle) {
    return {
      topBarGradient: 'linear-gradient(90deg, #0082FB 0%, #4285F4 42%, #FBBC04 74%, #34A853 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(0,130,251,0.17) 0%, rgba(251,188,4,0.06) 45%, rgba(0,0,0,0) 72%)',
      emblemBorder: 'border-sky-400/25',
      emblemBg: 'bg-white/[0.06]',
      accentText: 'text-sky-300',
      actionText: 'text-sky-400 hover:text-sky-300',
      kickerText: 'text-sky-300',
    };
  }
  if (hasMeta) {
    return {
      topBarGradient: 'linear-gradient(90deg, #0082FB 0%, #38bdf8 55%, rgba(0,130,251,0.12) 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(0,130,251,0.19) 0%, rgba(0,130,251,0) 68%)',
      emblemBorder: 'border-[#0082FB]/35',
      emblemBg: 'bg-[#0082FB]/14',
      accentText: 'text-sky-300',
      actionText: 'text-sky-400 hover:text-sky-300',
      kickerText: 'text-sky-300',
    };
  }
  if (hasGoogle) {
    return {
      topBarGradient: 'linear-gradient(90deg, #FBBC04 0%, #4285F4 52%, #34A853 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(251,188,4,0.14) 0%, rgba(66,133,244,0.09) 45%, rgba(0,0,0,0) 72%)',
      emblemBorder: 'border-amber-400/25',
      emblemBg: 'bg-white/[0.06]',
      accentText: 'text-amber-300',
      actionText: 'text-blue-400 hover:text-blue-300',
      kickerText: 'text-zinc-200',
    };
  }
  if (p.includes('tiktok') || p.includes('tik tok')) {
    return {
      topBarGradient: 'linear-gradient(90deg, #25F4EE 0%, #FE2C55 68%, rgba(254,44,85,0.15) 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(37,244,238,0.14) 0%, rgba(254,44,85,0.08) 45%, rgba(0,0,0,0) 72%)',
      emblemBorder: 'border-white/[0.16]',
      emblemBg: 'bg-zinc-950/90',
      accentText: 'text-cyan-300',
      actionText: 'text-rose-400 hover:text-rose-300',
      kickerText: 'text-zinc-200',
    };
  }
  if (p.includes('youtube') || /\byt\b/.test(p)) {
    return {
      topBarGradient: 'linear-gradient(90deg, #FF0000 0%, #fb7185 55%, rgba(255,0,0,0.12) 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(255,0,0,0.16) 0%, rgba(255,0,0,0) 68%)',
      emblemBorder: 'border-red-500/30',
      emblemBg: 'bg-red-500/12',
      accentText: 'text-red-300',
      actionText: 'text-red-400 hover:text-red-300',
      kickerText: 'text-red-300',
    };
  }
  if (p.includes('linkedin')) {
    return {
      topBarGradient: 'linear-gradient(90deg, #0A66C2 0%, #38bdf8 55%, rgba(10,102,194,0.12) 100%)',
      ambientGlow:
        'radial-gradient(115% 85% at 0% 0%, rgba(10,102,194,0.19) 0%, rgba(10,102,194,0) 68%)',
      emblemBorder: 'border-[#0A66C2]/40',
      emblemBg: 'bg-[#0A66C2]/15',
      accentText: 'text-sky-300',
      actionText: 'text-sky-400 hover:text-sky-300',
      kickerText: 'text-sky-300',
    };
  }
  if (p.includes('pinterest')) {
    return TONE_THEMES.rose;
  }
  if (p.includes('twitter') || p === 'x' || p.startsWith('x ') || p.includes('x ads')) {
    return TONE_THEMES.slate;
  }

  return TONE_THEMES.blue;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({
  node,
  selected,
  onUpdateNode,
  onQuickSpawnNext,
}) => {
  const theme = resolveCampaignTheme(node.platform, node.accentColor);
  const statusKey: NodeStatus = node.status ?? 'in_progress';
  const statusInfo = node.status ? STATUS_META[node.status] : null;

  const cleanDescription =
    node.description &&
    node.description.trim() !==
      'Clique no botão "+ Próximo" à direita do card ou use a paleta para montar o funil.'
      ? node.description.trim()
      : '';

  const hasObjective = Boolean(node.objective?.trim());
  const hasBidStrategy = Boolean(node.bidStrategy?.trim());
  const hasBudget = Boolean(node.budget?.trim());
  const hasPrimaryMetric = Boolean(
    node.metricPrimaryValue?.trim() || node.metricPrimaryLabel?.trim()
  );
  const hasSecondaryMetric = Boolean(
    node.metricSecondaryValue?.trim() || node.metricSecondaryLabel?.trim()
  );
  const hasAnyMetrics = hasPrimaryMetric || hasSecondaryMetric;
  const isSparse = !hasBudget && !hasObjective && !hasBidStrategy && !cleanDescription && !hasAnyMetrics;

  const cycleStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    const curIdx = node.status ? STATUS_ORDER.indexOf(node.status) : -1;
    const nextStatus = STATUS_ORDER[(curIdx + 1) % STATUS_ORDER.length];
    onUpdateNode(node.id, { status: nextStatus });
  };

  const StatusIcon = statusInfo ? statusInfo.Icon : STATUS_META[statusKey].Icon;

  return (
    <div
      className="relative overflow-hidden rounded-xl bg-[#141414]"
      style={{ backgroundImage: theme.ambientGlow }}
    >
      {/* Razor-thin signature top accent line */}
      <div
        className="h-[2.5px] w-full"
        style={{ background: theme.topBarGradient }}
      />

      {/* Header Zone: Sculpted Platform Emblem + Editorial Title */}
      <div className="px-4 pt-3.5 pb-3">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${theme.emblemBorder} ${theme.emblemBg}`}
          >
            <AdPlatformIcon
              platform={node.platform}
              fallbackClassName={theme.accentText}
              sizeClassName="h-[18px] w-[18px]"
            />
          </div>

          <div className="min-w-0 flex-1">
            {/* Clean unboxed metadata kicker */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`truncate font-medium ${theme.kickerText}`}>
                {node.platform?.trim() || 'Campanha'}
              </span>
              {statusInfo && (
                <button
                  type="button"
                  title="Clique para alternar o status da campanha"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={cycleStatus}
                  className={`inline-flex shrink-0 items-center gap-1 font-medium transition-opacity hover:opacity-80 ${statusInfo.textClass}`}
                >
                  <StatusIcon className="h-3 w-3" />
                  <span>{node.status === 'blocked' && /erro no pagamento/i.test(cleanDescription)
                    ? 'Erro no pagamento'
                    : statusInfo.label}</span>
                </button>
              )}
            </div>

            {/* Primary Campaign Title */}
            <h4 className="mt-0.5 font-display text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-white">
              {node.title}
            </h4>
          </div>
        </div>
      </div>

      {/* Budget Focal Band (hairline-separated, tabular numerals) */}
      {hasBudget && (
        <div className="flex items-baseline justify-between gap-3 border-t border-white/[0.07] bg-white/[0.02] px-4 py-2.5">
          <span className="text-[11px] font-medium text-zinc-400">Verba</span>
          <span
            className={`truncate font-mono text-[14px] font-semibold tracking-tight tabular-nums ${theme.accentText}`}
          >
            {node.budget}
          </span>
        </div>
      )}

      {/* Strategy Specification Grid (Objective & Bid Strategy) */}
      {(hasObjective || hasBidStrategy) && (
        <div
          className={`grid border-t border-white/[0.07] ${
            hasObjective && hasBidStrategy
              ? 'grid-cols-2 divide-x divide-white/[0.07]'
              : 'grid-cols-1'
          }`}
        >
          {hasObjective && (
            <div className="min-w-0 px-4 py-2.5">
              <div className="text-[10.5px] font-medium text-zinc-500">Objetivo</div>
              <div className="mt-0.5 truncate text-xs font-medium text-zinc-200">
                {node.objective}
              </div>
            </div>
          )}
          {hasBidStrategy && (
            <div className="min-w-0 px-4 py-2.5">
              <div className="text-[10.5px] font-medium text-zinc-500">Otimização</div>
              <div className="mt-0.5 truncate text-xs font-medium text-zinc-200">
                {node.bidStrategy}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional Strategic Description */}
      {cleanDescription && (
        <div className="border-t border-white/[0.07] px-4 py-2.5">
          <p className="text-xs leading-relaxed text-zinc-400">{cleanDescription}</p>
        </div>
      )}

      {/* Subtle empty hint for freshly dropped campaign blocks */}
      {isSparse && (
        <div className="border-t border-white/[0.06] px-4 py-2 text-[11px] text-zinc-500">
          Duplo clique para definir canal, verba e objetivo
        </div>
      )}

      {/* Clean Hairline KPI Row */}
      {hasAnyMetrics && (
        <div
          className={`grid border-t border-white/[0.07] bg-black/20 ${
            hasPrimaryMetric && hasSecondaryMetric
              ? 'grid-cols-2 divide-x divide-white/[0.07]'
              : 'grid-cols-1'
          }`}
        >
          {hasPrimaryMetric && (
            <div className="group/metric relative min-w-0 px-4 py-2.5">
              <button
                type="button"
                title="Remover indicador"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateNode(node.id, {
                    metricPrimaryLabel: '',
                    metricPrimaryValue: '',
                  });
                }}
                className={`absolute top-1.5 right-1.5 rounded p-0.5 text-zinc-500 transition-opacity hover:bg-rose-500/15 hover:text-rose-400 ${
                  selected ? 'opacity-80' : 'opacity-0 group-hover/metric:opacity-100'
                }`}
              >
                <X className="h-3 w-3" />
              </button>
              <div className="truncate pr-3 text-[10.5px] text-zinc-500">
                {node.metricPrimaryLabel || 'Métrica'}
              </div>
              <div className="mt-0.5 truncate font-mono text-[13.5px] font-semibold tabular-nums text-white">
                {node.metricPrimaryValue || '—'}
              </div>
            </div>
          )}

          {hasSecondaryMetric && (
            <div className="group/metric relative min-w-0 px-4 py-2.5">
              <button
                type="button"
                title="Remover indicador"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateNode(node.id, {
                    metricSecondaryLabel: '',
                    metricSecondaryValue: '',
                  });
                }}
                className={`absolute top-1.5 right-1.5 rounded p-0.5 text-zinc-500 transition-opacity hover:bg-rose-500/15 hover:text-rose-400 ${
                  selected ? 'opacity-80' : 'opacity-0 group-hover/metric:opacity-100'
                }`}
              >
                <X className="h-3 w-3" />
              </button>
              <div className="truncate pr-3 text-[10.5px] text-zinc-500">
                {node.metricSecondaryLabel || 'Métrica'}
              </div>
              <div className="mt-0.5 truncate font-mono text-[13.5px] font-semibold tabular-nums text-zinc-100">
                {node.metricSecondaryValue || '—'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Para onde o clique leva */}
      <DestinationBand destination={node.conversionDestination} variant="flush" />

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] bg-white/[0.015] px-4 py-2">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={cycleStatus}
          title="Definir ou alternar status da campanha"
          className="text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-200"
        >
          {statusInfo ? 'Alterar status' : '+ Status'}
        </button>

        <div className="flex items-center gap-2.5">
          {node.conversionDestination === 'lead_form' && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onQuickSpawnNext(node, 'lead_form');
              }}
              title="Adicionar o formulário nativo que esta campanha usa"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 transition-colors hover:text-indigo-200"
            >
              <span>+ Formulário</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
          {node.conversionDestination !== 'lead_form' && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onQuickSpawnNext(node, 'instagram');
            }}
            title="Conectar direto ao perfil do Instagram (Visitas no Perfil)"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-pink-400 transition-colors hover:text-pink-300"
          >
            <span>+ Instagram</span>
            <ArrowRight className="h-3 w-3" />
          </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onQuickSpawnNext(node, 'adset');
            }}
            className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors ${theme.actionText}`}
          >
            <span>+ Conjunto</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
