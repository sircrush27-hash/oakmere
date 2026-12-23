// Phone-size smoke test: the page must boot, tick, and accept a tap without errors.
const {chromium}=require('playwright'), fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const p=await b.newPage({viewport:{width:385,height:490},hasTouch:true,isMobile:true});await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(500);
await p.click('[data-speed="0"]');await p.click('#bSpd');await p.waitForTimeout(3500);
const day=await p.evaluate(()=>S.day);await p.click('#bTech');await p.click('#bTech');await p.click('#bRealm');await p.click('#bRealm');await p.touchscreen.tap(190,300);
const frames=await p.evaluate(()=>{speed=0;return [0,2].map(f=>buildingSprite('hall',{v:.3},1,f).toDataURL()+buildingSprite('well',{v:.3},1,f).toDataURL())});
let bad=0;const chk=(n,c)=>{if(!c){bad++;console.log('FAIL',n);}};
chk('days pass',day>0);chk('hall and well animate',frames[0]!==frames[1]);chk('no page errors: '+errs.join(';'),!errs.length);
console.log(bad?bad+' smoke failures':'smoke ok');process.exitCode=bad?1:0;await b.close();})();
