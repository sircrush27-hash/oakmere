const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d');
const KEY = 'oakmere-v2', GKEY = 'oakmere-gen', MKEY = 'oakmere-menu';
let S, rep, tool = null, speed = 1, cam = { x: 0, y: 0, z: 1 }, hover = null, armed = null, drawer = null, sel = null, cat = 'home', menuOpen = false;
let msgs = [], acc = 0, walkers = [], confirmNew = false, seenSeq = 0, dirty = false, panelHtml = '', panelMode = '', pressing = false, gen = { ...CONFIG.gen }, byId = new Map(), fx = [];
const mem = {};   // used when the browser will not keep storage
const store = { get(k) { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return mem[k] ?? null; }, set(k, v) { mem[k] = String(v); try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} } };
const NAMES = { gold: 'gold', wood: 'wood', stone: 'stone', know: 'knowledge', food: 'food' };
const ABBR = { gold: 'g', wood: 'w', stone: 's', know: 'k' };
const costHtml = (c, bad) => Object.entries(c).map(([k, v]) => `<span${S && S.res[k] < v ? ' class="short"' : ''}>${v}${ABBR[k] || k}</span>`).join(' ') || 'free';
function upFx(id, l) { const B = BUILDINGS[id], p = [], r = (a) => Math.round((a[l] / a[l - 1] - 1) * 100);
  if (B.places) return 'more knights: ' + B.places[l - 1] + ' to ' + B.places[l];
  if (B.out) p.push('output +' + r(LV.out) + '%'); if (B.housing) p.push('homes ' + Math.round(B.housing * LV.house[l - 1]) + ' to ' + Math.round(B.housing * LV.house[l]));
  if (B.jobs) p.push('jobs ' + Math.round(B.jobs * LV.jobs[l - 1]) + ' to ' + Math.round(B.jobs * LV.jobs[l])); if (/^(store|stable|apothecary)$/.test(id)) p.push('capacity +' + r(LV.cap) + '%'); if (B.upkeep) p.push('upkeep +' + r(LV.upkeep) + '%'); return p.join(', '); }
const costText = c => Object.entries(c).map(([k, v]) => v + ' ' + NAMES[k]).join(', ') || 'Free';
const CATS = [['home', 'Homes'], ['land', 'Land'], ['craft', 'Craft'], ['trade', 'Trade'], ['horse', 'Horses'], ['guard', 'Guard']];

function say(m, kind) { msgs.push({ m, kind: kind || '', t: performance.now() }); msgs = msgs.slice(-4); }
const seenNow = () => new Set([...Object.keys(S.done), ...workKeys()]);
const workKeys = () => Object.keys(S.works || {}).flatMap(id => Array.from({ length: S.works[id] }, (_, i) => 'work:' + id + ':' + (i + 1)));
const index = () => { byId = new Map(S.people.map(p => [p.id, p])); };
function flush() { if (!dirty || !slot) return; store.set(slotKey(slot), JSON.stringify(S)); dirty = false; }
setInterval(flush, 4000); addEventListener('pagehide', flush);

/* ---------- camera ---------- */
const iso = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
const zoom = f => { cam.z = Math.max(.08, Math.min(2.4, cam.z * f)); };
function center() { const [ix, iy] = iso(S.hall.x, S.hall.y); cam.x = ix; cam.y = iy; cam.z = cv.clientWidth < 600 ? .5 : .8; }
function fit() { const N = S.size, W = cv.clientWidth, H = cv.clientHeight; cam.x = 0; cam.y = N * TH / 2 - 60; cam.z = Math.max(.08, Math.min(W / (N * TW + 120), H / (N * TH + 260))); }
function pick(px, py) {
  const wx = (px - cv.clientWidth / 2) / cam.z + cam.x, wy = (py - cv.clientHeight / 2) / cam.z + cam.y;
  const x = Math.floor((wx / (TW / 2) + wy / (TH / 2)) / 2 + .5), y = Math.floor((wy / (TH / 2) - wx / (TW / 2)) / 2 + .5);
  return tileAt(S, x, y) ? { x, y } : null;
}
const alphaCache = new WeakMap();
function alphaAt(cv2, x, y) {
  if (x < 0 || y < 0 || x >= cv2.width || y >= cv2.height) return 0;
  let d = alphaCache.get(cv2); if (!d) { try { d = cv2.getContext('2d').getImageData(0, 0, cv2.width, cv2.height).data; } catch (e) { d = false; } alphaCache.set(cv2, d); }
  return d ? d[((y | 0) * cv2.width + (x | 0)) * 4 + 3] : 255;
}
function pickBuilding(px, py) {   // the building whose drawn pixels are under the tap, so a roof selects its own house and not the tile behind it
  const wx = (px - cv.clientWidth / 2) / cam.z + cam.x, wy = (py - cv.clientHeight / 2) / cam.z + cam.y, p = pick(px, py); if (!p) return null;
  const c = []; for (let dx = -2; dx <= 4; dx++) for (let dy = -2; dy <= 4; dy++) { const t = tileAt(S, p.x + dx, p.y + dy); if (t && t.b && t.b !== 'road') c.push([p.x + dx, p.y + dy, t]); }
  const front = ([x, y, t]) => x + (t.w || 1) + y + (t.h || 1); c.sort((a, b) => front(b) - front(a));
  for (const [x, y, t] of c) { const [cx, cy] = artAt(x, y, t.w, t.h), a = siteArt(t.b, t, seasonIdx(S), 0); if (alphaAt(a.s, (wx - cx) / a.k + a.ax, (wy - cy) / a.k + a.ay) > 40) return { x, y }; }
  const q = anchorOf(S, p.x, p.y); return tileAt(S, q.x, q.y).b ? q : null;
}
function toScreen(wx, wy) { const [ix, iy] = iso(wx, wy); return [(ix - cam.x) * cam.z + cv.clientWidth / 2, (iy - cam.y) * cam.z + cv.clientHeight / 2]; }

