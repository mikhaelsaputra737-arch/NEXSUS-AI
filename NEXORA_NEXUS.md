# NEXORA NEXUS — modular AI foundation

This repository already provides a Next.js chat workspace and integrations for web search, image generation, vision, speech recognition, and speech synthesis. This change adds a server-side provider adapter, deterministic task/agent routing, a streaming chat API integration, provider status reporting, and deployment guidance. Provider availability is configuration-dependent; the status endpoint does not claim optional modules are operational unless integrated.

## Provider configuration

Set secrets only in the server environment (never in `NEXT_PUBLIC_*` variables):

- `NEXUS_API_KEY` — API key for the configured OpenAI-compatible provider. If omitted, `OPENROUTER_API_KEY` is used for compatibility with the existing app.
- `NEXUS_PROVIDER` — provider label; set to `openrouter` to send OpenRouter attribution headers.
- `NEXUS_API_BASE_URL` — optional HTTPS chat-completions endpoint. Defaults to OpenRouter's endpoint.
- `NEXUS_MODEL` — optional model ID; defaults to `openrouter/free`.
- `NEXUS_FALLBACK_MODEL` — optional second model tried when the primary returns a non-success status.
- `NEXUS_SITE_URL` — optional OpenRouter referrer.
- `NEXUS_ALLOW_INSECURE_LOCAL=true` — explicitly allow an HTTP endpoint on localhost for local model development only.

Example for an OpenAI-compatible service:

```dotenv
NEXUS_PROVIDER=openai-compatible
NEXUS_API_BASE_URL=https://your-provider.example/v1/chat/completions
NEXUS_API_KEY=replace-on-server
NEXUS_MODEL=your-model-id
NEXUS_FALLBACK_MODEL=your-fallback-model
```

Restart the server after changing environment variables. Do not commit real credentials.

## Routing and API

`POST /api/chat` retains the existing streaming response contract. The server classifies the latest user request into a module and specialist-agent guidance, then invokes the configured chat-completions provider. The response includes `X-Nexus-Module`, `X-Nexus-Agent`, `X-Nexus-Provider`, `X-Nexus-Model`, and `X-Nexus-Fallback` headers. Existing web-search results continue to be passed as evidence context; the router does not claim that a provider search, vision, audio, or image-generation tool ran unless that tool is actually integrated.

`GET /api/nexus/status` returns configured provider metadata and module readiness labels without revealing secrets or making an external provider call. `needs-provider-config` and `provider-integration-required` are intentional states, not failures hidden behind a green indicator.

## Security and production notes

- Provider credentials stay in server environment variables and are never returned by status or chat endpoints.
- Chat input is bounded and validated; a best-effort per-process request limit is included. This in-memory limit is not shared across serverless instances and is not an authentication system. Put the app behind authenticated access and a distributed rate limiter/WAF before exposing it to untrusted users.
- The current client-side conversation history is not an authenticated, isolated long-term memory service. Do not store sensitive user memory until identity, authorization, deletion, and tenant-isolation controls are implemented.
- Never execute generated code directly on the application server. Use a disposable, isolated sandbox with explicit user approval if code execution is added.
- Keep file uploads limited to allowlisted types and sizes, scan them where appropriate, and ensure storage access is tenant-scoped.

## Extending the ecosystem

Implement each optional capability behind a server-side adapter and a capability contract (inputs, outputs, limits, cost, timeout, privacy handling). Update the router only after the adapter is deployed and availability-checked. Future production work includes authenticated identities, durable per-user memory with delete/export controls, distributed rate limiting, audit events, provider latency/token metrics, integration tests, and explicit UI workspaces for research, image, audio, and data.
