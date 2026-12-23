const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];const p=await b.newPage({viewport:{width:900,height:700}});await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(500);
const r=await p.evaluate(()=>{
 const put=(id,l,lv=1)=>l.forEach(([x,y])=>{const t=tileAt(S,x,y);t.t='grass';t.b=id;t.l=lv;});const H=S.hall.x,Y=S.hall.y;
 put('road',[[H-2,Y+1],[H-1,Y+1],[H,Y+1],[H+1,Y+1],[H+2,Y+1],[H-1,Y],[H-1,Y-1],[H-1,Y+2]]);put('cottage',[[H,Y+2],[H+1,Y+2],[H-2,Y+2],[H+2,Y+2],[H+3,Y+2]],2);put('farm',[[H-4,Y-2],[H-4,Y-1],[H-4,Y]]);put('market',[[H+1,Y]],3);put('well',[[H,Y-1]]);put('tavern',[[H-2,Y]]);put('smithy',[[H+2,Y-1]]);put('barracks',[[H+3,Y-1]]);put('lumber',[[H+4,Y+2]]);
 S.done.knighthood=true;techSeen=new Set(Object.keys(S.done));for(let i=0;i<60;i++){S.people.push(newPerson(S));}assign(S);index();speed=0;
 let viol=0,steps=0,bad=new Set(),moves=0,stuck=0;const prev=new Map();
 const blocked=t=>!t||(t.t==='water'&&t.b!=='road')||(t.b&&t.b!=='road')||t.t==='rock';
 for(let i=0;i<4000;i++){moveWalkers(.1);for(const w of walkers){const t=tileAt(S,Math.round(w.x),Math.round(w.y));steps++;if(blocked(t)){viol++;bad.add(w.pid);(window.__v=window.__v||[]).length<4&&window.__v.push({pid:w.pid,x:w.x,y:w.y,t:t&&t.t,b:t&&t.b,path:JSON.stringify(w.path),to:w.to});} const k=w.x.toFixed(2)+w.y.toFixed(2);if(prev.get(w.pid)!==k)moves++;prev.set(w.pid,k);}}
 return {v:window.__v,walkers:walkers.length,steps,viol,badWalkers:bad.size,movedFrac:+(moves/steps).toFixed(2)};});
console.log(JSON.stringify(r),'errors',JSON.stringify(errs));await b.close();})();

