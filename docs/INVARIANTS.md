# Invariants

This file captures the rules that agents and developers should treat as non-negotiable unless a coordinated product and data migration effort has been explicitly approved.

## Why This File Exists

The application mixes HR data, training delivery, competency validation, passport self-service, and production deployment constraints. Many pieces still work because multiple modules silently agree on the same assumptions. Breaking one of these assumptions can create authorization bugs, orphan data, bad reporting, or production data loss.

## Access And Identity Invariants

- The canonical runtime role mapping is `1 = administrator`, `2 = employee`, `3 = manager`.
- Route protection must continue to enforce dashboard access for administrators and managers only.
- Passport access must remain limited to the matching employee identity. An employee must not be able to open another employee's passport by changing the URL.
- Manager access is narrower than administrator access. Managers may see dashboard data, but they must stay blocked from admin-only modules such as positions, partners, and budgets unless product rules explicitly change.
- Inactive users must not authenticate.
- A single person may carry multiple role contexts through sub-accounts, but that does not create a new business identity.

## Organization And Workforce Invariants

- A `Mobilite` is the source of truth for the employee's position over time.
- At most one mobility should be treated as the active current mobility for operational flows.
- A new current mobility should not leave multiple overlapping active mobilities for the same employee.
- Manager history is temporal data, not a display-only convenience. Changes to manager assignment can affect downstream visibility and validation scope.

## Training Domain Invariants

- A `Formation` belongs to the catalog and is not the same thing as a `Session`.
- A `Session` is one scheduled delivery instance of exactly one catalog training.
- A position-specific training remains position-scoped through compatibility rules. Generic training is the exception, not the default interpretation.
- A validated session inscription may be converted into exactly one `FormationAssignee`.
- A `FormationAssignee` belongs to exactly one employee, one training, and one mobility. It may also reference the originating session.
- Training progress and competency validation are related but different concerns. Do not collapse progress status, manager validation, and competency acquisition into one flag.

## Session And Enrollment Invariants

- Session end date must be after session start date.
- Registration opening must be before registration closing.
- Registration opening must be before the session starts.
- Registration closing must remain no later than the configured session duration window expected by the product logic.
- Eligible sessions for self-enrollment are based on the employee's current mobility and generic-session rules.
- An employee must not be able to create duplicate inscriptions for the same session.
- Budget and service costs are not the same thing. Session pedagogical cost lives on the session; travel, lodging, and meal costs live on the validated inscription.
- Attendance is tracked per `Seance` and per enrolled employee, not only at session level.

## Document Invariants

- Session support files belong to the `Session`.
- Training certificates belong to the `FormationAssignee`, not directly to the session.
- Only administrators may upload support files or certificates.
- Employees can consult support files only after the relevant session enrollment has been validated or converted into assigned training.
- Employees can consult certificates only for their own assigned training records.
- Documents are currently stored in the database. Large-file behavior is therefore constrained by database limits as well as application limits.
- The functional upload limit is currently `50 MB` per file.

## Reporting And Budget Invariants

- Yearly budget views aggregate both pedagogical session budgets and inscription-level service budgets.
- Fully absent employees are excluded from some budget totals. Reporting changes must preserve that rule unless business owners redefine it.
- Excel exports depend on business mapping conventions and templates. Data shape changes can silently break exports even if the UI still works.

## Deployment And Schema Invariants

- The production deployment path is `deploy.sh`, not a traditional managed migration pipeline.
- `deploy.sh` performs a SQL backup, runs `prisma/pre-migration.js`, then runs `prisma db push --accept-data-loss`.
- Because production is deployed through `db push`, schema safety depends on making changes that are additive and backward-compatible.
- The safest database changes are new tables, nullable columns, non-breaking indexes, and new relations that do not invalidate existing rows.
- Destructive renames, drops, or incompatible type changes must be treated as high risk and require a carefully designed pre-migration strategy.
- If a breaking schema change is truly unavoidable, `prisma/pre-migration.js` is the first place to evaluate, and the change must still preserve existing production data.
- The generated Prisma client under `prisma/generated/client` is part of the effective runtime contract and must be regenerated when the schema changes.

## Source-Of-Truth Heuristics

- For role behavior, trust runtime auth logic, middleware, and actual protected routes more than the historical seed file.
- For session date rules, trust the session form and API validation behavior together.
- For passport visibility, trust API authorization and route checks more than frontend-only hiding.
- For production safety, trust the deployment script and pre-migration code over migration assumptions imported from other Prisma projects.

## Change Review Questions

Before shipping a change, answer yes to all of these:

1. Does this keep existing production data readable without manual intervention?
2. Does this preserve role-based access boundaries for administrator, employee, and manager?
3. Does this keep the session-to-inscription-to-assigned-training chain coherent?
4. Does this keep passport document visibility scoped to the correct employee?
5. Does this still deploy safely through `deploy.sh` without requiring direct server access?
