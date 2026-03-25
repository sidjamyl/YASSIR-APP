# Product Overview

## Mission

L'application suit le parcours de formation des employes de GIG Algeria, depuis leur poste actuel jusqu'aux formations suivies, validees et archivees dans leur passeport.

## Primary Users

| Actor | Main goals |
|------|------------|
| Administrateur | Administrer le referentiel RH, le catalogue, les sessions, les partenaires, les budgets, les documents et les exports |
| Manager | Suivre ses employes, consulter leurs formations et valider les competences |
| Employe | Consulter son passeport, voir ses formations, s'inscrire a des sessions eligibles, visualiser supports et attestations |

## Core Business Capabilities

- Gerer les employes, leurs roles et leurs rattachements manager
- Gerer les postes et les mobilites
- Gerer les formations du catalogue
- Lier des formations a des postes quand elles ne sont pas generiques
- Creer et suivre des sessions de formation
- Inscrire des employes a une session
- Valider ou rejeter les inscriptions
- Convertir une inscription validee en formation assignee
- Suivre le statut d'avancement et la validation des competences
- Produire un passeport consultable par l'employe
- Importer certaines donnees via Excel
- Exporter un registre officiel de formation en Excel
- Gerer les supports de session et les attestations

## Main Product Surfaces

### Login And Role Selection

- Connexion par email/mot de passe
- Verification des roles disponibles
- Choix du role actif si l'utilisateur a des sous-comptes

### Dashboard

- `Employes`
- `Formations`
- `Sessions`
- `Postes`
- `Partenaires`
- `Budget`
- `Tableau de bord`

Le manager voit un sous-ensemble du dashboard et travaille surtout sur ses employes, les sessions et la validation.

### Employee Detail

Depuis la fiche employe, on retrouve:

- informations RH
- historique manager
- mobilites
- sessions suivies
- formations assignees
- gestion des attestations
- sous-comptes pour les admins

### Passport

Le passeport est une experience employee-centric avec plusieurs pages:

- couverture
- identite
- formations obligatoires
- poste actuel
- postes precedents

Les documents sont affiches directement dans les sections de formation.

## Canonical Role Mapping

- `1 = administrateur`
- `2 = employe`
- `3 = manager`

Cette convention est celle qui ressort du login, du middleware et des composants de navigation. Voir aussi `known-quirks-and-risks.md` pour les ecarts historiques.

## Typical End-To-End Journeys

### Journey 1: New employee onboarding

1. Un admin cree un employe.
2. Une mobilite assigne un poste.
3. Les formations compatibles peuvent etre assignees ou suivies via session.
4. Le passeport se nourrit ensuite de cette mobilite et des formations.

### Journey 2: Training through a session

1. Un admin cree une session pour une formation.
2. Des employes compatibles sont inscrits.
3. L'admin valide ou rejette les inscriptions.
4. Une inscription validee est convertie en `FormationAssignee`.
5. Le statut de la formation progresse jusqu'a `completee`.
6. Le manager valide la competence.
7. L'employe retrouve la formation et les documents dans son passeport.

### Journey 3: Evidence and auditability

1. Des supports sont rattaches a une session.
2. Des attestations sont rattachees a une formation assignee.
3. Les informations servent au passeport, au bilan annuel et au registre de formation.
