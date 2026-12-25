/* 得点 (logits) から確率を作り、1つ選ぶ。 */
(function (M) {
  "use strict";
  /** 種を決めると毎回同じ列になる乱数 (mulberry32) */
  M.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  /** 温度 temp で割ってから、合計1の確率にする */
  M.softmax = (z, temp = 1) => {
    let mx = -Infinity, s = 0;
    for (const v of z) if (v > mx) mx = v;
    const p = new Float64Array(z.length);
    for (let i = 0; i < z.length; i++) s += p[i] = Math.exp((z[i] - mx) / temp);
    for (let i = 0; i < p.length; i++) p[i] /= s;
    return p;
  };
  M.logSoftmaxAt = (z, i) => {
    let mx = -Infinity, s = 0;
    for (const v of z) if (v > mx) mx = v;
    for (const v of z) s += Math.exp(v - mx);
    return z[i] - mx - Math.log(s);
  };
  /** 確率の高い順に n 個: [{id, p}] */
  M.top = (p, n = 8) => Array.from(p, (v, id) => ({ id, p: v })).sort((a, b) => b.p - a.p).slice(0, n);
  M.argmax = (z) => { let b = 0; for (let i = 1; i < z.length; i++) if (z[i] > z[b]) b = i; return b; };
  /** 上位 k 個、または確率の合計が topP に届くまでの候補だけを残し、合計1に直す */
  M.filter = (p, { topK = 0, topP = 1 } = {}) => {
    const order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]), out = new Float64Array(p.length);
    let sum = 0, n = 0;
    for (const i of order) {
      if ((topK && n >= topK) || (n > 0 && sum >= topP)) break;
      out[i] = p[i]; sum += p[i]; n++;
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
  };
  M.draw = (p, r) => { let s = 0; for (let i = 0; i < p.length; i++) { s += p[i]; if (r < s) return i; } return M.argmax(p); };
  M.greedy = (logits) => { const probs = M.softmax(logits); return { id: M.argmax(logits), probs }; };
  /** 温度などの設定から「選び方」を作る。temp が 0 なら必ずいちばん高いものを選ぶ */
  M.sampler = ({ temp = 1, topK = 0, topP = 1, rng = Math.random } = {}) => (logits) => {
    if (temp <= 0) return M.greedy(logits);
    const probs = M.filter(M.softmax(logits, temp), { topK, topP });
    return { id: M.draw(probs, rng()), probs };
  };
})((globalThis.Mame ??= {}));
