import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

/* ------------------------------------------------------------------ */
/* Perfil de qualificação preenchido no onboarding                      */
/* ------------------------------------------------------------------ */

export type LeadRole = 'agency' | 'freelancer' | 'consultant' | 'inhouse' | 'owner' | 'student';
export type ClientsRange = '0' | '1-3' | '4-10' | '11-25' | '26+';
export type AdSpendRange = 'ate-5k' | '5-20k' | '20-100k' | '100k+' | 'nao-sei';
export type PlanChoice = '' | 'free' | 'pro' | 'plus';

export interface LeadProfileInput {
  role: LeadRole;
  clientsRange: ClientsRange;
  adSpendRange: AdSpendRange;
  channels: string[];
  goal: string;
  displayName: string;
  company: string;
  whatsapp: string;
  source: string;
}

export interface LeadProfile extends LeadProfileInput {
  userId: string;
  email: string;
  score: number;
  tier: 'quente' | 'morno' | 'frio';
  planChoice: PlanChoice;
  createdAtMs?: number;
}

export const ROLE_OPTIONS: { id: LeadRole; label: string; hint: string }[] = [
  { id: 'agency', label: 'Tenho uma agência', hint: 'Atendo clientes com um time' },
  { id: 'freelancer', label: 'Gestor(a) de tráfego', hint: 'Freelancer ou PJ, atendo clientes' },
  { id: 'consultant', label: 'Consultor(a) / Estrategista', hint: 'Desenho estratégia e jornada' },
  { id: 'inhouse', label: 'Marketing de uma empresa', hint: 'Cuido do marketing de onde trabalho' },
  { id: 'owner', label: 'Dono(a) de negócio', hint: 'Quero organizar o meu próprio marketing' },
  { id: 'student', label: 'Estou começando', hint: 'Estudando ou montando a primeira estratégia' },
];

export const CLIENTS_OPTIONS: { id: ClientsRange; label: string }[] = [
  { id: '0', label: 'Nenhuma ainda' },
  { id: '1-3', label: '1 a 3' },
  { id: '4-10', label: '4 a 10' },
  { id: '11-25', label: '11 a 25' },
  { id: '26+', label: 'Mais de 25' },
];

export const SPEND_OPTIONS: { id: AdSpendRange; label: string }[] = [
  { id: 'ate-5k', label: 'Até R$ 5 mil' },
  { id: '5-20k', label: 'R$ 5 a 20 mil' },
  { id: '20-100k', label: 'R$ 20 a 100 mil' },
  { id: '100k+', label: 'Mais de R$ 100 mil' },
  { id: 'nao-sei', label: 'Não sei / não invisto' },
];

export const CHANNEL_OPTIONS = [
  'Meta Ads',
  'Google Ads',
  'TikTok Ads',
  'LinkedIn Ads',
  'Instagram orgânico',
  'WhatsApp / CRM',
  'E-mail',
  'SEO / Blog',
];

export const GOAL_OPTIONS = [
  'Apresentar a estratégia para o cliente',
  'Organizar campanhas e funis num lugar só',
  'Padronizar o processo da equipe',
  'Vender mais serviços / fechar contratos',
  'Aprender a montar funis',
];

export const SOURCE_OPTIONS = ['Instagram', 'YouTube', 'LinkedIn', 'Indicação', 'Google', 'Outro'];

export function scoreLead(p: LeadProfileInput): { score: number; tier: LeadProfile['tier'] } {
  const role: Record<LeadRole, number> = {
    agency: 30,
    freelancer: 25,
    consultant: 22,
    inhouse: 20,
    owner: 14,
    student: 3,
  };
  const clients: Record<ClientsRange, number> = { '0': 0, '1-3': 10, '4-10': 20, '11-25': 27, '26+': 30 };
  const spend: Record<AdSpendRange, number> = { 'ate-5k': 5, '5-20k': 12, '20-100k': 20, '100k+': 25, 'nao-sei': 2 };
  const score = Math.min(
    100,
    role[p.role] + clients[p.clientsRange] + spend[p.adSpendRange] + Math.min(10, p.channels.length * 2) + (p.whatsapp.trim() ? 5 : 0)
  );
  return { score, tier: score >= 65 ? 'quente' : score >= 38 ? 'morno' : 'frio' };
}

/** Plano sugerido a partir das respostas — usado para destacar o card certo. */
export function suggestPlan(p: Pick<LeadProfileInput, 'role' | 'clientsRange'>): 'free' | 'pro' | 'plus' {
  if (p.clientsRange === '26+' || (p.role === 'agency' && p.clientsRange === '11-25')) return 'plus';
  if (p.clientsRange === '0' || p.role === 'student') return 'free';
  return 'pro';
}

const clamp = (v: string, n: number) => (v ?? '').toString().slice(0, n);

/* ---------------------------- Persistência ---------------------------- */

const DEMO_KEY = 'trama-demo-lead-profile';

