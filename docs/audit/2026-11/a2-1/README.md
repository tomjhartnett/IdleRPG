# Audit round 2: onboarding and shell (a2-1) - PARTIAL
- Scope: main menu, save slots, class select, tutorials, unlock notifications, welcome-back, header/nav, settings, banners and toasts.
- Method: dev build of wave/w16 (4f7ec1f lineage) served headless; driver tools/audit/out/a2-1/a.mjs (git-ignored) ran the menu, import, delete, export and class-select checks on the `early` preset at 390x844, 1280x720, 1366x768, 1920x1080, 2560x1440. Raw shots in tools/audit/out/a2-1/a/ (not copied). Stopped early at the coordinator's request (hover lane needs the heavy lease).
- Counts: P0 0, P1 0, P2 0, P3 2 (2 findings, unreviewed against shots).

## Part 1: RANKED.md rows (measured values only)
| Row | Verdict | Evidence |
|---|---|---|
| #17 ONB-3 import over existing | fixed | Import shows "Replace this save with the imported file? Yes, replace / Keep it" |
| #102 ONB-4 export notice | partly | Notice "Save exported. Check your downloads folder..." appears in slot; help line "Export downloads a .json file; Import loads one into a slot." now exists; auto-clear not checked |
| #103 ONB-5 five slots long | fixed (likely) | Only filled slots plus one empty shown, with "N more empty slots appear as you fill these" |
| #10 CORE-1 slot metadata | partly | Early preset slot shows "Level 12 - 24 kills / Greenwood Vale / 28d ago"; no class name or gear (preset may lack metadata; verify on a real save) |
| ONB-1/ONB-2 class select | fixed | 1280x720 to 1920x1080: Choose button bottom y=926, container scrolls (scrollH 1087 > client); 2560x1440 button at y=1103 visible; 3 cards fit width at all sizes, no horizontal overflow (docW = winW) |
| #76 A11Y-4 document title | still open | document.title is "IdleRPG" on the menu (header landmark, nav aria-label and h1 now in source) |
| Others (#1, #14, #26, #32, #33, #34, #51, #66, #108-#112, #117, #128) | not checked | see Part 3 |

## Part 2: Findings
### ONB-N1 Delete and import confirmations can show at once on one slot
- Severity: P3 (confusing, no data loss)
- Category: ux
- Evidence: 1366x768 early preset: choose an import file on slot 1, then click Delete: both "Replace this save..." and "Delete this save for good?" rows render together. Shot tools/audit/out/a2-1/a/delete-confirm.png (not copied).
- Suggestion: opening one confirmation cancels the other.
- Size: S
- Owner question: no

### ONB-N2 Import asks to replace before the file is validated
- Severity: P3
- Category: ux
- Evidence: importing `{"x":1}` (not a save) into a filled slot shows the "Replace this save" prompt and no error notice.
- Suggestion: validate first, show the error, only then ask to replace.
- Size: S
- Owner question: no

### Probe artefact (not a finding)
At 390x844 the first measurement read zero rects (page still animating); a re-run after a 700 ms wait read the same zeros for menu and class cards, so 390x844 is unverified. Look at the shots menu-early-390.png and class-390.png first on resume (possible P1: menu or class cards not laid out at 390 wide).

## Part 3: Not covered
390x844 verdicts (see above), welcome-back, tutorials (JRN-1/JRN-4/ONB-10), feature-unlock toasts, header and nav at all sizes (SHELL-1, SHELL-5, A11Y-1, A11Y-9, JRN-10), settings popover, Menu return, banners, modals Esc/focus (ONB-8), damaged save (ONB-7), delete confirm after-state, load of a save, fresh-state flow, hover items (covered by w16 g-hover-focus). No shots copied to docs.
