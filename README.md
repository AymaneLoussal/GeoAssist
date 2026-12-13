# GeoAssist

GeoAssist est une application MERN (React, Express, MongoDB) de signalement de pannes et d'affectation de techniciens à proximité. Le client gère ses sites et signale des pannes ; le technicien enregistre sa position, recherche les interventions proches et suit ses missions.

Préparation de la soutenance : [docs/SOUTENANCE.md](docs/SOUTENANCE.md) et [docs/PREPARATION-SOUTENANCE.md](docs/PREPARATION-SOUTENANCE.md).

## Prérequis

- Node.js 20 ou plus récent et npm.
- MongoDB en **replica set** : les transactions sont utilisées pour la modification d'un site, le signalement d'une panne et la prise en charge. MongoDB Atlas ou un replica set local à un seul nœud conviennent.
- Chrome ou Edge pour les tests navigateur. Les cartes utilisent les tuiles OpenStreetMap et ont besoin d'Internet.

## Installation

```sh
npm install
npm --prefix backend install
npm --prefix frontend install
```

Copier `backend/.env.example` vers `backend/.env` et `frontend/.env.example` vers `frontend/.env`, puis renseigner :

| Variable | Rôle |
|---|---|
| `MONGODB_URI` | Base MongoDB en replica set |
| `JWT_SECRET` | Secret de signature des jetons (valeur longue et privée) |
| `JWT_EXPIRES_IN` | Durée de vie du jeton (par défaut `7d`) |
| `PORT` | Port du backend (par défaut 5000) |
| `CLIENT_URL` | Origine autorisée par CORS |
| `NODE_ENV` | `development` ajoute la pile d'appel aux erreurs 4xx |
| `VITE_API_URL` | URL de l'API pour le frontend (par défaut `/api`) |

Ne jamais committer de fichier `.env`. Le proxy Vite cible le port 5000 ; l'adapter si le backend utilise un autre port.

Replica set local : démarrer `mongod --replSet rs0 --dbpath <dossier-de-données>`, puis exécuter `rs.initiate()` dans `mongosh`. Exemple d'URI : `mongodb://127.0.0.1:27017/geoassist?replicaSet=rs0`.

## Démarrage

Dans deux terminaux :

```sh
npm run dev:backend
npm run dev:frontend
```

Ouvrir `http://localhost:5173`. Le point de santé est `GET /api/health`.

## Données de démonstration

Les données de démonstration sont définies dans `backend/src/demoData.js` avec des `_id` fixes.

```sh
npm run seed
```

Le seed crée seulement les enregistrements de démonstration manquants. Il ne modifie jamais un enregistrement existant et s'arrête sans rien écrire en cas de conflit.

| Compte | Rôle | Mot de passe | Situation |
|---|---|---|---|
| `client1@geoassist.test` | Client | `Client123!` | 4 sites dont un dans le secteur inactif Sud |
| `client2@geoassist.test` | Client | `Client123!` | 3 sites |
| `tech1@geoassist.test` | Technicien | `Tech123!` | Disponible, positionné au centre de Safi, sans mission |
| `tech2@geoassist.test` | Technicien | `Tech123!` | Une mission `affectee` |
| `tech3@geoassist.test` | Technicien | `Tech123!` | Une mission `en_cours` |

Le jeu contient 3 secteurs (Safi Centre, Safi Nord, Safi Sud inactif), 7 sites et 15 interventions : 7 à prendre en charge (6 à moins de 2 km de tech1, une à environ 11 km), 1 affectée, 1 en cours et 6 terminées, dont 2 dans le secteur Sud clôturées avant sa désactivation.

Ces mots de passe sont publics et réservés au développement.

### Réinitialiser la démonstration

```sh
npm run seed:reset
npm run seed:reset -- --confirm
npm run seed
```

- Sans `--confirm`, le script affiche la base utilisée et les enregistrements de démonstration trouvés, sans rien supprimer.
- Avec `--confirm`, il supprime **définitivement** uniquement les `_id` de démonstration, dans une transaction. Les modifications faites pendant les essais (missions terminées, notes…) sont perdues.
- Il refuse tout si un enregistrement qui n'est pas de démonstration utilise un utilisateur, un site ou un secteur de démonstration.

## Tests et vérifications

Les tests d'intégration et navigateur demandent `TEST_MONGODB_URI`, une connexion replica set autorisée à créer et supprimer des **bases de test**. Chaque test crée une base au nom aléatoire puis la supprime. Définir `BROWSER_PATH` si Chrome ou Edge n'est pas installé à l'emplacement Windows habituel.

| Commande | Contenu |
|---|---|
| `npm run test:unit` | Tests unitaires backend, sans base de données |
| `npm --prefix backend test` | Tous les tests backend, y compris les tests d'intégration |
| `npm --prefix frontend run test:auth` | Connexion et rôles dans un vrai navigateur |
| `npm --prefix frontend run test:sites` | Sites, secteurs actifs et états des pages |
| `npm --prefix frontend run test:e2e` | Parcours complet : signalement, prise en charge, clôture, statistiques |
| `npm run build:frontend` | Build de production du frontend |
| `npm run format:check` | Vérification du formatage Prettier |

## Architecture

Chaque requête traverse les mêmes couches :

