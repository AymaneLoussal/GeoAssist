# GeoAssist — préparation de la soutenance

Ce document sert à s'entraîner : où se trouve chaque fonctionnalité, quelles modifications un jury peut demander, et les questions probables. Les chemins backend partent de `backend/src/`, les chemins frontend de `frontend/src/`.

## 1. User stories et code

| US | Besoin | Route | Service | Repository | Écran | Test |
|---|---|---|---|---|---|---|
| US01 | Connexion, déconnexion | `POST /api/auth/login`, `GET /api/auth/me` | `authService.loginUser` | `findUserByEmailWithPassword` | `pages/LoginPage.jsx`, `context/AuthContext.jsx` | `auth.test.js`, `browser-auth.test.js` |
| US02 | Secteurs actifs et sites du client | `GET /api/secteurs`, `GET /api/sites` | `findSecteurs`, `findSitesByClient` | `findSecteursByStatus`, `findSitesByOwner` | `pages/ClientSitesPage.jsx` | `secteurs-sites.test.js`, `browser-sites.test.js` |
| US03 | Créer un site localisé | `POST /api/sites` | `createClientSite` | `createSite` | `components/CreateSiteForm.jsx` | `secteurs-sites.test.js` |
| US04 | Modifier un site | `PATCH /api/sites/:id` | `updateClientSite` | `findSiteByOwner`, `updateSite`, `interventionExistsForSite` | `components/CreateSiteForm.jsx` | `secteurs-sites.test.js`, `intervention-create.test.js` |
| US05 | Signaler une panne | `POST /api/interventions` | `reportBreakdown` | `lockSiteForIntervention`, `createIntervention` | `pages/ReportBreakdownPage.jsx` | `intervention-create.test.js` |
| US06 | Retrouver ses signalements | `GET /api/interventions`, `GET /api/interventions/:id` | `listInterventions`, `getIntervention` | `findInterventions`, `findIntervention` | `pages/ClientInterventionsPage.jsx` | `browser-sites.test.js` |
| US07 | Enregistrer sa position | `PATCH /api/techniciens/me/position`, `PATCH /api/techniciens/me/disponibilite` | `setPosition`, `setAvailability` | `updateTechnician` | `components/technician/TechnicianMap.jsx`, `SearchToolbar.jsx` | `browser-e2e.test.js` |
| US08 | Rechercher les demandes proches | `GET /api/interventions/proches` | `searchNearby` | `findNearbyInterventions` (`$geoNear`) | `components/technician/NearbyList.jsx` | `intervention-create.test.js`, `seed.test.js` |
| US09 | Prendre une demande | `PATCH /api/interventions/:id/prise-en-charge` | `takeIntervention`, `prepareAssignment` | `lockTechnician`, `findAvailableInterventionWithinRadius`, `assignIntervention` | `NearbyList.jsx` | `assignment.test.js`, `business-rules.test.js` |
| US10 | Démarrer puis terminer | `PATCH /api/interventions/:id/statut` | `changeStatus`, `previousStatusFor` | `transitionIntervention` | `components/technician/MissionList.jsx` | `business-rules.test.js`, `browser-e2e.test.js` |
| US11 | Ajouter une observation | `POST /api/interventions/:id/notes` | `addNote` | `appendNote` | `components/InterventionNotes.jsx` | `assignment.test.js`, `browser-e2e.test.js` |
| US12 | Consulter l'historique | `GET /api/interventions/:id` | `getIntervention` | `findIntervention` | `components/InterventionHistory.jsx` | `browser-e2e.test.js`, `browser-auth.test.js` |
| US13 | Indicateurs par secteur | `GET /api/statistiques/secteurs` | `sectorStatistics`, `parseDay` | `aggregateSectorStatistics`, `aggregateGlobalStatistics` | `pages/ClientDashboardPage.jsx` | `statistiques.test.js`, `seed.test.js` |

Les tests backend sont dans `backend/tests/`, les tests navigateur dans `frontend/tests/`.

## 2. Mises en situation

Pour chaque scénario : travailler sur une branche dédiée, modifier le minimum, puis lancer les tests indiqués. Les solutions sont des exemples, pas du code présent dans le projet.

### 2.1 Réduire le rayon maximal à 30 km

