/* ============ Apothecary picture ============
   A cottage with a herb banner, drying bundles and pots. Kept apart from the art files. */
BUILD_ART.apothecary = (pc, o) => {
  BUILD_ART.cottage(pc, { ...o, v: .7 });
  banner(pc, BAX - 44, BAY - 4, '#3f7a3a', 34);
  pc.rect(BAX - 40, BAY - 34, 3, 11, '#e8f2d8'); pc.rect(BAX - 44, BAY - 30, 11, 3, '#e8f2d8');
  for (const [x, y] of [[24, 0], [36, -6], [14, 6]]) { pc.rect(BAX + x, BAY + y - 6, 8, 7, '#9a5a3a'); pc.ellipse(BAX + x + 4, BAY + y - 8, 6, 4, '#5f8f3f'); pc.rect(BAX + x + 2, BAY + y - 10, 2, 2, '#e8b8d0'); }
};
/* ============ Big buildings: footprint drawing and the five barracks ============
   Each barracks level is its own, larger picture on a 2x2 site: camp, longhouse, stone barracks, fort, citadel. */
const BXW = 320, BXH = 400, BXA = 160, BYA = 300;   // canvas and site-centre anchor
function barracksArt(pc, lvl, winter) {
  const X = BXA, Y = BYA, snow = winter ? '#e8eef0' : null;
  const stone = winter ? '#c8d0d2' : lvl >= 5 ? '#c9bfa8' : '#a39a8c', timber = '#8a6038';
  // the yard: a diamond filling the whole site
  const yard = winter ? '#d5dde0' : lvl <= 2 ? '#a8906a' : lvl <= 4 ? '#9a9184' : '#b8ad98';
  pc.poly([[X, Y - 62], [X + 124, Y], [X, Y + 62], [X - 124, Y]], (x, y) => sh(yard, .92 + h2(x >> 2, y >> 1, 4) * .14));
  const roofC = c => snow || c;
  const post = (x, y, h) => { pc.rect(x - 2, y - h, 5, h, '#6a4428'); pc.rect(x - 2, y - h, 2, h, '#8a6038'); pc.poly([[x - 2, y - h], [x + .5, y - h - 6], [x + 3, y - h]], '#8a6038'); };
  const palisade = (a, b, h) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7); for (let i = 0; i <= n; i++) { const p = lerp2(a, b, i / n); post(p[0], p[1], h); } };
  const wall = (a, b, h, f) => {
    pc.poly([a, b, up(b, h), up(a, h)], (x, y) => sh(stone, f * (((y + (x >> 4)) % 7 === 0 || (x + ((y / 7) | 0) * 8) % 16 === 0) ? .72 : 1)));
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 16)); for (let i = 0; i <= n; i++) { const p = lerp2(up(a, h), up(b, h), i / n); pc.rect(p[0] - 4, p[1] - 7, 8, 8, sh(stone, f * 1.12)); pc.rect(p[0] - 4, p[1] - 7, 8, 2, roofC(sh(stone, 1.3))); }
  };
  const tower = (cx, cy, h, H, RH, col) => {
    const G = box(pc, cx, cy, h, H, 'stone', { base: stone }); for (let v = 26; v < H - 14; v += 30) { win(pc, FL(G), h / 2 - 3, v, 5, 11, { arch: true, shutters: false }); }
    const ap = pyramid(pc, cx, cy, h + 4, H, RH, winter ? 'slate' : 'tile', { base: roofC(col) });
    if (lvl >= 4) flag(pc, ap[0], ap[1] + 2, lvl >= 5 ? '#e8b844' : '#b8402e');
  };
  const dummy = (x, y) => { pc.rect(x - 1, y - 20, 3, 20, '#5a3a22'); pc.rect(x - 9, y - 17, 19, 3, '#5a3a22'); pc.disc(x, y - 23, 5, '#d9b84a'); pc.rect(x - 4, y - 16, 9, 9, '#c8a24a'); };
  const rack = (x, y) => { pc.line(x - 2, y - 8, x + 20, y + 3, '#5a3a22'); for (let i = 0; i < 4; i++) { const px = x + i * 6, py = y + i * 3; pc.line(px, py, px - 2, py - 28, '#5a3a22'); pc.poly([[px - 5, py - 28], [px - 2, py - 37], [px + 1, py - 28]], '#cfd6dc'); } };
  const L = [X - 124, Y], T = [X, Y - 62], R = [X + 124, Y], B = [X, Y + 62];
  const inset = (p, k) => [X + (p[0] - X) * k, Y + (p[1] - Y) * k];
  const l = inset(L, .9), t = inset(T, .9), r = inset(R, .9), b = inset(B, .9);

  if (lvl === 1) {
    palisade(l, t, 18); palisade(t, r, 18);
    const G = box(pc, X - 12, Y - 8, 46, 34, 'plank', { base: timber }); door(pc, FR(G), 14, 16, 22, '#3a2a1c'); win(pc, FL(G), 16, 10, 8, 10, { shutters: false });
    gable(pc, G, 34, 26, 'thatch', { base: roofC('#b98f4a') }, 7);
    rack(X - 78, Y + 6); dummy(X + 58, Y + 14); crate(pc, X + 76, Y + 2); banner(pc, X + 40, Y - 14, '#b8402e', 30);
    palisade(l, inset(B, .9), 10);
  } else if (lvl === 2) {
    palisade(l, t, 24); palisade(t, r, 24);
    const G = box(pc, X - 6, Y - 10, 66, 46, 'plaster', { base: '#d8c49c' });
    for (const u of [10, 30, 46]) win(pc, FL(G), u, 16, 8, 11, { shutters: false }); door(pc, FR(G), 24, 20, 30, '#3a2a1c', { bands: true });
    gable(pc, G, 46, 34, 'shingle', { base: roofC('#7a3f34') }, 8);
    banner(pc, X - 72, Y + 4, '#b8402e', 46); banner(pc, X + 66, Y - 2, '#2e5a9a', 46);
    rack(X - 70, Y + 14); dummy(X + 46, Y + 28); dummy(X + 72, Y + 14); barrel(pc, X + 92, Y + 4);
    palisade(l, inset(B, .9), 14); palisade(r, inset(B, .9), 14);
  } else if (lvl === 3) {
    wall(l, t, 26, .9); wall(t, r, 26, .75);
    tower(X - 62, Y - 18, 24, 92, 34, '#35567f');
    const G = box(pc, X + 6, Y - 6, 64, 60, 'stone', { base: stone });
    for (const u of [8, 28, 46]) win(pc, FL(G), u, 26, 8, 14, { arch: true, shutters: false }); door(pc, FR(G), 22, 20, 30, '#3a2a1c', { bands: true });
    gable(pc, G, 60, 34, 'slate', { base: roofC('#6a3a3a') }, 6);
    for (const u of [10, 30, 50]) { const [sx, sy] = fp(FL(G), u + 2, 15); shield(pc, sx, sy, u === 30 ? '#2e5a9a' : '#b8402e'); }
    banner(pc, X + 80, Y, '#b8402e', 56); dummy(X - 50, Y + 30); rack(X - 92, Y + 6);
    wall(l, inset(B, .9), 12, .95); wall(inset(B, .9), r, 12, .8);
  } else if (lvl === 4) {
    wall(l, t, 40, .9); wall(t, r, 40, .75);
    tower(t[0], t[1] + 18, 22, 118, 40, '#35567f'); tower(l[0] + 26, l[1] - 2, 22, 92, 36, '#35567f'); tower(r[0] - 26, r[1] - 2, 22, 92, 36, '#35567f');
    const G = box(pc, X, Y - 4, 60, 92, 'stone', { base: stone });
    for (const u of [8, 27, 46]) { win(pc, FL(G), u, 28, 7, 13, { arch: true, shutters: false }); win(pc, FL(G), u, 58, 7, 13, { arch: true, shutters: false }); win(pc, FR(G), u, 58, 7, 13, { arch: true, shutters: false }); }
    door(pc, FR(G), 20, 22, 34, '#3a2a1c', { bands: true }); gable(pc, G, 92, 40, 'slate', { base: roofC('#8a3a34') }, 6);
    for (const u of [12, 34]) { const [sx, sy] = fp(FL(G), u + 6, 14); shield(pc, sx, sy, '#b8402e'); }
    wall(l, inset(B, .9), 22, .95); wall(inset(B, .9), r, 22, .8);
    tower(b[0], b[1] + 2, 16, 44, 24, '#35567f');
    banner(pc, X - 44, Y + 40, '#b8402e', 44); banner(pc, X + 44, Y + 40, '#b8402e', 44);
  } else {
    wall(l, t, 50, .92); wall(t, r, 50, .78);
    tower(t[0], t[1] + 18, 26, 170, 58, '#b8402e'); tower(l[0] + 26, l[1] - 2, 24, 128, 48, '#b8402e'); tower(r[0] - 26, r[1] - 2, 24, 128, 48, '#b8402e');
    const G = box(pc, X, Y - 6, 66, 122, 'stone', { base: stone });
    for (const u of [8, 29, 50]) for (const v of [30, 62, 94]) { win(pc, FL(G), u, v, 8, 15, { arch: true, shutters: false }); if (v > 30) win(pc, FR(G), u, v, 8, 15, { arch: true, shutters: false }); }
    door(pc, FR(G), 20, 28, 42, '#4a2a14', { bands: true });
    for (const v of [52, 84]) { quad(pc, FL(G), 0, 66, v, v + 3, '#e8b844'); quad(pc, FR(G), 0, 66, v, v + 3, '#c9962c'); }
    const rg = gable(pc, G, 122, 52, 'slate', { base: roofC('#8a2f2a') }, 6);
    pc.line(rg.a[0], rg.a[1], rg.z[0], rg.z[1], '#f2c24a'); flag(pc, rg.a[0], rg.a[1], '#e8b844'); flag(pc, rg.z[0], rg.z[1], '#e8b844');
    { const [sx, sy] = fp(FL(G), 34, 16); pc.disc(sx, sy, 11, '#e8b844'); shield(pc, sx, sy, '#b8402e'); }
    wall(l, inset(B, .9), 30, .97); wall(inset(B, .9), r, 30, .82);
    tower(b[0] - 30, b[1] - 12, 16, 62, 30, '#b8402e'); tower(b[0] + 30, b[1] - 12, 16, 62, 30, '#b8402e');
    for (const x of [X - 70, X + 70]) { pc.rect(x - 3, Y + 34, 7, 14, '#4a4a52'); pc.disc(x, Y + 30, 6, '#f08a2a'); pc.disc(x, Y + 27, 3, '#ffe38a'); lantern(pc, x, Y + 26); }
    banner(pc, X - 108, Y + 8, '#e8b844', 60); banner(pc, X + 98, Y + 8, '#e8b844', 60);
  }
}
// which picture, where it is anchored and how big it is drawn, for a building on its site
function siteArt(id, t, si, frame) {
  const n = (t && t.w || 1) * (t && t.h || 1);
  if (id === 'barracks') { const l = t && t.l || 1, win3 = si === 3; return { s: spr('bx_barracks_' + l + (win3 ? '_w' : ''), BXW, BXH, pc => barracksArt(pc, l, win3), true), ax: BXA, ay: BYA, k: n === 4 ? 1 : n === 2 ? .7 : .55 }; }
  return { s: buildingSprite(id, t, si, frame), ax: BAX, ay: BAY, k: n === 4 ? 1.5 : n === 2 ? 1.08 : 1 };
}
// a yard for the second square of a two-square building
function yardArt(pc, id, winter) {
  const X = BAX, Y = BAY;
  const fence = (a, b) => { for (let i = 0; i <= 5; i++) { const p = lerp2(a, b, i / 5); pc.rect(p[0] - 1, p[1] - 11, 3, 11, '#6a4428'); } pc.line(a[0], a[1] - 8, b[0], b[1] - 8, '#8a6038'); pc.line(a[0], a[1] - 4, b[0], b[1] - 4, '#8a6038'); };
  const L = [X - 52, Y], T = [X, Y - 26], R = [X + 52, Y], B = [X, Y + 26];
  const bush = (x, y) => { pc.ellipse(x, y - 5, 8, 6, winter ? '#dbe5e6' : '#4f8a33'); pc.ellipse(x - 2, y - 7, 4, 3, winter ? '#f1f7f9' : '#6aad46'); };
  fence(L, T); fence(T, R);
  if (id === 'stable') { fence(L, B); fence(B, R); pc.ellipse(X - 14, Y - 2, 14, 8, '#d9b84a'); pc.rect(X + 12, Y - 2, 20, 8, '#6a4428'); pc.rect(X + 14, Y - 2, 16, 3, '#4a8ad0'); }
  else if (id === 'manor') { for (const [x, y] of [[-26, 0], [0, -12], [26, 0], [0, 13]]) bush(X + x, Y + y); pc.ellipse(X, Y, 9, 5, '#8d877c'); pc.ellipse(X, Y - 2, 6, 3, '#4a8ad0'); }
  else if (id === 'chapel') { for (const [x, y] of [[-22, -2], [-6, -9], [8, 4], [-8, 8], [24, 0]]) { pc.rect(X + x, Y + y - 10, 7, 10, '#9a948c'); pc.disc(X + x + 3.5, Y + y - 10, 3.5, '#b9b0a0'); } bush(X + 34, Y + 4); }
  else if (id === 'tavern') { for (const x of [-22, 16]) { pc.ellipse(X + x, Y - 6, 13, 7, '#8a6038'); pc.rect(X + x - 1, Y - 6, 3, 10, '#5a3a22'); pc.rect(X + x - 3, Y - 12, 5, 5, '#d9a63c'); } barrel(pc, X - 2, Y + 14); lantern(pc, X + 36, Y - 4); }
  else if (id === 'smithy' || id === 'armory') { for (let i = 0; i < 4; i++) { const x = X - 30 + i * 7, y = Y + i * 3.5; pc.line(x, y, x, y - 22, '#5a3a22'); pc.poly([[x - 3, y - 22], [x, y - 30], [x + 3, y - 22]], '#cfd6dc'); } pc.ellipse(X + 18, Y + 2, 14, 7, '#2a2a2e'); barrel(pc, X + 30, Y - 4, '#6a6a72'); crate(pc, X - 2, Y + 16); }
  else if (id === 'mill') { for (const [x, y] of [[-24, 2], [-12, 8], [-18, -4], [10, -2]]) { pc.ellipse(X + x, Y + y - 6, 7, 8, '#d8c8a0'); pc.rect(X + x - 2, Y + y - 15, 4, 3, '#b09a70'); } crate(pc, X + 20, Y + 8); barrel(pc, X + 2, Y + 14); }
  else { for (const [x, y] of [[-24, 0], [22, -2]]) bush(X + x, Y + y); pc.rect(X - 10, Y - 4, 22, 4, '#8a6038'); pc.rect(X - 8, Y, 3, 7, '#5a3a22'); pc.rect(X + 7, Y, 3, 7, '#5a3a22'); crate(pc, X - 4, Y + 18); }
}
// the second square: farms get a second field, everything else its own yard
function farmYard(pc, si, v) {   // open field: no second barn, so it reads as one farm
  field(pc, BAX, BAY, 62, si, v);
  const x = BAX + 6, y = BAY + 2; pc.line(x, y, x, y - 22, '#4a301c'); pc.line(x - 9, y - 15, x + 9, y - 15, '#4a301c'); pc.disc(x, y - 24, 4, '#d8b478'); pc.rect(x - 4, y - 28, 9, 2, '#6a4428'); pc.rect(x - 4, y - 18, 9, 8, '#a8442e');
  for (const [hx, hy] of [[-28, 2], [26, 6]]) { pc.ellipse(BAX + hx, BAY + hy, 9, 5, si === 3 ? '#e8f0f2' : '#8c6a2a'); if (si !== 3) pc.ellipse(BAX + hx, BAY + hy - 3, 7, 5, '#d9b84a'); }
}
function yardSprite(id, t, si, frame) { return id === 'farm' ? spr('yd_farm' + si + '_' + (t.v > .5 ? 1 : 0), BW, BH, pc => farmYard(pc, si, t.v > .5 ? .8 : .3), true) : spr('yd_' + id + (si === 3 ? '_w' : ''), BW, BH, pc => yardArt(pc, id, si === 3), true); }
const artAt = (x, y, w, h) => (w || 1) * (h || 1) === 2 ? iso(x, y) : siteCentre(x, y, w, h);   // where the main picture stands
const siteCentre = (x, y, w, h) => iso(x + ((w || 1) - 1) / 2, y + ((h || 1) - 1) / 2);
const siteShape = (x, y, w, h) => [iso(x - .5, y - .5), iso(x + (w || 1) - .5, y - .5), iso(x + (w || 1) - .5, y + (h || 1) - .5), iso(x - .5, y + (h || 1) - .5)];
BUILD_ART.fishery = (pc, o) => {
  const X = BAX, Y = BAY, snow = o.si === 3;
  groundShadow(pc, X, Y, 40, 70);
  pc.poly([[X - 4, Y + 6], [X + 38, Y + 26], [X + 22, Y + 34], [X - 20, Y + 14]], (x, y) => sh('#9a7448', (x + y * 2) % 9 < 2 ? .7 : 1));
  for (const [x, y] of [[36, 27], [22, 34], [-18, 15]]) pc.rect(X + x - 2, Y + y - 2, 4, 9, '#4a3020');
  const G = box(pc, X - 14, Y - 8, 28, 28, 'plank', { base: '#7a6a50' }); door(pc, FR(G), 8, 11, 18, '#3a2a1c'); win(pc, FL(G), 9, 9, 7, 9, { shutters: false });
  gable(pc, G, 28, 20, 'shingle', { base: snow ? '#e8eef0' : '#3f6a70' }, 6);
  for (const x of [22, 50]) pc.rect(X + x, Y - 26, 3, 30, '#5a3a22'); pc.rect(X + 22, Y - 26, 31, 2, '#5a3a22');
  for (let i = 0; i < 4; i++) { pc.ellipse(X + 27 + i * 7, Y - 17, 2.5, 7, '#9fb8c4'); pc.poly([[X + 24 + i * 7, Y - 8], [X + 30 + i * 7, Y - 8], [X + 27 + i * 7, Y - 12]], '#7a98a8'); }
  pc.poly([[X - 52, Y + 12], [X - 24, Y + 26], [X - 30, Y + 32], [X - 50, Y + 24]], '#6a4428'); pc.line(X - 52, Y + 12, X - 24, Y + 26, '#b08a54');
  barrel(pc, X + 40, Y + 12); crate(pc, X - 2, Y + 30); lantern(pc, X + 8, Y - 12);
};
const artBuildingSprite = buildingSprite;
buildingSprite = function (id, t, si, frame) {   // the apothecary needs its own winter picture
  if (id === 'fishery') return spr('b_fishery_s' + (si === 3 ? 3 : 0), BW, BH, pc => BUILD_ART.fishery(pc, { v: .5, si, f: 0 }), true);
  if (id !== 'apothecary') return artBuildingSprite(id, t, si, frame);
  return spr('b_apothecary_s' + (si === 3 ? 3 : 0), BW, BH, pc => BUILD_ART.apothecary(pc, { v: .7, si, f: 0 }), true);
};
