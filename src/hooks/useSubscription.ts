import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { DEMO_MODE, useAuth } from '../context/AuthContext';
import {
  BillingCycle,
  PlanDefinition,
  PlanId,
  PlanLimits,
  SubscriptionProvider,
  SubscriptionStatus,
  UserSubscription,
  getEffectivePlanId,
  getPlanDefinition,
  isFounderEmail,
} from '../config/plans';

export interface BillingServerStatus {
  loaded: boolean;
  stripeConfigured: boolean;
  webhookConfigured: boolean;
  pricesConfigured: {
    proMonthly: boolean;
    proAnnual: boolean;
    plusMonthly: boolean;
    plusAnnual: boolean;
  };
}

export interface CheckoutResult {
  ok: boolean;
  checkoutUrl?: string;
  code?: string;
  error?: string;
}

function mapDocToSubscription(userId: string, raw: Record<string, unknown>): UserSubscription {
  const plan: PlanId =
    raw.plan === 'plus' || raw.plan === 'pro' || raw.plan === 'free' ? raw.plan : 'free';
  const status: SubscriptionStatus =
    raw.status === 'active' ||
    raw.status === 'trialing' ||
    raw.status === 'past_due' ||
    raw.status === 'canceled' ||
    raw.status === 'lifetime'
      ? raw.status
      : 'active';
  const billingCycle: BillingCycle =
    raw.billingCycle === 'monthly' ||
    raw.billingCycle === 'annual' ||
    raw.billingCycle === 'lifetime'
      ? raw.billingCycle
      : 'monthly';
  const provider: SubscriptionProvider =
    raw.provider === 'none' ||
    raw.provider === 'stripe' ||
    raw.provider === 'manual' ||
    raw.provider === 'founder'
      ? raw.provider
      : 'none';

  const createdTs = raw.createdAt as { toMillis?: () => number } | undefined;
  const updatedTs = raw.updatedAt as { toMillis?: () => number } | undefined;

  return {
    userId,
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
    plan,
    status,
    billingCycle,
    provider,
    stripeCustomerId: typeof raw.stripeCustomerId === 'string' ? raw.stripeCustomerId : '',
    stripeSubscriptionId:
      typeof raw.stripeSubscriptionId === 'string' ? raw.stripeSubscriptionId : '',
    currentPeriodEnd: typeof raw.currentPeriodEnd === 'string' ? raw.currentPeriodEnd : '',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    createdAtMs: typeof createdTs?.toMillis === 'function' ? createdTs.toMillis() : undefined,
    updatedAtMs: typeof updatedTs?.toMillis === 'function' ? updatedTs.toMillis() : undefined,
  };
}

