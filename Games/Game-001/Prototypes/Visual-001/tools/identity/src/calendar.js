// The world clock (decision GD-016): 185 real minutes a game day, 30 real days a game year, 7.5 real days a season.
// A year is 43,200 minutes, about 233.5 game days, so years and seasons do not begin on whole days. Every world starts in spring.
// `day` everywhere = whole game days since the world was founded.
(function (root) {
  const MINUTES_PER_DAY = 185, MINUTES_PER_YEAR = 30 * 24 * 60, SEASONS = ['spring', 'summer', 'autumn', 'winter'], MINUTES_PER_SEASON = MINUTES_PER_YEAR / 4;
  const year = day => Math.floor(day * MINUTES_PER_DAY / MINUTES_PER_YEAR);
  const season = day => SEASONS[((Math.floor(day * MINUTES_PER_DAY / MINUTES_PER_SEASON) % 4) + 4) % 4];
  const firstDay = (k, length) => Math.ceil(k * length / MINUTES_PER_DAY);          // first day of year or season number k
  const date = day => { const k = Math.floor(day * MINUTES_PER_DAY / MINUTES_PER_SEASON); return { year: year(day), season: season(day), day: day - firstDay(k, MINUTES_PER_SEASON) + 1 }; };
  const years = (from, to) => Math.floor((to - from) * MINUTES_PER_DAY / MINUTES_PER_YEAR);
  // a birth day that is exactly `age` full years before `day`; part = 0..1 of the year already gone since the last birthday
  const born = (day, age, part) => { const lo = firstDay(age, MINUTES_PER_YEAR), hi = firstDay(age + 1, MINUTES_PER_YEAR) - 1; return day - Math.min(hi, lo + Math.floor(part * (hi - lo + 1))); };
  const api = { MINUTES_PER_DAY, MINUTES_PER_YEAR, SEASONS, year, season, date, years, born };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFIdCalendar = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
