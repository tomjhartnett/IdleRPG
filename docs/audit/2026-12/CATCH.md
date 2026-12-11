# Silent-catch audit (fu-242, w58)

Spec: docs/DEV_REVIEW.md section 5 (silent catches). Method: scripted scan of every `.ts` under `src/` for `catch` blocks
and `.catch(...)` whose body is empty, comment-only, or returns/assigns a fallback with no log, rethrow or user message,
then a read of each context. Source not changed. There are about 50 non-spec `catch` blocks; those listed below are the
ones that are silent or fallback-only (the rest log with `console.*` or rethrow). `.catch(` outside specs: only `src/main.ts:12`, which
logs. Line numbers are at base `wave/w57`.

Verdicts: `hides errors` (a real bug would vanish with no signal), `ok: expected failure` (the failure is normal or
cosmetic), `unclear` (a judgement call; fix is optional).

## Non-spec catches

| file:line | Code shape | Guards | Verdict | Suggested fix |
|---|---|---|---|---|
| components/skill-bar/skill-bar.component.ts:95 | `catch { return []; }` | `players.fightAbilitySetup().abilities` | hides errors | `console.warn` the error before returning `[]`, or drop the try if the call cannot throw |
| components/next-goal/next-goal.component.ts:117 | `try { return player.canUpgradeWeapon } catch { return false }` | getter read | hides errors | Remove the try; a throwing getter is a bug and should surface |
| services/game-save.service.ts:338 | `catch { /* no snapshot */ }` | pre-apply rollback snapshot (`prepareSave(createSaveData())`) | hides errors | `console.warn('No rollback snapshot', e)`; a failed snapshot means a later failed load cannot restore |
| services/item-filter.service.ts:56 | `catch { /* services not ready */ }` (with `finally`) | `injector.get(GameSaveService)` and slot follow | hides errors | Log the error once (`console.warn`), same failure class as the dead DI lookups in DEV_REVIEW section 6 |
| services/save-load.service.ts:427 | `catch { /* fall through to corrupt */ }` | `migrateSave(backup.raw)` of the backup | hides errors | Log the migration error (`console.warn`) before marking the slot corrupt |
| services/save-load.service.ts:506 | `try { setItem(METADATA_KEY, ...) } catch { /* ignore */ }` | slot metadata write (quota) | hides errors | `console.warn`; lines 526/535 already do |
| services/save-load.service.ts:584 | `catch { return { ok:false, error:'...upgraded' } }` | `migrateSave` during import | unclear | User sees a message but the cause is lost; add `console.warn(e)` |
| services/save-load.service.ts:424 | `try { setItem(key(slot), backup.text) } catch { /* use in memory */ }` | writing restored backup back to storage | unclear | Emit `saveError$` (as `restoreBackup` does at 448) so the player knows it is not persisted |
| services/save-load.service.ts:341 | `catch { return { ok:false, missing:false } }` | `localStorage.getItem` | unclear | Storage-unavailable looks the same as a corrupt key; log once |
| services/save-load.service.ts:348 | `catch { return { ok:false, missing:false } }` | JSON.parse / checksum in `readKey` | unclear | Callers log (see 406), so acceptable; optional `console.warn` with the key |
| services/save-load.service.ts:371 | `catch { localStorage.removeItem(backupKey) }` | backup write (no room) | ok: expected failure | Commented: drops stale backup rather than fail the save |
| services/save-load.service.ts:185 | `catch { return 'That file is not valid JSON.' }` | import validation | ok: expected failure | User feedback given |
| services/save-load.service.ts:478 | `catch { return [] }` | parse of metadata JSON | unclear | Corrupt metadata silently resets the slot list; add `console.warn` |
| services/save-load.service.ts:573, 599 | `catch { return { ok:false, error } }` | JSON.parse / file read on import | ok: expected failure | User feedback given |
| services/save-load.service.ts:449 | `catch { saveError$.next(...); return false }` | `restoreBackup` write | ok: expected failure | User feedback given |
| services/game-save.service.ts:558 | `try { writer = JSON.parse(e.newValue).tabId } catch { writer = undefined }` | cross-tab storage event | ok: expected failure | Foreign or odd value is normal |
| services/prestige.service.ts:207 | `try { return inject(FeatureUnlockService) } catch { return null }` | optional DI lookup | unclear | Use `inject(FeatureUnlockService, { optional: true })` and drop the catch; a null here disables a gate invisibly |
| services/relic-manager.service.ts:59 | same | same | unclear | same fix |
| services/set-mastery.service.ts:50 | same | same | unclear | same fix |
| services/tutorial.service.ts:431 | `catch { return false }` | `injector.get(BountyService).claimableCount` | hides errors | Use `injector.get(BountyService, null)` and let real errors surface, or log |
| services/audio.service.ts:173 | `catch { /* never surface audio errors */ }` | `synth(...)` playback | unclear | Deliberate; add a dev-only `console.debug` so a broken sound is findable |
| services/audio.service.ts:187 | `catch { ctx = null; master = null }` | AudioContext creation | ok: expected failure | Browser without audio or blocked |
| services/audio.service.ts:91, 204, 210 | `catch { /* ignore */ }` | `ctx.resume()`, node disconnect/stop | ok: expected failure | Cosmetic, already torn down |
| services/feature-unlock.service.ts:116 | `catch { return false }` | localStorage read | ok: expected failure | Private mode / storage off |
| services/feature-unlock.service.ts:121 | `catch { /* storage unavailable */ }` | localStorage write | ok: expected failure | same |
| components/main-menu/main-menu.component.ts:173 | `catch { error = 'Could not read that file.' }` | `file.text()` | ok: expected failure | User feedback given |
| components/main-menu/main-menu.component.ts:177, 198, 205 | `try { input.value = '' } catch { /* harmless */ }` | resetting file input | ok: expected failure | Some browsers refuse |
| components/inventory/inventory.component.ts:181 | `catch { visible = true }` | `:focus-visible` match | ok: expected failure | Old browsers throw on the selector |
| components/player-info-panel/player-info-panel.component.ts:104 | same | same | ok: expected failure | same |
| components/skill-bar/skill-bar.component.ts:134 | same | same | ok: expected failure | same |

