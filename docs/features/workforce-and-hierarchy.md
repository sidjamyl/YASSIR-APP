# Workforce And Hierarchy

## Purpose

This module manages employee identity, employment metadata, manager assignment, activation state, and the organizational relationships needed by training workflows.

## Primary Actors

- Administrator
- Manager

## Core Entities

- `Utilisateur`
- `ManagerHistory`
- `Categorie`
- `Siege`
- `SousCompte`

## Key Workflows

### Employee creation

- An administrator creates any account type.
- A manager can only create employee accounts within their own scope.
- The creation flow stores both profile data and the initial manager history entry when relevant.

### Employee maintenance

- Profile information can be updated from the employee management area.
- Accounts can be activated or deactivated.
- Employee lists can be imported from Excel templates.

### Hierarchy tracking

- The current manager is stored directly on `Utilisateur`.
- Historical manager assignments are stored in `ManagerHistory`.
- Reporting features use the history table to resolve the manager at the time of a training event.

## Permissions

- Administrators can see and manage all employees.
- Managers only see themselves and their direct reports.
- Employees are not expected to use these management screens.

## Main UI Surfaces

- `app/dashboard/employees/page.tsx`
- `app/dashboard/employees/[id]/components/EmployeeDetailsPageClient.tsx`
- employee creation and edit dialogs

## Main API Surfaces

- `/api/utilisateurs`
- `/api/utilisateurs/[id]`
- `/api/utilisateurs/[id]/sous-comptes`
- `/api/employees/parse-excel`
- `/api/employees/import-excel`
- `/api/employees/template`

## Business Rules

- Employee email and payroll ID (`matricule`) must be unique.
- Employees must have a valid manager.
- Managers can optionally have a manager, but do not require one.
- When a manager creates an employee, that employee is automatically assigned to the manager.

## Agent Notes

- Changes here can ripple into login, reporting, budget screens, and training validation.
- `ManagerHistory` is not optional metadata; it influences export correctness.
- Employee activation status matters both for authentication and for visibility in management flows.
