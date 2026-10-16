# UI audit: Sets (conversion, vault, mastery) and Relics
- Scope: Item Sets page (set-conversion), Set Item Vault (loadout-manager), set mastery row, Relics page (relic-page); early, unlocked, late presets; 1366x768 and 400x800.
- Method: ran dev build headless (presets early/unlocked/late), scratch drivers: roll a set piece, equip, relic equip/re-click, awaken, narrow layout, forced vault page; read templates/CSS/TS.
- Base commit: b839bd1 (lane branch from wave/w4)
- Counts: P0 0, P1 1, P2 6, P3 6 (13 findings).

Shots: docs/audit/2026-10/shots/ui-sets-relics/. Shell/narrow issues: SHELL-1 not repeated; template perf, inline style, a11y: CODEUI-4, CODEUI-7, CODEUI-11.

## Findings

### SETS-1 Set Item Vault page is unreachable
- Severity: P1 (a whole feature, with its Swap action, has no entry point)
- Category: functionality
- Evidence: header.component.html:42 ("Loadouts button hidden - merged with Item Sets page"); app.component.html:46 renders it only when currentPage==='loadouts'. Late-preset nav labels have no vault entry. Reached only by forcing currentPage (shots/vault-late.png). Sets help text says "it's in your vault" but the vault is not merged into the Sets page; only the Sets "Equip" button remains.
- Suggestion: link the vault from Sets, or delete it and its copy.
- Size: M
- Owner question: yes: (a) add a Vault tab/section on Sets, (b) retire the vault (Sets "Equip" covers it), (c) restore a header button.

