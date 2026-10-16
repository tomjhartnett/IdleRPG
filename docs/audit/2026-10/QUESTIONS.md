# Owner questions (audit triage, wave w5)

Batched from the 16 audit files in docs/audit/2026-10/. 31 questions, ordered by how much work each unblocks. Options are neutral trade-offs; "Recommend" is a suggestion only, the owner decides. "Waits" lists ranks in docs/audit/2026-10/RANKED.md (batch in brackets). Q-28 is the Fast toggle: owner's explicit choice (goal g-fast-mode, 2026-10-15), asked only as confirm or revisit.

## Q-1 Is narrow / phone width (under about 900 px) a supported target?
- Context: at 400 px the header collapses and Menu/Settings are unreachable, panels overlap, banners wrap to 9 lines (SHELL-1, CMB-9, ITEM-7, SETS-12, SHELL-11). The fix is an L batch that touches most component CSS.
- Options: (a) support it: two-row header, stacked panels (L, largest ongoing test surface); (b) show a "needs a wider window" notice under 900 px (S, cheap and honest); (c) leave as is (free, but looks broken).
- Recommend: (b) now; (a) only if mobile players are a goal, since desktop is a single-screen layout by design (styles.css:400).
- Waits: #14 (SHELL-1+CMB-9+ITEM-7+SETS-12) [B20]

## Q-2 What happens to the Set Item Vault and named loadouts?
- Context: the vault page has no entry point (ITEM-1, SETS-1); the loadout model, save field and TODOs are dead (ITEM-2, CORE-9, PLAY-12). Sets page "Equip" covers part of the vault's use.
- Options: (a) add the vault as a tab or section on Item Sets (M, keeps swap workflow); (b) own header icon when a set item is owned (S, one more icon at 1366); (c) delete the vault, copy and dead loadout code (S, loses vault swap).
- Recommend: (a); the Sets page is where players already look and it keeps the header short.
- Waits: #6 (ITEM-1+SETS-1) [B16], #90 (ITEM-2) [B16], #92 (CORE-9+CODEUI-10+PLAY-12+PERF-5) [B31], #114 (ITEM-10) [B16]

## Q-3 Pacing: unlock ladder and the first-hour gold sink
- Context: Smithing unlocks at 100, Research 150, Prestige 200, but first walls are at 50-75 and gold banks unused for the first hour (PLAY-1, PLAY-2, JRN-8; SHELL-6). The owner accepted dead ends on 2026-10-14, but the tools that answer a wall are locked.
- Options: (a) move Smithing to about 50 so the first wall has a tool (M, small ladder change); (b) keep the ladder and add an early gold sink or per-rank boost for the 50-125 band (M, new feature); (c) keep everything and tell the player gold is being saved on purpose (S, pure idle opening).
- Recommend: (a); smallest change that gives gold a use and the first wall an answer. Run the B35 sim first.
- Waits: #8 (PLAY-1) [B22], #9 (PLAY-2+JRN-8) [B22], #108 (SHELL-6) [B12]

## Q-4 Prestige: what happens when a tier is unlocked, and what does respec cost?
- Context: unlocking a tier gives no prompt and bonuses read "none yet" until an option is chosen in a hidden second step (META-3, JRN-6); respec and option switching are one click, 75% refund, and "Total XP Earned" drops (META-2).
- Options: (a) auto-select a default option on unlock, switch freely (S, no dead state); (b) force a choice with a prompt and a badge (M, more friction, clearer); (c) keep it and only fix labels (S, still a trap).
- Recommend: (b) with a two-click confirm on respec and a separate "Spent" counter; keeps the 75% refund as is.
- Waits: #7 (META-3+JRN-6) [B14], #11 (META-2) [B14]

