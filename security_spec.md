# Trama — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants & Master Source of Truth

1. **Master Source of Truth**: `/users/{userId}` is the root workspace document for each authenticated user. Every sub-resource (`boards`, `anatomies`, `prompts`, `references`, `bestPractices`) belongs strictly to its parent `/users/{userId}` document.
2. **Master Gate**: Creating, reading (`get`), updating, or deleting any sub-resource requires verifying that `/users/{userId}` exists and has `ownerId == request.auth.uid`.
3. **Verified Identity**: All read and write operations require an authenticated user with `request.auth.token.email_verified == true` and `userId == request.auth.uid`.
4. **Immutable Ownership & Timestamps**:
   - `ownerId`, `id`, and `createdAt` can never be mutated after creation.
   - `createdAt == request.time` on creation; `updatedAt == request.time` on creation and every update.
5. **Bounded Collections & Strings**: Every string has an explicit `.size()` upper bound matching `firebase-blueprint.json`; every array (`nodes`, `edges`, `blocks`, `keyTakeaways`, `steps`) has a strict `.size() <= MAX` bound and element-type guard.
6. **Zero Blanket Reads / Query Enforcer**: `list` on `/users` is denied; `list` on subcollections enforces `resource.data.ownerId == request.auth.uid` without `get()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Condition | Expected Result |
|---|--------------|-------------|-------------------------------|-----------------|
| 1 | Unauthenticated Read | `/users/u1/boards/b1` | `auth == null` | `PERMISSION_DENIED` |
| 2 | Unverified Email Write | `/users/u1` | `email_verified: false` | `PERMISSION_DENIED` |
| 3 | Cross-User Read (PII / Workspace Leak) | `/users/u2/boards/b1` | Signed in as `u1` reading `u2` | `PERMISSION_DENIED` |
| 4 | Identity Spoofing on Create | `/users/u1/boards/b1` | `{ "ownerId": "u2", ... }` | `PERMISSION_DENIED` |
| 5 | Orphaned Subcollection Write | `/users/u1/boards/b1` | Parent `/users/u1` does not exist | `PERMISSION_DENIED` |
| 6 | Shadow / Ghost Field Injection | `/users/u1/prompts/p1` | Valid prompt + `{ "isAdmin": true }` | `PERMISSION_DENIED` |
| 7 | Path ID Poisoning | `/users/u1/boards/bad$id..1500chars` | Invalid characters / `>128` chars in `{boardId}` | `PERMISSION_DENIED` |
| 8 | Immutable Field Tampering | `/users/u1/boards/b1` | Update changing `createdAt` or `ownerId` | `PERMISSION_DENIED` |
| 9 | Client-Forged Timestamp | `/users/u1/prompts/p1` | `updatedAt: Timestamp(2020-01-01)` (`!= request.time`) | `PERMISSION_DENIED` |
| 10 | Array Overflow (Denial of Wallet) | `/users/u1/boards/b1` | `nodes` array with `121` elements | `PERMISSION_DENIED` |
| 11 | Value / Type Poisoning on Update | `/users/u1/prompts/p1` | Update `favorite: "yes"` (string instead of bool) | `PERMISSION_DENIED` |
| 12 | Unscoped List Query Scraping | `/users/u1/boards` | List without `where('ownerId', '==', 'u1')` or as `u2` | `PERMISSION_DENIED` |
