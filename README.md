# Workstation Package Console

Operator-facing mock console for viewing MES 10 / MES 11 packages, scanning ICN labels, and requesting package actions. Static HTML, CSS, and ES modules; no runtime dependencies or build step. All data is synthetic.

## Run and test

Requirements: Node.js 20+ (tested on 20.20.2), and Chrome or Edge installed for the browser tests. Set `CHROME_PATH` if the browser is in a non-standard location.

```bash
npm install
npm start
```

Open <http://127.0.0.1:4173>. To use another port: `PORT=8080 npm start` (PowerShell: `$env:PORT=8080; npm start`). The app must be served over HTTP because it uses ES modules; opening `index.html` directly via `file://` will not work.

```bash
npm test          # 7 unit tests + 6 real-browser tests
npm run test:unit
npm run test:e2e
```

Key files: `index.html`, `src/packages.js` (synthetic data + scan validation), `src/app.js` (rendering + interactions), `src/styles.css`, `scripts/serve.mjs` (zero-dependency static server), `tests/`.

## Discovery note

Full pre-implementation note: [`docs/discovery-note.md`](docs/discovery-note.md).

- **Understand:** MES 10 / MES 11 package cards from synthetic data; 4 cards per row at 1920 × 1080 with consistent card sizing, reflow and vertical scrolling; Enter on a non-empty scan input shows the entered value in a popup; empty input must not; Scan Label focuses the input; Create Package and Scan Layer each open an independent action popup; no real MES integration.
- **Prioritized clarification questions:** (1) Are duplicate Package ICNs expected, and how are they distinguished? (2) What should the action popups collect or confirm in production? (3) Should scanning validate/lookup/select a package or only capture text? (4) What state should reset when switching MES? (5) What loading, empty, stale, and error states are required once data comes from an API?
- **First deliverable:** MES switch, complete responsive card grid for both MES options, scan focus/capture/validation/popup behavior, two independent action popups, automated tests, and README.
- **Deferred:** live API/MES integration, persistence, auth, real actions, package selection/filtering/sorting, and production data states.

## Assumptions

- MES 10 mirrors the reference card values and order (9 cards, including the repeated ICN `0506322`); a unique internal `id` distinguishes cards. MES 11 uses a separate 8-card synthetic set.
- Only MES 10 and MES 11 are supported. The active MES is shown in the heading; a visible two-option switch replaces the reference `Change` button for one-click discoverability.
- Scanned input is trimmed. Any non-empty value is accepted and echoed; no format or MES lookup is implied. Empty/whitespace-only input is rejected with an inline error and does not open a popup.
- Closing the scan-result popup clears the input and returns focus to it, ready for the next keyboard/scanner entry. `Scan Label` focuses and selects the input, so the next scan overwrites the previous value.
- Cards are read-only. Switching MES replaces the cards only; no card selection or in-progress state exists.
- Target is current evergreen desktop browsers; mobile-width reflow is included for resilience, not as a primary workstation target.

## Delivered / deferred scope

**Delivered**

- MES 10 / MES 11 selector with `aria-pressed` state, MES-specific mock cards, and package count.
- Card data: Package ICN, Production Run ID, Current Layer, grade, layer code/value, OPEN/CLOSED status. Clear text and colour treatments; colour is not the only status cue.
- Responsive CSS grid: 4 columns at ≥1200 px, 3 at 900–1199 px, 2 at 660–899 px, 1 at ≤659 px; natural page scrolling with no inner scroll trap.
- Scan input (autofocus on load): Enter opens a popup with the trimmed value; empty/whitespace input shows an inline `role="alert"` error and keeps focus; typing clears the error.
- `Scan Label` focuses/selects input. `Create Package` and `Scan Layer` open separate `<dialog>` popups that explicitly state no creation/transaction occurred.
- Native dialog behavior: `Close` button, Escape, and backdrop click close; focus returns to the opener. Reduced-motion support.
- Zero-dependency static server, unit tests, real-Chrome browser tests, and documentation.

**Deferred**

