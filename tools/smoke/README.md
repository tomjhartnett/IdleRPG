# Smoke test

`npm run smoke` (or `node tools/smoke/run.mjs [--port N] [--keep-shots] [--play-sec N] [--speed N] [--strict]`)

Starts `ng serve` on a free port (log in `out/ng-serve.log`), drives windowless Chrome (`--headless=new`) over the
DevTools protocol using Node's built-in WebSocket (no extra dependencies; Node 22+). Set `CHROME_PATH` if Chrome is not
in Program Files. Takes about 2 minutes. Exit code 0 = pass.

Scenario: menu, new game in slot 1, pick a class, skip all tutorials, 5x speed, play 30 s (clicking Equip on each loot
prize, since combat waits for it), assert the level rose, check no horizontal overflow at 1400 and 400 px, visit every
nav page (Smithing, Relics, Prestige only if unlocked), reload and assert the level persisted, return to the menu and
assert the slot card shows the save and at least one kill.

Fails on any failed assertion, uncaught exception or `console.error`. Screenshots go to `tools/smoke/out/` (git-ignored).

Allow-list (in `run.mjs`): console messages matching `Failed to load resource` (missing static files).
Known app bugs reported as `KNOWN` rather than failing (use `--strict` to fail on them): 400 px combat-page horizontal
overflow (scrollWidth 582).
