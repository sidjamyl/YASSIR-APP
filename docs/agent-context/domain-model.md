# Domain Model

## Core Entities

| Entity | Meaning | Important links |
|--------|---------|-----------------|
| `Utilisateur` | Personne suivie et/ou connectee dans l'application | `DroitAcces`, `SousCompte`, `Mobilite`, `FormationAssignee`, `SessionInscription` |
| `ManagerHistory` | Historique temporel des affectations manager | `Utilisateur` -> `Utilisateur` |
| `Poste` | Fonction metier | `Mobilite`, `FormationPoste` |
| `Mobilite` | Occupation d'un poste sur une periode | `Utilisateur`, `Poste`, `CachetValidation`, `FormationAssignee` |
| `Formation` | Element du catalogue | `Session`, `FormationPoste`, `FormationAssignee`, `Partenaire` |
| `FormationPoste` | Lien entre formation et poste cible | `Formation`, `Poste` |
| `Session` | Occurrence planifiee d'une formation | `Formation`, `SessionInscription`, `Seance`, `FormationAssignee`, `Partenaire`, `Siege` |
| `SessionInscription` | Rattachement d'un employe a une session | `Utilisateur`, `Session`, `InscriptionService`, `Presence` |
| `FormationAssignee` | Formation attribuee a un employe sur une mobilite | `Utilisateur`, `Formation`, `Mobilite`, `Session`, `FormationAttestationDocument` |
| `Seance` | Sous-unite de session avec date et duree | `Session`, `Presence` |
| `Presence` | Presence d'un inscrit a une seance | `Seance`, `SessionInscription` |
| `SessionSupportDocument` | Fichier stocke en base pour une session | `Session` |
| `FormationAttestationDocument` | Fichier stocke en base pour une formation assignee | `FormationAssignee` |

## Lifecycles

### Session lifecycle

| State | Meaning |
|-------|---------|
| `planifiee` | La session n'a pas encore commence |
| `en_cours` | La date courante est comprise entre `date_debut` et `date_fin` |
| `terminee` | La session est terminee |
| `annulee` | La session a ete annulee |

Le code recalcule aussi le statut automatiquement dans `/api/sessions`.

### Formation assignment lifecycle

| State | Meaning |
|-------|---------|
| `non_faite` | Formation assignee mais pas demarree |
| `en_cours` | Formation entamee |
| `completee` | Formation terminee |

### Validation lifecycle

`competence_acquise` et `valide_par_manager` utilisent:

- `en_attente`
- `validee`
- `rejetee`

## Business Rules That Matter

- Une formation non generique peut etre restreinte a certains postes via `FormationPoste`.
- Une mobilite nouvellement creee clot automatiquement la mobilite active precedente.
- Une inscription validee peut etre convertie en `FormationAssignee`.
- Une formation assignee reference la mobilite en vigueur pour contextualiser la formation dans le parcours professionnel.
- Une session a une fenetre d'inscription et un quota.
- La fermeture des inscriptions doit etre au plus tard `duree` jours avant la fin de la session.
- Les services logistiques sont attaches a l'inscription, pas directement a la session ni a la formation.
- Les supports sont attaches a la session.
- Les attestations sont attachees a la formation assignee.

## Passport Semantics

- Les formations obligatoires sont affichees sur la page dediee des formations obligatoires.
- Les formations du poste actuel sont filtrees par la mobilite courante.
- Les postes precedents affichent les formations associees a leur mobilite.
- Les supports et attestations apparaissent au niveau des sections de formation, pas dans une bibliotheque separee.

## Document Access Semantics

### Supports de session

- Admin: acces complet
- Employe: acces si inscription validee ou formation issue de cette session
- Manager: acces sur le perimetre de ses employes

### Attestations

- Admin: acces complet
- Employe: acces a ses propres attestations
- Manager: acces aux attestations de ses employes

## Domain Boundaries In Practice

Le code n'est pas strictement organise en DDD, mais les zones metier se lisent bien ainsi:

- Identite et acces
- Organisation RH
- Catalogue de formation
- Delivery de session
- Validation et preuves
- Reporting et export
