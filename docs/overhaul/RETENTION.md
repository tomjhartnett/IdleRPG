# Retention and gameplay analysis (post-overhaul)

Written 2026-10-14 against `claude/overhaul`, after waves 1–3. It looks at what keeps a player coming
back and where the game still leaks, without changing what the game is: an idle, WoW-flavoured loot
auto-battler whose spine is **push → hit a wall → reforge → return stronger**.

## What the overhaul already fixed

| Leak (audit) | Now |
|---|---|
| No offline progress: closing the tab paid nothing | 8h-capped offline rewards and a Welcome Back summary |
| No short-term goals | Bounties (3 active, 1 daily, rerolls) |
| No long-term goals | ~29 achievements with titles, the zone Bestiary collection, item sets |
| Class choice did nothing | Class growth, passives and 17 auto-cast skills |
| Combat had no failure state | Tiers, affixes, risk policy, boss gates every 25 levels |
| Rebirth read as data loss | Reforge preview, the "N% faster" banner, tutorials |
| Silent, static screen | Floating combat text, banners, loot reveal, sound |
| Bonuses vanished on rebirth or load | Every bonus is recomputed (D9) |

## Remaining gaps, by player moment

### 1. Coming back after a break: the first 30 seconds
The Welcome Back modal pays out, but nothing makes the *next* session start strong. Idle games
retain through a "returning is rewarded" feeling that lasts beyond the popup.
**Patch (A): Rested XP.** This is WoW's own mechanic, so it fits the game's identity. Time away
builds a rested pool (capped at about 1.5 levels of XP). While rested, kills pay double XP until the
pool is spent. The XP bar shows the rested portion in blue. It turns "I was away" into "I'm powered up
right now".

### 2. Moment-to-moment: loot is invisible
Auto-equip (which the game needs) means most drops are judged and discarded silently. The loot
fantasy, the thing the genre runs on, never surfaces, except as a slot icon changing.
**Patch (B): a loot feed plus jackpot moments.** A compact feed of the last drops shows what dropped,
what happened to it (equipped / discarded: worse / absorbed into a set) and the upgrade delta.
Epic-and-up drops and set pieces trigger a banner and sound even when auto-handled.
**Patch (C): rare spawns.** About 1–2% of encounters are a Treasure Goblin (flees after a few
seconds; kill it for a gold burst) or a Mimic (rare, guaranteed rare-or-better loot). The art exists.
A variable-ratio jackpot is the strongest idle-loop hook, and it costs nothing in identity.

### 3. Hitting the wall: the most likely quit point
The boss gate is the design's main beat, but a player who loses five boss attempts in a row sees only
losses. The next-goal widget mentions reforge, but nothing diagnoses the wall.
**Patch (D): wall advisor.** After N failed attempts on the same gate, show a card: what beat you
(their DPS vs your EHP, the affix that countered you), your options ranked (reforge now, with the
projected wall from the preview maths; spend N research; reinforce your weakest slot; try Safe), and
a one-click Reforge. A wall should feel like a decision, not a stall.

### 4. The long tail: past level 150
Zones cycle as "Corrupted" copies of the same rosters, so late progression repeats content.
**Patch (E): corrupted zones get their own roster** (the 24 extra creatures painted for this), one
extra affix per encounter, and a rising Corruption tier with a better loot multiplier per cycle.
It is still the same loop, with new faces and a clear "deeper" signal.

### 5. Measuring yourself
Run history exists, but the only comparison shown is the post-rebirth banner.
**Patch (F): Records.** Personal bests in the Journal: highest level, highest reforge rank, fastest
time to each boss, longest win streak, total kills and play time. During a run, a "vs your best"
marker on the next-goal widget shows how far ahead of the record the current run is. Self-competition
is the idle genre's leaderboard.

### 6. Identity and attachment
Achievements grant titles, but nothing shows them.
**Patch (G):** the chosen title shows under the hero's name on the combat screen, with a title picker
in the Journal.

## Not recommended (would change the identity)
- Manual combat or skill buttons: the game is meant to be watched, not played with reflexes.
- Energy or stamina timers that gate play: they punish the core idle promise.
- Paid or social systems: out of scope for a single-player browser game.

## Patch plan

| Patch | Where | Depends on |
|---|---|---|
| A Rested XP | offline-progress, combat XP award, the XP bar | — | Shipped: `OfflineProgressService` rested pool, XP bar in `player-stats` |
| B Loot feed and jackpot | game-events `loot` event, combat-manager, a new feed component | — | Shipped: `LootFeedService`, `loot-feed` component |
| C Rare spawns | engine/zones and encounter (after the balance lane) | balance merge | Shipped: `zones.ts` `rollRareSpawn`, `combat-manager`, `encounter-panel` tag |
| D Wall advisor | a new advisor service plus a card on the combat page | — | Shipped: `WallAdvisorService`, `wall-advisor` component |
| E Corrupted rosters | engine/zones (after the balance lane) | balance merge | Shipped: `zones.ts` `CORRUPTED_ZONES` |
| F Records | run-history plus the Journal tab | — | Shipped: `RecordsService`, `journal` Records tab |
| G Titles shown | achievement service, combat-display | — | Shipped: `AchievementService` titles, `combat-display` |
