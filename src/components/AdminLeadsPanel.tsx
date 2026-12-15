import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, Clock, Download, Flame, Loader2, MessageCircle, RefreshCw, Search } from 'lucide-react';
import {
  CLIENTS_LABEL,
  LeadProfile,
  ROLE_LABEL,
  SPEND_LABEL,
  fetchLeadProfile,
  listLeadProfiles,
} from '../lib/leadProfile';
import { PLAN_DEFINITIONS, UserSubscription } from '../config/plans';

const TIER_STYLE: Record<LeadProfile['tier'], string> = {
  quente: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
  morno: 'border-amber-400/30 bg-amber-500/10 text-amber-200',
  frio: 'border-sky-400/25 bg-sky-500/10 text-sky-200',
};

const CHOICE_LABEL: Record<string, string> = { '': '—', free: 'Grátis', pro: 'Pro', plus: 'Plus' };

type Filter = 'all' | 'answered' | 'pending' | LeadProfile['tier'];

interface UserRow {
  userId: string;
  name: string;
  email: string;
  sub: UserSubscription | null;
  lead: LeadProfile | null;
  joinedMs?: number;
}

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const fmtDate = (ms?: number) => (ms ? new Date(ms).toLocaleDateString('pt-BR') : '—');

const Answer: React.FC<{ label: string; value?: React.ReactNode }> = ({ label, value }) => (
  <div>
    <div className="text-[10.5px] text-zinc-500">{label}</div>
    <div className="mt-0.5 text-[12.5px] text-zinc-100">{value || '—'}</div>
  </div>
);

