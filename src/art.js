
/* ===== art_core.js: pixel buffer, colour helpers, face/roof shaders, steampunk props. 1 art pixel = 1 world pixel. ===== */
const PX = 1, TW = 128, TH = 64;              // tile = 128 x 64 art pixels
const BW = 192, BH = 240, BAX = 96, BAY = 192;   // building sprite canvas and tile-centre anchor
const ANCH = { ground: [66, 34], tree: [30, 92], rock: [34, 46], person: [16, 46] };
const CUSTOM_ART = {};
const h2 = (x, y, k) => hash(x | 0, y | 0, k | 0);
const _kc = {};
function K(h) { if (typeof h !== 'string') return h; return _kc[h] || (_kc[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]); }
const sh = (c, f) => { c = K(c); return [Math.max(0, Math.min(255, c[0] * f | 0)), Math.max(0, Math.min(255, c[1] * f | 0)), Math.max(0, Math.min(255, c[2] * f | 0))]; };
const mix = (a, b, t) => { a = K(a); b = K(b); return [a[0] + (b[0] - a[0]) * t | 0, a[1] + (b[1] - a[1]) * t | 0, a[2] + (b[2] - a[2]) * t | 0]; };
const warm = (c, t) => mix(c, '#ffb870', t), cool = (c, t) => mix(c, '#5a6ea0', t);

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  on(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  get(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return [0, 0, 0, 0]; const i = (y * this.w + x) * 4, d = this.d; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; }
  set(x, y, c, a) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; c = K(c); const i = (y * this.w + x) * 4, d = this.d;
    if (a === undefined || a >= 255) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    const da = d[i + 3] / 255, aa = a / 255, na = aa + da * (1 - aa), t = aa / na;
    d[i] = d[i] + (c[0] - d[i]) * t; d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * t; d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * t; d[i + 3] = na * 255;
  }
  rect(x, y, w, h, c, a) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); }
  line(x0, y0, x1, y1, c, a) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { this.set(x0, y0, c, a); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
  tline(x0, y0, x1, y1, t, c) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) this.disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t / 2, c); }
  poly(pts, c, al) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const fn = typeof c === 'function', n = pts.length;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
      const yc = y + .5, xs = [];
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - .5); x < Math.ceil(xs[k + 1] - .5); x++) { if (x < 0 || x >= this.w) continue; if (fn) { const col = c(x, y); if (col) this.set(x, y, col, al); } else this.set(x, y, c, al); }
    }
  }
  disc(cx, cy, r, c, a) { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) this.set(x, y, typeof c === 'function' ? c(x, y) : c, a); }
  ellipse(cx, cy, rx, ry, c, a) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.set(x, y, typeof c === 'function' ? c(x, y) : c, a); }
  ring(cx, cy, r, t, c) { for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d <= r && d > r - t) this.set(x, y, c); } }
  // coloured outline: each outline pixel is a darkened copy of the artwork next to it, so it reads as part of the material
  outline(col, k) {
    const w = this.w, h = this.h, d = this.d, add = []; k = k === undefined ? .42 : k;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (d[(y * w + x) * 4 + 3] > 0) continue; let best = null;
      for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const i = (ny * w + nx) * 4; if (d[i + 3] >= 200) { best = [d[i], d[i + 1], d[i + 2]]; break; } }
      if (best) add.push([x, y, col ? K(col) : mix(sh(best, k), '#1a1010', .35)]); }
    for (const [x, y, c] of add) this.set(x, y, c);
  }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
const SPR = new Map();
function spr(key, w, h, fn, outline) { let s = SPR.get(key); if (s) return s; if (CUSTOM_ART[key]) { SPR.set(key, CUSTOM_ART[key]); return CUSTOM_ART[key]; } const pc = new Px(w, h); fn(pc); if (outline !== null && outline !== undefined) pc.outline(outline === true ? null : outline); s = pc.canvas(); SPR.set(key, s); return s; }
function blit(g, s, x, y, ax, ay, flip, k = 1) { ax *= k; ay *= k; const w = (s.naturalWidth || s.width) * PX * k, h = (s.naturalHeight || s.height) * PX * k; if (flip) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(s, -(w - ax * PX), -ay * PX, w, h); g.restore(); } else g.drawImage(s, x - ax * PX, y - ay * PX, w, h); }

/* ---- iso box geometry: half-width h; faces are drawn from base line P upward ---- */
const geom = (cx, cy, h) => ({ L: [cx - h, cy], B: [cx, cy + h / 2], R: [cx + h, cy], T: [cx, cy - h / 2], h, cx, cy });
const up = (p, d) => [p[0], p[1] - d];
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const FL = G => ({ P: G.L, s: .5, w: G.h, side: 0 }), FR = G => ({ P: G.B, s: -.5, w: G.h, side: 1 });   // left and right wall faces
const fp = (F, u, v) => [F.P[0] + u, F.P[1] + u * F.s - v];                                              // point on a face at (u across, v up)
function quad(pc, F, u0, u1, v0, v1, c) { pc.poly([fp(F, u0, v0), fp(F, u1, v0), fp(F, u1, v1), fp(F, u0, v1)], c); }

/* ---- wall materials: (u, v, ctx) -> colour ---- */
function wallFn(kind, pal) {
  pal = pal || {};
  if (kind === 'stone') { const base = pal.base || '#b9b0a0'; return (u, v) => { const row = Math.floor(v / 7), off = (row & 1) * 8, cu = Math.floor((u + off) / 16), mu = (u + off) % 16, mv = v % 7; const j = h2(cu, row, 3); let c = sh(base, .88 + j * .24); if (mu < 1 || mv < 1) return sh(base, .6); if (mv >= 6) c = sh(c, 1.12); if (mu >= 15) c = sh(c, .93); if (v < 10) c = mix(c, '#5f7a45', (10 - v) / 10 * .35 * h2(u >> 2, 9, 5)); return (h2(u, v, 7) > .94) ? sh(c, .85) : c; }; }
  if (kind === 'brick') { const base = pal.base || '#a85a3c'; return (u, v) => { const row = Math.floor(v / 4), off = (row & 1) * 4, cu = Math.floor((u + off) / 8); if ((u + off) % 8 < 1 || v % 4 < 1) return [196, 178, 158]; return sh(base, .85 + h2(cu, row, 4) * .3); }; }
  if (kind === 'plank') { const base = pal.base || '#8a6038'; return (u, v) => { const b = Math.floor(u / 7); if (u % 7 < 1) return sh(base, .55); let c = sh(base, .9 + h2(b, 1, 6) * .2); if (h2(b, Math.floor(v / 9), 8) > .93 && v % 9 === 4) c = sh(c, .6); return h2(u, v >> 1, 2) > .85 ? sh(c, .9) : c; }; }
  // plaster with timber frame on a stone footing (default)
  const base = pal.base || '#e8d8b4', tim = pal.timber || '#5a3b24', foot = pal.foot || '#8d877c', H = pal.H || 40;
  return (u, v) => {
    if (v < 8) { const row = v < 4 ? 0 : 1, cu = Math.floor((u + row * 8) / 16); return ((u + row * 8) % 16 < 1 || v === 4 || v === 0) ? sh(foot, .6) : sh(foot, .85 + h2(cu, row, 4) * .25); }
    const post = u % 34 < 3 || u < 3 || u > (pal.W || 80) - 4, rail = (v >= 8 && v < 11) || (v >= H - 4) || (v >= H * .55 && v < H * .55 + 3);
    if (post || rail) return (h2(u, v >> 2, 9) > .8) ? sh(tim, .8) : (v % 11 === 0 ? sh(tim, 1.25) : tim);
    const pu = u % 34, br = Math.abs(pu - 3 - (v - 11) * .55) < 1.1 && v > 11 && v < H * .55 - 1; if (br && (pal.brace !== false)) return tim;
    return sh(base, .94 + h2(u, v, 5) * .1 - (v > H - 8 ? .04 : 0));
  };
}
/* ---- paint a wall face with a material and light factor ---- */
function paintFace(pc, F, H, fn, f) {
  const pts = [fp(F, 0, 0), fp(F, F.w, 0), fp(F, F.w, H), fp(F, 0, H)];
  pc.poly(pts, (x, y) => { const u = x + .5 - F.P[0], v = F.P[1] + u * F.s - (y + .5); let c = fn(u, v); if (!c) return null; c = K(c); let k = f * (F.side ? 1 : 1 - .1 * u / F.w); if (v < 6) k *= .86 + .023 * v; if (H - v < 5) k *= .9 + .02 * (H - v); return sh(c, k); });
}
function box(pc, cx, cy, h, H, kind, pal) {
  const G = geom(cx, cy, h); pal = Object.assign({ H, W: h }, pal || {}); const fn = wallFn(kind, pal);
  paintFace(pc, FL(G), H, fn, 1); paintFace(pc, FR(G), H, fn, .72); G.H = H; G.fn = fn; return G;
}
/* ---- roof materials: (a along the ridge, b up the slope, ctx) ---- */
function roofFn(kind, pal) {
  pal = pal || {}; const base = pal.base || '#a8553a';
  if (kind === 'thatch') return (a, b) => { const j = h2(a >> 1, b >> 2, 3), st = (h2((a * .7 + b * .35) | 0, 5, 7)); let c = sh(base, .85 + j * .25 + st * .1); if (a % 9 === 0) c = sh(c, .72); if (b % 8 === 7) c = sh(c, .8); return c; };
  if (kind === 'copper') return (a, b) => { const seam = a % 14 === 0, n = h2(a >> 2, b >> 2, 5), c = mix('#c4743c', '#4fa58a', Math.min(1, .15 + b / 70 + n * .35)); return seam ? sh(c, .72) : sh(c, .92 + h2(a, b, 6) * .16); };
  const rh = kind === 'shingle' ? 5 : 6, tw = kind === 'slate' ? 12 : kind === 'shingle' ? 6 : 10, bs = kind === 'slate' ? '#59627a' : base;
  return (a, b) => { const r = Math.floor(b / rh), off = (r & 1) * tw / 2, cu = Math.floor((a + off) / tw), mu = (a + off) % tw, mv = b % rh; const j = h2(cu, r, 8); let c = sh(bs, .84 + j * .3); if (mv === 0) return sh(c, .55); if (mv === 1) c = sh(c, .8); if (mv === rh - 1) c = sh(c, 1.22); if (mu === 0) c = sh(c, .72); if (mu === tw - 1) c = sh(c, 1.1); if (kind === 'tile' && mv === 2 && mu > 1 && mu < tw - 2) c = sh(c, 1.06); return c; };
}
/* a roof plane given eave start/end and ridge start; light factor f */
function roofPlane(pc, E0, E1, R0, fn, f) {
  const ux = E1[0] - E0[0], uy = E1[1] - E0[1], vx = R0[0] - E0[0], vy = R0[1] - E0[1], det = ux * vy - uy * vx, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
  const R1 = [E1[0] + vx, E1[1] + vy];
  pc.poly([E0, E1, R1, R0], (x, y) => { const px = x + .5 - E0[0], py = y + .5 - E0[1], t = (px * vy - py * vx) / det, s = (ux * py - uy * px) / det; const c = fn(Math.floor(t * lu), Math.floor(s * lv)); return c ? sh(c, f * (.9 + .12 * s)) : null; });
  pc.line(E0[0], E0[1], E1[0], E1[1], sh(K('#2a1a12'), 1)); pc.line(R0[0], R0[1], R1[0], R1[1], sh(fn(3, 3) || '#aaa', 1.3));
}
/* gable roof over box G: ridge runs parallel to the left face (gable end faces right). ov = overhang */
function gable(pc, G, H, RH, kind, pal, ov) {
  ov = ov === undefined ? 6 : ov; const R = geom(G.cx, G.cy, G.h + ov), Lh = up(R.L, H), Bh = up(R.B, H), Rh = up(R.R, H), Th = up(R.T, H);
  const a = up(lerp2(Lh, Th, .5), RH), z = up(lerp2(Bh, Rh, .5), RH), fn = roofFn(kind, pal);
  // gable end wall triangle (on the footprint, not the overhang)
  const g0 = geom(G.cx, G.cy, G.h), B0 = up(g0.B, H), R0 = up(g0.R, H), Z0 = up(lerp2(B0, R0, .5), RH);
  const F = FR(g0); pc.poly([B0, R0, Z0], (x, y) => { const u = x + .5 - F.P[0], v = F.P[1] + u * F.s - (y + .5); const c = K(G.fn ? G.fn(u, v) : '#d8c8a8'); return sh(c, .72 * (v > H + (RH * (1 - Math.abs(u - g0.h / 2) / (g0.h / 2))) - 3 ? .9 : 1)); });
  roofPlane(pc, Th, Rh, a, (u, v) => fn(u, v), .7);
  roofPlane(pc, Lh, Bh, a, (u, v) => fn(u, v), 1);
  pc.line(Bh[0], Bh[1], z[0], z[1], sh('#3a2616', 1)); pc.line(Rh[0], Rh[1], z[0], z[1], sh('#3a2616', .9)); // barge boards
  return { a, z, Lh, Bh, Rh, Th, ridgeY: Math.min(a[1], z[1]) };
}
function flatTop(pc, G, H, kind, pal) { const fn = roofFn(kind || 'tile', pal); pc.poly([up(G.T, H), up(G.R, H), up(G.B, H), up(G.L, H)], (x, y) => sh(fn(x, y * 2), 1.05)); }
function pyramid(pc, cx, cy, h, H, RH, kind, pal) { const G = geom(cx, cy, h), fn = roofFn(kind, pal), ap = [cx, cy - H - RH], Lh = up(G.L, H), Bh = up(G.B, H), Rh = up(G.R, H);
  pc.poly([Lh, Bh, ap], (x, y) => sh(fn(x * 1.0 | 0, (Bh[1] - y) | 0), 1)); pc.poly([Bh, Rh, ap], (x, y) => sh(fn(x | 0, (Bh[1] - y) | 0), .72)); pc.line(Bh[0], Bh[1], ap[0], ap[1], sh(fn(2, 3) || '#999', 1.25)); pc.line(Lh[0], Lh[1], Bh[0], Bh[1], '#2a1a12'); pc.line(Bh[0], Bh[1], Rh[0], Rh[1], '#2a1a12'); return ap; }

