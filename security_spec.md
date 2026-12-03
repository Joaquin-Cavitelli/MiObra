# Security Specification — ObraControl

## 1. Data Invariants
1. **User Profile Isolation (PII)**: A user profile at `/users/{userId}` can only be read, created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId`. No user can list `/users`.
2. **Project Ownership**: Every project at `/projects/{projectId}` must belong to a single verified user (`ownerId == request.auth.uid`). `ownerId` and `createdAt` are immutable after creation.
3. **Expense Relational Integrity (Master Gate)**: An expense at `/projects/{projectId}/expenses/{expenseId}` cannot exist without an existing parent project at `/projects/{projectId}` owned by `request.auth.uid`. Both `projectId` and `ownerId` are immutable after creation.
4. **Server Timestamps**: All `createdAt` and `updatedAt` fields must match `request.time` on creation, and `updatedAt` must match `request.time` on updates.
5. **Strict Schema & Size Bounds**: No unvalidated or shadow fields are permitted (`hasOnly`). All strings have strict max lengths, amounts must be positive numbers within safe bounds, and enums (`currency`, `category`, `status`, `paymentMethod`) are strictly allowlisted.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Project Create**: `{ name: "Casa", location: "", currency: "ARS", totalBudget: 1000, ownerId: "anon" }` without `request.auth`.
2. **Unverified Email Create**: Verified auth missing (`email_verified: false`) attempting to create `/projects/p1`.
3. **Identity Spoofing on Project**: User A creating `/projects/p1` with `ownerId: "userB"`.
4. **Shadow Field Injection**: Creating `/projects/p1` with all valid fields plus `{ isAdmin: true }`.
5. **Client-Forged Timestamp**: Creating `/projects/p1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **ID Poisoning**: Creating `/projects/invalid$id!with*badchars` or a 200-character document ID.
7. **Cross-User Project List**: User A querying `/projects` without filtering by `ownerId == userA` or querying User B's projects.
8. **Orphaned Expense Create**: Creating `/projects/nonExistent/expenses/e1` where parent project does not exist.
9. **Cross-Tenant Expense Create**: User A creating `/projects/userBProject/expenses/e1` with `ownerId: "userA"`.
10. **Negative or Zero Expense Amount**: Creating expense with `amount: -500` or `amount: 0`.
11. **Value Poisoning / Oversized Notes**: Updating an expense with a 10,000-character `notes` string or invalid `category: "Crypto"`.
12. **Immutable Field Tampering**: Updating an expense to change `ownerId`, `projectId`, or `createdAt`.
