import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-5/shots';
const PROBE = `(()=>{
 const q=(s)=>[...document.querySelectorAll(s)];
 const imgs=q('img');
 const bad=imgs.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src.split('/').slice(-2).join('/'));
 const noAlt=imgs.filter(i=>i.getAttribute('alt')===null).length;
 const emptyAlt=imgs.filter(i=>i.getAttribute('alt')==='').length;
 const soft=imgs.filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&i.naturalWidth&&i.naturalWidth<r.width*0.9}).map(i=>i.src.split('/').pop()+':'+i.naturalWidth+'->'+Math.round(i.getBoundingClientRect().width)).slice(0,8);
 const jpg=imgs.filter(i=>/\\.(jpg|jfif)/.test(i.src)).length;
 const btnNoName=q('button').filter(b=>!(b.innerText||'').trim()&&!b.getAttribute('aria-label')&&!b.title).length;
 const h=document.querySelector('app-header');
 return {title:document.title,landmarks:{main:q('main,[role=main]').length,nav:q('nav,[role=navigation]').length,header:q('header,[role=banner]').length},
  headings:q('h1,h2,h3').map(e=>e.tagName+':'+e.innerText.trim().slice(0,20)).slice(0,8),
  live:q('[aria-live],[role=status],[role=alert],[role=log]').length,progress:q('[role=progressbar]').length,
  imgs:imgs.length,bad,noAlt,emptyAlt,soft,jpg,btnNoName,pressed:q('[aria-pressed]').length,
  headerPos:h?getComputedStyle(h).position:'none',doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),
  tabbable:q('a[href],button,input,select,textarea,[tabindex]').filter(e=>e.tabIndex>=0&&!e.disabled).length,
  tabbableDiv:q('[tabindex="0"]').filter(e=>!/^(BUTTON|A|INPUT)$/.test(e.tagName)).length}})()`;
for (const vp of [[1280,720],[1366,768],[1920,1080],[2560,1440]]) {
  for (const st of ['fresh','early','late']) {
    if (st==='fresh' && vp[0] !== 1366) continue;
    const g = await openGame({ state: st, viewport: vp, outDir: out });
    try {
      await new Promise(r=>setTimeout(r,3500));
      await g.shot(`combat-${st}-${vp[0]}`);
      console.log(st, vp.join('x'), JSON.stringify(await g.ev(PROBE)), 'errors', JSON.stringify(g.consoleErrors()));
    } catch(e){ console.log(st, vp.join('x'),'FAIL',String(e.message).slice(0,150)); } finally { await g.close(); }
  }
}
