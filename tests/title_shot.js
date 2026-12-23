const {chromium}=require('playwright'), fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
for(const [n,vp] of [['phone',{width:385,height:490}],['tall',{width:385,height:700}],['wide',{width:1100,height:720}]]){const p=await (await b.newContext({viewport:vp,deviceScaleFactor:2})).newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+__dirname+'/wrap.html');await p.waitForTimeout(700);await p.screenshot({path:__dirname+'/ts_'+n+'.png'});
 if(n==='phone'){await p.evaluate(()=>{newVillage(1,false);quitToTitle();showTitle('new',1)});await p.waitForTimeout(200);await p.screenshot({path:__dirname+'/ts_slots.png'});}}
console.log('errors',JSON.stringify(errs));await b.close();})();
