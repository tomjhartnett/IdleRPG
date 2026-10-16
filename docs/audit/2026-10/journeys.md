# UX journeys audit (cross-cutting)
- Scope: end-to-end journeys (first 15 min, fight-loot-equip-reforge loop, first prestige), clicks per action, cross-screen consistency, density, copy, GAME_OVERVIEW accuracy. Per-screen detail lives in ui-onboarding / ui-combat / ui-rewards / ui-shell / ui-items / ui-crafting (IDs linked, not repeated).
- Method: ran. Dev build of wave/w4 (f05571b), headless Chrome 1366x768. Journey 1: empty storage (`state: null`, tutorials ON, Fast on) for about 200 real seconds (about 17 game-minutes at 5x), logging every tutorial step. Journeys 2 and 3: `late` preset (a generated state, so numbers are not a real save). Overview check: read against the UI and `feature-unlock.service.ts`. Scratch drivers in tools/audit/out/jrn (git-ignored). Not run: a real 1x playthrough, narrow viewports, the unit gate.
- Base commit: f05571b
- Counts: P0 0, P1 3, P2 8, P3 3 (14 findings).

## Journey notes

**First 15 minutes (new class, Fast on).** 0 s: lands straight in combat, level 2-3, first drop already in the prize panel, "First Blood" achievement toast covering the bottom-right (shot `f00-landing.png`). Tutorials seen, in order (every one is "Step 1 / 1" except where noted; buttons are always Skip Tutorial / Skip All / Finish):
1. 2 s Risk Policy: "Pick how bold you are. Riskier fights pay more but can cost you the run." (`f-tut01.png`)
2. 16 s Bestiary: "Every monster you slay is logged by zone. Kills at your best level earn permanent bonuses." (level 10)
3. 28 s Bounty Complete!: "Open the Journal to claim your reward. Bounties and achievements live there."
4. 47 s Boss Gate (level 25): "A boss guards every 25th level. You earn almost no XP until it falls. It attempts you every 4th fight."
5. 55 s Reforge and Rebirth: "Stuck at a gate? Reforge your weapon to a higher tier and restart the run, stronger. You keep your class, skills and prestige."
6. 88 s Your Class (1/2) then Skill Points (2/2), at level 50 when Skills unlocks.
7. 98 s Set Items (4 steps): Boss Defeated! / The Vault / Set Bonuses / Free Swapping. Step 3 cannot be passed with the mouse (JRN-1).
Not seen: "Welcome to Combat!", "You Got an Item!" (JRN-4), Smithing, Research, Prestige (never unlocked: level 56 at 228 s).
What the game asked of the player: nothing except optional Equip/Discard. Auto-equip is on; level 3 to 25 took 46 s, 50 by 90 s. Gold reached 25K by level 56 with nothing to spend it on (JRN-8). Nav at the end: Combat, Journal, Skills, Bestiary, Item Sets, Relics.

**Loop, clicks per action (late preset).**
| Action | Path | Clicks / screens |
|---|---|---|
| Equip a drop | prize panel Equip (below the fold at 1366x768, RWD-1) | 1 / 0 |
| Skip a drop | Discard for skill point | 1 / 0, no confirm (single click destroys the item) |
| Undo | "Undo Last Equip" (unstyled, RWD-8) | 1 / 0 |
| Reinforce | Smithing icon, pick item, Upgrade (below the fold, CRAFT-6) | 3 / 1 |
| Spend skill point | Skills icon, "+" | 2 / 1 |
| Research | Research icon, buy | 2 / 1 |
| Reforge | "Reforge and Rebirth", preview, confirm | 2 / 0 (modal) |
| Cancel the preview | "Not yet" only; Escape does nothing and the backdrop blocks the header (RWD-9) | 1 |
| Claim a bounty | header chip, or Journal | 1-3 |