## Spec files (5, all ok: expected failure)

`try { walk(sheet.cssRules) } catch { /* cross-origin sheet */ }` in combat-display.component.spec.ts:115, 229, 256;
combat-page.component.spec.ts:197; header.component.spec.ts:283. Cross-origin stylesheets throw on `cssRules`.

## Summary

- Silent or fallback-only catches found: 33 non-spec rows (some rows cover several lines) plus 5 spec lines.
- hides errors: 7 sites (skill-bar:95, next-goal:117, game-save:338, item-filter:56, save-load:427, save-load:506, tutorial:431).
- unclear: 10 sites (save-load 584/424/341/348/478, prestige:207, relic-manager:59, set-mastery:50, audio:173).
- ok: expected failure: the rest.
- Recurring pattern: three services wrap `inject(FeatureUnlockService)` in try/catch returning null, the same shape that
  hid two dead features per DEV_REVIEW section 6.

## Proposed fix tasks (for the PM to file as proposals)

1. **Save pipeline logging**: add `console.warn` with the error in save-load.service.ts lines 427, 506, 584, 478, 341,
   and game-save.service.ts:338; emit `saveError$` at save-load.service.ts:424. Owns: `src/app/services/save-load.service.ts`,
   `src/app/services/game-save.service.ts`, their specs.
2. **Optional DI instead of try/catch**: prestige.service.ts:207, relic-manager.service.ts:59, set-mastery.service.ts:50 use
   `inject(X, { optional: true })`; item-filter.service.ts:56 and tutorial.service.ts:431 use `injector.get(X, null)` and
   stop swallowing real errors. Owns: those five service files and their specs.
3. **Component catches**: skill-bar.component.ts:95 and next-goal.component.ts:117 stop hiding getter errors (log or
   remove the try). Owns: `src/app/components/skill-bar/**`, `src/app/components/next-goal/**`.
4. **Optional, audio**: dev-only `console.debug` at audio.service.ts:173. Owns: `src/app/services/audio.service.ts`.
