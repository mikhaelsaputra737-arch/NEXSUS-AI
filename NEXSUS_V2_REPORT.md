# NEXSUS AI — V2 upgrade technical report

## Implemented in this phase

- **Live web search** — `/api/search` retains the existing ZAI live-search adapter and now reports the provider result explicitly.
- **Academic search** — `/api/search` supports `kind: "scholar"`, backed by Crossref and OpenAlex. DOI lookup validates metadata with Crossref and returns a real resolved record or an explicit failure.
- **Citation discipline** — the API only returns records actually returned by provider APIs. It does not invent journal references or DOI values.
- **Vision** — `/api/vision` now requires an explicitly configured OpenAI-compatible vision endpoint and rejects external HTTP/image URLs and oversized or disallowed base64 images.
- **Image generation** — `/api/image` now requires explicit image-provider configuration and supports text-to-image plus image-to-image/edit request payload fields. Provider status is derived from real environment configuration, not inferred success.
- **Memory foundation** — `/api/nexus/memory` provides session/IP-scoped in-process memory, retrieval, listing, deletion, and project filtering. This is a restart-losing fallback suitable for development only, not the persistent database requirement.
- **Agents** — `/api/nexus/agents` provides deterministic plans for Research, Coding, Data, Mathematics, Writing, and Vision domains. It declares scope and tools but does not falsely claim autonomous provider execution.
- **Validation declaration** — `/api/nexus/validation` reports configured components and states that it has not run external provider calls.

## Required environment variables

```dotenv
# Vision — OpenAI-compatible chat/completions endpoint
NEXUS_VISION_API_URL=https://your-provider.example/v1/chat/completions
NEXUS_VISION_API_KEY=server-only-secret
NEXUS_VISION_MODEL=your-vision-model

# Image — OpenAI-compatible image generations endpoint
NEXUS_IMAGE_API_URL=https://your-provider.example/v1/images/generations
NEXUS_IMAGE_API_KEY=server-only-secret
NEXUS_IMAGE_MODEL=your-image-model

# Existing chat provider
NEXUS_API_KEY=server-only-secret
NEXUS_API_BASE_URL=https://your-provider.example/v1/chat/completions
NEXUS_MODEL=your-chat-model
NEXUS_FALLBACK_MODEL=your-fallback-model

# Durable memory migration
DATABASE_URL=file:./dev.db
```

## Persistence status

A Prisma schema already exists with `User`, `Memory`, `Conversation`, `TaskRun`, `Agent`, `AuditLog`, and `UsageEvent` models. It is not yet wired to authenticated APIs. The new memory fallback does not claim persistent storage. Use an authenticated session/identity mapping and encrypted provider-key secret management before enabling durable memory.

## Security status

- API keys remain server-only.
- Vision and image payloads validate type, size, and protocol.
- `/api/image` and `/api/vision` do not expose provider keys.
- Live academic providers use public APIs and do not require inventing credentials.
- Generated image code stores no provider key and no remote secret.
- The memory API has a session/IP partition but is not authenticated multi-tenant isolation and is not persistent.

## Known limitations

- OpenAI-compatible provider payload formats vary. Providers may require a different image edit or vision schema.
- ZAI web search remains dependent on SDK credentials/configuration.
- Crossref/OpenAlex public APIs are checked by live calls but are not guaranteed by build-time tests.
- No vector embeddings are implemented yet. The in-process memory endpoint uses lexical token overlap, not semantic embeddings.
- Agent orchestration plans specialist work but does not yet execute and merge actual agent provider calls.
- Validation endpoint only states configuration status; it intentionally reports `ranActualProviders: false`.

## Test checklist

1. `GET /api/nexus/status` — chat/provider/module declaration.
2. `GET /api/nexus/validation` — configuration declaration.
3. `POST /api/search` with `kind: "scholar"` and a known article title — verify returned DOI and year came from Crossref/OpenAlex.
4. `POST /api/search` with `{ "doi": "10.1038/nature12373" }` — verify Crossref DOI resolution.
5. Configure a vision provider, then send a JPEG/PNG data URL — verify the response is from the provider and not a simulated text result.
6. Configure an image provider, then create a text-to-image response and verify `b64_json` or remote `url` exists.
7. Create/list/search/delete memory records; restart the process to document the fallback's known non-persistence.
8. Call `/api/nexus/agents` and confirm routing, scopes, and tool allowlists; do not mark it as executed agent output.

## Next implementation step

Wire durable memory to Prisma after authentication is present: map authenticated users to `User`, `Conversation`, and `Memory`, enforce row-level isolation, encrypt memory as required, add embedding provider adapters, and replace the in-process fallback. Then execute actual provider-backed specialist agents and validation calls behind authenticated, audited task runs.
