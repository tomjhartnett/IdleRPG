# UI audit: app shell
- Scope: header nav (all pages), badges and flashes, locked nav items, settings popover, Menu return and browser back, global tooltip, banners, Welcome-back modal, layout at 1920x1080, 1366x768, 1280x720, 400x800, dev page gating.
- Method: ran the dev build headless (presets early, late, fresh) with scratch drivers (nav x 4 viewports, settings, tooltip hover at edges, injected banners and welcome modal, `#/dev`); read header, app component and tooltip source. Production gating read only (no prod build).
- Base commit: b839bd1 (lane branch from wave/w4)
- Counts: P0 0, P1 1, P2 4, P3 7 (12 findings). Code-level items are in docs/audit/2026-10/code-ui.md (CODEUI-11 a11y, CODEUI-12 app shell templates); not repeated.

Shots: docs/audit/2026-10/shots/ui-shell/.

## Findings

### SHELL-1 Narrow width (400px): header collapses, Menu/Settings/gold unreachable
- Severity: P1 (the only way back to the menu and to settings is gone at phone width)
- Category: ui
- Evidence: `late-home-narrow.png`, `early-home-narrow.png`. Late preset at 400x800: header scrollWidth 488 vs 368 client, `.right-section` measures 0 px wide, nav buttons overlap the gold/research text and "Fast (dev)"; Settings and Menu not visible. Early: right section 130 px, gold clipped, "Fast" overlaps Journal. Cause: the later "one fixed-height row" rules at the end of header.component.css (height 64px, nowrap) override the earlier `@media (max-width:768px)` wrap rules. The harness could not click Relics at narrow (goto failed) and Prestige scrolled to negative x.
- Suggestion: below about 900px wrap the header to two rows (nav, then status) or move goal/summary into the settings popover; keep Menu and Settings always visible.
- Size: M
- Owner question: yes: is narrow/mobile a supported target? Options: (a) support it (two-row header), (b) show a "needs a wider window" notice under about 900px, (c) leave as is.

### SHELL-2 Global tooltip has no edge handling (bottom/right clipped)
- Severity: P2 (stat lines cut off exactly where long item tooltips appear)
- Category: ux
- Evidence: tooltip.component.html:1-6 places at mouse + 10 px, `position: fixed`, no flip or clamp. Late 1366x768, hover the bottom-right equipment slot: tooltip spans y 624 to 936 in a 768 viewport (`tip-br.png`), lower stats unreadable. Top-left slot is fine.
- Suggestion: after render, measure and flip above/left or clamp to the viewport; cap height with scroll.
- Size: S
- Owner question: no

### SHELL-3 Two tooltips can show at once; one can linger
- Severity: P3
- Category: ui
- Evidence: `tip-br.png` shows two item tooltips after quick successive hovers; `settings-changed.png` shows a tooltip over the header while the settings popover is open. Hover state is one flag: inventory.component.ts:85-94 `setHoverItem` sets, `removeHoverItem` clears only on mouseleave, so a re-render under a still cursor can leave it on. Other `app-tooltip` owners: player-info-panel.html:86, set-conversion.html:88. (Hover then moving to empty space did clear it in a direct test, so this needs fast moves.)
- Suggestion: clear on scroll, page change and popover open; one tooltip owner.
- Size: S
- Owner question: no

### SHELL-4 Inventory tooltips are mouse-only
- Severity: P3
- Category: a11y
- Evidence: inventory.component.html:5,10 use `mouseenter/mouseleave` only; app.component.ts:49-56 tracks focusin for position but nothing sets the hover item. known (overhaul audit, ui.md line 33); see also CODEUI-11.
- Suggestion: add focus/blur handlers.
- Size: S
- Owner question: no

### SHELL-5 Nav labels disappear below 1600px; icons only at common laptop sizes
- Severity: P2 (9 icon-only buttons at 1366 and 1280)
- Category: clarity
- Evidence: header.component.css `@media (max-width:1599px) .nav-label {display:none}`. 1920 shows labels (`late-home-1920x1080.png`); 1280 shows icons only (`late-home-1280x720.png`) with a native `title` only. Icons such as psychology (Skills), science (Research), extension (Relics) are not self-explanatory. known (overhaul audit, ui.md line 24), partly fixed (labels exist at 1600+).
- Suggestion: see options.
- Size: S
- Owner question: yes: (a) keep icons, add a styled hover label, (b) shorten labels to fit at 1366 (the status row has 700+ px free), (c) label only the active page.

### SHELL-6 Locked nav items are hidden, so the nav gives no preview
- Severity: P3
- Category: ux
- Evidence: header.component.html:18-84 use `*ngIf` on unlock flags; fresh preset shows Combat, Journal, Item Sets only. The only hint is the next-goal chip ("Reach level 10 to unlock Bestiary", `fresh-tutorial.png`). Unlock toasts exist.
- Suggestion: see options.
- Size: S
- Owner question: yes: (a) keep hidden, (b) show locked greyed buttons with level tooltip, (c) keep hidden and list upcoming unlocks in the goal chip.

