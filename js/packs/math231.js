/* MATH 231 — Calculus of Several Variables (Rogawski Ch. 12–14). Final Thu 12/17 08:00, 35% of grade.
   No calculators: every generator produces hand-friendly numbers and expects exact answers.
   Sources: "MATH 231 Syllabus - Fall 2026.md" (objectives, schedule), "231_hw8_key.pdf", "231_hw9_key.pdf". */
(function (G) {
  'use strict';
  const M = G.MOE;
  const { esc } = M;

  // ---------- exact-ish formatting ----------
  function fr(x) { // rational string for a float that is (nearly) rational with small denominator
    if (Number.isInteger(x)) return String(x);
    for (let d = 2; d <= 720; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9) return M.frac(n, d); }
    return String(+x.toPrecision(10));
  }
  const frH = (x) => { const s = fr(x); return s.includes('/') ? s.replace(/^(-?)(\d+)\/(\d+)$/, '$1<sup>$2</sup>⁄<sub>$3</sub>') : s; };
  const vstr = (v) => '⟨' + v.map(fr).join(', ') + '⟩';
  const vasc = (v) => '<' + v.map(fr).join(', ') + '>';
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const addv = (a, b) => a.map((x, i) => x + b[i]);
  const scl = (k, a) => a.map((x) => k * x);
  const n2 = (a) => dot(a, a);
  // √n simplified: returns {k, r} with n = k²r
  function sqrtParts(n) { let k = 1, r = n; for (let f = 2; f * f <= r; f++) while (r % (f * f) === 0) { r /= f * f; k *= f; } return { k, r }; }
  function sqrtStr(n) { if (n === 0) return '0'; const { k, r } = sqrtParts(n); return r === 1 ? String(k) : (k === 1 ? '' : k) + '√' + r; }
  function sqrtAsc(n) { const { k, r } = sqrtParts(n); return r === 1 ? String(k) : (k === 1 ? '' : k + '*') + 'sqrt(' + r + ')'; }
  // a·√n / d, simplified (a, d integers)
  function radFrac(a, n, d) {
    const { k, r } = sqrtParts(n); let num = a * k, den = d;
    const g = M.gcd(num, den) || 1; num /= g; den /= g; if (den < 0) { num = -num; den = -den; }
    const rad = r === 1 ? '' : '√' + r, radA = r === 1 ? '' : 'sqrt(' + r + ')';
    let disp, asc;
    if (r === 1) { disp = M.frac(num, den); asc = disp; }
    else {
      const coef = num === 1 ? '' : num === -1 ? '-' : String(num);
      disp = coef + rad + (den === 1 ? '' : '/' + den);
      asc = (num === 1 ? '' : num === -1 ? '-' : num + '*') + radA + (den === 1 ? '' : '/' + den);
    }
    return { disp, asc, val: (num * Math.sqrt(r)) / den };
  }
  const eq = (...lines) => '<div class="eq">' + lines.join('<br>') + '</div>';
  const vecStep = (o) => Object.assign({ kind: 'vec', rel: 1e-6 }, o);
  const exprStep = (o) => Object.assign({ kind: 'expr', rel: 1e-6 }, o);
  // polynomial terms [c, px, py] → display html / ascii (variables x,y by default)
  function poly(terms, vars) {
    vars = vars || ['x', 'y', 'z'];
    const t = terms.filter((x) => x[0] !== 0);
    if (!t.length) return { h: '0', a: '0' };
    let h = '', a = '';
    t.forEach((term, i) => {
      const c = term[0], pw = term.slice(1);
      const mono = pw.map((p, k) => (p === 0 ? '' : vars[k] + (p === 1 ? '' : '<sup>' + p + '</sup>'))).join('');
      const monoA = pw.map((p, k) => (p === 0 ? '' : vars[k] + (p === 1 ? '' : '^' + p))).filter(Boolean).join('*');
      const abs = Math.abs(c);
      const cs = mono && abs === 1 ? '' : fr(abs);
      h += (i === 0 ? (c < 0 ? '−' : '') : c < 0 ? ' − ' : ' + ') + cs + mono;
      a += (i === 0 ? (c < 0 ? '-' : '') : c < 0 ? ' - ' : ' + ') + (cs && monoA ? cs + '*' + monoA : cs + monoA);
    });
    return { h, a };
  }
  function polyEval(terms, pt) { return terms.reduce((s, t) => s + t[0] * t.slice(1).reduce((p, e, k) => p * Math.pow(pt[k], e), 1), 0); }
  function polyD(terms, k) { return terms.filter((t) => t[k + 1] > 0).map((t) => { const n = t.slice(); n[0] = t[0] * t[k + 1]; n[k + 1]--; return n; }); }
  const vecNice = (rng, lo, hi) => [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)];
  const nonzeroVec = (rng, lo, hi) => { let v; do { v = vecNice(rng, lo, hi); } while (v.every((x) => x === 0)); return v; };
  const QUADS = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [2, 10, 11, 15], [3, 4, 12, 13], [2, 1, 2, 3]];
  const PAIRS = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]];
  function signed(rng, arr) { return arr.map((x) => x * rng.sign()); }
  function permute(rng, arr) { return rng.shuffle(arr); }

  // ---------- misconceptions ----------
  const misconceptions = {
    cross_sign: { name: 'The j-Flipper', tell: 'Gets the sign of the j (middle) component of a cross product wrong.', fix: 'u × v = ⟨u₂v₃ − u₃v₂, −(u₁v₃ − u₃v₁), u₁v₂ − u₂v₁⟩. The middle cofactor carries a minus sign.', kcs: ['math231.cross', 'math231.plane', 'math231.area'] },
    cross_order: { name: 'The Backwards Cross', tell: 'Computes v × u when the problem asks for u × v.', fix: 'Cross product is anti-commutative: v × u = −(u × v). Keep the order of the rows.', kcs: ['math231.cross'] },
    proj_norm: { name: 'The Half-Normalizer', tell: 'Divides by |v| instead of |v|² in the vector projection.', fix: 'proj_v u = (u·v / v·v) v. Dividing by |v| alone gives a vector of the wrong length (scalar component uses |v|).', kcs: ['math231.proj'] },
    proj_order: { name: 'The Swapped Shadow', tell: 'Projects v onto u instead of u onto v.', fix: 'proj_v u lives along v: (u·v / |v|²) v.', kcs: ['math231.proj'] },
    angle_cos: { name: 'The Cosine Skipper', tell: 'Forgets to divide the dot product by the magnitudes.', fix: 'cos θ = u·v / (|u||v|).', kcs: ['math231.dot'] },
    tri_half: { name: 'The Parallelogram Ghost', tell: 'Forgets the ½ for a triangle (or adds it for a parallelogram).', fix: 'Parallelogram area = |u × v|; triangle area = ½|u × v|.', kcs: ['math231.area'] },
    norm_sq: { name: 'The Root Dodger', tell: 'Reports |v|² instead of |v| (forgets the square root).', fix: '|v| = √(v₁² + v₂² + v₃²).', kcs: ['math231.vecops', 'math231.arclength'] },
    quadric_sheet: { name: 'The Sheet Shuffler', tell: 'Mixes up hyperboloids of one and two sheets (or cone vs. hyperboloid).', fix: 'Equal to +1 with ONE minus sign → one sheet; TWO minus signs → two sheets; = 0 → cone.', kcs: ['math231.quadric'] },
    arc_chord: { name: 'The Straight-Line Liar', tell: 'Measures the straight chord |r(b) − r(a)| instead of the arc length.', fix: 'L = ∫ₐᵇ |r′(t)| dt — integrate the speed.', kcs: ['math231.arclength'] },
    kappa_cube: { name: 'The Cube-less', tell: 'Divides by |r′| instead of |r′|³ in the curvature formula.', fix: 'κ = |r′ × r″| / |r′|³ (or |f″| / (1 + f′²)^{3/2}).', kcs: ['math231.curvature'] },
    aT_aN: { name: 'The Tangled Acceleration', tell: 'Swaps a_T and a_N, or forgets to divide by |v|.', fix: 'a_T = (a·v)/|v| (along the motion); a_N = |a × v|/|v| (toward the center of curvature).', kcs: ['math231.tn'] },
    ivp_const: { name: 'The Forgotten Start', tell: 'Integrates without adding the initial condition.', fix: 'v(t) = v(0) + ∫₀ᵗ a(u) du, r(t) = r(0) + ∫₀ᵗ v(u) du.', kcs: ['math231.ivp'] },
    one_path: { name: 'The One-Path Prophet', tell: 'Declares a limit exists because straight lines agree.', fix: 'Agreement along all lines y = mx proves nothing. Try other paths (x = y², polar). Use squeeze to prove a limit exists.', kcs: ['math231.limit_path'] },
    partial_const: { name: 'The Constant Confuser', tell: 'Differentiates with respect to the wrong variable or does not hold the other variable constant.', fix: 'For f_x, treat every y as a constant number.', kcs: ['math231.partials', 'math231.gradient'] },
    dir_unit: { name: 'The Unscaled Compass', tell: 'Dots the gradient with a direction vector that is not a unit vector.', fix: 'D_u f = ∇f · u with |u| = 1. Normalize the direction first.', kcs: ['math231.gradient'] },
    plane_sign: { name: 'The Plane Twister', tell: 'Gets a sign wrong in the tangent plane (or uses f instead of the partials).', fix: 'z = f(a,b) + f_x(a,b)(x − a) + f_y(a,b)(y − b).', kcs: ['math231.tangent'] },
    chain_half: { name: 'The Half-Chain', tell: 'Drops a term of the multivariable chain rule (or pairs the wrong derivatives).', fix: 'dz/dt = f_x·dx/dt + f_y·dy/dt. Every path from z to t contributes one product.', kcs: ['math231.chain'] },
    implicit_sign: { name: 'The Missing Minus', tell: 'Forgets the minus sign in implicit differentiation.', fix: '∂z/∂x = −F_x / F_z.', kcs: ['math231.chain'] },
    half_roots: { name: 'The Half-Root', tell: 'Drops solutions of ∇f = 0 — keeps only positive roots, or divides by a variable that can be zero.', fix: 'x² = a² gives x = ±a. Never divide by x or y without checking x = 0 / y = 0 separately. List every solution.', kcs: ['math231.critical'] },
    saddle_mimic: { name: 'The Saddle Mimic', tell: 'Misreads the second-derivative test.', fix: 'D = f_xx f_yy − f_xy². D < 0 saddle; D > 0 and f_xx > 0 min; D > 0 and f_xx < 0 max; D = 0 inconclusive.', kcs: ['math231.critical'] },
    boundary_blind: { name: 'The Boundary-Blind', tell: 'Skips a class of candidates for absolute extrema: the boundary (edges, corners) or the interior critical point.', fix: 'Check interior critical points, critical points of f along every edge, and every corner. Compare all values.', kcs: ['math231.global'] },
    lambda_lure: { name: 'The Lambda Lure', tell: 'Reports λ (or a coordinate) instead of the value of f.', fix: 'λ is a helper. Solve ∇f = λ∇g with g = c, then evaluate f at each candidate.', kcs: ['math231.lagrange'] },
  };

  const kcs = [];
  const add = (k) => kcs.push(k);

  // ======================= Chapter 12 =======================
  add({ id: 'math231.vecops', topic: '12', name: 'Magnitude, unit vectors, combinations', weight: 0.8, cat: 'S', family: 'vector', gen(rng) {
    const s = rng.pick(['mag', 'unit', 'combo']);
    if (s === 'combo') {
      const u = vecNice(rng, -4, 4), v = vecNice(rng, -4, 4), a = rng.nz(-3, 3), b = rng.nz(-3, 3);
      const w = addv(scl(a, u), scl(b, v));
      const lab = (a === 1 ? '' : a === -1 ? '−' : a) + 'u ' + (b < 0 ? '− ' : '+ ') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'v';
      return { surface: s, prompt: 'Let u = ' + vstr(u) + ' and v = ' + vstr(v) + '. Compute <b>' + lab + '</b>.',
        steps: [vecStep({ label: lab, answer: w, traps: [] })], solution: eq(a + '·' + vstr(u) + ' + ' + b + '·' + vstr(v) + ' = <b>' + vstr(w) + '</b>') };
    }
    const q = rng.pick(QUADS), v = permute(rng, signed(rng, q.slice(0, 3))), m = q[3];
    if (s === 'mag') return { surface: s, prompt: 'Find |v| for v = ' + vstr(v) + '.', steps: [exprStep({ label: '|v|', answer: m, traps: [{ id: 'norm_sq', value: m * m }] })], solution: eq('|v| = √(' + v.map((x) => '(' + x + ')²').join(' + ') + ') = √' + m * m + ' = <b>' + m + '</b>') };
    return { surface: s, prompt: 'Find the unit vector in the direction of v = ' + vstr(v) + '.',
      steps: [vecStep({ label: 'e_v', answer: scl(1 / m, v), display: '⟨' + v.map((x) => fr(x / m)).join(', ') + '⟩', traps: [{ id: 'norm_sq', value: scl(1 / (m * m), v) }] })],
      solution: eq('|v| = ' + m + ', so e_v = v/|v| = <b>⟨' + v.map((x) => fr(x / m)).join(', ') + '⟩</b>') };
  } });

  add({ id: 'math231.dot', topic: '12', name: 'Dot product & angle', weight: 1.1, cat: 'S', family: 'vector', gen(rng) {
    const nice = rng.chance(0.5);
    if (nice) {
      const fam = rng.pick([[[1, 1, 0], [1, 0, 1], 'pi/3', 'π/3'], [[1, 0, 0], [1, 1, 0], 'pi/4', 'π/4'], [[1, 1, 0], [-1, 0, 1], '2pi/3', '2π/3'], [[1, 0, 0], [-1, 1, 0], '3pi/4', '3π/4'], [[1, 2, 2], [2, -2, 1], 'pi/2', 'π/2'], [[1, 1, 1], [1, 1, -2], 'pi/2', 'π/2'], [[0, 1, 1], [1, 0, -1], '2pi/3', '2π/3']]);
      const k1 = rng.int(1, 3), k2 = rng.int(1, 3), perm = rng.shuffle([0, 1, 2]);
      const u = perm.map((i) => k1 * fam[0][i]), v = perm.map((i) => k2 * fam[1][i]);
      const d = dot(u, v);
      return { surface: 'angle', prompt: 'Find the angle θ (in radians, 0 ≤ θ ≤ π) between u = ' + vstr(u) + ' and v = ' + vstr(v) + '.',
        triage: { q: 'Formula?', a: 'cos θ = u·v / (|u||v|), then θ = arccos(…).' },
        steps: [exprStep({ label: 'u·v', answer: d, traps: [] }), exprStep({ label: 'θ', answer: fam[2], display: fam[3], traps: [{ id: 'angle_cos', value: Math.acos(Math.max(-1, Math.min(1, d))) }] })],
        solution: eq('u·v = ' + d + ', |u| = ' + sqrtStr(n2(u)) + ', |v| = ' + sqrtStr(n2(v)), 'cos θ = ' + d + ' / (' + sqrtStr(n2(u)) + '·' + sqrtStr(n2(v)) + ') → θ = <b>' + fam[3] + '</b>') };
    }
    let u, v; do { u = nonzeroVec(rng, -4, 4); v = nonzeroVec(rng, -4, 4); } while (dot(u, v) === 0 && rng.chance(0.6));
    const d = dot(u, v), c = d / Math.sqrt(n2(u) * n2(v));
    const cls = d > 0 ? 0 : d < 0 ? 1 : 2;
    return { surface: 'cos', prompt: 'For u = ' + vstr(u) + ' and v = ' + vstr(v) + ': compute u·v and cos θ, and classify the angle.',
      steps: [exprStep({ label: 'u·v', answer: d }), exprStep({ label: 'cos θ', answer: c, display: d + '/√' + n2(u) * n2(v), traps: [{ id: 'angle_cos', value: d }] }),
        { kind: 'choice', label: 'The angle is', options: ['acute', 'obtuse', 'right (orthogonal)'], answer: cls }],
      solution: eq('u·v = ' + u.map((x, i) => '(' + x + ')(' + v[i] + ')').join(' + ') + ' = ' + d, 'cos θ = ' + d + ' / (√' + n2(u) + ' √' + n2(v) + ') = ' + c.toFixed(4) + ' → ' + ['acute', 'obtuse', 'right'][cls]) };
  } });

  add({ id: 'math231.proj', topic: '12', name: 'Projection & decomposition', weight: 1.1, cat: 'S', family: 'vector', gen(rng) {
    let u, v; do { u = vecNice(rng, -5, 5); v = nonzeroVec(rng, -3, 3); } while (dot(u, v) === 0);
    const k = dot(u, v) / n2(v), proj = scl(k, v), perp = sub(u, proj);
    const s = rng.pick(['proj', 'decomp', 'comp']);
    if (s === 'comp') {
      const rf = radFrac(dot(u, v), n2(v), n2(v));
      return { surface: s, prompt: 'Find the scalar component of u = ' + vstr(u) + ' along v = ' + vstr(v) + '.',
        steps: [exprStep({ label: 'comp_v u', answer: rf.asc, display: rf.disp, traps: [{ id: 'proj_norm', value: k }] })],
        solution: eq('comp_v u = u·v / |v| = ' + dot(u, v) + ' / √' + n2(v) + ' = <b>' + rf.disp + '</b>') };
    }
    const steps = [vecStep({ label: 'proj_v u', answer: proj, display: vstr(proj), traps: [{ id: 'proj_norm', value: scl(dot(u, v) / Math.sqrt(n2(v)), v) }, { id: 'proj_order', value: scl(dot(u, v) / n2(u) || 0, u) }] })];
    if (s === 'decomp') steps.push(vecStep({ label: 'u_⊥ = u − proj_v u', answer: perp, display: vstr(perp) }));
    return { surface: s, prompt: (s === 'decomp' ? 'Decompose' : 'Project') + ' u = ' + vstr(u) + (s === 'decomp' ? ' as u = u_∥ + u_⊥ with u_∥ parallel to' : ' onto') + ' v = ' + vstr(v) + '.',
      triage: { q: 'Projection formula?', a: 'proj_v u = (u·v / v·v) v.' },
      steps, solution: eq('u·v = ' + dot(u, v) + ', v·v = ' + n2(v), 'proj_v u = (' + fr(k) + ')' + vstr(v) + ' = <b>' + vstr(proj) + '</b>', s === 'decomp' ? 'u_⊥ = u − proj = <b>' + vstr(perp) + '</b>  (check: u_⊥·v = 0)' : '') };
  } });

  add({ id: 'math231.cross', topic: '12', name: 'Cross product', weight: 1.1, cat: 'S', family: 'vector', gen(rng) {
    let u, v; do { u = vecNice(rng, -4, 4); v = vecNice(rng, -4, 4); } while (cross(u, v).every((x) => x === 0));
    const c = cross(u, v);
    const jf = [c[0], -c[1], c[2]];
    return { surface: 'cross', prompt: 'Compute <b>u × v</b> for u = ' + vstr(u) + ' and v = ' + vstr(v) + '.',
      triage: { q: 'Determinant setup?', a: '|i j k; u₁ u₂ u₃; v₁ v₂ v₃| — mind the minus on the j cofactor.' },
      steps: [vecStep({ label: 'u × v', answer: c, traps: c[1] !== 0 ? [{ id: 'cross_order', value: scl(-1, c) }, { id: 'cross_sign', value: jf }] : [{ id: 'cross_order', value: scl(-1, c) }] })],
      solution: eq('i(' + u[1] + '·' + v[2] + ' − ' + u[2] + '·' + v[1] + ') − j(' + u[0] + '·' + v[2] + ' − ' + u[2] + '·' + v[0] + ') + k(' + u[0] + '·' + v[1] + ' − ' + u[1] + '·' + v[0] + ')', '= <b>' + vstr(c) + '</b>   (check: dot with u and v gives 0)') };
  } });

  add({ id: 'math231.area', topic: '12', name: 'Areas & volumes via cross product', weight: 1.0, cat: 'S', family: 'vector', gen(rng) {
    const s = rng.pick(['tri', 'para', 'vol']);
    if (s === 'vol') {
      let u, v, w, V; do { u = vecNice(rng, -3, 3); v = vecNice(rng, -3, 3); w = vecNice(rng, -3, 3); V = dot(u, cross(v, w)); } while (V === 0);
      return { surface: s, prompt: 'Find the volume of the parallelepiped spanned by u = ' + vstr(u) + ', v = ' + vstr(v) + ', w = ' + vstr(w) + '.',
        steps: [exprStep({ label: 'Volume', answer: Math.abs(V), traps: [{ id: 'tri_half', value: Math.abs(V) / 2 }] })],
        solution: eq('V = |u · (v × w)| = |' + vstr(u) + ' · ' + vstr(cross(v, w)) + '| = <b>' + Math.abs(V) + '</b>') };
    }
    let P, Q, R, c; do { P = vecNice(rng, -3, 3); Q = vecNice(rng, -3, 3); R = vecNice(rng, -3, 3); c = cross(sub(Q, P), sub(R, P)); } while (c.every((x) => x === 0));
    const n = n2(c);
    const full = radFrac(1, n, 1), half = radFrac(1, n, 2);
    const tri = s === 'tri';
    return { surface: s, prompt: 'Find the area of the ' + (tri ? 'triangle with vertices' : 'parallelogram with adjacent sides PQ and PR, where') + ' P = (' + P + '), Q = (' + Q + '), R = (' + R + ').',
      steps: [vecStep({ label: 'PQ × PR', answer: c }), exprStep({ label: 'Area', answer: (tri ? half : full).asc, display: (tri ? half : full).disp, traps: [{ id: 'tri_half', value: tri ? full.val : half.val }] })],
      solution: eq('PQ = ' + vstr(sub(Q, P)) + ', PR = ' + vstr(sub(R, P)), 'PQ × PR = ' + vstr(c) + ', |PQ × PR| = √' + n + ' = ' + full.disp, (tri ? 'Triangle = ½|PQ × PR| = <b>' + half.disp + '</b>' : 'Parallelogram = |PQ × PR| = <b>' + full.disp + '</b>')) };
  } });

  add({ id: 'math231.plane', topic: '12', name: 'Planes & lines', weight: 1.5, cat: 'L', family: 'geometry', gen(rng) {
    const s = rng.pick(['3pts', 'pt-normal', 'intersect', 'line', 'planes-angle', 'planes-line', 'pt-dist']);
    const plH = (n) => poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]).h;
    if (s === 'planes-angle') {
      // normals with u·v ≥ 0, so the acute-angle and angle-between-normals conventions agree
      const fam = rng.pick([[[1, 1, 0], [1, 0, 1], 'pi/3', 'π/3'], [[1, 0, 0], [1, 1, 0], 'pi/4', 'π/4'], [[1, 2, 2], [2, -2, 1], 'pi/2', 'π/2'], [[1, 1, 1], [1, 1, -2], 'pi/2', 'π/2'], [[0, 1, 1], [1, 0, 1], 'pi/3', 'π/3'], [[1, 0, 1], [0, 0, 1], 'pi/4', 'π/4']]);
      const k1 = rng.int(1, 3), k2 = rng.int(1, 3), perm = rng.shuffle([0, 1, 2]);
      const N1 = perm.map((i) => k1 * fam[0][i]), N2 = perm.map((i) => k2 * fam[1][i]), d1 = rng.int(-5, 5), d2 = rng.int(-5, 5), dd = dot(N1, N2);
      return { surface: s, cat: 'S', prompt: 'Find the angle θ (in radians, 0 ≤ θ ≤ π/2) between the planes <b>' + plH(N1) + ' = ' + d1 + '</b> and <b>' + plH(N2) + ' = ' + d2 + '</b>.',
        triage: { q: 'Which vectors carry the angle?', a: 'The normals: cos θ = |n₁·n₂| / (|n₁||n₂|).' },
        steps: [exprStep({ label: 'n₁·n₂', answer: dd }), exprStep({ label: 'θ', answer: fam[2], display: fam[3], traps: [{ id: 'angle_cos', value: Math.acos(Math.max(-1, Math.min(1, dd))) }] })],
        solution: eq('n₁ = ' + vstr(N1) + ', n₂ = ' + vstr(N2) + ', n₁·n₂ = ' + dd, 'cos θ = ' + dd + ' / (' + sqrtStr(n2(N1)) + '·' + sqrtStr(n2(N2)) + ') → θ = <b>' + fam[3] + '</b>') };
    }
    if (s === 'planes-line') {
      let n1, m2, c; do { n1 = nonzeroVec(rng, -3, 3); m2 = nonzeroVec(rng, -3, 3); c = cross(n1, m2); } while (c[2] === 0);
      const P = vecNice(rng, -3, 3), d1 = dot(n1, P), d2 = dot(m2, P);
      const g = Math.abs(c.reduce((x, y) => M.gcd(x, y), 0)) || 1, v = scl(1 / g, c), jf = [v[0], -v[1], v[2]];
      return { surface: s, cat: 'S', prompt: 'The planes <b>' + plH(n1) + ' = ' + d1 + '</b> and <b>' + plH(m2) + ' = ' + d2 + '</b> meet in a line. Find a direction vector for the line and the point on it with z = ' + P[2] + '.',
        triage: { q: 'Which direction lies in both planes?', a: 'One perpendicular to both normals: v = n₁ × n₂. For a point, fix z and solve the 2×2 system.' },
        steps: [vecStep({ label: 'Direction', answer: v, parallel: true, traps: v[1] && (v[0] || v[2]) ? [{ id: 'cross_sign', value: jf }] : [] }), vecStep({ label: 'Point with z = ' + P[2], answer: P, placeholder: '(x, y, z)' })],
        solution: eq('v = n₁ × n₂ = ' + vstr(n1) + ' × ' + vstr(m2) + ' = ' + vstr(c) + (g > 1 ? ' ∥ ' + vstr(v) : ''), 'z = ' + P[2] + ': ' + n1[0] + 'x + ' + n1[1] + 'y = ' + (d1 - n1[2] * P[2]) + ', ' + m2[0] + 'x + ' + m2[1] + 'y = ' + (d2 - m2[2] * P[2]) + ' → <b>(' + P.join(', ') + ')</b>', 'Line: (' + P.join(', ') + ') + t' + vstr(v)) };
    }
    if (s === 'pt-dist') {
      const q = rng.pick(QUADS), n = permute(rng, signed(rng, q.slice(0, 3))), m = q[3], d = rng.int(-6, 6);
      let Q; do { Q = vecNice(rng, -3, 3); } while (dot(n, Q) === d);
      const num = Math.abs(dot(n, Q) - d);
      return { surface: s, cat: 'S', prompt: 'Find the distance from the point Q = (' + Q.join(', ') + ') to the plane <b>' + plH(n) + ' = ' + d + '</b>.',
        triage: { q: 'Formula?', a: 'Distance = |n·Q − d| / |n| for the plane n·x = d.' },
        steps: [exprStep({ label: 'Distance', answer: num / m, display: fr(num / m), traps: [{ id: 'norm_sq', value: num / (m * m) }] })],
        solution: eq('n = ' + vstr(n) + ', |n| = √' + m * m + ' = ' + m, 'n·Q − d = ' + dot(n, Q) + ' − (' + d + ') = ' + (dot(n, Q) - d), 'Distance = |' + (dot(n, Q) - d) + '| / ' + m + ' = <b>' + fr(num / m) + '</b>') };
    }
    if (s === 'intersect') {
      const n = nonzeroVec(rng, -3, 3), P = vecNice(rng, -3, 3);
      let d; do { d = nonzeroVec(rng, -2, 2); } while (dot(n, d) === 0);
      const t = rng.nz(-2, 2), X = addv(P, scl(t, d)), c = dot(n, X);
      const pl = poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]).h;
      return { surface: s, prompt: 'Where does the line r(t) = (' + P + ') + t' + vstr(d) + ' meet the plane <b>' + pl + ' = ' + c + '</b>?',
        steps: [exprStep({ label: 't at intersection', answer: t }), vecStep({ label: 'Point', answer: X, placeholder: '(x, y, z)' })],
        solution: eq('Substitute: n·(P + t d) = ' + c + ' → ' + dot(n, P) + ' + ' + dot(n, d) + 't = ' + c + ' → t = ' + t, 'Point = <b>(' + X.join(', ') + ')</b>') };
    }
    if (s === 'line') {
      const P = vecNice(rng, -4, 4); let Q; do { Q = vecNice(rng, -4, 4); } while (Q.every((x, i) => x === P[i]));
      const d = sub(Q, P);
      return { surface: s, prompt: 'Give a direction vector for the line through P = (' + P + ') and Q = (' + Q + '), then the point on the line at parameter t = 2 using r(t) = P + t·(Q − P).',
        steps: [vecStep({ label: 'Direction', answer: d, parallel: true }), vecStep({ label: 'r(2)', answer: addv(P, scl(2, d)), placeholder: '(x, y, z)' })],
        solution: eq('d = Q − P = ' + vstr(d), 'r(2) = P + 2d = <b>(' + addv(P, scl(2, d)).join(', ') + ')</b>') };
    }
    let P, Q, R, n;
    if (s === 'pt-normal') { P = vecNice(rng, -4, 4); n = nonzeroVec(rng, -4, 4); }
    else { do { P = vecNice(rng, -3, 3); Q = vecNice(rng, -3, 3); R = vecNice(rng, -3, 3); n = cross(sub(Q, P), sub(R, P)); } while (n.every((x) => x === 0)); }
    const g = Math.abs(n.reduce((a, b) => M.gcd(a, b), 0)) || 1; n = scl(1 / g, n);
    const d = dot(n, P);
    const pl = poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]);
    const jflip = s === '3pts' ? [n[0], -n[1], n[2]] : null;
    const steps = [];
    if (s === '3pts') steps.push(vecStep({ label: 'A normal vector', answer: n, parallel: true, traps: n[1] ? [{ id: 'cross_sign', value: jflip }] : [] }));
    steps.push({ kind: 'eqn', label: 'Plane equation', vars: ['x', 'y', 'z'], answer: pl.a + ' = ' + d, display: pl.h + ' = ' + d, traps: jflip && n[1] ? [{ id: 'cross_sign', value: poly([[jflip[0], 1, 0, 0], [jflip[1], 0, 1, 0], [jflip[2], 0, 0, 1]]).a + ' = ' + dot(jflip, P) }] : [] });
    return { surface: s, cat: s === '3pts' ? 'L' : 'S', prompt: s === '3pts' ? 'Find an equation of the plane through P = (' + P + '), Q = (' + Q + '), R = (' + R + ').' : 'Find an equation of the plane through (' + P + ') with normal vector ' + vstr(n) + '.',
      triage: { q: 'What two ingredients define a plane?', a: 'A point and a normal n: n·(x − P) = 0. For three points, n = PQ × PR.' },
      steps, solution: eq(s === '3pts' ? 'n = PQ × PR ∝ ' + vstr(n) : 'n = ' + vstr(n), 'n·(x − P) = 0 → <b>' + pl.h + ' = ' + d + '</b>') };
  } });

  add({ id: 'math231.quadric', topic: '12', name: 'Quadric surfaces', weight: 0.9, cat: 'C', family: 'geometry', gen(rng) {
    const types = ['ellipsoid', 'hyperboloid of one sheet', 'hyperboloid of two sheets', 'elliptic paraboloid', 'hyperbolic paraboloid', 'elliptic cone', 'elliptic cylinder'];
    const t = rng.int(0, 6);
    const a = rng.pick([1, 4, 9]), b = rng.pick([1, 4, 9, 16]), c = rng.pick([1, 4, 9]);
    const V = rng.shuffle(['x', 'y', 'z']);
    const sq = (k, v) => (k === 1 ? '' : k) + v + '²';
    let e;
    switch (t) {
      case 0: e = sq(a, V[0]) + ' + ' + sq(b, V[1]) + ' + ' + sq(c, V[2]) + ' = ' + rng.pick([1, 36, 4]); break;
      case 1: e = sq(a, V[0]) + ' + ' + sq(b, V[1]) + ' − ' + sq(c, V[2]) + ' = ' + rng.pick([1, 36]); break;
      case 2: e = sq(c, V[2]) + ' − ' + sq(a, V[0]) + ' − ' + sq(b, V[1]) + ' = ' + rng.pick([1, 36]); break;
      case 3: e = V[2] + ' = ' + sq(a, V[0]) + ' + ' + sq(b, V[1]); break;
      case 4: e = V[2] + ' = ' + sq(a, V[0]) + ' − ' + sq(b, V[1]); break;
      case 5: e = sq(c, V[2]) + ' = ' + sq(a, V[0]) + ' + ' + sq(b, V[1]); break;
      default: e = sq(a, V[0]) + ' + ' + sq(b, V[1]) + ' = ' + rng.pick([1, 16, 36]);
    }
    const traps = t === 1 ? [{ id: 'quadric_sheet', value: 2 }, { id: 'quadric_sheet', value: 5 }] : t === 2 ? [{ id: 'quadric_sheet', value: 1 }] : t === 5 ? [{ id: 'quadric_sheet', value: 1 }] : [];
    return { surface: 'q' + t, prompt: 'Identify the quadric surface: <b>' + e + '</b>',
      steps: [{ kind: 'choice', options: types, answer: t, traps }],
      solution: '<p>' + ['All squares positive, = constant → ellipsoid (traces are ellipses).', 'One negative square, = +const → hyperboloid of one sheet (connected; traces in the negative variable are ellipses for every value).', 'Two negative squares, = +const → hyperboloid of two sheets (gap where no traces exist).', 'Linear in one variable, both squares same sign → elliptic paraboloid.', 'Linear in one variable, squares of opposite sign → hyperbolic paraboloid (saddle).', 'Squares balanced with = 0 form → cone.', 'One variable missing → cylinder along that axis.'][t] + ' Answer: <b>' + types[t] + '</b>.</p>' };
  } });

  // ======================= Chapter 13 =======================
  add({ id: 'math231.vderiv', topic: '13', name: 'Derivatives, tangent lines, T and N', weight: 1.1, cat: 'S', family: 'curve', gen(rng) {
    if (rng.chance(0.4)) {
      if (rng.chance(0.6)) { // helix: T and N
        let [a, b, c] = rng.pick(PAIRS); if (rng.chance(0.5)) [a, b] = [b, a];
        // [label html, ascii, value, sin = sn√sr/sd, cos = cn√cr/cd]
        const [tl, , tv, [sn, sr, sd], [cn, cr, cd]] = rng.pick([['0', '0', 0, [0, 1, 1], [1, 1, 1]], ['π/2', 'pi/2', Math.PI / 2, [1, 1, 1], [0, 1, 1]], ['π', 'pi', Math.PI, [0, 1, 1], [-1, 1, 1]], ['π/3', 'pi/3', Math.PI / 3, [1, 3, 2], [1, 1, 2]], ['π/6', 'pi/6', Math.PI / 6, [1, 1, 2], [1, 3, 2]]]);
        const Tv = [-a * Math.sin(tv) / c, a * Math.cos(tv) / c, b / c], Nv = [-Math.cos(tv), -Math.sin(tv), 0];
        const Td = '⟨' + [radFrac(-a * sn, sr, sd * c).disp, radFrac(a * cn, cr, cd * c).disp, fr(b / c)].join(', ') + '⟩';
        const Nd = '⟨' + [radFrac(-cn, cr, cd).disp, radFrac(-sn, sr, sd).disp, '0'].join(', ') + '⟩';
        const rp = [-a * Math.sin(tv), a * Math.cos(tv), b];
        return { surface: 'unitTN', prompt: 'r(t) = ⟨' + a + ' cos t, ' + a + ' sin t, ' + b + 't⟩. Find the unit tangent vector T(' + tl + ') and the principal unit normal N(' + tl + ').',
          triage: { q: 'Definitions?', a: 'T = r′/|r′|;  N = T′/|T′|.' },
          steps: [vecStep({ label: 'T(' + tl + ')', answer: Tv, display: Td, traps: [{ id: 'norm_sq', value: scl(1 / (c * c), rp) }] }), vecStep({ label: 'N(' + tl + ')', answer: Nv, display: Nd })],
          solution: eq("r′ = ⟨−" + a + ' sin t, ' + a + ' cos t, ' + b + '⟩, |r′| = √(' + a * a + ' + ' + b * b + ') = ' + c, 'T(t) = (1/' + c + ')⟨−' + a + ' sin t, ' + a + ' cos t, ' + b + '⟩ → T(' + tl + ') = <b>' + Td + '</b>', "T′(t) = (1/" + c + ')⟨−' + a + ' cos t, −' + a + ' sin t, 0⟩, |T′| = ' + a + '/' + c + ' → N(t) = ⟨−cos t, −sin t, 0⟩', 'N(' + tl + ') = <b>' + Nd + '</b>  (points toward the z-axis)') };
      }
      // r = <2t, t², ln t>: |r′| = 2t + 1/t, T = <2t, 2t², 1>/(2t² + 1)
      const t0 = rng.pick([1, 2, 3]), D = 2 * t0 * t0 + 1, sp = D / t0;
      const Tv = [2 * t0 / D, 2 * t0 * t0 / D, 1 / D], rp = [2, 2 * t0, 1 / t0];
      return { surface: 'unitT', prompt: 'r(t) = ⟨2t, t², ln t⟩. Find the speed |r′(' + t0 + ')| and the unit tangent vector T(' + t0 + ').',
        triage: { q: 'Definition?', a: 'T = r′/|r′|.' },
        steps: [exprStep({ label: '|r′(' + t0 + ')|', answer: sp, display: fr(sp), traps: [{ id: 'norm_sq', value: sp * sp }] }), vecStep({ label: 'T(' + t0 + ')', answer: Tv, display: vstr(Tv), traps: [{ id: 'norm_sq', value: scl(1 / (sp * sp), rp) }] })],
        solution: eq("r′(t) = ⟨2, 2t, 1/t⟩, |r′|² = 4 + 4t² + 1/t² = (2t + 1/t)²", "r′(" + t0 + ') = ' + vstr(rp) + ', |r′(' + t0 + ')| = ' + fr(sp), 'T(' + t0 + ') = r′/|r′| = <b>' + vstr(Tv) + '</b>') };
    }
    const a = rng.nz(-3, 3), b = rng.int(-3, 3), c = rng.nz(-2, 2), k = rng.nz(-2, 2), t0 = rng.pick([0, 1]);
    // r(t) = < a t^2 + b, c t^3, e^{k t} > or with t0=1: < a t² + b, c t³, k t² − t >
    const useExp = t0 === 0;
    const r = (t) => [a * t * t + b, c * t * t * t, useExp ? Math.exp(k * t) : k * t * t - t];
    const rp = (t) => [2 * a * t, 3 * c * t * t, useExp ? k * Math.exp(k * t) : 2 * k * t - 1];
    const disp = '⟨' + poly([[a, 2], [b, 0]], ['t']).h + ', ' + poly([[c, 3]], ['t']).h + ', ' + (useExp ? 'e<sup>' + (k === 1 ? '' : k === -1 ? '−' : k) + 't</sup>' : poly([[k, 2], [-1, 1]], ['t']).h) + '⟩';
    const P = r(t0), d = rp(t0);
    return { surface: useExp ? 'exp' : 'poly', prompt: 'r(t) = ' + disp + '. Find r′(' + t0 + ') and the tangent line ℓ(s) = P + s·d at t = ' + t0 + ' (enter the point P and direction d).',
      steps: [vecStep({ label: "r′(" + t0 + ")", answer: d }), vecStep({ label: 'P = r(' + t0 + ')', answer: P, placeholder: '(x, y, z)' }), vecStep({ label: 'd', answer: d, parallel: true })],
      solution: eq("r′(t) = ⟨" + 2 * a + 't, ' + 3 * c + 't², ' + (useExp ? k + 'e^(' + k + 't)' : 2 * k + 't − 1') + '⟩', "r′(" + t0 + ') = ' + vstr(d) + ',  r(' + t0 + ') = ' + vstr(P), 'ℓ(s) = <b>(' + P.map(fr).join(', ') + ') + s' + vstr(d) + '</b>') };
  } });

  add({ id: 'math231.ivp', topic: '13', name: 'Integration & initial-value problems', weight: 1.1, cat: 'L', family: 'curve', gen(rng) {
    if (rng.chance(0.2)) { // HW8 13.5 #16
      const v1 = [Math.E, 1, 2.5], r1 = [Math.E + 1, 4 / 3, 8 / 3];
      return { surface: 'canon', source: 'HW 8 key, 13.5 #16', cat: 'L', points: 8, prompt: 'a(t) = ⟨e<sup>t</sup>, 2t, t + 1⟩, v(0) = ⟨1, 0, 1⟩, r(0) = ⟨2, 1, 1⟩. Find v(1) and r(1).',
        steps: [vecStep({ label: 'v(1)', answer: v1, display: '⟨e, 1, 5/2⟩', traps: [{ id: 'ivp_const', value: [Math.E - 1, 1, 1.5] }] }), vecStep({ label: 'r(1)', answer: r1, display: '⟨e + 1, 4/3, 8/3⟩', traps: [{ id: 'ivp_const', value: [Math.E - 1 - 1 + 0, 1 / 3, 1 / 6 + 1 / 2] }] })],
        solution: eq('v(t) = v(0) + ∫₀ᵗ a = ⟨eᵗ, t², ½t² + t + 1⟩ → v(1) = <b>⟨e, 1, 5/2⟩</b>', 'r(t) = r(0) + ∫₀ᵗ v = ⟨eᵗ + 1, ⅓t³ + 1, ⅙t³ + ½t² + t + 1⟩ → r(1) = <b>⟨e + 1, 4/3, 8/3⟩</b>') };
    }
    // a(t) = <p, q t, s t^2>
    const p = rng.int(-3, 3), q = rng.nz(-3, 3) * 2, s3 = rng.nz(-2, 2) * 3;
    const v0 = vecNice(rng, -3, 3), r0 = vecNice(rng, -3, 3), T = rng.pick([1, 2]);
    const v = (t) => [v0[0] + p * t, v0[1] + (q / 2) * t * t, v0[2] + (s3 / 3) * t * t * t];
    const r = (t) => [r0[0] + v0[0] * t + (p / 2) * t * t, r0[1] + v0[1] * t + (q / 6) * t ** 3, r0[2] + v0[2] * t + (s3 / 12) * t ** 4];
    const noC = [p * T, (q / 2) * T * T, (s3 / 3) * T ** 3];
    return { surface: 'poly', cat: 'L', points: 8, prompt: 'a(t) = ⟨' + p + ', ' + q + 't, ' + s3 + 't²⟩, v(0) = ' + vstr(v0) + ', r(0) = ' + vstr(r0) + '. Find v(' + T + ') and r(' + T + ').',
      triage: { q: 'How do the initial conditions enter?', a: 'v(t) = v(0) + ∫₀ᵗ a(u) du; r(t) = r(0) + ∫₀ᵗ v(u) du.' },
      steps: [vecStep({ label: 'v(' + T + ')', answer: v(T), display: vstr(v(T)), traps: [{ id: 'ivp_const', value: noC }] }), vecStep({ label: 'r(' + T + ')', answer: r(T), display: vstr(r(T)) })],
      solution: eq('v(t) = ' + vstr(v0) + ' + ⟨' + p + 't, ' + fr(q / 2) + 't², ' + fr(s3 / 3) + 't³⟩ → v(' + T + ') = <b>' + vstr(v(T)) + '</b>', 'r(t) = ' + vstr(r0) + ' + ⟨' + v0[0] + 't + ' + fr(p / 2) + 't², ' + v0[1] + 't + ' + fr(q / 6) + 't³, ' + v0[2] + 't + ' + fr(s3 / 12) + 't⁴⟩ → r(' + T + ') = <b>' + vstr(r(T)) + '</b>') };
  } });

  add({ id: 'math231.arclength', topic: '13', name: 'Arc length & speed', weight: 1.2, cat: 'L', family: 'curve', gen(rng) {
    const f = rng.pick(['helix', 'helix', 'tt2', 'tlog', 'exp']);
    if (f === 'helix') {
      const [a, b, c] = rng.pick(PAIRS), m = rng.pick([1, 2]), A = a * m, Bc = b * m, C = c * m;
      const turns = rng.pick([1, 2]);
      const L = C * 2 * Math.PI * turns;
      const chord = Math.sqrt(Bc * Bc * (2 * Math.PI * turns) ** 2);
      return { surface: f, prompt: 'Find the speed and the arc length of the helix r(t) = ⟨' + A + ' cos t, ' + A + ' sin t, ' + Bc + 't⟩ for 0 ≤ t ≤ ' + (turns === 1 ? '2π' : '4π') + '.',
        steps: [exprStep({ label: '|r′(t)|', answer: C, vars: ['t'], traps: [{ id: 'norm_sq', value: C * C }] }), exprStep({ label: 'Length', answer: C * 2 * turns + '*pi', display: C * 2 * turns + 'π', traps: [{ id: 'arc_chord', value: chord }] })],
        solution: eq("r′ = ⟨−" + A + ' sin t, ' + A + ' cos t, ' + Bc + '⟩, |r′| = √(' + A * A + ' + ' + Bc * Bc + ') = ' + C, 'L = ∫ ' + C + ' dt = <b>' + C * 2 * turns + 'π</b>') };
    }
    if (f === 'tt2') {
      const T = rng.pick([1, 2, 3]);
      const L = T + T * T, end = [T, T * T, (4 / 3) * Math.pow(T, 1.5)];
      return { surface: f, prompt: 'r(t) = ⟨t, t², (4/3)t<sup>3/2</sup>⟩ for 0 ≤ t ≤ ' + T + '. Find the speed and the arc length.',
        steps: [exprStep({ label: '|r′(t)|', answer: '1 + 2t', vars: ['t'], positive: true, display: '1 + 2t' }), exprStep({ label: 'Length', answer: L, traps: [{ id: 'arc_chord', value: Math.sqrt(n2(end)) }] })],
        solution: eq("r′ = ⟨1, 2t, 2t^{1/2}⟩, |r′|² = 1 + 4t² + 4t = (1 + 2t)²", 'L = ∫₀^' + T + ' (1 + 2t) dt = ' + T + ' + ' + T * T + ' = <b>' + L + '</b>') };
    }
    if (f === 'tlog') {
      const B = rng.pick([2, 3, 'e']);
      const b = B === 'e' ? Math.E : B;
      const L = b * b - 1 + Math.log(b);
      return { surface: f, prompt: 'r(t) = ⟨t², 2t, ln t⟩ for 1 ≤ t ≤ ' + B + '. Find the speed and the arc length.',
        steps: [exprStep({ label: '|r′(t)|', answer: '2t + 1/t', vars: ['t'], positive: true, display: '2t + 1/t' }), exprStep({ label: 'Length', answer: L, display: B === 'e' ? 'e²' : (b * b - 1) + ' + ln ' + B, traps: [{ id: 'arc_chord', value: Math.sqrt((b * b - 1) ** 2 + (2 * b - 2) ** 2 + Math.log(b) ** 2) }] })],
        solution: eq("r′ = ⟨2t, 2, 1/t⟩, |r′|² = 4t² + 4 + 1/t² = (2t + 1/t)²", 'L = ∫₁^' + B + ' (2t + 1/t) dt = [t² + ln t]₁^' + B + ' = <b>' + (B === 'e' ? 'e²' : (b * b - 1) + ' + ln ' + B) + '</b>') };
    }
    const T = rng.pick([1, 2, 'ln 2', 'ln 3']);
    const tv = typeof T === 'number' ? T : Math.log(+T.slice(3));
    const L = Math.sqrt(3) * (Math.exp(tv) - 1);
    const disp = typeof T === 'number' ? '√3(e' + (T === 1 ? '' : '<sup>' + T + '</sup>') + ' − 1)' : '√3·' + (+T.slice(3) - 1);
    return { surface: f, prompt: 'r(t) = ⟨e<sup>t</sup> cos t, e<sup>t</sup> sin t, e<sup>t</sup>⟩ for 0 ≤ t ≤ ' + T + '. Find the speed and the arc length.',
      steps: [exprStep({ label: '|r′(t)|', answer: 'sqrt(3)*e^t', vars: ['t'], display: '√3 eᵗ' }), exprStep({ label: 'Length', answer: L, display: disp })],
      solution: eq("r′ = eᵗ⟨cos t − sin t, sin t + cos t, 1⟩, |r′|² = e^{2t}(2 + 1) → |r′| = √3 eᵗ", 'L = √3 (e^T − 1) = <b>' + disp + '</b>') };
  } });

  add({ id: 'math231.curvature', topic: '13', name: 'Curvature', weight: 0.9, cat: 'S', family: 'curve', gen(rng) {
    const f = rng.pick(['helix', 'parab', 'cubic0', 'circle']);
    if (f === 'helix') {
      const [a, b] = rng.pick([[3, 4], [4, 3], [5, 12], [12, 5], [1, 1], [2, 2]]);
      const k = a / (a * a + b * b);
      return { surface: f, prompt: 'Find the curvature of r(t) = ⟨' + a + ' cos t, ' + a + ' sin t, ' + b + 't⟩.',
        steps: [exprStep({ label: 'κ', answer: k, display: fr(k), traps: [{ id: 'kappa_cube', value: a }, { id: 'kappa_cube', value: a / Math.sqrt(a * a + b * b) }] })],
        solution: eq("|r′| = √(" + (a * a + b * b) + "), |r′ × r″| = " + a + '√(' + (a * a + b * b) + ')', 'κ = |r′ × r″| / |r′|³ = a/(a² + b²) = <b>' + fr(k) + '</b>') };
    }
    if (f === 'circle') {
      const R = rng.int(2, 9);
      return { surface: f, prompt: 'Find the curvature of the circle r(t) = ⟨' + R + ' cos t, ' + R + ' sin t⟩.', steps: [exprStep({ label: 'κ', answer: 1 / R, display: '1/' + R, traps: [{ id: 'kappa_cube', value: R }] })], solution: eq('|r′| = ' + R + ', |r′ × r″| = ' + R * R + ' → κ = ' + R * R + '/' + R + '³ = <b>1/' + R + '</b>') };
    }
    if (f === 'cubic0') {
      const a = rng.nz(-3, 3), b = rng.nz(-2, 2);
      // r = <t, a t^2, b t^3> at t=0: r'=<1,0,0>, r''=<0,2a,0> → κ = 2|a|
      return { surface: f, prompt: 'Find the curvature of r(t) = ⟨t, ' + a + 't², ' + b + 't³⟩ at t = 0.', steps: [exprStep({ label: 'κ(0)', answer: 2 * Math.abs(a) })], solution: eq("r′(0) = ⟨1, 0, 0⟩, r″(0) = ⟨0, " + 2 * a + ', 0⟩, r′ × r″ = ⟨0, 0, ' + 2 * a + '⟩', 'κ = ' + 2 * Math.abs(a) + ' / 1³ = <b>' + 2 * Math.abs(a) + '</b>') };
    }
    const a = rng.nz(-2, 2), x0 = rng.pick([0, 1, -1]);
    const fp = 2 * a * x0, k = Math.abs(2 * a) / Math.pow(1 + fp * fp, 1.5);
    const rf = radFrac(Math.abs(2 * a), 1 + fp * fp, (1 + fp * fp) * (1 + fp * fp));
    return { surface: f, prompt: 'Find the curvature of y = ' + poly([[a, 2]]).h + ' at x = ' + x0 + '.',
      steps: [exprStep({ label: 'κ', answer: k, display: x0 === 0 ? String(Math.abs(2 * a)) : rf.disp, traps: [{ id: 'kappa_cube', value: Math.abs(2 * a) / Math.sqrt(1 + fp * fp) }] })],
      solution: eq("κ = |f″| / (1 + f′²)^{3/2} = " + Math.abs(2 * a) + ' / (1 + ' + fp * fp + ')^{3/2} = <b>' + (x0 === 0 ? Math.abs(2 * a) : rf.disp) + '</b>') };
  } });

  add({ id: 'math231.tn', topic: '13', name: 'Tangential & normal acceleration', weight: 1.2, cat: 'L', family: 'curve', gen(rng) {
    const canon = rng.chance(0.25) ? rng.pick(['30', '40']) : null;
    let v, a, src = null, pre = '';
    if (canon === '30') { v = [2, 2, -1]; a = [0, 4, 3]; src = 'HW 8 key, 13.5 #30'; }
    else if (canon === '40') { v = [-1, 1, 4]; a = [0, 0, 2]; src = 'HW 8 key, 13.5 #40'; pre = 'r(t) = ⟨4 − t, t + 1, t²⟩ at t = 2: '; }
    else { const q = rng.pick(QUADS); v = permute(rng, signed(rng, q.slice(0, 3))); do { a = vecNice(rng, -3, 3); } while (cross(a, v).every((x) => x === 0) || dot(a, v) === 0); }
    const sp2 = n2(v), aTn = dot(a, v), c2 = n2(cross(a, v));
    const aT = radFrac(aTn, sp2, sp2), aN = radFrac(1, c2 * sp2, sp2);
    return { surface: canon ? 'canon' : 'va', source: src, points: 8,
      prompt: (canon === '40' ? 'A particle moves with ' + pre + 'v = ⟨−1, 1, 4⟩, a = ⟨0, 0, 2⟩.' : 'At an instant a particle has v = ' + vstr(v) + ' and a = ' + vstr(a) + '.') + ' Find a_T and a_N.',
      triage: { q: 'Formulas?', a: 'a_T = (a·v)/|v|;  a_N = |a × v|/|v|  (or √(|a|² − a_T²)).' },
      steps: [exprStep({ label: 'a_T', answer: aT.asc, display: aT.disp, traps: [{ id: 'aT_aN', value: aN.val }, { id: 'aT_aN', value: aTn }] }), exprStep({ label: 'a_N', answer: aN.asc, display: aN.disp, traps: [{ id: 'aT_aN', value: aT.val }, { id: 'aT_aN', value: Math.sqrt(c2) }] })],
      solution: eq('|v| = √' + sp2 + ',  a·v = ' + aTn + ',  a × v = ' + vstr(cross(a, v)), 'a_T = ' + aTn + '/√' + sp2 + ' = <b>' + aT.disp + '</b>', 'a_N = √' + c2 + '/√' + sp2 + ' = <b>' + aN.disp + '</b>') };
  } });

  // ======================= Chapter 14 =======================
  add({ id: 'math231.level', topic: '14', name: 'Level curves & domains', weight: 0.6, cat: 'C', family: 'functions', gen(rng) {
    const F = [
      ['3x + 4y', 'parallel lines with slope −3/4'], ['4x − 3y', 'parallel lines with slope 4/3'], ['x² − y', 'parabolas opening upward'], ['x³ − y', 'cubic curves shifted vertically'],
      ['x² + y²', 'concentric circles centered at the origin'], ['x² − y²', 'hyperbolas (and the lines y = ±x for c = 0)'], ['y/x', 'lines through the origin (origin removed)'], ['4x² + y²', 'concentric ellipses'],
    ];
    const i = rng.int(0, F.length - 1);
    // circles are ellipses too: never offer "ellipses" as a distractor for x² + y²
    const opts = rng.shuffle(F.filter((x, j) => j !== i && !(i === 4 && j === 7)).map((x) => x[1])).slice(0, 3);
    opts.splice(rng.int(0, 3), 0, F[i][1]);
    return { surface: 'lv' + i, source: i < 5 ? 'HW 9 key, 14.1 #22/#30' : null, prompt: 'Describe the level curves f(x, y) = c of <b>f(x, y) = ' + F[i][0] + '</b>.',
      steps: [{ kind: 'choice', options: opts, answer: opts.indexOf(F[i][1]) }], solution: '<p>Set ' + F[i][0] + ' = c and solve for y: <b>' + F[i][1] + '</b>.</p>' };
  } });

  add({ id: 'math231.limit_cont', topic: '14', name: 'Limits by continuity', weight: 0.7, cat: 'S', family: 'limits', gen(rng) {
    const s = rng.pick(['poly', 'rat', 'canon13', 'canon4', 'ln']);
    if (s === 'canon13') return { surface: s, source: 'HW 9 key, 14.2 #28', prompt: 'Evaluate lim<sub>(z,w)→(−1,2)</sub> (z²w − 9z).', steps: [exprStep({ label: 'Limit', answer: 11 })], solution: eq('Polynomial → continuous: (−1)²(2) − 9(−1) = <b>11</b>') };
    if (s === 'canon4') return { surface: s, source: 'HW 9 key, 14.2 #6', prompt: 'Evaluate lim<sub>(x,y)→(2,3)</sub> arctan(x² − y).', steps: [exprStep({ label: 'Limit', answer: 'pi/4', display: 'π/4' })], solution: eq('Continuous composition: arctan(4 − 3) = arctan 1 = <b>π/4</b>') };
    const a = rng.int(-2, 3), b = rng.int(-2, 3);
    if (s === 'ln') { const k = rng.int(1, 3); const val = Math.log(a * a + b * b + k); return { surface: s, prompt: 'Evaluate lim<sub>(x,y)→(' + a + ',' + b + ')</sub> ln(x² + y² + ' + k + ').', steps: [exprStep({ label: 'Limit', answer: val, display: 'ln ' + (a * a + b * b + k) })], solution: eq('ln is continuous on its domain: ln(' + (a * a + b * b + k) + ')') }; }
    const T = [[rng.nz(-3, 3), 2, 1], [rng.nz(-3, 3), 1, 0], [rng.int(-4, 4), 0, 0]];
    const N = polyEval(T, [a, b]);
    if (s === 'poly') return { surface: s, prompt: 'Evaluate lim<sub>(x,y)→(' + a + ',' + b + ')</sub> (' + poly(T).h + ').', steps: [exprStep({ label: 'Limit', answer: N })], solution: eq('Polynomial: substitute → <b>' + N + '</b>') };
    let D; do { D = [[1, 1, 0], [rng.nz(-2, 2), 0, 1], [rng.int(-3, 3), 0, 0]]; } while (polyEval(D, [a, b]) === 0);
    const den = polyEval(D, [a, b]);
    return { surface: s, prompt: 'Evaluate lim<sub>(x,y)→(' + a + ',' + b + ')</sub> (' + poly(T).h + ') / (' + poly(D).h + ').', steps: [exprStep({ label: 'Limit', answer: N / den, display: fr(N / den) })], solution: eq('Denominator at the point = ' + den + ' ≠ 0, so the quotient is continuous there: ' + N + '/' + den + ' = <b>' + fr(N / den) + '</b>') };
  } });

  add({ id: 'math231.limit_path', topic: '14', name: 'Limits: paths, polar, squeeze', weight: 1.2, cat: 'L', family: 'limits', gen(rng) {
    const k = rng.int(1, 4);
    const F = [
      { f: '(x² − y²)/(x² + y²)', m: '(1 - m^2)/(1 + m^2)', md: '(1 − m²)/(1 + m²)', dne: true, src: 'HW 9 key, 14.2 #20', why: 'Along y = 0 the limit is 1; along x = 0 it is −1.' },
      { f: k + 'xy/(x² + y²)', m: k + '*m/(1 + m^2)', md: k + 'm/(1 + m²)', dne: true, why: 'The value depends on m (0 along the axes, ' + fr(k / 2) + ' along y = x).' },
      { f: '(x⁴ − y⁴)/(x⁴ + x²y² + y⁴)', m: '(1 - m^4)/(1 + m^2 + m^4)', md: '(1 − m⁴)/(1 + m² + m⁴)', dne: true, src: 'HW 9 key, 14.2 #22', why: 'm = 0 gives 1; m = 1 gives 0.' },
      { f: 'x²y/(x² + y²)', m: '0', md: '0', dne: false, val: 0, why: '|x²y/(x² + y²)| ≤ |y| → 0 (squeeze).' },
      { f: 'xy/√(x² + y²)', m: '0', md: '0', dne: false, val: 0, src: 'HW 9 key, 14.2 #32', why: 'Polar: r cos θ sin θ, |·| ≤ r → 0.' },
      { f: 'x³/(x² + y²)', m: '0', md: '0', dne: false, val: 0, src: 'HW 9 key, 14.2 #18', why: 'Polar: r cos³θ → 0 by squeeze.' },
      { f: 'xy²/(x² + y⁴)', m: '0', md: '0', dne: true, path: true, why: 'Every line gives 0, but along x = y² the value is ½ → the limit does not exist.' },
    ];
    const i = rng.int(0, F.length - 1), P = F[i];
    const opts = ['The limit is 0', 'The limit is 1', 'The limit does not exist'];
    const ans = P.dne ? 2 : 0;
    return { surface: 'p' + i, source: P.src || null, points: 6,
      prompt: 'Consider lim<sub>(x,y)→(0,0)</sub> <b>' + P.f + '</b>. (a) Find the limit along y = mx as a function of m. (b) Decide.',
      triage: { q: 'What proves a limit does NOT exist, and what proves it DOES?', a: 'DNE: two paths with different limits. Exists: a squeeze/polar bound that → 0 regardless of θ. Agreement along lines alone proves nothing.' },
      steps: [exprStep({ label: 'Along y = mx', answer: P.m, vars: ['m'], display: P.md }), { kind: 'choice', label: 'Conclusion', options: opts, answer: ans, traps: P.path ? [{ id: 'one_path', value: 0 }] : [] }],
      solution: eq('f(x, mx) → ' + P.md) + '<p>' + P.why + ' <b>' + opts[ans] + '.</b></p>' };
  } });

  // partial derivatives templates: [display, f(x,y) ascii, fx ascii, fy ascii, fxy ascii]
  // exact display of c·g (c integer, g a display string)
  const cg = (c, g) => (c === 1 ? '' : c === -1 ? '−' : String(c).replace('-', '−')) + g;
  function pdTemplate(rng) {
    const a = rng.nz(-3, 3), b = rng.int(2, 4), c = rng.nz(-3, 3), k = rng.nz(-3, 3), m = rng.int(1, 3);
    const T = [
      () => { const t = [[a, b, 1], [c, 1, 2], [k, 0, 3]]; const fx = polyD(t, 0), fy = polyD(t, 1), fxy = polyD(fx, 1); return { d: poly(t).h, f: poly(t).a, fx: poly(fx).a, fy: poly(fy).a, fxy: poly(fxy).a, fxd: poly(fx).h, fyd: poly(fy).h, pos: false }; },
      () => ({ d: 'e<sup>' + (k === 1 ? '' : k === -1 ? '−' : k) + 'xy</sup>', f: 'e^(' + k + '*x*y)', fx: k + '*y*e^(' + k + '*x*y)', fy: k + '*x*e^(' + k + '*x*y)', fxy: '(' + k + ' + ' + k * k + '*x*y)*e^(' + k + '*x*y)', fxd: k + 'y e^(' + k + 'xy)', fyd: k + 'x e^(' + k + 'xy)',
        at: (x, y) => { const C = k + k * k * x * y, E = k * x * y; return E === 0 || C === 0 ? String(C) : cg(C, 'e<sup>' + E + '</sup>'); } }),
      () => { const A = Math.abs(a) + 1; return { d: 'x<sup>' + (m + 1) + '</sup> sin(' + A + 'y)', f: 'x^' + (m + 1) + '*sin(' + A + '*y)', fx: (m + 1) + '*x^' + m + '*sin(' + A + '*y)', fy: A + '*x^' + (m + 1) + '*cos(' + A + '*y)', fxy: (m + 1) * A + '*x^' + m + '*cos(' + A + '*y)', fxd: (m + 1) + 'x' + (m === 1 ? '' : '^' + m) + ' sin(' + A + 'y)', fyd: A + 'x^' + (m + 1) + ' cos(' + A + 'y)',
        at: (x, y) => { const C = (m + 1) * A * x ** m; return C === 0 || y === 0 ? String(C) : cg(C, 'cos(' + A * y + ')'); } }; },
      () => { const p = Math.abs(a); return { d: 'ln(' + p + 'x + y²)', f: 'ln(' + p + '*x + y^2)', fx: p + '/(' + p + '*x + y^2)', fy: '2*y/(' + p + '*x + y^2)', fxy: '-' + 2 * p + '*y/(' + p + '*x + y^2)^2', fxd: p + '/(' + p + 'x + y²)', fyd: '2y/(' + p + 'x + y²)', pos: true }; },
      () => ({ d: 'x/(x + y)', f: 'x/(x + y)', fx: 'y/(x + y)^2', fy: '-x/(x + y)^2', fxy: '(x - y)/(x + y)^3', fxd: 'y/(x + y)²', fyd: '−x/(x + y)²', pos: true }),
      () => ({ d: 'y·cos(xy)', f: 'y*cos(x*y)', fx: '-y^2*sin(x*y)', fy: 'cos(x*y) - x*y*sin(x*y)', fxy: '-2*y*sin(x*y) - x*y^2*cos(x*y)', fxd: '−y² sin(xy)', fyd: 'cos(xy) − xy sin(xy)',
        at: (x, y) => { const u = x * y, C2 = -x * y * y; return u === 0 ? String(C2) : cg(-2 * y, 'sin(' + u + ')') + (C2 < 0 ? ' − ' : ' + ') + cg(Math.abs(C2), 'cos(' + u + ')'); } }),
    ];
    return T[rng.int(0, T.length - 1)]();
  }
  M.math231_pdTemplate = pdTemplate;
  add({ id: 'math231.partials', topic: '14', name: 'Partial derivatives', weight: 1.1, cat: 'S', family: 'derivs', gen(rng) {
    const P = pdTemplate(rng);
    const s = rng.pick(['fx', 'fy', 'fxy']);
    if (s === 'fxy') {
      const pt = P.pos ? [rng.int(1, 3), rng.int(1, 2)] : [rng.int(-2, 2), rng.int(-2, 2)];
      const val = M.evalExpr(P.fxy, { x: pt[0], y: pt[1] });
      const exact = P.at ? P.at(pt[0], pt[1]) : fr(val), vd = /^-?\d+(\/\d+)?$/.test(exact) ? exact : exact + ' ≈ ' + M.trimNum(val, 4);
      return { surface: s, prompt: 'f(x, y) = ' + P.d + '. Compute f<sub>xy</sub>(' + pt.join(', ') + ').', steps: [exprStep({ label: 'f_xy(' + pt.join(', ') + ')', answer: val, display: vd, rel: 1e-5 })],
        solution: eq('f_x = ' + P.fxd, 'f_xy = ∂/∂y (f_x) = ' + P.fxy, 'At (' + pt.join(', ') + '): <b>' + vd + '</b>  (Clairaut: f_yx is the same)'), _check: { f: P.f, d: P.fxy, kind: 'xy', pos: P.pos } };
    }
    const wrt = s === 'fx' ? 'x' : 'y';
    return { surface: s, prompt: 'f(x, y) = ' + P.d + '. Find <b>f<sub>' + wrt + '</sub></b>.',
      steps: [exprStep({ label: 'f_' + wrt, answer: s === 'fx' ? P.fx : P.fy, vars: ['x', 'y'], positive: P.pos, display: s === 'fx' ? P.fxd : P.fyd, traps: [{ id: 'partial_const', value: s === 'fx' ? P.fy : P.fx }] })],
      solution: eq('Hold ' + (wrt === 'x' ? 'y' : 'x') + ' constant: f_' + wrt + ' = <b>' + (s === 'fx' ? P.fxd : P.fyd) + '</b>'), _check: { f: P.f, d: s === 'fx' ? P.fx : P.fy, kind: wrt, pos: P.pos } };
  } });

  function quadF(rng) { // f = a x² + b xy + c y² + d x + e y + g with integer values at small points
    return [[rng.nz(-2, 2), 2, 0], [rng.int(-2, 2), 1, 1], [rng.nz(-2, 2), 0, 2], [rng.int(-4, 4), 1, 0], [rng.int(-4, 4), 0, 1], [rng.int(-3, 3), 0, 0]];
  }
  add({ id: 'math231.tangent', topic: '14', name: 'Tangent planes & linear approximation', weight: 1.2, cat: 'L', family: 'derivs', gen(rng) {
    const s = rng.pick(['plane', 'approx', 'surface']);
    if (s === 'surface') {
      const A = rng.int(1, 3), Bc = rng.int(1, 3), Cc = rng.int(1, 3);
      const P = [rng.nz(-2, 2), rng.nz(-2, 2), rng.nz(-2, 2)];
      const c = A * P[0] ** 2 + Bc * P[1] ** 2 + Cc * P[2] ** 2;
      const n = [2 * A * P[0], 2 * Bc * P[1], 2 * Cc * P[2]];
      const pl = poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]);
      return { surface: s, prompt: 'Find the tangent plane to the surface <b>' + (A === 1 ? '' : A) + 'x² + ' + (Bc === 1 ? '' : Bc) + 'y² + ' + (Cc === 1 ? '' : Cc) + 'z² = ' + c + '</b> at (' + P.join(', ') + ').',
        triage: { q: 'Normal to a level surface?', a: '∇F at the point: ∇F·(x − P) = 0.' },
        steps: [vecStep({ label: '∇F(P)', answer: n, parallel: true }), { kind: 'eqn', label: 'Tangent plane', vars: ['x', 'y', 'z'], answer: pl.a + ' = ' + dot(n, P), display: pl.h + ' = ' + dot(n, P) }],
        solution: eq('∇F = ⟨' + 2 * A + 'x, ' + 2 * Bc + 'y, ' + 2 * Cc + 'z⟩ → ∇F(P) = ' + vstr(n), '<b>' + pl.h + ' = ' + dot(n, P) + '</b>') };
    }
    const T = quadF(rng), a = rng.int(-2, 2), b = rng.int(-2, 2);
    const f0 = polyEval(T, [a, b]), fx = polyEval(polyD(T, 0), [a, b]), fy = polyEval(polyD(T, 1), [a, b]);
    const Ld = 'z = ' + f0 + ' + ' + fx + '(x − ' + a + ') + ' + fy + '(y − ' + b + ')';
    const La = 'z = ' + f0 + ' + ' + fx + '*(x - (' + a + ')) + ' + fy + '*(y - (' + b + '))';
    if (s === 'plane') {
      return { surface: s, prompt: 'Find the tangent plane to z = f(x, y) = ' + poly(T).h + ' at (' + a + ', ' + b + ').',
        triage: { q: 'Formula?', a: 'z = f(a,b) + f_x(a,b)(x − a) + f_y(a,b)(y − b).' },
        steps: [exprStep({ label: 'f_x(' + a + ', ' + b + ')', answer: fx }), exprStep({ label: 'f_y(' + a + ', ' + b + ')', answer: fy }),
          { kind: 'eqn', label: 'Tangent plane', vars: ['x', 'y', 'z'], answer: La, display: Ld, traps: [{ id: 'plane_sign', value: 'z = ' + f0 + ' + ' + fx + '*(x + (' + a + ')) + ' + fy + '*(y + (' + b + '))' }] }],
        solution: eq('f(' + a + ', ' + b + ') = ' + f0 + ', f_x = ' + poly(polyD(T, 0)).h + ' → ' + fx + ', f_y = ' + poly(polyD(T, 1)).h + ' → ' + fy, '<b>' + Ld + '</b>') };
    }
    const h = rng.pick([0.1, -0.1, 0.2, 0.05]), k = rng.pick([0.1, -0.1, -0.2, 0.05]);
    const L = f0 + fx * h + fy * k;
    return { surface: s, prompt: 'Use the linear approximation of f(x, y) = ' + poly(T).h + ' at (' + a + ', ' + b + ') to estimate <b>f(' + +(a + h).toFixed(2) + ', ' + +(b + k).toFixed(2) + ')</b>.',
      steps: [exprStep({ label: 'Estimate', answer: +L.toFixed(6), display: M.trimNum(L, 4), traps: [{ id: 'plane_sign', value: f0 - fx * h - fy * k }] })],
      solution: eq('f(' + a + ',' + b + ') = ' + f0 + ', f_x = ' + fx + ', f_y = ' + fy, 'L = ' + f0 + ' + ' + fx + '(' + h + ') + ' + fy + '(' + k + ') = <b>' + M.trimNum(L, 4) + '</b>') };
  } });

  add({ id: 'math231.gradient', topic: '14', name: 'Gradient & directional derivative', weight: 1.6, cat: 'L', family: 'derivs', gen(rng) {
    const T = quadF(rng); if (rng.chance(0.4)) T.push([rng.nz(-1, 1), 2, 1]);
    const a = rng.int(-2, 2), b = rng.int(-2, 2);
    const g = [polyEval(polyD(T, 0), [a, b]), polyEval(polyD(T, 1), [a, b])];
    const s = rng.pick(['dir', 'dir', 'max', 'dir3', 'dir3']);
    if (s === 'dir3') { // f(x, y, z) = a x²y + b yz² + c xz + d x
      const A = rng.nz(-2, 2), B = rng.nz(-2, 2), C = rng.int(-3, 3), Dc = rng.int(-3, 3);
      const T3 = [[A, 2, 1, 0], [B, 0, 1, 2], [C, 1, 0, 1], [Dc, 1, 0, 0]];
      let P, G, tries = 0; do { P = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)]; G = [0, 1, 2].map((k) => polyEval(polyD(T3, k), P)); } while (G.every((x) => x === 0) && ++tries < 30);
      if (G.every((x) => x === 0)) { P = [1, 1, 1]; G = [0, 1, 2].map((k) => polyEval(polyD(T3, k), P)); }
      const q = rng.pick(QUADS.slice(0, 5)), v = permute(rng, signed(rng, q.slice(0, 3))), m = q[3], Dv = dot(G, v);
      const mx = radFrac(1, n2(G), 1), Ps = '(' + P.join(', ') + ')';
      return { surface: s, prompt: 'f(x, y, z) = ' + poly(T3).h + '. At P = ' + Ps + ', find ∇f(P), the directional derivative in the direction of <b>v = ' + vstr(v) + '</b>, and the maximum rate of increase of f at P.',
        triage: { q: 'What must happen to v first?', a: 'Normalize: u = v/|v|. Then D_u f = ∇f · u. The maximum rate is |∇f|.' },
        steps: [vecStep({ label: '∇f' + Ps, answer: G, placeholder: '<f_x, f_y, f_z>' }), exprStep({ label: 'D_u f', answer: Dv / m, display: fr(Dv / m), traps: [{ id: 'dir_unit', value: Dv }] }), exprStep({ label: 'Max rate', answer: mx.asc, display: mx.disp, traps: [{ id: 'norm_sq', value: n2(G) }] })],
        solution: eq('f_x = ' + poly(polyD(T3, 0)).h + ', f_y = ' + poly(polyD(T3, 1)).h + ', f_z = ' + poly(polyD(T3, 2)).h, '∇f' + Ps + ' = ' + vstr(G), '|v| = ' + m + ', D_u f = ∇f·v/|v| = ' + Dv + '/' + m + ' = <b>' + fr(Dv / m) + '</b>', 'Max rate = |∇f| = √' + n2(G) + ' = <b>' + mx.disp + '</b>') };
    }
    if (s === 'max' && (g[0] || g[1])) {
      const m = radFrac(1, n2(g), 1);
      return { surface: s, prompt: 'f(x, y) = ' + poly(T).h + '. At (' + a + ', ' + b + '), in which direction (as a unit vector) does f increase fastest, and what is that maximum rate?',
        steps: [vecStep({ label: '∇f(' + a + ', ' + b + ')', answer: g }), vecStep({ label: 'Unit vector in that direction', answer: scl(1 / Math.sqrt(n2(g)), g), display: '∇f/|∇f| = ' + vstr(g) + '/' + m.disp }), exprStep({ label: 'Max rate', answer: m.asc, display: m.disp, traps: [{ id: 'norm_sq', value: n2(g) }] })],
        solution: eq('∇f = ⟨' + poly(polyD(T, 0)).h + ', ' + poly(polyD(T, 1)).h + '⟩ → ' + vstr(g), 'Fastest increase along u = ∇f/|∇f| = ' + vstr(g) + '/' + m.disp + ' (not −∇f, which is fastest decrease); rate = |∇f| = <b>' + m.disp + '</b>') + '<p class="aside">The gradient is perpendicular to the level curve through the point.</p>' };
    }
    const [p, q, r] = rng.pick([[3, 4, 5], [1, 2, null], [5, 12, 13], [1, 1, null], [6, 8, 10]]);
    const u = [p * rng.sign(), q * rng.sign()], un2 = n2(u);
    const D = radFrac(dot(g, u), un2, un2);
    return { surface: 'dir', prompt: 'f(x, y) = ' + poly(T).h + '. Find the directional derivative of f at (' + a + ', ' + b + ') in the direction of <b>v = ' + vstr(u) + '</b>.',
      triage: { q: 'What must happen to v first?', a: 'Normalize: u = v/|v|. Then D_u f = ∇f · u.' },
      steps: [vecStep({ label: '∇f(' + a + ', ' + b + ')', answer: g, traps: [{ id: 'partial_const', value: [g[1], g[0]] }] }), exprStep({ label: 'D_u f', answer: D.asc, display: D.disp, traps: [{ id: 'dir_unit', value: dot(g, u) }] })],
      solution: eq('∇f(' + a + ', ' + b + ') = ' + vstr(g), '|v| = ' + sqrtStr(un2) + ', u = v/|v|', 'D_u f = ∇f·u = ' + dot(g, u) + '/' + sqrtStr(un2) + ' = <b>' + D.disp + '</b>') };
  } });

  add({ id: 'math231.chain', topic: '14', name: 'Chain rule (incl. implicit)', weight: 1.8, cat: 'L', family: 'chain', gen(rng) {
    const s = rng.pick(['table', 'table', 'explicit', 'st', 'implicit']);
    if (s === 'table') {
      const fx = rng.nz(-5, 5), fy = rng.nz(-5, 5), xp = rng.nz(-4, 4), yp = rng.nz(-4, 4), t0 = rng.int(0, 3), x0 = rng.int(-2, 3), y0 = rng.int(-2, 3);
      const ans = fx * xp + fy * yp;
      return { surface: s, prompt: 'Let g(t) = f(x(t), y(t)). You know x(' + t0 + ') = ' + x0 + ', y(' + t0 + ') = ' + y0 + ', x′(' + t0 + ') = ' + xp + ', y′(' + t0 + ') = ' + yp + ', f<sub>x</sub>(' + x0 + ', ' + y0 + ') = ' + fx + ', f<sub>y</sub>(' + x0 + ', ' + y0 + ') = ' + fy + '. Find g′(' + t0 + ').',
        triage: { q: 'Draw the tree: how many paths from g to t?', a: 'Two: through x and through y. g′ = f_x x′ + f_y y′.' },
        steps: [exprStep({ label: "g′(" + t0 + ')', answer: ans, traps: [{ id: 'chain_half', value: fx * xp }, { id: 'chain_half', value: fy * yp }, { id: 'chain_half', value: fx * yp + fy * xp }] })],
        solution: eq("g′(" + t0 + ') = f_x·x′ + f_y·y′ = (' + fx + ')(' + xp + ') + (' + fy + ')(' + yp + ') = <b>' + ans + '</b>') };
    }
    if (s === 'explicit') {
      const T = [[rng.nz(-2, 2), 2, 1], [rng.nz(-3, 3), 0, 2], [rng.int(-3, 3), 1, 0]];
      const t0 = rng.pick([0, 1]);
      // x = t² + 1 (or e^t at 0), y = 2t − 1 (or sin(πt)...)
      const xs = t0 === 0 ? ['e^t', 'eᵗ', 1, 1] : ['t^2 + 1', 't² + 1', 2, 2];
      const ys = t0 === 0 ? ['3*t - 1', '3t − 1', -1, 3] : ['t^3 - 2*t', 't³ − 2t', -1, 1];
      const X = xs[2], Y = ys[2];
      const fx = polyEval(polyD(T, 0), [X, Y]), fy = polyEval(polyD(T, 1), [X, Y]);
      const ans = fx * xs[3] + fy * ys[3];
      return { surface: s, prompt: 'z = ' + poly(T).h + ', x = ' + xs[1] + ', y = ' + ys[1] + '. Find dz/dt at t = ' + t0 + '.',
        steps: [exprStep({ label: 'dz/dt at t = ' + t0, answer: ans, traps: [{ id: 'chain_half', value: fx * xs[3] }, { id: 'chain_half', value: fy * ys[3] }] })],
        solution: eq('At t = ' + t0 + ': (x, y) = (' + X + ', ' + Y + '), dx/dt = ' + xs[3] + ', dy/dt = ' + ys[3], 'z_x = ' + poly(polyD(T, 0)).h + ' = ' + fx + ', z_y = ' + poly(polyD(T, 1)).h + ' = ' + fy, 'dz/dt = ' + fx + '·' + xs[3] + ' + ' + fy + '·' + ys[3] + ' = <b>' + ans + '</b>'), _check: { kind: 'chain', z: poly(T).a, x: xs[0], y: ys[0], t0, ans } };
    }
    if (s === 'st') {
      const T = [[rng.nz(-2, 2), 2, 0], [rng.nz(-3, 3), 1, 1], [rng.int(-2, 2), 0, 2]];
      const s0 = rng.int(1, 2), t0 = rng.int(-1, 2);
      const X = s0 * t0, Y = s0 + t0; // x = st, y = s + t
      const fx = polyEval(polyD(T, 0), [X, Y]), fy = polyEval(polyD(T, 1), [X, Y]);
      const ans = fx * t0 + fy * 1;
      return { surface: s, prompt: 'z = ' + poly(T).h + ' with x = st, y = s + t. Find ∂z/∂s at (s, t) = (' + s0 + ', ' + t0 + ').',
        steps: [exprStep({ label: '∂z/∂s', answer: ans, traps: [{ id: 'chain_half', value: fx * t0 }, { id: 'chain_half', value: fy }, { id: 'chain_half', value: fx * s0 + fy }] })],
        solution: eq('(x, y) = (' + X + ', ' + Y + '); x_s = t = ' + t0 + ', y_s = 1', 'z_x = ' + fx + ', z_y = ' + fy, '∂z/∂s = z_x x_s + z_y y_s = ' + fx + '·' + t0 + ' + ' + fy + '·1 = <b>' + ans + '</b>'), _check: { kind: 'chainst', z: poly(T).a, s0, t0, ans } };
    }
    // implicit: x² + y² + z² + kxyz? keep: F = x²z + y z³ + a x y − c = 0 → solve at point
    const a = rng.nz(-2, 2), P = [rng.nz(-2, 2), rng.nz(-2, 2), rng.nz(-2, 2)];
    const Fx = 2 * P[0] * P[2] + a * P[1], Fz = P[0] * P[0] + 3 * P[1] * P[2] * P[2];
    if (Fz === 0) { P[2] = P[2] + 1 || 1; }
    const Fx2 = 2 * P[0] * P[2] + a * P[1], Fz2 = P[0] * P[0] + 3 * P[1] * P[2] * P[2];
    const c = P[0] * P[0] * P[2] + P[1] * P[2] ** 3 + a * P[0] * P[1];
    if (Fz2 === 0) return this.gen(rng);
    return { surface: 'implicit', prompt: 'z is defined implicitly by <b>x²z + yz³ ' + (a < 0 ? '− ' + -a : '+ ' + a) + 'xy = ' + c + '</b>. Find ∂z/∂x at (' + P.join(', ') + ').',
      triage: { q: 'Shortcut?', a: '∂z/∂x = −F_x / F_z with F = x²z + yz³ + ' + a + 'xy − ' + c + '.' },
      steps: [exprStep({ label: '∂z/∂x', answer: -Fx2 / Fz2, display: fr(-Fx2 / Fz2), traps: [{ id: 'implicit_sign', value: Fx2 / Fz2 }] })],
      solution: eq('F_x = 2xz + ' + a + 'y = ' + Fx2 + ',  F_z = x² + 3yz² = ' + Fz2, '∂z/∂x = −F_x/F_z = <b>' + fr(-Fx2 / Fz2) + '</b>') };
  } });

  add({ id: 'math231.critical', topic: '14', name: 'Critical points & 2nd-derivative test', weight: 1.9, cat: 'L', family: 'opt', gen(rng) {
    const fam = rng.pick(['four', 'cubicxy', 'quad', 'quartic', 'pair']);
    let disp, pts, H, half = null;
    if (fam === 'four') {
      const a = rng.int(1, 2), b = rng.int(1, 3);
      disp = 'x³ − ' + 3 * a * a + 'x + y³ − ' + 3 * b * b + 'y';
      pts = [[a, b], [a, -b], [-a, b], [-a, -b]];
      H = (p) => [6 * p[0], 0, 6 * p[1]];
      half = [[a, b]];
    } else if (fam === 'pair') {
      const a = rng.int(1, 3), b = rng.int(-2, 2);
      disp = 'x³ − ' + 3 * a * a + 'x + ' + (b === 0 ? 'y²' : '(y ' + (b < 0 ? '+ ' + -b : '− ' + b) + ')²');
      pts = [[a, b], [-a, b]]; H = (p) => [6 * p[0], 0, 2]; half = [[a, b]];
    } else if (fam === 'cubicxy') {
      const k = rng.int(1, 3);
      disp = 'x³ + y³ − ' + 3 * k + 'xy'; pts = [[0, 0], [k, k]]; H = (p) => [6 * p[0], -3 * k, 6 * p[1]]; half = [[k, k]];
    } else if (fam === 'quartic') {
      const k = rng.pick([1, 4]), r = Math.sqrt(k);
      disp = 'x⁴ + y⁴ − ' + 4 * k + 'xy'; pts = [[0, 0], [r, r], [-r, -r]]; H = (p) => [12 * p[0] ** 2, -4 * k, 12 * p[1] ** 2]; half = [[0, 0], [r, r]];
    } else {
      let a, b, c; do { a = rng.nz(-3, 3); b = rng.int(-3, 3); c = rng.nz(-3, 3); } while (4 * a * c - b * b === 0);
      const p = rng.int(-2, 2), q = rng.int(-2, 2);
      const d = -(2 * a * p + b * q), e = -(b * p + 2 * c * q);
      disp = poly([[a, 2, 0], [b, 1, 1], [c, 0, 2], [d, 1, 0], [e, 0, 1]]).h; pts = [[p, q]]; H = () => [2 * a, b, 2 * c];
    }
    const pick = pts[rng.int(0, pts.length - 1)];
    const where = pts.length === 1 ? 'that point' : '(' + pick.map(fr).join(', ') + ')'; // a lone critical point is not revealed in the prompt
    const [fxx, fxy, fyy] = H(pick); const D = fxx * fyy - fxy * fxy;
    const cls = D < 0 ? 2 : D > 0 ? (fxx > 0 ? 0 : 1) : 3;
    const opts = ['local minimum', 'local maximum', 'saddle point', 'test inconclusive'];
    const ptsAsc = pts.map((p) => '(' + p.map(fr).join(', ') + ')').join(', ');
    return { surface: fam, points: 10, prompt: 'f(x, y) = <b>' + disp + '</b>. Find all critical points, then classify ' + (pts.length === 1 ? 'it' : 'the one at ' + where) + '.',
      triage: { q: 'Plan?', a: 'Solve f_x = 0 and f_y = 0 together (keep ± roots). D = f_xx f_yy − f_xy² at each point.' },
      steps: [{ kind: 'pts', label: 'All critical points', answer: pts, display: ptsAsc, rel: 1e-6, traps: half ? [{ id: 'half_roots', value: half }] : [] },
        exprStep({ label: 'D at ' + where, answer: D }),
        { kind: 'choice', label: 'Classification', options: opts, answer: cls, traps: cls === 0 ? [{ id: 'saddle_mimic', value: 1 }, { id: 'saddle_mimic', value: 2 }] : cls === 1 ? [{ id: 'saddle_mimic', value: 0 }] : cls === 2 ? [{ id: 'saddle_mimic', value: 0 }, { id: 'saddle_mimic', value: 1 }] : [] }],
      solution: eq('Critical points: <b>' + ptsAsc + '</b>', 'At (' + pick.map(fr).join(', ') + '): f_xx = ' + fxx + ', f_yy = ' + fyy + ', f_xy = ' + fxy + ', D = ' + D, '→ <b>' + opts[cls] + '</b>') };
  } });

  add({ id: 'math231.global', topic: '14', name: 'Absolute extrema on closed regions', weight: 1.6, cat: 'L', family: 'opt', gen(rng) {
    if (rng.chance(0.4)) {
      const [p, q, c] = rng.pick([[3, 4, 5], [4, 3, 5]]), sgn = [rng.sign(), rng.sign()], R = rng.pick([10, 15]);
      const P = [p * sgn[0], q * sgn[1]];
      const fmin = -(c * c), fmax = R * R + 2 * R * c;
      return { surface: 'disk', points: 10, prompt: 'Find the absolute maximum and minimum of f(x, y) = x² + y² ' + (P[0] < 0 ? '+ ' : '− ') + 2 * Math.abs(P[0]) + 'x ' + (P[1] < 0 ? '+ ' : '− ') + 2 * Math.abs(P[1]) + 'y on the disk x² + y² ≤ ' + R * R + '.',
        triage: { q: 'Where can extrema hide?', a: 'Interior critical points and the boundary circle (parametrize or Lagrange).' },
        steps: [exprStep({ label: 'Absolute max', answer: fmax, traps: [{ id: 'boundary_blind', value: fmin }] }), exprStep({ label: 'Absolute min', answer: fmin, traps: [{ id: 'boundary_blind', value: R * R - 2 * R * c }] })],
        solution: eq('Interior: ∇f = 0 at (' + P.join(', ') + ') (inside), f = ' + fmin, 'Boundary: f = ' + R * R + ' − 2(' + P[0] + 'x + ' + P[1] + 'y), extremes ' + R * R + ' ∓ 2·' + R + '·' + c + ' → ' + (R * R - 2 * R * c) + ' and ' + fmax, 'Max <b>' + fmax + '</b>, min <b>' + fmin + '</b>') };
    }
    // rectangle [0,A]x[0,B], f = x² + y² − 2px − 2qy + k xy? keep separable plus cross-free for hand work
    const A = rng.int(2, 4), Bh = rng.int(2, 4), p = rng.int(1, A - 1), q = rng.int(0, Bh), sx = rng.pick([1, -1]);
    // f = sx*(x − p)² + (y − q)² expanded; candidates on grid
    const f = (x, y) => sx * (x - p) ** 2 + (y - q) ** 2;
    const cand = [[p, q], [0, q], [A, q], [p, 0], [p, Bh], [0, 0], [A, 0], [0, Bh], [A, Bh]].filter((c) => c[0] >= 0 && c[0] <= A && c[1] >= 0 && c[1] <= Bh);
    const vals = cand.map((c) => f(c[0], c[1]));
    const mx = Math.max(...vals), mn = Math.min(...vals);
    const T = [[sx, 2, 0], [-2 * sx * p, 1, 0], [1, 0, 2], [-2 * q, 0, 1], [sx * p * p + q * q, 0, 0]];
    const interior = f(p, q), corners = [[0, 0], [A, 0], [0, Bh], [A, Bh]].map((c) => f(c[0], c[1]));
    return { surface: 'rect' + (sx > 0 ? '+' : '-'), points: 10, prompt: 'Find the absolute maximum and minimum of f(x, y) = <b>' + poly(T).h + '</b> on the rectangle 0 ≤ x ≤ ' + A + ', 0 ≤ y ≤ ' + Bh + '.',
      triage: { q: 'Checklist?', a: 'Interior critical points; critical points of f restricted to each of the 4 edges; the 4 corners. Compare values.' },
      steps: [exprStep({ label: 'Absolute max', answer: mx, traps: interior !== mx ? [{ id: 'boundary_blind', value: interior }] : [{ id: 'boundary_blind', value: Math.max(...corners) === mx ? mx + 1000 : Math.max(...corners) }] }), exprStep({ label: 'Absolute min', answer: mn, traps: interior !== mn ? [{ id: 'boundary_blind', value: interior }] : [{ id: 'boundary_blind', value: Math.min(...corners) }] })],
      solution: eq('Candidates: ' + cand.map((c, i) => '(' + c.join(',') + ')→' + vals[i]).join(', '), 'Max <b>' + mx + '</b>, min <b>' + mn + '</b>') + '<p class="aside">f = ' + (sx > 0 ? '' : '−') + '(x − ' + p + ')² + (y − ' + q + ')² + const, so edge critical points sit at x = ' + p + ' or y = ' + q + '.</p>' };
  } });

  add({ id: 'math231.lagrange', topic: '14', name: 'Lagrange multipliers', weight: 1.9, cat: 'L', family: 'opt', gen(rng) {
    const fam = rng.pick(['linear-circle', 'xy-circle', 'dist-plane', 'xyz-sum', 'sumsq-hyperbola', 'linear-sphere']);
    if (fam === 'linear-sphere') {
      const q = rng.pick(QUADS.slice(0, 5)), n = permute(rng, signed(rng, q.slice(0, 3))), m = q[3], R = rng.int(1, 3);
      const Pm = scl(R / m, n);
      return { surface: fam, points: 10, prompt: 'Use Lagrange multipliers to find the maximum and minimum of f(x, y, z) = ' + poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]).h + ' subject to x² + y² + z² = ' + R * R + '.',
        triage: { q: 'System?', a: '∇f = λ∇g: ' + vstr(n) + ' = 2λ⟨x, y, z⟩, with x² + y² + z² = ' + R * R + '.' },
        steps: [exprStep({ label: 'Maximum value', answer: m * R, traps: [{ id: 'lambda_lure', value: m / (2 * R) }] }), exprStep({ label: 'Minimum value', answer: -m * R, traps: [{ id: 'lambda_lure', value: -m / (2 * R) }] }), vecStep({ label: 'Point where max occurs', answer: Pm, placeholder: '(x, y, z)' })],
        solution: eq('⟨x, y, z⟩ = (1/(2λ))' + vstr(n) + ' → x² + y² + z² = ' + m * m + '/(4λ²) = ' + R * R + ' → λ = ±' + fr(m / (2 * R)), 'Points ±(' + Pm.map(fr).join(', ') + '); f = ±' + m * m + '·' + fr(R / m) + ' = ±' + m * R, 'Max <b>' + m * R + '</b>, min <b>' + -m * R + '</b>') };
    }
    if (fam === 'linear-circle') {
      const [a, b, c] = rng.pick(PAIRS), r = rng.int(1, 3), sa = rng.sign(), sb = rng.sign();
      const A = a * sa, Bv = b * sb;
      return { surface: fam, points: 10, prompt: 'Use Lagrange multipliers to find the maximum and minimum of f(x, y) = ' + poly([[A, 1, 0], [Bv, 0, 1]]).h + ' subject to x² + y² = ' + r * r + '.',
        triage: { q: 'System?', a: '∇f = λ∇g: ' + A + ' = 2λx, ' + Bv + ' = 2λy, with x² + y² = ' + r * r + '.' },
        steps: [exprStep({ label: 'Maximum value', answer: c * r, traps: [{ id: 'lambda_lure', value: c / (2 * r) }] }), exprStep({ label: 'Minimum value', answer: -c * r, traps: [{ id: 'lambda_lure', value: -c / (2 * r) }] }), vecStep({ label: 'Point where max occurs', answer: [A * r / c, Bv * r / c], placeholder: '(x, y)' })],
        solution: eq('x = ' + A + '/(2λ), y = ' + Bv + '/(2λ) → x² + y² = ' + c * c + '/(4λ²) = ' + r * r + ' → λ = ±' + fr(c / (2 * r)), 'Points ±(' + fr(A * r / c) + ', ' + fr(Bv * r / c) + '); f = ±' + c * r, 'Max <b>' + c * r + '</b>, min <b>' + -c * r + '</b>') };
    }
    if (fam === 'xy-circle') {
      const k = rng.int(1, 4), R2 = 2 * k * k;
      return { surface: fam, points: 8, prompt: 'Find the maximum and minimum of f(x, y) = xy subject to x² + y² = ' + R2 + '.',
        steps: [exprStep({ label: 'Maximum value', answer: k * k, traps: [{ id: 'lambda_lure', value: 0.5 }] }), exprStep({ label: 'Minimum value', answer: -k * k, traps: [{ id: 'lambda_lure', value: -0.5 }] })],
        solution: eq('y = 2λx, x = 2λy → y² = x² → x = ±y', 'x² = ' + k * k + ' → points (±' + k + ', ±' + k + ')', 'Max <b>' + k * k + '</b>, min <b>' + -k * k + '</b>') };
    }
    if (fam === 'dist-plane') {
      const n = rng.pick([[1, 2, 2], [2, 1, 2], [1, 1, 1], [2, 3, 6]]), mult = n2(n), d = mult * rng.int(1, 2);
      const P = scl(d / mult, n);
      return { surface: fam, points: 10, prompt: 'Minimize f(x, y, z) = x² + y² + z² subject to ' + poly([[n[0], 1, 0, 0], [n[1], 0, 1, 0], [n[2], 0, 0, 1]]).h + ' = ' + d + '.',
        steps: [vecStep({ label: 'Minimizing point', answer: P, placeholder: '(x, y, z)' }), exprStep({ label: 'Minimum value', answer: (d * d) / mult, display: fr(d * d / mult), traps: [{ id: 'lambda_lure', value: (2 * d) / mult }] })],
        solution: eq('⟨2x, 2y, 2z⟩ = λ' + vstr(n) + ' → (x, y, z) = (λ/2)' + vstr(n), 'Constraint: (λ/2)·' + mult + ' = ' + d + ' → point (' + P.map(fr).join(', ') + ')', 'Min f = <b>' + fr(d * d / mult) + '</b>') };
    }
    if (fam === 'xyz-sum') {
      const k = rng.int(1, 4);
      return { surface: fam, points: 8, prompt: 'Maximize f(x, y, z) = xyz for x, y, z > 0 subject to x + y + z = ' + 3 * k + '.',
        steps: [exprStep({ label: 'Maximum value', answer: k ** 3, traps: [{ id: 'lambda_lure', value: k * k }] })],
        solution: eq('yz = λ, xz = λ, xy = λ → x = y = z', 'x = y = z = ' + k + ' → max <b>' + k ** 3 + '</b>') };
    }
    const k = rng.int(1, 6);
    return { surface: fam, points: 8, prompt: 'Find the minimum of f(x, y) = x² + y² subject to xy = ' + k + '.',
      steps: [exprStep({ label: 'Minimum value', answer: 2 * k, traps: [{ id: 'lambda_lure', value: 2 }] })],
      solution: eq('2x = λy, 2y = λx → x² = y² → x = y (xy > 0)', 'x² = ' + k + ' → f = 2·' + k + ' = <b>' + 2 * k + '</b>') };
  } });

  // concept T/F (exam style: verdict + one-line reason)
  const TF = [
    ['If f_x and f_y both exist at P, then f is differentiable at P.', false, 'Partials can exist without differentiability (e.g. xy/(x²+y²) at the origin). Continuous partials near P are sufficient.'],
    ['If f_x and f_y exist and are continuous near P, then f is differentiable at P.', true, 'That is the differentiability criterion (Theorem in 14.4).'],
    ['If f is differentiable at P, then f is continuous at P.', true, 'Differentiable ⇒ continuous.'],
    ['If ∇f(P) ≠ 0, then ∇f(P) is perpendicular to the level curve of f through P.', true, 'Directional derivative along the level curve is 0 = ∇f·T.'],
    ['The maximum directional derivative of f at P equals |∇f(P)| and occurs in the direction of ∇f(P).', true, 'D_u f = |∇f| cos θ is largest at θ = 0.'],
    ['If ∇f(P) = 0, then f has a local extremum at P.', false, 'Saddle points also have ∇f = 0 (e.g. x² − y² at the origin).'],
    ['If the limit of f along every line y = mx through (0,0) is L, then lim f = L.', false, 'Counterexample: xy²/(x² + y⁴) is 0 on every line but ½ along x = y².'],
    ['If D > 0 and f_xx(P) < 0 at a critical point P, then f has a local maximum at P.', true, 'Second-derivative test.'],
    ['If D = 0 at a critical point, the point is a saddle.', false, 'D = 0 is inconclusive.'],
    ['For any vectors u, v: u × v = v × u.', false, 'Cross product is anti-commutative: v × u = −(u × v).'],
    ['u · (u × v) = 0 for all vectors u, v.', true, 'u × v is orthogonal to u.'],
    ['|u × v| equals the area of the parallelogram spanned by u and v.', true, '|u × v| = |u||v| sin θ.'],
    ['If r(t) has constant length, then r(t) · r′(t) = 0.', true, 'Differentiate r·r = const: 2 r·r′ = 0.'],
    ['The curvature of a circle of radius R is R.', false, 'κ = 1/R.'],
    ['A continuous function on a closed and bounded region attains an absolute maximum and minimum.', true, 'Extreme value theorem in two variables.'],
    ['At a constrained extremum found by Lagrange multipliers, ∇f is parallel to ∇g.', true, '∇f = λ∇g (when ∇g ≠ 0).'],
    ['f_xy = f_yx for every function f.', false, 'Clairaut needs f_xy and f_yx continuous near the point.'],
    ['The arc length of a curve depends on how it is parametrized.', false, 'Arc length is independent of (one-to-one, smooth) parametrization.'],
    ['If a(t) · v(t) = 0 for all t, the speed is constant.', true, 'd(|v|²)/dt = 2 v·a = 0.'],
    ['The unit normal N points toward the center of curvature (the direction the curve is turning).', true, 'N = T′/|T′|.'],
  ];
  add({ id: 'math231.tf', topic: '14', name: 'True/false with reasons', weight: 1.0, cat: 'C', family: 'concept', gen(rng) {
    const i = rng.int(0, TF.length - 1), t = TF[i];
    return { surface: 'tf' + i, prompt: 'True or false? Give a one-line reason or counterexample.<br><b>' + t[0] + '</b>',
      steps: [{ kind: 'tf', answer: t[1], reason: t[2], traps: /saddle|line y = mx/.test(t[0]) ? [{ id: /saddle/.test(t[0]) ? 'saddle_mimic' : 'one_path', value: !t[1] }] : [] }],
      solution: '<p><b>' + (t[1] ? 'True' : 'False') + '.</b> ' + t[2] + '</p>' };
  } });

  M.registerPack({
    id: 'math231', code: 'MATH 231', title: 'Calculus of Several Variables', exam: '2026-12-17T08:00:00', place: 'see LionPATH',
    hue: 265, calculator: false, exact: true,
    format: 'Comprehensive Ch. 12–14 (35% of grade). No calculator: enter exact answers (3/4, sqrt(2)/2, pi/3, e^2). Show the setup on paper.',
    blueprint: { C: 0.12, S: 0.38, L: 0.5 },
    boss: { n: 9, min: 45 },
    topics: { 12: 'Ch 12 · Vectors & geometry', 13: 'Ch 13 · Vector-valued functions', 14: 'Ch 14 · Multivariable calculus' },
    gauntlets: [
      { name: 'Chain Reaction', kcs: ['math231.chain', 'math231.chain', 'math231.gradient', 'math231.partials'] },
      { name: 'Vector Twins', kcs: ['math231.cross', 'math231.proj', 'math231.dot', 'math231.area'] },
      { name: 'Extremes', kcs: ['math231.critical', 'math231.lagrange', 'math231.global'] },
    ],
    misconceptions, kcs,
  });

  // instructor-number checks for tests/verify.js
  M.canonChecks = (M.canonChecks || []).concat([function (M, check, near, findItem) {
    let it = findItem('math231.tn', (i) => i.source === 'HW 8 key, 13.5 #30');
    check('M231 HW8#30 found', !!it);
    if (it) { check('HW8#30 a_T = 5/3', near(M.evalExpr(String(it.steps[0].answer)), 5 / 3, 1e-12)); check('HW8#30 a_N = 10√2/3', near(M.evalExpr(String(it.steps[1].answer)), 10 * Math.SQRT2 / 3, 1e-12)); }
    it = findItem('math231.tn', (i) => i.source === 'HW 8 key, 13.5 #40');
    if (it) { check('HW8#40 a_T = 4√2/3', near(M.evalExpr(String(it.steps[0].answer)), 4 * Math.SQRT2 / 3, 1e-12)); check('HW8#40 a_N = 2/3', near(M.evalExpr(String(it.steps[1].answer)), 2 / 3, 1e-12)); }
    it = findItem('math231.ivp', (i) => i.source === 'HW 8 key, 13.5 #16');
    if (it) { check('HW8#16 v(1) = <e,1,5/2>', M.vecClose(it.steps[0].answer, [Math.E, 1, 2.5], 1e-12)); check('HW8#16 r(1) = <e+1,4/3,8/3>', M.vecClose(it.steps[1].answer, [Math.E + 1, 4 / 3, 8 / 3], 1e-12)); }
    it = findItem('math231.limit_cont', (i) => i.source === 'HW 9 key, 14.2 #28');
    if (it) check('HW9 14.2#28 = 11', it.steps[0].answer === 11);
    it = findItem('math231.limit_cont', (i) => i.source === 'HW 9 key, 14.2 #6');
    if (it) check('HW9 14.2#6 = π/4', near(M.evalExpr(it.steps[0].answer), Math.PI / 4, 1e-12));
    it = findItem('math231.limit_path', (i) => i.source === 'HW 9 key, 14.2 #20');
    if (it) { check('HW9 14.2#20 DNE', it.steps[1].answer === 2); check('HW9 14.2#20 m=0 → 1', near(M.evalExpr(it.steps[0].answer, { m: 0 }), 1, 1e-12)); }
    it = findItem('math231.limit_path', (i) => i.source === 'HW 9 key, 14.2 #22');
    if (it) { check('HW9 14.2#22 m=1 → 0', near(M.evalExpr(it.steps[0].answer, { m: 1 }), 0, 1e-12)); }
    // numeric verification of hand-written derivative templates
    const h = 1e-5;
    for (let s = 0; s < 400; s++) {
      const it2 = M.makeItem('math231.partials', s);
      const c = it2._check; if (!c) continue;
      const f = M.parse(c.f), d = M.parse(c.d);
      for (let k = 0; k < 3; k++) {
        const x = (c.pos ? 0.6 : -1.1) + 0.37 * k, y = (c.pos ? 0.8 : 0.4) + 0.29 * k;
        let num;
        if (c.kind === 'x') num = (f({ x: x + h, y }) - f({ x: x - h, y })) / (2 * h);
        else if (c.kind === 'y') num = (f({ x, y: y + h }) - f({ x, y: y - h })) / (2 * h);
        else num = (f({ x: x + h, y: y + h }) - f({ x: x + h, y: y - h }) - f({ x: x - h, y: y + h }) + f({ x: x - h, y: y - h })) / (4 * h * h);
        const ex = d({ x, y });
        if (!Number.isFinite(num) || !Number.isFinite(ex)) continue;
        check('M231 derivative template ' + c.kind + ' seed ' + s, Math.abs(num - ex) <= 1e-3 * Math.max(1, Math.abs(ex)), c.f + ' → ' + c.d + ' num ' + num + ' vs ' + ex);
      }
    }
    for (let s = 0; s < 300; s++) {
      const it3 = M.makeItem('math231.chain', s);
      const c = it3._check; if (!c) continue;
      const z = M.parse(c.z);
      if (c.kind === 'chain') {
        const X = M.parse(c.x), Y = M.parse(c.y);
        const g = (t) => z({ x: X({ t }), y: Y({ t }) });
        check('M231 chain numeric seed ' + s, Math.abs((g(c.t0 + h) - g(c.t0 - h)) / (2 * h) - c.ans) < 1e-3 * Math.max(1, Math.abs(c.ans)));
      } else {
        const g = (sv) => z({ x: sv * c.t0, y: sv + c.t0 });
        check('M231 chain s,t numeric seed ' + s, Math.abs((g(c.s0 + h) - g(c.s0 - h)) / (2 * h) - c.ans) < 1e-3 * Math.max(1, Math.abs(c.ans)));
      }
    }
  }]);
})(typeof window !== 'undefined' ? window : globalThis);
