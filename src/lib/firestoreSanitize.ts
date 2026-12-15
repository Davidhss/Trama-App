import { FieldValue, serverTimestamp } from 'firebase/firestore';
import {
  AdAnatomy,
  BestPractice,
  BoardNotepad,
  BoardNotePage,
  CanvasEdge,
  CanvasNode,
  ClientBoard,
  DiagramTemplate,
  NoteBlock,
  NoteBlockType,
  PromptItem,
  SpaceFolder,
  VisualReference,
} from '../types';

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

const VALID_ANATOMY_FORMATS: AdAnatomy['format'][] = [
  'Vídeo Curto (9:16)',
  'Estático (4:5)',
  'Carrossel',
  'Pesquisa & Texto',
];

const VALID_PROMPT_CATEGORIES: PromptItem['category'][] = [
  'Copy de Anúncio',
  'Roteiro UGC',
  'Pesquisa de Público',
  'Análise de Performance',
  'Landing Page',
  'CRM & Retenção',
];

const VALID_REF_CHANNELS: VisualReference['channel'][] = [
  'Meta Ads',
  'TikTok Ads',
  'Google Ads',
  'Landing Page',
  'LinkedIn Ads',
];

const VALID_BP_CATEGORIES: BestPractice['category'][] = [
  'Tráfego Pago',
  'Criativos',
  'CRO & Funil',
  'Mensuração & KPIs',
];

