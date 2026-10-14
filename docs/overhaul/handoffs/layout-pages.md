# Lane P3 layout-pages handoff

## Built
- Header: one fixed 64px row (nowrap). Nav is icon-only with title tooltips below 1600px wide, icon + label above. Level item hides under 1400px. Next-goal chip: 13px, text-primary on bg-tertiary (>4.5:1), one line, ellipsis, `title` holds the full text. Badges are absolute (no layout shift).
- Pages (Bestiary, Sets, Research, Journal, Skills, Relics, Prestige, Smithing): each `:host` is `height: var(--page-h, calc(100vh - 96px))` (64 header + 32 `.columns` padding), `overflow: hidden`. Scroll only inside panels: bestiary `.zones-scroll`, sets/research `.card-body`, journal active panel (bounties/achievements/records), skills `.skill-list`, relics/prestige/smithing page root. Journal text 12-13px, bars visible.
- e2e: `E2E_PORT` override in config (default 4500; I used 4510). Added `unlockAll` (sets level 80 via debug API), Relics/Prestige/Smithing no-scroll tests, and a long-text test (280-char bounty injected, asserts one line, ellipsis, title, on screen, Journal card in viewport with bar).
- Header CSS trimmed (dead rules) to stay under the 6 kB error budget.
- Screenshots: `.claude/worktrees/p3-shots/{journal-1366,bestiary-1280,header-1280}.png`.

## Issues (P2 dependency)
- Every remaining no-scroll failure is the app shell, not my pages: `.columns` is `min-height` + the left stats/inventory column is content-height (654px at 1280x720, more at level 80), so the document is 750 (1280x720), 773 (level 80 at 768 and 720) tall. Pages themselves are fixed height and scroll internally. P2's `100vh - header` overflow:hidden content area fixes this. `--page-h` can override my `calc(100vh - 96px)` once P2 sets `height: 100%` contract.
- Header `.header-container` selector is shared with REGIONS; unchanged.

## Test state (E2E_PORT=4510)
- 1920x1080: all 8 page tests, quest, long-text PASS.
- 1366x768: Journal, Bestiary, Skills, Sets, Research, quest, long-text PASS; Relics/Prestige/Smithing FAIL (773 vs 768, sidebar at level 80).
- 1280x720: quest PASS; all page tests and long-text (page scroll assertion) FAIL on the sidebar height above.
- `ng test` 1298 SUCCESS; `ng build` ok (warnings only).
- Combat-screen tests not run (P2's).

## Files touched outside my paths
- None (config port override is in `e2e/`).
