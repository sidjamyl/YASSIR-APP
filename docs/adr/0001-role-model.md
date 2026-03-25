# ADR 0001: Canonical Role Model

- Status: Accepted
- Date: 2026-03-25

## Context

The application uses role-based behavior across authentication, route protection, dashboard visibility, passport access, and sub-account switching. Historical traces in the repository are not perfectly aligned:

- runtime auth and middleware behavior consistently act as if `1 = administrator`, `2 = employee`, `3 = manager`
- some historical seed logic suggests a different mapping for employee and manager

This mismatch is dangerous because role IDs are used in both navigation and authorization logic.

## Decision

The canonical runtime role model for this application is:

- `1 = administrator`
- `2 = employee`
- `3 = manager`

All future product, API, middleware, and testing work should treat that mapping as the source of truth unless an explicit migration project redefines the role model end-to-end.

## Rationale

This decision follows live application behavior rather than historical scaffolding:

- dashboard protection and manager blocking rules depend on it
- passport access assumptions depend on it
- login and role-switch flows depend on it
- existing agent context and feature docs already standardize on it

Choosing runtime behavior as the source of truth is safer than retroactively trusting old seed data.

## Consequences

- Any code that hardcodes role IDs must stay aligned with this mapping.
- Any new tests for access control should assert this mapping directly.
- Any cleanup of `prisma/seed.js` or role bootstrap logic must preserve effective runtime behavior.
- Any attempt to change role IDs in production would be a data migration project, not a small refactor.

## What Must Be Verified When Touching Roles

1. Login redirects
2. Middleware route protection
3. Dashboard access boundaries
4. Passport self-access rules
5. Sub-account role switching
6. Manager-only versus admin-only visibility

## Rejected Alternatives

### Trust the historical seed script

Rejected because it conflicts with actual runtime behavior and would risk breaking access control in production.

### Replace numeric IDs with a quick enum refactor everywhere

Rejected for now because the current app, database, and production deployment flow are tightly coupled to the existing shape. A safe migration would require a broader change plan.

## Notes For Future Migration Work

If the team ever wants to redesign roles more deeply, the change should be treated as a dedicated project with:

- production data review
- backward-compatible intermediate states
- updated seed logic
- updated tests
- explicit deploy safety review
