# Security Specification — Hemal Online Service

## Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are unconditionally denied.
2. **PII Isolation**: `/users/{userId}` and `/chats/{userId}` contain user identity metadata (`email`, `mobile`, `address`, `photoUrl`). Only the document owner (`request.auth.uid == userId`) or a verified Hemal Online Service Admin (`isAdmin()`) may read or list them.
3. **Zero Privilege Escalation**: Regular users can ONLY register with `role == 'user'`, `status == 'active'`, `adminNote == ''`, and `uid == request.auth.uid`. They cannot mutate `role`, `status`, `adminNote`, `uid`, `email`, or `createdAt` on update.
4. **Master Gate & Atomicity on Subcollections**: `/users/{userId}/vouchers/{voucherId}` requires the parent `/users/{userId}` document to exist with `status == 'active'`. `/chats/{userId}/messages/{messageId}` enforces `existsAfter(/databases/$(database)/documents/chats/$(userId))` so thread creation and message insertion remain atomic, and users can only write messages with `senderRole == 'user'` and `senderId == request.auth.uid`.
5. **Admin-Only Content Controls**: `/settings/banner`, `/settings/adminProfile`, `/prompts/{promptId}`, and `/notices/{noticeId}` can ONLY be created, updated, or deleted by `isAdmin()`. Regular signed-in users can only read published prompts/notices (`resource.data.isPublished == true`) and `/settings/adminProfile`; public visitors can only `get` `/settings/banner` (non-PII banner metadata).
6. **Strict Schema & Bounds**: Every document write validates `hasAll` + `hasOnly` keys, string `.size()` bounds, regex-checked IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).
7. **Verified Admin Bootstrap**: Admin identity checks `/admins/{uid}` OR verified runtime owner email (`dark24dark24dark@gmail.com` with `email_verified == true`).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/userA`** — blocked by `isSignedIn()`.
2. **Cross-user PII read**: User A calls `get('/users/userB')` or `get('/chats/userB')` — blocked by `isOwner(userId) || isAdmin()`.
3. **Blanket user or chat scrape**: Regular User A calls `list('/users')` or `list('/chats')` — blocked by `allow list: if isAdmin()` / `resource.data.userId == request.auth.uid`.
4. **Role privilege escalation on create**: User A creates `/users/userA` with `{ role: 'admin' }` — blocked by `incoming().role == 'user'`.
5. **Shadow field injection on create**: Any document write with an extra ghost field (`isVerified: true`) — blocked by `data.keys().hasOnly(...)`.
6. **Self-unsuspension attack**: Suspended User A updates `/users/userA` setting `{ status: 'active' }` — blocked by `existing().status == 'active'` and `affectedKeys().hasOnly(...)`.
7. **Admin spoofing in chat**: User A sends a message to `/chats/userA/messages/m1` with `senderRole: 'admin'` — blocked by `incoming().senderRole == 'user'` for non-admins.
8. **Cross-user chat injection**: User A sends a message under `/chats/userB/messages/m1` — blocked by `isOwner(userId)`.
9. **Unauthorized notice/prompt/profile tampering**: Non-admin user writes to `/notices/n1`, `/prompts/p1`, `/settings/banner`, or `/settings/adminProfile` — blocked by `isAdmin()`.
10. **Unpublished notice/prompt scraping**: Non-admin queries `/notices` or `/prompts` for `isPublished == false` — blocked by `allow list: if isAdmin() || (isSignedIn() && resource.data.isPublished == true)`.
11. **ID poisoning & timestamp forgery**: Creating `/notices/a..1500chars` or backdating `createdAt` — blocked by `isValidId(...)` and `incoming().createdAt == request.time`.
12. **Admin collection self-grant**: Regular User A attempts `setDoc('/admins/userA', ...)` — blocked by `allow write: if false` on `/admins`.
