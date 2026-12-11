/* AE 309 — Architectural Acoustics. Final: Mon 12/14 10:10, 102 Forum.
   Sources: "AE309 Final Exam Info Fall 2026.pdf", "AE 309 Fa26 Review Qs_FINAL EXAM.pdf",
   "Formula Sheets for Final Exam+Comments.pdf", Topic 1/3/4/5a/6 NOTES_ALL. Only listed concepts appear. */
(function (G) {
  'use strict';
  const M = G.MOE;
  const { sig, plain, esc, log10, dbsum } = M;

  // ---------- constants from the course formula sheet ----------
  const PREF = 20e-6, WREF = 1e-12;
  const AW = { 31.5: -39.4, 63: -26.2, 125: -16.1, 250: -8.6, 500: -3.2, 1000: 0, 2000: 1.2, 4000: 1.0, 8000: -1.1 };
  const AIR = { IP: { 500: 1.83e-4, 1000: 3.26e-4, 2000: 7.86e-4, 4000: 2.56e-3 }, SI: { 500: 6.00e-4, 1000: 1.07e-3, 2000: 2.58e-3, 4000: 8.40e-3 } };
  const B = { IP: 0.049, SI: 0.16 };
  const STC_BANDS = [125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000];
  const STC_OFF = [-16, -13, -10, -7, -4, -1, 0, 1, 2, 3, 4, 4, 4, 4, 4, 4];
  const IIC_BANDS = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150];
  const IIC_OFF = [2, 2, 2, 2, 2, 2, 1, 0, -1, -2, -3, -6, -9, -12, -15, -18];
  const OCT = [63, 125, 250, 500, 1000, 2000, 4000, 8000];
  const NC = { 15: [47, 36, 29, 22, 17, 14, 12, 11], 20: [51, 40, 33, 26, 22, 19, 17, 16], 25: [54, 44, 37, 31, 27, 24, 22, 21], 30: [57, 48, 41, 35, 31, 29, 28, 27], 35: [60, 52, 45, 40, 36, 34, 33, 32], 40: [64, 56, 50, 45, 41, 39, 38, 37], 45: [67, 60, 54, 49, 46, 44, 43, 42], 50: [71, 64, 58, 54, 51, 49, 48, 47], 55: [74, 67, 62, 58, 56, 54, 53, 52], 60: [77, 71, 67, 63, 61, 59, 58, 57], 65: [80, 75, 71, 68, 66, 64, 63, 62], 70: [83, 79, 75, 72, 71, 70, 69, 68] };
  const NC_KEYS = Object.keys(NC).map(Number);

  // ---------- units ----------
  const U = { Lp: 'dB re: 20 µPa', Lw: 'dB re: 10⁻¹² W', dB: 'dB', dBA: 'dBA re: 20 µPa', Pa: 'Pa', W: 'W', m: 'm', ft: 'ft', Hz: 'Hz', s: 's', ms: 'ms', mps: 'm/s', fps: 'ft/s', none: '(dimensionless)', sab: 'sabins (ft²)', msab: 'metric sabins (m²)', ft3: 'ft³', ft2: 'ft²', m3: 'm³', m2: 'm²', kgm2: 'kg/m²' };
  const units = (correct, pool) => ({ correct, options: Array.from(new Set([correct, ...pool])) });
  const LEVELS = [U.Lp, U.Lw, U.dB, U.Pa, U.W];
  const eq = (...lines) => '<div class="eq">' + lines.join('<br>') + '</div>';
  const num = (o) => Object.assign({ kind: 'num', sig: true, tol: { rel: 0.01 } }, o);
  const dbStep = (o) => Object.assign({ kind: 'num', db: true }, o);
  const fmtHz = (f) => (f >= 1000 ? (f / 1000) + ' kHz' : f + ' Hz');
  const cOf = (T) => 20.04 * Math.sqrt(T + 273.16);
  const cOfF = (T) => 49.03 * Math.sqrt(T + 459.67);
  const flower = (fc, a) => fc / Math.pow(2, 1 / (2 * a));
  const fupper = (fc, a) => fc * Math.pow(2, 1 / (2 * a));

  // ---------- concept helper ----------
  function concept(prompt, ideas, model, extra) {
    return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'text', ideas, model }], solution: '<p>' + model + '</p>' }, extra || {});
  }
  function choice(prompt, options, answer, why, extra) {
    return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'choice', options, answer, traps: (extra && extra.traps) || [] }], solution: '<p>' + why + '</p>' }, extra || {});
  }
  function pickConcept(rng, bank) { const i = Math.floor(rng.next() * bank.length); const it = bank[i](); it.surface = it.surface || 'c' + i; return it; }

  // ---------- SVG charts ----------
  function chartFrame(w, h, inner) { return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img">' + inner + '</svg>'; }
  function stcSvg(tl, N, opts) {
    opts = opts || {};
    const W = 560, H = 260, L = 44, R = 12, T = 14, Bm = 36;
    const lo = Math.floor((Math.min(...tl, N - 16) - 4) / 5) * 5, hi = Math.ceil((Math.max(...tl, N + 4) + 4) / 5) * 5;
    const x = (i) => L + (i * (W - L - R)) / (STC_BANDS.length - 1);
    const y = (v) => T + ((hi - v) * (H - T - Bm)) / (hi - lo);
    let g = '';
    for (let v = lo; v <= hi; v += 5) g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    STC_BANDS.forEach((f, i) => { g += '<text class="ax" x="' + x(i) + '" y="' + (H - Bm + 16) + '" text-anchor="middle">' + (f >= 1000 ? f / 1000 + 'k' : f) + '</text>'; });
    if (N != null && !opts.hideContour) {
      const pts = STC_BANDS.map((f, i) => x(i) + ',' + y(N + STC_OFF[i])).join(' ');
      g += '<polyline class="contour" points="' + pts + '"/><text class="ctag" x="' + (W - R - 4) + '" y="' + (y(N + 4) - 6) + '" text-anchor="end">STC-' + N + '</text>';
    }
    const dp = tl.map((v, i) => x(i) + ',' + y(v)).join(' ');
    g += '<polyline class="data" points="' + dp + '"/>' + tl.map((v, i) => '<circle class="dot" cx="' + x(i) + '" cy="' + y(v) + '" r="3.2"/>').join('');
    g += '<text class="ax lab" x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle">1/3-octave band (Hz)</text><text class="ax lab" transform="translate(11,' + (H / 2) + ') rotate(-90)" text-anchor="middle">TL (dB)</text>';
    return chartFrame(W, H, g);
  }
  function ncSvg(levels) {
    const W = 560, H = 300, L = 44, R = 46, T = 12, Bm = 34, lo = 10, hi = 90;
    const x = (i) => L + (i * (W - L - R)) / 7;
    const y = (v) => T + ((hi - v) * (H - T - Bm)) / (hi - lo);
    let g = '';
    for (let v = lo; v <= hi; v += 10) g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    OCT.forEach((f, i) => { g += '<text class="ax" x="' + x(i) + '" y="' + (H - Bm + 16) + '" text-anchor="middle">' + (f >= 1000 ? f / 1000 + 'k' : f) + '</text>'; });
    NC_KEYS.forEach((k) => { g += '<polyline class="nc" points="' + NC[k].map((v, i) => x(i) + ',' + y(v)).join(' ') + '"/><text class="nctag" x="' + (W - R + 4) + '" y="' + (y(NC[k][7]) + 3) + '">NC-' + k + '</text>'; });
    if (levels) g += '<polyline class="data" points="' + levels.map((v, i) => x(i) + ',' + y(v)).join(' ') + '"/>' + levels.map((v, i) => '<circle class="dot" cx="' + x(i) + '" cy="' + y(v) + '" r="3.4"/>').join('');
    g += '<text class="ax lab" x="' + (W / 2) + '" y="' + (H - 3) + '" text-anchor="middle">Octave band (Hz)</text><text class="ax lab" transform="translate(11,' + (H / 2) + ') rotate(-90)" text-anchor="middle">Lp (dB re: 20 µPa)</text>';
    return chartFrame(W, H, g);
  }
  // design RT lines (x: thousand m³, y: s) read from the formula-sheet chart, log-x
  const RTLINES = {
    'speech auditorium': [[0.14, 0.47], [20, 1.0]],
    'opera theater': [[1.0, 1.0], [20, 1.5]],
    'concert hall for light music': [[2.0, 1.4], [30, 1.87]],
    'concert hall for orchestral music': [[5.0, 1.8], [30, 2.12]],
    'church (music)': [[1.3, 2.0], [10, 2.5]],
  };
  function rtTarget(use, Vk) {
    const [[x1, y1], [x2, y2]] = RTLINES[use];
    const f = (Math.log10(Vk) - Math.log10(x1)) / (Math.log10(x2) - Math.log10(x1));
    return y1 + f * (y2 - y1);
  }
  function rtSvg() {
    const W = 560, H = 280, L = 40, R = 12, T = 26, Bm = 34;
    const xmin = Math.log10(0.1), xmax = Math.log10(30);
    const x = (v) => L + ((Math.log10(v) - xmin) * (W - L - R)) / (xmax - xmin);
    const y = (s) => T + ((3.0 - s) * (H - T - Bm)) / 3.0;
    let g = '';
    for (let s = 0; s <= 3.0001; s += 0.5) g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(s) + '" y2="' + y(s) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (y(s) + 4) + '" text-anchor="end">' + s.toFixed(1) + '</text>';
    for (let s = 0.1; s <= 3.0001; s += 0.1) if (Math.abs(s * 2 - Math.round(s * 2)) > 0.01) g += '<line class="grid minor" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(s) + '" y2="' + y(s) + '"/>';
    [0.1, 0.2, 0.3, 0.4, 0.5, 1, 2, 3, 4, 5, 10, 20, 30].forEach((v) => { g += '<line class="grid" x1="' + x(v) + '" x2="' + x(v) + '" y1="' + T + '" y2="' + (H - Bm) + '"/><text class="ax" x="' + x(v) + '" y="' + (H - Bm + 14) + '" text-anchor="middle">' + v + '</text>'; });
    [3.5, 7, 14, 35, 70, 140, 350, 700].forEach((kft) => { const v = kft / 35.315; g += '<text class="ax top" x="' + x(v) + '" y="' + (T - 8) + '" text-anchor="middle">' + kft + '</text>'; });
    Object.entries(RTLINES).forEach(([name, [[x1, y1], [x2, y2]]]) => { g += '<line class="rtline" x1="' + x(x1) + '" y1="' + y(y1) + '" x2="' + x(x2) + '" y2="' + y(y2) + '"/><text class="rttag" x="' + ((x(x1) + x(x2)) / 2) + '" y="' + (((y(y1) + y(y2)) / 2) - 6) + '" text-anchor="middle">' + name + '</text>'; });
    g += '<text class="ax lab" x="' + (W / 2) + '" y="' + (H - 3) + '" text-anchor="middle">Room volume (thousand m³) — top axis: thousand ft³</text><text class="ax lab" transform="translate(10,' + (H / 2) + ') rotate(-90)" text-anchor="middle">Design RT500/1k (s)</text>';
    return chartFrame(W, H, g);
  }

  // ---------- STC / NC math ----------
  function stcDef(tl, N) { const d = tl.map((v, i) => Math.max(0, N + STC_OFF[i] - v)); return { d, sum: d.reduce((a, b) => a + b, 0), max: Math.max(...d) }; }
  function stcOf(tl) { for (let N = 90; N >= 0; N--) { const r = stcDef(tl, N); if (r.sum <= 32 && r.max <= 8) return N; } return 0; }
  function ncOfBand(L, i) {
    if (L <= NC[15][i]) return 15 - 0; // below lowest curve
    for (let k = 0; k < NC_KEYS.length - 1; k++) {
      const a = NC[NC_KEYS[k]][i], b = NC[NC_KEYS[k + 1]][i];
      if (L >= a && L <= b) return NC_KEYS[k] + (5 * (L - a)) / (b - a);
    }
    return 70 + (5 * (L - NC[70][i])) / 4;
  }
  function ncOf(levels) { const r = levels.map((L, i) => ncOfBand(L, i)); const max = Math.max(...r); return { per: r, nc: max, band: r.indexOf(max) }; }

  // ---------- misconceptions (nemeses) ----------
  const misconceptions = {
    ten_log: { name: 'The Ten-Log Phantom', tell: 'Uses 10 log on a pressure ratio (or 20 log on a power ratio).', fix: 'Pressure is squared inside the log: Lp = 10 log(p²/p_ref²) = 20 log(p/p_ref). Power and τ are not squared: 10 log.', kcs: ['ae309.t1_lp', 'ae309.t1_lw', 'ae309.t5_tltau'] },
    no_ref: { name: 'The Unanchored', tell: 'Drops or garbles the reference value (20 µPa, 10⁻¹² W).', fix: 'A level is always a ratio to a reference: p_ref = 20 µPa = 20 × 10⁻⁶ Pa, W_ref = 10⁻¹² W.', kcs: ['ae309.t1_lp', 'ae309.t1_lw'] },
    arith_db: { name: 'The Adding Machine', tell: 'Adds or averages decibels arithmetically.', fix: 'Convert to energy, sum, convert back: L = 10 log Σ 10^(Li/10). Two equal sources give +3 dB, not ×2.', kcs: ['ae309.t1_dbadd', 'ae309.t5_bnl'] },
    six_three: { name: 'The Doubling Doppelgänger', tell: 'Swaps the +3 / +6 / −6 dB rules.', fix: 'Doubling identical sources (energy): +3 dB. Doubling distance in free field (inverse square, pressure): −6 dB. Doubling mass or frequency (mass law, 20 log): +6 dB.', kcs: ['ae309.t1_rules', 'ae309.t1_dbadd', 'ae309.t5_mass'] },
    dist_10log: { name: 'The Inverse-Square Ghost', tell: 'Uses 10 log or the inverted ratio for distance attenuation.', fix: 'Free field, far field: L₂ = L₁ − 20 log(D₂/D₁). Farther → quieter.', kcs: ['ae309.t1_dist', 'ae309.t1_rules', 'ae309.t1_lwlp'] },
    center_seeker: { name: 'The Center-Seeker', tell: 'Uses the band center frequency for the longest wavelength.', fix: 'The longest wavelength measured belongs to the LOWER limit of the lowest band: f_lower = f_c / 2^(1/2a).', kcs: ['ae309.t1_dist', 'ae309.t1_octave'] },
    wrong_a: { name: 'The Wrong Octave', tell: 'Mixes a = 1 and a = 3, or uses 2^(1/a) instead of 2^(1/2a).', fix: 'a = 1 for whole octaves, a = 3 for one-third octaves; the factor is 2^(1/2a) each side of f_c.', kcs: ['ae309.t1_octave', 'ae309.t1_dist'] },
    cold_reader: { name: 'The Cold Reader', tell: 'Ignores temperature or forgets +273.16 in the speed of sound.', fix: 'c = 20.04 √(T + 273.16) m/s with T in °C (or 49.03 √(T + 459.67) ft/s with T in °F).', kcs: ['ae309.t1_wave', 'ae309.t1_dist'] },
    inverter: { name: 'The Inverter', tell: 'Writes λ = f/c or T = f.', fix: 'λ = c/f and T = 1/f. Higher frequency → shorter wavelength.', kcs: ['ae309.t1_wave', 'ae309.t2_reflect'] },
    eleven_less: { name: 'The Eleven-Less', tell: 'Drops the +11 or uses 10 log D in Lw = Lp + 20 log Ds + 11.', fix: 'Free field, point source, metric: Lw = Lp + 20 log₁₀(Ds) + 11, Ds in metres.', kcs: ['ae309.t1_lwlp'] },
    sabine_siren: { name: 'The Sabine Siren', tell: 'Uses Sabine when ᾱ > 0.2.', fix: 'Sabine is best for ᾱ < 0.2; Norris–Eyring for ᾱ > 0.2.', kcs: ['ae309.t4_rt'] },
    eyring_ghost: { name: 'The Eyring Ghost', tell: 'Uses Norris–Eyring when ᾱ < 0.2.', fix: 'For ᾱ < 0.2 use Sabine: RT = BV / (S·ᾱ + 4a_aV).', kcs: ['ae309.t4_rt'] },
    air_thief: { name: 'The Air Thief', tell: 'Drops the 4a_aV air-absorption term.', fix: 'At 500 Hz and above, add 4a_aV in the denominator (a_a from the formula-sheet table, matching units and band).', kcs: ['ae309.t4_rt', 'ae309.t4_atotal'] },
    even_handed: { name: 'The Even-Handed', tell: 'Takes a simple average of α instead of an area-weighted one.', fix: 'ᾱ = Σ αᵢSᵢ / Σ Sᵢ. A material that covers more area counts more.', kcs: ['ae309.t3_abar', 'ae309.t4_rt'] },
    six_band: { name: 'The Six-Band Sage', tell: 'Puts 125 Hz or 4 kHz into the NRC, or forgets to round to 0.05.', fix: 'NRC = mean of α at 250, 500, 1k, 2k Hz, rounded to the nearest 0.05.', kcs: ['ae309.t3_nrc'] },
    area_averager: { name: 'The Area Averager', tell: 'Averages TL values instead of transmission coefficients.', fix: 'Convert each TL to τ = 10^(−TL/10), area-weight τ, then TL = 10 log(ΣS / ΣτS). The weak element dominates.', kcs: ['ae309.t5_comp'] },
    nr_impostor: { name: 'The NR Impostor', tell: 'Treats NR as TL, or flips the 10 log(S_W/A_RR) correction.', fix: 'TL = NR + 10 log(S_W / A_RR). NR depends on the receiving room; TL is a property of the partition.', kcs: ['ae309.t5_meas'] },
    sign_flip: { name: 'The Mirror', tell: 'Flips a sign: τ = 10^(+TL/10), or subtracts the A-weighting correction instead of adding it.', fix: 'τ is between 0 and 1, so τ = 10^(−TL/10). TL = 10 log(1/τ) is positive. A-weighting: ADD the signed table value, L_A = L + A (e.g. 125 Hz: L − 16.1).', kcs: ['ae309.t5_tltau', 'ae309.t1_dbadd'] },
    half_mass: { name: 'The Half-Mass', tell: 'Expects +3 dB per doubling of mass (10 log).', fix: 'Mass law has 20 log m_s: doubling mass, thickness or frequency gives +6 dB.', kcs: ['ae309.t5_mass'] },
    surplus_counter: { name: 'The Surplus Counter', tell: 'Counts surpluses as credits, or forgets the 8 dB single-deficiency rule.', fix: 'Only points BELOW the contour count. Sum ≤ 32 dB AND no single deficiency > 8 dB. STC = contour value at 500 Hz.', kcs: ['ae309.t5_stc'] },
    one_band_oracle: { name: 'The One-Band Oracle', tell: 'Reads NC from one band (often 1 kHz) or from the loudest dB value.', fix: 'Plot all bands; NC = the highest curve any point reaches (tangent method), interpolating between 5-dB curves.', kcs: ['ae309.t6_nc'] },
    stc_twin: { name: 'The STC Twin', tell: 'Reads IIC like STC (contour value at 500 Hz) or ignores the contour shape.', fix: 'IIC = 110 − (IIC contour value at 500 Hz). The IIC contour is the STC contour inverted.', kcs: ['ae309.t7_iic'] },
    wrong_b: { name: 'The Unit Smuggler', tell: 'Mixes metric and imperial constants (B = 0.16 vs 0.049, a_a tables).', fix: 'B = 0.049 with ft, B = 0.16 with m. Air constants must come from the matching row.', kcs: ['ae309.t4_rt', 'ae309.t5_meas'] },
  };

  // ======================= KC generators =======================
  const kcs = [];
  const add = (k) => kcs.push(k);

  // ---- Topic 1 ----
  add({ id: 'ae309.t1_wave', topic: 'T1', name: 'Wavelength, frequency, period', weight: 1.2, cat: 'S', family: 'wave', gen(rng) {
    const s = rng.pick(['f2l_ntp', 'temp', 'l2f_ft', 'period']);
    if (s === 'f2l_ntp') {
      const f = rng.pick([63, 125, 250, 500, 1000, 2000, 4000, 160, 315, 800]);
      const lam = 343 / f;
      return { surface: s, prompt: 'A pure tone at <b>' + fmtHz(f) + '</b> propagates in air at NTP (c = 343 m/s). What is its wavelength?',
        triage: { q: 'Which relation links λ, c and f?', a: 'λ = c / f (c is a property of the medium).' },
        steps: [num({ label: 'λ', answer: lam, units: units(U.m, [U.ft, U.Hz, U.s]), traps: [{ id: 'inverter', value: f / 343 }] })],
        solution: eq('λ = c / f = 343 / ' + f + ' = <b>' + plain(lam, 3) + ' m</b>') };
    }
    if (s === 'temp') {
      const T = rng.int(-10, 35), f = rng.pick([125, 250, 500, 1000, 2000]);
      const c = cOf(T), lam = c / f;
      return { surface: s, prompt: 'Air temperature is <b>' + T + ' °C</b>. Find the wavelength of a <b>' + fmtHz(f) + '</b> tone.',
        triage: { q: 'What two relations do you need?', a: 'c = 20.04 √(T + 273.16) m/s, then λ = c/f.' },
        steps: [num({ label: 'c', answer: c, units: units(U.mps, [U.fps, U.Hz, U.m]), traps: [{ id: 'cold_reader', value: 20.04 * Math.sqrt(Math.abs(T) || 1) }] }),
          num({ label: 'λ', answer: lam, units: units(U.m, [U.ft, U.s, U.Hz]), traps: [{ id: 'cold_reader', value: 343 / f }, { id: 'inverter', value: f / c }] })],
        solution: eq('c = 20.04 √(T + 273.16) = 20.04 √(' + T + ' + 273.16) = ' + plain(c, 4) + ' m/s', 'λ = c / f = ' + plain(c, 4) + ' / ' + f + ' = <b>' + plain(lam, 3) + ' m</b>') };
    }
    if (s === 'l2f_ft') {
      const lam = rng.pick([0.5, 1.0, 2.0, 4.5, 9.0, 0.25, 1.5, 3.0]);
      const f = 1125 / lam;
      return { surface: s, prompt: 'A sound wave in room-temperature air (c = 1125 ft/s) has a wavelength of <b>' + lam.toFixed(2) + ' ft</b>. What is its frequency?',
        steps: [num({ label: 'f', answer: f, units: units(U.Hz, [U.s, U.ft, U.fps]), traps: [{ id: 'inverter', value: lam / 1125 }] })],
        solution: eq('f = c / λ = 1125 / ' + lam.toFixed(2) + ' = <b>' + plain(f, 3) + ' Hz</b>') };
    }
    const f = rng.pick([50, 125, 250, 400, 500, 800, 1000, 2000]);
    return { surface: s, prompt: 'What is the period of a <b>' + fmtHz(f) + '</b> pure tone? Give it in milliseconds.',
      steps: [num({ label: 'T', answer: 1000 / f, units: units(U.ms, [U.s, U.Hz, U.m]), traps: [{ id: 'inverter', value: f }] })],
      solution: eq('T = 1 / f = 1 / ' + f + ' s = <b>' + plain(1000 / f, 3) + ' ms</b>') };
  } });

  add({ id: 'ae309.t1_octave', topic: 'T1', name: 'Octave & 1/3-octave band limits', weight: 1.2, cat: 'S', family: 'band', gen(rng) {
    const third = rng.chance(0.55);
    const a = third ? 3 : 1;
    const fc = third ? rng.pick([63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 2000]) : rng.pick([63, 125, 250, 500, 1000, 2000, 4000]);
    const lo = flower(fc, a), hi = fupper(fc, a), aw = third ? 1 : 3;
    return { surface: third ? 'third' : 'octave', cat: 'S',
      prompt: 'Find the lower limit, upper limit and bandwidth of the <b>' + fmtHz(fc) + ' ' + (third ? 'one-third octave' : 'whole octave') + '</b> band.',
      triage: { q: 'What is a for this band, and what is the factor?', a: 'a = ' + a + '; f_lower = f_c / 2^(1/2a), f_upper = f_c · 2^(1/2a).' },
      steps: [
        num({ label: 'f_lower', answer: lo, units: units(U.Hz, [U.s, U.m]), traps: [{ id: 'wrong_a', value: flower(fc, aw) }, { id: 'wrong_a', value: fc / Math.pow(2, 1 / a) }] }),
        num({ label: 'f_upper', answer: hi, units: units(U.Hz, [U.s, U.m]), traps: [{ id: 'wrong_a', value: fupper(fc, aw) }, { id: 'wrong_a', value: fc * Math.pow(2, 1 / a) }] }),
        num({ label: 'Bandwidth', answer: hi - lo, tol: { rel: 0.02 }, units: units(U.Hz, [U.s, U.m]), traps: [{ id: 'wrong_a', value: fupper(fc, aw) - flower(fc, aw) }] }),
      ],
      solution: eq('a = ' + a + ' (' + (third ? 'one-third' : 'whole') + ' octave)', 'f_lower = f_c / 2^(1/2a) = ' + fc + ' / 2^(1/' + 2 * a + ') = <b>' + plain(lo, 3) + ' Hz</b>', 'f_upper = f_c · 2^(1/2a) = ' + fc + ' · 2^(1/' + 2 * a + ') = <b>' + plain(hi, 3) + ' Hz</b>', 'Δf = f_upper − f_lower = <b>' + plain(hi - lo, 3) + ' Hz</b>') + '<p class="aside">Bandwidth grows with center frequency (constant-percentage bands).</p>' };
  } });

  add({ id: 'ae309.t1_lp', topic: 'T1', name: 'Sound pressure ↔ Lp', weight: 1.6, cat: 'S', family: 'level', gen(rng) {
    const canon = rng.chance(0.12);
    const dir = canon ? 'p2L' : rng.pick(['p2L', 'p2L', 'L2p']);
    if (dir === 'p2L') {
      const p = canon ? 0.2 : Number((rng.pick([0.002, 0.0063, 0.02, 0.0356, 0.05, 0.112, 0.2, 0.317, 0.632, 1.0, 2.0, 3.56, 6.32]) * (0.8 + rng.next() * 0.5)).toPrecision(3));
      const L = 20 * log10(p / PREF);
      return { surface: 'p→Lp', source: canon ? 'Final review Q1a' : null,
        prompt: canon ? 'An air handling unit on top of a skyscraper has a measured sound pressure of <b>0.200 Pa</b> at a distance of 3.00 m in the (atypical) 410 Hz one-third octave band. What is the sound pressure level of this source?' : 'A sound level meter reads an rms pressure of <b>' + sig(p, 3) + ' Pa</b>. What is the sound pressure level?',
        triage: { q: 'Which equation, and what is p_ref?', a: 'Lp = 10 log(p²_rms / p²_ref) = 20 log(p_rms / p_ref), p_ref = 20 µPa.' },
        steps: [dbStep({ label: 'Lp', answer: L, units: units(U.Lp, LEVELS), traps: [{ id: 'ten_log', value: 10 * log10(p / PREF) }, { id: 'no_ref', value: 20 * log10(p) }, { id: 'no_ref', value: 20 * log10(p / 20) }, { id: 'no_ref', value: 20 * log10(p / 20e-3) }] })],
        solution: eq('Lp = 10 log₁₀(p²_rms / p²_ref) = 20 log₁₀(' + sig(p, 3) + ' / 20 × 10⁻⁶)', '= ' + L.toFixed(2) + ' → <b>' + Math.round(L) + ' dB re: 20 µPa</b>') + '<p class="aside">Round to the nearest whole dB: about 1 dB is the smallest audible difference.</p>' };
    }
    const L = rng.int(35, 115);
    const p = PREF * Math.pow(10, L / 20);
    return { surface: 'Lp→p', prompt: 'A source produces <b>Lp = ' + L + ' dB re: 20 µPa</b> at a receiver. What is the rms sound pressure there?',
      triage: { q: 'Rearrange Lp = 20 log(p/p_ref) for p.', a: 'p_rms = p_ref · 10^(Lp/20).' },
      steps: [num({ label: 'p_rms', answer: p, units: units(U.Pa, [U.W, U.Lp, 'µPa·s']), traps: [{ id: 'ten_log', value: PREF * Math.pow(10, L / 10) }, { id: 'no_ref', value: Math.pow(10, L / 20) }] })],
      solution: eq('p_rms = p_ref · 10^(Lp/20) = 20 × 10⁻⁶ · 10^(' + L + '/20)', '= <b>' + sig(p, 3) + ' Pa</b>') };
  } });

  add({ id: 'ae309.t1_lw', topic: 'T1', name: 'Sound power ↔ Lw', weight: 1.3, cat: 'S', family: 'level', gen(rng) {
    const canon = rng.chance(0.12);
    const dir = canon ? 'L2W' : rng.pick(['W2L', 'L2W']);
    if (dir === 'L2W') {
      const L = canon ? 98 : rng.int(40, 130);
      const W = WREF * Math.pow(10, L / 10);
      return { surface: 'Lw→W', source: canon ? 'Final review Q1b' : null,
        prompt: canon ? 'The same air handling unit has a sound power level in the 410 Hz band of <b>98 dB re: 10⁻¹² W</b>. What is the sound power of this source?' : 'A fan has a sound power level of <b>' + L + ' dB re: 10⁻¹² W</b>. What is its sound power?',
        triage: { q: 'Rearrange Lw = 10 log(W/W_ref).', a: 'W = W_ref · 10^(Lw/10), W_ref = 10⁻¹² W.' },
        steps: [num({ label: 'W', answer: W, units: units(U.W, [U.Pa, U.Lw, 'W/m²']), traps: [{ id: 'ten_log', value: WREF * Math.pow(10, L / 20) }, { id: 'no_ref', value: Math.pow(10, L / 10) }] })],
        solution: eq('W = W_ref · 10^(Lw/10) = 10⁻¹² · 10^(' + L + '/10)', '= <b>' + sig(W, 3) + ' W</b>') };
    }
    const exp = rng.int(-9, 1), mant = +(1 + rng.next() * 8.9).toFixed(2);
    const W = mant * Math.pow(10, exp);
    const L = 10 * log10(W / WREF);
    return { surface: 'W→Lw', prompt: 'A loudspeaker radiates <b>' + sig(W, 3) + ' W</b> of acoustic power. What is its sound power level?',
      steps: [dbStep({ label: 'Lw', answer: L, units: units(U.Lw, LEVELS), traps: [{ id: 'ten_log', value: 20 * log10(W / WREF) }, { id: 'no_ref', value: 10 * log10(W) }] })],
      solution: eq('Lw = 10 log₁₀(W / W_ref) = 10 log₁₀(' + sig(W, 3) + ' / 10⁻¹²)', '= ' + L.toFixed(2) + ' → <b>' + Math.round(L) + ' dB re: 10⁻¹² W</b>') + '<p class="aside">Lw is a property of the source: it does not change with distance.</p>' };
  } });

  add({ id: 'ae309.t1_dbadd', topic: 'T1', name: 'dB addition (incl. A-weighting)', weight: 1.7, cat: 'S', family: 'dbrules', gen(rng) {
    const s = rng.pick(['pair', 'many', 'identical', 'ahu', 'aweight']);
    if (s === 'pair' || s === 'many') {
      const n = s === 'pair' ? 2 : rng.int(3, 4);
      const Ls = Array.from({ length: n }, () => rng.int(55, 90));
      const T = dbsum(Ls);
      const avg = Ls.reduce((a, b) => a + b, 0) / n;
      return { surface: s, prompt: (n === 2 ? 'Two sources' : n + ' sources') + ' produce <b>' + Ls.join(' dB, ') + ' dB</b> re: 20 µPa at a receiver. What is the total sound pressure level?',
        triage: { q: 'Can you add these directly?', a: 'No. L_total = 10 log Σ 10^(Li/10).' },
        steps: [dbStep({ label: 'L_total', answer: T, units: units(U.Lp, LEVELS), traps: [{ id: 'arith_db', value: Ls.reduce((a, b) => a + b, 0) }, { id: 'arith_db', value: avg }, { id: 'ten_log', value: 20 * log10(Ls.reduce((s, L) => s + Math.pow(10, L / 20), 0)) }] })],
        solution: eq('L_total = 10 log₁₀ Σ 10^(Li/10)', '= 10 log₁₀(' + Ls.map((L) => '10^(' + L + '/10)').join(' + ') + ')', '= ' + T.toFixed(2) + ' → <b>' + Math.round(T) + ' dB re: 20 µPa</b>') };
    }
    if (s === 'identical') {
      const n = rng.pick([2, 3, 4, 5, 6, 8, 10]), L = rng.int(50, 85);
      const T = L + 10 * log10(n);
      return { surface: s, prompt: '<b>' + n + ' identical fans</b>, each producing <b>' + L + ' dB</b> re: 20 µPa at the same receiver distance, run together. What is the total level?',
        triage: { q: 'Shortcut for n identical sources?', a: 'L_total = L_single + 10 log n.' },
        steps: [dbStep({ label: 'L_total', answer: T, units: units(U.Lp, LEVELS), traps: [{ id: 'six_three', value: L + 20 * log10(n) }, { id: 'arith_db', value: n * L }] })],
        solution: eq('L_total = L + 10 log₁₀(n) = ' + L + ' + 10 log₁₀(' + n + ') = ' + T.toFixed(2) + ' → <b>' + Math.round(T) + ' dB re: 20 µPa</b>') };
    }
    const bands = [125, 250, 500, 1000, 2000, 4000];
    if (s === 'ahu') {
      const canon = rng.chance(0.3);
      const Ls = canon ? [70, 75, 73, 77, 61, 65] : bands.map(() => rng.int(55, 85));
      const T = dbsum(Ls);
      return { surface: s, cat: 'S', source: canon ? 'Topic 1 notes, dB addition example' : null,
        prompt: 'Find the total sound pressure level from 125–4,000 Hz octave bands of an air handling unit:<table class="mini"><tr><th>f_c (Hz)</th>' + bands.map((b) => '<td>' + b + '</td>').join('') + '</tr><tr><th>Lp (dB)</th>' + Ls.map((L) => '<td>' + L + '</td>').join('') + '</tr></table>',
        steps: [dbStep({ label: 'L_total', answer: T, units: units(U.Lp, [U.dBA, U.Lw, U.dB]), traps: [{ id: 'arith_db', value: Ls.reduce((a, b) => a + b, 0) / Ls.length }, { id: 'arith_db', value: Math.max(...Ls) + 3 }] })],
        solution: eq('L_total = 10 log₁₀(' + Ls.map((L) => '10^(' + L + '/10)').join(' + ') + ')', '= ' + T.toFixed(2) + ' → <b>' + Math.round(T) + ' dB re: 20 µPa</b>') };
    }
    const Ls = bands.map(() => rng.int(50, 80));
    const A = Ls.map((L, i) => L + AW[bands[i]]);
    const T = dbsum(A), flip = dbsum(Ls.map((L, i) => L - AW[bands[i]]));
    return { surface: s, cat: 'L', points: 6,
      prompt: 'Unweighted octave-band levels from a rooftop unit are below. Find the overall <b>A-weighted</b> level.<table class="mini"><tr><th>f_c (Hz)</th>' + bands.map((b) => '<td>' + b + '</td>').join('') + '</tr><tr><th>Lp (dB)</th>' + Ls.map((L) => '<td>' + L + '</td>').join('') + '</tr></table>',
      triage: { q: 'Order of operations?', a: 'Add the A-weighting correction to each band first, then dB-add the weighted levels.' },
      steps: [num({ label: 'A-weighted level at 125 Hz', answer: A[0], tol: { abs: 0.06 }, sig: false, units: units(U.dBA, [U.Lp, U.dB]), traps: [{ id: 'sign_flip', value: Ls[0] - AW[125] }] }),
        dbStep({ label: 'L_A,total', answer: T, units: units(U.dBA, [U.Lp, U.dB, U.Lw]), traps: [{ id: 'sign_flip', value: flip }, { id: 'arith_db', value: dbsum(Ls) }] })],
      solution: eq('A-weights (formula sheet): 125: −16.1, 250: −8.6, 500: −3.2, 1k: 0.0, 2k: +1.2, 4k: +1.0', 'Weighted: ' + A.map((v) => v.toFixed(1)).join(', ') + ' dBA', 'L_A = 10 log₁₀ Σ 10^(L_Ai/10) = ' + T.toFixed(2) + ' → <b>' + Math.round(T) + ' dBA re: 20 µPa</b>') };
  } });

  add({ id: 'ae309.t1_rules', topic: 'T1', name: 'dB rules: +3 / +6 / −6', weight: 1.4, cat: 'S', family: 'dbrules', gen(rng) {
    const R = [
      { q: 'In the free field, you move from 4 m to <b>8 m</b> from a point source. Change in Lp?', a: -6, w: [{ id: 'six_three', value: -3 }, { id: 'dist_10log', value: 6 }] },
      { q: 'In the free field, you move from 5 m to <b>20 m</b> from a point source. Change in Lp?', a: -12, w: [{ id: 'six_three', value: -6 }, { id: 'dist_10log', value: 12 }] },
      { q: 'In the free field, you move from 2 m to <b>20 m</b> from a point source. Change in Lp?', a: -20, w: [{ id: 'dist_10log', value: -10 }, { id: 'dist_10log', value: 20 }] },
      { q: 'A second <b>identical</b> source switches on beside the first. Change in total Lp?', a: 3, w: [{ id: 'six_three', value: 6 }, { id: 'arith_db', value: 100 }] },
      { q: 'You go from 1 to <b>4 identical</b> sources. Change in total Lp?', a: 6, w: [{ id: 'six_three', value: 12 }, { id: 'six_three', value: 3 }] },
      { q: 'You go from 1 to <b>10 identical</b> sources. Change in total Lp?', a: 10, w: [{ id: 'six_three', value: 20 }] },
      { q: 'Mass-controlled region: a single-leaf wall\'s <b>surface mass doubles</b>. Change in TL?', a: 6, w: [{ id: 'half_mass', value: 3 }, { id: 'six_three', value: 3 }] },
      { q: 'Mass-controlled region: the <b>frequency doubles</b> (one octave up). Change in TL of a single-leaf panel?', a: 6, w: [{ id: 'half_mass', value: 3 }] },
      { q: 'Mass law: a 1-inch single-leaf partition is made <b>4 inches</b> thick (same material). Change in TL?', a: 12, w: [{ id: 'half_mass', value: 6 }, { id: 'six_three', value: 6 }] },
      { q: 'You move from 10 m to <b>5 m</b> from a point source in the free field. Change in Lp?', a: 6, w: [{ id: 'dist_10log', value: -6 }, { id: 'six_three', value: 3 }] },
    ];
    const i = Math.floor(rng.next() * R.length), r = R[i];
    return { surface: 'rule' + i, prompt: r.q + ' <span class="hint-inline">(signed, in dB)</span>',
      steps: [{ kind: 'num', label: 'ΔL', answer: r.a, tol: { abs: 0.6 }, units: units(U.dB, [U.Lp, U.Pa]), traps: r.w }],
      solution: '<p>' + ({ '-6': 'Free field: ΔL = −20 log(D₂/D₁) = −20 log 2 = −6 dB.', '-12': 'ΔL = −20 log(4) = −12 dB.', '-20': 'ΔL = −20 log(10) = −20 dB.', '3': 'Identical sources: +10 log(2) = +3 dB.', '6': i === 4 ? '+10 log(4) = +6 dB.' : i === 9 ? 'Closer: −20 log(5/10) = +6 dB.' : 'Mass law: +20 log(2) = +6 dB.', '10': '+10 log(10) = +10 dB.', '12': '+20 log(4) = +12 dB (two doublings).' }[String(r.a)]) + '</p>' };
  } });

  add({ id: 'ae309.t1_dist', topic: 'T1', name: 'Lp at another distance (far-field check)', weight: 1.8, cat: 'L', family: 'distance', gen(rng) {
    const canon = rng.chance(0.15);
    const third = canon ? true : rng.chance(0.5);
    const a = third ? 3 : 1;
    const lowest = canon ? 63 : third ? rng.pick([50, 63, 80, 100, 125]) : rng.pick([63, 125, 250]);
    const ntp = canon ? false : rng.chance(0.35);
    const T = canon ? 5 : rng.int(-5, 32);
    const c = ntp ? 343 : cOf(T);
    const fl = flower(lowest, a);
    const lam = c / fl, dmin = 2 * lam;
    const valid = canon ? true : rng.chance(0.75);
    const D1 = canon ? 16 : +(valid ? dmin * (1.15 + rng.next() * 1.5) : dmin * (0.35 + rng.next() * 0.45)).toFixed(1);
    const D2 = canon ? 256 : +(D1 * rng.pick([2.5, 3, 4, 6, 8, 12, 16, 25])).toFixed(0);
    const L1 = canon ? 90 : rng.int(70, 100);
    const dBA = canon || rng.chance(0.5);
    const L2 = L1 - 20 * log10(D2 / D1);
    const unitL = dBA ? U.dBA : U.Lp;
    const steps = [
      num({ label: 'Lowest frequency measured (f_lower of lowest band)', answer: fl, units: units(U.Hz, [U.m, U.s]), traps: [{ id: 'center_seeker', value: lowest }, { id: 'wrong_a', value: flower(lowest, third ? 1 : 3) }] }),
    ];
    if (!ntp) steps.push(num({ label: 'Speed of sound c', answer: c, units: units(U.mps, [U.fps, U.Hz]), traps: [{ id: 'cold_reader', value: 343 }] }));
    steps.push(num({ label: 'λ_longest', answer: lam, units: units(U.m, [U.ft, U.Hz]), traps: [{ id: 'center_seeker', value: c / lowest }] }));
    steps.push(num({ label: 'Closest valid distance, 2λ_longest', answer: dmin, units: units(U.m, [U.ft, U.Hz]), traps: [{ id: 'center_seeker', value: 2 * c / lowest }] }));
    steps.push({ kind: 'choice', label: 'Is the ' + D1 + ' m measurement in the far (free) field?', options: ['Yes — D₁ ≥ 2λ_longest, so the equation applies', 'No — D₁ < 2λ_longest, so it may be in the near field'], answer: valid ? 0 : 1 });
    if (valid) steps.push(dbStep({ label: 'L₂ at ' + D2 + ' m', answer: L2, units: units(unitL, [U.Lp, U.dBA, U.Lw, U.dB]), traps: [{ id: 'dist_10log', value: L1 - 10 * log10(D2 / D1) }, { id: 'dist_10log', value: L1 + 20 * log10(D2 / D1) }] }));
    return { surface: (third ? '3rd' : 'oct') + (ntp ? '-ntp' : '-T'), cat: 'L', points: 9, source: canon ? 'Topic 1 notes, rock-concert example' : null,
      prompt: 'An outdoor source produces energy in the <b>' + fmtHz(lowest) + ' to 8 kHz ' + (third ? 'one-third octave' : 'octave') + ' bands</b>. The overall level is <b>' + L1 + ' ' + (dBA ? 'dBA' : 'dB') + '</b> re: 20 µPa at <b>' + D1 + ' m</b>. ' + (ntp ? 'Assume NTP (c = 343 m/s).' : 'Air temperature is <b>' + T + ' °C</b>.') + ' Show the far-field check, then ' + (valid ? 'find the level at the property line <b>' + D2 + ' m</b> away.' : 'say whether the level at ' + D2 + ' m can be predicted with the free-field equation.'),
      triage: { q: 'What must you prove before using L₂ = L₁ − 20 log(D₂/D₁)?', a: 'That D₁ is in the far field: D₁ ≥ 2λ_longest, where λ_longest = c / f_lower of the lowest band.' },
      steps,
      solution: eq('f_lower = f_c / 2^(1/2a) = ' + lowest + ' / 2^(1/' + 2 * a + ') = ' + plain(fl, 4) + ' Hz',
        ntp ? 'c = 343 m/s (NTP)' : 'c = 20.04 √(' + T + ' + 273.16) = ' + plain(c, 4) + ' m/s',
        'λ_longest = c / f_lower = ' + plain(lam, 3) + ' m → D_min = 2λ = ' + plain(dmin, 3) + ' m',
        valid ? D1 + ' m ≥ ' + plain(dmin, 3) + ' m ✓ far field' : D1 + ' m < ' + plain(dmin, 3) + ' m ✗ — not valid: possibly near field',
        valid ? 'L₂ = L₁ − 20 log₁₀(D₂/D₁) = ' + L1 + ' − 20 log₁₀(' + D2 + '/' + D1 + ') = ' + L2.toFixed(2) + ' → <b>' + Math.round(L2) + ' ' + (dBA ? 'dBA' : 'dB') + ' re: 20 µPa</b>' : '') };
  } });

  add({ id: 'ae309.t1_lwlp', topic: 'T1', name: 'Lw = Lp + 20 log Ds + 11', weight: 1.2, cat: 'S', family: 'level', gen(rng) {
    const dir = rng.pick(['p2w', 'w2p']);
    const Ds = rng.pick([1.0, 2.0, 3.0, 4.5, 5.0, 8.0, 10.0, 15.0, 25.0]);
    if (dir === 'p2w') {
      const Lp = rng.int(55, 95), Lw = Lp + 20 * log10(Ds) + 11;
      return { surface: dir, prompt: 'A small pump (treat as an omnidirectional point source in the free, far field) produces <b>Lp = ' + Lp + ' dB</b> re: 20 µPa at <b>' + Ds.toFixed(1) + ' m</b>. What is its sound power level?',
        steps: [dbStep({ label: 'Lw', answer: Lw, units: units(U.Lw, LEVELS), traps: [{ id: 'eleven_less', value: Lp + 20 * log10(Ds) }, { id: 'eleven_less', value: Lp + 10 * log10(Ds) + 11 }, { id: 'eleven_less', value: Lp - 20 * log10(Ds) - 11 }] })],
        solution: eq('Lw = Lp + 20 log₁₀(Ds) + 11 = ' + Lp + ' + 20 log₁₀(' + Ds.toFixed(1) + ') + 11 = ' + Lw.toFixed(2) + ' → <b>' + Math.round(Lw) + ' dB re: 10⁻¹² W</b>') };
    }
    const Lw = rng.int(70, 115), Lp = Lw - 20 * log10(Ds) - 11;
    return { surface: dir, prompt: 'A fan has <b>Lw = ' + Lw + ' dB</b> re: 10⁻¹² W. Predict Lp at <b>' + Ds.toFixed(1) + ' m</b> in the free, far field.',
      steps: [dbStep({ label: 'Lp', answer: Lp, units: units(U.Lp, LEVELS), traps: [{ id: 'eleven_less', value: Lw - 20 * log10(Ds) }, { id: 'eleven_less', value: Lw - 10 * log10(Ds) - 11 }, { id: 'eleven_less', value: Lw + 20 * log10(Ds) + 11 }] })],
      solution: eq('Lp = Lw − 20 log₁₀(Ds) − 11 = ' + Lw + ' − 20 log₁₀(' + Ds.toFixed(1) + ') − 11 = ' + Lp.toFixed(2) + ' → <b>' + Math.round(Lp) + ' dB re: 20 µPa</b>') };
  } });

  const T1C = [
    () => concept('How are wavelength, frequency and period related? What do we plot to examine each, and what is a pure tone?', [
      { text: 'λ = c / f; c is a property of the medium, not the wave', kw: ['c\\s*/\\s*f', 'speed of sound', 'λ\\s*=', 'lambda'] },
      { text: 'T = 1/f (period, seconds per cycle)', kw: ['1\\s*/\\s*f', 'period'] },
      { text: 'Pressure vs. distance (snapshot in space) shows λ', kw: ['distance', 'space', 'position'] },
      { text: 'Pressure vs. time (waveform) shows the period', kw: ['time', 'waveform'] },
      { text: 'Pure tone = a single frequency (sine wave); spectrum shows one line', kw: ['single', 'one freq', 'sin'] },
    ], 'λ = c/f and T = 1/f, with c set by the medium. Pressure vs. distance shows λ; pressure vs. time (the waveform) shows T. A pure tone is one frequency — a sinusoid (one spike on a frequency spectrum).'),
    () => concept('Why do we use octave bands? Why use one-third over whole octave bands, and how does bandwidth change with center frequency?', [
      { text: 'Group many frequencies into bands — full spectra are more detail than room acoustics needs', kw: ['group', 'simplif', 'fewer', 'too much', 'detail'] },
      { text: 'A band\'s level is the sum of the energy of all frequencies in it', kw: ['sum', 'total', 'combin'] },
      { text: 'One-third octaves give finer frequency resolution (3 bands per octave)', kw: ['resolution', 'finer', 'more detail', 'three'] },
      { text: 'Bandwidth = f_upper − f_lower and increases as f_c increases (constant percentage)', kw: ['increase', 'wider', 'proportional', 'grows', 'larger'] },
    ], 'Octave bands group the spectrum into a few bands whose levels are the energy-sum of their frequencies. One-third octaves trade simplicity for resolution. Bandwidth f_upper − f_lower grows with center frequency because band limits are fixed ratios of f_c.'),
    () => concept('What is the difference between the reference sound pressure and the sound pressure of a source (p_rms)?', [
      { text: 'p_ref = 20 µPa is a fixed constant: the threshold of hearing (lowest audible pressure averaged across many people, near 1 kHz)', kw: ['threshold', 'lowest', 'audib', 'hearing'] },
      { text: 'p_ref defines 0 dB', kw: ['0 dB', 'zero', '0db'] },
      { text: 'p_rms is the measured root-mean-square pressure of a particular source; it varies with source and position', kw: ['rms', 'root', 'measured', 'varies', 'distance'] },
    ], 'p_ref = 20 µPa is a constant — the average threshold of hearing — and it sets 0 dB. p_rms is what is actually measured for a given source and position; Lp compares the two.'),
    () => concept('Equal-loudness contours: what do they represent and how were they obtained? Where is hearing most sensitive and why? Where is it least sensitive, and how does that change with phon level?', [
      { text: 'Each contour = levels at each frequency judged equally loud as a 1 kHz reference tone (phon = Lp at 1 kHz)', kw: ['equal', '1 ?k', 'reference', 'phon'] },
      { text: 'Obtained by subjective listening tests: subjects matched test tones to the 1 kHz reference', kw: ['subject', 'listen', 'test', 'people', 'jury'] },
      { text: 'Most sensitive around 3–4 kHz because of the ear-canal resonance (closed–open tube)', kw: ['3', '4 ?k', 'canal', 'resonan'] },
      { text: 'Least sensitive at low frequencies', kw: ['low'] },
      { text: 'Contours flatten at higher phon levels (low-frequency penalty shrinks)', kw: ['flat', 'less', 'smaller', 'louder'] },
    ], 'Contours join levels judged as loud as a 1 kHz tone (phons), measured by listening tests. Hearing is most sensitive near 3–4 kHz because the ear canal resonates like a closed–open tube; least sensitive at low frequencies. At higher phon levels the curves flatten, so the low-frequency penalty is smaller.'),
    () => concept('How is Lp calculated from p_rms, what are its units, and must it be rounded? Does Lp change with distance, and how in the free field?', [
      { text: 'Lp = 10 log(p²_rms/p²_ref) = 20 log(p_rms/p_ref)', kw: ['20 ?log', '10 ?log', 'p_?ref', 'pref'] },
      { text: 'Units: dB re: 20 µPa', kw: ['20 ?[µμu]', 'micro', 're:', 're 20', 'pascal'] },
      { text: 'Round to the nearest whole dB (≈1 dB is the smallest audible change)', kw: ['round', 'whole', '1 ?db', 'audible'] },
      { text: 'Lp depends on distance; free field: −6 dB per doubling of distance (inverse square law)', kw: ['6', 'doubl', 'inverse'] },
    ], 'Lp = 20 log(p_rms/p_ref) in dB re: 20 µPa, reported to the nearest whole dB because about 1 dB is the smallest audible change. Lp falls with distance: −6 dB per doubling in the free field.'),
    () => concept('Compare sound power and sound pressure using the electric-heater analogy. Does Lw change with distance?', [
      { text: 'Sound power is a property of the source (like the heater\'s wattage)', kw: ['property', 'source', 'watt', 'heater'] },
      { text: 'Lw does not change with distance or room', kw: ['not', 'independent', "doesn't", 'does not'] },
      { text: 'Sound pressure is the effect at a point — depends on environment and distance (like room temperature)', kw: ['temperature', 'environment', 'room', 'distance'] },
      { text: 'Lw in dB re: 10⁻¹² W; manufacturers should give Lw for fair comparison', kw: ['10\\^?-12', '10-12', '10⁻¹²', '1e-12', 'pico', 'manufactur', 'compar'] },
    ], 'Sound power is the source\'s output, like a heater\'s wattage; it does not depend on where you are. Sound pressure is the effect at a location, like the temperature in a room, and depends on distance and surroundings.'),
    () => concept('Define the four sound fields and how sound radiates in each. Where does each appear in a room? Give an example of a place with only a free field, and one with only a diffuse field.', [
      { text: 'Near field: close to the source; pressure and particle velocity not in phase', kw: ['near', 'phase', 'close'] },
      { text: 'Far field: pressure and velocity in phase; uniform propagation (from about 2λ_longest)', kw: ['far', 'in phase', '2 ?λ', '2 ?lambda'] },
      { text: 'Free field: no reflections — e.g. anechoic chamber or open field', kw: ['free', 'anechoic', 'no reflect', 'outdoor', 'field'] },
      { text: 'Diffuse (reverberant) field: many reflections, level nearly uniform — e.g. reverberation chamber', kw: ['diffuse', 'reverber', 'uniform', 'many reflect'] },
      { text: 'A typical room can contain all four (near → free → diffuse with distance)', kw: ['all', 'room', 'critical'] },
    ], 'Near field (close; p and u not in phase), far field (in phase, uniform propagation, from ~2λ_longest), free field (no reflections — anechoic chamber, open field) and diffuse field (many reflections, level uniform — reverberation chamber). A normal room has all of them.'),
    () => choice('Which sound field is the primary sound field in an <b>anechoic chamber</b>?', ['Near field', 'Free field', 'Diffuse field', 'Reverberant field'], 1, 'Anechoic walls absorb nearly all sound, so there are no reflections: a free field.', { source: 'Final review Q3a' }),
    () => choice('Which sound field is the primary sound field in a <b>reverberation chamber</b>?', ['Free field', 'Near field', 'Diffuse field', 'Far field only'], 2, 'Hard, non-parallel surfaces create many reflections: a diffuse (reverberant) field.', { source: 'Final review Q3c' }),
    () => choice('In a reverberation chamber (diffuse field), Lp measured at different points in the room will be…', ['Approximately equal', '6 dB lower per doubling of distance', 'Highest in the corners only', 'Random by ±10 dB'], 0, 'A diffuse field has nearly uniform energy everywhere. That is why TL measurements average Lp in reverberant source and receiving rooms.', { source: 'Final review Q3d' }),
    () => choice('For one-twelfth octave bands, what is <i>a</i> in f_lower = f_c / 2^(1/2a)?', ['1', '3', '6', '12', '24'], 3, 'a = 1 for octaves, 3 for third-octaves, so 12 for twelfth-octaves.', { source: 'Topic 1 TopHat' }),
    () => choice('Why is human hearing most sensitive near 3–4 kHz?', ['The eardrum is stiffest there', 'Resonance of the ear canal (a closed–open tube)', 'The cochlea has more hair cells there', 'A-weighting boosts those frequencies'], 1, 'The ear canal acts like a tube closed at the eardrum and open at the outer ear; its quarter-wave resonance is near 3–4 kHz.', { source: 'Final review Q2a' }),
  ];
  add({ id: 'ae309.t1_concepts', topic: 'T1', name: 'Fundamentals concepts', weight: 1.6, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T1C) });

  // ---- Topic 2 ----
  add({ id: 'ae309.t2_reflect', topic: 'T2', name: 'Specular vs. diffuse reflections', weight: 1.0, cat: 'C', family: 'wave', gen(rng) {
    const s = rng.pick(['num', 'angle', 'c1', 'c2', 'c3']);
    if (s === 'num') {
      const size = rng.pick([0.3, 0.5, 0.6, 0.9, 1.2, 2.0]);
      const fl = rng.pick([63, 125]), fh = rng.pick([2000, 4000]);
      const ll = 343 / fl, lh = 343 / fh;
      return { surface: s, cat: 'S', prompt: 'A flat reflector panel is <b>' + size.toFixed(1) + ' m</b> wide. Compare it with the wavelengths at <b>' + fl + ' Hz</b> and <b>' + fmtHz(fh) + '</b> (c = 343 m/s). Which frequency is reflected specularly?',
        steps: [num({ label: 'λ at ' + fl + ' Hz', answer: ll, units: units(U.m, [U.ft, U.Hz]), traps: [{ id: 'inverter', value: fl / 343 }] }),
          num({ label: 'λ at ' + fmtHz(fh), answer: lh, units: units(U.m, [U.ft, U.Hz]), traps: [{ id: 'inverter', value: fh / 343 }] }),
          { kind: 'choice', label: 'Specular reflection occurs at…', options: [fl + ' Hz only', fmtHz(fh) + ' only', 'Both', 'Neither'], answer: (lh < size ? 1 : 3) + (ll < size ? 1 : 0) === 2 ? 2 : lh < size ? 1 : 3 }],
        solution: eq('λ_' + fl + ' = 343/' + fl + ' = ' + plain(ll, 3) + ' m; λ_' + fh + ' = 343/' + fh + ' = ' + plain(lh, 3) + ' m') + '<p>A surface reflects specularly when it is large compared with the wavelength. Here only the wavelengths smaller than ' + size.toFixed(1) + ' m qualify; long wavelengths bend around (diffract) instead.</p>' };
    }
    if (s === 'angle') {
      const th = rng.int(15, 70);
      return { surface: s, cat: 'S', prompt: 'A high-frequency sound strikes a large, smooth, hard wall at <b>' + th + '°</b> from the normal. At what angle from the normal is it reflected?',
        steps: [{ kind: 'num', label: 'θ_r', answer: th, tol: { abs: 0.5 }, units: units('°', ['rad', 'dB']) }],
        solution: '<p>Specular reflection: angle of reflection = angle of incidence = <b>' + th + '°</b> from the normal.</p>' };
    }
    if (s === 'c1') return concept('What type(s) of reflection are possible off a column in the middle of a room, and what property of the sound waves decides which occurs?', [
      { text: 'Both specular and diffuse reflections are possible', kw: ['both'] },
      { text: 'It depends on the wavelength relative to the column/surface size (frequency)', kw: ['wavelength', 'λ', 'lambda', 'frequenc'] },
      { text: 'Short λ (high f) relative to size → specular; λ comparable to size/curvature → scattered (diffuse); long λ → bends around', kw: ['short', 'high', 'comparable', 'scatter', 'small'] },
    ], 'Both. Which one occurs depends on wavelength relative to the column: wavelengths small compared with the surface reflect specularly; wavelengths comparable to its size scatter diffusely; much longer wavelengths diffract around it.', { source: 'Final review Q4' });
    if (s === 'c2') return concept('Define a specular reflection. Is wavelength (relative to reflector size) relevant? If the angle of incidence is known, what is the angle of reflection?', [
      { text: 'Specular = mirror-like reflection from a large, smooth surface', kw: ['mirror', 'smooth', 'single direction', 'one direction'] },
      { text: 'Requires the reflector to be large compared with the wavelength', kw: ['large', 'wavelength', 'λ', 'lambda'] },
      { text: 'Angle of reflection = angle of incidence', kw: ['equal', 'same', 'angle'] },
    ], 'A specular reflection is a mirror-like bounce from a surface that is large compared with the wavelength. The angle of reflection equals the angle of incidence.');
    return concept('Sounds from many instruments strike an irregular surface. Will all of the reflections be diffuse? Why or why not?', [
      { text: 'No — not all frequencies will be diffused', kw: ['no', 'not all'] },
      { text: 'Diffusion needs surface irregularities comparable in size to the wavelength', kw: ['comparable', 'similar', 'size', 'wavelength'] },
      { text: 'Instruments cover many frequencies (wavelengths), so some reflect specularly or pass by unaffected', kw: ['many frequenc', 'range', 'different', 'specular', 'low'] },
    ], 'No. An irregular surface diffuses only wavelengths comparable to its irregularities. A broadband source contains many wavelengths: long ones treat the surface as flat (specular) or ignore the detail; short ones may scatter.');
  } });

  // ---- Topic 3 ----
  add({ id: 'ae309.t3_nrc', topic: 'T3', name: 'NRC', weight: 1.2, cat: 'S', family: 'absorb', gen(rng) {
    const bands = [125, 250, 500, 1000, 2000, 4000];
    const base = rng.pick([[0.05, 0.2, 0.55, 0.8, 0.9, 0.85], [0.3, 0.25, 0.2, 0.15, 0.1, 0.1], [0.02, 0.06, 0.14, 0.37, 0.6, 0.65], [0.08, 0.27, 0.39, 0.34, 0.48, 0.63], [0.5, 0.75, 0.95, 1.0, 0.95, 0.9]]);
    const a = base.map((v) => Math.max(0.01, Math.min(1.1, +(v + (rng.next() - 0.5) * 0.08).toFixed(2))));
    // avoid exact x.x25 / x.x75 averages: "nearest 0.05" is then ambiguous (round half up vs. even)
    if (Math.round((a[1] + a[2] + a[3] + a[4]) * 100) % 20 === 10) a[4] = +(a[4] + (a[4] < 1.1 ? 0.01 : -0.01)).toFixed(2);
    const raw = (a[1] + a[2] + a[3] + a[4]) / 4;
    const nrc = Math.round(raw / 0.05) * 0.05;
    const all6 = Math.round((a.reduce((s, v) => s + v, 0) / 6) / 0.05) * 0.05;
    const traps = [{ id: 'six_band', value: all6 }];
    if (Math.abs(raw - nrc) > 0.004) traps.push({ id: 'six_band', value: raw });
    return { surface: 'nrc', prompt: 'Find the NRC of a material with these absorption coefficients:<table class="mini"><tr><th>Hz</th>' + bands.map((b) => '<td>' + b + '</td>').join('') + '</tr><tr><th>α</th>' + a.map((v) => '<td>' + v.toFixed(2) + '</td>').join('') + '</tr></table>',
      triage: { q: 'Which bands, and what rounding?', a: 'Average α at 250, 500, 1k, 2k Hz; round to the nearest 0.05.' },
      steps: [{ kind: 'num', label: 'NRC', answer: nrc, tol: { abs: 0.003 }, units: units(U.none, [U.sab, U.dB]), traps }],
      solution: eq('NRC = (α₂₅₀ + α₅₀₀ + α₁ₖ + α₂ₖ) / 4 = (' + [a[1], a[2], a[3], a[4]].map((v) => v.toFixed(2)).join(' + ') + ') / 4 = ' + raw.toFixed(4), 'Round to nearest 0.05 → <b>' + nrc.toFixed(2) + '</b>') };
  } });

  add({ id: 'ae309.t3_abar', topic: 'T3', name: 'Weighted average α (ᾱ) & total absorption', weight: 1.4, cat: 'S', family: 'absorb', gen(rng) {
    const SI = rng.chance(0.3);
    const Lr = SI ? rng.int(5, 15) : rng.int(15, 50), Wr = SI ? rng.int(4, 10) : rng.int(12, 35), Hr = SI ? rng.pick([2.5, 3, 3.5, 4]) : rng.pick([8, 9, 10, 12, 14]);
    const fl = Lr * Wr, walls = 2 * (Lr + Wr) * Hr;
    const mats = [
      { n: 'Floor — ' + rng.pick(['carpet on pad', 'vinyl tile', 'wood']), S: fl, a: +rng.pick([0.02, 0.03, 0.05, 0.1, 0.3, 0.37, 0.6]).toFixed(2) },
      { n: 'Ceiling — ' + rng.pick(['acoustical ceiling tile', 'plaster', 'gypsum board']), S: fl, a: +rng.pick([0.02, 0.05, 0.55, 0.7, 0.85]).toFixed(2) },
      { n: 'Walls — ' + rng.pick(['painted CMU', 'gypsum on studs', 'painted concrete']), S: walls, a: +rng.pick([0.04, 0.05, 0.06, 0.07, 0.1]).toFixed(2) },
    ];
    const S = mats.reduce((s, m) => s + m.S, 0), A = mats.reduce((s, m) => s + m.S * m.a, 0), ab = A / S;
    const simple = mats.reduce((s, m) => s + m.a, 0) / mats.length;
    const tbl = '<table class="mini"><tr><th>Surface</th><th>S (' + (SI ? 'm²' : 'ft²') + ')</th><th>α</th></tr>' + mats.map((m) => '<tr><td>' + m.n + '</td><td>' + m.S + '</td><td>' + m.a.toFixed(2) + '</td></tr>').join('') + '</table>';
    return { surface: SI ? 'SI' : 'IP', prompt: 'A ' + Lr + ' × ' + Wr + ' × ' + Hr + ' ' + (SI ? 'm' : 'ft') + ' room has the surfaces below (one octave band). Find the total surface absorption and the weighted average absorption coefficient.' + tbl,
      triage: { q: 'Why not average the three α values?', a: 'ᾱ must be area-weighted: ᾱ = Σ αᵢSᵢ / Σ Sᵢ.' },
      steps: [num({ label: 'A = Σ αᵢSᵢ', answer: A, units: units(SI ? U.msab : U.sab, [SI ? U.sab : U.msab, U.none, SI ? U.m3 : U.ft3]) }),
        { kind: 'num', label: 'ᾱ', answer: ab, tol: { abs: 0.0051 }, units: units(U.none, [U.sab, U.dB, SI ? U.m2 : U.ft2]), traps: [{ id: 'even_handed', value: simple }] }],
      solution: eq('A = Σ αᵢSᵢ = ' + mats.map((m) => m.a.toFixed(2) + '·' + m.S).join(' + ') + ' = <b>' + plain(A, 3) + ' ' + (SI ? 'metric sabins' : 'sabins') + '</b>', 'ᾱ = A / S_T = ' + plain(A, 4) + ' / ' + S + ' = <b>' + ab.toFixed(3) + '</b> (dimensionless)') + '<p class="aside">A simple average (' + simple.toFixed(3) + ') ignores how much area each finish covers.</p>' };
  } });

  const T3C = [
    () => concept('Name the three types of acoustic absorbers with an example of each, the frequencies where each works best, and the effect of adding absorption to the cavity of a volume absorber.', [
      { text: 'Porous (fiberglass, mineral wool, carpet, curtains) — mid/high frequencies', kw: ['porous', 'fiberglass', 'mineral', 'carpet', 'fibrous'] },
      { text: 'Panel/membrane (thin panel over air space: wood paneling, gypsum, glass) — low frequencies', kw: ['panel', 'membrane', 'diaphragm'] },
      { text: 'Volume (Helmholtz) resonator (slotted CMU, cavity with neck) — a narrow band around its tuned frequency', kw: ['volume', 'helmholtz', 'resonat', 'cavity'] },
      { text: 'Absorption in the cavity broadens the bandwidth but lowers the peak', kw: ['broad', 'wider', 'lower', 'peak', 'range'] },
    ], 'Porous absorbers (fiberglass, carpet) work at mid–high frequencies; panel absorbers (thin panels over air) at low frequencies; volume/Helmholtz resonators (slotted CMU) in a narrow band around their tuning. Adding absorption in a resonator cavity widens the band it absorbs but reduces the peak.'),
    () => concept('What is the relationship between thickness of a porous absorber and its effectiveness at different frequencies? Why are porous absorbers best at high frequencies? (Hint: kinetic energy, ½mv².)', [
      { text: 'Porous materials absorb the kinetic energy of moving air particles (friction in pores → heat)', kw: ['kinetic', 'friction', 'heat', 'velocity'] },
      { text: 'Particle velocity is zero at a rigid wall and maximum at λ/4 from it', kw: ['λ ?/ ?4', 'lambda ?/ ?4', '1/4', 'quarter', 'maximum', 'max'] },
      { text: 'High frequencies (short λ) reach max velocity inside a thin layer → absorbed well', kw: ['high', 'short'] },
      { text: 'Thicker material (or an air gap behind it) improves low-frequency absorption', kw: ['thick', 'low', 'air gap', 'space'] },
    ], 'Sound is the vibration of air molecules, so the energy to remove is kinetic (½mv²); porous materials convert it to heat by friction. Particle velocity peaks a quarter wavelength from a rigid backing, so a thin layer catches short (high-frequency) waves, while low frequencies need more thickness or an air gap.', { source: 'Final review Q5' }),
    () => concept('What is NRC and how is it calculated? What does it not tell you?', [
      { text: 'Single-number rating of a material\'s absorption over the speech range', kw: ['single', 'number', 'speech'] },
      { text: 'Average of α at 250, 500, 1000 and 2000 Hz', kw: ['250', '500', '1000|1 ?k', '2000|2 ?k'] },
      { text: 'Rounded to the nearest 0.05', kw: ['0\\.05', 'round'] },
      { text: 'Hides low-frequency (125 Hz) and high-frequency behavior', kw: ['low', '125', 'hide', 'not'] },
    ], 'NRC is the average of α at 250, 500, 1k and 2k Hz, rounded to the nearest 0.05 — one number for the speech range. It ignores 125 Hz and 4 kHz, so two materials with the same NRC can behave very differently at low frequency.'),
    () => concept('What does the weighted average absorption coefficient ᾱ represent? How is it calculated, why isn\'t it a simple average, and what are its units?', [
      { text: 'Average fraction of incident sound energy absorbed by the room surfaces', kw: ['fraction', 'average', 'absorbed', 'room'] },
      { text: 'ᾱ = Σ αᵢSᵢ / Σ Sᵢ (area-weighted)', kw: ['Σ', 'sum', 'area', 'weight'] },
      { text: 'Not a simple average because each material covers a different area', kw: ['area', 'cover', 'amount', 'different'] },
      { text: 'Dimensionless (no units)', kw: ['dimensionless', 'no unit', 'unitless', 'none'] },
    ], 'ᾱ is the room\'s area-weighted absorption coefficient, Σ αᵢSᵢ / Σ Sᵢ. It is weighted because a finish that covers more area absorbs more. It is dimensionless.'),
    () => choice('Which absorber type is most effective at <b>low</b> frequencies?', ['Porous (e.g. 1-inch fiberglass)', 'Panel / membrane', 'Carpet on concrete', 'Fabric-wrapped thin board'], 1, 'Panel absorbers (a thin panel over an air space) resonate at low frequencies.'),
    () => choice('If a volume (Helmholtz) absorber must absorb a lot of sound at <b>one specific</b> frequency, should absorptive material be added to its cavity?', ['Yes — it raises the peak', 'No — it broadens the band but lowers the peak', 'Only for frequencies above 2 kHz', 'It makes no difference'], 1, 'Absorption in the cavity damps the resonance: wider bandwidth, lower peak. For one target frequency, leave the cavity empty.', { source: 'Topic 3 TopHat' }),
  ];
  add({ id: 'ae309.t3_concepts', topic: 'T3', name: 'Absorber types & porous thickness', weight: 1.3, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T3C) });

  // ---- Topic 4 ----
  function rtProblem(rng, opts) {
    const canon = opts && opts.canon;
    let sys, Lr, Wr, Hr, band, mats;
    if (canon === 'q6') {
      sys = 'IP'; Lr = 10; Wr = 20; Hr = 10; band = 1000;
      mats = [{ n: 'Floor — very plush carpet', S: 200, a: 0.9 }, { n: 'Walls + ceiling — painted gypsum board', S: 800, a: 0.1 }];
    } else if (canon === 'ex2') {
      sys = 'IP'; Lr = 45; Wr = 25; Hr = 10; band = 500;
      mats = [{ n: 'Front & back walls — painted CMU', S: 900, a: 0.06 }, { n: 'Side walls — gypsum on studs', S: 500, a: 0.05 }, { n: 'Ceiling — plaster', S: 1125, a: 0.02 }, { n: 'Floor — wood on joists', S: 1125, a: 0.1 }];
    } else {
      sys = rng.chance(0.35) ? 'SI' : 'IP';
      band = rng.pick([500, 1000, 2000, 4000]);
      for (let tries = 0; tries < 40; tries++) {
        Lr = sys === 'SI' ? rng.int(6, 20) : rng.int(15, 60); Wr = sys === 'SI' ? rng.int(4, 14) : rng.int(12, 40); Hr = sys === 'SI' ? rng.pick([2.5, 3, 3.5, 4, 5]) : rng.pick([8, 9, 10, 12, 15]);
        const fl = Lr * Wr, long = 2 * Lr * Hr, short = 2 * Wr * Hr;
        const absorb = rng.chance(0.5);
        mats = [
          { n: 'Floor — ' + (absorb ? 'carpet on pad' : rng.pick(['vinyl tile on concrete', 'wood on joists', 'sealed concrete'])), S: fl, a: absorb ? rng.pick([0.37, 0.45, 0.6, 0.65]) : rng.pick([0.02, 0.03, 0.06, 0.1]) },
          { n: 'Ceiling — ' + (absorb || rng.chance(0.5) ? 'acoustical ceiling tile' : 'plaster'), S: fl, a: 0 },
          { n: 'Long walls — ' + rng.pick(['painted CMU', 'gypsum on studs']), S: long, a: rng.pick([0.04, 0.05, 0.06, 0.07, 0.08]) },
          { n: 'End walls — ' + rng.pick(['painted CMU', 'gypsum on studs', 'glass']), S: short, a: rng.pick([0.03, 0.04, 0.05, 0.1]) },
        ];
        mats[1].a = mats[1].n.includes('tile') ? rng.pick([0.55, 0.7, 0.75, 0.85, 0.9]) : rng.pick([0.02, 0.03, 0.04]);
        const S = mats.reduce((s, m) => s + m.S, 0), ab = mats.reduce((s, m) => s + m.S * m.a, 0) / S;
        if (Math.abs(ab - 0.2) > 0.03) break;
      }
    }
    const V = Lr * Wr * Hr, S = mats.reduce((s, m) => s + m.S, 0), A = mats.reduce((s, m) => s + m.S * m.a, 0), ab = A / S;
    const aa = AIR[sys][band], air = 4 * aa * V, b = B[sys];
    const sab = (b * V) / (S * ab + air), ey = (b * V) / (-S * Math.log(1 - ab) + air);
    const useEy = ab > 0.2;
    const RT = useEy ? ey : sab;
    return { sys, Lr, Wr, Hr, band, mats, V, S, A, ab, aa, air, b, sab, ey, useEy, RT };
  }
  M.ae309_rtProblem = rtProblem; // exposed for tests

  add({ id: 'ae309.t4_rt', topic: 'T4', name: 'Reverberation time calculation', weight: 2.2, cat: 'L', family: 'rt', gen(rng) {
    const canon = rng.chance(0.18) ? rng.pick(['q6', 'ex2']) : null;
    const P = rtProblem(rng, { canon });
    const u = P.sys === 'SI' ? { L: 'm', V: U.m3, S: U.m2, A: U.msab } : { L: 'ft', V: U.ft3, S: U.ft2, A: U.sab };
    const tbl = '<table class="mini"><tr><th>Surface</th><th>α<sub>' + (P.band >= 1000 ? P.band / 1000 + 'k' : P.band) + '</sub></th></tr>' + P.mats.map((m) => '<tr><td>' + m.n + (canon === 'ex2' ? ' (' + m.S + ' ft²)' : '') + '</td><td>' + m.a.toFixed(2) + '</td></tr>').join('') + '</table>';
    const other = P.useEy ? P.sab : P.ey;
    const rtTraps = [];
    if (Math.abs(other - P.RT) / P.RT > 0.025) rtTraps.push({ id: P.useEy ? 'sabine_siren' : 'eyring_ghost', value: other });
    const noAir = P.useEy ? (P.b * P.V) / (-P.S * Math.log(1 - P.ab)) : (P.b * P.V) / (P.S * P.ab);
    if (Math.abs(noAir - P.RT) / P.RT > 0.015) rtTraps.push({ id: 'air_thief', value: noAir });
    const wrongB = (P.sys === 'IP' ? 0.16 : 0.049) / P.b * P.RT;
    rtTraps.push({ id: 'wrong_b', value: wrongB });
    return { surface: P.sys + (P.useEy ? '-eyring' : '-sabine'), cat: 'L', points: 10, source: canon === 'q6' ? 'Final review Q6 (classroom 10×20×10)' : canon === 'ex2' ? 'Topic 4 notes, RT Example 2' : null,
      prompt: 'Room: <b>' + P.Lr + ' × ' + P.Wr + ' × ' + P.Hr + ' ' + u.L + '</b>. Find the reverberation time at <b>' + fmtHz(P.band) + '</b>.' + tbl,
      triage: { q: 'Before computing RT, what decides the equation?', a: 'ᾱ: Sabine if ᾱ < 0.2, Norris–Eyring if ᾱ > 0.2. B = ' + P.b + ' (' + (P.sys === 'SI' ? 'metric' : 'imperial') + '); add 4a_aV with a_a for ' + fmtHz(P.band) + '.' },
      steps: [
        num({ label: 'V', answer: P.V, units: units(u.V, [u.S, u.A, U.none]) }),
        num({ label: 'S_T', answer: P.S, units: units(u.S, [u.V, u.A, U.none]) }),
        { kind: 'num', label: 'ᾱ', answer: P.ab, tol: { abs: 0.0051 }, units: units(U.none, [u.A, u.S, U.dB]), traps: [{ id: 'even_handed', value: P.mats.reduce((s, m) => s + m.a, 0) / P.mats.length }] },
        { kind: 'choice', label: 'Equation', options: ['Sabine', 'Norris–Eyring'], answer: P.useEy ? 1 : 0, traps: [{ id: P.useEy ? 'sabine_siren' : 'eyring_ghost', value: P.useEy ? 0 : 1 }] },
        num({ label: '4a_aV', answer: P.air, tol: { rel: 0.02 }, units: units(u.A, [u.V, U.none, U.s]), traps: [{ id: 'wrong_b', value: 4 * AIR[P.sys === 'IP' ? 'SI' : 'IP'][P.band] * P.V }] }),
        num({ label: 'RT', answer: P.RT, tol: { rel: 0.02 }, units: units(U.s, [U.ms, U.Hz, U.none]), traps: rtTraps }),
      ],
      solution: eq('V = ' + P.Lr + '·' + P.Wr + '·' + P.Hr + ' = ' + P.V + ' ' + u.V + ';  S_T = ' + P.S + ' ' + u.S,
        'ᾱ = Σ αS / S_T = ' + plain(P.A, 4) + ' / ' + P.S + ' = ' + P.ab.toFixed(4) + (P.useEy ? ' > 0.2 → Norris–Eyring' : ' < 0.2 → Sabine'),
        '4a_aV = 4 · ' + sig(P.aa, 3) + ' · ' + P.V + ' = ' + plain(P.air, 3) + ' ' + u.A,
        P.useEy ? 'RT = BV / (−S_T ln(1 − ᾱ) + 4a_aV) = ' + P.b + '·' + P.V + ' / (−' + P.S + '·ln(' + (1 - P.ab).toFixed(4) + ') + ' + plain(P.air, 3) + ')' : 'RT = BV / (S_T ᾱ + 4a_aV) = ' + P.b + '·' + P.V + ' / (' + plain(P.A, 4) + ' + ' + plain(P.air, 3) + ')',
        '= <b>' + plain(P.RT, 3) + ' s</b>' + (rtTraps.length && rtTraps[0].id !== 'air_thief' && rtTraps[0].id !== 'wrong_b' ? '   (other equation would give ' + plain(other, 3) + ' s)' : '')) };
  } });

  add({ id: 'ae309.t4_atotal', topic: 'T4', name: 'Total absorption incl. air', weight: 0.9, cat: 'S', family: 'rt', gen(rng) {
    const P = rtProblem(rng, {});
    const u = P.sys === 'SI' ? { L: 'm', A: U.msab } : { L: 'ft', A: U.sab };
    return { surface: P.sys, prompt: 'A ' + P.Lr + ' × ' + P.Wr + ' × ' + P.Hr + ' ' + u.L + ' room has Σ αᵢSᵢ = <b>' + plain(P.A, 4) + ' ' + (P.sys === 'SI' ? 'metric sabins' : 'sabins') + '</b> at ' + fmtHz(P.band) + '. Find the total absorption A_Total including air.',
      steps: [num({ label: '4a_aV', answer: P.air, tol: { rel: 0.02 }, units: units(u.A, [U.none, U.s, P.sys === 'SI' ? U.m3 : U.ft3]), traps: [{ id: 'air_thief', value: P.aa * P.V }, { id: 'wrong_b', value: 4 * AIR[P.sys === 'IP' ? 'SI' : 'IP'][P.band] * P.V }] }),
        num({ label: 'A_Total', answer: P.A + P.air, tol: { rel: 0.0051 }, units: units(u.A, [U.none, U.s, P.sys === 'SI' ? U.m3 : U.ft3]), traps: [{ id: 'air_thief', value: P.A }, { id: 'air_thief', value: P.A + P.aa * P.V }] })],
      solution: eq('A_Total = Σ αᵢSᵢ + 4a_aV = ' + plain(P.A, 4) + ' + 4·' + sig(P.aa, 3) + '·' + P.V + ' = <b>' + plain(P.A + P.air, 4) + ' ' + (P.sys === 'SI' ? 'metric sabins' : 'sabins') + '</b>') };
  } });

  add({ id: 'ae309.t4_design', topic: 'T4', name: 'Design target RT (chart)', weight: 1.0, cat: 'S', family: 'rt', gen(rng) {
    const canon = rng.chance(0.15);
    const use = canon ? 'opera theater' : rng.pick(Object.keys(RTLINES));
    const [[x1], [x2]] = RTLINES[use];
    const Vk = canon ? 175 / 35.315 : Math.pow(10, Math.log10(x1) + (0.1 + rng.next() * 0.8) * (Math.log10(x2) - Math.log10(x1)));
    const ft = canon || rng.chance(0.5);
    const shown = ft ? Math.round(Vk * 35.315 / 5) * 5 : +Vk.toFixed(1);
    const VkUsed = ft ? shown / 35.315 : shown;
    const rt = rtTarget(use, VkUsed);
    return { surface: ft ? 'ft' : 'm', source: canon ? 'Topic 4 TopHat (opera, 175,000 ft³)' : null,
      prompt: 'Using the design-target chart, what is the suggested RT (500 Hz / 1 kHz) for a <b>' + use + '</b> of <b>' + (ft ? (shown * 1000).toLocaleString() + ' ft³' : (shown * 1000).toLocaleString() + ' m³') + '</b>?' + rtSvg(),
      steps: [{ kind: 'num', label: 'Design RT', answer: rt, tol: { abs: 0.1 }, units: units(U.s, [U.ms, U.Hz]) }],
      solution: '<p>' + (ft ? (shown * 1000).toLocaleString() + ' ft³ = ' + (VkUsed * 1000).toFixed(0) + ' m³. ' : '') + 'Reading the ' + use + ' line at that volume gives about <b>' + rt.toFixed(2) + ' s</b> (chart reading, ±0.1 s). Design targets depend on use and volume: bigger rooms and music get longer targets.</p>' };
  } });

  const T4C = [
    () => concept('How does sound behave differently outdoors vs. indoors, and which specific properties of a room influence how sound decays?', [
      { text: 'Outdoors (free field) sound travels away and does not return; indoors surfaces reflect it so it persists/builds up', kw: ['reflect', 'bounce', 'persist', 'linger', 'return'] },
      { text: 'Volume', kw: ['volume', 'size'] },
      { text: 'Amount (and distribution) of absorption / surface finishes', kw: ['absor', 'finish', 'material'] },
      { text: 'Geometry/shape and surface roughness (diffusion)', kw: ['geometr', 'shape', 'rough', 'smooth', 'diffus'] },
    ], 'Outdoors, sound radiates away with no return; indoors, every surface reflects part of it so it lingers. Decay depends on room volume, the absorption of the finishes, geometry, and whether surfaces are rough or smooth.'),
    () => concept('Sketch/describe a room impulse response. What are its three parts, and what is "early sound energy"?', [
      { text: 'Plot of level (pressure) vs. time for a specific source and receiver location', kw: ['time', 'source', 'receiver', 'location'] },
      { text: 'Direct sound arrives first', kw: ['direct'] },
      { text: 'Early reflections: first 1–3 reflections, integrated by the brain (≈ first 50–80 ms)', kw: ['early', '1-3', '50', '80'] },
      { text: 'Late reflections = reverberation: dense, decaying tail', kw: ['late', 'reverber', 'dense', 'decay'] },
      { text: 'Early sound energy = direct sound + early reflections', kw: ['direct.*early', 'early.*direct'] },
    ], 'An impulse response is level vs. time for one source–receiver pair: direct sound, then sparse early reflections (1–3 bounces, fused by the brain), then the dense decaying late reflections (reverberation). Early energy = direct + early reflections.'),
    () => concept('What are the differences between reverberation and echoes, both perceptually and on an impulse-response plot?', [
      { text: 'Echo: a distinct, audible repetition after a long time delay', kw: ['distinct', 'delay', 'repeti', 'separate'] },
      { text: 'On the IR an echo is a spike much higher than neighbouring reflections, well after the direct sound', kw: ['spike', 'higher', 'amplitude', 'peak'] },
      { text: 'Echoes come from strong specular reflections off distant hard (often concave) surfaces; annoying', kw: ['specular', 'concave', 'hard', 'distract', 'annoy'] },
      { text: 'Reverberation: gradual, uniform decay of dense reflections; heard as sound lingering (reverberance), reflections not individually heard', kw: ['gradual', 'uniform', 'smooth', 'linger', 'decay'] },
    ], 'An echo is a distinct repetition after a long delay — on the IR, an isolated spike well above its neighbours, usually from a hard or concave surface. Reverberation is a smooth decay of many dense reflections that the ear hears as lingering, not as separate repeats.'),
    () => concept('What is the difference between reverberation time and reverberance?', [
      { text: 'RT is a physical, measurable quantity: time for sound to decay 60 dB', kw: ['60', 'measur', 'time', 'physical', 'quantit'] },
      { text: 'Reverberance is the perceptual (subjective) attribute — how reverberant it sounds', kw: ['percept', 'subjective', 'perceiv', 'sound', 'hear'] },
    ], 'RT is the measurable time for a 60 dB decay. Reverberance is how reverberant a room is perceived to be — the subjective attribute that RT tries to quantify.'),
    () => concept('Define reverberation time. Who first quantified it and how?', [
      { text: 'Time for the sound level to decay 60 dB after the source stops', kw: ['60'] },
      { text: 'Wallace Clement Sabine (~1898–1900)', kw: ['sabine'] },
      { text: 'Empirical: organ pipes, his ears and a stopwatch; 60 dB somewhat arbitrary', kw: ['organ', 'stopwatch', 'ear', 'empiric'] },
    ], 'RT is the time for the level to fall 60 dB after the source stops. Sabine first quantified it empirically around 1900 using organ pipes, his ears and a stopwatch.'),
    () => concept('When are the RT equations valid to use? What are the underlying assumptions? When is Sabine vs. Norris–Eyring best?', [
      { text: 'Assume a diffuse sound field', kw: ['diffuse'] },
      { text: 'Absorption distributed evenly through the room', kw: ['even', 'uniform', 'distribut'] },
      { text: 'Work for small/medium, simply-proportioned rooms (classrooms), not large halls', kw: ['small', 'medium', 'classroom', 'simple', 'proportion'] },
      { text: 'They ignore where absorbers are placed (edges, spacing)', kw: ['place', 'location', 'position', 'edge', 'arrange'] },
      { text: 'Sabine for ᾱ < 0.2; Norris–Eyring for ᾱ > 0.2', kw: ['0?\\.2'] },
    ], 'They assume a diffuse field with absorption evenly distributed, so they suit small-to-medium, simply shaped rooms, not concert halls, and they ignore absorber placement. Use Sabine when ᾱ < 0.2 and Norris–Eyring when ᾱ > 0.2.'),
    () => concept('How does excessive reverberation time affect speech intelligibility? Is some reverberation necessary?', [
      { text: 'Late reflections of one syllable overlap and mask the next syllable', kw: ['mask', 'syllable', 'overlap', 'cover'] },
      { text: 'Too long RT reduces speech intelligibility', kw: ['reduc', 'lower', 'poor', 'decreas'] },
      { text: 'Some reverberation (early reflections) reinforces the direct sound and helps', kw: ['early', 'reinforc', 'support', 'help'] },
      { text: 'Anechoic (no reverberation) rooms also have poor intelligibility', kw: ['anechoic', 'absence', 'none', 'too little', 'dead'] },
      { text: 'Speaking more slowly helps in reverberant rooms', kw: ['slow'] },
    ], 'Long RT lets the decaying sound of one syllable mask the next, lowering intelligibility (speaking slowly helps). But some reverberation is needed: early reflections reinforce the direct sound, and anechoic rooms are poor for speech too.'),
    () => choice('In a highly reverberant space, sound <b>buildup</b> is relatively ___ and sound <b>decay</b> is relatively ___.', ['Slow / slow', 'Fast / fast', 'Slow / fast', 'Fast / slow'], 3, 'Buildup is fast; decay takes much longer — think of PA announcements in an arena.', { source: 'Topic 4 TopHat' }),
    () => choice('Which surface shape tends to <b>concentrate</b> sound in one location?', ['Convex', 'Concave', 'Flat', 'Irregular'], 1, 'Concave surfaces focus reflections, which can produce echoes and hot spots.', { source: 'Topic 4 TopHat' }),
    () => choice('True or false: "Reverberation" and "echoes" are essentially the same.', ['True', 'False'], 1, 'False. Echoes are distinct delayed repetitions; reverberation is a gradual decay of many reflections.', { source: 'Topic 4 TopHat' }),
    () => choice('True or false: similar RTs work well for both amplified and unamplified music.', ['True', 'False'], 1, 'False. Unamplified music benefits from more reverberation; amplified music needs a shorter RT for clarity.', { source: 'Topic 4 TopHat' }),
    () => choice('A classroom has ᾱ = 0.0586 and RT = 2.48 s. Which RT equation should be used, and is the RT appropriate for a classroom?', ['Sabine; yes, appropriate', 'Sabine; no, far too long for speech', 'Norris–Eyring; no, too long', 'Norris–Eyring; yes'], 1, 'ᾱ < 0.2 → Sabine. 2.48 s is far above speech targets (about 0.5–0.8 s for a room this size), so it needs absorption.', { source: 'Topic 4 notes, Example 2' }),
  ];
  add({ id: 'ae309.t4_concepts', topic: 'T4', name: 'Room acoustics & RT concepts', weight: 2.0, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T4C) });

  // ---- Topic 5a ----
  add({ id: 'ae309.t5_tltau', topic: 'T5a', name: 'TL ↔ τ', weight: 1.4, cat: 'S', family: 'tl', gen(rng) {
    if (rng.chance(0.5)) {
      const TL = rng.int(18, 65);
      const tau = Math.pow(10, -TL / 10);
      return { surface: 'TL→τ', prompt: 'A partition has <b>TL = ' + TL + ' dB</b> at ' + fmtHz(rng.pick([250, 500, 1000])) + '. What is its transmission coefficient τ?',
        triage: { q: 'Rearrange TL = 10 log(1/τ).', a: 'τ = 10^(−TL/10), dimensionless, between 0 and 1.' },
        steps: [num({ label: 'τ', answer: tau, units: units(U.none, [U.dB, U.sab, '%']), traps: [{ id: 'sign_flip', value: Math.pow(10, TL / 10) }, { id: 'ten_log', value: Math.pow(10, -TL / 20) }] })],
        solution: eq('τ = 10^(−TL/10) = 10^(−' + TL + '/10) = <b>' + sig(tau, 3) + '</b>') };
    }
    const exp = rng.int(-7, -2), mant = rng.pick([1, 1.5, 2, 2.5, 3.16, 4, 5, 6.3, 8]);
    const tau = mant * Math.pow(10, exp), TL = 10 * log10(1 / tau);
    return { surface: 'τ→TL', prompt: 'A door has a transmission coefficient <b>τ = ' + sig(tau, 3) + '</b> at 1000 Hz. What is its TL?',
      steps: [dbStep({ label: 'TL', answer: TL, units: units(U.dB, [U.Lp, U.Lw, U.none]), traps: [{ id: 'ten_log', value: 20 * log10(1 / tau) }, { id: 'sign_flip', value: 10 * log10(tau) }] })],
      solution: eq('TL = 10 log₁₀(1/τ) = 10 log₁₀(1 / ' + sig(tau, 3) + ') = ' + TL.toFixed(2) + ' → <b>' + Math.round(TL) + ' dB</b>') + '<p class="aside">TL is a level difference, so it needs no reference. τ = 1 (100% transmitted) gives TL = 0 dB.</p>' };
  } });

  add({ id: 'ae309.t5_mass', topic: 'T5a', name: 'Mass law', weight: 1.5, cat: 'S', family: 'dbrules', gen(rng) {
    const s = rng.pick(['calc', 'calc', 'chain', 'density']);
    if (s === 'calc') {
      const f = rng.pick([125, 250, 500, 1000, 2000]), ms = rng.pick([10, 12, 20, 25, 40, 50, 100, 150, 240, 400]);
      const TL = 20 * log10(f) + 20 * log10(ms) - 47;
      return { surface: s, prompt: 'Use the mass law to estimate the TL of a single-leaf partition with surface density <b>m_s = ' + ms + ' kg/m²</b> at <b>' + fmtHz(f) + '</b>.',
        steps: [dbStep({ label: 'TL', answer: TL, units: units(U.dB, [U.Lp, U.Lw, U.kgm2]), traps: [{ id: 'half_mass', value: 10 * log10(f) + 10 * log10(ms) - 47 }, { id: 'half_mass', value: 20 * log10(f) + 10 * log10(ms) - 47 }] })],
        solution: eq('TL = 20 log₁₀(f) + 20 log₁₀(m_s) − 47 = 20 log₁₀(' + f + ') + 20 log₁₀(' + ms + ') − 47', '= ' + TL.toFixed(2) + ' → <b>' + Math.round(TL) + ' dB</b>') };
    }
    if (s === 'density') {
      const rho = rng.pick([2400, 2300, 2500, 7800, 800]), t = rng.pick([0.006, 0.0127, 0.1, 0.15, 0.2]);
      const ms = rho * t, f = rng.pick([250, 500, 1000]);
      const TL = 20 * log10(f) + 20 * log10(ms) - 47;
      return { surface: s, prompt: 'A panel of density <b>' + rho + ' kg/m³</b> is <b>' + (t * 1000).toFixed(1) + ' mm</b> thick. Find m_s and the mass-law TL at ' + fmtHz(f) + '.',
        steps: [num({ label: 'm_s', answer: ms, units: units(U.kgm2, ['kg/m³', 'lb/ft²', U.dB]), traps: [{ id: 'wrong_b', value: rho * t * 1000 }] }),
          dbStep({ label: 'TL', answer: TL, units: units(U.dB, [U.Lp, U.kgm2]), traps: [{ id: 'half_mass', value: 10 * log10(f) + 10 * log10(ms) - 47 }] })],
        solution: eq('m_s = ρ · thickness = ' + rho + ' · ' + t + ' = ' + plain(ms, 3) + ' kg/m²', 'TL = 20 log(' + f + ') + 20 log(' + plain(ms, 3) + ') − 47 = <b>' + Math.round(TL) + ' dB</b>') };
    }
    const TL1 = rng.int(30, 45), k = rng.pick([2, 4, 8]);
    const TL = TL1 + 20 * log10(k);
    return { surface: s, source: 'Topic 5a notes, mass-law example', prompt: 'A 1-inch single-leaf partition has TL = <b>' + TL1 + ' dB</b>. Following the mass law, what is the TL if it is made <b>' + k + ' inches</b> thick (same material, same frequency)?',
      steps: [dbStep({ label: 'TL', answer: TL, units: units(U.dB, [U.Lp, U.Lw]), traps: [{ id: 'half_mass', value: TL1 + 10 * log10(k) }, { id: 'half_mass', value: TL1 * k }] })],
      solution: eq('TL₂ = TL₁ + 20 log₁₀(' + k + ') = ' + TL1 + ' + ' + (20 * log10(k)).toFixed(1) + ' = <b>' + Math.round(TL) + ' dB</b>') + '<p class="aside">Law of diminishing returns: every +6 dB costs a doubling of mass (thickness), cost and lost floor space.</p>' };
  } });

  function compTL(parts) { const S = parts.reduce((s, p) => s + p.S, 0); const ts = parts.reduce((s, p) => s + p.S * p.tau, 0); return 10 * log10(S / ts); }
  add({ id: 'ae309.t5_comp', topic: 'T5a', name: 'Composite TL (weak elements, gaps)', weight: 1.9, cat: 'L', family: 'tl', gen(rng) {
    const s = rng.pick(['window', 'door-gap', 'window', 'canon']);
    if (s === 'door-gap' || s === 'canon') {
      const TLd = s === 'canon' ? 32 : rng.int(25, 40), pct = s === 'canon' ? rng.pick([2, 1]) : rng.pick([0.5, 1, 2, 3, 5]);
      const Sd = 21, Sg = (Sd * pct) / 100, Sdoor = Sd - Sg;
      const tau = Math.pow(10, -TLd / 10);
      const TL = compTL([{ S: Sdoor, tau }, { S: Sg, tau: 1 }]);
      return { surface: 'gap', cat: 'L', points: 7, source: s === 'canon' ? 'Topic 5a notes, door with ' + pct + '% opening' : null,
        prompt: 'A 3′ × 7′ door with a potential TL of <b>' + TLd + ' dB</b> has a <b>' + pct + '%</b> opening (the bottom is not sealed). What is the actual TL of the installed door?',
        triage: { q: 'What is τ for an opening?', a: 'τ = 1 (all sound passes), so TL_opening = 0 dB. Area-weight τ, not TL.' },
        steps: [num({ label: 'τ_door', answer: tau, units: units(U.none, [U.dB, '%']), traps: [{ id: 'sign_flip', value: Math.pow(10, TLd / 10) }] }),
          num({ label: 'Opening area', answer: Sg, units: units(U.ft2, [U.ft, '%']) }),
          dbStep({ label: 'TL_composite', answer: TL, units: units(U.dB, [U.Lp, U.none]), traps: [{ id: 'area_averager', value: (Sdoor * TLd) / Sd }] })],
        solution: eq('τ_door = 10^(−' + TLd + '/10) = ' + sig(tau, 3) + ';  opening: τ = 1, S = ' + pct + '% · 21 = ' + plain(Sg, 3) + ' ft²',
          'TL = 10 log(ΣS / ΣτS) = 10 log(21 / (' + plain(Sdoor, 4) + '·' + sig(tau, 3) + ' + ' + plain(Sg, 3) + '·1))', '= ' + TL.toFixed(2) + ' → <b>' + Math.round(TL) + ' dB</b>') + '<p class="aside">A ' + pct + '% gap drops the door from ' + TLd + ' to ' + Math.round(TL) + ' dB. Weak elements dominate.</p>' };
    }
    const Ww = rng.pick([10, 12, 15, 20, 25]), Hw = rng.pick([8, 9, 10, 12]);
    const Swall = Ww * Hw;
    const win = rng.pick([[3, 4], [4, 5], [4, 6], [5, 6], [6, 8]]);
    const Swin = win[0] * win[1];
    const TLw = rng.int(42, 58), TLg = rng.int(22, 32);
    const tw = Math.pow(10, -TLw / 10), tg = Math.pow(10, -TLg / 10);
    const TL = compTL([{ S: Swall - Swin, tau: tw }, { S: Swin, tau: tg }]);
    const areaAvg = ((Swall - Swin) * TLw + Swin * TLg) / Swall;
    return { surface: 'window', cat: 'L', points: 8,
      prompt: 'An exterior wall is <b>' + Ww + ' ft × ' + Hw + ' ft</b> (TL = ' + TLw + ' dB) and contains a <b>' + win[0] + ' ft × ' + win[1] + ' ft</b> window (TL = ' + TLg + ' dB). Find the composite TL.',
      triage: { q: 'What do you area-weight?', a: 'Transmission coefficients τ, not TL. Use the net wall area (subtract the window).' },
      steps: [num({ label: 'τ_wall', answer: tw, units: units(U.none, [U.dB, U.ft2]), traps: [{ id: 'sign_flip', value: 1 / tw }] }),
        num({ label: 'τ_window', answer: tg, units: units(U.none, [U.dB, U.ft2]), traps: [{ id: 'sign_flip', value: 1 / tg }] }),
        dbStep({ label: 'TL_composite', answer: TL, units: units(U.dB, [U.Lp, U.none]), traps: [{ id: 'area_averager', value: areaAvg }, { id: 'area_averager', value: (TLw + TLg) / 2 }, { id: 'area_averager', value: compTL([{ S: Swall, tau: tw }, { S: Swin, tau: tg }]) }] })],
      solution: eq('Net wall S = ' + Swall + ' − ' + Swin + ' = ' + (Swall - Swin) + ' ft²;  τ_wall = 10^(−' + TLw + '/10) = ' + sig(tw, 3) + ';  τ_win = 10^(−' + TLg + '/10) = ' + sig(tg, 3),
        'TL = 10 log(' + Swall + ' / (' + (Swall - Swin) + '·' + sig(tw, 3) + ' + ' + Swin + '·' + sig(tg, 3) + '))', '= ' + TL.toFixed(2) + ' → <b>' + Math.round(TL) + ' dB</b>   (area-averaged TL would wrongly give ' + areaAvg.toFixed(1) + ')') };
  } });

  add({ id: 'ae309.t5_meas', topic: 'T5a', name: 'TL from measurements (NR, A_RR)', weight: 2.0, cat: 'L', family: 'tl', gen(rng) {
    const given = rng.chance(0.3);
    const SI = !given && rng.chance(0.3);
    const SW = SI ? rng.pick([9, 10, 12, 15]) : rng.pick([80, 96, 100, 120, 150]);
    const LS = rng.int(85, 102), NR = rng.int(28, 52), LR = LS - NR;
    let A, V, RT, ab;
    if (given) { A = rng.pick([100, 150, 200, 250, 300]); }
    else {
      for (let i = 0; i < 30; i++) {
        const Lr = SI ? rng.int(4, 8) : rng.int(12, 25), Wr = SI ? rng.int(3, 6) : rng.int(10, 18), Hr = SI ? 3 : rng.pick([9, 10]);
        V = Lr * Wr * Hr; RT = +(0.45 + rng.next() * 0.9).toFixed(2);
        A = ((SI ? 0.16 : 0.049) * V) / RT;
        ab = A / (2 * (Lr * Wr + Lr * Hr + Wr * Hr));
        if (ab < 0.18) break;
      }
    }
    const TL = NR + 10 * log10(SW / A);
    const uA = SI ? U.msab : U.sab;
    const steps = [dbStep({ label: 'NR', answer: NR, units: units(U.dB, [U.Lp, U.Lw]) })];
    if (!given) steps.push(num({ label: 'A_RR', answer: A, units: units(uA, [SI ? U.sab : U.msab, U.none, U.s]), traps: [{ id: 'wrong_b', value: ((SI ? 0.049 : 0.16) * V) / RT }] }));
    steps.push(dbStep({ label: 'TL', answer: TL, units: units(U.dB, [U.Lp, U.Lw, U.none]), traps: [{ id: 'nr_impostor', value: NR }, { id: 'nr_impostor', value: NR - 10 * log10(SW / A) }] }));
    return { surface: given ? 'A-given' : SI ? 'SI' : 'IP', cat: 'L', points: given ? 5 : 8,
      prompt: 'Field TL test between two offices. Average levels: source room <b>L_S = ' + LS + ' dB</b>, receiving room <b>L_R = ' + LR + ' dB</b> (background noise is negligible). The common partition is <b>' + SW + ' ' + (SI ? 'm²' : 'ft²') + '</b>. ' + (given ? 'The receiving room has <b>A_RR = ' + A + ' sabins</b>.' : 'The receiving room volume is <b>' + V + ' ' + (SI ? 'm³' : 'ft³') + '</b> and its measured RT is <b>' + RT.toFixed(2) + ' s</b>. Use Sabine (ᾱ < 0.2) and neglect air absorption.') + ' Find the TL.',
      triage: { q: 'Which equation turns NR into TL, and which room\'s absorption?', a: 'TL = NR + 10 log(S_W / A_RR), using the RECEIVING room absorption (from its RT: A = BV/RT).' },
      steps,
      solution: eq('NR = L_S − L_R = ' + LS + ' − ' + LR + ' = ' + NR + ' dB',
        given ? 'A_RR = ' + A + ' sabins (given)' : 'A_RR = BV / RT = ' + (SI ? 0.16 : 0.049) + '·' + V + ' / ' + RT.toFixed(2) + ' = ' + plain(A, 3) + ' ' + (SI ? 'metric sabins' : 'sabins'),
        'TL = NR + 10 log₁₀(S_W / A_RR) = ' + NR + ' + 10 log₁₀(' + SW + ' / ' + plain(A, 3) + ') = ' + TL.toFixed(2) + ' → <b>' + Math.round(TL) + ' dB</b>') + '<p class="aside">More absorption in the receiving room lowers L_R and raises NR, but TL — a property of the wall — stays the same. The correction removes that room effect.</p>' };
  } });

  add({ id: 'ae309.t5_bnl', topic: 'T5a', name: 'Background noise in TL tests', weight: 0.8, cat: 'S', family: 'dbrules', gen(rng) {
    const thru = rng.int(40, 60), bnl = thru - rng.int(-2, 8);
    const meas = dbsum([thru, bnl]);
    const mr = Math.round(meas);
    const ans = 10 * log10(Math.pow(10, mr / 10) - Math.pow(10, bnl / 10));
    return { surface: 'bnl', prompt: 'During a TL test the receiving-room level is <b>' + mr + ' dB</b> with the loudspeaker on. With the loudspeaker off, the HVAC background noise in that room is <b>' + bnl + ' dB</b>. What level is due to sound through the wall alone?',
      steps: [num({ label: 'L_thru wall', answer: ans, tol: { abs: 0.6 }, sig: false, units: units(U.Lp, [U.dB, U.Lw]), traps: [{ id: 'arith_db', value: mr - bnl }] })],
      solution: eq('L_wall = 10 log₁₀(10^(' + mr + '/10) − 10^(' + bnl + '/10)) = <b>' + ans.toFixed(1) + ' dB</b>') + '<p class="aside">Decibels subtract in energy, not arithmetically. If background noise is close to (or louder than) the transmitted sound, the measurement is unreliable.</p>' };
  } });

  add({ id: 'ae309.t5_stc', topic: 'T5a', name: 'STC contour & deficiencies', weight: 2.0, cat: 'L', family: 'contour', gen(rng) {
    const s = rng.pick(['contour', 'check', 'check', 'find', 'canon']);
    const tbl = (tl, N) => '<table class="mini tight"><tr><th>Hz</th>' + STC_BANDS.map((f) => '<td>' + (f >= 1000 ? f / 1000 + 'k' : f) + '</td>').join('') + '</tr><tr><th>TL</th>' + tl.map((v) => '<td>' + v + '</td>').join('') + '</tr>' + (N != null ? '' : '') + '</table>';
    if (s === 'contour') {
      const N = rng.int(28, 62), i = rng.pick([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 12, 15]);
      const v = N + STC_OFF[i];
      return { surface: s, cat: 'S', prompt: 'On the standard <b>STC-' + N + '</b> contour, what is the value at <b>' + fmtHz(STC_BANDS[i]) + '</b>?',
        triage: { q: 'Slopes of the STC contour?', a: '125–400 Hz: +3 dB per 1/3-octave band; 400–1250 Hz: +1 dB per band; 1250–4000 Hz: flat. Value at 500 Hz = STC.' },
        steps: [{ kind: 'num', label: 'Contour value', answer: v, tol: { abs: 0.4 }, units: units(U.dB, [U.Lp, U.Hz]), traps: [{ id: 'surplus_counter', value: N }, { id: 'stc_twin', value: N - STC_OFF[i] }] }],
        solution: '<p>Relative to 500 Hz the STC contour is: 125 −16, 160 −13, 200 −10, 250 −7, 315 −4, 400 −1, 500 0, 630 +1, 800 +2, 1k +3, 1.25k–4k +4. So at ' + fmtHz(STC_BANDS[i]) + ': ' + N + ' ' + (STC_OFF[i] >= 0 ? '+ ' : '− ') + Math.abs(STC_OFF[i]) + ' = <b>' + v + ' dB</b>.</p>' + stcSvg(STC_BANDS.map((_, k) => N + STC_OFF[k]), N) };
    }
    let tl, trueN;
    if (s === 'canon') { tl = [34, 37, 43, 44, 43, 50, 54, 53, 58, 54, 52, 58, 56, 58, 52, 53]; trueN = 52; }
    else {
      const N0 = rng.int(32, 60);
      tl = STC_BANDS.map((_, i) => N0 + STC_OFF[i] + rng.int(-6, 5));
      if (rng.chance(0.35)) { const k = rng.int(3, 13); tl[k] -= rng.int(5, 9); } // a dip (coincidence or leak)
      trueN = stcOf(tl);
    }
    if (s === 'find') {
      const r = stcDef(tl, trueN), r1 = stcDef(tl, trueN + 1);
      return { surface: s, cat: 'L', points: 8, prompt: 'Find the STC rating of this partition.' + tbl(tl) + stcSvg(tl, null),
        triage: { q: 'What two rules must the contour satisfy?', a: 'Sum of deficiencies ≤ 32 dB and no single deficiency > 8 dB. STC = contour value at 500 Hz.' },
        steps: [{ kind: 'num', label: 'STC', answer: trueN, tol: { abs: 0.4 }, units: units('STC', [U.dB, U.Hz]), traps: [{ id: 'surplus_counter', value: tl[6] }, { id: 'surplus_counter', value: trueN + 1 }] }],
        solution: '<p>At STC-' + trueN + ': sum of deficiencies = ' + r.sum + ' dB, max = ' + r.max + ' dB → passes. At STC-' + (trueN + 1) + ': sum = ' + r1.sum + ', max = ' + r1.max + ' → fails' + (r1.max > 8 ? ' (single deficiency > 8 dB)' : ' (sum > 32 dB)') + '. So <b>STC-' + trueN + '</b>.</p>' + stcSvg(tl, trueN) };
    }
    const N = s === 'canon' ? 52 : trueN + rng.pick([0, 0, 1, 2, 3]);
    const r = stcDef(tl, N);
    const verdict = r.sum <= 32 && r.max <= 8 ? 0 : r.sum > 32 && r.max > 8 ? 3 : r.sum > 32 ? 1 : 2;
    const surplus = STC_BANDS.reduce((acc, _, i) => acc + (tl[i] - (N + STC_OFF[i])), 0);
    return { surface: s === 'canon' ? 'canon' : 'check', cat: 'L', points: 8, source: s === 'canon' ? 'Topic 5a notes, STC-52 example' : null,
      prompt: 'Determine whether this partition qualifies as <b>STC-' + N + '</b>.' + tbl(tl) + stcSvg(tl, N),
      triage: { q: 'What counts as a deficiency?', a: 'Only bands where TL is BELOW the contour; deficiency = contour − TL. Check sum ≤ 32 dB and every deficiency ≤ 8 dB.' },
      steps: [
        { kind: 'num', label: 'Number of bands with deficiencies', answer: r.d.filter((x) => x > 0).length, tol: { abs: 0.4 }, units: null },
        { kind: 'num', label: 'Sum of deficiencies', answer: r.sum, tol: { abs: 0.4 }, units: units(U.dB, [U.Lp, U.Hz]), traps: [{ id: 'surplus_counter', value: -surplus }] },
        { kind: 'num', label: 'Largest single deficiency', answer: r.max, tol: { abs: 0.4 }, units: units(U.dB, [U.Lp, U.Hz]) },
        { kind: 'choice', label: 'Verdict', options: ['Qualifies as STC-' + N, 'Fails — sum of deficiencies > 32 dB', 'Fails — a single deficiency > 8 dB', 'Fails — both rules'], answer: verdict, traps: [{ id: 'surplus_counter', value: verdict === 0 ? 1 : 0 }] },
      ],
      solution: '<table class="mini tight"><tr><th>Hz</th>' + STC_BANDS.map((f) => '<td>' + (f >= 1000 ? f / 1000 + 'k' : f) + '</td>').join('') + '</tr><tr><th>Contour</th>' + STC_BANDS.map((_, i) => '<td>' + (N + STC_OFF[i]) + '</td>').join('') + '</tr><tr><th>TL</th>' + tl.map((v) => '<td>' + v + '</td>').join('') + '</tr><tr><th>Def.</th>' + r.d.map((v) => '<td class="' + (v > 8 ? 'bad' : v > 0 ? 'warn' : '') + '">' + (v || '–') + '</td>').join('') + '</tr></table><p>Sum = <b>' + r.sum + ' dB</b>, max = <b>' + r.max + ' dB</b> → ' + ['qualifies', 'fails (sum > 32)', 'fails (a deficiency > 8)', 'fails (both)'][verdict] + '. Actual rating: STC-' + trueN + '.</p>' };
  } });

  const T5C = [
    () => concept('What are the paths for airborne vs. structure-borne sound sources? Give examples of each.', [
      { text: 'Airborne: sound radiated into air travels through the air and through the partition (air → partition → air)', kw: ['air', 'through', 'partition'] },
      { text: 'Airborne-only examples: speech, TV/loudspeakers, hand-held instruments', kw: ['speech', 'voice', 'tv', 'loudspeaker', 'speaker', 'instrument'] },
      { text: 'Structure-borne: source directly excites the structure — footfalls/impacts, machinery rigidly attached to the floor', kw: ['footfall', 'impact', 'walk', 'machin', 'attach', 'structure'] },
      { text: 'Vibration travels through the building structure and is re-radiated as airborne sound elsewhere', kw: ['vibrat', 'radiat', 'travel', 'throughout'] },
    ], 'Airborne sound travels through air to a partition, drives it, and is re-radiated (speech, TV, instruments). Structure-borne sources (footfalls, rigidly mounted machinery) inject vibration into the structure, which spreads through the building and radiates as airborne noise far away.'),
    () => concept('What is a mode of vibration, and which material properties affect modes? What happens to TL at resonance, and how does damping change it?', [
      { text: 'A mode = a pattern of motion a system naturally has at a natural frequency', kw: ['pattern', 'natural', 'shape'] },
      { text: 'Depends on stiffness, mass and damping (and dimensions/supports)', kw: ['stiff', 'mass', 'damp'] },
      { text: 'Driven at a natural frequency, amplitude becomes very large → TL drops', kw: ['large', 'amplitude', 'drop', 'decreas', 'low'] },
      { text: 'Damping removes energy and reduces the dip', kw: ['damp', 'remov', 'reduc', 'less'] },
    ], 'A mode is a natural pattern of motion at a natural frequency, set by stiffness, mass and damping. When sound drives a panel at resonance it moves a lot, so TL drops; damping removes energy and shrinks that dip.', { source: 'Final review Q7' }),
    () => concept('Explain the mass law: its relevance to the TL of an ideal single-leaf partition, the law of diminishing returns, and its assumptions.', [
      { text: 'TL = 20 log f + 20 log m_s − 47: TL grows with surface mass and frequency', kw: ['20 ?log', 'mass', 'frequenc'] },
      { text: 'Doubling mass (or thickness, or frequency) gives only +6 dB', kw: ['6', 'doubl'] },
      { text: 'Diminishing returns: each +6 dB needs twice the mass — cost and space grow fast', kw: ['diminish', 'cost', 'space', 'heavier', 'expensive'] },
      { text: 'Assumes a limp panel (no stiffness/damping): valid only in the mass-controlled region', kw: ['limp', 'stiff', 'mass-controlled', 'mass controlled', 'region'] },
    ], 'The mass law says TL rises 6 dB per doubling of surface mass or frequency. Because each +6 dB needs twice the mass, returns diminish quickly. It assumes a limp panel with no stiffness, so it holds only in the mass-controlled region (between resonances and coincidence).'),
    () => concept('Coincidence-controlled region: how does the panel vibrate, what causes it, does TL rise or fall relative to the mass law, and what properties (and damping) affect it?', [
      { text: 'Bending (flexural) waves: panel ripples like a rope/whip', kw: ['bend', 'flexur', 'rope', 'whip', 'ripple', 'wave'] },
      { text: 'Caused when the trace wavelength of the incident sound matches the bending wavelength (coincidence/critical frequency)', kw: ['match', 'coincid', 'critical', 'trace', 'same wavelength'] },
      { text: 'TL dips below the mass-law prediction (coincidence dip)', kw: ['dip', 'decreas', 'lower', 'below', 'drop'] },
      { text: 'Stiffness and thickness set f_c: thicker/stiffer → lower critical frequency', kw: ['thick', 'stiff'] },
      { text: 'Damping reduces the depth of the dip (e.g. laminated glass, lead, MLV)', kw: ['damp', 'laminat', 'lead', 'vinyl'] },
    ], 'Above the critical frequency, oblique sound whose trace wavelength matches the panel\'s bending wavelength drives bending waves — the wall ripples like a rope. TL falls below the mass law (coincidence dip). Thickness and stiffness set f_c (thicker → lower); damping reduces the dip.', { source: 'Final review Q8' }),
    () => concept('How do weak elements such as gaps and windows affect the composite TL of an assembly? Why?', [
      { text: 'Composite TL is controlled by area-weighted τ (energy), not by averaging TL', kw: ['τ', 'tau', 'transmission coefficient', 'energy'] },
      { text: 'Small weak elements transmit a lot of energy and dominate the result', kw: ['dominat', 'control', 'most'] },
      { text: 'A gap has τ = 1 (TL = 0), so even a 1–2% opening can drop TL drastically', kw: ['gap', 'opening', 'τ ?= ?1', 'tau ?= ?1', '0 db', 'drastic'] },
      { text: 'Seal gaps; upgrade the weakest element first', kw: ['seal', 'weakest', 'caulk'] },
    ], 'Transmitted energy adds by area-weighted τ, so the element with the largest τ dominates. A gap has τ = 1; a 2% opening can cut a 32 dB door to about 17 dB. Seal gaps and fix the weakest element first.'),
    () => concept('Obtaining TL from measurements: what must be measured and how is it used? Does room absorption matter (which room)? Does background noise matter? How do NR and TL differ?', [
      { text: 'Measure average L_S and L_R (diffuse fields) → NR = L_S − L_R', kw: ['nr', 'noise reduction', 'l_?s', 'difference'] },
      { text: 'TL = NR + 10 log(S_W / A_RR), with S_W the partition area', kw: ['10 ?log', 's_?w', 'area'] },
      { text: 'Receiving-room absorption matters; get A_RR from its measured RT and V', kw: ['receiv', 'a_?rr', 'rt', 'reverberation'] },
      { text: 'Background noise in the receiving room must be well below the transmitted level (or corrected)', kw: ['background', 'bnl', 'hvac'] },
      { text: 'NR depends on the rooms; TL is a property of the partition', kw: ['property', 'partition', 'depends'] },
    ], 'Measure average source- and receiving-room levels (NR = L_S − L_R), the partition area S_W, and the receiving room\'s RT and volume to get A_RR; then TL = NR + 10 log(S_W/A_RR). Background noise must not contaminate L_R. NR changes with the rooms; TL belongs to the wall.'),
    () => concept('Office 2 (receiving room) is measured before and after carpet and ceiling tile are installed. Will the levels measured in Office 2 differ? Will the TL differ? Why?', [
      { text: 'Levels in Office 2 will be LOWER after carpet/tile (more absorption)', kw: ['lower', 'less', 'decreas', 'quieter'] },
      { text: 'So NR increases', kw: ['nr', 'noise reduction', 'increase'] },
      { text: 'TL stays the same — the 10 log(S_W/A_RR) term corrects for the added absorption', kw: ['same', 'not change', "doesn't change", 'unchanged', 'correct'] },
    ], 'More absorption in the receiving room lowers its level, so NR rises; but TL is a partition property and the 10 log(S_W/A_RR) correction accounts for the absorption, so TL is unchanged.', { source: 'Final review Q9a' }),
    () => concept('In Office 4 (receiving room) the HVAC is off for one measurement and ON for the next, louder than the sound coming through the partition. Will the levels measured in Office 4 be the same? What does this mean for the TL test?', [
      { text: 'Different: measured levels will be higher with HVAC on', kw: ['higher', 'louder', 'different', 'increase'] },
      { text: 'The meter measures HVAC noise, not the transmitted sound → NR and TL come out too low / invalid', kw: ['hvac', 'background', 'contaminat', 'invalid', 'too low', 'underestimat'] },
      { text: 'Background noise must be well below (≈10 dB) the transmitted level, or corrected', kw: ['below', '10', 'correct', 'subtract'] },
    ], 'They differ: with HVAC on, L_R is dominated by background noise, so the measured NR (and TL) is too low. The transmitted level must sit well above the background, or be corrected by energy subtraction.', { source: 'Final review Q9b' }),
    () => concept('Give examples of flanking paths and sound leaks, and how to fix them.', [
      { text: 'Ceiling plenum above a wall that stops at the suspended ceiling', kw: ['plenum', 'ceiling', 'above'] },
      { text: 'Ducts, continuous floors/subfloors, window mullions, back-to-back outlets', kw: ['duct', 'subfloor', 'mullion', 'outlet', 'continuous'] },
      { text: 'Leaks: gaps at door edges/undercuts, wall joints, hollow frames, penetrations', kw: ['gap', 'door', 'joint', 'penetrat', 'crack', 'leak'] },
      { text: 'Fixes: extend partition to structure, seal with non-hardening (acoustical) sealant, offset outlets, fiberglass over tile', kw: ['extend', 'seal', 'caulk', 'offset', 'structure', 'non-harden'] },
    ], 'Flanking paths go around the partition: plenums above walls that stop at the ceiling, ducts, continuous floors and mullions, back-to-back outlets. Leaks are gaps, door undercuts and penetrations (τ ≈ 1). Extend walls to the structure, seal with non-hardening sealant, offset outlets.'),
    () => concept('Lab STC versus field STC: how do they compare, and why?', [
      { text: 'Field STC (FSTC) is nearly always lower than lab STC', kw: ['lower', 'less', 'reduc'] },
      { text: 'Lab specimens are built very carefully and flanking is virtually eliminated', kw: ['lab', 'careful', 'eliminat', 'control'] },
      { text: 'In the field, flanking paths, leaks and workmanship reduce performance', kw: ['flank', 'leak', 'workmanship', 'construction', 'install'] },
    ], 'Field STC is nearly always lower: lab tests use carefully built specimens with flanking virtually eliminated, while real buildings have flanking paths, leaks and imperfect workmanship.'),
    () => concept('What does STC represent, and how do we find it from TL data?', [
      { text: 'Single-number rating of a partition\'s TL over 125–4000 Hz (16 one-third octave bands)', kw: ['single', '125', '4000|4 ?k', '16'] },
      { text: 'Fit the standard contour: move it down until sum of deficiencies ≤ 32 dB', kw: ['32'] },
      { text: '…and no single deficiency exceeds 8 dB', kw: ['8'] },
      { text: 'STC = value of the fitted contour at 500 Hz', kw: ['500'] },
    ], 'STC is a single number for TL from 125 to 4000 Hz. Slide the standard contour down until the deficiencies (TL below the contour) sum to ≤ 32 dB with none over 8 dB; the contour value at 500 Hz is the STC.'),
    () => choice('If 100% of the sound is transmitted through an opening, what are τ and TL?', ['τ = 0, TL = 0 dB', 'τ = 1, TL = 0 dB', 'τ = 1, TL = 100 dB', 'τ = 100, TL = 10 dB'], 1, 'τ = 1 means all energy passes; TL = 10 log(1/1) = 0 dB.', { source: 'Topic 5a TopHat' }),
    () => choice('Relative to the mass-law prediction, TL in the coincidence-controlled region…', ['Increases', 'Decreases (coincidence dip)', 'Is identical', 'Depends only on room absorption'], 1, 'Bending-wave coincidence makes the panel radiate efficiently, so TL dips below the mass law.', { source: 'Final review Q8b' }),
    () => choice('In which region of an ideal single-leaf partition does the mass law apply?', ['Stiffness-controlled', 'Resonance-controlled', 'Mass-controlled', 'Coincidence-controlled'], 2, 'Only in the mass-controlled region, between the panel resonances and the critical frequency.'),
    () => choice('Materials are usually effective for only one acoustic use. Which pairing is right?', ['Porous fiberglass: high TL; heavy concrete: high absorption', 'Porous fiberglass: absorption; heavy, airtight concrete: sound isolation (TL)', 'Both work equally for absorption and isolation', 'Neither matters; only thickness counts'], 1, 'Absorbers are light and porous (let air in to dissipate energy); isolators are heavy and airtight (block transmission). The properties conflict.'),
  ];
  add({ id: 'ae309.t5_concepts', topic: 'T5a', name: 'Sound insulation concepts', weight: 2.2, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T5C) });

  // ---- Topic 5b ----
  const T5BC = [
    () => {
      const rows = [[25, 'Normal speech easily understood'], [30, 'Loud speech understood fairly well'], [35, 'Loud speech audible but not intelligible'], [42, 'Loud speech audible as a murmur'], [45, 'Must strain to hear loud speech'], [50, 'Loud sounds faintly heard; normal speech inaudible']];
      return choice('Roughly what STC gives this subjective impression between rooms: <b>"loud speech audible but not intelligible"</b>?', rows.map((r) => 'STC ' + r[0]), 2, 'A commonly cited scale: STC 25 normal speech understood; 30 loud speech understood; 35 loud speech audible, not intelligible; 40–45 murmur/strain; 50+ loud sounds faint. References differ slightly — know the trend.', { surface: 'stc35' });
    },
    () => choice('Which is the most appropriate <b>minimum</b> STC target between two apartments (multi-family dwelling)?', ['STC 25', 'STC 35', 'STC 50', 'STC 80'], 2, 'Codes and guidelines put dwelling-unit separations around STC 50 (higher for "good" quality). Targets vary slightly between references.', { surface: 'apt' }),
    () => concept('In general, which gypsum-stud wall has a higher STC — wood or steel studs — and why? Does fiberglass in the cavity help both equally? What other construction changes increase STC?', [
      { text: 'Steel studs give higher STC than wood (same layers)', kw: ['steel'] },
      { text: 'Light-gauge steel studs are more flexible, so less vibration couples between the two faces (wood is rigid — a structural short circuit)', kw: ['flexib', 'less rigid', 'rigid', 'coupl', 'short'] },
      { text: 'Fiberglass gives a larger improvement with steel studs than with wood', kw: ['more', 'larger', 'bigger', 'steel'] },
      { text: 'Other changes: more gypsum layers (mass), resilient channels, staggered or double studs, wider cavity, seal the perimeter', kw: ['layer', 'resilient', 'stagger', 'double', 'cavity', 'seal'] },
    ], 'Steel studs usually rate higher because they are flexible and couple the two faces less than rigid wood studs. Insulation helps steel-stud walls more because wood studs short-circuit the cavity. Add gypsum layers, resilient channels, staggered/double studs, a deeper cavity, and seal the edges.'),
    () => concept('List ways to improve the STC of a concrete masonry unit (CMU) wall.', [
      { text: 'Seal/paint the porous block faces (leaks through pores)', kw: ['paint', 'seal'] },
      { text: 'Fill the cores (grout/sand) to add mass', kw: ['grout', 'fill', 'sand', 'core'] },
      { text: 'Add gypsum on resilient channels/furring or a separate stud wall with insulation', kw: ['gyp', 'resilient', 'furring', 'stud', 'insulat'] },
    ], 'Paint or seal porous CMU, grout or sand-fill the cores for mass, and add a decoupled gypsum layer (resilient channels or a separate insulated stud wall).'),
    () => concept('What properties give a window a high STC, and when should high-STC windows be used?', [
      { text: 'Laminated glass (adds damping)', kw: ['laminat'] },
      { text: 'Two or three panes with a wide air space', kw: ['air ?space', 'gap', 'double', 'triple', 'wide'] },
      { text: 'Panes of different thicknesses so coincidence dips do not line up', kw: ['different thick', 'thicknesses', 'coincid'] },
      { text: 'Airtight seals/gaskets', kw: ['seal', 'gasket', 'airtight'] },
      { text: 'Use near airports, highways, rail; recording studios and control rooms', kw: ['airport', 'highway', 'traffic', 'rail', 'studio', 'control'] },
    ], 'High-STC windows use laminated glass, multiple panes of different thickness separated by a wide air space, and airtight seals. Use them near airports, highways and rail lines, and for studios or control rooms.'),
    () => choice('In general, adding fiberglass batts to the cavity of a gypsum-stud wall gives…', ['The same STC increase for wood and steel studs', 'A bigger STC increase for steel studs than for wood studs', 'A bigger increase for wood studs', 'No increase for either'], 1, 'Wood studs rigidly couple the two faces, short-circuiting the cavity; with flexible steel studs the insulation can work.'),
  ];
  add({ id: 'ae309.t5b_concepts', topic: 'T5b', name: 'Wall constructions, STC targets, windows', weight: 1.4, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T5BC) });

  // ---- Topic 6 ----
  function ncProblem(rng, canon) {
    if (canon) return { levels: [57, 55, 49, 44, 43, 43, 41, 40], canon: true };
    for (let t = 0; t < 60; t++) {
      const target = rng.int(22, 58);
      const band = rng.int(0, 7);
      const levels = OCT.map((_, i) => {
        const k = NC_KEYS.reduce((b, x) => (Math.abs(x - target) < Math.abs(b - target) ? x : b), 15);
        return NC[k][i];
      });
      // set the governing band exactly on the target (interpolated) and push others below by ≥ 2.5 NC
      const out = levels.map((_, i) => {
        if (i === band) { const k = Math.floor(target / 5) * 5; const k2 = Math.min(70, k + 5); const a = NC[Math.max(15, k)][i], b = NC[k2][i]; return Math.round(a + ((target - k) / 5) * (b - a)); }
        const lowerNC = target - rng.int(3, 14);
        const k = Math.max(15, Math.floor(lowerNC / 5) * 5);
        return Math.round(NC[k][i] + rng.int(-3, 1));
      });
      const r = ncOf(out);
      const sorted = r.per.slice().sort((a, b) => b - a);
      if (r.band === band && sorted[0] - sorted[1] >= 2) return { levels: out };
    }
    return { levels: [57, 55, 49, 44, 43, 43, 41, 40], canon: true };
  }
  M.ae309_ncOf = ncOf; M.ae309_stcOf = stcOf; M.ae309_stcDef = stcDef;
  add({ id: 'ae309.t6_nc', topic: 'T6', name: 'Find NC (tangent method)', weight: 1.8, cat: 'L', family: 'contour', gen(rng) {
    const P = ncProblem(rng, rng.chance(0.15));
    const r = ncOf(P.levels);
    const ncRound = Math.round(r.nc);
    const at1k = ncOfBand(P.levels[4], 4);
    return { surface: P.canon ? 'canon' : 'nc', cat: 'L', points: 6, source: P.canon ? 'Topic 6 notes, Room 1 example' : null,
      prompt: 'Measured background noise (unweighted) in a room:<table class="mini"><tr><th>Hz</th>' + OCT.map((f) => '<td>' + (f >= 1000 ? f / 1000 + 'k' : f) + '</td>').join('') + '</tr><tr><th>Lp (dB)</th>' + P.levels.map((v) => '<td>' + v + '</td>').join('') + '</tr></table>Find the NC rating. (Interpolate between the 5-dB curves.)' + ncSvg(P.levels),
      triage: { q: 'Which value sets the NC?', a: 'The band whose level reaches the HIGHEST NC curve (tangent method) — not the loudest dB value, not one band, and unweighted dB.' },
      steps: [{ kind: 'choice', label: 'Governing band', options: OCT.map((f) => fmtHz(f)), answer: r.band, traps: [{ id: 'one_band_oracle', value: P.levels.indexOf(Math.max(...P.levels)) }, { id: 'one_band_oracle', value: 4 }] },
        { kind: 'num', label: 'NC', answer: r.nc, tol: { abs: 1.01 }, units: units('NC', [U.dBA, U.dB]), traps: [{ id: 'one_band_oracle', value: at1k }, { id: 'one_band_oracle', value: Math.max(...P.levels) }] }],
      solution: '<p>Per-band NC: ' + OCT.map((f, i) => (f >= 1000 ? f / 1000 + 'k' : f) + ': ' + r.per[i].toFixed(1)).join(' · ') + '</p><p>The highest is at <b>' + fmtHz(OCT[r.band]) + '</b> → <b>NC-' + ncRound + '</b>.</p>' };
  } });

  const T6C = [
    () => concept('What are the components of a noise control problem? Where is it best to apply solutions, and why?', [
      { text: 'Source – path – receiver', kw: ['source', 'path', 'receiver'] },
      { text: 'Best at the source (most effective; quieter equipment, smooth duct transitions), done at design stage', kw: ['source', 'most effective', 'design'] },
      { text: 'Path: separate noisy and quiet areas, partitions/barriers, absorption', kw: ['separat', 'barrier', 'partition', 'absor'] },
      { text: 'Receiver (hearing protection) is the least desirable, last resort', kw: ['last', 'least', 'protection', 'earplug'] },
    ], 'Source → path → receiver. Control at the source is most effective (quieter fans, good duct design, chosen early). Then the path (separation, partitions, absorption). The receiver (hearing protection) is the last resort.'),
    () => concept('How were the NC curves developed? How is measured background noise used to find an NC? What is a major limitation of NC as a single-number design criterion?', [
      { text: 'Beranek (1950s–60s): surveys/interviews plus background-noise measurements in offices, public spaces, factories', kw: ['beranek', 'survey', 'interview'] },
      { text: 'Shaped like equal-loudness contours (more allowance at low frequency)', kw: ['equal.?loud', 'low frequenc'] },
      { text: 'Plot unweighted octave-band Lp (63–8k Hz); NC = highest curve touched (tangent)', kw: ['tangent', 'highest', 'unweighted', 'octave', 'touch'] },
      { text: 'Limitation: a single number ignores spectrum shape — rumble or hiss can meet NC yet be objectionable', kw: ['shape', 'rumble', 'hiss', 'spectrum', 'balance'] },
    ], 'Beranek built the NC curves from occupant surveys and measured background noise. Plot unweighted octave-band levels; the highest NC curve reached sets the rating. Because it is one number, very different spectra (rumbly or hissy) can share an NC, so meeting NC does not guarantee acceptable sound.'),
    () => concept('The NC curves are shaped like which set of curves from Topic 1? How is that relevant to whether dB or dBA should be used to find NC?', [
      { text: 'Equal-loudness contours', kw: ['equal.?loud', 'loudness'] },
      { text: 'The curves already account for hearing sensitivity (allow more low-frequency sound)', kw: ['already', 'account', 'sensitiv', 'built'] },
      { text: 'So use UNWEIGHTED dB — A-weighting would penalize low frequencies twice', kw: ['unweighted', 'not dba', 'dB not', 'instead of dba', 'a-?weight', 'twice', 'double'] },
    ], 'They follow the equal-loudness contours, so the hearing weighting is built in. Use unweighted octave-band dB; using dBA would apply the weighting twice.', { source: 'Final review Q13a' }),
    () => concept('Why was RC developed, and how is it different from NC?', [
      { text: 'Blazier (1980s): complaints in spaces that met NC but had unbalanced HVAC spectra (rumble/hiss)', kw: ['blazier', 'complain', 'rumble', 'hiss', 'unbalanced'] },
      { text: 'RC "curves" are straight lines (neutral spectrum)', kw: ['straight', 'line', 'slope'] },
      { text: 'Includes lower frequencies (16 and 31.5 Hz)', kw: ['16', '31\\.5', 'lower freq', 'low freq'] },
      { text: 'Rates spectral quality: neutral, rumble (R), hiss (H); flags vibration/rattle regions A and B', kw: ['\\(r\\)', '\\(h\\)', 'quality', 'rattle', 'vibration', 'neutral'] },
    ], 'Blazier developed RC because rooms meeting NC still drew complaints about rumble or hiss. RC uses straight-line curves, extends to 16 and 31.5 Hz, labels the spectrum neutral, rumbly (R) or hissy (H), and flags regions where lightweight construction may vibrate or rattle.'),
    () => concept('What are the limitations of using dBA as a design specification target?', [
      { text: 'Single number — very different spectra can have the same dBA', kw: ['same', 'single', 'different spectr', 'spectrum'] },
      { text: 'Gives the HVAC designer too much leeway (low-frequency rumble can hide)', kw: ['leeway', 'rumble', 'low', 'freedom'] },
      { text: 'Good for verifying after construction (simple to measure/explain) but not as a design target', kw: ['verif', 'simple', 'measure', 'explain'] },
    ], 'dBA is a single number; many spectra share it, so it gives the designer too much leeway (low-frequency rumble is under-weighted). It is fine for verification after construction, not as a design target.'),
    () => concept('What is the zone approach for building layout, and why is it beneficial?', [
      { text: 'Locate noise-sensitive spaces far from noisy ones (MER, restrooms)', kw: ['far', 'away', 'separat', 'locat'] },
      { text: 'Use buffer zones between them — storage, stairwells, corridors, closets', kw: ['buffer', 'storage', 'stair', 'corridor', 'closet'] },
      { text: 'Reduces the need for expensive high-STC partitions', kw: ['reduc', 'cost', 'expensive', 'partition', 'stc'] },
      { text: 'Must be done in the early design stages', kw: ['early'] },
    ], 'Group spaces by noise and sensitivity, keep quiet rooms away from noisy ones, and put buffer spaces (storage, stairs, corridors) between them. Done early, it cuts the need for costly high-STC construction.'),
    () => concept('List two (or more) examples of HVAC noise control.', [
      { text: 'Quieter equipment/fans; lower air velocities; smooth duct transitions (source)', kw: ['fan', 'quiet', 'velocit', 'transition', 'equipment'] },
      { text: 'Duct lining (insertion loss) or silencers/sound traps', kw: ['lining', 'liner', 'silencer', 'trap', 'insertion'] },
      { text: 'Vibration isolators for equipment', kw: ['isolat', 'spring', 'pad', 'vibration'] },
      { text: 'Avoid cross-talk: duct layouts with long/lined runs and elbows between rooms', kw: ['cross', 'talk', 'elbow', 'layout'] },
      { text: 'Locate the MER on grade/basement, away from quiet spaces; absorb in MER', kw: ['mer', 'mechanical room', 'grade', 'basement', 'locat'] },
    ], 'Examples: specify quieter fans and lower velocities; line ducts or add silencers; isolate equipment vibration; use duct layouts that avoid cross-talk; place the mechanical room on grade and away from quiet spaces and add absorption inside it.'),
    () => choice('Of these interior sources, which typically contributes MOST to background noise in office buildings?', ['Computer fans', 'Projector fans', 'HVAC noise', 'Artificial lighting'], 2, 'HVAC systems are typically the largest contributor to background noise.', { source: 'Topic 6 TopHat' }),
    () => choice('On a given NC curve, which frequency range is "allowed" to have the highest levels?', ['Low frequencies (63–250 Hz)', 'Mid frequencies (1–2 kHz)', 'High frequencies (4–8 kHz)', 'All about the same'], 0, 'Like equal-loudness contours, NC curves allow more energy at low frequencies, where hearing is less sensitive.', { source: 'Topic 6 TopHat' }),
    () => choice('Which space needs the LOWEST (quietest) NC target?', ['Private office', 'Concert hall / recording studio', 'Classroom', 'Kitchen'], 1, 'Concert halls and studios: about NC 15–20. Classrooms ~25–30, private offices ~30–35, kitchens 45–55.'),
    () => choice('Which NC range suits a private office, library or small conference room?', ['NC 15–20', 'NC 30–35', 'NC 45–55', 'NC 60–65'], 1, 'Private/semi-private offices, libraries and small conference rooms: about NC 30–35.'),
  ];
  add({ id: 'ae309.t6_concepts', topic: 'T6', name: 'Background noise metrics & control', weight: 1.8, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T6C) });

  // ---- Topic 7 ----
  add({ id: 'ae309.t7_iic', topic: 'T7', name: 'IIC from a contour value', weight: 1.1, cat: 'S', family: 'contour', gen(rng) {
    const at500 = rng.chance(0.6);
    const v500 = rng.int(40, 70);
    const i = at500 ? 7 : rng.pick([0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 15]);
    const X = v500 + IIC_OFF[i];
    const IIC = 110 - v500;
    return { surface: at500 ? '500' : 'other', source: 'Final exam info (IIC note); review Q15',
      prompt: 'The value on an <b>IIC contour</b> is <b>' + X + ' dB at ' + fmtHz(IIC_BANDS[i]) + '</b>. What is the IIC rating?',
      triage: { q: 'Which formula-sheet relation?', a: 'IIC = 110 − (IIC contour value at 500 Hz). The IIC contour is the STC contour inverted.' },
      steps: [{ kind: 'num', label: 'IIC', answer: IIC, tol: { abs: 0.4 }, units: units('IIC', [U.dB, U.Hz]), traps: [{ id: 'stc_twin', value: X }, { id: 'stc_twin', value: 110 - X }, { id: 'stc_twin', value: 110 + X }] }],
      solution: '<p>' + (at500 ? '' : 'Shift to 500 Hz along the contour (offsets vs. 500 Hz: 100–315 Hz +2, 400 +1, 630 −1, 800 −2, 1k −3, 1.25k −6, 1.6k −9, 2k −12, 2.5k −15, 3.15k −18): ' + X + ' → ' + v500 + ' dB at 500 Hz. ') + 'IIC = 110 − ' + v500 + ' = <b>IIC-' + IIC + '</b>.</p>' };
  } });

  const T7C = [
    () => concept('What is a commonly occurring impulsive source in buildings, and what type of noise does it generate? What source is used to obtain IIC data?', [
      { text: 'Footfalls (people walking), dropped objects, furniture moved', kw: ['footfall', 'walk', 'step', 'drop', 'furniture'] },
      { text: 'They generate structure-borne impact noise radiated into the room below', kw: ['structure', 'impact', 'below'] },
      { text: 'A standard tapping machine is the source for IIC tests', kw: ['tapping'] },
    ], 'Footfalls are the common impulsive source; they create structure-borne impact noise heard below. IIC tests use a standard tapping machine.'),
    () => concept('What does the L_N equation have in common with the TL equation, and why do both have this term?', [
      { text: 'Both contain a 10 log term with the receiving-room absorption A_RR', kw: ['a_?rr', 'absorption', '10 ?log'] },
      { text: 'It normalizes the result so it does not depend on the receiving room\'s absorption — a property of the assembly', kw: ['normaliz', 'independent', 'property', 'correct', 'remove'] },
    ], 'Both include 10 log(…/A_RR): they correct the measured receiving-room level for that room\'s absorption, so the result describes the partition or floor, not the room.'),
    () => concept('What are the similarities and differences between IIC and STC?', [
      { text: 'Similar: single-number ratings found by fitting a standard contour to 1/3-octave data', kw: ['single', 'contour', 'one-third|1/3'] },
      { text: 'Similar: same deficiency rules (sum ≤ 32 dB, none > 8 dB)', kw: ['32', '8'] },
      { text: 'Different: STC rates airborne TL; IIC rates impact (tapping-machine L_N) through floor–ceilings', kw: ['impact', 'airborne', 'tapping', 'floor'] },
      { text: 'Different: the IIC contour is inverted, lower L_N is better, and IIC = 110 − contour value at 500 Hz', kw: ['110', 'invert', 'lower'] },
    ], 'Both are single-number ratings from fitting a contour to one-third octave data with the same 32 dB / 8 dB rules, and higher is better for both. STC rates airborne TL; IIC rates impact sound (tapping-machine L_N), uses an inverted contour, and IIC = 110 − the contour value at 500 Hz.'),
    () => concept('List strategies to increase IIC. Which is highly effective and low cost, and what are its limitations (acoustically and practically)?', [
      { text: 'Carpet and pad — highly effective, low cost', kw: ['carpet'] },
      { text: 'Others: resilient underlayment, floating floor, resilient ceiling hangers/channels, cavity insulation, suspended ceiling', kw: ['underlay', 'floating', 'resilient', 'hanger', 'insulat', 'suspended'] },
      { text: 'Carpet does not improve airborne isolation (STC)', kw: ['airborne', 'stc'] },
      { text: 'Practical: maintenance/cleaning, wear, allergens, aesthetics; can be removed by occupants', kw: ['maint', 'clean', 'wear', 'allerg', 'remov', 'aesthet'] },
    ], 'Carpet and pad is the cheap, highly effective fix; others include resilient underlayments, floating floors, resilient ceiling hangers, cavity insulation and suspended ceilings. Carpet does nothing for airborne isolation (STC), and it wears, needs cleaning, may not suit the use, and can be removed by owners.'),
    () => choice('Which IIC strategy is highly effective acoustically and relatively low cost?', ['Floating concrete floor', 'Carpet and pad', 'Resilient ceiling hangers', 'Thicker structural slab'], 1, 'Carpet and pad. But it does not improve airborne STC and has practical drawbacks.'),
  ];
  add({ id: 'ae309.t7_concepts', topic: 'T7', name: 'Impact insulation concepts', weight: 1.3, cat: 'C', family: 'concept', gen: (rng) => pickConcept(rng, T7C) });

  // ---------- formula sheet (provided on the exam) ----------
  const sheet = '<div class="sheet"><h4>AE 309 formula sheet (provided on the final)</h4>' +
    '<p>f_c = √(f_lower · f_upper) &nbsp; f_lower = f_c / 2^(1/2a) &nbsp; f_upper = f_c · 2^(1/2a) &nbsp; (a = 1 octave, 3 one-third)</p>' +
    '<p>Lp = 10 log₁₀(p²_rms / p²_ref), p_ref = 20 µPa &nbsp;·&nbsp; Lw = 10 log₁₀(W / W_ref), W_ref = 10⁻¹² W &nbsp;·&nbsp; Lw = Lp + 20 log₁₀(Ds) + 11</p>' +
    '<p>Lp,total = 10 log₁₀ Σ (p_rms,i / p_ref)² = 10 log₁₀ Σ 10^(Lpi/10)</p>' +
    '<table class="mini"><tr><th>f_c</th><td>31.5</td><td>63</td><td>125</td><td>250</td><td>500</td><td>1k</td><td>2k</td><td>4k</td><td>8k</td></tr><tr><th>A (dB)</th><td>−39.4</td><td>−26.2</td><td>−16.1</td><td>−8.6</td><td>−3.2</td><td>0.0</td><td>+1.2</td><td>+1.0</td><td>−1.1</td></tr></table>' +
    '<p>Aᵢ = αᵢSᵢ &nbsp; ᾱ = Σ αᵢSᵢ / Σ Sᵢ &nbsp; A_Total = Σ αᵢSᵢ + 4a_aV (each band)</p>' +
    '<p>RT = BV / (S_T ᾱ + 4a_aV) &nbsp; RT = BV / (−S_T ln(1 − ᾱ) + 4a_aV) &nbsp; B = 0.049 (imperial), 0.16 (metric) &nbsp; A_air = a_aV</p>' +
    '<table class="mini"><tr><th>a_a</th><td>500</td><td>1k</td><td>2k</td><td>4k</td></tr><tr><th>Imperial</th><td>1.83·10⁻⁴</td><td>3.26·10⁻⁴</td><td>7.86·10⁻⁴</td><td>2.56·10⁻³</td></tr><tr><th>Metric</th><td>6.00·10⁻⁴</td><td>1.07·10⁻³</td><td>2.58·10⁻³</td><td>8.40·10⁻³</td></tr></table>' +
    '<p>TL_comp = 10 log₁₀(Σ Sᵢ / Σ τᵢSᵢ) &nbsp; TL = 10 log₁₀(1/τ) &nbsp; TL = NR + 10 log₁₀(S_W / A_RR) &nbsp; NR = L̄_S − L̄_R &nbsp; TL = 20 log₁₀ f + 20 log₁₀ m_s − 47</p>' +
    '<p>IIC: standard contour is the inverse of the STC contour; IIC = 110 − IIC contour value at 500 Hz; L_N = L̄_p,R − 10 log(A_o / A_RR)</p>' +
    '<p class="aside">Also on the sheet: design-RT chart, equal-loudness contours, blank STC contour. NOT on the sheet: c = 20.04√(T+273.16), λ = c/f, far-field rule D ≥ 2λ_longest, NRC rule, STC 32/8 rules, L₂ = L₁ − 20 log(D₂/D₁).</p></div>';

  M.registerPack({
    id: 'ae309', code: 'AE 309', title: 'Architectural Acoustics', exam: '2026-12-14T10:10:00', place: '102 Forum',
    hue: 172, calculator: true, sheet,
    format: 'Closed book; formula sheet provided. ~90–95 pts: short-answer conceptual ~40%, short numerical ~20%, long numerical ~40%. Show equation in variables AND substitution; deductions for sig figs, units, missing work; dB to the nearest whole dB.',
    blueprint: { C: 0.4, S: 0.2, L: 0.4 },
    topics: { T1: 'Fundamentals', T2: 'Reflections', T3: 'Absorption', T4: 'Reverberation time', T5a: 'Airborne insulation', T5b: 'Partitions & STC', T6: 'Background noise', T7: 'Impact insulation' },
    gauntlets: [
      { name: 'Decibel Doppelgängers', kcs: ['ae309.t1_rules', 'ae309.t1_rules', 'ae309.t1_dbadd', 'ae309.t5_mass'] },
      { name: 'Level Headed', kcs: ['ae309.t1_lp', 'ae309.t1_lw', 'ae309.t5_tltau', 'ae309.t1_lwlp'] },
      { name: 'Contour Lines', kcs: ['ae309.t5_stc', 'ae309.t7_iic', 'ae309.t5_stc'] },
    ],
    misconceptions, kcs,
  });
})(typeof window !== 'undefined' ? window : globalThis);
