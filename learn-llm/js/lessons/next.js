/* next 次のトークンを当てる
   どの節も、舞台 (図) は1つ。カードが進むと、同じ図が動き、伸び、入れかわる。数はすべて、その場で豆LLMが計算した本物の値。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;

  M.css("next", `
.l-next-wait { display: grid; place-items: center; min-height: 112px; border: 1.8px dashed var(--shu); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-title)/1 var(--head); color: var(--shu-ink); }
.l-next-once { display: flex; align-items: center; justify-content: center; gap: 8px; font: 600 var(--fs-note)/1.3 var(--head); }
.l-next-hill { min-width: 0; }
.l-next-hill svg { display: block; width: 100%; height: auto; }
.l-next-hill path { fill: none; stroke: var(--pencil); stroke-width: 1.3; stroke-linecap: round; stroke-linejoin: round; }
.l-next-hill path.all { stroke: var(--shu); stroke-width: .45; stroke-linecap: butt; }
.l-next-hill path.one { stroke: var(--shu); stroke-width: 5; stroke-linecap: butt; opacity: .55; }
.l-next-hill path.top { opacity: 1; }
.l-next-hit { display: inline-flex; align-items: center; gap: 5px; }
.l-next-hit .f-tk { min-height: 24px; font-size: var(--fs-tick); }
.l-next-wires { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.l-next-fork { display: grid; gap: 4px 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.l-next-fork > .f-tks, .l-next-limbs { grid-column: 1 / -1; }
.l-next-fork > .f-tks { justify-content: center; }
.l-next-limbs { position: relative; display: grid; justify-items: center; align-items: end; height: 28px; }
.l-next-leaf { display: grid; justify-items: center; }
.l-next-tale { display: grid; gap: 2px; padding: 6px 10px 0; border: 1.5px solid var(--shu); border-radius: 2px; background: var(--sheet); }
.l-next-tale h4 { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; font-size: var(--fs-note); color: var(--shu-ink); }
.l-next-tale h4 small { font: 400 var(--fs-tick)/1.4 var(--mono); color: var(--ink2); }
.l-next-tale p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 7; height: 182px; overflow: hidden; background: repeating-linear-gradient(transparent 0 25px, var(--grid) 25px 26px); font-size: var(--fs-note); line-height: 26px; }
.l-next-tale p.live { display: block; }
.l-next-tale.empty { border-style: dashed; }
.l-next-tale.empty p { display: grid; place-items: center; background: none; font: 600 var(--fs-title)/1 var(--head); color: var(--shu-ink); }
.l-next-climb { position: relative; display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); }
.l-next-rung { display: flex; align-items: center; gap: 9px; min-width: 0; }
.l-next-climb .f-lot { margin-bottom: 12px; }
.l-next-climb .f-lot-box { padding-top: 0; }
.l-next-climb .f-lot-band { height: 28px; }
.l-next-climb .f-lot-ends { display: none; }
.l-next-climb .f-tk.now { border-color: var(--shu); background: var(--shu); color: var(--on-ai); }
.l-next-step { display: inline-flex; align-items: center; gap: 4px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); white-space: nowrap; }
.l-next-size { min-width: 0; }
.l-next-size > svg { display: block; width: 100%; height: auto; touch-action: pan-y; }
.l-next-size path { fill: none; stroke: var(--pencil); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.l-next-size .win { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-next-size .plate { fill: var(--sheet); }
.l-next-size .hatch { stroke: var(--pencil2); stroke-width: .9; }
.l-next-size path.shu { stroke: var(--shu); }
.l-next-size .sq.shu { stroke-width: 2; }
.l-next-size .ref { stroke: var(--pencil2); stroke-width: 1.3; stroke-dasharray: 5 4; }
.l-next-size .man { stroke-width: 1.5; }
.l-next-size .thin { stroke-width: 1.2; }
.l-next-size .tie { stroke-width: 1.2; }
.l-next-size .tie.under { stroke: var(--sheet); stroke-width: 4.5; }
.l-next-size .knot { fill: var(--pencil); }
.l-next-size .dot { fill: var(--shu); }
.l-next-size .ring { fill: none; stroke: var(--pencil); stroke-width: 1.4; }
.l-next-size .lens { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-next-size .cells rect { fill: var(--shu); stroke: var(--sheet); stroke-width: .5; }
.l-next-art text { font: 600 var(--fs-tick) var(--head); fill: var(--ink); paint-order: stroke; stroke: var(--sheet); stroke-width: 4px; stroke-linejoin: round; }
.l-next-art text.name { font-size: var(--fs-note); }
.l-next-art text.num { font: 400 var(--fs-tick) var(--mono); fill: var(--ink2); }
.l-next-art text.hint { fill: var(--ink2); }
.l-next-art text.shu { fill: var(--shu-ink); }
.l-next-art text.end { text-anchor: end; }
.l-next-art text.mid { text-anchor: middle; }
@container stage (min-width: 480px) { .l-next-art text, .l-next-art text.num { font-size: var(--fs-note); } .l-next-art text.name { font-size: var(--fs-body); } }
.l-next-two { display: grid; gap: 5px; grid-template-columns: minmax(0, 1fr); }
.l-next-pair { display: grid; gap: 0 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.l-next-half { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); align-content: start; }
.l-next-half .f-tks { justify-content: center; }
.l-next-pair.push .l-next-half:first-child .f-tks { padding-top: 7px; row-gap: 11px; } /* 押せる札は背が高い。左の文章も、同じ高さにそろえる */
.l-next-half .f-tk.press { gap: 3px; padding-inline: 5px; }
.l-next-spot { display: grid; place-items: center; height: 42px; }
.l-next-place { width: 100%; height: 100%; }
.l-next-place path { stroke-width: 1.4; }
.l-next-blank { display: grid; place-items: center; width: 100%; height: 100%; border: 1.8px dashed var(--ai); border-radius: var(--wob); font: 600 var(--fs-lead)/1 var(--head); color: var(--ai); }
.l-next-hole { border: 1.8px dashed var(--ai); color: var(--ai); }
.l-next-hub { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: start; }
.l-next-hub .f-box { min-width: 152px; min-height: 48px; }
.l-next-hub > :first-child { justify-self: end; }
.l-next-out { position: relative; display: grid; justify-items: center; height: 17px; }
.l-next-out .f-cap { position: absolute; left: calc(50% + 16px); top: -3px; }
.l-next-wings { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); }
.l-next-mid { display: grid; place-items: center; margin: 0 5px; }
.l-next-wing { position: relative; height: 32px; }
.l-next-wing.l { border-right: 1.8px solid var(--pencil); }
.l-next-wing.r { border-left: 1.8px solid var(--pencil); }
.l-next-wing i { position: absolute; top: 5px; bottom: 5px; min-width: 3px; width: calc(100% * var(--p)); border: 1.5px solid var(--shu); background: var(--hatch-shu), color-mix(in srgb, var(--shu-wash) 70%, var(--sheet)); transition: width .45s var(--ease); }
.l-next-wing.l i { right: 0; border-right: 0; border-radius: 5px 0 0 3px / 3px 0 0 5px; }
.l-next-wing.r i { left: 0; border-left: 0; border-radius: 0 5px 3px 0 / 0 3px 5px 0; }
.l-next-wing.best i { background: var(--shu); }
.l-next-wing.off i { visibility: hidden; }
.l-next-wing span { position: absolute; top: 50%; padding: 2px; border-radius: 3px; background: var(--sheet); font: 400 var(--fs-tick)/1 var(--mono); white-space: nowrap; transform: translateY(-50%); transition: left .45s var(--ease), right .45s var(--ease), transform .45s var(--ease); }
.l-next-wing.l span { right: calc(100% * var(--p) + 5px); }
.l-next-wing.r span { left: calc(100% * var(--p) + 5px); }
.l-next-wing.best span { font-weight: 700; }
.l-next-wing.wide span { background: none; color: var(--on-ai); }
.l-next-wing.l.wide span { right: calc(100% * var(--p) - 6px); transform: translate(100%, -50%); }
.l-next-wing.r.wide span { left: calc(100% * var(--p) - 6px); transform: translate(-100%, -50%); }
.l-next-later { position: absolute; top: 3px; right: 0; bottom: 3px; left: calc(50% + 46px); display: grid; place-items: center; border: 1.8px dashed var(--shu); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-title)/1 var(--head); color: var(--shu-ink); }
@container stage (max-width: 340px) { .l-next-spot { height: 36px; } .l-next-wing { height: 30px; } .l-next-mid .f-tk { min-height: 27px; } }
@container stage (min-width: 480px) { .l-next-two { gap: 9px; } .l-next-half .f-tks { width: 190px; margin-inline: auto; } .l-next-spot { height: 60px; } .l-next-wing { height: 38px; } .l-next-wing span { font-size: var(--fs-note); } }
.l-next-ask { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); }
.l-next-lane { display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); padding: 7px 10px 9px; border: 1.4px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); }
.l-next-model { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font: 600 var(--fs-note)/1.4 var(--head); }
.l-next-model small { font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-next-name { padding: 2px 4px; border: 1.6px solid var(--pencil); border-radius: 4px; background: var(--hatch-ink), var(--sheet); }
.l-next-name span { display: flex; align-items: center; gap: 4px; padding: 0 3px; border-radius: 3px; background: var(--sheet); font-weight: 600; }
.l-next-how { display: inline-flex; align-items: center; gap: 2px; margin-left: auto; }
.l-next-how .f-cap { font-size: var(--fs-tick); }
.l-next-pile { display: grid; gap: 4px; justify-items: center; }
.l-next-up { display: flex; justify-content: center; align-items: center; gap: 6px; height: 20px; white-space: nowrap; }
.l-next-heap { position: relative; width: min(100%, 318px); }
.l-next-heap::before { content: ""; position: absolute; inset: 1px -3px 22px 3px; border: 1.4px solid var(--pencil2); border-radius: 2px; background: var(--sheet); transform: rotate(1.3deg); }
.l-next-page { position: relative; padding: 8px 14px; border: 1.5px solid var(--pencil); border-radius: 2px; background: var(--sheet); font: 600 var(--fs-body)/1.85 var(--head); }
.l-next-page p { white-space: nowrap; overflow: hidden; }
.l-next-page .given { padding-bottom: 1px; border-bottom: 2.5px solid var(--ai); }
.l-next-page .wrote { margin-left: 3px; padding-bottom: 1px; border-bottom: 2.5px solid var(--shu); color: var(--shu-ink); }
.l-next-page .wrote.yet { padding-inline: 14px; border-bottom-style: dashed; }
.l-next-page .f-tk { min-height: 24px; margin-right: 3px; }
.l-next-edge { position: relative; display: grid; place-items: center; height: 34px; border: 1.5px solid var(--pencil); border-top: 0; background: repeating-linear-gradient(var(--sheet) 0 2px, var(--pencil2) 2px 3px); }
.l-next-edge b { padding: 1px 9px; border-radius: 3px; background: var(--sheet); font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-next-pile.tall .l-next-edge { height: 112px; }
.l-next-pile.tall .l-next-heap::before { inset: 1px -3px 98px 3px; }
.l-next-pile.low .l-next-edge { height: 26px; }
@container stage (max-width: 340px) { .l-next-ask { gap: 6px; } .l-next-how svg { display: none; } .l-next-page { line-height: 1.65; } }
.l-next-tape { display: grid; gap: 7px; grid-template-columns: minmax(0, 1fr); padding: 9px 12px 11px; border: 1.5px solid var(--pencil); border-radius: 2px; background: var(--sheet); }
.l-next-tape .f-tks { align-items: start; }
.l-next-cut { display: flex; align-items: center; justify-content: center; gap: 6px; font: 600 var(--fs-note)/1.3 var(--head); }
.l-next-cut.ai { padding-bottom: 3px; border: 1.8px solid var(--ai); border-width: 0 0 1.8px; color: var(--ai); }
.l-next-wrote { display: grid; gap: 5px; }
.l-next-wrote > :first-child { display: flex; gap: 3px; }
.l-next-cut.shu { padding: 4px 6px 0; border: 1.8px solid var(--shu); border-width: 1.8px 0 0; color: var(--shu-ink); }
@media (forced-colors: active) { .l-next-wing i, .l-next-edge, .l-next-climb .f-tk.now { forced-color-adjust: none; } }
`);

  const tiles = (tok, text, kind = "given") => tok.split(text).map((t) => ({ t, kind }));
  /** 豆LLMの名札 (鉛筆の斜線で囲む) */
  const plate = () => h("b.l-next-name", h("span", M.bean(), "豆LLM"));
  /** 図の上に重ねる、鉛筆の線。draw(P, at) は線の並びを返す。at(要素) は、図の中での場所 (cx は横のまん中、y は上、b は下)。大きさが変わると引き直す */
  const wires = (el, draw) => {
    const art = s("svg.pen-svg.l-next-wires", { "aria-hidden": "true", focusable: "false" });
    const run = () => {
      const o = el.getBoundingClientRect();
      if (!o.width) return;
      art.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`);
      put(art, draw(M.pen("wires"), (e) => { const r = e.getBoundingClientRect(); return { cx: r.left - o.left + r.width / 2, y: r.top - o.top, b: r.bottom - o.top }; }));
      if (!art.isConnected) el.append(art);
    };
    new ResizeObserver(run).observe(el);
    return run;
  };
  /** 4節: 重み1個を、1ミリ四方の1マスとして並べたときの正方形 */
  const MODELS = [["豆LLM", 387744], ["GPT-2", 1.542e9], ["GPT-3", 1.75e11], ["Llama 3.1", 4.05e11]];
  const side = (k) => Math.sqrt(k) / 1000; // 一辺 (メートル)
  const len = (m) => (m < 1 ? Math.round(m * 100) + "センチ" : (m < 10 ? m.toFixed(1) : fmt.int(m)) + "メートル");

  /** 3節: 文章に出てくる場所の、小さな絵 (160×44)。藍の線だけで描く。答えになる物は描かない */
  const wave = (P, x, y, w = 13) => P.through([[x, y], [x + w * 0.25, y - 2.6], [x + w * 0.5, y], [x + w * 0.75, y + 2.4], [x + w, y]]);
  const tuft = (x, y, k = 1) => `M${x} ${y}Q${x - 1 * k} ${y - 4 * k} ${x - 5 * k} ${y - 6 * k}M${x} ${y}Q${x + 1 * k} ${y - 4 * k} ${x + 5 * k} ${y - 6 * k}M${x} ${y}V${y - 7.5 * k}`;
  const PLACE = {
    川: (P) => [P.line(2, 12, 74, 12), P.line(86, 12, 158, 12), P.through([[8, 12], [28, 3], [50, 12]]), P.through([[104, 12], [128, 1], [154, 12]]), P.through([[75, 12], [69, 18], [73, 25], [54, 34], [28, 43]]), P.through([[85, 12], [84, 18], [97, 25], [104, 34], [120, 43]]), ...[[73, 19, 9], [78, 26, 13], [64, 33, 15], [84, 35, 14], [48, 41, 15], [76, 42, 16], [98, 41, 14]].map((a) => wave(P, ...a)), tuft(24, 25, 0.8), tuft(46, 27, 0.8), tuft(16, 40), tuft(122, 25, 0.8), tuft(146, 28, 0.9), tuft(138, 41)],
    畑: (P) => [P.line(2, 11, 158, 11), ...[-28, 8, 44, 80, 116, 152, 188].map((x) => { const y = x < 0 || x > 160 ? 34 : 43, u = (v) => 80 + ((x - 80) * (v + 6)) / 49; return P.line(u(11), 11, u(y), y); }), ...[[26, 41, 1.2], [62, 41, 1.2], [98, 41, 1.2], [134, 41, 1.2], [19, 27, 0.8], [44, 27, 0.8], [68, 27, 0.8], [92, 27, 0.8], [116, 27, 0.8], [141, 27, 0.8]].map((a) => tuft(...a))],
    海: (P) => [P.line(2, 15, 158, 15), P.through([[24, 15], [26, 7], [35, 3], [44, 7], [46, 15]]), "M104 15H132L127 21H109ZM116 14V2L130 13H116", ...[[8, 23], [44, 22], [72, 25], [138, 23], [22, 32], [60, 33], [96, 31], [124, 33], [6, 41], [40, 42], [78, 41], [112, 42], [142, 40]].map(([x, y]) => wave(P, x, y, 15))],
    市場: (P) => [P.line(4, 43, 156, 43), ...[10, 86].flatMap((x) => [P.line(x + 5, 6, x + 59, 6), P.line(x + 5, 6, x, 16), P.line(x + 59, 6, x + 64, 16), ...[0, 1, 2, 3, 4].map((i) => `M${x + i * 12.8} 16q6.4 8 12.8 0`), ...[1, 2, 3, 4].map((i) => `M${x + 5 + i * 10.8} 6L${(x + i * 12.8).toFixed(1)} 16`), P.line(x + 5, 20, x + 5, 43), P.line(x + 59, 20, x + 59, 43), P.line(x + 5, 32, x + 59, 32), ...[0, 1, 2, 3].map((i) => P.ring(x + 14 + i * 12, 28, 4, 3.6, 0.6))])],
    森: (P) => [P.line(4, 43, 156, 43), ...[[18, 0.86], [48, 1], [84, 0.8], [112, 1], [142, 0.88]].map(([x, k], i) => (i % 2 ? P.ring(x, 43 - 26 * k, 14 * k, 13 * k) + P.line(x - 2, 43, x - 1, 43 - 14 * k, 0.4) + P.line(x + 3, 43, x + 2, 43 - 14 * k, 0.4) : `M${x} ${43 - 40 * k}L${x - 9 * k} ${43 - 25 * k}H${x - 4 * k}L${x - 13 * k} ${43 - 10 * k}H${x + 13 * k}L${x + 4 * k} ${43 - 25 * k}H${x + 9 * k}Z` + P.line(x, 43, x, 43 - 10 * k, 0.4))) ],
  };
  const place = (name) => M.sketch(160, 44, { cls: "l-next-place", label: name + "の絵" }, M.stroke(PLACE[name](M.pen("place" + name)), "ai"));

  M.lesson("next", {
    keywords: ["LLM", "トークン", "コンテキスト"],
    goals: ["LLMが1回の計算で何を出しているかを説明できる", "長い文章が1トークンずつ書かれる流れを追える", "読ませる文章を変えると、答えが変わる理由を説明できる"],
    tomorrow: ["AIの答えは「続きとして来やすい文章」だと考えて読む。", "答えを変えたいときは、頼む文章に、場面や条件を書き足す。", "同じ質問でも答えは毎回少し変わる、と見込んで使う。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "guess",
        title: "1回の計算で何が出るのか",
        figure: "1回の計算",
        cards: [
          { kind: "see", say: "豆LLMが、文章を1[[token|トークン]]（切り分けた一片）ずつ書いています。" },
          { kind: "guess", key: "pick", say: "この続きに来るトークンは、どれでしょう。", options: ["大根", "いも", "魚"] },
          { kind: "see", say: "448種類の候補すべてに、確率が付いています。濃いマスほど、高い確率です。" },
          { kind: "touch", say: "棒の札を押すと、そのトークンが続きになります。文章を伸ばしてください。", goals: [{ id: "grow", t: "5トークン伸ばす" }, { id: "odd", t: "1位以外の棒を選ぶ" }] },
          { kind: "got", say: "[[llm|LLM]]が1回の計算で出すのは、<mark>次のトークンの確率の一覧</mark>です。", sub: "LLMは、大規模言語モデルの略です。この教材では、短く「モデル」とも呼びます。", big: { as: "same", t: "GPT-2なら、50,257個の候補すべてに確率が付きます。" }, work: "確率が高い答えは「もっともらしい」だけです。正しいかどうかは、別に確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, name = (id) => `「${tok.vocab[id]}」`;
          const TEXT = "ある日、太郎は畑へ行きました。畑で太郎は", OPT = ["大根", "いも", "魚"].map((t) => tok.encode(t)[0]);
          const probs = M.softmax(model.run([tok.bos, ...tok.encode(TEXT)]).logits), best = M.argmax(probs);
          // 見る・予想する・方眼で使う図: 札の列 → 豆LLM → 確率の棒 (か、語彙の方眼)
          const strip = F.tokens({ label: "読ませる文章" }), pipe = F.pipe(), bars = F.bars({ tok, n: 5 }), grid = F.vocab({ tok });
          const wait = h("p.l-next-wait", { "aria-label": "豆LLMの計算は、予想のあとで" }, "？"), outName = h("span", "次に来るトークンの確率");
          const demo = F.scene("next-run", F.part([F.tag("渡す"), "読ませる文章"], strip), pipe, F.part([F.tag("返る"), outName], wait, bars, grid));
          // さわるで使う図: 棒を押すと、そのトークンが後ろに付く
          const w = F.writer({ tok, model, start: "ある日、花子は", n: 4, onPick: ({ id, top, count }) => {
            ctx.count("grow", `${Math.min(count, 5)}/5`);
            if (count >= 5) ctx.done("grow");
            if (id !== top) ctx.done("odd");
            if (w.ended) return ctx.result("〔終〕を選んだので、文章はここで終わりです。「最初から」で、やり直せます。");
            const p = w.probs(), now = M.argmax(p);
            if (id !== top) ctx.result(h("i", name(id)), "は1位ではありませんでした。豆LLMは、それも読んで、続きを計算します。");
            else ctx.result(h("i", name(id)), "を付けて、計算し直しました。次の1位は", h("b", name(now) + fmt.pct(p[now])), "です。");
          } });
          const play = F.scene("next-run", F.part([F.tag("渡す"), "読ませる文章"], w.strip), w.pipe, F.part([F.tag("返る"), "次に来るトークンの確率"], w.bars, w.end), w.tools);
          // 分かるで使う、まとめの図: 文章 → 1回の計算 → 448個の候補すべての確率。語彙の番号の順に、1本ずつ立てる
          const said = F.tokens({ label: "読ませた文章", small: true }), hill = h("div.l-next-hill.l-next-art");
          said.set(tiles(tok, TEXT), { blank: true, tail: 4 });
          const high = M.top(probs, 3).map((x) => x.id), few = Array.from(probs).filter((p) => p < 0.001).length;
          const rise = () => {
            const W = Math.floor(hill.getBoundingClientRect().width);
            if (!W) return;
            const wide = W >= 480, H = wide ? 190 : W < 340 ? 126 : 142, y0 = H - 21, k = (y0 - 5) / probs[best], x = (id) => 3 + ((id + 0.5) * (W - 6)) / probs.length, P = M.pen("hill"), line = wide ? 20 : 16;
            const g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `候補${probs.length}個の確率を、1本ずつの棒にした図。高いのは、${high.map((id) => name(id) + fmt.pct(probs[id])).join("、")}。${few}個は0.1%未満` });
            const word = (t, tx, y, cls) => g.append(s("text", { x: tx, y, class: cls }, t));
            g.append(s("path.all", { d: Array.from(probs, (_, id) => `M${x(id).toFixed(2)} ${y0}v-4`).join("") }));
            probs.forEach((p, id) => { if (p * k > 4) g.append(s("path", { class: id === best ? "one top" : "one", d: `M${x(id).toFixed(1)} ${y0}V${(y0 - p * k).toFixed(1)}` })); });
            g.append(s("path.base", { d: P.line(0, y0, W, y0, 0.5) + P.line(1, y0 + 12, W / 2 - (wide ? 62 : 54), y0 + 12, 0.5) + P.line(W / 2 + (wide ? 62 : 54), y0 + 12, W - 1, y0 + 12, 0.5) + P.head(1, y0 + 12, -1, 0, 6) + P.head(W - 1, y0 + 12, 1, 0, 6) }));
            high.forEach((id, n) => { const y = y0 - probs[id] * k + (n ? 6 : 12), tx = x(id) + (n ? 7 : -8), side = n ? "" : " end"; word(tok.vocab[id], tx, y, "name" + side); word(fmt.pct(probs[id]), tx, y + line, "num" + side); });
            word(`${few}個は0.1%未満`, W * 0.29, y0 - 12, "hint mid"); word(`候補 ${probs.length}個`, W / 2, y0 + 17, "hint mid");
            put(hill, g);
          };
          new ResizeObserver(rise).observe(hill);
          const sum = F.scene("next-sum", said, h("p.l-next-once", F.arrow({ dir: "down", len: 18 }), plate(), "1回の計算", F.arrow({ dir: "down", len: 18, tone: "shu" })), hill);
          const el = h("div", demo, play, sum);

          let run = 0; // 自動で書く動きの番号。変わると止まる
          const auto = async () => {
            const me = ++run, alive = () => me === run && !ctx.signal.aborted, pick = M.sampler();
            while (alive()) {
              const ids = [tok.bos, ...tok.encode("ある日、太郎は")], first = ids.length, r = model.run(ids);
              let logits = r.logits;
              const paint = (fresh) => strip.set(ids.slice(1).map((id, i) => ({ t: tok.vocab[id], kind: i + 1 >= first ? "auto" : "given", fresh: fresh && i === ids.length - 2 })), { blank: "wait" });
              paint(); bars.update(M.softmax(logits));
              if (M.calm()) return; // 動きを減らす設定では、最初の状態だけを見せる
              while (alive()) {
                await M.sleep(900); if (!alive()) return;
                const { id, probs: p } = pick(logits), list = M.top(p, 5).map((x) => x.id);
                if (!list.includes(id)) list[4] = id;
                bars.update(p, { ids: list, hot: id, dim: (x) => x !== id });
                await M.sleep(520); if (!alive()) return;
                const from = bars.row(id)?.tile.getBoundingClientRect();
                ids.push(id); paint();
                await F.fly(from, strip.last); if (!alive()) return;
                if (id === tok.eos || ids.length > 11) break;
                pipe.run(); logits = model.step(r.cache, id);
                await M.sleep(260); if (!alive()) return;
                bars.update(M.softmax(logits));
              }
              await M.sleep(2400);
            }
          };
          const fixed = () => strip.set(tiles(tok, TEXT), { blank: "wait" });
          /** 予想のあとに見せる棒: 上位4つと、学ぶ人の予想 */
          const shown = (k) => { const ids = M.top(probs, 4).map((x) => x.id); if (!ids.includes(OPT[k])) ids.push(OPT[k]); return ids; };
          const tell = (k) => {
            const mine = OPT[k], second = M.top(probs, 2)[1];
            if (mine === best) ctx.result("豆LLMの1位も", h("b", name(best) + fmt.pct(probs[best])), "でした。2位の", h("b", name(second.id) + fmt.pct(second.p)), "と、分かれています。");
            else ctx.result("豆LLMの1位は", h("b", name(best) + fmt.pct(probs[best])), "。あなたの", h("i", name(mine)), `は${fmt.pct(probs[mine])}でした。`);
          };
          return {
            el,
            to(i) {
              run++;
              const mode = ["auto", "quiz", "grid", "play", "sum"][i];
              demo.hidden = !["auto", "quiz", "grid"].includes(mode); play.hidden = mode !== "play"; sum.hidden = mode !== "sum";
              grid.el.hidden = mode !== "grid"; bars.el.hidden = mode === "grid"; wait.hidden = true;
              outName.textContent = mode === "grid" ? "448個すべての確率" : "次に来るトークンの確率";
              if (mode === "auto") auto();
              if (mode === "quiz") {
                fixed();
                const k = ctx.guess("pick");
                if (k == null) { bars.el.hidden = true; wait.hidden = false; } else { bars.update(probs, { ids: shown(k), hot: best, mine: OPT[k] }); tell(k); }
              }
              if (mode === "grid") { fixed(); grid.update(probs); }
              if (mode === "play") ctx.count("grow", `${Math.min(w.count, 5)}/5`);
            },
            async pick(key, k) {
              wait.hidden = true; bars.el.hidden = false; bars.clear();
              pipe.busy(true);
              if (!M.calm()) await M.sleep(520);
              pipe.busy(false);
              if (ctx.signal.aborted || ctx.at !== 1) return;
              pipe.run();
              bars.update(probs, { ids: shown(k), hot: best, mine: OPT[k], grow: true });
              tell(k);
            },
          };
        },
        more: { title: "「次を当てる」という考えは、昔からある", html: `<p>情報理論で知られるシャノンは1951年、人に英文の次の文字を当ててもらい、英語にどれくらい規則性があるかを見積もりました。当てたのは文字で、いまのLLMのトークンとは違いますが、「言葉の規則は、次を当てる力に表れる」という考え方は同じです。</p>
<p>隠した部分を少しずつ埋めていく、拡散型の言語モデルも研究されています。この教材では、広く使われている「次のトークンを当てる」型を扱います。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "loop",
        title: "選んでは、また読む",
        figure: "くり返しの輪",
        cards: [
          { kind: "see", say: "計算1回で決まるのは1トークン。くじで選んで付け、また読みます。" },
          { kind: "guess", key: "end", say: "このくり返しは、どう終わるでしょう。", options: ["「終わり」の札が出る", "決まった長さで切る", "人が止める"] },
          { kind: "touch", say: "同じ書き出しでもう1話書かせると、同じ話になるでしょうか。", goals: [{ id: "again", t: "2つの話を見比べる" }] },
          { kind: "got", say: "長い文章も、<mark>1トークン選んでは付け足す、そのくり返し</mark>です。", sub: "[[eos|「終わり」のトークン]]が選ばれると、止まります。", big: { as: "same", t: "返事が少しずつ表示されるのは、この順に作られているからです。" }, work: "同じ依頼でも、答えは毎回変わる前提で使います。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, START = "雨の日、直子は", given = tok.encode(START).length, LIMIT = 100;
          // くり返しの輪: ①読む (札の列) → ②確率を出す (棒) → ③1つ選ぶ (くじの帯) → ④後ろに付けて、また読む
          const strip = F.tokens({ label: "いまの文章", small: true }), bars = F.bars({ tok, n: 3, small: true }), lot = F.lot({ tok });
          const loop = F.loop({ label: "くり返しの輪：読む、確率を出す、1つ選ぶ、後ろに付けて、また読む", back: "後ろに付けて、また読む" });
          const s1 = loop.step("読む", strip), s2 = loop.step("確率を出す", bars), s3 = loop.step("1つ選ぶ", lot);
          const climb = h("div.l-next-climb", { role: "group", "aria-label": "文章を読み、確率に従って1つ選び、後ろに付けて、また読む。3回くり返した様子" });
          st.done ??= []; // 書き終えた話 (トークンの番号の並び)
          let ids, cache, logits, made = 0, gen = 0, busy = false, owner = 0; // gen: 書いている話の番号 (変わると、途中の動きは止まる) / owner: いま図を動かしている操作の番号
          const take = () => { busy = true; one.disabled = true; again.disabled = true; return ++owner; };
          const free = (me) => { if (me === owner) { busy = false; one.disabled = false; again.disabled = false; } };
          const stop = () => { gen++; owner++; busy = false; one.disabled = false; again.disabled = false; loop.on(-1); };
          const over = () => ids[ids.length - 1] === tok.eos || ids.length > LIMIT;
          /** いまの文章。長くなったら前をまとめて、いつも2行までに収める (図の高さを変えない) */
          const paint = (fresh) => {
            const list = ids.slice(1).map((id, i) => ({ t: tok.vocab[id], kind: i >= given ? "auto" : "given", fresh: fresh && i === ids.length - 2 }));
            for (let n = 14; n > 3; n--) { strip.set(list, { blank: !over(), tail: n }); if (strip.el.offsetHeight < 84) break; }
            s1.side(`${ids.length - 1}トークン`);
          };
          const begin = () => {
            gen++; ids = [tok.bos, ...tok.encode(START)]; made = 0;
            const r = model.run(ids); cache = r.cache; logits = r.logits;
            const p = M.softmax(logits);
            paint(); bars.update(p); lot.update(p); loop.on(-1); s2.side("計算 0回"); s3.side();
          };
          /** 1周まわす。pace は1段階の長さ (ミリ秒)。100より短ければ、段階ごとには止まらず、1周に1回だけ待つ。0 なら待たない。続けられるなら true を返す */
          const turn = async (pace) => {
            const me = gen, gone = async (last) => { if (pace >= 100 || (pace && last)) await M.sleep(pace); return me !== gen || ctx.signal.aborted; };
            loop.on(0); lot.clear(); s3.side(); if (await gone()) return false;
            const p = M.softmax(logits), top3 = M.top(p, 3).map((x) => x.id);
            loop.on(1); bars.update(p, { ids: top3 }); lot.update(p); s2.side(`計算 ${made + 1}回目`); if (await gone()) return false;
            const id = lot.drop(Math.random()); // 0〜1の数を1つ引き、帯の上に落とす。幅の広いトークンほど当たりやすい
            if (!top3.includes(id)) top3[2] = id;
            loop.on(2); bars.update(p, { ids: top3, hot: id, dim: (x) => x !== id }); s3.side(h("span.l-next-hit", "選ばれた", F.tk(tok.vocab[id], "auto sm"), fmt.pct(p[id]))); if (await gone()) return false;
            loop.on(3); ids.push(id); made++; paint(pace > 0);
            if (!over()) logits = model.step(cache, id);
            if (await gone(true)) return false;
            if (over()) { loop.on(-1); return false; }
            return true;
          };
          const finish = () => { if (over() && !st.done.length) st.done.push(ids.slice()); };
          /** 終わりまで続けて回す */
          const runAll = async (pace) => {
            if (busy) return;
            const me = take(), g = gen;
            let k = 0;
            while (await turn(pace)) if (!pace && ++k % 6 === 0) await M.frame();
            free(me);
            if (g === gen && !ctx.signal.aborted) finish();
          };
          const one = F.push("1周まわす", async () => {
            if (busy) return;
            if (over()) begin();
            const me = take(), g = gen;
            await turn(M.calm() ? 0 : 520);
            free(me);
            if (g === gen && !ctx.signal.aborted) finish();
          }, { fill: true, icon: "replay" });
          /** 書き終えた話を、輪の図に戻す。帯には、最後に選ばれたものを示す */
          const load = (x) => {
            ids = x.slice(); made = ids.length - 1 - given;
            const p = M.softmax(model.run(ids.slice(0, -1)).logits), last = ids[ids.length - 1], top3 = M.top(p, 3).map((t) => t.id);
            if (!top3.includes(last)) top3[2] = last;
            paint(); bars.update(p, { ids: top3, hot: last, dim: (t) => t !== last }); lot.update(p); lot.mark(last);
            loop.on(-1); s2.side(`計算 ${made}回`); s3.side(h("span.l-next-hit", "選ばれた", F.tk(tok.vocab[last], "auto sm"), fmt.pct(p[last])));
          };
          const said = () => {
            const a = st.done[0], k = ctx.guess("end");
            if (a[a.length - 1] === tok.eos) ctx.result(["予想どおり、", "長さを決めなくても、", "人が止めなくても、"][k], h("b", "〔終〕"), "が出て止まりました。「終わり」も候補の1つです。");
            else ctx.result(`ここでは、${LIMIT}トークンで切りました。ふつうは、〔終〕が選ばれて止まります。`);
          };

          /* 見比べの図: 同じ書き出しが、くじで2つに分かれて、別の話になる。
             d は、話が分かれる位置。それまでに同じだったトークンは、分かれる前の列に付く */
          const trunk = F.tokens({ label: "2つの話の、同じ所", small: true });
          const branch = () => { const tile = h("p.l-next-leaf"), no = h("span"), n = h("small"), text = h("p"); return { tile, el: h("div.l-next-tale", h("h4", no, n), text), set(x, d, name, live) {
            const id = x?.[d];
            this.el.classList.toggle("empty", !x);
            put(tile, id == null ? F.blank({ small: true, wait: !!x }) : F.tk(tok.vocab[id], "auto sm"));
            no.textContent = name; n.textContent = x ? `計算 ${x.length - 1 - given}回` : "";
            text.textContent = x ? x.slice(d + 1).filter((id) => id !== tok.eos).map((id) => tok.vocab[id]).join("") : "？";
            text.classList.toggle("live", !!live); // 書いているあいだは、いま書いている所 (下) を見せる
            text.scrollTop = live ? text.scrollHeight : 0;
          } }; };
          const left = branch(), right = branch(), limbs = h("div.l-next-limbs", F.cap("くじ"));
          const fork = h("div.l-next-fork", { role: "group", "aria-label": "同じ書き出しから、くじで分かれた2つの話" }, trunk.el, limbs, left.tile, right.tile, left.el, right.el);
          const limb = wires(limbs, (P) => { const w = limbs.clientWidth, x = (v) => w / 2 + v * (w / 4 + 2); return [-1, 1].map((v) => [M.stroke(P.through([[x(v * 0.06), 1], [x(v * 0.2), 9], [x(v * 0.8), 9], [x(v * 0.97), 16], [x(v), 24]]), v > 0 && !limbs.classList.contains("both") ? "soft" : ""), M.stroke(P.head(x(v), 26, 0, 1, 7), v > 0 && !limbs.classList.contains("both") ? "soft" : "")]); });
          /** 2つの話が分かれる位置。最後まで同じなら -1。書いている途中 (live) で、まだ分かれていなければ、次に書く位置 */
          const split = (a, b, live) => { let d = given + 1; while (d < a.length && d < b.length && a[d] === b[d]) d++; return d < a.length || (live && d >= b.length) || d < b.length ? d : -1; };
          /** 見比べの図を描く。b を渡すと、いちばん新しい話と b (書いている途中の話) を並べる。省くと、書き終えた新しい2話を並べる */
          const pair = (b, live) => {
            const n = st.done.length, a = st.done[b ? n - 1 : Math.max(0, n - 2)], z = b || (n > 1 ? st.done[n - 1] : null), no = b ? n : Math.max(1, n - 1), at = z ? split(a, z, live) : given + 1, d = at < 0 ? given + 1 : at;
            trunk.set(a.slice(1, d).map((id, i) => ({ t: tok.vocab[id], kind: i >= given ? "auto" : "given" })), { tail: 7 });
            left.set(a, d, `${no}話目`); right.set(z, d, `${no + 1}話目`, live);
            limbs.classList.toggle("both", !!z && (!live || d < z.length)); limb();
            return at;
          };
          const told = (d) => ctx.result(d < 0 ? "めずらしく、同じ話になりました。もう一度書かせてみてください。" : [h("b", `${d - given}トークン目`), "で、話が分かれました。くじなので、毎回違う話になります。"]);
          const again = F.push("もう1話書かせる", async () => {
            if (busy) return;
            const me = take(), g = ++gen, x = [tok.bos, ...tok.encode(START)], r = model.run(x), pick = M.sampler();
            let lg = r.logits;
            while (x[x.length - 1] !== tok.eos && x.length <= LIMIT) {
              const { id } = pick(lg);
              x.push(id);
              if (id !== tok.eos) lg = model.step(r.cache, id);
              if (!M.calm()) { pair(x, true); await M.sleep(26); if (g !== gen || ctx.signal.aborted) return free(me); }
            }
            const d = pair(x);
            st.done.push(x);
            free(me);
            ctx.done("again"); told(d);
          }, { fill: true, icon: "plus" });

          /* まとめの図: 1話目の、はじめの3回。文章を読む → 確率の帯から1つ選ぶ → 後ろに付ける。付くたびに、文章が1トークンずつ伸びる */
          const step = (no, t) => h("span.l-next-step", h("span.f-no", no), t);
          let hits = []; // [選ばれた区切り, 付いた札] の並び
          const drops = wires(climb, (P, at) => hits.map(([from, to]) => { const a = at(from), z = at(to), v = Math.sign(z.cx - a.cx); return [M.stroke(P.through([[a.cx, a.b + 1], [a.cx + v, a.b + 6], [z.cx - v * 6, z.y - 10], [z.cx, z.y - 4]]), "shu"), M.stroke(P.head(z.cx, z.y - 2, 0, 1, 7), "shu")]; }));
          const stairs = () => {
            const x = st.done[0], n = Math.min(3, x.length - 1 - given), rows = [];
            hits = [];
            for (let k = 0; k <= n; k++) {
              const line = F.tokens({ label: k ? `${k}回目のあとの文章` : "はじめの文章", small: true });
              line.set([{ t: START, kind: "given" }, ...x.slice(given + 1, given + 1 + k).map((id, i) => ({ t: tok.vocab[id], kind: i === k - 1 ? "auto now" : "auto" }))]);
              if (k) hits[k - 1].push(line.last);
              rows.push(h("div.l-next-rung", line.el, k === 0 ? [step(1, "読む"), step(2, "確率を出す")] : k === 1 ? [step(3, "選ぶ"), step(4, "付ける")] : k < n ? h("span.l-next-step", F.icon("replay"), "もう一度") : h("span.l-next-step", "…")));
              if (k === n) break;
              const lot = F.lot({ tok, min: 0.05 });
              lot.update(M.softmax(model.run(x.slice(0, given + 1 + k)).logits)); lot.mark(x[given + 1 + k]);
              hits.push([lot.el.querySelector(".hit") || lot.el]);
              rows.push(lot.el);
            }
            put(climb, rows);
            drops();
          };

          return {
            el: F.scene("next-loop", loop, fork, climb),
            async to(i) {
              const first = !ids;
              loop.el.hidden = i >= 2; fork.hidden = i !== 2; climb.hidden = i !== 3;
              stop();
              if (i === 0) {
                ctx.tools(one);
                if (first || over()) begin();
                if (first && !M.calm()) M.sleep(700).then(() => { if (!ctx.signal.aborted && ctx.at === 0 && made === 0 && !busy) one.click(); }); // 開いたら、まず1周まわして見せる
                return;
              }
              if (i === 1) {
                const k = ctx.guess("end");
                if (k != null && st.done.length) { load(st.done[0]); said(); return; }
                if (first || over()) begin();
                if (k != null) { await runAll(0); if (st.done.length && !ctx.signal.aborted && ctx.at === 1) said(); }
                return;
              }
              if (i === 2) {
                ctx.tools(again);
                if (!st.done.length) { begin(); await runAll(0); }
                if (ctx.signal.aborted || ctx.at !== 2) return;
                const d = pair(null);
                if (st.done.length > 1) told(d);
              }
              if (i === 3) {
                if (!st.done.length) { begin(); await runAll(0); }
                if (st.done.length && !ctx.signal.aborted && ctx.at === 3) stairs();
              }
            },
            async pick() {
              await runAll(M.calm() ? 0 : 16);
              if (!ctx.signal.aborted && ctx.at === 1 && st.done.length) said();
            },
          };
        },
        more: { title: "先のことは、何も考えていないのか", html: `<p>出力が1トークンずつだからといって、先を見ていないとは限りません。Anthropicは2025年に、Claude 3.5 Haikuが韻を踏む詩を書くときの、内部の動きを調べました。すると、2行目を書き始める前に、行末に置く語の候補を用意している証拠が見つかりました。</p><p>「1トークンずつ出す」ことと「内部で先を見込んで計算する」ことは、両立します。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "context",
        title: "文脈を変えると、予想も変わる",
        figure: "左右の文章を比べる",
        cards: [
          { kind: "see", say: "川の話なので、「大きな」の続きは「魚」です。ほとんど迷っていません。" },
          { kind: "guess", key: "field", say: "右は、「川」を「畑」に入れかえただけの文章です。1位は何になるでしょう。", options: ["魚", "大根", "きのこ"] },
          { kind: "touch", say: "藍色の札を押すと場所が替わります。「きのこ」が1位の場所を探してください。", goals: [{ id: "find", t: "「きのこ」を1位にする" }] },
          { kind: "touch", say: "左右は同じ文章です。右の名前の札を押して替えると、棒は動くでしょうか。", goals: [{ id: "name", t: "名前だけを入れかえる" }] },
          { kind: "got", say: "モデルは同じままです。変えたのは、<mark>読ませた文章だけ</mark>です。", sub: "読ませる文章の全体が、[[context|コンテキスト（文脈）]]です。", big: { as: "same", t: "プロンプトもRAGも、コンテキストを変えて答えを変える方法です。" }, work: "答えが外れたら、渡す文章に足りないものを探します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, name = (id) => `「${tok.vocab[id]}」`;
          const PLACES = ["川", "畑", "海", "市場", "森"], NAMES = ["太郎", "花子", "勇太"], LIST = ["魚", "きのこ", "大根", "いも", "りんご"].map((t) => tok.encode(t)[0]); // LIST: どの場所でも、1%を超えるトークンは、この5つに入る
          const line = (n, p) => `${NAMES[n]}は${PLACES[p]}で大きな`;
          const memo = new Map(), dist = (n, p) => { const k = n + "," + p; if (!memo.has(k)) memo.set(k, M.softmax(model.run([tok.bos, ...tok.encode(line(n, p))]).logits)); return memo.get(k); };
          // 図: 左右に1つずつ、場面の絵と文章。まん中の、たった1つの豆LLMが両方を読み、次のトークンの確率を、左右に伸びる棒で返す
          const half = (label) => { const art = h("div.l-next-spot"), strip = F.tokens({ label, small: true }); return { art, strip, el: h("div.l-next-half", art, strip.el) }; };
          const L = half("左の文章"), R = half("右の文章"), two = h("div.l-next-pair", L.el, R.el), box = F.box({ sub: "モデルは同じ" });
          const curve = (d) => { const P = M.pen("curve" + d), x = (v) => (d > 0 ? v : 60 - v); return M.sketch(60, 46, {}, M.stroke([P.through([[x(8), 0], [x(9), 16], [x(21), 24], [x(53), 24]]), P.head(x(55), 24, d, 0, 8)], "go")); };
          const inL = curve(1), inR = curve(-1), hub = h("div.l-next-hub", inL, box.el, inR);
          const wing = (s) => {
            const bar = h("i"), val = h("span"), el = h(`div.l-next-wing.${s}`, bar, val);
            return { el, set(p, best) { el.classList.toggle("off", p == null); el.classList.toggle("best", !!best); el.classList.toggle("wide", p > 0.5); el.style.setProperty("--p", (p || 0).toFixed(4)); val.textContent = p == null ? "" : fmt.pct(p); } };
          };
          const rows = LIST.map((id) => { const l = wing("l"), r = wing("r"), tile = F.tk(tok.vocab[id], "sm"); return { id, l, r, tile, els: [l.el, h("div.l-next-mid", tile), r.el] }; });
          const wait = h("p.l-next-later", "？"), wings = h("div.l-next-wings", { role: "img" }, rows.map((x) => x.els), wait);
          const el = F.scene("next-two", h("div.l-next-two", two, hub, h("p.l-next-out", F.arrow({ len: 17 }), F.cap("確率を出す")), wings));
          let mode = 0, a = [0, 0], b = null, open = true; // a, b: 左右の文章の [名前, 場所] (b がなければ、右はまだ空) / open: 右の確率を見せてよい
          const turn = (what) => (what === "p" ? 1 + (b[1] % (PLACES.length - 1)) : 1 + (b[0] % (NAMES.length - 1))); // 次の場所と、次の名前。左と同じ「川」と「太郎」には戻らない
          const words = (o, side, fresh) => tok.split(line(...o)).map((t) => {
            const what = t === PLACES[o[1]] ? "p" : t === NAMES[o[0]] ? "n" : "", mine = side === "r" && what && (what === "n" ? mode === 3 : mode < 3);
            if (!mine) return { t, kind: "given" };
            if (mode < 2 || mode > 3) return { t, kind: "mine", ring: mode === 1, fresh: fresh === what };
            const list = what === "p" ? PLACES : NAMES;
            return { t, kind: "mine", fresh: fresh === what, onClick: () => change(what), label: `${what === "p" ? "場所" : "名前"}「${t}」。押すと「${list[turn(what)]}」に入れかわります` };
          });
          const draw = (fresh) => {
            const pa = dist(...a), pb = b && open ? dist(...b) : null, ta = M.argmax(pa), tb = pb && M.argmax(pb), short = mode === 4, mine = mode === 1 && ctx.guess("field") != null ? LIST[[0, 2, 1][ctx.guess("field")]] : null;
            put(L.art, place(PLACES[a[1]])); put(R.art, b ? place(PLACES[b[1]]) : h("div.l-next-blank", "？"));
            L.strip.set(words(a, "l"), { blank: true });
            if (b) R.strip.set(words(b, "r", fresh), { blank: true }); else R.strip.set(tok.split(line(0, 0)).map((t) => (t === "川" ? { t: "？", kind: "l-next-hole" } : { t, kind: "given" })));
            inR.style.visibility = b ? "" : "hidden"; wait.hidden = !b || open;
            for (const x of rows) {
              x.els.forEach((e) => (e.hidden = short && ![0, 2, 3].includes(LIST.indexOf(x.id)))); // まとめでは、魚・大根・いもの3段だけにする
              x.l.set(pa[x.id], x.id === ta); x.r.set(pb && pb[x.id], x.id === tb); x.tile.classList.toggle("mine", x.id === mine);
            }
            const say = (p) => LIST.map((id) => `${tok.vocab[id]} ${fmt.pct(p[id])}`).join("、");
            wings.setAttribute("aria-label", `次のトークンの確率。左「${line(...a)}」は、${say(pa)}。` + (pb ? `右「${line(...b)}」は、${say(pb)}。` : "右は、まだ計算していない。"));
          };
          const run = () => { if (M.calm()) return; hub.classList.remove("draw"); void hub.offsetWidth; hub.classList.add("draw"); box.run(); };
          function change(what) {
            const focus = document.activeElement?.closest?.(".f-tks") === R.strip.el;
            if (what === "p") b[1] = st.p = turn("p"); else b[0] = turn("n");
            draw(what); run();
            if (focus) R.strip.tiles.find((e) => e.matches("button"))?.focus({ preventScroll: true });
            const pa = dist(...a), pb = dist(...b), top = M.argmax(pb);
            if (what === "p") {
              if (tok.vocab[top] === "きのこ") ctx.done("find");
              ctx.result("右を", h("i", `「${PLACES[b[1]]}」`), "にすると、1位は", h("b", name(top) + fmt.pct(pb[top])), top === M.argmax(pa) ? "で、左の「川」と同じです。" : "です。");
            } else {
              const move = Math.max(...LIST.map((id) => Math.abs(pa[id] - pb[id]))) * 100;
              ctx.done("name");
              ctx.result(h("i", `「${NAMES[b[0]]}」`), "にしても、1位は", h("b", name(top)), `のまま。棒の動きは、最大で${move < 0.05 ? "0.1ポイント未満" : move.toFixed(1) + "ポイント"}です。`);
            }
          }
          const tell = (k) => {
            const pa = dist(0, 0), pb = dist(0, 1), t = M.top(pb, 2), fish = LIST[0], one = () => h("b", name(t[0].id) + fmt.pct(t[0].p));
            if (k === 1) ctx.result("予想どおり、1位は", one(), `です。「魚」は${fmt.pct(pa[fish])}から${fmt.pct(pb[fish])}に下がりました。`);
            else ctx.result("1位は", one(), "、2位は", h("b", name(t[1].id) + fmt.pct(t[1].p)), `。${k === 0 ? "「魚」は" + fmt.pct(pb[fish]) + "に下がりました" : "「きのこ」は" + fmt.pct(pb[LIST[1]]) + "でした"}。`);
          };
          return {
            el,
            to(i) {
              const k = ctx.guess("field"), p = st.p ?? 1;
              mode = i; open = i !== 1 || k != null; box.busy(false); box.sub(i ? "モデルは同じ" : "小さな本物のLLM"); two.classList.toggle("push", i === 2 || i === 3);
              a = [0, i === 3 ? p : 0]; b = i === 0 ? null : i === 2 ? [0, p] : i === 3 ? [0, p] : [0, 1];
              draw();
              if (i === 1 && k != null) tell(k);
            },
            async pick(key, k) {
              box.busy(true);
              if (!M.calm()) await M.sleep(420);
              if (ctx.signal.aborted || ctx.at !== 1) return;
              box.busy(false); open = true;
              run(); draw(); tell(k);
            },
          };
        },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "size",
        title: "骨組みは同じ、大きさが違う",
        figure: "重みの数を広さで比べる",
        cards: [
          { kind: "see", say: "[[parameter|重み（パラメーター）]]は、学習で決まる数です。豆LLMには387,744個あります。" },
          { kind: "guess", key: "gpt3", say: "GPT-3の重みは1,750億個。同じ方眼紙なら、一辺はどれくらいでしょう。", options: ["約6メートル", "約60メートル", "約420メートル"] },
          { kind: "touch", say: "つまみを動かして、4つのモデルを見比べてください。", goals: [{ id: "zoom", t: "いちばん大きな正方形を見る" }] },
          { kind: "got", say: "豆LLMも大きなモデルも、<mark>計算の骨組みは同じで、重みの数が桁違い</mark>です。", big: { as: "partly", t: "できることは、規模で変わります。[[ch:scale]]で確かめます。" }, work: "大きなモデルほど時間と費用がかかるので、仕事に合う大きさを選びます（[[no:eval]]）。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), st = ctx.state;
          const NEAR = 0.8, FAR = 520, END = 850, at = (v) => NEAR * (END / NEAR) ** (v / 100), pos = (m) => Math.max(0, Math.min(100, (Math.log(m / NEAR) / Math.log(END / NEAR)) * 100)); // つまみの位置と、窓の縦に入る長さ (メートル)
          // 豆LLMの重みのうち、はじめの144個。拡大鏡の中に、値の大きさを濃さで描く
          const some = Array.from(model.w.wte.slice(0, 144)), top = Math.max(...some.map(Math.abs));
          // 斜線は、正方形と一緒に縮む (一辺を1とした場所で、先に決めておく)
          const unit = MODELS.map((_, i) => { const P = M.pen("sq" + i), n = i ? 26 : 34; let d = ""; for (let j = 1; j < n * 2; j++) { const o = (j + P.j(0.2)) / n, a = Math.max(0, o - 1), b = Math.min(1, o); d += `M${a.toFixed(3)} ${(1 - (o - a)).toFixed(3)}L${b.toFixed(3)} ${(1 - (o - b)).toFixed(3)}`; } return d; });
          /* 図: 左の窓に、左下の角をそろえた正方形。右に、名札の列 (大きい順)。
             名札は、どの高さから見ても消えず、重ならない。大きすぎて窓に入らないものは、名札だけが上で待つ */
          const LIST = [MODELS[3], MODELS[2], ["サッカー場", 0, 105, 68], MODELS[1]].map(([name, n, w = side(n), high = side(n)]) => ({ name, n, w, high }));
          const box = h("div.l-next-size.l-next-art");
          let view = NEAR, anim = 0, names = false, count = false; // names: 名札の列を出す / count: 名札の数を、一辺の長さから重みの数に替える
          const draw = () => {
            const W = Math.floor(box.getBoundingClientRect().width);
            if (!W) return;
            const wide = W >= 480, R = W - (wide ? 156 : 108), H = Math.round(Math.max(200, Math.min(380, W * 0.84))), x0 = 12, y0 = H - 22, k = (y0 - 14) / view, bean = side(MODELS[0][1]) * k, near = bean > (wide ? 140 : 114); // near: 豆LLMが、名前を中に書けるほど大きい
            const win = s("svg", { width: R, height: H }), g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `重みの数を、正方形の広さで比べた図。見えている高さは約${len(view)}。` + MODELS.map(([name, n]) => `${name}は一辺${len(side(n))}、${fmt.big(n)}個`).join("。") + "。" }, s("rect.win", { x: 0.8, y: 0.8, width: R - 1.6, height: H - 1.6, rx: 5 }), win);
            const word = (to, t, x, y, cls = "") => to.append(s("text", { x, y, class: cls || null }, t)), line = (to, cls, d) => to.append(s("path", { class: cls, d }));
            // 大きいものから描く (小さいものが手前)。窓の外へ出た線は切れる
            for (let i = MODELS.length - 1; i >= 0; i--) {
              const sd = side(MODELS[i][1]) * k, tone = i ? "" : " shu";
              if (sd < 3) continue;
              if (sd > 6 && sd < H * 1.15) win.append(s("path", { class: "hatch" + tone, d: unit[i], transform: `translate(${x0} ${y0 - sd}) scale(${sd})`, "vector-effect": "non-scaling-stroke", style: { opacity: Math.max(0.25, Math.min(i ? 0.5 : 0.9, sd / 160)) } }));
              line(win, "sq" + tone, M.pen("sq" + i).rect(x0, y0 - sd, sd, sd, Math.min(1, sd / 60)));
            }
            const dash = (w, hh, seed) => { if (w * k >= 12 && hh * k <= H * 1.5) line(win, "ref", M.pen(seed).rect(x0, y0 - hh * k, w * k, hh * k, 0.6)); };
            dash(8, 8, "room"); dash(105, 68, "pitch");
            if (8 * k >= 34 && 8 * k < y0 - 6) word(win, "教室", Math.min(x0 + 8 * k + 6, R - 40), y0 - 8 * k + 19, "hint");
            if (1.7 * k >= 16 && 1.7 * k < y0 - 6) { // 大きさの目安に、身長1.7メートルの人
              const P = M.pen("man"), X = (m) => x0 + m * k, Y = (m) => y0 - m * k;
              line(win, "man", P.ring(X(1.35), Y(1.56), 0.13 * k, 0.14 * k, 0.5) + P.line(X(1.35), Y(1.42), X(1.35), Y(0.82), 0.5) + P.line(X(1.35), Y(0.82), X(1.17), Y(0), 0.5) + P.line(X(1.35), Y(0.82), X(1.54), Y(0), 0.5) + P.line(X(1.35), Y(1.3), X(1.06), Y(0.86), 0.5) + P.line(X(1.35), Y(1.3), X(1.64), Y(0.86), 0.5));
            }
            line(win, "ground", M.pen("scale").line(4, y0, R - 4, y0, 0.6) + M.pen("wall").line(x0, y0 + 6, x0, 10, 0.6));
            // 豆LLMの名前: 大きいうちは中に、小さくなったら地面の下に
            if (near) {
              win.append(s("rect.plate", { x: x0 + bean - (wide ? 134 : 114), y: y0 - bean + 5, width: wide ? 130 : 110, height: wide ? 26 : 22, rx: 3 }));
              word(win, `豆LLM ${len(side(MODELS[0][1]))}`, x0 + bean - 9, y0 - bean + (wide ? 24 : 21), "shu end");
              line(win, "ground", `M${x0} ${y0 + 9}h${(0.3 * k).toFixed(1)}M${x0} ${y0 + 5}v8M${(x0 + 0.3 * k).toFixed(1)} ${y0 + 5}v8`); word(win, (R - x0 - 0.3 * k > 126 ? "ものさし" : "") + "30センチ", x0 + 0.3 * k + 6, y0 + 15, "hint");
            } else {
              if (bean < 6) win.append(s("circle.dot", { cx: x0 + 1.5, cy: y0 - 1.5, r: 3.2 }));
              word(win, bean < 6 ? `↑ 豆LLMは、この点${count ? "。" + fmt.big(MODELS[0][1]) + "個" : ""}` : `↑ 豆LLM ${len(side(MODELS[0][1]))}`, x0 - 6, H - 6, "shu");
            }
            const cx = (R + W) / 2 + 2;
            if (near) { // 拡大鏡
              const r = wide ? 62 : 45, cy = names ? H - r - (wide ? 52 : 48) : H / 2 - 12, c = (r * 1.36) / 12, px = x0 + bean * 0.72, py = y0 - bean * 0.56, u = Math.hypot(cx - px, cy - py);
              line(g, "ground thin", M.pen("lens").line(px + ((cx - px) / u) * 5, py + ((cy - py) / u) * 5, cx - ((cx - px) / u) * r, cy - ((cy - py) / u) * r, 0.7));
              g.append(s("circle.ring", { cx: px, cy: py, r: 5 }), s("circle.lens", { cx, cy, r }), s("g.cells", some.map((x, j) => s("rect", { x: cx - c * 6 + (j % 12) * c, y: cy - c * 6 + Math.floor(j / 12) * c, width: c, height: c, "fill-opacity": (0.06 + (0.94 * Math.abs(x)) / top).toFixed(2) }))));
              word(g, "1ミリのマスに", cx, cy + r + (wide ? 19 : 18), "hint mid"); word(g, "重み1個ずつ", cx, cy + r + (wide ? 40 : 37), "hint mid");
            }
            if (names) {
              const one = wide ? 24 : 20, two = wide ? 42 : 36, gap = 4;
              const rows = LIST.map((x) => { const y = y0 - x.high * k, seen = y > 6; return { ...x, y, seen, x: Math.min(x0 + x.w * k, R - 1), hh: seen && x.n ? two : one }; });
              for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; r.t = Math.min(r.seen ? r.y - r.hh / 2 : -999, (rows[i + 1] ? rows[i + 1].t - gap : y0 + 10) - r.hh); } // 下から順に、四角の上の辺の高さへ置く
              rows.forEach((r, i) => { r.t = Math.max(r.t, i ? rows[i - 1].t + rows[i - 1].hh + gap : 4); }); // 上にはみ出した分は、押し戻す
              for (const r of rows) {
                const tx = R + 13, mid = r.t + r.hh / 2;
                if (!r.seen) { word(g, "↑ " + r.name, tx, mid + 5, "hint"); continue; }
                const d = M.pen("tie" + r.name).line(r.x, r.y, R + 9, mid, 0.6);
                line(g, "tie under", d); line(g, "tie", d); g.append(s("circle.knot", { cx: r.x, cy: r.y, r: 2.6 }));
                word(g, r.name, tx, r.n ? r.t + (wide ? 17 : 15) : mid + 5, r.n ? "name" : "");
                if (r.n) word(g, count ? fmt.big(r.n) + "個" : len(r.high), tx, r.t + (wide ? 36 : 32), "num");
              }
            }
            put(box, g);
          };
          new ResizeObserver(() => draw()).observe(box);
          const look = (v, o = {}) => { cancelAnimationFrame(anim); view = v; names = !!o.names; count = !!o.count; draw(); };
          /** そこまで、なめらかに離れる */
          const fly = (to, ms) => {
            cancelAnimationFrame(anim); names = true;
            return new Promise((ok) => {
              const from = Math.log(view), goal = Math.log(to), t0 = performance.now(), dur = M.calm() ? 0 : ms;
              const tick = (now) => { const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; view = Math.exp(from + (goal - from) * e); draw(); if (t < 1 && box.isConnected) anim = requestAnimationFrame(tick); else ok(); };
              anim = requestAnimationFrame(tick);
              setTimeout(ok, dur + 400); // 画面が裏に回って止まっても、先へ進める
            });
          };
          const far = () => { if (side(MODELS[3][1]) < view * 0.99) ctx.done("zoom"); };
          const zoom = ui.slider({ label: "離れて見る", min: 0, max: 100, step: 1, value: 0, show: (v) => "高さ " + len(at(v)), ends: ["机の上", "空の上"], onInput: (v) => { st.v = v; look(at(v), { names: true }); far(); } });
          const el = F.scene("next-size", box, zoom.el);
          const gpt3 = side(MODELS[2][1]), tell = (k) => ctx.result(k === 2 ? "そのとおりです。" : "もっと大きく、", "一辺は", h("b", `約${fmt.int(gpt3)}メートル`), `です。サッカー場が${Math.floor(gpt3 ** 2 / (105 * 68))}面入ります。`);
          return {
            el,
            to(i) {
              zoom.el.hidden = i !== 2;
              const k = ctx.guess("gpt3");
              if (i === 0) look(NEAR);
              if (i === 1) { look(k == null ? NEAR : FAR, { names: k != null }); if (k != null) tell(k); }
              if (i === 2) { const v = st.v ?? (k == null ? 0 : Math.round(pos(FAR))); zoom.set(v); look(at(v), { names: true }); far(); }
              if (i === 3) look(END, { names: true, count: true });
            },
            async pick(key, k) { await fly(FAR, 1500); if (!ctx.signal.aborted && ctx.at === 1) tell(k); }, // 離れていく動きで答えを見せてから、文で言う
          };
        },
        more: { title: "答えを、表から探しているのではない", html: `<p>図のGPT-2とLlama 3.1は、いちばん大きい版です。</p><p>モデルの中に、質問と答えの対応表はありません。あるのは重みという数の集まりだけで、文章が入るたびに計算して確率を出します。</p><p>その一方で、学習のときに何度も出てきた文章を、ほぼそのまま書けるほど覚えていることもあります。「丸ごと保存している」も「まったく覚えていない」も、正確ではありません。そのまま出る例は[[no:care]]、覚え方は[[no:layers]]と[[no:train]]で見ます。</p>` },
      },

      /* ---------------------------------------------------------------- 5節 */
      {
        id: "answer",
        title: "続きを書く機械が、質問に答える",
        figure: "練習した紙の山と、同じ質問",
        cards: [
          { kind: "see", say: "文章の続きを書く練習だけをした豆LLMです。この段階を[[pretraining|事前学習]]と呼びます。" },
          { kind: "guess", key: "raw", say: "この豆LLMに、質問をそのまま渡します。何と書くでしょう。", options: ["「農家です。」と答える", "「分かりません。」と書く", "別の質問を書く"] },
          { kind: "see", say: "質問と答えの手本でも練習させると、答えます。これを[[sft|指示学習]]と呼びます。" },
          { kind: "touch", say: "藍色の札で質問を変え、答えの裏側ものぞいてください。", goals: [{ id: "back", t: "裏側の文字列を見る" }, { id: "other", t: "質問を変える" }] },
          { kind: "got", say: "質問に答えるLLMも、<mark>1本の文字列の続きを書いている</mark>だけです。", sub: "答えの前に書く「考え」も、同じやり方です（[[no:reason]]）。", big: { as: "same", t: "会話のアプリも、裏側では印の付いた1本の文字列を渡しています。" }, work: "話題が変わったら、新しい会話で始めます。渡す文字列が短くなるからです（[[no:window]]）。" },
        ],
        async scene(ctx) {
          const [base, sft, rec] = await Promise.all([ctx.model("base"), ctx.model("sft"), ctx.records()]), tok = ctx.tok, st = ctx.state, V = M.village;
          const WHO = ["太郎", "花子", "直子", "大輔"], name = (id) => `「${tok.vocab[id]}」`;
          const write = (m, t, max = 30) => { const out = []; for (const { id } of m.generate([tok.bos, ...tok.encode(t)], { max, stop: tok.eos })) out.push(id); return out; };
          const memo = new Map();
          /** その人の仕事を聞いたときに、2つの豆LLMが書く続き (いちばん確率の高いトークンを選び続けたもの) */
          const calc = (k) => {
            if (!memo.has(k)) {
              const text = V.question(WHO[k], "job");
              memo.set(k, { text, a: write(base, text), b: write(sft, V.prompt(text)), p: M.softmax(sft.run([tok.bos, ...tok.encode(V.prompt(text))]).logits) });
            }
            return memo.get(k);
          };
          // 練習の例。どの文も、学習データに本当に出てくる。朱は、いまの豆LLMが書いた続き (「。」まで)
          const HEADS = ["ある日、太郎は", "太郎の仕事は", "急に雨が", "太郎は木の下で"].map((t) => { const out = write(base, t, 8), end = out.findIndex((id) => tok.vocab[id] === "。"); return { t, out: out.slice(0, end + 1).map((id) => tok.vocab[id]) }; });
          const ASKS = ["花子の好きな食べ物は何ですか。", "花子の仕事は何ですか。", "一郎の家はどこの近くですか。"]; // 学習データに本当にある1編の、はじめの3文。質問だけが並ぶ
          // 図: 質問 (藍) → 事前学習だけの豆LLM / 指示学習のあとの豆LLM → それぞれが書いた続き (朱)。下に、練習した紙の山
          const ask = F.tokens({ label: "質問" }), outA = F.tokens({ label: "事前学習だけの豆LLMが書いた続き", small: true }), outB = F.tokens({ label: "指示学習のあとの豆LLMが読んだ文字列と、書いた続き", small: true });
          const lane = (sub, how, out) => { const side = h("span.l-next-how", F.arrow({ len: 16, seed: sub }), F.cap(how)); return { side, out: out.el, el: h("div.l-next-lane", h("p.l-next-model", plate(), h("small", sub), side), out.el) }; };
          const A = lane("事前学習だけ", "そのまま渡す", outA), B = lane("指示学習のあと", "印を付けて渡す", outB);
          const cap = F.cap(""), page = h("div.l-next-page"), count = h("b"), pile = h("div.l-next-pile", h("p.l-next-up", F.arrow({ dir: "up", len: 20 }), cap), h("div.l-next-heap", page, h("div.l-next-edge", count)));
          const main = h("div.l-next-ask", ask.el, A.el, B.el, pile);
          /** 紙の山を描く。kind: "drill" 続きを書く練習 (n は、見せる行の数。done は、書き終えたトークンの数) / "asks" 質問だけの紙 / "pair" 質問と答えの手本 */
          const heap = (kind, n = 4, done = 99) => {
            let left = done;
            const row = (x) => { const k = Math.max(0, Math.min(x.out.length, left)); left -= x.out.length; return h("p", h("span.given", x.t), h("span", { class: k ? "wrote" : "wrote yet" }, k ? x.out.slice(0, k) : "？")); };
            put(page, kind === "drill" ? HEADS.slice(0, n).map(row) : kind === "asks" ? ASKS.map((t) => h("p", t)) : [h("p", F.tk("〔問〕", "sm"), "花子の仕事は何ですか。"), h("p", F.tk("〔答〕", "sm"), "画家です。", F.tk("〔終〕", "sm"))]);
            cap.textContent = { drill: "続きを書く練習", asks: "質問だけの紙でも練習した", pair: "手本でも練習" }[kind];
            count.textContent = kind === "pair" ? "質問と答えの手本" : `文章 ${fmt.int(rec.base.docs)}編`;
            pile.classList.toggle("tall", kind === "drill" && n > 2); pile.classList.toggle("low", kind === "pair");
          };
          // まとめの図: 裏側の1本の文字列。どこまでが渡した分で、どこからが書いた分か
          const given = F.tokens({ label: "渡した文字列", small: true }), wrote = F.tokens({ label: "豆LLMが書いた続き", small: true });
          const sum = h("div.l-next-tape", h("p.l-next-cut.ai", "渡した文字列"), given.el);
          const el = F.scene("next-ask", main, sum);
          let who = 0, mode = 0, job = 0;
          const outs = (ids, upto = ids.length) => ids.slice(0, upto).map((id, i) => ({ t: tok.vocab[id], kind: "auto", fresh: i === upto - 1 && upto < ids.length }));
          const drawAsk = () => ask.set(tok.split(calc(who).text).map((t) => (mode === 3 && t === WHO[who] ? { t, kind: "mine", onClick: change, label: `だれの仕事を聞くか：「${t}」。押すと「${WHO[(who + 1) % WHO.length]}」に変わります` } : { t, kind: "given" })));
          const drawA = (upto) => { const d = calc(who); outA.set(outs(d.a, upto), { blank: upto != null && upto < d.a.length ? "wait" : false }); };
          const drawB = (upto) => {
            const d = calc(who), back = mode === 3 && st.back;
            outB.set([...(back ? tiles(tok, V.prompt(d.text)) : []), ...outs(d.b, upto)], { blank: upto != null && upto < d.b.length ? "wait" : false });
            flip.lastChild.textContent = back ? "表に戻す" : "裏側を見る";
          };
          /** 続きを、1トークンずつ書いていく様子を見せる */
          const type = async (draw, n, me, ms = 70) => { for (let k = M.calm() ? n : 0; k <= n; k++) { draw(k); if (k < n) { await M.sleep(ms); if (me !== job || ctx.signal.aborted) return false; } } return true; };
          function change() {
            const focus = document.activeElement?.closest?.(".f-tks") === ask.el;
            who = (who + 1) % WHO.length; st.who = who;
            drawAsk(); drawA(); drawB();
            if (focus) ask.tiles.find((e) => e.matches("button"))?.focus({ preventScroll: true });
            const d = calc(who);
            ctx.done("other");
            ctx.result(h("i", `「${WHO[who]}」`), "でも、指示学習のあとの豆LLMだけが、", h("b", `「${tok.decode(d.b.filter((id) => id !== tok.eos))}」`), "と答えました。");
          }
          const flip = F.push("裏側を見る", () => {
            st.back = !st.back; drawB();
            if (!st.back) return ctx.result();
            const d = calc(who);
            ctx.done("back");
            ctx.result("裏側は1本の文字列です。豆LLMは、〔答〕の続きに", h("b", name(d.b[0]) + fmt.pct(d.p[d.b[0]])), "を選びました。");
          }, { fill: true, icon: "flip" });
          const told = () => { heap("asks"); ctx.result(["答えずに、", "そう書かずに、", "予想どおり、"][ctx.guess("raw")], h("b", "別の質問"), "を続けました。質問だけの紙でも、練習したからです。"); };
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++job, guessed = ctx.guess("raw") != null;
              mode = i; who = i === 3 ? st.who ?? 0 : 0;
              main.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 4) { const d = calc(0); given.set(tiles(tok, V.prompt(d.text))); wrote.set(outs(d.b)); given.el.append(h("span.l-next-wrote", h("span", wrote.tiles), h("span.l-next-cut.shu", M.bean(), "豆LLMが書いた続き"))); return; }
              ask.el.hidden = A.side.hidden = A.out.hidden = i === 0; B.el.hidden = i < 2; pile.hidden = i === 3;
              drawAsk();
              drawA(i === 1 && !guessed ? 0 : undefined);
              if (i === 0) return void type((k) => heap("drill", 4, k), HEADS.reduce((a, x) => a + x.out.length, 0), me, 90);
              if (i === 1) { heap("drill", 2); if (guessed) told(); }
              if (i === 2) heap("pair");
              if (i === 3) ctx.tools(flip);
              if (i === 2 && from === 1) await type(drawB, calc(0).b.length, me); else drawB();
            },
            async pick() {
              const me = ++job;
              if (await type(drawA, calc(0).a.length, me) && ctx.at === 1) told();
            },
          };
        },
        more: { title: "知っているのに、なぜ答えなかったのか", html: `<p>太郎が農家だという文は、学習データに1,000回出てきます。豆LLMは覚えていますが、仕事を聞く質問のあとに答えが来る文章は、1つも読んでいません。質問の続きとして来やすいのは、別の質問でした。</p><p>大きなモデルも、まず大量の文章で「次を当てる」訓練を受けます。Claudeの公式文書は、この段階のモデルについて、質問に答えたり指示に従ったりするのが、もともと得意なわけではないと説明しています。</p>` },
      },
    ],

    quiz: [
      { id: "output", type: "tap", layout: "flow", q: "LLMが1回の計算で出すものは、どれですか。", parts: [
        { name: "読ませた文章", fig: (fig) => fig.strip(["ある日", "、", "太郎", "は"]), why: "これは、渡すほうです。" },
        { name: "豆LLMの箱", fig: (fig) => fig.box({ name: "豆LLM", sub: "", seed: "q1" }).el, why: "計算をする所です。中の数（重み）は、使っても変わりません。" },
        { name: "候補に付いた確率", fig: (fig) => fig.rows([["川", 0.176], ["山", 0.152], ["森", 0.138]]), ok: true, why: "候補すべてに付いた確率です。ここから1つを選び、文章の後ろに付けます。" },
        { name: "選ばれたトークン", fig: (fig) => fig.strip(["川"]), why: "選ぶのは、計算のあとです。くじのように選ぶので、毎回同じとは限りません。" },
      ] },
      { id: "loop", type: "order", q: "文章を書くときの流れを、順に並べてください。", items: ["ここまでの文章を読む", "候補すべての確率を出す", "確率に従ってトークンを1つ選ぶ", "選んだトークンを文章の後ろに付ける"], why: "選ぶには、先に確率が要ります。付け足すと、伸びた文章で1つ目に戻ります。" },
      { id: "context", q: "チャットAIに「おすすめの本を教えて」と頼んだら、興味のない分野の本ばかりでした。モデルは替えられません。答えを変えるために、まず何をしますか。", options: [
        { t: "好きな分野を、頼む文章に書き足す", ok: true, why: "モデルの重みが同じでも、読ませる文章（コンテキスト）が変われば、続きの確率が変わります。" },
        { t: "同じ文章のまま、何度も送り直す", why: "くじの結果で答えは少し変わります。けれども手がかりが同じなので、興味に合う本には近づきません。" },
        { t: "AIが好みを覚えるまで、何日か待つ", why: "使っているあいだ、モデルの重みは変わりません。変わるのは学習のときです（[[ch:train]]）。" },
      ] },
      { id: "true", type: "multi", q: "正しい説明を、すべて選んでください。", options: [
        { t: "同じ質問でも、答えが毎回少し違うことがある", ok: true, why: "確率に従って、くじのように選ぶからです。選び方は[[ch:sample]]で試します。" },
        { t: "返事が少しずつ表示されるのは、1トークンずつ作っているから", ok: true, why: "「読む→確率を出す→選ぶ→付け足す」を、くり返しています。" },
        { t: "確率が高い続きは、事実として確かめられている", why: "確率は「続きとして来やすい度合い」です。ハルシネーションは[[ch:halluc]]で扱います。" },
        { t: "質問に答えるモデルは、続きを書くモデルとは別の仕組みで動く", why: "仕組みは同じです。質問と答えを1本の文字列にして、その続きを書いています。" },
      ] },
    ],

    explain: {
      prompt: "友人に「LLMって、何をしている機械なの？」と聞かれました。2〜3文で説明してください。",
      points: ["次に来るトークンを当てている", "1つの答えではなく、候補すべてに確率を付けている", "選んで付け足し、また読む、というくり返しで文章になる"],
      model: "LLMは、ここまでの文章を読んで、次に来るトークン（文章を切り分けた一片）の候補すべてに確率を付ける機械です。そこから1つを選んで文章の後ろに付け、伸びた文章をまた読みます。このくり返しで、長い文章も、質問への答えも書いています。",
    },

    sources: [
      { t: "OpenAI, GPT-2 の公式コード（トークンを選んで付け足すくり返し）", u: "https://github.com/openai/gpt-2/blob/master/src/sample.py" },
      { t: "OpenAI, tiktoken の公式コード（GPT-2の語彙の数）", u: "https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py" },
      { t: "OpenAI, GPT-2 のモデルカード（最大の版の重みの数）", u: "https://github.com/openai/gpt-2/blob/master/model_card.md" },
      { t: "Meta, Llama 3.1 - Prompt Formats（発言の終わりを表すトークン）", u: "https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/prompt_format.md" },
      { t: "Shannon（1951）, Prediction and Entropy of Printed English", u: "https://www.nokia.com/bell-labs/publications-and-media/publications/prediction-and-entropy-of-printed-english/" },
      { t: "Anthropic（2025）, Tracing the thoughts of a large language model", u: "https://www.anthropic.com/research/tracing-thoughts-language-model" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の規模）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（Llama 3.1の規模）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Anthropic, Claude の公式文書 用語集（事前学習だけのモデルの説明）", u: "https://platform.claude.com/docs/en/about-claude/glossary" },
      { t: "Anthropic, Claude の公式文書 Thinking（答える前に考える機能）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking" },
    ],
  });
})((globalThis.Mame ??= {}));
