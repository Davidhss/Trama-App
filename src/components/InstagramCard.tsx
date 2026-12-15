import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  MessageCircle,
  X,
} from 'lucide-react';
import { CanvasNode, CardTone, NodeStatus, NodeType } from '../types';

interface InstagramCardProps {
  node: CanvasNode;
  selected: boolean;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onToggleChecklist: (nodeId: string, itemId: string) => void;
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
  in_progress: { label: 'Ativo', textClass: 'text-pink-400', Icon: Clock },
  done: { label: 'Validado', textClass: 'text-emerald-400', Icon: CheckCircle2 },
  blocked: { label: 'Pausado', textClass: 'text-rose-400', Icon: AlertTriangle },
};

const InstagramGlyph: React.FC<{ className?: string }> = ({ className = 'h-[18px] w-[18px]' }) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-label="Instagram"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="3" y1="21" x2="21" y2="3" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEDA75" />
          <stop offset="28%" stopColor="#FA7E1E" />
          <stop offset="56%" stopColor="#D62976" />
          <stop offset="82%" stopColor="#962FBF" />
          <stop offset="100%" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5.2"
        stroke={`url(#${gradId})`}
        strokeWidth="2.1"
      />
      <circle cx="12" cy="12" r="4.1" stroke={`url(#${gradId})`} strokeWidth="2.1" />
      <circle cx="17.3" cy="6.7" r="1.25" fill={`url(#${gradId})`} />
    </svg>
  );
};

interface InstagramTheme {
  topBarGradient: string;
  ambientGlow: string;
  emblemBorder: string;
  emblemBg: string;
  kickerText: string;
  accentText: string;
  boxBorder: string;
  boxBg: string;
  checkDone: string;
}

const DEFAULT_IG_THEME: InstagramTheme = {
  topBarGradient:
    'linear-gradient(90deg, #FEDA75 0%, #FA7E1E 26%, #D62976 58%, #962FBF 100%)',
  ambientGlow:
    'radial-gradient(120% 85% at 0% 0%, rgba(214,41,118,0.17) 0%, rgba(150,47,191,0.07) 42%, rgba(0,0,0,0) 72%)',
  emblemBorder: 'border-pink-400/30',
  emblemBg: 'bg-pink-500/12',
  kickerText: 'text-pink-300',
  accentText: 'text-pink-300',
  boxBorder: 'border-pink-500/20',
  boxBg: 'bg-pink-950/25',
  checkDone: 'border-pink-500 bg-pink-500 text-white',
};

