/* 1章 次の一片を当てる */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  M.lesson("next", {
    goals: ["LLMが1回の計算で何を出しているかを説明できる", "長い文章が一片ずつ書かれる流れを追える", "文脈を変えると予想が変わることを確かめる"],

    steps: [
      {
        id: "guess",
        title: "続きを当ててみる",
        labTitle: "続きを予想する",
        text: `<p>LLM（[[llm|大規模言語モデル]]）の仕事は、見かけよりずっと単純です。<mark>ここまでの文章を読み、次に来る一片の候補すべてに確率を付ける</mark>。1回の計算でしているのは、これだけです。</p>
<p>この「一片」を[[token|トークン]]と呼びます。単語くらいの長さのことが多いのですが、1文字や記号のこともあります。</p>
<p>紙の上では、小さいけれど本物の言語モデル「豆LLM」が待っています。読んで育ったのは、架空の「豆の村」について書いた文章だけです。ほとんどは短いお話で、16人の住人を紹介する文も混じっています。まず自分で続きを当ててから、モデルの答えと見比べてください。</p>`,
        tasks: [
          { id: "pick", text: "続きを予想して、モデルの確率と見比べる" },
          { id: "grow", text: "棒を押して、文章を5片伸ばす" },
          { id: "odd", text: "いちばん上ではない棒を押して、そのあとの文を読む" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok;
          const text = "ある日、太郎は川へ行きました。川で太郎は大きな";
          const next = h("div.stack");
          const guess = ui.guess({
            q: "この続きに来る一片は、どれだと思いますか。",
            options: ["魚", "いも", "きのこ"],
            reveal: (i) => {
              const p = M.softmax(model.run([tok.bos, ...tok.encode(text)]).logits);
              const bars = ui.nextBars({ tok, n: 5 });
              bars.update(p, { hot: tok.encode("魚")[0] });
              put(next, bars.el, h("p", (i === 0 ? "同じ予想です。" : "豆LLMの予想は「魚」でした。") + "モデルは「川」と「大きな」の両方を手がかりにしています。こんどは自由に続きを選んで、文章を作ってください。"), free());
              ctx.done("pick");
              return "";
            },
          });
          const free = () => M.machine({ tok, model, start: "ある日、花子は", n: 6, onPick: ({ id, top, count }) => {
            if (count >= 5) ctx.done("grow");
            if (id !== top) ctx.done("odd");
          } }).el;
          root.append(h("p.machine-text", { style: { "min-height": "0" } }, tok.encode(text).map((i) => h("span", tok.vocab[i])), h("span.caret")), guess, next);
        },
        point: `<p>LLMの出力は1つの答えではなく、<mark>候補すべてに付いた確率の一覧</mark>です。豆LLMなら448個、2019年のGPT-2なら50,257個の確率が、1回の計算で出ます。</p>
<p>確率は「この文章の続きとして、どれくらい来やすいか」を表します。事実として正しいかどうかを採点した数ではありません。</p>`,
        more: { title: "「次を当てる」という考えは、昔からある", html: `<p>情報理論で知られるシャノンは1951年、人に英文の次の文字を当ててもらい、英語にどれくらい規則性があるかを見積もりました。当てたのは文字で、いまのLLMの一片とは違いますが、「言葉の規則は、次を当てる力に表れる」という考え方は同じです。</p>
<p>なお、隠した部分を少しずつ埋めていく拡散型の言語モデルも研究されています。この教材では、広く使われている「次の一片を当てる」型を扱います。</p>` },
      },
      {
        id: "loop",
        title: "選んでは、また読む",
        labTitle: "1片ずつ書かせる",
        text: `<p>1回の計算で決まるのは、次の一片だけです。では、長い文章はどう書くのでしょうか。</p>
<p>答えは、くり返しです。確率をもとに一片を選び、文章の後ろに付ける。そして<mark>伸びた文章を、もう一度読む</mark>。選んだ一片が、次の予想の材料になります。</p>
<p>文章がいつ終わるかも、同じ計算で決まります。候補の中には[[eos|「終わり」を表す特別な印]]があり、それが選ばれたところで止まります。</p>`,
        tasks: [
          { id: "one", text: "「1回だけ進める」を押して、4つの段階を順に見る" },
          { id: "end", text: "〔終〕が選ばれるまで、続けて動かす" },
          { id: "again", text: "同じ書き出しでもう1話書かせ、前の話と読み比べる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, start = "雨の日、直子は";
          const flow = ui.phases(["文章を読む", "確率を出す", "1つ選ぶ", "後ろに付ける"], { loop: true });
          const text = h("p.machine-text", { "aria-live": "off" }), bars = ui.nextBars({ tok, n: 5 });
          const turns = ui.stat("計算した回数", "0"), size = ui.stat("いまの長さ", "0"), past = h("div.stack");
          const pick = M.sampler(); // 棒に出した確率のまま選ぶ
          let ids, made, cache, logits, stories = 0;
          const paint = (last) => put(text, ids.slice(1).map((id, i) => h("span", { class: i >= ids.length - 1 - made ? (last && i === ids.length - 2 ? "auto last" : "auto") : null }, tok.vocab[id])));
          const begin = () => {
            ids = [tok.bos, ...tok.encode(start)]; made = 0;
            const r = model.run(ids); cache = r.cache; logits = r.logits;
            paint(); flow.set(-1); turns.set("0"); size.set(String(ids.length - 1) + "片");
            bars.update(M.softmax(logits));
          };
          const over = () => ids[ids.length - 1] === tok.eos || ids.length > 120;
          /** 1回ぶん進める。pace() は1段階の長さ (ミリ秒) */
          const turn = async (pace) => {
            if (over()) begin();
            flow.set(0); await M.sleep(pace()); if (ctx.signal.aborted) return false;
            const { id, probs } = pick(logits);
            flow.set(1); bars.update(probs); await M.sleep(pace()); if (ctx.signal.aborted) return false;
            flow.set(2); bars.update(probs, { hot: id, dim: (i) => i !== id }); await M.sleep(pace()); if (ctx.signal.aborted) return false;
            flow.set(3); ids.push(id); made++; paint(true);
            turns.set(fmt.int(made)); size.set(ids.length - 1 + "片");
            if (!over()) logits = model.step(cache, id);
            await M.sleep(pace());
            if (over()) {
              flow.set(-1);
              ctx.done("end");
              past.prepend(h("div", h("p.note", `${++stories}話目`), h("p.out", tok.decode(ids.slice(1, -1)))));
              if (stories > 1) ctx.done("again");
              return false;
            }
          };
          const fast = () => [420, 160, 45, 4][speed.value];
          let busy = false;
          // 「続けて動かす」と同じ列に並べる (play.once)。前の回が終わる前に次を始めると、古い予想で選んだ一片が文の途中に入る
          const one = ui.button("1回だけ進める", async () => { if (busy || play.on) return; busy = true; await play.once(() => turn(() => (play.on ? fast() : 550))); busy = false; ctx.done("one"); }, { kind: "sub" });
          const speed = ui.slider({ label: "速さ", min: 0, max: 3, step: 1, value: 2, show: (v) => ["ゆっくり", "ふつう", "速い", "とても速い"][v] });
          const play = ui.player({ step: () => turn(fast), delay: 0, onState: (on) => (one.disabled = on) });
          begin();
          root.append(flow.el, text, bars.el, h("div.stats", turns.el, size.el), ui.row(play.el, one, speed), past);
        },
        point: `<p>長い文章も、<mark>「読む → 確率を出す → 1つ選ぶ → 付け足す」のくり返し</mark>で書かれます。返事が一片ずつ画面に出てくるのは、演出ではなく、この順に作られているからです。</p>
<p>確率に従って選ぶので、同じ書き出しでも毎回違う話になります。まれに確率の低い一片が選ばれ、そこから文が乱れることもあります。選び方は6章で詳しく試します。</p>`,
        more: { title: "先のことは何も考えていないのか", html: `<p>出力が一片ずつだからといって、先を見ていないとは限りません。Anthropicは2025年に、Claude 3.5 Haikuが韻を踏む詩を書くときの、内部の動きを調べました。すると、2行目を書き始める前に、行末に置く語の候補を用意している証拠が見つかりました。</p><p>つまり「一片ずつ出す」ことと「内部で先を見込んで計算する」ことは両立します。</p>` },
      },
      {
        id: "context",
        title: "文脈を変えると、予想も変わる",
        labTitle: "文の一部だけを変える",
        text: `<p>同じ「大きな」の続きでも、川の話か畑の話かで、来そうな言葉は違います。モデルはそれまでの文章全体を手がかりにします。この手がかりの部分を[[context|文脈]]と呼びます。</p>
<p>2つの文を並べて、どの言葉を変えると予想が動くかを調べてください。青い縦線は、もう一方の文での確率を表します。ほとんど来そうにない言葉には付きません。</p>`,
        tasks: [
          { id: "place", text: "場所を変えて、確率の一覧がどう変わるかを見る" },
          { id: "name", text: "名前だけを変えて、ほとんど変わらないことを確かめる" },
          { id: "find", text: "「きのこ」がいちばん上に来る場所を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok;
          const places = ["川", "畑", "森", "海", "市場"], names = ["太郎", "花子", "勇太"];
          const set = [{ n: "太郎", p: "川" }, { n: "太郎", p: "畑" }], probs = [], view = [];
          const line = (c) => `ある日、${c.n}は${c.p}へ行きました。${c.p}で${c.n}は大きな`;
          const run = () => {
            set.forEach((c, i) => (probs[i] = M.softmax(model.run([tok.bos, ...tok.encode(line(c))]).logits)));
            view.forEach((v, i) => { put(v.text, line(set[i]), h("span.caret")); v.bars.update(probs[i], { ghost: probs[1 - i], max: 1 }); });
            if (set.some((c, i) => tok.vocab[M.argmax(probs[i])] === "きのこ")) ctx.done("find");
          };
          const side = (i) => {
            const text = h("p", { style: { "line-height": "2" } }), bars = ui.nextBars({ tok, n: 5 });
            view[i] = { text, bars };
            return h("div.group", h("h4", ["1つ目の文", "2つ目の文"][i]),
              ui.seg({ label: "場所", options: places, value: set[i].p, onChange: (v) => { set[i].p = v; run(); ctx.done("place"); } }).el,
              ui.seg({ label: "名前", options: names, value: set[i].n, onChange: (v) => { set[i].n = v; run(); ctx.done("name"); } }).el,
              text, bars.el);
          };
          root.append(h("div.split", side(0), side(1)));
          run();
        },
        point: `<p>モデルの中の数は1つも変わっていません。変わったのは、読ませた文章だけです。<mark>LLMの答えを変えるいちばん手軽な方法は、文脈を変えること</mark>です。</p>
<p>12章の「頼み方」も、15章の「資料を渡す」方法も、この性質を使っています。</p>`,
      },
      {
        id: "size",
        title: "骨組みは同じ、大きさが違う",
        labTitle: "重みの数を、広さで比べる",
        text: `<p>豆LLMも、ChatGPTやClaudeの土台も、「次の一片を当てる」計算をしています。大きく違うのは、覚えるための数、つまり[[parameter|重み]]（パラメーター）の個数です。</p>
<p>重み1個を、方眼紙の1ミリ四方の1マスとしましょう。豆LLMの387,744個は、一辺62センチの正方形に収まります。では、ほかのモデルはどれくらいの広さになるでしょうか。</p>`,
        tasks: [
          { id: "guess", text: "GPT-3の正方形の大きさを予想する" },
          { id: "zoom", text: "つまみを動かして、いちばん大きな正方形が見えるまで離れる" },
        ],
        lab(root, ctx) {
          const models = [["豆LLM", "", 387744], ["GPT-2", "（2019年、最大の版）", 1.542e9], ["GPT-3", "（2020年）", 1.75e11], ["Llama 3.1", "（2024年、最大の版）", 4.05e11]];
          const side = (n) => Math.sqrt(n) / 1000; // メートル
          const len = (m) => (m < 1 ? Math.round(m * 100) + "センチ" : fmt.int(m) + "メートル");
          const at = (v) => 0.9 * 10 ** ((v / 100) * 2.9); // つまみの位置から、図の縦の長さ (メートル)
          const box = h("div"), cap = h("p.note", { "aria-live": "polite" });
          const mame = { fill: "var(--shu)", rx: 1 }, big = { fill: "var(--ai-wash)", stroke: "var(--ai)", "stroke-width": 1.5 }, line = { fill: "none", stroke: "var(--ink2)", "stroke-width": 1.5, "stroke-dasharray": "5 4" };
          // 図に描くもの。あとのものほど手前に出る。年と版は下の表にあるので、札には名前と長さだけを書く
          const shapes = [
            ...models.map(([name, , n], i) => ({ w: side(n), h: side(n), look: i ? big : mame, bold: true, t: `${name} ${len(side(n))}` })).reverse(),
            { w: 8, h: 8, look: line, t: "教室（約8メートル四方）" }, { w: 105, h: 68, look: line, t: "サッカー場（105×68メートル）" },
          ];
          const draw = () => {
            const W = box.clientWidth, H = Math.min(340, W), view = at(zoom.value), k = H / view;
            if (!W) return;
            const g = M.s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "重みの数を正方形の広さで比べた図", style: { display: "block" } }), tags = [];
            put(box, g); // 札の幅は、画面に置いてから測る
            for (const x of shapes) if (x.w * k > 3) g.append(M.s("rect", { x: 1, y: H - 1 - x.h * k, width: x.w * k, height: x.h * k, ...x.look }));
            // 札は小さいものから順に、右上の角の内側へ置く。入りきらなければ左へ寄せ、ほかの札に重なるなら出さない
            for (const x of [...shapes].sort((a, b) => a.h - b.h)) {
              if (x.h * k < 24 || x.h * k > H * 1.6) continue;
              const t = g.appendChild(M.s("text", { y: Math.max(20, H - x.h * k + 19), style: { font: `${x.bold ? 700 : 400} 14.5px var(--text)`, fill: "var(--ink)", "paint-order": "stroke", stroke: "var(--panel)", "stroke-width": "4px" } }, x.t));
              const right = Math.min(x.w * k, W - 6) - 8, fits = right - t.getComputedTextLength() > 9;
              t.setAttribute("x", fits ? right : 9); t.setAttribute("text-anchor", fits ? "end" : "start");
              const b = t.getBBox();
              if (tags.some((a) => b.x < a.x + a.width && a.x < b.x + b.width && b.y < a.y + a.height && a.y < b.y + b.height)) t.remove(); else tags.push(b);
            }
            cap.textContent = `いま見えている高さは約${len(view)}。` + (side(models[0][2]) * k < 3 ? "豆LLMは小さすぎて、もう見えません。" : "左下の赤い正方形が豆LLMです。");
          };
          const zoom = ui.slider({ label: "離れて見る", min: 0, max: 100, step: 1, value: 0, show: (v) => len(at(v)), ends: ["机の上", "空の上"], onInput: (v) => { draw(); if (side(models[3][2]) < at(v) * 0.99) ctx.done("zoom"); } });
          const fixed = (t) => h("span", { style: { "white-space": "nowrap" } }, t), byWord = (t) => h("span", { style: { "word-break": "keep-all" } }, t); // 狭い画面でも、数や「2019年」を途中で折り返さない
          const show = h("div.stack", { hidden: true }, box, cap, zoom.el, ui.table(["モデル", "重みの数", "一辺"], models.map(([a, more, n], i) => [byWord(a + more), fixed(i ? fmt.big(n) : fmt.int(n)), fixed(len(side(n)))])));
          new ResizeObserver(draw).observe(box);
          root.append(ui.guess({ q: "重みが1,750億個あるGPT-3の正方形は、一辺どれくらいでしょう。", options: ["約6メートル（教室の中に収まる）", "約60メートル（校庭くらい）", "約420メートル（校庭をはみ出す）"], reveal: (i) => { show.hidden = false; draw(); ctx.done("guess"); return (i === 2 ? "そのとおりです。" : "もっと大きく、") + "一辺は約418メートルです。つまみを動かして確かめてください。"; } }), show);
        },
        point: `<p>豆LLMと大きなモデルは、<mark>計算の骨組みが同じで、規模が桁違いです</mark>。この教材で豆LLMを分解して分かったことは、大きなモデルを考えるときにも役立ちます。</p>
<p>ただし、規模が違えば、できることも違います。大きくすると何が変わるかは8章で確かめます。</p>`,
        more: { title: "答えを表から探しているのではない", html: `<p>モデルの中に、質問と答えの対応表はありません。あるのは重みという数の集まりだけで、文章が入るたびに計算して確率を出します。</p><p>その一方で、学習のときに何度も出てきた文章を、ほぼそのまま書けるほど覚えていることもあります。「丸ごと保存している」も「まったく覚えていない」も正確ではありません。覚え方は5章と7章で見ます。</p>` },
      },
    ],

    quiz: [
      { id: "output", q: "LLMが1回の計算で出すものは、どれですか。", options: [
        { t: "次に来る一片の候補すべてに付いた確率", ok: true, why: "ここから1つを選び、文章の後ろに付けます。" },
        { t: "質問への答えを最後まで書いた文章", why: "文章は、一片を選ぶ計算を何度もくり返して作ります。" },
        { t: "いちばん正しいと判定した単語1つ", why: "出るのは1つの答えではなく確率の一覧で、正しさの採点でもありません。" },
        { t: "質問に関係する文章を探した検索結果", why: "検索はしていません。外の資料を渡して答えさせる方法は15章で扱います。" },
      ] },
      { id: "loop", type: "order", q: "文章を書くときの流れを、順に並べてください。", items: ["ここまでの文章を読む", "候補すべての確率を出す", "確率をもとに一片を選ぶ", "選んだ一片を文章の後ろに付ける"], why: "4つ目が終わると、伸びた文章で1つ目に戻ります。" },
      { id: "context", q: "「川で太郎は大きな」の「川」を「畑」に変えると、続きの確率が変わりました。なぜでしょうか。", options: [
        { t: "モデルは同じままで、読ませた文章が変わったから", ok: true, why: "重みは1つも変わっていません。同じ重みでも、文脈が変われば計算の結果が変わります。" },
        { t: "モデルの重みが、畑の話に合わせて書きかわったから", why: "使っているあいだ、重みは変わりません。変わるのは学習のときです（7章）。" },
        { t: "候補の一覧に、畑でとれる「いも」が加わったから", why: "候補の一覧は決まっていて、使っている途中で増えることはありません（2章）。" },
      ] },
      { id: "true", type: "multi", q: "正しい説明はどれですか。", options: [
        { t: "選んだ一片は、次の予想の材料になる", ok: true, why: "だから、途中で選んだ言葉がその後の話を決めていきます。" },
        { t: "「終わり」の印が選ばれると、文章が終わる", ok: true, why: "決めておいた長さの上限で止めることもあります。" },
        { t: "確率が高い続きは、事実として確かめられている", why: "確率は「続きとして来やすい度合い」です。もっともらしい間違いは14章で扱います。" },
        { t: "一片は、1文字や記号だけのこともある", ok: true, why: "単語くらいの長さのことが多いのですが、単語の一部だけのこともあります（2章）。" },
      ] },
    ],

    explain: {
      prompt: "友人に「LLMって、何をしている機械なの？」と聞かれました。2〜3文で説明してください。",
      points: ["次に来る一片を当てている", "1つの答えではなく、候補すべてに確率を付けている", "選んで付け足し、また読む、というくり返しで文章になる"],
      model: "LLMは、ここまでの文章を読んで、次に来る一片の候補すべてに確率を付ける機械です。そこから1つを選んで文章の後ろに付け、伸びた文章をまた読みます。このくり返しで、長い文章ができあがります。",
    },

    sources: [
      { t: "OpenAI, GPT-2 の公式コード（一片を選んで付け足すくり返し）", u: "https://github.com/openai/gpt-2/blob/master/src/sample.py" },
      { t: "OpenAI, tiktoken の公式コード（GPT-2の一覧の数）", u: "https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py" },
      { t: "OpenAI, GPT-2 のモデルカード（最大の版の重みの数）", u: "https://github.com/openai/gpt-2/blob/master/model_card.md" },
      { t: "Meta, Llama 3.1 - Prompt Formats（発言の終わりを表す印）", u: "https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/prompt_format.md" },
      { t: "Shannon（1951）, Prediction and Entropy of Printed English", u: "https://www.nokia.com/bell-labs/publications-and-media/publications/prediction-and-entropy-of-printed-english/" },
      { t: "Anthropic（2025）, Tracing the thoughts of a large language model", u: "https://www.anthropic.com/research/tracing-thoughts-language-model" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の規模）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（Llama 3.1の規模）", u: "https://arxiv.org/abs/2407.21783" },
    ],
  });
})((globalThis.Mame ??= {}));
