import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, Library, MessageCircle, Plus, Sheet, Sparkles, X } from 'lucide-react';
import { BoardTemplateId } from '../types';

/* ------------------------------------------------------------------ */
/* Animações (CSS puro, em loop, respeitam prefers-reduced-motion)     */
/* ------------------------------------------------------------------ */
const TOUR_CSS = `
.wt-pop { opacity: 0; transform: translateY(8px) scale(.92); animation: wtPop 6s cubic-bezier(.34,1.4,.64,1) infinite; transform-box: fill-box; transform-origin: center; }
@keyframes wtPop { 0% { opacity: 0; transform: translateY(8px) scale(.92); } 8%, 88% { opacity: 1; transform: none; } 100% { opacity: 0; } }
.wt-draw { stroke-dasharray: 120; stroke-dashoffset: 120; animation: wtDraw 6s ease-in-out infinite; }
@keyframes wtDraw { 0% { stroke-dashoffset: 120; } 14%, 88% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: 0; opacity: 0; } }
.wt-travel { offset-rotate: 0deg; animation: wtTravel 4.2s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes wtTravel { 0% { offset-distance: 0%; opacity: 0; } 6% { opacity: 1; } 94% { offset-distance: 100%; opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
.wt-ring { stroke-dasharray: 264; stroke-dashoffset: 264; animation: wtRing 5s cubic-bezier(.65,0,.35,1) infinite; }
@keyframes wtRing { 0% { stroke-dashoffset: 264; } 45%, 90% { stroke-dashoffset: 21; } 100% { stroke-dashoffset: 21; opacity: 0; } }
.wt-fade { opacity: 0; animation: wtFade 5s ease infinite; }
@keyframes wtFade { 0% { opacity: 0; transform: translateX(-6px); } 12%, 90% { opacity: 1; transform: none; } 100% { opacity: 0; } }
.wt-blink { animation: wtBlink 1.6s ease-in-out infinite; }
@keyframes wtBlink { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
.wt-slide-in { animation: wtIn .45s cubic-bezier(.2,.7,.2,1) both; }
@keyframes wtIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .wt-pop, .wt-draw, .wt-travel, .wt-ring, .wt-fade, .wt-blink, .wt-slide-in { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
}
`;

const Node: React.FC<{ x: number; y: number; w?: number; color: string; title: string; sub: string; delay?: number }> = ({
  x, y, w = 118, color, title, sub, delay = 0,
}) => (
  <g className="wt-pop" style={{ animationDelay: `${delay}s` }}>
    <rect x={x} y={y} width={w} height={54} rx={12} fill="#161616" stroke={color} strokeWidth={1.6} />
    <rect x={x + 12} y={y + 11} width={24} height={4} rx={2} fill={color} />
    <text x={x + 12} y={y + 32} fill="#f4f4f5" fontSize={12} fontWeight={600} fontFamily="inherit">{title}</text>
    <text x={x + 12} y={y + 45} fill="#71717a" fontSize={9.5} fontFamily="inherit">{sub}</text>
  </g>
);

const SceneBuild = () => (
  <svg viewBox="0 0 520 230" className="h-full w-full">
    <path d="M140 60 C170 60 170 115 200 115" className="wt-draw" stroke="#52525b" strokeWidth={2} fill="none" style={{ animationDelay: '.5s' }} />
    <path d="M318 115 C348 115 348 60 378 60" className="wt-draw" stroke="#52525b" strokeWidth={2} fill="none" style={{ animationDelay: '1.1s' }} />
    <path d="M318 115 C348 115 348 170 378 170" className="wt-draw" stroke="#52525b" strokeWidth={2} fill="none" style={{ animationDelay: '1.4s' }} />
    <Node x={22} y={33} color="#60a5fa" title="Campanha" sub="Meta · Cadastro" delay={0} />
    <Node x={200} y={88} color="#FFD43B" title="Anúncio" sub="Vídeo 9:16" delay={0.35} />
    <Node x={378} y={33} w={120} color="#a78bfa" title="Formulário" sub="2 perguntas" delay={0.9} />
    <Node x={378} y={143} w={120} color="#34d399" title="WhatsApp" sub="Atendimento" delay={1.2} />
    <g className="wt-pop" style={{ animationDelay: '1.8s' }}>
      <circle cx={262} cy={196} r={13} fill="#FFD43B" />
      <path d="M262 190 v12 M256 196 h12" stroke="#111" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  </svg>
);

