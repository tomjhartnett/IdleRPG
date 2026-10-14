# Lane R1 rested-loot (branch lane/rested-loot)

Built
- Rested XP: the pool lives in CombatManagerService (offline-progress would be a circular dep). Bind via
  OfflineProgressService getters (they delegate): `restedXp`, `restedCap` (1.5 x xpToNext at current level), `rested$`
  (BehaviorSubject<number> of restedXp; re-read restedCap on level change).
- Accrual: on claim and on tab-hidden catch-up (> 60s away): + awayHours x xpToNext x 0.25, capped. Persisted as
  `restedXp` inside the existing offline snapshot (game-save already serializes the snapshot object; no change needed).
- Kill XP: bonus = min(base XP, pool), consumed; computed through gatedXp so it never crosses the boss gate.
- WelcomeBackSummary gains optional `restedGained` (optional so app.component.spec's literal still compiles; UI may show it).
- Loot: GameEvent `{type:'loot', item:{name,rarity,level,slot,setId?,iconPath}, outcome, upgradeDelta?}`.
  Outcomes: equipped, discarded, absorbed (vault absorb or set-item upgrade), vaulted (set piece), pending
  (manual decision, emitted when the drop is held; the later manual equip/discard emits nothing). Once per drop.
  upgradeDelta = weight diff (DPS diff for main hand), absent when the slot was empty.
- LootFeedService (new, providedIn root, must be injected once so it subscribes): `entries$` (newest first, max 20,
  `{item,outcome,upgradeDelta,jackpot,at}`), `jackpot$` (emits entries for Epic+ or set pieces), `snapshot`, `clear()`.

Issues
- Spec for loot/rested is a new file: combat-manager-rested-loot.service.spec.ts.

Files touched outside my paths: none.
Wiring for UI lane: inject LootFeedService somewhere eager (e.g. the combat page) so it starts listening.
Not done: UI (rested bar, feed, banner, sound).

Tests: ng test 1240/1240 SUCCESS; ng build passes (existing budget/unused-file warnings only).
