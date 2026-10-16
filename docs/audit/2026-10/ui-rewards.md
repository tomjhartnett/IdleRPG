# UI audit: rewards loop
- Scope: loot prize panel (equip/discard), auto-equip and item filter, loot feed, next goal, wall advisor, boss gate, reforge and rebirth preview, Undo Last Equip.
- Method: ran the harness (dev build, headless, Fast on) on early, unlocked and late presets at 1366x768 and drove real clicks (equip, discard, auto-equip off/on, rebirth open/Esc/Not yet, advisor option). Read the templates cited. No code changed.
- Base commit: b839bd1
- Counts: P0 0, P1 2, P2 6, P3 2 (10 findings).
- Balance of drops and advice: see docs/audit/2026-10/gameplay.md (not repeated). Shots: `docs/audit/2026-10/shots/ui-rewards/`.

## Findings

### RWD-1 Equip and Discard buttons are below the fold of the prize panel
- Severity: P1 (the core reward action is hidden at the default 1366x768)
- Category: ux
- Evidence: shots/ui-rewards/prize.png. The panel is 424 px high (player-info-panel.component.css, `.comparison-container` height 100%, overflow-y auto) but its content is 698 px: Equip is at y=553 and Discard at y=580, the panel ends at y=504. "Current Item" is cut at its rarity line; Stat Changes (the reason to choose) are further down. No scroll hint. Repro: early preset, Auto-discard off, wait for a drop. Template player-info-panel.component.html:36-70.
- Suggestion: sticky footer for the buttons, or put the two cards side by side, compact the cards, put stat changes above.
- Size: M
- Owner question: no

### RWD-2 Prize panel offers Equip/Discard for items already auto-discarded
- Severity: P1 (panel contradicts the feed; buttons act on a destroyed item)
- Category: functionality
- Evidence: shots/ui-rewards/panel-vs-feed.png. With auto-discard on (the default), 4 of 4 sampled prizes showed "You win! Here's your prize" with Equip/Discard while the feed top row for the same item said "Discarded: worse". Clicking Equip equipped the "discarded" item (Rusty Chain Mittens, delta -8) and the feed row still said "Discarded: worse". player-info-panel.component.html:3-40, loot-feed.component.html:14.
- Suggestion: hide the panel (or say "Auto-discarded, nothing to decide") when the outcome is not pending; update the feed row on manual override.
- Size: M
- Owner question: no

### RWD-3 Feed shows "Discarded: worse" next to a positive upgrade delta
- Severity: P2
- Category: clarity
- Evidence: early run: "Tarnished Stiletto ... +12.3 Discarded: worse", "Chipped Estoc ... +16.6 Discarded: worse", "Rugged Poniard +10.2 Discarded: worse". loot-feed.component.html:13-14. Probably main-hand (auto-equip excludes Main Hand), but a green + beside "worse" reads as a bug.
- Suggestion: for main-hand upgrades the filter does not take, show a pending prize or reword the label.
- Size: S
- Owner question: yes: (a) keep prompting on main-hand upgrades, (b) auto-equip main hand too, (c) only relabel.

### RWD-4 Feed outcome stays "Waiting" after you equip or discard
- Severity: P2
- Category: ux
- Evidence: shots/ui-rewards/after-equip.png: the Coat row says "Waiting" after Equip was clicked and the slot changed. loot-feed.component.ts:12 has no post-click update.
- Suggestion: update the entry on equip/discard (Equipped / Discarded for skill point).
- Size: S
- Owner question: no

### RWD-5 Little feedback for Equip/Discard beyond the panel emptying
- Severity: P2
- Category: ux
- Evidence: after-equip.png: the panel returns to "Item comparisons will appear here after combat"; no toast, no slot highlight. Discard promises 1 skill point but I found no skill-point count in the stats panel (only on the Skills page, advisor-after-opt1.png).
- Suggestion: brief flash on the changed slot, a "+1 skill point" toast, unspent points in the Progress block.
- Size: M
- Owner question: no

