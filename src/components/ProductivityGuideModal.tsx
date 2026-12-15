import React, { useEffect, useState } from 'react';
import { TramaLogo } from './TramaLogo';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileText,
  Folder,
  Instagram,
  MessageCircle,
  Play,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';

export type GuideStepId = 'canvas' | 'anatomy' | 'prompts' | 'repository' | 'workflow';
type GuideDeckId = 'canvas' | 'anatomy' | 'prompts' | 'repository';

interface GuideSlide {
  id: string;
  title: string;
  caption: string;
  renderVisual: () => React.ReactNode;
}

interface GuideDeck {
  id: GuideDeckId;
  sectionName: string;
  finalCtaLabel: string;
  slides: GuideSlide[];
}

/* -------------------------------------------------------------------------- */
/*  CUSTOM VISUAL ILLUSTRATIONS (80% Visual, Crisp Dark Miro-Inspired Craft)  */
/* -------------------------------------------------------------------------- */

function CanvasSlide1Visual() {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#121212] px-5"
      style={{
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
    >
      <div className="flex w-full max-w-[460px] items-center justify-between gap-2">
        {/* Node 1: Meta Ads */}
        <div className="w-[132px] shrink-0 rounded-xl border border-[#FFD43B]/55 bg-[#1e1e1e] p-3 shadow-xl">
          <div className="flex items-center justify-between text-[10px] font-medium text-[#FFE08A]">
            <span>Meta Ads</span>
            <span className="font-mono text-zinc-400 tabular-nums">R$ 4k</span>
          </div>
          <div className="mt-1.5 font-display text-xs font-semibold text-white">
            Campanha Reels
          </div>
          <div className="mt-2 h-1.5 w-16 rounded-full bg-[#FFD43B]/45" />
        </div>

        {/* Flowing arrow 1 */}
        <svg className="h-6 w-8 shrink-0" viewBox="0 0 36 24" aria-hidden="true">
          <path d="M2 12 L28 12" stroke="#FFD43B" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M24 7 L31 12 L24 17" fill="none" stroke="#FFD43B" strokeWidth="2" />
        </svg>

        {/* Node 2: Instagram */}
        <div className="w-[124px] shrink-0 rounded-xl border border-pink-500/45 bg-[#1b1b1b] p-3 shadow-xl">
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-pink-300">
            <Instagram className="h-3 w-3" />
            <span>Instagram</span>
          </div>
          <div className="mt-1.5 font-display text-xs font-semibold text-white">
            @suamarca
          </div>
          <div className="mt-2 h-1.5 w-14 rounded-full bg-pink-400/40" />
        </div>

        {/* Flowing arrow 2 */}
        <svg className="h-6 w-8 shrink-0" viewBox="0 0 36 24" aria-hidden="true">
          <path d="M2 12 L28 12" stroke="#10B981" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M24 7 L31 12 L24 17" fill="none" stroke="#10B981" strokeWidth="2" />
        </svg>

        {/* Node 3: WhatsApp */}
        <div className="w-[126px] shrink-0 rounded-xl border border-emerald-500/45 bg-[#10221B] p-3 shadow-xl">
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-300">
            <MessageCircle className="h-3 w-3" />
            <span>WhatsApp</span>
          </div>
          <div className="mt-1.5 font-display text-xs font-semibold text-white">
            Vendas
          </div>
          <div className="mt-2 font-mono text-[10px] text-emerald-400 tabular-nums">
            +34% conv.
          </div>
        </div>
      </div>
    </div>
  );
}

function CanvasSlide2Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="w-full max-w-[390px] rounded-2xl border border-white/[0.11] bg-[#1a1a1a] p-4 shadow-2xl">
        {/* Search bar */}
        <div className="flex items-center justify-between rounded-xl border border-[#FFD43B]/50 bg-[#0f0f0f] px-3 py-2">
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <Search className="h-3.5 w-3.5 text-[#FFE08A]" />
            <span>Clínica Auro...</span>
          </div>
          <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
            Ctrl K
          </kbd>
        </div>

        {/* Folder rows */}
        <div className="mt-3 space-y-1.5">
          {[
            { name: 'Clínica Aurora', folder: 'Clientes', color: '#FFD43B', active: true },
            { name: 'Lançamento Produto X', folder: 'Ofertas', color: '#10B981', active: false },
            { name: 'Tráfego Instagram', folder: 'Marca Própria', color: '#FFD43B', active: false },
          ].map((row) => (
            <div
              key={row.name}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                row.active
                  ? 'bg-[#FFD43B]/18 text-white'
                  : 'bg-white/[0.02] text-zinc-400'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: row.color }} />
                <span className="font-medium">{row.name}</span>
              </div>
              <span className="text-[10.5px] text-zinc-500">{row.folder}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CanvasSlide3Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="flex items-center gap-5">
        {/* Mini Exported PDF Page */}
        <div className="relative w-44 rounded-xl border border-white/[0.12] bg-[#1a1a1a] p-3.5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
            <TramaLogo className="text-[11px]" markClassName="h-3.5 w-3.5" />
            <span className="font-mono text-[9px] text-emerald-400">PDF · 3x</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-1.5">
            <div className="h-10 flex-1 rounded-md border border-[#FFD43B]/45 bg-[#17203B]" />
            <div className="h-0.5 w-3 btn-gold" />
            <div className="h-10 flex-1 rounded-md border border-emerald-500/45 bg-[#122620]" />
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-1.5 w-24 rounded-full bg-white/20" />
            <div className="h-1.5 w-16 rounded-full bg-white/10" />
          </div>
        </div>

        {/* Format choices */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5">
            <Download className="h-4 w-4 text-emerald-400" />
            <div>
              <div className="text-xs font-semibold text-white">PNG Alta Definição</div>
              <div className="font-mono text-[10px] text-emerald-300">Pronto p/ WhatsApp</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#1a1a1a] px-3.5 py-2.5">
            <FileText className="h-4 w-4 text-[#FFE08A]" />
            <div>
              <div className="text-xs font-semibold text-white">PDF Apresentação</div>
              <div className="font-mono text-[10px] text-zinc-400">Sócios e clientes</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnatomySlide1Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="flex w-full max-w-[440px] items-center gap-5">
        {/* Miniature 9:16 Vertical Ad Frame */}
        <div className="relative flex h-44 w-28 shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.14] bg-gradient-to-b from-[#1A2036] via-[#1a1a1a] to-[#121212] p-2.5 shadow-2xl">
          <div className="flex items-center justify-between text-[9px] text-zinc-400">
            <span>Reels 9:16</span>
            <span className="font-mono tabular-nums">0:30</span>
          </div>
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-white">
            <Play className="h-4 w-4 fill-white" />
          </div>
          <div className="rounded-lg btn-gold py-1 text-center text-[9px] font-semibold text-zinc-950">
            Saiba mais
          </div>
        </div>

        {/* 4 Clean Breakdown Blocks */}
        <div className="flex-1 space-y-2">
          {[
            { time: '0–3s', name: 'Gancho', accent: 'text-[#FFD43B]', border: 'border-[#FFD43B]/35 bg-[#FFD43B]/[0.06]' },
            { time: '3–12s', name: 'Dor do cliente', accent: 'text-[#FFE08A]', border: 'border-[#FFD43B]/35 bg-[#FFD43B]/[0.07]' },
            { time: '12–25s', name: 'Prova & oferta', accent: 'text-emerald-400', border: 'border-emerald-500/35 bg-emerald-500/[0.07]' },
            { time: '25–30s', name: 'Chamada (CTA)', accent: 'text-white', border: 'border-white/15 bg-white/[0.04]' },
          ].map((block) => (
            <div
              key={block.name}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2 ${block.border}`}
            >
              <span className="text-xs font-semibold text-white">{block.name}</span>
              <span className={`font-mono text-[11px] font-semibold tabular-nums ${block.accent}`}>
                {block.time}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AnatomySlide2Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="w-full max-w-[400px] rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-5 shadow-2xl">
        <div className="text-[11px] text-[#FFE08A]">
          Vídeo 9:16 · Meta Ads · Fundo de Funil
        </div>
        <div className="mt-1 font-display text-base font-semibold text-white">
          Anúncio Oferta Direta WhatsApp
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-4">
          <div className="rounded-xl bg-[#0f0f0f] p-3 text-center">
            <div className="text-[10px] text-zinc-500">CTR</div>
            <div className="mt-1 font-mono text-base font-semibold text-white tabular-nums">
              2,8%
            </div>
          </div>
          <div className="rounded-xl bg-[#0f0f0f] p-3 text-center">
            <div className="text-[10px] text-zinc-500">Gancho 3s</div>
            <div className="mt-1 font-mono text-base font-semibold text-[#FFE08A] tabular-nums">
              41%
            </div>
          </div>
          <div className="rounded-xl bg-[#0f0f0f] p-3 text-center">
            <div className="text-[10px] text-zinc-500">ROAS</div>
            <div className="mt-1 font-mono text-base font-semibold text-emerald-400 tabular-nums">
              4,5x
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnatomySlide3Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="flex w-full max-w-[430px] items-center gap-3">
        <div className="flex-1 rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10.5px] text-[#FFD43B]">01. Gancho (0–3s)</span>
            <span className="inline-flex items-center gap-1 rounded-md btn-gold px-2 py-1 text-[10px] font-semibold text-zinc-950">
              <Copy className="h-3 w-3" />
              Copiar
            </span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-2 w-full rounded-full bg-white/20" />
            <div className="h-2 w-4/5 rounded-full bg-white/12" />
          </div>
        </div>

        <ArrowRight className="h-5 w-5 shrink-0 text-[#FFE08A]" />

        <div className="w-36 shrink-0 rounded-2xl border border-emerald-500/40 bg-[#10221B] p-4 shadow-xl">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            <span>Roteiro pronto</span>
          </div>
          <div className="mt-2.5 text-xs font-medium text-white">Gravar novo vídeo</div>
          <div className="mt-1 font-mono text-[10px] text-emerald-400/80">Em 5 min</div>
        </div>
      </div>
    </div>
  );
}

function PromptsSlide1Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="w-full max-w-[420px] rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-5 shadow-2xl">
        <div className="font-mono text-[10.5px] text-zinc-500">Modelo do prompt</div>
        <p className="mt-3 text-sm leading-loose text-zinc-200">
          Crie 5 ganchos de anúncio para{' '}
          <span className="rounded-md border border-[#FFD43B]/50 bg-[#FFD43B]/20 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#FFE8A3]">
            {'{{produto}}'}
          </span>{' '}
          focado em{' '}
          <span className="rounded-md border border-emerald-500/45 bg-emerald-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-emerald-300">
            {'{{publico}}'}
          </span>{' '}
          que quer resolver{' '}
          <span className="rounded-md border border-[#FFD43B]/45 bg-[#FFD43B]/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#FFE071]">
            {'{{dor}}'}
          </span>
          .
        </p>
      </div>
    </div>
  );
}

function PromptsSlide2Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-5">
      <div className="flex w-full max-w-[450px] items-center gap-3">
        {/* Left: Auto-generated inputs */}
        <div className="w-44 shrink-0 space-y-2.5 rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-3.5 shadow-xl">
          <div>
            <div className="text-[10px] text-zinc-400">Produto</div>
            <div className="mt-1 rounded-lg border border-[#FFD43B]/45 bg-[#0f0f0f] px-2.5 py-1.5 text-xs font-medium text-white">
              Implante Dental
            </div>
          </div>
          <div>
            <div className="text-[10px] text-zinc-400">Público</div>
            <div className="mt-1 rounded-lg border border-emerald-500/45 bg-[#0f0f0f] px-2.5 py-1.5 text-xs font-medium text-white">
              Acima de 45 anos
            </div>
          </div>
        </div>

        <ArrowRight className="h-5 w-5 shrink-0 text-[#FFE08A]" />

        {/* Right: Assembled output */}
        <div className="flex-1 rounded-2xl border border-emerald-500/35 bg-[#101F1A] p-4 shadow-xl">
          <div className="font-mono text-[10px] text-emerald-400">Prompt montado</div>
          <p className="mt-2 text-xs leading-relaxed text-zinc-200">
            “Crie 5 ganchos de anúncio para{' '}
            <strong className="text-white">Implante Dental</strong> focado em{' '}
            <strong className="text-emerald-300">Acima de 45 anos</strong>...”
          </p>
        </div>
      </div>
    </div>
  );
}

function PromptsSlide3Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="w-full max-w-[390px] space-y-2">
        {[
          { title: '5 Ganchos para Reels', cat: 'Copy', fav: true, active: true },
          { title: 'Script WhatsApp Vendas', cat: 'CRM', fav: true, active: false },
          { title: 'Oferta Sazonal', cat: 'Campanha', fav: false, active: false },
        ].map((item) => (
          <div
            key={item.title}
            className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
              item.active
                ? 'border-[#FFD43B]/55 bg-[#141A30]'
                : 'border-white/[0.08] bg-[#1a1a1a]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Star
                className={`h-3.5 w-3.5 ${
                  item.fav ? 'fill-[#FFD43B] text-[#FFD43B]' : 'text-zinc-600'
                }`}
              />
              <div>
                <div className="text-xs font-semibold text-white">{item.title}</div>
                <div className="text-[10px] text-zinc-500">{item.cat}</div>
              </div>
            </div>
            {item.active && (
              <span className="inline-flex items-center gap-1 rounded-lg btn-gold px-2.5 py-1 text-[10.5px] font-semibold text-zinc-950">
                <Copy className="h-3 w-3" />
                Copiar
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RepositorySlide1Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-5">
      <div className="grid w-full max-w-[440px] grid-cols-3 gap-3">
        {[
          { channel: 'Meta Ads', title: 'Estático Oferta', accent: '#FFD43B', bar: 'w-14' },
          { channel: 'Landing Page', title: 'Dobra Principal', accent: '#06B6D4', bar: 'w-16' },
          { channel: 'TikTok', title: 'Vídeo UGC', accent: '#EC4899', bar: 'w-12' },
        ].map((card) => (
          <div
            key={card.title}
            className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#1a1a1a] shadow-xl"
          >
            <div className="flex h-20 flex-col justify-end bg-[#222222] p-2.5">
              <div
                className={`h-2 ${card.bar} rounded-full`}
                style={{ backgroundColor: card.accent }}
              />
              <div className="mt-1.5 h-1.5 w-10 rounded-full bg-white/20" />
            </div>
            <div className="p-2.5">
              <div className="text-[9.5px] font-medium" style={{ color: card.accent }}>
                {card.channel}
              </div>
              <div className="mt-0.5 truncate text-[11px] font-semibold text-white">
                {card.title}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RepositorySlide2Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="w-full max-w-[380px] rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-4 shadow-2xl">
        <div className="flex items-center justify-between text-xs">
          <span className="font-display font-semibold text-white">Antes de subir anúncio</span>
          <span className="font-mono text-[11px] text-[#FFE08A] tabular-nums">3/4</span>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full w-3/4 rounded-full btn-gold" />
        </div>
        <div className="mt-3.5 space-y-2 text-xs">
          {[
            { label: 'Testar link do WhatsApp no celular', done: true },
            { label: 'Conferir pixel e eventos', done: true },
            { label: 'Subir 3 variações de criativo', done: true },
            { label: 'Revisar orçamento diário', done: false },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-2.5">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  row.done
                    ? 'border-[#FFD43B] btn-gold text-zinc-950'
                    : 'border-zinc-600 bg-transparent'
                }`}
              >
                {row.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className={row.done ? 'text-zinc-500 line-through' : 'text-zinc-100'}>
                {row.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RepositorySlide3Visual() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121212] px-6">
      <div className="flex items-center gap-4">
        <div className="w-36 rounded-2xl border border-emerald-500/40 bg-[#10221B] p-4 text-center shadow-xl">
          <div className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">100%</div>
          <div className="mt-1 text-xs font-medium text-white">Campanha no ar</div>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#FFD43B]/45 bg-[#FFD43B]/15 text-[#FFE08A]">
          <RotateCcw className="h-4 w-4" />
        </div>

        <div className="w-36 rounded-2xl border border-white/[0.1] bg-[#1a1a1a] p-4 text-center shadow-xl">
          <div className="font-mono text-lg font-semibold text-zinc-200 tabular-nums">0 / 4</div>
          <div className="mt-1 text-xs font-medium text-zinc-300">Próximo cliente</div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  DEDICATED DECKS — ONE FOCUSED VISUAL GUIDE PER SECTION                    */
/* -------------------------------------------------------------------------- */

const GUIDE_DECKS: Record<GuideDeckId, GuideDeck> = {
  canvas: {
    id: 'canvas',
    sectionName: 'Guia · Lousa Estratégica',
    finalCtaLabel: 'Ir para a lousa',
    slides: [
      {
        id: 'canvas-1',
        title: 'Desenhe do anúncio até a venda',
        caption: 'Conecte Meta, Instagram e WhatsApp para enxergar o caminho completo do cliente.',
        renderVisual: CanvasSlide1Visual,
      },
      {
        id: 'canvas-2',
        title: 'Separe por pastas e pule com Ctrl + K',
        caption: 'Organize produtos ou clientes em Espaços e abra qualquer lousa em 1 segundo.',
        renderVisual: CanvasSlide2Visual,
      },
      {
        id: 'canvas-3',
        title: 'Exporte em PNG ou PDF para alinhar',
        caption: 'Envie o funil pronto para sócios, equipe comercial ou aprovação do cliente.',
        renderVisual: CanvasSlide3Visual,
      },
    ],
  },
  anatomy: {
    id: 'anatomy',
    sectionName: 'Guia · Anatomia de Anúncios',
    finalCtaLabel: 'Criar primeira anatomia',
    slides: [
      {
        id: 'anatomy-1',
        title: 'Quebre o anúncio que vende em blocos',
        caption: 'Separe em Gancho, Dor, Prova e CTA para repetir o que dá resultado.',
        renderVisual: AnatomySlide1Visual,
      },
      {
        id: 'anatomy-2',
        title: 'Salve as métricas que validam a peça',
        caption: 'Anote CTR, retenção de 3s e ROAS para saber qual formato vale escalar.',
        renderVisual: AnatomySlide2Visual,
      },
      {
        id: 'anatomy-3',
        title: 'Copie e grave novos criativos em minutos',
        caption: 'Use seus blocos salvos como roteiro pronto sem começar do zero.',
        renderVisual: AnatomySlide3Visual,
      },
    ],
  },
  prompts: {
    id: 'prompts',
    sectionName: 'Guia · Biblioteca de Prompts',
    finalCtaLabel: 'Criar primeiro prompt',
    slides: [
      {
        id: 'prompts-1',
        title: 'Escreva com campos automáticos',
        caption: 'Use {{produto}} ou {{publico}} uma vez e reaproveite para qualquer oferta.',
        renderVisual: PromptsSlide1Visual,
      },
      {
        id: 'prompts-2',
        title: 'Preencha só os dados do negócio',
        caption: 'As variáveis viram um formulário simples que monta o prompt na hora.',
        renderVisual: PromptsSlide2Visual,
      },
      {
        id: 'prompts-3',
        title: 'Favorite e copie com 1 clique',
        caption: 'Deixe seus comandos de copy, roteiro e WhatsApp sempre prontos para usar.',
        renderVisual: PromptsSlide3Visual,
      },
    ],
  },
  repository: {
    id: 'repository',
    sectionName: 'Guia · Referências & Playbooks',
    finalCtaLabel: 'Salvar primeira referência',
    slides: [
      {
        id: 'repo-1',
        title: 'Guarde anúncios e páginas que convertem',
        caption: 'Suba prints de inspiração e anote em 1 linha por que aquela peça funciona.',
        renderVisual: RepositorySlide1Visual,
      },
      {
        id: 'repo-2',
        title: 'Transforme processos em Checklists',
        caption: 'Crie listas como “Antes de subir anúncio” para evitar erros operacionais.',
        renderVisual: RepositorySlide2Visual,
      },
      {
        id: 'repo-3',
        title: 'Conclua e resete na próxima campanha',
        caption: 'Reaproveite o mesmo playbook em cada novo lançamento ou cliente.',
        renderVisual: RepositorySlide3Visual,
      },
    ],
  },
};

function resolveDeckId(step: GuideStepId): GuideDeckId {
  if (step === 'workflow') return 'canvas';
  return step;
}

interface ProductivityGuideModalProps {
  open: boolean;
  initialStep?: GuideStepId;
  autoOpenedContext?: 'anatomy' | 'prompts' | 'repository' | null;
  autoOpenDisabled?: boolean;
  onToggleAutoOpenDisabled?: (disabled: boolean) => void;
  onClose: () => void;
  onExecuteStepAction: (stepId: GuideStepId) => void;
}

export const ProductivityGuideModal: React.FC<ProductivityGuideModalProps> = ({
  open,
  initialStep = 'canvas',
  autoOpenDisabled = false,
  onToggleAutoOpenDisabled,
  onClose,
  onExecuteStepAction,
}) => {
  const deckId = resolveDeckId(initialStep);
  const deck = GUIDE_DECKS[deckId];
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setSlideIdx(0);
    }
  }, [open, deckId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') {
        setSlideIdx((idx) => Math.min(deck.slides.length - 1, idx + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((idx) => Math.max(0, idx - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, deck.slides.length, onClose]);

  if (!open) return null;

  const slide = deck.slides[slideIdx] ?? deck.slides[0];
  const isFirst = slideIdx === 0;
  const isLast = slideIdx === deck.slides.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={deck.sectionName}
    >
      <div
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0e0e0e] shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Minimal Top Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-medium text-zinc-200">{deck.sectionName}</span>
            <span aria-hidden="true" className="text-zinc-700">
              ·
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {slideIdx + 1} / {deck.slides.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Big Illustrative Visual Stage (1 Focused Concept at a Time) */}
        <div className="px-5">
          <div className="h-60 w-full overflow-hidden rounded-2xl border border-white/[0.08] sm:h-64">
            {slide.renderVisual()}
          </div>
        </div>

        {/* Ultra-Concise Title + 1-Line Caption */}
        <div className="px-6 pt-6 pb-5 text-center">
          <h2
            className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl"
            style={{ textWrap: 'balance' }}
          >
            {slide.title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
            {slide.caption}
          </p>

          {/* Clickable Visual Step Bars */}
          <div className="mt-5 flex items-center justify-center gap-2" role="tablist">
            {deck.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === slideIdx}
                aria-label={`Passo ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === slideIdx
                    ? 'w-8 bg-[#FFD43B]'
                    : idx < slideIdx
                      ? 'w-4 bg-[#FFD43B]/45 hover:bg-[#FFD43B]/70'
                      : 'w-4 bg-white/15 hover:bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Focused Bottom Navigation Bar */}
        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] bg-[#131313] px-5 py-3.5">
          <div className="flex items-center">
            {isFirst ? (
              onToggleAutoOpenDisabled ? (
                <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-zinc-500 hover:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={autoOpenDisabled}
                    onChange={(e) => onToggleAutoOpenDisabled(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-white/20 bg-[#1a1a1a] accent-[#FFD43B]"
                  />
                  <span>Não abrir automaticamente</span>
                </label>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-medium text-zinc-400 hover:text-white"
                >
                  Pular
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => setSlideIdx((idx) => Math.max(0, idx - 1))}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Voltar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isLast ? (
              <button
                type="button"
                onClick={() => setSlideIdx((idx) => Math.min(deck.slides.length - 1, idx + 1))}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl btn-gold px-4 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap"
              >
                <span>Próximo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onExecuteStepAction(deck.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl btn-gold px-4 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap"
              >
                <span>{deck.finalCtaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
