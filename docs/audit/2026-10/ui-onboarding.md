# UI audit: onboarding (menu, save slots, class select, tutorials, unlock toast, welcome back, banners)
- Scope: main menu, save slots (new, load, export, import, delete, damaged), class select, tutorial overlay, feature-unlock toast, welcome-back modal, save/conflict banners.
- Method: ran headless Chrome via tools/audit (dev build, presets null/fresh/early) at 1366x768, 400x800, 1920x1080. Real interactions: new slot, class pick, Delete then Keep/Yes, Export (download captured), Import good/bad/non-JSON file, overwrite import, corrupt saves, keyboard Enter on tutorial. The welcome-back summary, banners and unlock toast were triggered through services (`offlineProgress.claim()` with a past `lastSeen`, `saveErrorMessage`, `checkAndUnlock(10)`), not by real elapsed time. Source read for the rest.
- Base commit: b839bd1 (lane branch off wave/w4)
- Counts: P0 0, P1 0, P2 5, P3 6 (11 findings).
- Shots: docs/audit/2026-10/shots/ui-onboarding/

Fixed since the overhaul audit (docs/overhaul/audit/ui.md): the menu is now dark-themed (was off-theme), save slots are real `<button>` elements with focus-visible (main-menu.component.html:21, css:36), delete uses an in-UI confirm, Dev Tools is gated by `environment.production` (html:9, ts:22), and import/export/damaged-save UI exists. Header "Welcome, Hero" and the dead Logout button were not re-checked (out of scope).

## Findings

### ONB-1 Class select: the "Choose" button is below the fold and nothing says to scroll
- Severity: P2 (the main action of a new game is hidden at 1366x768)
- Category: ux
- Evidence: shots/ui-onboarding/class-select.png (cards cut at the Skills list; the page is 1087px tall in a 768px viewport). main-menu.component.html:105: the button sits after portrait, description, playstyle, growth, skills. css:15-19.
- Suggestion: shrink portrait and spacing so Choose is visible at 1366x768, make the whole card clickable, or pin the button.
- Size: S
- Owner question: no

### ONB-2 Class select at narrow width: card overflows its container
- Severity: P2
- Category: ui
- Evidence: shots/ui-onboarding/class-select-narrow.png (400x800): card spans x 76-376 inside a container x 36-364, so it is off-centre and clipped on the right. css:18 `minmax(300px, 1fr)` plus 40px container padding and 20px page padding exceeds 400px.
- Suggestion: reduce padding below ~600px or use `minmax(min(300px,100%), 1fr)`.
- Size: S
- Owner question: no

### ONB-3 Importing over an existing save overwrites with no confirmation
- Severity: P2 (data-loss path; Delete is confirmed but Import is not)
- Category: functionality
- Evidence: early preset, Slot 1 (has a save), Import, pick a valid exported file: notice "Save imported." and the slot is replaced, no prompt (main-menu.component.ts:85-95). Shot: shots/ui-onboarding/import-bad.png shows the menu after the imports.
- Suggestion: if the target slot has a save, show the same inline confirm used by Delete, or keep the previous save as the slot backup (game-save.service import path not read).
- Size: S
- Owner question: no

### ONB-4 Import/Export notices sit below the action row and are easy to miss; no help text
- Severity: P3
- Category: ux
- Evidence: html:68-69 (`.slot-notice` after the action row). Export downloads `idleRpg_save_0_<timestamp>.json` with only "Save exported." and no hint on where the file went or how to bring it back.
- Suggestion: add a one-line helper under "Save Slots" ("Export downloads a .json file; Import loads one into any slot") and auto-clear the notice after a few seconds.
- Size: S
- Owner question: no

### ONB-5 Empty slot layout reads as two unrelated things, and five slots are long
- Severity: P3
- Category: ui
- Evidence: shots/ui-onboarding/m-early.png (Slot 2), menu-narrow-3slots.png. "Slot N" and "+ New Game" use the same blue bold style (html:25,36) with a small Import button underneath. Four identical empty cards make the narrow page about 1100px tall.
- Suggestion: style "+ New Game" as a button-looking row and move Import to the right.
- Size: S
- Owner question: yes: keep 5 slots always visible, or collapse empties after the first.

### ONB-6 Dev Tools button unstyled and wedged between tagline and "Save Slots" (dev builds)
- Severity: P3 (dev builds only; hidden in production)
- Category: ui
- Evidence: shots/ui-onboarding/m-early.png (default browser button, left aligned). main-menu.component.html:9-11.
- Suggestion: style it as a small corner link. Production gating of the `/dev` route itself was not checked.
- Size: S
- Owner question: no