Dead ends: Escape on the preview; the Set Item Vault has no way in (ITEM-1); locked nav items are hidden so the player cannot see what comes next (SHELL-6).

**First prestige (late preset).** Header star icon, then the paths page. There is no "prestige now" action: prestige is spending prestige XP on path tiers. The page listed 200,857 XP available and Blademaster "Tier 3 / 3, All Tiers Unlocked", yet "Your prestige bonuses: none yet" (JRN-6). Confirmation: none for picking an option ("Click to switch to this option"); Respec says "refunds 525 of 700 XP, 75%" (clear). Shot `l-prestige.png`.

## Findings

### JRN-1 Set Items tutorial step 3 puts its Next button off-screen; the dark backdrop blocks the whole page
- Severity: P1 (blocks all mouse play until Enter or Esc is found)
- Category: functionality
- Evidence: `shots/journeys/stall.png`. Fresh preset, `tutorialService.startTutorial('set-items-first')` (or a first boss clear at level 25 in a new game), click Next twice. Step 3 targets `.set-bonuses` with position `top`; the tooltip box measured at y=807 on a 768 px viewport, so Next and Skip are unclickable (Playwright timeout). The first run sat on this step for 130 s. Source: tutorial.service.ts:186-190; the overlay does not clamp to the viewport (ties to ONB-10).
- Suggestion: clamp the tooltip into the viewport and scroll the target into view; the keyboard hint exists but nothing says so. Check the other tutorials' targets the same way.
- Size: S
- Owner question: no

### JRN-2 Reforge preview says gold is lost; it is kept
- Severity: P1 (the main "should I reforge" screen misstates the cost)
- Category: clarity
- Evidence: late preset. Preview "YOU LOSE" lists "Gold (8,164,408)". After confirming, the header shows 8.2M gold unchanged. Source: player-management.service.ts:213 builds the line; no gold reset was found in that file (grep `gold` shows only gains and respec).
- Suggestion: remove the line or make the reset real. Options: (a) keep gold across reforge and fix the copy; (b) reset gold (design change, affects the loop and smithing).
- Size: S
- Owner question: yes: keep gold on reforge (fix copy) or reset it (fix code, rebalance).

### JRN-3 GAME_OVERVIEW feature unlock levels no longer match the game
- Severity: P1 (the doc is the reference for new work and tutorials)
- Category: copy
- Evidence: `feature-unlock.service.ts:41-49` vs docs/GAME_OVERVIEW: Smithing doc "level 5" vs 100; Relics 10 vs 25; Bestiary 15 vs 10; Research 20 vs 150; Prestige 50 vs 200; Skills (no level in doc) 50; Item Sets doc 25 vs a header icon already visible at level 3 (`f00-landing.png`). Section 10 "first purchase around level 14 to 21" and section 21 "first reinforce lands at level 6 to 9" are stale for the same reason. Set Mastery (300), Relic Awakening (350) and Paragon (800) are in the game and missing from the doc.
- Suggestion: update sections 7, 8, 9, 10, 12, 21 from the unlock table and add the three missing features.
- Size: S
- Owner question: no

### JRN-4 Opening tutorials: "Welcome to Combat" and "You Got an Item" never showed; the ones that do are one sentence with three buttons
- Severity: P2
- Category: ux
- Evidence: null-state run above. Combat-basics (2 steps) and items-and-inventory never appeared in 200 s; Risk Policy was the first thing a new player saw. Every later tutorial is "Step 1 / 1" with Skip Tutorial, Skip All and Finish for one sentence (`f-tut01.png`). Triggers: tutorial.service.ts:52-95 (combat-basics `triggerLevel: 1`, `triggerFlag: 'firstCombat'`). Cause not confirmed.
- Suggestion: find why combat-basics and items did not fire on a clean save; turn single-step tutorials into a toast with one button. Relates to ONB-10.
- Size: M
- Owner question: no

