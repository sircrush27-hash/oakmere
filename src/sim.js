/* ============ TWEAK HERE: the numbers that shape the game ============ */
const CONFIG = {
  sizes: { Small: 24, Medium: 32, Large: 40 },
  gen: { water: 12, mountain: 8, forest: 18, size: 'Large' },       // share of the map, in percent
  start: { gold: 300, wood: 140, stone: 0, food: 140, know: 0, water: 60, oil: 20, arms: 0, pop: 7 },
  secondsPerDay: 1.5, yearDays: 240, seasonDays: 60,
  foodPerPerson: .12, waterPerPerson: .05, firewoodPerPerson: .012, lampOilPerPerson: .01, lampFreeFolk: 25,
  horsesPerPerson: .4, horseFood: .12, horseWater: .07, horseBuy: 40, stableBreed: .012,
  taxPerWorker: .24, taxPerIdle: .02, spendPerWorker: .15, salesShare: .45,
  taxLevels: {
    Low:    { inc: .6, mood: 10,  spend: 1.15, jobs: 1 },
    Normal: { inc: 1,  mood: 0,   spend: 1,    jobs: 1 },
    High:   { inc: 1.5, mood: -15, spend: .85, jobs: .8 }
  },
  knightWage: .35, worksWage: .45, reliefPay: .15,
  baseStorage: 600, storeRoom: 500, winPopulation: 1000, workAge: 16, retireAge: 60
};
// TWEAK: when each event can strike. An event is possible only while the village is inside its window
// (population, day, cooldown since the last one). Chance is per day once the window is open.
const EVENT_RULES = {
  rats:     { name: 'Rat infestation',    minPop: 30,  minDay: 50,  cool: 40,  chance: .02 },
  orcs:     { name: 'Orc raid',           minPop: 40,  minDay: 150, cool: 45,  chance: .02, warn: 6 },
  riot:     { name: 'Riot',               minPop: 30,  minDay: 40,  cool: 30,  chance: .02 },
  thieves:  { name: 'Horse thieves',      minPop: 30,  minDay: 100, cool: 60,  chance: .012, minHorses: 12 },
  blockade: { name: 'Bandit blockade',    minPop: 80,  minDay: 200, cool: 80,  chance: .015 },
  invasion: { name: "Rival lord's army",  minPop: 200, minDay: 500, cool: 160, chance: .01, warn: 10 }
};
// Raid choices. Tribute costs gold only and gets dearer each time; hiding saves people and gold but not the stores.
const RAID = {
  orcs:     { tributeFlat: 25, tributeShare: .15, hideLoot: .3, firstHideLoot: .2, cut: 0,  cutMult: 1 },
  invasion: { tributeFlat: 40, tributeShare: .25, hideLoot: .35, firstHideLoot: .35, cut: 20, cutMult: .6 },
  tributeRise: .3
};
// Losing. "Bad days" are days with no food, no water or very low mood. Good days work them off twice as fast.
const COLLAPSE = { mood: 25, warnAt: 15, finalAt: 60, endAt: 90, recover: 2, aidWait: 240, aid: { gold: 100, wood: 60, food: 60, water: 40 } };
// Sickness (gentle). Chances are per person per day; a sick person does not work. TWEAK here.
const SICK = {
  fromPop: 20, fromDay: 60,                 // small new villages are left alone
  base: .0006, winter: 2, cold: 3, hungry: 2, thirsty: 3, homeless: 2,   // the last five multiply the base chance
  days: [8, 18],
  die: .0004, dieOld: .002,                 // per sick person per day; old means 55 or more
  cover: 100,                               // people one staffed level-1 apothecary looks after
  lessSick: .4, lessDeath: .75,             // what full apothecary cover takes off (sick people also recover twice as fast)
  fever: { minPop: 60, cool: 120, chance: .02, share: .08 }   // summer outbreak that runs through neighbouring houses
};
// Great works: late-game projects in three stages, one stage at a time. TWEAK costs, build days and the population each stage needs.
const STAGES = [{ gold: 3000, stone: 300, days: 60, pop: 150 }, { gold: 8000, stone: 800, days: 100, pop: 350 }, { gold: 18000, stone: 1600, days: 150, pop: 600 }];
const STONE_PRICE = 3;   // gold per stone bought through a market
const WORKS = {
  walls:     { name: 'City walls',       per: 'Each stage: defense +15% and +2.' },
  cathedral: { name: 'Great cathedral',  per: 'Each stage: mood +4.' },
  aqueduct:  { name: 'Grand aqueduct',   per: 'Each stage: farms +8%, wells +25%.' },
  road:      { name: "King's road",      per: 'Each stage: market sales +20%, settlers 8% faster.' }
};
const maxLv = id => BUILDINGS[id].max || 3;
// TWEAK: how many squares a building takes (1 if not listed). 4 = tall upgrades or many systems.
const FOOT = { hall: 4, keep: 4, barracks: 4, market: 4, farm: 2, manor: 2, stable: 2, armory: 2, chapel: 2, tavern: 2, smithy: 2, mill: 2, scribe: 2 };
const footOf = id => FOOT[id] || 1;
const siteShapes = id => footOf(id) === 4 ? [[2, 2]] : footOf(id) === 2 ? [[2, 1], [1, 2]] : [[1, 1]];
const openTile = t => !!t && !t.b && t.of === undefined && t.t === 'grass';
// the tile a building is recorded on, whichever of its squares you point at
const anchorOf = (s, x, y) => { const t = tileAt(s, x, y); return t && t.of !== undefined ? { x: t.of % s.size, y: t.of / s.size | 0 } : { x, y }; };
// a free site of the right shape that contains (x, y), or null
function sitesFor(s, id, x, y) {   // every way the building fits over (x, y)
  const out = [];
  for (const [w, h] of siteShapes(id)) for (let oy = 0; oy < h; oy++) for (let ox = 0; ox < w; ox++) {
    const ax = x - ox, ay = y - oy; let ok = true;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!openTile(tileAt(s, ax + i, ay + j))) ok = false;
    if (ok) out.push({ x: ax, y: ay, w, h });
  }
  return out;
}
function siteFor(s, id, x, y) { const a = sitesFor(s, id, x, y); return a.length ? a[(s.turn || 0) % a.length] : null; }
// every tile touching a site
function ringOf(s, x, y, w, h) { const a = []; for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { if (i >= 0 && j >= 0 && i < w && j < h) continue; const t = tileAt(s, x + i, y + j); if (t) a.push(t); } return a; }
function occupy(s, id, site) {
  const anchor = site.y * s.size + site.x;
  for (let j = 0; j < site.h; j++) for (let i = 0; i < site.w; i++) if (i || j) s.tiles[anchor + j * s.size + i].of = anchor;
  const t = s.tiles[anchor]; t.b = id; t.l = 1; if (site.w > 1 || site.h > 1) { t.w = site.w; t.h = site.h; }
}
function clearSite(s, t) {
  const anchor = s.tiles.indexOf(t);
  for (let j = 0; j < (t.h || 1); j++) for (let i = 0; i < (t.w || 1); i++) if (i || j) delete s.tiles[anchor + j * s.size + i].of;
  t.b = null; t.l = 1; delete t.w; delete t.h;
}
const workLv = (s, id) => (s.works && s.works[id]) || 0;
// better defense means smaller losses: cost multiplier from the defense-to-threat ratio q
const mitig = q => Math.max(.1, Math.min(1.25, 1.3 - .7 * q));

// building level multipliers: [level 1, level 2, level 3]
const LV = { out: [1, 1.7, 2.6], jobs: [1, 1.5, 2], upkeep: [1, 1.4, 2], cap: [1, 1.8, 3], house: [1, 1.5, 2.2] };
const UPGRADE = { costMult: [1.6, 3.2], extraStone: [20, 50], tech: ['masonry', 'guilds'] };

