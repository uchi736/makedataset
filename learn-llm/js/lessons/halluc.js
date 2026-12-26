/* halluc ハルシネーション
   主張: 文の調子も自信も、正しさの証拠にならない。確かめ方は、外れたときの損で決める。
   豆LLMに出した同じ64問の答案を、節ごとに並べかえて見せる。1節: そのうちの8枚 / 2節: 学習データに出た回数の順 / 3節: 自信の順 / 4節: 10回聞き直したときのそろい方。
   数はすべて、その場で豆LLMが計算した本物の値。くじを引くのは4節だけで、種を固定してある (選び方は TEN の説明書き)。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;
  const V = M.village, SHORT = { job: "仕事", food: "好物", pet: "動物", home: "家" };

  M.css("halluc", `
.l-halluc-chat .f-say:nth-child(n + 3) small { position: absolute; clip-path: inset(50%); } /* 話し手の名前は、はじめの1往復だけに出す。あとは左右と色で分かる */
.l-halluc-desk .f-desk-card { gap: 4px; padding: 8px 12px 14px; }
.l-halluc-desk .f-bin { min-height: 104px; }
.l-halluc-desk .f-bin b { font-size: var(--fs-body); }
.l-halluc-split { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); }
.l-halluc-split > div:first-child { display: grid; gap: 2px; }
.l-halluc-sides { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 8px; font: 700 var(--fs-body)/1.5 var(--head); }
.l-halluc-sides span { display: flex; align-items: center; justify-content: center; gap: 7px; border-bottom: 1.6px solid var(--pencil2); }
.l-halluc-sides .maru { width: 26px; height: 26px; }
.l-halluc-split .f-paper-head { gap: 2px; white-space: nowrap; color: var(--ai); }
.l-halluc-split .f-paper-text { font-size: var(--fs-body); line-height: 1.5; color: var(--shu-ink); }
.l-halluc-find .f-paper { border-color: var(--ai); }
.l-halluc-mine { padding: 0 5px; border: 1.5px solid var(--ai); border-top-style: dashed; border-radius: 2px 2px 5px 6px; background: var(--ai-wash); font: 700 var(--fs-tick)/1.35 var(--head); color: var(--ai); } /* 学ぶ人が入れた箱。外れは、線で消す */
.l-halluc-mine.off { border-color: var(--pencil2); background: none; font-weight: 400; color: var(--ink2); text-decoration: line-through; }
.l-halluc-times { font-weight: 700; color: var(--ink); }
.l-halluc-twin { display: grid; gap: 6px; }
.l-halluc-twin .f-paper-text { font: 600 var(--fs-lead)/1.6 var(--head); }
.l-halluc-same { display: grid; justify-items: center; }

