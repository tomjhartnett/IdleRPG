import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-5/shots';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DESC = `(()=>{const e=document.activeElement;if(!e||e===document.body)return 'body';const cs=getComputedStyle(e);const r=e.getBoundingClientRect();
 return (e.tagName+'.'+(e.className||'').toString().split(' ')[0]+' "'+((e.getAttribute('aria-label')||e.innerText||e.title||'')+'').trim().slice(0,22)+'" outline='+cs.outlineStyle+'/'+cs.outlineWidth+' shadow='+(cs.boxShadow!=='none')+' y='+Math.round(r.y))})()`;
// Contrast of the text nodes on the combat page: worst offenders by ratio
const CONTRAST = `(()=>{const lum=(c)=>{const [r,g,b]=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*r+0.7152*g+0.0722*b};
 const parse=(s)=>{const m=s.match(/[\\d.]+/g);return m?m.map(Number):null};
 const bgOf=(e)=>{while(e){const p=parse(getComputedStyle(e).backgroundColor);if(p&&(p.length<4||p[3]>0.9))return p.slice(0,3);e=e.parentElement}return [0,0,0]};
 const res=[];const seen=new Set();
 for(const e of document.querySelectorAll('main *, app-header *')){if(!e.childNodes.length)continue;const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ');if(t.length<2)continue;
  const cs=getComputedStyle(e);const fg=parse(cs.color);if(!fg)continue;const bg=bgOf(e);const a=fg.length>3?fg[3]:1;
  const f=fg.slice(0,3).map((v,i)=>v*a+bg[i]*(1-a));const L1=lum(f),L2=lum(bg);const ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
  const size=parseFloat(cs.fontSize);const key=t.slice(0,18);if(ratio<4.5&&!seen.has(key)){seen.add(key);res.push(ratio.toFixed(2)+' '+size+'px "'+key+'"')}}
 return res.slice(0,14)})()`;
let g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
try {
  await sleep(3000);
  console.log('contrast<4.5', JSON.stringify(await g.ev(CONTRAST)));
  await g.page.mouse.click(5, 5);
  const seq = [];
  for (let i = 0; i < 24; i++) { await g.page.keyboard.press('Tab'); seq.push(await g.ev(DESC)); }
  console.log('tab sequence:\n' + seq.join('\n'));
  await g.shot('focus-after-24-tabs');
  // Esc on a modal / Enter activation
  await g.page.keyboard.press('Escape');
  console.log('errors', JSON.stringify(g.consoleErrors()));
} catch (e) { console.log('FAIL', String(e.message).slice(0, 200)); } finally { await g.close(); }

// reduced motion + 200% zoom stand-in (1920x1080 at 200% = 960x540 CSS px)
g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
try {
  await sleep(2500);
  const anim = `(()=>{let n=0,s=0;for(const e of document.querySelectorAll('*')){const c=getComputedStyle(e);if(c.animationName!=='none'&&parseFloat(c.animationDuration)>0)n++;if(parseFloat(c.transitionDuration)>0)s++}return {anim:n,trans:s}})()`;
  console.log('motion normal', JSON.stringify(await g.ev(anim)));
  await g.page.emulateMedia({ reducedMotion: 'reduce' });
  await sleep(500);
  console.log('motion reduce', JSON.stringify(await g.ev(anim)));
  await g.resize([960, 540]);
  await sleep(800);
  await g.shot('zoom200-960x540');
  console.log('zoom200', JSON.stringify(await g.ev(`({doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight,innerWidth,innerHeight].join(','),hdr:getComputedStyle(document.querySelector('app-header')).position,hdrTop:Math.round(document.querySelector('app-header').getBoundingClientRect().top),txt:document.body.innerText.slice(0,120).replace(/\\n/g,' | ')})`)));
  await g.resize([1400, 800]);
  await g.page.evaluate('window.scrollTo(0,0)');
  console.log('errors', JSON.stringify(g.consoleErrors()));
} catch (e) { console.log('FAIL2', String(e.message).slice(0, 200)); } finally { await g.close(); }
