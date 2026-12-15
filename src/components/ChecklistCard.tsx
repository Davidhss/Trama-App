import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Flag,
  ListChecks,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
} from 'lucide-react';
import { CanvasNode, CardTone, ChecklistItem, ChecklistPriority } from '../types';

export const CHECKLIST_THEME_PRESETS = [
  'Setup de Campanha',
  'Tracking & Pixel',
  'Landing Page / CRO',
  'Criativos & Copy',
  'Onboarding Cliente',
  'Lançamento',
  'Rotina Semanal',
  'Otimização',
];

const PRIORITY_CYCLE: (ChecklistPriority | undefined)[] = [
  undefined,
  'high',
  'medium',
  'low',
];

const PRIORITY_META: Record<
  ChecklistPriority,
  { label: string; dot: string; badge: string }
> = {
  high: {
    label: 'Alta',
    dot: 'bg-rose-400',
    badge: 'border-rose-500/30 bg-rose-500/12 text-rose-300',
  },
  medium: {
    label: 'Média',
    dot: 'bg-amber-400',
    badge: 'border-amber-500/30 bg-amber-500/12 text-amber-300',
  },
  low: {
    label: 'Baixa',
    dot: 'bg-sky-400',
    badge: 'border-sky-500/30 bg-sky-500/12 text-sky-300',
  },
};

const PROGRESS_BAR_FILL: Record<CardTone, string> = {
  blue: 'bg-blue-400',
  emerald: 'bg-emerald-400',
  violet: 'bg-violet-400',
  amber: 'bg-amber-400',
  cyan: 'bg-cyan-400',
  teal: 'bg-teal-400',
  orange: 'bg-orange-400',
  rose: 'bg-rose-400',
  slate: 'bg-zinc-300',
};

interface CardAccentLike {
  headerBorder: string;
  headerBg: string;
  icon: string;
  label: string;
  accentText: string;
  checkDone: string;
}

interface ChecklistCardProps {
  node: CanvasNode;
  selected: boolean;
  tone: CardTone;
  cardAccent: CardAccentLike;
  onUpdateNode: (nodeId: string, patch: Partial<CanvasNode>) => void;
  onStartResize?: (
    e: React.PointerEvent,
    node: CanvasNode,
    handle: 'se' | 'e' | 's'
  ) => void;
  onSelect: (nodeId: string, additive: boolean) => void;
}

function cleanTaskLine(raw: string): string {
  return raw
    .replace(/^\s*([-*•]|\d+[.)]|\[[ xX]?])\s+/, '')
    .trim();
}

