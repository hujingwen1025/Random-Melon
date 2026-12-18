# Verification report

## Final results

| Check | Result |
| --- | --- |
| TypeScript | `npm run typecheck` passed |
| Backend tests | 21 passed across PCG/hash, entropy adapter, and real HTTP/PostgreSQL suites |
| Browser tests | 4 passed with real Chrome and real invisible Cap challenges |
| Accessibility | Axe WCAG A/AA checks passed for the default playground and first-action dialog |
| Production build | Passed inside the final Docker image |
| Docker Compose | Fresh database, migration, web and worker started; database/web healthy |
| Container security | Web process runs as uid 1000; entropy fixture absent from image |
| Production smoke | Real invisible Cap admitted a request; missing API key failed without a fabricated outcome or chain initialization |
| Persistence | Request record remained after web/worker restart |
| Dependencies | `npm audit --omit=dev` reported zero vulnerabilities |
| Hallmark | Rendered check at desktop/mobile sizes: 0 FAIL, 0 REFLEX, 0 WARN |

## Coverage against the plan

- Exact UTF-8 hashing and byte concatenation; malformed digest rejection.
- PCG64 compared with three independent canonical C++ fixtures, eight outputs each; 64-bit outputs, deterministic replay, explicit rejection-sampling branch, inclusive ranges, dice totals and list membership.
- RANDOM.ORG request parameters, concatenation order, advisory delay, missing credentials, HTTP errors, quota errors and malformed responses.
- Server notice acknowledgment and same-origin enforcement; no CAPTCHA during navigation or canceled first action; input retained after cancellation.
- Fresh invisible Cap per action, server verification, solved-challenge replay rejection, expired tokens, session/request scope, and single-use admission.
- Concurrent duplicate submissions create one job; changed payload conflicts; only one outstanding request per session; full queue rejects admission; expired queued jobs fail.
- Shared chain updates use the expected entropy and latest contribution digest; comparison branches share entropy. Another visitor's draw references the contribution.
- Recovery of processing jobs after worker restart; upstream outage leaves chain unchanged; an injected activity insertion failure rolls back chain, receipt and event.
- Public responses omit internal hashes and visitor IDs. Custom choice contents do not appear in public events. Another session cannot read an owned request.
- Full browser flows for contribution, numbers, coin, multiple dice and custom choices, unlisted sharing, mobile overflow, first-action modal, and keyboard Escape.
- Independent browser sessions see live activity and share contribution influence. Direct links to contribution mode preserve URL state; the initialization race found during testing was fixed.
- Production Compose health, real verification under the content security policy, graceful missing-key failure, non-root execution, migration and persistence across restart.

## How to reproduce

Use a dedicated disposable PostgreSQL database, never production data. Start the web server with its DATABASE_URL, APP_ORIGIN and CAP_SECRET set. For the backend integration suite, stop any ordinary worker and run:

```sh
npm run typecheck
INTEGRATION_DATABASE_URL="$DATABASE_URL" npm test
```

For browser success scenarios, start the isolated fixture worker in a separate terminal, using the same test database:

```sh
node --import tsx --import ./tests/entropy-fixture.mjs scripts/worker.ts
npm run test:e2e
```

The browser tests use real Cap verification. The test-only entropy interceptor is excluded from the production image. It does not provide a production bypass.

For the production missing-key smoke, run a separate Compose deployment without RANDOM_ORG_API_KEY and use:

```sh
SMOKE_ORIGIN=http://localhost:3002 node tests/production-smoke.mjs
```

This smoke is specifically for an isolated deployment without a key; it deliberately expects the protected request to fail closed.

## Limits

No live RANDOM.ORG API key was supplied. Successful upstream behavior was tested using isolated response fixtures; live account authentication, quota and paid-service availability have not been verified. Set your own key before generating real outcomes. The Render blueprint is supplied but has not been deployed. The disclaimer informs visitors; it cannot establish legal compliance worldwide. Operator/contact details and market-specific legal review remain deployment responsibilities.

Screenshots from the rendered Hallmark check are in `.hallmark/shots/`. The finish review ran in-thread, following the Codex harness guidance; field contrast and mobile navigation wrapping were corrected and confirmed by the clean rendered sweep.

## Activity privacy and dice display update

- 22 unit/regression tests passed; the 7 database integration tests were not rerun for this update.
- Production build and TypeScript checks passed.
- New SSE regression confirms old events containing outcomes are sanitized before transmission, rather than merely hidden in the UI.
- New mobile browser test confirms action-only feed labels, pip faces, multiple dice, nonstandard faceted faces, no horizontal overflow, and clean Axe accessibility results.
- Hallmark static check: 0 FAIL, 0 REFLEX, 0 WARN.
