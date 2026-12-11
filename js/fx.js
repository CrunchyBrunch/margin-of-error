/* Margin of Error — effects: procedural sigils, WebAudio sfx, oscilloscope backdrop. */
(function (G) {
  'use strict';
  const M = G.MOE;

  // ---------- Sigils: each nemesis gets a deterministic glyph from its name ----------
  M.sigil = function (key, size, opts) {
    opts = opts || {};
    const rng = M.makeRng(M.hashStr(key));
    const n = rng.pick([3, 4, 5, 6, 7]);
    const c = opts.dead ? '#6f8094' : opts.color || '#ff3d68';
    const c2 = opts.dead ? '#3a4656' : '#ffd1da';
    const R = 44;
    let g = '';
    g += '<circle cx="50" cy="50" r="' + R + '" fill="none" stroke="' + c + '" stroke-width="1.6" opacity=".9"/>';
    if (rng.chance(0.6)) g += '<circle cx="50" cy="50" r="' + (R - 5) + '" fill="none" stroke="' + c + '" stroke-width=".8" stroke-dasharray="' + rng.int(2, 6) + ' ' + rng.int(2, 5) + '" opacity=".7"/>';
    const skip = rng.pick([1, 2, 2, 3]);
    const pts = [];
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; pts.push([50 + (R - 2) * Math.cos(a), 50 + (R - 2) * Math.sin(a)]); }
    let d = '';
    for (let i = 0, k = 0; i <= n; i++, k = (k + skip) % n) d += (i ? 'L' : 'M') + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1);
    g += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round"/>';
    const arms = rng.int(1, 3);
    for (let j = 0; j < arms; j++) {
      const r1 = rng.int(10, 24), r2 = rng.int(26, 40), off = rng.next() * Math.PI;
      for (let i = 0; i < n; i++) {
        const a = off + (i * 2 * Math.PI) / n;
        g += '<line x1="' + (50 + r1 * Math.cos(a)).toFixed(1) + '" y1="' + (50 + r1 * Math.sin(a)).toFixed(1) + '" x2="' + (50 + r2 * Math.cos(a)).toFixed(1) + '" y2="' + (50 + r2 * Math.sin(a)).toFixed(1) + '" stroke="' + c + '" stroke-width="1.2"/>';
        if (rng.chance(0.5)) g += '<circle cx="' + (50 + r2 * Math.cos(a)).toFixed(1) + '" cy="' + (50 + r2 * Math.sin(a)).toFixed(1) + '" r="1.8" fill="' + c2 + '"/>';
      }
    }
    // the eye
    const er = rng.int(6, 10);
    g += '<ellipse cx="50" cy="50" rx="' + (er + 6) + '" ry="' + er + '" fill="#0a0006" stroke="' + c + '" stroke-width="1.6"/>';
    g += '<circle cx="50" cy="50" r="' + (er - 3) + '" fill="' + c2 + '"/><circle cx="50" cy="50" r="' + Math.max(1.5, er - 6) + '" fill="#0a0006"/>';
    return '<svg class="sigil" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true"><g class="' + (opts.dead ? '' : 'glow') + '">' + g + '</g></svg>';
  };

  // ---------- Audio ----------
  let ctx = null;
  function ac() { if (!ctx) { const A = G.AudioContext || G.webkitAudioContext; if (A) ctx = new A(); } return ctx; }
  function tone(freq, t0, dur, type, gain, glideTo) {
    const a = ac(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, a.currentTime + t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, a.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, a.currentTime + t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + dur + 0.05);
  }
  M.sfx = function (name) {
    const S = M.state(); if (!S || !S.settings.sound) return;
    try {
      const a = ac(); if (a && a.state === 'suspended') a.resume();
      switch (name) {
        case 'chip': tone(1400, 0, 0.05, 'triangle', 0.08); tone(2100, 0.03, 0.06, 'triangle', 0.05); break;
        case 'win': tone(523, 0, 0.12, 'triangle', 0.1); tone(784, 0.08, 0.18, 'triangle', 0.1); tone(1047, 0.16, 0.3, 'sine', 0.08); break;
        case 'lose': tone(196, 0, 0.35, 'sawtooth', 0.06, 98); tone(147, 0.05, 0.4, 'sine', 0.08); break;
        case 'spawn': [0, 0.06, 0.12].forEach((t, i) => tone([110, 116.5, 164.8][i], t, 1.2, 'sawtooth', 0.045)); tone(55, 0, 1.4, 'sine', 0.12); break;
        case 'defeat': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, 0.35, 'triangle', 0.08)); break;
        case 'wound': tone(330, 0, 0.15, 'square', 0.05); tone(247, 0.1, 0.25, 'square', 0.04); break;
        case 'tick': tone(880, 0, 0.03, 'square', 0.03); break;
        case 'reveal': tone(660, 0, 0.12, 'sine', 0.06, 990); break;
      }
    } catch (e) { /* audio unavailable */ }
  };

  // ---------- Oscilloscope backdrop ----------
  M.startScope = function (canvas) {
    const g = canvas.getContext('2d');
    let w, h, t = 0, last = 0, running = true;
    function resize() { const dpr = Math.min(2, G.devicePixelRatio || 1); w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr; canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px'; }
    resize(); addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(frame); });
    function frame(now) {
      if (!running) return;
      if (now - last < 40) { requestAnimationFrame(frame); return; }
      last = now; t += 0.012;
      const hue = getComputedStyle(document.body).getPropertyValue('--hue') || 172;
      g.clearRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        const amp = h * (0.035 + k * 0.018), y0 = h * (0.62 + k * 0.1), f = 0.004 + k * 0.0021;
        for (let x = 0; x <= w; x += 6) {
          const env = Math.exp(-Math.pow((x / w - 0.5 - 0.25 * Math.sin(t * 0.3 + k)) * 2.2, 2));
          const y = y0 + amp * env * Math.sin(x * f + t * (1.6 + k * 0.7)) * Math.cos(x * f * 0.31 - t * 0.5);
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.strokeStyle = 'hsla(' + hue + ',80%,60%,' + (0.16 - k * 0.04) + ')';
        g.lineWidth = (2 - k * 0.5) * (G.devicePixelRatio || 1);
        g.stroke();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(typeof window !== 'undefined' ? window : globalThis);
