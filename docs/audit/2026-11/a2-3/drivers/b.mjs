// Sets page and Set Item Vault. lib.mjs NAV still says "Item Sets" but the header label is now "Item Sets and Set Item Vault", so click it directly.
// Clicks here only expand/collapse accordions and switch tabs (UI state, no game state change).
import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-3/shots';
const P = `(()=>{const r=document.querySelector('app-set-conversion');if(!r)return 'none';
 const secs=[...r.querySelectorAll('.set-section')];const hd=secs.map(s=>s.querySelector('.set-header')).filter(Boolean);
 const exp=hd.filter(h=>h.getAttribute('aria-expanded')==='true').length;
 const h0=hd[0]?.getBoundingClientRect(); const hs=hd.slice(0,5).map(h=>Math.round(h.getBoundingClientRect().height));
 const scr=[...document.querySelectorAll('app-set-conversion, app-set-conversion *')].filter(e=>e.scrollHeight>e.clientHeight+4&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>(e.className||e.tagName).toString().slice(0,30)+':'+e.clientHeight+'/'+e.scrollHeight);
 const b=r.getBoundingClientRect();const fs=parseFloat(getComputedStyle(hd[0]||r).fontSize);
 const sizes=[...r.querySelectorAll('.piece-slot')].slice(0,1).map(p=>{const q=p.getBoundingClientRect();return Math.round(q.width)+'x'+Math.round(q.height)});
 return {sets:secs.length,expanded:exp,hdrH:hs,hdrFont:fs,box:[b.x,b.y,b.width,b.height].map(Math.round).join(','),doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),scrollers:scr,pieceSlot:sizes,txt:r.innerText.replace(/\\s+/g,' ').slice(0,700)}})()`;
for (const vp of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440], [390, 844]]) {
  const g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
  const t = vp[0];
  try {
    await g.resize(vp);
    await g.page.locator('app-header button[aria-label="Item Sets and Set Item Vault"]').first().click({ timeout: 4000 }).catch((e) => console.log('nav click FAIL', t, String(e.message).slice(0, 80)));
    await g.page.waitForSelector('app-set-conversion', { timeout: 6000 }).catch(() => console.log('no sets page', t));
    await g.sleep(700);
    await g.shot(`sets-${t}`); await g.shot(`sets-full-${t}`, { full: true });
    console.log('sets', t, JSON.stringify(await g.ev(P)));
    try {
      await g.page.locator('.set-toggle').first().click({ timeout: 3000 }); await g.sleep(400);
      await g.shot(`sets-open1-${t}`);
      console.log('sets after expand-first', t, JSON.stringify(await g.ev(P)).slice(0, 300));
    } catch (e) { console.log('expand FAIL', t, String(e.message).slice(0, 80)); }
    try {
      await g.page.locator('[data-testid="tab-vault"]').click({ timeout: 3000 }); await g.sleep(500);
      await g.shot(`vault-${t}`); await g.shot(`vault-full-${t}`, { full: true });
      console.log('vault', t, JSON.stringify(await g.ev(`(()=>{const r=document.querySelector('app-loadout-manager');if(!r)return 'none';return {doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight].join(','),btn:r.querySelectorAll('button').length,txt:r.innerText.replace(/\\s+/g,' ').slice(0,500)}})()`)));
    } catch (e) { console.log('vault FAIL', t, String(e.message).slice(0, 80)); }
    console.log('errors', t, JSON.stringify(g.consoleErrors()));
  } finally { await g.close(); }
}
