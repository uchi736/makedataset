/* reason: 考えてから答える */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  M.css("reason", `
.l-reason-see { scroll-margin: 88px 0 84px; }
.l-reason-ask { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
.l-reason-ask .field { width: 7.4em; flex: none; }
.l-reason-ask .field input { font: 700 22px/1.4 var(--mono); text-align: right; letter-spacing: .04em; }
.l-reason-ask > b { font: 400 26px/48px var(--mono); }
.l-reason-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 16px 28px; }
.l-reason-pane { display: flex; flex-direction: column; min-width: 0; }
.l-reason-pane + .l-reason-pane { border-left: 1px solid var(--line); padding-left: 28px; }
.l-reason-pane h4 { font-size: 18px; margin-bottom: 4px; }
.l-reason-work { flex: 1; display: flex; flex-direction: column; font: 400 18px/1.5 var(--mono); }
.l-reason-work > div { display: grid; grid-template-columns: 3.4em minmax(0, 1fr); gap: 10px; align-items: baseline; min-height: 33px; padding: 2px 0; }
.l-reason-work small { font: 400 15px/1.5 var(--text); color: var(--ink2); }
.l-reason-work .l-reason-gap { flex: 1; align-items: center; }
.l-reason-work .it { border-bottom: 2px solid var(--shu); padding-bottom: 1px; }
.l-reason-work .sep { color: var(--ink2); }
.l-reason-work .last { align-items: center; min-height: 58px; margin-top: auto; border-top: 1px solid var(--line); }
.l-reason-work .last > span { font: 700 26px/1.4 var(--mono); position: relative; justify-self: start; min-height: 1.4em; }
.l-reason-work .off { color: var(--shu-ink); text-decoration: underline wavy 2px var(--shu); text-underline-offset: 6px; text-decoration-skip-ink: none; border: 0; }
.l-reason-work .last .mark { position: absolute; left: calc(100% + 6px); top: 50%; transform: translateY(-50%); }
.l-reason-cost { display: grid; gap: 6px; }
.l-reason-cost li { display: grid; grid-template-columns: 5.4em minmax(0, 1fr) 3.2em; gap: 2px 12px; align-items: center; }
.l-reason-cost b { font: 700 19px/1.4 var(--mono); text-align: right; white-space: nowrap; }
.l-reason-ticks { display: flex; flex-wrap: wrap; gap: 3px 0; min-height: 18px; }
.l-reason-ticks i { flex: 0 0 calc(100% / 52); height: 18px; padding-right: 2px; background: var(--shu); background-clip: content-box; }
@media (max-width: 560px) {
  .l-reason-ask > b { line-height: 44px; }
  .l-reason-two { grid-template-columns: minmax(0, 1fr); }
  .l-reason-pane + .l-reason-pane { border-left: 0; padding-left: 0; }
  .l-reason-cost li { grid-template-columns: minmax(0, 1fr) auto; }
  .l-reason-cost .l-reason-ticks { grid-row: 2; grid-column: 1 / -1; }
}

.l-reason-rows { container-type: inline-size; display: grid; }
.l-reason-rows li { display: grid; grid-template-columns: 2.6em minmax(0, 1fr) minmax(0, 1fr); gap: 4px 22px; align-items: center; padding: 9px 0; border-top: 1px solid var(--line); min-height: 66px; }
.l-reason-rows .l-reason-cols { min-height: 0; padding: 0 0 6px; border: 0; font: 600 17px/1.4 var(--head); }
.l-reason-rows li > .btn { grid-column: 2 / -1; justify-self: start; }
.l-reason-dots { display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 2.5px; }
.l-reason-dots i { aspect-ratio: 1; border-radius: 50%; background: var(--cell); box-shadow: inset 0 0 0 1px var(--line); }
.l-reason-dots i.ok { background: var(--shu); box-shadow: none; }
.l-reason-dots i.ng { background: var(--panel); box-shadow: inset 0 0 0 1.5px var(--edge); }
.l-reason-cap { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 10px; font-size: 14.5px; line-height: 1.5; color: var(--ink2); margin-top: 3px; }
.l-reason-cap b { font: 700 18px/1.5 var(--mono); color: var(--ink); margin: 0 1px 0 4px; }
@container (max-width: 520px) { .l-reason-rows li { grid-template-columns: 2.3em minmax(0, 1fr) minmax(0, 1fr); column-gap: 14px; } .l-reason-dots { grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; } }

.l-reason-steps { display: grid; gap: 2px; font: 400 19px/1.5 var(--mono); }
.l-reason-steps > div { display: grid; grid-template-columns: 3em minmax(4.4em, max-content) auto; justify-content: start; gap: 10px; align-items: center; min-height: 52px; border-radius: 4px; }
.l-reason-steps small { font: 400 15px/1.5 var(--text); color: var(--ink2); }
.l-reason-steps .exp { text-align: right; }
.l-reason-edit { display: inline-flex; align-items: center; gap: 4px; }
.l-reason-edit button { width: 44px; height: 44px; border: 1.5px solid var(--edge); border-radius: 6px; background: var(--panel); font: 700 20px/1 var(--mono); color: var(--ai); }
.l-reason-edit button:hover:not(:disabled) { border-color: var(--ai); background: var(--ai-wash); }
.l-reason-edit button:disabled { opacity: .4; }
.l-reason-steps.locked button { visibility: hidden; }
.l-reason-edit output { min-width: 2.3em; text-align: center; font-weight: 700; }
.l-reason-edit output span { border-bottom: 3px solid var(--shu); padding: 0 3px 1px; }
.l-reason-edit output.me span { border-color: var(--ai); background: var(--ai-wash); }
.l-reason-steps .sum { border-top: 1.5px solid var(--edge); border-radius: 0; min-height: 60px; margin-top: 4px; grid-template-columns: 3em auto; }
.l-reason-steps .sum b { font-size: 28px; line-height: 1.4; padding: 0 2px; border-bottom: 3px solid var(--shu); }
.l-reason-steps .sum > span { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 16px; }
.l-reason-new { animation: l-reason-new 1.1s ease-out; }
@keyframes l-reason-new { from, 60% { background: var(--shu-wash); } }

.l-reason-box { display: grid; grid-template-columns: 176px minmax(0, 1fr); gap: 18px 28px; align-items: start; }
.l-reason-judge { display: grid; gap: 6px; }
.l-reason-judge > p { font: 700 23px/1.4 var(--mono); margin-bottom: 6px; }
.l-reason-judge > div { display: grid; grid-template-columns: auto 42px; justify-content: start; align-items: center; gap: 0 10px; min-height: 66px; align-content: start; }
.l-reason-judge small { grid-column: 1 / -1; font-size: 15px; line-height: 1.5; color: var(--ink2); }
.l-reason-judge strong { font: 700 25px/1.6 var(--mono); }
.l-reason-judge span { line-height: 0; }
.l-reason-votes { display: grid; gap: 4px; align-content: start; min-height: 224px; }
.l-reason-votes li { display: grid; grid-template-columns: 5.6em minmax(0, 1fr); gap: 10px; align-items: center; min-height: 34px; }
.l-reason-votes .ans { font: 700 18px/1.4 var(--mono); justify-self: start; padding: 1px 8px; border: 2.5px solid transparent; border-radius: 99px; }
.l-reason-votes .right .ans { border-color: var(--shu); }
.l-reason-votes .slips { display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }
.l-reason-votes .slips i { width: 12px; height: 20px; border-radius: 2px; background: var(--shu); opacity: .82; }
.l-reason-votes .slips i.first { opacity: 1; box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--ink); margin-inline: 4px; }
.l-reason-votes .slips i.none { background: none; border: 1.5px dashed var(--edge); }
.l-reason-votes .slips b { font: 400 15.5px/1.4 var(--mono); margin-left: 8px; }
.l-reason-votes .rest .ans { font: 400 15px/1.5 var(--text); color: var(--ink2); }
.l-reason-votes .rest i { background: var(--muted); }
@media (max-width: 560px) {
  .l-reason-box { grid-template-columns: minmax(0, 1fr); }
  .l-reason-judge { grid-template-columns: 1fr 1fr; }
  .l-reason-judge > p { grid-column: 1 / -1; margin: 0; }
}

.l-reason-plan { display: grid; }
.l-reason-plan li { display: grid; grid-template-columns: 6em auto minmax(0, 1fr) 8.6em; gap: 6px 18px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line); }
.l-reason-plan li:first-child { border-top: 0; }
.l-reason-plan .l-reason-dots { grid-template-columns: repeat(10, 13px); gap: 3px; }
.l-reason-plan .n { font: 400 15.5px/1.5 var(--mono); text-align: right; white-space: nowrap; min-height: 1.5em; }
@media (max-width: 760px) { .l-reason-plan li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px 10px; } }
`);

  const PLACE = ["一", "十", "百", "千", "万", "十万"], place = (i) => PLACE[i] + "の位";
  const bring = (el) => el.scrollIntoView({ block: "nearest", behavior: M.calm() ? "auto" : "smooth" });
  const sum = (a) => a.reduce((x, y) => x + y, 0), mean = (a) => sum(a) / a.length;
  const times = (v) => (v < 9.95 ? fmt.fixed(v, 1).replace(/\.0$/, "") : fmt.num(v, 0));
  /** 1つの答案。mid = 途中の式の並び / end = 最後の答え (まだなら null) */
  const read = (text, think) => { const [mid, end] = think ? text.split("→") : ["", text]; return { mid: mid ? mid.split("、").filter(Boolean) : [], end: end == null ? null : end.replace("。", "") }; };
  /** 右端でそろえて比べ、違っている位の番号を上の位から返す (0 = 一の位) */
  const wrongAt = (got, want) => { const g = [...String(got)].reverse(), w = [...String(want)].reverse(), out = []; for (let i = Math.max(g.length, w.length) - 1; i >= 0; i--) if (g[i] !== w[i]) out.push(i); return out; };
  /** 点の並び。1つが1問 */
  const dots = (n) => {
    const el = h("div.l-reason-dots", { role: "img" }, Array.from({ length: n }, () => h("i")));
    return { el, set(oks) { [...el.children].forEach((x, i) => (x.className = oks[i] == null ? "" : oks[i] ? "ok" : "ng")); el.setAttribute("aria-label", `${oks.length}問中${oks.filter(Boolean).length}問が正解`); } };
  };

  M.lesson("reason", {
    goals: ["途中を書かせると正解が増える理由を説明できる", "途中を書きかえると答えも変わることを確かめる", "どの仕事に考えさせるかを、費用と合わせて判断できる"],

    steps: [
      {
        id: "two",
        title: "同じモデルに、2通りで解かせる",
        labTitle: "足し算を解かせる",
        text: `<p>モデルは、一片を書くたびに1回の計算をします。その計算の量は、問いがやさしくても難しくても同じです。では、1回では解ききれない問いを、どう解かせればよいのでしょうか。</p>
<p>足し算だけを一から学んだ、小さな本物のモデルで試します。作りは豆LLMと同じですが、別のモデルです。答えだけを書くやり方と、途中の計算も書くやり方を、両方とも覚えています。</p>
<p>答えの前に途中の考えを書かせる方法を、[[cot|思考の連鎖]]と呼びます。<mark>重みは1つも変えず、書き方だけを変えて</mark>、正解の数を比べてみましょう。</p>`,
        tasks: [
          { id: "one", text: "「2通りで解かせる」を押して、書いた片の数を見比べる" },
          { id: "fifty", text: "5桁の足し算50問で、正解の数を予想して確かめる" },
          { id: "where", text: "答えだけの正解が急に減るのは、何桁からかを見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state;
          let a = 48271, b = 35964, turn = 0;

          /* 1問を、2通りで書かせる */
          const pane = (title, think) => {
            const work = h("div.l-reason-work"), ticks = h("span.l-reason-ticks", { "aria-hidden": "true" }), n = h("b");
            const line = (name, body, cls) => h("div", { class: cls }, h("small", name), h("span", body));
            return { think, el: h("section.l-reason-pane", h("h4", title), work), cost: h("li", h("span", title), ticks, n), show(text, over) {
              const { mid, end } = read(text, think), right = C.steps(a, b), off = over ? wrongAt(end ?? "", a + b) : [], rows = think ? Math.max(right.length, mid.length) : 0;
              put(work, line("問い", [`${a}+${b}`, h("b", think ? "→" : "=")]),
                Array.from({ length: rows }, (_, i) => line(i < 6 ? place(i) : "", mid[i] && [h("span", { class: over && mid[i] !== right[i] ? "off" : "it" }, mid[i]), h("span.sep", i < mid.length - 1 ? "、" : end != null ? "→" : "")])),
                !think && h("div.l-reason-gap", h("small"), h("small", "途中は書かずに、すぐ答えへ")),
                line("答え", [[...(end ?? "")].map((c, i, all) => h("span", { class: off.includes(all.length - 1 - i) ? "off" : "it" }, c)), over && h("span.sep", "。"), over && M.mark(!off.length, 44)], "last"));
              const len = [...text].length;
              n.textContent = len + "片";
              while (ticks.childElementCount > len) ticks.lastChild.remove();
              while (ticks.childElementCount < len) ticks.append(h("i"));
            } };
          };
          const panes = [pane("答えだけ", false), pane("途中も書く", true)], say = h("p", { "aria-live": "polite" });
          const blank = () => { turn++; panes.forEach((p) => p.show("", false)); say.textContent = "同じ重みのモデルが、「答えだけ」と「途中も書く」の2通りで、一片ずつ書いていきます。"; };
          const judge = (text, think) => { const { mid, end } = read(text, think); return { ok: end === String(a + b), n: [...text].length, off: wrongAt(end ?? "", a + b), step: mid.findIndex((x, i) => x !== C.steps(a, b)[i]) }; };
          const verdict = (A, B) => {
            const miss = A.off.length < 4 ? A.off.map(place).join("と") + "が違います" : "間違いです";
            return (A.ok && B.ok ? (a + b < 2000 ? "どちらも正解です。短い足し算なら、答えだけでも合います。" : "どちらも正解です。")
              : B.ok ? `答えだけのほうは、${miss}。途中も書いたほうは正解です。`
              : (A.ok ? "今回は、答えだけのほうが正解です。" : "どちらも間違えました。") + (B.step >= 0 ? `途中も書いたほうは、${place(B.step)}の式で間違えています。` : "途中の式は合っていますが、最後に書き写すところで間違えました。") + (/(\d)\1\1/.test(`${a} ${b}`) || String(a).length !== String(b).length ? "このモデルは、桁数の違う組や、同じ数字が並ぶ組が苦手です。" : ""))
              + `書いた片は${A.n}片と${B.n}片で、約${times(B.n / A.n)}倍の量です。`;
          };
          const solve = async () => {
            blank();
            const me = turn, runs = panes.map((p) => ({ p, text: "", over: false, it: model.generate([0, ...C.encode(C.ask(a, b, p.think))], { max: 64, stop: 1 }) }));
            say.textContent = "書いています。";
            while (runs.some((r) => !r.over)) {
              for (const r of runs) {
                if (r.over) continue;
                const { value, done } = r.it.next();
                if (done || value.id === 1) r.over = true; else r.text += C.vocab[value.id];
                r.p.show(r.text, r.over);
              }
              if (!M.calm()) await M.sleep(62);
              if (ctx.signal.aborted || me !== turn) return;
            }
            say.textContent = verdict(...runs.map((r) => judge(r.text, r.p.think)));
            ctx.done("one");
          };
          const go = ui.button("2通りで解かせる", solve);
          const num = (t) => { const v = t.normalize("NFKC").trim(); return /^\d{1,5}$/.test(v) ? +v : null; };
          const typed = () => {
            const v = boxes.map((x) => num(x.value));
            go.disabled = v.includes(null);
            if (!go.disabled) { [a, b] = v; blank(); } else say.textContent = "どちらの欄にも、5桁までの数を入れてください。";
          };
          const boxes = [a, b].map((v, i) => { const x = ui.text({ label: ["足される数", "足す数"][i], value: String(v), max: 5, onInput: typed }); x.input.inputMode = "numeric"; return x; });
          const other = ui.button("別の問題", () => { [a, b] = C.problems(Math.random, 3 + Math.floor(Math.random() * 3), 1)[0]; boxes[0].set(String(a)); boxes[1].set(String(b)); go.disabled = false; solve(); }, { kind: "sub" });

          /* 桁数ごとに50問 */
          const N = 50, SEED = 500, kept = (st.kept ??= {}), rows = {}, told = h("p", { "aria-live": "polite", tabindex: "-1" }), good = (d, k) => kept[d].filter((r) => r[k].ok).length;
          const list = h("ol.l-reason-rows.l-reason-see", { hidden: true }, h("li.l-reason-cols", h("span"), h("span", "答えだけ"), h("span", "途中も書く")), [1, 2, 3, 4, 5].map((d) => {
            const cells = [0, 1].map(() => { const dot = dots(N), n = h("b"), len = h("span"); return { dot, n, len, el: h("div", dot.el, h("p.l-reason-cap", h("span", "正解", n, "問"), len)) }; });
            const btn = ui.button("50問解かせる", () => run(d), { kind: "sub" });
            rows[d] = { open: () => { if (!btn.isConnected) return; const had = document.activeElement === btn; btn.replaceWith(...cells.map((c) => c.el)); if (had) (list.querySelector("button") ?? told).focus({ preventScroll: true }); }, paint: (out) => cells.forEach((c, k) => { c.dot.set(out.map((r) => r[k].ok)); c.n.textContent = out.filter((r) => r[k].ok).length; c.len.textContent = `1問に約${Math.round(mean(out.map((r) => r[k].n)))}片`; }) };
            return h("li", h("span", d + "桁"), btn);
          }));
          const sumUp = () => {
            const had = [2, 3, 4, 5].filter((d) => kept[d] && kept[d - 1]), drop = had.find((d) => good(d - 1, 0) >= N * 0.9 && good(d, 0) <= good(d - 1, 0) - N / 5); // ほとんど合っていた桁の、すぐ次で落ちた所
            if (!drop) { told.textContent = "ほかの桁数も解かせて、答えだけの正解がどこで急に減るかを探してください。"; return; }
            const low = Math.min(...Object.keys(kept).map((d) => good(d, 1))), cost = mean(kept[5].map((r) => r[1].n)) / mean(kept[5].map((r) => r[0].n));
            told.textContent = `答えだけの正解は、${drop - 1}桁の${good(drop - 1, 0)}問から、${drop}桁で${good(drop, 0)}問に減りました。途中も書けば、試した桁数ではどれも${low}問以上です。その代わり、5桁では約${times(cost)}倍の量を書いています。`;
            ctx.done("where");
          };
          const run = async (d) => {
            rows[d].open();
            const out = kept[d] ?? (await M.slowly(C.problems(M.rng(SEED + d), d, N), ([x, y]) => [false, true].map((think) => { const r = C.solve(model, x, y, { think }); return { ok: r.ok, n: r.n }; }), { signal: ctx.signal, onStep: (_, got) => rows[d].paint(got) }));
            if (!out) return false;
            kept[d] = out; rows[d].paint(out); sumUp();
            return true;
          };
          const ask = ui.guess({
            q: "学習で一度も見せていない5桁の足し算を、50問解かせます。正解は何問ずつになるでしょう。",
            options: ["どちらも40問以上", "答えだけは半分くらい", "答えだけは、ほとんど合わない"],
            reveal: (i) => {
              const out = h("span", "解かせています。");
              list.hidden = false;
              run(5).then((ok) => {
                if (!ok) return;
                const [x, y] = [good(5, 0), good(5, 1)];
                out.textContent = ((x >= 40 ? 0 : x >= 15 ? 1 : 2) === i ? "予想どおりです。" : "") + `答えだけの正解は${x}問、途中も書いたほうは${y}問でした。`;
                st.asked = true; ctx.done("fifty"); bring(list);
              });
              return out;
            },
          });
          root.append(h("div.l-reason-ask", boxes[0].el, h("b", { "aria-hidden": "true" }, "+"), boxes[1].el, other), h("div", go), h("div.l-reason-two", panes.map((p) => p.el)),
            h("div.group", h("h4", "書いた片の数"), h("ul.l-reason-cost", panes.map((p) => p.cost))), say,
            ui.note("赤い棒1本が、一片です。モデルには、問いの後ろに「=」があれば答えだけ、「→」があれば途中から書くように教えてあります。"), h("hr"), ask, list, told);
          blank();
          if (st.asked) { ask.remove(); list.hidden = false; Object.keys(kept).forEach((d) => { rows[d].open(); rows[d].paint(kept[d]); }); sumUp(); }
        },
        point: `<p>答えだけで合うのは、短い足し算だけでした。途中も書かせると、桁数が増えてもほとんど合います。<mark>同じ重みでも、書く量を増やすと、解ける問題が広がります</mark>。その代わり、書く片の数は何倍にもなり、時間と費用もその分かかります。</p>
<p>大きなモデルでも確かめられています。2022年の研究では、PaLM 540Bというモデルに、小学校の算数の文章題を解かせました。答えだけの例を8つ見せると正答率は17.9%、途中の考え方も書いた例なら56.9%でした。</p>`,
        more: { title: "「一歩ずつ考えて」と書けばよいのか", html: `<p>2022年の別の研究では、例を見せずに「一歩ずつ考えよう」と添えるだけで、正答率が大きく上がりました。当時のモデル（text-davinci-002）では、ある算数の問題集の正答率が、17.7%から78.7%になりました。ただし、常識を問う課題では伸びていません。効果が大きいのは、主に数学や論理の問題です。</p><p>考えてから答えるように訓練されたいまのモデルには、この一文は要りません。OpenAIの公式文書も、書く必要はないとしています。</p>` },
      },
      {
        id: "read",
        title: "書いた途中が、次の計算の材料になる",
        labTitle: "途中を書きかえる",
        text: `<p>答えだけを書くときは、どの位の数字も、1回の計算で決めなければなりません。足す数字の組を見つけ、下からのくり上がりも確かめる必要があります。途中を書くと、1回分の仕事は、1桁の足し算くらいに小さくなります。</p>
<p>もう1つ、大事な働きがあります。書いた途中は[[context|文脈]]に残るので、次の計算で読み返せます。<mark>途中の式は、人に見せる説明というより、モデルが次に使う材料です</mark>。</p>
<p>本当に読み返しているのでしょうか。モデルが書いた途中の数を、あなたが書きかえて、続きを書かせてみてください。</p>`,
        tasks: [
          { id: "guess", text: "途中の13を14に書きかえたときの答えを、予想して確かめる" },
          { id: "carry", text: "途中を書きかえて、次の段の「+1」が消えるところを見つける" },
          { id: "chain", text: "「4827+5172」で1か所だけ書きかえ、答えを10000にする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state, SETS = [[347, 586], [4827, 5172]];
          const board = h("div.l-reason-steps"), say = h("p", { "aria-live": "polite", style: { "min-height": "5.6em" } }), work = h("div.stack.l-reason-see", board, say), total = h("b"), was = h("small");
          const parse = (text) => { const r = read(text, true); return { rows: r.mid.map((x) => { const [exp, v] = x.split("="); return { exp, v: +v }; }), end: r.end }; };
          const carried = (r) => r.exp.split("+").length > 2;
          let a, b, now, own, base, lines;
          const paint = (old, at) => {
            const flash = (el, on) => { el.classList.remove("l-reason-new"); if (on) { void el.offsetWidth; el.classList.add("l-reason-new"); } };
            now.rows.forEach((r, i) => {
              const l = lines[i];
              l.exp.textContent = r.exp + "="; l.v.textContent = r.v; l.out.className = r.v === own[i] ? "" : "me";
              l.less.disabled = r.v <= 0; l.more.disabled = r.v >= 19;
              flash(l.el, old && i > at && (old.rows[i].exp !== r.exp || old.rows[i].v !== r.v));
            });
            total.textContent = now.end; was.textContent = now.end === base ? "" : `もとは${base}`;
            flash(total.parentNode, old && old.end !== now.end);
          };
          const load = (k) => {
            [a, b] = SETS[k]; now = parse(C.solve(model, a, b, { think: true }).text); own = now.rows.map((r) => r.v); base = now.end;
            lines = now.rows.map((_, i) => {
              const exp = h("span.exp"), v = h("span"), out = h("output", v), step = (d) => h("button", { type: "button", "aria-label": `${place(i)}の途中を1${d < 0 ? "減らす" : "増やす"}`, onclick: () => edit(i, now.rows[i].v + d) }, d < 0 ? "−" : "+"), less = step(-1), more = step(1);
              return { exp, v, out, less, more, el: h("div", h("small", place(i)), exp, h("span.l-reason-edit", less, out, more)) };
            });
            put(board, lines.map((l) => l.el), h("div.sum", h("small", "答え"), h("span", total, was)));
            paint();
            say.textContent = !st.asked ? `モデルが「${a}+${b}」を、下の位から順に計算して書いたところです。` : a === 4827 ? "どの段も9で、くり上がりはありません。1か所だけ書きかえて、答えを10000にできるでしょうか。" : "数の左右の「−」と「+」で書きかえられます。その段から下は、モデルが続きを書き直します。";
          };
          /** i段目の和を v に書きかえ、続きをモデルに書かせる */
          const edit = (i, v) => {
            const old = { rows: now.rows.map((r) => ({ ...r })), end: now.end }, n = own.length, last = i === n - 1;
            const given = now.rows.slice(0, i + 1).map((r, k) => `${r.exp}=${k === i ? v : r.v}`).join("、") + (last ? "→" : "、"), rest = C.solve(model, a, b, { think: true, given }).text, next = parse(given + rest);
            if (next.rows.length !== n || !/^\d+$/.test(next.end ?? "")) { say.textContent = `モデルの続きは「${rest}」で、書き方が崩れました。学習で見たことのない途中だったためです。`; return; }
            now = next; for (let k = i + 1; k < n; k++) own[k] = now.rows[k].v;
            paint(old, i);
            const mine = now.rows.filter((r, k) => r.v !== own[k]).length, flip = !last && carried(old.rows[i + 1]) !== carried(now.rows[i + 1]);
            const trust = String(+now.rows.map((r, k) => (k === n - 1 ? r.v : r.v % 10)).reverse().join("")), sound = now.end === trust && now.rows.every((r, k) => k <= i || sum(r.exp.split("+").map(Number)) === r.v);
            if (!mine) say.textContent = `モデルが書いた途中に戻りました。答えも${now.end}に戻っています。`;
            else if (now.end === "10000" && a === 4827 && mine === 1) { say.textContent = `${place(i)}を10にしただけで、「+1」が上の位まで次々に伝わり、答えが9999から10000に変わりました。どの段も、直前に書いた段を読んでから書かれているためです。`; ctx.done("chain"); }
            else say.textContent = `${place(i)}を${v}にすると、` + (flip ? `次の段の「+1」が${carried(now.rows[i + 1]) ? "付き" : "消え"}、` : "") + `答えは${now.end}になりました。` + (!sound ? "この続きには、計算の間違いもあります。見慣れない途中を入れると、読み違えることがあるためです。" : now.end === base ? "もとの答えと同じです。" : `正しい答えは${a + b}です。モデルは、書いてある数のまま先へ進みました。`);
            if (flip && !carried(now.rows[i + 1])) ctx.done("carry");
          };
          const pick = ui.seg({ label: "問題", options: SETS.map(([x, y], v) => ({ v, t: `${x}+${y}` })), onChange: load }), tools = h("div.stack", { hidden: true }, pick.el, h("div", ui.button("もとに戻す", () => load(pick.value), { kind: "sub" })), ui.note("赤い下線はモデルが書いた数、青い下線はあなたが書いた数です。"));
          const open = () => { board.classList.remove("locked"); tools.hidden = false; };
          const ask = ui.guess({
            q: "「7+6=13」の13を、14に書きかえます。続きを書かせると、答えはどうなるでしょう。",
            options: ["間違いを直して、933のまま", "14を信じて、934になる", "でたらめな数になる"],
            reveal: (i) => {
              edit(0, 14); st.asked = true; open(); ctx.done("guess"); requestAnimationFrame(() => bring(work));
              const hit = now.end === "934" ? 1 : now.end === "933" ? 0 : 2;
              say.textContent = "ここからは、自分で書きかえられます。数の左右の「−」と「+」を押してください。その段から下は、モデルが続きを書き直します。";
              return (hit === i ? "そのとおりです。" : "") + `答えは${now.end}になりました。モデルは「7+6」を計算し直さず、書いてある14の「4」を、答えの一の位に使いました。`;
            },
          });
          root.append(h("div.split", work, h("div.stack", ask, tools)));
          board.classList.add("locked");
          if (st.asked) { ask.remove(); open(); }
          load(0);
        },
        point: `<p>モデルは、書きかえられた数をそのまま材料にして先へ進みました。<mark>途中が正しければ答えも合いやすく、途中を1つ間違えると、その間違いが答えまで届きます</mark>。途中を書かせたら、答えだけでなく途中も点検します。どこで間違えたかが分かるのも、途中を書かせる利点です。</p>
<p>ただし、このモデルは計算の手順をそのまま書くように育ててあります。大きなモデルが書く「考え」が、答えを出した本当の理由と一致するとは限りません。</p>`,
        more: { title: "画面に出る「考え」は、本当の理由なのか", html: `<p>2023年の実験では、「答えは（A）だと思うけれど」のような一言を問題文に添えて、わざと誤った答えに誘導しました。モデルは誘導には触れずに、誤った答えをもっともらしく説明しました。誘導した問題での正答率は、GPT-3.5では59.6%から23.3%に下がっています。</p><p>2025年のAnthropicの研究では、答えの手がかりをこっそり渡しました。モデルは手がかりを使って答えても、考えの文章ではそれに触れないことが多くありました。触れた割合は、平均でClaude 3.7 Sonnetが25%、DeepSeek R1が39%です。</p><p>考えの文章は、点検の手がかりになります。けれども、それだけを答えの根拠にはできません。もとの考えではなく、要約だけを表示する製品もあります。</p>` },
      },
      {
        id: "vote",
        title: "何度も解いて、多数決",
        labTitle: "15回解かせて、票を数える",
        text: `<p>計算の量を増やす方法は、もう1つあります。同じ問題を何度も解かせ、いちばん多い答えを採用する[[vote|多数決]]です。</p>
<p>毎回同じ書き方をしたのでは、票を集める意味がありません。そこで[[temperature|温度]]を上げて、書くたびに少しずつ違うようにします。この実験では、間違えやすい解き手をまねるために、わざと高くしてあります。</p>
<p><mark>正しい答えは1つでも、間違い方はいろいろあります</mark>。だから間違いの票は散らばり、正しい答えに票が集まりやすくなります。</p>`,
        tasks: [
          { id: "flip", text: "1回目は間違い、多数決では正解になる問題を見つける" },
          { id: "blind", text: "同じ問題を「答えだけ」でも解かせ、票の割れ方を比べる" },
          { id: "many", text: "30問をまとめて解かせ、回数と正解の増え方を見る" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("calc"), C = M.calc, K = 15, TEMP = 1.5, DIGITS = 5, N = 30, TIMES = [1, 3, 5, 9, 15];
          let think = true, seed = 33, seed2 = 77;
          const solved = new Map(); // いまの問題の、書き方ごとの15回の答え
          /** 答えごとに票をまとめ、多い順に並べる。同じ票数なら先に出たほうが上 */
          const count = (xs) => { const m = new Map(); xs.forEach((x, i) => { const v = m.get(x) ?? { x, n: 0, at: i }; v.n++; m.set(x, v); }); return [...m.values()].sort((p, q) => q.n - p.n || p.at - q.at); };
          const top = h("p"), votes = h("ol.l-reason-votes", { "aria-label": "答えごとの票" }), say = h("p", { "aria-live": "polite" });
          const cell = (label) => { const v = h("strong"), m = h("span"); return { el: h("div", h("small", label), v, m), set(x, ok) { v.textContent = x ?? "答えなし"; put(m, ok != null && M.mark(ok, 40)); } }; }, one = cell("1回目の答え"), all = cell("15回の多数決");
          const slip = (cls) => h("i", { class: cls });
          const paint = (xs, right) => {
            const c = count(xs), show = c.length > 6 ? c.slice(0, 5) : c, rest = c.slice(show.length);
            put(votes, show.map((v) => h("li", { class: v.x === right ? "right" : null }, h("span.ans", v.x ?? "答えなし"), h("span.slips", Array.from({ length: v.n }, (_, i) => slip(!v.at && !i ? "first" : null)), h("b", v.n + "票")))),
              rest.length > 0 && h("li.rest", h("span.ans", `ほか${rest.length}通り`), h("span.slips", Array.from({ length: sum(rest.map((v) => v.n)) }, () => slip()), h("b", sum(rest.map((v) => v.n)) + "票"))));
          };
          const setup = () => { const rng = M.rng(seed), [a, b] = C.problems(rng, DIGITS, 1)[0]; top.textContent = `${a}+${b}`; one.set("?"); all.set("?"); return { rng, a, b }; };
          /** 15回の答えを、票と判定にして出す。mode: その答えを書かせたときの書き方 */
          const tell = (xs, right, mode) => {
            const c = count(xs), won = c[0], ok = won.x === right, first = xs[0] === right, hit = c.find((v) => v.x === right)?.n ?? 0, tie = c.filter((v) => v.n === won.n).length;
            paint(xs, right); one.set(xs[0], first); all.set(won.x, ok);
            say.textContent = !ok && hit === won.n ? `15回の答えは${c.length}通りに割れました。いちばん多い${won.n}票の答えが${tie}つ並び、先に出た${won.x ?? "「答えなし」"}を採りました。正しい${right}も、その1つです。これだけ割れると、多数決では決められません。`
              : !mode ? `15回の答えは${c.length}通りに割れました。いちばん多い答えでも${won.n}票で、正しい${right}は${hit ? hit + "票だけ" : "1票もありません"}${hit ? "です" : ""}。` + (!ok ? "当てずっぽうの票は、集めても正しい答えに寄りません。" : tie > 1 ? "今回は当たりましたが、同じ票数の答えがほかにもあります。" : "今回は当たりましたが、票の差はわずかです。")
              : ok && !first ? `1回目は間違いでした。けれども、正しい答えに${won.n}票が集まり、多数決では正解しました。`
              : ok ? (c.length > 1 ? `1回目から正解でした。正しい答えに${won.n}票が集まり、残りは${c.length - 1}通りに散らばっています。` : "15票とも正しい答えでした。")
              : `多数決でも外れました。いちばん多い答えは${won.n}票、正しい${right}は${hit}票です。票が割れているときは、多数決の答えも当てになりません。`;
            if (!mode) ctx.done("blind"); else if (ok && !first) ctx.done("flip");
          };
          const label = () => (go.textContent = solved.has(think) ? "別の問題を15回解かせる" : solved.size ? "同じ問題を15回解かせる" : "15回解かせる");
          const run = async () => {
            if (solved.has(think)) { seed++; solved.clear(); }
            go.disabled = true;
            const mode = think, { rng, a, b } = setup(), sampler = M.sampler({ temp: TEMP, rng }), xs = [];
            say.textContent = "";
            for (let i = 0; i < K; i++) {
              xs.push(C.solve(model, a, b, { think: mode, sampler }).answer);
              paint(xs, a + b);
              if (!i) one.set(xs[0], xs[0] === a + b);
              await (M.calm() ? M.frame() : M.sleep(110));
              if (ctx.signal.aborted) return;
            }
            solved.set(mode, xs); tell(xs, a + b, mode);
            go.disabled = false;
            if (think !== mode) turn(); else label();
          };
          /** 書き方を切りかえたとき。同じ問題のまま、その書き方の票に替える */
          const turn = () => {
            if (go.disabled) return; // 解かせている途中なら、終わってから替える
            const { a, b } = setup(), xs = solved.get(think);
            if (xs) tell(xs, a + b, think);
            else { empty(); say.textContent = solved.size ? "同じ問題を、この書き方でも解かせてください。" : START; }
            label();
          };
          const START = "同じ5桁の足し算を15回解かせ、答えごとに票を積み上げます。", empty = () => put(votes, h("li", h("span.ans", "?"), h("span.slips", Array.from({ length: K }, () => slip("none")))));
          const go = ui.button("15回解かせる", run), way = ui.seg({ label: "書き方", options: [{ v: true, t: "途中も書く" }, { v: false, t: "答えだけ" }], onChange: (v) => { think = v; turn(); } });

          /* 30問を、回を重ねながら解かせる */
          const load = ui.meter(), told = h("p", { "aria-live": "polite" });
          const chart = ui.chart({ height: 260, x: { min: 0, max: 650, label: "1問に書いた片の数", name: "1問に", show: (v) => fmt.int(v) + "片" }, y: { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], label: "多数決の正答率", show: (v) => Math.round(v * 100) + "%" }, alt: "1問に書いた片の数と、多数決の正答率の図" });
          const show = h("div.stack.l-reason-see", { hidden: true }, load.el, chart.el, told);
          const batch = async () => {
            many.disabled = true; show.hidden = false; told.textContent = ""; load.el.hidden = false;
            const rng = M.rng(seed2++), ps = C.problems(rng, DIGITS, N), sampler = M.sampler({ temp: TEMP, rng }), got = [0, 1].map(() => ps.map(() => [])), jobs = [];
            for (let r = 0; r < K; r++) for (const k of [0, 1]) for (let i = 0; i < N; i++) jobs.push([k, i]);
            const rate = (k, t) => ({ x: mean(got[k].map((g) => sum(g.slice(0, t).map((r) => r.n)))), y: mean(got[k].map((g, i) => +(count(g.slice(0, t).map((r) => r.answer))[0].x === ps[i][0] + ps[i][1]))) });
            let drawn = -1;
            const draw = (len) => { const r = Math.floor(len / (2 * N)), ts = TIMES.filter((t) => t <= r); if (ts.length === drawn) return; drawn = ts.length; chart.update({ series: ["途中も書く", "答えだけ"].map((name, k) => ({ name, color: ["c1", "c2"][k], pts: ts.map((t) => { const p = rate(k, t); return [p.x, p.y, k && t < 15 ? "" : t + "回"]; }) })) }); };
            draw(0); bring(show);
            const out = await M.slowly(jobs, ([k, i]) => { const [a, b] = ps[i], r = C.solve(model, a, b, { think: !k, sampler }); got[k][i].push(r); }, { signal: ctx.signal, onStep: (r, o) => { load.set(r, `30問の${Math.min(K, Math.floor(o.length / (2 * N)) + 1)}回目を解かせています`); draw(o.length); } });
            if (!out) return;
            load.el.hidden = true;
            const pct = (k, t) => Math.round(rate(k, t).y * 100) + "%";
            told.textContent = `途中も書く解き方は、1回だけなら${pct(0, 1)}、5回の多数決で${pct(0, 5)}、15回で${pct(0, 15)}でした。書く量は、15回なら15倍です。答えだけのほうは、15回集めても${pct(1, 15)}です。`;
            ctx.done("many"); many.disabled = false; many.textContent = "別の30問で比べる"; bring(show);
          };
          const many = ui.button("30問で比べる", batch, { kind: "sub" });
          root.append(ui.row(way, go), h("div.l-reason-box", h("div.l-reason-judge", top, one.el, all.el), votes), say, ui.note("札1枚が1票です。枠つきの札は1回目の答え、赤い線で囲んだ数は正しい答えです。「答えなし」は、途中で書き方が崩れて、答えの数を読み取れなかった票です。1節ではいつも1位の一片を選ばせましたが、ここでは温度を1.5に上げています。"), h("hr"), h("div", many), show);
          turn();
        },
        point: `<p>1回では間違えることのある問題も、票を集めると正解が増えました。ただし、増え方には限りがあります。最初の30問では9回で87%になり、15回に増やしても変わりませんでした。それでも書く片の数は、回数の分だけ増え続けます。票が割れた問題ほど、答えはあやしいと見ておきます。</p>
<p>多数決が効くのは、1回でもそこそこ当たり、間違いが散らばるときです。<mark>当てずっぽうや、毎回同じ間違いは、何回集めても直りません</mark>。2022年の別の研究では、PaLM 540Bに算数の文章題を解かせました。正答率は、1通りだけなら56.5%、40通りの多数決なら74.4%でした。</p>`,
      },
      {
        id: "when",
        title: "どの問いに、考えさせるか",
        labTitle: "限られた量で、正解を増やす",
        text: `<p>答える前に長く考えるように訓練されたモデルを、[[reasoning|推論モデル]]と呼びます。この「推論」は、筋道を立てて考えることです。[[no:scale]]で見た「使うときの計算」とは、意味が違います。考える量を選べる製品もあります。では、いつも長く考えさせればよいのでしょうか。</p>
<p>2024年末の研究では、「2足す3は」という問いを、いろいろなモデルに出しました。長く考える型のモデルは、平均でふつうのモデルの約20倍のトークンを使い、答えは同じでした。やさしい問いに長く考えさせると、時間と費用の無駄が増えます。</p>
<p>そこで、<mark>考えさせる問いと、すぐ答えさせる問いを分けます</mark>。まず足し算のテストで分け方を試し、次に仕事の場面で選んでください。</p>`,
        tasks: [
          { id: "budget", text: "書く量を550片までに抑えて、40問のうち38問以上を正解させる" },
          { id: "cases", text: "仕事の5つの場面すべてで、合うほうを選ぶ" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("calc"), C = M.calc, LIMIT = 550, GOAL = 38;
          let turn = 0;
          const groups = [["1桁", 1, 20], ["3桁", 3, 10], ["5桁", 5, 10]].map(([t, d, n]) => ({ t, n, ps: C.problems(M.rng(60 + d), d, n), think: false, res: null, dot: dots(n), out: h("span.n") }));
          const parts = () => groups.map((g) => ({ label: `${g.t}の${g.n}問`, value: g.res ? sum(g.res.map((r) => r.n)) : 0 }));
          const used = ui.parts({ parts: parts(), show: (v) => fmt.int(v) + "片", share: false, label: "書いた片の数", refs: [{ value: LIMIT, label: `上限 ${LIMIT}片` }], max: 900 }), say = h("p", { "aria-live": "polite", style: { "min-height": "3.7em" } });
          const report = () => {
            const oks = groups.map((g) => g.res.filter((r) => r.ok).length), ok = sum(oks), n = sum(parts().map((p) => p.value)), weak = groups.filter((g, i) => oks[i] < g.n / 2).map((g) => g.t), waste = groups.filter((g) => g.think && g.t !== "5桁").map((g) => g.t);
            used.update({ parts: parts() });
            say.textContent = `40問中${ok}問が正解、書いたのは${fmt.int(n)}片です。` + (ok >= GOAL && n <= LIMIT ? "目標に届きました。やさしい問題はすぐ答えさせ、難しい問題だけに考えさせると、少ない量でほとんど正解できます。"
              : ok < GOAL ? (weak.length ? weak.join("と") + "が、ほとんど合っていません。" : "あと少しです。") + (groups.some((g) => g.think) ? "" : "書き方を切りかえると、その組を解き直します。") : `正解は足りていますが、上限を${fmt.int(n - LIMIT)}片こえています。答えだけでも合う問題は、どれでしょう。`) + (ok < GOAL && waste.length ? "考えさせる相手を選び直してみてください。" : "");
            if (ok >= GOAL && n <= LIMIT) ctx.done("budget");
          };
          /** 書き方を替えた組だけ解き直す */
          const solve = async () => {
            const me = ++turn;
            for (const g of groups.filter((x) => !x.res)) {
              g.out.textContent = ""; g.dot.set([]);
              const { think } = g, res = await M.slowly(g.ps, ([a, b]) => { const r = C.solve(model, a, b, { think }); return { ok: r.ok, n: r.n }; }, { signal: ctx.signal, onStep: (_, o) => me === turn && g.dot.set(o.map((r) => r.ok)) });
              if (!res || me !== turn) return;
              g.res = res; g.out.textContent = `${res.filter((r) => r.ok).length}/${g.n}問 ${sum(res.map((r) => r.n))}片`;
            }
            report();
          };
          const plan = h("ol.l-reason-plan", groups.map((g) => { const way = ui.seg({ options: [{ v: false, t: "答えだけ" }, { v: true, t: "途中も書く" }], onChange: (v) => { g.think = v; g.res = null; solve(); } }); way.el.querySelector(".seg").setAttribute("aria-label", `${g.t}の足し算の書き方`); return h("li", h("span", `${g.t}の${g.n}問`), way.el, g.dot.el, g.out); }));
          const cases = ui.cases({
            options: ["すぐ答えさせる", "考えてから答えさせる"],
            cases: [
              { t: "名簿の住所を、決まった書き方にそろえる", ok: 0, why: ["1件ごとに見れば済む書きかえです。考えさせても、得はほとんどありません。", "1件ごとに見れば済む書きかえです。時間と費用だけが増えます。"] },
              { t: "2通の契約書を突き合わせて、食い違う条項を探す", ok: 1, why: ["条項を1つずつ対応させて比べる仕事です。一度に答えさせると、見落としが出やすくなります。", "条項を1つずつ対応させ、比べた結果を次に使います。途中が残れば、人も点検できます。"] },
              { t: "取引先への、短い年末のあいさつ文を書く", ok: 0, why: ["段階のない仕事です。気に入らなければ、書き直させるほうが早く済みます。", "積み重ねる計算がないので、長く考えても違いは小さくなります。"] },
              { t: "5人の予定と会議室の空きから、条件をすべて満たす日時を選ぶ", ok: 1, why: ["条件がいくつもあり、1つずつ候補を絞る必要があります。すぐ答えさせると、条件を落としがちです。", "候補を絞った結果を、次の条件の確認に使います。途中を書かせる効果が大きい仕事です。"] },
              { t: "1日10万件届く問い合わせを、5つの種類に仕分ける", ok: 0, why: ["1件は短い判断で済みます。件数が多いので、考えた分の費用も10万件分かかります。迷った分だけを考えさせる手もあります。", "1件は短い判断で済みます。考えた分の費用と時間が、10万件分かかります。"] },
            ],
            onDone: () => ctx.done("cases"),
          });
          root.append(h("p", `足し算40問のテストです。桁数ごとに書き方を選び、${LIMIT}片までで${GOAL}問以上の正解を目指してください。`), plan, used.el, say, h("hr"), h("h4", "仕事の場面で選ぶ"), cases);
          solve();
        },
        point: `<p>考えさせる効果が大きいのは、計算や条件の突き合わせのように、段階がいくつもある問いです。1段で済む問いや、件数の多い仕事では、待ち時間と費用のほうが重くなります。<mark>迷ったら、実際の問いを何十問か選び、両方のやり方で、正解の数と片の数を測って決めます</mark>。</p>
<p>長く考えるほど良くなるとも限りません。考える長さを伸ばすと、正答率が下がる課題も見つかっています。</p>`,
        more: { title: "考える型のモデルは、どう育てるのか", html: `<p>OpenAIのo1（2024年）は、答える前に長く考えるように、強化学習で訓練されたモデルです。強化学習では、書いた結果に点数を付け、点の高い書き方を出やすくします。</p><p>DeepSeek-R1-Zero（2025年）は、人が書いた解き方の手本を見せる訓練をせずに育てました。点数にしたのは、最後の答えが合ったかと、決められた書式を守ったかの2つだけです。訓練が進むにつれて、考える文章は長くなりました。数学の試験AIME 2024の平均正答率も、15.6%から77.9%に上がりました（[[no:prefer]]と同じ結果。2026年1月の改訂版の値）。ただし、土台のモデルは、事前学習で解き方の文章を大量に読んでいます。</p>` },
      },
    ],

    quiz: [
      { id: "why", q: "途中を書かせると、足し算の正解が増えました。理由として正しいのはどれですか。", options: [
        { t: "1回分の仕事が小さくなり、途中を読み返せるから", ok: true, why: "書いた途中は文脈に残り、次の一片を決める材料になります。" },
        { t: "途中を書いているあいだに、重みが足し算向きに直るから", why: "使っているあいだ、重みは変わりません。変わったのは、書いた文字だけです。" },
        { t: "途中の式を、外の電卓で確かめているから", why: "計算しているのはモデルだけです。途中を書きかえると、間違った数のまま進みました。" },
        { t: "ていねいに書くと、一片あたりの計算の量が増えるから", why: "一片あたりの計算の量は同じです。増えるのは、書く片の数、つまり計算の回数です。" },
      ] },
      { id: "vote", type: "multi", q: "同じ問題を15回解かせて、多数決にします。1回だけのときより正解が増えると見込めるのは、どの場合ですか。", options: [
        { t: "1回で半分ほど当たり、間違いの答えは毎回違う", ok: true, why: "間違いの票は散らばり、正しい答えに票が集まります。4割ほどしか当たらなくても、間違いがばらばらなら、正しい答えが1位になります。" },
        { t: "1回で4割ほど当たり、残りはいつも同じ間違いの答えになる", why: "間違いのほうが票を集めます。15回の多数決で正解が選ばれるのは2割ほどで、1回だけのときより減ります。" },
        { t: "温度を0にしてあり、15回とも同じ書き方で同じ答えになる", why: "同じ答えに15票が入るだけです。書くたびに違いが出なければ、票を集める意味がありません。" },
        { t: "解き方が分からず、毎回でたらめな数を書く", why: "正しい答えに票が集まらないので、いちばん多い答えも当てになりません。" },
      ] },
      { id: "cost", type: "number", q: "問い合わせへの返事は、1件で平均50片です。考えてから答えさせると、返事の前に平均700片の考えを書きます。1件に書く片の数は、何倍になりますか。", answer: 15, unit: "倍", why: "考えと返事を合わせて750片になるので、50片の15倍です。費用と待ち時間は、おおむね書く片の数に合わせて増えます。" },
      { id: "work", type: "sort", q: "費用と時間も考えて、仕事を分けてください。", bins: ["すぐ答えさせる", "考えさせる"], items: [
        { t: "議事録の日付を「2026年4月1日」の形にそろえる", bin: 0, why: "1か所ずつの書きかえで、積み重ねる計算がありません。" },
        { t: "3社の見積もりを、数量・割引・送料の条件をそろえて比べる", bin: 1, why: "条件をそろえた結果を、次の比較に使います。段階の多い仕事です。" },
        { t: "1日5万件の感想を「よい」「悪い」に分ける", bin: 0, why: "1件は短い判断です。件数が多いので、考えた分の費用が大きくなります。" },
        { t: "不具合の記録をいくつも読み、原因の候補を順に絞る", bin: 1, why: "1つ調べた結果が、次に疑う所を決めます。途中が残ると、人も点検できます。" },
      ] },
    ],

    explain: {
      prompt: "「AIに途中も書かせると正解が増えるって、どうして？」と同僚に聞かれました。2〜3文で説明してください。",
      points: ["一片を書く1回の計算の量は決まっている", "途中を書くと、仕事が小さな計算に分かれる", "書いた途中を、次の計算の材料として読み返せる"],
      model: "LLMは一片を書くたびに1回計算しますが、1回の計算の量は決まっています。途中を書かせると、難しい問いが小さな計算に分かれ、書いた結果を読み返しながら進めるので、正解が増えます。その分だけ時間と費用がかかるので、段階の多い仕事に使います。",
    },

    sources: [
      { t: "Wei ほか（2022）, Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", u: "https://arxiv.org/abs/2201.11903" },
      { t: "Kojima ほか（2022）, Large Language Models are Zero-Shot Reasoners（一歩ずつ考えよう）", u: "https://arxiv.org/abs/2205.11916" },
      { t: "Sprague ほか（2024）, To CoT or not to CoT? Chain-of-thought helps mainly on math and symbolic reasoning（効果が大きいのは主に数学と論理）", u: "https://arxiv.org/abs/2409.12183" },
      { t: "OpenAI, Reasoning best practices（考える型のモデルへの頼み方）", u: "https://developers.openai.com/api/docs/guides/reasoning-best-practices" },
      { t: "Turpin ほか（2023）, Language Models Don't Always Say What They Think", u: "https://arxiv.org/abs/2305.04388" },
      { t: "Anthropic（2025）, Reasoning models don't always say what they think", u: "https://www.anthropic.com/research/reasoning-models-dont-say-think" },
      { t: "Wang ほか（2022）, Self-Consistency Improves Chain of Thought Reasoning in Language Models（ICLR 2023）", u: "https://arxiv.org/abs/2203.11171v4" },
      { t: "Chen ほか（2024）, Do NOT Think That Much for 2+3=? On the Overthinking of o1-Like LLMs", u: "https://arxiv.org/abs/2412.21187" },
      { t: "Gema ほか（2025）, Inverse Scaling in Test-Time Compute（長く考えると下がる課題）", u: "https://arxiv.org/abs/2507.14417" },
      { t: "OpenAI（2024）, OpenAI o1 System Card", u: "https://arxiv.org/abs/2412.16720" },
      { t: "DeepSeek-AI（2025）, DeepSeek-R1（改訂版）", u: "https://arxiv.org/abs/2501.12948v2" },
    ],
  });
})((globalThis.Mame ??= {}));