/* ---------- drawing (pixel-art sprites from art.js) ---------- */
function poly(pts, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); }
const diamond = (cx, cy, s = 1) => [[cx, cy - TH / 2 * s], [cx + TW / 2 * s, cy], [cx, cy + TH / 2 * s], [cx - TW / 2 * s, cy]];
const TREE_SPOTS = [[18, -6, 0], [-24, 2, 1], [2, 18, 2]];   // world px offsets, drawn back to front
function nbMask(x, y, f) { let m = 0; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { const t = tileAt(S, x + dx, y + dy); if (t && f(t)) m |= 1 << i; }); return m; }
function roadMask(x, y) { let m = 0; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { const t = tileAt(S, x + dx, y + dy); if (t && (t.b || t.of !== undefined)) m |= 1 << i; }); return m; }
function drawBuilding(id, cx, cy, t, x, y, frame) {
  if (id === 'road') { blit(g, roadSprite(x != null ? roadMask(x, y) : 0), cx, cy, ...ANCH.ground); return; }
  const a = siteArt(id, t, seasonIdx(S), frame); blit(g, a.s, cx, cy, a.ax, a.ay, false, a.k); return a;
}
/* ---------- build, upgrade and demolish effects (world-space pixel particles) ---------- */
let parts = [];
function fxAt(kind, x, y) {
  const [cx, cy] = iso(x, y), R = Math.random, add = o => { if (parts.length < 260) parts.push(Object.assign({ life: 0 }, o)); };
  if (kind === 'place') for (let i = 0; i < 16; i++) { const a = R() * 6.283, s = 18 + R() * 40; add({ x: cx + Math.cos(a) * 20, y: cy + Math.sin(a) * 9, vx: Math.cos(a) * s * .5, vy: Math.sin(a) * s * .25 - 14 - R() * 16, g: 6, max: .6 + R() * .4, c: i % 3 ? '#d8c9a4' : '#a99a78', r: 3 + R() * 4, k: 'dust' }); }
  if (kind === 'upgrade') { add({ x: cx, y: cy, vx: 0, vy: 0, g: 0, max: .8, c: '#e8b844', r: 0, k: 'ring' }); for (let i = 0; i < 26; i++) add({ x: cx + (R() - .5) * 70, y: cy + (R() - .5) * 28, vx: (R() - .5) * 16, vy: -30 - R() * 60, g: -4, max: .8 + R() * .7, c: i % 2 ? '#ffe7a0' : '#e8b844', r: 2 + R() * 3, k: 'spark' }); }
  if (kind === 'demolish') for (let i = 0; i < 24; i++) { const a = R() * 6.283, s = 30 + R() * 70; add({ x: cx + Math.cos(a) * 14, y: cy - 10 + Math.sin(a) * 6, vx: Math.cos(a) * s * .6, vy: -50 - R() * 70, g: 260, max: .7 + R() * .5, c: ['#8d8880', '#6a4428', '#b19a78', '#a8553a'][i % 4], r: 3 + R() * 3, k: 'chunk' }); }
}
function drawFx(dt) {
  parts = parts.filter(p => (p.life += dt) < p.max);
  for (const p of parts) {
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.life / p.max;
    if (p.k === 'ring') { g.strokeStyle = p.c; g.globalAlpha = f; g.lineWidth = 3; g.beginPath(); g.ellipse(p.x, p.y, 30 + p.life * 90, 15 + p.life * 45, 0, 0, 7); g.stroke(); g.globalAlpha = 1; continue; }
    g.globalAlpha = p.k === 'dust' ? f * .8 : Math.min(1, f * 1.6); g.fillStyle = p.c; const r = Math.round(p.k === 'dust' ? p.r * (1 + p.life * 1.5) : p.r); g.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), r, r); g.globalAlpha = 1;
  }
}
/* slow day/night light: one cycle every 4 minutes of real time, a soft multiply tint (can be switched off in Realm) */
const DN_CYCLE = 240, dnOn = () => store.get('oakmere-dn') !== '0';
const daylight = () => Math.max(0, Math.min(1, Math.sin((performance.now() / 1000 % DN_CYCLE) / DN_CYCLE * 6.2832) * 1.6 + .5));   // 1 is noon, 0 is night
function dayNight(W, H) {
  if (!dnOn()) return; const t = daylight();
  if (t > .97) return; const w = (1 - Math.abs(t - .5) * 2) * .5, mixc = (a, b, k) => Math.round(a + (b - a) * k);
  let r = mixc(150, 255, t), gg = mixc(165, 255, t), b = mixc(215, 255, t); r = mixc(r, 255, w); gg = mixc(gg, 214, w); b = mixc(b, 170, w);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
}
function draw(dt) {
  const d = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#17222b'; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
  g.imageSmoothingEnabled = cam.z * d < 1.5; g.imageSmoothingQuality = 'low';
  const N = S.size, si = seasonIdx(S), now = performance.now(), wf = Math.floor(now / 380) % 4, mf = Math.floor(now / 260) % 4;
  const vis = (cx, cy, mx, up) => { const sx = (cx - cam.x) * cam.z + W / 2, sy = (cy - cam.y) * cam.z + H / 2; return sx > -mx * cam.z && sx < W + mx * cam.z && sy > -(up || 80) * cam.z && sy < H + 120 * cam.z; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = S.tiles[y * N + x], [cx, cy] = iso(x, y); if (!vis(cx, cy, 140, 90)) continue;
    const v = Math.floor(t.v * 3);
    blit(g, t.t === 'water' ? groundSprite('water', 0, v, (wf + x + y) % 4) : t.t === 'rock' ? groundSprite('rock', 0, v, 0) : groundSprite('grass', si, v, 0), cx, cy, ...ANCH.ground);
    if (t.t === 'water') { const m = nbMask(x, y, n => n.t !== 'water'); if (m) blit(g, shoreSprite(m, (wf + x + y) % 4), cx, cy, ...ANCH.ground); }
    else if (t.t !== 'rock' && t.b !== 'road') { const m = nbMask(x, y, n => n.t === 'water'); if (m) blit(g, bankSprite(m, si), cx, cy, ...ANCH.ground); }
    if (x === N - 1) poly([[cx + TW / 2, cy], [cx, cy + TH / 2], [cx, cy + TH / 2 + 24], [cx + TW / 2, cy + 24]], '#4a3626');
    if (y === N - 1) poly([[cx - TW / 2, cy], [cx, cy + TH / 2], [cx, cy + TH / 2 + 24], [cx - TW / 2, cy + 24]], '#3a2a1d');
    if (t.b === 'road') drawBuilding('road', cx, cy, t, x, y);
    else { const bt = t.of !== undefined ? S.tiles[t.of] : t; if (bt.b && bt.w && bt.b !== 'barracks') poly(diamond(cx, cy, t.of !== undefined || bt.w * bt.h > 1 ? 1 : .9), si === 3 ? '#cfd9dd' : '#9c8a66'); }
  }
  if (tutSpot && S.tut !== undefined && tool === tutStep().build) { const [cx, cy] = iso(tutSpot.x, tutSpot.y), a = .45 + .35 * Math.sin(now / 180); poly(diamond(cx, cy), `rgba(255,224,110,${a})`); g.strokeStyle = '#fff3c0'; g.lineWidth = 5; g.beginPath(); diamond(cx, cy, 1.15).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); }
  if (sel && sel.x != null) { const st = tileAt(S, sel.x, sel.y); g.strokeStyle = '#e8b844'; g.lineWidth = 4; g.beginPath(); siteShape(sel.x, sel.y, st.w, st.h).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); }
  const placing = hover && tool && tool !== 'clear', ghost = placing && tool !== 'road' ? siteFor(S, tool, hover.x, hover.y) : null;
  if (hover) { const bad = placing ? whyNot(S, tool, hover.x, hover.y) : ''; poly(ghost ? siteShape(ghost.x, ghost.y, ghost.w, ghost.h) : siteShape(hover.x, hover.y), bad ? '#e06a5599' : '#ffffff55'); }
  lightsBegin(cv.width, cv.height, g.getTransform());
  const wb = []; for (const w of walkers) { const k = Math.max(0, Math.min(2 * N - 2, Math.round(w.x + w.y))); (wb[k] || (wb[k] = [])).push(w); }
  for (let dd = 0; dd <= 2 * N - 2; dd++) {
    for (let x = Math.max(0, dd - N + 1); x <= Math.min(N - 1, dd); x++) {
      const y = dd - x, t = S.tiles[y * N + x], [cx, cy] = iso(x, y); if (!vis(cx, cy, 300, 460)) continue;
      // a four-square building is drawn once, from its front square; a two-square one draws a piece on each square, so both stay lined up
      const own = t.of !== undefined ? t.of : y * N + x, bt = S.tiles[own];
      if (bt.b && bt.b !== 'road') {
        const ax = own % N, ay = own / N | 0, w = bt.w || 1, hh = bt.h || 1, n = w * hh, front = x === ax + w - 1 && y === ay + hh - 1;
        if (n === 2 ? x === ax && y === ay : front) {
          const [mx, my] = artAt(ax, ay, w, hh), a = drawBuilding(bt.b, mx, my, bt, ax, ay, mf); lightsPass(a.s, mx, my, a.ax, a.ay, false, a.k);
        } else if (n === 2) { const s2 = yardSprite(bt.b, bt, si, mf); blit(g, s2, cx, cy, BAX, BAY); lightsPass(s2, cx, cy, BAX, BAY); }
        if (front) { const [px0, py0] = n === 2 ? [cx, cy] : siteCentre(ax, ay, w, hh); for (let i = 0; i < bt.l - 1; i++) { const px = px0 - (bt.l - 1) * 9 + i * 18, py = py0 + TH / 2 * (n === 4 ? 1.7 : 1); g.fillStyle = '#1c1511'; g.fillRect(px - 2, py - 14, 14, 14); g.fillStyle = '#e8b844'; g.fillRect(px, py - 12, 10, 10); g.fillStyle = '#fbe39a'; g.fillRect(px, py - 12, 10, 2); } }
      }
      else if (t.t === 'forest') { for (const [ox, oy, k] of TREE_SPOTS) { const h = hash(x, y, k + 3); const tr = treeSprite(h < .6 ? 0 : 1, si, Math.floor(hash(x, y, k) * 3)); blit(g, tr, cx + ox, cy + oy, ...ANCH.tree); lightsPass(tr, cx + ox, cy + oy, ...ANCH.tree); } }
      else if (t.t === 'rock') { blit(g, rockSprite(Math.floor(t.v * 3)), cx - 24, cy + 4, ...ANCH.rock); if (t.v > .5) blit(g, rockSprite(Math.floor(t.v * 7) % 3), cx + 24, cy + 10, ...ANCH.rock); }
      if (ghost && x >= ghost.x && x < ghost.x + ghost.w && y >= ghost.y && y < ghost.y + ghost.h) {
        const n = ghost.w * ghost.h, gt = { v: .3, l: 1, w: ghost.w, h: ghost.h }; g.globalAlpha = .65;
        if (n === 2 ? x === ghost.x && y === ghost.y : x === ghost.x + ghost.w - 1 && y === ghost.y + ghost.h - 1) { const [gx, gy] = artAt(ghost.x, ghost.y, ghost.w, ghost.h); drawBuilding(tool, gx, gy, gt, null, null, 0); }
        else if (n === 2) blit(g, yardSprite(tool, gt, si, 0), cx, cy, BAX, BAY);
        g.globalAlpha = 1;
      }
    }
    for (const w of wb[dd] || []) {
      const [cx, cy] = iso(w.x, w.y), p = byId.get(w.pid); if (!p || !vis(cx, cy, 40, 80)) continue;
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(cx, cy, 12, 5, 0, 0, 7); g.fill();
      blit(g, personSprite(roleOf(p, S.tiles), p.id % 12, w.moving ? 1 + (Math.floor(w.t * 5) % 2) : 0), cx, cy, ...ANCH.person, w.fl);
      if (sel && sel.pid === p.id) { g.strokeStyle = '#e8b844'; g.lineWidth = 3; g.strokeRect(cx - 18, cy - 54, 36, 60); }
    }
  }
  drawSick(now);
  drawFx(dt);
  g.setTransform(d, 0, 0, d, 0, 0); dayNight(W, H); lightsEnd(); overlay(W, H, dt);
}
function drawSick(now) {   // a small bobbing green cross over every home with someone ill in it
  const N = S.size, homes = new Map(); for (const p of S.people) if (p.sick) { const k = p.home >= 0 ? p.home : S.hall.y * N + S.hall.x; homes.set(k, (homes.get(k) || 0) + 1); }
  for (const k of homes.keys()) {
    const [cx, cy] = iso(k % N, (k / N) | 0), y = cy - 74 + Math.sin(now / 420 + k) * 3;
    g.fillStyle = '#1c1511'; g.fillRect(cx - 11, y - 11, 22, 22); g.fillStyle = '#d9f0c4'; g.fillRect(cx - 9, y - 9, 18, 18);
    g.fillStyle = '#3f7a3a'; g.fillRect(cx - 3, y - 7, 6, 14); g.fillRect(cx - 7, y - 3, 14, 6);
  }
}
function overlay(W, H, dt) {
  const wk = S.weather && S.weather.k, si = seasonIdx(S);
  if (wk === 'drought') { g.fillStyle = 'rgba(255,180,60,.10)'; g.fillRect(0, 0, W, H); }
  if (wk === 'blizzard') { g.fillStyle = 'rgba(220,230,255,.14)'; g.fillRect(0, 0, W, H); }
  const mode = wk === 'blizzard' ? 'snow' : wk === 'rain' ? 'rain' : si === 3 ? 'snow' : '', n = wk === 'blizzard' ? 220 : wk === 'rain' ? 140 : mode ? 55 : 0;
  while (fx.length < n) fx.push({ x: Math.random(), y: Math.random(), s: .5 + Math.random() });
  if (fx.length > n) fx.length = n;
  if (!n) return;
  if (mode === 'snow') { g.fillStyle = '#ffffffcc'; for (const f of fx) { f.y += dt * (.08 + f.s * .1) * (wk === 'blizzard' ? 3 : 1); f.x += dt * (wk === 'blizzard' ? .25 : .02 * Math.sin(f.y * 9)); if (f.y > 1) f.y = 0; if (f.x > 1) f.x = 0; g.fillRect(f.x * W, f.y * H, 2 + f.s, 2 + f.s); } }
  else { g.strokeStyle = '#a9c4e0aa'; g.lineWidth = 1; g.beginPath(); for (const f of fx) { f.y += dt * (.9 + f.s * .5); f.x -= dt * .08; if (f.y > 1) { f.y = 0; f.x = Math.random(); } if (f.x < 0) f.x = 1; g.moveTo(f.x * W, f.y * H); g.lineTo(f.x * W - 3, f.y * H + 11); } g.stroke(); }
}

