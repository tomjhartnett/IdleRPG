# Performance audit
- Scope: production bundle and build warnings, load time, CPU per tick (1x/5x), memory growth, save size and time, change detection, first-view assets.
- Method: RAN `npx ng build --stats-json` (prod, 32 s); Playwright headless Chrome against the prod dist (load, 3 runs each, median) and the dev build (CPU, memory, save: they need `window.ng`), CDP `Performance.getMetrics`, `late` preset. Machine otherwise idle. Code READ for change detection, timers and hidden-tab handling. Scratch scripts in tools/audit/out/perf/ (git-ignored): load.mjs, cpu.mjs, mem.mjs plus the .json results.
- Base commit: 583379c (wave/w4).
- Counts: P0 0, P1 0, P2 3, P3 2 (5 findings).
- Linked, not repeated: CODEUI-3/4/5/6 in code-ui.md (no OnPush, template calls, no trackBy, budgets), CORE-16 in code-core.md (run history unbounded), art.md for the asset inventory.

## Numbers
- Bundle (prod): main 894.5 kB raw / 244.1 kB gzip, polyfills 33.9 / 12.0, runtime 1.1, styles 79.6 / 10.8. Initial total 985 kB raw (budget 500 kB, over by 485 kB, known); about 267 kB gzip. No lazy chunks: everything is in main.
- Build warnings: 1 bundle budget, 19 component CSS over 2 kB (CODEUI-6), several "part of the TypeScript compilation but unused" files (PERF-5).
- Load (prod dist on localhost, uncompressed, fresh browser, median of 3; load.json):

| State | slot screen | header after Enter | DCL | load event | FCP | requests (local+ext) | local bytes | external bytes |
|---|---|---|---|---|---|---|---|---|
| empty storage | 302 ms | 663 ms | 156 ms | 257 ms | 468 ms | 33+3 | 1.25 MB | 183 kB |
| late preset | 284 ms | 572 ms | 147 ms | 252 ms | 388 ms | 29+2 | 1.21 MB | 166 kB |

  LCP was not reported by headless Chrome (observer empty), so not measured. The local server sends no compression; a host that gzips would cut about 1.2 MB to about 0.4 MB. External = Google Fonts (Roboto, Material Icons woff2) from fonts.gstatic.com.
- CPU, late preset, dev build, 30 s windows (cpu.json). Main-thread TaskDuration per real second: 1x 242 ms (script 29, layout 45, style 20); 5x 400 ms (script 41, layout 82, style 43). Per 100 ms loop tick (300 ticks per 30 s at both speeds: the loop is a fixed 100 ms interval and speed only scales game time): 24 ms at 1x, 40 ms at 5x. DOM nodes 1304 (1x) and 2766 (5x). The dev build is slower than prod for script; layout and style are not.
- Memory, late preset, 5x, 5 min, 30 s samples (mem.json): after forced GC the heap went 8.9 to 10.2 MB, slope +0.10 MB/min, flat after the first 2 minutes; raw heap sawtooths 10-14 MB (slope -0.7 MB/min, noise); nodes 916 to 934 (+0.9/min); listeners flat at 184; localStorage flat at 33.9 kB. No leak seen in 5 min. Phase ended "recovering", level 420, no console errors.
- Save: `late` save is 17.2 kB, stored twice (save + backup) = 34 kB; early/unlocked 10.1 kB, fresh 5.3 kB. Largest parts of late: player 9.1 kB, setVault 2.0, retention 1.7, relics 1.6, runHistory 0.4. `gameSave.save()` median 0.7 ms (max 1 ms), `load()` median 0.3 ms. Autosave: `app.component.ts:161` every 60 s calls `requestSaveCurrentSlot` (throttled to one write per 5 s, game-save.service.ts:431), plus triggers at `app.component.ts:97,128` and `flush()` on beforeunload.
- Assets: 527 files in dist/assets. First view loads about 180-217 kB of art; largest are 20-30 kB webp (hero_mage 25.6 kB, hero_warrior 22.0, crt_wild_boar 21.2). Biggest files in the folder are 28-30 kB (creatures, `.jfif` skill art). Nothing heavy on first view; main.js is 72% of transferred bytes.
- Hidden tab (code only): the 100 ms `setInterval` loop (combat-manager.service.ts:245) is throttled by the browser to about 1 s when hidden; catch-up per tick is clamped to `MAX_CATCHUP_REAL_SECONDS` = 60 (:34,:272); offline-progress.service.ts:228 records hidden time and awards it on return past `HIDDEN_CLAIM_MS`. Hidden play is cheap and consistent.

