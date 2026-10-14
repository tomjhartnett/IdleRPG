# Lane W3-H wiring (branch lane/wiring, base e9a204b)

Built
- Skills page: header "Skills" button (badge + flash when unspent points can raise a skill, `skillPointsReady`), `<app-skills>` rendered for page `skills`. `class-skills-2` tutorial targets `app-header button[aria-label="Skills"]` (added to the spec allow-list).
- Smithing: `notifyReinforced(finalLevel)` once per click inside `upgradeSelectedItemBy` (covers x1, x10, Max).
- Audio: Sound checkbox + volume slider in the header settings popover (HeaderComponent injects AudioService).
- Hero portrait: CombatPage `heroClassId` is now a getter defaulting to `player.classId` (still overridable by @Input). No app.component change needed.
- Bestiary: discovery and a "N kills" label use `getCreatureKills(name)` (bosses too; boss also counts as seen with kills > 0). Old saves with no per-creature kills show creatures as undiscovered until re-killed.
- Creature art: `KNOWN_CREATURE_ART` = the whole folder; `ID_OVERRIDES` maps every roster name. Judgement mappings: Frost Wolf -> snow_leopard, Succubus -> vampire, Swamp Hag -> hag (no exact art). New spec asserts every zones.ts creature/boss maps to a file in the folder list (list is hard-coded in the spec; add new art there). `.jfif` fallback only for unknown names.

Skip All root cause
- Not a loop: `skipAllTutorials()` and the queue are not re-entrant. The overlay's `skipAll()`/`skip()` called `window.confirm()`, a native modal that nobody answers in headless Chrome, so the page froze. Replaced with a two-step in-page confirm (first click arms the button "Turn off all tutorials? Click again" plus Cancel; second click runs). `skip()` no longer confirms. Verified in headless Chrome. Spec: `skipAllTutorials` terminates, no current tutorial, idempotent.

Screenshots (1400 and 400): Skills page, popover (sound + slider), warrior portrait OK. Seen but not mine: the "Loot waiting" badge on the Combat button clips at 400 width.

Files touched outside my paths: none (specs updated: header, player-bestiary, creature-art, tutorial.service).
Not done: Mage/Rogue portrait not screenshotted (only the shared binding).
Tests: ng test 1233/1233 SUCCESS; ng build passes (existing budget warning).
