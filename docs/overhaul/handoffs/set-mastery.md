# set-mastery handoff (lane/set-mastery)

Built
- SetMasteryService (services/set-mastery.service.ts): per kill with a full 6-piece worn, +1 mastery xp for that set. xp to go from level n to n+1 = ceil(100*1.2^n) (level 5 ~740 kills, 20 ~18.6k). Overflow carries over several levels. A level gain calls playerManagement.updateAllBonuses().
- Mastery stored in SetVault.mastery {setId:{level,xp}} (serialized; old saves -> {}).
- Applied with no player-management edit: item-set.model keeps a module-level mastery lookup (setMasteryLevels); getActiveSetBonuses returns bonuses scaled by 1+0.02*level. deserializeVault and the service publish the levels.
- Ancient: Item.ancient (+25% via powerMultiplier), persisted in item-serialization. Roll rule (chooseSetRoll, set-vault.model): any unowned piece left -> always a new unowned piece; once all owned -> Ancient copy of a random piece of a completed set, preferring non-Ancient ones; keeps the piece's smithing; marks vault and worn copy.
- UI: Sets page mastery row (level, bar, +%), "Ancient!" in roll result, gold frame + "A" badge in inventory-slot, tooltip line.

Files touched outside my paths: none. (Existing set-conversion spec updated: "runs dry" test now expects an Ancient roll.)

NEEDED (outside my paths): SetMasteryService is providedIn root but must be instantiated at app start or mastery only accrues while the Sets page is open. Add to src/app/app.component.ts: inject `private setMastery: SetMasteryService` in the constructor (import from './services/set-mastery.service'). Also after a save load that replaces playerManagement.setVault via a path other than deserializeVault, call setMastery.sync().

Not done: Ancient is not carried through item-generator rescaling (scaleSetItemsToLevel) - untested there; no full suite/e2e run (owner instruction).

Tests: set-mastery, set-conversion, set-vault, item-set, item-serialization specs: 114 pass; npx ng build passes.
