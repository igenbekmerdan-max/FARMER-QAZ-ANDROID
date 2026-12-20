# FARMER QAZ — Customer Experience & Retention Requirements

## Purpose

FARMER QAZ should become a tool farmers return to because it saves time, protects farm records, and helps them make better operational decisions. Reliability and usefulness take priority over decorative features.

## Five non-negotiable customer promises

1. **Fast launch:** the app opens quickly and shows the last available farm data without waiting for a network connection.
2. **Fast animal registration:** a basic animal record can be saved in 30–60 seconds. Optional details and media can be added later.
3. **Reliable offline work:** users can create, view, and edit permitted records offline. Local writes are durable and queued for synchronization.
4. **Mistake recovery:** users can edit records, see who changed them, undo reversible actions where safe, and restore deleted records during a defined recovery period.
5. **Measurable value:** the app reduces time spent on routine records, prevents missed deadlines, and makes costs, income, and animal history easier to understand.

## Additional retention requirements

### 1. Low-friction daily workflows
- Quick actions for adding an animal, recording treatment, vaccination, weight, birth, sale, and death.
- Reuse farm defaults and recent values to reduce typing.
- Allow optional fields to be completed later.
- Search by ear tag, name, owner, or other available identifier.
- Support batch actions for legitimate group operations, with a review step before saving.

### 2. Reminders that lead to action
- Configurable reminders for vaccination, treatment follow-up, calving, withdrawal periods, tasks, and equipment maintenance.
- Show due, upcoming, and overdue items clearly.
- Do not issue duplicate reminders after a task is completed.
- Offline reminders must use already-synced schedules; explain when a reminder cannot be refreshed from the server.

### 3. Complete animal and farm history
- A single timeline for each animal: registration, weight, treatment, vaccination, movement, birth, sale, and other events.
- Clear dates, responsible user, and edit history.
- Preserve links between treatment records, medicines, and withdrawal periods.

### 4. Farm finances and practical reports
- Record income and expenses with date, category, amount, and optional animal/equipment link.
- Show understandable totals and period comparisons.
- Export records for backup and use outside the app.
- Clearly distinguish user-entered figures from calculated estimates.

### 5. Roles and privacy
- Provide clear roles and least-privilege permissions for owner, veterinarian, shepherd, and worker.
- Treatment records are visible only to the farm owner and authorized veterinarian, as required by the product policy.
- Enforce permissions on the server and local UI; hiding a screen is not security.
- Test that unauthorized roles cannot read records through direct API requests.

### 6. Data protection and portability
- Automatic backup/synchronization when online, plus a user-accessible export.
- Soft-delete with a recovery window for supported records.
- Show sync state and unresolved conflicts; never silently discard critical edits.
- Protect locally cached farm data on logout and shared devices.
- Provide a tested restore process, not just a backup button.

### 7. Simple, accessible interface
- Kazakh and Russian interface language support.
- Clear labels, readable text, large touch targets, and minimal navigation depth.
- Useful empty states that explain the next action.
- Avoid unnecessary animations and heavy screens that slow down older or low-powered devices.

### 8. Trust and support
- Show when data was last synchronized.
- Explain errors in plain language and provide a safe next step.
- Provide an in-app way to report a problem and attach diagnostic information only with user consent.
- Never claim that a record is backed up or synchronized until the operation is confirmed.

## MVP priority

### P0 — required before a real farmer pilot
- Fast app startup and reliable local persistence.
- Animal registration in 30–60 seconds, with optional details later.
- Offline animal list, search, create, and edit.
- Visible sync status, retry handling, and no silent data loss.
- Edit history and recovery for accidental deletion.
- Owner/veterinarian-only treatment privacy, verified with negative permission tests.
- Basic vaccination and withdrawal-period reminders.

### P1 — next after core reliability
- Animal timeline and batch operations.
- Farm income/expense tracking and simple reports.
- Equipment service reminders.
- Data export and tested restore flow.
- Better multi-user task and role workflows.

### P2 — later expansion
- Advanced analytics and recommendations.
- Map and pasture planning enhancements.
- Integrations and additional automation.

## Acceptance tests

A feature is not complete until it passes relevant tests:

- App opens and displays previously synchronized data in airplane mode.
- User can register an animal offline, force-close the app, reopen it, and still see the record.
- Reconnecting synchronizes the record once, without duplicates.
- A failed sync is visible and retryable.
- Concurrent edits to critical fields produce a conflict that the user can resolve.
- Deleted records can be restored within the supported recovery period.
- Shepherd/worker accounts cannot read treatment records through either UI or direct API access.
- A user can export farm data and restore it in a documented test.
- Reminders stop or update after the related task is completed.
- Core flows remain usable on a modest Android phone and in a desktop browser.

## Product decision rule

When choosing what to build next, prioritize in this order:
1. Protect data and privacy.
2. Make core farm workflows reliable offline.
3. Save the farmer time.
4. Demonstrate financial or operational value.
5. Add convenience and advanced features.

Do not prioritize visual novelty over reliability.