export function sanitizeId(raw: string | undefined, prefix: string): string {
  const cleaned = (raw ?? '').replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  if (cleaned.length >= 1 && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`.slice(0, 128);
}

export function sanitizeOptionalId(raw: string | undefined): string {
  if (!raw || !raw.trim()) return '';
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}

export function sanitizeHexColor(raw: string | undefined, fallback = '#71717a'): string {
  const cleaned = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-fA-F]{3,8}$/.test(cleaned) ? cleaned : fallback;
}

export function clampString(value: unknown, maxLength: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  return str.slice(0, maxLength);
}

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function sanitizeViewport(vp?: { x: number; y: number; zoom: number }) {
  const x = typeof vp?.x === 'number' && Number.isFinite(vp.x) ? vp.x : 32;
  const y = typeof vp?.y === 'number' && Number.isFinite(vp.y) ? vp.y : 28;
  const rawZoom = typeof vp?.zoom === 'number' && Number.isFinite(vp.zoom) ? vp.zoom : 0.76;
  const zoom = Math.min(4.0, Math.max(0.1, Number(rawZoom.toFixed(3))));
  return { x, y, zoom };
}

function sanitizeNodes(nodes: CanvasNode[]): Record<string, unknown>[] {
  return (Array.isArray(nodes) ? nodes : []).slice(0, 120).map((n) => {
    const cleaned = stripUndefined({
      ...n,
      id: sanitizeId(n.id, 'node'),
      title: clampString(n.title, 200, 'Bloco'),
      imageUrl: n.imageUrl ? clampString(n.imageUrl, 120000) : undefined,
    });
    return cleaned as unknown as Record<string, unknown>;
  });
}

function sanitizeEdges(edges: CanvasEdge[]): Record<string, unknown>[] {
  return (Array.isArray(edges) ? edges : []).slice(0, 240).map((e) => {
    const cleaned = stripUndefined({
      ...e,
      id: sanitizeId(e.id, 'edge'),
      from: sanitizeId(e.from, 'node'),
      to: sanitizeId(e.to, 'node'),
      label: e.label !== undefined ? clampString(e.label, 120) : undefined,
    });
    return cleaned as unknown as Record<string, unknown>;
  });
}

export function buildFolderCreatePayload(folder: SpaceFolder, ownerId: string) {
  const id = sanitizeId(folder.id, 'folder');
  return {
    id,
    ownerId,
    name: clampString(folder.name, 80, 'Pasta').trim() || 'Pasta',
    color: sanitizeHexColor(folder.color, '#71717a'),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildFolderUpdatePayload(patch: { name?: string; color?: string }) {
  const out: Record<string, unknown> = {
    updatedAt: serverTimestamp() as FieldValue,
  };
  if (patch.name !== undefined) {
    out.name = clampString(patch.name, 80, 'Pasta').trim() || 'Pasta';
  }
  if (patch.color !== undefined) {
    out.color = sanitizeHexColor(patch.color, '#71717a');
  }
  return out;
}

export function buildBoardCreatePayload(board: ClientBoard, ownerId: string) {
  const id = sanitizeId(board.id, 'board');
  return {
    id,
    ownerId,
    clientName: clampString(board.clientName, 120, 'Cliente').trim() || 'Cliente',
    segment: clampString(board.segment, 120),
    objective: clampString(board.objective, 400),
    monthlyBudget: clampString(board.monthlyBudget, 80),
    folderId: sanitizeOptionalId(board.folderId),
    updatedAtDate: clampString(board.updatedAt || new Date().toISOString().slice(0, 10), 20),
    nodes: sanitizeNodes(board.nodes),
    edges: sanitizeEdges(board.edges),
    viewport: sanitizeViewport(board.viewport),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildBoardUpdatePayload(board: ClientBoard) {
  return {
    clientName: clampString(board.clientName, 120, 'Cliente').trim() || 'Cliente',
    segment: clampString(board.segment, 120),
    objective: clampString(board.objective, 400),
    monthlyBudget: clampString(board.monthlyBudget, 80),
    folderId: sanitizeOptionalId(board.folderId),
    updatedAtDate: clampString(board.updatedAt || new Date().toISOString().slice(0, 10), 20),
    nodes: sanitizeNodes(board.nodes),
    edges: sanitizeEdges(board.edges),
    viewport: sanitizeViewport(board.viewport),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

const VALID_NOTE_BLOCK_TYPES: NoteBlockType[] = [
  'paragraph',
  'h1',
  'h2',
  'h3',
  'bullet',
  'numbered',
  'todo',
  'quote',
  'callout',
  'divider',
];

const VALID_NOTE_ALIGNS = ['left', 'center', 'right'] as const;
const VALID_NOTE_TONES = ['default', 'blue', 'amber', 'emerald', 'rose'] as const;

function sanitizeNoteBlocks(blocks: NoteBlock[]): Record<string, unknown>[] {
  return (Array.isArray(blocks) ? blocks : []).slice(0, 120).map((b, idx) => {
    const type: NoteBlockType = VALID_NOTE_BLOCK_TYPES.includes(b.type)
      ? b.type
      : 'paragraph';
    const align =
      b.align && VALID_NOTE_ALIGNS.includes(b.align) ? b.align : undefined;
    const tone =
      b.tone && VALID_NOTE_TONES.includes(b.tone) ? b.tone : undefined;
    return stripUndefined({
      id: sanitizeId(b.id, `blk-${idx}`),
      type,
      text: type === 'divider' ? '' : clampString(b.text, 4000),
      checked: type === 'todo' ? Boolean(b.checked) : undefined,
      bold: b.bold ? true : undefined,
      italic: b.italic ? true : undefined,
      align,
      tone,
    }) as Record<string, unknown>;
  });
}

function sanitizeBoardNotePages(pages: BoardNotePage[]): Record<string, unknown>[] {
  return (Array.isArray(pages) ? pages : []).slice(0, 20).map((p, idx) => ({
    id: sanitizeId(p.id, `page-${idx}`),
    title: clampString(p.title, 160),
    blocks: sanitizeNoteBlocks(p.blocks),
    updatedAt: clampString(p.updatedAt || new Date().toISOString().slice(0, 10), 20),
  }));
}

export function buildBoardNotepadCreatePayload(notepad: BoardNotepad, ownerId: string) {
  const boardId = sanitizeId(notepad.boardId, 'board');
  return {
    id: boardId,
    ownerId,
    boardId,
    pages: sanitizeBoardNotePages(notepad.pages),
    updatedAtDate: clampString(notepad.updatedAt || new Date().toISOString().slice(0, 10), 20),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildBoardNotepadUpdatePayload(notepad: BoardNotepad) {
  return {
    pages: sanitizeBoardNotePages(notepad.pages),
    updatedAtDate: clampString(notepad.updatedAt || new Date().toISOString().slice(0, 10), 20),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildAnatomyCreatePayload(item: AdAnatomy, ownerId: string) {
  const id = sanitizeId(item.id, 'anat');
  const format = VALID_ANATOMY_FORMATS.includes(item.format)
    ? item.format
    : 'Vídeo Curto (9:16)';
  return {
    id,
    ownerId,
    title: clampString(item.title, 160, 'Anatomia').trim() || 'Anatomia',
    format,
    channel: clampString(item.channel, 120),
    funnelStage: clampString(item.funnelStage, 120),
    benchmarkCtr: clampString(item.benchmarkCtr, 40),
    benchmarkHookRate: clampString(item.benchmarkHookRate, 40),
    benchmarkRoas: clampString(item.benchmarkRoas, 40),
    summary: clampString(item.summary, 1200),
    previewImage: clampString(item.previewImage ?? '', 250000),
    blocks: (Array.isArray(item.blocks) ? item.blocks : [])
      .slice(0, 30)
      .map((b) => stripUndefined(b)),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildAnatomyUpdatePayload(item: AdAnatomy) {
  const format = VALID_ANATOMY_FORMATS.includes(item.format)
    ? item.format
    : 'Vídeo Curto (9:16)';
  return {
    title: clampString(item.title, 160, 'Anatomia').trim() || 'Anatomia',
    format,
    channel: clampString(item.channel, 120),
    funnelStage: clampString(item.funnelStage, 120),
    benchmarkCtr: clampString(item.benchmarkCtr, 40),
    benchmarkHookRate: clampString(item.benchmarkHookRate, 40),
    benchmarkRoas: clampString(item.benchmarkRoas, 40),
    summary: clampString(item.summary, 1200),
    previewImage: clampString(item.previewImage ?? '', 250000),
    blocks: (Array.isArray(item.blocks) ? item.blocks : [])
      .slice(0, 30)
      .map((b) => stripUndefined(b)),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildPromptCreatePayload(item: PromptItem, ownerId: string) {
  const id = sanitizeId(item.id, 'pr');
  const category = VALID_PROMPT_CATEGORIES.includes(item.category)
    ? item.category
    : 'Copy de Anúncio';
  return {
    id,
    ownerId,
    title: clampString(item.title, 160, 'Prompt').trim() || 'Prompt',
    category,
    description: clampString(item.description, 600),
    template: clampString(item.template, 10000, 'Prompt').trim() || 'Prompt',
    recommendedModel: clampString(item.recommendedModel, 80),
    favorite: Boolean(item.favorite),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildPromptUpdatePayload(item: PromptItem) {
  const category = VALID_PROMPT_CATEGORIES.includes(item.category)
    ? item.category
    : 'Copy de Anúncio';
  return {
    title: clampString(item.title, 160, 'Prompt').trim() || 'Prompt',
    category,
    description: clampString(item.description, 600),
    template: clampString(item.template, 10000, 'Prompt').trim() || 'Prompt',
    recommendedModel: clampString(item.recommendedModel, 80),
    favorite: Boolean(item.favorite),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildReferenceCreatePayload(item: VisualReference, ownerId: string) {
  const id = sanitizeId(item.id, 'ref');
  const channel = VALID_REF_CHANNELS.includes(item.channel) ? item.channel : 'Meta Ads';
  return {
    id,
    ownerId,
    title: clampString(item.title, 160, 'Referência').trim() || 'Referência',
    brand: clampString(item.brand, 120),
    channel,
    format: clampString(item.format, 100),
    angle: clampString(item.angle, 200),
    imageUrl: clampString(item.imageUrl ?? '', 250000),
    whyItConverts: clampString(item.whyItConverts, 1200),
    keyTakeaways: (Array.isArray(item.keyTakeaways) ? item.keyTakeaways : [])
      .slice(0, 20)
      .map((s) => clampString(s, 300)),
    savedAt: clampString(item.savedAt || new Date().toISOString().slice(0, 10), 20),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildReferenceUpdatePayload(item: VisualReference) {
  const channel = VALID_REF_CHANNELS.includes(item.channel) ? item.channel : 'Meta Ads';
  return {
    title: clampString(item.title, 160, 'Referência').trim() || 'Referência',
    brand: clampString(item.brand, 120),
    channel,
    format: clampString(item.format, 100),
    angle: clampString(item.angle, 200),
    imageUrl: clampString(item.imageUrl ?? '', 250000),
    whyItConverts: clampString(item.whyItConverts, 1200),
    keyTakeaways: (Array.isArray(item.keyTakeaways) ? item.keyTakeaways : [])
      .slice(0, 20)
      .map((s) => clampString(s, 300)),
    savedAt: clampString(item.savedAt || new Date().toISOString().slice(0, 10), 20),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildBestPracticeCreatePayload(item: BestPractice, ownerId: string) {
  const id = sanitizeId(item.id, 'bp');
  const category = VALID_BP_CATEGORIES.includes(item.category)
    ? item.category
    : 'Criativos';
  return {
    id,
    ownerId,
    title: clampString(item.title, 160, 'Playbook').trim() || 'Playbook',
    category,
    summary: clampString(item.summary, 600),
    steps: (Array.isArray(item.steps) ? item.steps : [])
      .slice(0, 50)
      .map((s) => stripUndefined(s)),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildBestPracticeUpdatePayload(item: BestPractice) {
  const category = VALID_BP_CATEGORIES.includes(item.category)
    ? item.category
    : 'Criativos';
  return {
    title: clampString(item.title, 160, 'Playbook').trim() || 'Playbook',
    category,
    summary: clampString(item.summary, 600),
    steps: (Array.isArray(item.steps) ? item.steps : [])
      .slice(0, 50)
      .map((s) => stripUndefined(s)),
    updatedAtDate: clampString(item.updatedAt || new Date().toISOString().slice(0, 10), 20),
    updatedAt: serverTimestamp() as FieldValue,
  };
}

export function buildDiagramTemplateCreatePayload(
  item: DiagramTemplate,
  ownerId: string
) {
  const id = sanitizeId(item.id, 'dtpl');
  const kind: DiagramTemplate['kind'] =
    item.kind === 'value_ladder' ? 'value_ladder' : 'sales_funnel';
  const base: Record<string, unknown> = {
    id,
    ownerId,
    kind,
    name: clampString(item.name, 80, 'Meu Modelo').trim() || 'Meu Modelo',
    title: clampString(item.title, 160),
    subtitle: clampString(item.subtitle, 300),
    funnelStages: (Array.isArray(item.funnelStages) ? item.funnelStages : [])
      .slice(0, 20)
      .map((s) => stripUndefined(s)),
    valueLadderSteps: (Array.isArray(item.valueLadderSteps) ? item.valueLadderSteps : [])
      .slice(0, 20)
      .map((s) => stripUndefined(s)),
    xAxisLabel: clampString(item.xAxisLabel ?? '', 60),
    yAxisLabel: clampString(item.yAxisLabel ?? '', 60),
    createdAt: serverTimestamp() as FieldValue,
    updatedAt: serverTimestamp() as FieldValue,
  };
  if (item.continuityOffer) {
    base.continuityOffer = stripUndefined(item.continuityOffer);
  }
  return base as { id: string } & Record<string, unknown>;
}

export function buildDiagramTemplateUpdatePayload(item: DiagramTemplate) {
  const base: Record<string, unknown> = {
    name: clampString(item.name, 80, 'Meu Modelo').trim() || 'Meu Modelo',
    title: clampString(item.title, 160),
    subtitle: clampString(item.subtitle, 300),
    funnelStages: (Array.isArray(item.funnelStages) ? item.funnelStages : [])
      .slice(0, 20)
      .map((s) => stripUndefined(s)),
    valueLadderSteps: (Array.isArray(item.valueLadderSteps) ? item.valueLadderSteps : [])
      .slice(0, 20)
      .map((s) => stripUndefined(s)),
    xAxisLabel: clampString(item.xAxisLabel ?? '', 60),
    yAxisLabel: clampString(item.yAxisLabel ?? '', 60),
    updatedAt: serverTimestamp() as FieldValue,
  };
  if (item.continuityOffer) {
    base.continuityOffer = stripUndefined(item.continuityOffer);
  }
  return base;
}

/**
 * Compresses an uploaded image file on an offscreen canvas so it stays safely
 * under Firestore document size limits and blueprint maxLength bounds without
 * corrupting base64 data by mid-string truncation.
 */
export function compressImageFile(
  file: File,
  maxDimension = 720,
  maxChars = 115000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida.'));
      img.onload = () => {
        const attempts: Array<{ dim: number; quality: number }> = [
          { dim: maxDimension, quality: 0.74 },
          { dim: Math.min(maxDimension, 600), quality: 0.62 },
          { dim: Math.min(maxDimension, 480), quality: 0.52 },
          { dim: Math.min(maxDimension, 360), quality: 0.45 },
        ];

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result.slice(0, maxChars) : '');
          return;
        }

        let lastResult = '';
        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.dim / Math.max(img.width, img.height, 1));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          canvas.width = width;
          canvas.height = height;
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          lastResult = canvas.toDataURL('image/jpeg', attempt.quality);
          if (lastResult.length <= maxChars) {
            resolve(lastResult);
            return;
          }
        }
        resolve(lastResult.length <= maxChars ? lastResult : '');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
