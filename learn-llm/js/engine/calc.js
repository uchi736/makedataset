/* 足し算だけを学んだ小さなモデル (17章) の、問題づくりと採点。model/calc.py と同じ決まりで書く。
     答えだけ   347+586=933。
     途中も書く 347+586→7+6=13、4+8+1=13、3+5+1=9→933。   (下の桁から。くり上がりは最後の +1) */
(function (M) {
  "use strict";
  const VOCAB = ["〔始〕", "〔終〕", ..."0123456789", "+", "=", "→", "、", "。"], ID = new Map(VOCAB.map((t, i) => [t, i]));
  const C = (M.calc = {
    vocab: VOCAB,
    encode: (text) => Array.from(text, (c) => ID.get(c)),
    /** 問いの書き方。think が真なら、途中も書かせる形 */
    ask: (a, b, think) => `${a}+${b}${think ? "→" : "="}`,
    /** 正しい途中の式を、下の桁から順に並べる */
    steps(a, b) {
      const x = [...String(a)].reverse(), y = [...String(b)].reverse(), out = [];
      for (let i = 0, up = 0; i < Math.max(x.length, y.length); i++) {
        const t = [x[i] ?? "0", y[i] ?? "0", ...(up ? ["1"] : [])], s = t.reduce((n, v) => n + +v, 0);
        out.push(`${t.join("+")}=${s}`);
        up = s >= 10 ? 1 : 0;
      }
      return out;
    },
    /** くり上がりの回数 */
    carries: (a, b) => C.steps(a, b).filter((s) => +s.split("=")[1] >= 10).length,
    /** 学習に一度も出していない組かどうか */
    held: (a, b) => (a * 7919 + b * 104729) % 101 < 10,
    /** digits 桁どうしの足し算を n 問。学習に出していない組だけを使う (1桁は組が少ないので、区別しない) */
    problems(r, digits, n) {
      const lo = digits === 1 ? 0 : 10 ** (digits - 1), hi = 10 ** digits, out = [];
      while (out.length < n) {
        const a = lo + Math.floor(r() * (hi - lo)), b = lo + Math.floor(r() * (hi - lo));
        if (digits === 1 || C.held(a, b)) out.push([a, b]);
      }
      return out;
    },
    /** 解かせる。given に途中の式を渡すと、その続きから書く。
        返り値: {text: モデルが書いた文字, answer: 最後の答え (読み取れなければ null), ok, n: 書いた一片の数} */
    solve(model, a, b, { think = false, sampler = M.greedy, given = "" } = {}) {
      let text = "", n = 0;
      for (const { id } of model.generate([0, ...C.encode(C.ask(a, b, think) + given)], { max: 70, sampler, stop: 1 })) { if (id !== 1) { text += VOCAB[id]; n++; } }
      const m = (given + text).match(/(?:^|→)(\d+)。$/), answer = m ? +m[1] : null;
      return { text, answer, ok: answer === a + b, n };
    },
  });
})((globalThis.Mame ??= {}));
