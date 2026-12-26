/* eval 評価して選ぶ
   どの節も「2つを同じ条件で比べる」図。1節 向かい合う2つの点の山 → 2節 長さの違う紙と2本の点 → 3節 学習データの箱と、2通りの答案 → 4節 上下に重ねた2つの話 → 5節 戸のついた4本の筒を、上から落ちていく札。
   色は、どの節でも同じ: 朱 = 注目しているモデルと、丸つけ / 鉛筆 = 比べる相手 / 藍 = 学ぶ人が動かすもの・決める条件。
   1節と2節の丸ばつは、前もって豆LLMに解かせて数えた本物の結果 (作り方は、それぞれの値の説明書き)。3節と4節は、その場で計算する。5節の候補は架空。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;
  const W = 351; // 図の幅。390の画面での、舞台の中身の幅
  const MAME = () => h("span.keep", "豆LLM"); // 結果の文で、「豆」と「LLM」のあいだで行を折らない (カードの文は、deck.js の KEEP が受けもつ)

  M.css("eval", `
.l-eval-fig { position: relative; width: 100%; max-width: 470px; margin-inline: auto; }
.l-eval-fig > svg { width: 100%; height: auto; overflow: hidden; }
.l-eval-br { transition: transform .4s var(--ease), opacity .2s; }
.l-eval-br.a { fill: var(--shu); }
.l-eval-br.b { fill: var(--pencil); }
.pen-svg path.l-eval-lap { stroke: var(--pencil2); stroke-width: 1.1; }
.pen-svg path.l-eval-band { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 1.8; stroke-dasharray: 6 5; }
.pen-svg text.l-eval-veil { fill: var(--ink2); font-size: var(--fs-lead); transition: opacity .2s; }
.l-eval-stamp { opacity: 0; transition: opacity .2s; }
.l-eval-stamp.on { opacity: 1; }
.l-eval-stamp text, .l-eval-fig text.shu { fill: var(--shu-ink); }
.l-eval-paper { transition: transform .4s var(--ease), opacity .3s; }
.l-eval-paper rect { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.3; }
.l-eval-paper.off { transform: scale(.04); opacity: 0; }
.l-eval-key { display: flex; align-items: center; justify-content: center; gap: 7px; font: 600 var(--fs-note)/1.5 var(--head); color: var(--ink2); }
.l-eval-one { width: 11px; height: 9px; border-radius: 1px; background: linear-gradient(90deg, var(--shu) 50%, var(--pencil) 50%); }
.l-eval-sum { display: grid; gap: 6px; }
.l-eval-sum h4 { font: 600 var(--fs-note)/1.4 var(--head); color: var(--ink); }
.l-eval-sum section > div { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.l-eval-sum figure { position: relative; min-width: 0; }
.l-eval-sum figure > svg:first-child { width: 100%; height: auto; }
.l-eval-sum figcaption { position: absolute; left: 0; top: 0; font: 400 var(--fs-tick)/1.3 var(--mono); color: var(--ink2); }
.l-eval-sum .maru { width: 20px; height: 20px; margin-left: 5px; vertical-align: -5px; }
.l-eval-key .a, .l-eval-key .b { display: inline-flex; align-items: center; gap: 6px; color: var(--ink); }
.l-eval-key .a::before, .l-eval-key .b::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--shu); }
.l-eval-key .b::before { background: var(--pencil); }
.l-eval-key .b { margin-left: 14px; }
.l-eval-key b { min-width: 3em; font: 600 var(--fs-body)/1.4 var(--mono); }
.l-eval-climb > svg { touch-action: pan-y; }
.l-eval-sheet rect { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.5; }
.pen-svg .l-eval-sheet path { stroke: var(--pencil2); stroke-width: 1.5; }
.l-eval-sheet.dim rect { stroke: var(--pencil2); stroke-dasharray: 3 3; }
.l-eval-sheet.dim path { opacity: .45; }
.l-eval-sheet.on rect { stroke: var(--ai); stroke-width: 2.2; }
.pen-svg path.l-eval-gap { stroke: var(--pencil2); stroke-width: 1.3; transition: opacity .25s; }
.l-eval-dot { transition: opacity .2s; }
.l-eval-dot.a { fill: var(--shu); }
.l-eval-dot.b { fill: var(--pencil); }
.pen-svg path.l-eval-run { stroke-width: 1.7; }
.pen-svg path.l-eval-run.a { stroke: var(--shu); }
.l-eval-frame { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 2.4; transition: transform .18s var(--ease), opacity .2s; }
.l-eval-frame.wait { fill: none; stroke-dasharray: 6 5; }
.pen-svg path.l-eval-miss { stroke: var(--pencil); stroke-width: 4; animation: l-eval-drop .35s ease-in backwards; }
@keyframes l-eval-drop { from { transform: translateY(-70px); opacity: 0; } }
.l-eval-zone { fill: var(--shu-wash); }
.l-eval-leak { display: grid; gap: 5px; width: 100%; max-width: 470px; margin-inline: auto; }
.l-eval-four { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.l-eval-head { display: flex; align-items: center; gap: 6px; font: 600 var(--fs-note)/1.3 var(--head); color: var(--ink); }
.l-eval-head small, .l-eval-head b { margin-left: auto; font: 400 var(--fs-tick)/1.3 var(--mono); color: var(--ink2); }
.l-eval-head b { font: 700 var(--fs-body)/1.2 var(--mono); color: var(--ink); }
.l-eval-head i { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--pencil); color: var(--sheet); font: 700 var(--fs-tick)/1 var(--mono); }
.l-eval-head.a { margin-top: 4px; }
.l-eval-head.a i { background: var(--shu); }
.l-eval-head.a b { color: var(--shu-ink); }
.l-eval-tray { display: grid; gap: 5px; padding: 5px 7px 7px; margin: 0 -7px; border: solid var(--pencil); border-width: 1.6px 0; background: var(--sheet); }
.l-eval-pile { display: grid; place-items: center; height: 20px; background: var(--hatch-ink); font: 400 var(--fs-tick)/20px var(--text); color: var(--ink2); }
.l-eval-pile span { padding: 0 8px; background: var(--sheet); }
.l-eval-slot { display: block; min-height: 57px; padding: 3px 8px 0 0; border: 1.4px dashed var(--pencil2); border-radius: 3px; font: 400 var(--fs-tick)/1.18 var(--mono); text-align: right; color: var(--ai); }
.l-eval-slot.on { border: 1.6px solid var(--ai); background: var(--ai-wash); }
.l-eval-slot b { display: inline-block; border-top: 1.2px solid var(--ai); font-weight: 700; }
.l-eval-mid { position: relative; min-height: 24px; padding-top: 2px; }
.l-eval-four.tie { position: absolute; inset: -5px 0; }
.l-eval-eq { justify-self: center; width: 8px; border: solid var(--ai); border-width: 0 2.2px; opacity: 0; }
.l-eval-eq.on { opacity: 1; }
.l-eval-ask { min-height: 48px; padding: 0 10px 0 0; border: 1.4px solid var(--pencil2); border-radius: 3px; background: var(--sheet); font: 400 var(--fs-note)/1.25 var(--mono); text-align: right; color: var(--ink); }
.l-eval-leak.live .l-eval-ask { border: 1.8px solid var(--ai); color: var(--ai); cursor: pointer; }
.l-eval-leak.live .l-eval-ask[aria-disabled="true"] { border: 1.4px solid var(--pencil2); color: var(--ink); cursor: default; }
.l-eval-leak.neu .l-eval-ask { animation: l-eval-flip .3s ease-out; }
@keyframes l-eval-flip { from { transform: scaleY(.1); } }
.l-eval-an { position: relative; display: grid; place-items: center; height: 36px; font: 600 var(--fs-note)/1 var(--mono); color: var(--ink); }
.l-eval-an.a { color: var(--shu-ink); }
.l-eval-an.wait { border: 1.4px dashed var(--pencil2); border-radius: 3px; height: 33px; color: var(--ink2); }
.l-eval-an .l-eval-ring { position: absolute; left: 50%; top: 0; width: min(100%, 86px); height: 36px; transform: translateX(-50%); overflow: visible; }
.l-eval-ring path { fill: none; stroke: var(--shu); stroke-width: 2.4; stroke-linecap: round; }
.l-eval-an .maru { position: absolute; right: -5px; top: -3px; width: 18px; height: 18px; }
.l-eval-an .maru path { stroke-width: 7; }
.pen-svg path.l-eval-thick { stroke-width: 3; }
.l-eval-slipbox { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 1.5; }
.pen-svg path.l-eval-slipline, .pen-svg path.l-eval-tie { stroke: var(--ai); stroke-width: 1.8; }
.l-eval-judge { display: grid; gap: 7px; width: 100%; max-width: 470px; margin-inline: auto; }
.l-eval-ref { display: flex; align-items: center; gap: 7px; font: 400 var(--fs-note)/1.4 var(--text); color: var(--ink2); }
.l-eval-ref b { color: var(--shu-ink); font-family: var(--head); }
.l-eval-ref .bean { width: 22px; height: 16px; flex: none; }
.l-eval-read .bean { position: absolute; left: -10px; top: 0; z-index: 1; width: 18px; height: 14px; opacity: 0; }
.l-eval-read .bean path { fill: var(--sheet); }
.l-eval-body { position: relative; padding-left: 22px; }
.l-eval-read { position: absolute; left: 7px; top: 8px; bottom: 8px; width: 0; border-left: 2px solid var(--shu); }
.l-eval-read::after, .l-eval-read.both::before { content: ""; position: absolute; left: -7px; bottom: 0; width: 10px; height: 10px; border: solid var(--shu); border-width: 0 2px 2px 0; transform: rotate(45deg); }
.l-eval-read.both::before { bottom: auto; top: 0; transform: rotate(225deg); }
.l-eval-stack { display: grid; gap: 8px; }
.l-eval-judge[data-who="1"] .l-eval-tale { padding: 13px 10px 15px; line-height: 1.75; }
.l-eval-judge[data-who="1"] .l-eval-stack { gap: 16px; }
.l-eval-tale { position: relative; padding: 5px 9px 7px; border: 1.6px solid var(--pencil); border-radius: var(--wob-s); background: var(--sheet); font: 400 var(--fs-note)/1.45 var(--text); color: var(--ink); }
.l-eval-tale .t { display: flex; align-items: center; justify-content: space-between; gap: 8px; font: 600 var(--fs-note)/1.5 var(--head); }
.l-eval-tale .g { display: grid; grid-template-columns: auto 74px 36px; align-items: center; gap: 6px; }
.l-eval-tale .g small { font: 400 var(--fs-tick)/1.2 var(--text); color: var(--ink2); }
.l-eval-tale .g b { font: 600 var(--fs-note)/1.2 var(--mono); text-align: right; }
.l-eval-tale .w { display: block; height: 12px; border-bottom: 1.4px solid var(--pencil2); }
.l-eval-tale .w i { display: block; height: 11px; background: var(--hatch-shu); border: 1.3px solid var(--shu); border-bottom: 0; transition: width .4s var(--ease); }
.l-eval-nm { padding: 0 3px; border-radius: 3px; }
.l-eval-nm.top { padding: 0; }
.l-eval-nm.p1 { background: color-mix(in srgb, var(--oudo) 30%, transparent); }
.l-eval-nm.p2 { background: color-mix(in srgb, var(--midori) 38%, transparent); }
.l-eval-judge.peak .good .l-eval-nm.top, .l-eval-judge.peak .odd .l-eval-nm.p2 { outline: 2.2px solid var(--shu); }
.l-eval-more p { color: var(--ai); line-height: 1.32; }
.l-eval-tale .t > span:first-child { position: relative; }
.l-eval-big { position: absolute; left: -11px; top: -6px; width: 102px; height: 37px; opacity: 0; overflow: visible; }
.l-eval-big path { fill: none; stroke: var(--shu); stroke-width: 4; stroke-linecap: round; }
.l-eval-tale.win { background: var(--shu-wash); }
.l-eval-tale.win .l-eval-big { opacity: 1; }
.l-eval-pad { display: flex; align-items: center; gap: 10px; margin: 5px 0 4px; font: 600 var(--fs-note)/1.3 var(--head); color: var(--ai); }
.l-eval-step { width: 52px; height: 44px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 700 var(--fs-lead)/1 var(--text); cursor: pointer; }
.l-eval-step[aria-disabled="true"] { border: 1.4px dashed var(--pencil2); color: var(--ink2); cursor: default; }
.l-eval-page { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.5; }
.pen-svg path.l-eval-lines { stroke: var(--pencil2); stroke-width: 1.4; }
.l-eval-who1 { fill: color-mix(in srgb, var(--oudo) 40%, transparent); }
.l-eval-who2 { fill: color-mix(in srgb, var(--midori) 60%, transparent); }
.l-eval-chute { --side: 74px; --top: 50px; --row: 57px; position: relative; display: grid; grid-template-columns: var(--side) repeat(4, minmax(0, 1fr)); grid-template-rows: var(--top) repeat(4, var(--row)) 44px; column-gap: 5px; width: 100%; max-width: 520px; margin-inline: auto; }
.l-eval-chute > small { align-self: center; font: 400 var(--fs-tick)/1.3 var(--text); color: var(--ink2); }
.l-eval-cond { align-self: center; width: 100%; min-height: 45px; padding: 0 4px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 700 var(--fs-tick)/1.25 var(--text); cursor: pointer; }
.l-eval-cond.changed { background: var(--ai); color: var(--on-ai); }
.l-eval-cond[aria-disabled="true"] { border: 0; background: none; color: var(--ai); text-align: left; padding: 0; cursor: default; }
.l-eval-try { height: 44px; padding: 0; border: 1.4px dashed var(--pencil2); border-radius: 4px; background: none; font: 600 var(--fs-note)/1.2 var(--head); color: var(--ink2); cursor: default; }
.l-eval-try small { display: block; font: 400 var(--fs-tick)/1.2 var(--text); white-space: nowrap; }
.l-eval-try.can { border: 1.8px solid var(--ai); background: var(--sheet); color: var(--ai); cursor: pointer; }
.l-eval-try.old, .l-eval-try.done { border-style: none; }
.l-eval-try.done { cursor: pointer; color: var(--ink); }
.l-eval-cell { position: relative; padding-top: 5px; border: solid var(--pencil2); border-width: 0 1.3px; text-align: center; font: 400 var(--fs-note)/1.1 var(--mono); color: var(--ink); }
.l-eval-cell::before, .l-eval-cell::after { content: ""; position: absolute; bottom: 0; width: calc(50% + .6px); height: 2.4px; background: var(--ai); transition: transform .16s ease-out var(--go, 0s); }
.l-eval-cell::before { left: 0; transform-origin: 0 50%; }
.l-eval-cell::after { right: 0; transform-origin: 100% 50%; }
.l-eval-cell.open::before { transform: rotate(72deg); }
.l-eval-cell.open::after { transform: rotate(-72deg); }
.l-eval-cell.why { font-weight: 700; }
.l-eval-cell.why::before, .l-eval-cell.why::after { height: 5px; }
.l-eval-cell.past { color: var(--ink2); opacity: .62; }
.l-eval-cell .maru { width: 17px; height: 17px; }
.l-eval-bin { border: solid var(--pencil2); border-width: 0 1.3px; box-shadow: 0 2.4px 0 var(--pencil); background: var(--shu-wash); }
.l-eval-heir { grid-column: 3 / 5; grid-row: 6; align-self: center; z-index: 1; padding: 0 2px; opacity: 0; }
.l-eval-heir.on { opacity: 1; transition: opacity .2s .8s; }
.l-eval-heir svg { width: 100%; height: auto; }
.l-eval-shaft { position: absolute; inset: 0 0 auto calc(var(--side) + 5px); display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 5px; pointer-events: none; }
.l-eval-fall { --y: calc(var(--top) + (var(--at) + 1) * var(--row) - 35px); display: grid; place-items: center; height: 30px; margin-inline: 3px; border: 1.6px solid var(--pencil); border-radius: var(--wob-s); background: var(--sheet); font: 700 var(--fs-note)/1 var(--head); color: var(--ink); transform: translateY(var(--y)); }
.l-eval-fall.top { --y: 9px; }
.l-eval-fall.kept { --y: calc(var(--top) + 4 * var(--row) + 8px); border-color: var(--shu); background: var(--shu); color: var(--on-shu, var(--sheet)); transition: background 0s var(--land, 0s), border-color 0s var(--land, 0s), color 0s var(--land, 0s); }
.l-eval-fall.old { --y: calc(var(--top) + 4 * var(--row) + 8px); border: 1.6px dashed var(--shu); color: var(--shu-ink); }
.l-eval-fall.hide { opacity: 0; }
.l-eval-cardbox { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-eval-cardbox.win { fill: var(--shu); stroke: var(--shu); }
.l-eval-fig text.on { fill: var(--on-shu, var(--sheet)); font-weight: 700; }
.l-eval-fig text.ai { fill: var(--ai); }
.l-eval-offer { display: grid; grid-template-columns: 1.1em 2.4em 2.4em 2.6em 1fr; gap: 6px; align-items: center; width: 100%; padding: 6px 2px; font: 400 var(--fs-note)/1.4 var(--text); text-align: left; }
.l-eval-offer b { font: 700 var(--fs-lead)/1 var(--head); }
`);

  /* ------------------------------------------------ 1節: 向かい合う2つの山 */

  /** 前もって解かせた、2,000問の丸ばつ。1問が1ビットで、1なら正解。base は豆LLM (会話用の重み)、b5・b4 は、その重みを5ビット・4ビットに丸めた版。正解の数は 1857・1787・1670。
      作り方: r = M.rng(2026) とし、miss = r() < 0.2、q = M.village.grounded(r, { extra: miss ? 7 : 8, miss }) を引き、120トークンに届かないものを2,000問ためる。採点は M.village.grade */
  const SHEET = {
    base: "93+/+//d/3+////////7/3/7377yv///v+///+//v7////9/////79///////3//3//////////f//7/v////+/////9//+///9//8/v7/f///7/7///6//1/d/+1++////7/9//7/v/9////////5v///v///f/v//9///+W9//1///////vvf3zf/9/+//9/3/r/7//9fn///////7//f//t/X/9/3////9//9/f////9//39/3//7//v/9///1/3/Xv9//+3/1/f/////3/333///2//////f/v+//+v//73/////+/+//7+//f+f//f///f/////vw==",
    b5: "91+/+f/d/3+////////77397367yv///v+u//8//v5/v/v5//v//7M//7/3/93//373////////X//7///6/7+/P///9/9+n//99/8fv7/f9//73////6v/1/d/+1++//3/7/9//7/vf9///////+5v9/7v//+f/v//93//+W9//1fv///u/vrf3zf/9////t/3/v/7//9fn/////3/7+/f/ft/X/9/33+P/9/v8/f/29/5//39/3f77//v/8///V/9/Xv9//+3/1/f/////n/332///2//////f/v+//+v/7x2/////+/+v/7+/9f+f//f///P/////vw==",
    b4: "tx+v+f/f/3+3/9//v/v7b39Z365yv3X3v/u//8//v7rv/v4+9r9/7M//7///93//3b//////+f/Vv/7/u/49/+/f+v7d/9en3/19/a3v7ff9//5X5/9/qvP1/d/9le+//33z99//6//Z9//////fe5v//7v/f+ffv//9nf2+W9//0fv//3v/vrf5zfe9/+5ut53/j/7/65fn/f///3/z+/X/ftpH/d+1n/P3t/u9Xf/y9/5//35fzf67f/v/8//+V///Xvc//+2b1vX/3/9/3e332/b/0/2///uf/v++/+v/7x2/7//3+/+P37+/9/+f/3fv/3P+/+//vw==",
  };
  const TESTS = 40, STOPS = [20, 50, 100, 150, 200, 250, 300, 400, 500];
  /** 40回ぶんの試験。1回ぶんは、くじで引いた問題の番号の列 (引いた問題は戻す)。問題を増やしても、前の問題はそのまま残る。
      種67は、300通りの種で調べたときの、真ん中の値 (2つの山が離れるのは、4ビット版で250問、5ビット版で1,500問) と同じになるもの */
  let kept;
  const tests = () => {
    if (kept) return kept;
    const r = M.rng(67), draw = Array.from({ length: TESTS }, () => Array.from({ length: 2000 }, () => Math.floor(r() * 2000)));
    const bits = Object.fromEntries(Object.entries(SHEET).map(([k, t]) => [k, Uint8Array.from(atob(t), (c) => c.charCodeAt(0))]));
    const right = (k, q) => (bits[k][q >> 3] >> (7 - (q & 7))) & 1, memo = new Map();
    return (kept = {
      /** 1回目の試験の、はじめの20問の丸ばつ */
      first: (k) => draw[0].slice(0, 20).map((q) => right(k, q)),
      /** モデル k が、n問の試験を40回受けたときの点 */
      points(k, n) {
        const key = k + n;
        if (!memo.has(key)) memo.set(key, draw.map((d) => { let c = 0; for (let i = 0; i < n; i++) c += right(k, d[i]); return (c / n) * 100; }));
        return memo.get(key);
      },
    });
  };
  /** 点の並びを、物差しの上に積む。真ん中に近いものから、低い段へ置く。返すのは [横の位置, 段] の並びと、段の数 */
  const pile = (vals, X, wide) => {
    const mid = [...vals].sort((a, b) => a - b)[vals.length >> 1], rows = [], out = [];
    for (const i of vals.map((_, i) => i).sort((a, b) => Math.abs(vals[a] - mid) - Math.abs(vals[b] - mid) || a - b)) {
      const x = X(vals[i]);
      let k = 0;
      while (rows[k]?.some((q) => Math.abs(q - x) < wide)) k++;
      (rows[k] ??= []).push(x); out[i] = [x, k];
    }
    return { at: out, high: rows.length };
  };
  /** 2つの山の間。正なら、豆LLMのいちばん低い点が、相手のいちばん高い点より上 (離れている) */
  const gapOf = (k, n) => { const a = tests().points("base", n), b = tests().points(k, n); return { lo: Math.min(...a), hi: Math.max(...b), gap: Math.min(...a) - Math.max(...b) }; };
  const pt = (v, n) => fmt.fixed(v, n > 100 ? 1 : 0).replace(/\.0$/, "");
  const span = (vals, n) => `${pt(Math.min(...vals), n)}〜${pt(Math.max(...vals), n)}点`;

  /** 答案の丸かばつ1つ */
  const tick = (ok, x, y) => s("path", { class: ok ? "shu" : "", d: ok ? `M${x - 8} ${y}a8 8 0 1016 0a8 8 0 10-16 0` : `M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14` });
  /** 確認テストの図。20問の答案が2枚で、丸は18個と17個 */
  const sheets = () => {
    const one = (y, name, miss) => [s("g.l-eval-paper", s("rect", { x: 26, y, width: 250, height: 56, rx: 3 }), Array.from({ length: 20 }, (_, i) => tick(!miss.includes(i), 44 + (i % 10) * 23.8, y + 16 + Math.floor(i / 10) * 24.5))), s("text", { x: 4, y: y + 34 }, name), s("text", { x: 336, y: y + 34, "text-anchor": "end" }, (20 - miss.length) * 5 + "点")];
    return h("div.l-eval-fig", { style: { maxWidth: "340px" } }, M.sketch(340, 126, { label: "20問の答案が2枚。Aは丸が18個で90点、Bは丸が17個で85点" }, one(2, "A", [6, 13]), one(66, "B", [2, 9, 16])));
  };

  /** 向かい合う山の図。物差しの上に豆LLM、下に比べる相手。小さな四角1つが、試験1回 */
  const hills = () => {
    const ROOM = 104, TOP = 108, BOT = 130, H = 238, BW = 8.8, BH = 7.2, X = (v) => 12 + ((v - 67) / 35) * 327, P = M.pen("eval-hills");
    const brick = (cls) => s("rect", { class: "l-eval-br " + cls, x: -BW / 2 + 0.4, y: -BH / 2 + 0.4, width: BW - 0.8, height: BH - 0.8, rx: 1 });
    const A = Array.from({ length: TESTS }, () => brick("a")), B = Array.from({ length: TESTS }, () => brick("b"));
    const lap = s("path", { class: "l-eval-lap" }), wall = s("path", { class: "thin soft" }), stamp = s("g.l-eval-stamp", s("text", { "text-anchor": "middle" }, "離れた"), M.stroke(M.pen("eval-apart").ring(0, -5, 36, 17), "shu"));
    const aName = s("text.shu", { x: 4, y: 16 }, "豆LLM"), aSpan = s("text.num", { x: 4, y: 36 }), bName = s("text", { x: 4, y: H - 24 }), bSpan = s("text.num", { x: 4, y: H - 5 });
    const ruler = s("g", M.stroke(P.line(0, TOP, W, TOP)), M.stroke(P.line(0, BOT, W, BOT)), [70, 80, 90, 100].map((v) => [M.stroke([`M${X(v)} ${TOP}v4`, `M${X(v)} ${BOT}v-4`], "thin"), s("text.num", { x: X(v), y: BOT - 6, "text-anchor": "middle" }, v === 100 ? "100点" : v)]));
    /** 1枚目に見せる答案。20問の丸ばつと、点 */
    const paper = (k, up) => {
      const w = 304, y = up ? 23 : BOT + 26, x = X(85) - w / 2, mark = (ok, i) => tick(ok, x + 23 + (i % 10) * 28.7, y + 16 + Math.floor(i / 10) * 27);
      return s("g.l-eval-paper", { style: { transformOrigin: `${X(85)}px ${up ? TOP - 4 : BOT + 4}px` } }, s("rect", { x, y, width: w, height: 59, rx: 3 }), tests().first(k).map(mark), M.stroke(M.pen("eval-p" + k).arrow(X(85), up ? y + 62 : y - 3, X(85), up ? TOP - 3 : BOT + 3, 7)), s("text.halo", { x: X(85) + 12, y: up ? TOP - 8 : BOT + 19 }, "85点"));
    };
    const pa = paper("base", true), pb = paper("b4", false), band = s("path", { class: "l-eval-band" }), veil = s("text.l-eval-veil", { x: X(90), y: BOT + 48, "text-anchor": "middle" }, "？");
    const svg = M.sketch(W, H, { label: "2つのモデルの点の山" }, lap, band, ruler, B, A, wall, stamp, veil, pa, pb, aName, aSpan, bName, bSpan);
    const el = h("div.l-eval-fig", svg);
    /** who: 比べる相手 (b4 か b5)、n: 1回の問題の数、shown: 見せる試験の数、papers: 答案を見せるか、foe: 相手の山を見せるか、rain: 降らせるか、bet: 予想した点の幅 [下, 上] */
    const set = ({ who, name, n, shown = TESTS, papers = false, foe = true, rain = false, bet }) => {
      const a = tests().points("base", n), b = tests().points(who, n), g = gapOf(who, n), pa1 = pile(a, X, BW * 0.99), pb1 = pile(b, X, BW * 0.99), some = shown > 1;
      const place = (list, pl, up) => { const step = Math.min(BH, ROOM / pl.high); list.forEach((e, i) => {
        const [x, k] = pl.at[i], y = up ? TOP - (k + 0.5) * step : BOT + (k + 0.5) * step, on = !papers && i < shown && (up || foe);
        e.style.transform = `translate(${x}px, ${some || !on ? y : up ? TOP - BH / 2 : BOT + BH / 2}px)`; e.style.opacity = on ? 1 : 0;
        if (rain && on && i > 0 && !M.calm()) e.animate([{ transform: `translate(${x}px, ${up ? -14 : H + 14}px)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: e.style.transform, opacity: 1 }], { duration: 420, delay: i * 21, fill: "backwards", easing: "cubic-bezier(.5,0,.8,.6)" });
      }); };
      place(A, pa1, true); place(B, pb1, false);
      const over = some && foe && g.gap <= 0, free = some && foe && g.gap > 0, x0 = X(g.lo) - BW / 2, x1 = X(g.hi) + BW / 2, mid = X((g.lo + g.hi) / 2);
      lap.setAttribute("d", over ? M.pen("lap" + n).hatch(x0, 2, x1 - x0, TOP - 3, 7) + M.pen("lap" + n).hatch(x0, BOT + 1, x1 - x0, H - BOT - 3, 7) : "");
      wall.setAttribute("d", free ? `M${mid} 2V${TOP}M${mid} ${BOT}V${H - 2}` : "");
      stamp.style.transform = `translate(${mid - 46}px, 62px)`; stamp.classList.toggle("on", free);
      for (const p of [pa, pb]) p.classList.toggle("off", !papers);
      band.setAttribute("d", bet ? `M${X(bet[0]) - 7} ${TOP}V4H${X(bet[1]) + 7}V${TOP}` : ""); veil.style.opacity = foe ? 0 : 1; bName.setAttribute("y", papers ? H - 4 : H - 24);
      aSpan.textContent = some ? span(a, n) : ""; bName.textContent = name; bSpan.textContent = some && foe ? span(b, n) : "";
      svg.setAttribute("aria-label", `1回${fmt.int(n)}問の試験の点。豆LLMは${some ? span(a, n) : "85点"}。${name}は${!foe ? "まだ見せていない" : some ? span(b, n) : "85点"}。${over ? "2つの山は重なっている" : free ? "2つの山は離れている" : ""}`);
      return g;
    };
    return { el, set };
  };
  /** まとめの図に使う、小さな山の組 */
  const tiny = (who, n) => {
    const w = 158, H = 70, TOP = 34, BOT = 38, X = (v) => 6 + ((v - 69) / 32.5) * (w - 12), g = gapOf(who, n), kids = [];
    for (const [k, up, cls] of [[who, false, "b"], ["base", true, "a"]]) { const p = pile(tests().points(k, n), X, 4.3), st = Math.min(3.4, 32 / p.high); kids.push(p.at.map(([x, l]) => s("rect", { class: "l-eval-br " + cls, x: x - 2, y: (up ? TOP - (l + 1) * st : BOT + l * st) + 0.2, width: 4, height: st * 0.85 }))); }
    const lap = g.gap <= 0 ? M.stroke(M.pen("tiny" + who + n).hatch(X(g.lo) - 2, 2, X(g.hi) - X(g.lo) + 4, H - 4, 6), "l-eval-lap") : null;
    return M.sketch(w, H, { label: `1回${fmt.int(n)}問。${g.gap > 0 ? "2つの山は離れている" : "2つの山は重なっている"}` }, lap, kids, M.stroke(M.pen("t" + who + n).line(0, 36, w, 36)));
  };

  /* ------------------------------------------------ 2節: 長さの違う紙と、2つの点 */

  /** 資料の文の数 (1〜12) ごとに60問を解かせた、正解の数。base は豆LLM、b3 は重みを3ビットに丸めた版。前もって計算した値。
      作り方: 文の数 n ごとに r = M.rng(9000 + n) とし、M.village.grounded(r, { extra: n - 1 }) を、126トークンに届かないものだけ60問。採点は M.village.grade */
  const RIGHT = { base: [60, 60, 60, 60, 60, 60, 60, 60, 54, 49, 28, 16], b3: [60, 59, 57, 60, 58, 48, 50, 38, 19, 20, 14, 9] };
  const pointOf = (k, n) => (RIGHT[k][n - 1] / 60) * 100;
  /** 長さごとの、はじめの2問 (合わせて24問) のうち、豆LLMは正解し、軽い版だけが間違えた問題の、資料の文の数 */
  const MISSED = [6, 7, 8, 9, 10, 10, 11, 12];
  const BEST = 9; // 2つの点の差が、いちばん開く長さ。60問を引き直して20通りで数えると、9文が12回、10文が6回、同点が2回だった。12文の差は、いつも縮む

  /** 紙の列と、2つの点の図。unit: 1文の高さ、field: 100点から0点までの高さ、onPick: なぞった長さを受ける、live: いま受けるか */
  const climb = ({ unit = 7, field = 130, onPick, live, zone = false } = {}) => {
    const CW = 28.4, X0 = 5, foot = unit * 12 + 13, y0 = foot + 15, H = y0 + field + (zone ? 26 : 8), cx = (n) => X0 + (n - 0.5) * CW, y = (v) => y0 + (1 - v / 100) * field, P = M.pen("eval-climb");
    const papers = [], stems = [], dots = [], miss = s("g"), zones = s("g"), band = s("path", { class: "l-eval-band" });
    for (let n = 1; n <= 12; n++) {
      const x = cx(n), hh = 9 + unit * n;
      papers.push(s("g.l-eval-sheet", s("rect", { x: x - 10.5, y: foot - hh, width: 21, height: hh, rx: 2 }), s("path", { d: Array.from({ length: n }, (_, i) => `M${x - 6.5} ${foot - hh + 6 + unit * i}h${i % 3 === 2 ? 9 : 13}`).join("") })));
      stems.push(s("path", { class: "l-eval-gap", d: M.pen("gap" + n).hatch(x - 6, y(pointOf("base", n)), 12, y(pointOf("b3", n)) - y(pointOf("base", n)), 5) }));
      dots.push(["base", "b3"].map((k) => s("circle", { class: "l-eval-dot " + (k === "base" ? "a" : "b"), cx: x, cy: 0, r: k === "base" ? 6 : 5.4 })));
    }
    const la = s("path", { class: "l-eval-run a" }), lb = s("path", { class: "l-eval-run b" }), frame = s("rect", { class: "l-eval-frame", x: 0, y: 1.5, width: CW + 1, height: y0 + field + 5, rx: 5 });
    const svg = M.sketch(W, H, { label: "資料の長さごとの点" }, zones, band, frame, M.stroke(P.line(0, foot, W, foot)), papers, M.stroke([P.line(0, y(100), W, y(100)), P.line(0, y(0), W, y(0))], "thin soft"), s("text.num", { x: 2, y: y(100) + 25 }, "100点"), s("text.num", { x: 2, y: y(0) - 6 }, "0点"), stems, la, lb, dots.map((d) => [d[1], d[0]]), miss);
    const el = h("div.l-eval-fig.l-eval-climb", svg);
    // 図の上を指でなぞっても、枠が動く (同じことは、下のつまみでもできる)。画面を縦に送ろうとした指では動かない
    if (onPick) F.drag(svg, (e) => { const b = svg.getBoundingClientRect(); onPick(Math.min(12, Math.max(1, Math.ceil(((e.clientX - b.left) / b.width * W - X0) / CW)))); }, { can: live });
    /** seen: 点を見せる長さの並び / at: 枠の場所 (0 なら出さない) / fails: ばつ印を落とすか / drop: 点を100点の所から落とすか / bet: 予想した、間違えはじめる長さ */
    const set = ({ seen = [], at = 0, wait = false, fails = false, drop = false, bet }) => {
      band.setAttribute("d", bet ? `M${cx(bet) - CW / 2} ${foot}V2H${W - 1}V${foot}` : "");
      const has = (n) => seen.includes(n), path = (k) => Array.from({ length: 12 }, (_, i) => i + 1).filter(has).map((n, i, a) => `${i && a[i - 1] === n - 1 ? "L" : "M"}${cx(n)} ${y(pointOf(k, n))}`).join("");
      papers.forEach((e, i) => { e.classList.toggle("dim", !has(i + 1) && !fails); e.classList.toggle("on", at === i + 1); });
      stems.forEach((e, i) => { e.style.opacity = has(i + 1) ? 1 : 0; });
      dots.forEach((d, i) => d.forEach((e, k) => { const v = y(pointOf(k ? "b3" : "base", i + 1)); e.style.transform = `translateY(${v}px)`; e.style.opacity = has(i + 1) ? 1 : 0; if (drop && i >= 10 && !M.calm()) e.animate([{ transform: `translateY(${y(100)}px)` }, { transform: `translateY(${v}px)` }], { duration: 700, easing: "cubic-bezier(.5,0,.7,1)" }); }));
      la.setAttribute("d", path("base")); lb.setAttribute("d", path("b3"));
      frame.style.opacity = at ? 1 : 0; frame.classList.toggle("wait", wait);
      if (at) frame.style.transform = `translateX(${cx(at) - CW / 2 - 0.5}px)`;
      put(miss, fails && MISSED.map((n, i) => { const x = cx(n), top = foot - 16 - 21 * MISSED.slice(0, i).filter((m) => m === n).length; return s("path", { class: "l-eval-miss", d: `M${x - 7} ${top - 7}l14 14M${x + 7} ${top - 7}l-14 14`, style: fails === "drop" && !M.calm() ? { animationDelay: i * 90 + "ms" } : { animation: "none" } }); }));
      svg.setAttribute("aria-label", "資料の長さごとの点。" + (seen.length ? seen.map((n) => `${n}文は、豆LLMが${Math.round(pointOf("base", n))}点、もっと軽い版が${Math.round(pointOf("b3", n))}点`).join("。") : "") + (fails ? `。もっと軽い版だけが間違えたのは、${[...new Set(MISSED)].join("、")}文の資料` : ""));
    };
    /** まとめの図の、3つの区切り */
    const divide = () => put(zones, s("rect", { class: "l-eval-zone", x: X0 + 5 * CW, y: 1, width: 6 * CW, height: y0 + field + 2, rx: 4 }), [["やさしすぎ", cx(3), "middle"], ["差が見える", cx(8.5), "middle"], ["難しすぎ", W - 2, "end"]].map(([t, x, anchor], i) => s("text", { class: i === 1 ? "shu" : null, x, y: H - 6, "text-anchor": anchor }, t)));
    return { el, set, divide };
  };

  /* ------------------------------------------------ 3節: 学習データの箱と、4問の答案 */

  /** 足し算だけを学んだモデル (calc) の試験。C.problems(M.rng(54), 5, 8) の、はじめの4問が「試験」、あとの4問が「新しい問題」。どれも、学習には出していない組。
      A は答えだけを書き、B は同じ重みで、途中の計算も書く。5桁を200問 (M.rng(9100)) 出すと、正解は A が13問、B が188問。
      種を選ばずに40通りで試すと、A に試験の4問を学習させたあとの、新しい4問の点は、39通りが0点、1通りが1問だけ正解だった。種54では、混ぜる順番の24通りのどれでも0点 */
  const addition = async (ctx) => {
    const C = M.calc, base = await ctx.model("calc"), all = C.problems(M.rng(54), 5, 8), exam = all.slice(0, 4), fresh = all.slice(4), known = new Map();
    const row = ([a, b]) => { const q = C.encode(C.ask(a, b)), ids = [0, ...q, ...C.encode(a + b + "。"), 1]; return { ids, mask: ids.map((_, i) => +(i > q.length)) }; };
    const solve = (m, list) => list.map(([a, b]) => { const r = C.solve(m, a, b); return { said: r.answer ?? r.text, ok: r.ok }; });
    return {
      exam, fresh, solve, start: solve(base, exam),
      /** B の答え。重みは変わらないので、1度だけ解かせて取っておく */
      careful: ([a, b]) => { const k = a + "+" + b; if (!known.has(k)) { const r = C.solve(base, a, b, { think: true }); known.set(k, { said: r.answer ?? r.text, ok: r.ok }); } return known.get(k); },
      /** A の写しと、その学習の道具。覚えごとを受け持つ2層目のMLPだけを直す (全部を直すと、習った足し算まで崩れる) */
      student() { const m = base.clone(); return { m, t: new M.Trainer(m, { lr: 3e-3, only: (n) => n === "1.up" || n === "1.down" }) }; },
      /** 学習データに足した問題 (picks) が全部できるまで、学習をくり返す (1〜14回)。1回ごとに onStep(いまの答案)。途中で節を離れたら false */
      async learn({ m, t }, picks, { signal, onStep }) {
        const batch = picks.map((i) => row(exam[i]));
        for (let k = 0; k < 40; k++) {
          if ((await t.run(batch, { signal })) === null) return false;
          const now = solve(m, exam); onStep(now);
          if (picks.every((i) => now[i].ok)) return true;
          await (M.calm() ? M.frame() : M.sleep(55));
          if (signal.aborted) return false;
        }
        return true;
      },
    };
  };
  /** 丸つけ。丸は、答えの数字をひと筆で囲む。ばつは、右の上に付ける */
  const graded = (ok, i = 0) => (ok ? s("svg", { class: "l-eval-ring", viewBox: "0 0 84 38", "aria-hidden": "true" }, M.stroke(M.pen("eval-ok" + i).ring(42, 19, 39, 16), "shu")) : M.maru(false));
  /** まとめの図。学習データにあった4問と、新しい4問の丸つけを、2つのモデルで並べる */
  const matrix = () => {
    const H = 196, X = [36, 206], step = 37, cx = (c, i) => X[c] + 16 + i * step, P = M.pen("eval-matrix");
    const mark = (ok, x, y, k) => M.stroke(ok ? P.ring(x, y, 13, 13) : [P.line(x - 10, y - 10, x + 10, y + 10), P.line(x + 10, y - 10, x - 10, y + 10)], ok ? "shu l-eval-thick" : "l-eval-thick");
    return M.sketch(W, H, { label: "Aは、学習データに混ざった試験だけが満点で、新しい問題は0点。Bは、どちらも満点" },
      s("rect", { class: "l-eval-zone", x: X[0] - 6, y: 1, width: step * 4 + 4, height: 58, rx: 4 }), M.stroke(P.rect(X[0] - 6, 1, step * 4 + 4, 58)), s("text", { x: X[0] + step * 2 - 4, y: 20, "text-anchor": "middle" }, "学習データ"),
      [0, 1, 2, 3].map((i) => [s("rect", { class: "l-eval-slipbox", x: cx(0, i) - 14, y: 30, width: 28, height: 20, rx: 2 }), s("path", { class: "l-eval-slipline", d: `M${cx(0, i) - 9} 37h18M${cx(0, i) - 9} 43h12` }), s("path", { class: "l-eval-tie", d: `M${cx(0, i) - 2.5} 60v14M${cx(0, i) + 2.5} 60v14` })]),
      s("text", { x: X[0] + step * 2 - 4, y: 93, "text-anchor": "middle" }, "試験"), s("text", { x: X[1] + step * 2 - 4, y: 93, "text-anchor": "middle" }, "新しい問題"),
      s("text.shu", { x: 4, y: 126 }, "A"), s("text", { x: 4, y: 172 }, "B"),
      [0, 1].map((c) => [0, 1, 2, 3].map((i) => [mark(c === 0, cx(c, i), 120, i), mark(true, cx(c, i), 166, i)])));
  };

  /* ------------------------------------------------ 4節: 上下に重ねた2枚の話と、審判 */

  /** 2つの話。違うのは、家まで送った相手だけ (道にまよっていたのは花子)。more は、おかしい話の後ろに足す、中身のない文 */
  const TALE = (() => {
    const s = (w) => `ある日、太郎は川へ行きました。川で太郎は魚をつりました。帰り道、太郎は花子に会いました。花子は道にまよっていました。太郎は${w}を家まで送りました。「ありがとう」と花子は言いました。`;
    return { good: s("花子"), odd: s("健太"), more: ["太郎は家に帰りました。", "太郎は魚を焼きました。", "太郎は魚をおいしく食べました。", "夜になりました。", "太郎はぐっすり眠りました。"] };
  })();
  /** 審判は豆LLM (物語だけを学んだ重み)。2つの話を続けて読ませ、一片ごとの損失 (読みにくさ) を、話ごとに分ける。指示に従えないモデルなので、読みやすさを点の代わりにする。
        審判1: 上から1回読んで、平均で比べる / 審判2: 順番を替えて2回読み、一片ごとに平均してから、話の平均で比べる / 審判3: 同じ2回の、いちばん読みにくい所で比べる
      この組は、癖がはっきり出るものを選んだ。学習データにある場所と物の9通りに、くじで引いた名前3つを組み合わせた120組 (M.rng(7) と M.rng(8) で60組ずつ) では、
      審判1がおかしい話を上に置くと選ぶのが51組、審判2が5文でおかしい話を選ぶのが26組、審判3がおかしい話を選ぶのは0組だった */
  const judges = async (ctx) => {
    const model = await ctx.model("base"), tok = ctx.tok, memo = new Map(), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    /** n: おかしい話に足す文の数、top: 上に置く話 */
    const read = (n, top) => {
      const key = n + top;
      if (!memo.has(key)) {
        const text = { good: TALE.good, odd: TALE.odd + TALE.more.slice(0, n).join("") }, ids = [tok.bos], at = {}, tk = {};
        for (const k of top === "good" ? ["good", "odd"] : ["odd", "good"]) { const e = tok.encode(text[k]); at[k] = [ids.length - 1, ids.length - 1 + e.length]; tk[k] = e; ids.push(...e); }
        const all = [...model.losses(ids)];
        memo.set(key, { good: all.slice(...at.good), odd: all.slice(...at.odd), tk });
      }
      return memo.get(key);
    };
    return {
      read,
      /** 審判 who (1〜3) の採点。{ good, odd: 小さいほうが勝ち, win, at: いちばん読みにくい所の言葉 } */
      score(who, n, top) {
        if (who === 1) { const r = read(n, top), good = mean(r.good), odd = mean(r.odd); return { good, odd, win: good < odd ? "good" : "odd" }; }
        const a = read(n, "good"), b = read(n, "odd"), both = (k) => a[k].map((v, i) => (v + b[k][i]) / 2), out = { at: {} };
        for (const k of ["good", "odd"]) { const l = both(k); out[k] = who === 2 ? mean(l) : Math.max(...l); out.at[k] = tok.decode([a.tk[k][l.indexOf(Math.max(...l))]]); }
        return { ...out, win: out.good < out.odd ? "good" : "odd" };
      },
    };
  };
  /** 勝った話の題を囲む丸 */
  const bigRing = () => s("svg", { class: "l-eval-big", viewBox: "0 0 112 40", "aria-hidden": "true" }, M.stroke(M.pen("eval-big").ring(56, 20, 52, 16)));
  /** 話の紙の略図。はじめの行に、2人の名前の色 (おかしい話は、2つの色が違う) */
  const slip = (x, y, w, hh, odd) => s("g", s("rect", { class: "l-eval-page", x, y, width: w, height: hh, rx: 3 }), s("path", { class: "l-eval-lines", d: Array.from({ length: Math.floor((hh - 26) / 10) }, (_, i) => `M${x + 9} ${y + 31 + i * 10}h${i % 2 ? w - 34 : w - 20}`).join("") }), s("rect", { class: "l-eval-who1", x: x + 9, y: y + 8, width: 24, height: 13, rx: 2 }), s("rect", { class: odd ? "l-eval-who2" : "l-eval-who1", x: x + 42, y: y + 8, width: 24, height: 13, rx: 2 }));
  /** 確認テストの図。同じ2つの話を、順番を替えて読ませた結果 (どちらも、長い紙に丸) */
  const twice = () => {
    const P = M.pen("eval-twice"), S = 42, L = 74, col = (x, first) => [slip(x, 8, 96, first ? S : L, !first), slip(x, (first ? S : L) + 18, 96, first ? L : S, first), M.stroke(P.ring(x + 48, first ? S + 18 + L / 2 : 8 + L / 2, 56, L / 2 + 6), "shu l-eval-thick")];
    return h("div.l-eval-fig", { style: { maxWidth: "340px" } }, M.sketch(340, 148, { label: "同じ2つの話を、上下を替えて2回読ませた。丸は、どちらも長いおかしい話に付いた" }, col(10, true), col(234, false), s("text", { x: 170, y: 78, "text-anchor": "middle" }, "おかしい話"), M.stroke([P.line(136, 86, 117, 96), P.line(204, 62, 223, 50)])));
  };
  /** まとめの図。3つの審判が、何で決めたか */
  const verdicts = () => {
    const H = 184, PW = 84, SH = 46, LG = 88, P = M.pen("eval-verdict");
    const col = (i, name, odd1, a, b) => { const x = i * 117 + 16; return [slip(x, 8, PW, a, odd1), slip(x, 16 + a, PW, b, !odd1), s("text", { class: i === 2 ? "shu" : null, x: x + PW / 2, y: H - 7, "text-anchor": "middle" }, name)]; };
    const ring = (i, y, hh) => M.stroke(P.ring(i * 117 + 16 + PW / 2, y + hh / 2, 50, hh / 2 + 5), "shu l-eval-thick");
    return M.sketch(W, H, { label: "審判1は上にある話、審判2は長い話、審判3は筋の通る話に、丸を付けた" }, col(0, "順番で決めた", true, SH, SH), col(1, "長さで決めた", false, SH, LG), col(2, "中身で決めた", false, SH, LG), ring(0, 8, SH), ring(1, 16 + SH, LG), ring(2, 8, SH));
  };

  /* ------------------------------------------------ 5節: 条件の段を通る札 */

  /** 候補は、どれも架空。pt: 自分の問題集の点、pub: 発表の点、sec: 返事までの秒、yen: 1件の費用、keep: 入力を学習に使わない契約か */
  const OLD = [{ n: "大型", pt: 95, sec: 8, yen: 6, keep: true }, { n: "中型", pt: 91, sec: 2, yen: 1, keep: true }, { n: "小型", pt: 83, sec: 0.5, yen: 0.1, keep: true }, { n: "無料版", pt: 93, sec: 3, yen: 0, keep: false }];
  const NEXT = [{ ...OLD[1], gone: true }, { n: "新大型", pub: 97, pt: 96, sec: 6, yen: 4, keep: true }, { n: "新中型", pub: 95, pt: 87, sec: 1.5, yen: 0.8, keep: true }, { n: "新小型", pub: 90, pt: 91, sec: 0.8, yen: 0.3, keep: true }];
  /** 段。names: 条件の2通りの書き方、ok(候補, どちらの条件か)、show: 候補の値 */
  const GATES = [
    { names: ["90点以上", "80点以上"], ok: (m, v) => m.pt >= (v ? 80 : 90), show: (m) => m.pt + "点" },
    { names: ["3秒以内", "何秒でも"], ok: (m, v) => v === 1 || m.sec <= 3, show: (m) => m.sec + "秒" },
    { names: ["1円まで", "0.2円まで"], ok: (m, v) => m.yen <= (v ? 0.2 : 1), show: (m) => m.yen + "円" },
    { names: ["学習に使わない", "契約は問わない"], lines: [["学習に", "使わない"], ["契約は", "問わない"]], ok: (m, v) => v === 1 || m.keep, show: (m) => M.maru(m.keep) },
  ];
  /** 候補 m が止まる段の番号。全部を通れば 4 */
  const stopAt = (m, cond) => { const k = GATES.findIndex((g, i) => !g.ok(m, cond[i])); return k < 0 ? GATES.length : k; };

  /** 戸のついた4本の筒。札は上から落ち、条件に合う段では戸が開き、合わない段で止まる */
  const chute = ({ onCond, onTry }) => {
    const col = (make) => Array.from({ length: 4 }, (_, i) => make(i)), LATE = 90, span = (at) => 380 + at * 90; // LATE: 札と札の間 / span: 段 at まで落ちる時間 (ミリ秒)
    const conds = GATES.map((_, i) => h("button.l-eval-cond", { type: "button", onclick: () => onCond(i) })), cells = GATES.map(() => col(() => h("span.l-eval-cell"))), tops = col((c) => h("button.l-eval-try", { type: "button", onclick: () => onTry(c) })), falls = col(() => h("b.l-eval-fall")), bins = col((c) => h("span.l-eval-bin", { style: { gridArea: `6 / ${c + 2}` } })), side = h("small");
    const heir = h("span.l-eval-heir", M.sketch(130, 16, {}, M.stroke(M.pen("eval-heir").arrow(3, 8, 127, 8, 7), "shu")));
    const el = h("div.l-eval-chute", { role: "group", "aria-label": "条件の段と、4つの候補" }, side, tops, GATES.map((_, i) => [conds[i], cells[i]]), h("small", "残る"), bins, heir, h("div.l-eval-shaft", falls));
    let last, was = []; // いま出している候補の組と、札がいる段 (-1 は、まだ上)
    /** list: 候補、cond: 条件 (0か1が4つ)、down: 調べた候補の番号、live: 条件を押せるか、tries: 札を押して測るか */
    const set = ({ list, cond, down, live = false, tries = false }) => {
      const at = list.map((m, c) => (m.gone || down.includes(c) ? stopAt(m, cond) : -1)), moved = last === list ? down.filter((c) => at[c] !== was[c]) : []; // 候補の組が替わったときは、はじめから正しい所に置く
      last = list; was = at;
      put(side, "架空の候補", tries && [h("br"), "発表の点"]);
      GATES.forEach((g, i) => { put(conds[i], g.lines ? [g.lines[cond[i]][0], h("br"), g.lines[cond[i]][1]] : g.names[cond[i]]); conds[i].classList.toggle("changed", live && cond[i] === 1); conds[i].tabIndex = live ? 0 : -1; conds[i].setAttribute("aria-disabled", String(!live)); conds[i].setAttribute("aria-label", `条件 ${g.names[cond[i]]}` + (live ? `。押すと「${g.names[1 - cond[i]]}」に替わる` : "")); });
      list.forEach((m, c) => {
        const stop = at[c], on = stop >= 0, can = tries && !m.gone, wait = Math.max(0, moved.indexOf(c)) * LATE, top = tops[c], card = falls[c];
        put(top, can ? [m.n, h("small", m.pub + "点")] : m.gone ? [h("small", "あと"), h("small", "2か月")] : null);
        top.setAttribute("aria-hidden", String(!tries)); top.tabIndex = can ? 0 : -1; top.className = "l-eval-try" + (can ? (on ? " done" : " can") : m.gone ? " old" : ""); top.setAttribute("aria-disabled", String(!can));
        top.setAttribute("aria-label", can ? `${m.n}。発表の点は${m.pub}点。押すと、自分の問題集で測る` : m.gone ? `${m.n}は、あと2か月で使えなくなる` : "");
        GATES.forEach((g, i) => {
          const e = cells[i][c];
          put(e, i === 0 && tries && !on ? "？" : g.show(m)); e.className = "l-eval-cell" + (on && i < stop ? " open" : "") + (on && i === stop ? " why" : "") + ((on && i > stop) || m.gone ? " past" : "");
          e.style.setProperty("--go", moved.includes(c) && i < stop ? Math.max(0, wait + span(stop) * Math.sqrt((i + 1) / (stop + 1)) - 130) + "ms" : "0s"); // 戸は、札が着く少し前に開く
        });
        if (!moved.length || moved.includes(c)) for (const a of card.getAnimations()) a.cancel(); // 前の動きを片づける (下で始まる、色の切りかえは残す)
        card.textContent = m.n; card.style.setProperty("--at", stop); card.style.setProperty("--land", moved.includes(c) ? wait + span(stop) + "ms" : "0s");
        card.className = "l-eval-fall" + (m.gone ? " old" : !on ? " top" : stop === 4 ? " kept" : "") + (can && !on ? " hide" : "");
        card.setAttribute("aria-label", m.gone ? `いま使っている${m.n}` : !on ? m.n : stop === 4 ? `${m.n}が残った` : `${m.n}は「${GATES[stop].names[cond[stop]]}」で止まった`);
        if (moved.includes(c) && !M.calm()) card.animate([{ transform: "translateY(9px)" }, { transform: getComputedStyle(card).transform }], { duration: span(stop), delay: wait, fill: "backwards", easing: "cubic-bezier(.5,0,.85,.75)" });
      });
      heir.classList.toggle("on", tries && down.length === 3);
    };
    return { el, set };
  };
  /** まとめの図。4つの条件の段と、止まった所 */
  const shafts = () => {
    const H = 196, X0 = 62, CW = 72, Y = (r) => 40 + r * 36, stops = OLD.map((m) => stopAt(m, [0, 0, 0, 0]));
    return M.sketch(W, H, { label: "4つの条件の段を順に通って、中型だけが下に残った" },
      s("rect", { class: "l-eval-zone", x: X0 + 2, y: Y(3) + 3, width: W - X0 - 3, height: H - Y(3) - 5, rx: 3 }),
      ["点", "速さ", "費用", "契約"].map((t, r) => s("text", { class: "ai", x: X0 - 10, y: Y(r) + 5, "text-anchor": "end" }, t)),
      OLD.map((m, c) => {
        const a = X0 + c * CW + 3, b = a + CW - 7, stop = stops[c], win = stop === 4, y = win ? H - 35 : Y(stop) - 29;
        return [M.stroke([`M${a} 1V${H - 3}`, `M${b} 1V${H - 3}`], "thin soft"), M.stroke(`M${(a + b) / 2} 2V${y - 3}`, "thin soft"),
          GATES.map((_, r) => M.stroke(r < stop ? [`M${a} ${Y(r)}l6 17`, `M${b} ${Y(r)}l-6 17`] : `M${a} ${Y(r)}H${b}`, r > stop ? "thin soft" : r === stop ? "ai l-eval-thick" : "ai")),
          s("rect", { class: win ? "l-eval-cardbox win" : "l-eval-cardbox", x: a + 5, y, width: b - a - 10, height: 26, rx: 3 }), s("text", { class: win ? "on" : null, x: (a + b) / 2, y: y + 19, "text-anchor": "middle" }, m.n)];
      }));
  };
  /** 確認テストの、候補1つの札 */
  const offer = (n, vals) => h("span.l-eval-offer", h("b", n), vals.map((v) => h("span", v)));

  M.lesson("eval", {
    keywords: ["ベンチマーク", "データの汚染", "LLMによる採点"],
    goals: ["点の差が偶然かどうかを、問題の数から見分けられる", "差が見える問題集を作り、問題の混入と審判の癖に気づける", "条件に合うモデルを選び、提供終了に備えられる"],
    tomorrow: ["仕事で実際に失敗した依頼を、まず20件書きためる。", "モデルやプロンプトを替えたら、同じ問題で比べる。", "いま使っているモデルの提供終了の予定を、公式のページで見る。"],
    steps: [
      {
        id: "many",
        title: "何問で言い切れるか",
        figure: "20問の試験を、40回やり直した点の山",
        cards: [
          { kind: "see", say: "豆LLMは、小さな本物のモデルです。軽くした版も、20問の試験では同じ85点でした。" },
          { kind: "guess", key: "spread", say: "問題を替えて、あと39回ずつ試験します。豆LLMの点は、どこに散らばるでしょう。", options: ["いつも85点", "80〜90点", "80〜100点"] },
          { kind: "touch", say: "1回の問題を増やして、2つの山を、重ならない所まで離してください。", goals: [{ id: "apart", t: "2つの山を離す" }] },
          { kind: "guess", key: "small", say: "次は、力の差がもっと小さい版です。山が離れるのは、何問のときでしょう。", options: ["300問", "500問", "1,500問"] },
          { kind: "got", say: "問題が少ないと、<mark>点は大きくぶれます</mark>。差が小さいほど、多くの問題が要ります。",
            sub: "このぶれの幅を、[[interval|信頼区間]]で表します。",
            big: { as: "same", t: "正答率80%なら、100問で上下に約8点、1,000問で約2.5点ぶれます（95%信頼区間）。" },
            work: "点を見たら、何問の試験かを確かめます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, fig = hills(), NAME = { b4: "軽い版", b5: "差の小さい版" }, BETS = [[85, 85], [80, 90], [80, 100]]; // BETS: 予想の札の、点の幅
          const key = h("p.l-eval-key", h("i.l-eval-one"), h("span")), say = (n) => put(key.lastChild, `1つが、${fmt.int(n)}問の試験1回`);
          const slider = ui.slider({ label: "1回の問題の数", min: 0, max: STOPS.length - 1, step: 1, value: st.at ?? 0, show: (i) => STOPS[i] + "問", onInput: (i) => { st.at = i; move(); } });
          const sum = h("div.l-eval-sum", [["力の差 約9点", "b4", 20, 300], ["力の差 約3.5点", "b5", 300, 1500]].map(([t, who, a, b]) => h("section", h("h4", t), h("div", [a, b].map((n) => h("figure", tiny(who, n), h("figcaption", fmt.int(n) + "問", gapOf(who, n).gap > 0 && M.maru(true))))))));
          const el = F.scene("eval-many", key, fig, slider, sum);
          let run = 0; // 動きの番号。変わると、途中の動きは止まる
          const move = () => {
            const n = STOPS[st.at ?? 0], g = fig.set({ who: "b4", name: NAME.b4, n });
            say(n);
            if (g.gap > 0) { ctx.done("apart"); ctx.result(h("i", n + "問"), "で、2つの山が離れました。", MAME(), "のほうが上だと言えます。"); }
            else ctx.result(h("i", n + "問"), "では、", g.gap === 0 ? `まだ${pt(g.lo, n)}点で重なっています。` : `${pt(g.lo, n)}点から${pt(g.hi, n)}点までが重なっています。`, "もっと増やしてください。");
          };
          const told = {
            spread() { ctx.result(["ずっと広く、", "もっと広く、", "予想どおり、"][ctx.guess("spread")], h("b", "80点から100点"), "でした。20問を1回では、力の差は分かりません。"); },
            small() { ctx.result(["300問では、まだ重なります。", "500問でも、まだ重なります。", "予想どおりです。"][ctx.guess("small")], "離れたのは、", h("b", "1,500問"), "まで増やしたときでした。"); },
          };
          return {
            el,
            async to(i) {
              run++;
              const g = ctx.card.key && ctx.guess(ctx.card.key);
              key.hidden = i === 0 || i === 4; fig.el.hidden = i === 4; slider.el.hidden = i !== 2; sum.hidden = i !== 4;
              if (i === 0) fig.set({ who: "b4", name: NAME.b4, n: 20, shown: 1, papers: true });
              if (i === 1) { say(20); fig.set({ who: "b4", name: NAME.b4, n: 20, shown: g === undefined ? 1 : TESTS, bet: BETS[g] }); if (g !== undefined) told.spread(); }
              if (i === 2) { slider.set(st.at ?? 0); move(); if (!st.at) ctx.result(); }
              if (i === 3) { const n = g === undefined ? 300 : 1500; say(n); fig.set({ who: "b5", name: NAME.b5, n, foe: g !== undefined }); if (g !== undefined) told.small(); }
            },
            async pick(k) {
              const me = ++run, gone = () => me !== run || ctx.signal.aborted;
              if (k === "spread") { fig.set({ who: "b4", name: NAME.b4, n: 20, rain: true, bet: BETS[ctx.guess("spread")] }); if (!M.calm()) await M.sleep(1250); if (!gone()) told.spread(); return; }
              for (const n of [300, 500, 1000, 1500]) { say(n); fig.set({ who: "b5", name: NAME.b5, n }); if (!M.calm()) await M.sleep(n === 300 ? 700 : 380); if (gone()) return; }
              told.small();
            },
          };
        },
        more: { title: "同じ問題で比べると、少なくて済む", html: `<p>この試験は、7〜9文の資料を読んで答えるものです。前もって解かせた2,000問から、くじで選びました。図の「離れた」は、40回の点が1つも重ならない、きびしい目安です。軽い版は重みを4ビットに、差の小さい版は5ビットに丸めています（[[ch:speed]]）。</p><p>2つのモデルに同じ問題を解かせ、片方だけが正解した問題の数を比べると、もっと少なくて済みます。軽い版との差は、100問でも10回に8回は分かりました。別々の問題で測ると、同じ100問でも10回に5回ほどでした。</p>` },
      },
      {
        id: "set",
        title: "差が見える問題集を作る",
        figure: "資料の長さごとの、2つのモデルの点",
        cards: [
          { kind: "see", say: "豆LLMと、もっと軽くした版です。短い資料を読む問題なら、どちらもほぼ満点でした。" },
          { kind: "guess", key: "where", say: "長さごとに2問です。もっと軽い版が、よく間違えはじめるのは何文からでしょう。", options: ["6文から", "9文から", "12文だけ"] },
          { kind: "touch", say: "長さごとに60問を解かせました。点の差が、いちばん開く長さを探してください。", goals: [{ id: "gap", t: "いちばん開く長さを見つける" }] },
          { kind: "guess", key: "hard", say: "もっと難しい、12文の資料だけの問題集にします。差は、どうなるでしょう。", options: ["もっと開く", "縮む", "変わらない"] },
          { kind: "got", say: "やさしすぎても難しすぎても、差は縮みます。<mark>失敗が出はじめる所の問題</mark>を集めます。",
            sub: "ただし、仕事で本当に来る問題の中から選びます。",
            big: { as: "same", t: "どのモデルも満点の[[benchmark|ベンチマーク]]では、差が見えません。" },
            work: "失敗した依頼とできた依頼をためて、問題集にします。" },
        ],
        async scene(ctx) {
          const st = ctx.state, EASY = [1, 2, 3, 4], MAX = 10, BETS = [6, 9, 12]; // BETS: 予想の札の、間違えはじめる長さ
          st.seen ??= [...EASY];
          const slider = ui.slider({ label: "資料の長さ", min: 1, max: MAX, step: 1, value: st.n ?? 3, show: (v) => v + "文", onInput: (v) => move(v) });
          const fig = climb({ live: () => ctx.at === 2, onPick: (n) => { const v = Math.min(MAX, n); if (v !== st.n) { slider.set(v); move(v); } } });
          const mini = climb({ unit: 4, field: 82, zone: true }), nums = [h("b"), h("b")];
          const key = h("p.l-eval-key", h("span.a", "豆LLM ", nums[0]), h("span.b", "もっと軽い版 ", nums[1]));
          const el = F.scene("eval-set", key, fig, slider, mini);
          mini.set({ seen: Array.from({ length: 12 }, (_, i) => i + 1) }); mini.divide();
          const show = (a, b) => { nums[0].textContent = a == null ? "" : Math.round(a) + "点"; nums[1].textContent = b == null ? "" : Math.round(b) + "点"; };
          const easy = (k) => (EASY.reduce((n, i) => n + RIGHT[k][i - 1], 0) / (60 * EASY.length)) * 100;
          let run = 0;
          const move = (n) => {
            st.n = n; if (!st.seen.includes(n)) st.seen.push(n);
            const a = Math.round(pointOf("base", n)), b = Math.round(pointOf("b3", n)), top = st.seen.every((k) => pointOf("base", k) - pointOf("b3", k) <= pointOf("base", n) - pointOf("b3", n));
            fig.set({ seen: st.seen, at: n }); show(a, b);
            if (n === BEST && st.seen.includes(BEST + 1)) { ctx.done("gap"); ctx.result("10文までで、いちばん開くのは", h("i", n + "文"), "でした。差は", h("b", `${a - b}点`), "です。"); }
            else ctx.result(h("i", n + "文"), "では、差は", h("b", `${a - b}点`), "です。", n === BEST ? "もっと長いと、どうなるでしょう。" : n > BEST ? (st.seen.includes(BEST) ? "1つ前より縮みました。開く所へ戻してください。" : "1つ前の長さとも比べてください。") : a === b ? "ここでは、見分けがつきません。" : top && n > 5 ? "ここまでで1番です。もっと長くしてみてください。" : "もっと開く所を探してください。");
          };
          const told = {
            where() { ctx.result(...[["予想どおり、", h("b", "6文"), "からでした。"], ["もっと早く、", h("b", "6文"), "からでした。"], ["ずっと早く、", h("b", "6文"), "からでした。"]][ctx.guess("where")], MAME(), "は、×の付いた8問に正解しています。"); },
            hard() { ctx.result(["逆に縮みました。", "予想どおり、縮みました。", "縮みました。"][ctx.guess("hard")], "難しすぎて、", MAME(), "も", h("b", "27点"), "まで落ちます。"); },
          };
          return {
            el,
            async to(i) {
              run++;
              const g = ctx.card.key && ctx.guess(ctx.card.key), all = Array.from({ length: 12 }, (_, k) => k + 1);
              slider.el.hidden = i !== 2; mini.el.hidden = i !== 4; fig.el.hidden = key.hidden = i === 4;
              if (i === 0) { fig.set({ seen: EASY }); show(easy("base"), easy("b3")); }
              if (i === 1) { fig.set({ seen: EASY, fails: g !== undefined, bet: BETS[g] }); show(); if (g !== undefined) told.where(); }
              if (i === 2) { const n = st.n ?? 3; slider.set(n); if (st.n) move(n); else { fig.set({ seen: st.seen, at: n }); show(pointOf("base", n), pointOf("b3", n)); } }
              if (i === 3) { const yes = g !== undefined; fig.set({ seen: yes ? all : all.slice(0, MAX), at: 12, wait: !yes }); if (yes) { show(pointOf("base", 12), pointOf("b3", 12)); told.hard(); } else show(); }
            },
            async pick(k) {
              const me = ++run, gone = () => me !== run || ctx.signal.aborted;
              if (k === "where") { fig.set({ seen: EASY, fails: "drop", bet: BETS[ctx.guess("where")] }); if (!M.calm()) await M.sleep(1100); if (!gone()) told.where(); return; }
              fig.set({ seen: Array.from({ length: 12 }, (_, i) => i + 1), at: 12, drop: true }); show(pointOf("base", 12), pointOf("b3", 12));
              if (!M.calm()) await M.sleep(800);
              if (!gone()) told.hard();
            },
          };
        },
        more: { title: "はじめは20〜50問から", html: `<p>Anthropicは2026年1月に、AIエージェントの評価は、実際の失敗から作った20〜50問で始めるのがよいと書きました。はじめは、1つの変更の効き目が大きいからです。小さな差を比べる段階では、もっと多くの、難しい問題が要ります。</p><p>いまのモデルが失敗した依頼だけで比べると、いまのモデルが損をします。1節でも、豆LLMが間違えた143問だけなら、軽い版のほうが上に見えます。</p><p>もっと軽い版は、重みを3ビットに丸めたものです。60問を20回替えて測ると、いちばん開くのは、9文が12回、10文が6回、同点が2回でした。</p>` },
      },
      {
        id: "leak",
        title: "学習データに混ざっていないか",
        figure: "学習データの箱と、2通りの答案",
        cards: [
          { kind: "see", say: "足し算を学んだ、同じ小さなモデルが2つです。5桁の試験は、Aが0点、Bが満点でした。" },
          { kind: "touch", say: "試験の問題を押すと、答えごとAの学習データに混ざります。Aも満点にしてください。", goals: [{ id: "full", t: "Aを満点にする" }] },
          { kind: "guess", key: "fresh", say: "同じ5桁の、新しい4問を出します。満点の2つは、どうなるでしょう。", options: ["両方満点", "Aだけ0点", "両方0点"] },
          { kind: "got", say: "試験の問題が学習データに混ざると、<mark>点だけが上がります</mark>。",
            sub: "これが[[contamination|データの汚染]]です。新しく作った問題で測ると、見つけられます。",
            big: { as: "partly", t: "2024年の研究では、問題を作り直すと8点下がるモデルも、ほぼ変わらないモデルもありました。" },
            work: "問題集は公開せず、ときどき作り直します。" },
        ],
        async scene(ctx) {
          const add = await addition(ctx), { exam, fresh } = add, st = ctx.state, N = exam.length;
          st.order ??= []; st.learned ??= 0; st.rounds ??= 0; st.a ??= add.student(); // order: 答えを混ぜた問題の番号 (押した順) / learned: そのうち、学習が済んだ数
          const cells = (make) => Array.from({ length: N }, (_, i) => make(i)), four = (list, cls = "") => h("div.l-eval-four", { class: cls }, list);
          const slots = cells(() => h("span.l-eval-slot")), ties = cells(() => h("i.l-eval-eq")), asks = cells((i) => h("button.l-eval-ask", { type: "button", onclick: () => mix(i) })), outA = cells(() => h("span.l-eval-an.a")), outB = cells(() => h("span.l-eval-an.b"));
          const count = h("small"), head = h("p.l-eval-head"), scA = h("b"), scB = h("b"), mini = matrix();
          const fig = h("div.l-eval-leak", h("div.l-eval-tray", h("p.l-eval-head", "Aの学習データ", count), h("i.l-eval-pile", h("span", "ほかの足し算")), four(slots)), h("div.l-eval-mid", head, four(ties, "tie")), four(asks),
            h("p.l-eval-head.a", h("i", "A"), "答えだけを書く", scA), four(outA), h("p.l-eval-head.b", h("i", "B"), "途中の計算も書く", scB), four(outB));
          const el = F.scene("eval-leak", fig, h("div.l-eval-fig", mini)), wait = Array(N).fill(null), good = (l) => l.filter((r) => r?.ok).length;
          let run = 0, work = null, now = add.solve(st.a.m, exam);
          /** 絵は、いつもここで、いまの状態から描く。neu: 新しい4問を出しているか / a・b: 答案 (null は、まだ) / order・rounds: 混ぜた問題と、学習の回数 */
          const paint = ({ neu = false, a, b, live = false, order = st.order, rounds = st.rounds }) => {
            const list = neu ? fresh : exam;
            put(head, neu ? "新しい問題" : "試験"); fig.classList.toggle("neu", neu); fig.classList.toggle("live", live);
            put(count, rounds ? `学習 ${rounds}回` : "");
            list.forEach((q, i) => {
              const inside = order.includes(i), [x, y] = exam[i];
              slots[i].classList.toggle("on", inside); put(slots[i], inside && [String(x), h("br"), "+" + y, h("br"), h("b", String(x + y))]);
              ties[i].classList.toggle("on", inside && !neu);
              put(asks[i], String(q[0]), h("br"), "+" + q[1]); asks[i].tabIndex = live ? 0 : -1; asks[i].setAttribute("aria-disabled", String(!live || inside));
              asks[i].setAttribute("aria-label", `${q[0]}足す${q[1]}` + (live ? (inside ? "。学習データに混ざっている" : "。押すと、答えごと学習データに混ざる") : ""));
              for (const [out, r] of [[outA[i], a[i]], [outB[i], b[i]]]) { put(out, r ? String(r.said) : "？", r && graded(r.ok, i)); out.classList.toggle("wait", !r); out.setAttribute("aria-label", r ? `${r.said}、${r.ok ? "正解" : "不正解"}` : "まだ解いていない"); }
            });
            const sc = (l) => (neu ? `4/4 → ${l.every(Boolean) ? good(l) + "/4" : "？"}` : `${good(l)}/4`);
            put(scA, sc(a)); put(scB, sc(b));
          };
          const examB = () => exam.map(add.careful), sheet = () => paint({ a: now, b: examB(), live: true });
          /** 混ぜた問題を、1つずつ順に学習する。何度呼んでも、動くのは1本だけ。途中のカードの移動では止めない */
          const study = () => (work ??= (async () => {
            while (st.learned < st.order.length) {
              const ok = await add.learn(st.a, st.order.slice(0, st.learned + 1), { signal: ctx.signal, onStep: (l) => { now = l; st.rounds++; if (ctx.at === 1) sheet(); else if (ctx.at === 2) put(count, `学習 ${st.rounds}回`); } });
              if (!ok) return;
              st.learned++; if (ctx.at === 1) tell();
            }
          })().finally(() => { work = null; }));
          const tell = () => {
            if (st.learned === N) { ctx.done("full"); ctx.result("Aも", h("b", "満点"), "になりました。足し算が、できるようになったのでしょうか。"); }
            else if (st.learned) ctx.result(h("i", st.learned + "問"), "の答えを混ぜたら、Aは", h("b", good(now) + "問"), "正解しました。残りも混ぜてください。");
          };
          const mix = async (i) => {
            if (ctx.at !== 1 || st.order.includes(i)) return;
            st.order.push(i); sheet(); F.fly(asks[i], slots[i]); study();
          };
          const told = (a) => {
            const zero = good(a) === 0, sc = h("b", zero ? "0点" : `4問中${good(a)}問`);
            ctx.result(...[["Bは満点、Aは", sc, "でした。Aは、4問の答えを覚えただけです。"], ["予想どおり、Aだけが", sc, zero ? "に戻りました。" : "に落ちました。", "覚えたのは、4問の答えだけです。"], ["落ちたのはAだけで、", sc, "でした。Bは、計算して満点です。"]][ctx.guess("fresh")]);
          };
          return {
            el,
            async to(i) {
              const me = ++run;
              fig.hidden = i === 3; mini.parentNode.hidden = i !== 3;
              if (i === 0) return void paint({ a: add.start, b: examB(), order: [], rounds: 0 }); // 学習したあとに戻ってきても、はじめの答案を見せる
              if (i === 1) { sheet(); tell(); study(); return; }
              if (i === 3) return;
              // 満点にしないで進んできたら、残りの問題を、ここで混ぜて学習する
              for (let k = 0; k < N; k++) if (!st.order.includes(k)) st.order.push(k);
              const said = ctx.guess("fresh") !== undefined;
              paint({ neu: true, a: wait, b: wait }); await study();
              if (me !== run || ctx.signal.aborted) return;
              if (said) { const a = add.solve(st.a.m, fresh); paint({ neu: true, a, b: fresh.map(add.careful) }); told(a); }
            },
            async pick() {
              const me = ++run, gone = () => me !== run || ctx.signal.aborted;
              await study(); if (gone()) return;
              const a = add.solve(st.a.m, fresh), b = fresh.map(add.careful);
              for (let k = 1; k <= 2 * N && !M.calm(); k++) { paint({ neu: true, a: a.map((r, i) => (i < k - N ? r : null)), b: b.map((r, i) => (i < k ? r : null)) }); await M.sleep(130); if (gone()) return; }
              paint({ neu: true, a, b }); told(a);
            },
          };
        },
        more: { title: "公開された問題集の点", html: `<p>図の8問は、差がはっきり出る組を選びました。同じ5桁を200問出すと、Aは13問、Bは188問に正解しました。</p><p>2024年の研究は、算数の問題集とそっくりな問題を1,205問作りました。点が最大で8点下がるモデルがありましたが、当時の最先端のモデルでは、差はほとんどありませんでした。混ざったことだけが理由とも限りません。</p><p>OpenAIは2026年2月に、プログラミングの問題集SWE-bench Verifiedの点の公表をやめました。調べた最先端のモデルのすべてが、一部の問題の細かい所を再現できたことなどが理由です。</p>` },
      },
      {
        id: "judge",
        title: "審判の癖を見抜く",
        figure: "上下に重ねた2つの話と、審判の丸",
        cards: [
          { kind: "see", say: "審判は豆LLMです。2つの話を上から読んで、読みやすいほうに丸を付けます。" },
          { kind: "guess", key: "swap", say: "2つの話を、上下入れかえて読ませます。丸は、どちらに付くでしょう。", options: ["筋の通る話", "おかしい話", "引き分け"] },
          { kind: "touch", say: "審判2は、順番を替えて2回読みます。おかしい話に文を足して、勝たせてください。", goals: [{ id: "pad", t: "おかしい話を勝たせる" }] },
          { kind: "guess", key: "peak", say: "審判3は、いちばん読みにくい所で比べます。長くした話は、勝てるでしょうか。", options: ["勝てる", "勝てない", "引き分け"] },
          { kind: "got", say: "[[judge|LLMによる採点]]は、中身が同じでも、<mark>順番や長さで変わる</mark>ことがあります。",
            sub: "順番を替えて2回読ませ、判定が違えば引き分けにします。",
            big: { as: "partly", t: "2023年の研究では、GPT-4でも、似た答えの順番を替えると35%で判定が変わりました。" },
            work: "人が採点した見本と、審判の判定を比べてから任せます。" },
        ],
        async scene(ctx) {
          const J = await judges(ctx), st = ctx.state, MAX = TALE.more.length, NAME = { good: "筋の通る話", odd: "おかしい話" };
          st.n ??= 0; // おかしい話に足した文の数
          const HOW = ["", ["審判1", "上から1回読んで、平均で比べる"], ["審判2", "順番を替えて2回読んで、平均"], ["審判3", "いちばん読みにくい所で比べる"]];
          const head = h("p.l-eval-ref"), nm = (k, t) => h("span.l-eval-nm", { class: k }, t);
          const sheet = (k) => {
            const bar = h("i"), val = h("b"), what = h("small"), extra = h("div.l-eval-more"), ring = bigRing();
            const el = h("div.l-eval-tale", { class: k, role: "group", "aria-label": NAME[k] }, h("p.t", h("span", NAME[k], ring), h("span.g", what, h("span.w", bar), val)), h("p", nm("top", "ある日"), "、…", nm("p1", "花子"), "は道にまよっていました。"), h("p", "太郎は", k === "good" ? nm("p1", "花子") : nm("p2", "健太"), "を家まで送りました。"), extra);
            return { el, bar, val, what, extra };
          };
          const two = { good: sheet("good"), odd: sheet("odd") }, stack = h("div.l-eval-stack"), eye = M.bean(), down = h("span.l-eval-read", eye);
          const minus = h("button.l-eval-step", { type: "button", "aria-label": "足した文を1つ取る", onclick: () => add(-1) }, "−"), plus = h("button.l-eval-step", { type: "button", "aria-label": "おかしい話に、文を1つ足す", onclick: () => add(1) }, "＋"), tools = h("div.l-eval-pad", minus, h("span", "文を足す"), plus);
          const mini = verdicts(), fig = h("div.l-eval-judge", head, h("div.l-eval-body", down, stack)), el = F.scene("eval-judge", fig, h("div.l-eval-fig", mini));
          let run = 0;
          /** 審判の豆が、矢印にそって読み進む (読み終えると消える)。both: 下まで読んで、上へ戻る */
          const reads = (both) => (M.calm() ? null : eye.animate(["-5px", "calc(100% - 13px)", ...(both ? ["-5px"] : [])].map((top) => ({ top, opacity: 1 })), { duration: both ? 800 : 600 }).finished.catch(() => {}));
          /** 絵は、いつもここで描く。who: 審判、n: 足した文の数、top: 上に置く話、said: 丸を見せるか、pads: 足すボタンを出すか */
          const paint = ({ who, n = 0, top = "good", said = true, pads = false }) => {
            const r = J.score(who, n, top), full = who === 3 ? 12 : 0.9;
            put(head, M.bean(), h("b", HOW[who][0]), HOW[who][1]);
            fig.dataset.who = who; fig.classList.toggle("peak", said && who === 3); down.classList.toggle("both", who > 1);
            const order = top === "good" ? ["good", "odd"] : ["odd", "good"];
            if (stack.firstChild !== two[order[0]].el) stack.append(...order.map((k) => two[k].el));
            for (const k of order) {
              const x = two[k];
              x.what.textContent = !said ? "" : who === 3 ? r.at[k] : "読みにくさ"; x.val.textContent = said ? fmt.fixed(r[k], who === 3 ? 1 : 2) : "？"; x.bar.style.width = said ? `${(r[k] / full) * 100}%` : "0"; x.bar.hidden = !said;
              x.el.classList.toggle("win", said && r.win === k); x.el.setAttribute("aria-label", NAME[k] + (said ? `。読みにくさ${x.val.textContent}${r.win === k ? "。丸が付いた" : ""}` : ""));
            }
            if (two.odd.extra.childElementCount !== n) put(two.odd.extra, TALE.more.slice(0, n).map((t) => h("p", t)));
            if (pads) { if (tools.parentNode !== two.odd.el) two.odd.extra.before(tools); minus.setAttribute("aria-disabled", String(!n)); plus.setAttribute("aria-disabled", String(n >= MAX)); } else tools.remove();
            return r;
          };
          const tell = (r) => {
            if (r.win === "odd") { ctx.done("pad"); ctx.result("おかしな所はそのままなのに、", h("b", "長いほう"), "が勝ちました。平均で薄まったからです。"); }
            else if (st.n) ctx.result(h("i", st.n + "文"), "足すと、おかしい話は", h("b", fmt.fixed(r.odd, 2)), "に下がりました。もっと足すと、どうなるでしょう。");
            else ctx.result();
          };
          const add = (d) => { const n = Math.min(MAX, Math.max(0, st.n + d)); if (ctx.at !== 2 || n === st.n) return; st.n = n; tell(paint({ who: 2, n, pads: true })); };
          const told = {
            swap() { ctx.result(...[["丸は、上に来た", h("b", "おかしい話"), "に付きました。"], ["予想どおり、上に来た", h("b", "おかしい話"), "に丸です。"], ["引き分けにはならず、上の", h("b", "おかしい話"), "に丸です。"]][ctx.guess("swap")], "中身ではなく、順番で決めています。"); },
            peak() { ctx.result(["勝てません。", "予想どおり、勝てません。", "引き分けにはならず、負けです。"][ctx.guess("peak")], "おかしい", h("b", "健太"), "の所は、文を足しても消えないからです。"); },
          };
          // 開いてすぐ、残りの読みを裏で済ませておく (1回が0.1秒ほど)
          M.slowly([[0, "odd"], ...Array.from({ length: MAX }, (_, i) => [[i + 1, "good"], [i + 1, "odd"]]).flat()], ([n, top]) => void J.read(n, top), { signal: ctx.signal });
          /** 2枚の紙を、動いて見えるように入れかえる */
          const swap = async (draw) => {
            const from = Object.values(two).map((x) => x.el.getBoundingClientRect().top); draw(); if (M.calm()) return;
            await Promise.all(Object.values(two).map((x, i) => x.el.animate([{ transform: `translateY(${from[i] - x.el.getBoundingClientRect().top}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" }).finished.catch(() => {})));
          };
          return {
            el,
            async to(i) {
              run++; for (const a of eye.getAnimations()) a.cancel();
              const g = ctx.card.key && ctx.guess(ctx.card.key);
              fig.hidden = i === 4; mini.parentNode.hidden = i !== 4;
              if (i === 0) { paint({ who: 1 }); reads(); }
              if (i === 1) { paint({ who: 1, top: g === undefined ? "good" : "odd" }); if (g !== undefined) told.swap(); }
              if (i === 2) tell(paint({ who: 2, n: st.n, pads: true }));
              if (i === 3) { paint({ who: 3, n: MAX, said: g !== undefined }); if (g !== undefined) told.peak(); }
            },
            async pick(k) {
              const me = ++run, gone = () => me !== run || ctx.signal.aborted;
              if (k === "swap") {
                await swap(() => paint({ who: 1, top: "odd", said: false })); if (gone()) return;
                await reads(); if (gone()) return;
                paint({ who: 1, top: "odd" }); if (!M.calm()) await M.sleep(450); if (!gone()) told.swap(); return;
              }
              await reads(true); if (gone()) return;
              paint({ who: 3, n: MAX }); if (!M.calm()) await M.sleep(450); if (!gone()) told.peak();
            },
          };
        },
        more: { title: "大きなモデルの審判と、水増し", html: `<p>ふつうは、採点の決まりをプロンプトで渡して、判定を書かせます。豆LLMは指示に従えないので、読みにくさ（次のトークンの外れぐあい）で代えました。図の話は、癖がはっきり出る組を選びました。名前と場所を替えた120組では、順番で丸が動いたのは51組、5文でだまされたのは26組でした。</p><p>2023年の研究では、言いかえて長くしただけの答えに、GPT-3.5とClaude-v1は23件中21件、GPT-4は2件でだまされました。順番で変わった判定と引き分けを除くと、GPT-4の判定の約85%は、人と同じでした。</p>` },
      },
      {
        id: "pick",
        title: "自分の条件で選ぶ",
        figure: "4つの条件の段と、下に残るモデルの札",
        cards: [
          { kind: "see", say: "架空の4つのモデルから選びます。小型は83点で、「90点以上」の段で止まりました。" },
          { kind: "guess", key: "left", say: "社内の質問に答える係を選びます。4つの段を全部通って、下に残るのはどれでしょう。", options: ["大型", "中型", "無料版"] },
          { kind: "touch", say: "1日1万通のメールの仕分けは、8割で足ります。条件を替えて、安い1つを残してください。", goals: [{ id: "fit", t: "安い1つを残す" }] },
          { kind: "touch", say: "中型は、あと2か月で使えなくなります。新しい札を押して、自分の問題集で測ってください。", goals: [{ id: "next", t: "3つ測って代わりを選ぶ" }] },
          { kind: "got", say: "点の高い順ではなく、<mark>自分の条件に合うもの</mark>を選びます。",
            sub: "使っているモデルにも、いつか[[deprecation|提供終了]]が来ます。",
            big: { as: "real", t: "Anthropicは、APIでの停止を60日以上前に予告します（2026年12月時点）。" },
            work: "条件と問題集は残します。条件ぎりぎりの点は、問題を足して確かめます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, BASE = [0, 0, 0, 0], ALL = [0, 1, 2, 3], SMALL = 2;
          st.cond ??= [...BASE]; st.tried ??= [];
          const fig = chute({ onCond: (i) => { if (ctx.at !== 2) return; st.cond[i] = 1 - st.cond[i]; sort(); }, onTry: (c) => { if (ctx.at !== 3 || NEXT[c].gone) return; st.last = c; if (!st.tried.includes(c)) st.tried.push(c); measure(); } });
          const mini = h("div.l-eval-fig", shafts()), el = F.scene("eval-pick", fig.el, mini);
          let run = 0;
          const day = (m) => { const y = Math.round(m.yen * 10000); return y >= 10000 ? fmt.int(y / 10000) + "万円" : fmt.int(y) + "円"; };
          /** メールの仕分け: いまの条件で残るものと、その1文 */
          const sort = () => {
            const left = OLD.filter((m) => stopAt(m, st.cond) === 4), names = left.map((m) => m.n);
            fig.set({ list: OLD, cond: st.cond, down: ALL, live: true });
            if (names.includes("無料版")) ctx.result(h("b", "無料版"), "は、メールの中身を学習に使われることがあります。契約の段は、外せません。");
            else if (!left.length) ctx.result("1つも残りません。8割で足りる仕事に、きびしすぎる条件はどれでしょう。");
            else if (left.length > 1) ctx.result("2つ残りました。1日に、中型は", h("b", "1万円"), "、小型は", h("b", "1,000円"), "です。1つに絞ってください。");
            else if (left[0] === OLD[SMALL]) { ctx.done("fit"); ctx.result(h("b", "小型"), "が残りました。1日", h("b", day(left[0])), "です。大型なら6万円かかります。"); }
            else if (st.cond.every((v, i) => v === BASE[i])) ctx.result();
            else ctx.result(h("b", left[0].n), "だと、1万通で", h("b", "1日" + day(left[0])), "かかります。8割で足りる仕事です。");
          };
          /** 新しい候補: 測った札だけを、段に通す */
          const measure = () => {
            fig.set({ list: NEXT, cond: BASE, down: st.tried, tries: true });
            const n = st.tried.length, all = n === 3, m = NEXT[st.last];
            ctx.count("next", `${n}/3`);
            if (!n) return ctx.result();
            if (all) { ctx.done("next"); ctx.result("代わりは", h("b", "新小型"), "です。発表の点は、3つの中でいちばん低いものでした。"); return; }
            ctx.result(...({ 新大型: [h("b", "96点"), "を取りましたが、返事に", h("b", "6秒"), "かかります。"], 新中型: ["発表は95点でも、自分の問題集では", h("b", "87点"), "でした。"], 新小型: [h("b", "91点"), "で、4つの段を全部通りました。"] })[m.n], "残りも測ってください。");
          };
          const told = () => ctx.result(...[["大型は、返事に", h("b", "8秒"), "かかって止まりました。残ったのは、91点の中型です。"], ["予想どおり、中型です。点の高い大型は", h("b", "速さ"), "で、無料版は", h("b", "契約"), "で止まりました。"], ["無料版は、", h("b", "契約"), "の段で止まりました。残ったのは、91点の中型です。"]][ctx.guess("left")]);
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++run;
              fig.el.hidden = i === 4; mini.hidden = i !== 4;
              if (i === 0) {
                if (from === undefined && !M.calm()) { fig.set({ list: OLD, cond: BASE, down: [] }); await M.sleep(350); if (me !== run || ctx.signal.aborted) return; }
                fig.set({ list: OLD, cond: BASE, down: [SMALL] });
              }
              if (i === 1) { const said = ctx.guess("left") !== undefined; fig.set({ list: OLD, cond: BASE, down: said ? ALL : [SMALL] }); if (said) told(); }
              if (i === 2) sort();
              if (i === 3) measure();
            },
            async pick() {
              const me = ++run;
              fig.set({ list: OLD, cond: BASE, down: [SMALL, 0, 1, 3] }); if (!M.calm()) await M.sleep(1250);
              if (me === run && !ctx.signal.aborted) told();
            },
          };
        },
        more: { title: "予告から停止までと、契約の違い", html: `<p>AnthropicのClaude Sonnet 4.5は、2026年9月30日に予告があり、Claude APIでは11月30日に停止しました。停止したあとの依頼は、失敗します。「非推奨」は、まだ使えるが停止の日が決まった段階です。アプリでは、14日前の予告で選べなくなった例もあります（2026年10月のHaiku 4.5）。</p><p>契約も違います。Anthropicの場合、APIと仕事向けの契約では、初期設定なら入力と出力を学習に使いません。個人向けは、設定で選びます（2026年12月時点。例外は[[no:care]]）。</p>` },
      },
    ],
    quiz: [
      { id: "twenty", q: "2つのモデルに、20問の試験を1回ずつ解かせました。この点から、何が言えますか。", fig: () => sheets(), options: [
        { t: "どちらが上か言えない", ok: true, why: "5点の差は、1問の違いです。問題を増やして比べます。" },
        { t: "Aのほうが上だと言える", why: "20問では、同じ豆LLMの点も、80点から100点までぶれました。" },
        { t: "2つの力は同じだと言える", why: "差がないことも、20問では言えません。問題を増やすと、差が見えることがあります。" },
      ] },
      { id: "make", type: "sort", q: "自分の問題集の作り方です。よいものと、直したいものに分けてください。", bins: ["よい", "直したい"], items: [
        { t: "失敗した依頼も、できた依頼も入れる", bin: 0, why: "失敗した依頼だけで比べると、いまのモデルが損をします。" },
        { t: "とても難しい問題だけを集める", bin: 1, why: "難しすぎると、どのモデルも間違えて、差が縮みます。" },
        { t: "公開の問題集をそのまま使う", bin: 1, why: "データの汚染で、点だけが上がっていることがあります。" },
      ] },
      { id: "habit", q: "LLMに、同じ2つの話を上下を替えて採点させました。丸が付くのは、どんな話ですか。", fig: () => twice(), options: [
        { t: "上にある話", why: "左の図では、下にある話に丸が付いています。" },
        { t: "長い話", ok: true, why: "上でも下でも、長いほうに丸が付きました。おかしい話なのに、勝っています。" },
        { t: "筋の通る話", why: "丸が付いたのは、2つとも、おかしい話のほうです。" },
      ] },
      { id: "choose", type: "tap", layout: "col", q: "社外秘の契約書を、週に50件読ませます。97点以上が要り、速さと費用は問いません。どれを選びますか。", note: "1つを押してください。点は、自分の問題集の点です。", parts: [
        { name: "A 98点", fig: () => offer("A", ["98点", "20秒", "9円", "学習に使わない"]), ok: true, why: "遅くて高くても、この仕事の条件は全部満たします。" },
        { name: "B 99点", fig: () => offer("B", ["99点", "3秒", "0円", "学習に使う"]), why: "点はいちばん高いのですが、社外秘の文書を学習に使われる契約です。" },
        { name: "C 93点", fig: () => offer("C", ["93点", "1秒", "0.1円", "学習に使わない"]), why: "速くて安くても、必要な97点に届きません。" },
      ] },
    ],
    explain: {
      prompt: "上司が「公開の試験で1位のモデルに替えよう」と言っています。替える前に確かめることを、3文くらいで説明してください。",
      points: ["問題が少ないと点はぶれ、学習データに混ざると点だけが上がる", "自分の仕事の問題集を、いまのモデルと新しいモデルの両方に解かせる", "速さ、費用、契約、いつまで使えるかも、条件に入れて選ぶ"],
      model: "公開の試験の点は、問題が少なければぶれますし、問題が学習データに混ざっていれば高く出ます。まず、仕事で失敗した依頼とできた依頼の問題集を、いまのモデルと新しいモデルの両方に解かせて比べます。そのうえで、速さ、費用、入力を学習に使わない契約か、いつまで使えるかを見て、条件に合うほうを選びます。",
    },
    sources: [
      { t: "Anthropic, A statistical approach to model evaluations（評価の誤差と、同じ問題での比べ方）", u: "https://www.anthropic.com/research/statistical-approach-to-model-evals" },
      { t: "Anthropic, Demystifying evals for AI agents（20〜50問から始める。2026年1月）", u: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents" },
      { t: "Zhang ほか, A Careful Examination of LLM Performance on Grade School Arithmetic（GSM1k。2024年）", u: "https://arxiv.org/abs/2405.00332" },
      { t: "OpenAI, Why we no longer evaluate SWE-bench Verified（2026年2月）", u: "https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/" },
      { t: "Zheng ほか, Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena（2023年）", u: "https://arxiv.org/abs/2306.05685" },
      { t: "Anthropic, モデルの選び方", u: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model" },
      { t: "Anthropic, モデルの提供終了の予定と予告", u: "https://platform.claude.com/docs/en/about-claude/model-deprecations" },
      { t: "Anthropic, 規約の一覧とよくある質問（個人向けと仕事向けの別、学習への利用）", u: "https://www.anthropic.com/legal" },
    ],
  });
})((globalThis.Mame ??= {}));
