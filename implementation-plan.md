# Implementation Plan

Based on `project-scope.md` and `tech-stack.md`, using the same 8 phases. Tasks are meant to be small enough to build and review one at a time. Each phase ends with something you can check, and tests are written with each task, not saved for the end.

**Order of work:** login and users, then tickets worked by hand, then AI drafts, then real email, then the dashboard and launch. Phases 4 and 5 use seeded or manually created tickets. AI never emails a customer until auto-send is switched on during launch (8.17).

| Phase | Result | Depends on |
|---|---|---|
| Before you start | Nothing external blocks the build | - |
| 1. Project setup | App, database and first admin running locally | - |
| 2. Authentication | Users can sign in; everything else is protected | 1 |
| 3. User management | Admins manage agents; roles are enforced | 2 |
| 4. Ticket CRUD | Agents can create, find, claim and resolve tickets | 3 |
| 5. AI features | AI classifies, summarises and drafts from the knowledge base | 4, P5, P8 |
| 6. Email integration | Real emails become tickets, replies go out, auto-send is built but off | 4, 5, P1-P4 |
| 7. Dashboard | Stats, category breakdown and quick filters | 4, 6 |
| 8. Polish and deployment | Live with real customers | All, P7 |

---

## Before you start: decisions and accounts

These run alongside the early phases. DNS and account approval can involve waiting, so start them first.

- [ ] P1 Choose the support domain or subdomain
- [ ] P2 Check Mailgun's plan: inbound routes, sending limits, message retention, price; create the account
- [ ] P3 Add SPF, DKIM, DMARC and MX records; verify the domain in Mailgun
- [ ] P4 Test Gmail forwarding, if used: confirm the original sender, `Message-ID`, `In-Reply-To` and `References` survive
- [ ] P5 Create the Anthropic API account and confirm that 30-day data retention is acceptable
- [ ] P6 Agree the category list, first response targets and customer data retention period (categories needed by Phase 4)
- [ ] P7 Check Railway's price and backups; create the project
- [ ] P8 Collect about 100 real past emails with the correct category, priority and reply, for testing AI in Phase 5. Remove personal data and store them outside the repository
- [ ] P9 Settle the open questions at the end of this document

**Done when:** a test email to the support address shows up in Mailgun's logs.

## Phase 1: Project setup

- [ ] 1.1 Create the Git repository, `.gitignore` and `.env.example`
- [ ] 1.2 Set up the TypeScript workspace: `client`, `server`, `shared` (Zod schemas and types)
- [ ] 1.3 Set up postgres database
- [ ] 1.4 Add linting, formatting and Vitest


- [x] 1.5 React + Vite app with Tailwind, shadcn/ui and routing






## Phase 2: Authentication

- [x] 2.1 Session table and database sessions (Better Auth)
- [ ] 2.2 Login, logout and "current user" endpoints (provided by Better Auth under `/api/auth`); disabled users cannot log in
- [ ] 2.3 Secure cookies, CSRF protection and login rate limiting
- [x] 2.4 `requireAuth` middleware on every API route except login, `/health` and, later, webhooks
- [ ] 2.5 Login page, protected routes and app layout, with TanStack Query (all done except TanStack Query, to be added with the first page that loads data)
- [ ] 2.6 Set up Playwright; test login, logout and redirect when signed out

**Done when:** the seeded admin can sign in and out, and signed-out requests are refused by both the app and the API.

## Phase 3: User management

- [ ] 3.1 `requireRole` middleware for Admin and Agent
- [ ] 3.2 User management API: list, create, edit, disable, reset password; disabling deletes sessions, and the last admin cannot be disabled
- [ ] 3.3 User management page (admin only)
- [ ] 3.4 Hide admin navigation and pages from agents
- [ ] 3.5 Playwright tests: role restriction, disabled user loses access

**Done when:** an agent gets a 403 from admin endpoints, and disabling a user ends their session immediately.

## Phase 4: Ticket CRUD

- [ ] 4.1 Seed script with realistic sample customers, tickets and conversations
- [ ] 4.2 Create, view, update and delete ticket API, including category and priority edited by hand
- [ ] 4.3 Ticket list API: filters (status, category, priority, assignee), sorting, paging
- [ ] 4.4 Search across subject, customer and message text (PostgreSQL full-text search)
- [ ] 4.5 Ticket list page with TanStack Table; keep filters in the URL
- [ ] 4.6 Ticket detail page: full conversation, with a label showing whether the customer, an agent or AI wrote each message
- [ ] 4.7 New ticket form, for tickets not started by email
- [ ] 4.8 Status changes, with allowed transitions enforced on the server
- [ ] 4.9 Shared queue: claim and release, safe when two agents claim at once
- [ ] 4.10 Admin assigns or reassigns tickets
- [ ] 4.11 Playwright test: create, find, open, claim, change status

