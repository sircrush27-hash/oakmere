/* ============ Title painting ============
   One picture of the whole game, drawn as flat painted shapes (SVG): an old oak whose crown turns through the
   four seasons, a hamlet climbing to a castle, fields, a mere that reflects it all, and raiders' torches far off. */
function titleArt() {
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, J = (a, b) => a + R() * (b - a), f = n => n.toFixed(1);
  const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const circ = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
  const rect = (x, y, w, h, fill, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${extra}/>`;
  const glow = (x, y, r, o = 1) => circ(x, y, r, 'url(#tGlow)', `opacity="${o}"`);
  const pane = (x, y, w, h) => glow(x + w / 2, y + h / 2, w * 2.6, .7) + rect(x, y, w, h, '#ffd577');
  function house(x, y, w, h, roof, wall) {
    return path(`M${x} ${y}h${w}v${-h}h${-w}z`, wall) + path(`M${x + w * .62} ${y}h${w * .38}v${-h}h${-w * .38}z`, '#000', 'opacity=".22"')
      + path(`M${x - 3} ${y - h}L${x + w / 2} ${y - h - w * .62}L${x + w + 3} ${y - h}z`, roof) + rect(x + w * .7, y - h - w * .55, 3, w * .28, '#3b2a33')
      + pane(x + w * .2, y - h * .72, 3.4, 4.6) + (w > 20 ? pane(x + w * .62, y - h * .72, 3.4, 4.6) : '');
  }
  function tower(x, y, w, h, roof) {
    let s = rect(x, y - h, w, h, '#8d86a6') + rect(x + w * .6, y - h, w * .4, h, '#000', 'opacity=".24"');
    s += path(`M${x - 3} ${y - h}L${x + w / 2} ${y - h - w * 1.35}L${x + w + 3} ${y - h}z`, roof);
    s += `<path d="M${x + w / 2} ${y - h - w * 1.35}v-9" stroke="#2a1f30" stroke-width="1"/>` + path(`M${x + w / 2} ${y - h - w * 1.35 - 9}l10 3l-10 3z`, '#f2c24a');
    for (let k = 0; k < Math.floor(h / 22); k++) s += pane(x + w * .32, y - h + 9 + k * 20, 3, 6);
    return s;
  }
  let s = `<svg viewBox="0 0 385 490" preserveAspectRatio="xMidYMin meet" role="img" aria-label="An old oak over a mere, with a village climbing to a castle and raiders' torches in the far hills">
  <defs><linearGradient id="tSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171a3a"/><stop offset=".45" stop-color="#53376b"/><stop offset=".75" stop-color="#c45f64"/><stop offset="1" stop-color="#f6b56a"/></linearGradient>
  <linearGradient id="tMere" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9696c"/><stop offset=".22" stop-color="#4d4270"/><stop offset="1" stop-color="#12142a"/></linearGradient>
  <radialGradient id="tGlow"><stop offset="0" stop-color="#ffc25e" stop-opacity=".85"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
  <filter id="tGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .95  0 0 0 0 .85  0 0 0 .55 -.2"/></filter></defs>`;
  s += rect(0, 0, 385, 300, 'url(#tSky)');
  for (let i = 0; i < 70; i++) s += circ(J(0, 385), J(0, 120), J(.3, 1.1), '#fdf0d0', `opacity="${f(J(.25, .9))}"`);
  s += glow(346, 126, 38, .5) + circ(346, 126, 14, '#fbe7b4') + circ(341, 122, 12.5, '#76427a', 'opacity=".28"');
  for (const [x, y, w] of [[60, 138, 120], [230, 118, 95], [150, 168, 150]]) s += `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="5" fill="#f3a374" opacity=".35"/><ellipse cx="${x + 18}" cy="${y + 5}" rx="${w / 3}" ry="3" fill="#ffd0a0" opacity=".3"/>`;
  // far mountains and the raiders coming over the ridge
  s += path('M0 214L38 182L70 200L118 158L160 196L196 180L240 214L385 190V300H0z', '#6a4a78');
  s += path('M118 158l14 13-9-2-6 6-7-6-6 3z', '#e8d5e0', 'opacity=".8"');
  s += path('M0 226C34 204 70 208 104 220S170 236 214 232L385 214V320H0z', '#46345c');
  s += path('M128 244Q182 215 240 242Z', '#372750');
  for (let i = 0; i < 9; i++) { const x = 148 + i * 8.4 + J(-2, 2), y = 232 - Math.sin(i * .4) * 5;
    s += `<path d="M${f(x)} ${f(y)}l-2.4 -7h4.8zM${f(x)} ${f(y - 7)}m-1.6 -1.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M${f(x + 3)} ${f(y)}v-13" stroke="#1d1226" stroke-width="1" fill="#1d1226"/>`;
    if (i % 2 === 0) s += glow(x + 3, y - 15, 12) + path(`M${f(x + 3)} ${f(y - 21)}q4 4.5 0 8q-4 -3 0 -8`, '#ffb13b'); }
  // castle hill
  s += path('M150 300C196 252 222 214 270 206C320 198 352 222 385 232V330H150z', '#3d4a52');
  s += tower(252, 224, 16, 48, '#7b3550') + rect(266, 186, 46, 36, '#9a93b2') + rect(292, 186, 20, 36, '#000', 'opacity=".2"');
  for (let x = 266; x < 312; x += 8) s += rect(x, 181, 5, 6, '#9a93b2');
  s += tower(279, 196, 20, 42, '#8a3d55') + tower(310, 224, 15, 40, '#7b3550') + path('M283 222v-13q6-8 12 0v13z', '#2a1f30') + pane(272, 196, 3, 6) + pane(303, 196, 3, 6);
  s += `<path d="M289 222C286 238 254 240 250 256S226 272 204 286" stroke="#c9a06c" stroke-width="4" fill="none" opacity=".75" stroke-linecap="round"/>`;
  // lower land, woods and village
  s += path('M0 262C60 240 120 266 180 262S300 236 385 258V345H0z', '#4d6a48');
  for (let i = 0; i < 34; i++) { const x = i < 20 ? J(320, 385) : J(96, 150), y = J(244, 272), h = J(12, 22);
    s += path(`M${f(x)} ${f(y - h)}L${f(x + h * .32)} ${f(y)}L${f(x - h * .32)} ${f(y)}z`, ['#27443a', '#2f5242', '#233a36'][i % 3]); }
  s += house(236, 268, 24, 15, '#a5493f', '#d9c29a') + house(266, 262, 18, 12, '#6d4a36', '#cbb088') + house(200, 280, 20, 13, '#b4813f', '#e0cba2') + house(296, 278, 28, 18, '#56638c', '#bfae9a') + house(166, 290, 16, 10, '#7a5a3c', '#c9ae84') + house(262, 290, 21, 14, '#8a3d44', '#dcc69c');
  for (const [x, y] of [[247, 240], [310, 248], [208, 258]]) s += `<path d="M${x} ${y}q-7 -8 0 -15t-1 -16" stroke="#e8dce8" stroke-width="3" fill="none" opacity=".28" stroke-linecap="round"/>`;
  // fields: furrows fanning down to the water
  s += path('M0 284C52 270 112 286 156 300L170 338H0z', '#b8903f');
  for (let i = 0; i < 13; i++) s += `<path d="M${96 + i * 4} ${288 + i * .6}L${-40 + i * 17} 340" stroke="#7d5a2c" stroke-width="2" fill="none" opacity=".75"/>`;
  s += path('M322 300C344 290 368 288 385 290V340H306z', '#6f8a45');
  for (let i = 0; i < 6; i++) s += `<path d="M${324 + i * 12} 300L${306 + i * 17} 340" stroke="#4d6a38" stroke-width="2" fill="none"/>`;
  s += path('M0 330C70 316 130 338 196 328S320 312 385 326V346H0z', '#2f4636');
  // the mere, with what stands above it reflected
  s += rect(0, 338, 385, 462, 'url(#tMere)');
  for (let i = 0; i < 26; i++) s += rect(J(20, 350), J(492, 640), J(8, 30), 1, '#8d7fb8', `opacity="${f(J(.1, .3))}"`);
  for (const [x, w, c] of [[289, 44, '#a79ac0'], [259, 12, '#8d86a6'], [317, 11, '#8d86a6'], [240, 16, '#ffd577'], [305, 20, '#ffd577'], [208, 12, '#ffd577'], [346, 18, '#fbe7b4'], [180, 26, '#ff9a3c']])
    for (let k = 0; k < 10; k++) s += rect(x - w / 2 * J(.4, 1) + J(-3, 3), 342 + k * 8 + J(-2, 2), w * J(.4, 1), 1.6, c, `opacity="${f(.5 - k * .045)}"`);
  for (let i = 0; i < 46; i++) s += rect(J(0, 370), J(342, 488), J(6, 24), .8, '#e8c8d8', `opacity="${f(J(.08, .25))}"`);
  s += path('M150 358q10 7 24 0l-3 5q-9 4 -18 0z', '#1a1420') + `<path d="M162 358v-17" stroke="#1a1420" stroke-width="1.2"/>` + path('M163 342l11 12h-11z', '#e8dcc4');
  // the old oak: one tree, four seasons
  s += path('M14 378C30 350 40 318 38 286C36 258 22 240 4 224L14 218C30 232 40 240 44 252C46 232 44 208 34 186L46 184C58 204 60 224 58 244C68 226 84 214 108 208L112 218C88 228 72 246 66 268C62 298 66 336 90 366L112 378C88 374 70 378 60 384C46 374 30 376 14 378z', '#221724');
  s += `<path d="M46 300C44 330 40 350 30 368M55 260C58 300 56 340 70 368" stroke="#4a3340" stroke-width="2" fill="none"/>`;
  const crown = (cx, cy, rx, ry, cols, n, r0, r1) => { let o = ''; for (let i = 0; i < n; i++) { const a = J(0, 6.283), d = Math.sqrt(R()); o += circ(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, J(r0, r1), cols[i % cols.length]); } return o; };
  s += crown(10, 204, 28, 26, ['#5f9a58', '#7cb566', '#4c8450'], 60, 5, 10) + crown(10, 204, 27, 24, ['#ffd1dc', '#fff0f2'], 26, 1.2, 2.4);   // spring
  s += crown(40, 166, 34, 28, ['#3f7a3e', '#539a48', '#2f6236'], 80, 6, 11);                                                                       // summer
  s += crown(84, 188, 30, 25, ['#d9772f', '#eda43c', '#b5522c'], 70, 5, 10);                                                                       // autumn
  s += `<path d="M104 214C116 208 124 196 128 184M112 209l18 1M118 201l-3 -16M124 192l13 -6M108 213c8 6 16 6 24 12M122 219l4 10" stroke="#221724" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;   // winter
  for (const [x, y, w] of [[128, 184, 7], [130, 210, 8], [115, 185, 6], [137, 186, 6], [132, 225, 8], [120, 200, 9], [126, 229, 6]]) s += `<ellipse cx="${x}" cy="${y - 2}" rx="${w / 2 + 1}" ry="2.4" fill="#f4f8fa"/>`;
  for (let i = 0; i < 26; i++) s += i % 2 ? `<ellipse cx="${f(J(70, 150))}" cy="${f(J(220, 330))}" rx="2.6" ry="1.5" fill="${['#eda43c', '#d9772f'][i % 4 >> 1]}" transform="rotate(${f(J(-40, 40))} 100 270)" opacity=".9"/>` : circ(J(118, 180), J(160, 260), J(.8, 1.7), '#fff', 'opacity=".8"');
  s += path('M0 384C30 370 70 372 118 390L140 412C92 404 40 412 0 420z', '#141522');
  for (let i = 0; i < 40; i++) { const x = J(0, 122), y = J(378, 396) + x * .1; s += `<path d="M${f(x)} ${f(y)}q${f(J(-3, 3))} -6 ${f(J(-4, 4))} -10" stroke="#141522" stroke-width="1.2" fill="none"/>`; }
  s += rect(0, 0, 385, 800, '#fff', 'filter="url(#tGrain)" opacity=".16"');
  return s + '</svg>';
}
