# dc-9: gate runs lint first

Changed: package.json gets `"pretest": "ng lint"`, so `npm test -- --watch=false` lints before Karma and stops on a lint error.

- Lint on the tree as is: passes, about 19 s added.
- Bite: with `pretest` set to `ng lint && exit 1`, `npm test -- --watch=false` ran the lint step, then exited 1 before Karma started. Real `pretest` restored (diff shows only the one added line).
- Full run (hidden-launch, `npm test -- --watch=false`): TOTAL 1602 SUCCESS (1653 specs, 51 skipped). The lint line was not seen in the tail of the log (only the last 15 lines were read); the bite run shows the pretest hook fires.
- fu-167 checks (branch w43/fu-167, unchanged): tutorial-overlay specs 84 of 84 SUCCESS; eslint on tutorial-overlay.component.spec.ts exit 0.