**Demande.** Le rayon de recherche doit être compris entre 0,1 et 30 km.

**Fichiers.** `services/interventionService.js` (`MAX_RADIUS_KM`), `frontend/src/constants.js` (`MAX_RADIUS_KM`), le message d'erreur dans `pages/TechnicianDashboardPage.jsx`, `tests/intervention-create.test.js`.

**Indices.** La règle est vérifiée deux fois : par le backend (seule garantie réelle) et par le frontend (confort de l'utilisateur).

**Solution.**

```js
// backend/src/services/interventionService.js
const MAX_RADIUS_KM = 30;
// frontend/src/constants.js
export const MAX_RADIUS_KM = 30;
```

Remplacer « entre 0,1 et 50 km » par « entre 0,1 et 30 km » et adapter les tests qui utilisent `rayon=50` et `rayon=50.01`.

**Tester.** `npm --prefix backend test`, puis une recherche à 31 km dans l'interface (message d'erreur) et par l'API (400).

### 2.2 Renvoyer 3 résultats au lieu de 5

**Fichiers.** `repositories/interventionRepository.js` (`findNearbyInterventions`), `components/technician/NearbyList.jsx` (texte « 5 maximum »), `tests/seed.test.js`.

**Indices.** `$limit` vient juste après `$geoNear`, qui trie déjà par distance.

**Solution.** `{ $limit: 3 }` et « 3 maximum » dans l'écran ; dans `seed.test.js`, attendre 3 résultats à 5 km.

**Tester.** `npm --prefix backend test` ; avec `tech1`, une recherche à 5 km affiche 3 résultats.

### 2.3 Ajouter une priorité à l'intervention

**Demande.** Le client choisit `basse`, `normale` ou `haute` au signalement.

**Fichiers.** `models/Intervention.js`, `services/interventionService.js` (`isValidReport`, `reportBreakdown`), `pages/ReportBreakdownPage.jsx`, puis `pages/ClientInterventionsPage.jsx` pour l'affichage.

**Indices.** `isValidReport` refuse les clés inconnues avec `hasOnlyKeys` : il faut y ajouter `priorite`.

**Solution.**

```js
// models/Intervention.js, dans le schéma
priorite: { type: String, enum: ["basse", "normale", "haute"], default: "normale" },

// services/interventionService.js
const PRIORITES = ["basse", "normale", "haute"];
const isValidReport = (data) =>
  isPlainObject(data) &&
  hasOnlyKeys(data, ["titre", "description", "site", "priorite"]) &&
  isTextBetween(data.titre, 3, 150) &&
  isTextBetween(data.description, 5, 2000) &&
  isObjectIdString(data.site) &&
  (data.priorite === undefined || PRIORITES.includes(data.priorite));
// dans reportBreakdown : priorite: data.priorite || "normale",
```

Dans le formulaire : un `<select>` lié à un état `priorite`, envoyé avec le reste.

**Tester.** Un signalement avec `"priorite": "urgente"` renvoie 400 ; sans priorité, le document contient `normale`.

### 2.4 Ajouter le statut « annulée »

**Demande.** Le technicien peut annuler une mission `affectee`.

**Fichiers.** `models/Intervention.js` (`INTERVENTION_STATUTS`), `services/interventionService.js` (`changeStatus`, `previousStatusFor`), `frontend/src/constants.js` (`STATUS_LABELS`), `components/StatusBadge.jsx` (couleur), `components/technician/MissionList.jsx` (bouton).

**Indices.** `previousStatusFor` donne le seul statut de départ autorisé ; `transitionIntervention` ne met à jour que si le statut actuel correspond, ce qui évite les doubles transitions. L'index unique partiel ne compte que `affectee` et `en_cours` : une mission annulée libère le technicien.

**Solution.**

```js
export const INTERVENTION_STATUTS = ["a_prendre_en_charge", "affectee", "en_cours", "terminee", "annulee"];

export const previousStatusFor = (next) =>
  ({ en_cours: "affectee", terminee: "en_cours", annulee: "affectee" })[next] || null;
// dans changeStatus : accepter ["en_cours", "terminee", "annulee"]
```

Ajouter `annulee: "Annulée"` dans `STATUS_LABELS` et un bouton « Annuler » pour les missions `affectee`.

