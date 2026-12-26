/* 1章 次のトークンを当てる (第2版の手本)
   どの節も、舞台 (図) は1つ。カードが進むと、同じ図が動き、伸び、入れかわる。数はすべて、その場で豆LLMが計算した本物の値。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;

  M.css("next", `
.l-next-wait { display: grid; place-items: center; min-height: 112px; padding: 8px 12px; border: 1.6px dashed var(--shu); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-note)/1.5 var(--head); color: var(--ink2); text-align: center; }
.l-next-flow { display: grid; justify-items: center; min-width: 0; }
.l-next-key { display: flex; align-items: center; gap: 7px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-next-key::before { content: ""; height: 16px; border-left: 2.2px solid var(--pencil); }
.l-next-hit { display: inline-flex; align-items: center; gap: 5px; }
.l-next-hit .f-tk { min-height: 24px; font-size: var(--fs-tick); }
.l-next-stories { display: grid; gap: 10px; }
.l-next-story { display: grid; gap: 2px; padding: 7px 11px 9px; border: 1.4px solid var(--shu); border-radius: var(--wob); background: var(--sheet); }
.l-next-story h4 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: var(--fs-note); color: var(--shu-ink); }
.l-next-story h4 small { font: 400 var(--fs-tick)/1.4 var(--mono); color: var(--ink2); }
.l-next-story p { font-size: var(--fs-note); line-height: 1.8; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; } /* 長い話は、4行で止める */
.l-next-story .given { border-bottom: 2.5px solid var(--ai); }
.l-next-story .same { color: var(--ink2); }
.l-next-story .f-tk { min-height: 26px; margin: 0 2px; vertical-align: 1px; }
.l-next-story.empty { border-style: dashed; }
.l-next-story.empty p { color: var(--ink2); }
.l-next-lens { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-next-cells rect { fill: var(--shu); stroke: var(--sheet); stroke-width: .5; }
.l-next-zoom .slider-top label { font: 600 var(--fs-note)/1.4 var(--head); color: var(--ai); }
.l-next-zoom .slider output { font-size: var(--fs-note); }
.l-next-lane { display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); padding: 7px 10px 10px; border: 1.4px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); }
.l-next-model { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; font: 600 var(--fs-note)/1.4 var(--head); }
.l-next-model small { font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-next-how { display: inline-flex; align-items: center; gap: 2px; margin-left: auto; }
.l-next-how .f-cap { font-size: var(--fs-tick); }
`);

  const tiles = (tok, text, kind = "given") => tok.split(text).map((t) => ({ t, kind }));
  /** 4節: 重み1個を、1ミリ四方の1マスとして並べたときの正方形 */
  const MODELS = [["豆LLM", 387744], ["GPT-2", 1.542e9], ["GPT-3", 1.75e11], ["Llama 3.1", 4.05e11]];
  const side = (k) => Math.sqrt(k) / 1000; // 一辺 (メートル)
  const len = (m) => (m < 1 ? Math.round(m * 100) + "センチ" : fmt.int(m) + "メートル");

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
          { kind: "got", say: "[[llm|LLM]]が1回の計算で出すのは、<mark>次のトークンの確率の一覧</mark>です。", big: { as: "same", t: "GPT-2なら、50,257個の候補すべてに確率が付きます。" }, work: "確率が高い答えは「もっともらしい」だけです。正しいかどうかは、別に確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, name = (id) => `「${tok.vocab[id]}」`;
          const TEXT = "ある日、太郎は畑へ行きました。畑で太郎は", OPT = ["大根", "いも", "魚"].map((t) => tok.encode(t)[0]);
          const probs = M.softmax(model.run([tok.bos, ...tok.encode(TEXT)]).logits), best = M.argmax(probs);
          // 見る・予想する・方眼で使う図: 札の列 → 豆LLM → 確率の棒 (か、語彙の方眼)
          const strip = F.tokens({ label: "読ませる文章" }), pipe = F.pipe(), bars = F.bars({ tok, n: 5 }), grid = F.vocab({ tok });
          const wait = h("p.l-next-wait", "豆LLMの計算は、予想のあとで"), outName = h("span", "次に来るトークンの確率");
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
          // 分かるで使う、まとめの図
          const bars3 = F.bars({ tok, n: 3, small: true, label: "「畑で太郎は」の続きの確率、上位3つ" });
          bars3.update(probs);
          const sum = F.scene("next-sum", h("div.l-next-flow", F.flow([{ t: "文章", tone: "ai" }, { t: "豆LLM", hatch: true }, { t: "確率の一覧", sub: "448個", tone: "shu" }], { seed: "n1", label: "文章を豆LLMに渡すと、448個の確率の一覧が返る" })), bars3);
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
          { kind: "touch", say: "同じ書き出しで、もう1話書かせてください。同じ話になるでしょうか。", goals: [{ id: "again", t: "2つの話を見比べる" }] },
          { kind: "got", say: "長い文章も、<mark>「読む→確率を出す→選ぶ→付け足す」のくり返し</mark>で書かれます。", sub: "終わるのは、[[eos|「終わり」を表すトークン]]が選ばれたときです。", big: { as: "same", t: "返事が少しずつ表示されるのは、この順に作られているからです。" }, work: "同じ依頼でも、答えは毎回少し変わります。変わる前提で使います。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, START = "雨の日、直子は", given = tok.encode(START).length, LIMIT = 100;
          // くり返しの輪: ①読む (札の列) → ②確率を出す (棒) → ③1つ選ぶ (くじの帯) → ④後ろに付けて、また読む
          const strip = F.tokens({ label: "いまの文章", small: true }), bars = F.bars({ tok, n: 3, small: true }), lot = F.lot({ tok });
          const loop = F.loop({ label: "くり返しの輪：読む、確率を出す、1つ選ぶ、後ろに付けて、また読む", back: "後ろに付けて、また読む" });
          const s1 = loop.step("読む", strip), s2 = loop.step("確率を出す", bars), s3 = loop.step("1つ選ぶ", lot);
          const stories = h("div.l-next-stories");
          const flow = h("div.l-next-flow", F.flow([{ t: "読む", tone: "ai" }, { t: "確率", tone: "shu" }, { t: "選ぶ", tone: "shu" }, { t: "付ける", tone: "shu" }], { seed: "n2", loop: "もう一度", gap: 20, label: "読む、確率を出す、1つ選ぶ、後ろに付ける。そして、もう一度読む" }));
          const el = F.scene("next-loop", loop, stories, flow);
          st.done ??= []; // 書き終えた話 (トークンの番号の並び)
          let ids, cache, logits, made = 0, gen = 0, busy = false, owner = 0; // gen: 書いている話の番号 (変わると、途中の動きは止まる) / owner: いま図を動かしている操作の番号
          const take = () => { busy = true; one.disabled = true; again.disabled = true; return ++owner; };
          const free = (me) => { if (me === owner) { busy = false; one.disabled = false; again.disabled = false; } };
          const stop = () => { gen++; owner++; busy = false; one.disabled = false; again.disabled = false; loop.on(-1); };
          const over = () => ids[ids.length - 1] === tok.eos || ids.length > LIMIT;
          const paint = (fresh) => { strip.set(ids.slice(1).map((id, i) => ({ t: tok.vocab[id], kind: i >= given ? "auto" : "given", fresh: fresh && i === ids.length - 2 })), { blank: !over(), tail: 11 }); s1.side(`${ids.length - 1}トークン`); };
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
            const a = st.done[0], k = ctx.guess("end"), n = a.length - 1 - given;
            if (a[a.length - 1] === tok.eos) ctx.result(k === 0 ? "予想どおり、" : "", "くじで", h("b", "〔終〕"), `が出て、止まりました。「終わり」も、候補の1つです。計算は${n}回でした。`);
            else ctx.result(`ここでは、${LIMIT}トークンで切りました。ふつうは、〔終〕が選ばれて止まります。`);
          };

          // 見比べの図: 2つの話を上下に並べる。分かれた所のトークンを、札で示す
          const story = (x, no, d) => {
            const words = x.slice(1).filter((id) => id !== tok.eos).map((id, i) => {
              const t = tok.vocab[id], at = i + 1; // at は、ids の中での位置
              return at <= given ? h("span.given", t) : d > 0 && at === d ? F.tk(t, "auto sm") : d > 0 && at < d ? h("span.same", t) : t;
            });
            return h("div.l-next-story", h("h4", `${no}話目`, h("small", `計算 ${x.length - 1 - given}回`)), h("p", words));
          };
          const empty = (no) => h("div.l-next-story.empty", h("h4", `${no}話目`), h("p", "まだ書いていません"));
          /** 2つの話が分かれる位置。最後まで同じなら -1。書いている途中 (live) で、まだ分かれていなければ 0 */
          const split = (a, b, live) => { let d = given + 1; while (d < a.length && d < b.length && a[d] === b[d]) d++; return live && d >= b.length ? 0 : d < a.length || d < b.length ? d : -1; };
          /** 見比べの図を描く。b を渡すと、いちばん新しい話と b (書いている途中の話) を並べる。省くと、書き終えた新しい2話を並べる */
          const pair = (b, live) => {
            const n = st.done.length, a = st.done[b ? n - 1 : Math.max(0, n - 2)], z = b || (n > 1 ? st.done[n - 1] : null), no = b ? n : Math.max(1, n - 1);
            if (!z) { put(stories, story(a, 1, 0), empty(2)); return 0; }
            const d = split(a, z, live);
            put(stories, story(a, no, d), story(z, no + 1, d));
            return d;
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

          return {
            el,
            async to(i) {
              const first = !ids;
              loop.el.hidden = i >= 2; stories.hidden = i !== 2; flow.hidden = i !== 3;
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
        figure: "札を入れかえる",
        cards: [
          { kind: "see", say: "川の話なので、「大きな」の続きは「魚」です。ほとんど迷っていません。" },
          { kind: "guess", key: "field", say: "「川」の札を「畑」に入れかえます。1位は何になるでしょう。", options: ["魚", "大根", "きのこ"] },
          { kind: "touch", say: "藍色の札を押すと場所が替わります。「きのこ」が1位の場所を探してください。", goals: [{ id: "find", t: "「きのこ」を1位にする" }] },
          { kind: "touch", say: "こんどは、名前の札だけを押してください。棒は動くでしょうか。", goals: [{ id: "name", t: "名前だけを入れかえる" }] },
          { kind: "got", say: "モデルは同じままです。変えたのは、<mark>読ませた文章だけ</mark>です。", sub: "読ませる文章の全体を、[[context|コンテキスト（文脈）]]と呼びます。", big: { as: "same", t: "プロンプトもRAGも、コンテキストを変えて答えを変える方法です。" }, work: "答えを変えたいときは、まず、渡す文章に足りないものを探します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, name = (id) => `「${tok.vocab[id]}」`;
          const PLACES = ["川", "畑", "森", "海", "市場"], NAMES = ["太郎", "花子", "勇太"];
          const line = (n, p) => `${NAMES[n]}は${PLACES[p]}で大きな`;
          const memo = new Map(), dist = (n, p) => { const k = n + "," + p; if (!memo.has(k)) memo.set(k, M.softmax(model.run([tok.bos, ...tok.encode(line(n, p))]).logits)); return memo.get(k); };
          // 図: 入れかえられる札の列 → 豆LLM (モデルは同じ) → 確率の棒。鉛筆の縦線は、入れかえる前の確率
          const strip = F.tokens({ label: "読ませる文章" }), pipe = F.pipe({ sub: "モデルは同じ" }), bars = F.bars({ tok, n: 4 }), key = h("p.l-next-key", { hidden: true }, "縦の線は、入れかえる前");
          const main = F.scene("next-ctx", F.part([F.tag("渡す"), "読ませる文章"], strip), pipe, F.part([F.tag("返る"), "次に来るトークンの確率"], bars, key));
          // まとめの図: 同じ豆LLMに、川の話と畑の話
          const both = F.pair({ tok, n: 3, names: ["川の話", "畑の話"] });
          both.update(dist(0, 0), dist(0, 1));
          const sum = F.scene("next-sum", both, h("p.f-cap", "同じ豆LLM"));
          const el = h("div", main, sum);
          let n = 0, p = 0, was = null, mode = 0;
          const next = (list, k) => (k + 1) % list.length;
          const drawStrip = (fresh) => strip.set(tok.split(line(n, p)).map((t) => {
            if (t === PLACES[p]) return mode >= 2 ? { t, kind: "mine", fresh: fresh === "p", onClick: () => change("p"), label: `場所「${t}」。押すと「${PLACES[next(PLACES, p)]}」に入れかわります` } : { t, kind: mode === 1 && was ? "mine" : "given", fresh: fresh === "p", ring: mode === 1 && !!was };
            if (t === NAMES[n]) return mode >= 3 ? { t, kind: "mine", fresh: fresh === "n", onClick: () => change("n"), label: `名前「${t}」。押すと「${NAMES[next(NAMES, n)]}」に入れかわります` } : { t, kind: "given" };
            return { t, kind: "given" };
          }), { blank: true });
          /** 棒: いまの上位3つと、入れかえる前の1位 */
          const drawBars = (grow) => {
            const cur = dist(n, p), ids = M.top(cur, 3).map((x) => x.id), old = was && M.argmax(was);
            if (was && !ids.includes(old)) ids.push(old); else ids.push(M.top(cur, 4)[3].id);
            bars.update(cur, { ids, was, hot: M.argmax(cur), grow });
            key.hidden = !was;
            return cur;
          };
          const change = (what) => {
            const focus = document.activeElement?.closest?.(".f-tks") === strip.el;
            was = dist(n, p);
            if (what === "p") p = next(PLACES, p); else n = next(NAMES, n);
            st.n = n; st.p = p;
            drawStrip(what); pipe.run();
            if (focus) strip.tiles.find((e) => e.matches("button") && e.textContent.startsWith(what === "p" ? PLACES[p] : NAMES[n]))?.focus({ preventScroll: true });
            const cur = drawBars(), top = M.argmax(cur);
            if (what === "p") {
              if (tok.vocab[top] === "きのこ") ctx.done("find");
              ctx.result("場所を", h("i", `「${PLACES[p]}」`), "にすると、1位は", h("b", name(top) + fmt.pct(cur[top])), M.argmax(was) === top ? "のままでした。" : "に変わりました。");
            } else {
              const move = Math.max(...M.top(cur, 4).map((x) => Math.abs(cur[x.id] - was[x.id]))) * 100;
              ctx.done("name");
              ctx.result("名前を", h("i", `「${NAMES[n]}」`), "にしても、1位は", h("b", name(top)), `のままです。いちばん動いた棒でも、${move < 0.05 ? "0.1ポイント未満" : move.toFixed(1) + "ポイント"}でした。`);
            }
          };
          const tell = () => {
            const a = dist(0, 0), b = dist(0, 1), t = M.top(b, 2), fish = tok.encode("魚")[0];
            ctx.result("1位は", h("b", name(t[0].id) + fmt.pct(t[0].p)), "、2位は", h("b", name(t[1].id) + fmt.pct(t[1].p)), `。「魚」は${fmt.pct(a[fish])}から${fmt.pct(b[fish])}に下がりました。`);
          };
          return {
            el,
            to(i) {
              mode = i; main.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 0) { n = 0; p = 0; was = null; }
              if (i === 1) { n = 0; if (ctx.guess("field") == null) { p = 0; was = null; } else { p = 1; was = dist(0, 0); tell(); } }
              if (i === 2 || i === 3) { n = st.n ?? 0; p = st.p ?? (ctx.guess("field") == null ? 0 : 1); was = null; }
              if (i < 4) { drawStrip(); drawBars(); }
            },
            async pick() {
              was = dist(0, 0); p = 1; n = 0;
              drawStrip("p"); pipe.busy(true);
              if (!M.calm()) await M.sleep(420);
              pipe.busy(false);
              if (ctx.signal.aborted || ctx.at !== 1) return;
              pipe.run(); drawBars(); tell();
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
          { kind: "got", say: "豆LLMも大きなモデルも、<mark>計算の骨組みは同じで、重みの数が桁違い</mark>です。", big: { as: "partly", t: "できることは、規模で変わります。[[ch:scale]]で確かめます。" }, work: "大きなモデルは、できることが多めで、時間と費用もかかります。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), st = ctx.state;
          const NEAR = 0.9, FAR = 520, SPAN = 3, at = (v) => NEAR * 10 ** ((v / 100) * SPAN), pos = (m) => Math.max(0, Math.min(100, (Math.log10(m / NEAR) / SPAN) * 100)); // つまみの位置と、図の縦に入る長さ (メートル)
          // 豆LLMの重みのうち、はじめの144個。拡大鏡の中に、値の大きさを濃さで描く
          const some = Array.from(model.w.wte.slice(0, 144)), top = Math.max(...some.map(Math.abs));
          const over = (g, { W, k, x0, y0, text }) => {
            const rule = 0.3 * k, sd = side(MODELS[0][1]) * k;
            if (rule > 44 && rule < W * 0.7) { g.append(s("path", { class: "ground", d: `M${x0} ${y0 + 9}h${rule.toFixed(1)}M${x0} ${y0 + 5}v8M${(x0 + rule).toFixed(1)} ${y0 + 5}v8` })); text("ものさし30センチ", x0 + rule + 6, y0 + 15, "ref-t", "start"); }
            if (sd <= 110) return;
            const R = Math.min(58, W * 0.16), cx = Math.min(W - R - 10, x0 + sd + R + 22), cy = R + 30, c = (R * 1.36) / 12, cells = s("g.l-next-cells");
            g.append(s("path", { class: "ground", style: { "stroke-width": 1.2 }, d: M.pen("lens").line(x0 + sd * 0.72, y0 - sd * 0.62, cx - R * 0.8, cy + R * 0.62, 0.7) }), s("circle.l-next-lens", { cx, cy, r: R }));
            some.forEach((x, j) => cells.append(s("rect", { x: cx - c * 6 + (j % 12) * c, y: cy - c * 6 + Math.floor(j / 12) * c, width: c, height: c, "fill-opacity": (0.06 + (0.94 * Math.abs(x)) / top).toFixed(2) })));
            g.append(cells, s("circle", { cx: x0 + sd * 0.72, cy: y0 - sd * 0.62, r: 4, fill: "none", stroke: "var(--pencil)", "stroke-width": 1.4 }));
            text("本物の重み。1マス1個", Math.min(W - 6, cx + R), cy + R + 16, "ref-t");
          };
          const sc = F.scale({
            items: MODELS.map(([name, k], i) => ({ name, side: side(k), tone: i ? "" : "shu" })),
            refs: [{ name: "教室", w: 8, h: 8 }, { name: "サッカー場", w: 105, h: 68 }],
            len, label: "重みの数を、正方形の広さで比べた図", over,
          });
          const far = () => { if (side(MODELS[3][1]) < sc.now * 0.99) ctx.done("zoom"); };
          const zoom = ui.slider({ label: "離れて見る", min: 0, max: 100, step: 1, value: 0, show: (v) => "高さ " + len(at(v)), ends: ["机の上", "空の上"], onInput: (v) => { st.v = v; sc.view(at(v)); far(); } });
          const tool = h("div.l-next-zoom", zoom.el);
          const el = F.scene("next-size", sc, tool);
          const gpt3 = side(MODELS[2][1]), tell = (k) => ctx.result(k === 2 ? "そのとおりです。" : "もっと大きく、", "一辺は", h("b", `約${fmt.int(gpt3)}メートル`), `です。サッカー場が${Math.floor(gpt3 ** 2 / (105 * 68))}面入ります。豆LLMは、もう点です。`);
          return {
            el,
            to(i) {
              sc.stop();
              tool.hidden = i !== 2;
              const k = ctx.guess("gpt3");
              if (i === 0) sc.view(NEAR);
              if (i === 1) { sc.view(k == null ? NEAR : FAR); if (k != null) tell(k); }
              if (i === 2) { const v = st.v ?? (k == null ? 0 : Math.round(pos(FAR))); zoom.set(v); sc.view(at(v)); far(); }
              if (i === 3) sc.view(800);
            },
            async pick(key, k) { tell(k); await sc.fly(FAR, { ms: 2400 }); },
          };
        },
        more: { title: "答えを、表から探しているのではない", html: `<p>図のGPT-2とLlama 3.1は、いちばん大きい版です。</p><p>モデルの中に、質問と答えの対応表はありません。あるのは重みという数の集まりだけで、文章が入るたびに計算して確率を出します。</p><p>その一方で、学習のときに何度も出てきた文章を、ほぼそのまま書けるほど覚えていることもあります。「丸ごと保存している」も「まったく覚えていない」も、正確ではありません。そのまま出る例は[[no:care]]、覚え方は[[no:layers]]と[[no:train]]で見ます。</p>` },
      },

      /* ---------------------------------------------------------------- 5節 */
      {
        id: "answer",
        title: "続きを書く機械が、質問に答える",
        figure: "同じ質問を2つの豆LLMに",
        cards: [
          { kind: "see", say: "文章の続きを書く練習だけをした豆LLMです。この段階を[[pretraining|事前学習]]と呼びます。" },
          { kind: "guess", key: "raw", say: "この豆LLMに、質問をそのまま渡します。何と書くでしょう。", options: ["「農家です。」と答える", "「分かりません。」と書く", "別の質問を書く"] },
          { kind: "see", say: "質問と答えの手本でも練習させると、答えます。これを[[sft|指示学習]]と呼びます。" },
          { kind: "touch", say: "藍色の札で質問を変え、答えの裏側ものぞいてください。", goals: [{ id: "back", t: "裏側の文字列を見る" }, { id: "other", t: "質問を変える" }] },
          { kind: "got", say: "質問に答えるLLMも、<mark>1本の文字列の続きを書いている</mark>だけです。", sub: "いまの製品は、答えの前の「考え」も同じやり方で書きます。[[ch:chat]]と[[ch:reason]]で扱います。", big: { as: "same", t: "会話のアプリも、裏側では印の付いた1本の文字列を渡しています。" }, work: "会話を続けるほど、裏側で渡す文字列は長くなります。" },
        ],
        async scene(ctx) {
          const [base, sft] = await Promise.all([ctx.model("base"), ctx.model("sft")]), tok = ctx.tok, st = ctx.state, V = M.village;
          const WHO = ["太郎", "花子", "直子", "大輔"], name = (id) => `「${tok.vocab[id]}」`;
          const memo = new Map();
          /** その人の仕事を聞いたときに、2つの豆LLMが書く続き (いちばん確率の高いトークンを選び続けたもの) */
          const calc = (k) => {
            if (!memo.has(k)) {
              const text = V.question(WHO[k], "job"), write = (m, t) => { const out = []; for (const { id } of m.generate([tok.bos, ...tok.encode(t)], { max: 30, stop: tok.eos })) out.push(id); return out; };
              memo.set(k, { text, a: write(base, text), b: write(sft, V.prompt(text)), p: M.softmax(sft.run([tok.bos, ...tok.encode(V.prompt(text))]).logits) });
            }
            return memo.get(k);
          };
          // 図: 質問 (藍) → 事前学習だけの豆LLM / 指示学習のあとの豆LLM → それぞれが書いた続き (朱)
          const ask = F.tokens({ label: "質問" }), outA = F.tokens({ label: "事前学習だけの豆LLMが書いた続き", small: true }), outB = F.tokens({ label: "指示学習のあとの豆LLMが読んだ文字列と、書いた続き", small: true });
          const lane = (sub, how, out) => h("div.l-next-lane", h("p.l-next-model", M.bean(), "豆LLM", h("small", sub), h("span.l-next-how", F.arrow({ len: 16, seed: sub }), F.cap(how))), out.el);
          const laneA = lane("事前学習だけ", "そのまま渡す", outA), laneB = lane("指示学習のあと", "印を付けて渡す", outB);
          const main = F.scene("next-ask", F.part([F.tag("渡す"), "質問"], ask), laneA, laneB);
          // まとめの図
          const whole = F.tokens({ label: "裏側の1本の文字列", small: true });
          const sum = F.scene("next-sum", h("div.l-next-flow", F.flow([{ t: "質問", sub: "印を付ける", tone: "ai" }, { t: "豆LLM", hatch: true }, { t: "続き", sub: "答えと〔終〕", tone: "shu" }], { seed: "n5", label: "質問に印を付けて豆LLMに渡すと、続きとして、答えと〔終〕が返る" })), whole);
          const el = h("div", main, sum);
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
          const type = async (draw, n, me) => { for (let k = M.calm() ? n : 0; k <= n; k++) { draw(k); if (k < n) { await M.sleep(70); if (me !== job || ctx.signal.aborted) return false; } } return true; };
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
          const told = () => ctx.result(ctx.guess("raw") === 2 ? "予想どおり、" : "", "答えずに、", h("b", "別の質問"), "を続けました。太郎が農家だという文は、学習データに1,000回も出てくるのに、です。");
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++job;
              mode = i; who = i === 3 ? st.who ?? 0 : 0;
              main.hidden = i === 4; sum.hidden = i !== 4; laneB.hidden = i < 2;
              if (i === 4) { const d = calc(0); whole.set([...tiles(tok, V.prompt(d.text)), ...outs(d.b)]); return; }
              drawAsk();
              const guessed = ctx.guess("raw") != null;
              drawA(i === 0 || (i === 1 && !guessed) ? 0 : undefined);
              if (i === 1 && guessed) told();
              if (i === 3) ctx.tools(flip);
              if (i === 2 && from === 1) await type(drawB, calc(0).b.length, me); else drawB();
            },
            async pick() {
              const me = ++job;
              if (await type(drawA, calc(0).a.length, me) && ctx.at === 1) told();
            },
          };
        },
        more: { title: "なぜ、質問に質問で返したのか", html: `<p>事前学習だけの豆LLMが質問に質問で返したのは、質問だけが並ぶ文章を読んで育ったからです。質問のあとに答えが来る文章は、読んでいません。</p><p>大きなモデルも、まず大量の文章で「次を当てる」訓練を受けます。Claudeの公式文書は、この段階のモデルについて、質問に答えたり指示に従ったりするのが、もともと得意なわけではないと説明しています。</p>` },
      },
    ],

    quiz: [
      { id: "output", type: "tap", layout: "flow", q: "LLMが1回の計算で出すものは、どこですか。", parts: [
        { name: "読ませた文章", fig: (fig) => fig.strip(["ある日", "、", "太郎", "は"]), why: "これは、渡すほうです。" },
        { name: "豆LLMの箱", fig: (fig) => fig.box({ name: "豆LLM", sub: "", seed: "q1" }).el, why: "計算をする所です。中の数（重み）は、使っても変わりません。" },
        { name: "候補に付いた確率", fig: (fig) => fig.rows([["川", 0.176], ["山", 0.152], ["森", 0.138]]), ok: true, why: "候補すべてに付いた確率です。ここから1つを選び、文章の後ろに付けます。" },
        { name: "選ばれたトークン", fig: (fig) => fig.strip(["川"]), why: "選ぶのは、計算のあとです。くじのように選ぶので、毎回同じとは限りません。" },
      ] },
      { id: "loop", type: "order", q: "文章を書くときの流れを、順に並べてください。", items: ["ここまでの文章を読む", "候補すべての確率を出す", "確率に従ってトークンを1つ選ぶ", "選んだトークンを文章の後ろに付ける"], why: "4つ目が終わると、伸びた文章で1つ目に戻ります。「終わり」を表すトークンが選ばれるまで、くり返します。" },
      { id: "context", q: "チャットAIに「おすすめの本を教えて」と頼んだら、興味のない分野の本ばかりでした。モデルは替えられません。答えを変えるために、まず何をしますか。", options: [
        { t: "好きな分野や読みたい理由を、頼む文章に書き足す", ok: true, why: "モデルの重みが同じでも、読ませる文章（コンテキスト）が変われば、続きの確率が変わります。" },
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
