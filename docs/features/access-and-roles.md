# Access And Roles

## Purpose

This module controls who can enter the application, which role context they use, and which product surfaces they can see.

## Primary Actors

- Administrator
- Manager
- Employee

## Core Entities

- `Utilisateur`
- `DroitAcces`
- `SousCompte`
- `VerificationToken`

## Key Workflows

### Login

- A user logs in with email and password.
- The app checks whether the account is active.
- If the user has multiple roles through sub-accounts, the UI asks them to choose the active role before sign-in completes.

### Active role switching

- A logged-in user can switch role context without changing account identity.
- The active role is stored in the session token.
- The UI redirects the user to either the dashboard or their passport depending on the selected role.

### Route protection

- Dashboard pages are reserved for administrators and managers.
- Passport pages are restricted to the matching employee ID.
- Managers are further redirected away from admin-only dashboard sections.

## Permissions Model

- `1 = administrator`
- `2 = employee`
- `3 = manager`

Current runtime behavior consistently follows that mapping even though some historical seed data suggests otherwise.

## Main UI Surfaces

- `app/login/page.tsx`
- `app/dashboard/layout.tsx`
- `app/passeport/PasseportLayout.tsx`

## Main API Surfaces

- `/api/auth/[...nextauth]`
- `/api/auth/check-roles`
- `/api/auth/forgot-password`
- `/api/auth/reset-password`
- `/api/utilisateurs/[id]/sous-comptes`

## Business Rules

- Inactive accounts cannot authenticate.
- Employees can only open their own passport.
- Managers can access the dashboard but not admin-only modules such as budgets, partners, and positions.
- A single person can carry multiple roles through one identity plus sub-accounts.

## Agent Notes

- Verify role assumptions against real production data before changing access logic.
- Treat the login page and middleware as stronger sources of truth than the historical seed script.
- Role switching affects navigation, token content, and authorization checks at the same time.
