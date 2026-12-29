# NagodJet Firestore Security Specification

## 1. Roles & Authorization
- **Bootstrapped Super Admin**: Verified Google account `klccjewellaery@gmail.com` (`request.auth.token.email_verified == true`) OR document presence in `/admins/{request.auth.uid}`.
- **Staff Roles** (`/staffRoles/{uid}`): `super_admin`, `admin`, `sub_agent`, `moderator` with granular boolean permissions (`canManageChat`, `canViewProofs`, `canManageDeposits`, `canManageWithdraws`, `canManageUsers`, `canManageGateways`, `canBroadcast`, `canManageGames`, `canManageRoles`, `canSyncFirebase`).
- **Chat-Only Moderator**: Allowed strictly to read/write `/supportThreads` and `/supportThreads/{userId}/messages` when `canManageChat == true`; denied access to `/users`, `/users/{id}/private`, `/transactions`, `/gateways`, `/staffRoles`, and `/syncSnapshots`.

## 2. PII Isolation
- Non-PII summary/financial totals live in `/users/{userId}`.
- Sensitive phone numbers, bound wallets, IP addresses, and device IDs are isolated in `/users/{userId}/private/info` — accessible only to verified admins or `canManageUsers` staff.

## 3. Data Validation & Integrity
- Strict `hasAll`/`hasOnly` allow-lists on document creation.
- Validated document ID format (`isValidId`) preventing malformed keys.
- Finite numeric checks and bounded string lengths on all writable fields.
- Screenshot proof `imageUrl` strictly capped at `<= 360000` chars to remain well below Firestore's 1MB document limit.
- Default-deny catch-all rule (`match /{document=**} { allow read, write: if false; }`).
- `allow list` enforced through verified admin/staff checks or `resource.data.active == true` (for public broadcast notifications).

## 4. Public Data
- `/notifications/{notifId}`: readable only when `resource.data.active == true` (or by admin/broadcast staff).
- `/gateways/{gatewayId}`: non-secret gateway limits/mode only; merchant secrets remain exclusively in server/Cloudflare KV.
- `/test/connection`: read-only health check document.
