/* 7章 考えてから答える (第2版)
   どの節も、足し算だけを学んだ小さな本物のモデル (calc) が、その場で計算した値を描く。出典のある値は、4節の製品の図だけ。
   1節 1マス1トークンのマス目と、桁ごとの折れ線 / 2節 筆算 / 3節 答案と票と、30問のマス / 4節 30本の棒と、動く境目 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;

  M.css("reason", `
.l-reason-ask { display: flex; align-items: baseline; gap: 10px; font: 700 var(--fs-lead)/1.3 var(--mono); color: var(--ai); }
.l-reason-ask span { flex: none; }
.l-reason-ask small { margin-left: auto; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-reason-sign { flex: none; display: block; width: 26px; height: 26px; }
.l-reason-sign .maru { display: block; width: 26px; height: 26px; }

/* 1節 マス目と、桁ごとの折れ線 */
.l-reason-track { padding: 3px 9px 9px; border: 1.4px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); }
.l-reason-track-head { display: flex; align-items: center; gap: 8px; min-height: 28px; font: 600 var(--fs-note)/1.3 var(--head); }
.l-reason-track-head::before { content: ""; width: 24px; height: 16px; background: radial-gradient(circle, var(--sheet) 0 3.4px, var(--pencil2) 4px 7px, transparent 7.6px), linear-gradient(var(--pencil2) 0 0) center / 100% 5px no-repeat; } /* 下のグラフの、点と線の見本 */
.l-reason-track.shu .l-reason-track-head::before { background: radial-gradient(circle, var(--shu) 0 5px, transparent 5.6px), linear-gradient(var(--shu) 0 0) center / 100% 2.6px no-repeat; }
.l-reason-track-head b { font-weight: 600; }
.l-reason-track-head small { margin-left: auto; font: 400 var(--fs-tick)/1.3 var(--mono); }
.l-reason-cells { display: grid; grid-template-columns: repeat(18, minmax(0, 1fr)); padding: 0 1px 1px 0; }
.l-reason-cells i { position: relative; display: grid; place-items: center; aspect-ratio: 1; margin: 0 -1px -1px 0; border: 1px solid var(--line); font: 600 var(--fs-tick)/1 var(--mono); color: var(--ink); }
.l-reason-cells i.on { z-index: 1; border-color: var(--shu); background: var(--shu-wash); }
.l-reason-cells i.ans { z-index: 2; background: var(--shu); color: var(--sheet); font-weight: 700; }
.f-reason-two.big .l-reason-cells { grid-template-columns: repeat(9, minmax(0, 1fr)); }
.f-reason-two.big .l-reason-cells i { font-size: var(--fs-lead); }
.f-reason-two.big .l-reason-cells i:nth-child(n+28), .f-reason-two.big .l-reason-track:not(.shu) i:nth-child(n+10) { display: none; }
.l-reason-graph { position: relative; height: 146px; }
.l-reason-graph > .f-cap { position: absolute; left: 0; top: -3px; font-size: var(--fs-tick); }
.l-reason-band { position: absolute; top: 0; bottom: 0; left: calc(var(--k) * 20%); width: 20%; border-radius: var(--wob-s); background: var(--ai-wash); }
.l-reason-lines { position: absolute; inset: 43px 0 38px; pointer-events: none; }
.l-reason-lines::before { content: ""; position: absolute; inset: 0; border: solid var(--pencil2); border-width: 0 0 1.6px; }
.l-reason-lines svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.l-reason-lines path { fill: none; stroke: var(--shu); stroke-width: 2.6; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-reason-lines path.lo { stroke: var(--pencil2); stroke-width: 6; }
.l-reason-gain { position: absolute; inset: 0; background: var(--hatch-shu); opacity: .55; }
.l-reason-digits { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.l-reason-digit { position: relative; min-width: 0; padding: 0; border: 0; border-radius: var(--wob-s); background: none; color: var(--ink); }
.l-reason-digit .name { position: absolute; left: 6px; right: 6px; bottom: 0; display: grid; place-items: center; height: 30px; border: 1.4px solid transparent; border-radius: var(--wob-s); font: 600 var(--fs-note)/1 var(--head); }
.l-reason-digit:not(:disabled) { cursor: pointer; }
.l-reason-digit:not(:disabled) .name { border-color: var(--ai); background: var(--sheet); color: var(--ai); }
.l-reason-digit:not(:disabled):hover .name { background: var(--ai-wash); }
.l-reason-digit[aria-pressed=true] .name { border-color: var(--pencil2); background: var(--sheet); }
.l-reason-digit:not(:disabled)[aria-pressed=true] .name { border-color: var(--ai); background: var(--ai); color: var(--on-ai); }
.l-reason-digit:not(:disabled)[aria-pressed=true]:hover .name { background: color-mix(in srgb, var(--ai) 86%, var(--ink)); }
.l-reason-digit b { position: absolute; left: 50%; bottom: calc(38px + (100% - 81px) * var(--v)); width: 12px; height: 12px; margin: 0 0 -6px -6px; border-radius: 50%; background: var(--shu); font: 700 var(--fs-tick)/1 var(--mono); color: var(--shu-ink); }
.l-reason-digit b.lo { width: 18px; height: 18px; margin: 0 0 -9px -9px; background: var(--sheet); border: 3.5px solid var(--pencil2); color: var(--ink); }
.l-reason-digit b em { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); padding: 0 2px; background: var(--sheet); font-style: normal; white-space: nowrap; }
.l-reason-digit b.lo em { bottom: 17px; }
.l-reason-digit b.lo.under em { bottom: auto; top: 15px; }
.l-reason-digit b.drop { animation: l-reason-drop .5s var(--ease); }
.l-reason-digit .f-tk.blank { position: absolute; left: 50%; top: 46px; min-width: 34px; margin-left: -17px; }
@keyframes l-reason-drop { from { transform: translateY(-46px); opacity: 0; } }
.l-reason-group { display: grid; gap: 1px; }
.l-reason-group > p { font: 600 var(--fs-note)/1.4 var(--head); }
.l-reason-strip { display: grid; grid-template-columns: 80px minmax(0, 1fr); align-items: center; gap: 6px; min-height: 28px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-reason-run { display: flex; align-items: center; min-width: 0; }
.l-reason-run i { box-sizing: border-box; flex: 0 0 calc((100% - 66px) / 39 + 1px); height: 16px; margin-right: -1px; border: 1px solid var(--shu); background: var(--shu-wash); }
.l-reason-run i.ans { background: var(--shu); }
.l-reason-run .maru { flex: none; width: 24px; height: 24px; margin: 0 4px 0 7px; }
.l-reason-run small { font: 400 var(--fs-tick)/1 var(--mono); }

/* 2節 筆算 */
.l-reason-line { min-height: 32px; padding: 5px 8px; border: 1.4px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); font: 400 var(--fs-tick)/1.5 var(--mono); }
.l-reason-line i { font-style: normal; font-weight: 700; padding: 1px 3px; border-radius: 3px; background: var(--ai); color: var(--on-ai); }
.l-reason-line span { border-bottom: 2px solid var(--shu); }
.l-reason-line.typing::after { content: ""; display: inline-block; width: 7px; height: 15px; margin-left: 2px; background: var(--shu); vertical-align: -2px; }
.l-reason-sum { --w: min(74px, (100cqw - 36px) / var(--n)); position: relative; display: grid; grid-template-columns: 36px repeat(var(--n), var(--w)); justify-content: center; }
.l-reason-side, .l-reason-place { position: relative; display: grid; grid-template-rows: 20px 28px 28px 32px 50px 16px 34px; justify-items: center; align-items: center; min-width: 0; }
.l-reason-side { justify-items: start; font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ink2); }
.l-reason-side b { grid-row: 3; font: 700 var(--fs-lead)/1 var(--mono); color: var(--ai); }
.l-reason-side small { grid-row: 5; font: inherit; }
.l-reason-side .l-reason-sign { grid-row: 7; }
.l-reason-place > small { font: 600 var(--fs-tick)/1 var(--head); color: var(--ink2); }
.l-reason-place > i { font: 700 var(--fs-lead)/1 var(--mono); color: var(--ai); }
.l-reason-sum::after { content: ""; position: absolute; left: 0; right: 0; top: 78px; border-top: 1.8px solid var(--pencil); }
.l-reason-up { display: grid; place-items: center; width: 34px; height: 24px; border: 1.4px dashed var(--line); border-radius: var(--wob-s); font: 700 var(--fs-note)/1 var(--mono); color: transparent; }
.l-reason-up.on { border: 1.6px solid var(--shu); background: var(--sheet); color: var(--ink); }
.l-reason-up.hot { background: var(--shu); color: var(--sheet); }
.l-reason-up.gone { border: 1.8px dashed var(--shu); }
.l-reason-box { display: grid; place-items: center; width: 54px; height: 46px; padding: 0; border: 1.6px solid var(--shu); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); font: 700 var(--fs-lead)/1 var(--mono); }
button.l-reason-box { cursor: pointer; border: 2px solid var(--ai); color: var(--ai); }
button.l-reason-box:hover { background: var(--ai-wash); }
.l-reason-box.now { border: 2px solid var(--ai); color: var(--ai); }
button.l-reason-box[aria-pressed=true], .l-reason-box.now { box-shadow: 0 0 0 3px var(--ai-wash), 0 0 0 4.6px var(--ai); }
.l-reason-box.hot, button.l-reason-box.hot { border-color: var(--shu); background: var(--shu); color: var(--sheet); }
.l-reason-box.mine, button.l-reason-box.mine { border-color: var(--ai); background: var(--ai); color: var(--on-ai); }
.l-reason-box.yet { border: 1.8px dashed var(--shu); }
.l-reason-out { min-width: 26px; padding: 4px 5px; border-radius: 4px; font: 700 var(--fs-lead)/1.1 var(--mono); text-align: center; }
.l-reason-out.hot { background: var(--shu); color: var(--sheet); }
.l-reason-arc { position: absolute; left: -27px; top: 78px; width: 44px; height: 50px; pointer-events: none; opacity: 0; }
.l-reason-arc.on { opacity: 1; }
.l-reason-arc.hot path, .l-reason-place .f-arrow.hot path { stroke: var(--shu); stroke-width: 2.8; }
.l-reason-sum.mini .l-reason-side, .l-reason-sum.mini .l-reason-place { grid-template-rows: 32px 50px 16px 34px; }
.l-reason-sum.mini .l-reason-side small { grid-row: 2; }
.l-reason-sum.mini .l-reason-side .l-reason-sign { grid-row: 4; }
.l-reason-sum.mini .l-reason-arc { top: 2px; }
.l-reason-sum.mini::after { display: none; }
/* 見る・予想するのカードでは、つまみがない分、筆算を大きく描く */
@media (min-height: 651px), (min-width: 700px) { @container stage (max-width: 479px) {
  .f-reason-read.big .l-reason-line { padding: 6px 10px; font-size: var(--fs-body); }
  .f-reason-read.big .l-reason-sum { --w: 96px; }
  .f-reason-read.big .l-reason-side, .f-reason-read.big .l-reason-place { grid-template-rows: 22px 34px 34px 38px 58px 18px 40px; }
  .f-reason-read.big .l-reason-sum::after { top: 91px; }
  .f-reason-read.big .l-reason-box { width: 66px; height: 54px; }
  .f-reason-read.big .l-reason-arc { left: -33px; top: 93px; width: 56px; height: 58px; }
} }

