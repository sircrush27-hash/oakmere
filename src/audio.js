/* ============ Sound and music ============
   No audio files: every instrument is a short recording that the code computes once and then plays back at
   different speeds for different notes (the way the PlayStation 1 did it), through a shared echo. */
const RATE = 32000, musicOn = () => store.get('oakmere-mus') !== '0';
const hz = m => 440 * Math.pow(2, (m - 69) / 12), TAU = Math.PI * 2;

/* ---------- instruments ---------- */
// loop: a held sound (strings, flute...) that repeats every 2 seconds; every frequency is a multiple of 0.5 Hz so the join is silent.
const q = f => Math.round(f * 2) / 2;
function held(d, f, partials, { detune = [0], vib = 0, rate = 5, breath = 0 } = {}) {
  const n = d.length;
  for (const dt of detune) for (let h = 0; h < partials.length; h++) {
    const fr = q(f * (h + 1) * (1 + dt)); if (!partials[h] || fr > RATE * .45) continue;
    const ph = Math.random() * TAU, a = partials[h] / detune.length, depth = vib * fr / rate;
    for (let i = 0; i < n; i++) { const t = i / RATE; d[i] += a * Math.sin(TAU * fr * t + ph + depth * Math.sin(TAU * rate * t)); }
  }
  if (breath) { let lp = 0; for (let i = 0; i < n; i++) { lp += .12 * (Math.random() * 2 - 1 - lp); d[i] += lp * breath; } const k = 1600; for (let i = 0; i < k; i++) { const w = i / k; d[i] = d[i] * w + d[n - k + i] * (1 - w); } }
}
function pluck(d, f, bright, decay) {   // Karplus-Strong: a burst of noise going round a tuned delay line
  const L = RATE / f, size = Math.ceil(L) + 2, line = new Float32Array(size); let w = 0, lp = 0;
  for (let i = 0; i < size; i++) { lp += bright * (Math.random() * 2 - 1 - lp); line[i] = lp; }
  let prev = 0;
  for (let i = 0; i < d.length; i++) {
    let r = w - L; while (r < 0) r += size; const a = r | 0, fr = r - a, x = line[a] * (1 - fr) + line[(a + 1) % size] * fr;
    const y = decay * (x * .55 + prev * .45); prev = x; line[w] = y; d[i] = x; w = (w + 1) % size;
  }
}
function struck(d, f, parts) {   // bells and drums: a few partials, each dying away at its own speed
  for (const [ratio, amp, life, bend = 0] of parts) { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; ph += TAU * f * ratio * (1 + bend * Math.exp(-t * 18)) / RATE; d[i] += amp * Math.exp(-t / life) * Math.sin(ph); } }
}
function hiss(d, life, hp) { let lp = 0; for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1; lp += hp * (x - lp); d[i] += (x - lp) * Math.exp(-i / RATE / life); } }
const saws = (k, roll) => Array.from({ length: k }, (_, i) => 1 / (i + 1) * Math.exp(-i / roll));
const formant = f => Array.from({ length: 22 }, (_, i) => { const x = f * (i + 1), g = (c, w) => Math.exp(-(((x - c) / w) ** 2)); return (g(600, 260) + .55 * g(1100, 220) + .2 * g(2600, 400) + .08) / Math.sqrt(i + 1); });
// len in seconds, a = attack, r = release, loop = held note; every: semitones between recordings
const INST = {
  strings: { loop: 1, a: .35, r: .55, vol: .5, make: (d, f) => held(d, f, saws(18, 7), { detune: [-.006, 0, .007], vib: .004, rate: 5 }) },
  choir:   { loop: 1, a: .6, r: .9, vol: .55, make: (d, f) => held(d, f, formant(f), { detune: [-.007, .001, .008], vib: .007, rate: 4.5 }) },
  flute:   { loop: 1, a: .07, r: .18, vol: .5, make: (d, f) => held(d, f, [1, .28, .12, .04], { vib: .008, rate: 5.5, breath: .5 }) },
  horn:    { loop: 1, a: .1, r: .3, vol: .55, make: (d, f) => held(d, f, [1, .75, .6, .42, .28, .18, .1, .06], { detune: [-.003, .003], vib: .003 }) },
  bass:    { loop: 1, a: .03, r: .15, vol: .6, make: (d, f) => held(d, f, [1, .4, .18, .06]) },
  harp:    { len: 2.4, vol: .75, make: (d, f) => pluck(d, f, .55, .996) },
  lute:    { len: 1.6, vol: .65, make: (d, f) => pluck(d, f, .85, .993) },
  bell:    { len: 3, vol: .35, make: (d, f) => struck(d, f, [[1, 1, 1], [2.76, .5, .6], [5.4, .25, .3], [8.9, .1, .15]]) },
  timp:    { len: 1.6, vol: .9, make: (d, f) => { struck(d, f, [[1, 1, .5, .25], [1.5, .4, .3], [2, .2, .2]]); const n = new Float32Array(2400); hiss(n, .02, .4); n.forEach((v, i) => d[i] += v * .25); } },
  drum:    { len: .5, vol: .7, make: (d, f) => { struck(d, f, [[1, 1, .09, .8], [1.6, .3, .05]]); const n = new Float32Array(1200); hiss(n, .012, .2); n.forEach((v, i) => d[i] += v * .4); } },
  shaker:  { len: .15, vol: .25, make: d => hiss(d, .03, .75) },
  cymbal:  { len: 3.5, vol: .3, make: d => hiss(d, .9, .6) }
};
const bank = new Map();   // recordings made so far
function sample(ctx, name, midi) {
  const I = INST[name], base = Math.round(midi / 5) * 5, key = name + base; let b = bank.get(key);
  if (!b) {
    const d = new Float32Array(Math.round(RATE * (I.loop ? 2 : I.len))); I.make(d, hz(base));
    let peak = 0; for (const v of d) peak = Math.max(peak, Math.abs(v)); const k = .8 / (peak || 1); for (let i = 0; i < d.length; i++) d[i] *= k;
    if (!I.loop) for (let i = 0; i < 400; i++) d[d.length - 1 - i] *= i / 400;
    b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: RATE }); b.getChannelData(0).set(d); bank.set(key, b);
  }
  return { b, rate: hz(midi) / hz(base) };
}

