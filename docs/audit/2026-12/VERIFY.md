# Round-1 audit rows nobody re-checked: verification (lane dc-1, wave w25)

Base commit 47012ff (branch w25/dc-1). Method: code read only (grep and excerpts of src/app, package.json, karma.conf.js, docs); no build, no test run, no browser. Row source: docs/audit/2026-11/RANKED.md section 2 (round-2 status), round-1 text in docs/audit/2026-10/RANKED.md. Paths are under src/app unless a path says otherwise. Line numbers are as of 47012ff.

Scope taken: every section 2 row marked "not checked", "not verified", "source only", "partly" or "still open in part" whose remainder has no round-2 row in section 1. Rows whose remainder is already a section 1 row, "still open" rows and the balance/sim rows are listed under "Skipped".

Counts: 62 rows checked: fixed 35, still open 16, needs browser or run 11. Skipped: 8 balance rows (dc-3), 24 rows covered by section 1. Not reached: none.

Verdict key: fixed = code evidence found; open = gap seen in code; browser = cannot be decided from code (see "Needs browser").

| R1 # | IDs | Title (short) | Verdict | Evidence or what is open | Likely files | Size | Sev |
|---|---|---|---|---|---|---|---|
| 3 | TEST-1, TEST-11 | Coverage run disconnects; gate time unmeasured | browser (run) | karma.conf.js:50-52 sets singleRun and browserNoActivityTimeout 300000; `test:coverage` script exists (package.json:9). Only a real run shows whether it still disconnects; gate duration is AUD-K6 (rank 41) | karma.conf.js | S | P2 |
| 5 | RWD-2, RWD-4 | Prize panel offers Equip for auto-discarded items; feed row stale | fixed | components/player-info-panel/player-info-panel.component.ts: `autoHandled` getter (settled newest feed entry) and `settleRow()` called from `equip()` and `discardForSkill()` update the feed row | - | - | - |
| 11 | META-2 | Prestige respec/switch instant, no confirm | fixed | components/prestige-page html:138 (`confirmPathRespec`, "Click again to confirm: refunds ..."), html:148-149 (`confirmParagonRespec`); ts:95-96; spec "path respec needs a second click" | - | - | - |
| 15 | TEST-8 | e2e layout only; smoke skips late pages | fixed | e2e/flow.spec.ts and e2e/new-save.spec.ts exist beside layout/tooltip specs; tools/smoke/run.mjs:157 unlocks every feature so all nav buttons render | - | - | - |
| 18 | CORE-2, CORE-10 | applySaveData not atomic, weak validation | fixed | services/game-save.service.ts:327-345: `prepareSave` validates first (returns error string), snapshot of current state taken, apply wrapped in try/catch restoring the snapshot; :34,:40,:272 numeric guards | - | - | - |
| 20 | PLAY-8/9/11, JRN-3, JRN-12 | GAME_OVERVIEW and SIMULATION.md stale | fixed | git log: d2e4bb4 and 915b127 (fu-29) refreshed both; docs/GAME_OVERVIEW.md:142 carry-over, :147 "15 relics" (relic-manager.service.ts has 15 ids), :216 twelve tutorials | - | - | - |
| 22 | CMB-4 | Tier description contradicts "Dangerous" chip | open | models/encounter.model.ts:48-88 still has outcome-style copy ("Almost always a win.") shown as the tooltip of the "Enemy level" badge (encounter-panel html:31) next to the separate "Your odds" chip. Labelled now, but a Weak tier can sit beside "Dangerous". Fix: describe the tier by strength only | models/encounter.model.ts, components/encounter-panel | S | P3 |
| 25 | SHELL-2 | Global tooltip no edge handling | fixed | components/tooltip/tooltip.component.ts:15 and :68 (viewport size, flips left/above, clamps to margin) | - | - | - |
| 30 | SETS-2 | Relic cards show no state | fixed | components/relic-page html: `state-badge` with `stateLabel()`; ts: "Equipped, slot 1/2", "Ascended (always active)"; classes equipped/idle/ascended | - | - | - |
| 35 | CORE-3 | Hidden-tab claim can double-pay | fixed | services/offline-progress.service.ts:40 "A hidden tab is not claimed: the live loop catches up and pays it"; MAX_AWAY_SEC :46 | - | - | - |
| 37 | CODEUI-4/5, META-15 | Function calls in bindings, no trackBy | open | trackBy exists (components/track-by.ts; `@for ... track` used). Function calls remain: set-conversion html:74-83 (`getCollectedPiecesCount`, `getEquippedPiecesCount` per set per cycle), smithing html:63-76 (`disabledReason` x3, `affordableLevels`). Bestiary getters not re-read. Cheap once OnPush lands (rank 21) | components/set-conversion, components/smithing | S | P3 |
| 39 | PERF-2 | Main thread busy 24-40% | browser (trace) | Needs a performance trace at 1x and 5x; not decidable from code | combat-display, combat-fx | M | P2 |
| 41 | CMB-2 | Skill bar tiny and clipped | browser | components/skill-bar css:5,11-12 still 28 px slots in a 30 px row; empty hint exists (`.skill-empty`, html). Clipping in the player card needs a look at 1366x768 | components/skill-bar | S | P3 |
| 44 | CMB-7, JRN-14 | Death shows two competing messages | fixed | components/combat-display html:35-41: one overlay "Defeated by {monster}", "Resuming in Ns", Skip; player-info-panel html:91 points to Skip | - | - | - |
| 51 | JRN-4 | Welcome/You Got an Item tutorials never fire | browser | Code fixed: services/tutorial.service.ts:374-380 safety net for firstCombat; combat-manager.service.ts fires firstCombat from a 1 s timer. Confirm on a clean save | services/tutorial.service.ts | - | - |
| 52 | JRN-5, JRN-13 | Reforge record toast contradicts screen; opaque button states | browser | Code: components/rebirth-preview html:1-31 new-run summary with record-pending/record-reached lines; player-stats html:56-65 reforge button has capped and locked classes plus title. Check the button at level 3 and when capped | components/player-stats, rebirth-preview | S | P3 |
| 53 | JRN-11 | Combat screen carries ~12 panels | browser | combat-page html now holds 5 app-* panels (combat-display, encounter-panel, loot-feed, player-info-panel, wall-advisor) plus nested skill-bar, item-filter. Check clipping and crowding | components/combat-page | M | P3 |
| 54 | CORE-4 | Loop catch-up silently drops time | fixed | services/combat-manager.service.ts:31-39 backlog carried to following ticks, capped; :310-332 budget loop with 5000-step guard; `catchUpBacklogSeconds` :159. Loss beyond the cap is documented (GAME_OVERVIEW.md:203) | - | - | - |
| 57 | TEST-2 | No coverage number or threshold | open | karma.conf.js:35-41 coverageReporter has html/text-summary/json-summary only, no `check` thresholds; nothing fails on a drop | karma.conf.js, package.json | S | P3 |
| 58 | TEST-6 | Time and randomness uncontrolled in specs | open | Residual only: 3 spec files use `Math.random`, 6 use `Date.now`/`new Date()`, 3 use jasmine.clock/spyOn(Math) (`grep -rl` over *.spec.ts). Down from 43 sites; list the unseeded ones and fix | *.spec.ts | S | P3 |
| 59 | TEST-10 | Merge gate leaves out e2e and smoke | open | package.json:12 `gate` = test + build + smoke; smoke is in, e2e (`npm run e2e`) is not (owner Q-26) | package.json | S | P3 |
| 67 | ITEM-4 | Weight inputs accept out-of-range, clear to null | fixed | components/item-filter ts:104 clamps to 0-999 and non-finite to 0; html:46 min/max/step; "Custom weights" is a span (html:35) | - | - | - |
| 68 | CRAFT-3 | Research currency named three ways | fixed | research-bank html:8,44 "Research credits" and "research credits"; header label "Research" (header html:60); no "Kill Credits" left | - | - | - |
| 69 | SETS-3 | No way to unequip a relic | fixed | relic-page.component.ts:77-90: click equipped relic unequips with notice; ascended click gives a notice (:80-81) | - | - | - |
| 70 | SETS-4 | Equip relic gives no confirmation | fixed | relic-page.component.ts:90,100 notice "equipped. Only equipped relics gain XP."; html description and live-region notice | - | - | - |
| 71 | SETS-5 | Awakening one click, no preview | fixed | relic-page html: button shows "Confirm Awaken N (cost)" via `confirmingId`, `awaken-reason` line when not affordable | - | - | - |
| 72 | SETS-8 | Set roll: no shortfall, generic result | fixed | set-conversion html:22-23 `roll-shortfall` "Need N tokens, have M"; :42-51 result with Equip and "Show in set" (`jumpToSet`) | - | - | - |
| 79 | CORE-6 | SaveData a leaky any bag | open | services/save-load.service.ts:19 `SaveData` is typed now but the file still has 15 `any`/`as any` hits, game-save.service.ts 4. Narrow with typed optional fields | services/save-load.service.ts, game-save.service.ts | M | P3 |
| 80 | CODEUI-7 | Hard-coded colours, z-index, !important | open | Mostly fixed: z-index max 25 (was 100003), !important 2 (was 28), inline `style=` 2 (was 17). Residue: 163 hex colours in component css (`grep -rhoE '#[0-9a-fA-F]{3,8}\b' src/app --include=*.css`). Low value; do only with a theme pass | styles.css, components/**/*.css | M | P3 |
| 81 | TEST-3 | Balance report specs print, not assert | fixed | simulation/balance-report.spec.ts has 7 `expect(` (1 console.log); sim-engine.spec.ts 84 | - | - | - |
| 82 | TEST-5 | Prestige/inventory specs one "should create" | fixed | `it(` counts: prestige-page 6, inventory 12, prestige.service 13, offline-progress 13, feature-unlock 13 | - | - | - |
| 84 | RWD-5 | Little feedback after Equip/Discard | browser | Code: player-info-panel `settleRow` updates the feed row; player-stats html:17 shows a skill-points row. Slot flash and skill-point toast not found in code; confirm by eye | components/player-info-panel, player-stats | S | P3 |
| 86 | JRN-7 | One concept, several names; patterns differ | open | Not code-decidable in full; AUD-J2 (rank 4) already records Reforge/reinforcements/rebirth mixing. Needs a glossary pass across templates (owner Q-5, Q-13) | templates (all) | M | P3 |
| 88 | ART-8, CMB-10 | Sound cues missing | open | Mostly fixed: audio.service.ts:70-71 public `cue()`, :98-107 event cues (kill, death, levelUp, reinforce, loot, relicAscended), :46 achievement; `cue()` called from journal ts:76,86, relic-page ts:89,99, research-bank ts:48, smithing ts:227; mute in header html:144. Gap: `cue('equip')` is declared (:71) but has no caller | services/audio.service.ts, services/loot-router.service.ts | S | P3 |
| 89 | CORE-7 | God services | open | combat-manager.service.ts 750 lines (was 942), player-management.service.ts 832 (was 921); smaller but still one class each. Only split with a clear seam | services/combat-manager.service.ts, player-management.service.ts | L | P3 |
| 91 | ITEM-11 | Unclaimed manual drop vanishes | fixed | Behaviour kept by owner choice (Q-7); player-info-panel html:82 hint "An unclaimed prize is lost when the next fight starts" | - | - | - |
| 92 | CORE-9, CODEUI-10, PLAY-12, PERF-5 | Dead code | fixed | models/loadout, tag-modifier, smithing models, utils/stat-curves, seeded-random, memoization, set-power.ts, backend-api.service all absent; no SkillTooltip in app.module.ts; no TODO stub in game-save.service.ts. Section 1 rank 39 lists some of these: now stale | - | - | - |
| 93 | CORE-11 | Multipliers reach Infinity | fixed | models/entity.model.ts:33-45 `MAX_CURVE_LEVEL` clamp; models/item.model.ts:52 reforgeRank capped at 3000, :9 finite guard | - | - | - |
| 94 | CORE-12 | Remaining any/casts in hot paths | open | combat-manager.service.ts has 0; offline-progress.service.ts 1; audio.service.ts:107 `e as any`; game-save.service.ts 4. Same fix batch as #79 | services/offline-progress.service.ts, audio.service.ts | S | P3 |
| 95 | CORE-13 | Backend sync dormant but wired | fixed | No backend-api.service in services/; no backend references in game-save.service.ts | - | - | - |
| 96 | CORE-14 | Stale comments, deprecated shims | open | combat-manager.service.ts:~696 the "Random level multiplier from 0.81 to 1.20" comment (combat-manager.service.ts:698) is not an orphan: it documents `generateOffset()` directly below it (same comment at monster-spawner.service.ts:134), so keep it; five `@deprecated` shims (combat-manager.service.ts:62,69,370,377; models/entity.model.ts:193). Delete the comment; remove shims once callers are gone | services/combat-manager.service.ts, models/entity.model.ts | S | P3 |
| 97 | CORE-16 | Run history unbounded, stored twice | fixed | services/run-history.service.ts:45,161 `MAX_RUN_HISTORY = 100` with slice; saved once (game-save.service.ts:244, save-load.service.ts:85) | - | - | - |
| 98 | CORE-17 | Offline skips bestiary/bounties/achievements | fixed | offline-progress.service.ts:50-51,224 replays up to 500 kill events for bounties, achievements, records. Rebirth rate skew not re-derived (balance, dc-3 territory) | - | - | - |
| 99 | CORE-18 | Misc nits | open | Fixed: blob URL revoke deferred (save-load.service.ts:542), research default shared const (game-save.service.ts:32). Open: item filter weights use one global localStorage key `'weights'` (services/item-filter.service.ts:28,73) shared across save slots | services/item-filter.service.ts | S | P3 |
| 101 | CODEUI-11 | Click handlers on non-interactive elements | open | Icon-only buttons now carry aria-labels (only dev-page buttons lack them, they have text). Still: components/prestige-page html:51 `div.path-card (click)` with no role/tabindex/key handler; rebirth-preview html:44 backdrop click (acceptable, dialog has Esc). set-conversion html:67 has role=button and aria-expanded (check tabindex) | components/prestige-page, set-conversion | S | P3 |
| 102 | ONB-4 | Import/Export notices placement, no help | fixed | main-menu html:16 help line; :64-66 notice inside the slot with role=status | - | - | - |
| 104 | ONB-6 | Dev Tools button unstyled | fixed | components/main-menu css:76-77 `.btn-dev` styled link, absolute top-right; shown only when `showDevTools` (html:4) | - | - | - |
| 105 | ONB-9 | Welcome-back lacks items, rested XP | fixed | app.component.html:128-138 rested XP line with hint, "No items drop while you are away." | - | - | - |
| 106 | CMB-3 | Skills only native title tooltip | fixed | skill-bar.component.ts:115 tip text "N mana (not enough mana), Xs cooldown. description"; html shows `.skill-tip` on hover/focus; `[class.no-mana]` | - | - | - |
| 107 | CMB-8 | Floating damage text covers monster name | browser | Floating text is in components/combat-fx/floating-text (ts only, css elsewhere); placement over `.monster-name` is visual | components/combat-fx, combat-display | S | P3 |
| 109 | SHELL-7 | Unlock flash short, not on every page | browser | header.component.ts:124-135 flashes smithing, relics, prestige; html:22,58 skills and research have their own flash; sets and others not found. Duration is CSS (`.flash`). Check on a fresh unlock | components/header | S | P3 |
| 115 | A11Y-5 | Selected state class-only | fixed | aria-pressed on encounter-panel html:10, item-filter html:31, journal html:3-9,69-84, loadout-manager html:39-40 | - | - | - |
| 118 | CRAFT-2 | Research purchase no feedback | fixed | research-bank html:24 `research-feedback` role=status; ts:48 purchase cue | - | - | - |
| 121 | CRAFT-10 | Smithing can-afford reasons; slots are divs | fixed | smithing html:20-26 slots are buttons with aria-label; :63-76 `disabledReason` as title and visible `p.reason` | - | - | - |
| 124 | SETS-10 | Sets help text vs display | browser | Help rewritten (set-conversion html:35-38: dashed missing tile, rarity frame, bonus tiers; no hard-coded 6 seen). Whether tiles match the words needs a look | components/set-conversion | S | P3 |
| 126 | META-6 | Prestige XP icon small; emoji vs image icons | open | Prestige icon is 32 px with alt (prestige-page html:6). Mixed styles remain: research-bank html:3 uses an emoji title ("Research Bank" with a microscope emoji) while other pages use image icons; check the other page titles together | components/research-bank, prestige-page, player-bestiary | S | P3 |
| 133 | CODEUI-8 | Heavy components, direct DOM access | fixed | tutorial-overlay.component.ts 245 lines with placement split to tutorial-placement.ts (spec'd); set-conversion.component.ts 288 lines; DOM access is one `querySelector` (tutorial-overlay ts:179) and one `getElementById` scroll (set-conversion ts:58) | - | - | - |
| 134 | CODEUI-12 | Large templates; inline styles; rarity pipes untested | open | Inline styles gone (0 in app.component.html, dev-page, set-conversion, rebirth-preview). pipes/rarity.pipes.ts and rarity.ts have no spec (pipes/ holds only compact-number.pipe.spec.ts) | pipes/rarity.pipes.ts (new spec) | S | P3 |
| 137 | CRAFT-9 | Smithing upgrade no confirmation | fixed | smithing.component.ts:217-233 feedback line "X upgraded to +N", shown html:42-43 role=status, clears after 4 s; cue at :227 | - | - | - |
| 139 | META-14 | Bestiary cards no detail view | fixed | player-bestiary html:46-54 detail panel, :82,95 cards are role=button with Enter handler. Boss-count consistency not re-derived | - | - | - |
| 140 | ART-1 | Status icons / off_tome unused | fixed | sts_* used (combat-display.component.ts:49 `statusIcon`, combat-page ts:91); `off_tome` has no reference in src or tools; its file existed under src/assets/gen/items at the audit base and dc-6 deleted it in w25 | - | - | - |
| 141 | ART-5 | Item icons repeat; rarity only border | browser | Visual judgement across item icons; rarity glyph/letter already added (R1 #113 fixed). See "Needs browser" | assets/gen/items | L | P3 |

## Skipped

- Balance/sim: #8, #9, #12, #60, #62, #63, #64, #83 are "balance study dc-3".
- Remainder already a section 1 row (not re-checked): #7 (rank 18), #10 (rank 19), #13 (rank 14), #14 (rank 2), #24 (rank 8), #28 (rank 27), #34 (rank 5), #36 (rank 21), #38 (rank 39, plus bundle size, which needs `ng build`), #40 (rank 15), #45 (rank 13), #46 (rank 7), #47 (ranks 9-12), #48 (rank 18), #66 (rank 23), #76 and #116 (rank 25), #90 (rank 16), #114 (rank 33), #123 and #138 (rank 10), #125 (rank 32), #128 and #129 (rank 22).

## Stale section 1 rows noticed (not changed here)

- Rank 1 (R1 #16): package.json:21 already has `@angular/core ^22.2.6`, cdk/material ~22.2.7; the "Angular 14" text no longer matches the tree. Re-run `npm audit --omit=dev` before planning it.
- Rank 38 (R1 #100): eslint.config.js and a `lint` script (package.json:13) exist.
- Rank 39: loadout.model.ts, set-power.ts and the game-save TODO stub are gone; NG8107 fixed in d2e4bb4. Only the CSS budget part is left to check (`ng build`).
- Rank 20 (R1 #55): docs/GAME_OVERVIEW.md:142 now describes carry-over via `LootRouterService.equip` (d2e4bb4); recheck that the code does it.

## Proposed fix batches (disjoint owns)

| Batch | Rows | Owns | Size | Notes |
|---|---|---|---|---|
| V1 save typing | #79, #94 (part) | services/save-load.service.ts, game-save.service.ts, offline-progress.service.ts | M | no other batch writes these |
| V2 test config | #57, #58, #59, #134 | karma.conf.js, package.json scripts block only, named *.spec.ts files, new pipes/rarity.pipes.spec.ts | S | package.json also touched by any dependency batch (rank 1): run after it |
| V3 tier copy | #22 | models/encounter.model.ts, components/encounter-panel/** | S | after section 1 AUD-C3 (same panel) |
| V4 audio equip cue | #88, #94 (audio.service.ts:107) | services/audio.service.ts, services/loot-router.service.ts | S | |
| V5 filter key per slot | #99 | services/item-filter.service.ts (and its spec) | S | weights move to the slot save or a slot-scoped key |
| V6 prestige a11y and icons | #101, #126 | components/prestige-page/**, components/research-bank/** (title only) | S | after section 1 AUD-M4 and META-4 batches (same folder) |
| V7 combat-manager tidy | #96, #89 (only if owner wants the split) | services/combat-manager.service.ts, models/entity.model.ts (:193 shim) | S (tidy), L (split) | do the tidy now, treat the split as a separate L brief |
| V8 binding cleanup | #37 | components/set-conversion/**, components/smithing/** | S | after the set-conversion batches (ranks 9-12), ideally with OnPush (rank 21) |
| Held | #80, #86 | styles.css, components/**/*.css; copy across templates | M | low value or needs owner copy decisions (Q-5, Q-13); do not run in parallel with anything |

## Needs browser

Walk at 1366x768 and 1920x1080, clean save then a mid-game save, unless a row says otherwise.

1. #3 (run, not browser): `npm run test:coverage` (over 3 minutes, so the PM runs it as a resumable batch); look for "Disconnected" at the balance-report spec and note the wall time.
2. #39: Chrome DevTools Performance trace, 20 s at 1x then at 5x speed on the combat screen; note main-thread busy % and DOM node growth over time.
3. #41, #107: combat screen at 1366x768 during a fight with 3+ skills equipped: is the skill bar clipped in the player card; do floating damage numbers cover the monster name (`.monster-name`).
4. #51: new game on slot 1, do nothing: does "Welcome to Combat!" appear within a few seconds; after the first drop, does "You Got an Item!" appear.
5. #52: at level 3 and when reforge is capped, hover and read the Reforge button; do a reforge and compare the record line with the screen.
6. #53: combat screen at 1366x768 with an encounter that has 2 affixes: any panel clipped, which ones.
7. #84: equip and discard a prize: does the slot flash, does the skill-point count change visibly, is there any toast.
8. #109: unlock a page (set levels from the dev page): how long does the nav flash last, does it show on every newly unlocked page including sets.
9. #124: sets page: compare the help text (dashed missing tile, rarity frame, bonus tiers) with what is drawn.
10. #141: item grid of a mid-game save: do icons repeat by slot and rarity; is rarity readable without colour (rarity glyph). Art judgement.
