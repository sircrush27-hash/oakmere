// renders each piece (and the effects) to a WAV file, offline, with the game's own instruments
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + __dirname + '/../index.html'); await pg.waitForTimeout(500);
  for (const name of ['intro', 'title', 'build', 'effects']) {
    const r = await pg.evaluate(async name => {
      const t0 = performance.now(), fx = ['tap', 'open', 'place', 'upgrade', 'demolish', 'error', 'good', 'alert', 'fanfare', 'birds'];
      const s = name === 'effects' ? null : getSong(name), spb = s && 60 / s.bpm, again = s && s.from !== undefined ? s.len - s.from : 0, secs = s ? (s.len + again) * spb + 3 : fx.length * 1.6 + 2;
      const ctx = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100), m = desk(ctx);
      const into = s && channel(ctx, m.music, s); if (s) for (const e of s.ev) note(ctx, into, e.inst, e.midi, .05 + e.beat * spb, e.dur * spb, e.vel, e.pan);
      else fx.forEach((k, i) => FX[k].forEach(([inst, midi, at, len, vel, bend]) => note(ctx, m.fx, inst, midi, .1 + i * 1.6 + at, len, vel, 0, bend)));
      if (again) for (const e of s.ev) if (e.beat >= s.from) note(ctx, into, e.inst, e.midi, .05 + (e.beat + again) * spb, e.dur * spb, e.vel, e.pan);   // a second round, to hear the join
      const made = performance.now() - t0, buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(L.length * 2);
      let peak = 0, sq = 0, clipped = 0; for (let i = 0; i < L.length; i++) { for (const [c, v] of [[0, L[i]], [1, R[i]]]) { peak = Math.max(peak, Math.abs(v)); sq += v * v; if (Math.abs(v) >= 1) clipped++; pcm[i * 2 + c] = Math.max(-1, Math.min(1, v)) * 32767; } }
      let bin = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      return { b64: btoa(bin), secs: +secs.toFixed(1), peak: +peak.toFixed(2), rms: +Math.sqrt(sq / pcm.length).toFixed(3), clipped, prepMs: Math.round(made) };
    }, name);
    const data = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
    fs.writeFileSync(__dirname + '/' + name + '.wav', Buffer.concat([h, data])); delete r.b64; console.log(name, JSON.stringify(r));
  }
  console.log('errors', JSON.stringify(errs)); await b.close();
})();
