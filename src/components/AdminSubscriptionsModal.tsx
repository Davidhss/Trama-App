import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BillingCycle,
  PLAN_DEFINITIONS,
  PlanId,
  SubscriptionStatus,
  UserSubscription,
  formatBrl,
} from '../config/plans';
import { BillingServerStatus } from '../hooks/useSubscription';
import { AdminLeadsPanel } from './AdminLeadsPanel';

interface AdminSubscriptionsModalProps {
  open: boolean;
  onClose: () => void;
  demo?: boolean;
  currentUserId?: string;
  allSubscriptions: UserSubscription[];
  loading: boolean;
  billingStatus: BillingServerStatus;
  simulatedPlan: PlanId | null;
  onSetSimulatedPlan: (plan: PlanId | null) => void;
  onRefresh: () => Promise<void>;
  onUpdateSubscription: (
    targetUserId: string,
    patch: {
      plan: PlanId;
      status: SubscriptionStatus;
      billingCycle: BillingCycle;
      notes?: string;
    }
  ) => Promise<boolean>;
}

interface RowDraft {
  plan: PlanId;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
}

export const AdminSubscriptionsModal: React.FC<AdminSubscriptionsModalProps> = ({
  open,
  onClose,
  demo = false,
  currentUserId = '',
  allSubscriptions,
  loading,
  billingStatus,
  simulatedPlan,
  onSetSimulatedPlan,
  onRefresh,
  onUpdateSubscription,
}) => {
  const [view, setView] = useState<'subs' | 'leads'>('subs');
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | PlanId>('all');
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    void onRefresh();
  }, [open, onRefresh]);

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

  const metrics = useMemo(() => {
    let proActive = 0;
    let plusActive = 0;
    let mrr = 0;

    for (const sub of allSubscriptions) {
      const isPayingStatus = sub.status === 'active' || sub.status === 'trialing';
      if (sub.plan === 'pro' && (isPayingStatus || sub.status === 'lifetime')) {
        proActive += 1;
        if (sub.provider !== 'founder' && isPayingStatus) {
          mrr +=
            sub.billingCycle === 'annual'
              ? PLAN_DEFINITIONS.pro.annualMonthlyPriceBrl
              : PLAN_DEFINITIONS.pro.monthlyPriceBrl;
        }
      } else if (sub.plan === 'plus' && (isPayingStatus || sub.status === 'lifetime')) {
        plusActive += 1;
        if (sub.provider !== 'founder' && isPayingStatus) {
          mrr +=
            sub.billingCycle === 'annual'
              ? PLAN_DEFINITIONS.plus.annualMonthlyPriceBrl
              : PLAN_DEFINITIONS.plus.monthlyPriceBrl;
        }
      }
    }

    return {
      totalAccounts: allSubscriptions.length,
      proActive,
      plusActive,
      mrr,
    };
  }, [allSubscriptions]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSubscriptions.filter((sub) => {
      if (planFilter !== 'all' && sub.plan !== planFilter) return false;
      if (!q) return true;
      return (
        sub.email.toLowerCase().includes(q) ||
        sub.displayName.toLowerCase().includes(q) ||
        sub.userId.toLowerCase().includes(q)
      );
    });
  }, [allSubscriptions, search, planFilter]);

  if (!open) return null;

  const getDraft = (sub: UserSubscription): RowDraft =>
    drafts[sub.userId] ?? {
      plan: sub.plan,
      status: sub.status,
      billingCycle: sub.billingCycle,
    };

  const isDirty = (sub: UserSubscription): boolean => {
    const d = drafts[sub.userId];
    if (!d) return false;
    return d.plan !== sub.plan || d.status !== sub.status || d.billingCycle !== sub.billingCycle;
  };

  const handleSaveRow = async (sub: UserSubscription) => {
    const d = getDraft(sub);
    setSavingId(sub.userId);
    const ok = await onUpdateSubscription(sub.userId, {
      plan: d.plan,
      status: d.status,
      billingCycle: d.billingCycle,
      notes: sub.notes,
    });
    setSavingId(null);
    if (ok) {
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[sub.userId];
        return next;
      });
      setSavedId(sub.userId);
      window.setTimeout(() => {
        setSavedId((curr) => (curr === sub.userId ? null : curr));
      }, 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Painel comercial de assinaturas"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#121212] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-amber-500/10 text-amber-300">
              <Crown className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-white">
                Painel Comercial · Assinaturas
              </h2>
              <p className="truncate text-[11px] text-zinc-400">
                Gerencie clientes, libere planos manualmente (PIX/contrato) e teste limites em tempo real
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="mr-1 flex rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5">
              {([['subs', 'Assinaturas'], ['leads', 'Usuários & respostas']] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${view === id ? 'bg-gold-400/15 text-gold-100' : 'text-zinc-400 hover:text-white'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void onRefresh()}
              title="Atualizar lista"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-45"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {view === 'leads' ? (
          <AdminLeadsPanel demo={demo} currentUserId={currentUserId} subscriptions={allSubscriptions} />
        ) : (
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.07] sm:grid-cols-4">
            <div className="bg-[#141414] px-4 py-3">
              <div className="text-[11px] text-zinc-400">Contas cadastradas</div>
              <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
                {metrics.totalAccounts}
              </div>
            </div>
            <div className="bg-[#141414] px-4 py-3">
              <div className="text-[11px] text-zinc-400">Contas Pro</div>
              <div className="mt-1 font-mono text-xl font-semibold text-gold-200 tabular-nums">
                {metrics.proActive}
              </div>
            </div>
            <div className="bg-[#141414] px-4 py-3">
              <div className="text-[11px] text-zinc-400">Contas Plus</div>
              <div className="mt-1 font-mono text-xl font-semibold text-amber-300 tabular-nums">
                {metrics.plusActive}
              </div>
            </div>
            <div className="bg-[#141414] px-4 py-3">
              <div className="text-[11px] text-zinc-400">MRR estimado</div>
              <div className="mt-1 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
                {formatBrl(metrics.mrr)}
              </div>
            </div>
          </div>

          {/* Plan Simulator + Stripe Readiness */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {/* Founder Plan Simulator */}
            <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#141414] px-4 py-3">
              <div className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-gold-400" />
                <span className="text-xs font-semibold text-zinc-200">
                  Simular visão de cliente (sem alterar sua conta Plus)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: null, label: 'Plus (Real)' },
                    { id: 'free', label: 'Ver Gratuito' },
                    { id: 'pro', label: 'Ver Pro' },
                  ] as Array<{ id: PlanId | null; label: string }>
                ).map((opt) => {
                  const active = simulatedPlan === opt.id;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onSetSimulatedPlan(opt.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-gold-500/60 bg-gold-500/15 text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Stripe Status */}
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#141414] px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className={`h-3.5 w-3.5 ${
                      billingStatus.stripeConfigured ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  <span className="text-xs font-semibold text-zinc-200">
                    Gateway recorrente Stripe
                  </span>
                </div>
                <span
                  className={`font-mono text-[10.5px] font-medium ${
                    billingStatus.stripeConfigured ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {billingStatus.stripeConfigured ? 'Conectado' : 'Aguardando chaves'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-400">
                {billingStatus.stripeConfigured
                  ? 'Checkout recorrente mensal/anual e portal de cobrança ativos. Webhook: /api/billing/webhook.'
                  : 'Configure STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET e os 4 STRIPE_PRICE_* nas variáveis do servidor para cobrança automática. Enquanto isso, libere planos manualmente abaixo.'}
              </p>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome ou e-mail do cliente..."
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#0c0c0c] pr-3 pl-9 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-gold-500/60 focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#0c0c0c] p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'free', label: 'Gratuito' },
                  { id: 'pro', label: 'Pro' },
                  { id: 'plus', label: 'Plus' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlanFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    planFilter === tab.id
                      ? 'bg-white/[0.12] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Subscribers Data Grid */}
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0e0e0e]">
            {loading && allSubscriptions.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Carregando assinaturas...
              </div>
            ) : filteredSubs.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
                <Users className="h-5 w-5 text-zinc-500" />
                <p className="text-xs font-medium text-zinc-300">Nenhuma conta encontrada</p>
                <p className="text-[11px] text-zinc-500">
                  Novos clientes aparecerão automaticamente aqui assim que criarem conta.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-[11px] text-zinc-400">
                      <th className="px-4 py-2.5 font-medium">Cliente</th>
                      <th className="px-3 py-2.5 font-medium">Plano</th>
                      <th className="px-3 py-2.5 font-medium">Ciclo</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Origem</th>
                      <th className="px-4 py-2.5 text-right font-medium">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {filteredSubs.map((sub) => {
                      const draft = getDraft(sub);
                      const dirty = isDirty(sub);
                      const isFounderRow = sub.provider === 'founder';

                      return (
                        <tr key={sub.userId} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 font-medium text-zinc-100">
                                  <span className="truncate">{sub.displayName || 'Sem nome'}</span>
                                  {isFounderRow && (
                                    <Crown className="h-3 w-3 shrink-0 text-amber-400" />
                                  )}
                                </div>
                                <div className="truncate font-mono text-[10.5px] text-zinc-500">
                                  {sub.email || sub.userId}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              disabled={isFounderRow}
                              value={draft.plan}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [sub.userId]: {
                                    ...draft,
                                    plan: e.target.value as PlanId,
                                  },
                                }))
                              }
                              className="h-7 rounded-md border border-white/[0.1] bg-[#181818] px-2 text-[11px] text-zinc-100 focus:border-gold-500/60 focus:outline-none disabled:opacity-50"
                            >
                              <option value="free">Gratuito</option>
                              <option value="pro">Pro (R$ 49)</option>
                              <option value="plus">Plus (R$ 119)</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              disabled={isFounderRow}
                              value={draft.billingCycle}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [sub.userId]: {
                                    ...draft,
                                    billingCycle: e.target.value as BillingCycle,
                                  },
                                }))
                              }
                              className="h-7 rounded-md border border-white/[0.1] bg-[#181818] px-2 text-[11px] text-zinc-200 focus:border-gold-500/60 focus:outline-none disabled:opacity-50"
                            >
                              <option value="monthly">Mensal</option>
                              <option value="annual">Anual</option>
                              <option value="lifetime">Vitalício</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5">
                            <select
                              disabled={isFounderRow}
                              value={draft.status}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [sub.userId]: {
                                    ...draft,
                                    status: e.target.value as SubscriptionStatus,
                                  },
                                }))
                              }
                              className="h-7 rounded-md border border-white/[0.1] bg-[#181818] px-2 text-[11px] text-zinc-200 focus:border-gold-500/60 focus:outline-none disabled:opacity-50"
                            >
                              <option value="active">Ativo</option>
                              <option value="trialing">Teste</option>
                              <option value="lifetime">Vitalício</option>
                              <option value="past_due">Pendente</option>
                              <option value="canceled">Cancelado</option>
                            </select>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[10.5px] text-zinc-400">
                            {sub.provider === 'founder'
                              ? 'Fundador'
                              : sub.provider === 'stripe'
                                ? 'Stripe'
                                : sub.provider === 'manual'
                                  ? 'Manual'
                                  : 'Gratuito'}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {isFounderRow ? (
                              <span className="font-mono text-[10.5px] text-amber-300">
                                Protegida
                              </span>
                            ) : savedId === sub.userId ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                <Check className="h-3 w-3" />
                                Salvo
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={!dirty || savingId === sub.userId}
                                onClick={() => void handleSaveRow(sub)}
                                className="inline-flex h-7 items-center gap-1 rounded-md bg-white px-2.5 text-[11px] font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:cursor-not-allowed disabled:bg-white/[0.07] disabled:text-zinc-500"
                              >
                                {savingId === sub.userId ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  'Salvar'
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
