import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Phone,
  Send,
  TextCursorInput,
  User,
  Wallet,
} from 'lucide-react';
import {
  CanvasNode,
  ConversionDestination,
  LeadDataDestination,
  LeadFormType,
  NodeType,
} from '../types';
import { AdPlatformIcon } from './AdPlatformIcon';

type IconType = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

/* ------------------------------------------------------------------ */
/* Catálogos                                                            */
/* ------------------------------------------------------------------ */

export const CONVERSION_DESTINATIONS: Record<
  ConversionDestination,
  { label: string; hint: string; color: string; Icon: IconType }
> = {
  lead_form: {
    label: 'Formulário nativo',
    hint: 'Lead preenche o formulário sem sair do Facebook/Instagram',
    color: '#818cf8',
    Icon: ClipboardList,
  },
  whatsapp: {
    label: 'WhatsApp direto',
    hint: 'Clique abre a conversa no WhatsApp',
    color: '#34d399',
    Icon: MessageCircle,
  },
  website: {
    label: 'Site / Landing Page',
    hint: 'Clique leva para uma página fora da plataforma',
    color: '#22d3ee',
    Icon: Globe,
  },
  instagram_direct: {
    label: 'Direct do Instagram',
    hint: 'Clique abre conversa no Direct',
    color: '#f472b6',
    Icon: Send,
  },
  instagram_profile: {
    label: 'Perfil do Instagram',
    hint: 'Clique leva para o perfil (visitas)',
    color: '#f472b6',
    Icon: Instagram,
  },
  messenger: {
    label: 'Messenger',
    hint: 'Clique abre conversa no Messenger',
    color: '#60a5fa',
    Icon: MessagesSquare,
  },
  call: {
    label: 'Ligação',
    hint: 'Clique liga direto para a empresa',
    color: '#fbbf24',
    Icon: Phone,
  },
};

export const CONVERSION_DESTINATION_ORDER: ConversionDestination[] = [
  'lead_form',
  'whatsapp',
  'website',
  'instagram_direct',
  'instagram_profile',
  'messenger',
  'call',
];

export const LEAD_DATA_DESTINATIONS: Record<
  LeadDataDestination,
  { label: string; short: string; color: string; Icon: IconType; warn?: string }
> = {
  sheet: { label: 'Planilha (Google Sheets)', short: 'Planilha', color: '#34d399', Icon: FileSpreadsheet },
  crm: { label: 'CRM', short: 'CRM', color: '#a78bfa', Icon: Database },
  whatsapp: { label: 'WhatsApp do comercial', short: 'WhatsApp', color: '#34d399', Icon: MessageCircle },
  email: { label: 'E-mail / notificação', short: 'E-mail', color: '#fb923c', Icon: Mail },
  manual: {
    label: 'Download manual na Meta',
    short: 'Download manual',
    color: '#a3a3a3',
    Icon: Download,
    warn: 'Sem integração: o lead pode esfriar até alguém baixar a lista.',
  },
};

export const LEAD_DATA_DESTINATION_ORDER: LeadDataDestination[] = ['sheet', 'crm', 'whatsapp', 'email', 'manual'];

export const LEAD_FORM_TYPES: Record<LeadFormType, { label: string; hint: string }> = {
  volume: { label: 'Mais volume', hint: 'Envio rápido, mais leads e menos filtro' },
  intent: { label: 'Maior intenção', hint: 'Tela de revisão antes de enviar, leads mais qualificados' },
  conditional: { label: 'Condicional', hint: 'Respostas mudam as próximas perguntas' },
};

export const LEAD_FIELD_PRESETS = [
  'Nome completo',
  'Telefone',
  'E-mail',
  'Cidade',
  'Estado',
  'CEP',
  'Empresa',
  'Cargo',
  'Data de nascimento',
];

export const INTEGRATION_PRESETS = [
  'Integração nativa (Meta → Sheets)',
  'Zapier',
  'Make',
  'n8n',
  'LeadsBridge',
  'RD Station',
  'Kommo',
  'Pipedrive',
  'HubSpot',
];

function fieldIcon(field: string): IconType {
  const f = field.toLowerCase();
  if (/(nome|name)/.test(f)) return User;
  if (/(telefone|whats|celular|phone)/.test(f)) return Phone;
  if (/(e-?mail)/.test(f)) return Mail;
  if (/(cidade|estado|cep|endere|bairro)/.test(f)) return MapPin;
  if (/(empresa|company|cnpj)/.test(f)) return Building2;
  if (/(cargo|profiss|função)/.test(f)) return Briefcase;
  if (/(data|nascimento|idade)/.test(f)) return Calendar;
  if (/(renda|faturamento|investimento|orçamento|verba)/.test(f)) return Wallet;
  return TextCursorInput;
}

/** Aceita "docs.google.com/..." sem protocolo e só abre links http(s). */
export function normalizeExternalUrl(raw?: string): string | null {
  const v = raw?.trim();
  if (!v) return null;
  const withProto = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withProto);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function describeUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.includes('docs.google.com') && u.pathname.includes('/spreadsheets')) return 'Google Sheets';
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/* ------------------------------------------------------------------ */
/* Faixa "Leva para" (campanha, conjunto, anúncio)                      */
/* ------------------------------------------------------------------ */

