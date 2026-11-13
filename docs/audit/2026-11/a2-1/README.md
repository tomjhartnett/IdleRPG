# Audit round 2: onboarding and shell (a2-1)
- Scope: main menu, save slots, class select, tutorials, unlock notifications, welcome-back, header/nav, settings, banners and toasts.
- Method: NOT RUN. The dev build was blocked by a station lag hold ("pool full", CPU 99%). Only reading of docs/audit/2026-10/RANKED.md was done.
- Base commit: wave/w16 (f7af90d lineage)
- Counts: P0 0, P1 0, P2 0, P3 0 (0 findings).

## Part 1: RANKED.md rows in this area
Not verified (no build). Rows to check: #1 JRN-1/ONB-10, #10 CORE-1, #14 SHELL-1, #17 ONB-3, #21 CMB-1/SHELL-3 (covered by w16 g-hover-focus), #25 SHELL-2 (hover), #26 SHELL-5, #32 A11Y-1, #33 ONB-7, #34 ONB-8, #51 JRN-4, #66 SHELL-11/ONB-11, #76 A11Y-4, #102-#112 (ONB-4/5/6/9, SHELL-6/7/9/10/12), #117 A11Y-9, #128 JRN-10; ONB-1/ONB-2 regression check.

## Part 2: Findings
None (audit not run).

## Not covered
Everything: no build, no shots, no presets, no viewports (390x844, 1280x720, 1366x768, 1920x1080, 2560x1440). Resume with:
`npx ng build --configuration development --output-path tools/audit/out/dist` in slot-4 (node_modules already installed), then drivers. Note: lib.mjs VIEWPORTS has no 390x844 or 2560x1440 key; pass `[390,844]` / `[2560,1440]` arrays.
