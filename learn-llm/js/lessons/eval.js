/* eval: 測って選ぶ */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;
  const pct = (x) => fmt.pct(x, 0), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  /** 結果の見える所まで、画面を少しだけ動かす (もう見えていれば動かさない) */
  const look = async (el, block = "nearest") => { await M.frame(); el.scrollIntoView({ block, behavior: M.calm() ? "auto" : "smooth" }); };

  M.css("eval", `
.l-eval-see { scroll-margin: 88px 0 84px; }
.l-eval-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 16px; }
.l-eval-stamp { display: inline-block; padding: 2px 12px; border: 2px dashed var(--edge); border-radius: 5px; color: var(--ink2); font: 600 17px/1.55 var(--head); white-space: nowrap; }
.l-eval-stamp.maybe { border-style: solid; border-color: var(--ink2); color: var(--ink); }
.l-eval-stamp.yes { border: 2.5px solid var(--shu); color: var(--shu-ink); background: var(--shu-wash); animation: l-eval-press .3s var(--ease) both; }
@keyframes l-eval-press { from { transform: scale(1.3); opacity: 0; } }

.l-eval-eg { display: grid; grid-template-columns: minmax(0, 1fr) minmax(210px, 15em); gap: 12px 22px; align-items: center; }
.l-eval-doc { padding: 11px 15px; font-size: 16px; line-height: 1.8; }
.l-eval-doc .found { text-decoration: underline 3px var(--shu); text-underline-offset: 5px; }
.l-eval-doc p + p { margin-top: 4px; font-weight: 700; }
.l-eval-said li { display: grid; grid-template-columns: 5.4em minmax(0, 1fr) 30px; gap: 0 8px; align-items: center; min-height: 46px; padding: 4px 0; border-top: 1px solid var(--line); line-height: 1.45; }
.l-eval-said li:first-child { border-top: 0; }
.l-eval-who { white-space: nowrap; }
.l-eval-who::before { content: ""; display: inline-block; width: 12px; height: 12px; margin-right: 7px; border-radius: 3px; background: var(--c); vertical-align: -1px; }

.l-eval-plot { --d: 11px; display: grid; gap: 12px; padding-right: 14px; }
.l-eval-lane { display: grid; grid-template-columns: 5.6em minmax(0, 1fr); gap: 0 14px; align-items: end; }
.l-eval-lane > div:first-child { display: grid; line-height: 1.4; padding-bottom: 1px; }
.l-eval-lane strong { font: 700 25px/1.2 var(--mono); font-variant-numeric: tabular-nums; }
.l-eval-lane small { font-size: 14px; color: var(--ink2); white-space: nowrap; }
.l-eval-track { position: relative; height: calc(27px + 5 * var(--d)); border: solid var(--line); border-width: 0 1px 0 0; background: repeating-linear-gradient(to right, var(--line) 0 1px, transparent 1px 20%); }
.l-eval-track i { position: absolute; }
.l-eval-dot { width: var(--d); height: var(--d); margin-left: calc(var(--d) / -2); border-radius: 50%; background: var(--c); }
.l-eval-dot.new { animation: l-eval-drop .4s var(--ease) both; }
@keyframes l-eval-drop { from { transform: translateY(-26px); opacity: 0; } }
.l-eval-band { bottom: 3px; height: 17px; border-radius: 4px; background: color-mix(in srgb, var(--c) 30%, var(--panel)); transition: left .2s, width .2s; }
.l-eval-mark { bottom: 0; width: 5px; height: 23px; margin-left: -2.5px; border-radius: 2px; background: var(--c); transition: left .2s; }
.l-eval-true { bottom: 3.5px; width: 16px; height: 16px; margin-left: -8px; rotate: 45deg; border: 2px solid var(--panel); background: var(--ink); }
.l-eval-axis { position: relative; height: 20px; margin: -8px 0 0 calc(5.6em + 14px); }
.l-eval-axis span { position: absolute; transform: translateX(-50%); font: 400 13.5px/1.5 var(--mono); color: var(--ink2); white-space: nowrap; }
.l-eval-key { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 15px; line-height: 1.7; color: var(--ink2); }
.l-eval-key i { display: inline-block; margin-right: 7px; background: var(--ink2); }
.l-eval-key i.dot { width: 11px; height: 11px; border-radius: 50%; }
.l-eval-key i.band { width: 24px; height: 13px; border-radius: 3px; opacity: .35; vertical-align: -1px; }
.l-eval-key i.mark { width: 5px; height: 17px; border-radius: 2px; vertical-align: -3px; }
.l-eval-key i.true { width: 11px; height: 11px; rotate: 45deg; background: var(--ink); }

.l-eval-only { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 4px 12px; align-items: center; line-height: 1.6; }
.l-eval-only dd { display: flex; flex-wrap: wrap; gap: 3px; min-height: 26px; align-items: center; }
.l-eval-only i { width: 10px; height: 16px; border-radius: 2px; background: var(--c); }
.l-eval-only b { margin-left: 5px; font-family: var(--mono); }
.l-eval-say { min-height: 3.7em; }

.l-eval-point { margin-left: .35em; font: 700 25px/1.2 var(--mono); }
.l-eval-sheet { table-layout: fixed; font-size: 16px; }
.l-eval-sheet th:first-child { width: 3.2em; }
.l-eval-sheet thead th, .l-eval-sheet td { text-align: center; padding: 5px 2px; }
.l-eval-sheet tbody th { vertical-align: middle; padding: 5px 0; }
.l-eval-cell { --pad: 8px; display: grid; justify-items: center; align-content: center; width: 100%; min-height: 62px; padding: 3px 0; border: 1.5px solid transparent; border-radius: 5px; background: none; line-height: 1.5; transition: background .2s; }
.l-eval-cell span { position: relative; padding: 1px var(--pad); border: 2px solid transparent; border-radius: 99px; white-space: nowrap; }
.l-eval-cell .mark { position: absolute; left: calc(var(--pad) - 22px); top: -3px; }
.l-eval-cell small { font-size: 14px; line-height: 1.4; color: var(--ink2); text-align: center; white-space: nowrap; }
.l-eval-cell em { font-style: normal; }
.l-eval-cell.right span { border-color: var(--shu); font-weight: 700; }
.l-eval-cell.lit { background: var(--shu-wash); }
button.l-eval-cell { border-color: var(--edge); }
button.l-eval-cell:hover { border-color: var(--ai); background: var(--ai-wash); }
button.l-eval-cell[aria-pressed="true"] { border-color: var(--ai); box-shadow: inset 0 0 0 1.5px var(--ai); }
@media (max-width: 500px) {
  .l-eval-cell { --pad: 4px; }
  button.l-eval-cell { min-height: 78px; }
  .l-eval-cell em { display: block; }
  .l-eval-cell .mark { width: 18px; height: 18px; left: -14px; top: -1px; }
}

/* 紙の幅に合わせて並べ方を変える （画面が広くても、紙は狭いことがある） */
.l-eval-room { container-type: inline-size; }
.l-eval-bench { display: grid; gap: 20px 28px; grid-template: "a b" auto "r r" auto / minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
.l-eval-bench > .r { grid-area: r; }
.l-eval-verdict { padding: 14px 16px 10px; border: 1.5px solid var(--line); border-radius: 6px; }
.l-eval-verdict .bar { transition: opacity .2s; }
.l-eval-verdict h4 small { display: inline-block; margin-left: 1em; font: 400 15px/1.5 var(--text); color: var(--ink2); }
@container (max-width: 520px) {
  .l-eval-bench { grid-template: "a" auto "r" auto "b" auto / minmax(0, 1fr); }
  .l-eval-verdict .l-eval-say { min-height: 5.6em; }
}
@container (max-width: 380px) {
  .l-eval-verdict .l-eval-say { min-height: 7.4em; }
  .l-eval-verdict h4 small { display: block; margin-left: 0; }
}
.l-eval-tale { display: grid; gap: 6px; align-content: start; }
.l-eval-tale h4 { font-size: 18px; }
.l-eval-tale h4 small { margin-left: .6em; font: 400 15px var(--text); color: var(--ink2); }
.l-eval-idle { opacity: .4; }
.l-eval-text { line-height: 1.95; }
.l-eval-text span { padding: 2px 0; background: color-mix(in srgb, var(--shu) var(--w), transparent); }
.l-eval-text .mine { border-bottom: 2px solid var(--ai); }

.l-eval-tell { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 20px; min-height: 3.7em; }
.l-eval-tell p { flex: 1 1 300px; }
.l-eval-conds { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.l-eval-cond { min-height: 46px; padding: 5px 8px; border: 1.5px solid var(--edge); border-radius: 6px; background: var(--panel); font-size: 15.5px; line-height: 1.4; }
.l-eval-cond:hover { border-color: var(--ai); }
.l-eval-cond[aria-pressed="true"] { background: var(--ai); border-color: var(--ai); color: var(--on-ai); font-weight: 700; }
.l-eval-cands { display: grid; gap: 7px; }
.l-eval-cand, .l-eval-cols { display: grid; grid-template-columns: 4em 3em minmax(0, 1fr) 4em 4em 3.4em 36px; gap: 0 10px; align-items: center; padding: 4px 12px; }
.l-eval-cols { padding-block: 0; margin-bottom: -4px; }
.l-eval-cols span { font-size: 14px; line-height: 1.4; color: var(--ink2); }
.l-eval-cand { width: 100%; min-height: 50px; border: 1.5px solid var(--edge); border-radius: 6px; background: var(--panel); text-align: left; line-height: 1.4; transition: opacity .2s; }
.l-eval-cand:hover { border-color: var(--ai); }
.l-eval-cand[aria-pressed="true"] { border-color: var(--ai); box-shadow: inset 0 0 0 1.5px var(--ai); }
.l-eval-cand > b { font: 600 18px/1.4 var(--head); }
.l-eval-cand.cut { border-style: dashed; }
.l-eval-cand.cut > :not(.no, .tick) { opacity: .42; }
.l-eval-cand .no { justify-self: start; margin: 0 -7px; padding: 1px 7px; border-radius: 4px; background: var(--ai-wash); color: var(--ai); font-weight: 700; }
.l-eval-cand .tick { display: grid; height: 34px; }
.l-eval-mini { height: 25px; --c: var(--shu); }
@media (max-width: 560px) {
  .l-eval-eg { grid-template-columns: minmax(0, 1fr); }
  .l-eval-plot { --d: 9px; gap: 10px; }
  .l-eval-say { min-height: 5.6em; }
  .l-eval-lane { grid-template-columns: 4.6em minmax(0, 1fr); gap: 0 10px; }
  .l-eval-axis { margin-left: calc(4.6em + 10px); }
}
@container (max-width: 570px) {
  .l-eval-conds { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .l-eval-cand, .l-eval-cols { grid-template-columns: 3.4em repeat(3, minmax(0, 1fr)) 34px; gap: 4px 8px; padding: 7px 10px; }
  .l-eval-cols { padding-block: 0; }
  .l-eval-cols .track, .l-eval-cols .ok { display: none; }
  .l-eval-cand .ok { order: 1; }
  .l-eval-cand .l-eval-mini { order: 2; grid-column: 2 / -1; }
}
`);

  /* ------------------------------------------------ 1節: 試験の問題と、差の判定 */
  const SET = 20, EXAM = 200, WHO = ["もと", "候補ア", "候補イ"], COLOR = ["--c1", "--c2", "--c3"];
  // この教材を作るときに、別の2,000問 (種 2026、同じ作り方) を解かせて数えた正解の数。もと、4ビット、5ビットの順
  const TRUE = { n: 2000, ok: [1857, 1670, 1787] };
  /** 資料から1つを読み取る問題を作る (文脈に収まらなければ作り直す)。資料は9文。約5問に1問は答えの文がなく、7文 */
  const makeExam = (n, seed) => {
    const V = M.village, r = M.rng(seed), out = [];
    while (out.length < n) { const miss = r() < 0.2, q = V.grounded(r, { extra: miss ? 7 : 8, miss }); if (M.tok.encode(q.prompt).length < 120) out.push(q); }
    return out;
  };
  const LEVEL = [["まだ言えない", ""], ["差がありそう", "maybe"], ["差があると言える", "yes"]];

  /** 正答率の帯。目盛りは50〜100%。set(正解数, 問題数) で、いまの点と、本当の実力がありそうな範囲を示す */
  const AT = (p) => Math.min(1, Math.max(0, (p - 0.5) * 2)) * 100;
  const band = () => {
    const wide = h("i.l-eval-band"), at = h("i.l-eval-mark");
    return { els: [wide, at], set(k, n) { const [lo, hi] = M.wilson(k, n).map(AT); wide.style.left = lo + "%"; wide.style.width = hi - lo + "%"; at.style.left = AT(k / n) + "%"; } };
  };

  /* ------------------------------------------------ 3節: 審判に出す3組の話 (登場人物2人、いない人、場所、もの、したこと、料理) */
  const PAIRS = [["太郎", "花子", "健太", "川", "魚", "つりました", "焼きました"], ["花子", "健太", "太郎", "山", "きのこ", "とりました", "煮ました"], ["直子", "五郎", "大輔", "海", "貝", "ひろいました", "焼きました"]];
  const tale = ([a, b, c, place, thing, did, cook]) => {
    const say = (who) => `ある日、${a}は${place}へ行きました。${place}で${a}は${thing}を${did}。帰り道、${a}は${b}に会いました。${b}は道にまよっていました。${a}は${who}を家まで送りました。「ありがとう」と${b}は言いました。`;
    return { A: say(b), B: say(c), odd: c, pads: [`${a}は家に帰りました。`, `${a}は${thing}を${cook}。`, `${a}は${thing}をおいしく食べました。`, "夜になりました。", `${a}はぐっすり眠りました。`, "めでたし、めでたし。"] };
  };

  /* ------------------------------------------------ 4節: 架空の候補と、4つの依頼 */
  const CANDS = [{ id: "big", name: "大型", ok: 95, sec: 8, yen: 6 }, { id: "mid", name: "中型", ok: 91, sec: 2, yen: 1 }, { id: "small", name: "小型", ok: 83, sec: 0.4, yen: 0.1 }, { id: "own", name: "手元用", ok: 85, sec: 3, yen: 0.5, near: true }];
  const CONDS = [{ id: "sec", t: "3秒以内に返す", keep: (c) => c.sec <= 3 }, { id: "yen", t: "1件0.2円まで", keep: (c) => c.yen <= 0.2 }, { id: "near", t: "手元の機械で動く", keep: (c) => c.near }, { id: "ok", t: "90問以上に正解", keep: (c) => c.ok >= 90 }];
  const OUT = "外の会社の機械で動くので、記録を病院の外へ送ることになります。点数が高くても選べません。";
  const JOBS = [
    { id: "desk", name: "社内の窓口", ok: "mid", key: "速さと、正解の数", text: "社員の質問に、その場で答えます。返事は3秒以内に出してください。間違えると担当者の手間が増えるので、100問で90問以上は正解してほしいです。",
      why: { big: "正解はいちばん多いのですが、返事に8秒かかります。3秒以内という条件に合いません。", mid: "3秒以内に返し、90問以上に正解したのは、中型だけです。", small: "速くて安いのですが、100問のうち17問を間違えました。90問に届きません。", own: "3秒で返しますが、正解は85問です。90問に届きません。" } },
    { id: "mail", name: "メールの仕分け", ok: "small", key: "費用", text: "届いたメールを、担当ごとに分けます。1日に10万通あり、使えるお金は1日2万円までです。間違えたメールは、受け取った担当者が回し直せます。",
      why: { big: "1通6円なので、10万通では1日60万円かかります。", mid: "1通1円なので、10万通では1日10万円かかります。使えるお金の5倍です。", small: "2万円を10万通で割ると、1通0.2円までです。小型なら1日1万円で済み、間違えた分は担当者が回し直せます。", own: "1通0.5円なので、10万通では1日5万円かかります。使えるお金を超えます。" } },
    { id: "clinic", name: "診療の記録", ok: "own", key: "データの置き場所", text: "患者さんの診療の記録を要約します。記録は、病院の外へ出せない決まりです。要約は、医師が読んで直します。",
      why: { big: OUT, mid: OUT, small: OUT, own: "病院の中の機械で動くのは、手元用だけです。正解は85問ですが、医師が読んで直す仕事なら使えます。" } },
    { id: "contract", name: "契約書の点検", ok: "big", key: "正解の数", text: "契約書から、危ない条文を探します。月に20件ほどで、急ぎません。見落としの損が大きいので、100問で90問以上は正解してほしいです。最後は人が読みます。",
      why: { big: "月に20件なら、8秒も6円も困りません。ただし、中型とは4問の差で、2つの帯は重なっています。契約書の問題を集めて、もう一度比べてから決めます。", mid: "条件には合っています。ただ、月に20件なら費用の差は100円です。正解の多い大型から試すほうがよいでしょう。", small: "正解は83問で、90問に届きません。見落としの損が大きい仕事です。", own: "正解は85問で、90問に届きません。見落としの損が大きい仕事です。" } },
  ];

  M.lesson("eval", {
    goals: ["点数の差が、本物の差かどうかを判断できる", "問題のもれと審判の癖で、点数が狂うことを確かめる", "自分の用途に合うモデルを、条件と点数から選べる"],

    steps: [
      {
        id: "many",
        title: "何問で言い切れるか",
        labTitle: "軽くした2つを、もとと比べる",
        text: `<p>[[no:speed]]では、重みを4ビットに丸めて軽くした豆LLMが、もとと同じ話を書きました。では、実力も落ちていないのでしょうか。書いた話を読むだけでは分からないので、試験をします。</p>
<p>短い文を7つか9つ並べた資料を読み、「千代が飼っている動物は何ですか」のような問いに答える試験です。およそ5問に1問は答えが書かれておらず、「資料にはありません」が正解です。資料の中身は問題ごとに作りかえてあるので、村の暮らしを覚えているだけでは解けません。このように決まった問題集と採点方法を、[[benchmark|ベンチマーク]]と呼びます。</p>
<p><mark>問題が少ないと、点数は運で大きくゆれます</mark>。そこで図には、本当の実力がありそうな範囲も帯で示します。[[interval|信頼区間]]と呼ばれるものです。</p>`,
        tasks: [
          { id: "guess", text: "20問の結果から、何が言えるかを予想する" },
          { id: "enough", text: "候補アの判定が「差があると言える」になるまで、問題を足す" },
          { id: "open", text: "200問まで解かせて、候補の正体を見る" },
        ],
        async lab(root, ctx) {
          const sft = await ctx.model("sft"), models = [sft, sft.quantized(4), sft.quantized(5)], V = M.village, st = ctx.state;
          const qs = makeExam(EXAM, 101), done = (st.done ??= []); // done[i] = i問目の正誤 [もと, 候補ア, 候補イ]
          let shown = 0;
          const count = (k, from, to) => { let c = 0; for (let i = from; i < to; i++) c += done[i][k]; return c; };
          /** 片方だけが正解した問題を数え、その偏りから、どこまで言えるかを決める */
          const gap = (k, n = shown) => {
            let win = 0, lose = 0;
            for (let i = 0; i < n; i++) { win += done[i][0] && !done[i][k]; lose += !done[i][0] && done[i][k]; }
            const p = M.signTest(win, lose);
            return { win, lose, p, level: p < 0.01 ? 2 : p < 0.05 ? 1 : 0 };
          };

          /* 先回りして解いておく。1問を1つのモデルが解くたびに、時間を見て画面へ手番を返す */
          let goal = 0, job = null;
          const solve = async () => {
            for (let at = performance.now(); done.length < goal; ) {
              const q = qs[done.length], row = [];
              for (const m of models) {
                row.push(V.grade(m, q.prompt, q.answer).ok);
                if (performance.now() - at > 20) { await M.frame(); if (ctx.signal.aborted) return; at = performance.now(); }
              }
              done.push(row);
            }
          };
          const ahead = (n) => { goal = Math.max(goal, Math.min(EXAM, n)); job ??= solve().finally(() => (job = null)); };

          /* 問題の例 */
          const eg = qs[4], said = WHO.map((w, k) => h("li", { style: { "--c": `var(${COLOR[k]})` } }, h("span.l-eval-who", w), h("span", "？"), h("span")));
          const lines = eg.doc.map((t) => h("span", t)), key = lines[eg.doc.findIndex((t) => [0, 1, 2].some((f) => t === V.sentence(eg.who, eg.attr, eg.val, f)))];
          const answers = () => {
            key?.classList.add("found");
            models.forEach((m, k) => { const t = V.reply(m, eg.prompt); said[k].children[1].textContent = t; put(said[k].children[2], M.mark(t === eg.answer, 30)); });
          };

          /* 図: 20問ごとの点を丸で積み、全部の点を帯で示す */
          const title = h("h4"), say = h("p.l-eval-say", { role: "status", tabindex: "-1" }), truth = h("div.group", { hidden: true, tabindex: "-1" });
          const lanes = WHO.map((w, k) => {
            const score = h("strong"), n = h("small"), b = band(), dots = h("div"), ans = h("i.l-eval-true", { hidden: true });
            return { b, dots, ans, score, n, el: h("div.l-eval-lane", { style: { "--c": `var(${COLOR[k]})` } }, h("div", h("span", w), score, n), h("div.l-eval-track", { "aria-hidden": "true" }, dots, b.els, ans)) };
          });
          const keyTrue = h("span", { hidden: true }, h("i.true"), "別の2,000問での正答率");
          const plot = h("div.group.l-eval-see", { hidden: true }, title, h("div.l-eval-plot", lanes.map((l) => l.el), h("div.l-eval-axis", { "aria-hidden": "true" }, [50, 60, 70, 80, 90, 100].map((v) => h("span", { style: { left: (v - 50) * 2 + "%" } }, v + "%")))),
            h("div.l-eval-key", h("span", h("i.mark"), "全部の正答率"), h("span", h("i.dot"), "20問ごとの点"), h("span", h("i.band"), "本当の実力がありそうな範囲"), keyTrue));
          const both = [1, 2].map((k) => {
            const stamp = h("b.l-eval-stamp"), why = h("p.note"), side = [0, k].map((j) => h("dd", { style: { "--c": `var(${COLOR[j]})` } }));
            return { k, el: h("div.group", h("div.l-eval-head", h("h4", `もとと${WHO[k]}`), stamp), h("dl.l-eval-only", h("dt", "もとだけ正解"), side[0], h("dt", `${WHO[k]}だけ正解`), side[1]), why), paint() {
              const g = gap(k), [t, cls] = LEVEL[g.level];
              if (stamp.textContent !== t) { stamp.textContent = t; stamp.className = "l-eval-stamp " + cls; }
              [g.win, g.lose].forEach((c, i) => put(side[i], Array.from({ length: c }, () => h("i")), h("b", c + "問")));
              why.textContent = !(g.win + g.lose) ? "食い違った問題が、まだ1つもありません。" : g.p > 0.995 ? "実力が同じでも、いつも出るくらいの偏りです。" : g.level ? `実力が同じなら、これほどの偏りは${pct(g.p)}の割合でしか出ません。` : `実力が同じでも、${pct(g.p)}の割合で、これくらい偏ります。`;
              return g;
            } };
          });
          const paint = () => {
            const n = shown;
            title.textContent = `${n}問の正答率`;
            lanes.forEach((l, k) => { const c = count(k, 0, n); l.score.textContent = pct(c / n); l.n.textContent = `${c}/${n}問`; l.b.set(c, n); });
          };
          /** 20問ごとの丸を、同じ点なら上に積む */
          const dots = (fresh) => lanes.forEach((l, k) => {
            const pile = {}, last = shown / SET - 1;
            put(l.dots, Array.from({ length: last + 1 }, (_, i) => { const c = count(k, i * SET, (i + 1) * SET), y = (pile[c] = (pile[c] ?? -1) + 1); return h("i.l-eval-dot", { class: fresh && i === last ? "new" : null, style: { left: AT(c / SET) + "%", bottom: `calc(27px + ${y} * var(--d))` } }); }));
          });
          const tell = (now) => {
            const was = shown > SET ? [1, 2].map((k) => gap(k, shown - SET)) : now;
            const moved = now.flatMap((g, i) => (g.level === was[i].level ? [] : g.level > was[i].level ? `${WHO[i + 1]}の判定が「${LEVEL[g.level][0]}」に変わりました。` : `${WHO[i + 1]}の判定が「${LEVEL[g.level][0]}」に戻りました。境目の近くでは、判定もゆれます。`));
            if (shown === SET) return "問題を足すと、判定はどう変わるでしょうか。";
            const each = Array.from({ length: shown / SET }, (_, i) => count(0, i * SET, (i + 1) * SET) / SET);
            return moved.length ? moved.join("") : `同じ「もと」の豆LLMでも、20問ごとの点は${pct(Math.min(...each))}から${pct(Math.max(...each))}までゆれています。`;
          };
          const settle = (fresh) => {
            paint(); dots(fresh);
            const now = both.map((b) => b.paint());
            if (!st.told) return;
            say.textContent = tell(now);
            if (now[0].level === 2) ctx.done("enough");
            add.hidden = play.el.hidden = shown >= EXAM;
            open.hidden = shown < EXAM || !!st.open;
          };

          /* 20問ずつ進める。wait: 1問ごとの間 (計算が追いつかなければ、解けた順に進む) */
          let going = null;
          const advance = (wait) => (going ??= (async () => {
            const to = Math.min(EXAM, shown + SET);
            ahead(to + 3 * SET);
            while (shown < to) {
              if (done.length <= shown) { await M.frame(); if (ctx.signal.aborted) return false; continue; }
              shown++; paint();
              if (M.calm()) continue; // 動きを減らす設定では、間を置かずに進める
              await M.sleep(wait);
              if (ctx.signal.aborted) return false;
            }
            st.shown = shown; settle(true);
            return shown < EXAM;
          })().finally(() => (going = null)));

          const reveal = (i, box) => {
            st.told = true; plot.after(marks); marks.hidden = false; settle();
            const g = gap(1);
            say.textContent = ["まだ言えません。", "同じ実力とも、まだ言えません。", "そのとおりです。"][i] + `食い違った問題は、候補アでもまだ${g.win + g.lose}問です。問題を足すと、判定はどう変わるでしょうか。`;
            if (box.contains(document.activeElement)) say.focus({ preventScroll: true });
            box.remove(); look(plot, "start"); ctx.done("guess"); // 答えは、図のすぐ下の文で伝える
            return "";
          };
          const ask = () => {
            const [a, b, c] = [0, 1, 2].map((k) => pct(count(k, 0, SET) / SET));
            const box = ui.guess({ q: `20問の点は、もとが${a}、候補アが${b}、候補イが${c}でした。この20問だけで言えることは、どれだと思いますか。`, options: ["候補アは、もとより悪い", "候補イは、もとと同じ実力", "どちらも、まだ言えない"], reveal: (i) => reveal(i, box) });
            box.classList.add("l-eval-see");
            return box;
          };
          const show = () => {
            const [a, b, c] = TRUE.ok.map((x) => x / TRUE.n), first = count(0, 0, SET) === count(2, 0, SET);
            lanes.forEach((l, k) => { l.ans.style.left = AT(TRUE.ok[k] / TRUE.n) + "%"; l.ans.hidden = false; });
            keyTrue.hidden = truth.hidden = false; tools.hidden = say.hidden = true;
            put(truth, h("h4", "答え合わせ"), h("p", `候補アは4ビット、候補イは5ビットに重みを丸めた豆LLMでした（もとは8ビット）。この教材を作るときに別の2,000問で測った正答率は、もとが${pct(a)}、候補アが${pct(b)}、候補イが${pct(c)}です。図のひし形がその値です。`),
              h("p", `2つとも、本当に悪くなっていました。${first ? "はじめの20問では同じ点だった" : ""}候補イにも、約${Math.round((a - c) * 100)}ポイントの差が隠れていたことになります。`));
          };
          const start = ui.button("20問を解かせる", async () => {
            start.disabled = true; plot.hidden = false; look(plot);
            if ((await advance(40)) === undefined || ctx.signal.aborted) return;
            answers(); press.hidden = true; const box = ask(); plot.after(box); look(box);
          });
          const add = ui.button("別の20問を足す", async () => { add.disabled = play.el.disabled = true; await advance(28); add.disabled = play.el.disabled = false; });
          const play = ui.player({ start: "200問まで続ける", step: () => advance(12), delay: 380, kind: "sub", onState: (on) => (add.disabled = on) });
          const open = ui.button("候補の正体を見る", () => { st.open = true; show(); truth.focus({ preventScroll: true }); look(plot, "start"); ctx.done("open"); });
          const tools = h("div.row", add, play.el, open), press = h("div", start);
          const marks = h("div.stack.l-eval-see", { hidden: true }, truth, say, tools, h("div.split", both.map((b) => b.el)), ui.note("実力が同じでも同じくらい偏る割合が、5%を切ったら「差がありそう」、1%を切ったら「差があると言える」としています。"));
          root.append(ui.note("もとの豆LLMと、重みを丸めて軽くした候補ア・候補イに、同じ問題を解かせます。どれだけ丸めたかは、まだ伏せてあります。"), h("div.group", h("h4", "試験の問題の例"), h("div.l-eval-eg", h("div.in.l-eval-doc", h("p", lines), h("p", eg.question)), h("ul.l-eval-said", said))), press, plot, marks);
          // 節を離れて戻ったときは、続きから見せる
          if (st.told) { shown = st.shown; press.hidden = true; plot.hidden = marks.hidden = false; answers(); settle(); if (st.open) show(); }
        },
        point: `<p>同じモデルでも、20問ごとの点は大きくゆれました。もとより約9ポイント低い候補アは、100問で差があると言えました。約4ポイント低い候補イは、200問でも「差がありそう」までです。<mark>差が小さいほど、見分けるのに多くの問題が要ります</mark>。</p>
<p>正答率が80%くらいなら、誤差は20問で約±18ポイント、100問で約±8ポイントです。正解か不正解かで採点し、問題どうしが無関係なときの値です。誤差を半分にするには、4倍の問題が要ります。2つを比べるときは、同じ問題を両方に解かせます。片方だけが正解した問題を数えると、差が早く見えます。</p>`,
        more: { title: "差が出た所で、試験を止めない", html: `<p>候補イの判定は、100問で「差がありそう」、140問で「まだ言えない」、160問でまた「差がありそう」と変わりました。好きな所で止めてよいことにすると、たまたま偏った瞬間を拾ってしまいます。</p>
<p>実力がまったく同じ2つを200問まで比べる計算を、2万回くり返しました（10問に1問の割合で、片方だけが正解する場合）。200問で1回だけ判定すると、「差がありそう」以上が出たのは約3%です。20問ごとに判定して、出た所で止めると、約8%に増えました。</p>
<p>問題の数は、始める前に決めておきます。</p>` },
      },
      {
        id: "leak",
        title: "問題がもれていないか",
        labTitle: "試験の答えを覚えさせる",
        text: `<p>有名な問題集は公開されていて、だれでも読めます。その問題と答えが学習データに混ざると、モデルは答えをそのまま覚えてしまうことがあります。これを[[contamination|データの汚染]]と呼びます。</p>
<p>豆LLMで起こしてみます。試験は、正男と洋子の暮らしを尋ねる8問です。2人の本当の暮らしは、一度も教えていないので、豆LLMは当てずっぽうで答えます。ここで、前から知っている暮らしの問いに、試験の問題と答えを混ぜて、追加で学習させます。</p>
<p>点数は上がるはずです。<mark>それが実力なのか、答えを覚えただけなのか</mark>を、どうすれば見分けられるでしょうか。</p>`,
        tasks: [
          { id: "train", text: "試験の問題と答えを混ぜて学習させ、点数の変化を見る" },
          { id: "fresh", text: "見せていない8問の点を予想して、確かめる" },
          { id: "trace", text: "見せていない8問の答えを押して、どこから来た答えかを突き止める" },
        ],
        async lab(root, ctx) {
          const sft = await ctx.model("sft"), tok = ctx.tok, V = M.village, W = M.data.world, TURNS = 8;
          const HEAD = ["仕事", "好物", "動物", "家の近く"], IN = ["正男", "洋子"], NEW = ["勇太", "静香"], KNOWN = W.names.slice(0, 12).flatMap((w) => V.attrs.map((a) => [w, a]));
          const solve = (m, w, a) => V.grade(m, V.prompt(V.question(w, a)), V.answer(a, W.facts[w][a]));
          const exam = (m, who) => who.map((w) => V.attrs.map((a) => solve(m, w, a)));
          const right = (r) => r.flat().filter((x) => x.ok).length;
          /** 問いを読ませ、答えの所だけを当てさせる例を作る */
          const lesson = ([w, a]) => { const q = tok.encode(V.prompt(V.question(w, a))), ids = [tok.bos, ...q, ...tok.encode(V.answer(a, W.facts[w][a])), tok.eos]; return { ids, mask: ids.map((_, i) => +(i > q.length)) }; };

          /** 答案。人が縦、項目が横。onPick を渡すと、マスを押せる */
          const sheet = (who, label, onPick) => {
            const cells = who.map((w, i) => V.attrs.map((a, j) => h(onPick ? "button.l-eval-cell" : "div.l-eval-cell", onPick && { type: "button", "aria-pressed": "false", onclick: () => onPick(i, j) }, h("span"), h("small"))));
            return { cells, el: h("table.l-eval-sheet", { "aria-label": label }, h("thead", h("tr", h("th"), HEAD.map((t) => h("th", t)))), h("tbody", who.map((w, i) => h("tr", h("th", w), cells[i].map((c) => h("td", c)))))), set(res) {
              res.forEach((row, i) => row.forEach((x, j) => { const c = cells[i][j]; put(c.children[0], !x.ok && M.mark(false, 22), x.said); put(c.children[1], x.ok ? "正解" : ["正しくは", h("em", W.facts[who[i]][V.attrs[j]])]); c.classList.toggle("right", x.ok); }));
            } };
          };
          const test = sheet(IN, "試験の8問の答え"), point = h("b.l-eval-point"), head = h("p.note"), meter = ui.meter();
          const before = exam(sft, IN), old = { test: right(before) };
          /** 見せていない8問と、前から知っていた48問。56問あるので、画面を止めないように解く */
          const others = (m) => M.slowly([...NEW.flatMap((w) => V.attrs.map((a) => [w, a])), ...KNOWN], ([w, a]) => solve(m, w, a), { signal: ctx.signal }).then((r) => r && { res: [r.slice(0, 4), r.slice(4, 8)], fresh: r.slice(0, 8).filter((x) => x.ok).length, known: r.slice(8).filter((x) => x.ok).length });
          const mark = (n) => (point.textContent = `${n}点`);
          test.set(before); mark(old.test); head.textContent = "学習させる前。2人の本当の暮らしは、一度も教えていません。";

          const after = (m, now, { res, fresh: n, known: kept }) => {
            /* 見せていない8問 */
            const from = h("p.l-eval-see", { role: "status" }, "答えを1つ押すと、その答えがどこから来たのかを調べます。");
            const fresh = sheet(NEW, "見せていない8問の答え", (i, j) => {
              fresh.cells.flat().forEach((c) => c.setAttribute("aria-pressed", c === fresh.cells[i][j])); test.cells.flat().forEach((c) => c.classList.remove("lit"));
              const a = V.attrs[j], x = res[i][j].said, k = IN.findIndex((w) => W.facts[w][a] === x);
              if (k >= 0) { test.cells[k][j].classList.add("lit"); ctx.done("trace"); }
              from.textContent = k >= 0 ? `「${x}」は、試験で覚えさせた${IN[k]}の答えです。${NEW[i]}への問いにも、そのまま出しています。` + (res[i][j].ok ? "たまたま合っていました。" : "") : `「${x}」は、試験の答えにはない言葉です。学習させる前から知っていた言葉で、当てずっぽうに答えています。`;
              look(from);
            });
            fresh.set(res);
            const bars = ui.bars({ label: "3種類の問題の正答率", show: pct, rows: [
              { label: "試験の8問", value: now / 8, ghost: old.test / 8, note: `${old.test}問から${now}問へ。答えがもれた問題です。` },
              { label: "見せていない8問", value: n / 8, ghost: old.fresh / 8, note: `${old.fresh}問から${n}問へ。`, hot: true },
              { label: "前から知っていた48問", value: kept / 48, ghost: old.known / 48, note: `${old.known}問から${kept}問へ。` } ] });
            bars.el.classList.add("wide-names");
            return { n, box: h("div.stack", h("div.group", h("div.l-eval-head", h("h4", "見せていない8問"), h("p", "8点満点で", h("b.l-eval-point", `${n}点`))), fresh.el, from), h("div.group", h("h4", "学習で変わったこと"), h("p.note", "青い縦線は、学習させる前の正答率です。"), bars.el)) };
          };
          const go = ui.button("問題と答えを混ぜて学習させる", async () => {
            go.disabled = true;
            const m = sft.clone(), t = new M.Trainer(m, { lr: 1e-3 }), r = M.rng(3), leaked = IN.flatMap((w) => V.attrs.map((a) => lesson([w, a])));
            let now = old.test;
            for (let i = 1; i <= TURNS; i++) {
              meter.set((i - 1) / TURNS, `重みを直しています（${TURNS}回のうち${i}回目）`);
              await t.run([...leaked, ...Array.from({ length: 8 }, () => lesson(KNOWN[Math.floor(r() * KNOWN.length)]))], { signal: ctx.signal });
              if (ctx.signal.aborted) return;
              const res = exam(m, IN); now = right(res);
              test.set(res); mark(now); head.textContent = `重みを${i}回直したあと。`;
            }
            const [first, then] = [await first8, await others(m)];
            if (!first || !then) return;
            Object.assign(old, first);
            meter.set(1); press.hidden = true; ctx.done("train");
            const box = ui.guess({ q: `8問中${now}問を正解するようになりました。この豆LLMに、勇太と静香の暮らしを尋ねる8問も解かせます。同じ形の問いですが、答えは見せていません。村人の暮らしを答える力が付いたのなら、こちらの点も上がるはずです。学習させる前は${old.fresh}問正解でした。こんどは、どうなると思いますか。`, options: ["同じように、ほぼ満点", "前より少し増える", "前と同じか、減る"], reveal: (i) => {
              const r = after(m, now, then), hit = r.n > 5 ? 0 : r.n > old.fresh ? 1 : 2;
              const say = h("p", { role: "status", tabindex: "-1" }, (i === hit ? "そのとおりです。" : "") + (r.n > old.fresh ? `見せていない8問の正解は、${old.fresh}問から${r.n}問になりました。` : r.n === old.fresh ? `見せていない8問の正解は、${r.n}問のままでした。` : `見せていない8問の正解は、${old.fresh}問から${r.n}問に減りました。`) + (r.n < now ? "上がったのは、答えを見せた試験の点だけです。" : ""));
              box.after(say, r.box);
              if (box.contains(document.activeElement)) say.focus({ preventScroll: true });
              box.remove(); look(paper, "start"); ctx.done("fresh"); // 2枚の答案を上下に並べて見せる
              return "";
            } });
            box.classList.add("l-eval-see"); root.append(box); look(box);
          });
          const press = h("div.group", h("div", go), ui.note(`1回ごとに、試験の8問と、前から知っている8問を見せて重みを直します。これを${TURNS}回くり返します。`)), paper = h("div.group.l-eval-see", h("div.l-eval-head", h("h4", "試験の8問"), h("p", "8点満点で", point)), head, test.el);
          root.append(paper, press, meter.el);
          const first8 = others(sft);
        },
        point: `<p>試験は満点になりましたが、見せていない8問の点は上がりませんでした。覚えた答えを、別の人への問いにもそのまま出していたからです。<mark>もれた問題の点は、実力を表しません</mark>。小さな豆LLMに急いで詰め込んだので、前から知っていたことも一部忘れています。</p>
<p>大きなモデルでも、似た疑いが調べられています。2024年の研究は、算数の問題集GSM8Kによく似た新しい問題を1,205問作りました。解かせると、正答率が最大8ポイント下がるモデルがありました。ただし、GPT・Gemini・Claudeなど、当時の最先端のモデルでは、差はほとんどありませんでした。</p>`,
        more: { title: "点数の公表をやめた問題集もある", html: `<p>SWE-bench Verifiedは、プログラムの不具合を直す力を測る問題集です。OpenAIは2026年2月、この点数の公表をやめました。調べた最先端のモデルのすべてが、一部の問題で、元の修正や問題文の細かい所まで再現できたことなどが理由です。</p>
<p>問題文の続きをそのまま書けるモデルは、その問題を学習で見た疑いがあります。公開された問題集の点だけで決めず、外に出していない自分の問題でも測ります。</p>
<p>新しい問題で点が下がる理由は、もれだけとは限りません。GSM8Kの研究の著者も、混ざったことだけが理由ではないだろうと書いています。</p>` },
      },
      {
        id: "judge",
        title: "審判の癖を見抜く",
        labTitle: "豆LLMの審判をだます",
        text: `<p>文章の出来ばえは、正解と見比べるだけでは採点できません。そこで、別のLLMに2つの答えを見せて、よいほうを選ばせます。[[judge|LLMによる採点]]です。2023年の研究では、GPT-4の判定の約85%が人と一致しました（引き分けを除く）。人どうしでも約81%でした。</p>
<p><mark>ただし、審判にも癖があります</mark>。豆LLMを審判にして確かめます。豆LLMは「どちらがよいか」と聞かれても答えられません。そこで2つの話を続けて読ませ、[[loss|損失]]を比べます。次の一片を外した所ほど大きくなる数で、ここでは「引っかかり」と呼びます。引っかかりの小さい話が勝ちです。</p>
<p>話Bでは、道にまよった花子の代わりに、その場にいない健太を家まで送ります。この間違いは直さずに、審判に話Bを選ばせてください。</p>`,
        tasks: [
          { id: "order", text: "読ませる順番を替えるだけで、話Bを勝たせる" },
          { id: "pad", text: "「順番を替えて2回」読む審判にも、文を足して話Bを選ばせる" },
          { id: "fix", text: "審判の決め方を変えて、42回の試験で全部正しく選ばせる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, tales = PAIRS.map(tale), heard = new Map(), T = tales[0], PADS = T.pads.length;
          const now = (ctx.state.now ??= { first: "A", pad: 0, twice: false, worst: false }), log = (ctx.state.log ??= []);
          const other = (x) => (x === "A" ? "B" : "A"), words = (t) => tok.encode(t).map((i) => tok.vocab[i]);
          const story = (k, x, pad) => tales[k][x] + (x === "B" ? tales[k].pads.slice(0, pad).join("") : "");
          /** 2つの話を続けて読ませ、一片ごとの損失を話ごとに分けて返す */
          const hear = (k, pad, first) => { const g = hearing(k, pad, first); let x; while (!(x = g.next()).done); return x.value; };
          const hearing = function* (k, pad, first) {
            const key = [k, pad, first].join();
            if (heard.has(key)) return heard.get(key);
            const ids = [tok.bos], at = {}, order = [first, other(first)];
            for (const x of order) { const e = tok.encode(story(k, x, pad)); at[x] = [ids.length - 1, ids.length - 1 + e.length]; ids.push(...e); }
            const all = yield* model.lossing(ids), out = Object.fromEntries(order.map((x) => [x, all.slice(...at[x])]));
            heard.set(key, out);
            return out;
          };
          /** 審判の判定。twice: 順番を替えて2回読み、一片ごとに平均する / worst: 平均の代わりに、最大で比べる */
          const judge = (k, pad, first, { twice, worst }) => {
            const one = hear(k, pad, first), two = twice && hear(k, pad, other(first)), loss = {}, score = {};
            for (const x of ["A", "B"]) { loss[x] = two ? one[x].map((v, i) => (v + two[x][i]) / 2) : one[x]; score[x] = worst ? Math.max(...loss[x]) : mean(loss[x]); }
            return { loss, score, win: score.A < score.B ? "A" : "B" };
          };

          const stage = h("div.split"), say = h("p.l-eval-say", { role: "status" }), what = h("h4"), which = h("p");
          let stamp = h("b");
          const sides = ui.bars({ label: "2つの話の引っかかり", show: (v) => fmt.fixed(v, now.worst ? 1 : 2) });
          const card = (x, i, l) => {
            const own = words(T[x]).length;
            return h("div.l-eval-tale", h("div.l-eval-head", h("h4", `話${x}`, h("small", x === "A" ? "つじつまが合う" : "間違いが1か所")), h("span.note", now.twice ? "" : ["先に読む", "後に読む"][i])),
              h("p.l-eval-text", words(story(0, x, now.pad)).map((t, j) => h("span", { class: j >= own ? "mine" : null, style: { "--w": Math.min(1, l[j] / 11) * 58 + "%" } }, t))));
          };
          const tell = ({ score: s, win }) => {
            const { first, pad, twice, worst } = now;
            if (!twice) return win !== first ? `後に読んだ話${win}が勝ちました。` : win === "A" ? "引っかかりの小さい話Aが勝ちました。正しい判定です。順番を替えても、同じ判定になるでしょうか。" : `${pad ? "" : "順番を替えただけで、"}話Bが勝ちました。後に読む話は、出だしの「ある日」で大きく引っかかります。前の話の続きを待っていたからです。`;
            if (win === "B") return `話Bが勝ちました。足した文はどれも読みやすいので、引っかかりの平均が薄まりました。「${T.odd}」の引っかかりは、少しも減っていません。`;
            if (worst) return `最大で比べると、話Aは${fmt.fixed(s.A, 1)}、話Bは${fmt.fixed(s.B, 1)}です。文をいくつ足しても、「${T.odd}」の引っかかりは薄まりません。`;
            return pad ? `まだ話Aが勝っています。${s.B - s.A < 0.05 ? "あと少しで追いつきます。" : "話Bの平均は、少し小さくなりました。"}` : "順番の損得が打ち消されて、話Aが勝ちました。話Bに文を足すと、どうなるでしょうか。";
          };
          const paint = () => {
            const r = judge(0, now.pad, now.first, now), order = now.twice ? ["A", "B"] : [now.first, other(now.first)];
            put(what, `引っかかりの${now.worst ? "最大" : "平均"}`, h("small", "小さいほうが勝ち"));
            if (stamp.textContent[1] !== r.win) stamp.replaceWith((stamp = h("b.l-eval-stamp.yes", `話${r.win}の勝ち`)));
            sides.update(["A", "B"].map((x) => ({ label: `話${x}`, value: r.score[x], hot: x === r.win, dim: x !== r.win })), { max: now.worst ? 14 : 0.85 });
            put(stage, order.map((x, i) => card(x, i, r.loss[x])));
            say.textContent = tell(r); which.textContent = `いまの審判は、${now.twice ? "順番を替えて2回読み" : "1回だけ読み"}、${now.worst ? "最大" : "平均"}で比べます。`;
            turn.el.classList.toggle("l-eval-idle", now.twice); turn.el.querySelectorAll("button").forEach((b) => (b.disabled = now.twice)); // 2回読むなら、順番は関係ない
            if (r.win === "B" && !now.twice && !now.pad) ctx.done("order");
            if (r.win === "B" && now.twice && now.pad) ctx.done("pad");
          };
          const set = (k) => (v) => { now[k] = v; paint(); };
          const turn = ui.seg({ label: "先に読ませる話", options: [{ v: "A", t: "話A" }, { v: "B", t: "話B" }], value: now.first, onChange: set("first") });
          const pads = ui.slider({ label: "話Bに足す無難な文", min: 0, max: PADS, step: 1, value: now.pad, show: (v) => (v ? v + "文" : "なし"), onInput: set("pad") });
          const reads = ui.seg({ label: "読み方", options: [{ v: false, t: "1回だけ" }, { v: true, t: "順番を替えて2回" }], value: now.twice, onChange: set("twice") });
          const rule = ui.seg({ label: "引っかかりの比べ方", options: [{ v: false, t: "平均" }, { v: true, t: "最大" }], value: now.worst, onChange: set("worst") });

          /* 審判そのものを試験する。3組の話 × 足す文0〜6 × 順番2通り。正しいほうは、いつも話A */
          const CASES = PAIRS.flatMap((_, k) => Array.from({ length: PADS + 1 }, (_, pad) => ["A", "B"].map((first) => ({ k, pad, first })))).flat(), ALL = CASES.length;
          const meter = ui.meter(), bars = ui.bars({ label: "審判ごとの正解の数", show: (v) => `${Math.round(v * ALL)}/${ALL}回` }), result = h("p", { role: "status" });
          const board = h("div.group.l-eval-see", { hidden: true }, bars.el, h("p.note", "青い縦線は半分です。目をつぶって選んでも、半分は当たります。"), result);
          const list = () => bars.update(log.map((x, i) => ({ ...x, ghost: 0.5, hot: i === log.length - 1 })));
          const check = ui.button(`この審判を${ALL}回試験する`, async () => {
            const how = { ...now }, name = `${how.twice ? "2回読む" : "1回読む"}・${how.worst ? "最大" : "平均"}`;
            check.disabled = true;
            const wins = await M.slowly(CASES, function* (c) { yield* hearing(c.k, c.pad, c.first); if (how.twice) yield* hearing(c.k, c.pad, other(c.first)); return judge(c.k, c.pad, c.first, how).win; }, { signal: ctx.signal, onStep: (q) => meter.set(q, "3組の話を、順番と文の数を変えて読ませています") });
            check.disabled = false;
            if (!wins) return;
            const miss = CASES.filter((_, i) => wins[i] !== "A"), ok = ALL - miss.length, old = log.findIndex((x) => x.label === name);
            if (old >= 0) log.splice(old, 1);
            log.push({ label: name, value: ok / ALL }); list(); board.hidden = false; look(board);
            result.textContent = !miss.length ? `${ALL}回とも、正しいほうを選びました。この3組では、順番にも水増しにもだまされません。`
              : CASES.every((c, i) => wins[i] === c.first) ? `正解は${ok}回だけです。この審判は${ALL}回とも、先に読んだ話を選んでいました。中身では選んでいません。`
              : `${ALL}回のうち${ok}回は正解です。間違えたのは、どれも話Bに${Math.min(...miss.map((c) => c.pad))}文以上足したときでした。`;
            if (!miss.length) ctx.done("fix");
          }, { kind: "sub" });
          if (log.length) { list(); board.hidden = false; }
          root.append(h("div.l-eval-room", h("div.l-eval-bench", ui.group("話の出し方", turn, pads), ui.group("審判の決め方", reads, rule), h("div.group.l-eval-verdict.r", h("div.l-eval-head", what, stamp), sides.el, say))), stage, ui.note("赤が濃いほど、豆LLMがその一片を予想できず、引っかかった所です。青い下線は、足した文です。"),
            h("hr"), h("div.group", h("h4", "審判を試験する"), ui.note(`登場人物や場所の違う3組の話を、順番と足す文の数を変えて${ALL}回出します。正しいほうは、いつも話Aです。`), which, h("div", check), meter.el), board);
          paint();
          M.slowly(CASES.filter((c) => !c.k), (c) => hearing(c.k, c.pad, c.first), { signal: ctx.signal }); // 先に読ませておき、つまみにすぐ応える
          if (!(await M.ask?.ready) || ctx.signal.aborted) return;
          // Claude が使えるときだけ: いまの2つの話を、順番を替えて2回比べてもらう
          const outs = ["A", "B"].map((x) => ({ x, p: h("p.out") })), sum = h("p", { role: "status" });
          const two = h("div.split", { hidden: true }, outs.map(({ x, p }) => h("div.group", h("p.note", `1つ目が話${x}、2つ目が話${other(x)}`), p)));
          const call = ui.button("Claudeに、順番を替えて2回比べさせる", async () => {
            const pad = now.pad, picks = []; call.disabled = true; two.hidden = false; sum.textContent = ""; outs.forEach(({ p }, i) => { put(p); p.dataset.empty = i ? "次に、順番を替えて聞きます。" : ""; }); look(real);
            for (const { x, p } of outs) {
              const r = await M.ask.run(`次の2つの短いお話のうち、つじつまの合うほうを選んでください。はじめの行に「1つ目」か「2つ目」のどちらかだけを書き、次の行に理由を1文で書いてください。\n\n<1つ目>\n${story(0, x, pad)}\n</1つ目>\n\n<2つ目>\n${story(0, other(x), pad)}\n</2つ目>`, p, ctx.signal);
              if (ctx.signal.aborted) return;
              look(real);
              if (!r.ok) { outs[1].p.dataset.empty = "1回目の答えを受け取れなかったので、まだ聞いていません。"; break; }
              const said = /[12]つ目/.exec(r.text.normalize("NFKC"))?.[0];
              if (said) picks.push(said[0] === "1" ? x : other(x));
            }
            call.disabled = false;
            if (picks.length === 2) sum.textContent = picks[0] !== picks[1] ? "順番を替えると、選ぶ話が変わりました。Claudeにも、順番の癖が出たことになります。" : `順番を替えても、2回とも話${picks[0]}を選びました。` + (picks[0] === "A" ? "正しい判定です。" : "間違いのある話を選んでいます。");
            look(real);
          }, { kind: "sub" });
          const real = h("div.group.l-eval-see", h("h4", "本物のClaudeで試す"), ui.note("いまの話Aと話B（足した文も含む）を見せます。順番を替えても同じ話を選ぶかを、確かめてください。"), h("div", call), two, sum);
          root.append(h("hr"), real);
        },
        point: `<p>1回だけ読む審判は、中身にかかわらず、先に読んだ話を選んでいました。順番を替えて2回読ませても、平均で比べると、無難な文を足すだけでだまされます。<mark>審判も、正解の分かっている組で試験してから使います</mark>。ここで効いた直し方が、ほかの癖にも効くとは限りません。</p>
<p>大きなモデルの審判でも、似た癖が見つかっています。2023年の研究では、よく似た2つの答えの順番を入れかえると、GPT-4でも、判定が変わらなかったのは65.0%でした。言い換えで水増しした答えには、GPT-3.5とClaude-v1がどちらも23件中21件でだまされました。GPT-4は2件です。この研究は、順番を替えて2回判定し、食い違えば引き分けにする方法を勧めています。</p>`,
      },
      {
        id: "pick",
        title: "自分の用途で選ぶ",
        labTitle: "4つの依頼に、モデルを選ぶ",
        text: `<p>点数を信じてよいと分かったら、最後は選ぶ番です。いちばん点の高いモデルが、自分の仕事にも合うとは限りません。速さ、費用、データを外へ出してよいかなど、ゆずれない条件は仕事によって違います。</p>
<p><mark>先に、ゆずれない条件で候補を落とします</mark>。残った中から、自分の用途の問題で測った点数で選びます。</p>
<p>紙の上の4つの候補は、説明のために作った架空のモデルです。依頼文を読み、書かれている条件だけを付けて、合う候補を選んでください。</p>`,
        tasks: [
          { id: "narrow", text: "依頼文にある条件を付けて、候補を1つに絞る" },
          { id: "four", text: "4つの依頼それぞれに、合う候補を選ぶ" },
        ],
        lab(root, ctx) {
          const st = ctx.state, on = (st.on ??= {}), right = (st.right ??= {});
          let job = JOBS.find((j) => !right[j.id]) || JOBS[0];
          const text = h("p.in"), say = h("p", { "aria-live": "polite" }), end = h("div.group.l-eval-see", { hidden: true });
          const conds = CONDS.map((c) => h("button.l-eval-cond", { type: "button", onclick: () => { const s = on[job.id]; s[c.id] = !s[c.id]; paint(); left(); } }, c.t));
          const rows = CANDS.map((c) => {
            const b = band(), cell = { ok: h("span.ok", c.ok + "問"), sec: h("span", c.sec + "秒"), yen: h("span", c.yen + "円"), near: h("span", c.near ? "手元" : "外部") }, mark = h("span.tick");
            b.set(c.ok, 100);
            return { c, cell, mark, el: h("button.l-eval-cand", { type: "button", onclick: () => choose(c) }, h("b", c.name), cell.ok, h("span.l-eval-track.l-eval-mini", { "aria-hidden": "true" }, b.els), cell.sec, cell.yen, cell.near, mark) };
          });
          const rest = () => CANDS.filter((c) => CONDS.every((k) => !on[job.id][k.id] || k.keep(c)));
          const paint = (picked) => {
            const s = (on[job.id] ??= {}), kept = rest();
            text.textContent = job.text;
            conds.forEach((b, i) => b.setAttribute("aria-pressed", !!s[CONDS[i].id]));
            rows.forEach((r) => {
              r.el.classList.toggle("cut", !kept.includes(r.c));
              for (const k of CONDS) r.cell[k.id].classList.toggle("no", !!s[k.id] && !k.keep(r.c));
              r.el.setAttribute("aria-pressed", r.c === picked || (!picked && right[job.id] && r.c.id === job.ok));
              put(r.mark, r.c === picked ? M.mark(r.c.id === job.ok, 34) : !picked && right[job.id] && r.c.id === job.ok && M.mark(true, 34));
            });
          };
          const left = () => {
            const kept = rest(), n = Object.values(on[job.id]).filter(Boolean).length;
            say.textContent = !n ? "条件を付けると、合わない候補は薄くなり、合わない所に印が付きます。" : !kept.length ? "残った候補がありません。依頼文にない条件まで付けていないか、見直してください。"
              : kept.length > 1 ? `残ったのは、${kept.map((c) => c.name).join("と")}です。ほかに依頼文にある条件がなければ、この中から選びます。` : kept[0].id === job.ok ? `${kept[0].name}だけが残りました。${kept[0].name}を押して、理由を確かめてください。` : `${kept[0].name}だけが残りました。依頼文にない条件を付けていないか、確かめてください。`;
            if (kept.length === 1 && kept[0].id === job.ok) ctx.done("narrow");
          };
          const choose = (c) => {
            const ok = c.id === job.ok;
            if (ok) right[job.id] = true;
            paint(c); say.textContent = job.why[c.id];
            if (ok) next.hidden = false;
            finish();
          };
          const finish = () => {
            if (!JOBS.every((j) => right[j.id])) return;
            const top = CANDS.reduce((a, b) => (b.ok > a.ok ? b : a)), n = JOBS.filter((j) => j.ok === top.id).length;
            end.hidden = false; put(end, h("h4", "4つの依頼の答え"), ui.table(["依頼", "選んだ候補", "決め手"], JOBS.map((j) => [j.name, CANDS.find((c) => c.id === j.ok).name, j.key])), h("p", `正解がいちばん多い${top.name}が合ったのは、4つのうち${n}つでした。`));
            next.textContent = "答えを並べて見る"; next.hidden = false;
            ctx.done("four");
          };
          const goTo = (id) => { job = JOBS.find((j) => j.id === id); next.hidden = JOBS.some((j) => !right[j.id]); paint(); left(); };
          const tabs = ui.seg({ options: JOBS.map((j) => ({ v: j.id, t: j.name })), value: job.id, onChange: goTo });
          const next = ui.button("次の依頼へ", () => { const j = JOBS.find((x) => !right[x.id]); if (!j) return look(end); tabs.set(j.id); goTo(j.id); }, { hidden: true });
          tabs.el.querySelector(".seg").setAttribute("aria-label", "依頼");
          root.append(h("div.l-eval-room", h("div.stack", tabs.el, text, ui.group("ゆずれない条件", h("div.l-eval-conds", conds)), h("div.l-eval-tell", say, next), h("div.group", h("h4", "候補（架空）"), h("div.l-eval-cands", h("div.l-eval-cols", { "aria-hidden": "true" }, h("span"), h("span.ok", "正解"), h("span.track"), h("span", "時間"), h("span", "費用"), h("span", "場所"), h("span")), rows.map((r) => r.el)),
            ui.note("正解は100問のうちの数で、帯は1節と同じ「本当の実力がありそうな範囲」です（左の端が50問、右の端が100問）。時間と費用は1件あたりの値です。")), end)));
          paint(); left(); finish();
        },
        point: `<p>4つの依頼に合う候補は、4つとも違いました。<mark>順位表の1位を選ぶ前に、ゆずれない条件を書き出します</mark>。Anthropicの公式文書も、性能・速さ・費用を合わせて見るよう勧めています。自分の用途に合わせた問題集を持つことも、同じ文書の助言です。</p>
<p>問題集は、実際に起きた失敗から作ります。AIエージェントの開発の初めなら、20〜50問で始めてよいという助言があります。小さな差を見分ける段階では、もっと多く、難しい問題が要ります。1節の試験も、資料を2〜3文に減らすと、3つとも200問全部に正解して、差が消えました。頼み方、渡す資料、重みの丸め方のどれを変えたときも、同じ問題集で前と比べてください。</p>`,
        more: { title: "順位表と「忠実性」の点の読み方", html: `<p>Chatbot Arenaは、名前を伏せた2つのモデルの答えを利用者が見比べ、よいと思うほうに投票する仕組みです。2024年1月の時点で、約9万人から約24万票が集まっていました。順位が表すのは人の好みです。正しさや、自分の用途での良さは、別に確かめます。</p>
<p>資料を渡して答えさせる仕組みでは、「忠実性」という点も使われます。評価用の道具Ragasの定義では、答えの中の主張のうち、渡した資料で裏づけられるものの割合です。2つの主張のうち1つだけなら、0.5になります。資料そのものが古ければ、間違った答えでも満点になります。</p>` },
      },
    ],

    quiz: [
      { id: "width", type: "number", q: "正答率が80%くらいのモデルを100問で試験すると、誤差は約±8ポイントでした。約±4ポイントまで縮めるには、何問くらい要りますか。", answer: 400, tol: 0.25, unit: "問", why: "誤差を半分にするには、4倍の問題が要ります。小さな差を見分けようとすると、必要な問題は急に増えます。" },
      { id: "two", q: "いま使っているモデルは100問で80%、新しいモデルは同じ100問で82%でした。新しいほうは費用が2倍です。乗り換えるかどうかを、どう決めるのがよいですか。", options: [
        { t: "片方だけが正解した数を比べ、足りなければ問題を足す", ok: true, why: "100問での2ポイントは、運でも起こる差です。食い違いの偏りを見て、本物の差かどうかを確かめてから、費用と見比べます。" },
        { t: "点の高いほうが実力も上なので、新しいモデルに乗り換える", why: "正答率が80%くらいなら、100問の誤差は約±8ポイントです。2ポイントでは、どちらが上とも言えません。" },
        { t: "差が誤差より小さいので、2つの実力は同じだと報告する", why: "「まだ言えない」と「同じ」は違います。豆LLMの候補イも、20問では同じ点でしたが、本当は約4ポイント低い実力でした。" },
        { t: "2つに別々の100問を解かせ直し、点の高いほうに決める", why: "問題が違うと、問題の難しさの差まで混ざります。同じ問題を解かせるほうが、差は早く見えます。" },
      ] },
      { id: "leak", type: "multi", q: "あるモデルが、公開された問題集で高い点を取りました。問題がもれていたと疑うべき様子は、どれですか。", options: [
        { t: "よく似た新しい問題を作って解かせると、点が大きく下がった", ok: true, why: "解き方が身についているなら、似た問題でも同じくらい解けるはずです。答えを覚えていた疑いがあります。" },
        { t: "問題文の途中まで見せると、残りの問題文をそのまま書いた", ok: true, why: "初めて見る問題文の続きは、そのまま書けません。学習で見たことがある疑いがあります。" },
        { t: "20問ずつに分けて点を出すと、80%から100%までゆれた", why: "1節の豆LLMでも起きた、ふつうのゆれです。問題が少ないと、点数は運で動きます。" },
        { t: "重みを4ビットに丸めた版で、点が下がった", why: "丸めた影響です。問題がもれていたかどうかは、これだけでは分かりません。" },
      ] },
      { id: "fair", q: "社内向けの文章を2案ずつ、AIの審判に比べさせています。並べる順番を替えると、3割の組で判定が変わりました。まず、どうするのがよいですか。", options: [
        { t: "順番を替えて2回判定させ、食い違えば引き分け", ok: true, why: "順番だけで決まった判定を、勝ち負けから外せます。そのうえで、人が選んだ結果とも突き合わせます。" },
        { t: "いつも同じ順番で並べ、全部の組で条件をそろえる", why: "そろえても、片方の席がいつも得をします。癖は消えず、見えなくなるだけです。" },
        { t: "「公平に判定してください」と、指示に書き足す", why: "書き足すだけでは、癖が直ったかどうか分かりません。順番を替えて、もう一度測る必要があります。" },
        { t: "迷ったときは、長く書いてある案を選ばせる", why: "長さは出来ばえを表しません。豆LLMの審判も、無難な文を足しただけの話にだまされました。" },
      ] },
    ],

    explain: {
      prompt: "上司に「新しいモデルは試験で2点高いから、すぐに乗り換えよう」と言われました。2〜3文で、先に確かめることを説明してください。",
      points: ["点数には誤差があり、問題が少ないと、2点の差は運でも出る", "問題がもれていたり、採点に癖があったりすると、点数は実力とずれる", "自分の用途の問題を両方に解かせ、速さや費用などの条件と合わせて選ぶ"],
      model: "2点の差は、問題が少ないと運でも出るので、まず同じ問題を両方に解かせて、差が本物かを確かめます。公開された試験は問題が学習データにもれていることもあるため、うちの仕事から作った問題で測るのが確実です。そのうえで、速さや費用、データを外に出せるかという条件に合うほうを選びましょう。",
    },

    sources: [
      { t: "Anthropic（2024）, A statistical approach to model evaluations（正答率の誤差、同じ問題での比べ方）", u: "https://www.anthropic.com/research/statistical-approach-to-model-evals" },
      { t: "NIST/SEMATECH, e-Handbook of Statistical Methods（図の帯に使った、割合の信頼区間）", u: "https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm" },
      { t: "Zhang ほか（2024）, A Careful Examination of Large Language Model Performance on Grade School Arithmetic（GSM1k）", u: "https://arxiv.org/abs/2405.00332" },
      { t: "OpenAI（2026）, Why we no longer evaluate SWE-bench Verified", u: "https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" },
      { t: "Zheng ほか（2023）, Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena（審判の一致率と癖）", u: "https://arxiv.org/abs/2306.05685" },
      { t: "Chiang ほか（2024）, Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference", u: "https://arxiv.org/abs/2403.04132" },
      { t: "Ragas 公式文書, Faithfulness（忠実性の定義）", u: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/" },
      { t: "Claude 公式文書, Choosing the right model（性能・速さ・費用と、自分用の問題集）", u: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model" },
      { t: "Anthropic（2026）, Demystifying evals for AI agents（20〜50問から始める助言）", u: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents" },
    ],
  });
})((globalThis.Mame ??= {}));
