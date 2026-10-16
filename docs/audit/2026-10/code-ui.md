# Code health audit: components and project config

Scope: src/app/components/** (30), app.component.*, app.module.ts, styles.css, pipes, angular.json, tsconfig*, package.json, karma.conf.js.
Method: grep/read review, `npm outdated`, `npm audit` (read-only), one `npx ng build` (production). Base 834a61f (wave/w4). Status: complete (read-only; spec quality and a karma run not done).
Counts: P0 0, P1 1, P2 6, P3 5.

### CODEUI-1 Production dependencies carry high-severity advisories (Angular 14 end-of-life)
- Severity: P1; Category: code/deps
- Evidence: `npm audit --omit=dev`: 6 moderate, 4 high (@angular/core <=19.2.25 XSS: i18n, SVG script attributes, namespace sanitization; also common, compiler, router). Full `npm audit`: 106 total, 5 critical (@babel/traverse, piscina, proxy-addr, tar, websocket-driver; all transitive dev tooling), 46 high. package.json:12-20 Angular ^14.2.0; installed 14.3.0; latest 22.2.3. Angular 14 is out of support.
- Suggestion: staged upgrade 14 -> 15 -> 16 ... one major at a time (ng update), with matching TypeScript and rxjs 7.8. Practical exposure is low (no i18n, no user HTML in templates) but no 14.x patch exists.
- Size: L; Owner question: yes (major upgrade path; target: latest supported major vs stop at an intermediate one).

### CODEUI-2 Material/CDK version mismatch (13.0.0 vs core 14.3)
- Severity: P2; Category: deps
- Evidence: package.json:13,18 `@angular/cdk ^13.0.0`, `@angular/material ^13.0.0`; npm outdated: both 13.0.0 installed (13.3.9 wanted). Used only in app.module.ts, two specs (feature-unlock-notification.spec, header.spec) and src/custom-theme.scss (angular.json:26).
- Suggestion: bump to ~14.2.x now (low risk), or drop Material if usage is only the theme and a few modules.
- Size: S; Owner question: yes (keep Material or remove).

### CODEUI-3 Every component uses default change detection; no OnPush
- Severity: P2; Category: perf
- Evidence: `grep OnPush src/app` returns nothing; 33 @Component files. combat-display.component.ts:110 and floating-text.component.ts:51 use ngDoCheck, so the combat tick re-checks the whole tree.
- Suggestion: start with leaf components (inventory-slot, tooltip, skill-bar, encounter-panel, loot-feed); inputs immutable or markForCheck (inventory.component.ts:74 already calls markForCheck).
- Size: M; Owner question: no.

### CODEUI-4 Function calls in *ngFor and bindings re-run every check
- Severity: P2; Category: perf
- Evidence: ngFor over fresh arrays from methods: set-conversion.component.html:53 `getSets()`, :125 `getSetBonusInfo(set.id)`; loadout-manager.component.html:22 `getActiveSetBonuses()`, :69 `getVaultedItemsForSlot(slot)`; main-menu.component.html:97 `classSkills(...)`; player-info-panel.component.html:63 `getStatComparisons()`; smithing.component.html:34 `getBoostedStats(selectedItem)`. About 97 interpolations call functions. A new array each check also rebuilds the DOM without trackBy.
- Suggestion: compute on state change into fields, or use pure pipes.
- Size: M; Owner question: no.

### CODEUI-5 No trackBy on any of 48 *ngFor loops
- Severity: P2; Category: perf
- Evidence: `grep "\*ngFor" src/app --include=*.html | grep -vc trackBy` = 48 (all). Worst: combat-display.component.html:34 (log lines), inventory.component.html:4,9, relic-page.component.html:29, dev-page.component.html:126,140.
- Suggestion: add trackBy by id/index, at least where the list is rebuilt each tick.
- Size: S-M; Owner question: no.

### CODEUI-6 Component CSS exceeds the 2 kB budget (19 warnings); initial bundle 985 kB vs 500 kB warning
- Severity: P2; Category: perf/config
- Evidence: ng build: main 873.36 kB raw (197.58 kB transfer), styles 77.76 kB; "bundle initial exceeded maximum budget ... 985.23 kB" (angular.json:33-44 warn 500kb, error 1mb; 15 kB headroom to error). Worst CSS: main-menu 5.64 kB, combat-display 5.44 kB, prestige-page 5.37 kB, header 5.00 kB (error limit 6 kB), dev-page 4.50 kB, journal 4.44 kB, tutorial-overlay 4.23 kB. 6 "unused TS file" warnings (loadout.model.ts, smithing.model.ts, tag-modifier.model.ts, seeded-random.ts, stat-curves.ts, ...): tsconfig.app.json:12-15 includes src/**/*.ts; likely dead files.
- Suggestion: raise component budget to 6kb/10kb or move shared CSS to styles.css; lazy-load routes (dev-page, prestige, journal) to cut main; delete dead files or confirm use.
- Size: M; Owner question: yes (budget values vs lazy loading).