export async function fetchLeadProfile(uid: string, demo: boolean): Promise<LeadProfile | null> {
  if (demo) {
    if (new URLSearchParams(window.location.search).has('onboarding')) return null;
    const raw = localStorage.getItem(DEMO_KEY);
    return raw ? (JSON.parse(raw) as LeadProfile) : null;
  }
  const snap = await getDoc(doc(db, 'leadProfiles', uid));
  return snap.exists() ? (snap.data() as LeadProfile) : null;
}

export async function saveLeadProfile(
  user: { uid: string; email?: string | null },
  input: LeadProfileInput,
  demo: boolean
): Promise<LeadProfile> {
  const { score, tier } = scoreLead(input);
  const profile: LeadProfile = {
    userId: user.uid,
    email: clamp(user.email ?? '', 160),
    role: input.role,
    clientsRange: input.clientsRange,
    adSpendRange: input.adSpendRange,
    channels: input.channels.slice(0, 12).map((c) => clamp(c, 40)),
    goal: clamp(input.goal, 120),
    displayName: clamp(input.displayName.trim(), 120),
    company: clamp(input.company.trim(), 120),
    whatsapp: clamp(input.whatsapp.replace(/[^\d+()\s-]/g, ''), 30),
    source: clamp(input.source, 40),
    score,
    tier,
    planChoice: '',
  };
  if (demo) {
    localStorage.setItem(DEMO_KEY, JSON.stringify(profile));
    return profile;
  }
  await setDoc(doc(db, 'leadProfiles', user.uid), {
    ...profile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return profile;
}

export async function savePlanChoice(uid: string, choice: PlanChoice, demo: boolean): Promise<void> {
  if (demo) {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) localStorage.setItem(DEMO_KEY, JSON.stringify({ ...JSON.parse(raw), planChoice: choice }));
    return;
  }
  await updateDoc(doc(db, 'leadProfiles', uid), { planChoice: choice, updatedAt: serverTimestamp() });
}

/** Somente o admin (regra no Firestore). */
export async function listLeadProfiles(): Promise<LeadProfile[]> {
  const snap = await getDocs(query(collection(db, 'leadProfiles'), orderBy('createdAt', 'desc'), limit(300)));
  return snap.docs.map((d) => {
    const data = d.data() as LeadProfile & { createdAt?: { toMillis?: () => number } };
    return { ...data, createdAtMs: data.createdAt?.toMillis?.() };
  });
}

export const ROLE_LABEL: Record<LeadRole, string> = Object.fromEntries(
  ROLE_OPTIONS.map((r) => [r.id, r.label])
) as Record<LeadRole, string>;
export const CLIENTS_LABEL: Record<ClientsRange, string> = Object.fromEntries(
  CLIENTS_OPTIONS.map((r) => [r.id, r.label])
) as Record<ClientsRange, string>;
export const SPEND_LABEL: Record<AdSpendRange, string> = Object.fromEntries(
  SPEND_OPTIONS.map((r) => [r.id, r.label])
) as Record<AdSpendRange, string>;

/* ------------------------------------------------------------------ */
/* Garantia de entrega: se o Firestore recusar (regras não publicadas,  */
/* rede), as respostas ficam guardadas no navegador e são reenviadas    */
/* no próximo acesso. Assim ninguém pula o onboarding e nada se perde.  */
/* ------------------------------------------------------------------ */
const pendingKey = (uid: string) => `trama-lead-pending-${uid}`;

export function savePendingLead(uid: string, input: LeadProfileInput, planChoice: PlanChoice = ''): void {
  try {
    localStorage.setItem(pendingKey(uid), JSON.stringify({ input, planChoice }));
  } catch {
    /* armazenamento indisponível */
  }
}

export function hasPendingLead(uid: string): boolean {
  try {
    return Boolean(localStorage.getItem(pendingKey(uid)));
  } catch {
    return false;
  }
}

/** Tenta enviar respostas guardadas localmente. Retorna true se enviou. */
export async function flushPendingLead(user: { uid: string; email?: string | null }): Promise<boolean> {
  const raw = (() => {
    try {
      return localStorage.getItem(pendingKey(user.uid));
    } catch {
      return null;
    }
  })();
  if (!raw) return false;
  const { input, planChoice } = JSON.parse(raw) as { input: LeadProfileInput; planChoice?: PlanChoice };
  await saveLeadProfile(user, input, false);
  if (planChoice) await savePlanChoice(user.uid, planChoice, false).catch(() => undefined);
  localStorage.removeItem(pendingKey(user.uid));
  return true;
}


export function setPendingPlanChoice(uid: string, planChoice: PlanChoice): void {
  try {
    const raw = localStorage.getItem(pendingKey(uid));
    if (raw) localStorage.setItem(pendingKey(uid), JSON.stringify({ ...JSON.parse(raw), planChoice }));
  } catch {
    /* ignora */
  }
}
