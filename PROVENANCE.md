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

## Release 2026-10-24 — investor documents (tearsheet lane)

Two operator-supplied investor PDFs were published as web documents, and the landing page was
extended and repaired. Everything below is verified live.

**New routes (both in this repo and deployed):**

| Route | Source | Served by |
|---|---|---|
| `/tearsheet/` | `tearsheet/index.html` (21,574 B) | apex `black.industries` **and** `pitch.black.industries` |
| `/monolith-paper/` | `monolith-paper/index.html` (36,529 B) | `pitch.black.industries` |

**Origin of the documents.** They are web-native pages built from
`EnterpriseProfileandPitchand Valuation/5d8d1a0d-…bff3.pdf` (2-page tear sheet) and
`…/1a78fcd8-…751f.pdf` (7-page Monolith Paper). Both attachments are byte-identical to
`docs/Pitch_Black_Industries_Witchcraft_AI_Investor_Tear_Sheet.pdf` and
`docs/The_Monolith_Paper_Dual_Track_Robotics_Aged_Care_Update.pdf`. The PDFs are NOT committed
here — PDFs are excluded by `.gitignore` (media belongs in R2). The HTML is the artifact.

**Landing page (`index.html`) changed in three places:**

1. New slide `id="investors"` ("For investors") inserted as slide 2, carrying the doorway links to
   both documents. Deck order is now 1 `void` → 2 `investors` → 3 `profile` → 4 `hero` → 5+.
2. `Investor tear sheet` button added to the `#profile` CTA row.
3. Formatting repairs, appended as three scoped `<style>` blocks
   (`pbi-investor-doorway`, `pbi-format-repair-2`, `pbi-format-repair-3`).

**Formatting defects repaired.** The slide box is `100dvh` with `overflow: hidden`, so any content
taller than the viewport was silently clipped at the bottom. Measured live at eight breakpoints:
desktop/wide went from 5 clipping defects to 0; 390×844 and 360×640 have zero unreachable content
with the snap deck still advancing. The 87 px sideways overhang was the 3D tesseract, which projects
into **fixed pixel constants** (`SCALE=175`, `FRAME=150`, `BASE_SIZE=44`) while its container
shrinks — corrected with a `--eco-fit` CSS scale on `.eco-scene`, which the engine does not write to.
Slides `#index` and `#gallery` gained ids; `#ecosystem` and `#closing` did too.

> **Do not re-add `overscroll-behavior: contain` to `.slide`.** It was tried and removed: it blocks
> the scroll chain at the end of a tall slide and traps the reader on that slide permanently, because
> the deck (`#ebook-container`) advances by scrolling the container. The failure is invisible to a
> layout measurement and only shows up as "the page is stuck".

**Apex routing (outside this repo — recorded here because it gates the route).** `black.industries`
has a zone-level catch-all 301 to `pitch.black.industries` in dynamic-redirect ruleset
`5a2e9d21fb10436bb6ef060fc0c62ce7`, which **drops the path**. `/tearsheet` and `/tearsheet/` were
added to that rule's exception set (`bb70693aa39149428b27a69187f6e226`). The phase is at its **hard
10-rule limit**, so a dedicated rule was rejected (`error 50001`) — extend the exception set instead.
All prior redirects (`/optin`, `/privacy`, `/terms`, `/whitepaper`, `/pitchpaper`, apex catch-all)
were re-probed and still behave. `pitch.black.industries` is Worker `pbi-edge`, which passes these
paths straight through to the Pages origin.

**Evidence corrections made before publication.** The PDFs asserted things the estate cannot
support; the published pages state a weaker, true status instead:

- Theia: "0.964 macro-AUC on CheXpert & 94.8% sensitivity on LUNA16 (Springer Nature accepted)" →
  "reported 0.964 macro-AUC on CheXpert; manuscript under review". `CheXpert`, `LUNA16` and `0.964`
  appear **nowhere** in the local estate; the Springer *submission* exists, the acceptance does not.
- Removed the FYX claim that a June 2026 song predicted the NASA/JWST discovery 61 days before
  *Nature* published it — unverifiable and unfalsifiable as written.
- The SOTP tables in both documents mix gross and net layer values. Both printed totals are
  arithmetically correct (pre-debt A$78.40M sums the gross 1719 value; net A$75.20M deducts
  A$3.20M), but the layer row prints the net figure, so the column does not sum by eye. A
  reconciliation note under each table discloses this rather than silently restating the numbers.

**Verification.** Identity guard 101/101 passed before and after the release. Live systems check
10/11 (the single failure is host process-count, unrelated). All six routes returned 200 and are
cross-linked. The identity footer (CIS ABN 42 689 181 208) renders on both documents.