### CODEUI-7 Hard-coded colours, inline styles, ad hoc z-index
- Severity: P2; Category: code/css
- Evidence: 178 hex literals in component CSS (rebirth-preview 43, dev-page 39, encounter-panel 26, tooltip 9) vs 668 var(--) uses; loadout-manager.component.html:22 inline `border: 2px solid #9333ea`; 17 inline style="" in templates (app, loadout-manager, research-bank, set-conversion, tooltip). z-index: local 5-20, 900-1100 (header 1000, rebirth-preview 900/1000/1001, set-conversion 1000), 10001-12000 (toasts, banner-stack app.component.css:40, modal-backdrop :46), 99999 tooltip, 100000-100003 tutorial (tutorial-overlay.component.css:7-105, `!important` at :45). 28 `!important`, 2 ng-deep. styles.css has no z-index tokens. Known (overhaul audit): 184 hex, now 178.
- Suggestion: add --z-* tokens in styles.css; tokenise remaining colour families; move inline styles to classes.
- Size: M; Owner question: no.

### CODEUI-8 Heavy components and direct DOM access
- Severity: P3; Category: code
- Evidence: set-conversion.component.ts 246 lines (+136 html, 228 css); dev-page.component.ts 265 (document/window download :240-245); tutorial-overlay.component.ts 213, document.querySelector (:160) and classList mutation on foreign elements (:176); app.component.ts 299, autosave setInterval :161 cleared in ngOnDestroy. Teardown otherwise good: all subscribe sites reviewed use unsubscribe/takeUntil and timers are cleared (next-goal.component.ts:63-65, loot-feed:52, achievement-toast:36).
- Suggestion: move set/bonus derivation to a service; use Renderer2/DOCUMENT token in tutorial-overlay.
- Size: M; Owner question: no.

### CODEUI-9 Strict TS but no linter, no coverage gate
- Severity: P3; Category: test/config
- Evidence: tsconfig.json:5-10 strict, noImplicitReturns, noPropertyAccessFromIndexSignature, strictTemplates on; no noUnusedLocals/Parameters. No .eslintrc, no lint script in package.json:5-12. karma.conf.js: ChromeHeadless, coverage reporter without thresholds. Minor outdated: karma 6.4.2 -> 6.4.4, tslib 2.6.2 -> 2.8.1 (safe); @playwright/test pinned 1.48.2 (advisories, dev only).
- Suggestion: add angular-eslint matching the Angular major after the upgrade; enable noUnusedLocals.
- Size: S; Owner question: yes (new dependency).

### CODEUI-10 Dead production code: five files only imported by specs, plus an unused component
- Severity: P3; Category: code/dead
- Evidence: models/loadout.model.ts, models/smithing.model.ts, models/tag-modifier.model.ts, utils/seeded-random.ts, utils/stat-curves.ts have no non-spec importers (grep `from '.../<name>'` excluding *.spec.ts; they only import each other). These are the build's "unused TS file" warnings (CODEUI-6). SkillTooltipComponent (app-skill-tooltip) is declared at app.module.ts:63 but its selector is used in no template. app.module.ts:64-65 declares SkillsComponent twice (harmless duplicate). `exports: [InventorySlotComponent]` (app.module.ts:~108) is pointless in a root module.
- Suggestion: confirm with owner whether the model files are planned features; otherwise delete with their specs. Remove SkillTooltipComponent and the duplicate declaration.
- Size: S; Owner question: yes (planned vs dead).

### CODEUI-11 Accessibility gaps: click handlers on non-interactive elements, few ARIA hooks
- Severity: P3; Category: a11y
- Evidence: 2 (click) handlers on div/span/li/td; 6 <button> without aria-label (icon-only buttons need one); only 15 tabindex/role attributes across 30 templates; all <img> have bound alt (ok); 29 @media rules total, so responsive coverage is thin. Hover-only tooltips from the overhaul audit not re-verified.
- Suggestion: make clickable divs buttons (or add role, tabindex, keydown); label icon buttons.
- Size: S; Owner question: no.

### CODEUI-12 Large templates and inline style in app shell
- Severity: P3; Category: code
- Evidence: biggest templates dev-page 191 lines, set-conversion 136, rebirth-preview 134, header 118, prestige-page 117 (1900 lines over all templates). These hold the function-call bindings of CODEUI-4. app.component.html:21 inline `position: fixed; z-index: 10000; pointer-events: none` belongs in app.component.css with a z-index token (CODEUI-7). Pipes folder is small and fine: compact-number, rarity pipes are pure (default pure) wrappers over functions in rarity.ts, with a spec for compact-number only (rarity pipes untested).
- Suggestion: split dev-page (dev-only, lazy-load per CODEUI-6) and set-conversion into child components; add a small spec for rarity pipes.
- Size: M; Owner question: no.

## Older audit (docs/overhaul/audit/ui.md) code items
- 184 hex in component CSS: known (overhaul audit), now 178. tabs stub component: fixed since (no components/tabs directory). Other items (hover-only tooltips, div click save slots, dead Logout) not re-checked.

## Not covered
- Spec quality beyond counts (81 spec files; 3 with a single it(): inventory, prestige-page, set-power; no focused/skipped tests found) and a karma run (not allowed: unit-test gate).
- Dead CSS selectors per component (needs tooling such as PurgeCSS; not available read-only).
- Per-component dead @Input/@Output check: grep approach was too noisy (inputs used via TS or parent templates); not done.
- Hover-only tooltips, div save slots, dead Logout, responsive behaviour from the overhaul audit: need a browser run.
