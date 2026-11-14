import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-5/shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TXT = `document.body.innerText.replace(/\\s+/g,' ').slice(0,500)`;
// Fresh journey: welcome, first fights, first drop
let g = await openGame({ state: 'fresh', viewport: [1366, 768], outDir: out });
try {
  await sleep(1500);
  await g.shot('fresh-0s');
  console.log('fresh text', await g.ev(TXT));
  console.log('buttons', JSON.stringify(await g.page.locator('button:visible').evaluateAll((e) => e.map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 28)))));
  await sleep(25000);
  await g.shot('fresh-25s');
  console.log('25s level', await g.level(), await g.ev(TXT));
  await g.page.keyboard.press('Escape');
  console.log('errors', JSON.stringify(g.consoleErrors()));
} catch (e) { console.log('FAIL', String(e.message).slice(0, 200)); } finally { await g.close(); }

// Reforge + empty slot art + tooltips on late at 1366
g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
try {
  await sleep(3000);
  const before = await g.ev(`document.querySelector('.reforge-button')?.innerText`);
  await g.page.locator('.reforge-button').click();
  await sleep(600);
  await g.shot('reforge-click-1');
  console.log('reforge before', JSON.stringify(before), 'after1', await g.ev(TXT));
  const dlg = await g.ev(`({dialog:document.querySelectorAll('[role=dialog],[aria-modal=true]').length,buttons:[...document.querySelectorAll('app-rebirth-preview button, .modal button, .rebirth button')].map(b=>b.innerText.trim())})`);
  console.log('after click dialogs', JSON.stringify(dlg));
  await g.page.keyboard.press('Escape'); await sleep(400);
  console.log('after Esc dialogs', JSON.stringify(await g.ev(`document.querySelectorAll('[role=dialog],[aria-modal=true],app-rebirth-preview').length`)));
  console.log('errors', JSON.stringify(g.consoleErrors()));
} catch (e) { console.log('FAIL2', String(e.message).slice(0, 200)); } finally { await g.close(); }
