const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out=[];
 fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
 for (const [name,o] of [['p490',{viewport:{width:385,height:490},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['desk',{viewport:{width:1100,height:720}}]]) {
  const c=await b.newContext(o); const p=await c.newPage(); await p.route('https://**',r=>r.abort()); p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart()); await p.waitForTimeout(500);
  await p.evaluate(()=>{ S.res.gold=900;S.res.wood=400; for(let i=0;i<25;i++) S.people.push(newPerson(S)); S.rs={id:'masonry',left:9,total:24}; hud(); });
  await p.waitForTimeout(300); await p.screenshot({path:__dirname+'/l_'+name+'_1.png'});
  const m=await p.evaluate(()=>{ const r=id=>{const e=document.getElementById(id).getBoundingClientRect();return [Math.round(e.top),Math.round(e.bottom)]}; const hud=document.getElementById('hudtop').getBoundingClientRect(); return {hudBottom:Math.round(hud.bottom),canvas:r('c'),zoom:r('zoom'),vic:r('vic'),innerH:innerHeight}; });
  out.push(name+' '+JSON.stringify(m));
  await p.click('#bBuild'); await p.click('#tabs [data-cat=trade]'); await p.waitForTimeout(150);
  await p.evaluate(()=>{ for(const k of ['trade']) S.done[k]=true; techSeen=new Set(Object.keys(S.done)); hud(); });
  await p.click('#tray [data-id=market]'); await p.waitForTimeout(250); await p.screenshot({path:__dirname+'/l_'+name+'_2.png'});
  out.push(name+' info hidden after tool: '+await p.evaluate(()=>document.getElementById('info').hidden)+' menuOpen '+await p.evaluate(()=>menuOpen));
  // min toggle
  await p.click('#goal [data-min]'); await p.waitForTimeout(150); out.push(name+' min -> top height '+await p.evaluate(()=>Math.round(document.getElementById('top').getBoundingClientRect().height)));
  await p.click('#goal [data-min]');
  // drawer
  await p.click('#bTech'); await p.waitForTimeout(200); out.push(name+' drawer top '+await p.evaluate(()=>Math.round(document.getElementById('drawer').getBoundingClientRect().top))+' ctl bottom '+await p.evaluate(()=>Math.round(document.getElementById('ctl').getBoundingClientRect().bottom))); await p.screenshot({path:__dirname+'/l_'+name+'_3.png'});
  if(name==='p490'){ await p.click('#bTech'); await p.click('#bSpd'); out.push('speed cycle -> '+await p.evaluate(()=>speed)); }
  await c.close(); }
 console.log(out.join('\n')); console.log('errors',JSON.stringify(errs)); await b.close(); })();