const SEASONS = [
  { name: 'Spring', farmLo: .3, farmHi: .8, hunger: 1.05, heat: .3, dark: .45, thirst: 1, graze: .4, outdoor: 1, farmJobs: 1, mood: 0, rats: .8, raid: .7,
    note: 'Planting. Farms ramp up slowly, foals are born, hunger is a little higher.' },
  { name: 'Summer', farmLo: .9, farmHi: 1.2, hunger: 1, heat: 0, dark: .3, thirst: 1.5, graze: .3, outdoor: 1, farmJobs: 1, mood: 3, rats: 1, raid: 1,
    note: 'Growing. Strong farms, short nights, people and horses drink more.' },
  { name: 'Autumn', farmLo: 2.2, farmHi: .6, hunger: 1, heat: .3, dark: .5, thirst: 1, graze: .8, outdoor: 1, farmJobs: 1, mood: 0, rats: 1.3, raid: 1.4,
    note: 'Harvest. Food floods in early, then tapers. Raiders and rats are most active.' },
  { name: 'Winter', farmLo: .1, farmHi: .1, hunger: 1.3, heat: 1, dark: .65, thirst: .8, graze: 1.3, outdoor: .7, farmJobs: .5, mood: -4, rats: 1.2, raid: .4,
    note: 'Cold. Farms nearly stop and half the farm jobs vanish. Eating, heating and lamps cost the most.' }
];
const WEATHER = {
  drought:  { name: 'Drought',        seasons: [1],    days: [10, 20], farm: .55, water: .5, mood: -2 },
  rain:     { name: 'Heavy rain',     seasons: [0, 2], days: [3, 6],   farm: .85, lumber: .8 },
  blizzard: { name: 'Blizzard',       seasons: [3],    days: [3, 6],   heat: 1.8, lumber: .5, mood: -4 },
  harvest:  { name: 'Golden harvest', seasons: [2],    days: [8, 14],  farm: 1.3, mood: 3 }
};

// cat = build tab. up = can be upgraded to level 3.
const BUILDINGS = {
  hall:     { name: 'Town hall', cost: {}, housing: 8, jobs: 8, note: 'Heart of the village. Homes 8, employs 8 clerks and servants, with a courtyard well and a little wood and knowledge.' },
  road:     { name: 'Road', cost: { gold: 2 }, cat: 'home', note: 'Workplaces beside a road get +10%.' },
  cottage:  { name: 'Cottage', cost: { gold: 20, wood: 20 }, housing: 5, up: 1, cat: 'home', note: 'Homes 5 (8 at level 2, 11 at level 3).' },
  manor:    { name: 'Townhouse', cost: { gold: 90, wood: 50, stone: 40 }, housing: 12, up: 1, tech: 'architecture', cat: 'home', note: 'Homes 12 (18, 26).' },
  well:     { name: 'Well', cost: { gold: 25, wood: 10 }, upkeep: .1, out: { water: 3 }, up: 1, cat: 'home', note: 'Draws 3 water a day. Homes beside the river drink free.' },
  farm:     { name: 'Farm', cost: { gold: 30, wood: 15 }, jobs: 2, upkeep: .2, out: { food: 2.4 }, up: 1, cat: 'land', note: 'Grows food, mostly in summer and autumn. +30% beside water. Half the jobs vanish in winter.' },
  fishery:  { name: 'Fishing hut', cost: { gold: 35, wood: 30 }, jobs: 2, upkeep: .2, out: { food: 1.5 }, up: 1, cat: 'land', note: 'Catches fish all year, even in winter. Must touch water.' },
  lumber:   { name: 'Lumber camp', cost: { gold: 35, wood: 10 }, jobs: 2, upkeep: .2, out: { wood: 1.2 }, up: 1, cat: 'land', note: 'Cuts wood for building and winter fuel. Needs forest beside it; +25% per forest tile.' },
  quarry:   { name: 'Quarry', cost: { gold: 60, wood: 40 }, jobs: 3, upkeep: .4, out: { stone: 1.2 }, tech: 'masonry', up: 1, cat: 'land', note: 'Cuts stone. Must touch rock.' },
  store:    { name: 'Storehouse', cost: { gold: 40, wood: 40 }, upkeep: .2, up: 1, cat: 'land', note: '+500 room for food, wood, stone, water and oil (900 and 1500 upgraded). Plan for winter.' },
  oilpress: { name: 'Oil press', cost: { gold: 70, wood: 40 }, jobs: 2, upkeep: .5, out: { oil: 2 }, tech: 'pressing', up: 1, cat: 'land', note: 'Presses lamp oil. Long nights burn it. Surplus sells at markets.' },
  mill:     { name: 'Watermill', cost: { gold: 120, wood: 60, stone: 30 }, jobs: 2, upkeep: .6, tech: 'milling', up: 1, cat: 'land', note: 'Farms +25%. Must touch water.' },
  scribe:   { name: 'Scriptorium', cost: { gold: 70, wood: 40 }, jobs: 2, upkeep: .6, out: { know: .8 }, up: 1, cat: 'craft', note: 'Produces knowledge for research.' },
  smithy:   { name: 'Smithy', cost: { gold: 130, wood: 40, stone: 50 }, jobs: 2, upkeep: .8, tech: 'iron', up: 1, cat: 'craft', note: 'Lumber and quarry +30%.' },
  market:   { name: 'Market', cost: { gold: 80, wood: 50 }, jobs: 3, upkeep: .5, tech: 'trade', up: 1, cat: 'trade', note: 'Serves 40 shoppers (72, 120 upgraded). Workers spend, you earn sales tax. Sells surplus goods.' },
  tavern:   { name: 'Tavern', cost: { gold: 90, wood: 60 }, jobs: 2, upkeep: .8, tech: 'brewing', up: 1, cat: 'trade', note: '+12 mood. Serves 25 shoppers.' },
  apothecary:{ name: 'Apothecary', cost: { gold: 80, wood: 45 }, jobs: 2, upkeep: .7, tech: 'herbalism', up: 1, cat: 'home', note: 'Looks after 100 people (180, 300 upgraded): fewer fall sick and they recover twice as fast.' },
  chapel:   { name: 'Chapel', cost: { gold: 100, wood: 40, stone: 30 }, jobs: 1, upkeep: .8, tech: 'masonry', up: 1, cat: 'trade', note: '+10 mood, and less crime.' },
  stable:   { name: 'Stable', cost: { gold: 70, wood: 60 }, jobs: 1, upkeep: .5, tech: 'husbandry', up: 1, cat: 'horse', note: 'Keeps 16 horses (29, 48 upgraded) and breeds more. Comes with 3 horses, which leave if you demolish it.' },
  wainwright:{ name: 'Wainwright', cost: { gold: 90, wood: 60, stone: 20 }, jobs: 2, upkeep: .5, tech: 'wheelwright', up: 1, cat: 'horse', note: 'Carts: each one stretches your horses further and adds 10% shopper room to markets (max 3).' },
  barracks: { name: 'Barracks', cost: { gold: 110, wood: 80 }, jobs: 8, upkeep: 1.2, tech: 'knighthood', up: 1, cat: 'guard',
    // TWEAK: barracks tiers. knight places per level, upkeep multiplier, fighting bonus, and what each upgrade costs
    max: 5, places: [8, 14, 20, 28, 36], upk: [1, 1.4, 2, 2.6, 3.2], fight: [1, 1.15, 1.3, 1.45, 1.6],
    upg: { costMult: [1.6, 3.2, 4.5, 6], extraStone: [20, 50, 100, 160], tech: ['masonry', 'iron', 'architecture', 'guilds'] },
    note: 'Upgrade to get more knights: 8, 14, 20, 28, then 36. Knights join by themselves and draw wages.' },
  armory:   { name: 'Armory', cost: { gold: 120, wood: 60, stone: 30 }, jobs: 2, upkeep: .8, out: { arms: .5 }, tech: 'armaments', up: 1, cat: 'guard', note: 'Forges arms from wood and stone. Armed knights fight twice as well.' },
  keep:     { name: 'Castle keep', cost: { gold: 1200, wood: 400, stone: 500 }, jobs: 6, upkeep: 3, tech: 'castle', cat: 'guard', note: 'The crown of your village. Needs storehouses to hold 500 stone.' }
};
const TECHS = {
  rotation:     { name: 'Crop rotation', cost: { know: 30, gold: 40 }, note: 'Farms +30%, and settlers arrive 10% faster.' },
  masonry:      { name: 'Masonry', cost: { know: 35, gold: 50 }, note: 'Unlocks quarry (Land tab) and chapel (Trade tab), and level 2 upgrades.' },
  trade:        { name: 'Trade charter', cost: { know: 40, gold: 60 }, note: 'Unlocks market (Trade tab). Settlers arrive 15% faster.' },
  husbandry:    { name: 'Animal husbandry', cost: { know: 30, gold: 40 }, note: 'Unlocks stables (Horses tab). Horses speed up work and lift mood at about 1 per 2.5 people. Leads to Wheelwright, Farriery and Warhorses.' },
  knighthood:   { name: 'Knighthood', cost: { know: 45, gold: 70 }, note: 'Unlocks barracks (Guard tab) and knights. Leads to Armaments and Warhorses.' },
  herbalism:    { name: 'Herbalism', cost: { know: 40, gold: 60 }, note: 'Unlocks apothecary (Homes tab), which keeps sickness down.' },
  pressing:     { name: 'Pressing', cost: { know: 35, gold: 50 }, need: ['rotation'], note: 'Unlocks oil press (Land tab).' },
  milling:      { name: 'Milling', cost: { know: 80, gold: 120 }, need: ['rotation'], note: 'Unlocks watermill (Land tab).' },
  iron:         { name: 'Ironworking', cost: { know: 100, gold: 150 }, need: ['masonry'], note: 'Unlocks smithy (Craft tab).' },
  brewing:      { name: 'Brewing', cost: { know: 70, gold: 100 }, need: ['trade'], note: 'Unlocks tavern (Trade tab). Settlers arrive 10% faster.' },
  architecture: { name: 'Architecture', cost: { know: 110, gold: 160 }, need: ['masonry'], note: 'Unlocks townhouse (Homes tab). Settlers arrive 15% faster.' },
  guilds:       { name: 'Guilds', cost: { know: 120, gold: 200 }, need: ['trade'], note: 'Taxes +25%, level 3 upgrades, and settlers arrive 10% faster.' },
  wheelwright:  { name: 'Wheelwright', cost: { know: 70, gold: 100 }, need: ['husbandry'], note: 'Unlocks wainwright (Horses tab) and carts.' },
  armaments:    { name: 'Armaments', cost: { know: 80, gold: 120 }, need: ['knighthood', 'masonry'], note: 'Unlocks armory (Guard tab), which forges arms for your knights.' },
  warhorses:    { name: 'Warhorses', cost: { know: 90, gold: 130 }, need: ['knighthood', 'husbandry'], note: 'Mounted knights hit 40% harder.' },
  farriery:     { name: 'Farriery', cost: { know: 100, gold: 150 }, need: ['husbandry', 'iron'], note: 'Horses eat 20% less and breed 40% faster.' },
  castle:       { name: 'Castle building', cost: { know: 250, gold: 400 }, need: ['iron', 'architecture', 'guilds'], note: 'Unlocks the castle keep (Guard tab).' }
};

