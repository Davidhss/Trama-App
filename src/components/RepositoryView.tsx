import React, { useMemo, useState } from 'react';
import {
  Check,
  Compass,
  ImageOff,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BestPractice, VisualReference } from '../types';
import { compressImageFile } from '../lib/firestoreSanitize';

interface RepositoryViewProps {
  references: VisualReference[];
  bestPractices: BestPractice[];
  onSaveReference: (item: VisualReference) => void;
  onDeleteReference: (id: string) => void;
  onSaveBestPractice: (item: BestPractice) => void;
  onDeleteBestPractice: (id: string) => void;
  onNotify: (msg: string) => void;
  createSignal?: number;
  onOpenGuide?: () => void;
}

const REF_CHANNELS: ('Todos' | VisualReference['channel'])[] = [
  'Todos',
  'Meta Ads',
  'TikTok Ads',
  'Google Ads',
  'Landing Page',
  'LinkedIn Ads',
];

const BP_CATEGORIES: ('Todos' | BestPractice['category'])[] = [
  'Todos',
  'Tráfego Pago',
  'Criativos',
  'CRO & Funil',
  'Mensuração & KPIs',
];

function ReferenceImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  React.useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed || src.startsWith('/src/assets/images/')) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#0d0d0d] p-4 text-center text-xs text-slate-500">
        <ImageOff className="h-5 w-5 text-slate-600" />
        <span className="max-w-[180px] leading-snug">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
    />
  );
}

const inputCls =
  'mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-gold-400 focus:outline-none';

