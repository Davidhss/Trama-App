import { CanvasEdge, CanvasNode, ClientBoard, ConversionDestination, NodeType } from '../types';

/* ------------------------------------------------------------------ */
/* Raio-X da lousa: pendências + resumo da estratégia (sem IA)          */
/* ------------------------------------------------------------------ */

export type IssueSeverity = 'critical' | 'warn' | 'tip';

export interface FlowIssue {
  id: string;
  nodeId?: string;
  edgeId?: string;
  severity: IssueSeverity;
  title: string;
  detail: string;
}

const TRAFFIC: NodeType[] = ['campaign', 'adset', 'ad'];
const DESTINATION_TYPES: NodeType[] = [
  'lead_form',
  'whatsapp',
  'landing_page',
  'instagram',
  'checkout',
  'webinar',
];
/** Blocos decorativos/analíticos que não precisam participar do fluxo. */
const FREE_TYPES: NodeType[] = [
  'note',
  'text',
  'frame',
  'drawing',
  'shape',
  'kpi',
  'chart',
  'table',
  'checklist',
  'mindmap',
  'audience',
  'stage',
  'sales_funnel',
  'value_ladder',
];

const DEST_LABEL: Record<ConversionDestination, string> = {
  lead_form: 'formulário nativo',
  whatsapp: 'WhatsApp',
  website: 'site / landing page',
  instagram_direct: 'Direct do Instagram',
  instagram_profile: 'perfil do Instagram',
  messenger: 'Messenger',
  call: 'ligação',
};

const DEST_NODE_FOR: Partial<Record<ConversionDestination, NodeType[]>> = {
  lead_form: ['lead_form'],
  whatsapp: ['whatsapp'],
  website: ['landing_page', 'checkout', 'webinar'],
  instagram_profile: ['instagram'],
};

interface Graph {
  byId: Map<string, CanvasNode>;
  out: Map<string, CanvasEdge[]>;
  inc: Map<string, CanvasEdge[]>;
}

function buildGraph(board: ClientBoard): Graph {
  const byId = new Map(board.nodes.map((n) => [n.id, n]));
  const out = new Map<string, CanvasEdge[]>();
  const inc = new Map<string, CanvasEdge[]>();
  for (const e of board.edges) {
    if (!byId.has(e.from) || !byId.has(e.to)) continue;
    out.set(e.from, [...(out.get(e.from) ?? []), e]);
    inc.set(e.to, [...(inc.get(e.to) ?? []), e]);
  }
  return { byId, out, inc };
}

function name(n: CanvasNode) {
  return n.title?.trim() || 'Bloco sem título';
}

/** Destino declarado no próprio bloco ou herdado de campanha/conjunto acima dele. */
function effectiveDestination(n: CanvasNode, g: Graph, seen = new Set<string>()): ConversionDestination | undefined {
  if (n.conversionDestination) return n.conversionDestination;
  if (seen.has(n.id)) return undefined;
  seen.add(n.id);
  for (const e of g.inc.get(n.id) ?? []) {
    const parent = g.byId.get(e.from);
    if (parent && TRAFFIC.includes(parent.type)) {
      const d = effectiveDestination(parent, g, seen);
      if (d) return d;
    }
  }
  return undefined;
}

/** Tipos de bloco alcançáveis a partir de um nó (descendo pelas setas). */
function downstreamTypes(startId: string, g: Graph): Set<NodeType> {
  const found = new Set<NodeType>();
  const stack = [startId];
  const seen = new Set<string>();
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const e of g.out.get(id) ?? []) {
      const t = g.byId.get(e.to);
      if (!t) continue;
      found.add(t.type);
      stack.push(t.id);
    }
  }
  return found;
}

function hasPhone(fields: string[]) {
  return fields.some((f) => /telefone|whats|celular|fone/i.test(f));
}

