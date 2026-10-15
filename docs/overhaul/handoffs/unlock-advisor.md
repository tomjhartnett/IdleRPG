# unlock-advisor handoff
Built: WallAdvisorService takes FeatureUnlockService (6th ctor arg). Reforge needs prestige, research needs research, smithing needs smithing; locked ones are not suggested. If no option remains, a 'keep-pushing' option names the lowest-level locked of smithing/research/prestige ("Keep pushing: X unlocks at level N"). Component act() treats keep-pushing as a no-op.
Other advisor suggestions: none (skills, relics, set mastery, awakening, paragon were never suggested).
Tests: wall-advisor service and component specs 14/14 pass; dev build compiles.
Outside my paths: none.
