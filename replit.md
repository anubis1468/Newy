# Surge — AI Chat App (Grok Clone)

## Overview

Surge is a full-stack dark-mode AI chat web app built as a Grok.com clone. It features:
- **AI Chat** with streaming responses (Pollinations.AI — 100% free, no API key)
- **AI Image/Video Generation** (Pollinations.AI)
- **Voice Input** (Web Speech API)
- **User Accounts** with email/password and Google/Facebook/X OAuth (credentials optional)
- **Conversation History** stored in PostgreSQL
- **Scheduled AI Tasks** with cron-like scheduling
- **Stripe SuperSurge subscription billing** (Stripe keys optional)

pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React + Vite + Tailwind CSS v4

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express 5 API server (port 8080)
│   └── surge/              # React + Vite frontend (port via $PORT, base /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks + custom fetch
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Frontend (artifacts/surge)

- **Entry**: `src/main.tsx` → `src/App.tsx`
- **Pages**: auth (login/register), chat (main), voice, imagine, tasks, search
- **Admin Pages**: `/admin` (dashboard), `/admin/users`, `/admin/pages`, `/admin/editor/:id`, `/admin/design`, `/admin/announcements`, `/admin/moderation`, `/admin/analytics`
- **Components**: layout.tsx (sidebar + navigation), settings-modal.tsx
- **Hooks**: use-auth.tsx (auth context), use-chat-stream.ts (SSE), use-voice-recognition.ts, use-admin.tsx (all admin API calls)
- **API calls**: proxied through Vite's `/api` → `http://localhost:8080` proxy
- **Routing**: wouter (hash-free client-side routing)
- **Styling**: Tailwind v4, always-dark theme (no dark mode toggle)

## API Server (artifacts/api-server)

### Authentication
- **Local**: `POST /api/auth/register` / `POST /api/auth/login` — bcryptjs password hashing
- **Session**: express-session + connect-pg-simple (`user_sessions` table)
- **Passport.js**: LocalStrategy + Google/Facebook/Twitter (OAuth, disabled gracefully if no keys)
- **GET /api/auth/me**: returns current user or 401

### AI Chat (Pollinations.AI)
- `POST /api/conversations/:id/messages` — sends user message, calls Pollinations, streams chunks via SSE
- **Streaming**: Uses non-streaming Pollinations API + simulated character-by-character SSE
- **Auth header**: `Authorization: Bearer no-key` (required by Pollinations from servers)
- **Models**: auto→openai, fast→mistral, expert→openai-large, heavy→deepseek-r1
- Conversation history passed as context on each request

### Image/Video Generation
- `GET /api/imagine/image?prompt=...` → `https://image.pollinations.ai/prompt/{encoded}`
- `GET /api/imagine/video?prompt=...` → `https://gen.pollinations.ai/video/{prompt}`

### Tasks
- `GET/POST /api/tasks` — list and create scheduled AI tasks
- `PUT/DELETE /api/tasks/:id` — update and delete tasks
- Task scheduler: runs every 60 seconds via `setInterval` in `src/index.ts`
- `runDueTasks()` exported from routes/tasks.ts

### Billing (Stripe — optional)
- `POST /api/billing/checkout` — create Stripe checkout session
- `POST /api/billing/portal` — create Stripe billing portal session
- `POST /api/billing/webhook` — handle Stripe events (raw body parser applied before JSON)

### File Upload
- `POST /api/upload` — multer multipart upload, pdf-parse for PDFs

## Admin Panel

- **Route**: `/admin` (only accessible to users with an `admin_roles` DB entry)
- **Role-based access**: `super_admin` (all), `editor` (pages/content/design), `viewer` (analytics only)
- **First registered user** gets `super_admin` automatically via register route
- **Admin link**: accessible via the user menu ("Admin Panel" link in main sidebar)
- **Sections**: Dashboard (stats/KPIs), Users (management + role assignment), Pages (page list), Visual Editor (dnd-kit drag-and-drop with component library), Design (color/font/radius system), Announcements (banner management), Moderation (flag review), Analytics (Recharts charts)
- **AI Assist**: inside the visual editor, calls Pollinations.AI to suggest component props

### Admin API Routes (`/api/admin/*`)
- `GET /api/admin/me` — get current admin role
- `GET /api/admin/stats` — dashboard KPIs
- `GET /api/admin/users` — paginated + search user list
- `POST /api/admin/users/:id/role` — assign/remove admin role
- `POST /api/admin/users/:id/ban` — ban/unban user
- `GET/POST /api/admin/pages` — list pages + drafts/publish
- `GET /api/admin/pages/:id` — page with latest version + components
- `POST /api/admin/pages/:id/draft` — save draft
- `POST /api/admin/pages/:id/publish` — publish (with optional scheduled time)
- `POST /api/admin/pages/:id/rollback/:versionId` — restore version
- `GET/POST /api/admin/settings/design` — global color/font/radius settings
- `GET/POST/PATCH/DELETE /api/admin/announcements` — banner management
- `GET /api/admin/moderation/flags` — flagged conversations
- `POST /api/admin/moderation/flags/:id/action` — dismiss/delete/ban
- `GET /api/admin/analytics/*` — user/conversation/task analytics data
- `GET /api/site-settings` — public endpoint returns all site settings as key→value

## Database Schema (lib/db)

Tables: `users`, `conversations`, `messages`, `tasks`, `user_sessions` (created at runtime), plus 7 new admin tables

- `users`: id, email, passwordHash, displayName, avatarUrl, plan, persona, language, birthYear, googleId, facebookId, twitterId, stripeCustomerId, createdAt, updatedAt
- `conversations`: id, userId, title, isPrivate, createdAt, updatedAt
- `messages`: id, conversationId, role, content, model, hasAttachment, createdAt
- `tasks`: id, userId, title, prompt, schedule, model, enabled, lastRun, nextRun, createdAt, updatedAt
- `admin_roles`: id, userId, role (super_admin|editor|viewer), grantedBy, createdAt
- `pages`: id, slug, title, description, ogImageUrl, isIndexed, createdAt
- `page_versions`: id, pageId, contentJson, status (draft|published|scheduled), publishAt, publishedBy, createdAt
- `page_components`: id, pageVersionId, componentType, sortOrder, propsJson
- `site_settings`: key (pk), value, updatedBy, updatedAt
- `announcements`: id, title, body, type, isActive, startAt, endAt, createdBy, createdAt
- `moderation_flags`: id, conversationId, reason, flaggedByUserId, status (pending|dismissed|actioned), createdAt

## Env Vars (all optional except DATABASE_URL)

- `DATABASE_URL` — PostgreSQL connection string (auto-provided by Replit)
- `SESSION_SECRET` — express-session secret (defaults to dev value)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google OAuth
- `FACEBOOK_APP_ID` / `FACEBOOK_APP_SECRET` — Facebook OAuth
- `TWITTER_CONSUMER_KEY` / `TWITTER_CONSUMER_SECRET` — Twitter/X OAuth
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_SUPERSURGE_PRICE_ID` — Stripe billing

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json`. Run `pnpm run typecheck` from root.

## Running

```bash
pnpm --filter @workspace/api-server run dev   # API server
pnpm --filter @workspace/surge run dev         # Frontend
```

## Known Issues / Limitations

- Pollinations AI may rate-limit heavy usage
- Twitter OAuth is OAuth 1.0a (requires both consumer key and secret)
- Stripe billing is disabled until keys are configured
- Social OAuth disabled until provider keys are configured
