# Documents And Training Evidence

## Purpose

This module stores and exposes the files that prove or support training delivery: session supports and training attestations.

## Primary Actors

- Administrator
- Manager
- Employee

## Core Entities

- `SessionSupportDocument`
- `FormationAttestationDocument`
- `Session`
- `FormationAssignee`

## Key Workflows

### Session support management

- An administrator uploads one or more files to a session.
- Supports are available from session details and from the employee passport once the employee is entitled to see them.

### Attestation management

- An administrator uploads one or more attestation files to a specific training assignment.
- Attestations can be managed from employee training views and from validated session enrollments.

### Preview and download

- The app offers browser preview when the file MIME type is safe and natively supported.
- It also offers download access.

## Permissions

- Upload and delete: administrator only
- View session supports:
  - administrator always
  - employee when the related enrollment is validated or the session has been converted into assigned training
  - manager for scoped employees
- View attestations:
  - administrator always
  - employee for their own training assignment
  - manager for scoped employees

## Main UI Surfaces

- session creation and edit form
- session details page
- employee assigned training list
- validated enrollment actions
- passport training sections
- shared training document components

## Main API Surfaces

- `/api/sessions/[id]/supports`
- `/api/sessions/[id]/supports/[supportId]`
- `/api/formations-assignees/[id]/attestations`
- `/api/formations-assignees/[id]/attestations/[attestationId]`

## Business Rules

- Supports belong to sessions.
- Attestations belong to assigned training records, not directly to sessions.
- Files are stored in the database.
- Current functional limit is `50 MB` per file.

## Agent Notes

- The main operational risk is not the UI but large binary storage inside MySQL.
- File access logic depends on both role and business state; do not reduce it to simple ownership checks.
- These documents now appear in multiple product surfaces, so regressions are easy to miss if only one page is tested.
