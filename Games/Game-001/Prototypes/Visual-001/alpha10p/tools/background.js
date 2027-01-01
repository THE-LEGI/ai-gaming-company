  // ---- ALPHA 11D (K-131): the same two questions without holding up the screen. A worker runs the marked code blocks of this page (the country,
  // the rules of placing and this file) on a country built from the same record; the answers are plain data. Where a worker is not to be had or
  // does not answer, the page works it out itself, as before.
  const WAIT = 60000
  let worker = null, dead = false, seq = 0, worked = null, why = null       // why: what kept the worker from answering
  const open = new Map()
  function hire() {
    // one script: a page opened from a file has no address of its own, and its worker could not load further pieces
    const blocks = Array.from(W.document.querySelectorAll('script[data-ef="country"]'), s => s.textContent)
    if (blocks.length < 4) throw new Error('the country code is not marked')
    const url=URL.createObjectURL(new Blob(['self.window=self;self.EF10_IN_WORKER=true;\n' + blocks.join('\n;\n')], { type: 'text/javascript' }))
    let w;try { w=new W.Worker(url) } finally { URL.revokeObjectURL(url) }
    w.onmessage = e => { const job = open.get(e.data.id); if (!job) return; open.delete(e.data.id); clearTimeout(job.timer); if (e.data.error) { why = e.data.error; quit(); fail(job) } else { worked = 'worker'; job.done(e.data.value) } }
    w.onerror = e => { why = e.message || 'worker error'; quit() }
    return w
  }
  function quit() { dead = true; if (worker) worker.terminate(); worker = null; for (const job of open.values()) { clearTimeout(job.timer); fail(job) } open.clear() }
  function fail(job) { try { worked = 'page'; job.done(job.here()) } catch (e) { job.lost(e) } }
  // how this country is built, for the worker: the same options as the page's own start script
  function country() {
    const E = W.EFWorldPage, state = E.landscape, record = state && state.record || null
    return { record, art: !!(state && state.wantsArt), site: record ? { biome: 'alpine', seed: 1000, land: true } : { biome: E.ui.biome, seed: E.ui.seed, land: !!W.EFLandView } }
  }
  function ask(op, args, here) {
    return new Promise((done, lost) => {
      const job = { here, done, lost }
      if (!dead && W.Worker) {
        try {
          worker = worker || hire()
          const id = ++seq
          open.set(id, job); job.timer = setTimeout(() => { why = 'no answer'; quit() }, WAIT)
          worker.postMessage({ id, op, args, country: country() })
          return
        } catch (e) { why = String(e && e.message || e); const queued=job.timer!==undefined; quit(); if(queued)return }
      }
      setTimeout(() => fail(job), 0)
    })
  }
  const regionOfLater = biome => ask('region', [biome], () => regionOf(biome))
  function spotLater(type, standing, about) { const list = (standing || []).map(i => ({ type: i.type, view: i.view, at: i.at, variant: i.variant })); return ask('spot', [type, list, about || {}], () => spot(type, list, about)) }

  // inside the worker
  if (W.EF10_IN_WORKER) {
    let built = ''
    W.onmessage = e => {
      const { id, op, args, country: c } = e.data
      try {
        const key = JSON.stringify(c)
        if (key !== built) {
          const S = W.EFSim.create({ stages: [3, 3, 3], speed: 1, trucks: true, ore: true, stop: false, seed: 7, faults: {} })
          const L = W.EFLandscape.create({ base: W.EFSite.create(S.D, c.site) }), got = L.choose(c.record, c.art)
          W.EFWorldPage = { site: got.site, landscape: got.state }; region = null; built = key
        }
        W.postMessage({ id, value: op === 'region' ? regionOf(...args) : spot(...args) })
      } catch (err) { W.postMessage({ id, error: String(err && err.message || err) }) }
    }
  }

