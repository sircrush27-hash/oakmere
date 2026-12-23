const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:385,height:490}});await p.route('https://**',r=>r.abort());
require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const T=f=>{const t=performance.now();f();return performance.now()-t};
 const out={}; out.spritesBefore=SPR.size; out.first=T(()=>draw(.016)); out.second=T(()=>{for(let i=0;i<20;i++)draw(.016)})/20;
 fit(); out.fitFirst=T(()=>draw(.016)); out.fitWarm=T(()=>{for(let i=0;i<20;i++)draw(.016)})/20; center(); out.defWarm=T(()=>{for(let i=0;i<20;i++)draw(.016)})/20; out.sprites=SPR.size; return out;});
console.log(JSON.stringify(r));await b.close();})();

