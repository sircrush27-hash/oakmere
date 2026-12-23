const {chromium}=require('playwright'); const fs=require('fs');
const files=(process.argv[2]||'art_core.js,art_terrain.js').split(',');
const sim=fs.readFileSync(__dirname+'/sim.js','utf8'); const art=files.map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n');
const sect=process.argv[3]||'terrain';
const draw=fs.readFileSync(__dirname+'/gal_'+sect+'.js','utf8');
const html='<!doctype html><meta charset=utf8><body style="margin:0;background:#35523a"><canvas id=c width=1500 height=2000></canvas><script>'+sim+'</script><script>'+art+'</script><script>const cv=document.getElementById("c"),g=cv.getContext("2d");g.imageSmoothingEnabled=false;let X=10,Y=10,rowH=0;function label(t,x,y){g.fillStyle="#b3a591";g.font="12px sans-serif";g.fillText(t,x,y);}function section(t){X=10;Y+=rowH+26;rowH=0;g.fillStyle="#e8b844";g.font="bold 14px sans-serif";g.fillText(t,10,Y);Y+=14;}function put(s,ax,ay,name,flip){const w=s.width,h=s.height;if(X+w>1480){X=10;Y+=rowH+16;rowH=0;}blit(g,s,X+ax,Y+ay,ax,ay,flip);label(name||"",X,Y+h+12);X+=Math.max(w,60)+10;rowH=Math.max(rowH,h+14);}'+draw+'</script>';
fs.writeFileSync(__dirname+'/gallery2.html',html);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:2000}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const t0=Date.now(); await p.goto('file://'+__dirname+'/gallery2.html'); await p.waitForTimeout(500); const H=await p.evaluate(()=>Y+rowH+30);
 await p.screenshot({path:__dirname+'/gal2_'+sect+'.png',clip:{x:0,y:0,width:1500,height:Math.min(2000,H)}}); console.log('errors',JSON.stringify(errs),'height',H); await b.close();})();

