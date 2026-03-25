# Deployment And Change Guide

## Production Deployment Reality

Le repo n'utilise pas un pipeline de migration Prisma classique en prod.

Le script `deploy.sh` fait:

1. pull de l'image Docker
2. backup SQL de la base
3. lancement du conteneur
4. execution de `prisma/pre-migration.js`
5. execution de `npx prisma db push --accept-data-loss`
6. regeneration du client Prisma
7. restart du conteneur

## Practical Consequence

Le systeme est robuste pour des changements additifs, mais plus fragile pour:

- rename de colonnes
- suppression de colonnes
- changement de type destructif
- migrations qui supposent une intervention manuelle

## Safe Change Principles

- Preferer l'ajout de tables, colonnes ou relations.
- Eviter les suppressions de colonnes existantes.
- Si un breaking change schema est indispensable, il faut prevoir un passage dans `prisma/pre-migration.js`.
- Ne pas supposer que `prisma migrate deploy` sera utilise en prod.
- Verifier l'impact sur les exports et imports Excel.

## Recommended Technical Checklist Before Shipping

1. `npx prisma validate --schema=prisma/schema.prisma`
2. `npx prisma generate --schema=prisma/schema.prisma`
3. `npm run build`
4. `npx tsc --noEmit`
5. verifier les ecrans dashboard et passeport touches
6. verifier les routes API modifiees

## Schema-Specific Notes

### Prisma generated client

Le client genere sous `prisma/generated/client` semble etre versionne.

Si tu touches le schema:

- regenere le client
- verifie les diffs du dossier genere
- ne le supprime pas par reflexe

### Pre-migration file

`prisma/pre-migration.js` contient deja de la logique historique pour:

- migration de `siege` enum vers FK
- migration `budget` vers `budget_ttc`
- creation de `Categorie`

Si tu ajoutes un futur changement cassant, c'est le premier endroit a evaluer.

## File Upload Constraints

- Les supports et attestations sont stockes en base.
- La limite fonctionnelle actuelle est `50 Mo` par fichier.
- Le risque principal n'est pas applicatif mais DB: tailles de blobs et `max_allowed_packet`.

## Excel And Reporting Constraints

Le repo depend de templates et de regles de mapping metier.

Avant de toucher:

- le registre formation
- les imports Excel
- les structures de sessions, formations ou mobilites

verifie aussi:

- `templates/*`
- `app/api/exports/registre-formation/route.ts`
- `docs/export-registre-formation.md`

## Change Review Heuristic For Agents

Avant de merger un changement, demande-toi:

- est-ce que le schema reste retrocompatible ?
- est-ce que `lib/types.ts` et `lib/api-utils.ts` sont alignes ?
- est-ce que le dashboard ET le passeport sont coherents ?
- est-ce que le role manager et le role employe gardent le bon perimetre ?
- est-ce que le deploiement via `deploy.sh` passe sans intervention manuelle ?
