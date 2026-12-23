// Phone-size browser test of the great works panel.
const {chromium}=require('playwright'), fs=require('fs'); const {ok,done}=require('./check.js');
(async()=>{const b=await chromium.launch();const errs=[];
fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
const c=await b.newContext({viewport:{width:385,height:490},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await c.newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(400);
await p.evaluate(()=>{const put=(id,x,y)=>{const t=tileAt(S,x,y);t.t='grass';t.b=id;t.l=1};const H=S.hall.x,Y=S.hall.y;put('market',H+2,Y);for(let i=-3;i<=3;i++){put('cottage',H+i,Y-3);put('store',H+i,Y+3);}
 S.done.masonry=true;S.done.trade=true;techSeen=seenNow();for(let i=0;i<200;i++)S.people.push(newPerson(S));Object.assign(S.res,{gold:9000,stone:100,food:900,water:900,wood:900});for(const k in EVENT_RULES)S.last[k]=1e6;S.day=200;speed=0;assign(S);hud();});
await p.tap('#bTech');await p.waitForTimeout(300);ok('works section shown first for a big village',await p.evaluate(()=>document.querySelector('#drawer h3').textContent==='Great works'));
ok('short of stone is explained',/Not enough stone/.test(await p.textContent('[data-work=walls]')));ok('button disabled',await p.isDisabled('[data-work=walls]'));
await p.tap('[data-stone="500"]');await p.waitForTimeout(200);ok('bought stone',await p.evaluate(()=>S.res.stone===600&&S.res.gold===7500));ok('totals shown beside the buy buttons',/7500 gold, 600 stone/.test(await p.textContent('#drawer')));await p.screenshot({path:__dirname+'/works_panel.png'});
ok('no sideways overflow',await p.evaluate(()=>{const d=document.getElementById('drawer');return d.scrollWidth<=d.clientWidth+1}));
await p.tap('[data-work=walls]');await p.waitForTimeout(200);ok('work begins',await p.evaluate(()=>S.wk&&S.wk.id==='walls'&&S.res.gold===4500));ok('shows days left',/60 days left/.test(await p.textContent('[data-work=walls]')));
await p.tap('#bTech');await p.evaluate(()=>{S.wk.left=1;speed=10;});await p.waitForFunction(()=>!document.getElementById('splash').hidden,null,{timeout:8000});await p.waitForTimeout(900);
ok('completion card pauses',await p.evaluate(()=>speed===0)&&/Stage 1 of 3/.test(await p.textContent('#splash')));await p.screenshot({path:__dirname+'/works_done.png'});await p.tap('#spOk');ok('closes and resumes',await p.evaluate(()=>speed===10&&document.getElementById('splash').hidden));
await p.evaluate(()=>{speed=0;flush()});await p.reload();await p.evaluate(()=>quickStart());await p.waitForTimeout(600);ok('progress saved, no repeat card',await p.evaluate(()=>S.works.walls===1&&document.getElementById('splash').hidden));
ok('no page errors',!errs.length,errs.join(';'));done();await b.close();})();
