# Pictures and audio audit
- Scope: every image in src/assets (gen webp, old jpg/jfif), coverage vs data, fallback art, scaling, alt text, style consistency, sound cues.
- Method: ran. Node scripts (scratch tools/audit/out/art/static.mjs, cov.mjs) listed assets and dimensions and compared them with art.ts, creature-art.ts, abilities.ts, new-item-art.json and the relic list. Headless harness, early and late presets at 1366x768, every unlocked screen; every `<img>` measured via `g.ev` (naturalWidth, rendered size, alt). Audio read from code only (no playback).
- Base commit: aa7c3c5 (wave/w4).
- Counts: P0 0, P1 0, P2 3, P3 5 (8 findings).

Inventory: 479 webp, 33 jpg, 15 jfif = 527 files, about 4 MB. gen: abilities 24 (128px), creatures 72 (256px: 69 creatures + 3 heroes), items 335 (128px: 72 weapons, 216 armour, 47 accessories), relics 24 (15 relics + 9 currency), ui 24 (14 UI + 10 affix). Largest file 29 KB. Old: 32 jpg at 56x56 plus empty.jpg 43x43, 15 jfif at 270x270. No audio files; sound is synthesized (Web Audio).

Coverage is complete: creatures 69/69 ids have files (the roster spec maps names to them); abilities 17/17 defs have abl_ art; items 84 base ids + 264 extras (new-item-art.json) all resolve to files; relics 15/15 mapped; currencies 9/9; classes 3/3 hero art. The literal-path scan found no missing file in app code (hits like x.webp or sword.jpg are spec fixtures). Runtime: 0 broken images and 0 console errors on 9 screens in late and 4 in early; no `monster_N.jfif` fallback seen.

## Findings

### ART-1 Seven status-effect icons are shipped but never used
- Severity: P3 (dead assets, 7 files)
- Category: art
- Evidence: src/assets/gen/abilities/sts_{bleeding,burning,frozen,hasted,poisoned,shielded,weakened}.webp; no reference to `sts_` in src/app. Combat shows no status icons (shots/art/home-late.png: skill icons and a text log only). Also `gen/items/weapons/off_tome.webp` is not referenced by any pool.
- Suggestion: show active buffs and debuffs with these icons, or leave. Combat layout is in ui-combat.md.
- Size: M (wire), S (ignore)
- Owner question: yes: (a) status icons under the HP bars, (b) log only, (c) delete the files.

### ART-2 Empty equipment slot uses a 43px old jpg stretched to 70px
- Severity: P2 (blur and style mismatch on the main screen at early levels)
- Category: art
- Evidence: inventory-slot.component.ts:17 falls back to `empty.jpg` (43x43, rendered 70x70, measured on early home, journal, bestiary, sets). Shot shots/art/home-early.png (the "Finger" slot). Known (overhaul audit ui.md:7, unlabelled empty slots); the label now exists, the art does not.
- Suggestion: a CSS dashed frame, or a gen webp silhouette per slot; drop empty.jpg.
- Size: S
- Owner question: yes: (a) plain CSS frame, (b) generated slot silhouettes (paid art, needs approval).

### ART-3 Bestiary portraits have empty alt text
- Severity: P2 (66 portraits at 94px, `alt=""`; discovered ones have a caption, locked silhouettes say nothing)
- Category: a11y
- Evidence: player-bestiary.component.html:41 and :49 `alt=""`; image scan on bestiary (early and late). Shot shots/art/bestiary-late.png.
- Suggestion: alt = creature name when discovered, "Undiscovered creature" when not. Other portraits (combat `[alt]=monsterName`, relics, skills, class cards) are fine.
- Size: S
- Owner question: no

