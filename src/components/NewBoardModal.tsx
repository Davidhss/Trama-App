import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Folder,
  GitBranch,
  Globe,
  Layers,
  MessageCircle,
  SquareDashed,
  X,
} from 'lucide-react';
import { BoardTemplateId, SpaceFolder } from '../types';
import { CurrencyInput } from './SmartInputs';

interface NewBoardModalProps {
  open: boolean;
  folders: SpaceFolder[];
  defaultFolderId?: string;
  defaultTemplate?: BoardTemplateId;
  onClose: () => void;
  onCreate: (params: {
    clientName: string;
    segment: string;
    objective: string;
    monthlyBudget: string;
    template: BoardTemplateId;
    folderId?: string;
  }) => void;
}

const TEMPLATES: {
  id: BoardTemplateId;
  title: string;
  desc: string;
  accent: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'whatsapp_funnel',
    title: 'Funil WhatsApp + Planilha',
    desc: 'Campanha → Conjuntos → Anúncio → WhatsApp Comercial → Planilha de Leads.',
    accent: 'text-emerald-400',
    Icon: MessageCircle,
  },
  {
    id: 'lead_form_funnel',
    title: 'Formulário Nativo → Planilha',
    desc: 'Campanha → Anúncios → Formulário do Meta → Planilha de Leads → WhatsApp do comercial.',
    accent: 'text-indigo-300',
    Icon: ClipboardList,
  },
  {
    id: 'lp_funnel',
    title: 'Funil Landing Page + CRM',
    desc: 'Campanha → Conjunto → Anúncio → LP de Captura → Planilha/CRM + WhatsApp.',
    accent: 'text-cyan-400',
    Icon: Globe,
  },
  {
    id: 'journey',
    title: 'Jornada Full-Funnel',
    desc: 'Quadros de Atração, Consideração e Conversão com ICP, LP e Remarketing.',
    accent: 'text-gold-300',
    Icon: Layers,
  },
  {
    id: 'mindmap',
    title: 'Mapa Mental Criativo',
    desc: 'Nó central conectado a 4 territórios para expandir ângulos e ofertas.',
    accent: 'text-violet-400',
    Icon: GitBranch,
  },
  {
    id: 'blank',
    title: 'Lousa em Branco',
    desc: 'Comece com uma campanha inicial e monte a arquitetura livremente.',
    accent: 'text-zinc-400',
    Icon: SquareDashed,
  },
];

export const NewBoardModal: React.FC<NewBoardModalProps> = ({
  open,
  folders,
  defaultFolderId = '',
  defaultTemplate = 'whatsapp_funnel',
  onClose,
  onCreate,
}) => {
  const [clientName, setClientName] = useState('');
  const [segment, setSegment] = useState('');
  const [objective, setObjective] = useState('');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [folderId, setFolderId] = useState(defaultFolderId);
  const [template, setTemplate] = useState<BoardTemplateId>(defaultTemplate);

  useEffect(() => {
    if (open) {
      setFolderId(defaultFolderId);
      setTemplate(defaultTemplate);
    }
  }, [open, defaultFolderId, defaultTemplate]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    onCreate({
      clientName: clientName.trim(),
      segment: segment.trim() || 'Performance Digital',
      objective:
        objective.trim() || 'Estruturar funil previsível de aquisição e conversão',
      monthlyBudget: monthlyBudget.trim() || 'R$ 20.000/mês',
      template,
      folderId: folderId || undefined,
    });
    setClientName('');
    setSegment('');
    setObjective('');
    setMonthlyBudget('');
    setFolderId('');
    setTemplate('whatsapp_funnel');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/[0.1] bg-[#141414] text-zinc-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Novo Space de Cliente
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Escolha a pasta e a arquitetura inicial do funil (WhatsApp, LP, Planilha ou em branco).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Nome do cliente *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Ex: Clínica Aurora"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300">Segmento</label>
              <input
                type="text"
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                placeholder="Ex: Clínica Estética, SaaS B2B"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-300">
                Objetivo do funil
              </label>
              <input
                type="text"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Ex: Gerar 250 leads no WhatsApp com envio automático para planilha"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-zinc-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-300">Verba mensal</label>
              <CurrencyInput
                defaultSuffix="/mês"
                showPeriodSelector
                periodOptions={['/mês', '/dia', '']}
                value={monthlyBudget}
                onChange={setMonthlyBudget}
                placeholder="20.000"
                className="mt-1.5"
              />
            </div>
          </div>

          {folders.length > 0 && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Folder className="h-3.5 w-3.5 text-zinc-400" />
                Pasta
              </label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0d0d0d] px-3 py-2 text-sm text-zinc-100 focus:border-zinc-400 focus:outline-none"
              >
                <option value="">Sem pasta (Raiz)</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Modelo de arquitetura
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TEMPLATES.map(({ id, title, desc, accent, Icon }) => {
                const active = template === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTemplate(id)}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-zinc-300 bg-white/[0.08]'
                        : 'border-white/[0.08] bg-[#0d0d0d] hover:border-white/[0.18]'
                    }`}
                  >
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{title}</div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                        {desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
            >
              Criar lousa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