**Done when:** an agent can create, find, claim, update and resolve a ticket.

## Phase 5: AI features

**Knowledge base**
- [ ] 5.1 `KnowledgeArticle` table: title, body, type (FAQ or policy), published, updated by
- [ ] 5.2 Admin API and pages: list, create, edit, publish, delete
- [ ] 5.3 Show total knowledge base size and warn when it grows expensive to send with every email
- [ ] 5.4 Write the first articles, covering the most common questions from P8

**Classification, summaries and drafts**
- [ ] 5.5 pg-boss with a separate worker entry point; prove it with a test job
- [ ] 5.6 Claude client wrapper: model name and effort from configuration, timeouts, retries, token and cost logging
- [ ] 5.7 `AiResult` table: category, priority, summary, draft, confidence, articles used, escalation reasons, model, prompt version, tokens
- [ ] 5.8 Output schema in Zod. Use enums for category and priority, and make fields that may have no value required but nullable (for example, the draft)
- [ ] 5.9 Prompt: rules and knowledge base first (cached), then the customer message clearly marked as untrusted data. Give the model no tools
- [ ] 5.10 Worker job for each new customer message. Discard the result if a newer message or agent reply arrives first
- [ ] 5.11 Handle every non-normal ending: refusal, token limit, `schema_enforcement_failed`, rate limit, outage. All leave the ticket in the agent queue
- [ ] 5.12 Check results in code: category is valid, and cited articles exist and are published
- [ ] 5.13 Escalation rules: low confidence, no knowledge base answer, sensitive topic, customer asks for a human
- [ ] 5.14 Ticket page: summary, suggested reply (use, edit, discard), escalation reason

**Quality**
- [ ] 5.15 Evaluation script that runs the P8 emails and reports category accuracy, draft quality, missed escalations and cost
- [ ] 5.16 Prompt injection tests: messages that try to change rules, reveal the prompt or promise refunds
- [ ] 5.17 Compare cheaper models with the evaluation script, then choose

**Done when:** agents see useful drafts on sample tickets, no AI failure loses or blocks a ticket, and the evaluation results are written down.

## Phase 6: Email integration

The webhooks need a public address. Until Phase 8, use a secure tunnel to the local app.

