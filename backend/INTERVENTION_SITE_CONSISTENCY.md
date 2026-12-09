# Site and intervention consistency

Create each intervention inside a MongoDB transaction. In that transaction, call `lockSiteForIntervention(siteId, clientId, session)` before reading the site's sector and position or inserting the intervention. Reject a missing site and an inactive sector. Use the returned site values for the intervention and commit its initial history in the same transaction.

Site updates write the same site document within their transaction. Concurrent site edits and intervention creation therefore conflict; `withTransaction` retries the transaction against current data. Do not insert interventions outside this protocol.

The service coordinates the transaction; repository functions execute the shared write and other database operations using the same session.
