# Development instructions

- Write basic, clean, understandable JavaScript that a junior developer can follow.
- Use clear variable and function names and minimal or no comments.
- Avoid unnecessary abstractions, generic helpers, design patterns, and dependencies.
- Follow KISS, DRY, SRP, and YAGNI.
- Preserve the routes → middlewares → controllers → services → repositories → models architecture and use simple async/await. Middleware may use repositories for authentication.
- Respect security and business rules.
- Do not introduce Docker or rewrite working code without a clear reason.
- Never commit secrets or environment credentials.

## Demo data

- Demo records are defined in `backend/src/demoData.js` with fixed `_id` values; keep `seed.js`, `seedReset.js` and the seed tests in sync with it.
- Never run `npm run seed:reset -- --confirm` against a database without the user's explicit agreement: it permanently deletes the demo records.

## Git and Jira workflow

- Use GitHub Flow. For each Jira task or subtask, read its description and acceptance criteria, check Git status and inspect the existing implementation.
- Move the issue to In Progress and create or reuse an appropriate feature branch.
- Implement the smallest complete solution, run relevant tests and review the diff.
- Commit each completed subtask separately with a conventional commit containing the Jira key, then push it.
- Keep related backend and frontend subtasks on the same feature branch.
- Update Jira to reflect actual results and report completed work.
- Create a pull request for each completed feature. Merge only when acceptance criteria pass, tests succeed and there are no conflicts. If pull request tools are unavailable, provide the compare URL.
- Preserve local changes and database records. Never force push or rewrite Git history.
- Intervention creation must follow `backend/INTERVENTION_SITE_CONSISTENCY.md` so concurrent site edits remain consistent.

## Geolocation and assignment

- Use MongoDB GeoJSON and the existing 2dsphere index; implement geospatial database queries and aggregation pipelines in repositories.
- Use backend `$geoNear` for proximity searches, validate a radius of 0.1–50 km and convert kilometers to meters.
- Return at most five available interventions sorted by distance.
- When a technician accepts an intervention, revalidate actual distance on the backend using the technician's latest stored position; never trust a distance supplied or calculated by the frontend.
- Recheck technician availability, active missions and intervention status during assignment.
- Prevent concurrent assignment of the same intervention and multiple active missions per technician.
