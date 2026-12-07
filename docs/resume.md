# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only via run_gate in a slot worktree whose node_modules match the commit (gate does not install).

## w25 on master (1a425bc, gate 9f9649d8 EXIT 0 at 94e6745); w26 in progress, 2026-12-07. START HERE

- **Main: master = 1a425bc** (w25 fast-forwarded on approval; gate 9f9649d8 EXIT 0 at 94e6745 covers it: later commits are board/resume only). Pushed by the station.
- **Wave branch: wave/w25, gated tip 94e6745: gate 9f9649d8 EXIT 0** (run in slot-5, detached). Review rev_600b77220a87: block, score 87; its one major finding fixed by fu-116; 4 minors filed as fu-117 (w26). Docs/board/resume commits after 94e6745 keep the gate.
- **w25 tasks, all done:** dc-1, dc-2, dc-3 (partial run 1: 16 of 40 results; the other 24 run in fu-109, Jarvis), dc-4, dc-5, dc-6 (off_tome.webp deleted), dc-7, dc-8, fu-100, fu-101 (coverage floor 83/72/80/85; LATE_* karma args), fu-102, fu-103, fu-104, fu-105 (no change), fu-106 (BROWSER.md + UI walk docs/handoffs/w25-ui-walk.md), fu-107, fu-116 (review fix). fu-112 folded into dc-3.
- **Next:** on "merge approved for w25": fast_forward w25; record gate 9f9649d8 EXIT 0 at 94e6745 for master; board (w25 done), report wave-done. Then cut wave/w26 from wave/w25 (fu-108 parked on the lockfile guard fix; dc-9 after fu-108; dc-10, dc-11, fu-109, fu-110, fu-111, fu-117). Then w27 (UI: fu-113, fu-114, fu-115; walk at 1366x768 and 1920x1080 plus critique on its merge card).
- **Not run on w25:** the dev and production builds (every try refused by the lag hold); the 1366 rerun of the Research/Bestiary tutorials (Playwright's Chromium path refused by the file guard).
- **Slots:** slot-2 wave/w25 merge slot: its node_modules are a stale Angular 14 / TS 4.7 install, so never gate there (gate 7c8bc38b EXIT 127 was that). slot-3 held dirty for fu-108 (w25/fu-108, uncommitted plain audit-fix lockfile; do not restore). slot-4 w25/fu-116, slot-5 detached at 94e6745, slot-6 w25/dc-3: Angular 22 installs. slot-1 w25/dc-6, no node_modules.
- **Leftover processes:** none known. Scratch branches check/w25-all, -2, -3: never merge.
- **Carry:** w16-fix-check parked (check/w16-fix-check 31b368d kept); fu-97-a22-wip parked (check/fu-97-a22-wip a0761d0 kept); w22/fu-95 1b9e57a kept. Branch deletes are the owner's call.
