import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { PromptItem } from '../types';

interface PromptsViewProps {
  prompts: PromptItem[];
  onSave: (item: PromptItem) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
  createSignal?: number;
  onOpenGuide?: () => void;
}

const CATEGORIES: ('Todos' | 'Favoritos' | PromptItem['category'])[] = [
  'Todos',
  'Favoritos',
  'Copy de Anúncio',
  'Roteiro UGC',
  'Pesquisa de Público',
  'Análise de Performance',
  'Landing Page',
  'CRM & Retenção',
];

function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{([^}]+)\}\}/g);
  if (!matches) return [];
  const seen = new Set<string>();
  const ordered: string[] = [];
  matches.forEach((raw) => {
    const key = raw.slice(2, -2).trim();
    if (key && !seen.has(key)) {
      seen.add(key);
      ordered.push(key);
    }
  });
  return ordered;
}

function formatVarLabel(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const inputCls =
  'mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-gold-400 focus:outline-none';

export const PromptsView: React.FC<PromptsViewProps> = ({
  prompts,
  onSave,
  onToggleFavorite,
  onDelete,
  onNotify,
  createSignal,
  onOpenGuide,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'Todos' | 'Favoritos' | PromptItem['category']
  >('Todos');
  const [selectedId, setSelectedId] = useState<string>(prompts[0]?.id ?? '');
  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState<PromptItem | null>(null);

  React.useEffect(() => {
    if (createSignal && createSignal > 0) {
      openCreateModal();
    }
  }, [createSignal]);

  const filtered = useMemo(() => {
    return prompts.filter((p) => {
      const matchesCat =
        categoryFilter === 'Todos'
          ? true
          : categoryFilter === 'Favoritos'
            ? p.favorite
            : p.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.template.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [prompts, categoryFilter, search]);

  const selected =
    filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? prompts[0] ?? null;

  const detectedVars = useMemo(
    () => (selected ? extractVariables(selected.template) : []),
    [selected]
  );

  const compiledPrompt = useMemo(() => {
    if (!selected) return '';
    return selected.template.replace(/\{\{([^}]+)\}\}/g, (match, rawKey) => {
      const key = String(rawKey).trim();
      const val = varValues[key];
      return val && val.trim() ? val.trim() : match;
    });
  }, [selected, varValues]);

  const filledCount = detectedVars.filter((k) => Boolean(varValues[k]?.trim())).length;

  const openCreateModal = () => {
    setEditing({
      id: `pr-${Date.now()}`,
      title: '',
      category: 'Copy de Anúncio',
      description: '',
      recommendedModel: 'Gemini 2.5 Pro',
      favorite: false,
      updatedAt: new Date().toISOString().slice(0, 10),
      template:
        'Atue como estrategista de performance.\n\nCliente: {{cliente}}\nObjetivo: {{objetivo}}\nPúblico-alvo: {{publico_alvo}}\n\nEntregue 3 variações claras e objetivas.',
    });
  };

  const handleCopyPrompt = () => {
    if (!compiledPrompt) return;
    navigator.clipboard.writeText(compiledPrompt).catch(() => {});
    setCopied(true);
    onNotify('Prompt copiado para a área de transferência.');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveEditing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const item: PromptItem = {
      ...editing,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSave(item);
    setSelectedId(item.id);
    setEditing(null);
    onNotify('Prompt salvo na biblioteca.');
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#0a0a0a]">
      {/* Left Library List */}
      <div className="flex w-92 shrink-0 flex-col border-r border-white/[0.08] bg-[#111111]">
        <div className="border-b border-white/[0.08] p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar prompt por objetivo ou texto..."
              className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#FFD43B] text-zinc-950'
                    : 'bg-white/[0.05] text-slate-400 hover:bg-white/[0.09] hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs font-medium text-slate-300">
                {prompts.length === 0
                  ? 'Sua biblioteca de prompts está limpa'
                  : 'Nenhum prompt encontrado com este filtro.'}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Salve seus comandos com {'{{variaveis}}'} para gerar copys, roteiros e ofertas em segundos.
              </p>
              <div className="mt-3.5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-lg btn-gold px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors "
                >
                  Criar primeiro prompt
                </button>
                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#FFE08A]" />
                    Como usar passo a passo
                  </button>
                )}
              </div>
            </div>
          ) : (
            filtered.map((item) => {
              const active = selected?.id === item.id;
              const vars = extractVariables(item.template);
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`cursor-pointer p-4 transition-colors ${
                    active ? 'bg-gold-400/10' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{vars.length} campos</span>
                      </div>
                      <h3
                        className={`mt-1 font-display text-sm font-semibold leading-snug ${
                          active ? 'text-gold-200' : 'text-slate-100'
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      aria-label={item.favorite ? 'Remover dos favoritos' : 'Favoritar'}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id);
                      }}
                      className="shrink-0 p-1 text-slate-500 hover:text-amber-400"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          item.favorite ? 'fill-amber-400 text-amber-400' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {onOpenGuide && (
          <div className="border-t border-white/[0.08] p-3">
            <button
              type="button"
              onClick={onOpenGuide}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <Compass className="h-3.5 w-3.5 text-[#FFE08A]" />
              <span>Ver guia passo a passo</span>
            </button>
          </div>
        )}
      </div>

      {/* Right Interactive Prompt Studio */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        {!selected ? (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
            <div className="rounded-2xl border border-white/[0.08] bg-[#171717] p-8">
              <div className="font-mono text-[11px] font-medium text-[#FFE08A]">
                Biblioteca de Prompts
              </div>
              <h2
                className="mt-2 font-display text-2xl font-semibold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Padronize seus melhores prompts de marketing e vendas
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                Crie modelos com campos automáticos como{' '}
                <code className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-xs text-[#FFE8A3]">
                  {'{{produto}}'}
                </code>{' '}
                e{' '}
                <code className="rounded bg-white/[0.07] px-1.5 py-0.5 font-mono text-xs text-[#FFE8A3]">
                  {'{{publico}}'}
                </code>{' '}
                para gerar anúncios, roteiros de vídeo e mensagens de WhatsApp em segundos.
              </p>

              <div className="mt-5 rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-4 text-left">
                <div className="font-mono text-[11px] text-emerald-400">
                  Ideia para seu primeiro prompt
                </div>
                <p className="mt-1 font-mono text-xs leading-relaxed text-slate-300">
                  “Escreva 5 ganchos curtos de anúncio para {'{{produto}}'} focado em{' '}
                  {'{{publico}}'} com foco em resolver {'{{dor_principal}}'}.”
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-xl btn-gold px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors "
                >
                  <Plus className="h-4 w-4" />
                  Criar primeiro prompt
                </button>
                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.09] hover:text-white"
                  >
                    <Compass className="h-4 w-4 text-[#FFE08A]" />
                    Abrir guia passo a passo
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="rounded-xl border border-white/[0.08] bg-[#161616] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="text-gold-300">{selected.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Modelo sugerido: {selected.recommendedModel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{selected.updatedAt}</span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                    {selected.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {selected.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(selected.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        selected.favorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                    {selected.favorite ? 'Favorito' : 'Favoritar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(JSON.parse(JSON.stringify(selected)))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(selected.id);
                      onNotify('Prompt removido.');
                    }}
                    aria-label="Excluir prompt"
                    className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {detectedVars.length > 0 && (
                <div className="rounded-xl border border-white/[0.08] bg-[#161616] p-5 lg:col-span-5">
                  <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-white">
                        Variáveis do Prompt
                      </h3>
                      <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {filledCount}/{detectedVars.length} preenchidas
                      </p>
                    </div>
                    {filledCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setVarValues({})}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Limpar
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-3">
                    {detectedVars.map((key) => (
                      <div key={key}>
                        <label className="block text-xs font-medium text-slate-300">
                          {formatVarLabel(key)}
                        </label>
                        <input
                          type="text"
                          value={varValues[key] ?? ''}
                          onChange={(e) =>
                            setVarValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder={`Digite ${formatVarLabel(key).toLowerCase()}...`}
                          className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div
                className={`flex flex-col rounded-xl border border-white/[0.08] bg-[#161616] p-5 ${
                  detectedVars.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      Prompt Pronto para Uso
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Substituições aplicadas em tempo real ao preencher os campos.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1.5 rounded-lg btn-gold px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar Prompt
                      </>
                    )}
                  </button>
                </div>

                <pre className="mt-4 flex-1 overflow-x-auto whitespace-pre-wrap rounded-lg border border-white/[0.06] bg-[#0d0d0d] p-4 font-mono text-xs leading-relaxed text-slate-200">
                  {compiledPrompt}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#141414] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-base font-semibold text-white">
                {prompts.some((p) => p.id === editing.id) ? 'Editar Prompt' : 'Novo Prompt'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditing} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300">Título *</label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Ex: Roteiro de Vídeo de Prova Social"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Categoria</label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as PromptItem['category'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Copy de Anúncio">Copy de Anúncio</option>
                    <option value="Roteiro UGC">Roteiro UGC</option>
                    <option value="Pesquisa de Público">Pesquisa de Público</option>
                    <option value="Análise de Performance">Análise de Performance</option>
                    <option value="Landing Page">Landing Page</option>
                    <option value="CRM & Retenção">CRM & Retenção</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Modelo recomendado
                  </label>
                  <input
                    type="text"
                    value={editing.recommendedModel}
                    onChange={(e) =>
                      setEditing({ ...editing, recommendedModel: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Descrição curta
                </label>
                <input
                  type="text"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Para que serve este prompt e quando usar"
                  className={inputCls}
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-300">
                    Template do Prompt *
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Use {'{{variavel}}'} para gerar campos automáticos
                  </span>
                </div>
                <textarea
                  rows={8}
                  required
                  value={editing.template}
                  onChange={(e) => setEditing({ ...editing, template: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] p-3 font-mono text-xs leading-relaxed text-slate-100 focus:border-gold-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg btn-gold px-4 py-2 text-xs font-semibold"
                >
                  Salvar prompt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
