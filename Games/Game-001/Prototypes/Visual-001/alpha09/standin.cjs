// DOM stand-in: runs the scripts of a packed page in a Node sandbox. No layout, no browser rendering.
const fs=require('node:fs'),vm=require('node:vm')
const scripts=t=>Array.from(t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi),x=>x[1])
class El{constructor(){this.children=[];this.q={};this.dataset={};this.style={setProperty(){}};this.classList={toggle(){}};this.textContent='';this.value=''}setAttribute(k,v){this[k]=v}append(el){this.children.push(el)}replaceChildren(){this.children=[]}querySelectorAll(q){return this.nodes=q.split(',').map(s=>(this.q[s.trim()]??=new El()))}}
function open(file,opt={}){
 const html=fs.readFileSync(file,'utf8'),els={},get=k=>els[k]??=new El(),events={},loops=[];let time=opt.time||0,ahead=0,sent=null       // ahead: moves performance.now() only
 const doc={hidden:false,getElementById:get,documentElement:get('html'),body:get('body'),createElement:()=>new El(),addEventListener:(k,f)=>events[k]=f}
 get('world').contentWindow={postMessage:d=>{sent=d}}
 const ctx=vm.createContext({document:doc,addEventListener:(k,f)=>events[k]=f,performance:{now:()=>time+ahead},Date:class extends Date{constructor(...a){super(...(a.length?a:[time]))}static now(){return time}},
  setInterval:(f,ms)=>loops.push({f,ms}),setTimeout:()=>1,clearTimeout:()=>{},...opt.globals})
 ctx.self=ctx;ctx.window=ctx
 // opt.parts: other lists of parts than the real ones ({furnace:[...]}), put in place before the interface reads them
 for(const s of scripts(html)){if(opt.parts&&ctx.EFProgress)Object.assign(ctx.EFProgress.PARTS,opt.parts);vm.runInContext(s,ctx)}
 return {ctx,get,events,html,scripts,sent:()=>sent,doc,
  text:id=>get(id).textContent,press:id=>get(id).onclick(),       // at this very moment, as the second tap of a double tap
  click:id=>{if(id.startsWith('dlg'))ahead+=700;get(id).onclick()},       // a dialog is read before it is answered
  row:i=>get('rows').children[i],       // the list of the pages before ALPHA 06
  card:i=>get('cards').children[i].q,look:i=>get('cards').children[i].children[0],tech:i=>get('techs').children[i].q,       // the parts of a machine column or a research entry, by selector
  clock:t=>{time=t},now:()=>time,
  loop:()=>{for(const l of loops)if(l.ms<1000)l.f()},autosave:()=>{for(const l of loops)if(l.ms>=1000)l.f()},
  hide:h=>{doc.hidden=h;events.visibilitychange&&events.visibilitychange()}}
}
module.exports={open,scripts}