/* Techs that make the village a more attractive place to settle. Each adds to how fast newcomers arrive (when there are free homes and mood is 50%+). */
const TECH_GROW = { rotation: .10, trade: .15, brewing: .10, architecture: .15, guilds: .10 };
const growMult = s => 1 + Object.keys(TECH_GROW).reduce((a, k) => a + (s.done[k] ? TECH_GROW[k] : 0), 0) + .08 * workLv(s, 'road');

// Research is slow and gated. Each tech takes days (more scriptoria speed it up) and needs buildings standing first.
const TECH_REQ = { herbalism: { well: 2 }, rotation: { farm: 3 }, masonry: { lumber: 1 }, trade: { store: 1 }, husbandry: { farm: 3 }, knighthood: { cottage: 5 }, pressing: { store: 1 }, milling: { farm: 4 },
  iron: { quarry: 1 }, brewing: { market: 1 }, architecture: { quarry: 1, cottage: 8 }, guilds: { market: 2 }, wheelwright: { stable: 1 }, armaments: { barracks: 1 },
  warhorses: { stable: 1, barracks: 1 }, farriery: { stable: 2 }, castle: { barracks: 1, store: 2 } };
for (const k in TECHS) { TECHS[k].req = TECH_REQ[k] || {}; TECHS[k].days = Math.round(10 + TECHS[k].cost.know * .4); }

/* ============ Helpers ============ */
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(i, j, k) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, k) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sm = t => t * t * (3 - 2 * t); const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k), u = sm(xf), v = sm(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, k) => vnoise(x / 6, y / 6, k) * .55 + vnoise(x / 3, y / 3, k + 7) * .3 + vnoise(x / 1.5, y / 1.5, k + 13) * .15;
const tileAt = (s, x, y) => x >= 0 && y >= 0 && x < s.size && y < s.size ? s.tiles[y * s.size + x] : null;
function around(s, x, y) { const a = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const t = tileAt(s, x + dx, y + dy); if (t) a.push(t); } return a; }
const count = (s, id) => s.tiles.reduce((n, t) => n + (t.b === id), 0);
const seasonIdx = s => Math.floor((s.day % CONFIG.yearDays) / CONFIG.seasonDays);
const season = s => SEASONS[seasonIdx(s)].name;
const farmCurve = s => { const k = SEASONS[seasonIdx(s)], d = (s.day % CONFIG.seasonDays) / CONFIG.seasonDays; return k.farmLo + (k.farmHi - k.farmLo) * d; };
const canPay = (s, cost) => Object.entries(cost).every(([k, v]) => s.res[k] >= v);
const pay = (s, cost) => Object.entries(cost).forEach(([k, v]) => s.res[k] -= v);
const unlocked = (s, id) => !BUILDINGS[id].tech || !!s.done[BUILDINGS[id].tech];
const housingOf = t => { const B = BUILDINGS[t.b]; return B.housing ? Math.round(B.housing * LV.house[t.l - 1]) : 0; };
const FIRST = ['Alda', 'Bram', 'Cedric', 'Dunstan', 'Edda', 'Fenn', 'Garrick', 'Hilda', 'Isolde', 'Jory', 'Kenric', 'Leofa', 'Mabel', 'Norbert', 'Odette', 'Piers', 'Quill', 'Rowan', 'Sybil', 'Tobin', 'Una', 'Wat', 'Yvain', 'Ysolt', 'Alric', 'Beatrix', 'Corwin', 'Dagny', 'Eadric', 'Freya'];
const LAST = ['Miller', 'Thatcher', 'Fletcher', 'Cooper', 'Hale', 'Marsh', 'Ashby', 'Wright', 'Barlow', 'Stone', 'Fenwick', 'Holt'];
function newPerson(s, age) { return { id: s.nextId++, name: FIRST[Math.random() * FIRST.length | 0] + ' ' + LAST[Math.random() * LAST.length | 0], age: age ?? 16 + (Math.random() * 30 | 0), home: -1, job: -1, armed: false }; }
function logEv(s, text, kind) { s.seq = (s.seq || 0) + 1; s.log.unshift({ seq: s.seq, day: s.day, text, kind: kind || '' }); if (s.log.length > 40) s.log.length = 40; }
const rand = (a, b) => a + Math.random() * (b - a);

/* ============ Map generation ============ */
function newGame(seed, gen) {
  gen = { ...CONFIG.gen, ...gen }; seed = seed || (1 + Math.random() * 1e6 | 0);
  const N = CONFIG.sizes[gen.size] || 24, r = rng(seed), so = Math.floor(r() * 9000), n = N * N;
  const tiles = [], w = [], m = [], f = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { tiles.push({ t: 'grass', b: null, l: 1, v: r() }); w.push(Math.abs(fbm(x, y, so) - .5)); m.push(fbm(x, y, so + 101)); f.push(fbm(x, y, so + 202) + (r() - .5) * .25); }
  const take = (key, want, eligible, type, low) => { const ids = []; for (let i = 0; i < n; i++) if (eligible(i)) ids.push(i); ids.sort((a, b) => low ? key[a] - key[b] : key[b] - key[a]); ids.slice(0, Math.round(n * want / 100)).forEach(i => tiles[i].t = type); };
  take(w, gen.water, () => true, 'water', true);
  take(m, gen.mountain, i => tiles[i].t === 'grass', 'rock', false);
  take(f, gen.forest, i => tiles[i].t === 'grass', 'forest', false);
  const hx = N >> 1, hy = N >> 1;
  for (let y = hy - 3; y <= hy + 3; y++) for (let x = hx - 3; x <= hx + 3; x++) tiles[y * N + x].t = 'grass';
  const near = (type, R) => { let c = 0; for (let y = hy - R; y <= hy + R; y++) for (let x = hx - R; x <= hx + R; x++) if (x >= 0 && y >= 0 && x < N && y < N && tiles[y * N + x].t === type) c++; return c; };
  const ensure = (type, min, R) => { let guard = 0; while (near(type, R) < min && guard++ < 40) { const a = r() * 6.28, d = 5 + r() * (R - 5), cx = Math.round(hx + Math.cos(a) * d), cy = Math.round(hy + Math.sin(a) * d); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = tileAt({ size: N, tiles }, cx + dx, cy + dy); if (t && t.t === 'grass' && r() < .8) t.t = type; } } };
  ensure('forest', 8, 9); ensure('rock', 5, 11);
  occupy({ size: N, tiles }, 'hall', { x: hx, y: hy, w: 2, h: 2 });
  const s = { v: 2, seed, size: N, gen, tiles, hall: { x: hx, y: hy }, day: 0, res: { ...CONFIG.start }, people: [], nextId: 1, horses: 0, foal: 0, growth: 0, tax: 'Normal', policy: { relief: false, works: false }, done: {}, rs: null, mood: 60, crime: 8, weather: null, pending: null, last: {}, disrupt: null, raids: 0, log: [], seq: 0, won: false, delta: {} };
  delete s.res.pop;
  for (let i = 0; i < CONFIG.start.pop; i++) { const p = newPerson(s, 20 + i * 3); p.home = hy * N + hx; s.people.push(p); }
  assign(s);
  return s;
}

