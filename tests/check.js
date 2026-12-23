// Tests that can FAIL: each rule is asserted, and the exit code is 1 if any breaks.
const fs=require('fs'), path=require('path'), dir=path.join(__dirname,'..','src');
let fails=0, total=0; const ok=(name,cond,extra)=>{ total++; if(!cond){ fails++; console.log('FAIL',name,extra??''); } };
eval(fs.readFileSync(dir+'/sim.js','utf8')+`
const fresh=(seed=1234)=>{const s=newGame(seed);s.res.gold=5000;s.res.wood=2000;s.res.stone=1000;return s;};
const spotFor=(s,id,n=0)=>{let k=0;for(let y=0;y<s.size;y++)for(let x=0;x<s.size;x++)if(!whyNot(s,id,x,y)){if(k++===n)return[x,y];}};
// stable build/demolish must not mint horses
{const s=fresh();s.done.husbandry=true;build(s,'stable',...spotFor(s,'stable'));const h=s.horses;for(let i=0;i<6;i++){const p=spotFor(s,'stable');build(s,'stable',...p);demolish(s,...p);}ok('stable cycling adds no horses',s.horses===h,h+' -> '+s.horses);}
// demolish never refunds more than was paid
{const s=fresh();const b={...s.res};const p=spotFor(s,'cottage');build(s,'cottage',...p);demolish(s,...p);for(const k in b)ok('no profit from demolish '+k,s.res[k]<=b[k]);}
// raid choices
const raid=(type,str,extra={})=>{const s=fresh();for(let i=0;i<40;i++)s.people.push(newPerson(s));for(let i=0;i<8;i++)build(s,'cottage',...spotFor(s,'cottage'));assign(s);Object.assign(s.res,{gold:1000,food:400,wood:200});s.day=200;for(const k in EVENT_RULES)s.last[k]=206;s.pending={type,day:206,str,eta:6,...extra};return s;};
for(const type of ['orcs','invasion']){
  {const s=raid(type,10),g=tributeCost(s),f=s.res.food,w=s.res.wood,n=s.people.length;ok(type+' tribute accepted',answerRaid(s,'tribute')===''&&!s.pending);ok(type+' tribute costs only gold',s.res.gold===1000-g&&s.res.food===f&&s.res.wood===w&&s.people.length===n,g);s.pending={type,day:300,str:10,eta:6};ok(type+' tribute gets dearer',tributeCost({...s,res:{...s.res,gold:1000}})>g);}
  {const s=raid(type,10);s.res.gold=1;ok(type+' unaffordable tribute refused',answerRaid(s,'tribute')==='Not enough gold'&&s.pending&&s.res.gold===1);}
  {const s=raid(type,50);s.raids=1;answerRaid(s,'hide');const n=s.people.length,b=s.tiles.filter(t=>t.b).length;s.day=206;threats(s,report(s));ok(type+' hiding: resolves',!s.pending);ok(type+' hiding: nobody dies, gold safe',s.people.length===n&&s.res.gold===1000,s.people.length+'/'+n+' '+s.res.gold);ok(type+' hiding: stores taken and one building burned',s.res.food<400&&s.res.wood<200&&s.tiles.filter(t=>t.b).length===b-1);}
}
{const s=raid('orcs',5);s.raids=0;answerRaid(s,'hide');const b=s.tiles.filter(t=>t.b).length;s.day=206;threats(s,report(s));ok('first orc raid never burns a hider',s.tiles.filter(t=>t.b).length===b&&s.res.food===320,s.res.food);}
{const s=raid('orcs',.01);s.tributes=2;s.people.length=10;s.day=206;threats(s,report(s));ok('winning a fight lowers the next price',s.tributes===1,s.tributes);}
// losing and recovering
const run=(s,stop,max=900)=>{let d=0;for(;d<max&&!stop(s);d++){for(const k in EVENT_RULES)s.last[k]=s.day;s.weather=null;step(s);}return d;};
{const s=fresh();s.res.food=0;ok('starving village pays no tax',report(s).tax===0&&report(s).commerce===0);s.res.food=50;ok('fed village pays tax',report(s).tax>0);}
{const s=newGame(7);run(s,s=>s.stage===1);const a=s.collapse,d1=s.day;ok('first warning after 15 bad days',s.stage===1&&a===15,a);run(s,s=>s.stage===2);ok('last warning at 60',s.collapse===60&&!s.abandoned,s.collapse);run(s,s=>s.abandoned);ok('abandoned at 90, not before',s.abandoned&&s.collapse===90,s.collapse);ok('at least 75 days between first warning and the end',s.day-d1>=75,s.day-d1);const day=s.day,g=s.res.gold;ok('abandoned village stops',step(s)==='lost'&&s.day===day&&s.res.gold===g);ok('no aid after the end',sendAid(s)==='Too late');}
for(const seed of [1,7,11])for(const stage of [1,2]){const s=newGame(seed);run(s,s=>s.stage===stage);s.res.gold=0;s.res.wood=0;ok('aid accepted',sendAid(s)==='');ok('aid cannot repeat',sendAid(s)!=='');for(const id of ['farm','farm','well']){const p=spotFor(s,id);if(p)build(s,id,...p);}run(s,s=>!s.stage||s.abandoned,400);ok('broke village recovers from stage '+stage+' seed '+seed,!s.stage&&!s.abandoned,s.collapse+' pop '+s.people.length+' food '+Math.round(s.res.food));}
{const s=newGame(1);ok('healthy village cannot ask for aid',sendAid(s)==='The village is not in danger');}
// great works
{const s=fresh();ok('works need masonry',workWhy(s,'walls')==='Research Masonry first');s.done.masonry=true;ok('works need people',workWhy(s,'walls')==='Needs 150 people');
 for(let i=0;i<700;i++)s.people.push(newPerson(s));Object.assign(s.res,{gold:100,stone:5000});ok('works need gold',!startWork(s,'walls')&&s.res.gold===100);
 s.res.gold=100000;const d0=report(s).defense;ok('stage starts and is paid for',startWork(s,'walls')&&s.res.gold===97000&&s.res.stone===4700);ok('one stage at a time',!startWork(s,'road'));
 for(let i=0;i<59;i++)worksTick(s);ok('not early',workLv(s,'walls')===0);worksTick(s);ok('finishes on day 60',workLv(s,'walls')===1&&!s.wk);ok('walls add defense',report(s).defense>d0);
 const m0=report(s).why.length;s.works.cathedral=2;ok('cathedral adds mood',report(s).why.some(w=>w[0]==='Cathedral'&&w[1]===8));s.works.walls=3;ok('no fourth stage',workWhy(s,'walls')==='Complete');}
{const s=fresh();s.res.stone=0;ok('no market, no stone',buyStone(s,100)===0);const p=spotFor(s,'market');s.done.trade=true;build(s,'market',...spotFor(s,'market'));const g=s.res.gold,n=buyStone(s,100);ok('stone bought at 3 gold',n===100&&s.res.gold===g-300,n);s.res.gold=10;ok('never overspends',buyStone(s,500)===3&&s.res.gold===1);s.res.gold=1e6;buyStone(s,1e6);ok('never over storage',s.res.stone<=report(s).cap);}
// long run keeps numbers sane
for(const seed of [1,2,3]){const s=newGame(seed);for(let d=0;d<600;d++){step(s);}ok('finite resources seed '+seed,Object.values(s.res).every(v=>Number.isFinite(v)&&v>=-1e-9),JSON.stringify(s.res));ok('people have valid jobs '+seed,s.people.every(p=>p.job<0||s.tiles[p.job].b));}
`);
module.exports={ok,done(){console.log(total-fails+'/'+total+' checks passed');if(fails)process.exitCode=1;}};
if(require.main===module)module.exports.done();
