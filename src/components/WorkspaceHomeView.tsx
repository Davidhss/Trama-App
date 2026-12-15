import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  Compass,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  FileCode2,
  Folder,
  FolderKanban,
  FolderPlus,
  Home,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
  Library as LibraryIcon,
  Lock as LockIcon,
} from 'lucide-react';
import {
  AppSection,
  BoardTemplateId,
  ClientBoard,
  SpaceFolder,
} from '../types';
import {
  PlanDefinition,
  PlanId,
  PlanLimits,
  formatLimitCount,
} from '../config/plans';
import { TramaLogo } from './TramaLogo';

interface WorkspaceHomeViewProps {
  userName: string;
  userEmail: string;
  userPhotoUrl?: string | null;
  userUid: string;
  boards: ClientBoard[];
  folders: SpaceFolder[];
  activeBoardId: string;
  planId: PlanId;
  planDefinition: PlanDefinition;
  planLimits: PlanLimits;
  isFounder: boolean;
  simulatedPlan: PlanId | null;
  onSelectBoard: (boardId: string) => void;
  onNavigateSection: (section: AppSection) => void;
  libraryLocked?: boolean;
  onRequestNewBoard: (folderId?: string, template?: BoardTemplateId) => void;
  onDuplicateBoard: (boardId: string, clientName: string) => void;
  onDeleteBoard: (boardId: string, clientName: string) => void;
  onCreateFolder: (name: string, color: string) => void;
  onOpenQuickSwitcher: () => void;
  onOpenAiFlow: () => void;
  onOpenPricing: (reason?: string) => void;
  onOpenGuide: () => void;
  onOpenAdminPanel?: () => void;
  onPreviewLanding?: () => void;
  onResetSimulation?: () => void;
  onLogout: () => void;
}

type HomeFilter =
  | { kind: 'recent' }
  | { kind: 'favorites' }
  | { kind: 'folder'; folderId: string };

type TemplateCategory = 'all' | 'funnels' | 'strategy';

interface QuickTemplateCard {
  id: string;
  title: string;
  category: TemplateCategory;
  template?: BoardTemplateId;
  action?: 'ai_flow';
  proOnly?: boolean;
}

const QUICK_TEMPLATES: QuickTemplateCard[] = [
  { id: 'blank', title: 'Criar lousa em branco', category: 'all', template: 'blank' },
  {
    id: 'whatsapp_funnel',
    title: 'Funil WhatsApp + Planilha',
    category: 'funnels',
    template: 'whatsapp_funnel',
  },
  {
    id: 'lead_form_funnel',
    title: 'Formulário Nativo → Planilha',
    category: 'funnels',
    template: 'lead_form_funnel',
  },
  {
    id: 'lp_funnel',
    title: 'Funil Landing Page + CRM',
    category: 'funnels',
    template: 'lp_funnel',
  },
  {
    id: 'journey',
    title: 'Jornada Full-Funnel',
    category: 'funnels',
    template: 'journey',
  },
  {
    id: 'mindmap',
    title: 'Mapa Mental Criativo',
    category: 'strategy',
    template: 'mindmap',
  },
  {
    id: 'ai_flow',
    title: 'Criar ou atualizar fluxo',
    category: 'strategy',
    action: 'ai_flow',
    proOnly: true,
  },
];

