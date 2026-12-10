# GeoAssist

GeoAssist is a React, Express and MongoDB application for reporting site breakdowns and assigning nearby technicians. Clients manage sites and reports; technicians record a position, find nearby work and manage missions.

## Requirements

- Node.js 20 or later and npm.
- MongoDB with a replica set: transactions are required for site updates, reporting and assignment. MongoDB Atlas or a local single-node replica set can be used.
- Chrome or Edge for the browser tests. The maps use OpenStreetMap tiles and need network access.

## Local setup

Install the backend and frontend dependencies separately:

```sh
npm --prefix backend install
npm --prefix frontend install
```

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`. Set `MONGODB_URI` to your replica-set database and `JWT_SECRET` to a strong private value. Never commit real credentials. `PORT` defaults to 5000, `CLIENT_URL` controls the allowed frontend origin, `JWT_EXPIRES_IN` controls token lifetime, and `VITE_API_URL` defaults to `/api`. The Vite development proxy targets port 5000; update its configuration if the backend port differs.

For a local single-node replica set, start MongoDB with `mongod --replSet rs0 --dbpath <existing-data-directory>`, then connect using `mongosh` and run `rs.initiate()`. Wait for the node to become primary. An example local application URI is `mongodb://127.0.0.1:27017/geoassist?replicaSet=rs0`. Use a dedicated data directory and consult your MongoDB installation instructions for service configuration.

Start the services in separate terminals:

```sh
npm run dev:backend
npm run dev:frontend
```

Open `http://localhost:5173`. The health endpoint is `GET /api/health`.

## Demo data

Run `npm --prefix backend run seed` only against the intended development database. The seed adds missing demo records, preserves existing ones and stops on conflicts; it does not reset the database. It requires replica-set transactions. It provides two clients, two technicians, three sectors, six sites and ten interventions. The two technicians initially have active demo missions; complete those missions before searching for new work.

| Account | Role | Demo password |
|---|---|---|
| `client1@geoassist.test`, `client2@geoassist.test` | Client | `Client123!` |
| `tech1@geoassist.test`, `tech2@geoassist.test` | Technician | `Tech123!` |

These are public development-only credentials. Do not use this seed or these credentials in production.

## Tests and build

Set `TEST_MONGODB_URI` to a replica-set connection that permits creation and deletion of **test databases**. Tests generate unique database names and drop those databases during cleanup; do not point tests at a server where that permission is inappropriate. For browser tests, set `BROWSER_PATH` if Chrome or Edge is not installed at the Windows paths used by the tests.

```sh
npm --prefix backend test
npm --prefix frontend run test:auth
npm --prefix frontend run test:sites
npm --prefix frontend run test:e2e
npm run build:frontend
```

The end-to-end test creates a site and report, then exercises position, proximity, assignment, mission, note, closure, history and statistics. Backend tests cover ownership, invalid input, rollback, radius limits, concurrent assignment, seed repeatability and the 60-minute statistics example. No ESLint script is configured.

Presentation guidance is in [docs/SOUTENANCE.md](docs/SOUTENANCE.md).

## Architecture and data

Requests pass through routes, middleware, controllers, services, repositories and Mongoose models. Controllers handle HTTP; services enforce rules and orchestrate transactions; repositories perform queries and aggregations. The four collections are users, sectors, sites and interventions. See [backend architecture](backend/ARCHITECTURE.md) and [site consistency](backend/INTERVENTION_SITE_CONSISTENCY.md).

Positions are GeoJSON Points in `[longitude, latitude]` order. Interventions have a `2dsphere` location index and a partial unique index on a technician's active missions. Site updates and intervention creation write the same site inside a transaction. Assignment writes the technician document inside a transaction, rechecks its current position and availability, checks active work and distance, and conditionally updates the intervention with its history.

Two repository aggregations implement the main reporting queries:

1. Nearby work: `$geoNear` is the first stage, with available/unassigned status, a radius converted from km to meters, followed by `$limit: 5`, site/sector lookups and a restricted projection with distance in km.
2. Sector statistics: `$match` restricts the client and optional reporting period; `$group` counts reports and closed reports and uses `$avg` for closed durations; `$lookup` and `$project` return sector information, including inactive sectors. No closed reports yields a null average.

Main dependencies: Express handles HTTP routes; Mongoose models and queries MongoDB; bcryptjs checks password hashes; jsonwebtoken creates and verifies JWTs; cors controls browser origins; dotenv loads local configuration. React and React Router provide the interface and navigation; Leaflet and React Leaflet provide maps; Vite builds and serves the frontend; Tailwind CSS provides styling; Playwright Core drives browser tests.

## API

Requests other than health and login require `Authorization: Bearer <token>`. IDs are MongoDB ObjectIds. The authenticated user, report ownership and status history are determined by the server.

| Method | Path | Role | Body or query |
|---|---|---|---|
| GET | `/api/health` | Public | — |
| POST | `/api/auth/login` | Public | `email`, `password` |
| GET | `/api/auth/me` | Authenticated | — |
| GET | `/api/secteurs` | Client | `actif=true` or `false` |
| GET, POST | `/api/sites` | Client | POST: `nom`, `adresse`, `secteur`, `localisation` |
| PATCH | `/api/sites/:id` | Owner | Editable site fields; position and sector lock after first report |
| POST | `/api/interventions` | Client | `titre`, `description`, `site` |
| GET | `/api/interventions` | Client or technician | Optional `statut`, `secteur`; scoped to owner or assigned technician |
| GET | `/api/interventions/:id` | Participant | Includes notes and status history |
| PATCH | `/api/techniciens/me/position` | Technician | `localisation: { type: "Point", coordinates: [longitude, latitude] }` |
| PATCH | `/api/techniciens/me/disponibilite` | Technician | `disponible` boolean |
| GET | `/api/interventions/proches` | Technician | `rayon` in km, 0.1–50 |
| PATCH | `/api/interventions/:id/prise-en-charge` | Technician | `rayon` number in km, 0.1–50 |
| PATCH | `/api/interventions/:id/statut` | Assigned technician | `statut`: `en_cours` or `terminee` |
| POST | `/api/interventions/:id/notes` | Participant | `texte`, 1–1000 characters, before closure |
| GET | `/api/statistiques/secteurs` | Client | Optional inclusive `debut` and `fin` dates, `YYYY-MM-DD` in UTC |

Validation failures return 400, missing/invalid authentication 401, role failures 403, inaccessible details 404, and invalid transitions or conflicts 409.
