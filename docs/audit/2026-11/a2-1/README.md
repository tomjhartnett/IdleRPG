# Audit round 2: onboarding and shell (a2-1)
- Scope: main menu, save slots, class select, tutorials, unlock notifications, welcome-back, header/nav, settings, banners and toasts.
- Method: dev build of wave/w17 (no src change since w16 build), served headless; drivers tools/audit/out/a2-1/{a,b,c}.mjs (git-ignored). Presets early (menu, import/delete/export, class select, header, settings), unlocked (header), fresh (tutorials, level-up banner), at 390x844, 1280x720, 1366x768, 1920x1080, 2560x1440 (not every check at every size; see Part 3). Shots cited are in shots/.
- Base commit: wave/w17 merged into w17/a2-1.
- Counts: P0 0, P1 0, P2 1, P3 3 (4 findings). One owner question.

## Part 1: RANKED.md rows in this area
| Row | Verdict | Evidence |
|---|---|---|
| #1 JRN-1/ONB-10 tutorial clamp | fixed (partly checked) | fresh preset: both steps' boxes and all buttons inside the viewport at 1280x720 and 2560x1440; set-items step 3 not reached |
| #10 CORE-1 slot metadata | partly | early preset slot shows level, kills, zone, age; no class name or gear (preset may lack metadata, verify on a real save) |
| #14 SHELL-1 narrow width | changed, see AUD-S1 | below 900 px the whole app (menu too) is replaced by a "needs a wider window" message (shots/gate-390.png) |
| #17 ONB-3 import over existing | fixed | "Replace this save with the imported file? Yes, replace / Keep it" |
| #26 SHELL-5 nav labels | fixed | all 9 nav buttons labelled at 1280, 1366, 1920, 2560 |
| #32 A11Y-1 focus ring | fixed | Journal nav focus: outline 2px solid |
| #33 ONB-7 damaged save | not checked | |
| #34 ONB-8 modal Esc | partly | settings popover closes on Esc, welcome-back has role=dialog and an Esc handler in source; modal not shown in test |
| #51 JRN-4 first tutorials | partly | "Welcome to Combat!" fires on a fresh save (2 steps: welcome, health and mana); "You Got an Item" not seen |
| #66 SHELL-11/ONB-11 banners and toast | open in part | see AUD-S2; unlock toast not triggered |
| #76 A11Y-4 landmarks and title | fixed | one header, nav, main, h1 per page; title "Combat - IdleRPG", "Journal - IdleRPG", etc. |
| #102 ONB-4 notices | partly | export notice and help line present; auto-clear not checked |
| #103 ONB-5 five slots | fixed | one empty slot shown plus "N more empty slots appear as you fill these" |
| #108 SHELL-6 locked preview | fixed | fresh preset: locked items shown with "Lv 50/10/150/..." |
| #110 SHELL-9 settings | fixed | popover has labelled Volume, Export save, help text, Esc note |
| #111 SHELL-10 menu return | fixed | Menu returns to the slot list (300 ms, no stall) |
| #105 ONB-9 welcome-back | source only | text now says "No items drop while you are away" and explains rested XP; modal not triggered (early preset showed none) |
| ONB-1/ONB-2 class select | fixed | button reachable by scroll at 1280-2560, no horizontal overflow |
| #109, #112, #117, #128, #104 | not checked | |

## Part 2: Findings
### AUD-S1 Below 900 px the game and menu are replaced by a message
- Severity: P2 (phones and small windows cannot use the game at all; the message is a deliberate gate)
- Category: ux
- Evidence: shots/gate-390.png; at 390x844 `app-root` has zero height (styles.css:437 `max-width: 899px` hides it), body shows only "This game needs a wider window ... at least 900 px". Even the menu, export and import are unreachable.
- Suggestion: keep the gate but let the menu (save export) show, or add a landscape hint. The rest is the narrow-layout decision (Q-1).
- Size: S (menu) or L (full narrow layout)
- Owner question: yes: keep desktop-only with the message / show the menu below 900 px / build the narrow layout

### AUD-S2 "LEVEL N!" banner covers the item filter priority row
- Severity: P3 (transient, hides controls for a few seconds)
- Category: ui
- Evidence: shots/levelup-banner-1280.png (also 1366x768): banner sits over "Prioritise: DPS Tank Balanced" in Item Filter Settings.
- Suggestion: position the banner over an empty area or the header.
- Size: S
- Owner question: no

### AUD-S3 Two confirmations on one slot at once
- Severity: P3
- Category: ux
- Evidence: shots/delete-import-confirm-1366.png: choose an import file, then click Delete on the same slot; "Replace this save..." and "Delete this save for good?" both show.
- Suggestion: opening one cancels the other.
- Size: S
- Owner question: no

### AUD-S4 Import asks to replace before validating the file
- Severity: P3
- Category: ux
- Evidence: importing `{"x":1}` into a filled slot shows the replace prompt and no error.
- Suggestion: validate first, report the error, then ask.
- Size: S
- Owner question: no

## Part 3: Not covered
Welcome-back modal (not shown on early preset; needs a save with an old timestamp or service call), feature-unlock toast and its location hint (unlockAll gave no toast), set-items tutorial step 3, "You Got an Item" tutorial, damaged-save flow and restore backup, load and new-game happy paths after class select, banner stack (save error, conflict), 200% zoom sticky header, dev page gating, header at 1920 and 2560 beyond measurements (no overflow, menu and settings in view), tutorial at 1366/1920, 390x844 beyond the gate. Hover items belong to w16/w17 hover lanes. Raw shots are in tools/audit/out/a2-1/ (git-ignored).
