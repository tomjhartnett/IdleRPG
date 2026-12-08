# fu-114-fix (w27): placement specs now bite

Built: in tutorial-overlay.component.spec.ts the placement specs put the target where the step's own side has room
(position bottom: top 20px; top: innerHeight-60), so the old step.position code picks that side.

Proof: with the component line reverted temporarily to
`computePlacement(this.highlightRect, (this.currentStep?.position || 'bottom') as Side, tip, vp)`:
24 run, 3 FAILED (the 'right ... says top', 'right ... says bottom' and 'falls to the left' specs).
Component restored (git restore); rerun: 24 of 24 SUCCESS. eslint on the folder: clean.

Not done: no gate, no push.
