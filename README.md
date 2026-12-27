# Aaryacloud Enterprise IT Ecosystem

Responsive recreation of the supplied Aaryacloud prototype, extended with account management and a separately deployable REST API.

## Site entry points

- `/` serves the AaryaCloud public landing page and guided enquiry form.
- `/services` and `/services/<service>` serve crawlable technology service pages.
- `/portal` opens the existing client, talent, and command-center portal, linked from the landing-page navigation as **Aaryacloud Portal**.
- The public site's visual theme is in `public/landing-theme.css`. The homepage offers a guided enquiry form. The optional assistant uses the configured provider only after the visitor explicitly consents. Public enquiries require consent and are available to administrators in `/admin`.
- The website reverse proxy must route `/api/v1/` to the API for the public enquiry form. Deploy the additive Prisma migrations before enabling it.
- Enquiries remain available until closed. Closed enquiries are deleted after 12 months by an hourly API maintenance task; reopening an enquiry clears its closure date. Backups have their own retention and must be managed separately.
- The homepage assistant uses `ASSISTANT_PROVIDER` (`openai` by default, or `ollama`). For Ollama, set `AI_BASE_URL`, `AI_MODEL`, and `AI_PUBLIC_SITE_URL` to the internal website origin; it uses the public service catalogue and published AI-approved content. Hindi and Hinglish service translations must be reviewed when the corresponding published catalogue content changes; a mismatch fails closed. OpenAI is disabled unless `OPENAI_API_KEY` and `OPENAI_MODEL` are configured privately for the API. `OPENAI_DAILY_REQUEST_LIMIT` defaults to 20 requests per UTC day, including failed provider requests. The admin dashboard shows request and reported token counts; costs must be checked with the provider. The knowledge base starts empty; only published content separately approved by an administrator can be retrieved. Optional web search requires separate visitor consent and is limited to one tool call per request.
- Administrators can create and schedule plain-text blog articles and FAQs in `/admin`, review and approve them for AI retrieval, and inspect administrative audit entries. Any edit revokes AI approval. The web server uses `INTERNAL_API_URL` to read published content; its Docker default is `http://api:4000/api/v1`.
- Service-page canonical URLs and the sitemap default to the staging domain. Set `NEXT_PUBLIC_SITE_URL` at build time for any other environment. Staging's robots policy disallows indexing; other configured domains exclude private portal and API paths.

## 1. Requirements analysis

The supplied prototype is one portal with three primary screens:

1. **Client AI Portal** — sign a mutual NDA, describe a requirement, view scope/compliance/escrow milestones, and submit a project.
2. **IT Talent Hub** — register an engineer profile, select skills/experience/work mode, and accept the compliance pledge.
3. **Command Center** — search/filter/sort/paginate tickets, inspect a ticket, auto-match engineers, and issue an invitation.

The NDA is a modal shared by the client flow. The UI also includes responsive navigation, trust/security messaging, status badges, quote progress, empty/error states, and a ticket queue. Login, signup, reset password, account settings, notifications, and uploads are added as supporting screens.

## 2. Feature breakdown

- **Authentication:** client/engineer signup, login/logout, 15-minute JWT access cookie, hashed rotating refresh tokens, forgot/reset password.
- **Authorization:** `CLIENT`, `ENGINEER`, and `ADMIN` roles. Admin account provisioning is an explicit seed step; public signup cannot create admins.
- **Client work:** validated electronic NDA record; ticket CRUD; industry/domain filters; server-side search, sorting and pagination; generated milestone records.
- **Talent:** IT professionals submit profiles from the portal; administrators review and verify profiles in `/admin`. Resubmitting a profile revokes its verification until reviewed again. The authenticated directory exposes only verified profiles to non-admin users.
- **Command Center:** project-to-engineer matching UI, admin-only invitations persisted with a notification.
- **Admin dashboard:** `/admin` shows administrator-only client and talent totals, six months of activity, request status, and recent records from the database. Demo-only browser interactions are not included.
- **Website assistant:** a public, rate-limited chat widget offers general guidance using a locally hosted Ollama model. It has no account-record access; conversations stay in browser memory and are not stored by the application.
- **Account:** profile editing, unread/read notifications and authenticated file uploads/downloads.
- **UX:** responsive cards and forms, inline validation/error feedback, accessible dialogs/labels, keyboard focus states, reduced-motion support, loading states.
- **Demo behavior:** signed-out prototype interactions remain usable in browser memory and are identified as demo-only. Signed-in ticket, NDA, and talent submissions use the API.

Quote estimation and matching remain deterministic prototype simulations. The website assistant uses a separate local AI model. Escrow milestones are records only; no payment processor or actual funds movement is configured.