| Couche | Rôle | Exemple |
|---|---|---|
| Routes | URL, méthode et ordre des middlewares | `backend/src/routes/interventionRoutes.js` |
| Middlewares | Authentification JWT, rôles, erreurs | `backend/src/middlewares/authMiddleware.js` |
| Contrôleurs | Lire la requête, appeler le service, répondre | `backend/src/controllers/interventionController.js` |
| Services | Validation, règles métier, transactions | `backend/src/services/interventionService.js` |
| Repositories | Requêtes Mongoose et agrégations | `backend/src/repositories/interventionRepository.js` |
| Modèles | Schémas et index | `backend/src/models/Intervention.js` |

Le middleware d'authentification utilise le repository des utilisateurs pour charger le compte connecté. Les erreurs HTTP sont créées avec `httpError(statusCode, message)` (`backend/src/utils/httpError.js`) et traitées par `errorHandler`.

Exemple, la prise en charge `PATCH /api/interventions/:id/prise-en-charge` :

1. `interventionRoutes.js` : `authenticate`, puis `authorizeRoles("technicien")`, puis `acceptIntervention`.
2. `interventionController.js` : appelle `takeIntervention(id, technicianId, body)`.
3. `interventionService.js` : valide le rayon, puis dans une transaction :
   - `lockTechnician` écrit le technicien ;
   - `prepareAssignment` vérifie disponibilité, position et absence de mission active ;
   - `findAvailableInterventionWithinRadius` refait le calcul de distance avec `$geoNear` depuis la position enregistrée du technicien ;
   - `assignIntervention` affecte l'intervention et ajoute l'historique.
4. Une erreur de conflit devient une réponse 409.

### Données et index

Quatre collections : `users`, `secteurs`, `sites`, `interventions`. Les positions sont des points GeoJSON dans l'ordre `[longitude, latitude]`.

- Index `2dsphere` sur `interventions.localisation`, utilisé par `$geoNear`.
- Index unique partiel sur `interventions.technicien` limité aux statuts `affectee` et `en_cours` : un technicien ne peut pas avoir deux missions actives.
- Index `{ client, createdAt }` et `{ statut, secteur }` pour les listes et filtres.

La cohérence entre un signalement et une modification simultanée du même site est expliquée dans [backend/INTERVENTION_SITE_CONSISTENCY.md](backend/INTERVENTION_SITE_CONSISTENCY.md).

### Agrégations

1. **Interventions proches** (`findNearbyInterventions`) : `$geoNear` en première étape, interventions `a_prendre_en_charge` sans technicien, rayon converti de km en mètres, `$limit: 5`, puis `$lookup` du site et du secteur et distance renvoyée en km.
2. **Statistiques** (`aggregateSectorStatistics` et `aggregateGlobalStatistics`) : `$match` sur le client et la période, `$group` qui compte le total et les terminées et calcule `$avg` de la durée des interventions clôturées. Les secteurs inactifs restent affichés. Sans intervention clôturée, la moyenne vaut `null`.

### Dépendances principales

Backend : Express, Mongoose, bcryptjs, jsonwebtoken, cors, dotenv. Frontend : React, React Router, Leaflet et React Leaflet, Vite, Tailwind CSS. Tests navigateur : Playwright Core. Formatage : Prettier.

## API

Toutes les routes sauf `/api/health` et `/api/auth/login` demandent `Authorization: Bearer <token>`. Les identifiants sont des ObjectId MongoDB. L'utilisateur connecté, la propriété et l'historique des statuts sont déterminés par le serveur.

| Méthode | Chemin | Rôle | Corps ou paramètres |
|---|---|---|---|
| GET | `/api/health` | Public | — |
| POST | `/api/auth/login` | Public | `email`, `password` |
| GET | `/api/auth/me` | Connecté | — |
| GET | `/api/secteurs` | Client | `actif=true` (par défaut) ou `actif=false` |
| GET | `/api/sites` | Client | Sites du client connecté |
| POST | `/api/sites` | Client | `nom`, `adresse`, `secteur`, `localisation` |
| PATCH | `/api/sites/:id` | Client propriétaire | Champs modifiables ; secteur et position bloqués après le premier signalement |
| POST | `/api/interventions` | Client | `titre`, `description`, `site` |
| GET | `/api/interventions` | Client ou technicien | `statut`, `secteur` optionnels ; limité aux interventions du client ou du technicien |
| GET | `/api/interventions/:id` | Client ou technicien concerné | Détail avec notes et historique |
| GET | `/api/interventions/proches` | Technicien | `rayon` en km, de 0,1 à 50 |
| PATCH | `/api/interventions/:id/prise-en-charge` | Technicien | `rayon` en km, de 0,1 à 50 |
| PATCH | `/api/interventions/:id/statut` | Technicien affecté | `statut` : `en_cours` puis `terminee` |
| POST | `/api/interventions/:id/notes` | Client ou technicien concerné | `texte` de 1 à 1000 caractères, avant la clôture |
| PATCH | `/api/techniciens/me/position` | Technicien | `localisation: { type: "Point", coordinates: [longitude, latitude] }` |
| PATCH | `/api/techniciens/me/disponibilite` | Technicien | `disponible` booléen |
| GET | `/api/statistiques/secteurs` | Client | `debut` et `fin` optionnels, `AAAA-MM-JJ` inclus (UTC) |

`GET /api/statistiques/secteurs` renvoie `{ secteurs: [...], global: { total, terminees, moyenneMinutes } }`.

Codes d'erreur : 400 données invalides, 401 authentification absente ou invalide, 403 rôle non autorisé, 404 ressource introuvable ou inaccessible, 409 transition impossible ou conflit. Une erreur 500 renvoie toujours `Internal server error` ; la cause est seulement écrite dans les journaux du serveur.
