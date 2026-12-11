/* Instructor worked numbers. Each check cites its source document. */
'use strict';
module.exports = function (M, check, near) {
  let canonCount = 0;
  const L = Math.log10;
  // Find a seed whose generated item has a given source tag.
  function findItem(kc, pred, max) {
    for (let s = 0; s < (max || 6000); s++) { const it = M.makeItem(kc, s); if (pred(it)) { canonCount++; return it; } }
    check('canon item reachable: ' + kc + ' ' + String(pred).slice(0, 90), false);
    return null;
  }
  if (M.packs.ae309) {
    // Final review Q1a: 0.200 Pa → Lp = 80 dB
    let it = findItem('ae309.t1_lp', (i) => i.source === 'Final review Q1a');
    check('AE309 review Q1a found', !!it);
    if (it) check('AE309 Q1a Lp = 80 dB', Math.round(it.steps[0].answer) === 80, it.steps[0].answer);
    // Final review Q1b: Lw = 98 dB → W = 6.31e-3 W
    it = findItem('ae309.t1_lw', (i) => i.source === 'Final review Q1b');
    check('AE309 review Q1b found', !!it);
    if (it) check('AE309 Q1b W = 6.31e-3 W', near(it.steps[0].answer, 6.31e-3, 0.01e-3), it.steps[0].answer);
    // Final review Q6: 10×20×10 ft, carpet 0.9, gypsum 0.1, 1 kHz → V 2000, S 1000, ᾱ 0.26, Eyring
    it = findItem('ae309.t4_rt', (i) => /Final review Q6/.test(i.source || ''));
    check('AE309 review Q6 found', !!it);
    if (it) {
      const st = it.steps;
      check('Q6 V = 2000 ft³', st[0].answer === 2000);
      check('Q6 S = 1000 ft²', st[1].answer === 1000);
      check('Q6 ᾱ = 0.26', near(st[2].answer, 0.26, 1e-9));
      check('Q6 uses Norris–Eyring (ᾱ > 0.2)', st[3].answer === 1);
      const expected = (0.049 * 2000) / (-1000 * Math.log(0.74) + 4 * 3.26e-4 * 2000);
      check('Q6 RT = 0.323 s', near(st[5].answer, expected, 1e-9) && near(st[5].answer, 0.323, 0.0006), st[5].answer);
    }
    // Topic 4 Example 2: classroom ᾱ = 0.0586, RT = 2.48 s (Sabine)
    it = findItem('ae309.t4_rt', (i) => /Example 2/.test(i.source || ''));
    check('AE309 T4 Ex2 found', !!it);
    if (it) {
      check('Ex2 S_T = 3650', it.steps[1].answer === 3650);
      check('Ex2 ᾱ = 0.0586', near(it.steps[2].answer, 0.0586, 0.00005), it.steps[2].answer);
      check('Ex2 Sabine', it.steps[3].answer === 0);
      check('Ex2 RT = 2.48 s', near(it.steps[5].answer, 2.48, 0.005), it.steps[5].answer);
    }
    // Topic 1: rock concert — 63 Hz–8 kHz 1/3-oct, 90 dBA @ 16 m, T = 5 °C → 66 dBA @ 256 m
    it = findItem('ae309.t1_dist', (i) => /rock-concert/.test(i.source || ''));
    check('AE309 T1 concert found', !!it);
    if (it) {
      check('concert f_lower ≈ 56.1 Hz', near(it.steps[0].answer, 56.13, 0.05), it.steps[0].answer);
      check('concert c ≈ 334 m/s', near(it.steps[1].answer, 334.2, 0.2), it.steps[1].answer);
      check('concert D_min ≈ 11.9 m', near(it.steps[3].answer, 11.91, 0.05), it.steps[3].answer);
      check('concert valid (16 m ≥ 2λ)', it.steps[4].answer === 0);
      check('concert L₂ = 66 dBA', Math.round(it.steps[5].answer) === 66, it.steps[5].answer);
    }
    // Topic 1: 63 Hz octave lower limit 44.548 Hz (notes p.37c)
    check('63 Hz octave f_lower = 44.548', near(63 / Math.SQRT2, 44.548, 0.001));
    // Topic 1: AHU dB addition 70,75,73,77,61,65 → 81 dB
    it = findItem('ae309.t1_dbadd', (i) => /dB addition example/.test(i.source || ''));
    check('AE309 AHU sum found', !!it);
    if (it) check('AHU total = 81 dB', Math.round(it.steps[0].answer) === 81, it.steps[0].answer);
    // Topic 5a: STC-52 example qualifies; sum of deficiencies 23, max 5
    const tl = [34, 37, 43, 44, 43, 50, 54, 53, 58, 54, 52, 58, 56, 58, 52, 53];
    const d = M.ae309_stcDef(tl, 52);
    check('STC-52 example sum = 23', d.sum === 23, d.sum);
    check('STC-52 example max = 5', d.max === 5, d.max);
    check('STC-52 example rating = 52', M.ae309_stcOf(tl) === 52, M.ae309_stcOf(tl));
    // Topic 5a: door 3×7, TL 32 with 2% gap → 17 dB; 1% → 20 dB (TopHat answer D)
    const comp = (pct) => { const S = 21, g = S * pct / 100; return 10 * L(S / ((S - g) * Math.pow(10, -3.2) + g)); };
    check('door 2% gap → 17 dB', Math.round(comp(2)) === 17, comp(2));
    check('door 1% gap → 20 dB', Math.round(comp(1)) === 20, comp(1));
    it = findItem('ae309.t5_comp', (i) => /2% opening/.test(i.source || ''));
    if (it) check('generator door 2% → 17 dB', Math.round(it.steps[2].answer) === 17, it.steps[2].answer);
    // Topic 6: Room 1 BNL → ~NC-44 (TopHat option C)
    const nc = M.ae309_ncOf([57, 55, 49, 44, 43, 43, 41, 40]);
    check('Room 1 NC ≈ 44', Math.round(nc.nc) === 44, nc.nc);
    check('Room 1 governing band = 2 kHz', nc.band === 5, nc.band);
    // Topic 4 TopHat: opera 175,000 ft³ → 1.25 s
    it = findItem('ae309.t4_design', (i) => /opera, 175,000/.test(i.source || ''));
    if (it) check('opera 175k ft³ ≈ 1.25 s', near(it.steps[0].answer, 1.25, 0.08), it.steps[0].answer);
    // Topic 3 TopHat: 100 m³ at 500 Hz metric → A_air = a_a·V = 0.06
    check('A_air 100 m³ @500 Hz = 0.06', near(6.0e-4 * 100, 0.06, 1e-12));
    // 1/3-octave 125 Hz limits ~111 / ~140 (TopHat "~110 and ~140")
    check('125 Hz third-octave limits', near(125 / Math.pow(2, 1 / 6), 111.4, 0.1) && near(125 * Math.pow(2, 1 / 6), 140.3, 0.1));
  }
  if (M.canonChecks) M.canonChecks.forEach((fn) => fn(M, check, near, findItem));
  console.log('Canonical instructor items located: ' + canonCount);
};
