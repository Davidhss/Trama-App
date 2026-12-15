import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Mail, MailCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TramaMark } from './TramaLogo';

export type AuthMode = 'login' | 'signup' | 'reset' | 'verify';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthMode;
  onClose: () => void;
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
    <path fill="#FBBC04" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
  </svg>
);

const inputCls =
  'h-11 w-full rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-[#FFD43B]/60 focus:bg-white/[0.05] focus:outline-none';

export const AuthModal: React.FC<AuthModalProps> = ({ open, initialMode, onClose }) => {
  const {
    signingIn,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    resendVerification,
    checkVerification,
    logout,
    pendingVerificationUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setMode(pendingVerificationUser ? 'verify' : initialMode);
      setNotice(null);
      clearAuthError();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialMode]);

  useEffect(() => {
    if (pendingVerificationUser) setMode('verify');
  }, [pendingVerificationUser]);

  useEffect(() => {
    if (open && mode !== 'verify') {
      const t = window.setTimeout(() => firstFieldRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mode !== 'verify') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, mode, onClose]);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    clearAuthError();
    setNotice(null);
    setMode(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (mode === 'login') {
      await signInWithEmail(email, password);
    } else if (mode === 'signup') {
      await signUpWithEmail(name, email, password);
    } else if (mode === 'reset') {
      const ok = await resetPassword(email);
      if (ok) setNotice(`Enviamos um link para redefinir a senha para ${email.trim()}. Confira também o spam.`);
    }
  };

  const titles: Record<AuthMode, { eyebrow: string; title: React.ReactNode; sub: string }> = {
    login: {
      eyebrow: 'Entrar',
      title: (
        <>
          Bem-vindo de <em className="text-gold pr-0.5">volta</em>
        </>
      ),
      sub: 'Entre para abrir suas lousas e estratégias.',
    },
    signup: {
      eyebrow: 'Teste grátis',
      title: (
        <>
          Crie sua conta <em className="text-gold pr-0.5">grátis</em>
        </>
      ),
      sub: 'Sem cartão de crédito. Todos os blocos liberados.',
    },
    reset: {
      eyebrow: 'Recuperar acesso',
      title: 'Redefinir senha',
      sub: 'Informe o e-mail da conta e enviaremos um link para criar uma nova senha.',
    },
    verify: {
      eyebrow: 'Quase lá',
      title: (
        <>
          Confirme seu <em className="text-gold pr-0.5">e-mail</em>
        </>
      ),
      sub: `Enviamos um link de confirmação para ${pendingVerificationUser?.email ?? 'o seu e-mail'}. Abra o link e depois clique em "Já confirmei".`,
    },
  };
  const t = titles[mode];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-blur-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && mode !== 'verify') onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-[28px] border border-white/[0.09] bg-[#111111] p-7 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:p-8">
        <div aria-hidden="true" className="gold-halo pointer-events-none absolute inset-x-0 -top-20 h-56" />

        {mode !== 'verify' && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="relative">
          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Voltar para o login
            </button>
          ) : (
            <TramaMark className="mb-5 h-9 w-9" />
          )}
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 id="auth-title" className="mt-2 text-[26px] leading-tight font-semibold tracking-[-0.035em] text-white">
            {t.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">{t.sub}</p>

          {mode === 'verify' ? (
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center gap-3 rounded-xl border border-[#FFD43B]/20 bg-[#FFD43B]/[0.06] px-3.5 py-3 text-xs text-[#FFF0C2]">
                <MailCheck className="h-4 w-4 shrink-0 text-[#FFD43B]" />
                Não achou? Confira a caixa de spam ou promoções.
              </div>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void checkVerification()}
                className="btn-gold flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-60"
              >
                {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                Já confirmei, entrar
              </button>
              <button
                type="button"
                disabled={signingIn}
                onClick={async () => {
                  const ok = await resendVerification();
                  if (ok) setNotice('Link reenviado. Pode levar alguns minutos para chegar.');
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] text-sm font-medium text-zinc-200 transition-colors hover:bg-white/[0.05] disabled:opacity-60"
              >
                <Mail className="h-4 w-4" /> Reenviar e-mail
              </button>
              <button
                type="button"
                onClick={() => {
                  void logout();
                  onClose();
                }}
                className="w-full pt-1 text-center text-xs text-zinc-500 hover:text-zinc-300"
              >
                Usar outra conta
              </button>
            </div>
          ) : (
            <>
              {mode !== 'reset' && (
                <>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void signInWithGoogle()}
                    className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-white text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-60"
                  >
                    <GoogleIcon /> Continuar com Google
                  </button>
                  <div className="my-5 flex items-center gap-3 font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
                    <span className="h-px flex-1 bg-white/[0.08]" /> ou com e-mail <span className="h-px flex-1 bg-white/[0.08]" />
                  </div>
                </>
              )}

              <form onSubmit={submit} className={`space-y-3 ${mode === 'reset' ? 'mt-6' : ''}`} noValidate>
                {mode === 'signup' && (
                  <input
                    ref={firstFieldRef}
                    type="text"
                    autoComplete="name"
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputCls}
                  />
                )}
                <input
                  ref={mode === 'signup' ? undefined : firstFieldRef}
                  type="email"
                  autoComplete="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  required
                />
                {mode !== 'reset' && (
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      placeholder={mode === 'signup' ? 'Crie uma senha (mín. 6 caracteres)' : 'Sua senha'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputCls} pr-11`}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-500 hover:text-zinc-200"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-medium text-zinc-400 hover:text-[#FFE08A]"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={signingIn}
                  className="btn-gold flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-60"
                >
                  {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'login' ? 'Entrar' : mode === 'signup' ? 'Criar conta grátis' : 'Enviar link'}
                </button>
              </form>

              {mode !== 'reset' && (
                <p className="mt-5 text-center text-xs text-zinc-400">
                  {mode === 'login' ? 'Ainda não tem conta? ' : 'Já tem conta? '}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                    className="font-semibold text-[#FFE08A] hover:text-white"
                  >
                    {mode === 'login' ? 'Criar conta grátis' : 'Entrar'}
                  </button>
                </p>
              )}
            </>
          )}

          {authError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-rose-200">
              {authError}
            </p>
          )}
          {notice && !authError && (
            <p role="status" className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.08] px-3.5 py-2.5 text-xs leading-relaxed text-emerald-200">
              {notice}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
