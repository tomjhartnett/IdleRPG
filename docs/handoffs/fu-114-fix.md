# fu-114-fix (rev_d3657d883338-2)

Built: 3 component-level specs in tutorial-overlay.component.spec.ts ("tooltip placement ignores step.position"):
step.position 'top' and 'bottom' with room on the right -> side 'right', tip.left >= target right;
no room on right -> side 'left', tip.left < target left. Drive the real component (class + stub service).

Test state: with the real code, `ng test --include=src/app/components/tutorial-overlay` = 24 of 24 SUCCESS.

Proof they bite: NOT completed. A lag hold ("pool full") blocked the second test run after I had temporarily
changed line 245 to `computePlacement(this.highlightRect, [this.currentStep?.position ?? 'bottom'], tip, vp)`.
That temporary edit was restored with `git restore -- <path>` (diff was only that line); component file is clean.

Not run (for the PM):
1. Edit line 245 of tutorial-overlay.component.ts to the revert above (do not commit).
2. `npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/components/tutorial-overlay`
   expect the 'top'/'bottom' specs to fail (the 'falls to the left' spec may fail or pass).
3. `git restore -- src/app/components/tutorial-overlay/tutorial-overlay.component.ts`.
4. `npx ng lint` was also not run.

Files touched outside my paths: none besides this handoff. No component bug found.
