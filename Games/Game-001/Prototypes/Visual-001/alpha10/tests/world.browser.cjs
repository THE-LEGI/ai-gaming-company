// ALPHA 10G: the built page in the original world and the three biomes: buildings on free, dry ground; framing, zoom range, inspection
// thresholds, day and night; four phone sizes; time per picture and retained memory. Needs: python3 build.py
//   node tests/world.browser.cjs [folder for pictures]
'use strict'
const path = require('path'), { chromium } = require('playwright'), { open, START } = require('./page.cjs'), { stages, T0 } = require('./stages.cjs')
const SHOTS = process.argv[2] || null
let failed = 0
const ok = (cond, what, more) => { if (!cond) failed++; console.log((cond ? 'PASS ' : 'FAIL ') + what + (more === undefined ? '' : ' ' + JSON.stringify(more))) }
const NIGHT = 185 * 60 * 14 / 24      // 11D: night comes by the world clock; from 10 o'clock of a new world to midnight, in seconds
const record = b => b === 'original' ? null : { schema: 1, generator: 2, layout: 'alpha07/1', biome: b, seed: { alpine: 6, lowland: 2, arid: 5 }[b] }

async function start(browser, biome, o = {}) {
  const context = await browser.newContext({ viewport: o.viewport || { width: 412, height: 915 } })
  if (record(biome)) await context.addInitScript(r => { if (!localStorage.getItem('ef-alpha10-landscape')) localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) }, record(biome))
  const t = await open({ browser, context, now: o.now }); await t.ready(); await t.pass(1, 2000)
  t.shot = async name => { if (SHOTS) await t.page.screenshot({ path: path.join(SHOTS, name + '.png') }) }
  return t
}
// every drawn building: inside the country, not in the water, not on a road, not inside another building
const ground = w => {
  const E = w.EFWorldPage, W = w.EF10World, list = [], L = E.R.land, site = W.land()
  for (const it of W.items()) list.push({ key: it.key, type: it.type, r: W.rect(it) })
  const bad = []
  for (const a of list) {
    for (const [x, y] of [[a.r[0], a.r[1]], [a.r[2], a.r[1]], [a.r[0], a.r[3]], [a.r[2], a.r[3]], [(a.r[0] + a.r[2]) / 2, (a.r[1] + a.r[3]) / 2]]) {
      if (a.type !== 'watermill' && a.type !== 'fishing_hut' && site.land.inWater && site.land.inWater(x, y, 0)) bad.push([a.key, 'water'])
      if (site.roadDist(x, y) <= 0) bad.push([a.key, 'road'])
    }
    for (const b of list) if (a.key < b.key && a.r[0] < b.r[2] && b.r[0] < a.r[2] && a.r[1] < b.r[3] && b.r[1] < a.r[3]) bad.push([a.key, b.key])
  }
  return { n: list.length, bad, biome: E.landscape && E.landscape.record && E.landscape.record.biome || 'original', L: !!L }
}
const view = w => { const E = w.EFWorldPage; return { z: Math.round(E.cam.z * 100), label: w.document.getElementById('zoomInfo').textContent, dark: E.env.dark, snow: E.env.snowCover, season: new Date(E.env.utcMs).getUTCMonth() + 1 } }
const zoom = async (t, id, n) => { for (let i = 0; i < n; i++) { await t.world(`w=>w.document.getElementById('${id}').click()`); await t.page.waitForTimeout(260) } await t.pass(1, 1200) }

