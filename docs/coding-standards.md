# Coding standards

## JavaScript and modules

- Use JavaScript ES modules (`import`/`export`) consistently. Node workspace packages declare `"type": "module"`.
- Use `const` by default, descriptive names, early validation, and small functions with a single domain purpose.
- Keep controllers focused on HTTP input/output. Place business rules in domain services and document constraints in Mongoose schemas.
- Avoid generic repositories or abstractions that only wrap one call. Extract pure functions when they clarify/test a real rule (for example graph traversal or incident transitions).
- Keep UI API calls in `apps/web/src/api`; keep pages/components focused on user workflows.

## API and validation

- Validate at the Express boundary with `express-validator`; do not accept MongoDB operators, immutable IDs, or server-managed timestamps from clients.
- Use explicit HTTP status codes and the shared `{error:{code,message,details}}` shape. Return generic unexpected-error messages; never serialize stacks or secrets.
- Bound user search terms and page sizes. Escape regex input. Keep ObjectIds and enum values validated.
- All dates sent to clients are ISO timestamps. Dashboard range semantics are UTC `[from,to)`.

## Data integrity

- Store secrets only in local ignored `.env` or protected CI secrets. Keep `.env.example` placeholders only.
- Preserve service/fingerprint immutability and lifecycle transitions. Duplicate alert updates must use a single atomic MongoDB update and the partial unique index.
- Do not cascade delete operational records silently. Seed only named demo records and never clear whole databases.
- Tests that connect to MongoDB must confirm the exact database name `opslens_test`.

## UI

- Provide loading, empty, validation, API-error, and successful-action feedback for data workflows.
- Use semantic headings/forms/buttons, keyboard-operable controls, labeled dialogs with focus management, reduced-motion support, and responsive layouts.
- Keep browser-side checks helpful but treat API validation as authoritative.
- Clearly label simulated demo state and actions. Never present local decisions as authenticated approval or simulated health as live monitoring.

## Quality and comments

- `npm run lint`, `npm test`, and `npm run build` are required checks.
- Add focused tests for new behavior and regression cases; don't test only implementation constants.
- Comment only non-obvious decisions; explain architecture and tradeoffs in `docs/` instead.
- Do not claim production readiness, test results, or CodeZero activities before verification.
