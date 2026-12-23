const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 385, height: 490 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/../index.html'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(400);
  const R = [], ok = (n, v) => R.push([n, !!v]);
  await pg.evaluate(() => { quickStart(); speed = 4; const N = S.size; const t = tileAt(S, S.hall.x + 2, S.hall.y); t.t = 'grass'; t.b = 'keep'; t.l = 1;
    for (let i = 0; i < 28; i++) for (let j = 0; j < 4; j++) { const c = tileAt(S, 2 + i, 2 + j); c.t = 'grass'; c.b = 'manor'; c.l = 3; }
    while (S.people.length < 1001) S.people.push(newPerson(S, 25)); Object.assign(S.res, { food: 600, water: 600, wood: 600 }); step(S); afterTick(); });
  await pg.waitForTimeout(800); await pg.screenshot({ path: __dirname + '/win.png' });
  const a = await pg.evaluate(() => ({ won: S.won, ask, speed, text: $('splash').textContent, shown: !$('splash').hidden }));
  ok('won', a.won); ok('card shown and paused', a.shown && a.ask === 'won' && a.speed === 0); ok('card has the totals', /town of renown/.test(a.text) && /Discoveries/.test(a.text) && /Great works/.test(a.text));
  await pg.click('#spOk'); ok('keep building resumes', await pg.evaluate(() => $('splash').hidden && speed === 4));
  ok('shown only once', await pg.evaluate(() => { step(S); afterTick(); return ask !== 'won'; }));
  await pg.evaluate(() => { splashQ = []; splashOpen = false; $('splash').hidden = true; S.wonSeen = false; winCard(); }); await pg.waitForTimeout(700);
  await pg.click('#spQuit'); ok('back to title works and saves', await pg.evaluate(() => titleOpen && $('splash').hidden && readSlot(1) && readSlot(1).won && readSlot(1).wonSeen));
  ok('no page errors', !errs.length);
  for (const [n, v] of R) if (!v) console.log('FAIL', n);
  console.log(R.filter(r => r[1]).length + '/' + R.length + ' checks passed', errs.slice(0, 3));
  await b.close();
})();
