import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { CanvasEdge, CanvasNode, ClientBoard, ConversionDestination } from '../types';
import { createBoardFromTemplate } from '../data/seedData';

/* ------------------------------------------------------------------ */
/* Biblioteca de estratégias (comunidade, só pagantes)                  */
/* ------------------------------------------------------------------ */

export interface LibraryItem {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  description: string;
  segment: string;
  tags: string[];
  destinations: string[];
  nodeCount: number;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  createdAtMs?: number;
}

export interface SanitizeOptions {
  /** Remove nome do cliente dos textos. */
  hideClientName: boolean;
  /** Remove URLs, links de planilha, imagens e criativos. */
  removeLinks: boolean;
  /** Remove métricas, verbas e valores. */
  removeNumbers: boolean;
  /** Remove observações livres, notas e checklists. */
  removeNotes: boolean;
}

export const DEFAULT_SANITIZE: SanitizeOptions = {
  hideClientName: true,
  removeLinks: true,
  removeNumbers: true,
  removeNotes: false,
};

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const PHONE_RE = /(\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}/g;
const URL_RE = /\b(https?:\/\/|www\.)\S+/gi;

const LINK_KEYS = ['url', 'destinationUrl', 'previewImage'];
const NUMBER_KEYS = [
  'budget',
  'metricPrimaryValue',
  'metricSecondaryValue',
  'offerPrice',
  'kpis',
  'chartData',
  'tableRows',
];
const NOTE_KEYS = ['description', 'checklist', 'notes'];

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Conta e remove o que é sensível. Retorna a lousa limpa + um relatório do que saiu. */
export function sanitizeBoardForLibrary(
  board: ClientBoard,
  opts: SanitizeOptions
): { nodes: CanvasNode[]; edges: CanvasEdge[]; removed: Record<string, number> } {
  const removed: Record<string, number> = { links: 0, numbers: 0, contacts: 0, notes: 0, clientName: 0 };
  const clientName = board.clientName?.trim();
  const clientRe = clientName && clientName.length >= 3 ? new RegExp(escapeRe(clientName), 'gi') : null;

  const scrubText = (v: string): string => {
    let out = v;
    const contacts = (out.match(EMAIL_RE)?.length ?? 0) + (out.match(PHONE_RE)?.length ?? 0);
    if (contacts) {
      removed.contacts += contacts;
      out = out.replace(EMAIL_RE, '[e-mail]').replace(PHONE_RE, '[telefone]');
    }
    if (opts.removeLinks && URL_RE.test(out)) {
      removed.links += 1;
      out = out.replace(URL_RE, '[link]');
    }
    URL_RE.lastIndex = 0;
    if (opts.hideClientName && clientRe && clientRe.test(out)) {
      removed.clientName += 1;
      out = out.replace(clientRe, 'Cliente');
    }
    if (clientRe) clientRe.lastIndex = 0;
    return out;
  };

  const scrubDeep = (v: unknown): unknown => {
    if (typeof v === 'string') return scrubText(v);
    if (Array.isArray(v)) return v.map(scrubDeep);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, val]) => [k, scrubDeep(val)]));
    }
    return v;
  };

  const nodes = board.nodes
    .filter((n) => n.type !== 'drawing')
    .map((n) => {
      const copy: Record<string, unknown> = { ...n };
      if (opts.removeLinks) {
        for (const k of LINK_KEYS) {
          if (copy[k]) {
            removed.links += 1;
            delete copy[k];
          }
        }
      }
      if (opts.removeNumbers) {
        for (const k of NUMBER_KEYS) {
          if (copy[k] !== undefined && copy[k] !== '' && !(Array.isArray(copy[k]) && (copy[k] as unknown[]).length === 0)) {
            removed.numbers += 1;
            delete copy[k];
          }
        }
      }
      if (opts.removeNotes && n.type !== 'note') {
        for (const k of NOTE_KEYS) {
          if (copy[k]) {
            removed.notes += 1;
            delete copy[k];
          }
        }
      }
      // Criativos do cliente (e imagens base64 pesadas) nunca vão para a biblioteca
      if (copy.imageUrl) {
        removed.links += 1;
        delete copy.imageUrl;
      }
      // Telefones e e-mails escritos em qualquer texto sempre saem
      return scrubDeep(copy) as CanvasNode;
    })
    .filter((n) => {
      if (opts.removeNotes && n.type === 'note') {
        removed.notes += 1;
        return false;
      }
      return true;
    });

  const ids = new Set(nodes.map((n) => n.id));
  const edges = board.edges
    .filter((e) => ids.has(e.from) && ids.has(e.to))
    .map((e) => ({ ...e, label: e.label ? scrubText(e.label) : e.label }));

  return { nodes, edges, removed };
}

const DEST_LABELS: Record<ConversionDestination, string> = {
  lead_form: 'Formulário nativo',
  whatsapp: 'WhatsApp',
  website: 'Site / LP',
  instagram_direct: 'Direct',
  instagram_profile: 'Perfil IG',
  messenger: 'Messenger',
  call: 'Ligação',
};

