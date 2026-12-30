# FARMER QAZ — Platform architecture

## Target platforms
- Web/PWA: shared HTML, CSS and ES modules.
- Android: Capacitor 7 wraps the shared web application.
- Windows, Linux and macOS: Tauri desktop shell using the same web application.

## Architecture rules
1. Local-first: save animal records locally before network requests.
2. Cloud sync is an adapter; core data entry works without login or internet.
3. One domain model is shared by all platforms.
4. Never expose Supabase service-role or secret keys in client code.
5. Cloud records are scoped by farm and protected by PostgreSQL RLS.
6. Do not calculate veterinary dosages without a trusted Kazakhstan registry and licensed-veterinarian workflow.
7. A sync operation stays queued until the server confirms it.

## Modules
- Livestock: ear tag, species, breed, sex, color, birth date, weight, group, owner and photos.
- Veterinary: emergency alerts, treatment and vaccination history, meat/milk withdrawal dates.
- Tasks: assignment, deadlines and completion evidence.
- Equipment: vehicle registry, engine hours/odometer and maintenance reminders.
- Maps: GPS capture, pasture points and fences.
- Reports: CSV exports and herd statistics.
- Sync: durable outbox, retries and conflict review.

## Current implementation slice
- `public/core/domain.mjs`: shared animal validation, normalization and outbox operation format.
- `public/core/local-store.mjs`: IndexedDB repository for animal records and a durable sync outbox.
- These modules are additive. The existing UI is not replaced until integration and regression tests pass.

## Remaining integration
- Connect the livestock screen to `localStore`.
- Connect veterinary, tasks and equipment screens to the same repository pattern.
- Add cloud sync against the existing Supabase schema.
- Add Tauri desktop packaging and verify Android builds.
- Test restore, duplicate ear tags, offline restarts, sync conflicts and real-device storage.
