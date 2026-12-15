import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Copy, Crown, Layers, Library, Loader2, Lock, Search, Trash2, X } from 'lucide-react';
import { LibraryItem, deleteLibraryItem, listLibrary } from '../lib/library';
import { buildJourney, buildStrategySummary } from '../lib/flowAudit';
import { BoardMiniPreview } from './BoardMiniPreview';
import { ClientBoard } from '../types';

interface LibraryViewProps {
  demo: boolean;
  allowed: boolean;
  currentUserId: string;
  isAdmin: boolean;
  refreshSignal: number;
  onDuplicate: (item: LibraryItem) => void;
  onRequestUpgrade: (reason: string) => void;
  onPublishCurrent: () => void;
}

const asBoard = (item: LibraryItem): ClientBoard => ({
  id: item.id,
  clientName: '',
  segment: item.segment,
  objective: item.description,
  monthlyBudget: '',
  updatedAt: '',
  nodes: item.nodes,
  edges: item.edges,
});

const LockedPreview: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => (
  <div className="relative">
    <div className="pointer-events-none grid grid-cols-1 gap-4 opacity-60 blur-[3px] select-none sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-72 rounded-2xl border border-white/[0.07] bg-[#151515]">
          <div className="h-40 rounded-t-2xl bg-[linear-gradient(135deg,#1c1c1c,#121212)]" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-2/3 rounded bg-white/15" />
            <div className="h-2.5 w-full rounded bg-white/[0.07]" />
            <div className="h-2.5 w-4/5 rounded bg-white/[0.07]" />
          </div>
        </div>
      ))}
    </div>
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <div className="max-w-md rounded-3xl border border-gold-400/30 bg-[#121212]/95 p-8 text-center shadow-2xl backdrop-blur-xl">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-400/15 text-gold-300">
          <Lock className="h-5 w-5" />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold text-white">A Biblioteca é exclusiva dos planos Pro e Plus</h3>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Veja estratégias completas de outros gestores (campanha, destino, formulário, planilha e atendimento) e duplique no seu espaço com um clique.
        </p>
        <button type="button" onClick={onUpgrade} className="btn-gold mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
          <Crown className="h-4 w-4" /> Desbloquear a Biblioteca
        </button>
      </div>
    </div>
  </div>
);

