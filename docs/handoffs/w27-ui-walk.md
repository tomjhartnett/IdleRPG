# w27 UI walk: blocked again by the lag hold (partial: 1366, first tutorial only)

Branch w27/walk (base 5bd84bb ok). Dev server on :4301 ran once and a Playwright script (Temp/w27walk/walk.mjs, Chrome channel, headless) ran at 1366x768 once. The server then died (page crashed during the risk-speed tutorial). Restarting it was refused twice, 60 s apart:

"pool full, retry in ~30s: The desktop is lagging (CPU 99% over 90%), so the station is holding new work (heavy work). When it clears, the station sends you a "[station] lag hold cleared" message."

## Seen (1366x768, one run, partial)
- fu-113: after startTutorial('research-unlock') the header's active button went from Combat to Research Bank. Also Bestiary, Relics, Prestige, Item Sets, Smithing and Awakening (Relics) tutorials each made the matching page button active. Verdict: works.
- fu-114 (research-unlock step 1): card rect l562 t8 r982 b220; target (Research header button) l452 t9 r542 b53; no overlap with the target. The card covers header buttons Smithing, Relics, Prestige and one unlabelled button (known minor fu-128). Shot: docs/audit/2026-12/shots/w27-tut-research-unlock-s0-1366.png (+ .review.png), not opened by me. Verdict: partly (one tutorial checked).
- Other tutorial shots were taken after my script wrongly reset the viewport to 764x485 (script fixed, not rerun); I deleted those (my own scratch).
- Console/page errors: not collected (script died before its report).

## Not done
fu-115 toast/banner on Combat, dc-10/fu-120 aria snapshots, tab stops, Enter/Space, rebirth backdrop, 1920 walk, critique, console report.
Rerun once the hold clears, in slot-5: `node C:/Users/tomjh/AppData/Local/jarvis/app/scripts/hidden-launch.mjs -- npx ng serve --port 4301`, wait for HTTP 200, then `node C:/Users/tomjh/AppData/Local/Temp/w27walk/walk.mjs 1366 768` and `... 1920 1080` (each under ~4.5 min; the script covers every item).
Files touched outside my paths: none. Server stopped (pid 11824, target 6260 gone). Test state: nothing run.
