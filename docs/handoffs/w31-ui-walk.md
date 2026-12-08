# w31 UI walk (fu-136, fu-137, fu-139): NOT WALKED

Base aea84b9, slot-6, branch w31/walk. No source changes. Karma and the gate not run.

## Built
- Walk script tmp/w31walk/walk.mjs (slot-6, gitignored, so not in the commit). Sections by argv: `toast` (900/1024/1100/1366/1920), `log` (nogate/gate/gatealone at 1366 and 1920, lists any log line under either banner), `relic` (tutorial steps 1-4, lists first-row cards covered by the tooltip), `reg` (skip link with and without tutorial, header, research, rebirth), `all`. Writes docs/audit/2026-12/shots/w31-<item>-<width>.png plus .review.png. Prints console and page errors at the end.

## Issues
- The station lag hold ("desktop is lagging, CPU 99-100% over 90%") refused every heavy command: `pnpm install --frozen-lockfile` once, and the `ng serve --port 4236` hidden launch three times (about 60 s apart). node_modules already exists in slot-6, so the install was likely not needed.

## Not done
- Everything: no verdicts, no shots, no critique. Items 1 to 4 of the brief are all unwalked.
- No dev server was started, so nothing is left running.

## To resume (fresh lane or the PM, once the lag hold clears)
1. `node C:/Users/tomjh/AppData/Local/jarvis/app/scripts/hidden-launch.mjs -- npx ng serve --port 4236` (alone), wait for the build.
2. `cd slot-6 && node tmp/w31walk/walk.mjs toast`, then `log`, `relic`, `reg` (each under ~3 min).
3. Write the Verdicts and ranked Critique in this file, following docs/handoffs/w30-ui-walk.md.
4. Stop the server: `node C:/Users/tomjh/AppData/Local/jarvis/app/scripts/hidden-launch.mjs --stop <pid>`.
