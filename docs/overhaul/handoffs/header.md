# Lane W2-E header

Built
- Header: removed Auto and Fast Mode checkboxes. "Show item roll percents" now lives in a cog settings popover
  (`.settings-button`, aria-expanded, closes on Escape and outside click); binding unchanged
  (`combatService.showPercents` + `saveSlotManager.toggleShowPercents()`).
- Removed dead members: `isTestingMode`, `isFastMode`, `toggleTestingMode()`, `toggleFastMode()`.
  The header had no settings @Inputs/@Outputs beyond pageChange/returnToMenu (kept). Added ElementRef ctor param.
- Phone width (<=768px): nav buttons wrap, right section goes full width and wraps, summary wraps; Journal, next-goal,
  summary and achievement toast kept.
- Dev page: "Dev tool: combat speed" panel with Turbo 1000x (`setSpeed(1000,{dev:true})`) and Reset to 1x.
- Specs updated/added for header (no checkboxes, popover open/Escape/outside click/toggle) and dev page turbo.

Gate: `npx ng test --watch=false` 1199 of 1199 pass; `npx ng build` passes.

Outside my paths: none required. Note `saveSlotManager.toggleAutoMode`/`toggleFastMode` are now unused by the header
(app.component still maps settings.fastMode to 5x); owners may delete them later.
Not done: no visual check in a real browser at phone width (CSS only).
