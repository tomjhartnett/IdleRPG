// Regenerates the preset states in tools/audit/states/<name>.json by driving the real game (dev build) at dev speed 1000.
// usage: node tools/audit/make-states.mjs [fresh early unlocked late]   (default: all four; takes about a minute)
// Needs the dev build in tools/audit/out/dist. The four states are produced in one run from one game:
//   fresh -> early (level 12, tutorials skipped) -> unlocked (early + every feature unlocked) -> late (see LATE below).
// Each state file is { meta, localStorage } where localStorage is a copy of every key (save slot 0, metadata, settings).
// Combat is deterministic only up to the item RNG, so regenerating gives a similar, not identical, late state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openGame, CM, ROOT, root } from './lib.mjs';

const want = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const names = want.length ? want : ['fresh', 'early', 'unlocked', 'late'];
const outDir = join(root, 'tools/audit/states');
mkdirSync(outDir, { recursive: true });
const PM = `${ROOT}.playerManagerService`;

const g = await openGame({ state: null, skipTutorials: false, outDir: join(root, 'tools/audit/out/states-shots') });
const run = (body) => g.ev(`(() => { const cm = ${CM}, pm = ${PM}, root = ${ROOT}; ${body} })()`);

async function snapshot(name, note) {
  await run(`root.saveSlotManager.saveCurrentSlot(); root.gameSaveService.flush && root.gameSaveService.flush();`);
  await g.sleep(300);
  const ls = await g.ev(`Object.fromEntries(Object.entries(localStorage))`);
  const level = await g.level();
  const json = JSON.stringify({ meta: { name, note, level, generated: 'node tools/audit/make-states.mjs ' + name }, localStorage: ls });
  writeFileSync(join(outDir, `${name}.json`), json);
  console.log(`state ${name}: level ${level}, ${(json.length / 1024).toFixed(0)} KB`);
}

/**
 * Advance combat at dev speed until the player reaches `level`. Milestone bosses are walls that need real power, so when the
 * player sits on an uncleared gate the boss is recorded as beaten (bossesClearedThisRun + bossFirstClears) and play goes on.
 */
async function levelTo(level) {
  const t0 = Date.now();
  for (;;) {
    const lvl = await run(`
      for (let k = 0; k < 400 && pm.player.level < ${level}; k++) {
        if (cm.isBossGated) { const L = pm.player.level; cm.bossesClearedThisRun.push(L); if (!cm.bossFirstClears.includes(L)) cm.bossFirstClears.push(L); }
        cm.advance(8);
      }
      return pm.player.level;`);
    if (lvl >= level) break;
    if (Date.now() - t0 > 100000) throw new Error(`stuck below level ${level} at ${lvl}`);
  }
  await g.sleep(200);
}

try {
  // fresh: new game just after class selection, tutorials on, nothing unlocked.
  await g.sleep(1500);
  if (names.includes('fresh')) await snapshot('fresh', 'new game, first class, tutorials on');

  // early: level 12 with tutorials off.
  await g.skipTutorials();
  await levelTo(12);
  if (names.includes('early')) await snapshot('early', 'level ~12, tutorials skipped');

  // unlocked: same game, every feature unlocked through FeatureUnlockService.
  await g.unlockAll();
  if (names.includes('unlocked')) await snapshot('unlocked', 'level ~12, all features unlocked, tutorials skipped');

  if (names.includes('late')) {
    // LATE: level 200+ run, reforge twice (history + Mythic weapon), then 400+; skill points spent, relics levelled,
    // research bought, prestige XP spent, set tokens and gold banked.
    await levelTo(210);
    await run(`cm.performRebirth(); return pm.player.level;`);
    await levelTo(230);
    await run(`cm.performRebirth(); return pm.player.level;`);
    await levelTo(420);
    const info = await run(`
      pm.autoSpendSkillPoints();
      for (const r of cm.relicService.getRelicsSync()) cm.relicService.addExp(5000);
      cm.relicService.addMaterials && cm.relicService.addMaterials(50);
      pm.awardResearchCredits(5000); pm.awardSetTokens(300);
      let bought = 0;
      for (const k of Object.keys(pm.researchUpgrades ?? pm.player.researchUpgrades ?? {})) { while (pm.purchaseResearchUpgrade(k) && bought < 60) bought++; }
      const pr = pm.prestigeService; pr.addXp(200000);
      const paths = pr.getPaths(); const log = [];
      for (const p of paths.slice(0, 3)) { if (pr.getCurrentPath() == null) pr.selectPath(p.id); for (let i = 0; i < 3; i++) { if (pr.spendXpOnPath(p.id)) { const o = pr.getPaths().find(q => q.id === p.id); const opt = o.tiers[i]?.options?.[0]; if (opt) pr.chooseOption(p.id, i, opt.id); log.push(p.id + ':' + i); } } }
      pm.addGold(1e6);
      return JSON.stringify({ bought, log, level: pm.player.level });`);
    console.log('late extras', info);
    await g.sleep(500);
    await snapshot('late', 'level ~420, 2 reforges, skills/relics/research/prestige populated');
    await g.page.reload(); // proves the saved state loads back; the driver verifies it separately
  }
  const errs = g.consoleErrors();
  if (errs.length) console.log('console errors during generation:', errs.slice(0, 5));
} finally { await g.close(); }