/** Rótulos de destino que aparecem como filtro na Biblioteca. */
export function detectDestinations(nodes: CanvasNode[]): string[] {
  const out = new Set<string>();
  for (const n of nodes) {
    if (n.conversionDestination) out.add(DEST_LABELS[n.conversionDestination]);
    if (n.type === 'lead_form') out.add('Formulário nativo');
    if (n.type === 'whatsapp') out.add('WhatsApp');
    if (n.type === 'landing_page') out.add('Site / LP');
    if (n.type === 'checkout') out.add('Checkout');
    if (n.type === 'webinar') out.add('Webinar');
  }
  return Array.from(out).slice(0, 8);
}

/* ---------------------------- Persistência ---------------------------- */

const DEMO_KEY = 'trama-demo-library';

function demoSamples(): LibraryItem[] {
  const mk = (
    id: string,
    template: 'lead_form_funnel' | 'whatsapp_funnel' | 'lp_funnel' | 'journey',
    title: string,
    description: string,
    segment: string,
    authorName: string,
    tags: string[]
  ): LibraryItem => {
    const b = createBoardFromTemplate({ clientName: 'Cliente', segment, objective: '', monthlyBudget: '', template });
    const { nodes, edges } = sanitizeBoardForLibrary(b, DEFAULT_SANITIZE);
    return {
      id,
      authorId: 'demo',
      authorName,
      title,
      description,
      segment,
      tags,
      destinations: detectDestinations(nodes),
      nodeCount: nodes.length,
      nodes,
      edges,
      createdAtMs: Date.now() - Math.floor(Math.random() * 20) * 86400000,
    };
  };
  return [
    mk('demo-1', 'lead_form_funnel', 'Lead Ads de alta intenção para clínicas', 'Formulário nativo com 2 perguntas de qualificação, leads direto na planilha e abordagem no WhatsApp em até 5 min.', 'Saúde & Estética', 'Equipe Trama', ['Meta Ads', 'Lead Ads', 'Agendamento']),
    mk('demo-2', 'whatsapp_funnel', 'Clique para WhatsApp com remarketing', 'Público frio + remarketing de 30 dias levando direto para conversa, com triagem e registro em planilha.', 'Serviços locais', 'Equipe Trama', ['Meta Ads', 'WhatsApp']),
    mk('demo-3', 'lp_funnel', 'Captura em landing page + CRM', 'Campanha de pesquisa e Meta levando para LP de captura, integrada ao CRM e ao WhatsApp do comercial.', 'B2B', 'Equipe Trama', ['Google Ads', 'LP', 'CRM']),
    mk('demo-4', 'journey', 'Jornada full-funnel em 3 etapas', 'Atração, consideração e conversão com conteúdo, remarketing e oferta direta.', 'Infoprodutos', 'Equipe Trama', ['Full-funnel', 'Remarketing']),
  ];
}

export async function listLibrary(demo: boolean): Promise<LibraryItem[]> {
  if (demo) {
    const mine = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]') as LibraryItem[];
    return [...mine, ...demoSamples()];
  }
  const snap = await getDocs(query(collection(db, 'library'), orderBy('createdAt', 'desc'), limit(200)));
  return snap.docs.map((d) => {
    const data = d.data() as LibraryItem & { createdAt?: { toMillis?: () => number } };
    return { ...data, createdAtMs: data.createdAt?.toMillis?.() };
  });
}

export async function publishToLibrary(item: Omit<LibraryItem, 'createdAtMs'>, demo: boolean): Promise<void> {
  const clean = JSON.parse(JSON.stringify(item)) as LibraryItem; // remove undefined
  if (demo) {
    const mine = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]') as LibraryItem[];
    localStorage.setItem(DEMO_KEY, JSON.stringify([{ ...clean, createdAtMs: Date.now() }, ...mine]));
    return;
  }
  await setDoc(doc(db, 'library', clean.id), {
    ...clean,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteLibraryItem(id: string, demo: boolean): Promise<void> {
  if (demo) {
    const mine = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]') as LibraryItem[];
    localStorage.setItem(DEMO_KEY, JSON.stringify(mine.filter((i) => i.id !== id)));
    return;
  }
  await deleteDoc(doc(db, 'library', id));
}

/** Transforma um item da biblioteca numa lousa nova do usuário. */
export function libraryItemToBoard(item: LibraryItem): ClientBoard {
  const stamp = Date.now().toString(36);
  const idMap = new Map<string, string>();
  const nodes = item.nodes.map((n, i) => {
    const id = `n-${stamp}-${i}`;
    idMap.set(n.id, id);
    return { ...JSON.parse(JSON.stringify(n)), id } as CanvasNode;
  });
  const edges = item.edges
    .filter((e) => idMap.has(e.from) && idMap.has(e.to))
    .map((e, i) => ({ ...e, id: `e-${stamp}-${i}`, from: idMap.get(e.from)!, to: idMap.get(e.to)! }));
  return {
    id: `board-${Date.now()}`,
    clientName: item.title.slice(0, 120),
    segment: item.segment.slice(0, 120),
    objective: item.description.slice(0, 400),
    monthlyBudget: '',
    updatedAt: new Date().toISOString().slice(0, 10),
    viewport: { x: 70, y: 70, zoom: 0.66 },
    nodes,
    edges,
  };
}
