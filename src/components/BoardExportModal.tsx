import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import { CanvasNode } from '../types';
import { PlanLimits } from '../config/plans';
import {
  BoardExportBackground,
  BoardExportFormat,
  BoardExportPdfLayout,
  BoardExportQuality,
  BoardExportScope,
  NodeDimMap,
  computeBoardExportBounds,
  computeSafeExportResolution,
} from '../lib/boardExport';

export interface BoardExportRequest {
  format: BoardExportFormat;
  background: BoardExportBackground;
  quality: BoardExportQuality;
  pdfLayout: BoardExportPdfLayout;
  scope: BoardExportScope;
  includeHeader: boolean;
  copyToClipboard?: boolean;
}

interface BoardExportModalProps {
  open: boolean;
  boardTitle: string;
  folderName?: string | null;
  nodes: CanvasNode[];
  nodeDims: NodeDimMap;
  selectedNodeIds: string[];
  exporting: boolean;
  planLimits?: PlanLimits;
  onRequestUpgrade?: (reason: string) => void;
  onClose: () => void;
  onRunExport: (request: BoardExportRequest) => Promise<void>;
}

export const BoardExportModal: React.FC<BoardExportModalProps> = ({
  open,
  boardTitle,
  folderName,
  nodes,
  nodeDims,
  selectedNodeIds,
  exporting,
  planLimits,
  onRequestUpgrade,
  onClose,
  onRunExport,
}) => {
  const allowPdf = planLimits ? planLimits.allowPdfExport : true;
  const maxQuality = planLimits ? planLimits.maxExportQuality : 'ultra';
  const allowHd = maxQuality === 'hd' || maxQuality === 'ultra';
  const allowUltra = maxQuality === 'ultra';

  const [format, setFormat] = useState<BoardExportFormat>('png');
  const [background, setBackground] = useState<BoardExportBackground>('dark-grid');
  const [quality, setQuality] = useState<BoardExportQuality>(allowHd ? 'hd' : 'standard');
  const [pdfLayout, setPdfLayout] = useState<BoardExportPdfLayout>('fit');
  const [scope, setScope] = useState<BoardExportScope>('all');
  const [includeHeader, setIncludeHeader] = useState<boolean>(true);
  const [copiedState, setCopiedState] = useState(false);

  const hasSelection = selectedNodeIds.length > 0;

  useEffect(() => {
    if (!open) return;
    if (!hasSelection) {
      setScope('all');
    }
    if (!allowPdf && format === 'pdf') {
      setFormat('png');
    }
    if (!allowUltra && quality === 'ultra') {
      setQuality(allowHd ? 'hd' : 'standard');
    } else if (!allowHd && quality === 'hd') {
      setQuality('standard');
    }
    setCopiedState(false);
  }, [open, hasSelection, allowPdf, allowHd, allowUltra, format, quality]);

  useEffect(() => {
    if (format === 'pdf' && background === 'transparent') {
      setBackground('dark-grid');
    }
  }, [format, background]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, exporting, onClose]);

  const targetNodes = useMemo(() => {
    if (scope === 'selection' && hasSelection) {
      const set = new Set(selectedNodeIds);
      return nodes.filter((n) => set.has(n.id));
    }
    return nodes;
  }, [nodes, scope, hasSelection, selectedNodeIds]);

  const estimatedRes = useMemo(() => {
    if (targetNodes.length === 0) return null;
    const bounds = computeBoardExportBounds(targetNodes, nodeDims, 72);
    return computeSafeExportResolution(bounds, quality, includeHeader);
  }, [targetNodes, nodeDims, quality, includeHeader]);

  if (!open) return null;

  const isEmpty = targetNodes.length === 0;
  const canClipboard =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard) &&
    typeof ClipboardItem !== 'undefined';

  const handleSubmit = async (copyOnly = false) => {
    if (isEmpty || exporting) return;
    await onRunExport({
      format: copyOnly ? 'png' : format,
      background,
      quality,
      pdfLayout,
      scope: hasSelection ? scope : 'all',
      includeHeader,
      copyToClipboard: copyOnly,
    });
    if (copyOnly) {
      setCopiedState(true);
      window.setTimeout(() => setCopiedState(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => !exporting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Exportar estratégia da lousa"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]/98 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-sky-400">
              <Download className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-white">
                Exportar Lousa
              </h2>
              <p className="truncate text-[11px] text-zinc-400">
                {folderName ? `${folderName} · ` : ''}
                {boardTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {isEmpty ? (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-6 text-center text-xs text-zinc-400">
              Adicione pelo menos um bloco na lousa antes de exportar.
            </div>
          ) : (
            <>
              {/* Format selector */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                  Formato
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormat('png')}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      format === 'png'
                        ? 'border-sky-500/70 bg-sky-500/12 text-white'
                        : 'border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.05]'
                    }`}
                  >
                    <ImageIcon
                      className={`h-4 w-4 shrink-0 ${
                        format === 'png' ? 'text-sky-400' : 'text-zinc-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">Imagem PNG</div>
                      <div className="text-[10.5px] text-zinc-400">
                        Ideal para WhatsApp e slides
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!allowPdf) {
                        onClose();
                        onRequestUpgrade?.(
                          'A exportação em PDF pronto para clientes está disponível a partir do plano Pro.'
                        );
                        return;
                      }
                      setFormat('pdf');
                    }}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                      format === 'pdf'
                        ? 'border-sky-500/70 bg-sky-500/12 text-white'
                        : !allowPdf
                          ? 'border-white/[0.06] bg-white/[0.015] text-zinc-400 hover:border-amber-500/35 hover:text-zinc-200'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.05]'
                    }`}
                  >
                    <FileText
                      className={`h-4 w-4 shrink-0 ${
                        format === 'pdf' ? 'text-sky-400' : 'text-zinc-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <span>Documento PDF</span>
                        {!allowPdf && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9.5px] font-medium text-amber-300 uppercase">
                            <Lock className="h-2.5 w-2.5" />
                            Pro
                          </span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-zinc-400">
                        Pronto para envio ao cliente
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Scope selector (only shown when user has selected nodes) */}
              {hasSelection && (
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    Área exportada
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setScope('all')}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        scope === 'all'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Toda a lousa ({nodes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope('selection')}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        scope === 'selection'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Apenas seleção ({selectedNodeIds.length})
                    </button>
                  </div>
                </div>
              )}

              {/* Quality & Background */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    Resolução
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuality('standard')}
                      className={`rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                        quality === 'standard'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      1x
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!allowHd) {
                          onClose();
                          onRequestUpgrade?.(
                            'A exportação em Alta Definição (2x) está disponível nos planos Pro e Plus.'
                          );
                          return;
                        }
                        setQuality('hd');
                      }}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                        quality === 'hd'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : !allowHd
                            ? 'border-white/[0.06] bg-white/[0.015] text-zinc-500 hover:border-amber-500/35 hover:text-amber-200'
                            : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {!allowHd && <Lock className="h-2.5 w-2.5 text-amber-400" />}
                      2x HD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!allowUltra) {
                          onClose();
                          onRequestUpgrade?.(
                            'A exportação Ultra-HD (3x) está disponível no plano Plus.'
                          );
                          return;
                        }
                        setQuality('ultra');
                      }}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                        quality === 'ultra'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : !allowUltra
                            ? 'border-white/[0.06] bg-white/[0.015] text-zinc-500 hover:border-amber-500/35 hover:text-amber-200'
                            : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {!allowUltra && <Lock className="h-2.5 w-2.5 text-amber-400" />}
                      3x Ultra
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    Fundo
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBackground('dark-grid')}
                      className={`rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                        background === 'dark-grid'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Grade
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackground('dark')}
                      className={`rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                        background === 'dark'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Sólido
                    </button>
                    <button
                      type="button"
                      disabled={format === 'pdf'}
                      onClick={() => setBackground('transparent')}
                      title={
                        format === 'pdf'
                          ? 'Fundo transparente disponível apenas em PNG'
                          : 'PNG sem fundo'
                      }
                      className={`rounded-lg border px-2 py-2 text-center text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                        background === 'transparent'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Sem fundo
                    </button>
                  </div>
                </div>
              </div>

              {/* PDF Page Layout */}
              {format === 'pdf' && (
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                    Página do PDF
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPdfLayout('fit')}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        pdfLayout === 'fit'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="font-medium">Ajustada ao fluxo</div>
                      <div className="text-[10.5px] text-zinc-400">
                        Sem cortes, ideal para tela
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfLayout('a4')}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        pdfLayout === 'a4'
                          ? 'border-white/25 bg-white/[0.1] text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="font-medium">Folha A4</div>
                      <div className="text-[10.5px] text-zinc-400">
                        Formato padrão para impressão
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Presentation Header Toggle */}
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-medium text-zinc-200">
                    Incluir cabeçalho de apresentação
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Adiciona nome do cliente, data e marca Trama no topo
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeHeader}
                  onChange={(e) => setIncludeHeader(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-zinc-900 accent-sky-500"
                />
              </label>

              {/* Resolution Summary */}
              {estimatedRes && (
                <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2 text-[11px] text-zinc-400">
                  <span>
                    {targetNodes.length}{' '}
                    {targetNodes.length === 1 ? 'bloco enquadrado' : 'blocos enquadrados'}
                  </span>
                  <span className="font-mono text-zinc-300 tabular-nums">
                    {estimatedRes.pixelWidth} × {estimatedRes.pixelHeight} px
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-white/[0.015] px-5 py-3.5">
          {format === 'png' && canClipboard ? (
            <button
              type="button"
              disabled={isEmpty || exporting}
              onClick={() => void handleSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.1] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {copiedState ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar imagem
                </>
              )}
            </button>
          ) : (
            <span className="text-[11px] text-zinc-500">
              Atalho: <kbd className="rounded border border-white/10 bg-[#202020] px-1 py-0.5 font-mono text-[10px] text-zinc-300">Ctrl+Shift+E</kbd>
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={isEmpty || exporting}
              onClick={() => void handleSubmit(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  {format === 'pdf' ? 'Baixar PDF' : 'Baixar PNG'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
