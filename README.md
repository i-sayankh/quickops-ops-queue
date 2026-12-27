# QuickOps Ops Queue

A small queue for triaging requests and assigning work by skill and capacity.

## Run locally

Requires Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The app creates and seeds its local SQLite database on first use.

Run the tests with:

```sh
pnpm test
```

## Screenshots

![QuickOps request queue](artifacts/queue-desktop.png)

[Mobile queue screenshot](artifacts/queue-mobile.png) · [After assignment](artifacts/queue-assigned.png)

---

**Disclaimer:** No generative AI tools were used in the development of this project.
