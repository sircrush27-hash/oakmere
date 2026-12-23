const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
for(const [name,vp,dpr] of [['gdesk',{width:1100,height:720},2],['gphone',{width:385,height:490},2.6]]){
 const c=await b.newContext({viewport:vp,deviceScaleFactor:dpr});const p=await c.newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(name+': '+e.message));
 require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
 await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(600);
 await p.evaluate(()=>{ const put=(id,l,lv=1)=>l.forEach(([x,y])=>{ const t=tileAt(S,x,y); t.t='grass'; t.b=id; t.l=lv; }); const H=S.hall.x,Y=S.hall.y;
  put('road',[[H-2,Y+1],[H-1,Y+1],[H,Y+1],[H+1,Y+1],[H+2,Y+1],[H-1,Y],[H-1,Y-1],[H-1,Y+2],[H-1,Y+3]]); put('cottage',[[H,Y+2],[H+1,Y+2],[H-2,Y+2]],2); put('farm',[[H-4,Y-2],[H-4,Y-1],[H-4,Y]]);
  put('market',[[H+1,Y]],3); put('stable',[[H+3,Y+2]]); put('barracks',[[H+3,Y-1]]); put('armory',[[H+4,Y+1]]); put('oilpress',[[H-2,Y+3]]); put('manor',[[H+2,Y+3]],3); put('well',[[H,Y-1]]); put('tavern',[[H-2,Y]]); put('smithy',[[H+2,Y-1]]);
  S.done.knighthood=true; S.done.husbandry=true; techSeen=new Set(Object.keys(S.done)); for(let i=0;i<30;i++){ const q=newPerson(S); S.people.push(q);} assign(S); S.speed=0; hud(); center(); });
 await p.waitForTimeout(1500);await p.screenshot({path:__dirname+'/'+name+'.png'});
 await p.evaluate(()=>{cam.z=name_z=cam.z*1.8; }); await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/'+name+'_zoom.png'});
 await c.close();}
console.log('errors',JSON.stringify(errs));await b.close();})();