**Rollback.** Prior production index sha256 `7dd24c430ddf014742a292756728c8a9aec2309b983dbc8795ffda2b0e4818f7`;
prior redirect ruleset JSON and the full upload manifest are in
`work/tearsheet-20261024/`. Production deployment for this release: `d51ff530`.

**Still not verified.** The full route list is still unenumerated; the second ElevenLabs agent id on
the custom domain is still unexplained; the financial model behind the valuations is the operator's
and remains unaudited.


## The same route is served two different ways (verified 24 Oct 2026)

`/tearsheet/` resolves on **both** hosts, from one Pages project, but the bytes differ:

| Host | Bytes | Edge | Adds |
|---|---|---|---|
| `black.industries/tearsheet/` | 22,182 | none (direct to Pages) | — |
| `pitch.black.industries/tearsheet/` | 23,209 | Worker `pbi-edge` (`x-pbi-edge: 1`) | ElevenLabs ConvAI widget, sponsor footer, second agent id |

This is **expected, not drift**. The landing page links the apex form
(`https://black.industries/tearsheet/`), so the visitor arriving from the doorway gets the clean
document with no voice widget — which is the right outcome for a confidential investor page. The
same asymmetry applies to every route on this project, not just the new ones.

Consequence to know before "fixing" it: any future verification that compares the two hosts
byte-for-byte on this project will differ on every page, by design. Compare the substantive
document (both ABNs, the figures) or compare `pages.dev` origin to `pages.dev` origin.

Also carried over from the worker, pre-existing and unexplained: `agent_8601m4h9t479esv91p6b0qxm62j3`
is injected on the pitch host and appears **nowhere** in any local tree. It is now present on the
new investor pages too, as a consequence of the worker's per-host agent map, not of anything added
in this release.


## Post-release verification of the landing deck (24 Oct 2026)

Run after adding the doorway slide (25 -> 26 slides) and normalising typography. Recorded because
four of these were things a reviewer would reasonably assume were never checked.

**Fonts.** The landing deck does **not** depend on a webfont — it resolves to
`"Helvetica Neue", Helvetica, Arial, sans-serif`, so it renders identically if Google Fonts is
unreachable. The two new documents `/tearsheet/` and `/monolith-paper/` **do** load Inter and
Cormorant Garamond (3 Google Fonts links each, `document.fonts.status` = loaded, both families
resolving). If those CDNs ever become a policy problem, those two pages are the ones to self-host.

**No slide-count dependency.** Grepped for `slides.length`, `slideIndex`, `slideCount`, `totalSlides`
and bare integers — there is no hardcoded slide count or index anywhere in the deck's JS, so
inserting the doorway slide does not shift any logic. (The `25` occurrences in the file are dates.)

**Engines still live after the insert.** 3D ecosystem initialises (16 vertices, 32 edges, 9 nodes)
and responds to drag (vertex transform changes on mousedown/mousemove). The `#pbi-world` canvas
mounts and `pbi-world-on` is set. `elevenlabs-convai` is injected. IntersectionObserver runs.

**Every slide reveals.** All 26 slides reach `opacity: 1` with `.visible` applied when scrolled to.

> Measurement trap, recorded so the next check does not repeat it: the `.content` rule is
> `transition: opacity 1s ease-out`, so a reveal check that samples immediately after scrolling
> reads ~0.1 and looks like 22 of 26 slides are blank. The browser harness also caps a single
> `Runtime.evaluate` at 5s, so a loop over 26 slides with a wait inside it times out. Scroll in one
> call, wait in the host language, read in the next. A false-negative here would have sent someone
> chasing a "broken fade" that does not exist.


## Regression found and fixed: the doorway slide was transparent

Adding a slide to this deck is not purely additive. The house design is *"two opaque black slides
before the sky; stars appear on slide 3"* (`#pbi-profile-intro`), while `_pbi/world.css` contains
`html.pbi-world-on .slide { background-color: transparent }` so the 3D sky can show through. `#void`
and `#profile` are re-forced opaque by that block **by id**.

The doorway slide was inserted *between* those two, and was not in the opaque list, so it rendered
transparent over the live animated starfield — measured `backgroundColor: rgba(0,0,0,0)` against
`rgb(0,0,0)` on both neighbours. Visually it read as a broken/see-through slide; on a confidential
documents page that is the wrong aesthetic and it broke the intended sequence.

**Rule for this deck: a new slide added anywhere before `#hero` must be added to the opaque-black
set (`#void, #profile, ...`) or it will inherit transparency from `world.css`.** The fix set
`background-color: #000 !important; z-index: 6` on `#investors`, matching its neighbours exactly, and
suppressed the `world.css` radial vignette on that slide.