const SceneJourney = () => {
  const path = 'M70 115 H190 M190 115 H310 M310 115 C350 115 350 60 400 60';
  return (
    <svg viewBox="0 0 520 230" className="h-full w-full">
      <path d="M100 115 H190" stroke="#3f3f46" strokeWidth={2} />
      <path d="M248 115 H310" stroke="#3f3f46" strokeWidth={2} />
      <path d="M368 115 C400 115 400 60 430 60" stroke="#3f3f46" strokeWidth={2} fill="none" />
      <path d="M368 115 C400 115 400 170 430 170" stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 5" fill="none" />
      <rect x={38} y={92} width={62} height={46} rx={11} fill="#161616" stroke="#FFD43B" strokeWidth={1.6} />
      <text x={69} y={119} textAnchor="middle" fill="#f4f4f5" fontSize={11} fontWeight={600}>Anúncio</text>
      <rect x={190} y={92} width={58} height={46} rx={11} fill="#161616" stroke="#a78bfa" strokeWidth={1.6} />
      <text x={219} y={119} textAnchor="middle" fill="#f4f4f5" fontSize={11} fontWeight={600}>Form</text>
      <rect x={310} y={92} width={58} height={46} rx={11} fill="#161616" stroke="#34d399" strokeWidth={1.6} />
      <text x={339} y={119} textAnchor="middle" fill="#f4f4f5" fontSize={11} fontWeight={600}>Planilha</text>
      <rect x={430} y={38} width={70} height={44} rx={11} fill="#161616" stroke="#34d399" strokeWidth={1.6} />
      <text x={465} y={64} textAnchor="middle" fill="#f4f4f5" fontSize={11} fontWeight={600}>E-mail</text>
      <rect x={430} y={148} width={70} height={44} rx={11} fill="#161616" stroke="#22c55e" strokeWidth={1.6} />
      <text x={465} y={174} textAnchor="middle" fill="#f4f4f5" fontSize={11} fontWeight={600}>WhatsApp</text>
      <g>
        <rect x={378} y={30} width={44} height={16} rx={8} fill="#0f2a1d" />
        <text x={400} y={41} textAnchor="middle" fill="#6ee7b7" fontSize={8.5} fontWeight={700}>⚡ AUTO</text>
        <rect x={370} y={186} width={56} height={16} rx={8} fill="#2a1d05" />
        <text x={398} y={197} textAnchor="middle" fill="#fcd34d" fontSize={8.5} fontWeight={700}>✋ MANUAL</text>
      </g>
      <circle r={7} fill="#FFD43B" className="wt-travel" style={{ offsetPath: `path('${path}')` } as React.CSSProperties} />
      <circle r={13} fill="#FFD43B" opacity={0.18} className="wt-travel" style={{ offsetPath: `path('${path}')` } as React.CSSProperties} />
    </svg>
  );
};

const SceneAudit = () => (
  <svg viewBox="0 0 520 230" className="h-full w-full">
    <circle cx={120} cy={115} r={42} stroke="#262626" strokeWidth={10} fill="none" />
    <circle cx={120} cy={115} r={42} stroke="#FFD43B" strokeWidth={10} fill="none" strokeLinecap="round" transform="rotate(-90 120 115)" className="wt-ring" />
    <text x={120} y={121} textAnchor="middle" fill="#fff" fontSize={24} fontWeight={700}>92</text>
    <text x={120} y={178} textAnchor="middle" fill="#a1a1aa" fontSize={11}>saúde do funil</text>
    {[
      { y: 52, c: '#fb7185', t: 'Formulário sem planilha ligada', d: 0.4 },
      { y: 96, c: '#fbbf24', t: 'Anúncio sem link de destino', d: 0.9 },
      { y: 140, c: '#60a5fa', t: 'Dica: defina quem chama no WhatsApp', d: 1.4 },
    ].map((r) => (
      <g key={r.y} className="wt-fade" style={{ animationDelay: `${r.d}s` }}>
        <rect x={210} y={r.y} width={290} height={34} rx={10} fill="#161616" stroke="#2a2a2a" />
        <circle cx={228} cy={r.y + 17} r={5} fill={r.c} />
        <text x={242} y={r.y + 21} fill="#e4e4e7" fontSize={11.5}>{r.t}</text>
      </g>
    ))}
  </svg>
);