/* ---- details on faces ---- */
function win(pc, F, u, v, w, h, o) {
  o = o || {}; const fr = o.frame || '#4a3020', glow = o.glow === false ? ['#6a8aa8', '#4a6888'] : ['#ffe7a0', '#f1a94a'];
  if (o.shutters !== false) { quad(pc, F, u - 5, u - 1, v, v + h, o.shut || '#4e6a48'); quad(pc, F, u + w + 1, u + w + 5, v, v + h, o.shut || '#4e6a48'); }
  quad(pc, F, u - 1, u + w + 1, v - 2, v + h + 1, fr);
  pc.poly([fp(F, u, v), fp(F, u + w, v), fp(F, u + w, v + h), fp(F, u, v + h)], (x, y) => { const vv = F.P[1] + (x + .5 - F.P[0]) * F.s - (y + .5) - v; return mix(glow[0], glow[1], Math.max(0, Math.min(1, 1 - vv / h))); });
  if (o.arch) pc.poly([fp(F, u - 1, v + h), fp(F, u + w / 2, v + h + w * .45), fp(F, u + w + 1, v + h)], (x, y) => glow[0]);
  const m = fp(F, u + w / 2, v), m2 = fp(F, u + w / 2, v + h + (o.arch ? w * .3 : 0)); pc.line(m[0], m[1], m2[0], m2[1], fr); const l1 = fp(F, u, v + h / 2), l2 = fp(F, u + w, v + h / 2); pc.line(l1[0], l1[1], l2[0], l2[1], fr);
  quad(pc, F, u - 2, u + w + 2, v - 3, v - 1, o.sill || '#cfc6b4');
}
function door(pc, F, u, w, h, col, o) { o = o || {}; col = col || '#6a4428'; quad(pc, F, u - 2, u + w + 2, 0, h + 2, '#3a2616'); pc.poly([fp(F, u, 0), fp(F, u + w, 0), fp(F, u + w, h), fp(F, u + w / 2, h + w * .35), fp(F, u, h)], (x, y) => { const uu = x + .5 - F.P[0] - u; return (uu % 6 < 1) ? sh(col, .7) : sh(col, .95 + h2(uu | 0, y, 3) * .1); });
  const k = fp(F, u + w - 3, h * .45); pc.set(k[0], k[1], '#f2c24a'); pc.set(k[0], k[1] + 1, '#f2c24a'); if (o.bands) for (const v of [h * .3, h * .7]) { const a = fp(F, u, v), b = fp(F, u + w, v); pc.line(a[0], a[1], b[0], b[1], '#2a2a2e'); } }

/* ---- steampunk props ---- */
function gear(pc, x, y, r, teeth, c, ph) { c = c || '#c9962c'; teeth = teeth || 8; pc.disc(x, y, r, sh(c, .85)); pc.disc(x - .5, y - .5, r - 1.5, c); for (let i = 0; i < teeth; i++) { const a = (ph || 0) + i * Math.PI * 2 / teeth; pc.disc(x + Math.cos(a) * (r + 1), y + Math.sin(a) * (r + 1), 1.4, sh(c, 1.05)); } pc.disc(x, y, r * .45, '#2a1c12'); pc.disc(x, y, r * .2, sh(c, 1.3)); for (let i = 0; i < 3; i++) { const a = (ph || 0) + i * Math.PI / 3 * 2 + .5; pc.line(x, y, x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, sh(c, .7)); } pc.line(x - r * .6, y - r * .6, x - r * .2, y - r * .9, sh(c, 1.4)); }
function pipe(pc, pts, t, c) { t = t || 4; c = c || '#c4743c'; for (let i = 0; i + 1 < pts.length; i++) { pc.tline(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], t, sh(c, .78)); pc.tline(pts[i][0] - 1, pts[i][1] - 1, pts[i + 1][0] - 1, pts[i + 1][1] - 1, t - 2, c); pc.tline(pts[i][0] - 1, pts[i][1] - 1, pts[i + 1][0] - 1, pts[i + 1][1] - 1, 1, sh(c, 1.45)); }
  for (let i = 1; i + 1 < pts.length; i++) pc.disc(pts[i][0], pts[i][1], t / 2 + 1, '#d9a63c'); }
function puff(pc, x, y, s) { s = s || 1; for (const [dx, dy, r, a] of [[0, 0, 5, 150], [-5, -5, 4, 120], [4, -9, 5, 110], [-2, -15, 4, 80], [5, -21, 5, 55], [0, -28, 4, 32]]) pc.disc(x + dx * s, y + dy * s, r * s, '#f4f1ec', a); }
function chimney(pc, x, y, h, o) { o = o || {}; pc.rect(x, y - h, 9, h, o.col || '#8d7e6a'); pc.rect(x, y - h, 2, h, sh(o.col || '#8d7e6a', 1.2)); pc.rect(x + 7, y - h, 2, h, sh(o.col || '#8d7e6a', .75)); for (let j = 4; j < h; j += 7) pc.rect(x, y - h + j, 9, 1, sh(o.col || '#8d7e6a', .7)); pc.rect(x - 1, y - h - 3, 11, 3, '#6a5c4c'); pc.rect(x - 1, y - h - 3, 11, 1, '#9a8c78'); if (o.steam !== false) puff(pc, x + 5, y - h - 8); }
function lantern(pc, x, y) { pc.line(x, y - 6, x, y - 2, '#2a2a2e'); pc.rect(x - 2, y - 2, 5, 6, '#3a3030'); pc.rect(x - 1, y - 1, 3, 4, '#ffd66e'); pc.disc(x + .5, y + 1, 6, '#ffcf6a', 40); pc.set(x, y + 1, '#fff6c8'); }
function barrel(pc, x, y, c) { c = c || '#8a5a32'; pc.ellipse(x, y, 7, 3.5, '#2a1c12', 70); pc.rect(x - 6, y - 12, 12, 12, c); pc.rect(x - 6, y - 12, 3, 12, sh(c, 1.2)); pc.rect(x + 3, y - 12, 3, 12, sh(c, .75)); pc.rect(x - 6, y - 10, 12, 1, '#2a2a2e'); pc.rect(x - 6, y - 4, 12, 1, '#2a2a2e'); pc.ellipse(x, y - 12, 6, 2.5, sh(c, 1.25)); }
function crate(pc, x, y) { pc.rect(x, y - 12, 13, 12, '#b08a54'); pc.rect(x, y - 12, 13, 2, '#d8b478'); pc.rect(x + 11, y - 12, 2, 12, '#8a6a3a'); pc.line(x, y - 12, x + 12, y - 1, '#7a5a30'); pc.line(x + 12, y - 12, x, y - 1, '#7a5a30'); }
function flag(pc, x, y, c) { pc.line(x, y, x, y - 28, '#3a2a1c'); pc.poly([[x + 1, y - 28], [x + 17, y - 23], [x + 12, y - 20], [x + 17, y - 17], [x + 1, y - 14]], c); pc.set(x, y - 29, '#f2c24a'); pc.set(x, y - 30, '#f2c24a'); }
function groundShadow(pc, cx, cy, h, a) { pc.poly([[cx - 2, cy - h / 2 + 3], [cx + h + 10, cy + 3], [cx + 6, cy + h / 2 + 10], [cx - h - 6, cy + 4]], '#1a120c', a || 70); }

