# L5 retention handoff (branch lane/retention)

## Built
- `GameEventsService` (events$ + emit), `BountyService` + `models/bounty.model.ts` (7 templates, 3 active + 1 daily, claim, 1 reroll/bounty/day, injectable `now`/`rng`), `AchievementService` + `models/achievement.model.ts` (29 achievements, title + skill point/gold/credit reward, `unlockedNow$`).
- `app-journal` (Bounties / Achievements tabs), `app-next-goal` (priority: claimable, boss within 10 levels, reforge, research, feature unlock, closest bounty), `app-achievement-toast` (in journal folder, rendered by header).
- Header: Journal nav button with claimable badge, `<app-next-goal>` and toast inside right-section. app.module declares all three.
- Services start listening via header injection (always rendered in game).

## Events (all `{type: ...}`, emit via GameEventsService.emit)
kill{monsterLevel,rarity,tier,affixes,zoneId,isBoss}, death, levelUp{level}, bossClear{level,firstClear}, rebirth{reforgeRank}, reinforce{newLevel}, setPieceGained{setId}, researchPurchased{key,level}, relicAscended{id}.
Zone ids: greenwood, mirefen, ashen, frostpeak, crypts, wastes (ZONES in bounty.model; level 1/25/50/75/100/125). Boss clear at level L*25 is zone L's boss (level 25 = Gnarlfang).

## app.component line (add near other pages)
`<app-journal *ngIf="currentPage==='journal'"></app-journal>`

## Save snippet (game-save)
save: `retention: { bounties: this.bountyService.serialize(), achievements: this.achievementService.serialize() }`
load: `this.bountyService.restore(d.retention?.bounties); this.achievementService.restore(d.retention?.achievements);`
new/slot switch: `bountyService.reset(); achievementService.reset();`
Note: restore() refills missing bounties and rolls a new daily if the date differs.

## Who emits what
- Combat/engine: kill (every kill; tier null if no encounter tier; zoneId from level), death, levelUp, bossClear (firstClear from boss bookkeeping), setPieceGained (item drop of a set).
- PlayerManagementService.upgradeWeapon/rebirth: rebirth{reforgeRank}. Reinforce flow (smithing): reinforce{newLevel}. Research purchase: researchPurchased{key,level}. RelicManager ascension: relicAscended{id}.
- Nothing is emitted yet, so bounty progress and achievements stay idle until the engine lane wires these.

## Not done / notes
- "Complete a set" achievement replaced by set-piece counts (1, 25); needs a set-complete event to do properly.
- Bounty "this run" level progress starts at current level; no reset-on-rebirth hook (call bountyService.reset() on rebirth if wanted).
- `ng build` reports a pre-existing bundle budget warning only.
- Next-goal polls every 2s for level/gold changes.

## Test state
`ng test --watch=false`: 1290 of 1290 pass (ChromeHeadless). `ng build` passes.
