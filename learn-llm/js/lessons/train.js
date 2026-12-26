/* train 間違いから学ぶ
   通しの絵は「損失の高さ」。どの節でも、損失は鉛筆の斜線、モデルの答えは朱、学ぶ人が動かすものと学習データは藍で描く。
     1節 文の上に並ぶ損失の塔 (1段は、確率が半分になった印) → 2節 損失の谷を下る玉と、谷の床の下で切れ目をくらべる予想の帯と学習データ
     → 3節 ページの中で学習させる小さなモデル (2段で下がる線と、いま書いた1文) → 4節 豆LLMの記録 (同じ塔と、同じ横軸に立つ正解の棒)
   図に出る数は、どれもその場で計算した値。2節だけは重み1個の模型で、図の中に「模型」と書いてある。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;
  const cx = (...a) => a.filter(Boolean).join(" ") || null;
  const pc = (p) => fmt.pct(p, p < 0.1 || (p > 0.99 && p < 0.9999) ? 1 : 0); // 99.5%を「100%」に丸めない
  /** 塔の段の数。1段は、正解の確率が半分になった印 */
  const steps = (n) => (n < 0.05 ? "0段" : n.toFixed(1) + "段");
  let uid = 0;

  /** 0から1までを、ms かけて渡す。動きを減らす設定では、すぐ1にする。ok() が偽になったら止めて、偽を返す */
  const glide = (ms, draw, ok) => new Promise((done) => {
    if (!ok()) return done(false);
    if (M.calm() || !ms) { draw(1); return done(true); }
    const t0 = performance.now(), tick = () => {
      if (!ok()) return done(false);
      const t = Math.min(1, (performance.now() - t0) / ms);
      draw(t);
      if (t < 1) requestAnimationFrame(tick); else done(true);
    };
    requestAnimationFrame(tick);
  });

  /** 図に重ねる、見えないつまみ。box のどこを押しても、横になぞっても動く。キーボードでは矢印キーで動く。
      a と b は、いちばん小さい値と大きい値の、横の位置 (box の幅を1とした所)。等間隔でないときは、near(横の位置) で値を決める。on(偽) で、触れなくする */
  const rail = (box, { label, min, max, step, value, a, b, near, say, onInput }) => {
    const input = h("input.l-train-rail", { type: "range", min, max, step, value, "aria-label": label });
    const set = (v) => { input.value = v; input.setAttribute("aria-valuetext", say(+input.value)); };
    const tell = () => { set(+input.value); onInput(+input.value); };
    const move = (e) => {
      const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, t = (x - a) / (b - a), v = near ? near(x) : min + Math.round((Math.max(0, Math.min(1, t)) * (max - min)) / step) * step;
      if (Math.abs(v - +input.value) > step / 2) { input.value = v; tell(); }
    };
    input.addEventListener("input", tell);
    const drag = M.fig.drag(box, move, { can: () => !input.disabled, start: () => input.focus({ preventScroll: true }) });
    box.append(input);
    set(value);
    return { input, set, get value() { return +input.value; }, on(v) { input.disabled = !v; input.hidden = !v; box.classList.toggle("l-train-live", v); if (!v) drag.stop(); } };
  };
  /** 仕事の終わりを待つ。1秒を超えたときだけ、待つわけを結果の所に書く。途中で止まったら、偽を返す */
  const patient = async (ctx, job, ok, why) => { const t = setTimeout(() => { if (ok()) ctx.result(why); }, 1000); try { return !!(await job) && ok(); } finally { clearTimeout(t); } };
  /** 続けて動かしているあいだは待ち、止まってから1度だけ呼ぶ (通り過ぎただけで、めあてが済まないようにする) */
  const rest = (ctx, fn, ms = 380) => { let t; const go = (...x) => { clearTimeout(t); t = setTimeout(() => { if (!ctx.signal.aborted) fn(...x); }, ms); }; go.stop = () => clearTimeout(t); return go; };

  M.css("train", `
.l-train-rail { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
.l-train-rail[hidden] { display: none; }
.l-train-live { touch-action: pan-y; cursor: ew-resize; -webkit-user-select: none; user-select: none; }

/* 損失の塔 */
.l-train-tower { display: block; box-sizing: border-box; height: calc(var(--n) * var(--u)); border: 1.4px solid var(--pencil); border-bottom: 0; background: repeating-linear-gradient(to top, transparent 0 calc(var(--u) - 1.4px), var(--pencil) calc(var(--u) - 1.4px) var(--u)), var(--hatch-ink), var(--sheet); transition: height .45s var(--ease); }
.on > .l-train-tower { background: repeating-linear-gradient(to top, transparent 0 calc(var(--u) - 1.6px), var(--sheet) calc(var(--u) - 1.6px) var(--u)), var(--pencil); }
.l-train-odds { position: relative; height: 70px; }
.l-train-bar { display: flex; height: 38px; border: 1.6px solid var(--pencil); border-radius: 3px 5px 4px 3px; background: var(--sheet); overflow: hidden; }
.l-train-bar > span { flex: none; display: grid; place-items: center; min-width: 0; overflow: hidden; border-right: 1.2px solid var(--pencil2); background: var(--shu-wash); font: 600 var(--fs-note)/1 var(--head); white-space: nowrap; }
.l-train-bar > .down { writing-mode: vertical-rl; font-size: var(--fs-tick); }
.l-train-bar > .ok { min-width: 2px; border: 0; background: var(--shu); color: var(--sheet); }
.l-train-bar > .rest { flex: 1; border: 0; background: none; font-size: var(--fs-tick); color: var(--ink2); }
.l-train-cap { position: absolute; left: 0; bottom: 0; display: flex; align-items: baseline; gap: 6px; font: 600 var(--fs-note)/1.4 var(--head); color: var(--ink2); }
.l-train-cap b { font: 700 var(--fs-note)/1 var(--mono); color: var(--shu-ink); }
.l-train-when { position: absolute; right: 0; bottom: 0; padding: 0 7px; border: 1.6px solid var(--pencil); border-radius: var(--wob-s); background: var(--sheet); font: 700 var(--fs-note)/20px var(--head); }
.l-train-when.done { background: var(--pencil); color: var(--sheet); }
.l-train-knob { position: absolute; bottom: 0; left: clamp(0px, calc(var(--p) * 100% - 32px), calc(100% - 64px)); width: 64px; border-radius: var(--wob-s); background: var(--ai); color: var(--on-ai); font: 700 var(--fs-note)/23px var(--mono); text-align: center; }
.l-train-edge { position: absolute; left: calc(var(--p) * 100%); top: -3px; bottom: 21px; width: 4px; margin-left: -2px; border-radius: 2px; background: var(--ai); }
.l-train-odds:has(input:focus-visible) .l-train-knob, .l-train-city:has(input:focus-visible) { outline: 3px solid var(--ai); outline-offset: 3px; }
.l-train-odds:not(.l-train-live) :is(.l-train-knob, .l-train-edge), .l-train-odds.l-train-live :is(.l-train-cap, .l-train-when) { display: none; }
.l-train-city { --u: 16px; position: relative; }
.l-train-towers { position: relative; z-index: 0; display: grid; grid-template-columns: repeat(17, minmax(0, 1fr)); align-items: end; height: calc(var(--u) * 8.95 + 21px); border-bottom: 2px solid var(--pencil); }
.l-train-towers > div { padding-inline: 1px; }
.l-train-towers.wave .l-train-tower { transition-delay: calc(var(--k) * 32ms); }
.l-train-towers.held .l-train-tower { transition-duration: .1s; }
.l-train-towers .dim { opacity: .38; }
.l-train-tip { position: absolute; left: clamp(0px, calc(var(--x) * 100% - 27px), calc(100% - 54px)); bottom: calc(var(--n) * var(--u) + 2px); width: 54px; font: 700 var(--fs-note)/20px var(--mono); text-align: center; text-shadow: 0 0 2px var(--sheet), 0 0 3px var(--sheet), 0 0 4px var(--sheet); transition: bottom .45s var(--ease); }
.held .l-train-tip { transition-duration: .1s; }
.l-train-live .l-train-tip { margin-bottom: 1px; text-shadow: none; border-radius: var(--wob-s); background: var(--ai); color: var(--on-ai); }
.l-train-live .l-train-tip::before, .l-train-live .l-train-tip::after { content: ""; position: absolute; top: 4px; border: 6px solid transparent; }
.l-train-live .l-train-tip::before { right: calc(100% + 1px); border-right-color: var(--ai); }
.l-train-live .l-train-tip::after { left: calc(100% + 1px); border-left-color: var(--ai); }
.l-train-names { display: grid; grid-template-columns: repeat(17, minmax(0, 1fr)); height: 89px; align-items: start; justify-items: center; }
.l-train-name { width: 19px; min-height: 25px; padding: 4px 0 3px; border: 1.3px solid var(--pencil2); border-top: 0; border-radius: 0 0 5px 4px; background: var(--sheet); writing-mode: vertical-rl; font: 600 var(--fs-note)/16.4px var(--head); white-space: nowrap; }
.l-train-name.read { border-bottom: 3px solid var(--ai); }
.l-train-name.on { border-color: var(--shu); background: var(--shu); color: var(--sheet); }
.l-train-name.later { border-style: dashed; color: var(--ink2); }
.l-train-scale { position: absolute; left: calc(14 / 17 * 100% + 3px); bottom: 0; z-index: -1; }
.l-train-scale span { position: absolute; left: 0; bottom: calc(var(--n) * var(--u) - 9px); padding-left: 25px; font: 400 var(--fs-tick)/18px var(--mono); color: var(--ink2); white-space: nowrap; }
.l-train-scale span::before { content: ""; position: absolute; left: 0; top: 9px; width: 22px; border-top: 1.4px solid var(--pencil2); }
@container stage (min-width: 480px) { .l-train-city { --u: 21px; } .l-train-name { width: 24px; } }
.l-train-fig { position: relative; width: 100%; max-width: 460px; margin-inline: auto; }
.l-train-fig > svg { width: 100%; height: auto; }
.l-train-fig text { font: 600 var(--fs-note) var(--head); fill: var(--ink); }
.l-train-fig text:not(.halo) { stroke: none; }
.l-train-fig text.tick { font-size: var(--fs-tick); }
.l-train-fig text.num { font: 400 var(--fs-tick) var(--mono); fill: var(--ink2); }
.l-train-fig text.ai { fill: var(--ai); }
.l-train-fig text.shu { fill: var(--shu-ink); }
.l-train-fig text.soft { fill: var(--ink2); }
.l-train-fig text.white { fill: var(--sheet); }
.l-train-fig text.onai { fill: var(--on-ai); }
.l-train-fig text.halo { paint-order: stroke; stroke: var(--sheet); stroke-width: 5px; stroke-linejoin: round; }
.l-train-fig .block { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.2; }
.l-train-fig .block.fill { fill: var(--pencil); }

/* 谷 */
.l-train-fig .slope { stroke-width: 2.6; }
.l-train-fig .hop { stroke: var(--shu); stroke-width: 1.7; }
.l-train-fig .foot { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.7; }
.l-train-fig .ball { fill: var(--shu); stroke: var(--sheet); stroke-width: 2; }
.l-train-fig .drop { stroke: var(--shu); stroke-width: 1.5; }
.l-train-fig .loss { stroke-width: 5; }
.l-train-fig .said { fill: var(--shu-wash); }
.l-train-fig .frame { fill: none; stroke: var(--pencil); stroke-width: 1.6; }
.l-train-fig .slip { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.5; }
.l-train-fig .slip.old { fill: var(--ai-wash); }
.l-train-fig .pull { fill: var(--ai); stroke: none; }
.l-train-fig .grip { stroke: var(--ai); stroke-width: 4; }
.l-train-fig:has(input:focus-visible) rect.pull { outline: 3px solid var(--ai); outline-offset: 2px; }
.l-train-fig .step rect { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; stroke-dasharray: 4 4; }
.l-train-fig .step.lit rect { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.7; stroke-dasharray: none; }
.l-train-fig .step.here rect { fill: var(--pencil); }
.l-train-fig .step.here > text { fill: var(--sheet); }
.l-train-fig .badge circle { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-train-fig .wire { stroke: var(--ai); stroke-width: 2.4; }
.l-train-fig .grab { fill: var(--sheet); stroke: var(--ai); stroke-width: 3.6; }

/* ページの中の学習 */
.l-train-fig .tile { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-train-fig .tile.shu { stroke: var(--shu); }
.l-train-fig .tile.ai { stroke: var(--ai); }
.l-train-fig .tile.fix { fill: var(--ai-wash); }
.l-train-fig .under { stroke-width: 3; }
.l-train-fig .link { stroke-width: 2.6; }
.l-train-fig .link.ng { stroke: var(--pencil); stroke-width: 1.7; stroke-dasharray: 5 4; }
.l-train-fig .cross { stroke: var(--pencil); stroke-width: 3; }
.l-train-fig .yes { fill: var(--sheet); stroke: var(--shu); stroke-width: 3; }
.l-train-fig .bad { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1; }
.l-train-fig .form { fill: var(--cell); stroke: var(--pencil2); stroke-width: 1; }
.l-train-fig .good { fill: var(--shu); stroke: var(--shu); stroke-width: 1; }
.l-train-fig .curve { stroke-width: 2.8; }
.l-train-fig .rule { stroke: var(--line); stroke-width: 1.2; }
.l-train-fig .now { stroke: var(--ai); stroke-width: 3; }
.l-train-fig .box { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.6; }
.l-train-fig .box.new { stroke: var(--pencil2); stroke-dasharray: 5 4; }
.l-train-fig .dot { fill: var(--shu); }
.l-train-fig .fall { animation: l-train-fall .3s var(--ease); }
@keyframes l-train-fall { from { opacity: 0; transform: translateY(-26px); } }
@media (prefers-reduced-motion: reduce) { .l-train-fig .fall { animation: none; } .l-train-tower, .l-train-tip { transition: none; } }

/* 成長記録。左の列に名前、右の6列が6つの回 */
.l-train-log { --side: 70px; --u: 10.4px; --h: 2.25px; display: grid; gap: 6px; }
.l-train-years { display: grid; grid-template-columns: var(--side) repeat(6, minmax(0, 1fr)); gap: 0 3px; align-items: end; }
.l-train-side { display: grid; gap: 14px; font: 600 var(--fs-note)/26px var(--head); }
.l-train-side b { font: inherit; font-size: var(--fs-tick); color: var(--ink2); }
.l-train-year { display: grid; align-content: end; min-width: 0; min-height: calc(var(--u) * 8.9 + 46px); padding: 0; border: 0; background: none; color: var(--ink); cursor: pointer; }
.l-train-year:disabled { cursor: default; }
.l-train-year .l-train-tower { margin-inline: 6px; }
.l-train-loss { font: 400 var(--fs-tick)/19px var(--mono); color: var(--ink2); text-align: center; }
.l-train-year > b { border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-tick)/23px var(--head); white-space: nowrap; text-align: center; }
.l-train-year:disabled > b, div.l-train-year > b { border-color: transparent; background: none; color: var(--ink2); }
.l-train-year.on > b { background: var(--ai); border-color: var(--ai); color: var(--on-ai); }
.l-train-year.on:disabled > b { background: var(--pencil); border-color: var(--pencil); color: var(--sheet); }
.l-train-year:hover:not(:disabled, .on) > b { background: var(--ai-wash); }
.l-train-year:focus-visible, .l-train-row:focus-visible { outline: 3px solid var(--ai); outline-offset: 2px; }
.low .l-train-tower { height: 0; transition: none; }
.l-train-rows { display: grid; gap: 4px; }
.l-train-head { display: flex; justify-content: space-between; font: 600 var(--fs-tick)/18px var(--head); color: var(--ai); }
.l-train-head b { font: inherit; color: var(--shu-ink); }
.l-train-row { display: grid; grid-template-columns: var(--side) repeat(6, minmax(0, 1fr)); gap: 0 3px; align-items: end; width: 100%; min-height: 44px; padding: 0; border: 0; border-bottom: 2px solid var(--pencil); background: none; color: var(--ink); text-align: left; cursor: pointer; }
.l-train-row:disabled { cursor: default; }
.l-train-row .who { align-self: center; display: grid; gap: 2px; margin-right: 3px; font: 600 var(--fs-note)/1.2 var(--head); color: var(--ai); white-space: nowrap; }
.l-train-row .who i { height: 7px; width: calc(var(--w) * (var(--side) - 10px)); min-width: var(--m); background: var(--ai); }
.l-train-row .cell { position: relative; height: calc(var(--h) * 16); }
.l-train-row .fill { position: absolute; inset: auto 5px 0; height: calc(var(--n) * var(--h)); border: 1.4px solid var(--shu); border-bottom: 0; background: var(--hatch-shu); transition: height .4s var(--ease); }
.l-train-row .todo .fill { height: 100%; border: 1.4px dashed var(--pencil2); border-bottom: 0; background: none; transition: none; }
.l-train-row .cell b { position: absolute; left: 0; right: 0; bottom: calc(var(--n) * var(--h) + 1px); font: 700 var(--fs-note)/17px var(--mono); color: var(--shu-ink); text-align: center; }
.l-train-row .tall b { bottom: calc(var(--n) * var(--h) - 20px); color: var(--sheet); }
.l-train-row.on .fill { background: var(--shu); }
.l-train-row.on .todo .fill { background: none; border-color: var(--pencil); }
button.l-train-row:enabled .who { padding: 3px 0 4px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); justify-items: center; }
button.l-train-row:enabled .who i { justify-self: start; margin-left: 5px; width: calc(var(--w) * (var(--side) - 16px)); }
button.l-train-row.on:enabled .who { background: var(--ai); color: var(--on-ai); }
button.l-train-row.on:enabled .who i { background: var(--on-ai); }
.l-train-sum { max-width: 460px; margin-inline: auto; }
.l-train-log.small { --u: 4px; --h: 1.15px; gap: 2px; }
.l-train-log.small .l-train-year { min-height: 0; }
.l-train-log.small .l-train-side { gap: 0; line-height: 21px; }
.l-train-log.small .l-train-year > b { line-height: 18px; border-width: 1px; }
.l-train-log.small .l-train-row { min-height: 21px; cursor: default; }
.l-train-log.small .l-train-rows { gap: 2px; }
.l-train-log.small .who { font-size: var(--fs-tick); line-height: 1.1; gap: 1px; }
.l-train-log.small .who i { height: 4px; }
.l-train-log.small .cell b { display: none; }
@container stage (min-width: 480px) { .l-train-log:not(.small) { --side: 88px; --u: 14.5px; --h: 3.4px; gap: 10px; } }
@media (max-width: 380px) { .l-train-city { --u: 14.8px; } .l-train-log:not(.small) { --side: 67px; --u: 7.2px; gap: 4px; } .l-train-year > b, .l-train-row .who { letter-spacing: -.04em; } }
@media (prefers-reduced-motion: reduce) { .l-train-row .fill { transition: none; } }
`);

  /* ================================================================ 1節 損失の塔 */

  const TEXT = "ある日、太郎は川へ行きました。川で太郎は大きな魚をつりました。";
  /** その文を採点する。正解のトークンごとに、付けた確率 p と、塔の段の数 n (確率が半分になるたびに1段) を返す */
  const grade = (model, tok, text) => {
    const ids = [tok.bos, ...tok.encode(text)];
    return model.run(ids.slice(0, -1), { all: true }).all.map((z, i) => { const probs = M.softmax(z), p = probs[ids[i + 1]]; return { id: ids[i + 1], t: tok.vocab[ids[i + 1]], probs, p, n: -Math.log2(p) }; });
  };

  /** まとめの図: 小さな塔の並びを、2段に重ねる。rows: [{ name, m }]、notes: { 番号: 残った理由 } */
  const skyline = (rows, notes) => {
    const U = 5.4, X0 = 62, W = 351, w = (W - X0) / rows[0].m.length, H = 46, kids = [];
    rows.forEach(({ name, m }, r) => {
      const y = 54 + r * H, top = Math.max(...m.map((x) => x.n));
      kids.push(s("text", { x: 0, y: y - 4 }, name));
      m.forEach((x, i) => {
        for (let k = 0; k < x.n - 0.05; k++) { const hh = Math.min(1, x.n - k) * U; kids.push(s("rect", { class: "block" + (r && top - x.n < 0.01 ? " fill" : ""), x: X0 + i * w + 1.5, y: y - k * U - hh, width: w - 3, height: hh })); }
        if (r && notes[i]) kids.push(s("text", { class: "tick", x: X0 + (i + 0.5) * w, y: y + 17, "text-anchor": "middle" }, notes[i]));
      });
      kids.push(M.stroke(M.pen("sky" + r).line(X0 - 4, y, W, y, 0.6)));
    });
    return h("div.l-train-fig", M.sketch(W, 54 + H + 22, { label: `学習前は、どの札の塔も高い。学習後は、${Object.values(notes).join("、")}の所にだけ塔が残る` }, kids));
  };

  const lossScene = async (ctx) => {
    const st = ctx.state, tok = ctx.tok, base = await ctx.model("base");
    const raw = (st.raw ??= grade(M.freshModel(base.cfg, 1), tok, TEXT)), wise = (st.wise ??= grade(base, tok, TEXT)), N = raw.length;
    const FISH = raw.findIndex((x) => x.t === "魚"), WHO = raw.findIndex((x) => x.t === "太郎"), WHO2 = raw.findIndex((x, i) => i > WHO && x.t === "太郎"), WHERE = raw.findIndex((x) => x.t === "川"), KIND = raw.findIndex((x) => x.t === "大きな");
    st.seen ??= []; // 4枚目で、止まって見た塔

    const bar = h("div.l-train-bar"), cap = h("p.l-train-cap"), when = h("b.l-train-when"), knob = h("b.l-train-knob"), odds = h("div.l-train-odds", { role: "group", "aria-label": "候補の確率の帯" }, bar, cap, when, h("i.l-train-edge"), knob);
    const cols = raw.map((_, k) => h("div", { style: { "--k": k, "--n": 0 } }, h("i.l-train-tower"))), names = raw.map((x) => h("span.l-train-name", x.t)), tip = h("b.l-train-tip");
    const scale = h("div.l-train-scale", { "aria-hidden": "true" }, Array.from({ length: 9 }, (_, k) => h("span", { style: { "--n": k + 1 } }, pc(2 ** -(k + 1)))));
    const towers = h("div.l-train-towers", cols, tip, scale), city = h("div.l-train-city", towers, h("div.l-train-names", names));
    const main = F.scene("train-loss", odds, city), sum = skyline([{ name: "学習前", m: raw }, { name: "学習後", m: wise }], { [WHO]: "だれ", [WHERE]: "どこ", [KIND]: "どんな" });
    const el = h("div", main, sum);

    /** 帯: 正解の分をべた塗りで先頭に置き、ほかの候補を確率の高い順に続ける。free なら、正解の分だけを見せる */
    const band = (x, p, free) => {
      const W = bar.clientWidth || 348, list = free ? [] : M.top(x.probs, 24).filter((c) => c.id !== x.id && c.p >= 0.022);
      const seg = (t, q, cls) => { const w = q * W, n = [...t].length, flat = n * 16 + 4 <= w, down = !flat && w >= 16 && n * 14 <= 34; return h("span", { class: cx(cls, down && "down"), style: { width: q * 100 + "%" } }, (flat || down) && t); };
      const left = 1 - p - list.reduce((a, c) => a + c.p, 0);
      put(bar, seg(x.t, p, "ok"), list.map((c) => seg(tok.vocab[c.id], c.p, "")), left > 0.02 && h("span.rest", left > 0.3 && `ほかの${x.probs.length - 1 - list.length}個`));
      put(cap, "正解の", F.tk(x.t, "auto sm"), "に", h("b", F.pct(p)));
      odds.style.setProperty("--p", p); knob.textContent = pc(p);
    };
    /** いまの状態を、そのまま絵にする。m 採点 / at 見ている札 / upto ここまで採点した / free 学ぶ人が決めた確率 */
    const draw = ({ m, at, upto = N - 1, free = null, dim = false }) => {
      const x = m[at], p = free ?? x.p, n = -Math.log2(p);
      cols.forEach((c, k) => { c.style.setProperty("--n", k > upto ? 0 : (k === at ? n : m[k].n).toFixed(3)); c.className = cx(k === at && "on", dim && k !== at && "dim") || ""; });
      names.forEach((e, k) => (e.className = cx("l-train-name", k < at && "read", k === at && "on", k > at && "later")));
      tip.textContent = steps(n); tip.style.setProperty("--x", (at + 0.5) / N); tip.style.setProperty("--n", n.toFixed(3));
      scale.hidden = free == null;
      when.textContent = m === raw ? "学習前" : "学習後"; when.classList.toggle("done", m !== raw);
      band(x, p, free != null);
      return n;
    };

    let turn = 0;
    const calm = () => { towers.classList.remove("wave", "held"); };
    /** 1枚目: 左から順に読ませて、1つずつ採点する */
    const build = async (me) => {
      for (let k = 0; k < N; k++) { if (me !== turn || ctx.signal.aborted) return; draw({ m: raw, at: k, upto: k }); await M.sleep(78); }
      if (me === turn && !ctx.signal.aborted) draw({ m: raw, at: FISH });
    };

    // 2枚目: 帯の端を引いて、「魚」の確率を変える
    const hold = rest(ctx, (n, p) => {
      if (ctx.at !== 1) return;
      if (Math.abs(n - raw[FISH].n / 2) <= 0.62) ctx.done("half");
      if (n >= 0.86 && n <= 1.15) ctx.done("one");
      if (p > 0.999) ctx.result(h("i", "100%"), "なら、塔は0段。満点です。");
      else if (n < 0.05) ctx.result(h("i", pc(p)), "で、塔はほぼ0段。満点に近づきました。");
      else if (n <= 1.15 && n >= 0.86) ctx.result(h("i", pc(p)), `で、残り${steps(n)}。確率が半分になるたびに、塔は1段ずつ高くなります。`);
      else if (n > 6) ctx.result(h("i", pc(p)), `では、塔は${steps(n)}。もう少し右へ引いてみてください。`);
      else if (n > 1.15) ctx.result(h("i", pc(p)), `に上げただけで、${steps(raw[FISH].n)}の塔が`, `${steps(n)}に縮みました。`);
      else ctx.result(h("i", pc(p)), `で、塔は${steps(n)}。1段より低くなりました。`);
    });
    const pull = rail(odds, { label: "正解の「魚」に付ける確率", min: 0, max: 1, step: 0.005, value: 0, a: 0, b: 1, say: (v) => { const p = Math.max(raw[FISH].p, v); return `${pc(p)}。塔は${steps(-Math.log2(p))}`; }, onInput: (v) => {
      st.p = Math.max(raw[FISH].p, v); towers.classList.add("held");
      hold(draw({ m: raw, at: FISH, upto: FISH, free: st.p, dim: true }), st.p);
    } });

    // 4枚目: 塔をなぞって、候補の割れ方を見る
    const tell = (k) => {
      const x = wise[k], p = h("b", F.pct(x.p)), other = M.top(x.probs, 4).filter((c) => c.id !== x.id && c.p >= 0.05).slice(0, 2).map((c) => `「${tok.vocab[c.id]}」`); // 5%に届かない候補は、割れているとは言わない
      if (k === WHO) return ctx.result("1つ目の「太郎」は", p, `。だれの話かは、${W16}人にほぼ同じだけ割れています。`);
      if (k === WHO2) return ctx.result("2つ目の「太郎」は", p, "。もう前に書いてあるので、迷いません。");
      if (x.p > 0.95 || !other.length) return ctx.result(`「${x.t}」は`, p, "。ここまで読めば、ほぼ決まっています。");
      ctx.result(`「${x.t}」は`, p, `。${other.join("や")}にも割れています。`);
    };
    const W16 = M.data.world?.names?.length ?? 16;
    const stay = rest(ctx, (k) => {
      if (ctx.at !== 3) return;
      if (!st.seen.includes(k)) st.seen.push(k);
      if (st.seen.includes(WHO) && st.seen.includes(WHO2)) ctx.done("taro");
      if (k === WHERE) ctx.done("place");
      tell(k);
    }, 320);
    const trace = rail(city, { label: "見る札", min: 0, max: N - 1, step: 1, value: WHO, a: 0.5 / N, b: 1 - 0.5 / N, say: (k) => `${wise[k].t}。正解に付けた確率は${pc(wise[k].p)}。塔は${steps(wise[k].n)}`, onInput: (k) => { st.k = k; calm(); draw({ m: wise, at: k }); stay(k); } });

    const said = () => {
      const x = wise[WHO], n = steps(x.n), g = ctx.guess("top");
      if (g === 0) ctx.result("予想どおり、1つ目の「太郎」が", h("b", n), "。だれの話かは、まだ決まっていないからです。");
      else if (g === 1) ctx.result(`「大きな」は${steps(wise[KIND].n)}。もっと高いのは、だれの話か決まらない「太郎」の`, h("b", n), "です。");
      else ctx.result(`「魚」は${steps(wise[FISH].n)}で、ほぼ当たり。残るのは、だれの話か決まらない「太郎」の`, h("b", n), "です。");
    };

    return {
      el,
      to(i, { from } = {}) {
        const me = ++turn;
        hold.stop(); stay.stop(); calm();
        main.hidden = i === 4; sum.hidden = i !== 4;
        pull.on(i === 1); trace.on(i === 3);
        if (i === 0) { if (from == null && !M.calm()) return void build(me); draw({ m: raw, at: FISH }); }
        if (i === 1) { st.p ??= raw[FISH].p; pull.set(st.p <= raw[FISH].p ? 0 : st.p); draw({ m: raw, at: FISH, upto: FISH, free: st.p, dim: true }); }
        if (i === 2) { if (ctx.guess("top") != null) { draw({ m: wise, at: WHO }); said(); } else draw({ m: raw, at: FISH }); }
        if (i === 3) { st.k ??= WHO; trace.set(st.k); draw({ m: wise, at: st.k }); }
      },
      async pick() {
        const me = ++turn;
        towers.classList.add("wave");
        draw({ m: wise, at: WHO });
        await M.sleep(M.calm() ? 0 : 1000);
        if (me !== turn || ctx.signal.aborted) return;
        calm(); said();
      },
    };
  };

  /* ================================================================ 2節 損失の谷 (重み1個の模型) */

  const sig = (w) => 1 / (1 + Math.exp(-w)), logit = (p) => Math.log(p / (1 - p));
  /** 「900円」に p を付けたときの損失。r は、学習データのうち「900円」の割合 */
  const cost = (p, r) => -((r > 0 ? r * Math.log(p) : 0) + (r < 1 ? (1 - r) * Math.log(1 - p) : 0));
  /** 重み1個の模型を、傾きと逆の向きへ、学習率 lr で n 回動かす。動くたびの確率の並びを返す */
  const descend = (r, lr, n, p0) => { const out = [p0]; let w = logit(p0); for (let i = 0; i < n; i++) { w -= lr * (sig(w) - r); out.push(sig(w)); } return out; };
  const START = 0.1, TEN = 10, LR = [0.3, 0.5, 1, 2, 3, 4, 5, 6, 8, 12], HOPS = 12;
  const NEAR = 0.015; // これより近ければ、谷底に着いたとみなす
  const AXIS = 140; // 「重み」の名札のまん中。玉が止まる所 (35・95・246) と、「模型の予想」の名札をよける

  /** 谷の図。左右が重み (目盛りは、その重みの模型が「900円」に付ける確率)、高さが損失。谷の床が模型の予想の帯で、その下に学習データ10文を、同じ幅で置く。
      high 谷の高さ / K 損失1あたりの高さ / data 学習データの札の高さ (字を入れるなら40) */
  const valley = ({ high = 226, K = 88, data = 40, tag = "模型（重み1個）" } = {}) => {
    const W = 351, y0 = high, X = (p) => p * W, Y = (l) => Math.max(6, y0 - l * K), P = M.pen("valley"), id = "l-train-cut" + ++uid, yb = y0 + 22, yd = yb + 35;
    const curve = s("path.slope"), area = s("path"), trail = s("g"), more = s("g"), over = s("g"), drop = s("path.drop"), ball = s("circle.ball", { r: 9.5 });
    const said = s("rect.said", { x: 0, y: yb, height: 28 }), oldHatch = s("path.shu.thin", { d: P.hatch(0, yb, W, 28, 6.5) }), oldCut = s("rect", { y: yb, height: 28 }), frame = s("path.frame", { d: P.rect(1, yb, W - 2, 28, 0.6) }), edge = s("path.shu", { "stroke-width": 2.4 });
    const tNew = s("text", { y: yb + 20, "text-anchor": "middle", class: "halo" }), tOld = s("text", { y: yb + 20, "text-anchor": "middle", class: "halo" }), whose = s("text", { class: "shu tick", y: y0 + 16 }, "模型の予想");
    const slips = Array.from({ length: TEN }, (_, i) => { const x = (i * W) / TEN, box = s("rect", { x: x + 1.5, y: yd, width: W / TEN - 3, height: data, rx: 2.5 }), a = s("text", { class: "tick", x: x + W / TEN / 2, y: yd + 16, "text-anchor": "middle" }), b = s("text", { class: "num", x: x + W / TEN / 2, y: yd + 33, "text-anchor": "middle" }); return { g: s("g", box, data > 30 && [a, b]), box, a, b }; });
    const name = s("text", { class: "halo", x: data > 30 ? 46 : 7, y: y0 - 9 }, "損失"), row = s("g", slips.map((x) => x.g)), axis = s("g", [-1, 1].map((k) => M.stroke(M.pen("axis" + k).arrow(AXIS + k * 19, y0 + 11, AXIS + k * 39, y0 + 11, 7), "thin")), s("text", { class: "halo", x: AXIS, y: y0 + 16, "text-anchor": "middle" }, "重み"));
    const svg = M.sketch(W, yd + data + 26, { label: "損失の谷と、模型の予想と、学習データ" },
      s("defs", s("clipPath", { id }, area), s("clipPath", { id: id + "b" }, oldCut), s("clipPath", { id: id + "c" }, s("rect", { x: -4, y: 2, width: W + 8, height: y0 }))),
      s("g", { "clip-path": `url(#${id})` }, M.stroke(M.pen("vhatch").hatch(0, 2, W, y0 - 2, 7.5), "thin soft")),
      M.stroke(M.pen("vfloor").line(0, y0, W, y0, 0.5)), s("g", { "clip-path": `url(#${id}c)` }, curve), name, more, trail,
      tag && s("text", { class: "tag soft", x: W - 2, y: 18, "text-anchor": "end" }, tag),
      whose, said, s("g", { "clip-path": `url(#${id}b)` }, oldHatch), frame, drop, edge, axis, tNew, tOld, row, ball, over);
    const now = { r: 0.7, p: START };
    const place = (p, r) => [X(p), Y(cost(p, r))];
    const word = (name, p, w) => (w > 92 ? `${name} ${pc(p)}` : w > 34 ? pc(p) : "");
    /** 玉と、模型の予想の帯 */
    const at = (p, y) => {
      now.p = p;
      const [x, yy] = place(p, now.r);
      ball.setAttribute("cx", x); ball.setAttribute("cy", y ?? yy);
      drop.setAttribute("d", `M${x} ${(y ?? yy) + 9}V${yb}`); edge.setAttribute("d", `M${x} ${yb}V${yb + 28}`);
      const left = p > 0.76; // 名札は、玉から下りる線と重ならない側に置く
      whose.setAttribute("x", left ? 1 : W - 1); whose.setAttribute("text-anchor", left ? "start" : "end");
      said.setAttribute("width", x); oldCut.setAttribute("x", x); oldCut.setAttribute("width", Math.max(0, W - x));
      tNew.textContent = word("900円", p, x); tNew.setAttribute("x", x / 2);
      tOld.textContent = word("500円", 1 - p, W - x); tOld.setAttribute("x", (W + x) / 2); tOld.setAttribute("class", "halo" + (W - x < 48 ? " tick" : ""));
      svg.setAttribute("aria-label", `重み1個の模型。学習データは「900円」が${Math.round(now.r * TEN)}文、「500円」が${TEN - Math.round(now.r * TEN)}文。模型の予想は「900円」${pc(p)}、「500円」${pc(1 - p)}。損失は${cost(p, now.r).toFixed(2)}`);
    };
    /** 谷の形と、データの札 */
    const land = (r) => {
      now.r = r;
      const pts = Array.from({ length: 121 }, (_, i) => { const p = 0.006 + (0.988 * i) / 120; return [X(p), y0 - cost(p, r) * K]; }), d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${Math.max(-60, y).toFixed(1)}`).join("");
      curve.setAttribute("d", d); area.setAttribute("d", `${d}L${W} ${y0}L0 ${y0}Z`);
      const n = Math.round(r * TEN);
      slips.forEach((x, i) => { const old = i >= n; x.box.setAttribute("class", "slip" + (old ? " old" : "")); x.a.textContent = old ? "旧" : "新"; x.b.textContent = old ? "500" : "900"; });
    };
    /** 1歩ごとの弧。落ちた所に、小さな丸を残す */
    const arc = (a, b) => { const [x1, y1] = place(a, now.r), [x2, y2] = place(b, now.r), top = Math.min(y1, y2) - 9 - Math.min(40, Math.abs(x2 - x1) * 0.18); return { x1, y1, x2, y2, top, mx: (x1 + x2) / 2, my: 2 * top - (y1 + y2) / 2 }; };
    const hops = (path) => put(trail, path.slice(1).map((p, i) => { const q = arc(path[i], p); return Math.abs(q.x2 - q.x1) < 2.5 ? null : [s("path.hop", { d: `M${q.x1} ${q.y1}Q${q.mx} ${q.my} ${q.x2} ${q.y2}` }), s("circle.foot", { cx: q.x1, cy: q.y1, r: 2.8 })]; }));
    /** 玉を、弧にそって順に跳ばす */
    const roll = async (path, ms, ok) => {
      const move = path.slice(1).filter((p, i) => Math.abs(p - path[i]) > 0.004), one = ms / Math.max(1, move.length);
      for (let i = 1; i < path.length; i++) {
        const q = arc(path[i - 1], path[i]), far = Math.abs(path[i] - path[i - 1]) > 0.004;
        if (!(await glide(far ? one : 0, (t) => { const u = 1 - t; at(path[i - 1] + (path[i] - path[i - 1]) * t, u * u * q.y1 + 2 * u * t * q.my + t * t * q.y2); }, ok))) return false;
        hops(path.slice(0, i + 1));
      }
      at(path[path.length - 1]);
      return true;
    };
    land(0.7); at(START);
    return { svg, more, over, trail, name, row, W, X, Y, y0, yb, yd, now, land, at, hops, roll, clear: () => put(trail), arc, bottom: yd + data };
  };

  /** 図の中の番号。手順の札と、図の中の場所を、同じ番号で結ぶ */
  const badge = (n, x, y) => s("g.badge", s("circle", { cx: x, cy: y, r: 9 }), s("text", { class: "tick", x, y: y + 5, "text-anchor": "middle" }, n));

  const slopeScene = async (ctx) => {
    const st = ctx.state;
    const V = valley(), { svg, W, y0 } = V, wrap = h("div.l-train-fig", svg), P = M.pen("cycle");
    const what = s("text", { class: "ai tick", x: 1, y: V.bottom + 18 }, "学習データ（会費の10文）");
    svg.append(what);
    // 学習1回の4つの手順。右上のあいた所に、輪にして置く
    const NAMES = ["予想する", "損失を測る", "傾きを見る", "1歩動く"], CW = 108, CX = [108, 229], CY = [22, 80], CH = [[CX[0], CY[0]], [CX[1], CY[0]], [CX[1], CY[1]], [CX[0], CY[1]]];
    const chips = NAMES.map((t, i) => s("g", { class: "step" }, s("rect", { x: CH[i][0], y: CH[i][1], width: CW, height: 32, rx: 5 }), s("text", { x: CH[i][0] + 24, y: CH[i][1] + 22 }, t), badge(i + 1, CH[i][0] + 13, CH[i][1] + 16)));
    const MX = CX.map((x) => x + CW / 2), MY = CY.map((y) => y + 16), cycle = s("g", M.stroke(P.arrow(CX[0] + CW + 3, MY[0], CX[1] - 3, MY[0], 7)), M.stroke(P.arrow(MX[1], CY[0] + 35, MX[1], CY[1] - 3, 7)), M.stroke(P.arrow(CX[1] - 3, MY[1], CX[0] + CW + 3, MY[1], 7)), M.stroke(P.arrow(MX[0], CY[1] - 3, MX[0], CY[0] + 35, 7)), chips);
    svg.append(cycle);
    // 学習率のつまみ: 1歩目の着く所。そこを引くと、1歩の大きさが変わる
    const FIRST = LR.map((lr) => descend(0.7, lr, 1, START)[1]), mid = (x, w) => Math.max(w / 2 + 9, Math.min(W - w / 2 - 9, x));
    const lDot = s("circle.grab", { r: 7 }), lWire = s("path.wire"), lBox = s("rect.pull", { height: 26, rx: 6 }), lEar = s("path.pull"), lText = s("text", { class: "onai", "text-anchor": "middle" }), first = s("g", lWire, lEar, lBox, lDot, lText);
    const setFirst = (k) => {
      const x = V.X(FIRST[k]), y = V.Y(cost(FIRST[k], 0.7)), t = `学習率${LR[k]}`, w = 50 + String(LR[k]).length * 9 + 14, c = mid(x, w), top = Math.max(...[c - w / 2 - 8, c, c + w / 2].map((q) => V.Y(cost(Math.max(0.02, Math.min(0.97, q / W)), 0.7)))) + 9;
      lDot.setAttribute("cx", x); lDot.setAttribute("cy", y); lWire.setAttribute("d", `M${x} ${y + 6}L${Math.max(c - w / 2 + 6, Math.min(c + w / 2 - 6, x))} ${top + 4}`); lBox.setAttribute("x", c - w / 2); lBox.setAttribute("width", w); lBox.setAttribute("y", top);
      lEar.setAttribute("d", `M${c - w / 2 - 1.5} ${top + 7}l-7 6l7 6zM${c + w / 2 + 1.5} ${top + 7}l7 6l-7 6z`); lText.setAttribute("x", c); lText.setAttribute("y", top + 19); lText.textContent = t;
    };
    // データの切れ目のつまみ
    const grip = s("path.grip"), knob = s("rect.pull", { y: V.bottom + 2, width: 56, height: 24, rx: 6 }), ear = s("path.pull"), kt = s("text", { class: "onai", y: V.bottom + 20, "text-anchor": "middle" }), handle = s("g", grip, ear, knob, kt);
    svg.append(first, handle);
    const setKnob = (r) => { const x = Math.min(W - 2, r * W), c = mid(x, 56), n = Math.round((1 - r) * TEN); grip.setAttribute("d", `M${x} ${V.yd - 5}V${V.bottom + 6}`); knob.setAttribute("x", c - 28); ear.setAttribute("d", `M${c - 29.5} ${V.bottom + 8}l-7 6l7 6zM${c + 29.5} ${V.bottom + 8}l7 6l-7 6z`); kt.setAttribute("x", c); kt.textContent = `旧${n}文`; const left = c > W * 0.57; what.textContent = "学習データ（10文）"; what.setAttribute("x", left ? 1 : W - 1); what.setAttribute("text-anchor", left ? "start" : "end"); };

    // まとめの図: 小さな谷と、切れ目のそろった2本の帯
    const S = valley({ high: 70, K: 30, data: 20, tag: "模型" });
    S.at(0.7);
    S.more.append(...M.stroke(`M${S.X(0.7)} ${S.y0 - 6}V${S.bottom + 7}`, "ai"));
    S.svg.append(s("text", { class: "ai tick", x: 1, y: S.bottom + 18 }, "学習データ（10文）"), s("text", { class: "tick", x: S.X(0.7), y: S.bottom + 20, "text-anchor": "middle" }, "切れ目がそろう"));
    const sum = h("div.l-train-fig", S.svg), main = F.scene("train-slope", wrap), el = h("div", main, sum);

    let turn = 0;
    const CARDS = ["axes", "cycle", "guess", "rate", "cut", "got"], mode = () => CARDS[ctx.at];
    /** 1枚目: 重みを右へ動かして、戻す。玉の下の太い線 (損失) の高さと、予想の帯が、いっしょに変わる。谷底は次の予想の答えなので、そこまでは行かない */
    const post = s("path.loss"), stand = (p) => { const x = V.X(p); V.at(p); post.setAttribute("d", `M${x} ${y0 - 1}V${V.Y(cost(p, 0.7)) + 4}`); V.name.setAttribute("x", x + 11); };
    const sway = async (me, slow) => {
      const ok = () => me === turn && !ctx.signal.aborted, go = (a, b) => glide(560, (t) => stand(a + (b - a) * t * t * (3 - 2 * t)), ok), wait = async (ms) => { await M.sleep(ms); return ok(); };
      stand(START);
      if (slow && (await wait(250)) && (await go(START, 0.45)) && (await wait(130))) await go(0.45, START);
    };
    /** 2枚目: 4つの手順を順に光らせ、それぞれが図のどこかを、同じ番号で示す。終わっても、しるしは残す */
    const once = async (me, slow) => {
      const ok = () => me === turn && !ctx.signal.aborted, next = descend(0.7, 2, 1, START), wait = async (ms) => { if (slow) await M.sleep(ms); return ok(); };
      const lit = (k) => chips.forEach((c, i) => c.setAttribute("class", "step" + (i < k ? " lit" : i === k ? " lit here" : "")));
      const x = V.X(START), y = V.Y(cost(START, 0.7)), g = ((0.7 / START - 0.3 / (1 - START)) * ((y0 - y) / cost(START, 0.7))) / W, u = Math.hypot(1, g), q = V.arc(START, next[1]);
      const lines = [null, M.stroke(`M${x} ${y0 - 1}V${y + 4}`, "loss"), M.stroke(M.pen("tan").arrow(x + 21 + 12 / u, y + 2 + (12 * g) / u, x + 21 + 40 / u, y + 2 + (40 * g) / u, 9)), null], tags = [badge(1, W - 14, V.yb + 14), badge(2, x + 18, y + 72), badge(3, x + 21, y + 2), badge(4, q.mx, q.top - 13)];
      const show = (n) => { put(V.more, lines.slice(0, n)); put(V.over, tags.slice(0, n)); };
      V.clear(); V.at(START); show(0); lit(-1);
      if (!(await wait(200))) return;
      for (const k of [0, 1, 2]) { lit(k); show(k + 1); if (!(await wait(310))) return; }
      lit(3);
      if (!(await V.roll(next, slow ? 360 : 0, ok))) return;
      show(4); lit(9);
    };
    const again = F.push("もう一度見る", () => (mode() === "axes" ? sway : once)(++turn, !M.calm()), { quiet: true, icon: "replay" });

    // 4枚目: 学習率を変えると、12歩ぶんの跡が、まとめて変わる
    const landed = (path) => { const k = path.map((p) => Math.abs(p - 0.7) > NEAR).lastIndexOf(true) + 1; return k > HOPS ? null : k; };
    const walk = (quiet) => {
      const lr = LR[st.lr], path = descend(0.7, lr, HOPS, START), k = landed(path), over = path.slice(1).filter((p, i) => Math.abs(path[i] - 0.7) > NEAR && (p - 0.7) * (path[i] - 0.7) < 0).length;
      V.hops(path); V.at(path[HOPS]); setFirst(st.lr);
      if (!quiet) judge(lr, k, over);
    };
    const judge = rest(ctx, (lr, k, over) => {
      if (mode() !== "rate") return;
      if (k != null && k <= 5) ctx.done("fast");
      if (k == null && over > 6) ctx.done("over");
      const name = h("i", `学習率${lr}`);
      if (k == null && over > 6) ctx.result(name, "。谷底を飛びこえ続け、何歩たっても着きません。");
      else if (k == null) ctx.result(name, `。${HOPS}歩では、まだ坂の途中です。`);
      else if (over > 1) ctx.result(name, `。谷底を${over > 2 ? "行ったり来たりして" : "1度行き過ぎて"}、${k}歩で着きました。`);
      else ctx.result(name, `。${k}歩で、谷底に着きました。`);
    }, 260);
    const rate = rail(wrap, { label: "学習率", min: 0, max: LR.length - 1, step: 1, value: 1, near: (x) => FIRST.reduce((b, p, k) => (Math.abs(p - x) < Math.abs(FIRST[b] - x) ? k : b), 0), say: (k) => { const n = landed(descend(0.7, LR[k], HOPS, START)); return `学習率${LR[k]}。${n ? `${n}歩で谷底に着く` : `${HOPS}歩では着かない`}`; }, onInput: (k) => { st.lr = k; walk(); } });

    // 5枚目: データの切れ目を動かすと、谷が動き、玉が転がり直す
    const rested = (r, p0) => { const far = descend(r, 4, 4000, p0); return far[far.length - 1]; };
    const slide = async (r, me) => {
      const r0 = V.now.r, ok = () => me === turn && !ctx.signal.aborted;
      V.clear(); setKnob(r);
      if (!(await glide(260, (t) => { V.land(r0 + (r - r0) * t); V.at(V.now.p); }, ok))) return;
      V.land(r);
      const p0 = V.now.p, end = rested(r, p0);
      if (!(await glide(520, (t) => V.at(p0 + (end - p0) * (1 - (1 - t) ** 3)), ok))) return;
      if (mode() !== "cut") return;
      const n = Math.round((1 - r) * TEN), old = 1 - end;
      if (n === 1) ctx.done("ten");
      if (n === 0) ctx.done("zero");
      if (n === 0) ctx.result(h("i", "古い文が0文"), "になって、はじめて「500円」が", h("b", old < 0.005 ? "ほぼ0%" : pc(old)), "になりました。");
      else ctx.result(h("i", `古い文が${n}文`), "なら、「500円」は", h("b", pc(old)), "。谷底は、いつも切れ目の真上です。");
    };
    const cut = rail(wrap, { label: "学習データの切れ目", min: 0.3, max: 1, step: 0.1, value: 0.7, a: 0.3, b: 1, say: (r) => `「900円」が${Math.round(r * TEN)}文、「500円」が${TEN - Math.round(r * TEN)}文`, onInput: (r) => { st.r = Math.round(r * TEN) / TEN; slide(st.r, ++turn); } });

    const said = () => {
      const g = ctx.guess("floor"), v = h("b", pc(0.3));
      if (g === 1) ctx.result("予想どおり、", v, "。10文のうちの3文と、切れ目がそろいました。");
      else if (g === 0) ctx.result("0%ではなく、", v, "。どちらが正しいかは見ずに、データの割合に合わせます。");
      else ctx.result("半分ではなく、", v, "。10文のうちの3文と、切れ目がそろいました。");
    };
    const down = descend(0.7, 2, 9, START), tag = svg.querySelector(".tag");

    return {
      el,
      to(i, { from } = {}) {
        const me = ++turn, now = CARDS[i], live = now === "rate" || now === "cut", r = now === "cut" ? (st.r ?? 0.7) : 0.7, slow = !M.calm() && (from == null || from < i); // 戻ってきたときは、動き終えた形
        judge.stop();
        main.hidden = now === "got"; sum.hidden = now !== "got";
        // 図の物は、1枚に1つずつ増やす: 谷と予想の帯 → 4つの手順 → 学習データ
        for (const [e, on] of [[cycle, now === "cycle"], [V.row, i > 1], [what, i > 1], [first, now === "rate"], [handle, now === "cut"]]) e.style.display = on ? "" : "none";
        what.textContent = "学習データ（会費の10文）"; what.setAttribute("x", 1); what.setAttribute("text-anchor", "start");
        tag.setAttribute("x", now === "cut" ? W - 22 : now === "cycle" ? W - 24 : W - 2); tag.setAttribute("y", now === "cycle" ? 136 : 18); // 2枚目は、右上に4つの手順を置くので、名札を下げる
        rate.on(now === "rate"); cut.on(now === "cut"); wrap.classList.toggle("l-train-live", live);
        put(V.more); put(V.over); V.clear(); V.land(r); V.name.setAttribute("x", 46);
        if (now === "axes") { put(V.more, post); ctx.tools(again); sway(me, slow); }
        if (now === "cycle") { ctx.tools(again); once(me, slow); }
        if (now === "guess") { if (ctx.guess("floor") != null) { V.hops(down); V.at(0.7); said(); } else { V.hops(down.slice(0, 2)); V.at(down[1]); } }
        if (now === "rate") { st.lr ??= 1; rate.set(st.lr); walk(true); }
        if (now === "cut") { setKnob(r); cut.set(r); V.at(rested(r, 0.7)); }
      },
      async pick() {
        const me = ++turn, ok = () => me === turn && !ctx.signal.aborted;
        V.hops(down.slice(0, 2)); V.at(down[1]);
        if (!(await V.roll(down, 1300, ok))) return;
        V.at(0.7); said();
      },
    };
  };

  /* ================================================================ 3節 ページの中で、一から育てる */

  /** 場所・物・すること の8つの組。教える文は、どれも「だれは 場所で 物を する。」の形 */
  const DEEDS = [["川", "魚", "つりました"], ["川", "水", "くみました"], ["山", "きのこ", "とりました"], ["山", "花", "つみました"], ["畑", "いも", "ほりました"], ["畑", "大根", "ぬきました"], ["町", "本", "買いました"], ["町", "傘", "買いました"]];
  const PEOPLE = ["太郎", "花子", "健太", "直子"], ME = "あおい", only = (a) => [...new Set(a)];
  const PLACES = only(DEEDS.map((d) => d[0])), THINGS = only(DEEDS.map((d) => d[1])), VERBS = only(DEEDS.map((d) => d[2]));
  const say = (who, [p, o, v]) => [who, "は", p, "で", o, "を", v, "。"];
  /** 教える36文。4人には8つの組を全部、「あおい」には1つおきに4つだけ教える */
  const BOOK = [...PEOPLE.flatMap((w) => DEEDS.map((d) => say(w, d))), ...DEEDS.filter((_, i) => i % 2 === 0).map((d) => say(ME, d))];
  const VOCAB = ["〔始〕", "〔終〕", ...PEOPLE, ME, "は", "で", "を", "。", ...PLACES, ...THINGS, ...VERBS], ID = new Map(VOCAB.map((t, i) => [t, i]));
  const LESSONS = BOOK.map((t) => ({ ids: [0, ...t.map((x) => ID.get(x)), 1] }));
  const fits = (p, o) => DEEDS.some((d) => d[0] === p && d[1] === o), does = (o, v) => DEEDS.some((d) => d[1] === o && d[2] === v);
  /** 書いた文の出来。0 文になっていない / 1 形だけ文 / 2 場所と物とすることも合う */
  const judge = (t) => (t.length === 8 && t[1] === "は" && PLACES.includes(t[2]) && t[3] === "で" && THINGS.includes(t[4]) && t[5] === "を" && VERBS.includes(t[6]) && t[7] === "。" ? (fits(t[2], t[4]) && does(t[4], t[6]) ? 2 : 1) : 0);
  const END = 300, EVERY = 10, FINAL = END / EVERY, TRY = 50, PACK = 8;

  /** 重み13,728個のモデルを、一から学習させる。log に、10回ごとの損失と、書かせた50本の出来と、そのうちの1本を残す */
  const nursery = () => {
    const model = M.freshModel({ vocab: VOCAB.length, ctx: 12, d: 32, layers: 1, heads: 4 }, 3), coach = new M.Trainer(model, { lr: 0.01 }), rng = M.rng(6), log = [];
    /** 「あおい」に続けて、count 本を書かせる */
    const write = (count, seed) => { const pick = M.sampler({ rng: M.rng(seed) }); return Array.from({ length: count }, () => { const t = [ME]; for (const { id } of model.generate([0, ID.get(ME)], { max: 8, sampler: pick, stop: 1 })) if (id !== 1) t.push(VOCAB[id]); return t; }); };
    const look = () => { let sum = 0, k = 0; for (const e of LESSONS) for (const v of model.losses(e.ids)) { sum += v; k++; } const made = write(TRY, 3), c = [0, 0, 0]; for (const t of made) c[judge(t)]++; log.push({ n: me.n, loss: sum / k, c, t: made[1] }); };
    const me = { n: 0, log, write, step() { coach.step(Array.from({ length: PACK }, () => LESSONS[Math.floor(rng() * LESSONS.length)])); me.n++; if (me.n % EVERY === 0) look(); }, get over() { return me.n >= END; } };
    look();
    return me;
  };

  /** 札を1枚。幅は字の数で決まる */
  const wide = (t) => [...t].length * 16 + ([...t].length === 1 ? 9 : 10);
  const tile = (x, y, t, tone = "", w = wide(t)) => s("g", s("rect", { class: "tile " + tone, x, y, width: w, height: 30, rx: 4 }), tone && s("path", { class: tone + " under", d: `M${x + 2} ${y + 29.4}H${x + w - 2}` }), s("text", { x: x + w / 2, y: y + 21, "text-anchor": "middle" }, t));

  /** 場所と物、物とすることを結ぶ、2本の弧。mid は札の真ん中の横の位置、y は札の上の端。judged なら、合っている弧に丸、食い違う弧に破線とばつを付ける */
  const links = (t, mid, y, tone, judged) => [[2, 4, fits(t[2], t[4])], [4, 6, does(t[4], t[6])]].map(([a, b, ok]) => {
    const x1 = mid[a] + (a === 4 ? 6 : 0), x2 = mid[b] - (b === 4 ? 6 : 0), c = (x1 + x2) / 2;
    return [s("path", { class: "link " + (ok ? tone : "ng"), d: `M${x1} ${y - 3}C${x1} ${y - 34} ${x2} ${y - 34} ${x2} ${y - 3}` }), judged && (ok ? s("circle", { class: "yes", cx: c, cy: y - 26, r: 7 }) : s("path", { class: "cross", d: `M${c - 6} ${y - 32}l12 12M${c + 6} ${y - 32}l-12 12` }))];
  });

  const growScene = async (ctx) => {
    const st = ctx.state, W = 351, L = 13, R = W - 42, X = (n) => L + (n / END) * (R - L); // 右の42は、損失の目盛りの数を書く所
    const kid = (st.kid ??= nursery()), log = kid.log;
    const top = s("g"), low = s("g"), book = s("g"), grid = s("g"), hand = s("g"), tries = s("text", { class: "tick soft halo", x: 2 }, `書かせた${TRY}本`), svg = M.sketch(W, 350, { label: "学習の様子" }, low, book, grid, hand, tries, s("text", { class: "shu tick", x: 2, y: 30 }, "書いた文"), top), wrap = h("div.l-train-fig", svg);

    /* いちばん上: いま書いた1文。場所と物、物とすることを、弧で結ぶ */
    const sentence = (t) => {
      const kind = judge(t), kids = [];
      if (!kind) { // 文になっていない。2行までに並べる
        const rows = [[]]; let w = 0;
        for (const x of t) { if (w + wide(x) > W - 2 && rows.length < 2) { rows.push([]); w = 0; } if (w + wide(x) > W - 2) break; rows[rows.length - 1].push(x); w += wide(x) + 3; }
        rows.forEach((r, k) => { let x = (W - r.reduce((a, q) => a + wide(q) + 3, -3)) / 2; r.forEach((q, i) => { kids.push(tile(x, (rows.length > 1 ? 36 : 46) + k * 33, q, k + i ? "shu" : "ai")); x += wide(q) + 3; }); });
      } else {
        let x = (W - t.reduce((a, q) => a + wide(q) + 3, -3)) / 2;
        const mid = t.map((q, i) => { const m = x + wide(q) / 2; kids.push(tile(x, 46, q, i ? "shu" : "ai")); x += wide(q) + 3; return m; }); // 1枚目は、こちらが渡した書き出し
        kids.push(links(t, mid, 46, "shu", true));
      }
      put(top, kids);
      return kind;
    };

    /* 下その1: 教える文。どの文にもある は・で・を・。 (文の形) は、薄く塗った札が縦に並ぶ。場所と物とすること (つじつま) は、弧でつなぐ */
    const cols = [58, 25, 25, 25, 58, 25, 90, 25];
    [0, 11, 35].forEach((k, r) => { let x = 2; const y = 180 + r * 62, mid = BOOK[k].map((t, i) => { const m = x + cols[i] / 2; book.append(tile(x, y, t, "ai" + (i % 2 ? " fix" : ""), cols[i])); x += cols[i] + 2; return m; }); book.append(...links(BOOK[k], mid, y, "ai").flat().filter(Boolean)); });
    book.append(s("text", { class: "ai", x: 2, y: 138 }, "教える36文のうち、3文"), s("rect", { class: "tile ai fix", x: 196, y: 125, width: 15, height: 16, rx: 3 }), s("text", { class: "tick", x: 215, y: 138 }, "文の形"), s("path", { class: "link ai", d: "M269 141C269 122 288 122 288 141" }), s("text", { class: "tick", x: 293, y: 138 }, "つじつま"));

    /* 下その2: 損失の線と、書かせた50本の中身。横の位置は、どちらも学習の回数 */
    const y1 = 106, y2 = 212, Yl = (l) => y1 + ((Math.log(4) - Math.log(l)) / (Math.log(4) - Math.log(0.4))) * (y2 - y1), b1 = 318, HH = 78, BW = ((R - L) / END) * EVERY;
    const curve = s("path.curve"), bars = s("g"), notes = s("g");
    low.append(...[4, 2, 1].flatMap((v) => { const y = Yl(v * Math.LN2); return [s("path", { class: "rule", d: `M${X(0)} ${y}H${R + 8}` }), s("text", { class: "num", x: R + 11, y: y + 5 }, v + "段")]; }), bars, curve, notes);
    const column = (x) => { const w = BW - 1, x0 = X(x.n) - w / 2, h1 = (x.c[2] / TRY) * HH, h2 = (x.c[1] / TRY) * HH, h0 = (x.c[0] / TRY) * HH; return s("g", h0 > 0 && s("rect", { class: "bad", x: x0, y: b1 - HH, width: w, height: h0 }), h2 > 0 && s("rect", { class: "form", x: x0, y: b1 - h1 - h2, width: w, height: h2 }), h1 > 0 && s("rect", { class: "good", x: x0, y: b1 - h1, width: w, height: h1 })); };
    /** 記録の k 番目までを描く */
    const chart = (k) => {
      curve.setAttribute("d", k ? "M" + log.slice(0, k + 1).map((x) => `${X(x.n).toFixed(1)} ${Yl(x.loss).toFixed(1)}`).join("L") : `M${X(0)} ${Yl(log[0].loss)}h.1`);
      while (bars.children.length > k + 1) bars.lastChild.remove();
      while (bars.children.length <= k) bars.append(column(log[bars.children.length]));
      const at = (k) => { let a = 0, b = 0; for (const x of log) { a += x.c[k] * x.n; b += x.c[k]; } return b ? a / b : 0; };
      put(notes, s("text", { class: "halo", x: X(0) + 14, y: y1 + 12 }, "損失"), k === FINAL && [s("text", { class: "halo", x: X(at(1)) - 12, y: b1 - HH / 2 + 4, "text-anchor": "middle" }, "文の形"), s("text", { class: "white", x: X(at(2)) + 4, y: b1 - HH / 2 + 14, "text-anchor": "middle" }, "つじつま")]);
    };
    tries.setAttribute("y", b1 - HH - 8);
    /** 下の段に出す物: 教える文 / 線と列 / 箱 / なし */
    const show = (what) => { for (const [e, on] of [[book, "book"], [low, "chart"], [hand, "chart"], [tries, "chart"], [grid, "grid"]]) e.style.display = on === what ? "" : "none"; };
    /* 藍の縦線: どの回を見ているか */
    const line = s("path.now"), kn = s("rect.pull", { y: b1 + 5, width: 62, height: 25, rx: 6 }), ke = s("path.pull"), kt = s("text", { class: "onai", y: b1 + 23, "text-anchor": "middle" });
    hand.append(line, kn, ke, kt);
    const hold = (n) => { const x = X(n), c = Math.max(41, Math.min(W - 41, x)); line.setAttribute("d", `M${x} ${y1 - 12}V${b1 + 8}`); kn.setAttribute("x", c - 31); ke.setAttribute("d", `M${c - 32.5} ${b1 + 11.5}l-7 6l7 6zM${c + 32.5} ${b1 + 11.5}l7 6l-7 6z`); kt.setAttribute("x", c); kt.textContent = n + "回"; };

    /* 下その3: 8つの組の箱。上の段は教えた文、下の段は教えていない文 */
    const box = DEEDS.map((d, i) => { const old = i % 2 === 0, x = 2 + Math.floor(i / 2) * 88, y = old ? 124 : 246; return { x, y, el: s("g", s("rect", { class: "box" + (old ? "" : " new"), x, y, width: 83, height: 88, rx: 4 }), s("text", { class: "tick", x: x + 41.5, y: y + 17, "text-anchor": "middle" }, `${d[0]}で${d[1]}`)) }; });
    const dots = s("g");
    grid.append(s("text", { class: "ai", x: 2, y: 116 }, "教えた「あおい」の文"), s("text", { class: "soft", x: 2, y: 238 }, "教えていない「あおい」の文"), ...box.map((b) => b.el), dots);
    const drop = (list, fresh) => { const n = DEEDS.map(() => 0); put(dots, list.map((t, i) => { const k = judge(t) === 2 ? DEEDS.findIndex((d) => d[1] === t[4]) : -1; if (k < 0) return null; const j = n[k]++; return s("circle", { class: "dot" + (fresh && i === list.length - 1 ? " fall" : ""), cx: box[k].x + 11.5 + (j % 6) * 12, cy: box[k].y + 78 - Math.floor(j / 6) * 12, r: 5 }); })); return n; };

    /* まとめの図: 2段で下がる線と、そのとき身に付いたもの */
    const sum = h("div.l-train-fig");
    const wrapUp = () => {
      const w = 351, sx = (n) => 12 + (n / END) * (w - 24), sy = (l) => 14 + ((Math.log(4) - Math.log(l)) / (Math.log(4) - Math.log(0.4))) * 84;
      const flat = log.filter((x) => x.n >= 30 && x.n <= 110), mid = flat.reduce((a, x) => a + x.loss, 0) / (flat.length || 1);
      put(sum, M.sketch(w, 132, { label: "損失は2段で下がる。1段目で文の形、2段目で話のつじつまが身に付く" }, M.stroke(M.pen("sumfloor").line(4, 112, w - 4, 112, 0.6)), s("path", { class: "curve", d: "M" + log.map((x) => `${sx(x.n).toFixed(1)} ${sy(x.loss).toFixed(1)}`).join("L") }),
        s("text", { class: "halo", x: 44, y: 34 }, "文の形"), M.stroke(M.pen("s1").arrow(40, 36, 28, 50, 7), "thin"), log.length > 20 && [s("text", { class: "halo", x: sx(222), y: sy(mid) - 8 }, "つじつま"), M.stroke(M.pen("s2").arrow(sx(219), sy(mid) - 6, sx(188), sy(mid) + 8, 7), "thin")], s("text", { class: "tick soft", x: 4, y: 128 }, "0回"), s("text", { class: "tick soft", x: w - 4, y: 128, "text-anchor": "end" }, "300回")));
    };

    const main = F.scene("train-grow", wrap), el = h("div", main, sum);
    let job = null, turn = 0;
    /** 300回まで学習させる。続けて呼んでも、1つの仕事を待つ。節を離れたら止まり、戻ると続きから */
    const grow = () => (job ??= (async () => {
      let t0 = performance.now();
      while (!kid.over) {
        kid.step();
        if (performance.now() - t0 > 26) { await M.sleep(0); if (ctx.signal.aborted) return false; t0 = performance.now(); } // 画面に譲る。次のコマまでは待たない (混んだ機械では、待つ時間のほうが長くなる)
      }
      return true;
    })());
    /** 記録の k 番目の回を見せる。線と列は upto 番目まで */
    const stand = (k, upto = k) => { chart(upto); hold(log[k].n); sentence(log[k].t); };
    const wait = (then) => `学習中です。${END}回まで進むと、${then}。`; // 遅い端末だけで出る。いま何回目かは、縦線の札に出ている
    /** 記録を k 番目から順に見せていき、300回で終わる。学習が追いついていない所では、学習を待つ */
    const play = async (k, ok, then) => {
      const t0 = performance.now(); let told = false;
      for (grow(), stand(k); k < FINAL;) {
        await (M.calm() ? M.frame() : M.sleep(40));
        if (!ok()) return false;
        if (log.length > k + 1) stand(k = M.calm() ? log.length - 1 : k + 1);
        if (!told && !kid.over && performance.now() - t0 > 1200) { told = true; ctx.result(wait(then)); }
      }
      return true;
    };
    const ready = (ok) => patient(ctx, grow(), ok, wait("結果が出ます"));
    /** 縦線を、引けるようにする */
    const arm = (v) => { seek.on(v); ke.style.display = v ? "" : "none"; };

    /** 平らな所の高さと、2度目に下がる所の範囲を、記録から読み取る */
    const shape = () => { const flat = log.filter((x) => x.n >= 30 && x.n <= 100), mid = flat.reduce((a, x) => a + x.loss, 0) / flat.length, last = log[log.length - 1].loss, a = log.find((x) => x.n > 100 && x.loss < mid - (mid - last) * 0.15), b = log.find((x) => x.n > (a?.n ?? 100) && x.loss < mid - (mid - last) * 0.9); const from = (a?.n ?? 130) - 10; return { from, to: b?.n ?? 230, most: Math.max(...log.filter((x) => x.n >= 30 && x.n < from).map((x) => x.c[2])) }; }; // most は、平らな所でいちばん多かった本数
    const look = rest(ctx, (n) => {
      if (ctx.at !== 2 || !kid.over) return;
      const x = log[n / EVERY], k = judge(x.t), { from, to: end, most } = shape(), when = h("i", n + "回"), good = h("b", x.c[2] + "本");
      if (k === 1 && n >= 20 && n < from) ctx.done("flat");
      if (n >= from && n <= end) ctx.done("second");
      if (n >= from && n <= end && x.c[2] > most) ctx.result(when, "。損失がもう一度下がり、つじつまの合う文が、50本中", good, "に増えました。");
      else if (n >= from && n <= end) ctx.result(when, "。損失がもう一度下がり始めました。つじつまの合う文は、まだ50本中", good, "です。");
      else if (k === 0) ctx.result(when, "。まだ、言葉がでたらめに並んでいます。");
      else if (k === 1) ctx.result(when, `。形は文ですが、「${fits(x.t[2], x.t[4]) ? `${x.t[4]}を${x.t[6]}` : `${x.t[2]}で${x.t[4]}`}」が合いません。`);
      else ctx.result(when, "。つじつまが合っています。50本中", good, "が、合う文でした。");
    }, 300);
    const seek = rail(wrap, { label: "見る回", min: 0, max: END, step: EVERY, value: END, a: L / W, b: R / W, say: (n) => { const x = log[n / EVERY]; return x ? `${n}回。損失は${steps(x.loss / Math.LN2)}。${x.t.join("")}` : `${n}回`; }, onInput: (n) => { if (!kid.over) return; st.n = n; hold(n); sentence(log[n / EVERY].t); look(n); } });

    /* 予想1の結果 */
    const said = () => {
      const half = (f) => log.find((x) => f(x) >= TRY / 2)?.n, form = half((x) => x.c[1] + x.c[2]), good = half((x) => x.c[2]), g = ctx.guess("first");
      const a = h("b", form + "回"), b = h("b", good + "回");
      ctx.result(g === 0 ? "予想どおり、形が先。" : g === 1 ? "先に整うのは、形のほう。" : "同時ではなく、形が先。", "半分の文で、形は", a, "、つじつまは", b, "で整いました。");
    };
    /* 予想2の結果: 50本を書かせ、組ごとの箱に落とす */
    const papers = () => (st.papers ??= kid.write(TRY, 21));
    const said2 = () => {
      const n = papers().filter((t) => judge(t) === 2 && DEEDS.findIndex((d) => d[1] === t[4]) % 2 === 1).length, g = ctx.guess("fresh"), b = h("b", n + "本"), much = n >= 10;
      ctx.result(g === 0 ? "書きました。" : g === (much ? 2 : 1) ? "予想どおり、" : much ? "たまに、ではなく、" : "多くはなく、", "50本のうち", b, "が下の段。組み合わせは、ほかの人の文で覚えました。");
    };
    const lastNew = () => papers().filter((t) => judge(t) === 2 && DEEDS.findIndex((d) => d[1] === t[4]) % 2 === 1).pop() ?? papers()[TRY - 1];

    return {
      el,
      async to(i) {
        const me = ++turn, ok = () => me === turn && !ctx.signal.aborted;
        look.stop();
        arm(i === 2 && kid.over);
        main.hidden = i === 4; sum.hidden = i !== 4;
        const first = i === 0 || (i === 1 && ctx.guess("first") == null);
        show(first ? "book" : i < 3 ? "chart" : "grid");
        if (first) { sentence(log[0].t); return void grow(); } // 読んでいる間に、裏で学習を始めておく
        if (i === 1 || i === 2) {
          const k = kid.over && i === 2 && st.n != null ? st.n / EVERY : log.length - 1;
          stand(k, log.length - 1); seek.set(log[k].n);
          if (!kid.over) { if (!(await play(k, ok, i === 1 ? "結果が出ます" : "縦線が動きます"))) return; seek.set(END); ctx.result(); }
          if (i === 1) said(); else arm(true);
          return;
        }
        if (i === 3) { sentence(log[log.length - 1].t); put(dots); }
        if (i === 4) for (grow(), wrapUp(); !kid.over; wrapUp()) { await M.sleep(150); if (!ok()) return; }
        if (!(await (i === 3 && ctx.guess("fresh") != null ? ready(ok) : grow())) || !ok()) return;
        if (i === 3) { if (ctx.guess("fresh") != null) { drop(papers()); sentence(lastNew()); said2(); } else sentence(log[log.length - 1].t); }
      },
      async pick(key) {
        const me = ++turn, ok = () => me === turn && !ctx.signal.aborted;
        if (key === "first") {
          show("chart");
          if (await play(0, ok, "結果が出ます")) said();
          return;
        }
        if (!(await ready(ok)) || !ok()) return;
        const all = papers();
        if (!M.calm()) for (let k = 1; k <= TRY; k++) { drop(all.slice(0, k), true); sentence(all[k - 1]); await M.sleep(24); if (!ok()) return; }
        drop(all); sentence(lastNew()); said2();
      },
    };
  };

  /* ================================================================ 4節 豆LLMの成長記録 */

  const WHEN = [0, 60, 200, 600, 2000, 6000], LAST = WHEN.length - 1, MID = 3; // MID は600回。ここまでを見せてから、その先を当てさせる
  const OPEN = "ある日、太郎は", ASK = { job: "の仕事は", food: "の好きな食べ物は", pet: "が飼っている動物は", home: "の家は" }, AMOUNT = [1000, 100, 10, 0], FULL = 16;
  let blank0 = null;
  /** その回の豆LLM。0回は、でたらめな重みのまま */
  const past = async (n) => (n === 0 ? (blank0 ??= M.freshModel({ vocab: 448, ctx: 128, d: 96, layers: 3, heads: 4 }, 1)) : M.model(n === 6000 ? "base" : "step" + n));
  const found = {}; // 回 → 教えた文の数ごとの、16問中の正解の数
  /** その回の豆LLMに、住民16人のことを4問ずつ聞く。8つの候補から、確率のいちばん高いものを答えとする。止められたら null */
  const exam = async (n, tok, signal) => {
    if (found[n]) return found[n];
    const m = await past(n), W = M.data.world, list = W.names.flatMap((w) => M.village.attrs.map((a) => [w, a]));
    const hit = await M.slowly(list, ([w, a]) => { const z = m.run([tok.bos, ...tok.encode(w + ASK[a])]).logits, best = W.values[a].reduce((b, v) => (z[tok.encode(v)[0]] > z[tok.encode(b)[0]] ? v : b)); return best === W.facts[w][a] ? W.tier[w] : -1; }, { signal });
    return hit && (found[n] = AMOUNT.map((_, t) => hit.filter((x) => x === t).length));
  };
  /** 2つ目の文が、1つ目の人と場所を受けついでいるかを、書いた文から読み取る。noise でたらめ / words 言葉は並ぶが話でない / swap 食い違う / fit つながる */
  const review = (n, text) => {
    const W = M.data.world, [one, two = ""] = text.slice(OPEN.length).split("。"), place = ["へ行きました", "へ出かけました", "へ向かいました"].map((v) => one.split(v)).find((x) => x.length > 1)?.[0];
    const cut = two.match(/[はで]/g) || [], names = cut.length > 1 && cut[0] !== cut[1] ? two.split(/[はで]/).slice(0, 2) : [], who = names.find((x) => W.names.includes(x)), where = names.find((x) => W.places.includes(x));
    if (!who || !where || !W.places.includes(place)) return { kind: n < 60 ? "noise" : "words" };
    return { kind: where === place && who === "太郎" ? "fit" : "swap", place, who, where, one, two };
  };

  /** 記録の表。上に、その回の損失の塔。下に、教えた文の数ごとの正解の棒。横の位置は、どちらも同じ回。small は、まとめに使う小さな版 */
  const ledger = (loss, { small, onYear, onRow } = {}) => {
    const years = WHEN.map((n, k) => h(small ? "div.l-train-year" : "button.l-train-year", { type: small ? null : "button", "aria-label": `${fmt.int(n)}回。損失は${steps(loss[k] / Math.LN2)}`, onclick: onYear && (() => onYear(k)) }, !small && h("span.l-train-loss", steps(loss[k] / Math.LN2)), h("i.l-train-tower", { style: { "--n": (loss[k] / Math.LN2).toFixed(3) } }), h("b", fmt.int(n))));
    const top = h("div.l-train-years", { role: "group", "aria-label": "学習した回数と、損失の塔" }, h("div.l-train-side", h("span", "損失"), h("b", "回数")), years);
    const rows = AMOUNT.map((a, t) => {
      const cells = WHEN.map(() => { const num = h("b"), fill = h("i.fill"); return { num, el: h("span.cell", fill, num) }; });
      return { cells, el: h(small ? "div.l-train-row" : "button.l-train-row", { type: small ? null : "button", onclick: onRow && (() => onRow(t)) }, h("span.who", `${fmt.int(a)}文`, h("i", { style: { "--w": a / 1000, "--m": a ? "2px" : "0" } })), cells.map((c) => c.el)) };
    });
    const el = h("div.l-train-log", { class: small ? "small" : null }, top, h("div.l-train-rows", { role: "group", "aria-label": "教えた文の数ごとの、正解の数" }, h("p.l-train-head", h("span", "教えた文"), h("b", `正解（${FULL}問中）`)), rows.map((r) => r.el)));
    return {
      el, rows: el.lastChild,
      /** 光らせる塔 (なければ -1) と、押せるかどうか */
      year(k, open) { years.forEach((e, i) => { e.classList.toggle("on", i === k); if (small) return; e.disabled = !open; e.setAttribute("aria-pressed", i === k); }); },
      /** 棒を立てる。upto より後の回は、まだ決まっていない枠にする。row は、数を出して光らせる段 */
      bars(upto, row, open) {
        rows.forEach((r, t) => {
          r.el.classList.toggle("on", t === row);
          if (!small) { r.el.disabled = !open; r.el.setAttribute("aria-pressed", t === row); r.el.setAttribute("aria-label", `教えた文が${fmt.int(AMOUNT[t])}文の人。${WHEN.slice(0, upto + 1).map((n) => (found[n] ? `${fmt.int(n)}回で${found[n][t]}問` : "")).filter(Boolean).join("、")}正解`); }
          r.cells.forEach((c, k) => { const v = k <= upto ? found[WHEN[k]]?.[t] : null; c.el.className = cx("cell", k > upto && "todo", v > 9 && "tall"); c.el.style.setProperty("--n", v ?? 0); c.num.textContent = t === row && v != null ? v : ""; });
        });
      },
    };
  };

  const recordScene = async (ctx) => {
    const st = ctx.state, tok = ctx.tok, rec = (await ctx.records()).base, loss = WHEN.map((n) => rec.ckpt[n].val);
    let turn = 0;
    const log = ledger(loss, { onYear: (k) => choose(k), onRow: (t) => ask(t) }), mini = ledger(loss, { small: true });

    /* 下その1: その回に書いた話。1つ目の文の人と場所が、2つ目の文につながるかを、線で見せる */
    const text = s("g"), page = h("div.l-train-fig", M.sketch(351, 168, { label: "その回の豆LLMが書いた話" }, s("text", { class: "shu tick", x: 2, y: 14 }, "その回に書いた話"), text));
    const wordy = (parts, y) => { // 1行を並べる。人と場所だけ、札にする。札の真ん中の横の位置を返す
      const kids = [], at = {}; let x = 3;
      for (const { t, key, given } of parts) {
        if (key && x > 3) x += 3;
        const w = [...t].length * 16 + (key ? 12 : 0), tone = given ? "ai" : "shu";
        if (key) { kids.push(s("rect", { class: "tile " + tone, x, y: y - 21, width: w, height: 30, rx: 4 })); at[key] = x + w / 2; }
        kids.push(s("text", { x: x + (key ? 6 : 0), y }, t), given && !key && s("path", { class: "ai under", d: `M${x} ${y + 7}H${x + w}` })); x += w + (key ? 3 : 0);
      }
      text.append(...kids.filter(Boolean));
      return at;
    };
    const show = (x) => {
      put(text);
      const head = [{ t: "ある日、", given: true }, { t: "太郎", key: "who", given: true }, { t: "は", given: true }], tone = (t) => ({ t });
      page.firstChild.setAttribute("aria-label", "その回の豆LLMが書いた話。" + x.text.slice(0, 60));
      if (x.kind === "noise" || x.kind === "words") { // 話になっていない。3行だけ見せる
        const all = [...x.text], line = (k) => all.slice(k * 21, k * 21 + 21).join("");
        [0, 1, 2].forEach((k) => text.append(s("text", { x: 3, y: 48 + k * 42 }, line(k) + (k === 2 && all.length > 63 ? "…" : "")), ...(k ? [] : [s("path", { class: "ai under", d: "M3 55H115" })])));
        return;
      }
      const i = x.two.indexOf(x.where), j = x.two.indexOf(x.who), [p, q] = i < j ? [["where", x.where, i], ["who", x.who, j]] : [["who", x.who, j], ["where", x.where, i]], tail = x.two.slice(q[2] + q[1].length) + "。";
      const a = wordy([...head, { t: x.place, key: "where" }, tone(x.one.slice(x.place.length) + "。")], 48), b = wordy([{ t: p[1], key: p[0] }, tone(x.two.slice(p[1].length, q[2])), { t: q[1], key: q[0] }, tone(tail)], 146);
      for (const [key, ok, u] of [["who", x.who === "太郎", 0.3], ["where", x.where === x.place, 0.7]]) {
        const x1 = a[key], x2 = b[key], y1 = 59, y2 = 123, c1 = y1 + 26, c2 = y2 - 26, v = 1 - u, cx0 = v ** 3 * x1 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 * x2, cy0 = v ** 3 * y1 + 3 * v * v * u * c1 + 3 * v * u * u * c2 + u ** 3 * y2;
        text.append(s("path", { class: "link " + (ok ? "shu" : "ng"), d: `M${x1} ${y1}C${x1} ${c1} ${x2} ${c2} ${x2} ${y2}` }), ok ? s("circle", { class: "yes", cx: cx0, cy: cy0, r: 7 }) : s("path", { class: "cross", d: `M${cx0 - 6} ${cy0 - 6}l12 12M${cx0 + 6} ${cy0 - 6}l-12 12` }));
      }
    };
    const main = F.scene("train-record", log.el, page), el = h("div", main, h("div.l-train-sum", mini.el)), sum = el.lastChild;

    const tales = (st.tales ??= new Map()), SEEDS = [5, 7, 4, 2, 3, 1, 8];
    const write = async (k, turnOf = st.seed ?? 0) => {
      const seed = SEEDS[turnOf % SEEDS.length], key = k + "/" + seed;
      if (tales.has(key)) return tales.get(key);
      const m = await past(WHEN[k]), ids = [];
      for (const { id } of m.generate([tok.bos, ...tok.encode(OPEN)], { max: 40, sampler: M.sampler({ temp: 0.8, rng: M.rng(seed) }), stop: tok.eos })) if (id !== tok.eos) ids.push(id);
      const t = OPEN + tok.decode(ids).replace(/\s+/g, ""), x = { text: t, ...review(WHEN[k], t) };
      tales.set(key, x);
      return x;
    };
    const talk = (k, x) => {
      const n = h("i", `${fmt.int(WHEN[k])}回`);
      if (x.kind === "noise") ctx.result(n, "。448種類のトークンから、でたらめに選んでいます。");
      else if (x.kind === "words") ctx.result(n, "。言葉らしくなりましたが、まだ話になっていません。");
      else if (x.kind === "fit") ctx.result(n, "。2つ目の文も、同じ人と、同じ場所で続いています。");
      else ctx.result(n, "。", [x.where !== x.place && `${x.place}へ行ったのに、次は${x.where}`, x.who !== "太郎" && `人は太郎から${x.who}`].filter(Boolean).join("。"), "に変わりました。");
      if (x.kind === "swap") ctx.done("swap");
      if (x.kind === "fit") ctx.done("fit");
    };
    const lost = (e) => { console.info("重みを読み込めない", e?.message); ctx.result("重みを読み込めませんでした。通信を確かめて、この節を開き直してください。"); };
    /** 塔を押したとき: その回の話を書かせる */
    const choose = async (k) => {
      const me = ++turn, ok = () => me === turn && !ctx.signal.aborted;
      st.k = k; log.year(k, true);
      try { const x = await write(k); if (ok()) { show(x); talk(k, x); } } catch (e) { if (ok()) lost(e); }
    };
    const other = F.push("別の話を書かせる", () => { st.seed = (st.seed ?? 0) + 1; choose(st.k ?? 0); }, { quiet: true, icon: "replay" });

    /** 6つの回の試験を、裏で順に済ませる。1つ済むたびに、いまの図を描き直す */
    let feeding = null, paint = () => {};
    const feed = () => (feeding ??= (async () => { for (const n of WHEN) { if (!(await exam(n, tok, ctx.signal)) || ctx.signal.aborted) return false; paint(); } return true; })().catch((e) => { feeding = null; throw e; }));

    const graded = (ok) => patient(ctx, feed(), ok, "6つの回の豆LLMに、64問ずつ答えさせています。");
    /** 段を押したとき: いつ覚えたかを言う */
    const ask = async (t) => {
      const me = ++turn, ok = () => me === turn && !ctx.signal.aborted;
      if (ctx.at !== 4) return;
      try { if (!(await graded(ok)) || !ok()) return; } catch (e) { if (ok()) lost(e); return; }
      const a = found[600][t], z = found[6000][t], who = h("i", `${fmt.int(AMOUNT[t])}文`);
      st.row = t; log.bars(LAST, t, true);
      if (z - a >= 3) { st.late = only([...(st.late ?? []), t]); ctx.count("late", `${Math.min(2, st.late.length)}/2`); if (st.late.length >= 2) ctx.done("late"); ctx.result(who, "の人の正解は、600回で", h("b", a + "問"), "、最後は", h("b", z + "問"), a > 7 ? "。塔が縮まなくなった後も、増えています。" : "。塔が縮まなくなった後に増えました。"); }
      else if (z >= 13) ctx.result(who, "の人の正解は、600回でもう", h("b", a + "問"), "。よく出てくることは、早くに覚えます。");
      else { ctx.done("none"); ctx.result(who, "の人の正解は、最後も", h("b", z + "問"), "。8択の当てずっぽうと同じくらいです。"); }
    };
    const said = () => {
      const g = ctx.guess("rare"), run = h("b", `${[600, 2000, 6000].map((n) => found[n][2]).join("→")}問`);
      ctx.result(g === 1 ? "予想どおり、" : g === 0 ? "増えました。" : "逆に増えて、", run, "。塔はほぼ同じなのに、覚えた事実は増えています。");
    };

    return {
      el,
      async to(i, { from } = {}) {
        const me = ++turn, ok = () => me === turn && !ctx.signal.aborted, told = ctx.guess("rare") != null;
        main.hidden = i === 5; sum.hidden = i !== 5; page.hidden = i > 1; log.rows.hidden = i < 2;
        const upto = i === 2 || (i === 3 && !told) ? MID : LAST, row = i === 3 ? 2 : i === 4 ? (st.row ?? -1) : -1;
        log.year(i === 0 ? 0 : i === 1 ? (st.k ?? 0) : i === 4 ? -1 : upto, i === 1);
        paint = () => { if (i > 1 && i < 5) log.bars(upto, row, i === 4); if (i === 5) { mini.year(-1); mini.bars(LAST, 2); } };
        paint();
        try {
          if (i < 2) {
            const k = i ? (st.k ?? 0) : 0;
            if (i) ctx.tools(other);
            if (i === 0 && from == null && !M.calm()) { log.el.classList.add("low"); requestAnimationFrame(() => requestAnimationFrame(() => log.el.classList.remove("low"))); }
            const x = await write(k, i ? undefined : 0);
            if (!ok()) return;
            show(x); if (i && k) talk(k, x);
            await feed();
            return;
          }
          if (i === 4 && st.late?.length) ctx.count("late", `${Math.min(2, st.late.length)}/2`);
          if (!(await feed()) || !ok()) return;
          if (i === 3 && told) said();
        } catch (e) { if (ok()) lost(e); }
      },
      async pick() {
        const me = ++turn, ok = () => me === turn && !ctx.signal.aborted, wait = (ms) => M.sleep(M.calm() ? 0 : ms);
        try {
          if (!(await graded(ok)) || !ok()) return;
          for (const k of [MID, MID + 1, LAST]) { paint = () => log.bars(k, 2); paint(); log.year(k); await wait(k === LAST ? 500 : 480); if (!ok()) return; }
          said();
        } catch (e) { if (ok()) lost(e); }
      },
    };
  };

  /* ================================================================ 確認テストの図 */

  /** 2つに分かれた帯。上の段は学習データの札、下の段は予想の帯で、幅はどちらも300 */
  const share = (p) => h("div.l-train-fig.l-train-q", M.sketch(300, 36, { label: `「9時」${pc(p)}、「10時」${pc(1 - p)}の帯` },
    s("rect", { class: "said", x: 1, y: 2, width: 298 * p, height: 32 }), p < 1 && [M.stroke(M.pen("share").hatch(1 + 298 * p, 2, 298 * (1 - p), 32, 6.5), "shu thin"), s("path", { class: "shu", d: `M${1 + 298 * p} 2V34` })],
    s("path", { class: "frame", d: M.pen("share" + p).rect(1, 2, 298, 32, 0.5) }), s("text", { class: "halo", x: 1 + 149 * p, y: 24, "text-anchor": "middle" }, `9時 ${pc(p)}`), p < 1 && s("text", { class: "halo", x: 1 + 298 * p + 149 * (1 - p), y: 24, "text-anchor": "middle" }, `10時 ${pc(1 - p)}`)));
  const slips = (n) => h("div.l-train-fig.l-train-q", M.sketch(300, 62, { label: `学習データの10文。「9時」が${n}文、古い「10時」が${TEN - n}文` },
    Array.from({ length: TEN }, (_, i) => { const old = i >= n, x = i * 30; return s("g", s("rect", { class: "slip" + (old ? " old" : ""), x: x + 1.5, y: 20, width: 27, height: 38, rx: 2.5 }), s("text", { class: "tick", x: x + 15, y: 36, "text-anchor": "middle" }, old ? "旧" : "新"), s("text", { class: "num", x: x + 15, y: 53, "text-anchor": "middle" }, old ? "10" : "9")); }), s("text", { class: "ai tick", x: 1, y: 13 }, "学習データ（受付時間の10文）")));

  /* ================================================================ 章の中身 */

  M.lesson("train", {
    keywords: ["損失", "学習率", "事前学習"],
    goals: ["損失が、何を採点した数かを説明できる", "でたらめな重みが言葉を覚えるまでの流れを説明できる", "学習データの量や誤りが、答えにどう表れるかを判断できる"],
    tomorrow: ["答えを信じる前に、世の中によく書かれている話かを考える。", "有名でない会社や人についての答えは、公式の情報で確かめる。", "追加の学習をさせる前に、古い文と誤りをデータから取り除く。"],

    steps: [
      {
        id: "loss",
        title: "当たり外れに、点数を付ける",
        figure: "文の上に並ぶ、損失の塔",
        cards: [
          { kind: "see", say: "学習前の豆LLM（小さな本物のモデル）が続きを当てます。外すほど[[loss|損失]]の塔が高くなります。" },
          { kind: "touch", say: "藍色の端を右へ引いて、正解「魚」に付ける確率を上げてください。", goals: [{ id: "half", t: "塔を半分の高さにする" }, { id: "one", t: "塔を1段にする" }] },
          { kind: "guess", key: "top", say: "同じ文を、学習後の豆LLMが当てます。いちばん高く残る塔は、どの札でしょう。", options: ["1つ目の太郎", "大きな", "魚"] },
          { kind: "touch", say: "塔を左右になぞると、その札の候補が、上の帯に出ます。", goals: [{ id: "taro", t: "2つの太郎を見比べる" }, { id: "place", t: "場所で迷った塔を見つける" }] },
          { kind: "got", say: "損失は、<mark>正解に付けた確率の低さを測る点数</mark>です。学習は、この平均を小さくします。", sub: "文章の続きが決まらない所には、学習の後も損失が残ります。", big: { as: "same", t: "測り方は同じです。決まらない分は、モデルを大きくしても残ります。" } },
        ],
        scene: lossScene,
        more: { title: "損失を数で書くと", html: "<p>塔の1段は、損失0.69にあたります。この文の平均は、学習前が6.15、学習後が0.53でした。</p><p>「平均して何択で迷っているか」に直した数もあり、パープレキシティと呼びます。0.53なら、約1.7択です。</p><p>どちらの数も、文章の切り分け方が違うモデルどうしでは、そのまま比べられません。1トークンの長さが違うからです。</p>" },
      },
      {
        id: "slope",
        title: "坂を下るように、少しずつ直す",
        figure: "損失の谷を下りる玉",
        cards: [
          { kind: "see", say: "会費を当てる、[[parameter|重み]]1個の模型です。左右が重みの値、高さが損失です。" },
          { kind: "see", say: "1〜4の順に谷を1歩下ると、[[training|学習]]1回分です。" },
          { kind: "guess", key: "floor", say: "会費の10文のうち、3文は古い「500円」。谷底で、「500円」の予想は何%でしょう。", options: ["0%", "30%", "50%"] },
          { kind: "touch", say: "[[lr|学習率]]は、1歩の大きさを決める数です。藍色の丸を引いて、変えてください。", goals: [{ id: "fast", t: "5歩以内で谷底に着く" }, { id: "over", t: "谷を飛びこえ続ける" }] },
          { kind: "touch", say: "学習データの切れ目を右へ引くと、古い文が減ります。谷底は、どこへ動くでしょう。", goals: [{ id: "ten", t: "500円を10%にする" }, { id: "zero", t: "500円を消す" }] },
          { kind: "got", say: "学習で近づくのは、<mark>「正しい答え」ではなく、データでの割合</mark>です。", sub: "この坂の傾きを、[[gradient|勾配]]と呼びます。", big: { as: "partly", t: "坂を下るのは同じです。割合は、前に書かれた文によっても変わります。" }, work: "追加の学習をさせる前に、古い文や誤った文をデータから取り除きます。" },
        ],
        scene: slopeScene,
        more: { title: "全部の重みの傾きを、どう求めるか", html: "<p>本物のモデルには、重み（パラメーター）が何億個もあります。1個ずつ動かして試していては、とても間に合いません。</p><p>そこで、出力の間違いから入力の側へ計算をさかのぼり、全部の重みの傾きをまとめて求めます。これを[[backprop|誤差逆伝播法]]と呼びます。1986年の論文をきっかけに、広く知られるようになりました。</p><p>求めるのは傾きだけです。重みを動かすのは、その次の手順です。</p>" },
      },
      {
        id: "grow",
        title: "ページの中で、一から育てる",
        figure: "学習の進み方と、いま書ける文",
        cards: [
          { kind: "see", say: "豆LLMより小さな、重み13,728個のモデル。学習の前に書かせると、でたらめです。" },
          { kind: "guess", key: "first", say: "この場で300回学習させます。先に整うのは、文の形と、話のつじつまの、どちらでしょう。", options: ["文の形", "つじつま", "ほぼ同時"] },
          { kind: "touch", say: "縦線を動かすと、前の回の文が出ます。損失の線と、文を見比べてください。", goals: [{ id: "flat", t: "形だけの文を探す" }, { id: "second", t: "もう一度下がる所を探す" }] },
          { kind: "guess", key: "fresh", say: "「あおい」の文を50本書かせます。教えていない下の段も、書くでしょうか。", options: ["書けない", "たまに書く", "よく書く"] },
          { kind: "got", say: "規則を教えなくても、<mark>続きを当てて直すだけで、形とつじつまが身に付きます</mark>。", sub: "ほかの人の文で覚えた組み合わせを、「あおい」の文にも使います。", big: { as: "partly", t: "2021年の研究でも、文法は早く、事実の知識は遅く身に付きました。" } },
        ],
        scene: growScene,
        more: { title: "1回の学習で、していること", html: "<p>36文から、くじで8文を選び、まとめて読ませます。このひと組が[[batch|バッチ]]です。8文ぶんの傾きを平均してから、13,728個の重みを一度に動かします。300回で、のべ2,400文を読みました。</p><p>歩幅は、[[adam|Adam]]という手法で、重みごとに変えています。GPT-3（2020年）の学習にも使われた手法です。</p><p>学習率は、モデルと手法に合わせて決めます。前の節の模型では3〜8で早く着きましたが、ここでは0.01、豆LLMでは最大0.003です。</p>" },
      },
      {
        id: "record",
        title: "豆LLMの成長記録",
        figure: "6つの回の損失の塔と、覚えた事実の棒",
        cards: [
          { kind: "see", say: "豆LLMの[[pretraining|事前学習]]の記録です。文章は約7万編、学習は6,000回。" },
          { kind: "touch", say: "塔を押すと、その回の豆LLMが、同じ書き出しで話を書きます。", goals: [{ id: "swap", t: "食い違う話を探す" }, { id: "fit", t: "つながる話を探す" }] },
          { kind: "see", say: "人の仕事や好物を8択で聞きました。左は、答えが学習データに出る文の数です。" },
          { kind: "guess", key: "rare", say: "600回から先、塔はほぼ縮みません。10文の人の正解数は、どうなるでしょう。", options: ["増えない", "まだ増える", "減る"] },
          { kind: "touch", say: "左の文の数を押して、覚えた早さを比べてください。", goals: [{ id: "late", t: "遅い2つを探す" }, { id: "none", t: "覚えない1つを探す" }] },
          { kind: "got", say: "<mark>めったに出ない事実は、後から覚えます</mark>。一度も出ない事実は、覚えません。", sub: "約52万文中、10文の人の答えは計160文。塔には、ほぼ表れません。", big: { as: "partly", t: "2023年の研究でも、学習データに少ない知識ほど間違えがちでした。" }, work: "聞く前に、世の中によく書かれている話かを考えます。" },
        ],
        scene: recordScene,
        more: { title: "本物の学習は、どれくらいの量か", html: "<p>豆LLMは約7万編をくり返し読み、のべ約4,900万トークンで学習しました。GPT-3（2020年）は3,000億トークン、Llama 3.1の最大のモデル（2024年）は約15.6兆トークンです。</p><p>中身も効きます。2021年に公開された実験では、15億パラメーターのモデルで、学習データから同じ文の重なりを除きました。すると、書き出しを与えずに書かせたときの丸写しが、約10分の1に減りました。</p>" },
      },
    ],

    quiz: [
      { id: "rest", type: "tap", layout: "row", q: "学習後の豆LLMが、話の続きを順に当てます。損失の塔が、いちばん高く残る札はどれですか。", parts: [
        { t: "ある日", why: "約1.7段です。話の始まりは「ある日」が多いので、人の名前を当てるよりは易しくなります。" },
        { t: "、", name: "「、」", why: "ほぼ0段です。「ある日」の次は、「、」にほぼ決まっています。" },
        { t: "花子", ok: true, why: "約4.2段です。だれの話が始まるかは、ここまでの文では決まりません。" },
        { t: "は", why: "ほぼ0段です。人の名前の次は、「は」に決まっています。" },
      ] },
      { id: "cycle", type: "order", q: "学習の1回分を、起こる順に並べてください。", items: ["文を読み、次のトークンの確率を出す", "正解に付けた確率から、損失を測る", "重みごとに、損失の傾きを求める", "すべての重みを、少しだけ動かす"], why: "傾きは、測った損失から求めるので、3つ目です。動かしたら、直した重みで1つ目に戻ります。" },
      { id: "client", q: "AIが、有名な会社は正しく説明し、小さな取引先は間違えました。合う説明はどれですか。", options: [
        { t: "小さな取引先のことは、学習データにほとんど出てこない", ok: true, why: "めったに出ない事実ほど、覚えるのが後になります。資料を渡してから聞くほうが確かです。" },
        { t: "質問した回数が少ないので、AIが覚えていない", why: "質問するだけでは、重みは変わりません。変わるのは、学習のときです。" },
        { t: "間違った文は損失が大きいので、学習から外れている", why: "自動では外れません。間違った文も、データに出てくるとおりに覚えます。" },
        { t: "文の形が整っているので、間違いではないはず", why: "文の形は、事実より先に身に付きます。整っていても、正しい証拠にはなりません。" },
      ] },
      { id: "mix", type: "tap", layout: "col", q: "受付時間の文を、新しい6つと古い4つ、学習させました。モデルの予想に近い帯は、どれですか。", fig: () => slips(6), parts: [
        { name: "9時が100%", fig: () => share(1), why: "モデルは、どちらが正しいかを見分けません。古い文の分も覚えます。" },
        { name: "9時が60%、10時が40%", fig: () => share(0.6), ok: true, why: "データの割合に近づきます。古い文は、学習の前に取り除きます。" },
        { name: "半分ずつ", fig: () => share(0.5), why: "2つあるから半々、にはなりません。多く出てくるほうが高くなります。" },
      ] },
    ],

    explain: {
      prompt: "「ただの数の集まりが、どうして文章を書けるようになるの？」と聞かれました。2〜3文で説明してください。",
      points: ["文章の続きを当てさせ、正解に付けた確率から損失を測る", "損失が下がる向きに、すべての重みを少しずつ動かす", "これをくり返すと、学習データでの言葉の出方が重みに残る"],
      model: "はじめはでたらめな重みに文章を読ませ、次のトークンを当てさせます。正解に付けた確率が低いほど大きくなる「損失」を測り、それが下がる向きに、すべての重みを少しずつ動かします。これを大量の文章でくり返すと、学習データでの言葉の出方が重みに残り、文章を書けるようになります。",
    },

    sources: [
      { t: "Jurafsky & Martin, Speech and Language Processing（第3版の草稿。交差エントロピーの損失）", u: "https://web.stanford.edu/~jurafsky/slp3/" },
      { t: "Hugging Face, Perplexity of fixed-length models", u: "https://huggingface.co/docs/transformers/perplexity" },
      { t: "Hoffmann ほか（2022）, Training Compute-Optimal Large Language Models（大きくしても残る損失）", u: "https://arxiv.org/abs/2203.15556" },
      { t: "Rumelhart, Hinton, Williams（1986）, Learning representations by back-propagating errors", u: "https://www.nature.com/articles/323533a0" },
      { t: "Kingma & Ba（2014年公開）, Adam: A Method for Stochastic Optimization", u: "https://arxiv.org/abs/1412.6980" },
      { t: "Liu ほか（2021）, Probing Across Time: What Does RoBERTa Know and When?（身に付く順番。穴埋めで学ぶモデルでの実験）", u: "https://aclanthology.org/2021.findings-emnlp.71/" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の学習量）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（Llama 3.1の学習量）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Lee ほか（2021年公開）, Deduplicating Training Data Makes Language Models Better（重なりを除いた実験）", u: "https://arxiv.org/abs/2107.06499" },
      { t: "Kandpal ほか（2023）, Large Language Models Struggle to Learn Long-Tail Knowledge（まれな知識）", u: "https://proceedings.mlr.press/v202/kandpal23a.html" },
    ],
  });
})((globalThis.Mame ??= {}));