/* ---------- mixing desk: music and effects, each with a send to one echo ---------- */
function desk(ctx) {
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .25; comp.connect(ctx.destination);
  const rev = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += .45 * (Math.random() * 2 - 1 - lp); d[i] = lp * Math.pow(1 - i / n, 2.6); } }
  rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .55; rev.connect(wet); wet.connect(comp);
  const bus = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(comp); const s = ctx.createGain(); s.gain.value = .35; g.connect(s); s.connect(rev); return g; };
  return { ctx, comp, music: bus(1.1), fx: bus(1) };
}
function note(ctx, out, name, midi, at, dur, vel = 1, pan = 0, bend = 0) {
  const I = INST[name], { b, rate } = sample(ctx, name, midi), src = ctx.createBufferSource(), g = ctx.createGain(), v = I.vol * vel * .5;
  src.buffer = b; src.playbackRate.setValueAtTime(rate, at); if (bend) src.playbackRate.exponentialRampToValueAtTime(rate * bend, at + dur);
  if (I.loop) { src.loop = true; const a = Math.min(I.a, dur * .5); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.setValueAtTime(v, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + I.r); src.start(at); src.stop(at + dur + I.r + .05); }
  else { g.gain.setValueAtTime(v, at); src.start(at); src.stop(at + I.len / rate + .05); }
  src.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
}

