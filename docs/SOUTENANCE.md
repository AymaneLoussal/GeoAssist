# GeoAssist — préparation de la soutenance

Le brief prévoit 45 minutes : démonstration 10 min, analyse du code 10 min, mise en situation 20 min et questions 5 min.

## Démonstration — 10 min

1. Démarrer MongoDB en replica set et les deux applications selon le README. Utiliser une base de démonstration distincte et exécuter le seed si elle est vide.
2. Se connecter comme client, créer un site sur la carte, puis signaler une panne. Afficher les filtres et le détail.
3. Se connecter comme technicien. Une mission démo peut déjà être active : la démarrer et la terminer avant de chercher une nouvelle demande. Déclarer sa disponibilité, enregistrer une position et rechercher à proximité.
4. Prendre en charge la panne, la démarrer, ajouter une observation puis la terminer.
5. Revenir au client, afficher le journal des quatre statuts et les indicateurs par secteur.

Le seed conserve les données existantes ; ne pas le relancer dans l'espoir de réinitialiser une démonstration modifiée. Préparer une base de démonstration dédiée pour un scénario reproductible.

## Analyse du code — 10 min

- Suivre une requête de la route au contrôleur, au service, au repository et au modèle.
- Expliquer le verrou partagé sur le site lors de la création d'une intervention et d'une modification concurrente.
- Montrer `$geoNear`, les coordonnées `[longitude, latitude]`, l'index `2dsphere` et la conversion des distances.
- Montrer le verrou transactionnel du technicien, le contrôle de distance, l'index d'unicité partiel et l'historique écrit avec chaque statut.
- Expliquer `$match`, `$group`, `$avg` et `$project` dans les statistiques.

## Mise en situation — 20 min

Essayer un autre compte client, un rayon trop petit ou invalide, un technicien indisponible, une position GPS refusée, deux prises en charge simultanées, une clôture avant démarrage et une note après clôture. Les tests automatisés correspondants utilisent des bases isolées.

## Questions — 5 min

Être prêt à expliquer JWT et bcrypt, les droits de propriété, les transactions et retries MongoDB, les index, les coordonnées GeoJSON, le calcul de distance, les limites du MVP et les choix de tests.

## Points à vérifier avant livraison

- Obtenir le lien Figma et comparer les écrans demandés au brief ; le lien n'était pas disponible lors de la préparation.
- Vérifier dans Jira au moins une règle d'automatisation et son exécution ; les outils disponibles n'ont pas exposé la configuration des règles.
- Ouvrir visuellement les deux diagrammes UML et vérifier la modification locale du diagramme de cas d'utilisation avant de la partager.
- Rejouer la démonstration avec les données et l'environnement qui seront utilisés le jour de la soutenance.
