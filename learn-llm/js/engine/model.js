/* 豆LLM の順伝播。model/net.py と1対1で対応する。
   1トークンずつ進め、過去の K と V を取っておく (KV キャッシュ) 書き方を基本にしている。 */
(function (M) {
  "use strict";
  const EPS = 1e-6;
  const MATS = ["q", "k", "v", "o", "up", "down"];

  /** out[j] += Σ x[i] * W[i,j]  (行ベクトル × 行列) */
  function vecMat(x, W, n, m, out) {
    for (let i = 0; i < n; i++) {
      const a = x[i];
      if (a === 0) continue;
      const r = i * m;
      for (let j = 0; j < m; j++) out[j] += a * W[r + j];
    }
  }
  function norm(x, g, d, out) {
    let s = 0;
    for (let i = 0; i < d; i++) s += x[i] * x[i];
    const r = 1 / Math.sqrt(s / d + EPS);
    for (let i = 0; i < d; i++) out[i] = x[i] * r * g[i];
  }

  class TinyLM {
    /** cfg: {vocab, ctx, d, layers, heads} / w: {wte, wpe, nf, blocks:[{n1,q,k,v,o,n2,up,down}]} */
    constructor(cfg, w) {
      this.cfg = cfg;
      this.w = w;
      const d = cfg.d;
      this.h = new Float32Array(d);
      this.buf = { q: new Float32Array(d), k: new Float32Array(d), v: new Float32Array(d), a: new Float32Array(d), u: new Float32Array(4 * d) };
    }
    get params() {
      const { wte, wpe, nf, blocks } = this.w;
      return wte.length + wpe.length + nf.length + blocks.reduce((s, b) => s + Object.values(b).reduce((t, a) => t + a.length, 0), 0);
    }
    newCache() {
      const { layers, ctx, d } = this.cfg;
      return { n: 0, k: Array.from({ length: layers }, () => new Float32Array(ctx * d)), v: Array.from({ length: layers }, () => new Float32Array(ctx * d)) };
    }
    /** 残差の流れ x から、次のトークンの得点 (logits) を出す */
    unembed(x) {
      const { d, vocab } = this.cfg, { wte, nf } = this.w, h = this.h, out = new Float32Array(vocab);
      norm(x, nf, d, h);
      for (let t = 0; t < vocab; t++) {
        let s = 0;
        const r = t * d;
        for (let i = 0; i < d; i++) s += h[i] * wte[r + i];
        out[t] = s;
      }
      return out;
    }
    /** トークンを1つ読み込む。
        opt.off    : 止める部品の集合。"0.3"=1層目の4番目の頭、"mlp0"、"att0"
        opt.record : {att, resid, mlp} を渡すと、注意の重み、各層のあとの x、MLP の中間の値を書きためる
        opt.quiet  : 真なら得点の計算を省く (途中の位置では要らないため) */
    step(cache, id, opt = {}) {
      const { d, layers, heads, ctx } = this.cfg, { w, buf, h } = this, dh = d / heads, pos = cache.n;
      if (pos >= ctx) throw new Error("文脈の長さを超えました");
      const off = opt.off, rec = opt.record, scale = 1 / Math.sqrt(dh);
      const x = new Float32Array(d);
      for (let i = 0; i < d; i++) x[i] = w.wte[id * d + i] + w.wpe[pos * d + i];
      if (rec) (rec.resid[0] ??= []).push(x.slice());
      for (let l = 0; l < layers; l++) {
        const b = w.blocks[l], K = cache.k[l], V = cache.v[l], { q, k, v, a, u } = buf;
        norm(x, b.n1, d, h);
        q.fill(0); k.fill(0); v.fill(0); a.fill(0);
        vecMat(h, b.q, d, d, q); vecMat(h, b.k, d, d, k); vecMat(h, b.v, d, d, v);
        K.set(k, pos * d); V.set(v, pos * d);
        for (let e = 0; e < heads; e++) {
          const c = e * dh, s = new Float32Array(pos + 1);
          let mx = -Infinity;
          for (let j = 0; j <= pos; j++) {
            let t = 0;
            const r = j * d + c;
            for (let i = 0; i < dh; i++) t += q[c + i] * K[r + i];
            s[j] = t * scale;
            if (s[j] > mx) mx = s[j];
          }
          let z = 0;
          for (let j = 0; j <= pos; j++) z += s[j] = Math.exp(s[j] - mx);
          for (let j = 0; j <= pos; j++) s[j] /= z;
          if (rec) ((rec.att[l] ??= [])[e] ??= []).push(s);
          if (off && (off.has(l + "." + e) || off.has("att" + l))) continue;
          for (let j = 0; j <= pos; j++) {
            const p = s[j], r = j * d + c;
            for (let i = 0; i < dh; i++) a[c + i] += p * V[r + i];
          }
        }
        vecMat(a, b.o, d, d, x);
        if (!(off && off.has("mlp" + l))) {
          norm(x, b.n2, d, h);
          u.fill(0);
          vecMat(h, b.up, d, 4 * d, u);
          for (let i = 0; i < u.length; i++) if (u[i] < 0) u[i] = 0;
          if (rec) (rec.mlp[l] ??= []).push(u.slice());
          vecMat(u, b.down, 4 * d, d, x);
        }
        if (rec) (rec.resid[l + 1] ??= []).push(x.slice());
      }
      cache.n++;
      return opt.quiet ? null : this.unembed(x);
    }
    /** トークン列をまとめて読む。最後の位置の得点と、求めに応じて中身の記録を返す。
        opt.inspect: 真なら att[層][頭][位置][見た先]、resid[層のあと][位置][次元]、mlp[層][位置][中間の番号] も返す
        opt.all: 真ならすべての位置の得点を返す */
    run(ids, opt) { const g = this.running(ids, opt); let x; while (!(x = g.next()).done); return x.value; }
    /** run と同じ計算を、1トークン読むたびに手を止めながら行う生成器。M.slowly の中で yield* で使う */
    *running(ids, opt = {}) {
      const cache = this.newCache(), record = opt.inspect ? { att: [], resid: [], mlp: [] } : null, all = opt.all ? [] : null;
      let logits = null;
      for (let i = 0; i < ids.length; i++) {
        logits = this.step(cache, ids[i], { off: opt.off, record, quiet: !(i === ids.length - 1 || all) });
        if (all) all.push(logits);
        yield;
      }
      return { logits, all, cache, att: record?.att, resid: record?.resid, mlp: record?.mlp };
    }
    /** 続きを1トークンずつ作る。{id, probs, logits} を順に返す生成器 */
    *generate(ids, { max = 60, sampler = M.greedy, stop = null, off } = {}) {
      const { cache, logits: first } = this.run(ids, { off });
      let logits = first;
      for (let i = 0; i < max && cache.n < this.cfg.ctx; i++) {
        const pick = sampler(logits);
        yield { ...pick, logits };
        if (pick.id === stop || cache.n >= this.cfg.ctx) return;
        logits = this.step(cache, pick.id, { off });
      }
    }
    /** ids の各位置で「次」を当てたときの損失 (−log 確率)。mask が 0 の位置は飛ばす */
    losses(ids, opt) { const g = this.lossing(ids, opt); let x; while (!(x = g.next()).done); return x.value; }
    *lossing(ids, opt = {}) {
      const { all } = yield* this.running(ids.slice(0, -1), { all: true, off: opt.off });
      return all.map((lg, i) => -M.logSoftmaxAt(lg, ids[i + 1]));
    }
    clone() {
      const { wte, wpe, nf, blocks } = this.w;
      return new TinyLM(this.cfg, { wte: wte.slice(), wpe: wpe.slice(), nf: nf.slice(), blocks: blocks.map((b) => Object.fromEntries(Object.entries(b).map(([k, a]) => [k, a.slice()]))) });
    }
    /** 重みを bits ビットに丸めた写しを作る。行ごとに最大値でそろえる対称な量子化 */
    quantized(bits) {
      const { d } = this.cfg, top = 2 ** (bits - 1) - 1;
      let size = 0;
      const q = (W, m) => {
        const out = new Float32Array(W.length);
        for (let r = 0; r < W.length; r += m) {
          let mx = 0;
          for (let j = 0; j < m; j++) mx = Math.max(mx, Math.abs(W[r + j]));
          const s = mx / top || 1;
          for (let j = 0; j < m; j++) out[r + j] = Math.round(W[r + j] / s) * s;
        }
        size += (W.length * bits) / 8 + (W.length / m) * 4;
        return out;
      };
      const { wte, wpe, nf, blocks } = this.w;
      const m = new TinyLM(this.cfg, { wte: q(wte, d), wpe: q(wpe, d), nf, blocks: blocks.map((b) => ({ n1: b.n1, n2: b.n2, q: q(b.q, d), k: q(b.k, d), v: q(b.v, d), o: q(b.o, d), up: q(b.up, 4 * d), down: q(b.down, d) })) });
      m.bytes = size + (nf.length * (1 + 2 * blocks.length)) * 4;
      return m;
    }
    /** 差分 (LoRA) を scale 倍して足した写しを作る。ids があれば、その一片の座標も直す。元の重みは変えない */
    withLora(lora, scale = 1) {
      const { d } = this.cfg, r = lora.r;
      const blocks = this.w.blocks.map((b, l) => {
        const nb = { ...b };
        for (const name of MATS) {
          const { a, b: B } = lora.blocks[l][name], n = a.length / r, m = B.length / r, W = b[name].slice();
          for (let i = 0; i < n; i++) for (let k = 0; k < r; k++) {
            const c = a[i * r + k] * scale;
            for (let j = 0; j < m; j++) W[i * m + j] += c * B[k * m + j];
          }
          nb[name] = W;
        }
        return nb;
      });
      const wte = lora.ids ? this.w.wte.slice() : this.w.wte;
      lora.ids?.forEach((id, k) => { for (let j = 0; j < d; j++) wte[id * d + j] += scale * lora.rows[k * d + j]; });
      return new TinyLM(this.cfg, { ...this.w, wte, blocks });
    }
  }

  /** 書き出した重み (8ビット、行ごとの倍率つき) を読み戻す */
  function unpack(pack) {
    const bin = atob(pack.b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    let at = 0;
    const f32 = (n) => { const a = new Float32Array(bytes.buffer.slice(at, at + 4 * n)); at += 4 * n; return a; };
    const mat = (rows, cols) => {
      const s = f32(rows), out = new Float32Array(rows * cols);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out[r * cols + c] = ((bytes[at++] << 24) >> 24) * s[r];
      at = (at + 3) & ~3;
      return out;
    };
    const { vocab, ctx, d, layers, r } = pack.cfg;
    if (r) {
      const io = { q: [d, d], k: [d, d], v: [d, d], o: [d, d], up: [d, 4 * d], down: [4 * d, d] };
      const blocks = Array.from({ length: layers }, () => Object.fromEntries(MATS.map((n) => [n, { a: mat(io[n][0], r), b: mat(r, io[n][1]) }])));
      return pack.ids ? { r, blocks, ids: pack.ids, rows: mat(pack.ids.length, d) } : { r, blocks };
    }
    const wte = mat(vocab, d), wpe = mat(ctx, d), nf = f32(d);
    const blocks = Array.from({ length: layers }, () => ({ n1: f32(d), q: mat(d, d), k: mat(d, d), v: mat(d, d), o: mat(d, d), n2: f32(d), up: mat(d, 4 * d), down: mat(4 * d, d) }));
    return new TinyLM(pack.cfg, { wte, wpe, nf, blocks });
  }

  M.TinyLM = TinyLM;
  M.unpack = unpack;
})((globalThis.Mame ??= {}));
