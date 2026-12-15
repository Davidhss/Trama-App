import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { applyActionCode, confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../firebase';
import { TramaLogo } from './TramaLogo';

/**
 * Página própria para os links de e-mail do Firebase (confirmar e-mail, redefinir senha).
 * Configure no Firebase Console → Authentication → Templates → "Personalizar URL de ação":
 *   https://SEU-DOMINIO/auth/action
 */

type Phase = 'working' | 'verified' | 'reset-form' | 'reset-done' | 'error';

export const isAuthActionUrl = () => {
  const q = new URLSearchParams(window.location.search);
  return window.location.pathname.startsWith('/auth/action') && Boolean(q.get('mode') && q.get('oobCode'));
};

const FlowCheck: React.FC<{ done: boolean }> = ({ done }) => (
  <svg viewBox="0 0 360 120" className="mx-auto w-full max-w-[360px]" aria-hidden="true">
    <defs>
      <linearGradient id="aa-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="360" y2="0">
        <stop offset="0" stopColor="#FFE58A" />
        <stop offset="1" stopColor="#FFC21A" />
      </linearGradient>
    </defs>
    {/* trilhas */}
    <path d="M70 60 H150" stroke="#2a2a2a" strokeWidth="3" strokeLinecap="round" />
    <path d="M210 60 H290" stroke="#2a2a2a" strokeWidth="3" strokeLinecap="round" />
    <path d="M70 60 H150" stroke="url(#aa-gold)" strokeWidth="3" strokeLinecap="round" className="aa-draw" style={{ animationDelay: '.15s' }} />
    <path d="M210 60 H290" stroke="url(#aa-gold)" strokeWidth="3" strokeLinecap="round" className={done ? 'aa-draw' : 'opacity-0'} style={{ animationDelay: '.9s' }} />
    {/* nós */}
    <rect x="22" y="36" width="48" height="48" rx="14" fill="#151515" stroke="#60a5fa" strokeWidth="2" />
    <rect x="150" y="30" width="60" height="60" rx="18" fill="#171307" stroke="url(#aa-gold)" strokeWidth="2.5" className={done ? '' : 'aa-pulse'} />
    <rect x="290" y="36" width="48" height="48" rx="14" fill="#151515" stroke={done ? '#34d399' : '#333'} strokeWidth="2" className="transition-colors duration-700" style={{ transitionDelay: '1.3s' }} />
    {/* check central */}
    {done ? (
      <path d="M166 61 L176 71 L195 50" fill="none" stroke="#FFD43B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="aa-draw" style={{ animationDelay: '.5s' }} />
    ) : (
      <circle cx="180" cy="60" r="6" fill="#FFD43B" className="aa-pulse" />
    )}
    <circle cx="46" cy="60" r="5" fill="#60a5fa" />
    {done && <circle cx="314" cy="60" r="5" fill="#34d399" className="aa-pop" style={{ animationDelay: '1.4s' }} />}
  </svg>
);

const Confetti: React.FC = () => {
  const bits = useMemo(
    () =>
      Array.from({ length: 26 }).map((_, i) => ({
        left: Math.random() * 100,
        delay: 0.6 + Math.random() * 0.9,
        dur: 2.4 + Math.random() * 1.6,
        size: 4 + Math.random() * 5,
        color: ['#FFD43B', '#FFE58A', '#60a5fa', '#34d399', '#ffffff'][i % 5],
        round: i % 3 === 0,
      })),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          className="aa-confetti absolute -top-4"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.round ? b.size : b.size * 1.8,
            background: b.color,
            borderRadius: b.round ? '50%' : 2,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
          }}
        />
      ))}
    </div>
  );
};

