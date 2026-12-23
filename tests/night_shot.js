const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const c=await b.newContext({viewport:{width:385,height:490},deviceScaleFactor:2.6});const p=await c.newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(500);
await p.evaluate(()=>{const put=(id,l,lv=1)=>l.forEach(([x,y])=>{const t=tileAt(S,x,y);t.t='grass';t.b=id;t.l=lv});const H=S.hall.x,Y=S.hall.y;
 put('road',[[H-2,Y+1],[H-1,Y+1],[H,Y+1],[H+1,Y+1],[H+2,Y+1],[H-1,Y],[H-1,Y-1]]);put('cottage',[[H,Y+2],[H+1,Y+2]],2);put('market',[[H+1,Y]],3);put('well',[[H,Y-1]]);put('tavern',[[H-2,Y]]);
 S.done.knighthood=true;S.done.castle=true;techSeen=new Set(Object.keys(S.done));put('keep',[[H+3,Y+3]]);speed=0;hud();center();
 const real=performance.now;let off=0;performance.now=()=>real.call(performance)+off;window.__setPhase=ph=>{off=ph*240000-real.call(performance)%240000;};});
for(const [n,ph] of [['day',.25],['dusk',.46],['night',.75]]){await p.evaluate(ph=>{__setPhase(ph)},ph);await p.waitForTimeout(250);await p.screenshot({path:__dirname+'/dn_'+n+'.png'});}
console.log('errors',JSON.stringify(errs));await b.close();})();

