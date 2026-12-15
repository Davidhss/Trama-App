import type { CanvasNode, CanvasEdge, ClientBoard } from '../types';

export type Operation = 'append' | 'update' | 'replace';
export const fields = {
  title: 'Título',
  subtitle: 'Subtítulo',
  description: 'Descrição',
  owner: 'Responsável',
  channel: 'Canal',
  budget: 'Orçamento',
  platform: 'Plataforma',
  objective: 'Objetivo',
  targeting: 'Público',
  placement: 'Posicionamento',
  adFormat: 'Formato',
  hookText: 'Gancho',
  url: 'Link',
  entryMessage: 'Mensagem inicial',
  routingMode: 'Encaminhamento',
  integrationTool: 'Integração',
  keywordFocus: 'Palavra-chave',
  emailSubject: 'Assunto',
  triggerCondition: 'Gatilho',
  offerPrice: 'Preço',
  upsellText: 'Oferta adicional',
  eventFormat: 'Formato do evento',
  ctaText: 'Chamada',
  metricPrimaryLabel: 'Indicador 1',
  metricPrimaryValue: 'Valor 1',
  metricSecondaryLabel: 'Indicador 2',
  metricSecondaryValue: 'Valor 2',
};
type Field = keyof typeof fields;
export type Change = { id: string; field: Field; value: string };
export interface Plan {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  changes: Change[];
  summary: string;
}

export function contextFor(board: ClientBoard, selected: string[], operation: Operation) {
  const nodes =
    operation === 'replace'
      ? []
      : board.nodes.filter((n) => n.type !== 'drawing' && (!selected.length || selected.includes(n.id)));
  const ids = new Set(nodes.map((n) => n.id));
  return {
    clientName: board.clientName,
    segment: board.segment,
    objective: board.objective,
    monthlyBudget: board.monthlyBudget,
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      status: n.status,
      ...Object.fromEntries(
        Object.keys(fields)
          .filter((k) => n[k as Field])
          .map((k) => [k, n[k as Field]]),
      ),
    })),
    edges: board.edges
      .filter((e) => ids.has(e.from) && ids.has(e.to))
      .map(({ from, to, label }) => ({ from, to, label })),
  };
}

export function validatePlan(
  board: ClientBoard,
  scope: string[],
  operation: Operation,
  result: Plan,
  limit: number,
): Plan {
  const keep = operation !== 'replace';
  const existing = new Map(board.nodes.map((n) => [n.id, n]));
  const allowed = new Set(contextFor(board, scope, operation).nodes.map((n) => n.id));
  const all = new Set(allowed);
  const invalid = () => {
    throw new Error('Proposta incompatível com esta lousa. Ajuste o pedido e gere novamente.');
  };
  if (!Array.isArray(result.nodes) || !Array.isArray(result.edges) || !Array.isArray(result.changes))
    invalid();
  if (result.nodes.length + (keep ? existing.size : 0) > Math.min(120, limit))
    throw new Error('A proposta ultrapassa o limite de blocos da lousa. Peça menos etapas.');
  for (const n of result.nodes) {
    if (
      !n.id ||
      existing.has(n.id) ||
      all.has(n.id) ||
      !n.title ||
      (n.url && !/^https?:\/\//i.test(n.url))
    )
      invalid();
    all.add(n.id);
  }
  const seen = new Set<string>();
  const changes = result.changes.filter((c) => {
    const key = c.id + '|' + c.field;
    if (
      operation !== 'update' ||
      !allowed.has(c.id) ||
      !Object.hasOwn(fields, c.field) ||
      seen.has(key) ||
      typeof c.value !== 'string' ||
      !c.value.trim() ||
      c.value.length > 1200 ||
      (c.field === 'title' && c.value.length > 200) ||
      (c.field === 'url' && !/^https?:\/\//i.test(c.value))
    )
      invalid();
    seen.add(key);
    return existing.get(c.id)?.[c.field] !== c.value;
  });
  const links = new Set((keep ? board.edges : []).map((e) => e.from + '|' + e.to));
  const edges = result.edges.filter((e) => {
    if (!all.has(e.from) || !all.has(e.to) || e.from === e.to) invalid();
    const key = e.from + '|' + e.to;
    if (links.has(key)) return false;
    links.add(key);
    return true;
  });
  if (edges.length + (keep ? board.edges.length : 0) > 240)
    throw new Error('A proposta ultrapassa 240 conexões.');
  if (!result.nodes.length && !edges.length && !changes.length)
    throw new Error('Nenhuma alteração encontrada. Indique o bloco e o que deseja mudar.');
  const merged = mergePlan(board, { ...result, changes, edges }, keep);
  if (new TextEncoder().encode(JSON.stringify(merged)).length > 980000)
    throw new Error(
      'Lousa muito grande para salvar. Reduza os anexos dos blocos ou o tamanho da proposta.',
    );
  return { ...result, changes, edges };
}

export function mergePlan(board: ClientBoard, plan: Plan, keep = true) {
  const nodes = keep
    ? board.nodes.map((n) => {
        const updates = plan.changes.filter((c) => c.id === n.id);
        return updates.length
          ? { ...n, ...Object.fromEntries(updates.map((c) => [c.field, c.value])) }
          : n;
      })
    : [];
  return { nodes: [...nodes, ...plan.nodes], edges: [...(keep ? board.edges : []), ...plan.edges] };
}
