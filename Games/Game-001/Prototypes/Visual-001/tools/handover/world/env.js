// Shared environment of one site: three separate clocks, sun and moon, seeded offline weather with smooth transitions, surface state
// (wetness, snow, surface temperature) and a test-only hazard sequence. Nothing here asks for the device location or the network.
//   simulationSeconds  machine clock of the mechanical simulation (S.t); never used as a time of day
//   localCivilTime     wall clock at the site (time zone with daylight saving), advanced by `rate` game seconds per real second
//   solarTime          true solar time at the site's longitude (drives sun direction and shadows)
// The weather is generated from a seed and is NOT live weather.
'use strict';
(function (root) {
  const RAD = Math.PI / 180, DAY = 86400000, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // ---- civil time. Only what the game needs: Central European rules (last Sunday of March / October, 01:00 UTC) and fixed offsets.
  const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return d.getUTCDate() - d.getUTCDay(); };
  function offsetMinutes(tz, utcMs) {
    if (typeof tz === 'number') return tz;
    if (tz === 'Europe/Berlin') { const y = new Date(utcMs).getUTCFullYear(), a = Date.UTC(y, 2, lastSunday(y, 2), 1), b = Date.UTC(y, 9, lastSunday(y, 9), 1); return utcMs >= a && utcMs < b ? 120 : 60; }
    throw new Error('unknown time zone ' + tz);
  }
  const civil = (tz, utcMs) => { const d = new Date(utcMs + offsetMinutes(tz, utcMs) * 60000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, dow: d.getUTCDay(), offset: offsetMinutes(tz, utcMs) }; };
  const utcOf = (tz, y, m, d, h) => { let t = Date.UTC(y, m - 1, d) + h * 3600000; t -= offsetMinutes(tz, t - 3600000) * 60000; return t; };
  // The daily map rotation of the future world map follows the Berlin calendar day, whatever the site's own time zone is.
  const rotationDay = utcMs => { const c = civil('Europe/Berlin', utcMs); return c.y * 10000 + c.m * 100 + c.d; };
  // ---- sun and moon
  function sun(lat, lon, utcMs) {
    const d = new Date(utcMs), N = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / DAY, B = 360 / 364 * (N - 81) * RAD;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), decl = -23.44 * Math.cos(360 / 365 * (N + 10) * RAD) * RAD;
    const utcH = d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, solar = ((utcH + lon / 15 + eot / 60) % 24 + 24) % 24, H = (solar - 12) * 15 * RAD, la = lat * RAD;
    const el = Math.asin(Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(decl) * Math.cos(la)) + Math.PI;   // from north, clockwise
    return { solarTime: solar, el, az, decl, dir: dirOf(az, el) };
  }
  // world axes: +x east, -y north, +z up
  const dirOf = (az, el) => [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)];
  function moon(lat, lon, utcMs) { const age = (((utcMs - Date.UTC(2000, 0, 6, 18, 14)) / DAY) % 29.530588853 + 29.530588853) % 29.530588853, phase = age / 29.530588853, s = sun(lat, lon, utcMs - phase * DAY + (phase > 0.5 ? DAY : 0) * 0);
    const lag = phase * 24, m = sun(lat, lon, utcMs - lag * 3600000); return { phase, lit: 0.5 * (1 - Math.cos(2 * Math.PI * phase)), el: m.el, az: m.az, dir: dirOf(m.az, m.el) }; }   // approximation: the moon follows the sun's path, later by its phase
  // ---- seeded offline weather: one target per 3 hours from the seed, season and time of day
  const CLIMATE = { alpine: { tMean: 7, tAmp: 10, dayAmp: 5, wet: 0.42, wind: 0.35 }, lowland: { tMean: 11, tAmp: 8, dayAmp: 4, wet: 0.55, wind: 0.45 }, arid: { tMean: 21, tAmp: 9, dayAmp: 9, wet: 0.08, wind: 0.5 } };
  function target(seed, climate, utcMs, lat, lon) {
    const C = CLIMATE[climate] || CLIMATE.alpine, slot = Math.floor(utcMs / (3 * 3600000)), day = Math.floor(utcMs / DAY), d = new Date(utcMs), yearFrac = (utcMs - Date.UTC(d.getUTCFullYear(), 0, 1)) / (365.25 * DAY);
    const front = hash(seed, Math.floor(day / 2)), r = hash(seed + 7, slot), r2 = hash(seed + 13, slot), s = sun(lat, lon, utcMs);
    const cloud = clamp(0.15 + 0.75 * (front < C.wet ? 0.6 + 0.4 * r : 0.5 * r * r), 0, 1), temp = C.tMean - C.tAmp * Math.cos(2 * Math.PI * (yearFrac - 0.05)) + C.dayAmp * Math.sin(s.el) * (1 - 0.6 * cloud) - 2.5 * cloud + (r2 - 0.5) * 3;
    const rate = front < C.wet && cloud > 0.62 ? clamp((cloud - 0.62) * 2.6 * (0.4 + r2), 0, 1) : 0, fog = cloud < 0.5 && s.el < 0.12 && r2 > 0.7 && C.wet > 0.2 ? 0.7 : 0;
    return { cloud, temp, precip: rate, type: temp < 0.5 ? 'snow' : 'rain', fog, windSpeed: clamp(C.wind * (0.4 + 1.6 * hash(seed + 3, slot)) + (rate > 0.5 ? 0.3 : 0), 0, 2), windDir: 2 * Math.PI * hash(seed + 5, Math.floor(day / 3)) + (r - 0.5) };
  }
  const PRESET = {       // deterministic test presets; `instant` QA presets set the surface state directly
    klar: { cloud: 0.1, precip: 0, fog: 0, temp: 18, windSpeed: 0.35 }, bedeckt: { cloud: 0.95, precip: 0, fog: 0, temp: 12, windSpeed: 0.4 }, niesel: { cloud: 0.85, precip: 0.25, type: 'rain', fog: 0.1, temp: 9, windSpeed: 0.4 },
    regen: { cloud: 1, precip: 0.9, type: 'rain', fog: 0.15, temp: 8, windSpeed: 0.9 }, nebel: { cloud: 0.6, precip: 0, fog: 0.9, temp: 4, windSpeed: 0.1 }, schnee: { cloud: 0.95, precip: 0.7, type: 'snow', fog: 0.2, temp: -4, windSpeed: 0.5 } };
  const HAZ = { windstorm: [6, 4, 14, 8], tornado: [6, 4, 10, 8], earthquake: [0, 2, 6, 8] };       // seconds: warning, response (shutdown), event, recovery
  function create(opt) {
    opt = Object.assign({ lat: 47.45, lon: 11.2, tz: 'Europe/Berlin', climate: 'alpine', seed: 2024, start: [2026, 6, 21, 10], rate: 60, mode: 'seeded', preset: null }, opt || {});
    const E = { opt, utcMs: utcOf(opt.tz, opt.start[0], opt.start[1], opt.start[2], opt.start[3]), simulationSeconds: 0, rate: opt.rate, mode: opt.mode, preset: opt.preset, label: 'Testwetter (aus Startwert berechnet, kein Live-Wetter)',
      temperature: 15, cloud: 0.2, fog: 0, visibility: 1, precip: { type: 'rain', rate: 0 }, wind: { dir: 0.6, speed: 0.4, gust: 0, vec: [0, 0] }, wetness: 0, snowCover: 0, surfaceTemp: 15, puddle: 0, dust: 1, lightning: 0,
      hazard: { type: null, phase: 'none', t: 0, hold: false, shake: [0, 0], strength: 0 }, calm: false };
    const tgt = () => E.mode === 'preset' && PRESET[E.preset] ? Object.assign({ type: 'rain', windDir: 0.6 }, PRESET[E.preset]) : target(opt.seed, opt.climate, E.utcMs, opt.lat, opt.lon);
    function derive() { const s = sun(opt.lat, opt.lon, E.utcMs), c = civil(opt.tz, E.utcMs); E.sun = s; E.solarTime = s.solarTime; E.localCivilTime = c; E.moon = moon(opt.lat, opt.lon, E.utcMs);
      const day = clamp((Math.sin(s.el) + 0.1) / 0.3, 0, 1); E.daylight = day; E.dark = 1 - day; E.twilight = clamp(1 - Math.abs(s.el) / 0.22, 0, 1) * (s.el > -0.2 ? 1 : 0);
      E.visibility = clamp(1 - 0.85 * E.fog - 0.35 * E.precip.rate, 0.08, 1); E.wind.vec = [Math.cos(E.wind.dir) * (E.wind.speed + E.wind.gust), Math.sin(E.wind.dir) * (E.wind.speed + E.wind.gust)]; E.dust = clamp(1 - 2.5 * E.wetness - E.snowCover, 0, 1); }
    function relax(k, dt) { const T = tgt(), a = 1 - Math.exp(-dt / k); E.cloud = lerp(E.cloud, T.cloud, a); E.fog = lerp(E.fog, T.fog, a); E.temperature = lerp(E.temperature, T.temp, a); E.precip.rate = lerp(E.precip.rate, T.precip, a); if (T.precip > 0.02) E.precip.type = E.temperature < 0.5 ? 'snow' : 'rain';
      E.wind.speed = lerp(E.wind.speed, T.windSpeed + (E.hazard.phase === 'event' && E.hazard.type !== 'earthquake' ? 2.2 : 0), a * 2); let dd = ((T.windDir - E.wind.dir + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; E.wind.dir += dd * a; }
    // real = real seconds for effects; game = game seconds for the clocks and the slow surface state
    E.step = (real, simSeconds) => {
      E.simulationSeconds = simSeconds; const game = real * E.rate; E.utcMs += game * 1000;
      relax(E.mode === 'preset' ? 6 : 900 / Math.max(1, E.rate / 60), E.mode === 'preset' ? real : game);
      E.wind.gust = E.calm ? 0 : (0.25 * Math.sin(simSeconds * 0.37) + 0.15 * Math.sin(simSeconds * 1.13 + 1)) * (0.5 + E.wind.speed);
      // surface state follows with its own delays: wetness, standing water, snow, surface temperature
      const k = E.mode === 'preset' ? real * 40 : game, rain = E.precip.type === 'rain' ? E.precip.rate : 0, snow = E.precip.type === 'snow' ? E.precip.rate : 0, sunny = E.daylight * (1 - E.cloud);
      E.surfaceTemp += (E.temperature + 8 * sunny - E.surfaceTemp) * (1 - Math.exp(-k / 2400));
      E.wetness = clamp(E.wetness + k * (rain / 240 + (E.surfaceTemp > 0 ? E.snowCover * 0.00002 : 0) - (rain > 0.02 ? 0 : (0.25 + sunny + 0.4 * E.wind.speed) / 5400)), 0, 1);
      E.puddle = clamp(E.puddle + k * (rain > 0.3 ? rain / 900 : -1 / 7200), 0, 1);
      E.snowCover = clamp(E.snowCover + k * (E.surfaceTemp <= 0.5 ? snow / 1800 : -Math.max(0, E.surfaceTemp) / 14000 - rain / 1500), 0, 1);
      // hazard (test only): warning -> response -> event -> recovery; asks the page to hold the machines, leaves no damage
      const hz = E.hazard; if (hz.type) { hz.t += real; const d = HAZ[hz.type], seq = ['warning', 'response', 'event', 'recovery']; let t = hz.t, i = 0; while (i < 4 && t >= d[i]) { t -= d[i]; i++; }
        if (i >= 4) { hz.type = null; hz.phase = 'none'; hz.hold = false; hz.strength = 0; hz.shake = [0, 0]; } else { hz.phase = seq[i]; hz.hold = i === 1 || i === 2; hz.strength = i === 2 ? Math.sin(Math.PI * t / d[2]) : 0;
          hz.shake = hz.type === 'earthquake' && i === 2 && !E.reduceMotion ? [Math.sin(hz.t * 31) * 0.012 * hz.strength, Math.sin(hz.t * 27 + 1) * 0.008 * hz.strength] : [0, 0]; } }
      derive();
    };
    E.setPreset = (name, instant) => { if (name && !PRESET[name] && !opt.acceptUnknownPreset) name = null;       /* an unknown name (for instance #weather=rain) means the computed weather; it gave NaN degrees, a white ground and black buildings */
      E.mode = name ? 'preset' : 'seeded'; E.preset = name; if (instant && name) { const T = Object.assign({ type: 'rain' }, PRESET[name]); E.cloud = T.cloud; E.fog = T.fog; E.temperature = T.temp; E.surfaceTemp = T.temp; E.precip = { type: T.type, rate: T.precip }; E.wind.speed = T.windSpeed; E.wetness = T.precip > 0.05 && T.type === 'rain' ? 1 : 0; E.puddle = T.precip > 0.5 && T.type === 'rain' ? 0.8 : 0; E.snowCover = T.type === 'snow' && T.precip > 0 ? 0.9 : 0; } derive(); };
    E.setClock = (h, y, m, d) => { const c = civil(opt.tz, E.utcMs); E.utcMs = utcOf(opt.tz, y || c.y, m || c.m, d || c.d, h); derive(); };
    // ALPHA 08C: the works stand in another climate. Date, hour and weather go on and change with time as always; only what the new climate does not have now ends at once (no rain left over a dry country)
    E.setClimate = name => { if (!CLIMATE[name] || opt.climate === name) return false; opt.climate = name; if (E.mode === 'preset') return true; const T = tgt(); E.cloud = Math.min(E.cloud, Math.max(T.cloud, 0.2)); E.fog = Math.min(E.fog, T.fog); if (!T.precip) { E.precip.rate = 0; if (name === 'arid') E.wetness = E.puddle = 0; } if (T.temp > 5 && E.snowCover) { E.snowCover = 0; E.surfaceTemp = Math.max(E.surfaceTemp, T.temp); } derive(); return true; };
    E.startHazard = type => { if (HAZ[type] && !E.hazard.type) E.hazard = { type, phase: 'warning', t: 0, hold: false, shake: [0, 0], strength: 0 }; };
    derive(); E.setPreset(opt.preset, true); return E;
  }
  const api = { create, sun, moon, civil, utcOf, offsetMinutes, rotationDay, target, PRESET, CLIMATE, dirOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EFEnv = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