const DetailModal: React.FC<{
  item: LibraryItem;
  canDelete: boolean;
  onClose: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}> = ({ item, canDelete, onClose, onDuplicate, onDelete }) => {
  const board = asBoard(item);
  const journey = buildJourney(board);
  const summary = buildStrategySummary(board);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0f0f0f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
          <div className="min-w-0">
            <p className="text-[11px] text-zinc-500">
              {item.segment || 'Estratégia'} · por {item.authorName || 'Anônimo'}
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">{item.title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1.5fr_1fr]">
          <div className="border-b border-white/[0.06] p-5 lg:border-r lg:border-b-0">
            <BoardMiniPreview nodes={item.nodes} edges={item.edges} className="aspect-[16/10] w-full rounded-2xl border border-white/[0.06]" />
            {item.description && <p className="mt-4 text-sm leading-relaxed text-zinc-300">{item.description}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[...item.destinations, ...item.tags].map((t) => (
                <span key={t} className="rounded-full border border-white/[0.09] px-2.5 py-1 text-[11px] text-zinc-400">
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="space-y-5 p-5">
            {journey.length > 1 && (
              <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">Caminho do lead</p>
                <ol className="mt-2 space-y-1.5">
                  {journey.map((s, i) => (
                    <li key={s.nodeId} className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-400/15 font-mono text-[10px] font-bold text-gold-300">
                        {i + 1}
                      </span>
                      <span className="min-w-0 truncate text-[13px] text-zinc-200">
                        <span className="text-zinc-500">{s.kind} · </span>
                        {s.title}
                      </span>
                      {s.via?.mode === 'manual' && <span className="font-mono text-[9px] text-amber-300">✋</span>}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {summary && (
              <div>
                <p className="text-[10px] font-semibold tracking-[0.14em] text-zinc-500 uppercase">Resumo</p>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-300">{summary}</p>
              </div>
            )}
            <p className="text-[11px] text-zinc-500">{item.nodeCount} blocos · dados sensíveis removidos pelo autor</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-6 py-4">
          {canDelete ? (
            <button type="button" onClick={onDelete} className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200">
              <Trash2 className="h-3.5 w-3.5" /> Remover da Biblioteca
            </button>
          ) : (
            <span />
          )}
          <button type="button" onClick={onDuplicate} className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
            <Copy className="h-4 w-4" /> Duplicar no meu espaço
          </button>
        </div>
      </div>
    </div>
  );
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  demo,
  allowed,
  currentUserId,
  isAdmin,
  refreshSignal,
  onDuplicate,
  onRequestUpgrade,
  onPublishCurrent,
}) => {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [dest, setDest] = useState<string>('');
  const [open, setOpen] = useState<LibraryItem | null>(null);

  const load = useCallback(async () => {
    if (!allowed) return;
    setLoading(true);
    setError(null);
    try {
      setItems(await listLibrary(demo));
    } catch (err) {
      console.error(err);
      setError('Não consegui carregar a Biblioteca agora.');
    } finally {
      setLoading(false);
    }
  }, [allowed, demo]);

  useEffect(() => {
    void load();
  }, [load, refreshSignal]);

  const allDest = useMemo(() => Array.from(new Set(items.flatMap((i) => i.destinations))).sort(), [items]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(
      (i) =>
        (!dest || i.destinations.includes(dest)) &&
        (!q || `${i.title} ${i.description} ${i.segment} ${i.tags.join(' ')}`.toLowerCase().includes(q))
    );
  }, [items, search, dest]);

  const upgrade = () =>
    onRequestUpgrade('A Biblioteca de estratégias (ver, duplicar e publicar funis completos) está disponível nos planos Pro e Plus.');

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-1.5 text-gold-300">
              <Library className="h-3.5 w-3.5" /> Biblioteca de estratégias
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">
              Funis reais, prontos para duplicar
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              Estratégias publicadas pela comunidade, sem dados de cliente. Abra, entenda o caminho do lead e copie para o seu espaço.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (allowed ? onPublishCurrent() : upgrade())}
            className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-zinc-100 hover:bg-white/[0.08]"
          >
            <Layers className="h-4 w-4 text-gold-300" /> Publicar uma lousa
          </button>
        </div>

        {!allowed ? (
          <div className="mt-8">
            <LockedPreview onUpgrade={upgrade} />
          </div>
        ) : (
          <>
            <div className="mt-7 flex flex-wrap items-center gap-2">
              <label className="relative flex min-w-[240px] flex-1 items-center sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por nicho, canal, objetivo..."
                  className="w-full rounded-xl border border-white/[0.09] bg-[#121212] py-2.5 pr-3 pl-9 text-sm text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none"
                />
              </label>
              {['', ...allDest].map((d) => (
                <button
                  key={d || 'all'}
                  type="button"
                  onClick={() => setDest(d)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                    dest === d ? 'border-gold-400 bg-gold-400 font-semibold text-black' : 'border-white/[0.1] text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {d || 'Todos'}
                </button>
              ))}
            </div>

            {loading && (
              <div className="mt-16 flex justify-center text-zinc-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
            {error && <p className="mt-10 text-center text-sm text-rose-300">{error}</p>}
            {!loading && !error && filtered.length === 0 && (
              <div className="mt-12 rounded-2xl border border-dashed border-white/[0.1] p-10 text-center">
                <p className="text-sm text-zinc-300">Nenhuma estratégia encontrada.</p>
                <p className="mt-1 text-xs text-zinc-500">Seja o primeiro a publicar uma nesse filtro.</p>
              </div>
            )}

            <div className="stagger mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOpen(item)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141414] text-left transition-all hover:-translate-y-0.5 hover:border-white/[0.16]"
                >
                  <BoardMiniPreview nodes={item.nodes} edges={item.edges} className="aspect-[16/9] w-full border-b border-white/[0.05]" />
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[11px] text-zinc-500">
                      {item.segment || 'Estratégia'} · {item.nodeCount} blocos
                    </p>
                    <h3 className="mt-1 text-[15px] leading-snug font-semibold text-white">{item.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-zinc-400">{item.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.destinations.slice(0, 3).map((t) => (
                        <span key={t} className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10.5px] text-zinc-300">
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-4 text-[11.5px]">
                      <span className="text-zinc-500">por {item.authorName || 'Anônimo'}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-gold-300 opacity-0 transition-opacity group-hover:opacity-100">
                        Ver estratégia <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {open && (
        <DetailModal
          item={open}
          canDelete={isAdmin || open.authorId === currentUserId}
          onClose={() => setOpen(null)}
          onDuplicate={() => {
            onDuplicate(open);
            setOpen(null);
          }}
          onDelete={async () => {
            await deleteLibraryItem(open.id, demo).catch((err) => console.error(err));
            setOpen(null);
            void load();
          }}
        />
      )}
    </div>
  );
};
