# Learning notes for a Python-to-MERN transition

This project uses deliberately familiar backend concepts while introducing the JavaScript ecosystem.

## Node modules and npm workspaces

`package.json` is both the dependency manifest and the command/task entry point (similar to a Python project manifest plus script runner). `"type":"module"` selects standard JavaScript `import`/`export`. npm workspaces install API and UI dependencies from the root and share one lockfile; `npm ci` reproduces that exact dependency tree.

## Express and middleware

An Express app is a chain of middleware and route handlers, similar to ordered request middleware in a Python web framework. `app.js` composes that chain; `server.js` opens database/network resources and listens. Keeping those roles apart lets Supertest call the app directly in tests. Middleware order matters: JSON parsing and route handlers are registered before the 404 and error handlers.

## Mongoose and MongoDB

A Mongoose schema describes a document and its constraints; a model provides operations such as `find`, `create`, and `aggregate`. References are ObjectIds, not relational joins. `populate` resolves a reference for display. Indexes enforce properties such as unique active fingerprints; atomic update operators like `$inc` and `$push` apply a concurrent alert update as one document operation.

## React and Vite

React components are functions that return UI descriptions (JSX). `useState` holds local UI state; `useEffect` loads data or synchronizes with an external API. Vite serves source during local development and bundles it for production. The browser never connects directly to MongoDB; it calls the Express API.

The interactive demo is not frontend-only mock state: its requests call the same API and persistence layer as the application. An `isDemo` scope separates demo services/incidents from operational queries, while explicit simulated actions update only the demo records. This distinction makes it possible to demonstrate a realistic workflow without credentials or real infrastructure changes.

## Graph traversal and monitoring metrics

Dependency references form a directed graph. BFS uses a queue and visited set to find shortest downstream dependency depth in `O(V + E)`. Dashboard aggregations run close to stored data in MongoDB. UTC instants and `[from,to)` boundaries avoid ambiguous local-time inclusivity. MTTR is defined by the incident's first alert observation, not by record creation time.

## Error and validation boundaries

Browser validation gives quick feedback; API validation remains authoritative. `ApiError` carries an HTTP status/code/details through Express's centralized handler. Avoid returning stack traces or configuration values in the response.
