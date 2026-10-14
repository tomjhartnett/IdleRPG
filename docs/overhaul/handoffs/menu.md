# W3-D menu handoff (branch lane/menu, base d4d18ee)

## Built
- Title: hero portrait row, "Idle RPG", tagline; phone layout via media query.
- Slot metadata gains optional `classId`, `reforgeRank` (best equipped), `weaponTier` (Main Hand rarity), written by `extraMetadata()` (exported, save-load.service.ts) on every save. Old metadata renders fine (no portrait/class/gear).
- Slot cards: class portrait, class name, level, "Reforge +N" or "<tier> weapon", zone name (zoneForLevel), "2h ago" (full date in title). Import/Export/Delete/backup untouched.
- Class picker: portrait cards (article, real buttons, focus ring), playstyle, growth, passive, five skills with icons/unlock levels, "Choose X" and "Back". `classSelected` and navigation unchanged. Broken images hidden via (error).
- Tooltip: item icon beside the name (`assetUrl(item.imagePath)`), hidden on load error.
- Specs: save-load-metadata.spec.ts (new), main-menu spec (old/new metadata, class cards, choose/back).

## Gate
- `ng test`: 1201 SUCCESS, 0 failed. `ng build`: passes (only existing CSS budget warnings).

## Notes
- Old saves get class/gear fields only after their next save.
- Ability icons still 404 until art ships (hidden, 404 warnings in Karma log).
- No files touched outside my paths.
