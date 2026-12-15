import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CornerDownLeft,
  Folder,
  LayoutGrid,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { ClientBoard, SpaceFolder } from '../types';

interface QuickBoardSwitcherProps {
  open: boolean;
  boards: ClientBoard[];
  folders: SpaceFolder[];
  activeBoardId: string;
  onSelectBoard: (boardId: string) => void;
  onRequestNewBoard: (defaultFolderId?: string) => void;
  onClose: () => void;
}

export const QuickBoardSwitcher: React.FC<QuickBoardSwitcherProps> = ({
  open,
  boards,
  folders,
  activeBoardId,
  onSelectBoard,
  onRequestNewBoard,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const folderMap = useMemo(() => {
    const map = new Map<string, SpaceFolder>();
    folders.forEach((f) => map.set(f.id, f));
    return map;
  }, [folders]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setFolderFilter('all');
    setHighlightedIndex(0);
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const filteredBoards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return boards.filter((board) => {
      if (folderFilter === 'none' && board.folderId) return false;
      if (
        folderFilter !== 'all' &&
        folderFilter !== 'none' &&
        board.folderId !== folderFilter
      ) {
        return false;
      }
      if (!q) return true;
      const folderName = board.folderId ? folderMap.get(board.folderId)?.name ?? '' : '';
      return (
        board.clientName.toLowerCase().includes(q) ||
        board.segment.toLowerCase().includes(q) ||
        board.objective.toLowerCase().includes(q) ||
        folderName.toLowerCase().includes(q)
      );
    });
  }, [boards, folderFilter, folderMap, query]);

  // Keep highlighted index bounded when filtering changes
  useEffect(() => {
    setHighlightedIndex((prev) => {
      if (filteredBoards.length === 0) return 0;
      return Math.min(prev, filteredBoards.length - 1);
    });
  }, [filteredBoards.length]);

  // Smoothly scroll highlighted option into view
  useEffect(() => {
    if (!open || !listRef.current) return;
    const itemEl = listRef.current.querySelector<HTMLElement>(
      `[data-switcher-idx="${highlightedIndex}"]`
    );
    itemEl?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, open]);

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredBoards.length > 0) {
          setHighlightedIndex((i) => (i + 1) % filteredBoards.length);
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredBoards.length > 0) {
          setHighlightedIndex(
            (i) => (i - 1 + filteredBoards.length) % filteredBoards.length
          );
        }
        return;
      }
      if (e.key === 'Enter') {
        if (filteredBoards.length > 0) {
          e.preventDefault();
          const chosen = filteredBoards[highlightedIndex] ?? filteredBoards[0];
          if (chosen) {
            onSelectBoard(chosen.id);
            onClose();
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, filteredBoards, highlightedIndex, onSelectBoard, onClose]);

  if (!open) return null;

  const ungroupedCount = boards.filter((b) => !b.folderId).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Trocar cliente ou lousa"
    >
      <div
        className="flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/[0.11] bg-[#141414]/98 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightedIndex(0);
            }}
            placeholder="Buscar cliente, pasta, segmento ou objetivo..."
            className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="rounded p-1 text-zinc-500 hover:bg-white/[0.07] hover:text-zinc-200"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
            Esc
          </kbd>
        </div>

        {/* Folder Filter Bar (Only when folders exist) */}
        {folders.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.06] bg-white/[0.015] px-4 py-2">
            <button
              type="button"
              onClick={() => {
                setFolderFilter('all');
                setHighlightedIndex(0);
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                folderFilter === 'all'
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
              }`}
            >
              <span>Todas</span>
              <span className="font-mono text-[10px] opacity-70 tabular-nums">
                {boards.length}
              </span>
            </button>
            {folders.map((folder) => {
              const count = boards.filter((b) => b.folderId === folder.id).length;
              const active = folderFilter === folder.id;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    setFolderFilter(folder.id);
                    setHighlightedIndex(0);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                  }`}
                >
                  <Folder
                    className="h-3 w-3 shrink-0"
                    style={{ color: active ? undefined : folder.color }}
                  />
                  <span className="max-w-[120px] truncate">{folder.name}</span>
                  <span className="font-mono text-[10px] opacity-70 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
            {ungroupedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFolderFilter('none');
                  setHighlightedIndex(0);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  folderFilter === 'none'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <span>Sem pasta</span>
                <span className="font-mono text-[10px] opacity-70 tabular-nums">
                  {ungroupedCount}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Boards List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2">
          {filteredBoards.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <LayoutGrid className="mb-2 h-6 w-6 text-zinc-600" />
              <p className="text-xs font-medium text-zinc-300">
                Nenhuma lousa encontrada para "{query}"
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestNewBoard(
                    folderFilter !== 'all' && folderFilter !== 'none'
                      ? folderFilter
                      : undefined
                  );
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar novo cliente / space
              </button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {filteredBoards.map((board, idx) => {
                const isCurrent = board.id === activeBoardId;
                const isHighlighted = idx === highlightedIndex;
                const folder = board.folderId ? folderMap.get(board.folderId) : undefined;
                const blockCount = board.nodes.filter(
                  (n) => n.type !== 'drawing' && n.type !== 'frame'
                ).length;

                return (
                  <button
                    key={board.id}
                    type="button"
                    data-switcher-idx={idx}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => {
                      onSelectBoard(board.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isHighlighted
                        ? 'bg-white/[0.09] text-white'
                        : 'text-zinc-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          isCurrent
                            ? 'border-gold-400/40 bg-gold-500/15 text-gold-200'
                            : 'border-white/[0.08] bg-white/[0.03] text-zinc-400'
                        }`}
                      >
                        {isCurrent ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <LayoutGrid className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-display text-xs font-semibold text-white">
                            {board.clientName}
                          </span>
                          {isCurrent && (
                            <span className="shrink-0 rounded bg-gold-500/20 px-1.5 py-0.5 text-[9.5px] font-semibold text-gold-200">
                              Atual
                            </span>
                          )}
                          {folder && (
                            <span className="hidden shrink-0 items-center gap-1 rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-zinc-400 sm:inline-flex">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: folder.color }}
                              />
                              <span className="max-w-[90px] truncate">{folder.name}</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
                          {board.segment && (
                            <span className="truncate">{board.segment}</span>
                          )}
                          {board.segment && board.objective && (
                            <span aria-hidden="true">·</span>
                          )}
                          {board.objective && (
                            <span className="truncate">{board.objective}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <div className="text-right">
                        <div className="font-mono text-[10.5px] text-zinc-400 tabular-nums">
                          {blockCount} {blockCount === 1 ? 'bloco' : 'blocos'}
                        </div>
                        {board.updatedAt && (
                          <div className="font-mono text-[9.5px] text-zinc-600 tabular-nums">
                            {board.updatedAt}
                          </div>
                        )}
                      </div>
                      {isHighlighted && (
                        <CornerDownLeft className="h-3.5 w-3.5 text-zinc-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hints + Quick New Board */}
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#101010] px-4 py-2.5">
          <div className="flex items-center gap-3 text-[10.5px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/[0.1] bg-white/[0.04] px-1 py-0.5 font-mono text-[9.5px] text-zinc-400">
                ↑↓
              </kbd>
              navegar
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/[0.1] bg-white/[0.04] px-1 py-0.5 font-mono text-[9.5px] text-zinc-400">
                Enter
              </kbd>
              abrir
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestNewBoard(
                folderFilter !== 'all' && folderFilter !== 'none'
                  ? folderFilter
                  : undefined
              );
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo cliente
          </button>
        </div>
      </div>
    </div>
  );
};
