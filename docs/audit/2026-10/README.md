# Audit harness and finding format (2026-10)

Headless Chrome (Playwright, already a dev dependency) against a static dev build. All code is in `tools/audit/`. Never open a visible window.

## Presets (verified, `node tools/audit/verify.mjs`)
- `fresh`: new character, level 2-3, tutorials ON (a Risk Policy tutorial overlay covers combat; nav clicks are blocked until you call `g.skipTutorials()`). Only Combat, Journal, Menu-level items; Bestiary shown locked.
- `early`: level 12-13, few features (Combat, Journal, Bestiary, Item Sets), gear mostly common/uncommon.
- `unlocked`: level 13 with every nav item unlocked (Combat, Journal, Skills, Bestiary, Item Sets, Research Bank, Smithing, Relics, Prestige).
- `late`: level 420, 2 reforges, populated skills, relics (all 12+ at level 460+, slot 1 empty), research, prestige, sets, 8.2M gold. Combat enemies there show "Level 1" (a quirk of the generated state, not a finding unless reproduced from a real save).
Tutorials are skipped for all but `fresh`. Regenerate with `node tools/audit/make-states.mjs [name]` (about 50 s).

## Use (from the repo root)
1. Build once (about 1 min; dev build because the tools need `window.ng`):
   `npx ng build --configuration development --output-path tools/audit/out/dist`
   (Differs from players: `#/dev` route, "Fast (dev)" toggle, unminified, dev checks.) Rebuild after source changes.
2. Server: `openGame` starts its own server and stops it on `g.close()`. For manual use:
   `node "$LOCALAPPDATA/jarvis/app/scripts/hidden-launch.mjs" -- node tools/audit/serve.mjs --port 4300` prints the pid; stop with `node "$LOCALAPPDATA/jarvis/app/scripts/hidden-launch.mjs" --stop <pid>`. Stop only pids you started.
3. Driver: write a scratch script in `tools/audit/out/<area>/drive.mjs` (git-ignored):
   ```js
   import { openGame } from '../../lib.mjs';
   const g = await openGame({ state: 'late', viewport: '1366x768', outDir: 'tools/audit/out/<area>' });
   try {
     await g.goto('skills');            // header nav: home journal skills bestiary sets research smithing relics prestige
     await g.shot('skills-late');       // g.shot(name, {full:true}) or {selector:'app-skills'}
     await g.resize('1920x1080'); await g.shot('skills-1920');   // also '1280x720', 'narrow' (400x800)
     await g.page.getByRole('button', { name: /Equip/ }).first().click();   // any Playwright interaction via g.page
     console.log(g.consoleErrors());     // console errors/exceptions seen so far
   } finally { await g.close(); }        // ALWAYS close (kills browser and server)
   ```
   Other helpers: `g.setFast(true)` (5x), `g.setSpeed(n)`, `g.skipTutorials()`, `g.unlockAll()`, `g.ev(expr)` (page evaluate; `window.ng.getComponent(el)` reaches components/services), `g.level()`, `g.phase()`, `g.navLabels()`. Options: `state` (`null` = empty storage, picks class 0), `fast`, `enter`, `dist`. Run: `node tools/audit/out/<area>/drive.mjs`. One browser at a time.
4. Raw shots go to `tools/audit/out/` (git-ignored). Copy only cited shots to `docs/audit/2026-10/shots/<area>/`, as compressed PNG (or JPG) at 1366x768, keeping each area under about 5 MB. Cite the path in Evidence.

## Finding format
Each audit file starts with a header block, then findings, then "Not covered":
```
# <Title>
- Scope: ...
- Method: ... (state what was run or only read)
- Base commit: <sha>
- Counts: P0 n, P1 n, P2 n, P3 n (N findings).

## Findings

### <AREA>-<n> Title
- Severity: P0-P3 (reason in a few words)
- Category: functionality | ux | ui | clarity | clutter | art | a11y | perf | code | copy
- Evidence: file:line or shot path, plus steps to reproduce
- Suggestion: ...
- Size: S | M | L
- Owner question: no | yes: <the options>

## Not covered
```
Severity: P0 data loss, crash, or blocks play. P1 broken feature or major confusion. P2 clear defect or friction. P3 polish.
Owner question is yes for game-feel or design choices; the lane lists options and does not decide. Mark a finding "known (overhaul audit)" if docs/overhaul/audit already lists it and "fixed since" if it no longer reproduces. End every file with `## Not covered` listing what was not checked.
