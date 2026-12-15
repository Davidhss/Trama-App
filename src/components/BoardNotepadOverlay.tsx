import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  CheckSquare,
  Copy,
  Download,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minus,
  NotebookPen,
  PanelRight,
  Plus,
  Quote,
  Sparkles,
  Square,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { BoardNotePage, BoardNotepad, NoteBlock, NoteBlockType } from '../types';

interface BoardNotepadOverlayProps {
  open: boolean;
  boardId: string;
  boardName: string;
  folderName?: string | null;
  notepad: BoardNotepad | null;
  saveState: 'idle' | 'saving' | 'saved';
  onSavePages: (boardId: string, pages: BoardNotePage[], options?: { immediate?: boolean }) => void;
  onFlushSave: (boardId?: string) => void;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

type NotepadViewMode = 'full' | 'side';
type StarterTemplateId = 'meeting' | 'briefing' | 'copy' | 'action_plan';

const MAX_PAGES = 20;
const MAX_BLOCKS = 120;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyBlock(type: NoteBlockType = 'paragraph', text = ''): NoteBlock {
  return {
    id: makeId('blk'),
    type,
    text,
    ...(type === 'todo' ? { checked: false } : {}),
    ...(type === 'callout' ? { tone: 'blue' as const } : {}),
  };
}

function createDefaultPage(boardName: string): BoardNotePage {
  return {
    id: makeId('page'),
    title: `Notas — ${boardName}`,
    blocks: [createEmptyBlock('paragraph', '')],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

function buildStarterTemplate(
  templateId: StarterTemplateId,
  boardName: string
): { title: string; blocks: NoteBlock[] } {
  const todayFormatted = new Date().toLocaleDateString('pt-BR');
  switch (templateId) {
    case 'meeting':
      return {
        title: `Ata de Reunião — ${todayFormatted}`,
        blocks: [
          createEmptyBlock('callout', `Cliente: ${boardName} · Participantes: `),
          createEmptyBlock('h2', '1. Principais pontos discutidos'),
          createEmptyBlock('bullet', 'Resumo do desempenho atual das campanhas e metas do período'),
          createEmptyBlock('bullet', 'Ajustes de oferta, público ou criativos solicitados'),
          createEmptyBlock('h2', '2. Decisões alinhadas'),
          createEmptyBlock('paragraph', ''),
          createEmptyBlock('h2', '3. Próximos passos'),
          createEmptyBlock('todo', 'Atualizar estrutura do funil na lousa'),
          createEmptyBlock('todo', 'Subir novos criativos para teste'),
          createEmptyBlock('todo', 'Revisar métricas e enviar relatório'),
        ],
      };
    case 'briefing':
      return {
        title: `Briefing — ${boardName}`,
        blocks: [
          createEmptyBlock('h2', 'Negócio & Oferta Principal'),
          createEmptyBlock('paragraph', 'Produto/serviço, ticket médio, diferencial e promessa central:'),
          createEmptyBlock('h2', 'Público-Alvo & Dores'),
          createEmptyBlock('bullet', 'Quem compra hoje (perfil, momento e objeções mais comuns):'),
          createEmptyBlock('bullet', 'O que faz o cliente decidir fechar:'),
          createEmptyBlock('h2', 'Verba, Canais & Meta'),
          createEmptyBlock('bullet', 'Verba mensal prevista e canal principal (Meta, Google, WhatsApp):'),
          createEmptyBlock('bullet', 'Meta de CPL, CPA ou faturamento:'),
          createEmptyBlock('h2', 'Observações & Restrições da Marca'),
          createEmptyBlock('paragraph', ''),
        ],
      };
    case 'copy':
      return {
        title: `Roteiro & Copy — ${boardName}`,
        blocks: [
          createEmptyBlock('callout', 'Ângulo principal do criativo ou campanha: '),
          createEmptyBlock('h2', 'Gancho (0–3s / Headline)'),
          createEmptyBlock('quote', 'Escreva aqui a frase de abertura que interrompe a rolagem...'),
          createEmptyBlock('h2', 'Desenvolvimento & Prova'),
          createEmptyBlock('bullet', 'Dor específica que o público reconhece na hora'),
          createEmptyBlock('bullet', 'Mecanismo ou prova concreta que gera confiança'),
          createEmptyBlock('h2', 'Oferta & Chamada para Ação (CTA)'),
          createEmptyBlock('paragraph', ''),
        ],
      };
    case 'action_plan':
    default:
      return {
        title: `Plano de Ação — ${boardName}`,
        blocks: [
          createEmptyBlock('h2', 'Prioridades desta semana'),
          createEmptyBlock('todo', 'Revisar campanhas com CPA acima da meta'),
          createEmptyBlock('todo', 'Produzir 3 novas variações de gancho'),
          createEmptyBlock('todo', 'Validar velocidade e conversão da página / WhatsApp'),
          createEmptyBlock('divider', ''),
          createEmptyBlock('h2', 'Ideias e testes futuros'),
          createEmptyBlock('bullet', ''),
        ],
      };
  }
}

function pageToMarkdown(page: BoardNotePage): string {
  const lines: string[] = [];
  if (page.title.trim()) {
    lines.push(`# ${page.title.trim()}`, '');
  }
  let numCounter = 0;
  for (const block of page.blocks) {
    if (block.type === 'numbered') {
      numCounter += 1;
    } else {
      numCounter = 0;
    }
    const rawText = block.text ?? '';
    const formatted =
      block.bold && block.italic
        ? `***${rawText}***`
        : block.bold
          ? `**${rawText}**`
          : block.italic
            ? `*${rawText}*`
            : rawText;

    switch (block.type) {
      case 'h1':
        lines.push(`# ${rawText}`);
        break;
      case 'h2':
        lines.push(`## ${rawText}`);
        break;
      case 'h3':
        lines.push(`### ${rawText}`);
        break;
      case 'bullet':
        lines.push(`- ${formatted}`);
        break;
      case 'numbered':
        lines.push(`${numCounter}. ${formatted}`);
        break;
      case 'todo':
        lines.push(`- [${block.checked ? 'x' : ' '}] ${formatted}`);
        break;
      case 'quote':
        lines.push(`> ${formatted}`);
        break;
      case 'callout':
        lines.push(`> **Nota:** ${formatted}`);
        break;
      case 'divider':
        lines.push('---');
        break;
      default:
        lines.push(formatted);
        break;
    }
  }
  return lines.join('\n').trim() + '\n';
}

function isPageEffectivelyEmpty(page: BoardNotePage): boolean {
  return page.blocks.every(
    (b) => b.type === 'paragraph' && b.text.trim().length === 0
  );
}

const CALLOUT_TONE_CLASSES: Record<
  NonNullable<NoteBlock['tone']>,
  { box: string; dot: string; label: string }
> = {
  default: {
    box: 'border-white/[0.1] bg-white/[0.03] text-zinc-200',
    dot: 'bg-zinc-400',
    label: 'Neutro',
  },
  blue: {
    box: 'border-[#FFD43B]/30 bg-[#FFD43B]/[0.08] text-zinc-100',
    dot: 'bg-[#FFD43B]',
    label: 'Azul',
  },
  amber: {
    box: 'border-amber-400/25 bg-amber-500/[0.08] text-amber-50',
    dot: 'bg-amber-400',
    label: 'Âmbar',
  },
  emerald: {
    box: 'border-emerald-400/25 bg-emerald-500/[0.08] text-emerald-50',
    dot: 'bg-emerald-400',
    label: 'Verde',
  },
  rose: {
    box: 'border-rose-400/25 bg-rose-500/[0.08] text-rose-50',
    dot: 'bg-rose-400',
    label: 'Rosa',
  },
};

interface AutoGrowTextareaProps {
  value: string;
  placeholder: string;
  className: string;
  inputRef: (el: HTMLTextAreaElement | null) => void;
  onChange: (value: string) => void;
  onFocus: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

const AutoGrowTextarea: React.FC<AutoGrowTextareaProps> = ({
  value,
  placeholder,
  className,
  inputRef,
  onChange,
  onFocus,
  onKeyDown,
}) => {
  const localRef = useRef<HTMLTextAreaElement | null>(null);

  const resize = useCallback(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.max(el.scrollHeight, 24)}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [value, className, resize]);

  useEffect(() => {
    const handleWindowResize = () => resize();
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, [resize]);

  return (
    <textarea
      ref={(el) => {
        localRef.current = el;
        inputRef(el);
      }}
      rows={1}
      value={value}
      placeholder={placeholder}
      onFocus={onFocus}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      className={`w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-zinc-600 ${className}`}
    />
  );
};

export const BoardNotepadOverlay: React.FC<BoardNotepadOverlayProps> = ({
  open,
  boardId,
  boardName,
  folderName,
  notepad,
  saveState,
  onSavePages,
  onFlushSave,
  onClose,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<NotepadViewMode>('full');
  const [activePageId, setActivePageId] = useState<string>('');
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null);
  const [confirmDeletePageId, setConfirmDeletePageId] = useState<string | null>(null);
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  // Local draft fallback when the board has never had a note persisted yet
  const [draftPage, setDraftPage] = useState<BoardNotePage>(() => createDefaultPage(boardName));

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const prevBoardIdRef = useRef<string>(boardId);

  // Reset local empty draft when switching boards, and flush previous board's pending save
  useEffect(() => {
    if (prevBoardIdRef.current !== boardId) {
      onFlushSave(prevBoardIdRef.current);
      prevBoardIdRef.current = boardId;
      setDraftPage(createDefaultPage(boardName));
      setActivePageId('');
      setFocusedBlockId(null);
      setConfirmDeletePageId(null);
    }
  }, [boardId, boardName, onFlushSave]);

  // Flush pending save whenever the overlay closes or unmounts
  useEffect(() => {
    if (!open) {
      onFlushSave(boardId);
    }
  }, [open, boardId, onFlushSave]);

  useEffect(() => {
    return () => {
      onFlushSave(boardId);
    };
  }, [boardId, onFlushSave]);

  const pages: BoardNotePage[] = useMemo(() => {
    if (notepad && notepad.pages.length > 0) {
      return notepad.pages;
    }
    return [draftPage];
  }, [notepad, draftPage]);

  const activePage = useMemo(() => {
    return pages.find((p) => p.id === activePageId) ?? pages[0];
  }, [pages, activePageId]);

  useEffect(() => {
    if (activePage && activePage.id !== activePageId) {
      setActivePageId(activePage.id);
    }
  }, [activePage, activePageId]);

  const focusedBlock = useMemo(() => {
    if (!activePage) return null;
    return (
      activePage.blocks.find((b) => b.id === focusedBlockId) ??
      activePage.blocks[0] ??
      null
    );
  }, [activePage, focusedBlockId]);

  const commitPages = useCallback(
    (nextPages: BoardNotePage[], options?: { immediate?: boolean }) => {
      if (!notepad && nextPages.length === 1) {
        setDraftPage(nextPages[0]);
      }
      onSavePages(boardId, nextPages, options);
    },
    [boardId, notepad, onSavePages]
  );

  const updateActivePage = useCallback(
    (updater: (page: BoardNotePage) => BoardNotePage, options?: { immediate?: boolean }) => {
      if (!activePage) return;
      const today = new Date().toISOString().slice(0, 10);
      const nextPages = pages.map((p) =>
        p.id === activePage.id ? { ...updater(p), updatedAt: today } : p
      );
      commitPages(nextPages, options);
    },
    [activePage, pages, commitPages]
  );

  const focusBlockAt = useCallback((blockId: string, caretPos?: 'start' | 'end' | number) => {
    setFocusedBlockId(blockId);
    window.requestAnimationFrame(() => {
      const el = textareaRefs.current[blockId];
      if (!el) return;
      el.focus();
      const pos =
        caretPos === 'start'
          ? 0
          : caretPos === 'end' || caretPos === undefined
            ? el.value.length
            : Math.min(el.value.length, Math.max(0, caretPos));
      el.setSelectionRange(pos, pos);
    });
  }, []);

  const handleAddPage = () => {
    if (pages.length >= MAX_PAGES) {
      onNotify?.(`Limite de ${MAX_PAGES} páginas de notas por lousa atingido.`);
      return;
    }
    const newPage: BoardNotePage = {
      id: makeId('page'),
      title: `Nova nota ${pages.length + 1}`,
      blocks: [createEmptyBlock('paragraph', '')],
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const nextPages = [...pages, newPage];
    commitPages(nextPages, { immediate: true });
    setActivePageId(newPage.id);
    setConfirmDeletePageId(null);
    focusBlockAt(newPage.blocks[0].id, 'start');
  };

  const handleDeletePage = (pageId: string) => {
    if (pages.length <= 1) return;
    const remaining = pages.filter((p) => p.id !== pageId);
    commitPages(remaining, { immediate: true });
    setConfirmDeletePageId(null);
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
    }
    onNotify?.('Página de notas removida.');
  };

  const handleApplyStarterTemplate = (templateId: StarterTemplateId) => {
    const tpl = buildStarterTemplate(templateId, boardName);
    updateActivePage(
      (page) => ({
        ...page,
        title: tpl.title,
        blocks: tpl.blocks,
      }),
      { immediate: true }
    );
    if (tpl.blocks[0]) {
      focusBlockAt(tpl.blocks[0].id, 'end');
    }
  };

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<NoteBlock>) => {
      updateActivePage((page) => ({
        ...page,
        blocks: page.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
      }));
    },
    [updateActivePage]
  );

  const handleBlockTextChange = (block: NoteBlock, nextText: string) => {
    // Live Markdown shortcuts at the beginning of a paragraph
    if (block.type === 'paragraph') {
      const shortcuts: Array<{ prefix: string; type: NoteBlockType }> = [
        { prefix: '# ', type: 'h1' },
        { prefix: '## ', type: 'h2' },
        { prefix: '### ', type: 'h3' },
        { prefix: '- ', type: 'bullet' },
        { prefix: '* ', type: 'bullet' },
        { prefix: '1. ', type: 'numbered' },
        { prefix: '[] ', type: 'todo' },
        { prefix: '[ ] ', type: 'todo' },
        { prefix: '> ', type: 'quote' },
      ];
      for (const sc of shortcuts) {
        if (nextText.startsWith(sc.prefix)) {
          const rest = nextText.slice(sc.prefix.length);
          updateBlock(block.id, {
            type: sc.type,
            text: rest,
            ...(sc.type === 'todo' ? { checked: false } : {}),
          });
          focusBlockAt(block.id, 0);
          return;
        }
      }
      if (nextText === '---') {
        const idx = activePage.blocks.findIndex((b) => b.id === block.id);
        const nextPara = createEmptyBlock('paragraph', '');
        updateActivePage((page) => {
          const nextBlocks = [...page.blocks];
          nextBlocks[idx] = { ...block, type: 'divider', text: '' };
          if (nextBlocks.length < MAX_BLOCKS) {
            nextBlocks.splice(idx + 1, 0, nextPara);
          }
          return { ...page, blocks: nextBlocks };
        });
        focusBlockAt(nextPara.id, 'start');
        return;
      }
    }

    updateBlock(block.id, { text: nextText });
  };

  const insertBlockAfter = (afterIndex: number, type: NoteBlockType = 'paragraph', text = '') => {
    if (activePage.blocks.length >= MAX_BLOCKS) {
      onNotify?.(`Limite de ${MAX_BLOCKS} blocos nesta página atingido.`);
      return null;
    }
    const created = createEmptyBlock(type, text);
    updateActivePage((page) => {
      const nextBlocks = [...page.blocks];
      nextBlocks.splice(afterIndex + 1, 0, created);
      return { ...page, blocks: nextBlocks };
    });
    if (type !== 'divider') {
      focusBlockAt(created.id, 'start');
    } else {
      const followUp = createEmptyBlock('paragraph', '');
      updateActivePage((page) => {
        const nextBlocks = [...page.blocks];
        const divIdx = nextBlocks.findIndex((b) => b.id === created.id);
        if (divIdx >= 0 && nextBlocks.length < MAX_BLOCKS) {
          nextBlocks.splice(divIdx + 1, 0, followUp);
        }
        return { ...page, blocks: nextBlocks };
      });
      focusBlockAt(followUp.id, 'start');
    }
    return created;
  };

  const removeBlock = (blockId: string) => {
    const idx = activePage.blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    if (activePage.blocks.length === 1) {
      const reset = createEmptyBlock('paragraph', '');
      updateActivePage((page) => ({ ...page, blocks: [reset] }));
      focusBlockAt(reset.id, 'start');
      return;
    }
    const prevBlock = activePage.blocks[idx - 1] ?? activePage.blocks[idx + 1];
    updateActivePage((page) => ({
      ...page,
      blocks: page.blocks.filter((b) => b.id !== blockId),
    }));
    if (prevBlock && prevBlock.type !== 'divider') {
      focusBlockAt(prevBlock.id, 'end');
    }
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= activePage.blocks.length) return;
    updateActivePage((page) => {
      const nextBlocks = [...page.blocks];
      const [moved] = nextBlocks.splice(index, 1);
      nextBlocks.splice(target, 0, moved);
      return { ...page, blocks: nextBlocks };
    });
  };

  const handleBlockKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    block: NoteBlock,
    index: number
  ) => {
    const el = e.currentTarget;
    const selStart = el.selectionStart ?? 0;
    const selEnd = el.selectionEnd ?? 0;

    // Enter splits into a new block (Shift+Enter inserts a soft newline inside the block)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();

      // Empty list/todo/quote/heading reverts cleanly to paragraph on Enter
      if (
        block.text.trim() === '' &&
        block.type !== 'paragraph' &&
        block.type !== 'divider'
      ) {
        updateBlock(block.id, { type: 'paragraph', checked: undefined });
        focusBlockAt(block.id, 'start');
        return;
      }

      if (activePage.blocks.length >= MAX_BLOCKS) {
        onNotify?.(`Limite de ${MAX_BLOCKS} blocos nesta página atingido.`);
        return;
      }

      const before = block.text.slice(0, selStart);
      const after = block.text.slice(selEnd);
      const nextType: NoteBlockType =
        block.type === 'bullet' || block.type === 'numbered' || block.type === 'todo'
          ? block.type
          : 'paragraph';
      const created = createEmptyBlock(nextType, after);

      updateActivePage((page) => {
        const nextBlocks = [...page.blocks];
        nextBlocks[index] = { ...block, text: before };
        nextBlocks.splice(index + 1, 0, created);
        return { ...page, blocks: nextBlocks };
      });
      focusBlockAt(created.id, 'start');
      return;
    }

