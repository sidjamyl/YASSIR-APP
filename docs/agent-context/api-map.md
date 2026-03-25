# API Map

Cette carte ne liste pas chaque ligne de code, mais les endpoints qu'un agent doit connaitre avant de toucher une fonctionnalite.

## Auth

| Route | Purpose |
|-------|---------|
| `/api/auth/[...nextauth]` | Session/auth NextAuth |
| `/api/auth/check-roles` | Verifie les roles disponibles avant login |
| `/api/auth/forgot-password` | Demande de reset |
| `/api/auth/reset-password` | Validation du reset |
| `/api/check-user` | Verification simple d'existence/activation |

## Users And HR

| Route | Purpose |
|-------|---------|
| `/api/utilisateurs` | CRUD liste users, filtre manager, lookup par email |
| `/api/utilisateurs/[id]` | Detail/update/delete user |
| `/api/utilisateurs/[id]/mobilites` | Mobilites d'un user |
| `/api/utilisateurs/[id]/formations` | Formations assignees d'un user, avec `include=...` |
| `/api/utilisateurs/[id]/inscriptions` | Inscriptions de session d'un user |
| `/api/utilisateurs/[id]/passeport` | Payload passeport historique |
| `/api/utilisateurs/[id]/sessions_eligibles` | Sessions auxquelles l'employe peut s'inscrire |
| `/api/utilisateurs/[id]/sous-comptes` | Gestion des sous-comptes |

## Reference Data

| Route | Purpose |
|-------|---------|
| `/api/postes` | CRUD postes |
| `/api/categories` | CRUD categories |
| `/api/sieges` | CRUD sieges |
| `/api/droits-acces` | CRUD droits d'acces |
| `/api/partenaires` | CRUD partenaires |
| `/api/budgets` | Budgets annuels |

## Formations

| Route | Purpose |
|-------|---------|
| `/api/formations` | CRUD catalogue |
| `/api/formations/search` | Recherche |
| `/api/formations/[id]` | Detail/update/delete |
| `/api/formations/[id]/postes` | Postes lies a une formation |
| `/api/formations/[id]/sessions` | Sessions d'une formation |
| `/api/formations/import-excel` | Import formations |
| `/api/formations/parse-excel` | Preview import |
| `/api/formations/template` | Template d'import |

## Formations Assignees

| Route | Purpose |
|-------|---------|
| `/api/formations-assignees` | CRUD / listing / pending validation |
| `/api/formations-assignees/[id]` | Detail/update/delete |
| `/api/formations-assignees/[id]/valider` | Validation manager / operations legacy autour d'une formation assignee |
| `/api/formations-assignees/[id]/attestations` | Liste + upload des attestations |
| `/api/formations-assignees/[id]/attestations/[attestationId]` | Stream/download/delete d'une attestation |

## Mobilites

| Route | Purpose |
|-------|---------|
| `/api/mobilites` | CRUD basique mobilites |
| `/api/mobilites/[id]` | Detail/update/delete |
| `/api/mobilites/end-current` | Cloture de mobilite courante |
| `/api/mobilites/[id]/formations` | Formations d'une mobilite |

## Sessions

| Route | Purpose |
|-------|---------|
| `/api/sessions` | CRUD liste sessions |
| `/api/sessions/[id]` | Detail/update/delete session |
| `/api/sessions/[id]/compatible-users` | Utilisateurs compatibles non encore inscrits |
| `/api/sessions/[id]/all-compatible-users` | Utilisateurs compatibles sans exclure les inscrits |
| `/api/sessions/[id]/inscriptions` | Liste + ajout d'inscriptions |
| `/api/sessions/[id]/inscriptions/[inscriptionId]/validate` | Validation d'inscription |
| `/api/sessions/[id]/inscriptions/[inscriptionId]/reject` | Rejet d'inscription |
| `/api/sessions/[id]/inscriptions/[inscriptionId]/services` | Mise a jour services logistiques |
| `/api/sessions/[id]/inscriptions/[inscriptionId]/formation-assignees` | Recuperation de la formation issue d'une inscription validee |
| `/api/sessions/[id]/seances` | CRUD seances |
| `/api/sessions/[id]/seances/[seanceId]` | Detail/update/delete seance |
| `/api/sessions/[id]/seances/[seanceId]/presences` | Gestion des presences |
| `/api/sessions/[id]/supports` | Liste + upload de supports |
| `/api/sessions/[id]/supports/[supportId]` | Stream/download/delete d'un support |

## Reporting And Export

| Route | Purpose |
|-------|---------|
| `/api/bilan` | Bilan annuel |
| `/api/exports/registre-formation` | Export registre formation Excel |

## Import Helpers

Le repo contient aussi des routes de type:

- `parse-excel`
- `import-excel`
- `template`

Elles existent pour:

- employes
- formations
- sessions
- inscriptions de session

## Important Include Patterns

### User formations

`/api/utilisateurs/[id]/formations?include=session,formation,mobilite,attestations`

Tres important pour le passeport et les fiches employe.

### Sessions

Les sessions embarquent souvent:

- `formation`
- `inscriptions`
- `partenaire`
- `support_documents`

## Practical Rule For Agents

Avant de modifier un flux, verifie:

1. la route API qui fait l'ecriture
2. le getter qui recharge la vue
3. `lib/api-utils.ts`
4. le type frontend dans `lib/types.ts`