## Q-5 Reforge: keep gold or reset it, and which verb is official?
- Context: the preview says "YOU LOSE: Gold" but gold is kept (JRN-2); the reset is called Reforge, Rebirth, "Reforge and Rebirth" and Prestige in different places, research credits have three names (JRN-7, CRAFT-3, META-1).
- Options: (a) keep gold, fix the copy (S, loop stays as is); (b) reset gold on reforge (M, rebalances smithing and the loop); verb: (c) "Reforge" everywhere, (d) "Rebirth" everywhere.
- Recommend: (a) with "Reforge" as the verb and "Prestige" kept for the spend-only paths page; change nothing in the economy without a sim run.
- Waits: #2 (JRN-2) [B13], #68 (CRAFT-3) [B17], #73 (META-1) [B14], #86 (JRN-7) [B13]

## Q-6 Combat screen: where do the item filter and risk policy live?
- Context: about 12 panels at 1366x768, filter box clipped, encounter panel clipped (CMB-5, RWD-7, ITEM-3, JRN-11, CMB-6).
- Options: (a) keep on the combat screen, give the filter its natural height with an inner scroll (S/M); (b) move filter and risk policy into a drawer or Settings (L, less clutter, one more click); (c) tab the left stats panel (M, hides stats).
- Recommend: (a) first, then judge; (b) only if the combat screen still feels crowded.
- Waits: #42 (CMB-5+RWD-7+ITEM-3) [B2], #53 (JRN-11) [B21]

## Q-7 Gear decisions: main-hand upgrades, auto-equip coupling, tooltip comparison, unclaimed drops
- Context: auto-equip skips Main Hand so the feed says "Discarded: worse" next to a green +delta (RWD-3); auto-equip hides when auto-discard is off (RWD-6); tooltips show no delta (ITEM-6); in fast mode an unclaimed prize vanishes (ITEM-11).
- Options: (a) prompt on main-hand upgrades, show auto-equip disabled with a reason, delta lines in the tooltip, say what happens to unclaimed drops (S-M, minimal); (b) auto-equip main hand too, decouple auto-equip, hold the drop until chosen (M, less manual play); (c) relabel only (S).
- Recommend: (a); keeps the decision for the slot that matters most.
- Waits: #23 (RWD-3) [B1], #45 (ITEM-6) [B4], #65 (RWD-6) [B2], #91 (ITEM-11) [B1]

## Q-8 Offline and hidden-tab policy
- Context: a hidden tab is paid by the live loop and again by the 2-minute claim (CORE-3); offline pays 50% for at most 8 h while Fast mode makes online 10x better (PLAY-6); offline kills skip bounties, achievements, bestiary (CORE-17); no items offline (ONB-9).
- Options: (a) pause the loop while hidden, pay once via offline rates (S/M, one rule, less idle-while-open value); (b) keep the loop running and drop the hidden claim (S, simplest); (c) keep both (free, a bonus nobody designed). Also decide: offline kills count toward bounties/bestiary (replay as aggregate) or not; raise efficiency to 0.75 and cap to 12 h or leave.
- Recommend: (b) plus offline kills counting as an aggregate; leave efficiency and cap until Q-28 is settled.
- Waits: #35 (CORE-3) [B10], #62 (PLAY-6) [B10], #98 (CORE-17) [B10], #105 (ONB-9) [B10]

## Q-9 Death and recovery: auto-resume, click, or both?
- Context: "You lose! Click to try again" and an automatic "Recovering 2s" show together, with no cause (CMB-7, JRN-14).
- Options: (a) auto-resume only; show "Defeated by X, resuming in 2s" (S); (b) wait for a click (S, breaks idle flow); (c) both: the button skips the countdown (S).
- Recommend: (c); idle stays automatic and impatient players get a skip.
- Waits: #44 (CMB-7+JRN-14) [B6]

## Q-10 Does combat pause while the rebirth preview is open?
- Context: the preview is a modal but combat ran from level 13 to 25 behind it (RWD-9).
- Options: (a) pause combat while open (S, preview numbers stay true); (b) keep live (free, numbers go stale).
- Recommend: (a); the preview quotes a start state that must not change under the player.
- Waits: #34 (ONB-8+RWD-9+A11Y-3) [B13]

