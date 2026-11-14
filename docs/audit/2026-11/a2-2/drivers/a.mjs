import { openGame } from '../../../../../tools/audit/lib.mjs';
const out='tools/audit/out/a2-2';
for (const state of ['early','late']) {
 for (const vp of [[1280,720],[1366,768],[1920,1080],[2560,1440]]) {
  const g = await openGame({ state, viewport: vp, outDir: out });
  try {
    await new Promise(r=>setTimeout(r,6000));
    await g.shot(`${state}-${vp[0]}`);
    const info = await g.ev(`(()=>{const q=s=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return s+':'+[r.x,r.y,r.width,r.height].map(Math.round).join(',')+(e.scrollHeight>e.clientHeight+2?' SCROLLCLIP':'')});
     return {doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),
      p:['app-combat-display','app-encounter-panel','app-skill-bar','app-player-info-panel','app-loot-feed','app-next-goal','app-wall-advisor','app-item-filter','app-player-stats'].flatMap(q)}})()`);
    console.log(state, vp.join('x'), JSON.stringify(info));
    console.log(g.consoleErrors());
  } finally { await g.close(); }
 }}