export const RepositoryView: React.FC<RepositoryViewProps> = ({
  references,
  bestPractices,
  onSaveReference,
  onDeleteReference,
  onSaveBestPractice,
  onDeleteBestPractice,
  onNotify,
  createSignal,
  onOpenGuide,
}) => {
  const [tab, setTab] = useState<'references' | 'practices'>('references');
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'Todos' | VisualReference['channel']>(
    'Todos'
  );
  const [bpCategoryFilter, setBpCategoryFilter] = useState<
    'Todos' | BestPractice['category']
  >('Todos');
  const [selectedRef, setSelectedRef] = useState<VisualReference | null>(null);
  const [addingRef, setAddingRef] = useState(false);
  const [addingBp, setAddingBp] = useState(false);

  const [refForm, setRefForm] = useState({
    title: '',
    brand: '',
    channel: 'Meta Ads' as VisualReference['channel'],
    format: 'Estático 4:5',
    angle: '',
    imageUrl: '',
    whyItConverts: '',
    takeawaysText: '',
  });

  const [bpForm, setBpForm] = useState({
    title: '',
    category: 'Criativos' as BestPractice['category'],
    summary: '',
    stepsText: '',
  });

  const [newStepInputs, setNewStepInputs] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (createSignal && createSignal > 0) {
      if (tab === 'references') {
        setAddingRef(true);
      } else {
        setAddingBp(true);
      }
    }
  }, [createSignal]);

  const filteredRefs = useMemo(() => {
    return references.filter((r) => {
      const matchChannel = channelFilter === 'Todos' || r.channel === channelFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.brand.toLowerCase().includes(q) ||
        r.angle.toLowerCase().includes(q);
      return matchChannel && matchSearch;
    });
  }, [references, channelFilter, search]);

  const filteredPractices = useMemo(() => {
    return bestPractices.filter((bp) => {
      const matchCat = bpCategoryFilter === 'Todos' || bp.category === bpCategoryFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        bp.title.toLowerCase().includes(q) ||
        bp.summary.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [bestPractices, bpCategoryFilter, search]);

  const handleUploadImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 840);
      setRefForm((prev) => ({ ...prev, imageUrl: compressed }));
    } catch {
      onNotify('Não foi possível processar a imagem.');
    }
    e.target.value = '';
  };

  const handleSubmitRef = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refForm.title.trim()) return;
    const item: VisualReference = {
      id: `ref-${Date.now()}`,
      title: refForm.title.trim(),
      brand: refForm.brand.trim() || 'Referência de Mercado',
      channel: refForm.channel,
      format: refForm.format.trim() || 'Estático',
      angle: refForm.angle.trim() || 'Proposta direta',
      imageUrl: refForm.imageUrl.trim(),
      whyItConverts:
        refForm.whyItConverts.trim() || 'Boa hierarquia visual e promessa imediata.',
      keyTakeaways: refForm.takeawaysText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      savedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveReference(item);
    setAddingRef(false);
    setRefForm({
      title: '',
      brand: '',
      channel: 'Meta Ads',
      format: 'Estático 4:5',
      angle: '',
      imageUrl: '',
      whyItConverts: '',
      takeawaysText: '',
    });
    onNotify('Referência visual adicionada.');
  };

  const handleSubmitBp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bpForm.title.trim()) return;
    const lines = bpForm.stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const item: BestPractice = {
      id: `bp-${Date.now()}`,
      title: bpForm.title.trim(),
      category: bpForm.category,
      summary: bpForm.summary.trim() || 'Checklist operacional padrão da equipe.',
      updatedAt: new Date().toISOString().slice(0, 10),
      steps:
        lines.length > 0
          ? lines.map((text, idx) => ({
              id: `step-${Date.now()}-${idx}`,
              text,
              done: false,
            }))
          : [{ id: `step-${Date.now()}-0`, text: 'Validar execução inicial', done: false }],
    };
    onSaveBestPractice(item);
    setAddingBp(false);
    setBpForm({ title: '', category: 'Criativos', summary: '', stepsText: '' });
    onNotify('Playbook de boas práticas criado.');
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0a0a0a]">
      {/* Sub-header Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-[#111111] px-6 py-3.5">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#0d0d0d] p-1">
            <button
              type="button"
              onClick={() => setTab('references')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'references'
                  ? 'bg-[#FFD43B] text-zinc-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Referências Visuais ({references.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('practices')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'practices'
                  ? 'bg-[#FFD43B] text-zinc-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Boas Práticas & Playbooks ({bestPractices.length})
            </button>
          </div>

          <div className="hidden items-center gap-1 md:flex">
            {tab === 'references'
              ? REF_CHANNELS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(ch)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      channelFilter === ch
                        ? 'bg-white/12 text-white'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    {ch}
                  </button>
                ))
              : BP_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBpCategoryFilter(cat)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      bpCategoryFilter === cat
                        ? 'bg-white/12 text-white'
                        : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenGuide && (
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#FFE08A]" />
              <span>Guia de uso</span>
            </button>
          )}
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'references'
                  ? 'Buscar referência, marca ou ângulo...'
                  : 'Buscar playbook ou checklist...'
              }
              className="w-full rounded-lg border border-white/10 bg-[#0d0d0d] py-1.5 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        {tab === 'references' ? (
          <div className="mx-auto max-w-6xl">
            {filteredRefs.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-white/[0.08] bg-[#171717] p-10 text-center">
                <div className="font-mono text-[11px] font-medium text-[#FFE08A]">
                  Swipe File · Referências Visuais
                </div>
                <h2
                  className="mt-2 font-display text-2xl font-semibold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {references.length === 0
                    ? 'Guarde aqui os anúncios e páginas que inspiram suas vendas'
                    : 'Nenhuma referência encontrada com este filtro'}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  Suba prints de criativos, carrosséis e Landing Pages que chamaram sua atenção e
                  anote em 1 frase por que aquela peça converte.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddingRef(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl btn-gold px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors "
                  >
                    <Plus className="h-4 w-4" />
                    Salvar primeira referência
                  </button>
                  {onOpenGuide && (
                    <button
                      type="button"
                      onClick={onOpenGuide}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.09] hover:text-white"
                    >
                      <Compass className="h-4 w-4 text-[#FFE08A]" />
                      Abrir guia passo a passo
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRefs.map((ref) => (
                  <article
                    key={ref.id}
                    onClick={() => setSelectedRef(ref)}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#161616] transition-colors hover:border-white/[0.18]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#0d0d0d]">
                      <ReferenceImage src={ref.imageUrl} alt={ref.title} />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="font-medium text-slate-200">{ref.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ref.channel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{ref.format}</span>
                      </div>
                      <h3 className="mt-1.5 font-display text-[15px] font-semibold leading-snug text-white">
                        {ref.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {ref.whyItConverts}
                      </p>
                      <div className="mt-auto pt-3 text-[11px] font-medium text-gold-300">
                        Ângulo: {ref.angle}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-5xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Playbooks & Checklists de Marketing e Vendas
                </h2>
                <p className="text-xs text-slate-400">
                  Padronize etapas críticas antes de subir campanhas, revisar métricas ou iniciar projetos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingBp(true)}
                className="inline-flex items-center gap-1.5 rounded-lg btn-gold px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Novo Playbook
              </button>
            </div>

            {filteredPractices.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-white/[0.08] bg-[#171717] p-10 text-center">
                <div className="font-mono text-[11px] font-medium text-[#FFD43B]">
                  Playbooks Reutilizáveis
                </div>
                <h3
                  className="mt-2 font-display text-2xl font-semibold tracking-tight text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {bestPractices.length === 0
                    ? 'Transforme sua rotina de marketing em checklists à prova de erros'
                    : 'Nenhum playbook encontrado com este filtro'}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
                  Crie listas passo a passo como “Antes de subir campanha”, “Revisão semanal de
                  anúncios” ou “Onboarding de cliente” — marque durante a execução e resete quando
                  quiser repetir.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddingBp(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl btn-gold px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors "
                  >
                    <Plus className="h-4 w-4" />
                    Criar primeiro playbook
                  </button>
                  {onOpenGuide && (
                    <button
                      type="button"
                      onClick={onOpenGuide}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.09] hover:text-white"
                    >
                      <Compass className="h-4 w-4 text-[#FFE08A]" />
                      Abrir guia passo a passo
                    </button>
                  )}
                </div>
              </div>
            ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filteredPractices.map((bp) => {
                const doneCount = bp.steps.filter((s) => s.done).length;
                const pct =
                  bp.steps.length > 0
                    ? Math.round((doneCount / bp.steps.length) * 100)
                    : 0;
                return (
                  <article
                    key={bp.id}
                    className="flex flex-col rounded-xl border border-white/[0.08] bg-[#161616] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="text-gold-300">{bp.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {doneCount}/{bp.steps.length} verificados
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-white">
                          {bp.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {doneCount > 0 && (
                          <button
                            type="button"
                            title="Resetar checklist"
                            onClick={() =>
                              onSaveBestPractice({
                                ...bp,
                                steps: bp.steps.map((s) => ({ ...s, done: false })),
                              })
                            }
                            className="rounded p-1.5 text-slate-500 hover:bg-white/[0.06] hover:text-white"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Excluir playbook"
                          onClick={() => {
                            onDeleteBestPractice(bp.id);
                            onNotify('Playbook removido.');
                          }}
                          className="rounded p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {bp.summary}
                    </p>

                    <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gold-400 transition-all duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <ul className="mt-4 flex-1 space-y-2">
                      {bp.steps.map((step) => (
                        <li key={step.id}>
                          <button
                            type="button"
                            onClick={() =>
                              onSaveBestPractice({
                                ...bp,
                                steps: bp.steps.map((s) =>
                                  s.id === step.id ? { ...s, done: !s.done } : s
                                ),
                              })
                            }
                            className="flex w-full items-start gap-2.5 text-left text-xs leading-relaxed"
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                step.done
                                  ? 'border-[#FFD43B] bg-[#FFD43B] text-zinc-950'
                                  : 'border-slate-600 bg-transparent'
                              }`}
                            >
                              {step.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                            <span
                              className={
                                step.done
                                  ? 'text-slate-500 line-through'
                                  : 'text-slate-300 hover:text-white'
                              }
                            >
                              {step.text}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex gap-1.5 border-t border-white/[0.06] pt-3">
                      <input
                        type="text"
                        value={newStepInputs[bp.id] ?? ''}
                        onChange={(e) =>
                          setNewStepInputs((prev) => ({ ...prev, [bp.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          const text = (newStepInputs[bp.id] ?? '').trim();
                          if (e.key === 'Enter' && text) {
                            onSaveBestPractice({
                              ...bp,
                              steps: [
                                ...bp.steps,
                                { id: `st-${Date.now()}`, text, done: false },
                              ],
                            });
                            setNewStepInputs((prev) => ({ ...prev, [bp.id]: '' }));
                          }
                        }}
                        placeholder="Adicionar item ao checklist..."
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-gold-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const text = (newStepInputs[bp.id] ?? '').trim();
                          if (!text) return;
                          onSaveBestPractice({
                            ...bp,
                            steps: [
                              ...bp.steps,
                              { id: `st-${Date.now()}`, text, done: false },
                            ],
                          });
                          setNewStepInputs((prev) => ({ ...prev, [bp.id]: '' }));
                        }}
                        className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            )}
          </div>
        )}
      </div>

      {/* Reference Detail Lightbox Modal */}
      {selectedRef && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setSelectedRef(null)}
        >
          <div
            className="grid max-h-[88vh] w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-[#141414] text-slate-100 shadow-2xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0d0d0d] md:col-span-6">
              <div className="h-72 w-full md:h-full">
                <ReferenceImage src={selectedRef.imageUrl} alt={selectedRef.title} />
              </div>
            </div>
            <div className="flex flex-col justify-between overflow-y-auto p-6 md:col-span-6">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs text-slate-400">
                    <span className="font-semibold text-white">{selectedRef.brand}</span>
                    {' · '}
                    {selectedRef.channel}
                    {' · '}
                    {selectedRef.format}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedRef(null)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-2 font-display text-xl font-bold text-white">
                  {selectedRef.title}
                </h3>
                <div className="mt-1 text-xs font-medium text-gold-300">
                  Ângulo criativo: {selectedRef.angle}
                </div>

                <div className="mt-5 border-t border-white/[0.07] pt-4">
                  <div className="text-xs font-semibold text-slate-200">
                    Por que esta peça converte
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    {selectedRef.whyItConverts}
                  </p>
                </div>

                {selectedRef.keyTakeaways.length > 0 && (
                  <div className="mt-5 border-t border-white/[0.07] pt-4">
                    <div className="text-xs font-semibold text-slate-200">
                      Aprendizados aplicáveis
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-400">
                      {selectedRef.keyTakeaways.map((t, i) => (
                        <li key={i}>— {t}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-slate-500">
                <span className="font-mono tabular-nums">Salvo em {selectedRef.savedAt}</span>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteReference(selectedRef.id);
                    setSelectedRef(null);
                    onNotify('Referência removida.');
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-rose-400 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir referência
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Reference Modal */}
      {addingRef && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setAddingRef(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#141414] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-base font-semibold text-white">
                Salvar Nova Referência Visual
              </h3>
              <button
                type="button"
                onClick={() => setAddingRef(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitRef} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300">Título *</label>
                  <input
                    type="text"
                    required
                    value={refForm.title}
                    onChange={(e) => setRefForm({ ...refForm, title: e.target.value })}
                    placeholder="Ex: Estático Comparativo de Benefícios"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Marca</label>
                  <input
                    type="text"
                    value={refForm.brand}
                    onChange={(e) => setRefForm({ ...refForm, brand: e.target.value })}
                    placeholder="Nome da marca"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Canal</label>
                  <select
                    value={refForm.channel}
                    onChange={(e) =>
                      setRefForm({
                        ...refForm,
                        channel: e.target.value as VisualReference['channel'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="Meta Ads">Meta Ads</option>
                    <option value="TikTok Ads">TikTok Ads</option>
                    <option value="Google Ads">Google Ads</option>
                    <option value="Landing Page">Landing Page</option>
                    <option value="LinkedIn Ads">LinkedIn Ads</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Formato</label>
                  <input
                    type="text"
                    value={refForm.format}
                    onChange={(e) => setRefForm({ ...refForm, format: e.target.value })}
                    placeholder="Estático 4:5"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Ângulo</label>
                  <input
                    type="text"
                    value={refForm.angle}
                    onChange={(e) => setRefForm({ ...refForm, angle: e.target.value })}
                    placeholder="Ex: Prova social, Comparativo"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Imagem (Envie arquivo ou cole URL)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={refForm.imageUrl}
                    onChange={(e) => setRefForm({ ...refForm, imageUrl: e.target.value })}
                    placeholder="https://... ou envie um print"
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-xs text-white focus:border-gold-400 focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] whitespace-nowrap">
                    <Upload className="h-3.5 w-3.5" />
                    Enviar
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImageFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Por que converte?
                </label>
                <textarea
                  rows={2}
                  value={refForm.whyItConverts}
                  onChange={(e) =>
                    setRefForm({ ...refForm, whyItConverts: e.target.value })
                  }
                  className={`${inputCls} text-xs`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Aprendizados aplicáveis (um por linha)
                </label>
                <textarea
                  rows={3}
                  value={refForm.takeawaysText}
                  onChange={(e) =>
                    setRefForm({ ...refForm, takeawaysText: e.target.value })
                  }
                  placeholder="Destaque visual no primeiro segundo&#10;Headline curta com número específico"
                  className={`${inputCls} text-xs`}
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setAddingRef(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg btn-gold px-4 py-2 text-xs font-semibold"
                >
                  Salvar referência
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Best Practice Modal */}
      {addingBp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setAddingBp(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#141414] text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <h3 className="font-display text-base font-semibold text-white">
                Novo Playbook de Boas Práticas
              </h3>
              <button
                type="button"
                onClick={() => setAddingBp(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitBp} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-medium text-slate-300">Título *</label>
                <input
                  type="text"
                  required
                  value={bpForm.title}
                  onChange={(e) => setBpForm({ ...bpForm, title: e.target.value })}
                  placeholder="Ex: Checklist de Lançamento Black Friday"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Categoria</label>
                <select
                  value={bpForm.category}
                  onChange={(e) =>
                    setBpForm({
                      ...bpForm,
                      category: e.target.value as BestPractice['category'],
                    })
                  }
                  className={inputCls}
                >
                  <option value="Tráfego Pago">Tráfego Pago</option>
                  <option value="Criativos">Criativos</option>
                  <option value="CRO & Funil">CRO & Funil</option>
                  <option value="Mensuração & KPIs">Mensuração & KPIs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">Resumo</label>
                <input
                  type="text"
                  value={bpForm.summary}
                  onChange={(e) => setBpForm({ ...bpForm, summary: e.target.value })}
                  placeholder="Objetivo do checklist"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  Passos do checklist (um por linha)
                </label>
                <textarea
                  rows={5}
                  value={bpForm.stepsText}
                  onChange={(e) => setBpForm({ ...bpForm, stepsText: e.target.value })}
                  placeholder="Validar eventos de compra&#10;Revisar UTMs dinâmicas&#10;Checar velocidade da LP no mobile"
                  className={`${inputCls} text-xs`}
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={() => setAddingBp(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg btn-gold px-4 py-2 text-xs font-semibold"
                >
                  Criar playbook
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