Verified after the fix: `#void`, `#investors` and `#profile` all `rgb(0,0,0)` at `z-index: 6`;
`#hero` transparent at `auto`; slide order `void -> investors -> profile -> hero` unchanged.


## The third CTA button wrapped ragged on small screens (24 Oct 2026)

Adding "Investor tear sheet" to the `#profile` CTA row made three buttons where the pre-existing
rule assumed two: `#profile .pbi-ctas { flex-direction: row }` with `flex: 1` on each. At 360px each
button got ~97px, so **every** label wrapped; at 320px "Investor tear sheet" took **three** text
lines while its siblings took two, which reads as a broken layout.

Fix: let the row wrap two-per-button (`flex: 1 1 44%`), and below 340px go one per row
(`flex: 1 1 100%`).

Measured after, at 1440 / 1280 / 820 / 430 / 390 / 375 / 360 / 320: every label on ONE text line,
no button past the slide's right edge, no horizontal page overflow, and the slide itself does not
clip. Line counts are identical across the row at every width.

> Measurement trap: estimating "how many lines is this label" from `boxHeight / lineHeight` is
> wrong — the box height includes vertical padding, so that method reported 4-5 lines for every
> button and would have sent you chasing a wrap problem that did not exist at desktop. Count real
> line boxes with `Range.getClientRects()` on the text node instead. Both the false 4-line reading
> and the true 3-line reading came from the same measurement session; only the second was correct.


## 404 fix: unknown paths no longer return the homepage (24 Oct 2026)

This project served **every unmatched path as HTTP 200 with the homepage** — a soft-404. It was
first recorded in this lane on 18 October 2026 against the `/optin` work and left open, so it has
been live for at least eight days.

The practical harm is not SEO alone. `/.env`, `/PROVENANCE.md`, `/upload-manifest.json` and
`/RELEASE-RECEIPT.json` all answered `200 OK` with `text/html`, so any availability or link checker
would report them as present. (Nothing sensitive was actually served: the response body was the
homepage, the deploy directory holds only the 14 expected files, no secret string appeared in any
response, and `/../.env` and `/%2e%2e/.env` both returned `400`.)

**Fix:** added `404.html` to the deploy root. Cloudflare Pages serves it for unmatched paths with a
real `404` status and `noindex`. The page is house-styled and carries the identity footer
(CIS ABN 42 689 181 208), plus links to the tear sheet and the Monolith Paper.

**Verified:** 20-route baseline captured before the change and re-probed after — `0` routes changed.
Unknown paths (`/nope-does-not-exist`, `/.env`, `/PROVENANCE.md`, `/upload-manifest.json`,
`/random/deep/x`) now all return `404` and no longer serve the homepage. Real files (`/tearsheet/`,
`/monolith-paper/`, `/privacy/`, `/optin/`, the profile PDF and all `_pbi/` assets) are unchanged.

> Note for the next change here: the deploy is not buildless in the sense of being safe to upload
> blindly. Cloudflare Pages treats a root `404.html` as the not-found handler and treats single-file
> `.html` siblings as clean-URL rewrites; `_redirects` and `_headers` would do the same. Anything
> added to the deploy root becomes public — the 14→15 file manifest is the thing to diff, not the
> directory listing of the source repo.


## Two apex-host details worth knowing (verified 24 Oct 2026)

**1. Unknown paths are handled, not dropped.** `pitch.black.industries/<anything-unknown>` returns
`404` with the 3763-byte custom 404 page (heading, identity footer, recovery links to both
documents). The apex behaves differently by design: any apex path outside the exception set
(`/optin`, `/privacy`, `/terms`, `/tearsheet`, `/tearsheet/`) is caught by the zone redirect and
`301`s to `https://pitch.black.industries/` with the path dropped. So
`black.industries/tearsheet/some-typo` lands on the pitch homepage rather than a 404 — acceptable
(the visitor reaches a real page), but it is a redirect, not an error, and a link checker will see
a 301.

**2. `/404.html` itself is not directly addressable.** Cloudflare Pages treats the root `404.html`
as the not-found handler and does not serve it as a page: requesting `/404.html` returns
`308 -> /404`. That is expected, not a break — do not "fix" it by renaming the file.

> **Measurement bug to avoid, because it produced a wrong verdict here.** The first ad-hoc prober
> used for this check returned `b""` inside its `except HTTPError` branch instead of calling
> `e.read()`. urllib's `HTTPError` *is* a response object, so that pattern reports **0 bytes for
> every 404/403/5xx** — and a correctly-serving custom 404 page was briefly reported as a blank
> page. The fix is one line (`body = e.read()`) and a reusable, correct prober now lives at
> `work/tearsheet-20261024/probe.py`. Rule: never report a status-code observation as a
> body/content observation; read the body, whatever the status.


## CRITICAL: the Theia radiology figures must never be published (evidence found 24 Oct 2026)