/* ===== art_terrain.js: ground, water, shores, banks, roads, trees, rocks ===== */
const GPAL = [['#6fa84a', '#7fb853', '#639a40'], ['#5c9a3d', '#6aad46', '#4f8a33'], ['#98973f', '#a9a84c', '#85863a'], ['#dde8ec', '#f1f7f9', '#c4d4da']];
const DIAMOND = [[66, 0], [132, 34], [66, 68], [0, 34]];
const plane = (x, y) => { const px = x + .5 - 66, py = y + .5 - 34; return [(px / 64 + py / 32) / 2, (py / 32 - px / 64) / 2]; };   // tile axes, -0.5 .. 0.5
function groundSprite(type, si, v, frame) {
  return spr('g_' + type + si + '_' + v + (type === 'water' ? '_' + frame : ''), 132, 68, pc => {
    const pal = GPAL[si];
    pc.poly(DIAMOND, (x, y) => {
      const n = vnoise(x / 11 + v * 5, y / 8, 3 + v), n2 = vnoise(x / 4, y / 3, 9), r = h2(x, y, v * 7 + 1);
      if (type === 'water') { const d = vnoise(x / 14 + v * 3, y / 9, 21); let c = mix('#3a7ba6', '#2c628c', d); if (n2 > .7) c = sh(c, 1.08); return r > .985 ? '#9fd0e6' : c; }
      if (type === 'rock') { let c = mix('#8f8980', '#77726a', n); if (r < .16) c = sh(c, .85); else if (r > .93) c = sh(c, 1.14); return c; }
      let c = n < .36 ? pal[2] : n > .64 ? pal[1] : pal[0]; c = K(c);
      if (r < .1) return sh(c, .92); if (r > .93) return sh(c, 1.07); if (n2 > .84) return sh(c, 1.05); return c;
    });
    if (type === 'water') {
      for (let i = 0; i < 14; i++) { const w = 6 + (h2(i, v, 31) * 8 | 0), x = (h2(i, v, 32) * 120 + frame * 5) % 124 + 4, y = 8 + h2(i, v, 33) * 52 | 0; if (pc.on(x, y) && pc.on(x + w, y)) { pc.rect(x, y, w, 1, '#bfe3f2', 190); pc.rect(x + 2, y + 1, w - 4, 1, '#7fb9d6', 120); } }
      for (let i = 0; i < 9; i++) { const x = h2(i, v, 41) * 120 + 6, y = 6 + h2(i, v, 42) * 56, p = (frame + i) % 4; if (pc.on(x, y) && p === 0) { pc.set(x, y, '#ffffff'); pc.set(x + 1, y, '#dff4ff'); } }
      return;
    }
    if (type === 'rock') { for (let i = 0; i < 26; i++) { const x = 8 + h2(i, v, 51) * 116, y = 6 + h2(i, v, 52) * 56; if (!pc.on(x, y)) continue; pc.set(x, y, '#6a655e'); pc.set(x + 1, y, '#6a655e'); if (i % 6 === 0) pc.line(x, y, x + 4, y + 2, '#6a655e'); if (i % 9 === 0) pc.set(x, y, '#c9843c'); } return; }
    // grass details: tufts, flowers, leaves, snow glints
    for (let i = 0; i < 46; i++) { const x = 6 + h2(i, v, 61) * 120 | 0, y = 4 + h2(i, v, 62) * 60 | 0; if (!pc.on(x, y) || !pc.on(x + 2, y)) continue; const dark = sh(pal[2], .7), lite = sh(pal[1], 1.2);
      if (si === 3) { pc.set(x, y, '#aac2cc'); pc.set(x + 1, y, '#b9cfd8'); if (i % 3 === 0) pc.set(x, y - 1, '#ffffff'); continue; }
      pc.set(x, y, dark); pc.set(x + 2, y, dark); pc.set(x + 1, y - 1, lite); pc.set(x + 1, y, dark); if (i % 2) pc.set(x + 1, y - 2, lite); }
    if (si < 2) for (let i = 0; i < 9; i++) { const x = 8 + h2(i, v, 71) * 116 | 0, y = 6 + h2(i, v, 72) * 56 | 0; if (!pc.on(x, y) || !pc.on(x + 1, y)) continue; const c = ['#fff6d8', '#f4d84a', '#f08ab0', '#ffffff', '#c9a0f0'][i % 5]; pc.set(x, y, c); pc.set(x + 1, y, c); pc.set(x, y - 1, sh(c, .85)); }
    if (si === 2) for (let i = 0; i < 14; i++) { const x = 8 + h2(i, v, 81) * 116 | 0, y = 6 + h2(i, v, 82) * 56 | 0; if (!pc.on(x, y) || !pc.on(x + 1, y)) continue; pc.set(x, y, ['#c8651f', '#d9a02c', '#a8421e'][i % 3]); pc.set(x + 1, y, ['#c8651f', '#d9a02c', '#a8421e'][i % 3]); }
  }, null);
}
const EDGES = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // bit order: up-right, down-right, down-left, up-left
function edgeDist(t, bit) { const [tx, ty] = t; return bit === 0 ? ty + .5 : bit === 1 ? .5 - tx : bit === 2 ? .5 - ty : tx + .5; }   // distance (in tiles) to that edge
/* foam and shallows on a water tile where neighbours are land */
function shoreSprite(mask, frame) {
  return spr('shore' + mask + '_' + frame, 132, 68, pc => {
    pc.poly(DIAMOND, (x, y) => { const t = plane(x, y); let best = 1; for (let b = 0; b < 4; b++) if (mask & (1 << b)) best = Math.min(best, edgeDist(t, b)); if (best >= .2) return null;
      const wave = Math.sin((x * .25 + y * .5) + frame * 1.57) * .018, e = best - wave;
      if (e < .035) return h2(x, y, 3) > .25 ? '#f4fbff' : '#cfeaf5'; if (e < .06) return [150, 205, 225]; if (e < .2 - .06 * h2(x >> 1, y, 5)) return null; return null; }, 255);
    pc.poly(DIAMOND, (x, y) => { const t = plane(x, y); let best = 1; for (let b = 0; b < 4; b++) if (mask & (1 << b)) best = Math.min(best, edgeDist(t, b)); if (best < .2 && best >= .06) return [86, 160, 190]; return null; }, 70);
  }, null);
}
/* earthen bank on a land tile where a neighbour is water */
function bankSprite(mask, si) {
  return spr('bank' + mask + '_' + si, 132, 68, pc => {
    pc.poly(DIAMOND, (x, y) => { const t = plane(x, y); let best = 1; for (let b = 0; b < 4; b++) if (mask & (1 << b)) best = Math.min(best, edgeDist(t, b)); const j = h2(x, y, 4) * .012; if (best + j > .075) return null;
      if (best + j < .028) return si === 3 ? '#9aa6a8' : '#5b4630'; if (best + j < .045) return si === 3 ? '#d4dde0' : '#7e6a48'; return si === 3 ? '#e8f0f2' : mix(GPAL[si][2], '#6b5a3a', .45); }, 255);
    for (let i = 0; i < 12; i++) { const x = 10 + h2(i, mask, 9) * 112 | 0, y = 4 + h2(i, mask, 10) * 60 | 0; if (pc.on(x, y) && pc.get(x, y)[0] < 140) { pc.set(x, y, '#a29684'); pc.set(x + 1, y, '#8a8070'); } }
  }, null);
}
/* cobbled road with curbs; mask bits as above (neighbour is road or building) */
function roadSprite(mask) {
  return spr('road' + mask, 132, 68, pc => {
    const W = mask ? .22 : .27;
    pc.poly(DIAMOND, (x, y) => { const [tx, ty] = plane(x, y); let e = -1;
      const inC = Math.abs(tx) <= W && Math.abs(ty) <= W; if (inC) e = Math.max(e, W - Math.max(Math.abs(tx), Math.abs(ty)));
      if (mask & 1 && ty <= 0 && Math.abs(tx) <= W) e = Math.max(e, W - Math.abs(tx)); if (mask & 2 && tx >= 0 && Math.abs(ty) <= W) e = Math.max(e, W - Math.abs(ty));
      if (mask & 4 && ty >= 0 && Math.abs(tx) <= W) e = Math.max(e, W - Math.abs(tx)); if (mask & 8 && tx <= 0 && Math.abs(ty) <= W) e = Math.max(e, W - Math.abs(ty));
      if (e < 0) return null; const j = h2(x, y, 3) * .008; if (e + j < .006) return null;
      if (e < .018) return '#4c4136'; if (e < .036) return h2(x >> 2, y >> 1, 4) > .3 ? '#c8bca6' : '#b3a68f'; if (e < .046) return '#6d6252';
      const cs = .05, cu = Math.floor(tx / cs + ((Math.floor(ty / cs) & 1) ? .5 : 0)), cv = Math.floor(ty / cs), fu = (tx / cs + ((cv & 1) ? .5 : 0)) % 1, fv = (ty / cs) % 1, uu = fu < 0 ? fu + 1 : fu, vv = fv < 0 ? fv + 1 : fv;
      if (uu < .13 || vv < .13) return '#5c5246'; let c = sh('#a69c8a', .86 + h2(cu, cv, 6) * .3); if (vv > .8 || uu > .85) c = sh(c, 1.1); if (h2(cu, cv, 8) > .93) c = mix(c, '#6d8a4c', .45); return c; });
    // wheel-worn centre line and a few weeds
    for (let i = 0; i < 6; i++) { const x = 20 + h2(i, mask, 13) * 92 | 0, y = 10 + h2(i, mask, 14) * 48 | 0; if (pc.on(x, y) && pc.get(x, y)[0] > 120) { pc.set(x, y, '#6a8f3e'); pc.set(x, y - 1, '#86ad4c'); } }
  }, null);
}
/* ---- trees: 60 x 96, trunk base at (30, 92) ---- */
const LEAF = [['#4f8f3f', '#6fb352', '#8fd06a', '#3a7030'], ['#2f7a35', '#41a047', '#62bd5c', '#26602b'], ['#b05a1f', '#d27c2a', '#ec9e3e', '#8a4418'], ['#6b5a48', '#6b5a48', '#6b5a48', '#4a3a2c']];
function bark(pc, x0, x1, y0, y1, taper) { for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), l = Math.round(x0 - (taper || 0) * t), r = Math.round(x1 + (taper || 0) * t); for (let x = l; x <= r; x++) { const k = (x - l) / Math.max(1, r - l); let c = mix('#7a5636', '#4a301c', k); if (h2(x, y >> 1, 4) > .82) c = sh(c, .78); if (k < .25) c = sh(c, 1.18); pc.set(x, y, c); } } }
function clump(pc, cx, cy, r, pal, si, seed) {
  pc.disc(cx, cy, r, (x, y) => { const dx = (x + .5 - cx) / r, dy = (y + .5 - cy) / r, l = -(dx * .55 + dy * .8); const n = h2(x, y, seed); let c = l > .35 ? pal[2] : l > -.15 ? pal[1] : l > -.55 ? pal[0] : pal[3]; c = K(c); if (n > .86) c = sh(c, 1.18); else if (n < .12) c = sh(c, .8); return c; });
}
function treeSprite(kind, si, v) {
  return spr('t_' + kind + si + '_' + v, 60, 96, pc => {
    const L = LEAF[si];
    if (kind === 0) { // pine
      const dark = si === 3 ? '#8ea39b' : '#1f4a2c', mid = si === 3 ? '#c4d4cc' : '#2d6a3a', lite = si === 3 ? '#f0f5f4' : '#43904c';
      bark(pc, 27, 32, 76, 92, 1);
      for (let k = 0; k < 5; k++) { const by = 82 - k * 14 - (v % 2), w = 24 - k * 4, top = by - 24 + k * 2, cx = 30;
        const pts = [[cx - w, by]]; for (let i = 1; i < 6; i++) pts.push([cx - w + (w * i / 6) * 0.1 - (i % 2 ? 2 : -1) * 0 + 0, by - (by - top) * i / 6 * .9 + 0]); 
        const left = [], right = []; for (let i = 0; i <= 5; i++) { const t = i / 5, jag = (i % 2 ? 3 : -1); left.push([cx - w * (1 - t) + jag * (1 - t) - 1, by - (by - top) * t]); right.push([cx + w * (1 - t) - jag * (1 - t) + 1, by - (by - top) * t]); }
        pc.poly([...left, ...right.reverse()], (x, y) => { const rel = (x + .5 - cx) / w, t = (by - y) / (by - top); let c = rel < -.05 ? lite : rel < .35 ? mid : dark; c = K(c); const n = h2(x >> 1, y, 12 + k); if (y > by - 4) c = sh(dark, .85); if (n > .84) c = sh(c, 1.2); else if (n < .14) c = sh(c, .78); return c; });
        for (let i = 0; i < w; i += 3) { pc.set(cx - w + i * 2 / 1.0 * .5, by, dark); pc.set(cx + i - w / 2, by + 1, sh(dark, .8)); }
        if (si === 3) pc.poly([[cx - w * .7, by - 6], [cx, top - 1], [cx + w * .7, by - 6], [cx + w * .3, by - 9], [cx, by - 12], [cx - w * .3, by - 9]], (x, y) => h2(x, y, 3) > .12 ? '#ffffff' : '#dbe8ee'); }
      if (si !== 3) { pc.set(30, 4, '#5aa85c'); } return; }
    // broadleaf (1) and gnarled lantern oak (2)
    bark(pc, 26, 33, 52, 92, 3); pc.line(30, 62, 15, 44, '#5a3d25'); pc.line(31, 60, 46, 42, '#5a3d25'); pc.line(30, 56, 29, 30, '#5a3d25'); pc.line(31, 62, 16, 45, '#7a5636');
    if (si === 3) { for (const [x, y] of [[15, 44], [46, 42], [29, 28], [20, 34], [40, 33]]) { pc.line(30, 56, x, y, '#5a3d25'); pc.set(x, y - 1, '#ffffff'); pc.set(x + 1, y - 1, '#e8f0f4'); pc.set(x - 1, y - 2, '#ffffff'); } }
    else { const sd = 20 + v; clump(pc, 30, 40, 22, L, si, sd); clump(pc, 17, 46, 15, L, si, sd + 1); clump(pc, 44, 46, 15, L, si, sd + 2); clump(pc, 24, 28, 15, L, si, sd + 3); clump(pc, 38, 27, 14, L, si, sd + 4); clump(pc, 30, 16, 10, L, si, sd + 5);
      if (si === 0) for (let i = 0; i < 16; i++) { const x = 12 + h2(i, v, 91) * 38 | 0, y = 8 + h2(i, v, 92) * 44 | 0; if (pc.on(x, y)) { pc.set(x, y, '#ffd0e0'); pc.set(x + 1, y, '#ffffff'); } }
      for (let i = 0; i < 18; i++) { const x = 8 + h2(i, v, 93) * 44 | 0, y = 8 + h2(i, v, 94) * 46 | 0; if (pc.on(x, y) && pc.get(x, y)[1] > pc.get(x, y)[0]) { pc.set(x, y, sh(L[2], 1.1)); pc.set(x + 1, y + 1, sh(L[0], .8)); } } }
    if (kind === 2) { lantern(pc, 47, 52); pc.line(46, 43, 46, 47, '#2a2a2e'); gear(pc, 28, 70, 4, 6, '#c9962c', v); pipe(pc, [[24, 82], [24, 72], [33, 66]], 3, '#c4743c'); }
  }, true);
}
/* ---- rocks: faceted boulder clusters with copper ore and crystal, 68 x 52, base centre (34, 46) ---- */
function boulder(pc, cx, by, w, h, seed, ore) {
  const o = [[cx - w * .5, by - h * .1], [cx - w * .42, by - h * .62], [cx - w * .12, by - h], [cx + w * .3, by - h * .92], [cx + w * .5, by - h * .5], [cx + w * .44, by - h * .05], [cx, by + h * .06]];
  const ridge = cx + w * (.05 + (seed % 3) * .06), topY = by - h * (.5 + (seed % 2) * .08);
  pc.poly(o, (x, y) => {
    let c = y < topY - (x - cx) * .22 ? '#cbc5ba' : x < ridge ? '#a29c91' : '#716b63'; c = K(c);
    const n = h2(x >> 1, y >> 1, seed + 3); if (n > .86) c = sh(c, 1.14); else if (n < .12) c = sh(c, .82);
    if (y < by - h * .75 && h2(x >> 2, y >> 2, seed) > .6) c = mix(c, '#7a9a52', .5);   // moss on top
    return c; });
  pc.line(ridge, topY, ridge - 2, by + 2, '#4c4740'); pc.line(cx - w * .3, by - h * .35, ridge, topY + 2, '#5a554e'); pc.line(ridge + 3, topY + 4, cx + w * .35, by - h * .3, '#5a554e');
  if (ore) for (let i = 0; i < 9; i++) { const tt = i / 8, x = cx - w * .3 + tt * w * .38 + (i % 2), y = by - h * .25 - tt * h * .28 + Math.sin(tt * 6) * 2; pc.set(x, y, '#e08a30'); pc.set(x + 1, y, '#b8601e'); pc.set(x, y - 1, i % 3 ? '#f2b25c' : '#ffd98a'); }
}
function rockSprite(v) {
  return spr('r_' + v, 68, 52, pc => {
    const k = v % 3;
    pc.ellipse(34, 46, 30, 6, '#3a3a30', 70);
    if (k === 0) { boulder(pc, 40, 46, 34, 30, 1, true); boulder(pc, 17, 47, 24, 20, 2, false); boulder(pc, 52, 48, 14, 12, 3, false); }
    else if (k === 1) { boulder(pc, 30, 46, 40, 36, 4, true); boulder(pc, 54, 48, 20, 16, 5, false); }
    else { boulder(pc, 22, 46, 26, 24, 6, false); boulder(pc, 46, 47, 30, 28, 7, true); boulder(pc, 34, 49, 16, 12, 8, false); }
    for (const [x, y, c] of [[14 + k * 5, 30, '#7fe0d8'], [46 - k * 4, 22, '#ffd98a'], [34, 18 + k * 2, '#7fe0d8']]) { pc.line(x, y + 7, x, y, c); pc.line(x + 1, y + 7, x + 1, y + 2, sh(c, .7)); pc.set(x, y - 1, '#ffffff'); }
  }, true);
}

