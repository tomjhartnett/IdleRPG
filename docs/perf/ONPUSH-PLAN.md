# OnPush plan (dc-4)

Status: pilot done on floating-text, achievement-toast, feature-unlock-notification (markForCheck from their subscriptions and
timers; floating-text marks in ngDoCheck only when a new float arrives). Already OnPush: fx-banner, inventory-slot, loot-feed,
next-goal, wall-advisor (loot-feed pattern: subscribe, assign, `cdr.markForCheck()`).

Method: counts below come from grep (inputs, subscribe calls, getters, method calls in the template, injected services), not a
line-by-line template read. Each batch lane must read its template first and confirm the "reads" column.

Why none is a drop-in: most components read mutable fields of PlayerManagementService / CombatManagerService straight from the
template (directly or through getters). Under OnPush nothing marks them dirty when the 100 ms tick (outside the zone, fu-68)
changes that state. Each needs a change source: an `@Input` from a parent, a signal/`toSignal` of a service stream, or a
subscription that calls `markForCheck`. Template method calls stay legal but only re-run when the view is checked.

| Component | Template reads | Blocks OnPush | Change needed | Size | Risk |
|---|---|---|---|---|---|
| skill-bar | CombatManager + PlayerManagement fields via 2 getters, 26-line html | direct service reads, no stream | subscribe to tick/state stream, markForCheck (or signal) | S | low |
| skills | PlayerManagement skill state, 6 getters | direct service reads | stream + markForCheck; clicks already mark | S | low |
| item-filter | ItemFilterService + SaveSlotManager, 4 getters | direct service reads | filter stream to signal/markForCheck | S | low |
| research-bank | PlayerManagement, 20 template method calls | method calls over mutable state | markForCheck on bank/inventory change; or compute view model | M | med |
| relic-page | RelicManagerService, 4 subscribes, 6 getters | already subscribes; getters read service | add markForCheck in the 4 subscribers | S | low |
| inventory | PlayerManagement, 15 getters, 1 subscribe | getters over live inventory | signal for inventory; markForCheck in the subscriber | M | med |
| tooltip | 6 inputs, PlayerManagement, 11 getters | getters depend on service state (compare vs equipped) | inputs cover item; markForCheck on equipment change | M | med |
| player-info-panel | 7 inputs, 3 outputs, LootFeed, 7 method calls | mostly inputs already; method calls on mutable objects | make inputs new references or markForCheck from parent | M | med |
| combat-display | 31 inputs, 3 outputs, 11 getters | parent likely passes the same object mutated in place (input references never change) | parent passes new references or a snapshot per tick; hosts floating-text and fx-banner | L | high |
| encounter-panel | CombatManager + EncounterService, 16 getters | direct service reads at tick rate | tick stream to markForCheck (throttled) | M | med |
| combat-page | 34 getters over CombatManager, Achievement, Records, PlayerManagement | parent of many OnPush kids; 34 live getters | signal view-model per tick; do after its children | L | high |
| player-stats | 38 getters, 5 method calls, ngDoCheck/timer | live stats recomputed each cycle | single stats snapshot signal updated on tick/equip | L | high |
| player-bestiary | CombatManager + PlayerManagement, 9 getters, 9 method calls | method calls on mutable kill records | markForCheck on kill event; getters to computed | M | med |
| loadout-manager | PlayerManagement + RelicManager, 8 method calls | direct service reads | markForCheck on loadout change | M | med |
| smithing | PlayerManagement + Prestige, 8 method calls | reads inventory, gold, costs live | markForCheck on inventory/gold change | M | med |
| set-conversion | ItemGenerator, PlayerManagement, SetMastery, 10 method calls, 288-line ts | mutable service reads, local mutable state | markForCheck on conversion actions and inventory changes | M | med |
| prestige-page | PrestigeService, 17 getters, 8 method calls | live prestige state | stream + markForCheck | M | med |
| rebirth-preview | CombatManager, PlayerManagement, RunHistory, 198-line html | preview computed from live state | markForCheck on state change; consider computed | M | med |
| journal | Achievement, Bounty, Records, 14 method calls, 1 subscribe | method calls on live collections | markForCheck on unlock/progress streams | M | med |
| main-menu | SaveSlotManager, 8 method calls, 288-line ts | save-slot list mutated in service | markForCheck after slot ops (mostly click-driven) | M | low |
| tutorial-overlay | TutorialService, 1 subscribe, 5 getters | step state in service | markForCheck in the subscriber; getters from the step | S | low |
| dev-page | CombatManager, 7 method calls, 206-line html | dev tool, reads live state | leave Default or markForCheck on a timer; low value | M | low |
| header | 9 services, 2 outputs, 4 async, 15 getters, 7 method calls | widest service surface; mixed async and direct | convert direct reads to async/signals one by one | L | high |
| app (root) | 7 services, 6 subscribes, 7 getters, 145-line html | hosts everything; root must stay a change source | last; change only after children are OnPush | L | high |

## Order (batches have disjoint folders, so lanes can run side by side)

1. Batch A (small, low risk): skill-bar, skills, item-filter, relic-page, tutorial-overlay.
2. Batch B: inventory, tooltip, research-bank, smithing, set-conversion, loadout-manager.
3. Batch C: journal, main-menu, prestige-page, rebirth-preview, player-bestiary.
4. Batch D (tick-driven): encounter-panel, player-info-panel, player-stats. Add one shared tick/state signal first, throttled to the
   display rate, so the three do not each invent their own.
5. Batch E (parents): combat-display, then combat-page, then header; dev-page optional.
6. Last: app component.

Per batch: run the component specs, then watch the app in the dev server for stale displays (the failure mode is a value that stops
updating). A stale value is cheaper to find per batch than after all 22.

## Lint rule

`@angular-eslint/prefer-on-push-component-change-detection` is off. Set to `warn` once batch C is merged (about 16 of 30 OnPush), so
new components default to OnPush and the remaining list shows up in lint output. Set to `error` after batch E, with an eslint-disable
and a reason on dev-page if it stays Default.
