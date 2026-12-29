# Tech Stack

TypeScript throughout, in Bun workspaces (`client`, `server`, `shared`). Bun is the package manager only. Sized for under 200 support emails a day.

## Stack by phase
Phases match `project-scope.md`.

| Phase | Introduced |
|---|---|
| 1. Project setup | TypeScript, React + Vite, Tailwind CSS + shadcn/ui, React Router, Express, PostgreSQL (installed locally), Prisma schema and seed script, Zod, Vitest |
| 2. Authentication | Better Auth (email and password), React Hook Form, TanStack Query, Playwright |
| 3. User management | Role-checking middleware in Express |
| 4. Ticket CRUD | TanStack Table |
| 5. AI features | Claude API (`@anthropic-ai/sdk`), pg-boss and the worker process |
| 6. Email integration | Mailgun: inbound route, sending API, delivery webhooks |
| 7. Dashboard | Prisma aggregate queries; shadcn/ui cards and charts |
| 8. Polish and deployment | Production Docker image, Railway |

## Frontend
- React + Vite
- Tailwind CSS + shadcn/ui
- React Router for client-side routing
- React Hook Form for forms, with Zod for validation
- TanStack Query (data loading) and TanStack Table (filtering, sorting)

## Backend
- Node.js + Express 5; Node runs the TypeScript directly, with no build step
- Zod to validate API input, webhooks and AI output
- pg-boss for background jobs (AI processing, sending email) with retries; uses PostgreSQL, so no Redis

## Database
- PostgreSQL
- Prisma 7 for typed queries and migrations
- Prisma seed script creates the first admin, with the email and password read from environment variables

## Authentication
- Better Auth with email and password; public sign-up is disabled
- Database sessions, stored in PostgreSQL through the Prisma adapter
- Session ID in an `httpOnly`, `secure`, `sameSite` cookie, with Better Auth's origin checks for CSRF protection
- Passwords hashed with scrypt (Better Auth's default)
- Sign-in attempts limited per client address (Better Auth's rate limiter); the address comes from the connection, or from the header named in `TRUSTED_IP_HEADER` behind a proxy
- Roles: Admin and Agent
- Disabling a user deletes their sessions, so access ends immediately

## Email: Mailgun
Chosen over SendGrid because inbound routes, signed webhooks and reply-text extraction suit a helpdesk. Keep it behind a small email interface so the provider can be swapped.

- **Receiving:** Mailgun inbound route calls an Express webhook; verify the signature, save the email, then queue the work
- **Duplicates:** ignore emails whose `Message-ID` is already stored
- **Threading:** match replies using the `In-Reply-To` and `References` headers
- **Sending:** Mailgun API, with those headers set so replies stay in the customer's thread
- **Delivery:** track bounces and failures through Mailgun webhooks

Requirements:
- A domain you own, such as `support@yourcompany.com`, with SPF, DKIM, DMARC and MX records. Use a subdomain if the main domain already receives email.
- Replies are sent from that domain, not from an `@gmail.com` address
- An existing Gmail inbox can stay in use by auto-forwarding it to the Mailgun address

## AI
- Claude API with the official TypeScript SDK (`@anthropic-ai/sdk`)
- Structured output: category, priority, summary, draft reply, confidence
- Model name kept in configuration; start with `claude-opus-5-6`, then test cheaper models on real emails
- Knowledge base sent in the prompt; no vector database for the MVP

## Testing
- Vitest for logic and API tests
- Playwright for browser tests (Chromium), against a separate `helpdesk_test` database

## Deployment: Docker + Railway
Chosen over AWS and Fly.io as the simplest way to run a small Docker app with PostgreSQL. Docker keeps a later move to another provider straightforward.

- One Docker image, run as two services: web (API and built frontend) and worker (background jobs)
- Railway PostgreSQL, with daily backups and a tested restore
- Secrets in Railway environment variables, never in the repository
- PostgreSQL installed locally for development

## Not needed for the MVP
Redis, microservices, Kubernetes, vector database

## Check before building
- Mailgun plan: inbound routes, sending limits and current price
- Railway: current price and backup options
- Claude Opus 5.6 requires 30-day data retention by Anthropic; confirm this is acceptable for customer emails
