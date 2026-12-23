const {chromium}=require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out=[];
  const c=await b.newContext({viewport:{width:1100,height:720}}); const p=await c.newPage(); await p.route('https://**',r=>r.abort());
  p.on('pageerror',e=>errs.push(e.message));
  require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
  await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart()); await p.waitForTimeout(400);
  await p.click('#bBuild');
  for (const cat of ['home','land','guard']) { await p.click(`#tabs [data-cat=${cat}]`); out.push(cat+': '+(await p.innerText('#tray')).replace(/\n/g,' | ')); }
  await p.click('#tabs [data-cat=land]'); await p.screenshot({path:__dirname+'/costs.png'});
  await p.evaluate(()=>{ S.res.gold=2000;S.res.wood=500;S.res.stone=300; S.done.masonry=true; build(S,'farm',S.hall.x-3,S.hall.y); hud(); });
  const pos=await p.evaluate(()=>{ const [sx,sy]=toScreen(S.hall.x-3,S.hall.y); const r=cv.getBoundingClientRect(); return [r.left+sx,r.top+sy]; });
  await p.mouse.click(pos[0],pos[1]-6); await p.waitForTimeout(150);
  out.push('info: '+(await p.innerText('#info')).replace(/\n/g,' '));
  out.push('tech notes: '+await p.evaluate(()=>[TECHS.husbandry.note,TECHS.armaments.note].join(' || ')));
  console.log(out.join('\n')); console.log('errors',JSON.stringify(errs)); await b.close(); })();

