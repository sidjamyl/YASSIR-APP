# UI Map

## Global Navigation

### Dashboard

Le layout dashboard est dans `app/dashboard/layout.tsx`.

Navigation principale:

- Tableau de bord
- Employes
- Formations
- Postes
- Partenaires
- Budget
- Sessions

Les managers ne voient pas toutes les entrees.

### Passeport

Le layout passeport est dans `app/passeport/PasseportLayout.tsx`.

Le passeport est presente comme un carnet pagine.

## Main Screens

## Login

Path: `app/login/page.tsx`

- formulaire credentials
- verification des roles disponibles
- choix du role actif
- reset password via lien dedie

## Dashboard Home

Path: `app/dashboard/page.tsx`

- statistiques generales
- bilan annuel
- export registre via la sidebar

## Employees

Paths:

- `app/dashboard/employees/page.tsx`
- `app/dashboard/employees/[id]/page.tsx`

Fonctions:

- liste employes
- creation / edition / import
- fiche employee detaillee
- historique manager
- mobilites
- sessions
- formations assignees
- attestations
- sous-comptes pour les admins

## Formations

Paths:

- `app/dashboard/formations/page.tsx`
- `app/dashboard/formations/[id]/page.tsx`
- `app/dashboard/formations/validation/page.tsx`

Fonctions:

- gestion du catalogue
- association de postes
- creation de session depuis une formation
- import Excel
- validation des competences

## Sessions

Paths:

- `app/dashboard/sessions/page.tsx`
- `app/dashboard/sessions/[id]/page.tsx`

Fonctions:

- liste des sessions
- creation / edition / import
- details de session
- gestion des inscriptions
- validation / rejet
- conversion en formation assignee
- gestion des services logistiques
- gestion des seances et presences
- gestion des supports
- gestion des attestations depuis les inscriptions validees

## Passport

Paths:

- `app/passeport/[id]/page.tsx`
- `app/passeport/Page1Landing.tsx`
- `app/passeport/Page2Identite.tsx`
- `app/passeport/Page3FormationsObligatoires.tsx`
- `app/passeport/Page4PosteActuel.tsx`
- `app/passeport/PagePosteSuivant.tsx`

Le passeport affiche:

- identite
- poste actuel
- postes precedents
- formations obligatoires
- formations par mobilite
- supports et attestations au niveau des formations

## Duplicate Passport Views

Il existe aussi une copie des pages du passeport sous:

- `app/dashboard/passeport/*`

Cette duplication sert a certaines vues dashboard/preview. Quand une modification concerne la presentation du passeport, il faut verifier les deux familles de fichiers.

## Document UI

Les composants centraux des documents sont:

- `components/training-documents/training-documents-list.tsx`
- `components/training-documents/training-documents-sections.tsx`
- `components/training-documents/attestation-manager-dialog.tsx`

Ils sont reutilises dans:

- le passeport
- la fiche employe
- le detail de session
- la gestion des inscriptions

## UI Hotspots For Changes

Si tu touches un workflow important, voici les points a verifier:

### Employee-side training display

- `app/passeport/*`
- `app/dashboard/passeport/*`
- `app/dashboard/employees/[id]/formations/components/*`

### Session lifecycle

- `app/dashboard/sessions/components/session-form.tsx`
- `app/dashboard/sessions/[id]/components/manage-inscriptions.tsx`
- `app/dashboard/sessions/[id]/components/manage-seances.tsx`

### Training catalog

- `app/dashboard/formations/components/*`
- `app/dashboard/formations/[id]/components/*`

### Shared shell behavior

- `app/dashboard/layout.tsx`
- `middleware.ts`
- `lib/authOptions.ts`