/* ---------- the three pieces (all original) ---------- */
const CH = { Dm: [50, 57, 62, 65], Bb: [46, 53, 58, 62], F: [41, 53, 57, 60], C: [48, 55, 60, 64], Gm: [43, 55, 58, 62], A: [45, 52, 57, 61], Am: [45, 52, 57, 60], G: [43, 55, 59, 62], D: [50, 57, 62, 66], Em: [40, 52, 55, 59] };
function song(bpm, beats, bars) {
  const s = { bpm, beats, bars, len: beats * bars, ev: [] };
  s.add = (inst, beat, midi, dur, vel = 1, pan = 0) => s.ev.push({ inst, beat, midi, dur, vel, pan });
  // one bar of melody per string: "midi:beats" pairs, "r" is a rest
  s.tune = (inst, bar, line, vel = 1, pan = 0) => line.split('|').forEach((m, i) => { let b = (bar + i) * beats; for (const tok of m.trim().split(/\s+/)) { if (!tok) continue; const [p, d] = tok.split(':'); if (p !== 'r') s.add(inst, b, +p, +d * .95, vel, pan); b += +d; } });
  return s;
}
const SONGS = {
  title() {   // slow waltz in D minor: harp, strings, a flute that sings the second time round
    const s = song(76, 3, 16), prog = 'Dm Bb F C Dm Gm A A Bb C F Dm Gm Bb A Dm'.split(' ');
    prog.forEach((c, i) => { const k = CH[c], t = i * 3;
      s.add('bass', t, k[0] - (k[0] > 45 ? 12 : 0), 2.8, .6);
      [k[1], k[2], k[3], k[2] + 12, k[3], k[2]].forEach((m, j) => s.add('harp', t + j * .5, m, 1, j ? .6 : .85, j % 2 ? .25 : -.25));
      for (const m of k.slice(1)) s.add('strings', t, m, 2.9, .28, (m % 5 - 2) * .2);
      if (i >= 8) s.add('choir', t, k[2] + 12, 2.9, .2);
    });
    s.tune('flute', 0, '74:2 77:1 | 74:3 | 72:2 69:1 | 72:3 | 74:2 77:1 | 79:2 82:1 | 81:3 | 76:3', .65, .15);
    s.tune('flute', 8, '77:2 74:1 | 79:2 76:1 | 81:2 84:1 | 86:3 | 82:2 79:1 | 77:2 74:1 | 73:2 76:1 | 74:3', .8, .15);
    s.add('bell', 0, 86, 2, .5); s.add('bell', 24, 81, 2, .4);
    return s;
  },
  build() {   // easy working tune: lute, recorder, hand drum. Two halves so it does not wear thin
    const s = song(92, 4, 32);
    const A = 'Dm C Dm G F C Gm A'.split(' '), B = 'F C Gm Dm Bb F C Dm'.split(' ');
    [...A, ...A, ...B, ...B].forEach((c, i) => { const k = CH[c], t = i * 4, second = i >= 8;
      s.add('bass', t, k[0] - (k[0] > 45 ? 12 : 0), 1.6, .7); s.add('bass', t + 2, k[1] - 12, 1.6, .5);
      [[0, 1], [.5, 2], [1, 3], [1.5, 2], [2, 1], [2.5, 2], [3, 3], [3.5, 2]].forEach(([b, n]) => s.add('lute', t + b, k[n], .5, b % 1 ? .38 : .55, -.3));
      if (second) { s.add('drum', t, 43, .3, .5); s.add('drum', t + 1.5, 55, .3, .25); s.add('drum', t + 2, 43, .3, .4); for (let b = .5; b < 4; b++) s.add('shaker', t + b, 60, .1, .5, .3); }
      if (i >= 16) for (const m of k.slice(1)) s.add('strings', t, m, 3.9, .16, (m % 3 - 1) * .4);
    });
    const a = '74:1.5 77:.5 81:2 | 79:1 76:1 72:2 | 74:1 77:1 81:1 77:1 | 79:2 74:2 | 77:1.5 79:.5 81:2 | 79:1 76:1 79:2 | 82:1 81:1 79:1 77:1 | 76:3 r:1';
    const b = '81:2 77:1 81:1 | 84:2 79:2 | 82:1 81:1 79:2 | 81:2 74:2 | 77:1 74:1 70:2 | 72:1 77:1 81:2 | 79:1 76:1 72:1 76:1 | 74:3 r:1';
    s.tune('flute', 8, a, .55, .25); s.tune('flute', 16, b, .65, .25); s.tune('harp', 24, b, .7, .35);
    return s;
  },
  intro() {   // follows the cutscene: dawn, settlers, growth, raiders, the keep. One bar is 3 seconds
    const s = song(80, 4, 16), chord = (bar, c, inst, vel, len = 3.9) => CH[c].slice(1).forEach((m, j) => s.add(inst, bar * 4, m, len, vel, (j - 1) * .4));
    const low = (bar, c, vel = .7, len = 3.9) => s.add('bass', bar * 4, CH[c][0] - (CH[c][0] > 45 ? 12 : 0), len, vel);
    // dawn (bars 0-3)
    ['Dm', 'Bb', 'Dm', 'C'].forEach((c, i) => { chord(i, c, 'strings', .3); low(i, c, .45); });
    s.add('bell', 0, 86, 2, .8, .3); s.add('bell', 6, 81, 2, .5, -.3); s.add('bell', 10, 84, 2, .4, .2);
    s.tune('flute', 1, '69:1 74:1 76:1 77:1 | 81:3 79:1 | 76:4', .8);
    // settlers (4-6)
    ['F', 'C', 'Dm'].forEach((c, i) => { const k = CH[c], t = (4 + i) * 4; low(4 + i, c, .7, 1.6); s.add('bass', t + 2, k[1] - 12, 1.6, .55);
      for (let b = 0; b < 8; b++) s.add('lute', t + b * .5, k[[1, 2, 3, 2][b % 4]], .5, .55, -.3);
      s.add('drum', t, 43, .3, .5); s.add('drum', t + 2, 43, .3, .4); s.add('drum', t + 3.5, 55, .3, .25); });
    s.tune('flute', 4, '72:1.5 74:.5 77:2 | 76:1 79:1 76:2 | 74:1 77:1 81:2', .75, .2);
    // growth (7-9)
    ['Bb', 'F', 'C'].forEach((c, i) => { const k = CH[c], t = (7 + i) * 4; chord(7 + i, c, 'strings', .42); low(7 + i, c, .8);
      for (let b = 0; b < 8; b++) s.add('harp', t + b * .5, k[[1, 2, 3, 2][b % 4]] + 12, .5, .5, .3);
      for (let b = 0; b < 4; b++) { s.add('drum', t + b, b % 2 ? 55 : 43, .3, b % 2 ? .35 : .6); s.add('shaker', t + b + .5, 60, .1, .7); } });
    s.tune('flute', 7, '82:2 81:1 77:1 | 81:2 84:2 | 84:1 83:1 84:1 88:1', .75, .1); s.tune('horn', 7, '65:4 | 69:4 | 72:4', .5, -.2);
    // raiders (10-12)
    ['Dm', 'Gm', 'A'].forEach((c, i) => { const t = (10 + i) * 4; low(10 + i, c, 1);
      for (let b = 0; b < 16; b++) s.add('strings', t + b * .25, CH[c][b % 2 ? 2 : 1] - 12, .2, .5, b % 2 ? .4 : -.4);
      s.add('timp', t, 38, 1, .9); s.add('timp', t + 1.5, 38, 1, .5); s.add('timp', t + 2, 45, 1, .7); if (i === 2) for (let b = 0; b < 8; b++) s.add('timp', t + 2 + b * .25, 45, .2, .25 + b * .09); });
    s.tune('horn', 10, '62:2 65:1 62:1 | 67:2 70:2 | 69:2 73:2', .9);
    s.add('cymbal', 51, 60, 1, .7);
    // the keep at sunrise (13-15)
    s.add('cymbal', 52, 60, 3, 1); s.add('timp', 52, 38, 2, 1);
    ['D', 'G', 'D'].forEach((c, i) => { chord(13 + i, c, 'strings', .45, i === 2 ? 5 : 3.9); chord(13 + i, c, 'choir', .42, i === 2 ? 5 : 3.9); low(13 + i, c, .9, i === 2 ? 5 : 3.9); });
    s.tune('horn', 13, '74:2 78:1 81:1 | 83:2 79:2 | 86:5', .9); s.tune('flute', 13, '81:4 | 86:2 83:2 | 90:5', .5, .3);
    for (let b = 0; b < 8; b++) s.add('harp', 60 + b * .18, [62, 66, 69, 74, 78, 81, 86, 90][b], 1, .7, b / 8 - .4);
    s.add('timp', 60, 38, 2, 1); s.add('bell', 60, 86, 3, .9); s.add('cymbal', 60, 60, 3, .5);
    return s;
  }
};
const LOOPS = { title: true, build: true, intro: false }, built = {};
const getSong = n => built[n] || (built[n] = (() => { const s = SONGS[n](); s.ev.sort((a, b) => a.beat - b.beat); return s; })());
function prepare(ctx, name) { for (const e of getSong(name).ev) sample(ctx, e.inst, e.midi); }   // make the recordings before the first note

