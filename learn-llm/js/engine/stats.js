/* 測るための道具。割合の誤差、くり返しの成功率、主成分、低ランク近似。 */
(function (M) {
  "use strict";
  /** 正答率の95%信頼区間 (Wilson)。k 問正解 / n 問 */
  M.wilson = (k, n, z = 1.96) => {
    if (!n) return [0, 1];
    const p = k / n, c = 1 + (z * z) / n, m = p + (z * z) / (2 * n), s = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
    return [Math.max(0, (m - s) / c), Math.min(1, (m + s) / c)];
  };
  /** n 回中 k 回以上成功する確率 */
  M.binomAtLeast = (n, k, p) => {
    let sum = 0, c = (1 - p) ** n;
    if (p >= 1) return 1;
    for (let i = 0; i <= n; i++) { if (i >= k) sum += c; c *= ((n - i) / (i + 1)) * (p / (1 - p)); }
    return Math.min(1, sum);
  };
  /** 対応のある差の検定: 食い違った問いだけを見る符号検定の両側 p 値 */
  M.signTest = (win, lose) => {
    const n = win + lose;
    return n ? Math.min(1, 2 * M.binomAtLeast(n, Math.max(win, lose), 0.5)) : 1;
  };
  /** 主成分を k 本求める (べき乗法)。rows: 同じ長さの配列の並び。返り値は {mean, axes, project} */
  M.pca = (rows, k = 2, seed = 1) => {
    const n = rows.length, d = rows[0].length, mean = new Float64Array(d), r = M.rng(seed);
    for (const x of rows) for (let i = 0; i < d; i++) mean[i] += x[i] / n;
    const X = rows.map((x) => Float64Array.from(x, (v, i) => v - mean[i])), axes = [], vars = [];
    for (let a = 0; a < k; a++) {
      let u = Float64Array.from({ length: d }, () => r() - 0.5), lam = 0;
      for (let it = 0; it < 200; it++) {
        const v = new Float64Array(d);
        for (const x of X) { let s = 0; for (let i = 0; i < d; i++) s += x[i] * u[i]; for (let i = 0; i < d; i++) v[i] += s * x[i]; }
        for (const b of axes) { let s = 0; for (let i = 0; i < d; i++) s += v[i] * b[i]; for (let i = 0; i < d; i++) v[i] -= s * b[i]; }
        lam = Math.sqrt(v.reduce((s, z) => s + z * z, 0));
        if (!lam) break;
        u = v.map((z) => z / lam);
      }
      axes.push(u); vars.push(lam / n);
    }
    return { mean, axes, vars, project: (x) => axes.map((u) => { let s = 0; for (let i = 0; i < d; i++) s += (x[i] - mean[i]) * u[i]; return s; }) };
  };
  /** 行列 A(n×m) を、大きい順に r 本の「縦×横」の積で表す。返り値は {u, s, v} の並び */
  M.lowRank = (A, n, m, r, seed = 1) => {
    const R = Float64Array.from(A), rnd = M.rng(seed), out = [];
    for (let c = 0; c < r; c++) {
      let v = Float64Array.from({ length: m }, () => rnd() - 0.5), u, s = 0;
      for (let it = 0; it < 60; it++) {
        u = new Float64Array(n);
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) u[i] += R[i * m + j] * v[j];
        const nu = Math.hypot(...u) || 1;
        u = u.map((x) => x / nu);
        v = new Float64Array(m);
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) v[j] += R[i * m + j] * u[i];
        s = Math.hypot(...v);
        if (!s) break;
        v = v.map((x) => x / s);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) R[i * m + j] -= s * u[i] * v[j];
      out.push({ u, s, v });
      if (!s) break;
    }
    return out;
  };
})((globalThis.Mame ??= {}));
