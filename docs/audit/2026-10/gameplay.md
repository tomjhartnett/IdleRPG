# Gameplay audit: functionality and balance (wave w4, lane a-gameplay)

- **Scope:** every system in docs/GAME_OVERVIEW.md checked against code; pacing, walls, economy, offline, prestige loop from the sim.
- **Method:** code reading (file:line), one headless sim run (`ng test --include='src/app/simulation/**/*.spec.ts'`, 47/47 pass, 39 s, seeds 1-5), docs/SIMULATION.md, docs/DEV_REVIEW.md 3.1-3.3, docs/overhaul/PLAN.md (unlock ladder), re-check of docs/overhaul/audit/progression.md. No code or tests changed.
- **Base commit:** wave/w4 (contains 834a61f). Paths are under `src/app/` unless noted.
- **Counts:** P0 0, P1 3, P2 8, P3 2 (13 findings). Owner questions: 7 (PLAY-1, 2, 3, 4, 5, 6, 13).

## Pacing facts (sim, Balanced, seeds 1-5, rank 0)

| Fact | Number |
|---|---|
| Level over time (one seed, 1x) | L14 at fight 25 (152 s), L22 at 50 (440 s), L34 at 75 (555 s), L41 at 100 (621 s), L56 at 125 (695 s) |
| Relics (25) / Skills (50) reached | about 8 min / about 11-12 min of play at 1x |
| Rank-0 wall (median, per seed) | 50 (50/50/75/50/150); mage 100 (75/100/125/25/150) |
| Reforge walls by rank 0..5 (median) | 50, 50, 75, 75, 125, 125; seeds 1 and 5 read 0 (dead end) from rank 1-2 |
| to-old-wall (fights as % of previous run) | rank 1 108% (no speed-up), 2 64%, 3 53%, 4 72%, 5 65% |
| Fights to level 60 (median / worst seed) | warrior 446 / 568, rogue 3418 / 10160, mage 267 / 2337 |
| Gold at level 60 | 17.7k-47.9k, never spent (smithing needs 100) |
| Unlock levels (lifetime peak) | Bestiary 10, Relics 25, Skills 50, Smithing 100, Research 150, Prestige 200, Set Mastery 300, Awakening 350, Paragon 800 (services/feature-unlock.service.ts:44-54) |

## Findings

### PLAY-1 The reforge loop dead-ends or stalls below the unlocks that are meant to carry it
- Severity: P1
- Category: functionality / balance
- Evidence: REFORGE LOOP table in the sim report: rank 0 wall 50, rank 1 wall 50 (to-old-wall 108%, so a reforge gives no speed-up), per-seed walls of 0 for seeds 1 and 5 from rank 1-2 (cannot reforge; PLAN.md: "5 of 10 seeds dead-end by rank 3"). Smithing (100), Research (150) and Prestige (200) are the answers to a wall, but rank 0-2 walls (50-75) sit well below them. Unlocks follow lifetime peak (services/player-management.service.ts:328-336), so a stalled seed never gets them. The owner accepted dead ends on 2026-10-14 ("players grind smithing/research/relics"), but smithing and research are locked at those levels.
- Suggestion: facts only. Options: (a) move Smithing to about 50 so the first wall has a tool; (b) keep the ladder and add a per-rank XP/gold boost for the 50-125 band (PLAN.md lever); (c) let a dead-end seed reforge anyway (drop the player-level >= weapon-level check).
- Size: M
- Owner question: yes

