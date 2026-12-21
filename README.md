# Random Melon

A shared randomness playground. Contributions and draws advance a private SHA-256 hash chain using fresh RANDOM.ORG entropy, then initialize canonical PCG XSL RR 128/64. Includes numbers, coins, multiple dice, custom choices, live activity, anonymous history, charts and unlisted receipts.

## Docker hosting

Requirements: Docker Engine with Compose, a RANDOM.ORG Core API key, and an HTTPS reverse proxy for public hosting.

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` to a strong URL-safe password. Generate `CAP_SECRET` with `openssl rand -hex 32`. Supply your `RANDOM_ORG_API_KEY`.
3. Set `APP_ORIGIN` to the exact browser-facing origin (for example `https://melon.example.com`) and `COOKIE_SECURE=true` for HTTPS. For localhost use `http://localhost:3000` and `false`.
4. Run `docker compose up --build -d`.
5. Open the configured origin. Check `docker compose ps`, `docker compose logs worker`, and `/api/health`.

Compose runs PostgreSQL, a one-shot schema migration, the web server, and one worker. PostgreSQL is not exposed publicly. `melon-data` retains application data. Do not delete this volume when upgrading. Stop with `docker compose down`; avoid `down -v` unless intentionally erasing all data. Back up with PostgreSQL's `pg_dump` and test restoring before production use.

The web container listens on port 3000; `PORT` controls the host port. Keep the web service behind HTTPS in public deployment. If your trusted reverse proxy overwrites untrusted forwarding headers, set `TRUST_PROXY=true` to rate-limit by the first forwarded address. Otherwise the conservative shared direct-client rate limit applies. Never enable proxy trust on an unprotected direct port.

No RANDOM.ORG key is needed to render and browse the site, but successful contributions and draws require it. Missing keys, quota exhaustion and upstream errors fail closed. There is no production mock-randomness mode. Every action costs one upstream request (the first action additionally initializes genesis). Site throughput follows RANDOM.ORG advisory delays and your quota. The bounded queue rejects excess work and expires unprocessed requests after 60 seconds.

## Local development

Use Node 26 and PostgreSQL 17. Set environment variables from `.env.example` in your shell (or use Node's `--env-file` option). Run:

```sh
npm ci
npm run migrate
npm run dev
# Separate terminal, same environment:
npm run worker
```

Next.js automatically loads `.env` for the web server; the standalone migration and worker need their environment supplied explicitly. For these commands, `node --env-file=.env --import tsx scripts/worker.ts` and the corresponding `scripts/migrate.ts` are convenient alternatives.

`DATABASE_URL` is used for local commands; Compose constructs its own internal URL from `POSTGRES_PASSWORD`.

## Privacy and abuse protection

The first attempted contribution or draw requires a versioned use-notice acknowledgment, remembered for 365 days in a secure anonymous cookie. Browsing and configuration changes never trigger it. Each new action then solves an invisible, self-hosted Cap challenge. PostgreSQL enforces nonce replay prevention, session/action/request-bound single-use tokens, rate limits, and atomic queue admission. No visible CAPTCHA puzzle or checkbox is shown. Browser failures never bypass verification.

Original contribution text stays in the browser; only its SHA-256 digest is uploaded. Low-entropy text may be guessable from a digest, so do not enter secrets. Configurations, custom choice labels, outcomes, anonymous visitor IDs and acknowledgments are stored in PostgreSQL. Public activity hides custom choice contents. Shared receipts are unlisted, not password protected; anyone with their URL can read them. Internal chain values and entropy are never returned to clients. Receipts record results; they are not public cryptographic proofs.

Before public launch, supply operator/contact information and have the use notice, Terms, Privacy and data retention policy reviewed for your actual operation and target markets. The informational notice does not guarantee legal compliance worldwide. No wagering or prizes are implemented. Avoid sensitive custom choice content; deleting browser cookies does not erase server-side records. Database administration is currently required for deletion requests.

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright uses local Chrome by default; set `CHROME_PATH` to another compatible executable. Browser tests expect a running app at `http://localhost:3000`, a worker, and a dedicated disposable database. For successful upstream test flows, run only the test worker as:

```sh
node --import tsx --import ./tests/entropy-fixture.mjs scripts/worker.ts
```

This interceptor substitutes deterministic test entropy and sets a dummy API key. It is excluded from the Docker build context. Never run it against production data. The browser tests solve real Cap challenges; no CAPTCHA bypass is installed. Fixture tests do not establish live RANDOM.ORG connectivity or quota availability.

The PCG fixtures were generated with the canonical C++ headers from `imneme/pcg-cpp`; `tests/pcg-reference.cpp` documents the independent generator. Integration tests use explicit test database access, never public verification bypasses.

## Operations

Only one worker holds the database advisory lock. A second worker exits; a restarted worker recovers the first unfinished request. Request completion, chain update and activity event commit in one transaction. Retry a submission with its original request ID and identical payload to recover it without consuming another token or advancing the chain twice.

Monitor queue latency, failed requests, worker logs and RANDOM.ORG account quota. `/api/health` verifies database/schema access, not upstream quota or worker liveness. Keep worker supervision and database backups enabled. No secrets should be logged or checked into source control.

## Third-party assets

Cap widget/core and its WebAssembly modules are open source; pako is MIT licensed. Fonts are locally bundled Gabarito and Manrope under their included SIL Open Font Licenses. See `THIRD_PARTY_NOTICES.md` and `public/cap/` for runtime asset licenses.

## Activity privacy and dice display

The public live feed broadcasts only action metadata, such as someone rolling dice or flipping a coin. Results, individual rolls, contribution comparisons and attribution IDs are excluded, including when older stored events are replayed. Private result/history endpoints and explicitly shared receipts still show their intended outcomes.

Six-sided dice use visual pip faces. Other die sizes use faceted numbered faces. Multiple dice are shown individually in results, history and shared receipts, with screen-reader labels identifying each roll.

After updating these files, rebuild both services with `docker compose up -d --build web worker`.

## Browser and mobile app icons

`app/icon.svg` is the editable Random Melon watermelon logo. The browser favicon includes 16px, 32px and 48px frames. The Apple touch icon is 180px, and the web app manifest supplies 192px and 512px icons plus a safe-area maskable icon for Android. Mobile launches use the Random Melon name and a matching green theme.

To regenerate PNG/ICO assets after editing the SVG, run `npm run icons:generate`. Final icons are checked into the project; production does not generate them at runtime or depend on an external image service.

Rebuild the Docker image when deploying the icons. In Dockhand, enable Build images on deploy. Browsers may retain older favicons; refresh the site, and remove/re-add an existing home-screen shortcut if it continues showing the old icon. Installation and Add to Home Screen options depend on the browser; offline mode is not provided.
