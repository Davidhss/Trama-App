import React, { useState } from 'react';
import { ArrowRight, Check, Library, Loader2, ScanSearch, Sparkles } from 'lucide-react';
import { PLAN_DEFINITIONS, PLAN_ORDER, PlanId, formatBrl } from '../config/plans';

export type BillingChoice = 'monthly' | 'annual';

export const BillingToggle: React.FC<{ value: BillingChoice; onChange: (v: BillingChoice) => void }> = ({
  value,
  onChange,
}) => (
  <div className="inline-flex items-center rounded-full border border-white/[0.1] bg-white/[0.03] p-1">
    {(['monthly', 'annual'] as const).map((c) => (
      <button
        key={c}
        type="button"
        onClick={() => onChange(c)}
        className={`flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-all ${
          value === c ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-zinc-100'
        }`}
      >
        {c === 'monthly' ? 'Mensal' : 'Anual'}
        {c === 'annual' && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
              value === 'annual' ? 'bg-[#FFD43B] text-zinc-950' : 'bg-[#FFD43B]/15 text-[#FFE08A]'
            }`}
          >
            2 meses grátis
          </span>
        )}
      </button>
    ))}
  </div>
);

interface PlanCardsProps {
  billingCycle: BillingChoice;
  currentPlanId?: PlanId;
  /** Texto do rótulo "plano atual" (ex.: fundador). */
  currentLabel?: string;
  loadingPlan: 'pro' | 'plus' | null;
  onCheckout: (plan: 'pro' | 'plus') => void;
  /** Quando definido, o card gratuito vira um botão "Entrar grátis". */
  onChooseFree?: () => void;
  freeCtaLabel?: string;
}

const SHORT_NAME: Record<PlanId, string> = { free: 'Grátis', pro: 'Pro', plus: 'Plus' };

const Price: React.FC<{ value: number; strike?: number }> = ({ value, strike }) => {
  const [int, cents] = value.toFixed(2).split('.');
  return (
    <div className="flex items-end gap-2.5">
      <div className="flex items-start font-display text-white">
        <span className="mt-2 mr-1 text-lg font-semibold text-zinc-400">R$</span>
        <span className="text-[52px] leading-none font-semibold tracking-[-0.04em] tabular-nums">{int}</span>
        {cents !== '00' && <span className="mt-2 text-lg font-semibold">,{cents}</span>}
      </div>
      <div className="pb-1.5 text-[13px] leading-tight text-zinc-500">
        {strike ? <span className="block text-zinc-600 line-through">{formatBrl(strike)}</span> : null}
        /mês
      </div>
    </div>
  );
};

export const PlanCards: React.FC<PlanCardsProps> = ({
  billingCycle,
  currentPlanId,
  currentLabel,
  loadingPlan,
  onCheckout,
  onChooseFree,
  freeCtaLabel = 'Entrar grátis',
}) => {
  const rank: Record<PlanId, number> = { free: 0, pro: 1, plus: 2 };
  // No celular: um plano por vez, começando pelo recomendado
  const [mobilePick, setMobilePick] = useState<PlanId>('pro');

  return (
    <div>
      <div className="mx-auto mb-5 flex max-w-sm rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1 lg:hidden">
        {PLAN_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setMobilePick(id)}
            className={`relative flex-1 rounded-xl py-2.5 text-[13px] font-semibold transition-colors ${
              mobilePick === id ? 'bg-white text-zinc-950' : 'text-zinc-400'
            }`}
          >
            {SHORT_NAME[id]}
            {PLAN_DEFINITIONS[id].recommended && mobilePick !== id && (
              <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-[#FFD43B]" />
            )}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-3">
        {PLAN_ORDER.map((planId) => {
          const plan = PLAN_DEFINITIONS[planId];
          const annual = billingCycle === 'annual';
          const price = annual ? plan.annualMonthlyPriceBrl : plan.monthlyPriceBrl;
          const yearlySaving = (plan.monthlyPriceBrl - plan.annualMonthlyPriceBrl) * 12;
          const isCurrent = currentPlanId === planId;
          const featured = Boolean(plan.recommended);
          const isHigher = currentPlanId ? rank[planId] > rank[currentPlanId] : true;

          const note =
            price === 0
              ? 'Grátis para sempre, sem cartão'
              : annual
                ? `${formatBrl(plan.annualMonthlyPriceBrl * 12)} por ano · economia de ${formatBrl(yearlySaving)}`
                : 'Cobrado mês a mês · cancele quando quiser';

          const cta =
            planId === 'free' ? (
              onChooseFree ? (
                <button
                  type="button"
                  onClick={onChooseFree}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.14] bg-white/[0.04] text-sm font-semibold text-zinc-100 transition-colors hover:bg-white/[0.09]"
                >
                  {freeCtaLabel} <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex h-12 items-center justify-center rounded-2xl border border-white/[0.08] text-sm text-zinc-500">
                  {isCurrent ? currentLabel ?? 'Você está neste plano' : 'Incluído em todos os planos'}
                </div>
              )
            ) : isCurrent ? (
              <div className="flex h-12 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] text-sm font-medium text-emerald-200">
                {currentLabel ?? 'Você está neste plano'}
              </div>
            ) : (
              <button
                type="button"
                disabled={loadingPlan !== null}
                onClick={() => onCheckout(planId)}
                className={`flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-all disabled:opacity-60 ${
                  featured ? 'btn-gold text-zinc-950' : 'bg-white text-zinc-950 hover:bg-zinc-200'
                }`}
              >
                {loadingPlan === planId ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Abrindo pagamento…
                  </>
                ) : (
                  <>
                    {isHigher ? `Assinar o ${plan.name}` : `Mudar para o ${plan.name}`}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            );

          return (
            <div
              key={plan.id}
              className={`${mobilePick === planId ? 'flex' : 'hidden'} relative flex-col rounded-[28px] p-px lg:flex ${
                featured
                  ? 'bg-gradient-to-b from-[#FFD43B]/70 via-[#FFD43B]/20 to-white/[0.06] shadow-[0_40px_100px_-40px_rgba(255,212,59,0.45)]'
                  : 'bg-white/[0.08]'
              }`}
            >
              <div
                className={`flex h-full flex-col rounded-[27px] p-7 ${
                  featured ? 'bg-[radial-gradient(120%_70%_at_50%_0%,#2a220a_0%,#141414_55%)]' : 'bg-[#121212]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-semibold tracking-tight text-white">{plan.name}</h3>
                  {isCurrent ? (
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                      Seu plano
                    </span>
                  ) : featured ? (
                    <span className="rounded-full bg-[#FFD43B] px-2.5 py-1 text-[11px] font-bold text-zinc-950">
                      Mais escolhido
                    </span>
                  ) : null}
                </div>
                <p className={`mt-1 text-[13px] ${featured ? 'text-[#FFE9A8]/80' : 'text-zinc-500'}`}>{plan.audience}</p>

                <div className="mt-6">
                  <Price value={price} strike={annual && plan.monthlyPriceBrl > 0 ? plan.monthlyPriceBrl : undefined} />
                  <p className="mt-2 text-[12.5px] text-zinc-500">{note}</p>
                </div>

                <div className="mt-6">{cta}</div>

                <div className="my-6 h-px bg-white/[0.07]" />

                <ul className="flex-1 space-y-3">
                  {plan.highlights.map((item) => {
                    const isLibrary = /Biblioteca/.test(item);
                    return (
                      <li key={item} className="flex items-start gap-3 text-[13.5px] leading-snug text-zinc-300">
                        <span
                          className={`mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full ${
                            isLibrary
                              ? 'bg-[#FFD43B] text-zinc-950'
                              : featured
                                ? 'bg-[#FFD43B]/15 text-[#FFD43B]'
                                : 'bg-white/[0.07] text-zinc-300'
                          }`}
                        >
                          {isLibrary ? <Library className="h-2.5 w-2.5" /> : <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span className={isLibrary ? 'font-semibold text-white' : ''}>{item}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Faixa de valor: o que o pagante ganha além de capacidade. */
export const PaidValueStrip: React.FC = () => (
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
    {[
      {
        Icon: Library,
        title: 'Biblioteca de estratégias',
        text: 'Funis completos de outros gestores, prontos para duplicar no seu espaço.',
      },
      {
        Icon: Sparkles,
        title: 'IA que escreve por você',
        text: 'Resumo para o cliente e funil gerado a partir de um texto ou briefing.',
      },
      {
        Icon: ScanSearch,
        title: 'Entrega com cara de agência',
        text: 'PDF e imagem em alta para apresentar a estratégia na reunião.',
      },
    ].map(({ Icon, title, text }) => (
      <div key={title} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFD43B]/12 text-[#FFD43B]">
          <Icon className="h-4 w-4" />
        </span>
        <p className="mt-3 text-[14px] font-semibold text-white">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{text}</p>
      </div>
    ))}
  </div>
);
