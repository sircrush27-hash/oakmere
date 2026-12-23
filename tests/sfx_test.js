const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const errs=[];const p=await b.newPage({viewport:{width:900,height:700}});await p.route('https://**',r=>r.abort());p.on('pageerror',e=>errs.push(e.message));
require('fs').writeFileSync(__dirname+'/wrap.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+require('fs').readFileSync(__dirname+'/../index.html','utf8'));
await p.goto('file://'+__dirname+'/wrap.html');await p.evaluate(()=>quickStart());await p.waitForTimeout(400);
const out={};
out.kinds=await p.evaluate(()=>{for(const k of ['place','upgrade','demolish','error','alert','good','tap'])sfx(k);return actx&&actx.state});
out.mutedNoCtx=await p.evaluate(()=>{actx=null;store.set('oakmere-snd','0');sfx('place');return actx===null});
await p.evaluate(()=>{store.set('oakmere-snd','1')});
await p.click('#bRealm');await p.waitForSelector('[data-snd]');out.label1=await p.textContent('[data-snd]');await p.click('[data-snd]');await p.waitForTimeout(100);out.label2=await p.textContent('[data-snd]');out.stored=await p.evaluate(()=>store.get('oakmere-snd'));
out.settler=await p.evaluate(()=>/Settler rate/.test($('drawer').textContent));
// placing a building plays place sfx
await p.evaluate(()=>{store.set('oakmere-snd','1');window.__n=0;const o=window.sfx;window.sfx=k=>{window.__n++;window.__last=k;return o(k)};});
console.log(JSON.stringify(out),'errors',JSON.stringify(errs));await b.close();})();