;(async () => {
  const browser = await chromium.launch()
  for (const biome of ['original', 'alpine', 'lowland', 'arid']) {
    const t = await start(browser, biome)
    const g = await t.world(ground)
    const builds = await t.world(`w=>w.EF10World.state().builds`)
    ok(builds === 1, biome + ': a new game draws the ground once, not again for the same buildings in another order', builds)
    ok(g.biome === biome && g.n >= 5 && !g.bad.length, biome + ': the player buildings stand on free, dry ground', { n: g.n, biome: g.biome, bad: g.bad.slice(0, 5) })
    await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 1500)
    const home = await t.world(view); await t.shot('world-' + biome)
    ok(home.z === 65 && home.dark === 0 && home.season === 4 && home.snow === 0, biome + ': starts at 65 % by day, in spring without snow', home)
    await zoom(t, 'zMinus', 5); const far = await t.world(view); await t.shot('far-' + biome)
    await zoom(t, 'zPlus', 10); const near = await t.world(view)
    ok(far.z === 40 && near.z === 200, biome + ': the zoom runs from 40 to 200 %', [far.z, near.z])
    ok(!t.errors.length, biome + ': no page errors', t.errors.slice(0, 3))
    await t.context.close()
  }
  {
    const t = await start(browser, 'original'); await t.pass(NIGHT, 2000); await t.close(); await t.pass(1, 1500); await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 1500)
    const n = await t.world(view); await t.shot('night')
    ok(n.dark > 0.9, 'at night the country is dark', n)
    // 10G.1: the steelworks that is not open yet is inactive at night: no lit windows and no work lights, only a little light outside
    const light = closed => t.world(`w=>{const E=w.EFWorldPage;E.cam.place(E.R.focusOf('furnace').b,1.1);const was=!!E.R.ui.closed;E.R.ui.closed=${closed === null ? 'was' : closed};E.R.invalidate();for(let i=0;i<2;i++)E.still();const c=w.document.getElementById('cv'),x=Object.assign(w.document.createElement('canvas'),{width:c.width,height:c.height}).getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let warm=0,sum=0;for(let i=0;i<d.length;i+=4){if(d[i]>190&&d[i+1]>150&&d[i+2]<190)warm++;sum+=d[i]+d[i+1]+d[i+2]}E.R.ui.closed=was;E.R.invalidate();return {was,warm,mean:sum/(d.length/4)}}`)
    const locked = await light(null); await t.shot('locked-night'); const working = await light(false)
    ok(locked.was && locked.warm > 20 && locked.warm < working.warm * 0.4 && locked.mean < working.mean, 'at night the locked steelworks is inactive, with a little light outside', { locked, working })
    // the works is looked at: closed below the former 148 %, opened above 173 %
    const look = z => t.world(`w=>{const E=w.EFWorldPage;E.cam.place(E.R.focusOf('furnace').b,${z});return 1}`)
    await look(1.4); await t.pass(1, 2500); const shut = await t.world(view)
    await look(1.9); await t.pass(1, 2500); const inside = await t.world(view); await t.shot('inside')
    ok(/Außenansicht/.test(shut.label) && /Innenansicht/.test(inside.label), 'inspection opens at the same zoom as before', [shut.label, inside.label])
    await t.context.close()
  }
  {
    // 10G.1: two real fingers on the page: pinching keeps the point between them, dragging stops at the edge of the explored country
    const t = await start(browser, 'original'); await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 1500)
    const cdp = await t.context.newCDPSession(t.page); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
    const box = await t.world(`w=>{const f=w.frameElement.getBoundingClientRect(),c=w.document.getElementById('cv').getBoundingClientRect();return [f.left+c.left,f.top+c.top,c.width,c.height]}`)
    const mid = [box[0] + box[2] / 2, box[1] + box[3] / 2], touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
    const drag = async (from, to) => { await touch('touchStart', from); for (let i = 1; i <= 12; i++) await touch('touchMove', from.map((a, k) => [a[0] + (to[k][0] - a[0]) * i / 12, a[1] + (to[k][1] - a[1]) * i / 12])); await touch('touchEnd', []); await t.pass(1, 900) }
    const cam = () => t.world(`w=>{const C=w.EFWorldPage.cam,r=C.region,k=C.w/w.document.getElementById('cv').getBoundingClientRect().width,m=C.toBase(C.w/2,C.h/2);const inside=(t,z,len,a,b)=>len-b*z>-a*z||(t>=len-b*z-1&&t<=-a*z+1);return {z:C.z,m,k,region:!!r,kept:!!r&&inside(C.tx,C.z,C.w,r[0],r[2])&&inside(C.ty,C.z,C.h,r[1],r[3])}}`)
    const a = await cam()
    await drag([[mid[0] - 40, mid[1]], [mid[0] + 40, mid[1]]], [[mid[0] - 120, mid[1]], [mid[0] + 120, mid[1]]]); const b = await cam()
    ok(b.z > a.z * 2 && Math.hypot(b.m[0] - a.m[0], b.m[1] - a.m[1]) * b.z / b.k < 12, 'camera: two fingers zoom in about the point between them', [a.z, b.z, a.m, b.m])
    await drag([[mid[0] - 120, mid[1]], [mid[0] + 120, mid[1]]], [[mid[0] - 30, mid[1]], [mid[0] + 30, mid[1]]]); const c = await cam()
    ok(c.z < b.z / 2, 'camera: two fingers zoom out again', [b.z, c.z])
    const edges = []
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let i = 0; i < 6; i++) await drag([[mid[0] - dx * box[2] * 0.4, mid[1] - dy * box[3] * 0.4]], [[mid[0] + dx * box[2] * 0.4, mid[1] + dy * box[3] * 0.4]]); await t.pass(1, 900); edges.push(await cam()) }
    ok(edges.every(e => e.region && e.kept) && Math.hypot(edges[0].m[0] - edges[1].m[0], edges[0].m[1] - edges[1].m[1]) > 50, 'camera: dragging moves the picture and stops at the edge of the explored country', edges.map(e => e.m.map(Math.round)))
    await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 1500); const h = await cam()
    ok(Math.abs(h.z - 0.65) < 1e-6 && !t.errors.length, 'camera: the home button returns to the start size', [h.z, t.errors.slice(0, 3)])
    await t.context.close()
  }
  {
    // 10G.1: the deep well of a dry village is drawn as a deep well, at its own checked place; levelled ground has one height
    const t = await start(browser, 'arid')
    const well = await t.world(`w=>{const W=w.EF10World,it=W.items().find(i=>i.view==='well');if(!it)return null;const o=W.land().land.objects.find(q=>q.efKey===it.key);return {depth:it.depth,type:o&&o.type,at:it.at}}`)
    await t.pass(40, 1500)
    const kept = Object.entries(((await t.saved()) || {}).g10?.places || {}).filter(([k]) => k.startsWith('well:')).map(([, at]) => at)
    ok(well && well.depth === 'deep' && /deepwell/.test(well.type) && kept.length === 1 && kept[0].join() === well.at.join(), 'arid: the deep well is a deep well, drawn where it was placed', [well, kept])
    const flat = await t.world(`w=>{const W=w.EF10World,E=w.EFWorldPage,v=w.EF10_FOOTPRINTS.quarryVariants.find(q=>q.variant==='pit'),box=at=>{const r=W.rect({type:'quarry',at});return [r[0]+v.ground[0],r[1]+v.ground[1],r[0]+v.ground[2],r[1]+v.ground[3]]}
      const span=(h,b)=>{let lo=1e9,hi=-1e9;for(let x=b[0];x<=b[2]+1e-9;x+=(b[2]-b[0])/8)for(let y=b[1];y<=b[3]+1e-9;y+=(b[3]-b[1])/8){const z=h(x,y);lo=Math.min(lo,z);hi=Math.max(hi,z)}return hi-lo}
      const H=W.land().height,bd=W.land().bounds;let at=null;for(let x=bd.x[0]+6;x<bd.x[1]-8&&!at;x+=2)for(let y=bd.y[0]+6;y<bd.y[1]-8;y+=2)if(span(H,box([x,y]))>0.3){at=[x,y];break}
      if(!at)return null;const before=span(H,box(at)),far=[at[0]+14,at[1]+14],zfar=H(far[0],far[1])
      W.set(W.items().concat([{key:'test:level',type:'quarry',view:'earth',work:'level',variant:'pit',levelled:true,at,progress:0.5}]))
      const after=span(W.land().height,box(at));return {before,after,far:Math.abs(W.land().height(far[0],far[1])-zfar)}}`)
    ok(flat && flat.before > 0.3 && flat.after < 0.001 && flat.far < 0.001, 'arid: the whole ground of a levelled quarry has one height, the land elsewhere is unchanged', flat)
    ok(!t.errors.length, 'arid ground works: no page errors', t.errors.slice(0, 3))
    await t.context.close()
  }
  for (const [width, height] of [[320, 568], [360, 740], [390, 844], [412, 915]]) {
    const t = await start(browser, 'original', { viewport: { width, height } }), name = width + 'x' + height
    const m = await t.page.evaluate(() => { const box = id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }
      const small = [...document.querySelectorAll('#village button, #vnav button, #goalGo, #nav button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.textContent)
      return { over: document.documentElement.scrollWidth - innerWidth, world: box('world'), village: box('village'), nav: box('nav'), small, H: innerHeight } })
    await t.world(`w=>w.document.getElementById('zHome').click()`); await t.pass(1, 1500)
    const z = (await t.world(view)).z
    ok(m.over <= 0 && m.nav.y + m.nav.h <= m.H + 1 && m.world.h >= 170 && m.village.h >= 120 && !m.small.length, name + ': picture, village and bar fit, buttons large enough', m)
    ok(z === (width < 380 ? 78 : 65), name + ': start framing', z)      // Android 3.x: a wider view at the start, at most 200 % (I4: taken into the game)
    await t.shot('size-' + name)
    ok(!t.errors.length, name + ': no page errors', t.errors.slice(0, 3))
    await t.context.close()
  }
  {
    const t = await start(browser, 'alpine'), cdp = await t.context.newCDPSession(t.page)
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576) }
    const frames = () => t.page.evaluate(() => new Promise(done => { const w = document.getElementById('world').contentWindow, times = []; let last = 0, i = 0
      const tick = now => { if (last) times.push(now - last); last = now; const E = w.EFWorldPage, c = E.cam.get(); E.cam.place(E.cam.toBase(E.cam.w / 2 + 6 * Math.sin(i / 20), E.cam.h / 2 + 3), c.z); if (++i < 180) w.requestAnimationFrame(tick); else { times.sort((a, b) => a - b); done({ median: +times[times.length >> 1].toFixed(1), p95: +times[Math.floor(times.length * 0.95)].toFixed(1), worst: +times[times.length - 1].toFixed(0) }) } }
      w.requestAnimationFrame(tick) }))
    const round = async () => { await t.world(`w=>w.document.getElementById('zHome').click()`); await zoom(t, 'zMinus', 3); await zoom(t, 'zPlus', 8); await zoom(t, 'zMinus', 6) }
    await round(); const first = await heap()
    const pace = {}; for (const [name, z] of [['far', 0.4], ['home', 0.7], ['near', 2]]) { await t.world(`w=>{const C=w.EFWorldPage.cam;C.place(C.toBase(C.w/2,C.h/2),${z})}`); await t.pass(1, 2500); pace[name] = await frames() }
    for (let i = 0; i < 6; i++) await round()
    const last = await heap(), cache = await t.world(`w=>w.EFWorldPage.R.land.memory?w.EFWorldPage.R.land.memory():null`)
    console.log('MEASURE ' + JSON.stringify({ heapMB: [first, last], frameMs: pace, tiles: cache }))
    ok(last - first <= 30, 'memory is not retained over repeated zooming', [first, last])
    ok(!t.errors.length, 'measurement: no page errors', t.errors.slice(0, 3))
    await t.context.close()
  }
  // ALPHA 12 I4: the wider start view of the 3.x builds takes no detail away: the boards of the warehouse roof are drawn, as at 0.7
  { const save = stages('arid', 12, [14400])[0], context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 })
    await context.addInitScript(([x, r]) => { if (self === top && !sessionStorage.getItem('put')) { sessionStorage.setItem('put', '1'); localStorage.setItem('ef-alpha10-save', x); localStorage.setItem('ef-alpha10-landscape', JSON.stringify({ record: r, art: true, quality: null })) } }, [save.text, save.record])
    const t = await open({ browser, context, now: T0 + 1000 }); await t.ready(); await t.close(); await t.pass(2, 1500); await t.close()
    await t.world(w => { const W = w.EF10World; W.goto(W.items().find(i => i.view === 'works' && /house|apartment/.test(i.type)).key) })
    await t.pass(6, 2500); await t.close(); await t.page.waitForTimeout(700)
    const png = (await t.page.screenshot({ clip: { x: 340, y: 408, width: 24, height: 14 } })).toString('base64')
    const spread = await t.page.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0)
      const d = g.getImageData(0, 0, c.width, c.height).data, v = []; for (let n = 0; n < d.length; n += 4) v.push(0.3 * d[n] + 0.59 * d[n + 1] + 0.11 * d[n + 2]); const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }, png)
    ok(spread > 10, 'start view on a wide phone: the warehouse roof shows its boards', Math.round(spread * 10) / 10)
    await context.close()
  }
  await browser.close()
  console.log(failed ? failed + ' failed' : 'all passed'); process.exitCode = failed ? 1 : 0
})()