### JRN-5 After reforging, the record message contradicts the screen and there is no summary of the new run
- Severity: P2
- Category: clarity
- Evidence: `shots/journeys/l-after-reforge.png`: toast "Reached your previous record 100% faster. Level 229 - 17m 25s last run -> 1s this run" while the player is level 100. The preview promised "Starting level 93 (+92 from relics)"; the result shows level 100 two seconds later (not verified whether that is a fast level-up or a mismatch). Nothing shows the new weapon tier or what changed. The reforge button then reads "Lv 408" in a dashed disabled style with no explanation (the preview says "Reach level 816 in the next run for a guaranteed weapon drop"). GAME_OVERVIEW section 19 already admits the chip is misleading.
- Suggestion: show the record chip only when the level matches the old peak; add a one-line "Reforged: Rare -> Epic, starting level N" toast; label the button "Next reforge at level N".
- Size: M
- Owner question: no

### JRN-6 Prestige: tiers unlocked, bonuses "none yet", no prompt to pick
- Severity: P2
- Category: clarity
- Evidence: `shots/journeys/l-prestige.png`. Blademaster "Tier 3 / 3, All Tiers Unlocked!", every option reads "Click to switch to this option", top says "Your prestige bonuses: none yet. Unlock a tier and pick an option." (may be a state-generation artifact; confirm on a real save). Nothing in "Prestige" implies an action; the tutorial says "Prestige Unlocked!" at level 200 while the overview says 50. The nav icon is a star with no label below 1600 px (SHELL-5).
- Suggestion: mark unpicked tiers ("Pick an option") and badge the nav icon when XP can buy a tier.
- Size: S
- Owner question: no

### JRN-7 One concept, several names; confirms and feedback differ by screen
- Severity: P2
- Category: ux
- Evidence: collected from screens and source.

| Concept | Names in the UI | Note |
|---|---|---|
| The reset | "Reforge and Rebirth" (button), "Rebirth preview" (component), "reforge" (tutorials, docs) | pick one verb |
| Reset button label | "-> Epic", "Lv 408", "Not yet" | label changes meaning by state (JRN-13) |
| Smithing | "Smithing", "Reinforce", "Upgrade", hammer icon | CRAFT-8 |
| Currency | "gold", "Gold (from kills)", "research", "credits", "Set Tokens", "relic materials", "Prestige XP" | header shows only gold and research |
| Set storage | "Item Sets", "Vault", "Set Item Vault", "loadout manager" | ITEM-1 |
| Skill points | "Skill Points", "Discard for skill point", "+" | CRAFT-11 |
| Death | "You lose! Click to try again." plus "Try Again" while the game auto-continues ("Recovering...") | CMB-7 |
| Speed | "Fast (dev)" checkbox | SHELL-8 |

Confirms: the reforge has a preview; Skip All has a two-step confirm; Import over a save (ONB-3), Skill Reset (CRAFT-11), Smithing upgrade and Research buy (CRAFT-9, CRAFT-2) have none; Discard has none. Feedback styles in use: toast (achievement), banner (jackpot, record), modal (welcome back, reforge), inline notice below the fold (import), silent number change (research, smithing), console.log (research).
- Suggestion: one glossary and one feedback pattern per action class (cheap and reversible: toast; destructive: confirm).
- Size: M
- Owner question: yes: which verb is official (Reforge, Rebirth, Prestige), and whether every destroy action (Discard, Reset, Import) confirms.

### JRN-8 Gold has no use for the first 100 levels; the next unlock is not shown
- Severity: P2
- Category: ux
- Evidence: `feature-unlock.service.ts:41-49`: Smithing 100, Research 150, Prestige 200. Null-state run: 25.2K gold and 121 research credits at level 56 with nowhere to spend either; the nav shows Combat, Journal, Skills, Bestiary, Item Sets, Relics, and one text chip "Reach level N to unlock X" is the only preview (SHELL-6). The first 15 minutes contain no spending decision except skill points at 50.
- Suggestion: options: (a) unlock Smithing and Research earlier (the overview says 5 and 20); (b) keep the gates and show locked nav icons with their level; (c) accept the pure-idle opening.
- Size: M
- Owner question: yes: the options above (pacing).