export function auditBoard(board: ClientBoard): FlowIssue[] {
  const g = buildGraph(board);
  const issues: FlowIssue[] = [];
  const push = (i: Omit<FlowIssue, 'id'>) =>
    issues.push({ ...i, id: `${i.nodeId ?? i.edgeId ?? 'b'}-${issues.length}` });

  const hasAnyEdge = board.edges.length > 0;

  for (const n of board.nodes) {
    const outs = g.out.get(n.id) ?? [];
    const ins = g.inc.get(n.id) ?? [];

    // --- Tráfego: todo "fim de linha" precisa dizer para onde leva
    if (TRAFFIC.includes(n.type)) {
      const trafficChildren = outs.filter((e) => TRAFFIC.includes(g.byId.get(e.to)!.type));
      const isLeaf = trafficChildren.length === 0;
      if (isLeaf) {
        const dest = effectiveDestination(n, g);
        const down = downstreamTypes(n.id, g);
        const reachesDestination = DESTINATION_TYPES.some((t) => down.has(t));
        if (!dest && !reachesDestination) {
          push({
            nodeId: n.id,
            severity: 'critical',
            title: `Para onde "${name(n)}" leva?`,
            detail: 'Defina o destino do clique (formulário, WhatsApp, site…) nas propriedades ou conecte a um bloco de destino.',
          });
        } else if (dest && DEST_NODE_FOR[dest] && !DEST_NODE_FOR[dest]!.some((t) => down.has(t))) {
          push({
            nodeId: n.id,
            severity: 'warn',
            title: `"${name(n)}" leva para ${DEST_LABEL[dest]}, mas ele não está desenhado`,
            detail: `Use o botão "+" no rodapé do card para criar o bloco de ${DEST_LABEL[dest]} já conectado.`,
          });
        }
      }
    }

    // --- Formulário nativo
    if (n.type === 'lead_form') {
      const fields = n.formFields ?? [];
      if (!n.leadDataDestination) {
        push({
          nodeId: n.id,
          severity: 'critical',
          title: 'Os leads do formulário não vão para lugar nenhum',
          detail: 'Escolha para onde vão os dados (planilha, CRM, WhatsApp…). Sem isso, o lead fica parado na Central de Leads do Meta.',
        });
      } else if (n.leadDataDestination === 'manual') {
        push({
          nodeId: n.id,
          severity: 'warn',
          title: 'Leads baixados à mão',
          detail: 'O Meta só guarda os leads por 90 dias e o atraso derruba a taxa de contato. Prefira uma integração automática.',
        });
      } else if (n.leadDataDestination === 'sheet' && !n.destinationUrl?.trim()) {
        // Se já existe um bloco de planilha conectado, a pendência aparece nele (evita duplicar)
        const linkedSheet = outs.map((e) => g.byId.get(e.to)!).find((t) => t.type === 'spreadsheet');
        if (!linkedSheet) {
          push({
            nodeId: n.id,
            severity: 'tip',
            title: 'Falta o link da planilha de leads',
            detail: 'Cole o link no formulário para qualquer pessoa da equipe abrir direto pela lousa.',
          });
        }
      }
      if (fields.length === 0) {
        push({
          nodeId: n.id,
          severity: 'warn',
          title: 'Formulário sem campos',
          detail: 'Marque quais informações o lead preenche (nome, telefone, e-mail…).',
        });
      } else if (!hasPhone(fields)) {
        push({
          nodeId: n.id,
          severity: 'warn',
          title: 'Formulário sem telefone',
          detail: 'Sem telefone o comercial não consegue chamar o lead no WhatsApp.',
        });
      }
      if (outs.length === 0 && n.leadDataDestination && n.leadDataDestination !== 'manual') {
        push({
          nodeId: n.id,
          severity: 'tip',
          title: 'Desenhe para onde o lead vai depois do formulário',
          detail: 'Use "+ Planilha" ou "+ WhatsApp" no card para mostrar o próximo passo.',
        });
      }
    }

    // --- Planilha / CRM
    if (n.type === 'spreadsheet') {
      if (!n.url?.trim()) {
        push({
          nodeId: n.id,
          severity: 'tip',
          title: `Falta o link de "${name(n)}"`,
          detail: 'Adicione o link da planilha ou CRM nas propriedades do bloco.',
        });
      }
      if (outs.length === 0 && ins.length > 0) {
        push({
          nodeId: n.id,
          severity: 'warn',
          title: 'Quem trabalha esses leads?',
          detail: 'Conecte a planilha a um WhatsApp, CRM ou etapa de atendimento para mostrar quem aborda o lead.',
        });
      }
    }

    // --- WhatsApp
    if (n.type === 'whatsapp') {
      if (!n.routingMode?.trim()) {
        push({
          nodeId: n.id,
          severity: 'warn',
          title: 'Quem atende no WhatsApp e em quanto tempo?',
          detail: 'Preencha o fluxo de atendimento (responsável e prazo de resposta).',
        });
      }
      if (!n.entryMessage?.trim() && ins.some((e) => TRAFFIC.includes(g.byId.get(e.from)!.type))) {
        push({
          nodeId: n.id,
          severity: 'tip',
          title: 'Defina a mensagem de entrada do WhatsApp',
          detail: 'Uma mensagem pré-preenchida identifica de qual anúncio o lead veio.',
        });
      }
    }

    // --- Landing page
    if (n.type === 'landing_page' && !n.url?.trim()) {
      push({
        nodeId: n.id,
        severity: 'tip',
        title: `Falta a URL de "${name(n)}"`,
        detail: 'Adicione o endereço da página nas propriedades.',
      });
    }

    // --- Blocos soltos
    if (hasAnyEdge && !FREE_TYPES.includes(n.type) && outs.length === 0 && ins.length === 0) {
      push({
        nodeId: n.id,
        severity: 'tip',
        title: `"${name(n)}" está solto`,
        detail: 'Conecte ao fluxo para mostrar em que momento da jornada ele entra.',
      });
    }
  }

  // --- Passagens manuais
  for (const e of board.edges) {
    if (e.mode !== 'manual') continue;
    const to = g.byId.get(e.to);
    const from = g.byId.get(e.from);
    if (!to || !from) continue;
    const hasOwner = Boolean(to.routingMode?.trim() || to.description?.trim());
    if (!hasOwner) {
      push({
        edgeId: e.id,
        nodeId: to.id,
        severity: 'tip',
        title: `Passagem manual: ${name(from)} → ${name(to)}`,
        detail: 'É onde o lead costuma se perder. Anote no bloco de destino quem faz e em quanto tempo.',
      });
    }
  }

  const order: Record<IssueSeverity, number> = { critical: 0, warn: 1, tip: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

export function auditScore(issues: FlowIssue[]): number {
  const penalty = issues.reduce(
    (acc, i) => acc + (i.severity === 'critical' ? 18 : i.severity === 'warn' ? 8 : 2),
    0
  );
  return Math.max(0, 100 - penalty);
}

/* ------------------------------------------------------------------ */
/* Resumo da estratégia                                                 */
/* ------------------------------------------------------------------ */

export interface JourneyStep {
  nodeId: string;
  title: string;
  kind: string;
  /** Como o lead chega NESTE passo (vindo do anterior). */
  via?: { label?: string; mode?: 'auto' | 'manual' };
}

const KIND_LABEL: Partial<Record<NodeType, string>> = {
  campaign: 'Campanha',
  adset: 'Conjunto',
  ad: 'Anúncio',
  lead_form: 'Formulário nativo',
  whatsapp: 'WhatsApp',
  landing_page: 'Landing page',
  spreadsheet: 'Planilha / CRM',
  instagram: 'Instagram',
  checkout: 'Checkout',
  email: 'E-mail',
  automation: 'Automação',
  webinar: 'Webinar',
  social: 'Conteúdo',
  blog: 'Blog',
  community: 'Comunidade',
  stage: 'Etapa',
};

function joinPt(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}

function plural(n: number, s: string, p: string) {
  return `${n} ${n === 1 ? s : p}`;
}

/** Caminho principal do lead: o mais longo partindo de uma raiz de tráfego (ou qualquer raiz). */
export function buildJourney(board: ClientBoard): JourneyStep[] {
  const g = buildGraph(board);
  const flowNodes = board.nodes.filter((n) => !FREE_TYPES.includes(n.type));
  if (flowNodes.length === 0) return [];
  const roots = flowNodes.filter((n) => (g.inc.get(n.id) ?? []).length === 0);
  const preferred = roots.filter((n) => TRAFFIC.includes(n.type));
  const starts = preferred.length ? preferred : roots.length ? roots : [flowNodes[0]];

  let best: { id: string; edge?: CanvasEdge }[] = [];
  const dfs = (id: string, path: { id: string; edge?: CanvasEdge }[], seen: Set<string>) => {
    if (path.length > best.length) best = path;
    for (const e of g.out.get(id) ?? []) {
      if (seen.has(e.to)) continue;
      const t = g.byId.get(e.to);
      if (!t || FREE_TYPES.includes(t.type)) continue;
      seen.add(e.to);
      dfs(e.to, [...path, { id: e.to, edge: e }], seen);
      seen.delete(e.to);
    }
  };
  for (const s of starts.slice(0, 12)) dfs(s.id, [{ id: s.id }], new Set([s.id]));

  // Colapsa anúncios irmãos: se o passo é um anúncio, mostra "N anúncios"
  return best.map(({ id, edge }) => {
    const n = g.byId.get(id)!;
    let title = name(n);
    if (n.type === 'ad' && edge) {
      const siblings = (g.out.get(edge.from) ?? []).filter((e) => g.byId.get(e.to)?.type === 'ad');
      if (siblings.length > 1) title = `${siblings.length} anúncios`;
    }
    return {
      nodeId: id,
      title,
      kind: KIND_LABEL[n.type] ?? 'Bloco',
      via: edge ? { label: edge.label, mode: edge.mode } : undefined,
    };
  });
}

export function buildStrategySummary(board: ClientBoard): string {
  const g = buildGraph(board);
  const nodes = board.nodes;
  const campaigns = nodes.filter((n) => n.type === 'campaign');
  const ads = nodes.filter((n) => n.type === 'ad');
  const forms = nodes.filter((n) => n.type === 'lead_form');
  const sentences: string[] = [];

  // 1. Onde roda
  if (campaigns.length || ads.length) {
    const platforms = Array.from(
      new Set([...campaigns, ...ads].map((n) => n.platform?.trim()).filter(Boolean) as string[])
    );
    const where = platforms.length ? ` no ${joinPt(platforms)}` : '';
    const parts: string[] = [];
    if (campaigns.length) parts.push(plural(campaigns.length, 'campanha', 'campanhas'));
    if (ads.length) parts.push(plural(ads.length, 'anúncio', 'anúncios'));
    const formats = Array.from(new Set(ads.map((a) => a.adFormat?.split('·')[0].trim()).filter(Boolean) as string[]));
    const fmt = formats.length ? ` (${joinPt(formats.map((f) => f.toLowerCase()))})` : '';
    const budget = campaigns.find((c) => c.budget?.trim())?.budget;
    sentences.push(
      `A estratégia${board.clientName ? ` de ${board.clientName}` : ''} roda${where} com ${joinPt(parts)}${fmt}${
        budget ? `, com verba de ${budget}` : ''
      }.`
    );
  }

  // 2. Para onde leva
  const trafficLeaves = nodes.filter(
    (n) => TRAFFIC.includes(n.type) && !(g.out.get(n.id) ?? []).some((e) => TRAFFIC.includes(g.byId.get(e.to)!.type))
  );
  const dests = Array.from(
    new Set(trafficLeaves.map((n) => effectiveDestination(n, g)).filter(Boolean) as ConversionDestination[])
  );
  if (dests.length) {
    sentences.push(`O clique no anúncio leva para ${joinPt(dests.map((d) => DEST_LABEL[d]))}.`);
  }

  // 3. Formulário
  for (const f of forms.slice(0, 2)) {
    const fields = (f.formFields ?? []).map((x) => x.toLowerCase());
    const qs = f.formQuestions ?? [];
    const kind =
      f.leadFormType === 'intent'
        ? ' de maior intenção'
        : f.leadFormType === 'volume'
          ? ' de mais volume'
          : f.leadFormType === 'conditional'
            ? ' condicional'
            : '';
    let s = `No formulário${kind}, o lead informa ${fields.length ? joinPt(fields) : 'seus dados'}`;
    if (qs.length) s += ` e responde ${plural(qs.length, 'pergunta', 'perguntas')} (${qs.map((q) => `"${q}"`).join(', ')})`;
    s += '.';
    sentences.push(s);

    if (f.leadDataDestination) {
      const map: Record<string, string> = {
        sheet: 'uma planilha',
        crm: 'o CRM',
        whatsapp: 'o WhatsApp do comercial',
        email: 'o e-mail da equipe',
        manual: 'a Central de Leads do Meta e são baixados manualmente',
      };
      const tool = f.integrationTool?.trim() ?? '';
      const toolText = /^integra/i.test(tool) ? tool.charAt(0).toLowerCase() + tool.slice(1) : tool;
      const via = tool && f.leadDataDestination !== 'manual' ? `, via ${toolText}` : '';
      sentences.push(
        f.leadDataDestination === 'manual'
          ? `Os leads ficam na ${map.manual}.`
          : `Os dados caem automaticamente em ${map[f.leadDataDestination]}${via}.`
      );
    }
  }

  // 4. Atendimento
  const wpps = nodes.filter((n) => n.type === 'whatsapp');
  for (const w of wpps.slice(0, 1)) {
    const incoming = g.inc.get(w.id) ?? [];
    const manual = incoming.some((e) => e.mode === 'manual');
    const fromTraffic = incoming.some((e) => TRAFFIC.includes(g.byId.get(e.from)!.type));
    let s = fromTraffic && !forms.length ? 'A conversa acontece no WhatsApp' : 'Depois, o atendimento acontece no WhatsApp';
    if (manual) s += ', com o comercial abordando o lead manualmente';
    if (w.routingMode?.trim()) s += ` (${w.routingMode.trim().replace(/\.$/, '')})`;
    sentences.push(`${s}.`);
  }

  // 5. Fallback genérico
  if (!sentences.length) {
    const journey = buildJourney(board);
    if (journey.length) {
      sentences.push(`O fluxo segue: ${journey.map((s) => s.title).join(' → ')}.`);
    }
  }

  const manualCount = board.edges.filter((e) => e.mode === 'manual').length;
  if (manualCount) {
    sentences.push(
      `${manualCount === 1 ? 'Há 1 passagem que depende' : `Há ${manualCount} passagens que dependem`} de ação manual do time.`
    );
  }

  return sentences.join(' ');
}
