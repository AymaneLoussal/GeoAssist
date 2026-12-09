# Backend architecture

Requests follow routes, middleware, controllers, services, repositories and models. Authentication middleware uses the user repository to load the authenticated account. Controllers handle HTTP; services enforce business rules and coordinate transactions; repositories perform Mongoose queries; models define schemas and indexes.

Repository operations used in transactions receive the MongoDB session from the service. Site updates and future intervention creation must preserve the shared site write described in `INTERVENTION_SITE_CONSISTENCY.md`.

Future geospatial queries and aggregation pipelines belong in repositories. Business validation, distance checks and assignment rules remain in services.
