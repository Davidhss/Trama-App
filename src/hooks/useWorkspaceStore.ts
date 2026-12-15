import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdAnatomy,
  BestPractice,
  BoardNotepad,
  BoardNotePage,
  BoardTemplateId,
  CanvasEdge,
  CanvasNode,
  ClientBoard,
  DiagramTemplate,
  NoteBlock,
  PromptItem,
  SpaceFolder,
  VisualReference,
} from '../types';
import {
  createBoardFromTemplate,
  INITIAL_ANATOMIES,
  INITIAL_BEST_PRACTICES,
  INITIAL_BOARDS,
  INITIAL_PROMPTS,
  INITIAL_REFERENCES,
} from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEMO_MODE, useAuth } from '../context/AuthContext';
import {
  buildAnatomyCreatePayload,
  buildAnatomyUpdatePayload,
  buildBestPracticeCreatePayload,
  buildBestPracticeUpdatePayload,
  buildBoardCreatePayload,
  buildBoardNotepadCreatePayload,
  buildBoardNotepadUpdatePayload,
  buildBoardUpdatePayload,
  buildDiagramTemplateCreatePayload,
  buildDiagramTemplateUpdatePayload,
  buildFolderCreatePayload,
  buildFolderUpdatePayload,
  buildPromptCreatePayload,
  buildPromptUpdatePayload,
  buildReferenceCreatePayload,
  buildReferenceUpdatePayload,
  clampString,
  sanitizeHexColor,
  sanitizeId,
  sanitizeOptionalId,
  sanitizeViewport,
} from '../lib/firestoreSanitize';

interface WorkspaceState {
  boards: ClientBoard[];
  boardNotes: Record<string, BoardNotepad>;
  folders: SpaceFolder[];
  activeBoardId: string;
  anatomies: AdAnatomy[];
  prompts: PromptItem[];
  references: VisualReference[];
  bestPractices: BestPractice[];
  diagramTemplates: DiagramTemplate[];
}

const EMPTY_STATE: WorkspaceState = {
  boards: [],
  boardNotes: {},
  folders: [],
  activeBoardId: '',
  anatomies: [],
  prompts: [],
  references: [],
  bestPractices: [],
  diagramTemplates: [],
};

function sortByCreatedOrDate<T extends { id: string }>(
  items: { data: T; createdMs: number }[]
): T[] {
  return [...items]
    .sort((a, b) => {
      if (b.createdMs !== a.createdMs) return b.createdMs - a.createdMs;
      return a.data.id.localeCompare(b.data.id);
    })
    .map((entry) => entry.data);
}

function extractCreatedMs(raw: Record<string, unknown>): number {
  const ts = raw.createdAt as { toMillis?: () => number } | undefined;
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return 0;
}

function mapDocToFolder(id: string, raw: Record<string, unknown>): SpaceFolder {
  return {
    id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Pasta',
    color: sanitizeHexColor(typeof raw.color === 'string' ? raw.color : undefined, '#71717a'),
  };
}

function mapDocToBoard(id: string, raw: Record<string, unknown>): ClientBoard {
  return {
    id,
    clientName: typeof raw.clientName === 'string' ? raw.clientName : 'Cliente',
    segment: typeof raw.segment === 'string' ? raw.segment : '',
    objective: typeof raw.objective === 'string' ? raw.objective : '',
    monthlyBudget: typeof raw.monthlyBudget === 'string' ? raw.monthlyBudget : '',
    folderId:
      typeof raw.folderId === 'string' && raw.folderId.trim() ? raw.folderId.trim() : undefined,
    updatedAt: typeof raw.updatedAtDate === 'string' ? raw.updatedAtDate : '',
    nodes: Array.isArray(raw.nodes) ? (raw.nodes as CanvasNode[]) : [],
    edges: Array.isArray(raw.edges) ? (raw.edges as CanvasEdge[]) : [],
    viewport: sanitizeViewport(raw.viewport as { x: number; y: number; zoom: number } | undefined),
  };
}

function mapDocToBoardNotepad(id: string, raw: Record<string, unknown>): BoardNotepad {
  const rawPages = Array.isArray(raw.pages) ? (raw.pages as Record<string, unknown>[]) : [];
  const pages: BoardNotePage[] = rawPages.map((p, idx) => ({
    id: typeof p.id === 'string' && p.id.trim() ? p.id : `page-${idx}`,
    title: typeof p.title === 'string' ? p.title : '',
    blocks: Array.isArray(p.blocks) ? (p.blocks as NoteBlock[]) : [],
    updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : '',
  }));
  return {
    boardId: typeof raw.boardId === 'string' && raw.boardId.trim() ? raw.boardId : id,
    pages,
    updatedAt: typeof raw.updatedAtDate === 'string' ? raw.updatedAtDate : '',
  };
}

function mapDocToAnatomy(id: string, raw: Record<string, unknown>): AdAnatomy {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Anatomia',
    format: (raw.format as AdAnatomy['format']) ?? 'Vídeo Curto (9:16)',
    channel: typeof raw.channel === 'string' ? raw.channel : '',
    funnelStage: typeof raw.funnelStage === 'string' ? raw.funnelStage : '',
    benchmarkCtr: typeof raw.benchmarkCtr === 'string' ? raw.benchmarkCtr : '',
    benchmarkHookRate: typeof raw.benchmarkHookRate === 'string' ? raw.benchmarkHookRate : '',
    benchmarkRoas: typeof raw.benchmarkRoas === 'string' ? raw.benchmarkRoas : '',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    previewImage: typeof raw.previewImage === 'string' ? raw.previewImage : undefined,
    blocks: Array.isArray(raw.blocks) ? (raw.blocks as AdAnatomy['blocks']) : [],
    updatedAt: typeof raw.updatedAtDate === 'string' ? raw.updatedAtDate : '',
  };
}

function mapDocToPrompt(id: string, raw: Record<string, unknown>): PromptItem {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Prompt',
    category: (raw.category as PromptItem['category']) ?? 'Copy de Anúncio',
    description: typeof raw.description === 'string' ? raw.description : '',
    template: typeof raw.template === 'string' ? raw.template : '',
    recommendedModel: typeof raw.recommendedModel === 'string' ? raw.recommendedModel : '',
    favorite: Boolean(raw.favorite),
    updatedAt: typeof raw.updatedAtDate === 'string' ? raw.updatedAtDate : '',
  };
}

function mapDocToReference(id: string, raw: Record<string, unknown>): VisualReference {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Referência',
    brand: typeof raw.brand === 'string' ? raw.brand : '',
    channel: (raw.channel as VisualReference['channel']) ?? 'Meta Ads',
    format: typeof raw.format === 'string' ? raw.format : '',
    angle: typeof raw.angle === 'string' ? raw.angle : '',
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl : '',
    whyItConverts: typeof raw.whyItConverts === 'string' ? raw.whyItConverts : '',
    keyTakeaways: Array.isArray(raw.keyTakeaways) ? (raw.keyTakeaways as string[]) : [],
    savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '',
  };
}

function mapDocToBestPractice(id: string, raw: Record<string, unknown>): BestPractice {
  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : 'Playbook',
    category: (raw.category as BestPractice['category']) ?? 'Criativos',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    steps: Array.isArray(raw.steps) ? (raw.steps as BestPractice['steps']) : [],
    updatedAt: typeof raw.updatedAtDate === 'string' ? raw.updatedAtDate : '',
  };
}

