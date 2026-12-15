import React, { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, ShieldCheck, Upload, X } from 'lucide-react';
import { ClientBoard } from '../types';
import {
  DEFAULT_SANITIZE,
  SanitizeOptions,
  detectDestinations,
  publishToLibrary,
  sanitizeBoardForLibrary,
} from '../lib/library';
import { BoardMiniPreview } from './BoardMiniPreview';

interface PublishToLibraryModalProps {
  open: boolean;
  board: ClientBoard;
  author: { uid: string; name: string };
  demo: boolean;
  onClose: () => void;
  onPublished: () => void;
}

const TOGGLES: { key: keyof SanitizeOptions; label: string; hint: string }[] = [
  { key: 'hideClientName', label: 'Esconder o nome do cliente', hint: 'Troca o nome por "Cliente" em todos os textos' },
  { key: 'removeLinks', label: 'Remover links e criativos', hint: 'URLs, planilhas, páginas e imagens de anúncio' },
  { key: 'removeNumbers', label: 'Remover verbas e métricas', hint: 'Orçamentos, CPL, CTR, KPIs e tabelas' },
  { key: 'removeNotes', label: 'Remover observações e notas', hint: 'Textos livres, checklists e notas adesivas' },
];

export const PublishToLibraryModal: React.FC<PublishToLibraryModalProps> = ({
  open,
  board,
  author,
  demo,
  onClose,
  onPublished,
}) => {
  const [opts, setOpts] = useState<SanitizeOptions>(DEFAULT_SANITIZE);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [segment, setSegment] = useState('');
  const [tags, setTags] = useState('');
  const [authorName, setAuthorName] = useState(author.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDescription('');
    setSegment(board.segment || '');
    setTags('');
    setError(null);
    setOpts(DEFAULT_SANITIZE);
    setAuthorName(author.name);
  }, [open, board.id, board.segment, author.name]);

  const clean = useMemo(() => sanitizeBoardForLibrary(board, opts), [board, opts]);
  if (!open) return null;

  const removedTotal = Object.values(clean.removed).reduce((a, b) => a + b, 0);
  const canPublish = title.trim().length >= 6 && clean.nodes.length > 0;

  const publish = async () => {
    setSaving(true);
    setError(null);
    try {
      await publishToLibrary(
        {
          id: `lib-${author.uid.slice(0, 8)}-${Date.now().toString(36)}`,
          authorId: author.uid,
          authorName: authorName.trim().slice(0, 80) || 'Anônimo',
          title: title.trim().slice(0, 120),
          description: description.trim().slice(0, 600),
          segment: segment.trim().slice(0, 80),
          tags: tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 8)
            .map((t) => t.slice(0, 30)),
          destinations: detectDestinations(clean.nodes),
          nodeCount: clean.nodes.length,
          nodes: clean.nodes,
          edges: clean.edges,
        },
        demo
      );
      onPublished();
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(
        /permission|insufficient/i.test(msg)
          ? 'Sem permissão para publicar. Confira se seu plano é Pro/Plus e se as regras do Firestore foram publicadas.'
          : /exceeds|too large|maximum size/i.test(msg)
            ? 'A lousa é grande demais para publicar. Remova notas ou blocos de texto longos e tente de novo.'
            : 'Não foi possível publicar agora.'
      );
    } finally {
      setSaving(false);
    }
  };

  const input =
    'mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-gold-400/50 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0f0f0f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
          <div>
            <p className="text-[11px] text-zinc-500">Biblioteca de estratégias</p>
            <h2 className="font-display text-lg font-semibold text-white">Publicar "{board.clientName}"</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-0 overflow-y-auto md:grid-cols-2">
          <div className="space-y-4 p-6">
            <label className="block">
              <span className="text-xs font-medium text-zinc-400">Título da estratégia</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Lead Ads de alta intenção para clínicas" className={input} />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-zinc-400">Como funciona (o que outros gestores precisam saber)</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Formulário com 2 perguntas filtra curiosos; o comercial chama no WhatsApp em até 5 min."
                className={input}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-zinc-400">Nicho</span>
                <input value={segment} onChange={(e) => setSegment(e.target.value)} placeholder="Ex: Saúde & Estética" className={input} />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-zinc-400">Assinar como</span>
                <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} className={input} />
              </label>
            </div>
            <label className="block">
              <span className="text-xs font-medium text-zinc-400">Tags (separadas por vírgula)</span>
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Meta Ads, Lead Ads, Agendamento" className={input} />
            </label>
          </div>

          <div className="space-y-4 border-t border-white/[0.06] p-6 md:border-t-0 md:border-l">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Proteção dos dados do cliente
            </div>
            <div className="space-y-2">
              {TOGGLES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setOpts((o) => ({ ...o, [t.key]: !o[t.key] }))}
                  className="flex w-full items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-left hover:border-white/[0.15]"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      opts[t.key] ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/25'
                    }`}
                  >
                    {opts[t.key] && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium text-zinc-100">{t.label}</span>
                    <span className="block text-[11.5px] text-zinc-500">{t.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="rounded-xl bg-emerald-400/[0.06] px-3 py-2.5 text-[12px] leading-relaxed text-emerald-100/90">
              Telefones e e-mails escritos nos blocos são sempre removidos.
              {removedTotal > 0 ? ` Nesta lousa, ${removedTotal} informaç${removedTotal === 1 ? 'ão será removida' : 'ões serão removidas'}.` : ''}
            </p>
            <div>
              <p className="mb-2 text-[11px] text-zinc-500">Como vai aparecer · {clean.nodes.length} blocos</p>
              <BoardMiniPreview nodes={clean.nodes} edges={clean.edges} className="aspect-[16/9] w-full rounded-xl border border-white/[0.06]" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-6 py-4">
          <p className="text-xs text-zinc-500">{error ? <span className="text-rose-300">{error}</span> : 'Só assinantes Pro e Plus veem a Biblioteca.'}</p>
          <button
            type="button"
            disabled={!canPublish || saving}
            onClick={() => void publish()}
            className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Publicar na Biblioteca
          </button>
        </div>
      </div>
    </div>
  );
};
