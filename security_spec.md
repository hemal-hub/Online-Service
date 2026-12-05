# Security Specification — Hemal Online Service

## Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are unconditionally denied.
2. **PII Isolation**: `/users/{userId}` contains sensitive PII (`email`, `mobile`, `address`, `photoUrl`). Only the document owner (`request.auth.uid == userId`) or a verified Hemal Online Service Admin (`isAdmin()`) may read it. Only `isAdmin()` may list `/users`.
3. **Zero Privilege Escalation**: Regular users can ONLY register with `role == 'user'`, `status == 'active'`, `adminNote == ''`, and `uid == request.auth.uid`. They cannot mutate `role`, `status`, `adminNote`, `uid`, `email`, or `createdAt` on update.
4. **Master Gate on Subcollections**: `/users/{userId}/vouchers/{voucherId}` requires the parent `/users/{userId}` document to exist and have `status == 'active'`. Suspending a user in Admin Panel synchronously blocks subcollection writes.
5. **Strict Schema & Bounds**: Every document write validates `hasAll` + `hasOnly` keys, string `.size()` bounds, regex-checked IDs (`^[a-zA-Z0-9_\-]+$`), and server timestamps (`request.time`).
6. **Verified Admin Bootstrap**: Admin identity checks `/admins/{uid}` OR verified runtime owner email (`dark24dark24dark@gmail.com` with `email_verified == true`).

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/ma-baba-computer`** — blocked by `isSignedIn()`.
2. **Cross-user PII read**: User A calls `get('/users/userB')` — blocked by `isOwner(userId) || isAdmin()`.
3. **Blanket user directory scrape**: Regular User A calls `list('/users')` — blocked by `allow list: if isAdmin()`.
4. **Role privilege escalation on create**: User A creates `/users/userA` with `{ role: 'admin' }` — blocked by `incoming().role == 'user'`.
5. **Shadow field injection on create**: User A creates `/users/userA` with extra ghost field `isSuperAdmin: true` — blocked by `data.keys().hasOnly(...)`.
6. **Self-unsuspension attack**: Suspended User A updates `/users/userA` setting `{ status: 'active' }` — blocked by `existing().status == 'active'` and `affectedKeys().hasOnly(...)`.
7. **Admin note tampering**: User A updates `/users/userA` setting `{ adminNote: 'Approved' }` — blocked by `affectedKeys().hasOnly(...)` excluding `adminNote`.
8. **Email spoofing**: Unverified token claiming `email: 'dark24dark24dark@gmail.com', email_verified: false` attempts admin list — blocked by `email_verified == true`.
9. **ID poisoning**: Creating `/users/a..1500chars../evil` — blocked by `isValidId(userId)`.
10. **Immutable timestamp forgery**: Creating `/users/userA` with client-backdated `createdAt` — blocked by `incoming().createdAt == request.time`.
11. **Suspended user subcollection write**: Suspended User A writes to `/users/userA/vouchers/v1` — blocked by Master Gate checking parent `status == 'active'`.
12. **Admin collection self-grant**: Regular User A attempts `setDoc('/admins/userA', ...)` — blocked by `allow write: if false` on `/admins`.