### ART-4 Legacy jpg and jfif files remain
- Severity: P3 (about 400 KB, two sources of truth)
- Category: art
- Evidence: src/assets/images holds 32 jpg item icons (56x56) and 15 jfif (270x270). player.jfif and the 7 ability jfifs are not referenced anywhere. monster_1..7.jfif are reachable only through the fallback at creature-art.ts:134, which no roster name hits. The item jpgs load only for old saves holding a bare `Sword_1.jpg` path (assetUrl, art.ts:151), so they are not safe to delete without a save migration.
- Suggestion: delete player.jfif and the ability jfifs (safe). Keep the jpgs until saves migrate.
- Size: S (delete unused), M (migration)
- Owner question: yes: (a) migrate old saves then delete all legacy, (b) keep legacy for compatibility.

### ART-5 Item icons repeat; rarity is only a border colour
- Severity: P3 (variety, not a defect)
- Category: art
- Evidence: 335 item images across 14 slot types and 6 rarities; shots/art/home-late.png shows several near-identical pale or dark icons side by side, told apart by border colour.
- Suggestion: none needed now; more batches or CSS rarity tint are art choices.
- Size: L
- Owner question: yes: (a) more icon batches, (b) rarity glow or tint in CSS, (c) leave.

### ART-6 Small icons are 128px downscaled to 18-28px
- Severity: P3 (crisp at every size tested; fine detail lost)
- Category: art
- Evidence: scan: 128px icons rendered at 18, 20, 26, 28, 44, 48 px; 256px portraits at 94-100px. No upscaling except empty.jpg (ART-2). The clipped skill bar is CMB-3 in ui-combat.md, not repeated.
- Suggestion: none. 64px variants would save bytes but 4 MB total does not need it.
- Size: S
- Owner question: no

### ART-7 Decorative and meaningful alt text are mixed, but no filenames remain
- Severity: P3
- Category: a11y
- Evidence: header currency icons have alt text; loot feed and skill-point icons use `alt=""` beside text (fine). The skill-point gem renders at 48px with empty alt (shots/art/skills-late.png) next to the heading text. The earlier overhaul finding of raw-filename alt text is fixed since.
- Suggestion: none beyond keeping a text name beside every icon. ITEM-8 in ui-items.md covers slot alt text.
- Size: S
- Owner question: no

### ART-8 Sound is synthesized; no cues for equip, bounty, purchases
- Severity: P2 (little feedback for frequent actions)
- Category: functionality
- Evidence: audio.service.ts, no files. Cues: hit, crit, dodge, monsterDeath, playerDeath, levelUp, loot, boss, achievement, reforge, fire, frost, heal, ability. Fired by events kill, death, levelUp, bossClear, rebirth, reinforce, setPieceGained, researchPurchased, relicAscended, achievement unlock, plus polled attacks and abilities (6 per second above 1x, silent at 1000x). Sound toggle and volume are in the header settings popover (header.component.html:108-112), stored in localStorage `idleRpg_audio`, default on at 0.4; the context starts after the first click or key. Missing: item drop or equip, bounty claim, skill purchase, relic equip, UI click, error. Overlaps CMB-10 in ui-combat.md. Playback not tested.
- Suggestion: loot cue by rarity, bounty claim cue, header mute icon (CMB-10).
- Size: M
- Owner question: yes: (a) keep synthesized (no assets), (b) licensed or generated sample files, (c) add a music loop.

## Style consistency
All gen art (items, creatures, abilities, relics, ui) shares one painted dark-fantasy look on dark backgrounds, and reads consistent in shots/art/home-late.png, bestiary-late.png, relics-late.png, skills-late.png. The only outlier in the presets is `empty.jpg` (ART-2); old-save 56px jpg icons would be a second outlier (not shot, no preset has them). Relic icons are small and muted inside the green cards (relics-late.png); a larger icon is a polish option.

## Not covered
- Old jpg icons in context (no preset holds an old-save path; needs a legacy save).
- Early-preset screens behind locked nav; fresh preset; class-select and main-menu art (see ui-onboarding.md); tooltips; 1920x1080 and narrow.
- Rogue and mage heroes and skill icons in play (all presets are warrior).
- Audio playback, loudness and mix (code reading only); 2x DPI rendering.
- Paid generation of any art (not allowed).
