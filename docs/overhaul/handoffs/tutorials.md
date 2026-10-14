# Tutorials lane (W3-C)

Built
- `TutorialService` now takes `(Injector?, GameEventsService?)` (both optional so `new TutorialService()` in sim-engine still compiles) and subscribes to `events$`.
- New `Tutorial.eventTrigger` field; event tutorials are skipped by `checkAndTriggerTutorial` and queued by `triggerByEvent` (same queue, 5s gap, Skip All, per-slot persistence unchanged).
- New tutorials: `class-skills` (any levelUp), `risk-speed` (levelUp >= 3), `bestiary-intro` (>= 15), `boss-gate` (levelUp >= 25), `reforge-intro` (death after reaching level 25), `journal-intro` (kill event while `BountyService.claimableCount > 0`, fetched lazily via Injector to avoid a cycle).
- Nav map: `risk-speed`, `boss-gate`, `reforge-intro` switch to the `home` page first.
- Copy updated: items step 1, set-item step 1 (bosses every 25), prestige step 1 (choices matter).
- Dev-only `warnMissingTarget(step)`: warns once per step; overlay calls it instead of its own always-on console.warn.
- Spec `tutorial.service.spec.ts`: selector allow-list (hand-built from template greps), each event trigger, no trigger with tips off, warn-once.

Issues
- `<app-skills>` is not mounted in any template or header button (SkillsComponent is only declared in app.module), so the skills tutorial points at `app-player-stats` and its copy says "the skills page". Once a nav button or page exists, retarget `class-skills-*` to it and add to the spec allow-list.
- Journal tutorial only fires on kill events (bounty progress changes there); a bounty completing from another event type waits for the next kill.
- Reforge tutorial uses "death after level 25" (tracked from levelUp events); a loaded save at level >= 25 only learns the level on its next levelUp.

Files touched outside my paths: none.
Test state: `npx ng test --watch=false` 1205 SUCCESS; `npx ng build` passes.
