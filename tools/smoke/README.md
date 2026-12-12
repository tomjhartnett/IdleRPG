# Smoke test

`npm run smoke` (or `node tools/smoke/run.mjs [--port N] [--keep-shots] [--play-sec N] [--speed N] [--strict]`)

Serves the already-built app from `dist/` (the `outputPath` in `angular.json`) with a small built-in static server on a
free 127.0.0.1 port (SPA fallback to `index.html`; closed on exit and on SIGINT/SIGTERM). Run `npx ng build` first
(`npm run gate` does); with no `dist/index.html` the script fails fast. It starts no second compile. Drives windowless Chrome (`--headless=new`) over the
DevTools protocol using Node's built-in WebSocket (no extra dependencies; Node 22+). Set `CHROME_PATH` if Chrome is not
in Program Files. Takes about 2 minutes. Exit code 0 = pass.

Scenario: menu, new game in slot 1, pick a class, skip all tutorials, 5x speed, play 30 s (clicking Equip on each loot
prize, since combat waits for it), assert the level rose, check no horizontal overflow at 1400 and 400 px, visit every
nav page (Smithing, Relics, Prestige only if unlocked), reload and assert the level persisted, return to the menu and
assert the slot card shows the save and at least one kill.

Fails on any failed assertion, uncaught exception or `console.error`. Screenshots go to `tools/smoke/out/` (git-ignored).

Allow-list (in `run.mjs`): console messages matching `Failed to load resource` (missing static files).
The run must progress unattended: no loot clicks, level rises by 3+ in 30 s at 5x.
