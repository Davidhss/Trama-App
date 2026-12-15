import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Paperclip, Sparkles, X } from 'lucide-react';
import type { ClientBoard } from '../types';
import type { GenerateFlowMode } from './BoardTextFlowModal';
import { acceptFiles, maxText, readFlowFile } from '../lib/flowFile';
import { contextFor, fields, validatePlan, type Operation, type Plan } from '../lib/flowEdit';

export interface ComposerProps {
  board: ClientBoard;
  selectedNodeIds: string[];
  maxNodes: number;
  onApplyGeneratedFlow: (plan: Plan, replace: boolean) => void;
  onClose: () => void;
}

const input =
  'w-full rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-300/60 outline-none';
const primary =
  'flex items-center justify-center gap-2 rounded-lg bg-[#ffd43b] px-4 py-2.5 text-xs font-semibold text-black disabled:opacity-40';
const choices = [
  ['append', 'Acrescentar', 'Criar etapas e conectar ao fluxo atual sem alterar os blocos.'],
  ['update', 'Atualizar', 'Editar campos dos blocos existentes e acrescentar etapas se necessário.'],
  ['replace', 'Substituir', 'Trocar todo o conteúdo da lousa após confirmação.'],
] as const;

export function FlowComposer({
  board,
  selectedNodeIds,
  maxNodes,
  onApplyGeneratedFlow,
  onClose,
}: ComposerProps) {
  const [operation, op] = useState<Operation>('append');
  const [mode, setMode] = useState<GenerateFlowMode>('auto');
  const [selection, select] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [reference, setReference] = useState('');
  const [pdf, setPdf] = useState('');
  const [name, setName] = useState('');
  const [error, fail] = useState('');
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState<{ plan: Plan; signature: string }>();
  const [confirm, setConfirm] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const replace = operation === 'replace';
  const ids = selection && !replace ? selectedNodeIds : [];
  const missingScope = selection && !replace && !selectedNodeIds.length;
  const scope = contextFor(board, ids, operation);
  const signature = JSON.stringify([board.id, board.nodes, board.edges, scope]);
  const stale = preview && preview.signature !== signature;
  const plan = preview?.plan;
  const titles = new Map([...board.nodes, ...(plan?.nodes ?? [])].map((n) => [n.id, n.title]));
  const clearFile = () => {
    setPdf('');
    setName('');
    setReference('');
    fail('');
  };
  async function attach(file: File) {
    setBusy('Lendo arquivo…');
    fail('');
    try {
      const data = await readFlowFile(file);
      setReference(data.text);
      setPdf(data.pdf);
      setName(file.name);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy('');
    }
  }
  async function generate() {
    if (busy) return;
    fail('');
    setBusy('Preparando prévia…');
    setConfirm(false);
    const controller = new AbortController();
    request.current = controller;
    try {
      const res = await fetch('/api/board/generate-flow', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation, mode, context: scope, prompt: prompt.trim(), reference, pdf }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw Error(data.error || 'O servidor não conseguiu gerar a prévia. Tente um arquivo menor.');
      if (!Array.isArray(data.changes))
        throw Error('Reinicie o servidor do Trama para usar a nova versão do editor.');
      const clean = validatePlan(board, ids, operation, data, maxNodes);
      setPreview({ plan: clean, signature });
    } catch (e) {
      if (!controller.signal.aborted) fail((e as Error).message);
    } finally {
      setBusy('');
    }
  }
  const selected = selectedNodeIds.length > 0;
  const disabled = missingScope || !!busy || prompt.trim().length < 8 || reference.length > maxText;
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden text-zinc-100">
      <div className="flex items-center justify-between gap-2 border-b border-white/5 px-5 py-3 text-xs">
        <strong className="truncate">{board.clientName}</strong>
        <span className="shrink-0 text-zinc-400">
          {board.nodes.length} de {maxNodes} blocos
        </span>
      </div>
      {plan ? (
        <div key="review" className="space-y-3 overflow-y-auto p-5 text-xs">
          <h3 className="text-base font-semibold">Revisar proposta</h3>
          <p className="text-zinc-300">{plan.summary}</p>
          <p className="text-amber-200">
            {plan.nodes.length} {plan.nodes.length === 1 ? 'novo bloco' : 'novos blocos'} ·{' '}
            {plan.changes.length} {plan.changes.length === 1 ? 'campo alterado' : 'campos alterados'} ·{' '}
            {plan.edges.length} {plan.edges.length === 1 ? 'nova conexão' : 'novas conexões'}
          </p>
          {plan.changes.map((c) => (
            <div key={c.id + c.field} className="break-words rounded-xl border border-white/10 p-3">
              <strong>
                {titles.get(c.id)} · {fields[c.field]}
              </strong>
              <p className="mt-2 whitespace-pre-wrap text-rose-300">
                Antes · {board.nodes.find((n) => n.id === c.id)?.[c.field] || 'Em branco'}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-emerald-300">Depois · {c.value}</p>
            </div>
          ))}
          {plan.nodes.map((n) => (
            <div key={n.id} className="break-words rounded-xl bg-white/5 p-3">
              <strong className="text-emerald-300">+ {n.title}</strong>
              {Object.entries(n)
                .filter(
                  ([k]) =>
                    ![
                      'id',
                      'type',
                      'x',
                      'y',
                      'width',
                      'height',
                      'title',
                      'accentColor',
                      'parentNodeId',
                    ].includes(k),
                )
                .map(([k, v]) => (
                  <p key={k} className="mt-1 whitespace-pre-wrap text-zinc-300">
                    {fields[k as keyof typeof fields] || k} ·{' '}
                    {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                  </p>
                ))}
            </div>
          ))}
          {plan.edges.map((e) => (
            <p className="break-words text-zinc-300" key={e.id}>
              {titles.get(e.from)} → {titles.get(e.to)} {e.label && '· ' + e.label}
            </p>
          ))}
          {replace && (
            <label className="flex gap-2 rounded-lg bg-rose-950/40 p-3 text-rose-200">
              <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
              Confirmo a substituição de {board.nodes.length} blocos e {board.edges.length} conexões
              desta lousa.
            </label>
          )}
        </div>
      ) : (
        <div key="form" className="min-h-0 overflow-y-auto px-5 py-4 text-xs">
          <fieldset disabled={!!busy} className="min-w-0 space-y-3">
            <div className="flex gap-1 rounded-xl bg-black/30 p-1">
              {choices
                .filter(([v]) => v === 'append' || board.nodes.length > 0)
                .map(([v, t]) => (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={operation === v}
                    onClick={() => {
                      op(v);
                      fail('');
                    }}
                    className={
                      'flex-1 rounded-lg px-1 py-2 font-medium ' +
                      (operation === v ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-white')
                    }
                  >
                    {board.nodes.length ? t : 'Criar fluxo'}
                  </button>
                ))}
            </div>
            <p className={replace ? 'text-rose-300' : 'text-zinc-400'}>
              {choices.find((c) => c[0] === operation)?.[2]}
            </p>
            {(selected || selection) && !replace && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={selection} onChange={(e) => select(e.target.checked)} />
                Usar apenas a seleção ({selectedNodeIds.length} blocos)
              </label>
            )}
            <label className="block space-y-2">
              <span className="font-medium">O que a IA deve fazer?</span>
              <textarea
                className={input}
                rows={3}
                maxLength={20000}
                minLength={8}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  operation === 'update'
                    ? 'Atualize os responsáveis conforme a reunião e ligue o pós-venda à etapa de renovação.'
                    : 'Crie uma sequência de acompanhamento após a proposta, com prazos e responsáveis.'
                }
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Material de referência · opcional</span>
              {name ? (
                <button
                  onClick={clearFile}
                  type="button"
                  className="flex max-w-full items-center gap-1 text-amber-200"
                  title="Remover arquivo"
                >
                  <span className="truncate">{name}</span>
                  <X size={14} />
                </button>
              ) : (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 py-2 hover:bg-white/10 focus-within:ring-1">
                  <Paperclip size={14} />
                  Anexar arquivo
                  <input
                    type="file"
                    className="sr-only"
                    accept={acceptFiles}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) void attach(f);
                    }}
                    disabled={!!busy || !!reference}
                  />
                </label>
              )}
            </div>
            {!pdf && (
              <textarea
                aria-label="Transcrição ou referência"
                className={input}
                rows={4}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Cole a transcrição aqui ou anexe um arquivo para revisar o texto extraído."
              />
            )}
            <p className="text-zinc-400">
              {name && !pdf ? 'Revise o texto extraído antes de enviar. ' : ''}
              {reference ? reference.length.toLocaleString('pt-BR') + ' / 180.000 caracteres. ' : ''}
              {!name && reference
                ? 'Limpe a referência para anexar outro material.'
                : 'DOCX, PDF, TXT, MD, CSV, JSON, SRT ou VTT · até 2 MB.'}
            </p>
            <label className="flex items-center justify-between gap-2">
              Formato dos novos blocos
              <select
                className="rounded-lg border border-white/10 bg-zinc-900 p-2"
                value={mode}
                onChange={(e) => setMode(e.target.value as GenerateFlowMode)}
              >
                <option value="auto">Automático</option>
                <option value="funnel">Funil de tráfego</option>
                <option value="flowchart">Fluxograma</option>
                <option value="mindmap">Mapa mental</option>
              </select>
            </label>
            <p className="leading-relaxed text-zinc-400">
              Ao gerar, o Gemini recebe o pedido, {pdf ? 'o PDF completo' : 'o texto de referência'} e{' '}
              {replace
                ? 'os dados gerais do cliente'
                : selection
                  ? 'o contexto da seleção'
                  : 'o contexto desta lousa'}
              . Retire dados sensíveis. O anexo não fica salvo na lousa.
            </p>
          </fieldset>
        </div>
      )}
      {(error || stale || reference.length > maxText) && (
        <p role="alert" className="max-h-20 overflow-auto px-5 py-2 text-xs text-rose-300">
          {stale
            ? 'A lousa mudou. Volte e gere uma nova prévia.'
            : error || 'Reduza a referência para até 180 mil caracteres.'}
        </p>
      )}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#141414] px-5 py-3 text-xs">
        <button
          type="button"
          className="text-zinc-300"
          onClick={() => (plan ? setPreview(undefined) : onClose())}
        >
          {plan ? 'Voltar e ajustar' : 'Cancelar'}
        </button>
        {plan ? (
          <button
            className={primary}
            disabled={stale || (replace && !confirm)}
            onClick={() => {
              onApplyGeneratedFlow(plan, replace);
              onClose();
            }}
          >
            Aplicar na lousa
          </button>
        ) : (
          <button
            className={primary}
            title={prompt.trim().length < 8 ? 'Escreva pelo menos 8 caracteres no pedido' : undefined}
            disabled={disabled}
            onClick={() => void generate()}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
            {busy || 'Gerar prévia'}
          </button>
        )}
      </div>
    </div>
  );
}
