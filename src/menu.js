/* ============ Title screen, save slots and the guided first game ============ */
const SLOTS = [1, 2, 3], slotKey = n => 'oakmere-slot-' + n;
let slot = 0, titleOpen = false;   // slot 0 means nothing is being saved yet (the title screen is up)

function readSlot(n) { try { const j = JSON.parse(store.get(slotKey(n))); if (j && j.v === 2 && j.people) return j; } catch (e) {} return null; }
function moveOldSave() {   // the single save from earlier versions becomes slot 1
  const old = store.get(KEY); if (old && !store.get(slotKey(1))) { store.set(slotKey(1), old); store.del(KEY); }
}
const summary = s => `Year ${Math.floor(s.day / CONFIG.yearDays) + 1}, ${season(s).toLowerCase()} · ${s.people.length} people · ${Math.floor(s.res.gold)} gold${s.abandoned ? ' · abandoned' : s.tut !== undefined ? ' · in tutorial' : ''}`;

function showTitle(view = 'main', confirm = 0) {
  titleOpen = true; speed = 0; playMusic('title'); const el = $('title'); el.hidden = false;
  const any = SLOTS.some(n => readSlot(n));
  const btn = (act, name, text = '', cls = '', off = false) => `<button class="choice ${cls}" data-title="${act}" ${off ? 'disabled' : ''}><b>${name}</b>${text ? `<span>${text}</span>` : ''}</button>`;
  if (!el.firstElementChild) el.innerHTML = '<div class="tstage">' + titleArt() + '<div class="tname"><h2>Oakmere</h2><p>Raise a village into a town of renown</p></div><div class="tmenu"></div></div><button class="tmus" data-musbtn="1"></button>';
  musLabel();
  el.dataset.view = view;
  let h = '<div class="card title">';
  if (view === 'main') h += btn('new', 'New game', 'With a guided first village') + btn('cont', 'Continue', any ? 'Pick a saved village' : 'No saved villages yet', '', !any) + '<button class="back" data-title="intro">Watch the opening</button>';
  else {
    const making = view === 'new';
    h += `<p>${making ? 'Choose a slot for your new village.' : 'Choose a village.'}</p>`;
    for (const n of SLOTS) {
      const s = readSlot(n);
      if (making) h += btn('make:' + n, confirm === n ? `Tap again to erase slot ${n}` : `Slot ${n}`, s ? summary(s) : 'Empty', confirm === n ? 'danger' : '');
      else h += btn('load:' + n, `Slot ${n}`, s ? summary(s) : 'Empty', '', !s);
    }
    h += '<button class="back" data-title="back">Back</button>';
  }
  el.querySelector('.tmenu').innerHTML = h + '</div>';
}
function closeTitle() { titleOpen = false; $('title').hidden = true; playMusic('build'); }
function openGame(n, game) {
  slot = n; closeTitle(); speed = 1; reset(game);
  menuOpen = false; $('menu').hidden = true; buildMenu();
  if (S.tut !== undefined) { speed = 0; tutEnter(); }
  hud();
  if (S.pending && !S.pending.plan) { S.pending.asked = true; raidCard(); }
  if (S.abandoned || S.stage) failCard();
}
function newVillage(n, tutorial = true) {
  const game = newGame(null, gen); if (tutorial) game.tut = 0;
  msgs = []; openGame(n, game); dirty = true; flush();
}
function quitToTitle() { flush(); slot = 0; drawer = null; tool = null; sel = null; armed = null; menuOpen = false; $('menu').hidden = true; hud(); showTitle(); }
function musLabel() { const b = document.querySelector('.tmus'); if (b) { b.textContent = '♪ Music ' + (musicOn() ? 'on' : 'off'); b.setAttribute('aria-pressed', musicOn()); } }
$('title').addEventListener('click', e => {
  if (e.target.closest('[data-musbtn]')) { store.set('oakmere-mus', musicOn() ? '0' : '1'); musicSync(); musLabel(); return; }
  const b = e.target.closest('[data-title]'); if (!b) return; const [act, n] = b.dataset.title.split(':');
  if (act === 'new') showTitle('new'); else if (act === 'cont') showTitle('cont'); else if (act === 'back') showTitle(); else if (act === 'intro') playIntro(() => playMusic('title'));
  else if (act === 'load') openGame(+n, readSlot(+n));
  else if (act === 'make') { if (readSlot(+n) && !b.classList.contains('danger')) showTitle('new', +n); else { newVillage(+n); playIntro(() => playMusic('build')); } }
});