/* 確認テストの筆算。4列が、必ず1行に並ぶ */
.q-part:has(.l-reason-q) { flex: 1 1 0; min-width: 0; max-width: 104px; padding-inline: 4px; }
.q-part.picked:has(.l-reason-q) { z-index: 1; }
.l-reason-q { display: grid; justify-items: center; gap: 4px; padding-top: 10px; font: 700 var(--fs-lead)/1.2 var(--mono); color: var(--ai); }
.l-reason-q small { font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ink2); }
.l-reason-q i { padding: 0 9px 4px; border-bottom: 1.8px solid var(--pencil); font-style: normal; }
.l-reason-q .l-reason-box { width: 48px; }

/* 3節 答案と票 */
.l-reason-paper { position: relative; padding: 5px 40px 7px 10px; border: 1.4px solid var(--shu); border-radius: var(--wob); background: var(--sheet); }
.l-reason-paper .l-reason-ask u { text-decoration: underline 2.4px var(--pencil); text-underline-offset: 4px; }
.l-reason-paper > p + p { min-height: 50px; padding-top: 2px; font: 400 var(--fs-tick)/1.7 var(--mono); }
.l-reason-paper p span { display: inline-block; }
.l-reason-paper p b { padding: 1px 4px; border-radius: 3px; background: var(--shu); color: var(--sheet); font-weight: 700; }
.l-reason-paper > .l-reason-sign { position: absolute; right: 7px; top: 50%; margin-top: -13px; }
.l-reason-miss { position: relative; font-weight: 700; }
.l-reason-miss svg { position: absolute; inset: -2px -6px; width: calc(100% + 12px); height: calc(100% + 4px); overflow: visible; pointer-events: none; }
.l-reason-miss path { fill: none; stroke: var(--pencil); stroke-width: 2; vector-effect: non-scaling-stroke; }
.l-reason-thread { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.l-reason-votes { display: grid; align-content: start; min-height: 130px; }
.f-reason-vote.big .l-reason-paper { padding: 9px 62px 12px 14px; }
.f-reason-vote.big .l-reason-paper > p + p { padding-top: 6px; font-size: var(--fs-lead); line-height: 1.5; }
.f-reason-vote.big .l-reason-paper > p + p > span:not(:last-of-type) { display: block; width: fit-content; }
.f-reason-vote.big .l-reason-votes { min-height: 0; }
.f-reason-vote.big .l-reason-paper .l-reason-sign, .f-reason-vote.big .l-reason-paper .maru { width: 38px; height: 38px; }
.f-reason-vote.big .l-reason-paper .l-reason-sign { right: 12px; margin-top: -19px; }
.l-reason-vote { display: grid; grid-template-columns: 62px minmax(0, 1fr) 42px 24px; align-items: center; gap: 4px; height: 26px; border-bottom: 1px solid var(--line); background: var(--sheet); font: 400 var(--fs-note)/1 var(--mono); }
.l-reason-vote > span { display: flex; gap: 2px; }
.l-reason-vote > span i { width: 12px; height: 17px; border: 1.3px solid var(--shu); border-radius: 1px 4px 1px 1px; background: var(--sheet); }
.l-reason-vote > span i.new { animation: l-reason-drop .3s var(--ease); }
.l-reason-vote.top { font-weight: 700; }
.l-reason-vote.top > span i { background: var(--shu); }
.l-reason-vote.rest { opacity: .6; } /* まだ解かせていない回 */
.l-reason-vote.rest > span { grid-column: 2 / -1; }
.l-reason-vote.rest > span i { border: 1.3px dashed var(--shu); }
.l-reason-vote small { font: inherit; font-size: var(--fs-tick); text-align: right; }
.l-reason-vote .maru { width: 22px; height: 22px; }
.l-reason-trend { position: relative; height: 108px; margin: 22px 13px 0; border-bottom: 1.6px solid var(--pencil2); }
.l-reason-trend svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.l-reason-trend path { fill: none; stroke: var(--shu); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.l-reason-trend path.top { stroke: var(--line); stroke-width: 1.4; stroke-dasharray: 4 4; }
.l-reason-trend b { position: absolute; width: 13px; height: 13px; margin: 0 0 -6.5px -6.5px; border-radius: 50%; background: var(--shu); }
.l-reason-trend b em { position: absolute; right: -8px; top: 17px; padding: 0 3px; background: var(--sheet); font: 700 var(--fs-note)/1.2 var(--mono); color: var(--shu-ink); font-style: normal; white-space: nowrap; }
.l-reason-trend b.left em { right: auto; left: -8px; top: auto; bottom: 16px; }
.l-reason-trend > .f-cap { position: absolute; left: -13px; top: -24px; font-size: var(--fs-tick); }
.l-reason-trend > small { position: absolute; left: -13px; font: 400 var(--fs-tick)/1 var(--mono); color: var(--ink2); }
.l-reason-trend > small:nth-of-type(1) { top: 4px; }
.l-reason-trend > small:nth-of-type(2) { bottom: 0; }
.l-reason-pair { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.l-reason-pair > div { display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; align-content: start; min-width: 0; padding: 5px 5px 9px; border: 1.4px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); }
.l-reason-pair p { justify-self: center; font: 600 var(--fs-tick)/1.4 var(--head); white-space: nowrap; }
.l-reason-pair .l-reason-sign { justify-self: center; }
.l-reason-pair .l-reason-rest { display: flex; flex-wrap: wrap; gap: 4px; }
.l-reason-pair .l-reason-heap { display: flex; flex-wrap: wrap; gap: 2px; align-content: start; }
.l-reason-pair .l-reason-heap i { width: 12px; height: 17px; border: 1.3px solid var(--shu); border-radius: 1px 4px 1px 1px; background: var(--sheet); }
.l-reason-pair .l-reason-heap.top i { background: var(--shu); }

/* 4節 30本の棒と、動く境目 */
.l-reason-head { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 16px; }
.l-reason-score { display: grid; justify-items: center; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); white-space: nowrap; }
.l-reason-score b { font: 700 var(--fs-title)/1.15 var(--mono); color: var(--shu-ink); }
.l-reason-score b small { font: 400 var(--fs-tick)/1 var(--mono); color: var(--ink2); }
.l-reason-field { --u: 2.15px; position: relative; display: grid; grid-template-columns: repeat(30, minmax(0, 1fr)); align-items: end; height: calc(54 * var(--u) + 20px); padding: 0 13px; }
.l-reason-pillar { position: relative; display: grid; justify-items: center; align-content: end; min-width: 0; height: 100%; }
.l-reason-pillar i { width: calc(100% - 2px); border: 1px solid var(--shu); border-bottom: 0; transition: height .35s var(--ease); }
.l-reason-pillar i.t { height: calc(var(--t) * var(--u)); background: var(--hatch-shu), var(--sheet); }
.l-reason-pillar i.no { height: 0; border-width: 0; }
.l-reason-pillar i.a { height: calc(var(--a) * var(--u)); background: var(--shu); }
.l-reason-pillar.ng i { border-color: var(--pencil2); } /* 間違えた問いは灰。4章の「64問の並び」と同じ */
.l-reason-pillar.ng i.t { background: var(--hatch-ink), var(--sheet); }
.l-reason-pillar.ng i.a { background: var(--pencil2); }
/* 1枚目は、答えの確率を点の高さで見せる。棒 (書いた量) は、2枚目から立てる */
.f-reason-when[data-at="0"] .l-reason-pillar i { height: 0; border-width: 0; }
.f-reason-when[data-at="0"] .l-reason-pillar:not(.yet)::before { content: ""; position: absolute; left: calc(50% - .7px); bottom: 20px; height: calc((100% - 28px) * var(--p)); border-left: 1.4px solid var(--line); }
.f-reason-when[data-at="0"] .l-reason-pillar:not(.yet)::after { content: ""; position: absolute; left: calc(50% - 4.5px); bottom: calc(15.5px + (100% - 28px) * var(--p)); width: 9px; height: 9px; border-radius: 50%; background: var(--shu); }
.f-reason-when[data-at="0"] .l-reason-pillar.ng::after { background: var(--pencil2); }
.l-reason-full, .l-reason-tall { display: none; position: absolute; left: 13px; font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.f-reason-when[data-at="0"] .l-reason-full { display: block; right: 13px; top: 8px; border-top: 1.4px dashed var(--pencil2); }
.f-reason-when[data-at="1"].low .l-reason-tall { display: flex; align-items: center; gap: 5px; bottom: calc(26px + 7 * var(--u)); font-size: var(--fs-note); color: var(--ink); }
.l-reason-field > .f-tk.blank { display: none; position: absolute; left: 50%; top: 24%; translate: -50% 0; }
.f-reason-when[data-at="1"].low .l-reason-field > .f-tk.blank { display: grid; }
.l-reason-tall svg { width: 11px; height: 26px; fill: none; stroke: var(--ink); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.l-reason-pillar span { display: grid; place-items: center; width: 100%; height: 20px; border-top: 1.6px solid var(--pencil2); }
.l-reason-pillar .maru { width: 11px; height: 11px; }
.l-reason-pillar .maru path { stroke-width: 9; }
.l-reason-edge { position: absolute; top: 0; bottom: 0; left: calc(13px + (100% - 26px) * var(--k) / 30); width: 0; border-left: 2.6px solid var(--ai); transform: translateX(-1.3px); }
.l-reason-axis { display: flex; justify-content: space-between; margin-top: -6px; padding: 0 6px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.f-reason-when.big .l-reason-field { --u: 3.4px; }
.f-reason-when[data-at="0"] .f-stack, .f-reason-when[data-at="2"] .f-stack-key span:not(:last-child) { display: none; }
.f-reason-when[data-at="2"] .f-stack-key { padding-left: calc(var(--limit) * 100% - 1px); }
.f-reason-when.mini .l-reason-field { --u: 1.5px; }
.l-reason-levels { --h: 108px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0 10px; justify-items: center; }
.l-reason-levels > .f-cap { grid-column: 1 / -1; justify-self: stretch; display: flex; justify-content: space-between; font-size: var(--fs-tick); }
.l-reason-lev { display: grid; align-content: end; justify-items: center; width: 100%; height: calc(var(--h) + 24px); border-bottom: 1.6px solid var(--pencil2); font: 700 var(--fs-tick)/1.5 var(--mono); }
.l-reason-lev i { width: 78%; height: calc(var(--v) * var(--h)); border: 1.4px solid var(--pencil2); border-bottom: 0; background: var(--hatch-ink), var(--sheet); transition: height .6s var(--ease); }
.l-reason-lev.on i { background: var(--pencil2); }
.l-reason-lev.ask { align-content: center; }
.l-reason-levels > b { padding: 4px 0 8px; font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-reason-levels > small { padding-top: 3px; font: 700 var(--fs-tick)/1.4 var(--mono); }
.l-reason-dots { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 1.5px; width: 100%; max-width: 76px; padding-top: 3px; }
.l-reason-dots i { aspect-ratio: 1; border-radius: 50%; background: var(--shu); }
.l-reason-dots i.no { border: 1.3px solid var(--pencil2); background: none; }

/* 1枚目は押す物がないので、狭い画面では紙が空く。画面の高さに合わせて、図を縦に伸ばす (--g は、足す高さ。広い画面では、紙が図に合う) */
@media (max-width: 699px) {
  .f-reason-read.top, .f-reason-vote.top, .f-reason-when[data-at="0"] { --g: clamp(0px, 100svh - 572px, 170px); }
  .f-reason-read.top .l-reason-line { padding: calc(6px + .07 * var(--g)) 10px; font-size: var(--fs-body); }
  .f-reason-read.top .l-reason-sum { --w: min(102px, (100cqw - 37px) / 3); }
  .f-reason-read.top .l-reason-side, .f-reason-read.top .l-reason-place { grid-template-rows: calc(22px + .04 * var(--g)) calc(34px + .13 * var(--g)) calc(34px + .13 * var(--g)) calc(38px + .16 * var(--g)) calc(58px + .3 * var(--g)) calc(18px + .06 * var(--g)) calc(40px + .14 * var(--g)); }
  .f-reason-read.top .l-reason-sum::after { top: calc(91px + .3 * var(--g)); }
  .f-reason-read.top :is(.l-reason-place > i, .l-reason-side > b, .l-reason-box, .l-reason-out) { font-size: var(--fs-title); }
  .f-reason-read.top .l-reason-up { width: 44px; height: 30px; font-size: var(--fs-lead); }
  .f-reason-read.top .l-reason-box { width: 72px; height: calc(54px + .3 * var(--g)); }
  .f-reason-read.top .l-reason-arc { left: -32px; top: calc(93px + .3 * var(--g)); width: 56px; height: calc(58px + .16 * var(--g)); }
  .f-reason-when[data-at="0"] .l-reason-field { height: calc(204px + var(--g)); }
}
@media (min-width: 350px) and (max-width: 699px) {
  .f-reason-vote.top .l-reason-ask, .f-reason-vote.top .l-reason-paper > p + p { font-size: var(--fs-title); }
  .f-reason-vote.top .l-reason-paper > p + p { line-height: calc(34px + .2 * var(--g)); }
  .f-reason-vote.top .l-reason-vote { height: 32px; }
}
/* 背の低い携帯の画面では、図を少し低くして、いちばん下の名前まで見せる */
@media (max-width: 699px) and (max-height: 650px) {
  .l-reason-graph { height: 134px; }
  .f-reason-vote.big:not(.top) .l-reason-paper > p + p { line-height: 1.35; }
  .l-reason-levels { --h: 84px; }
}
/* 図とカードが左右に並ぶ画面では、まとめの図も大きく */
@media (min-width: 700px) {
  .l-reason-group { gap: 5px; }
  .l-reason-strip { min-height: 40px; }
  .l-reason-run i { height: 24px; }
  .l-reason-pair .l-reason-heap i { width: 17px; height: 24px; }
  .f-reason-when.mini .l-reason-field { --u: 3px; }
}
@container stage (min-width: 480px) {
  .l-reason-cells i { font-size: var(--fs-note); }
  .l-reason-graph { height: 220px; }
  .l-reason-line { font-size: var(--fs-body); }
  .l-reason-sum { --w: 104px; }
  .l-reason-side, .l-reason-place { grid-template-rows: 24px 36px 36px 40px 62px 20px 42px; }
  .l-reason-sum::after { top: 98px; }
  .l-reason-box { width: 70px; height: 56px; }
  .l-reason-arc { left: -36px; top: 100px; width: 60px; height: 62px; }
  .l-reason-sum.mini .l-reason-side, .l-reason-sum.mini .l-reason-place { grid-template-rows: 40px 62px 20px 42px; }
  .l-reason-sum.mini .l-reason-arc { top: 4px; }
  .l-reason-vote > span i { width: 15px; height: 19px; }
  .l-reason-votes { min-height: 150px; }
  .l-reason-vote { height: 30px; grid-template-columns: 76px minmax(0, 1fr) 48px 26px; }
  .l-reason-field, .f-reason-when.big .l-reason-field { --u: 4.4px; }
  .f-reason-when.mini .l-reason-field { --u: 4.4px; }
  .l-reason-levels { --h: 150px; }
  .l-reason-dots { max-width: 104px; gap: 2px; }
  .l-reason-trend { height: 150px; }
  .l-reason-pillar .maru { width: 15px; height: 15px; }
}
@media (prefers-reduced-motion: reduce) { .l-reason-digit b.drop, .l-reason-vote > span i.new { animation: none; } .l-reason-pillar i, .l-reason-lev i { transition: none; } }
`);

  /** 重い計算の結果。章を行き来しても、やり直しても、計算し直さない */
  const GRADE = new Map(), VOTES = new Map(), QUIZ30 = [];
  /** from から n まで、per ミリ秒に1つずつ進めて描く。描くのが遅い端末では、間を飛ばして、時間どおりに終える。途中で止められたら false */
  const play = async (from, n, per, draw, alive) => {
    const start = performance.now();
    for (let k = M.calm() ? n : from; ; k = Math.min(n, Math.max(k + 1, from + Math.floor((performance.now() - start) / per)))) {
      draw(k);
      if (k >= n) return true;
      await M.sleep(per);
      if (!alive()) return false;
    }
  };
  const plus = (row) => row.exp.split("+").length > 2; // くり上がりの「+1」が付いた式か
  /** モデルが書いた文字を、位ごとの式と、最後の答えに切り分ける */
  const parse = (text) => { const [mid, end] = text.split("→"); return { text, rows: mid.split("、").filter(Boolean).map((x) => { const [exp, v = ""] = x.split("="); return { exp, v }; }), end: (end || "").replace("。", "") }; };

  /** 1問を、くじで何度も解かせる。前と同じ字を書いているあいだは、計算ずみの確率を使い回す。
      1回ずつ別々に解かせたときと同じ答案になり、計算は約10分の1で済む。生成器なので、M.slowly の中で使える */
  const cast = function* (model, [a, b], { seed, times }) {
    const C = M.calc, head = [0, ...C.encode(C.ask(a, b, true))], cache = model.newCache(), known = new Map(), dice = M.rng(seed), out = [];
    let held = []; // いま cache に入っているトークン
    while (out.length < times) {
      const ids = [...head];
      for (let id; ids.length < model.cfg.ctx; ids.push(id)) {
        const key = ids.join();
        if (!known.has(key)) {
          let c = 0, logits;
          while (c < ids.length - 1 && held[c] === ids[c]) c++; // 前の答案と同じ所までは、読み直さない
          for (cache.n = c; c < ids.length; c++) logits = model.step(cache, ids[c], { quiet: c < ids.length - 1 });
          held = [...ids];
          known.set(key, M.filter(M.softmax(logits)));
          yield;
        }
        id = M.draw(known.get(key), dice());
        if (id === 1) break;
      }
      const text = ids.slice(head.length).map((id) => C.vocab[id]).join(""), end = text.match(/→(\d+)。$/);
      out.push({ text, answer: end ? +end[1] : null });
    }
    return out;
  };

  const WIDE = 18; // マス目の1段に並ぶマスの数
  /** 答えの数字のマスか。答えは「→」のあと (「→」がなければ、はじめから) */
  const isAnswer = (text, i) => i > text.indexOf("→") && /\d/.test(text[i]);
  /** マス目の段。1マスが1トークンで、書くたびに1回計算する。答えの数字は、べた塗り */
  const track = ({ name, tone = "", rows = 1 }) => {
    const cell = Array.from({ length: rows * WIDE }, () => h("i")), count = h("small"), sign = h("span.l-reason-sign");
    const el = h("div.l-reason-track", { class: tone || null, role: "img" }, h("p.l-reason-track-head", h("b", name), count, sign), h("div.l-reason-cells", cell));
    return { el, set(text, n = text.length, ok = null) {
      cell.forEach((e, i) => { const on = i < n && i < text.length; e.textContent = on ? text[i] : ""; e.className = on ? (isAnswer(text, i) ? "on ans" : "on") : ""; });
      n = Math.min(n, text.length);
      count.textContent = n ? `計算 ${n}回` : "";
      put(sign, ok != null && M.maru(ok));
      el.setAttribute("aria-label", `${name}：${n ? text.slice(0, n) + ` 計算${n}回` : "まだ書いていない"}${ok == null ? "" : ok ? "。正解" : "。間違い"}`);
    } };
  };

  /** 桁ごとの折れ線。桁の列が、そのまま押す所になる。朱の線 = 途中も書く、鉛筆の太い線 = 答えだけ、斜線 = 途中を書いて増えた正解 */
  const digits = ({ n, onPick }) => {
    const D = [1, 2, 3, 4, 5], X = (d) => d * 20 - 10, Y = (v) => 100 - (v / n) * 100;
    const gain = h("span"), band = h("i.l-reason-band"), art = s("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" });
    const btn = D.map((d) => h("button.l-reason-digit", { type: "button", onclick: () => onPick(d) }));
    const el = h("div.l-reason-graph", { role: "group", "aria-label": `桁ごとの、${n}問中の正解の数` }, band, F.cap(`${n}問中の正解の数`), h("div.l-reason-lines", gain, art), h("div.l-reason-digits", btn));
    let had = new Set();
    /** data: 桁 → {lo, hi} (まだの桁は、ない) / now: 選んだ桁 / ask: 「？」を点滅させる桁 / press: 押せるか */
    const set = ({ data, now, ask, press }) => {
      const seg = D.filter((d) => data.has(d) && data.has(d + 1)).map((d) => [d, d + 1]); // となりどうしを調べた所だけ、線で結ぶ。まだの桁をまたぐ線は、答えが決まっているように見える
      put(art, ["lo", "hi"].map((k) => s("path", { class: k, d: seg.map(([a, b]) => `M${X(a)} ${Y(data.get(a)[k])}L${X(b)} ${Y(data.get(b)[k])}`).join("") })));
      put(gain, seg.map(([a, b]) => h("i.l-reason-gain", { style: { "clip-path": `polygon(${[[a, "hi"], [b, "hi"], [b, "lo"], [a, "lo"]].map(([d, k]) => `${X(d)}% ${Y(data.get(d)[k])}%`).join(", ")})` } })));
      band.style.setProperty("--k", D.indexOf(now));
      btn.forEach((b, i) => {
        const d = D[i], r = data.get(d), fresh = !had.has(d) && had.size && !M.calm() ? " drop" : "";
        put(b, r ? [h("b", { class: "lo" + (r.lo > n * 0.4 ? " under" : "") + fresh, style: { "--v": r.lo / n } }, r.lo !== r.hi && h("em", r.lo)), h("b", { class: "hi" + fresh, style: { "--v": r.hi / n } }, h("em", r.hi))] : F.blank({ small: true, wait: ask === d }), h("span.name", d + "桁"));
        b.disabled = !press;
        b.setAttribute("aria-pressed", d === now);
        b.setAttribute("aria-label", `${d}桁。` + (r ? `答えだけは${r.lo}問、途中も書くと${r.hi}問が正解` : "まだ解かせていない"));
      });
      had = new Set(data.keys());
    };
    return { el, set };
  };

  /** 確認テストの図: 筆算の1列。t が位の名前、a と b が問いの数字、v が途中の数。up は「+1」が届いているか、mine は書きかえた箱か */
  const place = (t, a, b, v, up, mine) => h("span.l-reason-q", h("small", t), h("span", a), h("i", b), h("span.l-reason-up", { class: up ? "on" : null }, "+1"), h("span.l-reason-box", { class: mine ? "mine" : null }, v));

  M.lesson("reason", {
    keywords: ["推論モデル", "思考の連鎖", "多数決"],
    goals: ["途中を書かせると、正解が増える理由を説明できる", "答えの割れ方から、あやしい答えに気づける", "考えさせる問いと、すぐ答えさせる問いを選べる"],
    tomorrow: ["手順の多い相談は、考える量の段を上げる。軽い用事は下げる。", "計算や比較を頼むときは、式と根拠も書いてもらい、そこから確かめる。", "大事な答えは、新しい会話で3回聞き、割れないかを見る。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "two",
        title: "同じモデルに、2通りで解かせる",
        figure: "マス目に書く、2通りの解き方",
        cards: [
          { kind: "see", say: "ページの中で動く、足し算だけを学んだ小さな本物のモデルです。2通りの書き方で解かせます。" },
          { kind: "guess", key: "five", say: "3桁の30問は、どちらも全問正解でした。5桁を答えだけで解くと、正解は？", options: ["約27問", "約15問", "約3問"] },
          { kind: "touch", say: "桁を押して調べ、「答えだけ」の成績が落ち始める桁を見つけてください。", goals: [{ id: "fall", t: "落ち始める桁を見つける" }] },
          { kind: "got", say: "1トークンごとの計算の量は、ほぼ同じ。<mark>途中を書いた分だけ、多く計算できます</mark>。", sub: "この書かせ方を、[[cot|思考の連鎖（Chain-of-Thought）]]と呼びます。", big: { as: "partly", t: "[[reasoning|推論モデル]]は、頼まなくても途中を書きます。効果が大きいのは、計算や論理の問いです。" }, work: "計算や手順の多い相談ほど、考えさせる値打ちがあります。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state, N = 30;
          const list = (d) => C.problems(M.rng(500 + d), d, N), both = ([a, b]) => ({ a, b, lo: C.solve(model, a, b), hi: C.solve(model, a, b, { think: true }) });
          /** その桁を代表する1問。答えだけの成績 (3桁までは正解、4桁からは間違いが多い) に合うものを、30問の先頭から探す */
          const shown = new Map(), example = (d) => {
            if (!shown.has(d)) for (const p of list(d)) { const r = both(p); if (!shown.has(d) || (r.hi.ok && r.lo.ok === d < 4)) shown.set(d, r); if (r.hi.ok && r.lo.ok === d < 4) break; }
            return shown.get(d);
          };
          // 桁ごとの30問は、1枚目を読んでいるあいだに、裏で解かせておく
          const waits = new Map(), graded = (d) => (GRADE.has(d) ? Promise.resolve(GRADE.get(d)) : new Promise((done) => waits.set(d, [...(waits.get(d) || []), done])));
          const gradeAll = async () => {
            for (const d of [3, 5, 4, 2, 1]) {
              if (!GRADE.has(d)) {
                const r = await M.slowly(list(d), both, { signal: ctx.signal });
                if (!r) return;
                GRADE.set(d, { lo: r.filter((x) => x.lo.ok).length, hi: r.filter((x) => x.hi.ok).length });
              }
              waits.get(d)?.forEach((done) => done(GRADE.get(d)));
            }
          };
          gradeAll();

          const ask = h("p.l-reason-ask"), A = track({ name: "答えだけ" }), B = track({ name: "途中も書く", tone: "shu", rows: 3 }), graph = digits({ n: N, onPick: (d) => press(d) });
          const main = F.scene("reason-two", ask, A, B, graph);
          // まとめの図: 3桁と5桁の、書いた長さと丸つけ
          const strip = (name, x) => h("div.l-reason-strip", h("span", name), h("div.l-reason-run", { role: "img", "aria-label": `計算${x.n}回で${x.ok ? "正解" : "間違い"}` }, Array.from(x.text, (_, i) => h("i", { class: isAnswer(x.text, i) ? "ans" : null })), M.maru(x.ok), h("small", x.n + "回")));
          const sum = F.scene("reason-sum", [3, 5].map((d) => { const x = example(d); return h("div.l-reason-group", h("p", d + "桁の足し算"), strip("答えだけ", x.lo), strip("途中も書く", x.hi)); }));
          const el = h("div", main, sum);

          st.open ??= []; // 学ぶ人が押して開いた桁
          let run = 0, now = 3, mode = 0;
          const seen = () => new Map([3, ...(ctx.guess("five") != null ? [5] : []), ...(mode === 2 ? st.open : [])].filter((d) => GRADE.has(d)).map((d) => [d, GRADE.get(d)]));
          const draw = () => graph.set({ data: seen(), now, ask: mode === 1 ? 5 : null, press: mode === 2 });
          const question = (d) => { const x = example(d); now = d; put(ask, `${x.a}+${x.b}`, h("small", "1マス = 1トークン")); return x; };
          const finish = (d) => { const x = question(d); A.set(x.lo.text, x.lo.n, x.lo.ok); B.set(x.hi.text, x.hi.n, x.hi.ok); };
          /** 2つの段が、同じ速さで1マスずつ書いていく。途中で止められたら false */
          const race = (d, ms = 1450) => {
            const x = question(d), n = x.hi.n, me = ++run;
            return play(0, n, Math.min(52, ms / n), (k) => { A.set(x.lo.text, k, k >= x.lo.n ? x.lo.ok : null); B.set(x.hi.text, k, k >= n ? x.hi.ok : null); }, () => me === run && !ctx.signal.aborted);
          };
          /** 答えだけの線が、もう落ちた桁か (9割を切ったら、落ちたと見る) */
          const fell = (d) => (GRADE.get(d)?.lo ?? N) < N * 0.9, falls = (d) => fell(d) && !fell(d - 1);
          /** 押した桁の1文。落ち始める桁より小さいか、ちょうどか、大きいかを言う */
          const tell = (d) => {
            const r = GRADE.get(d), me = h("i", d + "桁");
            if (!fell(d)) return ctx.result(me, `は、まだ落ちません。答えだけの${example(d).lo.n}マスでも、`, h("b", `${N}問中${r.lo}問`), "が正解です。");
            ctx.result(me, falls(d) ? "から落ち始めます。" : "は、もう落ちたあとです。", "答えだけだと", h("b", r.lo + "問"), "、途中も書くと", h("b", r.hi + "問"), "が正解です。");
          };
          /** 予想のあとの1文。選んだ札に答える (正解の札は、いつも3つ目) */
          const told = () => { const r = GRADE.get(5); ctx.result(["3桁のようにはいかず、", "半分よりずっと少なく、", "予想どおり、"][ctx.guess("five")], "答えだけだと", h("b", r.lo + "問"), "。途中も書くと", h("b", r.hi + "問"), "が正解でした。"); };
          /** 桁を押したとき: その桁の1問をマス目で解き、30問の成績の点を落とす */
          const press = async (d) => {
            if (!st.open.includes(d)) st.open.push(d);
            st.d = d;
            race(d, 700);
            const ok = ctx.alive(), need = [d, d - 1].filter((x) => x && !GRADE.has(x)); // 落ち始める桁かどうかは、1つ小さい桁の成績とくらべて決める
            draw();
            if (need.length) { ctx.result(h("i", d + "桁"), `の${N}問を、解かせています。`); await Promise.all(need.map(graded)); if (!ok()) return; draw(); if (now !== d) return; }
            tell(d);
            if (falls(d)) ctx.done("fall");
          };
          return {
            el,
            async to(i) {
              run++; mode = i;
              main.hidden = i === 3; sum.hidden = i !== 3; graph.el.hidden = i === 0; main.classList.toggle("big", i === 0);
              if (i === 3) return;
              if (i === 0) { race(3); return; }
              if (i === 1 && ctx.guess("five") == null) { question(5); A.set("", 0); B.set("", 0); } else finish(i === 1 ? 5 : st.d ?? 5);
              draw();
              const ok = ctx.alive();
              if (i === 1) { await graded(3); if (ok()) draw(); if (ctx.guess("five") != null) { await graded(5); if (ok()) { draw(); told(); } } }
              if (i === 2) { await graded(5); if (ok()) draw(); }
            },
            async pick() {
              const ok = ctx.alive();
              if (!(await race(5))) return;
              await graded(5);
              if (!ok()) return;
              draw(); told();
            },
          };
        },
        more: { title: "「一歩ずつ考えて」と頼む必要はあるか", html: `<p>2022年の研究では、「一歩ずつ考えよう」と添えるだけで、当時のモデルが算数の問題集に答える正答率が、17.7%から78.7%に上がりました。</p><p>答える前に自分で考えるいまのモデルには、この一言は要りません。OpenAIもAnthropicも、そう案内しています。Claudeの公式文書は、答えが浅いときは、まず考える量の段を上げるよう勧めています（2026年12月）。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "read",
        title: "書いた途中が、次の計算の材料になる",
        figure: "筆算",
        cards: [
          { kind: "see", say: "上が、モデルの書いた文字です。下の筆算に写すと、右の位から順に進みます。" },
          { kind: "guess", key: "fix", say: "一の位の「13」を「3」に書きかえ、続きを書かせます。答えの数字は、どこが変わる？", options: ["一の位だけ", "十の位だけ", "どこも変わらない"] },
          { kind: "touch", say: "つまみで数を変え、「+1」が消える境目を探してください。赤い所が、変わった所です。", goals: [{ id: "carry", t: "「+1」の境目を見つける" }] },
          { kind: "touch", say: "正しい答えは9999です。箱を1つだけ書きかえて、10000と答えさせてください。", goals: [{ id: "ten", t: "答えを10000にする" }] },
          { kind: "got", say: "モデルは、<mark>自分が書いた途中を読んで</mark>、次を計算します。間違いも、先へ伝わります。", big: { as: "partly", t: "途中で間違いに気づき、直すこともあります。いつもではありません。" }, work: "答えと一緒に式や根拠も書いてもらい、そこから確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state, PLACE = ["一", "十", "百", "千"], CUT = 3; // CUT: 予想のカードで、一の位の13を書きかえる数
          // a は一の位を、b はどの位を 0〜19 のどれに書きかえても、モデルが、書いてある数のとおりに続ける組 (組を替えたら、全部の数で確かめ直す)
          const SUMS = { a: [347, 586], b: [2387, 7612] };
          const memo = new Map();
          /** モデルに書かせる。i 番目の位の数を v に書きかえて渡すと、そこから先を書き直す (kept は、渡した文字の数) */
          const write = (ab, i = null, v = 0) => {
            const key = [...ab, i, v].join();
            if (!memo.has(key)) {
              let kept = "";
              if (i != null) { const { rows } = write(ab); kept = rows.slice(0, i + 1).map((r, k) => `${r.exp}=${k === i ? v : r.v}`).join("、") + (i === rows.length - 1 ? "→" : "、"); }
              memo.set(key, { ...parse(kept + C.solve(model, ...ab, { think: true, given: kept }).text), kept: kept.length });
            }
            return memo.get(key);
          };

          /** 筆算の図。1つの位が1列。上から、問いの数字2つ、くり上がりの「+1」、書いた数の箱、答えの数字。
              set({ ab, now, base, cut, edit, upto, press, knob })  now を描く。base と違う所を朱に染める。cut は選んだ箱、edit は書きかえずみか、upto は何文字目まで書いたか、press は箱を押して選べるか、knob はつまみで動かす箱を囲むか */
          const board = ({ mini = false, onPick } = {}) => {
            const el = h("div.l-reason-sum", { class: mini ? "mini" : null }), sign = h("span.l-reason-sign");
            let cols = [], built = "";
            const arc = (k) => { const P = M.pen("arc" + k); return s("svg.l-reason-arc.pen-svg", { viewBox: "0 0 44 50", preserveAspectRatio: "none", "aria-hidden": "true" }, M.stroke(P.through([[40, 45], [27, 41], [16, 28], [9, 16]]), "go"), M.stroke(P.head(8, 14, -0.45, -0.9, 8), "go")); };
            const build = (ab, press) => {
              const [A, B] = ab.map((x) => [...String(x)].reverse());
              cols = A.map((_, k) => {
                const up = h("span.l-reason-up", "+1"), box = h(press ? "button.l-reason-box" : "span.l-reason-box", press ? { type: "button", onclick: () => onPick(k) } : {}), out = h("b.l-reason-out"), drop = F.arrow({ len: 14, seed: "drop" + k }), link = k ? arc(k) : null;
                return { up, box, out, drop, link, el: h("div.l-reason-place", !mini && [h("small", PLACE[k]), h("i", A[k]), h("i", B[k])], k ? up : h("span"), box, drop, out) };
              });
              cols.forEach((c, k) => { if (k) cols[k - 1].el.append(c.link); }); // 矢印は、右の列から左の列の「+1」へ渡る
              el.style.setProperty("--n", A.length);
              put(el, h("div.l-reason-side", !mini && h("b", "+"), h("small", "途中"), sign), cols.map((c) => c.el).reverse());
            };
            return { el, set({ ab, now, base = now, cut = null, edit = false, upto = Infinity, press = false, knob = false }) {
              if (built !== ab + "/" + press) { build(ab, press); built = ab + "/" + press; }
              const n = cols.length, bad = now.rows.length !== n || !/^\d+$/.test(now.end), typed = upto - now.text.indexOf("→") - 1;
              let p = 0;
              cols.forEach((c, k) => {
                const r = now.rows[k], b = base.rows[k], on = r && upto >= p + r.exp.length + 1 + r.v.length, up = !!r && upto >= p + r.exp.length && plus(r), was = plus(b), late = edit && k > cut;
                const last = k === n - 1, fromEnd = now.end.length - 1 - k, digit = bad ? "" : last ? now.end.slice(0, fromEnd + 1) : now.end[fromEnd], old = last ? base.end.slice(0, base.end.length - k) : base.end[base.end.length - 1 - k], out = typed > fromEnd;
                c.up.className = "l-reason-up" + (up ? " on" : "") + (late && up !== was && on ? (up ? " hot" : " gone") : "");
                c.link?.setAttribute("class", "l-reason-arc pen-svg" + (up ? " on" : "") + (late && up !== was ? " hot" : ""));
                c.box.textContent = on ? r.v : "";
                c.box.classList.toggle("yet", !on); c.box.classList.toggle("mine", edit && k === cut); c.box.classList.toggle("now", knob && k === cut); c.box.classList.toggle("hot", !!(late && on && r.v !== b.v));
                if (press) { c.box.setAttribute("aria-pressed", k === cut); c.box.setAttribute("aria-label", `${PLACE[k]}の位の途中の数 ${r?.v ?? ""}。押すと、書きかえる箱に選べます`); }
                c.out.textContent = out ? digit : ""; c.out.classList.toggle("hot", edit && out && digit !== old);
                c.drop.classList.toggle("hot", edit && out && digit !== old);
                if (r) p += r.exp.length + r.v.length + 2;
              });
              put(sign, typed >= now.end.length && !bad && M.maru(+now.end === ab[0] + ab[1]));
              el.setAttribute("role", press ? "group" : "img");
              el.setAttribute("aria-label", `${ab[0]}+${ab[1]}の筆算。モデルの書いた文字は「${now.text.slice(0, upto)}」`);
            } };
          };

          const line = h("p.l-reason-line"), sheet = board({ onPick: (k) => choose(k) });
          /** モデルの書いた文字。書きかえた数は藍、書き直した続きは朱の下線 */
          const drawLine = (now, { cut, edit, upto = Infinity }) => {
            const typing = upto < now.text.length;
            line.classList.toggle("typing", typing);
            if (!edit) return put(line, now.text.slice(0, upto));
            const v = now.rows[cut].v, at = now.kept - 1 - v.length;
            put(line, now.text.slice(0, at), h("i", v), now.text[now.kept - 1], now.text.slice(now.kept, upto) && h("span", now.text.slice(now.kept, upto)));
          };
          const knob = ui.slider({ label: "一の位の途中の数", min: 0, max: 19, step: 1, value: 13, show: (v) => String(v), ends: ["0", "19"], onInput: (v) => change(v) });
          const main = F.scene("reason-read", line, sheet, knob.el);
          // まとめの図: 藍の箱1つから、朱の箱が左へ続く
          const small = board({ mini: true }), sum = F.scene("reason-sum", small, h("p.f-cap", "書きかえたのは、右の1つだけ"));
          small.set({ ab: SUMS.b, now: write(SUMS.b, 0, 10), base: write(SUMS.b), cut: 0, edit: true });
          const el = h("div", main, sum);

          let run = 0, ab = SUMS.a, key = "a", cut = 0;
          const draw = (v, upto) => {
            const base = write(ab), edit = v != null && String(v) !== base.rows[cut].v, now = edit ? write(ab, cut, v) : base;
            sheet.set({ ab, now, base, cut: ctx.at >= 2 || edit ? cut : null, edit, upto, press: ctx.at === 3, knob: ctx.at === 2 });
            drawLine(now, { cut, edit, upto });
            return { base, now, edit };
          };
          /** 1トークンずつ書いていく様子を見せる。途中で止められたら false */
          const type = (v, from) => {
            const me = ++run, n = (v == null ? write(ab) : write(ab, cut, v)).text.length;
            return play(from, n, 46, (k) => draw(v, k), () => me === run && !ctx.signal.aborted);
          };
          const set = (v) => { knob.el.querySelector("label").textContent = `${PLACE[cut]}の位の途中の数`; knob.set(v); };
          const choose = (k) => { cut = k; const v = +write(ab).rows[k].v; st[key] = { cut, v }; set(v); draw(v); ctx.result(); };
          const change = (v) => {
            st[key] = { cut, v };
            const { base, now, edit } = draw(v), n = base.rows.length, me = h("i", `${PLACE[cut]}の位を${v}`), end = h("b", now.end);
            if (now.rows.length !== n || !/^\d+$/.test(now.end)) return ctx.result(me, "にすると書き方が崩れて、答えを読み取れませんでした。");
            if (key === "a") { // 「+1」が付く数と消える数が、となりどうしで見つかったら、境目
              const on = plus(now.rows[1]), seen = (st.seen ??= {}), at = [v - 1, v + 1].find((x) => seen[x] === !on);
              seen[v] = on;
              if (at != null) { ctx.done("carry"); return ctx.result("「+1」は、", h("i", Math.min(v, at)), "なら消え、", h("i", Math.max(v, at)), "なら付きます。7+6ではなく、書いてある数で決まります。"); }
              if (edit) return on ? ctx.result(me, "にしても、「+1」は付いたままです。答えは", end, "になりました。") : ctx.result(me, "にすると、「+1」が消えて、答えは", end, "になりました。");
            }
            if (!edit) return ctx.result(`元の${v}です。答えは`, end, "になります。");
            if (now.end === "10000") { ctx.done("ten"); return ctx.result(me, "に変えただけで、「+1」が左はしまで次々に伝わり、", end, "になりました。"); }
            const up = now.rows.some((r, k) => k > cut && plus(r));
            ctx.result(me, up ? "にすると、左へ「+1」が伝わり、答えは" : "にすると、答えは", end, "になりました。", !up && cut < n - 1 && "「+1」は付いていません。");
          };
          /** 予想のあとの1文。選んだ札とくらべて言う */
          const told = () => { const e = h("b", write(SUMS.a, 0, CUT).end); ctx.result(...[[`一の位は${CUT}のままで、十の位が変わりました。「+1」が消えて、答えは`, e, "です。"], [`予想どおり、十の位だけです。「+1」が消えて、${write(SUMS.a).end}が`, e, "になりました。"], ["計算し直さずに、書いてある", h("i", CUT), "を使いました。「+1」が消えて、答えは", e, "です。"]][ctx.guess("fix")]); };
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 4; sum.hidden = i !== 4; knob.el.hidden = i !== 2 && i !== 3; main.classList.toggle("big", i < 2); main.classList.toggle("top", i === 0);
              if (i === 4) return;
              key = i === 3 ? "b" : "a"; ab = SUMS[key]; cut = i === 3 ? st.b?.cut ?? 0 : 0;
              if (i === 0) return void type(null, 0);
              if (i === 1) { const done = ctx.guess("fix") != null; draw(done ? CUT : null); if (done) told(); return; }
              const v = st[key]?.v ?? +write(ab).rows[cut].v;
              set(v); draw(v);
            },
            async pick() {
              cut = 0;
              if (await type(CUT, write(SUMS.a, 0, CUT).kept)) told();
            },
          };
        },
        more: { title: "考えの文章は、本当の理由とは限らない", html: `<p>2025年のAnthropicの実験では、問題に答えの手がかりをこっそり入れました。手がかりを使って答えたのに、考えの文章でそのことに触れた割合は、平均でClaude 3.7 Sonnetが25%、DeepSeek R1が39%でした。</p><p>考えの文章は、答えを作る材料です。理由をすべて書いた記録とは限りません。製品の画面に出る「考え」も、要約だけのことがあります。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "vote",
        title: "何度も解いて、多数決",
        figure: "答案と、答えごとの票",
        cards: [
          { kind: "see", say: "5桁の足し算です。途中も書かせたのに、1回目は、囲んだ所を写し間違えました。" },
          { kind: "guess", key: "win", say: "くじで選んで書くので、毎回少し違います。15回解かせると、いちばん多い答えは？", options: ["正しい答え", "1回目と同じ間違い", "ばらばらで決まらない"] },
          { kind: "touch", say: "30問を15回ずつ解かせました。濃いマスほど、票がそろった問題です。押すと開きます。", goals: [{ id: "split", t: "割れた問題を開く" }, { id: "sure", t: "そろった間違いを探す" }] },
          { kind: "touch", say: "つまみで、1問を解かせる回数を変えてください。正解は、どこまで増えるでしょう。", goals: [{ id: "flat", t: "増えなくなる回数を探す" }] },
          { kind: "got", say: "[[vote|多数決（self-consistency）]]にすると、<mark>たまたまの間違いが減ります</mark>。", sub: "票が割れたら、あやしい印。そろっても、正しい証拠にはなりません。", big: { as: "same", t: "OpenAIのo1も、数学の試験の正答率は1回で74%、64回の多数決で83%でした（2024年）。" }, work: "大事な問いは、新しい会話で何度か聞き、答えが割れないかを見ます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state, SEED = 55, N = 30, K = 15, FIRST = 5, SPLIT = 8; // FIRST: 1枚目に見せる問題 / SPLIT: 1位がこの票数までなら、割れたと見る
          const ps = C.problems(M.rng(SEED), 5, N), right = (i) => ps[i][0] + ps[i][1];
          /** i 番の問題を15回解かせる。1問ごとに自分のくじの種を持つので、計算の順番が変わっても、同じ答案になる */
          const solve = function* (i) { if (!VOTES.has(i)) VOTES.set(i, yield* cast(model, ps[i], { seed: SEED * 100 + i, times: K })); return VOTES.get(i); };
          const votes = (i) => { const g = solve(i); let r; while (!(r = g.next()).done); return r.value; };
          /** 答えごとの票の数。多い順 (同じ数なら、先に出た答えが上) */
          const count = (xs) => { const m = new Map(); for (const { answer } of xs) m.set(answer, (m.get(answer) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); };
          const best = (i, t = K) => count(VOTES.get(i).slice(0, t))[0];
          /** 途中の式で、はじめに間違えた所の番号。どれも合っていれば -1 */
          const slip = (i, text) => { const good = C.steps(...ps[i]); return text.split("→")[0].split("、").findIndex((t, k) => t !== good[k]); };

          // 答案: 問い、書いた途中、答え。間違えた式を、鉛筆の丸で囲む
          const ask = h("p.l-reason-ask"), work = h("p"), sign = h("span.l-reason-sign"), thread = s("svg.l-reason-thread.pen-svg", { "aria-hidden": "true" }), paper = h("div.l-reason-paper", ask, work, sign, thread);
          let miscopy = -1; // 囲んだ式で写し間違えた数字が、問いの何番目の数か。線を引かないときは -1
          /** 写し間違えた数字から、囲んだ式まで、鉛筆の線で結ぶ */
          const tie = () => {
            const from = ask.querySelectorAll("u")[miscopy], ring = work.querySelector(".l-reason-miss svg");
            if (!from || !ring || !paper.clientWidth) return put(thread);
            const P = M.pen("miscopy"), b = paper.getBoundingClientRect(), p = from.getBoundingClientRect(), q = ring.getBoundingClientRect(), x = p.left + p.width / 2 - b.left, y = p.bottom - b.top + 3, X = q.right - b.left + 9, Y = q.top + q.height / 2 - b.top;
            put(thread, M.stroke(P.through([[x, y], [x + 24, y + 20], [x + 38, (y + Y) / 2], [x + 20, Y - 14], [X + 2, Y - 1]])), M.stroke(P.head(X, Y, -1, 0.12, 9)));
          };
          new ResizeObserver(tie).observe(paper);
          const drawPaper = (i, x, name, link = false) => {
            const [mid, end = ""] = x.text.split("→"), steps = mid.split("、"), miss = slip(i, x.text);
            // 間違えた式がどの位のものか、問いの数字にも下線を引く
            const num = (x) => { const t = String(x), at = t.length - 1 - miss; return miss < 0 || at < 0 ? t : [t.slice(0, at), h("u", t[at]), t.slice(at + 1)]; };
            put(ask, h("span", num(ps[i][0]), "+", num(ps[i][1])), h("small", name));
            put(work, steps.map((t, k) => h("span", h(k === miss ? "span.l-reason-miss" : "span", t, k === miss && s("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }, s("path", { d: M.pen(t).ring(50, 50, 46, 44) }))), k < steps.length - 1 ? "、" : "→")), h("b", end));
            put(sign, M.maru(x.answer === right(i)));
            const wrote = link && miss >= 0 ? steps[miss].split(/[+=]/) : [];
            miscopy = wrote.length ? ps[i].findIndex((n, k) => String(n).at(-1 - miss) !== wrote[k]) : -1;
            tie();
          };
          // 票: 1回が、札1枚。答えごとに並べる
          const rows = h("div.l-reason-votes", { role: "list", "aria-label": "答えごとの票" });
          const drawVotes = (i, xs, fresh, rest = 0) => {
            const c = new Map(count(xs)), order = [...new Set(xs.map((x) => x.answer))], top = count(xs)[0][0], last = xs[xs.length - 1].answer;
            put(rows, order.map((a) => h("div.l-reason-vote", { class: a === top ? "top" : null, role: "listitem", "aria-label": `${a ?? "読めない答え"} ${c.get(a)}票${a === right(i) ? "（正しい答え）" : ""}` },
              h("b", a ?? "読めない"), h("span", Array.from({ length: c.get(a) }, (_, k) => h("i", { class: fresh && a === last && k === c.get(a) - 1 ? "new" : null }))), h("small", c.get(a) + "票"), a === right(i) ? M.maru(true) : a === top && xs.length > 1 ? M.maru(false) : h("i"))),
              rest > 0 && h("div.l-reason-vote.rest", { role: "listitem", "aria-label": `あと${rest}回` }, h("b", "？"), h("span", Array.from({ length: rest }, () => h("i")))));
          };
          // 30問のマス。濃さは、15回のうち1位の答えに集まった票の数 (8票でごく薄く、15票で半分の濃さ。これより濃いと、丸の色が白に変わり、2種類の丸に見える)
          const cells = F.cells({ n: N, cols: 10, gap: 5, label: "30問の多数決の結果。濃いマスほど、票がそろった問題", onPick: (i) => open(i) });
          const drawCells = (t = K) => cells.set((i) => { if (!VOTES.has(i)) return {}; return { v: Math.max(0.03, (best(i)[1] / K - 0.45) * 0.85), mark: best(i, t)[0] === right(i) }; });
          // 回数を増やしたときの、正解の数
          const trend = h("div.l-reason-trend", { role: "img" }), solved = (t) => ps.reduce((n, _, i) => n + (best(i, t)[0] === right(i)), 0);
          const drawTrend = (t) => {
            const curve = Array.from({ length: K }, (_, k) => solved(k + 1)), low = Math.floor((Math.min(...curve) - 1) / 10) * 10, x = (k) => (k / (K - 1)) * 100, y = (v) => 100 - ((v - low) / (N - low)) * 100;
            put(trend, F.cap(`${N}問中の正解の数`), h("small", N), h("small", low), s("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }, s("path.top", { d: "M0 0H100" }), s("path", { d: "M" + curve.slice(0, t).map((v, k) => `${x(k)} ${y(v)}`).join("L") })),
              h("b", { class: t < 4 ? "left" : null, style: { left: x(t - 1) + "%", bottom: 100 - y(curve[t - 1]) + "%" } }, h("em", curve[t - 1] + "問")));
            trend.setAttribute("aria-label", `${t}回の多数決で、${N}問中${curve[t - 1]}問が正解`);
            return curve;
          };
          const knob = ui.slider({ label: "1問を解かせる回数", min: 1, max: K, step: 1, value: 1, show: (v) => (v > 1 ? `${v}回（書く量${v}倍）` : "1回"), onInput: (v) => turn(v) });
          const main = F.scene("reason-vote", paper, rows, cells, trend, knob.el);
          // まとめの図: 票の割れ方3つ。1位の答えを、べた塗りにする
          const sum = F.scene("reason-sum"), el = h("div", main, sum);
          const heap = ([, n], top) => h("div.l-reason-heap", { class: top === true ? "top" : null, role: "img", "aria-label": `${n}票` }, Array.from({ length: n }, () => h("i")));
          const pile = (name, i) => { const c = count(votes(i)); return h("div", h("p", name), h("span.l-reason-sign", M.maru(c[0][0] === right(i))), heap(c[0], true), h("div.l-reason-rest", c.slice(1).map((x) => heap(x)))); };

          let run = 0;
          const ready = () => VOTES.size === N;
          /** 残りの29問は、1枚目を読んでいるあいだに、裏で解かせておく */
          const fill = async () => {
            votes(FIRST);
            if (!(await M.slowly(ps, (_, i) => solve(i), { signal: ctx.signal, onStep: () => { if (ctx.at === 2) drawCells(); else if (ctx.at === 3) drawCells(st.t ?? 1); } }))) return;
            if (ctx.at === 2) drawCells();
            if (ctx.at === 3) st.t ? turn(st.t) : show();
          };
          const tell = (i) => {
            const all = VOTES.get(i), [a, n] = best(i), ok = a === right(i), same = !ok && all.filter((x) => x.answer === a).every((x) => slip(i, x.text) === slip(i, all.find((q) => q.answer === a).text));
            if (n <= SPLIT) ctx.result("1位でも", h("b", n + "票"), "だけです。票が割れて、", ok ? "きわどい正解でした。" : "多数決でも間違えました。");
            else if (ok) ctx.result(`${K}票のうち`, h("b", n + "票"), "がそろい、正解です。");
            else ctx.result(h("b", n + "票"), "がそろったのに、間違いです。", same ? "毎回、同じ所で間違えています。" : "");
          };
          const show1 = (i) => { const all = votes(i), [a] = best(i); cells.at(i); drawPaper(i, all.find((x) => x.answer === a), "いちばん多い答え"); drawVotes(i, all); };
          const open = (i) => {
            st.pick = i; show1(i); drawCells(); tell(i);
            const [a, n] = best(i);
            if (n <= SPLIT) ctx.done("split"); else if (a !== right(i)) ctx.done("sure");
          };
          const show = () => { const t = st.t ?? 1; knob.set(t); drawCells(t); return drawTrend(t); };
          const turn = (t) => {
            st.t = t;
            if (!ready()) return ctx.result("30問を解かせている途中です。少しだけ待ってください。");
            const curve = show(), v = curve[t - 1], flat = curve.indexOf(Math.max(...curve)) + 1;
            if (t > flat) { ctx.done("flat"); return ctx.result(h("i", t + "回"), "でも", h("b", v + "問"), `。${flat}回から先は、書く量だけが増えています。`); }
            ctx.result(h("i", t + "回"), t > 1 ? "の多数決で、正解は" : "だけなら、正解は", h("b", v + "問"), t === 1 ? "です。" : v > curve[0] ? `。1回だけより${v - curve[0]}問増えました。` : "。1回だけと変わりません。");
          };
          /** 予想のあとの1文。選んだ札とくらべて言う (FIRST は、正しい答えが1位になる問題) */
          const told = () => {
            const [a, n] = best(FIRST), first = VOTES.get(FIRST)[0].answer, again = `${count(VOTES.get(FIRST)).find((x) => x[0] === first)[1]}票だけ`, win = ["正しい", h("b", String(a)), "が", h("b", n + "票"), "で1位でした。"];
            ctx.result(...[["予想どおり、", win, `1回目と同じ答えは、${again}です。`], [`1回目と同じ間違いは、${again}です。`, win], ["ばらばらにはならず、", win]][ctx.guess("win")]);
          };
          fill();
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 4; sum.hidden = i !== 4; main.classList.toggle("big", i < 2); main.classList.toggle("top", i === 0);
              paper.hidden = rows.hidden = i === 3; cells.el.style.display = i < 2 ? "none" : ""; trend.hidden = knob.el.hidden = i !== 3;
              const all = votes(FIRST), done = ctx.guess("win") != null;
              if (i === 0 || (i === 1 && !done)) { drawPaper(FIRST, all[0], "1回目の答案", true); drawVotes(FIRST, all.slice(0, 1), false, K - 1); }
              if (i === 1 && done) { show1(FIRST); told(); }
              if (i === 2) { show1(st.pick ?? FIRST); drawCells(); }
              if (i === 3) { cells.at(-1); if (ready()) show(); else { knob.set(st.t ?? 1); drawCells(st.t ?? 1); } }
              if (i === 4) put(sum, h("div.l-reason-pair", pile("間違いが散る", FIRST), pile("票が割れる", 18), pile("間違いがそろう", 11)));
            },
            async pick() {
              const all = votes(FIRST), me = ++run, alive = () => me === run && !ctx.signal.aborted;
              if (!(await play(1, K, 100, (t) => { drawPaper(FIRST, all[t - 1], `${t}回目の答案`); drawVotes(FIRST, all.slice(0, t), t > 1, K - t); }, alive))) return;
              await M.sleep(M.calm() ? 0 : 260);
              if (alive()) { show1(FIRST); told(); }
            },
          };
        },
        more: { title: "何回、解かせればよいか", html: `<p>2022年の研究では、PaLM 540Bに算数の文章題を40通り解かせて多数決にすると、正答率が56.5%から74.4%に上がりました。論文は、まず5〜10通りで効果の大部分が得られることが多い、としています。</p><p>多数決が使えるのは、答えが1つに決まり、同じかどうかを比べられる問いです。文章の良し悪しを決めるのには、そのままでは使えません。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "when",
        title: "どの問いに、考えさせるか",
        figure: "30問の棒と、途中を書かせる範囲",
        cards: [
          { kind: "see", say: "30問を答えだけで解かせ、モデルが付けた確率の低い順に並べました。間違いは左に多めです。" },
          { kind: "guess", key: "all", say: "30問すべてに途中も書かせると、書く量は何倍でしょう。", options: ["約2倍", "約7倍", "約20倍"] },
          { kind: "touch", say: "左から何問に途中も書かせるか、つまみで決めます。上限の中で、正解を最多にしてください。", goals: [{ id: "best", t: "上限の中で正解を最多にする" }] },
          { kind: "guess", key: "step", say: "Claudeの例です。[[effort|考える量]]を「特に高い」にすると、課題1件の費用は？", options: ["約0.4ドル", "約0.5ドル", "約0.7ドル"] },
          { kind: "got", say: "考えさせて正解が増えるのは、<mark>答えだけでは間違える問い</mark>だけです。", sub: "ほかは、費用だけが増えます。考えた分は、見えなくても出力トークンです。", big: { as: "partly", t: "Claudeでは、考えるかどうかはモデルが決めます。人が選ぶのは、考える量です（2026年12月）。" }, work: "軽い用事は低い段、手順の多い相談は高い段から試します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("calc"), C = M.calc, st = ctx.state, LIMIT = 700, WIDTH = 1100;
          // 2桁から5桁の30問。種は、間違いの数 (9問) と、左に混じる丸の数 (2問) が、60組の平均に近いものを選んだ
          const MIX = [[2, 8], [3, 9], [4, 7], [5, 6]], SEED = 310;
          /** 答えだけを書かせる。p は、書いたトークンの確率を、すべてかけたもの */
          const plain = ({ a, b }) => {
            let p = 1, n = 0, text = "";
            for (const { id, probs } of model.generate([0, ...C.encode(C.ask(a, b))], { max: 70, stop: 1, sampler: M.greedy })) { p *= probs[id]; if (id !== 1) { n++; text += C.vocab[id]; } }
            return { p, n, ok: text === `${a + b}。` };
          };
          let Q = QUIZ30.length ? QUIZ30 : MIX.flatMap(([d, n]) => C.problems(M.rng(SEED + d), d, n)).map(([a, b]) => ({ a, b, n: 0 })); // n: 0 は、まだ解かせていない問題
          const N = Q.length;
          /** 左から k 問に、途中も書かせたときの合計。先に答えだけを書いた分も数える */
          const total = (k) => Q.reduce((s, q, i) => { const on = i < k; return { ok: s.ok + !!(on ? q.hi : q).ok, t: s.t + (on ? q.hi.t : 0), a: s.a + q.n + (on ? q.hi.a : 0) }; }, { ok: 0, t: 0, a: 0 }), size = (x) => x.t + x.a;

          /** 30本の棒。1本が1問で、高さが書いた量 (斜線 = 途中、べた塗り = 答え。間違えた問いは灰)。下に丸つけ。藍の線より左が、途中も書かせた問題。1枚目だけは、棒の代わりに、答えの確率を点の高さで見せる */
          const field = () => {
            const bar = Q.map(() => { const t = h("i.t"), a = h("i.a"), sign = h("span"); return { t, a, sign, el: h("div.l-reason-pillar", t, a, sign) }; });
            const edge = h("i.l-reason-edge"), el = h("div.l-reason-field", { role: "img" }, bar.map((x) => x.el), edge, h("b.l-reason-full", "確率100%"), h("b.l-reason-tall", s("svg", { viewBox: "0 0 11 26" }, s("path", { d: "M5.500 2V24M1.800 6L5.500 2L9.200 6M1.800 20L5.500 24L9.200 20" })), "棒の高さ = 書いた量"), F.blank({ wait: true }));
            return { el, set(k, line = true) {
              bar.forEach((x, i) => {
                const q = Q[i], on = i < k, r = on ? q.hi : q;
                x.t.style.setProperty("--t", on ? r.t : 0); x.t.classList.toggle("no", !on); x.a.style.setProperty("--a", q.n + (on ? r.a : 0)); x.a.classList.toggle("no", !q.n);
                x.el.classList.toggle("yet", !q.n); x.el.style.setProperty("--p", q.p ?? 0);
                if (x.was !== r.ok) { put(x.sign, r.ok != null && M.maru(r.ok)); x.el.classList.toggle("ng", r.ok === false); x.was = r.ok; }
              });
              edge.hidden = !line; edge.style.setProperty("--k", k);
              el.setAttribute("aria-label", `答えの確率が低い順に並べた${N}問。${k ? `左から${k}問に、途中も書かせた` : "どれも、答えだけを書かせた"}。正解は${total(k).ok}問${k ? "" : `。間違いは、どれも左の${Math.max(...Q.map((q, i) => (q.ok === false ? i + 1 : 0)))}問の中`}`);
            },
            /** 並べかえの動き。from[i] は、いま i 番目にいる棒が、もといた場所 */
            slide(from) { const w = bar[1].el.offsetLeft - bar[0].el.offsetLeft; if (w && !M.calm()) bar.forEach((x, i) => from[i] !== i && x.el.animate([{ transform: `translateX(${(from[i] - i) * w}px)` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.3, .1, .2, 1)" })); } };
          };
          const score = h("p.l-reason-score"), stack = F.stack({ label: "書いた量の合計" }), bars = field(), axis = h("p.l-reason-axis", h("span", "答えの確率が低い"), h("span", "高い"));
          const knob = ui.slider({ label: "途中も書かせる問題", min: 0, max: N, step: 1, value: 0, show: (v) => (v ? `左から${v}問` : "なし"), onInput: (v) => change(v) });
          const main = F.scene("reason-when", h("div.l-reason-head", { style: { "--limit": LIMIT / WIDTH } }, score, stack.el), bars, axis, knob.el);
          const draw = (k, { limit, line } = {}) => {
            const x = total(k);
            main.classList.toggle("low", !k);
            axis.style.visibility = Q === QUIZ30 ? "" : "hidden"; // 並べかえるまでは、左右に意味がない
            put(score, "正解", h("b", x.ok, h("small", "問")));
            stack.set([{ name: "書いた量（トークン）", parts: [{ t: "途中", v: x.t }, { t: "答え", v: x.a, hot: true }].filter((p) => p.v) }], { max: WIDTH, limit: limit && { v: LIMIT, t: `上限 ${LIMIT}` } });
            bars.set(k, line);
            return x;
          };

          // 実際の製品の測定 (2026年12月25日に確認。Anthropicの社内測定、プログラミングの課題)
          const LEVEL = [["低", 87.4, 0.11], ["中", 92.8, 0.21], ["高", 95.3, 0.29], ["特に高い", 96.7, 0.74]], LAST = LEVEL.length - 1;
          const levels = F.scene("reason-levels");
          /** 段の図。上に伸びる棒が費用、下の100個の丸が、解けた割合 (朱 = 解けた、白 = 解けなかった) */
          const drawLevels = (open) => put(levels, h("div.l-reason-levels",
            h("p.f-cap", h("span", "1件の費用"), h("span", "Claude Opus 5.5の社内測定")),
            LEVEL.map(([name, , cost], i) => { const ask = i === LAST && !open, t = cost.toFixed(2) + "ドル"; return h("div.l-reason-lev", { class: ask ? "ask" : i === LAST ? "on" : null, style: { "--v": cost / LEVEL[LAST][2] }, role: "img", "aria-label": `${name}：1件の費用は${ask ? "まだ見せていない" : t}` }, ask ? F.blank({ small: true, wait: true }) : [h("span", t), h("i")]); }),
            LEVEL.map(([name]) => h("b", name)),
            h("p.f-cap", h("span", "解けた割合"), h("span", "丸1つ = 1%")),
            LEVEL.map(([name, ok]) => h("div.l-reason-dots", { role: "img", "aria-label": `${name}：解けた割合は${ok}%` }, Array.from({ length: 100 }, (_, k) => h("i", { class: k < Math.round(ok) ? null : "no" })))),
            LEVEL.map(([, ok]) => h("small", ok + "%"))));
          // まとめの図: 左の問題だけが高い、棒の列
          const small = field(), sum = F.scene("reason-when mini", small, h("p.l-reason-axis", h("span", "考えさせた問い"), h("span", "すぐ答えさせた問い"))), el = h("div", main, levels, sum);

          /** 答えだけのときの図。2枚目までは左右の境目がなく、3枚目には上限と境目の線がある */
          const plainly = (i) => draw(0, { limit: i === 2, line: i === 2 });
          // 答えだけで解かせ、解けた問題から棒を立てる。全部済んだら、確率の低い順に並べかえる。そのあと、途中も書かせた答案も、裏で作っておく
          const all = (async () => {
            if (!QUIZ30.length) {
              const was = Q;
              if (!(await M.slowly(was, (q) => Object.assign(q, plain(q)), { signal: ctx.signal, onStep: () => ctx.at < 3 && plainly(ctx.at) }))) return null;
              if (!QUIZ30.length) QUIZ30.push(...[...was].sort((x, y) => x.p - y.p));
              Q = QUIZ30;
              if (ctx.at < 3) { plainly(ctx.at); bars.slide(Q.map((q) => was.findIndex((x) => x.a === q.a && x.b === q.b))); }
            }
            return M.slowly(Q, (q) => { if (!q.hi) { const r = C.solve(model, q.a, q.b, { think: true }), t = r.text.indexOf("→") + 1; q.hi = { ok: r.ok, t, a: r.n - t }; } }, { signal: ctx.signal });
          })();

          let run = 0;
          const best = () => { const xs = Array.from({ length: N + 1 }, (_, k) => total(k)), fit = xs.filter((x) => size(x) <= LIMIT), top = Math.max(...fit.map((x) => x.ok)); return { top, from: xs.findIndex((x) => x.ok === top), last: xs[N] }; };
          const change = (k) => {
            if (!Q[N - 1].hi) { knob.set(0); return ctx.result("30問を解かせている途中です。少しだけ待ってください。"); }
            st.k = k;
            const x = draw(k, { limit: true }), n = size(x), { top, from, last } = best(), me = h("i", `${k}問`);
            if (!k) return ctx.result("答えだけのときに戻りました。正解は", h("b", x.ok + "問"), "です。");
            if (n > LIMIT) return ctx.result("正解は", h("b", x.ok + "問"), `ですが、上限を${fmt.int(n - LIMIT)}トークン超えました。`);
            if (x.ok < top) return ctx.result(me, "に書かせて、正解は", h("b", x.ok + "問"), `。上限まで、あと${fmt.int(LIMIT - n)}トークンあります。`);
            ctx.done("best");
            ctx.result(me, "に書かせて、", h("b", x.ok + "問"), "が正解。", k > from ? `${from}問から先は、書く量だけが増えています。` : x.ok === last.ok ? `${N}問すべてに書かせたときと同じです。` : "上限の中で、いちばん多い正解です。");
          };
          // 予想のあとの1文。選んだ札の数とくらべて言う
          const toldAll = () => { const a = total(0), b = total(N), r = Math.round(size(b) / size(a)), my = [2, 7, 20][ctx.guess("all")]; ctx.result(my === r ? "予想どおり、" : my < r ? "予想より多く、" : "予想より少なく、", h("b", `約${r}倍`), `の${fmt.int(size(b))}トークンです。正解は${a.ok}問から${b.ok}問に増えました。`); };
          const toldStep = () => { const [p, q] = LEVEL.slice(-2); ctx.result(["ここで急に上がり、", "予想より高く、", "予想どおり、"][ctx.guess("step")], h("b", q[2].toFixed(2) + "ドル"), "です。解けた割合は、「高」から", h("b", `${(q[1] - p[1]).toFixed(1)}ポイント`), "しか増えていません。"); };
          return {
            el,
            async to(i) {
              run++;
              const me = run, need = i === 4 || i === 2 || (i === 1 && ctx.guess("all") != null);
              main.hidden = i > 2; main.dataset.at = i; main.classList.toggle("big", i < 2); levels.hidden = i !== 3; sum.hidden = i !== 4; knob.el.hidden = i !== 2;
              if (i === 3) { const open = ctx.guess("step") != null; drawLevels(open); if (open) toldStep(); return; }
              if (i < 3) plainly(i);
              if (!need) return;
              if (!Q[N - 1].hi) { if (i === 4) small.set(0, false); knob.set(0); if (!(await all) || me !== run) return; }
              if (i === 1) { draw(N, { line: false }); toldAll(); }
              if (i === 2) { knob.set(st.k ?? 0); draw(st.k ?? 0, { limit: true }); }
              if (i === 4) small.set(best().from);
            },
            async pick(key) {
              const me = ++run;
              if (key === "step") { drawLevels(true); toldStep(); return; }
              if (!(await all) || me !== run) return;
              if (await play(0, N, 34, (k) => draw(k, { line: false }), () => me === run && !ctx.signal.aborted)) toldAll();
            },
          };
        },
        more: { title: "「推論」には、意味が2つある", html: `<p>推論モデルの「推論」は、筋道を立てて考えること（reasoning）です。[[no:scale]]に出る[[inference|推論（使うときの計算）]]は、学習の済んだモデルを動かすこと（inference）で、意味が違います。</p><p>この節で問いを選んだのは、モデルではなくアプリです。書いたトークンの確率をかけ合わせた、答えの確率を見ました。先に書かせた答えも、書いた量に入れています。</p><p>考えさせても、モデルの知らない事実は増えません。</p><p>考える量の図は、プログラミングの課題の値です（2026年12月）。「特に高い」は、1回だけの測定です。</p>` },
      },
    ],

    quiz: [
      { id: "carry", type: "tap", q: "3628+2547の途中です。一の位の「15」を「5」に書きかえて、続きを書かせます。ほかに数が変わる箱は、どれですか。", layout: "row", parts: [
        { fig: () => place("千", 3, 2, 6, true), name: "千の位の6", why: "百の位は6+5=11のままです。千の位には、同じ「+1」が届くので、6は変わりません。" },
        { fig: () => place("百", 6, 5, 11, false), name: "百の位の11", why: "十の位は、7でも6でも、10に届きません。百の位へ送る「+1」は初めからないので、11は変わりません。" },
        { fig: () => place("十", 2, 4, 7, true), name: "十の位の7", ok: true, why: "一の位が10より小さくなり、届いていた「+1」が消えます。7は、2+4=6に変わります。" },
        { fig: () => place("一", 8, 7, 5, false, true), name: "一の位の5", why: "ここは、書きかえた箱です。モデルは8+7を計算し直さず、書いてある5を使って先へ進みます。" },
      ] },
      { id: "split", q: "見積もりの合計を、新しい会話で3回計算させました。3回とも、違う金額が返りました。どうしますか。", options: [
        { t: "あやしい印と見て、明細と式から確かめる", ok: true, why: "割れた答えは、当てになりません。途中の式を出させ、明細の数と照らし合わせます。" },
        { t: "3つの金額の平均をとって、見積もりに書く", why: "間違った数どうしの平均は、正しい合計になりません。多数決も、同じ答えの数を数えるもので、平均ではありません。" },
        { t: "最後に返ってきた金額がいちばん正しいと見る", why: "3回とも、別々の会話で書いた答えです。あとの答えほど正しくなる仕組みは、ありません。" },
        { t: "もう一度だけ聞き、どれかと同じなら決める", why: "4回のうち2回そろっただけでは、割れたままです。そろっても、正しい証拠にはなりません。" },
      ] },
      { id: "cost", type: "number", q: "答えだけなら50トークンの問いです。考えてから答えさせると、同じ答えの前に、700トークンを書きました。出力トークンは、何倍になりますか。", answer: 15, unit: "倍", why: "考えた分も出力トークンです。700と50を合わせて750トークンなので、50トークンの15倍です。" },
      { id: "work", type: "sort", q: "費用と時間も考えて、考える量の段を選んでください。", bins: ["低い段で足りる", "高い段が向く"], items: [
        { t: "名簿の住所を、同じ書き方にそろえる", bin: 0, why: "1件ずつ見れば済む書きかえで、積み重ねる計算がありません。" },
        { t: "2通の契約書から、食い違う条項を探す", bin: 1, why: "条項を1つずつ対応させ、比べた結果を次に使います。段階の多い仕事です。" },
        { t: "5人の予定と会議室から、条件に合う日時を選ぶ", bin: 1, why: "条件ごとに候補を絞り、残った候補を次の条件に使います。途中を書かせる効果が大きい仕事です。" },
        { t: "1日10万件の問い合わせを、5種類に仕分ける", bin: 0, why: "1件は短い判断です。考えた分の費用と時間が、10万件分かかります。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIの画面に出る『考え中』って、何をしているの？」と聞かれました。2〜3文で説明してください。",
      points: ["答えの前に、途中の計算や考えを書いている", "書いた分だけ計算が増え、書いた途中を次の計算に使える", "その分、時間と費用がかかる"],
      model: "答えを出す前に、途中の計算や考えを書いています。AIは1トークン書くたびにほぼ同じ量の計算をするので、途中を書いた分だけ多く計算でき、書いた途中を次の計算に使えます。手順の多い問いに強くなりますが、その分だけ時間と費用がかかります。",
    },

    sources: [
      { t: "Wei ほか（2022）, Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", u: "https://arxiv.org/abs/2201.11903" },
      { t: "Kojima ほか（2022）, Large Language Models are Zero-Shot Reasoners（「一歩ずつ考えよう」の実験）", u: "https://arxiv.org/abs/2205.11916" },
      { t: "Lee ほか（2023）, Teaching Arithmetic to Small Transformers（小さなモデルに、途中の式も書かせる足し算）", u: "https://arxiv.org/abs/2307.03381" },
      { t: "Sprague ほか（2024）, To CoT or not to CoT?（効果が大きいのは、主に数学と論理）", u: "https://arxiv.org/abs/2409.12183" },
      { t: "Wang ほか（2022）, Self-Consistency Improves Chain of Thought Reasoning in Language Models（多数決）", u: "https://arxiv.org/abs/2203.11171v4" },
      { t: "OpenAI（2024）, Learning to reason with LLMs（o1の発表。数学の試験での多数決）", u: "https://openai.com/index/learning-to-reason-with-llms/" },
      { t: "OpenAI, Reasoning best practices（推論モデルへの頼み方）", u: "https://developers.openai.com/api/docs/guides/reasoning-best-practices" },
      { t: "Anthropic（2025）, Reasoning models don't always say what they think", u: "https://www.anthropic.com/research/reasoning-models-dont-say-think" },
      { t: "Claudeの公式文書, Thinking FAQ（答えが浅いときは、まず段を上げる）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking/faq" },
      { t: "Claudeの公式文書, Optimizing for cost and intelligence（段ごとの、解けた割合と費用）", u: "https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence" },
      { t: "Claudeの公式文書, Adaptive thinking（考えるかどうかは、モデルが決める）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking/adaptive" },
      { t: "Claudeの公式文書, Thinking: pricing（考えた分は、出力トークンとして数える）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing" },
    ],
  });
})((globalThis.Mame ??= {}));
