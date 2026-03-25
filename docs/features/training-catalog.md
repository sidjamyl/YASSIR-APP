# Training Catalog

## Purpose

This module defines the reusable training catalog that sessions and employee training assignments are built from.

## Primary Actors

- Administrator

## Core Entities

- `Formation`
- `FormationPoste`

## Key Workflows

### Create and maintain training entries

- Administrators create training definitions with title, description, mandatory flag, type, and validation delay.
- The catalog can also be imported from Excel.

### Classify training

- A training can be mandatory or optional.
- A training can be generic or restricted to specific positions.
- A training can be internal or external.

### Target positions

- Non-generic training can be linked to one or more positions through `FormationPoste`.
- These links drive eligibility checks for sessions and assignment checks for employee training.

## Permissions

- Administrators own catalog management.
- Managers mainly interact with training validation, not catalog editing.

## Main UI Surfaces

- `app/dashboard/formations/page.tsx`
- training list and training form components
- training details pages

## Main API Surfaces

- `/api/formations`
- `/api/formations/search`
- `/api/formations/[id]`
- `/api/formations/[id]/postes`
- `/api/formations/import-excel`
- `/api/formations/parse-excel`
- `/api/formations/template`

## Business Rules

- Generic training is open by default and does not depend on position targeting.
- Specific training is expected to be limited through position links.
- Training validation delay is part of business behavior and appears again in sessions and validation logic.

## Agent Notes

- The current schema uses training types `interne` and `externe`.
- Some analytics code still assumes older delivery-style values like `presentiel` or `distanciel`; verify before changing anything analytics-related.
- Catalog changes affect eligibility, session creation flows, and passport display.