- Live MES/API integration, workstation identity, authentication, persistence, and audit trail.
- Actual package creation, layer transactions, label lookup, card selection/details, filtering, sorting, and search.
- Loading, empty, stale-data, retry, offline, and server-error UX beyond the defensive empty state.
- Localisation, configurable MES data, and a deployed multi-workstation backend.

## Key decisions

- **Vanilla static app:** smallest runnable footprint; no framework or build tooling to install or maintain. Data/validation live in `src/packages.js`, separate from DOM code, so an API repository can replace them later.
- **Three independent native `<dialog>` elements:** one each for scan result, Create Package, and Scan Layer. This directly models “independent popups”, gives built-in modal focus handling/Escape, and avoids shared state between unrelated actions.
- **Explicit grid columns:** a small number of media queries guarantees the required 4-card row at 1920 × 1080 and predictable reflow. Cards stretch equally within grid rows and have consistent dimensions when content is comparable.
- **DOM construction with `textContent`:** card values are inserted as text (no HTML injection), and duplicate ICNs are keyed by internal IDs rather than ICN.
- **Visible MES switch:** the reference’s `Change` control implies an extra step. Exposing both options keeps current selection and available choices visible; the heading repeats the active MES.
- **Native browser tests:** `playwright-core` drives the locally installed Chrome/Edge, so no browser download is required. Tests cover user-visible behavior and layout, not only helper functions.

## Validation evidence

Reproduce with `npm install` then `npm test`. Result on 14 Dec 2026, Windows, Node v20.20.2, headless installed Chrome: **13 passed, 0 failed** (7 unit, 6 browser; ~3.2 s).

| Requirement / risk | Evidence | Result |
| --- | --- | --- |
| MES 10 reference values, 9 cards, 4 equal columns at 1920 × 1080, no horizontal overflow | Browser: “renders MES 10 from the reference as four equal columns at 1920 x 1080”; unit: reference key values | Pass |
| MES 11 selection replaces cards and updates pressed/heading/count state | Browser: “switches between MES 10 and MES 11 package lists”; unit: separate MES 11 data set | Pass |
| Reflow and vertical scrolling | Browser: 3 columns at 1024, 2 at 768, 1 at 390; no horizontal overflow; page scrolls at 390 × 480 | Pass |
| Scan Label focuses input and opens no popup | Browser: “Scan Label focuses the scan input and does not open a popup” | Pass |
| Enter shows entered value; empty/whitespace does not; error and close/Escape cleanup | Browser: “shows the entered label on Enter and ignores empty or whitespace input”; unit: scan validation | Pass |
| Create Package and Scan Layer independent popups, action wording, focus return | Browser: “opens independent Create Package and Scan Layer popups…” | Pass |
| Data completeness and internal consistency | Unit: MES options, validation, package record invariants (IDs, ICNs, runs, grades, layers, status) | Pass |

**Manual/visual checks:** full-page screenshots were captured in headless Chrome and reviewed at 1920 × 1080 (MES 10 and MES 11), 768 × 900, and 390 × 844, plus the scan-result dialog. MES 10 values/order match the reference, cards reflow cleanly, and no clipping or overlap was observed.

**Reproducible manual check (2 minutes):**

1. `npm start`, open at 1920 × 1080: confirm 4 cards in the first row, 9 cards in MES 10; click MES 11 and confirm 8 different cards.
2. Click Scan Label, press Enter with an empty field: error appears, no popup. Type `0506841`, press Enter: popup shows `0506841`. Close: input is empty and focused. Repeat with spaces only: no popup.
3. Click Create Package, close; click Scan Layer, close; confirm each shows its own request message and no package/layer is created.
4. Resize to 1024, 768, and 390 px wide: confirm 3, 2, and 1 columns and page scrolling.

**Known limitations**

- Mock behavior only: no MES lookup, creation, layer transaction, persistence, or real validation. Any non-empty scan value is accepted.
- MES 10 deliberately shows three visually identical `0506322` cards from the reference; operators could not distinguish them without extra data. This is recorded as clarification question 1.
- No automated accessibility audit (for example axe) was run; semantics, labels, focus handling, contrast, and keyboard behaviour were checked manually and through tests.
- Browser tests require a local Chrome/Edge executable and were run on Windows; no CI pipeline is included.
- Only one server session is stateless per page load; refreshing resets to MES 10 and clears input.

