/* scale: 大きくすると賢くなる */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  const RUN = ["d8", "d16", "d32", "d48", "d64"]; // ページの中で動かせる大きさ
  const count = (n) => fmt.int(n) + "個";
  const load = (root) => ui.wait(root, Promise.all(RUN.map((n) => M.model(n))));

  /* 損失 = どうしても残る分 + 大きさが足りない分 + データが足りない分。
     係数は Epoch AI が合わせ直した値 (arXiv 2404.10102)。もとの論文の丸めた係数では、最適な比が大きくずれる */
  const LEFT = 1.8172, lackSize = (n) => 482.01 / n ** 0.3478, lackData = (d) => 2085.43 / d ** 0.3658;
  const TRAIN = 6, USE = 2; // 重み1個・1トークンあたりの計算の回数 (学習するとき・使うとき)
  const big = (n) => fmt.big(+n.toPrecision(2)); // 目安の数は2桁で見せる

  M.css("scale", `
    .l-scale-view { scroll-margin-top: 92px; }
    .l-scale-write .case-t { padding: 10px 14px; background: var(--shu-wash); border-radius: 3px; line-height: 1.85; }
    .l-scale-fade .chip { transition: background-color .3s; }
    .l-scale-under { margin: -14px 1px 0 21px; }
    .l-scale-stop { margin: -14px 1px 0 calc(5% + 5px); }
    .l-scale-sum { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 14px; }
    .l-scale-sum b { font: 700 18px/1.4 var(--mono); }
    .l-scale-names .seg button { padding-inline: .58em; }
    .l-scale-cost { display: grid; gap: 14px; }
    .l-scale-cost > div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 14px; align-items: center; min-height: 58px; }
    .l-scale-cost .parts-bar { grid-column: 1 / -1; height: 20px; background: none; }
    .l-scale-cost p { line-height: 1.5; }
    .l-scale-cost small { font-size: 14.5px; color: var(--ink2); white-space: nowrap; }
    .l-scale-total { position: relative; font: 700 18px/1.4 var(--mono); padding: 0 14px; }
    .l-scale-total .mark { position: absolute; left: 50%; top: 50%; width: 96px; height: 46px; transform: translate(-50%, -50%); }
    .l-scale-total .mark path { stroke-width: 3; vector-effect: non-scaling-stroke; }
  `);

  M.lesson("scale", {
    goals: ["大きくすると減る間違いと、残る間違いを見分けられる", "2つの損失を比べて、丸暗記を見抜ける", "大きさ・データ・使う量のつり合いから、モデルを選べる"],

    steps: [
      {
        id: "size",
        title: "大きさだけを変えて、7つ育てる",
        labTitle: "大きさの違う7つを比べる",
        text: `<p>[[no:train]]では、豆LLMが間違いから学ぶ様子を見ました。では、学ぶ文章も回数も同じまま、[[parameter|重み]]の数だけを増やすと、何が変わるでしょうか。</p>
<p>重み5,400個から約86万個まで、大きさだけが違うモデルを7つ育てました。どれも同じ約7万編の文章で、2,000回ずつ学習しています。</p>
<p>できばえは[[loss|損失]]で比べます。見たことのない文章で、次の一片をどれだけ外したかを表す数です。小さいほど、よく当てています。まずは、モデルが書いた文から読んでください。</p>`,
        tasks: [
          { id: "match", text: "3つの文を、書いたモデルの大きさと結びつける" },
          { id: "guess", text: "「損失」に切りかえて、重みを増やし続けるとどうなるかを予想する" },
          { id: "enough", text: "「このモデルで足りる」といえる、いちばん小さいモデルを選ぶ" },
        ],
        async lab(root, ctx) {
          const { scale } = await ctx.records(), models = await load(root), tok = ctx.tok, runs = scale.runs, last = runs[runs.length - 1];
          if (ctx.signal.aborted) return;
          const start = "ある日、太郎は";

          /* その1: 書いた文で比べる。
             3つの文は、各モデルに同じ書き出し・温度0.7・乱数の種8で書かせた結果をそのまま写したもの。
             丸つけの説明が文の中身に触れるので、ここだけは固定してある */
          const sizes = [0, 2, 4].map((i) => count(models[i].params));
          const cases = ui.cases({
            options: sizes,
            cases: [
              { t: start + "山へ行きました。山で太郎は薪をひろいました。帰り道、太郎はさるに会いました。たぬきは道にまよっていました。太郎はたぬきを家まで送りました。うさぎはにっこり笑いました。二人は友だちになりました。", ok: 1,
                why: ["1文ずつなら、きちんと読めます。もっと大きいモデルです。", "1文ずつは読めますが、出会ったさるが、たぬき、うさぎと入れかわっていきます。", "出会った相手に注目してください。文が進むと、別の動物に入れかわっています。"] },
              { t: start + "山へ行きました。町でたぬきはきのこをひろいました。帰り道、花子はさるに会いました。花子はおなかがすいていました。健太は幸子は言いました。「その木の実を返しました。太郎は言いました。美咲がふってきました。", ok: 0,
                why: ["「美咲がふってきました」のように、文の形が崩れています。", "文の形が崩れています。もっと小さいモデルです。", "文の形が崩れています。もっと小さいモデルです。"] },
              { t: start + "山へ行きました。山で太郎は薪をひろいました。帰り道、太郎はさるに会いました。さるは道にまよっていました。太郎はさるを家まで送りました。さるはにっこり笑いました。二人は友だちになりました。", ok: 2,
                why: ["最後まで筋が通っています。もっと大きいモデルです。", "出会った相手が最後まで同じで、筋が通っています。もっと大きいモデルです。", "文の形も、だれの話かも、最後まで筋が通っています。"] },
            ],
            onDone: () => { ctx.done("match"); turn.hidden = false; },
          });
          const turn = h("div", { hidden: true }, ui.button("次は、損失で比べる", () => { view.set(1, true); guess.querySelector("button").focus({ preventScroll: true }); view.el.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" }); }));
          const words = h("div.stack", h("p", "同じ書き出しで、3つのモデルにお話を書かせました。どの大きさのモデルが書いた文でしょう。"), h("div.l-scale-write", cases), turn);

          /* その2: 損失で比べる */
          const write = (m) => {
            const out = [];
            let end = false;
            for (const { id } of m.generate([tok.bos, ...tok.encode(start)], { max: 70, sampler: M.sampler({ temp: 0.7 }), stop: tok.eos })) id === tok.eos ? (end = true) : out.push(id);
            return start + tok.decode(out) + (end ? "" : "…");
          };
          const kept = (r) => { const t = r.samples[Math.floor(Math.random() * r.samples.length)]; return start + t + (/[。」]$/.test(t) ? "" : "…"); };
          const line = (n, pick) => ({ series: [{ name: "損失", dots: true, pick, pts: runs.slice(0, n).map((r) => [r.params, r.val]) }] });
          let open = false;
          const chart = ui.chart({
            height: 250, alt: "重みの数と損失の関係", ...line(3),
            x: { log: true, min: 4000, max: 1.3e6, label: "重みの数（1目盛りごとに10倍）", name: "重み", show: (v) => (v % 1e4 ? count(v) : fmt.big(v) + "個") },
            y: { min: 0, max: 1.5, label: "損失（見たことのない文章で測った値）" },
            onPick: (p, i) => open && size.set(i, true),
          });
          const loss = ui.stat("損失"), hit = ui.stat("正解に付けた確率（平均の目安）"), name = h("p.note"), out = h("p.out"), say = h("p", { "aria-live": "polite" });
          const see = (i) => {
            const r = runs[i], m = models[i];
            chart.update(line(runs.length, i));
            loss.set(r.val.toFixed(2)); hit.set(fmt.pct(Math.exp(-r.val), 0));
            name.textContent = `重み${count(r.params)}のモデルが書いた文` + (m ? "" : "（大きいので、学習のときに書かせた見本です）");
            out.textContent = m ? write(m) : kept(r);
            say.textContent = "";
          };
          const size = ui.slider({ label: "モデルの大きさ", min: 0, max: runs.length - 1, step: 1, value: 0, show: (i) => "重み" + count(runs[i].params), onInput: see });
          const enough = runs.findIndex((r) => r.val - last.val < 0.03); // いちばん大きいモデルとほぼ同じ損失になる、最小の大きさ
          const judge = () => {
            const i = size.value, r = runs[i], next = runs[i + 1];
            if (i === enough) ctx.done("enough");
            say.textContent = i < enough ? `まだ足りません。次の大きさの${count(next.params)}にすると、損失が${(r.val - next.val).toFixed(2)}下がります。`
              : i > enough ? "足りています。でも、もっと小さくても損失はほとんど変わりません。"
              : `そのとおりです。約${fmt.int(last.params / r.params)}倍大きいモデルと比べても、損失の差は約${(r.val - last.val).toFixed(2)}しかありません。`;
          };
          const explore = h("div.stack", { hidden: true }, size.el, h("div.stats", loss.el, hit.el), h("div.group", name, out), ui.row(ui.button("このモデルで足りる", judge), ui.button("もう1つ書かせる", () => see(size.value), { kind: "sub" })), say);
          const guess = ui.guess({
            q: "下の図は、小さいほうから3つ目までの損失です。このまま重みを増やし続けると、損失はどうなるでしょう。",
            options: ["0に近づいていく", "ほとんど下がらなくなる", "上がり始める"],
            reveal: (i) => {
              const e = runs[enough], [a, b] = [e.val.toFixed(2), last.val.toFixed(2)];
              grow(); ctx.done("guess");
              return (i === 1 ? "予想どおりです。" : "結果は「ほとんど下がらなくなる」でした。") + `重みを${count(e.params)}から${count(last.params)}に増やしても、損失は${a === b ? a + "のままです。" : `${a}から${b}になっただけです。`}`;
            },
          });
          const grow = async () => {
            for (let n = 4; n <= runs.length; n++) { chart.update(line(n)); await M.sleep(M.calm() ? 0 : 300); if (ctx.signal.aborted) return; }
            open = true; explore.hidden = false; see(0);
          };
          const losses = h("div.stack", { hidden: true }, guess, chart.el, explore);

          const view = ui.seg({ label: "比べ方", options: [{ v: 0, t: "書いた文" }, { v: 1, t: "損失" }], onChange: (v) => { words.hidden = v === 1; losses.hidden = v === 0; } });
          view.el.classList.add("l-scale-view");
          root.append(view.el, words, losses);
        },
        point: `<p>重みを増やすと、まず文の形が整いました。次に主人公、その次に出会った相手と、前の文とのつじつまも合っていきます。ただし<mark>損失の下がり方は、だんだんゆるやかになります</mark>。豆の村のお話なら、約8万個で頭打ちです。</p>
<p>人が書いた文章は、ずっと複雑です。OpenAIのKaplanらは2020年、重みを増やすほど損失がなめらかに下がることを示しました。データと計算量が足りていれば、その規則は何桁にもわたって続きました。これを[[scaling|スケーリング則]]と呼びます。</p>`,
      },
      {
        id: "left",
        title: "大きくしても、残る間違い",
        labTitle: "一片ごとの当たり具合",
        text: `<p>いちばん大きいモデルにも、損失は0.4近く残りました。力が足りないのでしょうか。それとも、残って当たり前なのでしょうか。</p>
<p>学習データに入っていないお話を1つ、5つのモデルに読ませ、一片ごとに次を当てさせました。<mark>赤いほど、正解に付けた確率が低い所</mark>です。</p>
<p>つまみで大きさを変え、赤い所の減り方を見てください。気になる一片を押すと、5つのモデルの確率を並べて比べられます。</p>`,
        tasks: [
          { id: "fade", text: "モデルをいちばん大きくして、赤い所が減るのを見る" },
          { id: "learn", text: "小さいモデルでは赤く、大きくすると赤みが消える一片を見つけて押す" },
          { id: "never", text: "どの大きさでも赤いままの一片を見つけて押す" },
        ],
        async lab(root, ctx) {
          const models = await load(root), tok = ctx.tok;
          if (ctx.signal.aborted) return;
          const ids = [tok.bos, ...tok.encode("ある日、花子は山へ行きました。山で花子はきのこをとりました。帰り道、花子はくまに会いました。くまはおなかがすいていました。花子はくまにきのこをあげました。")], words = ids.slice(1).map((i) => tok.vocab[i]);
          const read = models.map((m) => {
            const p = m.run(ids.slice(0, -1), { all: true }).all.map((z, i) => Math.exp(M.logSoftmaxAt(z, ids[i + 1])));
            return { p, low: p.filter((x) => x < 0.5).length, loss: -p.reduce((s, x) => s + Math.log(x), 0) / p.length };
          });
          // お話を作るときに、くじで決めた所
          const dice = { 0: "いつの話か", 2: "だれが主人公か", 4: "どこへ行くか", 12: "何をとるか", 16: "いつ出会うか", 20: "だれに出会うか" };
          const low = ui.stat("確率が50%に届かない所"), loss = ui.stat("このお話での損失");
          let at = -1;
          const box = ui.chips(words, { weights: words.map(() => 0), label: "お話の一片", onPick: (i) => { at = i; paint(); tell(); } }), cells = [...box.children];
          const paint = () => {
            const r = read[size.value];
            cells.forEach((c, i) => {
              const w = 1 - r.p[i];
              c.style.setProperty("--w", (w * 100).toFixed(1) + "%");
              c.classList.toggle("deep", w > 0.78); c.classList.toggle("active", i === at); c.setAttribute("aria-pressed", i === at);
            });
            low.set(`${r.low} / ${words.length}`); loss.set(r.loss.toFixed(2));
            if (at >= 0) bars.update(read.map((r, i) => ({ label: count(models[i].params), value: r.p[at], hot: i === size.value })));
          };
          const bars = ui.bars({ label: "大きさごとの、正解に付けた確率" }), say = h("p", { "aria-live": "polite" }, "一片を押すと、5つのモデルが付けた確率をここに並べます。"), head = h("h4", { hidden: true });
          const tell = () => {
            const p = read.map((r) => r.p[at]), top = Math.max(...p), from = p.findIndex((x) => x > 0.85), pc = (x) => fmt.pct(x, 0);
            head.hidden = false;
            head.textContent = (at ? `「${words.slice(Math.max(0, at - 4), at).join("")}」の次に` : "書き出しに") + `「${words[at]}」が来る確率`;
            if (top < 0.5) ctx.done("never");
            if (p[0] < 0.5 && p[4] > 0.85) ctx.done("learn");
            say.textContent = p[0] > 0.85 ? "いちばん小さいモデルでも当たります。すぐ前の一片から、続きがほぼ決まるからです。"
              : top < 0.5 ? `どの大きさでも低いままです。${dice[at] ? `「${dice[at]}」は、お話を作るときにくじで決めました。` : ""}前を読んでも、答えは決まりません。`
              : p[4] > 0.85 ? `${count(models[0].params)}では${pc(p[0])}でしたが、${count(models[from].params)}で${pc(p[from])}に上がりました。前を読めば分かる所は、大きくすると当たるようになります。`
              : `大きくしても、${pc(top)}ほどで止まります。前の文で絞れても、続き方がいくつか残るからです。`;
          };
          const size = ui.slider({ label: "モデルの大きさ", min: 0, max: 4, step: 1, value: 0, show: (i) => "重み" + count(models[i].params), onInput: (i) => { paint(); if (i === 4) ctx.done("fade"); } });
          paint();
          root.append(size.el, h("div.l-scale-fade", box), h("div.stats", low.el, loss.el), h("div.group", head, bars.el, say));
        },
        point: `<p>大きくして減ったのは、「前を読めば分かる所」の間違いです。重み184,768個のモデルでも、確率が50%に届かない所が6か所残りました。いつ、だれが、どこへ行き、何をとり、いつ、だれに出会うか。どれも、お話を作るときにくじで決めた所です。</p>
<p><mark>前を読んでも決まらない所は、どれだけ大きくしても当てきれません</mark>。損失は、「どうしても残る分」と「大きさが足りない分」に分けられます。人の文章にも、続きが1つに決まらない所があるので、大きなモデルでも損失は0になりません。</p>`,
        more: { title: "「急に賢くなる」ように見える理由", html: `<p>小さなモデルにはできなかったことが、大きなモデルになると急にできたように見えることがあります。Googleなどの研究者は2022年、これを「創発的能力」と呼びました。</p>
<p>2023年には、おもに採点のしかたのせいだという反論が出ました。たとえば、10か所の名前が全部合って初めて正解、という試験を考えます。1か所を当てる確率が60%、90%、99%と上がるとき、全部当たる確率は0.6%、35%、90%です。力はなめらかに伸びたのに、点数は急に跳ね上がります。</p>
<p>急に伸びることは決してない、と証明されたわけではありません。「突然できるようになった」と聞いたら、どう採点したのかを確かめるとよいでしょう。</p>` },
      },
      {
        id: "data",
        title: "データを減らすと、丸暗記する",
        labTitle: "文章の量を変えた記録",
        text: `<p>次は、データの量です。重みを184,768個にそろえ、学習に使う文章だけを減らします。学習の回数は同じなので、文章が少ないほど、同じ文章を何度も読み返すことになります。</p>
<p>図には線が2本あります。「学習に使った文」での損失と、「見たことのない文」での損失です。<mark>2本の差は、「練習した問題は解けるのに、初めての問題は解けない」という度合い</mark>を表します。差が開いた状態を[[overfit|過学習]]と呼びます。</p>`,
        tasks: [
          { id: "guess", text: "文章を100分の1に減らすと、損失がどう動くかを予想する" },
          { id: "all", text: "4通りの量をすべて見て、2本の線の差を比べる" },
          { id: "stop", text: "1%のモデルで、学習を止めるのにいちばんよい回を見つける" },
        ],
        async lab(root, ctx) {
          const { data } = await ctx.records();
          if (ctx.signal.aborted) return;
          const runs = data.runs, full = runs[runs.length - 1], few = runs[0], part = (r) => fmt.pct(r.share, 0), late = (p) => p.filter(([s]) => s >= 100), seen = new Set();
          const low = (r) => late(r.val).reduce((a, p) => (p[1] < a[1] ? p : a)), end = (pts) => pts[pts.length - 1][1], at = (pts, s) => pts.find((p) => p[0] === s)[1];
          const top = Math.ceil(Math.max(...runs.flatMap((r) => late(r.val).map((p) => p[1]))) * 2) / 2;
          let run = full;
          const title = h("p"), a = ui.stat("学習に使った文"), b = ui.stat("見たことのない文"), gap = ui.stat("2つの差"), say = h("p", { "aria-live": "polite" });
          const chart = ui.chart({ height: 250, alt: "学習の回数と、2種類の文での損失", x: { min: 0, max: data.steps, label: "学習の回数", show: fmt.int }, y: { min: 0, max: top, ticks: Array.from({ length: Math.floor(top) + 1 }, (_, i) => i), label: "損失" } });
          const draw = () => {
            const s = stop.value * 100, [x, y] = [at(run.train, s), at(run.val, s)];
            chart.update({ series: [{ name: "学習に使った文", color: "c1", pts: late(run.train), dots: false }, { name: "見たことのない文", color: "c2", pts: late(run.val), dots: false }], refs: controls.hidden ? [] : [{ x: s, label: "" }] });
            a.set(x.toFixed(2)); b.set(y.toFixed(2)); gap.set((y.toFixed(2) - x.toFixed(2)).toFixed(2)); // 見えている2つの数の差とそろえる
            const times = (data.steps * 64 * 128) / run.tokens; // 1回に、128片の列を64本読む
            put(title, `学習に使った文章は${fmt.int(run.docs)}編(全体の${part(run)})です。${fmt.int(data.steps)}回のあいだに、同じ文章を平均で約${fmt.int(+times.toPrecision(2))}回ずつ読みました。`, Math.abs(end(run.val) - end(run.train)) < 0.03 && "2本の線は、ほとんど重なっています。");
          };
          const judge = () => {
            const s = stop.value * 100, best = low(run), y = at(run.val, s), ok = y - best[1] < 0.015;
            if (ok && run === few) ctx.done("stop");
            say.textContent = !ok ? (s < best[0] ? "まだ下がっている途中です。もう少し続けられます。" : "「見たことのない文」での損失が、もう上がり始めています。もっと手前です。")
              : end(run.val) - best[1] < 0.015 ? "ここで止めてもかまいません。この量なら、最後まで続けても損失はほとんど上がりません。"
              : `よい止めどきです。ここで止めれば${y.toFixed(2)}、${fmt.int(data.steps)}回まで続けると${end(run.val).toFixed(2)}でした。` + (y - end(full.val) > 0.02 ? `ただし、文章を全部使ったときの${end(full.val).toFixed(2)}には届きません。` : "");
          };
          const stop = ui.slider({ label: "学習を止める回", min: 1, max: data.steps / 100, step: 1, value: data.steps / 100, show: (v) => fmt.int(v * 100) + "回", onInput: () => { say.textContent = ""; draw(); } });
          const choose = (v) => { run = runs[v]; say.textContent = ""; seen.add(v); if (seen.size === runs.length) ctx.done("all"); draw(); };
          const amount = ui.seg({ label: "学習に使う文章の量", options: runs.map((r, v) => ({ v, t: part(r) })), value: 0, onChange: choose });
          const pick = h("div", { hidden: true }, amount.el), controls = h("div.l-scale-stop", { hidden: true }, stop.el), last = h("div.stack", { hidden: true }, ui.row(ui.button("ここで止める", judge)), say);
          const guess = ui.guess({
            q: `こんどは${fmt.int(few.docs)}編(${part(few)})だけで、同じ${fmt.int(data.steps)}回学習させます。「見たことのない文」での損失は、どう動くでしょう。`,
            options: ["全部のときと同じように下がる", "高いところで止まる", "いったん下がり、また上がる"],
            reveal: (i) => {
              pick.hidden = controls.hidden = last.hidden = false; choose(0); ctx.done("guess");
              return (i === 2 ? "予想どおりです。" : "結果は「いったん下がり、また上がる」でした。") + `${fmt.int(low(run)[0])}回で${low(run)[1].toFixed(2)}まで下がったあと、${end(run.val).toFixed(2)}まで上がりました。`;
            },
          });
          draw();
          root.append(guess, pick, title, chart.el, controls, h("div.stats", a.el, b.el, gap.el), last);
        },
        point: `<p>データが少ないと、モデルは学習に使った文だけを当てるようになり、見たことのない文での損失は途中から上がりました。文章を増やすと、2本の差はほとんど消えます。文章が少ないせいで上乗せされる損失を、「データが足りない分」と呼ぶことにします。</p>
<p><mark>学習に使っていない例で測らないと、丸暗記には気づけません</mark>。手元の少ないデータで育て直すとき（[[no:lora]]）は、測るための例を先に取り分けておき、その損失がいちばん低い回で止めます。これを早期終了と呼びます。</p>`,
      },
      {
        id: "split",
        title: "決まった計算量を、どう分けるか",
        labTitle: "GPT-3の計算量を分け直す",
        text: `<p>大きさもデータも、増やせば損失は下がります。でも、学習の[[flops|計算量]]には限りがあります。学習の計算量は、およそ「6×重みの数×学習トークン数」です。計算量を変えずに重みを2倍にするなら、読ませるトークンは半分に減らすことになります。</p>
<p>では、どう分けるのがよいのでしょう。DeepMindの研究者は2022年、400を超えるモデルを育てて、損失を3つの足し算で表しました。</p>
<p class="formula">損失＝どうしても残る分<br>&emsp;&emsp;＋大きさが足りない分<br>&emsp;&emsp;＋データが足りない分</p>
<p>この式を使って、GPT-3の計算量を分け直してみてください。</p>`,
        tasks: [
          { id: "guess", text: "GPT-3の計算量を、どう分け直すとよいかを予想する" },
          { id: "best", text: "つまみを動かして、損失がいちばん低い「谷の底」を見つける" },
          { id: "more", text: "計算量を約120倍に増やして、新しい谷の底を見つける" },
        ],
        lab(root, ctx) {
          const GPT = 1.75e11, START = 35, grid = Array.from({ length: 61 }, (_, v) => v);
          const plans = [{ c: 3.14e23, t: "GPT-3と同じ", tag: "GPT-3と同じ" }, { c: 3.8e25, t: "約120倍（Llama 3.1の最大の版）", tag: "約120倍" }];
          const at = (v) => GPT * 10 ** ((v - START) / 20);
          const split = (k, v) => { const n = at(v), d = plans[k].c / TRAIN / n, a = lackSize(n), b = lackData(d); return { n, d, a, b, sum: a + b }; };
          const foot = plans.map((_, k) => grid.reduce((x, v) => (split(k, v).sum < split(k, x).sum ? v : x), 0));
          const seen = [[START, START]], found = []; // 動かした範囲だけ線が出る。谷の底を見つけたら、全体を見せる
          let plan = 0;
          const chart = ui.chart({
            height: 230, alt: "分け方と損失の関係", legend: false, refs: [{ x: GPT, label: "GPT-3" }], y: { min: 0, max: 0.4, label: "損失のうち、減らせる分" },
            x: { log: true, min: at(0), max: at(60), ticks: [1e10, 1e11, 1e12], label: "重みの数（1目盛りごとに10倍）", name: "重み", show: (n) => big(n) + "個" },
          });
          const parts = ui.parts({ max: 0.4, share: false, show: (v) => v.toFixed(3), label: "損失のうち、減らせる分" });
          const data = ui.stat("学習トークン数"), ratio = ui.stat("重み1個あたり"), sum = h("b"), head = h("h4", "GPT-3の分け方で、足りない分"), say = h("p", { "aria-live": "polite" });
          const curve = ([lo, hi], k) => ({ name: plans[k].tag, color: k ? "c2" : "c1", dots: false, pts: (found[k] ? grid : grid.slice(lo, hi + 1)).map((v) => [at(v), split(k, v).sum, found[k] && v === 57 ? plans[k].tag : ""]) });
          const draw = () => {
            const v = size.value, x = split(plan, v), [lo, hi] = seen[plan] || [v, v];
            seen[plan] = [Math.min(lo, v), Math.max(hi, v)];
            chart.update({ series: [...seen.map(curve), { name: "いまの分け方", color: plan ? "c2" : "c1", line: false, pick: 0, pts: [[x.n, x.sum]] }] });
            parts.update({ parts: [{ label: "大きさが足りない分", value: x.a }, { label: "データが足りない分", value: x.b }] });
            data.set(big(x.d)); ratio.set((x.d / x.n < 0.05 ? "0.1トークン未満" : (x.d / x.n < 10 ? fmt.num(x.d / x.n, 1) : fmt.int(x.d / x.n)) + "トークン")); sum.textContent = "合計 " + x.sum.toFixed(3);
          };
          const size = ui.slider({ label: "モデルの大きさ", min: 0, max: 60, step: 1, value: START, show: (v) => "重み" + (v === START ? fmt.big(GPT) : big(at(v))) + "個", ends: ["データを多く", "モデルを大きく"], onInput: () => { say.textContent = ""; draw(); } });
          const judge = () => {
            const x = split(plan, size.value), f = split(plan, foot[plan]), first = split(0, foot[0]);
            if (x.sum > f.sum * 1.007) return void (say.textContent = `もっと低い所があります。いまは「${x.a > x.b ? "大きさ" : "データ"}が足りない分」のほうが長くなっています。`);
            size.set(foot[plan]); found[plan] = true; draw();
            if (plan) {
              ctx.done("more");
              say.textContent = `新しい谷の底です。計算量が約120倍になると、重みは${big(first.n)}個から${big(f.n)}個へ約${fmt.int(f.n / first.n)}倍、データは${big(first.d)}から${big(f.d)}トークンへ約${fmt.int(f.d / first.d)}倍。どちらも、同じくらいの割合で増えています。`;
            } else {
              const rate = (f.sum / split(0, START).sum) ** (1 / 0.3478 + 1 / 0.3658); // 谷の底の損失は、計算量の「2つの指数の積÷和」乗で下がる
              ctx.done("best"); budget.el.hidden = false;
              say.textContent = `ここが谷の底です。2つの「足りない分」が、ほぼ同じ長さになりました。重みは1,750億個から${big(f.n)}個へ、データは3,000億から${big(f.d)}トークンへ。この分け方なら、GPT-3と同じ損失に約${fmt.int(rate * 10)}割の計算量で届く計算です。`;
            }
          };
          const budget = ui.seg({ label: "学習に使える計算量", options: plans.map((p, v) => ({ v, t: p.t })), value: 0, onChange: (k) => {
            plan = k; draw();
            say.textContent = found[k] ? "" : "計算量が増えた分、損失は全体に下がりました。新しい谷の底は、どこにあるでしょう。";
          } });
          budget.el.hidden = true;
          const graph = h("div.stack", { hidden: true }, budget.el, chart.el, h("div.l-scale-under", size.el)), rest = h("div.stack", { hidden: true }, h("div.stats", data.el, ratio.el), ui.row(ui.button("ここが谷の底", judge)), say, ui.note("「どうしても残る分」は、分け方を変えても同じなので、図から除いています。式は、当時の実験に合わせた目安です。"));
          draw();
          root.append(ui.guess({
            q: "GPT-3（2020年）は、重み1,750億個を3,000億トークンで学習しました。下の棒は、式で求めた「足りない分」です。計算量を変えずに損失を下げるには、どう分け直せばよいでしょう。",
            options: ["重みを増やし、データを減らす", "いまの分け方がいちばんよい", "重みを減らし、データを増やす"],
            reveal: (i) => {
              graph.hidden = rest.hidden = false; head.textContent = "いまの分け方で、足りない分"; ctx.done("guess");
              return (i === 2 ? "そのとおりです。" : "式の答えは「重みを減らし、データを増やす」です。") + "いまは「データが足りない分」のほうが、ずっと長くなっています。つまみを動かして、2つの合計がいちばん短くなる「谷の底」を見つけてください。";
            },
          }), graph, h("div.group", h("div.l-scale-sum", head, sum), parts.el), rest);
        },
        point: `<p>決まった計算量では、<mark>「大きさが足りない分」と「データが足りない分」がつり合う所で、損失がいちばん低く</mark>なります。計算量が増えたら、重みとデータを同じくらいの割合で増やします。</p>
<p>これは実物でも確かめられました。DeepMindのChinchillaは重み700億個で、4倍大きいGopher（2,800億個）と同じ計算量を使って学習しました。小さくした分、データは約4倍です。結果は、幅広い課題でChinchillaがGopherを上回りました。</p>`,
        more: { title: "「1個あたり20トークン」は、決まりではない", html: `<p>Chinchillaの学習データは1.4兆トークンで、重み1個あたり約20トークンです。この「20」は目安としてよく使われますが、きっちりした定数ではありません。GPT-3の計算量で5から50まで動かしても、損失の差は0.005に届きません。谷の底は、とても平らです。</p>
<p>式の係数も、あとから直されています。2024年にEpoch AIの研究者が再検証し、もとの係数は実験の結果にうまく合っていないと報告しました。ここでは、合わせ直した係数を使っています。係数は当時のデータと組み立て方に合わせたものなので、条件が変われば谷の場所も動きます。</p>` },
      },
      {
        id: "use",
        title: "使う量まで数えて選ぶ",
        labTitle: "実際のモデルを図に置く",
        text: `<p>谷の底は、学習の計算量だけを見たときの答えです。その目安には、Chinchillaと同じ「重み1個あたり20トークン」という比がよく使われます。ところが、実際のモデルを図に置くと、この目安から大きく外れたものがあります。</p>
<p>モデルは、育てて終わりではありません。使うたびに[[inference|推論]]の計算が要ります。その量は、1トークンあたり、およそ「2×重みの数」。<mark>小さいモデルほど、使うたびの計算が少なくて済みます</mark>。</p>
<p>なお、名前に付く「8B」は、重みが80億（8 billion）個という意味です。</p>`,
        tasks: [
          { id: "far", text: "図で、目安の線からいちばん大きく外れたモデルを見つける" },
          { id: "swap", text: "使う量を増やして、いちばん得なモデルが2回入れかわるのを見る" },
        ],
        lab(root, ctx) {
          const made = [["GPT-3", 1.75e11, 3e11, "2020年", "3,000億トークン"], ["Chinchilla", 7e10, 1.4e12, "2022年", "1.4兆トークン"], ["Llama 3 8B", 8e9, 1.5e13, "2024年", "15兆トークン超"], ["Llama 3 70B", 7e10, 1.5e13, "2024年", "15兆トークン超"], ["Llama 3.1 405B", 4.05e11, 1.56e13, "2024年", "15.6兆トークン"]], FAR = 2;
          const about = h("p", { "aria-live": "polite" }, "図の点か、上の名前を押してください。");
          const map = (pick) => ({ series: [{ name: "目安の線（重み1個あたり20トークン）", color: "muted", dots: false, pts: [[5e9, 1e11], [1e12, 2e13]] }, { name: "実際のモデル", color: "c2", line: false, pick, pts: made.map(([t, n, d]) => [n, d, t.replace(/^Llama \S+ /, "")]) }] });
          const chart = ui.chart({
            height: 270, free: true, alt: "実際のモデルの重みの数と学習トークン数", ...map(-1), onPick: (p, i, q) => q.line === false && names.set(i, true),
            x: { log: true, min: 5e9, max: 1e12, ticks: [1e10, 1e11, 1e12], label: "重みの数（1目盛りごとに10倍）", name: "重み", show: (n) => fmt.big(n) + "個" },
            y: { log: true, min: 1e11, max: 3e13, ticks: [1e11, 1e12, 1e13], label: "学習トークン数（1目盛りごとに10倍）", show: fmt.big },
          });
          const names = ui.seg({ label: "モデル", none: true, options: made.map(([t], v) => ({ v, t })), onChange: (i) => {
            const [t, n, d, year, read] = made[i], per = d / n, times = per / 20;
            chart.update(map(i));
            put(about, `${t}(${year})は、重み${fmt.big(n)}個を${read}で学習しました。重み1個あたり約${per < 10 ? per.toFixed(1) : big(per)}トークン。`, times > 0.8 && times < 1.25 ? "ちょうど、線の上です。" : `目安の約${times > 1 ? fmt.int(+times.toPrecision(2)) + "倍" : fmt.int(1 / times) + "分の1"}です。`, i === FAR && "5つの中で、いちばん大きく外れています。使うたびの計算が少ない小さなモデルを、長く学習させて賢くするねらいです。");
            if (i === FAR) { ctx.done("far"); costs.hidden = false; }
          } });

          // 同じ損失になる3通りの作り方。データの量は、4節の式から逆算する
          const goal = lackSize(7e10) + lackData(1.4e12), ways = [7e10, 4e10, 2.5e10].map((n) => ({ n, d: n === 7e10 ? 1.4e12 : (2085.43 / (goal - lackSize(n))) ** (1 / 0.3658) }));
          const best = new Set(), say = h("p", { "aria-live": "polite" });
          const rows = ways.map((w) => {
            const a = h("i", { style: { background: "var(--c1)" } }), b = h("i", { style: { background: "var(--c2)" } }), t = h("span"), box = h("div.l-scale-total", t);
            return { ...w, a, b, t, box, el: h("div", h("p", `重み${fmt.big(w.n)}個 `, h("small", `学習データ${big(w.d)}トークン`)), box, h("div.parts-bar", a, b)) };
          });
          let was = -1;
          const run = (v) => {
            const use = 10 ** (11 + v / 20), cost = rows.map((w) => [TRAIN * w.n * w.d, USE * w.n * use]), sum = cost.map(([a, b]) => a + b), top = Math.max(...sum), win = sum.findIndex((x) => x < Math.min(...sum) * 1.005); // ほぼ同じなら、上のモデルのままにする
            rows.forEach((w, i) => { w.a.style.width = (cost[i][0] / top) * 100 + "%"; w.b.style.width = (cost[i][1] / top) * 100 + "%"; w.t.textContent = (sum[i] / sum[0]).toFixed(2) + "倍"; });
            if (win !== was) {
              const ring = M.mark(true);
              ring.setAttribute("preserveAspectRatio", "none");
              rows.forEach((w) => w.box.querySelector(".mark")?.remove());
              rows[win].box.append(ring); was = win; best.add(win);
              if (best.size === rows.length) ctx.done("swap");
            }
            say.textContent = `使う量は、1回1,000トークンのやり取りなら約${big(use / 1000)}回分です。合計の計算量がいちばん少ないのは、重み${fmt.big(rows[win].n)}個のモデルです。`;
          };
          const amount = ui.slider({ label: "使う量", min: 0, max: 60, step: 1, value: 0, show: (v) => big(10 ** (11 + v / 20)) + "トークン", onInput: run });
          const costs = h("div.stack", { hidden: true }, h("hr"),
            h("div.group", h("h4", "どれくらい使えば、得になるのか"), h("p", "同じ損失になる、大きさとデータの組み合わせを3通り作りました。学習と使うときを合わせた計算量を、いちばん上を1として比べます。")),
            amount.el, h("div.legend", h("span", h("i", { style: { background: "var(--c1)" } }), "学習の計算量"), h("span", h("i", { style: { background: "var(--c2)" } }), "使うときの計算量")),
            h("div.l-scale-cost", rows.map((w) => w.el)), say, ui.note("4節の式での計算です。データを極端に増やしたときの効きめは、この式の見積もりより小さいという報告もあります。"));
          run(0);
          root.append(h("div.l-scale-names", names.el), chart.el, about, costs);
        },
        point: `<p>たくさん使うモデルなら、谷の底より<mark>小さめのモデルを、多くのデータで長く学習させるほうが、合計では得</mark>になります。買うときは高くても燃費のよい車が、長く乗るほど得になるのと同じです。Metaは、80億個のモデルを目安より2桁多いデータで学習しても、性能が伸び続けたと説明しています。</p>
<p>選ぶ側の考え方も同じです。1日に何万回も動かす仕事なら、まず小さいモデルで足りるかを、自分の仕事の例で測ります。回数が少なく、間違えたときの損が大きい仕事なら、大きいモデルから試すほうが早道です。測り方は[[no:eval]]で扱います。</p>`,
      },
    ],

    quiz: [
      { id: "left", type: "sort", q: "豆LLMの重みを増やしていくと、次の間違いはどうなるでしょう。", bins: ["減っていく", "残り続ける"], items: [
        { t: "花子が山へ行った話なのに、次の文で太郎がきのこをとる", bin: 0, why: "だれの話かは、前を読めば分かります。" },
        { t: "「帰り道、花子は」のあと、だれに出会うかを外す", bin: 1, why: "前を読んでも決まらないので、当てようがありません。" },
        { t: "「美咲がふってきました」のように、文の形が崩れる", bin: 0, why: "文の形には決まりがあり、小さめのモデルでも身につきます。" },
        { t: "「ある日、」のあと、だれが主人公になるかを外す", bin: 1, why: "書き出しだけでは、だれの話になるかは決まりません。" },
      ] },
      { id: "memo", type: "multi", q: "社内の問い合わせ300件を使って、モデルを追加で学習させました。その300件で試すと95%正解、新しく集めた100件では58%でした。言えることはどれですか。", options: [
        { t: "学習に使った300件に合わせすぎている疑いがある", ok: true, why: "学習に使った例と、初めての例の差が大きいのは、過学習のしるしです。" },
        { t: "本番での力に近いのは、58%のほうである", ok: true, why: "本番に来るのは初めての問い合わせなので、学習に使っていない例で測った値を見ます。" },
        { t: "300件で外した残りの5%を直せば、公開してよい", why: "直したいのは、初めての問い合わせで外れる42%のほうです。練習した問題の点数では、初めての問題を解く力は分かりません。" },
        { t: "学習をもっと早く止めていれば、新しい100件の正解は多かったかもしれない", ok: true, why: "丸暗記が進むと、初めての例での成績は途中から下がります。3節の1%のモデルも、400回で止めたときがいちばんよい成績でした。" },
      ] },
      { id: "four", type: "number", q: "学習に使える計算量が4倍になりました。「重みとデータを同じ割合で増やす」という目安に従うと、重みの数は何倍にすればよいでしょう。", answer: 2, unit: "倍", why: "学習の計算量は、重みの数×トークン数に比例します。重みを2倍、データも2倍にすると、2×2でちょうど4倍です。" },
      { id: "pick", q: "1日に50万回動かす、レビューの仕分けに使うモデルを選びます。自社の例で測ると、大きいモデルは94%、小さいモデルは93%の正解でした。必要なのは90%で、小さいモデルの1回の計算量は10分の1です。どう選びますか。", options: [
        { t: "必要な90%を満たし、使う計算が少ない小さいモデルにする", ok: true, why: "回数が多い仕事では、1回ごとの計算量の差が積み重なります。必要な水準を満たすなら、小さいほうが合います。" },
        { t: "正答率が1ポイントでも高い、大きいモデルにする", why: "どちらも必要な水準を満たしています。10倍の計算を毎日50万回払う理由にはなりにくい差です。" },
        { t: "重み1個あたり20トークンで学習したほうにする", why: "20トークンは、学習の計算量を分けるときの目安です。仕事に向くかどうかは分かりません。" },
        { t: "重みの多いほうが賢いはずなので、測った値より大きさで選ぶ", why: "同じ計算量で、小さいChinchillaが大きいGopherを上回った例があります。自分の仕事で測った値を優先します。" },
      ] },
    ],

    explain: {
      prompt: "上司に「AIは、大きいモデルほどよいんだよね？」と聞かれました。2〜3文で答えてください。",
      points: ["大きくすると間違いは減るが、減り方はゆるやかになり、0にはならない", "大きさだけでなく、学習データの量とのつり合いで決まる", "使う回数が多いなら、小さいモデルで足りるかを測って選ぶ"],
      model: "大きくすると間違いは減りますが、減り方はだんだんゆるやかになり、0にはなりません。同じ計算量なら、モデルの大きさと学習データの量がつり合っているほうが賢くなります。何度も使う仕事では計算がかさむので、まず小さいモデルで足りるかを、うちの仕事の例で測るのがよいと思います。",
    },

    sources: [
      { t: "Kaplan ほか（2020）, Scaling Laws for Neural Language Models", u: "https://arxiv.org/abs/2001.08361" },
      { t: "Hoffmann ほか（2022）, Training Compute-Optimal Large Language Models(Chinchilla)", u: "https://arxiv.org/abs/2203.15556" },
      { t: "Besiroglu ほか（2024）, Chinchilla Scaling: A replication attempt（この章で使った係数）", u: "https://arxiv.org/abs/2404.10102" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の規模と計算量）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（Llama 3.1 405Bの規模と計算量）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Meta（2024）, Introducing Meta Llama 3（8Bと70Bの学習データ）", u: "https://ai.meta.com/blog/meta-llama-3/" },
      { t: "Sardana ほか（2024）, Beyond Chinchilla-Optimal（使うときの計算量も数えた選び方）", u: "https://arxiv.org/abs/2401.00448" },
      { t: "Wei ほか（2022）, Emergent Abilities of Large Language Models", u: "https://arxiv.org/abs/2206.07682" },
      { t: "Schaeffer ほか（2023）, Are Emergent Abilities of Large Language Models a Mirage?", u: "https://arxiv.org/abs/2304.15004" },
    ],
  });
})((globalThis.Mame ??= {}));