function mapDocToDiagramTemplate(id: string, raw: Record<string, unknown>): DiagramTemplate {
  return {
    id,
    kind: raw.kind === 'value_ladder' ? 'value_ladder' : 'sales_funnel',
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Meu Modelo',
    title: typeof raw.title === 'string' ? raw.title : '',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
    funnelStages: Array.isArray(raw.funnelStages)
      ? (raw.funnelStages as DiagramTemplate['funnelStages'])
      : [],
    valueLadderSteps: Array.isArray(raw.valueLadderSteps)
      ? (raw.valueLadderSteps as DiagramTemplate['valueLadderSteps'])
      : [],
    continuityOffer:
      raw.continuityOffer && typeof raw.continuityOffer === 'object'
        ? (raw.continuityOffer as DiagramTemplate['continuityOffer'])
        : undefined,
    xAxisLabel: typeof raw.xAxisLabel === 'string' ? raw.xAxisLabel : '',
    yAxisLabel: typeof raw.yAxisLabel === 'string' ? raw.yAxisLabel : '',
  };
}

async function commitBatchedOps(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      op(batch);
    }
    await batch.commit();
  }
}

interface BoardSnapshot {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

interface BoardHistoryEntry {
  past: BoardSnapshot[];
  future: BoardSnapshot[];
  lastCoalesceKey: string | null;
  lastCoalesceAt: number;
}

const MAX_BOARD_HISTORY = 60;
const COALESCE_WINDOW_MS = 650;

function cloneBoardSnapshot(board: ClientBoard): BoardSnapshot {
  return {
    nodes: JSON.parse(JSON.stringify(board.nodes)) as CanvasNode[],
    edges: JSON.parse(JSON.stringify(board.edges)) as CanvasEdge[],
  };
}

export function useWorkspaceStore() {
  const { user, authReady } = useAuth();
  const [state, setState] = useState<WorkspaceState>(EMPTY_STATE);
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [, setHistoryTick] = useState(0);

  const stateRef = useRef<WorkspaceState>(state);
  stateRef.current = state;

  const boardHistoryRef = useRef<Record<string, BoardHistoryEntry>>({});

  const pendingBoardTimersRef = useRef<Record<string, number>>({});
  const pendingViewportTimersRef = useRef<Record<string, number>>({});
  const pendingBoardPayloadRef = useRef<Record<string, ClientBoard>>({});
  const pendingNoteTimersRef = useRef<Record<string, number>>({});
  const pendingNotePayloadRef = useRef<Record<string, BoardNotepad>>({});
  const persistedBoardNoteIdsRef = useRef<Set<string>>(new Set());
  const [noteSaveState, setNoteSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  if (fatalError) {
    throw fatalError;
  }

  const reportError = useCallback(
    (err: unknown, operationType: OperationType, path: string | null) => {
      if (DEMO_MODE) return;
      try {
        handleFirestoreError(err, operationType, path);
      } catch (wrapped) {
        setFatalError(wrapped as Error);
      }
    },
    []
  );

  const clearPendingTimers = useCallback(() => {
    Object.values(pendingBoardTimersRef.current).forEach((t) => window.clearTimeout(t));
    Object.values(pendingViewportTimersRef.current).forEach((t) => window.clearTimeout(t));
    Object.values(pendingNoteTimersRef.current).forEach((t) => window.clearTimeout(t));
    pendingBoardTimersRef.current = {};
    pendingViewportTimersRef.current = {};
    pendingBoardPayloadRef.current = {};
    pendingNoteTimersRef.current = {};
    pendingNotePayloadRef.current = {};
    persistedBoardNoteIdsRef.current = new Set();
    setNoteSaveState('idle');
  }, []);

  // Real-time Firestore synchronization & automatic first-login seeding
  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!user) {
      clearPendingTimers();
      setState(EMPTY_STATE);
      setLoadingWorkspace(false);
      return;
    }

    if (DEMO_MODE) {
      // ?vazio simula uma conta nova (sem lousas) para testar o primeiro acesso
      const fresh = new URLSearchParams(window.location.search).has('vazio');
      setState({
        ...EMPTY_STATE,
        boards: fresh ? [] : (JSON.parse(JSON.stringify(INITIAL_BOARDS)) as ClientBoard[]),
        activeBoardId: fresh ? '' : INITIAL_BOARDS[0].id,
      });
      setLoadingWorkspace(false);
      return;
    }

    const uid = user.uid;
    let cancelled = false;
    const unsubs: (() => void)[] = [];

    setLoadingWorkspace(true);

    const bootstrapAndSubscribe = async () => {
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);

      try {
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          reportError(err, OperationType.GET, userPath);
          return;
        }

        if (cancelled) return;

        const displayName = clampString(
          user.displayName || user.email?.split('@')[0] || 'Usuário',
          120,
          'Usuário'
        );

        // Master Gate: ensure /users/{uid} exists before any subcollection write
        if (!userSnap.exists()) {
          try {
            await setDoc(userRef, {
              ownerId: uid,
              displayName,
              activeBoardId: '',
              // Conta nova começa vazia: o onboarding + tour guiam a criação da primeira lousa.
              seeded: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            reportError(err, OperationType.CREATE, userPath);
            return;
          }
        }

        if (cancelled) return;

        // Contas antigas que ficaram com seed incompleto apenas são marcadas como prontas (sem lousas de exemplo).
        const needsSeed = userSnap.exists() && userSnap.data()?.seeded !== true;

        if (needsSeed) {
          const seedOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

          // Seed only starter boards; repository sections (Anatomias, Prompts, Referências & Playbooks)
          // intentionally start empty so users build their own library guided by the step-by-step modal.
          try {
            if (seedOps.length) await commitBatchedOps(seedOps);
            await updateDoc(userRef, {
              seeded: true,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            reportError(err, OperationType.WRITE, userPath);
            return;
          }
        }

        if (cancelled) return;

        const readyFlags = {
          user: false,
          folders: false,
          boards: false,
          boardNotes: false,
          anatomies: false,
          prompts: false,
          references: false,
          bestPractices: false,
          diagramTemplates: false,
        };

        const checkReady = () => {
          if (
            !cancelled &&
            readyFlags.user &&
            readyFlags.folders &&
            readyFlags.boards &&
            readyFlags.boardNotes &&
            readyFlags.anatomies &&
            readyFlags.prompts &&
            readyFlags.references &&
            readyFlags.bestPractices &&
            readyFlags.diagramTemplates
          ) {
            setLoadingWorkspace(false);
          }
        };

        // 1. Workspace root doc
        unsubs.push(
          onSnapshot(
            userRef,
            (snap) => {
              const data = snap.data();
              if (data && typeof data.activeBoardId === 'string') {
                setState((prev) => ({
                  ...prev,
                  activeBoardId: data.activeBoardId,
                }));
              }
              readyFlags.user = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.GET, userPath)
          )
        );

        // 1b. Folders subcollection
        const foldersPath = `users/${uid}/folders`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'folders'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToFolder(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, folders: mapped }));
              readyFlags.folders = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, foldersPath)
          )
        );

        // 2. Boards subcollection (ownerId filter required by security rules)
        const boardsPath = `users/${uid}/boards`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'boards'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToBoard(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );

              setState((prev) => {
                const mergedBoards = mapped.map((remoteBoard) => {
                  const hasPendingEdit =
                    Boolean(pendingBoardTimersRef.current[remoteBoard.id]) ||
                    Boolean(pendingViewportTimersRef.current[remoteBoard.id]);
                  if (hasPendingEdit) {
                    const localMatch = prev.boards.find((b) => b.id === remoteBoard.id);
                    if (localMatch) return localMatch;
                  }
                  return remoteBoard;
                });

                const nextActiveId =
                  prev.activeBoardId && mergedBoards.some((b) => b.id === prev.activeBoardId)
                    ? prev.activeBoardId
                    : mergedBoards[0]?.id ?? '';

                return {
                  ...prev,
                  boards: mergedBoards,
                  activeBoardId: nextActiveId,
                };
              });