**Tester.** Ajouter un cas dans `business-rules.test.js` : `previousStatusFor("annulee")` vaut `"affectee"`. Vérifier qu'annuler une mission `en_cours` renvoie 409.

### 2.5 Compter les interventions en cours par secteur

**Fichiers.** `repositories/interventionRepository.js` (`statisticsFields`), `pages/ClientDashboardPage.jsx`, `tests/statistiques.test.js`.

**Indices.** `statisticsFields` est partagé par les deux pipelines : un ajout à cet endroit apparaît dans `secteurs` et dans `global`. Penser au `$project` des secteurs.

**Solution.**

```js
enCours: { $sum: { $cond: [{ $eq: ["$statut", "en_cours"] }, 1, 0] } },
```

Ajouter `enCours: 1` dans les deux `$project` et l'afficher dans le tableau de bord.

**Tester.** Dans `statistiques.test.js`, insérer une intervention `en_cours` et vérifier `enCours: 1`.

### 2.6 Refuser une position trop ancienne

**Demande.** La prise en charge est refusée si la position date de plus de 2 heures.

**Fichiers.** `services/interventionService.js` (`prepareAssignment`), `tests/business-rules.test.js`.

**Indices.** `setPosition` enregistre déjà `positionUpdatedAt`. `prepareAssignment` reçoit une date, ce qui permet de la tester sans attendre.

**Solution.**

```js
const MAX_POSITION_AGE_MS = 2 * 60 * 60 * 1000;
// au début de prepareAssignment
if (!technician?.positionUpdatedAt || date - technician.positionUpdatedAt > MAX_POSITION_AGE_MS) return null;
```

Appliquer la même règle dans `searchNearby` pour que la recherche et la prise en charge restent cohérentes.

**Tester.** Un cas avec `positionUpdatedAt` vieux de 3 heures renvoie `null` dans `business-rules.test.js`. Attention : le seed fixe `positionUpdatedAt` de `tech1` au 1er janvier 2026, il faudrait alors que tech1 enregistre de nouveau sa position.

### 2.7 Chasse au bug : latitude et longitude inversées

**Demande.** « Les interventions proches ne s'affichent plus. » Le jury a inversé l'ordre des coordonnées quelque part.

**Fichiers à inspecter.** `components/technician/TechnicianMap.jsx` (`SelectPosition`), `components/CreateSiteForm.jsx`, `services/technicienService.js`.

**Indices.** GeoJSON et MongoDB utilisent `[longitude, latitude]` ; Leaflet utilise `[latitude, longitude]`. À Safi, la longitude vaut environ -9,2 et la latitude 32,3. Une latitude de -9,2 place le point dans l'océan Atlantique, au sud de l'équateur.

**Solution.** Au clic : `onSelect([event.latlng.lng, event.latlng.lat])`. Pour afficher : `center={[position[1], position[0]]}`.

**Tester.** Enregistrer une position, lire `localisation.coordinates` dans MongoDB (premier nombre ≈ -9), relancer `test:e2e`.

### 2.8 Deux techniciens acceptent en même temps

**Demande.** Expliquer et prouver qu'une intervention ne peut pas être affectée deux fois.

**Fichiers.** `services/interventionService.js` (`takeIntervention`), `repositories/interventionRepository.js` (`assignIntervention`), `models/Intervention.js` (index), `tests/assignment.test.js`.

**Explication.**

1. `assignIntervention` met à jour seulement si l'intervention est encore `a_prendre_en_charge` et sans technicien. La deuxième requête ne trouve plus de document et reçoit 409.
2. Tout se passe dans une transaction ; MongoDB détecte les écritures concurrentes sur le même document et relance l'une des transactions avec les données à jour.
3. Pour un même technicien, `lockTechnician` et l'index unique partiel empêchent deux missions actives ; une erreur 11000 devient 409.

**Tester.** `assignment.test.js` lance deux prises en charge avec `Promise.all` et attend `[200, 409]`, puis vérifie qu'une seule affectation figure dans l'historique.

### 2.9 Nombre de sites par secteur

**Demande.** `GET /api/secteurs` renvoie aussi le nombre de sites de chaque secteur.

