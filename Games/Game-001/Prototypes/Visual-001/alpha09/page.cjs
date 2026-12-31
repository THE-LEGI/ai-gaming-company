// Shared helpers of the browser tests: the buttons of the open section, going to a section, layout rules.
const assert=require('node:assert/strict')
// ten pictures a second are enough where only the page around the factory is tested; the test clock then runs much faster
module.exports=p=>{
 const $=id=>p.locator('#'+id),HOME={buy:'factory',upgrade:'factory',goal:'factory',large:'factory','qty-1':'factory','qty-10':'factory','qty-max':'factory',export:'settings',import:'settings',reset:'settings'}
 // a press the way a player does it: first the section, then the button
 const go=async id=>{const to=HOME[id];if(!to)return;const open=await p.evaluate(()=>['researchView','contractView','companyView','settingsView'].find(k=>!document.getElementById(k).hidden)||'factory')
  if(to==='factory'&&open!=='factory')await $('factory').tap();if(to==='settings'&&open!=='settingsView')await $('settings').tap()}
 const tap=async id=>{await go(id);await $(id).tap()}
 const row=i=>p.locator('#factoryView:not([inert]) #cards button:not(.look), #techs button:visible').nth(i)
 const own=i=>p.locator('#cards .own').nth(i),count=async i=>{if(!await $('dialog').isVisible())await go('buy');return Number((await own(i).textContent()).match(/^([\d.]+) Maschinen?$/)[1].replace(/\./g,''))}
 const status=async()=>{await tap('settings');const t=await $('status').textContent();await $('factory').tap();return t}
 // no sideways scrolling, 48 px, nothing cut off, nothing on top of each other
 const rest=()=>p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})))).then(()=>{})       // the press animation has ended
 const layout=async what=>{await rest()
  const bad=await p.evaluate(()=>{const out=[],vis=e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed'&&!e.closest('[hidden]'),box=e=>e.getBoundingClientRect()
   if(document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>Math.max(innerHeight,550))out.push('page scrolls '+document.documentElement.scrollWidth+'x'+document.documentElement.scrollHeight)
   const open=[...document.querySelectorAll('button,summary')].filter(e=>vis(e)&&!e.closest('[inert]'))
   for(const e of open){if(e.offsetWidth<48||e.offsetHeight<48)out.push('small '+(e.id||e.textContent)+' '+e.offsetWidth+'x'+e.offsetHeight);if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)out.push('cut button '+(e.id||e.textContent)+' '+e.scrollWidth+'>'+e.clientWidth)}
   // every piece of text lies inside its box and inside the screen
   const walk=document.createTreeWalker(document.getElementById('app'),4);for(let n;n=walk.nextNode();){const e=n.parentElement;if(!n.data.trim()||!vis(e)||e.closest('[inert]')||e.closest('details:not([open])')&&!e.closest('summary')||e.closest('script'))continue
    const g=document.createRange();g.selectNodeContents(n);const r=g.getBoundingClientRect(),host=e.closest('.unit,button,.card,.row,header,#assigned,section')||document.body,h=box(host)
    if(r.width&&(r.left<h.left-1||r.right>h.right+1||r.right>innerWidth+1||r.left<-1))out.push('text outside '+JSON.stringify(n.data)+' '+Math.round(r.left)+'..'+Math.round(r.right)+' in '+Math.round(h.left)+'..'+Math.round(h.right))}
   const parts=[...document.querySelectorAll('#top>*,#assigned,#goal,#choose,.unit,nav>button,#large')].filter(e=>vis(e)&&!e.closest('[inert]')),names=e=>e.id||e.className+' '+e.textContent.slice(0,14)
   parts.forEach((a,i)=>parts.slice(i+1).forEach(b=>{const x=box(a),y=box(b);if(x.left<y.right-1&&y.left<x.right-1&&x.top<y.bottom-1&&y.top<x.bottom-1)out.push('overlap '+names(a)+' / '+names(b))}))
   {const l=[...document.querySelectorAll('#top>*')].map(e=>{const g=document.createRange();g.selectNodeContents(e);return [...e.querySelectorAll('b,small,strong,span,svg')].map(x=>{g.selectNodeContents(x);return x.tagName==='svg'?box(x):g.getBoundingClientRect()})})
    l.forEach((a,i)=>l.slice(i+1).forEach(b=>a.forEach(x=>b.forEach(y=>{if(x.width&&y.width&&x.left<y.right+1&&y.left<x.right+1)out.push('top line overlaps '+Math.round(x.right)+'/'+Math.round(y.left))}))))}
   for(const u of document.querySelectorAll('.unit'))if(!u.closest('[inert]')){const l=[...u.children].filter(e=>!e.hidden&&e.textContent&&!e.classList.contains('brake')).map(box);l.slice(1).forEach((r,i)=>{if(r.top<l[i].bottom-1.5)out.push('lines overlap in '+u.textContent)})}
   for(const q of ['.line']){for(const e of document.querySelectorAll(q))if(vis(e)&&!e.closest('[inert]')){const l=[...e.children].filter(vis).map(c=>{const g=document.createRange();g.selectNodeContents(c);return g.getBoundingClientRect()}).filter(r=>r.width);l.slice(1).forEach((r,i)=>{if(r.left<l[i].right-1&&r.top<l[i].bottom-1&&l[i].top<r.bottom-1)out.push('words overlap '+e.textContent)})}}
   return out})
  assert.deepEqual(bad,[],what)}
 return {$,go,tap,row,own,count,status,layout,rest}
}
module.exports.slow=c=>c.addInitScript(()=>{if(self!==top){const every=f=>setTimeout(()=>f(performance.now()),100);window.requestAnimationFrame=every}})
