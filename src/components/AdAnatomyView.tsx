import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  ImageOff,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AdAnatomy, AnatomyBlock } from '../types';

interface AdAnatomyViewProps {
  anatomies: AdAnatomy[];
  onSave: (item: AdAnatomy) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
  createSignal?: number;
  onOpenGuide?: () => void;
}

const FORMATS: ('Todos' | AdAnatomy['format'])[] = [
  'Todos',
  'Vídeo Curto (9:16)',
  'Estático (4:5)',
  'Carrossel',
  'Pesquisa & Texto',
];

function ImageWithFallback({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  React.useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed || src.startsWith('/src/assets/images/')) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#0d0d0d] p-6 text-center text-xs text-slate-500">
        <ImageOff className="h-5 w-5 text-slate-600" />
        <span className="max-w-[200px] leading-snug">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}

const inputCls =
  'mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-gold-400 focus:outline-none';

export const AdAnatomyView: React.FC<AdAnatomyViewProps> = ({
  anatomies,
  onSave,
  onDelete,
  onNotify,
  createSignal,
  onOpenGuide,
}) => {
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'Todos' | AdAnatomy['format']>('Todos');
  const [selectedId, setSelectedId] = useState<string>(anatomies[0]?.id ?? '');
  const [copiedBlockId, setCopiedBlockId] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdAnatomy | null>(null);

  React.useEffect(() => {
    if (createSignal && createSignal > 0) {
      openCreateModal();
    }
  }, [createSignal]);

  const filtered = useMemo(() => {
    return anatomies.filter((item) => {
      const matchesFormat = formatFilter === 'Todos' || item.format === formatFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.channel.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesFormat && matchesSearch;
    });
  }, [anatomies, formatFilter, search]);

  const selected =
    filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? anatomies[0] ?? null;

  const openCreateModal = () => {
    setEditing({
      id: `anat-${Date.now()}`,
      title: '',
      format: 'Vídeo Curto (9:16)',
      channel: 'Meta Reels / TikTok Ads',
      funnelStage: 'Topo de Funil · Aquisição',
      benchmarkCtr: '2,2% – 3,0%',
      benchmarkHookRate: '35%+',
      benchmarkRoas: '4,0x',
      summary: '',
      previewImage: '',
      updatedAt: new Date().toISOString().slice(0, 10),
      blocks: [
        {
          id: `ab-${Date.now()}-1`,
          order: '01',
          timing: '0–3s',
          name: 'Gancho Visual + Dor Principal',
          goal: 'Interromper a rolagem e qualificar a audiência.',
          visualDirection: 'Close natural em luz de janela com texto curto centralizado.',
          copyExample: '"Você também sente que..."',
          checkpoints: ['Ação nos primeiros 0,5s', 'Sem saudação inicial'],
        },
        {
          id: `ab-${Date.now()}-2`,
          order: '02',
          timing: '3–15s',
          name: 'Mecanismo & Demonstração',
          goal: 'Provar por que a solução funciona na prática.',
          visualDirection: 'Demonstração direta do produto em uso.',
          copyExample: '"Ao invés de X, ele resolve Y em segundos."',
          checkpoints: ['Focar em 1 benefício principal'],
        },
      ],
    });
  };

  const handleCopyCopy = (block: AnatomyBlock) => {
    navigator.clipboard.writeText(block.copyExample).catch(() => {});
    setCopiedBlockId(block.id);
    onNotify('Exemplo de copy copiado.');
    setTimeout(() => setCopiedBlockId(null), 1600);
  };

  const handleSaveEditing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const normalized: AdAnatomy = {
      ...editing,
      updatedAt: new Date().toISOString().slice(0, 10),
      blocks: editing.blocks.map((b, idx) => ({
        ...b,
        order: String(idx + 1).padStart(2, '0'),
      })),
    };
    onSave(normalized);
    setSelectedId(normalized.id);
    setEditing(null);
    onNotify('Anatomia de anúncio salva.');
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#0a0a0a]">
      {/* Left Master List */}
      <div className="flex w-88 shrink-0 flex-col border-r border-white/[0.08] bg-[#111111]">
        <div className="border-b border-white/[0.08] p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar anatomia ou canal..."
              className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1 rounded-lg bg-[#0d0d0d] p-1">
            {FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  formatFilter === fmt
                    ? 'bg-[#FFD43B] text-zinc-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {fmt === 'Vídeo Curto (9:16)'
                  ? 'Vídeo 9:16'
                  : fmt === 'Estático (4:5)'
                    ? 'Estático'
                    : fmt === 'Pesquisa & Texto'
                      ? 'Texto'
                      : fmt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-xs font-medium text-slate-300">
                {anatomies.length === 0
                  ? 'Nenhuma anatomia cadastrada ainda'
                  : 'Nenhuma anatomia encontrada com este filtro.'}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Salve aqui a estrutura dos anúncios que mais geram leads e vendas.
              </p>
              <div className="mt-3.5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="rounded-lg btn-gold px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors "
                >
                  Criar primeira anatomia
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
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`block w-full p-4 text-left transition-colors ${
                    active ? 'bg-gold-400/10' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{item.format}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.channel}</span>
                  </div>
                  <h3
                    className={`mt-1 font-display text-sm font-semibold leading-snug ${
                      active ? 'text-gold-200' : 'text-slate-100'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-slate-500 tabular-nums">
                    <span>CTR {item.benchmarkCtr}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.blocks.length} blocos</span>
                  </div>
                </button>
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

      {/* Right Detail Studio */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        {!selected ? (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
            <div className="rounded-2xl border border-white/[0.08] bg-[#171717] p-8">
              <div className="font-mono text-[11px] font-medium text-[#FFE08A]">
                Anatomia de Anúncios
              </div>
              <h2
                className="mt-2 font-display text-2xl font-semibold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Monte seu banco de criativos que realmente vendem
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                Quebre anúncios vencedores em blocos — Gancho (0–3s), Dor, Prova e Chamada para Ação —
                para gravar novos vídeos ou brifar criativos em minutos, sem começar do zero.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-3">
                  <div className="font-mono text-[11px] text-[#FFD43B]">01. Gancho</div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Os 3 primeiros segundos que param o dedo no feed.
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-3">
                  <div className="font-mono text-[11px] text-[#FFE08A]">02. Oferta & Prova</div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Por que o cliente deve confiar e agir agora.
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-[#0f0f0f] p-3">
                  <div className="font-mono text-[11px] text-emerald-400">03. CTA direto</div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    O convite exato para WhatsApp, perfil ou página.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-xl btn-gold px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors "
                >
                  <Plus className="h-4 w-4" />
                  Criar primeira anatomia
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
          <div className="mx-auto max-w-4xl space-y-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
              <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#161616] p-6 lg:col-span-8">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-gold-300">{selected.format}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selected.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selected.funnelStage}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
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
                          onNotify('Anatomia removida.');
                        }}
                        aria-label="Excluir anatomia"
                        className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
                    {selected.title}
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {selected.summary}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/[0.07] pt-5">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">Benchmark CTR</div>
                    <div className="mt-1 font-mono text-base font-semibold text-white tabular-nums">
                      {selected.benchmarkCtr}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Retenção / Gancho
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold text-gold-200 tabular-nums">
                      {selected.benchmarkHookRate}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Eficiência Alvo
                    </div>
                    <div className="mt-1 font-mono text-base font-semibold text-emerald-400 tabular-nums">
                      {selected.benchmarkRoas}
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#161616] lg:col-span-4">
                <div className="h-64 w-full lg:h-full">
                  <ImageWithFallback src={selected.previewImage} alt={selected.title} />
                </div>
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-baseline justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  Decomposição Estrutural ({selected.blocks.length} blocos)
                </h3>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  Atualizado em {selected.updatedAt}
                </span>
              </div>

              <div className="space-y-4">
                {selected.blocks.map((block) => (
                  <article
                    key={block.id}
                    className="rounded-xl border border-white/[0.08] bg-[#161616] p-5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-3">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-xs font-semibold text-gold-300 tabular-nums">
                          {block.order}.
                        </span>
                        <h4 className="font-display text-base font-semibold text-white">
                          {block.name}
                        </h4>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                        {block.timing}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div className="space-y-3">
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            Objetivo da seção
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-slate-300">
                            {block.goal}
                          </p>
                        </div>
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            Direção visual
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-slate-300">
                            {block.visualDirection}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between space-y-3">
                        <div className="rounded-lg border border-white/[0.06] bg-[#0d0d0d] p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-400">
                              Exemplo de copy / roteiro
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCopy(block)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-gold-300 hover:text-gold-200"
                            >
                              {copiedBlockId === block.id ? (
                                <>
                                  <Check className="h-3 w-3" /> Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" /> Copiar
                                </>
                              )}
                            </button>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
                            {block.copyExample}
                          </p>
                        </div>

                        {block.checkpoints.length > 0 && (
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500">
                              Critérios de aprovação
                            </div>
                            <ul className="mt-1.5 space-y-1 text-xs text-slate-400">
                              {block.checkpoints.map((cp, idx) => (
                                <li key={idx}>— {cp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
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
            className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-white/10 bg-[#141414] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-base font-semibold text-white">
                {anatomies.some((a) => a.id === editing.id)
                  ? 'Editar Anatomia de Anúncio'
                  : 'Nova Anatomia de Anúncio'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEditing}
              className="flex-1 space-y-4 overflow-y-auto p-6"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300">Título *</label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Ex: Vídeo UGC Quebra de Objeção"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Formato</label>
                  <select
                    value={editing.format}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        format: e.target.value as AdAnatomy['format'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Vídeo Curto (9:16)">Vídeo Curto (9:16)</option>
                    <option value="Estático (4:5)">Estático (4:5)</option>
                    <option value="Carrossel">Carrossel</option>
                    <option value="Pesquisa & Texto">Pesquisa & Texto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Canal</label>
                  <input
                    type="text"
                    value={editing.channel}
                    onChange={(e) => setEditing({ ...editing, channel: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300">CTR Alvo</label>
                  <input
                    type="text"
                    value={editing.benchmarkCtr}
                    onChange={(e) =>
                      setEditing({ ...editing, benchmarkCtr: e.target.value })
                    }
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Hook / Retenção
                  </label>
                  <input
                    type="text"
                    value={editing.benchmarkHookRate}
                    onChange={(e) =>
                      setEditing({ ...editing, benchmarkHookRate: e.target.value })
                    }
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">ROAS Alvo</label>
                  <input
                    type="text"
                    value={editing.benchmarkRoas}
                    onChange={(e) =>
                      setEditing({ ...editing, benchmarkRoas: e.target.value })
                    }
                    className={`${inputCls} font-mono text-xs`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Resumo estratégico
                </label>
                <textarea
                  rows={2}
                  value={editing.summary}
                  onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                  className={`${inputCls} text-xs`}
                />
              </div>

              <div className="border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-white">
                    Blocos da Anatomia ({editing.blocks.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        blocks: [
                          ...editing.blocks,
                          {
                            id: `ab-${Date.now()}`,
                            order: String(editing.blocks.length + 1).padStart(2, '0'),
                            timing: 'Nova seção',
                            name: 'Novo Bloco',
                            goal: '',
                            visualDirection: '',
                            copyExample: '',
                            checkpoints: [],
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-gold-300 hover:text-gold-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar bloco
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {editing.blocks.map((block, idx) => (
                    <div
                      key={block.id}
                      className="space-y-2 rounded-lg border border-white/[0.08] bg-[#0d0d0d] p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={block.timing}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              blocks: editing.blocks.map((b, i) =>
                                i === idx ? { ...b, timing: e.target.value } : b
                              ),
                            })
                          }
                          placeholder="0–3s"
                          className="w-24 rounded border border-white/10 bg-[#161616] px-2 py-1 font-mono text-xs text-slate-100 focus:border-gold-400 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={block.name}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              blocks: editing.blocks.map((b, i) =>
                                i === idx ? { ...b, name: e.target.value } : b
                              ),
                            })
                          }
                          placeholder="Nome do bloco"
                          className="min-w-0 flex-1 rounded border border-white/10 bg-[#161616] px-2 py-1 text-xs font-medium text-white focus:border-gold-400 focus:outline-none"
                        />
                        {editing.blocks.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                blocks: editing.blocks.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1 text-slate-500 hover:text-rose-400"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={block.goal}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            blocks: editing.blocks.map((b, i) =>
                              i === idx ? { ...b, goal: e.target.value } : b
                            ),
                          })
                        }
                        placeholder="Objetivo deste bloco"
                        className="w-full rounded border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-slate-200 focus:border-gold-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={block.visualDirection}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            blocks: editing.blocks.map((b, i) =>
                              i === idx ? { ...b, visualDirection: e.target.value } : b
                            ),
                          })
                        }
                        placeholder="Direção visual"
                        className="w-full rounded border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-slate-200 focus:border-gold-400 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={block.copyExample}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            blocks: editing.blocks.map((b, i) =>
                              i === idx ? { ...b, copyExample: e.target.value } : b
                            ),
                          })
                        }
                        placeholder="Exemplo de copy / roteiro"
                        className="w-full rounded border border-white/10 bg-[#161616] px-2.5 py-1.5 text-xs text-slate-200 focus:border-gold-400 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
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
                  Salvar anatomia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
