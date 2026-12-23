const {chromium,devices}=require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out=[];
 fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
 for (const [name,ctxOpts] of [['desk',{viewport:{width:1100,height:720}}],['phone',{...devices['iPhone 13']}]]) {
  const c=await b.newContext(ctxOpts); const p=await c.newPage(); await p.route('https://**',r=>r.abort());
  p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart()); await p.waitForTimeout(400);
  await p.evaluate(()=>{ S.res.gold=5000;S.res.wood=2000;S.res.stone=1000; for(const k of Object.keys(TECHS)) S.done[k]=true; techSeen=new Set(Object.keys(S.done));
    const hx=S.hall.x, hy=S.hall.y; const put=(id,dx,dy,l)=>{ const t=tileAt(S,hx+dx,hy+dy); if(t){ t.t='grass'; const w=build(S,id,hx+dx,hy+dy); if(!w&&l){ t.l=l; } } };
    for(let i=-4;i<=4;i++){ put('road',i,2); put('road',2,i); }
    put('cottage',-2,-1,1); put('cottage',-3,-1,2); put('cottage',-4,-1,3); put('manor',-2,-3,1); put('well',-1,1); put('farm',3,3,1); put('farm',4,3,2); put('farm',5,3,3);
    put('store',3,-1); put('scribe',1,-3); put('market',-3,3); put('tavern',-2,4); put('chapel',4,-2); put('stable',5,0); put('smithy',-5,2); put('barracks',-5,-2); put('armory',-6,0); put('lumber',3,5); put('mill',1,5); put('wainwright',6,2); put('keep',-1,-6);
    for(let i=0;i<60;i++) S.people.push(newPerson(S)); S.res.food=300; assign(S); hud(); center(); });
  await p.waitForTimeout(1800);
  await p.screenshot({path:__dirname+'/'+name+'_game.png'});
  if(name==='desk'){ await p.click('#zfit'); await p.waitForTimeout(300); await p.screenshot({path:__dirname+'/desk_fit.png'});
    // time 40x40 frame cost
    const ft=await p.evaluate(()=>{ const t0=performance.now(); for(let i=0;i<30;i++) draw(.016); return (performance.now()-t0)/30; }); out.push('fit-view draw ms/frame: '+ft.toFixed(1));
    await p.evaluate(()=>{ center(); }); const ft2=await p.evaluate(()=>{ const t0=performance.now(); for(let i=0;i<30;i++) draw(.016); return (performance.now()-t0)/30; }); out.push('default-view draw ms/frame: '+ft2.toFixed(1)); }
  await c.close(); }
 console.log(out.join('\n')); console.log('errors',JSON.stringify(errs)); await b.close(); })();