### JRN-9 Fast play is off by default and labelled "Fast (dev)"
- Severity: P3
- Category: ux
- Evidence: known: CMB-11, SHELL-8. The toggle was the only way to see later unlocks inside 15 minutes.
- Suggestion: see SHELL-8.
- Size: S
- Owner question: yes: ship 5x as default, rename to "Fast", or keep it dev-labelled.

### JRN-10 Header chip "Claim bounty x99: Win 5 Strong or harder encounters"
- Severity: P3
- Category: copy
- Evidence: `l-after-reforge.png`, top bar. "x99" reads as a count or a multiplier; the Journal icon also carries a red "4". Two numbers for what looks like one thing.
- Suggestion: "Bounty ready: Win 5 Strong+ encounters" with a single counter.
- Size: S
- Owner question: no

### JRN-11 The combat screen carries about 12 panels at once, several clipped
- Severity: P2
- Category: clutter
- Evidence: `l-combat.png`, `f00-landing.png`: stats, 14 slots, prize panel, comparison panel, loot feed, player card, combat log, item filter, risk policy, encounter, banners, plus 10 unlabelled header icons at 1366 px. Clipping is already logged: CMB-5, CMB-6, RWD-1, RWD-7, ITEM-3. Toasts and flashes overlap the monster name and log (CMB-8).
- Suggestion: options: (a) move item filter and risk policy into a settings drawer; (b) keep the layout and fix clipping first; (c) tab the left stats panel.
- Size: L
- Owner question: yes: the options above.

### JRN-12 Other GAME_OVERVIEW claims that no longer match the UI
- Severity: P3
- Category: copy
- Evidence: section 8 says one relic equipped at a time; the Relics page shows "Slot 1: Empty, Slot 2: Unlocks at reforge rank 3", Awaken stars and "Relic materials", none in the doc. The Prestige page has a Paragon block, not in section 12. Section 16 lists seven tutorials; the game has twelve (adds Risk Policy, Bestiary, Boss Gate, Reforge, Journal, Class/Skills). Section 2 says "rebirth" where the button says "Reforge and Rebirth".
- Suggestion: patch with JRN-3.
- Size: S
- Owner question: no

### JRN-13 Reforge button states are opaque
- Severity: P2
- Category: copy
- Evidence: `l-combat.png` (red "Reforge and Rebirth -> Epic"), `f00-landing.png` ("-> Legendary" on a level-3 hero, red, enabled-looking), `l-after-reforge.png` (dashed, "Lv 408"). The arrow names a tier, not readiness; a level-3 player sees a primary button for a loop 25+ levels away.
- Suggestion: show the red state only when a gate holds; otherwise a grey "Reforge at level N".
- Size: S
- Owner question: no

### JRN-14 Death message offers a button the game does not need
- Severity: P2
- Category: clarity
- Evidence: late preset text "You lose! Click to try again. | Try Again" beside "Recovering... 0s"; GAME_OVERVIEW section 2 says continuing is always on. Known as CMB-7 (known, overhaul audit not checked).
- Suggestion: drop the button or show only the countdown.
- Size: S
- Owner question: no

## Not covered
- A real 1x playthrough of the first 15 minutes (the run used 5x for 200 real seconds, class 0 Warrior only; Rogue and Mage onboarding not played).
- Narrow (400 px), 1280x720 and 1920x1080 journeys.
- Spending prestige XP, reinforcing, buying research and the Welcome-back flow as journey steps.
- Whether gold ever resets on a real save across several reforges (JRN-2 is from one reforge and a source grep).
- Balance and feel at the first wall (about level 75), covered by gameplay.md.
