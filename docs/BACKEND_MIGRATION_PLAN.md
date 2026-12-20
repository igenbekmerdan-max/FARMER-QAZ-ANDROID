# FARMER QAZ — Backend Migration Plan (Firebase to Supabase)

**Status:** Audit required; no production cutover authorized.

## Current observed state

- The GitHub `main` branch README and deployment notes describe Firebase Hosting, Firestore, Storage and Cloud Functions.
- The frontend includes Firebase configuration and Firebase-specific authentication/data logic.
- The current app already has an IndexedDB offline cache/outbox and a service worker.
- The connected Supabase project contains farm, member, animal, veterinary, equipment and task tables; the inspected public tables have RLS enabled. The inspected Supabase schema currently shows no records in most domain tables; this does not establish whether Firebase contains production data.
- Supabase security review reports leaked-password protection disabled. This must be addressed before production authentication rollout.

## Non-destructive migration sequence

1. Inventory every Firebase SDK import, Auth flow, Firestore collection, Storage path, Cloud Function, security rule, scheduled task and deployed environment.
2. Inventory Supabase tables, constraints, indexes, RLS policies, Storage buckets, Auth settings and Edge Functions. Verify every policy against the intended owner/vet/shepherd/worker matrix.
3. Determine whether Firebase contains user accounts or production farm records. Obtain an export/backup before any data migration.
4. Create a field-by-field mapping and explicit handling for IDs, timestamps, media paths, roles, invitations, veterinary records and audit history.
5. Build a test-only Supabase vertical slice and contract tests. Keep Firebase as the production system during this stage.
6. Run a one-time, repeatable import in a test environment; compare row counts, references, media integrity and access permissions.
7. Test rollback and freeze/write-window procedures.
8. Migrate one feature at a time. Do not dual-write to Firebase and Supabase. Do not delete Firebase resources until the Supabase cutover is accepted and backups are verified.

## Release gates

- No exposed service-role key.
- RLS negative tests prove cross-farm isolation.
- Auth registration, login, logout, password reset and session refresh pass.
- Offline outbox survives restart and is idempotent.
- Data and media reconciliation passes.
- Rollback is documented and tested.
- Leaked-password protection is enabled before public launch.


## Security audit findings to resolve before app cutover

- The inspected `public.treatments` RLS SELECT policy is currently `private.is_farm_member(farm_id)`. This allows every active farm member to read treatment rows, while the product requirement is owner/vet-only visibility. Replace it with a role-aware SELECT policy and add negative tests proving shepherd/worker accounts cannot read treatment records.
- Review the `vaccinations` read policy separately and confirm the intended visibility matrix with the product owner before changing it.
- Keep the current Firebase rules as the comparison baseline during the migration; do not assume that similarly named Supabase policies provide equivalent authorization.
- The Supabase Auth advisor reports leaked-password protection is disabled. Enable it in Auth settings before the Supabase authentication release gate.
- Review Storage object path conventions and verify cross-farm read/write isolation with two test farms and multiple roles.