## Findings

### PERF-1 Single 985 kB initial bundle, no lazy routes
- Severity: P2 (485 kB over the 500 kB budget, 15 kB from the 1 MB error limit; known in CODEUI-6)
- Category: perf
- Evidence: `npx ng build` output has only main/polyfills/runtime/styles, no lazy chunk; main 894 kB (244 kB gzip). The stats JSON has no module list (webpack stats without `modules`), so a per-package breakdown was not done.
- Suggestion: lazy-load rarely used pages (dev-page, prestige, relics, smithing, journal, research) with `loadComponent`; check the dev page and its data are not in the prod bundle; re-measure with module stats enabled.
- Size: M
- Owner question: yes: raise the warn budget to 1 MB and keep one bundle, or lazy-load the late-game pages (smaller first load, short delay at first visit to each page).

### PERF-2 Main thread busy 24% at 1x and 40% at 5x while script is only 3-4%
- Severity: P2 (battery and low-end devices; an idle game stays open for hours)
- Category: perf
- Evidence: cpu.json: TaskDuration 242 ms/s at 1x and 400 ms/s at 5x; ScriptDuration 29 and 41 ms/s; layout 45 and 82 ms/s; style recalc 20 and 43 ms/s. Reproduce: `node tools/audit/out/perf/cpu.mjs` (late preset, dev build, headless). The unexplained remainder (about 150-270 ms/s) is paint, compositing and animation work, not JS. DOM grows from 1304 to 2766 nodes at 5x (log lines, floating text).
- Suggestion: profile a trace for animations (box-shadow, filter, infinite keyframes); cap log and floating-text node counts; add `contain`/`content-visibility` to the log and panels; add `trackBy` (CODEUI-5).
- Size: M
- Owner question: no

### PERF-3 Change detection runs app-wide on a 100 ms timer plus other intervals
- Severity: P2 (default CD everywhere; known as CODEUI-3/4/5, this adds the cause)
- Category: perf
- Evidence: 0 of 33 components use OnPush; ngDoCheck in combat-display.component.ts:110 and floating-text.component.ts:51. Zone-triggering timers: combat loop 100 ms (combat-manager.service.ts:245), audio poll 100 ms (audio.service.ts:47), journal `interval(1000)` (journal.component.ts:39), next-goal `setInterval` 2 s (next-goal.component.ts:63), 30 s offline sample, 60 s autosave. Each 100 ms timer triggers a full-tree check, so about 10-20 full checks per second. My CD counter (wrapping `ngDoCheck` on the instance) read 0 because Angular calls the hook from the definition, so no measured CD count.
- Suggestion: run the audio poll and the combat loop with `ngZone.runOutsideAngular` and re-enter or `markForCheck` only when state changes; OnPush on leaf components first.
- Size: M
- Owner question: no

### PERF-4 Fonts load from fonts.gstatic.com at runtime
- Severity: P3 (2-3 external requests, 166-183 kB, needs network)
- Category: perf
- Evidence: load.json `reqExt` 2-3, `bytesExt` 166-183 kB; index.html inlines @font-face CSS pointing at fonts.gstatic.com (Roboto 300/400/500, Material Icons).
- Suggestion: self-host the woff2 files (latin subset) under assets so the game works offline and loads with the rest.
- Size: S
- Owner question: no

### PERF-5 Unused TypeScript files in the compilation
- Severity: P3 (dead code, build noise)
- Category: code
- Evidence: build warnings list components/set-conversion/set-power.ts, models/loadout.model.ts, models/smithing.model.ts, models/tag-modifier.model.ts, utils/seeded-random.ts, utils/stat-curves.ts as unused. They may be used only by specs or the sim.
- Suggestion: confirm use under src/simulation and specs, then delete or exclude from tsconfig.app.json.
- Size: S
- Owner question: no

## Not covered
- Per-package bundle breakdown (stats lack modules); gzip/brotli on a real host; LCP; prod-build CPU (CPU and memory ran on the dev build because the tools need `window.ng`); measured CD cycle count; runs longer than 5 min or at other presets; mobile or throttled-CPU runs; headed GPU painting cost; save behaviour with a large run history (CORE-16); image decode cost.