### SETS-2 Relic cards show no state: equipped, ascended and unequipped look alike
- Severity: P2 (late preset: all 15 cards green while "Slot 1: Empty")
- Category: clarity
- Evidence: relic-page.component.css:45-46 (`.equipped` and `.ascended` share border #4fc75d; ascended also 50% opacity). shots/relics-late.png. No text badge ("Equipped", "Ascended"); colour only.
- Suggestion: text badge per card, distinct colours, mark passively active relics.
- Size: S
- Owner question: no

### SETS-3 No way to unequip a relic; re-clicking the equipped relic does nothing
- Severity: P2 (dead end, no feedback)
- Category: ux
- Evidence: relic-page.component.ts:56-63 onEquip; unlocked preset, click equipped card twice: slot bar unchanged. Slot 2 cannot be cleared either. Ascended cards ignore clicks silently (css:46 cursor only).
- Suggestion: toggle to unequip or explicit button; tooltip on ascended cards ("Already active").
- Size: S
- Owner question: yes: is unequip wanted, and does a relic keep its XP when swapped out.

### SETS-4 Equipping a relic gives no confirmation or explanation of what is lost
- Severity: P2
- Category: ux
- Evidence: relic-equip-unlocked.png: click only changes a border. No toast. Description (relic-page.component.html:3-5) explains levelling but not that only equipped relics gain XP.
- Suggestion: toast "Equipped X (Slot 1)"; hint on how XP accrues.
- Size: S
- Owner question: no

### SETS-5 Awakening spends materials in one click, no confirm, preview or can't-afford reason
- Severity: P2 (irreversible rising spend)
- Category: ux
- Evidence: relic-awaken-late.png (materials 76 to 71, card gains star, label becomes "Awaken ★2 (8)"); relic-page.component.html:33-36. "(5)" has no unit; no preview of the new value; `[disabled]` has no reason text.
- Suggestion: label "Awaken ★1: 5 materials, +20%"; tooltip when unaffordable.
- Size: S
- Owner question: yes: confirm dialog, undo window, or none.

### SETS-6 Relic numbers are unformatted or misleading
- Severity: P2 (raw floats look broken)
- Category: copy
- Evidence: unlocked preset shows "353.36929499999997 / 363 XP" (relic-page.component.html:25 prints relic.xp raw); level-1 relics show "0 s Attack Speed" (Keystone of Swiftness) which reads as no effect and "0.1 % Armor". Late: "25035 / 29374 XP" lacks the K/separator format used elsewhere.
- Suggestion: floor XP; format with the shared number formatter; show small effects with enough precision.
- Size: S
- Owner question: no

### SETS-7 Sets page is one very long scroll, help box fills the first screen
- Severity: P2
- Category: ux
- Evidence: shots/sets-roll-late.png, sets-section-late.png; set-conversion.component.html:38-48 (help), 60-135 (7 sets, six tiles each plus bonuses). Counts exist only per set; no jump links or owned/missing filter.
- Suggestion: collapsible help, tabs or accordion, compact rows.
- Size: M
- Owner question: yes: tabs vs accordion vs compact grid.

### SETS-8 Roll flow: no can't-afford explanation, transient generic result
- Severity: P2
- Category: ux
- Evidence: early/unlocked: roll button disabled with 0 tokens, no "need 15, have 0" (html:21-23). After a roll (sets-roll-late.png, tokens 307 to 292) the result is one plain line with a generic grey armour icon, no Equip button, and the rolled set (Eternal Wanderer) is far down the page.
- Suggestion: show shortfall; Equip / scroll-to action in the result; rarity-coloured frame.
- Size: S
- Owner question: no

### SETS-9 Mastery row is shown at 0 while locked
- Severity: P3
- Category: clarity
- Evidence: sets-early.png; set-conversion.component.html:75-80 (`mastery-locked` line at level 300 above a normal-looking bar). "kills with all 6 worn" is a small suffix; what "+x% set bonuses" multiplies is not explained.
- Suggestion: dim or hide until unlocked; add a tooltip.
- Size: S
- Owner question: no

### SETS-10 Help text does not match the display
- Severity: P3
- Category: copy
- Evidence: html:41-44 says green/red borders; owned tiles use item rarity frames (app-inventory-slot), not green; "all 6 pieces" is hard-coded; "gold frame" for Ancient. Rarity colour confusion is known (overhaul audit, ui.md).
- Suggestion: derive text from data; match real styling.
- Size: S
- Owner question: no

### SETS-11 Uncollected tiles are identical "?" placeholders with no hint where to get them
- Severity: P3
- Category: art
- Evidence: sets-section-late.png: six red "?" tiles, no silhouette, boss level or set art. Placeholder-grade art is known (overhaul audit, ui.md).
- Suggestion: slot silhouettes or set icon; "drops from boss level N".
- Size: M
- Owner question: yes: spend art effort here or not.

### SETS-12 Narrow layout: Sets and Relics content overlaps the stats panel
- Severity: P3 (secondary to SHELL-1)
- Category: ui
- Evidence: shots/sets-narrow-late.png, relics-narrow-late.png (page text drawn over the "Attacks" block).
- Suggestion: fold into the shell narrow-width fix.
- Size: M
- Owner question: no

### SETS-13 Relic page scrolls inside a fixed-height host with no cue; locked slot 2 is faint
- Severity: P3
- Category: ui
- Evidence: relic-page.component.css:66-67 (host height calc, inner overflow). relics-late.png cuts the third row mid-card. "Slot 2: Unlocks at reforge rank 3" is faded italic (css:70); "Slot 2" buttons (html:38-39) appear only once unlocked, so no preview.
- Suggestion: scroll cue; clearer locked-slot box.
- Size: S
- Owner question: no

## Not covered
- Equipping a collected set piece with an active set bonus (late preset has no complete set); Ancient pieces; mastery level-up and 6-piece worn state.
- Vault Swap result (page was forced via currentPage; no shot kept) and upgrade-on-equip behaviour.
- Relic ascension at level 50 live, slot 2 equip (reforge rank 3), awaken-locked card, can't-afford awaken.
- 1920x1080 and 1280x720; keyboard/a11y pass; hover tooltips on set tiles.
