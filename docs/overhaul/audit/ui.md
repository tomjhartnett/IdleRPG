# UI/UX audit (base 49636db ok). Paths under src/app/components unless noted. No code run.

## A. August playtest items
- Loot prompt icon-only: FIXED partly. player-info-panel.html:4-27 has "You win!", "New Item"/"Current Item" labels, Equip/"Discard for skill point" buttons, stat diff list. Still: inventory-slot.html:2 is image-only, alt = filename.
- Filter weight panel on main screen: OPEN (Med, CONFIRMED). item-filter.html:26-31 raw "Weight for X" number inputs, embedded under combat via combat-display.html:52-54. Also stray <br><br> (l.23-24).
- Unlabelled combat log: OPEN (Low/Med). combat-display.html:17-34 is bare numbers + arrows, no heading/legend; "Dodge!" fine.
- Unlabelled empty slots: OPEN (Med). inventory-slot.ts:14 falls back to 'empty.jpg'; no slot-name text/title/aria in inventory.html (14 slots, only HTML comments name them).
- Light menu vs dark game: OPEN (Low). main-menu.css:6,11,40,56 blue gradient + white/#f9f9f9 cards vs dark tokens in styles.css:5-50.
- Dev Tools button exposed: OPEN (Med). main-menu.html:5-7 unconditional; /dev route app-routing.module.ts:7 ungated.
- Fast Mode does nothing without Auto: OPEN (Med). combat-manager.service.ts:60 defaultTick = is_testing_mode && !is_slow_test_mode ? 1 : 1000; header.html:75-80 checkbox label just "Fast Mode". Header also labels testing flags "Auto" and "Show Item Percents?" as raw checkboxes ("testing-toggle" class) -> debug feel.
- No bulk smithing: OPEN, SUSPECTED (smithing.html: no bulk/all control found by grep).
- Bestiary header kill count: OPEN (Med, CONFIRMED). player-bestiary.html:2 "unlocks at level {{bestiaryLevel}}", ts:12 returns kill count (see DEV_REVIEW 4.4).
- Research badge: OPEN (Low). header.html:19-21 research button has no flash/alert binding, unlike smithing/relics/prestige (flash on 30/42/54). Research & Bestiary always visible, unintroduced.
Three recent commits: added encounter-panel (tier badge, danger chip, affixes, risk policy, recovery notice), reforge locked state with level hint (player-stats.html), rebirth-preview recovery banner. All good additions; none touched the above list.

## 1. Game feel
- Present: crit-pop 300ms and dodge-shake 250ms animations on damage text (combat-display.css:129-146); header button flash (header.css:179-191); feature-unlock toast with slide/pulse/glow; tutorial overlay; HP/mana bars; crit shown as "N!".
- Missing (High, CONFIRMED by grep): no sound anywhere (no Audio use), no monster hit/death animation, no floating damage over portraits (numbers in a centre list), no level-up fanfare, no loot rarity reveal (loot just appears as a slot with coloured border, inventory-slot.ts:17), no XP bar (player-stats.html:5 text "Exp to Level: a/b"), no kill/gold popups.
- Number formatting (Med, CONFIRMED): no compact formatting anywhere. player-stats.html:4-14 prints raw numbers; smithing.html:10 gold.toFixed(0); rebirth-preview uses `| number` (commas only). At 1e6+ (DEV_REVIEW: gold 24k in 30s fast mode) strings grow wide; HP "{{cur}} / {{max}}" combat-display.html:7,45 unformatted, and may show long decimals if values are non-integer (SUSPECTED).
- What player watches most: combat-display: two static portraits and a number column; the encounter panel is the most interesting text but is dense prose. Interest comes from loot compare screen, which is functional. Monster jfif images with 10px rarity border (combat-display.html:40).
- Art: src/assets has 49 files, 520K total (images/*.jpg ~1.5KB each) plus player.jfif / monster .jfif. Placeholder-grade.

## 2. Information architecture
- Header: 4 always-on icon-only buttons (Combat, Bestiary, Sets, Research) + 3 gated (Smithing, Relics, Prestige) = max 7 screens, all icon-only with aria-label but no visible text/tooltips (header.html:4-59) (Med; new player cannot tell science icon = Research). Header shows no level, gold, or HP; just "Welcome, Hero" (hardcoded, l.81) and a dead "Logout" button with no handler (l.83, Low CONFIRMED).
- Stats live in left panel (player-stats) as 20+ text rows with no grouping; "Avg Dmg Reduc", "EHP: x/maxHp" cryptic (Low).
- Next-step guidance: tutorial overlay + unlock toasts only; no persistent "next goal" and the rebirth button is text-only "Reforge and Rebirth" which now explains its gate (good).
- tabs component is dead stub: tabs.component.html = "<p>tabs works!</p>" (Low, CONFIRMED; check it is not used).
- Loadouts button hidden/merged into Sets (header.html:23).

## 3. Consistency / a11y / responsive
- styles.css defines a decent token set (:5-50, rarity vars) but only ~67 var(--) uses in styles.css and 184 hardcoded hex values across component CSS (Med). main-menu fully off-theme.
- Rarity is colour-only: border-color on image (inventory-slot.html:2); alt = filename, no text rarity (High for accessibility, CONFIRMED). Legendary #f97316 vs warning same orange; mythic == set (#ec4899) identical (styles.css:21-23) - cannot tell mythic from set item (Med).
- Keyboard: only 7 aria/tabindex/role/keydown attributes across all templates. Save slots are <div (click)> (main-menu.html:13-15) not buttons: not keyboard reachable (Med). Inventory slots hover-only via mouseenter/mouseover (inventory.html) - tooltips unreachable by keyboard/touch; also mixed mouseenter vs mouseover inconsistently (Low).
- Responsive: only 6 @media blocks in the whole app; combat-page.css has min-width 280 + 500 and overflow:hidden (combat-page.css:7-20) with no media query -> mobile horizontal clipping (High for mobile, SUSPECTED layout). Combat portraits fixed width.
- Contrast: --text-muted #94a3b8 on #1a2332 passes; legendary text on dark ok; menu white-on-gradient fine. Not measured.

## 4. UI bugs
- Bestiary header wrong label (above). 
- player-stats.html:21-22 attSpd.toFixed and DPS division by attSpd: Infinity/NaN if attSpd is 0 (Low, SUSPECTED).
- player-stats.html:13-15 "Crit Chance: {{critChance}}%" unrounded floats possible (SUSPECTED).
- combat-display.html:19: fade-out only index>=5; log list unbounded visually otherwise.
- combat-display.html:6 player.jfif / 39 monster `.jfif` image: alt=raw filename.
- Header "Logout" dead button; "Welcome, Hero" hardcoded.
- item-filter: `[ngModel]` + `(change)=changeWeights(true)` for the first checkbox passes true to a weights fn (l.6) - odd, SUSPECTED misnaming.
- Bestiary row shows "+{{flat*count}}, +x%" even for zero flat (e.g. "+0, +5%") (Low, CONFIRMED template).
- rebirth-preview recovery-banner has no auto-dismiss, fine.

## 5. Strengths
- Token-based dark theme in styles.css; encounter-panel makes risk a legible choice with a hint line per policy; reforge lock explains the gate with levels remaining; rebirth recovery banner ("X% faster") is a great feedback loop; item comparison with coloured stat diffs; crit/dodge cues; aria-labels on header icons; unlock toasts + tutorial.
