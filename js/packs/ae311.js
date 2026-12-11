/* AE 311 — Lighting portion only. Final Wed 12/16 08:00 (verify room/time in LionPATH; Canvas showed a stale date).
   One handwritten note sheet allowed. Sources: "L3 Photometry.pdf", "L5 Designing for Human Vision.pdf",
   "HW7_Photometry.doc" (worked answers), "AE311_HW8.pdf" (luminaires, zonal lumens, beam angle, targets), "InClass_Problems.docx".
   NOTE: EXAM-TOPICS-F26 was not available in Drive; coverage follows the lectures and homework above. */
(function (G) {
  'use strict';
  const M = G.MOE;
  const { plain, sig } = M;
  const FC = 10.764; // lux per fc (HW7 uses 10.764; L3 rounds to 10.76)
  const FT = 0.3048;
  const D = Math.PI / 180;
  const eq = (...lines) => '<div class="eq">' + lines.filter(Boolean).join('<br>') + '</div>';
  const units = (correct, pool) => ({ correct, options: Array.from(new Set([correct, ...pool])) });
  const num = (o) => Object.assign({ kind: 'num', sig: true, tol: { rel: 0.012 } }, o);
  const U = { lm: 'lm', cd: 'cd', lx: 'lux', fc: 'fc', cdm2: 'cd/m²', cdft2: 'cd/ft²', fL: 'fL', lmW: 'lm/W', lmm2: 'lm/m²', lmft2: 'lm/ft²', sr: 'sr', deg: '°', pct: '%', none: '(dimensionless)', ft: 'ft', W: 'W' };
  const P1 = [U.lm, U.cd, U.lx, U.fc, U.cdm2];
  function choice(prompt, options, answer, why, extra) { return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'choice', options, answer, traps: (extra && extra.traps) || [] }], solution: '<p>' + why + '</p>' }, extra || {}); }
  function concept(prompt, ideas, model, extra) { return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'text', ideas, model }], solution: '<p>' + model + '</p>' }, extra || {}); }
  function pickC(rng, bank) { const i = Math.floor(rng.next() * bank.length); const it = bank[i](); it.surface = it.surface || 'c' + i; return it; }

  // geometry sketch: source above a plane, point offset
  function geoSvg(h, x, labelH, labelX) {
    const W = 360, H = 200, s = Math.min(140 / h, 260 / Math.max(x, 1));
    const sx = 60, sy = 30, px = sx + x * s, py = sy + h * s;
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" style="max-width:360px"><line class="grid" x1="20" y1="' + py + '" x2="' + (W - 10) + '" y2="' + py + '"/>' +
      '<circle cx="' + sx + '" cy="' + sy + '" r="7" fill="var(--amber)"/><line x1="' + sx + '" y1="' + sy + '" x2="' + sx + '" y2="' + py + '" stroke="#6f8094" stroke-dasharray="4 4"/>' +
      '<line x1="' + sx + '" y1="' + sy + '" x2="' + px + '" y2="' + py + '" stroke="var(--course)" stroke-width="2"/><circle cx="' + px + '" cy="' + py + '" r="4" fill="var(--course)"/>' +
      '<text class="lbl" x="' + (sx - 8) + '" y="' + ((sy + py) / 2) + '" text-anchor="end">' + labelH + '</text><text class="lbl" x="' + ((sx + px) / 2) + '" y="' + (py + 16) + '" text-anchor="middle">' + labelX + '</text><text class="lbl" x="' + (px + 8) + '" y="' + (py - 6) + '">P</text></svg>';
  }

  const misconceptions = {
    cos_forgot: { name: 'The Normal Assumer', tell: 'Drops cos θ from the inverse-square cosine law.', fix: 'E = I cos θᵢ / D², with θᵢ measured from the surface normal to the incoming ray.', kcs: ['ae311.invsq'] },
    d_not_sq: { name: 'The Linear Fader', tell: 'Divides by D instead of D² (or uses the vertical height instead of the true distance).', fix: 'D is the straight-line distance source → point: D² = h² + x². Square it.', kcs: ['ae311.invsq', 'ae311.skylight'] },
    unit_drift: { name: 'The Unit Drifter', tell: 'Mixes feet with metres or fc with lux.', fix: 'cd/ft² → fc; cd/m² → lux. 1 fc = 10.764 lx; 1 ft = 0.3048 m.', kcs: ['ae311.invsq', 'ae311.lambert', 'ae311.units', 'ae311.luminance'] },
    sphere_slip: { name: 'The Sphere Slip', tell: 'Uses 2π or π where a uniform sphere needs 4π (or 4π where a Lambertian surface needs π).', fix: 'Uniform point source: Φ = 4πI. Lambertian (cosine) emitter: Φ = π·I_normal. Uniform-luminance hemisphere: I_down = Φ/2π.', kcs: ['ae311.sphere', 'ae311.skylight', 'ae311.hemi'] },
    missing_pi: { name: 'The Missing π', tell: 'Forgets π in L = M/π (Lambertian).', fix: 'For a Lambertian surface L = M/π in cd/area; in foot-lamberts, L (fL) = M (lm/ft²) numerically.', kcs: ['ae311.lambert'] },
    flat_viewer: { name: 'The Flat-On Viewer', tell: 'Uses the full (or surface) area instead of the PROJECTED area for luminance.', fix: 'L = I / A_projected = I / (A cos θ). A sphere projects a disk πr², not 4πr².', kcs: ['ae311.luminance'] },
    rho_flip: { name: 'The Inverted Reflectance', tell: 'Computes reflectance upside-down (E/M) or skips the π.', fix: 'ρ = M/E and M = πL (Lambertian), so ρ = πL/E with consistent units.', kcs: ['ae311.lambert'] },
    blind_watt: { name: 'The Blind Watt', tell: 'Treats radiant watts as if every wavelength looked equally bright.', fix: 'Φ = 683 lm/W × V(λ) × P. V(555 nm) = 1; other wavelengths look dimmer.', kcs: ['ae311.vlambda'] },
    half_beam: { name: 'The Half-Beam', tell: 'Reports the half-angle (or uses 10% instead of 50%) for the beam angle.', fix: 'Beam angle = 2 × the vertical angle where I falls to 50% of maximum (field angle uses 10%).', kcs: ['ae311.beam'] },
    band_blunder: { name: 'The Band Blunder', tell: 'Uses the wrong solid angle for a zonal band.', fix: 'For a 5° band centred on V: ω = 2π[cos(V − 2.5°) − cos(V + 2.5°)]; zonal lumens = Ī × ω.', kcs: ['ae311.zonal'] },
    sun_swap: { name: 'The Sun Swap', tell: 'Swaps sin and cos for horizontal vs vertical surfaces.', fix: 'Altitude α: horizontal (roof) E = E_n sin α; vertical facing the sun E = E_n cos α.', kcs: ['ae311.sun'] },
    ceiling_spacer: { name: 'The Ceiling Spacer', tell: 'Multiplies the spacing criterion by the ceiling height instead of the height above the work plane.', fix: 'Max spacing = SC × (mounting height − work-plane height).', kcs: ['ae311.spacing'] },
  };

  const kcs = [];
  const add = (k) => kcs.push(k);

  add({ id: 'ae311.sphere', topic: 'PH', name: 'Flux ↔ intensity (uniform sphere)', weight: 1.0, cat: 'S', family: 'photometry', gen(rng) {
    const canon = rng.chance(0.2);
    if (rng.chance(0.5)) {
      const F = canon ? 500 : rng.pick([300, 450, 800, 1100, 1600, 2500, 3200]);
      const I = F / (4 * Math.PI);
      return { surface: 'F→I', source: canon ? 'HW 7 #6' : null, prompt: 'A <b>' + F + ' lm</b> omnidirectional spherical source' + (canon ? ' with a 6 inch radius' : '') + ' emits uniformly. What is its luminous intensity?',
        steps: [num({ label: 'I', answer: I, units: units(U.cd, P1), traps: [{ id: 'sphere_slip', value: F / (2 * Math.PI) }, { id: 'sphere_slip', value: F / Math.PI }] })],
        solution: eq('I = Φ / 4π = ' + F + ' / 4π = <b>' + plain(I, 3) + ' cd</b>  (the radius does not matter)') };
    }
    const I = canon ? 3000 : rng.pick([100, 250, 800, 1200, 3000, 5000]);
    return { surface: 'I→F', source: canon ? 'HW 7 #8' : null, prompt: 'A source emits <b>' + I + ' cd</b> uniformly in all directions. What is its luminous flux?',
      steps: [num({ label: 'Φ', answer: 4 * Math.PI * I, units: units(U.lm, P1), traps: [{ id: 'sphere_slip', value: Math.PI * I }, { id: 'sphere_slip', value: 2 * Math.PI * I }] })],
      solution: eq('Φ = 4π I = 4π(' + I + ') = <b>' + Math.round(4 * Math.PI * I).toLocaleString() + ' lm</b>') };
  } });

  add({ id: 'ae311.invsq', topic: 'PH', name: 'Inverse-square cosine law', weight: 2.0, cat: 'L', family: 'illuminance', gen(rng) {
    const s = rng.pick(['offset', 'offset', 'I-from-E', 'angle-SI', 'canon-face']);
    if (s === 'canon-face' || (s === 'I-from-E' && rng.chance(0.3))) {
      const E = rng.pick([4000, 250, 80, 1200]), d = rng.pick([20, 10, 15, 8]);
      const canon = E === 4000 && d === 20;
      return { surface: 'face', source: canon ? 'HW 7 #7' : null, prompt: 'An illuminance meter facing straight back at a source reads <b>' + E + ' fc</b> at <b>' + d + ' ft</b>. What is the source\'s luminous intensity toward the meter?',
        steps: [num({ label: 'I', answer: E * d * d, units: units(U.cd, P1), traps: [{ id: 'd_not_sq', value: E * d }, { id: 'unit_drift', value: E * FC * d * d * FT * FT }] })],
        solution: eq('Facing the source: θ = 0, cos θ = 1', 'I = E D² = ' + E + ' × ' + d + '² = <b>' + sig(E * d * d, 3) + ' cd</b>') };
    }
    if (s === 'angle-SI') {
      const canon = rng.chance(0.3);
      const E = canon ? 500 : rng.pick([200, 300, 500, 750]), dft = canon ? 10 : rng.pick([6, 8, 10, 12]), th = canon ? 50 : rng.pick([20, 30, 40, 50, 60]);
      const dm = dft * FT, I = (E * dm * dm) / Math.cos(th * D);
      return { surface: 'angle-SI', source: canon ? 'HW 7 #9' : null, prompt: 'Measured illuminance is <b>' + E + ' lux</b> for light arriving <b>' + th + '°</b> from the surface normal, at a distance of <b>' + dft + ' ft</b>. What is the source\'s intensity in that direction?',
        steps: [num({ label: 'I', answer: I, units: units(U.cd, P1), traps: [{ id: 'cos_forgot', value: E * dm * dm }, { id: 'unit_drift', value: (E * dft * dft) / Math.cos(th * D) }, { id: 'cos_forgot', value: E * dm * dm * Math.cos(th * D) }] })],
        solution: eq('D = ' + dft + ' × 0.3048 = ' + plain(dm, 4) + ' m (lux needs metres)', 'I = E D² / cos θ = ' + E + '(' + plain(dm, 4) + ')² / cos ' + th + '° = <b>' + Math.round(I).toLocaleString() + ' cd</b>') };
    }
    const canon = rng.chance(0.15);
    const I = canon ? 8000 : rng.pick([1500, 2500, 4000, 6000, 8000, 10000]);
    const h = canon ? 12 : rng.pick([6, 8, 9, 10, 12]), x = canon ? 10 : rng.pick([3, 4, 5, 6, 8, 10]);
    const D2 = h * h + x * x, c = h / Math.sqrt(D2), E = (I * c) / D2;
    if (s === 'I-from-E') {
      return { surface: 'I-offset', prompt: 'A small source is <b>' + h + ' ft</b> above a horizontal surface; point P is <b>' + x + ' ft</b> to the side. The illuminance at P is <b>' + plain(E, 3) + ' fc</b>. What is the intensity toward P?' + geoSvg(h, x, h + ' ft', x + ' ft'),
        steps: [num({ label: 'I toward P', answer: I, units: units(U.cd, P1), traps: [{ id: 'cos_forgot', value: E * D2 }, { id: 'd_not_sq', value: (E * h * h) / c }] })],
        solution: eq('D² = ' + h + '² + ' + x + '² = ' + D2 + ' ft², cos θ = ' + h + '/√' + D2, 'I = E D² / cos θ = <b>' + Math.round(I).toLocaleString() + ' cd</b>') };
    }
    return { surface: 'offset', source: canon ? 'HW 7 #11' : null, prompt: 'A source with intensity <b>' + I.toLocaleString() + ' cd</b> toward P hangs <b>' + h + ' ft</b> above a horizontal work surface. P is <b>' + x + ' ft</b> to the side. Find the horizontal illuminance at P.' + geoSvg(h, x, h + ' ft', x + ' ft'),
      triage: { q: 'Which distance and which angle?', a: 'D² = h² + x²; θ from the surface normal (vertical): cos θ = h/D. E = I cos θ / D² (= I cos³θ / h²).' },
      steps: [num({ label: 'D²', answer: D2, units: units('ft²', [U.ft, 'm²']) }), num({ label: 'E at P', answer: E, units: units(U.fc, [U.lx, U.cd, U.lm]), traps: [{ id: 'cos_forgot', value: I / D2 }, { id: 'd_not_sq', value: I / (h * h) }, { id: 'd_not_sq', value: (I * c) / Math.sqrt(D2) }, { id: 'sun_swap', value: (I * (x / Math.sqrt(D2))) / D2 }] })],
      solution: eq('D² = ' + h + '² + ' + x + '² = ' + D2 + ' ft²;  cos θ = ' + h + '/√' + D2 + ' = ' + c.toFixed(4), 'E = I cos θ / D² = ' + I + '(' + c.toFixed(4) + ')/' + D2 + ' = <b>' + plain(E, 3) + ' fc</b> (feet → fc)') };
  } });

  add({ id: 'ae311.cos4', topic: 'PH', name: 'Lambertian vs. uniform source below a luminaire', weight: 0.9, cat: 'S', family: 'illuminance', gen(rng) {
    const In = rng.pick([1000, 2000, 5000, 10000]), h = rng.pick([5, 8, 10]), th = rng.pick([30, 45, 60]);
    const lam = rng.chance(0.5);
    const c = Math.cos(th * D), E = lam ? (In * Math.pow(c, 4)) / (h * h) : (In * Math.pow(c, 3)) / (h * h);
    return { surface: lam ? 'lambert' : 'uniform', source: 'In-class problems 1–2 format',
      prompt: 'A small ' + (lam ? '<b>Lambertian</b> surface facing straight down has a normal intensity' : '<b>spherical</b> source emits') + ' of <b>' + In.toLocaleString() + ' cd</b>' + (lam ? '' : ' in all directions') + ', <b>' + h + ' ft</b> above a horizontal plane. Find the illuminance at a point <b>' + th + '°</b> off the vertical.',
      triage: { q: 'Does I change with angle here?', a: lam ? 'Yes — Lambertian: I_θ = I_n cos θ, so E = I_n cos⁴θ / h².' : 'No — uniform: E = I cos θ / D² = I cos³θ / h².' },
      steps: [num({ label: 'E', answer: E, units: units(U.fc, [U.lx, U.cd]), traps: lam ? [{ id: 'cos_forgot', value: (In * Math.pow(c, 3)) / (h * h) }] : [{ id: 'cos_forgot', value: (In * c * c) / (h * h) }, { id: 'cos_forgot', value: In / (h * h) }] })],
      solution: eq('D = h / cos θ → 1/D² = cos²θ / h²; incidence adds cos θ', lam ? 'I_θ = I_n cos θ → E = I_n cos⁴θ / h² = <b>' + plain(E, 3) + ' fc</b>' : 'E = I cos³θ / h² = <b>' + plain(E, 3) + ' fc</b>') };
  } });

  add({ id: 'ae311.lambert', topic: 'SURF', name: 'Lambertian surfaces: ρ, M, L', weight: 1.8, cat: 'L', family: 'surface', gen(rng) {
    const s = rng.pick(['ML', 'rho', 'flux', 'inclass']);
    if (s === 'rho') {
      const canon = rng.chance(0.3);
      const Efc = canon ? 40 : rng.pick([20, 30, 40, 50, 75]), L = canon ? 100 : rng.pick([40, 60, 80, 100, 150]);
      const Elx = Efc * FC, rho = (Math.PI * L) / Elx;
      if (rho > 0.95) return this.gen(rng);
      return { surface: 'rho', source: canon ? 'HW 7 #9 (reflectance)' : null, prompt: 'A Lambertian surface is lit to <b>' + Efc + ' fc</b> and has a measured luminance of <b>' + L + ' cd/m²</b>. What is its reflectance?',
        triage: { q: 'Units trap?', a: 'Convert fc → lux first (×10.764) because L is in cd/m². Then ρ = M/E = πL/E.' },
        steps: [num({ label: 'ρ', answer: rho * 100, units: units(U.pct, [U.none, U.cdm2]), traps: [{ id: 'unit_drift', value: ((Math.PI * L) / Efc) * 100 }, { id: 'missing_pi', value: (L / Elx) * 100 }] })],
        solution: eq('E = ' + Efc + ' × 10.764 = ' + plain(Elx, 4) + ' lx', 'ρ = πL / E = π(' + L + ')/' + plain(Elx, 4) + ' = <b>' + (rho * 100).toFixed(1) + '%</b>') };
    }
    if (s === 'flux') {
      const L = rng.pick([80, 100, 120, 200]), A = rng.pick([1, 2, 3, 4]);
      const Mv = Math.PI * L, Am = A * FT * FT, F = Mv * Am;
      return { surface: 'flux', source: L === 100 && A === 2 ? 'HW 7 #10' : null, prompt: 'A Lambertian surface of <b>' + A + ' ft²</b> has luminance <b>' + L + ' cd/m²</b>. How much flux does it emit (reflect)?',
        steps: [num({ label: 'M', answer: Mv, units: units(U.lmm2, [U.lmft2, U.cdm2]), traps: [{ id: 'missing_pi', value: L }] }), num({ label: 'Φ', answer: F, units: units(U.lm, P1), traps: [{ id: 'unit_drift', value: Mv * A }] })],
        solution: eq('M = πL = ' + plain(Mv, 4) + ' lm/m²', 'A = ' + A + ' × 0.092903 = ' + plain(Am, 4) + ' m² → Φ = MA = <b>' + plain(F, 3) + ' lm</b>') };
    }
    const canon = s === 'inclass' || rng.chance(0.25);
    const Efc = s === 'inclass' ? 200 : canon ? 60 : rng.pick([30, 50, 60, 80, 100]), rho = s === 'inclass' ? 0.65 : canon ? 0.3 : rng.pick([0.2, 0.3, 0.5, 0.7, 0.8]);
    const Mft = rho * Efc, Mm = Mft * FC, Lm = Mm / Math.PI, Lft = Mft / Math.PI;
    return { surface: s === 'inclass' ? 'inclass' : 'ML', points: 8, source: s === 'inclass' ? 'In-class problem 4' : canon ? 'HW 7 #11 (exitance & luminance)' : null,
      prompt: 'A Lambertian surface with <b>' + Math.round(rho * 100) + '%</b> reflectance is illuminated to <b>' + Efc + ' fc</b>. Find its exitance and luminance (SI and US units).',
      triage: { q: 'Chain?', a: 'M = ρE; L = M/π. In foot-lamberts, L (fL) equals M (lm/ft²) numerically.' },
      steps: [num({ label: 'M (US)', answer: Mft, units: units(U.lmft2, [U.lmm2, U.cdft2]), traps: [{ id: 'rho_flip', value: Efc / rho }] }),
        num({ label: 'M (SI)', answer: Mm, units: units(U.lmm2, [U.lmft2, U.cdm2]), traps: [{ id: 'unit_drift', value: Mft / FC }] }),
        num({ label: 'L (SI)', answer: Lm, units: units(U.cdm2, [U.cdft2, U.fL, U.lmm2]), traps: [{ id: 'missing_pi', value: Mm }, { id: 'unit_drift', value: Lft }] }),
        num({ label: 'L (fL)', answer: Mft, units: units(U.fL, [U.cdft2, U.cdm2]), traps: [{ id: 'missing_pi', value: Lft }] })],
      solution: eq('M = ρE = ' + rho + ' × ' + Efc + ' = <b>' + plain(Mft, 3) + ' lm/ft²</b> = <b>' + plain(Mm, 3) + ' lm/m²</b>', 'L = M/π = <b>' + plain(Lm, 3) + ' cd/m²</b> = ' + plain(Lft, 3) + ' cd/ft² = <b>' + plain(Mft, 3) + ' fL</b>') };
  } });

  add({ id: 'ae311.luminance', topic: 'SURF', name: 'Luminance from intensity (projected area)', weight: 1.3, cat: 'S', family: 'surface', gen(rng) {
    const s = rng.pick(['sphere', 'panel', 'panel']);
    if (s === 'sphere') {
      const I = rng.pick([500, 1000, 3000, 5000]), din = rng.pick([2, 3, 4, 6]);
      const r = (din / 2) * 0.0254, L = I / (Math.PI * r * r);
      return { surface: s, source: I === 3000 && din === 4 ? 'HW 7 #8 (luminance)' : null, prompt: 'A <b>' + din + '-inch diameter</b> sphere emits <b>' + I + ' cd</b> uniformly. What is its luminance (in cd/m²)?',
        steps: [num({ label: 'L', answer: L, units: units(U.cdm2, [U.cdft2, U.fL, U.cd]), traps: [{ id: 'flat_viewer', value: I / (4 * Math.PI * r * r) }, { id: 'flat_viewer', value: I / (Math.PI * Math.pow(din * 0.0254, 2)) }] })],
        solution: eq('Projected area of a sphere = disk: πr² with r = ' + din / 2 + ' in = ' + plain(r, 4) + ' m', 'L = I / A_p = ' + I + ' / ' + sig(Math.PI * r * r, 3) + ' = <b>' + sig(L, 3) + ' cd/m²</b>') };
    }
    const canon = rng.chance(0.3);
    const side = canon ? 2 : rng.pick([1, 2]), len = canon ? 2 : rng.pick([2, 4]), V = canon ? rng.pick([45, 75]) : rng.pick([45, 55, 65, 75]);
    const I = canon ? (V === 45 ? 565 : 181) : rng.pick([150, 250, 400, 650, 900]);
    const A = side * len * FT * FT, L = I / (A * Math.cos(V * D));
    return { surface: 'panel', source: canon ? 'HW 8 #8' : null, prompt: 'A <b>' + side + ' ft × ' + len + ' ft</b> flat lensed panel has a maximum intensity of <b>' + I + ' cd</b> at <b>' + V + '°</b> from vertical. What is its luminance in that direction (in cd/m²)?',
      steps: [num({ label: 'L', answer: L, units: units(U.cdm2, [U.cdft2, U.fL, U.cd]), traps: [{ id: 'flat_viewer', value: I / A }, { id: 'unit_drift', value: I / (side * len * Math.cos(V * D)) }] })],
      solution: eq('A = ' + side * len + ' ft² = ' + plain(A, 4) + ' m²; projected area at V = A cos V', 'L = I / (A cos V) = ' + I + ' / (' + plain(A, 4) + ' cos ' + V + '°) = <b>' + Math.round(L).toLocaleString() + ' cd/m²</b>') };
  } });

  add({ id: 'ae311.skylight', topic: 'SURF', name: 'Diffuse skylights & Lambertian emitters', weight: 1.4, cat: 'L', family: 'surface', gen(rng) {
    const s = rng.pick(['hw', 'inclass']);
    if (s === 'hw') {
      const canon = rng.chance(0.3);
      const Eo = canon ? 30000 : rng.pick([20000, 30000, 50000, 80000]), tau = canon ? 0.55 : rng.pick([0.4, 0.5, 0.55, 0.65, 0.7]), a = canon ? 4 : rng.pick([2, 3, 4, 5]);
      const A = a * a * FT * FT, F = tau * Eo * A, In = F / Math.PI;
      return { surface: 'SI', points: 7, source: canon ? 'HW 7 #13' : null, prompt: 'The exterior of a diffuse horizontal <b>' + a + ' ft × ' + a + ' ft</b> skylight receives <b>' + Eo.toLocaleString() + ' lux</b>. Its transmittance is <b>' + tau + '</b>. Find the flux entering the building and the skylight\'s intensity straight down.',
        steps: [num({ label: 'Φ in', answer: F, units: units(U.lm, P1), traps: [{ id: 'unit_drift', value: tau * Eo * a * a }] }), num({ label: 'I_down', answer: In, units: units(U.cd, P1), traps: [{ id: 'sphere_slip', value: F / (4 * Math.PI) }, { id: 'sphere_slip', value: F / (2 * Math.PI) }] })],
        solution: eq('A = ' + a * a + ' ft² = ' + plain(A, 4) + ' m²; E_t = τE = ' + plain(tau * Eo, 5) + ' lx', 'Φ = E_t A = <b>' + Math.round(F).toLocaleString() + ' lm</b>', 'Lambertian: Φ = π I_n → I_down = Φ/π = <b>' + Math.round(In).toLocaleString() + ' cd</b>') };
    }
    const a = rng.pick([2, 3, 4]), Eo = rng.pick([3000, 5000, 8000]), tau = rng.pick([0.3, 0.4, 0.5]), h = rng.pick([8, 10, 12, 15]);
    const F = tau * Eo * a * a, In = F / Math.PI, E = In / (h * h);
    return { surface: 'US', points: 8, source: a === 2 && Eo === 5000 && tau === 0.4 && h === 10 ? 'In-class problem 3' : 'In-class problem 3 format',
      prompt: 'A <b>' + a + ' ft × ' + a + ' ft</b> diffuse skylight is lit on the exterior by <b>' + Eo.toLocaleString() + ' fc</b>; transmittance <b>' + Math.round(tau * 100) + '%</b>. What is the direct horizontal illuminance <b>' + h + ' ft</b> directly below its center (treat it as a point source)?',
      steps: [num({ label: 'Φ', answer: F, units: units(U.lm, P1) }), num({ label: 'I_n', answer: In, units: units(U.cd, P1), traps: [{ id: 'sphere_slip', value: F / (4 * Math.PI) }] }), num({ label: 'E below', answer: E, units: units(U.fc, [U.lx, U.cd]), traps: [{ id: 'sphere_slip', value: F / (4 * Math.PI) / (h * h) }, { id: 'd_not_sq', value: In / h }] })],
      solution: eq('Φ = τ E A = ' + tau + ' × ' + Eo + ' × ' + a * a + ' = ' + F.toLocaleString() + ' lm', 'I_n = Φ/π = ' + plain(In, 4) + ' cd', 'E = I_n / h² = <b>' + plain(E, 3) + ' fc</b>') };
  } });

  add({ id: 'ae311.hemi', topic: 'SURF', name: 'Uniform-luminance hemisphere', weight: 0.6, cat: 'S', family: 'surface', gen(rng) {
    const F = rng.pick([600, 900, 1200, 1500]);
    return { surface: 'hemi', source: F === 900 ? 'HW 7 #14' : null, prompt: 'A hemispherical diffuser (dome down) has uniform luminance over its curved surface and emits <b>' + F + ' lm</b>. Find its intensity straight down and horizontally.',
      steps: [num({ label: 'I down', answer: F / (2 * Math.PI), units: units(U.cd, P1), traps: [{ id: 'sphere_slip', value: F / (4 * Math.PI) }, { id: 'sphere_slip', value: F / Math.PI }] }), num({ label: 'I sideways', answer: F / (4 * Math.PI), units: units(U.cd, P1), traps: [{ id: 'sphere_slip', value: F / (2 * Math.PI) }] })],
      solution: eq('Φ = πL(2πr²) → Lπr² = Φ/2π', 'Down: projected area πr² → I = <b>' + plain(F / (2 * Math.PI), 4) + ' cd</b>', 'Side: projected area is a half-disk → I = Φ/4π = <b>' + plain(F / (4 * Math.PI), 3) + ' cd</b>') };
  } });

  add({ id: 'ae311.vlambda', topic: 'PH', name: 'Photopic weighting V(λ)', weight: 0.8, cat: 'S', family: 'photometry', gen(rng) {
    const V = { 450: 0.038, 500: 0.323, 510: 0.503, 550: 0.995, 555: 1.0, 600: 0.631, 650: 0.107 };
    const ls = rng.sample([450, 500, 510, 550, 600, 650], 2), P = rng.pick([1, 2, 5]);
    const F = ls.map((l) => 683 * V[l] * P);
    const bright = F[0] > F[1] ? 0 : 1;
    return { surface: 'vl', source: ls.includes(500) && ls.includes(600) ? 'HW 7 #2' : null, prompt: 'Which looks brighter: <b>' + P + ' W at ' + ls[0] + ' nm</b> or <b>' + P + ' W at ' + ls[1] + ' nm</b>? Use V(' + ls[0] + ') = ' + V[ls[0]] + ' and V(' + ls[1] + ') = ' + V[ls[1]] + '.',
      steps: [num({ label: 'Φ at ' + ls[0] + ' nm', answer: F[0], units: units(U.lm, [U.W, U.cd, U.lmW]), traps: [{ id: 'blind_watt', value: 683 * P }] }), num({ label: 'Φ at ' + ls[1] + ' nm', answer: F[1], units: units(U.lm, [U.W, U.cd, U.lmW]), traps: [{ id: 'blind_watt', value: 683 * P }] }), { kind: 'choice', label: 'Brighter', options: [ls[0] + ' nm', ls[1] + ' nm'], answer: bright }],
      solution: eq('Φ = 683 · V(λ) · P', ls[0] + ' nm: ' + plain(F[0], 3) + ' lm;  ' + ls[1] + ' nm: ' + plain(F[1], 3) + ' lm → <b>' + ls[bright] + ' nm</b> (ratio ' + (Math.max(...F) / Math.min(...F)).toFixed(2) + ')') };
  } });

  add({ id: 'ae311.efficacy', topic: 'PH', name: 'Efficacy & power density', weight: 0.8, cat: 'S', family: 'photometry', gen(rng) {
    if (rng.chance(0.55)) {
      const F = rng.pick([800, 1100, 1600, 2600, 4000]), W = rng.pick([8, 10, 12, 16, 20, 35]);
      return { surface: 'eta', source: F === 1600 && W === 16 ? 'HW 7 #15' : null, prompt: 'A lamp produces <b>' + F + ' lm</b> at <b>' + W + ' W</b>. What is its luminous efficacy?', steps: [num({ label: 'η', answer: F / W, units: units(U.lmW, [U.W, U.lm, '%']) })], solution: eq('η = Φ / P = ' + F + ' / ' + W + ' = <b>' + plain(F / W, 3) + ' lm/W</b>') };
    }
    const n = rng.int(8, 30), w = rng.pick([20, 28, 35, 40, 50]), A = rng.pick([600, 800, 1000, 1200, 1500]);
    const lpd = (n * w) / A;
    return { surface: 'lpd', prompt: 'A space of <b>' + A + ' ft²</b> has <b>' + n + '</b> luminaires at <b>' + w + ' W</b> each. What is its lighting power density?', steps: [num({ label: 'LPD', answer: lpd, units: units('W/ft²', ['W', 'lm/ft²', 'ft²/W']) })], solution: eq('LPD = total W / area = ' + n * w + ' / ' + A + ' = <b>' + plain(lpd, 3) + ' W/ft²</b> (compare with the ASHRAE 90.1 allowance for the space type)') };
  } });

  add({ id: 'ae311.sun', topic: 'PH', name: 'Sun angle: roof vs. window', weight: 0.6, cat: 'S', family: 'illuminance', gen(rng) {
    const a = rng.pick([20, 30, 40, 50, 60, 70]);
    const roof = Math.sin(a * D), win = Math.cos(a * D);
    return { surface: 'sun', source: a === 30 ? 'HW 7 #16' : null, prompt: 'At noon the sun is <b>' + a + '°</b> above the horizon, due south. As fractions of the direct normal illuminance E<sub>n</sub>, what reaches a flat roof and a south-facing vertical window?',
      steps: [num({ label: 'Roof (× E_n)', answer: roof, tol: { abs: 0.006 }, sig: false, units: null, traps: [{ id: 'sun_swap', value: win }] }), num({ label: 'Window (× E_n)', answer: win, tol: { abs: 0.006 }, sig: false, units: null, traps: [{ id: 'sun_swap', value: roof }] }), { kind: 'choice', label: 'Which gets more?', options: ['Roof', 'South window', 'Equal'], answer: a < 45 ? 1 : a > 45 ? 0 : 2 }],
      solution: eq('Roof: E = E_n sin ' + a + '° = ' + roof.toFixed(3) + ' E_n;  window: E = E_n cos ' + a + '° = ' + win.toFixed(3) + ' E_n') };
  } });

  add({ id: 'ae311.units', topic: 'PH', name: 'Unit conversions (fc, lux, fL)', weight: 0.7, cat: 'S', family: 'photometry', gen(rng) {
    const s = rng.pick(['fc2lx', 'lx2fc', 'fL2cdm2']);
    if (s === 'fc2lx') { const v = rng.pick([10, 30, 50, 75]); return { surface: s, prompt: 'Convert <b>' + v + ' fc</b> to lux.', steps: [num({ label: 'E', answer: v * FC, units: units(U.lx, [U.fc, U.cdm2]), traps: [{ id: 'unit_drift', value: v / FC }] })], solution: eq(v + ' × 10.764 = <b>' + plain(v * FC, 3) + ' lux</b>') }; }
    if (s === 'lx2fc') { const v = rng.pick([150, 300, 500, 750, 1000]); return { surface: s, prompt: 'Convert <b>' + v + ' lux</b> to footcandles.', steps: [num({ label: 'E', answer: v / FC, units: units(U.fc, [U.lx, U.cdm2]), traps: [{ id: 'unit_drift', value: v * FC }] })], solution: eq(v + ' / 10.764 = <b>' + plain(v / FC, 3) + ' fc</b>') }; }
    const v = rng.pick([10, 18, 30, 50]);
    const cdm2 = (v / Math.PI) / (FT * FT);
    return { surface: s, prompt: 'Convert a luminance of <b>' + v + ' fL</b> to cd/m².', steps: [num({ label: 'L', answer: cdm2, units: units(U.cdm2, [U.cdft2, U.fL]), traps: [{ id: 'missing_pi', value: v / (FT * FT) }, { id: 'unit_drift', value: v / Math.PI }] })], solution: eq('1 fL = (1/π) cd/ft² → ' + v + '/π = ' + plain(v / Math.PI, 3) + ' cd/ft² × 10.764 = <b>' + plain(cdm2, 3) + ' cd/m²</b>') };
  } });

  add({ id: 'ae311.zonal', topic: 'LUM', name: 'Zonal lumens from candela data', weight: 1.1, cat: 'L', family: 'luminaire', gen(rng) {
    const V = rng.pick([10, 15, 25, 35, 45, 55]);
    const w = 2 * Math.PI * (Math.cos((V - 2.5) * D) - Math.cos((V + 2.5) * D));
    const quad = rng.chance(0.4);
    if (!quad) {
      const canon = rng.chance(0.3);
      const I = canon ? (V === 10 ? 4463 : 118) : rng.int(80, 5000);
      const VV = canon ? (I === 4463 ? 10 : 45) : V;
      const ww = 2 * Math.PI * (Math.cos((VV - 2.5) * D) - Math.cos((VV + 2.5) * D));
      return { surface: 'axial', points: 6, source: canon ? 'HW 8 #6 (axial)' : null, prompt: 'An <b>axially symmetric</b> luminaire has <b>' + I + ' cd</b> at vertical angle <b>' + VV + '°</b> (data every 5°). How many lumens are in the 5° band centred on ' + VV + '°?',
        triage: { q: 'Solid angle of the band?', a: 'ω = 2π[cos(V − 2.5°) − cos(V + 2.5°)]; lumens = I·ω.' },
        steps: [num({ label: 'ω', answer: ww, tol: { rel: 0.05 }, units: units(U.sr, [U.deg, U.lm]), traps: [{ id: 'band_blunder', value: 2 * Math.PI * (Math.cos(VV * D) - Math.cos((VV + 5) * D)) }] }), num({ label: 'Zonal lumens', answer: I * ww, tol: { rel: 0.05 }, units: units(U.lm, P1), traps: [{ id: 'band_blunder', value: I * 4 * Math.PI }] })],
        solution: eq('ω = 2π[cos ' + (VV - 2.5) + '° − cos ' + (VV + 2.5) + '°] = ' + ww.toFixed(5) + ' sr', 'Φ = ' + I + ' × ' + ww.toFixed(5) + ' = <b>' + plain(I * ww, 4) + ' lm</b>') };
    }
    const Is = [rng.int(500, 1500), rng.int(500, 1500), rng.int(400, 1200), rng.int(400, 1200), rng.int(300, 1000)];
    const mean = (Is[0] + 2 * (Is[1] + Is[2] + Is[3]) + Is[4]) / 8;
    return { surface: 'quad', points: 7, source: 'HW 8 #6 (quadrilateral) format', prompt: 'A <b>quadrilaterally symmetric</b> luminaire at V = <b>' + V + '°</b> has I = ' + Is.join(', ') + ' cd at H = 0°, 22.5°, 45°, 67.5°, 90°. Average over the 0–90° quadrant with the trapezoidal rule (end values half weight), then find the zonal lumens in the 5° band centred on ' + V + '°.',
      triage: { q: 'Average intensity around the cone?', a: 'Quadrilateral symmetry: Ī = [I₀ + 2(I₂₂.₅ + I₄₅ + I₆₇.₅) + I₉₀] / 8.' },
      steps: [num({ label: 'Ī', answer: mean, units: units(U.cd, P1), traps: [{ id: 'band_blunder', value: Is.reduce((a, b) => a + b, 0) / 5 }] }), num({ label: 'Zonal lumens', answer: mean * w, tol: { rel: 0.05 }, units: units(U.lm, P1) })],
      solution: eq('Ī = [' + Is[0] + ' + 2(' + Is[1] + ' + ' + Is[2] + ' + ' + Is[3] + ') + ' + Is[4] + '] / 8 = ' + plain(mean, 5) + ' cd', 'ω = ' + w.toFixed(5) + ' sr → Φ = <b>' + plain(mean * w, 4) + ' lm</b>') };
  } });

  add({ id: 'ae311.beam', topic: 'LUM', name: 'Beam & field angle (interpolation)', weight: 0.9, cat: 'S', family: 'luminaire', gen(rng) {
    const canon = rng.chance(0.3);
    let peak, a1, I1, I2;
    if (canon) { peak = 8057; a1 = 10; I1 = 4463; I2 = 2316; }
    else { peak = rng.int(3000, 12000); a1 = rng.pick([5, 10, 15, 20, 25]); I1 = Math.round(peak * (0.55 + rng.next() * 0.3)); I2 = Math.round(peak * (0.15 + rng.next() * 0.3)); }
    const half = peak / 2;
    const Vh = a1 + (5 * (I1 - half)) / (I1 - I2), beam = 2 * Vh;
    return { surface: 'beam', source: canon ? 'HW 8 #7' : null, prompt: 'Peak intensity is <b>' + peak + ' cd</b> at nadir. The candela table shows <b>' + I1 + ' cd at ' + a1 + '°</b> and <b>' + I2 + ' cd at ' + (a1 + 5) + '°</b>. Interpolate the beam angle (to the nearest degree).',
      triage: { q: 'Definition?', a: 'Beam angle = full angle between the directions where I = 50% of the maximum.' },
      steps: [num({ label: 'Beam angle', answer: Math.round(beam), tol: { abs: 1.01 }, sig: false, units: units(U.deg, [U.sr, U.cd]), traps: [{ id: 'half_beam', value: Math.round(Vh) }] })],
      solution: eq('50% of peak = ' + half + ' cd, between ' + a1 + '° and ' + (a1 + 5) + '°', 'V = ' + a1 + ' + 5(' + I1 + ' − ' + half + ')/(' + I1 + ' − ' + I2 + ') = ' + Vh.toFixed(2) + '°', 'Beam = 2V = <b>' + Math.round(beam) + '°</b>') };
  } });

  add({ id: 'ae311.spacing', topic: 'LUM', name: 'Spacing criterion', weight: 0.8, cat: 'S', family: 'luminaire', gen(rng) {
    const SC = rng.pick([1.0, 1.2, 1.3, 1.4, 1.5]), hc = rng.pick([8.5, 9, 10, 12]), wp = rng.pick([2.5, 3]);
    const Dw = hc - wp, S = SC * Dw;
    return { surface: 'sc', prompt: 'Direct luminaires with spacing criterion <b>' + SC + '</b> are mounted at <b>' + hc + ' ft</b>; the work plane is at <b>' + wp + ' ft</b>. What is the maximum luminaire spacing for uniform illuminance?',
      steps: [num({ label: 'Max spacing', answer: S, units: units(U.ft, ['m', '°']), traps: [{ id: 'ceiling_spacer', value: SC * hc }] })],
      solution: eq('S_max = SC × D_workplane = ' + SC + ' × (' + hc + ' − ' + wp + ') = <b>' + plain(S, 3) + ' ft</b>') + '<p class="aside">Spacing criterion applies to direct luminaires and is listed on the cut sheet.</p>' };
  } });

  const BANK = [
    () => choice('Which photometric quantity follows the cosine law I_θ = I_n cos θ for a perfectly diffuse (Lambertian) surface?', ['Luminous flux', 'Luminous intensity', 'Illuminance', 'Luminance'], 1, 'Intensity follows the cosine distribution. Because the projected area also shrinks by cos θ, luminance stays constant from every viewpoint.', { source: 'HW 7 #1 / L3' }),
    () => choice('Luminance of a Lambertian surface, viewed from different angles, is…', ['Highest viewed head-on', 'The same from every viewing angle', 'Zero at 90°', 'Proportional to cos θ'], 1, 'Intensity and projected area both scale with cos θ, so L = I/A_p is viewpoint-independent (not true for specular surfaces).', { source: 'L3 Photometry' }),
    () => choice('Which quantity best describes how light leaves a luminaire or a reflector lamp?', ['Luminous flux', 'Luminous intensity (candela distribution)', 'Illuminance', 'Exitance'], 1, 'Directional output is described by intensity. An omnidirectional A-lamp is described by its total flux.', { source: 'HW 7 #3' }),
    () => choice('Which instrument measures luminous intensity distributions?', ['Integrating sphere', 'Goniophotometer', 'Illuminance meter', 'Spectroradiometer alone'], 1, 'Goniophotometer (stationary detector, rotating source or mirror). Integrating sphere → total flux; illuminance meter → E (cosine-corrected); luminance meter → L.', { source: 'L3 Photometry' }),
    () => choice('ρ + τ + α equals…', ['0', '1', 'π', 'It depends on the surface'], 1, 'Light striking a surface is reflected, transmitted or absorbed: ρ + τ + α = 1.'),
    () => choice('What symmetry does a round downlight with a rotationally symmetric distribution have?', ['Axial', 'Quadrilateral', 'Bilateral', 'Asymmetric'], 0, 'Axial (same in every vertical plane). Square/2×2 → quadrilateral; linear → bilateral; wall washer/sconce → asymmetric.', { source: 'HW 8 #1' }),
    () => choice('Which would you expect to have the WIDER candela distribution: a wall-washer or a wall-grazer?', ['Wall-washer', 'Wall-grazer', 'Identical', 'Neither has a distribution'], 0, 'A washer spreads light evenly over the wall; a grazer uses a tight beam close to the wall to bring out texture.', { source: 'HW 8 #2' }),
    () => choice('On a wall sconce photometric report, which horizontal angle should face the wall?', ['0°', '90°', '180° (the low-output back side)', '270°'], 2, 'The low-output back direction (180° in that report) faces the wall.', { source: 'HW 8 #12' }),
    () => choice('IES recommended average horizontal illuminance for a science classroom lab bench (RP-3):', ['100 lx (10 fc)', '300 lx (30 fc)', '500 lx (50 fc)', '1,000 lx (100 fc)'], 2, 'About 500 lx (50 fc) horizontal at 3 ft AFF; vertical target ~300 lx.', { source: 'HW 8 #9' }),
    () => choice('IES recommends illuminance targets by observer age. Compared with the 25–65 value, the target for observers over 65 is roughly…', ['Halved', 'The same', 'Doubled', 'Ten times'], 2, 'Approximately double for >65, half for <25 (e.g. 150 / 300 / 600 lx).', { source: 'HW 8 #10' }),
    () => concept('List the task factors and lighting factors that affect visual performance.', [
      { text: 'Task factors: size', kw: ['size'] }, { text: 'Task factors: contrast', kw: ['contrast'] }, { text: 'Task factors: time (exposure/speed)', kw: ['time', 'speed'] },
      { text: 'Lighting factors: adaptation luminance (illuminance) and contrast (glare, veiling reflections)', kw: ['adaptation', 'luminance', 'illuminance', 'glare'] },
      { text: 'Also: safety/importance and observer age', kw: ['safety', 'importance', 'age'] },
    ], 'Task: size, contrast and available time. Lighting: adaptation luminance and the contrast the lighting preserves (no veiling reflections or glare). Importance/safety and observer age shift the targets.', { source: 'L5' }),
    () => concept('How does the eye change with age, and what are the lighting design solutions?', [
      { text: 'Less light reaches the retina: ~50% less at 50, ~75% less at 70 (yellowing lens, cloudy humors, smaller pupil)', kw: ['50', '75', 'yellow', 'pupil', 'less light', 'reduced light'] },
      { text: 'Reduced accommodation (lens hardens, ciliary muscles weaken)', kw: ['accommodat', 'lens', 'ciliary', 'focus'] },
      { text: 'Slower adaptation (weaker iris, slower opsin regeneration) and more scatter → lower contrast', kw: ['adapt', 'scatter', 'iris'] },
      { text: 'Solutions: more light, more uniform light, higher-contrast finishes, avoid direct glare', kw: ['more light', 'uniform', 'contrast', 'glare'] },
    ], 'Older eyes get less light (yellowing lens, clouding humors, smaller pupil: about 50% less at 50 and 75% less at 70), focus less (accommodation), adapt more slowly and scatter more light. Provide more and more uniform light, high-contrast finishes, and avoid direct glare.', { source: 'L5' }),
    () => concept('Distinguish direct glare from veiling reflections and give design solutions for each.', [
      { text: 'Direct glare: bright source in the field of view → reduces contrast, discomfort, afterimages', kw: ['direct', 'field of view', 'source', 'discomfort'] },
      { text: 'Discomfort factors: position, background luminance, intensity, source luminance and size', kw: ['position', 'background', 'surround', 'size', 'luminance'] },
      { text: 'Fix direct glare: keep luminaires out of the field of view, cutoff angles, glare-control devices (louvers, baffles)', kw: ['cutoff', 'cut off', 'louver', 'baffle', 'outside', 'shield'] },
      { text: 'Veiling reflections: specular task reflects the source → contrast loss; fix by moving luminaires out of the offending zone / orienting surfaces', kw: ['veiling', 'specular', 'reflect', 'offending zone', 'orient'] },
    ], 'Direct glare comes from bright sources in view (worse with high source luminance, large size, dark surround, central position); control it with placement, cutoff and shielding. Veiling reflections are images of sources in glossy tasks that wash out contrast; keep luminaires out of the offending zone and don\'t aim specular surfaces at sources.', { source: 'L5' }),
    () => concept('What causes harsh shadows and how can a designer soften them? What causes flicker?', [
      { text: 'Shadow factors: room geometry, luminaire placement, luminaire size (small sources → sharp shadows)', kw: ['geometry', 'placement', 'size', 'small'] },
      { text: 'Solutions: indirect light, larger sources, higher-reflectance finishes, multiple sources', kw: ['indirect', 'larger', 'reflectance', 'multiple'] },
      { text: 'Flicker: incompatible dimming or ballast/driver failure', kw: ['dimm', 'driver', 'ballast'] },
    ], 'Small, few, poorly placed sources in dark rooms make sharp shadows; use indirect light, larger or multiple sources and lighter finishes. Flicker usually comes from incompatible dimmers or failing drivers/ballasts.', { source: 'L5' }),
    () => concept('Explain what the uplight and downlight curves of a linear pendant\'s candela plot show, and what benefit an up/down distribution provides.', [
      { text: 'Polar curves show intensity (cd) vs vertical angle in two perpendicular planes (along and across the luminaire)', kw: ['intensity', 'candela', 'plane', 'vertical angle'] },
      { text: 'Downlight lights the work plane', kw: ['down', 'work'] },
      { text: 'Wide uplight spreads light over the ceiling → even, brighter ceiling, fewer hot spots, more reflected ambient light', kw: ['ceiling', 'up', 'ambient', 'even', 'uniform'] },
    ], 'The curves are intensity vs vertical angle in the plane along the fixture (0°/180°) and across it (90°/270°). Downlight serves the task; a wide uplight lights the ceiling evenly, reducing hot spots and glare contrast and adding reflected ambient light.', { source: 'HW 8 #3–4' }),
  ];
  add({ id: 'ae311.concepts', topic: 'VIS', name: 'Quantities, luminaires, vision & glare', weight: 2.2, cat: 'C', family: 'concept', gen: (rng) => pickC(rng, BANK) });

  M.registerPack({
    id: 'ae311', code: 'AE 311', title: 'Lighting (final, lighting only)', exam: '2026-12-16T08:00:00', place: 'Hammond 220 — verify in LionPATH',
    hue: 42, calculator: true,
    format: 'Lighting only (no electrical): conceptual + quantitative. One handwritten note sheet allowed. Units matter: feet → fc, metres → lux. NOTE: built from L3, L5, HW7, HW8 and in-class problems — EXAM-TOPICS-F26 was not available.',
    blueprint: { C: 0.4, S: 0.3, L: 0.3 },
    boss: { n: 9, min: 40 },
    topics: { PH: 'Photometry & illuminance', SURF: 'Surfaces & luminance', LUM: 'Luminaires & photometric data', VIS: 'Vision, glare & concepts' },
    gauntlets: [
      { name: 'Four Pi or Not Four Pi', kcs: ['ae311.sphere', 'ae311.skylight', 'ae311.hemi', 'ae311.lambert'] },
      { name: 'Cosine Crossfire', kcs: ['ae311.invsq', 'ae311.cos4', 'ae311.sun', 'ae311.invsq'] },
    ],
    misconceptions, kcs,
  });

  M.canonChecks = (M.canonChecks || []).concat([function (M, check, near, findItem) {
    let it = findItem('ae311.sphere', (i) => i.source === 'HW 7 #6');
    if (it) check('HW7#6 500 lm → 39.8 cd', near(it.steps[0].answer, 39.79, 0.01));
    it = findItem('ae311.sphere', (i) => i.source === 'HW 7 #8');
    if (it) check('HW7#8 3000 cd → 37,699 lm', near(it.steps[0].answer, 37699, 1));
    it = findItem('ae311.invsq', (i) => i.source === 'HW 7 #7');
    if (it) check('HW7#7 → 1.60e6 cd', near(it.steps[0].answer, 1.6e6, 1));
    it = findItem('ae311.invsq', (i) => i.source === 'HW 7 #9');
    if (it) check('HW7#9 → 7,227 cd', near(it.steps[0].answer, 7227, 1));
    it = findItem('ae311.invsq', (i) => i.source === 'HW 7 #11');
    if (it) check('HW7 geometry → 25.2 fc', near(it.steps[1].answer, 25.2, 0.05), it.steps[1].answer);
    it = findItem('ae311.lambert', (i) => i.source === 'HW 7 #9 (reflectance)');
    if (it) check('HW7 reflectance 73.0%', near(it.steps[0].answer, 73.0, 0.05), it.steps[0].answer);
    it = findItem('ae311.lambert', (i) => i.source === 'HW 7 #10');
    if (it) check('HW7#10 58.4 lm', near(it.steps[1].answer, 58.4, 0.05), it.steps[1].answer);
    it = findItem('ae311.lambert', (i) => i.source === 'HW 7 #11 (exitance & luminance)');
    if (it) { const a = it.steps.map((s) => s.answer); check('HW7 M = 18 lm/ft²', near(a[0], 18, 1e-9)); check('HW7 M = 193.8 lm/m²', near(a[1], 193.8, 0.1)); check('HW7 L = 61.7 cd/m²', near(a[2], 61.7, 0.05)); check('HW7 L = 18 fL', near(a[3], 18, 1e-9)); }
    it = findItem('ae311.luminance', (i) => i.source === 'HW 7 #8 (luminance)');
    if (it) check('HW7#8 L = 3.70e5 cd/m²', near(it.steps[0].answer, 3.70e5, 0.005e5), it.steps[0].answer);
    it = findItem('ae311.luminance', (i) => i.source === 'HW 8 #8' && /45°/.test(i.prompt));
    if (it) check('HW8#8 45° → 2150 cd/m²', near(it.steps[0].answer, 2150, 3), it.steps[0].answer);
    it = findItem('ae311.luminance', (i) => i.source === 'HW 8 #8' && /75°/.test(i.prompt));
    if (it) check('HW8#8 75° → 1882 cd/m²', near(it.steps[0].answer, 1882, 3), it.steps[0].answer);
    it = findItem('ae311.skylight', (i) => i.source === 'HW 7 #13');
    if (it) { check('HW7#13 Φ = 24,526 lm', near(it.steps[0].answer, 24526, 3), it.steps[0].answer); check('HW7#13 I = 7,807 cd', near(it.steps[1].answer, 7807, 1), it.steps[1].answer); }
    it = findItem('ae311.hemi', (i) => i.source === 'HW 7 #14');
    if (it) { check('HW7#14 down 143.2 cd', near(it.steps[0].answer, 143.24, 0.01)); check('HW7#14 side 71.6 cd', near(it.steps[1].answer, 71.62, 0.01)); }
    it = findItem('ae311.vlambda', (i) => i.source === 'HW 7 #2');
    if (it) { const v = it.steps.slice(0, 2).map((s) => s.answer).sort((a, b) => a - b); check('HW7#2 221 lm & 431 lm', near(v[0], 220.6, 0.5) && near(v[1], 431.0, 0.5), JSON.stringify(v)); }
    it = findItem('ae311.efficacy', (i) => i.source === 'HW 7 #15');
    if (it) check('HW7#15 100 lm/W', it.steps[0].answer === 100);
    it = findItem('ae311.zonal', (i) => i.source === 'HW 8 #6 (axial)' && /4463/.test(i.prompt));
    if (it) check('HW8#6 10° band → 424.8 lm', near(it.steps[1].answer, 424.8, 0.1), it.steps[1].answer);
    it = findItem('ae311.zonal', (i) => i.source === 'HW 8 #6 (axial)' && /118 cd/.test(i.prompt));
    if (it) check('HW8#6 45° band → 45.7 lm', near(it.steps[1].answer, 45.7, 0.05), it.steps[1].answer);
    it = findItem('ae311.beam', (i) => i.source === 'HW 8 #7');
    if (it) check('HW8#7 beam = 22°', it.steps[0].answer === 22);
    it = findItem('ae311.sun', (i) => i.source === 'HW 7 #16');
    if (it) check('HW7#16 window 0.866 vs roof 0.5', near(it.steps[0].answer, 0.5, 1e-9) && near(it.steps[1].answer, 0.866, 0.001) && it.steps[2].answer === 1);
  }]);
})(typeof window !== 'undefined' ? window : globalThis);
