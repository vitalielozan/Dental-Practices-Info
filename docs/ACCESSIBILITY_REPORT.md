# Accessibility report

The engineering target is [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). The review includes visible and unobscured focus, reflow, labels, status messages, accessible authentication and the 24 CSS pixel minimum target size with its specified exceptions.

## Test tool

Use the development-only Deque `axe-core@4.14.1` engine from Playwright Chromium via the browser bundle. The npm registry declares Node >=4 and the engine runs in the browser independently of React. This project uses Node 26 and Playwright 1.65.1. The direct dependency has no Playwright peer requirement and needs no adapter or production code. Playwright documents the same engine via its optional adapter. [Deque engine](https://github.com/dequelabs/axe-core) · [Playwright accessibility testing](https://playwright.dev/docs/accessibility-testing)

## Findings and changes

- The baseline run flagged `label-content-name-mismatch` on all 26 scans. The visible language code and the dashboard account initials were absent from the accessible name. The language switcher now uses its visible code together with localized accessible text. The account trigger includes the displayed initials.
- Synthetic dashboard coverage with populated data exposed `definition-list` in the metric tiles. Each decorative icon now sits inside the term. The workspace account menu uses ordinary text for the account name.
- The main landmark receives focus after in-app route changes. Public mobile navigation restores focus on Escape or when closing the current route. Existing dashboard navigation, opening-hours dialogs, the appointment fragment and the skip link keep their keyboard behavior. Missing practice profiles expose a heading and announce the retrieval error.
- The UI retains native input labels, password-manager compatible fields, visible focus, textual status labels and reduced-motion behavior. Chromium checks cover reflow at twice the root font size and the mobile menu target's minimum dimension.

## Test evidence and remaining verification

`npm.cmd run test:a11y --prefix frontend` runs 26 axe scans across German and English. Coverage includes home, search, an active practice, login, registration, forgot and reset password, both dashboards, settings and both appointment views. A dark-theme search scan runs at 360 CSS pixels in each language. Two further checks cover keyboard route navigation and enlarged text. Fixtures, cookies and reset flows use isolated loopback data.

The focused local run passed all 28 cases. The final axe observations reported zero violations for the configured WCAG tags in the scanned states.

Automation covers a subset of WCAG 2.2 AA. Open manual work includes screen-reader navigation and announcements, physical mobile devices, browser zoom and focus/target review across the full route and dialog inventory. Firefox and WebKit remain untested. No conformance determination follows from the axe results.
