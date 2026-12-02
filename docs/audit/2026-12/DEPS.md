# Dependency advisories after Angular 22 (dc-8, 2026-12)

Date: 2026-12-02

Baseline was audit R1 #16 (10 advisories, 4 high, on Angular 14). This record is facts only; no package changes were made.

Commands run:

1. `npm audit --omit=dev --json` (production dependencies)
2. `npm audit --json` (all dependencies, including dev)

Counts by severity:

| scope | info | low | moderate | high | critical | total |
|---|---|---|---|---|---|---|
| production (`--omit=dev`) | 0 | 0 | 0 | 0 | 0 | 0 |
| all dependencies | 0 | 1 | 8 | 14 | 1 | 24 |

Per-package table: not filled in. The brief's summary script printed the totals for the all-dependencies run but no per-package lines, so package names, advisory titles and fix availability for the 24 all-dependencies advisories are unknown from this run. Re-run `npm audit --json` and list each entry before classifying them.

| package | severity | prod or dev | advisory title | fix available | suggested line |
|---|---|---|---|---|---|
| (none in production) | - | - | - | - | - |
| (24 all-dependency advisories; per-package detail not captured) | - | dev (inferred: 0 in production) | - | - | upgrade in a later task |