### SHELL-7 Unlock flash is short and not applied to every page
- Severity: P3
- Category: ux
- Evidence: header.component.css `.flash` runs 3 x 1.5 s then leaves an accent border; header.component.ts:112-119 flashes smithing, relics, prestige only. Skills uses a count badge; Bestiary, Sets have no "new" marker; Research flashes only when affordable (ts:53-58). known (overhaul audit, ui.md line 13), partly addressed by researchAlert. On harness `unlockAll` from fresh only Skills flashed (Smithing/Relics/Prestige use `unlock$`; likely a harness artefact, not verified on a real level-up).
- Suggestion: a persistent "new" dot until first visit, for every unlocked page.
- Size: S
- Owner question: no

### SHELL-8 "Fast (dev)" toggle is shown to players
- Severity: P2 (debug control in the release UI)
- Category: clutter
- Evidence: header.component.html:95-98 renders the checkbox with no `environment.production` check (header.component.spec.ts:162-173 asserts it). Raw checkbox with "(dev)" label. known (overhaul audit, ui.md line 10).
- Suggestion: gate behind `!environment.production`, or move into Settings as a named speed option.
- Size: S
- Owner question: yes: is 5x speed a player feature (name it, put in Settings) or dev-only (hide in prod)?

### SHELL-9 Settings popover is minimal
- Severity: P3
- Category: ux
- Evidence: `settings-open.png`, header.component.html:99-114. Three controls: "Show item roll percents", "Sound", Volume slider. All work (percents toggled on, sound off, slider set 0.2; closes on Escape and outside click; popover x 1099-1291, y 61-153, fits at 1366). The slider has no visible label or value and stays enabled while Sound is off. No save export, version, key help or game speed.
- Suggestion: label the slider, disable when muted.
- Size: S
- Owner question: yes: what belongs in Settings (speed, save export/import, auto-loot defaults now on the Combat page, key help)?

### SHELL-10 Menu return gives no feedback; Back works
- Severity: P3
- Category: ux
- Evidence: Menu button goes to `#/menu` at once (header.component.html:115); browser Back returns to `#/game/0` with the header intact, no console errors. No "saved" confirmation or confirm step.
- Suggestion: brief "Saved" toast or note on the menu slot.
- Size: S
- Owner question: no

### SHELL-11 Banners and Welcome-back modal: narrow layout and keyboard
- Severity: P2 at narrow (banner text wraps one word per line and covers the header), P3 otherwise
- Category: ui
- Evidence: `banners-narrow.png`: banners are fixed top-centre over the header (app.component.css `.banner-stack`, z-index 11000) and cover nav and Menu; the conflict banner wraps to about 9 lines at 400 px. Desktop view `banners.png` is fine. Welcome-back modal (`welcome-narrow.png`, app.component.html:84-97): `role=dialog aria-modal` but Escape does not close it and focus is not moved to it. Totals only, no loot list.
- Suggestion: stack text above buttons at narrow; Escape closes; focus Continue.
- Size: S
- Owner question: no

### SHELL-12 Dev page gating: correct for routing, one soft spot
- Severity: P3
- Category: code
- Evidence: app-routing.module.ts:9 adds `dev` only when `!environment.production`; app.component.html:3 and app.component.ts:40 gate the component on `showDevTools`. Dev build: `#/dev` renders and `#/game/0` returns to the game (verified). Soft spots (read only): app.component.ts:229 matches any URL containing "/dev"; in production `showDevPage` true with `showDevTools` false would give a blank screen (menu hidden by `!showDevPage`), but the route does not exist in prod so the router should not reach it (unverified). The visible leak is the Fast (dev) toggle (SHELL-8).
- Suggestion: build prod once and confirm `#/dev` lands on the menu; add a wildcard redirect.
- Size: S
- Owner question: no

## Checked and fine
- 1920, 1366, 1280: no horizontal overflow, header fixed 64 px, nav fits (late, 9 buttons end at x=460 of 1366), page never scrolls, no console errors in any run.
- Journal claimable badge and Loot-waiting badge render without overlap; active page highlight is clear.
- "Welcome, Hero" and the dead Logout button (overhaul audit ui.md 24/43) no longer exist: fixed since. Header now shows level, gold, research credits and a next-goal chip.

## Not covered
- Production build (gating by code only); unlock flash on a real level-up; sound actually playing; Loot-waiting badge at narrow; individual review of every non-home page at 1920/1280 (measured only; pages belong to other lanes); touch; screen reader; Welcome-back modal at desktop width.