### RWD-6 Auto-equip checkbox vanishes when Auto-discard is off
- Severity: P2
- Category: clarity
- Evidence: prize.png vs early-4.png. item-filter.component.html:8-13 (`*ngIf="autoFilterItems"`); the Prioritise presets are hidden the same way (line 24). The player cannot tell auto-equip is silently disabled.
- Suggestion: show it disabled with a reason ("needs auto-discard"), or decouple.
- Size: S
- Owner question: yes: (a) keep the coupling but show it disabled, (b) make auto-equip independent.

### RWD-7 Item Filter box is clipped; Prioritise row and Advanced weights cut off
- Severity: P2
- Category: ui
- Evidence: early-4.png, advisor.png (box ends mid "Prioritise" row; "Advanced: stat weights" unreachable). item-filter.component.html:24+.
- Suggestion: scroll the right column or move the filter into a popover.
- Size: M
- Owner question: no

### RWD-8 Undo Last Equip is an unstyled white default button over the stats panel
- Severity: P2
- Category: ui
- Evidence: advisor.png, after-equip.png (white bar overlaps the stats panel bottom; other buttons are themed). player-stats.component.html:44, player-stats.component.css:94. Hidden via `visibility`, so it reserves space; no hint of what it undoes.
- Suggestion: theme it; label it with the item ("Undo: equip Rusty Mittens").
- Size: S
- Owner question: no

### RWD-9 Rebirth preview: Escape does not close it, combat keeps running, footer clipped
- Severity: P2
- Category: a11y
- Evidence: unlocked-rebirth.png, late-rebirth.png. Scripted: modal still open after Esc, "Not yet" closes it. Left open, the unlocked run went from level 13 to 25 behind it. `.rebirth-panel` is max-height 88vh with its own scroll (rebirth-preview css:74-75; content 714 vs 674 px) so "Not yet" / "Reforge and Rebirth" sit half cut at 1366x768. Backdrop click is the only other dismiss (rebirth-preview.component.html:23).
- Suggestion: Esc handler, role=dialog and focus trap, sticky footer.
- Size: M
- Owner question: yes: pause combat while the preview is open, or keep it live.

### RWD-10 Smaller items (boss banner, advisor placement, copy, next goal)
- Severity: P3
- Category: ui
- Evidence: (a) advisor.png: the boss-gate banner (combat-display.component.html:6) covers the boss name and top of the portraits; the advisor overlay (combat-page.component.html:72) sits over the Risk Policy panel while its "Switch to the Safe policy" option points at it. Floating numbers over portraits: known (overhaul audit). (b) wall-advisor.component.html:6 says "{{bossName}} has beaten you N times" but the name is the current monster; the unlocked run said "Twisted Crocolisk of Fortitude" (a regular mob) at gate 25. (c) A clipped orange pill above the Combat nav icon after leaving combat (advisor-after-opt1.png, top-left). (d) Next goal is truncated at 420 px (next-goal.component.ts); at late, "Claim bounty x99" always wins (pickNextGoal), so boss, reforge and research hints never show. (e) Hover tooltip stays on screen with a still cursor (early-4.png, late-combat.png); likely a harness effect, not confirmed in a real browser. (f) Inventory slots are image-only, alt=filename: known (overhaul audit).
- Suggestion: banner above portraits and advisor beside the policy buttons; wording by cause; fix pill clip.
- Size: S
- Owner question: yes (d): should a claimable bounty always outrank boss/reforge goals, or should goals rotate?

## Not covered
- Real-save behaviour and the `late` preset quirks; narrow (400x800) and 1920x1080 views; Journal bounty claiming; reforge confirm outcome (never clicked Reforge and Rebirth); Smithing and Relic pages; auto-absorb and vault outcomes; Safe/Reckless boss runs beyond the first advisor; sound; the "Try Again" loss message; any skill-point counter in the stats panel (not located).
