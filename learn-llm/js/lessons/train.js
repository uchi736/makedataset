/* train: 間違いから学ぶ */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;

  M.css("train", `
    .l-train-chips .chip { transition: background-color .5s, color .5s; }
    .l-train-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 10px 24px; }
    .l-train-see, .l-train-slot .case { scroll-margin: 90px; }
    @media (max-width: 480px) { .l-train-steps .field, .l-train-steps .seg { width: 100%; } .l-train-steps .seg button { flex: 1 1 30%; } }
    .l-train-sum :is(th, td:nth-child(2)) { white-space: nowrap; }
    .l-train-made { --l-train-half: color-mix(in srgb, var(--shu) 34%, var(--panel)); }
    .l-train-rows { container-type: inline-size; }
    .l-train-rows li { display: grid; grid-template-columns: 3.4em minmax(0, 1fr) minmax(0, 34%); gap: 5px 14px; align-items: center; padding: 5px 0; border-top: 1px solid var(--line); }
    .l-train-n { font: 400 15px/1.5 var(--mono); color: var(--ink2); text-align: right; white-space: nowrap; }
    .l-train-say { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.6; }
    .l-train-me { border-bottom: 2px solid var(--ai); margin-right: 1px; }
    .l-train-bar { position: relative; display: flex; gap: 2px; height: 16px; background: var(--cell); }
    .l-train-bar i { transition: width .3s var(--ease); }
    .l-train-bar::after { content: ""; position: absolute; left: 50%; top: -4px; bottom: -4px; border-left: 1.5px dashed var(--ink2); }
    @container (max-width: 520px) { .l-train-rows li { grid-template-columns: 3.4em minmax(0, 1fr); } .l-train-say { white-space: normal; } .l-train-bar { grid-column: 2; height: 12px; } }
    .l-train-todo .l-train-bar { visibility: hidden; }
    .l-train-key { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 15px; }
    .l-train-key i { display: inline-block; width: 14px; height: 14px; border-radius: 3px; margin-right: 7px; vertical-align: -2px; }
    .l-train-msg { min-height: 3.5em; line-height: 1.75; }
    .l-train-slot:empty { display: none; }
  `);

  const drop = (p) => Math.log(1 / p);          // 損失
  const pct = (p) => (Math.abs(p * 100 - Math.round(p * 100)) < 0.05 ? Math.round(p * 100) : (p * 100).toFixed(1)) + "%";
  const whole = (p) => Math.round(p * 100) + "%";
  const bring = (el, block = "nearest") => el.scrollIntoView({ block, behavior: M.calm() ? "auto" : "smooth" }); // 隠れていれば、見える所まで画面を送る
  const signed = (v, d = 2) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(d);

  /* ---- 3節: いちから育てる小さなモデルの教材。村の決まり(場所・物・すること)のうち8つを使う ---- */
  const DEEDS = [["川", "魚", "つりました"], ["川", "水", "くみました"], ["山", "きのこ", "とりました"], ["山", "花", "つみました"], ["畑", "いも", "ほりました"], ["畑", "大根", "ぬきました"], ["町", "本", "買いました"], ["町", "傘", "買いました"]];
  const PEOPLE = ["太郎", "花子", "健太", "直子"], uniq = (a) => [...new Set(a)];
  const PLACES = uniq(DEEDS.map((d) => d[0])), THINGS = uniq(DEEDS.map((d) => d[1])), VERBS = uniq(DEEDS.map((d) => d[2]));
  const WORDS = ["は", "で", "を", "。", ...PLACES, ...THINGS, ...VERBS];

  /** 教える文と語彙をそろえる。me の文は、場所ごとに1つずつの4本だけ */
  const textbook = (me) => {
    const line = (n, [p, o, v]) => [n, "は", p, "で", o, "を", v, "。"];
    const texts = [...PEOPLE.flatMap((n) => DEEDS.map((d) => line(n, d))), ...DEEDS.filter((_, i) => i % 2 === 0).map((d) => line(me, d))];
    const vocab = ["〔始〕", "〔終〕", ...PEOPLE, me, ...WORDS], id = new Map(vocab.map((t, i) => [t, i]));
    return { me, texts, vocab, id, data: texts.map((t) => ({ ids: [0, ...t.map((x) => id.get(x)), 1] })), taught: new Set(texts.map((t) => t.join(""))) };
  };
  /** 0: 文になっていない / 1: 形だけ整った文 / 2: つじつまも合う文 */
  const judge = (t) => {
    const shape = t.length === 8 && t[1] === "は" && PLACES.includes(t[2]) && t[3] === "で" && THINGS.includes(t[4]) && t[5] === "を" && VERBS.includes(t[6]) && t[7] === "。";
    return !shape ? 0 : DEEDS.some(([p, o, v]) => p === t[2] && o === t[4] && v === t[6]) ? 2 : 1;
  };

  M.lesson("train", {
    goals: ["損失が何を採点した数かを説明できる", "でたらめな重みが言葉を覚える様子を、その場で確かめる", "学習データの偏りや誤りが、どう表れるかを判断できる"],

    steps: [
      {
        id: "loss",
        title: "当たり外れに、点数を付ける",
        labTitle: "豆LLMの答案を採点する",
        text: `<p>モデルの重みは、はじめはでたらめな数です。続きを当てられる数へ育てることを[[training|学習]]と呼びます。</p>
<p>練習問題は、文章を途中で隠せば作れます。<mark>正解は、隠した所に実際にあった一片です</mark>。人が答えを書かなくても、文章がそのまま問題集になります。</p>
<p>外れ具合は[[loss|損失]]という点数にします。見るのは、正解の一片に付けていた確率だけ。100%なら0で、確率が低いほど大きくなります。</p>`,
        tasks: [
          { id: "half", text: "「確率を半分にする」を2回押し、損失がいくつずつ増えるかを見る" },
          { id: "max", text: "学習後の答案で、損失がいちばん大きい一片を見つけて押す" },
          { id: "why", text: "その一片が当てにくい理由を選ぶ" },
        ],
        async lab(root, ctx) {
          const base = await ctx.model("base"), tok = ctx.tok;

          // 採点の決まり
          const line = Array.from({ length: 140 }, (_, i) => { const p = 0.002 ** (1 - i / 139); return [p, drop(p)]; });
          let p = 1, trail = [1];
          const low = () => p < 0.003; // 448個に同じ確率を配ったときの、約0.2%まで来たか
          const curve = ui.chart({ height: 214, legend: false, alt: "正解に付けた確率と損失の関係の図", x: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], show: pct, label: "正解に付けた確率" }, y: { min: 0, max: 7, ticks: [0, 2, 4, 6], label: "損失", show: (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2)) } });
          const loss = ui.stat("損失", "0"), odds = ui.stat("迷っている度合い", "1択"), PERFECT = "正解に100%を付けていれば、損失は0です。", rule = h("p.note", { "aria-live": "polite" }, PERFECT);
          const paint = () => {
            curve.update({ series: [{ name: "損失", color: "muted", pts: line, dots: false }, { name: "いまの確率", color: "ai", line: false, dots: true, pick: trail.length - 1, pts: trail.map((q, i) => [q, drop(q), i === trail.length - 1 || trail.length < 7 ? drop(q).toFixed(2) : ""]) }] });
            loss.set(drop(p).toFixed(2)); odds.set(fmt.num(1 / p, 1 / p < 9.95 ? 1 : 0) + "択"); half.disabled = low();
          };
          const knob = ui.slider({ label: "正解に付けた確率", min: 0.002, max: 1, step: 0.002, value: 1, show: pct, onInput: (v) => { p = v; trail = [v]; rule.textContent = low() ? "448個の候補に同じ確率を配ったときと、ほぼ同じ所です。" : v === 1 ? PERFECT : "半分にすると、損失はいくつ増えるでしょう。"; paint(); } });
          const half = ui.button("確率を半分にする", () => {
            const was = p;
            p /= 2; trail.push(p);
            rule.textContent = `${pct(was)}を${pct(p)}にすると、損失は${(drop(p) - drop(was)).toFixed(2)}増えました。` + (low() ? "448個の候補に同じ確率を配ったときと、ほぼ同じ所まで来ました。" : trail.length > 2 ? "半分になるたびに、同じだけ増えます。" : "");
            if (trail.length > 2) ctx.done("half");
            knob.set(p); paint();
          });
          paint();

          // 本物の答案
          const text = "ある日、太郎は川へ行きました。川で太郎は大きな魚をつりました。帰り道、太郎はきつねに会いました。";
          const ids = [tok.bos, ...tok.encode(text)], marks = (m) => m.run(ids.slice(0, -1), { all: true }).all.map((z, i) => { const probs = M.softmax(z), q = probs[ids[i + 1]]; return { probs, p: q, loss: drop(q) }; });
          const sheet = { raw: marks(M.freshModel(base.cfg, 1)), base: marks(base) }, worst = sheet.base.reduce((b, x, i, a) => (x.loss > a[b].loss ? i : b), 0);
          let mode = "raw", at = ids.lastIndexOf(tok.encode("魚")[0]) - 1, found = false;
          const chips = ui.chips(ids.slice(1).map((i) => tok.vocab[i]), { weights: ids.slice(1).map(() => 1), sub: () => "", label: "答案の一片", onPick: (i) => {
            at = i; show();
            if (mode !== "base" || i !== worst || found) return;
            found = true; ctx.done("max"); show();
            ask.hidden = false; bring(ask);
          } });
          const mean = ui.stat("損失の平均", ""), said = h("p", { "aria-live": "polite" }), bars = ui.bars({ label: "そのときの確率" });
          const remark = (x) => (mode === "raw" ? "448個の候補に、ほぼ同じ確率を配っています。" : x.loss < 0.05 ? "ほとんど迷っていません。" : found || at === worst ? `約${Math.round(1 / x.p)}択で迷うのと同じです。` : "損失がもっと大きい一片があります。");
          const show = () => {
            const S = sheet[mode], x = S[at], right = ids[at + 1];
            [...chips.children].forEach((c, i) => {
              const w = Math.min(1, S[i].loss / 6.2);
              c.style.setProperty("--w", (w * 100).toFixed(1) + "%");
              c.classList.toggle("deep", w > 0.78); c.classList.toggle("active", i === at); c.setAttribute("aria-pressed", i === at);
              c.querySelector(".chip-sub").textContent = S[i].loss < 0.05 ? "0" : S[i].loss.toFixed(1);
            });
            mean.set((S.reduce((a, b) => a + b.loss, 0) / S.length).toFixed(2));
            const before = at ? tok.decode(ids.slice(Math.max(1, at - 4), at + 1)) : "";
            said.textContent = `${before ? `「${at > 4 ? "…" : ""}${before}」の次` : "書き出し"}は「${tok.vocab[right]}」でした。付けていた確率は${pct(x.p)}で、損失は${x.loss.toFixed(2)}。${remark(x)}`;
            const top = M.top(x.probs, 5).map((t) => t.id);
            if (!top.includes(right)) top[4] = right;
            bars.update(top.map((i) => ({ key: i, label: tok.vocab[i], value: x.probs[i], hot: i === right, note: i === right ? "正解" : "" })), { max: Math.max(0.5, ...top.map((i) => x.probs[i])) });
          };
          const pick = ui.seg({ label: "だれの答案か", options: [{ v: "raw", t: "学習前" }, { v: "base", t: "学習後" }], value: "raw", onChange: (v) => { mode = v; show(); } });
          const ask = h("div.l-train-see", { hidden: true }, ui.guess({
            q: `「${tok.vocab[ids[worst + 1]]}」の損失がいちばん大きくなりました。なぜ当てにくいのでしょう。`,
            options: ["名前が、学習データにほとんど出てこないから", "だれの話になるか、ここまでの文では決まらないから", "学習の回数が、まだ足りないから"],
            reveal: (i) => { ctx.done("why"); M.sleep(60).then(() => bring(ask)); return (i === 1 ? "そのとおりです。" : i === 0 ? "名前は覚えています。2つ目の「太郎」には、ほぼ100%を付けています。" : "回数を増やしても、ここは当てられません。") + "村の16人は、だれの話が始まってもおかしくありません。16人に5〜6%ずつ付けるのが、いちばん損失の小さい答え方です。"; },
          }));
          show();
          root.append(h("div.split", curve.el, h("div.stack", knob.el, h("div.stats", loss.el, odds.el), h("div", half), rule)),
            h("hr"), h("div.l-train-head", pick.el, mean.el), h("div.l-train-chips", chips),
            ui.note("札1枚が1問、下の数字が損失です。色が濃いほど、大きく外しています。"), said, bars.el, ask);
        },
        point: `<p>学習前の損失は、どこも約6でした。448個の候補に同じ確率を配ったときの値で、当てずっぽうと同じです。学習後は、多くの一片で0に近づきました。</p>
<p>それでも、だれの話か、どこへ行くかのように<mark>続きが1つに決まらない所の損失は、0になりません</mark>。どれだけ大きなモデルでも、この分は残ります。</p>`,
        more: { title: "「何択で迷っているか」に直す", html: `<p>損失を指数関数で元に戻した値を、パープレキシティと呼びます。448個の候補に同じ確率を付けると、損失は約6.1、パープレキシティはちょうど448。「448択で迷っている」という意味になります。</p><p>学習後の豆LLMは、初めて見る文章での損失が約0.38なので、パープレキシティは約1.5です。ただし、文章の切り分け方が違うモデルどうしでは、この値をそのまま比べられません。</p>` },
      },
      {
        id: "slope",
        title: "坂を下るように、少しずつ直す",
        labTitle: "重み1個の模型",
        text: `<p>点数が付いたら、次は直し方です。重みをほんの少し動かしたとき、損失がどちらへどれだけ変わるか。この傾きを[[gradient|勾配]]と呼びます。<mark>傾きを測り、下る向きへ少し動かす。学習は、このくり返しです</mark>。どれだけ動かすかは、[[lr|学習率]]という数で決めます。</p>
<p>重みが1個だけの、小さな模型で試しましょう。教えるのは「太郎は」で始まる100本の文で、続きは「川」が70本、「山」が30本です。この重みの値を大きくするほど、「川」に高い確率を付けます。</p>`,
        tasks: [
          { id: "bottom", text: "1歩ずつ進めて、谷底まで下ろす" },
          { id: "swing", text: "学習率を上げて、谷底を飛びこえ続けさせる" },
          { id: "share", text: "「川」の本数を変えて下ろし直し、谷底での確率をデータの割合と比べる" },
        ],
        lab(root, ctx) {
          const LO = -4.6, HI = 5.4, H = 262, RATES = [0.5, 1, 2, 4, 6, 8, 10, 12], river = (w) => 1 / (1 + Math.exp(-w));
          let r = 0.7, lr = 1, w = -3, past = [], n = 0, hops = 0, busy = false, guess = null;
          const cost = (x) => -(r * Math.log(river(x)) + (1 - r) * Math.log(1 - river(x))), slope = (x) => river(x) - r, settled = () => Math.abs(slope(w)) < 0.005;
          const seen = new Set(), box = h("div.chart-box"), msg = h("p.l-train-msg", { "aria-live": "polite" });
          const draw = (at = w, moving = false) => {
            const W = box.clientWidth;
            if (!W) return;
            const top = Math.max(3, cost(at) * 1.08), L = 26, R = 10, T = 26, B = 46;
            const px = (v) => L + ((v - LO) / (HI - LO)) * (W - L - R), py = (v) => H - B - (v / top) * (H - T - B), next = w - lr * slope(w);
            const g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `重みと損失の図。いまの重みは${at.toFixed(1)}、損失は${cost(at).toFixed(2)}` });
            for (let v = 0; v <= top; v++) g.append(s("line.grid", { x1: L, x2: W - R, y1: py(v), y2: py(v) }), s("text.tick", { x: L - 8, y: py(v) + 4, "text-anchor": "end" }, String(v)));
            g.append(s("line.base", { x1: L, x2: W - R, y1: H - B, y2: H - B }), s("text.axis", { x: 0, y: 14 }, "損失"), s("text.axis", { x: W - R, y: H - 6, "text-anchor": "end" }, "重みの値"));
            for (let v = -4; v <= 4; v += 2) g.append(s("text.tick", { x: px(v), y: H - B + 18, "text-anchor": "middle" }, String(v).replace("-", "−")));
            const pts = Array.from({ length: 121 }, (_, i) => LO + (i / 120) * (HI - LO)).filter((v) => cost(v) <= top);
            g.append(s("path.line", { d: "M" + pts.map((v) => px(v).toFixed(1) + " " + py(cost(v)).toFixed(1)).join("L"), stroke: "var(--ink2)" }));
            const low = Math.log(r / (1 - r));
            g.append(s("text.axis", { x: px(low), y: py(cost(low)) + 27, "text-anchor": "middle" }, "谷底"));
            const walk = [...past, at].slice(-14);
            if (walk.length > 1) g.append(s("path", { d: "M" + walk.map((v) => px(v).toFixed(1) + " " + py(cost(v)).toFixed(1)).join("L"), fill: "none", stroke: "var(--shu)", "stroke-width": 1.5, opacity: 0.45 }));
            walk.slice(0, -1).forEach((v) => g.append(s("circle", { cx: px(v), cy: py(cost(v)), r: 4, fill: "var(--shu)", opacity: 0.45 })));
            if (!moving && Math.abs(px(next) - px(w)) > 3) {
              const y = py(cost(w)), a = px(w), b = Math.max(L, Math.min(W - R, px(next))), d = Math.sign(b - a), far = Math.abs(b - a);
              if (far > 40) g.append(s("path", { d: `M${b} ${y}V${py(Math.min(top, cost(next)))}`, stroke: "var(--ai)", "stroke-width": 1.5, "stroke-dasharray": "4 4", fill: "none" }));
              g.append(s("circle", { cx: b, cy: py(Math.min(top, cost(next))), r: 7, fill: "var(--panel)", stroke: "var(--ai)", "stroke-width": 2 }),
                s("path", { d: `M${a + d * 11} ${y}H${b - d * 2}` + (far > 26 ? `m${-d * 9} -6l${d * 9} 6l${-d * 9} 6` : ""), stroke: "var(--ai)", "stroke-width": 3, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
              if (far > 80) g.append(s("text", { x: (a + b) / 2 + d * 4, y: y - 11, "text-anchor": "middle", style: { fill: "var(--ink)" } }, "次の1歩"));
            }
            g.append(s("circle", { cx: px(at), cy: py(cost(at)), r: 9, fill: "var(--shu)", stroke: "var(--panel)", "stroke-width": 2 }));
            put(box, g);
          };
          const bars = ui.bars({ label: "モデルが付けている確率", max: 1, show: whole }), step = ui.stat("歩数", "0"), high = ui.stat("損失", ""), lean = ui.stat("傾き", "");
          const read = () => {
            const p = river(w);
            bars.update([{ label: "川", value: p, ghost: r }, { label: "山", value: 1 - p, ghost: 1 - r }]);
            step.set(String(n)); high.set(cost(w).toFixed(2)); lean.set(settled() ? "ほぼ0" : signed(slope(w)));
          };
          const intro = () => { msg.textContent = settled() ? `谷底にいます。「川」の確率は${whole(river(w))}で、データの割合と同じです。別の学習率を試すときは、「はじめに戻す」か「続けて進める」を押してください。` : `「川」に付けている確率は${whole(river(w))}、データでは${whole(r)}。重みを${slope(w) < 0 ? "右" : "左"}へ動かすと、損失が下がります。`; };
          const glide = async (from, to, ms) => {
            if (M.calm()) return;
            for (const t0 = performance.now(); ;) {
              const k = Math.min(1, (performance.now() - t0) / ms);
              draw(from + (to - from) * (1 - (1 - k) ** 3), true);
              if (k === 1 || ctx.signal.aborted) return;
              await M.frame();
            }
          };
          const go = async (ms) => { // 1歩進める。もう進まなくてよいときは false を返す
            if (busy) return false;
            if (settled()) { intro(); return false; }
            busy = true;
            const from = w, sl = slope(w), to = w - lr * sl, was = cost(w);
            past.push(from); n++;
            await glide(from, to, ms);
            busy = false;
            if (ctx.signal.aborted) return false;
            w = to; draw(); read();
            const crossed = Math.sign(slope(w)) !== Math.sign(sl) && Math.abs(slope(w)) > 0.05;
            hops = crossed ? hops + 1 : 0;
            if (settled()) {
              seen.add(r); ctx.done("bottom");
              if (seen.size > 1) ctx.done("share");
              msg.textContent = `谷底に着きました。「川」の確率は${whole(river(w))}で、学習データの割合と同じです。` + (r === 0.7 ? ["100%を付けてしまうと、「山」の30本で大きく外れ、損失はかえって増えます。", "予想どおりでした。", "50%では「川」の70本で損をするので、もっと下があったのです。"][guess] || "" : "");
              return false;
            }
            if (hops >= 4) ctx.done("swing");
            msg.textContent = hops >= 3 ? "谷底を飛びこえて、行ったり来たりしています。1歩が大きすぎます。" : crossed ? "谷底を飛びこえて、反対側へ出ました。" : `傾き${signed(sl)}に学習率${lr}を掛け、逆向きに${signed(to - from)}動かしました。損失は${was.toFixed(2)}から${cost(w).toFixed(2)}へ。`;
            return hops < 9;
          };
          const reset = (keep) => { if (!keep) w = -3; past = []; n = 0; hops = 0; draw(); read(); intro(); };
          const one = ui.button("1歩進める", () => play.on || play.once(() => go(420))), play = ui.player({ start: "続けて進める", kind: "sub", delay: () => (M.calm() ? 260 : 40), step: () => go(170), onState: (on) => { one.disabled = on; if (on && settled()) reset(); } }); // 谷底からは、はじめの場所へ戻って動かす
          const back = ui.button("はじめに戻す", () => { play.halt(); play.once(() => reset()); }, { kind: "sub" });
          const rate = ui.slider({ label: "学習率（1歩の大きさ）", min: 0, max: RATES.length - 1, step: 1, value: 1, show: (v) => String(RATES[v]), ends: ["小さい", "大きい"], onInput: (v) => { lr = RATES[v]; hops = 0; if (!busy) { draw(); if (settled()) intro(); } } });
          const data = ui.slider({ label: "データ100本のうち「川」の本数", min: 30, max: 70, step: 10, value: 70, show: (v) => v + "本", onInput: (v) => { play.halt(); r = v / 100; play.once(() => reset(true)); } });
          new ResizeObserver(() => draw()).observe(box);
          read(); intro();
          root.append(ui.guess({ q: "続きは「川」が70本、「山」が30本でした。学習を終えたモデルは、「川」に何%を付けるでしょう。", options: ["100%", "70%", "50%"], reveal: (i) => { guess = i; return `「${["100%", "70%", "50%"][i]}」ですね。赤い点を谷底まで下ろして確かめてください。`; } }),
            h("figure.chart", box), msg, ui.row(one, play.el, back), h("div.split", rate.el, data.el),
            h("div.split", h("div.stack", { style: { gap: "4px" } }, h("p.note", "モデルの確率（青い線はデータの割合）"), bars.el), h("div.stats", step.el, high.el, lean.el)));
        },
        point: `<p>谷底での「川」の確率は、学習データの割合と同じになりました。<mark>モデルが覚えるのは「正しさ」ではなく、学習データでの出方です</mark>。もし「山」の30本が書き間違いだったとしても、モデルは3割の確率で「山」と書くようになります。</p>
<p>学習率が小さすぎると、なかなか進みません。大きすぎると、谷底を飛びこえて落ち着きません。</p>`,
        more: { title: "重みがいくつあっても、直し方は同じ", html: `<p>重みを1個ずつ動かして傾きを測っていては、時間がかかりすぎます。そこで、出力の間違いから入力の側へ計算をさかのぼり、すべての重みの勾配をまとめて求めます。これが[[backprop|誤差逆伝播法]]です。1986年の論文が、広く知られる大きなきっかけになりました。</p><p>動かし方にも工夫があります。[[adam|Adam]]という方法は、勾配の平均と大きさを覚えておき、重み1つずつに合った歩幅で動かします。GPT-3の学習にも使われました。次の節の実験でも、この2つを使います。</p>` },
      },
      {
        id: "grow",
        title: "ページの中で、一から育てる",
        labTitle: "小さなモデルを育てる",
        text: `<p>こんどは重みを13,728個に増やし、この画面の中で本当に学習させます。1回の学習は、次の4つの手順です。</p>
<ol><li>文を16本（[[batch|バッチ]]）読み、次の一片の確率を出す</li><li>正解に付けた確率から、損失を計算する</li><li>重みごとに、直す向き（勾配）を求める</li><li>すべての重みを、少しだけ動かす</li></ol>
<p>教えるのは「太郎は川で魚をつりました。」のような短い文、36本だけです。名前の欄には、好きな名前を入れてください。その人の文は、わざと4本しか教えません。</p>`,
        tasks: [
          { id: "run", text: "300回学習させて、損失と、書く文の変わり方を見る" },
          { id: "find", text: "文の形が整った回と、つじつまが合った回を見つける" },
          { id: "rate", text: "学習率を変えて育て直し、折れ線の形を比べる" },
        ],
        async lab(root, ctx) {
          const END = 300, CHECK = [0, 10, 20, 50, 100, 150, 200, 300], TRY = 100, RATES = [[0.0003, "c1"], [0.01, "c2"], [0.3, "c3"]], BEST = 0.01;
          let set = textbook("あおい"), rate = BEST, runs = {}, now, shown = false;
          const chart = ui.chart({ height: 236, x: { min: 0, max: END, ticks: [0, 100, 200, 300], label: "学習した回数", name: "学習", show: (v) => fmt.int(v) + "回" }, alt: "学習した回数と損失の図" });
          chart.el.classList.add("l-train-see");
          const list = h("ol.l-train-rows"), msg = h("p.l-train-slot.l-train-see", { "aria-live": "polite" }), ask = h("div.stack.l-train-slot"), sum = h("div.stack.l-train-slot.l-train-sum");

          const measure = () => { let t = 0; for (const e of set.data) for (const v of now.model.losses(e.ids)) t += v; return t / (set.data.length * 9); };
          /** 名前に続けて100本書かせ、文の形とつじつまを数える。見本には、いちばん多かった種類から、まだ載せていない1本を選ぶ */
          const test = () => {
            const rng = M.rng(9), draw = M.sampler({ rng }), made = [[], [], []];
            for (let k = 0; k < TRY; k++) {
              const t = [set.me];
              for (const { id } of now.model.generate([0, set.id.get(set.me)], { max: 8, sampler: draw, stop: 1 })) if (id !== 1) t.push(set.vocab[id]);
              made[judge(t)].push(t.slice(1).join(""));
            }
            const most = made.reduce((b, x) => (x.length > b.length ? x : b));
            return { step: now.n, made, text: most.find((t) => !now.rows.some((x) => x.text === t)) ?? most[0], ok: made[2].length, form: made[1].length + made[2].length };
          };
          const row = (x) => h("li", h("span.l-train-n", x.step + "回"), h("p.l-train-say", h("span.l-train-me", set.me), x.text),
            h("span.l-train-bar", { role: "img", "aria-label": `つじつまも合う文${x.ok}本、形だけ整った文${x.form - x.ok}本、文になっていないもの${TRY - x.form}本` }, h("i", { style: { width: x.ok + "%", background: "var(--shu)" } }), h("i", { style: { width: x.form - x.ok + "%", background: "var(--l-train-half)" } })));
          const paint = () => {
            const live = RATES.filter(([v]) => runs[v]), top = Math.max(4.6, ...live.flatMap(([v]) => runs[v].pts.map((q) => q[1])));
            chart.update({
              refs: now.marks, y: { min: 0, max: top, ticks: [0, 1, 2, 3, 4], label: live.length > 1 ? "損失（学習率ごと）" : "損失", show: (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2)) },
              series: live.map(([v, color]) => ({ name: String(v), color, dots: runs[v].pts.length < 2, pts: runs[v].pts.map(([x, y], i, a) => [x, y, v === rate && !now.marks.length && i === a.length - 1 && !(now.end && live.length > 1) ? y.toFixed(2) : ""]) })),
            });
          };
          const look = () => { const x = test(); list.children[now.rows.length].replaceWith(row(x)); now.rows.push(x); };
          const begin = () => { // どの学習率でも、同じはじめの重みから始める
            const model = M.freshModel({ vocab: set.vocab.length, ctx: 12, d: 32, layers: 1, heads: 4 }, 1);
            now = runs[rate] = { model, coach: new M.Trainer(model, { lr: rate }), rng: M.rng(18), n: 0, ms: 0, pts: [], rows: [], marks: [] };
            now.pts.push([0, measure()]);
            put(list, CHECK.map((n) => h("li.l-train-todo", h("span.l-train-n", n + "回"), h("p.l-train-say", "\u00A0"), h("span.l-train-bar")))); put(ask); look(); paint();
          };
          const finish = () => {
            const last = now.rows[now.rows.length - 1], loss = now.pts[now.pts.length - 1][1], jumps = now.pts.filter(([, y], i, a) => i && y - a[i - 1][1] > 0.3).length;
            now.end = [loss.toFixed(2), set.me + last.text];
            msg.textContent = last.form >= 50 ? `${(now.ms / 1000).toFixed(1)}秒で、のべ${fmt.int(END * 16)}本を読みました。損失は${loss.toFixed(2)}です。だれがどこへ行くかは決まらないので、0にはなりません。`
              : jumps ? `損失が${jumps > 1 ? "何度も" : "途中で"}跳ね上がり、${END}回たっても文になりません。1歩が大きすぎて、谷底を飛びこえています。` : `損失は下がり続けていますが、${END}回ではまだ文になりません。1歩が小さすぎます。`;
            ctx.done("run"); paint();
            const done = RATES.filter(([v]) => runs[v]?.end);
            if (done.length > 1) {
              ctx.done("rate");
              put(sum, ui.table(["学習率", "最後の損失", "最後に書いた文"], done.map(([v]) => [String(v), ...runs[v].end])), ui.note("どれも、同じでたらめな重みから始めました。ちょうどよい学習率はモデルごとに違うので、いくつか試して探します。"));
            }
            if (rate === BEST) check();
            settle();
          };
          /** 始めるとき: 8行ぶんの文が画面に入らないなら、折れ線を上に寄せて、文が育つ様子も見えるようにする */
          const watch = () => { if (list.getBoundingClientRect().bottom > innerHeight - 70) bring(chart.el, "start"); };
          /** 終わったとき: 結果のひとことと、文と一緒に入るなら1問目まで見せる。よそを読んでいるときは動かさない */
          const settle = async () => {
            await M.sleep(M.calm() ? 0 : 700);
            const r = list.getBoundingClientRect(), q = ask.querySelector(".case");
            if (ctx.signal.aborted || !now.end || r.bottom < 0 || r.top > innerHeight) return;
            bring(q && q.getBoundingClientRect().bottom - r.top < innerHeight - 170 ? q : msg);
          };
          /** 折れ線と棒を読み取る問い。答えは、いま数えた本数から決める */
          const check = () => {
            const rows = now.rows.slice(1), first = (k) => rows.findIndex((x) => x[k] >= TRY / 2);
            const asks = [["形", "form", "半分以上が、初めて文の形になったのは、何回学習したときですか。", "形の整った文"], ["つじつま", "ok", "半分以上で、初めてつじつまも合ったのは、何回学習したときですか。", "つじつまも合う文"]].filter(([, k]) => first(k) >= 0);
            const extra = h("p.l-train-slot", { "aria-live": "polite" });
            put(ask, ui.cases({
              options: rows.map((x) => x.step + "回"),
              cases: asks.map(([, k, t, name]) => ({ t, ok: first(k), why: rows.map((x, i) => (i === first(k) ? `${x.step}回で、${name}が100本中${x[k]}本になりました。` : i < first(k) ? `まだ100本中${x[k]}本です。` : "もっと前に、半分を超えています。")) })),
              onDone: () => {
                now.marks = asks.map(([label, k]) => ({ x: rows[first(k)].step, label }));
                paint(); ctx.done("find");
                const fresh = rows[rows.length - 1].made[2].filter((t) => !set.taught.has(set.me + t));
                extra.textContent = "2つの回を、上の折れ線に書き足しました。" + (fresh.length ? `「${set.me}」の文は4本しか教えていません。それなのに、最後に書いた100本のうち${fresh.length}本は、教えていない正しい文でした。「${set.me}${fresh[0]}」も、その1つです。` : "最後に書いた100本のうち、正しい文は、どれも教えた文と同じでした。");
              },
            }), extra);
          };
          const tick = async () => {
            if (now.n >= END) begin();
            if (!now.n) watch();
            msg.textContent = ""; shown = false;
            const t0 = performance.now();
            do {
              const at = performance.now();
              now.coach.step(Array.from({ length: 16 }, () => set.data[Math.floor(now.rng() * set.data.length)]));
              now.n++; now.ms += performance.now() - at;
              if (now.n % 10 === 0) now.pts.push([now.n, measure()]);
              if (CHECK.includes(now.n)) { look(); shown = true; }
            } while (!shown && now.n < END && performance.now() - t0 < 15);
            paint();
            if (now.n < END) return !ctx.signal.aborted;
            finish();
            return false;
          };
          const name = () => (play.el.textContent = play.on ? "止める" : now.n === 0 ? "300回学習させる" : now.n < END ? "続きを学習させる" : "はじめから育て直す");
          const play = ui.player({ start: "300回学習させる", step: tick, delay: () => (shown && !M.calm() ? 240 : 0), onState: (on) => {
            who.input.disabled = on; pick.el.querySelectorAll("button").forEach((b) => (b.disabled = on)); name();
          } });
          const renew = () => { begin(); name(); msg.textContent = "まだ1回も学習していないので、言葉がでたらめに並びます。"; };
          const who = ui.text({ label: "名前（好きな名前に変えられます）", value: "あおい", max: 8, onInput: (v) => {
            const t = v.trim(), used = PEOPLE.includes(t) || WORDS.includes(t) || /[\u3014\u3015]/.test(t);
            play.el.disabled = !t || used;
            if (play.el.disabled) { msg.textContent = used ? `「${t}」は、教える文の中で別に使っています。ほかの名前にしてください。` : "名前を入れてください。"; return; }
            set = textbook(t); runs = {}; put(sum); renew();
          } });
          const pick = ui.seg({ label: "学習率", options: RATES.map(([v]) => ({ v, t: String(v) })), value: BEST, onChange: (v) => { rate = v; renew(); } });
          renew();
          root.append(h("div.split", h("div.stack", who.el, pick.el, h("div", play.el)), chart.el),
            h("div.stack.l-train-made", { style: { gap: "8px" } }, h("div.l-train-key", h("b", "途中で書かせた100本の内訳"), h("span", h("i", { style: { background: "var(--shu)" } }), "つじつまも合う"), h("span", h("i", { style: { background: "var(--l-train-half)" } }), "形だけ整った"), h("span", h("i", { style: { background: "var(--cell)" } }), "文になっていない")), list, ui.note("点線が半分です。文は、いちばん多かった種類から1本を載せています。")),
            msg, ask, sum);
        },
        point: `<p>損失が下がるにつれて、でたらめな並びが文になりました。<mark>先に整うのは文の形、あとから合うのが場所と物のつじつま</mark>です。どの文にも出てくる並びは早く覚え、場面で変わるつながりは後になります。</p>
<p>教えていない組み合わせの文も書けました。文を丸ごと写すだけなら、こうはなりません。覚えたのは、言葉のつながり方です。</p>`,
      },
      {
        id: "record",
        title: "豆LLMの成長記録",
        labTitle: "途中の豆LLMに会う",
        text: `<p>同じやり方で、豆LLMの387,744個の重みも育てました。約7万編の文章で、6,000回の学習です。この最初の大きな学習を[[pretraining|事前学習]]と呼びます。途中の重みも残してあるので、さかのぼって話を書かせてみましょう。</p>
<p>損失は、学習に使わなかった文で測ります。練習した文にだけ強くなる[[overfit|過学習]]を、見逃さないためです。</p>
<p>村人の仕事や好物は、書いてある量を人によって変えてあります。1つの項目につき、太郎たち4人は1,000文、直子たち4人は100文、次郎たち4人は10文。正男たち4人の分は、1文もありません。</p>
<p>では、少ししか書かれていないことも、覚えられるのでしょうか。</p>`,
        tasks: [
          { id: "grow", text: "学習の回数を4つ以上選び、書く話が育つ様子を読む" },
          { id: "fact", text: "10文しかない事実を覚えたかを予想し、答え合わせをする" },
          { id: "flat", text: "損失はほとんど変わらないのに、正解が大きく増えた区間を見つける" },
        ],
        async lab(root, ctx) {
          const rec = (await ctx.records()).base, tok = ctx.tok, W = M.data.world, V = M.village;
          const STEPS = [0, 60, 200, 600, 2000, 6000], ASK = { job: "の仕事は", food: "の好きな食べ物は", pet: "が飼っている動物は", home: "の家は" };
          let raw, at = 0, seed = 5, turn = 0;
          const get = async (n) => (n === 0 ? (raw ??= M.freshModel({ vocab: 448, ctx: 128, d: 96, layers: 3, heads: 4 }, 1)) : M.model(n === 6000 ? "base" : "step" + n));

          // その時点の豆LLMに、話を書かせる
          const START = "ある日、太郎は", out = h("p.out"), told = h("p", { "aria-live": "polite" }), loss = ui.stat("初めて見る文での損失", ""), seen = new Set();
          /** 2文目が、1文目の人と場所を受けついでいるかを、書いた文から読み取る */
          const review = (n, text) => {
            if (n === 0) return "まだ1回も学習していません。448個の一片が、でたらめに並びます。";
            const [one, two = ""] = text.slice(START.length).split("。"), place = ["へ行きました", "へ出かけました", "へ向かいました"].map((v) => one.split(v)).find((x) => x.length > 1)?.[0];
            const cut = two.match(/[はで]/g) || [], names = cut.length > 1 && cut[0] !== cut[1] ? two.split(/[はで]/).slice(0, 2) : [];
            const who = names.find((x) => W.names.includes(x)), where = names.find((x) => W.places.includes(x));
            if (!who || !where || !W.places.includes(place)) return n < 200 ? "言葉らしい並びは出てきましたが、話になっていません。" : n < 600 ? "文らしくなりましたが、まだ話になっていません。" : "";
            const off = [where !== place && `場所が「${place}」から「${where}」に`, who !== "太郎" && `人が「太郎」から「${who}」に`].filter(Boolean);
            return off.length ? `話の形はできました。でも2文目で、${off.join("、")}変わっています。` : "2文目も、同じ人と場所で続いています。";
          };
          const blank = (t) => { put(out, h("span.l-train-me", START), "…"); told.textContent = t; }; // 前に選んだ回の話を残さない
          const tell = async () => {
            const me = ++turn, n = at, val = rec.ckpt[n].val, wide = Math.exp(val);
            loss.set(val.toFixed(2), `約${fmt.num(wide, wide < 9.95 ? 1 : 0)}択で迷うのと同じ`);
            const slow = setTimeout(() => me === turn && blank(`${fmt.int(n)}回の時点の重みを読み込んでいます。`), 150), m = await get(n).catch(() => null);
            clearTimeout(slow);
            if (ctx.signal.aborted || me !== turn) return;
            if (!m) return blank("重みを読み込めませんでした。通信を確かめて、「別の話を書かせる」を押してください。");
            const ids = [];
            for (const { id } of m.generate([tok.bos, ...tok.encode(START)], { max: 72, sampler: M.sampler({ temp: 0.8, rng: M.rng(seed) }), stop: tok.eos })) if (id !== tok.eos) ids.push(id);
            const text = tok.decode(ids);
            put(out, h("span.l-train-me", START), text); told.textContent = review(n, START + text);
            seen.add(n);
            if (seen.size >= 4) ctx.done("grow");
          };
          const pick = ui.seg({ label: "学習した回数", options: STEPS.map((n) => ({ v: n, t: fmt.int(n) })), value: 0, onChange: (v) => { at = v; tell(); } });
          const more = ui.button("別の話を書かせる", () => { seed++; tell(); }, { kind: "sub" });

          // 事実の試験。16人×4項目を、書いてある量ごとに数える
          const exam = async (m) => {
            const hit = [0, 0, 0, 0];
            let t0 = performance.now();
            for (const w of W.names) for (const a of V.attrs) {
              const z = m.run([tok.bos, ...tok.encode(w + ASK[a])]).logits, best = W.values[a].reduce((b, v) => (z[tok.encode(v)[0]] > z[tok.encode(b)[0]] ? v : b));
              if (best === W.facts[w][a]) hit[W.tier[w]]++;
              if (performance.now() - t0 > 20) { await M.frame(); t0 = performance.now(); if (ctx.signal.aborted) return null; }
            }
            return hit;
          };
          const x = { min: 0, max: 5, ticks: [0, 1, 2, 3, 4, 5], show: (i) => (out.clientWidth < 420 && STEPS[i] >= 1000 ? STEPS[i] / 1000 + "千" : fmt.int(STEPS[i])), name: "学習の回数" }, AMOUNT = ["1,000文", "100文", "10文", "1文もない"];
          const down = ui.chart({ height: 132, x, y: { min: 0, max: 6.5, ticks: [0, 3, 6], label: "初めて見る文での損失", show: (v) => (Number.isInteger(v) ? "\u2007" + v : v.toFixed(3)) }, alt: "学習の回数と、初めて見る文での損失の図" });
          const up = ui.chart({ height: 250, x: { ...x, label: "学習した回数" }, y: { min: 0, max: 16, ticks: [0, 4, 8, 12, 16], label: "正解した数（16問中）" }, refs: [{ y: 2, label: "当てずっぽう" }], table: true, alt: "学習の回数と、事実の問いに正解した数の図" });
          const seenLoss = rec.ckpt[6000].train, wait = ui.meter(), answer = h("span.l-train-see", "6つの時点の豆LLMに、順に解かせています。"), after = h("div.l-train-slot");
          const show = h("div.stack.l-train-see", { hidden: true }, wait.el, h("div", down.el, ui.note(`学習に使った文での損失は${seenLoss.toFixed(3)}。差は${(rec.ckpt[6000].val - seenLoss).toFixed(3)}だけなので、過学習は起きていません。`)), up.el, ui.note("1人4問（仕事・好物・動物・家）。8つの候補から、確率のいちばん高いものを選ばせます。"), after);
          const race = async (i) => {
            const got = [];
            show.hidden = false;
            for (const [j, n] of STEPS.entries()) {
              wait.set(j / 6, `${fmt.int(n)}回の豆LLMが、64問を解いています`);
              const m = await get(n).catch(() => null), hit = m && (await exam(m));
              if (ctx.signal.aborted) return;
              if (!hit) { wait.el.hidden = true; answer.textContent = "重みを読み込めませんでした。通信を確かめて、「やり直す」を押してください。"; return; }
              got.push(hit);
              down.update({ series: [{ name: "損失", color: "muted", pts: got.map((_, k) => [k, rec.ckpt[STEPS[k]].val]) }] });
              up.update({ series: AMOUNT.map((name, k) => ({ name, color: "c" + (k + 1), pts: got.map((g, q) => [q, g[k]]) })) });
              if (!j) bring(show);
              await M.sleep(M.calm() ? 0 : 320);
              if (ctx.signal.aborted) return;
            }
            wait.set(1);
            const rounds = Math.round((rec.steps * rec.batch * 128) / rec.tokens), [, , ten, none] = got[5];
            answer.textContent = `16問中${ten}問が正解でした。${Math.abs(ten - [2, 8, 15][i]) < 3 ? "予想どおりです。" : ""}学習データを約${rounds}周くり返し読んだので、10文でも、のべ${rounds * 10}回ほど読んだことになります。1文もない人の分は${none}問で、当てずっぽうのままです。`;
            ctx.done("fact"); bring(answer);
            const gain = STEPS.slice(2).map((n, k) => ({ t: `${fmt.int(STEPS[k + 1])}→${fmt.int(n)}`, up: got[k + 2][2] - got[k + 1][2], down: rec.ckpt[STEPS[k + 1]].val - rec.ckpt[n].val })), best = gain.reduce((b, g, k, a) => (g.up > a[b].up ? k : b), 0);
            put(after, ui.cases({ cases: [{ t: "損失はほとんど下がっていないのに、「10文」の正解がいちばん増えたのは、何回から何回の間ですか。", options: gain.map((g) => g.t), ok: best, why: gain.map((g) => `損失は${g.down.toFixed(2)}下がり、「10文」の正解は${g.up > 0 ? g.up + "問増えました。" : g.up < 0 ? -g.up + "問減りました。" : "変わりませんでした。"}`) }], onDone: () => ctx.done("flat") }));
          };
          root.append(h("div.l-train-head.l-train-steps", pick.el, loss.el), out, told, h("div", more), h("hr"),
            ui.guess({ q: "次郎たち4人のことは、1項目10文だけ。6,000回学習した豆LLMは、仕事や好物を当てる16問に、いくつ正解するでしょう。", options: ["2問（当てずっぽう）", "8問くらい", "15問くらい"], reveal: (i) => { race(i); return answer; } }), show);
          await tell();
        },
        point: `<p>よく書かれていることほど早く覚え、少ししか書かれていないことは、覚えるのが後になりました。1文もないことは、いつまでも当てずっぽうです。<mark>損失の平均が平らに見える間にも、まれな事実を覚えています</mark>。</p>
<p>大きなモデルでも、学習データにほとんど出てこない知識ほど間違えやすいと報告されています。社内のことや専門の細かい話は、モデルの記憶に頼らず、資料を渡して答えさせるほうが確かです。そのやり方は[[no:rag]]で試します。</p>`,
        more: { title: "本物の学習は、どれくらいの量か", html: `<p>豆LLMが読んだのは、のべ約4,900万トークンです。2020年のGPT-3は3,000億トークン、2024年のLlama 3.1の最大の版は15.6兆トークンを読みました。Llama 3.1の学習にかかった計算は、概算でGPT-3の約120倍です。</p><p>量だけでなく、中身も効きます。ウェブの文章には同じ文が大量に混ざっていて、くり返しが多いと丸写しが増えます。2021年公開の実験では、重複を取り除いたデータで学習させました。すると、書き出しを与えずに書かせたときの丸写しが、約10分の1に減りました。文章を予測する力は、落ちていません。</p>` },
      },
    ],

    quiz: [
      { id: "rest", type: "sort", q: "十分に学習した豆LLMの答案を採点します。次の一片の損失は、どちらになるでしょう。", bins: ["ほぼ0になる", "かなり残る"], items: [
        { t: "「ある日、」の続きの「花子」", bin: 1, why: "だれの話が始まるかは、ここまでの文では決まりません。" },
        { t: "「ある日、花子は山へ行きました。山で」の続きの「花子」", bin: 0, why: "だれの話かは、もう前に書いてあります。" },
        { t: "「ある日、太郎は」の続きの「山」", bin: 1, why: "川や海へ行く話もあるので、1つに決まりません。" },
        { t: "「ある日、太郎は川へ行きました。川で太郎は大きな魚を」の続きの「つりました」", bin: 0, why: "川の魚なら、することはほぼ決まっています。" },
      ] },
      { id: "cycle", type: "order", q: "学習の1回分を、起こる順に並べてください。", items: ["文を読み、次の一片の確率を出す", "正解に付けた確率から、損失を計算する", "重みごとに、直す向きを求める", "すべての重みを、少しだけ動かす"], why: "4つ目が終わると、直した重みで1つ目に戻ります。" },
      { id: "swing", q: "モデルの追加学習を任されました。損失の折れ線が、下がりかけては跳ね上がることをくり返しています。まず試すことはどれですか。", options: [
        { t: "学習率を下げて、1回に動かす幅を小さくする", ok: true, why: "谷底を飛びこえ続けているときの形です。1歩を小さくすると落ち着きます。" },
        { t: "学習率を上げて、早く谷底に着かせる", why: "1歩がさらに大きくなり、もっと暴れます。" },
        { t: "設定はそのままで、学習の回数を増やす", why: "1歩の大きさが同じなら、回数を増やしても飛びこえ続けます。" },
        { t: "教える文を減らして、覚えることを少なくする", why: "暴れる原因は1歩の大きさです。文を減らしても、そこは変わりません。" },
      ] },
      { id: "office", type: "multi", q: "社内の文書で追加学習したモデルに、社員の質問へ答えさせる計画があります。正しい見通しはどれですか。", options: [
        { t: "古い料金の文が混ざっていると、古い料金を答えることがある", ok: true, why: "モデルは正しいかどうかを見ずに、データでの出方を覚えます。学習の前に取り除きます。" },
        { t: "めったに書かれていないことは、答えを間違えやすい", ok: true, why: "書かれた量が少ないほど、覚えるのは後になります。資料を渡して答えさせるほうが確かです。" },
        { t: "間違った文は損失が大きいので、学習から自動で外される", why: "自動では外されません。その文も言えるように、重みが動いてしまいます。外すのは人の仕事です。" },
        { t: "損失の平均が下がりきれば、どの質問にも答えられる", why: "まれな事実は、平均にほとんど表れません。使いたい質問で確かめます。" },
      ] },
    ],

    explain: {
      prompt: "「ただの数の集まりが、どうして文章を書けるようになるの？」と聞かれました。2〜3文で説明してください。",
      points: ["文章の続きを当てさせ、正解に付けた確率から損失を出す", "損失が下がる向きに、すべての重みを少しずつ動かす", "これをくり返すと、学習データでの言葉の出方が重みに残る"],
      model: "はじめはでたらめな重みに文章を読ませ、次の一片を当てさせます。正解に付けた確率が低いほど大きくなる「損失」を計算し、それが下がる向きに、すべての重みを少しずつ動かします。これを大量の文章でくり返すと、学習データでの言葉の出方が重みに残り、文章を書けるようになります。",
    },

    sources: [
      { t: "Jurafsky & Martin, Speech and Language Processing（第3版の草稿。交差エントロピーの損失）", u: "https://web.stanford.edu/~jurafsky/slp3/" },
      { t: "Hugging Face, Perplexity of fixed-length models", u: "https://huggingface.co/docs/transformers/perplexity" },
      { t: "Hoffmann ほか（2022）, Training Compute-Optimal Large Language Models（大きくしても残る損失）", u: "https://arxiv.org/abs/2203.15556" },
      { t: "Rumelhart, Hinton, Williams（1986）, Learning representations by back-propagating errors", u: "https://www.nature.com/articles/323533a0" },
      { t: "Kingma & Ba, Adam: A Method for Stochastic Optimization", u: "https://arxiv.org/abs/1412.6980" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の学習量）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（Llama 3.1の学習量）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Lee ほか, Deduplicating Training Data Makes Language Models Better", u: "https://arxiv.org/abs/2107.06499" },
      { t: "Kandpal ほか（2023）, Large Language Models Struggle to Learn Long-Tail Knowledge（まれな知識）", u: "https://proceedings.mlr.press/v202/kandpal23a.html" },
    ],
  });
})((globalThis.Mame ??= {}));
