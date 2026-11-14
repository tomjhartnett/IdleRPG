import { openGame, CM } from '../../../../../tools/audit/lib.mjs';
const out = 'tools/audit/out/a2-2';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 1. prize panel on early preset with auto-discard/auto-equip off, fast mode
for (const vp of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440]]) {
  const g = await openGame({ state: 'early', viewport: vp, outDir: out });
  try {
    await g.ev(`(()=>{const f=${CM}.itemFilterService; f.setAutoEquip?.(false); f.setAutoDiscard?.(false); f.setAutoAbsorb?.(false);})()`);
    await g.setFast(true);
    let seen = false;
    for (let i = 0; i < 40 && !seen; i++) { await sleep(1000); seen = (await g.page.locator('app-player-info-panel .equip-button').count()) > 0; }
    await g.setFast(false);
    await g.ev(`${CM}.isPaused = true`);
    const r = await g.ev(`(()=>{const b=document.querySelector('app-player-info-panel .equip-button'); if(!b) return 'no prize'; const a=b.getBoundingClientRect(), d=document.querySelector('app-player-info-panel .discard-button').getBoundingClientRect(); return {equip:[a.x,a.y,a.width,a.height].map(Math.round), discard:[d.x,d.y,d.width,d.height].map(Math.round), vh: innerHeight, panel: document.querySelector('app-player-info-panel').getBoundingClientRect().bottom, doc:[document.documentElement.scrollWidth, innerWidth]}})()`);
    console.log('prize', vp.join('x'), JSON.stringify(r));
    await g.shot(`prize-${vp[0]}`);
    if (vp[0] === 1366) {
      const eq = g.page.locator('app-player-info-panel .equip-button');
      if (await eq.count()) { await eq.click(); await sleep(600); await g.shot('prize-after-equip-1366'); console.log('after equip feed:', await g.ev(`document.querySelector('app-loot-feed').innerText.slice(0,300)`)); }
    }
  } finally { await g.close(); }
}
// 2. late preset: horizontal overflow culprit, reforge modal, Esc, death
for (const vp of [[1366, 768], [1280, 720], [1920, 1080]]) {
  const g = await openGame({ state: 'late', viewport: vp, outDir: out });
  try {
    await sleep(3000);
    const culprit = await g.ev(`(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2).slice(0,6).map(e=>e.tagName+'.'+String(e.className).slice(0,40)+':'+Math.round(e.getBoundingClientRect().right)))()`);
    console.log('overflow', vp.join('x'), JSON.stringify(culprit));
    const btn = g.page.locator('app-player-stats button', { hasText: /Reforge/ }).first();
    await btn.click();
    await sleep(800);
    await g.shot(`reforge-modal-${vp[0]}`);
    const m = await g.ev(`(()=>{const e=document.querySelector('.rebirth-modal, .rebirth-dialog, app-rebirth-preview [role=dialog]')||document.querySelector('app-rebirth-preview > div:not(.rebirth-backdrop)'); const bt=[...document.querySelectorAll('app-rebirth-preview button')].map(b=>{const r=b.getBoundingClientRect();return b.innerText.trim().slice(0,30)+':'+Math.round(r.bottom)+'/'+innerHeight}); return {role:document.querySelector('app-rebirth-preview [role=dialog]')?1:0, buttons:bt, paused:${CM}.isPaused}})()`);
    console.log('modal', vp.join('x'), JSON.stringify(m));
    await g.page.keyboard.press('Escape'); await sleep(400);
    console.log('open after Esc:', await g.page.locator('app-rebirth-preview .rebirth-backdrop').count());
  } finally { await g.close(); }
}
