import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronDown,
  Compass,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Folder,
  FolderKanban,
  Library,
  Home,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Menu,
  NotebookPen,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AppSection,
  BoardTemplateId,
  CanvasEdge,
  ClientBoard,
  CanvasNode,
  DiagramTemplate,
  NodeType,
} from './types';
import { DEMO_MODE, useAuth } from './context/AuthContext';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import { useSubscription } from './hooks/useSubscription';
import { PLAN_DEFINITIONS, formatLimitCount } from './config/plans';
import { StrategicCanvas } from './components/StrategicCanvas';
import { TextFlowModalTab } from './components/BoardTextFlowModal';
import { NewBoardModal } from './components/NewBoardModal';
import { QuickBoardSwitcher } from './components/QuickBoardSwitcher';
import { SpacesFolderTree } from './components/SpacesFolderTree';
import { AdAnatomyView } from './components/AdAnatomyView';
import { PromptsView } from './components/PromptsView';
import { RepositoryView } from './components/RepositoryView';
import { PricingModal } from './components/PricingModal';
import { AdminSubscriptionsModal } from './components/AdminSubscriptionsModal';
import { LandingPage } from './components/LandingPage';
import { OnboardingFlow } from './components/OnboardingFlow';
import { fetchLeadProfile, flushPendingLead, hasPendingLead } from './lib/leadProfile';
import { TramaLogo } from './components/TramaLogo';
import { WorkspaceHomeView } from './components/WorkspaceHomeView';
import { GuideStepId, ProductivityGuideModal } from './components/ProductivityGuideModal';
import { BoardNotepadOverlay } from './components/BoardNotepadOverlay';
import { LibraryView } from './components/LibraryView';
import { EmptyBoardsState, WelcomeTour } from './components/WelcomeTour';
import { PublishToLibraryModal } from './components/PublishToLibraryModal';
import { LibraryItem, libraryItemToBoard } from './lib/library';

const NAV_ITEMS: {
  id: AppSection;
  shortLabel: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', shortLabel: 'Início', label: 'Página Inicial', Icon: Home },
  { id: 'boards', shortLabel: 'Lousa', label: 'Funis & Lousas', Icon: LayoutGrid },
  { id: 'library', shortLabel: 'Biblioteca', label: 'Biblioteca de Estratégias', Icon: Library },
  { id: 'anatomy', shortLabel: 'Anatomia', label: 'Anatomia de Anúncios', Icon: FolderKanban },
  { id: 'prompts', shortLabel: 'Prompts', label: 'Biblioteca de Prompts', Icon: FileCode2 },
  { id: 'repository', shortLabel: 'Guias', label: 'Referências & Guias', Icon: BookOpen },
];

