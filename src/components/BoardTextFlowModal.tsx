import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { FlowComposer, type ComposerProps } from './FlowComposer';

export type TextFlowModalTab = 'describe' | 'generate';
export type GenerateFlowMode = 'auto' | 'funnel' | 'flowchart' | 'mindmap';
export type DescribeStyle = 'detailed' | 'briefing';

interface BoardTextFlowModalProps extends ComposerProps {
  open: boolean;
  initialTab: TextFlowModalTab;
}

export const BoardTextFlowModal: React.FC<BoardTextFlowModalProps> = ({
  open,
  initialTab,
  board,
  selectedNodeIds,
  maxNodes,
  onClose,
  onApplyGeneratedFlow,
}) => {
  const [tab, setTab] = useState<TextFlowModalTab>(initialTab);

  // Describe (Board -> Text) state
  const [describeScope, setDescribeScope] = useState<'all' | 'selection'>('all');
  const [describeStyle, setDescribeStyle] = useState<DescribeStyle>('detailed');
  const [describedText, setDescribedText] = useState('');
  const [isDescribing, setIsDescribing] = useState(false);
  const [describeError, setDescribeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const autoTriggeredRef = useRef(false);

  const nonDrawingNodes = board.nodes.filter((n) => n.type !== 'drawing');
  const hasSelection = selectedNodeIds.length > 0;

  const runDescribe = useCallback(
    async (scopeOverride?: 'all' | 'selection', styleOverride?: DescribeStyle) => {
      const effectiveScope = scopeOverride ?? describeScope;
      const effectiveStyle = styleOverride ?? describeStyle;
      const selectedSet = new Set(selectedNodeIds);

      const scopedNodes =
        effectiveScope === 'selection' && selectedNodeIds.length > 0
          ? board.nodes.filter((n) => selectedSet.has(n.id))
          : board.nodes;
      const scopedNodeIdSet = new Set(scopedNodes.map((n) => n.id));
      const scopedEdges =
        effectiveScope === 'selection' && selectedNodeIds.length > 0
          ? board.edges.filter((e) => scopedNodeIdSet.has(e.from) && scopedNodeIdSet.has(e.to))
          : board.edges;

      if (scopedNodes.filter((n) => n.type !== 'drawing').length === 0) {
        setDescribeError(
          'Não há blocos na área escolhida para descrever. Adicione elementos na lousa primeiro.'
        );
        return;
      }

      setIsDescribing(true);
      setDescribeError(null);
      setCopied(false);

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
              nodes: scopedNodes,
              edges: scopedEdges,
            },
            style: effectiveStyle,
            scopeLabel:
              effectiveScope === 'selection' && selectedNodeIds.length > 0
                ? `apenas os ${scopedNodes.length} blocos selecionados`
                : 'toda a lousa',
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          text?: string;
          error?: string;
        };

        if (!res.ok || !data.text) {
          throw new Error(
            data.error || 'Não foi possível gerar a descrição da lousa agora.'
          );
        }

        setDescribedText(data.text);
      } catch (err) {
        setDescribeError(
          err instanceof Error ? err.message : 'Erro inesperado ao gerar descrição.'
        );
      } finally {
        setIsDescribing(false);
      }
    },
    [board, describeScope, describeStyle, selectedNodeIds]
  );

  // Sync tab & auto-trigger description when opened directly on "describe"
  useEffect(() => {
    if (!open) {
      autoTriggeredRef.current = false;
      return;
    }
    setTab(initialTab);
    setDescribeError(null);

    setCopied(false);

    const nextScope: 'all' | 'selection' =
      initialTab === 'describe' && selectedNodeIds.length > 1 ? 'selection' : 'all';
    setDescribeScope(nextScope);

    if (initialTab === 'describe' && !autoTriggeredRef.current && nonDrawingNodes.length > 0) {
      autoTriggeredRef.current = true;
      void runDescribe(nextScope, describeStyle);
    }
  }, [open, initialTab]);

  // Escape closes modal
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleCopyText = async () => {
    if (!describedText.trim()) return;
    try {
      await navigator.clipboard.writeText(describedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setDescribeError('Não foi possível copiar automaticamente. Selecione o texto e use Ctrl+C.');
    }
  };

  if (!open) return null;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414] shadow-2xl">
        {/* Header + Tabs */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-1 rounded-xl bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setTab('describe')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === 'describe'
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Lousa → Texto
            </button>
            <button
              type="button"
              onClick={() => setTab('generate')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === 'generate'
                  ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Fluxo com IA
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* TAB 1: BOARD -> DETAILED TEXT */}
        {tab === 'describe' && (
          <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-zinc-400">
                Gera uma descrição completa e fiel de tudo o que foi desenhado na lousa para você
                copiar.
              </p>
            </div>

            {/* Scope + Format Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {hasSelection && (
                  <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                    <button
                      type="button"
                      onClick={() => setDescribeScope('all')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        describeScope === 'all'
                          ? 'bg-white/[0.14] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Toda a lousa ({nonDrawingNodes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDescribeScope('selection')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        describeScope === 'selection'
                          ? 'bg-white/[0.14] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Seleção ({selectedNodeIds.length})
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                  <button
                    type="button"
                    onClick={() => setDescribeStyle('detailed')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      describeStyle === 'detailed'
                        ? 'bg-white/[0.14] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Documentação detalhada
                  </button>
                  <button
                    type="button"
                    onClick={() => setDescribeStyle('briefing')}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      describeStyle === 'briefing'
                        ? 'bg-white/[0.14] text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Briefing técnico
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isDescribing}
                onClick={() => void runDescribe()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.09] px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:bg-white/[0.16] disabled:opacity-50"
              >
                {isDescribing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {describedText ? 'Regerar texto' : 'Gerar texto'}
              </button>
            </div>

            {describeError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{describeError}</span>
              </div>
            )}

            {/* Output Area */}
            <div className="relative flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.09] bg-[#0c0c0c]">
              {isDescribing ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-zinc-300" />
                  <div>
                    <div className="text-sm font-medium text-zinc-100">
                      Lendo toda a estrutura da lousa...
                    </div>
                    <div className="mt-1 text-xs text-zinc-500">
                      Mapeando blocos, conexões, ramificações, métricas e detalhes preenchidos.
                    </div>
                  </div>
                </div>
              ) : (
                <textarea
                  value={describedText}
                  onChange={(e) => setDescribedText(e.target.value)}
                  placeholder="Clique em “Gerar texto” para escrever a descrição detalhada da sua estrutura..."
                  className="min-h-[320px] w-full flex-1 resize-none bg-transparent p-4 text-[13px] leading-relaxed text-zinc-200 outline-none placeholder:text-zinc-600"
                />
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-zinc-500">
                {describedText
                  ? `${describedText.length.toLocaleString('pt-BR')} caracteres · pronto para copiar`
                  : `${nonDrawingNodes.length} bloco(s) e ${board.edges.length} conexão(ões) na lousa`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-white"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  disabled={!describedText.trim() || isDescribing}
                  onClick={() => void handleCopyText()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar texto completo
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'generate' && (
          <FlowComposer key={board.id} board={board} selectedNodeIds={selectedNodeIds}
            maxNodes={maxNodes} onClose={onClose} onApplyGeneratedFlow={onApplyGeneratedFlow}/>
        )}
      </div>
    </div>
  );
};
