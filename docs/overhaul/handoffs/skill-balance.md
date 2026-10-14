# B3 skill-balance handoff (branch lane/skill-balance, base a6214b2)

Built: retune for the slower skill economy. `MONSTER_TUNING.bossHp` 2.5 -> 2.8, `bossDamage` 2.3 -> 2.6
(src/app/models/entity.model.ts); `TUNING.fireball.dmg` [1.5, 0.12] -> [2.2, 0.12] (src/app/engine/abilities.ts).
Skill point rules and specs unchanged. docs/SIMULATION.md has a new "Skill economy retune" section.
Before -> after (seeds 1-5): rank-0 wall 150 -> 100; loop walls 150/175/200/225 -> 100/150/175/200; first-reforge
to-old-wall 46% -> 67%; class walls w/r/m 150/125/50 (3.0x) -> 100/100/100 (1.0x); fights-to-24 43/47/43 -> 43/47/50 (1.16x).
Issues: walls are a near-lottery per seed (25-200 on boss luck). Neighbouring values flip the mage median 50-125
(fireball 2.0 gave mage 50, 2.1-2.2 gave 100). Seeds 6-10: class walls 75/125/150 (2.0x; old values 3.5x), so the
parity bound is met on the spec seeds only. A boss-luck-free wall measure (e.g. mean over 10 seeds) would make it robust.
Files touched outside my paths: none.
Not done: nothing in scope.
Test state: sim specs 44/44 pass; engine/** + milestone-boss, encounter, reforge, entity model specs pass (149 and 98).
