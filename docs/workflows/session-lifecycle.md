# Session Lifecycle

## Goal

Describe how a training session moves from planning to delivery, validation, evidence storage, and downstream reporting.

## Actors

- Administrator
- Manager
- Employee

## Core Entities

- `Formation`
- `Session`
- `SessionInscription`
- `InscriptionService`
- `Seance`
- `Presence`
- `FormationAssignee`
- `SessionSupportDocument`
- `TrainingCertificateDocument`

## Lifecycle Overview

### 1. Plan The Session

An administrator creates a session from a catalog training. The session captures the operational envelope of the delivery:

- training reference
- start and end dates
- registration opening and closing dates
- quota
- location and seat
- trainer and partner
- pedagogical budget and tax fields
- validation delay and status data

At creation or later edit time, the administrator may also upload one or more support documents. These files belong to the session itself.

## 2. Open Enrollment

Once the session exists and its registration window is valid, employees can discover it through eligibility flows if:

- the training is generic, or
- the training is compatible with the employee's current mobility position

Eligibility should exclude sessions the employee has already joined.

## 3. Receive Enrollment Requests

Employees self-enroll through the eligible sessions flow. This creates a pending `SessionInscription`.

Administrators may also review compatible employees and operationally manage inscriptions from the session detail view.

## 4. Review And Validate Enrollment

An administrator reviews pending inscriptions and may:

- accept the inscription
- reject the inscription
- maintain inscription-level service costs such as lodging, transport, and meals

Validation is the business gate that turns an enrollment request into a recognized participation path. This is the point after which downstream evidence becomes meaningful.

## 5. Prepare Delivery

Before or during delivery, the administrator may:

- define one or more `Seance` rows for actual delivery moments
- manage participant lists
- enrich operational details
- upload additional support documents if needed

Managers mainly observe and supervise their scope. They are not the owners of session administration.

## 6. Deliver The Session

Attendance is tracked at `Seance` level through `Presence` rows. This matters because operational reporting and some cost logic depend on whether someone actually attended.

The session itself remains the delivery container, but the detailed trace of attendance lives one level lower, per sub-session.

## 7. Convert Participation Into Assigned Training

Once an inscription is validated, the workflow may convert it into a `FormationAssignee`. That assigned training becomes the long-lived employee-facing record used by competency validation and passport display.

This is a key transition:

- `Session` remains the delivery event
- `SessionInscription` remains the operational enrollment record
- `FormationAssignee` becomes the employee training record

Certificates are attached to the assigned training, not to the raw session inscription.

## 8. Publish Evidence

Two document categories exist after the recent document feature expansion:

- Session supports: uploaded on the session, visible to employees who have a validated link to that session
- Training certificates: uploaded on the assigned training, visible to the concerned employee in the passport

The product should allow employees to view documents in-browser when the format is supported and download them otherwise.

## 9. Surface The Outcome In The Passport

Once the employee has a validated or converted participation path:

- the session support documents become consultable from the passport
- the training certificate documents become consultable from the passport
- the assigned training participates in competency and career progression views

The passport is the employee-facing evidence layer, not the admin operational layer.

## 10. Feed Reporting And Budget Views

Sessions and validated inscriptions contribute to:

- yearly budget tracking
- annual summaries
- training register exports
- managerial monitoring views

This is why session lifecycle changes can affect reporting even when the session UI still looks correct.

## Permissions By Stage

- Administrators own creation, edition, inscription review, document upload, and session-level operations.
- Managers can inspect scoped data and follow employee progress but should not gain admin-only session mutation powers by accident.
- Employees can self-enroll where eligible and can later consult their own supports and certificates through the passport.

## Key Business Rules

- End date must be after start date.
- Registration opening must be before registration closing.
- Registration opening must happen before the session starts.
- Registration closing must respect the duration-based rule enforced by the current product logic.
- One employee should not hold duplicate inscriptions for the same session.
- Position-specific sessions must remain constrained by compatibility logic.
- Service costs are inscription-level data, not session-level data.

## Main UI Surfaces

- `app/dashboard/sessions/page.tsx`
- `app/dashboard/sessions/[id]/page.tsx`
- session form components
- session inscription management components
- attendance management components
- passport training pages

## Main API Surfaces

- `/api/sessions`
- `/api/sessions/[id]`
- `/api/sessions/[id]/inscriptions`
- `/api/sessions/[id]/compatible-users`
- `/api/sessions/[id]/all-compatible-users`
- `/api/utilisateurs/[id]/sessions_eligibles`
- `/api/sessions/[id]/seances`
- `/api/sessions/[id]/seances/[seanceId]/presences`
- `/api/sessions/[id]/supports`
- `/api/formations-assignees/[id]/attestations`

## Agent Guidance

- Keep the distinction between session operations and assigned training records explicit.
- When changing document behavior, verify both admin upload flows and passport consumption flows.
- When changing session validation behavior, verify reporting, budgets, and assigned training creation downstream.
