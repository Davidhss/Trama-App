import React, { useEffect, useState } from 'react';
import { TramaLogo } from './TramaLogo';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  CreditCard,
  Crown,
  Loader2,
  Lock,
  Minus,
  RefreshCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  PLAN_COMPARISON_ROWS,
  PLAN_DEFINITIONS,
  PlanId,
  UserSubscription,
} from '../config/plans';
import { BillingServerStatus, CheckoutResult } from '../hooks/useSubscription';
import { BillingToggle, PlanCards } from './PlanCards';

interface PricingModalProps {
  open: boolean;
  onClose: () => void;
  currentPlanId: PlanId;
  realPlanId: PlanId;
  subscription: UserSubscription | null;
  isFounder: boolean;
  simulatedPlan: PlanId | null;
  reason?: string | null;
  billingStatus: BillingServerStatus;
  onStartCheckout: (plan: 'pro' | 'plus', billingCycle: 'monthly' | 'annual') => Promise<CheckoutResult>;
  onOpenBillingPortal: () => Promise<{ ok: boolean; portalUrl?: string; error?: string }>;
  onOpenAdminPanel?: () => void;
  onResetSimulation?: () => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  open,
  onClose,
  currentPlanId,
  realPlanId,
  subscription,
  isFounder,
  simulatedPlan,
  reason,
  billingStatus,
  onStartCheckout,
  onOpenBillingPortal,
  onOpenAdminPanel,
  onResetSimulation,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [loadingPlan, setLoadingPlan] = useState<'pro' | 'plus' | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'error' | 'info' | 'ready';
    message: string;
    actionUrl?: string;
    actionLabel?: string;
    showAdminShortcut?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setLoadingPlan(null);
  }, [open, reason]);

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

  const handleCheckout = async (plan: 'pro' | 'plus') => {
    setFeedback(null);
    setLoadingPlan(plan);
    const result = await onStartCheckout(plan, billingCycle);
    setLoadingPlan(null);

    if (result.ok && result.checkoutUrl) {
      setFeedback({
        tone: 'ready',
        message: 'Sessão segura criada no Stripe. Continue abaixo para concluir sua assinatura.',
        actionUrl: result.checkoutUrl,
        actionLabel: 'Ir para pagamento seguro',
      });
      return;
    }

    if (result.code === 'STRIPE_NOT_CONFIGURED') {
      setFeedback({
        tone: 'info',
        message: isFounder
          ? 'Checkout pronto para ativação: preencha STRIPE_SECRET_KEY e os Price IDs nas variáveis do servidor para cobrança automática, ou libere contas manualmente pelo Painel de Assinaturas.'
          : 'O checkout automático por cartão está em ativação final. Entre em contato com o suporte para liberar seu plano imediatamente.',
        showAdminShortcut: isFounder,
      });
      return;
    }

    setFeedback({
      tone: 'error',
      message: result.error || 'Não foi possível iniciar a assinatura agora.',
    });
  };

  const handlePortal = async () => {
    setFeedback(null);
    setLoadingPortal(true);
    const result = await onOpenBillingPortal();
    setLoadingPortal(false);
    if (result.ok && result.portalUrl) {
      setFeedback({
        tone: 'ready',
        message: 'Portal de cobrança pronto. Acesse abaixo para gerenciar cartão, faturas ou cancelamento.',
        actionUrl: result.portalUrl,
        actionLabel: 'Abrir portal de cobrança',
      });
      return;
    }
    setFeedback({
      tone: 'error',
      message: result.error || 'Não foi possível abrir o portal de cobrança.',
    });
  };


  const banners = (
    <>
      {reason && (
        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-[#FFD43B]/30 bg-[#FFD43B]/[0.06] px-4 py-3.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD43B]" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-zinc-100">{reason}</p>
            <p className="mt-0.5 text-[12.5px] text-zinc-400">
              Seus dados continuam intactos. O upgrade libera o limite na hora.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-[13px] ${
            feedback.tone === 'ready'
              ? 'border-emerald-500/35 bg-emerald-500/[0.08] text-emerald-100'
              : feedback.tone === 'info'
                ? 'border-[#FFD43B]/35 bg-[#FFD43B]/[0.09] text-zinc-100'
                : 'border-rose-500/35 bg-rose-500/[0.09] text-rose-100'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {feedback.tone === 'ready' ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle
                className={`mt-0.5 h-4 w-4 shrink-0 ${feedback.tone === 'info' ? 'text-[#FFD43B]' : 'text-rose-400'}`}
              />
            )}
            <p className="leading-relaxed">{feedback.message}</p>
          </div>
          {feedback.actionUrl && (
            <a
              href={feedback.actionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
            >
              {feedback.actionLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {feedback.showAdminShortcut && onOpenAdminPanel && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdminPanel();
              }}
              className="btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-950"
            >
              Abrir Painel Comercial
            </button>
          )}
        </div>
      )}
    </>
  );

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#080808] animate-blur-in"
      role="dialog"
      aria-modal="true"
      aria-label="Planos e assinatura Trama"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(60%_55%_at_50%_0%,rgba(255,212,59,0.13),transparent_70%)]"
      />

      {/* Barra superior */}
      <header className="sticky top-0 z-10 border-b border-white/[0.06] bg-[#080808]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3 text-[13px] text-zinc-400">
            <TramaLogo className="text-sm" markClassName="h-5 w-5" />
            <span aria-hidden="true" className="text-zinc-700">/</span>
            <span className="truncate">Planos</span>
            {isFounder && !simulatedPlan && (
              <span className="hidden items-center gap-1 rounded-full border border-amber-300/25 bg-amber-300/[0.07] px-2.5 py-1 text-[11.5px] font-medium text-amber-200 sm:inline-flex">
                <Crown className="h-3.5 w-3.5" /> Conta fundadora
              </span>
            )}
            {isFounder && simulatedPlan && (
              <button
                type="button"
                onClick={onResetSimulation}
                className="truncate text-[12px] font-medium text-[#FFD43B] underline-offset-2 hover:underline"
              >
                Simulando {PLAN_DEFINITIONS[simulatedPlan].name} · voltar
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
        {/* Hero */}
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-gold-300">Planos Trama</p>
          <h1
            className="mt-3 font-display text-[30px] leading-[1.08] font-semibold tracking-[-0.03em] text-white sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Um cliente a mais paga o Trama <span className="text-gold">o ano inteiro</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-zinc-400">
            Comece grátis com todos os blocos. Assine quando quiser a Biblioteca, a IA e as entregas em PDF.
          </p>
          <div className="mt-7">
            <BillingToggle value={billingCycle} onChange={setBillingCycle} />
          </div>
        </div>

        {banners}

        <div className="mt-10 sm:mt-14">
          <PlanCards
            billingCycle={billingCycle}
            currentPlanId={currentPlanId}
            currentLabel={isFounder && !simulatedPlan ? 'Plus vitalício (fundador)' : undefined}
            loadingPlan={loadingPlan}
            onCheckout={(plan) => void handleCheckout(plan)}
          />
        </div>

        {/* Confiança */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[13px] text-zinc-400">
          {[
            [RefreshCcw, 'Cancele quando quiser'],
            [Lock, 'Pagamento seguro via Stripe'],
            [ShieldCheck, 'Suas lousas ficam sempre salvas'],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Lock;
            return (
              <span key={label as string} className="inline-flex items-center gap-2">
                <I className="h-4 w-4 text-zinc-500" /> {label as string}
              </span>
            );
          })}
        </div>

        {/* Comparativo */}
        <section className="mx-auto mt-20 max-w-4xl">
          <h2 className="text-center font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Compare os planos
          </h2>
          <div className="mt-8 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101010]">
            <div className="grid grid-cols-3 border-b border-white/[0.07] bg-white/[0.02] text-[12.5px] font-semibold sm:grid-cols-[1.6fr_1fr_1fr_1fr]">
              <div className="hidden px-6 py-4 text-zinc-500 sm:block">Recurso</div>
              <div className="px-3 py-4 text-center text-zinc-400 sm:px-6">Grátis</div>
              <div className="px-3 py-4 text-center text-[#FFD43B] sm:px-6">Pro</div>
              <div className="px-3 py-4 text-center text-white sm:px-6">Plus</div>
            </div>
            {PLAN_COMPARISON_ROWS.map((row, i) => (
              <div
                key={row.label}
                className={`grid grid-cols-3 sm:grid-cols-[1.6fr_1fr_1fr_1fr] ${
                  i % 2 === 1 ? 'bg-white/[0.015]' : ''
                } border-b border-white/[0.04] last:border-b-0`}
              >
                <div className="col-span-3 px-4 pt-3.5 text-[13px] font-medium text-zinc-200 sm:col-span-1 sm:px-6 sm:py-3.5 sm:font-normal sm:text-zinc-300">
                  {row.label}
                </div>
                {[row.free, row.pro, row.plus].map((v, j) => (
                  <div
                    key={j}
                    className={`flex items-center justify-center px-3 pt-1.5 pb-3.5 text-center text-[13px] sm:px-6 sm:py-3.5 ${
                      j === 0 ? 'text-zinc-500' : j === 1 ? 'text-[#FFE08A]' : 'text-white'
                    }`}
                  >
                    <CellValue value={v} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto mt-20 max-w-3xl">
          <h2 className="text-center font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Perguntas frequentes
          </h2>
          <div className="mt-8 divide-y divide-white/[0.07] rounded-3xl border border-white/[0.08] bg-[#101010]">
            {FAQ.map(([q, a], i) => (
              <details key={q} className="group px-5 sm:px-7" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[15px] font-medium text-zinc-100 [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" />
                </summary>
                <p className="-mt-1 pb-5 text-[14px] leading-relaxed text-zinc-400">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-12 flex flex-col items-center gap-3 text-center">
          {subscription?.stripeCustomerId && realPlanId !== 'free' && (
            <button
              type="button"
              disabled={loadingPortal}
              onClick={() => void handlePortal()}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-5 text-[13px] font-medium text-zinc-200 transition-colors hover:bg-white/[0.09] disabled:opacity-50"
            >
              {loadingPortal ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Gerenciar cobrança e faturas
            </button>
          )}
          {billingStatus.loaded && !billingStatus.stripeConfigured && isFounder && (
            <p className="text-[12px] text-amber-300/80">Chaves do Stripe ainda pendentes no servidor.</p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-[13px] text-zinc-500 underline-offset-4 transition-colors hover:text-zinc-200 hover:underline"
          >
            Voltar para o Trama
          </button>
        </div>
      </main>
    </div>
  );
};

const FAQ: [string, string][] = [
  ['Posso usar grátis para sempre?', 'Sim. O plano gratuito não expira e já vem com todos os blocos de funil e o Raio-X da lousa.'],
  ['Preciso de cartão para começar?', 'Não. Você entra grátis e só informa o cartão se decidir assinar.'],
  ['E se eu cancelar?', 'Suas lousas continuam salvas. Você apenas volta aos limites do plano gratuito.'],
  ['Posso trocar de plano depois?', 'Pode. Você sobe ou desce de plano quando quiser, direto por esta tela.'],
];

const CellValue: React.FC<{ value: string }> = ({ value }) => {
  if (value === '✓' || /^(sim|liberado|inclu[ií]do)$/i.test(value)) return <Check className="h-4 w-4" strokeWidth={2.5} />;
  if (value === '—' || value === '-' || /^n[aã]o$/i.test(value)) return <Minus className="h-4 w-4 text-zinc-700" />;
  return <span>{value}</span>;
};