const ScenePresent = () => (
  <svg viewBox="0 0 520 230" className="h-full w-full">
    <g className="wt-pop">
      <rect x={30} y={40} width={200} height={140} rx={16} fill="#141414" stroke="#3f3f46" />
      {[60, 110, 160].map((x, i) => (
        <rect key={x} x={x - 10} y={90 + (i === 1 ? -14 : 0)} width={42} height={26} rx={6} fill="#1d1d1d" stroke={['#60a5fa', '#FFD43B', '#34d399'][i]} />
      ))}
      <text x={46} y={64} fill="#a1a1aa" fontSize={10}>Clínica Aurora · Funil</text>
      <rect x={46} y={150} width={84} height={18} rx={6} fill="#FFD43B" />
      <text x={88} y={163} textAnchor="middle" fill="#111" fontSize={9.5} fontWeight={700}>Exportar PDF</text>
    </g>
    <path d="M240 110 H282" stroke="#FFD43B" strokeWidth={2} strokeDasharray="4 5" className="wt-blink" />
    <g className="wt-pop" style={{ animationDelay: '.6s' }}>
      <rect x={292} y={30} width={196} height={70} rx={14} fill="#17140a" stroke="#FFD43B" strokeOpacity={0.5} />
      <text x={308} y={56} fill="#fde68a" fontSize={10} fontWeight={700}>BIBLIOTECA</text>
      <text x={308} y={76} fill="#f4f4f5" fontSize={12} fontWeight={600}>Lead Ads para clínicas</text>
      <text x={308} y={91} fill="#a1a1aa" fontSize={9.5}>sem dados do cliente</text>
    </g>
    <g className="wt-pop" style={{ animationDelay: '1.1s' }}>
      <rect x={292} y={120} width={196} height={70} rx={14} fill="#141414" stroke="#3f3f46" />
      <text x={308} y={146} fill="#a1a1aa" fontSize={10} fontWeight={700}>PDF PARA O CLIENTE</text>
      <text x={308} y={166} fill="#f4f4f5" fontSize={12} fontWeight={600}>Estratégia + Raio-X</text>
      <text x={308} y={181} fill="#a1a1aa" fontSize={9.5}>pronto para apresentar</text>
    </g>
  </svg>
);

const STEPS = [
  {
    eyebrow: 'Passo 1',
    title: 'Monte o funil em blocos',
    text: 'Arraste campanha, anúncio, formulário, landing page e WhatsApp. Ligue os blocos e o desenho vira a estratégia.',
    Scene: SceneBuild,
  },
  {
    eyebrow: 'Passo 2',
    title: 'Mostre para onde o lead vai',
    text: 'Cada ligação diz se a passagem é automática ou depende do time. Fica claro onde o lead pode se perder.',
    Scene: SceneJourney,
  },
  {
    eyebrow: 'Passo 3',
    title: 'O Raio-X acha os furos',
    text: 'Uma nota de saúde do funil e a lista do que falta: link sem destino, formulário sem planilha, atendimento sem dono.',
    Scene: SceneAudit,
  },
  {
    eyebrow: 'Passo 4',
    title: 'Apresente e reaproveite',
    text: 'Exporte em PDF para o cliente e, nos planos pagos, publique ou duplique estratégias prontas da Biblioteca.',
    Scene: ScenePresent,
  },
];

interface WelcomeTourProps {
  open: boolean;
  userName?: string;
  onClose: () => void;
  onCreateFirst: () => void;
}

