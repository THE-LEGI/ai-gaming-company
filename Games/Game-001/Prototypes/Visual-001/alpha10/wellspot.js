// ALPHA 10G.1: a real place for a well. Nearest to the point where the generator found the ground water: dry, level enough, off every road and path,
// not on a building or on ground kept for one, and over ground water of the parcel's own class. The parcel and its water are not changed.
//   alphaWellSpot({ ground, api, resources, near: [x, y], cls: 'groundwater' | 'deep', taken: [[x0, y0, x1, y1]], reach }) -> [x, y] | null
//   ground: EFWorldGround.read(...), api: EFWorldGround, resources: EFWorldResources.find(ground)
function alphaWellSpot(o) {
  const g = o.ground, IS = o.api.IS, LAY = o.api.LAY, H = 0.6, reach = o.reach || 24, taken = o.taken || []
  const free = (x, y) => {
    for (let dx = -H; dx <= H + 1e-9; dx += g.STEP || 0.5) for (let dy = -H; dy <= H + 1e-9; dy += g.STEP || 0.5) {
      const k = g.idx(x + dx, y + dy)
      if (k < 0 || g.wet[k] || g.way[k] || g.solid[k] || (g.code[k] !== IS.FREE && g.code[k] !== IS.FIELD) || g.lie[k] > LAY.house) return false
    }
    return !taken.some(r => x - H < r[2] && r[0] < x + H && y - H < r[3] && r[1] < y + H)
  }
  const over = (x, y) => { const c = o.resources.of(g.idx(x, y)); return c >= 0 && !!o.resources.wellAt(c) && o.resources.water(c) === o.cls }
  const steps = []
  for (let i = -reach * 2; i <= reach * 2; i++) for (let j = -reach * 2; j <= reach * 2; j++) { const d = Math.hypot(i, j) / 2; if (d <= reach) steps.push([d, i / 2, j / 2]) }
  steps.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1])
  for (const [, dx, dy] of steps) { const x = o.near[0] + dx, y = o.near[1] + dy; if (g.idx(x, y) >= 0 && free(x, y) && over(x, y)) return [Math.round(x * 100) / 100, Math.round(y * 100) / 100] }
  return null
}
if (typeof module !== 'undefined' && module.exports) module.exports = alphaWellSpot;
