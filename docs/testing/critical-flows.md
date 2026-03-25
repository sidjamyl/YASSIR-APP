# Critical Flows

This file defines the minimum behavior that should be checked whenever the application changes. It is intended for agents, reviewers, and future E2E expansion work.

## Priority 1: Access Control

### Login And Redirects

Verify that:

- an administrator can log in and reach the dashboard
- a manager can log in and reach the dashboard
- an employee can reach only their own passport experience
- an inactive user cannot authenticate

Existing coverage:

- `e2e/tests/auth.spec.ts`

## Priority 2: Route Protection

Verify that:

- unauthenticated users are redirected away from protected routes
- managers are blocked from admin-only areas such as positions, partners, and budgets
- employees cannot open another employee's passport by changing the URL

Existing coverage:

- `middleware.ts` behavior
- partial auth coverage in `e2e/tests/auth.spec.ts`

## Priority 3: Employee Creation And Hierarchy

Verify that:

- an administrator can create an employee
- manager assignment is reflected correctly
- the employee detail pages load without missing related data
- deactivation blocks future authentication without deleting history

Existing coverage:

- `e2e/tests/employees.spec.ts`
- `e2e/tests/manager.spec.ts`

## Priority 4: Mobility And Position Logic

Verify that:

- a current mobility can be added or updated correctly
- required and eligible training changes when the current position changes
- there is no accidental overlap that produces ambiguous current mobility behavior

Existing coverage:

- `e2e/tests/postes.spec.ts`
- `e2e/tests/validation.spec.ts`

## Priority 5: Training Catalog Integrity

Verify that:

- catalog training can be created and edited
- generic versus position-specific behavior remains correct
- training relations to positions and partners remain valid

Existing coverage:

- `e2e/tests/formations.spec.ts`
- `e2e/tests/partenaires.spec.ts`

## Priority 6: Session Planning And Date Rules

Verify that:

- a session can be created from a training
- date validation rules are enforced
- quota and operational fields persist correctly
- editing a session does not break existing inscriptions or linked documents

Existing coverage:

- `e2e/tests/sessions.spec.ts`
- `e2e/tests/edge-cases.spec.ts`

## Priority 7: Enrollment And Validation

Verify that:

- an employee can self-enroll only in eligible sessions
- duplicate inscription creation is blocked
- administrators can accept and reject inscriptions
- validated inscriptions remain linked to downstream training records

Existing coverage:

- `e2e/tests/sessions.spec.ts`
- `e2e/tests/validation.spec.ts`

## Priority 8: Attendance And Delivery Tracking

Verify that:

- session sub-sessions can be managed
- attendance persists per employee and per sub-session
- full absence affects budget and reporting behavior as expected

Existing coverage:

- partial coverage through session and validation specs
- likely still needs stronger targeted E2E coverage

## Priority 9: Passport Visibility

Verify that:

- the employee sees their own assigned training in the passport
- current position and progression sections stay coherent after mobility changes
- manager and admin changes do not leak data into the wrong passport

Existing coverage:

- `e2e/tests/passeport.spec.ts`

## Priority 10: Documents And Evidence

Verify that:

- administrators can upload multiple support documents on session create and edit
- administrators can upload certificates from employee training pages and validated session inscription flows
- employees can view supported files in-browser and download unsupported ones
- employees only see supports after the relevant validation path
- employees only see their own certificates

Existing coverage:

- this is a newly critical area and should be expanded with dedicated E2E tests

## Priority 11: Budgets, Reporting, And Exports

Verify that:

- session pedagogical budgets and inscription service costs both contribute correctly
- fully absent employees are excluded where expected
- yearly summaries and register exports still generate valid output

Existing coverage:

- `e2e/tests/budget.spec.ts`
- `e2e/tests/dashboard.spec.ts`

## Suggested Smoke Suite Before Shipping High-Risk Changes

Run at least these scenarios:

1. Log in as admin, create or edit a session, validate one inscription, and confirm the employee sees the result in the passport.
2. Log in as employee, self-enroll in an eligible session, and confirm duplicate inscription is blocked.
3. Upload session supports and assigned-training certificates as admin, then verify passport visibility as the employee.
4. Change an employee's current mobility and confirm eligible sessions and passport sections still make sense.
5. Open budget and reporting views after a session-related change.

## Agent Guidance

- If you touch auth, always recheck both middleware and redirect behavior.
- If you touch session validation, recheck passport and budgets.
- If you touch mobility, recheck eligibility and assigned training ownership.
- If you touch exports or reporting, assume silent regressions are possible even when the UI looks fine.