export function useSubscription() {
  const { user, authReady } = useAuth();
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [loadingSubscription, setLoadingSubscription] = useState<boolean>(true);
  const [simulatedPlan, setSimulatedPlan] = useState<PlanId | null>(null);
  const [allSubscriptions, setAllSubscriptions] = useState<UserSubscription[]>([]);
  const [loadingAllSubs, setLoadingAllSubs] = useState<boolean>(false);
  const [billingStatus, setBillingStatus] = useState<BillingServerStatus>({
    loaded: false,
    stripeConfigured: false,
    webhookConfigured: false,
    pricesConfigured: {
      proMonthly: false,
      proAnnual: false,
      plusMonthly: false,
      plusAnnual: false,
    },
  });

  const isFounder = useMemo(
    () => isFounderEmail(user?.email, user?.emailVerified),
    [user?.email, user?.emailVerified]
  );

  // Reset simulated plan if signed-out or non-founder
  useEffect(() => {
    if (!isFounder && simulatedPlan !== null) {
      setSimulatedPlan(null);
    }
  }, [isFounder, simulatedPlan]);

  // Check server Stripe readiness once
  useEffect(() => {
    let active = true;
    fetch('/api/billing/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setBillingStatus({
          loaded: true,
          stripeConfigured: Boolean(data.stripeConfigured),
          webhookConfigured: Boolean(data.webhookConfigured),
          pricesConfigured: {
            proMonthly: Boolean(data.pricesConfigured?.proMonthly),
            proAnnual: Boolean(data.pricesConfigured?.proAnnual),
            plusMonthly: Boolean(data.pricesConfigured?.plusMonthly),
            plusAnnual: Boolean(data.pricesConfigured?.plusAnnual),
          },
        });
      })
      .catch(() => {
        if (!active) return;
        setBillingStatus((prev) => ({ ...prev, loaded: true }));
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-time subscription document sync + automatic first-login bootstrap
  useEffect(() => {
    if (!authReady) return;
    if (!user || DEMO_MODE) {
      setSubscription(null);
      setAllSubscriptions([]);
      setLoadingSubscription(false);
      return;
    }

    setLoadingSubscription(true);
    const subRef = doc(db, 'subscriptions', user.uid);
    let provisioning = false;

    const unsubscribe = onSnapshot(
      subRef,
      (snap) => {
        if (snap.exists()) {
          const mapped = mapDocToSubscription(user.uid, snap.data() as Record<string, unknown>);
          setSubscription(mapped);
          setLoadingSubscription(false);

          // Ensure founder account always reflects Plus Lifetime in Firestore
          if (
            isFounder &&
            (mapped.plan !== 'plus' ||
              mapped.status !== 'lifetime' ||
              mapped.provider !== 'founder')
          ) {
            void updateDoc(subRef, {
              plan: 'plus',
              status: 'lifetime',
              billingCycle: 'lifetime',
              provider: 'founder',
              email: (user.email ?? '').slice(0, 160),
              displayName: (user.displayName ?? 'Fundador').slice(0, 120),
              notes: 'Conta fundadora com acesso máximo vitalício.',
              updatedAt: serverTimestamp(),
            }).catch((err) => {
              console.warn('Could not refresh founder subscription doc:', err);
            });
          } else {
            // Keep displayName / email synced if changed
            const nextName = (user.displayName ?? '').slice(0, 120);
            const nextEmail = (user.email ?? '').slice(0, 160);
            if (
              (nextName && mapped.displayName !== nextName) ||
              (nextEmail && mapped.email !== nextEmail)
            ) {
              void updateDoc(subRef, {
                displayName: nextName || mapped.displayName,
                email: nextEmail || mapped.email,
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            }
          }
          return;
        }

        // First-time bootstrap: create initial record matching Firestore Zero-Trust rules
        if (!provisioning) {
          provisioning = true;
          const initialPayload = isFounder
            ? {
                userId: user.uid,
                email: (user.email ?? '').slice(0, 160),
                displayName: (user.displayName ?? 'Fundador').slice(0, 120),
                plan: 'plus' as PlanId,
                status: 'lifetime' as SubscriptionStatus,
                billingCycle: 'lifetime' as BillingCycle,
                provider: 'founder' as SubscriptionProvider,
                stripeCustomerId: '',
                stripeSubscriptionId: '',
                currentPeriodEnd: '',
                notes: 'Conta fundadora com acesso máximo vitalício.',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }
            : {
                userId: user.uid,
                email: (user.email ?? '').slice(0, 160),
                displayName: (user.displayName ?? 'Usuário').slice(0, 120),
                plan: 'free' as PlanId,
                status: 'active' as SubscriptionStatus,
                billingCycle: 'monthly' as BillingCycle,
                provider: 'none' as SubscriptionProvider,
                stripeCustomerId: '',
                stripeSubscriptionId: '',
                currentPeriodEnd: '',
                notes: '',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };

          void setDoc(subRef, initialPayload).catch((err) => {
            console.warn('Failed to initialize subscription doc:', err);
            setLoadingSubscription(false);
          });
        }
      },
      (err) => {
        console.warn('Subscription listener fallback:', err);
        setLoadingSubscription(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, user, isFounder]);

  const realPlanId: PlanId = useMemo(
    () => getEffectivePlanId(subscription, isFounder),
    [subscription, isFounder]
  );

  const effectivePlanId: PlanId = useMemo(() => {
    if (isFounder && simulatedPlan) return simulatedPlan;
    return realPlanId;
  }, [isFounder, simulatedPlan, realPlanId]);

  const planDefinition: PlanDefinition = useMemo(
    () => getPlanDefinition(effectivePlanId),
    [effectivePlanId]
  );

  const limits: PlanLimits = planDefinition.limits;

  const startCheckout = useCallback(
    async (plan: 'pro' | 'plus', billingCycle: 'monthly' | 'annual'): Promise<CheckoutResult> => {
      if (!user) {
        return { ok: false, error: 'Faça login primeiro para assinar um plano.' };
      }
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/billing/create-checkout-session', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ plan, billingCycle }),
        });
        const data = (await res.json()) as {
          checkoutUrl?: string;
          code?: string;
          error?: string;
        };
        if (!res.ok || !data.checkoutUrl) {
          return {
            ok: false,
            code: data.code,
            error: data.error || 'Não foi possível iniciar o checkout.',
          };
        }
        return { ok: true, checkoutUrl: data.checkoutUrl };
      } catch {
        return {
          ok: false,
          error: 'Erro de conexão com o servidor de assinaturas.',
        };
      }
    },
    [user]
  );

  const openBillingPortal = useCallback(async (): Promise<{
    ok: boolean;
    portalUrl?: string;
    error?: string;
  }> => {
    if (!user || !subscription?.stripeCustomerId) {
      return {
        ok: false,
        error: 'Nenhuma assinatura Stripe vinculada a esta conta.',
      };
    }
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/billing/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ stripeCustomerId: subscription.stripeCustomerId }),
      });
      const data = (await res.json()) as { portalUrl?: string; error?: string };
      if (!res.ok || !data.portalUrl) {
        return {
          ok: false,
          error: data.error || 'Não foi possível abrir o portal de cobrança.',
        };
      }
      return { ok: true, portalUrl: data.portalUrl };
    } catch {
      return { ok: false, error: 'Erro de conexão ao abrir o portal de cobrança.' };
    }
  }, [user, subscription?.stripeCustomerId]);

  // Founder-only: list all customer subscriptions
  const loadAllSubscriptions = useCallback(async () => {
    if (!isFounder) return;
    setLoadingAllSubs(true);
    try {
      const snap = await getDocs(collection(db, 'subscriptions'));
      const list = snap.docs
        .map((d) => mapDocToSubscription(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
      setAllSubscriptions(list);
    } catch (err) {
      console.error('Failed to load subscriptions:', err);
    } finally {
      setLoadingAllSubs(false);
    }
  }, [isFounder]);

  // Founder-only: manually update any user's subscription (e.g. PIX, agency deal, courtesy)
  const adminUpdateSubscription = useCallback(
    async (
      targetUserId: string,
      patch: {
        plan: PlanId;
        status: SubscriptionStatus;
        billingCycle: BillingCycle;
        provider?: SubscriptionProvider;
        notes?: string;
      }
    ): Promise<boolean> => {
      if (!isFounder) return false;
      try {
        const ref = doc(db, 'subscriptions', targetUserId);
        await updateDoc(ref, {
          plan: patch.plan,
          status: patch.status,
          billingCycle: patch.billingCycle,
          provider: patch.provider ?? (patch.plan === 'free' ? 'none' : 'manual'),
          notes: (patch.notes ?? '').slice(0, 300),
          updatedAt: serverTimestamp(),
        });
        setAllSubscriptions((prev) =>
          prev.map((item) =>
            item.userId === targetUserId
              ? {
                  ...item,
                  plan: patch.plan,
                  status: patch.status,
                  billingCycle: patch.billingCycle,
                  provider: patch.provider ?? (patch.plan === 'free' ? 'none' : 'manual'),
                  notes: (patch.notes ?? '').slice(0, 300),
                  updatedAtMs: Date.now(),
                }
              : item
          )
        );
        return true;
      } catch (err) {
        console.error('Failed to update customer subscription:', err);
        return false;
      }
    },
    [isFounder]
  );

  return {
    subscription,
    loadingSubscription,
    isFounder,
    realPlanId,
    effectivePlanId,
    planDefinition,
    limits,
    simulatedPlan,
    setSimulatedPlan,
    billingStatus,
    startCheckout,
    openBillingPortal,
    allSubscriptions,
    loadingAllSubs,
    loadAllSubscriptions,
    adminUpdateSubscription,
  };
}
