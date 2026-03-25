# Deploy And Rollback Runbook

## Primary Rule

The main production rule for this project is simple:

**Prefer no destructive schema change over any clever migration plan.**

Production is deployed through `deploy.sh` on infrastructure the maintainer cannot directly inspect during deployment. Because of that, the safest path is to keep database changes small, additive, and backward-compatible so deployment does not require manual intervention and does not risk data loss.

If a change can be implemented without modifying existing columns or relationships in a breaking way, that option should be preferred.

## Why This Matters

The current production deployment path is not a traditional migration pipeline. `deploy.sh`:

1. pulls the latest Docker image
2. creates a SQL backup of the production database
3. replaces the application container
4. runs `node prisma/pre-migration.js`
5. runs `npx prisma db push --accept-data-loss`
6. regenerates the Prisma client
7. restarts the container

This means production safety depends heavily on schema compatibility. `db push --accept-data-loss` is acceptable only when the schema change itself has been designed to avoid destructive outcomes.

## Golden Rules Before Any Release

- Prefer adding new tables over modifying old ones.
- Prefer adding nullable columns over renaming or dropping columns.
- Prefer dual-read or transitional logic over one-shot breaking refactors.
- Never assume direct server access will be available during incident response.
- Never treat the automatic SQL backup as permission to take schema risks.
- If a change touches Prisma schema, review `prisma/pre-migration.js` before shipping.

## Safe Change Patterns

These are usually acceptable:

- new tables
- new nullable columns
- new non-breaking relations
- new indexes
- new API routes
- new UI surfaces reading existing data
- additive file/document features

These are risky and should be avoided by default:

- dropping columns
- renaming columns
- changing column types with existing production data
- moving data between tables without a transitional phase
- changing required foreign keys on populated tables
- rewriting role IDs or core identity relationships

## Pre-Deploy Checklist

Before merging a release candidate:

1. Confirm the feature can deploy without manual production intervention.
2. Confirm schema changes are additive or backward-compatible.
3. Review `deploy.sh` impact if Prisma schema changed.
4. Review `prisma/pre-migration.js` if any breaking legacy data shape may exist.
5. Run:
   - `npx prisma validate --schema=prisma/schema.prisma`
   - `npx prisma generate --schema=prisma/schema.prisma`
   - `npm run build`
   - `npx tsc --noEmit`
6. Smoke-check:
   - login
   - dashboard
   - passport
   - the changed admin flows
   - the changed employee-facing flows

## Recommended Release Strategy

When a change touches data shape:

1. First ask whether the same product goal can be reached with a new table or additive relation.
2. If yes, choose the additive design.
3. If no, design a backward-compatible intermediate state.
4. Only then evaluate whether `pre-migration.js` needs a new idempotent step.
5. Avoid removing the old structure in the same release unless it is proven unnecessary and safe.

## If A Breaking Change Seems Unavoidable

Treat it as a special project, not a routine release.

Required mindset:

- preserve all current rows
- make pre-migration idempotent
- support both old and new read paths during transition if needed
- avoid any dependency on manually logging into production servers

Minimum required preparation:

1. Write the exact before/after data shape.
2. Identify all populated tables and foreign keys involved.
3. Add a `pre-migration.js` step if existing data must be copied or transformed before `db push`.
4. Rehearse the change locally on production-like data.
5. Verify record counts before and after.

If this level of preparation is not feasible, the change should not ship.

## Deployment Procedure

The operational deployment is handled by `deploy.sh`. The practical expectations are:

1. Build and publish the Docker image used by production.
2. Ensure the application starts correctly with the new code before asking production to deploy.
3. Ensure any schema change has already been reviewed against the rules in this document.
4. Run `deploy.sh`.
5. Verify the application restarts cleanly and core flows work.

## Rollback Reality

Rollback is possible in theory, but it is not the primary safety mechanism. The primary safety mechanism is avoiding dangerous schema changes in the first place.

Practical rollback options depend on the failure mode:

- If the new image is bad but the schema is still compatible, redeploying the previous image is the simplest recovery path.
- If a schema change damaged compatibility, recovery may require restoring the SQL backup created by `deploy.sh`.
- If data was transformed incorrectly, the backup may be the only trustworthy recovery source.

Because the maintainer does not have routine direct server access, rollback should be considered slower and more stressful than simply avoiding risky schema changes up front.

## Emergency Recovery Notes

`deploy.sh` already prints the general restore command pattern when pre-migration fails. The backup file created during deployment is therefore a critical artifact and should be preserved.

In an incident:

1. Stop making further schema changes.
2. Identify whether the problem is code-only or schema-and-data.
3. If code-only, prefer redeploying the last known good image.
4. If schema-and-data, use the SQL backup as the recovery anchor.
5. After stabilization, document what assumption failed before attempting another deployment.

## Agent Guidance

- Do not propose destructive schema refactors as routine cleanup.
- Do not assume Prisma migrations are the deployment source of truth here.
- If you can solve a problem with a new table instead of modifying a populated one, that is usually the correct choice for this project.
- When in doubt, optimize for zero data loss and zero manual intervention.