/* ============ Slots, assignments ============ */
function slotsOf(s, t) {
  const B = BUILDINGS[t.b]; if (!B || !B.jobs) return 0;
  const se = SEASONS[seasonIdx(s)]; let n = B.places ? B.places[t.l - 1] : B.jobs * LV.jobs[t.l - 1];
  if (t.b === 'farm') n *= se.farmJobs;
  if (t.b === 'lumber' || t.b === 'quarry') n *= se.outdoor;
  if (t.b !== 'barracks' && t.b !== 'keep') n *= CONFIG.taxLevels[s.tax].jobs;
  return Math.max(1, Math.round(n));
}
function releaseKnight(s, p) { if (p.armed) { p.armed = false; s.res.arms++; } }
function assign(s) {
  const N = s.size, T = s.tiles, P = s.people, cap = [], slots = [], homeList = [], jobList = [], barr = [];
  T.forEach((t, i) => { if (!t.b) return; const h = housingOf(t); if (h) { cap[i] = h; homeList.push(i); } const j = slotsOf(s, t); if (j) { slots[i] = j; jobList.push(i); if (t.b === 'barracks') barr.push(i); } });
  const homeless = [];
  for (const p of P) { if (p.home >= 0 && cap[p.home] > 0) cap[p.home]--; else { p.home = -1; homeless.push(p); } }
  let k = 0; for (const p of homeless) { while (k < homeList.length && cap[homeList[k]] <= 0) k++; if (k >= homeList.length) break; p.home = homeList[k]; cap[homeList[k]]--; }
  const free = [];
  for (const p of P) {
    const wa = p.age >= CONFIG.workAge && p.age < CONFIG.retireAge;
    if (p.job >= 0 && T[p.job].b !== 'barracks') releaseKnight(s, p);
    if (!wa) { if (p.job >= 0) releaseKnight(s, p); p.job = -1; continue; }
    if (p.job === -2) p.job = -1;
    if (p.job >= 0 && slots[p.job] > 0) slots[p.job]--; else { if (p.job >= 0) releaseKnight(s, p); p.job = -1; free.push(p); }
  }
  // barracks recruit the unemployed first, then pull a few workers off their jobs
  let open = 0;
  for (const i of barr) while (slots[i] > 0 && free.length) { const p = free.pop(); p.job = i; slots[i]--; }
  for (const i of barr) open += Math.max(0, slots[i]);
  if (open > 0) {
    let poach = 3, off = Math.random() * P.length | 0;
    for (let q = 0; q < P.length && poach > 0 && open > 0; q++) {
      const p = P[(q + off) % P.length];
      if (p.job < 0 || T[p.job].b === 'barracks') continue;
      const bi = barr.find(i => slots[i] > 0); if (bi === undefined) break;
      slots[p.job]++; p.job = bi; slots[bi]--; poach--; open--;
    }
  }
  const open2 = jobList.filter(i => slots[i] > 0 && T[i].b !== 'barracks').map(i => ({ i, x: i % N, y: (i / N) | 0 }));
  for (const p of free) {
    if (p.job >= 0) continue;
    const hx = p.home >= 0 ? p.home % N : s.hall.x, hy = p.home >= 0 ? (p.home / N) | 0 : s.hall.y;
    let best = null, bd = 1e9;
    for (const o of open2) { if (slots[o.i] <= 0) continue; const d = Math.abs(o.x - hx) + Math.abs(o.y - hy); if (d < bd) { bd = d; best = o; } }
    if (!best) break; p.job = best.i; slots[best.i]--;
  }
  if (s.policy.works) { let room = Math.round(8 + P.length * .04); for (const p of P) { if (room <= 0) break; if (p.job === -1 && p.age >= CONFIG.workAge && p.age < CONFIG.retireAge) { p.job = -2; room--; } } }
  for (const p of P) if (p.job >= 0 && T[p.job].b === 'barracks' && !p.armed && s.res.arms >= 1) { s.res.arms--; p.armed = true; }
}

