# UI audit: Skills, Research Bank, Smithing
- Scope: `app-skills`, `app-research-bank`, `app-smithing` (src/app/components/{skills,research-bank,smithing}).
- Method: ran. Dev build, headless Chrome, presets `unlocked` and `late` at 1366x768 and 400x800. Drove: add skill point, buy research upgrade (affordable and can't-afford), select item, Upgrade / x10 / Max in smithing. Not clicked: "Reset skills". Read the three templates and parts of the .ts and .css.
- Base commit: 2cadef2 (wave/w4)
- Counts: P0 0, P1 0, P2 5, P3 7 (12 findings).
- Shots: docs/audit/2026-10/shots/ui-crafting/. Related merged IDs: SHELL-1 (narrow header), SHELL-5 (icon-only nav), SHELL-8 (Fast toggle), CODEUI-5 (no trackBy; skills and smithing use it now), CODEUI-7 (inline styles), CODEUI-11 (a11y).

## Findings

### CRAFT-1 Research buttons have no disabled style, so "can't afford" looks buyable
- Severity: P2 (feedback missing on a purchase screen)
- Category: ux
- Evidence: shots/ui-crafting/research-late.png (14 credits, costs 50 to 6400, all four buttons disabled yet fully coloured). No `.btn:disabled` rule exists outside smithing/prestige (grep of src *.css). research-bank.component.html:53-55, 72-74, 91-93, 110-112. Click does nothing, no message.
- Suggestion: shared disabled style (dim, not-allowed cursor) and show the shortfall ("Need 36 more credits").
- Size: S
- Owner question: no

### CRAFT-2 Research purchase gives no feedback beyond the numbers changing; success is console.log
- Severity: P3
- Category: ux
- Evidence: research-bank.component.ts:32-38 logs to console only. shots/ui-crafting/research-unlocked-after-buy.png: level 0 to 1 and the bar grows; header "25 research" drops to 0 but nothing flashes.
- Suggestion: brief flash or toast on the card; remove console logs.
- Size: S
- Owner question: yes: how celebratory purchases should be (none, subtle flash, toast).

### CRAFT-3 Research page: unexplained currency and unit mismatch
- Severity: P2 (clarity)
- Category: clarity
- Evidence: header says "14 research", page says "Kill Credits", box says "1 credit per monster" (research-bank.component.html:33,121). Title "Bestiary Research Bank" but the nav icon is a flask and Bestiary is a separate page. Cost text "6400 credits" and bonus "+40%" are unformatted/uneven vs the rest of the game's compact numbers (known overhaul: number formatting, docs/overhaul/audit/ui.md:19).
- Suggestion: one name for the currency in header, page and text; say what the page is for at the top.
- Size: S
- Owner question: no

### CRAFT-4 Research upgrades show no next-level preview, and the "How It Works" box is clipped below the fold
- Severity: P3
- Category: clarity
- Evidence: html:45-46 shows current bonus only (no "next: +45%"). At 1366x768 the info box starts at the bottom edge (research-late.png). Inline styles on lines 117-119 (CODEUI-7).
- Suggestion: add "Next: +X%"; move the rules to a short line under the title.
- Size: S
- Owner question: no

### CRAFT-5 Research cost curve and gating (late costs 6400 vs 14 credits)
- Severity: P3
- Category: functionality
- Evidence: research-late.png; html:122 says 5 x 2^level. Balance already covered by PLAY-5.
- Suggestion: see PLAY-5.
- Size: S
- Owner question: yes: see PLAY-5.

### CRAFT-6 Smithing: Upgrade buttons are below the fold at 1366x768 and not reachable without scrolling
- Severity: P2 (core action off-screen; the preview needs scrolling as well)
- Category: ui
- Evidence: shots/ui-crafting/smithing-late-sel.png: preview cut at "+148841 EHP", buttons not visible. The intro paragraph (html:2-7) uses ~100px. Late items have 7 stat lines.
- Suggestion: put preview beside the grid (two columns), shorten the intro, or pin the button row.
- Size: M
- Owner question: yes: layout (side-by-side preview, sticky action bar, shorter text).

### CRAFT-7 Smithing numbers are raw; inconsistent with the header
- Severity: P2
- Category: ui
- Evidence: "Gold (from kills): 8164404" next to header "8.2M gold"; "+148841 EHP"; "x10 (322300 Gold)" (html:13,29,45; ts uses toFixed(0)). Known (overhaul audit): number formatting, docs/overhaul/audit/ui.md:19.
- Suggestion: reuse the compact formatter.
- Size: S
- Owner question: no

### CRAFT-8 Smithing copy: "Gold (from kills)", "Max (1 levels)", button labels with no cost on Upgrade
- Severity: P3
- Category: copy
- Evidence: html:13 (gold now has other sources, e.g. Treasure Hunter, bounty); html:47 `Max (1 levels)` (smithing-unlocked-after.png); the single Upgrade button has no cost while x10 shows cost (cost is in text above).
- Suggestion: "Gold: n"; pluralise; show cost on all three.
- Size: S
- Owner question: no

### CRAFT-9 Smithing: Upgrade gives no confirmation; preview refreshes silently; cannot see the whole item
- Severity: P3
- Category: ux
- Evidence: after clicking Upgrade (smithing-unlocked-after.png) gold drops 1389 to 1149, the level badge goes +1 and the preview moves to +2. No sound or flash and the selected item stays only highlighted. The cell shows only "+n" so there is no item name or current stats; tooltips are mouse only (SHELL-4). Known (overhaul audit): no bulk smithing is fixed since (x10 and Max exist).
- Suggestion: brief flash on the slot, name and current stats in the preview header.
- Size: M
- Owner question: yes: how much feedback (flash, floating "+1", sound).

### CRAFT-10 Smithing can-afford state: only x10 and Max are disabled, with no reason
- Severity: P3
- Category: ux
- Evidence: late and unlocked runs: x10 disabled at 1389 gold, no "need N more" text. smithing.component.css:120 styles disabled; html:30-35. Item slots are clickable divs, not buttons (html:19, CODEUI-11).
- Suggestion: show shortfall; make slots buttons.
- Size: S
- Owner question: no

### CRAFT-11 Skills page: Reset has no confirmation; "+" and cost are cryptic; no skill-point guidance
- Severity: P2 (gold sink 42000 at late, one click, no confirm)
- Category: ux
- Evidence: skills.component.ts:66-68 calls respec at once; html:4-5. Add button is a small grey "+ 10" (skills-late.png), costs only in `title`. Descriptions and "Max rank" lines are fine. Hover tooltips are native `title` (CMB-3). No hint on how points are earned (PLAY-7).
- Suggestion: confirm step ("Refund n points for 42000 gold?"), larger add button, cost text visible.
- Size: S
- Owner question: no

### CRAFT-12 Skills: nothing says which skill is worth it; skills do not match the combat bar order; narrow layout overlaps
- Severity: P3
- Category: clarity
- Evidence: skills-unlocked.png (12 points, 7 skills, no recommendation, no total of what is bought). Narrow: smithing-late-narrow.png: stat panel overlays the page (known: SHELL-1, CMB-9). Page has no title (Smithing has one; Research has a card title).
- Suggestion: add page title and a summary of spent points; fix at the layout level with SHELL-1.
- Size: S
- Owner question: yes: whether to add suggested builds or keep free allocation.

## Not covered
- "Reset skills" click and its refund result; subsequent state after reset.
- Skills page with other classes, locked-skill appearance in the unlocked state beyond the template, keyboard focus order and screen reader checks.
- Smithing items with reforge star badge (late items all show +0 and no star in this preset), Shield/weapon preview lines, Max with fractional rounding.
- 1280x720 and 1920x1080; fresh and early presets (pages are locked there).
- Sound and performance.