## Q-11 Class parity: how far should Rogue, Mage and Warrior be balanced?
- Context: rogue median is 7.7x the warrior's fights to level 60 with seeds near 10k fights; mage wall is 100 vs 50 (PLAY-4).
- Options: (a) retune rogue abilities toward the warrior band (M); (b) smooth boss-attempt luck (guarantee an attempt after n gate fights) (M, helps every class); (c) accept class identity and document it (S).
- Recommend: (b) then (a) if the spread stays above about 2x after a sim run.
- Waits: #12 (PLAY-4) [B23]

## Q-12 Pattern for long pages: Smithing, Sets, Prestige, Bestiary
- Context: key actions or content sit below the fold at 1366x768 (CRAFT-6, SETS-7, META-5, META-12, META-13).
- Options: (a) tabs or accordion per page (M, biggest cut in scrolling); (b) collapsible help/Paragon sections plus a pinned action bar (S/M, keeps one page); (c) two-column layouts (M, hard at narrow widths).
- Recommend: (b); least rework and works with Q-1(b).
- Waits: #46 (CRAFT-6) [B17], #47 (SETS-7) [B16], #48 (META-5) [B14], #50 (META-13) [B18], #75 (META-12) [B18]

## Q-13 Confirm and feedback policy for destructive and purchase actions
- Context: Import-over-save, Skill Reset, Awaken, prestige respec, Discard, Smithing and Research buys have no confirm or inconsistent feedback; feedback ranges from toast to console.log (JRN-7, META-2, SETS-5, CRAFT-11, CRAFT-2, CRAFT-9, RWD-9).
- Options: (a) confirm only irreversible or costly actions, toast for the rest (S per screen, consistent); (b) confirm everything destructive including Discard (more clicks in an idle game); (c) leave per-screen.
- Recommend: (a); two-click inline confirm for Reset, Awaken, respec, Import-over; toast for buys. Celebration level (none, flash, toast) can follow the same rule.
- Waits: #11 (META-2) [B14], #29 (CRAFT-11) [B17], #71 (SETS-5) [B15], #86 (JRN-7) [B13], #118 (CRAFT-2) [B17], #137 (CRAFT-9) [B17]

## Q-14 Risk policy: make Safe and Aggressive worth choosing?
- Context: Balanced is best on loot rate and speed; Safe stalls (2228 fights), Aggressive 3814; SIMULATION.md still claims Reckless leads (PLAY-3).
- Options: (a) leave, Balanced is the default (S, a choice that is not a choice); (b) raise Aggressive/Reckless loot multipliers (S); (c) narrow tiers later for Aggressive (M).
- Recommend: (b) after a sim run; update SIMULATION.md either way.
- Waits: #60 (PLAY-3) [B24]

## Q-15 Research: cost curve and gating
- Context: 25x2^level credits, max one upgrade = 25,575 kills, gated at level 150; the page copy says 5 x 2^level (PLAY-5, CRAFT-5).
- Options: (a) keep, fix the copy only (S); (b) scale credits with level (S); (c) flatten the doubling (S, faster late game).
- Recommend: (a) until Q-3 is settled, since the unlock level changes the pool.
- Waits: #61 (PLAY-5+CRAFT-5) [B24]

## Q-16 Prestige XP: start accruing only at the unlock?
- Context: 1 XP per kill from the first kill covers every tier by level 200, leaving nothing to earn (PLAY-13).
- Options: (a) keep, Paragon is the long sink (free); (b) accrue only after unlock (S); (c) scale tier costs up (S).
- Recommend: (b); keeps the first purchases meaningful.
- Waits: #64 (PLAY-13) [B24]

## Q-17 Header: nav labels, locked-item preview, Settings contents
- Context: 9 icon-only nav buttons below 1600 px; locked pages are invisible so there is no hint what is next; Settings has three controls (SHELL-5, SHELL-6, SHELL-9).
- Options: nav: (a) styled hover label, (b) shorten labels to fit 1366, (c) label active page only; locked: (d) greyed buttons with level, (e) keep hidden; Settings: add speed, export/import, key help, or keep minimal.
- Recommend: (b) for labels, (d) for locked items, and add save export/import to Settings.
- Waits: #26 (SHELL-5) [B12], #108 (SHELL-6) [B12], #110 (SHELL-9) [B12]

