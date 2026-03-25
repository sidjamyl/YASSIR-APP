# Partners And Budgeting

## Purpose

This module covers the external organizations involved in training delivery and the financial tracking attached to sessions and training-related services.

## Primary Actors

- Administrator

## Core Entities

- `Partenaire`
- `Budget`
- `Session`
- `InscriptionService`

## Key Workflows

### Partner management

- Administrators create and maintain partner records.
- Partners can be linked to training catalog entries and to specific sessions.
- Partner profiles store descriptive and administrative identifiers such as RC, NIF, NIS, and RIB.

### Annual budget management

- Administrators set or update one budget amount per year.
- The budget screen compares the annual budget with actual pedagogical and service costs.

### Service cost review

- Validated enrollments can carry lodging, transport, and meal costs.
- The budget screen aggregates those costs by year and by service type.
- Fully absent participants are excluded from totals in the current implementation.

## Permissions

- This module is effectively administrator-only in the current product shape.

## Main UI Surfaces

- `app/dashboard/partenaires/page.tsx`
- `app/dashboard/budget/page.tsx`

## Main API Surfaces

- `/api/partenaires`
- `/api/partenaires/[id]`
- `/api/budgets`
- session service update routes under enrollment APIs

## Business Rules

- Annual budget is stored as one row per year.
- Session pedagogical budget is tracked directly on the session.
- Service budget comes from validated enrollment services, not from the session header.
- Current year filtering on the budget screen is driven by session start year.

## Agent Notes

- Budget reporting is operational and helpful, but it is not a full accounting module.
- If you change service storage or attendance logic, re-check the budget page because it recalculates totals from live session data.
- Partner deletion can affect linked sessions and training records conceptually even if the current UI wording is stronger than the actual backend enforcement.
