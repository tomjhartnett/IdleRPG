# W3-F audio handoff (branch lane/audio, base d4d18ee)

## Built
- `services/audio.service.ts`: synthesized Web Audio (oscillators and noise bursts, no assets). AudioContext is created lazily on the first pointerdown/keydown; no sound before that. Master gain follows `{enabled, volume}`, stored in localStorage `idleRpg_audio` (default on, 0.4). API: `setEnabled`, `setVolume`, `enabled$`, `volume$`, `enabled`, `volume`.
- Sounds: hit, crit, dodge (damage 0), monster death (kill), player death, level up, boss horn (bossClear and rebirth), loot sparkle (setPieceGained, researchPurchased, relicAscended), achievement fanfare (`unlockedNow$`), reforge clang (reinforce), ability fire/frost/heal/default by id or name regex.
- A 100ms poll reads `recentAttacks` and `recentAbilityEvents`; each object sounds once (WeakSet), history at startup is skipped. DoT ticks are silent. Above 1x hits are capped at 6/s; 1000x skips hits.
- No AudioContext (Karma): `play` returns quietly; errors are swallowed.
- `app.module.ts`: APP_INITIALIZER with `deps: [AudioService]` so it starts eagerly.

## Not done
- No header control yet. Loot rarity pitch not done (item drops are not on the event bus; loot sound is set-piece only).
- Dodge is inferred from damage <= 0 in `recentAttacks` (the manager drops the `dodged` flag).

## Header snippet (settings popover; inject `public audio: AudioService` in HeaderComponent)
```html
<label><input type="checkbox" [checked]="audio.enabled$ | async" (change)="audio.setEnabled($any($event.target).checked)"> Sound</label>
<input type="range" min="0" max="1" step="0.05" [value]="audio.volume$ | async" (input)="audio.setVolume(+$any($event.target).value)" aria-label="Volume">
```

## Test state
- `npx ng test --watch=false`: 1202/1202 SUCCESS (7 new). `npx ng build`: OK.
