# Database Model

## Database Technology

- Provider Prisma: `mysql`
- Client genere dans `prisma/generated/client`
- Schema source: `prisma/schema.prisma`

## Identity And Access

| Model | Purpose | Notes |
|-------|---------|-------|
| `Utilisateur` | Personne suivie et/ou connectee | Porte les infos RH, le role principal, le manager courant |
| `DroitAcces` | Bucket de permissions | Utilise par `Utilisateur` et `SousCompte` |
| `SousCompte` | Roles secondaires d'un meme utilisateur | Sert au role switch |
| `VerificationToken` | Support NextAuth | Standard |

## Organization Models

| Model | Purpose | Notes |
|-------|---------|-------|
| `Siege` | Referentiel geographique | Lie utilisateurs et sessions |
| `Categorie` | Referentiel RH | Utilise dans exports et vues RH |
| `Poste` | Fonction metier | Lie mobilites et formations ciblees |
| `ManagerHistory` | Historique des managers | Important pour les exports "manager a date de formation" |
| `Mobilite` | Occupation d'un poste sur une periode | Pivot du parcours professionnel |
| `CachetValidation` | Validation officielle d'une mobilite | Lie un validateur a une mobilite |

## Training Catalog Models

| Model | Purpose | Notes |
|-------|---------|-------|
| `Formation` | Catalogue de formations | `obligatoire`, `generique`, `type`, `delai_validation` |
| `FormationPoste` | Jointure formation <-> poste | Restreint les formations non generiques |
| `Partenaire` | Organisme externe | Lie formations et sessions |
| `Budget` | Budget annuel global | Stocke `annee` et `montant` |

## Session And Delivery Models

| Model | Purpose | Notes |
|-------|---------|-------|
| `Session` | Occurrence planifiee d'une formation | Dates, quota, siege, budget, partenaire, formateur |
| `SessionInscription` | Rattachement employe <-> session | Validation, conversion en formation, commentaire |
| `InscriptionService` | Couts logistiques de l'inscription | Hebergement, transport, restauration |
| `Seance` | Sous-session datee | Duree en heures |
| `Presence` | Presence a une seance | Bool `present` |

## Learning Progress Models

| Model | Purpose | Notes |
|-------|---------|-------|
| `FormationAssignee` | Training instance employee-centric | Lie employe, formation, mobilite, session optionnelle |
| `SessionSupportDocument` | Support stocke en base pour une session | `content` en `LongBlob` |
| `FormationAttestationDocument` | Attestation stockee en base pour une formation assignee | `content` en `LongBlob` |

## Important Relations

- `Utilisateur.manager_id -> Utilisateur.id`
- `Mobilite.utilisateur_id -> Utilisateur.id`
- `Mobilite.poste_id -> Poste.id`
- `FormationPoste` cree le lien many-to-many `Formation <-> Poste`
- `Session.formation_id -> Formation.id`
- `SessionInscription.session_id -> Session.id`
- `SessionInscription.utilisateur_id -> Utilisateur.id`
- `FormationAssignee.utilisateur_id -> Utilisateur.id`
- `FormationAssignee.formation_id -> Formation.id`
- `FormationAssignee.mobilite_id -> Mobilite.id`
- `FormationAssignee.session_id -> Session.id` optionnel

## Special Fields To Watch

### `Session.durée`

Dans Prisma, le champ est nomme avec accent: `durée`.

Dans le frontend et plusieurs payloads, la forme usuelle est `duree`.

Quand tu touches la session:

- verifie le nom de champ cote Prisma
- verifie le mapping dans les handlers API
- verifie le nom utilise dans les formulaires et les types frontend

### `Formation.type`

Le schema actuel utilise:

- `interne`
- `externe`

Certaines zones historiques du frontend parlent encore de:

- `presentiel`
- `distanciel`
- `e_learning`

Il faut donc verifier ce qui est vraiment attendu par la feature sur laquelle tu travailles.

### Document storage

Les supports et attestations sont stockes en DB:

- nom du fichier
- mime type
- taille
- contenu binaire
- date d'upload

Cette approche simplifie la livraison applicative, mais augmente la sensibilite aux grosses tailles de fichier.

## Query Design Implications

- Beaucoup de vues ont besoin d'`include` profonds.
- Les types frontend supposent souvent ces relations prechargees.
- Quand un include change, il faut verifier `lib/types.ts`, `lib/api-utils.ts` et les composants consommateurs.