/* ============ Report: everything the village makes and needs today ============ */
function report(s) {
  const N = s.size, T = s.tiles, P = s.people, pop = P.length, se = SEASONS[seasonIdx(s)], wx = s.weather ? WEATHER[s.weather.k] : {}, tl = CONFIG.taxLevels[s.tax];
  const staff = [], n = {}, ls = {}, lm = {};
  let retired = 0, labor = 0, employed = 0, laborers = 0, homeless = 0, knights = 0, armed = 0, sick = 0, sickAtWork = 0;
  for (const p of P) {
    if (p.home < 0) homeless++;
    if (p.sick) sick++;
    if (p.age >= CONFIG.retireAge) { retired++; continue; }
    if (p.age < CONFIG.workAge) continue;
    labor++;
    if (p.job >= 0) { employed++; if (p.sick && T[p.job].b !== 'barracks') sickAtWork++; else staff[p.job] = (staff[p.job] || 0) + 1; if (T[p.job].b === 'barracks') { knights++; if (p.armed) armed++; } }
    else if (p.job === -2) { employed++; laborers++; if (p.sick) sickAtWork++; }
  }
  let housing = 0, jobs = 0, upkeep = 0, cap = CONFIG.baseStorage, horseCap = 0, mktCap = 0, riverHomes = 0, care = 0;
  T.forEach((t, i) => {
    if (!t.b) return; const B = BUILDINGS[t.b], L = t.l - 1;
    n[t.b] = (n[t.b] || 0) + 1; ls[t.b] = (ls[t.b] || 0) + t.l; lm[t.b] = Math.max(lm[t.b] || 0, t.l);
    const h = housingOf(t); housing += h; jobs += slotsOf(s, t); upkeep += (B.upkeep || 0) * (B.upk || LV.upkeep)[L];
    if (t.b === 'store') cap += CONFIG.storeRoom * LV.cap[L]; if (t.b === 'stable') horseCap += 16 * LV.cap[L];
    if (t.b === 'apothecary') { const sl = slotsOf(s, t); care += SICK.cover * LV.cap[L] * Math.min(1, (staff[i] || 0) / sl); }
    if (t.b === 'market') mktCap += 40 * LV.cap[L]; if (t.b === 'tavern') mktCap += 25 * LV.cap[L];
    if (h && ringOf(s, i % N, (i / N) | 0, t.w || 1, t.h || 1).some(a => a.t === 'water')) riverHomes += h;
  });
  const horses = s.horses, cov = pop ? horses / pop + .03 * Math.min(5, ls.wainwright || 0) : 0, m = Math.min(1, cov / CONFIG.horsesPerPerson), mob = pop < 20 ? 1 : .85 + .25 * m;
  const out = { food: 0, wood: .8 + laborers * .08, stone: 0, know: .4, water: 2 + riverHomes * .05 * (wx.water || 1), oil: 0, arms: 0 };
  const curve = farmCurve(s) * (wx.farm || 1);
  T.forEach((t, i) => {
    const B = t.b && BUILDINGS[t.b]; if (!B || !B.out) return;
    const L = t.l - 1, x = i % N, y = (i / N) | 0, sl = slotsOf(s, t), st = sl ? Math.min(1, (staff[i] || 0) / sl) : 1, near = ringOf(s, x, y, t.w || 1, t.h || 1);
    let mlt = LV.out[L] * st * mob * (near.some(a => a.b === 'road') ? 1.1 : 1);
    if (t.b === 'farm') mlt *= curve * (near.some(a => a.t === 'water') ? 1.3 : 1) * (s.done.rotation ? 1.3 : 1) * (n.mill ? 1.25 : 1) * (1 + .08 * workLv(s, 'aqueduct'));
    else if (t.b === 'lumber') mlt *= (.75 + .25 * near.filter(a => a.t === 'forest').length) * se.outdoor * (wx.lumber || 1) * (n.smithy ? 1.3 : 1);
    else if (t.b === 'quarry') mlt *= se.outdoor * (n.smithy ? 1.3 : 1);
    else if (t.b === 'well') mlt = LV.out[L] * (wx.water || 1) * (1 + .25 * workLv(s, 'aqueduct'));
    for (const k in B.out) out[k] += B.out[k] * mlt;
  });
  const unemp = Math.max(0, labor - employed), rate = labor ? unemp / labor : 0, relief = s.policy.relief;
  const earning = employed - sickAtWork, cover = pop ? Math.min(1, care / pop) : 0;
  const spend = (earning * CONFIG.spendPerWorker + (relief ? unemp * .05 : 0)) * tl.spend;
  const mcap = mktCap * (1 + .1 * Math.min(3, n.wainwright || 0));
  const starving = s.res.food <= 0;   // starving people pay no tax of any kind
  const disr = s.disrupt && s.day < s.disrupt.until ? s.disrupt.mult : 1, commerce = starving ? 0 : Math.min(spend, mcap) * CONFIG.salesShare * mob * disr * (1 + .2 * workLv(s, 'road'));
  const tax = starving ? 0 : 1 + (earning * CONFIG.taxPerWorker + (unemp + sickAtWork) * CONFIG.taxPerIdle) * tl.inc * (s.done.guilds ? 1.25 : 1);
  const wages = knights * CONFIG.knightWage + laborers * CONFIG.worksWage + (relief ? unemp * CONFIG.reliefPay : 0);
  const eat = pop * CONFIG.foodPerPerson * se.hunger + horses * CONFIG.horseFood * se.graze * (s.done.farriery ? .8 : 1);
  const drink = pop * CONFIG.waterPerPerson * se.thirst + horses * CONFIG.horseWater * se.thirst;
  const heat = pop * CONFIG.firewoodPerPerson * se.heat * (wx.heat || 1);
  const lamp = Math.max(0, pop - CONFIG.lampFreeFolk) * CONFIG.lampOilPerPerson * se.dark;
  const res = s.res, why = [['Settled life', 50]];
  why.push(res.food > 0 ? ['Full bellies', 10] : ['Starving', -35]);
  why.push(res.water > 0 ? ['Clean water', 5] : ['Thirst', -15]);
  if (se.heat >= .5 && res.wood <= 0) why.push(['Cold homes', -10]);
  if (pop > CONFIG.lampFreeFolk && res.oil <= 0) why.push(['Dark nights', -6]);
  if (n.chapel) why.push(['Chapel', 8 + 2 * lm.chapel]);
  if (n.tavern) why.push(['Tavern', 10 + 2 * lm.tavern]);
  if (n.keep) why.push(['Castle pride', 10]);
  if (workLv(s, 'cathedral')) why.push(['Cathedral', 4 * workLv(s, 'cathedral')]);
  if (tl.mood) why.push([s.tax + ' taxes', tl.mood]);
  if (se.mood) why.push([se.name, se.mood]);
  if (wx.mood) why.push([wx.name, wx.mood]);
  if (pop >= 20) why.push(['Horses', Math.round(10 * m) - 5]);
  if (rate > .08 && pop >= 10) why.push(['Unemployment', -Math.min(20, Math.round((rate - .08) * 70 * (relief ? .5 : 1)))]);
  if (sick > pop * .03 && pop >= SICK.fromPop) why.push(['Sickness', -Math.min(8, Math.round(sick / pop * 50))]);
  if (s.crime >= 10) why.push(['Crime', -Math.round(s.crime / 10)]);
  if (homeless > 2) why.push(['Homeless', -Math.min(10, Math.round(homeless / Math.max(1, pop) * 40))]);
  if (res.gold < 1 && upkeep + wages > tax + commerce) why.push(['Unpaid wages', -20]);
  if (pop > 60 && !n.tavern && !n.chapel) why.push(['Nothing to do', -Math.min(15, Math.round((pop - 60) / 3))]);
  const happy = Math.max(0, Math.min(100, why.reduce((a, b) => a + b[1], 0)));
  const aq = 1 + .2 * (lm.armory || 0), mounted = knights && horses >= knights ? (s.done.warhorses ? 1.4 : 1.15) : 1, bm = BUILDINGS.barracks.fight[(lm.barracks || 1) - 1];
  const defense = (armed + .5 * (knights - armed)) * aq * mounted * bm * (1 + .15 * workLv(s, 'walls')) + pop * .01 + 2 * workLv(s, 'walls');
  return { sick, sickAtWork, cover, starving, n, ls, lm, pop, housing, jobs, employed, unemp, labor, rate, retired, laborers, homeless, knights, armed, defense, upkeep, wages, tax, commerce, disr, spend, mcap, cap, horseCap, horses, cov, m, mob, out, eat, drink, heat, lamp, why, happy, se, wx, aq, mounted };
}

