# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 22 on master since w23). Main branch: `master`; the main checkout stays on it (owner, 21 Oct).
Gate: `npm run gate` since w59 (pregate `ng lint`, then Karma ChromeHeadless, `ng build`, `node tools/smoke/run.mjs` which builds its own dev bundle into dist/smoke), run only via run_gate (projectId 5f728de4-0d87-4abc-b49f-7c83d5d8ddc2) in a slot worktree whose node_modules match the commit (gate does not install).

## wave/w60 gated (c2acd016 EXIT 0 at 4725df2), ready-to-merge; master = 3b7456d (w59). 2026-12-12. START HERE

- **Main: master = 3b7456d** (w59, pushed). Gate 2de4528267e8b6a16f5c09b852e4af9b EXIT 0 at f66e3e88b3.
- **wave/w60 (slot-6, board slot), tip = this resume commit.** Gate c2acd016478d793cfa01100a6d40a2c4 EXIT 0 at 4725df2761 (first `npm run gate`); this commit is resume-only on top. Review rev_cb0d57c9afaa pass, score 87; its 2 minors were folded into the hosts before the gate as fu-262 (dec_f9b26cd4).
- **w60 merged (checks in each handoff):** fu-252 (e1d34ef + r2 dcaf687: tall-screen card 280→520 px at 1920, log 262→502; 1366 unchanged), fu-260 (2d4561e + r2 d4fdd27: audio dev-debug spec; one row of square skill slots, 1366 6 x 17.8 px, cooldown digits 9 px readable). fu-246 moved to w61 (no quiet window).
- **Walk:** w60 flow walk + UI/UX critique on parked branch **w60/fu-252-walk** (slot-5, from 4725df2; dev server queued on the lag hold); not merged.
- **Next:** walk, then ready-to-merge; on "merge approved for w60": fast_forward, record c2acd016 EXIT 0 as master's gate, wave-done.
- **w61 (cut from this tip):** fu-259 (w61/fu-259 6ee80b2, slot-4: lint, 82 SUCCESS x2, bites A+B bit, walk shots; critique: divider looks like a hit line, killing hit untagged → w61 walk), fu-256 (w61/fu-256 bb09866, slot-1: lint, 66 SUCCESS, build 1.18 MB after undoing a css trim and swapping the skull svg for a gradient placeholder; shots pending), fu-246 (quiet window).
- **Slots:** slot-1 w61/fu-256; slot-2 frozen (wave/w32); slot-3 dirty by design (w28/fu-108); slot-4 w61/fu-259; slot-5 w60/fu-252-walk; slot-6 wave/w60.
- **Lessons:** stylesheet specs look rules up by exact selector text: never merge selectors (`:is()`) in a budget trim. The station guard refuses a lane switching branches in the wave slot (slot-6). Under long lag holds the PM runs spec/build commands itself on "run it now" and lanes only take shots against a PM-started server.
- **Carry:** parked check/* branches, walk-doc branches w48..w56, w58/fu-244-walk, w59/fu-255-walk, w60/fu-252-walk, w32/fu-138-fix3, fu-160 parked on owner OK for major upgrades; empty branch w59/fu-254 (ac44958, in wave/w59). Merged lane branches kept (deletes are the owner's call).
- **Push:** the station pushes master after fast_forward; no wave branches pushed.