**Receiving**
- [ ] 6.1 Tables: `Attachment`, `InboundEmail` (raw payload and processing status); unique `Message-ID` on `Message`
- [ ] 6.2 Email provider interface, with a Mailgun implementation and a fake one for tests
- [ ] 6.3 Inbound webhook: verify the signature, reject old timestamps, limit upload size
- [ ] 6.4 Save the raw email and queue its job in one database transaction, and only then return success. Any failure returns an error so Mailgun retries
- [ ] 6.5 Worker job: parse the email, create the customer, ticket and first message, then queue the AI job
- [ ] 6.6 Ignore duplicates by `Message-ID`, with a fallback key when that header is missing
- [ ] 6.7 Match follow-ups by `In-Reply-To` and `References`; add to the ticket and reopen it if resolved or closed. If the sender is not already on that ticket, flag it
- [ ] 6.8 Filter spam, newsletters, bounces and auto-replies (`Auto-Submitted`, `Precedence`, `List-Unsubscribe`, Mailgun's spam result). Keep them as "ignored" with a reason so mistakes can be recovered
- [ ] 6.9 Sanitise HTML on the server, block remote images by default, and render HTML emails in a sandboxed frame
- [ ] 6.10 Store attachments with type and size limits, behind a small storage interface; download through an authenticated endpoint
- [ ] 6.11 Retries with backoff, and a failed state
- [ ] 6.12 Ignored and failed email views for admins, with "make ticket" and "retry"
- [ ] 6.13 Scheduled check that compares Mailgun's received emails with ours and recovers any missing
- [ ] 6.14 Tests with sample emails: new, reply, duplicate, two copies at once, HTML only, malicious HTML, attachments, auto-reply, bad signature

**Sending**
- [ ] 6.15 Development guard, built before any sending: outside production, send only to an allowlist
- [ ] 6.16 Outgoing message states: queued, sent, delivered, failed
- [ ] 6.17 Send job through Mailgun with `In-Reply-To` and `References`; store the outgoing `Message-ID` before sending so replies can be matched
- [ ] 6.18 Prevent double sends: one job per message, and check Mailgun before retrying when the first result is unknown
- [ ] 6.19 Reply box on the ticket page, with attachments and the AI draft; sending sets the status to "Waiting on customer"
- [ ] 6.20 Record whether agents send drafts unchanged, edited or not at all
- [ ] 6.21 Delivery webhook: record deliveries, bounces and failures
- [ ] 6.22 Show delivery status on each message, with retry for failures
- [ ] 6.23 Test threading in Gmail, Outlook and Apple Mail

**Auto-send**
- [ ] 6.24 Settings and admin page: global switch, switch per category, confidence threshold. Everything starts **off**
- [ ] 6.25 One decision function, in code rather than the prompt: send only if the switches are on, confidence passes, articles are cited and no escalation rule applies. Store the reason for each decision
- [ ] 6.26 Limit auto-replies per thread and per sender per day
- [ ] 6.27 Recheck switches, ticket status and new messages immediately before sending
- [ ] 6.28 Add a line to AI replies telling customers how to reach a person
- [ ] 6.29 Shadow mode: record what would have been sent, for comparison with what agents actually sent
- [ ] 6.30 Tests for each blocking rule, and an email loop test against an auto-responder

**Done when:** a full back-and-forth stays in one email thread and one ticket; stopping the worker or database mid-test loses and duplicates nothing; malicious HTML runs no scripts; switching auto-send off stops unsent queued AI replies too; and the loop test stops at the limit.

## Phase 7: Dashboard

- [ ] 7.1 Write down exact metric definitions, especially "AI-resolved" (proposed: resolved with AI replies only, and not reopened within 7 days)
- [ ] 7.2 Metrics API: volume, open tickets, first response time, AI-resolved percentage, by date range
- [ ] 7.3 Category breakdown API
- [ ] 7.4 Dashboard page: stats overview and category breakdown
- [ ] 7.5 Quick filters: each stat and category links into the filtered ticket list
- [ ] 7.6 Tests that check metrics against known data, including empty date ranges

**Done when:** metrics match a hand count on test data, and each quick filter opens a list with the matching count.

## Phase 8: Polish and deployment

**Validation and error handling**
- [ ] 8.1 Check every endpoint for input validation and consistent error responses
- [ ] 8.2 Check every page for loading, empty and error states
- [ ] 8.3 Security review: permissions, webhooks, HTML rendering, attachments, secrets, dependencies
- [ ] 8.4 Job that deletes customer data after the agreed period, including attachments, plus deletion on request
- [ ] 8.5 Admin alerts for failed inbound jobs, failed sends, AI outage and a stuck queue; group repeats
- [ ] 8.6 Send alerts through a channel that does not depend on Mailgun, plus an in-app banner

**Docker and deployment**
- [ ] 8.7 One production Docker image that runs as either web or worker
- [ ] 8.8 Deploy web, worker and PostgreSQL to Railway; run migrations on deploy; point the Mailgun webhooks at it. Set `TRUSTED_IP_HEADER=x-real-ip` and check that a faked `X-Real-IP` does not get around the login rate limit
- [ ] 8.9 Daily backups on, and one restore actually tested
- [ ] 8.10 External uptime check on `/health`, and a worker heartbeat

**Launch**
- [ ] 8.11 Playwright test of the full journey: email in, AI draft, agent reply, customer follow-up, resolve
- [ ] 8.12 Load test with a burst well above 200 emails
- [ ] 8.13 Short agent and admin guides, and a runbook for common failures
- [ ] 8.14 Go live with AI drafts only; run shadow mode on real traffic
- [ ] 8.15 Set the confidence threshold from evaluation and shadow results. The model's confidence score is its own estimate, not a measured probability
- [ ] 8.16 Review shadow results and approve the first low-risk category
- [ ] 8.17 Turn on auto-send for that category, review every AI reply at first, then expand one category at a time

**Done when:** the support address is live, breaking Mailgun's credentials triggers an alert, and at least one category is auto-sending with results you are happy with.

---

## Open questions

These are not settled in the scope or tech stack documents.

| Question | Recommendation | Needed by |
|---|---|---|
| Who can delete tickets? | Admins only, with a confirmation step | 4.2 |
| What moves a ticket from Resolved to Closed? | Close automatically after 7 days without a reply | 4.8 |
| Do password resets need email? | No; an admin resets them in the first version | 3.2 |
| Should replies to very old closed tickets reopen them? | Yes, as the scope says; revisit if it causes trouble | 6.7 |
| Where are attachments stored? Web and worker both need them, so local disk will not work | S3-compatible storage; confirm the provider | 6.10 |
| Status after an AI reply? | "Waiting on customer", then Resolved after a set number of quiet days | 6.27 |
| How are alerts delivered if email is down? | Slack or similar webhook | 8.6 |

## Biggest risks

| Risk | Covered by |
|---|---|
| Lost or duplicated email | 6.4, 6.6, 6.13, 6.18 |
| AI sends a wrong or harmful reply | 5.13, 5.15, 5.16, 6.24-6.30, 8.14-8.17 |
| Email loops with auto-responders | 6.8, 6.26, 6.30 |
| Gmail forwarding breaks threading | P4 |
| Malicious HTML or attachments | 6.9, 6.10, 6.14 |
| Deployment problems found late, since hosting comes last | 1.9, P7; deploy a test copy earlier if you can |

Items under "Later" and "Out of scope" in `project-scope.md` are deliberately left out.