export const DestinationBand: React.FC<{
  destination?: ConversionDestination;
  /** 'flush' = faixa de borda a borda (card de campanha); 'inset' = caixa dentro do corpo do card */
  variant?: 'flush' | 'inset';
}> = ({ destination, variant = 'inset' }) => {
  if (!destination) return null;
  const meta = CONVERSION_DESTINATIONS[destination];
  if (!meta) return null;
  const { Icon, color, label } = meta;

  const content = (
    <>
      <span className="font-mono text-[9.5px] font-medium tracking-[0.16em] text-zinc-500 uppercase">Leva para</span>
      <ArrowRight className="h-3 w-3 shrink-0" style={{ color }} />
      <span
        className="inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-[3px] text-[11.5px] font-semibold"
        style={{ color, background: `${color}1a`, boxShadow: `inset 0 0 0 1px ${color}40` }}
        title={meta.hint}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
    </>
  );

  if (variant === 'flush') {
    return (
      <div
        className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-2.5"
        style={{ background: `linear-gradient(90deg, ${color}1c 0%, ${color}05 70%, transparent 100%)` }}
      >
        {content}
      </div>
    );
  }
  return (
    <div
      className="mt-3 flex items-center gap-2 rounded-lg border border-white/[0.07] px-2.5 py-2"
      style={{ background: `linear-gradient(90deg, ${color}17 0%, ${color}03 80%)` }}
    >
      {content}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Card do Formulário Nativo                                            */
/* ------------------------------------------------------------------ */

interface LeadFormCardProps {
  node: CanvasNode;
  selected: boolean;
  onQuickSpawnNext: (parentNode: CanvasNode, nextType: NodeType) => void;
}

const FORM_COLOR = '#818cf8';

export const LeadFormCard: React.FC<LeadFormCardProps> = ({ node, onQuickSpawnNext }) => {
  const fields = (node.formFields ?? []).filter((f) => f.trim());
  const questions = (node.formQuestions ?? []).filter((q) => q.trim());
  const visibleFields = fields.slice(0, 6);
  const hiddenFields = fields.length - visibleFields.length;
  const formType = node.leadFormType ? LEAD_FORM_TYPES[node.leadFormType] : null;
  const dataDest = node.leadDataDestination ? LEAD_DATA_DESTINATIONS[node.leadDataDestination] : null;
  const link = normalizeExternalUrl(node.destinationUrl);
  const platform = node.platform?.trim() || 'Meta Ads';
  const hasMetrics = Boolean(node.metricPrimaryValue?.trim() || node.metricSecondaryValue?.trim());

  return (
    <div
      className="relative overflow-hidden rounded-xl bg-[#141414]"
      style={{
        backgroundImage: `radial-gradient(120% 70% at 0% 0%, ${FORM_COLOR}26 0%, ${FORM_COLOR}00 65%)`,
      }}
    >
      <div
        className="h-[2.5px] w-full"
        style={{ background: `linear-gradient(90deg, ${FORM_COLOR} 0%, #a5b4fc 55%, ${FORM_COLOR}1f 100%)` }}
      />

      {/* Cabeçalho */}
      <div className="px-4 pt-3.5 pb-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            style={{ borderColor: `${FORM_COLOR}40`, background: `${FORM_COLOR}1f` }}
          >
            <ClipboardList className="h-[18px] w-[18px]" style={{ color: '#c7d2fe' }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-indigo-300">
                <AdPlatformIcon platform={platform} fallbackClassName="text-indigo-300" sizeClassName="h-3 w-3" />
                <span className="truncate">Formulário nativo · {platform}</span>
              </span>
              {formType && (
                <span
                  className="shrink-0 rounded-full px-2 py-[1px] text-[10px] font-semibold text-indigo-200"
                  style={{ background: `${FORM_COLOR}26` }}
                  title={formType.hint}
                >
                  {formType.label}
                </span>
              )}
            </div>
            <h4 className="mt-0.5 font-display text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-white">
              {node.title}
            </h4>
          </div>
        </div>
      </div>

      {/* Mockup do formulário */}
      <div className="px-4 pb-3">
        <div className="rounded-xl border border-white/[0.08] bg-[#0c0c0c] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[9.5px] tracking-[0.16em] text-zinc-500 uppercase">O lead preenche</span>
            <span className="font-mono text-[9.5px] text-zinc-600 tabular-nums">
              {fields.length + questions.length} {fields.length + questions.length === 1 ? 'campo' : 'campos'}
            </span>
          </div>

          {visibleFields.length > 0 ? (
            <div className="grid grid-cols-2 gap-1.5">
              {visibleFields.map((f, i) => {
                const Icon = fieldIcon(f);
                return (
                  <div
                    key={`${f}-${i}`}
                    className="flex min-w-0 items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1.5"
                  >
                    <Icon className="h-3 w-3 shrink-0 text-indigo-300/80" />
                    <span className="truncate text-[11px] text-zinc-300">{f}</span>
                  </div>
                );
              })}
              {hiddenFields > 0 && (
                <div className="flex items-center justify-center rounded-md border border-dashed border-white/[0.1] px-2 py-1.5 text-[11px] text-zinc-500">
                  +{hiddenFields} campos
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-white/[0.1] px-2.5 py-2 text-[11px] text-zinc-500">
              Duplo clique para escolher os campos (nome, telefone…)
            </div>
          )}

          {questions.length > 0 && (
            <div className="mt-2.5 space-y-1">
              <div className="text-[10px] font-medium text-zinc-500">Perguntas de qualificação</div>
              {questions.slice(0, 3).map((q, i) => (
                <div key={`${q}-${i}`} className="flex items-start gap-2 text-[11px] leading-snug text-zinc-300">
                  <span className="mt-[1px] flex h-4 w-4 shrink-0 items-center justify-center rounded bg-indigo-400/15 font-mono text-[9px] font-semibold text-indigo-200">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{q}</span>
                </div>
              ))}
              {questions.length > 3 && (
                <div className="pl-6 text-[10.5px] text-zinc-500">+{questions.length - 3} perguntas</div>
              )}
            </div>
          )}

          <div
            className="mt-2.5 flex h-7 items-center justify-center rounded-md text-[11px] font-semibold text-white"
            style={{ background: `linear-gradient(180deg, #6366f1, #4f46e5)` }}
          >
            Enviar
          </div>
          {node.ctaText?.trim() && (
            <div className="mt-1.5 text-center text-[10.5px] text-zinc-500">
              Tela final: <span className="text-zinc-300">{node.ctaText}</span>
            </div>
          )}
        </div>
      </div>

      {/* Para onde vão os dados */}
      <div className="border-t border-white/[0.07] px-4 py-3">
        <div className="mb-1.5 font-mono text-[9.5px] tracking-[0.16em] text-zinc-500 uppercase">Os leads caem em</div>
        {dataDest ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-[3px] text-[11.5px] font-semibold"
                style={{
                  color: dataDest.color,
                  background: `${dataDest.color}1a`,
                  boxShadow: `inset 0 0 0 1px ${dataDest.color}40`,
                }}
              >
                <dataDest.Icon className="h-3.5 w-3.5" />
                {dataDest.label}
              </span>
              {node.integrationTool?.trim() && (
                <span className="text-[11px] text-zinc-400">
                  via <span className="font-medium text-zinc-200">{node.integrationTool}</span>
                </span>
              )}
            </div>
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={stop}
                onClick={stop}
                title={link}
                className="flex min-w-0 items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-1.5 text-[11px] text-zinc-300 transition-colors hover:border-white/[0.16] hover:text-white"
              >
                <ExternalLink className="h-3 w-3 shrink-0 text-zinc-500" />
                <span className="truncate">{describeUrl(link)}</span>
                <span className="ml-auto shrink-0 text-[10px] text-zinc-500">abrir</span>
              </a>
            )}
            {dataDest.warn && (
              <div className="flex items-start gap-1.5 text-[10.5px] leading-snug text-amber-300/90">
                <AlertTriangle className="mt-[1px] h-3 w-3 shrink-0" />
                {dataDest.warn}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-start gap-1.5 rounded-md border border-dashed border-amber-400/30 bg-amber-400/[0.06] px-2.5 py-2 text-[11px] leading-snug text-amber-200">
            <AlertTriangle className="mt-[1px] h-3.5 w-3.5 shrink-0" />
            Defina para onde os leads vão (planilha, CRM…) para não perder contato.
          </div>
        )}
      </div>

      {hasMetrics && (
        <div className="grid grid-cols-2 divide-x divide-white/[0.07] border-t border-white/[0.07] bg-black/20">
          {[
            [node.metricPrimaryLabel, node.metricPrimaryValue],
            [node.metricSecondaryLabel, node.metricSecondaryValue],
          ].map(([l, v], i) => (
            <div key={i} className="min-w-0 px-4 py-2.5">
              <div className="truncate text-[10.5px] text-zinc-500">{l || 'Métrica'}</div>
              <div className="mt-0.5 truncate font-mono text-[13px] font-semibold text-white tabular-nums">{v || '—'}</div>
            </div>
          ))}
        </div>
      )}

      {/* Ações */}
      <div className="flex items-center justify-end gap-3 border-t border-white/[0.07] bg-white/[0.015] px-4 py-2">
        <button
          type="button"
          onPointerDown={stop}
          onClick={(e) => {
            e.stopPropagation();
            onQuickSpawnNext(node, 'whatsapp');
          }}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
        >
          + WhatsApp <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onPointerDown={stop}
          onClick={(e) => {
            e.stopPropagation();
            onQuickSpawnNext(node, 'spreadsheet');
          }}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-300 hover:text-teal-200"
        >
          + Planilha <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
