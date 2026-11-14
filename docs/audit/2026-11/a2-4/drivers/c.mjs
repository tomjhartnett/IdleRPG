import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-4/shots';
const g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
try {
  await new Promise((r) => setTimeout(r, 2000));
  await g.goto('skills');
  const head = () => g.ev(`document.querySelector('app-skills').innerText.replace(/\\s+/g,' ').match(/available points: \\d+ · spent: \\d+/)?.[0]`);
  console.log('before', await head());
  await g.ev(`window.__c=[];window.confirm=(m)=>{window.__c.push(m);return true}`);
  await g.ev(`[...document.querySelectorAll('app-skills button')].find(b=>/Reset/.test(b.innerText)).click()`);
  await new Promise((r) => setTimeout(r, 600));
  console.log('after 1 click', await head(), 'confirm calls', JSON.stringify(await g.ev(`window.__c`)));
  console.log('btn now', await g.ev(`[...document.querySelectorAll('app-skills button')][0].innerText`));
  await g.shot('skills-after-reset-click-1366');
  console.log('errors', JSON.stringify(g.consoleErrors()));
} finally { await g.close(); }