/* ============ Daily step ============ */
/* stage 0: fine. 1: people are leaving. 2: last warning. s.abandoned ends the village. */
const sickDays = () => Math.round(rand(SICK.days[0], SICK.days[1]));
function sickTick(s, r) {
  let died = 0;
  for (const p of s.people.slice()) {
    if (!p.sick) continue;
    if (Math.random() < (p.age >= 55 ? SICK.dieOld : SICK.die) * (1 - SICK.lessDeath * r.cover)) { s.people.splice(s.people.indexOf(p), 1); releaseKnight(s, p); died++; continue; }
    p.sick -= Math.random() < r.cover ? 2 : 1; if (p.sick <= 0) delete p.sick;
  }
  if (died) logEv(s, died === 1 ? 'Someone died of a sickness.' : died + ' people died of sickness.', 'death');
  if (s.people.length < SICK.fromPop || s.day < SICK.fromDay) return;
  const res = s.res, winter = SEASONS[seasonIdx(s)].name === 'Winter', ease = 1 - SICK.lessSick * r.cover;
  const chance = SICK.base * ease * (winter ? SICK.winter : 1) * (SEASONS[seasonIdx(s)].heat >= .5 && res.wood <= 0 ? SICK.cold : 1) * (res.food <= 0 ? SICK.hungry : 1) * (res.water <= 0 ? SICK.thirsty : 1);
  for (const p of s.people) if (!p.sick && Math.random() < chance * (p.home < 0 ? SICK.homeless : 1)) p.sick = sickDays();
  const F = SICK.fever;
  if (season(s) === 'Summer' && s.people.length >= F.minPop && s.day - (s.last.fever ?? -999) >= F.cool && Math.random() < F.chance) {
    s.last.fever = s.day; const N = s.size, first = s.people[Math.random() * s.people.length | 0];
    const far = p => p.home < 0 || first.home < 0 ? 99 : Math.abs(p.home % N - first.home % N) + Math.abs((p.home / N | 0) - (first.home / N | 0));
    let k = Math.max(3, Math.round(s.people.length * F.share * ease)), got = 0;
    for (const p of s.people.slice().sort((a, b) => far(a) - far(b))) { if (got >= k) break; if (!p.sick) { p.sick = sickDays(); got++; } }
    logEv(s, 'Summer fever is running from house to house: ' + got + ' people are sick.' + (r.cover >= 1 ? ' The apothecaries are on it.' : ''), 'warn');
  }
}
function collapseTick(s) {
  const bad = s.res.food <= 0 || s.res.water <= 0 || s.mood < COLLAPSE.mood;
  s.collapse = Math.max(0, (s.collapse || 0) + (bad ? 1 : -COLLAPSE.recover));
  const was = s.stage || 0;
  if (!s.collapse) { s.stage = 0; s.stageSeen = 0; if (was) logEv(s, 'The village has recovered.', 'win'); return; }
  if (s.collapse >= COLLAPSE.endAt) { s.abandoned = true; logEv(s, 'The last families packed their carts. The village is abandoned.', 'loss'); return 'lost'; }
  const now = s.collapse >= COLLAPSE.finalAt ? 2 : s.collapse >= COLLAPSE.warnAt ? 1 : 0;
  if (now > was) { s.stage = now; logEv(s, now === 1 ? 'Families are talking of leaving.' : 'The village is close to being abandoned.', 'warn'); }
}
const collapseCause = s => s.res.food <= 0 ? 'food' : s.res.water <= 0 ? 'water' : report(s).happy < COLLAPSE.mood ? 'mood' : '';   // today's mood, not yesterday's
const aidDays = s => Math.max(0, (s.aidDay === undefined ? -COLLAPSE.aidWait : s.aidDay) + COLLAPSE.aidWait - s.day);   // days until aid can be asked again
function sendAid(s) {
  if (s.abandoned) return 'Too late'; if (!s.stage) return 'The village is not in danger'; if (aidDays(s)) return 'Help came too recently';
  const A = COLLAPSE.aid, r = report(s); s.aidDay = s.day; s.res.gold += A.gold;
  for (const k of ['wood', 'food', 'water']) s.res[k] = Math.min(r.cap, s.res[k] + A[k] + (k === 'wood' ? 0 : r.pop * 2));
  logEv(s, 'The neighbouring abbey sent carts of food, water, timber and coin.', 'win'); return '';
}
function weatherTick(s) {
  const si = seasonIdx(s);
  if (s.weather) { if (--s.weather.left <= 0) { logEv(s, WEATHER[s.weather.k].name + ' has passed.', 'weather'); s.weather = null; } return; }
  if (Math.random() < .025) {
    const ok = Object.keys(WEATHER).filter(k => WEATHER[k].seasons.includes(si)); if (!ok.length) return;
    const k = ok[Math.random() * ok.length | 0], w = WEATHER[k]; s.weather = { k, left: Math.round(rand(w.days[0], w.days[1])) };
    logEv(s, w.name + ' (' + s.weather.left + ' days).', 'weather');
  }
}
function removePeople(s, want, filter) {
  const pool = s.people.filter(filter || (() => true)); let gone = 0;
  while (gone < want && pool.length) { const p = pool.splice(Math.random() * pool.length | 0, 1)[0]; const i = s.people.indexOf(p); if (i >= 0) { s.people.splice(i, 1); gone++; } }
  return gone;
}
function burnSomething(s) {
  const ids = []; s.tiles.forEach((t, i) => { if (t.b && t.b !== 'hall' && t.b !== 'keep') ids.push(i); });
  if (!ids.length) return ''; const t = s.tiles[ids[Math.random() * ids.length | 0]], nm = BUILDINGS[t.b].name; clearSite(s, t); return nm;
}
function defeatLoot(s, f) { const r = s.res, lost = {}; for (const k of ['food', 'gold', 'wood']) { lost[k] = Math.round(r[k] * f); r[k] -= lost[k]; } return lost; }
function wreckArms(s, f) { const lost = Math.round(s.res.arms * f); s.res.arms -= lost; let k = 0; for (const p of s.people) if (p.armed && Math.random() < f) { p.armed = false; k++; } return { lost, k }; }
function disrupt(s, days, mult) { const cur = s.disrupt && s.day < s.disrupt.until ? s.disrupt : null; s.disrupt = { until: Math.max(s.day + days, cur ? cur.until : 0), mult: Math.min(mult, cur ? cur.mult : 1) }; }
const knightFilter = s => p => p.job >= 0 && s.tiles[p.job].b === 'barracks';
function resolveBattle(s) {
  const P = s.pending; s.pending = null; s.raids++;
  const r = report(s), A = P.str * rand(.9, 1.1), D = r.defense, q = D / A, foe = 'An orc war-band';
  const kLost = f => removePeople(s, Math.min(r.knights, Math.round(A * f)), knightFilter(s));
  const tag = 'Defense ' + D.toFixed(1) + ' vs ' + A.toFixed(1) + '.';
  if (q >= 1) beat(s);
  if (q >= 1.3) { const k = kLost(.05), g = Math.round(A * 4); s.res.gold += g; logEv(s, foe + ' broke on your lines. ' + tag + (k ? ' Lost ' + k + ' knights.' : '') + ' Spoils: ' + g + ' gold.', 'win'); }
  else if (q >= 1) { const k = kLost(.15); logEv(s, foe + ' was driven off. ' + tag + (k ? ' Lost ' + k + ' knights.' : ''), 'win'); }
  else if (q >= .6) { const k = kLost(.3), l = defeatLoot(s, .1 * mitig(q)); logEv(s, foe + ' fought through and looted. ' + tag + ' Lost ' + l.gold + ' gold, ' + l.food + ' food, ' + l.wood + ' wood.' + (k ? ' Lost ' + k + ' knights.' : ''), 'loss'); }
  else {
    const k = kLost(.4), l = defeatLoot(s, (s.raids < 2 ? .15 : .25) * mitig(q)), d = removePeople(s, Math.min(Math.round(r.pop * .08), Math.round(A * .4)), p => !knightFilter(s)(p));
    let burned = ''; if (s.raids >= 2) { burned = burnSomething(s); if (q < .3) burned += ' and ' + burnSomething(s); }
    logEv(s, foe + ' overran the village. ' + tag + ' Lost ' + l.gold + ' gold, ' + l.food + ' food, ' + l.wood + ' wood; ' + d + ' villagers died' + (k ? ', ' + k + ' knights' : '') + (burned.trim() ? '; burned: ' + burned : '') + '.', 'loss');
  }
}
function resolveInvasion(s) {
  const P = s.pending; s.pending = null; s.invasions = (s.invasions || 0) + 1;
  const r = report(s), A = P.str * rand(.9, 1.1), D = r.defense, q = D / A, foe = "A rival lord's army";
  const kLost = f => removePeople(s, Math.min(r.knights, Math.round(A * f * .5)), knightFilter(s));
  const tag = 'Defense ' + D.toFixed(1) + ' vs ' + A.toFixed(1) + '.';
  if (q >= 1) beat(s);
  if (q >= 1.3) { const k = kLost(.05), g = Math.round(A * 6); s.res.gold += g; logEv(s, foe + ' broke on your walls. ' + tag + (k ? ' Lost ' + k + ' knights.' : '') + ' Ransom: ' + g + ' gold.', 'win'); }
  else if (q >= 1) { const k = kLost(.15), w = wreckArms(s, .15); logEv(s, foe + ' was beaten back, at a price. ' + tag + ' Battle wear: ' + w.lost + ' arms.' + (k ? ' Lost ' + k + ' knights.' : ''), 'win'); }
  else if (q >= .6) { const k = kLost(.3), w = wreckArms(s, .5), t = Math.round(s.res.gold * .1 * mitig(q)); s.res.gold -= t; disrupt(s, 15, .6); logEv(s, foe + ' breached the lines. ' + tag + ' Weapons smashed: ' + w.lost + ' arms, ' + w.k + ' knights disarmed. Tribute ' + t + ' gold. Trade roads cut for 15 days.' + (k ? ' Lost ' + k + ' knights.' : ''), 'loss'); }
  else {
    const k = kLost(.4), w = wreckArms(s, .9), t = Math.round(s.res.gold * .25 * mitig(q)), d = removePeople(s, Math.round(r.pop * .05), p => !knightFilter(s)(p));
    s.res.gold -= t; disrupt(s, 30, .4); let burned = burnSomething(s); if (q < .3) burned += ' and ' + burnSomething(s);
    logEv(s, foe + ' sacked the village. ' + tag + ' Armory emptied (' + w.lost + ' arms, ' + w.k + ' knights disarmed). Tribute ' + t + ' gold. Trade cut for 30 days. ' + d + ' villagers died' + (k ? ', ' + k + ' knights' : '') + (burned.trim() ? '; burned: ' + burned : '') + '.', 'loss');
  }
}
/* ---------- answering a raid warning: fight (default), pay tribute, or hide ---------- */
const tributeCost = s => { const P = s.pending, R = RAID[P.type]; return Math.round(Math.max(P.str * R.tributeFlat, s.res.gold * R.tributeShare) * (1 + RAID.tributeRise * (s.tributes || 0))); };
const hideBurns = s => s.pending.type === 'invasion' || s.raids >= 1;
const hideShare = s => { const P = s.pending, R = RAID[P.type]; return P.type === 'orcs' && !s.raids ? R.firstHideLoot : R.hideLoot; };
function raidWhy(s, plan) {
  if (!s.pending) return 'No raiders in sight';
  if (plan === 'tribute' && s.res.gold < tributeCost(s)) return 'Not enough gold';
  return '';
}
function answerRaid(s, plan) {
  const why = raidWhy(s, plan); if (why) return why;
  const P = s.pending;
  if (plan !== 'tribute') { P.plan = plan; return ''; }
  const g = tributeCost(s); s.res.gold -= g; s.tributes = (s.tributes || 0) + 1;
  if (P.type === 'orcs') s.raids++; else s.invasions = (s.invasions || 0) + 1;
  s.pending = null; logEv(s, 'Paid ' + g + ' gold in tribute. ' + (P.type === 'orcs' ? 'The orcs' : "The rival lord's army") + ' turned back.', 'loss');
  return '';
}
function resolveHide(s) {
  const P = s.pending, R = RAID[P.type], f = hideShare(s), burns = hideBurns(s); s.pending = null;
  if (P.type === 'orcs') s.raids++; else s.invasions = (s.invasions || 0) + 1;
  const food = Math.round(s.res.food * f), wood = Math.round(s.res.wood * f); s.res.food -= food; s.res.wood -= wood;
  const burned = burns ? burnSomething(s) : ''; if (R.cut) disrupt(s, R.cut, R.cutMult);
  logEv(s, (P.type === 'orcs' ? 'Orcs' : "A rival lord's army") + ' ransacked the stores while everyone hid. No one died. Lost ' + food + ' food, ' + wood + ' wood.' + (burned ? ' Burned: ' + burned + '.' : '') + (R.cut ? ' Trade cut for ' + R.cut + ' days.' : ''), 'loss');
}
const beat = s => { s.tributes = Math.max(0, (s.tributes || 0) - 1); };   // winning a fight brings the next tribute price down
// TWEAK: raid strength. It grows with people and days, but the first fight is small,
// each later one may be at most `rise` stronger, and `max` is the ceiling (two full barracks with arms can beat it).
const THREAT = {
  orcs:     { base: 2, perPop: 1 / 30, perDay: 1 / 200, first: 2.5, rise: 4,  max: 45 },
  invasion: { base: 6, perPop: 1 / 20, perDay: 1 / 150, first: 9,   rise: 12, max: 80 }
};
const raidStr = (s, type, pop) => { const T = THREAT[type], fought = (type === 'orcs' ? s.raids : s.invasions) || 0; return Math.min(T.max, T.base + pop * T.perPop + s.day * T.perDay, T.first + T.rise * fought); };
function eventOk(s, k, r) { const R = EVENT_RULES[k]; return r.pop >= R.minPop && s.day >= R.minDay && s.day - (s.last[k] ?? -999) >= R.cool; }
function threats(s, r) {
  const se = SEASONS[seasonIdx(s)], roll = (k, m = 1) => Math.random() < EVENT_RULES[k].chance * m, mark = k => s.last[k] = s.day;
  const blizzard = s.weather && s.weather.k === 'blizzard';
  if (s.pending) { s.pending.eta = s.pending.day - s.day; if (s.day >= s.pending.day) (s.pending.plan === 'hide' ? resolveHide : s.pending.type === 'orcs' ? resolveBattle : resolveInvasion)(s); }
  else if (!blizzard && eventOk(s, 'invasion', r) && roll('invasion')) {
    mark('invasion'); const str = raidStr(s, 'invasion', r.pop) * rand(.85, 1.15);
    s.pending = { type: 'invasion', day: s.day + EVENT_RULES.invasion.warn, str, eta: EVENT_RULES.invasion.warn };
    logEv(s, "A rival lord's army is marching on you. Scouts say about " + (str * .8).toFixed(0) + ' to ' + (str * 1.2).toFixed(0) + ' strength, arriving in ' + EVENT_RULES.invasion.warn + ' days.', 'warn');
  } else if (!blizzard && eventOk(s, 'orcs', r) && roll('orcs', se.raid)) {
    mark('orcs'); const str = raidStr(s, 'orcs', r.pop) * rand(.85, 1.15);
    s.pending = { type: 'orcs', day: s.day + EVENT_RULES.orcs.warn, str, eta: EVENT_RULES.orcs.warn };
    logEv(s, 'An orc war-band is sighted. Scouts say about ' + (str * .8).toFixed(0) + ' to ' + (str * 1.2).toFixed(0) + ' strength, arriving in ' + EVENT_RULES.orcs.warn + ' days.', 'warn');
  }
  if (eventOk(s, 'rats', r) && roll('rats', se.rats)) {
    mark('rats'); const q = r.knights * .6 / (1 + r.pop / 60), lost = Math.round(s.res.food * rand(.08, .2) * mitig(q)); s.res.food -= lost;
    logEv(s, 'Rats in the granaries. ' + (r.knights ? r.knights + ' knights investigated the cellars. ' : 'No knights to investigate. ') + 'Lost ' + lost + ' food.', 'rats');
  }
  if (s.horses >= EVENT_RULES.thieves.minHorses && eventOk(s, 'thieves', r) && roll('thieves')) {
    mark('thieves'); const q = r.defense / (1.5 + s.horses / 30), stolen = Math.min(s.horses, Math.max(1, Math.round(s.horses * rand(.15, .35) * mitig(q))));
    s.horses -= stolen; logEv(s, 'Horse thieves hit the stables. ' + (r.knights ? 'Mounted knights gave chase. ' : '') + 'Lost ' + stolen + ' horses.', 'loss');
  }
  if (r.n.market && eventOk(s, 'blockade', r) && roll('blockade')) {
    mark('blockade'); const q = r.defense / (2 + r.pop / 50), m = mitig(q), days = Math.round(rand(12, 25) * m), toll = Math.round(s.res.gold * rand(.03, .08) * m);
    if (days < 3) logEv(s, 'Bandits massed on the trade road but your knights scattered them.', 'win');
    else { s.res.gold -= toll; disrupt(s, days, 1 - .6 * m); logEv(s, 'Bandits blockaded the trade road for ' + days + ' days. Paid ' + toll + ' gold in tolls. Sales are down.', 'loss'); }
  }
  const riotRisk = r.happy < 42 || r.rate > .22 || s.res.food <= 0;
  if (riotRisk && eventOk(s, 'riot', r) && Math.random() < EVENT_RULES.riot.chance * (r.rate > .22 ? 1.5 : 1) * 1) {
    mark('riot'); const S = 1.5 + r.pop / 60 * (1 + Math.max(0, 45 - r.happy) / 40), q = r.defense / S;
    if (q >= 1) { const g = Math.round(s.res.gold * .02); s.res.gold -= g; logEv(s, 'A riot flared in the square. The ' + (r.knights ? 'knights' : 'militia') + ' put it down. Lost ' + g + ' gold.', 'riot'); }
    else { const g = Math.round(s.res.gold * .08 * mitig(q)), b = burnSomething(s); s.res.gold -= g; logEv(s, 'Rioters ran wild' + (b ? ' and burned a ' + b : '') + '. Lost ' + g + ' gold.', 'loss'); }
  }
}
function step(s) {
  if (s.abandoned) return 'lost';
  const res = s.res; weatherTick(s);
  if (s.day > 0 && s.day % CONFIG.yearDays === 0) s.people.forEach(p => p.age++);
  for (const p of s.people.slice()) if (p.age >= 60 && Math.random() < (p.age - 58) * .00012) { s.people.splice(s.people.indexOf(p), 1); }
  assign(s);
  const r = report(s), before = { ...res }, se = r.se;
  let ak = 1; if (r.out.arms > 0) { ak = Math.min(1, res.wood / (r.out.arms * .6), res.stone / (r.out.arms * .3)); res.wood -= r.out.arms * .6 * ak; res.stone -= r.out.arms * .3 * ak; }
  res.food += r.out.food - r.eat; res.wood += r.out.wood - r.heat; res.stone += r.out.stone; res.know += r.out.know;
  res.water += r.out.water - r.drink; res.oil += r.out.oil - r.lamp; res.arms = Math.min(300, res.arms + r.out.arms * ak);
  res.gold += r.tax + r.commerce - r.upkeep - r.wages;
  const mk = 3 * (r.ls.market || 0);
  if (mk) {
    let room = mk;
    if (res.food > r.cap * .5) { const x = Math.min(room, res.food - r.cap * .5); res.food -= x; res.gold += x * .6; room -= x; }
    for (const [k, line, price] of [['wood', .8, .4], ['stone', .8, .4], ['oil', .7, .5]]) if (room > 0 && res[k] > r.cap * line) { const x = Math.min(room, res[k] - r.cap * line); res[k] -= x; res.gold += x * price; room -= x; }
  }
  for (const k of ['food', 'wood', 'stone', 'water', 'oil']) res[k] = Math.max(0, Math.min(r.cap, res[k]));
  res.gold = Math.max(0, res.gold - s.people.length * .012 * s.crime / 100);
  // horses
  if (res.food <= 0 && s.horses > 0) s.horses = Math.max(0, s.horses - Math.ceil(s.horses * .05));
  else if (s.horses > r.horseCap) s.horses -= Math.ceil((s.horses - r.horseCap) * .1);
  else if (r.horseCap && s.horses >= 2) { s.foal += s.horses * CONFIG.stableBreed * (s.done.farriery ? 1.4 : 1) * (se.name === 'Spring' ? 2 : 1); while (s.foal >= 1 && s.horses < r.horseCap) { s.horses++; s.foal--; } if (s.horses >= r.horseCap) s.foal = 0; }
  researchTick(s); worksTick(s); sickTick(s, r);
  // people
  const pop = s.people.length, hungry = res.food <= 0, thirsty = res.water <= 0, cold = se.heat >= .5 && res.wood <= 0;
  s.mood = r.happy;
  if ((hungry || thirsty || cold) && pop > 4 && Math.random() < .3) { removePeople(s, 1); logEv(s, hungry ? 'Someone starved.' : thirsty ? 'Someone died of thirst.' : 'Someone froze.', 'death'); }
  const spare = r.housing - pop; let imm = 1; if (r.rate > .3) imm = 0; else if (r.rate > .2) imm = .3; else if (r.rate > .1) imm = .7;
  if (hungry || thirsty) s.growth -= .35; else if (r.happy < 35) s.growth -= .15; else if (r.rate > .3 && pop > 8) s.growth -= .05;
  else if (spare > 0 && r.happy >= 50) s.growth += (.12 + (r.happy - 50) / 100) * imm * growMult(s);
  while (s.growth >= 1) { s.growth--; if (s.people.length < r.housing) s.people.push(newPerson(s)); }
  while (s.growth <= -1) { s.growth++; if (s.people.length > 2) { if (!removePeople(s, 1, p => p.job < 0)) removePeople(s, 1, p => !(p.job >= 0 && s.tiles[p.job].b === 'barracks')); } }
  // crime
  const kn = r.pop ? r.knights / r.pop * 100 : 0;
  const target = Math.max(0, Math.min(100, 8 + r.rate * 90 + Math.max(0, 50 - r.happy) * .8 - kn * 6 * (r.knights ? (.6 + .4 * r.armed / r.knights) : 0) - (r.n.chapel ? 4 : 0) - (s.policy.relief ? 6 : 0) + (res.oil <= 0 && pop > CONFIG.lampFreeFolk ? 10 : 0)));
  s.crime += (target - s.crime) * .06;
  threats(s, r);
  s.delta = {}; for (const k in res) s.delta[k] = res[k] - before[k];
  s.day++;
  if (collapseTick(s) === 'lost') return 'lost';
  if (!s.won && r.n.keep && s.people.length >= CONFIG.winPopulation) { s.won = true; return 'win'; }
}

