# unlock-ui handoff (lane/unlock-ui)

Built
- Header: Skills, Bestiary, Research buttons now *ngIf on skillsUnlocked/bestiaryUnlocked/researchUnlocked (live getters over
  FeatureUnlockService, so they appear the moment a flag flips). Skill-point badge and research flash only count when unlocked.
  Combat, Journal, Item Sets always visible. Header.setPage and AppComponent.changePage send locked pages
  (skills/bestiary/research/smithing/relics/prestige) back to 'home'.
- feature-unlock-notification: already generic (name/icon/description from the FeatureUnlockLevel); no change needed.
- next-goal: nextUnlock already follows getFeatureInfo (no hardcoded levels); now reforge goal needs smithing unlocked and
  research goal needs research unlocked, so it never points at a locked page. Spec nextUnlock level updated to 100.
- No hardcoded old unlock-level copy found in header/journal/next-goal.

Specs: header (new gating tests), next-goal, feature-unlock-notification: all green. `ng build --configuration development` ok.
app.component.spec: 5 failures, all `Cannot read properties of undefined (reading 'mastery')` at set-vault.model.ts:246
(publishMastery), from the set-mastery work, not this lane (not verified against base).

Files touched outside my paths: none. Not mine but links to locked pages: wall-advisor emits 'research'/'smithing'
(components/wall-advisor); the app/header guard reroutes it to Combat, but the advisor should hide those suggestions when locked.
Note: header.component.ts and app.component.ts are CRLF.
