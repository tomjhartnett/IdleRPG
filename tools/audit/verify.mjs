// Harness self-check: for each preset take a combat shot and a late-page shot, print level/nav/console errors.
// usage: node tools/audit/verify.mjs [fresh early unlocked late]   (one browser at a time; shots in tools/audit/out/verify/)
import { join } from 'node:path';
import { openGame, root } from './lib.mjs';

const PAGES = { fresh: ['journal'], early: ['journal', 'sets'], unlocked: ['smithing', 'relics', 'prestige'], late: ['skills', 'bestiary', 'research', 'smithing', 'relics', 'prestige', 'sets'] };
const want = process.argv.slice(2);
for (const name of want.length ? want : Object.keys(PAGES)) {
  const g = await openGame({ state: name, outDir: join(root, 'tools/audit/out/verify') });
  try {
    await g.sleep(800);
    console.log(`${name}: level ${await g.level()} phase ${await g.phase()} nav [${(await g.navLabels()).join(', ')}]`);
    await g.shot(`${name}-combat`);
    for (const p of PAGES[name]) { await g.goto(p); await g.shot(`${name}-${p}`); }
    if (name === 'late') { await g.resize('narrow'); await g.goto('home'); await g.shot('late-combat-400'); await g.goto('prestige'); await g.shot('late-prestige-400', { full: true }); }
    console.log(`  console errors: ${g.consoleErrors().length}`, g.consoleErrors().slice(0, 3));
  } finally { await g.close(); }
}
