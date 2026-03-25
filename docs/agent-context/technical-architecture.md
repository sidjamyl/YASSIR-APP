# Technical Architecture

## Stack

- Next.js 15 App Router
- React 18
- Tailwind CSS
- UI primitives sous `components/ui`
- NextAuth pour l'authentification
- Prisma pour l'acces DB
- MySQL comme base
- Sonner pour les toasts
- ExcelJS pour les exports XLSX

## Runtime Shape

### Frontend

- Le frontend est tres client-heavy.
- Beaucoup de pages du dashboard sont des composants `"use client"` qui fetchent les donnees au montage.
- `lib/api-utils.ts` est la facade de fetch principale et fait office de mini SDK frontend.
- Quelques composants utilisent encore `fetchData(...)` directement pour des routes plus niche.

### Backend

- Les handlers API vivent sous `app/api`.
- Les routes utilisent un melange de `route.ts` et `route.tsx`.
- Les validations sont souvent faites avec `zod` + `validator`.
- Prisma est instancie via `lib/prisma.ts`.

### Auth

- Configuration centrale dans `lib/authOptions.ts`.
- Providers: credentials + email.
- Strategie de session: JWT.
- Le role actif peut etre change a chaud via `session.update(...)`.
- Le middleware `middleware.ts` protege les routes dashboard et passeport.

## Directory Map

| Area | Path | Notes |
|------|------|-------|
| App shell | `app/layout.tsx`, `app/providers.tsx` | Bootstrap global |
| Login/auth | `app/login`, `app/auth`, `app/api/auth` | Connexion, reset, role picking |
| Dashboard shell | `app/dashboard/layout.tsx` | Navigation et role switch |
| Dashboard pages | `app/dashboard/*` | Backoffice admin/manager |
| Passport employee | `app/passeport/*` | Experience employee |
| Passport preview duplicates | `app/dashboard/passeport/*` | Copie partielle du passeport pour vue dashboard |
| API | `app/api/*` | REST-ish routes App Router |
| Shared helpers | `lib/*` | Types, auth, API client, helpers metier |
| Shared UI | `components/*` | UI primitives et composants metier |
| Prisma | `prisma/*` | Schema, generated client, seed, pre-migration |

## Main Technical Patterns

### API contract pattern

- Les composants consomment des structures definies dans `lib/types.ts`.
- Les endpoints enrichissent souvent les reponses avec `include`.
- Certains endpoints acceptent des query params `include=...` pour charger des relations utiles.

### Authz pattern

- La navigation UI repose sur le role actif `session.user.droits_id`.
- Le middleware bloque l'acces aux grandes surfaces UI.
- Certaines routes API verifient explicitement l'authentification ou le role.
- Cette protection n'est pas uniforme partout, donc tout refactor de securite doit verifier route par route.

### Data loading pattern

- Les pages dashboard chargent souvent plusieurs endpoints independants.
- Les composants de details utilisent un fetch principal puis des fetchs complementaires.
- `DashboardStats` agrege beaucoup de donnees cote client a partir de plusieurs endpoints.

### File/document pattern

- Les documents sont uploades via `FormData`.
- Le contenu binaire est stocke dans MySQL en `LongBlob`.
- La visualisation passe par des endpoints qui streament le binaire.
- La preview native depend du `mime_type`.

## Components Worth Knowing

| Component | Responsibility |
|-----------|----------------|
| `app/dashboard/layout.tsx` | Navigation principale du dashboard |
| `app/passeport/PasseportLayout.tsx` | Experience passeport employee |
| `app/dashboard/sessions/[id]/components/manage-inscriptions.tsx` | Coeur metier de validation d'inscription et conversion en formation |
| `app/dashboard/employees/[id]/components/EmployeeDetailsPageClient.tsx` | Fiche employe et onglets detail |
| `components/training-documents/*` | Supports et attestations |

## Design Consequence For Agents

Quand tu modifies une feature, pense rarement en un seul fichier.

La plupart des changements traversent:

- `prisma/schema.prisma`
- `lib/types.ts`
- `lib/api-utils.ts`
- une ou plusieurs routes `app/api`
- un ou plusieurs composants dashboard
- parfois aussi les vues passeport