## 3. UI component mapping

| Prototype / screen | Components |
|---|---|
| Global header, tabs, trust strip | `PortalShell`, `Badge` |
| NDA dialog | `NdaDialog` |
| Client portal, estimate and milestones | `ClientWorkspace`, `BlueprintView` |
| Talent registration and badge preview | `TalentHub` |
| Ticket queue and engineer matching | `CommandCenter` |
| Login/signup | `AuthForm` |
| Password recovery | `ForgotPasswordForm`, `ResetPasswordForm` |
| Account, notifications, upload | `ProfileSettings` |
| Shared controls | `components/ui/primitives.tsx` |

## 4. Database schema

PostgreSQL schema is in [`api/prisma/schema.prisma`](./api/prisma/schema.prisma). Indexes support user role/date queries, refresh-token expiry, engineer skill/verification filters, ticket owner/status/industry/domain lists, milestones, unread notifications, and uploads.

```mermaid
erDiagram
  User ||--o{ RefreshToken : has
  User ||--o{ PasswordResetToken : resets
  User ||--o| EngineerProfile : owns
  User ||--o{ Ticket : submits
  User ||--o{ NdaAgreement : signs
  User ||--o{ Notification : receives
  User ||--o{ Upload : owns
  Ticket ||--o{ Milestone : funds
  Ticket ||--o{ Engagement : matches
  Ticket ||--o| NdaAgreement : protects
  EngineerProfile ||--o{ Engagement : accepts
  User ||--o{ Engagement : invites
```

Budget and milestone amounts are integer cents. Password reset/refresh credentials are stored as SHA-256 hashes, not plaintext. Ticket and profile ownership is enforced in API queries and role middleware. API validation uses Zod and database uniqueness/foreign keys provide a second integrity layer.

## 5. API design

Base path: `/api/v1`. Full OpenAPI definition: [`docs/openapi.yaml`](./docs/openapi.yaml).

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`; `GET /auth/me` |
| Accounts | `PATCH /users/me`; `GET /admin/users` (admin) |
| NDA | `POST /ndas`; `GET /ndas/me` |
| Tickets | `GET/POST /tickets`; `GET/PATCH/DELETE /tickets/:id` |
| Talent | `GET /engineers`; `GET/PUT /engineers/me`; `PATCH /engineers/:id/verification` (admin) |
| Engagements | `POST /tickets/:id/engagements` (admin) |
| Notifications | `GET /notifications`; `PATCH /notifications/:id/read` |
| Files | `POST /uploads`; `GET /uploads/:id` |
| Operations | `GET /health` |
| Assistant | `POST /chat` (public, rate-limited) |
| Enquiries | `POST /leads` (public, rate-limited and consent-required); `GET /admin/leads`, `PATCH /admin/leads/:id` (admin) |

Ticket and directory list endpoints support `q`, filters, `sort`, `order`, `page`, and `pageSize` (maximum 100). Responses use `{ data, meta }` for paginated data and a consistent `{ error: { code, message, details? } }` shape for failures.

## 6. Project structure

```text
src/
  actions/               Next.js server actions (validated quote estimator)
  app/                   App Router pages and global styles
    login/ signup/ profile/ forgot-password/ reset-password/
  components/
    ui/                  Shared buttons, cards, badges
    client-workspace.tsx
    command-center.tsx
    talent-hub.tsx
    portal-shell.tsx
  lib/                   Frontend API client and prototype data
api/
  prisma/                PostgreSQL schema and admin seed
  src/
    auth.ts              JWT, refresh rotation, password recovery
    routes.ts            REST routes, validation, access controls
    server.ts            Express, CORS, Helmet and rate limiting
    http.ts              Consistent error responses
    validation.ts        Auth schemas
    auth.test.ts         Unit tests
docs/
  openapi.yaml
Dockerfile.api
docker-compose.yml
```

## 7. Run locally

Requirements: Node.js 22+, npm, Docker Desktop.

1. Set `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `DATABASE_URL` in the shell or an untracked project `.env` file. Use a unique strong database password and URL-encode credentials in `DATABASE_URL`; its host must be `postgres` for the Compose API. Start PostgreSQL: `docker compose up -d postgres`.
2. Copy `api/.env.example` to `api/.env`. Set its `DATABASE_URL` to the same database credentials with host `localhost`, and set a unique `ACCESS_TOKEN_SECRET` (at least 32 random characters). Set `SMTP_URL` for password reset mail.
3. Install and initialize the API:

   ```powershell
   npm install --prefix api
   npm run db:generate --prefix api
   npm run db:dev --prefix api
   npm run db:seed --prefix api
   npm run dev --prefix api
   ```

