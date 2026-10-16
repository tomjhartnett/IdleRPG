# UI audit: combat screen core
- Scope: combat display, combat FX, skill bar and tooltips, encounter panel (tier, danger, affixes, risk policy), death/recovery, Fast toggle, combat sounds.
- Method: ran the harness (dev build, headless, 1366x768) on fresh, early, unlocked, late; clicked risk policy, hovered skills, toggled Fast, provoked a death (late, Reckless), checked 1280x720 and 400x800. Sounds by code reading only (audio.service.ts). Shots in `docs/audit/2026-10/shots/ui-combat/` (`d/` = that folder).
- Base commit: b839bd1 (branch lane/a-ui-combat from wave/w4)
- Counts: P0 0, P1 0, P2 6, P3 4 (10 findings).

## Findings

### CMB-1 Item tooltip shows while pointer is on a skill icon
- Severity: P2 (wrong content in the tooltip area; suspected, not isolated)
- Category: ux
- Evidence: d/late-skill-hover.png (pointer on skill 2, an "Shadow Dance Jerkin" item tooltip is drawn over the combat card); d/late-risk-last.png (ring tooltip stuck during the death state). Steps: late, move pointer from the lower area to a skill icon.
- Suggestion: hide the item tooltip on mouseleave of the drop/loot-feed row; show a skill tooltip on skill hover.
- Size: S
- Owner question: no

### CMB-2 Skill bar is tiny and clipped inside the player card
- Severity: P2 (key combat info cut off)
- Category: ui
- Evidence: d/late-skill-hover.png: 28px icons, first and last icon cut by the card edges, only 5 visible; skill-bar.component.html:1-8. Fresh and early show no bar at all, with no hint that skills exist or where to get them.
- Suggestion: wrap or scroll the bar, enlarge icons, show a "No skills equipped" hint when empty.
- Size: M
- Owner question: no

### CMB-3 Skills have only a native `title` tooltip
- Severity: P3
- Category: ux
- Evidence: skill-bar.component.ts:80-84 `label()` string (name, mana, cooldown, description) used as `title`; `app-skill-tooltip` is only used by the Skills page (skills.component.ts:86-90). Native tooltips are slow, unstyled, absent on touch. Mana cost 3780 vs 101K mana shown in `no-mana` state with no text.
- Suggestion: reuse the styled tooltip on the combat bar.
- Size: S
- Owner question: no

### CMB-4 Tier description contradicts the danger chip
- Severity: P2 (clarity; the two labels measure different things but read as one)
- Category: clarity
- Evidence: d/late-skillhover.png and d/late-skill-hover.png: tier "WEAK ... Almost always a win." under a red "Dangerous" chip; "Item quality -9%" beside it. encounter-panel.component.html:30-41, models/encounter.model.ts:48 (tier text is about level, chip is about fight outcome).
- Suggestion: rename one (for example tier = "Enemy level", chip = "Your odds") or show only the chip's sentence.
- Size: S
- Owner question: yes: (a) rename labels, (b) drop the tier sentence, (c) merge into one rating.

### CMB-5 Item filter panel is cut off under the combat card
- Severity: P2
- Category: ui
- Evidence: d/early-combat.png, d/fresh-skillhover.png: panel ends at the "Prioritise" row, "Advanced: stat weights" is hidden (visible only in d/early-narrow.png). Raw weight inputs on the main screen: known (overhaul audit, ui.md l.5).
- Suggestion: give it a scroll area or move it to the Menu/Loadout.
- Size: S
- Owner question: yes: keep on the combat screen (compact) or move off it.

### CMB-6 Encounter panel bottom is clipped at 1366x768
- Severity: P2
- Category: ui
- Evidence: d/late-skillhover.png: second affix and the "Steering toward safer encounters after N losses" notice sit under the fold (late shows only one row, notice half cut); notice text read in DOM (2 losses). encounter-region in combat-page.component.css.
- Suggestion: scroll inside the region or reserve height, put the notice above the affix list.
- Size: M
- Owner question: no

### CMB-7 Death shows two competing messages and no cause
- Severity: P2
- Category: ux
- Evidence: d/late-risk-last.png (late, Reckless, HP 0): left column "You lose! Click to try again" + Try Again button, while the log has a "Recovering... 2s" overlay counting down on its own, and the panel says "Steering toward safer encounters". Nothing says what killed you or that recovery is automatic; log hidden behind the overlay.
- Suggestion: one state line ("Defeated by X; resuming in 2s") and keep the button only if recovery is not automatic.
- Size: M
- Owner question: yes: auto-resume after countdown vs wait for click vs both (button skips the countdown).

### CMB-8 Floating damage text covers the monster name
- Severity: P3
- Category: ui
- Evidence: first late capture (floating "153.2K!" over "Burning Treant of the Nimble"); combat-fx floating-text. Stacking of two crits unreadable at late damage.
- Suggestion: offset numbers above the portrait or fade faster at 5x.
- Size: S
- Owner question: no

### CMB-9 Narrow (400px) layout overlaps
- Severity: P2 (mobile unusable)
- Category: ui
- Evidence: d/early-narrow.png: header icons overlap the gold/research text, log text bleeds under the filter panel ("(21.33 DPS)" through the log), risk policy cut at the bottom. Known (overhaul audit, ui.md l.34 responsive).
- Suggestion: media query for the combat page and header.
- Size: L
- Owner question: yes: support mobile widths or set a minimum width.

### CMB-10 Sound: present, but limited and hard to find
- Severity: P3
- Category: ux
- Evidence: code only. audio.service.ts: cues hit/crit/dodge, monsterDeath, playerDeath, levelUp, boss, ability (fire/frost/heal), loot only for set piece, research, relic (l.86-97); default on at 0.4 (l.11-12); needs a first gesture; hit sounds throttled to 6/s above 1x, none at speed >= 1000. Toggle and volume live in the Menu (header.component.html:108-112). "No sound anywhere" in the overhaul audit is fixed since. Not heard: normal item drop has no cue, no cue for gate boss warning or recovery end.
- Suggestion: loot cue by rarity, mute icon in the header.
- Size: S
- Owner question: yes: which events deserve a cue; mute control in header or Menu only.

### CMB-11 Fast toggle works; label is dev-only wording
- Severity: P3
- Category: copy
- Evidence: toggle sets speed 5 immediately (checked via combat manager, d/late-fast.png); "Fast Mode does nothing without Auto" is fixed since (app.component.ts:171-183). Label "Fast (dev)" (header.component.html:96-97) is dev-build only per README. No on-screen cue (for example a 5x badge) that speed is raised.
- Suggestion: confirm the toggle is hidden in release builds; consider a 5x indicator.
- Size: S
- Owner question: no

## Checked, no defect
- Enemy "Level 1" in late: NOT reproduced as a bug. Late showed Level 357, 391, 449 (encounter panel and combat card agree); level comes from `_currentMonster.level` (combat-page.component.ts:74-76, encounter-panel.component.ts:54-56). The earlier quirk is only the generated state.
- Risk policy buttons respond at once, active state and hint line update (d/fresh-skillhover.png Reckless); affix icons and tier badges render; compact numbers work at 8.8M HP; no console errors in any run.

## Not covered
- Mid-tier presets beyond one 20 s pass each; no long idle soak; touch input; keyboard focus order and screen reader behaviour; actual audio playback (code reading only); boss gate banner and rare-spawn (goblin) tags not observed live; 1920x1080; combat FX banner (level-up) timing.
