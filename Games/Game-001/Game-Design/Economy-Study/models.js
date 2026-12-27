'use strict';
// The four economies. "price" in a research adds money per sold steel (base 4), "speed" multiplies automatic throughput.
const all = f => ({ mine: f, smelter: f, depot: f });
module.exports = (V, T) => {
  const flat = {   // models C and D: steeper machine prices, dearer first upgrade, flatter upgrade prices
    mine:    { base: 10, growth: 1.20, upBase: 300,  upGrowth: 4 },
    smelter: { base: 40, growth: 1.20, upBase: 800,  upGrowth: 4 },
    depot:   { base: 60, growth: 1.20, upBase: 1200, upGrowth: 4 }
  };
  return {
    A: { machines: V, tree: T },
    B: { machines: V, tree: {
      R00: { cost: 4000, req: [] },
      R01: { cost: 12000, req: ['R00'], speed: { mine: 1.5 } },
      R02: { cost: 50000, req: ['R00'], speed: { smelter: 1.5 } },
      R03: { cost: 120000, req: ['R00'], price: 2 },
      R04: { cost: 2000000, req: ['R01', 'R02', 'R03'], speed: all(1.5) } } },
    C: { machines: flat, tree: T },
    D: { machines: flat, tree: {
      R00: { cost: 1500, req: [] },
      R01: { cost: 2500, req: ['R00'], speed: { mine: 1.5 } },
      R02: { cost: 10000, req: ['R00'], speed: { smelter: 1.5 } },
      R03: { cost: 20000, req: ['R00'], price: 2 },
      R04: { cost: 900000, req: ['R01', 'R02', 'R03'], speed: all(1.5) },
      R05: { cost: 1500000, req: ['R04'], speed: { mine: 2 } },
      R06: { cost: 3000000, req: ['R04'], speed: { smelter: 2 } },
      R07: { cost: 5000000, req: ['R04'], speed: { depot: 2 } },
      R08: { cost: 30000000, req: ['R05', 'R06', 'R07'], price: 6 },
      R09: { cost: 100000000, req: ['R08'], speed: all(2) } } }
  };
};
