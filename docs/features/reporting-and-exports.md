# Reporting And Exports

## Purpose

This module turns training operations into management views, annual summaries, and compliance-style exports.

## Primary Actors

- Administrator
- Manager

## Core Entities

- `FormationAssignee`
- `Session`
- `SessionInscription`
- `ManagerHistory`
- `Budget`

## Key Workflows

### Dashboard statistics

- The dashboard aggregates employee, training, session, mobility, and enrollment information.
- It also exposes annual balance views and export entry points.

### Annual balance

- The annual balance lists employees who completed or followed training within a chosen year.
- It groups assignments by employee and returns a business-facing summary.

### Training register export

- Administrators can export a formal Excel file from a template.
- The export maps session, assignment, employee, mobility, attendance, manager history, and cost data into the required spreadsheet layout.

## Permissions

- Export is administrator-only.
- Dashboard visibility is broader, but not all cards and navigation options are available to managers.

## Main UI Surfaces

- `app/dashboard/page.tsx`
- `app/dashboard/components/training-register-export-button.tsx`
- dashboard statistics components

## Main API Surfaces

- `/api/bilan`
- `/api/exports/registre-formation`
- the read endpoints consumed by dashboard statistics

## Business Rules

- The training register export uses a fixed Excel template.
- Annual export selection includes sessions whose period overlaps the selected year.
- Manager-at-training-date is resolved from manager history first, then falls back to the current manager.
- Attendance data can override simple session date assumptions when computing exported duration values.

## Agent Notes

- The export route is tightly coupled to a template and a documented mapping file in `docs/export-registre-formation.md`.
- `DashboardStats` is useful but partly approximate in some calculations, so do not treat every dashboard number as canonical without verification.
- Reporting changes often require checking both product meaning and spreadsheet compatibility.
