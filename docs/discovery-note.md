# Discovery note

Recorded before implementation.

## What I understand

- Build a workstation package console for operators. It is a browser UI using synthetic data; no live MES or backend integration is required.
- Operators select **MES 10** or **MES 11** and see that MES's package cards.
- At **1920 × 1080**, the package grid shows up to **four cards per row**. Cards stay consistent in size where space allows, reflow on narrower screens, and the page can scroll vertically.
- The card data visible in the reference is: Package ICN, Production Run ID, Current Layer, a grade (for example QP247/QP245), a layer code and layer value (for example K / 54), and OPEN/CLOSED status.
- Operators can type or scan an ICN label in the scan input. Pressing **Enter** shows the entered value in a popup. Empty input must **not** open the popup.
- **Scan Label** focuses the scan input only.
- **Create Package** and **Scan Layer** each open their own popup indicating the requested action. No package is created and no layer transaction is performed.
- The reference screen is a visual guide; operator usability and behavior take priority over pixel-perfect matching.

## Prioritized clarification questions

1. **Duplicate Package ICNs:** The reference shows `0506322` three times in MES 10. Are duplicate ICNs expected in real data, and how should operators distinguish those cards? (First version keeps the reference values as synthetic data and assigns a unique internal card key.)
2. **Action follow-up:** In a production version, what fields, confirmations, or package context should the Create Package and Scan Layer popups collect?
3. **Scan meaning:** Should a scanned ICN be validated against the active MES packages, select/filter a card, or only be captured? (First version only echoes the entered value, as stated in the requirements.)
4. **MES switch behavior:** When switching MES, should any package selection, scan value, or in-progress action be cleared or carried over? (First version renders the selected MES's cards and does not carry scan input between MES views.)
5. **Live data states:** When mock data is replaced by an API, what loading, empty, stale-data, retry, and error states should operators see?

## Working assumptions

- Two MES options are supported: `MES 10` and `MES 11`. Each has its own static mock list.
- The active MES is shown in the workstation heading. A visible two-option switch replaces the reference's `Change` button so both choices are discoverable in one click.
- A scanned value is trimmed before display. Any non-empty value is accepted in this mock version; no format validation or lookup is implied.
- Closing the scan-result popup clears the input and returns focus to it, ready for the next keyboard/scanner entry.
- Card status is part of the mock data. Cards are read-only; selecting or opening a package is not in the stated requirements.
- Dialogs are native browser `<dialog>` elements for built-in Escape handling, focus behavior, and modal semantics.
- The app targets current evergreen desktop browsers, with responsive behavior down to a narrow mobile-width viewport for reflow.

## First deliverable

A runnable static web app with:

- MES 10 / MES 11 switch and MES-specific mock cards.
- Responsive 4 → 3 → 2 → 1 column package grid and natural vertical scrolling.
- Scan input with Enter-to-open popup, empty-input guard, and inline error message.
- Scan Label focus behavior.
- Separate Create Package and Scan Layer action popups.
- Automated pure-logic tests plus browser tests in real Chrome, and a concise README with validation evidence.

## Deliberately deferred

- Live MES/API integration, persistence, authentication, and workstation identity.
- Package creation, layer transactions, label lookup, card selection, filtering, sorting, or search.
- Operator confirmation/audit flows, offline handling, and localization.
- Backend-code structure for multi-workstation deployment (design notes only in README).
