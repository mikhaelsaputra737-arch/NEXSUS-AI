# HTTP 504 source audit and recovery notes

## What the repository audit can establish

The repository does not include deploy-time backend logs, reverse-proxy logs, provider traces, request IDs, measured request latencies, or a runnable deployment in this environment. Therefore the exact incident/root cause and before/after latency cannot be truthfully identified from source alone.

The source does show concrete timeout risks:

- Chat used a direct provider request, with no configured deadline, bounded concurrency, or request-duration telemetry.
- Research queried Crossref and then OpenAlex sequentially (up to two 12-second waits) and the live-search SDK invocation had no explicit deadline.
- Image generation had a 180-second upstream timeout, which can exceed common hosting/reverse-proxy request budgets.
- Vision used an SDK call without a request deadline or concurrency bound.
- The agent endpoint only created a plan; it did not execute agents, so agent execution is not established as the cause of the observed 504.

These are code-level risks, not proof of what caused the user's particular 504.

## Recovery changes

- Configurable, bounded deadlines: `NEXUS_CHAT_TIMEOUT_MS` (default 45s), `NEXUS_RESEARCH_TIMEOUT_MS` (default 8s per provider), `NEXUS_IMAGE_TIMEOUT_MS` (default 45s), and `NEXUS_VISION_TIMEOUT_MS` (default 45s). Limits are clamped in code.
- Chat sends through the server-side provider adapter; supports configured fallback model, one bounded retry for explicit HTTP 429, a per-process circuit breaker, client cancellation, and structured duration/error logs without prompts or credentials.
- Chat/image/vision use bounded in-process concurrency; excess requests return 503 with `Retry-After` rather than accumulating indefinitely.
- Research now runs Crossref and OpenAlex in parallel under a shared deadline. Live search is bounded by the research deadline. Research errors return 502/504 distinctly.
- Image and vision requests now use configured deadlines, propagate client cancellation, and log provider status/duration.

## Important operational limits

- The circuit breaker, concurrency control, and rate limiter live in process memory; they are not shared across instances or restarts. Multi-instance deployments should use a shared limiter/queue and provider-level circuit state.
- This Next.js app has no configured durable job broker/worker. A true background task queue, durable progress tracking, and cross-process cancellation should be added only with an operational Redis/queue and worker deployment. The synchronous endpoints now fail fast within configured budgets instead of pretending background processing exists.
- OpenAI-compatible image/vision request formats vary by provider. Validate payload compatibility against the actual configured provider.
- Gateway timeouts depend on the deployment platform and its configured request budget. Set provider deadlines comfortably below that platform's limit; 45s is a default, not a measured platform value.

## Verification status

No deployment logs, provider credentials, external test environment, or command execution facility were available during this source update. No live backend/provider/database probes or before/after timing measurements have been run. Verify after deployment:

1. Inspect structured `nexus.*` logs and correlate timestamps with the hosting proxy's 504 logs.
2. Call `GET /api/nexus/status`; this reports configuration, not external health.
3. Run one chat request and record `nexus.chat.complete.durationMs` and provider metadata.
4. Run Crossref/OpenAlex and live-search requests separately; compare `nexus.research.*.durationMs`.
5. Run one image generation and one vision call; compare structured durations with the gateway request budget.
6. Generate concurrent requests and confirm excess work gets 503/Retry-After, then verify normal operation resumes.
7. Adjust the timeout environment variables to fit the deployment budget.

A successful text response alone is not evidence that every provider or modality works.
