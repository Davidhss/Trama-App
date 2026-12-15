import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ClientBoard, SpaceFolder } from '../types';

const FOLDER_COLORS = [
  { label: 'Grafite', hex: '#a1a1aa' },
  { label: 'Esmeralda', hex: '#10b981' },
  { label: 'Ciano', hex: '#06b6d4' },
  { label: 'Violeta', hex: '#8b5cf6' },
  { label: 'Âmbar', hex: '#f59e0b' },
  { label: 'Rosa', hex: '#f43f5e' },
];

interface SpacesFolderTreeProps {
  boards: ClientBoard[];
  folders: SpaceFolder[];
  activeBoardId: string;
  isBoardSectionActive?: boolean;
  compact?: boolean;
  onSelectBoard: (boardId: string) => void;
  onRequestNewBoard: (folderId?: string) => void;
  onDuplicateBoard: (boardId: string, clientName: string) => void;
  onDeleteBoard: (boardId: string, clientName: string) => void;
  onMoveBoardToFolder: (boardId: string, folderId: string, folderLabel: string) => void;
  onCreateFolder: (name: string, color: string) => void;
  onUpdateFolder: (folderId: string, patch: { name?: string; color?: string }) => void;
  onDeleteFolder: (folderId: string, folderName: string) => void;
}

