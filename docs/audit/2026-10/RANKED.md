# Audit triage: ranked findings (wave w5, lane a-triage)

- Scope: all 16 audit files in docs/audit/2026-10/ (CORE, CODEUI, TEST, PLAY, ONB, CMB, RWD, SHELL, ITEM, CRAFT, SETS, META, ART, A11Y, JRN, PERF). Nothing re-run; IDs cite the source files for evidence.
- Base commit: f556513 (wave/w5 start; audits taken at wave/w4 and earlier).
- Totals: 185 raw findings (P1 18, P2 95, P3 72, P0 0). Removed before ranking: 2 fixed in w4, 1 fixed before w4, 3 owner choice (Fast toggle), 2 no action needed. Ranked: 177 source findings merged into **141 rows**: P0 0, P1 16, P2 74, P3 51.
- Row severity is the highest of its merged sources, except PLAY-8/9/11 + JRN-3/12 (re-rated P2: docs only, no player impact). Sort: severity, then user impact, then size (S before M before L), then source order.
- Size S is under about 2 hours, M a half day, L multi-day. Q-n refers to docs/audit/2026-10/QUESTIONS.md; "no" means a lane can start without an owner answer.
- Same root cause check: JRN-1 (set tutorial step 3 Next off-screen) is NOT fixed by w4 fu-4. fu-4 only made the menu and class-select containers scroll (main-menu.component.css overflow-y:auto). JRN-1 shares the family cause (html, body overflow:hidden at src/styles.css:401-403 above 900px, so a tall element cannot be scrolled into view) but its direct defect is that tutorial-overlay does not clamp the tooltip into the viewport or scroll the target into view. Grouped with ONB-10 in batch B3.

## Ranked table

