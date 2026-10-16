# UI audit: character and items
- Scope: player stats panel, inventory slots, item tooltip and drop comparison, item filter and weights, loadout manager (Set Item Vault).
- Method: ran headless (dev build, harness presets early/late, 1366x768 plus 1280/1920/narrow); hovered and focused slots, drove every filter control and weight input, played early in fast mode to catch drops, opened the vault page by calling `goToPage('loadouts')`. Stat numbers checked against the model via `g.ev` (str/sta/agi/int/spi/armor/crit/HP/DR/EHP/dodge all match, early and late). Templates and TS read.
- Base commit: b839bd1 (branch lane/a-ui-items off wave/w4).
- Counts: P0 0, P1 1, P2 6, P3 4 (11 findings).

## Findings

### ITEM-1 Set Item Vault ("loadout manager") has no way in
- Severity: P1 (a built feature is unreachable)
- Category: functionality
- Evidence: app.component.html:46 renders it only for `currentPage==='loadouts'`; nothing calls `goToPage('loadouts')` (grep of src/app) and no header item exists (late nav: Combat..Prestige, Settings). Shot: shots/ui-items/vault-late.png (reached only by calling the method). Known (overhaul audit) ui.md l.28 ("merged into Sets"): the vault is not on the Sets page either (Sets page shows collection only).
- Suggestion: link it from Item Sets, or remove the dead component.
- Size: S
- Owner question: yes: (a) tab/section inside Item Sets, (b) own header icon when a set item is owned, (c) delete it

### ITEM-2 No save/load/rename/delete loadouts, no sort, no bag
- Severity: P2 (the expected workflow does not exist)
- Category: functionality
- Evidence: loadout-manager.html is only a per-slot vault swap. `loadouts: []` is saved (save-load.service.ts:203) and loadout.model.ts exists but has no UI. Inventory is 14 equipped slots only (inventory.html:1-14): drops auto-equip or auto-discard, so "inventory full" and sort do not apply.
- Suggestion: confirm this is intended; if loadouts are wanted, the model is ready.
- Size: L
- Owner question: yes: (a) build named loadouts, (b) drop the dead model and save field, (c) leave

### ITEM-3 Item filter panel clips its own controls
- Severity: P2 (key controls hidden at the default size)
- Category: ui
- Evidence: late 1366x768: `.filter-area` scrollHeight 152 vs clientHeight 112, overflow auto; the "Prioritise" row is cut and "Advanced: stat weights" is invisible until scrolled (shots/ui-items/main-late.png, compare-early.png). Known (overhaul audit) ui.md l.5 (weight panel on the main screen) still open.
- Suggestion: give the panel its natural height or move it to Settings.
- Size: S
- Owner question: yes: keep on combat screen (taller) or move to Settings

### ITEM-4 Weight inputs accept invalid values and clear to null
- Severity: P2
- Category: functionality
- Evidence: item-filter.html:35 declares min 0 / max 999, but -5 and 1500 are stored as typed (weights[0].weight read via g.ev); an empty field stores null. Any edit flips the preset chip to "Custom" (correct) but "Custom" is a non-clickable span (l.24) styled like a button. Shot: filter-adv-late.png.
- Suggestion: clamp on input, treat empty as 0, style Custom as a label.
- Size: S
- Owner question: no

### ITEM-5 Undo Last Equip button unstyled; stat list scrolls unseen
- Severity: P2
- Category: ui
- Evidence: shots/ui-items/compare-early.png: white default-browser button overlapping the bottom stat rows (player-stats.html:44). Stats scroll inside `.stat-container` (660 vs 597 px at 1366x768) with no visible scrollbar, so Damage Reduction and Effective HP are cut off (main-late.png) and the scroll is undiscoverable.
- Suggestion: style it like the other buttons, add a scroll affordance or trim the list.
- Size: S
- Owner question: no

### ITEM-6 Hover tooltip has no comparison with the equipped item
- Severity: P2 (core gearing decision)
- Category: ux
- Evidence: tooltip.component.html shows only the hovered item; the only comparison is the post-fight panel (player-info-panel.html:1-50, Stat Changes list). The tooltip lands on top of the neighbouring slot column (shots/ui-items/tip-early-0.png). Focus on a slot also shows it (tested), improving ui.md l.33.
- Suggestion: show deltas versus the equipped piece, anchor the tooltip clear of the slots.
- Size: M
- Owner question: yes: delta lines in tooltip, side-by-side tooltip, or leave

### ITEM-7 Narrow viewport (400x800) overlaps stats and combat
- Severity: P2
- Category: ui
- Evidence: shots/ui-items/main-narrow.png: header buttons overlap gold/research text; stats attack lines show through the combat log and the "Recovering" overlay.
- Suggestion: decide whether narrow widths are supported.
- Size: L
- Owner question: yes: support narrow or set a minimum width

### ITEM-8 Rarity and set status colour-only on slots; alt text is the item name
- Severity: P3
- Category: a11y
- Evidence: inventory-slot.html:2; rarity is a border colour (main-late.png). Known (overhaul audit) ui.md l.4, l.32. The tooltip does show a rarity label.
- Suggestion: add a rarity word or glyph to the slot badge.
- Size: S
- Owner question: no

### ITEM-9 Stats panel wording nits
- Severity: P3
- Category: copy
- Evidence: player-stats.html:10 "XP 1684 / 47.0K" mixes raw and compact numbers in one line; Gold is shown in both the header and the panel; the two attack blocks have no weapon names (main hand / off hand).
- Suggestion: label attacks, use compact numbers consistently.
- Size: S
- Owner question: no

### ITEM-10 Vault page: inline styles, hard-coded "6 pieces", no swap feedback
- Severity: P3
- Category: ui
- Evidence: loadout-manager.html many inline styles and fixed colours (l.11, 22, 40); "/6 pieces" hard-coded (l.24) and in tooltip.html:21; Swap gives no confirmation beyond the list changing. "Total Vaulted Items: 3" is a count across all slots but is not explained next to "No set items stored" rows (vault-late.png).
- Suggestion: move styles to CSS, derive 6 from set data, add a swap toast.
- Size: S
- Owner question: no

### ITEM-11 Unclaimed manual drop vanishes; loot feedback otherwise good
- Severity: P3
- Category: ux
- Evidence: compare-early.png: auto-equip/discard shows in "Recent drops" with +/- score and Equipped/Discarded chips (works). The manual comparison panel appears only while combat is idle (player-info-panel.ts:28-37); in fast mode the next fight removes it and the item is gone without notice (the Equip click in my run timed out because the panel detached).
- Suggestion: say what happens to an unclaimed drop.
- Size: S
- Owner question: yes: keep, or hold the drop until chosen

## Not covered
- Real mouse-wheel scroll of the stats panel; touch input; the Rebirth preview dialog; ancient, reforged and +N badge visuals (code read only); 1280x720 and 1920x1080 shots taken but not inspected; manual Equip/Discard click result not verified (panel vanished); set-bonus tooltips (no set item equipped in the presets); inventory-full and sort (do not exist, see ITEM-2).