export const SpacesFolderTree: React.FC<SpacesFolderTreeProps> = ({
  boards,
  folders,
  activeBoardId,
  isBoardSectionActive = true,
  compact = false,
  onSelectBoard,
  onRequestNewBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onMoveBoardToFolder,
  onCreateFolder,
  onUpdateFolder,
  onDeleteFolder,
}) => {
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0].hex);

  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [editingFolderColor, setEditingFolderColor] = useState(FOLDER_COLORS[0].hex);
  const [movingBoardId, setMovingBoardId] = useState<string | null>(null);

  const validFolderIds = new Set(folders.map((f) => f.id));
  const uncategorizedBoards = boards.filter(
    (b) => !b.folderId || !validFolderIds.has(b.folderId)
  );

  const toggleCollapse = (folderId: string) => {
    setCollapsedFolders((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, newFolderColor);
    setNewFolderName('');
    setNewFolderColor(FOLDER_COLORS[0].hex);
    setCreatingFolder(false);
  };

  const startEditingFolder = (folder: SpaceFolder) => {
    setEditingFolderId(folder.id);
    setEditingFolderName(folder.name);
    setEditingFolderColor(folder.color || FOLDER_COLORS[0].hex);
  };

  const saveFolderEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFolderId) return;
    const trimmed = editingFolderName.trim();
    if (!trimmed) return;
    onUpdateFolder(editingFolderId, { name: trimmed, color: editingFolderColor });
    setEditingFolderId(null);
  };

  const renderBoardRow = (board: ClientBoard, indented = false) => {
    const isActive = isBoardSectionActive && board.id === activeBoardId;
    const isMoving = movingBoardId === board.id;

    return (
      <div key={board.id} className={indented ? 'pl-3' : ''}>
        <div
          onClick={() => onSelectBoard(board.id)}
          className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
            isActive
              ? 'border-white/[0.14] bg-white/[0.09] text-white'
              : 'border-transparent text-zinc-300 hover:bg-white/[0.05]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {isActive && <Check className="h-3 w-3 shrink-0 text-zinc-100" />}
              <span className="truncate text-xs font-medium">{board.clientName}</span>
            </div>
            <div className="truncate text-[10px] text-zinc-500">
              {board.segment}
              {compact && board.monthlyBudget ? ` · ${board.monthlyBudget}` : ''}
            </div>
          </div>

          <div
            className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
              isMoving ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {folders.length > 0 && (
              <button
                type="button"
                title="Mover para pasta"
                onClick={(e) => {
                  e.stopPropagation();
                  setMovingBoardId((cur) => (cur === board.id ? null : board.id));
                }}
                className={`rounded p-1 transition-colors ${
                  isMoving
                    ? 'bg-white/15 text-white'
                    : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FolderInput className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              title="Duplicar lousa"
              onClick={(e) => {
                e.stopPropagation();
                onDuplicateBoard(board.id, board.clientName);
              }}
              className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <Copy className="h-3 w-3" />
            </button>
            {boards.length > 1 && (
              <button
                type="button"
                title="Excluir lousa"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteBoard(board.id, board.clientName);
                }}
                className="rounded p-1 text-zinc-400 hover:bg-rose-500/20 hover:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Inline Quick Move to Folder Picker */}
        {isMoving && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-1 mb-1.5 rounded-lg border border-white/[0.1] bg-[#0d0d0d] p-1.5"
          >
            <div className="mb-1 flex items-center justify-between px-1.5">
              <span className="text-[10px] font-medium text-zinc-400">Mover para pasta:</span>
              <button
                type="button"
                onClick={() => setMovingBoardId(null)}
                className="rounded p-0.5 text-zinc-500 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onMoveBoardToFolder(board.id, '', 'Sem pasta');
                  setMovingBoardId(null);
                }}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] transition-colors ${
                  !board.folderId
                    ? 'bg-white/[0.09] font-medium text-white'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <span>Sem pasta (Raiz)</span>
                {!board.folderId && <Check className="h-3 w-3 text-zinc-200" />}
              </button>
              {folders.map((folder) => {
                const selected = board.folderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    onClick={() => {
                      onMoveBoardToFolder(board.id, folder.id, folder.name);
                      setMovingBoardId(null);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-[11px] transition-colors ${
                      selected
                        ? 'bg-white/[0.09] font-medium text-white'
                        : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Folder
                        className="h-3 w-3 shrink-0"
                        style={{ color: folder.color }}
                      />
                      <span className="truncate">{folder.name}</span>
                    </span>
                    {selected && <Check className="h-3 w-3 shrink-0 text-zinc-200" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col">
      {/* Header Actions */}
      <div className="mb-2 flex items-center justify-between gap-1 px-1.5 pt-0.5">
        <span className="text-[11px] font-semibold text-zinc-400">
          Spaces ({boards.length})
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            title="Criar pasta para organizar clientes"
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
              creatingFolder
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <FolderPlus className="h-3 w-3" />
            <span>Pasta</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestNewBoard(undefined)}
            className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-white"
          >
            <Plus className="h-3 w-3" />
            <span>Space</span>
          </button>
        </div>
      </div>

      {/* Inline New Folder Form */}
      {creatingFolder && (
        <form
          onSubmit={handleCreateFolderSubmit}
          onClick={(e) => e.stopPropagation()}
          className="mb-2 rounded-xl border border-white/[0.1] bg-[#0d0d0d] p-2.5"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-zinc-400">Nova Pasta</span>
            <button
              type="button"
              onClick={() => setCreatingFolder(false)}
              className="rounded p-0.5 text-zinc-500 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <input
            type="text"
            autoFocus
            maxLength={80}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Ex: Agência X, Meus Clientes..."
            className="w-full rounded-lg border border-white/10 bg-[#141414] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => setNewFolderColor(c.hex)}
                  style={{ backgroundColor: c.hex }}
                  className={`h-3.5 w-3.5 rounded-full transition-transform ${
                    newFolderColor === c.hex
                      ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#0d0d0d]'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
            <button
              type="submit"
              disabled={!newFolderName.trim()}
              className="rounded-md bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-white disabled:opacity-40"
            >
              Criar
            </button>
          </div>
        </form>
      )}

      {/* Folder Tree + Uncategorized Boards */}
      <div className={compact ? 'max-h-80 space-y-1.5 overflow-y-auto pr-0.5' : 'space-y-1.5'}>
        {folders.map((folder) => {
          const folderBoards = boards.filter((b) => b.folderId === folder.id);
          const isCollapsed = Boolean(collapsedFolders[folder.id]);
          const isEditing = editingFolderId === folder.id;

          return (
            <div
              key={folder.id}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-1"
            >
              {isEditing ? (
                <form
                  onSubmit={saveFolderEdit}
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-2 p-1.5"
                >
                  <input
                    type="text"
                    autoFocus
                    maxLength={80}
                    value={editingFolderName}
                    onChange={(e) => setEditingFolderName(e.target.value)}
                    className="w-full rounded-md border border-white/15 bg-[#0d0d0d] px-2 py-1 text-xs text-white focus:border-zinc-400 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1">
                      {FOLDER_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setEditingFolderColor(c.hex)}
                          style={{ backgroundColor: c.hex }}
                          className={`h-3.5 w-3.5 rounded-full ${
                            editingFolderColor === c.hex
                              ? 'scale-110 ring-2 ring-white ring-offset-1 ring-offset-[#141414]'
                              : 'opacity-65 hover:opacity-100'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingFolderId(null)}
                        className="rounded px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-950 hover:bg-white"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div
                  onClick={() => toggleCollapse(folder.id)}
                  className="group flex cursor-pointer items-center justify-between gap-1.5 rounded-lg px-2 py-1.5 text-zinc-200 transition-colors hover:bg-white/[0.05]"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    )}
                    {isCollapsed ? (
                      <Folder
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: folder.color }}
                      />
                    ) : (
                      <FolderOpen
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: folder.color }}
                      />
                    )}
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {folder.name}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                      {folderBoards.length}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      title={`Novo space em "${folder.name}"`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestNewBoard(folder.id);
                      }}
                      className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Renomear pasta"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditingFolder(folder);
                      }}
                      className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Excluir pasta (mantém os spaces)"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFolder(folder.id, folder.name);
                      }}
                      className="rounded p-1 text-zinc-400 hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}

              {!isCollapsed && (
                <div className="mt-0.5 space-y-0.5">
                  {folderBoards.length > 0 ? (
                    folderBoards.map((board) => renderBoardRow(board, true))
                  ) : (
                    <div className="flex items-center justify-between px-3 py-1.5 text-[11px] text-zinc-500">
                      <span>Pasta vazia</span>
                      <button
                        type="button"
                        onClick={() => onRequestNewBoard(folder.id)}
                        className="text-[10px] font-medium text-zinc-300 hover:text-white"
                      >
                        + Adicionar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Uncategorized / Root Boards */}
        {uncategorizedBoards.length > 0 && (
          <div className="space-y-0.5">
            {folders.length > 0 && (
              <div className="px-2 pt-1.5 pb-0.5 text-[10px] font-semibold tracking-wide text-zinc-500">
                Sem pasta ({uncategorizedBoards.length})
              </div>
            )}
            {uncategorizedBoards.map((board) => renderBoardRow(board, false))}
          </div>
        )}
      </div>
    </div>
  );
};