### PLAY-2 Gold has no sink for the first hour; income goes unused
- Severity: P1
- Category: balance / economy
- Evidence: sim warning "Gold sink unused: earned N gold, spent none" x3; gold at level 60 is 17.7k-47.9k (13.4k by fight 125 in the sampled seed). Gold per kill is `(2 + level x 1.5) x rarity x tier` (engine/rewards.ts:66-70). The only gold sinks are Smithing (unlocks at 100; cost `ceil(itemLevel x 20 x (n+1))`, engine/economy.ts:19-23) and skill reset (100 x level, services/player-management.service.ts:419). DEV_REVIEW 3.1 ("gold starved early") is inverted: gold now scales but has nothing to buy until 100. "First reinforce at level 6 to 9" (SIMULATION.md, GAME_OVERVIEW section 21) is no longer reachable.
- Suggestion: options: unlock Smithing earlier; add an early gold sink (shop, item reroll); or lower income until 100. If the ladder stays, tell the player gold is being banked on purpose.
- Size: M
- Owner question: yes

### PLAY-3 Balanced risk policy dominates; Safe and Aggressive stall
- Severity: P2
- Category: balance
- Evidence: RISK POLICY (mean seeds 1-5, to level 60): Safe 2228 fights, loot rate 0.1418, 525 deaths; Balanced 380 fights, 0.1680, 70 deaths; Aggressive 3814 fights, 0.1494, 980 deaths; Reckless 662 fights, 0.1634. The means include seeds that stall at boss gates. docs/SIMULATION.md still says Reckless is mildly ahead with a 1.23x spread; that is stale. Balanced is best on both loot rate and speed, so the policy choice is not a real trade-off for this build.
- Suggestion: options: leave (Balanced is the default); raise Aggressive/Reckless loot multipliers; or narrow tiers later for Aggressive. Update SIMULATION.md either way.
- Size: S
- Owner question: yes

### PLAY-4 Class parity is far off, especially Rogue
- Severity: P1
- Category: balance
- Evidence: fights to level 60: warrior 446/568/155/507/225; rogue 10160/294/5871/3418/569; mage 2337/213/267/656/179. Rank-0 wall: warrior 50, rogue 50, mage 100. Rogue has seeds near 10k fights (hours of play). The fights-to-45 parity spec is still skipped (GAME_OVERVIEW header). Boss-attempt luck (one in four gate fights, engine/rewards.ts:17,89-91) inflates the spread, but the rogue median is 7.7x the warrior's.
- Suggestion: options: rebalance rogue ability TUNING (engine/abilities.ts:64); smooth boss luck (guarantee a boss attempt after n gate fights); or accept class identity and say so.
- Size: M
- Owner question: yes

### PLAY-5 Research is very long and gated behind a level most runs do not reach
- Severity: P2
- Category: balance
- Evidence: research costs `25 x 2^level` credits (engine/economy.ts:25), cap 10 (services/player-management.service.ts:39, enforced :858), one credit per kill (services/combat-manager.service.ts:443). Maxing one upgrade costs 25,575 credits, all four 102,300 kills; level 5 costs 775. Research unlocks at 150 (rank 3+ in the sim). Treasure Hunter and Quick Learner give +10% per level (player-management.service.ts:908-920), so a max upgrade is +100%. Credits are awarded at :443 regardless of unlock, so a pool is probably banked by the time it unlocks (not run in game).
- Suggestion: options: keep; scale credits with level; flatten the doubling.
- Size: S
- Owner question: yes

### PLAY-6 Offline pays 50% of the measured rate for at most 8 h; Fast mode makes online far better per hour
- Severity: P2
- Category: balance
- Evidence: services/offline-progress.service.ts:47-53: EFFICIENCY 0.5, MAX_AWAY_SEC 8 h, MIN 60 s. Fast mode is 5x in all builds (GAME_OVERVIEW section 4), so an hour online at 5x earns 10x an hour away. An 8 h absence equals 4 h of 1x play (0.8 h of 5x). Offline pays gold, XP, credits and prestige XP (:206-216) but no item drops, boss attempts, bounty progress or deaths. Rates are measured at the current wall and gatedXp stops at an uncleared boss (:204). Rested XP adds `hours x xpToNext x 0.25`, capped at 1.5 x xpToNext (:60-62), so at most about 1.5 levels: matters early, little later. A new save pays nothing offline until two 30 s samples exist (:130, :178).
- Suggestion: options: leave; raise efficiency toward 0.75 and the cap to 12 h; or make Fast mode cost something (it is labelled dev but ships).
- Size: S
- Owner question: yes