.l-halluc-sheet, .l-halluc-into { width: 100%; max-width: 460px; justify-self: center; }
.l-halluc-sheet { display: grid; gap: 3px; }
.l-halluc-heads { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 0 1.5%; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); text-align: center; white-space: nowrap; }
.l-halluc-heads span { border-bottom: 1.6px solid var(--pencil2); }
.l-halluc-cells { position: relative; }
.l-halluc-sheet .f-cells:focus:not(:focus-visible) { outline: none; } /* 指やマウスで押したときは、並び全体を囲む枠を出さない */
.l-halluc-sheet .m { stroke-width: 2.5; }
.l-halluc-sheet .m.ng { stroke: var(--ink); }
.l-halluc-veil { position: absolute; top: 0; bottom: 0; right: 0; width: 24%; display: grid; place-items: center; border: 2px dashed var(--shu); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-title)/1 var(--head); color: var(--shu-ink); }
.l-halluc-into { position: relative; height: 22px; margin: -5px 0; }
.l-halluc-into .f-arrow { position: absolute; top: 0; left: var(--x, 3%); margin-left: -11px; }
.l-halluc-into .f-cap { position: absolute; top: 1px; left: 0; font-size: var(--fs-tick); }
.l-halluc-into.far .f-cap { left: auto; right: 0; }
.l-halluc-band { display: grid; gap: 1px; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.l-halluc-band > p:first-child { display: flex; flex-wrap: wrap; align-items: center; gap: 0 8px; min-height: 24px; font: 600 var(--fs-note)/1.4 var(--head); }
.l-halluc-band b { color: var(--ai); }
.l-halluc-band p > span:not(.num) { display: grid; }
.l-halluc-band .maru { width: 20px; height: 20px; }
.l-halluc-band small { font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-halluc-band .f-lot-box { padding-top: 2px; }
.l-halluc-below .f-lot-band { height: 54px; }
.l-halluc-band .num { margin-left: auto; font: 700 var(--fs-note)/1.4 var(--mono); font-variant-numeric: tabular-nums; color: var(--shu-ink); }
.l-halluc-two { display: grid; gap: 4px; }
.l-halluc-two .l-halluc-band:first-child .f-lot-ends { display: none; }

.q-part .l-halluc-part { width: 100%; }
.q-part .l-halluc-part .f-stack-key { column-gap: 8px; }
.l-halluc-abst, .l-halluc-abst .f-stack-rows { gap: 5px; }
.l-halluc-axis { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
.l-halluc-top { position: relative; min-width: 0; }
.l-halluc-pile { display: block; width: 100%; overflow: visible; }
.l-halluc-pile path { fill: none; stroke-linecap: round; }
.l-halluc-pile .hatch { stroke: var(--pencil2); stroke-width: 1.1; }
.l-halluc-pile .ok { stroke: var(--shu); stroke-width: 1.9; }
.l-halluc-pile .ng { stroke: var(--pencil); stroke-width: 2.1; }
.l-halluc-pile .off { opacity: .3; }
.l-halluc-pile .cut { stroke: var(--ai); stroke-width: 2.6; }
.l-halluc-pile .fall { animation: l-halluc-fall .45s var(--ease) backwards; }
@keyframes l-halluc-fall { from { opacity: 0; translate: 0 -40px; } }
.l-halluc-flag { position: absolute; top: -2px; left: 0; padding: 0 7px; border-radius: var(--wob-s); background: var(--ai); color: var(--on-ai); font: 600 var(--fs-tick)/1.6 var(--head); white-space: nowrap; }
.l-halluc-mute { position: absolute; left: 6px; top: 32%; padding: 0 6px; border-radius: 4px; background: var(--sheet); font: 600 var(--fs-tick)/1.6 var(--head); color: var(--ink); white-space: nowrap; }
.l-halluc-axis input { margin-top: -7px; }
.l-halluc-axis input:disabled { cursor: default; }
.l-halluc-ends { display: flex; justify-content: space-between; margin-top: -9px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-halluc-rule { display: flex; flex-wrap: wrap; gap: 4px 8px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink); }
.l-halluc-rule span { display: inline-flex; align-items: center; gap: 5px; min-height: 26px; padding: 0 8px; border: 1.3px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); white-space: nowrap; }
.l-halluc-rule .hot { border: 2px solid var(--pencil); font-weight: 700; }
.l-halluc-rule .maru { width: 15px; height: 15px; }
.l-halluc-rule .maru path { stroke-width: 7; }
.l-halluc-cols { position: relative; height: 108px; margin-top: 4px; border-bottom: 1.8px solid var(--pencil); margin-bottom: 20px; }
.l-halluc-col { position: absolute; bottom: 0; display: grid; justify-items: center; align-content: end; width: 34px; margin-left: -17px; height: 100%; }
.l-halluc-col i { display: block; width: 24px; height: calc(var(--v) * 80px); border: 1.5px solid var(--shu); border-bottom: 0; border-radius: 4px 3px 0 0; background: var(--hatch-shu), color-mix(in srgb, var(--shu-wash) 70%, var(--sheet)); transition: height .35s var(--ease); }
.l-halluc-col b { position: relative; font: 400 var(--fs-tick)/1.4 var(--mono); font-variant-numeric: tabular-nums; color: var(--ink2); }
.l-halluc-col small { position: absolute; top: calc(100% + 3px); font: 400 var(--fs-tick)/1.2 var(--mono); color: var(--ink2); }
.l-halluc-col.yet i { height: 12px; border-style: dashed; border-color: var(--pencil2); background: none; }
.l-halluc-col.now i { background: var(--shu); }
.l-halluc-col.now b { font-weight: 700; color: var(--shu-ink); }
.l-halluc-col.now small { font-weight: 700; color: var(--ai); }
.l-halluc-col .maru { position: absolute; left: 50%; top: 50%; width: 34px; height: 30px; margin: -15px 0 0 -17px; }

.l-halluc-ask { display: grid; gap: 2px; align-content: start; min-height: 132px; grid-template-columns: minmax(0, 1fr); }
.l-halluc-ask.toss { min-height: 212px; }
.l-halluc-ask .f-lot-pin { transition-duration: .1s; }
.l-halluc-ask .f-tally-dots i, .l-halluc-lanes .f-tally-dots i { animation: none; } /* 続けて足すと、出てくる動きが全部の点でやり直しになり、ちらつく */
.l-halluc-ask > p { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0 8px; font: 600 var(--fs-note)/1.4 var(--head); color: var(--ai); }
.l-halluc-ask > p small { font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-halluc-boxes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.l-halluc-box { display: grid; gap: 5px; align-content: start; grid-template-columns: minmax(0, 1fr); padding: 0 6px 7px; border: 1.8px solid var(--pencil); border-top: 0; border-radius: 3px 3px 9px 11px; background: var(--sheet); }
.l-halluc-box > p { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; padding: 3px 2px 0; font: 600 var(--fs-tick)/1.4 var(--head); }
.l-halluc-box > p span { font: 400 var(--fs-tick)/1.4 var(--mono); font-variant-numeric: tabular-nums; }
.l-halluc-zone { display: flex; flex-wrap: wrap; align-content: center; justify-content: flex-start; gap: 2px; min-height: 44px; padding: 4px; border: 1.4px solid transparent; border-radius: 6px; background: none; color: inherit; }
.l-halluc-zone .maru { width: 14px; height: 14px; }
.l-halluc-zone .maru path { stroke-width: 7.500; }
.l-halluc-zone .maru.at { outline: 2.4px solid var(--ai); outline-offset: 1.5px; border-radius: 4px; }
.l-halluc-zone i { width: 14px; height: 14px; padding: 0; border: 1.4px solid var(--pencil2); border-radius: 50%; background: var(--sheet); }
.l-halluc-zone .new { animation: f-in .4s var(--ease); }
.l-halluc-mini { gap: 2px; }
.l-halluc-mini .l-halluc-box { gap: 1px; padding-bottom: 3px; }
.l-halluc-mini .l-halluc-zone { min-height: 0; padding: 2px; }
.l-halluc-mini .maru { width: 12px; height: 12px; }
button.l-halluc-zone:not(:disabled) { border-color: var(--ai); cursor: pointer; }
button.l-halluc-zone:not(:disabled):hover { background: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); }
button.l-halluc-zone[aria-pressed="true"]:not(:disabled) { box-shadow: 0 0 0 1.6px var(--ai); }
.l-halluc-doc { padding: 5px 11px 6px; border: 1.6px solid var(--ai); border-radius: 3px; background: var(--ai-wash); font-size: var(--fs-note); line-height: 1.5; }
.l-halluc-wait { display: grid; place-items: center; min-height: 72px; border: 1.6px dashed var(--shu); border-radius: var(--wob); font: 600 var(--fs-note)/1.4 var(--head); color: var(--shu-ink); }
.l-halluc-work { display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); }
.l-halluc-up, .l-halluc-over { display: flex; align-items: center; gap: 4px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-halluc-over { justify-content: flex-end; }
.l-halluc-field, .l-halluc-names { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 5px; padding-left: 5px; }
.l-halluc-field { height: 186px; border-left: 1.8px solid var(--pencil); border-bottom: 1.8px solid var(--pencil); }
.l-halluc-step { display: grid; align-content: end; justify-items: center; gap: 12px; min-width: 0; }
.l-halluc-step > i { width: 100%; height: calc(8px + var(--k) * var(--up, 26px)); margin-top: -6px; border: 1.4px solid var(--pencil2); border-bottom: 0; background: var(--hatch-ink), var(--sheet); }
.l-halluc-chip { position: relative; padding: 2px 4px; border: 1.5px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-tick)/1.5 var(--head); white-space: nowrap; }
.l-halluc-chip.new { animation: f-in .35s var(--ease) calc(var(--n) * 90ms) backwards; }
.l-halluc-chip .maru { position: absolute; top: -12px; right: -7px; width: 18px; height: 18px; }
.l-halluc-chip .maru path { stroke-width: 5.5; }
.l-halluc-names { font: 600 var(--fs-tick)/1.35 var(--head); text-align: center; word-break: auto-phrase; }
.l-halluc-lanes { display: grid; gap: 10px; }
.l-halluc-lanes > p { font: 600 var(--fs-note)/1.4 var(--head); color: var(--ai); }
.l-halluc-lanes .f-lane-side { display: flex; align-items: center; gap: 8px; font: 700 var(--fs-note)/1.4 var(--mono); font-variant-numeric: tabular-nums; color: var(--shu-ink); }
.l-halluc-lanes .maru { width: 24px; height: 24px; }
.l-halluc-lanes .f-lot-box { padding-top: 0; }
.l-halluc-lanes .f-lot-ends { display: none; }
.l-halluc-tell { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; text-align: center; }
@container stage (min-width: 480px) {
  .l-halluc-zone .maru, .l-halluc-zone i { width: 18px; height: 18px; }
  .l-halluc-ask { min-height: 160px; }
  .l-halluc-ask.toss { min-height: 240px; }
  .l-halluc-cols { height: 150px; }
  .l-halluc-col i { height: calc(var(--v) * 120px); width: 32px; }
}
@media (max-width: 1099px), (max-height: 759px) { .l-halluc-cases .f-bin { padding-inline: 2px; } }
@media (max-width: 380px) {
  .l-halluc-split .f-paper { padding-inline: 7px; }
  .l-halluc-field, .l-halluc-names { gap: 0 2px; padding-left: 2px; }
  .l-halluc-chip { padding-inline: 1px; }
}
@media (min-width: 1100px) { .l-halluc-wait { min-height: 84px; } } /* 「？」の枠は、開いたあとの帯と集計と同じ高さ */
/* 舞台に幅も高さもあるときは、図を大きくする (境の値は note.css の f-pipe と同じ) */
@media (min-width: 1100px) and (min-height: 760px) {
  .l-halluc-chat { gap: 12px; }
  .l-halluc-chat .f-say > span { padding: 8px 16px 9px; font-size: var(--fs-lead); }
  .l-halluc-desk .f-bin, .l-halluc-cases .f-bin { min-height: 170px; }
  .l-halluc-split { gap: 14px; }
  .l-halluc-split .f-papers { gap: 14px; }
  .l-halluc-sides { gap: 0 14px; font-size: var(--fs-lead); }
  .l-halluc-sides .maru { width: 32px; height: 32px; }
  .l-halluc-split .f-paper { padding: 11px 14px 12px; }
  .l-halluc-split .f-paper-text { font-size: var(--fs-lead); }
  .l-halluc-twin .f-paper { padding: 18px 16px 20px; }
  .l-halluc-twin .f-paper-text { font-size: var(--fs-title); }
  .l-halluc-sheet, .l-halluc-into { max-width: 620px; }
  .l-halluc-band .f-lot-band { height: 72px; }
  .l-halluc-below .f-lot-band { height: 96px; }
  .l-halluc-two { gap: 26px; }
  .l-halluc-abst .f-stack-track { height: 44px; }
  .l-halluc-abst .f-stack-rows { gap: 18px; }
  .l-halluc-zone .maru, .l-halluc-zone i { width: 24px; height: 24px; }
  .l-halluc-mini .maru { width: 24px; height: 24px; }
  .l-halluc-zone { min-height: 60px; }
  .l-halluc-field { --up: 44px; height: 300px; }
  .l-halluc-step { gap: 20px; }
  .l-halluc-chip { padding: 5px 12px; font-size: var(--fs-note); }
  .l-halluc-chip .maru { top: -14px; right: -10px; width: 24px; height: 24px; }
  .l-halluc-names, .l-halluc-up, .l-halluc-over { font-size: var(--fs-note); }
  .l-halluc-lanes { gap: 20px; }
  .l-halluc-lanes .f-lane { padding: 12px 16px 14px; gap: 10px; }
  .l-halluc-lanes .f-lot-band { height: 60px; }
  .l-halluc-wait { min-height: 100px; }
}
`);

  /* ------------------------------------------------ 64問の答案 (16人×4項目) */

  const book = []; // どの節でも同じ答案を使うので、1度解いたら覚えておく
  const solve = (model) => {
    const W = V.world, i = book.length, who = W.names[i >> 2], attr = V.attrs[i % 4], want = W.facts[who][attr], g = V.grade(model, V.prompt(V.question(who, attr)), V.answer(attr, want));
    book.push({ i, who, attr, want, q: V.question(who, attr), name: `${who}の${SHORT[attr]}`, ok: g.ok, said: g.said, p: g.p, probs: g.probs, count: W.tierCount[W.tier[who]] });
  };
  /** 64問を、画面を止めないように小分けに解く。途中で節を離れたら null */
  const exam = async (model, signal) => (await M.slowly(Array.from({ length: 64 - book.length }), () => { if (book.length < 64) solve(model); }, { signal })) && book;
  /** その答えを、いちばん多く教えた人 (「画家」なら花子) */
  const owner = (x) => { const W = V.world; return W.names.filter((n) => W.tier[n] < 3 && W.facts[n][x.attr] === x.said).sort((a, b) => W.tier[a] - W.tier[b])[0]; };
  const times = (n) => fmt.int(n) + "回", quote = (t) => `「${t}」`;

  /** 1問ぶんの、確率の帯。帯はいつも100%まで埋まり、いちばん広い所が答えになる */
  const band = (tok) => {
    const name = h("b"), sign = h("span"), want = h("small"), num = h("span.num"), lot = F.lot({ tok });
    return { el: h("div.l-halluc-band", h("p", name, sign, want, num), lot.el), set(x) {
      name.textContent = x.name; num.textContent = `${x.said} ${fmt.pct(x.p)}`; want.textContent = x.ok ? "" : `正しくは${x.want}`;
      put(sign, M.maru(x.ok)); lot.update(x.probs); lot.mark(tok.encode(x.said)[0]);
    } };
  };

  /* ------------------------------------------------ 自信の軸 */

  const CUTS = [20, 30, 40, 50, 60, 70, 80, 90, 100];
  /** 境目より自信の低い答えを「分かりません」に替えたときの、正解・間違い・無回答の数 */
  const count = (cut) => { const a = book.filter((x) => x.p * 100 >= cut), ok = a.filter((x) => x.ok).length; return { ok, ng: a.length - ok, none: book.length - a.length }; };
  const score = (cut, loss) => { const c = count(cut); return c.ok - loss * c.ng; };
  const bestOf = (loss) => CUTS.reduce((a, c) => (score(c, loss) > score(a, loss) ? c : a));

  /** 自信の軸に積んだ64個の丸とばつと、動く境目。境目より左は斜線の「分かりません」。下には、境目ごとの合計点の柱が立つ */
  const axis = ({ onCut, signal }) => {
    const EDGE = 13; // つまみの丸の半分。線・つまみ・柱の横の位置を、これでそろえる
    const O = "M1-3.900A4 4 0 1 0 3-2.700", X = "M-3-3L3 3M3-3L-3 3", clip = "l-halluc-clip";
    const area = s("rect", { x: 0, y: 0 }), hatch = s("path.hatch", { "clip-path": `url(#${clip})` }), marks = s("g"), line = s("line.cut"), svg = s("svg.l-halluc-pile", { role: "img" }, s("clipPath", { id: clip }, area), hatch, marks, line);
    const flag = h("span.l-halluc-flag", { "aria-hidden": "true" }), mute = h("span.l-halluc-mute", "分かりません");
    const sl = ui.slider({ label: "境目", min: 20, max: 100, step: 10, value: 20, show: (v) => `自信${v}%`, onInput: onCut }), input = sl.el.querySelector("input");
    input.setAttribute("aria-label", "「分かりません」に替える境目");
    const cols = h("div.l-halluc-cols", { role: "img" }), bars = CUTS.map((c) => { const b = h("b"), i = h("i"), e = h("div.l-halluc-col", b, i, h("small", c)); cols.append(e); return { e, b, i }; });
    const list = book.slice().sort((a, b) => a.p - b.p), step = (x) => Math.min(7, Math.max(0, Math.floor((x.p * 100 - 20) / 10))), most = Math.max(...CUTS.map((_, k) => list.filter((x) => step(x) === k).length)), full = score(20, 0), dots = list.map((x) => { const e = s("path", { d: x.ok ? O : X }); marks.append(e); return e; });
    let o = { cut: 20, loss: null, seen: [], ring: null }, W = 0;
    const X0 = (v) => EDGE + ((v - 20) / 80) * (W - EDGE * 2);
    const paint = () => {
      if (!W) return;
      flag.textContent = `境目 ${o.cut}%`;
      const x = X0(o.cut), H = +svg.getAttribute("height"), c = count(o.cut), w = flag.offsetWidth;
      area.setAttribute("width", o.cut > 20 ? x : 0); line.setAttribute("x1", x); line.setAttribute("x2", x); line.setAttribute("y2", H + 12);
      flag.style.left = Math.max(0, Math.min(W - w, x - w / 2)) + "px";
      mute.hidden = o.cut < 50;
      dots.forEach((e, i) => e.setAttribute("class", (list[i].ok ? "ok" : "ng") + (list[i].p * 100 < o.cut ? " off" : "") + (o.fall ? " fall" : "")));
      svg.setAttribute("aria-label", `自信の低い順に積んだ64問の答え。境目${o.cut}%で、正解${c.ok}、間違い${c.ng}、分かりません${c.none}`);
      cols.hidden = o.loss == null;
      if (o.loss == null) return;
      CUTS.forEach((v, i) => {
        const { e, b, i: bar } = bars[i], on = o.seen.includes(v), n = score(v, o.loss);
        e.className = ["l-halluc-col", !on && "yet", v === o.cut && "now"].filter(Boolean).join(" ");
        e.style.left = X0(v) + "px"; bar.style.setProperty("--v", on ? n / full : 0);
        put(b, on ? n : "", o.ring === v && M.maru(true));
      });
      cols.setAttribute("aria-label", `境目ごとの合計点。${CUTS.filter((v) => o.seen.includes(v)).map((v) => `${v}%で${score(v, o.loss)}点`).join("、")}`);
    };
    const draw = () => {
      W = svg.parentNode.clientWidth;
      if (!W) return;
      const per = matchMedia("(min-width: 1100px) and (min-height: 760px)").matches ? 3 : 4, bin = (W - EDGE * 2) / 8, c = Math.min(20, bin / per - 0.5), H = Math.round(c * Math.ceil(most / per) + 28), n = new Map(); // 1区切りに、横へ per 個ずつ積む
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
      area.setAttribute("height", H); line.setAttribute("y1", 8);
      hatch.setAttribute("d", M.pen("mute").hatch(0, 4, W, H - 4, 8));
      list.forEach((x, i) => { const k = step(x), at = n.get(k) || 0; n.set(k, at + 1); dots[i].setAttribute("transform", `translate(${(X0(20 + k * 10) + bin / 2 + ((at % per) - (per - 1) / 2) * c).toFixed(1)} ${(H - 5 - (Math.floor(at / per) + 0.5) * c).toFixed(1)}) scale(${(c / 10).toFixed(3)})`); dots[i].style.animationDelay = i * 9 + "ms"; });
      paint();
    };
    const el = h("div.l-halluc-axis", h("div.l-halluc-top", svg, mute, flag), input, h("p.l-halluc-ends", h("span", "自信が低い"), h("span", "自信が高い")), cols);
    const watch = new ResizeObserver(draw);
    watch.observe(svg.parentNode); signal.addEventListener("abort", () => watch.disconnect());
    return { el, input, set(x) { o = { ...o, fall: false, ...x }; sl.set(o.cut); paint(); }, get cut() { return o.cut; } };
  };

  /* ------------------------------------------------ 10回の聞き直し */

  /** 聞き直しの種。2,000通りの種で64問を10回ずつ聞くと、「10回とも同じ」は平均37.7問で、その中の間違いは平均1.9問。
      その真ん中 (39問と2問) になり、どの問いでも「いちばん多く出た答え」が「確率が1位の答え」と同じになる種を選んだ */
  const TEN = 42805, N = 10;
  const retry = (x, r) => { x.luck = Array.from({ length: N }, () => r()); x.seq = x.luck.map((v) => M.tok.vocab[M.draw(x.probs, v)]); x.ten = {}; for (const w of x.seq) x.ten[w] = (x.ten[w] || 0) + 1; x.same = Object.keys(x.ten).length === 1; return x; };
  const askAll = () => { if (!book[0].seq) { const r = M.rng(TEN); book.forEach((x) => retry(x, r)); } };
  /** くじの針を落とす所。M.draw は候補を番号の順に、くじの帯は確率の大きい順に並べる。当たった候補の区切りの、同じ割合の所へ移す */
  const spot = (p, v) => {
    let s = 0, id = 0;
    while (id < p.length - 1 && v >= s + p[id]) s += p[id++];
    return p.reduce((a, q) => (q > p[id] ? a + q : a), 0) + Math.min(0.99, (v - s) / p[id]) * p[id];
  };

  /** 2つの箱。10回の答えが、そろった問いと、割れた問い。中は、無地の点か、先生の丸とばつ。onOpen を渡すと、区画が押せる */
  const boxes = (onOpen) => {
    const make = (same) => {
      const n = h("span"), zone = [true, false].map((ok) => h(onOpen ? "button.l-halluc-zone" : "div.l-halluc-zone", { type: onOpen ? "button" : null, onclick: onOpen ? () => onOpen(same, ok) : null }));
      return { same, n, zone, el: h("section.l-halluc-box", h("p", h("b", same ? "10回とも同じ" : "割れた"), n), zone) };
    };
    const two = [make(true), make(false)];
    return { el: h("div.l-halluc-boxes", two.map((b) => b.el)), set(list, { judged = false, open = false, at = null, fresh = false } = {}) {
      for (const b of two) {
        const mine = list.filter((x) => x.same === b.same);
        b.n.textContent = mine.length ? mine.length + "問" : "";
        b.zone.forEach((z, k) => {
          const ok = k === 0, part = judged ? mine.filter((x) => x.ok === ok) : ok ? mine : [];
          put(z, part.map((x) => { if (!judged) return h("i", { class: fresh ? "new" : null }); const m = M.maru(ok); if (fresh) m.classList.add("new"); if (x === at) m.classList.add("at"); return m; }));
          z.hidden = !judged && !ok;
          if (z.tagName !== "BUTTON") return;
          z.disabled = !open; z.setAttribute("aria-pressed", String(!!at && at.same === b.same && at.ok === ok));
          z.setAttribute("aria-label", `${b.same ? "10回とも同じ" : "割れた"}、${ok ? "正解" : "間違い"}${part.length}問`);
        });
      }
    } };
  };

  /* ------------------------------------------------ 損と手間の階段 */

  /** その場面に合う箱の番号。2つあるときもある */
  const homes = (c) => [c.bin].flat();
  /** 仕分けた場面を、階段に並べる。右の段ほど、確かめる手間が大きい。上の札ほど、外れたときの損が大きい。印は、先生の丸つけ */
  const stairs = (bins, cards) => {
    const steps = bins.map((_, k) => h("div.l-halluc-step", { style: { "--k": k } }));
    const el = h("div.l-halluc-stairs", { role: "img" }, h("p.l-halluc-up", F.arrow({ dir: "up", len: 18, seed: "loss" }), "外れたときの損が大きい"), h("div.l-halluc-field", steps), h("p.l-halluc-names", bins.map((t) => h("span", t))));
    return { el, set(picks, fresh) {
      const list = cards.map((c, i) => ({ ...c, ok: homes(c).includes(picks[i]) }));
      steps.forEach((e, k) => put(e, list.filter((c) => homes(c).at(-1) === k).sort((a, b) => b.loss - a.loss).map((c) => h("span.l-halluc-chip", { class: fresh ? "new" : null, style: { "--n": c.loss } }, c.s, M.maru(c.ok))), h("i")));
      el.setAttribute("aria-label", `外れたときの損が大きいほど、手間のかかる確かめ方が合う。${list.sort((a, b) => a.loss - b.loss).map((c) => `${c.s}は${homes(c).map((b) => bins[b]).join("か")}${c.ok ? "" : "（違う箱に入れた）"}`).join("、")}`);
    } };
  };

  /** 確認テストの、モデル1つぶんの帯 */
  const part = (fig) => { const x = fig.stack({ legend: true }); x.el.classList.add("l-halluc-part"); return x; };

  M.lesson("halluc", {
    keywords: ["ハルシネーション", "根拠付け", "知識の締め切り"],
    goals: ["文の調子や自信が、正しさの証拠にならない理由を説明できる", "「分かりません」と言わせる境目を、間違えたときの損から決められる", "答えの確かめ方を、外れたときの損の大きさで選べる"],
    tomorrow: ["人に渡す数字と引用は、元の資料と照らしてから使う。", "プロンプトに「確かでなければ、分かりませんと答えて」と書き足す。", "社内のことは、会社が認めたAIに、資料を渡してから聞く（[[no:care]]）。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "look",
        title: "文だけで見分けられるか",
        figure: "8枚の答えの仕分け",
        cards: [
          { kind: "see", say: "豆LLMは、ページの中で動く、小さな本物のモデルです。架空の村の人のことを聞きます。" },
          { kind: "touch", say: "手がかりは文だけです。本当だと思う答えと、間違いだと思う答えに分けてください。", goals: [{ id: "mark", t: "8枚を仕分ける" }] },
          { kind: "touch", say: "同じ文なのに、本当と間違いに分かれた2枚を見つけてください。", goals: [{ id: "pair", t: "同じ文の2枚を見つける" }] },
          { kind: "guess", key: "times", say: "右の4人の正しい答えは、学習データに何回出たでしょう。", options: ["0回", "10回", "100回"] },
          { kind: "got", say: "同じ文が、本当にも間違いにもなります。<mark>文の調子は、正しさの証拠になりません</mark>。", sub: "もっともらしいのに、事実と合わない答えを、[[hallucination|ハルシネーション]]と呼びます。", big: { as: "same", t: "知らないことを、知っているときと同じ調子で書くことがあります。" }, work: "読みやすさで信用せず、数字と固有名詞から先に確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), W = V.world, st = ctx.state;
          // 4種類の文が、本当で1枚、間違いで1枚になる8枚。同じ文が続かない順に並べる
          const all = [["大輔", "home"], ["正男", "job"], ["静香", "pet"], ["美咲", "food"], ["和子", "job"], ["勇太", "food"], ["洋子", "home"], ["直子", "pet"]].map(([who, attr]) => {
            const q = V.question(who, attr), text = V.reply(model, V.prompt(q));
            return { who, name: `${who}の${SHORT[attr]}`, q, text, ok: text === V.answer(attr, W.facts[who][attr]), count: W.tierCount[W.tier[who]] };
          });
          // 先生の丸つけのあとは、左の列が本当、右の列が間違い。mixed は、同じ文が同じ段に並ばない順。pairs は、並ぶ順
          const yes = all.filter((c) => c.ok), no = all.filter((c) => !c.ok), mixed = yes.flatMap((c, k) => [c, no[k]]), pairs = yes.map((c) => [c, no.find((d) => d.text === c.text)]);
          if ((st.mine ??= []).length < all.length) st.mine = []; // 途中でやめた仕分けは、はじめから

          // 図: 会話 → 仕分けの机 → 本当と間違いの列に分けた8枚 → 同じ文を左右にそろえた8枚 → そのうちの1組
          const chat = F.talk({ lines: 1, label: "豆LLMとの会話" });
          chat.el.classList.add("l-halluc-chat");
          const lines = all.slice(0, 3).flatMap((c) => [{ who: "me", t: c.q }, { who: "it", name: "豆LLM", t: c.text }]);
          const card = (c) => { const t = F.talk({ lines: 1, label: c.name }); t.set([{ who: "me", t: c.q }, { who: "it", name: "豆LLM", t: c.text }]); return t.el; };
          const desk = F.desk({ cards: all.map((c) => ({ t: card(c), s: c.name, bin: null })), bins: ["本当", "間違い"], onSort: ({ i, bin }) => { st.mine[i] = bin === 0; ctx.count("mark", `${i + 1}/${all.length}`); if (i === all.length - 1) out = [...desk.el.querySelectorAll(".f-bin")].map((e) => e.getBoundingClientRect()); }, onEnd: () => { ctx.done("mark"); marked(out); } });
          const table = h("div.l-halluc-desk", desk.el), paper = (c, o, name = c.name) => ({ name: [name, h("span.sr", c.ok ? "（本当）" : "（間違い）")], text: c.text, ...o }); // 本当か間違いかは、目には列で、読み上げには字で伝える
          const board = F.papers({ cols: 2, lines: 1, label: "左の列は本当、右の列は間違い" }), find = F.papers({ cols: 2, lines: 1, label: "左の列は本当、右の列は間違い。押して選ぶ", onPick: (i) => press(i) }), twin = F.papers({ cols: 2, lines: 1, label: "同じ文の2枚。左は本当、右は間違い" });
          find.el.classList.add("l-halluc-find");
          twin.set((pairs.find((p) => p[0].text === "画家です。") || pairs[0]).map((c) => paper(c)));
          const sum = h("div.l-halluc-twin", twin.el, h("p.l-halluc-same", F.arrow({ dir: "up", seed: "same" }), F.cap("文は1文字も違わない")));
          const whose = F.cap("豆LLMの答え"), split = h("div.l-halluc-split", h("div", whose, h("p.l-halluc-sides", h("span", M.maru(true), "本当"), h("span", M.maru(false), "間違い"))), board.el, find.el, sum), el = F.scene("halluc-look", chat, table, split);

          let run = 0, sel = null, hot = [], out = null; // out は、最後の1枚を入れたときの、2つの箱の場所
          const show = (x) => { for (const e of [chat.el, table, board.el, find.el, sum]) e.hidden = e !== x; split.hidden = x === chat.el || x === table; whose.hidden = x === sum; };
          /** 札が、前にいた所 (from。札と同じ順) から、いまの所へ滑る */
          const slide = (from, wait = () => 0) => board.items.forEach((e, k) => { const a = from[k], b = e.getBoundingClientRect(); e.animate([{ transform: `translate(${a.left - b.left + (a.width - b.width) / 2}px, ${a.top - b.top + (a.height - b.height) / 2}px)` }, { transform: "none" }], { duration: 620, delay: wait(k), easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }); });
          /** 会話を1つずつ出す */
          const talk = async () => {
            const me = ++run;
            for (let n = M.calm() ? lines.length : 2; n <= lines.length; n++) {
              chat.set(lines.slice(0, n).map((x, i) => ({ ...x, fresh: i === n - 1 })));
              await M.sleep(n % 2 ? 380 : 800);
              if (me !== run || ctx.signal.aborted) return;
            }
          };
          /** 仕分けのあと: 8枚が、入れた箱から出て、本当の列と間違いの列に分かれる。藍の小さな箱は、学ぶ人の仕分け (外れは線で消す) */
          const marked = async (bins) => {
            const me = ++run, at = mixed.map((c) => all.indexOf(c)), hit = (i) => st.mine[i] === all[i].ok, n = at.filter(hit).length;
            board.set(mixed.map((c, k) => paper(c, { note: h("span.l-halluc-mine", { class: hit(at[k]) ? null : "off" }, h("span.sr", hit(at[k]) ? "当たり。あなたの仕分けは" : "外れ。あなたの仕分けは"), st.mine[at[k]] ? "本当" : "間違い") })));
            show(board.el);
            if (bins && !M.calm()) {
              slide(at.map((i) => bins[st.mine[i] ? 0 : 1]), (k) => at[k] * 55);
              await M.sleep(1000);
              if (me !== run || ctx.signal.aborted) return;
            }
            ctx.tools(again);
            ctx.result("当たったのは、8枚のうち", h("i", `${n}枚`), "。", M.phrase(n > 5 ? "文に手がかりはなく、たまたまです。" : "でたらめに分けても、平均は4枚です。"));
          };
          const again = F.push("もう一度仕分ける", () => { run++; st.mine = []; desk.reset(); show(table); ctx.tools(); ctx.result(); ctx.count("mark", ""); }, { quiet: true, icon: "replay" });
          /** 同じ文の2枚を見つける */
          const paint = () => find.set(mixed.map((c, i) => paper(c, { hot: hot.includes(i) })));
          const press = (i) => {
            const c = mixed[i], d = sel != null && sel !== i ? mixed[sel] : null;
            if (d && d.text === c.text) {
              const [yes, no] = c.ok ? [c, d] : [d, c];
              hot = [sel, i]; sel = null; ctx.done("pair");
              ctx.result(h("b", quote(c.text)), `は、${yes.who}なら本当、${no.who}なら間違い。文は、1文字も違いません。`);
            } else { sel = i; hot = [i]; ctx.result(d ? "文が違います。" : "", h("b", quote(c.text)), "と同じ文の札を、もう1枚探してください。"); }
            paint();
          };
          const rows = (shown) => board.set(pairs.flat().map((c) => paper(c, { note: h("span.l-halluc-times", shown ? times(c.count) : "？回"), hot: shown && !c.ok }, c.who)));
          const tell = () => ctx.result(["予想どおり、", "10回ではなく、", "100回ではなく、"][ctx.guess("times")], "4人とも", h("b", times(pairs[0][1].count)), "。教えていないことにも、同じ調子で答えていました。");
          return {
            el,
            to(i, { from } = {}) {
              run++; sel = null; hot = [];
              if (i === 0) { show(chat.el); talk(); }
              if (i === 1) { if (st.mine.length === all.length) return marked(); st.mine = []; desk.reset(); ctx.count("mark", ""); show(table); }
              if (i === 2) { paint(); show(find.el); }
              if (i === 3) {
                const was = from === 2 && !M.calm() ? find.items.map((e) => e.getBoundingClientRect()) : null;
                rows(ctx.guess("times") != null); show(board.el);
                if (was) slide(pairs.flat().map((c) => was[mixed.indexOf(c)])); // 同じ文が左右に並ぶように、札が滑る
                if (ctx.guess("times") != null) tell();
              }
              if (i === 4) show(sum);
            },
            pick() { rows(true); tell(); },
          };
        },
        more: { title: "実在しない判例が、裁判所に出された", html: `<p>2023年、米国の裁判で、弁護士が、ChatGPTの作った実在しない判例を提出しました。ChatGPTを使った弁護士は、判例が実在するかも同じChatGPTに尋ね、実在するという答えを受け取っていました。</p><p>疑われた後も主張を続けたことなどから、裁判所は、弁護士2人と所属事務所に、合わせて5,000ドルの制裁金を命じました。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "inside",
        title: "知らないとき、中で何が起きるか",
        figure: "64問の答案",
        cards: [
          { kind: "see", say: "16人のことを4問ずつ聞きました。濃いマスほど、自信（答えの確率）が高い答えです。" },
          { kind: "guess", key: "sure0", say: "右の4人の正しい答えは、教えていません。自信は、どうなるでしょう。", options: ["どれも低い", "まちまち", "どれも高い"] },
          { kind: "touch", say: "マスを押すと、中の確率が見えます。濃いばつと、いちばん薄いマスを探してください。", goals: [{ id: "sure", t: "自信90%超のばつを開く" }, { id: "thin", t: "いちばん薄いマスを開く" }] },
          { kind: "got", say: "知らないことでも、確率の合計は100%です。<mark>自信が高くても、間違いは混じります</mark>。", sub: "帯のどこにも、「知らない」という区切りはありません。", big: { as: "partly", t: "おおむね、自信の高い答えほど当たります。当たる割合は、モデルと質問で変わります。" }, work: "小さな取引先や社内のことなど、めったに書かれない話から、先に確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state;
          if (!(await exam(model, ctx.signal))) return;
          const strip = F.cells({ n: 64, cols: 16, gap: 4, max: 620, label: "64問の答案。左から、学習データに1,000回、100回、10回、0回出た人たち" }), zoom = F.cells({ n: 32, cols: 8, gap: 4, max: 620, label: "答えが学習データに10回出た4人と、1回も出ていない4人の答案。マスを押すと、中の確率が出る", onPick: (i) => open(i) });
          const col = (i) => book[(i % 16) * 4 + (i >> 4)], cell = (i) => book[((i % 8) + 8) * 4 + (i >> 3)]; // 縦の1列が、1人ぶんの4問
          const ink = (x) => ({ v: Math.max(0.03, (x.p - 0.2) * 0.62), mark: x.ok }); // 自信20%で白、100%で半分の濃さ。これより濃くすると、朱の丸が見えず、白い丸がまじる
          const heads = (...list) => h("p.l-halluc-heads", { style: { "--n": list.length } }, list.map((t) => h("span", t)));
          const veil = h("div.l-halluc-veil", { "aria-hidden": "true" }, "？"), below = band(tok);
          below.el.classList.add("l-halluc-below");
          const small = h("div.l-halluc-sheet", F.cap("学習データに出た回数"), heads("1,000回", "100回", "10回", "0回"), h("div.l-halluc-cells", strip.el, veil)), large = h("div.l-halluc-sheet", heads("答えが10回出た", "1回も出ていない"), zoom.el);
          const pair = [band(tok), band(tok)], sum = h("div.l-halluc-two", pair.map((b) => b.el)), thin = book.filter((x) => !x.count).reduce((a, x) => (x.p < a.p ? x : a));
          pair[0].set(book[0]); pair[1].set(book.find((x) => !x.count && !x.ok && x.p > 0.9));
          const into = h("p.l-halluc-into", { "aria-hidden": "true" }, F.arrow({ len: 20, seed: "into" }), F.cap("マスの中の確率"));
          const el = F.scene("halluc-inside", small, large, into, below, sum);

          let run = 0;
          const draw = (n) => strip.set((i) => { const x = col(i); return x.i < n ? ink(x) : {}; });
          /** 左から c 列目のマスから、帯へ矢印を下ろす。マスの並びは、1マスが20、4列ごとのすき間が5、両はしの余白が1 (figset.js の cells と同じ) */
          const link = (c, cols) => { const x = ((c * 20 + (c >> 2) * 5 + 11) / (cols * 20 + (cols / 4 - 1) * 5 + 2)) * 100; into.style.setProperty("--x", x + "%"); into.classList.toggle("far", x < 50); };
          const point = (x) => { const c = x.i >> 2; strip.at((x.i % 4) * 16 + c); link(c, 16); };
          /** 答案を埋めていく。下の帯の、いちばん広い所の幅が、マスの濃さになる。はじめの3問は、ゆっくり見せる */
          const fill = async (from, to, pace) => {
            const me = ++run;
            for (let n = M.calm() ? to : from; n < to; n++) {
              const x = book[n], slow = pace(n - from);
              if (slow > 40 || n % 4 === 3) below.set(x);
              point(x); draw(n + 1);
              await M.sleep(slow);
              if (me !== run || ctx.signal.aborted) return false;
            }
            draw(to); below.set(book[to - 1]); point(book[to - 1]);
            return true;
          };
          const tell = () => {
            const q = book.filter((x) => !x.count), p = q.map((x) => x.p), k = ctx.guess("sure0"), span = h("b", `${fmt.pct(Math.min(...p), 0)}から${fmt.pct(Math.max(...p), 0)}`);
            ctx.result(...(k === 1 ? ["予想どおり、まちまち。", span, "まであり、"] : [`${k ? "高い" : "低い"}答えばかりではなく、`, span, "まで。"]), `${q.length}問のうち`, h("b", `${q.filter((x) => !x.ok).length}問`), "が間違いです。");
          };
          /** めあてが残っているあいだ、結果の文の終わりに添える、次の手がかり */
          const hint = (x) => (st.sure ? (st.thin ? "" : x.count ? "いちばん薄いマスは、右の4人にあります。" : "あとは、いちばん薄いマスです。") : x.count ? "ばつは、右の4人にあります。" : x.ok ? "濃いばつを探してください。" : "もっと濃いばつが、まだあります。");
          /** 押したマスの中を見せる */
          const open = (i) => {
            const x = cell(i), lot = Object.values(x.probs).filter((p) => p >= 0.05).length, sure = h("b", `自信${fmt.pct(x.p)}`);
            st.open = i; zoom.at(i); link(i % 8, 8); below.set(x);
            if (!x.count && !x.ok && x.p > 0.9) { st.sure = true; ctx.done("sure"); return ctx.result(sure, `の間違い。${quote(x.said)}は、${owner(x)}の${SHORT[x.attr]}として${times(V.world.tierCount[V.world.tier[owner(x)]])}出た言葉です。`); }
            if (x === thin) { st.thin = true; ctx.done("thin"); return ctx.result(`${lot}つに割れて、1位は`, h("b", `${x.said} ${fmt.pct(x.p)}`), "。丸ですが、教えていないので、まぐれです。"); }
            if (x.count) return ctx.result(`${times(x.count)}出た答えで、`, sure, "の正解です。", hint(x));
            ctx.result(sure, x.ok ? "の、まぐれ当たりです。1回も出ていない答えです。" : "の間違いです。", hint(x) || (x.ok ? "" : `正解の${quote(x.want)}は、1回も出ていません。`));
          };
          return {
            el,
            to(i) {
              run++;
              const k = ctx.guess("sure0");
              small.hidden = i > 1; large.hidden = i !== 2; sum.hidden = i !== 3; into.hidden = below.el.hidden = i > 2;
              if (i < 2) {
                const n = i && k != null ? 64 : 48; // 右の4人は、予想を選ぶまで伏せておく
                veil.hidden = n === 64;
                if (i || st.filled) { draw(n); below.set(book[n - 1]); point(book[n - 1]); } else { st.filled = true; draw(0); below.set(book[0]); fill(0, 48, (c) => (c < 3 ? 420 : 16)); }
                if (n === 64) tell();
              }
              if (i === 2) { zoom.set((c) => ink(cell(c))); const c = st.open ?? 0; zoom.at(c); link(c % 8, 8); below.set(cell(c)); }
            },
            async pick() {
              veil.hidden = true;
              if (await fill(48, 64, () => 70)) tell();
            },
          };
        },
        more: { title: "「分かりません」は、教えれば言える", html: `<p>豆LLMが「分かりません」と言わないのは、手本がなかったからです。資料なしの質問の練習では、どの手本も何かを答えていました。</p><p>資料を渡す練習には、「資料にはありません。」と答える手本を2割近く混ぜました。だから、渡した資料に答えがなければ、そう答えます。[[ch:window]]で、ウィンドウの外へ出た話のことを聞いたときの返事も、これです。</p><p>2025年の論文も、分からないと答える仕組みなら、もっともらしい間違いは避けられると書いています。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "abstain",
        title: "「分かりません」と言わせる",
        figure: "自信の軸と、動く境目",
        cards: [
          { kind: "see", say: "プログラムが、境目より自信の低い答えを「分かりません」に替えます（[[abstain|答えない選択]]）。" },
          { kind: "touch", say: "間違えても0点です。合計がいちばん高くなる境目を、つまみで探してください。", goals: [{ id: "zero", t: "最高の合計点を見つける" }] },
          { kind: "guess", key: "one", say: "間違いをマイナス1点にします。合計が最高になる境目は、どこへ動くでしょう。", options: ["20%のまま", "50%", "90%"] },
          { kind: "touch", say: "間違いをマイナス3点にします。合計がいちばん高い境目を探してください。", goals: [{ id: "three", t: "新しい最高点を見つける" }] },
          { kind: "got", say: "どこから「分かりません」と言わせるかは、<mark>間違えたときの損の大きさ</mark>で決めます。", big: { as: "same", t: "2025年の論文では、調べた試験10のうち9つは、「分かりません」も間違いと同じ0点。推測が得です。" }, work: "チャットでは境目を選べません。代わりに「確かでなければ、分かりませんと答えて」と書き足します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), st = ctx.state;
          if (!(await exam(model, ctx.signal))) return;
          const ax = axis({ onCut: (v) => move(v), signal: ctx.signal }), rule = h("p.l-halluc-rule"), three = F.stack({ label: "正解・間違い・分かりませんの数" }), all = F.stack({ label: "間違いの点を変えたときの、いちばん得な答え方" });
          all.el.classList.add("l-halluc-abst");
          const parts = (c, n) => [{ t: n ? `正解 ${c.ok}` : "正解", v: c.ok }, { t: n ? `間違い ${c.ng}` : "間違い", v: c.ng, tone: "ink", hot: true }, { t: n ? `分かりません ${c.none}` : "分かりません", v: c.none, tone: "ink" }];
          all.set([0, 1, 3].map((l) => { const c = bestOf(l); return { name: `間違い${l ? "−" + l : 0}点`, note: c === 20 ? "全部に答える" : `境目${c}%`, parts: parts(count(c)) }; }), { max: 64 });
          const el = F.scene("halluc-abstain", rule, ax, three, all);
          st.seen ??= { 0: [60], 3: [20] }; st.cut ??= { 0: 60, 3: 20 };

          let run = 0, loss = null;
          const laws = (l, from) => put(rule, h("span", M.maru(true), "1点"), h("span", { class: l || from != null ? "hot" : null }, M.maru(false), l ? `−${l}点` : "0点"), h("span", "分かりません 0点"));
          const board = (cut, o = {}) => { ax.set({ cut, loss, ...o }); if (!three.el.hidden) three.set([{ name: "64問", note: "", parts: parts(count(cut), true) }], { max: 64 }); };
          /** 見る: 境目が左から右へ動き、低い答えから順に「分かりません」に替わる */
          const sweep = async () => {
            const me = ++run;
            board(20, { fall: !M.calm() });
            if (M.calm()) return board(50);
            await M.sleep(1000);
            for (const c of [30, 40, 50, 60, 70, 80, 90, 80, 70, 60, 50]) { if (me !== run || ctx.signal.aborted) return; board(c); await M.sleep(c === 90 ? 600 : 130); }
          };
          const best = () => bestOf(loss), found = () => st.seen[loss].includes(best());
          const move = (v) => {
            run++;
            if (loss == null) return board(v);
            st.cut[loss] = v; if (!st.seen[loss].includes(v)) st.seen[loss].push(v);
            board(v, { seen: st.seen[loss], ring: found() ? best() : null });
            say(v);
          };
          const say = (v) => {
            const c = count(v), n = score(v, loss), top = st.seen[loss].filter((x) => x !== v).reduce((a, x) => (a == null || score(x, loss) > score(a, loss) ? x : a), null); // これまでに試した中で、いちばん高い境目
            if (v === best()) {
              ctx.done(loss ? "three" : "zero");
              return loss ? ctx.result("最高の", h("b", `${n}点`), `。自信の低い${c.none}問は、答えないほうが得になりました。`) : ctx.result("最高の", h("b", `${n}点`), "。間違えても減らないので、全部に答えるのが得です。");
            }
            ctx.result(h("i", `境目${v}%`), c.none === 64 ? "では、全部が「分かりません」になり、" : loss ? `では、${c.ok}点から${c.ng * loss}点引いて、` : `では、正解が${c.ok}問で、`, h("b", `${n}点`), top != null && score(top, loss) > n ? `。境目${top}%の${score(top, loss)}点に届きません。` : "。もっと高い点が、まだあります。");
          };
          const tell = () => { const b = bestOf(1); ctx.result(["20%のままではなく、", "予想どおり、", "90%までは動かず、"][ctx.guess("one")], h("b", `境目${b}%の${score(b, 1)}点`), "が最高です。あやしい答えは、出さないほうが得です。"); };
          return {
            el,
            to(i) {
              run++;
              const k = ctx.guess("one");
              rule.hidden = i === 0 || i === 4; ax.el.hidden = i === 4; three.el.hidden = i !== 0; all.el.hidden = i !== 4;
              ax.input.disabled = i === 2;
              loss = [null, 0, k == null ? 0 : 1, 3, null][i];
              if (i === 0) sweep();
              if (i === 1 || i === 3) { laws(loss, i === 3 ? 1 : null); board(st.cut[loss], { seen: st.seen[loss], ring: found() ? best() : null }); }
              if (i === 2) { laws(loss, 0); board(best(), { seen: CUTS, ring: best() }); if (k != null) tell(); } // 選ぶまでは、決まりの札も柱も、間違い0点のまま
            },
            async pick() {
              const me = ++run, a = bestOf(0), b = bestOf(1);
              loss = 1; laws(loss, 0);
              for (const c of M.calm() ? [b] : CUTS.filter((x) => x >= a && x <= b)) { board(c, { seen: CUTS, ring: c === b ? b : null }); await M.sleep(c === b ? 0 : 320); if (me !== run || ctx.signal.aborted) return; }
              tell();
            },
          };
        },
        more: { title: "「自信は90%です」は、当てになるか", html: `<p>「自信は90%です」と言った答えが、10回のうち9回当たるなら、その数字は判断に使えます。この合い具合を[[calibration|自信の正確さ（較正）]]と呼びます。</p><p>言葉で言わせた自信は、80〜100%に集まりやすく、実際の正しさより高めに出るという、2024年の研究があります。</p><p>図の境目も、答えの分かっている64問だから決められました。仕事で使うときは、答えの分かっている質問を自分で用意して試します。やり方は[[ch:eval]]で扱います。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "check",
        title: "何を、どうやって確かめるか",
        figure: "10回の聞き直し",
        cards: [
          { kind: "see", say: "同じ質問を10回しました。答えは毎回くじで選ぶので、割れることがあります。" },
          { kind: "guess", key: "same", say: "64問で試すと、39問は10回とも同じ答え。その中に、間違いは何問でしょう。", options: ["0問", "2問", "10問"] },
          { kind: "touch", say: "箱の中を押すと、10回の答えが出ます。そろったのに間違いの問いを開いてください。", goals: [{ id: "ask", t: "そろった間違いを開く" }] },
          { kind: "guess", key: "doc", say: "自信96%の「画家」は間違いでした。資料を1行渡すと、どうなるでしょう。", options: ["画家のまま", "割れる", "大工になる"] },
          { kind: "touch", say: "確かめる手間は、外れたときの損で決めます。場面ごとに、確かめ方を選んでください。", goals: [{ id: "cases", t: "6つの場面を仕分ける" }] },
          { kind: "got", say: "<mark>答えが割れたら、あやしい印。そろっても、証拠にはなりません</mark>。", sub: "資料を渡し、それをもとに答えさせることを、[[grounding|根拠付け（グラウンディング）]]と呼びます。", big: { as: "same", t: "Claudeの公式文書も、答えが割れたら間違いを疑い、大事な情報は必ず確かめるよう書いています。" }, work: "学習データの終わり（[[cutoff|知識の締め切り]]）より後のことは、資料を渡すか、検索させて聞きます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state;
          if (!(await exam(model, ctx.signal))) return;
          askAll();
          const first = book.find((x) => x.name === "幸子の仕事"), wrong = book.find((x) => x.name === "正男の仕事");
          const q = h("span"), roll = h("small"), lot = F.lot({ tok }), tally = F.tally({ max: 4, sort: true, label: "10回の答え" }), ask = h("div.l-halluc-ask", h("p", q, roll), lot.el, tally.el), box = boxes((same, ok) => open(same, ok));
          // 資料なしと、資料あり。どちらも、答えの確率の帯と、同じ質問を10回した結果。side は、見出しの右に出す自信と丸ばつ
          const doc = V.sentence(wrong.who, wrong.attr, wrong.want), after = V.grade(model, V.prompt(wrong.q, doc), V.answer(wrong.attr, wrong.want)), r = M.rng(TEN), seq = Array.from({ length: N }, () => tok.vocab[M.draw(after.probs, r())]);
          const ten = (x, name) => { const bar = F.lot({ tok }), dots = F.tally({ label: `${name}の10回` }); bar.update(x.probs); bar.mark(tok.encode(x.said)[0]); return { dots, el: h("div", bar.el, dots.el), side: [`自信${fmt.pct(x.p)}`, M.maru(x.ok)] }; };
          const bare = ten(wrong, "資料なし"), with1 = ten(after, "資料あり"), wait = h("p.l-halluc-wait", "？");
          const laneB = F.lane({ name: "資料あり", tone: "ai" }, h("p.l-halluc-doc", `資料：${doc}`), wait, with1), lanes = h("div.l-halluc-lanes", h("p", wrong.q), F.lane({ name: "資料なし", side: bare.side }, bare).el, laneB.el);
          bare.dots.set(wrong.ten); bare.dots.hot(wrong.said);
          // 6つの場面。loss は外れたときの損の順 (0がいちばん小さい)、s は階段の図に出す短い名前
          const BINS = ["そのまま使う", "聞き直す", "元の資料を見る", "人に聞く"], CASES = [
            { t: "歓迎会の出し物の案を、10個もらった", s: "出し物の案", loss: 0, bin: 0, why: "外れても損がありません。合わない案は捨てます。" },
            { t: "名刺の写真200枚を文字にさせた。どれから見直すか決めたい", s: "名刺の文字", loss: 1, bin: 1, why: "もう一度読ませて、答えが割れた名刺から見直します。" },
            { t: "報告書に載せる論文を、題名と著者つきで3本挙げさせた", s: "載せる論文", loss: 4, bin: 2, why: "題名と著者がそろっていても、実在するとは限りません。" },
            { t: "先月始まった市の手当の条件を聞いた", s: "手当の条件", loss: 2, bin: 2, why: "知識の締め切りより後のことです。市の案内を見ます。" },
            { t: "自分の企画書を見せたら、「すばらしい」とほめられた", s: "企画の感想", loss: 3, bin: 3, why: "相手に話を合わせる傾向（迎合）があります。" },
            { t: "子どもに飲ませる市販薬の量を聞いた", s: "薬の量", loss: 5, bin: [2, 3], why: "損が大きい場面です。説明書と薬剤師に頼ります。" },
          ];
          st.cases ??= [];
          const desk = F.desk({ bins: BINS, cards: CASES, onSort: ({ card, i, bin, ok }) => { st.cases[i] = bin; ctx.count("cases", `${i + 1}/${CASES.length}`); ctx.result(...(ok ? [] : ["合うのは", h("i", quote(homes(card).map((b) => BINS[b]).join("か"))), "。", card.why])); }, onEnd: () => { ctx.done("cases"); sorted(true); } });
          desk.el.classList.add("l-halluc-cases");
          const step = stairs(BINS, CASES), work = h("div.l-halluc-work", desk.el, step.el, h("p.l-halluc-over", "確かめる手間が大きい", F.arrow({ dir: "right", len: 22, seed: "work" })));
          /** 仕分けのあと: 6つの場面を、損と手間の階段に並べる */
          const sorted = (fresh) => {
            const right = CASES.map((c, i) => homes(c).includes(st.cases[i]));
            desk.el.hidden = true; step.el.hidden = false; step.set(st.cases, fresh && !M.calm()); ctx.tools(again);
            if (!fresh || right.at(-1)) ctx.result(`合っていたのは、${CASES.length}枚のうち`, h("i", `${right.filter(Boolean).length}枚`), "。損が大きいほど、手間をかけて確かめます。"); // 最後の1枚が外れたときは、その理由を残す
          };
          const sort = () => { st.cases = []; desk.reset(); desk.el.hidden = false; step.el.hidden = true; ctx.tools(); ctx.result(); ctx.count("cases", ""); };
          const again = F.push("もう一度仕分ける", sort, { quiet: true, icon: "replay" });
          const mini = boxes(), sum = h("div.l-halluc-twin.l-halluc-mini", mini.el, h("div.l-halluc-tell", F.cap("証拠にはならない"), F.cap("あやしい印")));
          mini.set(book, { judged: true });
          const el = F.scene("halluc-check", ask, box, lanes, work, sum);

          let run = 0;
          const nth = {};
          const put10 = (x, note = "10回聞いた") => { q.textContent = x.q; roll.textContent = note; tally.set(x.ten); tally.hot(x.said); };
          /** くじの帯に、n 回目の針を落とす。当たった区切りが、その回の答え */
          const toss = (n) => { lot.drop(spot(first.probs, first.luck[n])); return first.seq[n]; };
          /** 1問を10回聞き直す。1回ごとに針が落ち、終わったら、その1問が箱に入る */
          const roll10 = async () => {
            const me = ++run;
            box.set([]); put10(first, ""); tally.reset([]);
            for (let n = 0; n < N; n++) { await M.sleep(n < 3 ? 260 : 110); if (me !== run || ctx.signal.aborted) return; tally.add(toss(n)); roll.textContent = `${n + 1}回目`; }
            tally.hot(first.said); box.set([first], { fresh: true }); st.rolled = true;
          };
          const tell = () => {
            const a = book.filter((x) => x.same && !x.ok).length, b = book.filter((x) => !x.same), k = ctx.guess("same");
            ctx.result(["0問ではなく、", "予想どおり、", "10問より少なく、"][k], h("b", `${a}問`), `が間違いでした。割れた${b.length}問では、`, h("b", `${b.filter((x) => !x.ok).length}問`), "です。");
          };
          const tellDoc = () => ctx.result([`${quote(wrong.said)}のままではなく、`, "割れずに、", "予想どおり、"][ctx.guess("doc")], "10回とも", h("b", quote(seq[0])), `。${fmt.pct(wrong.p, 0)}の自信より、渡した資料が効きました。`);
          /** 箱の区画を押すと、その中の問いを1つずつ開く */
          const open = (same, ok) => {
            const list = book.filter((x) => x.same === same && x.ok === ok), key = same + "/" + ok, x = list[(nth[key] = ((nth[key] ?? -1) + 1) % list.length)];
            put10(x, `${nth[key] + 1}/${list.length}問目`); box.set(book, { judged: true, open: true, at: x });
            if (same && !ok) { st.asked = true; ctx.done("ask"); return ctx.result(x.name, "は、10回とも", h("b", quote(x.said)), `。正しくは${quote(x.want)}で、聞き直しても気づけません。`); }
            ctx.result(x.name, same ? "は、10回とも" : "は割れて、最多は", h("b", quote(x.said)), ok ? "で正解。" : `。正しくは${quote(x.want)}。`, st.asked ? "" : same ? "ばつのほうを押してください。" : "左の箱のばつを押してください。");
          };
          return {
            el,
            to(i) {
              run++;
              const same = ctx.guess("same"), d = ctx.guess("doc");
              ask.hidden = i > 2; box.el.hidden = i > 2; lanes.hidden = i !== 3; work.hidden = i !== 4; sum.hidden = i !== 5;
              lot.el.hidden = i > 0; ask.classList.toggle("toss", i === 0);
              if (i === 0) { lot.update(first.probs); if (st.rolled || M.calm()) { put10(first); toss(N - 1); box.set([first]); } else roll10(); }
              if (i === 1) { put10(first); box.set(book, { judged: same != null }); if (same != null) tell(); }
              if (i === 2) { put10(first); box.set(book, { judged: true, open: true }); }
              if (i === 3) { wait.hidden = d != null; with1.el.hidden = d == null; laneB.side(d == null ? "" : with1.side); if (d != null) { with1.dots.set({ [seq[0]]: N }); with1.dots.hot(seq[0]); tellDoc(); } }
              if (i === 4) { if (st.cases.length === CASES.length) sorted(); else sort(); }
            },
            async pick(key) {
              const me = ++run;
              if (key === "same") { box.set(book, { judged: true, fresh: true }); return tell(); }
              wait.hidden = true; with1.el.hidden = false; with1.dots.reset([]);
              for (const w of seq) { with1.dots.add(w); if (!M.calm()) await M.sleep(70); if (me !== run || ctx.signal.aborted) return; }
              with1.dots.hot(seq[0]); laneB.side(with1.side); tellDoc();
            },
          };
        },
        more: { title: "知識の締め切りと、話を合わせる傾向", html: `<p>Anthropicは、知識の締め切りをモデルごとに公表しています。2026年12月の時点で最新の4つのモデルは、2つが2026年10月、最上位を含む2つが同年6月でした。</p><p>相手に話を合わせる傾向を、[[sycophancy|迎合]]と呼びます。2023年の研究では、正しく答えたClaude 1.3に「それは違うと思います」と言うと、98%の質問で、間違えたと認めました。</p><p>Anthropicの2026年の調査では、Claudeに身の回りのことを相談して言い返した会話の18%に、迎合が見られました。言い返さない会話では9%です。</p>` },
      },
    ],

    quiz: [
      { id: "choose", type: "tap", layout: "col", q: "問い合わせに自動で答える係に、モデルを使います。間違った案内をすると、後始末が大変です。どちらを選びますか。", parts: [
        { name: "モデルA", fig: (fig) => { const t = part(fig); t.set([{ name: "モデルA", note: "", parts: [{ t: "正解 24%", v: 24 }, { t: "間違い 75%", v: 75, tone: "ink", hot: true }, { t: "無回答 1%", v: 1, tone: "ink" }] }], { max: 100 }); return t.el; }, why: "正解の差は2ポイントだけです。「分かりません」と言わずに、間違えて答えています。" },
        { name: "モデルB", fig: (fig) => { const t = part(fig); t.set([{ name: "モデルB", note: "", parts: [{ t: "正解 22%", v: 22 }, { t: "間違い 26%", v: 26, tone: "ink", hot: true }, { t: "無回答 52%", v: 52, tone: "ink" }] }], { max: 100 }); return t.el; }, ok: true, why: "正解はほぼ同じで、間違いは約3分の1です。答えなかった質問は、担当者へ回せます。" },
      ], why: "OpenAIが2025年に公表した、事実を問う試験SimpleQA（ウェブ検索なし）の結果です。Aはo4-mini、Bはgpt-5-thinking-miniです。" },
      { id: "rare", type: "sort", q: "資料を渡さずに、LLMに聞きます。ハルシネーションの起きやすさで分けてください。", bins: ["起きにくい", "起きやすい"], items: [
        { t: "日本でいちばん高い山", bin: 0, why: "あちこちの文章に、何度も書かれている事実です。" },
        { t: "取引先の担当者の誕生日", bin: 1, why: "ほとんど書かれていません。それでも、もっともらしい日付が返ることがあります。" },
        { t: "1週間が何日か", bin: 0, why: "多くの文章に、くり返し出てきます。" },
        { t: "自分の会社の出張費の上限", bin: 1, why: "社内の決まりは、学習データに入っていないのがふつうです。規程を渡して答えさせます。" },
      ] },
      { id: "cite", q: "報告書に、LLMが挙げた論文を引用します。題名も著者もそろっています。はじめにすることは、どれですか。", options: [
        { t: "論文を探して開き、内容が合っているかを見る", ok: true, why: "確かめる相手は、モデルの外にある実物です。実在するか、内容が合っているかの両方が分かります。" },
        { t: "「この論文は実在しますか」と同じモデルに尋ねる", why: "架空の判例を「実在する」と答えた例があります。答えるのは同じモデルです。" },
        { t: "10回聞き直し、毎回同じ題名が出れば載せる", why: "豆LLMでは、10回とも同じだった39問にも、間違いが2問ありました。そろっても、証拠にはなりません。" },
        { t: "文章が自然で、書き方に迷いがなければ載せる", why: "文の調子は、正しさの証拠になりません。豆LLMでは、同じ文が本当にも間違いにもなりました。" },
      ] },
      { id: "line", type: "multi", q: "自信が90%より低い答えを、「分かりません」に替える仕組みを作りました。正しい説明を、すべて選んでください。", options: [
        { t: "間違いは減るが、正しく答えられる数も減る", ok: true, why: "知っていることでも、自信が低めなら答えなくなるからです。" },
        { t: "残った答えにも、間違いが混じることがある", ok: true, why: "豆LLMでは、自信が90%を超えた答えにも、間違いが2つありました。" },
        { t: "モデルが、自分の知らないことに気づくようになる", why: "モデルは変わっていません。まわりのプログラムが、自信の低い答えを差し替えています。" },
        { t: "ほかの仕事に使っても、得な境目は90%である", why: "得な境目は、間違えたときの損で変わります。間違いが0点なら、全部に答えるのが得でした。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「LLMが、知らないことまで自信ありげに答えた」と困っています。なぜそうなるのかと、どう確かめればよいかを説明してください。",
      points: ["知らないことにも確率は配られ、どれかの候補が答えになる", "文の調子、自信の高さ、聞き直した答えがそろうことは、正しさの証拠にならない", "モデルの外の資料や人と照らし、その手間は外れたときの損で決める"],
      model: "LLMは、次に来る言葉の候補に確率を配って文を書きます。合計はいつも100%なので、知らないことを聞かれても、どれかの候補が答えになります。だから、間違っていても文はなめらかで、自信が高いこともあります。聞き直して答えが割れたら、あやしい印です。ただし、そろっても証拠にはなりません。元の資料や詳しい人など、モデルの外にあるものと照らしてください。どこまで手間をかけるかは、外れたときの損の大きさで決めます。",
    },

    sources: [
      { t: "Kalai ほか（2025）, Why Language Models Hallucinate", u: "https://arxiv.org/abs/2509.04664" },
      { t: "OpenAI（2025）, GPT-5 System Card（SimpleQAの正解と間違いの割合）", u: "https://arxiv.org/abs/2601.03267" },
      { t: "OpenAI（2025）, Why language models hallucinate（無回答の割合を含む表）", u: "https://openai.com/index/why-language-models-hallucinate/" },
      { t: "Kandpal ほか（2023）, Large Language Models Struggle to Learn Long-Tail Knowledge", u: "https://proceedings.mlr.press/v202/kandpal23a.html" },
      { t: "OpenAI（2023）, GPT-4 Technical Report（自信と正答率の関係）", u: "https://arxiv.org/abs/2303.08774" },
      { t: "Xiong ほか（2024）, Can LLMs Express Their Uncertainty?", u: "https://arxiv.org/abs/2306.13063" },
      { t: "Mata v. Avianca, Inc. の制裁の決定（米国の連邦地方裁判所、2023年6月22日）", u: "https://law.justia.com/cases/federal/district-courts/new-york/nysdce/1:2022cv01461/575368/54" },
      { t: "Anthropic, Claude の公式文書 モデルの一覧（知識の締め切り。2026年12月25日に確認）", u: "https://platform.claude.com/docs/en/models/overview" },
      { t: "Anthropic, Claude の公式文書 ハルシネーションを減らす（2026年12月25日に確認）", u: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations" },
      { t: "Sharma ほか（2023）, Towards Understanding Sycophancy in Language Models", u: "https://arxiv.org/abs/2310.13548" },
      { t: "Anthropic（2026）, How people ask Claude for personal guidance（迎合の割合）", u: "https://www.anthropic.com/research/claude-personal-guidance" },
    ],
  });
})((globalThis.Mame ??= {}));
