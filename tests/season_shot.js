// Screenshots of every building in autumn and winter, by day and by night, in the real game. Also times the night layer.
const {chromium}=require('playwright'), fs=require('fs'); const {ok,done}=require('./check.js');
(async()=>{const b=await chromium.launch();const errs=[];
fs.writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+fs.readFileSync(__dirname+'/../index.html','utf8'));
const p=await (await b.newContext({viewport:{width:385,height:490},deviceScaleFactor:2,isMobile:true,hasTouch:true})).newPage();await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(400);
await p.evaluate(()=>{const H=S.hall.x,Y=S.hall.y;const ids=['cottage','cottage','manor','well','farm','lumber','quarry','store','oilpress','mill','scribe','market','chapel','tavern','smithy','stable','wainwright','barracks','armory','keep'];
 for(let y=Y-4;y<=Y+4;y++)for(let x=H-4;x<=H+4;x++){const t=tileAt(S,x,y);if(t.b!=='hall'){t.t='grass';t.b=null;}}
 let i=0;for(let y=Y-3;y<=Y+3;y+=2)for(let x=H-4;x<=H+4;x+=2){if(x===H&&y===Y)continue;const t=tileAt(S,x,y);if(t.b)continue;if(i<ids.length){t.b=ids[i++];t.l=1;}}
 for(let x=H-4;x<=H+4;x++)tileAt(S,x,Y+4).t='forest';
 speed=0;for(const k in EVENT_RULES)S.last[k]=1e6;document.getElementById('hudtop').style.display='none';document.getElementById('foot').style.display='none';document.getElementById('log').style.display='none';document.getElementById('zoom').style.display='none';cam.z=.42;const [ix,iy]=iso(H,Y);cam.x=ix;cam.y=iy;
 window.__now=performance.now.bind(performance);window.__phase=ph=>{const off=ph*240000-window.__now()%240000;performance.now=()=>window.__now()+off;};});
for(const [name,si] of [['autumn',2],['winter',3]]){for(const [when,ph] of [['day',.25],['night',.75]]){await p.evaluate(([si,ph])=>{S.day=si*CONFIG.seasonDays+5;S.weather=null;S.res.oil=50;__phase(ph);},[si,ph]);await p.waitForTimeout(500);await p.screenshot({path:__dirname+'/s_'+name+'_'+when+'.png'});}}
const lum=()=>p.evaluate(()=>{draw(.016);const d=g.getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>225&&d[i+1]>180&&d[i+2]<170)n++;return n});
const lit=await lum();await p.evaluate(()=>{S.res.oil=0;for(let i=0;i<40;i++)S.people.push(newPerson(S));});const dark=await lum();await p.evaluate(()=>{S.res.oil=50;__phase(.25)});const noon=await p.evaluate(()=>lightLevel());
ok('windows glow at night',lit>500,lit);ok('no lamp oil, windows go dim',dark<lit*.5,dark+' vs '+lit);ok('no glow at noon',noon===0,noon);
await p.evaluate(()=>{__phase(.75);store.set('oakmere-dn','0')});ok('night light switch turns glow off too',await p.evaluate(()=>lightLevel()===0));await p.evaluate(()=>store.set('oakmere-dn','1'));
const t=await p.evaluate(()=>{fit();const run=ph=>{__phase(ph);draw(.016);let a=window.__now();for(let i=0;i<40;i++)draw(.016);g.getImageData(0,0,1,1);return (window.__now()-a)/40};return {day:+run(.25).toFixed(1),night:+run(.75).toFixed(1)}});
console.log('whole-map draw ms per frame',JSON.stringify(t));ok('no page errors',!errs.length,errs.join(';'));done();await b.close();})();
