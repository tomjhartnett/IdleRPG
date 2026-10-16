# UI audit: Prestige, Journal, Bestiary pages
- Scope: `app-prestige-page`, `app-journal` (Bounties, Achievements, Records), `app-player-bestiary`; the three pages at 1366x768 and 400x800.
- Method: ran the dev build headless (presets early, unlocked, late; fresh has no Bestiary nav item) with scratch drivers. Prestige: opened the page, opened a path, picked an option, respecced, tried unlock from a card. Journal: all tabs, Claim, Reroll, title picker. Bestiary: early and late, scroll, locked zones. Read the three templates and components. Not run: unit gate, a real rebirth (Prestige has no reset/rebirth step: see META-1).
- Base commit: 505354b (wave/w4); harness base b839bd1.
- Counts: P0 0, P1 2, P2 7, P3 6 (15 findings).

Shots: docs/audit/2026-10/shots/ui-meta/. Merged audits: narrow-width header collapse is SHELL-1 (prestige-narrow.png, journal-narrow.png, bestiary-narrow.png show it; not repeated); prestige economy is PLAY-13 in gameplay.md; code-level template notes are in code-ui.md.

## Findings

### META-1 "Prestige" is an XP shop with no commit step; the confirm/reset flow does not exist
- Severity: P2 (design mismatch with player expectation, no data risk)
- Category: clarity
- Evidence: prestige-page.component.html:1-19 (title "Prestige Paths", "Earn 1 Prestige XP per monster kill"); no rebirth/reset call in prestige-page.component.ts. Only reset is "Respec Path" (html:114). Rebirth lives on the left-panel red button. docs/GAME_OVERVIEW.md s12 matches the shop reading. Related older note "no reset action": known (overhaul audit) progression.md:29.
- Suggestion: say on the page that prestige is a spend-only shop and that Reforge and Rebirth is separate; or rename the page.
- Size: S
- Owner question: yes: keep the name "Prestige" for a spend-only page, rename (Paths / Mastery), or add a real prestige reset later.

