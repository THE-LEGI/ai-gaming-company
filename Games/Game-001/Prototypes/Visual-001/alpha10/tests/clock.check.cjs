// ALPHA 11D: the world clock (decision GD-016). node tests/clock.check.cjs
'use strict'
const Clock = require('../clock.js'), Cal = require('../../tools/identity/src/calendar.js')
const { ok, done } = require('./kit.cjs')
const T0 = 1800000000000, MIN = 60000, DAY = 185 * MIN, REAL_DAY = 86400000
const after = (c, ms) => Clock.at(Clock.tick(c, T0 + ms))

const c = Clock.begin(T0), first = after(c, 0)
ok('a new world begins on a spring morning', first.day === 0 && first.season === 'spring' && first.year === 0 && first.dayOfSeason === 1 && Math.abs(first.hour - 10) < 1e-6 && first.sun.m === 4 && first.sun.d === 1, first)
ok('one game day is 185 real minutes', after(c, DAY).day === 1 && Math.abs(after(c, DAY).hour - 10) < 1e-6 && Math.abs(after(c, DAY * 1.5).hour - 22) < 1e-6, [after(c, DAY), after(c, DAY * 1.5)])
const seasons = [1, 2, 3, 4].map(k => after(Clock.begin(T0), k * 7.5 * REAL_DAY + DAY).season)
ok('a season is 7.5 real days, spring first', seasons.join() === 'summer,autumn,winter,spring', seasons)
const y = after(Clock.begin(T0), 30 * REAL_DAY + DAY)
ok('a year is 30 real days (about 233.5 game days)', y.year === 1 && y.season === 'spring' && y.day >= 233 && y.day <= 235, y)
ok('the clock and the identity module use one calendar', Clock.DAY === Cal.MINUTES_PER_DAY * 60 && Clock.YEAR === Cal.MINUTES_PER_YEAR * 60)
const q = Clock.begin(T0); Clock.tick(q, T0 + 5 * DAY)
const back = Clock.tick(q, T0 + DAY), on = Clock.tick(q, T0 + DAY + 10 * MIN)
ok('a phone clock set back neither turns time back nor stops it', back === 5 * Clock.DAY && on === back + 600, [back / Clock.DAY, on - back])
const old = Clock.begin(T0, 100 * 3600)
ok('a game from before starts as old as it was played', Math.round(Clock.tick(old, T0)) === 360000, Clock.tick(old, T0))
ok('only a sound record is taken over', Clock.valid(q) && !Clock.valid(null) && !Clock.valid({ founded: 'x', high: 1 }) && !Clock.valid({ founded: 1, high: -1 }) && !Clock.valid({ founded: 1 }))
// birthdays: the calendar day on which one more full year is over; ages themselves do not change in this version
const born = Cal.born(0, 30, 0.5), next = Clock.birthday(born, 0), again = Clock.birthday(born, next.day + 1)
ok('the next birthday completes one more year', Cal.years(born, next.day) === 31 && Cal.years(born, next.day - 1) === 30 && next.day > 0 && again.day - next.day >= 233 && again.day - next.day <= 234, [born, next, again])
ok('a birthday has its place in the calendar and is noticed on the day', next.season && next.dayOfSeason >= 1 && Clock.birthday(born, next.day).day === next.day, next)
done()
