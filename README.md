# Helpdesk

React + Vite client, Express server, TypeScript throughout. Bun manages packages and workspaces; Node.js (24.12 or later) runs the server's TypeScript directly.

```
client/   React + Vite app
server/   Express API
shared/   Types used by both
e2e/      Playwright browser tests
```

## Commands

```sh
bun install        # install everything
bun run dev        # client on http://localhost:5173, API on http://localhost:3000
bun run typecheck
bun run lint
bun run build      # type check, then build the client
bun run start      # run the API only, on http://localhost:3000
bun run test:e2e   # browser tests
```

Before the first run, copy `server/.env.example` to `server/.env` and set `DATABASE_URL` to your PostgreSQL `helpdesk` database, `BETTER_AUTH_SECRET`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. The server does not start without a database connection. `bun install` generates the Prisma client; `bun run db:generate` in `server` does it again. Then, in `server`, run `bun run db:deploy` to create the tables and `bun run db:seed` to create the admin. Sign in at http://localhost:5173 with that email and password; there is no public sign-up.

In development, Vite forwards `/api` requests to the server. To change the server's port, set `PORT` in `server/.env` and update the proxy in `client/vite.config.ts` to match.

## Browser tests

Playwright tests go in `e2e/tests`. They run against a separate database, `helpdesk_test`, and start their own client (port 5174) and API (port 3001). Before the first run, copy `server/.env.test.example` to `server/.env.test` and fill it in, then run `bun run --filter e2e browsers` to download Chromium. The database is created and migrated automatically.
