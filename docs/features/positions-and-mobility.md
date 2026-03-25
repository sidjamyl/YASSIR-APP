# Positions And Mobility

## Purpose

This module models the professional path of each employee by tracking which position they hold over time and linking training history to that path.

## Primary Actors

- Administrator
- Manager

## Core Entities

- `Poste`
- `Mobilite`
- `CachetValidation`

## Key Workflows

### Position management

- Administrators maintain the list of positions.
- Positions are reused across employee mobility and training targeting.

### Mobility creation

- A mobility assigns an employee to a position with a start date and optional end date.
- If an active mobility already exists, the new mobility closes the previous one automatically.
- The mobility also captures a reason such as promotion, transfer, or first position.

### Mobility review

- Employee detail screens show the full position timeline.
- Passport pages use mobility records to group and display training by professional period.

## Permissions

- Administrators manage positions and mobility broadly.
- Managers can review mobility for their team and may have mobility-related permissions depending on access settings.

## Main UI Surfaces

- `app/dashboard/postes/page.tsx`
- employee detail pages and mobility history sections
- passport pages for current and past positions

## Main API Surfaces

- `/api/postes`
- `/api/postes/[id]`
- `/api/postes/count-employees`
- `/api/mobilites`
- `/api/mobilites/[id]`
- `/api/mobilites/end-current`

## Business Rules

- Mobility is the anchor used to contextualize a training assignment in the employee journey.
- The current position is usually represented by the mobility whose `date_fin` is `null`.
- Position compatibility rules for non-generic training ultimately depend on mobility.

## Agent Notes

- A new mobility is a business event, not just a profile edit.
- Do not assume the current position can be derived from the latest row alone without checking end dates.
- There is still placeholder behavior around some official validation or stamp actions in the passport experience.