export const ChecklistCard: React.FC<ChecklistCardProps> = ({
  node,
  selected,
  tone,
  cardAccent,
  onUpdateNode,
  onStartResize,
  onSelect,
}) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [themeDraft, setThemeDraft] = useState(node.checklistTheme ?? '');
  const addInputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(() => node.checklist ?? [], [node.checklist]);
  const totalCount = items.length;
  const doneCount = useMemo(() => items.filter((i) => i.done).length, [items]);
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const isAllDone = totalCount > 0 && doneCount === totalCount;
  const hideCompleted = Boolean(node.hideCompletedTasks);

  const visibleItems = useMemo(
    () => (hideCompleted ? items.filter((i) => !i.done) : items),
    [items, hideCompleted]
  );

  const updateItems = (next: ChecklistItem[]) => {
    onUpdateNode(node.id, { checklist: next });
  };

  const handleToggleItem = (itemId: string) => {
    updateItems(
      items.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item))
    );
  };

  const handleAddTask = () => {
    const clean = newTaskText.trim();
    if (!clean) return;
    const created: ChecklistItem = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: clean,
      done: false,
    };
    updateItems([...items, created]);
    setNewTaskText('');
    window.requestAnimationFrame(() => addInputRef.current?.focus());
  };

  const handleQuickAddPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData?.getData('text/plain') ?? '';
    if (!text.includes('\n')) return;
    const lines = text
      .split(/\r?\n/)
      .map(cleanTaskLine)
      .filter(Boolean);
    if (lines.length <= 1) return;
    e.preventDefault();
    const now = Date.now();
    const newItems: ChecklistItem[] = lines.map((line, i) => ({
      id: `chk-${now}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      text: line,
      done: false,
    }));
    updateItems([...items, ...newItems]);
    setNewTaskText('');
  };

  const handleCommitTaskEdit = () => {
    if (!editingTaskId) return;
    const clean = editingTaskText.trim();
    if (clean) {
      updateItems(
        items.map((item) =>
          item.id === editingTaskId ? { ...item, text: clean } : item
        )
      );
    }
    setEditingTaskId(null);
    setEditingTaskText('');
  };

  const handleCyclePriority = (itemId: string) => {
    updateItems(
      items.map((item) => {
        if (item.id !== itemId) return item;
        const idx = PRIORITY_CYCLE.indexOf(item.priority);
        const nextPriority = PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length];
        return { ...item, priority: nextPriority };
      })
    );
  };

  const handleMoveItem = (itemId: string, dir: -1 | 1) => {
    const idx = items.findIndex((i) => i.id === itemId);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateItems(copy);
  };

  const handleDeleteItem = (itemId: string) => {
    updateItems(items.filter((i) => i.id !== itemId));
  };

  const handleToggleAll = () => {
    const nextDone = !isAllDone;
    updateItems(items.map((i) => ({ ...i, done: nextDone })));
  };

  const handleClearCompleted = () => {
    updateItems(items.filter((i) => !i.done));
  };

  const commitTitle = () => {
    const clean = titleDraft.trim();
    onUpdateNode(node.id, { title: clean || 'Checklist' });
    setEditingTitle(false);
  };

  const commitTheme = (nextTheme?: string) => {
    const value = (nextTheme !== undefined ? nextTheme : themeDraft).trim();
    onUpdateNode(node.id, { checklistTheme: value });
    setThemeDraft(value);
    setThemePickerOpen(false);
  };

  const progressFillClass = isAllDone
    ? 'bg-emerald-400'
    : PROGRESS_BAR_FILL[tone] ?? 'bg-emerald-400';

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Header with Theme Chip & Live Completion Counter */}
      <div
        className={`flex items-center justify-between gap-2 border-b px-3.5 py-2.5 ${cardAccent.headerBorder} ${cardAccent.headerBg}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <ListChecks className={`h-3.5 w-3.5 shrink-0 ${cardAccent.icon}`} />
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setThemeDraft(node.checklistTheme ?? '');
              setThemePickerOpen((v) => !v);
            }}
            title="Definir ou alterar o tema do checklist"
            className={`inline-flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] font-semibold transition-colors hover:bg-white/[0.08] ${cardAccent.label}`}
          >
            <span className="truncate">
              {node.checklistTheme?.trim()
                ? node.checklistTheme
                : 'Definir tema...'}
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={`font-mono text-[11px] font-semibold tabular-nums ${
              isAllDone ? 'text-emerald-400' : 'text-zinc-300'
            }`}
          >
            {doneCount}/{totalCount}
          </span>
          {totalCount > 0 && (
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                isAllDone
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/[0.07] text-zinc-400'
              }`}
            >
              {percent}%
            </span>
          )}
        </div>
      </div>

      {/* Slim Progress Bar */}
      <div className="h-1 w-full bg-white/[0.05]">
        <div
          className={`h-full transition-all duration-300 ${progressFillClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Inline Theme Picker Popover Strip */}
      {themePickerOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="border-b border-white/[0.08] bg-[#111111] px-3 py-2.5"
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              value={themeDraft}
              onChange={(e) => setThemeDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTheme();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setThemePickerOpen(false);
                }
              }}
              placeholder="Digite o tema do checklist..."
              className="min-w-0 flex-1 rounded-md border border-white/15 bg-[#0b0b0b] px-2 py-1 text-[11px] text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => commitTheme()}
              className="rounded-md bg-zinc-100 px-2 py-1 text-[10.5px] font-semibold text-zinc-950 hover:bg-white"
            >
              OK
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {CHECKLIST_THEME_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => commitTheme(preset)}
                className={`rounded-md border px-1.5 py-0.5 text-[10px] transition-colors ${
                  node.checklistTheme === preset
                    ? 'border-white/30 bg-white/15 text-white'
                    : 'border-white/[0.07] bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-zinc-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Body */}
      <div className="p-3.5">
        {/* Editable Title */}
        {editingTitle ? (
          <input
            type="text"
            autoFocus
            value={titleDraft}
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitTitle();
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setEditingTitle(false);
                setTitleDraft(node.title);
              }
            }}
            className="w-full rounded-md border border-white/20 bg-[#0c0c0c] px-2 py-1 font-display text-sm font-semibold text-white focus:outline-none"
          />
        ) : (
          <h4
            onDoubleClick={(e) => {
              e.stopPropagation();
              setTitleDraft(node.title);
              setEditingTitle(true);
            }}
            title="Duplo clique para editar o título"
            className="font-display text-sm font-semibold leading-snug text-white"
          >
            {node.title}
          </h4>
        )}

        {node.description && (
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            {node.description}
          </p>
        )}

        {/* Tasks List */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-3 space-y-1"
        >
          {visibleItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] bg-white/[0.015] px-3 py-3 text-center text-[11px] text-zinc-500">
              {totalCount > 0 && hideCompleted
                ? 'Todas as tarefas pendentes foram concluídas!'
                : 'Nenhuma tarefa ainda. Adicione abaixo ou cole uma lista.'}
            </div>
          ) : (
            visibleItems.map((item) => {
              const isEditing = editingTaskId === item.id;
              const priorityInfo = item.priority ? PRIORITY_META[item.priority] : null;
              const fullIndex = items.findIndex((x) => x.id === item.id);

              return (
                <div
                  key={item.id}
                  className={`group/task flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors ${
                    item.done
                      ? 'bg-white/[0.015] hover:bg-white/[0.035]'
                      : 'bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  {/* Checkbox */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleItem(item.id);
                    }}
                    aria-label={item.done ? 'Desmarcar tarefa' : 'Concluir tarefa'}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      item.done
                        ? cardAccent.checkDone
                        : 'border-zinc-600 bg-transparent hover:border-zinc-300'
                    }`}
                  >
                    {item.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </button>

                  {/* Task Content */}
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingTaskText}
                        onChange={(e) => setEditingTaskText(e.target.value)}
                        onBlur={handleCommitTaskEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCommitTaskEdit();
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            setEditingTaskId(null);
                          }
                        }}
                        className="w-full rounded border border-white/20 bg-[#0b0b0b] px-1.5 py-0.5 text-xs text-white focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTaskId(item.id);
                          setEditingTaskText(item.text);
                        }}
                        title="Clique para editar esta tarefa"
                        className={`block w-full text-left text-xs leading-snug break-words ${
                          item.done
                            ? 'text-zinc-500 line-through'
                            : 'text-zinc-100'
                        }`}
                      >
                        {item.text}
                      </button>
                    )}

                    {(priorityInfo || item.tag || item.dueDate) && !isEditing && (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {priorityInfo && (
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9.5px] font-medium ${priorityInfo.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${priorityInfo.dot}`}
                            />
                            {priorityInfo.label}
                          </span>
                        )}
                        {item.tag && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9.5px] text-zinc-400">
                            <Tag className="h-2.5 w-2.5" />
                            {item.tag}
                          </span>
                        )}
                        {item.dueDate && (
                          <span className="font-mono text-[9.5px] text-zinc-500 tabular-nums">
                            {item.dueDate}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Hover Actions (Priority / Move / Delete) */}
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/task:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCyclePriority(item.id);
                        }}
                        title={
                          priorityInfo
                            ? `Prioridade: ${priorityInfo.label} (clique para alternar)`
                            : 'Definir prioridade'
                        }
                        className="flex h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-amber-300"
                      >
                        <Flag className="h-3 w-3" />
                      </button>
                      {items.length > 1 && (
                        <>
                          <button
                            type="button"
                            disabled={fullIndex <= 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveItem(item.id, -1);
                            }}
                            title="Mover para cima"
                            className="flex h-5 w-4 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200 disabled:opacity-30"
                          >
                            <ChevronUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={fullIndex >= items.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveItem(item.id, 1);
                            }}
                            title="Mover para baixo"
                            className="flex h-5 w-4 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200 disabled:opacity-30"
                          >
                            <ChevronDown className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteItem(item.id);
                        }}
                        title="Remover tarefa"
                        className="flex h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Inline Quick-Add Task Input */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-2.5 flex items-center gap-1.5"
        >
          <input
            ref={addInputRef}
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            onPaste={handleQuickAddPaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTask();
              }
            }}
            placeholder="+ Nova tarefa (Enter ou cole uma lista)..."
            className="min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#0c0c0c] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/25 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddTask}
            disabled={!newTaskText.trim()}
            title="Adicionar tarefa"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.05] text-zinc-200 transition-colors hover:bg-white/[0.12] hover:text-white disabled:opacity-35"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Utility Footer */}
        {totalCount > 0 && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-[10.5px] text-zinc-500"
          >
            <button
              type="button"
              onClick={handleToggleAll}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
            >
              {isAllDone ? (
                <>
                  <RotateCcw className="h-3 w-3" />
                  Desmarcar
                </>
              ) : (
                <>
                  <CheckCheck className="h-3 w-3" />
                  Concluir tudo
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              {doneCount > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNode(node.id, {
                        hideCompletedTasks: !hideCompleted,
                      })
                    }
                    title={
                      hideCompleted
                        ? 'Mostrar tarefas concluídas'
                        : 'Ocultar tarefas concluídas'
                    }
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100"
                  >
                    {hideCompleted ? (
                      <>
                        <Eye className="h-3 w-3" />
                        Mostrar ({doneCount})
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" />
                        Ocultar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearCompleted}
                    title="Remover todas as tarefas concluídas"
                    className="rounded px-1.5 py-0.5 text-zinc-500 transition-colors hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    Limpar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right-Edge Width Resize Handle */}
      {onStartResize && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            onSelect(node.id, false);
            onStartResize(e, node, 'e');
          }}
          title="Arraste para ajustar a largura do checklist"
          className={`absolute top-1/2 -right-1.5 z-30 flex h-8 w-3 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border border-white/20 bg-[#1a1a1a] shadow-lg transition-opacity ${
            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <span className="h-3.5 w-0.5 rounded-full bg-zinc-400" />
        </div>
      )}
    </div>
  );
};
