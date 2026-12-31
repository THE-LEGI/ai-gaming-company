// ALPHA 09A.1 (K-118): while one finger moves the picture, or the picture glides on, no building is newly opened and none is shut;
// the inspected building is chosen again when the movement has ended. Mine, works and warehouse alike.  node panning.browser.cjs [page]
// The fault is planted: with the rule switched off in the page the same check must report it.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const world=f=>{const raw=fs.readFileSync(f,'utf8'),m=raw.match(/\.srcdoc=("(?:[^"\\]|\\.)*")/);return m?JSON.parse(m[1]):raw},NEW=world(path.resolve(process.argv[2]||__dirname+'/EF-Alpha09.html'))
const IDS=['mine','furnace','depot'],RULE='const moving = () =>'
;(async()=>{const b=await chromium.launch(),errs=[]
 const open=async(o={})=>{const c=await b.newContext({viewport:{width:412,height:700},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:o.calm?'reduce':'no-preference'});await c.route('https://alpha.test/**',r=>r.fulfill({body:o.html||NEW,contentType:'text/html'}));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())})
  await p.goto('https://alpha.test/#manual=1&t=120&clock=12');await p.waitForFunction(()=>window.EFWorldPage,null,{timeout:30000}).catch(e=>{throw Error(errs.join(' ')||e.message)})
  await p.evaluate(async()=>{const E=EFWorldPage,R=E.R,cv=document.getElementById('cv');E.setProgress({mine:40,furnace:40,depot:40},true);E.still();const m=R.shell.of('mine');for(let i=0;i<200&&m.ready&&!m.ready(R.shell.look('mine'));i++)await new Promise(r=>setTimeout(r,20));E.still()
   const T=window.T={clock:1000,
    // one picture; what is open and what is inspected afterwards
    frame(){E.frame(1/30);this.clock+=1000/30;return {r:{mine:R.reveal.mine,furnace:R.reveal.furnace,depot:R.reveal.depot},t:E.target,gliding:!!E.cam.glide}},
    run(n){const out=[];for(let i=0;i<n;i++)out.push(this.frame());return out},
    // the building brought to the middle at 200 %, or put dx screen widths beside it; then everything comes to rest
    at(id,dx){const F=R.focusOf(id).b;E.cam.cancelAll(this.clock);E.cam.place(F,2);const k=E.cam.get();E.cam.place(E.cam.toBase(cv.width/2+dx*cv.width,cv.height/2),2);this.run(60);return k},
    // one finger: the picture moves by `by` screen widths in n pictures; rest: the finger stops before it leaves (no glide)
    pan(by,n,rest){const w=cv.width,y=cv.height/2,x0=w/2-by*w/2,out=[];E.cam.down(1,x0,y,this.clock);for(let i=1;i<=n;i++){E.cam.move(1,x0+by*w*i/n,y,this.clock);out.push(this.frame())}if(rest){this.clock+=200}E.cam.up(1,x0+by*w,y,this.clock);return out},
    settle(){const out=[];for(let i=0;i<150;i++){const f=this.frame();out.push(f);if(!f.gliding&&i>60)break}return out}}})
  return p}
 // changes of a building from shut to open or back while the picture moves
 const moved=(frames,id,from)=>Math.max(0,...frames.map(f=>Math.abs(f.r[id]-from)))
 const passing=p=>p.evaluate(IDS=>IDS.map(id=>{const out={id};
   // shut at the start, the building passes through the middle: nothing may open while the finger moves or the picture glides
   T.at(id,0.9);const before=T.frame();out.start=before.r[id];let f=T.pan(1.8,40,true);out.pass=Math.max(...f.map(q=>q.r[id]));
   // to the building and stop on it: shut during the move, open once the movement has ended
   T.at(id,0.9);f=T.pan(0.9,24,true);out.arrive=Math.max(...f.map(q=>q.r[id]));f=T.settle();out.after=f[f.length-1].r[id];out.target=f[f.length-1].t;
   // open at the start and panned away: it keeps its state while moving, and shuts once the movement has ended
   // (the warehouse stands near the edge of the country, so it is left towards the other side)
   T.at(id,0);out.open=T.frame().r[id];f=T.pan(id==='depot'?0.9:-0.9,24,true);out.keep=Math.min(...f.map(q=>q.r[id]));f=T.settle();out.gone=f[f.length-1].r[id];
   // back and forth across the building: not one change on the way
   T.at(id,0.9);let lo=1,hi=0;const w=document.getElementById('cv').width,y=document.getElementById('cv').height/2,E=EFWorldPage;E.cam.down(1,w/2,y,T.clock);for(let i=0;i<120;i++){E.cam.move(1,w/2+w*0.9*(1-Math.cos(i/20*Math.PI)),y,T.clock);const q=T.frame();lo=Math.min(lo,q.r[id]);hi=Math.max(hi,q.r[id])}E.cam.up(1,w/2,y,T.clock+=300);out.swing=hi-lo;
   return out}),IDS)
 const check=rows=>{const bad=[];for(const q of rows){const w=q.id+' ';if(q.start!==0)bad.push(w+'open beside the middle');if(q.pass>0)bad.push(w+'opened while passing '+q.pass);if(q.arrive>0)bad.push(w+'opened while moving towards it '+q.arrive);if(q.after!==1||q.target!==q.id)bad.push(w+'not open after the movement '+q.after+' '+q.target);if(q.open!==1)bad.push(w+'not open at rest');if(q.keep<1)bad.push(w+'changed while moving away '+q.keep);if(q.gone!==0)bad.push(w+'still open after leaving '+q.gone);if(q.swing>0)bad.push(w+'opens and shuts on the way '+q.swing)}return bad}
 for(const calm of [false,true]){const p=await open({calm}),rows=await passing(p),bad=check(rows);assert.deepEqual(bad,[],(calm?'reduced motion: ':'')+bad.join('; '));await p.context().close()}
 console.log('PASS passing — mine, works and warehouse: nothing opens or shuts while the finger moves; chosen again at rest (also with reduced motion)')
 // the glide after a quick wipe is movement too
 {const p=await open(),rows=await p.evaluate(IDS=>IDS.map(id=>{T.at(id,0.9);const f=T.pan(0.45,4,false),g=T.settle(),glide=[...f,...g.filter(q=>q.gliding)];return {id,glided:g.filter(q=>q.gliding).length,most:Math.max(...glide.map(q=>q.r[id]))}}),IDS)
  for(const q of rows){assert.ok(q.glided>5,'no glide to test with '+JSON.stringify(q));assert.equal(q.most,0,'opened while the picture glided on '+JSON.stringify(q))}
  console.log('PASS glide — nothing opens while the picture glides on ('+rows.map(q=>q.glided).join('/')+' pictures)')
  // what is meant on purpose still works at once: two fingers on a building, and a double tap
  const r=await p.evaluate(IDS=>IDS.map(id=>{const E=EFWorldPage,R=E.R,cv=document.getElementById('cv');T.at(id,0);E.cam.place(R.focusOf(id).b,1);T.run(40);const s=()=>{const q=R.focusOf(id).b,k=E.cam.get();return [q[0]*k.z+k.tx,q[1]*k.z+k.ty]};
    let m=s();E.cam.down(1,m[0]-30,m[1],T.clock);E.cam.down(2,m[0]+30,m[1],T.clock);let pinch=0;for(let i=1;i<=24;i++){E.cam.move(1,m[0]-30-i*3,m[1],T.clock);E.cam.move(2,m[0]+30+i*3,m[1],T.clock);pinch=Math.max(pinch,T.frame().r[id])}E.cam.up(1,m[0],m[1],T.clock);E.cam.up(2,m[0],m[1],T.clock+=10);T.run(60);
    E.cam.reset();T.run(60);m=s();const tap=()=>{E.cam.down(1,m[0],m[1],T.clock);E.cam.up(1,m[0],m[1],T.clock+=60);T.clock+=60};tap();tap();const f=T.run(20);return {id,pinch,soon:f[11].r[id],full:T.run(40)[39].r[id],focused:E.cam.focused}}),IDS)
  for(const q of r){assert.ok(q.pinch>0.9,'two fingers do not open it during the pinch '+JSON.stringify(q));assert.ok(q.soon>0,'a double tap does not open it on the way there '+JSON.stringify(q));assert.equal(q.full,1,JSON.stringify(q));assert.equal(q.focused,q.id)}
  console.log('PASS deliberate — two fingers and double tap open mine, works and warehouse at once');await p.context().close()}
 // with real touches, as a phone sends them
 {const p=await open(),cdp=await p.context().newCDPSession(p),touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map((q,i)=>({x:q[0],y:q[1],id:i+1}))})
  await p.evaluate(()=>T.at('furnace',0.9));const box=await p.evaluate(()=>{const r=document.getElementById('cv').getBoundingClientRect();return [r.left,r.top,r.width,r.height]}),y=box[1]+box[3]/2,x=box[0]+box[2]*0.05
  await touch('touchStart',[[x,y]]);let most=0;for(let i=1;i<=18;i++){await touch('touchMove',[[x+box[2]*0.9*i/18,y]]);most=Math.max(most,(await p.evaluate(()=>T.frame())).r.furnace)}
  await p.waitForTimeout(150);await touch('touchEnd',[]);const last=await p.evaluate(()=>{const f=T.settle();return f[f.length-1]})
  assert.equal(most,0,'opened under a real finger '+most);assert.equal(last.r.furnace,1,'not open after the finger left '+JSON.stringify(last));console.log('PASS touch — the same with real touch events');await p.context().close()}
 // planted fault: the rule switched off in the page
 {assert.equal(NEW.split(RULE).length,2,'the rule is not where the planted fault looks for it');const p=await open({html:NEW.replace(RULE,'const moving = () => false && ')}),bad=check(await passing(p))
  for(const id of IDS)assert.ok(bad.some(s=>s.startsWith(id+' opened')),'the check is blind for '+id+': '+bad.join('; '))
  console.log('PASS planted — without the rule '+bad.length+' faults are reported');await p.context().close()}
 assert.deepEqual(errs,[],errs.join(' '));await b.close()
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)})
