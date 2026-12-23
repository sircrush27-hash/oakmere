const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const p=await b.newPage({viewport:{width:900,height:700}});await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(400);
const info=await p.evaluate(()=>{const H=S.hall.x,Y=S.hall.y;const put=(id,x,y)=>{const t=tileAt(S,x,y);t.t='grass';t.b=id;t.l=1};
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const t=tileAt(S,H+dx,Y+dy);if(t&&!(dx===0&&dy===0)){t.t='grass';t.b=null}}
 put('cottage',H+3,Y+3);put('barracks',H+4,Y+4);S.done.knighthood=true;techSeen=new Set(Object.keys(S.done));speed=0;walkers.length=0;tool=null;sel=null;drawer=null;hud();
 cam.z=1;const [ix,iy]=iso(H+4,Y+4);cam.x=ix;cam.y=iy-40;
 // tap on the upper wall of the barracks: world point ~60px above its tile centre
 const sx=cv.clientWidth/2+(ix-cam.x)*cam.z,sy=cv.clientHeight/2+(iy-60-cam.y)*cam.z;
 const tilePick=pick(sx,sy),bp=pickBuilding(sx,sy);return {sx,sy,tilePick,bp,tileHas:tilePick&&tileAt(S,tilePick.x,tilePick.y).b,H,Y}});
const box=await p.evaluate(()=>{const r=cv.getBoundingClientRect();return {l:r.left,t:r.top}});
await p.mouse.click(box.l+info.sx,box.t+info.sy);await p.waitForTimeout(150);
const sel=await p.evaluate(()=>JSON.stringify(sel));
const fx=await p.evaluate(()=>{parts=[];fxAt('place',10,10);fxAt('upgrade',10,10);fxAt('demolish',10,10);const n=parts.length;for(let i=0;i<20;i++)draw(.05);return {n,after:parts.length}});
console.log(JSON.stringify({tilePick:info.tilePick,tileBuilding:info.tileHas,pickBuilding:info.bp,selectedAfterClick:sel,fx}),'errors',JSON.stringify(errs));await b.close();})();

