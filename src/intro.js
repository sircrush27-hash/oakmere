/* ============ The opening ============
   Five painted scenes, about 48 seconds, drawn frame by frame on a 640x480 picture (the PlayStation's shape).
   The music "intro" in audio.js is written to the same timing. */
const SCENES = [
  { len: 75 / 7, text: 'Before there was a town, there was an oak beside still water.' },
  { len: 60 / 7, text: 'Seven travellers came up the river road, and chose to stay.' },
  { len: 60 / 7, text: 'Roofs rose. Fields turned. The seasons kept their count.' },
  { len: 60 / 7, text: 'Not every lantern on the hill came as a friend.' },
  { len: 75 / 7, text: 'So raise your walls, steward. Build something that lasts.' }
];
const INTRO_LEN = SCENES.reduce((a, s) => a + s.len, 0);
let intro = null;

const Paint = (() => {
  const W = 640, H = 480, HZ = 312;   // HZ: the waterline
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const col = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], clamp(k))))})`; };
  const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  // drawing is kept cheap so phones can hold a high frame rate: glows are stamped from one picture per colour, not rebuilt every frame
  const glows = {};
  function glow(g, x, y, r, rgb, a) {
    let s = glows[rgb]; if (!s) { s = glows[rgb] = document.createElement('canvas'); s.width = s.height = 128; const c = s.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function sky(g, stops) { const gr = g.createLinearGradient(0, 0, 0, HZ); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); g.fillStyle = gr; g.fillRect(-80, -60, W + 160, H + 120); }
  function stars(g, t, a) { for (let i = 0; i < 120; i++) { g.globalAlpha = a * (.35 + .65 * Math.abs(Math.sin(t * (.6 + rnd(i)) + i))); disc(g, rnd(i + 1) * W, rnd(i + 2) * 190, .5 + rnd(i + 3) * 1.1, '#fff3d6'); } g.globalAlpha = 1; }
  function clouds(g, t, rgb, a) { for (let i = 0; i < 7; i++) { const x = ((rnd(i) * 800 + t * (3 + rnd(i + 5) * 6)) % 860) - 110, y = 50 + rnd(i + 9) * 150; g.fillStyle = `rgba(${rgb},${a})`; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 26, y + rnd(i * 7 + k) * 8, 52 - k * 6, 7 + rnd(i + k) * 5, 0, 0, TAU); g.fill(); } } }
  function ridge(g, base, amp, seed, fill, shift = 0, step = 40) { const pts = [[-120, HZ + 20]]; for (let i = -3; i <= W / step + 4; i++) pts.push([i * step + shift, base - rnd(i * 3 + seed) * amp - (i % 2 ? amp * .25 : 0)]); pts.push([W + 120, HZ + 20]); poly(g, pts, fill); }
  function pine(g, x, y, h, fill) { for (let k = 0; k < 3; k++) poly(g, [[x, y - h + k * h * .2], [x + h * (.2 + k * .07), y - h * .45 + k * h * .2], [x - h * (.2 + k * .07), y - h * .45 + k * h * .2]], fill); g.fillStyle = fill; g.fillRect(x - 1.5, y - h * .2, 3, h * .2); }
  // the great oak: trunk, boughs and a few hundred clumps of leaves that sway
  function oak(g, x, y, s, t, leaves) {
    const bark = '#2b1b22'; poly(g, [[x - 30 * s, y], [x - 12 * s, y - 34 * s], [x - 10 * s, y - 96 * s], [x + 9 * s, y - 100 * s], [x + 13 * s, y - 36 * s], [x + 36 * s, y]], bark);
    g.strokeStyle = bark; g.lineCap = 'round'; for (const [dx, dy, w] of [[-70, -135, 13], [-30, -175, 11], [28, -170, 11], [74, -128, 12], [4, -190, 9]]) { g.lineWidth = w * s; g.beginPath(); g.moveTo(x, y - 80 * s); g.quadraticCurveTo(x + dx * .3 * s, y + dy * .85 * s, x + dx * s, y + dy * s); g.stroke(); }
    for (let layer = 0; layer < 3; layer++) { g.fillStyle = leaves[layer]; g.beginPath(); for (let i = 0; i < 90; i++) {
      const a = rnd(i + layer * 100) * TAU, r = Math.sqrt(rnd(i + layer * 100 + 50)), px = x + Math.cos(a) * r * 118 * s + Math.sin(t * .9 + i) * 1.6 * s + (layer - 1) * 4, py = y - 152 * s + Math.sin(a) * r * 68 * s - layer * 5 * s;
      const pr = (9 + rnd(i + 7) * 9) * s * (1 - layer * .22); g.moveTo(px + pr, py); g.arc(px, py, pr, 0, TAU);
    } g.fill(); }   // one fill for each layer of leaves
  }
  function house(g, x, y, w, roof, lit, smoke, t, grow = 1) {
    if (grow <= 0) return; const h = w * .6 * ease(grow), rise = w * .5 * ease(grow * 1.4 - .4);
    g.fillStyle = '#d8bf97'; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(20,10,20,.28)'; g.fillRect(x + w * .66, y - h, w * .34, h);
    g.strokeStyle = '#5a3b34'; g.lineWidth = Math.max(1, w / 26); g.strokeRect(x, y - h, w, h); g.beginPath(); g.moveTo(x + w * .5, y - h); g.lineTo(x + w * .5, y); g.stroke();
    poly(g, [[x - w * .12, y - h], [x + w * .5, y - h - rise], [x + w * 1.12, y - h]], roof); poly(g, [[x + w * .5, y - h - rise], [x + w * 1.12, y - h], [x + w * .5, y - h]], 'rgba(20,10,20,.22)');
    if (grow < .8) return;
    for (const wx of [.14, .66]) { g.fillStyle = lit ? '#ffd577' : '#4a3a48'; g.fillRect(x + w * wx, y - h * .7, w * .18, h * .34); if (lit) glow(g, x + w * (wx + .09), y - h * .53, w * .5, '255,190,90', .28 * lit); }
    g.fillStyle = '#5a3b34'; g.fillRect(x + w * .4, y - h * .5, w * .2, h * .5);
    if (smoke) for (let i = 0; i < 7; i++) { const k = (t * .22 + i / 7 + rnd(x)) % 1; g.fillStyle = `rgba(232,220,232,${.3 * (1 - k)})`; disc(g, x + w * .82 + Math.sin(k * 6 + x) * 5 + k * 14, y - h - rise * .5 - k * 55, 2 + k * 9, g.fillStyle); }
  }
  function person(g, x, y, s, t, walk, coat, pack) {
    const sw = walk ? Math.sin(t * 6 + x * .1) : 0, bob = walk ? Math.abs(Math.cos(t * 6 + x * .1)) * 1.5 * s : 0;
    g.strokeStyle = '#1d1226'; g.lineWidth = 3 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x + sw * 5 * s, y); g.moveTo(x, y - 10 * s); g.lineTo(x - sw * 5 * s, y); g.stroke();
    poly(g, [[x - 6 * s, y - 8 * s - bob], [x - 3.5 * s, y - 24 * s - bob], [x + 3.5 * s, y - 24 * s - bob], [x + 6 * s, y - 8 * s - bob]], coat);
    disc(g, x, y - 27.5 * s - bob, 3.8 * s, '#e3b08c'); poly(g, [[x - 5 * s, y - 28 * s - bob], [x, y - 35 * s - bob], [x + 5 * s, y - 28 * s - bob]], coat);
    if (pack) disc(g, x - 6 * s, y - 19 * s - bob, 5 * s, '#6d4a36');
  }
  function cart(g, x, y, t) {
    g.fillStyle = '#4a2f2a'; g.fillRect(x - 34, y - 26, 62, 13); g.fillStyle = '#d9c29a'; g.beginPath(); g.ellipse(x - 4, y - 26, 30, 24, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#8a6a50'; g.lineWidth = 1.5; for (const dx of [-16, 0, 16]) { g.beginPath(); g.ellipse(x - 4 + dx, y - 26, 6, 23 - Math.abs(dx) * .3, 0, Math.PI, 0); g.stroke(); }
    for (const dx of [-20, 16]) { g.strokeStyle = '#1d1226'; g.lineWidth = 3; g.beginPath(); g.arc(x + dx, y - 10, 10, 0, TAU); for (let k = 0; k < 4; k++) { const a = t * 2.4 + k * Math.PI / 4; g.moveTo(x + dx - Math.cos(a) * 10, y - 10 - Math.sin(a) * 10); g.lineTo(x + dx + Math.cos(a) * 10, y - 10 + Math.sin(a) * 10); } g.stroke(); }
    // the ox
    g.fillStyle = '#7a5a48'; g.beginPath(); g.ellipse(x + 56, y - 20, 18, 11, 0, 0, TAU); g.fill(); disc(g, x + 76, y - 26, 7, '#7a5a48'); g.strokeStyle = '#3b2a2a'; g.lineWidth = 4; g.beginPath(); for (const [dx, p] of [[44, 0], [52, 2], [62, 3], [69, 1]]) { g.moveTo(x + dx, y - 14); g.lineTo(x + dx + Math.sin(t * 5 + p) * 4, y); } g.moveTo(x + 28, y - 18); g.lineTo(x + 42, y - 20); g.stroke();
    g.strokeStyle = '#e8d9b8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 76, y - 32); g.quadraticCurveTo(x + 84, y - 40, x + 86, y - 32); g.stroke();
  }
  function castle(g, x, y, t, grow = 1) {
    const stone = '#9a93b2', dark = 'rgba(20,10,30,.25)';
    const tower = (tx, w, h) => { const hh = h * ease(grow); g.fillStyle = stone; g.fillRect(tx, y - hh, w, hh); g.fillStyle = dark; g.fillRect(tx + w * .62, y - hh, w * .38, hh); poly(g, [[tx - 5, y - hh], [tx + w / 2, y - hh - w * 1.3], [tx + w + 5, y - hh]], '#8a3d55'); g.fillStyle = '#2a1f30'; g.fillRect(tx + w / 2 - .8, y - hh - w * 1.3 - 16, 1.6, 17);
      const fy = y - hh - w * 1.3 - 16; poly(g, [[tx + w / 2, fy], [tx + w / 2 + 12, fy + 2 + Math.sin(t * 4 + tx) * 2], [tx + w / 2 + 22, fy + 5 + Math.sin(t * 4 + tx + 1) * 3], [tx + w / 2, fy + 9]], '#f2c24a');
      for (let k = 0; k < Math.floor(hh / 30); k++) { g.fillStyle = '#ffd577'; g.fillRect(tx + w * .34, y - hh + 12 + k * 28, 4, 9); } };
    const wh = 62 * ease(grow); g.fillStyle = stone; g.fillRect(x, y - wh, 130, wh); for (let i = 0; i < 9; i++) g.fillRect(x + i * 15, y - wh - 9, 9, 10); g.fillStyle = dark; g.fillRect(x + 86, y - wh, 44, wh);
    tower(x - 22, 28, 96); tower(x + 48, 34, 132); tower(x + 122, 26, 88);
    g.fillStyle = '#2a1f30'; g.beginPath(); g.moveTo(x + 52, y); g.lineTo(x + 52, y - 24); g.arc(x + 65, y - 24, 13, Math.PI, 0); g.lineTo(x + 78, y); g.fill();
  }
  // the lake: the picture above, upside down, broken into rippling strips
  function water(g, src, t, tint, a) {
    const k = src.width / W, gr = g.createLinearGradient(0, HZ, 0, H); gr.addColorStop(0, tint[0]); gr.addColorStop(1, tint[1]); g.fillStyle = gr; g.fillRect(-80, HZ, W + 160, H - HZ + 60);
    for (let y = 0; y < H - HZ; y += 3) { const sy = HZ - 3 - y * 1.25; if (sy < 0) break; g.globalAlpha = a * (1 - y / (H - HZ) * .8); g.drawImage(src, 0, sy * k, src.width, 3 * k, Math.sin(y * .21 + t * 2) * (1 + y * .045), HZ + y, W, 3.4); }
    g.globalAlpha = 1; for (let i = 0; i < 40; i++) { const y = HZ + 6 + rnd(i) * (H - HZ - 10), x = (rnd(i + 3) * W + t * 8 * (rnd(i + 4) - .5) + W) % W; g.fillStyle = `rgba(255,230,200,${.22 * Math.abs(Math.sin(t * 1.5 + i))})`; g.fillRect(x, y, 8 + rnd(i + 5) * 26, 1.4); }
  }
  function drift(g, t, n, kind) {   // things in the air: fireflies, petals, leaves, snow, embers
    for (let i = 0; i < n; i++) {
      const sp = kind === 'ember' ? -30 - rnd(i) * 50 : kind === 'fly' ? 0 : 18 + rnd(i) * 30;
      const x = (rnd(i + 1) * 700 + t * (kind === 'fly' ? 0 : 14) + Math.sin(t * .9 + i) * 22) % 700 - 30, y = kind === 'fly' ? 210 + rnd(i + 2) * 200 + Math.sin(t * 1.3 + i * 2) * 12 : ((rnd(i + 2) * 480 + t * sp) % 480 + 480) % 480;
      if (kind === 'fly') glow(g, x, y, 9, '255,220,120', .5 * Math.abs(Math.sin(t * 2 + i)));
      else if (kind === 'ember') glow(g, x, y, 4, '255,140,60', .7);
      else disc(g, x, y, kind === 'snow' ? 1.2 + rnd(i + 4) * 1.6 : 2 + rnd(i + 4) * 1.5, kind === 'snow' ? 'rgba(255,255,255,.85)' : kind === 'petal' ? '#ffd3e0' : i % 2 ? '#e8913b' : '#c85a3a');
    }
  }
  function birds(g, t, x, y) { g.strokeStyle = '#2b1b33'; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const bx = x + i * 22 + rnd(i) * 14 + t * 24, by = y + Math.abs(i - 2.5) * 8 + Math.sin(t + i) * 4, f = Math.sin(t * 7 + i * 1.7) * 4; g.beginPath(); g.moveTo(bx - 6, by - f); g.quadraticCurveTo(bx - 2, by - 2, bx, by); g.quadraticCurveTo(bx + 2, by - 2, bx + 6, by - f); g.stroke(); } }
  const shore = (g, fill) => poly(g, [[-80, HZ - 16], [70, HZ - 26], [190, HZ - 12], [330, HZ - 6], [470, HZ - 16], [720, HZ - 8], [720, HZ + 2], [-80, HZ + 2]], fill);

  const scenes = [
    // 0: night turns to dawn over the lone oak
    (g, t, p) => {
      const d = ease(p * 1.25 - .15);
      sky(g, [col('#0b0f2a', '#2a2a5e', d), col('#1c1d45', '#8a4a78', d), col('#2e2450', '#f0956a', d), col('#3a2a55', '#ffd28a', d)]);
      stars(g, t, 1 - d); glow(g, 430, 300 - d * 80, 190, '255,180,100', .55 * d); disc(g, 430, 300 - d * 80, 26, col('#c8c8e8', '#ffe9b0', d)); clouds(g, t, '255,170,150', .12 + .2 * d);
      ridge(g, 270, 90, 3, col('#1e1c3c', '#75527f', d), 0, 60); ridge(g, 296, 50, 11, col('#181632', '#4b3862', d)); for (let i = 0; i < 46; i++) pine(g, i * 15 - 10 + rnd(i) * 9, HZ - 8, 18 + rnd(i + 2) * 30, col('#10132a', '#2c3a4a', d));
      shore(g, col('#101426', '#3c5040', d)); oak(g, 170, HZ - 6, 1.05, t, [col('#0f1c24', '#2f5a3a', d), col('#152630', '#4d7c44', d), col('#1c3038', '#86a84c', d)]);
      if (p > .45) birds(g, t - SCENES[0].len * .45, 250, 120);
    },
    // 1: settlers come up the road in the morning
    (g, t, p) => {
      sky(g, ['#5b8fc4', '#9cc4dd', '#f6dcae']); glow(g, 520, 90, 170, '255,235,170', .6); disc(g, 520, 90, 24, '#fff3c4'); clouds(g, t, '255,255,255', .55);
      ridge(g, 268, 90, 3, '#8aa0bd', -t * 1.5, 60); ridge(g, 296, 54, 21, '#5f8a78', -t * 3); for (let i = 0; i < 34; i++) pine(g, i * 22 - t * 4 + rnd(i) * 12, HZ - 14, 20 + rnd(i + 2) * 34, i % 2 ? '#35604c' : '#2c5244');
      poly(g, [[-80, 258], [90, 244], [230, 262], [360, 250], [500, 272], [720, 256], [720, HZ + 2], [-80, HZ + 2]], '#6f9a4a');
      for (let n = 0; n < 60; n++) { g.fillStyle = n % 3 ? '#5c8a3e' : '#8ab055'; g.fillRect(rnd(n + 60) * 640, 268 + rnd(n + 90) * 40, 3, 4); }
      oak(g, 540, HZ - 26, .72, t, ['#2f5a3a', '#4d7c44', '#92b452']);
      poly(g, [[-80, 306], [120, 292], [300, 280], [470, 270], [486, 270], [400, 292], [220, 310], [60, HZ + 2], [-80, HZ + 2]], '#c9a06c');
      const walk = p < .86, x = mix(20, 330, Math.min(p / .86, 1)), road = xx => mix(303, 281, clamp(xx / 450));
      ['#8a3d44', '#3f5d8a', '#4d6b3a', '#7a5a3c', '#6a3f6e', '#a5693f', '#2f6f6a'].forEach((c, i) => { const px = i < 3 ? x - 52 - i * 30 : x + 106 + (i - 3) * 28; person(g, px, road(px) + (i % 2 ? 4 : -2), i === 4 ? 1.05 : 1.4, t, walk, c, i % 2 === 0); });
      cart(g, x, road(x), walk ? t : 0);
      drift(g, t, 26, 'petal'); if (p > .3) birds(g, t, 40, 80);
    },
    // 2: the village grows while the seasons turn
    (g, t, p, off) => {
      const k = clamp(p * 1.08) * 3.999, i = Math.floor(k), f = ease((k - i - .65) / .35), j = Math.min(3, i + 1), by = a => col(a[i], a[j], f);
      sky(g, [by(['#6aa0d0', '#3f7fc4', '#54518f', '#4a5c86']), by(['#f7e0c0', '#bfe0ee', '#f2a866', '#c6d2e4'])]); glow(g, 110 + p * 420, 130 - Math.sin(p * Math.PI) * 60, 130, '255,225,160', .5); disc(g, 110 + p * 420, 130 - Math.sin(p * Math.PI) * 60, 18, '#fff0bc'); clouds(g, t * 3, '255,255,255', .35);
      ridge(g, 262, 100, 3, by(['#8a92bd', '#7e9cc0', '#8a5a7c', '#aab6cf']), 0, 60); ridge(g, 290, 40, 31, by(['#5f8a6a', '#4f7f54', '#a86a44', '#e4ebf4']));
      for (let n = 0; n < 26; n++) pine(g, (n < 13 ? 20 + n * 13 : 470 + (n - 13) * 14) + rnd(n) * 8, HZ - 24, 26 + rnd(n + 2) * 30, by(['#2f5a46', '#284f3e', '#4a4636', '#7d93a0']));
      shore(g, by(['#79a84e', '#5f8f3c', '#b0893a', '#dfe6ee'])); poly(g, [[60, HZ - 20], [230, HZ - 70], [420, HZ - 84], [600, HZ - 30], [640, HZ - 6], [40, HZ - 6]], by(['#88b456', '#6c9c42', '#c49a42', '#eef2f7']));
      [[232, 232, 40, '#a5493f'], [396, 228, 38, '#56638c'], [306, 224, 46, '#8a3d44'], [180, 264, 46, '#b4813f'], [440, 262, 50, '#6d4a36'], [258, 268, 52, '#56638c'], [352, 270, 54, '#a5493f'], [110, 292, 46, '#6d4a36'], [516, 294, 48, '#8a3d44'], [210, 303, 52, '#8a3d44'], [398, 305, 56, '#b4813f'], [304, 306, 48, '#56638c']]
        .forEach(([x, y, w, roof], n) => house(g, x, y, w, i === 3 && f < .9 ? '#dfe4ee' : roof, i === 3 ? 1 : i === 2 ? .6 : 0, n % 2 === 0, t, (p - n * .045) * 7 + (n < 3 ? 1 : 0)));
      oak(g, 590, HZ + 2, .8, t, [by(['#3f6a3e', '#2f5a3a', '#8a3a28', '#4a3a44']), by(['#e59ac0', '#4d7c44', '#d0602e', '#b9bfd0']), by(['#ffd0e2', '#86a84c', '#f0a640', '#f4f7fc'])]);
      for (let n = 0; n < 5; n++) person(g, 140 + ((n * 97 + t * (14 + n * 3)) % 340), HZ - 8, .8, t + n, true, ['#8a3d44', '#3f5d8a', '#4d6b3a', '#7a5a3c', '#6a3f6e'][n]);
      drift(g, t, 40, ['petal', 'petal', 'leaf', 'snow'][f > .5 ? j : i]);
    },
    // 3: night, and raiders on the ridge
    (g, t, p) => {
      sky(g, ['#05061a', '#161338', '#3a1c42', '#5e2438']); stars(g, t, .9); glow(g, 120, 100, 100, '190,200,255', .4); disc(g, 120, 100, 30, '#e9e7d8'); disc(g, 108, 92, 26, 'rgba(22,19,56,.55)'); clouds(g, t * 2, '120,60,110', .28);
      ridge(g, 236, 80, 3, '#1d1434', 0, 60);
      const crest = x => 244 + Math.sin(x * .017) * 7 + Math.sin(x * .041 + 1) * 3, edge = []; for (let x = -80; x <= 720; x += 16) edge.push([x, crest(x)]);
      poly(g, edge.concat([[720, HZ], [-80, HZ]]), '#47284a');   // the hill they stand on, lit warm along its crest
      g.strokeStyle = 'rgba(255,150,80,.45)'; g.lineWidth = 2; g.beginPath(); edge.forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x, y)); g.stroke();
      for (let n = 0; n < 16; n++) { const x = 620 - n * 24 - p * 90 + rnd(n) * 14, y = crest(x) + 2, fl = Math.sin(t * 11 + n * 2); person(g, x, y, 1.1, t + n, true, '#0a0612'); g.strokeStyle = '#0a0612'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 7, y - 10); g.lineTo(x - 10, y - 44); g.stroke(); glow(g, x - 10, y - 48, 24 + fl * 3, '255,130,50', .5); poly(g, [[x - 14, y - 45], [x - 10 + fl * 2.5, y - 59 - fl * 2], [x - 6, y - 45]], '#ffb13b'); }
      ridge(g, 290, 40, 41, '#120d24'); for (let n = 0; n < 40; n++) pine(g, n * 17 - 10 + rnd(n) * 9, HZ - 12, 20 + rnd(n + 2) * 32, '#0b0a1a');
      shore(g, '#0d0c1c'); [[150, 302, 42], [212, 306, 50], [285, 300, 38], [340, 308, 46], [412, 303, 36]].forEach(([x, y, w], n) => house(g, x, y, w, '#2c1c34', n === 3 && p > .6 ? 0 : 1, true, t));
      drift(g, t, 45, 'ember');
    },
    // 4: sunrise on the finished keep, then the name
    (g, t, p) => {
      sky(g, ['#3b3a78', '#b05c80', '#f59a62', '#ffe09a']); glow(g, 320, 210 - p * 60, 330, '255,200,110', .6); disc(g, 320, 210 - p * 60, 44, '#fff1bd');
      g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 12; n++) { const a = n / 12 * TAU + t * .05; poly(g, [[320, 210 - p * 60], [320 + Math.cos(a) * 640, 210 + Math.sin(a) * 640], [320 + Math.cos(a + .11) * 640, 210 + Math.sin(a + .11) * 640]], 'rgba(255,215,140,.07)'); } g.globalCompositeOperation = 'source-over';
      clouds(g, t, '255,190,160', .4); ridge(g, 270, 90, 3, '#8a5478', 0, 60); poly(g, [[110, HZ], [220, 226], [300, 204], [420, 212], [540, HZ]], '#4c4358');
      castle(g, 256, 222, t, p * 2.2); ridge(g, 302, 26, 51, '#3f4a44'); shore(g, '#4a5c3c');
      [[96, 303, 44, '#8a3d44'], [152, 306, 38, '#56638c'], [202, 300, 46, '#a5493f'], [392, 301, 42, '#6d4a36'], [444, 307, 48, '#b4813f'], [506, 303, 38, '#8a3d44']].forEach(([x, y, w, r]) => house(g, x, y, w, r, .7, true, t));
      oak(g, 44, HZ + 4, .78, t, ['#5a4030', '#8a7a34', '#d8a83c']); oak(g, 604, HZ + 4, .66, t, ['#3a4a30', '#5d7434', '#a8a844']);
      birds(g, t, 130, 90); drift(g, t, 20, 'leaf');
    }
  ];
  const tints = [['#3f3560', '#0e1026'], ['#79a9c4', '#2c4f70'], ['#6c8fae', '#22384f'], ['#2a1838', '#04040e'], ['#c97a62', '#2a2048']];

  let top, grain, shade;
  function frame(g, T) {   // draw the moment T seconds in
    let i = 0, t = T; while (i < SCENES.length - 1 && t >= SCENES[i].len) { t -= SCENES[i].len; i++; }
    const len = SCENES[i].len, p = clamp(t / len);
    if (!top) { top = document.createElement('canvas'); top.width = W; top.height = HZ; grain = document.createElement('canvas'); grain.width = grain.height = 128; const q2 = grain.getContext('2d'), d = q2.createImageData(128, 128); for (let n = 0; n < d.data.length; n += 4) { const v = Math.random() < .5 ? 0 : 255; d.data[n] = d.data[n + 1] = d.data[n + 2] = v; d.data[n + 3] = 14; } q2.putImageData(d, 0, 0); grain.pattern = g.createPattern(grain, 'repeat');
      shade = document.createElement('canvas'); shade.width = W; shade.height = H; const q3 = shade.getContext('2d'), v = q3.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); q3.fillStyle = v; q3.fillRect(0, 0, W, H); }
    const o = top.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, HZ); scenes[i](o, t, p);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const z = 1.02 + .08 * (i === 3 || i === 0 ? p : 1 - p), panx = (i % 2 ? 1 : -1) * (p - .5) * 16;   // a slow camera move
    g.setTransform(z, 0, 0, z, W / 2 * (1 - z) + panx, HZ * (1 - z));
    g.drawImage(top, 0, 0); water(g, top, T, tints[i], .55);
    if (i === 0) drift(g, t, 24, 'fly');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(shade, 0, 0);
    g.save(); g.translate((Math.random() * 128) | 0, (Math.random() * 128) | 0); g.fillStyle = grain.pattern; g.fillRect(-128, -128, W + 256, H + 256); g.restore();
    if (i === SCENES.length - 1 && t > len - 3.6) { const a = ease((t - (len - 3.6)) / 1.2); g.globalAlpha = a; g.textAlign = 'center'; g.font = "600 108px 'Grenze Gotisch', Georgia, serif"; g.lineWidth = 8; g.strokeStyle = '#2a1420'; g.strokeText('Oakmere', W / 2, 108); g.fillStyle = '#ffd56a'; g.fillText('Oakmere', W / 2, 108); g.globalAlpha = 1; }
    const fade = Math.max(1 - t / 1, i === SCENES.length - 1 ? (t - (len - .5)) / .5 : (t - (len - .7)) / .7);
    if (fade > 0) { g.fillStyle = `rgba(0,0,0,${clamp(fade)})`; g.fillRect(0, 0, W, H); }
    return i;
  }
  return { frame, W, H };
})();

function playIntro(done) {
  if (intro) return;
  const el = document.createElement('div'); el.id = 'intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Opening scene');
  el.innerHTML = `<canvas width="${Paint.W}" height="${Paint.H}"></canvas><p></p><small class="fps"></small><button data-skip="1">Skip</button>`; $('app').appendChild(el);
  const meter = el.querySelector('.fps'); let frames = 0, since = 0;   // frames actually drawn each second, to find out what a real phone manages
  const g = el.querySelector('canvas').getContext('2d'), p = el.querySelector('p'), me = intro = { el, at: 0, scene: -1, hold: null };
  const wasSpeed = speed; speed = 0; unlockedAudio = true; playMusic('intro');
  me.end = () => { if (intro !== me) return; intro = null; el.remove(); speed = wasSpeed; if (done) done(); };
  el.querySelector('button').onclick = () => me.end();
  const loop = now => {
    if (intro !== me) return;
    if (!me.at) me.at = now + 250;
    const T = me.hold ?? Math.max(0, (now - me.at) / 1000);
    if (T >= INTRO_LEN) { me.end(); return; }
    if (!since) since = now; else if (++frames && now - since >= 1000) { meter.textContent = Math.round(frames * 1000 / (now - since)) + ' fps'; frames = 0; since = now; }
    const i = Paint.frame(g, T); if (i !== me.scene) { me.scene = i; p.style.opacity = 0; setTimeout(() => { p.textContent = SCENES[i].text; p.style.opacity = 1; }, i ? 600 : 50); }
    requestAnimationFrame(loop);
  };
  setTimeout(() => requestAnimationFrame(loop), 30);   // the music's recordings are made first, then the picture starts with it
}
