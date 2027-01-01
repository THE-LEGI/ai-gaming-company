"""Small, guarded transformations for the pinned 10G.1 Android test page."""
def improve(html):
 def sub(old,new):
    nonlocal html
    assert html.count(old)==1,old[:60]
    html=html.replace(old,new)
 sub('</style>\n<div id="app">','''#vnav,.early #nav,.early #top .good,.early #rate,.early #rateNow,.large #vnav{display:none}
.early:not(.large) #vnav{display:grid}
#vnav button{padding:0 2px;font-size:12px}
#vnav svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
#materials{display:none}.early #materials{display:flex;gap:14px;font-size:12px;color:var(--muted)}
#materials b{display:block;color:var(--text);font-size:15px}
.early #village{flex-basis:clamp(195px,31dvh,275px);padding:8px 10px}
.early #goal{height:auto;padding:8px 12px}.early #hint{display:block;height:auto;line-height:1.3;margin-top:3px}
.early #goal b{white-space:normal}.early #goal #step{font-size:12px}
.early #village h2{color:var(--hi);font-size:15px}
.early .vact button{min-height:48px}
.early #village .sub{font-size:13px}.early #village .vrow{padding:8px 0}
.early #village .card{padding:9px 12px}.early #village .card:last-child{margin-bottom:0}
.early .focusrow{display:flex;align-items:center;justify-content:space-between;gap:8px}
.early .focusrow button{flex:none}
.early #village .vstock{margin:6px 6px 12px;flex-wrap:wrap}
@media(max-height:620px){.early #village{flex-basis:182px}.early #hint{font-size:12px}}
</style>
<div id="app">''')
 sub('<header id="top">','<header id="top"><div id="materials"><span><b id="vlogs"></b>Rundholz</span><span><b id="vwood"></b>Bauholz</span></div>')
 sub('<nav id="nav"', '''<nav id="vnav" aria-label="Dorfbereiche"></nav><nav id="nav"''')
 sub('  // ---- the next step', '''  const tabs = {
    home:['Dorf','M3 11 12 3 21 11 M5 10V21H19V10 M10 21V14H14V21'],
    build:['Bauen','M3 21 13 11 M7 5 10 2 22 14 19 17 14 12 12 14 8 10 10 8Z'],
    works:['Betriebe','M3 21V4H7V12L14 8V12L21 8V21Z M7 16h1 M12 16h1 M17 16h1'],
    land:['Land','M3 6 9 3 15 6 21 3V18L15 21 9 18 3 21Z M9 3V18 M15 6V21'],
    trade:['Handel','M3 7H20L16 3 M21 17H4L8 21']
  }
  let tab='home',lastPage='',lastNav='',holding=false
  const nav=$('vnav')
  nav.innerHTML=Object.entries(tabs).map(([id,[label,path]])=>'<button data-tab="'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+label+'</button>').join('')
  nav.onclick=e=>{const b=e.target.closest('button');if(b)o.navigate(b.dataset.tab)}
  function select(id){
    tab=id;focus=null;shown='';$('village').scrollTop=0;render()
  }
  const elVillage=$('village')
  elVillage.addEventListener('pointerdown',()=>{holding=true})
  for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,()=>{holding=false})
  const benefit={sawmill:'Das Sägewerk macht aus Stämmen Bauholz für deine erste Brücke.',bridge_wood:'Die Brücke verbindet dein Dorf mit dem anderen Ufer.',quarry:'Ein eigener Steinbruch liefert Bausteine für die Straße.',road_stone:'Über die Straße erreicht schwerer Transport das Eisenwerk.',iron_mine:'Öffne das Bergwerk für die Stahlproduktion.'}
  function overview(view,v,next){
    const type=next.type, plan=view.blueprints.find(b=>b.type===type)
    const active=view.projects.find(p=>p.type===type&&!['done','gone'].includes(p.status))
    let body
    if(next.plot)body=row('Gebiet erschließen','Prüfe Zugang und Preis.',button('go:land','Zum Land','can'))
    else if(next.target==='trade')body=row('Stein besorgen','Prüfe Lieferungen und Preise.',button('go:trade','Zum Handel','can'))
    else if(active)body=projects({projects:[active]})
    else if(plan&&plan.unlocked&&!plan.exists){
      const need=Object.entries(plan.needs).map(([r,q])=>q+' '+(NAME[r]||r)).join(' · ')
      body='<div class="focusrow"><div><b>'+esc(need)+'</b><div class="sub">'+(type==='sawmill'?'Der Forst liefert nach.':'Material wird geliefert.')+'</div></div>'+button('build:'+type,'Bau planen','can')+'</div>'
    }else body=row('Dorf versorgen','Prüfe Nahrung und Arbeitskräfte.',button('go:people','Bewohner'))
    return card(active?'Baufortschritt':plan&&!next.plot?'Material für den Bau':'Dein nächster Schritt',body)+
      '<div class="card">'+more('people','Bewohner · '+v.people+' von '+v.capacity+' Plätzen',people(v))+more('stock','Vorräte',stocks(view,v))+'</div>'
  }
  // ---- the next step''')
 sub("if (starved && !ordered) return { title:", "if (starved && !ordered) return { target:'trade', title:")
 sub("if (!step) return { title: 'Weiter so'", "if (!step || !step.step) return { title: 'Weiter so'")
 sub("return { title: 'Nächster Schritt: ' + name, text: 'Braucht ' + needs + '. Tippe unter „Bauen“ auf den Knopf; das Material wird geliefert, sobald es da ist.', p: k / done.length, type }","return { title: name, text: benefit[type] || 'Deine Wagen liefern das Material automatisch.', p: k / done.length, type }")
 sub("  function render() {\n    if (!game.ready()) return","  function render(next) {\n    if (!game.ready() || holding) return")
 sub('    const html = stocks(view, v) + card(','''    let html
    if(!game.steelworks()){
      if(lastNav!==tab){
        for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.tab===tab))
        lastNav=tab
      }
      for(const r of ['logs','wood']){
        const el=$('v'+r),value=n(view.res[r]?.stock||0)
        if(el.textContent!==value)el.textContent=value
      }
      if(tab==='home')html=overview(view,v,next||goal())
      if(tab==='build')html=card('Baustellen',projects(view))+card('Bauen',offers(view))||card('Bauen','Zurzeit gibt es keine neuen Baupläne.')
      if(tab==='works')html=card('Betriebe',works(view))
      if(tab==='land')html=card('Land',areas(v)+land()||'Keine freien Grundstücke entdeckt.')
      if(tab==='trade')html=card('Handel',trade()||'Noch kein Handel verfügbar.')
    }else html = stocks(view, v) + card(''')
 sub("    if (html === shown) return\n    shown = html\n    const el = $('village')", """    if (html === shown) return
    shown = html
    const el = $('village')
    if(lastPage!==tab){el.scrollTop=0;lastPage=tab}""")
 sub("    if (a === 'build') return build(v)", """    if (a === 'go') {
      if(v==='people'){open.people=true;select('home');elVillage.querySelector('details').scrollIntoView({block:'start'});return}
      return select(v)
    }
    if (a === 'build') return build(v)""")
 sub("    focus = key\n    const project", "    if(!game.steelworks())tab=/^(well|forest|earth):/.test(key)?'land':game.view().projects.some(p=>p.id===key&&!['done','gone'].includes(p.status))?'build':'works'\n    focus = key\n    const project")
 sub('return { render, goal, press, pick, reset:', 'return { render, goal, press, pick, select, reset:')
 sub('alphaVillage({$,game:one,say:',"alphaVillage({$,game:one,navigate:id=>{tick();if(mode!=='village')make('village');village.select(id)},say:")
 sub("if(one.ready()&&early){const next=village.goal();","const next=early?village.goal():null;if(next){")
 sub("set($('step'),'');stepNow='';$('progress').value=next.p","set($('step'),Math.min(5,Math.floor(next.p*5)+1)+' / 5');stepNow='';$('progress').value=next.p")
 sub("if(mode==='village')village.render()", "if(mode==='village')village.render(next)")
 sub(" $('goal').onclick=()=>{if(loaded)dialog(", """ $('goal').onclick=()=>{if(loaded&&one.ready()&&!one.steelworks()){
   const next=village.goal(),key=next.plot?'land':next.target||'home'
   return dialog(next.title,next.text+'\\n\\nDein Weg zum Stahl\\nSägewerk → Holzbrücke → Steinbruch → Steinstraße → Eisenbergwerk',{yes:[key==='land'?'Zum Land':key==='trade'?'Zum Handel':'Zum Dorf',()=>village.select(key)],no:['Schließen']})
  }if(loaded)dialog(""")
 sub(" $('income').onclick=()=>{if(!loaded)return;"," $('income').onclick=()=>{if(!loaded)return;if(one.ready()&&!one.steelworks())return dialog('Geld im Dorf','Überschüsse werden verkauft. Unter Handel siehst du, was dein Dorf automatisch einkauft.',{yes:['Verstanden']});")
 sub("setInterval(()=>{if(!document.hidden){tick();render()}},250)", """setInterval(()=>{if(!document.hidden){tick();if(mode!=='village'||!one.ready()||one.steelworks()||performance.now()-lastVillageDraw>=480){render();lastVillageDraw=performance.now()}}},250)
 let lastVillageDraw=0""")
 return html