export default function App() {
  const { user, authReady, logout } = useAuth();
  const store = useWorkspaceStore();
  const sub = useSubscription();
  const [section, setSection] = useState<AppSection>('home');
  // Onboarding de qualificação: obrigatório para todo usuário (novo ou antigo) até responder
  const [leadStatus, setLeadStatus] = useState<'loading' | 'missing' | 'done'>('loading');
  useEffect(() => {
    if (!user) {
      setLeadStatus('loading');
      return;
    }
    if (sub.isFounder && !new URLSearchParams(window.location.search).has('onboarding')) {
      setLeadStatus('done');
      return;
    }
    let active = true;
    const resolve = async () => {
      try {
        const profile = await fetchLeadProfile(user.uid, DEMO_MODE);
        if (profile) return 'done' as const;
        // Respondeu mas o envio falhou da outra vez: reenvia agora
        if (!DEMO_MODE && hasPendingLead(user.uid)) {
          await flushPendingLead(user).catch(() => undefined);
          return 'done' as const;
        }
        return 'missing' as const;
      } catch (err) {
        console.warn('[onboarding] não foi possível verificar o perfil', err);
        // Sem leitura do servidor: só libera quem já respondeu neste navegador
        return hasPendingLead(user.uid) ? ('done' as const) : ('missing' as const);
      }
    };
    void resolve().then((status) => active && setLeadStatus(status));
    return () => {
      active = false;
    };
  }, [user, sub.isFounder]);
  const [previewLanding, setPreviewLanding] = useState(false);
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardDefaultFolderId, setNewBoardDefaultFolderId] = useState<string>('');
  const [newBoardDefaultTemplate, setNewBoardDefaultTemplate] =
    useState<BoardTemplateId>('whatsapp_funnel');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [boardMenuOpen, setBoardMenuOpen] = useState(false);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [pricingModal, setPricingModal] = useState<{ open: boolean; reason: string | null }>({
    open: false,
    reason: null,
  });
  const [adminSubsOpen, setAdminSubsOpen] = useState(false);
  const [guideModal, setGuideModal] = useState<{
    open: boolean;
    step: GuideStepId;
    autoContext: 'anatomy' | 'prompts' | 'repository' | null;
  }>({ open: false, step: 'canvas', autoContext: null });
  const [guideAutoOpenDisabled, setGuideAutoOpenDisabled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [busyWorkspaceOp, setBusyWorkspaceOp] = useState(false);
  const [boardNotesOpen, setBoardNotesOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('tour')
  );
  const [libraryRefresh, setLibraryRefresh] = useState(0);

  // Close board notes overlay cleanly when leaving the board view
  useEffect(() => {
    if (section !== 'boards' && boardNotesOpen) {
      setBoardNotesOpen(false);
    }
  }, [section, boardNotesOpen]);

  // Global Ctrl+K / Cmd+K shortcut + Alt+N to toggle board notes inside a lousa
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setBoardMenuOpen(false);
        setAccountMenuOpen(false);
        setDrawerOpen(false);
        setQuickSwitcherOpen((v) => !v);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'n' && section === 'boards') {
        e.preventDefault();
        setBoardMenuOpen(false);
        setAccountMenuOpen(false);
        setDrawerOpen(false);
        setBoardNotesOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, section]);

  const [addNodeSignal] = useState<{
    type: NodeType;
    nonce: number;
  } | null>(null);
  const [textFlowSignal, setTextFlowSignal] = useState<{
    tab: TextFlowModalTab;
    nonce: number;
  } | null>(null);
  const [exportBoardSignal, setExportBoardSignal] = useState(0);
  const [createAnatomySignal, setCreateAnatomySignal] = useState(0);
  const [createPromptSignal, setCreatePromptSignal] = useState(0);
  const [createRepoSignal, setCreateRepoSignal] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.clearTimeout((notify as unknown as { _t?: number })._t);
    (notify as unknown as { _t?: number })._t = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  };

  // Detect return from Stripe Checkout
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    if (checkout === 'success') {
      notify('Assinatura recebida! Seu plano será atualizado assim que o pagamento for confirmado.');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (checkout === 'canceled') {
      notify('Checkout cancelado. Você pode fazer upgrade quando quiser.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [user]);

  // Load user's guide auto-open preference
  useEffect(() => {
    if (!user) return;
    try {
      setGuideAutoOpenDisabled(
        window.localStorage.getItem(`trama_guide_auto_disabled_${user.uid}`) === '1'
      );
    } catch {
      setGuideAutoOpenDisabled(false);
    }
  }, [user]);

  // Auto-open the step-by-step productivity guide the first time a user enters an empty repository section
  useEffect(() => {
    if (!user || store.loadingWorkspace || guideAutoOpenDisabled) return;
    if (section !== 'anatomy' && section !== 'prompts' && section !== 'repository') return;

    const isEmpty =
      section === 'anatomy'
        ? store.anatomies.length === 0
        : section === 'prompts'
          ? store.prompts.length === 0
          : store.references.length === 0 && store.bestPractices.length === 0;

    if (!isEmpty) return;

    const seenKey = `trama_guide_seen_${user.uid}_${section}`;
    try {
      if (window.localStorage.getItem(seenKey) === '1') return;
      window.localStorage.setItem(seenKey, '1');
    } catch {
      return;
    }

    setGuideModal({ open: true, step: section, autoContext: section });
  }, [
    user,
    store.loadingWorkspace,
    section,
    store.anatomies.length,
    store.prompts.length,
    store.references.length,
    store.bestPractices.length,
    guideAutoOpenDisabled,
  ]);

  const openGuide = (step: GuideStepId = 'canvas') => {
    setBoardMenuOpen(false);
    setAccountMenuOpen(false);
    setDrawerOpen(false);
    setGuideModal({ open: true, step, autoContext: null });
  };

  const handleToggleGuideAutoOpenDisabled = (disabled: boolean) => {
    setGuideAutoOpenDisabled(disabled);
    if (!user) return;
    try {
      window.localStorage.setItem(
        `trama_guide_auto_disabled_${user.uid}`,
        disabled ? '1' : '0'
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleExecuteGuideStepAction = (stepId: GuideStepId) => {
    setGuideModal((prev) => ({ ...prev, open: false, autoContext: null }));
    if (stepId === 'canvas' || stepId === 'workflow') {
      setSection('boards');
      return;
    }
    if (stepId === 'anatomy') {
      setSection('anatomy');
      window.setTimeout(() => setCreateAnatomySignal((n) => n + 1), 60);
      return;
    }
    if (stepId === 'prompts') {
      setSection('prompts');
      window.setTimeout(() => setCreatePromptSignal((n) => n + 1), 60);
      return;
    }
    if (stepId === 'repository') {
      setSection('repository');
      window.setTimeout(() => setCreateRepoSignal((n) => n + 1), 60);
    }
  };

  const openUpgrade = (reason?: string) => {
    setBoardMenuOpen(false);
    setAccountMenuOpen(false);
    setDrawerOpen(false);
    setPricingModal({ open: true, reason: reason ?? null });
  };

  // 1. Auth bootstrap loading screen
  if (!authReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a0a0a] text-zinc-300">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-zinc-200" />
          <span>Iniciando Trama...</span>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Miro-Inspired Dark Commercial Landing Page (or Founder Preview)
  if (!user || previewLanding) {
    return (
      <LandingPage
        previewMode={Boolean(user && previewLanding)}
        onExitPreview={() => setPreviewLanding(false)}
      />
    );
  }

  // 2.5 Onboarding de qualificação + escolha de plano (uma única vez)
  if (leadStatus === 'missing') {
    return (
      <OnboardingFlow
        user={user}
        demo={DEMO_MODE}
        onStartCheckout={sub.startCheckout}
        onFinish={() => {
          setLeadStatus('done');
          setSection('home');
          setTourOpen(true);
        }}
      />
    );
  }

  // 3. Authenticated workspace loading
  if (store.loadingWorkspace) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a0a0a] text-zinc-300">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-5 w-5 animate-spin text-zinc-200" />
          <div className="text-sm font-medium text-white">
            Sincronizando workspace no Firebase...
          </div>
          <p className="text-xs text-zinc-500">
            Carregando suas pastas, lousas, anatomias, prompts e referências.
          </p>
        </div>
      </div>
    );
  }

  const hasBoards = store.boards.length > 0;
  // Conta nova sem lousas: um placeholder mantém a interface estável até a primeira lousa ser criada.
  const activeBoard: ClientBoard = store.activeBoard ?? {
    id: 'sem-lousa',
    clientName: 'Nenhuma lousa ainda',
    segment: '',
    objective: '',
    monthlyBudget: '',
    updatedAt: '',
    nodes: [],
    edges: [],
  };
  const activeBoardNotepad = store.boardNotes[activeBoard.id] ?? null;
  const activeBoardHasNotes = Boolean(
    activeBoardNotepad &&
      activeBoardNotepad.pages.some(
        (p) =>
          p.blocks.some((b) => b.text.trim().length > 0) ||
          activeBoardNotepad.pages.length > 1
      )
  );
  const activeFolder = activeBoard.folderId
    ? store.folders.find((f) => f.id === activeBoard.folderId) ?? null
    : null;
  const userInitial = (user.displayName || user.email || 'T').trim().charAt(0).toUpperCase();

  const openNewBoardModal = (folderId?: string, template?: BoardTemplateId) => {
    setBoardMenuOpen(false);
    setDrawerOpen(false);
    if (sub.limits.maxBoards !== null && store.boards.length >= sub.limits.maxBoards) {
      openUpgrade(
        `Você atingiu o limite de ${sub.limits.maxBoards} lousas de clientes do plano ${sub.planDefinition.name}. Faça upgrade para gerenciar até 15 clientes ou lousas ilimitadas.`
      );
      return;
    }
    setNewBoardDefaultFolderId(folderId ?? '');
    setNewBoardDefaultTemplate(template ?? 'whatsapp_funnel');
    setNewBoardOpen(true);
  };

  const handleOpenAiFlowFromHome = () => {
    if (!sub.limits.allowAiFlow) {
      openUpgrade(
        'A IA Lousa ↔ Texto (gerar fluxos completos a partir de texto) está disponível nos planos Pro e Plus.'
      );
      return;
    }
    setSection('boards');
    window.setTimeout(() => {
      setTextFlowSignal({ tab: 'generate', nonce: Date.now() });
    }, 60);
  };

  const handleDuplicateBoard = (boardId: string, clientName: string) => {
    if (sub.limits.maxBoards !== null && store.boards.length >= sub.limits.maxBoards) {
      openUpgrade(
        `Você atingiu o limite de ${sub.limits.maxBoards} lousas de clientes do plano ${sub.planDefinition.name}. Faça upgrade para duplicar e criar novas lousas.`
      );
      return;
    }
    store.duplicateBoard(boardId);
    notify(`Space "${clientName}" duplicado.`);
  };

  const handleOpenPublish = () => {
    if (!hasBoards) {
      notify('Crie sua primeira lousa para poder publicar na Biblioteca.');
      return;
    }
    if (!sub.limits.allowLibrary) {
      openUpgrade('Publicar e duplicar estratégias da Biblioteca está disponível nos planos Pro e Plus.');
      return;
    }
    setPublishOpen(true);
  };

  const handleDuplicateFromLibrary = (item: LibraryItem) => {
    if (sub.limits.maxBoards !== null && store.boards.length >= sub.limits.maxBoards) {
      openUpgrade(
        `Você atingiu o limite de ${sub.limits.maxBoards} lousas do plano ${sub.planDefinition.name}. Faça upgrade para trazer mais estratégias da Biblioteca.`
      );
      return;
    }
    store.importBoard(libraryItemToBoard(item));
    setSection('boards');
    notify(`"${item.title}" duplicada no seu espaço. Ajuste os dados do seu cliente.`);
  };

  const handleCreateFolder = (name: string, color: string) => {
    if (sub.limits.maxFolders !== null && store.folders.length >= sub.limits.maxFolders) {
      openUpgrade(
        `Seu plano ${sub.planDefinition.name} permite até ${sub.limits.maxFolders} ${sub.limits.maxFolders === 1 ? 'pasta' : 'pastas'}. Faça upgrade para criar mais pastas de clientes.`
      );
      return;
    }
    store.createFolder(name, color);
    notify(`Pasta "${name}" criada.`);
  };

  const handleAddNodeGuarded = (node: CanvasNode) => {
    if (activeBoard.nodes.length >= sub.limits.maxNodesPerBoard) {
      openUpgrade(
        `Esta lousa atingiu o limite de ${sub.limits.maxNodesPerBoard} blocos do plano ${sub.planDefinition.name}. Faça upgrade para expandir até 80 ou 120 blocos por lousa.`
      );
      return;
    }
    store.addNode(node);
  };

  const handleAddNodesAndEdgesBatchGuarded = (
    newNodes: CanvasNode[],
    newEdges?: CanvasEdge[]
  ) => {
    if (activeBoard.nodes.length + newNodes.length > sub.limits.maxNodesPerBoard) {
      openUpgrade(
        `Adicionar ${newNodes.length} ${newNodes.length === 1 ? 'bloco' : 'blocos'} ultrapassa o limite de ${sub.limits.maxNodesPerBoard} blocos por lousa do plano ${sub.planDefinition.name}.`
      );
      return;
    }
    store.addNodesAndEdgesBatch(newNodes, newEdges);
  };

  const handleReplaceNodesAndEdgesBatchGuarded = (
    newNodes: CanvasNode[],
    newEdges?: CanvasEdge[]
  ) => {
    if (newNodes.length > sub.limits.maxNodesPerBoard) {
      openUpgrade(
        `Este fluxo possui ${newNodes.length} blocos e ultrapassa o limite de ${sub.limits.maxNodesPerBoard} blocos do plano ${sub.planDefinition.name}.`
      );
      return;
    }
    store.replaceNodesAndEdgesBatch(newNodes, newEdges);
  };

  const handleSaveDiagramTemplateGuarded = (tpl: DiagramTemplate) => {
    if (!sub.limits.allowCustomTemplates) {
      openUpgrade(
        'Salvar modelos personalizados de Funil e Escada de Valor está disponível nos planos Pro e Plus.'
      );
      return;
    }
    store.saveDiagramTemplate(tpl);
  };

  const handleExport = () => {
    if (!sub.limits.allowJsonBackup) {
      openUpgrade(
        'Exportação e restauração de backup completo em JSON estão disponíveis nos planos Pro e Plus.'
      );
      return;
    }
    const json = store.exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trama-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup JSON exportado.');
  };

  const handleTriggerImport = () => {
    if (!sub.limits.allowJsonBackup) {
      openUpgrade(
        'Importar e restaurar backups em JSON está disponível nos planos Pro e Plus.'
      );
      return;
    }
    fileInputRef.current?.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        setBusyWorkspaceOp(true);
        try {
          const ok = await store.importWorkspaceJson(reader.result);
          notify(
            ok
              ? 'Workspace restaurado e salvo no Firebase.'
              : 'Arquivo JSON inválido.'
          );
        } finally {
          setBusyWorkspaceOp(false);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const boardUsagePct =
    sub.limits.maxBoards === null
      ? 0
      : Math.min(100, Math.round((store.boards.length / sub.limits.maxBoards) * 100));
  const nodeUsagePct = Math.min(
    100,
    Math.round((activeBoard.nodes.length / sub.limits.maxNodesPerBoard) * 100)
  );

  const handleSecondaryCreate = () => {
    if (section === 'anatomy') {
      setCreateAnatomySignal((n) => n + 1);
    } else if (section === 'prompts') {
      setCreatePromptSignal((n) => n + 1);
    } else if (section === 'repository') {
      setCreateRepoSignal((n) => n + 1);
    }
  };

  const secondaryCreateLabel =
    section === 'anatomy'
      ? 'Nova Anatomia'
      : section === 'prompts'
        ? 'Novo Prompt'
        : 'Novo Item';

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0a0a0a] text-zinc-100">
      {/* Hidden File Input for JSON Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        onChange={handleImport}
        className="hidden"
      />

      {/* RESPONSIVE TOP HUD WRAPPER (Hidden on Home dashboard which renders its own Miro-style chrome) */}
      {section !== 'home' && (
      <header className="pointer-events-none fixed top-3 right-3 left-3 z-40 flex items-center justify-between gap-2">
        {/* MIRO-STYLE FLOATING TOP-LEFT CAPSULE */}
        <div className="glass-bar pointer-events-auto flex min-w-0 shrink items-center gap-1 rounded-2xl px-1.5 py-1 animate-blur-in">
          <button
            type="button"
            onClick={() => {
              setBoardMenuOpen(false);
              setAccountMenuOpen(false);
              setDrawerOpen(true);
            }}
            title="Menu de pastas, spaces e workspace"
            aria-label="Abrir menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setBoardMenuOpen(false);
              setAccountMenuOpen(false);
              setSection('home');
            }}
            title="Voltar para a Página Inicial"
            className="hidden shrink-0 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.07] sm:inline-flex"
          >
            <TramaLogo className="text-[15px]" markClassName="h-5 w-5" />
          </button>

          <div className="mx-0.5 hidden h-4 w-px shrink-0 bg-white/[0.1] sm:block" />

          {/* Quick Board & Folder Switcher */}
          {section === 'boards' && hasBoards ? (
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setBoardMenuOpen((v) => !v);
                }}
                className="flex max-w-[140px] min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-white/[0.07] sm:max-w-[180px] lg:max-w-[210px] xl:max-w-[260px]"
              >
                {activeFolder && (
                  <span className="hidden shrink-0 items-center gap-1 text-[11px] text-zinc-400 xl:inline-flex">
                    <Folder
                      className="h-3 w-3 shrink-0"
                      style={{ color: activeFolder.color }}
                    />
                    <span className="max-w-[84px] truncate">{activeFolder.name}</span>
                    <span className="text-zinc-600">/</span>
                  </span>
                )}
                <span className="truncate text-xs font-semibold text-zinc-100">
                  {activeBoard.clientName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </button>

              {boardMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setBoardMenuOpen(false)}
                  />
                  <div className="absolute top-full left-0 z-40 mt-2 max-h-[calc(100dvh-80px)] w-80 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#141414]/98 p-2.5 shadow-2xl backdrop-blur-xl">
                    <SpacesFolderTree
                      boards={store.boards}
                      folders={store.folders}
                      activeBoardId={activeBoard.id}
                      isBoardSectionActive
                      compact
                      onSelectBoard={(boardId) => {
                        store.setActiveBoardId(boardId);
                        setBoardMenuOpen(false);
                      }}
                      onRequestNewBoard={openNewBoardModal}
                      onDuplicateBoard={handleDuplicateBoard}
                      onDeleteBoard={(boardId, clientName) => {
                        store.deleteBoard(boardId);
                        notify(`Space "${clientName}" removido.`);
                      }}
                      onMoveBoardToFolder={(boardId, folderId, folderLabel) => {
                        store.moveBoardToFolder(boardId, folderId);
                        notify(`Movido para "${folderLabel}".`);
                      }}
                      onCreateFolder={handleCreateFolder}
                      onUpdateFolder={(folderId, patch) => {
                        store.updateFolder(folderId, patch);
                        notify('Pasta atualizada.');
                      }}
                      onDeleteFolder={(folderId, folderName) => {
                        store.deleteFolder(folderId);
                        notify(`Pasta "${folderName}" removida (spaces mantidos em Sem pasta).`);
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <span className="truncate px-2 text-xs font-semibold text-zinc-200 whitespace-nowrap">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setBoardMenuOpen(false);
              setAccountMenuOpen(false);
              setQuickSwitcherOpen(true);
            }}
            title="Trocar rapidamente de cliente / lousa (Ctrl+K)"
            aria-label="Trocar cliente rapidamente"
            className="ml-0.5 hidden h-7 shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] sm:flex bg-white/[0.03] px-1.5 text-[10.5px] font-medium text-zinc-400 transition-colors hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-zinc-100"
          >
            <Search className="h-3 w-3 shrink-0" />
            <kbd className="hidden font-mono text-[10px] text-zinc-400 md:inline">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* MIRO-STYLE FLOATING TOP-RIGHT CAPSULE */}
        <div className="glass-bar pointer-events-auto flex shrink-0 items-center gap-1 rounded-2xl px-1.5 py-1 animate-blur-in">
          {/* Compact Section Switcher (no celular fica no menu ☰) */}
          <nav className="hidden items-center gap-0.5 md:flex">
            {NAV_ITEMS.map(({ id, shortLabel, label, Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => {
                    setSection(id);
                    setBoardMenuOpen(false);
                  }}
                  className={`flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap xl:px-2.5 ${
                    active
                      ? 'bg-white/[0.1] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                      : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100'
                  }`}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#FFD43B]' : ''}`} />
                  <span className={active ? 'hidden lg:inline' : 'hidden 2xl:inline'}>{shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className="mx-0.5 hidden h-4 w-px shrink-0 bg-white/[0.1] md:block xl:mx-1" />

          {/* Section-specific subtle action */}
          {section === 'boards' && hasBoards ? (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  setBoardMenuOpen(false);
                  setAccountMenuOpen(false);
                  setBoardNotesOpen((v) => !v);
                }}
                title="Abrir página de notas desta lousa (Alt+N)"
                className={`flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap xl:px-2.5 ${
                  boardNotesOpen
                    ? 'bg-[#FFD43B]/20 text-[#FFE8A3]'
                    : activeBoardHasNotes
                      ? 'bg-white/[0.06] text-zinc-100 hover:bg-white/[0.12]'
                      : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <NotebookPen
                  className={`h-3.5 w-3.5 shrink-0 ${
                    boardNotesOpen || activeBoardHasNotes ? 'text-[#FFE08A]' : ''
                  }`}
                />
                <span className="hidden sm:inline">Notas</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setTextFlowSignal({ tab: 'describe', nonce: Date.now() })
                }
                title="Gerar texto completo descrevendo toda a estrutura da lousa"
                className="hidden sm:flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">Descrever</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setTextFlowSignal({ tab: 'generate', nonce: Date.now() })
                }
                title="Criar ou atualizar com prompt, transcrição ou arquivo"
                className="flex h-8 items-center gap-1.5 rounded-lg border border-[#FFD43B]/20 bg-[#FFD43B]/[0.08] px-2 text-xs font-medium text-[#FFF0C2] transition-colors hover:bg-[#FFD43B]/[0.14] whitespace-nowrap xl:px-2.5"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FFD43B]" />
                <span className="hidden xl:inline">Fluxo com IA</span>
              </button>
              <button
                type="button"
                onClick={handleOpenPublish}
                title="Publicar esta estratégia na Biblioteca (sem dados do cliente)"
                className="hidden sm:flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                <Library className="h-3.5 w-3.5 shrink-0 text-gold-400" />
                <span className="hidden xl:inline">Publicar</span>
                {!sub.limits.allowLibrary && <Lock className="h-3 w-3 text-zinc-500" />}
              </button>
              <button
                type="button"
                onClick={() => setExportBoardSignal((n) => n + 1)}
                title="Exportar lousa em PNG ou PDF de alta resolução (Ctrl+Shift+E)"
                className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span className="hidden xl:inline">Exportar</span>
              </button>
              <button
                type="button"
                onClick={() => setAnimateFlow((v) => !v)}
                title={animateFlow ? 'Desativar animação do fluxo' : 'Ativar animação do fluxo'}
                className={`hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  animateFlow
                    ? 'bg-white/[0.11] text-zinc-100'
                    : 'text-zinc-400 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : section === 'library' || section === 'boards' ? null : (
            <button
              type="button"
              onClick={handleSecondaryCreate}
              title={secondaryCreateLabel}
              className="btn-gold inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{secondaryCreateLabel}</span>
            </button>
          )}

          {/* Subtle Upgrade CTA for Free/Pro users (or active Simulation indicator for Founder) */}
          {sub.isFounder && sub.simulatedPlan ? (
            <button
              type="button"
              onClick={() => sub.setSimulatedPlan(null)}
              title="Você está simulando outro plano. Clique para voltar ao seu Plus vitalício."
              className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/15 px-2.5 text-[11px] font-semibold text-gold-100 transition-colors hover:bg-gold-500/25 whitespace-nowrap md:inline-flex"
            >
              Simulando {sub.planDefinition.name} · Sair
            </button>
          ) : sub.effectivePlanId !== 'plus' ? (
            <button
              type="button"
              onClick={() => openUpgrade()}
              title="Conhecer planos Pro e Plus"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#FFD43B]/30 bg-[#FFD43B]/[0.08] px-2.5 text-xs font-semibold text-[#FFE08A] transition-colors hover:bg-[#FFD43B]/[0.16] hover:text-white whitespace-nowrap"
            >
              <Crown className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Upgrade</span>
            </button>
          ) : null}

          {/* User Avatar & Account Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBoardMenuOpen(false);
                setAccountMenuOpen((v) => !v);
              }}
              title={user.displayName || user.email || 'Conta'}
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/[0.14] bg-zinc-800 font-display text-xs font-bold text-zinc-100 transition-colors hover:border-zinc-400"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Usuário'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </button>

            {accountMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setAccountMenuOpen(false)}
                />
                <div className="absolute top-full right-0 z-40 mt-2 max-h-[calc(100dvh-80px)] w-68 max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#141414]/98 p-3 shadow-2xl backdrop-blur-xl">
                  <div className="border-b border-white/[0.07] pb-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate text-xs font-semibold text-white">
                        {user.displayName || 'Conta Google'}
                      </div>
                      <span
                        className={`shrink-0 border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                          sub.effectivePlanId === 'plus'
                            ? 'border-amber-400/35 bg-amber-500/10 text-amber-300'
                            : sub.effectivePlanId === 'pro'
                              ? 'border-gold-400/35 bg-gold-500/10 text-gold-200'
                              : 'border-white/15 bg-white/[0.05] text-zinc-300'
                        }`}
                      >
                        {sub.planDefinition.name}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-zinc-400">{user.email}</div>
                  </div>

                  {/* Compact Live Plan Usage */}
                  <div className="mt-2.5 space-y-2 border-b border-white/[0.07] pb-2.5">
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400">Lousas de clientes</span>
                        <span className="font-mono text-zinc-200 tabular-nums">
                          {formatLimitCount(store.boards.length, sub.limits.maxBoards)}
                        </span>
                      </div>
                      {sub.limits.maxBoards !== null && (
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className={`h-full rounded-full ${
                              boardUsagePct >= 100
                                ? 'bg-rose-400'
                                : boardUsagePct >= 80
                                  ? 'bg-amber-400'
                                  : 'bg-gold-400'
                            }`}
                            style={{ width: `${boardUsagePct}%` }}
                          />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400">Blocos nesta lousa</span>
                        <span className="font-mono text-zinc-200 tabular-nums">
                          {activeBoard.nodes.length} / {sub.limits.maxNodesPerBoard}
                        </span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className={`h-full rounded-full ${
                            nodeUsagePct >= 100
                              ? 'bg-rose-400'
                              : nodeUsagePct >= 80
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                          style={{ width: `${nodeUsagePct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => openUpgrade()}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-white/[0.08]"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-gold-400" />
                      {sub.effectivePlanId === 'plus'
                        ? 'Planos e assinatura'
                        : 'Fazer upgrade de plano'}
                    </button>

                    {sub.isFounder && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setAdminSubsOpen(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/12"
                        >
                          <Crown className="h-3.5 w-3.5 text-amber-400" />
                          Painel de Assinaturas
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setPreviewLanding(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Ver página comercial
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={busyWorkspaceOp}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleExport();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Download className="h-3.5 w-3.5" />
                        Exportar backup JSON
                      </span>
                      {!sub.limits.allowJsonBackup && (
                        <Lock className="h-3 w-3 text-amber-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={busyWorkspaceOp}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        handleTriggerImport();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.07] hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Upload className="h-3.5 w-3.5" />
                        Importar backup JSON
                      </span>
                      {!sub.limits.allowJsonBackup && (
                        <Lock className="h-3 w-3 text-amber-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-400 hover:bg-rose-500/15"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sair da conta
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      )}

      {/* SLIDE-OVER WORKSPACE DRAWER (Only opens when clicking Menu icon) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/65 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-80 max-w-[calc(100vw-24px)] flex-col border-r border-white/[0.09] bg-[#111111] text-zinc-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-5">
              <TramaLogo />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="space-y-0.5 p-3">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSection(id);
                      setDrawerOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-white/[0.1] text-white'
                        : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-zinc-500'}`}
                    />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => openGuide(section === 'anatomy' || section === 'prompts' || section === 'repository' ? section : 'canvas')}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#FFE08A] transition-colors hover:bg-[#FFD43B]/15 hover:text-white"
              >
                <Compass className="h-4 w-4 shrink-0" />
                <span className="truncate">Guia passo a passo</span>
              </button>
            </nav>

            <div className="mt-1 flex flex-1 flex-col overflow-hidden border-t border-white/[0.06] px-3 pt-3">
              <div className="flex-1 overflow-y-auto pb-3">
                <SpacesFolderTree
                  boards={store.boards}
                  folders={store.folders}
                  activeBoardId={activeBoard.id}
                  isBoardSectionActive={section === 'boards'}
                  onSelectBoard={(boardId) => {
                    store.setActiveBoardId(boardId);
                    setSection('boards');
                    setDrawerOpen(false);
                  }}
                  onRequestNewBoard={openNewBoardModal}
                  onDuplicateBoard={handleDuplicateBoard}
                  onDeleteBoard={(boardId, clientName) => {
                    store.deleteBoard(boardId);
                    notify(`Space "${clientName}" removido.`);
                  }}
                  onMoveBoardToFolder={(boardId, folderId, folderLabel) => {
                    store.moveBoardToFolder(boardId, folderId);
                    notify(`Movido para "${folderLabel}".`);
                  }}
                  onCreateFolder={handleCreateFolder}
                  onUpdateFolder={(folderId, patch) => {
                    store.updateFolder(folderId, patch);
                    notify('Pasta atualizada.');
                  }}
                  onDeleteFolder={(folderId, folderName) => {
                    store.deleteFolder(folderId);
                    notify(`Pasta "${folderName}" removida (spaces mantidos em Sem pasta).`);
                  }}
                />
              </div>
            </div>

            {/* Miro-Style Plan & Usage Summary Card in Drawer */}
            <div className="border-t border-white/[0.07] px-3 pt-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#161616] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Crown
                      className={`h-3.5 w-3.5 ${
                        sub.effectivePlanId === 'plus'
                          ? 'text-amber-400'
                          : sub.effectivePlanId === 'pro'
                            ? 'text-gold-400'
                            : 'text-zinc-400'
                      }`}
                    />
                    <span>Plano {sub.planDefinition.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openUpgrade()}
                    className="text-[11px] font-medium text-gold-400 hover:text-gold-200"
                  >
                    {sub.effectivePlanId === 'plus' ? 'Detalhes' : 'Fazer upgrade'}
                  </button>
                </div>

                <div className="mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>Lousas</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {formatLimitCount(store.boards.length, sub.limits.maxBoards)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>Blocos (lousa atual)</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {activeBoard.nodes.length} / {sub.limits.maxNodesPerBoard}
                    </span>
                  </div>
                </div>

                {sub.isFounder && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setAdminSubsOpen(true);
                    }}
                    className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 py-1.5 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/20"
                  >
                    <Crown className="h-3 w-3" />
                    Painel Comercial · Assinaturas
                  </button>
                )}
              </div>
            </div>

            <div className="p-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyWorkspaceOp}
                  onClick={handleExport}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.02] px-2 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar
                </button>
                <button
                  type="button"
                  disabled={busyWorkspaceOp}
                  onClick={handleTriggerImport}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.02] px-2 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Importar
                </button>
              </div>

              <div className="mt-2.5 flex items-center justify-center">
                {resetConfirm ? (
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-zinc-400">Restaurar exemplos?</span>
                    <button
                      type="button"
                      disabled={busyWorkspaceOp}
                      onClick={async () => {
                        setBusyWorkspaceOp(true);
                        try {
                          await store.resetDemoData();
                          setResetConfirm(false);
                          setDrawerOpen(false);
                          notify('Dados iniciais restaurados no Firebase.');
                        } finally {
                          setBusyWorkspaceOp(false);
                        }
                      }}
                      className="font-semibold text-rose-400 hover:underline disabled:opacity-50"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setResetConfirm(false)}
                      className="text-zinc-400 hover:text-white"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyWorkspaceOp}
                    onClick={() => setResetConfirm(true)}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar exemplos
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* MAIN FULL-BLEED VIEWPORT */}
      <main
        className={`h-full w-full overflow-hidden ${
          section !== 'boards' && section !== 'home' ? 'pt-14' : ''
        }`}
      >
        {section === 'home' && (
          <WorkspaceHomeView
            libraryLocked={!sub.limits.allowLibrary}
            userName={user.displayName || 'Estrategista'}
            userEmail={user.email || ''}
            userPhotoUrl={user.photoURL}
            userUid={user.uid}
            boards={store.boards}
            folders={store.folders}
            activeBoardId={activeBoard.id}
            planId={sub.effectivePlanId}
            planDefinition={sub.planDefinition}
            planLimits={sub.limits}
            isFounder={sub.isFounder}
            simulatedPlan={sub.simulatedPlan}
            onSelectBoard={(boardId) => {
              store.setActiveBoardId(boardId);
              setSection('boards');
            }}
            onNavigateSection={(nextSection) => setSection(nextSection)}
            onRequestNewBoard={openNewBoardModal}
            onDuplicateBoard={handleDuplicateBoard}
            onDeleteBoard={(boardId, clientName) => {
              store.deleteBoard(boardId);
              notify(`Space "${clientName}" removido.`);
            }}
            onCreateFolder={handleCreateFolder}
            onOpenQuickSwitcher={() => setQuickSwitcherOpen(true)}
            onOpenAiFlow={handleOpenAiFlowFromHome}
            onOpenPricing={openUpgrade}
            onOpenGuide={() => (hasBoards ? openGuide('canvas') : setTourOpen(true))}
            onOpenAdminPanel={sub.isFounder ? () => setAdminSubsOpen(true) : undefined}
            onPreviewLanding={sub.isFounder ? () => setPreviewLanding(true) : undefined}
            onResetSimulation={() => sub.setSimulatedPlan(null)}
            onLogout={() => void logout()}
          />
        )}

        {section === 'boards' && !hasBoards && (
          <EmptyBoardsState
            onCreate={(template) => openNewBoardModal(undefined, template)}
            onOpenTour={() => setTourOpen(true)}
            onOpenLibrary={() => setSection('library')}
          />
        )}

        {section === 'boards' && hasBoards && (
          <>
            <StrategicCanvas
              board={activeBoard}
              folderName={activeFolder?.name ?? null}
              animateFlow={animateFlow}
              onAddNode={handleAddNodeGuarded}
              onUpdateNode={store.updateNode}
              onDeleteNode={store.deleteNode}
              onUpdateNodesBatch={store.updateNodesBatch}
              onDeleteNodesBatch={store.deleteNodesBatch}
              onAddNodesAndEdgesBatch={handleAddNodesAndEdgesBatchGuarded}
              onReplaceNodesAndEdgesBatch={handleReplaceNodesAndEdgesBatchGuarded}
              onAddEdge={store.addEdge}
              onUpdateEdge={store.updateEdge}
              onUpdateEdgesBatch={store.updateEdgesBatch}
              onDeleteEdge={store.deleteEdge}
              onUndo={store.undoBoard}
              onRedo={store.redoBoard}
              canUndo={store.canUndoBoard}
              canRedo={store.canRedoBoard}
              onBreakHistoryCoalesce={store.breakHistoryCoalesce}
              onViewportChange={store.setBoardViewport}
              onNotify={notify}
              requestAddNodeSignal={addNodeSignal}
              requestTextFlowSignal={textFlowSignal}
              requestExportSignal={exportBoardSignal}
              diagramTemplates={store.diagramTemplates}
              onSaveDiagramTemplate={handleSaveDiagramTemplateGuarded}
              onDeleteDiagramTemplate={store.deleteDiagramTemplate}
              planId={sub.effectivePlanId}
              planLimits={sub.limits}
              onRequestUpgrade={openUpgrade}
            />
            <BoardNotepadOverlay
              open={boardNotesOpen}
              boardId={activeBoard.id}
              boardName={activeBoard.clientName}
              folderName={activeFolder?.name ?? null}
              notepad={activeBoardNotepad}
              saveState={store.noteSaveState}
              onSavePages={store.saveBoardNotepad}
              onFlushSave={store.flushBoardNotepadSave}
              onClose={() => setBoardNotesOpen(false)}
              onNotify={notify}
            />
          </>
        )}

        {section === 'library' && (
          <LibraryView
            demo={DEMO_MODE}
            allowed={sub.limits.allowLibrary}
            currentUserId={user.uid}
            isAdmin={sub.isFounder}
            refreshSignal={libraryRefresh}
            onDuplicate={handleDuplicateFromLibrary}
            onRequestUpgrade={openUpgrade}
            onPublishCurrent={() => {
              setSection('boards');
              handleOpenPublish();
            }}
          />
        )}

        {section === 'anatomy' && (
          <AdAnatomyView
            anatomies={store.anatomies}
            onSave={store.saveAnatomy}
            onDelete={store.deleteAnatomy}
            onNotify={notify}
            createSignal={createAnatomySignal}
            onOpenGuide={() => openGuide('anatomy')}
          />
        )}

        {section === 'prompts' && (
          <PromptsView
            prompts={store.prompts}
            onSave={store.savePrompt}
            onToggleFavorite={store.togglePromptFavorite}
            onDelete={store.deletePrompt}
            onNotify={notify}
            createSignal={createPromptSignal}
            onOpenGuide={() => openGuide('prompts')}
          />
        )}

        {section === 'repository' && (
          <RepositoryView
            references={store.references}
            bestPractices={store.bestPractices}
            onSaveReference={store.saveReference}
            onDeleteReference={store.deleteReference}
            onSaveBestPractice={store.saveBestPractice}
            onDeleteBestPractice={store.deleteBestPractice}
            onNotify={notify}
            createSignal={createRepoSignal}
            onOpenGuide={() => openGuide('repository')}
          />
        )}
      </main>

      <WelcomeTour
        open={tourOpen}
        userName={(user.displayName || '').split(' ')[0]}
        onClose={() => setTourOpen(false)}
        onCreateFirst={() => {
          setTourOpen(false);
          openNewBoardModal(undefined, 'lead_form_funnel');
        }}
      />

      <PublishToLibraryModal
        open={publishOpen}
        board={activeBoard}
        author={{ uid: user.uid, name: user.displayName || (user.email ? user.email.split('@')[0] : 'Gestor') }}
        demo={DEMO_MODE}
        onClose={() => setPublishOpen(false)}
        onPublished={() => {
          setPublishOpen(false);
          setLibraryRefresh((n) => n + 1);
          notify('Estratégia publicada na Biblioteca.');
        }}
      />

      {/* New Client Board Modal */}
      <NewBoardModal
        open={newBoardOpen}
        folders={store.folders}
        defaultFolderId={newBoardDefaultFolderId}
        defaultTemplate={newBoardDefaultTemplate}
        onClose={() => setNewBoardOpen(false)}
        onCreate={(params) => {
          const created = store.createBoard(params);
          setSection('boards');
          notify(`Space "${created.clientName}" criado.`);
        }}
      />

      {/* Quick Client / Space Switcher Modal (Ctrl+K / Cmd+K) */}
      <QuickBoardSwitcher
        open={quickSwitcherOpen}
        boards={store.boards}
        folders={store.folders}
        activeBoardId={activeBoard.id}
        onSelectBoard={(boardId) => {
          store.setActiveBoardId(boardId);
          setSection('boards');
        }}
        onRequestNewBoard={openNewBoardModal}
        onClose={() => setQuickSwitcherOpen(false)}
      />

      {/* Commercial Pricing & Upgrade Modal */}
      <PricingModal
        open={pricingModal.open}
        reason={pricingModal.reason}
        onClose={() => setPricingModal({ open: false, reason: null })}
        currentPlanId={sub.effectivePlanId}
        realPlanId={sub.realPlanId}
        subscription={sub.subscription}
        isFounder={sub.isFounder}
        simulatedPlan={sub.simulatedPlan}
        billingStatus={sub.billingStatus}
        onStartCheckout={sub.startCheckout}
        onOpenBillingPortal={sub.openBillingPortal}
        onOpenAdminPanel={sub.isFounder ? () => setAdminSubsOpen(true) : undefined}
        onResetSimulation={() => sub.setSimulatedPlan(null)}
      />

      {/* Founder-Only Commercial Subscriptions Management Panel */}
      {sub.isFounder && (
        <AdminSubscriptionsModal
          open={adminSubsOpen}
          onClose={() => setAdminSubsOpen(false)}
          demo={DEMO_MODE}
          currentUserId={user.uid}
          allSubscriptions={sub.allSubscriptions}
          loading={sub.loadingAllSubs}
          billingStatus={sub.billingStatus}
          simulatedPlan={sub.simulatedPlan}
          onSetSimulatedPlan={(plan) => {
            sub.setSimulatedPlan(plan);
            notify(
              plan
                ? `Simulando plano ${PLAN_DEFINITIONS[plan].name}.`
                : 'Voltou para sua conta Plus vitalícia.'
            );
          }}
          onRefresh={sub.loadAllSubscriptions}
          onUpdateSubscription={async (targetUid, patch) => {
            const ok = await sub.adminUpdateSubscription(targetUid, patch);
            if (ok) {
              notify(`Plano atualizado para ${PLAN_DEFINITIONS[patch.plan].name}.`);
            } else {
              notify('Não foi possível atualizar o plano deste cliente.');
            }
            return ok;
          }}
        />
      )}

      {/* Interactive Step-by-Step Productivity Guide Modal */}
      <ProductivityGuideModal
        open={guideModal.open}
        initialStep={guideModal.step}
        autoOpenedContext={guideModal.autoContext}
        autoOpenDisabled={guideAutoOpenDisabled}
        onToggleAutoOpenDisabled={handleToggleGuideAutoOpenDisabled}
        onClose={() => setGuideModal((prev) => ({ ...prev, open: false, autoContext: null }))}
        onExecuteStepAction={handleExecuteGuideStepAction}
      />

      {/* Toast Notification (Positioned at top-16 so it never collides with bottom editing toolbar) */}
      {toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/[0.12] bg-[#181818]/95 px-4 py-2 text-xs font-medium text-zinc-100 shadow-2xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