export const WelcomeTour: React.FC<WelcomeTourProps> = ({ open, userName, onClose, onCreateFirst }) => {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;

  useEffect(() => {
    if (open) setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStep((s) => Math.min(STEPS.length - 1, s + 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const { Scene, eyebrow, title, text } = STEPS[step];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Tour do Trama">
      <style>{TOUR_CSS}</style>
      <div className="relative w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#0e0e0e] shadow-2xl">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[560px] -translate-x-1/2 rounded-full bg-[#FFD43B]/[0.10] blur-[90px]" />
        <button type="button" onClick={onClose} aria-label="Fechar tour" className="absolute top-4 right-4 z-10 rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-white">
          <X className="h-4 w-4" />
        </button>

        <div className="relative px-7 pt-7">
          {step === 0 && (
            <p className="mb-1 text-sm text-zinc-400">
              {userName ? `Bem-vindo(a), ${userName}!` : 'Bem-vindo(a)!'} Em 30 segundos você entende o Trama.
            </p>
          )}
          <div key={step} className="wt-slide-in">
            <div className="mt-2 h-[230px] rounded-2xl border border-white/[0.06] bg-[radial-gradient(ellipse_at_top,#1a1708,transparent_70%),#0b0b0b]">
              <Scene />
            </div>
            <p className="mt-6 text-[11px] font-semibold tracking-[0.25em] text-gold-400 uppercase">{eyebrow}</p>
            <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-white">{title}</h2>
            <p className="mt-2 max-w-lg text-[14.5px] leading-relaxed text-zinc-400">{text}</p>
          </div>
        </div>

        <div className="relative mt-7 flex items-center justify-between gap-3 border-t border-white/[0.06] px-7 py-5">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Ir para o passo ${i + 1}`}
                onClick={() => setStep(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-7 bg-[#FFD43B]' : 'w-1.5 bg-white/20 hover:bg-white/40'}`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <button type="button" onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-zinc-400 hover:text-white">
                <ArrowLeft className="h-4 w-4" /> Voltar
              </button>
            ) : (
              <button type="button" onClick={onClose} className="rounded-xl px-3 py-2.5 text-sm text-zinc-500 hover:text-white">
                Pular
              </button>
            )}
            {last ? (
              <button type="button" onClick={onCreateFirst} className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
                <Plus className="h-4 w-4" /> Criar minha primeira lousa
              </button>
            ) : (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
                Próximo <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Estado vazio da área de lousas                                       */
/* ------------------------------------------------------------------ */
const STARTERS: { id: BoardTemplateId; title: string; text: string; Icon: React.ComponentType<{ className?: string }>; accent: string }[] = [
  { id: 'lead_form_funnel', title: 'Formulário nativo → Planilha', text: 'Lead Ads com qualificação e abordagem no WhatsApp.', Icon: Sheet, accent: 'text-violet-300' },
  { id: 'whatsapp_funnel', title: 'Clique para WhatsApp', text: 'Anúncio levando direto para a conversa.', Icon: MessageCircle, accent: 'text-emerald-300' },
  { id: 'lp_funnel', title: 'Landing page + CRM', text: 'Captura em página e passagem para o comercial.', Icon: Sparkles, accent: 'text-sky-300' },
];

export const EmptyBoardsState: React.FC<{
  onCreate: (template?: BoardTemplateId) => void;
  onOpenTour: () => void;
  onOpenLibrary: () => void;
}> = ({ onCreate, onOpenTour, onOpenLibrary }) => (
  <div className="flex h-full w-full items-center justify-center overflow-y-auto px-5 pt-20 pb-10">
    <style>{TOUR_CSS}</style>
    <div className="w-full max-w-3xl text-center">
      <div className="mx-auto h-[170px] max-w-md opacity-90">
        <SceneBuild />
      </div>
      <p className="mt-4 text-[11px] font-semibold tracking-[0.25em] text-gold-400 uppercase">Seu espaço está pronto</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">Crie a primeira lousa do seu cliente</h1>
      <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-zinc-400">
        Comece de um modelo pronto e troque os textos — ou parta do zero. Dá para mudar tudo depois.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
        {STARTERS.map(({ id, title, text, Icon, accent }) => (
          <button
            key={id}
            type="button"
            onClick={() => onCreate(id)}
            className="group rounded-2xl border border-white/[0.08] bg-[#131313] p-4 transition-all hover:-translate-y-0.5 hover:border-gold-400/40 hover:bg-[#17150c]"
          >
            <Icon className={`h-5 w-5 ${accent}`} />
            <div className="mt-3 text-sm font-semibold text-white">{title}</div>
            <div className="mt-1 text-xs leading-relaxed text-zinc-500">{text}</div>
            <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-gold-300 opacity-70 transition-opacity group-hover:opacity-100">
              Usar modelo <ArrowRight className="h-3 w-3" />
            </div>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => onCreate()} className="btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold">
          <Plus className="h-4 w-4" /> Lousa em branco
        </button>
        <button type="button" onClick={onOpenTour} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white">
          <Compass className="h-4 w-4" /> Ver o tour de novo
        </button>
        <button type="button" onClick={onOpenLibrary} className="inline-flex items-center gap-2 rounded-xl border border-white/[0.1] px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white">
          <Library className="h-4 w-4" /> Explorar a Biblioteca
        </button>
      </div>
    </div>
  </div>
);
