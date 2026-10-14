# Handoff: art-items (lane/art-items, base 0334c38)

## Built
- `src/app/data/art.ts`: single game-concept to art map (paths relative to /assets/).
  - `ITEM_ICON_POOLS[type]` -> `ItemIcon {id, noun, path}` for Sword, Dagger, Offhand Dagger, Mace, Shield and every armour/accessory slot.
  - `pickItemIcon(type, rand?)`, `relicIconPath(relicId)` (`RELIC_ICONS` r1..r20 -> rel_*), `CURRENCY_ICONS` / `currencyIconPath(key)`
    (gold, research, setToken, prestige, skillPoint, reforge, chest, bounty, achievement).
  - `assetUrl(path)`: "gen/..." -> `/assets/gen/...`, bare legacy names (`Sword_1.jpg`) -> `/assets/images/...`.
- Item generator: `generateItem` picks an icon from the pool, stores its `gen/items/...webp` path as `imagePath` and
  names the item after the icon noun ("Rare Scimitar of the Bear"). `getRandomName(..., noun?)`, `pickIcon`, `getRandomImage(type, icon?)`.
  The legacy name draw is still made so seeded sim RNG streams are unchanged. Unknown types fall back to old jpg paths.
  Set items keep their set names but get painted icons.
- Serialization needed no change (imagePath string round-trips); old saves keep jpg paths and still render via `assetUrl`.
- Inventory slot renders via `assetUrl`, `object-fit: contain`, dark background. Tooltip has no image, untouched.
- Icons shown: relic cards (48px, `iconFor`), header gold/research, journal bounty rewards (gold, research, set token),
  set-conversion token, prestige XP, research-bank credits, smithing upgrade button (cur_reforge anvil), skills points gem.
- Specs: generator pool/name match for every slot, serialization round-trip of new and legacy paths, relic-page icon render, art.spec.ts.

## Not done
- Creature and hero portraits for the combat view (combat lane). `assets/gen/creatures/*` and `off_tome` unused.
- Tooltip shows no icon; chest/achievement/bounty currency icons are mapped but only bounty rewards use some.

## Files touched outside my paths
- None (only item-generator spec/service, component html/css/ts in my list, new data/art.ts + art.spec.ts).

## Test state
- Full `ng test`: 1187 pass, 1 fail ("should award extra gold from milestone bosses" in combat-manager-rewards.service.spec.ts);
  it fails identically on base 0334c38, so it is pre-existing.
- `ng build`: see final report.