// make the recordings a few at a time while the title screen sits there, so the first tap does not stall the phone
function warmUp() {
  const todo = []; try { for (const n of ['title', 'intro', 'build']) for (const e of getSong(n).ev) todo.push(e); } catch (x) { return; }
  const step = () => { const t = performance.now(); while (todo.length && performance.now() - t < 12) { const e = todo.shift(); sample(null, e.inst, e.midi); } if (todo.length) setTimeout(step, 30); };
  step();
}
setTimeout(warmUp, 600);
/* ---------- the player ---------- */
let mixer = null, playing = null, wanted = null, unlockedAudio = false;
function audio() {   // the one audio context; browsers only allow it after a tap
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended' && !document.hidden) actx.resume();
  if (!mixer || mixer.ctx !== actx) { mixer = desk(actx); playing = null; }
  return mixer;
}
function stopMusic(fade = .8) {
  if (!playing) return; const p = playing; playing = null; clearInterval(p.timer);
  const t = p.ctx.currentTime; p.out.gain.cancelScheduledValues(t); p.out.gain.setValueAtTime(p.out.gain.value, t); p.out.gain.linearRampToValueAtTime(0, t + fade); setTimeout(() => p.out.disconnect(), fade * 1000 + 200);
}
function startSong(name) {
  const m = audio(), ctx = m.ctx; prepare(ctx, name); const s = getSong(name), spb = 60 / s.bpm, out = ctx.createGain(); out.connect(m.music);
  const p = { name, ctx, out, i: 0, loop: 0, t0: ctx.currentTime + .12 };
  const pump = () => {
    for (;;) {
      if (p.i >= s.ev.length) { if (!LOOPS[name]) { clearInterval(p.timer); return; } p.i = 0; p.loop++; }
      const e = s.ev[p.i], at = p.t0 + (p.loop * s.len + e.beat) * spb; if (at > ctx.currentTime + .5) return;
      p.i++; if (at > ctx.currentTime - .05) note(ctx, out, e.inst, e.midi, Math.max(at, ctx.currentTime), e.dur * spb, e.vel, e.pan);   // notes missed while the phone slept are dropped
    }
  };
  playing = p; p.timer = setInterval(pump, 100); pump();
}
let musicTimer = 0;
function playMusic(name) { wanted = name; clearTimeout(musicTimer); musicTimer = setTimeout(musicSync, 0); }   // two requests in one breath: only the last counts
function musicSync() {   // make what is heard match what is wanted
  if (!wanted || !musicOn()) { stopMusic(.4); return; }
  if (!unlockedAudio) return;
  try { audio(); if (playing && playing.name === wanted) return; stopMusic(); startSong(wanted); } catch (e) {}
}
addEventListener('pointerdown', () => { if (unlockedAudio) { if (actx && actx.state === 'suspended') actx.resume(); return; } unlockedAudio = true; setTimeout(musicSync, 0); }, true);
addEventListener('keydown', () => { if (!unlockedAudio) { unlockedAudio = true; musicSync(); } }, true);
document.addEventListener('visibilitychange', () => { if (actx) { if (document.hidden) actx.suspend(); else actx.resume(); } });

