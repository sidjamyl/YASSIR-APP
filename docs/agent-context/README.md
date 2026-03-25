# Agent Context

Ce dossier sert de point d'entree pour les agents qui doivent comprendre rapidement GIG-APP sans relire tout le code.

## Reading Order

1. `../../UBIQUITOUS_LANGUAGE.md`
2. `product-overview.md`
3. `domain-model.md`
4. `technical-architecture.md`
5. `database-model.md`
6. `api-map.md`
7. `ui-map.md`
8. `deployment-and-change-guide.md`
9. `known-quirks-and-risks.md`

## What The App Does

- GIG-APP est une application de gestion des passeports de competences et de formation.
- Le dashboard sert aux administrateurs et managers.
- Le passeport sert aux employes pour consulter leur parcours, leurs formations, leurs supports et leurs attestations.
- Le coeur metier relie employes, postes, mobilites, formations, sessions, inscriptions, validations et exports RH.

## Current Stack

- Next.js 15 App Router
- React 18
- Tailwind CSS + composants UI type shadcn/Radix
- NextAuth avec session JWT
- Prisma sur MySQL
- ExcelJS pour certains exports
- Playwright present dans le repo pour l'e2e

## High-Signal Constraints

- Le deploiement de prod passe par `deploy.sh`.
- Le script lance un backup, un `pre-migration.js`, puis `prisma db push --accept-data-loss`.
- En pratique, les changements de schema doivent etre additifs autant que possible.
- Le client Prisma genere est versionne dans `prisma/generated/client`.
- La plupart des pages frontend s'appuient sur `lib/api-utils.ts` comme contrat de fetch.
- Les documents de formation sont stockes en base de donnees, pas dans un object storage externe.

## Main Directories

| Path | Responsibility |
|------|----------------|
| `app/dashboard` | Backoffice admin/manager |
| `app/passeport` | Passeport employe |
| `app/api` | API routes App Router |
| `lib` | Prisma, auth, types, fetch utils, helpers metier |
| `components/ui` | UI primitives reutilisables |
| `components/training-documents` | UI de supports et attestations |
| `prisma` | Schema, client genere, seed, pre-migration |
| `templates` | Templates de fichiers Excel |
| `docs` | Documentation fonctionnelle complementaire |

## Recommended Entry Points In Code

- `lib/types.ts`
- `lib/api-utils.ts`
- `lib/authOptions.ts`
- `middleware.ts`
- `prisma/schema.prisma`
- `app/dashboard/layout.tsx`
- `app/passeport/PasseportLayout.tsx`

## Why This Folder Exists

Le repo contient beaucoup de logique metier implicite et quelques incoherences historiques. Cette documentation essaye de separer:

- ce qui est canonique
- ce qui est observe dans le code actuel
- ce qui demande une verification avant modification
