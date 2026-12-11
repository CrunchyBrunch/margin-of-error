/* Margin of Error — effects: procedural sigils, particle bursts, audio-reactive oscilloscope backdrop. (Sound lives in audio.js.) */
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

  // ---------- Juice: particle bursts and screen flashes (DOM, short-lived, skipped when motion is off) ----------
  function motionOn() { const S = M.state && M.state(); return !(S && S.settings && S.settings.motion === false) && !(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  M.motionOn = motionOn;
  M.burst = function (x, y, o) {
    if (!motionOn()) return;
    o = o || {};
    const n = o.n || 14, layer = document.createElement('div');
    layer.className = 'burst'; layer.style.left = (x + (G.scrollX || 0)) + 'px'; layer.style.top = (y + (G.scrollY || 0)) + 'px'; // page coords: sparks scroll with content
    let h = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = (o.spread || 70) * (0.55 + Math.random() * 0.6);
      const c = (o.colors || ['var(--amber)'])[i % (o.colors || ['x']).length];
      h += '<i style="--dx:' + (Math.cos(a) * d).toFixed(1) + 'px;--dy:' + (Math.sin(a) * d).toFixed(1) + 'px;--s:' + (0.6 + Math.random() * 0.9).toFixed(2) + ';background:' + c + ';animation-delay:' + Math.round(Math.random() * 60) + 'ms"></i>';
    }
    if (o.ring) h += '<b style="border-color:' + (o.colors || ['var(--amber)'])[0] + '"></b>';
    layer.innerHTML = h;
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 1100);
  };
  M.flash = function (cls) {
    if (!motionOn()) return;
    const f = document.createElement('div'); f.className = 'flash ' + (cls || '');
    document.body.appendChild(f); setTimeout(() => f.remove(), 700);
  };

  // ---------- Oscilloscope backdrop ----------
  M.startScope = function (canvas) {
    const g = canvas.getContext('2d');
    let w, h, t = 0, last = 0, running = true, kick = 0, lvl = 0;
    const KICK = { win: 0.6, win3: 1.4, lose: 0.4, lose3: 1.6, spawn: 2.2, defeat: 2, start: 0.8, debrief: 0.9, gauntlet: 1, wound: 0.8, chip: 0.25, reveal: 0.3 };
    M.scopeKick = function (name) { kick = Math.min(3, kick + (KICK[name] || 0)); };
    function resize() { const dpr = Math.min(2, G.devicePixelRatio || 1); w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr; canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px'; }
    resize(); addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(frame); });
    function frame(now) {
      if (!running) return;
      // While a problem is on screen the trace nearly freezes: peripheral motion competes for attention
      // (same reason the music drops its melody). It also saves battery.
      const calm = M.scopeCalm || !M.motionOn();
      if (now - last < (calm ? 250 : 40)) { requestAnimationFrame(frame); return; }
      last = now; t += calm ? 0.0025 : 0.012;
      const raw = M.audio ? M.audio.level() : 0;
      lvl += (raw - lvl) * 0.25; kick *= 0.9;
      const gainA = 0.85 + Math.min(2.2, lvl * 16) + kick;
      const hue = document.body.style.getPropertyValue('--hue') || 172;
      g.clearRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        const amp = h * (0.035 + k * 0.018) * gainA, y0 = h * (0.62 + k * 0.1), f = 0.004 + k * 0.0021;
        for (let x = 0; x <= w; x += 6) {
          const env = Math.exp(-Math.pow((x / w - 0.5 - 0.25 * Math.sin(t * 0.3 + k)) * 2.2, 2));
          const y = y0 + amp * env * Math.sin(x * f + t * (1.6 + k * 0.7)) * Math.cos(x * f * 0.31 - t * 0.5);
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.strokeStyle = 'hsla(' + hue + ',80%,60%,' + Math.min(0.42, (0.16 - k * 0.04) * (1 + kick * 0.5)) + ')';
        g.lineWidth = (2 - k * 0.5) * (G.devicePixelRatio || 1);
        g.stroke();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
})(typeof window !== 'undefined' ? window : globalThis);