### META-2 Respec and option switching are instant, no confirm or undo; "Total XP Earned" drops after a respec
- Severity: P1 (one click loses 25% of a path's XP and rewrites a lifetime stat)
- Category: ux
- Evidence: late preset, open Blademaster (700 XP), click "Respec Path (refunds 525 of 700 XP, 75%)" (html:114): path goes to Tier 0 at once. "Total Prestige XP Earned" went 202957 to 202782 and "Available" 200857 to 201382 (prestige-late-respec.png). resetProgress is called directly (component.ts:131). Option cards switch on one click (html:101).
- Suggestion: in-page two-step confirm (like Skip All in tutorials) showing what is lost; keep "Earned" lifetime and track "Spent" separately.
- Size: S
- Owner question: yes: 75% refund vs free respec; confirm style (two-click vs modal).

### META-3 Unlocking a tier does not prompt for an option; "Your prestige bonuses" reads "none yet" with tiers unlocked
- Severity: P1 (player pays XP and gets nothing until a hidden second step)
- Category: ux
- Evidence: late preset: Blademaster, Juggernaut, Arcanist at Tier 3/3, banner says "none yet. Unlock a tier and pick an option." (prestige-late.png). Cards show "Tier 1: choose an option" (html:61) as plain text, not a button; options are chosen only inside the path detail. The card Unlock button (html:63) never opens the detail.
- Suggestion: after unlock, open the detail scrolled to the new tier or flash "Choose an option"; badge on cards with unchosen tiers.
- Size: M
- Owner question: yes: auto-select a default option, or force a choice.

### META-4 Option cards say "Click to switch to this option" when nothing is selected
- Severity: P2
- Category: copy
- Evidence: prestige-late-detail-tiers.png (all tiers unlocked, no "Active" label anywhere). html:106 shows "Active" only for the selected id; otherwise always "switch". The selected card differs only by a CSS class.
- Suggestion: "Click to choose" when the tier has no pick; explicit "Active" tag and stronger highlight.
- Size: S
- Owner question: no

### META-5 Paths sit below the fold under a header and an 8-stat Paragon block
- Severity: P2
- Category: ux
- Evidence: prestige-late.png, prestige-late-cards.png: at 1366x768 the path cards start below the fold (intro, bonuses line, Paragon panel with 8 disabled "+1" buttons first). Paragon is shown even when not reachable (the unlocked preset shows +0% rows); the only hint is html:38.
- Suggestion: paths first, Paragon collapsed or tabbed until every tier is bought.
- Size: M
- Owner question: yes: tab vs collapse vs reorder.

### META-6 Prestige XP icon tiny and dim; mixed icon styles across pages
- Severity: P3
- Category: art
- Evidence: html:6, 20px wreath above "Total Prestige XP Earned" (prestige-late.png); none on "Available to Spend". Prestige and Bestiary titles use emoji, Journal uses image icons.
- Suggestion: one consistent icon set; icon on both counters.
- Size: S
- Owner question: no

### META-7 Large numbers unformatted on Prestige and in small bounty rewards
- Severity: P3
- Category: ui
- Evidence: prestige "202957" / "200857" (html:7,11) vs compact numbers elsewhere. Bounty rewards show "1125 gold", "3960 relic XP" (journal-bounties-early.png, late) because the pipe starts at 10K.
- Suggestion: thousands separators or compact from 1K.
- Size: S
- Owner question: no

### META-8 Bounty cards show progress that contradicts "ready" (10/15 with "x1 ready")
- Severity: P2
- Category: clarity
- Evidence: journal-bounties-early.png: "Slay 15 monsters in Greenwood Vale 10 / 15" with chip "x1 ready" and a Claim button; "Slay 20 monsters 5 / 20" also "x1 ready". The bar shows progress to the next repeat tier (journal.component.ts:112-121); nothing explains that tiers repeat. Late: "Claim x99" on one bounty (26.7K gold) with no cap explanation.
- Suggestion: label the bar "next tier", show "Completed x1" separately, tooltip explaining repeats.
- Size: S
- Owner question: yes: keep repeating tiers (and the x99 cap) or one-shot bounties.

### META-9 Claim and Reroll give little feedback
- Severity: P2
- Category: ux
- Evidence: late preset, Claim x99 (journal html:23): card resets to 0/5, header gold changes, no toast or reward summary. Reroll swaps the bounty silently and disables the other rerolls; the reason ("One free reroll per bounty per day") is only a title attribute (html:26).
- Suggestion: toast "+26.7K gold, +198 research"; visible "Reroll used"; a "Claim all" button.
- Size: M
- Owner question: no

### META-10 Achievement cards hide rewards; locked cards hard to read; no filter
- Severity: P2
- Category: clarity
- Evidence: journal-ach-late.png. Cards show name, description and title only (journal html:40-46); the model has skill points, gold and credits (achievement.model.ts:4,20). Locked cards are dim grey on dark; target-1 achievements (boss clears) show no progress. Tab says "(14/28)" while GAME_OVERVIEW.md s13 says 29 (doc drift). No icons, no all/locked/unlocked filter, active title chip differs only by a thin outline.
- Suggestion: reward line per card; locked filter; stronger active chip; update the doc.
- Size: M
- Owner question: yes: filter/sort vs leave the flat grid.

### META-11 Records tab: fractional "Highest level"; sparse
- Severity: P3
- Category: functionality
- Evidence: late preset shows "Highest level 447.7" (journal-records-late.png) while the HUD says Level 420; RecordsService records `e.monsterLevel` (records.service.ts:51,57,65). Possibly a preset artifact (late preset enemies show "Level 1" per README): verify in a real save. Tab has five numbers and a boss-times list only.
- Suggestion: Math.floor when recording; consider more stats (gold earned, rebirths).
- Size: S
- Owner question: no

### META-12 Bestiary "How it works" panel takes up to 40% of the screen and shrinks the roster
- Severity: P2
- Category: ux
- Evidence: bestiary-early.png, bestiary-zone8-late.png: fixed section (player-bestiary.component.css:127-132, `max-height: 40%`) above the zone list; its table scrolls inside it and the zone list scrolls separately (scroll 2457/335 px at 1366x768). Related known (overhaul audit) ui.md:12 (header kill count) and ui.md:45 ("+0" rows; fixed since, html:139-141 hide zero flat).
- Suggestion: collapse by default, or separate tabs.
- Size: S
- Owner question: yes: tabs (Creatures / Affix bonuses) vs collapsible panel.

### META-13 Bestiary has no search, filter or jump-to-zone
- Severity: P2
- Category: ux
- Evidence: bestiary html has no input (the only `input` on the page is the shell "Fast (dev)" checkbox). Late preset: 10 zones, 66 cards in a ~335px window (bestiary-zone8-late.png). Locked zones listed in full as silhouettes (bestiary-early.png).
- Suggestion: zone jump chips, "hide undiscovered" toggle, collapse locked zones.
- Size: M
- Owner question: yes: search by name vs zone jump vs collapse locked zones.

### META-14 Bestiary cards: no detail, empty alt text, inconsistent boss count
- Severity: P3
- Category: a11y
- Evidence: html:41,49 `alt=""` on portraits (name is in the card text, minor). Discovered cards show only kills, no click action or info. Header counts a boss only when defeated (component.ts:264) while a seen boss still reads "alive". Art quality is good (bestiary-early.png).
- Suggestion: card click opens a small detail (level range, next milestone); count bosses consistently.
- Size: M
- Owner question: yes: add a detail view or keep cards simple.

### META-15 Bestiary getters rebuild everything each change detection; affix table terse
- Severity: P3
- Category: perf
- Evidence: `zoneViews` (component.ts:233) and `totalDiscovered` (l.263, calls zoneViews again) and `bestiaryData` (l.277) are getters rebuilding 10 zones per cycle. Table prints raw stat ids ("Crit", "Dodge") and "+6, +6%" with no label for the flat part (html:139-141). See code-ui.md for the general getter pattern.
- Suggestion: cache on kill-count change; "+6 flat, +6%".
- Size: S
- Owner question: no

## Not covered
- A real prestige/rebirth reset (none exists on these pages); Paragon spending and respec with every tier bought.
- Fresh preset (Bestiary and Prestige not in nav) and the prestige tutorial.
- 1920x1080 and 1280x720 layouts for these pages; keyboard and screen-reader pass.
- Journal across a real daily rollover and the achievement toast.
- Whether prestige bonuses actually change stats after choosing (only the UI line was observed; see PLAY-13).
