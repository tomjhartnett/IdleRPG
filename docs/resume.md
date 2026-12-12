# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun; since dc-9 its `pretest` runs `ng lint` first), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install); use slot-6, never slot-1.

## Stopped for redeploy 7ebb9a8 (graceful), 2026-12-11. master = 68908fa (w57); wave/w58 running (10 tasks merged, 3 checks pending); w59 code on lane branches. START HERE

- **Main: master = 68908fa** (w57, pushed). Gate 125ae0733bb8c9e4522eadedb3c056b6 EXIT 0 at 0875605.
- **wave/w58 (slot-5, board slot), tip = this resume commit.** Cut from wave/w57 68908fa. Merged + checked (results in each handoff): fu-242, fu-239, fu-248, fu-233 (MED 3 only), fu-236, fu-237, fu-238, fu-234 (spec only; bite waived, Jarvis), fu-249, fu-235. Not reviewed, not gated.
- **w58 still open (code done, not merged):**
  - fu-243: w58/fu-243 a2dcb6a (slot-4). Player-stats specs 15/15 twice after the gold-mock fix. Still to run: the bites in its handoff, then `npx ng lint`.
  - fu-244: w58/fu-244 2d3299f. Full check to run, per its handoff: lint, the 3-spec run, 2 bites.
  - fu-253: w58/fu-253 dd02a7b. ng build no longer flags prestige. Still to run: before/after Prestige shots at 1920+1366 (tmp/pshot.mjs in slot-6 is gitignored scratch), lint, spec.
  - Not started: fu-240 and fu-241 (headless walks, browser: heavy); fu-245 (after fu-243 + fu-244).
  - **Before ready-to-merge:** flow walk + expert UI/UX critique of the UI tasks (fu-233, fu-235, fu-243, fu-244, fu-253) on a parked walk branch named after the host (e.g. w58/fu-244-walk); request_review w58; gate in a clean slot.
- **w59 (not cut; cut from wave/w58 after its gate). Lane branches based on wave/w58:**
  - fu-255: w59/fu-255 9911acf (slot-6). Rounds 1-2 done: trim, plus the filter rules moved to combat-display.filter.css (minified about 7.7 kB + 0.9 kB). Round 3 after fu-244 merges: merge wave/w58 in, set combat-display.component.ts `styleUrls` to both files, then ng build, lint, the 3-spec run, and before/after combat shots.
  - fu-247: w59/fu-247 e0bce63. Code only; checks to run.
  - fu-250: w59/fu-250 99fe400 (slot-1). Code only; checks to run.
  - Later: fu-254 (gate script, after fu-253 + fu-255); fu-251 (shared tick, after fu-243); fu-246 (perf, last).
  - **When fu-254 lands, Jarvis sets the gate command to `npm run gate`. Say so in that wave's wave-done.**
- **w60:** fu-252 (combat card grows on tall screens, owner inb_7be64feb; after fu-255 + fu-244).
- **Decisions this session:** dec_bca21f14 (fu-247..fu-250); dec_060d5f65 (fu-243 local interval); dec_eda897cd (fu-251); owner inb_0d92e595 (fu-234: level wording kept); inb_7be64feb (fu-252); inb_4e2a2ca6 (ng build in the gate -> fu-254); dec_a32dbe34 (fu-253, no budget raise); dec_2d2eb3da (fu-244 owns its 2 specs); fu-255 split (no budget raise).
- **Lessons:** brief check lanes with literal absolute slot paths, and use Sonnet for multi-branch checks (Haiku wrote handoffs by relative path; the guard refused). Run one heavy lane at a time under lag holds. Slot-1 has no node_modules: code-only there.
- **Slots:** slot-1 w59/fu-250 (no node_modules; untracked .claude/ PM scratch); slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w58/fu-243; slot-5 wave/w58; slot-6 w59/fu-255. All clean. Paused lanes: none. No lane, dev server or background job running.
- **Carry:** unchanged from the archived blocks (parked check/*, walk-doc branches w48..w56, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades). New open branches are listed above. Merged w58 lane branches are kept (deletes are the owner's call).
- **Leftovers (stop-point check):** git worktree list matches .claude/worktrees (slot-1..slot-6); no orphan folders, broken entries or locks. Stray file .claude/worktrees/handoff-hv-1.md untouched.
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
- **Rules:** as in the archived blocks.
