# Passport And Self-Service

## Purpose

This module gives employees a structured, narrative view of their professional path, training history, and related evidence.

## Primary Actors

- Employee
- Administrator
- Manager

## Core Entities

- `Utilisateur`
- `Mobilite`
- `FormationAssignee`
- `Session`
- training document entities

## Key Workflows

### Passport viewing

- An employee opens their own passport.
- The passport is organized as a paged booklet rather than a dashboard table.
- It combines identity, current position, past positions, mandatory training, and role-aware navigation.

### Self-service training access

- Employees can review assigned training and related session information.
- They can access supports and attestations directly from training sections.
- They can also interact with eligible session enrollment flows from the passport experience.

### Role-aware switching

- Users with multiple roles can switch between passport and dashboard contexts without changing identity.

## Permissions

- Only the matching employee ID can access a passport route.
- Administrators and managers may preview or reach passport-like views from the dashboard, but the employee passport route itself is strict.

## Main UI Surfaces

- `app/passeport/[id]/page.tsx`
- `app/passeport/PasseportLayout.tsx`
- `app/passeport/Page1Landing.tsx`
- `app/passeport/Page2Identite.tsx`
- `app/passeport/Page3FormationsObligatoires.tsx`
- `app/passeport/Page4PosteActuel.tsx`
- `app/passeport/PagePosteSuivant.tsx`

## Main API Surfaces

- `/api/utilisateurs/[id]/formations`
- `/api/utilisateurs/[id]/sessions_eligibles`
- `/api/utilisateurs/[id]/passeport`

## Business Rules

- Mandatory training is shown separately from mobility-based training.
- Current-position training is filtered through the current mobility.
- Past-position pages are built from ended mobility records.
- Documents are shown in the context of the training item they belong to.

## Agent Notes

- There is a second passport-like implementation under `app/dashboard/passeport/*`; check both if you change passport presentation.
- The passport is a product surface, not just a reporting view. UX changes can affect employee autonomy and comprehension.
- Some identity and certification visuals are intentionally formal and document-like.
