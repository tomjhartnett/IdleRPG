# advisor-rework handoff
Built: WallAdvisorService now tracks whether the last WALL_ATTEMPTS deaths were in the gate boss fight (combat.currentBossLevel !== null at the death event) or to regular monsters; advice.deathCause = 'boss' | 'mob' (ties go to boss).
- "Switch to the Safe policy" only for deathCause 'mob' and policy not Safe. Never when stuck on the boss.
- New options: 'skills' (unspent player.skillPoints, count in label; needs skills unlock) and 'relic' (empty usable slot, or an unequipped relic of higher level than the weakest worn one; needs relics unlock). New optional 7th ctor arg RelicManagerService (DI supplies it).
- Order: skills 100, relic 90/75, safe 70 (mob only), reforge 60-80, smithing ~13, research 11; top 3 shown (MAX_OPTIONS); keep-pushing fallback only when nothing else.
- Component act(): skills -> navigate 'skills', relic -> navigate 'relics'.
Not done: set pieces/tokens suggestion (no cheap affordability getter found in my paths).
Outside my paths: none.
Tests: wall-advisor service + component specs pass; dev build checked below.