/* ---------- walkers: real villagers going to work, home or loitering, routed round buildings ---------- */
const PALETTE = ['#8c2f2f', '#2f4d8c', '#4d6b2f', '#6b4a2f'];
const DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
function walkCost(t) { if (!t) return 0; if (t.b === 'road') return 1; if (t.b || t.of !== undefined) return 0; if (t.t === 'water' || t.t === 'rock') return 0; return t.t === 'forest' ? 3 : 1.6; }
function doorOf(x, y) {   // the open tile a building is entered from: roads first
  const t = tileAt(S, x, y); if (walkCost(t)) return [x, y];
  let best = null, bc = 9;
  for (let j = 0; j < (t.h || 1); j++) for (let i = 0; i < (t.w || 1); i++) for (const [dx, dy] of DIRS4) { const n = tileAt(S, x + i + dx, y + j + dy), c = walkCost(n); if (c && c < bc) { bc = c; best = [x + i + dx, y + j + dy]; } }
  return best;
}
function findPath(sx, sy, gx, gy) {   // cheapest route over open tiles, roads preferred
  const N = S.size, dist = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), heap = [], s0 = sy * N + sx, g0 = gy * N + gx;
  const push = (k, d) => { heap.push([d, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  dist[s0] = 0; push(s0, 0);
  while (heap.length) {
    const [d, k] = pop(); if (d > dist[k]) continue; if (k === g0) break;
    const x = k % N, y = (k / N) | 0;
    for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy, c = walkCost(tileAt(S, nx, ny)); if (!c) continue; const nk = ny * N + nx, nd = d + c + (Math.abs(nx - gx) + Math.abs(ny - gy)) * 0; if (nd < dist[nk]) { dist[nk] = nd; from[nk] = k; push(nk, nd); } }
  }
  if (from[g0] < 0 && g0 !== s0) return null;
  const path = []; for (let k = g0; k !== s0; k = from[k]) path.push([k % N, (k / N) | 0]); return path.reverse();
}
function newTarget(w, p) {
  const N = S.size, home = p.home >= 0 ? [p.home % N, (p.home / N) | 0] : [S.hall.x, S.hall.y];
  if (p.sick) return home;
  if (p.job >= 0) { const work = [p.job % N, (p.job / N) | 0]; w.phase = 1 - w.phase; return w.phase ? work : home; }
  for (let i = 0; i < 12; i++) { const x = S.hall.x + Math.round(rand(-3, 3)), y = S.hall.y + Math.round(rand(-3, 3)); if (walkCost(tileAt(S, x, y))) return [x, y]; }
  return [S.hall.x, S.hall.y];
}
function plan(w, p) {   // pick a destination and a route to its door; stay put for a moment if there is none
  const to = newTarget(w, p), door = doorOf(to[0], to[1]), here = [Math.round(w.x), Math.round(w.y)];
  w.path = door ? findPath(here[0], here[1], door[0], door[1]) : null; w.to = to;
  if (!w.path) { w.path = []; w.wait = 1.5 + Math.random() * 2; w.moving = false; }
}
function moveWalkers(dt) {
  const want = Math.min(45, Math.floor(S.people.length / 3));
  walkers = walkers.filter(w => byId.has(w.pid)); if (walkers.length > want) walkers.length = want;
  let guard = 0;
  while (walkers.length < want && guard++ < 80) {
    const p = S.people[Math.random() * S.people.length | 0]; if (walkers.some(w => w.pid === p.id)) continue;
    const N = S.size, h = p.home >= 0 ? [p.home % N, (p.home / N) | 0] : [S.hall.x, S.hall.y], door = doorOf(h[0], h[1]); if (!door) continue;
    walkers.push({ pid: p.id, x: door[0], y: door[1], to: h, path: [], phase: 0, t: Math.random() * 9, fl: false, moving: false, wait: Math.random() * 2, jx: ((p.id % 5) - 2) * .06, jy: ((p.id % 7) - 3) * .05 });
  }
  for (const w of walkers) {
    const p = byId.get(w.pid), cx = Math.round(w.x), cy = Math.round(w.y);
    if (!walkCost(tileAt(S, cx, cy))) { const d = doorOf(cx, cy); if (d) { w.x = d[0] + w.jx; w.y = d[1] + w.jy; } w.path = []; w.wait = .3; w.moving = false; continue; }   // a building went up under them: step out
    if (w.wait > 0) { w.wait -= dt; w.moving = false; continue; }
    if (!w.path.length) { plan(w, p); continue; }
    let nx = w.path[0][0], ny = w.path[0][1];
    if (!walkCost(tileAt(S, nx, ny))) { w.path = []; w.wait = .2; w.moving = false; continue; }   // something was built in the way: look again
    const tx = nx + w.jx, ty = ny + w.jy, dx = tx - w.x, dy = ty - w.y, l = Math.hypot(dx, dy), step = dt * (walkCost(tileAt(S, Math.round(w.x), Math.round(w.y))) === 1 ? 1 : .7);
    if (l <= step) { w.x = tx; w.y = ty; w.path.shift(); if (!w.path.length) { w.moving = false; w.wait = 1 + Math.random() * 2.5; } continue; }
    w.x += dx / l * step; w.y += dy / l * step; w.t += dt; w.moving = true; w.fl = (dx - dy) < 0;
  }
}

/* ---------- HUD ---------- */
function stat(label, val, delta, cls, key) { const d = delta && Math.abs(delta) >= .05 ? `<small class="${delta > 0 ? 'up' : 'down'}"><i class="n">${delta > 0 ? '+' : ''}${delta.toFixed(1)}</i><i class="a">${delta > 0 ? '▲' : '▼'}</i></small>` : ''; return `<div class="stat" data-k="${key || label.split(' ')[0]}"><span>${label}</span><b class="${cls || ''}">${val}</b>${d}</div>`; }
function techStep(id, tool, doneText) {
  if (S.done[id]) return tool ? { text: doneText, act: { tool } } : null;
  const T = TECHS[id], why = researchWhy(S, id);
  if (S.rs && S.rs.id === id) return { text: `Researching ${T.name}: about ${Math.ceil(S.rs.left / researchSpeed(S))} days left. Keep building meanwhile`, act: null };
  if (!why) return { text: `Start researching ${T.name} (${T.days} days)`, act: { drawer: 'tech' } };
  return { text: `${T.name}: ${why.charAt(0).toLowerCase() + why.slice(1)}`, act: { drawer: 'tech' } };
}
// what would raise defense right now
function defenseStep() {
  if (!S.done.knighthood) return { say: 'Research Knighthood', act: { drawer: 'tech' } };
  const bars = []; S.tiles.forEach((t, i) => { if (t.b === 'barracks') bars.push(i); });
  if (!bars.length) return { say: 'Build a barracks', act: { tool: 'barracks' } };
  const places = bars.reduce((a, i) => a + slotsOf(S, S.tiles[i]), 0);
  if (rep.knights < places) return { say: `Knights are still joining (${rep.knights} of ${places})`, act: null };
  if (S.done.armaments && !rep.n.armory) return { say: 'Build an armory to arm them', act: { tool: 'armory' } };
  const up = bars.find(i => !upgradeWhy(S, S.tiles[i]));
  if (up !== undefined) return { say: 'Upgrade your barracks for more knights', act: { tile: up } };
  if (bars.length < 2) return { say: 'Build a second barracks', act: { tool: 'barracks' } };
  const low = bars.find(i => S.tiles[i].l < maxLv('barracks'));
  if (low !== undefined) return { say: 'Upgrading your barracks gives more knights (tap it to see what it needs)', act: { tile: low } };
  return { say: 'Your barracks are full', act: null };
}
function nextStep() {
  const r = rep, n = r.n, P = S.pending, res = S.res, dl = S.delta || {}, T = { tool: id => ({ tool: id }) }, early = S.day < 4;
  if (S.won) return { text: '<b>Victory.</b> Oakmere has a castle and a thriving people. Keep building if you like.' };
  if (S.abandoned) return { text: '<b class="alert">The village is abandoned.</b>', fail: true };
  if (S.stage && (S.stage > 1 || !P)) { if (!collapseCause(S)) return { text: '<b>Recovering.</b> Keep people fed and content.', fail: true, raid: !!P }; const c = cure(); return { text: `<b class="alert">${daysLeft()} bad days from abandonment.</b> ${c[1]}.`, act: c[2] ? { tool: c[2] } : { drawer: 'realm' }, fail: true, raid: !!P }; }
  if (P) { const foe = P.type === 'orcs' ? 'Orc war-band' : "Rival lord's army", low = r.defense < P.str * 1.1;
    const d = P.plan === 'hide' ? { say: 'Hiding', act: null } : low ? defenseStep() : { say: 'Ready to fight', act: null };
    const plan = d.say, act = d.act;
    return { text: `<b class="alert">${foe} arrives in ${Math.max(0, P.eta)} days.</b> Strength ${(P.str * .8).toFixed(0)} to ${(P.str * 1.2).toFixed(0)}, your defense ${r.defense.toFixed(1)}. ${plan}.`, act, raid: true }; }
  if (!early) {
    if (res.food < 25 && dl.food < 0) return { text: '<b>Food is running out.</b> Build another farm', act: T.tool('farm') };
    if (res.water < 15 && dl.water < 0) return { text: '<b>Water is running out.</b> Dig a well', act: T.tool('well') };
    if (r.se.heat >= .5 && res.wood < 25 && dl.wood < 0) return { text: '<b>Firewood is low.</b> Build a lumber camp', act: T.tool('lumber') };
    if (r.sick > r.pop * .06 && r.sick > 3 && r.cover < 1) { const text = `<b class="alert">${r.sick} sick.</b> `; if (S.done.herbalism) return { text: text + 'Build an apothecary', act: T.tool('apothecary') }; const st = techStep('herbalism', 'apothecary', ''); return { text: text + st.text, act: st.act }; }
    if (r.housing - r.pop <= 1) return { text: '<b>Homes are full,</b> so growth has stopped. Build a cottage', act: T.tool(S.done.architecture && r.pop > 120 ? 'manor' : 'cottage') };
    if (r.pop >= 10 && r.rate > .12) return { text: `<b>${r.unemp} people have no work.</b> Build somewhere for them to work`, act: T.tool(S.done.trade && r.mcap < r.spend * 1.2 ? 'market' : dl.food < .5 ? 'farm' : dl.wood < .5 ? 'lumber' : 'scribe') };
    if (r.jobs - r.employed > 6 && r.housing - r.pop <= 4) return { text: '<b>Jobs are waiting</b> but there are not enough people. Build homes', act: T.tool('cottage') };
    if (S.day > 60 && Math.max(res.food, res.wood, res.stone) > r.cap * .92) return { text: '<b>Storage is nearly full.</b> Build a storehouse', act: T.tool('store') };
    if (!S.rs) { const id = Object.keys(TECHS).find(k => !researchWhy(S, k)); if (id) return { text: `<b>Your scribes are idle.</b> Research ${TECHS[id].name} (${TECHS[id].days} days)`, act: { drawer: 'tech' } }; }
  }
  if (!early && !S.wk && S.done.masonry) { const id = Object.keys(WORKS).find(k => !workWhy(S, k)); if (id) return { text: `<b>Your coffers are full.</b> Begin the ${WORKS[id].name.toLowerCase()}`, act: { drawer: 'tech' } }; }
  const ts = (id, tool, text) => techStep(id, tool, text);
  const goals = [[n.farm >= 3, 'Place 3 farms, ideally beside the river', T.tool('farm')], [n.lumber, 'Build a lumber camp next to forest', T.tool('lumber')], [n.cottage >= 3, 'Build 3 cottages', T.tool('cottage')], [n.well, 'Dig a well for water', T.tool('well')], [n.scribe, 'Build a scriptorium to earn knowledge', T.tool('scribe')],
    [Object.keys(S.done).length || S.rs, 'Open Tech and research Crop rotation', { drawer: 'tech' }], [r.pop >= 40, 'Grow to 40 people. Keep jobs and homes in balance', T.tool('cottage')], [n.store, 'Build a storehouse to stock food for winter', T.tool('store')],
    [S.done.pressing && n.oilpress || r.pop < 40, ts('pressing', 'oilpress', 'Build an oil press for lamp oil')], [S.done.husbandry && n.stable || r.pop < 30, ts('husbandry', 'stable', 'Build a stable for horses')],
    [S.done.knighthood && n.barracks || S.day < 90, ts('knighthood', 'barracks', 'Build a barracks. Raiders will come')], [n.market, ts('trade', 'market', 'Open a market')], [n.apothecary || r.pop < 60, ts('herbalism', 'apothecary', 'Build an apothecary against sickness')], [r.pop >= 80, 'Grow to 80 people', T.tool('cottage')], [n.quarry, ts('masonry', 'quarry', 'Quarry some stone')],
    [Object.values(S.tiles).some(t => t.l > 1), 'Upgrade a building (tap it)'], [r.pop >= 250, 'Grow to 250 people', T.tool('cottage')], [n.keep, ts('castle', 'keep', 'Raise the castle keep')], [r.pop >= 500, 'Grow to 500 people', T.tool('cottage')]];
  const g1 = goals.find(x => !x[0]);
  if (!g1) return { text: `<b>Next:</b> reach ${CONFIG.winPopulation} people` };
  const v = g1[1];
  if (v && typeof v === 'object') return { text: '<b>Next:</b> ' + v.text, act: v.act };
  return { text: '<b>Next:</b> ' + v, act: g1[2] };
}
let goAct = null, minHud = store.get('oakmere-min') === '1';
const setHtml = (el, html) => { if (el._h !== html) { el.innerHTML = html; el._h = html; } };
const FACES = { good: ['00111100', '01000010', '10100101', '10000001', '10100101', '10011001', '01000010', '00111100'], ok: ['00111100', '01000010', '10100101', '10000001', '10000001', '10111101', '01000010', '00111100'], bad: ['00111100', '01000010', '10100101', '10000001', '10011001', '10100101', '01000010', '00111100'] };
const ICON_POP = ['00011000', '00111100', '00111100', '00011000', '01111110', '01111110', '00100100', '00100100'], ICON_KEEP = ['10100101', '11111111', '01111110', '01111110', '01100110', '01100110', '01111110', '01111110'];
const pxSvg = (rows, c, s = 22) => `<svg viewBox="0 0 8 8" width="${s}" height="${s}" shape-rendering="crispEdges" aria-hidden="true">${rows.map((r, y) => [...r].map((v, x) => v === '1' ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>` : '').join('')).join('')}</svg>`;
function floaters() {
  const r = rep, mood = r.happy, mc = mood < 35 ? '#e06a55' : mood < 55 ? '#e8b844' : '#8dbb62', face = mood < 35 ? 'bad' : mood < 55 ? 'ok' : 'good', on = Math.round(mood / 10);
  const why = r.why.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ');
  let c = `<div class="px chip" title="People and homes"><span style="display:contents">${pxSvg(ICON_POP, '#efe6d6')}</span><b class="${r.pop > r.housing ? 'down' : ''}">${r.pop}</b><span class="lab">of ${r.housing} homes</span><span class="slash">/${r.housing}</span></div>`;
  c += `<div class="px chip" style="--mc:${mc}" title="${why}">${pxSvg(FACES[face], mc)}<div class="meter">${Array.from({ length: 10 }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div><b style="color:${mc}">${mood}%</b></div>`;
  if (S.rs) { const T = TECHS[S.rs.id]; c += `<div class="px chip" title="${T.note}"><span class="lab">Researching</span><b style="font-size:14px;white-space:nowrap">${T.name}</b><div class="mini"><i style="width:${Math.round((1 - S.rs.left / S.rs.total) * 100)}%"></i></div><span>${Math.ceil(S.rs.left / researchSpeed(S))}d</span></div>`; }
  setHtml($('chips'), c);
  const frac = Math.min(1, r.pop / CONFIG.winPopulation), filled = Math.floor(frac * 25), keep = r.n.keep;
  const segs = Array.from({ length: 25 }, (_, i) => `<i class="${i < filled ? 'on' : [6, 12, 18].includes(i) ? 'mid' : ''}"></i>`).join('');
  const kt = keep ? 'Keep built' : S.done.castle ? 'Build the keep' : 'Keep: research Castle building';
  setHtml($('vic'), `<div class="top"><span class="nm">Road to renown</span><b>${r.pop} / ${CONFIG.winPopulation}</b><span style="display:flex;gap:5px;align-items:center;color:${keep ? 'var(--gold)' : 'var(--dim)'}">${pxSvg(ICON_KEEP, keep ? '#e8b844' : '#7a6a58', 16)}<span class="kt">${kt}</span></span></div><div class="segs">${segs}</div><div class="ticks"><span style="left:26%">250</span><span style="left:50%">500</span><span style="left:74%">750</span></div>`);
}
function goalText() {
  if (S.tut !== undefined) { goAct = null; return tutHtml(); }
  const s = nextStep(); goAct = s.act || null;
  return `<div>${s.text}</div><div class="acts">` + (s.raid ? '<button data-raid="1">Orders</button>' : '') + (s.fail ? '<button data-fail="1">Help</button>' : '') + (goAct ? '<button data-go="1">Show me</button>' : '') + `<button class="mn" data-min="1" aria-label="${minHud ? 'Show panels' : 'Hide panels'}">${minHud ? '+' : '–'}</button></div>`;
}
function hud() {
  if (tutAuto()) return;
  rep = report(S); index(); const r = rep, res = S.res, f = Math.floor, se = r.se;
  const idle = r.unemp, pct = Math.round(r.rate * 100);
  let h = stat('Gold', res.gold >= 1e5 ? f(res.gold / 1000) + 'k' : f(res.gold), S.delta.gold) + stat('Food', f(res.food), S.delta.food) + stat('Wood', f(res.wood), S.delta.wood) + stat('Stone', f(res.stone), S.delta.stone) + stat('Know', f(res.know), S.delta.know, '', 'Knowledge') + stat('Water', f(res.water), S.delta.water) + stat('Oil', f(res.oil), S.delta.oil)
    + stat('People', `${r.pop}/${r.housing}`) + stat('Idle', `${idle} (${pct}%)`, 0, pct > 20 ? 'down' : pct > 10 ? 'warn' : '') + stat('Horses', `${r.horses}/${r.horseCap}`) + stat('Mood', r.happy + '%');
  if (r.knights || S.pending) h += stat('Defense', r.defense.toFixed(0) + (S.pending ? ' vs ~' + S.pending.str.toFixed(0) : ''), 0, S.pending && r.defense < S.pending.str ? 'down' : '');
  if (r.disr < 1) h += stat('Trade', 'cut ' + (S.disrupt.until - S.day) + 'd', 0, 'down');
  h += stat(se.name, `<span class="long">${S.weather ? WEATHER[S.weather.k].name + ', ' : ''}day ${S.day % CONFIG.seasonDays + 1}, year ${f(S.day / CONFIG.yearDays) + 1}</span><span class="short-d">${S.day % CONFIG.seasonDays + 1}${S.weather ? '!' : ''}</span>`, 0, S.weather ? 'warn' : '', 'Season');
  $('stats').innerHTML = h; setHtml($('goal'), goalText()); floaters();
  refreshTray();
  for (const b of document.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', +b.dataset.speed === speed);
  $('bBuild').setAttribute('aria-pressed', menuOpen); $('bRealm').setAttribute('aria-pressed', drawer === 'realm'); $('bTech').setAttribute('aria-pressed', drawer === 'tech'); $('bNew').setAttribute('aria-pressed', drawer === 'new');
  $('top').classList.toggle('min', minHud); $('bSpd').textContent = (speed || 1) + '×'; $('bSpd').setAttribute('aria-pressed', speed > 0);
  info(); panel(); layoutVars(); tutMark();
}
function layoutVars() {
  const a = $('app').getBoundingClientRect(), st = document.documentElement.style;
  st.setProperty('--ctlh', Math.round($('ctl').getBoundingClientRect().bottom - a.top + 4) + 'px'); st.setProperty('--fth', Math.round(a.bottom - $('foot').getBoundingClientRect().top) + 'px');
}
addEventListener('resize', () => { if (S) layoutVars(); });

/* ---------- build menu (tabs and tray) ---------- */
function buildMenu() {
  $('tabs').innerHTML = CATS.map(([k, n]) => `<button data-cat="${k}" aria-pressed="${cat === k}">${n}</button>`).join('') + `<button data-cat="clear" aria-pressed="${tool === 'clear'}">Clear</button>`;
  $('tray').innerHTML = Object.keys(BUILDINGS).filter(id => BUILDINGS[id].cat === cat).map(id => `<button data-id="${id}">${BUILDINGS[id].name}<small></small></button>`).join('');
  refreshTray();
}
function refreshTray() {
  for (const b of $('tray').children) { const id = b.dataset.id, B = BUILDINGS[id]; b.setAttribute('aria-pressed', tool === id); const lock = !unlocked(S, id); b.style.opacity = lock ? .5 : ''; b.querySelector('small').innerHTML = lock ? 'needs ' + TECHS[B.tech].name : costHtml(B.cost); b.title = B.name + ': ' + costText(B.cost) + (B.jobs ? '; ' + B.jobs + ' jobs' : '') + (B.upkeep ? '; upkeep ' + B.upkeep + '/day' : '') + '. ' + B.note; }
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.cat === 'clear' ? tool === 'clear' : (cat === b.dataset.cat && tool !== 'clear'));
}
function setMenu(open) { menuOpen = open; $('menu').hidden = !open; store.set(MKEY, open ? '1' : '0'); hud(); }
$('bBuild').onclick = () => setMenu(!menuOpen);
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.cat === 'clear') tool = tool === 'clear' ? null : 'clear'; else { cat = b.dataset.cat; tool = null; buildMenu(); } sel = null; armed = null; hud(); });
$('tray').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.id; tool = tool === id ? null : id; sel = null; armed = null; hover = null; drawer = null; if (tool && innerWidth < 560) { menuOpen = false; $('menu').hidden = true; } hud(); });

/* ---------- info bar ---------- */
function personText(p) {
  const T = S.tiles, job = p.age >= CONFIG.retireAge ? 'Retired' : p.age < CONFIG.workAge ? 'Too young' : p.job >= 0 ? BUILDINGS[T[p.job].b].name + (T[p.job].b === 'barracks' ? (p.armed ? ' (armed knight)' : ' (unarmed knight)') : '') : p.job === -2 ? 'Public works' : 'Unemployed';
  const home = p.home >= 0 ? BUILDINGS[T[p.home].b].name : 'Homeless';
  return `<b>${p.name}</b>, age ${p.age}. Works: ${job}. Lives in: ${home}.` + (p.sick ? ` <span class="down">Sick, about ${p.sick} days.</span>` : '');
}
function buildingText(x, y) {
  const t = tileAt(S, x, y), B = BUILDINGS[t.b], i = y * S.size + x; let staff = 0, ill = 0, abed = 0; for (const p of S.people) { if (p.job === i) { staff++; if (p.sick) ill++; } if (p.home === i && p.sick) abed++; }
  let h = `<b>${B.name}</b>${B.up ? ' · level ' + t.l + ' of ' + maxLv(t.b) : ''}${B.jobs ? (t.b === 'barracks' ? ' · knights ' : ' · workers ') + staff + '/' + slotsOf(S, t) + (ill ? ` <span class="down">(${ill} sick)</span>` : '') : ''}${abed ? ` · <span class="down">${abed} sick at home</span>` : ''}${B.upkeep ? ' · upkeep ' + (B.upkeep * (B.upk || LV.upkeep)[t.l - 1]).toFixed(2) : ''}. <span class="note">${B.note}</span><br>`;
  if (B.up) { const why = upgradeWhy(S, t); h += t.l >= maxLv(t.b) ? '' : `<button data-act="upgrade" ${why ? 'disabled' : ''}>Upgrade to level ${t.l + 1} · ${costHtml(upCost(t.b, t.l))}</button> <span class="${t.b === 'barracks' ? 'up' : 'dim'}">${upFx(t.b, t.l)}</span>${why ? ' <span class="down">' + why + '.</span>' : ''}`; }
  if (t.b !== 'hall') h += `<button data-act="demolish">Demolish</button>`; return h;
}
let infoHtml = '';
function info() {
  let t = '';
  if (tool === 'clear') t = '<b>Clear:</b> tap a building to demolish it (half refunded) or a forest to cut it (5 gold, gives 12 wood). <button data-act="cancel">Cancel</button>';
  else if (tool) { const B = BUILDINGS[tool], q = hover && anchorOf(S, hover.x, hover.y), why = hover && tileAt(S, q.x, q.y).b !== tool ? whyNot(S, tool, hover.x, hover.y) : ''; t = `<b>${B.name}</b> · ${costText(B.cost)}${footOf(tool) > 1 ? ' · ' + footOf(tool) + ' squares' : ''}${B.jobs ? ' · ' + B.jobs + (tool === 'barracks' ? ' knights' : ' jobs') : ''}${B.upkeep ? ' · upkeep ' + B.upkeep : ''}. ${B.note}` + (why ? ` <span class="down">${why}.</span>` : armed ? ' <span class="up">Tap again to place.</span>' : '') + (tool !== 'clear' && hover && sitesFor(S, tool, hover.x, hover.y).length > 1 ? ' <button data-act="turn">Turn</button>' : '') + ' <button data-act="cancel">Cancel</button>'; }
  else if (sel && sel.pid) { const p = byId.get(sel.pid); if (p) t = personText(p); else sel = null; }
  if (!t && sel && sel.x != null) { const tt = tileAt(S, sel.x, sel.y); if (tt && tt.b) t = buildingText(sel.x, sel.y); else sel = null; }
  if (!t && hover) { const q = anchorOf(S, hover.x, hover.y), h = tileAt(S, q.x, q.y); if (h.b) t = `<b>${BUILDINGS[h.b].name}</b>${BUILDINGS[h.b].up ? ' · level ' + h.l : ''}. Tap to inspect or upgrade.`; }
  if (!t) t = 'Drag to move, scroll or pinch to zoom. Tap a building to upgrade it or a villager to inspect them. Open Build to place things. Costs: g gold, w wood, s stone, k knowledge.';
  const dflt = t.startsWith('Drag to move'); if (t !== infoHtml && !pressing) { infoHtml = t; $('info').innerHTML = t; } $('info').hidden = dflt;
}
$('info').addEventListener('pointerdown', () => { pressing = true; });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => setTimeout(() => { pressing = false; }, 0));
$('info').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; pressing = false; const a = b.dataset.act;
  if (a === 'cancel') { tool = null; armed = null; }
  if (a === 'turn') S.turn = (S.turn || 0) + 1;
  if (a === 'upgrade' && sel && sel.x != null) { const w = upgrade(S, sel.x, sel.y); if (w) { say(w + '.'); sfx('error'); } else { say('Upgraded.', 'win'); sfx('upgrade'); fxAt('upgrade', sel.x, sel.y); } }
  if (a === 'demolish' && sel && sel.x != null) { const w = demolish(S, sel.x, sel.y); if (w) { say(w + '.'); sfx('error'); } else { fxAt('demolish', sel.x, sel.y); sel = null; sfx('demolish'); } }
  dirty = true; infoHtml = ''; hud();
});

/* ---------- drawer panels ---------- */
const row = (a, b, c = '') => `<div class="row"><span>${a}</span><b class="${c}">${b}</b></div>`;
const sg = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
function realmHtml() {
  const r = rep, f = Math.floor, se = r.se; let h = '<h2>The realm</h2>';
  h += '<h3>Season</h3>' + row(se.name, 'day ' + (S.day % CONFIG.seasonDays + 1) + ' of ' + CONFIG.seasonDays + ', year ' + (f(S.day / CONFIG.yearDays) + 1)) + `<p>${se.note}</p>` + (S.weather ? `<p class="warn">${WEATHER[S.weather.k].name}: ${S.weather.left} days left.</p>` : '');
  h += '<h3>Sound</h3><div class="seg"><button data-snd="1" aria-pressed="' + soundOn() + '">Sound effects ' + (soundOn() ? 'on' : 'off') + '</button><button data-mus="1" aria-pressed="' + musicOn() + '">Music ' + (musicOn() ? 'on' : 'off') + '</button></div>';
  h += '<div class="seg"><button data-dn="1" aria-pressed="' + dnOn() + '">Day and night light ' + (dnOn() ? 'on' : 'off') + '</button></div>';
  h += '<h3>Taxes</h3><div class="seg">' + Object.keys(CONFIG.taxLevels).map(k => `<button data-tax="${k}" aria-pressed="${S.tax === k}">${k}</button>`).join('') + '</div><p>Low: happier people, 60% of the gold. High: 150% of the gold, unhappier, and 20% fewer jobs as businesses cut back.</p>';
  h += '<h3>Policies</h3><div class="seg"><button data-pol="relief" aria-pressed="' + S.policy.relief + '">Poor relief</button><button data-pol="works" aria-pressed="' + S.policy.works + '">Public works</button></div>'
    + `<p>Relief pays each idle person ${CONFIG.reliefPay} gold a day: less crime, half the unemployment gloom, and their spending keeps shops open. Public works hires up to ${Math.round(8 + r.pop * .04)} idle people at ${CONFIG.worksWage} gold a day.</p>`;
  h += '<h3>Work</h3>' + row('Population', r.pop) + row('Working age', r.labor) + row('Employed', r.employed) + row('Unemployed', r.unemp + ' (' + Math.round(r.rate * 100) + '%)', r.rate > .2 ? 'down' : r.rate > .1 ? 'warn' : '') + row('Open jobs', Math.max(0, r.jobs - (r.employed - r.laborers))) + row('Settler rate', '×' + growMult(S).toFixed(2), growMult(S) > 1 ? 'up' : '') + row('Retired', r.retired) + row('Homeless', r.homeless, r.homeless > 2 ? 'down' : '')
    + '<p>Settlers arrive when homes are free and mood is 50% or better. Rotation, Trade charter, Brewing, Architecture and Guilds make them come faster. Only working people pay full tax and spend in shops. Jobs, homes, season, tax rate and your policies all move this number.</p>';
  h += '<h3>Health</h3>' + row('Sick', r.sick, r.sick > r.pop * .06 ? 'down' : '') + row('Apothecary cover', Math.round(r.cover * 100) + '%')
    + '<p>Sick people stay home and earn nothing. Cold, hunger, thirst and homelessness spread it. An apothecary (Herbalism) keeps it down.</p>';
  h += '<h3>Daily ledger</h3>' + row(r.starving ? 'Taxes (none while starving)' : 'Taxes', '+' + r.tax.toFixed(1), r.starving ? 'down' : 'up') + row('Sales tax' + (r.disr < 1 ? ' (trade cut)' : ''), '+' + r.commerce.toFixed(1), 'up') + row('Upkeep', '−' + r.upkeep.toFixed(1), 'down') + row('Wages', '−' + r.wages.toFixed(1), 'down') + row('Net gold', sg(r.tax + r.commerce - r.upkeep - r.wages), r.tax + r.commerce - r.upkeep - r.wages >= 0 ? 'up' : 'down')
    + row('Shoppers served', Math.round(Math.min(r.spend / CONFIG.spendPerWorker, r.mcap / CONFIG.spendPerWorker)) + ' of ' + Math.round(r.spend / CONFIG.spendPerWorker))
    + row('Food', sg(r.out.food - r.eat)) + row('Water', sg(r.out.water - r.drink)) + row('Firewood', '−' + r.heat.toFixed(1)) + row('Lamp oil', sg(r.out.oil - r.lamp)) + row('Storage limit', r.cap);
  h += '<h3>Horses</h3>' + row('Horses', r.horses + ' of ' + r.horseCap + ' stalls') + row('Per person', r.cov.toFixed(2) + ' (goal ' + CONFIG.horsesPerPerson + ')') + row('Output effect', (r.mob >= 1 ? '+' : '−') + Math.abs(Math.round((r.mob - 1) * 100)) + '%', r.mob < 1 ? 'down' : 'up')
    + `<div class="seg"><button data-buy="1">Buy 1 · ${CONFIG.horseBuy}g</button><button data-buy="5">Buy 5 · ${CONFIG.horseBuy * 5}g</button></div>`;
  h += '<h3>Defense</h3>' + row('Knights', r.knights + ' (' + r.armed + ' armed)') + row('Arms in store', Math.floor(S.res.arms)) + row('Defense rating', r.defense.toFixed(1)) + row('Crime', Math.round(S.crime) + '%', S.crime > 30 ? 'down' : '')
    + (S.pending ? `<p class="down">${S.pending.type === 'orcs' ? 'Orc war-band' : "Rival lord's army"} in ${Math.max(0, S.pending.eta)} days, strength about ${(S.pending.str * .8).toFixed(0)} to ${(S.pending.str * 1.2).toFixed(0)}.</p>` : '');
  h += `<h3>Mood ${r.happy}%</h3>` + r.why.map(w => row(w[0], (w[1] > 0 ? '+' : '') + w[1], w[1] < 0 ? 'down' : 'up')).join('') + '<p>People move in at 50% or better when there is room, and leave below 35%.</p>';
  h += '<h3>Chronicle</h3>' + (S.log.length ? S.log.slice(0, 14).map(e => `<div class="chron ${e.kind}">Day ${e.day}: ${e.text}</div>`).join('') : '<p>Nothing yet.</p>');
  return h;
}
function worksHtml() {
  let h = '<h3>Great works</h3>';
  if (!S.done.masonry) return h + '<p>Learn Masonry to begin great works.</p>';
  h += '<p>Big projects for a rich village. One stage at a time.</p>' + row('You have', Math.floor(S.res.gold) + ' gold, ' + Math.floor(S.res.stone) + ' stone');
  for (const [id, W] of Object.entries(WORKS)) {
    const lv = workLv(S, id), c = STAGES[lv], on = S.wk && S.wk.id === id, why = c && !on ? workWhy(S, id) : '';
    h += `<button class="tech${!c ? ' done' : ''}${on ? ' now' : ''}" data-work="${id}" ${!c || on || why ? 'disabled' : ''}><b>${!c ? '✓ ' : on ? '… ' : ''}${W.name} · ${lv} of ${STAGES.length}</b><em>${W.per}</em>`
      + (on ? `<em>Stage ${lv + 1}: ${S.wk.left} days left.</em>` : c ? `<em>Stage ${lv + 1}: ${c.gold} gold, ${c.stone} stone · ${c.days} days.${why ? ' <span class="down">' + why + '.</span>' : ''}</em>` : '') + '</button>';
  }
  const mk = count(S, 'market');
  return h + `<div class="seg"><button data-stone="100" ${mk ? '' : 'disabled'}>Buy 100 stone · ${100 * STONE_PRICE}g</button><button data-stone="500" ${mk ? '' : 'disabled'}>Buy 500 · ${500 * STONE_PRICE}g</button></div>` + (mk ? '' : '<p>A market can bring in stone.</p>');
}
function techHtml() {
  const sp = researchSpeed(S);
  let h = '<h2>Tech tree</h2><div class="have">' + [['Knowledge', 'know'], ['Gold', 'gold'], ['Stone', 'stone'], ['Wood', 'wood']].map(([n, k]) => `<span>${n}<b>${Math.floor(S.res[k])}</b></span>`).join('') + '</div>' + row('Research speed', '×' + sp.toFixed(2)) + '<p>One discovery at a time. Each takes days, and needs certain buildings standing first. More scriptoria (and upgrades) speed it up.</p>';
  if (S.rs) { const T = TECHS[S.rs.id]; h += `<div class="rs"><b>Researching ${T.name}</b><div class="bar"><i style="width:${Math.round((1 - S.rs.left / S.rs.total) * 100)}%"></i></div><small>${Math.ceil(S.rs.left / sp)} days left</small></div>`; }
  const worksFirst = Object.keys(TECHS).every(k => S.done[k]) || S.people.length >= STAGES[0].pop;
  if (worksFirst) h += worksHtml();
  const tier = id => { const n = TECHS[id].need; return n ? 1 + Math.max(...n.map(tier)) : 1; };
  for (const lv of [1, 2, 3]) { h += `<h3>Tier ${lv}</h3>`; for (const [id, T] of Object.entries(TECHS)) { if (tier(id) !== lv) continue;
    const done = S.done[id], active = S.rs && S.rs.id === id, why = done || active ? '' : researchWhy(S, id);
    const gates = Object.entries(T.req).map(([b, k]) => { const ok = count(S, b) >= k; return `<span class="${ok ? 'up' : 'down'}">${k} ${BUILDINGS[b].name}${k > 1 ? 's' : ''}${ok ? ' ✓' : ''}</span>`; }).join(', ');
    const miss = (T.need || []).filter(n => !S.done[n]);
    h += `<button class="tech${done ? ' done' : ''}${active ? ' now' : ''}" data-tech="${id}" ${done || active || why ? 'disabled' : ''}><b>${done ? '✓ ' : active ? '… ' : ''}${T.name}</b><em>${T.note}</em>`
      + (done ? '' : `<em>${miss.length ? 'Needs tech: ' + miss.map(n => TECHS[n].name).join(', ') + '. ' : ''}${gates ? 'Buildings: ' + gates + '. ' : ''}${active ? 'In progress. ' : why && !miss.length && !/^(Build|Already)/.test(why) ? why + '. ' : ''}${Object.entries(T.cost).map(([k, v]) => S.res[k] >= v ? `<span class="up">${v} ${NAMES[k]} ✓</span>` : `<span class="down">${v} ${NAMES[k]} (${Math.floor(v - S.res[k])} short)</span>`).join(', ')} · ${T.days} days</em>`) + '</button>'; } }
  if (!worksFirst) h += worksHtml();
  return h;
}
function newHtml() {
  const sl = (id, label, min, max, v) => `<label class="sl"><span>${label} <b id="v${id}">${v}%</b></span><input type="range" id="${id}" min="${min}" max="${max}" value="${v}"></label>`;
  return '<h2>New village</h2><p>Shape the land, then found a new village. This erases the current one.</p>'
    + sl('gw', 'Water', 0, 35, gen.water) + sl('gm', 'Mountains', 3, 30, gen.mountain) + sl('gf', 'Forest', 3, 45, gen.forest)
    + '<h3>Map size</h3><div class="seg">' + Object.entries(CONFIG.sizes).map(([k, v]) => `<button data-size="${k}" aria-pressed="${gen.size === k}">${k} ${v}×${v}</button>`).join('') + '</div>'
    + '<h3>Seed</h3><input type="text" id="gseed" inputmode="numeric" placeholder="Random. Type a number to replay a map." aria-label="Seed">'
    + '<h3>&nbsp;</h3><button data-gen="1">Found village</button>'
    + '<h3>Menu</h3><button data-quit="1">Save and return to title</button>';
}
function panel() {
  const d = $('drawer'); d.hidden = !drawer;
  if (!drawer) { panelHtml = ''; panelMode = ''; return; }
  if (drawer === 'new') { if (panelMode !== 'new') { d.innerHTML = newHtml(); panelMode = 'new'; } return; }
  panelMode = drawer; const h = drawer === 'tech' ? techHtml() : realmHtml();
  if (h !== panelHtml && !pressing) { panelHtml = h; d.innerHTML = h; }
}
$('drawer').addEventListener('pointerdown', () => { pressing = true; });
$('drawer').addEventListener('input', e => {
  const m = { gw: 'water', gm: 'mountain', gf: 'forest' }[e.target.id]; if (!m) return;
  gen[m] = +e.target.value; $('v' + e.target.id).textContent = e.target.value + '%'; store.set(GKEY, JSON.stringify(gen));
});
function found() {
  reset(newGame(parseInt($('gseed').value, 10) || null, gen)); say('A new village is founded.'); hud();
}
function reset(game) {
  S = game; speed = speed || 1; walkers = []; drawer = null; acc = 0; parts = []; hover = null; armed = null; splashQ = []; splashOpen = false; ask = ''; $('splash').hidden = true; sel = null; tool = null; confirmNew = false; seenSeq = S.seq; msgs = []; techSeen = seenNow();
  index(); rep = report(S); center(); dirty = true; flush();
}
$('drawer').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; pressing = false;
  if (d.tech) { if (research(S, d.tech)) { say('Research begun: ' + TECHS[d.tech].name + ' (' + TECHS[d.tech].days + ' days).', 'warn'); sfx('good'); } else say(researchWhy(S, d.tech)); }
  else if (d.work) { if (startWork(S, d.work)) { say(WORKS[d.work].name + ': work has begun.', 'warn'); sfx('good'); } else say(workWhy(S, d.work) + '.'); panelHtml = ''; }
  else if (d.stone) { const n = buyStone(S, +d.stone); say(n ? 'Bought ' + n + ' stone.' : 'No room in storage, or not enough gold.'); panelHtml = ''; }
  else if (d.quit) { quitToTitle(); return; }
  else if (d.snd) { store.set('oakmere-snd', soundOn() ? '0' : '1'); panelHtml = ''; if (soundOn()) sfx('good'); }
  else if (d.mus) { store.set('oakmere-mus', musicOn() ? '0' : '1'); panelHtml = ''; musicSync(); }
  else if (d.dn) { store.set('oakmere-dn', dnOn() ? '0' : '1'); panelHtml = ''; }
  else if (d.tax) { S.tax = d.tax; assign(S); }
  else if (d.pol) { S.policy[d.pol] = !S.policy[d.pol]; assign(S); }
  else if (d.buy) { const n = buyHorse(S, +d.buy); if (!n) say('No room in the stables, or not enough gold.'); }
  else if (d.size) { gen.size = d.size; store.set(GKEY, JSON.stringify(gen)); for (const s2 of b.parentNode.children) s2.setAttribute('aria-pressed', s2 === b); return; }
  else if (d.gen) { if (confirmNew) { found(); return; } confirmNew = true; b.textContent = 'Tap again to erase this village'; return; }
  dirty = true; hud();
});
const toggle = k => { drawer = drawer === k ? null : k; confirmNew = false; if (drawer) { tool = null; sel = null; armed = null; if (innerWidth < 560) { menuOpen = false; $('menu').hidden = true; } } panelMode = ''; panelHtml = ''; hud(); };
$('bRealm').onclick = () => toggle('realm'); $('bTech').onclick = () => toggle('tech'); $('bNew').onclick = () => toggle('new');
document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { speed = +b.dataset.speed; hud(); });
$('bSpd').onclick = () => { speed = speed === 1 ? 4 : speed === 4 ? 10 : 1; hud(); };
$('zin').onclick = () => zoom(1.3); $('zout').onclick = () => zoom(1 / 1.3); $('zfit').onclick = () => fit();
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });

/* ---------- input on the map ---------- */
function act(p, px, py, touch) {
  // villagers first, then tiles
  if (!tool) {
    for (const w of walkers) { const [sx, sy] = toScreen(w.x, w.y); if (Math.hypot(sx - px, sy - 24 * cam.z - py) < Math.max(22, 28 * cam.z)) { sel = { pid: w.pid }; hud(); return; } }
    const bp = pickBuilding(px, py); if (bp && tileAt(S, bp.x, bp.y).b) sel = { x: bp.x, y: bp.y }; else sel = null; hover = p; hud(); return;
  }
  if (!p) return;
  if (touch && tool !== 'road') {
    const st = armed && tool !== 'clear' ? siteFor(S, tool, armed.x, armed.y) : null;
    const again = armed && ((armed.x === p.x && armed.y === p.y) || (st && p.x >= st.x && p.x < st.x + st.w && p.y >= st.y && p.y < st.y + st.h));
    if (!again) { S.turn = 0; armed = hover = p; hud(); return; }
    p = armed;
  }
  const why = tool === 'clear' ? demolish(S, p.x, p.y) : build(S, tool, p.x, p.y);
  if (why) { say(why + '.'); sfx('error'); } else { sfx(tool === 'clear' ? 'demolish' : 'place'); fxAt(tool === 'clear' ? 'demolish' : 'place', p.x, p.y); } armed = null; hover = p; dirty = true; hud();
}
const pts = new Map(); let drag = null;
const local = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, local(e)); drag = { s: local(e), moved: false, button: e.button }; if (pts.size > 1) drag.moved = true; });
cv.addEventListener('pointermove', e => {
  const p = local(e);
  if (pts.has(e.pointerId)) {
    const old = pts.get(e.pointerId);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const before = Math.hypot(a[0] - b[0], a[1] - b[1]); pts.set(e.pointerId, p); const [c, d2] = [...pts.values()]; const after = Math.hypot(c[0] - d2[0], c[1] - d2[1]); if (before) zoom(after / before); drag.moved = true; }
    else { if (Math.hypot(p[0] - drag.s[0], p[1] - drag.s[1]) > 8) drag.moved = true; if (drag.moved) { cam.x -= (p[0] - old[0]) / cam.z; cam.y -= (p[1] - old[1]) / cam.z; } pts.set(e.pointerId, p); }
  } else if (e.pointerType === 'mouse') { hover = pick(...p); info(); }
});
cv.addEventListener('pointerup', e => { if (drag && !drag.moved && drag.button === 0) { const l = local(e); act(pick(...l), l[0], l[1], e.pointerType !== 'mouse'); } pts.delete(e.pointerId); });
cv.addEventListener('pointercancel', e => pts.delete(e.pointerId));
cv.addEventListener('contextmenu', e => { e.preventDefault(); tool = null; armed = null; sel = null; hud(); });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') { tool = null; drawer = null; armed = null; sel = null; hud(); }
  if (splashOpen || titleOpen) return;
  if (e.key === ' ' && e.target === document.body) { e.preventDefault(); speed = speed ? 0 : 1; hud(); }
  if (e.key === 'b') setMenu(!menuOpen); if (e.key === '+' || e.key === '=') zoom(1.2); if (e.key === '-') zoom(1 / 1.2);
  const m = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key]; if (m) { e.preventDefault(); cam.x += m[0] / cam.z; cam.y += m[1] / cam.z; }
});

/* ---------- main loop ---------- */
let last = performance.now();
/* ---------- discovery splash ---------- */
let techSeen = new Set(), splashQ = [], splashOpen = false, prevSpeed = 1, actx = null;
const soundOn = () => store.get('oakmere-snd') !== '0';
function unlocksOf(id) {
  const catName = k => (CATS.find(c => c[0] === k) || [0, k])[1], rows = [];
  for (const [bid, B] of Object.entries(BUILDINGS)) if (B.tech === id) rows.push(`<div><span>${B.name}</span><span>${catName(B.cat)} tab · ${costText(B.cost)}</span></div>`);
  if (id === 'masonry') rows.push('<div><span>Level 2 upgrades</span><span>tap a building</span></div>');
  if (id === 'iron') rows.push('<div><span>Barracks level 3</span><span>tap the barracks</span></div>');
  if (id === 'architecture') rows.push('<div><span>Barracks level 4</span><span>tap the barracks</span></div>');
  if (id === 'guilds') rows.push('<div><span>Barracks level 5</span><span>tap the barracks</span></div>');
  if (id === 'guilds') rows.push('<div><span>Level 3 upgrades</span><span>tap a building</span></div>');
  const lead = Object.entries(TECHS).filter(([, T]) => (T.need || []).includes(id)).map(([, T]) => T.name);
  return (rows.length ? '<div class="un"><h3>Now available</h3>' + rows.join('') + '</div>' : '') + (lead.length ? `<div class="un"><h3>Opens the way to</h3><div><span>${lead.join(', ')}</span></div></div>` : '');
}
function showWork(id) {
  const [, w, lv] = id.split(':'), W = WORKS[w], el = $('splash');
  if (!splashOpen) { prevSpeed = speed; speed = 0; } splashOpen = true;
  el.innerHTML = `<div class="rays"></div><div class="card" role="dialog" aria-label="${W.name}"><div class="kick">Stage ${lv} of ${STAGES.length} complete</div><h2>${W.name}</h2><p>${W.per}</p><div class="btns"><button class="main" id="spOk">Continue</button></div></div>`;
  el.hidden = false; fanfare(); $('spOk').focus(); $('spOk').onclick = closeSplash;
}
function showSplash(id) {
  if (id.startsWith('work:')) return showWork(id);
  const T = TECHS[id], el = $('splash'), firstTab = (Object.values(BUILDINGS).find(B => B.tech === id) || {}).cat;
  if (!splashOpen) { prevSpeed = speed; speed = 0; } splashOpen = true;
  el.innerHTML = '<div class="rays"></div>' + Array.from({ length: 26 }, () => `<i class="spark" style="--x:${(Math.random() * 100).toFixed(0)}%;--d:${(3 + Math.random() * 4).toFixed(1)}s;--w:${(Math.random() * 120 - 60).toFixed(0)}px;animation-delay:${(Math.random() * 3).toFixed(1)}s"></i>`).join('')
    + `<div class="card" role="dialog" aria-label="Discovery: ${T.name}"><button class="snd" id="sndBtn">Sound ${soundOn() ? 'on' : 'off'}</button><div class="kick">New discovery</div>${pxSvg(ICON_KEEP.map(() => '00000000').map((_, i) => ['00011000', '00011000', '11111111', '01111110', '00111100', '01111110', '01100110', '11000011'][i]), '#e8b844', 40)}<h2>${T.name}</h2><p>${T.note}</p>${unlocksOf(id)}<div class="btns">${firstTab ? '<button id="spBuild">Open Build</button>' : ''}<button class="main" id="spOk">Continue</button></div></div>`;
  el.hidden = false; fanfare(); $('spOk').focus();
  $('spOk').onclick = closeSplash; if ($('spBuild')) $('spBuild').onclick = () => { closeSplash(); cat = firstTab; tool = null; buildMenu(); setMenu(true); };
  $('sndBtn').onclick = () => { store.set('oakmere-snd', soundOn() ? '0' : '1'); $('sndBtn').textContent = 'Sound ' + (soundOn() ? 'on' : 'off'); if (soundOn()) fanfare(); };
}
/* ---------- raid warning: pause and ask ---------- */
let ask = '';   // which choice card is open: 'raid', 'fail', 'lost' or none
const foeName = () => S.pending.type === 'orcs' ? 'Orc war-band' : "Rival lord's army";
function odds(d, str) { const q = d / str; return q >= 1.3 ? ['You should win easily', 'up'] : q >= 1.1 ? ['You should win', 'up'] : q >= .9 ? ['It could go either way', 'warn'] : q >= .6 ? ['You would likely lose', 'down'] : ['You would be overrun', 'down']; }
function raidCard() {
  if (!S.pending) return;
  if (splashOpen && ask !== 'raid') { if (!splashQ.includes('raid')) splashQ.push('raid'); return; }
  if (!splashOpen) { prevSpeed = speed; speed = 0; } splashOpen = true; ask = 'raid';
  rep = report(S); const P = S.pending, el = $('splash'), o = odds(rep.defense, P.str), g = tributeCost(S), pct = Math.round(hideShare(S) * 100), cut = RAID[P.type].cut;
  const btn = (plan, name, text, off) => `<button class="choice" data-plan="${plan}" ${off ? 'disabled' : ''} aria-pressed="${P.plan === plan}"><b>${name}</b><span>${text}</span></button>`;
  el.innerHTML = `<div class="card raid" role="dialog" aria-label="Raid warning: ${foeName()}"><div class="kick">Raid warning · paused</div><h2>${foeName()}</h2>`
    + `<p>Arrives in ${Math.max(0, P.eta)} days, strength ${(P.str * .8).toFixed(0)} to ${(P.str * 1.2).toFixed(0)}.<br>Your defense ${rep.defense.toFixed(1)}: <b class="${o[1]}">${o[0]}.</b></p>`
    + btn('fight', 'Fight', 'Knights meet them. You have until they arrive to strengthen your barracks.')
    + btn('tribute', `Pay tribute · ${g} gold`, S.res.gold < g ? `You only have ${Math.floor(S.res.gold)} gold.` : 'They turn back now. The price rises each time.', S.res.gold < g)
    + btn('hide', 'Hide', `No one dies and gold is safe. Lose ${pct}% of food and wood${hideBurns(S) ? ', plus one building' : ''}${cut ? `; trade cut ${cut} days` : ''}.`) + '</div>';
  el.hidden = false; sfx('alert'); onChoice(el, '[data-plan]', b => chooseRaid(b.dataset.plan));
}
function onChoice(el, q, fn) {   // a tap already on its way to the map must not pick a choice
  const shown = performance.now(); for (const b of el.querySelectorAll(q)) b.onclick = e => { if (e.detail && performance.now() - shown < 600) return; fn(b); };
}
function chooseRaid(plan) {
  const weak = plan === 'fight' && rep.defense < S.pending.str * 1.1, why = answerRaid(S, plan);
  if (why) { say(why + '.'); sfx('error'); return; }
  if (weak) { prevSpeed = 0; say('Still paused, so you can build up your defense. Tap the speed button to resume.', 'warn'); }
  else if (plan === 'fight') say('The village will stand and fight.', 'warn');
  else if (plan === 'hide') say('Everyone will hide when they arrive.', 'warn');
  ask = ''; dirty = true; closeSplash(); afterTick(); flush();
}
/* ---------- failing village: warn, offer help, and the end ---------- */
const CURE = { food: ['There is no food.', 'Build farms', 'farm'], water: ['There is no water.', 'Dig wells', 'well'] };
function cure() {   // what is wrong, what to do, and which building "Show me" should open
  const c = collapseCause(S); if (CURE[c]) return CURE[c];
  const worst = report(S).why.filter(w => w[1] < 0).sort((a, b) => a[1] - b[1])[0];
  return c === 'mood' ? [`Spirits are broken${worst ? ' (worst: ' + worst[0].toLowerCase() + ')' : ''}.`, 'See Realm for what lowers mood', ''] : ['Things are improving.', 'Keep people fed and content', ''];
}
const daysLeft = () => Math.max(0, COLLAPSE.endAt - (S.collapse || 0));
function failCard() {
  const lost = S.abandoned; if (!lost && !S.stage) return;
  if (splashOpen && ask !== 'fail' && ask !== 'lost') { if (!splashQ.includes('fail')) splashQ.push('fail'); return; }
  if (!splashOpen) { prevSpeed = speed; } speed = 0; splashOpen = true; ask = lost ? 'lost' : 'fail';
  const el = $('splash'), btn = (act, name, text, off) => `<button class="choice" data-end="${act}" ${off ? 'disabled' : ''}><b>${name}</b><span>${text}</span></button>`;
  if (lost) el.innerHTML = `<div class="card raid" role="dialog" aria-label="Village abandoned"><div class="kick">The end</div><h2>Abandoned</h2><p>In year ${Math.floor(S.day / CONFIG.yearDays) + 1}, the last families left.</p>`
    + btn('again', 'Try this land again', 'Same map, fresh start.') + btn('new', 'Choose a new map', 'Set water, mountains and forest.') + '</div>';
  else { const c = cure(), wait = aidDays(S);
    el.innerHTML = `<div class="card raid" role="dialog" aria-label="Village in danger"><div class="kick">${S.stage > 1 ? 'Last warning' : 'Warning'} · paused</div><h2>${S.stage > 1 ? 'Near the end' : 'People are leaving'}</h2><p>${c[0]} <b>${c[1]}.</b><br>Abandoned after <b class="down">${daysLeft()} more bad days</b>. Good days win time back.</p>`
      + btn('aid', 'Ask the abbey for aid', wait ? `They helped recently. Ask again in ${wait} days.` : `${COLLAPSE.aid.gold} gold plus food, water and timber.`, wait) + btn('self', "I'll fix it myself", 'Stays paused so you can build.') + '</div>'; }
  el.hidden = false; sfx('alert'); onChoice(el, '[data-end]', b => chooseEnd(b.dataset.end));
}
function chooseEnd(act) {
  if (act === 'aid') { const why = sendAid(S); if (why) { say(why + '.'); sfx('error'); return; } }
  ask = ''; prevSpeed = 0; dirty = true;
  if (act === 'again' || act === 'new') { const seed = S.seed, g2 = S.gen; splashQ = []; $('splash').hidden = true; splashOpen = false; speed = 1;
    if (act === 'again') { reset(newGame(seed, g2)); say('The same land, a second chance.'); } else { drawer = 'new'; panelMode = ''; }
    hud(); return; }
  say('Paused. Tap the speed button when you are ready.', 'warn'); closeSplash(); afterTick(); flush();
}
/* ---------- victory: the keep stands ---------- */
function winCard() {
  if (splashOpen) { if (!splashQ.includes('won')) splashQ.push('won'); return; }
  S.wonSeen = true; prevSpeed = speed; speed = 0; splashOpen = true; ask = 'won'; dirty = true;
  const el = $('splash'), stages = Object.keys(WORKS).reduce((a, k) => a + workLv(S, k), 0);
  const rows = [['Years', Math.floor(S.day / CONFIG.yearDays) + 1], ['People', S.people.length], ['Buildings', S.tiles.filter(t => t.b && t.b !== 'road').length],
    ['Discoveries', Object.keys(S.done).length + ' of ' + Object.keys(TECHS).length], ['Raids faced', (S.raids || 0) + (S.invasions || 0)], ['Great works', stages + ' of ' + Object.keys(WORKS).length * STAGES.length + ' stages']];
  el.innerHTML = '<div class="rays"></div>' + `<div class="card" role="dialog" aria-label="Victory"><div class="kick">The keep stands</div><h2>A town of renown</h2><p>Oakmere has its castle and a thriving people.</p><div class="un">${rows.map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('')}</div><div class="btns"><button id="spQuit">Back to title</button><button class="main" id="spOk">Keep building</button></div></div>`;
  el.hidden = false; fanfare(); $('spOk').focus();
  const shown = performance.now(), late = e => !(e.detail && performance.now() - shown < 600);   // a tap meant for the map must not skip this
  $('spOk').onclick = e => { if (late(e)) { ask = ''; closeSplash(); flush(); } };
  $('spQuit').onclick = e => { if (late(e)) { ask = ''; splashQ = []; splashOpen = false; $('splash').hidden = true; quitToTitle(); } };
}
function closeSplash() { $('splash').hidden = true; splashOpen = false; while (splashQ.length) { const n = splashQ.shift(); if (n === 'won') { winCard(); return; } if (n === 'fail') { if (S.stage) { failCard(); return; } continue; } if (n !== 'raid') { showSplash(n); return; } if (S.pending) { raidCard(); return; } } if (speed === 0) speed = prevSpeed; hud(); }
function checkTechs() { for (const id of [...Object.keys(S.done), ...workKeys()]) if (!techSeen.has(id)) { techSeen.add(id); if (splashOpen) splashQ.push(id); else showSplash(id); } }
addEventListener('keydown', e => {
  if (!splashOpen) return;
  if (ask) { if (e.key === 'Escape') { e.preventDefault(); if (ask === 'raid') chooseRaid('fight'); else if (ask === 'fail') chooseEnd('self'); else if (ask === 'won') { ask = ''; closeSplash(); } } return; }   // Enter presses whichever choice has focus
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); closeSplash(); }
});
$('top').addEventListener('click', e => {
  if (e.target.closest('[data-raid]')) { raidCard(); return; }
  if (e.target.closest('[data-fail]')) { failCard(); return; }
  if (e.target.closest('[data-min]')) { minHud = !minHud; store.set('oakmere-min', minHud ? '1' : '0'); hud(); return; }
  if (!e.target.closest('[data-go]') || !goAct) return;
  if (goAct.drawer) drawer = goAct.drawer; else if (goAct.tile !== undefined) { const x = goAct.tile % S.size, y = goAct.tile / S.size | 0, [ix, iy] = iso(x, y); tool = null; armed = null; hover = null; drawer = null; setMenu(false); sel = { x, y }; cam.x = ix; cam.y = iy; } else { const B = BUILDINGS[goAct.tool]; cat = B.cat; tool = goAct.tool; sel = null; armed = null; hover = null; drawer = null; buildMenu(); setMenu(true); }
  hud();
});
function afterTick() {
  let al = '', gd = ''; for (const e of S.log.slice().reverse()) if (e.seq > seenSeq) { say(e.text, e.kind); if (/^(loss|warn|riot|rats|death)$/.test(e.kind)) al = 1; else if (e.kind === 'win') gd = 1; } if (al && !(S.pending && !S.pending.plan && !S.pending.asked)) sfx('alert'); else if (gd) sfx('good'); seenSeq = S.seq; dirty = true; checkTechs();
  if (S.pending && !S.pending.plan && !S.pending.asked) { S.pending.asked = true; raidCard(); }
  if (S.abandoned || (S.stage || 0) > (S.stageSeen || 0)) { S.stageSeen = S.stage; failCard(); }
  if (S.won && !S.wonSeen) winCard();
}
function frame(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now; acc += dt * speed; let ticked = false, guard = 0;
  while (acc >= CONFIG.secondsPerDay && guard++ < 12) {
    acc -= CONFIG.secondsPerDay; ticked = true; const was = season(S);
    if (S.abandoned) { acc = 0; ticked = false; break; }
    if (step(S) === 'win') say('The keep stands. Oakmere is now a town of renown!', 'win');
    if (season(S) !== was) say(season(S) === 'Winter' ? 'Winter. Farms nearly stop, and homes need firewood and lamp oil.' : season(S) + ' arrives.', 'warn');
    if (S.pending && !S.pending.plan && !S.pending.asked) { acc = 0; break; }   // stop on the day the raiders are sighted
    if (S.abandoned || (S.stage || 0) > (S.stageSeen || 0)) { acc = 0; break; }
  }
  if (guard >= 12) acc = 0;
  if (ticked) { afterTick(); hud(); }
  moveWalkers(dt * Math.min(speed || 1, 2));
  $('log').innerHTML = msgs.filter(m => now - m.t < 8000).map(m => `<div class="${m.kind}">${m.m}</div>`).join('');
  if (!intro) draw(dt);   // the cutscene covers the village, so don't spend a phone's time drawing it underneath
  requestAnimationFrame(frame);
}