/* ===== art_build.js part 1: homes and land buildings (part 2 appended in chunk 3) ===== */
const SEA = { snow: 3 };
function snowRoof(pc, a, z, w) { pc.tline(a[0], a[1], z[0], z[1], w || 5, '#f4f8fa'); pc.tline(a[0], a[1] + 2, z[0], z[1] + 2, 2, '#c9dae2'); }
function snowDots(pc, pts) { for (const [x, y, r] of pts) pc.ellipse(x, y, r, r * .5, '#f4f8fa'); }
function field(pc, cx, cy, hw, si, v) {   // crop rows on the ground diamond
  const D = [[cx, cy - hw / 2], [cx + hw, cy], [cx, cy + hw / 2], [cx - hw, cy]], cols = [['#6a4a2e', '#5a3d26'], ['#5ea63c', '#3f8a2c'], ['#d9b84a', '#b8923a'], ['#e6eef2', '#cfdde4']][si === 0 ? 0 : si];
  pc.poly(D, (x, y) => { const u = (x - cx) + (y - cy) * 2, row = Math.floor(u / 6); if (si === 3) return (row & 1) ? '#dbe6eb' : '#f0f6f8'; let c = (row & 1) ? cols[0] : cols[1]; if (si === 1 || si === 2) { if ((row & 1) === 0 && h2(x, y, 3) > .5) c = sh(c, 1.2); } if (si === 0 && (row & 1) === 0 && h2(x, y, 5) > .8) c = '#7cc04c'; return c; });
  pc.line(D[3][0], D[3][1], D[2][0], D[2][1], '#6b5638'); pc.line(D[2][0], D[2][1], D[1][0], D[1][1], '#6b5638');
}
function stoneCol(si) { return si === 3 ? '#cfd6d8' : '#b9b0a0'; }

