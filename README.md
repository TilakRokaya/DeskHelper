# Helpdesk

React + Vite client, Express server, TypeScript throughout. Bun manages packages and workspaces; Node.js (24.12 or later) runs the server's TypeScript directly.

```
client/   React + Vite app
server/   Express API
shared/   Types used by both
```

## Commands

```sh
bun install        # install everything
bun run dev        # client on http://localhost:5173, API on http://localhost:3000
bun run typecheck
bun run lint
bun run build      # type check, then build the client
bun run start      # run the API only, on http://localhost:3000
```

In development, Vite forwards `/api` requests to the server. To change the server's port, copy `server/.env.example` to `server/.env`, and update the proxy in `client/vite.config.ts` to match.
