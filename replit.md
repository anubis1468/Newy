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
- **Pages**: auth (login/register), chat (main), voice, imagine, tasks
- **Components**: layout.tsx (sidebar + navigation), settings-modal.tsx
- **Hooks**: use-auth.tsx (auth context), use-chat-stream.ts (SSE), use-voice-recognition.ts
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

## Database Schema (lib/db)

Tables: `users`, `conversations`, `messages`, `tasks`, `user_sessions` (created at runtime)

- `users`: id, email, passwordHash, displayName, avatarUrl, plan, persona, language, birthYear, googleId, facebookId, twitterId, stripeCustomerId, createdAt, updatedAt
- `conversations`: id, userId, title, isPrivate, createdAt, updatedAt
- `messages`: id, conversationId, role, content, model, hasAttachment, createdAt
- `tasks`: id, userId, title, prompt, schedule, model, enabled, lastRun, nextRun, createdAt, updatedAt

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
