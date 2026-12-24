const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 385, height: 490 }, deviceScaleFactor: 2 });
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/../index.html'); await pg.evaluate(() => localStorage.clear()); await pg.reload(); await pg.waitForTimeout(400);
  const t0 = Date.now(); await pg.tap ? null : null;
  await pg.click('[data-title=intro]'); await pg.waitForTimeout(1500);
  const ms = await pg.evaluate(() => ({ song: playing && playing.name, notes: getSong('intro').ev.length, samples: bank.size }));
  for (const [n, T] of [['a', 3], ['b', 10], ['c', 18], ['d', 24], ['e', 28.5], ['f', 35], ['g', 46.5]]) { await pg.evaluate(T => { intro.hold = T; }, T); await pg.waitForTimeout(800); await pg.screenshot({ path: __dirname + '/intro_' + n + '.png' }); }
  const frame = await pg.evaluate(() => { const g = document.querySelector('#intro canvas').getContext('2d'), out = []; for (const T of [5, 16, 25, 33, 43]) { const a = performance.now(); for (let i = 0; i < 20; i++) Paint.frame(g, T); g.getImageData(0, 0, 1, 1); out.push(+((performance.now() - a) / 20).toFixed(1)); } return out; });
  await pg.click('#intro [data-skip]');
  const after = await pg.evaluate(() => ({ gone: !document.getElementById('intro'), title: titleOpen }));
  console.log(JSON.stringify(ms), 'ms per frame', JSON.stringify(frame), JSON.stringify(after), 'errors', JSON.stringify(errs));
  await b.close();
})();
