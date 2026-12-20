# FARMER QAZ — Multi-platform Offline-First Architecture

**Status:** Accepted as the target architecture; implementation is phased.
**Decision date:** 2026-12-20
**Repository:** `igenbekmerdan-max/FARMER-QAZ-ANDROID`

## Product requirements

- One product and shared business rules across web, Android, Windows, macOS and Linux.
- Browser access and installable desktop applications.
- Offline create/read/update workflows on every supported platform.
- Automatic synchronization when connectivity returns.
- Farm-scoped authorization with owner, veterinarian, shepherd and worker roles.
- No data loss on reconnect, reload, app restart or interrupted sync.

## Target architecture

### Shared application
Keep the existing HTML/CSS/JavaScript application working while extracting platform-independent domain logic and data access behind typed interfaces. Introduce TypeScript incrementally; do not rewrite the application in one step.

### Delivery targets
- **Web:** installable PWA, service worker for the application shell and IndexedDB for local records.
- **Android:** Capacitor wrapper. Use a SQLite-backed local adapter for durable offline records; retain IndexedDB only where the existing web layer requires it during migration.
- **Desktop:** Tauri applications for Windows, macOS and Linux, with a SQLite-backed local adapter.
- **Shared code:** domain models, validation, permissions, sync protocol and UI components are shared. Platform-specific storage and device APIs are adapters.

### Backend
Supabase is the sole target backend:
- Supabase Auth for identity and sessions.
- PostgreSQL for farm, member, animal, veterinary, equipment and task records.
- Row Level Security (RLS) for farm-level authorization.
- Supabase Storage for media, with private buckets and policies.
- Realtime may be used as a notification mechanism, not as the only synchronization mechanism.

Firebase is the current backend in the repository. It must remain intact until the Supabase migration is verified. Do not introduce Firebase/Supabase dual writes. Cut over feature-by-feature only after data mapping, security policies, tests and rollback procedures are ready.

## Offline data and synchronization

### Local persistence
Define a platform-neutral repository contract. Implement adapters:
- Web/PWA: IndexedDB.
- Android: SQLite.
- Desktop: SQLite.

Persist domain records, sync metadata, pending operations and tombstones locally. Media files should be stored locally with a durable upload queue and uploaded only after connectivity returns.

### Outbox protocol
Every local mutation creates an outbox operation in the same local transaction as the record change. Each operation carries:
- globally unique `operation_id` (idempotency key),
- `farm_id`, `entity_type`, `entity_id`,
- operation type and payload,
- base server version / last-known `updated_at`,
- local creation timestamp and retry metadata.

The sync worker:
1. Detects connectivity but does not assume that an online signal means the API is reachable.
2. Authenticates and confirms the current user and farm membership.
3. Pushes pending operations in dependency order using idempotent server handling.
4. Pulls server changes using a stable cursor/version.
5. Marks operations acknowledged only after server confirmation.
6. Retries transient failures with exponential backoff and jitter.
7. Preserves pending operations across logout, restart and app upgrades; user-scoped data is isolated and locked after logout.

### Conflict policy
- Different-field edits may be merged only where the domain rules prove that this is safe.
- Concurrent edits to the same critical field (animal identity, treatment, vaccination, withdrawal dates, ownership or membership) create a visible conflict; never silently use last-write-wins.
- Deletions use tombstones until all relevant clients have synchronized.
- Audit events record actor, device, operation and server acceptance time.

### Authentication and offline limits
A user must authenticate online at least once on a device before offline access can be enabled. Offline access is limited to previously synchronized data and the locally cached authorization snapshot. Expired credentials, revoked memberships and role changes cannot be authoritatively checked while disconnected; sensitive actions must remain queued or blocked until the server revalidates access. Do not store service-role keys or other privileged secrets in any client.

## Security baseline

- RLS enabled on every exposed user-data table.
- Policies check both authenticated identity and active farm membership/role; `TO authenticated` alone is insufficient.
- Never authorize using user-editable user metadata.
- Supabase publishable key only in client applications; service-role/secret keys stay server-side.
- Private Storage buckets with farm-scoped policies.
- Validate server-side all sensitive mutations, role changes and veterinary records.
- Enable leaked-password protection and verify email/password configuration.
- Export, logout and account deletion flows must account for locally cached data.

## Phased delivery

1. **Audit and baseline:** inventory Firebase usage, current data model, rules, functions, service worker, tests and Supabase policies. Preserve production behavior.
2. **Architecture foundation:** add platform-neutral repository contracts, migration docs and CI checks on a dedicated branch.
3. **Supabase vertical slice:** implement and test sign-in, farm membership and animal CRUD in a non-production/test environment. No dual writes.
4. **Offline foundation:** local adapters, transactional outbox, pull cursor, retries, conflict UI and migration tests.
5. **Web/PWA:** verify install, offline reload, CRUD, sync and multi-device conflicts.
6. **Android:** Capacitor + SQLite adapter, device tests, media queue and signed APK.
7. **Desktop:** Tauri + SQLite adapter and installers for Windows, macOS and Linux.
8. **Cutover and hardening:** backup, data migration, security review, staged release, monitoring and rollback plan.

## Acceptance criteria

A platform is not considered offline-ready until automated and physical-device tests prove:
- first online sign-in and initial sync;
- app restart while offline;
- create/edit/delete offline;
- no loss after forced close or power interruption;
- reconnect and idempotent sync without duplicates;
- simultaneous edits produce the defined conflict outcome;
- farm A cannot read or mutate farm B data;
- logout prevents access to the previous user's cached records;
- media upload resumes after reconnect.

## Explicit non-goals for the first release

Do not attempt a complete rewrite, add new AI features, or build every platform before the core livestock and veterinary workflows are reliable. First ship a verified vertical slice: authentication, farm membership, livestock registry and offline synchronization.