    // Backspace at caret 0: unwrap formatting OR merge with previous block
    if (e.key === 'Backspace' && selStart === 0 && selEnd === 0) {
      if (block.type !== 'paragraph') {
        e.preventDefault();
        updateBlock(block.id, { type: 'paragraph', checked: undefined });
        focusBlockAt(block.id, 'start');
        return;
      }
      if (index > 0) {
        e.preventDefault();
        const prev = activePage.blocks[index - 1];
        if (prev.type === 'divider') {
          updateActivePage((page) => ({
            ...page,
            blocks: page.blocks.filter((_, i) => i !== index - 1),
          }));
          focusBlockAt(block.id, 'start');
          return;
        }
        const joinOffset = prev.text.length;
        updateActivePage((page) => {
          const nextBlocks = [...page.blocks];
          nextBlocks[index - 1] = { ...prev, text: `${prev.text}${block.text}` };
          nextBlocks.splice(index, 1);
          return { ...page, blocks: nextBlocks };
        });
        focusBlockAt(prev.id, joinOffset);
      }
      return;
    }

    // ArrowUp / ArrowDown navigation between blocks
    if (e.key === 'ArrowUp' && selStart === 0 && selEnd === 0 && index > 0) {
      for (let i = index - 1; i >= 0; i--) {
        if (activePage.blocks[i].type !== 'divider') {
          e.preventDefault();
          focusBlockAt(activePage.blocks[i].id, 'end');
          return;
        }
      }
    }
    if (
      e.key === 'ArrowDown' &&
      selStart === el.value.length &&
      selEnd === el.value.length &&
      index < activePage.blocks.length - 1
    ) {
      for (let i = index + 1; i < activePage.blocks.length; i++) {
        if (activePage.blocks[i].type !== 'divider') {
          e.preventDefault();
          focusBlockAt(activePage.blocks[i].id, 'start');
          return;
        }
      }
    }
  };

  const applyToolbarBlockType = (nextType: NoteBlockType) => {
    if (!focusedBlock) return;
    if (nextType === 'divider') {
      const idx = activePage.blocks.findIndex((b) => b.id === focusedBlock.id);
      insertBlockAfter(idx >= 0 ? idx : activePage.blocks.length - 1, 'divider');
      return;
    }
    updateBlock(focusedBlock.id, {
      type: nextType,
      ...(nextType === 'todo' ? { checked: Boolean(focusedBlock.checked) } : { checked: undefined }),
      ...(nextType === 'callout' && !focusedBlock.tone ? { tone: 'blue' } : {}),
    });
    focusBlockAt(focusedBlock.id, 'end');
  };

  const handleCopyMarkdown = () => {
    const md = pageToMarkdown(activePage);
    void navigator.clipboard.writeText(md).then(() => {
      setCopiedJustNow(true);
      onNotify?.('Notas copiadas para a área de transferência.');
      window.setTimeout(() => setCopiedJustNow(false), 1800);
    });
  };

  const handleDownloadMarkdown = () => {
    const md = pageToMarkdown(activePage);
    const slug = (activePage.title || boardName || 'notas')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'notas'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Arquivo .md baixado.');
  };

  const handleClickEmptyBottom = () => {
    const last = activePage.blocks[activePage.blocks.length - 1];
    if (!last || last.type === 'divider') {
      insertBlockAfter(activePage.blocks.length - 1, 'paragraph', '');
    } else {
      focusBlockAt(last.id, 'end');
    }
  };

  // Word & character counts
  const { wordCount, charCount } = useMemo(() => {
    if (!activePage) return { wordCount: 0, charCount: 0 };
    const fullText = activePage.blocks.map((b) => b.text).join(' ').trim();
    const words = fullText ? fullText.split(/\s+/).length : 0;
    const chars = activePage.blocks.reduce((sum, b) => sum + b.text.length, 0);
    return { wordCount: words, charCount: chars };
  }, [activePage]);

  if (!open || !activePage) return null;

  // Compute numbered list indices cleanly
  const numberedIndices: Record<string, number> = {};
  let currentNum = 0;
  for (const b of activePage.blocks) {
    if (b.type === 'numbered') {
      currentNum += 1;
      numberedIndices[b.id] = currentNum;
    } else {
      currentNum = 0;
    }
  }

  const showStarterTemplates = isPageEffectivelyEmpty(activePage);

  const toolbarBlockButtons: Array<{
    type: NoteBlockType;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { type: 'paragraph', label: 'Texto normal', Icon: Type },
    { type: 'h1', label: 'Título grande (H1)', Icon: Heading1 },
    { type: 'h2', label: 'Subtítulo (H2)', Icon: Heading2 },
    { type: 'h3', label: 'Seção (H3)', Icon: Heading3 },
    { type: 'bullet', label: 'Lista com marcadores', Icon: List },
    { type: 'numbered', label: 'Lista numerada', Icon: ListOrdered },
    { type: 'todo', label: 'Checklist', Icon: CheckSquare },
    { type: 'quote', label: 'Citação', Icon: Quote },
    { type: 'callout', label: 'Bloco de destaque', Icon: Sparkles },
    { type: 'divider', label: 'Inserir linha divisória', Icon: Minus },
  ];

  const isSide = viewMode === 'side';

  return (
    <div
      className={
        isSide
          ? 'fixed top-[60px] right-3 bottom-3 z-[35] flex w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0d0d0d]/98 shadow-2xl backdrop-blur-xl sm:w-[490px] lg:w-[560px]'
          : 'fixed inset-0 z-[45] flex flex-col bg-[#0b0b0b]'
      }
      role="dialog"
      aria-label={`Notas de ${boardName}`}
    >
      {/* TOP BAR */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#131313] px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FFD43B]/15 text-[#FFE08A]">
            <NotebookPen className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
              {folderName && (
                <>
                  <span className="hidden max-w-[110px] truncate text-zinc-400 sm:inline">
                    {folderName}
                  </span>
                  <span className="hidden text-zinc-600 sm:inline">/</span>
                </>
              )}
              <span className="truncate">{boardName}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
              <span>Notas da lousa</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {wordCount} {wordCount === 1 ? 'palavra' : 'palavras'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {saveState === 'saving'
                  ? 'Salvando...'
                  : saveState === 'saved' || notepad
                    ? 'Salvo na nuvem'
                    : 'Pronto para escrever'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Copy Markdown */}
          <button
            type="button"
            onClick={handleCopyMarkdown}
            title="Copiar texto formatado"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
          >
            {copiedJustNow ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{copiedJustNow ? 'Copiado' : 'Copiar'}</span>
          </button>

          {/* Download .md */}
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            title="Baixar notas em arquivo Markdown (.md)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">.md</span>
          </button>

          {/* Switch Full Page <-> Side Panel */}
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'full' ? 'side' : 'full'))}
            title={
              isSide
                ? 'Expandir para página cheia (modo Docs)'
                : 'Fixar na lateral para ver a lousa enquanto anota'
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
          >
            {isSide ? (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tela cheia</span>
              </>
            ) : (
              <>
                <PanelRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lado a lado</span>
              </>
            )}
          </button>

          {/* Close / Return to Canvas */}
          <button
            type="button"
            onClick={() => {
              onFlushSave(boardId);
              onClose();
            }}
            title="Voltar para a lousa"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-100 px-3 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            <span>{isSide ? 'Fechar' : 'Voltar à lousa'}</span>
          </button>
        </div>
      </div>

      {/* PAGE TABS STRIP (allows multiple clean docs inside the same board without folder clutter) */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-white/[0.06] bg-[#0f0f0f] px-4 py-1.5 sm:px-6">
        {pages.map((page) => {
          const isActive = page.id === activePage.id;
          const isConfirmingDelete = confirmDeletePageId === page.id;
          return (
            <div
              key={page.id}
              className={`group flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs transition-colors ${
                isActive
                  ? 'bg-white/[0.09] font-medium text-white'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActivePageId(page.id);
                  setConfirmDeletePageId(null);
                  setFocusedBlockId(page.blocks[0]?.id ?? null);
                }}
                className="flex max-w-[160px] items-center gap-1.5 truncate text-left"
              >
                <FileText className="h-3 w-3 shrink-0 text-zinc-500" />
                <span className="truncate">{page.title.trim() || 'Sem título'}</span>
              </button>

              {pages.length > 1 &&
                (isConfirmingDelete ? (
                  <span className="ml-1 flex items-center gap-1 text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => handleDeletePage(page.id)}
                      className="font-semibold text-rose-400 hover:underline"
                    >
                      Apagar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePageId(null)}
                      className="text-zinc-500 hover:text-zinc-300"
                    >
                      Não
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePageId(page.id)}
                    title="Remover página"
                    aria-label={`Remover página ${page.title}`}
                    className="ml-0.5 rounded p-0.5 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/[0.08] hover:text-rose-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ))}
            </div>
          );
        })}

        {pages.length < MAX_PAGES && (
          <button
            type="button"
            onClick={handleAddPage}
            title="Criar nova página de notas nesta lousa"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova página</span>
          </button>
        )}
      </div>

      {/* DOCS FORMATTING TOOLBAR */}
      <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-white/[0.06] bg-[#121212] px-4 py-1.5 sm:px-6">
        <div className="flex items-center gap-0.5">
          {toolbarBlockButtons.map(({ type, label, Icon }) => {
            const active = focusedBlock?.type === type && type !== 'divider';
            return (
              <button
                key={type}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyToolbarBlockType(type)}
                title={label}
                aria-label={label}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  active
                    ? 'bg-[#FFD43B]/20 text-[#FFE08A]'
                    : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        <div className="mx-1 h-4 w-px bg-white/[0.09]" />

        {/* Inline Bold / Italic */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={!focusedBlock || focusedBlock.type === 'divider'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              focusedBlock && updateBlock(focusedBlock.id, { bold: !focusedBlock.bold })
            }
            title="Negrito no bloco selecionado"
            aria-label="Negrito"
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-35 ${
              focusedBlock?.bold
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
            }`}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!focusedBlock || focusedBlock.type === 'divider'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              focusedBlock && updateBlock(focusedBlock.id, { italic: !focusedBlock.italic })
            }
            title="Itálico no bloco selecionado"
            aria-label="Itálico"
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-35 ${
              focusedBlock?.italic
                ? 'bg-white/[0.12] text-white'
                : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
            }`}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mx-1 h-4 w-px bg-white/[0.09]" />

        {/* Alignment */}
        <div className="flex items-center gap-0.5">
          {(
            [
              { value: 'left', label: 'Alinhar à esquerda', Icon: AlignLeft },
              { value: 'center', label: 'Centralizar', Icon: AlignCenter },
              { value: 'right', label: 'Alinhar à direita', Icon: AlignRight },
            ] as const
          ).map(({ value, label, Icon }) => {
            const active = (focusedBlock?.align ?? 'left') === value;
            return (
              <button
                key={value}
                type="button"
                disabled={!focusedBlock || focusedBlock.type === 'divider'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() =>
                  focusedBlock &&
                  updateBlock(focusedBlock.id, { align: value === 'left' ? undefined : value })
                }
                title={label}
                aria-label={label}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors disabled:opacity-35 ${
                  active
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        {/* Callout tone selector (only when a callout block is focused) */}
        {focusedBlock?.type === 'callout' && (
          <>
            <div className="mx-1 h-4 w-px bg-white/[0.09]" />
            <div className="flex items-center gap-1">
              {(Object.keys(CALLOUT_TONE_CLASSES) as Array<NonNullable<NoteBlock['tone']>>).map(
                (tone) => (
                  <button
                    key={tone}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => updateBlock(focusedBlock.id, { tone })}
                    title={`Cor do destaque: ${CALLOUT_TONE_CLASSES[tone].label}`}
                    className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                      (focusedBlock.tone ?? 'blue') === tone
                        ? 'bg-white/[0.14]'
                        : 'hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${CALLOUT_TONE_CLASSES[tone].dot}`} />
                  </button>
                )
              )}
            </div>
          </>
        )}

        <div className="ml-auto hidden items-center gap-2 text-[11px] text-zinc-500 xl:flex">
          <span>Atalhos:</span>
          <span className="font-mono text-zinc-400"># título</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-zinc-400">- lista</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-zinc-400">[] tarefa</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-zinc-400">&gt; citação</span>
        </div>
      </div>

      {/* SCROLLABLE DOCUMENT SHEET */}
      <div className="flex-1 overflow-y-auto px-3 py-6 sm:px-6 sm:py-10">
        <div
          className={`mx-auto min-h-[calc(100%-16px)] rounded-2xl border border-white/[0.07] bg-[#151515] shadow-2xl ${
            isSide ? 'max-w-none px-6 py-7 sm:px-8' : 'max-w-3xl px-6 py-10 sm:px-14 sm:py-12'
          }`}
        >
          {/* Document Title */}
          <input
            type="text"
            value={activePage.title}
            maxLength={160}
            onChange={(e) =>
              updateActivePage((page) => ({ ...page, title: e.target.value }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const first = activePage.blocks[0];
                if (first && first.type !== 'divider') {
                  focusBlockAt(first.id, 'start');
                }
              }
            }}
            placeholder="Título da página..."
            className="w-full bg-transparent font-display text-2xl font-bold tracking-tight text-white outline-none placeholder:text-zinc-600 sm:text-3xl"
          />

          <div className="mt-2 mb-6 flex items-center gap-2 border-b border-white/[0.06] pb-4 text-xs text-zinc-500">
            <span>{boardName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {charCount} {charCount === 1 ? 'caractere' : 'caracteres'}
            </span>
            {activePage.updatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>Atualizado em {activePage.updatedAt}</span>
              </>
            )}
          </div>

          {/* Interactive Blocks List */}
          <div className="space-y-1.5">
            {activePage.blocks.map((block, index) => {
              const alignClass =
                block.align === 'center'
                  ? 'text-center'
                  : block.align === 'right'
                    ? 'text-right'
                    : 'text-left';

              const weightClass = block.bold ? 'font-semibold' : '';
              const italicClass = block.italic ? 'italic' : '';

              let typeClass = 'text-[15px] leading-relaxed text-zinc-200';
              let placeholder =
                index === 0
                  ? 'Comece a escrever suas anotações, briefing, ideias ou digite "# " para título...'
                  : 'Escreva aqui...';

              if (block.type === 'h1') {
                typeClass = 'pt-3 pb-1 font-display text-2xl font-bold tracking-tight text-white';
                placeholder = 'Título 1';
              } else if (block.type === 'h2') {
                typeClass = 'pt-2.5 pb-0.5 font-display text-lg font-semibold tracking-tight text-zinc-100';
                placeholder = 'Subtítulo 2';
              } else if (block.type === 'h3') {
                typeClass = 'pt-1.5 font-display text-base font-semibold text-zinc-200';
                placeholder = 'Seção 3';
              } else if (block.type === 'bullet') {
                typeClass = 'text-[15px] leading-relaxed text-zinc-200';
                placeholder = 'Item da lista...';
              } else if (block.type === 'numbered') {
                typeClass = 'text-[15px] leading-relaxed text-zinc-200';
                placeholder = 'Passo numerado...';
              } else if (block.type === 'todo') {
                typeClass = `text-[15px] leading-relaxed ${
                  block.checked ? 'text-zinc-500 line-through' : 'text-zinc-200'
                }`;
                placeholder = 'Tarefa a fazer...';
              } else if (block.type === 'quote') {
                typeClass = 'text-[15px] leading-relaxed italic text-zinc-300';
                placeholder = 'Escreva uma citação ou insight...';
              } else if (block.type === 'callout') {
                typeClass = 'text-[14.5px] leading-relaxed';
                placeholder = 'Nota de destaque, resumo ou lembrete importante...';
              }

              const calloutStyle =
                CALLOUT_TONE_CLASSES[block.tone ?? 'blue'] ?? CALLOUT_TONE_CLASSES.blue;

              return (
                <div
                  key={block.id}
                  className="group relative flex items-start gap-1.5 rounded-lg py-0.5"
                >
                  {/* Subtle left gutter block controls (hover/focus) */}
                  <div className="flex shrink-0 items-center gap-0.5 pt-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => insertBlockAfter(index, 'paragraph', '')}
                      title="Inserir parágrafo abaixo"
                      aria-label="Inserir parágrafo abaixo"
                      className="flex h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, -1)}
                      title="Mover bloco para cima"
                      aria-label="Mover para cima"
                      className="hidden h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200 disabled:opacity-25 sm:flex"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={index === activePage.blocks.length - 1}
                      onClick={() => moveBlock(index, 1)}
                      title="Mover bloco para baixo"
                      aria-label="Mover para baixo"
                      className="hidden h-5 w-5 items-center justify-center rounded text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200 disabled:opacity-25 sm:flex"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>

                  {/* Block Content */}
                  <div className="min-w-0 flex-1">
                    {block.type === 'divider' ? (
                      <div className="flex items-center gap-2 py-3">
                        <div className="h-px flex-1 bg-white/[0.1]" />
                      </div>
                    ) : block.type === 'bullet' ? (
                      <div className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400"
                        />
                        <AutoGrowTextarea
                          value={block.text}
                          placeholder={placeholder}
                          className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                          inputRef={(el) => {
                            textareaRefs.current[block.id] = el;
                          }}
                          onFocus={() => setFocusedBlockId(block.id)}
                          onChange={(val) => handleBlockTextChange(block, val)}
                          onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                        />
                      </div>
                    ) : block.type === 'numbered' ? (
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 w-5 shrink-0 text-right font-mono text-xs text-zinc-500 tabular-nums">
                          {numberedIndices[block.id] ?? 1}.
                        </span>
                        <AutoGrowTextarea
                          value={block.text}
                          placeholder={placeholder}
                          className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                          inputRef={(el) => {
                            textareaRefs.current[block.id] = el;
                          }}
                          onFocus={() => setFocusedBlockId(block.id)}
                          onChange={(val) => handleBlockTextChange(block, val)}
                          onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                        />
                      </div>
                    ) : block.type === 'todo' ? (
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, { checked: !block.checked })}
                          aria-label={block.checked ? 'Desmarcar tarefa' : 'Marcar tarefa como concluída'}
                          className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            block.checked
                              ? 'border-[#FFD43B] btn-gold text-zinc-950'
                              : 'border-white/[0.22] bg-transparent text-transparent hover:border-white/[0.4]'
                          }`}
                        >
                          {block.checked ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Square className="h-3 w-3 opacity-0" />
                          )}
                        </button>
                        <AutoGrowTextarea
                          value={block.text}
                          placeholder={placeholder}
                          className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                          inputRef={(el) => {
                            textareaRefs.current[block.id] = el;
                          }}
                          onFocus={() => setFocusedBlockId(block.id)}
                          onChange={(val) => handleBlockTextChange(block, val)}
                          onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                        />
                      </div>
                    ) : block.type === 'quote' ? (
                      <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3">
                        <Quote className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                        <AutoGrowTextarea
                          value={block.text}
                          placeholder={placeholder}
                          className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                          inputRef={(el) => {
                            textareaRefs.current[block.id] = el;
                          }}
                          onFocus={() => setFocusedBlockId(block.id)}
                          onChange={(val) => handleBlockTextChange(block, val)}
                          onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                        />
                      </div>
                    ) : block.type === 'callout' ? (
                      <div
                        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 ${calloutStyle.box}`}
                      >
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
                        <AutoGrowTextarea
                          value={block.text}
                          placeholder={placeholder}
                          className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                          inputRef={(el) => {
                            textareaRefs.current[block.id] = el;
                          }}
                          onFocus={() => setFocusedBlockId(block.id)}
                          onChange={(val) => handleBlockTextChange(block, val)}
                          onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                        />
                      </div>
                    ) : (
                      <AutoGrowTextarea
                        value={block.text}
                        placeholder={placeholder}
                        className={`${typeClass} ${alignClass} ${weightClass} ${italicClass}`}
                        inputRef={(el) => {
                          textareaRefs.current[block.id] = el;
                        }}
                        onFocus={() => setFocusedBlockId(block.id)}
                        onChange={(val) => handleBlockTextChange(block, val)}
                        onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                      />
                    )}
                  </div>

                  {/* Delete block action on hover */}
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    title="Remover bloco"
                    aria-label="Remover bloco"
                    className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-white/[0.07] hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Starter Templates (shown only when page is empty so writing stays frictionless) */}
          {showStarterTemplates && (
            <div className="mt-10 border-t border-white/[0.06] pt-6">
              <div className="text-xs font-medium text-zinc-400">
                Ou comece rápido com um modelo pronto:
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'meeting',
                      title: 'Ata de Reunião',
                      desc: 'Pauta, decisões alinhadas e checklist de próximos passos',
                    },
                    {
                      id: 'briefing',
                      title: 'Briefing do Cliente',
                      desc: 'Oferta, público, dores, verba e metas da conta',
                    },
                    {
                      id: 'copy',
                      title: 'Roteiro & Copy',
                      desc: 'Gancho, desenvolvimento, prova e chamada para ação',
                    },
                    {
                      id: 'action_plan',
                      title: 'Plano de Ação',
                      desc: 'Lista de prioridades da semana e testes futuros',
                    },
                  ] as const
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleApplyStarterTemplate(tpl.id)}
                    className="flex flex-col items-start rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-left transition-colors hover:border-[#FFD43B]/40 hover:bg-[#FFD43B]/[0.07]"
                  >
                    <span className="text-xs font-semibold text-zinc-100">{tpl.title}</span>
                    <span className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                      {tpl.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Clickable breathing area at the bottom to keep writing smoothly */}
          <div
            onClick={handleClickEmptyBottom}
            className="mt-6 min-h-[160px] cursor-text"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
};
