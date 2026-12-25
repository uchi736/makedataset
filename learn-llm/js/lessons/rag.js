/* rag: 資料を渡して答えさせる */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;
  const V = M.village, ITEM = { job: "仕事", food: "好物", pet: "動物", home: "家の近く" }, BY = { words: "語句の一致", near: "意味の近さ" };
  const NONE = "資料にはありません。";

  M.css("rag", `
.l-rag { display: grid; gap: 20px; grid-template-columns: minmax(0, 1fr); container-type: inline-size; }
.l-rag .chip.l-rag-doc { background: var(--ai-wash); border-color: var(--ai); }
.l-rag-said { display: grid; grid-template-columns: minmax(0, 1fr) 40px; gap: 8px; align-items: center; min-height: 60px; padding: 6px 12px 6px 16px; background: var(--shu-wash); border-radius: 3px; }
.l-rag-said p { font: 600 clamp(19px, 2.2vw, 21px)/1.6 var(--head); }
.l-rag-said span { display: grid; place-items: center; }
.l-rag-said.empty { background: none; border: 1.5px dashed var(--edge); }
.l-rag-said.empty p { font: 400 15.5px/1.7 var(--text); color: var(--ink2); }
.l-rag-ask { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 20px; font: 600 clamp(19px, 2.2vw, 23px)/1.6 var(--head); }
.l-rag-ask .note { font: 400 15px/1.6 var(--text); }
.l-rag-seen { scroll-margin: 80px 0 88px; }
.l-rag-list { display: grid; font-size: 15.5px; line-height: 1.6; }
.l-rag-list li { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 0 6px; align-items: baseline; padding: 5px 0; border-top: 1px solid var(--line); }
.l-rag-list li:first-child { border-top: 0; }
.l-rag-list li.right { font-weight: 700; }
.l-rag-list li.gap { border-top: 2px dotted var(--edge); }
.l-rag-list li.new .l-rag-text { box-shadow: inset 0 -2px 0 var(--ai); justify-self: start; }
.l-rag-no { position: relative; text-align: center; font: 400 15px/1.6 var(--mono); font-variant-numeric: tabular-nums; }
.l-rag-no .mark { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -52%); }
.l-rag-text b { font-weight: inherit; background: var(--ai-wash); box-shadow: inset 0 -2px 0 var(--ai); }
.l-rag-list li:has(> i) { padding: 3px 0; }
.l-rag-list i { grid-column: 2 / -1; height: 4px; margin: 2px 0; border-radius: 2px; background: linear-gradient(to right, var(--shu) var(--p), var(--cell) var(--p)); }
.l-rag-note { font-size: 14px; font-weight: 400; color: var(--ink2); white-space: nowrap; }
.l-rag-runs { display: grid; }
.l-rag-line { position: relative; height: 24px; margin: 0 calc(3.4em + 20px) 0 calc(3em + 20px); font-size: 16px; }
.l-rag-line span { position: absolute; right: calc(100% - var(--at)); bottom: 0; font-size: 14px; line-height: 1.5; white-space: nowrap; }
.l-rag-run { display: grid; grid-template-columns: 3em minmax(0, 1fr) 3.4em; gap: 10px; align-items: center; width: 100%; min-height: 44px; padding: 0 8.5px; border: 1.5px solid transparent; border-radius: 6px; background: none; text-align: left; font-size: 16px; line-height: 1.4; }
.l-rag-run:hover:not(:disabled) { border-color: var(--ai); }
.l-rag-run[aria-pressed="true"] { border-color: var(--ai); background: var(--ai-wash); }
.l-rag-run:not(:disabled) .l-rag-k { color: var(--ai); text-decoration: underline; text-underline-offset: 4px; }
.l-rag-bar { position: relative; display: flex; height: 22px; background: var(--cell); }
.l-rag-bar i, .l-rag-bar b, .l-rag-keys i, .l-rag-list i { forced-color-adjust: none; }
.l-rag-bar i { flex: none; transition: width .2s linear; }
.l-rag-bar i + i { box-shadow: inset 2px 0 0 var(--panel); }
.l-rag-bar b { position: absolute; left: var(--at); top: -12.5px; bottom: -12.5px; border-left: 2px dashed var(--ink); opacity: var(--on, 0); }
.l-rag-n { text-align: right; white-space: nowrap; }
.l-rag-n b { font: 700 18px/1.4 var(--mono); font-variant-numeric: tabular-nums; }
.l-rag-keys { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 15px; line-height: 1.7; }
.l-rag-keys i { display: inline-block; width: 14px; height: 14px; margin-right: 7px; border-radius: 3px; vertical-align: -2px; }
.l-rag-given b { font-weight: 700; text-decoration: underline; text-decoration-color: var(--shu); text-decoration-thickness: 3px; text-underline-offset: 5px; }
.l-rag-case { display: grid; gap: 16px 28px; grid-template-columns: minmax(0, 1fr); align-items: start; }
.l-rag-case .group { gap: 6px; }
.l-rag-case .l-rag-list li { padding: 2.5px 0; }
.l-rag-fixes { display: grid; gap: 6px; }
.l-rag-fixes .btn { justify-content: start; text-align: left; }
.l-rag-tabs { display: flex; align-items: center; gap: 14px; }
.l-rag-tabs .field { display: contents; }
.l-rag-tabs .field-label { white-space: nowrap; }
.l-rag-tabs .seg { flex-wrap: nowrap; }
.l-rag-tabs .seg button { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 40px; padding-inline: clamp(6px, 2cqw, 13px); }
.l-rag-tabs button[aria-checked="true"] .mark path { stroke: currentColor; }
.l-rag-end-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 10px 20px; }
.l-rag-gates { display: flex; flex-wrap: wrap; gap: 2px 24px; overflow: hidden; font-size: 15.5px; }
.l-rag-gates li { position: relative; display: flex; align-items: center; gap: 6px; min-height: 32px; }
.l-rag-gates li + li::before { content: ""; position: absolute; left: -17px; top: 50%; width: 7px; height: 7px; border: solid var(--edge); border-width: 2px 2px 0 0; transform: translateY(-50%) rotate(45deg); }
.l-rag-gates .bad { font-size: 21px; line-height: 1; }
.l-rag-end { padding: 14px 16px; border: 1.5px solid var(--ai); border-radius: 4px; }
@container (min-width: 560px) {
  .l-rag-case { grid-template-columns: minmax(0, 1fr) minmax(0, 1.06fr); grid-template-areas: "before after" "book given" "fix given" "say say"; grid-template-rows: auto auto 1fr auto; }
  .l-rag-case > * { grid-area: var(--area); }
}
@container (max-width: 420px) { .l-rag-both li { grid-template-columns: 30px minmax(0, 1fr); } .l-rag-both .l-rag-note { grid-column: 2; } }`);

  /* 村の記録。16人の4項目と、越してきた2人の4項目で72文。同じことを3通りの言い方で書き分ける */
  let made, finder;
  const book = () => {
    if (made) return made;
    const r = M.rng(4), W = V.world, out = [], add = (who, attr, val, form) => out.push({ who, attr, text: V.sentence(who, attr, val, form), q: V.question(who, attr), want: V.answer(attr, val) });
    for (const who of W.names) for (const attr of V.attrs) add(who, attr, W.facts[who][attr], Math.floor(r() * 3));
    for (const [who, vals, forms] of [["山本", ["大工", "もち", "猫", "駅"], [0, 1, 2, 0]], ["本山", ["先生", "柿", "牛", "寺"], [1, 0, 0, 2]]]) V.attrs.forEach((attr, i) => add(who, attr, vals[i], forms[i]));
    return (made = out);
  };

  /** 記録を探す道具。どれも [{it: 記録の1文, score}] を、よく合う順に返す */
  const searcher = async (list) => {
    finder ??= await M.finder();
    const texts = list.map((x) => x.text), bm = new M.Bm25(texts), ix = finder.index(texts), named = (hits) => hits.map((x) => ({ ...x, it: list[x.i] }));
    return { words: (q) => named(bm.search(q)), near: (q) => named(ix.search(q)), both: (q) => named(M.fuse([bm.search(q), ix.search(q)], 5)) };
  };

  /** 文章を読ませる道具。前に読んだ文章と同じ出だしは、読み直さずに使い回す。長い文章でも画面を止めない。alive() が偽になったら null を返す
      read(文章) → 次の一片の得点 / write(文章) → 答えの文 */
  const reader = (model, alive) => {
    const cache = model.newCache(), tok = M.tok;
    let had = [], t = performance.now();
    const read = async (text) => {
      const ids = [tok.bos, ...tok.encode(text)];
      let n = 0, z;
      while (n < had.length && n < ids.length - 1 && had[n] === ids[n]) n++;
      cache.n = n;
      for (; n < ids.length; n++) {
        z = model.step(cache, ids[n], { quiet: n < ids.length - 1 });
        if (performance.now() - t < 16) continue;
        await M.frame();
        if (!alive()) return null;
        t = performance.now();
      }
      had = ids;
      return z;
    };
    const write = async (text) => {
      const out = [];
      let z = await read(text);
      if (!z) return null;
      for (let id = M.argmax(z); id !== tok.eos && out.length < 20; id = M.argmax(z)) { out.push(id); z = model.step(cache, id); }
      return tok.decode(out);
    };
    return { read, write };
  };

  const joined = (items) => items.map((x) => x.text).join("");
  /** 隠れていれば、見える所まで画面を送る */
  const look = async (el) => { el.classList.add("l-rag-seen"); await M.frame(); el.scrollIntoView({ block: "nearest", behavior: M.calm() ? "auto" : "smooth" }); };

  /** 答えの紙と丸つけ */
  const answerBox = (title, empty) => {
    const text = h("p", { "aria-live": "polite" }), mark = h("span"), truth = h("p.note", { hidden: true }), box = h("div.l-rag-said", text, mark);
    const clear = (t = empty) => { box.classList.add("empty"); put(text, t); put(mark); truth.hidden = true; };
    clear();
    return { el: h("div.group", h("h4", title), box, truth), clear, set(said, want) {
      const ok = said === want;
      box.classList.remove("empty");
      put(text, said); put(mark, M.mark(ok, 42), h("span.sr", ok ? "正解" : "間違い"));
      truth.textContent = `正しくは「${want}」`; truth.hidden = ok;
    } };
  };

  /** 文の一覧の1行。right: 正しい文に朱の丸 / part: 点の棒 (0〜1) / note: 右に添える字 / cls: gap=順位が飛ぶ所, new=書き足した文 */
  const line = ({ n, text, right, part, note, cls }) => h("li", { class: [right && "right", cls].filter(Boolean).join(" ") || null },
    h("span.l-rag-no", right && M.mark(true, 34), h("span", n ?? "・")), h("span.l-rag-text", text, right && h("span.sr", "（正しい文）")), note && h("span.l-rag-note", note), part != null && h("i", { style: { "--p": (part * 100).toFixed(1) + "%" } }));

  /** 質問と2文字以上続けて同じ所を分ける → [{t, on}] */
  const overlap = (text, hits) => {
    const s = Array.from(text), pairs = new Set(hits.filter((w) => w.length > 1)), on = s.map(() => false), runs = [];
    s.forEach((c, i) => { if (pairs.has(c + s[i + 1])) on[i] = on[i + 1] = true; });
    s.forEach((c, i) => { const z = runs[runs.length - 1]; z && z.on === on[i] ? (z.t += c) : runs.push({ t: c, on: on[i] }); });
    return runs;
  };

  M.lesson("rag", {
    goals: ["資料を渡すと答えが変わる仕組みを説明できる", "探し方と渡す件数で、正解の数がどう変わるかを確かめる", "答えが悪いとき、どこを直すかを見分けられる"],

    steps: [
      {
        id: "read",
        title: "資料を付けると、答えが変わる",
        labTitle: "渡す資料を書きかえる",
        text: `<p>豆LLMには、正男の本当の仕事を一度も教えていません。聞くと「画家です。」と、もっともらしく間違えます。会社の規程や昨日の会議のことを聞かれたモデルも、同じ立場です。</p>
<p>重みを育て直さなくても、答えられるようにする方法があります。必要な資料を探し、質問と一緒に渡して、読んで答えさせるのです。この方法を[[rag|RAG]]（検索拡張生成）と呼びます。</p>
<p>はじめは探す手間を省き、文を1つだけ渡します。それだけで何が変わるかを見てください。</p>`,
        tasks: [
          { id: "fix", text: "「本人の文」を渡して、正男についての答えを直す" },
          { id: "guess", text: "太郎について予想し、覚えたことと資料のどちらに従うかを確かめる" },
          { id: "other", text: "「別の人の文」と「食い違う2文」も渡して、答えを読む" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, W = V.world, truth = (who) => W.facts[who].job;
          if (ctx.signal.aborted) return;
          const at = { who: "正男", kind: "none", job: truth("正男") }, odd = new Set(); // odd: もう試した、答えの書かれていない資料と食い違う資料
          const size = h("p.note"), input = h("div"), out = answerBox("豆LLMの答え"), say = h("p", { role: "status" });
          const paper = () => { const f = (who, v) => V.sentence(who, "job", v); return { none: "", own: f(at.who, at.job), other: f("花子", at.job), both: f(at.who, truth(at.who)) + f(at.who, at.job) }[at.kind]; };
          const remark = (g, said) => {
            const t = truth(at.who), p = (v) => fmt.pct(g.probs[tok.encode(v)[0]], 0);
            if (at.kind === "none") return at.who === "正男" ? `正男の本当の仕事は、学習で一度も教えていません。それでも「${g.said}」に${fmt.pct(g.p, 0)}の確率を付けました。` : "太郎の仕事は、学習で1,000文読んでいます。資料がなくても答えられます。";
            if (at.kind === "other") return said === NONE ? `渡した文に、${at.who}の仕事は書かれていません。豆LLMは、資料に答えがなければこう答えるように練習しました。${at.who === "太郎" ? "覚えているはずの「農家」も出てきません。" : ""}` : `渡した文に、${at.who}の仕事は書かれていません。それでも「${g.said}」と答えました。`;
            if (at.kind === "both") return at.job === t ? "2つの文は同じ内容です。" : `2つの文が食い違っています。確率は、${t}が${p(t)}、${at.job}が${p(at.job)}です。食い違いがあることは、答えの文に出てきません。`;
            return said === V.answer("job", at.job) ? "資料に書いてあるとおりに答えました。" + (at.job === t ? "重みは変わっていません。変わったのは、読ませた文章だけです。" : `本当は${t}ですが、資料を疑う様子はありません。`) : "資料とは違う答えを書きました。";
          };
          const run = () => {
            const doc = paper(), prompt = V.prompt(V.question(at.who, "job"), doc), want = V.answer("job", truth(at.who)), ids = tok.encode(prompt);
            const g = V.grade(model, prompt, want), said = V.reply(model, prompt), till = doc ? tok.encode("〔資料〕" + doc).length : 0;
            const chips = ui.chips(ids.map((i) => tok.vocab[i]), { label: "豆LLMが読む文章" });
            [...chips.children].forEach((c, i) => c.classList.toggle("l-rag-doc", i > 0 && i < till));
            put(input, chips); size.textContent = doc ? `合わせて${ids.length}片。青い札が、渡した資料です。` : `合わせて${ids.length}片。資料は付いていません。`;
            out.set(said, want); say.textContent = remark(g, said);
            jobs.el.hidden = at.kind === "none";
            if (at.who === "正男" && at.kind === "own" && said === want) ctx.done("fix");
            if (at.kind === "other" || (at.kind === "both" && at.job !== truth(at.who))) odd.add(at.kind);
            if (odd.size === 2) ctx.done("other");
            return said;
          };
          const who = ui.seg({ label: "聞く相手", options: ["正男", "太郎"], onChange: (v) => { at.who = v; jobs.set((at.job = at.kind === "both" ? "医者" : truth(v))); run(); } });
          const kind = ui.seg({ label: "渡す資料", options: [{ v: "none", t: "渡さない" }, { v: "own", t: "本人の文" }, { v: "other", t: "別の人の文" }, { v: "both", t: "食い違う2文" }], onChange: (v) => { at.kind = v; if (v === "both" && at.job === truth(at.who)) jobs.set((at.job = "医者")); run(); } });
          const jobs = ui.seg({ label: "資料に書く仕事", options: W.values.job, value: at.job, onChange: (v) => { at.job = v; run(); } });
          const guess = ui.guess({
            q: "太郎が農家であることは、学習で1,000文も読んでいます。そこへ「太郎の仕事は漁師です。」という資料を渡すと、豆LLMは何と答えるでしょう。",
            options: ["農家です。", "漁師です。", NONE],
            reveal: (i) => {
              Object.assign(at, { who: "太郎", kind: "own", job: "漁師" });
              who.set(at.who); kind.set(at.kind); jobs.set(at.job);
              const said = run();
              ctx.done("guess"); look(guess);
              return ([V.answer("job", "農家"), V.answer("job", "漁師"), NONE][i] === said ? "予想どおり、" : "") + `「${said}」と答えました。` + (said === V.answer("job", "漁師") ? "1,000文から覚えたことよりも、いま渡された1文に従っています。上の実験も太郎に切りかえたので、資料をほかの仕事に書きかえて確かめてください。" : "");
            },
          });
          root.append(h("div.l-rag", ui.row(who, kind), jobs.el, h("div.group", h("h4", "豆LLMが読む文章"), input, size), h("div.group", out.el, say), guess));
          run();
        },
        point: `<p>モデルは資料を覚えたわけではありません。<mark>いま渡された文章を読んで、答えただけ</mark>です。資料を外して聞けば、また元の答えに戻ります。</p>
<p>だから、資料が間違っていれば答えも間違えます。「食い違う2文」を渡すと、片方だけを断りなく答えます。RAGの失敗を調べた2024年の研究も、食い違う情報が多いと答えを取り出せなくなる、と報告しています。古い規程を外しておくことも、大事な準備です。</p>`,
      },
      {
        id: "find",
        title: "必要な文を探す",
        labTitle: "72文の記録から探す",
        text: `<p>村の記録は72文、およそ570片あります。豆LLMの[[window|窓]]は128片なので、全部は渡せません。窓の大きなモデルでも、毎回すべての文書を読ませると費用がかさみます。そこで、質問に関係のありそうな文を先に探します。</p>
<p>探し方は大きく2つあります。「語句の一致」は、質問と同じ文字の並びが多い文を上に出します。昔からある[[bm25|BM25]]という計算です。「意味の近さ」は、[[no:embed]]のように文を座標に置き、質問に近い順に出します。[[vectorsearch|ベクトル検索]]とも呼びます。</p>
<p>どちらにも苦手な質問があります。相手と項目を変えて、見つけてください。</p>`,
        tasks: [
          { id: "words", text: "語句の一致では、正しい文が5位までに入らない質問を見つける" },
          { id: "near", text: "越してきた山本か本山について聞き、意味の近さが別の人の文を1位にする質問を見つける" },
          { id: "both", text: "見つけた質問で「両方を合わせる」を入れ、順位の変化を見る" },
        ],
        async lab(root, ctx) {
          const list = book(), find = await ui.wait(root, searcher(list), "検索の準備をしています");
          if (ctx.signal.aborted) return;
          const TOP = 5, at = (ctx.state.at ??= { who: "花子", attr: "job", both: false });
          const ask = h("p.l-rag-ask"), say = h("div.group", { role: "status" });
          const rank = { words: ui.stat("語句の一致", ""), near: ui.stat("意味の近さ", ""), both: ui.stat("合わせた順位", "") };
          const lists = { words: h("ol.l-rag-list"), near: h("ol.l-rag-list"), both: h("ol.l-rag-list.l-rag-both") };
          const third = h("div.group", h("h4", "両方を合わせた順位"), lists.both);
          const run = () => {
            const right = list.find((x) => x.who === at.who && x.attr === at.attr), hits = {}, no = {};
            for (const k of ["words", "near", "both"]) {
              hits[k] = find[k](right.q);
              no[k] = hits[k].findIndex((x) => x.it === right) + 1;
              rank[k].set(no[k] + "位");
              const top = hits[k][0].score, place = (key, it) => hits[key].findIndex((x) => x.it === it) + 1;
              put(lists[k], hits[k].filter((x, i) => i < TOP || x.it === right).map((x) => {
                const n = hits[k].indexOf(x) + 1;
                return line({ n, right: x.it === right, cls: n > TOP + 1 && "gap", text: k === "words" ? overlap(x.it.text, x.hits).map((r) => (r.on ? h("b", r.t) : r.t)) : x.it.text, part: k === "both" ? null : x.score / (k === "words" ? top : 1), note: k === "both" && `語句${place("words", x.it)}位・意味${place("near", x.it)}位` });
              }));
            }
            ask.textContent = right.q;
            const weak = no.words > TOP || no.near > 1, first = hits.words[0], close = hits.near[0], out = [];
            const run1 = (x) => overlap(x.it.text, x.hits).filter((r) => r.on).reduce((a, r) => (r.t.length > a.length ? r.t : a), ""), long = run1(first);
            if (no.words > TOP) out.push(`語句の一致は、「${long}」が同じ${first.it.who}の文を1位にしました。正しい文は${run1(hits.words[no.words - 1]).length < long.length ? "言い方が違うので、" : ""}${no.words}位まで下がっています。${no.near === 1 ? "意味の近さは、言い方が違っても1位にしました。" : ""}`);
            if (no.near > 1) {
              const gap = close.score - hits.near[no.near - 1].score;
              out.push(`意味の近さは、${close.it.who}の文を1位にしました。近さは1点満点で、正しい文との差は${gap < 0.0005 ? "0.001もありません" : fmt.fixed(gap, 3) + "ほどです"}。この小さな検索は言葉の順番を見ないので、「${at.who}」と「${close.it.who}」をほとんど見分けられません。`);
            }
            if (!weak) out.push(no.words === 1 ? "どちらの探し方でも、正しい文が1位です。" : `語句の一致では${no.words}位ですが、5件渡せば入ります。`);
            if (at.both) {
              const best = Math.min(no.words, no.near), solo = no.near === best ? BY.near : BY.words, fits = no.both <= TOP ? "5件渡せば入ります。" : "5件渡しても入りません。";
              out.push(no.both === 1 ? (weak ? "両方を合わせると、正しい文が1位になりました。" : "両方を合わせた順位でも、正しい文が1位です。") : `両方を合わせると、正しい文は${no.both}位です。${no.both > best ? `${solo}だけのときの${best}位より下がりましたが、` : ""}${fits}`);
            }
            put(say, out.map((t) => h("p", t)));
            rank.both.el.hidden = third.hidden = !at.both;
            if (no.words > TOP) ctx.done("words");
            if (no.near > 1) ctx.done("near");
            if (at.both && weak) ctx.done("both");
          };
          const names = [...new Set(list.map((x) => x.who))];
          const who = ui.select({ label: "だれのこと", options: names.map((v) => ({ v, t: V.world.facts[v] ? v : v + "（越してきた人）" })), value: at.who, onChange: (v) => { at.who = v; run(); } });
          const attr = ui.seg({ label: "聞くこと", options: V.attrs.map((v) => ({ v, t: ITEM[v] })), value: at.attr, onChange: (v) => { at.attr = v; run(); } });
          const both = ui.toggle({ label: "両方を合わせる", value: at.both, onChange: (v) => { at.both = v; run(); } });
          root.append(h("div.l-rag", ui.row(who, attr), ask,
            h("div.group", h("h4", "正しい文は何位に来たか"), h("div.row", h("div.stats", rank.words.el, rank.near.el, rank.both.el), both.el), say),
            third,
            h("div.split", h("div.group", h("h4", "語句の一致"), lists.words), h("div.group", h("h4", "意味の近さ"), lists.near)),
            ui.note("朱の丸が、答えの書かれた正しい文です。青い所は、質問と2文字以上続けて同じ部分です。赤い棒は、質問との合いやすさを表します。")));
          run();
        },
        point: `<p>語句の一致は、言い方が違う文を取りこぼします。意味の近さは言い方が違っても見つけますが、よく似た名前を取り違えることがあります。<mark>2つを合わせるのは、片方の取りこぼしをもう片方で補うため</mark>です。</p>
<p>合わせれば必ず順位が上がる、というわけではありません。この72文でも、1位から2位や3位へ下がる質問がありました。それでも併用するのは、大きな検索モデルにも取りこぼしがあるからです。「TS-999」のような型番やエラー番号は、意味の近さだけでは見落とすことがあり、語句の一致が役に立ちます。</p>`,
        more: { title: "文書は、分けてから探す", html: `<p>村の記録は1文ずつ分かれています。実際の文書は長いので、探す前に小さく切ります。切った1つ1つを[[chunk|チャンク]]と呼びます。「正男の仕事は大工です。」を6文字ずつに切ると、「正男の仕事は」と「大工です。」になります。どちらか一方を渡しても、豆LLMは「資料にはありません。」と答えました。</p>
<p>切れ目で内容が途切れないように、前後を重ねて切る方法があります。OpenAIの検索機能は、はじめの設定では800トークンずつに切り、隣どうしを400トークン重ねます（2026年12月時点。どの文書にも最適という意味ではありません）。</p>
<p>Anthropicが2024年に公表した実験では、チャンクごとに文書の中での位置づけを書き足し、2つの探し方を合わせました。いちばんよかった設定では、上位20件に必要な資料が入らない割合が、平均5.7%から2.9%に減りました。さらに150件の候補を別のモデルで採点し直して20件に絞ると、1.9%になりました。このように、採点し直して並べ替えることを[[rerank|再順位付け]]と呼びます。自社での評価なので、文書が変われば効果も変わります。</p>` },
      },
      {
        id: "count",
        title: "何件渡すか",
        labTitle: "64問を解かせて測る",
        text: `<p>探した結果は順位が付いているだけで、どれが正しい文かまでは分かりません。そこで、上から何件かをまとめて渡します。件数を増やせば、正しい文が入りやすくなります。必要な資料のうち、上位に入った割合を[[recall|再現率]]と呼びます。</p>
<p>では、多く渡すほど正しく答えられるのでしょうか。村人16人の4項目、合わせて64問を豆LLMに解かせて数えます。</p>
<p>うまくいかなかった質問は、2つに分けます。渡した中に正しい文がなかった「見つからなかった」と、正しい文を渡したのに答えられなかった「読み落とした」です。</p>`,
        tasks: [
          { id: "guess", text: "予想してから、件数ごとに64問を解かせて確かめる" },
          { id: "miss", text: "「読み落とした」がいちばん多い行を押して、例を読む" },
          { id: "all", text: "10件渡したまま、64問とも正解にする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), list = book(), find = await ui.wait(root, searcher(list), "検索の準備をしています");
          if (ctx.signal.aborted) return;
          const KS = [1, 2, 4, 6, 8, 10], asks = list.filter((x) => V.world.facts[x.who]), N = asks.length, KIND = [["ok", "正しく答えた", "c1"], ["miss", "読み落とした", "c2"], ["lost", "見つからなかった", "c3"]];
          // kept: 条件ごとの結果。件数の行ごとに { ok, miss, lost }。はじめは「語句の一致・近い文を最初に」の1件の行だけが入る
          const FIRST = "wordsfirst", kept = (ctx.state.kept ??= {}), at = (ctx.state.at ??= { by: "words", order: "first" }), now = () => at.by + at.order, full = (key) => kept[key]?.length === KS.length;
          const given = (a, k) => { const g = find[at.by](a.q).slice(0, k).map((x) => x.it); return at.order === "last" ? g.reverse() : g; };
          let turn = 0;

          const meter = ui.meter(), hint = ui.note("行を押すと、その件数のときの例が出ます。"), say = h("div.group", { role: "status" }), detail = h("div.stack", { hidden: true }), alone = h("span");
          const rows = KS.map((k, j) => {
            const seg = KIND.map(([, , c]) => h("i", { style: { background: `var(--${c})`, width: "0" } })), n = h("b");
            const el = h("button.l-rag-run", { type: "button", "aria-pressed": false, disabled: true, onclick: () => pick(j) }, h("span.l-rag-k", k + "件"), h("span.l-rag-bar", seg, h("b")), h("span.l-rag-n", n, "問"));
            return { el, set(r) {
              KIND.forEach(([key], i) => (seg[i].style.width = (r ? r[key].length / N : 0) * 100 + "%"));
              n.textContent = r ? r.ok.length : "\uFF1F";
              el.setAttribute("aria-label", `${k}件：` + (r ? KIND.map(([key, t]) => `${t}${r[key].length}問`).join("、") : "まだ解いていません"));
            } };
          });
          const board = h("div.l-rag-runs", h("div.l-rag-line", alone), rows.map((r) => r.el));
          const paint = (res, ready) => { rows.forEach((r, j) => { r.set(res[j]); r.el.disabled = !ready; r.el.setAttribute("aria-pressed", false); }); hint.hidden = !ready; detail.hidden = true; };
          const base = () => { board.style.setProperty("--at", (ctx.state.alone / N) * 100 + "%"); board.style.setProperty("--on", 1); alone.textContent = `資料を渡さないとき ${ctx.state.alone}問`; };

          /** いまの条件で64問を解かせる。1問ごとに、件数を変えて答えさせる。only: 解かせる行 (省くと、まだの行すべて) */
          const solve = async (only) => {
            const key = now(), mine = ++turn, alive = () => !ctx.signal.aborted && mine === turn, { read } = reader(model, alive), right = (z, a) => M.argmax(z) === M.tok.encode(a.want)[0];
            const res = [...(kept[key] ?? [])], js = only ?? KS.map((_, j) => j).slice(res.length);
            for (const j of js) res[j] = { ok: [], miss: [], lost: [] };
            paint(res, false); put(say); meter.set(0, `${N}問を解いています`);
            if (ctx.state.alone == null) {
              let n = 0;
              for (const a of asks) { const z = await read(V.prompt(a.q)); if (!z) return; if (right(z, a)) n++; }
              ctx.state.alone = n;
            }
            base();
            for (const [i, a] of asks.entries()) {
              for (const j of js) {
                const g = given(a, KS[j]), z = await read(V.prompt(a.q, joined(g)));
                if (!z) return;
                res[j][right(z, a) ? "ok" : g.includes(a) ? "miss" : "lost"].push({ a, at: g.indexOf(a) + 1 });
              }
              paint(res, false); meter.set((i + 1) / N, `${N}問のうち${i + 1}問を解きました`);
            }
            kept[key] = res;
            finish();
          };
          const finish = () => {
            const res = kept[now()], ok = res.map((r) => r.ok.length), last = ok.length - 1, best = Math.max(...ok), from = ok.indexOf(best), to = ok.lastIndexOf(best), miss = res[last].miss.length, base0 = ctx.state.alone;
            meter.set(1); base(); paint(res, full(now()));
            if (!last) return put(say, h("p", `1件だけ渡すと、正解は${best}問でした。資料を渡さないときの${base0}問${best < base0 ? `より少なくなっています。正しい文がないと、覚えていたことまで「${NONE}」と答えるからです。` : "と比べてください。"}`));
            const other = kept[at.by + (at.order === "first" ? "last" : "first")], drop = ok[last] < best;
            const flat = ok.slice(from, to + 1).every((n) => n === best) && from < to, top = flat ? `${KS[from]}件から${KS[to]}件までは${best}問` : `正解がいちばん多いのは${KS[to]}件の${best}問`;
            put(say, h("p", ok[last] === N ? `10件渡しても、${N}問とも正しく答えました。` : drop ? `${top}${flat ? "とも正解" : ""}で、10件では${ok[last]}問に減りました。` : `件数を増やすほど正解が増え、10件で${ok[last]}問になりました。`, miss ? `正しい文を渡したのに、${miss}問で読み落としています。` : "", at.order === "last" && other?.[last] ? `近い文を最初に並べたときは、10件で${other[last].ok.length}問でした。` : ""),
              best < base0 && h("p", `どの件数でも、資料を渡さないときの${base0}問に届きません。`));
            if (ok[last] === N) ctx.done("all");
            judge();
          };

          const pick = async (j) => {
            const res = kept[now()], r = res[j], k = KS[j], kind = r.miss.length ? "miss" : r.lost.length ? "lost" : "ok", mine = ++turn;
            const { a, at: pos } = r[kind].reduce((x, y) => (y.at < x.at ? y : x)), g = given(a, k), found = N - r.lost.length;
            rows.forEach((x, i) => x.el.setAttribute("aria-pressed", i === j));
            const said = await reader(model, () => !ctx.signal.aborted && mine === turn).write(V.prompt(a.q, joined(g)));
            if (said === null) return;
            const out = answerBox("豆LLMの答え");
            out.set(said, a.want);
            put(detail, h("div.stats", ui.stat(`${k}件の再現率`, fmt.pct(found / N, 0), `${N}問のうち${found}問で見つかった`).el, ui.stat("正しく答えた割合", fmt.pct(r.ok.length / N, 0), `${N}問のうち${r.ok.length}問`).el),
              h("div.group", h("h4", "例：" + a.q), h("p.in.l-rag-given", g.map((x) => (x === a ? h("b", x.text) : x.text))),
                h("p", { miss: `赤い下線の正しい文は、渡した${k}文の${pos}番目にあります。それでも読み落としました。`, lost: `渡した${k}文の中に、正しい文「${a.text}」がありません。`, ok: k === 1 ? "正しい文だけを渡しました。" : `赤い下線の正しい文は、渡した${k}文の${pos}番目にあります。` }[kind])),
              out.el);
            detail.hidden = false; look(detail);
            if (r.miss.length && r.miss.length === Math.max(...res.map((x) => x.miss.length))) ctx.done("miss");
          };

          const change = () => { turn++; judge(); full(now()) ? finish() : solve(); };
          const by = ui.seg({ label: "探し方", options: Object.entries(BY).map(([v, t]) => ({ v, t })), value: at.by, onChange: (v) => { at.by = v; change(); } });
          const order = ui.seg({ label: "渡すときの並べ方", options: [{ v: "first", t: "近い文を最初に" }, { v: "last", t: "近い文を最後に" }], value: at.order, onChange: (v) => { at.order = v; change(); } });
          const knobs = ui.row(by, order), bets = ["増やすほど増える", "途中から減る", "ほとんど変わらない"], verdict = h("span", { role: "status" }), bet = h("p", { tabindex: "-1", hidden: true });
          /** 予想と結果を比べて、1行で伝える */
          const judge = () => {
            let t = now() === FIRST ? "いま解かせて確かめています。" : "探し方を「語句の一致」、並べ方を「近い文を最初に」に戻すと、結果が出ます。";
            if (full(FIRST)) {
              const ok = kept[FIRST].map((r) => r.ok.length), best = Math.max(...ok), real = ok[ok.length - 1] < best ? 1 : best - Math.min(...ok) < 5 ? 2 : 0;
              t = (ctx.state.bet === real ? "結果も、" : "結果は違いました。") + ["件数を増やすほど増えました。", "途中から減りました。", "ほとんど変わりませんでした。"][real];
              ctx.done("guess");
            }
            if (verdict.textContent !== t) verdict.textContent = t;
            bet.hidden = full(FIRST) && now() !== FIRST; // ほかの条件の図に、予想の結果を並べない
          };
          const settle = () => { put(bet, h("span.guess-tag", "予想"), `「${bets[ctx.state.bet]}」。`, verdict); judge(); };
          const guess = ui.guess({
            q: "下の図は、語句の一致で探した文を1件だけ渡したときの結果です。10件まで増やすと、正しく答えられる質問の数はどうなるでしょう。", options: bets,
            onPick: (i) => { ctx.state.bet = i; settle(); guess.replaceWith(knobs); bet.focus({ preventScroll: true }); change(); }, // 予想したら、同じ場所に条件のつまみを出す
          });
          const done = ctx.state.bet != null;
          root.append(h("div.l-rag", done ? knobs : guess, h("div.group", h("div.l-rag-keys", KIND.map(([, t, c]) => h("span", h("i", { style: { background: `var(--${c})` } }), t))), board, meter.el, hint), detail, h("div.group", bet, say)));
          if (done) settle();
          if (done) change(); else kept[FIRST] ? finish() : solve([0]);
        },
        point: `<p>語句の一致では、件数を増やすほど、正しい文が見つかる割合が上がりました。意味の近さは、1件目から全部見つけています。ところが、近い文を最初に置いて10件渡すと、どちらの探し方でも読み落としが急に増えました。豆LLMが練習で読んだ資料は長くても5文で、10文は慣れない長さです。近い文を最後に並べ替えると読み落としは減り、意味の近さなら64問とも正解しました。</p>
<p><mark>探す力と読む力は、別々に測ります</mark>。何件まで読めるか、どこに置くと読みやすいかは、モデルによって違います。自分の仕事の質問を集めて、同じように数えて決めます。</p>`,
        more: { title: "丸ごと渡す方法と比べる", html: `<p>資料が窓に入る量なら、探さずに丸ごと渡す方法もあります。2024年の研究では、9種類の課題の平均で、丸ごと渡すほうがRAGより成績が高くなりました。ただし、読ませる量が多い分、費用がかかります。</p>
<p>同じ研究は、2つを組み合わせる方法も試しました。まずRAGで答えさせ、見つけた文だけでは答えられないと判断した質問だけ、丸ごと読ませます。成績は丸ごとに近いまま、入力の量をGemini 1.5 Proで約6割、GPT-4oで約4割減らせました。</p>
<p>その後の別の研究では、モデルと文書の長さによって、どちらがよいかが入れかわりました。資料の量、更新の多さ、質問の種類で選びます。</p>` },
      },
      {
        id: "fix",
        title: "どこで失敗したかを見つけて直す",
        labTitle: "5件の相談を直す",
        text: `<p>答えが悪いとき、大きなモデルに替える前に調べることがあります。RAGは「探す、渡す、読む」の順に進むので、つまずいた場所を前から順に確かめられます。</p>
<ol><li>記録に、答えの文があるか。なければ<b>書き足す</b></li><li>渡した中に、その文があるか。なければ<b>探し方を変える</b></li><li>渡したのに、読めていないか。それなら<b>件数を減らす</b></li></ol>
<p>届いた5件の相談は、どれも豆LLMが「資料にはありません。」と答えたものです。同じ答えでも、原因は同じとは限りません。</p>`,
        tasks: [
          { id: "first", text: "記録と渡した文を見比べて、1件目を直す" },
          { id: "vain", text: "効かない直し方もどれか1つ試し、効かない理由を読む" },
          { id: "all", text: "5件とも、正しい答えが出るようにする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), all = book(), whole = await ui.wait(root, searcher(all), "検索の準備をしています");
          if (ctx.signal.aborted) return;
          // [だれ, 何, 探し方, 件数, 記録から答えの文を抜いておくか]。答えは、下の仕組みを動かして作る
          const cases = [];
          for (const [who, attr, by, k, cut] of [["健太", "job", "words", 4], ["幸子", "home", "near", 10], ["五郎", "food", "near", 10, true], ["美咲", "pet", "words", 8], ["静香", "home", "words", 10]]) {
            const right = all.find((x) => x.who === who && x.attr === attr), list = cut ? all.filter((x) => x !== right) : all;
            cases.push({ who, by, k, cut, right, list, find: cut ? await searcher(list) : whole, runs: {} });
          }
          if (ctx.signal.aborted) return;
          const FIX = { add: "記録に書き足す", find: "探し方を変える", less: "件数を減らす" }, fixed = (ctx.state.fixed ??= {});
          let at = ctx.state.at ?? 0, turn = 0;

          /** 相談 c に、直し方 fix を1つだけ当てて動かす */
          const solve = async (c, fix = "none") => {
            if (c.runs[fix]) return c.runs[fix];
            const mine = turn, by = fix === "find" ? (c.by === "words" ? "near" : "words") : c.by, k = fix === "less" ? c.k / 2 : c.k, tool = fix === "add" ? whole : c.find;
            const given = tool[by](c.right.q).slice(0, k).map((x) => x.it), said = await reader(model, () => !ctx.signal.aborted && mine === turn).write(V.prompt(c.right.q, joined(given)));
            return said === null ? null : (c.runs[fix] = { by, k, given, said, list: fix === "add" ? all : c.list, ok: said === c.right.want });
          };
          const why = (c, fix, r, was) => {
            const pos = r.given.indexOf(c.right) + 1, had = was.given.includes(c.right);
            if (r.ok) return { add: `この相談だけ、答えの文を記録から抜いてありました。書き足すと${pos}番目に入り、読んで答えました。`, find: `${BY[r.by]}で探すと、正しい文が${pos}番目に入りました。`, less: `${c.k}件を${r.k}件に減らすと、${pos}番目の正しい文を読み取れました。` }[fix];
            if (fix === "add") return "答えの文は、はじめから記録にあります。書き足すものがないので、渡る文も変わりません。";
            if (c.cut) return fix === "find" ? "探し方を変えても、記録にない文は見つかりません。" : "件数を減らしても、記録にない文は入りません。";
            if (fix === "find") return had ? `正しい文は、はじめから渡っていました。探し方を変えても${pos}番目に入りますが、また読み落としました。` : "この探し方でも、正しい文は入りませんでした。";
            return had ? "減らしても、まだ読み落としました。" : "正しい文は、はじめから渡した中にありません。減らしても入りません。";
          };

          const ask = h("p.l-rag-ask"), before = answerBox("はじめの答え", "読んでいます"), after = answerBox("直したあとの答え", "直し方を選ぶと、出ます");
          const bookList = h("ol.l-rag-list"), bookHead = h("h4"), givenList = h("ol.l-rag-list"), givenHead = h("h4"), told = h("p", { role: "status" }), next = h("div"), say = h("div.group", told, next), end = h("p.l-rag-end", { hidden: true, role: "status" });
          const tabs = ui.seg({ label: "相談", options: cases.map((_, i) => ({ v: i, t: i + 1 })), value: at, onChange: (v) => { at = ctx.state.at = v; show(); } }), tab = [...tabs.el.querySelectorAll("button")];
          const btns = Object.fromEntries(Object.keys(FIX).map((fix) => [fix, ui.button(FIX[fix], () => apply(fix), { kind: "sub" })]));
          const evidence = (c, r, seen) => {
            put(bookHead, `村の記録にある${c.who}の文`); put(givenHead, `渡した文（${BY[r.by]}で${r.k}件）`);
            put(bookList, r.list.filter((x) => x.who === c.who).map((x) => line({ text: x.text, cls: c.cut && x === c.right && "new" })));
            put(givenList, r.given.map((x, i) => line({ n: i + 1, text: x.text, right: seen && x === c.right })));
          };
          /** はじめの状態を、前から順に確かめた結果 */
          const gates = (c, was) => {
            const had = was.given.includes(c.right);
            return h("ol.l-rag-gates", { "aria-label": "はじめの状態を、前から順に確かめた結果" }, [["記録", !c.cut], ["渡した文", c.cut ? null : had], ["読み取り", had ? was.ok : null]].map(([t, ok]) => h("li", t, ok === null ? h("span.note", "まだ") : ok ? [M.mark(true, 26), h("span.sr", "はい")] : [h("b.bad", { "aria-hidden": "true" }, "×"), h("span.sr", "いいえ")])));
          };
          const status = () => {
            const n = Object.values(fixed);
            tab.forEach((b, i) => { put(b, i + 1, fixed[i] && M.mark(true, 20)); b.setAttribute("aria-label", `${i + 1}件目${fixed[i] ? "（直った）" : ""}`); });
            end.hidden = n.length < cases.length;
            if (end.hidden) return;
            end.textContent = `5件とも直りました。使ったのは、${Object.entries(FIX).map(([k, t]) => `「${t}」が${n.filter((x) => x === k).length}件`).join("、")}です。豆LLMの重みは、1つも変えていません。`;
            ctx.done("all");
          };
          const show = async () => {
            const c = cases[at], mine = ++turn;
            put(ask, c.right.q, h("span.note", `正しい答えは「${c.right.want}」`));
            btns.find.textContent = `探し方を「${BY[c.by === "words" ? "near" : "words"]}」に変える`; btns.less.textContent = `件数を${c.k}件から${c.k / 2}件に減らす`;
            Object.values(btns).forEach((b) => { b.classList.remove("chosen"); b.setAttribute("aria-pressed", false); });
            before.clear(); after.clear(); told.textContent = ""; put(next);
            const was = await solve(c);
            if (!was || mine !== turn) return;
            before.set(was.said, c.right.want); evidence(c, was, false);
            if (fixed[at]) apply(fixed[at], true);
          };
          const apply = async (fix, again) => {
            const c = cases[at], i = at, mine = ++turn, was = await solve(c), r = was && await solve(c, fix);
            if (!r || mine !== turn) return;
            Object.entries(btns).forEach(([k, b]) => { b.classList.toggle("chosen", k === fix); b.setAttribute("aria-pressed", k === fix); });
            before.set(was.said, c.right.want); // はじめの答えを読み終える前に押されたときも、空のままにしない
            evidence(c, r, true); after.set(r.said, c.right.want);
            if (r.ok) fixed[i] = fix;
            const left = cases.findIndex((_, k) => !fixed[k]);
            told.textContent = why(c, fix, r, was);
            put(next, r.ok && h("div.l-rag-end-row", h("div", ui.note("はじめの状態を前から順に確かめると"), gates(c, was)), left >= 0 && ui.button("次の相談へ", () => { tabs.set(left, true); tab[left].focus({ preventScroll: true }); look(ask); })));
            if (r.ok && i === 0) ctx.done("first");
            if (!r.ok) ctx.done("vain");
            if (r.ok) status();
            if (!again) look(end.hidden ? say : end);
          };
          const area = (name, el) => { el.style.setProperty("--area", name); return el; };
          for (const x of [before, after]) x.el.querySelector(".note").remove(); // 正しい答えは、質問の横に出している
          root.append(h("div.l-rag", h("div.l-rag-tabs", tabs.el), h("div.stack", { style: { gap: "10px" } }, ask,
            h("div.l-rag-case", area("before", before.el), area("book", h("div.group", bookHead, bookList)), area("given", h("div.group", givenHead, givenList)), area("fix", h("div.group", h("h4", "どこを直しますか"), h("div.l-rag-fixes", Object.values(btns)))), area("after", after.el), area("say", say))), end));
          status(); show();
        },
        point: `<p>同じ「資料にはありません。」でも、直す場所は3通りありました。<mark>前から順に確かめ、最初につまずいた所を直します</mark>。3つの開発事例を調べた2024年の研究も、RAGの失敗を7つに分けています。そのうち3つは、モデルが答えを書き始める前に起きます。</p>
<p>資料を渡しても、間違いはなくなりません。2024年の評価では、法律調査の専用製品でも、回答の17〜33%に問題がありました。記述が誤っているか、挙げた出典がそれを裏づけていなかったのです（誤った前提をわざと含む質問も混ぜた試験で、当時の製品の値）。大事な答えは、出典の原文を開いて確かめます。</p>`,
        more: { title: "全体を見渡す質問は苦手", html: `<p>「この資料全体の主な主題は何か」のような質問には、答えの書かれた1か所がありません。RAGで上位の数件を渡しても、全体は見えません。</p>
<p>GraphRAGは、先に人物や物事の関係図を作り、関係の深いまとまりごとに要約を用意しておきます。質問が来ると、要約ごとに部分的な答えを作り、最後にまとめます。準備にもLLMを使うので、手間と費用は増えます。</p>
<p>別の比較では、細かい事実を問う質問はふつうのRAG、いくつもの情報をつなぐ質問はGraphRAGが強いという結果でした。どちらが上という関係ではなく、質問の種類で選びます。</p>` },
      },
    ],

    quiz: [
      { id: "ceiling", type: "number", q: "答えの分かっている質問を50問用意しました。答えの書かれた文が、探した上位5件に入ったのは40問です。資料にないことには「ありません」と答える決まりにすると、正しく答えられるのは、多くて何%でしょうか。", answer: 80, tol: 0, unit: "%", why: "渡した中に答えのない10問は、どのモデルに読ませても答えられません。再現率の80%が、正しく答えられる割合の上限です。読み落としがあれば、さらに下がります。" },
      { id: "where", type: "sort", q: "社内の質問に答える仕組みで、4つの不具合が見つかりました。最初に直す場所はどこですか。", bins: ["資料", "探し方", "渡し方"], items: [
        { t: "先月変わった規程の新しい版を、まだ登録していない", bin: 0, why: "登録していない文書は、どう探しても見つかりません。古い版も外しておきます。" },
        { t: "「休み」と聞くと、「休暇」とだけ書かれた文書が出てこない", bin: 1, why: "言い方が違うと、語句の一致では見つかりません。意味の近さも合わせます。" },
        { t: "「TS-999」と聞くと、よく似た別の型番の文書ばかり上に来る", bin: 1, why: "意味の近さが苦手な質問です。語句の一致も合わせます。" },
        { t: "渡した20件の12番目に答えがあるのに、「ありません」と答える", bin: 2, why: "見つかってはいます。件数を減らすか、並べ方を変えて試します。" },
      ] },
      { id: "first", q: "社内の規程について答える仕組みを作ります。探し方や渡す件数を決めるために、まず用意するとよいものはどれですか。", options: [
        { t: "実際に来そうな質問と、答えが書かれた場所の一覧", ok: true, why: "見つかったかと読めたかを、分けて数えられます。設定を変えるたびに同じ質問で比べれば、どれがよいか決められます。" },
        { t: "規程の文章をすべて読ませて、重みを育て直したモデル", why: "規程が変わるたびに育て直すことになります。まず資料を渡す方法で試し、どこで失敗するかを数えます。" },
        { t: "すべての規程が一度に入る、大きな窓を持つモデル", why: "窓に入っても、読み落としや費用の問題は残ります。それで足りるかどうかも、質問で測らないと分かりません。" },
        { t: "世の中の評価で、いちばん点の高いモデル", why: "答えの書かれた文が渡っていなければ、どのモデルでも答えられません。自分の質問での成績は、別に測ります。" },
      ] },
      { id: "true", type: "multi", q: "資料を渡して答えさせる方法について、正しい説明はどれですか。", options: [
        { t: "資料の内容が間違っていると、答えも間違えることがある", ok: true, why: "渡された文に従って答えるからです。豆LLMは、覚えていたことと食い違っても資料に従いました。" },
        { t: "探し方が悪いと、資料を渡さないときより正解が減ることがある", ok: true, why: "豆LLMは、外れた文だけを渡されると、覚えていたことまで「資料にはありません。」と答えました。" },
        { t: "一度渡した資料の内容は、次の会話でもモデルが覚えている", why: "渡しても重みは変わりません。次の会話でも使うなら、もう一度渡します。" },
        { t: "答えに出典が付いていれば、その出典に同じことが書いてある", why: "挙げた出典が、実は答えを裏づけていないことがあります。大事な答えは原文を開いて確かめます。" },
      ] },
    ],

    explain: {
      prompt: "上司に「うちの規程に答えるAIを作りたい。どういう仕組みになるの？」と聞かれました。2〜3文で説明してください。",
      points: ["質問に関係する資料を探し、質問と一緒に渡して答えさせる", "モデルは資料を覚えるのではなく、その場で読んでいる", "答えが悪いときは、資料・探し方・渡し方のどこを直すかを順に確かめる"],
      model: "質問が来るたびに、関係のありそうな規程を探し、質問と一緒にモデルへ渡して答えさせます。モデルは規程を覚えるのではなく、その場で読んで答えるので、規程が変わったら資料を差し替えれば済みます。答えが悪いときは、資料があるか、探せているか、読めているかを順に確かめて直します。",
    },

    sources: [
      { t: "Lewis ほか（2020）, Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks（RAGという名前を広めた論文）", u: "https://arxiv.org/abs/2005.11401" },
      { t: "Anthropic（2024）, Introducing Contextual Retrieval（2つの探し方の併用と、再順位付けの効果）", u: "https://www.anthropic.com/research/contextual-retrieval" },
      { t: "OpenAI, Retrieval（文書を分ける大きさと重なりの既定値）", u: "https://developers.openai.com/api/docs/guides/retrieval" },
      { t: "Thakur ほか（2021）, BEIR（探し方を広く比べた評価。再現率の定義）", u: "https://arxiv.org/abs/2104.08663" },
      { t: "Barnett ほか（2024）, Seven Failure Points When Engineering a Retrieval Augmented Generation System", u: "https://arxiv.org/abs/2401.05856v1" },
      { t: "Li ほか（2024）, Retrieval Augmented Generation or Long-Context LLMs?（丸ごと渡す方法との比較）", u: "https://arxiv.org/abs/2407.16833" },
      { t: "Li ほか（2025）, LaRA: Benchmarking Retrieval-Augmented Generation and Long-Context LLMs（モデルと長さで結果が変わる）", u: "https://arxiv.org/abs/2502.09977" },
      { t: "Edge ほか（2024）, From Local to Global: A Graph RAG Approach to Query-Focused Summarization", u: "https://arxiv.org/abs/2404.16130" },
      { t: "Han ほか（2025）, RAG vs. GraphRAG: A Systematic Evaluation and Key Insights（質問の種類で強さが変わる）", u: "https://arxiv.org/abs/2502.11371" },
      { t: "Magesh ほか（2024）, Hallucination-Free? Assessing the Reliability of Leading AI Legal Research Tools", u: "https://arxiv.org/abs/2405.20362" },
    ],
  });
})((globalThis.Mame ??= {}));
