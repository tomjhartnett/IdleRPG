# W2-C game-feel handoff (branch lane/game-feel, base e556265)

## Built
- `data/creature-art.ts`: every zones.ts creature/boss -> `crt_<id>` via `KNOWN_CREATURE_ART` (add ids as art lands), else a deterministic `assets/images/monster_<1-7>.jfif` hashed from the name. "Corrupted" prefixes are stripped. `heroImageUrl(heroClassId)`.
- `combat-fx/combat-log.ts`: `floatText`, `logLine` (compactNumber, "(crit)"), `NewEventTracker` (identity-based, so each event animates once). Unknown event types (`ability`, `status`, any `type`) show `name` and/or `amount`; a typed event with neither is skipped. `type:'heal'` or `heal:true` shows green +N.
- `app-floating-text` wraps a portrait: floating numbers (crit big gold, Dodge, heal green) plus hit flash/shake. `app-fx-banner`: level-up, zone (compass icon is ui_zones), boss-clear banners.
- combat-display rewritten: hero/monster portraits, rarity frame from theme tokens, red frame and name plate for rarity 'Boss', HP/mana bars with numbers (compactNumber), combat log (last 8 of 40), recovering overlay with countdown (ui_rest icon), boss-gate banner (ui_boss icon), loot reveal with rarity glow, level-up/zone/boss-clear banners.
- combat-page: 1x/2x/5x buttons (`setSpeed`), passes phase, recoveryRemaining, isBossGated, zone, level, lastBossClear, raw `recentAttacks` as `events`. Below 900px everything stacks (player, monster, log; encounter panel follows) with no horizontal overflow.
- encounter-panel: `afx_<id>.webp` next to each affix (hidden on load error), ui_danger skull on Dangerous.

## Other lanes must
- Bind `[heroClassId]` on `<app-combat-display>`/`<app-combat-page>` (`@Input heroClassId='warrior'` on both; page does not yet forward it from a class source, it binds its own default).
- Header: REMOVE the Fast Mode checkbox (header.component.html ~line 96, `isFastMode`/`toggleFastMode`); the combat page speed buttons replace it.
- Events: ability/status events must carry `source` = side that was hit/targeted, plus `type`, `name`, `amount`.

## Not done
- Icon names used: ui_rest (campfire), ui_boss (war horn), ui_zones (compass); check the art matches. No ui_ icon for level-up (text only).
- Stack order below 900px is player, monster, log, encounter (encounter lives outside combat-display). Mobile layout not viewed in a browser.
- Component CSS budget warnings grew for combat-display and encounter-panel (warnings only).

## Test state
- `npx ng test --watch=false`: 1172/1172 SUCCESS. `npx ng build`: OK (budget warnings only).
