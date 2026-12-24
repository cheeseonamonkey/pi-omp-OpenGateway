# OpenGateway provider

Status: implementation preview; shared contracts pass, native process and authenticated live verification pending. One TypeScript package; core owns all policy, two small host adapters translate lifecycle and model structures. Target hosts: Pi 0.84.x; OMP 18.20.x; Node >=22.18 (type stripping enabled).

## Provider facts (research-verified)

- OpenGateway is OpenAI-compatible. Base URL `https://apis.opengateway.ai/v1`; auth `Authorization: Bearer $OPENGATEWAY_API_KEY`. Chat completions `POST /v1/chat/completions`, streamed as SSE. The package speaks the OpenAI chat-completions wire protocol directly (`api: 'openai-completions'`); no custom wire format.
- Catalog `GET /v1/models` returns `{object, data:[{id, object, owned_by, endpoints:[...]}]}`. Model IDs use creator/model form (`openai/gpt-5-mini`). A model is chat-capable when `chat_completions` is present in its `endpoints` array.
- The catalog is gateway-hosted. There is no separate public per-token price endpoint, so canonical pricing stays null unless a priced source is injected.

## Architecture and invariants

```
HTTP source adapters -> shared validation/field merge -> snapshot -> shared reconciliation
                                        |                         |
                              persistent enrichment cache    Pi / OMP adapters
```

Only the provider roster establishes availability; verified absence removes a model; fetch failure leaves unverified identities, not a successful empty roster. Only models advertising the `chat_completions` endpoint are selectable; a chat-incapable model is present but non-selectable (reconcile blocks as incomplete). Metadata aliases must have positive vendor/revision evidence. Missing limits/prices stay null in the canonical record; host projection substitutes native defaults (128000 context, 16384 max output capped to context, zero cost). Distinguish zero/false from null; missing pricing is never treated as free for the free-to-paid confirmation comparison.

Start the roster (and any injected pricing/metadata) concurrently on startup/resume — asynchronously in the background, never blocking registration — and again before inference; there is no refresh command. Only gate OpenGateway usage, not unrelated providers. Fresh supplementary cache (24h TTL) bypasses fetch; stale-while-revalidate with field timestamps. Publish coherent snapshots atomically; late enrichment must not reintroduce a removed ID or change billing. Use bounded timeouts (60 s default) and cancellation. On full refresh failure, cached identities are retained for explanation; no unverified inference by default.

## Draft test seams (not final public APIs)

Tests import shared `src/core/index.ts` and `src/adapters/{pi,omp}.ts` via environment-overridable paths (`OPENGATEWAY_CORE` / `OPENGATEWAY_PI` / `OPENGATEWAY_OMP`); no additional packages required.

- `buildCatalog(input)` receives the raw OpenGateway roster plus optional normalized pricing, metadata, aliases and cache. Returns `{models, availability}`. Only chat-capable roster models are selectable; malformed authoritative roster rejects.
- `createDiscovery({sources, timeoutMs?, clock?, cache?})` exposes `refresh`, `snapshot`, `close`. The `roster` source is the only mandatory live source; optional pricing/metadata sources may be injected.
- `reconcile({reference, previous?, current})` follows the reference policy: block on unverified/removed/incomplete; confirm free-to-paid; report `price-increased` and `context-shrunk`.
- `createHttpSources({urls, credential, fetch})` creates direct HTTP source functions with credential isolation: never send OpenGateway credentials to optional enrichment services, reject redirects for authenticated requests, redact secrets, bound response size.
- Host `projectModel(record)` maps every selectable model to native shape (with host defaults) — returns `{id, provider:'opengateway', api:'openai-completions', contextWindow, maxTokens, input, reasoning, cost}`. `registerOpenGateway(hostApi, discovery)` wires native registration and returns a closeable lifecycle owner.

## Reference reading

- Pi docs: https://docs.pi.dev/latest/custom-provider
- OMP model discovery: https://github.com/can1357/oh-my-pi/blob/main/packages/coding-agent/src/config/model-provider-discovery.ts
- OMP docs: https://github.com/can1357/oh-my-pi/blob/main/docs/models.md
- https://github.com/balcsida/pi-provider-litellm (identity and price/capability limits)
- https://github.com/BlueOcean223/pi-provider (unsafe-to-reuse default cost/context policy)
- https://github.com/gtrabanco/pi-nan-provider (native compatibility regressions)
- OpenGateway API: https://docs.opengateway.ai (provider facts above)

## TDD expansion: ordered build gates

`npm test` executes fixtures → catalog/validation → HTTP → cache → lifecycle/reconciliation → adapters → stream. No test depends on a prior test's state.