const FOLDER_SWATCHES = ['#FFD43B', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4'];

function TemplatePreviewArtwork({ id }: { id: string }) {
  if (id === 'blank') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#1d1d1d]">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-zinc-200 transition-transform duration-200 group-hover:scale-105">
          <Plus className="h-5 w-5" />
        </div>
      </div>
    );
  }

  if (id === 'whatsapp_funnel') {
    return (
      <svg viewBox="0 0 200 116" className="h-full w-full bg-[#171717]" aria-hidden="true">
        <defs>
          <pattern id="dot-wa" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.8" fill="rgba(255,255,255,0.08)" />
          </pattern>
        </defs>
        <rect width="200" height="116" fill="url(#dot-wa)" />
        <path d="M58 58 C 72 58, 72 58, 84 58" stroke="#FFD43B" strokeWidth="2" fill="none" />
        <path d="M126 58 C 138 58, 138 58, 148 58" stroke="#10B981" strokeWidth="2" fill="none" />
        <rect x="14" y="38" width="44" height="40" rx="6" fill="#1C2233" stroke="#FFD43B" strokeWidth="1.2" />
        <rect x="20" y="46" width="20" height="4" rx="2" fill="#FFE08A" />
        <rect x="20" y="54" width="30" height="3" rx="1.5" fill="rgba(255,255,255,0.22)" />
        <rect x="20" y="61" width="24" height="3" rx="1.5" fill="rgba(255,255,255,0.14)" />
        <rect x="84" y="38" width="42" height="40" rx="6" fill="#112620" stroke="#10B981" strokeWidth="1.2" />
        <rect x="90" y="46" width="24" height="4" rx="2" fill="#34D399" />
        <rect x="90" y="54" width="28" height="3" rx="1.5" fill="rgba(255,255,255,0.22)" />
        <rect x="90" y="61" width="20" height="3" rx="1.5" fill="rgba(255,255,255,0.14)" />
        <rect x="148" y="38" width="38" height="40" rx="6" fill="#222222" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
        <rect x="154" y="47" width="26" height="4" rx="1.5" fill="#F59E0B" />
        <rect x="154" y="55" width="26" height="3" rx="1" fill="rgba(255,255,255,0.16)" />
        <rect x="154" y="62" width="26" height="3" rx="1" fill="rgba(255,255,255,0.12)" />
      </svg>
    );
  }

  if (id === 'lead_form_funnel') {
    return (
      <svg viewBox="0 0 200 116" className="h-full w-full bg-[#171717]" aria-hidden="true">
        <path d="M54 58 L76 58" stroke="#FFD43B" strokeWidth="2" />
        <path d="M124 52 C 136 52, 136 40, 148 40" stroke="#34D399" strokeWidth="1.8" fill="none" />
        <path d="M167 54 L167 66" stroke="#34D399" strokeWidth="1.6" />
        <rect x="12" y="40" width="42" height="36" rx="6" fill="#1B2130" stroke="#FFD43B" strokeWidth="1.2" />
        <rect x="18" y="49" width="24" height="4" rx="2" fill="#FFE08A" />
        <rect x="18" y="58" width="28" height="3" rx="1.5" fill="rgba(255,255,255,0.2)" />
        <rect x="76" y="24" width="48" height="68" rx="6" fill="#1a1b2e" stroke="#818CF8" strokeWidth="1.2" />
        <rect x="76" y="24" width="48" height="4" rx="2" fill="#818CF8" />
        <rect x="82" y="34" width="22" height="4" rx="2" fill="#C7D2FE" />
        <rect x="82" y="44" width="17" height="7" rx="2" fill="rgba(129,140,248,0.25)" />
        <rect x="101" y="44" width="17" height="7" rx="2" fill="rgba(129,140,248,0.25)" />
        <rect x="82" y="54" width="17" height="7" rx="2" fill="rgba(129,140,248,0.25)" />
        <rect x="101" y="54" width="17" height="7" rx="2" fill="rgba(129,140,248,0.25)" />
        <rect x="82" y="66" width="36" height="8" rx="3" fill="#818CF8" fillOpacity="0.7" />
        <rect x="82" y="80" width="30" height="5" rx="2" fill="rgba(52,211,153,0.35)" />
        <rect x="148" y="26" width="40" height="28" rx="5" fill="#112620" stroke="#10B981" />
        <rect x="153" y="33" width="10" height="3" rx="1" fill="#34D399" />
        <rect x="165" y="33" width="18" height="3" rx="1" fill="rgba(255,255,255,0.2)" />
        <rect x="153" y="40" width="30" height="2" rx="1" fill="rgba(255,255,255,0.14)" />
        <rect x="153" y="45" width="30" height="2" rx="1" fill="rgba(255,255,255,0.14)" />
        <rect x="148" y="66" width="40" height="24" rx="5" fill="#112620" stroke="#10B981" />
        <rect x="154" y="74" width="24" height="4" rx="1.5" fill="#34D399" />
      </svg>
    );
  }

  if (id === 'lp_funnel') {
    return (
      <svg viewBox="0 0 200 116" className="h-full w-full bg-[#171717]" aria-hidden="true">
        <path d="M56 58 L78 58" stroke="#06B6D4" strokeWidth="2" />
        <path d="M126 50 C 138 50, 138 38, 150 38" stroke="#06B6D4" strokeWidth="1.8" fill="none" />
        <path d="M126 66 C 138 66, 138 78, 150 78" stroke="#10B981" strokeWidth="1.8" fill="none" />
        <rect x="14" y="40" width="42" height="36" rx="6" fill="#1B2130" stroke="#FFD43B" strokeWidth="1.2" />
        <rect x="20" y="49" width="24" height="4" rx="2" fill="#FFE08A" />
        <rect x="20" y="58" width="28" height="3" rx="1.5" fill="rgba(255,255,255,0.2)" />
        <rect x="78" y="32" width="48" height="52" rx="6" fill="#202020" stroke="#06B6D4" strokeWidth="1.2" />
        <rect x="84" y="40" width="36" height="14" rx="3" fill="rgba(6,182,212,0.2)" />
        <rect x="84" y="60" width="26" height="3" rx="1.5" fill="rgba(255,255,255,0.25)" />
        <rect x="84" y="67" width="34" height="8" rx="3" fill="#06B6D4" fillOpacity="0.6" />
        <rect x="150" y="24" width="36" height="28" rx="5" fill="#232323" stroke="rgba(255,255,255,0.16)" />
        <rect x="156" y="32" width="22" height="4" rx="1.5" fill="#FFD43B" />
        <rect x="150" y="64" width="36" height="28" rx="5" fill="#112620" stroke="#10B981" />
        <rect x="156" y="72" width="22" height="4" rx="1.5" fill="#34D399" />
      </svg>
    );
  }

  if (id === 'journey') {
    return (
      <svg viewBox="0 0 200 116" className="h-full w-full bg-[#171717]" aria-hidden="true">
        <rect x="12" y="18" width="54" height="80" rx="7" fill="rgba(66,98,255,0.08)" stroke="rgba(66,98,255,0.35)" />
        <rect x="18" y="25" width="26" height="4" rx="2" fill="#FFE08A" />
        <rect x="18" y="36" width="42" height="18" rx="4" fill="#222222" />
        <rect x="18" y="60" width="42" height="18" rx="4" fill="#222222" />
        <rect x="73" y="18" width="54" height="80" rx="7" fill="rgba(139,92,246,0.08)" stroke="rgba(139,92,246,0.35)" />
        <rect x="79" y="25" width="30" height="4" rx="2" fill="#C4B5FD" />
        <rect x="79" y="36" width="42" height="22" rx="4" fill="#222222" />
        <rect x="79" y="64" width="42" height="22" rx="4" fill="#222222" />
        <rect x="134" y="18" width="54" height="80" rx="7" fill="rgba(16,185,129,0.08)" stroke="rgba(16,185,129,0.35)" />
        <rect x="140" y="25" width="28" height="4" rx="2" fill="#6EE7B7" />
        <rect x="140" y="36" width="42" height="26" rx="4" fill="#222222" />
        <rect x="140" y="68" width="42" height="16" rx="4" fill="#222222" />
      </svg>
    );
  }

  if (id === 'mindmap') {
    return (
      <svg viewBox="0 0 200 116" className="h-full w-full bg-[#171717]" aria-hidden="true">
        <path d="M100 58 C 72 58, 66 32, 42 32" stroke="#FFD43B" strokeWidth="2" fill="none" />
        <path d="M100 58 C 72 58, 66 84, 42 84" stroke="#10B981" strokeWidth="2" fill="none" />
        <path d="M100 58 C 128 58, 134 32, 158 32" stroke="#FFD43B" strokeWidth="2" fill="none" />
        <path d="M100 58 C 128 58, 134 84, 158 84" stroke="#EC4899" strokeWidth="2" fill="none" />
        <rect x="74" y="45" width="52" height="26" rx="8" fill="#1F2538" stroke="#FFD43B" strokeWidth="1.5" />
        <rect x="84" y="56" width="32" height="4" rx="2" fill="#FFFFFF" />
        <rect x="14" y="22" width="32" height="18" rx="5" fill="#1f1f1f" stroke="#FFD43B" />
        <rect x="14" y="74" width="32" height="18" rx="5" fill="#1f1f1f" stroke="#10B981" />
        <rect x="154" y="22" width="32" height="18" rx="5" fill="#1f1f1f" stroke="#FFD43B" />
        <rect x="154" y="74" width="32" height="18" rx="5" fill="#1f1f1f" stroke="#EC4899" />
      </svg>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#1b1b1b]">
      <div className="flex items-center gap-2 rounded-xl border border-[#FFD43B]/40 bg-[#1B223C] px-3 py-2 text-[#FFE8A3]">
        <Sparkles className="h-4 w-4 text-[#FFD43B]" />
        <span className="font-mono text-[10.5px] font-medium">Fluxo com IA</span>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <span className="h-1.5 w-8 rounded-full bg-[#FFD43B]/50" />
        <span className="h-1.5 w-5 rounded-full bg-emerald-400/50" />
        <span className="h-1.5 w-6 rounded-full bg-[#FFD43B]/50" />
      </div>
    </div>
  );
}

