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
function pluck(d, f, bright, decay, lag = 0) {   // Karplus-Strong: a burst of noise going round a tuned delay line
  const L = RATE / f - lag, size = Math.ceil(L) + 2, line = new Float32Array(size); let w = 0, lp = 0;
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
  lutet:   { len: 1.6, vol: .65, make: (d, f) => pluck(d, f, .85, .993, .45) },
  harpt:   { len: 2.4, vol: .75, make: (d, f) => pluck(d, f, .55, .996, .45) },
  bell:    { len: 3, vol: .35, make: (d, f) => struck(d, f, [[1, 1, 1], [2.76, .5, .6], [5.4, .25, .3], [8.9, .1, .15]]) },
  timp:    { len: 1.6, vol: .9, make: (d, f) => { struck(d, f, [[1, 1, .5, .25], [1.5, .4, .3], [2, .2, .2]]); const n = new Float32Array(2400); hiss(n, .02, .4); n.forEach((v, i) => d[i] += v * .25); } },
  drum:    { len: .5, vol: .7, make: (d, f) => { struck(d, f, [[1, 1, .09, .8], [1.6, .3, .05]]); const n = new Float32Array(1200); hiss(n, .012, .2); n.forEach((v, i) => d[i] += v * .4); } },
  shaker:  { len: .15, vol: .25, make: d => hiss(d, .03, .75) },
  anvil:   { len: 1.3, vol: .42, make: (d, f) => { struck(d, f, [[1, 1, .3], [1.004, .5, .4], [2, .7, .2], [3, .5, .12], [5.98, .3, .06]]); const n = new Float32Array(900); hiss(n, .006, .7); n.forEach((v, i) => d[i] += v * .9); } },
  snare:   { len: .35, vol: .6, make: (d, f) => { struck(d, f, [[1, .7, .06, .5], [1.7, .35, .04]]); const n = new Float32Array(d.length); hiss(n, .07, .5); n.forEach((v, i) => d[i] += v * .9); } },
  hat:     { len: .09, vol: .3, make: d => hiss(d, .016, .92) },
  openhat: { len: .5, vol: .24, make: d => hiss(d, .14, .92) },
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
const CH = { Dm: [50, 57, 62, 65], Bb: [46, 53, 58, 62], F: [41, 53, 57, 60], C: [48, 55, 60, 64], Gm: [43, 55, 58, 62], A: [45, 52, 57, 61], Am: [45, 52, 57, 60], G: [43, 55, 59, 62], D: [50, 57, 62, 66], Em: [40, 52, 55, 59], Eb: [39, 51, 55, 58], Bm: [47, 54, 59, 62] };
function song(bpm, beats, bars) {
  const s = { bpm, beats, bars, len: beats * bars, ev: [] };
  s.add = (inst, beat, midi, dur, vel = 1, pan = 0) => s.ev.push({ inst, beat, midi, dur, vel, pan });
  // one bar of melody per string: "midi:beats" pairs, "r" is a rest
  s.tune = (inst, bar, line, vel = 1, pan = 0) => line.split('|').forEach((m, i) => { let b = (bar + i) * beats; for (const tok of m.trim().split(/\s+/)) { if (!tok) continue; const [p, d] = tok.split(':'); if (p !== 'r') s.add(inst, b, +p, +d * .95, vel, pan); b += +d; } });
  return s;
}
const SONGS = {
  title() {   // a knights' march in D: horns carry the tune, a flute joins them the second time round
    const s = song(104, 4, 16), prog = 'D G D A Bm G A D G D Em A G A D D'.split(' ');
    prog.forEach((c, i) => { const k = CH[c], t = i * 4, low = k[0] - (k[0] > 45 ? 12 : 0);
      s.add('bass', t, low, 1.6, .75); s.add('bass', t + 2, low + 7, 1.6, .55);
      for (const m of k.slice(1)) s.add('strings', t, m, 3.9, .22, (m % 5 - 2) * .2);
      for (let b = 0; b < 8; b++) s.add('harp', t + b * .5, k[[1, 2, 3, 2][b % 4]], .5, b % 2 ? .3 : .45, b % 2 ? .3 : -.3);
      s.add('timp', t, 38, 1, i % 4 ? .35 : .65);
      for (const [b, v] of [[1, .6], [1.75, .25], [2, .35], [3, .6], [3.5, .3], [3.75, .35]]) s.add('snare', t + b, 60, .2, v, .15);
      for (let b = 0; b < 8; b++) s.add(b === 7 && i % 2 ? 'openhat' : 'hat', t + b * .5, 60, .1, b % 2 ? .5 : .85, .35);
      if (i % 4 === 3) for (const b of [3.25, 3.5, 3.75]) s.add('hat', t + b, 60, .1, .6, .35);
      if (i >= 8) s.add('choir', t, k[3], 3.9, .2);
    });
    const a = '62:1 62:.75 62:.25 69:2 | 71:1.5 69:.5 67:1 71:1 | 69:1.5 66:.5 62:1 66:1 | 64:3 r:1 | 66:1 66:.75 66:.25 71:2 | 74:1.5 71:.5 67:1 71:1 | 69:1.5 67:.5 64:1 61:1 | 62:3 r:1';
    const b = '71:1.5 74:.5 79:2 | 78:1.5 76:.5 74:2 | 76:1 74:1 71:1 76:1 | 73:2 69:2 | 71:1.5 74:.5 79:2 | 81:1.5 79:.5 76:1 73:1 | 74:1 69:.75 69:.25 74:1 78:1 | 74:3 r:1';
    s.tune('horn', 0, a, 1, -.1); s.tune('horn', 8, b, .95, -.15); s.tune('flute', 8, b, .4, .25);
    s.add('cymbal', 0, 60, 2, .75); s.add('cymbal', 16, 60, 2, .4); s.add('cymbal', 32, 60, 2, .75); s.add('cymbal', 48, 60, 2, .4);
    for (const e of s.ev) e.beat += 8;
    s.len += 8; s.from = 8;
    // tah, ta-ta-tah: two bars of drums and cymbals to open
    s.add('cymbal', 0, 60, 3, .9); s.add('timp', 0, 38, 1.5, .9);
    for (const t of [0, 4]) { for (const [b, v] of [[0, 1], [1, .55], [1.25, .5], [1.5, .6], [2, .95], [3, .55], [3.25, .5], [3.5, .6]]) { s.add('snare', t + b, 60, .2, v); s.add('drum', t + b, 43, .2, v * .5); }
      for (let b = 0; b < 16; b++) s.add('hat', t + b * .25, 60, .1, b % 4 ? .4 : .8, .35);
      s.add('openhat', t + 2.5, 60, .4, .8, .35); s.add('timp', t + 2, 38, 1, .6); }
    for (let b = 0; b < 4; b++) s.add('snare', 7 + b * .25, 60, .2, .4 + b * .18);
    s.add('cymbal', 8, 60, 3, .5);
    return s;
  },
  build() {   // easy working tune: lute, recorder, hand drum. Two halves so it does not wear thin
    const s = song(92, 4, 32); s.soft = 2200; s.level = .8;
    const A = 'Dm C Dm G F C Gm A'.split(' '), B = 'F C Gm Dm Bb F C Dm'.split(' ');
    [...A, ...A, ...B, ...B].forEach((c, i) => { const k = CH[c], t = i * 4, second = i >= 8;
      s.add('bass', t, k[0] - (k[0] > 45 ? 12 : 0), 1.6, .7); s.add('bass', t + 2, k[1] - 12, 1.6, .5);
      [[0, 1], [.5, 2], [1, 3], [1.5, 2], [2, 1], [2.5, 2], [3, 3], [3.5, 2]].forEach(([b, n]) => s.add('lute', t + b, k[n], .5, b % 1 ? .24 : .34, -.3));
      if (second) { s.add('drum', t, 43, .3, .5); s.add('drum', t + 1.5, 55, .3, .25); s.add('drum', t + 2, 43, .3, .4); for (let b = .5; b < 4; b++) s.add('shaker', t + b, 60, .1, .5, .3); }
      if (i >= 16) for (const m of k.slice(1)) s.add('strings', t, m, 3.9, .16, (m % 3 - 1) * .4);
    });
    const a = '74:1.5 77:.5 81:2 | 79:1 76:1 72:2 | 74:1 77:1 81:1 77:1 | 79:2 74:2 | 77:1.5 79:.5 81:2 | 79:1 76:1 79:2 | 82:1 81:1 79:1 77:1 | 76:3 r:1';
    const b = '81:2 77:1 81:1 | 84:2 79:2 | 82:1 81:1 79:2 | 81:2 74:2 | 77:1 74:1 70:2 | 72:1 77:1 81:2 | 79:1 76:1 72:1 76:1 | 74:3 r:1';
    s.tune('flute', 8, a, .24, .25); s.tune('flute', 16, b, .28, .25); s.tune('harp', 24, b, .34, .35);
    return s;
  },
  intro() {   // the forge: follows the cutscene's five scenes of 5, 4, 4, 4 and 5 bars
    const s = song(112, 4, 22); s.level = .72; const chord = (bar, c, inst, vel, len = 3.9) => CH[c].slice(1).forEach((m, j) => s.add(inst, bar * 4, m, len, vel, (j - 1) * .4));
    const low = (bar, c, vel = .7, len = 3.9) => s.add('bass', bar * 4, CH[c][0] - (CH[c][0] > 45 ? 12 : 0), len, vel);
    const hammer = (bar, v = 1) => { for (const [b, m, k] of [[0, 81, 1], [1.5, 88, .3], [1.75, 88, .22], [2, 81, .65], [3.5, 88, .3]]) s.add('anvil', bar * 4 + b, m, .5, k * v, b % 2 ? .3 : .1); };
    // lead-in (bars 0-4): one great blow, then everything winds tighter until it stops dead for a beat
    s.add('timp', 0, 38, 2, 1.1); s.add('anvil', 0, 74, 2, 1.2); s.add('cymbal', 0, 60, 3, .5); s.add('bell', 0, 74, 3, .7);
    ['Dm', 'Dm', 'Bb', 'Gm'].forEach((c, i) => { chord(i, c, 'strings', .22 + i * .09); chord(i, c, 'choir', .18 + i * .07); low(i, c, .55 + i * .12); });
    CH.A.slice(1).forEach((m, j) => { s.add('strings', 16, m + 12, 2.6, .5, (j - 1) * .4); s.add('choir', 16, m, 2.6, .5); }); s.add('bass', 16, 45, 2.6, 1);
    s.tune('horn', 0, '62:3 69:1 | 69:4 | 70:3 74:1 | 74:2 79:2', .8, -.15); s.tune('horn', 4, '76:1 79:1 81:.75 r:1.25', 1, -.15);
    for (let b = 4; b < 8; b += 2) s.add('anvil', b, 74, .5, .5);
    for (let b = 8; b < 12; b++) { s.add('anvil', b, 74, .5, .4 + (b - 8) * .06); s.add('timp', b, 34, .5, .35 + (b - 8) * .05); }
    for (let b = 12; b < 16; b += .5) { s.add('anvil', b, b % 1 ? 86 : 79, .25, .3 + (b - 12) * .1); s.add('drum', b, 43, .2, .3 + (b - 12) * .1); }
    for (let b = 16; b < 19; b += .25) { s.add('drum', b, 55, .2, .3 + (b - 16) * .25, .2); s.add('timp', b, 45, .2, .2 + (b - 16) * .27); if (b >= 18) s.add('anvil', b, 88, .2, .5); }
    // the drop (beat 20) and the settlers (5-8): the whole band at once
    for (const b of [20, 28]) s.add('cymbal', b, 60, 3, b === 20 ? 1 : .5);
    s.add('timp', 20, 38, 2, 1.2); s.add('anvil', 20, 74, 2, 1.2); s.add('bell', 20, 86, 3, .8);
    ['Dm', 'F', 'C', 'Dm'].forEach((c, i) => { const k = CH[c], bar = 5 + i; chord(bar, c, 'strings', .42); chord(bar, c, 'choir', .26); hammer(bar, 1);
      for (let b = 0; b < 8; b++) { s.add('bass', bar * 4 + b * .5, k[0] - (k[0] > 45 ? 12 : 0), .4, b % 2 ? .55 : .9); s.add('lutet', bar * 4 + b * .5, k[[1, 2, 3, 2][b % 4]], .5, .5, -.35); }
      for (let b = 0; b < 4; b++) { s.add('drum', bar * 4 + b, 43, .3, .75); s.add('drum', bar * 4 + b + .5, 55, .2, .3, .2); }
      s.add('timp', bar * 4, 38, 1, .7); });
    s.tune('horn', 5, '62:1.5 69:.5 69:1 74:1 | 72:1.5 77:.5 81:2 | 79:1.5 76:.5 72:1 76:1 | 74:3 r:1', 1, -.15);
    s.tune('flute', 5, '74:1.5 81:.5 81:1 86:1 | 84:1.5 89:.5 93:2 | 91:1.5 88:.5 84:1 88:1 | 86:3 r:1', .35, .25);
    // growth (9-12): the whole town at work
    ['Bb', 'F', 'Gm', 'A'].forEach((c, i) => { const k = CH[c], bar = 9 + i; chord(bar, c, 'strings', .4); low(bar, c, .85); hammer(bar, .9);
      for (let b = 0; b < 8; b++) s.add('harpt', bar * 4 + b * .5, k[[1, 2, 3, 2][b % 4]] + 12, .5, .45, .35);
      for (let b = 0; b < 4; b++) s.add('drum', bar * 4 + b, b % 2 ? 55 : 43, .3, b % 2 ? .35 : .6); });
    s.tune('horn', 9, '70:1.5 74:.5 77:2 | 72:1.5 77:.5 81:2 | 79:1.5 77:.5 74:1 70:1 | 73:2 76:2', .8, -.2);
    s.tune('flute', 9, '82:4 | 84:4 | 86:2 82:2 | 85:4', .35, .25);
    // lead-in to the raiders: their sixteenths creep in underneath, so the quicker pulse is already running when they arrive
    for (let b = 40; b < 52; b += .25) { const k = CH[b < 44 ? 'F' : b < 48 ? 'Gm' : 'A']; s.add('strings', b, k[(b * 4) % 2 ? 2 : 1] - 12, .2, .08 + (b - 40) * .033, (b * 4) % 2 ? .4 : -.4); }
    for (let b = 48; b < 52; b += .5) s.add('timp', b, 45, .25, .15 + (b - 48) * .14);
    // raiders (13-16): the hammer stops; low drums and a restless figure
    ['Dm', 'Gm', 'Dm', 'A'].forEach((c, i) => { const t = (13 + i) * 4; low(13 + i, c, 1);
      for (let b = 0; b < 16; b++) s.add('strings', t + b * .25, CH[c][b % 2 ? 2 : 1] - 12, .2, .48, b % 2 ? .4 : -.4);
      s.add('timp', t, 38, 1, .9); s.add('timp', t + 1.5, 38, 1, .5); s.add('timp', t + 2, 45, 1, .7); });
    s.tune('horn', 13, '50:2 57:2 | 58:2 55:2 | 57:1 62:1 65:1 69:1 | 69:2 73:2', .95);
    s.add('cymbal', 67, 60, 1, .7);
    // lead-in to the ending: the hammer strikes every three sixteenths against the old beat. That spacing IS the new beat.
    for (let j = 0; j < 16; j++) { const b = 56 + j * .75, v = .3 + j * .045; s.add('anvil', b, b < 64 ? 74 : 81, .4, v, .15); s.add('snare', b, 60, .2, v * .8); if (j >= 8) s.add('timp', b, b < 64 ? 38 : 45, .4, v * .8); }
    // the keep at sunrise: straight into 149 beats a minute (four for every three), steady to the end on D; played once
    const patter = (inst, b, m, d, v, pan = 0) => s.add(inst, 68 + b * .75, m, d * .75, v, pan);
    s.add('cymbal', 68, 60, 3, .8); s.add('timp', 68, 38, 2, .9);
    for (let b = 0; b < 8; b++) { patter('anvil', b, 74, .5, b % 4 ? .7 : .9, .15); patter('snare', b, 60, .2, .5); }
    ['D', 'G', 'D', 'G', 'Bm', 'A'].forEach((c, i) => { const k = CH[c], t = i * 4;
      for (const m of k.slice(1)) { patter('strings', t, m, 3.8, .28, (m % 5 - 2) * .2); if (i < 4) patter('choir', t, m, 3.8, .22); }
      for (let b = 0; b < 16; b++) { patter('lutet', t + b * .25, k[[1, 2, 3, 2][b % 4]] + (b % 8 < 4 ? 0 : 12), .25, b % 4 ? .28 : .46, -.35); patter('shaker', t + b * .25, 60, .1, b % 4 === 2 ? .8 : .4, .3); }
      for (let b = 0; b < 8; b++) patter('bass', t + b * .5, (k[0] > 45 ? k[0] - 12 : k[0]) + (b % 2 ? 12 : 0), .35, .7);
      for (const b of [.75, 1.5, 2.25, 2.75, 3.5]) patter('anvil', t + b, k[3] + 24, .25, .22, .35);
      patter('drum', t, 43, .3, .6); patter('drum', t + 2, 43, .3, .5); patter('drum', t + 1, 55, .2, .35); patter('drum', t + 3, 55, .2, .35); });
    ['74:.5 74:.5 81:1 r:.5 78:.5 81:1', '79:.5 79:.5 83:1 r:.5 81:.5 79:1', '78:.5 81:.5 86:1 r:.5 81:.5 78:1', '83:.5 81:.5 79:1 r:.5 78:.5 79:1', '78:.5 78:.5 83:1 r:.5 81:.5 78:1', '81:.5 81:.5 85:1 r:.5 81:.5 76:1'].forEach((bar, i) => { let b = i * 4; for (const tok of bar.split(' ')) { const [m, d] = tok.split(':'); if (m !== 'r') patter('horn', b, +m - 12, +d * .8, .7, -.15); b += +d; } });
    for (let b = 0; b < 16; b++) { patter('flute', 20 + b * .25, [69, 73, 76, 81][b % 4] + 12, .2, .22 + b * .015, .25); patter('timp', 20 + b * .25, 45, .2, .15 + b * .05); }
    // the last stroke
    for (const m of CH.D.slice(1)) { patter('strings', 24, m, 4, .45); patter('choir', 24, m, 4, .4); }
    patter('bass', 24, 38, 4, 1); patter('horn', 24, 74, 4, .9); patter('flute', 24, 86, 4, .35, .25);
    patter('timp', 24, 38, 2, 1); patter('anvil', 24, 74, 2, 1.1); patter('bell', 24, 86, 3, .8); patter('cymbal', 24, 60, 3, .8);
    return s;
  }
};
const LOOPS = { title: true, build: true, intro: false }, built = {};
const getSong = n => built[n] || (built[n] = (() => { const s = SONGS[n](); s.ev.sort((a, b) => a.beat - b.beat); return s; })());
function channel(ctx, out, s) {   // where a song's notes go: straight through, or softened for background music
  if (!s.soft && !s.level) return out;
  const g = ctx.createGain(); g.gain.value = s.level || 1; g.connect(out); if (!s.soft) return g;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = s.soft; f.Q.value = .5; f.connect(g); return f;
}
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
  const m = audio(), ctx = m.ctx; prepare(ctx, name); const s = getSong(name), spb = 60 / s.bpm, out = ctx.createGain(); out.connect(m.music); const into = channel(ctx, out, s);
  const p = { name, ctx, out, i: 0, loop: 0, t0: ctx.currentTime + .12 };
  const pump = () => {
    for (;;) {
      if (p.i >= s.ev.length) { if (!LOOPS[name]) { clearInterval(p.timer); return; } p.i = s.ev.findIndex(e => e.beat >= (s.from || 0)); p.loop++; }
      const e = s.ev[p.i], at = p.t0 + (p.loop * (s.len - (s.from || 0)) + e.beat) * spb; if (at > ctx.currentTime + .5) return;
      p.i++; if (at > ctx.currentTime - .05) note(ctx, into, e.inst, e.midi, Math.max(at, ctx.currentTime), e.dur * spb, e.vel, e.pan);   // notes missed while the phone slept are dropped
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
