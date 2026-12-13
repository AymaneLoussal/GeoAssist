# GeoAssist — déroulé de la soutenance

Durée prévue : 45 minutes. Démonstration 10 min, analyse du code 10 min, mise en situation 20 min, questions 5 min.

Les scénarios de mise en situation, la correspondance entre user stories et code, et les questions probables sont dans [PREPARATION-SOUTENANCE.md](PREPARATION-SOUTENANCE.md).

## Avant la soutenance

1. Démarrer MongoDB en replica set, puis le backend et le frontend (voir le [README](../README.md)).
2. Remettre les données de démonstration à zéro. Cette commande supprime définitivement les modifications faites pendant les essais :

   ```sh
   npm run seed:reset
   npm run seed:reset -- --confirm
   npm run seed
   ```

3. Lancer `npm --prefix backend test` et `npm --prefix frontend run test:e2e` pour vérifier l'environnement.
4. Ouvrir les deux diagrammes UML de `docs/uml/` dans draw.io.
5. Préparer les liens externes :
   - Maquettes Figma : *à compléter*.
   - Tableau Jira : *à compléter*. Vérifier vous-même au moins une règle d'automatisation et son historique d'exécution.

## Démonstration — 10 min

1. **Client** (`client1@geoassist.test` / `Client123!`)
   - Mes sites : la carte, le site « Démo - Sud 1 » marqué inactif, la création d'un site par clic sur la carte.
   - Signaler une panne : seuls les sites des secteurs actifs sont proposés. Le backend refuse aussi un site d'un secteur inactif.
   - Mes signalements : filtres par statut et par secteur, détail, journal.
   - Tableau de bord : Safi Centre affiche une moyenne de 60,0 min (30 et 90 min) ; Safi Sud apparaît avec « (inactif) ».
2. **Technicien** (`tech1@geoassist.test` / `Tech123!`) : il est déjà disponible et positionné, sans mission.
   - Rechercher avec un rayon de 1 km, puis de 5 km : la liste s'arrête à 5 résultats triés par distance, et le cercle suit le rayon.
   - Prendre en charge une intervention, la démarrer, ajouter une observation, la terminer.
3. **Retour client** : le journal montre les quatre statuts avec leur auteur et la statistique est mise à jour.

## Analyse du code — 10 min

| Point à montrer | Fichier |
|---|---|
| Parcours d'une requête | `backend/src/routes/interventionRoutes.js`, puis `controllers/interventionController.js`, `services/interventionService.js`, `repositories/interventionRepository.js`, `models/Intervention.js` |
| JWT et rôles | `backend/src/middlewares/authMiddleware.js`, `services/authService.js` |
| Recherche de proximité | `findNearbyInterventions` : `$geoNear`, `[longitude, latitude]`, index `2dsphere`, km convertis en mètres, `$limit: 5` |
| Prise en charge | `takeIntervention` : transaction, `lockTechnician`, `prepareAssignment`, contrôle de distance avec `findAvailableInterventionWithinRadius`, index unique partiel |
| Cohérence site / signalement | [backend/INTERVENTION_SITE_CONSISTENCY.md](../backend/INTERVENTION_SITE_CONSISTENCY.md) |
| Statistiques | `aggregateSectorStatistics` et `aggregateGlobalStatistics` : `$match`, `$group`, `$avg`, `$lookup`, `$project` |
| Erreurs | `utils/httpError.js`, `middlewares/errorMiddleware.js` |
| Frontend | `pages/TechnicianDashboardPage.jsx` et `components/technician/` |

## Mise en situation — 20 min

Voir [PREPARATION-SOUTENANCE.md](PREPARATION-SOUTENANCE.md). Garder une branche de travail séparée pour les modifications demandées en direct.

## Questions — 5 min

Réponses courtes dans [PREPARATION-SOUTENANCE.md](PREPARATION-SOUTENANCE.md#questions-probables).
