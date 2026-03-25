# Employee Lifecycle

## Goal

Describe how an employee moves through identity creation, hierarchy assignment, mobility, training participation, validation, and passport self-service.

## Actors

- Administrator
- Manager
- Employee

## Core Entities

- `Utilisateur`
- `DroitAcces`
- `SousCompte`
- `Mobilite`
- `HistoriqueManager`
- `FormationAssignee`
- `SessionInscription`
- `CachetValidation`

## Lifecycle Overview

### 1. Create The Person Record

An administrator creates the employee account and core HR profile. This is the canonical person record used across auth, hierarchy, mobility, and passport features.

Important data usually includes:

- identity fields
- email and login credentials
- active status
- seat and organization metadata
- access rights

## 2. Establish Access Context

The employee role gives access to the passport and self-service flows. Some users may also have additional role contexts through sub-accounts, but the underlying person remains the same.

Runtime access rules currently follow this canonical mapping:

- administrator: `1`
- employee: `2`
- manager: `3`

## 3. Attach The Employee To A Manager

Manager history expresses who supervises the employee over time. This assignment affects managerial visibility, validation scope, and some dashboard behavior.

Changing manager assignment is not only cosmetic. It changes who can follow the employee's operational path.

## 4. Attach The Employee To A Position Through Mobility

Mobility is the professional timeline of the employee. It links the person to a position for a period and becomes the base for several downstream rules:

- session eligibility
- assigned training ownership
- passport grouping
- progression and competency context

The current mobility is especially important because many operational queries depend on it.

## 5. Surface Required Training

Once the employee has a current mobility, the system can infer or display:

- required training for the current position
- generic training that applies regardless of position
- already completed or ongoing assigned training
- eligible future sessions

This step connects workforce structure to the training catalog.

## 6. Join Training Through Sessions Or Direct Assignment

The employee can accumulate training records through two main paths:

- direct assignment into `FormationAssignee`
- validated participation in a session that is converted into `FormationAssignee`

`SessionInscription` is the operational path to a scheduled delivery. `FormationAssignee` is the lasting employee training record.

## 7. Go Through Validation

Assigned training can then move through several validation dimensions:

- progress status
- competency acquisition status
- manager validation status
- mobility-linked validation evidence such as stamps

These concerns should stay separate even if the UI presents them close together.

## 8. Receive Training Evidence

After the relevant validation path has been reached:

- session support documents become visible when the employee has a validated link to the session
- training certificates become visible on the assigned training record

The employee should be able to view documents directly when the browser supports it and download them when needed.

## 9. Consult The Passport

The passport is the employee-facing view of:

- identity
- mobility path
- current and future positions
- training history
- supports
- certificates
- competency progression

Passport pages must remain employee-scoped. A user should only see their own passport unless product rules explicitly introduce a new delegated view.

## 10. Continue Through Mobility Changes

When the employee changes position:

- a new mobility starts
- training requirements may change
- future eligible sessions may change
- passport sections may reorganize around the new position context

Agents should assume that mobility change is one of the highest-impact business events in the app.

## 11. Deactivate Or Archive

If an employee becomes inactive:

- authentication must stop
- history should remain readable for reporting and traceability
- passport data should not be silently deleted from the database

Inactivation is a status transition, not a purge strategy.

## Main UI Surfaces

- employee list and detail pages
- employee formations tab
- employee sessions tab
- manager relationship screens
- passport pages

## Main API Surfaces

- `/api/utilisateurs`
- `/api/utilisateurs/[id]`
- `/api/utilisateurs/[id]/sessions_eligibles`
- `/api/utilisateurs/[id]/sous-comptes`
- mobility-related routes
- assigned training routes
- passport-facing training and document routes

## Key Business Rules

- The employee identity is stable even when role context changes.
- Current mobility is a major dependency for eligibility and training logic.
- Assigned training belongs to an employee and a mobility, not only to a session.
- Passport access must remain limited to the matching employee.
- Inactivation must block login without destroying historical records.

## Agent Guidance

- When changing employee flows, check auth, hierarchy, mobility, training, and passport together.
- If a change touches mobility, also review session eligibility and assigned training ownership.
- If a change touches documents, verify both admin upload paths and employee passport visibility.
