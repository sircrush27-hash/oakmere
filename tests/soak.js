// long random session in the real page: build, upgrade, demolish, tap panels, answer every card; looks for crashes and bad numbers
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [w, h] of [[385, 490], [1100, 720]]) {
    const pg = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('file://' + __dirname + '/../index.html'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(400);
    await pg.evaluate(() => { quickStart(); speed = 0; });
    let last;
    for (let round = 0; round < 60; round++) {
      last = await pg.evaluate(round => {
        const R = n => Math.random() * n | 0, ids = Object.keys(BUILDINGS).filter(k => k !== 'hall');
        if (round % 10 === 1) for (const k of ['gold', 'wood', 'stone', 'know', 'food', 'water', 'oil']) S.res[k] += 800;
        for (let d = 0; d < 80; d++) {
          for (let i = 0; i < 4; i++) { const id = ids[R(ids.length)], x = S.hall.x - 8 + R(17), y = S.hall.y - 8 + R(17); if (tileAt(S, x, y)) build(S, id, x, y); }
          if (d % 9 === 0) { const x = S.hall.x - 8 + R(17), y = S.hall.y - 8 + R(17); upgrade(S, x, y); if (Math.random() < .2) demolish(S, x, y); }
          for (const t in TECHS) research(S, t);
          step(S); afterTick();
          while (splashOpen) { const c = document.querySelector('#splash [data-plan]:not([disabled]), #splash [data-end]:not([disabled]), #spOk'); if (!c) break; c.click(); if (splashOpen && (ask === 'fail' || ask === 'lost')) chooseEnd(ask === 'lost' ? 'again' : 'self'); else if (splashOpen && ask === 'raid') chooseRaid('fight'); }
          if (S.abandoned) { reset(newGame(S.seed + 1, S.gen)); }
        }
        const views = ['realm', 'tech', 'new', null]; drawer = views[R(4)]; panelMode = ''; panelHtml = ''; const occ = []; S.tiles.forEach((t, i) => { if (t.b) occ.push(i); }); const i = occ[R(occ.length)];
        sel = round % 2 ? { x: i % S.size, y: i / S.size | 0 } : { pid: S.people[R(S.people.length)].id }; hud();
        const nums = [...Object.values(S.res), S.horses, S.crime, S.mood, report(S).defense];
        return { day: S.day, pop: S.people.length, sick: S.people.filter(p => p.sick).length, nan: nums.some(v => !Number.isFinite(v)) };
      }, round);
      if (last.nan) { bad++; console.log('bad number', JSON.stringify(last)); break; }
      if (round % 6 === 0) await pg.waitForTimeout(60);
    }
    console.log(w + 'x' + h, JSON.stringify(last), 'errors', errs.length, errs.slice(0, 3)); bad += errs.length; await pg.close();
  }
  console.log(bad ? 'SOAK FAILED' : 'soak ok'); await b.close();
})();
