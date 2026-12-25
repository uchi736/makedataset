/* BPE トークナイザ。model/bpe.py と同じ結果になる。
   Tokenizer : 学習済みの語彙と結合規則で文章を切る
   BpeTrainer: 文章から結合規則を1つずつ学ぶ (トークンの章の実験で使う) */
(function (M) {
  "use strict";
  const SPECIAL = /(〔[^〕]*〕)/;
  const PIECE = /[^。、「」]+|[。、「」]/gu;

  class Tokenizer {
    constructor({ vocab, merges }) {
      this.vocab = vocab;
      this.merges = merges;
      this.id = new Map(vocab.map((t, i) => [t, i]));
      this.rank = new Map(merges.map(([a, b], i) => [a + "\u0000" + b, i]));
      this.unk = this.id.get("〔未知〕");
      this.bos = this.id.get("〔始〕");
      this.eos = this.id.get("〔終〕");
      this.cache = new Map();
    }
    /** 句読点をまたがない1かたまりを切る */
    piece(text) {
      let sym = Array.from(text);
      while (sym.length > 1) {
        let best = Infinity, at = -1;
        for (let i = 0; i + 1 < sym.length; i++) {
          const r = this.rank.get(sym[i] + "\u0000" + sym[i + 1]);
          if (r !== undefined && r < best) { best = r; at = i; }
        }
        if (at < 0) break;
        sym = joinPair(sym, sym[at], sym[at + 1]);
      }
      return sym;
    }
    /** 文章 → 文字列のままのトークンの並び (語彙にない字もそのまま残す) */
    split(text) {
      const out = [];
      for (const part of text.split(SPECIAL)) {
        if (!part) continue;
        if (SPECIAL.test(part) && this.id.has(part)) { out.push(part); continue; }
        for (const p of part.match(PIECE) || []) {
          if (!this.cache.has(p)) this.cache.set(p, this.piece(p));
          out.push(...this.cache.get(p));
        }
      }
      return out;
    }
    encode(text) { return this.split(text).map((t) => this.id.get(t) ?? this.unk); }
    decode(ids) { return ids.map((i) => this.vocab[i]).join(""); }
    /** 語彙にない字の一覧 */
    unknown(text) { return [...new Set(this.split(text).filter((t) => !this.id.has(t)))]; }
  }

  function joinPair(sym, a, b) {
    const out = [];
    for (let i = 0; i < sym.length; i++) {
      if (i + 1 < sym.length && sym[i] === a && sym[i + 1] === b) { out.push(a + b); i++; }
      else out.push(sym[i]);
    }
    return out;
  }

  /** 文章そのものから BPE を学ぶ。1回の step で、いちばん多い隣り合わせを1つにまとめる。 */
  class BpeTrainer {
    constructor(text) {
      this.lines = text.split(/\n+/).filter(Boolean).map((l) => Array.from(l));
      this.vocab = [...new Set(this.lines.flat())];
      this.merges = [];
    }
    /** 隣り合う組を多い順に返す */
    pairs() {
      const n = new Map();
      for (const l of this.lines) for (let i = 0; i + 1 < l.length; i++) {
        const k = l[i] + "\u0000" + l[i + 1];
        n.set(k, (n.get(k) || 0) + 1);
      }
      return [...n].map(([k, c]) => { const [a, b] = k.split("\u0000"); return { a, b, n: c }; })
        .sort((x, y) => y.n - x.n || (x.a + x.b < y.a + y.b ? -1 : 1));
    }
    step(pair) {
      const p = pair || this.pairs()[0];
      if (!p || p.n < 2) return null;
      this.lines = this.lines.map((l) => joinPair(l, p.a, p.b));
      this.merges.push([p.a, p.b]);
      if (!this.vocab.includes(p.a + p.b)) this.vocab.push(p.a + p.b);
      return p;
    }
    get tokens() { return this.lines.reduce((s, l) => s + l.length, 0); }
  }

  M.Tokenizer = Tokenizer;
  M.BpeTrainer = BpeTrainer;
})((globalThis.Mame ??= {}));
