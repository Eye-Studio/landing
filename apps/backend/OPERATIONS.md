# Eye Studio accounts and monthly payments

The studio now has a Python stdlib API and SQLite database. The frontend remains
React/Vite. All browser API calls go through the site's same-origin `/api/` proxy.
Run one backend replica. The Docker image runs as UID 10001, stores the database
in `/data/eye.db`, and runs the local mock-bank API tests during its build.

## Local development

From the repository root:

```sh
HOST=127.0.0.1 PORT=8080 APP_ORIGIN=http://127.0.0.1:5173 COOKIE_SECURE=false EYE_DB_PATH=/tmp/eye-local.db python3 apps/backend/server.py
# In another terminal:
pnpm -C apps/frontend dev --host 127.0.0.1
```

The frontend's Vite proxy targets 127.0.0.1:8080. A user account created locally
stays in the selected SQLite file. Passwords are PBKDF2 hashes; session cookies
are HttpOnly/SameSite=Lax, with Secure in production. Tokens are hashed in SQLite.
There is no email verification or self-service password reset yet; the UI links
to studio support. Do not represent these as implemented features.

Checks: `python3 -m unittest discover -s apps/backend -v`, `pnpm lint`, `pnpm build`.
The tests use an HTTP mock bank on loopback; they never call Sber or charge money.

## Plans and accounting

`apps/backend/plans.json` is the single catalog imported by the frontend and
backend: Fullstack 95,000 RUB, Web team 195,000 RUB, Product team 495,000 RUB.
English quotes use separate fixed `priceUsd` values: 995 / 1,995 / 4,995 USD.
These are not exchange-rate conversions. USD checkout remains disabled; the Sber
adapter registers RUB orders only. Existing order amounts/currency are never
recomputed when the catalog or page language changes.
Catalog prices are whole rubles; all stored order amounts, API order amounts and
bank amounts are integer **kopecks**. One confirmed payment adds one calendar
month, exactly once. There are no automatic recurring debits. Scope/capacity and
plan changes are agreed with the studio; paying for a cheaper plan cannot
retroactively upgrade an active subscription.

A database transaction reserves the local order **before** registering it at the
bank. One registering/pending/unknown order is allowed per client. Pending orders
are reused on repeat clicks. If registration has an ambiguous outcome, the order
remains `registration_unknown`; do not blindly register a replacement. Check its
local order number in the merchant's bank console, reconcile its bank ID/status,
and only then release or complete the order. Never mark a payment paid from a
customer's screenshot, redirect query or a guessed bank result.

Known-bank-ID pending orders are polled every 60 seconds by the backend worker;
clients can also request an authoritative status refresh. Matching bank order
reference, RUB currency, exact amount and paid status are required. An outage
retains pending orders and retries later. Long outages and unknown registration
outcomes need operator attention; there is no merchant admin console yet.

## Deployment

The existing GitHub workflow builds frontend and backend images with the same
commit tag and deploys them through GHCR + SSH. `deploy/nginx.conf` routes `/api/`
to backend and everything else to frontend nginx. Named volume `eye-data` retains
accounts/orders across recreations. **Do not run compose down -v** on production.
Back up SQLite using its online backup API (or stop the API first); copying only
the `.db` file while WAL writes are active is not a consistent backup.

Both images share the established `${GHCR_REPO}-frontend` registry package:
frontend uses the commit SHA tag, backend uses `backend-<commit SHA>`. Creating
a separate backend package was denied by GHCR in the first release; this naming
keeps the existing repository's package permissions and needs no new token.

`backend.env` next to the deployed compose is an optional **server-managed** file;
it is never written by CI and is gitignored. Docker Compose 2.24+ is required for
optional env files. Without that file payments stay disabled. `APP_ORIGIN` and
Secure cookies are set in compose using `PROJECT_EYE_DOMAIN`; the public host must
match exactly (use a canonical apex/www redirect at the edge).

Nginx accepts forwarded client IPs only from private proxy networks and replaces
X-Real-IP before proxying. Backend trusts X-Real-IP only from configured internal
networks (`TRUSTED_PROXY_NETWORKS`); leave it empty for direct local access. Keep
backend unexposed to the public network. Tighten the private ranges to your exact
Caddy/nginx subnet if untrusted workloads share those networks.

## Sber / SBP: prepared, not activated

The user confirmed there are **no merchant credentials yet** (2026-11-03).
The integration is therefore disabled. The public UI explicitly says so.
The adapter prepares hosted checkout with `register.do` and verifies payment with
`getOrderStatusExtended.do`; SBP must be enabled on the merchant's bank checkout.
It does not fabricate QR codes or request specialized undocumented SBP options.

Configure `backend.env` only after obtaining the bank contract and sandbox access:

```dotenv
SBER_PAYMENTS_ENABLED=false
SBER_API_URL=
SBER_USER_NAME=
SBER_PASSWORD=
```

The URL is the bank-provided HTTPS API base, including its version/path.
Only Sber hosts are accepted; TLS verification stays enabled. The official bank
API documentation is https://ecomtest.sberbank.ru/doc and the integration guide
is https://ecomtest.sberbank.ru/promo/SBP_integration.pdf . This environment could
not fetch those documents because its TLS trust chain did not validate; no TLS
checks were bypassed. The adapter must be validated against the actual merchant
sandbox before launch, including the exact response reference fields and SBP
availability. No successful bank integration is claimed by the mock tests.

Before switching `SBER_PAYMENTS_ENABLED=true`, complete merchant/seller details,
receipts/fiscalization where applicable, service/payment terms and the customer
data policy, then verify success, pending, failure, timeout, refund handling and
repeat delivery in the merchant sandbox. Refunds and automatic cancellation are
not implemented in this release; do not enable payment collection until the
merchant's operational process covers these cases. Never put credentials in
VITE variables or send them to the browser. Recreate only backend after updating
its environment. No bank callback endpoint is exposed; polling is authoritative.
