# Imported Cursor history

Imported and reconciled with source on 2026-11-03. Original agent/chat:
`ab988fe4-01df-4853-97ab-d2400b238c2d`.

Local source (186 conversation records plus a final `turn_ended` record):
`/Users/freefaint/.cursor/projects/Users-freefaint-dev-eye/agent-transcripts/ab988fe4-01df-4853-97ab-d2400b238c2d/ab988fe4-01df-4853-97ab-d2400b238c2d.jsonl`.
Original design attachments remain under that Cursor project's `assets/`.
The transcript and attachments are machine-local and are not bundled in Git.
If exact design matching is requested, inspect the original attachments rather
than inferring their appearance from assistant descriptions.

## Decisions and precedence (JSONL line numbers)

- 1, 39–40: frontend-only landing, infrastructure patterned after `../whoisit`,
  attached eye logo/mockups, Manrope. This did not request an app backend.
- 41–50: historical Caddy incident. Origin answered on 6060, but edge Caddy
  restarted because `PROJECT_EYE_DOMAIN`/`PROJECT_EYE_PORT` were absent in its
  environment. User confirmed the site subsequently came up at line 51.
  This is a diagnostic precedent, not an outstanding outage.
- 51–59, 99–105: clean white presentation, large centered logo, whitespace,
  smaller type where needed, visuals/icons inside cards. User disliked the
  earlier improvised presentation.
- 69–83: cloud/sky background experiments; explicitly cancelled at 84 and
  removed at 85–91. Later scroll animation of the logo is a separate feature.
- 92–98: RU/EN switch and six service categories, process and expertise sections.
- 106: `eyestudio.dev` is wrong. Initial `hello@eye-studio.ru` was later
  superseded by `info@eye-studio.ru` (156, 183–186).
- 112–119: fixed header, lower white gradient, shrinking hero logo and small
  header eye on scroll.
- 120–138: mobile RU/EN wrapping regression; the final diagnosis was three
  header elements in a two-column grid. At 135 the user explicitly asked for
  CSS correction without restarting anything.
- 139: commit/push requested then, with no agent signature in commit text.
  This is a style preference and a past task, not blanket future push permission.
- 145–154: store badges/links requests were sent to the wrong chat and cancelled.
- 156–165: make the site usable, phone in contact form, correct studio email,
  real project content; “Шарики” is Air Engine at `airengine.tech`.
- 166–186: actual project screenshots/logos downloaded, portfolio and contact
  form implemented, email corrected. Final assistant reported commit `0e7882f`
  pushed to main. Local Git confirms that commit exists, but this migration did
  not independently verify remote CI or the current production deployment.

## Local baseline at migration

`git log` shows `96e4eaf` (init), `161fc65` (bilingual/layout), `0e7882f`
(real project visuals/contact form; 2026-08-11). The working tree was clean
before adding these instructions. Source confirms the mailto form and portfolio.

Earlier assistant reports sometimes called a mailto draft a “working form” or
assumed a push implied a successful deployment. Preserve the distinction.
Sample testimonials remain in source without proof of authenticity.

## Migration verification

Two real Cursor CLI agents ran concurrently and completed successfully: one
reviewed historical decisions, the other inspected current source/deployment.
Both agreed with the retained requirements and the mailto/deployment limitations.
The history review also noted that the user did not confirm screenshot quality
after the final delivery; treat those assets as existing work, not an approved
visual baseline. Skill frontmatter and local reference links were validated.

## New work authorized on 2026-11-03

The user requested more color and substantial human-written studio content,
turnkey project positioning, monthly maintenance tiers (100k fullstack; 200k
frontend/backend; 500k frontend/backend/mobile/DevOps), client registration,
eventual Sber/SBP payments and individual case pages with current screenshots.
The user confirmed monthly billing and that merchant credentials do not yet
exist. This explicitly supersedes frontend-only scope and the old mostly-gray
visual baseline. It does not revive cancelled clouds or store-badge work.

Implementation adds a Python/SQLite API, client account routes, a shared price
catalog, mock-bank tests and backend image/deploy integration. Sber collection
stays disabled pending merchant configuration and sandbox verification.