const BUILD_ART = {
  cottage(pc, o) {
    const cA = o.v < .5, base = cA ? '#ecdcb6' : '#e4d0a4', rf = cA ? '#a8553a' : '#7a5a3c';
    groundShadow(pc, BAX, BAY, 40, 80);
    const G = box(pc, BAX, BAY - 2, 36, 32, 'plaster', { base, timber: '#5a3b24', W: 36, H: 32 });
    const L = FL(G), R = FR(G);
    win(pc, L, 8, 12, 9, 11, { shut: '#3f6a52' }); win(pc, L, 24, 12, 9, 11, { shut: '#3f6a52' });
    door(pc, R, 12, 12, 20, cA ? '#6a4428' : '#4a5a6a'); win(pc, R, 28, 12, 6, 9, { shutters: false });
    const rg = gable(pc, G, 32, 28, cA ? 'tile' : 'thatch', { base: rf }, 7);
    chimney(pc, rg.a[0] + 14, rg.a[1] + 12, 16, { col: '#8d7e6a' });
    pc.rect(BAX - 6, BAY + 22, 5, 3, '#b3563a'); pc.rect(BAX - 5, BAY + 20, 3, 2, '#5ea63c'); // window-box flowers near door
    if (o.si === 3) { snowRoof(pc, rg.a, rg.z, 6); snowDots(pc, [[rg.a[0] + 6, rg.a[1] + 12, 9], [rg.z[0] - 10, rg.z[1] + 10, 8]]); }
    lantern(pc, BAX + 4, BAY - 6);
  },
  manor(pc, o) {
    groundShadow(pc, BAX, BAY, 46, 85);
    const G = box(pc, BAX, BAY - 2, 44, 46, 'brick', { base: '#a8603f' }), L = FL(G), R = FR(G);
    for (const v of [10, 30]) for (const u of [8, 22, 36]) { if (v < 12 && u === 22 && false) continue; win(pc, L, u, v, 7, 10, { arch: v > 20, shut: '#2f4a5e' }); }
    door(pc, R, 14, 14, 22, '#3f4a5a', { bands: true }); win(pc, R, 6, 28, 6, 10, { shutters: false }); win(pc, R, 30, 28, 6, 10, { shutters: false }); win(pc, R, 32, 10, 6, 10, { shutters: false });
    const rg = gable(pc, G, 46, 26, 'slate', { base: '#59627a' }, 7);
    chimney(pc, rg.a[0] + 10, rg.a[1] + 10, 22, { col: '#7a4a38' }); chimney(pc, rg.z[0] - 22, rg.z[1] + 8, 18, { col: '#7a4a38', steam: false });
    pipe(pc, [[BAX - 40, BAY - 36], [BAX - 40, BAY - 2], [BAX - 46, BAY + 2]], 3, '#c4743c');
    lantern(pc, BAX + 6, BAY + 1); gear(pc, rg.a[0] + 24, rg.a[1] - 6, 5, 8, '#c9962c', 0);
    if (o.si === 3) { snowRoof(pc, rg.a, rg.z, 6); snowDots(pc, [[rg.a[0] + 12, rg.a[1] + 14, 10], [rg.z[0] - 12, rg.z[1] + 12, 9]]); }
  },
  well(pc, o) {
    groundShadow(pc, BAX, BAY, 22, 70);
    const cx = BAX, cy = BAY - 4;
    pc.ellipse(cx, cy + 6, 22, 11, '#8a8174'); pc.ellipse(cx, cy + 3, 22, 11, (x, y) => mix('#d1c9b8', '#9d9482', Math.max(0, (y - cy + 8) / 20)));
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = cx + Math.cos(a) * 21, y = cy + 3 + Math.sin(a) * 10.5; pc.line(x, y, x, y + 4, '#6e665a'); }
    pc.ellipse(cx, cy + 2, 16, 7.5, '#1d3a52'); pc.ellipse(cx - 1, cy + 3, 12, 5, '#2f6a94'); pc.line(cx - 8, cy + 3, cx - 3, cy + 3, '#bfe3f2');
    for (const x of [cx - 19, cx + 19]) { pc.rect(x - 2, cy - 36, 4, 40, '#6a4428'); pc.rect(x - 2, cy - 36, 1, 40, '#8a6038'); }
    pc.line(cx - 19, cy - 34, cx + 19, cy - 34, '#4a301c'); pc.poly([[cx - 26, cy - 31], [cx, cy - 48], [cx + 26, cy - 31], [cx, cy - 38]], o.si === 3 ? '#e8f0f2' : '#a8553a'); pc.poly([[cx - 26, cy - 31], [cx, cy - 38], [cx + 26, cy - 31], [cx, cy - 35]], '#7a3a28');
    pc.rect(cx - 1, cy - 33, 2, 14, '#3a2a1c'); gear(pc, cx, cy - 22, 6, 8, '#c9962c', (o.f || 0) * Math.PI / 16); pc.rect(cx - 4, cy - 12, 8, 7, '#8a5a32'); pc.rect(cx - 4, cy - 12, 8, 2, '#4a4a50');
    pipe(pc, [[cx + 19, cy - 8], [cx + 28, cy - 2], [cx + 28, cy + 8]], 3, '#c4743c');
  },
  farm(pc, o) {
    const si = o.si; field(pc, BAX, BAY, 62, si, o.v); groundShadow(pc, BAX - 14, BAY - 12, 26, 60);
    const G = box(pc, BAX - 16, BAY - 14, 26, 24, 'plank', { base: si === 3 ? '#9a6a44' : '#a8442e' }), L = FL(G), R = FR(G);
    door(pc, R, 6, 14, 18, '#5a3a22', { bands: true }); quad(pc, R, 6 - 2, 6 + 16, 18, 20, '#e8d8b0'); win(pc, L, 10, 10, 8, 8, { shutters: false });
    const rg = gable(pc, G, 24, 18, si === 3 ? 'shingle' : 'thatch', { base: '#c9a24c' }, 6);
    gear(pc, rg.z[0] - 6, rg.z[1] + 6, 4, 8, '#c9962c', 0); flag(pc, rg.a[0] + 4, rg.a[1] + 2, '#e8b844');
    if (si !== 3) { pc.ellipse(BAX + 26, BAY + 16, 11, 6, '#8c6a2a'); pc.ellipse(BAX + 26, BAY + 12, 10, 7, '#d9b84a'); pc.ellipse(BAX + 24, BAY + 9, 7, 5, '#ecd27a'); }
    else { snowRoof(pc, rg.a, rg.z, 5); pc.ellipse(BAX + 26, BAY + 14, 11, 6, '#e8f0f2'); }
    pc.line(BAX + 30, BAY - 8, BAX + 30, BAY - 28, '#4a301c'); pc.line(BAX + 22, BAY - 22, BAX + 38, BAY - 22, '#4a301c'); pc.disc(BAX + 30, BAY - 30, 4, '#d8b478'); pc.rect(BAX + 26, BAY - 34, 9, 2, '#6a4428');
  },
  lumber(pc, o) {
    groundShadow(pc, BAX, BAY, 42, 70);
    const G = box(pc, BAX + 4, BAY - 12, 30, 22, 'plank', { base: '#8a6038' }), L = FL(G), R = FR(G);
    door(pc, R, 8, 12, 16, '#4a3020'); win(pc, L, 12, 9, 8, 8, { shutters: false });
    const rg = gable(pc, G, 22, 16, o.si === 3 ? 'shingle' : 'shingle', { base: '#6a5a48' }, 6);
    pc.rect(rg.a[0] + 18, rg.a[1] + 6, 8, 14, '#4a4a50'); pc.rect(rg.a[0] + 18, rg.a[1] + 6, 2, 14, '#6a6a72'); puff(pc, rg.a[0] + 22, rg.a[1] + 2, .8); if (o.si === 3) snowRoof(pc, rg.a, rg.z, 5);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const x = BAX - 40 + i * 10 + r * 5, y = BAY + 12 - r * 8; pc.rect(x - 5, y - 4, 20, 8, '#8a5a32'); pc.ellipse(x - 5, y, 3, 4, '#d8b478'); pc.ellipse(x - 5, y, 1.5, 2, '#a07440'); pc.rect(x - 5, y - 4, 20, 1, '#a87a46'); }
    pc.ellipse(BAX + 32, BAY + 18, 9, 5, '#6a4a2c'); pc.ellipse(BAX + 32, BAY + 15, 9, 5, '#a07440'); pc.line(BAX + 28, BAY + 12, BAX + 38, BAY - 4, '#5a3a22'); pc.poly([[BAX + 36, BAY - 6], [BAX + 44, BAY - 4], [BAX + 38, BAY]], '#9aa0a8');
    gear(pc, BAX - 26, BAY - 8, 7, 8, '#c9962c', 0.3); pc.rect(BAX - 36, BAY + 2, 18, 3, '#7a5a38');
  },
  quarry(pc, o) {
    const si = o.si; groundShadow(pc, BAX, BAY, 42, 60);
    pc.poly([[BAX, BAY - 26], [BAX + 54, BAY], [BAX, BAY + 26], [BAX - 54, BAY]], (x, y) => { const d = Math.max(Math.abs(x - BAX) / 54, Math.abs(y - BAY) / 26); return d > .84 ? (si === 3 ? '#dfe6e8' : '#8e877b') : mix('#6a645a', '#8a8378', h2(x >> 1, y >> 1, 5)); });
    for (let k = 0; k < 3; k++) { const y = BAY - 14 + k * 8, w = 44 - k * 8; pc.line(BAX - w, y, BAX + w * .6, y + 3, '#5a554c'); pc.line(BAX - w, y + 1, BAX + w * .6, y + 4, '#a39c90'); }
    for (const [x, y] of [[-28, 4], [-16, 10]]) { const G = box(pc, BAX + x, BAY + y, 9, 9, 'stone', { base: si === 3 ? '#e2e8ea' : '#c6bfb0' }); void G; }
    for (let i = 0; i < 7; i++) { const x = BAX + 10 + h2(i, 1, 2) * 30, y = BAY + 4 + h2(i, 2, 2) * 10; pc.set(x, y, '#d9802c'); pc.set(x + 1, y, '#b8601e'); }
    const hx = BAX + 24, hy = BAY - 22; pc.line(hx, hy + 6, hx + 16, hy - 52, '#6a4428'); pc.line(hx + 14, hy + 8, hx + 16, hy - 52, '#6a4428'); pc.line(hx - 2, hy + 6, hx + 26, hy + 6, '#4a301c'); pc.line(hx + 16, hy - 52, hx - 30, hy - 40, '#8a6038'); pc.line(hx - 30, hy - 40, hx - 30, hy - 22, '#3a3a40');
    pc.rect(hx - 34, hy - 22, 8, 7, '#8a8378'); gear(pc, hx + 16, hy - 50, 7, 8, '#c9962c', o.v * 3); pipe(pc, [[hx + 20, hy - 46], [hx + 26, hy - 30], [hx + 22, hy + 4]], 3, '#c4743c');
    const G2 = box(pc, BAX - 30, BAY - 14, 15, 14, 'stone', { base: '#a9a090' }); const rg = gable(pc, G2, 14, 10, 'shingle', { base: '#6a5a48' }, 4); if (si === 3) snowRoof(pc, rg.a, rg.z, 4);
  },
  store(pc, o) {
    groundShadow(pc, BAX, BAY, 48, 80);
    const G = box(pc, BAX, BAY - 2, 44, 34, 'plank', { base: '#8c6a40' }), L = FL(G), R = FR(G);
    quad(pc, R, 6, 38, 0, 24, '#3a2616'); for (const [u0, u1] of [[7, 22], [22, 37]]) pc.poly([fp(R, u0, 0), fp(R, u1, 0), fp(R, u1, 22), fp(R, u0, 22)], (x, y) => { const uu = x - R.P[0]; return uu % 5 < 1 ? '#4a3020' : sh('#7a5230', .9 + h2(uu | 0, y, 3) * .2); });
    for (const v of [6, 16]) { const a = fp(R, 7, v), b = fp(R, 37, v); pc.line(a[0], a[1], b[0], b[1], '#2a2a2e'); }
    win(pc, L, 10, 18, 7, 8, { shutters: false }); win(pc, L, 28, 18, 7, 8, { shutters: false });
    const rg = gable(pc, G, 34, 24, o.si === 3 ? 'shingle' : 'shingle', { base: '#7a5a40' }, 7);
    pc.line(rg.z[0], rg.z[1], rg.z[0] + 18, rg.z[1] - 4, '#4a301c'); pc.line(rg.z[0] + 18, rg.z[1] - 4, rg.z[0] + 18, rg.z[1] + 8, '#2a2a2e'); gear(pc, rg.z[0] + 4, rg.z[1] - 2, 5, 8, '#c9962c', 0);
    crate(pc, BAX + 16, BAY + 30); crate(pc, BAX + 29, BAY + 24); barrel(pc, BAX - 8, BAY + 32); lantern(pc, BAX - 4, BAY - 6);
    if (o.si === 3) { snowRoof(pc, rg.a, rg.z, 6); snowDots(pc, [[rg.a[0] + 14, rg.a[1] + 12, 11], [rg.z[0] - 14, rg.z[1] + 14, 10]]); }
  },
  oilpress(pc, o) {
    groundShadow(pc, BAX, BAY, 44, 80);
    const G = box(pc, BAX - 6, BAY - 6, 34, 34, 'brick', { base: '#9a5a3c' }), L = FL(G), R = FR(G);
    door(pc, R, 10, 12, 18, '#4a3a2a', { bands: true }); win(pc, L, 10, 14, 8, 9, { arch: true, shut: '#3a4a5a' }); win(pc, L, 24, 14, 8, 9, { arch: true, shut: '#3a4a5a' });
    const rg = gable(pc, G, 34, 18, 'copper', {}, 6);
    for (const dx of [0, 13]) { { const X0 = BAX + 22 + dx; pc.poly([[X0, BAY - 14], [X0 + 12, BAY - 14], [X0 + 12, BAY + 24], [X0, BAY + 24]], (x, y) => mix('#e0944e', '#7a4222', (x - X0) / 12)); } pc.rect(BAX + 22 + dx, BAY - 14, 12, 3, '#e8b878'); for (const y of [-4, 10, 22]) pc.rect(BAX + 22 + dx, BAY + y, 12, 2, '#5a3018'); pc.ellipse(BAX + 28 + dx, BAY - 14, 6, 2.6, '#e8a860'); pc.disc(BAX + 28 + dx, BAY + 6, 2, '#ffe7a0'); }
    pipe(pc, [[BAX + 24, BAY - 14], [BAX + 24, BAY - 40], [BAX + 4, BAY - 52], [rg.z[0], rg.z[1]]], 3, '#c4743c'); gear(pc, BAX + 8, BAY - 56, 6, 8, '#c9962c', o.v * 3); puff(pc, BAX + 40, BAY - 44, .9);
    barrel(pc, BAX - 22, BAY + 34, '#6a4a2c'); barrel(pc, BAX - 8, BAY + 40, '#6a4a2c'); pc.ellipse(BAX - 16, BAY + 44, 14, 5, '#d9a82c', 120); if (o.si === 3) snowRoof(pc, rg.a, rg.z, 4);
  },
  mill(pc, o) {
    const f = o.f || 0; groundShadow(pc, BAX + 6, BAY, 40, 80);
    pc.poly([[BAX - 62, BAY + 10], [BAX - 36, BAY + 22], [BAX - 8, BAY + 36], [BAX - 8, BAY + 46], [BAX - 62, BAY + 20]], '#2f6a94', 0);
    const G = box(pc, BAX + 10, BAY - 6, 36, 38, 'stone', { base: stoneCol(o.si) }), L = FL(G), R = FR(G);
    door(pc, R, 12, 12, 18, '#5a3a22', { bands: true }); win(pc, R, 30, 14, 5, 8, { shutters: false }); win(pc, L, 24, 20, 6, 9, { shutters: false });
    const rg = gable(pc, G, 38, 24, o.si === 3 ? 'shingle' : 'thatch', { base: '#c9a24c' }, 6);
    // water wheel on the left face
    const wx = BAX - 38, wy = BAY - 6, R0 = 22, a0 = f * Math.PI / 12;
    pc.ellipse(wx, wy + 24, 18, 5, '#2f6a94', 200); pc.ellipse(wx, wy + 24, 14, 3, '#bfe3f2', 110);
    pc.ring(wx, wy, R0, 3, '#5a3a22'); pc.ring(wx, wy, R0 - 7, 2, '#7a5230');
    for (let i = 0; i < 8; i++) { const a = a0 + i * Math.PI / 4, x1 = wx + Math.cos(a) * R0, y1 = wy + Math.sin(a) * R0; pc.line(wx, wy, x1, y1, '#6a4428'); pc.tline(x1, y1, x1 + Math.cos(a + 1.57) * 5, y1 + Math.sin(a + 1.57) * 5, 3, '#a07440'); }
    pc.disc(wx, wy, 4, '#c9962c'); pc.disc(wx, wy, 1.6, '#2a1c12'); pc.line(wx + 4, wy, BAX - 8, wy - 6, '#3a3a40'); gear(pc, BAX - 6, BAY - 10, 5, 8, '#c9962c', a0 * 2);
    pipe(pc, [[BAX + 44, BAY - 48], [BAX + 44, BAY - 64]], 4, '#c4743c'); puff(pc, BAX + 44, BAY - 66, .8); flag(pc, rg.a[0] + 6, rg.a[1] + 2, '#c46a3a');
    pc.rect(BAX + 14, BAY + 24, 8, 8, '#d8c8a0'); pc.rect(BAX + 26, BAY + 28, 8, 8, '#d8c8a0'); if (o.si === 3) snowRoof(pc, rg.a, rg.z, 5);
  }
};
function buildingSprite(id, t, si, frame) {
  const o = { v: t ? t.v : .3, si, f: frame || 0 };
  const key = 'b_' + id + (id === 'cottage' ? (o.v < .5 ? 'a' : 'b') : '') + (id === 'cottage' || id === 'manor' || id === 'farm' || id === 'lumber' || id === 'quarry' || id === 'store' || id === 'oilpress' || id === 'mill' || id === 'hall' || id === 'scribe' || id === 'market' || id === 'chapel' || id === 'tavern' || id === 'smithy' || id === 'stable' || id === 'wainwright' || id === 'barracks' || id === 'armory' || id === 'keep' ? '_s' + (si === 3 ? 3 : 0) + (si === 2 ? 'a' : '') : '') + (id === 'farm' ? si : '') + (id === 'mill' || id === 'well' || id === 'hall' ? '_f' + ((frame || 0) & 7) : '');
  const fn = BUILD_ART[id] || (pc => { box(pc, BAX, BAY, 36, 36, 'plaster', {}); });
  return spr(key, BW, BH, pc => fn(pc, o), true);
}

/* ===== art_build2.js: civic, craft, trade, horse and guard buildings ===== */
function merlons(pc, G, H, col) { for (const [A, B] of [[G.L, G.B], [G.B, G.R]]) for (let i = 0; i <= 7; i++) { const p = lerp2(up(A, H), up(B, H), i / 7); pc.rect(p[0] - 2, p[1] - 6, 4, 6, col); pc.rect(p[0] - 2, p[1] - 6, 1, 6, sh(col, 1.2)); pc.rect(p[0] - 2, p[1] - 6, 4, 1, sh(col, 1.25)); } }
function awning(pc, x0, y0, x1, y1, d, c1, c2) { pc.poly([[x0, y0], [x1, y1], [x1, y1 + d], [x0, y0 + d]], (x, y) => { const k = Math.floor((x - x0) / 5) & 1; let c = k ? c1 : c2; if (y > Math.min(y0, y1) + d + (x - x0) * ((y1 - y0) / (x1 - x0)) - 3 - 0 && false) c = sh(c, .8); return c; }); for (let x = x0; x < x1; x += 5) pc.rect(x, y0 + (x - x0) * ((y1 - y0) / (x1 - x0)) + d, 4, 2, ((x - x0) / 5 & 1) ? c1 : c2); }
function banner(pc, x, y, c, h) { h = h || 22; pc.rect(x - 1, y - h - 6, 2, h + 6, '#3a2a1c'); pc.poly([[x + 1, y - h - 4], [x + 11, y - h - 4], [x + 11, y - 6], [x + 6, y - 10], [x + 1, y - 6]], (px, py) => (px - x) % 11 < 2 ? sh(c, 1.2) : c); pc.disc(x + 6, y - h + 3, 2, '#f2c24a'); }
function shield(pc, x, y, c) { pc.poly([[x - 5, y - 6], [x + 5, y - 6], [x + 5, y + 1], [x, y + 7], [x - 5, y + 1]], c); pc.line(x, y - 6, x, y + 6, '#f2c24a'); pc.line(x - 5, y - 2, x + 5, y - 2, '#f2c24a'); }
function armillary(pc, x, y, r) { pc.ring(x, y, r, 1.4, '#d9a63c'); pc.ellipse(x, y, r, r * .35, null || '#00000000', 0); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; pc.set(x + Math.cos(a) * r, y + Math.sin(a) * r * .35, '#f2c24a'); pc.set(x + Math.cos(a) * r * .4, y + Math.sin(a) * r, '#c9962c'); } pc.disc(x, y, 2.4, '#4a8ad0'); pc.line(x - r, y + r * .6, x + r, y - r * .6, '#c9962c'); }
function wheel(pc, x, y, r, ph) { pc.ring(x, y, r, 2.2, '#6a4428'); pc.ring(x, y, r - 2, 1, '#a07440'); for (let i = 0; i < 6; i++) { const a = (ph || 0) + i * Math.PI / 3; pc.line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, '#6a4428'); } pc.disc(x, y, 2.2, '#c9962c'); }
function snowOn(pc, o, rg, w) { if (o.si === 3) snowRoof(pc, rg.a, rg.z, w || 5); }