const TONE_OVERRIDES: Partial<Record<CardTone, InstagramTheme>> = {
  blue: {
    topBarGradient: 'linear-gradient(90deg, #3b82f6 0%, #60a5fa 60%, rgba(59,130,246,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(59,130,246,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-blue-400/30',
    emblemBg: 'bg-blue-500/12',
    kickerText: 'text-blue-300',
    accentText: 'text-blue-300',
    boxBorder: 'border-blue-500/20',
    boxBg: 'bg-blue-950/25',
    checkDone: 'border-blue-500 bg-blue-500 text-white',
  },
  violet: {
    topBarGradient: 'linear-gradient(90deg, #8b5cf6 0%, #c084fc 60%, rgba(139,92,246,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(139,92,246,0.16) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-violet-400/30',
    emblemBg: 'bg-violet-500/12',
    kickerText: 'text-violet-300',
    accentText: 'text-violet-300',
    boxBorder: 'border-violet-500/20',
    boxBg: 'bg-violet-950/25',
    checkDone: 'border-violet-500 bg-violet-500 text-white',
  },
  emerald: {
    topBarGradient: 'linear-gradient(90deg, #10b981 0%, #34d399 60%, rgba(16,185,129,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(16,185,129,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-emerald-400/30',
    emblemBg: 'bg-emerald-500/12',
    kickerText: 'text-emerald-300',
    accentText: 'text-emerald-300',
    boxBorder: 'border-emerald-500/20',
    boxBg: 'bg-emerald-950/25',
    checkDone: 'border-emerald-500 bg-emerald-500 text-zinc-950',
  },
  amber: {
    topBarGradient: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 60%, rgba(245,158,11,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(245,158,11,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-amber-400/30',
    emblemBg: 'bg-amber-500/12',
    kickerText: 'text-amber-300',
    accentText: 'text-amber-300',
    boxBorder: 'border-amber-500/20',
    boxBg: 'bg-amber-950/25',
    checkDone: 'border-amber-500 bg-amber-500 text-zinc-950',
  },
  cyan: {
    topBarGradient: 'linear-gradient(90deg, #06b6d4 0%, #22d3ee 60%, rgba(6,182,212,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(6,182,212,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-cyan-400/30',
    emblemBg: 'bg-cyan-500/12',
    kickerText: 'text-cyan-300',
    accentText: 'text-cyan-300',
    boxBorder: 'border-cyan-500/20',
    boxBg: 'bg-cyan-950/25',
    checkDone: 'border-cyan-500 bg-cyan-500 text-zinc-950',
  },
  teal: {
    topBarGradient: 'linear-gradient(90deg, #14b8a6 0%, #2dd4bf 60%, rgba(20,184,166,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(20,184,166,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-teal-400/30',
    emblemBg: 'bg-teal-500/12',
    kickerText: 'text-teal-300',
    accentText: 'text-teal-300',
    boxBorder: 'border-teal-500/20',
    boxBg: 'bg-teal-950/25',
    checkDone: 'border-teal-500 bg-teal-500 text-zinc-950',
  },
  orange: {
    topBarGradient: 'linear-gradient(90deg, #f97316 0%, #fb923c 60%, rgba(249,115,22,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(249,115,22,0.15) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-orange-400/30',
    emblemBg: 'bg-orange-500/12',
    kickerText: 'text-orange-300',
    accentText: 'text-orange-300',
    boxBorder: 'border-orange-500/20',
    boxBg: 'bg-orange-950/25',
    checkDone: 'border-orange-500 bg-orange-500 text-zinc-950',
  },
  slate: {
    topBarGradient: 'linear-gradient(90deg, #a1a1aa 0%, #d4d4d8 50%, rgba(161,161,170,0.12) 100%)',
    ambientGlow: 'radial-gradient(120% 85% at 0% 0%, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0) 70%)',
    emblemBorder: 'border-white/[0.14]',
    emblemBg: 'bg-white/[0.06]',
    kickerText: 'text-zinc-300',
    accentText: 'text-zinc-200',
    boxBorder: 'border-white/[0.1]',
    boxBg: 'bg-white/[0.04]',
    checkDone: 'border-zinc-200 bg-zinc-200 text-zinc-950',
  },
};

function formatHandle(raw?: string): string {
  const clean = (raw ?? '').trim();
  if (!clean) return '';
  if (clean.startsWith('@') || clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  return `@${clean}`;
}

export const InstagramCard: React.FC<InstagramCardProps> = ({
  node,
  selected,
  onUpdateNode,
  onToggleChecklist,
  onQuickSpawnNext,
}) => {
  const theme =
    node.accentColor && node.accentColor !== 'rose'
      ? (TONE_OVERRIDES[node.accentColor] ?? DEFAULT_IG_THEME)
      : DEFAULT_IG_THEME;

  const statusInfo = node.status ? STATUS_META[node.status] : null;
  const StatusIcon = statusInfo ? statusInfo.Icon : Clock;
  const handle = formatHandle(node.url);
  const checklist = node.checklist ?? [];

  const hasObjective = Boolean(node.objective?.trim());
  const hasCta = Boolean(node.ctaText?.trim());
  const hasEntryMessage = Boolean(node.entryMessage?.trim());
  const hasDescription = Boolean(node.description?.trim());
  const hasPrimaryMetric = Boolean(
    node.metricPrimaryValue?.trim() || node.metricPrimaryLabel?.trim()
  );
  const hasSecondaryMetric = Boolean(
    node.metricSecondaryValue?.trim() || node.metricSecondaryLabel?.trim()
  );
  const hasAnyMetrics = hasPrimaryMetric || hasSecondaryMetric;

  const cycleStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    const curIdx = node.status ? STATUS_ORDER.indexOf(node.status) : -1;
    const nextStatus = STATUS_ORDER[(curIdx + 1) % STATUS_ORDER.length];
    onUpdateNode(node.id, { status: nextStatus });
  };

  return (
    <div
      className="relative overflow-hidden rounded-xl bg-[#141414]"
      style={{ backgroundImage: theme.ambientGlow }}
    >
      {/* Signature Instagram gradient top hairline */}
      <div className="h-[2.5px] w-full" style={{ background: theme.topBarGradient }} />

      {/* Header Zone: Emblem + Kicker + Title */}
      <div className="px-4 pt-3.5 pb-3">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${theme.emblemBorder} ${theme.emblemBg}`}
          >
            <InstagramGlyph className="h-[18px] w-[18px]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`truncate font-medium ${theme.kickerText}`}>
                {handle ? `Instagram · ${handle}` : 'Instagram'}
              </span>
              {statusInfo && (
                <button
                  type="button"
                  title="Clique para alternar o status"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={cycleStatus}
                  className={`inline-flex shrink-0 items-center gap-1 font-medium transition-opacity hover:opacity-80 ${statusInfo.textClass}`}
                >
                  <StatusIcon className="h-3 w-3" />
                  <span>{statusInfo.label}</span>
                </button>
              )}
            </div>

            <h4 className="mt-0.5 font-display text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-white">
              {node.title}
            </h4>
          </div>
        </div>
      </div>

      {/* Destination / Objective Band */}
      {hasObjective && (
        <div className="flex items-baseline justify-between gap-3 border-t border-white/[0.07] bg-white/[0.02] px-4 py-2">
          <span className="text-[11px] font-medium text-zinc-400">Destino</span>
          <span className={`truncate text-xs font-semibold ${theme.accentText}`}>
            {node.objective}
          </span>
        </div>
      )}

      {/* CTA / Link na Bio */}
      {hasCta && (
        <div className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-2 text-xs text-zinc-200">
          <ExternalLink className="h-3 w-3 shrink-0 text-zinc-500" />
          <span className="truncate">{node.ctaText}</span>
        </div>
      )}

      {/* Direct / Automation Message */}
      {hasEntryMessage && (
        <div className="border-t border-white/[0.07] px-4 py-2.5">
          <div
            className={`rounded-lg border px-2.5 py-2 text-xs leading-relaxed text-zinc-100 ${theme.boxBorder} ${theme.boxBg}`}
          >
            <div className={`mb-0.5 flex items-center gap-1 text-[10px] font-medium ${theme.accentText}`}>
              <MessageCircle className="h-2.5 w-2.5" />
              Direct / Automação
            </div>
            {node.entryMessage}
          </div>
        </div>
      )}

      {/* Strategic Notes (Bio, Highlights, Pinned Posts) */}
      {hasDescription && (
        <div className="border-t border-white/[0.07] px-4 py-2.5">
          <p className="text-xs leading-relaxed text-zinc-400">{node.description}</p>
        </div>
      )}

      {/* Optional Checklist */}
      {checklist.length > 0 && (
        <div className="border-t border-white/[0.07] px-4 py-2.5">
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
                      item.done ? theme.checkDone : 'border-zinc-600 bg-transparent'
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

      {/* Hairline KPI Row */}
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

      {/* Footer Quick-Spawn Actions */}
      <div className="flex items-center justify-end gap-3 border-t border-white/[0.07] bg-white/[0.015] px-4 py-2">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onQuickSpawnNext(node, 'whatsapp');
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 transition-colors hover:text-emerald-300"
        >
          <span>+ WhatsApp</span>
          <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onQuickSpawnNext(node, 'landing_page');
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 transition-colors hover:text-cyan-300"
        >
          <span>+ LP / Bio</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
