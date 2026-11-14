import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-3/shots';
const probe = (sel) => `(()=>{const r=document.querySelector('${sel}');if(!r)return 'none';const b=r.getBoundingClientRect();
 const btns=[...r.querySelectorAll('button')].map(e=>{const q=e.getBoundingClientRect();return {t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,20),y:Math.round(q.y),h:Math.round(q.height)}});
 const imgs=[...r.querySelectorAll('img')].filter(i=>!i.getAttribute('alt')).length;
 const scr=[...r.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+4&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).map(e=>e.className.toString().slice(0,30)+':'+e.clientHeight+'/'+e.scrollHeight);
 const det=r.querySelectorAll('details').length, acc=[...r.querySelectorAll('[aria-expanded]')].length;
 return {box:[b.x,b.y,b.width,b.height].map(Math.round).join(','),doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),nbtn:btns.length,below:btns.filter(x=>x.y>innerHeight).length,small:btns.filter(x=>x.h<24).length,imgNoAlt:imgs,scrollers:scr,details:det,ariaExp:acc,txt:r.innerText.replace(/\\s+/g,' ').slice(0,500)}})()`;
const vps = [[390, 844], [1280, 720], [1366, 768], [1920, 1080], [2560, 1440]];
for (const vp of vps) {
  const g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out }); await g.resize(vp); // menu is unusable at 390 (see findings), so enter at 1366 then resize
  const t = vp[0];
  try {
    await new Promise((r) => setTimeout(r, 2500));
    await g.shot(`combat-${t}`);
    for (const s of ['app-player-stats', 'app-inventory', 'app-item-filter']) console.log(s, t, JSON.stringify(await g.ev(probe(s))));
    try {
      const slot = g.page.locator('app-inventory app-inventory-slot').first();
      await slot.hover(); await g.sleep(600); await g.shot(`tooltip-${t}`);
      console.log('tooltip', t, JSON.stringify(await g.ev(`(()=>{const e=document.querySelector('app-tooltip');if(!e)return 'none';const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,innerWidth,innerHeight].map(Math.round).join(',')+' '+e.innerText.replace(/\\s+/g,' ').slice(0,300)})()`)));
      await g.page.mouse.move(5, 5);
    } catch (e) { console.log('tooltip FAIL', String(e.message).slice(0, 100)); }
    for (const p of ['sets', 'relics']) {
      try {
        await g.goto(p); await g.shot(`${p}-${t}`); await g.shot(`${p}-full-${t}`, { full: true });
        const sel = p === 'sets' ? 'app-set-conversion' : 'app-relic-page';
        console.log(p, t, JSON.stringify(await g.ev(probe(sel))));
        if (p === 'sets') console.log('vault', t, JSON.stringify(await g.ev(probe('app-loadout-manager'))));
      } catch (e) { console.log(p, t, 'FAIL', String(e.message).slice(0, 120)); }
    }
    console.log('errors', t, JSON.stringify(g.consoleErrors()));
  } finally { await g.close(); }
}
