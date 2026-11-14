import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-4/shots';
const pages = ['skills', 'research', 'smithing', 'prestige', 'journal', 'bestiary'];
const SEL = { skills: 'app-skills', research: 'app-research-bank', smithing: 'app-smithing', prestige: 'app-prestige-page', journal: 'app-journal', bestiary: 'app-player-bestiary' };
const probe = (sel) => `(()=>{const r=document.querySelector('${sel}');if(!r)return 'none';const b=r.getBoundingClientRect();
 const btns=[...r.querySelectorAll('button')].map(e=>{const q=e.getBoundingClientRect();return {t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,24),y:Math.round(q.y),d:e.disabled}});
 const imgs=[...r.querySelectorAll('img')].filter(i=>!i.getAttribute('alt')).length;
 const scr=[...r.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+4&&['auto','scroll'].includes(getComputedStyle(e).overflowY)).length;
 return {box:[b.x,b.y,b.width,b.height].map(Math.round).join(','),doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),nbtn:btns.length,below:btns.filter(x=>x.y>innerHeight).length,noText:btns.filter(x=>!x.t).length,imgNoAlt:imgs,scrollers:scr,pressed:r.querySelectorAll('[aria-pressed]').length,txt:r.innerText.replace(/\\s+/g,' ').slice(0,420)}})()`;
for (const vp of [[1280, 720], [1366, 768], [1920, 1080], [2560, 1440]]) {
  const g = await openGame({ state: 'late', viewport: vp, outDir: out });
  try {
    await new Promise((r) => setTimeout(r, 3000));
    for (const p of pages) {
      try { await g.goto(p); await g.shot(`${p}-${vp[0]}`); console.log(p, vp.join('x'), JSON.stringify(await g.ev(probe(SEL[p])))); }
      catch (e) { console.log(p, vp.join('x'), 'FAIL', String(e.message).slice(0, 120)); }
    }
    console.log('nav', JSON.stringify(await g.navLabels()), 'errors', JSON.stringify(g.consoleErrors()));
  } finally { await g.close(); }
}
