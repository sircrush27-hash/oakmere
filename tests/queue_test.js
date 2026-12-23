const {chromium,devices}=require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const errs=[]; const out=[];
 fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
 for (const [name,ctxOpts] of [['desk',{viewport:{width:1100,height:720}}],['phone',{...devices['iPhone 13']}]]) {
  const c=await b.newContext(ctxOpts); const p=await c.newPage(); await p.route('https://**',r=>r.abort());
  p.on('pageerror',e=>errs.push(name+': '+e.message));
  await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart()); await p.waitForTimeout(400);
  out.push(name+' start tip: '+(await p.innerText('#goal')).replace(/\n/g,' | '));
  await p.screenshot({path:__dirname+'/q_'+name+'_start.png'});
  // set up: gates met, knowledge available, then research masonry through the UI
  await p.evaluate(()=>{ S.res.gold=900;S.res.know=300;S.res.wood=500; const hx=S.hall.x,hy=S.hall.y; build(S,'lumber',hx+3,hy); S.tiles[(hy)*S.size+hx+3].b='lumber'; hud(); });
  const why=await p.evaluate(()=>researchWhy(S,'masonry')); out.push(name+' masonry why: '+JSON.stringify(why));
  if(name==='desk'){ await p.click('#bTech'); await p.waitForTimeout(200); await p.click('[data-tech=masonry]'); await p.waitForTimeout(200);
    out.push('rs after click: '+JSON.stringify(await p.evaluate(()=>S.rs)));
    out.push('second research blocked: '+await p.evaluate(()=>researchWhy(S,'rotation')));
    await p.screenshot({path:__dirname+'/q_tech.png'});
    await p.click('#bTech');
    // fast-forward to completion
    await p.evaluate(()=>{ S.rs.left=.5; for(let i=0;i<3;i++){ step(S); } afterTick(); hud(); }); await p.waitForTimeout(700);
    out.push('splash visible: '+await p.evaluate(()=>!document.getElementById('splash').hidden)+' speed paused: '+await p.evaluate(()=>speed));
    await p.screenshot({path:__dirname+'/q_splash.png'});
    await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    out.push('after close: splash hidden '+await p.evaluate(()=>document.getElementById('splash').hidden)+' speed '+await p.evaluate(()=>speed)+' done.masonry '+await p.evaluate(()=>S.done.masonry));
    // Show me button
    const t=await p.innerText('#goal'); out.push('tip: '+t.replace(/\n/g,' | ')); if(await p.$('#goal [data-go]')){ await p.click('#goal [data-go]'); await p.waitForTimeout(200); out.push('after Show me: tool='+await p.evaluate(()=>tool)+' drawer='+await p.evaluate(()=>drawer)+' menuOpen='+await p.evaluate(()=>menuOpen)); }
  } else { await p.evaluate(()=>{ for(let i=0;i<40;i++) S.people.push(newPerson(S)); assign(S); hud(); S.rs={id:'masonry',left:9,total:24}; hud(); }); await p.waitForTimeout(300); await p.screenshot({path:__dirname+'/q_phone.png'}); }
  await c.close(); }
 console.log(out.join('\n')); console.log('errors',JSON.stringify(errs)); await b.close(); })();

