## Problems
We receive hundreds of support emails. Our agents manually read, classify and respond to them, which can be slow.

## Solution
Build a ticket management system that uses AI to read and classify each email, respond to it, and route support tickets - delivering a fast and friendly response to each email while leaving agents to resolve the complex emails.

Customers communicate only by email, through a support address on our own domain, handled by Mailgun. An existing Gmail inbox can auto-forward to it. Only agents and admins use the app.

## Features (first version)

### Email (Mailgun)
- Receive emails and create tickets, without missing or duplicating any
- Add follow-up emails to the existing ticket using the email reply headers (`In-Reply-To`, `References`); reopen it if resolved or closed
- Send agent and AI replies from the app, in the customer's existing email thread
- Support attachments and HTML emails
- Ignore spam, newsletters, bounces and auto-replies; limit auto-replies per thread to prevent loops
- Retry failures, and alert the admin if receiving or sending email fails

### AI
- Classify each ticket by category and priority
- Summarise tickets
- Suggest replies based only on the knowledge base
- Auto-send the reply when confidence is high and the category allows it
- Escalate to an agent, with a draft reply where possible, when:
  - confidence is low
  - the knowledge base has no answer
  - the topic is sensitive (refund, legal, complaint)
  - the customer asks for a human
- Treat email content as untrusted: it cannot change AI rules or trigger actions
- Admin switch to turn auto-send off, globally or per category

### Tickets
- Create, view, update and delete tickets in the app; most tickets are created from email
- Statuses: Open, Waiting on customer, Resolved, Closed
- Shared queue: escalated tickets go to one queue, where agents claim them or an admin assigns them
- Ticket list with filtering, sorting and search
- Ticket detail view: full conversation, summary, suggested reply, and whether AI or an agent sent each message

### Administration
- Login with Admin and Agent roles
- User management (admin only)
- Knowledge base management: FAQs and policies (admin only)
- Dashboard to view and manage all tickets, with metrics (volume, open tickets, first response time, AI-resolved percentage), category breakdown and quick filters

## Build phases
The first version is built in this order. Tests are written within each phase.

| Phase | Scope | Done when |
|---|---|---|
| 1. Project setup | Scaffolding, database, Prisma schema, admin seed | The app runs locally and the seeded admin exists in the database |
| 2. Authentication | Login and logout, sessions, route protection | Only signed-in users can reach the app and its API |
| 3. User management | Admin CRUD for agents, role-based access | Agents are refused admin pages and endpoints; disabling a user ends their session |
| 4. Ticket CRUD | Core ticket operations, shared queue, list and detail pages with filtering, sorting and search | An agent can create, find, claim, update and resolve a ticket |
| 5. AI features | Knowledge base management, then Claude API classification, summaries, suggested replies and escalation rules | A ticket gets a category, priority, summary and knowledge-based draft; an AI failure never blocks it |
| 6. Email integration | Inbound webhook that creates tickets, outbound replies, threading, attachments, spam and loop protection, auto-send | A full email exchange stays in one thread and one ticket, with no duplicates |
| 7. Dashboard | Stats overview, category breakdown, quick filters into the ticket list | Metrics match a hand count on test data |
| 8. Polish and deployment | Validation and error-handling review, failure alerts, Docker, production deployment | The app is live and receiving real email |

- Phases 4 and 5 use seeded or manually created tickets, because real email arrives in Phase 6.
- Auto-send is in Phase 6 because it needs outbound email. It starts switched off.
- Each phase validates its own input and handles its own errors; Phase 8 checks for gaps.

## Later
- Internal notes
- Audit log
- SLA alerts
- Satisfaction rating
- Workload-based routing

## Out of scope
- Customer login or portal
- Live chat, phone and social media

## Constraints: Mailgun
- Expected volume is under 200 emails a day. Confirm Mailgun's current plan limits and price before building.
- A domain we own is required, with SPF, DKIM, DMARC and MX records. Use a subdomain if the main domain already receives email.
- Replies come from that domain, not from an `@gmail.com` address.
- If Gmail forwarding is used, test that the original sender and reply headers are preserved.

## Open decisions
- Which domain or subdomain to use for support email
- Final category list (proposed: General question, Technical issue, Billing/refund, Other)
- First response target (proposed: 5 minutes for AI, 1 business day for agents)
- How long customer data is kept, and whether Anthropic's 30-day retention for Claude Opus 5.6 is acceptable
