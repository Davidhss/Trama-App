import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Lightbulb,
  Pin,
  ScanSearch,
  Sparkles,
  X,
} from 'lucide-react';
import { ClientBoard } from '../types';
import {
  FlowIssue,
  IssueSeverity,
  auditBoard,
  auditScore,
  buildJourney,
  buildStrategySummary,
} from '../lib/flowAudit';

interface BoardInsightsPanelProps {
  board: ClientBoard;
  initialTab?: 'issues' | 'summary';
  onClose: () => void;
  onFocusNode: (nodeId: string) => void;
  onPinNote: (text: string) => void;
}

const SEVERITY: Record<IssueSeverity, { label: string; color: string; bg: string; Icon: React.ComponentType<{ className?: string }> }> = {
  critical: { label: 'Crítico', color: '#fb7185', bg: 'rgba(251,113,133,0.12)', Icon: AlertOctagon },
  warn: { label: 'Atenção', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', Icon: AlertTriangle },
  tip: { label: 'Dica', color: '#7dd3fc', bg: 'rgba(125,211,252,0.10)', Icon: Lightbulb },
};

const PLURAL: Record<IssueSeverity, [string, string]> = {
  critical: ['crítico', 'críticos'],
  warn: ['ponto de atenção', 'pontos de atenção'],
  tip: ['dica', 'dicas'],
};

const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const r = 22;
  const c = 2 * Math.PI * r;
  const color = score >= 85 ? '#34d399' : score >= 60 ? '#fbbf24' : '#fb7185';
  return (
    <div className="relative h-14 w-14 shrink-0">
      <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold" style={{ color }}>
        {score}
      </span>
    </div>
  );
};

