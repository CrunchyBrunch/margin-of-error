/* AE 310 — HVAC, Exam 4 (Module 4 only). Tue 12/15 14:30.
   Sources: "AE310 Lecture 4.1 Refrigeration system.pdf", "AE310 Lecture 4.2 Heat Pumps.pdf",
   "AE_310_P4.1.pdf", "AE_310_p4.2.pdf" (incl. Practicum 10.1 and the bin-method table). */
(function (G) {
  'use strict';
  const M = G.MOE;
  const { plain } = M;
  const K = 3.413; // Btu/h per W (lecture value)
  const eq = (...lines) => '<div class="eq">' + lines.filter(Boolean).join('<br>') + '</div>';
  const units = (correct, pool) => ({ correct, options: Array.from(new Set([correct, ...pool])) });
  const num = (o) => Object.assign({ kind: 'num', sig: true, tol: { rel: 0.012 } }, o);
  const U = { blb: 'Btu/lb', kjkg: 'kJ/kg', kw: 'kW', w: 'W', none: '(dimensionless)', eer: 'Btu/(W·h)', bh: 'Btu/h', tons: 'tons', lbh: 'lb/h', kgs: 'kg/s', kwh: 'kWh', ft: 'ft', pct: '%', usd: '$', F: '°F' };
  const HU = [U.blb, U.kw, U.none, U.eer, U.bh];
  function concept(prompt, ideas, model, extra) { return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'text', ideas, model }], solution: '<p>' + model + '</p>' }, extra || {}); }
  function choice(prompt, options, answer, why, extra) { return Object.assign({ cat: 'C', prompt, steps: [{ kind: 'choice', options, answer, traps: (extra && extra.traps) || [] }], solution: '<p>' + why + '</p>' }, extra || {}); }
  function pickC(rng, bank) { const i = Math.floor(rng.next() * bank.length); const it = bank[i](); it.surface = it.surface || 'c' + i; return it; }

  // P-h diagram sketch with the 4 states
  function phSvg(h, opts) {
    opts = opts || {};
    const W = 520, H = 260, L = 46, R = 14, T = 14, B = 34;
    const hmin = Math.min(h[3], h[2]) - 15, hmax = h[1] + 15;
    const x = (v) => L + ((v - hmin) * (W - L - R)) / (hmax - hmin);
    const yL = H - B - 40, yH = T + 50;
    let g = '';
    // vapor dome
    const dl = x(hmin + 5), dr = x(h[0] + 6), top = T + 6;
    g += '<path d="M' + dl + ',' + (H - B) + ' C ' + (dl + 20) + ',' + (top + 40) + ' ' + ((dl + dr) / 2 - 30) + ',' + top + ' ' + (dl + dr) / 2 + ',' + top + ' S ' + (dr - 10) + ',' + (top + 60) + ' ' + dr + ',' + (H - B) + '" fill="none" stroke="#6f8094" stroke-width="1.5" stroke-dasharray="5 4"/>';
    g += '<line class="grid" x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '"/><line class="grid" x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '"/>';
    const P1 = [x(h[0]), yL], P2 = [x(h[1]), yH], P3 = [x(h[2]), yH], P4 = [x(h[3]), yL];
    g += '<polyline class="curve" points="' + [P4, P1, P2, P3, P4].map((p) => p.join(',')).join(' ') + '"/>';
    [[P1, '1'], [P2, '2'], [P3, '3'], [P4, '4']].forEach(([p, l]) => { g += '<circle class="pt" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/><text class="lbl" x="' + (p[0] + 6) + '" y="' + (p[1] - 6) + '">' + l + '</text>'; });
    if (!opts.hideH) [[P4, h[3]], [P1, h[0]], [P2, h[1]]].forEach(([p, v]) => { g += '<text class="ax" x="' + p[0] + '" y="' + (H - B + 14) + '" text-anchor="middle">' + v + '</text>'; });
    g += '<text class="ax lab" x="' + W / 2 + '" y="' + (H - 3) + '" text-anchor="middle">Enthalpy h (' + (opts.si ? 'kJ/kg' : 'Btu/lb') + ')</text><text class="ax lab" transform="translate(12,' + H / 2 + ') rotate(-90)" text-anchor="middle">Pressure P</text>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="P-h diagram of the cycle">' + g + '</svg>';
  }

  const misconceptions = {
    cop_inverted: { name: 'The Upside-Down Ratio', tell: 'Inverts COP (work over effect) or EER.', fix: 'COP = benefit / cost = RE / W (cooling). It is usually 2–5, not below 1.', kcs: ['ae310.cycle', 'ae310.massflow', 'ae310.eer'] },
    plus_one: { name: 'The Plus-One Phantom', tell: 'Mixes up heating and cooling COP (forgets or misplaces the +1).', fix: 'Q_h = Q_c + W, so COP_heating = COP_cooling + 1.', kcs: ['ae310.cophp', 'ae310.cycle'] },
    k3413: { name: 'The 3.413 Switch', tell: 'Divides by 3.413 when converting COP → EER (or multiplies going back).', fix: 'EER [Btu/(W·h)] = COP × 3.413. COP = EER / 3.413.', kcs: ['ae310.eer', 'ae310.cycle', 'ae310.massflow'] },
    ton_trap: { name: 'The Ton Trap', tell: 'Forgets 12,000 Btu/h per ton or 1,000 W per kW.', fix: '1 ton = 12,000 Btu/h; 1 kW = 1,000 W = 3,413 Btu/h.', kcs: ['ae310.eer', 'ae310.units', 'ae310.massflow'] },
    state_scrambler: { name: 'The State Scrambler', tell: 'Uses the wrong pair of enthalpies.', fix: 'RE = h₁ − h₄ (evaporator), W = h₂ − h₁ (compressor), Rej = h₂ − h₃ (condenser), h₃ = h₄ (throttling).', kcs: ['ae310.cycle', 'ae310.massflow'] },
    massless: { name: 'The Massless', tell: 'Forgets to multiply enthalpy differences by the mass flow rate.', fix: 'Rates need ṁ: Q̇ = ṁ Δh, Ẇ = ṁ (h₂ − h₁).', kcs: ['ae310.massflow'] },
    full_time: { name: 'The Full-Time Pump', tell: 'Charges full heat-pump power instead of the fraction of the hour it runs.', fix: 'Run fraction = load / capacity (max 1). P_HP = fraction × full-load kW.', kcs: ['ae310.bin'] },
    missing_3413: { name: 'The Missing 3,413', tell: 'Mixes Btu/h and kW without the 3,413 factor.', fix: 'kW = (Btu/h) / 3,413. Resistance heat shortfall in kW = Q_short / 3,413.', kcs: ['ae310.bin', 'ae310.bill', 'ae310.units'] },
    bill_divide: { name: 'The Bill Inverter', tell: 'Divides by COP when converting electricity to delivered heat.', fix: 'Heat delivered = COP × electricity used. A heat pump delivers MORE heat than the electricity it buys.', kcs: ['ae310.bill'] },
    loop_short: { name: 'The Loop Shorter', tell: 'Sizes a ground loop by dividing instead of multiplying (ft vs. tons).', fix: 'Rule of thumb from lecture: ~250 ft of tube per ton; loops ~6 ft apart.', kcs: ['ae310.ground'] },
  };

  const kcs = [];
  const add = (k) => kcs.push(k);

  // ---- vapor-compression cycle from enthalpies (per lb) ----
  add({ id: 'ae310.cycle', topic: 'VC', name: 'Cycle analysis from h₁–h₄ (RE, W, Rej, COP, EER)', weight: 2.4, cat: 'L', family: 'cycle', gen(rng) {
    const canon = rng.chance(0.15);
    let h1, h2, h3;
    if (canon) { h1 = 40; h2 = 50; h3 = 20; }
    else { h3 = rng.int(25, 45); h1 = h3 + rng.pick([50, 55, 60, 65, 70, 72, 75, 80]); h2 = h1 + rng.pick([10, 12, 14, 15, 16, 18, 20, 25]); if (rng.chance(0.4)) { h1 += 0.5; } }
    const h4 = h3, RE = h1 - h4, Wk = h2 - h1, Rej = h2 - h3, COP = RE / Wk, EER = COP * K;
    const hs = [h1, h2, h3, h4];
    return { surface: canon ? 'canon' : 'perlb', points: 10, source: canon ? 'Lecture 4.1 example (P4.1 Q8)' : null,
      prompt: 'An R-134a vapor-compression cycle has h₁ = <b>' + h1 + '</b>, h₂ = <b>' + h2 + '</b>, h₃ = <b>' + h3 + '</b> Btu/lb (state 1 leaves the evaporator). Find RE, W, heat of rejection, COP and EER.' + phSvg(hs),
      triage: { q: 'Which enthalpy pairs, and why is h₄ = h₃?', a: 'RE = h₁ − h₄, W = h₂ − h₁, Rej = h₂ − h₃ = RE + W; the expansion valve is a throttle (constant enthalpy), so h₄ = h₃.' },
      steps: [
        num({ label: 'RE', answer: RE, units: units(U.blb, HU), traps: [{ id: 'state_scrambler', value: h2 - h4 }, { id: 'state_scrambler', value: h1 - h2 }] }),
        num({ label: 'W', answer: Wk, units: units(U.blb, HU), traps: [{ id: 'state_scrambler', value: h2 - h3 }] }),
        num({ label: 'Rej', answer: Rej, units: units(U.blb, HU), traps: [{ id: 'state_scrambler', value: h2 - h1 }] }),
        num({ label: 'COP (cooling)', answer: COP, units: units(U.none, HU), traps: [{ id: 'cop_inverted', value: Wk / RE }, { id: 'plus_one', value: Rej / Wk }] }),
        num({ label: 'EER', answer: EER, units: units(U.eer, HU), traps: [{ id: 'k3413', value: COP / K }] }),
      ],
      solution: eq('h₄ = h₃ = ' + h3 + ' Btu/lb (throttling)', 'RE = h₁ − h₄ = ' + h1 + ' − ' + h4 + ' = <b>' + RE + ' Btu/lb</b>', 'W = h₂ − h₁ = ' + h2 + ' − ' + h1 + ' = <b>' + Wk + ' Btu/lb</b>', 'Rej = h₂ − h₃ = <b>' + Rej + ' Btu/lb</b> (= RE + W)', 'COP = RE/W = <b>' + plain(COP, 3) + '</b>', 'EER = COP × 3.413 = <b>' + plain(EER, 3) + ' Btu/(W·h)</b>') };
  } });

  add({ id: 'ae310.massflow', topic: 'VC', name: 'Rates with mass flow (kW, tons)', weight: 2.0, cat: 'L', family: 'cycle', gen(rng) {
    const s = rng.pick(['si', 'si', 'ip']);
    if (s === 'si') {
      const canon = rng.chance(0.2);
      const m = canon ? 0.08 : rng.pick([0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2]);
      const h1 = canon ? 241 : rng.pick([238, 241, 244, 247, 250]), h2 = canon ? 280 : h1 + rng.int(28, 45), h3 = canon ? 91.5 : rng.pick([84, 88, 91.5, 95.5, 100, 105]);
      const Wc = m * (h2 - h1), Qc = m * (h1 - h3), COP = Qc / Wc, EER = COP * K;
      return { surface: 'si', points: 9, source: canon ? 'Practicum 10.1 Q1–Q3' : null,
        prompt: 'Steady R-134a vapor-compression cycle, ṁ = <b>' + m + ' kg/s</b>: h₁ = ' + h1 + ', h₂ = ' + h2 + ', h₃ = ' + h3 + ' kJ/kg. Find the compressor power, the cooling rate, the COP and the EER.',
        steps: [
          num({ label: 'Ẇ_comp', answer: Wc, units: units(U.kw, [U.w, U.kjkg, U.bh]), traps: [{ id: 'massless', value: h2 - h1 }, { id: 'state_scrambler', value: m * (h2 - h3) }] }),
          num({ label: 'Q̇_c', answer: Qc, units: units(U.kw, [U.w, U.kjkg, U.bh]), traps: [{ id: 'massless', value: h1 - h3 }, { id: 'state_scrambler', value: m * (h2 - h3) }] }),
          num({ label: 'COP', answer: COP, units: units(U.none, [U.eer, U.kw]), traps: [{ id: 'cop_inverted', value: Wc / Qc }, { id: 'plus_one', value: COP + 1 }] }),
          num({ label: 'EER', answer: EER, units: units(U.eer, [U.none, U.kw]), traps: [{ id: 'k3413', value: COP / K }] }),
        ],
        solution: eq('Ẇ = ṁ(h₂ − h₁) = ' + m + '(' + h2 + ' − ' + h1 + ') = <b>' + plain(Wc, 3) + ' kW</b>', 'h₄ = h₃ → Q̇_c = ṁ(h₁ − h₄) = ' + m + '(' + h1 + ' − ' + h3 + ') = <b>' + plain(Qc, 4) + ' kW</b>', 'COP = Q̇_c/Ẇ = <b>' + plain(COP, 3) + '</b>;  EER = 3.413 × COP = <b>' + plain(EER, 3) + ' Btu/(W·h)</b>') };
    }
    const tons = rng.pick([2, 3, 5, 10, 20, 25, 40]);
    const h3 = rng.int(30, 45), h1 = h3 + rng.pick([60, 64, 70, 75, 80]), h2 = h1 + rng.pick([12, 15, 16, 20]);
    const RE = h1 - h3, Q = tons * 12000, mdot = Q / RE, Wbh = mdot * (h2 - h1), Wkw = Wbh / 3413;
    return { surface: 'ip', points: 8,
      prompt: 'A <b>' + tons + '-ton</b> system runs the cycle h₁ = ' + h1 + ', h₂ = ' + h2 + ', h₃ = ' + h3 + ' Btu/lb. Find the refrigerant mass flow rate (lb/h) and the compressor power in kW.',
      triage: { q: 'How does capacity set the flow?', a: 'Q̇ = ṁ·RE with Q̇ = tons × 12,000 Btu/h, so ṁ = Q̇ / (h₁ − h₄).' },
      steps: [num({ label: 'ṁ', answer: mdot, units: units(U.lbh, [U.kgs, U.blb, U.bh]), traps: [{ id: 'ton_trap', value: tons / RE }, { id: 'state_scrambler', value: Q / (h2 - h3) }] }),
        num({ label: 'Ẇ_comp', answer: Wkw, units: units(U.kw, [U.bh, U.w, U.tons]), traps: [{ id: 'missing_3413', value: Wbh }, { id: 'missing_3413', value: Wbh / 1000 }] })],
      solution: eq('Q̇ = ' + tons + ' × 12,000 = ' + Q.toLocaleString() + ' Btu/h;  RE = ' + h1 + ' − ' + h3 + ' = ' + RE + ' Btu/lb', 'ṁ = Q̇/RE = <b>' + plain(mdot, 4) + ' lb/h</b>', 'Ẇ = ṁ(h₂ − h₁) = ' + plain(Wbh, 4) + ' Btu/h ÷ 3,413 = <b>' + plain(Wkw, 3) + ' kW</b>') };
  } });

  add({ id: 'ae310.eer', topic: 'VC', name: 'EER & COP from tons and kW', weight: 1.6, cat: 'S', family: 'ratios', gen(rng) {
    const canon = rng.chance(0.15);
    const tons = canon ? 40 : rng.pick([3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60]);
    const kw = canon ? 55 : +(tons * rng.pick([0.9, 1.0, 1.1, 1.2, 1.25, 1.3, 1.4, 1.5])).toFixed(1);
    const EER = (tons * 12000) / (kw * 1000), COP = EER / K;
    return { surface: 'tons-kw', source: canon ? 'Lecture 4.2 example (P4.2 Q1)' : null,
      prompt: 'A <b>' + tons + '-ton</b> direct-expansion air conditioner draws an average electrical load of <b>' + kw + ' kW</b>. Find its EER and COP.',
      triage: { q: 'Units of EER?', a: 'Btu/h of cooling per W of electricity: EER = (tons × 12,000) / (kW × 1,000). COP = EER/3.413 (dimensionless).' },
      steps: [num({ label: 'EER', answer: EER, units: units(U.eer, [U.none, U.kw, U.bh]), traps: [{ id: 'ton_trap', value: (tons * 12000) / kw }, { id: 'ton_trap', value: tons / kw }] }),
        num({ label: 'COP', answer: COP, units: units(U.none, [U.eer, U.kw]), traps: [{ id: 'k3413', value: EER * K }, { id: 'cop_inverted', value: 1 / COP }] })],
      solution: eq('EER = (' + tons + ' × 12,000 Btu/h) / (' + kw + ' × 1,000 W) = <b>' + plain(EER, 3) + ' Btu/(W·h)</b>', 'COP = EER / 3.413 = <b>' + plain(COP, 3) + '</b>') };
  } });

  add({ id: 'ae310.cophp', topic: 'HP', name: 'Heat-pump COP & energy balance', weight: 1.5, cat: 'S', family: 'ratios', gen(rng) {
    const s = rng.pick(['cop', 'balance', 'derive']);
    if (s === 'balance') {
      const canon = rng.chance(0.25);
      const W = canon ? 1 : rng.int(1, 4), Qc = canon ? 3 : W * rng.int(2, 4) + rng.int(0, 1);
      return { surface: s, source: canon ? 'Practicum 10.1 Q4' : null, prompt: 'An air-source heat pump in cooling mode uses <b>' + W + ' Btu</b> of work per cycle and takes in <b>' + Qc + ' Btu</b> of heat from the indoor space per cycle. How much heat is discharged at the outdoor coil per cycle?',
        steps: [num({ label: 'Q_out', answer: Qc + W, tol: { abs: 0.01 }, sig: false, units: units('Btu', ['Btu/h', U.kw, U.none]), traps: [{ id: 'plus_one', value: Qc - W }, { id: 'plus_one', value: Qc }] })],
        solution: eq('Energy balance: Q_out = Q_in + W = ' + Qc + ' + ' + W + ' = <b>' + (Qc + W) + ' Btu</b>') };
    }
    const COPc = +(rng.pick([2.2, 2.5, 2.56, 2.8, 3.0, 3.2, 3.5, 4.0])).toFixed(2);
    if (s === 'derive') return concept('Derive the relationship between COP for heating and COP for cooling of the same machine.', [
      { text: 'Energy balance: Q_h = Q_c + W (heat rejected = heat absorbed + work)', kw: ['q_?h', 'q_?c', '\\+ ?w', 'balance', 'reject'] },
      { text: 'COP_h = Q_h / W', kw: ['q_?h ?/ ?w', 'cop_?h'] },
      { text: 'COP_h = (Q_c + W)/W = COP_c + 1', kw: ['\\+ ?1', 'plus 1', 'cop_?c ?\\+'] },
    ], 'Q_h = Q_c + W, so COP_h = Q_h/W = (Q_c + W)/W = COP_c + 1. A heat pump always delivers at least the work it consumes as heat.', { source: 'P4.2 Q5' });
    return { surface: s, source: COPc === 2.56 ? 'P4.2 Q3' : null, prompt: 'An air conditioner has a cooling COP of <b>' + COPc + '</b>. If the same machine runs as a heat pump (same work, same heat flows), what is its heating COP?',
      steps: [num({ label: 'COP_h', answer: COPc + 1, tol: { abs: 0.011 }, sig: false, units: units(U.none, [U.eer, U.kw]), traps: [{ id: 'plus_one', value: COPc }, { id: 'plus_one', value: COPc - 1 }, { id: 'k3413', value: COPc * K }] })],
      solution: eq('COP_h = Q_h/W = (Q_c + W)/W = COP_c + 1 = <b>' + (COPc + 1).toFixed(2) + '</b>') };
  } });

  add({ id: 'ae310.bill', topic: 'HP', name: 'Energy bill → heat loss', weight: 1.0, cat: 'S', family: 'energy', gen(rng) {
    const canon = rng.chance(0.2);
    const COP = canon ? 3.75 : rng.pick([2.5, 3.0, 3.2, 3.5, 4.0]), bill = canon ? 90 : rng.pick([60, 75, 90, 120, 150]), rate = canon ? 0.125 : rng.pick([0.1, 0.12, 0.125, 0.15]), days = canon ? 30 : rng.pick([28, 30, 31]);
    const E = bill / rate, Q = COP * E, kw = Q / (days * 24), bh = kw * 3413;
    return { surface: 'bill', source: canon ? 'Practicum 10.1 Q5' : null,
      prompt: 'A house is heated by a heat pump with average COP <b>' + COP + '</b>. The heating bill was <b>$' + bill + '</b> for a ' + days + '-day month at <b>$' + rate + '/kWh</b>. What was the average rate of heat loss from the house (Btu/h)?',
      steps: [num({ label: 'Electricity used', answer: E, units: units(U.kwh, [U.kw, U.bh, U.usd]) }), num({ label: 'Average heat loss', answer: bh, units: units(U.bh, [U.kw, U.kwh, U.tons]), traps: [{ id: 'bill_divide', value: (E / COP / (days * 24)) * 3413 }, { id: 'missing_3413', value: kw }] })],
      solution: eq('E = $' + bill + ' / ($' + rate + '/kWh) = ' + plain(E, 4) + ' kWh', 'Heat delivered = COP × E = ' + plain(Q, 4) + ' kWh', 'Average = ' + plain(Q, 4) + ' / (' + days + ' × 24 h) = ' + plain(kw, 4) + ' kW × 3,413 = <b>' + Math.round(bh).toLocaleString() + ' Btu/h</b>') };
  } });

  // bin method — one bin (P4.2 Q7 data family)
  function binCase(rng, canon) {
    const design = canon ? 32500 : rng.pick([30000, 32500, 36000, 39000, 45500]);
    const perDeg = design / 65;
    const c47 = canon ? 27750 : rng.pick([27000, 27750, 30000, 33000]), c17 = canon ? 20250 : c47 - rng.pick([6000, 7500, 9000]);
    const slope = (c47 - c17) / 30;
    return { design, perDeg, c47, c17, slope, cap: (T) => c47 + slope * (T - 47), load: (T) => perDeg * (65 - T) };
  }
  M.ae310_binCase = binCase;
  add({ id: 'ae310.bin', topic: 'HP', name: 'Bin method: one temperature bin', weight: 1.4, cat: 'L', family: 'energy', gen(rng) {
    const canon = rng.chance(0.25);
    const C = binCase(rng, canon);
    const T = canon ? rng.pick([17, 62]) : rng.pick([17, 22, 27, 32, 37, 42, 52, 62]);
    const pfull = canon ? (T === 17 ? 2.47 : 2.8) : +(2.4 + (T - 17) * 0.008 + rng.next() * 0.1).toFixed(2);
    const hours = canon ? (T === 17 ? 145 : 730) : rng.pick([145, 222, 379, 596, 667, 631, 602, 730]);
    const load = C.load(T), cap = C.cap(T), frac = Math.min(1, load / cap), short = Math.max(0, load - cap);
    const Pres = short / 3413, Php = frac * pfull, E = (Php + Pres) * hours;
    return { surface: short > 0 ? 'short' : 'part', points: 10, source: canon ? 'P4.2 Q7 (' + T + ' °F bin)' : null,
      prompt: 'Bin method. Design heating load <b>' + C.design.toLocaleString() + ' Btu/h at 0 °F</b> (load ∝ 65 °F − T). Heat pump output <b>' + C.c47.toLocaleString() + ' Btu/h at 47 °F</b> and <b>' + C.c17.toLocaleString() + ' Btu/h at 17 °F</b> (linear). For the <b>' + T + ' °F</b> bin: full-load heat-pump input ' + pfull + ' kW, ' + hours + ' hours. Shortfall is met by electric resistance.',
      triage: { q: 'Order of the bin calculation?', a: 'Load = (design/65)(65 − T); capacity by linear interpolation; run fraction = min(1, load/cap); shortfall/3413 = resistance kW; E = (fraction × P_full + P_res) × hours.' },
      steps: [
        num({ label: 'Space heating load', answer: load, units: units(U.bh, [U.kw, U.kwh]) }),
        num({ label: 'Heat-pump capacity', answer: cap, units: units(U.bh, [U.kw, U.kwh]) }),
        num({ label: 'Run fraction of the hour (in %)', answer: frac * 100, tol: { abs: 0.6 }, sig: false, units: units(U.pct, [U.none, U.kw]) }),
        num({ label: 'Resistance heat', answer: Pres, tol: { abs: 0.035 }, sig: false, units: units(U.kw, [U.bh, U.kwh]), traps: short > 0 ? [{ id: 'missing_3413', value: short }] : [] }),
        num({ label: 'Bin energy', answer: E, units: units(U.kwh, [U.kw, U.bh]), traps: [{ id: 'full_time', value: (pfull + Pres) * hours }, { id: 'missing_3413', value: (Php + short) * hours }] }),
      ],
      solution: eq('Load = (' + C.design.toLocaleString() + '/65)(65 − ' + T + ') = ' + plain(C.perDeg, 4) + ' × ' + (65 - T) + ' = <b>' + Math.round(load).toLocaleString() + ' Btu/h</b>',
        'Capacity = ' + C.c47.toLocaleString() + ' + ' + plain(C.slope, 4) + '(' + T + ' − 47) = <b>' + Math.round(cap).toLocaleString() + ' Btu/h</b>',
        'Run fraction = min(1, ' + Math.round(load) + '/' + Math.round(cap) + ') = <b>' + (frac * 100).toFixed(1) + '%</b>',
        'Shortfall = ' + Math.round(short).toLocaleString() + ' Btu/h → ' + plain(Pres, 3) + ' kW',
        'E = (' + (frac).toFixed(3) + '·' + pfull + ' + ' + Pres.toFixed(3) + ') × ' + hours + ' = <b>' + E.toFixed(1) + ' kWh</b>') };
  } });

  add({ id: 'ae310.balance', topic: 'HP', name: 'Balance point & supplemental heat', weight: 1.0, cat: 'S', family: 'energy', gen(rng) {
    const canon = rng.chance(0.25);
    const C = binCase(rng, canon);
    // perDeg (65 − T) = c47 + slope (T − 47) → T = (65 perDeg − c47 + 47 slope)/(perDeg + slope)
    const T = (65 * C.perDeg - C.c47 + 47 * C.slope) / (C.perDeg + C.slope);
    return { surface: 'bp', source: canon ? 'P4.2 Q7 data (balance at 22 °F)' : null,
      prompt: 'Heating load = ' + Math.round(C.perDeg) + '(65 − T) Btu/h. Heat-pump capacity = ' + C.c47.toLocaleString() + ' + ' + plain(C.slope, 4) + '(T − 47) Btu/h (T in °F). Find the balance point.',
      steps: [num({ label: 'Balance point', answer: T, tol: { abs: 0.6 }, sig: false, units: units(U.F, ['°C', U.bh]) }), { kind: 'choice', label: 'Below the balance point…', options: ['the heat pump cycles off because it has excess capacity', 'the heat pump runs continuously and supplemental (resistance) heat covers the shortfall', 'the building load decreases'], answer: 1 }],
      solution: eq('Set load = capacity: ' + Math.round(C.perDeg) + '(65 − T) = ' + C.c47 + ' + ' + plain(C.slope, 4) + '(T − 47) → T = <b>' + T.toFixed(1) + ' °F</b>') + '<p>As outdoor temperature drops, load rises while heat-pump capacity falls. Below the balance point the heat pump runs 100% and auxiliary heat makes up the difference.</p>' };
  } });

  add({ id: 'ae310.ground', topic: 'GSHP', name: 'Ground-loop sizing rules', weight: 0.9, cat: 'S', family: 'ground', gen(rng) {
    if (rng.chance(0.5)) {
      const tons = rng.pick([2, 3, 4, 5, 6, 8]);
      return { surface: 'len', prompt: 'Using the lecture rule of thumb for a typical residence, how many feet of ground-loop tube does a <b>' + tons + '-ton</b> ground-source heat pump need?',
        steps: [num({ label: 'Tube length', answer: 250 * tons, tol: { abs: 1 }, sig: false, units: units(U.ft, [U.tons, 'ft/ton']), traps: [{ id: 'loop_short', value: 250 / tons }] })],
        solution: eq('≈ 250 ft per ton × ' + tons + ' tons = <b>' + 250 * tons + ' ft</b> (trenches ≈ 6 ft apart to avoid thermal interference)'), source: 'Lecture 4.2 (250 ft/ton)' };
    }
    const L = rng.pick([500, 750, 1000, 1250, 1500, 2000]);
    return { surface: 'tons', prompt: 'A residence has <b>' + L.toLocaleString() + ' ft</b> of closed-loop ground tube. Using the lecture rule of thumb, roughly how many tons of heating can it support?',
      steps: [num({ label: 'Capacity', answer: L / 250, tol: { abs: 0.01 }, sig: false, units: units(U.tons, [U.ft, U.bh]), traps: [{ id: 'loop_short', value: L * 250 }] })],
      solution: eq(L + ' ft ÷ 250 ft/ton = <b>' + L / 250 + ' tons</b> (lecture: 4 tons for 1,000 ft)'), source: 'Lecture 4.2 (4 tons per 1,000 ft)' };
  } });

  add({ id: 'ae310.units', topic: 'VC', name: 'Tons · Btu/h · kW conversions', weight: 0.8, cat: 'S', family: 'ratios', gen(rng) {
    const s = rng.pick(['t2k', 'k2b', 'b2t']);
    if (s === 't2k') { const t = rng.pick([1, 2, 3, 5, 10, 25]); const v = (t * 12000) / 3413; return { surface: s, prompt: 'Convert <b>' + t + ' tons</b> of cooling to kW.', steps: [num({ label: 'kW', answer: v, units: units(U.kw, [U.bh, U.tons]), traps: [{ id: 'missing_3413', value: t * 12000 }, { id: 'ton_trap', value: t / 3.413 }] })], solution: eq(t + ' × 12,000 Btu/h ÷ 3,413 Btu/h per kW = <b>' + plain(v, 3) + ' kW</b>') }; }
    if (s === 'k2b') { const k = rng.pick([1.5, 2, 3.5, 5, 7.5, 12]); return { surface: s, prompt: 'A resistance heater draws <b>' + k + ' kW</b>. What is its output in Btu/h?', steps: [num({ label: 'Btu/h', answer: k * 3413, units: units(U.bh, [U.kw, U.tons]), traps: [{ id: 'missing_3413', value: k / 3413 }] })], solution: eq(k + ' kW × 3,413 = <b>' + Math.round(k * 3413).toLocaleString() + ' Btu/h</b> (COP = 1)') }; }
    const b = rng.pick([18000, 24000, 36000, 48000, 60000, 90000]);
    return { surface: s, prompt: 'A unit is rated <b>' + b.toLocaleString() + ' Btu/h</b> of cooling. How many tons?', steps: [num({ label: 'tons', answer: b / 12000, tol: { abs: 0.01 }, sig: false, units: units(U.tons, [U.kw, U.bh]), traps: [{ id: 'ton_trap', value: b / 3413 }] })], solution: eq(b.toLocaleString() + ' / 12,000 = <b>' + b / 12000 + ' tons</b>') };
  } });

  const STATES = [
    () => choice('In the basic vapor-compression cycle, what is the refrigerant at <b>state 1</b> (compressor inlet)?', ['Low-pressure, low-temperature vapor (saturated/slightly superheated)', 'High-pressure superheated vapor', 'High-pressure saturated liquid', 'Low-pressure liquid–vapor mixture'], 0, 'State 1 leaves the evaporator: low P, low T vapor.', { source: 'Lecture 4.1 state table' }),
    () => choice('What is the refrigerant at <b>state 2</b> (compressor outlet)?', ['Low-pressure vapor', 'High-pressure, high-temperature superheated vapor', 'High-pressure liquid', 'Low-pressure mixture'], 1, 'The compressor raises pressure and temperature: superheated vapor.'),
    () => choice('What is the refrigerant at <b>state 3</b> (condenser outlet)?', ['High-pressure (saturated/subcooled) liquid', 'Low-pressure vapor', 'High-pressure superheated vapor', 'Low-pressure liquid–vapor mixture'], 0, 'The condenser rejects heat at high pressure until the refrigerant is liquid.'),
    () => choice('What is the refrigerant at <b>state 4</b> (expansion valve outlet)?', ['Low-pressure, low-temperature liquid–vapor mixture', 'High-pressure liquid', 'Superheated vapor', 'Subcooled liquid at high pressure'], 0, 'Throttling drops pressure (and temperature) at constant enthalpy, flashing part of the liquid: a low-quality mixture.'),
    () => choice('On a P-h diagram, the expansion (throttling) process 3 → 4 is drawn as…', ['A vertical line (constant enthalpy)', 'A horizontal line (constant pressure)', 'A line up and to the right', 'A curve along the saturation dome'], 0, 'Throttling is isenthalpic: h₄ = h₃, so it is vertical, pressure dropping.'),
    () => choice('On a P-h diagram, evaporation 4 → 1 is drawn as…', ['A horizontal line at low pressure, moving right (h increases)', 'A horizontal line at high pressure moving left', 'A vertical line', 'A line up and to the right'], 0, 'The evaporator absorbs heat at constant (low) pressure; enthalpy rises by RE.'),
    () => choice('On a P-h diagram, the region to the RIGHT of the vapor dome is…', ['Subcooled liquid', 'Liquid–vapor mixture', 'Superheated vapor', 'Solid'], 2, 'Left of the dome: subcooled (compressed) liquid. Under the dome: mixture. Right: superheated vapor. The peak is the critical point.'),
    () => choice('Inside the vapor dome on a P-h diagram, lines of constant temperature are…', ['Horizontal (temperature and pressure are tied during phase change)', 'Vertical', 'Steeply sloped like isentropes', 'Undefined'], 0, 'During phase change T = T_sat(P), so isotherms coincide with isobars: horizontal under the dome.'),
    () => concept('Describe the four main components of the vapor-compression cycle and what happens in each.', [
      { text: 'Compressor: raises pressure and temperature of the vapor; work input (1 → 2)', kw: ['compressor', 'work', 'pressure'] },
      { text: 'Condenser: rejects heat at high pressure; vapor condenses to liquid (2 → 3)', kw: ['condenser', 'reject', 'condens'] },
      { text: 'Expansion valve: drops pressure and temperature at constant enthalpy (3 → 4)', kw: ['expansion', 'valve', 'throttl', 'constant enthalpy', 'isenthalpic'] },
      { text: 'Evaporator: absorbs heat (refrigeration effect) at low pressure; mixture evaporates (4 → 1)', kw: ['evaporat', 'absorb'] },
    ], 'Compressor (work in, P and T rise) → condenser (heat rejected at high P, condenses) → expansion valve (throttling, constant h, P drops) → evaporator (absorbs heat at low P, the useful refrigeration effect).', { source: 'P4.1 Q7' }),
    () => concept('Define "refrigeration cycle" and name its major engineering applications.', [
      { text: 'Thermodynamic cycle that moves heat from a lower-temperature space to a higher-temperature environment', kw: ['low', 'high', 'temperature', 'transfer', 'move'] },
      { text: 'Requires an energy (work) input', kw: ['work', 'energy input', 'input'] },
      { text: 'Applications: comfort air conditioning, heat pumps, refrigerators/freezers, industrial/medical cooling', kw: ['air condition', 'comfort', 'heat pump', 'refrigerator', 'industrial', 'medical'] },
    ], 'A refrigeration cycle uses work input to move heat from a cold space to a warmer environment. Applications: comfort cooling and heat pumps, refrigeration and freezing, and industrial/medical process cooling.', { source: 'P4.1 Q1' }),
  ];
  add({ id: 'ae310.states', topic: 'VC', name: 'States, components & the P-h diagram', weight: 1.8, cat: 'C', family: 'concept', gen: (rng) => pickC(rng, STATES) });

  const HP = [
    () => choice('Which heat pump type uses a water loop circulating through the building as its source/sink?', ['Air-source', 'Water-source', 'Ground-coupled', 'Surface-water'], 1, 'Water-source heat pumps share a building water loop. Ground-source is the umbrella for ground-coupled, groundwater and surface-water systems.'),
    () => choice('Compared with a closed-loop ground-source system, an OPEN-loop system…', ['Uses an antifreeze solution in sealed piping', 'Needs an available groundwater source, can be more efficient, but needs water-quality monitoring', 'Has the highest drilling cost and no environmental impact', 'Cannot provide heating'], 1, 'Open loop: groundwater directly, higher efficiency, lower upfront cost if water is available, but monitoring and possible groundwater impact. Closed loop: sealed antifreeze/water loop, higher excavation cost, minimal maintenance.'),
    () => concept('Advantages and limitations of AIR-source heat pumps.', [
      { text: 'Advantages: easy to install, low first cost, works with decentralized systems, efficient', kw: ['install', 'cost', 'cheap', 'decentral', 'efficien'] },
      { text: 'Performance (capacity and COP) drops as outdoor temperature drops', kw: ['outdoor', 'cold', 'temperature', 'drop'] },
      { text: 'Needs auxiliary/backup (electric resistance) heat', kw: ['auxiliary', 'backup', 'supplement', 'resistance'] },
      { text: 'Coil frosting → defrost cycle (outdoor fan stops, unit reverses to cooling mode)', kw: ['defrost', 'frost', 'ice'] },
    ], 'ASHPs are cheap and easy to install and efficient in mild weather, but capacity and COP fall as it gets colder, so they need backup heat, and the outdoor coil ices and must be defrosted by reversing to cooling mode.'),
    () => concept('Advantages and limitations of GROUND-source heat pumps.', [
      { text: 'Stable ground temperature → high, consistent efficiency, works well in cold weather', kw: ['stable', 'constant', 'consistent', 'cold', 'efficien'] },
      { text: 'Reduces peak electric demand; LEED/tax credits', kw: ['peak', 'demand', 'leed', 'tax'] },
      { text: 'High construction cost (drilling/excavation) and long payback', kw: ['cost', 'drill', 'excavat', 'payback', 'expensive'] },
      { text: 'Needs land/space for the loop; pumping energy in winter', kw: ['space', 'land', 'pump'] },
    ], 'GSHPs exploit the stable ground temperature for high, steady efficiency even in cold weather and cut peak demand (with LEED/tax credits). Downsides: expensive drilling or trenching, long payback, loop space and winter pumping energy.'),
    () => concept('Describe key benefits of heat pump systems.', [
      { text: 'Move heat rather than generate it → 300–400% efficiency (COP 3–4)', kw: ['move', 'transfer', '300', '400', 'cop'] },
      { text: 'Heating AND cooling from one system', kw: ['both', 'heating and cooling', 'single'] },
      { text: 'Electrification: no combustion, lower emissions, can run on renewables; better indoor air (no CO/NOx)', kw: ['electri', 'emission', 'carbon', 'renewable', 'combustion'] },
      { text: 'Lower operating cost, especially in moderate climates', kw: ['operating', 'cost', 'cheaper'] },
    ], 'Heat pumps move heat instead of making it (COP 3–4, i.e. 300–400%), give heating and cooling in one unit, eliminate combustion (fewer emissions and indoor pollutants, renewable-ready), and cut operating cost in moderate climates.'),
    () => choice('What is the main difference between EER and SEER?', ['EER is for heating, SEER for cooling', 'EER is at one rating condition; SEER is the seasonal ratio over a typical cooling season (varying temperatures, part load)', 'SEER is dimensionless, EER is not', 'They are identical'], 1, 'EER is an instantaneous rating at fixed conditions. SEER = seasonal cooling output (Btu) / seasonal energy input (W·h) for a U.S. average climate.', { source: 'P4.2 Q4' }),
    () => choice('HSPF is defined as…', ['Seasonal heating output (Btu) / seasonal electric energy (W·h)', 'Instantaneous heating COP', 'Cooling output per watt at 95 °F', 'Heating capacity at 5 °F'], 0, 'Heating Seasonal Performance Factor: Btu of heat over the season divided by W·h used. Typical range 7–18+.'),
    () => choice('Energy Star minimum for AIR-source heat pumps:', ['SEER 14 and heating COP 2.4 (HSPF 8.2)', 'SEER 16.2 and COP 3.3', 'SEER 14.1 and COP 3.6', 'SEER 25 and COP 5'], 0, 'Air-source: SEER 14, COP 2.4 (HSPF 8.2). Open-loop GSHP: SEER 14.1, COP 3.6 (HSPF 12.2). Closed-loop GSHP: SEER 16.2, COP 3.3 (HSPF 11.2).', { source: 'Lecture 4.2' }),
    () => choice('Energy Star minimum for CLOSED-loop ground-source heat pumps:', ['SEER 14, COP 2.4', 'SEER 14.1, COP 3.6', 'SEER 16.2, COP 3.3', 'SEER 18, COP 4.0'], 2, 'Closed loop: SEER 16.2 Btu/W·h, COP 3.3 (HSPF 11.2).', { source: 'Lecture 4.2' }),
    () => choice('NEEP\'s cold-climate air-source heat pump specification requires (among others)…', ['COP ≥ 1.75 at 5 °F; HSPF ≥ 9 (ductless) / ≥ 10 (ducted)', 'COP ≥ 4 at 47 °F only', 'Single-speed compressors', 'No reporting at multiple conditions'], 0, 'Variable capacity, high rated heating efficiency (≥ 9 HSPF ductless, ≥ 10 ducted), COP ≥ 1.75 at 5 °F, data at multiple conditions.', { source: 'Lecture 4.2' }),
    () => choice('What are the units of EER and COP?', ['Both dimensionless', 'EER in Btu/(W·h); COP dimensionless', 'EER in W/W; COP in Btu/(W·h)', 'Both in Btu/h'], 1, 'EER mixes units (Btu/h of cooling per W); COP is a ratio of like units. EER = 3.413 × COP.', { source: 'P4.2 Q2' }),
    () => choice('Ground-source heat pumps include which three sub-types?', ['Ground-coupled (buried tubing), groundwater, surface water (lake/stream)', 'Packaged, split, ductless', 'Air-to-air, air-to-water, water-to-air', 'VRF, chiller, boiler'], 0, 'Ground-coupled (closed loop in earth), ground-water (wells), surface-water (lake or stream).'),
  ];
  add({ id: 'ae310.hp', topic: 'HP', name: 'Heat-pump types, ratings & standards', weight: 1.8, cat: 'C', family: 'concept', gen: (rng) => pickC(rng, HP) });

  const HIST = [
    () => choice('Which refrigerant is A1 (non-flammable, low toxicity) but a potent greenhouse gas with GWP ≈ 1,430?', ['R-12', 'R-13', 'R-134a', 'Ammonia'], 2, 'R-134a (CF₃CH₂F): A1 safety class, GWP 1,430. R-12 and R-13 are ozone-depleting CFCs banned in the U.S.', { source: 'Lecture 4.1' }),
    () => choice('R-12 ("Freon", CCl₂F₂) was phased out because…', ['It is highly flammable', 'It significantly depletes the ozone layer', 'It is too expensive', 'It only works at very low temperatures'], 1, 'CFCs like R-12 deplete stratospheric ozone; U.S. production and import are banned.'),
    () => concept('Explain Franklin and Hadley\'s 1758 experiment and its key finding.', [
      { text: 'Wetted a thermometer bulb with volatile liquid (ether/alcohol) and sped evaporation with bellows', kw: ['ether', 'alcohol', 'evapor', 'bellows', 'thermometer'] },
      { text: 'Temperature fell below freezing (≈65 °F → 7 °F); ice formed', kw: ['7', 'freez', 'ice', 'below'] },
      { text: 'Finding: evaporation absorbs heat — the core principle of refrigeration', kw: ['absorb', 'heat', 'cool'] },
    ], 'They repeatedly wetted a thermometer bulb with ether and blew on it to speed evaporation; the reading fell from about 65 °F to 7 °F and ice formed. Evaporation absorbs heat — the principle behind every evaporator.', { source: 'P4.1 Q2' }),
    () => choice('Willis Carrier\'s 1902 problem at Sackett & Wilhelms (Brooklyn) was…', ['Cooling a hospital ward', 'Humidity wrinkling printed pages — he removed moisture by passing air over chilled coils below its dew point', 'Making ice for yellow-fever patients', 'Keeping food frozen on ships'], 1, 'Excess humidity distorted paper. Carrier chilled air below its dew point so water condensed out on coils: the first modern air conditioning.', { source: 'Lecture 4.1' }),
    () => choice('Dr. John Gorrie\'s ice machine (1844; patent 1851) worked by…', ['Evaporating ether', 'Compressing air, removing the heat of compression, then expanding it to chill brine', 'Absorption with ammonia', 'Thermoelectric cooling'], 1, 'Compress air, cool it, expand it: the expanding air absorbs heat from brine, making ice.', { source: 'Lecture 4.1' }),
  ];
  add({ id: 'ae310.history', topic: 'VC', name: 'Refrigerants & history', weight: 0.6, cat: 'C', family: 'concept', gen: (rng) => pickC(rng, HIST) });

  M.registerPack({
    id: 'ae310', code: 'AE 310', title: 'HVAC · Exam 4 (Module 4)', exam: '2026-12-15T14:30:00', place: 'see Canvas',
    hue: 205, calculator: true,
    format: 'Exam 4 = 15% of grade, Module 4 only: vapor compression, P-h diagram, COP/EER, heat pumps, ground-source loops. Check Canvas for whether a note sheet is allowed (Exam 3 allowed one).',
    blueprint: { C: 0.35, S: 0.3, L: 0.35 },
    boss: { n: 8, min: 40 },
    topics: { VC: 'Vapor-compression cycle', HP: 'Heat pumps', GSHP: 'Ground-source loops' },
    gauntlets: [
      { name: 'Ratio Riot', kcs: ['ae310.eer', 'ae310.cophp', 'ae310.units', 'ae310.cophp'] },
      { name: 'Enthalpy Ladder', kcs: ['ae310.cycle', 'ae310.massflow', 'ae310.states'] },
    ],
    misconceptions, kcs,
  });

  M.canonChecks = (M.canonChecks || []).concat([function (M, check, near, findItem) {
    let it = findItem('ae310.cycle', (i) => /Lecture 4.1 example/.test(i.source || ''));
    check('AE310 lecture example found', !!it);
    if (it) { const a = it.steps.map((s) => s.answer); check('AE310 RE = 20', a[0] === 20); check('AE310 W = 10', a[1] === 10); check('AE310 Rej = 30', a[2] === 30); check('AE310 COP = 2.0', a[3] === 2); check('AE310 EER = 6.826', near(a[4], 6.826, 1e-9)); }
    it = findItem('ae310.eer', (i) => /Lecture 4.2 example/.test(i.source || ''));
    if (it) { check('AE310 40 ton/55 kW EER = 8.73', near(it.steps[0].answer, 8.727, 0.001)); check('AE310 COP = 2.56', near(it.steps[1].answer, 2.557, 0.002)); }
    it = findItem('ae310.massflow', (i) => /Practicum 10.1/.test(i.source || ''));
    if (it) { const a = it.steps.map((s) => s.answer); check('P10.1 W = 3.12 kW', near(a[0], 3.12, 1e-9)); check('P10.1 Qc = 11.96 kW', near(a[1], 11.96, 1e-9)); check('P10.1 COP = 3.83', near(a[2], 3.8333, 0.0001)); check('P10.1 EER ≈ 13.1', near(a[3], 13.08, 0.02)); }
    it = findItem('ae310.bill', (i) => /Practicum 10.1 Q5/.test(i.source || ''));
    if (it) check('P10.1 Q5 heat loss ≈ 12,800 Btu/h', near(it.steps[1].answer, 12798.75, 0.5));
    it = findItem('ae310.cophp', (i) => /Practicum 10.1 Q4/.test(i.source || ''));
    if (it) check('P10.1 Q4 Q_out = 4 Btu', it.steps[0].answer === 4);
    it = findItem('ae310.bin', (i) => /17 °F bin/.test(i.source || ''));
    if (it) { check('Bin 17°F load = 24,000', near(it.steps[0].answer, 24000, 1e-6)); check('Bin 17°F E = 517.5 kWh', near(it.steps[4].answer, 517.47, 0.05), it.steps[4].answer); }
    it = findItem('ae310.bin', (i) => /62 °F bin/.test(i.source || ''));
    if (it) { check('Bin 62°F cap = 31,500', near(it.steps[1].answer, 31500, 1e-6)); check('Bin 62°F E = 97.3 kWh', near(it.steps[4].answer, 97.3, 0.05), it.steps[4].answer); }
    it = findItem('ae310.balance', (i) => /balance at 22/.test(i.source || ''));
    if (it) check('Balance point = 22 °F', near(it.steps[0].answer, 22, 1e-9), it.steps[0].answer);
  }]);
})(typeof window !== 'undefined' ? window : globalThis);