### PLAY-7 Skill points only come from levels above the lifetime peak; docs say every level
- Severity: P2
- Category: docs / functionality
- Evidence: models/entity.model.ts:312-316 grants a point only when `level > peakLevel`. GAME_OVERVIEW section 3 says "each level gives a skill point" and lists unlock levels 1/5/10/20/30; abilities do unlock at those levels (engine/abilities.ts:78-102) but do not cast before the Skills unlock at 50 (services/player-management.service.ts:458). Players hit 50 with about 49 banked points; after a reforge, points come only above the old peak. Reset costs 100 x level gold (:419).
- Suggestion: update the doc; confirm "no points on a rebuild" is intended.
- Size: S
- Owner question: no

### PLAY-8 GAME_OVERVIEW lists the old unlock ladder
- Severity: P2
- Category: docs
- Evidence: the doc says Smithing 5, Relics 10, Bestiary 15, Research 20, Sets 25, Prestige 50 (sections 7-12). Code: see the ladder above (services/feature-unlock.service.ts:44-54); sets are available from the start per PLAN.md. Section 10 ("first purchase around level 14 to 21") and section 21 ("first reinforce at level 6 to 9") are therefore wrong. Tutorial levels (section 16) were not re-checked.
- Suggestion: rewrite sections 3, 7-12 and 21 from the ladder.
- Size: S
- Owner question: no

### PLAY-9 GAME_OVERVIEW and SIMULATION.md balance numbers are stale and conflict
- Severity: P2
- Category: docs
- Evidence: code has bossHp 2.8, bossDamage 2.6 (models/entity.model.ts:25-26); doc section 4 says 2.5 and 2.3. Section 21 shows walls 75/125/175/200/225/250; the current run gives 50/50/75/75/125/125. SIMULATION.md holds four tables (pre-rework, W3, balance pass 2, skill retune) with no "current" marker. Reforge +60% per tier matches code (entity.model.ts:52).
- Suggestion: regenerate section 21 from the sim and mark SIMULATION.md history as history.
- Size: S
- Owner question: no

### PLAY-10 The sim cannot answer DEV_REVIEW 3.1-3.3 under the unlock ladder
- Severity: P2
- Category: code / test
- Evidence: 60-level runs never reach Smithing or Research, so "first reinforce at level" and "first research at level" print `-` for all seeds; research and smithing payoff (3.3) is unmeasured, and the sim does not model prestige, mastery, awakening or Paragon (PLAN.md). DEV_REVIEW 3.2 still says the cost curve is exponential; code is linear (engine/economy.ts:19-23). 3.1 is resolved in that gold scales (see PLAY-2).
- Suggestion: run the sim to a target of 150+ with smithing and research on and off over seeds 1-10, then update DEV_REVIEW (needs a scratch spec; see Commands for the PM).
- Size: M
- Owner question: no

### PLAY-11 Relic count is 15, not 20
- Severity: P3
- Category: docs
- Evidence: services/relic-manager.service.ts defines 15 relics (ids r1 to r20 with gaps, e.g. r16 Codex of Fortune, r20 Keystone of Mastery); GAME_OVERVIEW section 8 says 20. Grep for `name: '` returns 15.
- Suggestion: fix the doc, or confirm five relics are missing.
- Size: S
- Owner question: no

### PLAY-12 Dead models and a loadout TODO remain
- Severity: P3
- Category: code
- Evidence: models/smithing.model.ts, tag-modifier.model.ts and loadout.model.ts have no production importers (only their specs). services/game-save.service.ts:227 "Loadouts (TODO: implement proper loadout service)" and :286 "Full implementation would restore actual items". Loadouts do not capture relic slot 2 (PLAN open follow-up).
- Suggestion: delete the dead models or wire them; track the loadout TODO.
- Size: S
- Owner question: no

