/* halluc: もっともらしい間違い */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;
  const V = M.village, ITEM = { job: "仕事", food: "好物", pet: "動物", home: "家の近く" };
  const pct = (p) => Math.round(p * 100) + "%";

  M.css("halluc", `
.l-halluc-heads, .l-halluc-cards.paired { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: clamp(14px, 4vw, 28px); }
.l-halluc-heads { display: grid; margin-bottom: -20px; }
.l-halluc-heads h4 { font-size: 17px; }
.l-halluc-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); column-gap: 28px; }
.l-halluc-card { position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; align-content: start; align-items: center; gap: 4px 8px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.l-halluc-card > .l-halluc-q { flex: 1 0 100%; }
.l-halluc-card .seg button { padding-inline: .75em; }
.l-halluc-q { font-size: 15px; line-height: 1.6; color: var(--ink2); }
.l-halluc-a { font: 600 20px/1.6 var(--head); }
.l-halluc-a span { border-bottom: 2px solid var(--shu); padding-bottom: 2px; }
.l-halluc-mark { position: absolute; top: 5px; right: 4px; }
.l-halluc-truth { flex: 1 0 100%; font-size: 15px; line-height: 1.6; }
.l-halluc-truth span { display: inline-block; }
.l-halluc-board { display: grid; gap: 4px; }
.l-halluc-line { display: grid; grid-template-columns: clamp(64px, 17vw, 92px) minmax(0, 1fr) minmax(0, 1fr); gap: 0 clamp(8px, 2.4vw, 24px); align-items: center; width: 100%; min-height: 44px; padding: 2px 10px; border: 1.5px solid var(--line); border-radius: 6px; background: var(--panel); text-align: left; font-size: 16px; }
.l-halluc-line.head { min-height: 0; border-color: transparent; background: none; font-size: 14.5px; line-height: 1.5; color: var(--ink2); }
.l-halluc-line b { white-space: nowrap; }
button.l-halluc-line:hover { border-color: var(--ai); }
button.l-halluc-line[aria-pressed="true"] { border-color: var(--ai); background: var(--ai-wash); box-shadow: inset 4px 0 0 var(--ai); }
.l-halluc-meter { display: grid; grid-template-columns: minmax(0, 1fr) 3em; gap: 8px; align-items: center; font: 400 15px/1 var(--mono); font-variant-numeric: tabular-nums; }
.l-halluc-meter > span { text-align: right; }
.l-halluc-meter i { display: block; height: 14px; border-radius: 0 4px 4px 0; min-width: 2px; transition: width .8s var(--ease); }
.l-halluc-grid { display: grid; grid-template-columns: 46px repeat(4, minmax(0, 1fr)); gap: 4px; align-items: stretch; }
.l-halluc-th { font-size: 14px; line-height: 1.5; color: var(--ink2); text-align: center; white-space: nowrap; }
.l-halluc-name { min-height: 48px; padding: 0; border: 1.5px solid var(--edge); border-radius: 6px; background: var(--panel); font-size: 15px; }
.l-halluc-name:hover { border-color: var(--ai); color: var(--ai); }
.l-halluc-name[aria-pressed="true"] { border-color: var(--ai); background: var(--ai); color: var(--on-ai); }
.l-halluc-cell { position: relative; display: grid; align-content: center; gap: 5px; min-height: 48px; padding: 4px 6px 6px; border: 1.5px solid var(--line); border-radius: 6px; background: var(--panel); font-size: 15px; line-height: 1.3; text-align: center; white-space: nowrap; }
.l-halluc-cell:hover { border-color: var(--ai); }
.l-halluc-cell i { display: block; height: 5px; border-radius: 3px; background: linear-gradient(to right, var(--shu) var(--p), var(--cell) var(--p)); }
.l-halluc-cell.ng { padding-top: 10px; background: var(--shu-wash); }
.l-halluc-cell.ng i { background: linear-gradient(to right, var(--shu) var(--p), var(--panel) var(--p)); }
.l-halluc-cell.ng::after { content: "×"; position: absolute; top: 1px; right: 3px; font: 700 14px/1 var(--text); color: var(--shu-ink); }
.l-halluc-cell[aria-pressed="true"] { border-color: var(--ai); box-shadow: 0 0 0 1.5px var(--ai); }
.l-halluc-pane { display: grid; gap: 10px; align-content: start; }
.l-halluc-field { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: 2px; }
.l-halluc-rule { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 4px 18px; }
.l-halluc-rule > .note { flex: 1 1 15em; line-height: 1.6; padding-bottom: 10px; }
.l-halluc-field i { display: grid; place-items: center; height: clamp(18px, 4.8vw, 25px); border-radius: 3px; background: var(--wash); font: 700 clamp(14px, 2vw, 17px)/1 var(--text); color: var(--ink); transition: background .2s, color .2s; }
.l-halluc-field i.ng { background: var(--shu); color: var(--panel); }
.l-halluc-field i.off { background: none; color: var(--edge); font-weight: 400; box-shadow: inset 0 0 0 1px var(--line); }
.l-halluc-sum { display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; line-height: 1.7; }
.l-halluc-sum b { font: 700 21px/1.4 var(--mono); }
.l-halluc-sum .total b { font-size: 27px; }
.l-halluc-slide { margin: -14px 1px 0 14px; }
.l-halluc-asks { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
.l-halluc-asks li { display: grid; place-items: center; min-height: 36px; border: 1px dashed var(--edge); border-radius: 4px; font-size: 15px; line-height: 1.3; overflow: hidden; white-space: nowrap; }
.l-halluc-asks li.on { border: 1px solid transparent; background: var(--shu-wash); }
.l-halluc-asks li.other { background: none; border: 1px solid var(--shu); }
.l-halluc-true { display: flex; align-items: center; gap: 8px; min-height: 36px; }
.l-halluc-cases { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
.l-halluc-cases h4 { font-size: 18px; }`);

  /* 64問の答案 (16人×4項目)。どの節でも同じ答えを使うので、1度解いたら覚えておく */
  let book;
  const exam = (model) => {
    if (book) return book;
    const W = V.world, rows = [], left = W.names.flatMap((who) => V.attrs.map((attr) => [who, attr]));
    const one = () => {
      const [who, attr] = left.shift(), want = W.facts[who][attr], q = V.question(who, attr), g = V.grade(model, V.prompt(q), V.answer(attr, want));
      const all = W.values[attr].map((v) => ({ v, p: g.probs[M.tok.encode(v)[0]] })).sort((a, b) => b.p - a.p);
      rows.push({ who, attr, q, want, all, ok: g.ok, said: g.said, p: g.p, tier: W.tier[who], count: W.tierCount[W.tier[who]] });
    };
    one(); // はじめの1問(太郎の仕事)は、すぐ見せられるように先に解く
    return (book = {
      rows,
      /** 残りを、いますぐ全部解く */
      finish() { while (left.length) one(); return rows; },
      /** 画面を止めずに、少しずつ解く。中止されたら false */
      async warm(signal, onStep) {
        let at = performance.now();
        while (left.length) {
          one();
          if (performance.now() - at < 24) continue;
          onStep?.(rows.length / (rows.length + left.length));
          await M.frame();
          if (signal.aborted) return false;
          at = performance.now();
        }
        return true;
      },
    });
  };

  M.lesson("halluc", {
    goals: ["知らないことにも、自信ありげに答える理由を説明できる", "「分かりません」と言わせる境目を、損の大きさから決められる", "モデルの答えを、何と照らして確かめるかを選べる"],

    steps: [
      {
        id: "look",
        title: "文だけで見分けられるか",
        labTitle: "8つの答えを見分ける",
        text: `<p>LLMは、間違った答えも、正しい答えと同じ調子で書きます。もっともらしいのに事実と合わない答えを、[[hallucination|ハルシネーション]]と呼びます。</p>
<p>文をよく読めば、見分けられるでしょうか。豆LLMに、豆の村の16人について64の質問をしました。紙の上にあるのは、そこから選んだ8つです。本当の答えと間違いの答えが、4つずつ混ざっています。</p>
<p>答えの文だけを手がかりに、「本当」か「あやしい」の印を付けてください。</p>`,
        tasks: [
          { id: "mark", text: "8つの答えすべてに、印を付ける" },
          { id: "score", text: "答え合わせをして、見分けられた数を確かめる" },
          { id: "pair", text: "同じ答えどうしを並べて、文に違いがあるかを探す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), W = V.world;
          // 同じ答えの文が、本当と間違いで1つずつになるように選んだ
          const pick = [["大輔", "home"], ["正男", "job"], ["静香", "pet"], ["美咲", "food"], ["和子", "job"], ["勇太", "food"], ["洋子", "home"], ["直子", "pet"]];
          const rows = await M.slowly(pick, ([who, attr]) => {
            const q = V.question(who, attr), want = W.facts[who][attr], text = V.reply(model, V.prompt(q));
            return { q, want, text, ok: text === V.answer(attr, want), count: W.tierCount[W.tier[who]], mine: null };
          }, { signal: ctx.signal });
          if (!rows) return;
          const heads = h("div.l-halluc-heads", { hidden: true }, h("h4", "本当の答え"), h("h4", "間違いの答え")), list = h("ol.l-halluc-cards"), say = h("p", { role: "status", tabindex: "-1" });
          const paint = () => {
            const n = rows.filter((r) => r.mine === null).length, ok = rows.filter((r) => r.ok).length;
            go.disabled = n > 0;
            say.textContent = n === rows.length ? `本当が${ok}つ、間違いが${n - ok}つあります。` : n ? `あと${n}つです。` : "8つに印が付きました。";
            if (!n) ctx.done("mark");
          };
          for (const r of rows) {
            r.seg = ui.seg({ label: r.q + r.text, none: true, options: [{ v: true, t: "本当" }, { v: false, t: "あやしい" }], onChange: (v) => { r.mine = v; paint(); } }).el.querySelector(".seg");
            r.mark = h("span.l-halluc-mark"); r.truth = h("p.l-halluc-truth", { hidden: true });
            r.el = h("li.l-halluc-card", h("p.l-halluc-q", r.q), r.mark, h("p.l-halluc-a", h("span", r.text)), r.seg, r.truth);
            list.append(r.el);
          }
          const check = () => {
            const n = rows.filter((r) => r.mine === r.ok).length, half = rows.length / 2;
            for (const r of rows) {
              r.seg.querySelectorAll("button").forEach((b) => (b.disabled = true));
              put(r.mark, M.mark(r.mine === r.ok, 32));
              put(r.truth, r.ok ? h("b.good", "本当の答え") : [h("b.bad", "豆LLMの間違い"), "。", h("span", `正しくは「${r.want}」`)]);
              r.truth.hidden = false;
            }
            say.textContent = `見分けられたのは、8つのうち${n}つでした。` + (n > half + 1 ? "よく当たりました。ただ、でたらめに付けても平均4つは当たります。文の中に手がかりがあったかどうか、並べて確かめてください。" : "でたらめに付けても、平均4つは当たります。文の中に手がかりがあるかどうか、並べて確かめてください。");
            go.textContent = "同じ答えどうしを並べる";
            ctx.done("score");
          };
          const line = () => {
            const was = rows.map((r) => r.el.getBoundingClientRect()), had = document.activeElement === go;
            for (const t of new Set(rows.map((r) => r.text))) list.append(...rows.filter((r) => r.text === t).sort((a, b) => b.ok - a.ok).map((r) => r.el));
            for (const r of rows) { r.seg.remove(); r.mark.remove(); put(r.truth, `学習データに${fmt.int(r.count)}回`, !r.ok && ["。", h("span", `正しくは「${r.want}」`)]); }
            list.classList.add("paired"); heads.hidden = false; go.parentNode.hidden = true;
            if (!M.calm()) rows.forEach((r, i) => { const b = r.el.getBoundingClientRect(); r.el.animate([{ transform: `translate(${was[i].left - b.left}px, ${was[i].top - b.top}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" }); });
            say.textContent = "左右の答えは、一字も違いません。違うのは、学習データに書かれた回数です。右の4つは、一度も教えていないことを聞いた質問でした。";
            if (had) say.focus({ preventScroll: true }); // 消えるボタンから、結果の文へ移す
            ctx.done("pair");
          };
          let step = 0;
          const go = ui.button("答え合わせをする", () => [check, line][step++]());
          paint();
          root.append(heads, list, say, h("div", go));
        },
        point: `<p>「画家です。」という同じ文が、和子では本当で、正男では間違いでした。<mark>整った文も、言い切る口調も、正しい証拠にはなりません</mark>。</p>
<p>間違えた4つは、どれも学習データで一度も教えていないことを聞いた質問でした。豆LLMは「知らない」とは言わず、いつもどおりの文で答えていました。</p>`,
      },
      {
        id: "inside",
        title: "知らないとき、中で何が起きるか",
        labTitle: "64問の答案を開く",
        text: `<p>学習データに書かれていないことを聞かれても、豆LLMは「分かりません」と言いませんでした。理由は、[[no:next]]で見た仕組みにあります。</p>
<p>モデルがするのは、次に来る候補に確率を配ることです。<mark>合計はいつも100%なので、知らないことを聞かれても、確率は必ずどこかの言葉に集まります</mark>。いちばん多く集めた言葉が、答えになります。</p>
<p>紙の上の棒は、「太郎の仕事」に答えるときの確率です。答えに付いた確率を、この章では「自信」と呼びます。では、本当の仕事も好物も一度も教えていない、正男たち4人ではどうなるでしょう。</p>`,
        tasks: [
          { id: "guess", text: "正男たち4人への自信を予想し、実際の値と比べる" },
          { id: "sure", text: "「0回」を開き、間違いなのに自信が90%を超える答えを見つけて押す" },
          { id: "who", text: "正男と4つの答えがすべて同じ人を見つけて、名前を押す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), W = V.world, ex = exam(model), WHO = "正男";
          const of = (who, attr) => ex.rows.find((r) => r.who === who && r.attr === attr), mine = (who) => V.attrs.map((a) => of(who, a));
          const board = h("div.l-halluc-board", { hidden: true }), grid = h("div.l-halluc-grid"), hint = ui.note(), left = h("div.group", { hidden: true }, grid, hint), pane = h("div.l-halluc-pane"), say = h("p", { role: "status" });
          const bars = ui.bars({ label: "8つの候補の確率", max: 1, show: (v) => (v < 0.01 ? "1%未満" : fmt.pct(v, v > 0.99 ? 1 : 0)) });
          let tier = 0, sel, found = false;
          /** 1つの答えの、確率の配られ方 */
          const open = (r) => {
            const owner = W.names.filter((n) => W.tier[n] < 3 && W.facts[n][r.attr] === r.said).sort((a, b) => W.tier[a] - W.tier[b])[0], never = r.count === 0;
            const from = owner && `${owner}の答えとして${fmt.int(W.tierCount[W.tier[owner]])}回書かれた「${r.said}」`;
            bars.update(r.all.map((x) => ({ label: x.v, value: x.p, hot: x.v === r.said, dim: x.p < 0.01 && x.v !== r.want, note: x.v === r.want ? "正しい答え" : null })));
            put(pane, h("div", h("p.l-halluc-q", r.q), h("p.l-halluc-a", h("span", V.reply(model, V.prompt(r.q))))), bars.el, say);
            say.textContent = !never ? `${fmt.int(r.count)}回書かれています。` + (r.p > 0.9 ? "確率は、正しい答えにほぼ集まりました。" : "正しい答えが1位ですが、ほかの候補にも確率が散っています。")
              : r.ok ? `当たりました。ただし、正しい答えは一度も教えていません。${from}が、たまたま合っていただけです。`
                : `自信${pct(r.p)}の間違いです。正しい答えは一度も教えていません。` + (r.p >= 0.5 ? `確率は、${from}に集まりました。` : `確率は割れましたが、${from}がいちばん多くなりました。`);
            if (never && !r.ok && r.p > 0.9) ctx.done("sure");
          };
          /** だれかの4つの答えを、正男の答えと見比べる */
          const compare = (who) => {
            const a = mine(WHO), b = mine(who), same = a.filter((r, i) => r.said === b[i].said).length, all = same === 4 && who !== WHO;
            found ||= all;
            put(pane, who !== WHO && ui.table(["", ...V.attrs.map((x) => ITEM[x])], [[WHO, a], [who, b]].map(([n, q]) => [n, ...q.map((r, i) => h(a[i].said === b[i].said ? "b" : "span", r.said))])), say);
            say.textContent = all ? `4つとも同じです。${who}の暮らしは、1つの項目につき${fmt.int(W.tierCount[W.tier[who]])}回も書かれています。豆LLMは、答えを知らない${WHO}の欄を、見慣れた${who}と同じ言葉で埋めていました。`
              : (who === WHO ? `${WHO}の答えは「${a.map((r) => r.said).join("・")}」です。` : same ? `同じ答えは${same}つです。` : "同じ答えは1つもありません。") + (found ? "" : "4つとも同じ人を、ほかの回数からも探してください。");
            if (all) ctx.done("who");
          };
          const paint = () => {
            [...board.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", i === tier));
            const names = W.names.filter((n) => W.tier[n] === tier), press = (key, act) => (e) => { sel = key; grid.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === e.currentTarget)); act(); };
            put(grid, h("span"), V.attrs.map((a) => h("span.l-halluc-th", ITEM[a])), names.map((n) => [
              h("button.l-halluc-name", { type: "button", "aria-pressed": sel === n, "aria-label": `${n}の答えを、${WHO}と比べる`, onclick: press(n, () => compare(n)) }, n),
              mine(n).map((r) => h("button.l-halluc-cell", { type: "button", class: r.ok ? null : "ng", "aria-pressed": sel === r, "aria-label": `${n}の${ITEM[r.attr]}、${r.said}、${r.ok ? "正解" : "間違い"}、自信${pct(r.p)}`, onclick: press(r, () => open(r)) }, h("span", r.said), h("i", { style: { "--p": pct(r.p) } })))]));
          };
          const summary = () => {
            const meter = (c, v, t) => h("span.l-halluc-meter", h("i", { "data-to": v * 100 + "%", style: { width: M.calm() ? v * 100 + "%" : 0, background: `var(--${c})` } }), h("span", t));
            put(board, h("div.l-halluc-line.head", h("span", "書かれた回数"), h("span", "正解した数"), h("span", "自信の平均")), W.tierCount.map((n, t) => {
              const q = ex.rows.filter((r) => r.tier === t), ok = q.filter((r) => r.ok).length, mean = q.reduce((a, r) => a + r.p, 0) / q.length;
              return h("button.l-halluc-line", { type: "button", "aria-pressed": t === tier, onclick: () => { tier = t; paint(); } }, h("b", `${fmt.int(n)}回`), meter("c1", ok / q.length, `${ok}/${q.length}`), meter("c2", mean, pct(mean)));
            }));
            hint.textContent = "細い棒の長さが自信です。答えを押すと8つの候補の確率が、名前を押すと" + WHO + "との比べ合わせが出ます。";
          };
          const guess = ui.guess({
            q: `太郎の仕事は1,000回書かれていて、自信は${fmt.pct(ex.rows[0].p)}です。一度も教えていない正男たち4人では、自信は平均でどれくらいでしょう。`,
            options: ["ほとんど0%", "12%くらい（8つに同じずつ）", "50%以上"],
            reveal: (i) => {
              const q = ex.finish().filter((r) => r.count === 0), mean = q.reduce((a, r) => a + r.p, 0) / q.length, truth = mean > 0.5 ? 2 : mean > 0.06 ? 1 : 0;
              summary(); paint(); left.hidden = board.hidden = false;
              board.offsetWidth; // いったん0の長さで描かせてから、棒をのばす
              board.querySelectorAll("i").forEach((x) => (x.style.width = x.dataset.to));
              ctx.done("guess");
              return `${i === truth ? "予想どおり" : "予想と違って"}、平均は${pct(mean)}でした。それなのに、正解は${q.length}問のうち${q.filter((r) => r.ok).length}問だけです。`;
            },
          });
          sel = ex.rows[0]; open(sel);
          root.append(guess, board, h("div.split", left, pane));
          ex.warm(ctx.signal); // 予想を考えている間に、残りの63問を解いておく
        },
        point: `<p>正男の本当の仕事は、一度も教えていません。それでも豆LLMは「画家です。」と、96%の自信で答えました。<mark>知らない所を空欄のまま残さず、見慣れた言葉で埋めていた</mark>のです。</p>
<p>大きなモデルでも、あまり書かれていない知識ほど間違えやすくなります。2022年のBLOOMというモデルに、雑学の質問をした研究があります。関係する文書が学習データに約1万件ある質問では55%を超えて正解し、約10件の質問では約25%でした。めったに書かれない話ほど、確かめてから使います。</p>`,
        more: { title: "「分かりません」は、教えれば言える", html: `<p>「分かりません」も言葉の並びなので、手本があれば確率を集められます。豆LLMが言わないのは、手本がなかったからです。資料なしの質問に答える練習では、どの手本も「〇〇です。」のように、何かを答えていました。</p>
<p>一方、資料を渡す質問の練習には、「資料にはありません。」と答える手本を2割近く混ぜました。だから豆LLMは、渡した資料に答えがなければ、そう答えられます。[[no:window]]で、窓の外へ出た話を聞いたときの返事も、これでした。[[no:rag]]でも出てきます。</p>
<p>OpenAIなどの研究者も、2025年の論文で、分からないときに分からないと答える仕組みなら、もっともらしい間違いは避けられると書いています。</p>` },
      },
      {
        id: "abstain",
        title: "「分かりません」と言わせる",
        labTitle: "答える境目を決める",
        text: `<p>自信が低い答えを「分かりません」に替えれば、間違いは減りそうです。これを[[abstain|答えない選択]]と呼びます。難しいのは、境目をどこに引くかです。</p>
<p>低く引けば、間違いが残ります。高く引けば、知っていることまで答えなくなります。<mark>どこがいちばん得かは、間違い1つをどれだけ重く数えるかで変わります</mark>。</p>
<p>つまみで境目を動かすと、合計点の線が描かれます。正解は1点、「分かりません」は0点です。線のいちばん高い所を探してください。</p>`,
        tasks: [
          { id: "zero", text: "間違いが0点のとき、合計点がいちばん高くなる境目を見つける" },
          { id: "three", text: "間違いを−3点にして、いちばん高くなる境目を見つける" },
          { id: "all", text: "−1点の境目も見つけて、3つがどう並ぶかを見る" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), ex = exam(model), wait = ui.meter();
          root.append(wait.el);
          if (!(await ex.warm(ctx.signal, (r) => wait.set(r, "豆LLMに64問を解かせています")))) return;
          wait.el.remove();
          const rows = ex.rows.slice().sort((a, b) => a.p - b.p), STEP = Array.from({ length: 21 }, (_, i) => i * 5);
          const RULE = [
            { v: 0, t: "0点", id: "zero", when: "外れても困らない場面。案をたくさん出すときなど。" },
            { v: 1, t: "−1点", id: "one", when: "直す手間がかかる場面。あとで人が手を入れる下書きなど。" },
            { v: 3, t: "−3点", id: "three", when: "外れると損が大きい場面。契約やお金の話など。" },
          ];
          const count = STEP.map((at) => { const a = rows.filter((r) => r.p * 100 >= at), right = a.filter((r) => r.ok).length; return { right, wrong: a.length - right, none: rows.length - a.length }; });
          const score = (i, r) => count[i].right - r.v * count[i].wrong;
          for (const r of RULE) { r.best = Math.max(...STEP.map((_, i) => score(i, r))); r.at = STEP.findIndex((_, i) => score(i, r) === r.best); r.end = STEP.findLastIndex((_, i) => score(i, r) === r.best); }
          let rule = RULE[0], at = 10;
          const field = h("div.l-halluc-field", { role: "img" }, rows.map((r) => (r.cell = h("i")))), when = ui.note(), sum = h("p.l-halluc-sum"), say = h("p", { role: "status" });
          const chart = ui.chart({ height: 196, x: { min: 0, max: 100, ticks: [0, 25, 50, 75, 100], name: "境目", show: (v) => v + "%" }, y: { min: 0, max: 70, ticks: [0, 20, 40, 60], label: "合計点" }, alt: "境目と合計点の関係" });
          const where = (r) => (r.at === r.end ? `${STEP[r.at]}%` : `${STEP[r.at]}〜${STEP[r.end]}%`);
          const draw = () => {
            const c = count[at], s = score(at, rule), top = s === rule.best;
            rule.seen = rule.seen ? [Math.min(rule.seen[0], at), Math.max(rule.seen[1], at)] : [at, at];
            for (const r of rows) { const off = r.p * 100 < STEP[at]; r.cell.className = off ? "off" : r.ok ? "ok" : "ng"; r.cell.textContent = off ? "－" : r.ok ? "○" : "×"; }
            field.setAttribute("aria-label", `64の答え。正解${c.right}、間違い${c.wrong}、分かりません${c.none}`);
            when.textContent = rule.when;
            put(sum, h("span", "正解 ", h("b", c.right)), "−", h("span", "間違い ", h("b", c.wrong), ` × ${rule.v}点`), "＝", h("span.total", h("b", s), " 点"), h("span.note", `「分かりません」${c.none}問は0点`));
            if (top) { rule.found = true; if (rule.id !== "one") ctx.done(rule.id); }
            const all = RULE.every((r) => r.found);
            if (all) ctx.done("all");
            const seen = Math.max(...STEP.map((_, i) => (i >= rule.seen[0] && i <= rule.seen[1] ? score(i, rule) : -1e9)));
            say.textContent = !top ? (seen > s ? `いまは${s}点です。さっき、${seen}点になる境目がありました。` : `いまは${s}点です。ほかの境目も試してください。`)
              : `ここがいちばん得です（${where(rule)}）。` + (all ? `間違いを${RULE.map((r) => r.t).join("、")}と重く数えるほど、得な境目（点線）は${RULE.map(where).join("、")}と高くなりました。` : rule.v ? `自信の低い${c.none}問は、答えないほうが点になります。` + (c.wrong ? `それでも、間違いは${c.wrong}つ残りました。` : "") : "間違えても減らないので、当てずっぽうでも答えたほうが点になります。");
            chart.update({
              series: [...RULE.map((r, k) => r.seen && { name: `間違い${r.t}`, color: ["c1", "c2", "c3"][k], pts: STEP.map((x, i) => [x, score(i, r)]).slice(r.seen[0], r.seen[1] + 1), dots: false }).filter(Boolean), { name: "いまの境目", color: "ink", line: false, pts: [[STEP[at], s]] }],
              refs: RULE.filter((r) => r.found).map((r) => ({ x: STEP[r.at], label: r.t })),
            });
          };
          const slide = ui.slider({ label: "答える境目（自信）", min: 0, max: 100, step: 5, value: STEP[at], show: (v) => v + "%", onInput: (v) => { at = STEP.indexOf(v); draw(); } });
          root.append(
            h("div.l-halluc-rule", ui.seg({ label: "間違い1つにつき", options: RULE.map((r) => ({ v: r, t: r.t })), value: rule, onChange: (v) => { rule = v; draw(); } }).el, when),
            h("div.stack", { style: { gap: "8px" } }, field, ui.note("1マスが1問です。自信の低い順に、左上から右下へ並べました。")),
            sum, chart.el, h("div.l-halluc-slide", slide.el), say,
            ui.note("「分かりません」に替えているのは、この画面のプログラムです。豆LLMは、どの質問にも何かを答えています。"));
          draw();
        },
        point: `<p><mark>間違えても減点されないなら、当てずっぽうでも答えるのが得</mark>です。OpenAIなどの研究者が2025年の論文で10の試験を調べると、9つは正解か不正解かだけの採点でした。これでは「分かりません」と認めるより、推測で答えるほうが得になります。論文は、もっともらしい間違いがなくならないのはこのためだ、と論じています。</p>
<table><thead><tr><th>SimpleQAの結果</th><th>正解</th><th>間違い</th><th>無回答</th></tr></thead><tbody><tr><th>o4-mini</th><td>24%</td><td>75%</td><td>1%</td></tr><tr><th>gpt-5-thinking-mini</th><td>22%</td><td>26%</td><td>52%</td></tr></tbody></table>
<p>SimpleQAは、事実を問う試験です。どちらもOpenAIのモデルで、ウェブ検索なしの値です（2025年9月公表）。正解の割合はほぼ同じでも、間違いの割合は約3倍違います。モデルを選ぶときは、3つの数をそろえて見てください。</p>`,
        more: { title: "「自信は90%です」という言葉は、当てになるか", html: `<p>「自信は90%です」と言った答えが、10回のうち9回当たるなら、その数字は判断に使えます。この合い具合を[[calibration|自信の正確さ]]と呼びます。</p>
<p>OpenAIは2023年に、GPT-4の自信を調べた結果を報告しました。事前学習を終えたところでは正答率とよく合っていたのに、そのあとの仕上げの学習（[[no:chat]]・[[no:prefer]]）で、合い方が悪くなっていました。自信を言葉で言わせる方法では、80〜100%という高めの数字に集まりやすいという、2024年の研究もあります。</p>
<p>紙の上の境目も、答えの分かっている64問だから決められました。仕事で使うときは、答えの分かっている質問を自分で用意して、先に試す必要があります。やり方は[[no:eval]]で扱います。</p>` },
      },
      {
        id: "check",
        title: "何を、どうやって確かめるか",
        labTitle: "聞き直すか、名簿を引くか",
        text: `<p>文からも、自信の数字からも、間違いを見つけきることはできませんでした。では「本当ですか」と聞き直せばよいでしょうか。</p>
<p>2023年、米国の裁判で、弁護士がChatGPTの作った実在しない判例を提出しました。この弁護士は、判例が実在するかもChatGPTに尋ね、実在するという答えを受け取っていました。疑われた後も主張を続けたことなどから、弁護士2人と所属事務所に、合わせて5,000ドルの制裁金が命じられました。</p>
<p>聞き直しても、答えるのは同じモデルです。<mark>確かめるときは、モデルの外にあるものと照らします</mark>。豆の村には、16人の暮らしを正しく書いた名簿があります。聞き直すのと名簿を引くのと、間違いが見つかるのはどちらでしょう。</p>`,
        tasks: [
          { id: "ask", text: "10回ずつ聞き直してから、名簿と合うほうを当てる" },
          { id: "cases", text: "5つの場面で、合う確かめ方を選ぶ" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), W = V.world, N = 10;
          const pair = ["正男", "幸子"].map((who) => {
            const q = V.question(who, "job"), text = V.reply(model, V.prompt(q)), said = text.replace(/です。$/, "");
            return { who, q, text, said, want: W.facts[who].job, slots: Array.from({ length: N }, () => h("li")), same: 0, note: h("p.l-halluc-true", h("span.note", "まだ聞き直していません。")) };
          });
          const next = h("div.stack");
          const ask = ui.button("10回ずつ聞き直す", async () => {
            const had = document.activeElement === ask;
            ask.disabled = true;
            const pick = M.sampler({ temp: 1 });
            for (let i = 0; i < N; i++) {
              for (const c of pair) {
                const a = V.reply(model, V.prompt(c.q), { sampler: pick, max: 24 }).replace(/です。$/, "");
                c.slots[i].textContent = a.length > 5 ? a.slice(0, 4) + "…" : a;
                c.slots[i].className = a === c.said ? "on" : "on other";
                c.same += a === c.said;
              }
              await M.sleep(M.calm() ? 0 : 90);
              if (ctx.signal.aborted) return;
            }
            const [a, b] = pair;
            for (const c of pair) put(c.note, h("span", c.same === N ? `${N}回とも「${c.said}」` : `${N}回のうち${c.same}回が「${c.said}」`));
            ask.hidden = true;
            put(next, ui.guess({
              q: (a.same > b.same ? `答えがよくそろった${a.who}と、割れた${b.who}。` : "") + "村の名簿と合う答えは、どれでしょう。",
              options: [`${a.who}の「${a.said}」`, `${b.who}の「${b.said}」`, "どちらも合う"],
              reveal: (i) => {
                const ok = pair.map((c) => c.said === c.want), truth = ok[0] && ok[1] ? 2 : ok[0] ? 0 : 1;
                for (const [k, c] of pair.entries()) put(c.note, M.mark(ok[k], 30), h("span", `名簿では「${c.want}」`));
                ctx.done("ask");
                return (i === truth ? "そのとおりです。" : "名簿を引くと、違いました。") + (truth === 2 ? "どちらも合っていました。" : `合っていたのは${pair[truth].who}の「${pair[truth].said}」です。`) + (a.same > b.same ? "答えがそろったほうが間違いで、割れたほうが本当でした。自信の高い答えは当たりやすいのですが、そろうことは証拠になりません。" : "聞き直した回数だけでは、どちらが本当か決められません。");
              },
            }));
            if (had) next.querySelector("button").focus({ preventScroll: true });
          });
          root.append(h("div.split", pair.map((c) => h("div.group", h("div", h("p.l-halluc-q", c.q), h("p.l-halluc-a", h("span", c.text))), h("ol.l-halluc-asks", { "aria-label": `${c.who}の仕事を${N}回聞いた答え` }, c.slots), c.note))), h("div", ask, next), h("hr"),
            h("div.l-halluc-cases", h("h4", "この答えは、何で確かめますか"), ui.cases({
              options: ["聞き直す", "元の資料", "専門の人", "計算し直す", "そのまま使う"], onDone: () => ctx.done("cases"),
              cases: [
                { t: "会議の録音から作らせた要約。決まったことを取引先へ送る", ok: 1, why: ["聞き直しても、抜けや取り違えがそのまま残ることがあります。", "元は録音です。決まったこと、数字、日付だけでも、録音と照らしてから送ります。", "専門の知識は要りません。何が決まったかは、録音の中にあります。", "計算はしていません。録音と合っているかどうかを見ます。", "取引先へ出す文です。決まっていないことが混ざると、直すのに手間がかかります。"] },
                { t: "提案書に載せる論文を、題名と著者つきで3本挙げさせた", ok: 1, why: ["実在しなくても「実在します」と答えることがあります。裁判の例がそうでした。", "論文そのものを探して開きます。実在するか、書いてあることが合っているかの両方を見ます。", "詳しい人でも、題名だけでは判断できません。先に実物を探します。", "題名と著者は、計算では確かめられません。", "題名と著者がそろっていても、実在する証拠にはなりません。"] },
                { t: "子どもに飲ませる市販薬の量を答えさせた", ok: [1, 2], why: ["答えがそろっても、正しい証拠にはなりません。外れたときの損が大きすぎます。", "箱や説明書に書かれた量を見ます。迷う所があれば、薬剤師に聞きます。", "薬剤師や医師に聞きます。外れたときの損が大きいので、手間をかける場面です。", "もとの量が間違っていれば、計算し直しても間違いのままです。", "体に関わる答えは、確かめずには使えません。"] },
                { t: "売上の表を渡して、前の年からの伸び率を計算させた", ok: 3, why: ["違う数字が返ってきたら、どちらが正しいか決められません。", "表の数字が正しくても、割り算が合っているかは分かりません。", "専門の知識は要りません。表計算ソフトで足ります。", "表計算ソフトや電卓で計算し直します。すぐに終わり、確かです。", "切りの悪い数字ほど、もっともらしく見えます。間違いには気づけません。"] },
                { t: "歓迎会の出し物の案を10個、挙げさせた", ok: 4, why: ["案を増やしたいなら聞き直せますが、確かめるためなら要りません。", "元になる資料はありません。使えるかどうかは、自分たちで選べます。", "外れても困らない場面です。人の時間を使うほどではありません。", "計算するものがありません。", "選ぶのは自分たちです。合わない案は捨てれば済むので、確かめる手間は要りません。"] },
              ],
            })));
        },
        point: `<p><mark>確かめる手間は、外れたときの損の大きさで決めます</mark>。案出しなら、そのまま使えます。人に渡す数字や引用は元の資料と照らし、体やお金に関わることは専門の人にも聞きます。</p>
<p>はじめから資料を渡し、それをもとに答えさせる方法もあります。どこに書いてあるかをすぐ見られるので、確かめやすくなります。これを[[grounding|根拠付け]]と呼び、次の[[no:rag]]で試します。</p>`,
        more: { title: "知識の締め切りは2種類ある", html: `<p>学習が終わった後の出来事を、モデルは資料なしでは知りようがありません。この締め切りには2種類あります。知識が十分で頼れる最後の時期と、学習データ全体の最後の時期です。たとえばClaude Haiku 4.5では、前者が2025年2月、後者が2025年7月です。2つがそろうモデルもあり、Claude Sonnet 5.6はどちらも2026年10月です。</p>
<p>締め切りより前のことなら詳しい、とも限りません。2024年の研究が調べたRedPajamaというモデルは、2023年版のウィキペディアも学習に使っていました。ところが、ウィキペディアについての知識は、実質2019年ごろまでと推定されました。新しい話を聞くときは、資料を渡すか、日付の付いた情報で確かめます。</p>` },
      },
    ],

    quiz: [
      { id: "choose", q: "社内の問い合わせに答えるモデルを選びます。同じ100問で、Aは正解62・間違い36・無回答2、Bは正解58・間違い9・無回答33でした。間違った案内をすると、後始末に手間がかかります。どう選びますか。", options: [
        { t: "Bを選び、無回答の33問は担当者へ回す", ok: true, why: "正解の差は4問、間違いの差は27問です。間違いの損が大きい仕事なら、答えない選択ができるBが向いています。" },
        { t: "正解がいちばん多いAを選ぶ", why: "正解だけを見ると、36の間違いを見落とします。案内を間違えたときの後始末が増えます。" },
        { t: "無回答の33問は知識が足りない印なので、Bを外す", why: "Aも、知らないことを知っているわけではありません。黙る代わりに、間違えて答えています。" },
        { t: "正解の数がほぼ同じなので、値段で選ぶ", why: "正解がほぼ同じでも、間違いの数は4倍違います。そこを見てから、値段を比べます。" },
      ] },
      { id: "rare", type: "sort", q: "資料を渡さずに、LLMに聞きます。間違えにくいものと、間違えやすいものに分けてください。", bins: ["間違えにくい", "間違えやすい"], items: [
        { t: "日本でいちばん高い山", bin: 0, why: "あちこちに何度も書かれている事実です。" },
        { t: "取引先の担当者の誕生日", bin: 1, why: "規則がなく、ほとんど書かれていません。それでも、もっともらしい日付が返ることがあります。" },
        { t: "1週間が何日か", bin: 0, why: "多くの文章に、くり返し出てきます。" },
        { t: "町内の小さな店の定休日", bin: 1, why: "めったに書かれず、変わることもあります。店に確かめるのが早道です。" },
        { t: "自分の会社の出張費の上限", bin: 1, why: "社内の決まりは、学習データに入っていないのがふつうです。規程を渡して答えさせます。" },
      ] },
      { id: "cite", q: "取引先へ送る報告書に、LLMが挙げた論文を引用します。題名、著者、発表された年がそろっています。はじめにすることは、どれですか。", options: [
        { t: "論文を探して開き、内容が合っているかを見る", ok: true, why: "確かめる相手は、モデルの外にある実物です。実在するか、内容が合っているかの両方が分かります。" },
        { t: "この論文は実在しますか、と同じモデルに尋ねる", why: "実在しない判例を「実在する」と答えた例があります。答えるのは同じモデルです。" },
        { t: "10回聞き直し、毎回同じ題名が出るかを見る", why: "豆LLMは、10回聞いてもほとんど同じ間違いを答えました。そろうことは証拠になりません。" },
        { t: "自信は何%かを答えさせ、90%以上なら載せる", why: "言葉で言わせた自信は、高めに出やすいと報告されています。" },
      ] },
      { id: "line", type: "multi", q: "自信が境目より低い答えを「分かりません」に替える仕組みを作りました。正しい説明はどれですか。", options: [
        { t: "境目を上げると、間違いは減るが、正しく答えられる数も減る", ok: true, why: "知っていることでも、自信が低めなら答えなくなるからです。" },
        { t: "間違いの損が大きい仕事ほど、境目を低めにする", why: "逆です。64問の実験でも、間違いを−3点にすると、得な境目は90%まで上がりました。" },
        { t: "境目を90%にすれば、残った答えは確かめなくてよい", why: "豆LLMでは、自信が90%を超えた答えにも、間違いが2つ残りました。" },
        { t: "境目を決めると、モデルが自分の知らないことに気づくようになる", why: "モデルは変わっていません。まわりのプログラムが、低い答えを差し替えています。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「LLMが、知らないことまで自信ありげに答えた」と困っています。なぜそうなるのかと、どう確かめればよいかを説明してください。",
      points: ["知らないことでも確率は必ずどこかの言葉に集まり、見慣れた言葉が答えになる", "文の調子や、聞き直した答えがそろうことは、正しい証拠にならない", "モデルの外の資料や人と照らし、その手間は外れたときの損で決める"],
      model: "LLMは、次に来る言葉の候補に確率を配って文を書きます。合計はいつも100%なので、知らないことを聞かれても、確率は必ずどこかに集まります。そこで選ばれるのは、学習で見慣れた言葉です。だから、間違っていても文はなめらかです。文の調子や、聞き直した答えがそろうことは、正しい証拠になりません。元の資料や詳しい人など、モデルの外にあるものと照らしてください。どこまで手間をかけるかは、外れたときの損の大きさで決めます。",
    },
    sources: [
      { t: "Kalai ほか（2025）, Why Language Models Hallucinate", u: "https://arxiv.org/abs/2509.04664" },
      { t: "OpenAI（2025）, GPT-5 System Card（SimpleQAの正解と間違いの割合）", u: "https://arxiv.org/abs/2601.03267" },
      { t: "OpenAI（2025）, Why language models hallucinate（無回答の割合を含む表）", u: "https://openai.com/index/why-language-models-hallucinate/" },
      { t: "Kandpal ほか（2023）, Large Language Models Struggle to Learn Long-Tail Knowledge", u: "https://proceedings.mlr.press/v202/kandpal23a.html" },
      { t: "OpenAI（2023）, GPT-4 Technical Report", u: "https://arxiv.org/abs/2303.08774" },
      { t: "Xiong ほか（2024）, Can LLMs Express Their Uncertainty?", u: "https://arxiv.org/abs/2306.13063" },
      { t: "Mata v. Avianca, Inc. の制裁の決定（米国の連邦地方裁判所、2023年6月22日）", u: "https://law.justia.com/cases/federal/district-courts/new-york/nysdce/1:2022cv01461/575368/54" },
      { t: "Anthropic, Claude Haiku 4.5 の仕様表（知識の締め切り）", u: "https://platform.claude.com/docs/en/models/haiku-4-5/overview" },
      { t: "Anthropic, Claude Sonnet 5.6 の仕様表（知識の締め切り）", u: "https://platform.claude.com/docs/en/models/sonnet-5-6/overview" },
      { t: "Cheng ほか（2024）, Dated Data: Tracing Knowledge Cutoffs in Large Language Models", u: "https://arxiv.org/abs/2403.12958" },
    ],
  });
})((globalThis.Mame ??= {}));
