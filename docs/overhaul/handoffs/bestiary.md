# Lane bestiary (W2-D)

Built: Bestiary page is now zone-by-zone. Zone header (name, level band, "Current zone", locked look + lock icon beyond best level), creature card grid (portrait, name; undiscovered = black silhouette + "???" + unlock level), boss card (defeated/first clear from bossFirstClears; "Boss, level N" otherwise). Per-zone "x/5 creatures, boss defeated" and overall "Bestiary: N / 36 discovered". Old bonus text + affix table moved into a "How it works" details disclosure. Mobile: 3-col grid under 480px. Uses compactNumber, CSS tokens.
Component now injects CombatManagerService (bossFirstClears, bossesClearedThisRun) and reads player.level + highestMonsterLevelKilled.

Issues / data gaps (need other lanes):
- Per-creature kill counts do NOT exist: pms.bestiary is keyed by affix suffix, and registerMonsterKill discards the creature name. So cards show no kill count, and "discovered" is derived: best level = max(player.level, highestMonsterLevelKilled); creature i of a zone is discovered at zone.minLevel + i*5; boss "seen" at zone.maxLevel. No peak level is exposed to the page (used best level instead; it resets on rebirth only if player.level does).
- To get real discovery and counts: pms needs a persisted `creatureKills: Record<string, number>` (stripped of "Corrupted" prefix) incremented in registerMonsterKill/combat kill, plus a save field. Then swap `discovered`/`unlockLevel` in zoneViews() for the real record (one place).
- Boss defeated uses bossFirstClears (persisted across rebirth) with boss level = zone.maxLevel+1.

Files touched outside my paths: none.
Not done: Corrupted-cycle display (cycles past level 150 are not shown as separate zones).
Tests: ng test 1197/1197 SUCCESS; ng build passes (existing budget warning only). New specs: all roster entries once, discovered/undiscovered, locked/current zone, boss defeated + total.
