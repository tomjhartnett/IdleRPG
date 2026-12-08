# IdleRPG

A browser idle RPG built in Angular. Pick a class and the hero fights automatically through zones and bosses
every 25 levels; you decide what to equip, smith, research and prestige, and when to reforge and come back stronger.
Runs entirely client-side with 5 local save slots. Built with Angular 22 and TypeScript 6.

## Run

```sh
npm install
npm start          # dev server (ng serve)
npm test -- --watch=false   # unit tests (Karma, ChromeHeadless); the gate (collects no coverage)
npm run test:coverage       # same with a coverage report (over 3 minutes); only this command checks the coverage floor set in karma.conf.js
npm run lint       # ng lint, rules in eslint.config.js
npm run build      # production build
npm run smoke      # headless end-to-end smoke test: plays hands-off; fails on console errors, uncaught exceptions,
                   # horizontal overflow (1400/400 px) or a stalled idle loop (level must rise 3+ in 30 s at 5x)
```

## Docs

- `docs/GAME_OVERVIEW.md`: how the game plays, system by system
- `docs/SIMULATION.md`: balance simulation and tuning
- `docs/DEV_REVIEW.md`: original review, what the overhaul resolved and the December 2026 status
- `docs/audit/`, `docs/balance/`, `docs/perf/`: dated audits, balance study and the OnPush plan
- `docs/overhaul/`: overhaul plan, audits and lane handoffs
- `docs/archive/`: pre-overhaul planning notes

## Art

Icons and portraits are generated as sprite sheets and exported to `src/assets/gen/`; see `art-pipeline/README.md`.