/* ============ Player actions ============ */
function whyNot(s, id, x, y) {
  const t = tileAt(s, x, y), B = BUILDINGS[id];
  if (!t) return 'Off the map'; if (!unlocked(s, id)) return 'Research ' + TECHS[B.tech].name + ' first';
  if (t.b || t.of !== undefined) return 'Something is already there'; if (t.t !== 'grass') return 'Needs open grass (clear forest first)';
  const site = siteFor(s, id, x, y); if (!site) return 'Needs ' + footOf(id) + ' open grass squares together';
  const near = ringOf(s, site.x, site.y, site.w, site.h);
  if (id === 'lumber' && !near.some(n => n.t === 'forest')) return 'Must touch forest';
  if (id === 'quarry' && !near.some(n => n.t === 'rock')) return 'Must touch rock';
  if ((id === 'mill' || id === 'fishery') && !near.some(n => n.t === 'water')) return 'Must touch water';
  if (id === 'keep' && count(s, 'keep')) return 'You already have a keep';
  if (!canPay(s, B.cost)) return 'Not enough ' + Object.keys(B.cost).filter(k => s.res[k] < B.cost[k]).map(k => k === 'know' ? 'knowledge' : k).join(' or ');
  return '';
}
function build(s, id, x, y) { const why = whyNot(s, id, x, y); if (why) return why; const site = siteFor(s, id, x, y); pay(s, BUILDINGS[id].cost); occupy(s, id, site); if (id === 'stable') s.horses += 3; assign(s); return ''; }
function upCost(id, lvl) { const c = {}, U = BUILDINGS[id].upg || UPGRADE, f = U.costMult[lvl - 1]; for (const [k, v] of Object.entries(BUILDINGS[id].cost)) c[k] = Math.ceil(v * f); c.stone = (c.stone || 0) + U.extraStone[lvl - 1]; return c; }
function upgradeWhy(s, t) {
  const B = BUILDINGS[t.b]; if (!B.up) return 'Cannot be upgraded'; if (t.l >= maxLv(t.b)) return 'Fully upgraded';
  const need = (B.upg || UPGRADE).tech[t.l - 1]; if (!s.done[need]) return 'Research ' + TECHS[need].name + ' for level ' + (t.l + 1);
  const c = upCost(t.b, t.l); if (!canPay(s, c)) return 'Not enough ' + Object.keys(c).filter(k => s.res[k] < c[k]).join(' or ');
  return '';
}
function upgrade(s, x, y) { ({ x, y } = anchorOf(s, x, y)); const t = tileAt(s, x, y); if (!t || !t.b) return 'Nothing there'; const w = upgradeWhy(s, t); if (w) return w; pay(s, upCost(t.b, t.l)); t.l++; assign(s); return ''; }
function demolish(s, x, y) {
  ({ x, y } = anchorOf(s, x, y)); const t = tileAt(s, x, y); if (!t) return 'Off the map';
  if (t.b === 'hall') return 'The town hall stays';
  if (t.b) { const half = {}; for (const [k, v] of Object.entries(BUILDINGS[t.b].cost)) half[k] = v; for (let l = 1; l < t.l; l++) for (const [k, v] of Object.entries(upCost(t.b, l))) half[k] = (half[k] || 0) + v; for (const k in half) s.res[k] += Math.floor(half[k] / 2); if (t.b === 'stable') s.horses = Math.max(0, s.horses - 3); clearSite(s, t); assign(s); return ''; }
  if (t.t === 'forest') { if (s.res.gold < 5) return 'Clearing costs 5 gold'; s.res.gold -= 5; s.res.wood += 12; t.t = 'grass'; return ''; }
  return 'Nothing to clear';
}
const researchSpeed = s => { let ls = 0; for (const t of s.tiles) if (t.b === 'scribe') ls += t.l; return Math.min(2, 1 + .12 * Math.max(0, ls - 1)); };
const gateMissing = (s, id) => Object.entries(TECHS[id].req).filter(([b, n]) => count(s, b) < n).map(([b, n]) => n + ' ' + BUILDINGS[b].name + (n > 1 ? 's' : ''));
function researchWhy(s, id) {
  const T = TECHS[id]; if (s.done[id]) return 'Already learned';
  if (s.rs) return 'Already researching ' + TECHS[s.rs.id].name;
  const m = (T.need || []).filter(n => !s.done[n]); if (m.length) return 'Needs ' + m.map(n => TECHS[n].name).join(', ');
  const g = gateMissing(s, id); if (g.length) return 'Build ' + g.join(' and ') + ' first';
  if (!canPay(s, T.cost)) return 'Not enough ' + Object.keys(T.cost).filter(k => s.res[k] < T.cost[k]).map(k => k === 'know' ? 'knowledge' : k).join(' or ');
  return '';
}
function research(s, id) { if (researchWhy(s, id)) return false; const T = TECHS[id]; pay(s, T.cost); s.rs = { id, left: T.days, total: T.days }; return true; }
function researchTick(s) {
  if (!s.rs) return null; s.rs.left -= researchSpeed(s); if (s.rs.left > 0) return null;
  const id = s.rs.id; s.done[id] = true; s.rs = null; logEv(s, 'Discovery: ' + TECHS[id].name + '. ' + TECHS[id].note, 'tech'); return id;
}
function workWhy(s, id) {
  if (!s.done.masonry) return 'Research Masonry first';
  const lv = workLv(s, id); if (lv >= STAGES.length) return 'Complete';
  if (s.wk) return s.wk.id === id ? 'Being built' : 'Masons are busy with the ' + WORKS[s.wk.id].name.toLowerCase();
  const c = STAGES[lv]; if (s.people.length < c.pop) return 'Needs ' + c.pop + ' people';
  const short = ['gold', 'stone'].filter(k => s.res[k] < c[k]); return short.length ? 'Not enough ' + short.join(' or ') : '';
}
function startWork(s, id) { if (workWhy(s, id)) return false; const c = STAGES[workLv(s, id)]; pay(s, { gold: c.gold, stone: c.stone }); s.wk = { id, left: c.days, total: c.days }; return true; }
function worksTick(s) {
  if (!s.wk || --s.wk.left > 0) return;
  const id = s.wk.id; s.works = { ...s.works, [id]: workLv(s, id) + 1 }; s.wk = null;
  logEv(s, WORKS[id].name + ': stage ' + s.works[id] + ' of ' + STAGES.length + ' finished.', 'tech');
}
// buy up to k stone through a market, limited by gold and storage room; returns how much arrived
function buyStone(s, k) { const r = report(s); if (!r.n.market) return 0; const n = Math.max(0, Math.floor(Math.min(k, r.cap - s.res.stone, s.res.gold / STONE_PRICE))); s.res.gold -= n * STONE_PRICE; s.res.stone += n; return n; }
function buyHorse(s, k) { const r = report(s); let b = 0; while (b < k && s.horses < r.horseCap && s.res.gold >= CONFIG.horseBuy) { s.res.gold -= CONFIG.horseBuy; s.horses++; b++; } return b; }
