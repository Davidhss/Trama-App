import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { TramaLogo } from './TramaLogo';
import { BillingChoice, BillingToggle, PaidValueStrip, PlanCards } from './PlanCards';
import { CheckoutResult } from '../hooks/useSubscription';
import { PLAN_DEFINITIONS } from '../config/plans';
import {
  AdSpendRange,
  CHANNEL_OPTIONS,
  CLIENTS_OPTIONS,
  ClientsRange,
  GOAL_OPTIONS,
  LeadProfileInput,
  LeadRole,
  PlanChoice,
  ROLE_OPTIONS,
  SOURCE_OPTIONS,
  SPEND_OPTIONS,
  saveLeadProfile,
  savePendingLead,
  setPendingPlanChoice,
  savePlanChoice,
  suggestPlan,
} from '../lib/leadProfile';

interface OnboardingFlowProps {
  user: { uid: string; email?: string | null; displayName?: string | null };
  demo: boolean;
  onStartCheckout: (plan: 'pro' | 'plus', cycle: 'monthly' | 'annual') => Promise<CheckoutResult>;
  onFinish: (choice: PlanChoice) => void;
}

const TOTAL_QUESTIONS = 5;

const Option: React.FC<{
  active: boolean;
  onClick: () => void;
  label: string;
  hint?: string;
  multi?: boolean;
}> = ({ active, onClick, label, hint, multi }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-all ${
      active
        ? 'border-gold-400/70 bg-gold-400/[0.08] shadow-[0_0_0_1px_rgba(255,212,59,0.15)]'
        : 'border-white/[0.09] bg-white/[0.02] hover:border-white/[0.2] hover:bg-white/[0.04]'
    }`}
  >
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
        multi ? 'rounded-md' : 'rounded-full'
      } ${active ? 'border-gold-400 bg-gold-400 text-black' : 'border-white/25'}`}
    >
      {active && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
    <span className="min-w-0">
      <span className={`block text-sm font-medium ${active ? 'text-white' : 'text-zinc-200'}`}>{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-zinc-500">{hint}</span>}
    </span>
  </button>
);

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ user, demo, onStartCheckout, onFinish }) => {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<LeadRole | null>(null);
  const [clientsRange, setClientsRange] = useState<ClientsRange | null>(null);
  const [adSpendRange, setAdSpendRange] = useState<AdSpendRange | null>(null);
  const [channels, setChannels] = useState<string[]>([]);
  const [goal, setGoal] = useState<string>('');
  const [displayName, setDisplayName] = useState(user.displayName ?? '');
  const [company, setCompany] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [source, setSource] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [billing, setBilling] = useState<BillingChoice>('annual');
  const [loadingPlan, setLoadingPlan] = useState<'pro' | 'plus' | null>(null);
  const [checkout, setCheckout] = useState<{ tone: 'ready' | 'info' | 'error'; message: string; url?: string } | null>(null);

  const suggested = useMemo(
    () => (role && clientsRange ? suggestPlan({ role, clientsRange }) : 'pro'),
    [role, clientsRange]
  );

  const canNext =
    (step === 0 && role) ||
    (step === 1 && clientsRange && adSpendRange) ||
    (step === 2 && channels.length > 0) ||
    (step === 3 && goal) ||
    (step === 4 && displayName.trim().length >= 2);

  const next = async () => {
    setError(null);
    if (step < TOTAL_QUESTIONS - 1) {
      setStep((s) => s + 1);
      return;
    }
    // Última pergunta → salva e vai para os planos
    setSaving(true);
    try {
      const input: LeadProfileInput = {
        role: role!,
        clientsRange: clientsRange!,
        adSpendRange: adSpendRange!,
        channels,
        goal,
        displayName,
        company,
        whatsapp,
        source,
      };
      try {
        await saveLeadProfile(user, input, demo);
      } catch (err) {
        // Servidor recusou (ex.: regras ainda não publicadas): guarda e reenvia no próximo acesso
        console.warn('[onboarding] respostas guardadas para reenvio', err);
        savePendingLead(user.uid, input);
      }
      setStep(TOTAL_QUESTIONS);
    } catch (err) {
      console.error(err);
      setError('Não consegui salvar suas respostas agora. Tente de novo em alguns segundos.');
    } finally {
      setSaving(false);
    }
  };

  const chooseFree = async () => {
    await savePlanChoice(user.uid, 'free', demo).catch(() => setPendingPlanChoice(user.uid, 'free'));
    onFinish('free');
  };

  const checkoutPlan = async (plan: 'pro' | 'plus') => {
    setCheckout(null);
    setLoadingPlan(plan);
    await savePlanChoice(user.uid, plan, demo).catch(() => setPendingPlanChoice(user.uid, plan));
    const result = await onStartCheckout(plan, billing);
    setLoadingPlan(null);
    if (result.ok && result.checkoutUrl) {
      setCheckout({ tone: 'ready', message: 'Pagamento seguro pronto no Stripe.', url: result.checkoutUrl });
      return;
    }
    if (result.code === 'STRIPE_NOT_CONFIGURED') {
      setCheckout({
        tone: 'info',
        message: `O pagamento por cartão está em ativação. Entre grátis agora: liberamos o ${PLAN_DEFINITIONS[plan].name} assim que o checkout abrir.`,
      });
      return;
    }
    setCheckout({ tone: 'error', message: result.error || 'Não foi possível abrir o pagamento agora.' });
  };

  const progress = Math.min(step, TOTAL_QUESTIONS) / TOTAL_QUESTIONS;
  const firstName = (displayName || user.displayName || '').trim().split(' ')[0];

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#0a0a0a] text-zinc-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(255,212,59,0.10),transparent_65%)]" />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <TramaLogo className="text-base" markClassName="h-6 w-6" />
        {step < TOTAL_QUESTIONS && (
          <span className="font-mono text-[11px] text-zinc-500">
            {step + 1} de {TOTAL_QUESTIONS}
          </span>
        )}
      </header>

      {step < TOTAL_QUESTIONS && (
        <div className="relative mx-auto h-1 max-w-xl overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gold-400 transition-[width] duration-500"
            style={{ width: `${Math.max(6, progress * 100)}%` }}
          />
        </div>
      )}

      {step < TOTAL_QUESTIONS ? (
        <main key={step} className="animate-blur-in relative mx-auto max-w-xl px-6 pt-12 pb-16">
          {step === 0 && (
            <>
              <p className="eyebrow text-gold-300">Bem-vindo(a) ao Trama</p>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">
                Pra gente deixar o Trama do seu jeito: quem é você?
              </h1>
              <p className="mt-2 text-sm text-zinc-400">Leva menos de 1 minuto.</p>
              <div className="mt-8 grid gap-2.5">
                {ROLE_OPTIONS.map((r) => (
                  <Option key={r.id} active={role === r.id} onClick={() => setRole(r.id)} label={r.label} hint={r.hint} />
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Qual o tamanho da operação?</h1>
              <p className="mt-6 text-sm font-medium text-zinc-300">Quantos clientes ou contas de anúncio você cuida?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CLIENTS_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setClientsRange(o.id)}
                    className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                      clientsRange === o.id
                        ? 'border-gold-400 bg-gold-400 font-semibold text-black'
                        : 'border-white/[0.12] text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <p className="mt-8 text-sm font-medium text-zinc-300">Quanto é investido em anúncios por mês, somando tudo?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {SPEND_OPTIONS.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setAdSpendRange(o.id)}
                    className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                      adSpendRange === o.id
                        ? 'border-gold-400 bg-gold-400 font-semibold text-black'
                        : 'border-white/[0.12] text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Em quais canais você trabalha?</h1>
              <p className="mt-2 text-sm text-zinc-400">Marque todos que usar.</p>
              <div className="mt-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CHANNEL_OPTIONS.map((c) => (
                  <Option
                    key={c}
                    multi
                    active={channels.includes(c)}
                    onClick={() => setChannels((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))}
                    label={c}
                  />
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
                O que você mais quer resolver com o Trama?
              </h1>
              <div className="mt-8 grid gap-2.5">
                {GOAL_OPTIONS.map((g) => (
                  <Option key={g} active={goal === g} onClick={() => setGoal(g)} label={g} />
                ))}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white">Pra fechar, como te chamamos?</h1>
              <div className="mt-8 space-y-4">
                <label className="block">
                  <span className="text-xs font-medium text-zinc-400">Seu nome</span>
                  <input
                    autoFocus
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex: Ana Souza"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#121212] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-gold-400/60 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-zinc-400">Empresa ou agência (opcional)</span>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ex: Studio Norte"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#121212] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-gold-400/60 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-zinc-400">WhatsApp (opcional, para dicas e suporte)</span>
                  <input
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    inputMode="tel"
                    placeholder="(11) 90000-0000"
                    className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#121212] px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-gold-400/60 focus:outline-none"
                  />
                </label>
                <div>
                  <span className="text-xs font-medium text-zinc-400">Como conheceu o Trama?</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SOURCE_OPTIONS.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setSource(o)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                          source === o
                            ? 'border-gold-400 bg-gold-400 font-semibold text-black'
                            : 'border-white/[0.12] text-zinc-300 hover:border-white/30'
                        }`}
                      >
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="mt-6 flex items-center gap-2 text-sm text-rose-300">
              <AlertCircle className="h-4 w-4" /> {error}
            </p>
          )}

          <div className="mt-10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className={`inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white ${step === 0 ? 'invisible' : ''}`}
            >
              <ArrowLeft className="h-4 w-4" /> Voltar
            </button>
            <button
              type="button"
              disabled={!canNext || saving}
              onClick={() => void next()}
              className="btn-gold inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-40"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {step === TOTAL_QUESTIONS - 1 ? 'Ver meus planos' : 'Continuar'}
              {!saving && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </main>
      ) : (
        <main className="animate-blur-in relative mx-auto max-w-6xl px-6 pt-8 pb-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow text-gold-300">Tudo pronto{firstName ? `, ${firstName}` : ''}</p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Escolha como quer começar
            </h1>
            <p className="mt-3 text-sm text-zinc-400">
              {suggested === 'free'
                ? 'O gratuito já tem tudo para você montar suas primeiras estratégias.'
                : `Pelo que você contou, o ${PLAN_DEFINITIONS[suggested].name} é o que mais combina com sua operação. Se preferir, entre grátis e assine quando quiser.`}
            </p>
            <div className="mt-6">
              <BillingToggle value={billing} onChange={setBilling} />
            </div>
          </div>

          {checkout && (
            <div
              className={`mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
                checkout.tone === 'ready'
                  ? 'border-emerald-500/35 bg-emerald-500/[0.08] text-emerald-100'
                  : checkout.tone === 'info'
                    ? 'border-gold-400/35 bg-gold-400/[0.08] text-zinc-100'
                    : 'border-rose-500/35 bg-rose-500/[0.08] text-rose-100'
              }`}
            >
              <span>{checkout.message}</span>
              {checkout.url ? (
                <a
                  href={checkout.url}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  Ir para o pagamento <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => void chooseFree()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200"
                >
                  Entrar grátis agora <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div className="mt-10">
            <PlanCards
              billingCycle={billing}
              loadingPlan={loadingPlan}
              onCheckout={(p) => void checkoutPlan(p)}
              onChooseFree={() => void chooseFree()}
              freeCtaLabel="Entrar grátis"
            />
          </div>
          <div className="mt-8">
            <PaidValueStrip />
          </div>
          <p className="mt-8 text-center text-xs text-zinc-500">
            Sem cartão para o plano gratuito · cancele quando quiser · suas lousas ficam sempre salvas
          </p>
        </main>
      )}
    </div>
  );
};
