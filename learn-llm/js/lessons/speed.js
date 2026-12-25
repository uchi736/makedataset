/* speed: 速く・軽く動かす */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;
  const size = (n) => fmt.bytes(n).replace(" ", "");
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  /** 予想に答えたあと、結果の図が見える所まで画面を動かす */
  const look = async (el) => { await M.frame(); el.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" }); };

  M.css("speed", `
.l-speed-top { scroll-margin-top: 88px; }
.l-speed-lane { display: grid; gap: 8px; }
.l-speed-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 16px; }
.l-speed-head h4 { font-size: 18px; }
.l-speed-head p { font-size: 15px; color: var(--ink2); }
.l-speed-head b { font: 700 24px/1.3 var(--mono); color: var(--ink); margin: 0 .15em 0 .25em; }
.l-speed-now { background: color-mix(in srgb, var(--shu) 24%, var(--panel)); border-color: var(--shu); animation: l-speed-read .2s both; animation-delay: calc(var(--i, 0) * 45ms); }
.l-speed-kept { border-style: dashed; border-color: var(--edge); color: var(--ink2); }
.l-speed-next { display: inline-flex; align-items: center; gap: 6px; padding-left: 2px; color: var(--ink2); animation: l-speed-in .25s both; animation-delay: calc(var(--i, 0) * 45ms + 80ms); }
.l-speed-key { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 15px; color: var(--ink2); }
.l-speed-key i { display: inline-block; width: 22px; height: 16px; margin-right: 7px; border: 1px solid var(--shu); border-radius: 3px; vertical-align: -2px; background: color-mix(in srgb, var(--shu) 24%, var(--panel)); }
.l-speed-key i.kept { border: 1px dashed var(--edge); background: none; }
.l-speed-key i.busy { border-color: var(--ai); background: var(--ai); }
.l-speed-key i.idle, .l-speed-key i.held { border-color: var(--edge); background: repeating-linear-gradient(-45deg, var(--edge) 0 1.5px, transparent 1.5px 6px); }
.l-speed-key i.used { border-color: var(--c2); background: var(--c2); }
@keyframes l-speed-read { from { background: var(--panel); border-color: var(--line); } }
@keyframes l-speed-in { from { opacity: 0; transform: translateX(-6px); } }

.l-speed-race { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px clamp(14px, 4vw, 32px); }
.l-speed-race figure { display: grid; gap: 8px; align-content: start; }
.l-speed-race figcaption { font: 600 clamp(15px, 4.3vw, 17px)/1.45 var(--head); }
.l-speed-race svg { display: block; width: 100%; aspect-ratio: 4 / 3; border-left: 1.5px solid var(--edge); border-bottom: 1.5px solid var(--edge); }
.l-speed-race .now { fill: var(--shu); stroke: var(--shu); stroke-width: 1.5px; vector-effect: non-scaling-stroke; }
.l-speed-race .full { fill: var(--shu); }
.l-speed-race .kept { fill: color-mix(in srgb, var(--shu) 16%, var(--panel)); }
.l-speed-race .line { stroke: var(--ink2); stroke-width: 1.5px; stroke-dasharray: 5 4; vector-effect: non-scaling-stroke; }
.l-speed-plot { position: relative; }
.l-speed-plot span { position: absolute; right: 0; bottom: 75%; font-size: 14px; line-height: 1.5; color: var(--ink2); white-space: nowrap; }
.l-speed-race strong { font: 700 clamp(21px, 5.4vw, 27px)/1.3 var(--mono); }
.l-speed-race p { font-size: 15px; line-height: 1.6; color: var(--ink2); }

.l-speed-round { display: grid; gap: 2px; }
.l-speed-round p { font-size: 15px; line-height: 1.6; color: var(--ink2); }
.l-speed-round svg { display: block; }
.l-speed-round .from { stroke: var(--shu); stroke-width: 1.5; }
.l-speed-round .to { stroke: var(--shu); stroke-width: 1.25; opacity: .5; }
.l-speed-round .mark { stroke: var(--ai); stroke-width: 2; }
.l-speed-round text { font: 400 13.5px var(--mono); fill: var(--ink); text-anchor: middle; }
.l-speed-tools { gap: 12px 32px; }
.l-speed-diff { text-decoration: underline 2px var(--shu); text-underline-offset: 5px; }

.l-speed-box { min-width: 0; }
.l-speed-box svg { display: block; }
.l-speed-box .cell { fill: var(--cell); }
.l-speed-box .frame { fill: none; stroke: var(--ink); stroke-width: 2.5; }
.l-speed-box .w { fill: var(--c1); }
.l-speed-box .p { fill: var(--c2); }
.l-speed-box .o { fill: var(--c3); }
.l-speed-box .w.out { fill: color-mix(in srgb, var(--c1) 14%, var(--panel)); stroke: var(--c1); stroke-dasharray: 4 3; }
.l-speed-box .p.out { fill: color-mix(in srgb, var(--c2) 12%, var(--panel)); stroke: var(--c2); stroke-dasharray: 4 3; }
.l-speed-box text { font: 700 14px var(--mono); fill: var(--on-ai); text-anchor: middle; }
.l-speed-box text.out { fill: var(--ink); font-weight: 400; }
.l-speed-box text.say { fill: var(--ink); font: 400 15px var(--text); text-anchor: start; }
.l-speed-sum { display: grid; gap: 4px; }
.l-speed-sum li { display: grid; grid-template-columns: 14px 7.6em minmax(0, 1fr) auto; gap: 0 10px; align-items: baseline; font-size: 16px; line-height: 1.7; }
.l-speed-sum i { width: 14px; height: 14px; border-radius: 3px; transform: translateY(2px); }
.l-speed-sum span + span { color: var(--ink2); font-size: 15px; }
.l-speed-sum b { font-family: var(--mono); font-variant-numeric: tabular-nums; text-align: right; }
.l-speed-sum .all { border-top: 1.5px solid var(--edge); margin-top: 3px; padding-top: 5px; }

.l-speed-time { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 2px; }
.l-speed-time > ol { display: grid; grid-auto-rows: 1fr; height: 180px; align-items: center; font-size: 14px; line-height: 1; color: var(--ink2); }
.l-speed-time > .slider { grid-column: 2; }
.l-speed-board { position: relative; height: 180px; margin: 0 13px; --row: 45px; }
.l-speed-board > * { position: absolute; }
.l-speed-seat, .l-speed-job { height: calc(var(--row) - 4px); border-radius: 3px; transition: left .6s var(--ease), top .6s var(--ease), width .6s var(--ease), height .6s var(--ease); }
.l-speed-seat { left: 0; border: 1px solid var(--line); background: repeating-linear-gradient(-45deg, var(--line) 0 1.5px, transparent 1.5px 6px), var(--panel); }
.l-speed-job { background: var(--ai); color: var(--on-ai); display: grid; place-items: center; font: 700 14px/1 var(--mono); overflow: hidden; border: solid var(--panel); border-width: 0 1.5px 0 0; }
.l-speed-now-line { top: -5px; bottom: -4px; width: 0; border-left: 2.5px solid var(--ink); z-index: 1; }
.l-speed-mem { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 3px; }
.l-speed-mem li { position: relative; height: 28px; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; font: 700 14px/26px var(--mono); text-align: center; }
.l-speed-mem li.held { border-color: var(--edge); background: repeating-linear-gradient(-45deg, var(--edge) 0 1.5px, transparent 1.5px 6px); }
.l-speed-mem i { position: absolute; inset: 0 auto 0 0; background: var(--c2); }
.l-speed-mem li.odd i { background: color-mix(in srgb, var(--c2) 78%, var(--ink)); }
.l-speed-mem span { position: relative; color: var(--on-ai); }
@media (max-width: 460px) {
  .l-speed-sum li { grid-template-columns: 14px minmax(0, 1fr) auto; }
  .l-speed-sum span + span { grid-area: 2 / 2 / 3 / 4; }
}
`);

  /* ------------------------------------------------ 3節の計算に使うモデル (Llama 3) */
  // 重みの個数と層の数。キーとバリューの頭はどれも8個、頭1つの次元は128
  const LLAMA = { "8B": [8e9, 32], "70B": [70e9, 80], "405B": [405e9, 126] };
  const GB = 1e9, OTHER = 1 * GB;
  const gb = (x, d = 1) => (x >= 100 * GB ? fmt.int(x / GB) : fmt.fixed(x / GB, d)) + "GB";
  /** 何がどれだけメモリを使い、何人分まで載るか */
  const load = ({ model, bits, len, people, gpu }) => {
    const [n, layers] = LLAMA[model], w = (n * bits) / 8, piece = 2 * layers * 8 * 128 * 2, one = piece * len;
    const room = gpu * GB - w - OTHER;
    return { n, w, piece, one, kv: one * people, total: w + OTHER + one * people, room, fit: room < 0 ? 0 : Math.floor(room / one) };
  };

  /* ------------------------------------------------ 4節の模型: 1回の計算で、席にいる全員が1片ずつ進む */
  /** jobs: 返事の片の数の並び。wait が真なら、全員が終わるまで次の人を入れない */
  const seatPlan = (jobs, seats, wait) => {
    const free = Array(seats).fill(0);
    let t = 0;
    const list = jobs.map((n, i) => {
      let seat = i % seats;
      if (wait) { if (!seat) t = Math.max(...free); } else { t = Math.min(...free); seat = free.indexOf(t); }
      free[seat] = t + n;
      return { seat, at: t, n };
    });
    const end = Math.max(...free);
    // idle: 空いている席の割合 / first: 最初の一片が出るまでの平均
    return { list, seats, end, idle: 1 - sum(jobs) / (end * seats), first: sum(list.map((x) => x.at + 1)) / jobs.length };
  };

  M.lesson("speed", {
    goals: ["「KVキャッシュ」が何を取っておき、なぜメモリを使うのかを説明できる", "重みを丸めると、何が変わり、どこで壊れるかを確かめる", "モデル・文章の長さ・人数から、GPUに載るかを見積もれる"],

    steps: [
      {
        id: "cache",
        title: "同じ計算を、くり返さない",
        labTitle: "2つの書き方を比べる",
        text: `<p>LLMは多くの場合、GPUという計算用の部品で動かします。GPUには[[vram|専用のメモリ（VRAM）]]があり、まずモデルの重みを載せます。ところが文章を書き始めると、もう1つ、場所を取るものが増えていきます。</p>
<p>[[no:next]]では、一片を付け足すたびに「伸びた文章を、もう一度読む」と説明しました。けれども、毎回はじめから計算し直すと、文章が長くなるほど遅くなります。</p>
<p>[[no:attn]]で見たとおり、前の一片から後ろの一片は見えません。だから文章が伸びても、前の一片のキー（見出し）とバリュー（中身）は変わりません。<mark>一度計算したキーとバリューを取っておけば、計算するのは新しい一片だけで済みます</mark>。この取り置きを[[kvcache|KVキャッシュ]]と呼びます。</p>`,
        tasks: [
          { id: "three", text: "「1片書かせる」を3回押して、計算した片の数を比べる" },
          { id: "race", text: "80片書くと計算が何倍になるかを予想して、競走の結果を見る" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, { d, layers } = model.cfg;
          const start = [tok.bos, ...tok.encode("ある日、太郎は")], P = start.length, GOAL = 80, PART = 20;

          /* 1片ずつ見る */
          const lane = (title) => {
            const row = h("div.chips"), total = h("b", "0");
            let n = 0;
            const draw = (ids, from, next) => {
              put(row, ids.map((id, i) => h("span.chip", { class: from == null ? null : i < from ? "l-speed-kept" : "l-speed-now", style: { "--i": Math.max(0, i - from) } }, tok.vocab[id])),
                next != null && h("span.l-speed-next", { style: { "--i": ids.length - from } }, h("span", { "aria-hidden": "true" }, "→"), h("span.chip.fresh", tok.vocab[next])));
              if (from != null) total.textContent = fmt.int((n += ids.length - from));
            };
            draw(start);
            return { el: h("div.l-speed-lane", h("div.l-speed-head", h("h4", title), h("p", "のべ", total, "片を計算")), row), draw };
          };
          const redo = lane("毎回、はじめから計算する"), keep = lane("前の計算を取っておく");
          const say = h("p", { role: "status" }, "書き出しは同じ、豆LLMも同じです。計算のしかただけが違います。");
          const ids = start.slice(), cache = model.newCache();
          let turn = 0;
          const btn = ui.button("1片書かせる", () => {
            const seen = ids.slice(), from = cache.n, a = M.argmax(model.run(seen).logits);
            let logits;
            for (const id of seen.slice(from)) logits = model.step(cache, id);
            const b = M.argmax(logits), last = tok.vocab[seen[seen.length - 1]], t = tok.vocab[a];
            ids.push(a);
            redo.draw(seen, 0, a); keep.draw(seen, from, b);
            say.textContent = (turn++ ? `${turn}回目。上は${seen.length}片を計算し直し、下は新しい「${last}」だけを計算しました。` : `1回目は、どちらも${P}片を全部計算しました。`) + (a === b ? `次の一片は、どちらも「${t}」です。` : `次の一片は、上が「${t}」、下が「${tok.vocab[b]}」です。`);
            if (turn >= 3) ctx.done("three");
            if (turn >= 16) { btn.disabled = true; say.textContent += "この先は、下の競走で見てください。"; }
          });

          /* 80片の競走。同じ計算時間を交互に渡し、かかった時間を測る */
          const racer = (name, stores) => {
            const now = s("path", { class: stores ? "now" : "full" }), kept = s("path.kept"), n = h("strong"), ms = h("p");
            const svg = s("svg", { viewBox: `0 0 ${P + GOAL - 1} ${GOAL}`, preserveAspectRatio: "none", role: "img", "aria-label": `${name}ときに計算した片の図` }, kept, now, s("path.line", { d: `M0 ${PART}H${P + GOAL - 1}` })), tag = h("span");
            const me = { el: h("figure", h("figcaption", name), h("div.l-speed-plot", svg, tag), h("div", n, ms)) };
            const stairs = (k, wide) => { let q = "M0 0"; for (let r = 0; r < k; r++) q += `H${wide(r)}V${r + 1}`; return q + "H0Z"; };
            me.paint = () => {
              const k = me.ids.length - P;
              if (stores) {
                let q = k ? `M0 0H${P}V1H0Z` : "";
                for (let r = 1; r < k; r++) q += `M${P + r - 1} ${r}h1v1h-1z`;
                now.setAttribute("d", q); kept.setAttribute("d", stairs(k, (r) => (r ? P + r - 1 : 0)));
              } else now.setAttribute("d", stairs(k, (r) => P + r));
              n.textContent = fmt.int(me.n) + "片"; tag.textContent = me.part ? `${PART}片で${fmt.int(me.part)}片` : ""; ms.textContent = `${k}片を${fmt.ms(me.ms)}`;
            };
            me.reset = () => { Object.assign(me, { ids: start.slice(), cache: model.newCache(), n: 0, ms: 0, part: 0, over: false }); me.paint(); };
            me.run = (budget) => {
              const t0 = performance.now();
              while (!me.over && performance.now() - t0 < budget) {
                const c = me.cache, logits = model.step(c, me.ids[c.n], { quiet: c.n < me.ids.length - 1 });
                me.n++;
                if (c.n < me.ids.length) continue; // まだ読み終えていない
                me.ids.push(M.argmax(logits));
                const k = me.ids.length - P;
                if (k === PART) me.part = me.n;
                if (k === GOAL) me.over = true;
                else if (!stores) c.n = 0; // 取っておかないほうは、読んだ所を忘れて最初から
              }
              me.ms += performance.now() - t0;
              me.paint();
            };
            me.reset();
            return me;
          };
          const A = racer("はじめから計算する", false), B = racer("取っておく", true);
          const verdict = h("span.l-speed-top"), after = h("p", { role: "status" });
          let guess, seen = false; // seen: 最後まで競走したことがある
          const finish = () => {
            const times = A.n / A.part, longer = times / (GOAL / PART), n = A.cache.n * d, all = 2 * layers * n;
            const same = ["k", "v"].every((x) => A.cache[x].every((K, l) => { const Q = B.cache[x][l]; for (let i = 0; i < n; i++) if (K[i] !== Q[i]) return false; return true; }));
            put(verdict, ["4倍では済みません。", "そのとおりです。", "そこまでは増えません。"][guess], `はじめから計算すると、${fmt.int(A.part)}片から${fmt.int(A.n)}片へ、約${Math.round(times)}倍になりました。書く回数が${GOAL / PART}倍になり、1回に読む長さも平均で約${Math.round(longer)}倍になるからです。`);
            after.textContent = `取っておいた${fmt.int(all)}個の数は、計算し直した数と${same ? "1つ残らず同じ" : "一部が違うもの"}でした。` + (A.ids.every((x, i) => x === B.ids[i]) ? `だから、書いた${GOAL}片の文章も同じです。` : "") + `速さと引きかえに使ったメモリは${size(all * 4)}、1片につき${fmt.int(2 * layers * d * 4)}バイトです。`;
            seen = true; ctx.done("race");
          };
          const play = ui.player({ start: `${GOAL}片の競走をもう一度`, stop: "止める", kind: "sub", delay: 0, onState: (on) => {
            if (on) { A.reset(); B.reset(); }
            if (!seen) verdict.textContent = on ? "競走しています。" : `途中で止めました。下の「${GOAL}片の競走をもう一度」で、最後まで比べられます。`;
          }, step: () => {
            if (ctx.signal.aborted) return false;
            A.run(B.over ? 28 : 14); if (!B.over) B.run(14);
            if (A.over && B.over) { finish(); return false; }
          } });
          const race = h("div.stack", { hidden: true },
            h("p.note", "1行が、1片を書くための計算です。上から順に書き進み、赤い所がそのとき計算した片です。"),
            h("div.l-speed-race", A.el, B.el), after, ui.row(play));

          root.append(redo.el, keep.el,
            h("p.l-speed-key", h("span", h("i"), "今回計算した片"), h("span", h("i.kept"), "取っておいた片")),
            say, ui.row(btn),
            ui.guess({ q: `書く長さを${PART}片から${GOAL}片に伸ばします。はじめから計算し直すと、計算する片の数は何倍になると思いますか。選ぶと競走が始まります。`, options: ["約4倍", "約12倍", "約80倍"], reveal: (i) => {
              guess = i; race.hidden = false; look(verdict); play.go();
              return verdict;
            } }), race);
        },
        point: `<p>KVキャッシュを使うと、同じ文章を、ずっと少ない計算で書けます。その代わり、<mark>取っておいたキーとバリューが、文章の長さに比例してメモリを使います</mark>。</p>
<p>豆LLMでは、1片につき約2.3KBでした。重み130億個の公開モデルOPT-13Bでは、数1個に2バイト使うと、1片につき約800KBになります。上限の2,048片まで使えば、1人分だけで約1.6GBです。</p>`,
      },

      {
        id: "round",
        title: "数を丸めて、軽くする",
        labTitle: "豆LLMの重みを丸める",
        text: `<p>こんどは重みのほうを軽くします。コンピューターは数を0と1の並びで書き、並びの長さをビットで数えます。重み1個に16ビット（2バイト）使うと、80億個で16GBになります。4ビットなら4GBです。</p>
<p>短く書くには、数を粗い目盛りに丸めます。これを[[quantization|量子化]]と呼びます。<mark>丸めた分だけ、重みは学習で決まった値からずれます</mark>。</p>
<p>[[no:next]]から使ってきた豆LLMも、32ビットの数で学習したあと、8ビットに丸めてあります。書く話は、丸める前とほとんど変わりませんでした。もっと粗くすると、どこで変わるでしょうか。</p>`,
        tasks: [
          { id: "guess", text: "4ビットに丸めた豆LLMが、何を書くかを予想する" },
          { id: "broken", text: "話が壊れるビット数を見つける" },
          { id: "limit", text: "次の一片の1位が入れかわる割合を5%までに抑えて、いちばん軽くする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, LINE = "雨の日、直子は", WIDTHS = [8, 6, 5, 4, 3, 2], LIMIT = 0.05;

          /* 丸めた豆LLMを作り、同じ書き出しから書かせる */
          const made = new Map();
          const get = (b) => {
            if (made.has(b)) return made.get(b);
            const m = model.quantized(b), ids = [], F = M.flatWeights(m.w);
            for (const { id } of m.generate([tok.bos, ...tok.encode(LINE)], { max: 60, stop: tok.eos })) if (id !== tok.eos) ids.push(id);
            let zero = 0, all = 0;
            for (const [k, W] of Object.entries(F)) if (!/n[12f]$/.test(k)) { all += W.length; for (const x of W) zero += x === 0; }
            const r = { b, m, bytes: m.bytes, ids, zero: zero / all };
            made.set(b, r);
            return r;
          };
          const now = get(8);

          /* 別に書かせた12編で、「次の一片」の1位が入れかわる割合を数える */
          let exam;
          const measure = async (r, onStep) => {
            exam ??= M.slowly(Array.from({ length: 12 }, (_, i) => M.rng(100 + i)), (rng) => {
              const read = [tok.bos], best = [];
              for (const { id, logits } of model.generate([tok.bos], { max: 90, sampler: M.sampler({ rng }), stop: tok.eos })) { best.push(M.argmax(logits)); read.push(id); }
              return { read: read.slice(0, -1), best };
            }, { signal: ctx.signal });
            const list = await exam;
            if (!list) return null;
            const miss = await M.slowly(list, ({ read, best }) => sum(r.m.run(read, { all: true }).all.map((z, i) => +(M.argmax(z) !== best[i]))), { signal: ctx.signal, onStep });
            if (!miss) return null;
            r.total = sum(list.map((x) => x.best.length));
            r.changed = sum(miss) / r.total;
            return r;
          };

          /* 重み96個が、目盛りに集まる図 */
          const W = Array.from(model.w.blocks[0].q.slice(0, model.cfg.d)), top = Math.max(...W.map(Math.abs));
          const box = h("div"), cap = h("p"), fig = h("div.l-speed-round", h("p", `1層目の重みから${W.length}個。上がいまの値、下が丸めた値です。`), box, cap);
          let at = W.slice(), bits = 8, wide = 0; // at: 線の下の端がいまある所
          const snap = (b) => { const n = 2 ** (b - 1) - 1, u = top / n; return { n, u, to: W.map((x) => Math.round(x / u) * u) }; };
          const draw = () => {
            wide = box.clientWidth;
            if (!wide) return;
            const { n, u, to } = snap(bits), x = (v) => 12 + ((v / top + 1) / 2) * (wide - 24), H = bits > 4 ? 124 : 144;
            const g = s("svg", { width: wide, height: H, viewBox: `0 0 ${wide} ${H}`, role: "img", "aria-label": `${W.length}個の重みが、${2 * n + 1}本の目盛りに丸められる図` });
            g.append(s("path.to", { d: W.map((v, i) => `M${x(v).toFixed(1)} 16L${x(at[i]).toFixed(1)} 100`).join("") }), s("path.from", { d: W.map((v) => `M${x(v).toFixed(1)} 4v12`).join("") }));
            let marks = "";
            for (let k = -n; k <= n; k++) marks += `M${x(k * u).toFixed(1)} 102v14`;
            g.append(s("path.mark", { d: marks, style: n > 40 ? { "stroke-width": 1 } : null }));
            if (bits <= 4) for (let k = -n; k <= n; k++) { const c = to.filter((v) => Math.round(v / u) === k).length; if (c) g.append(s("text", { x: x(k * u), y: 134 }, c)); }
            put(box, g);
            cap.textContent = `${bits}ビットの目盛りは${2 * n + 1}本。` + (bits <= 4 ? "数字は、その目盛りに集まった重みの数です。" : bits < 8 ? "いちばん近い目盛りに丸めます。" : "細かいので、ほとんど切れ目がありません。");
          };
          const slide = async () => {
            const from = at.slice(), { to } = snap(bits), b = bits, t0 = performance.now();
            for (let t = M.calm() ? 1 : 0; ; ) {
              at = from.map((v, i) => v + (to[i] - v) * (1 - (1 - t) ** 3));
              draw();
              if (t >= 1) return;
              await M.frame();
              if (ctx.signal.aborted || bits !== b) return;
              t = Math.min(1, (performance.now() - t0) / 420);
            }
          };
          new ResizeObserver(() => { if (box.clientWidth !== wide) draw(); }).observe(box);

          const bytes = ui.stat("全体の大きさ", ""), zero = ui.stat("0になった重み", "");
          const story = h("p.out"), whose = h("p.note"), mine = h("div.group", { hidden: true }, whose, story), say = h("p", { role: "status", hidden: true }), meter = ui.meter();
          const bars = ui.bars({ label: "次の一片の1位が入れかわった割合" }), basis = h("p.note"), test = h("div.group", { hidden: true }, h("h4", "次の一片の1位が、入れかわった割合"), bars.el, basis);
          const show = async (b) => {
            bits = b; meter.set(1);
            const r = get(b);
            let k = 0;
            while (k < now.ids.length && r.ids[k] === now.ids[k]) k++;
            const same = k === now.ids.length && k === r.ids.length;
            slide();
            bytes.set(size(r.bytes), b === 8 ? "いまの豆LLM" : `いまの${fmt.pct(r.bytes / now.bytes, 0)}`); zero.set(fmt.pct(r.zero, 0), `重み${fmt.big(model.params)}個のうち`);
            whose.textContent = `${b}ビットに丸めた豆LLM`;
            put(story, LINE, tok.decode(r.ids.slice(0, k)), h("span.l-speed-diff", tok.decode(r.ids.slice(k))));
            say.textContent = "別の12編で、予想の変わった所を数えています。";
            if (r.changed == null) await measure(r, (q) => bits === b && meter.set(q, "12編で比べています"));
            if (ctx.signal.aborted || bits !== b) return;
            test.hidden = false;
            basis.textContent = `別に書かせた12編の${r.total}か所で、いちばん確率の高い一片が変わったかを数えました。青い縦線は${LIMIT * 100}%です。`;
            const tried = WIDTHS.map((x) => made.get(x)).filter((x) => x?.changed != null);
            bars.update(tried.map((x) => ({ key: x.b, label: `${x.b}ビット ${size(x.bytes)}`, value: x.changed, ghost: LIMIT, hot: x === r })), { max: Math.max(0.2, ...tried.map((x) => x.changed)) });
            const pct = fmt.pct(r.changed), next = made.get(WIDTHS[WIDTHS.indexOf(b) + 1]);
            if (b === 8) say.textContent = "8ビットは、いまの豆LLMそのものです。ここを基準に比べます。";
            else if (r.changed > 0.5) { say.textContent = `1位の入れかわりが${pct}になり、言葉がつながらなくなりました。重みの${fmt.pct(r.zero, 0)}が0になっています。`; ctx.done("broken"); }
            else if (r.changed > LIMIT) say.textContent = `${same ? "話は同じですが" : "読むと自然な話です。けれども"}、${r.total}か所のうち${pct}で、次の一片の1位が入れかわっています。${LIMIT * 100}%を超えました。`;
            else {
              say.textContent = (same ? "書いた話は、8ビットのときとまったく同じです。" : "書いた話は、途中から変わりました。") + `1位の入れかわりは${pct}です。`;
              if (next?.changed > LIMIT) { say.textContent += `${LIMIT * 100}%までと決めるなら、いちばん軽くできるのは${b}ビットです。`; ctx.done("limit"); }
            }
          };

          const pick = ui.seg({ label: "重み1個のビット数", options: WIDTHS.map((v) => ({ v, t: String(v) })), value: 4, onChange: show });
          const tools = h("div.row.l-speed-top.l-speed-tools", { hidden: true }, pick.el, bytes.el, zero.el);
          root.append(tools, fig, h("div.split", h("div.group", h("p.note", "いまの豆LLM（8ビット）が、温度0で書いた話"), h("p.out", LINE, tok.decode(now.ids))), mine), say, meter.el, test,
            ui.guess({ q: "重みを4ビットに丸めると、大きさは約半分になります。同じ書き出しから、どんな話を書くと思いますか。", options: ["言葉がつながらない", "読めるが、別の話になる", "同じ話のまま"], reveal: (i) => {
              const r = get(4), same = r.ids.length === now.ids.length && r.ids.every((x, k) => x === now.ids[k]);
              tools.hidden = mine.hidden = say.hidden = false; show(4); look(tools); ctx.done("guess");
              return (i === (same ? 2 : 1) ? "そのとおりです。" : "") + (same ? "4ビットでも、最後の一片まで同じ話でした。" : "読める話ですが、途中から変わりました。") + "上のビット数を変えて、どこで変わるかを探してください。";
            } }));
        },
        point: `<p>豆LLMは4ビットまで同じ話を書き、2ビットで壊れました。気をつけたいのは、その間の3ビットです。話は自然に読めるのに、次の一片の1位は1割近く入れかわっていました。<mark>書いた文章を読むだけでは、予想がずれたことに気づけません</mark>。</p>
<p>大きなモデルでも、影響は課題によって違います。2024年のある研究は、指示に答えるよう育てたLlama 3.1を、50万回以上評価しました。8ビット整数に丸めても、うまく調整すれば、成績の低下は平均1〜3%でした。重みだけを4ビットにした版も、同じくらいの成績でした。ただし、重み80億個の版を4ビットにすると、難しい数学の得点は、丸める前を100として94.4に下がりました。丸めたモデルは、自分の用途の問題で確かめてから使います。</p>`,
        more: { title: "軽くすると、速くもなる", html: `<p>1人分の文章を1片ずつ書くとき、GPUは1片ごとに、すべての重みをメモリから読み出します。計算そのものより、この読み出しに時間がかかりやすいのです。</p>
<p>そのため、1秒に書ける片の数は「1秒に読み出せる量÷重みの大きさ」を超えられません。毎秒100GB読めるメモリなら、16GBのモデルで約6片、4GBに丸めれば25片が上限です。これは式に当てはめた値で、実際はもっと遅くなります。</p>
<p>何人分もまとめて計算すると、1回の読み出しを全員で使えます。4節の工夫は、この性質を生かしたものです。</p>` },
      },

      {
        id: "fit",
        title: "GPUのメモリに載せる",
        labTitle: "何人分載るかを計算する",
        text: `<p>重みとKVキャッシュを、1枚のGPUに載せてみます。例にするのは、Metaが重みを公開しているLlama 3です。名前に付く8Bは重みが80億個、70Bは700億個という意味です。</p>
<p>重みは、何人で使っても1組で足ります。KVキャッシュは人ごとに要ります。読ませる文章も、書かせる文章も違うからです。<mark>KVキャッシュの大きさは、1人が使う文章の長さと、同時に使う人数の両方に比例します</mark>。</p>
<p>紙の上の四角が、GPUのメモリです。はじめは8Bを16ビットのまま載せ、1人だけが使っています。</p>`,
        tasks: [
          { id: "people", text: "20人に増やすと、何人分まで載るかを予想する" },
          { id: "fit", text: "20人のまま、24GBのGPUに全員を載せる" },
          { id: "big", text: "70Bを80GBのGPUに載せ、10人以上が使えるようにする" },
        ],
        async lab(root, ctx) {
          const st = ctx.state; // 節を離れて戻っても、つまみの位置を残す
          if (!st.open) Object.assign(st, { model: "8B", bits: 16, len: 8192, people: 1, gpu: 24 });
          const box = h("div.l-speed-box"), title = h("h4"), say = h("p", { role: "status" }), list = h("ul.l-speed-sum");
          const draw = () => {
            const wide = box.clientWidth;
            if (!wide) return;
            const c = load(st), U = wide / 8, RH = 29, rows = st.gpu / 8, low = rows * RH + 38, g = [];
            /** a〜b (GB) の帯を、8GBごとに折り返して描く */
            const strip = (a, b, y, cls, label) => {
              let best = 0, x, ty;
              for (let r = Math.floor(a / 8 + 1e-9), r0 = r; r * 8 < b - 1e-9; r++) {
                const p = Math.max(a - r * 8, 0) * U, q = Math.min(b - r * 8, 8) * U, w = Math.max(1.5, q - p - 2), join = cls === "w" && r > r0 ? 4 : 0; // 重みは1組なので、段の間をつなげて描く
                g.push(s("rect", { class: cls, x: p + 1, y: y + r * RH + 1.5 - join, width: w, height: RH - 3 + join, rx: 2 }));
                if (w > best) { best = w; x = (p + q) / 2; ty = y + r * RH + RH / 2 + 5; }
              }
              if (label && best > label.length * 8.4 + 4) g.push(s("text", { class: cls.includes("out") ? "out" : null, x, y: ty }, label));
            };
            for (let r = 0; r < rows; r++) for (let k = 0; k < 8; k++) g.push(s("rect.cell", { x: k * U + 1, y: r * RH + 1.5, width: U - 2, height: RH - 3 }));
            const w = c.w / GB, one = c.one / GB, fit = Math.min(c.fit, st.people), left = st.people - fit;
            strip(0, Math.min(w, st.gpu), 0, "w", "重み " + gb(c.w));
            if (c.room >= 0) { strip(w, w + 1, 0, "o"); for (let i = 0; i < fit; i++) strip(w + 1 + i * one, w + 1 + (i + 1) * one, 0, "p", String(i + 1)); }
            g.push(s("rect.frame", { x: 1.25, y: 1.25, width: wide - 2.5, height: rows * RH - 2.5, rx: 3 }));
            let H = rows * RH;
            if (c.room < 0) {
              const over = -c.room / GB, can = Math.min(16, over);
              g.push(s("text.say", { x: 0, y: low - 11 }, `載りきらない${gb(-c.room)}` + (over > can ? `（図は${can}GB分だけ）` : "")));
              strip(0, can, low, "w out");
              H = low + Math.ceil(can / 8) * RH;
            } else if (left) {
              const can = Math.min(left, Math.floor(24 / one)), rest = left - can;
              g.push(s("text.say", { x: 0, y: low - 11 }, `載りきらない${left}人分` + (rest ? `（図は${can}人分だけ）` : "")));
              for (let i = 0; i < can; i++) strip(i * one, (i + 1) * one, low, "p out", String(fit + i + 1));
              H = low + Math.ceil((can * one) / 8 - 1e-9) * RH;
            }
            put(box, s("svg", { width: wide, height: H + 2, viewBox: `0 0 ${wide} ${H + 2}`, role: "img", "aria-label": `${st.gpu}GBのGPUに、重み${gb(c.w)}と${fit}人分のKVキャッシュが載っている図` }, g));
          };
          const run = () => {
            const c = load(st), over = c.total > st.gpu * GB, left = st.people - Math.min(c.fit, st.people);
            title.textContent = `GPUのメモリ ${st.gpu}GB（1マスが1GB）`;
            const line = (color, name, how, v, cls) => h("li", { class: cls }, h("i", { style: { background: color ? `var(--${color})` : "none" } }), h("span", name), h("span", how), h("b", v));
            put(list, line("c1", "重み", `${fmt.big(c.n)}個×${st.bits}ビット`, gb(c.w)), line("c2", "KVキャッシュ", `${size(c.piece)}×${fmt.int(st.len)}片×${st.people}人`, gb(c.kv)), line("c3", "そのほか", "作業用。1GBと仮定", gb(OTHER)), line(null, "合計", "", gb(c.total), "all"));
            say.textContent = c.room < 0 ? `重みだけで${gb(c.w)}あり、${st.gpu}GBのGPUには載りません。` : !c.fit ? `重みは載りますが、1人分のKVキャッシュ${gb(c.one, 2)}を置く場所がありません。` : over ? `載るのは${c.fit}人分まで。${left}人分のKVキャッシュは、置く場所がありません。` : (st.people > 1 ? `${st.people}人とも載りました。` : "1人なら載ります。") + (!st.open ? "" : c.fit > st.people ? `あと${fmt.int(c.fit - st.people)}人分の空きがあります。` : "もう空きはありません。");
            say.className = over ? "bad" : "good";
            draw();
            if (st.open && !over) {
              if (st.people >= 20 && st.gpu === 24) ctx.done("fit");
              if (st.model === "70B" && st.gpu === 80 && st.people >= 10) ctx.done("big");
            }
          };
          new ResizeObserver(draw).observe(box);
          const set = (k) => (v) => { st[k] = v; run(); };
          const people = ui.slider({ label: "同時に使う人数", min: 1, max: 40, step: 1, value: st.people, show: (v) => v + "人", onInput: set("people") });
          const tools = h("div.stack.l-speed-top", { hidden: !st.open },
            ui.row(
              ui.seg({ label: "モデル", options: Object.keys(LLAMA), value: st.model, onChange: set("model") }),
              ui.seg({ label: "重み1個のビット数", options: [16, 8, 4], value: st.bits, onChange: set("bits") }),
              ui.seg({ label: "GPUのメモリ", options: [24, 48, 80].map((v) => ({ v, t: v + "GB" })), value: st.gpu, onChange: set("gpu") })),
            ui.row(
              ui.slider({ label: "1人が使う長さ", min: 10, max: 15, step: 1, value: Math.log2(st.len), show: (v) => fmt.int(2 ** v) + "片", onInput: (v) => set("len")(2 ** v) }), people));
          const alone = load({ ...st, people: 1 }), guess = !st.open && ui.guess({ q: `1人なら合計${gb(alone.total)}で、24GBに収まります。20人が同時に使うと、どうなると思いますか。`, options: ["重みは1組なので、20人とも載る", "10人ほどで、いっぱいになる", "6人ほどで、いっぱいになる"], reveal: (i) => {
            const n = load({ ...st, people: 20 }).fit, near = [20, 10, 6].map((x) => Math.abs(x - n)), right = near.indexOf(Math.min(...near));
            tools.hidden = false; look(tools);
            (async () => {
              for (let p = M.calm() ? 20 : 2; p <= 20; p++) { people.set(p, true); await M.sleep(70); if (ctx.signal.aborted) return; }
              st.open = true;
              ctx.done("people"); run(); // 人数が増えるあいだに動かした分も、ここで確かめる
            })();
            return (i === right ? "そのとおりです。" : "") + `載るのは${n}人分まででした。重みは1組で足りますが、KVキャッシュは1人ごとに${gb(alone.one, 2)}増えます。上のつまみで設定を変えて、20人とも載せてください。`;
          } });
          root.append(tools, h("div.group", title, box), say, list, guess || "");
          run();
        },
        point: `<p>GPUに載るかどうかは、<mark>「重み」と「KVキャッシュ（1片の大きさ×長さ×人数）」の合計</mark>で決まります。重みを丸めても、KVキャッシュの大きさは変わりません。KVキャッシュを減らすには、長さか人数を絞ります。</p>
<p>「このモデルは、うちのGPUで動きますか」と聞かれたら、先に2つを確かめます。1人がどれくらいの長さを使うかと、同時に何人が使うかです。重みが載っただけでは、答えは出ません。</p>`,
        more: { title: "1片の大きさの決まり方", html: `<p class="formula">1片の大きさ＝2×層の数×頭の数<br>&emsp;&emsp;×頭1つの次元×2バイト</p>
<p>はじめの2は、キーとバリューの2種類という意味です。頭の数には、キーとバリュー用の数を入れます。最後の2バイトは、数を16ビットで持つ場合です。8Bなら2×32×8×128×2で、1片につき131,072バイト、約131KBになります。</p>
<p>8Bには、クエリ（探しもの）の頭が32個あります。ところがキーとバリューの頭は8個だけで、4個の頭が1組を分け合います。頭ごとに持つ場合と比べて、KVキャッシュは4分の1で済みます。この方法（GQA）の論文は、答えの質は頭ごとに持つ方式に近いと報告しています。</p>` },
      },

      {
        id: "seats",
        title: "席を空けず、待たせない",
        labTitle: "模型：4席で12人に答える",
        text: `<p>GPUは、何人分もの「次の一片」を、1回の計算でまとめて作れます。1人分の場所を、ここでは「席」と呼びます。席の数は、KVキャッシュが何人分載るかで決まります。</p>
<p>困るのは、返事の長さが人によって違うことです。全員分を書き終えるまで待つと、短い返事の席が空いたままになります。そこで、<mark>1片作るたびに席を見て、空いた所へ次の人をすぐ座らせます</mark>。これが[[batching|連続バッチ処理]]です。</p>
<p>紙の上は、この動きをまねた模型です。横に進むほど時間がたち、1回の計算で、席にいる全員の返事が1片ずつ進みます。返事の長さは、豆LLMがいま実際に書いた返事から数えています。</p>`,
        tasks: [
          { id: "find", text: "時刻のつまみを動かして、席が空いているのに待っている人がいる所を見つける" },
          { id: "guess", text: "すぐ次の人を座らせると、何が良くなるかを予想する" },
          { id: "half", text: "メモリの渡し方を替えて、全部終わるまでを、はじめの半分より短くする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, meter = ui.meter(), FULL = model.cfg.ctx, SEATS = 4, BLOCK = 16;
          const asks = [V.story("太郎", "川"), V.question("花子", "job"), V.story("花子", "畑"), V.question("健太", "pet"), V.story("直子", "市場"), V.story("五郎", "海"), V.question("美咲", "food"), V.story("健太", "山"), V.question("大輔", "home"), V.story("千代", "町"), V.story("一郎", "森"), V.story("幸子", "庭")];
          root.append(meter.el); meter.set(0, "豆LLMに12人分の返事を書かせています");
          const jobs = await M.slowly(asks, (q, i) => {
            const ids = [tok.bos, ...tok.encode(V.prompt(q))];
            let n = 0;
            for (const x of model.generate(ids, { max: 100, sampler: M.sampler({ temp: 0.8, rng: M.rng(i + 1) }), stop: tok.eos })) if (x) n++;
            return { n, all: ids.length + n };
          }, { signal: ctx.signal, onStep: (r) => meter.set(r) });
          if (!jobs) return;
          meter.el.remove();
          const lens = jobs.map((j) => j.n), first = seatPlan(lens, SEATS, true), T = first.end;

          /* KVキャッシュの置き場所。予約なら1人に128片分、区画なら使う分だけ */
          const CELLS = (SEATS * FULL) / BLOCK;
          const share = (paged, most) => {
            const cells = [];
            let used = 0, n = 0;
            for (const [i, j] of jobs.entries()) {
              const need = Math.ceil(j.all / BLOCK), take = paged ? need : FULL / BLOCK;
              if (i >= most || cells.length + take > CELLS) break;
              for (let k = 0; k < take; k++) cells.push({ who: i + 1, fill: Math.max(0, Math.min(1, j.all / BLOCK - k)) });
              used += j.all; n++;
            }
            return { cells, n, used: used / (CELLS * BLOCK) };
          };
          /** 使う分だけ渡すとき、どの時刻でも置き場所からあふれないか */
          const holds = ({ list, end }) => Array.from({ length: end }, (_, k) => k + 1).every((t) => sum(list.map((x, i) => (x.at < t && t <= x.at + x.n ? Math.ceil((jobs[i].all - x.n + t - x.at) / BLOCK) : 0))) <= CELLS);
          const mem = h("ul.l-speed-mem", { role: "img" }), memSay = h("p.note");
          const drawMem = (m, paged) => {
            put(mem, Array.from({ length: CELLS }, (_, i) => { const c = m.cells[i]; return h("li", { class: c ? (c.fill ? (c.who % 2 ? "odd" : null) : "held") : null }, c?.fill > 0 && [h("i", { style: { width: c.fill * 100 + "%" } }), c.fill > 0.6 && h("span", c.who)]); }));
            mem.setAttribute("aria-label", `${m.n}人分のKVキャッシュが、置き場所の${fmt.pct(m.used, 0)}を使っている図`);
            memSay.textContent = `1マスは${BLOCK}片分で、書き終えたときの量を描いています。` + (paged ? `使う分だけ渡すと、同じ広さに${m.n}人分が入り、${fmt.pct(m.used, 0)}を使えます。` : `1人に${FULL}片分を予約すると、${m.n}人でいっぱいです。使うのは${fmt.pct(m.used, 0)}だけです。`);
          };

          /* 時間の帯 */
          const names = h("ol"), line = h("div.l-speed-now-line"), seats = Array.from({ length: jobs.length }, () => h("div.l-speed-seat")), blocks = jobs.map((j, i) => h("div.l-speed-job", { title: `${i + 1}番目の人の返事 ${j.n}片` }, i + 1));
          const board = h("div.l-speed-board", seats, blocks, line), tick = h("p", { role: "status" }), say = h("p", { role: "status", hidden: true });
          let plan = first;
          const pct = (x) => (x / T) * 100 + "%";
          const small = () => { const w = board.clientWidth; blocks.forEach((b, i) => (b.style.color = (w * lens[i]) / T < 20 ? "transparent" : "")); };
          new ResizeObserver(small).observe(board);
          const at = () => {
            const t = clock.value, on = plan.list.filter((x) => x.at < t && t <= x.at + x.n).length, wait = plan.list.filter((x) => x.at >= t).length, idle = plan.seats - on;
            line.style.left = pct(t);
            tick.textContent = `${t}回目。` + (t > plan.end ? "12人分とも書き終わっています。" : idle && wait ? `席が${idle}つ空いているのに、${wait}人が待っています。` : wait ? `${plan.seats}席とも書いている途中で、${wait}人が待っています。` : idle ? `待っている人はいません。書いているのは${on}人分です。` : `${on}人分を書いていて、待っている人はいません。`);
            if (idle && wait && t <= plan.end) ctx.done("find");
          };
          const clock = ui.slider({ label: "時刻（計算の回数）", min: 1, max: T, step: 1, value: 1, show: (v) => v + "回目", onInput: () => at() });
          const end = ui.stat("全部終わるまで", ""), empty = ui.stat("席の空き", ""), lead = ui.stat("書き始めるまで（平均）", ""), gap = ui.stat("1片ごとの間隔", "");
          const draw = () => {
            const row = 180 / plan.seats;
            board.style.setProperty("--row", row + "px");
            put(names, Array.from({ length: plan.seats }, (_, i) => h("li", "席" + (i + 1))));
            seats.forEach((x, i) => { x.hidden = i >= plan.seats; x.style.top = i * row + "px"; x.style.width = pct(plan.end); });
            blocks.forEach((b, i) => { const x = plan.list[i]; b.style.left = pct(x.at); b.style.width = pct(x.n); b.style.top = x.seat * row + "px"; });
            const was = (t) => (plan === first || plan.same ? "" : "はじめは" + t), n = (x) => fmt.int(Math.round(x)) + "回";
            end.set(n(plan.end), was(n(first.end))); empty.set(fmt.pct(plan.idle, 0), was(fmt.pct(first.idle, 0)));
            lead.set(n(plan.first), was(n(first.first))); gap.set("1回", plan === first || plan.same ? "" : "はじめも1回");
          };

          const how = ui.seg({ label: "席が空いたら", options: [{ v: "wait", t: "全員を待つ" }, { v: "next", t: "すぐ次の人" }], value: "wait", onChange: () => change() });
          const give = ui.seg({ label: "メモリの渡し方", options: [{ v: "hold", t: `${FULL}片分を予約` }, { v: "page", t: "使う分だけ" }], value: "hold", onChange: () => change() });
          const tools = h("div.row.l-speed-top", { hidden: true }, how.el, give.el);
          const place = h("div.group", { hidden: true }, h("h4", "KVキャッシュの置き場所"), mem, h("p.l-speed-key", h("span", h("i.used"), "使っている（数字は頼んだ順番）"), h("span", h("i.held"), "予約したまま空いている")), memSay);
          const change = () => {
            const wait = how.value === "wait", paged = give.value === "page";
            let m = share(paged);
            plan = seatPlan(lens, m.n, wait);
            while (paged && m.n > SEATS && !holds(plan)) { m = share(true, m.n - 1); plan = seatPlan(lens, m.n, wait); }
            plan.same = wait && !paged;
            drawMem(m, paged); draw(); at();
            const n = Math.round(plan.end), r = fmt.pct(plan.end / first.end, 0);
            say.textContent = plan.same ? "はじめの設定です。短い返事の席が、長い返事を待っています。"
              : !paged ? `空いた席がすぐ埋まり、書き始めるまでの平均が${Math.round(first.first)}回から${Math.round(plan.first)}回に縮みました。1片ごとの間隔は1回のままです。`
              : wait ? `席は${plan.seats}つに増えましたが、短い返事の席は空いたままです。全部終わるまでは${n}回で、はじめの${r}です。`
              : `同じメモリに入る席が${SEATS}つから${plan.seats}つに増えました（下の図）。全部終わるまでは${n}回で、はじめの${r}です。`;
            if (plan.end < T / 2) ctx.done("half");
          };
          const shorts = lens.filter((n) => n < 20).length;
          root.append(tools,
            h("p.note", `12人が1件ずつ頼みます。お話が${jobs.length - shorts}件、短い質問が${shorts}件で、返事の長さは${Math.min(...lens)}〜${Math.max(...lens)}片です。`),
            h("div.group", h("div.l-speed-time", names, board, clock.el), h("p.l-speed-key", h("span", h("i.busy"), "書いている（数字は頼んだ順番）"), h("span", h("i.idle"), "空いている席")), tick),
            h("div.stats", end.el, lead.el, gap.el, empty.el), say, place,
            ui.guess({ q: "席が空いたら、待っている人をすぐ座らせることにします。いちばん良くなるのは、どれだと思いますか。", options: ["書き始めるまでの待ち時間", "1人分の片が出てくる間隔", "返事の正しさ"], reveal: (i) => {
              tools.hidden = place.hidden = say.hidden = false;
              how.set("next"); change(); look(tools); ctx.done("guess");
              return (i === 0 ? "そのとおりです。" : "縮んだのは、書き始めるまでの待ち時間でした。") + "1片ごとの間隔も、返事の中身も変わりません。次は、上の「メモリの渡し方」を替えて、席そのものを増やしてください。";
            } }),
            h("p.note", "この模型では、1回の計算にかかる時間を席の数によらず同じとし、依頼文を読む時間は省いています。"));
          drawMem(share(false), false); draw(); at();
        },
        point: `<p>速さは2つに分けて測ります。送ってから[[ttft|最初の一片までの時間]]（TTFT）と、そのあとの1片ごとの間隔（TPOT）です。<mark>席を空けない工夫と、席を増やす工夫は、待ち時間を縮めます</mark>。1片ごとの間隔は縮みません。</p>
<p>2022年に連続バッチ処理を提案したOrcaの論文は、重み1,750億個のGPT-3で測った結果を報告しています。返事の遅れを同じ水準に抑えたまま、[[throughput|処理量]]（一定の時間にさばける量）が、当時のNVIDIAのソフトウェア（FasterTransformer）の36.9倍になったという結果です。KVキャッシュを小さな区画に分け、使う分だけ渡すのは、公開ソフトウェアの[[vllm|vLLM]]の方法です。2023年の論文の実験では、KVキャッシュ用のメモリのうち96.3%が実際に使われました。著者が作り直した当時の方式では、20.4〜38.2%でした。</p>`,
        more: { title: "下書きで、間隔を縮める", html: `<p>1人分を速くする工夫もあります。[[speculative|投機的デコード]]では、小さなモデルが数片先まで下書きし、大きなモデルがまとめて確かめて、合っている所まで採用します。</p>
<p>2022年の論文では、重み110億個のT5-XXLでの翻訳と要約が、標準的な実装より2〜3倍速くなりました。大きなモデルが確かめるので、言葉の出やすさは、大きなモデルだけで書いた場合と同じです。</p>
<p>ただし、計算の量は増えます。大勢が使っていて計算に余力がないときは、効果が小さくなります。</p>` },
      },
    ],

    quiz: [
      { id: "fit", type: "number", q: "24GBのGPUに、重みが16GBのモデルを載せます。KVキャッシュは1片につき0.1MB、1人が10,000片を使います。ほかに1GBが要るとき、同時に何人まで使えますか。（1GB＝1,000MB）", answer: 7, tol: 0, unit: "人", why: "1人分のKVキャッシュは、0.1MB×10,000片で1GBです。残りの場所は24−16−1で7GBなので、7人分が載ります。1人が使う長さを半分にすれば、14人まで増えます。" },
      { id: "busy", q: "社内の相談窓口で、モデルを1枚のGPUで動かしています。朝は快適なのに、昼休みになると返事が始まるまで長く待たされます。長い文書を貼り付ける人も多いようです。最初に見積もるものは、どれがよいですか。", options: [
        { t: "人数と文章の長さで決まる、KVキャッシュの量", ok: true, why: "朝と昼で変わったのは人数と長さです。KVキャッシュは、その両方に比例して増えます。" },
        { t: "モデルの重みが、GPUのメモリに載るかどうか", why: "朝は動いているので、重みは載っています。使う人が増えても、重みの大きさは変わりません。" },
        { t: "社内の文書を学習し直すのに必要な費用", why: "学習し直しても、待ち時間は縮みません。知識が足りないこととは別の問題です。" },
        { t: "返事の質が落ちないように、温度をどこまで下げるか", why: "温度は一片の選び方を変える設定です。待ち時間にはほとんど関係しません。" },
      ] },
      { id: "round", q: "重みを4ビットに丸めたモデルに質問を3つしてみたら、どれも自然な答えでした。仕事で使うかどうかを、どう決めるのがよいですか。", options: [
        { t: "自分の用途の問題で、丸める前と成績を比べて決める", ok: true, why: "読んで自然でも、予想は入れかわっていることがあります。影響の大きさは課題によって違うので、自分の用途で測ります。" },
        { t: "自然な答えだったので、このまま使うと決める", why: "豆LLMの3ビットも、自然な話を書きながら、次の一片の1位が1割近く入れかわっていました。" },
        { t: "4ビットでは言葉が壊れるので、使わないと決める", why: "豆LLMが壊れたのは2ビットでした。大きなモデルでも、4ビットの成績が8ビット整数と同じくらいだったという評価があります。" },
        { t: "丸めるとKVキャッシュが増えるので、メモリの空きを見て決める", why: "丸めて小さくなるのは重みです。KVキャッシュの大きさは、長さと人数で決まります。" },
      ] },
      { id: "seats", type: "multi", q: "連続バッチ処理で良くなるものは、どれですか。", options: [
        { t: "依頼を送ってから、返事が始まるまでの平均の時間", ok: true, why: "席が空くとすぐ座れるので、書き始めるまでの待ちが短くなります。" },
        { t: "一定の時間に、全員分を合わせて書ける片の数", ok: true, why: "空いた席が減るので、同じ計算でたくさん書けます。" },
        { t: "書き始めたあと、1人分の片が出てくる間隔", why: "1回の計算で1人が1片ずつ進むのは同じです。縮めるには、投機的デコードなど別の工夫が要ります。" },
        { t: "席が空いたままになっている割合", ok: true, why: "空いた席へ、次の人をすぐ座らせるからです。4節の模型でも、席の空きは4割ほどから1割ほどに減りました。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「GPUを1枚買えば、うちの全員がAIを使えるよね」と言われました。2〜3文で、確かめるべきことを説明してください。",
      points: ["メモリには、まずモデルの重みが載る。大きさは「個数×ビット数」で決まる", "書くあいだはKVキャッシュも要り、文章の長さと人数に比例して増える", "重みを丸める、長さを絞る、席を空けないといった工夫で、使える人数が変わる"],
      model: "GPUのメモリには、モデルの重みのほかに、途中の計算を取っておくKVキャッシュが載ります。KVキャッシュは文章の長さと同時に使う人数に比例して増えるので、重みが載っても全員で使えるとは限りません。1人が使う長さと同時に使う人数を決めて、何人分載るかを先に計算しましょう。",
    },

    sources: [
      { t: "Kwon ほか（2023）, Efficient Memory Management for Large Language Model Serving with PagedAttention（KVキャッシュの大きさ、vLLM）", u: "https://arxiv.org/abs/2309.06180" },
      { t: "Frantar ほか（2022）, GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers（量子化）", u: "https://arxiv.org/abs/2210.17323" },
      { t: "Kurtic ほか（2024）, \"Give Me BF16 or Give Me Death\"? Accuracy-Performance Trade-Offs in LLM Quantization（Llama 3.1の評価）", u: "https://arxiv.org/abs/2411.02355" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（層と頭の数）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Ainslie ほか（2023）, GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints", u: "https://arxiv.org/abs/2305.13245" },
      { t: "Yu ほか（2022）, Orca: A Distributed Serving System for Transformer-Based Generative Models（連続バッチ処理）", u: "https://www.usenix.org/conference/osdi22/presentation/yu" },
      { t: "vLLM 公式文書, Benchmark CLI（TTFTとTPOTの定義）", u: "https://docs.vllm.ai/en/latest/benchmarking/cli/" },
      { t: "Chen ほか（2023）, Accelerating Large Language Model Decoding with Speculative Sampling（読み出しの速さと上限）", u: "https://arxiv.org/abs/2302.01318" },
      { t: "Leviathan ほか（2022）, Fast Inference from Transformers via Speculative Decoding（投機的デコード）", u: "https://arxiv.org/abs/2211.17192" },
    ],
  });
})((globalThis.Mame ??= {}));