Object.assign(BUILD_ART, {
  hall(pc, o) {
    groundShadow(pc, BAX, BAY, 54, 85);
    const T = box(pc, BAX + 2, BAY - 34, 17, 78, 'stone', { base: stoneCol(o.si) }), TR = FR(T), TL = FL(T);
    const cf = fp(TR, 8.5, 62); pc.disc(cf[0], cf[1], 9, '#2a1c12'); pc.disc(cf[0], cf[1], 8, '#f4ead0'); pc.ring(cf[0], cf[1], 8.5, 1.6, '#c9962c');
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pc.set(cf[0] + Math.cos(a) * 6.4, cf[1] + Math.sin(a) * 6.4, '#4a3a2a'); }
    const ph = o.v * 6; pc.line(cf[0], cf[1], cf[0] + Math.cos(ph) * 6, cf[1] + Math.sin(ph) * 6, '#2a1c12'); pc.line(cf[0], cf[1], cf[0] + Math.cos(ph * 12) * 4, cf[1] + Math.sin(ph * 12) * 4, '#2a1c12'); pc.set(cf[0], cf[1], '#c9962c');
    win(pc, TL, 5, 40, 7, 14, { arch: true, shutters: false }); win(pc, TL, 5, 20, 7, 10, { shutters: false });
    const ap = pyramid(pc, BAX + 2, BAY - 34, 17, 78, 30, 'copper', {});
    pc.disc(ap[0], ap[1] - 2, 3, '#f2c24a'); pc.line(ap[0], ap[1] - 2, ap[0], ap[1] - 14, '#c9962c'); flag(pc, ap[0], ap[1] - 12, '#e8b844'); gear(pc, ap[0] - 22, ap[1] + 26, 5, 8, '#c9962c', (o.f || 0) * Math.PI / 16);
    const G = box(pc, BAX, BAY + 6, 52, 36, 'stone', { base: stoneCol(o.si) }), L = FL(G), R = FR(G);
    for (const u of [8, 24, 40]) win(pc, L, u, 14, 7, 14, { arch: true, shutters: false, frame: '#8d7e6a' });
    door(pc, R, 18, 16, 26, '#4a3020', { bands: true }); for (const u of [6, 38]) win(pc, R, u, 14, 7, 14, { arch: true, shutters: false, frame: '#8d7e6a' });
    quad(pc, R, 14, 38, 28, 32, '#c9962c'); pc.poly([fp(R, 16, 30), fp(R, 36, 30), fp(R, 26, 38)], '#8d7e6a');
    const rg = gable(pc, G, 36, 20, 'slate', { base: '#59627a' }, 6);
    chimney(pc, rg.a[0] + 12, rg.a[1] + 10, 14, { col: '#8d7e6a' }); lantern(pc, BAX - 4, BAY + 16); lantern(pc, BAX + 34, BAY + 8);
    pc.ellipse(BAX + 8, BAY + 46, 10, 4, stoneCol(o.si)); pc.ellipse(BAX + 8, BAY + 45, 6, 2.4, '#2f6a94');
    snowOn(pc, o, rg, 6);
  },
  scribe(pc, o) {
    groundShadow(pc, BAX, BAY, 44, 80);
    const G = box(pc, BAX, BAY - 2, 38, 42, 'plaster', { base: '#e6dcc0', timber: '#4a3020', W: 38, H: 42, foot: '#8d877c' }), L = FL(G), R = FR(G);
    for (const u of [6, 22]) { win(pc, L, u + 2, 22, 8, 12, { arch: true, shut: '#5a3a6a' }); win(pc, L, u + 2, 7, 6, 8, { shut: '#5a3a6a' }); }
    door(pc, R, 10, 12, 20, '#5a3a6a'); win(pc, R, 28, 14, 7, 14, { arch: true, shutters: false });
    pc.rect(BAX + 14, BAY + 22, 14, 9, '#e8d8b0'); pc.rect(BAX + 14, BAY + 22, 14, 2, '#c9a878'); pc.line(BAX + 21, BAY + 22, BAX + 21, BAY + 31, '#7a5a3a'); pc.line(BAX + 16, BAY + 26, BAX + 19, BAY + 26, '#4a3020'); pc.line(BAX + 23, BAY + 26, BAX + 26, BAY + 26, '#4a3020');
    const rg = gable(pc, G, 42, 26, 'shingle', { base: '#5a4a7a' }, 7);
    const mx = (rg.a[0] + rg.z[0]) / 2, my = (rg.a[1] + rg.z[1]) / 2 - 2; pc.line(mx, my, mx, my - 8, '#3a2a1c'); armillary(pc, mx, my - 18, 11); pc.line(rg.z[0] - 4, rg.z[1] + 4, rg.z[0] + 12, rg.z[1] - 20, '#8a6a3a'); pc.tline(rg.z[0] + 12, rg.z[1] - 20, rg.z[0] + 20, rg.z[1] - 30, 4, '#c9962c'); pc.disc(rg.z[0] + 21, rg.z[1] - 31, 3, '#4a8ad0');
    pipe(pc, [[BAX - 40, BAY - 20], [BAX - 44, BAY + 2]], 3, '#c4743c'); lantern(pc, BAX + 2, BAY + 2); snowOn(pc, o, rg, 6);
  },
  market(pc, o) {
    groundShadow(pc, BAX, BAY, 54, 55);
    const stall = (x, y, c1, c2, goods) => {
      pc.rect(x - 18, y, 36, 3, '#5a3a22'); pc.poly([[x - 18, y], [x, y + 9], [x + 18, y], [x + 18, y - 10], [x, y - 1], [x - 18, y - 10]], (px, py) => sh('#a8794a', .9 + h2(px, py, 3) * .2));
      for (let i = 0; i < 6; i++) { const gx = x - 14 + i * 5.6, gy = y - 6 + Math.abs(i - 2.5) * 1.8; pc.disc(gx, gy - 2, 2.6, goods[i % goods.length]); pc.set(gx - 1, gy - 3, '#ffffff', 120); }
      for (const px of [x - 18, x + 18]) { pc.rect(px - 1, y - 40, 3, 40, '#5a3a22'); pc.rect(px - 1, y - 40, 1, 40, '#7a5230'); }
      awning(pc, x - 22, y - 38, x + 22, y - 38, 12, c1, c2); pc.poly([[x - 22, y - 38], [x, y - 46], [x + 22, y - 38]], c1); pc.line(x - 22, y - 38, x, y - 46, c2); pc.line(x, y - 46, x + 22, y - 38, c2);
    };
    stall(BAX - 24, BAY - 12, '#b8402e', '#f0e4c8', ['#d94a3a', '#e8b844', '#7ab648']);
    stall(BAX + 26, BAY + 4, '#2e6a8a', '#f0e4c8', ['#e8b844', '#c47a3a', '#d94a3a']);
    barrel(pc, BAX - 4, BAY + 36); crate(pc, BAX + 6, BAY + 38); pc.ellipse(BAX - 40, BAY + 18, 7, 4, '#c9a24c'); pc.line(BAX - 46, BAY + 16, BAX - 34, BAY + 16, '#8a6a2c');
    pc.rect(BAX - 1, BAY - 54, 3, 46, '#3a3a40'); lantern(pc, BAX + 1, BAY - 52); gear(pc, BAX + 1, BAY - 42, 4, 8, '#c9962c', 0); flag(pc, BAX + 1, BAY - 54, '#e8b844'); if (o.si === 3) snowDots(pc, [[BAX - 24, BAY - 50, 20], [BAX + 26, BAY - 34, 20]]);
  },
  chapel(pc, o) {
    groundShadow(pc, BAX, BAY, 46, 80);
    const G = box(pc, BAX - 4, BAY - 2, 36, 38, 'stone', { base: stoneCol(o.si) }), L = FL(G), R = FR(G);
    for (const u of [6, 20]) win(pc, L, u + 2, 14, 7, 18, { arch: true, shutters: false, frame: '#8d7e6a' });
    // rose window on the gable end
    const rg = gable(pc, G, 38, 28, 'slate', { base: '#4a5470' }, 6);
    const rc = fp(R, 18, 42); pc.disc(rc[0], rc[1], 7, '#3a2a1c'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; pc.disc(rc[0] + Math.cos(a) * 4, rc[1] + Math.sin(a) * 4, 1.9, ['#d94a3a', '#4a8ad0', '#e8b844', '#7ab648'][i % 4]); } pc.disc(rc[0], rc[1], 2, '#ffe7a0');
    door(pc, R, 12, 12, 22, '#4a3020', { bands: true });
    const B = box(pc, BAX + 30, BAY - 14, 14, 60, 'stone', { base: stoneCol(o.si) }), BR = FR(B), BL = FL(B);
    win(pc, BL, 4, 38, 6, 12, { arch: true, shutters: false, glow: false, frame: '#8d7e6a' }); const bc = fp(BR, 7, 30); pc.disc(bc[0], bc[1], 5, '#c9962c'); pc.disc(bc[0], bc[1], 3, '#f2c24a'); pc.line(bc[0], bc[1] - 5, bc[0], bc[1] - 9, '#3a2a1c');
    const ap = pyramid(pc, BAX + 30, BAY - 14, 14, 60, 30, 'slate', { base: '#4a5470' }); pc.line(ap[0], ap[1], ap[0], ap[1] - 12, '#f2c24a'); pc.line(ap[0] - 4, ap[1] - 7, ap[0] + 4, ap[1] - 7, '#f2c24a'); gear(pc, ap[0] - 10, ap[1] + 26, 4, 8, '#c9962c', 0);
    lantern(pc, BAX - 4, BAY + 12); snowOn(pc, o, rg, 6);
  },
  tavern(pc, o) {
    groundShadow(pc, BAX, BAY, 48, 80);
    const G = box(pc, BAX, BAY - 2, 42, 46, 'plaster', { base: '#e0c898', timber: '#4a2c1c', W: 42, H: 46 }), L = FL(G), R = FR(G);
    for (const u of [6, 22, 36]) { win(pc, L, u, 26, 6, 9, { shut: '#8a3a2a' }); } for (const u of [8, 28]) win(pc, L, u, 8, 7, 9, { shut: '#8a3a2a' });
    door(pc, R, 12, 14, 20, '#5a2a1c'); win(pc, R, 32, 10, 6, 9, { shut: '#8a3a2a' }); win(pc, R, 10, 28, 7, 9, { shut: '#8a3a2a' }); win(pc, R, 30, 28, 7, 9, { shut: '#8a3a2a' });
    const rg = gable(pc, G, 46, 26, 'tile', { base: '#8a3a2a' }, 7);
    chimney(pc, rg.a[0] + 12, rg.a[1] + 10, 18, { col: '#7a5a48' });
    const sx = BAX + 44, sy = BAY - 22; pc.line(BAX + 30, sy - 4, sx + 10, sy - 4, '#2a2a2e'); pc.line(sx + 10, sy - 4, sx + 10, sy, '#2a2a2e'); pc.rect(sx - 2, sy, 24, 15, '#6a3a22'); pc.rect(sx - 2, sy, 24, 2, '#8a5a32'); pc.rect(sx + 6, sy + 4, 8, 7, '#f2c24a'); pc.rect(sx + 14, sy + 5, 3, 4, '#f2c24a'); pc.rect(sx + 5, sy + 3, 10, 2, '#fff7e0');
    barrel(pc, BAX - 14, BAY + 34); barrel(pc, BAX - 28, BAY + 26); pc.ellipse(BAX + 6, BAY + 30, 8, 3.5, '#6a4a2c'); lantern(pc, BAX + 3, BAY + 1); snowOn(pc, o, rg, 6);
  },
  smithy(pc, o) {
    groundShadow(pc, BAX, BAY, 46, 80);
    const G = box(pc, BAX, BAY - 4, 36, 34, 'stone', { base: '#8f887c' }), L = FL(G), R = FR(G);
    quad(pc, R, 6, 28, 0, 22, '#241812'); pc.poly([fp(R, 8, 0), fp(R, 26, 0), fp(R, 26, 6), fp(R, 8, 6)], (x, y) => mix('#ffb040', '#d94a1a', h2(x, y, 3))); quad(pc, R, 14, 22, 6, 12, '#ffd66e', 220);
    win(pc, L, 10, 14, 8, 9, { shutters: false });
    const rg = gable(pc, G, 34, 18, 'slate', { base: '#4a4852' }, 6);
    pc.poly([[rg.a[0] + 8, rg.a[1] + 14], [rg.a[0] + 24, rg.a[1] + 14], [rg.a[0] + 22, rg.a[1] - 14], [rg.a[0] + 10, rg.a[1] - 14]], (x, y) => sh('#7a6a5a', .85 + h2(x, y >> 1, 2) * .3)); pc.rect(rg.a[0] + 8, rg.a[1] - 18, 18, 4, '#4a4036');
    puff(pc, rg.a[0] + 17, rg.a[1] - 22, 1.1);
    pc.rect(BAX + 20, BAY + 20, 14, 5, '#2a2a30'); pc.rect(BAX + 22, BAY + 25, 10, 6, '#3a3a40'); pc.poly([[BAX + 14, BAY + 18], [BAX + 36, BAY + 18], [BAX + 40, BAY + 14]], '#9aa0a8');
    gear(pc, BAX - 26, BAY + 14, 7, 8, '#c9962c', 0.5); pipe(pc, [[BAX - 26, BAY + 8], [BAX - 26, BAY - 20], [BAX - 36, BAY - 24]], 3, '#c4743c'); barrel(pc, BAX - 14, BAY + 34, '#4a4a50'); pc.ellipse(BAX - 14, BAY + 24, 5, 2.4, '#3a8ad0'); lantern(pc, BAX + 4, BAY - 2); snowOn(pc, o, rg, 5);
  },
  stable(pc, o) {
    groundShadow(pc, BAX, BAY, 50, 80);
    const G = box(pc, BAX, BAY - 8, 40, 26, 'plank', { base: '#9a6a40' }), L = FL(G), R = FR(G);
    quad(pc, R, 8, 32, 0, 18, '#2a1a10'); pc.disc(fp(R, 20, 16)[0], fp(R, 20, 16)[1] - 3, 7, '#8a5a32'); { const [hx, hy] = fp(R, 20, 14); pc.poly([[hx - 4, hy + 6], [hx - 6, hy - 6], [hx - 1, hy - 12], [hx + 4, hy - 10], [hx + 6, hy + 2], [hx + 2, hy + 6]], '#8a5a32'); pc.poly([[hx - 2, hy - 9], [hx, hy - 15], [hx + 2, hy - 9]], '#6a4222'); pc.set(hx + 1, hy - 4, '#1a1010'); pc.rect(hx - 6, hy - 11, 2, 12, '#2a1a10'); }
    for (const u of [4, 33]) win(pc, L, u, 10, 6, 8, { shutters: false }); win(pc, L, 20, 10, 6, 8, { shutters: false });
    const rg = gable(pc, G, 26, 20, 'shingle', { base: '#6a5a48' }, 6);
    pc.line(rg.a[0] + 6, rg.a[1] - 2, rg.a[0] + 6, rg.a[1] - 22, '#3a3a40'); pc.poly([[rg.a[0] + 6, rg.a[1] - 18], [rg.a[0] + 16, rg.a[1] - 18], [rg.a[0] + 14, rg.a[1] - 12], [rg.a[0] + 8, rg.a[1] - 12]], '#c9962c');
    for (let i = 0; i < 3; i++) { const x = BAX - 30 + i * 9, y = BAY + 22 + i * 4; pc.rect(x, y - 8, 9, 9, '#d9b84a'); pc.rect(x, y - 8, 9, 2, '#ecd27a'); pc.line(x + 2, y - 7, x + 2, y, '#a07a2c'); pc.line(x + 6, y - 7, x + 6, y, '#a07a2c'); }
    for (let i = 0; i < 6; i++) { const x = BAX + 4 + i * 8, y = BAY + 30 + i * 4; pc.rect(x - 1, y - 10, 2, 11, '#6a4428'); if (i < 5) pc.line(x, y - 8, x + 8, y - 4, '#8a6038'); }
    pc.ellipse(BAX + 36, BAY + 44, 7, 3, '#4a8ad0'); lantern(pc, BAX + 6, BAY - 6); snowOn(pc, o, rg, 5);
  },
  wainwright(pc, o) {
    groundShadow(pc, BAX, BAY, 48, 80);
    const G = box(pc, BAX - 4, BAY - 10, 34, 30, 'plank', { base: '#7a5a38' }), L = FL(G), R = FR(G);
    door(pc, R, 8, 20, 20, '#4a3020', { bands: true }); win(pc, L, 10, 12, 8, 9, { shutters: false });
    const rg = gable(pc, G, 30, 20, 'shingle', { base: '#5a4a3a' }, 6);
    wheel(pc, rg.a[0] + 20, rg.a[1] + 10, 9, 0); chimney(pc, rg.z[0] - 18, rg.z[1] + 8, 12, { col: '#6a5a4a' });
    wheel(pc, BAX - 38, BAY + 14, 13, .3); wheel(pc, BAX - 33, BAY + 18, 11, .9);
    const cx = BAX + 22, cy = BAY + 30; pc.poly([[cx - 18, cy - 10], [cx + 12, cy + 5], [cx + 12, cy - 5], [cx - 18, cy - 20]], '#8a6038'); pc.poly([[cx - 18, cy - 20], [cx - 18, cy - 10], [cx - 26, cy - 12], [cx - 26, cy - 22]], '#6a4428'); wheel(pc, cx - 6, cy + 4, 9, .5); pc.line(cx + 12, cy - 2, cx + 34, cy - 12, '#5a3a22'); pc.rect(cx - 16, cy - 22, 12, 4, '#d9b84a');
    gear(pc, BAX - 6, BAY - 2, 5, 8, '#c9962c', 0); pc.rect(BAX + 10, BAY + 46, 14, 3, '#9a7a4a'); lantern(pc, BAX + 16, BAY - 6); snowOn(pc, o, rg, 5);
  },
  barracks(pc, o) {
    groundShadow(pc, BAX, BAY, 52, 85);
    const G = box(pc, BAX, BAY - 2, 46, 38, 'stone', { base: o.si === 3 ? '#c8d0d2' : '#a39a8c' }), L = FL(G), R = FR(G);
    for (const u of [8, 22, 36]) { const [sx, sy] = fp(L, u + 3, 24); shield(pc, sx, sy, ['#b8402e', '#2e5a9a', '#b8402e'][u / 14 | 0]); }
    for (const u of [8, 24]) win(pc, L, u, 7, 6, 8, { shutters: false });
    door(pc, R, 14, 16, 24, '#3a2a1c', { bands: true }); for (const u of [4, 38]) win(pc, R, u, 14, 5, 12, { shutters: false });
    const rg = gable(pc, G, 38, 24, 'slate', { base: '#6a3a3a' }, 7);
    banner(pc, BAX + 28, BAY + 2, '#b8402e', 30); chimney(pc, rg.a[0] + 12, rg.a[1] + 12, 14, { col: '#8d7e6a' });
    for (let i = 0; i < 3; i++) { const x = BAX - 38 + i * 6, y = BAY + 20 + i * 3; pc.line(x, y, x - 2, y - 24, '#5a3a22'); pc.poly([[x - 4, y - 24], [x - 2, y - 32], [x, y - 24]], '#cfd6dc'); }
    pc.line(BAX - 44, BAY + 20, BAX - 26, BAY + 29, '#5a3a22'); gear(pc, BAX - 4, BAY + 6, 4, 8, '#c9962c', 0); snowOn(pc, o, rg, 6);
  },
  armory(pc, o) {
    groundShadow(pc, BAX, BAY, 48, 85);
    const G = box(pc, BAX, BAY - 4, 40, 44, 'stone', { base: o.si === 3 ? '#c4ccce' : '#8f8a84' }), L = FL(G), R = FR(G);
    flatTop(pc, G, 44, 'slate', { base: '#4a4852' }); merlons(pc, G, 44, o.si === 3 ? '#d4dcde' : '#9a948c');
    for (const u of [8, 24]) win(pc, L, u, 18, 6, 10, { arch: true, shutters: false, glow: false });
    door(pc, R, 12, 14, 22, '#3a2a1c', { bands: true }); { const [sx, sy] = fp(R, 27, 30); pc.line(sx - 8, sy - 8, sx + 8, sy + 8, '#cfd6dc'); pc.line(sx - 8, sy + 8, sx + 8, sy - 8, '#cfd6dc'); pc.rect(sx - 1, sy - 1, 3, 3, '#c9962c'); shield(pc, sx + 20, sy + 2, '#2e5a9a'); }
    pc.rect(BAX + 30, BAY - 56, 9, 30, '#6a6a72'); pc.rect(BAX + 30, BAY - 56, 2, 30, '#8a8a92'); puff(pc, BAX + 34, BAY - 60, .9); pipe(pc, [[BAX + 34, BAY - 28], [BAX + 44, BAY - 20], [BAX + 44, BAY + 6]], 3, '#c4743c'); gear(pc, BAX - 4, BAY - 56, 6, 8, '#c9962c', o.v * 3);
    for (let i = 0; i < 4; i++) { const x = BAX - 34 + i * 5, y = BAY + 26 + i * 2.5; pc.line(x, y, x - 1, y - 18, '#5a3a22'); pc.disc(x - 1, y - 20, 2, '#b8b8c0'); } pc.rect(BAX - 40, BAY + 26, 22, 2, '#5a3a22'); lantern(pc, BAX + 4, BAY - 2); if (o.si === 3) snowDots(pc, [[BAX, BAY - 48, 10]]);
  },
  keep(pc, o) {
    groundShadow(pc, BAX, BAY, 62, 95);
    const SC = stoneCol(o.si), sc2 = o.si === 3 ? '#d4dcde' : '#aaa090';
    const T = box(pc, BAX, BAY - 30, 26, 104, 'stone', { base: SC }); { const ap = pyramid(pc, BAX, BAY - 30, 26, 104, 36, 'slate', { base: '#35567f' }); pc.line(ap[0], ap[1], ap[0], ap[1] - 14, '#3a2a1c'); flag(pc, ap[0], ap[1] - 12, '#e8b844'); const cf = fp(FR(T), 13, 78); pc.disc(cf[0], cf[1], 8, '#f4ead0'); pc.ring(cf[0], cf[1], 8.4, 1.6, '#c9962c'); pc.line(cf[0], cf[1], cf[0] + 3, cf[1] - 4, '#2a1c12'); pc.line(cf[0], cf[1], cf[0] - 3, cf[1], '#2a1c12'); win(pc, FL(T), 9, 50, 8, 16, { arch: true, shutters: false, frame: '#8d7e6a' }); win(pc, FL(T), 9, 28, 7, 10, { shutters: false }); gear(pc, ap[0] + 14, ap[1] + 30, 6, 8, '#c9962c', o.v * 3); }
    const G = box(pc, BAX, BAY + 6, 56, 52, 'stone', { base: SC }), L = FL(G), R = FR(G);
    flatTop(pc, G, 52, 'slate', { base: '#4a4852' }); merlons(pc, G, 52, sc2);
    for (const u of [8, 26, 44]) { win(pc, L, u, 30, 7, 14, { arch: true, shutters: false, frame: '#8d7e6a' }); win(pc, L, u, 10, 6, 10, { shutters: false }); }
    pc.poly([fp(R, 12, 0), fp(R, 44, 0), fp(R, 44, 30), fp(R, 28, 44), fp(R, 12, 30)], '#6a6a72');
    pc.poly([fp(R, 15, 0), fp(R, 41, 0), fp(R, 41, 28), fp(R, 28, 40), fp(R, 15, 28)], (x, y) => { const u = x - R.P[0]; return (u % 5 < 1) ? '#2a1c12' : sh('#4a3020', .9 + h2(u | 0, y, 4) * .2); });
    for (let k = 0; k < 5; k++) { const a = fp(R, 15, 3 + k * 6), c = fp(R, 41, 3 + k * 6); if (k % 2 === 0) pc.line(a[0], a[1], c[0], c[1], '#2a2a2e'); }
    pc.poly([fp(R, 20, 44), fp(R, 36, 44), fp(R, 28, 50)], '#c9962c'); gear(pc, fp(R, 28, 38)[0], fp(R, 28, 38)[1], 5, 8, '#f2c24a', 0);
    for (const u of [5, 47]) win(pc, R, u, 34, 6, 12, { arch: true, shutters: false, frame: '#8d7e6a' });
    for (const sgn of [-1, 1]) { const tx = BAX + sgn * 52, S2 = box(pc, tx, BAY + 4, 12, 78, 'stone', { base: SC }); pyramid(pc, tx, BAY + 4, 12, 78, 26, 'slate', { base: '#35567f' }); win(pc, sgn < 0 ? FL(S2) : FR(S2), 4, 54, 5, 10, { shutters: false }); merlons(pc, S2, 78, sc2); }
    banner(pc, BAX - 38, BAY - 4, '#b8402e', 20); banner(pc, BAX + 40, BAY - 4, '#2e5a9a', 20);
    pipe(pc, [[BAX - 22, BAY - 56], [BAX - 30, BAY - 30], [BAX - 46, BAY - 10]], 3, '#c4743c'); lantern(pc, BAX - 14, BAY + 26); lantern(pc, BAX + 42, BAY + 16); if (o.si === 3) snowDots(pc, [[BAX, BAY - 108, 8]]);
  }
});

