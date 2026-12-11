/* MATH 220 — Matrices (Lay, Linear Algebra and Its Applications, 1.1–7.4). Final Wed 12/16 10:10 (25%).
   No calculator, no notes. Many "validity of statements" items.
   Sources: "MATH 220 Syllabus - Fall 2026.pdf" (section objectives), graded "Math 200 Exam 1.pdf" (Midterm 1, Q1/Q2/Q10/Q12). */
(function (G) {
  'use strict';
  const rad = (f) => (/\//.test(f) ? '√(' + f + ')' : '√' + f); // √(4/13), never the ambiguous √4/13
  const M = G.MOE;

  // ---------- helpers ----------
  function fr(x) { if (Math.abs(x) < 1e-12) return '0'; if (Number.isInteger(Math.round(x * 1e9) / 1e9)) return String(Math.round(x)); for (let d = 2; d <= 400; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9) return M.frac(n, d); } return String(+x.toPrecision(8)); }
  const clean = (x) => (Math.abs(x - Math.round(x)) < 1e-10 ? Math.round(x) : x);
  const matH = (A, aug) => '<table class="mat">' + A.map((r) => '<tr>' + r.map((x, j) => '<td' + (aug && j === r.length - 1 ? ' class="aug"' : '') + '>' + (typeof x === 'string' ? x : fr(x).replace('-', '−')) + '</td>').join('') + '</tr>').join('') + '</table>';
  const colH = (v) => matH(v.map((x) => [x]));
  const vH = (v) => '(' + v.map((x) => fr(x).replace('-', '−')).join(', ') + ')';
  const mul = (A, B) => A.map((r) => B[0].map((_, j) => clean(r.reduce((s, a, k) => s + a * B[k][j], 0))));
  const mv = (A, x) => A.map((r) => clean(r.reduce((s, a, j) => s + a * x[j], 0)));
  const T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const I = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  function det(A) { const n = A.length; if (n === 1) return A[0][0]; if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0]; let s = 0; for (let j = 0; j < n; j++) { if (!A[0][j]) continue; const m = A.slice(1).map((r) => r.filter((_, k) => k !== j)); s += (j % 2 ? -1 : 1) * A[0][j] * det(m); } return clean(s); }
  function rref(A0) {
    const A = A0.map((r) => r.slice()); const m = A.length, n = A[0].length; const piv = []; let r = 0;
    for (let c = 0; c < n && r < m; c++) {
      let p = -1; for (let i = r; i < m; i++) if (Math.abs(A[i][c]) > 1e-9) { p = i; break; }
      if (p < 0) continue;
      [A[r], A[p]] = [A[p], A[r]];
      const pv = A[r][c]; for (let j = 0; j < n; j++) A[r][j] /= pv;
      for (let i = 0; i < m; i++) if (i !== r && Math.abs(A[i][c]) > 1e-12) { const f = A[i][c]; for (let j = 0; j < n; j++) A[i][j] -= f * A[r][j]; }
      piv.push(c); r++;
    }
    return { R: A.map((row) => row.map((x) => (Math.abs(x) < 1e-10 ? 0 : clean(x)))), piv };
  }
  function nullBasis(A) {
    const { R, piv } = rref(A); const n = A[0].length; const free = [];
    for (let j = 0; j < n; j++) if (!piv.includes(j)) free.push(j);
    return free.map((f) => { const v = Array(n).fill(0); v[f] = 1; piv.forEach((pc, i) => { v[pc] = clean(-R[i][f]); }); return v; });
  }
  function inv(A) { const n = A.length; const aug = A.map((r, i) => r.concat(I(n)[i])); const { R } = rref(aug); return R.map((r) => r.slice(n).map(clean)); }
  function unimod(rng, n, ops) {
    let E = I(n);
    for (let k = 0; k < (ops || n + 2); k++) {
      const i = rng.int(0, n - 1); let j = rng.int(0, n - 1); if (i === j) j = (i + 1) % n;
      const c = rng.nz(-2, 2);
      const E2 = E.map((r) => r.slice()); for (let t = 0; t < n; t++) E2[i][t] += c * E[j][t];
      if (E2.every((r) => r.every((x) => Math.abs(x) <= 6))) E = E2;
    }
    if (rng.chance(0.3)) { const i = rng.int(0, n - 1), j = (i + 1) % n; [E[i], E[j]] = [E[j], E[i]]; }
    return E;
  }
  // random integer m×n matrix with given rank and integer RREF entries
  function withRank(rng, m, n, rank, pivCols) {
    const piv = pivCols || rng.sample(Array.from({ length: n }, (_, j) => j), rank).sort((a, b) => a - b);
    const R = Array.from({ length: m }, () => Array(n).fill(0));
    piv.forEach((pc, i) => { R[i][pc] = 1; for (let j = pc + 1; j < n; j++) if (!piv.includes(j)) R[i][j] = rng.int(-3, 3); });
    const E = unimod(rng, m);
    return { A: mul(E, R), R, piv };
  }
  const vecStep = (o) => Object.assign({ kind: 'vec', rel: 1e-6 }, o);
  const exprStep = (o) => Object.assign({ kind: 'expr', rel: 1e-6 }, o);
  const eq = (...lines) => '<div class="eq">' + lines.filter(Boolean).join('<br>') + '</div>';
  const choice = (prompt, options, answer, why, extra) => Object.assign({ cat: 'C', prompt, steps: [{ kind: 'choice', options, answer, traps: (extra && extra.traps) || [] }], solution: '<p>' + why + '</p>' }, extra || {});
  const PY = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]];

  const misconceptions = {
    pvf_shape: { name: 'The Flattened Form', tell: 'Writes the solution set without parametric vector form (or with vectors of the wrong length).', fix: 'Solve for basic variables in terms of free ones, then x = (particular) + x_f₁·v₁ + x_f₂·v₂. Each vector has as many entries as there are variables.', kcs: ['math220.pvf'] },
    free_basic: { name: 'The Pivot Mixer', tell: 'Treats a pivot variable as free (or vice versa).', fix: 'Pivot columns ↔ basic variables. Non-pivot columns ↔ free variables. Count free variables = n − rank.', kcs: ['math220.pvf', 'math220.nulcol', 'math220.rank'] },
    col_rref: { name: 'The RREF Forger', tell: 'Takes Col A basis vectors from the RREF instead of from A.', fix: 'Row operations change the column space. Use the pivot columns of the ORIGINAL A.', kcs: ['math220.nulcol'] },
    det_scalar: { name: 'The Scalar Smuggler', tell: 'Uses det(cA) = c·det A.', fix: 'For an n×n matrix, det(cA) = cⁿ det A (each of n rows is scaled).', kcs: ['math220.detprops'] },
    det_rowop: { name: 'The Row-Op Rumor', tell: 'Mis-tracks how row operations change a determinant.', fix: 'Swap → multiply det by −1. Scale a row by k → multiply det by k. Add a multiple of one row to another → no change.', kcs: ['math220.detprops', 'math220.det'] },
    cofactor_sign: { name: 'The Checkerboard Skipper', tell: 'Forgets the (−1)^(i+j) cofactor signs.', fix: 'Cofactor C_ij = (−1)^(i+j) det A_ij: signs alternate + − + across the first row.', kcs: ['math220.det'] },
    inv_formula: { name: 'The Half-Swapped Inverse', tell: 'Botches the 2×2 inverse formula (forgets to swap the diagonal, negate the off-diagonal, or divide by det).', fix: 'A⁻¹ = (1/(ad − bc))·[[d, −b], [−c, a]].', kcs: ['math220.inverse'] },
    matmul_order: { name: 'The Order Breaker', tell: 'Multiplies matrices in the wrong order (or entrywise).', fix: '(AB)_ij = row i of A · column j of B; AB ≠ BA in general.', kcs: ['math220.matops', 'math220.diag'] },
    transpose_order: { name: 'The Mirror Reverser', tell: 'Writes (AB)ᵀ = AᵀBᵀ or (AB)⁻¹ = A⁻¹B⁻¹.', fix: 'Reverse the order: (AB)ᵀ = BᵀAᵀ and (AB)⁻¹ = B⁻¹A⁻¹.', kcs: ['math220.matops', 'math220.tf'] },
    eig_sign: { name: 'The Eigen-Echo', tell: 'Sign or arithmetic slips in det(A − λI) or in solving (A − λI)x = 0.', fix: 'Subtract λ only on the diagonal. Eigenvectors span Nul(A − λI) — check A·v = λv.', kcs: ['math220.eigen', 'math220.charpoly'] },
    diag_order: { name: 'The Unpaired Diagonal', tell: 'Puts eigenvalues in D in a different order than their eigenvectors in P, or forgets P⁻¹.', fix: 'Column j of P must be an eigenvector for the eigenvalue in D_jj. A^k = P D^k P⁻¹.', kcs: ['math220.diag'] },
    proj_norm: { name: 'The Half-Normalizer', tell: 'Divides by ‖u‖ instead of u·u in a projection.', fix: 'proj_u y = (y·u / u·u) u.', kcs: ['math220.proj', 'math220.projW', 'math220.gs'] },
    projW_nonortho: { name: 'The Skew Projector', tell: 'Uses the projection formula with a basis that is not orthogonal.', fix: 'ŷ = Σ (y·uᵢ / uᵢ·uᵢ) uᵢ only works if the uᵢ are orthogonal. Otherwise Gram–Schmidt first (or normal equations).', kcs: ['math220.projW'] },
    normal_eq: { name: 'The Normal Skipper', tell: 'Solves Ax = b directly (or uses AAᵀ) instead of the normal equations.', fix: 'Least squares: AᵀA x̂ = Aᵀb.', kcs: ['math220.lsq'] },
    sing_eig: { name: 'The Root-less Singular', tell: 'Reports eigenvalues of AᵀA (or of A) instead of singular values.', fix: 'σᵢ = √λᵢ where λᵢ are the eigenvalues of AᵀA, listed in decreasing order.', kcs: ['math220.svd'] },
    span_dim: { name: 'The Dimension Inflater', tell: 'Counts vectors instead of independent vectors when describing a span.', fix: 'Dimension of a span = number of pivots (independent vectors), not the number of vectors listed.', kcs: ['math220.span', 'math220.rank'] },
    onto_11: { name: 'The Onto/One-to-One Swap', tell: 'Confuses one-to-one with onto.', fix: 'One-to-one ⇔ pivot in every COLUMN (Ax = 0 trivial only). Onto ⇔ pivot in every ROW (columns span the codomain).', kcs: ['math220.onto', 'math220.tf'] },
    coord_dir: { name: 'The Direction Flipper', tell: 'Multiplies by P_B when solving for coordinates (or by P_B⁻¹ when building x), or reverses the direction of a change-of-coordinates matrix.', fix: 'x = P_B [x]_B, so [x]_B = P_B⁻¹ x. P_{C←B} = C⁻¹B takes B-coordinates to C-coordinates.', kcs: ['math220.coords'] },
    quad_cross: { name: 'The Cross-Term Copier', tell: 'Puts the full cross-term coefficient in both off-diagonal entries.', fix: 'xᵀAx = Σ aᵢᵢxᵢ² + Σ_{i<j} 2aᵢⱼxᵢxⱼ, so each off-diagonal entry is HALF the cross-term coefficient.', kcs: ['math220.quad'] },
    quad_diag: { name: 'The Diagonal Judge', tell: 'Classifies a quadratic form from the diagonal entries (or one eigenvalue) instead of all eigenvalues.', fix: 'Definiteness depends on the signs of ALL eigenvalues. For 2×2: det < 0 → indefinite; det > 0 → sign of trace.', kcs: ['math220.quad'] },
    steady_norm: { name: 'The Unscaled Steady State', tell: 'Gives a null-space vector of P − I without scaling the entries to sum to 1.', fix: 'A steady-state (probability) vector must have entries summing to 1: divide by the sum.', kcs: ['math220.steady'] },
    fourspace_swap: { name: 'The Subspace Swapper', tell: 'Mixes up Nul A (in ℝⁿ) with Nul Aᵀ (in ℝᵐ), or Row A with Col A.', fix: 'Nul A ⊥ Row A in ℝⁿ (dims n − r, r). Nul Aᵀ ⊥ Col A in ℝᵐ (dims m − r, r).', kcs: ['math220.perp'] },
    perp_confuse: { name: 'The Perp Dropper', tell: 'Returns W itself (or a subspace of the wrong size) instead of solving w·x = 0 for W⊥.', fix: 'W⊥ = all x with w·x = 0 for each spanning vector w: null space of the matrix whose ROWS are the w. dim W⊥ = n − dim W.', kcs: ['math220.perp'] },
    markov_cols: { name: 'The Transposed Migrator', tell: 'Puts "from" in rows instead of columns of the migration matrix.', fix: 'Column j holds where residents of place j go (each column sums to 1). x₁ = M x₀.', kcs: ['math220.population'] },
  };

  const kcs = [];
  const add = (k) => kcs.push(k);

  // ---- Ch 1 ----
  add({ id: 'math220.gj', topic: '1', name: 'Gauss–Jordan: solve a system', weight: 1.2, cat: 'L', family: 'systems', gen(rng) {
    const canon = rng.chance(0.15);
    let A, x;
    if (canon) { A = [[1, -2, -5], [4, -3, 0], [3, -2, 2]]; x = [-2, -1, 2]; }
    else { do { A = unimod(rng, 3, 5); } while (A.some((r) => r.every((v) => v === 0))); x = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]; }
    const b = mv(A, x);
    const aug = A.map((r, i) => r.concat([b[i]]));
    return { surface: canon ? 'canon' : 'unique', points: 8, source: canon ? 'Midterm 1 Q1' : null,
      prompt: 'Solve the system with augmented matrix<div class="matwrap">' + matH(aug, true) + '</div>using Gauss–Jordan elimination.',
      triage: { q: 'Target form?', a: 'Reduced echelon form: leading 1s, zeros above and below each pivot. Read x off the last column.' },
      steps: [vecStep({ label: 'Solution (x₁, x₂, x₃)', answer: x, placeholder: '(x1, x2, x3)' })],
      solution: eq('RREF = ' + matH(rref(aug).R, true), 'x = <b>' + vH(x) + '</b>  (check: A·x = b)') };
  } });

  add({ id: 'math220.pvf', topic: '1', name: 'Solution sets in parametric vector form', weight: 2.2, cat: 'L', family: 'systems', gen(rng) {
    const canon = rng.chance(0.15);
    let A, b, m, n, piv, R;
    if (canon) { A = [[3, -9, 6], [-1, 3, -2]]; b = [0, 0]; m = 2; n = 3; }
    else {
      m = rng.int(2, 3); n = rng.int(m + 1, m + 2); const rank = rng.int(1, m);
      const W = withRank(rng, m, n, rank); A = W.A;
      const homog = rng.chance(0.5);
      const xp = Array.from({ length: n }, () => rng.int(-2, 2));
      b = homog ? Array(m).fill(0) : mv(A, xp);
    }
    ({ R, piv } = rref(A));
    const N = nullBasis(A);
    const homog = b.every((x) => x === 0);
    // particular: free vars 0
    const aug = A.map((r, i) => r.concat([b[i]]));
    const RA = rref(aug).R;
    const part = Array(n).fill(0); piv.forEach((pc, i) => { part[pc] = clean(RA[i][n]); });
    const geo = ['point', 'line', 'plane', '3-D space'][N.length] || N.length + '-D space';
    const steps = [];
    if (!homog) steps.push({ kind: 'solves', label: 'A particular solution p', A, b, particular: part, placeholder: '(' + Array(n).fill('·').join(', ') + ')', display: vH(part) + ' (or any p with Ap = b)' });
    steps.push({ kind: 'basis', label: 'Direction vectors (basis of Nul A)', answer: N, n, placeholder: N.length ? Array(N.length).fill('(' + Array(n).fill('·').join(', ') + ')').join(', ') : 'none', traps: [{ id: 'free_basic', value: N.length ? [N[0].map((x, i) => (piv.includes(i) ? 0 : x))].concat(N.slice(1)) : [] }] });
    steps.push({ kind: 'choice', label: 'Geometrically, the solution set is a', options: ['point', 'line', 'plane', '3-D space', '4-D space'], answer: N.length, traps: [{ id: 'span_dim', value: piv.length }] });
    const pvf = 'x = ' + (homog ? '' : vH(part) + ' + ') + N.map((v, k) => 'x<sub>' + (n - N.length + k + 1 > 0 ? [...Array(n).keys()].filter((j) => !piv.includes(j))[k] + 1 : '') + '</sub>' + vH(v)).join(' + ');
    return { surface: (homog ? 'h' : 'nh') + N.length, points: 9, source: canon ? 'Midterm 1 Q10' : null,
      prompt: 'Write the solution set of <b>A' + 'x = ' + (homog ? '0' : 'b') + '</b> in parametric vector form, where<div class="matwrap">A = ' + matH(A) + (homog ? '' : ', b = ' + colH(b)) + '</div>Enter the pieces of x = p + t₁v₁ + t₂v₂ + …, then describe it geometrically (it lives in ℝ<sup>' + n + '</sup>).',
      triage: { q: 'Recipe?', a: 'RREF → basic variables in terms of free variables → split x into a constant vector plus one vector per free variable. Vectors have ' + n + ' entries.' },
      steps,
      solution: eq('RREF [A | b] = ' + matH(RA, true), 'Free variables: ' + ([...Array(n).keys()].filter((j) => !piv.includes(j)).map((j) => 'x' + (j + 1)).join(', ') || 'none'), '<b>' + pvf + '</b>', 'A ' + geo + ' in ℝ' + n + (homog ? ' through the origin' : ' (translated by p)')) };
  } });

  add({ id: 'math220.consistency', topic: '1', name: 'Consistency conditions (h, k)', weight: 1.0, cat: 'S', family: 'systems', gen(rng) {
    const a = rng.nz(-3, 3), c = rng.nz(-4, 4), d = rng.int(-5, 5);
    const h0 = rng.int(-6, 6);
    // [[1, a | c], [m, h | k]] with m chosen → row2 − m row1: (h − m a) | (k − m c)
    const m2 = rng.nz(-3, 3);
    const hBad = m2 * a; // h = m a makes row 2 zero on the left
    const kMatch = m2 * c;
    const s = rng.pick(['inconsistent', 'unique']);
    return { surface: s, prompt: 'For which value of h is the system with augmented matrix<div class="matwrap">' + matH([[1, a, c], [m2, 'h', 'k']], true) + '</div>' + (s === 'inconsistent' ? 'inconsistent when <b>k = ' + (kMatch + 1) + '</b>?' : 'NOT guaranteed a unique solution (for some k)?'),
      steps: [exprStep({ label: 'h', answer: hBad })],
      solution: eq('R₂ − (' + m2 + ')R₁: [0, h − ' + fr(m2 * a) + ' | k − ' + fr(m2 * c) + ']', s === 'inconsistent' ? 'Inconsistent ⇔ h − ' + hBad + ' = 0 and k ≠ ' + kMatch + ' → <b>h = ' + hBad + '</b>' : 'Unique ⇔ a pivot in column 2 ⇔ h ≠ ' + hBad + '; it fails at <b>h = ' + hBad + '</b>') };
  } });

  add({ id: 'math220.lincomb', topic: '1', name: 'Linear combinations & span membership', weight: 1.1, cat: 'S', family: 'span', gen(rng) {
    const u = [rng.nz(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], v = [rng.int(-3, 3), rng.nz(-3, 3), rng.int(-3, 3)];
    if (M.rankOf([u, v]) < 2) v[2] += 2;
    const yes = rng.chance(0.6);
    const c = [rng.nz(-3, 3), rng.nz(-3, 3)];
    let b = u.map((x, i) => c[0] * x + c[1] * v[i]);
    if (!yes) { const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const g = Math.abs(w.reduce((a, x) => M.gcd(a, x), 0)) || 1; b = b.map((x, i) => x + w[i] / g); }
    const steps = [{ kind: 'choice', label: 'Is b in Span{u, v}?', options: ['Yes', 'No — the augmented system is inconsistent'], answer: yes ? 0 : 1 }];
    if (yes) steps.push(vecStep({ label: 'Weights (x₁, x₂) with x₁u + x₂v = b', answer: c }));
    return { surface: yes ? 'yes' : 'no', prompt: 'Let u = ' + vH(u) + ', v = ' + vH(v) + ', b = ' + vH(b) + '. Determine whether b is a linear combination of u and v; if so, find the weights.',
      steps, solution: eq('Row reduce [u v | b] = ' + matH(rref(T([u, v, b])).R, true), yes ? 'Consistent: b = <b>' + c[0] + 'u + ' + c[1] + 'v</b>' : 'Last row [0 0 | nonzero] → <b>not</b> in the span') };
  } });

  add({ id: 'math220.span', topic: '1', name: 'Geometric description of a span', weight: 1.1, cat: 'C', family: 'span', gen(rng) {
    const n = rng.int(2, 4), k = rng.int(1, Math.min(3, n + 1)), dim = rng.int(1, Math.min(k, n));
    const W = withRank(rng, n, k, dim);
    const vecs = T(W.A);
    if (vecs.some((v) => v.every((x) => x === 0))) vecs[0][0] = vecs[0][0] || 1;
    const d = M.rankOf(vecs);
    const objs = ['point', 'line', 'plane', '3-D space', '4-D space'];
    return { surface: 'R' + n + 'k' + k, source: 'Midterm 1 Q6 format',
      prompt: 'Describe Span{' + vecs.map(vH).join(', ') + '} geometrically.',
      steps: [{ kind: 'choice', label: 'The span is a', options: objs.slice(0, 5), answer: d, traps: [{ id: 'span_dim', value: k }] }, { kind: 'choice', label: 'living in', options: ['ℝ', 'ℝ²', 'ℝ³', 'ℝ⁴'], answer: n - 1 }],
      solution: '<p>Rank of the set = ' + d + ' (number of pivots when the vectors are columns), so the span is a <b>' + objs[d] + '</b> through the origin in <b>ℝ' + ['', '²', '³', '⁴'][n - 1] + '</b> (each vector has ' + n + ' entries).' + (k > d ? ' The vectors are linearly dependent, so the span is smaller than ' + k + '-D.' : '') + '</p>' };
  } });

  add({ id: 'math220.indep', topic: '1', name: 'Linear independence & dependence relations', weight: 1.2, cat: 'S', family: 'span', gen(rng) {
    const dep = rng.chance(0.6);
    const n = 3;
    let v1, v2, v3, c;
    v1 = [rng.nz(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]; v2 = [rng.int(-3, 3), rng.nz(-3, 3), rng.int(-3, 3)];
    if (M.rankOf([v1, v2]) < 2) v2[2] += 1;
    if (dep) { c = [rng.nz(-3, 3), rng.nz(-3, 3)]; v3 = v1.map((x, i) => c[0] * x + c[1] * v2[i]); }
    else { do { v3 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]; } while (M.rankOf([v1, v2, v3]) < 3); }
    const steps = [{ kind: 'choice', label: 'The set {v₁, v₂, v₃} is', options: ['linearly independent', 'linearly dependent'], answer: dep ? 1 : 0 }];
    if (dep) steps.push(vecStep({ label: 'Coefficients (c₁, c₂, c₃) of a nontrivial relation c₁v₁ + c₂v₂ + c₃v₃ = 0', answer: [c[0], c[1], -1], parallel: true }));
    return { surface: dep ? 'dep' : 'indep', points: 7, source: 'Midterm 1 Q7 format',
      prompt: 'v₁ = ' + vH(v1) + ', v₂ = ' + vH(v2) + ', v₃ = ' + vH(v3) + '. Determine whether the set is linearly independent. If dependent, find a dependence relation.',
      triage: { q: 'Test?', a: 'Row reduce [v₁ v₂ v₃]. A free variable ⇔ dependent; its null-space vector gives the relation.' },
      steps, solution: eq('RREF[v₁ v₂ v₃] = ' + matH(rref(T([v1, v2, v3])).R), dep ? 'Free column → dependent: <b>' + c[0] + 'v₁ + ' + c[1] + 'v₂ − v₃ = 0</b> (any nonzero multiple)' : 'Pivot in every column → <b>independent</b>') };
  } });

  add({ id: 'math220.population', topic: '1', name: 'Migration / population matrices', weight: 0.8, cat: 'S', family: 'apps', gen(rng) {
    const canon = rng.chance(0.25);
    let Mx, x0;
    if (canon) { Mx = [[0.9, 0.3, 0.3], [0.1, 0.6, 0.2], [0, 0.1, 0.5]]; x0 = [100, 50, 40]; }
    else {
      const col = () => { const a = rng.int(5, 8), b = rng.int(0, 10 - a), c = 10 - a - b; return [a, b, c]; };
      const c1 = col(), c2r = col(), c3r = col();
      const c2 = [c2r[1], c2r[0], c2r[2]], c3 = [c3r[2], c3r[1], c3r[0]];
      Mx = [0, 1, 2].map((i) => [c1[i] / 10, c2[i] / 10, c3[i] / 10]);
      x0 = [rng.int(5, 15) * 10, rng.int(3, 10) * 10, rng.int(2, 8) * 10];
    }
    const x1 = mv(Mx, x0).map((x) => Math.round(x * 1000) / 1000);
    const pct = (v) => Math.round(v * 100) + '%';
    const desc = ['A', 'B', 'C'].map((from, j) => 'Of town ' + from + ' residents: ' + ['A', 'B', 'C'].map((to, i) => pct(Mx[i][j]) + (i === j ? ' stay' : ' move to ' + to)).join(', ') + '.').join(' ');
    return { surface: 'pop', points: 8, source: canon ? 'Midterm 1 Q12' : null,
      prompt: 'Each year: ' + desc + ' This year A, B, C have <b>' + x0.join(', ') + '</b> people. Find the populations next year.',
      triage: { q: 'Which way do the percentages go in the matrix?', a: 'Column j = where town j\'s residents go (columns sum to 1). x₁ = M x₀.' },
      steps: [vecStep({ label: 'Next year (A, B, C)', answer: x1, traps: [{ id: 'markov_cols', value: mv(T(Mx), x0) }] })],
      solution: eq('M = ' + matH(Mx), 'x₁ = M x₀ = <b>' + vH(x1) + '</b>  (total stays ' + x0.reduce((a, b) => a + b, 0) + ')') };
  } });

  add({ id: 'math220.interp', topic: '1', name: 'Interpolating polynomial', weight: 0.6, cat: 'S', family: 'apps', gen(rng) {
    const canon = rng.chance(0.25);
    let pts, coef;
    if (canon) { pts = [[2, 6], [-2, -18], [4, 12]]; coef = [-0.5, 6, -4]; }
    else { coef = [rng.nz(-2, 2), rng.int(-4, 4), rng.int(-5, 5)]; const xs = rng.sample([-2, -1, 0, 1, 2, 3], 3); pts = xs.map((x) => [x, coef[0] * x * x + coef[1] * x + coef[2]]); }
    return { surface: 'quad', source: canon ? 'Midterm 1 Q2' : null, prompt: 'Find the interpolating polynomial y = ax² + bx + c through ' + pts.map((p) => '(' + p.join(', ') + ')').join(', ') + '.',
      steps: [vecStep({ label: '(a, b, c)', answer: coef })],
      solution: eq('Augmented: ' + matH(pts.map((p) => [p[0] * p[0], p[0], 1, p[1]]), true), '(a, b, c) = <b>' + vH(coef) + '</b>') };
  } });

  add({ id: 'math220.ltmatrix', topic: '1', name: 'Linear transformations & standard matrices', weight: 1.2, cat: 'S', family: 'lt', gen(rng) {
    const s = rng.pick(['images', 'linearity', 'geo', 'apply']);
    if (s === 'geo') {
      const G = [['rotation by 90° counterclockwise', [[0, -1], [1, 0]]], ['reflection across the line y = x', [[0, 1], [1, 0]]], ['reflection across the x-axis', [[1, 0], [0, -1]]], ['rotation by 180°', [[-1, 0], [0, -1]]], ['horizontal shear x ↦ x + 2y', [[1, 2], [0, 1]]], ['projection onto the x-axis', [[1, 0], [0, 0]]], ['reflection through the origin', [[-1, 0], [0, -1]]], ['rotation by 90° clockwise', [[0, 1], [-1, 0]]]];
      const g = rng.pick(G);
      return { surface: s, prompt: 'Find the standard matrix of T: ℝ² → ℝ², the <b>' + g[0] + '</b>.', steps: [{ kind: 'mat', label: 'A', answer: g[1] }], solution: eq('Columns are T(e₁), T(e₂): A = ' + matH(g[1])) };
    }
    if (s === 'images') {
      const c1 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], c2 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
      return { surface: s, prompt: 'T: ℝ² → ℝ³ is linear with T(e₁) = ' + vH(c1) + ' and T(e₂) = ' + vH(c2) + '. Find the standard matrix A.', steps: [{ kind: 'mat', label: 'A (3×2)', answer: T([c1, c2]), traps: [{ id: 'markov_cols', value: [c1, c2] }] }], solution: eq('A = [T(e₁) T(e₂)] = ' + matH(T([c1, c2]))) };
    }
    if (s === 'apply') {
      const A = [[rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]], u = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
      return { surface: s, source: 'Midterm 1 Q13 format', prompt: 'T(x) = Ax with A = ' + matH(A) + '. Compute T(u) for u = ' + vH(u) + '.', steps: [vecStep({ label: 'T(u)', answer: mv(A, u) })], solution: eq('T(u) = Au = <b>' + vH(mv(A, u)) + '</b>') };
    }
    const v1 = [1, rng.int(1, 3)], v2 = [rng.int(2, 4), rng.int(4, 7)];
    if (det([v1, v2]) === 0) v2[1]++;
    const a = rng.nz(-3, 3), b = rng.nz(-3, 3), w = [a * v1[0] + b * v2[0], a * v1[1] + b * v2[1]];
    const T1 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], T2 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
    const Tw = T1.map((x, i) => a * x + b * T2[i]);
    return { surface: s, points: 8, source: 'Midterm 1 Q14 format', prompt: 'T is linear with T' + vH(v1) + ' = ' + vH(T1) + ' and T' + vH(v2) + ' = ' + vH(T2) + '. Write ' + vH(w) + ' = a' + vH(v1) + ' + b' + vH(v2) + ', then find T' + vH(w) + '.',
      steps: [vecStep({ label: '(a, b)', answer: [a, b] }), vecStep({ label: 'T' + vH(w), answer: Tw })],
      solution: eq('Solve [v₁ v₂ | w]: a = ' + a + ', b = ' + b, 'T(w) = aT(v₁) + bT(v₂) = <b>' + vH(Tw) + '</b>') };
  } });

  add({ id: 'math220.onto', topic: '1', name: 'One-to-one / onto / Ax = b for every b', weight: 1.4, cat: 'C', family: 'lt', gen(rng) {
    const m = rng.int(2, 4), n = rng.int(2, 5), r = rng.int(1, Math.min(m, n));
    const s = rng.pick(['11', 'onto', 'everyb']);
    const one = r === n, onto = r === m;
    if (s === 'everyb') return { surface: s, source: 'Midterm 1 Q9 format', prompt: 'A is a <b>' + m + ' × ' + n + '</b> matrix with <b>' + r + '</b> pivot position' + (r > 1 ? 's' : '') + '. Does Ax = b have a solution for every b in ℝ<sup>' + m + '</sup>?', steps: [{ kind: 'choice', options: ['Yes', 'No'], answer: onto ? 0 : 1, traps: [{ id: 'onto_11', value: one && !onto ? 0 : -1 }] }], solution: '<p>Every b ⇔ a pivot in every ROW (' + m + ' rows). With ' + r + ' pivots: <b>' + (onto ? 'yes' : 'no') + '</b>.</p>' };
    const q = s === '11';
    const ok = q ? one : onto;
    return { surface: s, source: 'Midterm 1 Q15 format',
      prompt: 'T(x) = Ax where A is <b>' + m + ' × ' + n + '</b> with <b>' + r + '</b> pivot' + (r > 1 ? 's' : '') + '. Is T ' + (q ? 'one-to-one' : 'onto') + '? Pick the justification.',
      steps: [{ kind: 'choice', label: 'Verdict', options: [q ? 'one-to-one' : 'onto', q ? 'NOT one-to-one' : 'NOT onto'], answer: ok ? 0 : 1, traps: [{ id: 'onto_11', value: (q ? onto : one) !== ok ? (ok ? 1 : 0) : -1 }] },
        { kind: 'choice', label: 'Why', options: ['Distinct vectors in the domain can be mapped to the same vector in the codomain.', 'Distinct vectors in the domain cannot be mapped to the same vector in the codomain.', 'All vectors in the codomain can be mapped from a vector in the domain.', 'Not all vectors in the codomain can be mapped from a vector in the domain.'], answer: q ? (one ? 1 : 0) : (onto ? 2 : 3) }],
      solution: '<p>Domain ℝ' + n + ', codomain ℝ' + m + '. One-to-one ⇔ pivot in every column (' + n + '): ' + (one ? 'yes' : 'no') + '. Onto ⇔ pivot in every row (' + m + '): ' + (onto ? 'yes' : 'no') + '.</p>' };
  } });

  // ---- Ch 2 ----
  add({ id: 'math220.matops', topic: '2', name: 'Matrix products & transposes', weight: 0.9, cat: 'S', family: 'matrix', gen(rng) {
    const A = [[rng.int(-3, 3), rng.int(-3, 3)], [rng.int(-3, 3), rng.int(-3, 3)]], B = [[rng.int(-3, 3), rng.int(-3, 3)], [rng.int(-3, 3), rng.int(-3, 3)]];
    const s = rng.pick(['AB', 'BA', 'ABt']);
    const ans = s === 'AB' ? mul(A, B) : s === 'BA' ? mul(B, A) : T(mul(A, B));
    const lab = s === 'AB' ? 'AB' : s === 'BA' ? 'BA' : '(AB)ᵀ';
    return { surface: s, prompt: 'A = ' + matH(A) + ', B = ' + matH(B) + '. Compute <b>' + lab + '</b>.', steps: [{ kind: 'mat', label: lab, answer: ans, traps: [{ id: s === 'ABt' ? 'transpose_order' : 'matmul_order', value: s === 'AB' ? mul(B, A) : s === 'BA' ? mul(A, B) : mul(T(A), T(B)) }] }],
      solution: eq(lab + ' = ' + matH(ans) + (s === 'ABt' ? ' = BᵀAᵀ' : '')) };
  } });

  add({ id: 'math220.inverse', topic: '2', name: 'Inverses (2×2 formula, 3×3 row reduction)', weight: 1.3, cat: 'S', family: 'matrix', gen(rng) {
    if (rng.chance(0.55)) {
      let A; do { A = [[rng.int(-4, 5), rng.int(-4, 5)], [rng.int(-4, 5), rng.int(-4, 5)]]; } while (!det(A) || Math.abs(det(A)) > 6);
      const d = det(A), Ai = [[A[1][1] / d, -A[0][1] / d], [-A[1][0] / d, A[0][0] / d]];
      const s = rng.chance(0.5);
      if (s) { const b = [rng.int(-4, 4), rng.int(-4, 4)]; const x = mv(Ai, b); return { surface: 'solve', prompt: 'Use A⁻¹ to solve Ax = b for A = ' + matH(A) + ', b = ' + vH(b) + '.', steps: [vecStep({ label: 'x = A⁻¹b', answer: x, display: vH(x) })], solution: eq('A⁻¹ = (1/' + d + ')' + matH([[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]]), 'x = A⁻¹b = <b>' + vH(x) + '</b>') }; }
      return { surface: '2x2', prompt: 'Find A⁻¹ for A = ' + matH(A) + '.', triage: { q: 'Formula?', a: 'A⁻¹ = 1/(ad − bc) · [[d, −b], [−c, a]].' },
        steps: [{ kind: 'mat', label: 'A⁻¹', answer: Ai, display: 'see solution', traps: [{ id: 'inv_formula', value: [[A[0][0] / d, -A[0][1] / d], [-A[1][0] / d, A[1][1] / d]] }, { id: 'inv_formula', value: [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]] }, { id: 'inv_formula', value: [[A[1][1] / d, A[0][1] / d], [A[1][0] / d, A[0][0] / d]] }] }],
        solution: eq('det A = ' + d, 'A⁻¹ = (1/' + d + ')' + matH([[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]]) + ' = ' + matH(Ai)) };
    }
    const A = unimod(rng, 3, 4), Ai = inv(A);
    return { surface: '3x3', points: 8, prompt: 'Find A⁻¹ by row reducing [A | I], where A = ' + matH(A) + '.', steps: [{ kind: 'mat', label: 'A⁻¹', answer: Ai, display: 'see solution' }], solution: eq('[A | I] ~ [I | A⁻¹]: A⁻¹ = ' + matH(Ai), 'Check: A·A⁻¹ = I') };
  } });

  // ---- Ch 3 ----
  add({ id: 'math220.det', topic: '3', name: 'Determinants (cofactor, triangular, row reduction)', weight: 1.2, cat: 'S', family: 'det', gen(rng) {
    const s = rng.pick(['3x3', '3x3', 'tri', '4x4']);
    let A;
    if (s === 'tri') { A = [[rng.nz(-4, 4), rng.int(-5, 5), rng.int(-5, 5)], [0, rng.nz(-4, 4), rng.int(-5, 5)], [0, 0, rng.nz(-3, 3)]]; if (rng.chance(0.5)) A = T(A); }
    else if (s === '4x4') { A = [[rng.nz(-3, 3), rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], [0, rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], [0, rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], [0, 0, 0, rng.nz(-2, 2)]]; }
    else A = [[rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)]];
    const d = det(A);
    const noSign = s === '3x3' ? A[0][0] * det([[A[1][1], A[1][2]], [A[2][1], A[2][2]]]) + A[0][1] * det([[A[1][0], A[1][2]], [A[2][0], A[2][2]]]) + A[0][2] * det([[A[1][0], A[1][1]], [A[2][0], A[2][1]]]) : null;
    return { surface: s, prompt: 'Compute det A for A = ' + matH(A) + '.', steps: [exprStep({ label: 'det A', answer: d, traps: noSign != null && noSign !== d ? [{ id: 'cofactor_sign', value: noSign }] : [] })],
      solution: eq(s === 'tri' ? 'Triangular → product of the diagonal = <b>' + d + '</b>' : s === '4x4' ? 'Expand down column 1 (one nonzero entry), then along the last row → <b>' + d + '</b>' : 'Cofactor expansion along row 1 (+ − +) → <b>' + d + '</b>') };
  } });

  add({ id: 'math220.detprops', topic: '3', name: 'Determinant properties', weight: 1.4, cat: 'S', family: 'det', gen(rng) {
    const n = rng.int(2, 4), d = rng.nz(-5, 5);
    const qs = [
      () => { const c = rng.pick([2, 3, -1, -2]); return ['det(' + c + 'A)', Math.pow(c, n) * d, [{ id: 'det_scalar', value: c * d }], 'det(cA) = cⁿ det A = (' + c + ')^' + n + '·' + d]; },
      () => ['det(A⁻¹)', 1 / d, [{ id: 'det_scalar', value: -d }], 'det(A⁻¹) = 1/det A'],
      () => ['det(Aᵀ)', d, [{ id: 'transpose_order', value: -d }], 'det(Aᵀ) = det A'],
      () => ['det(AᵀA)', d * d, [{ id: 'transpose_order', value: d }], 'det(AᵀA) = det(Aᵀ)det(A) = (det A)²'],
      () => { const k = rng.pick([2, 3, -2, 5]); return ['det of A with one row multiplied by ' + k, k * d, [{ id: 'det_rowop', value: d }, { id: 'det_scalar', value: Math.pow(k, n) * d }], 'Scaling one row by k scales det by k']; },
      () => ['det of A with two rows swapped', -d, [{ id: 'det_rowop', value: d }], 'A swap flips the sign'],
      () => { const k = rng.pick([2, 3, -4]); return ['det of A after R₂ → R₂ + ' + k + 'R₁', d, [{ id: 'det_rowop', value: k * d }], 'Row replacement does not change det']; },
      () => ['det(A³)', d * d * d, [{ id: 'det_scalar', value: 3 * d }], 'det(A^k) = (det A)^k'],
    ];
    const [lab, ans, traps, why] = qs[rng.int(0, qs.length - 1)]();
    return { surface: lab.replace(/[^a-zA-Z]/g, '').slice(0, 12), prompt: 'A is <b>' + n + ' × ' + n + '</b> with <b>det A = ' + d + '</b>. Find ' + lab + '.', steps: [exprStep({ label: lab, answer: ans, display: fr(ans), traps })], solution: eq(why + ' = <b>' + fr(ans) + '</b>') };
  } });

  // ---- Ch 4 ----
  add({ id: 'math220.subspace', topic: '4', name: 'Is it a subspace?', weight: 0.9, cat: 'C', family: 'spaces', gen(rng) {
    const S = [
      ['{(x, y) : y = 3x}', true, 'A line through the origin: closed under + and scalar ×.'],
      ['{(x, y) : y = 3x + 1}', false, 'Does not contain the zero vector.'],
      ['{(x, y) : x ≥ 0, y ≥ 0}', false, 'Not closed under scalar multiplication by −1.'],
      ['{(a, b, a + b) : a, b real}', true, 'It is Span{(1,0,1), (0,1,1)}.'],
      ['{(x, y, z) : x + 2y − z = 0}', true, 'Null space of [1 2 −1].'],
      ['{(x, y, z) : x + 2y − z = 4}', false, 'Zero vector fails the equation.'],
      ['{(x, y) : xy = 0}', false, '(1,0) + (0,1) = (1,1) is not in the set.'],
      ['{(x, y) : x² + y² ≤ 1}', false, 'Not closed under scaling (2·(1,0) leaves the disk).'],
      ['Nul A for a 3×5 matrix A (as a subset of ℝ⁵)', true, 'Null spaces are always subspaces.'],
      ['The set of solutions of Ax = b with b ≠ 0', false, 'Does not contain 0 (A·0 = 0 ≠ b).'],
      ['{(t, t², 0) : t real}', false, '(1,1,0)·2 = (2,2,0) is not of the form (t, t², 0).'],
      ['Col A for a 4×3 matrix A (as a subset of ℝ⁴)', true, 'Column spaces are spans, hence subspaces.'],
    ];
    const i = rng.int(0, S.length - 1);
    return { surface: 'sub' + i, prompt: 'Is <b>' + S[i][0] + '</b> a subspace?', steps: [{ kind: 'tf', answer: S[i][1], reason: S[i][2] }], solution: '<p><b>' + (S[i][1] ? 'Yes' : 'No') + '.</b> ' + S[i][2] + ' (Check: contains 0, closed under addition, closed under scalar multiplication.)</p>' };
  } });

  add({ id: 'math220.nulcol', topic: '4', name: 'Bases for Nul A and Col A', weight: 1.8, cat: 'L', family: 'spaces', gen(rng) {
    const m = rng.int(3, 4), n = rng.int(4, 5), r = rng.int(2, Math.min(m, n - 1));
    const W = withRank(rng, m, n, r);
    let A = W.A; const { R, piv } = rref(A);
    const N = nullBasis(A), C = piv.map((j) => A.map((row) => row[j])), Crref = piv.map((j) => R.map((row) => row[j]));
    const rrefTrap = M.rankOf(C.concat(Crref)) > C.length;
    return { surface: 'm' + m + 'n' + n + 'r' + r, points: 9,
      prompt: 'A = ' + matH(A) + ' is row equivalent to ' + matH(R) + '. Find bases for Col A and Nul A, and state their dimensions.',
      triage: { q: 'Where do Col A basis vectors come from?', a: 'The pivot columns of the ORIGINAL A. Nul A: solve Ax = 0 in parametric form; one vector per free variable.' },
      steps: [{ kind: 'basis', label: 'Basis for Col A', answer: C, n: m, traps: rrefTrap ? [{ id: 'col_rref', value: Crref }] : [] },
        { kind: 'basis', label: 'Basis for Nul A', answer: N, n },
        exprStep({ label: 'dim Col A (rank)', answer: piv.length }), exprStep({ label: 'dim Nul A', answer: N.length, traps: [{ id: 'free_basic', value: piv.length }] })],
      solution: eq('Pivot columns: ' + piv.map((j) => 'a' + (j + 1)).join(', ') + ' → Col A basis = {' + C.map(vH).join(', ') + '}', 'Nul A basis = {' + N.map(vH).join(', ') + '}', 'rank ' + piv.length + ' + nullity ' + N.length + ' = ' + n + ' (number of columns)') };
  } });

  add({ id: 'math220.rank', topic: '4', name: 'Rank theorem & dimensions', weight: 1.0, cat: 'S', family: 'spaces', gen(rng) {
    const m = rng.int(3, 7), n = rng.int(3, 8), r = rng.int(1, Math.min(m, n));
    const s = rng.pick(['nul', 'row', 'lefteq', 'piv']);
    if (s === 'nul') return { surface: s, prompt: 'A is ' + m + ' × ' + n + ' with rank ' + r + '. What is dim Nul A?', steps: [exprStep({ label: 'dim Nul A', answer: n - r, traps: [{ id: 'free_basic', value: m - r }] })], solution: eq('rank + dim Nul = number of COLUMNS: ' + r + ' + dim Nul = ' + n + ' → <b>' + (n - r) + '</b>') };
    if (s === 'row') return { surface: s, prompt: 'A is ' + m + ' × ' + n + ' with a ' + (n - r) + '-dimensional null space. What is dim Row A?', steps: [exprStep({ label: 'dim Row A', answer: r, traps: [{ id: 'free_basic', value: m - (n - r) }] })], solution: eq('dim Row A = rank = n − dim Nul = ' + n + ' − ' + (n - r) + ' = <b>' + r + '</b>') };
    if (s === 'lefteq') { const mm = rng.int(4, 9), k = rng.int(2, mm - 1); return { surface: s, prompt: 'A ' + mm + ' × ' + mm + ' matrix has ' + k + ' pivot positions. How many free variables does Ax = 0 have, and is A invertible?', steps: [exprStep({ label: 'Free variables', answer: mm - k }), { kind: 'choice', label: 'Invertible?', options: ['Yes', 'No'], answer: 1 }], solution: eq(mm + ' − ' + k + ' = <b>' + (mm - k) + '</b> free variables → not invertible (needs ' + mm + ' pivots)') }; }
    return { surface: s, prompt: 'A is ' + m + ' × ' + n + ' and Col A is a ' + r + '-dimensional subspace of ℝ<sup>' + m + '</sup>. How many pivot columns does A have, and how many free variables does Ax = 0 have?', steps: [exprStep({ label: 'Pivot columns', answer: r }), exprStep({ label: 'Free variables', answer: n - r, traps: [{ id: 'free_basic', value: m - r }] })], solution: eq('Pivots = dim Col A = ' + r + '; free = n − rank = <b>' + (n - r) + '</b>') };
  } });

  // ---- Ch 5 ----
  function eig2(rng) {
    // A = P D P^-1 with integer P (det ±1) and integer eigenvalues
    let P; do { P = [[rng.int(-2, 3), rng.int(-2, 3)], [rng.int(-2, 3), rng.int(-2, 3)]]; } while (Math.abs(det(P)) !== 1);
    let l1 = rng.int(-3, 5), l2 = rng.int(-3, 5); if (l1 === l2) l2 = l1 + rng.pick([1, 2, 3]);
    const D = [[l1, 0], [0, l2]], A = mul(mul(P, D), inv(P));
    return { A, P, D, l: [l1, l2], v: [[P[0][0], P[1][0]], [P[0][1], P[1][1]]] };
  }
  M.math220_eig2 = eig2;
  add({ id: 'math220.eigen', topic: '5', name: 'Eigenvalues & eigenvectors', weight: 1.7, cat: 'L', family: 'eigen', gen(rng) {
    const s = rng.pick(['full', 'full', 'check', 'tri3']);
    if (s === 'tri3') { const d = [rng.int(-3, 4), rng.int(-3, 4), rng.int(-3, 4)]; const A = [[d[0], rng.int(-4, 4), rng.int(-4, 4)], [0, d[1], rng.int(-4, 4)], [0, 0, d[2]]]; return { surface: s, prompt: 'Find the eigenvalues (with repetition) of A = ' + matH(A) + '.', steps: [{ kind: 'set', label: 'Eigenvalues', answer: d }], solution: eq('Triangular → eigenvalues are the diagonal entries: <b>' + d.join(', ') + '</b>') }; }
    const E = eig2(rng);
    if (s === 'check') {
      const isEv = rng.chance(0.5); let v = isEv ? E.v[1] : [E.v[1][0] + 1, E.v[1][1]];
      for (let t = 1; !isEv && (M.parallel(v, E.v[0]) || M.parallel(v, E.v[1]) || (!v[0] && !v[1])); t++) v = [E.v[1][0] + t, E.v[1][1] + (t > 3 ? 1 : 0)];
      const Av = mv(E.A, v);
      return { surface: s, prompt: 'Is v = ' + vH(v) + ' an eigenvector of A = ' + matH(E.A) + '? If so, for which eigenvalue?',
        steps: [{ kind: 'choice', label: 'Eigenvector?', options: ['Yes', 'No — Av is not a multiple of v'], answer: isEv ? 0 : 1 }].concat(isEv ? [exprStep({ label: 'λ', answer: E.l[1] })] : []),
        solution: eq('Av = ' + vH(Av) + (isEv ? ' = ' + E.l[1] + '·v → eigenvalue <b>' + E.l[1] + '</b>' : ' — not a multiple of v → <b>not</b> an eigenvector')) };
    }
    return { surface: s, points: 9, prompt: 'Find the eigenvalues of A = ' + matH(E.A) + ' and an eigenvector for the larger eigenvalue.',
      triage: { q: 'Steps?', a: 'det(A − λI) = 0 → λ values; then solve (A − λI)x = 0 for each.' },
      steps: [{ kind: 'set', label: 'Eigenvalues', answer: E.l }, vecStep({ label: 'Eigenvector for λ = max', answer: E.v[E.l[0] > E.l[1] ? 0 : 1], parallel: true, traps: [{ id: 'eig_sign', value: E.v[E.l[0] > E.l[1] ? 1 : 0] }] })],
      solution: eq('det(A − λI) = λ² − ' + (E.l[0] + E.l[1]) + 'λ + ' + E.l[0] * E.l[1] + ' = (λ − ' + E.l[0] + ')(λ − ' + E.l[1] + ')', 'λ = ' + E.l.join(', '), 'λ = ' + Math.max(...E.l) + ': eigenvector ∝ <b>' + vH(E.v[E.l[0] > E.l[1] ? 0 : 1]) + '</b>') };
  } });

  add({ id: 'math220.charpoly', topic: '5', name: 'Characteristic polynomial', weight: 0.9, cat: 'S', family: 'eigen', gen(rng) {
    const A = [[rng.int(-4, 5), rng.int(-4, 5)], [rng.int(-4, 5), rng.int(-4, 5)]];
    const tr = A[0][0] + A[1][1], d = det(A);
    return { surface: '2x2', prompt: 'Find the characteristic polynomial det(A − tI) of A = ' + matH(A) + ' (use t for λ).', steps: [exprStep({ label: 'p(t)', answer: 't^2 - (' + tr + ')*t + (' + d + ')', vars: ['t'], display: 't² − ' + tr + 't + ' + d, traps: [{ id: 'eig_sign', value: 't^2 + (' + tr + ')*t + (' + d + ')' }] })],
      solution: eq('det [[' + A[0][0] + ' − t, ' + A[0][1] + '], [' + A[1][0] + ', ' + A[1][1] + ' − t]] = t² − (trace)t + det = <b>t² − (' + tr + ')t + (' + d + ')</b>') };
  } });

  add({ id: 'math220.diag', topic: '5', name: 'Diagonalization & A^k', weight: 1.6, cat: 'L', family: 'eigen', gen(rng) {
    const s = rng.pick(['pd', 'power', 'can']);
    if (s === 'can') {
      const C = [
        [[[2, 1], [0, 2]], false, 'One eigenvalue (2) with a 1-dimensional eigenspace → only one independent eigenvector.'],
        [[[3, 0], [0, 3]], true, 'Already diagonal.'],
        [[[1, 2], [0, 3]], true, 'Distinct eigenvalues 1, 3 → diagonalizable.'],
        [[[4, -1], [1, 2]], false, 'Characteristic polynomial (λ − 3)²; A − 3I has rank 1 → one eigenvector.'],
        [[[5, 0, 0], [0, 5, 0], [1, 0, 5]], false, 'λ = 5 triple, but eigenspace is 2-D.'],
        [[[2, 0, 0], [1, 3, 0], [4, 5, 6]], true, 'Three distinct eigenvalues 2, 3, 6.'],
      ];
      const c = C[rng.int(0, C.length - 1)];
      return { surface: 'can', prompt: 'Is A = ' + matH(c[0]) + ' diagonalizable?', steps: [{ kind: 'tf', answer: c[1], reason: c[2] }], solution: '<p><b>' + (c[1] ? 'Yes' : 'No') + '.</b> ' + c[2] + ' An n×n matrix is diagonalizable ⇔ it has n linearly independent eigenvectors.</p>' };
    }
    const E = eig2(rng);
    if (s === 'power') {
      const k = rng.int(2, 4);
      const Ak = mul(mul(E.P, [[Math.pow(E.l[0], k), 0], [0, Math.pow(E.l[1], k)]]), inv(E.P));
      return { surface: s, points: 8, prompt: 'A = PDP⁻¹ with P = ' + matH(E.P) + ' and D = ' + matH(E.D) + '. Compute A<sup>' + k + '</sup>.',
        steps: [{ kind: 'mat', label: 'A^' + k, answer: Ak, display: 'see solution', traps: [{ id: 'diag_order', value: mul(mul(inv(E.P), [[Math.pow(E.l[0], k), 0], [0, Math.pow(E.l[1], k)]]), E.P) }] }],
        solution: eq('A^k = P D^k P⁻¹, D^' + k + ' = ' + matH([[Math.pow(E.l[0], k), 0], [0, Math.pow(E.l[1], k)]]) + ', P⁻¹ = ' + matH(inv(E.P)), 'A^' + k + ' = ' + matH(Ak)) };
    }
    const lo = E.l[0] < E.l[1] ? 0 : 1, hi = 1 - lo;
    return { surface: s, points: 9, prompt: 'Diagonalize A = ' + matH(E.A) + ': find the eigenvalues (the diagonal of D) and an eigenvector for each (the columns of P).',
      steps: [{ kind: 'set', label: 'Eigenvalues (the diagonal of D)', answer: E.l }, vecStep({ label: 'Eigenvector for the SMALLER eigenvalue', answer: E.v[lo], parallel: true, traps: [{ id: 'diag_order', value: E.v[hi] }] }), vecStep({ label: 'Eigenvector for the LARGER eigenvalue', answer: E.v[hi], parallel: true, traps: [{ id: 'diag_order', value: E.v[lo] }] })],
      solution: eq('λ = ' + E.l.join(', ') + ';  P = ' + matH(E.P) + ',  D = ' + matH(E.D), 'Eigenvectors (any nonzero multiple): ' + vH(E.v[lo]) + ' for ' + E.l[lo] + ', ' + vH(E.v[hi]) + ' for ' + E.l[hi], 'Column j of P must pair with D_jj. Check: AP = PD') };
  } });

  // ---- Ch 6 ----
  add({ id: 'math220.ortho', topic: '6', name: 'Length, distance, orthogonality', weight: 0.8, cat: 'S', family: 'ortho', gen(rng) {
    const s = rng.pick(['dist', 'unit', 'orth']);
    if (s === 'orth') { const u = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]; const yes = rng.chance(0.5); let v = [u[1], -u[0], 0]; if (!yes || v.every((x) => !x)) v = [u[1] + 1, -u[0], rng.nz(-2, 2)]; const d = dot(u, v); return { surface: s, prompt: 'Are u = ' + vH(u) + ' and v = ' + vH(v) + ' orthogonal?', steps: [exprStep({ label: 'u · v', answer: d }), { kind: 'choice', label: 'Orthogonal?', options: ['Yes', 'No'], answer: d === 0 ? 0 : 1 }], solution: eq('u·v = ' + d + ' → ' + (d === 0 ? 'orthogonal' : 'not orthogonal')) }; }
    const [a, b, c] = rng.pick(PY);
    const u = [rng.int(-3, 3), rng.int(-3, 3)], dvec = [a * rng.sign(), b * rng.sign()], v = [u[0] + dvec[0], u[1] + dvec[1]];
    if (s === 'dist') return { surface: s, prompt: 'Find dist(u, v) for u = ' + vH(u) + ', v = ' + vH(v) + '.', steps: [exprStep({ label: 'dist', answer: c, traps: [] })], solution: eq('‖u − v‖ = √(' + a * a + ' + ' + b * b + ') = <b>' + c + '</b>') };
    return { surface: s, prompt: 'Find the unit vector in the direction of v = ' + vH(dvec) + '.', steps: [vecStep({ label: 'u', answer: dvec.map((x) => x / c) })], solution: eq('‖v‖ = ' + c + ' → <b>' + vH(dvec.map((x) => x / c)) + '</b>') };
  } });

  add({ id: 'math220.proj', topic: '6', name: 'Projection onto a line; distance to a line', weight: 1.0, cat: 'S', family: 'ortho', gen(rng) {
    let u, y; do { u = [rng.int(-3, 3), rng.int(-3, 3)]; y = [rng.int(-5, 6), rng.int(-5, 6)]; } while (!dot(u, u) || !dot(y, u));
    const k = dot(y, u) / dot(u, u), yh = u.map((x) => k * x), z = y.map((x, i) => x - yh[i]);
    const dist2 = dot(z, z);
    return { surface: 'line', prompt: 'Let y = ' + vH(y) + ' and u = ' + vH(u) + '. Find the orthogonal projection of y onto L = Span{u}, and the distance from y to L.',
      steps: [vecStep({ label: 'ŷ = proj_L y', answer: yh, display: vH(yh), traps: [{ id: 'proj_norm', value: u.map((x) => (dot(y, u) / Math.sqrt(dot(u, u))) * x) }] }), exprStep({ label: 'Distance', answer: Math.sqrt(dist2), display: rad(fr(dist2)) })],
      solution: eq('ŷ = (y·u / u·u)u = (' + dot(y, u) + '/' + dot(u, u) + ')' + vH(u) + ' = <b>' + vH(yh) + '</b>', 'z = y − ŷ = ' + vH(z) + ', distance = ‖z‖ = <b>' + rad(fr(dist2)) + '</b>') };
  } });

  add({ id: 'math220.projW', topic: '6', name: 'Projection onto a subspace (orthogonal basis)', weight: 1.3, cat: 'L', family: 'ortho', gen(rng) {
    // orthogonal u1, u2 in R3
    let u1, u2; do { u1 = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)]; const w = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)]; u2 = [u1[1] * w[2] - u1[2] * w[1], u1[2] * w[0] - u1[0] * w[2], u1[0] * w[1] - u1[1] * w[0]]; } while (!dot(u1, u1) || !dot(u2, u2) || Math.max(...u2.map(Math.abs)) > 6);
    const y = [rng.int(-4, 5), rng.int(-4, 5), rng.int(-4, 5)];
    const c1 = dot(y, u1) / dot(u1, u1), c2 = dot(y, u2) / dot(u2, u2);
    const yh = u1.map((x, i) => c1 * x + c2 * u2[i]), z = y.map((x, i) => x - yh[i]);
    return { surface: 'W', points: 8, prompt: 'u₁ = ' + vH(u1) + ' and u₂ = ' + vH(u2) + ' are orthogonal. Let W = Span{u₁, u₂} and y = ' + vH(y) + '. Write y = ŷ + z with ŷ in W and z in W⊥.',
      triage: { q: 'Can you use the shortcut formula here?', a: 'Yes — u₁ ⟂ u₂ (check u₁·u₂ = 0): ŷ = (y·u₁/u₁·u₁)u₁ + (y·u₂/u₂·u₂)u₂.' },
      steps: [vecStep({ label: 'ŷ', answer: yh, display: vH(yh) }), vecStep({ label: 'z', answer: z, display: vH(z) })],
      solution: eq('ŷ = (' + dot(y, u1) + '/' + dot(u1, u1) + ')u₁ + (' + dot(y, u2) + '/' + dot(u2, u2) + ')u₂ = <b>' + vH(yh) + '</b>', 'z = y − ŷ = <b>' + vH(z) + '</b> (check z·u₁ = z·u₂ = 0)') };
  } });

  add({ id: 'math220.gs', topic: '6', name: 'Gram–Schmidt', weight: 1.3, cat: 'L', family: 'ortho', gen(rng) {
    let x1, x2; do { x1 = [rng.int(-2, 2), rng.int(-2, 2), rng.int(-2, 2)]; x2 = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)]; } while (!dot(x1, x1) || M.rankOf([x1, x2]) < 2);
    const k = dot(x2, x1) / dot(x1, x1), v2 = x2.map((x, i) => x - k * x1[i]);
    const wrong = x2.map((x, i) => x - (dot(x2, x1) / Math.sqrt(dot(x1, x1))) * x1[i]);
    return { surface: 'gs2', points: 8, prompt: 'Apply Gram–Schmidt to x₁ = ' + vH(x1) + ', x₂ = ' + vH(x2) + ' to get an orthogonal basis {v₁, v₂} for Span{x₁, x₂}.',
      steps: [vecStep({ label: 'v₁', answer: x1, parallel: true }), vecStep({ label: 'v₂ (any nonzero multiple)', answer: v2, parallel: true, traps: [{ id: 'proj_norm', value: wrong }] })],
      solution: eq('v₁ = x₁', 'v₂ = x₂ − (x₂·v₁ / v₁·v₁)v₁ = ' + vH(x2) + ' − (' + dot(x2, x1) + '/' + dot(x1, x1) + ')' + vH(x1) + ' = <b>' + vH(v2) + '</b>', 'Check v₁·v₂ = 0. Normalize each for an orthonormal basis.') };
  } });

  add({ id: 'math220.lsq', topic: '6', name: 'Least squares (normal equations)', weight: 1.4, cat: 'L', family: 'ortho', gen(rng) {
    const s = rng.pick(['line', 'general']);
    let A, b;
    if (s === 'line') {
      const xs = rng.pick([[-1, 0, 1], [0, 1, 2], [-1, 0, 1, 2], [-2, -1, 1, 2], [0, 1, 2, 3]]);
      const b0 = rng.int(-2, 3), b1 = rng.int(-2, 2);
      const ys = xs.map((x, i) => b0 + b1 * x + [1, -1, 0, 1, -1][i % 5] * (rng.chance(0.7) ? 1 : 0));
      A = xs.map((x) => [1, x]); b = ys;
    } else {
      A = [[1, rng.int(-2, 2)], [rng.int(-2, 2), 1], [rng.int(-1, 1), rng.int(-1, 2)]]; if (!det(mul(T(A), A))) A[2] = [1, 1];
      b = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)];
    }
    const AtA = mul(T(A), A), Atb = mv(T(A), b), xh = mv(inv(AtA), Atb);
    return { surface: s, points: 9, prompt: (s === 'line' ? 'Find the least-squares line y = β₀ + β₁x for the points ' + A.map((r, i) => '(' + r[1] + ', ' + b[i] + ')').join(', ') + '. Use X = [1 x].' : 'Find a least-squares solution of Ax = b for A = ' + matH(A) + ', b = ' + colH(b) + '.'),
      triage: { q: 'Equation to solve?', a: 'Normal equations: AᵀA x̂ = Aᵀb.' },
      steps: [{ kind: 'mat', label: 'AᵀA', answer: AtA, traps: [{ id: 'normal_eq', value: mul(A, T(A)) }] }, vecStep({ label: 'Aᵀb', answer: Atb }), vecStep({ label: s === 'line' ? '(β₀, β₁)' : 'x̂', answer: xh, display: vH(xh) })],
      solution: eq('AᵀA = ' + matH(AtA) + ', Aᵀb = ' + vH(Atb), 'x̂ = (AᵀA)⁻¹Aᵀb = <b>' + vH(xh) + '</b>') };
  } });

  // ---- Ch 7 ----
  add({ id: 'math220.symm', topic: '7', name: 'Symmetric matrices & spectral decomposition', weight: 1.0, cat: 'L', family: 'eigen', gen(rng) {
    const [p, q, r] = rng.pick([[1, 1, null], [1, 2, null], [3, 4, 5], [2, 1, null]]);
    const n2v = p * p + q * q;
    let l1 = rng.int(-3, 6), l2 = rng.int(-3, 6); if (l1 === l2) l2 += 2;
    // A = l1 u1u1ᵀ + l2 u2u2ᵀ with u1 ∝ (p,q), u2 ∝ (−q,p)
    const A = [[(l1 * p * p + l2 * q * q) / n2v, ((l1 - l2) * p * q) / n2v], [((l1 - l2) * p * q) / n2v, (l1 * q * q + l2 * p * p) / n2v]];
    if (!A.flat().every((x) => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9)) return this.gen(rng);
    return { surface: 'spec', points: 8, prompt: 'A = ' + matH(A) + ' is symmetric. Find its eigenvalues and orthogonal eigenvectors (an orthogonal diagonalization A = PDPᵀ).',
      steps: [{ kind: 'set', label: 'Eigenvalues', answer: [l1, l2] }, vecStep({ label: 'Eigenvector for the ' + (l1 < l2 ? 'SMALLER' : 'LARGER') + ' eigenvalue', answer: [p, q], parallel: true }), vecStep({ label: 'Eigenvector for the ' + (l1 < l2 ? 'LARGER' : 'SMALLER') + ' eigenvalue', answer: [-q, p], parallel: true })],
      solution: eq('λ = ' + l1 + ', ' + l2 + '; u₁ ∝ ' + vH([p, q]) + ', u₂ ∝ ' + vH([-q, p]) + ' (automatically orthogonal: symmetric matrix, distinct λ)', 'P = [u₁/‖u₁‖  u₂/‖u₂‖], A = λ₁u₁u₁ᵀ + λ₂u₂u₂ᵀ (spectral decomposition)') };
  } });

  add({ id: 'math220.svd', topic: '7', name: 'Singular values', weight: 1.0, cat: 'S', family: 'eigen', gen(rng) {
    let A, AtA, ls;
    for (let t = 0; t < 200; t++) {
      A = rng.chance(0.5) ? [[rng.int(-3, 4), rng.int(-3, 4)], [rng.int(-3, 4), rng.int(-3, 4)]] : [[rng.int(-2, 3), rng.int(-2, 3)], [rng.int(-2, 3), rng.int(-2, 3)], [rng.int(-2, 3), rng.int(-2, 3)]];
      AtA = mul(T(A), A);
      const tr = AtA[0][0] + AtA[1][1], d = det(AtA), disc = tr * tr - 4 * d;
      const sq = Math.round(Math.sqrt(disc));
      if (disc >= 0 && sq * sq === disc && (tr + sq) % 2 === 0 && d >= 0 && tr > 0) { ls = [(tr + sq) / 2, (tr - sq) / 2]; break; }
    }
    if (!ls) { A = [[3, 0], [4, 5]]; AtA = mul(T(A), A); ls = [45, 5]; }
    const sig = ls.map((l) => Math.sqrt(l));
    return { surface: A.length + 'x2', prompt: 'Find the singular values of A = ' + matH(A) + '.',
      triage: { q: 'Recipe?', a: 'Eigenvalues λ of AᵀA, then σ = √λ (decreasing).' },
      steps: [{ kind: 'set', label: 'Eigenvalues of AᵀA', answer: ls }, { kind: 'set', label: 'Singular values', answer: sig, display: ls.map((l) => (Number.isInteger(Math.sqrt(l)) ? Math.sqrt(l) : '√' + l)).join(', '), traps: [{ id: 'sing_eig', value: ls }] }],
      solution: eq('AᵀA = ' + matH(AtA) + ', eigenvalues ' + ls.join(', '), 'σ = <b>' + ls.map((l) => (Number.isInteger(Math.sqrt(l)) ? Math.sqrt(l) : '√' + l)).join(', ') + '</b>') };
  } });

  // ---- Added: coordinates / change of basis (4.4, 4.7), quadratic forms (7.2), steady state (4.9/5.6), orthogonal complements (6.1) ----
  add({ id: 'math220.coords', topic: '4', name: 'Coordinates & change of basis', weight: 1.1, cat: 'S', family: 'spaces', gen(rng) {
    const s = rng.pick(['toB', 'toB', 'fromB', 'pchange']);
    const unim2 = () => { let P; do { P = [[rng.int(-3, 3), rng.int(-3, 3)], [rng.int(-3, 3), rng.int(-3, 3)]]; } while (Math.abs(det(P)) !== 1); return P; };
    const cols = (P) => T(P);
    if (s === 'pchange') {
      let B, C; do { B = unim2(); C = unim2(); } while (JSON.stringify(B) === JSON.stringify(C));
      const Pc = mul(inv(C), B), Pt = mul(inv(B), C);
      return { surface: s, points: 8, prompt: 'B = {b₁, b₂} with b₁ = ' + vH(cols(B)[0]) + ', b₂ = ' + vH(cols(B)[1]) + ' and C = {c₁, c₂} with c₁ = ' + vH(cols(C)[0]) + ', c₂ = ' + vH(cols(C)[1]) + ' are bases of ℝ². Find the change-of-coordinates matrix P with [x]<sub>C</sub> = P [x]<sub>B</sub>.',
        triage: { q: 'Method?', a: 'Row reduce [c₁ c₂ | b₁ b₂] → [I | P]. Equivalently P = C⁻¹B (columns of P are [bⱼ]_C).' },
        steps: [{ kind: 'mat', label: 'P (B → C)', answer: Pc, display: 'see solution', traps: [{ id: 'coord_dir', value: Pt }] }],
        solution: eq('Row reduce [c₁ c₂ | b₁ b₂] ~ [I | P]', 'P = ' + matH(Pc) + '   (column j = [bⱼ]<sub>C</sub>; the reverse direction is P⁻¹ = ' + matH(Pt) + ')') };
    }
    const n = s === 'toB' ? rng.pick([2, 2, 3]) : 2;
    const PB = n === 2 ? unim2() : unimod(rng, 3, 4);
    let c; do { c = Array.from({ length: n }, () => rng.int(-4, 4)); } while (c.every((x) => x === 0));
    const x = mv(PB, c), bs = cols(PB);
    const bl = bs.map((b, i) => 'b' + ['₁', '₂', '₃'][i] + ' = ' + vH(b)).join(', ');
    if (s === 'fromB') return { surface: s, prompt: bl + ' form a basis B of ℝ<sup>' + n + '</sup>, and [x]<sub>B</sub> = ' + vH(c) + '. Find x.', steps: [vecStep({ label: 'x', answer: x, traps: [{ id: 'coord_dir', value: mv(inv(PB), c) }] })],
      solution: eq('x = c₁b₁ + … = P<sub>B</sub>[x]<sub>B</sub> = ' + matH(PB) + colH(c) + ' = <b>' + vH(x) + '</b>') };
    return { surface: s + n, points: 7, prompt: bl + ' form a basis B of ℝ<sup>' + n + '</sup>. Find the B-coordinate vector [x]<sub>B</sub> of x = ' + vH(x) + '.', triage: { q: 'Equation?', a: 'Solve x = c₁b₁ + c₂b₂ (+ …), i.e. row reduce [b₁ … | x]. The weights are the coordinates, in order.' },
      steps: [vecStep({ label: '[x]_B', answer: c, traps: [{ id: 'coord_dir', value: mv(PB, x) }] })],
      solution: eq('Row reduce [b₁ … | x] ~ [I | c]', '[x]<sub>B</sub> = <b>' + vH(c) + '</b>  (check: ' + vH(c) + ' weights give x)') };
  } });

  const QCLS = ['positive definite', 'negative definite', 'indefinite', 'positive semidefinite but not positive definite', 'negative semidefinite but not negative definite'];
  add({ id: 'math220.quad', topic: '7', name: 'Quadratic forms: matrix & classification', weight: 1.1, cat: 'S', family: 'eigen', gen(rng) {
    const s = rng.pick(['cross', 'cross', 'classify', 'eig']);
    if (s === 'cross') {
      const n = rng.pick([2, 3]); const sub = ['₁', '₂', '₃'];
      const diag = Array.from({ length: n }, () => rng.int(-4, 5)), off = []; const pairs = n === 2 ? [[0, 1]] : [[0, 1], [0, 2], [1, 2]];
      pairs.forEach(() => off.push(rng.int(-6, 6)));
      if (off.every((o) => o === 0)) off[0] = rng.nz(-6, 6);
      const terms = diag.map((d, i) => [d, 'x' + sub[i] + '²']).concat(pairs.map((p, k) => [off[k], 'x' + sub[p[0]] + 'x' + sub[p[1]]]));
      const poly = terms.filter((t) => t[0]).map((t, i) => { const a = Math.abs(t[0]); return (i === 0 ? (t[0] < 0 ? '−' : '') : (t[0] < 0 ? ' − ' : ' + ')) + (a === 1 ? '' : a) + t[1]; }).join('');
      const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? diag[i] : 0)));
      const Afull = A.map((r) => r.slice());
      pairs.forEach((p, k) => { A[p[0]][p[1]] = off[k] / 2; A[p[1]][p[0]] = off[k] / 2; Afull[p[0]][p[1]] = off[k]; Afull[p[1]][p[0]] = off[k]; });
      return { surface: s + n, points: 7, prompt: 'Find the symmetric matrix A of the quadratic form Q(x) = ' + poly + ', so that Q(x) = xᵀAx.',
        triage: { q: 'Where do cross terms go?', a: 'Diagonal entries = coefficients of xᵢ². A cross term c·xᵢxⱼ is split evenly: aᵢⱼ = aⱼᵢ = c/2.' },
        steps: [{ kind: 'mat', label: 'A (symmetric)', answer: A, traps: [{ id: 'quad_cross', value: Afull }] }],
        solution: eq('A = ' + matH(A), 'Diagonal = coefficients of the squares; each cross-term coefficient is halved and placed in both symmetric positions.') };
    }
    const cls = (l1, l2) => { const lo = Math.min(l1, l2), hi = Math.max(l1, l2); return lo > 0 ? 0 : hi < 0 ? 1 : lo < 0 && hi > 0 ? 2 : lo === 0 ? 3 : 4; };
    if (s === 'classify') {
      let a, b, d; do { a = rng.int(-3, 4); b = rng.int(-3, 3); d = rng.int(-3, 4); } while (!a && !b && !d);
      const A = [[a, b], [b, d]], dt = a * d - b * b, tr = a + d;
      const ans = dt < 0 ? 2 : dt > 0 ? (tr > 0 ? 0 : 1) : (tr > 0 ? 3 : 4);
      const dg = a > 0 && d > 0 ? 0 : a < 0 && d < 0 ? 1 : 2;
      return { surface: s, points: 7, prompt: 'Classify the quadratic form Q(x) = xᵀAx for A = ' + matH(A) + '. (Hint: use the sign of det A and of the trace; no need for exact eigenvalues.)',
        steps: [exprStep({ label: 'det A', answer: dt }), { kind: 'choice', label: 'Q is', options: QCLS, answer: ans, traps: [{ id: 'quad_diag', value: dg }] }],
        solution: eq('det A = ' + dt + ', trace = ' + tr, 'Eigenvalues have product ' + dt + ' and sum ' + tr + ' → <b>' + QCLS[ans] + '</b>') };
    }
    let A = [[1, 2], [2, 1]], l = [3, -1];
    for (let t = 0; t < 500; t++) {
      const [p, q] = rng.pick([[1, 1], [1, 2], [2, 1]]), n2 = p * p + q * q, l1 = rng.int(-3, 4), l2 = rng.int(-3, 4); if (l1 === l2) continue;
      const Ax = [[(l1 * p * p + l2 * q * q) / n2, ((l1 - l2) * p * q) / n2], [((l1 - l2) * p * q) / n2, (l1 * q * q + l2 * p * p) / n2]];
      if (Ax.flat().every((x) => Math.abs(x - Math.round(x)) < 1e-9)) { A = Ax.map((r) => r.map(clean)); l = [l1, l2]; break; }
    }
    const ans = cls(l[0], l[1]);
    return { surface: s, points: 8, prompt: 'A = ' + matH(A) + ' is symmetric. Find its eigenvalues and classify Q(x) = xᵀAx.',
      steps: [{ kind: 'set', label: 'Eigenvalues', answer: l }, { kind: 'choice', label: 'Q is', options: QCLS, answer: ans, traps: [{ id: 'quad_diag', value: Math.max(l[0], l[1]) > 0 ? 0 : 1 }] }],
      solution: eq('det(A − λI) = 0 → λ = ' + l.join(', '), 'Signs of ALL eigenvalues decide: <b>' + QCLS[ans] + '</b>') };
  } });

  add({ id: 'math220.steady', topic: '5', name: 'Steady-state vector of a stochastic matrix', weight: 1.0, cat: 'S', family: 'apps', gen(rng) {
    const s = rng.pick(['2x2', '3x3']);
    let P, q, Pdisp;
    if (s === '2x2') {
      const a = rng.int(1, 4), b = rng.int(1, 4), t = (k) => String(k / 10);
      P = [[1 - a / 10, b / 10], [a / 10, 1 - b / 10]]; Pdisp = [[t(10 - a), t(b)], [t(a), t(10 - b)]]; q = [b, a];
    } else {
      const w12 = rng.int(1, 2), w13 = rng.int(1, 2), w23 = rng.int(1, 2), off = [w12 + w13, w12 + w23, w13 + w23];
      q = off.map((o) => rng.int(Math.max(o, 2), o + 3));
      const W = [[q[0] - off[0], w12, w13], [w12, q[1] - off[1], w23], [w13, w23, q[2] - off[2]]];
      P = W.map((r) => r.map((x, j) => x / q[j])); Pdisp = P;
    }
    const tot = q.reduce((x, y) => x + y, 0), st = q.map((x) => x / tot);
    return { surface: s, points: 8, prompt: 'P = ' + matH(Pdisp) + ' is a stochastic matrix (each column sums to 1). Find the steady-state vector q: Pq = q with entries summing to 1.',
      triage: { q: 'Setup?', a: 'Solve (P − I)q = 0, then scale the solution so its entries add to 1.' },
      steps: [vecStep({ label: 'q', answer: st, display: vH(st), traps: [{ id: 'steady_norm', value: q }] })],
      solution: eq('(P − I)q = 0 → q ∝ ' + vH(q), 'Entries sum to ' + tot + ' → q = (1/' + tot + ')' + vH(q) + ' = <b>' + vH(st) + '</b>', 'Check: Pq = q') };
  } });

  add({ id: 'math220.perp', topic: '6', name: 'Orthogonal complements & the four subspaces', weight: 1.1, cat: 'C', family: 'ortho', gen(rng) {
    const s = rng.pick(['dims', 'perpid', 'perpid', 'basisperp']);
    if (s === 'dims') {
      const m = rng.int(3, 6); let n = rng.int(3, 6); if (n === m) n++; const r = rng.int(1, Math.min(m, n) - 1);
      return { surface: s, prompt: 'A is <b>' + m + ' × ' + n + '</b> with rank <b>' + r + '</b>. Find dim Nul A, dim Nul Aᵀ, and dim (Row A)<sup>⊥</sup>.',
        steps: [exprStep({ label: 'dim Nul A', answer: n - r, traps: [{ id: 'fourspace_swap', value: m - r }] }), exprStep({ label: 'dim Nul Aᵀ', answer: m - r, traps: [{ id: 'fourspace_swap', value: n - r }] }), exprStep({ label: 'dim (Row A)⊥', answer: n - r, traps: [{ id: 'fourspace_swap', value: r }] })],
        solution: eq('Nul A ⊂ ℝ' + n + ': ' + n + ' − ' + r + ' = ' + (n - r), 'Nul Aᵀ ⊂ ℝ' + m + ': ' + m + ' − ' + r + ' = ' + (m - r), '(Row A)⊥ = Nul A, so dim = ' + (n - r) + '  (dim W + dim W⊥ = ' + n + ')') };
    }
    if (s === 'perpid') {
      const opts = ['Nul A', 'Col A', 'Nul Aᵀ', 'Row A'];
      const Q = [['(Row A)<sup>⊥</sup>', 0, 2], ['(Col A)<sup>⊥</sup>', 2, 0], ['(Nul A)<sup>⊥</sup>', 3, 1], ['(Nul Aᵀ)<sup>⊥</sup>', 1, 3]];
      const q = rng.pick(Q);
      return { surface: s + q[1], prompt: 'For any m × n matrix A, which of the four fundamental subspaces equals ' + q[0] + '?', steps: [{ kind: 'choice', options: opts, answer: q[1], traps: [{ id: 'fourspace_swap', value: q[2] }] }],
        solution: '<p>(Row A)⊥ = Nul A and (Col A)⊥ = Nul Aᵀ; taking ⊥ again: (Nul A)⊥ = Row A, (Nul Aᵀ)⊥ = Col A. Answer: <b>' + opts[q[1]] + '</b>.</p>' };
    }
    const n = rng.pick([3, 3, 4]), k = n === 3 ? rng.int(1, 2) : 2; let W;
    do { W = Array.from({ length: k }, () => Array.from({ length: n }, () => rng.int(-3, 3))); } while (M.rankOf(W) < k);
    const Nb = nullBasis(W);
    return { surface: s + n + k, points: 7, prompt: 'Let W = Span{' + W.map(vH).join(', ') + '} ⊂ ℝ<sup>' + n + '</sup>. Find a basis for W<sup>⊥</sup>.',
      triage: { q: 'Idea?', a: 'x is in W⊥ ⇔ x is orthogonal to every spanning vector: solve Wx = 0 where the rows of W are the spanning vectors.' },
      steps: [{ kind: 'basis', label: 'Basis for W⊥', answer: Nb, n, traps: [{ id: 'perp_confuse', value: W }] }],
      solution: eq('Solve ' + matH(W) + 'x = 0', 'W⊥ = Nul of that matrix: basis {' + Nb.map(vH).join(', ') + '}', 'dim W⊥ = ' + n + ' − ' + k + ' = ' + (n - k)) };
  } });

  // ---- Validity of statements (exam staple) ----
  const TF = [
    ['1', 'A consistent system of linear equations always has exactly one solution.', false, 'It can have infinitely many (free variables).'],
    ['1', 'The solution set of a homogeneous system always contains the trivial solution.', true, 'A·0 = 0.'],
    ['1', 'Any set of two vectors in ℝ³ is linearly independent.', false, '{v, 2v} is dependent.'],
    ['1', 'The columns of a 6×5 matrix are linearly independent if the matrix has 5 pivot positions.', true, 'A pivot in every column ⇔ no free variables.'],
    ['1', 'If a set in ℝⁿ contains more than n vectors, it is linearly dependent.', true, 'More columns than rows forces a free variable.'],
    ['1', 'If A is m×n and its columns span ℝᵐ, then Ax = b is consistent for every b.', true, 'Span = ℝᵐ ⇔ pivot in every row.'],
    ['1', 'Two matrices are row equivalent if they have the same number of rows.', false, 'Row equivalent means one can be obtained from the other by row operations.'],
    ['1', 'If x is a nontrivial solution of Ax = 0, then every entry of x is nonzero.', false, 'Nontrivial means at least one nonzero entry.'],
    ['1', 'The equation Ax = b is homogeneous if the zero vector is a solution.', true, 'A·0 = b forces b = 0.'],
    ['1', 'A linear transformation T: ℝⁿ → ℝᵐ is one-to-one if and only if Ax = 0 has only the trivial solution.', true, 'Standard criterion (1.9).'],
    ['1', 'If T: ℝ³ → ℝ² is linear, T can be one-to-one.', false, '3 columns, at most 2 pivots → a free variable.'],
    ['1', 'Every linear transformation T: ℝⁿ → ℝᵐ is a matrix transformation.', true, 'T(x) = Ax with A = [T(e₁) … T(eₙ)].'],
    ['1', 'The reduced echelon form of a matrix is unique.', true, 'Theorem 1 (uniqueness of RREF).'],
    ['1', 'If the augmented matrix has a row [0 … 0 | b] with b ≠ 0, the system is inconsistent.', true, 'That row says 0 = b.'],
    ['2', 'If A and B are n×n, then AB = BA.', false, 'Matrix multiplication is not commutative in general.'],
    ['2', '(AB)ᵀ = AᵀBᵀ.', false, '(AB)ᵀ = BᵀAᵀ.'],
    ['2', 'If A and B are invertible n×n matrices, then (AB)⁻¹ = A⁻¹B⁻¹.', false, '(AB)⁻¹ = B⁻¹A⁻¹.'],
    ['2', 'If A is invertible, then Ax = b has a unique solution for each b.', true, 'x = A⁻¹b.'],
    ['2', 'If AB = AC and A is invertible, then B = C.', true, 'Multiply on the left by A⁻¹.'],
    ['2', 'A square matrix with two identical columns is invertible.', false, 'Columns dependent → not invertible.'],
    ['2', 'If the columns of an n×n matrix A span ℝⁿ, then A is invertible.', true, 'Invertible Matrix Theorem.'],
    ['2', 'If Ax = 0 has a nontrivial solution, then A (n×n) has fewer than n pivots.', true, 'A free variable exists.'],
    ['3', 'det(A + B) = det A + det B.', false, 'Try A = B = I (2×2): det(2I) = 4 ≠ 2.'],
    ['3', 'det(AB) = (det A)(det B).', true, 'Multiplicative property.'],
    ['3', 'If two rows of A are interchanged, det A is unchanged.', false, 'A swap changes the sign.'],
    ['3', 'A square matrix is invertible if and only if det A ≠ 0.', true, 'Theorem 4 (3.2).'],
    ['3', 'det(Aᵀ) = −det A.', false, 'det(Aᵀ) = det A.'],
    ['3', 'The determinant of a triangular matrix is the product of its diagonal entries.', true, 'Expand repeatedly along the first column.'],
    ['4', 'The null space of an m×n matrix is a subspace of ℝᵐ.', false, 'Nul A ⊆ ℝⁿ (x has n entries).'],
    ['4', 'The column space of an m×n matrix is a subspace of ℝᵐ.', true, 'Columns have m entries.'],
    ['4', 'The pivot columns of the RREF of A form a basis for Col A.', false, 'Use the pivot columns of A itself.'],
    ['4', 'A basis is a spanning set that is as large as possible.', false, 'A basis is a spanning set that is as SMALL as possible (and a maximal independent set).'],
    ['4', 'If dim V = p, any p linearly independent vectors in V form a basis.', true, 'Basis Theorem.'],
    ['4', 'dim Nul A equals the number of free variables in Ax = 0.', true, 'One basis vector per free variable.'],
    ['4', 'Row operations preserve the linear dependence relations among the columns of A.', true, 'That is why pivot columns of A form a basis of Col A.'],
    ['5', 'If Ax = λx for some vector x, then λ is an eigenvalue of A.', false, 'x must be NONZERO (A·0 = λ·0 for every λ).'],
    ['5', 'A matrix A is invertible if and only if 0 is not an eigenvalue of A.', true, 'λ = 0 ⇔ Ax = 0 has a nontrivial solution.'],
    ['5', 'The eigenvalues of a triangular matrix are its diagonal entries.', true, 'det(A − λI) is the product of (aᵢᵢ − λ).'],
    ['5', 'Every n×n matrix has n distinct eigenvalues.', false, 'Eigenvalues can repeat (e.g. I).'],
    ['5', 'An n×n matrix with n distinct eigenvalues is diagonalizable.', true, 'Distinct eigenvalues give independent eigenvectors.'],
    ['5', 'A diagonalizable matrix must be invertible.', false, '[[0,0],[0,1]] is diagonal but singular.'],
    ['5', 'If A is diagonalizable, then A has n linearly independent eigenvectors.', true, 'Diagonalization Theorem.'],
    ['5', 'Eigenvectors corresponding to distinct eigenvalues are linearly independent.', true, 'Theorem 2 (5.1).'],
    ['6', 'If ‖u + v‖² = ‖u‖² + ‖v‖², then u and v are orthogonal.', true, 'Pythagorean Theorem: forces u·v = 0.'],
    ['6', 'For any vector y and subspace W, y − proj_W y is orthogonal to W.', true, 'Orthogonal Decomposition Theorem.'],
    ['6', 'An orthogonal set of nonzero vectors is linearly independent.', true, 'Theorem 4 (6.2).'],
    ['6', 'If the columns of an m×n matrix U are orthonormal, then UUᵀx = x for all x.', false, 'UᵀU = I, but UUᵀ is the projection onto Col U (equals I only if m = n).'],
    ['6', 'A least-squares solution of Ax = b satisfies AᵀAx̂ = Aᵀb.', true, 'The normal equations.'],
    ['6', 'The Gram–Schmidt process produces an orthogonal basis from any basis.', true, 'It subtracts projections step by step.'],
    ['7', 'Every symmetric matrix is orthogonally diagonalizable.', true, 'Spectral Theorem.'],
    ['7', 'Eigenvectors of a symmetric matrix for distinct eigenvalues are orthogonal.', true, 'Theorem 1 (7.1).'],
    ['7', 'The singular values of A are the eigenvalues of A.', false, 'They are square roots of the eigenvalues of AᵀA.'],
    ['4', 'If B is a basis for ℝⁿ, every x in ℝⁿ has exactly one coordinate vector [x]_B.', true, 'Unique Representation Theorem.'],
    ['4', 'The change-of-coordinates matrix P_B (columns = the basis vectors) is always invertible.', true, 'Its columns are a basis, so it is a square matrix with independent columns.'],
    ['6', 'If W is a subspace of ℝⁿ, then dim W + dim W⊥ = n.', true, 'Orthogonal decomposition ℝⁿ = W ⊕ W⊥.'],
    ['6', 'For any matrix A, (Col A)⊥ = Nul Aᵀ.', true, 'x ⟂ every column of A ⇔ Aᵀx = 0.'],
    ['7', 'If A is symmetric, then xᵀAx > 0 for all x ≠ 0 if and only if all eigenvalues of A are positive.', true, 'Theorem 5 (7.2).'],
    ['7', 'A symmetric matrix with all diagonal entries positive is positive definite.', false, 'A = [[1,2],[2,1]] has eigenvalue −1 (det = −3 < 0).'],
    ['7', 'A symmetric 2×2 matrix with det A < 0 gives an indefinite quadratic form.', true, 'det < 0 means the eigenvalues have opposite signs.'],
    ['5', 'If P is a stochastic matrix (each column sums to 1), then 1 is an eigenvalue of P.', true, 'Pᵀ·(1,…,1) = (1,…,1), and P and Pᵀ have the same eigenvalues.'],
    ['7', 'Singular values are always nonnegative.', true, 'σ = √λ with λ ≥ 0 since AᵀA is positive semidefinite.'],
  ];
  add({ id: 'math220.tf', topic: 'TF', name: 'Validity of statements', weight: 2.0, cat: 'C', family: 'concept', gen(rng) {
    const i = rng.int(0, TF.length - 1), t = TF[i];
    const trapId = /one-to-one|T: ℝ³/.test(t[1]) ? 'onto_11' : /^\(AB\)ᵀ|\(AB\)⁻¹/.test(t[1]) ? 'transpose_order' : /interchanged/.test(t[1]) ? 'det_rowop' : /pivot columns of the RREF/.test(t[1]) ? 'col_rref' : null;
    return { surface: 'tf' + i, source: 'Validity-of-statements format (syllabus objectives)', prompt: 'True or false (always)? Give a reason or a counterexample.<br><b>' + t[1] + '</b>',
      steps: [{ kind: 'tf', answer: t[2], reason: t[3], traps: trapId ? [{ id: trapId, value: !t[2] }] : [] }],
      solution: '<p><b>' + (t[2] ? 'True' : 'False') + '.</b> ' + t[3] + '</p>' };
  } });

  M.registerPack({
    id: 'math220', code: 'MATH 220', title: 'Matrices', exam: '2026-12-16T10:10:00', place: 'see LionPATH',
    hue: 90, calculator: false, exact: true,
    format: 'Comprehensive 1.1–7.4, 110 min, 25% of grade. No calculator, notes or formula sheet. Exact arithmetic; many True/False "validity of statements" questions; work shown.',
    blueprint: { C: 0.3, S: 0.3, L: 0.4 },
    boss: { n: 10, min: 45 },
    topics: { 1: 'Ch 1 · Systems & linear transformations', 2: 'Ch 2 · Matrix algebra', 3: 'Ch 3 · Determinants', 4: 'Ch 4 · Vector spaces', 5: 'Ch 5 · Eigen & diagonalization', 6: 'Ch 6 · Orthogonality & least squares', 7: 'Ch 7 · Symmetric matrices & SVD', TF: 'Validity of statements' },
    gauntlets: [
      { name: 'Determinant Doubles', kcs: ['math220.detprops', 'math220.detprops', 'math220.det', 'math220.tf'] },
      { name: 'Span or Spill', kcs: ['math220.span', 'math220.indep', 'math220.onto', 'math220.rank'] },
      { name: 'Shadow Play', kcs: ['math220.proj', 'math220.projW', 'math220.gs'] },
    ],
    misconceptions, kcs,
  });

  M.canonChecks = (M.canonChecks || []).concat([function (M, check, near, findItem) {
    let it = findItem('math220.gj', (i) => i.source === 'Midterm 1 Q1');
    check('M220 MT1 Q1 found', !!it);
    if (it) check('MT1 Q1 x = (−2, −1, 2)', M.vecClose(it.steps[0].answer, [-2, -1, 2], 1e-12));
    it = findItem('math220.pvf', (i) => i.source === 'Midterm 1 Q10');
    if (it) { const B = it.steps.find((s) => s.kind === 'basis'); check('MT1 Q10 Nul basis spans {(3,1,0), (−2,0,1)}', M.rankOf(B.answer) === 2 && M.rankOf(B.answer.concat([[3, 1, 0], [-2, 0, 1]])) === 2); check('MT1 Q10 is a plane', it.steps[it.steps.length - 1].answer === 2); }
    it = findItem('math220.population', (i) => i.source === 'Midterm 1 Q12');
    if (it) check('MT1 Q12 next year = (117, 48, 25)', M.vecClose(it.steps[0].answer, [117, 48, 25], 1e-9), JSON.stringify(it.steps[0].answer));
    it = findItem('math220.interp', (i) => i.source === 'Midterm 1 Q2');
    if (it) check('MT1 Q2 y = −x²/2 + 6x − 4', M.vecClose(it.steps[0].answer, [-0.5, 6, -4], 1e-12));
    // structural checks: eigen decomposition consistency
    for (let s = 0; s < 200; s++) {
      const E = M.math220_eig2(M.makeRng(s + 1));
      E.v.forEach((v, k) => { const Av = [E.A[0][0] * v[0] + E.A[0][1] * v[1], E.A[1][0] * v[0] + E.A[1][1] * v[1]]; check('M220 eig A v = λ v seed ' + s, Math.abs(Av[0] - E.l[k] * v[0]) < 1e-9 && Math.abs(Av[1] - E.l[k] * v[1]) < 1e-9); });
    }
  }]);
})(typeof window !== 'undefined' ? window : globalThis);