export const AdminLeadsPanel: React.FC<{
  demo: boolean;
  currentUserId: string;
  subscriptions: UserSubscription[];
}> = ({ demo, currentUserId, subscriptions }) => {
  const [leads, setLeads] = useState<LeadProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (demo) {
        const own = await fetchLeadProfile(currentUserId, true);
        setLeads(own ? [own] : []);
      } else {
        setLeads(await listLeadProfiles());
      }
    } catch (err) {
      console.error(err);
      setError('Não foi possível carregar as respostas. Confira se as regras do Firestore (leadProfiles) foram publicadas.');
    } finally {
      setLoading(false);
    }
  }, [demo, currentUserId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Junta todos os usuários (assinaturas) com as respostas do onboarding
  const rows = useMemo<UserRow[]>(() => {
    const byId = new Map<string, UserRow>();
    for (const s of subscriptions) {
      byId.set(s.userId, {
        userId: s.userId,
        name: s.displayName,
        email: s.email,
        sub: s,
        lead: null,
        joinedMs: s.createdAtMs,
      });
    }
    for (const l of leads) {
      const row = byId.get(l.userId);
      if (row) {
        row.lead = l;
        row.name = l.displayName || row.name;
      } else {
        byId.set(l.userId, { userId: l.userId, name: l.displayName, email: l.email, sub: null, lead: l, joinedMs: l.createdAtMs });
      }
    }
    return [...byId.values()].sort((a, b) => {
      if (Boolean(a.lead) !== Boolean(b.lead)) return a.lead ? -1 : 1;
      return (b.lead?.score ?? 0) - (a.lead?.score ?? 0) || (b.joinedMs ?? 0) - (a.joinedMs ?? 0);
    });
  }, [subscriptions, leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'answered' && !r.lead) return false;
      if (filter === 'pending' && r.lead) return false;
      if ((filter === 'quente' || filter === 'morno' || filter === 'frio') && r.lead?.tier !== filter) return false;
      if (!q) return true;
      return [r.name, r.email, r.lead?.company, r.lead?.whatsapp].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [rows, search, filter]);

  const answered = rows.filter((r) => r.lead).length;
  const hot = rows.filter((r) => r.lead?.tier === 'quente').length;
  const paying = rows.filter((r) => r.sub && r.sub.plan !== 'free').length;

  const exportCsv = () => {
    const header = ['Nome', 'E-mail', 'Plano atual', 'Status', 'Cadastro', 'Respondeu', 'WhatsApp', 'Empresa', 'Perfil', 'Clientes', 'Verba/mês', 'Canais', 'Objetivo', 'Origem', 'Score', 'Temperatura', 'Plano escolhido no onboarding'];
    const lines = filtered.map((r) => {
      const l = r.lead;
      return [
        r.name, r.email, r.sub ? (PLAN_DEFINITIONS[r.sub.plan]?.name ?? r.sub.plan) : '', r.sub?.status ?? '', fmtDate(r.joinedMs),
        l ? 'Sim' : 'Não', l?.whatsapp, l?.company, l ? ROLE_LABEL[l.role] ?? l.role : '',
        l ? CLIENTS_LABEL[l.clientsRange] ?? l.clientsRange : '', l ? SPEND_LABEL[l.adSpendRange] ?? l.adSpendRange : '',
        (l?.channels || []).join(' | '), l?.goal, l?.source, l?.score, l?.tier, l ? CHOICE_LABEL[l.planChoice] ?? l.planChoice : '',
      ];
    });
    const csv = [header, ...lines].map((r) => r.map(csvCell).join(';')).join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `trama-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const FILTERS: [Filter, string][] = [
    ['all', 'Todos'],
    ['answered', 'Responderam'],
    ['pending', 'Não responderam'],
    ['quente', 'Quentes'],
    ['morno', 'Mornos'],
    ['frio', 'Frios'],
  ];

  return (
    <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          ['Usuários', rows.length],
          ['Responderam', `${answered}${rows.length ? ` · ${Math.round((answered / rows.length) * 100)}%` : ''}`],
          ['Leads quentes', hot],
          ['Pagantes', paying],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="text-[10.5px] text-zinc-500">{label}</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">{value}</div>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, e-mail, empresa ou WhatsApp"
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#0d0d0d] pl-9 pr-3 text-xs text-white placeholder:text-zinc-600 focus:border-gold-400/40 focus:outline-none"
          />
        </div>
        <button type="button" onClick={() => void load()} title="Atualizar" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-300 hover:text-white">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <button
          type="button"
          disabled={!filtered.length}
          onClick={exportCsv}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-200 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" /> CSV
        </button>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={`h-8 rounded-lg border px-3 text-xs font-medium ${
              filter === id ? 'border-gold-400/40 bg-gold-400/10 text-gold-100' : 'border-white/[0.08] text-zinc-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mb-3 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

      {loading && !rows.length ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando usuários…
        </div>
      ) : !filtered.length ? (
        <p className="py-16 text-center text-xs text-zinc-500">Nenhum usuário neste filtro.</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((r) => {
            const l = r.lead;
            const open = openId === r.userId;
            const phone = (l?.whatsapp || '').replace(/\D/g, '');
            const wa = phone ? `https://wa.me/${phone.length <= 11 ? '55' + phone : phone}` : null;
            return (
              <div key={r.userId} className={`rounded-xl border ${open ? 'border-gold-400/25 bg-[#15130b]' : 'border-white/[0.07] bg-white/[0.015]'}`}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : r.userId)}
                  className="flex w-full items-center gap-3 px-3.5 py-3 text-left"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-xs font-semibold text-zinc-200">
                    {(r.name || r.email || '?').trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-zinc-100">{r.name || '—'}</div>
                    <div className="truncate text-[11px] text-zinc-500">{r.email}</div>
                  </div>
                  <div className="hidden w-28 text-[11px] text-zinc-400 sm:block">
                    {l ? ROLE_LABEL[l.role] ?? l.role : ''}
                  </div>
                  <div className="hidden w-16 text-[11px] text-zinc-400 md:block">
                    {r.sub ? (PLAN_DEFINITIONS[r.sub.plan]?.name ?? r.sub.plan) : '—'}
                  </div>
                  <div className="w-32 text-right">
                    {l ? (
                      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${TIER_STYLE[l.tier]}`}>
                        {l.tier === 'quente' && <Flame className="h-3 w-3" />}
                        {l.score} · {l.tier}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-zinc-500">
                        <Clock className="h-3 w-3" /> Não respondeu
                      </span>
                    )}
                  </div>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>

                {open && (
                  <div className="border-t border-white/[0.06] px-3.5 py-4">
                    {l ? (
                      <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-3">
                        <Answer label="Como trabalha" value={ROLE_LABEL[l.role] ?? l.role} />
                        <Answer label="Clientes atendidos" value={CLIENTS_LABEL[l.clientsRange] ?? l.clientsRange} />
                        <Answer label="Verba mensal em anúncios" value={SPEND_LABEL[l.adSpendRange] ?? l.adSpendRange} />
                        <Answer label="Canais" value={(l.channels || []).join(', ')} />
                        <Answer label="Objetivo com o Trama" value={l.goal} />
                        <Answer label="Como conheceu" value={l.source} />
                        <Answer label="Empresa" value={l.company} />
                        <Answer
                          label="WhatsApp"
                          value={
                            wa ? (
                              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-emerald-300 hover:underline">
                                <MessageCircle className="h-3 w-3" /> {l.whatsapp}
                              </a>
                            ) : (
                              l.whatsapp
                            )
                          }
                        />
                        <Answer label="Plano escolhido no onboarding" value={CHOICE_LABEL[l.planChoice] ?? l.planChoice} />
                        <Answer label="Plano atual" value={r.sub ? `${(PLAN_DEFINITIONS[r.sub.plan]?.name ?? r.sub.plan)} · ${r.sub.status}` : '—'} />
                        <Answer label="Cadastro" value={fmtDate(r.joinedMs)} />
                        <Answer label="Respondeu em" value={fmtDate(l.createdAtMs)} />
                      </div>
                    ) : (
                      <p className="text-xs leading-relaxed text-zinc-400">
                        Ainda não respondeu. O formulário aparece automaticamente no próximo acesso dessa pessoa — ela só entra no
                        Trama depois de responder. Plano atual: {r.sub ? (PLAN_DEFINITIONS[r.sub.plan]?.name ?? r.sub.plan) : '—'} · cadastro em {fmtDate(r.joinedMs)}.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
