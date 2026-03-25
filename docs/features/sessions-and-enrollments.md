# Sessions And Enrollments

## Purpose

This module turns catalog training into scheduled delivery events, manages who can join them, and tracks the operational side of attendance.

## Primary Actors

- Administrator
- Manager
- Employee

## Core Entities

- `Session`
- `SessionInscription`
- `InscriptionService`
- `Seance`
- `Presence`

## Key Workflows

### Session planning

- An administrator creates a session from a training entry.
- The session captures dates, registration window, quota, location, seat, partner, trainer, budgets, and tax flag.
- Session status is computed from dates and can also be stored explicitly.

### Eligibility and self-enrollment

- Employees can view sessions eligible for their current position or generic sessions.
- Eligible sessions exclude sessions the employee is already enrolled in.
- Self-enrollment creates a pending session inscription.

### Enrollment management

- Administrators review session inscriptions.
- They can accept and convert an inscription into training, reject it, or update its service costs.
- Managers mainly review scoped data for their employees.

### Delivery tracking

- Sessions can contain multiple dated sub-sessions (`Seance`).
- Attendance is tracked per enrolled employee and per sub-session.

## Permissions

- Administrators create, edit, validate, reject, and enrich enrollments.
- Managers can access session views but have a narrower operational scope.
- Employees can only interact through eligible-session and passport-side flows.

## Main UI Surfaces

- `app/dashboard/sessions/page.tsx`
- `app/dashboard/sessions/[id]/page.tsx`
- session creation and edit dialogs
- enrollment management and attendance management components

## Main API Surfaces

- `/api/sessions`
- `/api/sessions/[id]`
- `/api/sessions/[id]/compatible-users`
- `/api/sessions/[id]/all-compatible-users`
- `/api/sessions/[id]/inscriptions`
- `/api/utilisateurs/[id]/sessions_eligibles`
- `/api/sessions/[id]/seances`
- `/api/sessions/[id]/seances/[seanceId]/presences`

## Business Rules

- Session end date must be after session start date.
- Registration opening must be before registration closing.
- Registration must open before the session starts.
- Registration closing must be no later than `duree` days before session end.
- Position-specific training only accepts compatible employees.
- Quota limits validation decisions, not just raw pending enrollment count.

## Agent Notes

- This module drives several downstream modules: competency validation, budgeting, documents, and exports.
- Be careful with date rules because they are enforced both in UI flows and API handlers.
- Service costs live on inscriptions, not on sessions or training assignments.
