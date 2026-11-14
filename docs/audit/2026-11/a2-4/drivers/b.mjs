import { openGame } from '../../../../../tools/audit/lib.mjs';
const out = 'docs/audit/2026-11/a2-4/shots';
const g = await openGame({ state: 'late', viewport: [1366, 768], outDir: out });
const txt = (s) => g.ev(`(document.querySelector('${s}')?.innerText||'none').replace(/\\s+/g,' ').slice(0,700)`);
const st = (s) => g.ev(`(()=>{const e=document.querySelector('${s}');if(!e)return 'none';const c=getComputedStyle(e);return {d:e.disabled,op:c.opacity,cur:c.cursor,bg:c.backgroundColor,t:e.innerText.trim().slice(0,30)}})()`);
try {
  await new Promise((r) => setTimeout(r, 2500));
  // Smithing: select a slot
  await g.goto('smithing');
  await g.ev(`document.querySelector('app-smithing button').click()`);
  await new Promise((r) => setTimeout(r, 600));
  await g.shot('smithing-selected-1366');
  console.log('SMITH selected', await txt('app-smithing'));
  // Research can't-afford style
  await g.goto('research');
  console.log('RESEARCH btn styles', JSON.stringify(await g.ev(`[...document.querySelectorAll('app-research-bank button')].map(e=>{const c=getComputedStyle(e);return [e.innerText.trim().slice(0,20),e.disabled,c.opacity,c.cursor].join('|')})`)));
  console.log('RESEARCH tail', await g.ev(`document.querySelector('app-research-bank').innerText.replace(/\\s+/g,' ').slice(420,1300)`));
  await g.ev(`[...document.querySelectorAll('app-research-bank button')].find(b=>/Upgrade/.test(b.innerText)&&!b.disabled)?.click()`);
  await new Promise((r) => setTimeout(r, 500));
  await g.shot('research-after-buy-1366');
  // Skills: reset click (dialog auto-accepted by harness, so detect via confirm override)
  await g.goto('skills');
  console.log('SKILLS full', await g.ev(`document.querySelector('app-skills').innerText.replace(/\\s+/g,' ').slice(380,1100)`));
  console.log('SKILLS btns', JSON.stringify(await g.ev(`[...document.querySelectorAll('app-skills button')].map(e=>[e.innerText.trim().slice(0,22),e.title||e.getAttribute('aria-label')||''].join('|'))`)));
  const sawConfirm = await g.ev(`(()=>{let seen=false;const o=window.confirm;window.confirm=(m)=>{seen=m;return false};const b=[...document.querySelectorAll('app-skills button')].find(b=>/Reset/.test(b.innerText));b&&b.click();window.confirm=o;return seen||'no confirm; reset: '+(document.querySelector('app-skills').innerText.match(/spent: \\d+/)||[''])[0]})()`);
  console.log('SKILLS reset click ->', sawConfirm);
  // Prestige: respec/switch
  await g.goto('prestige');
  console.log('PRESTIGE btns', JSON.stringify(await g.ev(`[...document.querySelectorAll('app-prestige-page button')].map(e=>e.innerText.trim().slice(0,30))`)));
  await g.ev(`document.querySelector('app-prestige-page').scrollTo?.(0,9999);document.querySelectorAll('app-prestige-page *').forEach(e=>{if(e.scrollHeight>e.clientHeight+4&&getComputedStyle(e).overflowY!=='visible')e.scrollTop=700})`);
  await g.shot('prestige-scrolled-1366');
  console.log('PRESTIGE tail', await g.ev(`document.querySelector('app-prestige-page').innerText.replace(/\\s+/g,' ').slice(420,1500)`));
  // Journal: records tab and achievements, claim feedback
  await g.goto('journal');
  await g.ev(`[...document.querySelectorAll('app-journal button')].find(b=>/Claim all/.test(b.innerText))?.click()`);
  await new Promise((r) => setTimeout(r, 400));
  await g.shot('journal-after-claim-1366');
  console.log('JOURNAL after claim', await txt('app-journal'));
  await g.ev(`[...document.querySelectorAll('app-journal button')].find(b=>/Achievements/.test(b.innerText))?.click()`);
  await new Promise((r) => setTimeout(r, 400));
  await g.shot('journal-ach-1366');
  console.log('JOURNAL ach', await txt('app-journal'));
  await g.ev(`[...document.querySelectorAll('app-journal button')].find(b=>/^Records/.test(b.innerText.trim()))?.click()`);
  await new Promise((r) => setTimeout(r, 400));
  await g.shot('journal-records-1366');
  console.log('JOURNAL records', await txt('app-journal'));
  // Bestiary search
  await g.goto('bestiary');
  await g.ev(`(()=>{const i=document.querySelector('app-player-bestiary input');i.value='zzzz';i.dispatchEvent(new Event('input'))})()`);
  await new Promise((r) => setTimeout(r, 400));
  await g.shot('bestiary-nomatch-1366');
  console.log('BESTIARY nomatch', await g.ev(`document.querySelector('app-player-bestiary').innerText.replace(/\\s+/g,' ').slice(0,300)`));
  console.log('errors', JSON.stringify(g.consoleErrors()));
} finally { await g.close(); }
