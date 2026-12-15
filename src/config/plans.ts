export type PlanId = 'free' | 'pro' | 'plus';
export type BillingCycle = 'monthly' | 'annual' | 'lifetime';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'lifetime';
export type SubscriptionProvider = 'none' | 'stripe' | 'manual' | 'founder';

export const FOUNDER_EMAIL = 'contatodavidhss@gmail.com';

export interface PlanLimits {
  /** Maximum number of client boards. null = unlimited */
  maxBoards: number | null;
  /** Maximum number of blocks inside a single board (Firestore safe cap = 120) */
  maxNodesPerBoard: number;
  /** Maximum number of client folders. null = unlimited */
  maxFolders: number | null;
  /** AI Lousa <-> Texto (describe board & generate flow from text) */
  allowAiFlow: boolean;
  /** Maximum export resolution quality ('standard' = 1x, 'hd' = 2x, 'ultra' = 3x) */
  maxExportQuality: 'standard' | 'hd' | 'ultra';
  /** Allow PDF document export (PNG 1x is always free) */
  allowPdfExport: boolean;
  /** Allow JSON full workspace backup & restore */
  allowJsonBackup: boolean;
  /** Allow saving custom reusable Sales Funnel / Value Ladder templates */
  allowCustomTemplates: boolean;
  /** Biblioteca de estratégias da comunidade: ver, duplicar e publicar */
  allowLibrary: boolean;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  audience: string;
  monthlyPriceBrl: number;
  annualMonthlyPriceBrl: number;
  recommended?: boolean;
  ctaLabel: string;
  limits: PlanLimits;
  highlights: string[];
}

export interface UserSubscription {
  userId: string;
  email: string;
  displayName: string;
  plan: PlanId;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  provider: SubscriptionProvider;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  currentPeriodEnd: string;
  notes: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

/**
 * Commercial SaaS tier architecture inspired by Miro's PLG (Product-Led Growth) model:
 * - Free unlocks ALL canvas block types so users experience the full product value immediately,
 *   while capping board count, blocks per board, and pro delivery features (PDF/HD export, AI, JSON).
 * - Pro is the high-conversion workhorse for solo traffic managers & consultants (up to 15 clients).
 * - Plus is the agency-grade maximum tier with unlimited clients, max 120-block boards, and 3x Ultra-HD export.
 */
export const PLAN_DEFINITIONS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Gratuito',
    tagline: 'Organize seu primeiro funil de vendas e valide suas campanhas sem cartão',
    audience: 'Para conhecer e montar os primeiros funis',
    monthlyPriceBrl: 0,
    annualMonthlyPriceBrl: 0,
    ctaLabel: 'Começar grátis',
    limits: {
      maxBoards: 3,
      maxNodesPerBoard: 40,
      maxFolders: 2,
      allowAiFlow: false,
      maxExportQuality: 'standard',
      allowPdfExport: false,
      allowJsonBackup: false,
      allowCustomTemplates: false,
      allowLibrary: false,
    },
    highlights: [
      'Todos os blocos de funil liberados',
      'Até 3 lousas com 40 blocos cada',
      'Raio-X e resumo automático da estratégia',
      'Modelos prontos de funil',
      'Exportação em PNG',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    tagline: 'Para quem faz marketing todo dia ou comanda o crescimento da própria empresa',
    audience: 'Para gestores e profissionais de marketing',
    monthlyPriceBrl: 49,
    annualMonthlyPriceBrl: 39,
    recommended: true,
    ctaLabel: 'Assinar Pro',
    limits: {
      maxBoards: 15,
      maxNodesPerBoard: 80,
      maxFolders: 10,
      allowAiFlow: true,
      maxExportQuality: 'hd',
      allowPdfExport: true,
      allowJsonBackup: true,
      allowCustomTemplates: true,
      allowLibrary: true,
    },
    highlights: [
      'Biblioteca de estratégias para duplicar e publicar',
      'Até 15 lousas com 80 blocos cada',
      'IA que escreve o resumo e cria funis por texto',
      'PDF e PNG em alta para apresentar ao cliente',
      'Pastas, modelos salvos e backup',
    ],
  },
  plus: {
    id: 'plus',
    name: 'Plus',
    tagline: 'Escala sem limites para agências, times de marketing e operações com múltiplas ofertas',
    audience: 'Para agências e times',
    monthlyPriceBrl: 119,
    annualMonthlyPriceBrl: 95,
    ctaLabel: 'Assinar Plus',
    limits: {
      maxBoards: null,
      maxNodesPerBoard: 120,
      maxFolders: null,
      allowAiFlow: true,
      maxExportQuality: 'ultra',
      allowPdfExport: true,
      allowJsonBackup: true,
      allowCustomTemplates: true,
      allowLibrary: true,
    },
    highlights: [
      'Tudo do Pro, com a Biblioteca',
      'Lousas e pastas ilimitadas',
      'Até 120 blocos por lousa',
      'Exportação Ultra-HD em PNG e PDF',
      'IA para toda a equipe e suporte prioritário',
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ['free', 'pro', 'plus'];

export interface ComparisonRow {
  label: string;
  free: string;
  pro: string;
  plus: string;
}

export const PLAN_COMPARISON_ROWS: ComparisonRow[] = [
  {
    label: 'Lousas de clientes ou projetos',
    free: 'Até 3',
    pro: 'Até 15',
    plus: 'Ilimitadas',
  },
  {
    label: 'Blocos por lousa',
    free: 'Até 40',
    pro: 'Até 80',
    plus: 'Até 120',
  },
  {
    label: 'Pastas de organização',
    free: '2 pastas',
    pro: 'Até 10 pastas',
    plus: 'Ilimitadas',
  },
  {
    label: 'Todos os blocos de funil',
    free: 'Liberado',
    pro: 'Liberado',
    plus: 'Liberado',
  },
  {
    label: 'Raio-X da lousa e resumo automático',
    free: 'Liberado',
    pro: 'Liberado',
    plus: 'Liberado',
  },
  {
    label: 'Biblioteca de estratégias',
    free: '—',
    pro: 'Incluído',
    plus: 'Incluído',
  },
  {
    label: 'Exportação de imagem PNG',
    free: 'Padrão',
    pro: 'Alta (2x)',
    plus: 'Ultra-HD (3x)',
  },
  {
    label: 'Exportação em PDF',
    free: '—',
    pro: 'Incluído',
    plus: 'Incluído',
  },
  {
    label: 'IA: resumo e funil a partir de texto',
    free: '—',
    pro: 'Incluído',
    plus: 'Incluído',
  },
  {
    label: 'Modelos salvos e backup',
    free: '—',
    pro: 'Incluído',
    plus: 'Incluído',
  },
];

export function getPlanDefinition(planId: PlanId): PlanDefinition {
  return PLAN_DEFINITIONS[planId] ?? PLAN_DEFINITIONS.free;
}

export function isFounderEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === FOUNDER_EMAIL && emailVerified !== false;
}

export function formatBrl(value: number): string {
  if (value === 0) return 'R$ 0';
  return `R$ ${value.toLocaleString('pt-BR')}`;
}

export function getEffectivePlanId(sub: UserSubscription | null, isFounder: boolean): PlanId {
  if (isFounder) return 'plus';
  if (!sub) return 'free';
  if (sub.status === 'canceled' || sub.status === 'past_due') {
    return 'free';
  }
  return sub.plan;
}

export function formatLimitCount(current: number, max: number | null): string {
  if (max === null) return `${current} / ilimitado`;
  return `${current} / ${max}`;
}