/* ---------- the guided first game ---------- */
// A step is either read-and-tap (no "done"), or waits for you to do something ("done" turns true).
const BUILD_WHY = {
  farm: 'People eat every day. A farm grows food.', lumber: 'Wood builds things and heats homes. A lumber camp must touch forest.',
  cottage: 'New settlers only come when a home is free.', well: 'Everyone drinks. A well draws water.', scribe: 'A scriptorium earns knowledge, which pays for research.'
};
const buildStep = id => ({ title: 'Build a ' + BUILDINGS[id].name.toLowerCase(), build: id, done: () => count(S, id) > 0 });
const TUTORIAL = [
  { title: 'Welcome, steward', text: 'Your goal: a castle keep and 1000 people. This walk-through shows one full round of how to get there. Time is paused.' },
  { title: 'Your stores', text: 'The top bar shows what you own. ▲ means it is rising, ▼ falling. Never let food or water hit zero.', hi: () => '#stats' },
  { title: 'Look around', text: 'Drag the map to move. Pinch, or use + and −, to zoom.', hi: () => '#zoom' },
  buildStep('farm'), buildStep('lumber'), buildStep('cottage'), buildStep('well'),
  { title: 'Your people work', text: 'Villagers take jobs by themselves. Workers pay tax, which is your gold. Idle people barely pay.' },
  buildStep('scribe'),
  { title: 'Let time run', text: 'Tap the speed button (1×, 4×, 10×) until it moves fast. Wait for 35 knowledge.', hi: () => speed ? '' : '#bSpd', done: () => S.res.know >= TECHS.masonry.cost.know || !!S.done.masonry || !!(S.rs), note: () => `Knowledge ${Math.floor(Math.min(S.res.know, TECHS.masonry.cost.know))} of ${TECHS.masonry.cost.know}` },
  { title: 'Research Masonry', text: 'Research unlocks new buildings. Open Tech and tap Masonry.', hi: () => drawer === 'tech' ? '[data-tech=masonry]' : '#bTech', done: () => !!S.done.masonry || !!(S.rs) },
  { title: 'Wait for the discovery', text: 'Close Tech and let time run. The village works while you wait.', hi: () => drawer ? '#bTech' : speed ? '' : '#bSpd', done: () => !!S.done.masonry, note: () => S.rs ? `${Math.ceil(S.rs.left / researchSpeed(S))} days left` : '' },
  { title: 'Seasons', text: 'Farms boom in autumn and nearly stop in winter. Stock food and wood before the cold.' },
  { title: 'Raids (practice)', text: 'Later, raiders are spotted days ahead and the game pauses. Try one. Nothing is at stake now. What do you do?', choices: {
    Fight: 'Knights meet them. Strong defense wins spoils. Weak defense means losses.', Tribute: 'Gold buys them off. No one is hurt, and the price rises each time.', Hide: 'No one dies and gold is safe, but they raid your food and wood.' } },
  { title: 'If things go wrong', text: 'Long hunger, thirst or misery can empty a village. You get two warnings and a chance to fix it first.' },
  { title: 'That is the loop', text: 'Feed, house, employ, research, defend, then grow bigger. The bar here will always suggest your next move.' }
];
let tutPick = '', tutDay = 0, tutSpot = null;
const tutStep = () => S.tut === undefined ? null : TUTORIAL[S.tut];
function spotFor(id) {   // the valid tile nearest the town hall, to point at
  let best = null, bd = 1e9;
  for (let y = 0; y < S.size; y++) for (let x = 0; x < S.size; x++) {
    if (whyNot(S, id, x, y)) continue;
    const t = tileAt(S, x, y), d = Math.hypot(x - S.hall.x, y - S.hall.y) + (t.t === 'grass' ? 0 : 9) + (x + y < S.hall.x + S.hall.y ? 1.5 : 0);
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}
function tutEnter() {
  const s = tutStep(); tutPick = ''; tutSpot = null; if (!s) return;
  if (s.build) { speed = 0; tutSpot = spotFor(s.build); if (tutSpot) { const [ix, iy] = iso(tutSpot.x, tutSpot.y); const [hx, hy] = iso(S.hall.x, S.hall.y); cam.x = (ix + hx) / 2; cam.y = (iy + hy) / 2; } }
}
function tutGo(to) {
  if (to >= TUTORIAL.length) { delete S.tut; speed = 1; say('Tutorial complete. The village is yours.', 'win'); }
  else { S.tut = to; tutEnter(); }
  dirty = true; flush(); hud();
}
// which control to point at while building: Build, then the tab, then the building, then the map
function buildHint(id) {
  const B = BUILDINGS[id];
  if (tool === id) return ['Now tap the glowing tile, then tap it again.', ''];
  if (!menuOpen) return ['Tap Build.', '#bBuild'];
  if (cat !== B.cat) return [`Tap the ${CATS.find(c => c[0] === B.cat)[1]} tab.`, `#tabs [data-cat=${B.cat}]`];
  return [`Tap ${B.name}.`, `#tray [data-id=${id}]`];
}
function tutHtml() {
  const s = tutStep(); let body = s.text || '', extra = '';
  if (s.build) body = `${BUILD_WHY[s.build]}<b class="tdo">👉 ${buildHint(s.build)[0]}</b>`;
  if (s.note && s.note()) extra += `<div class="tnote">${s.note()}</div>`;
  if (s.choices) extra += '<div class="tpick">' + Object.keys(s.choices).map(k => `<button data-pick="${k}" aria-pressed="${tutPick === k}">${k}</button>`).join('') + '</div>' + (tutPick ? `<div class="tnote">${s.choices[tutPick]}</div>` : '');
  const ready = s.done ? s.done() : !s.choices || !!tutPick;
  return `<div class="tut"><div class="thead"><b>${s.title}</b><span>${S.tut + 1} of ${TUTORIAL.length}</span></div><div>${body}</div>${extra}<div class="tbtns"><button data-tut="skip" class="skip">Skip tutorial</button>${ready ? `<button data-tut="next" class="next">${S.tut === TUTORIAL.length - 1 ? 'Start playing' : 'Next'}</button>` : '<span class="wait">Your turn</span>'}</div></div>`;
}
function tutMark() {   // put the pulsing outline on whatever the current step is about
  for (const e of document.querySelectorAll('.tut-hi')) e.classList.remove('tut-hi');
  const s = tutStep(); $('app').classList.toggle('tutoring', !!s && !titleOpen); if (!s || titleOpen) return;
  const q = s.build ? buildHint(s.build)[1] : s.hi ? s.hi() : ''; if (!q) return;
  const el = document.querySelector(q); if (!el) return; el.classList.add('tut-hi');
  if (q.startsWith('[data-tech') && tutPick !== q) { tutPick = q; el.scrollIntoView({ block: 'center' }); }
}
$('top').addEventListener('click', e => {
  const t = e.target.closest('[data-tut]'), c = e.target.closest('[data-pick]');
  if (c) { tutPick = c.dataset.pick; hud(); }
  else if (t) tutGo(t.dataset.tut === 'skip' ? TUTORIAL.length : S.tut + 1);
});
// a finished building moves the walk-through on by itself
function tutAuto() { const s = tutStep(); if (s && s.build && s.done()) { tool = null; armed = null; menuOpen = false; $('menu').hidden = true; tutGo(S.tut + 1); return true; } return false; }

/* ---------- start ---------- */
function quickStart() { if (!titleOpen) return; if (readSlot(1)) openGame(1, readSlot(1)); else newVillage(1, false); }   // used by the tests
function start(data) {
  try { const g2 = JSON.parse(store.get(GKEY)); if (g2) gen = { ...gen, ...g2 }; } catch (e) {}
  moveOldSave();
  if (data && data.S) { slot = data.slot || 1; reset(data.S); buildMenu(); hud(); }
  else { reset(newGame(1234, gen)); speed = 0; buildMenu(); hud(); showTitle(); }
  requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => (slot ? { S, slot } : {}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
