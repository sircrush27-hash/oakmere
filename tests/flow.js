const {chromium,devices}=require('playwright');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out=[];
  const c=await b.newContext({viewport:{width:1100,height:720}}); const p=await c.newPage(); await p.route('https://**',r=>r.abort());
  p.on('pageerror',e=>errs.push(e.message));
  require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
  await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart()); await p.waitForTimeout(500);
  // upgrade flow: give resources + masonry, place a farm by code, click it, press Upgrade
  await p.evaluate(()=>{ S.res.gold=2000;S.res.wood=500;S.res.stone=300; S.done.masonry=true; techSeen=new Set(Object.keys(S.done)); build(S,'farm',S.hall.x-3,S.hall.y); hud(); });
  const pos=await p.evaluate(()=>{ const [sx,sy]=toScreen(S.hall.x-3,S.hall.y); const r=cv.getBoundingClientRect(); return [r.left+sx,r.top+sy]; });
  await p.mouse.click(pos[0],pos[1]-6); await p.waitForTimeout(150);
  out.push('selected: '+JSON.stringify(await p.evaluate(()=>sel))); out.push('info has Upgrade: '+(await p.innerHTML('#info')).includes('Upgrade to level 2'));
  await p.click('#info [data-act=upgrade]'); out.push('farm level now: '+await p.evaluate(()=>tileAt(S,S.hall.x-3,S.hall.y).l));
  // person inspect
  await p.evaluate(()=>{ for(let i=0;i<12;i++) S.people.push(newPerson(S)); assign(S); hud(); }); await p.waitForTimeout(800);
  const wp=await p.evaluate(()=>{ const w=walkers[0]; if(!w) return null; const [sx,sy]=toScreen(w.x,w.y); const r=cv.getBoundingClientRect(); return [r.left+sx,r.top+sy-5]; });
  if(wp){ await p.mouse.click(wp[0],wp[1]); out.push('person selected: '+JSON.stringify(await p.evaluate(()=>sel))+' | '+(await p.innerText('#info')).slice(0,80)); }
  // zoom + fit
  const z0=await p.evaluate(()=>cam.z); await p.click('#zout'); await p.click('#zout'); await p.click('#zout'); const z1=await p.evaluate(()=>cam.z); await p.click('#zfit'); const z2=await p.evaluate(()=>cam.z); out.push('zoom '+z0.toFixed(2)+' -> '+z1.toFixed(2)+' -> fit '+z2.toFixed(2));
  await p.screenshot({path:__dirname+'/fit.png'});
  // new map with sliders
  await p.click('#bNew'); await p.evaluate(()=>{ for(const [id,v] of [['gw',30],['gm',20],['gf',10]]){ const el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); } });
  await p.click('[data-size=Medium]'); await p.fill('#gseed','4242'); await p.click('[data-gen]'); out.push('first tap label: '+await p.innerText('[data-gen]')); await p.click('[data-gen]');
  out.push(await p.evaluate(()=>{ const c={}; S.tiles.forEach(t=>c[t.t]=(c[t.t]||0)+1); const n=S.tiles.length; return 'new map size '+S.size+' seed '+S.seed+' water '+(c.water/n*100).toFixed(0)+'% rock '+(c.rock/n*100).toFixed(0)+'% forest '+(c.forest/n*100).toFixed(0)+'%'; }));
  await p.screenshot({path:__dirname+'/newmap2.png'});
  // speed test: 10x for 6 seconds
  await p.click('[data-speed="10"]'); await p.waitForTimeout(6000); out.push('after 6s at 10x: day '+await p.evaluate(()=>S.day)+' pop '+await p.evaluate(()=>S.people.length));
  await p.reload();await p.evaluate(()=>quickStart()); await p.waitForTimeout(500); out.push('after reload day '+await p.evaluate(()=>S.day)+' (saved)');
  console.log(out.join('\n')); console.log('errors',JSON.stringify(errs)); await b.close(); })();