export const AuthActionPage: React.FC = () => {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const mode = params.get('mode');
  const oobCode = params.get('oobCode') ?? '';
  const continueUrl = params.get('continueUrl');
  const [phase, setPhase] = useState<Phase>('working');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);

  const goToApp = () => {
    let target = '/';
    try {
      if (continueUrl && new URL(continueUrl).origin === window.location.origin) target = continueUrl;
    } catch {
      /* ignora continueUrl inválida */
    }
    window.location.replace(target);
  };

  useEffect(() => {
    document.title = 'Trama · Confirmação';
    const run = async () => {
      try {
        if (mode === 'verifyEmail' || mode === 'recoverEmail') {
          await applyActionCode(auth, oobCode);
          if (auth.currentUser) await auth.currentUser.reload().catch(() => undefined);
          setPhase('verified');
        } else if (mode === 'resetPassword') {
          setEmail(await verifyPasswordResetCode(auth, oobCode));
          setPhase('reset-form');
        } else {
          throw new Error('unknown-mode');
        }
      } catch (err) {
        const code = (err as { code?: string }).code ?? '';
        setError(
          code.includes('expired')
            ? 'Este link expirou. Peça um novo e-mail de confirmação na tela de login.'
            : code.includes('invalid')
              ? 'Este link já foi usado ou não é mais válido. Se você já confirmou, é só entrar.'
              : 'Não conseguimos validar este link. Tente abrir de novo pelo e-mail.'
        );
        setPhase('error');
      }
    };
    void run();
  }, [mode, oobCode]);

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError('A senha precisa ter pelo menos 6 caracteres.');
    setSaving(true);
    setError('');
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setPhase('reset-done');
    } catch {
      setError('Não foi possível salvar a nova senha. Peça um novo link.');
    } finally {
      setSaving(false);
    }
  };

  const success = phase === 'verified' || phase === 'reset-done';

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#070707] px-5 text-zinc-100">
      <style>{`
        .aa-draw { stroke-dasharray: 160; stroke-dashoffset: 160; animation: aaDraw .7s cubic-bezier(.65,0,.35,1) forwards; }
        @keyframes aaDraw { to { stroke-dashoffset: 0; } }
        .aa-pulse { animation: aaPulse 1.4s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
        @keyframes aaPulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .55; transform: scale(.92); } }
        .aa-pop { opacity: 0; transform-origin: center; transform-box: fill-box; animation: aaPop .45s cubic-bezier(.34,1.56,.64,1) forwards; }
        @keyframes aaPop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
        .aa-confetti { opacity: 0; animation-name: aaFall; animation-timing-function: cubic-bezier(.2,.6,.4,1); animation-fill-mode: forwards; }
        @keyframes aaFall { 0% { opacity: 0; transform: translateY(0) rotate(0); } 10% { opacity: 1; } 100% { opacity: 0; transform: translateY(105vh) rotate(540deg); } }
        .aa-rise { opacity: 0; transform: translateY(14px); animation: aaRise .7s cubic-bezier(.2,.7,.2,1) forwards; }
        @keyframes aaRise { to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .aa-draw, .aa-pulse, .aa-pop, .aa-confetti, .aa-rise { animation: none !important; opacity: 1; stroke-dashoffset: 0; transform: none; } .aa-confetti { display: none; } }
      `}</style>

      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[#FFD43B]/[0.09] blur-[120px]" />
      {success && <Confetti />}

      <div className="relative w-full max-w-md">
        <div className="aa-rise mb-8 flex justify-center">
          <TramaLogo className="text-[20px]" markClassName="h-8 w-8" />
        </div>

        <div className="aa-rise rounded-[28px] border border-white/[0.08] bg-[#0f0f0f]/90 p-8 text-center shadow-2xl backdrop-blur" style={{ animationDelay: '.1s' }}>
          {phase === 'working' && (
            <>
              <FlowCheck done={false} />
              <p className="mt-6 flex items-center justify-center gap-2 text-sm text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin text-gold-400" /> Conferindo seu link…
              </p>
            </>
          )}

          {phase === 'verified' && (
            <>
              <FlowCheck done />
              <p className="aa-rise mt-6 text-[11px] font-semibold tracking-[0.25em] text-gold-400 uppercase" style={{ animationDelay: '.6s' }}>
                {mode === 'recoverEmail' ? 'E-mail restaurado' : 'E-mail confirmado'}
              </p>
              <h1 className="aa-rise mt-2 font-display text-[26px] font-semibold leading-tight tracking-tight text-white" style={{ animationDelay: '.75s' }}>
                Pronto! Sua conta está liberada.
              </h1>
              <p className="aa-rise mt-3 text-sm leading-relaxed text-zinc-400" style={{ animationDelay: '.9s' }}>
                Agora é montar o primeiro funil. Leva menos de 2 minutos com um modelo pronto.
              </p>
              <button
                type="button"
                onClick={goToApp}
                className="aa-rise btn-gold mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold"
                style={{ animationDelay: '1.05s' }}
              >
                Abrir o Trama <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {phase === 'reset-form' && (
            <form onSubmit={submitReset} className="text-left">
              <h1 className="text-center font-display text-2xl font-semibold tracking-tight text-white">Crie sua nova senha</h1>
              <p className="mt-2 text-center text-sm text-zinc-400">para {email}</p>
              <div className="relative mt-6">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nova senha (mín. 6 caracteres)"
                  autoFocus
                  className="w-full rounded-xl border border-white/[0.1] bg-[#141414] px-4 py-3 pr-11 text-sm text-white placeholder:text-zinc-600 focus:border-gold-400/50 focus:outline-none"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label="Mostrar senha" className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 hover:text-white">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
              <button type="submit" disabled={saving} className="btn-gold mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold disabled:opacity-50">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Salvar nova senha
              </button>
            </form>
          )}

          {phase === 'reset-done' && (
            <>
              <FlowCheck done />
              <h1 className="aa-rise mt-6 font-display text-[26px] font-semibold tracking-tight text-white" style={{ animationDelay: '.6s' }}>
                Senha nova salva!
              </h1>
              <p className="aa-rise mt-3 text-sm text-zinc-400" style={{ animationDelay: '.75s' }}>Entre com ela e continue de onde parou.</p>
              <button type="button" onClick={goToApp} className="aa-rise btn-gold mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold" style={{ animationDelay: '.9s' }}>
                Entrar no Trama <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}

          {phase === 'error' && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/10 text-2xl">⏳</div>
              <h1 className="mt-5 font-display text-xl font-semibold text-white">Esse link não funcionou</h1>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{error}</p>
              <button type="button" onClick={goToApp} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.12] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.05]">
                Ir para o Trama <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-600">Trama · Estratégia de tráfego que o cliente entende</p>
      </div>
    </div>
  );
};