4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL=/api/v1`. The development server proxies these requests to `http://127.0.0.1:4000/api/v1`; set `INTERNAL_API_URL` if the local API uses another address.
5. In another terminal, run `npm install` and `npm run dev`.

Open `http://localhost:3000`. To run the API and PostgreSQL together in Docker, also set `ACCESS_TOKEN_SECRET` and `CORS_ORIGINS` in the environment and run `docker compose up --build`. PostgreSQL and API host ports bind to localhost only.

The assistant requires the local Ollama service and model. After starting Compose, download the Apache-2.0-licensed model once with `docker compose exec ollama ollama pull qwen2.5:1.5b-instruct`. Model files persist in the `ollama_data` volume. The service is not exposed as a host port and is limited to one CPU and 2 GB of memory. Chat is limited to 12 requests per IP per 15 minutes, 10 requests globally per minute, and one active inference per API process. On a CPU, replies may take time; if the model is missing or unavailable, the widget displays an error rather than simulating a reply.

## 8. Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_API_URL` | Yes for API-backed UI | Public API base URL |
| `WHATSAPP_BUSINESS_NUMBER` | No | WhatsApp Business number in international format (8–15 digits, optionally prefixed with `+`; for example `+14155550123`). Set at web runtime; unset or invalid values hide WhatsApp links. The number is public to visitors. |
| `DATABASE_URL` | Yes | PostgreSQL connection |
| `ACCESS_TOKEN_SECRET` | Yes | JWT signing secret; use a random 256-bit+ secret |
| `CORS_ORIGINS` | Yes | Comma-separated exact frontend origins |
| `NODE_ENV`, `HOST`, `PORT` | No | Runtime mode, API bind address (default `0.0.0.0`), and API port |
| `SMTP_URL`, `MAIL_FROM` | Production recovery | Reset-password mail transport and sender |
| `WEB_APP_URL` | No | Password reset link origin |
| `UPLOAD_DIR`, `MAX_UPLOAD_BYTES` | No | Local upload storage and size limit |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin seed | Initial administrator credentials |
| `AI_BASE_URL`, `AI_MODEL` | Assistant | Local Ollama endpoint and model; Compose configures both |
| `ASSISTANT_PROVIDER`, `AI_PUBLIC_SITE_URL` | Homepage assistant | Select `ollama` or `openai`; internal website origin for the Ollama service catalogue |

Do not commit `.env` files. Use Vercel/Railway/AWS secret stores in deployed environments.

## 9. Deployment

- **Frontend:** deploy the repository root to Vercel and set `NEXT_PUBLIC_API_URL` to the public API origin.
- **API:** deploy `Dockerfile.api` to Railway/AWS. Set the production variables above, attach managed PostgreSQL, allow the Vercel/custom frontend origin in `CORS_ORIGINS`, and run the migration step before serving traffic.
- **Cookies:** production cookies are `HttpOnly`, `Secure`, and `SameSite=None`; unsafe requests are restricted by exact Origin allowlist. Prefer custom frontend/API subdomains under one registrable domain and HTTPS.
- **Files:** Docker Compose uses a persistent local volume for development/single-instance use. Before horizontally scaling, replace local disk storage with private S3-compatible object storage and add malware scanning.
- **Migrations:** commit generated Prisma migration SQL; deploy with `npm run db:migrate --prefix api`. Provision admins separately with `npm run db:seed --prefix api`.
- **Administrator access:** create an admin using `ADMIN_EMAIL` and `ADMIN_PASSWORD` through the separate seed step, then sign in and open `/admin`. The seed updates the password and role if the email already exists; choose the account deliberately.
- Configure TLS, backups, database connection pooling, health monitoring, alerting, log retention, and rate-limit policy in the hosting environment.

## 10. Testing and security

Run:

```powershell
npx tsc --noEmit
npm run lint
npm run build
npm run build --prefix api
npm run test --prefix api
npm audit
npm audit --prefix api
```

Before production, add PostgreSQL-backed integration tests for RBAC/ownership, refresh-token replay, password reset expiry, ticket CRUD, uploads and pagination; add browser E2E tests for all three portal flows and account lifecycle. Keep security review in CI, use dependency updates, secret scanning, TLS, backups, least-privilege DB credentials, audit logs, and tested incident recovery.

**Deployment boundary:** an SMTP provider is required for password recovery in production. Escrow/payment processing, malware scanning, and durable object storage are not implemented—the prototype does not specify their providers or credentials. The current Docker local filesystem upload adapter is suitable for local/single-instance use, not a multi-replica production deployment.