| Rank | ID(s) | Title | Sev | Category | Size | Area/files (src/app unless noted) | Owner Q |
|---|---|---|---|---|---|---|---|
| 1 | JRN-1, ONB-10 | Tutorial overlay does not clamp to viewport: set-items step 3 Next is off-screen and blocks mouse play; buttons wrap; arrow misplaced | P1 | functionality | S | components/tutorial-overlay, services/tutorial.service.ts:186 | no |
| 2 | JRN-2 | Reforge preview says gold is lost; it is kept | P1 | clarity | S | services/player-management.service.ts:213 | Q-5 |
| 3 | TEST-1, TEST-11 | Coverage run disconnects at spec 51 (balance-report.spec runs full sims); gate time unmeasured | P1 | test | S | karma.conf.js, simulation/balance-report.spec.ts | no |
| 4 | RWD-1 | Prize panel: Equip and Discard buttons below the fold at 1366x768 | P1 | ux | M | components/player-info-panel (html:36-70, css) | no |
| 5 | RWD-2, RWD-4 | Prize panel offers Equip/Discard for items already auto-discarded; feed row stays "Waiting"/"Discarded" after manual action | P1 | functionality | M | components/player-info-panel, loot-feed | no |
| 6 | ITEM-1, SETS-1 | Set Item Vault (loadout-manager) has no entry point | P1 | functionality | M | app.component.html:46, header, set-conversion, loadout-manager | Q-2 |
| 7 | META-3, JRN-6 | Unlocking a prestige tier does not prompt for an option; "bonuses: none yet" with tiers unlocked | P1 | ux | M | components/prestige-page (html:61-63) | Q-4 |
| 8 | PLAY-1 | Reforge loop dead-ends or stalls (walls 50-75) below the unlocks meant to carry it | P1 | balance | M | services/feature-unlock.service.ts:44, engine/ | Q-3 |
| 9 | PLAY-2, JRN-8 | No gold sink for the first ~100 levels; next unlock not shown (gold banks unused) | P1 | balance | M | services/feature-unlock.service.ts, engine/economy.ts | Q-3 |
| 10 | CORE-1 | Menu slot cards never get class, reforge rank or weapon tier (extraMetadata never merged) | P1 | functionality | S | services/save-load.service.ts:410 (updateMetadata) | no |
| 11 | META-2 | Prestige respec and option switching are instant with no confirm; "Total XP Earned" drops after respec | P1 | ux | S | components/prestige-page (ts:131, html:101,114) | Q-4, Q-13 |
| 12 | PLAY-4 | Class parity far off, Rogue worst (median 7.7x warrior fights to level 60) | P1 | balance | M | engine/abilities.ts:64, engine/rewards.ts:17 | Q-11 |
| 13 | TEST-4 | save-load.service (480 lines), encounter, loot-feed, game-events, backend-api, combat-math have no spec | P1 | test | M | services/*.spec.ts, utils/combat-math.spec.ts | no |
| 14 | SHELL-1, CMB-9, ITEM-7, SETS-12 | Narrow width (<900px): header collapses (Menu/Settings unreachable), panels and content overlap | P1 | ui | L | header css, combat-page, player-stats, set-conversion, relic-page | Q-1 |
| 15 | TEST-8 | e2e covers layout only; no flow specs; smoke skips late pages when locked | P1 | test | L | e2e/, tools/smoke/run.mjs | Q-26 |
| 16 | CODEUI-1 | Production deps carry high advisories (Angular 14 end of life) | P1 | deps | L | package.json, angular.json, tsconfig | Q-24 |
| 17 | ONB-3 | Importing over an existing save overwrites with no confirmation | P2 | functionality | S | components/main-menu (ts:85-95) | no |
| 18 | CORE-2, CORE-10 | applySaveData not atomic, weak shape validation, no size cap; metadata write outside try, migration failure returns unmigrated blob | P2 | code (persistence) | M | services/game-save.service.ts, save-load.service.ts | no |
| 19 | CORE-8 | Rebirth contract split: caller must reset combat after performRebirth | P2 | code | S | services/combat-manager.service.ts:914, rebirth-preview.component.ts:84 | no |
| 20 | PLAY-8, PLAY-9, PLAY-11, JRN-3, JRN-12 | GAME_OVERVIEW and SIMULATION.md stale: unlock ladder, boss multipliers, walls, 15 vs 20 relics, missing features, 12 tutorials (re-rated P2 from JRN-3 P1) | P2 | docs | S | docs/GAME_OVERVIEW.md, docs/SIMULATION.md | no |
| 21 | CMB-1, SHELL-3 | Wrong, lingering or double item tooltips (item tooltip over skill icon, over settings, two at once) | P2 | ux | S | components/tooltip, inventory.component.ts:85, skill-bar | no |
| 22 | CMB-4 | Tier description ("Almost always a win") contradicts the "Dangerous" chip | P2 | clarity | S | components/encounter-panel, models/encounter.model.ts:48 | Q-22 |
| 23 | RWD-3 | Loot feed shows "Discarded: worse" beside a positive upgrade delta (main-hand) | P2 | clarity | S | components/loot-feed (html:13-14) | Q-7 |
| 24 | RWD-8, ITEM-5 | Undo Last Equip is an unstyled white default button over the stats; stat list scrolls with no cue | P2 | ui | S | components/player-stats (html:44, css:94) | no |
| 25 | SHELL-2 | Global tooltip has no edge handling (bottom/right clipped) | P2 | ux | S | components/tooltip | no |
| 26 | SHELL-5 | Nav labels vanish below 1600 px; 9 icon-only buttons at laptop sizes | P2 | clarity | S | components/header (css @media 1599) | Q-17 |
| 27 | CRAFT-1 | Research buttons have no disabled style, so "can't afford" looks buyable | P2 | ux | S | components/research-bank (html:53-112, css) | no |
| 28 | CRAFT-7, SETS-6, META-7, ITEM-9 | Number formatting: raw gold/EHP/costs on Smithing, raw float relic XP, "0 s" tiny effects, prestige and bounty numbers unformatted, mixed XP line | P2 | ui / copy | S | pipes/compact-number, smithing, relic-page, prestige-page, journal, player-stats | no |
| 29 | CRAFT-11 | Skills "Reset" refunds at once with no confirm (42K gold at late); "+" and cost cryptic | P2 | ux | S | components/skills (ts:66, html:4-5) | Q-13 |
| 30 | SETS-2 | Relic cards show no state (equipped, ascended, idle look alike; colour only) | P2 | clarity | S | components/relic-page (css:45-46) | no |
| 31 | META-8 | Bounty cards show 10/15 with "x1 ready"; repeating tiers and x99 unexplained | P2 | clarity | S | components/journal (ts:112-121) | Q-21 |
| 32 | A11Y-1 | Header nav buttons show no keyboard focus ring (outline:none) | P2 | a11y | S | components/header (css:41) | no |
| 33 | ONB-7 | Damaged save only detected after clicking the slot; backup load is silent | P2 | ux | M | components/main-menu, services/save-load.service.ts | no |
| 34 | ONB-8, RWD-9, A11Y-3 | Modals: no Esc, no role=dialog/focus trap; tooltip draws over Welcome-back; rebirth preview footer clipped and combat keeps running behind it | P2 | a11y | M | app.component.* (welcome modal), rebirth-preview | Q-10 |
| 35 | CORE-3 | Offline hidden-tab claim can double-pay time the live loop already paid | P2 | functionality (economy) | M | services/offline-progress.service.ts:225, combat-manager.service.ts:272 | Q-8 |
| 36 | CODEUI-3, PERF-3 | No OnPush anywhere; full-tree change detection on a 100 ms loop plus audio/journal/next-goal timers | P2 | perf | M | components/** (leaf first), combat-manager loop, audio.service.ts:47 | no |
| 37 | CODEUI-4, CODEUI-5, META-15 | Function calls in bindings/ngFor, no trackBy on 48 loops, bestiary getters rebuild every cycle | P2 | perf | M | *.component.html (set-conversion, loadout-manager, smithing, bestiary, combat-display...) | no |
| 38 | CODEUI-6, PERF-1 | Initial bundle 985 kB (budget 500 kB, 15 kB from error), 19 component CSS over 2 kB, no lazy routes | P2 | perf / config | M | angular.json, app-routing.module.ts, app.module.ts | Q-25 |
| 39 | PERF-2 | Main thread busy 24% (1x) to 40% (5x) while script is 3-4%: layout, style, paint, unbounded DOM growth at 5x | P2 | perf | M | combat-display css/html, floating-text (needs a trace) | no |
| 40 | TEST-9 | e2e uses fixed waits (17, one 6 s) and zero retries | P2 | test (flake) | M | e2e/*, playwright.config.ts | no |
| 41 | CMB-2 | Skill bar tiny (28 px) and clipped in the player card; no hint when empty | P2 | ui | M | components/skill-bar | no |
| 42 | CMB-5, RWD-7, ITEM-3 | Item filter panel clipped under the combat card ("Prioritise" row and Advanced weights hidden) | P2 | ui | M | components/item-filter, combat-page css | Q-6 |
| 43 | CMB-6 | Encounter panel bottom clipped at 1366x768 (second affix, steering notice) | P2 | ui | M | components/encounter-panel, combat-page.component.css | no |
| 44 | CMB-7, JRN-14 | Death shows two competing messages ("Try Again" button vs auto "Recovering") and no cause | P2 | ux | M | components/combat-display | Q-9 |
| 45 | ITEM-6 | Hover tooltip has no comparison with the equipped item | P2 | ux | M | components/tooltip | Q-7 |
| 46 | CRAFT-6 | Smithing Upgrade buttons and full preview below the fold | P2 | ui | M | components/smithing | Q-12 |
| 47 | SETS-7 | Sets page is one very long scroll; help box fills the first screen | P2 | ux | M | components/set-conversion | Q-12 |
| 48 | META-5 | Prestige paths sit below the fold under an 8-stat Paragon block | P2 | ux | M | components/prestige-page | Q-12 |
| 49 | META-9 | Bounty Claim and Reroll give no feedback; reroll reason only in a title | P2 | ux | M | components/journal | no |
| 50 | META-13 | Bestiary has no search, filter or jump-to-zone (66 cards in a ~335 px window) | P2 | ux | M | components/player-bestiary | Q-12 |
| 51 | JRN-4 | "Welcome to Combat" and "You Got an Item" tutorials never fired on a clean save; later tutorials are one sentence with three buttons | P2 | ux | M | services/tutorial.service.ts:52-95, tutorial-overlay | no |
| 52 | JRN-5, JRN-13 | After a reforge the record toast contradicts the screen; no new-run summary; reforge button states opaque (red at level 3, "Lv 408" dashed) | P2 | clarity | M | rebirth-preview, record chip, reforge button (player-stats/combat-page) | no |
| 53 | JRN-11 | Combat screen carries ~12 panels at once, several clipped | P2 | clutter | L | components/combat-page, item-filter, encounter-panel | Q-6 |
| 54 | CORE-4 | Loop catch-up silently drops time beyond 60 s / 5000 steps | P2 | functionality | S | services/combat-manager.service.ts:272-280 | no |
| 55 | CORE-5 | Docs say reinforcement carries over on auto-equip; code does not | P2 | docs / functionality | S | services/combat-manager.service.ts:578, docs/GAME_OVERVIEW.md:117 | Q-23 |
| 56 | CODEUI-2 | Material/CDK 13 vs Angular core 14.3 | P2 | deps | S | package.json, app.module.ts, custom-theme.scss | Q-24 |
| 57 | TEST-2 | No coverage number or threshold exists | P2 | process | S | karma.conf.js, package.json | Q-26 |
| 58 | TEST-6 | Time and randomness partly uncontrolled in specs (43 sites) | P2 | test | S | specs, karma.conf.js | no |
| 59 | TEST-10 | Merge gate leaves out e2e and smoke | P2 | process | S | package.json scripts | Q-26 |
| 60 | PLAY-3 | Balanced risk policy dominates; Safe and Aggressive stall; SIMULATION.md stale | P2 | balance | S | engine/ (loot multipliers), docs/SIMULATION.md | Q-14 |
| 61 | PLAY-5, CRAFT-5 | Research very long (25x2^level) and gated at 150; page copy says 5 x 2^level | P2 | balance | S | engine/economy.ts:25, components/research-bank html:122 | Q-15 |
| 62 | PLAY-6 | Offline pays 50% for <=8 h; Fast mode makes online far better per hour | P2 | balance | S | services/offline-progress.service.ts:47 | Q-8 |
| 63 | PLAY-7 | Skill points only above lifetime peak; docs say every level | P2 | docs | S | models/entity.model.ts:312, docs/GAME_OVERVIEW.md s3 | Q-31 |
| 64 | PLAY-13 | Prestige XP accrues from first kill; whole tree affordable by level 200 | P2 | balance | S | services/combat-manager.service.ts:440, prestige.service.ts | Q-16 |
| 65 | RWD-6 | Auto-equip checkbox vanishes when Auto-discard is off | P2 | clarity | S | components/item-filter (html:8-13) | Q-7 |
| 66 | SHELL-11, ONB-11 | Banners cover header (9-line wrap at 400 px); unlock toast emoji, 5 s auto-hide, no location hint | P2 | ui | S | app.component.css:40, feature-unlock toast | Q-30 |
| 67 | ITEM-4 | Weight inputs accept out-of-range values and clear to null; "Custom" chip looks clickable | P2 | functionality | S | components/item-filter (html:35) | no |
| 68 | CRAFT-3 | Research currency named three ways (header "research", page "Kill Credits", "credits"); page title vs nav icon | P2 | clarity | S | components/research-bank, header | Q-5 |
| 69 | SETS-3 | No way to unequip a relic; re-click does nothing; ascended cards ignore clicks silently | P2 | ux | S | components/relic-page (ts:56-63) | Q-20 |
| 70 | SETS-4 | Equipping a relic gives no confirmation; page never says only equipped relics gain XP | P2 | ux | S | components/relic-page | no |
| 71 | SETS-5 | Awakening spends materials in one click; no preview, no confirm, no can't-afford reason | P2 | ux | S | components/relic-page (html:33-36) | Q-13 |
| 72 | SETS-8 | Set roll: no shortfall text, generic result line, rolled set far down the page | P2 | ux | S | components/set-conversion (html:21-23) | no |
| 73 | META-1 | "Prestige" is a spend-only XP shop with no commit step; naming mismatch with Reforge and Rebirth | P2 | clarity | S | components/prestige-page (html:1-19) | Q-5 |
| 74 | META-4 | Option cards say "Click to switch" when nothing is selected; weak Active marking | P2 | copy | S | components/prestige-page (html:101-106) | no |
| 75 | META-12 | Bestiary "How it works" panel takes up to 40% of the screen and shrinks the roster | P2 | ux | S | components/player-bestiary (css:127) | Q-12 |
| 76 | A11Y-4 | No landmarks, few headings, constant document title | P2 | a11y | S | app.component.html, header, page components | no |
| 77 | ART-2 | Empty equipment slot uses a 43 px jpg stretched to 70 px | P2 | art | S | components/inventory-slot (ts:17), assets/images/empty.jpg | Q-19 |
| 78 | ART-3 | Bestiary portraits have empty alt text | P2 | a11y | S | components/player-bestiary (html:41,49) | no |
| 79 | CORE-6 | SaveData is a leaky any bag; fields smuggled through casts | P2 | code (typing) | M | services/save-load.service.ts, game-save.service.ts | no |
| 80 | CODEUI-7 | 178 hard-coded colours, ad hoc z-index scale (up to 100003), 17 inline styles, 28 !important | P2 | code (css) | M | styles.css, component css | no |
| 81 | TEST-3 | Balance "report" specs print, they do not assert | P2 | test | M | simulation/balance-report.spec.ts, sim-engine.spec.ts | no |
| 82 | TEST-5 | Prestige and inventory specs are one "should create"; domain boundaries thin | P2 | test | M | *.spec.ts (prestige-page, inventory, prestige, offline, feature-unlock) | no |
| 83 | PLAY-10 | Sim cannot answer DEV_REVIEW 3.1-3.3 under the unlock ladder (needs 150+ target runs) | P2 | code / test | M | simulation/ (scratch spec), docs/DEV_REVIEW.md | no |
| 84 | RWD-5 | Little feedback after Equip/Discard (no slot flash, no skill-point toast or counter) | P2 | ux | M | components/player-info-panel, player-stats | no |
| 85 | META-10 | Achievement cards hide rewards; locked cards hard to read; no filter | P2 | clarity | M | components/journal (html:40-46), models/achievement.model.ts | Q-21 |
| 86 | JRN-7 | One concept, several names; confirm and feedback patterns differ per screen | P2 | ux | M | copy across templates (glossary first) | Q-5, Q-13 |
| 87 | A11Y-2 | No live regions for combat/loot/level-ups; HP/mana bars lack roles | P2 | a11y | M | app.component, combat-display, bars | Q-27 |
| 88 | ART-8, CMB-10 | Sound: no cues for item drop/equip, bounty, purchases, relic equip; mute only in Settings | P2 | functionality | M | services/audio.service.ts, event wiring, header | Q-18 |
| 89 | CORE-7 | CombatManagerService (942 lines) and PlayerManagementService (921) are god services | P2 | code (structure) | L | services/combat-manager.service.ts, player-management.service.ts | no |
| 90 | ITEM-2 | No save/rename/delete loadouts, no sort (loadout model exists, no UI) | P2 | functionality | L | models/loadout.model.ts, loadout-manager | Q-2 |
| 91 | ITEM-11 | Unclaimed manual drop vanishes when the next fight starts | P3 | ux | S | components/player-info-panel (ts:28-37) | Q-7 |
| 92 | CORE-9, CODEUI-10, PLAY-12, PERF-5 | Dead code: loadout/tag-modifier/smithing models, stat-curves, seeded-random, memoization, SkillTooltipComponent, duplicate declaration; dead save stubs and loadout TODO | P3 | code (dead) | S | models/, utils/, app.module.ts, game-save.service.ts stubs, tsconfig.app.json | Q-2 |
| 93 | CORE-11 | Monster and reforge multipliers can reach Infinity at extreme depth | P3 | code (numbers) | S | models/entity.model.ts:34, item.model.ts:43 | no |
| 94 | CORE-12 | Remaining any and casts in hot paths (loot event, timer type, useBackend) | P3 | code (typing) | S | combat-manager.service.ts:621, offline-progress.service.ts:60, item-serialization.ts | no |
| 95 | CORE-13 | Backend sync path is dormant but wired into every save | P3 | code | S | services/game-save.service.ts:515-575, backend-api.service.ts | Q-29 |
| 96 | CORE-14 | Stale or misleading comments, orphaned doc block, deprecated shims | P3 | docs | S | combat-manager.service.ts:695, models/milestone-boss.model.ts:37 | no |
| 97 | CORE-16 | Run history grows without bound and is stored twice | P3 | perf (storage) | S | services/run-history.service.ts:158 | no |
| 98 | CORE-17 | Offline rates skewed by rebirth; offline kills skip bestiary, bounties, achievements | P3 | functionality | S | services/offline-progress.service.ts:130-216 | Q-8 |
| 99 | CORE-18 | Misc nits: blob URL revoked early, duplicated research default, global filter keys across slots | P3 | code | S | save-load.service.ts:446, game-save.service.ts, item-filter.service.ts | no |
| 100 | CODEUI-9 | Strict TS but no linter and no coverage gate | P3 | test / config | S | package.json, tsconfig.json, karma.conf.js | Q-26 |
| 101 | CODEUI-11 | Click handlers on non-interactive elements; icon-only buttons without aria-label; thin ARIA | P3 | a11y | S | templates (smithing slots, others) | no |
| 102 | ONB-4 | Import/Export notices below the action row, no help text, never auto-clear | P3 | ux | S | components/main-menu (html:68-69) | no |
| 103 | ONB-5 | Empty slot layout reads as two unrelated things; five slots are long | P3 | ui | S | components/main-menu (html:25,36) | Q-30 |
| 104 | ONB-6 | Dev Tools button unstyled and wedged under the tagline (dev builds) | P3 | ui | S | components/main-menu (html:9-11) | no |
| 105 | ONB-9 | Welcome-back: items found while away not listed, rested XP unexplained | P3 | clarity | S | app.component.html:83-90 | Q-8 |
| 106 | CMB-3 | Skills have only a native title tooltip (no mana state text) | P3 | ux | S | components/skill-bar (ts:80-84) | no |
| 107 | CMB-8 | Floating damage text covers the monster name | P3 | ui | S | components/combat-display, floating-text | no |
| 108 | SHELL-6 | Locked nav items are hidden, so the nav gives no preview of what is next | P3 | ux | S | components/header (html:18-84) | Q-17, Q-3 |
| 109 | SHELL-7 | Unlock flash is short and not applied to every page | P3 | ux | S | components/header (ts:112-119, css .flash) | no |
| 110 | SHELL-9 | Settings popover minimal (unlabelled slider, no speed/export/key help) | P3 | ux | S | components/header (html:99-114) | Q-17 |
| 111 | SHELL-10 | Menu return gives no feedback | P3 | ux | S | components/header (html:115) | no |
| 112 | SHELL-12 | Dev page gating: prod `#/dev` unverified; any URL containing /dev matches | P3 | code | S | app.component.ts:229, app-routing.module.ts:9 | no |
| 113 | ITEM-8, A11Y-6 | Rarity and set status are colour-first on slots (no glyph/letter) | P3 | a11y | S | components/inventory-slot | Q-27 |
| 114 | ITEM-10 | Vault page: inline styles, hard-coded "6 pieces", no swap feedback | P3 | ui | S | components/loadout-manager, tooltip.html:21 | Q-2 |
| 115 | A11Y-5 | Selected state is class-only on risk options, Journal tabs, filter presets (no aria-pressed) | P3 | a11y | S | encounter-panel, journal, item-filter | no |
| 116 | A11Y-8 | XP bar is a focusable div with no action | P3 | a11y | S | components/player-stats | no |
| 117 | A11Y-9 | At 200% zoom the header is not sticky, so navigation scrolls away | P3 | ux | S | components/header, styles.css | no |
| 118 | CRAFT-2 | Research purchase gives no feedback; success is console.log | P3 | ux | S | components/research-bank (ts:32-38) | Q-13 |
| 119 | CRAFT-4 | Research shows no next-level preview; "How It Works" box below the fold | P3 | clarity | S | components/research-bank (html:45,117) | no |
| 120 | CRAFT-8 | Smithing copy: "Gold (from kills)", "Max (1 levels)", Upgrade shows no cost | P3 | copy | S | components/smithing (html:13,47) | no |
| 121 | CRAFT-10 | Smithing can-afford: x10/Max disabled with no reason; slots are divs | P3 | ux | S | components/smithing (html:19,30-35) | no |
| 122 | CRAFT-12 | Skills page: no title, no spent-points summary, no guidance | P3 | clarity | S | components/skills | Q-31 |
| 123 | SETS-9 | Set mastery row shown at 0 while locked; "+x% set bonuses" unexplained | P3 | clarity | S | components/set-conversion (html:75-80) | no |
| 124 | SETS-10 | Sets help text does not match display (green/red borders, hard-coded 6) | P3 | copy | S | components/set-conversion (html:41-44) | no |
| 125 | SETS-13 | Relic page scrolls inside a fixed host with no cue; locked slot 2 faint | P3 | ui | S | components/relic-page (css:66-70) | no |
| 126 | META-6 | Prestige XP icon tiny/dim; emoji vs image icons across pages | P3 | art | S | components/prestige-page, player-bestiary titles | no |
| 127 | META-11 | Records "Highest level 447.7" fractional | P3 | functionality | S | services/records.service.ts:51-65 | no |
| 128 | JRN-10 | Header chip "Claim bounty x99" reads as a multiplier; two counters for one thing | P3 | copy | S | components/header, next-goal | no |
| 129 | RWD-10 | Boss banner and advisor overlap panels; advisor names the wrong boss; clipped pill; next goal truncates and bounty always wins | P3 | ui | S | combat-display, combat-page, wall-advisor.html:6, next-goal | Q-21 |
| 130 | ART-4 | Legacy jpg/jfif assets remain (some unreferenced); jpgs needed by old saves | P3 | art | S | assets/images, utils/art.ts:151 | Q-19 |
| 131 | PERF-4 | Fonts load from fonts.gstatic.com at runtime (needs network) | P3 | perf | S | index.html, assets | no |
| 132 | CORE-15 | Math.random used directly in 36 places; only the boss is seeded | P3 | code (determinism) | M | services/combat-manager.service.ts, utils/combat-math.ts | no |
| 133 | CODEUI-8 | Heavy components and direct DOM access (tutorial-overlay, set-conversion, dev-page) | P3 | code | M | components/set-conversion, dev-page, tutorial-overlay | no |
| 134 | CODEUI-12 | Large templates; inline style in app shell; rarity pipes untested | P3 | code | M | dev-page, set-conversion, rebirth-preview, app.component.html:21 | no |
| 135 | TEST-7 | Tests coupled to implementation (62 as any); duplicated mock setup | P3 | test | M | src/app/testing/, specs | no |
| 136 | A11Y-7 | Equipment slots are 14 tab stops with no action | P3 | a11y | M | components/inventory, inventory-slot | Q-27 |
| 137 | CRAFT-9 | Smithing Upgrade gives no confirmation; cell shows no item name or stats | P3 | ux | M | components/smithing | Q-13 |
| 138 | SETS-11 | Uncollected set tiles are identical "?" placeholders with no hint | P3 | art | M | components/set-conversion | Q-19 |
| 139 | META-14 | Bestiary cards have no detail view; boss count inconsistent | P3 | ux | M | components/player-bestiary (ts:264) | Q-21 |
| 140 | ART-1 | Seven status-effect icons and off_tome.webp shipped but unused | P3 | art | M | assets/gen/abilities/sts_*, combat-display | Q-19 |
| 141 | ART-5 | Item icons repeat; rarity only a border colour | P3 | art | L | assets/gen/items | Q-19 |

## Proposed fix batches

Each batch is one Sonnet lane (medium effort) unless noted. "Waits" means part or all of the batch needs an owner answer first; the rest can start now. Batches that share files are sequenced in the Sequence column. Files are listed as the lane's write allowlist.

| Batch | Title | Ranks / IDs | Owns (write paths) | Size | Sequence | Waits on owner |
|---|---|---|---|---|---|---|
| B1 | Prize panel and loot feed | #4 RWD-1; #5 RWD-2+RWD-4; #23 RWD-3; #24 RWD-8+ITEM-5; #84 RWD-5; #91 ITEM-11; #116 A11Y-8 | components/player-info-panel/**, loot-feed/**, player-stats/** | M | none | Q-7 for RWD-3 and ITEM-11 only |
| B2 | Item filter panel | #42 CMB-5+RWD-7+ITEM-3; #65 RWD-6; #67 ITEM-4 | components/item-filter/** | M | none | Q-6 for the layout part of CMB-5/RWD-7/ITEM-3; ITEM-4 goes first; RWD-6 waits on Q-7 |
| B3 | Tutorial overlay and triggers | #1 JRN-1+ONB-10; #51 JRN-4 | components/tutorial-overlay/**, services/tutorial.service.ts | M | none | none; check every tutorial target for viewport fit |
| B4 | Tooltips | #21 CMB-1+SHELL-3; #25 SHELL-2; #45 ITEM-6 | components/tooltip/**, inventory/**, skill-bar tooltip wiring | M | none | Q-7 for ITEM-6 only |
| B5 | Combat screen clipping and skill bar | #41 CMB-2; #43 CMB-6; #106 CMB-3; #107 CMB-8; #129 RWD-10 | components/combat-display/**, skill-bar/**, combat-page/**, floating-text/** | M | none | none |
| B6 | Combat death state and tier labels | #22 CMB-4; #44 CMB-7+JRN-14 | components/combat-display/** (death block), encounter-panel/** | S | after B5 (same files) | Q-9, Q-22 |
| B7 | Save robustness and typing | #10 CORE-1; #13 TEST-4; #18 CORE-2+CORE-10; #79 CORE-6; #94 CORE-12; #99 CORE-18 | services/save-load.service.ts, game-save.service.ts, utils/item-serialization.ts, save-load specs | L | run as two lanes: CORE-1/2/10 + TEST-4 first, then typing (CORE-6/12/18) | none |
| B8 | Main menu | #17 ONB-3; #33 ONB-7; #102 ONB-4; #103 ONB-5; #104 ONB-6 | components/main-menu/** | M | after B7 for ONB-7 (verify slots on menu load) | Q-30 for ONB-5 only |
| B9 | Combat loop and rebirth contract | #19 CORE-8; #54 CORE-4; #55 CORE-5; #96 CORE-14 | services/combat-manager.service.ts (catch-up, performRebirth), models/milestone-boss.model.ts, rebirth-preview.component.ts:84 (one line) | S | before B13 and B36 | Q-23 for CORE-5 only |
| B10 | Offline and hidden-tab policy | #35 CORE-3; #62 PLAY-6; #98 CORE-17; #105 ONB-9 | services/offline-progress.service.ts, app.component.html:83-90 (welcome text) | M | after B11 (app.component.html) | Q-8 |
| B11 | Shell: header, landmarks, banners | #32 A11Y-1; #66 SHELL-11+ONB-11; #76 A11Y-4; #109 SHELL-7; #111 SHELL-10; #112 SHELL-12; #117 A11Y-9; #128 JRN-10 | components/header/**, app.component.*, styles.css (sticky header) | M | before B10, B12, B26, B38 | Q-30 for the toast part only |
| B12 | Shell: nav labels, locked preview, settings | #26 SHELL-5; #108 SHELL-6; #110 SHELL-9 | components/header/** | S | after B11 | Q-17 (Q-3 for locked preview) |
| B13 | Reforge, rebirth preview and modals | #2 JRN-2; #34 ONB-8+RWD-9+A11Y-3; #52 JRN-5+JRN-13; #86 JRN-7 | components/rebirth-preview/**, app.component.* (modal Esc/focus), player-management.service.ts:213 (one line), reforge button label | M | after B9 and B11; reforge button file overlaps B1 | Q-5 (JRN-2, JRN-7), Q-10 (pause combat), Q-13 |
| B14 | Prestige page | #7 META-3+JRN-6; #11 META-2; #48 META-5; #73 META-1; #74 META-4; #126 META-6 | components/prestige-page/** | M | none | Q-4, Q-5, Q-12, Q-13 |
| B15 | Relics page | #30 SETS-2; #69 SETS-3; #70 SETS-4; #71 SETS-5; #125 SETS-13 | components/relic-page/** | S | none | Q-20 for SETS-3, Q-13 for SETS-5 |
| B16 | Sets page and Set Item Vault | #6 ITEM-1+SETS-1; #47 SETS-7; #72 SETS-8; #90 ITEM-2; #114 ITEM-10; #123 SETS-9; #124 SETS-10; #138 SETS-11 | components/set-conversion/**, loadout-manager/**, header (vault entry only) | M | header edit after B11/B12 | Q-2, Q-12, Q-19 |
| B17 | Skills, Research Bank, Smithing pages | #27 CRAFT-1; #29 CRAFT-11; #46 CRAFT-6; #68 CRAFT-3; #118 CRAFT-2; #119 CRAFT-4; #120 CRAFT-8; #121 CRAFT-10; #122 CRAFT-12; #137 CRAFT-9 | components/skills/**, research-bank/**, smithing/** | M | none | Q-5, Q-12, Q-13, Q-31 (parts) |
| B18 | Journal, Bestiary, Records | #31 META-8; #49 META-9; #50 META-13; #75 META-12; #78 ART-3; #85 META-10; #127 META-11; #139 META-14 | components/journal/**, player-bestiary/**, services/records.service.ts | M | none | Q-12, Q-21 (parts) |
| B19 | Number formatting sweep | #28 CRAFT-7+SETS-6+META-7+ITEM-9 | pipes/compact-number, then touch-ups in smithing, relic-page, prestige-page, journal, player-stats templates | S | last of the page batches (B1, B14, B15, B17, B18) | none |
| B20 | Narrow-width layout | #14 SHELL-1+CMB-9+ITEM-7+SETS-12 | header css, combat-page, player-stats, set-conversion, relic-page css (media queries) | L | after all UI batches (touches their css) | Q-1 |
| B21 | Combat screen density redesign | #53 JRN-11 | components/combat-page/**, item-filter, encounter-panel | L | after B2, B5, B6 | Q-6 |
| B22 | Balance: unlock ladder and gold sink | #8 PLAY-1; #9 PLAY-2+JRN-8 | services/feature-unlock.service.ts, engine/economy.ts, tutorial levels | M | needs the B35 sim run; B25 docs follow | Q-3 |
| B23 | Balance: class parity | #12 PLAY-4 | engine/abilities.ts, engine/rewards.ts | M | needs the B35 sim run | Q-11 |
| B24 | Balance: risk policy, research curve, prestige XP | #60 PLAY-3; #61 PLAY-5+CRAFT-5; #64 PLAY-13 | engine/ loot multipliers, engine/economy.ts:25, prestige.service.ts, combat-manager.service.ts:440 | S | after B9 | Q-14, Q-15, Q-16 |
| B25 | Docs refresh | #20 PLAY-8+PLAY-9+PLAY-11+JRN-3+JRN-12; #63 PLAY-7 | docs/GAME_OVERVIEW.md, docs/SIMULATION.md, docs/DEV_REVIEW.md | S | best after B22 (else the ladder tables are redone) | Q-31 for PLAY-7 wording |
| B26 | Audio cues | #88 ART-8+CMB-10 | services/audio.service.ts, event wiring, header mute icon | M | after B11 | Q-18 |
| B27 | Art assets and slot fallback | #77 ART-2; #130 ART-4; #140 ART-1; #141 ART-5 | components/inventory-slot/**, assets/**, utils/art.ts | M | paid art needs the owner approval | Q-19 |
| B28 | Perf: paint and layout cost | #39 PERF-2 | combat-display and floating-text css, node caps | M | trace first | none |
| B29 | Perf: OnPush, trackBy, template getters | #36 CODEUI-3+PERF-3; #37 CODEUI-4+CODEUI-5+META-15 | components/** templates and ts (leaf first) | L | last of the UI batches (touches everything) | none |
| B30 | Bundle, budgets, fonts | #38 CODEUI-6+PERF-1; #131 PERF-4 | angular.json, app-routing.module.ts, index.html, assets/fonts | M | after B31 (dead files) | Q-25 |
| B31 | Dead code and code hygiene | #92 CORE-9+CODEUI-10+PLAY-12+PERF-5; #93 CORE-11; #95 CORE-13; #97 CORE-16; #132 CORE-15 | models/, utils/, app.module.ts, game-save.service.ts stubs, run-history.service.ts, tsconfig.app.json | M | app.module.ts edits after B30 decisions | Q-2 (loadout model), Q-29 (backend path) |
| B32 | Test infrastructure | #3 TEST-1+TEST-11; #58 TEST-6; #81 TEST-3 | karma.conf.js, simulation/balance-report.spec.ts, sim-engine.spec.ts, time/random fixes in specs | S | first test batch (unblocks coverage numbers) | none |
| B33 | Test depth, coverage floor, CSS and template hygiene | #57 TEST-2; #59 TEST-10; #80 CODEUI-7; #82 TEST-5; #133 CODEUI-8; #134 CODEUI-12; #135 TEST-7 | *.spec.ts, src/app/testing/, package.json scripts, styles.css z-index tokens, component css, dev-page/set-conversion refactor | L | after B32; CSS and template parts last | Q-26 (TEST-2, TEST-10) |
| B34 | e2e flows and flake | #15 TEST-8; #40 TEST-9 | e2e/**, playwright.config.ts, tools/smoke/run.mjs | L | after B32 | Q-26 (TEST-8) |
| B35 | Sim tooling for balance decisions | #83 PLAY-10 | simulation/ (scratch spec, target level 150+, seeds 1-10), docs/DEV_REVIEW.md | M | before B22 and B23; the run itself is PM-side | none |
| B36 | God service split | #89 CORE-7 | services/combat-manager.service.ts, player-management.service.ts, new LootRouter/MonsterSpawner/BonusAggregator | L | solo, after every other service batch | none |
| B37 | Dependency upgrade and lint | #16 CODEUI-1; #56 CODEUI-2; #100 CODEUI-9 | package.json, angular.json, tsconfig*, lint config | L | solo, last | Q-24, Q-26 |
| B38 | Accessibility semantics sweep | #87 A11Y-2; #101 CODEUI-11; #113 ITEM-8+A11Y-6; #115 A11Y-5; #136 A11Y-7 | inventory-slot, inventory, app.component (live region), encounter-panel, journal, item-filter (aria) | M | after the UI batches | Q-27 |

Can start now (no owner answer): B3, B5, B7, B19, B28, B29, B32, B35, B36. Partly ready: B1, B2, B4, B8, B9, B11, B14 (the no-question items first), B13, B15, B17, B18, B25.
Suggested order: B32 (unblocks coverage) and B3, B1, B7 first (P1 player impact and data safety); B5, B4, B11, B8 next; page batches B14-B18 after owner answers Q-4, Q-12, Q-13; B19, B29, B20, B33, B36, B37 last because they touch many files.

## Fixed in w4

- ONB-1 class-select Choose button below the fold, and ONB-2 class card overflow at narrow width: fixed by w4 task fu-4 (main-menu.component.css: menu and class select scroll, narrow card overflow). Regression check only needed after B8.
- Related, not fixed: JRN-1 (see header note; batch B3).

## Fixed before w4 (found still fixed by the audits)

- SHELL-4 inventory tooltips mouse-only: no longer reproduces (focusin shows the tooltip; A11Y-7 records it as fixed).
- Many overhaul-audit items listed as "fixed since" in code-core.md (Old audit status), gameplay.md (Old audit table) and ui-onboarding.md: not repeated here.

## Not a defect / owner choice

- SHELL-8, CMB-11, JRN-9: the "Fast (dev)" header toggle in all builds was the owner's explicit choice (goal g-fast-mode, 2026-10-15). Not ranked as a defect. Q-28 asks only whether to confirm or revisit (label, default, 5x badge). The rest of CMB-11 (toggle works, "does nothing without Auto" fixed since) needs no action.
- fu-3 disabled the Angular CLI build cache (angular.json): not a finding.
- ART-6 (128 px icons downscaled to 18-28 px) and ART-7 (alt text mix, no filenames left): audit says no action; kept for the record.
- Checked, no defect (from the audit files): enemy "Level 1" in late (preset artifact), risk policy buttons, compact numbers at 8.8M HP, contrast (0 failures), reduced motion honoured, 0 console errors, no memory leak in 5 min (PERF), 0 broken images, full art coverage (ART).
- Not reproduced: owner-reported class-select freeze (ONB Not covered; fu-4 fixed the scroll cause), JRN-5 "starting level 93 vs 100" unverified, JRN-6 / META-3 "none yet" may be a preset artifact (confirm on a real save; batch B14 should check first).

## Coverage gaps

- No real 1x playthrough, long soak or real-time offline/hidden-tab run; headless Chrome at 1366x768 with a few 1280, 1920 and 400 samples; touch and real devices untested.
- Many pages not viewed at 1280x720 or 1920x1080 (most UI audits); narrow views only for a subset; fresh preset screens behind locked nav not seen.
- Production build behaviour not checked (dev gating of `#/dev`, Fast toggle, prod CPU/memory, gzip on a real host, LCP); CPU and memory measured on the dev build only.
- Late-preset artifacts unconfirmed on real saves ("Level 1" enemies, fractional records level, prestige "none yet", gold kept across reforge).
- Untested interactions: Skills Reset result, Vault Swap result, relic slot 2 equip and locked awaken, complete-set bonuses, Ancient pieces, mastery level-up, Paragon spending, achievement toast, journal daily rollover, a real Reforge-and-Rebirth confirm in the rewards audit.
- Only Warrior played in the UI: Rogue and Mage onboarding, hero art and skill icons unseen.
- Later tutorials (smithing, relics, sets-4, prestige) and the Welcome-back flow with real elapsed time and the 7-day cap not observed.
- Screen reader output not heard; keyboard completion of Smithing, relic equip, research, vault swap and prestige flows untested; contrast of tooltips, disabled states, focus ring, opacity and gradients not computed; touch targets measured on header only.
- Audio never played (code reading only); loudness and mix unknown; 2x DPI rendering not checked; old jpg icons never seen in context (no legacy save preset).
- Sim gaps: prestige, mastery, awakening and Paragon are not modelled; corrupted zones, rare spawns, item generation odds, wall-advisor triggers, bounty templates, achievements counts not audited; sim vs live divergence after the engine rewrite unverified; real-play pacing unknown.
- Code audit read-only: no tsc, lint, unit or sim run in CORE; fight-engine, sim-engine, item-generator, prestige, relic, tutorial and encounter services only grepped; overhaul progression items 3, 6, 8-11, 13, 15, 19-21 not rechecked; set-vault deserialize prototype loss, feature-unlock thresholds vs docs, multi-tab behaviour beyond the code path not examined.
- Tests: real coverage percentages (run failed), slow-spec timings, the 43 time/random sites, untested component list, e2e and smoke flake rates, models and data folders not examined; spec quality of 81 specs beyond counts.
- CSS/template tooling gaps: dead CSS selectors, dead @Input/@Output, per-package bundle breakdown (stats lack modules), measured change-detection cycle count, throttled-CPU or mobile runs, image decode cost, large-run-history save behaviour.
- Fonts: Google Fonts / Material Icons offline behaviour (ligature text fallback) untested; self-hosting is an owner decision per ONB (PERF-4 proposes it).
