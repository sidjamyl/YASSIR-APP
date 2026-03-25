# Competency Validation

## Purpose

This module transforms completed learning activity into validated employee competence that can appear in the passport and reporting outputs.

## Primary Actors

- Administrator
- Manager

## Core Entities

- `FormationAssignee`
- `SessionInscription`
- `Presence`
- `Mobilite`

## Key Workflows

### Manual assignment

- A training can be assigned directly to an employee.
- The assignment is tied to the employee's mobility context.
- Non-generic training checks position compatibility before assignment.

### Enrollment conversion

- When an enrollment is accepted, it can be converted into a `FormationAssignee`.
- The resulting assignment inherits the training, employee, current mobility, and related session.

### Progress updates

- Assigned training moves through `non_faite`, `en_cours`, and `completee`.
- Dates and evidence from the related session can feed the assigned training record.

### Competence validation

- Managers validate or reject competence on completed training.
- The validation queue focuses on assignments that are complete and still pending manager review.

## Permissions

- Administrators can create assignments and update progress.
- Managers validate competence for scoped employees.
- Employees mainly consume the final result through the passport.

## Main UI Surfaces

- `app/dashboard/formations/validation/page.tsx`
- employee assigned training lists
- session enrollment management actions for converted enrollments

## Main API Surfaces

- `/api/formations-assignees`
- `/api/formations-assignees/[id]`
- `/api/formations-assignees/[id]/valider`
- `/api/sessions/[id]/inscriptions/[inscriptionId]/formation-assignees`

## Business Rules

- A `FormationAssignee` belongs to one employee, one training, and one mobility.
- Session-derived training assignments preserve the trace back to the originating session.
- Pending validation logic typically means:
  - training status is `completee`
  - `competence_acquise = en_attente`
  - `valide_par_manager = en_attente`

## Agent Notes

- The `/valider` route mixes validation behavior with some older assignment-related logic; inspect carefully before refactoring.
- Mobility context matters. A training assignment is not just a user-to-training link.
- Completion, competence validation, and manager validation are distinct states and should not be collapsed carelessly.
