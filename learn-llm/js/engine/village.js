/* 「豆の村」の問いと答え。model/corpus.py と同じ言い回しで作る (豆LLM は、学習で見た言い回しでないと答えられない)。 */
(function (M) {
  "use strict";
  const FORMS = {
    job: [(w, v) => `${w}の仕事は${v}です。`, (w, v) => `${w}は${v}です。`, (w, v) => `${w}は${v}として働いています。`],
    food: [(w, v) => `${w}の好きな食べ物は${v}です。`, (w, v) => `${w}は${v}が好きです。`, (w, v) => `${w}は${v}が大好きです。`],
    pet: [(w, v) => `${w}は${v}を飼っています。`, (w, v) => `${w}の家には${v}がいます。`, (w, v) => `${w}が飼っている動物は${v}です。`],
    home: [(w, v) => `${w}は${v}の近くに住んでいます。`, (w, v) => `${w}の家は${v}の近くにあります。`, (w, v) => `${w}の家の近くには${v}があります。`],
  };
  const ASK = { job: "の仕事は何ですか。", food: "の好きな食べ物は何ですか。", pet: "が飼っている動物は何ですか。", home: "の家はどこの近くですか。" };
  const any = (r, a) => a[Math.floor(r() * a.length)];
  const V = (M.village = {
    attrs: ["job", "food", "pet", "home"],
    get world() { return M.data.world; },
    /** 事実を1文にする。form は 0〜2 */
    sentence: (who, attr, val, form = 0) => FORMS[attr][form](who, val),
    question: (who, attr) => who + ASK[attr],
    answer: (attr, val) => (attr === "home" ? `${val}の近くです。` : `${val}です。`),
    story: (who, place) => `${who}が${place}へ行くお話を書いてください。`,
    /** 指示学習のモデルに渡す形に組み立てる */
    prompt: (question, doc = "") => (doc ? "〔資料〕" + doc : "") + "〔問〕" + question + "〔答〕",
    /** 資料つきの問いを1つ作る。資料の中身はでたらめなので、覚えた知識では答えられない。
        extra: まぎらわしい文の数 / miss: 真なら、答えの文を資料から抜く */
    grounded(r, { extra = Math.floor(r() * 4), miss = false } = {}) {
      const W = M.data.world, who = any(r, W.names), attr = any(r, V.attrs), val = any(r, W.values[attr]), used = new Set([who + attr]);
      const doc = miss ? [] : [V.sentence(who, attr, val, Math.floor(r() * 3))];
      while (doc.length < extra + (miss ? 0 : 1)) {
        const w = r() < 0.35 ? who : any(r, W.names), a = r() < 0.45 ? attr : any(r, V.attrs);
        if (used.has(w + a)) continue;
        used.add(w + a);
        doc.push(V.sentence(w, a, any(r, W.values[a]), Math.floor(r() * 3)));
      }
      for (let i = doc.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [doc[i], doc[j]] = [doc[j], doc[i]]; }
      const question = V.question(who, attr);
      return { doc, who, attr, val: miss ? null : val, question, answer: miss ? "資料にはありません。" : V.answer(attr, val), prompt: V.prompt(question, doc.join("")) };
    },
    /** 答えの最初の一片だけを見て採点する (豆LLM の答えは、最初の一片で決まる)。
        返り値: {ok, said: 選んだ一片, p: その確率, right: 正解の一片に付けた確率, probs} */
    grade(model, prompt, want, opt = {}) {
      const { logits } = model.run([M.tok.bos, ...M.tok.encode(prompt)], opt), probs = M.softmax(logits), i = M.argmax(logits), w = M.tok.encode(want)[0];
      return { ok: i === w, said: M.tok.vocab[i], p: probs[i], right: probs[w], probs };
    },
    /** 答えを最後まで書かせる */
    reply(model, prompt, { max = 60, sampler = M.greedy, off } = {}) {
      const out = [];
      for (const { id } of model.generate([M.tok.bos, ...M.tok.encode(prompt)], { max, sampler, stop: M.tok.eos, off })) if (id !== M.tok.eos) out.push(id);
      return M.tok.decode(out);
    },
  });
})((globalThis.Mame ??= {}));
