/* ブラウザの中で豆LLM を学習させる。逆伝播と Adam をそのまま書いたもの。
   式は model/net.py の loss_fn を手で微分した形で、tests/ で数値微分と突き合わせている。 */
(function (M) {
  "use strict";
  const EPS = 1e-6;

  /** out(n×p) += A(n×m) B(m×p) */
  function mul(A, B, n, m, p, out) {
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const a = A[i * m + k];
      if (a === 0) continue;
      const r = k * p, o = i * p;
      for (let j = 0; j < p; j++) out[o + j] += a * B[r + j];
    }
  }
  /** out(m×p) += Aᵀ(m×n) G(n×p) */
  function mulTa(A, G, n, m, p, out) {
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      const a = A[i * m + k];
      if (a === 0) continue;
      const r = i * p, o = k * p;
      for (let j = 0; j < p; j++) out[o + j] += a * G[r + j];
    }
  }
  /** out(n×m) += G(n×p) Bᵀ(p×m) */
  function mulTb(G, B, n, m, p, out) {
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
      let s = 0;
      const r = i * p, b = k * p;
      for (let j = 0; j < p; j++) s += G[r + j] * B[b + j];
      out[i * m + k] += s;
    }
  }
  function normF(x, g, T, d) {
    const y = new Float32Array(T * d), r = new Float32Array(T);
    for (let t = 0; t < T; t++) {
      let s = 0;
      for (let i = 0; i < d; i++) s += x[t * d + i] ** 2;
      r[t] = Math.sqrt(s / d + EPS);
      for (let i = 0; i < d; i++) y[t * d + i] = (x[t * d + i] / r[t]) * g[i];
    }
    return { y, r };
  }
  function normB(x, g, r, G, T, d, dg, dx) {
    for (let t = 0; t < T; t++) {
      let s = 0;
      const o = t * d;
      for (let i = 0; i < d; i++) { dg[i] += (G[o + i] * x[o + i]) / r[t]; s += g[i] * G[o + i] * x[o + i]; }
      s /= d * r[t] ** 3;
      for (let i = 0; i < d; i++) dx[o + i] += (g[i] * G[o + i]) / r[t] - x[o + i] * s;
    }
  }

  const each = (w, f) => { f(w.wte, "wte"); f(w.wpe, "wpe"); f(w.nf, "nf"); w.blocks.forEach((b, l) => { for (const k in b) f(b[k], l + "." + k); }); };

  /** 1つの列について損失を計算し、勾配を g に足し込む。ids は T+1 個、mask は「当てる側」の印 */
  function backprop(cfg, w, ids, mask, g) {
    const { d, layers, heads, vocab } = cfg, T = ids.length - 1, dh = d / heads, sc = 1 / Math.sqrt(dh);
    let x = new Float32Array(T * d);
    for (let t = 0; t < T; t++) for (let i = 0; i < d; i++) x[t * d + i] = w.wte[ids[t] * d + i] + w.wpe[t * d + i];
    const tape = [];
    for (let l = 0; l < layers; l++) {
      const b = w.blocks[l], c = { x0: x };
      const n1 = normF(x, b.n1, T, d);
      c.h1 = n1.y; c.r1 = n1.r;
      c.q = new Float32Array(T * d); c.k = new Float32Array(T * d); c.v = new Float32Array(T * d);
      mul(c.h1, b.q, T, d, d, c.q); mul(c.h1, b.k, T, d, d, c.k); mul(c.h1, b.v, T, d, d, c.v);
      c.w = new Float32Array(heads * T * T); c.a = new Float32Array(T * d);
      for (let e = 0; e < heads; e++) for (let t = 0; t < T; t++) {
        const o = (e * T + t) * T, q0 = t * d + e * dh;
        let mx = -Infinity, z = 0;
        for (let j = 0; j <= t; j++) {
          let s = 0;
          const k0 = j * d + e * dh;
          for (let i = 0; i < dh; i++) s += c.q[q0 + i] * c.k[k0 + i];
          s *= sc; c.w[o + j] = s;
          if (s > mx) mx = s;
        }
        for (let j = 0; j <= t; j++) z += c.w[o + j] = Math.exp(c.w[o + j] - mx);
        for (let j = 0; j <= t; j++) {
          const p = (c.w[o + j] /= z), v0 = j * d + e * dh;
          for (let i = 0; i < dh; i++) c.a[q0 + i] += p * c.v[v0 + i];
        }
      }
      c.x1 = x.slice();
      mul(c.a, b.o, T, d, d, c.x1);
      const n2 = normF(c.x1, b.n2, T, d);
      c.h2 = n2.y; c.r2 = n2.r;
      c.u = new Float32Array(T * 4 * d);
      mul(c.h2, b.up, T, d, 4 * d, c.u);
      for (let i = 0; i < c.u.length; i++) if (c.u[i] < 0) c.u[i] = 0;
      x = c.x1.slice();
      mul(c.u, b.down, T, 4 * d, d, x);
      tape.push(c);
    }
    // 出力と損失
    const nf = normF(x, w.nf, T, d), dh0 = new Float32Array(T * d), z = new Float32Array(vocab);
    let loss = 0, n = 0;
    for (let t = 0; t < T; t++) if (mask[t + 1]) n++;
    if (!n) return 0;
    for (let t = 0; t < T; t++) {
      if (!mask[t + 1]) continue;
      let mx = -Infinity, s = 0;
      for (let v = 0; v < vocab; v++) {
        let a = 0;
        for (let i = 0; i < d; i++) a += nf.y[t * d + i] * w.wte[v * d + i];
        z[v] = a;
        if (a > mx) mx = a;
      }
      for (let v = 0; v < vocab; v++) s += z[v] = Math.exp(z[v] - mx);
      const y = ids[t + 1];
      loss -= Math.log(z[y] / s);
      for (let v = 0; v < vocab; v++) {
        const e = (z[v] / s - (v === y ? 1 : 0)) / n;
        if (e > -1e-7 && e < 1e-7) continue;
        for (let i = 0; i < d; i++) { dh0[t * d + i] += e * w.wte[v * d + i]; g.wte[v * d + i] += e * nf.y[t * d + i]; }
      }
    }
    // 逆向きにたどる
    let dx = new Float32Array(T * d);
    normB(x, w.nf, nf.r, dh0, T, d, g.nf, dx);
    for (let l = layers - 1; l >= 0; l--) {
      const b = w.blocks[l], gb = g.blocks[l], c = tape[l];
      const du = new Float32Array(T * 4 * d), dh2 = new Float32Array(T * d);
      mulTa(c.u, dx, T, 4 * d, d, gb.down);
      mulTb(dx, b.down, T, 4 * d, d, du);
      for (let i = 0; i < du.length; i++) if (c.u[i] <= 0) du[i] = 0;
      mulTa(c.h2, du, T, d, 4 * d, gb.up);
      mulTb(du, b.up, T, d, 4 * d, dh2);
      const dx1 = dx.slice();
      normB(c.x1, b.n2, c.r2, dh2, T, d, gb.n2, dx1);
      const da = new Float32Array(T * d), dq = new Float32Array(T * d), dk = new Float32Array(T * d), dv = new Float32Array(T * d);
      mulTa(c.a, dx1, T, d, d, gb.o);
      mulTb(dx1, b.o, T, d, d, da);
      const dw = new Float32Array(T);
      for (let e = 0; e < heads; e++) for (let t = 0; t < T; t++) {
        const o = (e * T + t) * T, q0 = t * d + e * dh;
        let m = 0;
        for (let j = 0; j <= t; j++) {
          let s = 0;
          const v0 = j * d + e * dh, p = c.w[o + j];
          for (let i = 0; i < dh; i++) { s += da[q0 + i] * c.v[v0 + i]; dv[v0 + i] += p * da[q0 + i]; }
          dw[j] = s; m += p * s;
        }
        for (let j = 0; j <= t; j++) {
          const ds = c.w[o + j] * (dw[j] - m) * sc, k0 = j * d + e * dh;
          if (ds === 0) continue;
          for (let i = 0; i < dh; i++) { dq[q0 + i] += ds * c.k[k0 + i]; dk[k0 + i] += ds * c.q[q0 + i]; }
        }
      }
      const dh1 = new Float32Array(T * d);
      for (const [G, name] of [[dq, "q"], [dk, "k"], [dv, "v"]]) { mulTa(c.h1, G, T, d, d, gb[name]); mulTb(G, b[name], T, d, d, dh1); }
      dx = dx1;
      normB(c.x0, b.n1, c.r1, dh1, T, d, gb.n1, dx);
    }
    for (let t = 0; t < T; t++) for (let i = 0; i < d; i++) { g.wte[ids[t] * d + i] += dx[t * d + i]; g.wpe[t * d + i] += dx[t * d + i]; }
    return loss / n;
  }

  const zeros = (cfg) => {
    const { vocab, ctx, d, layers } = cfg, z = (n) => new Float32Array(n);
    return { wte: z(vocab * d), wpe: z(ctx * d), nf: z(d), blocks: Array.from({ length: layers }, () => ({ n1: z(d), q: z(d * d), k: z(d * d), v: z(d * d), o: z(d * d), n2: z(d), up: z(4 * d * d), down: z(4 * d * d) })) };
  };

  /** まっさらな (でたらめな重みの) モデルを作る */
  M.freshModel = (cfg, seed = 1) => {
    const r = M.rng(seed), w = zeros(cfg), out = 0.02 / Math.sqrt(2 * cfg.layers);
    const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    each(w, (a, name) => { const s = /\.(o|down)$/.test(name) ? out : 0.02; for (let i = 0; i < a.length; i++) a[i] = /n[12f]$/.test(name) ? 1 : gauss() * s; });
    return new M.TinyLM(cfg, w);
  };

  /** Adam で重みを少しずつ直す。model の重みをその場で書き換える。
      一度に進めるなら step(batch)。画面を止めたくないときは、例ごとに add() し、間で M.frame() を待ってから apply() する。
      only(名前) を渡すと、真を返した重みだけを動かす。名前は "wte" "wpe" "nf" "0.q" "2.up" など */
  class Trainer {
    constructor(model, { lr = 3e-3, b1 = 0.9, b2 = 0.99, clip = 1, only = null } = {}) {
      Object.assign(this, { model, lr, b1, b2, clip, only, t: 0, n: 0, sum: 0, g: zeros(model.cfg), m: zeros(model.cfg), s: zeros(model.cfg) });
    }
    /** 例を1つ読み、直す向き (勾配) をためる。その例の損失を返す */
    add({ ids, mask }) {
      if (!this.n) { each(this.g, (a) => a.fill(0)); this.sum = 0; }
      const loss = backprop(this.model.cfg, this.model.w, ids, mask || ids.map(() => 1), this.g);
      this.n++; this.sum += loss;
      return loss;
    }
    /** ためた向きの平均に沿って、重みを1回だけ直す。平均の損失を返す */
    apply(lr = this.lr) {
      const { model, g, m, s, b1, b2, only, n } = this;
      let n2 = 0;
      each(g, (a) => { for (let i = 0; i < a.length; i++) { a[i] /= n; n2 += a[i] * a[i]; } });
      const c = Math.min(1, this.clip / (Math.sqrt(n2) + 1e-9));
      this.t++; this.n = 0;
      const k1 = 1 - b1 ** this.t, k2 = 1 - b2 ** this.t, W = flat(model.w), G = flat(g), A = flat(m), S = flat(s);
      for (const name in W) {
        if (only && !only(name)) continue;
        const w = W[name], gr = G[name], a = A[name], v = S[name];
        for (let i = 0; i < w.length; i++) {
          const e = gr[i] * c;
          a[i] = b1 * a[i] + (1 - b1) * e;
          v[i] = b2 * v[i] + (1 - b2) * e * e;
          w[i] -= (lr * (a[i] / k1)) / (Math.sqrt(v[i] / k2) + 1e-8);
        }
      }
      return this.sum / n;
    }
    /** batch: [{ids, mask?}]。平均の損失を返す */
    step(batch, lr = this.lr) {
      for (const e of batch) this.add(e);
      return this.apply(lr);
    }
    /** step と同じ計算を、画面を止めずに進める。signal が中止になったら null を返す */
    async run(batch, { lr = this.lr, signal } = {}) {
      let at = performance.now();
      for (const e of batch) {
        this.add(e);
        if (performance.now() - at > 24) { await M.frame(); at = performance.now(); if (signal?.aborted) { this.n = 0; return null; } }
      }
      return this.apply(lr);
    }
  }
  const flat = (w) => { const o = {}; each(w, (a, k) => (o[k] = a)); return o; };

  M.Trainer = Trainer;
  M.backprop = backprop;
  M.zeroGrads = zeros;
  M.flatWeights = flat;
})((globalThis.Mame ??= {}));
