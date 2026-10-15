# pitch-black-industries - source of truth

Established by the `estate-sot` lane, 16 October 2026. Plan: `C:/Hecate-Umbra/work/source-of-truth-20261015/SOURCE-OF-TRUTH-PLAN.md`.
Decision record: `C:/Hecate-Umbra/estate/decisions/pitch-black-industries.md`.

## What this repo is

The Pages project `pitch-black-industries` — `https://pitch-black-industries.pages.dev/` and the
custom domain `https://pitch.black.industries/`. A single-page corporate/founder profile with an
embedded ElevenLabs conversational agent and a 3D "world" background.

## Confirmed winner

`C:/Hecate-Umbra/runtime/touch-deploy/pitch.black.industries/`

Confirmed by byte identity on the served document:

- `runtime/touch-deploy/pitch.black.industries/index.html` (118,027 B,
  sha256 `51b854aceb2a968e23e06cd1ae71285c6ae4a337c17f459112050888d2b51d81`)
  is **byte-identical** to `https://pitch-black-industries.pages.dev/`.

Runner-up and the decoys:

| Candidate | Bytes | SHA-256 prefix | Verdict |
|---|---|---|---|
| `runtime/touch-deploy/pitch.black.industries/` | 118,027 | `51b854aceb2a968e` | **winner** — byte-identical to live |
| `WEBSITES/pitch.black.industries/` | 111,256 | `641d6eac01f6493b` | stale by 6,771 B |
| `WEBSITES/black.industries/` | 101,977 | `61915ae80e772fe` | older still, different host family |
| `sites/_deploy_black_industries/` | 21,691 | `2aa87c0b27b09572` | a stub fragment, no `_pbi/`, no agent |

`sites/consciousness-black-industries/` and `sites/formula-black-industries/` were checked and
rejected: their `wrangler.jsonc` declares `name = "consciousness-black-industries"` and
`"formula-black-industries"`. Different projects.

## Custom domain vs pages.dev — the one real difference

Both hosts serve the same page with the **same ElevenLabs agent baked into the HTML**:
`agent_7601kv76b5cgfq9thvb5mxsdqsw0` appears on `pages.dev` and on the winner on disk.

The custom domain additionally shows `agent_8601m4h9t479esv91p6b0qxm62j3` — a **second** agent id.
A disk-wide search of `sites/`, `WEBSITES/`, `releases/`, `runtime/` and `artifacts/` found
**zero** occurrences of that id. It exists only in production HTML.

Everything else on the custom domain is Cloudflare edge injection, not authored content:

- 3 `__cf_email__` spans + `email-decode.min.js` (Cloudflare email obfuscation)
- an extra `<style>elevenlabs-convai{…}` positioning block, injected by the Worker that adds the
  voice widget
- the `pbi-edge` sponsor footer div (`margin-top:9vh`)

## Rebuildable status: NOT rebuildable

No `build.py`, `package.json` or generator of any kind. `index.html` is hand-authored. The
`_pbi/` directory holds shared house assets (`world.js`, `world.css`, `pb-touch.js`, `player.js`)
and three sky/moon textures.

## Excluded

- **Media**: `_pbi/sky.webp` (547,460 B), `_pbi/sky2k.webp` (176,406 B), `_pbi/moon.webp`
  (1,070 B) and `pitch-black-industries-profile.pdf` (71,387 B) excluded by rule; belongs in R2.
- **Forbidden-domain scan**: zero hits in this tree. Clean.
- The `_pbi/` shared assets are committed because they are house source JS/CSS, not media.
  `touch-deploy/pitch.black.industries.bak-20260925/` excluded as a stale backup.

## What was NOT verified

- Only 2 routes were probed (`/` and `/profile`); the project's full route list is unenumerated.
- No browser rendering check; HTTP status, byte count and SHA-256 only.
- The origin of the second ElevenLabs agent id is **unknown**. It was not traced to a config
  file, an env binding or a Worker route in the trees searched. It is recorded as an
  unexplained production-only difference, not explained away.
- Whether the two agents are intentionally different (e.g. a per-domain concierge) is **not
  established** and needs operator input.
- Cloudflare read only. Nothing deployed, no DNS or Worker touched.