### PLAY-13 Prestige XP accrues from the first kill and is spent in one go at level 200
- Severity: P2
- Category: balance
- Evidence: `prestigeService.addXp(1)` per kill runs unconditionally (services/combat-manager.service.ts:440; offline :214). Tier cost doubles from 100 (services/prestige.service.ts:74,314), so a path costs 700 and all five paths 3,500 XP (3,500 kills, minutes of play). By the time Prestige unlocks at 200 the pool covers every tier, so the 45 options become one menu with nothing to earn; Paragon (800) then absorbs overflow (:48-65). Respec refunds 75% (:46).
- Suggestion: options: keep (Paragon is the long sink); start XP only from the unlock; scale tier costs up.
- Size: S
- Owner question: yes

## Systems check (doc vs code)

Verified, no gap found: 600 s stalemate loss (engine/fight-engine.ts:116); boss attempt every 4th gate fight (engine/rewards.ts:17); gated XP stops one short (rewards.ts:99-124); repeat boss pay 25% (rewards.ts:20,140); loot never outlevels the player (rewards.ts:78-83); set roll cost 15 (models/set-vault.model.ts:267); research cap 10; prestige respec 0.75; offline and rested rules (above); rested pool (services/combat-manager.service.ts:180-199, 426); tier narrowing after 2, 3 and 5 consecutive deaths (models/encounter.model.ts:354-359; the doc only says "narrow"); reinforcement carry-over on equip (combat-manager.service.ts:580-583); Treasure Hunter applies to all gold through addGold (player-management.service.ts:690-700); relic and prestige changes recompute bonuses (:255-261).

## Old audit (docs/overhaul/audit/progression.md) re-check

| Item | Status |
|---|---|
| 1 rebirth wipes bonus blocks; 2 relic bonuses refresh only on ascension | fixed since (changed$ and levelUp subscriptions, player-management.service.ts:255-261) |
| 3 prestige options cosmetic, no sink | fixed since (typed options, 75% respec, Paragon); remaining sink issue is PLAY-13 |
| 4 class inert; 5 skills no effect | fixed since (classPassives, engine/abilities.ts) |
| 6 set modifiers display-only | fixed since per GAME_OVERVIEW section 11; not re-read in code |
| 7 reinforcement lost on auto-equip | fixed since (combat-manager.service.ts:580-583) |
| 12 research cap unenforced, Treasure Hunter boss-only | fixed since (player-management.service.ts:39,858; addGold) |
| 13 duplicate research and set-conversion models | fixed since (files gone); other dead models remain, PLAY-12 |
| 14 smithing temper/imbue unused | known (overhaul audit): smithing.model still dead; 15 slot-unlock file gone |
| 16 two unlock systems | fixed since (one FeatureUnlockService) |
| 17 require() | fixed since (none in non-spec code) |
| 18 attackSpeed sign | fixed since (services/item-filter.service.ts:96 uses 1/attackSpeed) |
| 8-11, 19-21 | not rechecked |

## Not covered

Corrupted zones and rare spawns, set mastery and Ancient pieces, relic awakening and Paragon in play, bounty templates and reroll, achievement counts, item generation and rarity odds, wall advisor trigger and options, save/migration, bestiary, tutorials. Real-play pacing (no browser run); all times are sim game seconds at 1x. Prestige, mastery, awakening and Paragon are not in the sim.

## Commands for the PM

- Sim report (about 40 s; the run behind the tables): `npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/simulation/**/*.spec.ts' 2>&1 | grep "\[BALANCE\]"`
- For PLAY-10, a scratch spec at targetLevel 150+ with spendSmithing/spendResearch on and off over seeds 1-10 is needed; not written here because code changes were out of scope.