## Risks

- **Unconfirmed customer decisions:** duplicate ICN handling, scan semantics, action-popup content, and MES-switch reset behavior could change flows or data needs.
- **Mock-to-real data gap:** real MES payloads may have different types, nulls, extra/missing packages, longer identifiers, or pagination; schema validation and error states are needed before integration.
- **Duplicate identifiers:** using ICN as a unique key in a future API/UI would collide; real package identity/location must be confirmed.
- **Concurrency and audit:** real package/layer actions across workstations require server-side validation, idempotency, optimistic locking, and audit history; a local popup is not sufficient.
- **Accessibility/browser scope:** native `<dialog>` and modern CSS assume evergreen browsers; older embedded workstation browsers may need testing or a fallback.
- **Test environment:** browser tests depend on a local Chromium executable; CI should pin a browser image or install one explicitly.

## Future design: shared API and more workstations

Sketch (not built):

```text
Workstation browser (this UI)
   | HTTPS/JSON, session auth, workstation ID
   v
Stateless static frontend + API/BFF
   |-- package read model / cache <--- MES adapter(s) ---> MES 10 / MES 11 services
   |-- action endpoints (create package, layer transaction) with idempotency keys
   |-- audit log, metrics, structured logs
   `-- SSE/WebSocket updates so other workstations see package changes
```

- **Data seam first:** replace `getPackagesForMes` with an async repository using `fetch` and `AbortController`; keep the card renderer. Add loading skeletons, empty, error/retry, last-updated, and refresh states so slow/unavailable MES does not look like “no packages”.
- **Contract and identity:** versioned API DTOs validated at the boundary; package IDs (not ICN) as keys; server-side mapping to synthetic or real MES; pagination or virtualisation if card counts grow beyond a few dozen.
- **Real actions:** endpoints for package creation and layer requests with auth, server validation, idempotency keys, pending/disabled UI, confirmation, and audit entries. For layer concurrency, use optimistic locking/version checks and surface conflicts to the operator.
- **Multi-workstation scale:** stateless frontend served statically/CDN; load-balanced API; shared cache keyed by MES/workstation; SSE/WebSocket invalidation or polling; workstation identity from config/login rather than browser storage of business state. Keep secrets and MES credentials server-side only.
- **Operations and testing:** containerised CI running unit, browser, and API-contract tests; staging against a fake MES adapter; health checks, metrics, central logs, rate limits, feature flags, and role-based access. TLS, CSRF protection, and input validation are required before exposing actions.

## Actual effort by activity

Approximate active effort for this assisted implementation pass (target was up to 3 hours):

| Activity | Effort |
| --- | --- |
| Discovery, requirement extraction, discovery note and assumptions | 5 min |
| Mock data, HTML structure, CSS layout, interactions | 10 min |
| Automated tests, browser runs, test-fix cycle | 7 min |
| Visual review at four viewports plus dialog | 3 min |
| README, validation notes, risks, future design, AI note | 5 min |
| **Total** | **~30 min** |

## AI usage note

- **Tools:** AI coding assistant (OpenCode with DeepSeek model) was used to extract requirements from the supplied docx, draft the discovery note, implement the app/tests/docs, and run/interpret checks. No private prompts or credentials are included.
- **Meaningful example and check:** The AI drafted the scan browser test assuming the input was already cleared as soon as Escape hid the dialog. The first test run failed (12/13) with the old value still in the input. Investigation showed Chrome removes the dialog’s visibility before its queued native `close` event runs the cleanup handler. I verified the app behavior was correct (cleanup runs on `close`, the intended event), updated the test to wait for the close-handler side effect, and reran: 13/13 passed. I also reviewed generated screenshots at desktop, tablet, and mobile widths and compared MES 10 cards against the reference values before finalising.