## Q-18 Sound: which events get a cue, and where is mute?
- Context: synthesized audio only; no cue for drops, equip, bounty claim, purchases, relic equip; mute lives in Settings (ART-8, CMB-10).
- Options: (a) add rarity-scaled loot cue, bounty claim, purchase cues, header mute icon (M, no assets); (b) licensed or generated samples (M, paid/licensing); (c) leave.
- Recommend: (a).
- Waits: #88 (ART-8+CMB-10) [B26]

## Q-19 Art: status icons, empty slots, legacy files, more item icons, set tiles
- Context: 7 status icons unused (ART-1); empty slot is a stretched 43 px jpg (ART-2); legacy jpg/jfif kept for old saves (ART-4); icons repeat (ART-5); uncollected set tiles are "?" (SETS-11). Generated art is paid and needs approval.
- Options: (a) free fixes: CSS dashed slot frame, wire existing status icons under HP bars, CSS rarity tint, delete unreferenced jfifs (S/M, no spend); (b) paid sprite batches for slot silhouettes and set icons (needs approval); (c) leave.
- Recommend: (a) now; (b) later for set tiles only.
- Waits: #77 (ART-2) [B27], #130 (ART-4) [B27], #138 (SETS-11) [B16], #140 (ART-1) [B27], #141 (ART-5) [B27]

## Q-20 Relics: allow unequip, and does a relic keep its XP when swapped out?
- Context: no unequip, re-click does nothing (SETS-3).
- Options: (a) click an equipped relic to unequip, XP kept (S); (b) explicit button, XP kept (S); (c) keep as is (free).
- Recommend: (a) with XP kept.
- Waits: #69 (SETS-3) [B15]

## Q-21 Journal and Bestiary depth: bounties, achievements, detail, next-goal priority
- Context: repeating bounty tiers and the x99 cap are unexplained (META-8); achievements hide rewards and have no filter (META-10); bestiary cards have no detail (META-14); a claimable bounty always outranks other goals (RWD-10d).
- Options: (a) keep repeating tiers, explain them, add reward lines and a locked filter, rotate goals (M); (b) one-shot bounties (M, design change); (c) labels only (S).
- Recommend: (a).
- Waits: #31 (META-8) [B18], #85 (META-10) [B18], #129 (RWD-10) [B5], #139 (META-14) [B18]

## Q-22 Tier text vs danger chip: which is the single rating?
- Context: "WEAK ... Almost always a win" sits beside a red "Dangerous" chip (CMB-4).
- Options: (a) rename: tier = "Enemy level", chip = "Your odds" (S); (b) drop the tier sentence (S); (c) merge into one rating (M).
- Recommend: (a).
- Waits: #22 (CMB-4) [B6]

## Q-23 Reinforcement on auto-equip: carry over, refund, or keep?
- Context: docs promise carry-over; code keeps the new item's own level and the gold spent on the replaced piece is lost (CORE-5).
- Options: (a) carry +N to the new item (S, makes smithing safer to use); (b) refund the gold (S); (c) keep and fix the doc (S).
- Recommend: (a); losing smithing gold on auto-equip is a silent penalty.
- Waits: #55 (CORE-5) [B9]

## Q-24 Angular upgrade path and Angular Material
- Context: Angular 14 is out of support with high advisories; practical exposure is low (no i18n, no user HTML) (CODEUI-1). Material/CDK is 13 vs core 14 and used only for the theme and a few modules (CODEUI-2).
- Options: (a) staged upgrade to the latest major, one major per lane (L, many lanes, fixes advisories); (b) stop at an intermediate major (M); (c) stay and accept the risk (free).
- Recommend: (a) after the page batches settle, to avoid conflicts; bump Material to 14.2 now or drop it if only the theme remains.
- Waits: #16 (CODEUI-1) [B37], #56 (CODEUI-2) [B37]

