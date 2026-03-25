# Export registre formation

## Portee

- Le bouton d'export est global dans le dashboard.
- L'export est reserve aux administrateurs.
- Le fichier genere est un `xlsx`.
- Le template source utilise est `templates/registre-formation-template.xlsx`.
- Seule la feuille `Registre Lilia` est remplie.
- L'utilisateur choisit l'annee avant generation.

## Regles de selection

- Une ligne est generee pour chaque `FormationAssignee` liee a une `session`.
- Une meme personne presente sur deux sessions genere deux lignes.
- Les sessions annulees restent exportees.
- Le filtre annuel retient les sessions dont la periode chevauche l'annee choisie.

## Regles de calcul

- `Date Debut` : `formationAssignee.date_debut`.
- `Date Fin` : `formationAssignee.date_fin`.
- Si la session contient des seances mais que l'utilisateur n'en a suivi aucune, les dates et le mois restent vides, et les valeurs numeriques tombent a `0`.
- `Mois` : mois distincts des seances suivies, au format `Janvier/Fevrier`.
- `Nbr jr` : nombre de jours calendaires distincts suivis.
- `Volume Horaire` : somme des heures des seances suivies, avec decimales conservees.
- `Age` : age actuel de l'utilisateur au moment de l'export.
- `Manager a date de formation` : manager actif a `formationAssignee.date_debut` d'apres l'historique manager. Si aucun historique n'existe pour cet employe, fallback sur le manager courant.

## Mapping des colonnes

| Colonne template | Valeur exportee |
| --- | --- |
| Matricule Paie | `utilisateur.matricule` |
| Nom | `utilisateur.nom` |
| Prenom | `utilisateur.prenom` |
| Fonction a date de formation | Vide |
| Intitule de la Formation | `formation.nom` |
| Organisme | `session.partenaire.nom` |
| Formateur | `session.nom_formateur` |
| Date Debut | `formationAssignee.date_debut` |
| Date Fin | `formationAssignee.date_fin` |
| Mois | Mois distincts des seances suivies au format `Janvier/Fevrier` |
| Lieu | `session.lieu`, sinon `session.siege.nom` |
| Nbr jr | Nombre de jours calendaires distincts suivis |
| Volume Horaire | Somme des `seance.duree_heures` suivies |
| CSP | `utilisateur.categorie.nom`, sinon vide |
| Sexe | `utilisateur.sexe` |
| Age | Age actuel calcule depuis `utilisateur.date_naissance` |
| Poste a date de formation | `formationAssignee.mobilite.poste.nom` |
| Region | `session.siege.nom` |
| Manager a date de formation | Manager actif a `formationAssignee.date_debut` depuis `utilisateur.manager_history`, sinon fallback `utilisateur.manager.prenom + " " + utilisateur.manager.nom` |
| Domaine | Vide |
| Formation demandee par | Vide |
| Type de la formation | `Interne` ou `Externe` depuis `formation.type` |
| imputable a la taxe O/N | `Oui` ou `Non` depuis `session.imputable_taxe` |
| Statut | `formationAssignee.statut` brut |
| Motif | Vide |
| Cout pedagogique HT | `session.budget_ht`, sinon `0` |
| Cout pedagogique TTC | `session.budget_ttc`, sinon `0` |
| Restauration | `inscription.services.restauration_montant`, sinon `0` |
| Hebergement | `inscription.services.hebergement_montant`, sinon `0` |
| Transport | `inscription.services.transport_montant`, sinon `0` |
| Autre depense | Vide |
| Observations | Vide |

## Fichiers impliques

- `templates/registre-formation-template.xlsx`
- `app/api/exports/registre-formation/route.ts`
- `app/dashboard/components/training-register-export-button.tsx`
- `app/dashboard/layout.tsx`
- `lib/api-utils.ts`
