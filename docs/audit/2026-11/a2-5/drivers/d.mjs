import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-5/shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
try {
  await sleep(3000);
  const mute = `(()=>{const b=document.querySelector('app-header button[aria-label*="ute"], app-header button[aria-label*="ound"]');return b?{label:b.getAttribute('aria-label'),pressed:b.getAttribute('aria-pressed')}:null})()`;
  console.log('mute', JSON.stringify(await g.ev(mute)));
  await g.page.locator('.reforge-button').focus();
  await g.page.keyboard.press('Enter');
  await sleep(500);
  const st = `(()=>{const a=document.activeElement;const d=document.querySelector('[role=dialog]');return {active:a.tagName+' '+(a.innerText||'').trim().slice(0,14),inDialog:!!(d&&d.contains(a)),ariaModal:d&&d.getAttribute('aria-modal'),label:d&&(d.getAttribute('aria-label')||d.getAttribute('aria-labelledby')),combat:${'`'}${'${1}'}${'`'}}})()`.replace('${1}', '1');
  console.log('dialog open', JSON.stringify(await g.ev(st)));
  const tabs = [];
  for (let i = 0; i < 6; i++) { await g.page.keyboard.press('Tab'); tabs.push(await g.ev(`document.activeElement.tagName+':'+(document.activeElement.innerText||'').trim().slice(0,12)+':'+!!document.querySelector('[role=dialog]')?.contains(document.activeElement)`)); }
  console.log('tab in dialog', tabs.join(' | '));
  const hp = () => g.ev(`document.querySelector('app-combat-page').innerText.match(/\\d[\\d.KM]* \\/ [\\d.KM]+/g)?.slice(0,4).join(' ; ')`);
  const h1 = await hp(); await sleep(3000); const h2 = await hp();
  console.log('combat behind dialog', h1, '=>', h2);
  await g.page.keyboard.press('Escape'); await sleep(400);
  console.log('after Esc dialog still', await g.ev(`!!document.querySelector('[role=dialog]')`));
  if (await g.page.locator('[role=dialog]').count()) { await g.page.getByRole('button', { name: 'Not yet' }).click(); await sleep(300); }
  console.log('after Not yet dialog', await g.ev(`!!document.querySelector('[role=dialog]')`), 'focus', await g.ev(`document.activeElement.tagName+' '+(document.activeElement.className||'')`));
  // item slot: click once and hover/focus tooltip, count tab stops of 14 slots
  console.log('slots', await g.ev(`document.querySelectorAll('.slot').length+' slots, tabbable '+[...document.querySelectorAll('.slot')].filter(s=>s.tabIndex>=0).length+', role='+document.querySelector('.slot')?.getAttribute('role')+', aria-label='+(document.querySelector('.slot')?.getAttribute('aria-label')||'').slice(0,60)`));
  // empty slot art and rarity glyph
  console.log('empty slot', await g.ev(`(()=>{const s=[...document.querySelectorAll('.slot')].map(e=>({img:!!e.querySelector('img'),txt:e.innerText.trim().slice(0,10),bg:getComputedStyle(e).backgroundImage.slice(0,40)}));return JSON.stringify(s.slice(0,3))})()`));
  console.log('errors', JSON.stringify(g.consoleErrors()));
} catch (e) { console.log('FAIL', String(e.message).slice(0, 250)); } finally { await g.close(); }
