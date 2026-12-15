import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { CanvasNode, ConversionDestination, LeadDataDestination, LeadFormType } from '../types';
import {
  CONVERSION_DESTINATIONS,
  CONVERSION_DESTINATION_ORDER,
  INTEGRATION_PRESETS,
  LEAD_DATA_DESTINATIONS,
  LEAD_DATA_DESTINATION_ORDER,
  LEAD_FIELD_PRESETS,
  LEAD_FORM_TYPES,
  normalizeExternalUrl,
} from './ConversionFlow';

const inputCls =
  'mt-1 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none';
const labelCls = 'block text-xs font-medium text-slate-400';

type Update = (nodeId: string, patch: Partial<CanvasNode>) => void;

/* ------------------------------------------------------------------ */
/* Seletor "Para onde o anúncio leva"                                   */
/* ------------------------------------------------------------------ */

export const DestinationPicker: React.FC<{
  value?: ConversionDestination;
  onChange: (value: ConversionDestination | undefined) => void;
  hint?: string;
}> = ({ value, onChange, hint }) => (
  <div>
    <label className={labelCls}>Para onde o anúncio leva</label>
    {hint && <p className="mt-0.5 text-[11px] text-zinc-500">{hint}</p>}
    <div className="mt-1.5 grid grid-cols-2 gap-1.5">
      {CONVERSION_DESTINATION_ORDER.map((id) => {
        const meta = CONVERSION_DESTINATIONS[id];
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            title={meta.hint}
            onClick={() => onChange(active ? undefined : id)}
            className={`flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11.5px] font-medium transition-colors ${
              active ? '' : 'border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/[0.16] hover:text-zinc-100'
            }`}
            style={
              active
                ? { color: meta.color, borderColor: `${meta.color}66`, background: `${meta.color}17` }
                : undefined
            }
          >
            <meta.Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{meta.label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Lista editável (campos, perguntas)                                   */
/* ------------------------------------------------------------------ */

const EditableList: React.FC<{
  items: string[];
  placeholder: string;
  onChange: (items: string[]) => void;
  numbered?: boolean;
}> = ({ items, placeholder, onChange, numbered }) => {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v) return;
    onChange([...items, v]);
    setDraft('');
  };
  return (
    <div className="mt-1.5 space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1.5">
          {numbered && (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-400/15 font-mono text-[10px] text-indigo-200">
              {i + 1}
            </span>
          )}
          <input
            type="text"
            value={item}
            onChange={(e) => onChange(items.map((it, j) => (j === i ? e.target.value : it)))}
            className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            aria-label="Remover"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className="rounded p-1 text-zinc-500 hover:bg-rose-500/15 hover:text-rose-400"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          className="min-w-0 flex-1 rounded-md border border-dashed border-white/15 bg-transparent px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={add}
          aria-label="Adicionar"
          className="rounded-md border border-white/10 p-1.5 text-zinc-300 hover:bg-white/[0.06] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Painel do Formulário Nativo                                          */
/* ------------------------------------------------------------------ */

const PLATFORMS = ['Meta Ads', 'Google Ads', 'LinkedIn Ads', 'TikTok Ads'];

export const LeadFormInspector: React.FC<{ node: CanvasNode; onUpdateNode: Update }> = ({ node, onUpdateNode }) => {
  const fields = node.formFields ?? [];
  const questions = node.formQuestions ?? [];
  const set = (patch: Partial<CanvasNode>) => onUpdateNode(node.id, patch);
  const linkInvalid = Boolean(node.destinationUrl?.trim()) && !normalizeExternalUrl(node.destinationUrl);
  const toggleField = (f: string) =>
    set({ formFields: fields.includes(f) ? fields.filter((x) => x !== f) : [...fields, f] });
  const customFields = fields.filter((f) => !LEAD_FIELD_PRESETS.includes(f));

  const chip = (active: boolean) =>
    `rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
      active
        ? 'border-indigo-400/50 bg-indigo-400/15 text-indigo-200'
        : 'border-white/[0.08] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100'
    }`;

  return (
    <div className="space-y-4 border-t border-white/[0.06] pt-3">
      {/* Plataforma + tipo */}
      <div>
        <label className={labelCls}>Plataforma</label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {PLATFORMS.map((p) => (
            <button key={p} type="button" onClick={() => set({ platform: p })} className={chip((node.platform ?? 'Meta Ads') === p)}>
              {p}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className={labelCls}>Tipo de formulário</label>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {(Object.keys(LEAD_FORM_TYPES) as LeadFormType[]).map((t) => (
            <button
              key={t}
              type="button"
              title={LEAD_FORM_TYPES[t].hint}
              onClick={() => set({ leadFormType: node.leadFormType === t ? undefined : t })}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                node.leadFormType === t
                  ? 'border-indigo-400/50 bg-indigo-400/15 text-indigo-200'
                  : 'border-white/[0.08] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {LEAD_FORM_TYPES[t].label}
            </button>
          ))}
        </div>
        {node.leadFormType && <p className="mt-1 text-[11px] text-zinc-500">{LEAD_FORM_TYPES[node.leadFormType].hint}</p>}
      </div>

      {/* Campos */}
      <div>
        <label className={labelCls}>Informações que o lead preenche</label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {LEAD_FIELD_PRESETS.map((f) => (
            <button key={f} type="button" onClick={() => toggleField(f)} className={chip(fields.includes(f))}>
              {f}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">Outros campos</p>
        <EditableList
          items={customFields}
          placeholder="Ex: Faturamento mensal"
          onChange={(next) => set({ formFields: [...fields.filter((f) => LEAD_FIELD_PRESETS.includes(f)), ...next] })}
        />
      </div>

      <div>
        <label className={labelCls}>Perguntas de qualificação</label>
        <EditableList
          items={questions}
          numbered
          placeholder="Ex: Qual o melhor horário para contato?"
          onChange={(next) => set({ formQuestions: next })}
        />
      </div>

      <div>
        <label className={labelCls}>Tela de agradecimento (botão final)</label>
        <input
          type="text"
          value={node.ctaText ?? ''}
          onChange={(e) => set({ ctaText: e.target.value })}
          placeholder="Ex: Chamar no WhatsApp"
          className={inputCls}
        />
      </div>

      {/* Destino dos dados */}
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
        <label className={labelCls}>Para onde vão os dados do lead</label>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {LEAD_DATA_DESTINATION_ORDER.map((id) => {
            const meta = LEAD_DATA_DESTINATIONS[id];
            const active = node.leadDataDestination === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => set({ leadDataDestination: active ? undefined : (id as LeadDataDestination) })}
                className={`flex min-w-0 items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11.5px] font-medium ${
                  active ? '' : 'border-white/[0.08] text-zinc-400 hover:text-zinc-100'
                }`}
                style={active ? { color: meta.color, borderColor: `${meta.color}66`, background: `${meta.color}17` } : undefined}
              >
                <meta.Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{meta.short}</span>
              </button>
            );
          })}
        </div>

        {node.leadDataDestination && node.leadDataDestination !== 'manual' && (
          <>
            <label className={`${labelCls} mt-3`}>Integração usada</label>
            <input
              type="text"
              list="trama-integrations"
              value={node.integrationTool ?? ''}
              onChange={(e) => set({ integrationTool: e.target.value })}
              placeholder="Ex: Zapier"
              className={inputCls}
            />
            <datalist id="trama-integrations">
              {INTEGRATION_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>

            <label className={`${labelCls} mt-3`}>
              {node.leadDataDestination === 'sheet' ? 'Link da planilha' : 'Link (opcional)'}
            </label>
            <input
              type="url"
              value={node.destinationUrl ?? ''}
              onChange={(e) => set({ destinationUrl: e.target.value })}
              placeholder="https://docs.google.com/spreadsheets/..."
              className={inputCls}
            />
            {linkInvalid && <p className="mt-1 text-[11px] text-rose-300">Esse link não parece válido.</p>}
            <p className="mt-1 text-[11px] text-zinc-500">
              O link fica clicável no card. Não vai para fora da lousa: só quem tem acesso à lousa vê.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
