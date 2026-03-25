# Ubiquitous Language

## Actors

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Utilisateur** | Compte applicatif principal stocke dans `Utilisateur`, utilise pour l'authentification et les donnees RH. | Account, profile |
| **Administrateur** | Utilisateur qui gere le catalogue, les sessions, les employes, les partenaires, les budgets, les exports et les documents. | Super user, backoffice |
| **Manager** | Utilisateur qui supervise ses employes, voit leur avancement et valide les competences. | Chef, validator |
| **Employe** | Utilisateur final qui consulte son propre passeport et ses documents de formation. | Collaborateur, learner |
| **Sous-compte** | Role secondaire rattache a un meme utilisateur, permettant un switch de contexte sans creer un autre utilisateur. | Secondary account, duplicate user |
| **Droit d'acces** | Enregistrement de permissions relie a un utilisateur ou a un sous-compte. | Role config, ACL row |

## Organization

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Siege** | Entite organisationnelle geographique rattachee aux utilisateurs et aux sessions. | Region, branch |
| **Categorie** | Classification RH de l'utilisateur, utilisee notamment dans les exports. | Grade, family |
| **Poste** | Fonction occupee par un employe. | Job, role |
| **Mobilite** | Periode pendant laquelle un employe occupe un poste donne. C'est la base du parcours professionnel. | Assignment, transfer row |
| **Historique manager** | Historique temporel des affectations manager d'un employe. | Manager log |
| **Cachet de validation** | Validation officielle associee a une mobilite. | Stamp, approval row |

## Training Catalog

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Formation** | Element du catalogue de formation, independant d'une session concrete. | Course instance |
| **Formation obligatoire** | Formation requise par la reglementation ou l'entreprise. | Mandatory module |
| **Formation generique** | Formation applicable sans restriction de poste. | Global formation |
| **Formation specifique** | Formation reservee a certains postes via `FormationPoste`. | Targeted training |
| **Partenaire** | Organisme ou entite externe liee a des formations ou a des sessions. | Vendor, provider |
| **Budget annuel** | Budget global stocke par annee dans `Budget`. | Envelope |

## Session Delivery

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Session** | Occurrence planifiee d'une formation avec dates, quota, lieu, siege, budget et inscriptions. | Course, event |
| **Seance** | Sous-unite de session avec une date et une duree en heures. | Slot, timeslot |
| **Inscription de session** | Demande ou rattachement d'un employe a une session, avec etat de validation et services logistiques. | Booking, enrollment row |
| **Services logistiques** | Couts et options d'hebergement, transport et restauration lies a une inscription validee. | Travel costs |
| **Presence** | Statut present/absent d'un inscrit sur une seance donnee. | Attendance row |

## Learning Progress

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Formation assignee** | Rattachement d'une formation a un employe et a une mobilite. Peut provenir d'une inscription validee. | Training instance, assignment row |
| **Conversion en formation** | Passage d'une inscription validee vers une `FormationAssignee`. | Promote inscription |
| **Statut de formation** | Avancement fonctionnel d'une formation assignee: `non_faite`, `en_cours`, `completee`. | Progress state |
| **Competence acquise** | Validation metier de l'acquisition de competence: `en_attente`, `validee`, `rejetee`. | Skill check |
| **Validation manager** | Validation du manager sur la formation assignee: `en_attente`, `validee`, `rejetee`. | Manager approval |
| **Delai de validation** | Fenetre en jours associee a une formation ou une session. | SLA |

## Passport And Documents

| Term | Definition | Aliases to avoid |
|------|------------|------------------|
| **Passeport de competences** | Vue employee-centric qui rassemble identite, mobilites, formations et documents. | Personal dashboard |
| **Support de session** | Document rattache a une session, visible aux personnes autorisees apres validation de l'inscription ou conversion en formation. | Material, handout |
| **Attestation de formation** | Document rattache a une `FormationAssignee`, visible par l'employe concerne et son encadrement autorise. | Certificate file |
| **Bilan annuel** | Vue de synthese des employes ayant suivi des formations sur une annee. | Yearly summary |
| **Registre formation** | Export Excel officiel base sur un template. | Training register export |

## Relationships

- Un **Utilisateur** peut avoir plusieurs **Sous-comptes**, mais reste une seule personne metier.
- Un **Employe** a une ou plusieurs **Mobilites** ordonnees dans le temps.
- Une **Mobilite** rattache exactement un **Employe** a exactement un **Poste**.
- Une **Formation** peut avoir plusieurs **Sessions**.
- Une **Formation specifique** cible un ou plusieurs **Postes** via `FormationPoste`.
- Une **Session** appartient a exactement une **Formation**.
- Une **Session** peut avoir plusieurs **Seances**, **Inscriptions** et **Supports de session**.
- Une **Inscription de session** validee peut etre convertie en exactement une **Formation assignee**.
- Une **Formation assignee** appartient a exactement un **Employe**, une **Formation**, une **Mobilite**, et optionnellement une **Session**.
- Une **Formation assignee** peut avoir plusieurs **Attestations de formation**.

## Flagged Ambiguities

- La convention canonique dans l'application est: `1 = administrateur`, `2 = employe`, `3 = manager`. Le `seed.js` raconte encore autre chose a certains endroits. Verifier les donnees reelles avant de toucher a la logique de roles.
- `session_id` dans `FormationAssignee` designe bien une **Session**. Dans certains vieux handlers, des variables ou commentaires peuvent laisser croire qu'il s'agit d'une inscription.
- Le champ Prisma de duree de session s'appelle `durée` dans le schema, alors que presque tout le frontend et les payloads parlent de `duree`.
