# Known issues and simplifications

**Fixed in 10D.1:** the steel milestone counted a finished iron mine as steel.

**Decisions for the owner**
1. *Workers and the machines of GameCore.* Not connected. Options and consequences in INTEGRATION.md.
(Pace and the free hill land are accepted: BALANCING.md.)
- A GameCore save older than v0.7 has no steel counter; the milestone then needs a first unit produced after loading.

**Simplified**
- One settlement, one region, seven fixed plots. The state is prepared for more.
- Area is a number of building places. There is no position inside a plot, and nothing checks whether two houses overlap.
- Every household has a home and a number of workers. Nobody has a name, age or profession; the number of a household never changes.
- Food is common property: no shops, no prices for residents, no difference between rich and poor.
- Workers have no way to work. A house in the forest is as good as one in the village.
- Fishing never empties the lake, the fields do not tire (as agreed for this version).
- The policies have no effect yet.
- `growth.next` is exact as long as satisfaction does not change; a change moves it by seconds.
- The assistant builds small houses, gardens and fishing huts and extends the farm. It does not renew houses and builds no bakery. It never buys land; when the land is full it says so.
- Without a free driver one cart still drives, without a free builder neighbours help with 40 percent of the speed. Otherwise a dead end would be possible.
- A home with free places for two takes a household of two or a smaller household; a family of four is not divided.

**Preview**
- The map is a sketch. Its shapes and distances mean nothing.
- Shares, export and manual allocation of goods are in the preview of the economy, not here.
- Tried in Chromium at three phone sizes. Not tried on a real telephone, in Safari or with a screen reader.
