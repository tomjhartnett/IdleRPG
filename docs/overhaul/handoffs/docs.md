# Handoff: docs (lane/docs, base d4d18ee)

## Built
- `docs/GAME_OVERVIEW.md` rewritten for the overhauled game; `docs/DEV_REVIEW.md` status header and resolution table;
  `docs/PLAYTEST_SUGGESTIONS.md` historical note; `README.md`; root clutter moved to `docs/archive/` with a README.

## Could not confirm from code (check or tune)
- Set token price of 15 per piece, 7 sets x 6 pieces and tutorial list were carried from the old overview.
- Warrior/Rogue/Mage passive descriptions are summarised from abilities.ts TUNING names, not exact values.
- Relic count 20 comes from the art map (r1..r20); relic ascension at level 50 and 2/4/6 set thresholds are from the old doc.
- Reforge = +25% weapon multiplier per rank (player-management uses 1.25^rank); full reforge rules not re-read.
- `npm run smoke` does not exist in package.json yet (another lane).
- DEV_REVIEW rows 3.1 to 3.4, 4.2, 4.4 and 5 (silent catches) rest on handoffs only; marked Open or Partly where unsure.
- Wave-3 work (set-bonus effects, balance pass) may change GAME_OVERVIEW numbers.

## Files touched outside my paths
- None.
