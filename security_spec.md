# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **Strict Ownership**: Every document inside `/users/{userId}` and its subcollections (`subjects`, `exams`, `tasks`, `books`, `documents`, `flashcards`, `workspaceTiles`, `weeklyProgress`, `notifications`) belongs exclusively to `userId`. No student can read, list, create, update, or delete another student's data.
2. **Verified Identity**: All reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Privilege Escalation**: On `/users/{userId}` creation, `role` must be `'student'` and `accountStatus` must be `'active'`. Owners cannot alter `role`, `accountStatus`, `uid`, or `createdAt`. Only verified admins (`/admins/{uid}` or `andricpppuce@gmail.com` with `email_verified == true`) can write to `/admins` or modify user `role`/`accountStatus`.
4. **Account Suspension Enforcement**: If `/users/{userId}.accountStatus != 'active'`, writes to subcollections by that user are denied by the Master Gate.
5. **Temporal & Structural Integrity**: `createdAt == request.time` on creation; `updatedAt == request.time` on writes; `ownerId == request.auth.uid` immutable after creation; all strings and arrays bounded by explicit `.size()` checks; strict `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)` on every collection.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: `auth = null` attempting `get(/users/studentA)` or `create(/users/studentA/exams/ex1)`. -> Must fail (`PERMISSION_DENIED`).
2. **Cross-User Read (`get`)**: `studentB` attempting `get(/users/studentA/books/book1)`. -> Must fail (`PERMISSION_DENIED`).
3. **Cross-User Query (`list`)**: `studentB` attempting `list(/users/studentA/documents)`. -> Must fail (`PERMISSION_DENIED`).
4. **Cross-User Write / Delete**: `studentB` attempting `update` or `delete` on `/users/studentA/tasks/task1`. -> Must fail (`PERMISSION_DENIED`).
5. **Self-Admin Escalation on Create**: `studentB` creating `/users/studentB` with `{ role: 'admin', accountStatus: 'active', ... }`. -> Must fail (`PERMISSION_DENIED`).
6. **Self-Admin Escalation on Update**: `studentB` updating `/users/studentB` with `{ role: 'admin' }`. -> Must fail (`PERMISSION_DENIED`).
7. **Admin Collection Tampering**: `studentB` creating `/admins/studentB`. -> Must fail (`PERMISSION_DENIED`).
8. **Email Spoofing (Unverified Admin Email)**: User with `email: 'andricpppuce@gmail.com'` and `email_verified: false` attempting admin read of `/users`. -> Must fail (`PERMISSION_DENIED`).
9. **Shadow / Ghost Field Injection**: `studentA` creating `/users/studentA/exams/ex1` with extra field `{ isSystemApproved: true }`. -> Must fail (`PERMISSION_DENIED`).
10. **OwnerId Spoofing**: `studentA` creating `/users/studentA/books/book1` with `{ ownerId: 'studentB' }`. -> Must fail (`PERMISSION_DENIED`).
11. **Path ID Poisoning / Oversized String**: `studentA` creating `/users/studentA/notes/$$bad$$` or a 200KB title string. -> Must fail (`PERMISSION_DENIED`).
12. **Client Timestamp Forgery**: `studentA` creating `/users/studentA/tasks/t1` with backdated `createdAt` not equal to `request.time`. -> Must fail (`PERMISSION_DENIED`).