/* ===== art_people.js: 32 x 48 villagers with brass-and-goggles flair ===== */
const SHIRTS = ['#3f6ea8', '#a8453f', '#4f8a4a', '#c29a3a', '#7a5aa0', '#3a8a8a'], HAIRS = ['#3a2a1c', '#6a4a2c', '#c9a24a', '#2a2a2e', '#8a3a22'], SKINS = ['#f0c9a0', '#d9a878', '#b07a52', '#f4d6b6'];
const ROLE_COL = { knight: '#aab4be', farmer: '#8fa24a', lumber: '#8a3a2c', quarry: '#7a6a58', scribe: '#3d3a8c', merchant: '#b5302a', smith: '#6a5a4c', stable: '#9a6a3c', works: '#d98a2c', idle: '#76624a', old: '#cfc9bd', arms: '#59534f' };
function goggles(pc, x, y, lens) { pc.rect(x - 8, y, 16, 3, '#5a3a22'); for (const dx of [-4, 4]) { pc.disc(x + dx, y + 1, 3.4, '#c9962c'); pc.disc(x + dx, y + 1, 2.3, lens || '#9ad0e8'); pc.set(x + dx - 1, y, '#ffffff'); } pc.rect(x - 1, y, 2, 2, '#c9962c'); }
function personSprite(role, style, frame) {
  return spr(`p_${role}_${style}_${frame}`, 32, 48, pc => {
    const shirt = ROLE_COL[role] || SHIRTS[style % 6], skin = SKINS[(style >> 1) % 4], hair = role === 'old' ? '#e4e4e8' : HAIRS[style % 5];
    const pants = role === 'knight' ? '#6c7681' : role === 'idle' ? '#5a4a38' : role === 'scribe' ? shirt : '#4a3a2c';
    const step = [0, 1, -1][frame], lL = step > 0 ? 2 : 0, lR = step < 0 ? 2 : 0, hunch = role === 'old' ? 2 : 0;
    // legs and boots
    for (const [x, lift] of [[10, lL], [17, lR]]) { pc.rect(x, 32, 5, 11 - lift, pants); pc.rect(x, 32, 1, 11 - lift, sh(pants, 1.25)); pc.rect(x + 4, 32, 1, 11 - lift, sh(pants, .72)); pc.rect(x - 1, 42 - lift, 7, 4, '#3a2618'); pc.rect(x - 1, 42 - lift, 7, 1, '#6a4a30'); pc.rect(x - 1, 45 - lift, 7, 1, '#1a1008'); }
    // arms (behind torso edge)
    for (const [x, sw, side] of [[5, -step, 0], [24, step, 1]]) { pc.rect(x, 19 + hunch, 4, 10 + sw, side ? sh(shirt, .75) : sh(shirt, 1.05)); pc.rect(x, 19 + hunch, 4, 2, sh(shirt, 1.3)); pc.disc(x + 2, 30 + hunch + sw, 2.4, skin); }
    // torso with tunic flare
    pc.poly([[8, 18 + hunch], [24, 18 + hunch], [25, 36], [7, 36]], (x, y) => { let c = sh(shirt, x < 13 ? 1.12 : x > 19 ? .78 : 1); if (y < 20 + hunch) c = sh(c, 1.2); if (y > 33) c = sh(c, .82); if (h2(x, y, 2) > .93) c = sh(c, .9); return c; });
    pc.rect(8, 29, 17, 3, '#3a2616'); pc.rect(8, 29, 17, 1, '#5a3a22'); pc.rect(14, 29, 4, 3, '#d9a63c'); pc.rect(15, 30, 2, 1, '#6a4a14');
    pc.rect(13, 17 + hunch, 6, 3, sh(skin, .85));
    if (role === 'worker' || role === 'farmer' || role === 'lumber' || role === 'quarry' || role === 'stable' || role === 'works') { pc.disc(9, 21 + hunch, 2.2, '#c9962c'); pc.disc(9, 21 + hunch, 1, '#2a1c12'); }
    // head
    const hy = 11 + hunch; pc.ellipse(16, hy, 7, 7.5, (x, y) => sh(skin, x > 19 ? .88 : x < 12 ? 1.06 : 1)); pc.rect(9, hy + 1, 1, 3, sh(skin, .9)); pc.rect(22, hy + 1, 1, 3, sh(skin, .8));
    pc.rect(12, hy + 1, 2, 3, '#ffffff'); pc.rect(18, hy + 1, 2, 3, '#ffffff'); pc.rect(13, hy + 1, 1, 3, '#2a1f18'); pc.rect(19, hy + 1, 1, 3, '#2a1f18'); pc.rect(15, hy + 4, 2, 1, sh(skin, .8)); pc.rect(14, hy + 6, 4, 1, sh(skin, .7));
    pc.poly([[9, hy - 2], [11, hy - 7], [16, hy - 9], [21, hy - 7], [23, hy - 2], [21, hy - 3], [16, hy - 5], [11, hy - 3]], (x, y) => sh(hair, h2(x, y, 3) > .8 ? 1.3 : 1)); pc.rect(9, hy - 2, 2, 4, hair); pc.rect(21, hy - 2, 2, 4, sh(hair, .8));
    if (style % 4 === 0 && role === 'worker') goggles(pc, 16, hy - 6, '#9ad0e8');
    const hat = (c, brim) => { pc.ellipse(16, hy - 6, brim || 8, 3, sh(c, .85)); pc.poly([[9, hy - 6], [11, hy - 13], [21, hy - 13], [23, hy - 6]], (x, y) => sh(c, x < 14 ? 1.15 : x > 19 ? .8 : 1)); };
    const pole = (x, y0, y1, c) => { pc.rect(x, y0, 2, y1 - y0, c || '#7a5a3a'); pc.rect(x, y0, 1, y1 - y0, '#a07a4a'); };
    const hx = 27 + (step > 0 ? 0 : 0), hh = 30 - step;
    if (role === 'farmer') { pc.ellipse(16, hy - 7, 12, 3.4, '#d9b53c'); pc.ellipse(16, hy - 9, 7, 4, '#e6c64e'); pc.rect(9, hy - 8, 14, 1, '#a8862a'); pole(28, 10, 44); pc.poly([[25, 10], [31, 10], [31, 17], [29, 14], [27, 17], [25, 14]], '#aab0b4'); pc.rect(25, 10, 7, 1, '#d4d8dc'); }
    if (role === 'lumber') { hat('#3f6a3a', 8); pole(28, 14, 44); pc.poly([[24, 14], [31, 11], [32, 20], [26, 20]], '#aab0b4'); pc.line(25, 14, 30, 12, '#e4e8ec'); pc.rect(8, 22, 16, 2, '#5a2a22'); }
    if (role === 'quarry') { hat('#e0b83a', 8); pc.disc(16, hy - 13, 2.4, '#ffd66e'); pole(28, 16, 44); pc.rect(23, 14, 9, 3, '#8a8a8e'); pc.rect(23, 14, 9, 1, '#c4c8cc'); }
    if (role === 'smith') { pc.poly([[10, 21], [22, 21], [23, 38], [9, 38]], '#4a382c'); pc.rect(10, 21, 12, 1, '#6a5240'); goggles(pc, 16, hy - 5, '#ffb070'); pc.rect(1, 28, 5, 3, '#6a6a72'); pc.rect(0, 25, 7, 4, '#9aa0a8'); pole(3, 29, 38, '#6a4428'); }
    if (role === 'merchant') { pc.ellipse(16, hy - 6, 9, 3, '#8a2a22'); pc.poly([[10, hy - 6], [12, hy - 13], [20, hy - 13], [22, hy - 6]], '#b5302a'); pc.line(18, hy - 13, 23, hy - 16, '#f0e2a0'); pc.rect(23, 31, 7, 7, '#c9962c'); pc.rect(23, 31, 7, 2, '#f2c24a'); pc.disc(26, 36, 1.2, '#6a4a14'); }
    if (role === 'stable') { hat('#8a5a32', 9); pc.rect(23, 20, 4, 14, '#6a4428'); pc.rect(26, 33, 3, 4, '#c9962c'); }
    if (role === 'works') { hat('#e8903a', 8); pc.rect(10, hy - 13, 12, 1, '#f4b868'); pole(28, 16, 44); pc.poly([[25, 38], [31, 38], [30, 44], [26, 44]], '#8a8a8e'); pc.rect(23, 24, 9, 12, '#6a4a2c'); pc.rect(23, 24, 9, 1, '#8a6a3c'); }
    if (role === 'arms') { pc.ellipse(16, hy - 3, 8, 6, '#8a8a8e'); pc.rect(9, hy - 3, 14, 4, '#6a6a6e'); pc.rect(14, hy - 3, 4, 8, '#6a6a6e'); pc.rect(26, 22, 3, 14, '#cfd6dc'); pc.rect(24, 32, 7, 2, '#c9962c'); }
    if (role === 'old') { pc.poly([[9, hy - 2], [11, hy - 7], [16, hy - 9], [21, hy - 7], [23, hy - 2], [16, hy - 3]], '#e4e4e8'); pc.rect(12, hy + 5, 8, 4, '#e4e4e8'); pole(28, 24, 45, '#7a5a3a'); pc.rect(26, 23, 5, 2, '#7a5a3a'); pc.rect(9, 20, 14, 3, sh(shirt, .85)); }
    if (role === 'scribe') { pc.poly([[8, 33], [24, 33], [26, 44], [6, 44]], (x, y) => sh(shirt, x < 14 ? 1.1 : x > 20 ? .75 : .95)); pc.ellipse(16, hy - 7, 9, 3, '#2a2a6a'); pc.poly([[10, hy - 7], [12, hy - 12], [20, hy - 12], [22, hy - 7]], '#3d3a8c'); pc.rect(22, 25, 8, 10, '#efe6d6'); pc.rect(22, 25, 8, 1, '#c9a878'); pc.rect(22, 25, 1, 10, '#8a6a3a'); pc.line(24, 28, 28, 28, '#4a3020'); pc.line(24, 31, 28, 31, '#4a3020'); pc.line(29, 22, 31, 26, '#e8e4dc'); }
    if (role === 'idle') { pc.rect(10, 22, 3, 3, '#8a7458'); pc.rect(20, 33, 3, 2, '#5a4a38'); }
    if (role === 'knight') { pc.poly([[9, hy - 2], [9, hy - 9], [16, hy - 13], [23, hy - 9], [23, hy - 2], [20, hy + 1], [16, hy + 1], [12, hy + 1]], (x, y) => sh('#b9c3cc', x < 14 ? 1.2 : x > 19 ? .75 : 1)); pc.rect(11, hy - 2, 10, 2, '#2a2e34'); pc.rect(15, hy - 2, 2, 9, '#8a96a0'); pc.rect(14, hy - 15, 4, 4, '#c43a32'); pc.rect(15, hy - 18, 2, 3, '#e04a42'); pc.poly([[8, 19 + hunch], [24, 19 + hunch], [25, 32], [7, 32]], (x, y) => sh('#aab4be', x < 13 ? 1.15 : x > 19 ? .72 : 1)); pc.rect(8, 19, 16, 2, '#d4dce2'); pc.rect(14, 22, 4, 7, '#b5302a'); pc.disc(16, 25, 1.6, '#f2c24a'); pc.poly([[0, 22], [8, 22], [8, 33], [4, 38], [0, 33]], '#b5302a'); pc.rect(0, 22, 8, 2, '#e8b844'); pc.line(4, 24, 4, 36, '#efe6d6'); pc.rect(1, 28, 6, 1, '#efe6d6'); pole(28, 5, 45, '#7a5a3a'); pc.poly([[26, 0], [31, 0], [32, 7], [25, 7]], '#cfd4d8'); pc.rect(28, 0, 1, 6, '#f4f8fa'); }
    if (role === 'worker' && style % 4 !== 0) { pc.rect(8, 20, 3, 8, sh(shirt, 1.25)); }
  }, true);
}
function roleOf(p, tiles) {
  if (p.age >= CONFIG.retireAge) return 'old'; if (p.job === -2) return 'works'; if (p.job < 0) return 'idle';
  const b = tiles[p.job].b; return { barracks: 'knight', farm: 'farmer', lumber: 'lumber', quarry: 'quarry', scribe: 'scribe', market: 'merchant', tavern: 'merchant', smithy: 'smith', stable: 'stable', armory: 'arms', mill: 'farmer' }[b] || 'worker';
}