**Fichiers.** `repositories/secteurRepository.js`, `services/secteurService.js`, `controllers/secteurController.js` (inchangé).

**Indices.** Faire le calcul dans MongoDB avec une agrégation dans le repository, pas avec une boucle en JavaScript. Le nom de la collection des sites est `sites`.

**Solution.**

```js
export const findSecteursWithSiteCount = (actif) =>
  Secteur.aggregate([
    { $match: { actif } },
    { $lookup: { from: "sites", localField: "_id", foreignField: "secteur", as: "sites" } },
    { $project: { code: 1, libelle: 1, actif: 1, nombreSites: { $size: "$sites" } } },
    { $sort: { libelle: 1 } },
  ]);
```

Remarque : ce compte inclut les sites de tous les clients. Pour un client, filtrer avec un `$lookup` à pipeline sur `client`.

**Tester.** Après le seed, Safi Centre compte 2 sites et Safi Nord 3.

### 2.10 Modifier une note par son auteur seulement

**Fichiers.** `routes/interventionRoutes.js`, `controllers/interventionController.js`, `services/interventionService.js`, `repositories/interventionRepository.js`.

**Indices.** Chaque note a un `_id` (sous-document Mongoose). Mettre la condition d'auteur dans le filtre de mise à jour : la vérification et l'écriture sont alors atomiques.

**Solution.**

```js
// repository
export const updateNote = (id, noteId, userId, texte) =>
  Intervention.findOneAndUpdate(
    { _id: id, statut: { $ne: "terminee" }, notes: { $elemMatch: { _id: noteId, auteur: userId } } },
    { $set: { "notes.$.texte": texte } },
    { returnDocument: "after", runValidators: true },
  );
// route
router.patch("/:id/notes/:noteId", authenticate, authorizeRoles("client", "technicien"), editInterventionNote);
```

Le service valide `texte` comme `addNote` (`isTextBetween(texte, 1, 1000)`) et renvoie 409 si `updateNote` ne trouve rien.

**Tester.** L'auteur obtient 200 ; l'autre participant obtient 409 ; après clôture, 409.

## 3. Questions probables

**Pourquoi un replica set ?** Les transactions MongoDB n'existent que sur un replica set. Elles sont utilisées pour le signalement, la modification d'un site et la prise en charge.

**Comment fonctionne l'authentification ?** Le mot de passe est comparé à son empreinte bcrypt. Le serveur signe un JWT (`JWT_SECRET`, durée `JWT_EXPIRES_IN`). `authenticate` vérifie le jeton et recharge l'utilisateur ; `authorizeRoles` contrôle le rôle.

**Pourquoi `$geoNear` plutôt qu'un calcul en JavaScript ?** MongoDB utilise l'index `2dsphere`, filtre par rayon et trie par distance avant de renvoyer les 5 premiers. On ne charge pas toutes les interventions en mémoire.

**Pourquoi refaire le calcul de distance à la prise en charge ?** Le frontend peut être modifié. Le backend recalcule avec `$geoNear` depuis la dernière position enregistrée du technicien, la même méthode que la recherche.

**Pourquoi `[longitude, latitude]` ?** C'est l'ordre imposé par GeoJSON et MongoDB. Leaflet utilise l'ordre inverse, d'où les conversions dans le frontend.

**À quoi servent les index ?** `2dsphere` pour la proximité ; l'index unique partiel pour une seule mission active par technicien ; les autres accélèrent les listes et filtres.

**Pourquoi le message des erreurs 500 est-il masqué ?** Il peut révéler un détail interne (configuration, requête). Le client reçoit `Internal server error`, la cause est écrite dans les journaux du serveur.

**Comment les statistiques sont-elles calculées ?** Deux agrégations avec le même `$match` (client et période) et les mêmes champs `$group` : une par secteur, une pour le total. `$avg` ignore les interventions non clôturées.

**Pourquoi des données de démonstration avec des `_id` fixes ?** Le seed peut être relancé sans doublon, et `seed:reset` supprime uniquement ces enregistrements.

**Limites du MVP.** Pas de rafraîchissement automatique des missions, pas de pagination, pas de gestion des secteurs depuis l'interface, pas de notifications, tuiles OpenStreetMap dépendantes du réseau.
