# Spootify Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `/users/{userId}` document and `/users/{userId}/playlists/{playlistId}` sub-document belongs exclusively to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **Master Gate Relational Sync**: Creating, reading, updating, or deleting a playlist in `/users/{userId}/playlists/{playlistId}` requires that the parent `/users/{userId}` document exists and is owned by `request.auth.uid`.
3. **Zero PII Exposure**: No email addresses, phone numbers, or physical addresses are stored in Firestore documents; only non-PII `uid`, `displayName`, `photoURL`, and music library state are persisted, and read access is strictly locked to the document owner (`request.auth.uid == userId`).
4. **Strict Volumetric & Schema Bounds**: All string fields have explicit `.size()` and regex checks; all arrays (`likedTrackIds`, `downloadedTrackIds`, `trackIds`) are strictly bounded (`size() <= 100`) and type-guarded; all timestamps (`updatedAt`) are verified against `request.time`.

## 2. The "Dirty Dozen" Payloads
1. **Unauthenticated Write**: `auth = null` attempting `create` on `/users/user_1`.
2. **Unverified Email Spoof**: `auth.uid = 'user_1', email_verified = false` attempting `create` on `/users/user_1`.
3. **Cross-User Profile Read (PII/Privacy Leak)**: `auth.uid = 'attacker'` attempting `get` on `/users/victim`.
4. **Identity Spoofing in Payload**: `auth.uid = 'user_1'` creating `/users/user_1` with `{ uid: 'victim_uid' }`.
5. **Shadow / Ghost Field Injection**: `auth.uid = 'user_1'` updating `/users/user_1` with `{ isAdmin: true }`.
6. **ID Poisoning Attack**: `auth.uid = 'user_1'` creating `/users/user_1/playlists/invalid$id!with@spaces`.
7. **Array Exhaustion Attack**: `auth.uid = 'user_1'` writing `likedTrackIds` with 500 elements (`> 100`).
8. **Array Element Type Poisoning**: `auth.uid = 'user_1'` writing `likedTrackIds: [12345]`.
9. **Client Timestamp Forgery**: `auth.uid = 'user_1'` sending a forged past/future `updatedAt` timestamp (`!= request.time`).
10. **Immutable Owner Mutation**: `auth.uid = 'user_1'` updating `uid` on `/users/user_1` or `ownerId` on `/users/user_1/playlists/pl_1`.
11. **Orphaned Subcollection Write**: `auth.uid = 'user_1'` creating `/users/user_1/playlists/pl_1` when parent `/users/user_1` does not exist.
12. **Unauthorized List Scraping**: `auth.uid = 'attacker'` attempting `list` on `/users/victim/playlists`.