## Q-25 Bundle: raise the budget or lazy-load late-game pages?
- Context: 985 kB initial, 15 kB below the 1 MB error limit, no lazy chunks, 19 component CSS files over 2 kB (CODEUI-6, PERF-1).
- Options: (a) lazy-load dev-page, prestige, relics, smithing, journal, research (M, smaller first load, short delay at first visit); (b) raise budgets to 1 MB and 6 kB and keep one bundle (S).
- Recommend: (a); also removes the dev page from the production bundle.
- Waits: #38 (CODEUI-6+PERF-1) [B30]

## Q-26 Test and gate policy
- Context: no coverage number, e2e covers layout only, the gate runs unit plus build only (TEST-2, TEST-8, TEST-10, CODEUI-9).
- Options: coverage: (a) report only, (b) hard floor per folder; gate: (c) unit only, (d) plus smoke (about 2 min), (e) plus e2e; lint: (f) add angular-eslint after the Angular upgrade.
- Recommend: (a), (d) for wave merges with e2e per wave, (f) after Q-24.
- Waits: #15 (TEST-8) [B34], #57 (TEST-2) [B33], #59 (TEST-10) [B33], #100 (CODEUI-9) [B37]

## Q-27 Accessibility: screen reader announcements, rarity marker, slot tab stops
- Context: nothing is announced during idle play (A11Y-2); rarity is colour-first (ITEM-8, A11Y-6); 14 equipment slots are tab stops with no action (A11Y-7).
- Options: announce: (a) drops and level-ups only, (b) everything, (c) a Settings toggle; rarity: (d) glyph per rarity, (e) letter, (f) patterned border option; slots: (g) roving tabindex, (h) keep, (i) Enter opens detail.
- Recommend: (a) or (c), (d), (g).
- Waits: #87 (A11Y-2) [B38], #113 (ITEM-8+A11Y-6) [B38], #136 (A11Y-7) [B38]

## Q-28 Fast (dev) toggle: confirm or revisit
- Context: the toggle ships in all builds by the owner's choice (goal g-fast-mode, 2026-10-15). Audits note: label says "(dev)", no 5x indicator, Fast makes online far better per hour than offline, SHELL-8, JRN-9, CMB-11.
- Options: (a) confirm as is (free); (b) rename to "Fast" and add a 5x badge, keep it opt-in (S); (c) move it into Settings as a named speed option (S).
- Recommend: (b) if the owner wants it to stay a player feature; no code change if (a).
- Waits: nothing ranked (not a defect). Interacts with Q-8.

## Q-29 Backend sync: keep as a planned feature or remove?
- Context: the dormant path builds a second save per write and applies server saves mid-play; `useBackend` is false everywhere (CORE-13).
- Options: (a) remove it and HttpClientModule (S); (b) keep and isolate until a backend exists (S).
- Recommend: (a); it is untested and can be restored from git.
- Waits: #95 (CORE-13) [B31]

## Q-30 Menu and toast bits: empty slots, unlock toast
- Context: five slots always visible make the narrow page about 1100 px tall (ONB-5); the unlock toast auto-hides after 5 s, uses emoji and does not say where the new button is (ONB-11, SHELL-11).
- Options: slots: (a) collapse empties after the first, (b) keep five; toast: (c) 5 s auto-hide with location text, (d) require dismissal for first unlocks.
- Recommend: (a) and (d) for first-time unlocks only.
- Waits: #66 (SHELL-11+ONB-11) [B11], #103 (ONB-5) [B8]

## Q-31 Skill points on a rebuild, and suggested builds
- Context: points come only from levels above the lifetime peak, so a reforge earns none until the old peak is passed, and players arrive at the Skills unlock with about 49 banked (PLAY-7); the Skills page gives no guidance (CRAFT-12).
- Options: (a) confirm as intended and fix the doc (S); (b) grant points on every level (M, rebalance); (c) add suggested builds or recommended skills (M).
- Recommend: (a); add a short "how points are earned" line to the Skills page.
- Waits: #63 (PLAY-7) [B25], #122 (CRAFT-12) [B17]
