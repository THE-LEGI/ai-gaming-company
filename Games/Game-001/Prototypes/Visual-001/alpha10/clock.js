// ALPHA 11D: the one world clock (decision GD-016). 185 real minutes a game day, 7.5 real days a season, 30 real days a year, spring first.
// World time is the real time since the world began, also while the game is closed; the economy keeps its own, limited, offline rules.
// It is stored as { founded: ms, high: seconds already reached }. The calendar is the one of the resident registry (tools/identity).
(function (root) {
  const Cal = typeof module !== 'undefined' && module.exports ? require('../tools/identity/src/calendar.js') : root.EFIdCalendar
  const DAY = Cal.MINUTES_PER_DAY * 60, YEAR = Cal.MINUTES_PER_YEAR * 60, MORNING = 10 / 24 * DAY      // a new world begins at 10 o'clock of day 0, the picture accepted in 10G.1
  const num = v => typeof v === 'number' && Number.isFinite(v)
  const valid = c => !!c && num(c.founded) && num(c.high) && c.high >= 0
  // age: seconds the world has already been played (a game from before this version starts that old)
  const begin = (now, age = 0) => ({ founded: now - age * 1000, high: age })
  // Seconds of world time at `now`. A phone clock that was set back neither turns the time back nor stops it.
  function tick(c, now) {
    const s = (now - c.founded) / 1000
    if (s < c.high) c.founded = now - c.high * 1000
    else c.high = s
    return c.high
  }
  function at(seconds) {
    const w = seconds + MORNING, day = Math.floor(w / DAY), hour = (w - day * DAY) / DAY * 24, d = Cal.date(day)
    // the date the sun is drawn for: the same part of the year, beginning on 1 April (the April start accepted in 10G.1)
    const part = (day * DAY % YEAR) / YEAR, sun = new Date(Date.UTC(2027, 3, 1) + Math.floor(part * 365) * 86400000)
    return { day, hour, season: d.season, year: d.year, dayOfSeason: d.day, sun: { y: sun.getUTCFullYear(), m: sun.getUTCMonth() + 1, d: sun.getUTCDate() } }
  }
  // the first day from `from` on that completes one more year of somebody born on day `born`
  function birthday(born, from) {
    let day = from
    while (Cal.years(born, day) <= Cal.years(born, day - 1)) day++
    const d = Cal.date(day)
    return { day, season: d.season, dayOfSeason: d.day }
  }
  const api = { DAY, YEAR, MORNING, valid, begin, tick, at, birthday }
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EF11Clock = api
})(typeof globalThis !== 'undefined' ? globalThis : this)
