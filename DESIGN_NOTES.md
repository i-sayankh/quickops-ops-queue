# QuickOps Ops Queue

## Run locally

Requires Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev
```

The app seeds the supplied agents and requests into `data/quickops.sqlite` on first use. SQLite data is local and ignored by Git.

## API routes

- `GET /api/agents` — list agents, skills, and capacity.
- `GET /api/requests` — list requests, assignments, and unassigned reasons.
- `POST /api/requests` — create a validated request. The server generates its ID and UTC timestamp.
- `POST /api/assignments/run` — run deterministic assignment and return the assigned count plus unassigned IDs.

## Design notes

Agents and requests are stored in SQLite. A request stores its current assigned agent and, when unassigned, its latest reason. The assignment operation runs in a transaction and considers only requests without an assigned agent. It sorts those requests by priority, creation time, and ID; filters agents by skill and remaining capacity; then chooses the agent with the most capacity left after assignment, using the lowest agent ID for ties. Existing assignments are never changed.

Requests with a previous unassigned reason are reconsidered on each run. New work can therefore be assigned in a later run if the available agent data or capacity changes. The current UI does not edit agent capacity.

With the supplied seed alone, the first run assigns 6 requests. R105 remains unassigned for `no_matching_skill`; R106 and R108 remain unassigned for `no_capacity`.

With more time, I would add an assignment-run history so coordinators can review how queue state changed over time.

## Checks

```sh
pnpm test
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

The current tests cover skill mismatch, insufficient capacity, capacity selection, ID tie-breaking, seed ordering, validation, and idempotent reruns.

## Screenshots

- [Desktop queue](artifacts/queue-desktop.png)
- [Mobile queue](artifacts/queue-mobile.png)
- [Queue after assignment](artifacts/queue-assigned.png)
