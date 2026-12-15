/**
 * Phase 0 Security Test Suite — Trama Firestore Rules ("Dirty Dozen" Payloads)
 *
 * Verifies all 12 adversarial payloads are rejected with PERMISSION_DENIED
 * when evaluated against firestore.rules using @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    path: '/users/user-1/boards/board-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/user-1',
    auth: { uid: 'user-1', email_verified: false },
    payload: {
      ownerId: 'user-1',
      displayName: 'Unverified',
      activeBoardId: '',
      seeded: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User Workspace Read',
    operation: 'get',
    path: '/users/user-2/boards/board-1',
    auth: { uid: 'user-1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/users/user-1/boards/board-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      id: 'board-1',
      ownerId: 'user-2',
      clientName: 'Spoofed Client',
      segment: 'Tech',
      objective: 'Test',
      monthlyBudget: 'R$ 10k',
      updatedAtDate: '2026-11-25',
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Subcollection Write Without Parent Workspace',
    operation: 'create',
    path: '/users/orphan-user/boards/board-1',
    auth: { uid: 'orphan-user', email_verified: true },
    payload: {
      id: 'board-1',
      ownerId: 'orphan-user',
      clientName: 'Orphan',
      segment: '',
      objective: '',
      monthlyBudget: '',
      updatedAtDate: '2026-11-25',
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/users/user-1/prompts/prompt-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      id: 'prompt-1',
      ownerId: 'user-1',
      title: 'Shadow Prompt',
      category: 'Copy de Anúncio',
      description: 'Desc',
      template: 'Hello {{cliente}}',
      recommendedModel: 'Gemini',
      favorite: false,
      updatedAtDate: '2026-11-25',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning',
    operation: 'create',
    path: '/users/user-1/boards/bad$id..with..invalid..chars',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      id: 'bad$id..with..invalid..chars',
      ownerId: 'user-1',
      clientName: 'Poison',
      segment: '',
      objective: '',
      monthlyBudget: '',
      updatedAtDate: '2026-11-25',
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable Field Tampering on Update',
    operation: 'update',
    path: '/users/user-1/boards/board-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      ownerId: 'attacker-uid',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-Forged Timestamp',
    operation: 'update',
    path: '/users/user-1/prompts/prompt-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      title: 'Updated',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Array Overflow Denial of Wallet',
    operation: 'update',
    path: '/users/user-1/boards/board-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      nodes: Array.from({ length: 121 }, (_, i) => ({ id: `n-${i}` })),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Type Poisoning on Allowlisted Key',
    operation: 'update',
    path: '/users/user-1/prompts/prompt-1',
    auth: { uid: 'user-1', email_verified: true },
    payload: {
      favorite: 'not-a-boolean',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unscoped Cross-User List Query Scraping',
    operation: 'list',
    path: '/users/user-2/boards',
    auth: { uid: 'user-1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
