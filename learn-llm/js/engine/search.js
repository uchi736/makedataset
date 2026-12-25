/* 資料さがし (RAG の章で使う)。文書の分割、語句の一致 (BM25)、並びの近さ (余弦)。 */
(function (M) {
  "use strict";
  /** 日本語は空白で切れないので、2文字ずつずらして「語」とみなす。1文字だけの語も拾えるよう1文字も足す */
  M.grams = (text) => {
    const s = Array.from(text.replace(/[\s。、「」・()\uFF08\uFF09]/g, "")), out = [...s];
    for (let i = 0; i + 1 < s.length; i++) out.push(s[i] + s[i + 1]);
    return out;
  };
  /** size 文字ごとに、overlap 文字を重ねて分割する */
  M.chunk = (text, size, overlap = 0) => {
    const s = Array.from(text), out = [], step = Math.max(1, size - overlap);
    for (let i = 0; i < s.length; i += step) {
      out.push({ at: i, text: s.slice(i, i + size).join("") });
      if (i + size >= s.length) break;
    }
    return out;
  };
  /** 語句の一致で探す BM25。珍しい語が合うほど、短い文書ほど点が高い */
  class Bm25 {
    constructor(docs, { k1 = 1.2, b = 0.75, words = M.grams } = {}) {
      Object.assign(this, { docs, k1, b, words });
      this.tf = docs.map((d) => { const m = new Map(); for (const w of words(d)) m.set(w, (m.get(w) || 0) + 1); return m; });
      this.len = this.tf.map((m) => [...m.values()].reduce((a, c) => a + c, 0));
      this.avg = this.len.reduce((a, c) => a + c, 0) / (docs.length || 1);
      this.df = new Map();
      for (const m of this.tf) for (const w of m.keys()) this.df.set(w, (this.df.get(w) || 0) + 1);
    }
    idf(w) { const n = this.df.get(w) || 0; return Math.log(1 + (this.docs.length - n + 0.5) / (n + 0.5)); }
    /** [{i, score, hits}] を点の高い順に返す */
    search(q) {
      const qs = [...new Set(this.words(q))];
      return this.docs.map((_, i) => {
        let score = 0;
        const hits = [];
        for (const w of qs) {
          const f = this.tf[i].get(w);
          if (!f) continue;
          score += (this.idf(w) * f * (this.k1 + 1)) / (f + this.k1 * (1 - this.b + (this.b * this.len[i]) / this.avg));
          hits.push(w);
        }
        return { i, score, hits };
      }).sort((x, y) => y.score - x.score || x.i - y.i);
    }
  }
  M.Bm25 = Bm25;
  /** 埋め込みで探す。トークンごとの座標の合計を、長さ1にそろえたものを文の座標にする (model/finder.py で訓練したもの)。
      const f = await M.finder(); f.embed(文) / f.index(文の並び).search(問い) → [{i, score}] を近い順に */
  class Finder {
    constructor(pack) {
      const bin = atob(pack.b64), b = Uint8Array.from(bin, (c) => c.charCodeAt(0)), n = M.tok.vocab.length, d = pack.dim, s = new Float32Array(b.buffer.slice(0, 4 * n));
      Object.assign(this, { dim: d, params: pack.params, E: Float32Array.from({ length: n * d }, (_, i) => ((b[4 * n + i] << 24) >> 24) * s[(i / d) | 0]) });
    }
    embed(text) {
      const { dim: d, E } = this, v = new Float32Array(d);
      for (const t of M.tok.encode(text)) for (let i = 0; i < d; i++) v[i] += E[t * d + i];
      const n = Math.hypot(...v) || 1;
      return v.map((x) => x / n);
    }
    index(docs) {
      const at = docs.map((t) => this.embed(t));
      return { search: (q) => { const u = this.embed(q); return at.map((v, i) => ({ i, score: M.cosine(u, v) })).sort((x, y) => y.score - x.score || x.i - y.i); } };
    }
  }
  M.Finder = Finder;
  M.finder = () => M.load("data/finder.js").then(() => new Finder(M.data.finder));
  /** いくつかの順位表を1つにまとめる (RRF)。順位が上のものほど高い点をもらい、その合計で並べ直す */
  M.fuse = (lists, k = 60) => {
    const s = new Map();
    for (const l of lists) l.forEach(({ i }, r) => s.set(i, (s.get(i) || 0) + 1 / (k + r + 1)));
    return [...s].map(([i, score]) => ({ i, score })).sort((x, y) => y.score - x.score || x.i - y.i);
  };
  /** 2つの並びの向きの近さ。同じ向きなら1、直角なら0 */
  M.cosine = (a, b) => {
    let s = 0, x = 0, y = 0;
    for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; }
    return s / (Math.sqrt(x * y) || 1);
  };
})((globalThis.Mame ??= {}));
