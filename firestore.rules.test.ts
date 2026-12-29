/**
 * Security Rule Verification Specification for NagodJet Firestore
 *
 * Manual / Emulator Test Matrix:
 * 1. Unauthenticated access:
 *    - GET /users/u1 -> DENY
 *    - GET /users/u1/private/info -> DENY
 *    - LIST /transactions -> DENY
 *    - LIST /notifications where active == true -> ALLOW
 *    - GET /notifications/inactive_1 where active == false -> DENY
 * 2. Chat-only Moderator (staffRoles/{uid} with canManageChat: true, all others false):
 *    - LIST /supportThreads -> ALLOW
 *    - CREATE /supportThreads/u1/messages/m1 with text <= 1200 and imageUrl <= 360000 -> ALLOW
 *    - CREATE /supportThreads/u1/messages/m2 with imageUrl > 360000 -> DENY
 *    - LIST /transactions -> DENY
 *    - GET /users/u1/private/info -> DENY
 *    - CREATE /staffRoles/s2 -> DENY
 * 3. Bootstrapped Super Admin (klccjewellaery@gmail.com, email_verified: true):
 *    - CREATE /admins/{uid} matching own uid/email -> ALLOW
 *    - CREATE /syncSnapshots/sync_1 -> ALLOW
 *    - UPDATE /syncSnapshots/sync_1 -> DENY (immutable audit trail)
 *    - DELETE /admins/{uid} -> DENY (immutable admin marker)
 */
export const FIRESTORE_RULES_TEST_CASES = 12;