              readyFlags.boards = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, boardsPath)
          )
        );

        // 2b. Board Notepads subcollection (1-to-1 with each client board)
        const boardNotesPath = `users/${uid}/boardNotes`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'boardNotes'), where('ownerId', '==', uid)),
            (snap) => {
              const nextRemoteIds = new Set<string>();
              const remoteMap: Record<string, BoardNotepad> = {};
              snap.docs.forEach((d) => {
                nextRemoteIds.add(d.id);
                remoteMap[d.id] = mapDocToBoardNotepad(d.id, d.data() as Record<string, unknown>);
              });
              persistedBoardNoteIdsRef.current = nextRemoteIds;

              setState((prev) => {
                const merged: Record<string, BoardNotepad> = { ...remoteMap };
                for (const [bId, pendingPayload] of Object.entries(pendingNotePayloadRef.current)) {
                  merged[bId] = pendingPayload;
                }
                return {
                  ...prev,
                  boardNotes: merged,
                };
              });

              readyFlags.boardNotes = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, boardNotesPath)
          )
        );

        // 3. Anatomies subcollection
        const anatomiesPath = `users/${uid}/anatomies`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'anatomies'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToAnatomy(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, anatomies: mapped }));
              readyFlags.anatomies = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, anatomiesPath)
          )
        );

        // 4. Prompts subcollection
        const promptsPath = `users/${uid}/prompts`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'prompts'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToPrompt(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, prompts: mapped }));
              readyFlags.prompts = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, promptsPath)
          )
        );

        // 5. Visual References subcollection
        const refsPath = `users/${uid}/references`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'references'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToReference(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, references: mapped }));
              readyFlags.references = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, refsPath)
          )
        );

        // 6. Best Practices subcollection
        const bpPath = `users/${uid}/bestPractices`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'bestPractices'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToBestPractice(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, bestPractices: mapped }));
              readyFlags.bestPractices = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, bpPath)
          )
        );

        // 7. Custom Diagram Templates subcollection
        const dtplPath = `users/${uid}/diagramTemplates`;
        unsubs.push(
          onSnapshot(
            query(collection(db, 'users', uid, 'diagramTemplates'), where('ownerId', '==', uid)),
            (snap) => {
              const mapped = sortByCreatedOrDate(
                snap.docs.map((d) => {
                  const raw = d.data() as Record<string, unknown>;
                  return {
                    data: mapDocToDiagramTemplate(d.id, raw),
                    createdMs: extractCreatedMs(raw),
                  };
                })
              );
              setState((prev) => ({ ...prev, diagramTemplates: mapped }));
              readyFlags.diagramTemplates = true;
              checkReady();
            },
            (err) => reportError(err, OperationType.LIST, dtplPath)
          )
        );
      } catch (err) {
        reportError(err, OperationType.GET, userPath);
      }
    };

    void bootstrapAndSubscribe();

    return () => {
      cancelled = true;
      unsubs.forEach((fn) => fn());
      clearPendingTimers();
    };
  }, [authReady, user?.uid, clearPendingTimers, reportError]);

  const activeBoard: ClientBoard | null =
    state.boards.find((b) => b.id === state.activeBoardId) ?? state.boards[0] ?? null;

  const setActiveBoardId = useCallback(
    (id: string) => {
      const cleanId = sanitizeId(id, 'board');
      setState((prev) => ({ ...prev, activeBoardId: cleanId }));
      if (!user) return;
      const path = `users/${user.uid}`;
      void updateDoc(doc(db, 'users', user.uid), {
        activeBoardId: cleanId,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [user, reportError]
  );

  const scheduleBoardSave = useCallback(
    (board: ClientBoard) => {
      if (!user) return;
      const uid = user.uid;
      const boardId = board.id;

      pendingBoardPayloadRef.current[boardId] = board;

      if (pendingViewportTimersRef.current[boardId]) {
        window.clearTimeout(pendingViewportTimersRef.current[boardId]);
        delete pendingViewportTimersRef.current[boardId];
      }

      if (pendingBoardTimersRef.current[boardId]) {
        window.clearTimeout(pendingBoardTimersRef.current[boardId]);
      }

      pendingBoardTimersRef.current[boardId] = window.setTimeout(() => {
        const latest = pendingBoardPayloadRef.current[boardId];
        delete pendingBoardTimersRef.current[boardId];
        delete pendingBoardPayloadRef.current[boardId];
        if (!latest) return;

        const path = `users/${uid}/boards/${boardId}`;
        void updateDoc(
          doc(db, 'users', uid, 'boards', boardId),
          buildBoardUpdatePayload(latest)
        ).catch((err) => reportError(err, OperationType.UPDATE, path));
      }, 420);
    },
    [user, reportError]
  );

  const writeBoardNotepadNow = useCallback(
    (boardId: string, notepad: BoardNotepad) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/boardNotes/${boardId}`;
      const docRef = doc(db, 'users', uid, 'boardNotes', boardId);
      const alreadyPersisted = persistedBoardNoteIdsRef.current.has(boardId);

      setNoteSaveState('saving');
      if (alreadyPersisted) {
        void updateDoc(docRef, buildBoardNotepadUpdatePayload(notepad))
          .then(() => setNoteSaveState('saved'))
          .catch((err) => reportError(err, OperationType.UPDATE, path));
      } else {
        persistedBoardNoteIdsRef.current.add(boardId);
        void setDoc(docRef, buildBoardNotepadCreatePayload(notepad, uid))
          .then(() => setNoteSaveState('saved'))
          .catch((err) => {
            persistedBoardNoteIdsRef.current.delete(boardId);
            reportError(err, OperationType.CREATE, path);
          });
      }
    },
    [user, reportError]
  );

  const flushBoardNotepadSave = useCallback(
    (boardId?: string) => {
      const targetIds = boardId
        ? [boardId]
        : Object.keys(pendingNotePayloadRef.current);
      for (const id of targetIds) {
        if (pendingNoteTimersRef.current[id]) {
          window.clearTimeout(pendingNoteTimersRef.current[id]);
          delete pendingNoteTimersRef.current[id];
        }
        const latest = pendingNotePayloadRef.current[id];
        delete pendingNotePayloadRef.current[id];
        if (latest) {
          writeBoardNotepadNow(id, latest);
        }
      }
    },
    [writeBoardNotepadNow]
  );

  const saveBoardNotepad = useCallback(
    (boardId: string, pages: BoardNotePage[], options?: { immediate?: boolean }) => {
      const cleanBoardId = sanitizeId(boardId, 'board');
      const today = new Date().toISOString().slice(0, 10);
      const nextNotepad: BoardNotepad = {
        boardId: cleanBoardId,
        pages,
        updatedAt: today,
      };

      setState((prev) => ({
        ...prev,
        boardNotes: {
          ...prev.boardNotes,
          [cleanBoardId]: nextNotepad,
        },
      }));

      if (!user) return;

      if (pendingNoteTimersRef.current[cleanBoardId]) {
        window.clearTimeout(pendingNoteTimersRef.current[cleanBoardId]);
        delete pendingNoteTimersRef.current[cleanBoardId];
      }

      if (options?.immediate) {
        delete pendingNotePayloadRef.current[cleanBoardId];
        writeBoardNotepadNow(cleanBoardId, nextNotepad);
        return;
      }

      pendingNotePayloadRef.current[cleanBoardId] = nextNotepad;
      setNoteSaveState('saving');
      pendingNoteTimersRef.current[cleanBoardId] = window.setTimeout(() => {
        const latest = pendingNotePayloadRef.current[cleanBoardId];
        delete pendingNoteTimersRef.current[cleanBoardId];
        delete pendingNotePayloadRef.current[cleanBoardId];
        if (!latest) return;
        writeBoardNotepadNow(cleanBoardId, latest);
      }, 1100);
    },
    [user, writeBoardNotepadNow]
  );

  const getBoardHistory = useCallback((boardId: string): BoardHistoryEntry => {
    if (!boardHistoryRef.current[boardId]) {
      boardHistoryRef.current[boardId] = {
        past: [],
        future: [],
        lastCoalesceKey: null,
        lastCoalesceAt: 0,
      };
    }
    return boardHistoryRef.current[boardId];
  }, []);

  const breakHistoryCoalesce = useCallback(() => {
    const targetId = stateRef.current.activeBoardId || stateRef.current.boards[0]?.id;
    if (!targetId) return;
    const hist = boardHistoryRef.current[targetId];
    if (hist) {
      hist.lastCoalesceKey = null;
      hist.lastCoalesceAt = 0;
    }
  }, []);

  const updateActiveBoard = useCallback(
    (
      updater: (board: ClientBoard) => ClientBoard,
      options?: { historyMode?: 'push' | 'coalesce' | 'skip'; coalesceKey?: string }
    ) => {
      const prev = stateRef.current;
      const targetId = prev.activeBoardId || prev.boards[0]?.id;
      if (!targetId) return;

      const today = new Date().toISOString().slice(0, 10);
      const historyMode = options?.historyMode ?? 'push';
      const coalesceKey = options?.coalesceKey ?? null;

      let updatedTarget: ClientBoard | null = null;
      let previousTarget: ClientBoard | null = null;

      const nextBoards = prev.boards.map((b) => {
        if (b.id !== targetId) return b;
        previousTarget = b;
        const nextBoard = updater(b);
        if (nextBoard === b) return b;
        updatedTarget = { ...nextBoard, updatedAt: today };
        return updatedTarget;
      });

      if (!updatedTarget || !previousTarget) return;

      const nextState: WorkspaceState = { ...prev, boards: nextBoards };
      stateRef.current = nextState;
      setState(nextState);

      if (historyMode !== 'skip') {
        const hist = getBoardHistory(targetId);
        const now = Date.now();
        const shouldCoalesce =
          historyMode === 'coalesce' &&
          coalesceKey !== null &&
          hist.lastCoalesceKey === coalesceKey &&
          now - hist.lastCoalesceAt < COALESCE_WINDOW_MS;

        if (!shouldCoalesce) {
          hist.past.push(cloneBoardSnapshot(previousTarget));
          if (hist.past.length > MAX_BOARD_HISTORY) {
            hist.past.shift();
          }
          hist.future = [];
        }

        hist.lastCoalesceKey = historyMode === 'coalesce' ? coalesceKey : null;
        hist.lastCoalesceAt = now;
        setHistoryTick((t) => t + 1);
      }

      scheduleBoardSave(updatedTarget);
    },
    [scheduleBoardSave, getBoardHistory]
  );

  const undoBoard = useCallback((): boolean => {
    const currentState = stateRef.current;
    const targetId = currentState.activeBoardId || currentState.boards[0]?.id;
    if (!targetId) return false;

    const hist = boardHistoryRef.current[targetId];
    if (!hist || hist.past.length === 0) return false;

    const currentBoard = currentState.boards.find((b) => b.id === targetId);
    if (!currentBoard) return false;

    const previousSnap = hist.past.pop()!;
    hist.future.push(cloneBoardSnapshot(currentBoard));
    if (hist.future.length > MAX_BOARD_HISTORY) {
      hist.future.shift();
    }
    hist.lastCoalesceKey = null;
    hist.lastCoalesceAt = 0;

    const today = new Date().toISOString().slice(0, 10);
    const restoredBoard: ClientBoard = {
      ...currentBoard,
      nodes: JSON.parse(JSON.stringify(previousSnap.nodes)) as CanvasNode[],
      edges: JSON.parse(JSON.stringify(previousSnap.edges)) as CanvasEdge[],
      updatedAt: today,
    };

    setState((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === targetId ? restoredBoard : b)),
    }));
    scheduleBoardSave(restoredBoard);
    setHistoryTick((t) => t + 1);
    return true;
  }, [scheduleBoardSave]);

  const redoBoard = useCallback((): boolean => {
    const currentState = stateRef.current;
    const targetId = currentState.activeBoardId || currentState.boards[0]?.id;
    if (!targetId) return false;

    const hist = boardHistoryRef.current[targetId];
    if (!hist || hist.future.length === 0) return false;

    const currentBoard = currentState.boards.find((b) => b.id === targetId);
    if (!currentBoard) return false;

    const nextSnap = hist.future.pop()!;
    hist.past.push(cloneBoardSnapshot(currentBoard));
    if (hist.past.length > MAX_BOARD_HISTORY) {
      hist.past.shift();
    }
    hist.lastCoalesceKey = null;
    hist.lastCoalesceAt = 0;

    const today = new Date().toISOString().slice(0, 10);
    const restoredBoard: ClientBoard = {
      ...currentBoard,
      nodes: JSON.parse(JSON.stringify(nextSnap.nodes)) as CanvasNode[],
      edges: JSON.parse(JSON.stringify(nextSnap.edges)) as CanvasEdge[],
      updatedAt: today,
    };

    setState((prev) => ({
      ...prev,
      boards: prev.boards.map((b) => (b.id === targetId ? restoredBoard : b)),
    }));
    scheduleBoardSave(restoredBoard);
    setHistoryTick((t) => t + 1);
    return true;
  }, [scheduleBoardSave]);

  const createBoard = useCallback(
    (params: {
      clientName: string;
      segment: string;
      objective: string;
      monthlyBudget: string;
      template: BoardTemplateId;
      folderId?: string;
    }) => {
      const rawNext = createBoardFromTemplate(params);
      const cleanFolderId = sanitizeOptionalId(params.folderId);
      const next: ClientBoard = {
        ...rawNext,
        id: sanitizeId(rawNext.id, 'board'),
        folderId: cleanFolderId || undefined,
      };

      setState((prev) => ({
        ...prev,
        boards: [next, ...prev.boards],
        activeBoardId: next.id,
      }));

      if (user) {
        const uid = user.uid;
        const boardPath = `users/${uid}/boards/${next.id}`;
        const userPath = `users/${uid}`;
        const payload = buildBoardCreatePayload(next, uid);
        void setDoc(doc(db, 'users', uid, 'boards', next.id), payload)
          .then(() =>
            updateDoc(doc(db, 'users', uid), {
              activeBoardId: next.id,
              updatedAt: serverTimestamp(),
            }).catch((err) => reportError(err, OperationType.UPDATE, userPath))
          )
          .catch((err) => reportError(err, OperationType.CREATE, boardPath));
      }

      return next;
    },
    [user, reportError]
  );

  const duplicateBoard = useCallback(
    (boardId: string) => {
      const source = stateRef.current.boards.find((b) => b.id === boardId);
      if (!source) return;

      const copy: ClientBoard = {
        ...JSON.parse(JSON.stringify(source)),
        id: sanitizeId(`board-${Date.now()}`, 'board'),
        clientName: `${source.clientName} (Cópia)`,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      const sourceNotes = stateRef.current.boardNotes[boardId];
      const copiedNotes: BoardNotepad | null = sourceNotes
        ? {
            boardId: copy.id,
            pages: JSON.parse(JSON.stringify(sourceNotes.pages)) as BoardNotePage[],
            updatedAt: copy.updatedAt,
          }
        : null;

      setState((prev) => ({
        ...prev,
        boards: [copy, ...prev.boards],
        boardNotes: copiedNotes
          ? { ...prev.boardNotes, [copy.id]: copiedNotes }
          : prev.boardNotes,
        activeBoardId: copy.id,
      }));

      if (user) {
        const uid = user.uid;
        const boardPath = `users/${uid}/boards/${copy.id}`;
        const userPath = `users/${uid}`;
        const payload = buildBoardCreatePayload(copy, uid);
        void setDoc(doc(db, 'users', uid, 'boards', copy.id), payload)
          .then(() => {
            if (copiedNotes) {
              const notePath = `users/${uid}/boardNotes/${copy.id}`;
              persistedBoardNoteIdsRef.current.add(copy.id);
              void setDoc(
                doc(db, 'users', uid, 'boardNotes', copy.id),
                buildBoardNotepadCreatePayload(copiedNotes, uid)
              ).catch((err) => reportError(err, OperationType.CREATE, notePath));
            }
            return updateDoc(doc(db, 'users', uid), {
              activeBoardId: copy.id,
              updatedAt: serverTimestamp(),
            }).catch((err) => reportError(err, OperationType.UPDATE, userPath));
          })
          .catch((err) => reportError(err, OperationType.CREATE, boardPath));
      }
    },
    [user, reportError]
  );

  /** Adiciona ao espaço do usuário uma lousa pronta (ex.: duplicada da Biblioteca). */
  const importBoard = useCallback(
    (board: ClientBoard) => {
      const next: ClientBoard = {
        ...JSON.parse(JSON.stringify(board)),
        id: sanitizeId(`board-${Date.now()}`, 'board'),
        folderId: undefined,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      setState((prev) => ({
        ...prev,
        boards: [next, ...prev.boards],
        activeBoardId: next.id,
      }));

      if (user) {
        const uid = user.uid;
        const boardPath = `users/${uid}/boards/${next.id}`;
        const userPath = `users/${uid}`;
        void setDoc(doc(db, 'users', uid, 'boards', next.id), buildBoardCreatePayload(next, uid))
          .then(() =>
            updateDoc(doc(db, 'users', uid), {
              activeBoardId: next.id,
              updatedAt: serverTimestamp(),
            }).catch((err) => reportError(err, OperationType.UPDATE, userPath))
          )
          .catch((err) => reportError(err, OperationType.CREATE, boardPath));
      }
      return next;
    },
    [user, reportError]
  );

  const deleteBoard = useCallback(
    (boardId: string) => {
      const current = stateRef.current;
      if (!current.boards.some((b) => b.id === boardId)) return;

      if (pendingBoardTimersRef.current[boardId]) {
        window.clearTimeout(pendingBoardTimersRef.current[boardId]);
        delete pendingBoardTimersRef.current[boardId];
        delete pendingBoardPayloadRef.current[boardId];
      }
      if (pendingViewportTimersRef.current[boardId]) {
        window.clearTimeout(pendingViewportTimersRef.current[boardId]);
        delete pendingViewportTimersRef.current[boardId];
      }
      if (pendingNoteTimersRef.current[boardId]) {
        window.clearTimeout(pendingNoteTimersRef.current[boardId]);
        delete pendingNoteTimersRef.current[boardId];
        delete pendingNotePayloadRef.current[boardId];
      }

      const remaining = current.boards.filter((b) => b.id !== boardId);
      const nextActiveId =
        current.activeBoardId === boardId ? remaining[0]?.id ?? '' : current.activeBoardId;
      const hadPersistedNote = persistedBoardNoteIdsRef.current.has(boardId);

      setState((prev) => {
        const nextBoardNotes = { ...prev.boardNotes };
        delete nextBoardNotes[boardId];
        return {
          ...prev,
          boards: prev.boards.filter((b) => b.id !== boardId),
          boardNotes: nextBoardNotes,
          activeBoardId: nextActiveId,
        };
      });

      if (user) {
        const uid = user.uid;
        const boardPath = `users/${uid}/boards/${boardId}`;
        void deleteDoc(doc(db, 'users', uid, 'boards', boardId)).catch((err) =>
          reportError(err, OperationType.DELETE, boardPath)
        );
        if (hadPersistedNote) {
          persistedBoardNoteIdsRef.current.delete(boardId);
          const notePath = `users/${uid}/boardNotes/${boardId}`;
          void deleteDoc(doc(db, 'users', uid, 'boardNotes', boardId)).catch((err) =>
            reportError(err, OperationType.DELETE, notePath)
          );
        }
        if (current.activeBoardId === boardId) {
          const userPath = `users/${uid}`;
          void updateDoc(doc(db, 'users', uid), {
            activeBoardId: nextActiveId,
            updatedAt: serverTimestamp(),
          }).catch((err) => reportError(err, OperationType.UPDATE, userPath));
        }
      }
    },
    [user, reportError]
  );

  // Space Folders CRUD
  const createFolder = useCallback(
    (name: string, color = '#71717a'): SpaceFolder => {
      const folder: SpaceFolder = {
        id: sanitizeId(`folder-${Date.now()}`, 'folder'),
        name: clampString(name, 80, 'Nova Pasta').trim() || 'Nova Pasta',
        color: sanitizeHexColor(color, '#71717a'),
      };

      setState((prev) => ({
        ...prev,
        folders: [folder, ...prev.folders],
      }));

      if (user) {
        const path = `users/${user.uid}/folders/${folder.id}`;
        const payload = buildFolderCreatePayload(folder, user.uid);
        void setDoc(doc(db, 'users', user.uid, 'folders', folder.id), payload).catch((err) =>
          reportError(err, OperationType.CREATE, path)
        );
      }

      return folder;
    },
    [user, reportError]
  );

  const updateFolder = useCallback(
    (folderId: string, patch: { name?: string; color?: string }) => {
      const cleanName =
        patch.name !== undefined
          ? clampString(patch.name, 80, 'Pasta').trim() || 'Pasta'
          : undefined;
      const cleanColor =
        patch.color !== undefined ? sanitizeHexColor(patch.color, '#71717a') : undefined;

      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === folderId
            ? {
                ...f,
                ...(cleanName !== undefined ? { name: cleanName } : {}),
                ...(cleanColor !== undefined ? { color: cleanColor } : {}),
              }
            : f
        ),
      }));

      if (!user) return;
      const path = `users/${user.uid}/folders/${folderId}`;
      void updateDoc(
        doc(db, 'users', user.uid, 'folders', folderId),
        buildFolderUpdatePayload({ name: cleanName, color: cleanColor })
      ).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [user, reportError]
  );

  const moveBoardToFolder = useCallback(
    (boardId: string, folderId: string) => {
      const cleanFolderId = sanitizeOptionalId(folderId);

      setState((prev) => ({
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === boardId ? { ...b, folderId: cleanFolderId || undefined } : b
        ),
      }));

      if (pendingBoardPayloadRef.current[boardId]) {
        pendingBoardPayloadRef.current[boardId] = {
          ...pendingBoardPayloadRef.current[boardId],
          folderId: cleanFolderId || undefined,
        };
      }

      if (!user) return;
      const path = `users/${user.uid}/boards/${boardId}`;
      void updateDoc(doc(db, 'users', user.uid, 'boards', boardId), {
        folderId: cleanFolderId,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [user, reportError]
  );

  const deleteFolder = useCallback(
    (folderId: string) => {
      const affectedBoards = stateRef.current.boards.filter((b) => b.folderId === folderId);

      setState((prev) => ({
        ...prev,
        folders: prev.folders.filter((f) => f.id !== folderId),
        boards: prev.boards.map((b) =>
          b.folderId === folderId ? { ...b, folderId: undefined } : b
        ),
      }));

      for (const b of affectedBoards) {
        if (pendingBoardPayloadRef.current[b.id]) {
          pendingBoardPayloadRef.current[b.id] = {
            ...pendingBoardPayloadRef.current[b.id],
            folderId: undefined,
          };
        }
      }

      if (!user) return;
      const uid = user.uid;
      const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [
        (batch) => batch.delete(doc(db, 'users', uid, 'folders', folderId)),
        ...affectedBoards.map(
          (b) => (batch: ReturnType<typeof writeBatch>) =>
            batch.update(doc(db, 'users', uid, 'boards', b.id), {
              folderId: '',
              updatedAt: serverTimestamp(),
            })
        ),
      ];

      void commitBatchedOps(ops).catch((err) =>
        reportError(err, OperationType.DELETE, `users/${uid}/folders/${folderId}`)
      );
    },
    [user, reportError]
  );

  const addNode = useCallback(
    (node: CanvasNode) => {
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: [...board.nodes, node],
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const updateNode = useCallback(
    (nodeId: string, patch: Partial<CanvasNode>) => {
      const keys = Object.keys(patch).sort().join(',');
      const isContinuous =
        keys === 'x,y' ||
        keys === 'title' ||
        keys === 'description' ||
        keys === 'width' ||
        keys === 'height' ||
        keys === 'height,width' ||
        keys === 'strokeWidth' ||
        keys === 'subtitle' ||
        keys === 'hookText' ||
        keys === 'entryMessage' ||
        keys === 'targeting' ||
        keys === 'tableRows' ||
        keys === 'tableHeaders';
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: board.nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
        }),
        isContinuous
          ? { historyMode: 'coalesce', coalesceKey: `node:${nodeId}:${keys}` }
          : { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: board.nodes.filter((n) => n.id !== nodeId),
          edges: board.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const updateNodesBatch = useCallback(
    (patches: Record<string, Partial<CanvasNode>>) => {
      const ids = Object.keys(patches).sort();
      if (ids.length === 0) return;
      const allPosOnly = ids.every((id) => {
        const k = Object.keys(patches[id]).sort().join(',');
        return k === 'x,y' || k === 'x' || k === 'y';
      });
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: board.nodes.map((n) => (patches[n.id] ? { ...n, ...patches[n.id] } : n)),
        }),
        allPosOnly
          ? { historyMode: 'coalesce', coalesceKey: `nodes-move:${ids.join('|')}` }
          : { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const deleteNodesBatch = useCallback(
    (nodeIds: string[]) => {
      const idSet = new Set(nodeIds);
      if (idSet.size === 0) return;
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: board.nodes.filter((n) => !idSet.has(n.id)),
          edges: board.edges.filter((e) => !idSet.has(e.from) && !idSet.has(e.to)),
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const addNodesAndEdgesBatch = useCallback(
    (newNodes: CanvasNode[], newEdges: CanvasEdge[] = []) => {
      if (newNodes.length === 0 && newEdges.length === 0) return;
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: [...board.nodes, ...newNodes],
          edges: [...board.edges, ...newEdges],
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const replaceNodesAndEdgesBatch = useCallback(
    (newNodes: CanvasNode[], newEdges: CanvasEdge[] = []) => {
      updateActiveBoard(
        (board) => ({
          ...board,
          nodes: [...newNodes],
          edges: [...newEdges],
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const addEdge = useCallback(
    (edge: CanvasEdge) => {
      updateActiveBoard(
        (board) => {
          const exists = board.edges.some(
            (e) =>
              (e.from === edge.from && e.to === edge.to) ||
              (e.from === edge.to && e.to === edge.from)
          );
          if (exists || edge.from === edge.to) return board;
          return {
            ...board,
            edges: [...board.edges, edge],
          };
        },
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const updateEdge = useCallback(
    (edgeId: string, patch: Partial<CanvasEdge>) => {
      const keys = Object.keys(patch).sort().join(',');
      updateActiveBoard(
        (board) => ({
          ...board,
          edges: board.edges.map((e) => (e.id === edgeId ? { ...e, ...patch } : e)),
        }),
        keys === 'label'
          ? { historyMode: 'coalesce', coalesceKey: `edge:${edgeId}:label` }
          : { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const updateEdgesBatch = useCallback(
    (patches: Record<string, Partial<CanvasEdge>>) => {
      if (Object.keys(patches).length === 0) return;
      updateActiveBoard(
        (board) => ({
          ...board,
          edges: board.edges.map((e) => (patches[e.id] ? { ...e, ...patches[e.id] } : e)),
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const deleteEdge = useCallback(
    (edgeId: string) => {
      updateActiveBoard(
        (board) => ({
          ...board,
          edges: board.edges.filter((e) => e.id !== edgeId),
        }),
        { historyMode: 'push' }
      );
    },
    [updateActiveBoard]
  );

  const setBoardViewport = useCallback(
    (viewport: { x: number; y: number; zoom: number }) => {
      const cleanVp = sanitizeViewport(viewport);
      const targetId = stateRef.current.activeBoardId || stateRef.current.boards[0]?.id;
      if (!targetId) return;

      setState((prev) => ({
        ...prev,
        boards: prev.boards.map((b) =>
          b.id === targetId ? { ...b, viewport: cleanVp } : b
        ),
      }));

      if (!user) return;
      const uid = user.uid;

      // If a full board update is already pending, attach the latest viewport to it
      if (pendingBoardPayloadRef.current[targetId]) {
        pendingBoardPayloadRef.current[targetId] = {
          ...pendingBoardPayloadRef.current[targetId],
          viewport: cleanVp,
        };
        return;
      }

      if (pendingViewportTimersRef.current[targetId]) {
        window.clearTimeout(pendingViewportTimersRef.current[targetId]);
      }

      pendingViewportTimersRef.current[targetId] = window.setTimeout(() => {
        delete pendingViewportTimersRef.current[targetId];
        const path = `users/${uid}/boards/${targetId}`;
        void updateDoc(doc(db, 'users', uid, 'boards', targetId), {
          viewport: cleanVp,
          updatedAt: serverTimestamp(),
        }).catch((err) => reportError(err, OperationType.UPDATE, path));
      }, 650);
    },
    [user, reportError]
  );

  // Ad Anatomies CRUD
  const saveAnatomy = useCallback(
    (item: AdAnatomy) => {
      const cleanItem: AdAnatomy = { ...item, id: sanitizeId(item.id, 'anat') };
      const exists = stateRef.current.anatomies.some((a) => a.id === cleanItem.id);

      setState((prev) => ({
        ...prev,
        anatomies: exists
          ? prev.anatomies.map((a) => (a.id === cleanItem.id ? cleanItem : a))
          : [cleanItem, ...prev.anatomies],
      }));

      if (!user) return;
      const path = `users/${user.uid}/anatomies/${cleanItem.id}`;
      const docRef = doc(db, 'users', user.uid, 'anatomies', cleanItem.id);
      if (exists) {
        void updateDoc(docRef, buildAnatomyUpdatePayload(cleanItem)).catch((err) =>
          reportError(err, OperationType.UPDATE, path)
        );
      } else {
        void setDoc(docRef, buildAnatomyCreatePayload(cleanItem, user.uid)).catch((err) =>
          reportError(err, OperationType.CREATE, path)
        );
      }
    },
    [user, reportError]
  );

  const deleteAnatomy = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        anatomies: prev.anatomies.filter((a) => a.id !== id),
      }));
      if (!user) return;
      const path = `users/${user.uid}/anatomies/${id}`;
      void deleteDoc(doc(db, 'users', user.uid, 'anatomies', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [user, reportError]
  );

  // Prompts CRUD
  const savePrompt = useCallback(
    (item: PromptItem) => {
      const cleanItem: PromptItem = { ...item, id: sanitizeId(item.id, 'pr') };
      const exists = stateRef.current.prompts.some((p) => p.id === cleanItem.id);

      setState((prev) => ({
        ...prev,
        prompts: exists
          ? prev.prompts.map((p) => (p.id === cleanItem.id ? cleanItem : p))
          : [cleanItem, ...prev.prompts],
      }));

      if (!user) return;
      const path = `users/${user.uid}/prompts/${cleanItem.id}`;
      const docRef = doc(db, 'users', user.uid, 'prompts', cleanItem.id);
      if (exists) {
        void updateDoc(docRef, buildPromptUpdatePayload(cleanItem)).catch((err) =>
          reportError(err, OperationType.UPDATE, path)
        );
      } else {
        void setDoc(docRef, buildPromptCreatePayload(cleanItem, user.uid)).catch((err) =>
          reportError(err, OperationType.CREATE, path)
        );
      }
    },
    [user, reportError]
  );

  const togglePromptFavorite = useCallback(
    (id: string) => {
      const target = stateRef.current.prompts.find((p) => p.id === id);
      if (!target) return;
      const nextFav = !target.favorite;

      setState((prev) => ({
        ...prev,
        prompts: prev.prompts.map((p) =>
          p.id === id ? { ...p, favorite: nextFav } : p
        ),
      }));

      if (!user) return;
      const path = `users/${user.uid}/prompts/${id}`;
      void updateDoc(doc(db, 'users', user.uid, 'prompts', id), {
        favorite: nextFav,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [user, reportError]
  );

  const deletePrompt = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        prompts: prev.prompts.filter((p) => p.id !== id),
      }));
      if (!user) return;
      const path = `users/${user.uid}/prompts/${id}`;
      void deleteDoc(doc(db, 'users', user.uid, 'prompts', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [user, reportError]
  );

  // Visual References CRUD
  const saveReference = useCallback(
    (item: VisualReference) => {
      const cleanItem: VisualReference = { ...item, id: sanitizeId(item.id, 'ref') };
      const exists = stateRef.current.references.some((r) => r.id === cleanItem.id);

      setState((prev) => ({
        ...prev,
        references: exists
          ? prev.references.map((r) => (r.id === cleanItem.id ? cleanItem : r))
          : [cleanItem, ...prev.references],
      }));

      if (!user) return;
      const path = `users/${user.uid}/references/${cleanItem.id}`;
      const docRef = doc(db, 'users', user.uid, 'references', cleanItem.id);
      if (exists) {
        void updateDoc(docRef, buildReferenceUpdatePayload(cleanItem)).catch((err) =>
          reportError(err, OperationType.UPDATE, path)
        );
      } else {
        void setDoc(docRef, buildReferenceCreatePayload(cleanItem, user.uid)).catch((err) =>
          reportError(err, OperationType.CREATE, path)
        );
      }
    },
    [user, reportError]
  );

  const deleteReference = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        references: prev.references.filter((r) => r.id !== id),
      }));
      if (!user) return;
      const path = `users/${user.uid}/references/${id}`;
      void deleteDoc(doc(db, 'users', user.uid, 'references', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [user, reportError]
  );

  // Best Practices CRUD
  const saveBestPractice = useCallback(
    (item: BestPractice) => {
      const cleanItem: BestPractice = {
        ...item,
        id: sanitizeId(item.id, 'bp'),
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      const exists = stateRef.current.bestPractices.some((b) => b.id === cleanItem.id);

      setState((prev) => ({
        ...prev,
        bestPractices: exists
          ? prev.bestPractices.map((b) => (b.id === cleanItem.id ? cleanItem : b))
          : [cleanItem, ...prev.bestPractices],
      }));

      if (!user) return;
      const path = `users/${user.uid}/bestPractices/${cleanItem.id}`;
      const docRef = doc(db, 'users', user.uid, 'bestPractices', cleanItem.id);
      if (exists) {
        void updateDoc(docRef, buildBestPracticeUpdatePayload(cleanItem)).catch((err) =>
          reportError(err, OperationType.UPDATE, path)
        );
      } else {
        void setDoc(docRef, buildBestPracticeCreatePayload(cleanItem, user.uid)).catch(
          (err) => reportError(err, OperationType.CREATE, path)
        );
      }
    },
    [user, reportError]
  );

  const deleteBestPractice = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        bestPractices: prev.bestPractices.filter((b) => b.id !== id),
      }));
      if (!user) return;
      const path = `users/${user.uid}/bestPractices/${id}`;
      void deleteDoc(doc(db, 'users', user.uid, 'bestPractices', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [user, reportError]
  );

  // Custom Diagram Templates CRUD (Sales Funnel & Value Ladder)
  const saveDiagramTemplate = useCallback(
    (item: DiagramTemplate) => {
      const cleanItem: DiagramTemplate = {
        ...item,
        id: sanitizeId(item.id, 'dtpl'),
        name: clampString(item.name, 80, 'Meu Modelo').trim() || 'Meu Modelo',
      };
      const exists = stateRef.current.diagramTemplates.some((t) => t.id === cleanItem.id);

      setState((prev) => ({
        ...prev,
        diagramTemplates: exists
          ? prev.diagramTemplates.map((t) => (t.id === cleanItem.id ? cleanItem : t))
          : [cleanItem, ...prev.diagramTemplates],
      }));

      if (!user) return;
      const path = `users/${user.uid}/diagramTemplates/${cleanItem.id}`;
      const docRef = doc(db, 'users', user.uid, 'diagramTemplates', cleanItem.id);
      if (exists) {
        void updateDoc(docRef, buildDiagramTemplateUpdatePayload(cleanItem)).catch((err) =>
          reportError(err, OperationType.UPDATE, path)
        );
      } else {
        void setDoc(docRef, buildDiagramTemplateCreatePayload(cleanItem, user.uid)).catch((err) =>
          reportError(err, OperationType.CREATE, path)
        );
      }
    },
    [user, reportError]
  );

  const deleteDiagramTemplate = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        diagramTemplates: prev.diagramTemplates.filter((t) => t.id !== id),
      }));
      if (!user) return;
      const path = `users/${user.uid}/diagramTemplates/${id}`;
      void deleteDoc(doc(db, 'users', user.uid, 'diagramTemplates', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [user, reportError]
  );

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(stateRef.current, null, 2);
  }, []);

  const replaceAllWorkspaceData = useCallback(
    async (next: WorkspaceState) => {
      if (!user) return;
      const uid = user.uid;
      clearPendingTimers();

      const subcollections = [
        'folders',
        'boards',
        'boardNotes',
        'anatomies',
        'prompts',
        'references',
        'bestPractices',
        'diagramTemplates',
      ] as const;

      // 1. Delete existing subcollection documents
      const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
      for (const colName of subcollections) {
        const colPath = `users/${uid}/${colName}`;
        try {
          const snap = await getDocs(
            query(collection(db, 'users', uid, colName), where('ownerId', '==', uid))
          );
          snap.docs.forEach((d) => {
            deleteOps.push((batch) => batch.delete(d.ref));
          });
        } catch (err) {
          reportError(err, OperationType.LIST, colPath);
          return;
        }
      }

      if (deleteOps.length > 0) {
        try {
          await commitBatchedOps(deleteOps);
        } catch (err) {
          reportError(err, OperationType.DELETE, `users/${uid}`);
          return;
        }
      }

      // 2. Write new documents cleanly as create operations
      const createOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
      const createdBoardIds: string[] = [];

      for (const folder of next.folders ?? []) {
        const payload = buildFolderCreatePayload(folder, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'folders', payload.id), payload)
        );
      }
      for (const board of next.boards) {
        const payload = buildBoardCreatePayload(board, uid);
        createdBoardIds.push(payload.id);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'boards', payload.id), payload)
        );
      }
      for (const notepad of Object.values(next.boardNotes ?? {})) {
        const cleanBoardId = sanitizeId(notepad.boardId, 'board');
        if (!createdBoardIds.includes(cleanBoardId)) continue;
        const payload = buildBoardNotepadCreatePayload(
          { ...notepad, boardId: cleanBoardId },
          uid
        );
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'boardNotes', payload.id), payload)
        );
      }
      for (const anatomy of next.anatomies) {
        const payload = buildAnatomyCreatePayload(anatomy, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'anatomies', payload.id), payload)
        );
      }
      for (const prompt of next.prompts) {
        const payload = buildPromptCreatePayload(prompt, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'prompts', payload.id), payload)
        );
      }
      for (const reference of next.references) {
        const payload = buildReferenceCreatePayload(reference, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'references', payload.id), payload)
        );
      }
      for (const practice of next.bestPractices) {
        const payload = buildBestPracticeCreatePayload(practice, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'bestPractices', payload.id), payload)
        );
      }
      for (const tpl of next.diagramTemplates ?? []) {
        const payload = buildDiagramTemplateCreatePayload(tpl, uid);
        createOps.push((batch) =>
          batch.set(doc(db, 'users', uid, 'diagramTemplates', payload.id), payload)
        );
      }

      const nextActiveId = createdBoardIds.includes(next.activeBoardId)
        ? next.activeBoardId
        : createdBoardIds[0] ?? '';

      try {
        await commitBatchedOps(createOps);
        await updateDoc(doc(db, 'users', uid), {
          seeded: true,
          activeBoardId: nextActiveId,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        reportError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [user, clearPendingTimers, reportError]
  );

  const importWorkspaceJson = useCallback(
    async (jsonText: string): Promise<boolean> => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<WorkspaceState>;
        if (!parsed || !Array.isArray(parsed.boards) || parsed.boards.length === 0) {
          return false;
        }
        const next: WorkspaceState = {
          boards: parsed.boards,
          boardNotes:
            parsed.boardNotes && typeof parsed.boardNotes === 'object' ? parsed.boardNotes : {},
          folders: Array.isArray(parsed.folders) ? parsed.folders : [],
          activeBoardId: parsed.activeBoardId || parsed.boards[0].id,
          anatomies: Array.isArray(parsed.anatomies) ? parsed.anatomies : [],
          prompts: Array.isArray(parsed.prompts) ? parsed.prompts : [],
          references: Array.isArray(parsed.references) ? parsed.references : [],
          bestPractices: Array.isArray(parsed.bestPractices) ? parsed.bestPractices : [],
          diagramTemplates: Array.isArray(parsed.diagramTemplates) ? parsed.diagramTemplates : [],
        };
        await replaceAllWorkspaceData(next);
        return true;
      } catch {
        return false;
      }
    },
    [replaceAllWorkspaceData]
  );

  const resetDemoData = useCallback(async () => {
    await replaceAllWorkspaceData({
      boards: INITIAL_BOARDS,
      boardNotes: {},
      folders: [],
      activeBoardId: INITIAL_BOARDS[0].id,
      anatomies: [],
      prompts: [],
      references: [],
      bestPractices: [],
      diagramTemplates: [],
    });
  }, [replaceAllWorkspaceData]);

  // One-time safe migration for pre-existing accounts: remove only exact unmodified legacy seed items
  // from Anatomias, Prompts, Referências & Playbooks so every user starts with a clean library while
  // preserving 100% of any user-created or customized items.
  useEffect(() => {
    if (!user || loadingWorkspace) return;
    const uid = user.uid;
    const migrationKey = `trama_repo_clean_v1_${uid}`;
    try {
      if (window.localStorage.getItem(migrationKey) === '1') return;
      window.localStorage.setItem(migrationKey, '1');
    } catch {
      return;
    }

    const seedAnatomyTitles = new Map(INITIAL_ANATOMIES.map((a) => [a.id, a.title]));
    const seedPromptTitles = new Map(INITIAL_PROMPTS.map((p) => [p.id, p.title]));
    const seedRefTitles = new Map(INITIAL_REFERENCES.map((r) => [r.id, r.title]));
    const seedBpTitles = new Map(INITIAL_BEST_PRACTICES.map((b) => [b.id, b.title]));

    const deleteOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

    for (const item of state.anatomies) {
      if (seedAnatomyTitles.get(item.id) === item.title) {
        deleteOps.push((batch) => batch.delete(doc(db, 'users', uid, 'anatomies', item.id)));
      }
    }
    for (const item of state.prompts) {
      if (seedPromptTitles.get(item.id) === item.title) {
        deleteOps.push((batch) => batch.delete(doc(db, 'users', uid, 'prompts', item.id)));
      }
    }
    for (const item of state.references) {
      if (seedRefTitles.get(item.id) === item.title) {
        deleteOps.push((batch) => batch.delete(doc(db, 'users', uid, 'references', item.id)));
      }
    }
    for (const item of state.bestPractices) {
      if (seedBpTitles.get(item.id) === item.title) {
        deleteOps.push((batch) => batch.delete(doc(db, 'users', uid, 'bestPractices', item.id)));
      }
    }

    if (deleteOps.length > 0) {
      void commitBatchedOps(deleteOps).catch((err) => {
        reportError(err, OperationType.DELETE, `users/${uid}`);
      });
    }
  }, [
    user,
    loadingWorkspace,
    state.anatomies,
    state.prompts,
    state.references,
    state.bestPractices,
    reportError,
  ]);

  const activeHistory = activeBoard ? boardHistoryRef.current[activeBoard.id] : undefined;
  const canUndoBoard = Boolean(activeHistory && activeHistory.past.length > 0);
  const canRedoBoard = Boolean(activeHistory && activeHistory.future.length > 0);

  return {
    loadingWorkspace,
    boards: state.boards,
    boardNotes: state.boardNotes,
    noteSaveState,
    folders: state.folders,
    activeBoard,
    anatomies: state.anatomies,
    prompts: state.prompts,
    references: state.references,
    bestPractices: state.bestPractices,
    diagramTemplates: state.diagramTemplates,
    setActiveBoardId,
    updateActiveBoard,
    saveBoardNotepad,
    flushBoardNotepadSave,
    undoBoard,
    redoBoard,
    canUndoBoard,
    canRedoBoard,
    breakHistoryCoalesce,
    createBoard,
    duplicateBoard,
    importBoard,
    deleteBoard,
    createFolder,
    updateFolder,
    deleteFolder,
    moveBoardToFolder,
    addNode,
    updateNode,
    deleteNode,
    updateNodesBatch,
    deleteNodesBatch,
    addNodesAndEdgesBatch,
    replaceNodesAndEdgesBatch,
    addEdge,
    updateEdge,
    updateEdgesBatch,
    deleteEdge,
    setBoardViewport,
    saveAnatomy,
    deleteAnatomy,
    savePrompt,
    togglePromptFavorite,
    deletePrompt,
    saveReference,
    deleteReference,
    saveBestPractice,
    deleteBestPractice,
    saveDiagramTemplate,
    deleteDiagramTemplate,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetDemoData,
  };
}
