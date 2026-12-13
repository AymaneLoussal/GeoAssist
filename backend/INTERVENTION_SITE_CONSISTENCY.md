# Cohérence entre un signalement et la modification d'un site

## Le problème

Une intervention copie le secteur et la position de son site au moment du signalement. Après le premier signalement, le secteur et la position du site ne peuvent plus changer (réponse 409).

Sans précaution, deux requêtes simultanées sur le même site peuvent casser cette règle :

1. Le client modifie la position du site. `updateClientSite` vérifie qu'aucune intervention n'existe : c'est le cas.
2. Au même moment, un signalement lit l'ancienne position du site et crée l'intervention.
3. La modification est enregistrée.

Résultat : le site a une nouvelle position alors qu'une intervention existe déjà, et l'intervention garde l'ancienne position.

## La solution

Les deux opérations s'exécutent dans une transaction MongoDB et **écrivent le même document site** avant de lire ou de créer quoi que ce soit :

- le signalement (`reportBreakdown` dans `src/services/interventionService.js`) appelle d'abord `lockSiteForIntervention(siteId, clientId, session)`, qui fait `$inc: { __v: 1 }` sur le site et renvoie ses valeurs actuelles ;
- la modification (`updateClientSite` dans `src/services/siteService.js`) enregistre le site avec `updateSite(site, session)`, qui fait aussi `$inc: { __v: 1 }`, même si les valeurs ne changent pas.

Deux transactions qui écrivent le même document entrent en conflit. MongoDB annule l'une d'elles et `session.withTransaction` la relance avec les données à jour :

- si le signalement passe en premier, la modification relancée trouve l'intervention et répond 409 ;
- si la modification passe en premier, le signalement relancé utilise la nouvelle position et le nouveau secteur.

Dans les deux cas, l'intervention et le site restent cohérents.

## Règles à respecter

- Créer une intervention uniquement dans une transaction qui appelle d'abord `lockSiteForIntervention`.
- Refuser un site introuvable (404) ou un secteur inactif (400).
- Utiliser les valeurs renvoyées par `lockSiteForIntervention` pour le secteur et la position de l'intervention.
- Écrire l'historique initial dans la même transaction.
- Le service gère la transaction ; les fonctions du repository reçoivent la même `session`.

Le seed (`src/seed.js`) suit le même protocole.

## Même idée pour les techniciens

La prise en charge (`takeIntervention`) écrit d'abord le technicien avec `lockTechnician(id, session)`. Deux prises en charge simultanées par le même technicien entrent donc en conflit, et l'index unique partiel sur `technicien` (statuts `affectee` et `en_cours`) empêche dans tous les cas deux missions actives.

## Tests

- `tests/intervention-create.test.js` : signalement et modification du site lancés en même temps.
- `tests/assignment.test.js` : deux techniciens sur la même intervention, une seule prise en charge réussit (200 et 409).