/* ---------- sound effects ---------- */
// each entry is a list of [instrument, note, delay, length, loudness, bend]
const FX = {
  tap:      [['lute', 81, 0, .1, .35]],
  open:     [['harp', 69, 0, .3, .4], ['harp', 76, .05, .3, .4]],
  close:    [['harp', 76, 0, .3, .3], ['harp', 69, .05, .3, .3]],
  place:    [['drum', 38, 0, .2, 1.1], ['lute', 62, .05, .2, .5], ['shaker', 60, 0, .1, 1]],
  upgrade:  [['harp', 74, 0, .5, .8], ['harp', 78, .07, .5, .8], ['harp', 81, .14, .5, .8], ['harp', 86, .21, .5, .9], ['bell', 86, .21, 1, .7]],
  demolish: [['timp', 31, 0, .5, 1.1], ['cymbal', 60, 0, .3, .35], ['drum', 33, .1, .2, .9], ['drum', 29, .2, .2, .7]],
  error:    [['bass', 43, 0, .09, 1.2], ['bass', 39, .11, .16, 1.2]],
  alert:    [['horn', 57, 0, .35, 1], ['horn', 57, .42, .8, 1.1], ['horn', 50, .42, .8, .9], ['timp', 38, 0, .5, 1], ['timp', 38, .42, .8, 1]],
  good:     [['bell', 79, 0, .5, .8], ['bell', 86, .1, .8, .8]],
  fanfare:  [['horn', 62, 0, .18, .8], ['horn', 66, .16, .18, .8], ['horn', 69, .32, .18, .9], ['horn', 74, .48, .9, 1], ['choir', 62, .48, 1.2, .7], ['choir', 69, .48, 1.2, .7], ['timp', 38, .48, 1, .9], ['cymbal', 60, .48, 1, .7], ['bell', 86, .5, 1, .6]],
  birds:    [['flute', 98, 0, .06, .18, 1.12], ['flute', 101, .12, .05, .15, .9], ['flute', 98, .22, .09, .18, 1.1]],
  wind:     [['shaker', 30, 0, .1, .1]]
};
let lastSfx = 0;
function sfx(kind) {
  if (!soundOn()) return; const now = performance.now(); if (kind === 'alert' && now - lastSfx < 1500) return; if (kind === 'alert') lastSfx = now;
  try { const m = audio(), t = m.ctx.currentTime + .01; for (const [inst, midi, at, len, vel, bend] of FX[kind] || []) note(m.ctx, m.fx, inst, midi, t + at, len, vel, 0, bend); } catch (e) {}
}
const fanfare = () => sfx('fanfare');
// a little life while you play: birds in the warm seasons, gusts in autumn and winter
let windBuf = null;
function gust() {
  const m = audio(), ctx = m.ctx; if (!windBuf) { windBuf = ctx.createBuffer(1, RATE * 4, RATE); const d = windBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; src.buffer = windBuf; f.type = 'bandpass'; f.Q.value = 2.5;
  f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(620, t + 1.8); f.frequency.linearRampToValueAtTime(300, t + 3.8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 3.9); src.connect(f); f.connect(g); g.connect(m.fx); src.start(t);
}
setInterval(() => { if (!unlockedAudio || !soundOn() || document.hidden || !playing || playing.name !== 'build' || !S || Math.random() > .35) return; try { if (seasonIdx(S) >= 2) gust(); else sfx('birds'); } catch (e) {} }, 5000);
// menu buttons click softly; opening and closing panels has its own sound
addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button'); if (!b || !unlockedAudio) return;
  if (['bBuild', 'bRealm', 'bTech', 'bNew'].includes(b.id)) sfx(b.getAttribute('aria-pressed') === 'true' ? 'close' : 'open');
  else if (b.closest('#title,#tabs,#tray,#ctl,#top,#intro')) sfx('tap');
});
