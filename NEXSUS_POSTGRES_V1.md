# PostgreSQL database integration — V1

## Audit result

- Runtime is **Next.js 16 App Router**, not Express. API handlers live in `src/app/api`; this change preserves that runtime rather than introducing an unrelated Express server.
- Prisma 6 and an existing database schema/client singleton are present. The schema previously declared SQLite, and checked-in `.env` used a local SQLite URL, so no PostgreSQL connection could be assumed.
- `next-auth` is a dependency but no configured NextAuth provider/session options or authentication middleware were found. Personal data APIs therefore require a separately trusted HS256 JWT issuer; they fail closed without `NEXUS_SESSION_SECRET`.
- Conversations currently persist in browser localStorage through Zustand. This remains as a legacy client cache; these APIs add server-side persistence and do not silently migrate browser data.
- No database credentials were available or used during this change. No database was connected and no migration was applied.

## Database and models

Prisma is configured for PostgreSQL, with UUID primary keys and snake_case table names. Models map to users, user_preferences, provider_connections, ai_models, projects, conversations, messages, memories, agents, agent_tools, agent_runs, documents, usage_events, system_logs, plus the compatibility `posts` table. Foreign keys and indexes are defined in `prisma/schema.prisma`.

`DATABASE_URL` is server-side only. Prisma URL parameters `connection_limit` and `pool_timeout` configure the connection pool; deploy a PostgreSQL pooler (for example Supabase pooler/PgBouncer) if the runtime/serverless topology requires it. No API keys are stored in plaintext by this schema. Prisma query logs are disabled to avoid logging user content.

## Database setup

1. Copy `.env.example` to `.env` and set a real PostgreSQL URL and auth values locally. Do not commit `.env` or use a production URL for tests.
2. Install dependencies and generate Prisma Client:
   ```bash
   bun install
   bun run db:generate
   ```
3. Create and apply a reviewed development migration:
   ```bash
   bunx prisma migrate dev --name postgres_database_v1
   ```
4. For production deploy only reviewed migrations:
   ```bash
   bunx prisma migrate deploy
   ```
5. Check the real server-side connection:
   ```bash
   curl -i http://localhost:3000/api/health/database
   ```

This change intentionally does not generate/apply a migration because no database URL/credentials were supplied. Migration status and actual server version/latency remain unverified until deployed against a dedicated test database.

## Authentication contract

All user-data APIs require either a `nexus-session` cookie or `Authorization: Bearer <JWT>`. The trusted identity service must issue an HS256 JWT with `sub`, `email`, `exp` (Unix seconds), and optionally `name`, `iss`, `aud`; configure the shared signing secret (`NEXUS_SESSION_SECRET`, minimum 32 chars), and optionally the expected issuer/audience. Use secure, HttpOnly, SameSite cookies in browser deployments. This repository does not issue login tokens and does not implement password registration; integrate a reviewed identity provider before exposing private APIs. User IDs supplied in request bodies/headers are never trusted.

## APIs

- `GET /api/health/database` — unauthenticated operational health only; reports actual PostgreSQL version and measured round-trip latency or a safe unavailable status.
- `GET, POST /api/conversations` — owner-scoped list/create.
- `GET /api/conversations/:id` — owner-scoped conversation and messages.
- `POST /api/conversations/:id` — owner-scoped transactional message append.
- `GET, POST /api/memory` — list/search and explicit-consent memory creation (`consent: true` required).
- `PATCH, DELETE /api/memory/:id` — owner-scoped memory update/deletion.
- `GET, POST /api/projects` — owner-scoped projects.
- `GET /api/agents/history` — agent/task-run history restricted to conversations owned by the caller.

All inputs are validated using Zod, database operations use Prisma parameterized queries, ownership predicates are applied in data access, and errors avoid returning internal SQL/connection details. Memory search currently uses PostgreSQL lexical `contains` queries. pgvector and embedding generation are future work.

## Security and operations

- Do not use SQLite URL for this PostgreSQL schema. Keep credentials only in deployment secrets or ignored `.env` files.
- `system_logs` stores structured audit records; it is not configured to capture request bodies or secrets.
- A dedicated non-production PostgreSQL database is required to exercise CRUD, foreign keys, tenant isolation, restart persistence, and migrations safely.
- Configure automated encrypted database backups, retention, restore drills, TLS, least-privilege DB roles, and managed pooler according to the hosting provider.
- Review row-level security requirements with the hosting provider. App-level owner checks are implemented; database RLS is not enabled here because the application uses Prisma direct connections and no Supabase JWT/RLS role propagation is configured.

## Validation report (truthful status)

| Check | Status |
| --- | --- |
| Project/runtime/auth audit | Completed from repository source |
| PostgreSQL Prisma schema | Implemented, not generated/validated by Prisma CLI in this environment |
| Database connection/read/write/update/delete | Not run: no PostgreSQL credentials/runtime access |
| Migration applied | No |
| Tenant-isolation tests | Not run against a database |
| Restart persistence | Not run; requires PostgreSQL instance and app restart |
| PostgreSQL version / latency | Unknown until `/api/health/database` runs against configured DB |

Do not label the DB integration production-ready until `prisma validate`, migration deployment, API CRUD/isolation tests, and an application-restart persistence test pass against a separate test PostgreSQL database.
