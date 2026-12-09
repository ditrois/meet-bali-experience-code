# Meet Bali Experience — public application code

React Router 7 application for Balinese tours, with Cloudflare Workers, local D1,
KV and R2 bindings, bilingual content, booking and simulated payment tests.

This repository starts with independent, reviewed history. Internal source
documents, contact lists, commercial cooperation documents, customer data and
the original private repository's commits/discussions are not included.

## Local development

Use Node 24 LTS (or Node 22.12+) and run:

```sh
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

The checked-in bindings use dummy identifiers and local-only example resource
names. The example payment key contains PLACEHOLDER, so checkout simulates payment
instead of calling a payment provider. Never insert real credentials into Git.
Local seeding resets only the local example database, not a production database.

## Validation

```sh
npm run cf-typegen
npm run typecheck
npm test
npm run build
npm audit
npx playwright install chromium
CI=1 npm run test:e2e
node --test .github/scripts/hosted-ci.test.mjs
```

CI runs on standard GitHub-hosted Ubuntu with read-only permissions, pinned actions
and no production secrets. It gates 59 unit/integration tests, 25 Chromium E2E,
type checking, build and a full dependency audit. Unit/integration tests reject
unmocked outbound fetch; payment tests use synthetic fixtures.

## Boundaries

There is no automatic deployment workflow, production connection, DNS change or
production scheduler activation here. Do not deploy or provision remote resources
without separate authorization. The original live deployment remains unchanged.

Public visibility is not a blanket copyright license. Brand and photographic
assets retain their existing ownership; no new license grant is implied.