function BoardMiniPreview({ board }: { board: ClientBoard }) {
  const layout = useMemo(() => {
    if (board.nodes.length === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of board.nodes) {
      const w = n.width ?? 260;
      const h = n.height ?? 140;
      if (n.x < minX) minX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.x + w > maxX) maxX = n.x + w;
      if (n.y + h > maxY) maxY = n.y + h;
    }
    const pad = 120;
    const spanX = Math.max(400, maxX - minX + pad * 2);
    const spanY = Math.max(260, maxY - minY + pad * 2);
    const ox = minX - pad;
    const oy = minY - pad;
    return { ox, oy, spanX, spanY };
  }, [board.nodes]);

  if (!layout) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#121212] text-[11px] text-zinc-500">
        Lousa vazia
      </div>
    );
  }

  const nodeById = new Map(board.nodes.map((n) => [n.id, n]));

  return (
    <svg
      viewBox={`0 0 ${layout.spanX} ${layout.spanY}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full bg-[#121212]"
      aria-hidden="true"
    >
      {board.edges.slice(0, 60).map((edge) => {
        const from = nodeById.get(edge.from);
        const to = nodeById.get(edge.to);
        if (!from || !to) return null;
        const x1 = from.x - layout.ox + (from.width ?? 260) / 2;
        const y1 = from.y - layout.oy + (from.height ?? 140) / 2;
        const x2 = to.x - layout.ox + (to.width ?? 260) / 2;
        const y2 = to.y - layout.oy + (to.height ?? 140) / 2;
        return (
          <line
            key={edge.id}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="rgba(140, 164, 255, 0.35)"
            strokeWidth={Math.max(4, layout.spanX / 240)}
          />
        );
      })}
      {board.nodes.slice(0, 60).map((node) => {
        const color =
          node.type === 'campaign'
            ? '#FFD43B'
            : node.type === 'whatsapp'
              ? '#10B981'
              : node.type === 'instagram'
                ? '#EC4899'
                : node.type === 'checklist'
                  ? '#FFD43B'
                  : node.type === 'landing_page'
                    ? '#06B6D4'
                    : '#71717A';
        return (
          <rect
            key={node.id}
            x={node.x - layout.ox}
            y={node.y - layout.oy}
            width={Math.max(120, node.width ?? 240)}
            height={Math.max(70, node.height ?? 130)}
            rx={18}
            fill="#222222"
            stroke={color}
            strokeWidth={Math.max(5, layout.spanX / 200)}
          />
        );
      })}
    </svg>
  );
}

export const WorkspaceHomeView: React.FC<WorkspaceHomeViewProps> = ({
  userName,
  userEmail,
  userPhotoUrl,
  userUid,
  boards,
  folders,
  activeBoardId,
  planId,
  planDefinition,
  planLimits,
  isFounder,
  simulatedPlan,
  onSelectBoard,
  onNavigateSection,
  libraryLocked = false,
  onRequestNewBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onCreateFolder,
  onOpenQuickSwitcher,
  onOpenAiFlow,
  onOpenPricing,
  onOpenGuide,
  onOpenAdminPanel,
  onPreviewLanding,
  onResetSimulation,
  onLogout,
}) => {
  const favStorageKey = `trama_fav_boards_${userUid}`;
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(favStorageKey);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(favStorageKey, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favStorageKey, favoriteIds]);

  const [filter, setFilter] = useState<HomeFilter>({ kind: 'recent' });
  const [templateCat, setTemplateCat] = useState<TemplateCategory>('all');
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_SWATCHES[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const firstName = useMemo(() => {
    const clean = (userName || userEmail.split('@')[0] || 'Estrategista').trim();
    return clean.split(/\s+/)[0] || 'Estrategista';
  }, [userName, userEmail]);

  const userInitial = firstName.charAt(0).toUpperCase();

  const folderById = useMemo(() => {
    const map = new Map<string, SpaceFolder>();
    for (const f of folders) map.set(f.id, f);
    return map;
  }, [folders]);

  const visibleTemplates = useMemo(() => {
    if (templateCat === 'all') return QUICK_TEMPLATES;
    return QUICK_TEMPLATES.filter((t) => t.id === 'blank' || t.category === templateCat);
  }, [templateCat]);

  const filteredBoards = useMemo(() => {
    const favSet = new Set(favoriteIds);
    const q = searchQuery.trim().toLowerCase();
    return boards.filter((b) => {
      if (filter.kind === 'favorites' && !favSet.has(b.id)) return false;
      if (filter.kind === 'folder' && b.folderId !== filter.folderId) return false;
      if (!q) return true;
      const folderName = b.folderId ? folderById.get(b.folderId)?.name ?? '' : '';
      return (
        b.clientName.toLowerCase().includes(q) ||
        b.segment.toLowerCase().includes(q) ||
        b.objective.toLowerCase().includes(q) ||
        folderName.toLowerCase().includes(q)
      );
    });
  }, [boards, favoriteIds, filter, searchQuery, folderById]);

  const toggleFavorite = (boardId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(boardId) ? prev.filter((id) => id !== boardId) : [...prev, boardId]
    );
  };

  const handleSubmitFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, newFolderColor);
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const activeFolderObj =
    filter.kind === 'folder' ? folderById.get(filter.folderId) ?? null : null;

  const sectionHeading =
    filter.kind === 'favorites'
      ? 'Lousas favoritas'
      : activeFolderObj
        ? activeFolderObj.name
        : 'Confira os mais recentes';

  const activeTargetFolderId =
    filter.kind === 'folder' ? filter.folderId : undefined;

  const templateCategoryLabel =
    templateCat === 'all'
      ? 'Todas as funções'
      : templateCat === 'funnels'
        ? 'Funis de tráfego'
        : 'Estratégia e IA';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#121212]">
      {/* Brand + Quick Create */}
      <div className="flex h-16 items-center justify-between px-4">
        <button
          type="button"
          onClick={() => setFilter({ kind: 'recent' })}
          className="rounded-lg transition-opacity hover:opacity-85"
          aria-label="Trama — página inicial"
        >
          <TramaLogo className="text-[19px]" markClassName="h-7 w-7" />
        </button>
        <button
          type="button"
          onClick={() => onRequestNewBoard(activeTargetFolderId, 'whatsapp_funnel')}
          title="Criar nova lousa de cliente"
          aria-label="Criar nova lousa"
          className="btn-gold flex h-8 w-8 items-center justify-center rounded-lg"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Sidebar Navigation */}
      <nav aria-label="Navegação principal" className="space-y-0.5 px-3 [&>button]:min-h-10 lg:[&>button]:min-h-9 [&>button]:text-left [&>button]:focus-visible:outline-2 [&>button]:focus-visible:outline-gold-400">
        <button
          type="button"
          onClick={() => {
            setFilter({ kind: 'recent' });
            setMobileNavOpen(false);
          }}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
            filter.kind === 'recent'
              ? 'bg-white/[0.09] text-white'
              : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Página inicial</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilter({ kind: 'favorites' });
            setMobileNavOpen(false);
          }}
          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
            filter.kind === 'favorites'
              ? 'bg-white/[0.09] text-white'
              : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Star className="h-4 w-4 shrink-0" />
            <span>Favoritos</span>
          </span>
          {favoriteIds.length > 0 && (
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {favoriteIds.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectBoard(activeBoardId);
            setMobileNavOpen(false);
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
        >
          <LayoutGrid className="h-4 w-4 shrink-0" />
          <span>Voltar à lousa ativa</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            onOpenQuickSwitcher();
          }}
          className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
        >
          <span className="flex items-center gap-2.5">
            <Search className="h-4 w-4 shrink-0" />
            <span>Pesquisar</span>
          </span>
          <kbd className="hidden shrink-0 items-center rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] leading-3.5 text-zinc-400 lg:inline-flex">Ctrl K</kbd>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateSection('library');
            setMobileNavOpen(false);
          }}
          title="Biblioteca de Estratégias"
          className="group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-gold-400/[0.07] hover:text-white"
        >
          <LibraryIcon className="h-4 w-4 shrink-0 text-gold-400" />
          <span className="min-w-0 flex-1 leading-4 tracking-[-0.015em]">Biblioteca de Estratégias</span>
          {libraryLocked ? (
            <LockIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-label="Disponível no Pro" />
          ) : (
            <span className="shrink-0 rounded-md border border-gold-400/20 bg-gold-400/10 px-1.5 py-0.5 text-[9px] font-semibold leading-3.5 tracking-wide text-gold-300 group-hover:border-gold-400/40">PRO</span>
          )}
        </button>
      </nav>

      {/* Secondary Tools (Repository) */}
      <div className="mt-4 border-t border-white/[0.06] px-3 pt-4">
        <div className="px-3 pb-1.5 text-[11px] font-medium text-zinc-500">
          Repositório
        </div>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onNavigateSection('anatomy');
              setMobileNavOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
          >
            <FolderKanban className="h-4 w-4 shrink-0" />
            <span>Anatomia de Anúncios</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigateSection('prompts');
              setMobileNavOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
          >
            <FileCode2 className="h-4 w-4 shrink-0" />
            <span>Biblioteca de Prompts</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigateSection('repository');
              setMobileNavOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>Referências & Guias</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              onOpenGuide();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#FFE08A] transition-colors hover:bg-[#FFD43B]/15 hover:text-white"
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span>Guia passo a passo</span>
          </button>
        </div>
      </div>

      {/* Spaces / Folders Section (Miro-style "Espaços") */}
      <div className="mt-4 flex flex-1 flex-col overflow-hidden border-t border-white/[0.06] px-3 pt-4">
        <div className="flex items-center justify-between px-3 pb-2">
          <span className="text-[11px] font-medium text-zinc-500">Espaços</span>
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            title="Criar nova pasta de cliente"
            className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
        </div>

        {creatingFolder && (
          <form onSubmit={handleSubmitFolder} className="mb-2 space-y-2 rounded-xl border border-white/[0.09] bg-[#1a1a1a] p-2.5">
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nome da pasta..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#0d0d0d] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#FFD43B] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {FOLDER_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setNewFolderColor(swatch)}
                    aria-label={`Cor ${swatch}`}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      newFolderColor === swatch ? 'scale-110 ring-2 ring-white' : ''
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
              <button
                type="submit"
                className="rounded-md btn-gold px-2.5 py-1 text-[11px] font-semibold text-zinc-950 "
              >
                Criar
              </button>
            </div>
          </form>
        )}

        <div className="flex-1 overflow-y-auto space-y-0.5 pb-3">
          {folders.length === 0 ? (
            <div className="px-3 py-1 text-xs leading-relaxed text-zinc-500">
              <button
                type="button"
                onClick={() => setCreatingFolder(true)}
                className="text-zinc-300 underline decoration-zinc-600 underline-offset-2 hover:text-white"
              >
                Crie um Espaço
              </button>{' '}
              para separar campanhas, produtos ou clientes em pastas organizadas.
            </div>
          ) : (
            folders.map((folder) => {
              const count = boards.filter((b) => b.folderId === folder.id).length;
              const isSelected = filter.kind === 'folder' && filter.folderId === folder.id;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    setFilter({ kind: 'folder', folderId: folder.id });
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-white/[0.09] text-white'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: folder.color }} />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Account Strip (Miro-style Personal Footer) */}
      <div className="border-t border-white/[0.07] p-3">
        {isFounder && onPreviewLanding && (
          <button
            type="button"
            onClick={onPreviewLanding}
            className="mb-2 flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.07] hover:text-white"
          >
            <span>Ver página comercial</span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </button>
        )}

        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.12] bg-zinc-800 font-display text-xs font-bold text-white">
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-zinc-100">
                {firstName}
              </div>
              <div className="truncate text-[11px] text-zinc-500">
                Plano {planDefinition.name}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sair da conta"
            aria-label="Sair da conta"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.07] hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-[#0b0b0b] text-zinc-100">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-[268px] shrink-0 border-r border-white/[0.07] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="h-full w-72 max-w-[85vw] border-r border-white/[0.08] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Scrollable Home Canvas */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar (Clean 3-zone rhythm mirroring reference image) */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] px-4 sm:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Abrir navegação"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-300 hover:bg-white/[0.07] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenPricing()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-[#171717] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/[0.18] hover:text-white whitespace-nowrap"
            >
              <span>Plano {planDefinition.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            </button>

            {isFounder && simulatedPlan && onResetSimulation && (
              <button
                type="button"
                onClick={onResetSimulation}
                className="hidden items-center gap-1.5 rounded-xl border border-[#FFD43B]/45 bg-[#FFD43B]/15 px-3 py-1.5 text-xs font-medium text-[#FFE8A3] transition-colors hover:bg-[#FFD43B]/25 sm:inline-flex whitespace-nowrap"
              >
                Simulando {planDefinition.name} · Voltar ao Plus
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isFounder && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="hidden items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#171717] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.08] hover:text-white sm:inline-flex whitespace-nowrap"
              >
                <Crown className="h-3.5 w-3.5 text-[#FFD43B]" />
                <span>Assinaturas</span>
              </button>
            )}

            {planId !== 'plus' ? (
              <button
                type="button"
                onClick={() => onOpenPricing()}
                className="inline-flex items-center gap-1.5 rounded-xl btn-gold px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap"
              >
                <span>Fazer upgrade</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRequestNewBoard(activeTargetFolderId, 'whatsapp_funnel')}
                className="inline-flex items-center gap-1.5 rounded-xl btn-gold px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nova lousa</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-10 sm:py-10">
          <div className="mx-auto w-full max-w-5xl">
            {/* Expressive Miro-Inspired Centered Greeting */}
            <div className="relative text-center animate-blur-in">
              <div aria-hidden="true" className="gold-halo animate-breathe pointer-events-none absolute -top-24 left-1/2 h-72 w-[min(720px,100%)] -translate-x-1/2" />
              <p className="eyebrow relative">Workspace · {firstName}</p>
              <h1
                className="relative mt-3 font-display text-[32px] leading-[1.05] font-semibold tracking-[-0.04em] text-white sm:text-[44px]"
                style={{ textWrap: 'balance' }}
              >
                Qual estratégia vamos{' '}
                <em className="text-gold pr-1 font-semibold">tirar do papel</em> hoje?
              </h1>
              <p className="relative mt-3 text-xs text-zinc-400">
                {formatLimitCount(boards.length, planLimits.maxBoards)} lousas ativas
                <span aria-hidden="true" className="mx-2 text-zinc-700">·</span>
                Até {planLimits.maxNodesPerBoard} blocos por lousa
                <span aria-hidden="true" className="mx-2 text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="font-medium text-zinc-300 hover:text-white"
                >
                  Ver guia de uso
                </button>
                {planId !== 'plus' && (
                  <>
                    <span aria-hidden="true" className="mx-2 text-zinc-700">·</span>
                    <button
                      type="button"
                      onClick={() => onOpenPricing()}
                      className="font-medium text-[#FFE08A] hover:text-white"
                    >
                      Expandir capacidade
                    </button>
                  </>
                )}
              </p>
            </div>

            {/* "Comece algo novo" Studio Shelf (Matching Reference Image Composition in Dark Mode) */}
            <section className="surface-card mt-9 rounded-[28px] p-5 sm:p-6 animate-blur-in" style={{ animationDelay: '0.08s' }}>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-sm font-semibold text-zinc-100">
                  Comece um novo funil ou campanha
                </h2>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setTemplateMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
                  >
                    <span>{templateCategoryLabel}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  </button>

                  {templateMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setTemplateMenuOpen(false)}
                      />
                      <div className="absolute top-full right-0 z-30 mt-1.5 w-44 rounded-xl border border-white/[0.1] bg-[#1d1d1d] p-1 shadow-2xl">
                        {(
                          [
                            { id: 'all', label: 'Todas as funções' },
                            { id: 'funnels', label: 'Funis de tráfego' },
                            { id: 'strategy', label: 'Estratégia e IA' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setTemplateCat(opt.id);
                              setTemplateMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                              templateCat === opt.id
                                ? 'bg-white/[0.1] font-medium text-white'
                                : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="no-scrollbar mt-4 flex gap-3.5 overflow-x-auto pb-1">
                {visibleTemplates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.action === 'ai_flow') {
                        onOpenAiFlow();
                      } else if (item.template) {
                        onRequestNewBoard(activeTargetFolderId, item.template);
                      }
                    }}
                    className="group flex w-44 shrink-0 flex-col text-left focus:outline-none"
                  >
                    <div className="h-28 w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1d1d1d] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:border-[#FFD43B]/50 group-hover:shadow-[0_18px_40px_-20px_rgba(255,212,59,0.45)] group-focus-visible:border-[#FFD43B]/70">
                      <TemplatePreviewArtwork id={item.id} />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-1.5 px-0.5">
                      <span className="truncate text-xs font-medium text-zinc-200 transition-colors group-hover:text-white">
                        {item.title}
                      </span>
                      {item.proOnly && !planLimits.allowAiFlow && (
                        <span className="shrink-0 font-mono text-[10px] font-medium text-[#FFD43B]">
                          Pro
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* "Confira os mais recentes" Boards List / Grid */}
            <section className="mt-9">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {activeFolderObj && (
                    <Folder className="h-4 w-4" style={{ color: activeFolderObj.color }} />
                  )}
                  <h2 className="font-display text-base font-semibold text-white">
                    {sectionHeading}
                  </h2>
                  <span className="font-mono text-xs text-zinc-500 tabular-nums">
                    {filteredBoards.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Live inline search */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filtrar lousas..."
                      className="h-8 w-44 rounded-lg border border-white/[0.08] bg-[#161616] pr-7 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#FFD43B] focus:outline-none sm:w-56"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Limpar busca"
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {/* Grid / List View Switcher (Miro-style) */}
                  <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#161616] p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      title="Visualização em grade"
                      aria-label="Visualização em grade"
                      className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-white/[0.12] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      title="Visualização em lista"
                      aria-label="Visualização em lista"
                      className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                        viewMode === 'list'
                          ? 'bg-white/[0.12] text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {boards.length === 0 && !searchQuery ? (
                <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#FFD43B]/20 bg-[radial-gradient(ellipse_at_top,#1d1806,transparent_70%),#131313] px-6 py-12 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.25em] text-[#FFD43B] uppercase">Primeiro passo</p>
                  <p className="mt-2 font-display text-xl font-semibold text-white">Sua primeira lousa começa aqui</p>
                  <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
                    Escolha um dos modelos acima ou comece em branco. Em 2 minutos o funil do seu cliente está desenhado.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRequestNewBoard(activeTargetFolderId, 'lead_form_funnel')}
                      className="btn-gold rounded-xl px-5 py-2.5 text-sm font-semibold"
                    >
                      Criar minha primeira lousa
                    </button>
                    <button
                      type="button"
                      onClick={onOpenGuide}
                      className="rounded-xl border border-white/[0.1] px-4 py-2.5 text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                    >
                      Ver como funciona
                    </button>
                  </div>
                </div>
              ) : filteredBoards.length === 0 ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#151515] px-6 py-14 text-center">
                  <p className="text-sm font-medium text-zinc-200">
                    {filter.kind === 'favorites'
                      ? 'Nenhuma lousa marcada como favorita ainda'
                      : 'Nenhuma lousa encontrada'}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {filter.kind === 'favorites'
                      ? 'Clique na estrela ao lado de qualquer lousa para fixá-la aqui.'
                      : 'Crie uma nova lousa ou limpe o filtro de busca.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery) {
                        setSearchQuery('');
                      } else if (filter.kind === 'favorites') {
                        setFilter({ kind: 'recent' });
                      } else {
                        onRequestNewBoard(activeTargetFolderId, 'whatsapp_funnel');
                      }
                    }}
                    className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
                  >
                    {searchQuery
                      ? 'Limpar filtro'
                      : filter.kind === 'favorites'
                        ? 'Ver todas as lousas'
                        : 'Criar nova lousa'}
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                        <th className="py-2.5 pr-4 font-medium">Nome</th>
                        <th className="px-3 py-2.5 font-medium">Espaço</th>
                        <th className="px-3 py-2.5 text-right font-medium">Blocos</th>
                        <th className="px-3 py-2.5 text-right font-medium">Última atualização</th>
                        <th className="py-2.5 pl-3 text-right font-medium">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {filteredBoards.map((board) => {
                        const folder = board.folderId ? folderById.get(board.folderId) : undefined;
                        const isFav = favoriteIds.includes(board.id);
                        const isCurrent = board.id === activeBoardId;
                        return (
                          <tr
                            key={board.id}
                            onClick={() => onSelectBoard(board.id)}
                            className="group cursor-pointer transition-colors hover:bg-white/[0.03]"
                          >
                            <td className="py-3.5 pr-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#1a1a1a] text-xs font-semibold text-zinc-200"
                                  style={
                                    folder
                                      ? { borderColor: `${folder.color}55` }
                                      : undefined
                                  }
                                >
                                  <LayoutGrid
                                    className="h-4 w-4"
                                    style={{ color: folder?.color ?? '#FFE08A' }}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100 group-hover:text-white">
                                    <span className="truncate">{board.clientName}</span>
                                    {isCurrent && (
                                      <span className="font-mono text-[10px] font-normal text-[#FFE08A]">
                                        Aberta
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 truncate text-[11px] text-zinc-500">
                                    {board.segment || 'Estratégia de performance'}
                                    {board.monthlyBudget ? ` · ${board.monthlyBudget}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3.5 text-xs text-zinc-400">
                              {folder ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Folder
                                    className="h-3.5 w-3.5 shrink-0"
                                    style={{ color: folder.color }}
                                  />
                                  <span className="truncate max-w-[140px]">{folder.name}</span>
                                </span>
                              ) : (
                                <span className="text-zinc-600">—</span>
                              )}
                            </td>
                            <td className="px-3 py-3.5 text-right font-mono text-xs text-zinc-300 tabular-nums">
                              {board.nodes.length}
                            </td>
                            <td className="px-3 py-3.5 text-right font-mono text-xs text-zinc-400 tabular-nums">
                              {board.updatedAt || 'Recente'}
                            </td>
                            <td
                              className="py-3.5 pl-3 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(board.id)}
                                  title={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                                  aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                                  className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                                    isFav
                                      ? 'text-[#FFD43B] hover:bg-white/[0.07]'
                                      : 'text-zinc-500 opacity-70 hover:bg-white/[0.07] hover:text-zinc-200 group-hover:opacity-100'
                                  }`}
                                >
                                  <Star
                                    className="h-3.5 w-3.5"
                                    fill={isFav ? 'currentColor' : 'none'}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicateBoard(board.id, board.clientName)}
                                  title="Duplicar lousa"
                                  aria-label="Duplicar lousa"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 opacity-70 transition-colors hover:bg-white/[0.07] hover:text-zinc-200 group-hover:opacity-100"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                {boards.length > 1 &&
                                  (confirmDeleteId === board.id ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteBoard(board.id, board.clientName);
                                        setConfirmDeleteId(null);
                                      }}
                                      className="rounded-md bg-rose-500/20 px-2 py-1 text-[10.5px] font-semibold text-rose-300 hover:bg-rose-500/30"
                                    >
                                      Excluir
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(board.id)}
                                      title="Remover lousa"
                                      aria-label="Remover lousa"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 opacity-70 transition-colors hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredBoards.map((board) => {
                    const folder = board.folderId ? folderById.get(board.folderId) : undefined;
                    const isFav = favoriteIds.includes(board.id);
                    return (
                      <div
                        key={board.id}
                        onClick={() => onSelectBoard(board.id)}
                        className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#161616] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFD43B]/55"
                      >
                        <div className="relative h-36 w-full border-b border-white/[0.06]">
                          <BoardMiniPreview board={board} />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(board.id);
                            }}
                            aria-label={isFav ? 'Remover dos favoritos' : 'Favoritar'}
                            className={`absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[#0d0d0d]/80 backdrop-blur-xs transition-colors ${
                              isFav
                                ? 'text-[#FFD43B]'
                                : 'text-zinc-400 opacity-0 group-hover:opacity-100 hover:text-white'
                            }`}
                          >
                            <Star
                              className="h-3.5 w-3.5"
                              fill={isFav ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="truncate text-sm font-semibold text-white">
                              {board.clientName}
                            </div>
                            <div className="mt-0.5 truncate text-xs text-zinc-400">
                              {board.segment || 'Estratégia de performance'}
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
                            <span className="truncate">
                              {folder ? folder.name : 'Sem pasta'}
                            </span>
                            <span className="font-mono tabular-nums">
                              {board.nodes.length} blocos
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quiet Plan Summary Strip at bottom of Home */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-xs text-zinc-500">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Plano atual: <strong className="font-medium text-zinc-200">{planDefinition.name}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Lousas: {formatLimitCount(boards.length, planLimits.maxBoards)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Pastas: {formatLimitCount(folders.length, planLimits.maxFolders)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenPricing()}
                className="inline-flex items-center gap-1.5 font-medium text-zinc-300 transition-colors hover:text-white"
              >
                <CreditCard className="h-3.5 w-3.5 text-[#FFE08A]" />
                <span>Ver todos os planos</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
