// The two recordings of ALPHA 09A from the packed game's world page, one picture per step of its clock (so they run at normal speed):
//   node record09a.cjs inspect|production <file.mp4>      needs ffmpeg.  inspect: into the furnace and along the metal (charging, melting,
//   tapping, casting, cooling, transfer to the store); production: the running works as the player sees them
const {chromium}=require('playwright'),{spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path')
const [kind,outFile]=process.argv.slice(2),FPS=25,raw=fs.readFileSync(path.join(__dirname,'EF-Alpha09.html'),'utf8'),html=JSON.parse(raw.match(/\.srcdoc=("(?:[^"\\]|\\.)*")/)[1])
// [seconds, place, zoom]: between two lines the camera moves softly; two equal lines hold it still
const PLANS={
 inspect:{n:60,keys:[[0,'furnace',1.3],[3,'furnace',1.3],[8,'furnace',3],[22,'furnace',3],[26,'charge',2.7],[34,'charge',2.7],[38,'tap',3],[48,'tap',3],[52,'cast',2.7],[64,'cast',2.7],[69,'store',2.2],[80,'store',2.2]]},
 production:{n:40,keys:[[0,'works',1],[8,'works',1],[14,'mine',1.9],[19,'mine',1.9],[25,'furnace',1.7],[31,'furnace',2.4],[38,'cast',2],[45,'store',1.9],[52,'works',1],[55,'works',1]]}}
;(async()=>{const plan=PLANS[kind];if(!plan||!outFile)throw new Error('use: node record09a.cjs inspect|production <file.mp4>');fs.mkdirSync(path.dirname(path.resolve(outFile)),{recursive:true})
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:432,height:768},deviceScaleFactor:5/3});await c.route('https://alpha.test/**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
 const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('https://alpha.test/#manual=1&t=200&clock=11');await p.waitForFunction(()=>window.EFWorldPage,null,{timeout:30000})
 await p.evaluate(n=>{const E=EFWorldPage;E.setProgress({mine:n,furnace:n,depot:n},true);E.cam.place(E.R.focusOf('furnace').b,1);for(let i=0;i<150;i++)E.frame(1/25)},plan.n)
 // places as points of the unzoomed picture
 await p.evaluate(()=>{const E=EFWorldPage,R=E.R,D=R.D||E.S.D,c=E.cam.get(),base=q=>{const s=R.P(q);return[(s[0]-c.tx)/c.z,(s[1]-c.ty)/c.z]}
  window.PLACE={works:[[...R.focusOf('mine').b],[...R.focusOf('depot').b]].reduce((a,q)=>[a[0]+q[0]/2,a[1]+q[1]/2],[0,0]),mine:R.focusOf('mine').b,furnace:base([D.smelt.c[0],D.smelt.c[1],1.7]),charge:base([D.smelt.c[0]-0.5,D.smelt.c[1],2.2]),tap:base([D.smelt.c[0],D.smelt.c[1]+0.9,1.2]),cast:base([D.cast.x,(D.cast.y0+D.cast.y1)/2,1]),store:base([(D.depot.hall.min[0]+D.depot.hall.max[0])/2,(D.depot.hall.min[1]+D.depot.hall.max[1])/2-0.6,0.8])}})
 const f=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','26','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',path.resolve(outFile)],{stdio:['pipe','inherit','inherit']})
 const K=plan.keys,total=K[K.length-1][0]*FPS;for(let i=0;i<total;i++){const t=i/FPS;let k=0;while(k<K.length-2&&t>=K[k+1][0])k++;const [t0,a,za]=K[k],[t1,bb,zb]=K[k+1],u=Math.min(1,Math.max(0,(t-t0)/(t1-t0))),s=u*u*(3-2*u)
  await p.evaluate(({a,bb,za,zb,s})=>{const E=EFWorldPage,A=PLACE[a],B=PLACE[bb];E.cam.place([A[0]+(B[0]-A[0])*s,A[1]+(B[1]-A[1])*s],za*Math.pow(zb/za,s));E.frame(1/25)},{a,bb,za,zb,s})
  if(!f.stdin.write(await p.screenshot({type:'jpeg',quality:90})))await new Promise(r=>f.stdin.once('drain',r))}
 f.stdin.end();await new Promise(r=>f.on('close',r));await b.close();if(errors.length)throw new Error('page errors: '+errors.join(' | '))
 console.log(kind,total+' pictures,',(total/FPS)+' s,',(fs.statSync(path.resolve(outFile)).size/1e6).toFixed(2)+' MB')})().catch(e=>{console.error(e);process.exit(1)})
