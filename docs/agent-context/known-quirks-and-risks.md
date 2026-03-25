# Known Quirks And Risks

Ce fichier documente les pieges du code actuel. Ce n'est pas une liste exhaustive de bugs, mais les points qu'un agent doit verifier avant un refactor.

## 1. Role ID Inconsistency Between Runtime And Seed Data

Convention observee dans le runtime:

- `1 = administrateur`
- `2 = employe`
- `3 = manager`

Mais `prisma/seed.js` cree encore:

- `id: 2` avec des permissions de manager
- `id: 3` avec des permissions d'employe

Conclusion:

- la logique applicative et le seed ne racontent pas la meme histoire
- toute modification de roles doit verifier les donnees reelles de la base cible

## 2. Root Redirect Logic Looks Inconsistent

`app/page.tsx` redirige `droits_id === 1` vers le passeport et les autres vers le dashboard.

La page de login fait l'inverse logique attendue:

- employe -> passeport
- admin/manager -> dashboard

Conclusion:

- ne pas prendre `app/page.tsx` comme reference fonctionnelle sans verification

## 3. Formation Type Semantics Drift

Le schema actuel de `Formation.type` est:

- `interne`
- `externe`

Mais `app/dashboard/components/dashboard-stats.tsx` agrege encore des stats sur:

- `presentiel`
- `distanciel`
- `e_learning`

Conclusion:

- la partie stats conserve des hypotheses d'un ancien modele
- verifier avant toute evolution analytics

## 4. Prisma Field `durée` Uses An Accent

Le schema Prisma appelle le champ `durée`.

Le reste du code parle tres souvent de `duree`.

Conclusion:

- risque eleve de casse silencieuse lors des updates de session
- bien verifier les mappings `payload -> handler -> Prisma`

## 5. Duplicate Passport Implementations

Il existe des fichiers tres proches dans:

- `app/passeport/*`
- `app/dashboard/passeport/*`

Conclusion:

- une modification de presentation ou de logique passport peut exiger un report dans les deux zones

## 6. Collection Routes Sometimes Contain Legacy Item Handlers

Exemple observe:

- certaines routes top-level comme `app/api/sessions/route.tsx` ou `app/api/postes/route.tsx` contiennent de la logique de `PATCH` avec `params`
- il existe aussi des routes item dediees sous `[id]`

Conclusion:

- verifier quel fichier est vraiment utilise par Next avant de nettoyer ou fusionner

## 7. Security Checks Are Not Uniform Across API Routes

Le middleware protege les grandes surfaces UI, mais les routes API n'appliquent pas toutes le meme niveau de verification:

- certaines utilisent `getServerSession`
- certaines utilisent `requireAdmin`
- d'autres font surtout confiance au contexte UI

Conclusion:

- si tu touches a la securite ou aux documents, fais une revue route par route

## 8. Document Storage Lives In MySQL

Les supports et attestations sont stockes en `LongBlob`.

Conclusion:

- attention a la taille des fichiers
- attention aux limites MySQL
- attention au poids total de certaines pages si tu enrichis trop les includes

## 9. Dashboard Stats Are Heavy And Partly Approximate

`DashboardStats` charge plusieurs endpoints et calcule beaucoup de chiffres cote client.

On voit aussi au moins une approximation explicite:

- `calculateOccupancyRate()` utilise `const totalQuota = 100`

Conclusion:

- ne pas traiter ces stats comme une verite comptable sans verification

## 10. Some UI Actions Are Still Placeholders

Exemple visible:

- validation par cachet dans le passeport current-post utilise encore un `alert("... a implementer")`

Conclusion:

- tout ce qui ressemble a une fonctionnalite complete ne l'est pas forcement
- verifier les handlers reels avant de brancher de la logique metier dessus
