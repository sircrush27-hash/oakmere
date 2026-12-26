// Automated steward: plays the game the way a sensible person might, to test balance.
const fs=require('fs');
const src=fs.readFileSync(__dirname+'/sim.js','utf8');
eval(src+`
function spot(s,id){ const N=s.size,H=s.hall; let best=null,bs=-1e9;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const w=whyNot(s,id,x,y); if(w&&!w.startsWith('Not enough'))continue;
    let sc=-Math.hypot(x-H.x,y-H.y)*1.0; const a=around(s,x,y);
    if(id==='farm'&&a.some(t=>t.t==='water')) sc+=6;
    if(id==='lumber') sc+=3*a.filter(t=>t.t==='forest').length;
    if(id==='quarry') sc+=2*a.filter(t=>t.t==='rock').length;
    if(id==='well'||id==='cottage'||id==='manor'){ if(a.some(t=>t.t==='water')) sc+=1.5; }
    if(sc>bs){bs=sc;best=[x,y];} } return best; }
function play(seed,gen,opts={}){
  const s=newGame(seed,gen); const at={}, maxDays=opts.maxDays||14000; let events={win:0,loss:0,rats:0,riot:0,death:0};
  const log=[]; const want=[];
  for(let d=0;d<maxDays && !s.won && !s.abandoned;d++){
    const r=report(s), n=k=>r.n[k]||0, lm=k=>r.lm[k]||0;
    want.length=0; const si=seasonIdx(s);
    const perFarm=2.4*1.25*(s.done.rotation?1.3:1)*(n('mill')?1.25:1)*.78*.9;
    const demand=r.pop*.12*1.08+s.horses*.12*.7;
    if(n('farm')*perFarm < demand*1.2+1.5) want.push('farm');
    if(r.out.water < r.drink*1.4+.3) want.push('well');
    if(n('lumber')<2+Math.floor(r.pop/35)) want.push('lumber');
    if(r.housing-r.pop<4 && r.rate<.2) want.push(s.done.architecture?'manor':'cottage');
    if(n('scribe')<(r.pop>25?2:1)) want.push('scribe');
    if(r.cap < r.pop*11+600 && n('store')<30) want.push('store');
    if(s.done.pressing && r.lamp>0 && n('oilpress')*2*1.2 < r.lamp*1.8+.3) want.push('oilpress');
    if(s.done.masonry&&n('quarry')<2+Math.floor(r.pop/300)) want.push('quarry');
    if(s.done.trade && r.mcap < r.spend*1.1+20) want.push('market');
    if(s.done.husbandry && r.pop>=15 && r.horseCap < r.pop*.45) want.push('stable');
    if(s.done.wheelwright && n('wainwright')<2 && r.pop>60) want.push('wainwright');
    if(s.done.herbalism&&r.cover<1&&r.pop>=40&&n('apothecary')<1+Math.floor(r.pop/180)) want.push('apothecary');
    if(s.done.masonry&&!n('chapel')&&r.pop>40) want.push('chapel');
    if(s.done.brewing&&n('tavern')<1+Math.floor(r.pop/150)) want.push('tavern');
    if(s.done.iron&&!n('smithy')) want.push('smithy');
    if(s.done.milling&&!n('mill')) want.push('mill');
    if(s.done.knighthood && (s.pending||s.day>120) && r.knights<6*n('barracks')) {} 
    if(s.done.knighthood && n('barracks')<1 && (s.day>100)) want.push('barracks');
    const need = s.pending? s.pending.str*1.3 : (s.day>150? (1.8+s.day/55+r.pop/80)*1.35 :0);
    if(s.done.knighthood && r.defense<need && r.knights>=8*n('barracks') && n('barracks')<2) want.push('barracks');
    if(s.done.armaments && n('armory')<1 && r.knights>=3) want.push('armory');
    if(s.done.armaments && n('armory')<1+Math.floor(r.knights/20) && r.knights>=3) want.push('armory');
    if(s.done.trade && r.pop>=90 && n('market')<2) want.push('market');
    if(s.done.castle&&!n('keep')) want.push('keep');
    // idle workers with nothing in the queue: add a workplace
    const freeGrass=s.tiles.filter(t=>t.t==='grass'&&!t.b).length;
    if(r.unemp>=3 && r.rate>.08 && freeGrass>25){ const cand=[['market',r.mcap<r.spend*2.2],['tavern',n('tavern')<6],['scribe',n('scribe')<4],['quarry',n('quarry')<4],['smithy',n('smithy')<2],['barracks',n('barracks')<2],['stable',r.horseCap<r.pop*.6],['lumber',n('lumber')<8],['farm',n('farm')*perFarm<demand*1.6]]; for(const [id,ok] of cand) if(ok&&unlocked(s,id)){ want.push(id); break; } }
    for(const id of want){ const p=spot(s,id); if(p&&!build(s,id,...p)){ at[id]??=d; break; } }
    for(const t in TECHS) if(research(s,t)) at['tech:'+t]=d;
    if(!opts.noWorks&&s.done.masonry){ const next=Object.keys(WORKS).filter(k=>workLv(s,k)<STAGES.length).sort((a,b)=>workLv(s,a)-workLv(s,b))[0];
      if(next&&!s.wk){ const c=STAGES[workLv(s,next)]; if(s.people.length>=c.pop){ if(s.res.stone<c.stone&&s.res.gold>=c.gold+Math.ceil(c.stone-s.res.stone)*STONE_PRICE) buyStone(s,Math.ceil(c.stone-s.res.stone)); if(startWork(s,next)) at['work:'+next+workLv(s,next)]=d; } } }
    if(s.done.husbandry && r.pop>=15 && s.horses<Math.min(r.horseCap,r.pop*.4) && s.res.gold>CONFIG.horseBuy*3+60) buyHorse(s,2);
    // upgrades with spare gold
    if(s.res.gold>(r.housing-r.pop<6?250:500)){ const order=(r.housing-r.pop<6?['manor','cottage']:[]).concat(['market','farm','cottage','manor','lumber','store','scribe','oilpress','stable','tavern','quarry','smithy','barracks','armory','well','apothecary','chapel','mill']);
      outer: for(const lvl of [1,2,3,4]) for(const id of order){ for(let i=0;i<s.tiles.length;i++){ const t=s.tiles[i]; if(t.b===id&&t.l===lvl&&!upgradeWhy(s,t)){ upgrade(s,i%s.size,(i/s.size)|0); at['up:'+id+lvl]??=d; break outer; } } } }
    const before=s.log.length? s.log[0].seq:0;
    step(s);
    for(const k in s.res) if(!Number.isFinite(s.res[k])) throw new Error('bad '+k+' day '+s.day);
    for(const e of s.log){ if(e.seq<=before) break; if(e.kind==='win')events.win++; if(e.kind==='loss')events.loss++; if(e.kind==='rats')events.rats++; if(e.kind==='riot')events.riot++; if(e.kind==='death')events.death++; }
    if(d%(opts.every||500)===0) log.push([s.day,season(s)[0],s.people.length,Math.round(r.happy),'jobs '+r.employed+'/'+r.labor,'unemp '+(r.rate*100).toFixed(0)+'%','au '+Math.round(s.res.gold),'fd '+Math.round(s.res.food),'wa '+Math.round(s.res.water),'oil '+Math.round(s.res.oil),'hs '+s.horses,'kn '+r.knights,'def '+r.defense.toFixed(0),'crime '+Math.round(s.crime)].join(' | '));
  }
  return {s,at,log,events};
}
module_exports={play};
const configs=JSON.parse(process.env.CASES||'[[1234,{}],[99,{"water":25,"mountain":5,"forest":10}],[5,{"water":0,"mountain":20,"forest":30}]]');
for(const [seed,gen] of configs){
  const t0=Date.now(); const {s,at,log,events}=play(seed,gen,{every:+process.env.EVERY||800});
  const rr=report(s); console.log('barracks',s.tiles.filter(t=>t.b==='barracks').map(t=>t.l),'knights',rr.knights,'armed',rr.armed,'def',rr.defense.toFixed(0));console.log('seed',seed,JSON.stringify(gen),'-> won',s.won,'abandoned',!!s.abandoned,'stage',s.stage||0,'day',s.day,'pop',s.people.length,'(@1x '+(s.day*1.5/60).toFixed(0)+' min)','events',JSON.stringify(events),'ms',Date.now()-t0);
  if(process.env.VERBOSE) console.log(log.join('\\n'));
  if(!s.won){ const r=report(s); console.log(' DIAG tech',Object.keys(s.done).length+'/'+Object.keys(TECHS).length,'missing',Object.keys(TECHS).filter(k=>!s.done[k]).join(','),'| res',JSON.stringify(Object.fromEntries(Object.entries(s.res).map(([k,v])=>[k,Math.round(v)]))),'| n',JSON.stringify(r.n),'| keepwhy',whyNot(s,'keep',s.hall.x+1,s.hall.y+1),'| spot',JSON.stringify(spot(s,'keep')),'| freegrass',s.tiles.filter(t=>t.t==='grass'&&!t.b).length,'cap',r.cap); }
  if(process.env.AT) console.log(JSON.stringify(at));
}
`);

