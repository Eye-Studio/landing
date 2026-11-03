# Deployment and operational context

Read current configuration before acting. This reference summarizes source as
of 2026-11-03, not a live server inspection. For account/payment setup read
`apps/backend/OPERATIONS.md` in the repository.

## Pipeline

`.github/workflows/deploy.yml`: push to main → self-hosted runner → frontend
Docker builds → frontend/backend GHCR images tagged with commit SHA → upload compose/nginx by SCP →
SSH writes the application `.env`, pulls and starts compose, recreates nginx.
Telegram sends/edits deployment status cards. This is the existing release path.

Registry convention: both images use the existing `${GHCR_REPO}-frontend`
package, with frontend tag `${IMAGE_TAG}` and backend tag `backend-${IMAGE_TAG}`.
The first deployment of client accounts failed publishing the new
`landing-backend` package with registry `denied`; reusing the established package
avoids expanding registry access. Keep build/push and compose tags in sync.

Source files: `apps/frontend/Dockerfile`, `apps/frontend/nginx/default.conf`,
`deploy/docker-compose.prod.yml`, `deploy/nginx.conf`, `deploy/.env.example`.

The frontend image builds static Vite output and serves it via nginx. The compose
`nginx` service exposes `${PROJECT_EYE_PORT}:80`, proxies `/api/` to backend:8080
and other paths to frontend:80. SQLite persists in named volume `eye-data`.
Backend configuration can be placed in server-managed `backend.env`; CI does not
overwrite it. It is optional and payments are disabled without configuration.
Compose 2.24+ is required for optional env files. Keep APP_ORIGIN canonical.
The domain value is not consumed by the application's nginx configuration.

Workflow variables: `GHCR_OWNER`, `GHCR_REPO`, `SSH_HOST`, `SSH_USER`, `SSH_PORT`,
`SERVER_DIR`, `PROJECT_EYE_DOMAIN`, `PROJECT_EYE_PORT`, `TELEGRAM_CHAT_ID`.
Secrets: `SSH_KEY`, `GHCR_PAT`, `TELEGRAM_BOT_TOKEN`; `GITHUB_TOKEN` is used for
the registry push. Refer to names only; never copy values into project notes.

## Separate edge stack

History places edge Caddy at `/var/www/projects` on `root@freefaint.ru:22`;
historical eye origin port was 6060. These are historical coordinates: confirm
current deployment values before relying on them. The application workflow
does not update the edge stack. Caddy historically routed
`{$PROJECT_EYE_DOMAIN}` to `host.docker.internal:{$PROJECT_EYE_PORT}`.

For routing incidents, distinguish origin response, application containers,
edge config/environment, TLS and DNS. Missing edge variables previously broke
the shared Caddy parser. Check application and edge environment independently;
organization variables alone do not prove that an edge job propagated them.

## Known limitations to account for in relevant tasks

- `VITE_CONTACT_EMAIL` is compiled into the bundle. The current Dockerfile has
  no matching build ARG, and the workflow does not pass it as a build arg.
  Runtime compose environment will not rewrite an existing static bundle.
- The public project inquiry form is still mailto-only. Client registration,
  login, orders and subscriptions now use the backend.
- Telegram cards interpolate commit text into HTML without escaping it in the
  current workflow. Angle brackets/ampersands can break notifications. This
  migration documents the issue; it does not change that workflow.
- A local commit, a successful push, a green deployment job and a correct live
  response are different observations. State which were actually checked.
- The example env uses illustrative domain/port values; do not treat them as
  the current production configuration.
