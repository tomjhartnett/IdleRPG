# Resume (PM handoff)

Read this first. Project: IdleRPG (Angular 14). Main branch: `master`; the main checkout stays on it (owner, 21 Oct; claude/overhaul was merged in as 7b26636 and is retired).
Gate: `npm test -- --watch=false` (Karma, ChromeHeadless, singleRun), run only in a slot worktree. It writes no log
itself: the PM copies its output to `.jarvis/gate.log` ending `EXIT <code>` and appends a line to
`.jarvis/gate-history.log` (both git-ignored).

## w15 (g-reforge-cap) stopped for redeploy 7a98d6e (2026-10-21). START HERE

- **Main: master = 0b902c9 code** (board/resume commits after it). Last gate EXIT 0 at b5a92b3 (w14). Nothing of w15 on master.
- **wave/w15** = 28ddfa0 (rc-1 merged: maxReforgeRank(level) = floor(level/10) + Item.reforgeCap, item.model.ts). Not gated, not pushed. Checked out in slot-12. Merge master into it before the gate (board commits on master).
- **Owner answers (binding):** inb_70e19d09 "Block reforge and rebirth at the cap until you equip a higher-level weapon (new drops start at 0 stars, as today)". inb_c07f9729 "Grandfather: keep existing stars, only block new ones" (so rc-5 dropped; over-cap weapons, rank > cap, are blocked too).
- **Next, in order (each needs free RAM above ~10%, per Jarvis; it was 5.8% at stop):** rc-2 (approved; board says running but NOT launched) in slot-2 (detached at wave/w15, clean): branch w15/rc-2 from wave/w15, owns per board. rc-7 (approved; board says running but NOT launched) before shots in slot-3. Then rc-3 + rc-4 (one lane) and rc-6 after rc-2 merges; rc-8 after rc-3, rc-4, rc-7. Set rc-2/rc-7 to running only when launched.
- **Paused lanes:** none. No background jobs. rc-1 lane done (slot-2 branch w15/rc-1 merged; handoff .claude/worktrees/handoff-rc-1.md).
- **Slots:** slot-2 detached wave/w15, slot-3 detached b5a92b3, slot-11 w14/fu-74, slot-12 wave/w15; all clean. Old slots 4-10 hold old branches (not mine).
- **Leftovers:** .claude/worktrees/fu-48d-shots (orphan, station disk sweep; do not touch). No locks, no broken entries. An `ng serve --port 4210` (pid 4376) runs from the main checkout; not started by this PM.