export const BoardInsightsPanel: React.FC<BoardInsightsPanelProps> = ({
  board,
  initialTab = 'issues',
  onClose,
  onFocusNode,
  onPinNote,
}) => {
  const [tab, setTab] = useState<'issues' | 'summary'>(initialTab);
  const [copied, setCopied] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const issues = useMemo(() => auditBoard(board), [board]);
  const score = useMemo(() => auditScore(issues), [issues]);
  const journey = useMemo(() => buildJourney(board), [board]);
  const summary = useMemo(() => buildStrategySummary(board), [board]);
  const text = aiText ?? summary;

  const counts = issues.reduce(
    (acc, i) => ({ ...acc, [i.severity]: acc[i.severity] + 1 }),
    { critical: 0, warn: 0, tip: 0 } as Record<IssueSeverity, number>
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard bloqueado */
    }
  };

  const improveWithAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/board/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          board: {
            clientName: board.clientName,
            segment: board.segment,
            objective: board.objective,
            monthlyBudget: board.monthlyBudget,
            nodes: board.nodes.filter((n) => n.type !== 'drawing'),
            edges: board.edges,
          },
          style: 'summary',
          scopeLabel: 'toda a lousa',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error || 'Não foi possível gerar o texto agora.');
      setAiText(data.text.trim());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setAiError(
        /GEMINI_API_KEY|API_KEY|chave de api|api key/i.test(msg)
          ? 'A IA ainda não está configurada no servidor (falta a GEMINI_API_KEY). O resumo automático acima continua funcionando.'
          : msg
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <aside className="flex h-full w-full sm:w-80 max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]/95 text-slate-100 shadow-2xl backdrop-blur-xl lg:w-[22rem]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gold-400/15 text-gold-300">
            <ScanSearch className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-300/80">Raio-X da lousa</p>
            <h3 className="font-display text-sm font-semibold text-white">{board.clientName || 'Estratégia'}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Raio-X"
          className="rounded-md p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 border-b border-white/[0.06] p-2">
        {(
          [
            ['issues', `Pendências${issues.length ? ` (${issues.length})` : ''}`],
            ['summary', 'Resumo da estratégia'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
              tab === id ? 'bg-white/[0.08] text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4" data-palette-scroll="true">
        {tab === 'issues' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
              <ScoreRing score={score} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {score >= 85 ? 'Fluxo bem amarrado' : score >= 60 ? 'Quase lá' : 'Fluxo com buracos'}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-zinc-400">
                  {issues.length === 0
                    ? 'Nenhuma pendência: todo anúncio tem destino e todo lead tem para onde ir.'
                    : (['critical', 'warn', 'tip'] as IssueSeverity[])
                        .filter((s) => counts[s])
                        .map((s) => `${counts[s]} ${counts[s] > 1 ? PLURAL[s][1] : PLURAL[s][0]}`)
                        .join(' · ')}
                </p>
              </div>
            </div>

            {issues.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-emerald-400/25 bg-emerald-400/[0.04] px-4 py-6 text-center">
                <Check className="h-6 w-6 text-emerald-300" />
                <p className="text-xs text-emerald-100/80">Tudo certo. Veja o resumo pronto para mandar ao cliente.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {issues.map((issue: FlowIssue) => {
                  const sev = SEVERITY[issue.severity];
                  return (
                    <li key={issue.id}>
                      <button
                        type="button"
                        disabled={!issue.nodeId}
                        onClick={() => issue.nodeId && onFocusNode(issue.nodeId)}
                        className="group flex w-full items-start gap-2.5 rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-3 text-left transition-colors hover:border-white/[0.16] hover:bg-white/[0.03]"
                      >
                        <span
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                          style={{ background: sev.bg, color: sev.color }}
                        >
                          <sev.Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] font-semibold leading-snug text-zinc-100">{issue.title}</span>
                          <span className="mt-1 block text-[11.5px] leading-snug text-zinc-400">{issue.detail}</span>
                        </span>
                        {issue.nodeId && (
                          <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-600 transition-colors group-hover:text-zinc-300" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {tab === 'summary' && (
          <div className="space-y-4">
            {journey.length > 1 && (
              <div>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Caminho do lead</p>
                <ol className="relative space-y-0">
                  {journey.map((step, i) => (
                    <li key={step.nodeId}>
                      {step.via && (
                        <div className="ml-[11px] flex items-center gap-2 border-l py-1.5 pl-4" style={{ borderColor: step.via.mode === 'manual' ? 'rgba(251,191,36,0.5)' : 'rgba(255,255,255,0.12)', borderLeftStyle: step.via.mode === 'manual' ? 'dashed' : 'solid' }}>
                          {step.via.mode && (
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
                              style={
                                step.via.mode === 'manual'
                                  ? { background: 'rgba(251,191,36,0.15)', color: '#fcd34d' }
                                  : { background: 'rgba(52,211,153,0.14)', color: '#6ee7b7' }
                              }
                            >
                              {step.via.mode === 'manual' ? '✋ MANUAL' : '⚡ AUTO'}
                            </span>
                          )}
                          {step.via.label && <span className="text-[11px] text-zinc-500">{step.via.label}</span>}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onFocusNode(step.nodeId)}
                        className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1 text-left hover:bg-white/[0.04]"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-400/15 font-mono text-[11px] font-bold text-gold-300">
                          {i + 1}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-zinc-500">{step.kind}</span>
                          <span className="block truncate text-[12.5px] font-medium text-zinc-100">{step.title}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  {aiText ? 'Texto refinado com IA' : 'Resumo para o cliente'}
                </p>
                {aiText && (
                  <button type="button" onClick={() => setAiText(null)} className="text-[11px] text-zinc-500 hover:text-zinc-200">
                    voltar ao automático
                  </button>
                )}
              </div>
              <p className="rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-3.5 text-[12.5px] leading-relaxed text-zinc-200">
                {text || 'Adicione campanhas, anúncios e destinos para gerar o resumo.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={copy}
                disabled={!text}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.06] disabled:opacity-40"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
              <button
                type="button"
                onClick={() => onPinNote(text)}
                disabled={!text}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/[0.06] disabled:opacity-40"
              >
                <Pin className="h-3.5 w-3.5" />
                Fixar na lousa
              </button>
            </div>
            <button
              type="button"
              onClick={improveWithAi}
              disabled={aiLoading || !board.nodes.length}
              className="btn-gold flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50"
            >
              <Sparkles className={`h-3.5 w-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              {aiLoading ? 'Escrevendo…' : 'Refinar texto com IA'}
            </button>
            {aiError && <p className="text-[11.5px] leading-snug text-amber-200/90">{aiError}</p>}
            <p className="text-[11px] leading-snug text-zinc-500">
              O resumo é montado a partir dos blocos e se atualiza sozinho. A IA é opcional.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
