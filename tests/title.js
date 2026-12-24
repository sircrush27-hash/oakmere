// Phone-size browser test of the title screen, the three save slots and the guided first game.
const {chromium}=require('playwright'), fs=require('fs'); const {ok,done}=require('./check.js');
(async()=>{const b=await chromium.launch();const errs=[];
fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
const c=await b.newContext({viewport:{width:385,height:490},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await c.newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
const url='file://'+__dirname+'/wrap.html';await p.goto(url);await p.waitForTimeout(600);
const title=()=>p.textContent('#title'), up=()=>p.evaluate(()=>!document.getElementById('title').hidden);
const shot=n=>p.screenshot({path:__dirname+'/'+n+'.png'});
ok('title shows first',await up());ok('continue greyed with no saves',await p.isDisabled('[data-title=cont]'));await shot('t_title');
const d0=await p.evaluate(()=>S.day);await p.waitForTimeout(1800);ok('nothing runs or saves behind the title',await p.evaluate(()=>S.day)===d0&&await p.evaluate(()=>!localStorage.getItem('oakmere-slot-1')));
await p.tap('[data-title=new]');ok('three slots',await p.locator('[data-title^="make:"]').count()===3);await p.tap('[data-title="make:2"]');await p.waitForTimeout(300);ok('opening plays on a new game',await p.isVisible('#intro'));await p.tap('#intro [data-skip]');await p.waitForTimeout(300);
ok('tutorial starts paused',!await up()&&await p.evaluate(()=>S.tut===0&&speed===0));
const step=()=>p.evaluate(()=>S.tut), next=async()=>{await p.tap('#goal [data-tut=next]');await p.waitForTimeout(150);};
const fits=()=>p.evaluate(()=>{const g=document.getElementById('goal').getBoundingClientRect(),f=document.getElementById('foot').getBoundingClientRect();const m=document.getElementById('menu');const foot=m.hidden&&document.getElementById('info').hidden?innerHeight:f.top;return g.bottom<=foot});
let allFit=true;
for(let i=0;i<3;i++){allFit=allFit&&await fits();await next();}
ok('at the farm step',await step()===3);
const seen=()=>p.evaluate(()=>[...document.querySelectorAll('#goal .thead b, #goal .tdo')].map(e=>e.offsetParent&&e.getBoundingClientRect().height>0?e.textContent:''));
const s1=await seen();ok('title and instruction are really on screen',/Build a farm/.test(s1[0])&&/Tap Build/.test(s1[1]),JSON.stringify(s1));await shot('t_farm1');
// build each thing with real taps, following the highlight
const build=async(id)=>{for(let k=0;k<4;k++){const q=await p.evaluate(()=>{const e=document.querySelector('.tut-hi');return e?(e.id?'#'+e.id:e.dataset.cat?`#tabs [data-cat=${e.dataset.cat}]`:`#tray [data-id=${e.dataset.id}]`):''});if(!q)break;await p.tap(q);await p.waitForTimeout(120);allFit=allFit&&await fits();}
 if(id==='farm')await shot('t_farm2');
 const pos=await p.evaluate(()=>{const [sx,sy]=toScreen(tutSpot.x,tutSpot.y),r=cv.getBoundingClientRect();return [r.left+sx,r.top+sy]});
 ok(id+': glowing tile is not covered',await p.evaluate(([x,y])=>document.elementFromPoint(x,y)===cv,pos),pos);
 await p.touchscreen.tap(pos[0],pos[1]);await p.waitForTimeout(200);await p.touchscreen.tap(pos[0],pos[1]);await p.waitForTimeout(300);ok(id+' built by following the steps',await p.evaluate(id=>count(S,id)===1,id));};
await build('farm');await build('lumber');await build('cottage');await build('well');
ok('at the people step',await step()===7);await next();await build('scribe');
ok('at let time run',await step()===9);ok('cannot skip ahead yet',!await p.$('#goal [data-tut=next]'));
await p.tap('#bSpd');await p.tap('#bSpd');await p.tap('#bSpd');await p.waitForFunction(()=>document.querySelector('#goal [data-tut=next]'),null,{timeout:60000});await next();
ok('at research',await step()===10);await p.tap('#bTech');await p.waitForTimeout(300);await shot('t_tech');await p.tap('[data-tech=masonry]');await p.waitForTimeout(200);ok('research started',await p.evaluate(()=>S.rs&&S.rs.id==='masonry'));
await p.tap('#bTech');await p.waitForTimeout(200);await next();ok('at waiting',await step()===11);
await p.waitForFunction(()=>!document.getElementById('splash').hidden,null,{timeout:60000});await p.waitForTimeout(900);await p.tap('#spOk');await next();await next();
ok('at raid practice',await step()===13);const before=await p.evaluate(()=>[S.res.gold,S.raids,S.tributes||0]);ok('pick before next',!await p.$('#goal [data-tut=next]'));await p.tap('[data-pick=Tribute]');await p.waitForTimeout(150);allFit=allFit&&await fits();await shot('t_raid');
ok('practice explains and costs nothing',/buys them off/.test(await p.textContent('#goal'))&&await p.evaluate(([g,r,t])=>!S.pending&&S.raids===r&&(S.tributes||0)===t,before));
await next();await next();await next();ok('tutorial finishes',await p.evaluate(()=>S.tut===undefined));ok('normal goal bar returns',/Next:|Show me/.test(await p.textContent('#goal')));ok('tutorial card never ran under the bottom menu',allFit);
// saves
await p.tap('#bNew');await p.evaluate(()=>document.querySelector('[data-quit]').scrollIntoView());await p.tap('[data-quit]');await p.waitForTimeout(200);ok('back at title',await up());
await p.tap('[data-title=cont]');ok('only the used slot can load',await p.isDisabled('[data-title="load:1"]')&&!await p.isDisabled('[data-title="load:2"]'));await shot('t_slots');
const saved=await p.evaluate(()=>readSlot(2).day);await p.tap('[data-title="load:2"]');await p.waitForTimeout(300);ok('continue restores',await p.evaluate(d=>S.day>=d&&slot===2&&count(S,'farm')===1,saved));
await p.evaluate(()=>quitToTitle());await p.tap('[data-title=new]');await p.tap('[data-title="make:2"]');ok('used slot asks before erasing',/Tap again to erase slot 2/.test(await title())&&await p.evaluate(()=>count(readSlot(2),'farm')===1));
await p.tap('[data-title="make:2"]');await p.tap('#intro [data-skip]');await p.waitForTimeout(200);ok('second tap starts over',await p.evaluate(()=>count(S,'farm')===0&&S.tut===0));
await p.tap('#goal [data-tut=skip]');ok('skip works',await p.evaluate(()=>S.tut===undefined&&speed===1));
// half-finished tutorial and the old single save
await p.evaluate(()=>{quitToTitle();newVillage(3);S.tut=5;dirty=true;flush();});await p.reload();await p.waitForTimeout(400);await p.tap('[data-title=cont]');await p.tap('[data-title="load:3"]');ok('tutorial resumes where left',await step()===5);
await p.evaluate(()=>{const s=newGame(5);s.day=77;localStorage.clear();localStorage.setItem('oakmere-v2',JSON.stringify(s));});await p.reload();await p.waitForTimeout(400);
await p.tap('[data-title=cont]');ok('old save appears in slot 1',!await p.isDisabled('[data-title="load:1"]'));await p.tap('[data-title="load:1"]');ok('old save intact',await p.evaluate(()=>S.day>=77&&S.seed===5));
ok('no page errors',!errs.length,errs.join(';'));done();await b.close();})();