### ONB-7 Damaged save is only detected after clicking the slot
- Severity: P2 (a corrupt slot looks healthy in the list; the first click silently falls back to the backup)
- Category: ux
- Evidence: early preset, set `idleRpg_save_0` to `{broken`, reload: Slot 1 still shows "Level 12 - 24 kills, 1h ago" with Delete. Click: the game loads from the backup, console logs `Save in slot 0 is damaged, trying backup`, and nothing on screen says an older backup was used. With both broken, the card turns red "This save is damaged / No usable backup was found" (shots/ui-onboarding/damaged-no-backup.png), which is good, and Import repairs it.
- Suggestion: tell the player when a backup was loaded ("Loaded your previous save from <time ago>"), and/or verify slots when the menu loads.
- Size: M
- Owner question: no

### ONB-8 Welcome-back modal: Esc/Enter do not close it; an item tooltip can render on top of it
- Severity: P2 (the tooltip hides the stat values)
- Category: ux
- Evidence: shots/ui-onboarding/welcome-back.png: a hovered inventory item's tooltip (z-index 99999, tooltip.component.css:2) overlays the modal (z-index 12000, app.component.css:46) and hides the Fights/Experience/Gold values. Escape and Enter left the modal open; only Continue closes it. Triggered through the service with the pointer resting over an item; a real tab return would do the same.
- Suggestion: hide tooltips while a modal is open (or raise the modal), add Esc/Enter to close, and focus Continue on open.
- Size: S
- Owner question: no

### ONB-9 Welcome-back content gaps
- Severity: P3
- Category: clarity
- Evidence: shots/ui-onboarding/welcome-back.png and welcome-back-narrow.png (fits 400px). The boss-gate line reads well. Items found while away are not listed (app.component.html:83-90) and "Rested XP stored +243" is not explained.
- Suggestion: add a short rested-XP hint and either a loot line or an explicit "no items offline".
- Size: S
- Owner question: yes: should offline time award items, or stay xp/gold/credits only.

### ONB-10 Tutorial overlay: buttons wrap, tooltip covers panels, arrow looks misplaced
- Severity: P3
- Category: ux
- Evidence: shots/ui-onboarding/tut-1.png: the tooltip sits over the Item Filter and Risk Policy panels; "Skip Tutorial" and "Next →" wrap onto two lines and the hint row wraps ("Skip / all"). Nav clicks are blocked while it shows (confirmed). Enter advances. shots/ui-onboarding/after-class-pick.png (real new-game flow): the "You Got an Item!" step points a ▶ at an empty spot beside the prize and the tooltip covers the enemy card. tutorial-overlay.component.html:12-21 places the arrow at `highlightRect.right + 10` whatever the step position.
- Suggestion: set a min-width so buttons do not wrap, keep the tooltip off the spotlight target, position the arrow by step position.
- Size: S
- Owner question: no

### ONB-11 Banner and unlock-toast placement and wording
- Severity: P3
- Category: ui
- Evidence: shots/ui-onboarding/banners.png: the save-problem and conflict banners stack at top-centre and cover the gold/research readout. shots/ui-onboarding/unlock-toast.png: bottom-right toast auto-hides after 5s (feature-unlock.service.ts:90-96, gone at 6s), uses two emoji in its title (html:5) while the rest of the UI uses art, and does not say where the new button is. The header "Reach level 25 to unlock Relics" cue is good.
- Suggestion: place banners below the header; add "(new icon in the header)" to the toast; replace emoji with an icon.
- Size: S
- Owner question: yes: keep a 5s auto-hide toast, or require dismissal for first unlocks.

## Not covered
- The owner-reported class-select freeze (fu-4) did not reproduce here: picking Warrior on an empty slot entered the game in about 250 ms (headless, dev build, slot 1, fresh storage). Not investigated.
- Real elapsed offline time (set through services), the 7-day cap text, welcome-back at 1920.
- Later tutorials (items step 2, smithing, relics, sets, prestige): only combat-basics and the first items step were seen.
- Screen-reader behaviour, touch, tab order past the menu, the keyboard focus ring on the Import label.
- Google Fonts and Material Icons load from the internet (index.html:8-9); one headless run timed out on page load waiting for them. Behaviour with fonts blocked (the toast icon ligature "menu_book" would show as plain text) was not tested; bundling is an owner decision.
