/* ============ Night windows ============
   The art draws windows and lanterns with win() and lantern(). Here we wrap those two so each building
   remembers where its lights are. At night a second, see-through layer is painted back-to-front: every
   building or tree first rubs out the lights behind it, then adds its own. That layer goes on top of the
   night tint, so windows glow and nothing shines through a wall. */
const LIT = new Map();   // building sprite -> its glow picture
let lightSpots = null, lightAmt = 0, lc = null;
const artWin = win, artLantern = lantern, artSpr = spr;
win = function (pc, F, u, v, w, h, o) {
  artWin(pc, F, u, v, w, h, o);
  if (pc.lights && !(o && o.glow === false)) pc.lights.push({ pts: [fp(F, u, v), fp(F, u + w, v), fp(F, u + w, v + h), fp(F, u, v + h)] });
};
lantern = function (pc, x, y) { artLantern(pc, x, y); if (pc.lights) pc.lights.push({ pts: [[x - 1, y - 1], [x + 2, y - 1], [x + 2, y + 3], [x - 1, y + 3]] }); };
function glowPicture(w, h, spots) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  for (const { pts } of spots) {
    const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4;
    const halo = x.createRadialGradient(cx, cy, 1, cx, cy, 17); halo.addColorStop(0, 'rgba(255,190,80,.55)'); halo.addColorStop(1, 'rgba(255,170,60,0)');
    x.fillStyle = halo; x.fillRect(cx - 17, cy - 17, 34, 34);
    x.fillStyle = '#ffdf8a'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill();
  }
  return c;
}
spr = function (key, w, h, fn, outline) {
  let spots = null;
  const s = artSpr(key, w, h, pc => { spots = pc.lights = []; fn(pc); }, outline);
  if (spots && spots.length) LIT.set(s, glowPicture(s.width, s.height, spots));
  return s;
};
// how strongly windows show: 0 in daylight, 1 at night, faint if there is no lamp oil
function lightLevel() {
  if (!dnOn()) return 0; const t = daylight(); const a = Math.max(0, Math.min(1, (.75 - t) * 1.6));
  return S.res.oil <= 0 && S.people.length > CONFIG.lampFreeFolk ? a * .2 : a;
}
function lightsBegin(w, h, matrix) {
  lightAmt = lightLevel(); if (!lightAmt) return;
  if (!lc) lc = document.createElement('canvas').getContext('2d');
  if (lc.canvas.width !== w || lc.canvas.height !== h) { lc.canvas.width = w; lc.canvas.height = h; }
  lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, w, h); lc.setTransform(matrix);
}
// call for everything tall, in drawing order: it hides lights behind it and shows its own
function lightsPass(sprite, x, y, ax, ay, flip, k = 1) {
  if (!lightAmt) return;
  lc.globalCompositeOperation = 'destination-out'; blit(lc, sprite, x, y, ax, ay, flip, k);
  lc.globalCompositeOperation = 'source-over'; const glow = LIT.get(sprite); if (glow) blit(lc, glow, x, y, ax, ay, false, k);
}
function lightsEnd() {
  if (!lightAmt) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = lightAmt; g.drawImage(lc.canvas, 0, 0); g.restore();
}