The earlier local search for the Theia claim evidence **wrongly concluded "nothing exists"** because it
covered too few roots. A full scoped sweep found the audit pack at:

```
C:/Hecate-Umbra/benchmarks/RADIOLOGY-45-AUDIT-20260929/     (and the duplicate at benchmarks/athena_v13/)
```

What it establishes, and why it forbids the figures:

- `UMBRA-DS-20260924/VOID-DO-NOT-CITE.md` — **Rio's order, 25 September 2026**: *"Every result in this
  folder is invalid. No lane may cite any number from it."* Reason given: every Umbra/Athena arm ran
  with an unapproved casual Crossroads SOUL, and the item header discouraged re-research (Athena made
  39 tool calls over 46 items = 2.4% of required research).
- `AUDIT.md` STATUS line: *"PROVISIONAL, INTERNAL ... Nothing here goes into a paper, pitch or site
  until a clean full 45-item rerun exists."*
- `0.964`, `LUNA16` and `94.8` appear **nowhere** in the pack. The CheXpert/LUNA16 hits in the pack are
  only *model reasoning text* about public datasets (CheXNet/CheXpert/MIMIC-CXR/Radiopaedia), not
  Theia benchmark results. The pack's own audits are 45-item accuracy on a different set
  (Athena-on-Opus 40/45 provisional, stock Opus 35/45, Astra 29/45, Harrison 25/45), and its own
  McNemar analysis calls Athena-vs-stock-Opus p=0.27 "NOT significant".

**Action taken:** the tear sheet and the Monolith Paper now state that clinical benchmark results are
under internal audit and not published, with the explicit sentence "No radiology performance figure is
claimed here." The strings `0.964`, `94.8`, `LUNA16`, `CheXpert` and `Springer Nature accepted` are
**absent from both published pages** — verified on the live sites, both hosts.

**Rule for this repo: no number from `RADIOLOGY-45-AUDIT-20260929` may appear on a public page.** The
one legitimate direction is the one AUDIT.md §"What would make it publishable" already names: a clean
full 45-item rerun with the correct SOUL on every item, a banned-domain filter, matched attempts and a
prereg hash-frozen before item 1.


## The benchmark table does not match its own cited audit (found 24 Oct 2026)

The tear sheet and Monolith Paper present an 8-row benchmark table (HLE, LiveBench, HumanEval,
GPQA Diamond, Hoeflin Mega, production scale) with totals of **356 questions** and **US$5.80**, and
ratios of **251.6x-377.4x** on HLE. The audit package those figures cite is held locally at
`C:/Hecate-Umbra/proof/v3_audit_2026-07-27/` (duplicate under `vanguard/`), and it records a
**narrower** result:

| | Published on the pages | `v3_audit_2026-07-27` |
|---|---|---|
| Total spend | US$5.80, 356 questions | **$2.28** across 2 arms (+1 pending) |
| HLE advantage | 251.6x-377.4x | **4.44x** (auto-grader) to **6.67x** (human regrade) |
| HLE framing | 20.0% / 30.0% | identical scores, but the audit pre-registered a 15% threshold and the **auto-grader scored 13.33%**, a MISS |
| GPQA Diamond | full row, 29.2x | **excluded by operator instruction** — "COMPLETE BENCHMARK TABLE (excluding GPQA Diamond per operator instruction)" |
| Hoeflin Mega | full row | not in the audit table |
| HumanEval 100% | 82.8x cheaper | flagged a *subset* run "same caveats (GLM, compact)" |

The audit's own devil's advocate adds: HLE no-tools is "a footgun benchmark" where Opus 5 is weak by
design; N=30 gives a CI of +-7-8 pts; ~16% of HLE failures were truncation artifacts at
max_tokens=4096; and the LiveBench 50-q is a curated sample, not the official feed.

**Action taken:** both pages now carry a `Provenance` footnote stating that the local audit records
$2.28 and 4.44x-6.67x, excludes GPQA Diamond by operator instruction, and does not reproduce the
356-question / US$5.80 / GPQA / Hoeflin rows — describing those as the operator's figures pending
reconciliation. The numbers were **not silently deleted** (they may come from a later audit this
machine does not hold) and were **not left unqualified**.

**To reconcile properly, one of:** (a) point at the audit that produced 356 / $5.80 / GPQA / Hoeflin;
(b) replace the table with the `v3_audit_2026-07-27` numbers ($2.28, 4.44x-6.67x, GPQA omitted);
or (c) run a fresh audit under the audit's own §"What would make it publishable" conditions. Until
one of those happens the table is marked. Related holds already recorded here: the Theia radiology
figures (`RADIOLOGY-45-AUDIT-20260929/VOID-DO-NOT-CITE.md`).
