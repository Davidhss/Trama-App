import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutItem {
  keys: string[];
  label: string;
  hint?: string;
}

interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Seleção & Edição',
    items: [
      { keys: ['Ctrl', 'A'], label: 'Selecionar todos os blocos' },
      { keys: ['Shift', 'Clique / Arrastar'], label: 'Somar ou alternar seleção' },
      { keys: ['Ctrl', 'D'], label: 'Duplicar blocos selecionados' },
      { keys: ['Delete'], label: 'Remover blocos ou conexões', hint: 'ou Backspace' },
      { keys: ['Ctrl', 'Z'], label: 'Desfazer última ação' },
      { keys: ['Ctrl', 'Shift', 'Z'], label: 'Refazer ação', hint: 'ou Ctrl + Y' },
      { keys: ['Esc'], label: 'Limpar seleção / cancelar ação' },
    ],
  },
  {
    title: 'Ferramentas da Lousa',
    items: [
      { keys: ['V'], label: 'Ferramenta Selecionar' },
      { keys: ['H'], label: 'Ferramenta Mover lousa (Pan)' },
      { keys: ['Espaço'], label: 'Segurar para mover lousa temporariamente' },
      { keys: ['T'], label: 'Inserir texto livre' },
      { keys: ['P'], label: 'Desenho à mão livre' },
      { keys: ['?'], label: 'Abrir ou fechar este painel' },
    ],
  },
  {
    title: 'Zoom, Touchpad & Exportação',
    items: [
      { keys: ['2 dedos'], label: 'Mover lousa no touchpad (pan livre)' },
      { keys: ['Pinça'], label: 'Aproximar ou afastar no touchpad', hint: 'ou Ctrl + Scroll' },
      { keys: ['Botão dir. / meio'], label: 'Arrastar para mover a lousa' },
      { keys: ['Ctrl', '+ / -'], label: 'Aumentar ou reduzir zoom' },
      { keys: ['Ctrl', '0'], label: 'Restaurar zoom 100%' },
      { keys: ['Shift', '1'], label: 'Enquadrar toda a lousa' },
      { keys: ['M'], label: 'Mostrar ou ocultar minimapa' },
      { keys: ['Ctrl', 'K'], label: 'Trocar cliente / lousa rapidamente' },
      { keys: ['Ctrl', 'Shift', 'E'], label: 'Exportar lousa em PNG ou PDF' },
    ],
  },
  {
    title: 'Mapa Mental',
    items: [
      { keys: ['Enter'], label: 'Criar tópico irmão ao selecionado' },
      { keys: ['Tab'], label: 'Criar sub-ramo filho' },
    ],
  },
];

interface KeyboardShortcutsPanelProps {
  open: boolean;
  onClose: () => void;
}

export const KeyboardShortcutsPanel: React.FC<KeyboardShortcutsPanelProps> = ({
  open,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Atalhos de teclado"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/[0.1] bg-[#141414]/98 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-zinc-200">
              <Keyboard className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Atalhos de Teclado
              </h2>
              <p className="text-[11px] text-zinc-400">
                Use no Windows/Linux com Ctrl ou no Mac com ⌘
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel de atalhos"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shortcut Grid */}
        <div className="grid max-h-[72vh] grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <section
              key={group.title}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5"
            >
              <h3 className="mb-2.5 font-display text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
                {group.title}
              </h3>
              <ul className="space-y-2">
                {group.items.map((item) => (
                  <li
                    key={`${group.title}-${item.label}`}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="text-zinc-200">{item.label}</span>
                      {item.hint && (
                        <span className="ml-1.5 text-[10px] text-zinc-500">
                          ({item.hint})
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={`${item.label}-${k}-${idx}`}>
                          {idx > 0 && (
                            <span className="text-[10px] text-zinc-600">+</span>
                          )}
                          <kbd className="inline-flex min-w-[22px] items-center justify-center rounded-md border border-white/[0.12] bg-[#202020] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-zinc-100 shadow-[inset_0_-1px_0_rgba(255,255,255,0.08)]">
                            {k}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/[0.08] bg-white/[0.015] px-5 py-2.5 text-[11px] text-zinc-500">
          <span>
            Dica: pressione <kbd className="rounded border border-white/10 bg-[#202020] px-1 py-0.5 font-mono text-[10px] text-zinc-300">?</kbd> a qualquer momento na lousa para abrir este guia.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/[0.08] px-3 py-1 font-medium text-zinc-200 transition-colors hover:bg-white/[0.14] hover:text-white"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
