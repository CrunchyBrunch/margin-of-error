/* Margin of Error — audio. A generative score and in-key sound effects, all synthesized with Web Audio (no files).
   Design rules:
   - While you solve, the score is steady-state only (a slow pad and room tone, no melodic notes). Changing-state
     background sound is what disrupts working memory (the irrelevant-sound effect), so melody waits for the breaks.
   - Bell notes play only between problems: home, feedback and debrief.
   - Each course has its own key and progression. Effects are pitched to the chord that is sounding, so feedback is
     always consonant with the score (the Mini Metro / Tetris Effect approach).
   - Mock exams stay near-silent, like the real exam room. */
(function (G) {
  'use strict';
  const M = G.MOE;

  const MODES = {
    ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  };
  const KEYS = {
    ae309: { root: 50, mode: 'dorian', prog: [0, 6, 2, 3] },   // D dorian: i – ♭VII – ♭III – IV
    ae310: { root: 45, mode: 'aeolian', prog: [0, 5, 2, 6] },  // A aeolian: i – VI – III – VII
    ae311: { root: 52, mode: 'lydian', prog: [0, 1, 5, 4] },   // E lydian: I – II – vi – V
    math220: { root: 48, mode: 'ionian', prog: [0, 3, 5, 4] }, // C ionian: I – IV – vi – V
    math231: { root: 55, mode: 'dorian', prog: [0, 3, 2, 6] }, // G dorian: i – IV – ♭III – ♭VII
  };
  const SCENES = {
    home: { pad: 1, sub: 0.8, air: 0.55, bell: 1, tension: 0, cutoff: 1100, bellP: 0.26, chordSec: 12 },
    solve: { pad: 0.62, sub: 0.55, air: 0.7, bell: 0, tension: 0, cutoff: 760, bellP: 0, chordSec: 16 },
    feedback: { pad: 1, sub: 0.7, air: 0.6, bell: 1, tension: 0, cutoff: 1200, bellP: 0.18, chordSec: 10 },
    boss: { pad: 0.45, sub: 0.55, air: 0.9, bell: 0, tension: 0.1, cutoff: 560, bellP: 0, chordSec: 20 },
    debrief: { pad: 1, sub: 0.8, air: 0.5, bell: 1, tension: 0, cutoff: 1400, bellP: 0.36, chordSec: 9 },
  };
  const BEAT = 0.75;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rand = (a, b) => a + Math.random() * (b - a);

  const A = { ready: false, mood: { scene: 'home', course: null, ambush: false }, chord: [50, 53, 57, 60], chordIdx: 0 };
  M.audio = A;
  let ctx = null, master, analyser, musicBus, duck, verbIn, sfxBus, sfxWet, padFilter, sub, white, tdata, schedTimer = null;
  let nextBeat = 0, nextChordAt = 0, failed = false;
  const layers = {}, voices = [], tension = [];

  function settings() {
    const S = M.state && M.state(), s = (S && S.settings) || {};
    const num = (v, d) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
    return { sound: s.sound !== false, music: s.music !== false, musicVol: num(s.musicVol, 0.6), sfxVol: num(s.sfxVol, 0.8) };
  }
  function key() { return KEYS[A.mood.course] || KEYS.ae309; }
  function scene() { return SCENES[A.mood.scene] || SCENES.home; }

  // ---------- harmony ----------
  function chordTones(deg) {
    const k = key(), sc = MODES[k.mode];
    return [0, 2, 4, 6].map((s) => { const i = deg + s; return k.root + sc[i % 7] + 12 * Math.floor(i / 7); });
  }
  function voicing(deg) {
    const t = chordTones(deg);
    let base = t[0];
    while (base > 55) base -= 12;
    while (base < 44) base += 12;
    const out = [base];
    for (let i = 1; i < 4; i++) {
      let n = t[i];
      while (n <= out[i - 1]) n += 12;
      while (n - 12 > out[i - 1]) n -= 12;
      out.push(n);
    }
    return out;
  }
  // a note from the sounding chord, i-th tone, shifted up `oct` octaves (wraps upward)
  function cn(i, oct) { const c = A.chord; return mtof(c[i % 4] + 12 * ((oct || 0) + Math.floor(i / 4))); }
  // scale degree k (from the root), shifted up `oct` octaves
  function sn(k, oct) { const kk = key(), sc = MODES[kk.mode]; return mtof(kk.root + sc[k % 7] + 12 * ((oct || 0) + Math.floor(k / 7))); }

  // ---------- buffers ----------
  function noiseBuf(sec, brown) {
    const rate = ctx.sampleRate, len = Math.floor(rate * sec), b = ctx.createBuffer(1, len, rate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }
  function impulse(sec, decay) {
    const rate = ctx.sampleRate, len = Math.floor(rate * sec), b = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  // ---------- graph ----------
  function build() {
    const AC = G.AudioContext || G.webkitAudioContext;
    if (!AC) { failed = true; return false; }
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { failed = true; return false; } }
    A.ctx = ctx;
    master = ctx.createGain(); master.gain.value = 0.9;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12; limiter.knee.value = 8; limiter.ratio.value = 6; limiter.attack.value = 0.004; limiter.release.value = 0.25;
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024; tdata = new Float32Array(analyser.fftSize);
    master.connect(limiter); limiter.connect(analyser); analyser.connect(ctx.destination);

    const verb = ctx.createConvolver(); verb.buffer = impulse(2.8, 2.4);
    const verbTone = ctx.createBiquadFilter(); verbTone.type = 'lowpass'; verbTone.frequency.value = 4200;
    verbIn = ctx.createGain(); verbIn.connect(verb); verb.connect(verbTone); verbTone.connect(master);

    musicBus = ctx.createGain(); musicBus.gain.value = 0;
    duck = ctx.createGain();
    musicBus.connect(duck); duck.connect(master);
    const musicSend = ctx.createGain(); musicSend.gain.value = 0.5; duck.connect(musicSend); musicSend.connect(verbIn);

    sfxBus = ctx.createGain(); sfxBus.gain.value = 0; sfxBus.connect(master);
    sfxWet = ctx.createGain(); sfxWet.gain.value = 0; sfxWet.connect(verbIn);
    white = noiseBuf(2, false);
    buildMusic();
    applyVolumes(true);
    A.ready = true;
    return true;
  }

  function buildMusic() {
    ['pad', 'sub', 'air', 'bell', 'tension'].forEach((k) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(musicBus); layers[k] = g; });
    padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 900; padFilter.Q.value = 0.4;
    padFilter.connect(layers.pad);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.045;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 240; lfo.connect(lfoAmt); lfoAmt.connect(padFilter.frequency); lfo.start();
    A.chordIdx = 0;
    const v = voicing(key().prog[0]); A.chord = v;
    for (let i = 0; i < 4; i++) {
      const g = ctx.createGain(); g.gain.value = 0.1 - i * 0.012; g.connect(padFilter);
      const oa = ctx.createOscillator(), ob = ctx.createOscillator();
      oa.type = 'sawtooth'; ob.type = 'triangle';
      oa.detune.value = -7 + i * 2; ob.detune.value = 6 - i;
      oa.frequency.value = ob.frequency.value = mtof(v[i]);
      const drift = ctx.createOscillator(); drift.frequency.value = 0.06 + i * 0.027;
      const da = ctx.createGain(); da.gain.value = 0.025; drift.connect(da); da.connect(g.gain); drift.start();
      oa.connect(g); ob.connect(g); oa.start(); ob.start();
      voices.push({ oa, ob });
    }
    sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = mtof(v[0] - 12);
    const sg = ctx.createGain(); sg.gain.value = 0.2; sub.connect(sg); sg.connect(layers.sub); sub.start();

    const air = ctx.createBufferSource(); air.buffer = noiseBuf(5, true); air.loop = true;
    const af = ctx.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 380;
    const ag = ctx.createGain(); ag.gain.value = 0.12; air.connect(af); af.connect(ag); ag.connect(layers.air); air.start();

    const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 520; tf.connect(layers.tension);
    const trem = ctx.createGain(); trem.gain.value = 0.55; trem.connect(tf);
    const tl = ctx.createOscillator(); tl.frequency.value = 0.35;
    const tla = ctx.createGain(); tla.gain.value = 0.4; tl.connect(tla); tla.connect(trem.gain); tl.start();
    [-12, 1, 6].forEach((semi) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(v[0] + semi);
      const g = ctx.createGain(); g.gain.value = 0.05; o.connect(g); g.connect(trem); o.start();
      tension.push({ o, semi });
    });
  }

  function applyChord(t, stagger) {
    const v = voicing(key().prog[A.chordIdx % key().prog.length]);
    A.chord = v;
    voices.forEach((vo, i) => {
      const at = t + i * (stagger || 0), f = mtof(v[i]);
      vo.oa.frequency.setTargetAtTime(f, at, 0.16); vo.ob.frequency.setTargetAtTime(f, at, 0.16);
    });
    sub.frequency.setTargetAtTime(mtof(v[0] - 12), t, 0.3);
    tension.forEach((x) => x.o.frequency.setTargetAtTime(mtof(v[0] + x.semi), t, 0.3));
  }

  function applyScene(tc) {
    if (!ctx) return;
    const s = scene(), now = ctx.currentTime;
    const amb = A.mood.ambush;
    layers.pad.gain.setTargetAtTime(s.pad * (amb ? 0.7 : 1), now, tc);
    layers.sub.gain.setTargetAtTime(s.sub, now, tc);
    layers.air.gain.setTargetAtTime(s.air, now, tc);
    layers.bell.gain.setTargetAtTime(s.bell, now, tc);
    layers.tension.gain.setTargetAtTime(Math.max(s.tension, amb ? 0.85 : 0), now, tc);
    padFilter.frequency.setTargetAtTime(s.cutoff - (amb ? 200 : 0), now, tc);
  }

  function applyVolumes(instant) {
    if (!ctx) return;
    const s = settings(), now = ctx.currentTime, tc = instant ? 0.01 : 0.2;
    const mv = s.sound && s.music ? 0.36 * s.musicVol * s.musicVol : 0;
    const sv = s.sound ? 1.8 * s.sfxVol * s.sfxVol : 0;
    musicBus.gain.setTargetAtTime(mv, now, tc);
    sfxBus.gain.setTargetAtTime(sv, now, tc);
    sfxWet.gain.setTargetAtTime(sv, now, tc);
  }

  // ---------- generative scheduler ----------
  function bellNote(t) {
    const pick = Math.random();
    const f = pick < 0.75 ? cn(Math.floor(rand(0, 4)), 2) : sn(Math.floor(rand(0, 7)) + 1, 3); // chord tones, sometimes a passing scale tone
    const g = rand(0.035, 0.06);
    voice(f, t, rand(2.2, 3.2), { gain: g, fm: 2, idx: 0.6, out: layers.bell, pan: rand(-0.5, 0.5) });
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, s = scene();
    if (nextChordAt < now) nextChordAt = now + s.chordSec;
    if (now + 0.15 >= nextChordAt) {
      A.chordIdx = (A.chordIdx + 1) % key().prog.length;
      applyChord(nextChordAt, 0.55);
      nextChordAt += s.chordSec;
    }
    if (nextBeat < now) nextBeat = now + 0.05;
    while (nextBeat < now + 0.3) {
      if (s.bellP && Math.random() < s.bellP) bellNote(nextBeat + rand(0, 0.04));
      nextBeat += BEAT;
    }
  }
  function startScheduler() { if (!schedTimer) schedTimer = setInterval(tick, 80); }
  function stopScheduler() { clearInterval(schedTimer); schedTimer = null; }

  // ---------- voices for effects ----------
  function route(node, o) {
    let n = node;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; n.connect(p); n = p; }
    n.connect(o.out || sfxBus);
    if (o.wet && !o.out) { const w = ctx.createGain(); w.gain.value = o.wet; n.connect(w); w.connect(sfxWet); }
  }
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  // one note: plain oscillator, or a 2-operator FM bell when o.fm is set
  function voice(f, t, dur, o) {
    o = o || {};
    const a = o.a || 0.004;
    const car = ctx.createOscillator(); car.type = o.type || 'sine';
    car.frequency.setValueAtTime(f, t);
    if (o.to) car.frequency.exponentialRampToValueAtTime(o.to, t + a + dur);
    if (o.detune) car.detune.value = o.detune;
    let mod = null;
    if (o.fm) {
      mod = ctx.createOscillator(); mod.frequency.value = f * o.fm;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * (o.idx || 1), t); mg.gain.exponentialRampToValueAtTime(f * 0.01, t + Math.min(dur, 0.6));
      mod.connect(mg); mg.connect(car.frequency); mod.start(t); mod.stop(t + a + dur + 0.05);
    }
    const g = ctx.createGain(); env(g, t, a, o.gain || 0.1, dur);
    let src = car;
    if (o.lp) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp; car.connect(lp); src = lp; }
    src.connect(g); route(g, o);
    car.start(t); car.stop(t + a + dur + 0.05);
  }
  function noise(t, dur, o) {
    o = o || {};
    const src = ctx.createBufferSource(); src.buffer = white; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + (o.a || 0.003) + dur);
    const g = ctx.createGain(); env(g, t, o.a || 0.003, o.gain || 0.05, dur);
    src.connect(f); f.connect(g); route(g, o);
    src.start(t, Math.random()); src.stop(t + (o.a || 0.003) + dur + 0.05);
  }
  function thump(t, gain) { voice(130, t, 0.45, { to: 40, gain: gain || 0.3 }); noise(t, 0.06, { type: 'lowpass', f: 900, gain: (gain || 0.3) * 0.35 }); }
  function duckMusic(level, hold) {
    if (!duck) return;
    const now = ctx.currentTime;
    duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(level, now, 0.05); duck.gain.setTargetAtTime(1, now + hold, 0.7);
  }

  const SFX = {
    ui(t) { noise(t, 0.02, { f: 2600, q: 1.4, gain: 0.035 }); voice(cn(3, 2), t, 0.05, { type: 'triangle', gain: 0.018, detune: rand(-8, 8) }); },
    select(t, k) { voice(sn((+k || 0) * 2, 2), t, 0.16, { type: 'triangle', gain: 0.05, lp: 3200, wet: 0.25 }); noise(t, 0.015, { f: 3000, q: 2, gain: 0.025 }); },
    chip(t, n) {
      n = Math.max(1, Math.min(3, n || 1));
      for (let i = 0; i < n; i++) {
        const tm = t + i * 0.065;
        noise(tm, 0.03, { f: rand(2800, 3600), q: 6, gain: 0.11, pan: rand(-0.15, 0.15) });
        voice(rand(1750, 1950) + i * 140, tm, 0.045, { type: 'triangle', gain: 0.035 });
        voice(380 + i * 30, tm, 0.06, { gain: 0.05 });
      }
    },
    submit(t) { noise(t, 0.14, { f: 450, to: 2600, q: 1.1, a: 0.1, gain: 0.05 }); },
    win(t, chips) {
      const n = chips >= 2 ? 4 : 3;
      for (let i = 0; i < n; i++) voice(cn(i, 2), t + i * 0.07, 0.9, { fm: 2, idx: 0.5, gain: 0.095, wet: 0.35, pan: -0.3 + i * 0.2 });
    },
    win3(t) {
      for (let i = 0; i < 6; i++) voice(cn(i, 2), t + i * 0.055, 1.1, { fm: 2, idx: 0.6, gain: 0.07, wet: 0.45, pan: -0.45 + i * 0.18 });
      voice(cn(0, 4), t + 0.34, 1.6, { fm: 3, idx: 0.3, gain: 0.035, wet: 0.6 });
      noise(t + 0.05, 0.7, { type: 'highpass', f: 6500, a: 0.15, gain: 0.025, wet: 0.5 });
      voice(cn(0, -1), t, 0.6, { gain: 0.12 });
      duckMusic(0.55, 0.9);
    },
    lose(t) {
      voice(cn(2, 1), t, 0.4, { type: 'triangle', lp: 1300, gain: 0.07, wet: 0.2 });
      voice(cn(1, 1), t + 0.15, 0.55, { type: 'triangle', lp: 1100, gain: 0.065, wet: 0.2 });
    },
    lose3(t) {
      thump(t, 0.2);
      noise(t, 0.45, { type: 'lowpass', f: 650, gain: 0.06 });
      voice(cn(0, -1), t, 1.1, { type: 'sawtooth', lp: 420, gain: 0.07 });
      voice(cn(0, -1) * Math.pow(2, 1 / 12), t + 0.02, 1.1, { type: 'sawtooth', lp: 420, gain: 0.06 });
      voice(cn(2, 1), t + 0.2, 0.7, { type: 'triangle', lp: 900, gain: 0.05, wet: 0.3 });
      duckMusic(0.35, 1.2);
    },
    reveal(t) { voice(cn(2, 2), t, 0.7, { fm: 2, idx: 0.4, gain: 0.05, wet: 0.5 }); voice(cn(3, 2), t + 0.09, 0.9, { fm: 2, idx: 0.4, gain: 0.05, wet: 0.5 }); },
    spawn(t) {
      noise(t, 0.05, { f: 220, to: 1900, q: 2.2, a: 1.0, gain: 0.12 });
      thump(t + 1.02, 0.42);
      const r = A.chord[0];
      [-12, -11, -6].forEach((s, i) => voice(mtof(r + s), t + 1.0, 2.4, { type: 'sawtooth', lp: 520, a: 0.02, gain: 0.06 - i * 0.01 }));
      voice(mtof(r + 30), t + 1.04, 2.2, { fm: 1.41, idx: 1.2, gain: 0.04, wet: 0.7 });
      duckMusic(0.2, 3);
    },
    defeat(t) {
      noise(t, 1.0, { type: 'highpass', f: 5500, a: 0.2, gain: 0.03, wet: 0.6 });
      for (let i = 0; i < 9; i++) voice(cn(i, 1), t + i * 0.055, 1.2, { fm: 2, idx: 0.5, gain: 0.06, wet: 0.45, pan: -0.5 + i * 0.12 });
      for (let i = 0; i < 4; i++) voice(cn(i, 1), t + 0.5, 2.6, { type: 'triangle', a: 0.35, lp: 2400, gain: 0.045, wet: 0.5 });
      voice(cn(0, -1), t + 0.5, 1.4, { gain: 0.1 });
      duckMusic(0.3, 2.4);
    },
    wound(t) { voice(cn(0, 2) * 1.414, t, 0.8, { fm: 1.41, idx: 1.4, gain: 0.06, wet: 0.4 }); noise(t, 0.08, { f: 1800, q: 3, gain: 0.06 }); },
    gauntlet(t) {
      thump(t, 0.2); thump(t + 0.17, 0.15);
      voice(cn(0, 1), t + 0.05, 0.55, { type: 'sawtooth', to: cn(0, 2), lp: 1600, a: 0.12, gain: 0.035, wet: 0.3 });
    },
    pip(t, k) { voice(cn(+k || 0, 2), t, 0.35, { fm: 2, idx: 0.4, gain: 0.05, wet: 0.3 }); },
    start(t) {
      noise(t, 0.12, { f: 300, to: 2200, q: 1, a: 0.45, gain: 0.05 });
      for (let i = 0; i < 4; i++) voice(cn(i, 1), t + 0.42 + i * 0.045, 1.4, { fm: 2, idx: 0.4, gain: 0.055, wet: 0.45, pan: -0.3 + i * 0.2 });
    },
    debrief(t) {
      for (let i = 0; i < 5; i++) voice(cn(i, 1), t + i * 0.12, 1.8, { fm: 2, idx: 0.45, gain: 0.055, wet: 0.5, pan: -0.4 + i * 0.2 });
      voice(cn(0, -1), t, 1.6, { gain: 0.09 });
    },
    drawer(t) { noise(t, 0.16, { f: 900, to: 420, q: 0.9, a: 0.04, gain: 0.035 }); },
    nope(t) { voice(cn(0, 1), t, 0.07, { type: 'square', lp: 1400, gain: 0.03 }); voice(cn(0, 1), t + 0.1, 0.09, { type: 'square', lp: 1200, gain: 0.03 }); },
    chime(t) { voice(cn(0, 2), t, 1.6, { fm: 3.5, idx: 0.8, gain: 0.07, wet: 0.5 }); voice(cn(2, 2), t + 0.25, 1.8, { fm: 3.5, idx: 0.8, gain: 0.06, wet: 0.5 }); },
  };

  // ---------- lifecycle ----------
  function started() {
    if (!ctx || ctx.state !== 'running') return;
    startScheduler();
    if (!A.faded) { A.faded = true; applyScene(1.6); }
  }
  function unlock() {
    if (failed || !settings().sound) return;
    if (!ctx && !build()) return;
    if (ctx.state !== 'running') {
      ctx.resume().then(started, () => {});
      // iOS: playing a buffer inside the gesture finishes the unlock
      try { const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0); } catch (e) { /* ignore */ }
    } else started();
  }
  if (typeof addEventListener === 'function') {
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, unlock, { capture: true, passive: true }));
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) { stopScheduler(); ctx.suspend().catch(() => {}); } else if (settings().sound) ctx.resume().then(started, () => {});
    });
  }

  // ---------- public API ----------
  A.setMood = function (m) {
    const prev = A.mood;
    const next = { scene: m.scene || 'home', course: m.course || prev.course, ambush: !!m.ambush };
    if (next.scene === prev.scene && next.course === prev.course && next.ambush === prev.ambush) return;
    A.mood = next;
    if (!ctx) return;
    if (next.course !== prev.course) { A.chordIdx = 0; applyChord(ctx.currentTime, 0.35); nextChordAt = ctx.currentTime + scene().chordSec; }
    if (A.faded) applyScene(next.scene === 'solve' || next.scene === 'boss' ? 1.2 : 0.8);
  };
  A.apply = function () {
    const s = settings();
    if (!s.sound) { if (ctx && ctx.state === 'running') { applyVolumes(); setTimeout(() => { if (!settings().sound && ctx.state === 'running') { stopScheduler(); ctx.suspend().catch(() => {}); } }, 400); } return; }
    if (!ctx) { unlock(); return; }
    applyVolumes();
    if (ctx.state !== 'running') ctx.resume().then(started, () => {});
  };
  A.level = function () {
    if (!ctx || ctx.state !== 'running') return 0;
    analyser.getFloatTimeDomainData(tdata);
    let s = 0;
    for (let i = 0; i < tdata.length; i += 2) s += tdata[i] * tdata[i];
    return Math.sqrt(s / (tdata.length / 2));
  };
  A.debug = function () { return { state: ctx ? ctx.state : 'none', mood: A.mood, chord: A.chord.slice(), rms: A.level(), music: musicBus ? musicBus.gain.value : 0, sfx: sfxBus ? sfxBus.gain.value : 0 }; };

  M.sfx = function (name, arg) {
    const s = settings();
    if (!s.sound || failed) return;
    try {
      if (!ctx) unlock();
      if (!ctx) return;
      if (ctx.state !== 'running') ctx.resume().then(started, () => {});
      const f = SFX[name];
      if (f) f(ctx.currentTime + 0.01, arg);
      if (M.scopeKick) M.scopeKick(name);
    } catch (e) { /* audio unavailable */ }
  };
})(typeof window !== 'undefined' ? window : globalThis);
