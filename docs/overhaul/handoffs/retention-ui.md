# Lane W4-B retention-ui (branch lane/retention-ui, base e351382)

Built
- Rested XP: player-stats XP bar has a blue rested segment after current XP plus a "Rested +N" tag (OfflineProgressService.restedXp). Welcome Back modal lists "Rested XP stored" when restedGained is set.
- Loot feed: new `app-loot-feed` (last 8 drops: icon, rarity-coloured name, delta, outcome badge) and a 4s jackpot banner on jackpot$.
- Wall advisor: new `app-wall-advisor` card (gate, boss, attempts, "What beat you" DPS vs EHP, counter affixes with afx icons, ranked option buttons, dismiss). Reforge opens its own rebirth-preview; research/smithing emit `navigate` (combat-page re-emits, app.component.goToPage uses header.setPage so the highlight follows); safer policy calls setPolicy('Safe') and clears the card.
- Feed and advisor sit on the combat page under the combat display, above the encounter panel.
- Eager injection: AppModule constructor injects LootFeedService, WallAdvisorService, RecordsService.
- Records: Journal "Records" tab (highest level, reforge rank, win streak, kills, play time, fastest boss clears). "vs best" chip on the combat page after a boss clear ("1m 15s ahead of your best", "Best pace", or behind).
- Titles: shown under the hero name on combat-display (`title` input); picker (None + available titles) above the Journal Achievements grid.
- Specs: loot-feed, wall-advisor, journal (new), plus player-stats, combat-display, combat-page, app.component additions.

Issues
- RecordsService stores the best including the current run, so delta is rarely negative; the chip mostly reads "Best pace" (service behaviour).
- Option buttons use default button styling (first is accent coloured).
- app.component.css and combat-display css exceed the 2 kB budget warning (combat-display already did).

Files touched outside my paths: none. RecordsService save wiring in game-save.service (see advisor handoff) is still needed if not merged.
Not done: jackpot sound. Screenshots at 1400 and 400 fit (scrollWidth 1392/1400 and 400/400); data was injected via ng debug since no wall could be reached.
Test state: ng test 1274/1274 SUCCESS; ng build passes (budget warnings only).
