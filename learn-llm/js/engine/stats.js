/* 数の表を縮める道具。主成分、低ランク近似。 */
(function (M) {
  "use strict";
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
