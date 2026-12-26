/* rag RAGで資料を使わせる
   1節 見に行った言葉へ伸びる線 / 2節 語句の一致の並びと、意味の近さの的。最後に、3つの順位をつなぐ線 / 3節 64マスを積んだ列と、1問の中身 / 4節 資料から答えまで下りる、5本の赤い糸。
   どの節も、朱のべた塗り1つが「答えの書いてある文」。答えと、見た量 (注意の重み) は、豆LLMがその場で計算する。
   3節の列の数だけは、64問×10通り×2つの並べ方を先に解かせた値 (COUNTS の説明を参照)。 */
(function (M) {
  "use strict";
  const { h, s, put, fig: F } = M;
  const NONE = "資料にはありません。";

  M.css("rag", `
.f-rag-read, .f-rag-count { position: relative; }
.l-rag-name { position: absolute; left: 9px; top: -13px; display: flex; align-items: center; gap: 6px; padding: 0 5px; background: var(--sheet); font: 600 var(--fs-tick)/1.6 var(--head); color: var(--ink2); white-space: nowrap; }

/* 1節 渡した札と、答えから伸びる線 */
.l-rag-in { position: relative; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 11px; padding: 17px 8px 9px; border: 2px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); }
.l-rag-in.three { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; padding-inline: 6px; }
.l-rag-slip { position: relative; display: grid; align-content: center; justify-items: start; gap: 2px; min-width: 0; min-height: 92px; padding: 5px 8px 7px 11px; border: 1.6px solid var(--ai); border-radius: 2px 13px 3px 4px; background: var(--sheet); color: var(--ink); font: 600 var(--fs-lead)/1.4 var(--head); white-space: nowrap; }
.l-rag-slip small { font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ai); }
.l-rag-slip.ask { border-style: dashed; border-radius: var(--wob-s); }
.l-rag-slip.gone { border: 1.6px dashed var(--pencil2); background: none; justify-items: center; font-size: var(--fs-note); color: var(--ink2); }
.l-rag-row { display: flex; align-items: center; }
.l-rag-row b { font-weight: 600; border-radius: 4px; transition: background .3s, color .3s; }
.l-rag-row b.hit { padding: 0 4px; margin: 0 -3px; background: var(--shu); color: var(--sheet); }
.l-rag-row button.hit { border-color: var(--shu); background: var(--shu); color: var(--sheet); }
.l-rag-in.live .l-rag-slip { font-size: var(--fs-body); }
.l-rag-in.live .l-rag-row { min-height: 46px; }
.l-rag-slip button.f-tk { padding-inline: 7px 6px; font-size: var(--fs-body); }
.l-rag-slip button.f-tk.hit:hover { background: color-mix(in srgb, var(--shu) 86%, var(--ink)); }
.l-rag-in.three .l-rag-slip { padding-left: 7px; padding-right: 3px; font-size: var(--fs-note); }
.l-rag-air { height: 82px; padding: 5px 0 5px 10px; }
.l-rag-air > svg { display: block; width: auto; height: 100%; }
.l-rag-foot { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 0 7px; }
.l-rag-foot .f-box { min-width: 0; padding-inline: 9px; }
.l-rag-said { position: relative; justify-self: start; display: grid; justify-items: start; }
.l-rag-said .f-reply-said { font-size: var(--fs-lead); white-space: nowrap; }
.l-rag-said .f-reply-said.wait { border-style: dashed; color: var(--shu-ink); }
.l-rag-said .f-reply-said.long { padding-inline: 10px; font-size: var(--fs-body); }
.l-rag-said .maru { position: absolute; right: -19px; top: -13px; width: 34px; height: 34px; }
.l-rag-truth { grid-column: 3; min-height: 24px; padding-left: 4px; }
.l-rag-line { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.l-rag-line path { fill: none; stroke: var(--shu); stroke-linecap: round; opacity: .82; }
.l-rag-line path.go { stroke-dasharray: 1; animation: l-rag-go .5s ease-out; }
@keyframes l-rag-go { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.l-rag-line path.go ~ text { animation: l-rag-fade .5s ease-in; }
@keyframes l-rag-fade { from { opacity: 0; } }
.l-rag-line text { font: 700 var(--fs-note) var(--mono); fill: var(--shu-ink); paint-order: stroke; stroke: var(--sheet); stroke-width: 6px; stroke-linejoin: round; }
.l-rag-art { display: block; max-width: 100%; overflow: visible; }
.l-rag-art path { fill: none; stroke: var(--pencil); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.l-rag-art path.ai { stroke: var(--ai); }
.l-rag-art path.l-rag-leaf { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.3; }
.l-rag-art path.l-rag-leaf.on { fill: var(--ai); }
.l-rag-art path.l-rag-leaf.ask { stroke-dasharray: 3 2.4; }
.l-rag-art .frame { fill: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); stroke: var(--ai); stroke-width: 2; }
.l-rag-art path.fold { fill: var(--cell); stroke: var(--pencil2); stroke-width: 1.5; }
.l-rag-ways { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px 10px; align-items: end; justify-items: center; }
.l-rag-ways .f-cap { color: var(--ink); white-space: nowrap; }
@container stage (max-width: 345px) { .l-rag-in.three .l-rag-slip { font-size: var(--fs-tick); } .l-rag-said .f-reply-said { font-size: var(--fs-body); } .l-rag-air { height: 58px; } }
@container stage (min-width: 480px) { .l-rag-in.three .l-rag-slip { font-size: var(--fs-lead); } .l-rag-air { height: 104px; } }
@media (prefers-reduced-motion: reduce) { .l-rag-line path.go, .l-rag-line path.go ~ text { animation: none; } }

/* 2節 質問、語句に印の付いた並び、質問を真ん中に置いた的 */
.l-rag-q { display: flex; align-items: center; gap: 0; min-height: 46px; padding: 0 9px 0 10px; border: 1.6px dashed var(--ai); border-radius: var(--wob-s); background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); font: 600 var(--fs-body)/1.3 var(--head); white-space: nowrap; }
.l-rag-q small { margin-right: 9px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ai); }
.l-rag-q.live { gap: 5px; padding: 0; border: 0; background: none; }
.l-rag-q button.f-tk { padding-inline: 8px 7px; font-size: var(--fs-body); }
.l-rag-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; align-items: start; }
.l-rag-two.wide { grid-template-columns: minmax(0, 1fr); }
.l-rag-pane { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; min-width: 0; }
.l-rag-pane > .f-cap { color: var(--ink); }
.l-rag-rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; min-width: 0; }
.l-rag-hit { display: grid; grid-template-columns: 17px minmax(0, 1fr); align-items: center; gap: 3px; min-width: 0; min-height: 25px; font-size: var(--fs-tick); line-height: 1.5; letter-spacing: -.02em; }
.l-rag-hit > i { justify-self: stretch; text-align: center; border-radius: 3px; font: 700 var(--fs-tick)/1.45 var(--mono); font-variant-numeric: tabular-nums; color: var(--ink2); }
.l-rag-hit > span { overflow: hidden; white-space: nowrap; text-overflow: clip; border-bottom: 1px solid var(--line); }
.l-rag-hit mark { background: linear-gradient(transparent 58%, color-mix(in srgb, var(--ai) 34%, transparent) 58% 94%, transparent 94%); border: 0; box-shadow: none; text-decoration: none; color: inherit; font-weight: inherit; }
.l-rag-hit.right > i { background: var(--shu); color: var(--sheet); }
.l-rag-hit.right > span { border-bottom: 2px solid var(--shu); font-weight: 700; }
.l-rag-hit.drop { position: relative; z-index: 1; background: var(--sheet); }
.l-rag-hit.blank > span { height: 20px; border: 1px dashed var(--pencil2); border-radius: 3px; }
.wide .l-rag-hit { grid-template-columns: 24px minmax(0, 1fr) auto; gap: 6px; min-height: 28px; font-size: var(--fs-note); letter-spacing: 0; }
.l-rag-score { width: 58px; height: 11px; }
.l-rag-score::before { content: ""; display: block; width: calc(var(--v) * 100%); height: 100%; border: 1.2px solid var(--pencil2); border-radius: 2px; background: var(--hatch-ink); }
.l-rag-skip { height: 13px; padding-left: 5px; font: 700 var(--fs-tick)/13px var(--mono); color: var(--ink2); }
.l-rag-card { justify-self: start; margin-left: 14px; padding: 3px 14px 4px; border: 2px solid var(--shu); border-radius: 2px 12px 3px 4px; background: var(--shu); color: var(--sheet); font: 600 var(--fs-body)/1.4 var(--head); }
.l-rag-aimed { position: relative; }
.l-rag-aimed > span { position: absolute; right: 0; top: 0; display: flex; align-items: center; gap: 4px; font: 600 var(--fs-tick)/1 var(--head); color: var(--ai); }
.l-rag-aimed > span i { width: 13px; height: 13px; border: 2px solid var(--ai); border-radius: 50%; background: var(--ai-wash); }
.l-rag-aim { display: block; width: 100%; height: auto; max-height: 172px; overflow: visible; }
.l-rag-aim .ring { fill: none; stroke: var(--line); stroke-width: 1; }
.l-rag-aim .ask { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 2; }
.l-rag-aim .d { transition: transform .55s var(--ease); }
.l-rag-aim .d circle { r: 2.3px; fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.2; transition: r .2s; }
.l-rag-aim .d.top circle { r: 4.4px; fill: var(--pencil); stroke: var(--sheet); }
.l-rag-aim .d.right circle { r: 5px; fill: var(--shu); stroke: var(--sheet); }
/* 5枚目: 3つの順位。赤い札が、答えの文の順位。鉛筆の札は、答えの文を抜いて1位になった文 */
.l-rag-race { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
.l-rag-race .l-rag-hit { grid-template-columns: auto minmax(0, 1fr); gap: 7px; min-height: 30px; font-size: var(--fs-note); letter-spacing: 0; }
.l-rag-race .l-rag-hit > i { padding: 1px 7px 2px; font-family: var(--head); }
.l-rag-race .heads { position: relative; display: grid; grid-template-columns: 30.5% minmax(0, 1fr) 30.5%; justify-items: center; margin-bottom: -4px; }
.l-rag-race .f-cap { font-size: var(--fs-tick); color: var(--ink); white-space: nowrap; }
.l-rag-race .heads::before, .l-rag-race .heads::after { content: "＋"; position: absolute; left: 33.6%; transform: translateX(-50%); font: 700 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-rag-race .heads::after { content: "＝"; left: 67.4%; }
.l-rag-race .heads, .l-rag-ranks { justify-self: center; width: 100%; max-width: 440px; }
.l-rag-ranks { display: block; width: 100%; height: auto; overflow: visible; }
.l-rag-ranks .b { fill: none; stroke: var(--pencil2); stroke-width: 2.4; stroke-linecap: round; opacity: .5; }
.l-rag-ranks .l { fill: none; stroke: var(--shu); stroke-width: 3; stroke-linecap: round; }
.l-rag-ranks rect { fill: var(--shu); }
.l-rag-ranks text { font: 700 var(--fs-note) var(--mono); fill: var(--sheet); text-anchor: middle; }
.l-rag-ranks .foe .l { stroke: var(--pencil); stroke-width: 2; }
.l-rag-ranks .foe rect { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-rag-ranks .foe text { font: 600 var(--fs-note) var(--head); fill: var(--ink); }
.l-rag-ranks .foe.new { animation: l-rag-fade .4s ease-in; }
.l-rag-ranks.go .l { stroke-dasharray: 1; animation: l-rag-go .8s ease-in-out; } /* 左の札から、真ん中を通って、右の札へ */
.l-rag-ranks.go .t:last-child { animation: l-rag-fade .3s .55s ease-in backwards; }
.l-rag-ladders { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: 15px 6px; align-items: center; }
.l-rag-ladders .heads { margin-bottom: -8px; }
.l-rag-ladders .heads { grid-column: 2; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); justify-items: center; }
.l-rag-ladders .f-cap { color: var(--ink); white-space: nowrap; }
.l-rag-ladder { display: block; width: 100%; height: auto; }
.l-rag-ladder .b { stroke: var(--pencil2); stroke-width: 2.4; stroke-linecap: round; opacity: .6; }
.l-rag-ladder .r { fill: var(--shu); }
.l-rag-ladder text { font: 700 var(--fs-note) var(--mono); fill: var(--sheet); text-anchor: middle; }
.l-rag-ladder .l { fill: none; stroke: var(--shu); stroke-width: 2.2; stroke-linecap: round; }
/* 3節 64マスを積んだ列10本と、1問の中身 */
.l-rag-cols { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.l-rag-cols.live { cursor: pointer; }
.l-rag-cols:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }
.l-rag-col { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 1px; padding: 2px 0 1px; border: 2px solid transparent; border-radius: 4px; }
.l-rag-col > b { font: 700 var(--fs-tick)/1.3 var(--mono); font-variant-numeric: tabular-nums; color: var(--shu-ink); }
.l-rag-col > span { font: 600 var(--fs-tick)/1.35 var(--head); color: var(--ink2); }
.l-rag-col small { font: inherit; } .l-rag-col:not(.on) small { display: none; } /* 単位は、選んだ列だけに出す */
.l-rag-col > * { white-space: nowrap; }
.l-rag-col.on { border-color: var(--ai); background: var(--ai-wash); }
.l-rag-col.on > span { color: var(--ai); }
.l-rag-col.off > b { visibility: hidden; }
.l-rag-cells { display: block; width: 88%; height: auto; overflow: visible; }
.l-rag-cells rect { fill: var(--shu); stroke: var(--shu); stroke-width: .7; transition: fill .35s, stroke .35s; }
.l-rag-cells rect.m { fill: var(--sheet); stroke: var(--pencil); }
.l-rag-cells rect.l { fill: var(--sheet); stroke: var(--pencil2); opacity: .5; }
.l-rag-cells path { fill: none; stroke: var(--pencil); stroke-width: 1.25; stroke-linecap: round; }
.l-rag-cells path.out { stroke: var(--pencil2); stroke-width: .9; }
.l-rag-cells .none { fill: none; stroke: var(--pencil2); stroke-width: .9; stroke-dasharray: 3 3; opacity: 1; }
.l-rag-cells.new { animation: f-in .34s var(--ease) backwards; }
.l-rag-key { display: flex; justify-content: center; flex-wrap: wrap; gap: 0 14px; margin-top: -4px; font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-rag-key span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.l-rag-key svg { width: 12px; height: 12px; }
.l-rag-one { display: grid; grid-template-columns: minmax(0, 2.02fr) minmax(0, 1fr); gap: 6px; align-items: end; padding-top: 7px; border-top: 1.6px solid var(--pencil); }
.l-rag-pages { position: relative; display: flex; align-items: flex-end; justify-content: flex-end; gap: 2px; min-width: 0; width: 100%; height: 96px; padding: 0 3px 4px; border: 1.8px solid transparent; border-radius: var(--wob-s); background: none; color: var(--ai); }
button.l-rag-pages { border-color: var(--ai); background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); cursor: pointer; }
button.l-rag-pages:hover { background: var(--ai-wash); }
.l-rag-pages em { position: absolute; left: 7px; top: 4px; display: flex; align-items: center; gap: 5px; font: 700 var(--fs-tick)/1.3 var(--text); color: var(--ai); }
.l-rag-pages em svg { width: 16px; height: 16px; }
.l-rag-page { position: relative; flex: 0 1 21px; display: grid; justify-items: center; align-content: end; gap: 2px; height: 100%; }
.l-rag-page > i { width: 72%; height: calc(var(--v) * 64px); min-height: 1.5px; border: 1.2px solid var(--shu); border-bottom: 0; background: var(--hatch-shu); transition: height .45s var(--ease); }
.l-rag-page > small { font: 700 var(--fs-tick)/1 var(--mono); color: var(--shu-ink); white-space: nowrap; }
.l-rag-page > svg { width: 100%; height: 20px; overflow: visible; }
.l-rag-page path { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.3; }
.l-rag-page.right > i { background: var(--shu); }
.l-rag-page.right path { fill: var(--shu); stroke: var(--shu); }
.l-rag-pages.shut { height: 40px; }
.l-rag-pages.shut .l-rag-page > i { visibility: hidden; }
.l-rag-asking { display: grid; gap: 1px; min-width: 0; }
.l-rag-asking small { font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-rag-asked { display: grid; align-content: center; justify-items: center; height: 40px; border: 1.6px dashed var(--ai); border-radius: var(--wob-s); background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-rag-then { grid-column: 1 / -1; display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.l-rag-then .f-box { min-width: 0; min-height: 38px; padding-inline: 8px; }
.l-rag-then .l-rag-said { margin-right: 18px; justify-self: auto; }
.l-rag-then .f-reply-said { font-size: var(--fs-body); }
@container stage (max-width: 345px) { .l-rag-col.on > span { letter-spacing: -.07em; } .l-rag-then { gap: 5px; } .l-rag-then .f-box { padding-inline: 5px; } .l-rag-then .f-box b svg { display: none; } .l-rag-then .l-rag-said { margin-right: 14px; } .l-rag-then .l-rag-said .f-reply-said { padding-inline: 9px; font-size: var(--fs-note); } }
.l-rag-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px 14px; justify-items: center; }
.l-rag-three .f-cap { color: var(--ink); white-space: nowrap; }
.l-rag-three .f-cap b { font: 700 var(--fs-lead)/1.2 var(--mono); color: var(--shu-ink); }
/* 4節 資料から答えまで下りる、赤い糸 */
.l-rag-lanes { --k: 1; display: grid; grid-template-columns: 36px repeat(5, minmax(0, 1fr)); gap: 0 4px; }
.l-rag-side, .l-rag-lane { position: relative; display: grid; grid-template-rows: 40px calc(54px * var(--k)) calc(78px * var(--k)) calc(62px * var(--k)) 36px; row-gap: calc(10px * var(--k)); min-width: 0; }
.l-rag-side > span { align-self: center; display: grid; gap: 2px; font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-rag-side small { justify-self: start; margin-left: -1px; padding: 0 2px; border: 1.6px solid var(--ai); border-radius: 3px; font: 600 var(--fs-tick)/1.25 var(--head); color: var(--ai); letter-spacing: -.06em; }
.l-rag-who { align-self: end; display: grid; justify-items: center; margin-bottom: -4px; font: 600 var(--fs-note)/1.2 var(--head); white-space: nowrap; }
.l-rag-who small { font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-rag-cell { min-width: 0; padding: 0; border: 1.5px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); transition: background .2s; }
.l-rag-cell.shut { border-style: dashed; background: var(--cell); }
.l-rag-cell:not(:disabled) { border: 1.8px solid var(--ai); cursor: pointer; }
.l-rag-cell:not(:disabled):hover { background: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); }
.l-rag-cell.mine, .l-rag-cell.mine:hover { border: 2.6px solid var(--ai); background: var(--ai-wash); }
.l-rag-tell { position: relative; display: grid; place-items: center; min-width: 0; border: 1.8px solid var(--shu); border-radius: var(--wob-s); background: color-mix(in srgb, var(--shu-wash) 70%, var(--sheet)); font: 600 var(--fs-body)/1.3 var(--head); white-space: nowrap; }
.l-rag-tell.wait { border-style: dashed; color: var(--shu-ink); }
.l-rag-tell .maru { position: absolute; right: -5px; top: -13px; width: 24px; height: 24px; }
.l-rag-thread { position: absolute; left: 50%; top: calc(40px + 10px * var(--k)); width: calc(52px * var(--k)); height: calc(224px * var(--k)); margin-left: calc(-26px * var(--k)); overflow: visible; pointer-events: none; }
.l-rag-thread .dots { fill: var(--sheet); stroke: var(--pencil2); stroke-width: .8; }
.l-rag-thread .red { fill: var(--shu); stroke: var(--sheet); stroke-width: .8; }
.l-rag-thread .hole { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.3; stroke-dasharray: 2 1.6; }
.l-rag-thread .rungs { fill: none; stroke: var(--pencil2); stroke-width: 1.7; stroke-linecap: round; }
.l-rag-thread .out { opacity: .5; }
.l-rag-thread .gate { fill: none; stroke: var(--ai); stroke-width: 1.6; }
.l-rag-thread .rung { stroke: var(--shu); stroke-width: 4.4; stroke-linecap: round; transition: transform .45s var(--ease); }
.l-rag-thread .mine { transition: transform .45s var(--ease); }
.l-rag-thread .mine rect { fill: var(--shu); }
.l-rag-thread .mine .bar { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .45s var(--ease); }
.l-rag-thread .asked { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.2; stroke-dasharray: 2 1.6; }
.l-rag-thread .veil { fill: none; stroke: var(--shu); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 1 5; opacity: .7; }
.l-rag-thread .line { fill: none; stroke: var(--shu); stroke-width: 2.2; stroke-linecap: round; opacity: .85; }
.l-rag-thread .line.go { stroke-dasharray: 1; animation: l-rag-go .34s ease-out backwards; }
.l-rag-cuts { --k: 1; display: grid; grid-template-columns: 36px repeat(3, minmax(0, 1fr)); gap: 4px 8px; }
.l-rag-cuts .names { display: grid; grid-template-rows: repeat(3, calc(38px * var(--k))); row-gap: calc(10px * var(--k)); align-items: center; font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-rag-cuts svg { display: block; width: 100%; height: calc(134px * var(--k)); overflow: visible; }
.l-rag-cuts .f-cap { justify-self: center; font-weight: 600; color: var(--ai); white-space: nowrap; }
@container stage (max-width: 345px) { .l-rag-cuts .f-cap { font-size: var(--fs-tick); } } /* せまい画面で、となりの名札とくっつかないように */
.l-rag-cuts .band { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.3; }
.l-rag-cuts .band.on { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 2.6; }
.l-rag-cuts .dots { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.2; }
.l-rag-cuts .rungs { fill: none; stroke: var(--pencil2); stroke-width: 2.4; stroke-linecap: round; }
.l-rag-cuts .gate { fill: none; stroke: var(--ai); stroke-width: 1.6; }
.l-rag-cuts .red { fill: var(--shu); stroke: var(--shu); stroke-width: 1.2; }
.l-rag-cuts .hole { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.8; stroke-dasharray: 3 2; }
.l-rag-cuts .line { fill: none; stroke: var(--shu); stroke-width: 3; stroke-linecap: round; }

/* 確認テストの図 */
.l-rag-pack { display: flex; gap: 6px; padding: 7px 8px; border: 2px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); }
.l-rag-pack > span { padding: 4px 8px 5px; border: 1.5px solid var(--ai); border-radius: 2px 10px 3px 4px; background: var(--sheet); color: var(--ink); font: 600 var(--fs-note)/1.4 var(--head); white-space: nowrap; }
.l-rag-pack > .ask { border-style: dashed; border-radius: var(--wob-s); }
.l-rag-n { white-space: nowrap; }
.l-rag-grid { display: block; width: min(82px, (100vw - 142px) / 3); padding-top: 5px; }
.l-rag-grid .l-rag-cells { width: 100%; }
@media (max-width: 375px) { .l-rag-pack > span { font-size: var(--fs-tick); } }
@container stage (min-width: 345px) { .l-rag-lanes { --k: 1.08; } .l-rag-ladders { row-gap: 27px; } }
@container stage (min-width: 480px) { .l-rag-lanes { --k: 1.3; } .l-rag-tell { font-size: var(--fs-lead); } .l-rag-two .l-rag-hit { min-height: 29px; font-size: var(--fs-note); grid-template-columns: 20px minmax(0, 1fr); gap: 5px; } .l-rag-two.wide .l-rag-hit { grid-template-columns: 24px minmax(0, 1fr) auto; } .l-rag-q button.f-tk { font-size: var(--fs-lead); }
  .l-rag-race { gap: 13px; } .l-rag-race .l-rag-hit { font-size: var(--fs-body); } .l-rag-race .f-cap, .l-rag-race .heads::before, .l-rag-race .heads::after { font-size: var(--fs-note); }
}
@media (min-height: 700px) { @container stage (min-width: 480px) { /* パソコンの広い図では、絵も大きくする */
  .l-rag-air { height: 146px; } .l-rag-art { width: 100%; max-width: 166px; height: auto; } .l-rag-ways { row-gap: 12px; }
  .l-rag-aim { max-height: 236px; }
  .l-rag-pages { height: 146px; } .l-rag-page { flex-basis: 30px; } .l-rag-page > i { height: calc(var(--v) * 108px); } .l-rag-page > svg { height: 29px; } .l-rag-one { gap: 10px 8px; padding-top: 12px; }
  .l-rag-lanes, .l-rag-cuts { --k: 1.45; }
} }
@media (prefers-reduced-motion: reduce) { .l-rag-aim .d, .l-rag-thread * { transition: none; } .l-rag-thread .line.go, .l-rag-ranks .foe.new, .l-rag-ranks.go .l, .l-rag-ranks.go .t:last-child { animation: none; } }
`);

  /* ------------------------------------------------ この章で使う計算 */

  /** 文の並びを渡して質問し、答えと、文のどの言葉をどれだけ見たかを返す (見た量 = 答えの1つ目のトークンを出すときの、最後の層の注意の重み。4つのヘッドの平均)
      seen[文の番号][トークンの番号] は 0〜1 */
  const asker = (model) => {
    const V = M.village, tok = M.tok, memo = new Map();
    return (q, docs) => {
      const key = q + docs.join("");
      if (!memo.has(key)) {
        const prompt = V.prompt(q, docs.join("")), ids = [tok.bos, ...tok.encode(prompt)], { att, cache, logits } = model.run(ids, { inspect: true }), top = att[att.length - 1], out = [];
        for (let id = M.argmax(logits); id !== tok.eos && out.length < 20; id = M.argmax(model.step(cache, id))) out.push(id);
        let at = 2; // 〔始〕と〔資料〕の次から
        const seen = docs.map((t) => tok.encode(t).map(() => { const v = top.reduce((a, e) => a + e[ids.length - 1][at], 0) / top.length; at++; return v; }));
        memo.set(key, { said: tok.decode(out), seen });
      }
      return memo.get(key);
    };
  };

  /** 72文の資料。豆LLMの村の64文 (16人×4項目) と、越してきた2人の8文。言い方は3通りを混ぜる */
  let made, finder;
  const book = () => {
    if (made) return made;
    const V = M.village, W = V.world, r = M.rng(4), out = [], add = (who, attr, val, form) => out.push({ i: out.length, who, attr, text: V.sentence(who, attr, val, form), q: V.question(who, attr), want: V.answer(attr, val) });
    for (const who of W.names) for (const attr of V.attrs) add(who, attr, W.facts[who][attr], Math.floor(r() * 3));
    for (const [who, vals, forms] of [["山本", ["大工", "もち", "猫", "駅"], [0, 1, 2, 0]], ["本山", ["先生", "柿", "牛", "寺"], [1, 0, 0, 2]]]) V.attrs.forEach((attr, i) => add(who, attr, vals[i], forms[i]));
    return (made = out);
  };
  /** 資料から探す。words: 語句の一致 (BM25) / near: 意味の近さ (埋め込み) / both: 2つの順位を合わせる (RRF)。どれも、近い順に { it: 文, score } の並びを返す */
  const searcher = async (list) => {
    finder ??= await M.finder();
    const texts = list.map((x) => x.text), bm = new M.Bm25(texts), ix = finder.index(texts), named = (hits) => hits.map((x) => ({ score: x.score, it: list[x.i] })), memo = new Map();
    const keep = (k, f) => (q) => { if (!memo.has(k + q)) memo.set(k + q, f(q)); return memo.get(k + q); };
    return { words: keep("w", (q) => named(bm.search(q))), near: keep("n", (q) => named(ix.search(q))), both: keep("b", (q) => named(M.fuse([bm.search(q), ix.search(q)], 5))) };
  };
  const rankOf = (hits, it) => hits.findIndex((x) => x.it === it) + 1;
  /** 結果の文の書き出し。選んだ札 k が、本物の結果の札 real と同じなら「予想どおり、」。違えば、その札がどう違ったか */
  const lead = (k, real, off) => (k === real ? "予想どおり、" : off[k]);
  /** めあてが済んだか。t: 節の id とめあての id (「read.lie」) */
  const got = (t) => !!M.store.lesson("rag").tasks[t];
  /** 結果の文の、数と単位 (「42」と「問」が、2行に分かれないようにする) */
  const num = (t) => h("b.l-rag-n", t);
  /** 結果の文の中の、かぎかっこの付いた言葉 (2行に分かれないようにする) */
  const word = (t) => h("span.l-rag-n", `「${t}」`);

  /** 3節の列の数。72文から2つを合わせて探し、上から1〜10件を渡して、64問を豆LLMに解かせた値 [正解, 読み落とし] (残りは、正しい文が入らなかった)。
      first: 近い文が先頭 / last: 近い文が質問のすぐ前。1つの条件に数秒かかるので、先に計算してある。tests/walk/rag.mjs が、10件の列で、その場の計算と合うかを確かめる */
  const COUNTS = {
    first: [[37, 0], [55, 0], [64, 0], [64, 0], [64, 0], [64, 0], [64, 0], [61, 3], [47, 17], [42, 22]],
    last: [[37, 0], [55, 0], [64, 0], [64, 0], [64, 0], [64, 0], [63, 1], [63, 1], [60, 4], [63, 1]],
  };
  M.ragCounts = { COUNTS, book, searcher }; // tests/walk/rag.mjs が使う

  /* ------------------------------------------------ この章で使う小さな絵 */

  /** 64マス。下から、正解 (朱のべた塗り)・読み落とし (×)・入らなかった (鉛筆の斜線。3章の「渡していない行」と同じ印)。cols: 横に並べる数。null を渡すと、まだ決まっていない枠 */
  const CROSS = (x, y) => `M${x + 1.7} ${y + 1.7}l4.6 4.6m0 -4.6l-4.6 4.6`, SLASH = (x, y) => `M${x + 1} ${y + 7}l6 -6`; // 1マス (8×8) の左上から
  const cells = (cols) => {
    const C = 8, rows = 64 / cols, box = Array.from({ length: 64 }, (_, i) => s("rect", { x: (i % cols) * C + 0.7, y: (rows - 1 - Math.floor(i / cols)) * C + 0.7, width: C - 1.4, height: C - 1.4, rx: 1 })), cross = s("path"), slash = s("path.out"), none = s("rect.none", { x: 1, y: 1, width: cols * C - 2, height: rows * C - 2, rx: 2 });
    const el = s("svg.l-rag-cells", { viewBox: `0 0 ${cols * C} ${rows * C}`, "aria-hidden": "true", focusable: "false" }, box, cross, slash, none);
    return { el, set(x) {
      for (const e of [...box, cross, slash]) e.style.display = x ? "" : "none";
      none.style.display = x ? "none" : "";
      if (!x) return;
      const [ok, miss] = x, draw = (path, mark, from, to) => path.setAttribute("d", Array.from({ length: to - from }, (_, j) => mark(((from + j) % cols) * C, (rows - 1 - Math.floor((from + j) / cols)) * C)).join(""));
      box.forEach((e, i) => e.setAttribute("class", i < ok ? "o" : i < ok + miss ? "m" : "l"));
      draw(cross, CROSS, ok, ok + miss); draw(slash, SLASH, ok + miss, 64);
    } };
  };
  const page = () => s("svg", { viewBox: "0 0 19 20", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M1.500 1h12l4 4v14h-16z" }));
  /** 小さな紙1枚。cls: "on" 選ばれた・渡した / "ask" 質問 */
  const leaf = (x, y, w, hh, cls = "") => s("path", { class: "l-rag-leaf " + cls, d: `M${x} ${y}h${w - 4}l4 4v${hh - 4}h${-w}z` });
  /** 質問と同じ語句 (2文字より長く続く所) に、印を付けた文。fit 字に入らない文は、終わりを「…」にする */
  const marked = (text, q = "", fit = 99) => {
    const two = new Set(Array.from({ length: Math.max(0, q.length - 1) }, (_, i) => q.slice(i, i + 2))), on = [...text].map(() => false), out = [], end = text.length > fit ? fit - 2 : text.length;
    for (let i = 0; i + 1 < text.length; i++) if (two.has(text.slice(i, i + 2)) && !text.slice(i, i + 2).includes("。")) on[i] = on[i + 1] = true;
    for (let i = 0, j; i < end; i = j) { for (j = i; j < end && on[j] === on[i]; j++); out.push(on[i] ? h("mark", text.slice(i, j)) : text.slice(i, j)); }
    return [out, end < text.length && "…"];
  };
  /** 中の並びを入れかえて、前の場所から動かす。同じ data-id の要素が、同じもの */
  const slide = (box, render) => {
    const old = new Map([...box.querySelectorAll("[data-id]")].map((e) => [e.dataset.id, e.getBoundingClientRect()]));
    render();
    if (M.calm()) return;
    for (const e of box.querySelectorAll("[data-id]")) { const a = old.get(e.dataset.id), b = e.getBoundingClientRect(); e.animate(a?.width ? [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: "cubic-bezier(.3, .7, .2, 1)" }); }
  };
  /** 的。質問が真ん中で、72文の点が、近さどおりの距離に立つ (真ん中からの距離 = 1 − 近さ)。向きは、項目と人で決めてあり、変わらない */
  const target = (list) => {
    const R = 62, dots = list.map((x) => s("g.d", s("circle"))), el = s("svg.l-rag-aim", { viewBox: "-72 -66 144 132", role: "img" }, [0.34, 0.67, 1].map((k) => s("circle.ring", { r: R * k })), s("circle.ask", { r: 11 }), dots);
    return {
      el,
      set(hits, right) {
        const near = hits.filter((x) => x.score > 0.9).map((x) => x.it);
        hits.forEach((x, no) => {
          const i = x.it.i, a = (((i % 4) * (list.length / 4) + Math.floor(i / 4) + 0.5) / list.length) * Math.PI * 2 - Math.PI / 2, r = (R * (1 - x.score)) / 1.45, k = near.indexOf(x.it); // ほぼ同じ所に重なる点は、輪の中で横に並べる
          const [px, py] = k >= 0 ? [(k - (near.length - 1) / 2) * 10.5, 0] : [Math.cos(a) * r, Math.sin(a) * r];
          dots[i].style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
          dots[i].setAttribute("class", "d" + (x.it === right ? " right" : no === 0 || k >= 0 ? " top" : ""));
        });
        for (const x of hits.slice(0, 2).reverse()) el.append(dots[x.it.i]);
        el.append(dots[right.i]);
        el.setAttribute("aria-label", `的の図。真ん中の質問にいちばん近いのは「${hits[0].it.text}」。正しい文は${rankOf(hits, right)}番目に近い`);
      },
    };
  };
  /** 3つの順位の絵。左からキーワード検索・ベクトル検索・合わせた順位で、短い線の並びが、上から1〜9位の文 (この節で選べる質問では、どの札もここに収まる)。
      me: 答えの文 (赤い札に、順位) / foe: 答えの文を抜いて1位になった文 (鉛筆の札に、名前)。いなければ描かない */
  const ranks = () => {
    const X = [53.5, 175.5, 297.5], W = 23, y = (r) => 12 + (r - 1) * 24, bars = s("path.b", { d: X.map((x) => Array.from({ length: 9 }, (_, i) => `M${x - W} ${y(i + 1)}h${W * 2}`).join("")).join("") });
    const road = (cls) => { const line = s("path.l", { pathLength: 1 }), tags = X.map((x) => { const t = s("text", { x, y: 5.8 }); return { t, g: s("g.t", s("rect", { x: x - W, y: -11, width: W * 2, height: 22, rx: 3 }), t) }; }); return { el: s("g", { class: cls }, line, tags.map((a) => a.g)), line, tags, at: null }; };
    const foe = road("foe"), me = road("me"), el = s("svg.l-rag-ranks", { viewBox: `0 0 351 ${y(9) + 12}`, role: "img" }, bars, foe.el, me.el);
    /** 札と線を、順位 at (3つ。動いている途中は、間の値) の高さに置く */
    const lay = (r, at) => {
      r.at = at;
      at.forEach((v, k) => { r.tags[k].g.setAttribute("transform", `translate(0 ${y(v).toFixed(1)})`); if (r === me) r.tags[k].t.textContent = Math.round(v) + "位"; });
      const h = at.map((v) => y(v).toFixed(1));
      r.line.setAttribute("d", `M${X[0]} ${h[0]}` + [1, 2].map((k) => { const a = X[k - 1] + W, b = X[k] - W; return `H${a}C${a + 32} ${h[k - 1]} ${b - 32} ${h[k]} ${b} ${h[k]}`; }).join("") + `H${X[2]}`); // 札の後ろを通る、1本の線
    };
    let turn = 0;
    return {
      el,
      /** mine・its: 3つの順位 / name: 追い抜いた文の名前 / how: "go" 左から順に描く・"slide" 前の順位から動かす・"set" すぐ置く */
      set({ mine, its, name, label }, how) {
        const now = ++turn, slide = how === "slide" && me.at && !M.calm(), from = [me.at, foe.at];
        foe.tags.forEach((a) => { a.t.textContent = name || ""; });
        el.setAttribute("aria-label", label); el.classList.toggle("go", how === "go"); foe.el.style.display = its ? "" : "none"; foe.el.classList.toggle("new", !!(its && !foe.at && slide));
        if (!its) foe.at = null; else if (!foe.at || !slide) lay(foe, its);
        if (!slide) return lay(me, mine);
        const t0 = performance.now(), tick = () => {
          if (now !== turn || !el.isConnected) return;
          const k = Math.min(1, (performance.now() - t0) / 380), e = 1 - (1 - k) ** 3, mix = (a, b) => b.map((v, i) => a[i] + (v - a[i]) * e);
          lay(me, mix(from[0], mine)); if (its && from[1]) lay(foe, mix(from[1], its));
          if (k < 1) requestAnimationFrame(tick);
        };
        tick();
      },
    };
  };
  /** 赤い糸1本。資料の中の文 → 順位 → 渡した10件の中の場所と、見た量 → 答え、と下りる。me: 資料の何番目の文か (絵の1目盛りは1px。上から、資料 0〜54、探す 64〜142、読む 152〜214、答え 224) */
  const thread = (me) => {
    const X = (i) => 2.9 + (i % 9) * 5.2, Y = (i) => 5.2 + Math.floor(i / 9) * 5.6, RY = (r) => 71 + (Math.min(r, 15) - 1) * 4.7, DX = (j) => 1.8 + j * 4.2, rows = (a, b, no) => Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((r) => r !== no).map((r) => `M10 ${RY(r)}h32`).join("");
    const dot = s("rect", { x: X(me) - 1.7, y: Y(me) - 1.7, width: 7, height: 7.6, rx: 1 }), rungs = s("path.rungs"), out = s("path.rungs.out"), rung = s("line.rung", { x1: 10, x2: 42, y1: 0, y2: 0 });
    const docs = s("path.dots"), bar = s("rect.bar", { x: 0, y: 156, width: 3.5, height: 46 }), mine = s("g.mine", s("rect", { x: 0, y: 204, width: 3.5, height: 6.6 }), bar), lines = s("g");
    const veil = s("path.veil", { d: "M26 3V221" }); // まだ見えない道。伏せた段の中を、破線で通す
    const parts = [s("g", s("path.dots", { d: Array.from({ length: 72 }, (_, i) => (i === me ? "" : `M${X(i).toFixed(1)} ${Y(i).toFixed(1)}h3.6v4.2h-3.6z`)).join("") }), dot), s("g", s("rect.gate", { x: 5.6, y: 67, width: 40.8, height: 48.8, rx: 2.5 }), rungs, out, rung), s("g", docs, s("rect.asked", { x: 45.6, y: 197, width: 5, height: 13.6, rx: 1 }), mine)];
    return {
      el: s("svg.l-rag-thread", { viewBox: "0 0 52 224", "aria-hidden": "true", focusable: "false" }, veil, parts, lines),
      /** open: 見えている段の数 (0〜3) / x: 1件を通した結果 / go: 糸を引く動きを付ける */
      set(open, x, go) {
        parts.forEach((g, i) => { g.style.display = i < open ? "" : "none"; });
        veil.setAttribute("d", open > 2 ? "" : open && x.rank ? `M${X(me) + 1.8} ${Y(me) + 4}C${X(me) + 1.8} ${Y(me) + 26} 26 40 26 66V221` : open ? "M26 58V221" : "M26 3V221");
        dot.setAttribute("class", x.rank ? "red" : "hole");
        rungs.setAttribute("d", rows(1, 10, x.rank)); out.setAttribute("d", rows(11, 15, x.rank));
        rung.style.display = x.rank ? "" : "none"; rung.style.transform = `translateY(${RY(x.rank || 1)}px)`;
        const tall = (v) => Math.min(46, v * 62);
        docs.setAttribute("d", x.seen.map((v, j) => (j === x.at ? "" : `M${DX(j)} 204h3.5v6.6h-3.5zM${DX(j)} 202v${-tall(v)}h3.5v${tall(v)}z`)).join(""));
        mine.style.display = x.at < 0 ? "none" : "";
        const v = x.at < 0 ? 0 : x.seen[x.at], ry = RY(x.rank || 1), xc = DX(Math.max(0, x.at)) + 1.75, way = [];
        mine.style.transform = `translateX(${DX(Math.max(0, x.at))}px)`; bar.style.transform = `scaleY(${tall(v) / 46})`;
        if (x.rank) way.push(`M${X(me) + 1.8} ${Y(me) + 2}C${X(me) + 1.8} ${Y(me) + 24} 50.8 42 50.8 66V${ry - 4}Q50.8 ${ry} 43 ${ry}`);
        if (x.at >= 0) way.push(`M9 ${ry}Q1.4 ${ry} 1.4 ${ry + 5}V134C1.4 150 ${xc} 142 ${xc} ${200 - tall(v)}`);
        if (x.ok) way.push(`M${xc} 211C${xc} 220 26 213 26 223`);
        put(lines, open > 2 && way.map((d, i) => s("path.line", { class: go && !M.calm() ? "go" : null, pathLength: 1, d, style: { animationDelay: 0.3 + i * 0.26 + "s", strokeWidth: i > 1 ? 2.2 + v * 6 : null } })));
      },
    };
  };
  /** 確認テストの、小さなプロンプト。札の並び。「質問」だけは破線 */
  const pack = (...list) => h("span.l-rag-pack", list.map((x) => h("span", { class: x === "質問" ? "ask" : null }, x)));
  /** 確認テストの、64マス1枚 */
  const grid = (x) => { const c = cells(8); c.set(x); return h("span.l-rag-grid", c.el); };
  const swap = () => s("svg", { class: "f-swap", viewBox: "0 0 11 15", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M2 5l3.5-3.5L9 5M2 10l3.5 3.5L9 10" }));

  M.lesson("rag", {
    keywords: ["RAG", "ベクトル検索", "再現率"],
    goals: ["モデルが資料を覚えず、いま渡された文を読むだけだと説明できる", "キーワード検索とベクトル検索の、得意と苦手を見分けられる", "何件渡すかを、測って決められる"],
    tomorrow: ["会社が認めたAIに、答えの書いてある資料を付けて聞く。古い版は外す。", "見つからないときは、資料に出てくる言葉で聞き直す。", "答えが違ったら、渡した資料に答えがあるかを見る。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "read",
        title: "資料を付けると、答えが変わる",
        figure: "渡した資料と、豆LLMが見に行った言葉",
        cards: [
          { kind: "see", say: "豆LLM（ページの中で動く、小さな本物のモデル）に聞くと、間違えました。" },
          { kind: "see", say: "資料を付けると、答えが直りました。線の太さは、その言葉を見た量です。" },
          { kind: "guess", key: "off", say: "資料を外して、もう一度、同じことを聞きます。答えはどうなるでしょう。", options: ["大工のまま", "画家に戻る", "「ない」と答える"] },
          { kind: "touch", say: "資料の名前と仕事は、押すと変わります。答えはどうなるでしょう。", goals: [{ id: "none", t: "「ありません」と答えさせる" }, { id: "lie", t: "間違った資料を信じさせる" }] },
          { kind: "guess", key: "two", say: "食い違う資料を、2枚とも付けます。答えは、どうなるでしょう。", options: ["違いを知らせる", "片方だけ答える", "「ない」と答える"] },
          { kind: "got", say: "モデルは、渡された資料を<mark>いま読んで答える</mark>だけです。覚えてはいません。", sub: "渡し方は3つあります。多すぎて入らないときに、探して絞るのが[[rag|RAG]]です。", big: { as: "same", t: "ウェブ検索を使うときも、見つけた文章をモデルに渡して、読ませています。" }, work: "1回なら貼り、くり返し使うなら資料を入れておく機能（プロジェクトなど）、多ければ探して絞ります。" },
        ],
        async scene(ctx) {
          const st = ctx.state, model = await ctx.model("sft"), V = M.village, tok = M.tok, WHO = "正男", REAL = V.world.facts[WHO].job, Q = V.question(WHO, "job"), ask = asker(model);
          const NAMES = [WHO, "花子", "太郎"], JOBS = [REAL, ...V.world.values.job.filter((x) => x !== REAL)], doc = (who, job) => V.sentence(who, "job", job);
          st.who ??= WHO; st.job ??= REAL;
          const name = h("p.l-rag-name", F.tag("渡す"), "プロンプト"), slips = h("div.l-rag-in", name), box = F.box({ sub: "" }), said = h("div.l-rag-said"), truth = h("span.f-cap.l-rag-truth", `本当は、${REAL}`);
          const line = s("svg.l-rag-line", { "aria-hidden": "true", focusable: "false" }), foot = h("div.l-rag-foot", box.el, F.arrow({ dir: "right", len: 20, tone: "shu", seed: "rag-out" }), said, truth);
          const play = h("div.f-scene", slips, h("div.l-rag-air", F.arrow({ dir: "down", len: 72, tone: "ai", seed: "rag-in" })), foot), sum = h("div.l-rag-ways", { role: "img", "aria-label": "資料の渡し方3つ。少ないときは、その場で貼る。何度も使うときは、入れておく。多いときは、探して絞り、数枚だけをプロンプトに入れる" }, ways());
          const el = F.scene("rag-read", play, sum, line);

          /** 札1枚。文を、「は」で2行に分ける。press: { 言葉の番号: 押したときの動き } */
          const slip = (tag, text, cls, press = {}) => {
            const words = tok.split(text).map((t, i) => (press[i] ? h("button.f-tk.press", { type: "button", onclick: press[i].go, "aria-label": `${press[i].name}：${t}。押すと書きかわります` }, h("span", t), swap()) : h("b", t))), cut = tok.split(text).indexOf("は") + 1;
            return { words, el: h("div.l-rag-slip", { class: cls }, h("small", tag), h("span.l-rag-row", words.slice(0, cut)), h("span.l-rag-row", words.slice(cut))) };
          };
          let now = { docs: [], cards: [], links: [] }, run = 0;
          /** 線を引く。答えの1つ目の言葉から、見に行った言葉へ。太さが、見た量 */
          const draw = (go) => {
            const o = line.getBoundingClientRect(), from = said.querySelector(".first")?.getBoundingClientRect();
            if (!o.width || !from) return void put(line);
            const x0 = from.left + from.width / 2 - o.left, y0 = from.top - o.top - 7;
            const ends = now.links.map(({ to, v }) => { const b = to.getBoundingClientRect(); return { v, x: b.left + b.width / 2 - o.left, y: b.bottom - o.top + 5 }; });
            put(line, ends.map(({ x, y, v }) => s("path", { class: go && !M.calm() ? "go" : null, pathLength: 1, d: `M${x0} ${y0}C${x0} ${y0 - 52} ${x} ${y + 52} ${x} ${y}`, "stroke-width": 2 + v * 14 })),
              ends.map(({ x, y, v }, i) => { const side = i ? 1 : -1; return s("text", { x: (x + x0) / 2 + side * 13, y: (y + y0) / 2 + (side < 0 ? 17 : 2), "text-anchor": side < 0 ? "end" : "start" }, Math.round(v * 100) + "%"); }));
          };
          const ro = new ResizeObserver(() => draw(false)); ro.observe(el);
          ctx.signal.addEventListener("abort", () => ro.disconnect());
          document.fonts?.ready.then(() => draw(false));
          /** 図の状態を作る。docs: 付ける資料 [名前, 仕事] の並び / open: 答えまで見せる / live: 言葉が押せる / drop: 札が上から入る */
          const show = ({ docs, open = true, live = false, drop = false, go = true }) => {
            const three = docs.length > 1, text = docs.map((d) => doc(...d));
            slips.classList.toggle("three", three); slips.classList.toggle("live", live);
            const cards = text.map((t) => slip("資料", t, "", live ? { 0: { name: "名前", go: () => turn("who") }, 4: { name: "仕事", go: () => turn("job") } } : {}));
            now = { docs, cards, links: [] };
            put(slips, name, cards.length ? cards.map((c) => c.el) : h("div.l-rag-slip.gone", "資料なし"), slip("質問", Q, "ask").el);
            const me = ++run;
            if (!drop || M.calm()) return void answer(open, go);
            answer(false);
            Promise.all(cards.map((c, i) => c.el.animate([{ opacity: 0, transform: "translateY(-34px) rotate(-3deg)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: i * 120, fill: "backwards", easing: "cubic-bezier(.3, .7, .2, 1)" }).finished)).then(() => { if (me === run && !ctx.signal.aborted) answer(open); }, () => {}); // 札が着いてから答える
          };
          /** 答えと、線。open が偽なら、まだ「？」 */
          const answer = (open, go = true) => {
            if (open) for (const c of now.cards) for (const a of c.el.getAnimations()) a.finish(); // 札が落ちてくる途中で押されたら、先に着かせる (線の行き先を、動いている札で測らない)
            const { docs, cards } = now, a = ask(Q, docs.map((d) => doc(...d))), first = tok.split(a.said)[0], real = a.said === V.answer("job", REAL);
            cards.forEach((c) => c.words.forEach((w) => w.classList.remove("hit")));
            now.links = open ? cards.flatMap((c, i) => c.words.map((to, k) => ({ to, v: a.seen[i][k] })).filter((x) => x.v >= 0.05)) : [];
            now.links.forEach((x) => x.to.classList.add("hit"));
            put(said, h("span.f-reply-said", { class: !open ? "wait" : a.said.length > 8 ? "long" : null }, open ? [h("b.first", first), a.said.slice(first.length)] : "？"), open && a.said !== NONE && M.maru(real));
            truth.style.visibility = open ? "" : "hidden";
            slips.setAttribute("aria-label", `プロンプト。${docs.length ? docs.map((d) => "資料「" + doc(...d) + "」").join("、") : "資料なし"}、質問「${Q}」。豆LLMの答え：${open ? a.said : "まだ"}`);
            draw(go);
            return a;
          };
          slips.setAttribute("role", "group");
          /** 資料の名前か仕事を、次の言葉に書きかえる */
          const turn = (what) => {
            const list = what === "who" ? NAMES : JOBS;
            run++;
            st[what] = list[(list.indexOf(st[what]) + 1) % list.length];
            now.docs = [[st.who, st.job]];
            const b = now.cards[0].words[what === "who" ? 0 : 4];
            b.firstChild.textContent = st[what]; b.setAttribute("aria-label", `${what === "who" ? "名前" : "仕事"}：${st[what]}。押すと書きかわります`);
            box.run();
            const a = answer(true);
            if (a.said === NONE && what === "job" && !got("read.lie")) return ctx.result(h("i", st.who), `の仕事を変えても、答えは同じです。名前を${WHO}に戻してから、変えてください。`); // 名前が違うままでは、2つ目のめあてに届かない
            if (a.said === NONE) { ctx.done("none"); return ctx.result(h("i", st.who), "の資料では、", h("b", `「${a.said}」`), `と答えます。質問は、${WHO}の仕事です。`); }
            if (a.said === V.answer("job", REAL)) return ctx.result("資料のとおりに、", h("b", `「${a.said}」`), "と答えました。", got("read.lie") ? "" : "仕事も、変えてみてください。");
            if (a.said === V.answer("job", st.job)) ctx.done("lie");
            ctx.result(h("b", `「${a.said}」`), "と答えました。資料の間違いには、気づきません。");
          };
          const SAY = {
            off: () => { const a = ask(Q, []).said; ctx.result(lead(ctx.guess("off"), a === V.answer("job", REAL) ? 0 : a === NONE ? 2 : 1, [`${REAL}は残らず、`, "元の間違いではなく、", "「ない」とは言わず、"]), h("b", `「${a}」`), "に戻りました。資料は、豆LLMの中に残っていません。"); },
            two: () => { const a = ask(Q, [doc(WHO, REAL), doc(WHO, "医者")]).said, other = a.startsWith(REAL) ? "医者" : REAL, k = ctx.guess("two"); ctx.result(lead(k, a === NONE ? 2 : 1, ["違いには触れず、", "片方ではなく、", "「ない」ではなく、"]), h("b", `「${a}」`), "だけでした。もう1枚", k ? "の" : "は", word(other), k ? "には、触れません。" : "です。"); },
          };
          return {
            el,
            to(i, { from } = {}) {
              play.hidden = i === 5; sum.hidden = i !== 5; line.style.display = i === 5 ? "none" : "";
              if (i === 5) return;
              if (i === 0) return show({ docs: [] });
              if (i === 1) return show({ docs: [[WHO, REAL]], drop: from === 0 });
              if (i === 2) { const a = ctx.guess("off") != null; show({ docs: a ? [] : [[WHO, REAL]], go: from !== 1 }); if (a) SAY.off(); return; }
              if (i === 3) return show({ docs: [[st.who, st.job]], live: true, drop: from === 2 });
              const a = ctx.guess("two") != null; show({ docs: [[WHO, REAL], [WHO, "医者"]], open: a, drop: from === 3 && !a }); if (a) SAY.two();
            },
            async pick(key) {
              const n = ctx.at;
              box.run();
              run++;
              if (key === "two") { answer(true); return SAY.two(); }
              const c = now.cards[0]?.el;
              put(line);
              if (c && !M.calm()) try { await c.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-40px) rotate(4deg)", opacity: 0 }], { duration: 320, easing: "ease-in", fill: "forwards" }).finished; } catch {}
              if (ctx.signal.aborted || ctx.at !== n) return;
              show({ docs: [] });
              SAY.off();
            },
          };
        },
        more: { title: "プロジェクトに資料を入れたとき", html: "<p>Claudeのプロジェクトに入れた資料は、その中のすべての会話で使われます。有料プランでは、資料が増えてコンテキストウィンドウの上限に近づくと、自動でRAGの動きに切りかわります（2026年12月）。</p><p>RAGという名前は、2020年の論文で広まりました。学習した知識と、検索した知識を組み合わせる方法です。</p><p>この節の線は、答えの1つ目のトークンを出すときの、最後の層の注意の重みです（[[ch:attn]]）。質問の言葉も見ていますが、図では省きました。</p>" },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "find",
        title: "必要な文を、2つの方法で探す",
        figure: "キーワード検索の並びと、ベクトル検索の的と、2つを合わせた順位",
        cards: [
          { kind: "see", say: "72文から探します。キーワード検索は、質問と同じ語句の多い順に並べます。" },
          { kind: "guess", key: "place", say: "次は健太の仕事です。答えの書いてある赤い札は、上から何番目でしょう。", options: ["1番目", "2〜5番目", "6番目以下"] },
          { kind: "see", say: "右はベクトル検索です。意味の近い文ほど、真ん中の質問に近づきます。" },
          { kind: "touch", say: "名前と、聞くことを変えてください。右は、いつも正しいでしょうか。", goals: [{ id: "twin", t: "右で1位にならない質問を探す" }] },
          { kind: "touch", say: "2つの順位を合わせました。これで、いつも1位になるでしょうか。", goals: [{ id: "second", t: "合わせても1位でない質問を探す" }] },
          { kind: "got", say: "名前や型番は[[bm25|キーワード検索]]、言いかえは[[vectorsearch|ベクトル検索]]が強いので、<mark>両方を使います</mark>。", sub: "この村は、ベクトル検索だけで足ります。実際の資料では、合わせて取りこぼしが減った例があります。", big: { as: "partly", t: "この検索は、語順を見ず、山本と本山を間違えます。実際のベクトル検索も、型番を見落とすことがあります。" }, work: "見つからないときは、資料に出てくる言葉で聞き直します。" },
        ],
        async scene(ctx) {
          const st = ctx.state, V = M.village, list = book(), find = await searcher(list), WHO = ["健太", "花子", "太郎", "山本", "本山"], of = (who, attr) => list.find((x) => x.who === who && x.attr === attr);
          st.who ??= WHO[0]; st.attr ??= V.attrs[0];
          const ask = h("div.l-rag-q"), left = h("div.l-rag-rows"), right = h("div.l-rag-rows"), aim = target(list), wait = h("p.l-rag-card"), chart = ranks(), truth = h("div.l-rag-hit.right");
          const paneR = h("section.l-rag-pane", F.cap("ベクトル検索"), h("div.l-rag-aimed", aim.el, h("span", h("i"), "質問")), right), two = h("div.l-rag-two", h("section.l-rag-pane", F.cap("キーワード検索"), left), paneR);
          const race = h("div.l-rag-race", truth, h("div.heads", F.cap("キーワード検索"), F.cap("ベクトル検索"), F.cap("合わせた順位")), chart.el);
          const play = h("div.f-scene", ask, wait, two, race), sum = ladders(), el = F.scene("rag-find", play, sum);

          /** 並びの1行 */
          const row = (no, x, it, { q, fit, extra } = {}) => h("div.l-rag-hit", { class: x.it === it ? "right" : null, "data-id": x.it.i }, h("i", no), h("span", marked(x.it.text, q, fit)), extra);
          /** 図の状態を作る。it: 答えの文 / wide: キーワード検索だけを、大きく見せる / hide: 並びを伏せる / live: 質問が押せる / fuse: 文の並びをやめて、3つの順位だけにする (値は、ranks の how) */
          const show = (it, { wide = false, hide = false, live = false, fuse = "" } = {}) => {
            const q = it.q, W = find.words(q), N = find.near(q), B = find.both(q), at = (x) => [W, N, B].map((hits) => rankOf(hits, x)), [w, n, b] = at(it), foe = b > 1 ? B[0].it : n > 1 ? N[0].it : null, r = { w, n, b, foe, first: N[0].it };
            two.hidden = !!fuse; race.hidden = !fuse; two.classList.toggle("wide", wide); ask.classList.toggle("live", live); paneR.hidden = wide; wait.hidden = !hide; wait.textContent = it.text;
            if (!live || !ask.querySelector("button")) put(ask, live ? [["who", "名前"], ["attr", "聞くこと"]].map(([k, name]) => h("button.f-tk.press", { type: "button", "data-k": k, "data-name": name, onclick: () => turn(k) }, h("span"), swap())) : [h("small", "質問"), q]);
            if (live) ask.querySelectorAll("button").forEach((b, i) => { const t = i ? q.slice(it.who.length) : it.who; b.firstChild.textContent = t; b.setAttribute("aria-label", `${b.dataset.name}：${t}。押すと変わります`); });
            if (fuse) {
              put(truth, h("i", "答え"), h("span", marked(it.text, q)));
              const say = (x) => { const [i, j, k] = at(x); return `キーワード検索で${i}位、ベクトル検索で${j}位、合わせると${k}位`; };
              chart.set({ mine: [w, n, b], its: foe && at(foe), name: foe?.who, label: `順位の図。答えの文は、${say(it)}。${foe ? `${foe.who}の文は、${say(foe)}。` : ""}` }, fuse);
              return r;
            }
            const fit = two.clientWidth > 460 ? 14 : 11, top = 4; // top: 左の並びに出す、上からの件数
            slide(left, () => put(left, hide ? Array.from({ length: 7 }, (_, i) => h("div.l-rag-hit.blank", h("i", i + 1), h("span"))) : wide ? W.slice(0, 7).map((x, i) => row(i + 1, x, it, { q, extra: h("b.l-rag-score", { style: { "--v": x.score / 28 } }) })) : [W.slice(0, w <= top + 1 ? top + 1 : top).map((x, i) => row(i + 1, x, it, { q, fit })), w > top + 1 && [h("div.l-rag-skip", "⋮"), row(w, W[w - 1], it, { q, fit })]]));
            aim.set(N, it);
            slide(right, () => put(right, N.slice(0, 2).map((x, i) => row(i + 1, x, it, { fit }))));
            return r;
          };
          /** 質問の名前か、聞くことを、次に変える */
          const turn = (k) => {
            const all = k === "who" ? WHO : V.attrs;
            st[k] = all[(all.indexOf(st[k]) + 1) % all.length];
            tell(show(of(st.who, st.attr), { live: true, fuse: ctx.at === 4 && "slide" }));
          };
          /** いまの絵を、めあてと結果の文に写す。探しているあいだは、次の手も添える */
          const tell = (r) => {
            const next = (g) => (got("find." + g) ? "" : "ほかの名前でも、試してください。");
            if (ctx.at === 4) {
              if (r.b > 1) { ctx.done("second"); return ctx.result("合わせると", num(`${r.b}位`), `です。1位は、どちらでも上のほうにいた、${r.foe.who}の文です。`); }
              return ctx.result("合わせると", num("1位"), "です。", next("second") || (r.w > 1 ? `キーワード検索だけなら、${r.w}位でした。` : r.n > 1 ? `ベクトル検索だけなら、${r.n}位でした。` : "どちらの検索でも、1位でした。"));
            }
            if (r.n > 1) { ctx.done("twin"); return ctx.result("右の1位は、", h("b", r.first.who), "の文です。よく似た名前を、取り違えました。"); }
            ctx.result(...(r.w === 1 ? ["左も右も、正しい文が", num("1位"), "です。"] : [`左では${r.w}位でした。右は、言い方が違っても`, num("1位"), "です。"]), next("twin"));
          };
          const SAY = () => { const it = of("健太", "job"), w = rankOf(find.words(it.q), it), same = marked(it.text, it.q)[0].filter((x) => x.nodeType).flatMap((x, i) => [i ? "と" : "", word(x.textContent)]); ctx.result(lead(ctx.guess("place"), w === 1 ? 0 : w < 6 ? 1 : 2, ["1番目ではなく、", "もっと下の、", "もっと上の、"]), num(`${w}番目`), "です。質問と同じ語句が、", ...same, "くらいしかありません。"); };
          return {
            el,
            to(i, { from } = {}) {
              play.hidden = i === 5; sum.hidden = i !== 5;
              if (i === 0) show(of("花子", "job"), { wide: true });
              else if (i === 1) { const a = ctx.guess("place") != null; show(of("健太", "job"), { wide: true, hide: !a }); if (a) SAY(); }
              else if (i === 2) show(of("健太", "job"));
              else if (i < 5) { const r = show(of(st.who, st.attr), { live: true, fuse: i === 4 && (from === 3 ? "go" : "set") }); if ((i === 3 ? r.n : r.b) > 1) tell(r); } // 前のカードで選んだ質問が、もう当てはまるとき
            },
            pick() { // 待っていた札が、並びの中の場所へ下りる
              const a = wait.getBoundingClientRect();
              show(of("健太", "job"), { wide: true });
              const r = left.querySelector(".right"), b = r.getBoundingClientRect();
              if (!M.calm()) { // 札の文字は、並びの文と左端がそろっている
                r.classList.add("drop");
                r.animate([{ transform: `translateY(${a.top - b.top}px)` }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(.3, .7, .2, 1)" }).finished.then(() => r.classList.remove("drop"), () => {});
              }
              SAY();
            },
          };
        },
        more: { title: "ベクトル検索だけで足りるか", html: "<p>この村だけなら、足ります。正しい文が1位になるのは、72問のうち、ベクトル検索だけで68問、合わせると42問です。村の問いと答えで練習した検索だからです。</p><p>実際の資料で、合わせる効果を測った例があります（Anthropic、2024年）。資料を[[chunk|チャンク]]という小さな文章に切り、説明を足して2つを合わせると、必要なチャンクが上位20件に入らない割合が、平均5.7%から2.9%に減りました。150件を[[rerank|並べ直し（リランキング）]]で20件に絞ると、1.9%です。自社の試験なので、自分の資料でも測ります。</p>" },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "count",
        title: "何件渡すかを、測って決める",
        figure: "64問の結果を、件数ごとに積んだ列",
        cards: [
          { kind: "see", say: "1マスが1問です。2つの検索を合わせて3件を渡すと、64問とも正解でした。" },
          { kind: "guess", key: "ten", say: "豆LLMの練習は、5件まででした。10件渡すと、正解は何問でしょう。", options: ["64問", "60問くらい", "40問くらい"] },
          { kind: "touch", say: "列を押すと、下の例の中身が変わります。棒の高さは、その文を見た量です。", goals: [{ id: "turn", t: "読み落としが始まる件数を探す" }, { id: "fall", t: "例の答えが×に変わる件数を探す" }] },
          { kind: "touch", say: "10件のまま、読み落としを減らします。文の並びを押すと、順番が逆になります。", goals: [{ id: "order", t: "10件のまま読み落としを1問に" }] },
          { kind: "got", say: "渡す文は、少なすぎても多すぎても正解が減るので、<mark>測って決めます</mark>。", sub: "渡した中に正しい文が入る割合が[[recall|再現率]]です。", big: { as: "partly", t: "豆LLMは、練習の2倍の長さで崩れました。2025年の報告では、大きなモデルも長いほど不安定でした。" }, work: "答えの分かっている質問をいくつか用意し、正解を数えます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, model = await ctx.model("sft"), list = book(), find = await searcher(list), ask = asker(model), it = list.find((x) => x.who === "幸子" && x.attr === "home"), hits = find.both(it.q).map((x) => x.it);
          let k = 3, order = "first", till = 3, live = false;
          const cols = COUNTS.first.map((_, i) => { const c = cells(4), n = h("span"); return { c, n, el: h("div.l-rag-col", h("b", n, h("small", "問")), c.el, h("span", i + 1, h("small", "件"))) }; });
          const chart = h("div.l-rag-cols", { role: "slider", "aria-label": "渡す件数", "aria-valuemin": 1, "aria-valuemax": 10 }, cols.map((c) => c.el));
          const mini = (cls) => { const e = s("svg", { viewBox: "0 0 8 8", "aria-hidden": "true" }, s("rect", { class: cls, x: 0.7, y: 0.7, width: 6.6, height: 6.6, rx: 1 }), cls !== "o" && s("path", { class: cls === "l" && "out", d: (cls === "m" ? CROSS : SLASH)(0, 0) })); e.classList.add("l-rag-cells"); return e; };
          const key = h("p.l-rag-key", h("span", mini("o"), "正解"), h("span", mini("m"), "読み落とし"), h("span", mini("l"), "入らなかった"));
          const spot = h("div"), said = h("div.l-rag-said"), one = h("div.l-rag-one", { role: "group" }, spot, h("div.l-rag-asking", h("small", "例の1問"), h("div.l-rag-asked", "幸子の家は？")), h("div.l-rag-then", F.box({ sub: "" }).el, F.arrow({ dir: "right", len: 18, tone: "shu", seed: "rag-one" }), said));
          spot.style.cssText = "min-width: 0; align-self: end";
          const play = h("div.f-scene", chart, key, one), sum = three(), el = F.scene("rag-count", play, sum);

          /** 例の1問に、いまの件数と並べ方で渡す文と、豆LLMの答え */
          const inside = () => {
            const docs = hits.slice(0, k); if (order === "last") docs.reverse();
            const a = ask(it.q, docs.map((x) => x.text)), seen = a.seen.map((q) => q.reduce((x, y) => x + y, 0));
            return { docs, seen, said: a.said, mine: seen[docs.indexOf(it)] };
          };
          let pages = null;
          /** 下の「1問の中身」を描く。open: 棒と答えまで見せる / flip: 並びが押せる */
          const draw = (open, flip) => {
            const x = inside();
            if (!pages || (pages.tagName === "BUTTON") !== flip) put(spot, (pages = h(flip ? "button.l-rag-pages" : "div.l-rag-pages", { type: flip ? "button" : null, onclick: flip ? turn : null })));
            const had = new Map([...pages.querySelectorAll(".l-rag-page")].map((e) => [e.dataset.id, e]));
            slide(pages, () => put(pages, flip && h("em", F.icon("flip"), "並びを逆に"), x.docs.map((d) => { const e = had.get(String(d.i)) || h("div.l-rag-page", { "data-id": d.i, class: d === it ? "right" : null, style: { "--v": 0 } }, d === it && h("small"), h("i"), page()); return e; })));
            pages.classList.toggle("shut", !open);
            const paint = () => x.docs.forEach((d, i) => { const e = pages.querySelector(`[data-id="${d.i}"]`); e?.style.setProperty("--v", open ? x.seen[i] : 0); if (d === it) e.querySelector("small").textContent = open ? Math.round(x.seen[i] * 100) + "%" : ""; });
            pages.offsetWidth; paint();
            const real = x.said === it.want;
            put(said, h("span.f-reply-said", { class: open ? null : "wait" }, open ? x.said : "？"), open && M.maru(real));
            const words = `質問「${it.q}」に、${k}件を渡したとき。答えの書いてある文は${order === "first" ? "先頭" : "質問のすぐ前"}` + (open ? `で、見た量は${Math.round(x.mine * 100)}%。答え：${x.said}` : "");
            one.setAttribute("aria-label", words); if (flip) pages.setAttribute("aria-label", words + "。押すと、並びが逆になります");
            return x;
          };
          /** 上の列を塗る。pop: 新しく出た列を、左から順に見せる */
          const paint = (pop) => {
            cols.forEach((c, i) => {
              const x = i < till ? COUNTS[order][i] : null, had = !c.el.classList.contains("off");
              c.c.set(x); c.n.textContent = x ? x[0] : 0; c.el.classList.toggle("off", !x); c.el.classList.toggle("on", i + 1 === k);
              c.c.el.classList.toggle("new", !!(pop && x && !had)); c.c.el.style.animationDelay = pop && !had ? (i - pop) * 90 + "ms" : "";
            });
            const x = COUNTS[order][k - 1];
            chart.classList.toggle("live", live); chart.tabIndex = live ? 0 : -1; chart.setAttribute("aria-disabled", String(!live)); chart.setAttribute("aria-valuenow", k);
            chart.setAttribute("aria-valuetext", k <= till ? `${k}件。64問のうち、正解${x[0]}問、読み落とし${x[1]}問、入らなかった${64 - x[0] - x[1]}問` : `${k}件。まだ`);
          };
          /** いまの絵が、めあてに当てはまるかを見る */
          const judge = (x) => {
            if (ctx.at === 3) return void (order === "last" && k === 10 && ctx.done("order"));
            if (k === COUNTS.first.findIndex((q) => q[1]) + 1) ctx.done("turn");
            if (x.said !== it.want && k > 1 && ask(it.q, hits.slice(0, k - 1).map((q) => q.text)).said === it.want) ctx.done("fall");
          };
          /** 件数を選ぶ。drag: なぞっている途中 (同じ列の上では、描き直さない) */
          const pickK = (n, drag) => {
            n = Math.max(1, Math.min(10, n));
            if (!live || (n === k && drag)) return;
            k = n; st.k = n; paint();
            const x = draw(true, ctx.at === 3), [ok, miss] = COUNTS[order][k - 1], lost = 64 - ok - miss, v = Math.round(x.mine * 100) + "%";
            judge(x);
            if (lost) ctx.result(h("i", `${k}件`), "では、", num(`${lost}問`), "で、正しい文が入りませんでした。");
            else if (miss) ctx.result(h("i", `${k}件`), "では、", num(`${miss}問`), "で読み落としました。例の答え", x.said === it.want ? `は合っていて、赤い棒は${v}です。` : `も×で、赤い棒は${v}です。`);
            else ctx.result(h("i", `${k}件`), "では、", num("64問とも正解"), `です。例の赤い棒は、${v}です。`);
          };
          /** 文の並びを、逆にする */
          const turn = () => {
            order = order === "first" ? "last" : "first"; st.order = order;
            paint(); judge(draw(true, true));
            const miss = COUNTS[order][k - 1][1], was = COUNTS[order === "last" ? "first" : "last"][k - 1][1];
            ctx.result(order === "last" ? "近い文を、質問のすぐ前に置くと、読み落としは" : "近い文を先頭に戻すと、読み落としは", num(`${miss}問`), order === "first" ? "です。" : miss === was ? "のままです。" : `です（前は${was}問）。`);
          };
          let going = false; // なぞっている途中か
          const at = (e) => { const b = chart.getBoundingClientRect(); return Math.floor(((e.clientX - b.left) / b.width) * 10) + 1; };
          F.drag(chart, (e) => { pickK(at(e), going); going = true; }, { can: () => live, start: () => (going = false) });
          chart.addEventListener("keydown", (e) => { const to = { ArrowRight: k + 1, ArrowUp: k + 1, ArrowLeft: k - 1, ArrowDown: k - 1, Home: 1, End: 10 }[e.key]; if (to == null || !live) return; e.preventDefault(); e.stopPropagation(); pickK(to); });
          const SAY = () => ctx.result(["64問ではなく、", "もっと減って、", "予想どおり、"][ctx.guess("ten")], num(`${COUNTS.first[9][0]}問`), "です。文は渡したのに、残りの", num(`${COUNTS.first[9][1]}問`), "は読み落としました。");
          // 例の答えを、件数と並べ方の全部について、空いた時間に計算しておく
          M.slowly([...Array(20).keys()], (i) => { const d = hits.slice(0, (i >> 1) + 1).map((x) => x.text); return ask(it.q, i % 2 ? d.reverse() : d).said; }, { signal: ctx.signal });
          return {
            el,
            to(i, { from } = {}) {
              play.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 4) return;
              const a = ctx.guess("ten") != null, open = i !== 1 || a;
              till = i === 0 || !open ? 3 : 10; live = i > 1; order = i === 3 ? st.order || "first" : "first"; k = i === 0 ? 3 : i === 2 ? st.k || 10 : 10;
              paint(i === 0 && from == null ? 0.01 : 0);
              const x = draw(open, i === 3);
              if (i > 1) judge(x);
              if (i === 1 && a) SAY();
            },
            pick() { till = 10; paint(3); draw(true, false); SAY(); },
          };
        },
        more: { title: "丸ごと渡すか、絞って渡すか", html: "<p>2024年に、Gemini 1.5 ProやGPT-4oなどを、9種類の課題で比べた研究があります。平均では、丸ごと渡すほうが成績がよく、費用は、絞るほうがずっと安くすみました。ただし、モデルと資料の長さによって、優劣が入れかわるという報告（2025年）もあります。</p><p>コンテキストウィンドウに入りきって、あまり変わらない資料は、丸ごと渡します。多いか、よく変わるなら、絞ります。文をどこに置くと読み落としにくいかも、モデルで違います。読み落としと、長さと費用の関係は、[[ch:window]]にあります。</p>" },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "fix",
        deep: true,
        title: "どこでつまずいたかを見つける",
        figure: "資料から答えまで下りる、5本の赤い糸",
        cards: [
          { kind: "see", say: "1つのRAGで、5件聞きました。答えは、どれも「資料にはありません。」です。" },
          { kind: "guess", key: "add", say: "抜けている文を、資料に書き足します。5件のうち、何件が直るでしょう。", options: ["1件", "3件", "5件とも"] },
          { kind: "touch", say: "赤い糸は、答えのある文の行方です。切れた段を押すと、そこを直します。", goals: [{ id: "all", t: "残りの4件も、答えまで通す" }] },
          { kind: "got", say: "間違いは、<mark>資料・探し方・読み方の順に</mark>見て、最初に切れた所を直します。", sub: "検索をツール（[[no:agent]]）として渡すと、モデルが自分で探し直せます。", big: { as: "same", t: "2024年の論文は、RAGの失敗を7つに分けました。初めの3つは、モデルが答えを書く前に起きます。" }, work: "AIの答えが違うときは、まず、渡した資料に答えがあるかを見ます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, model = await ctx.model("sft"), ask = asker(model), all = book(), K = 10, NEW = "花子", STAGES = [["add", "資料"], ["find", "探す"], ["order", "読む"]];
          const lost = all.find((x) => x.who === NEW && x.attr === "job"), full = await searcher(all), short = await searcher(all.filter((x) => x !== lost)), memo = new Map();
          st.fixed ??= {};
          /** 1件を、仕組みに通す。どれも、キーワード検索の上から10件を、近い順に渡す。added: 抜けていた文を書き足したか / fix: "find" 2つを合わせて探す・"order" 近い文を質問のすぐ前へ */
          const solve = (it, added, fix = "") => {
            const key = it.i + "|" + added + "|" + fix;
            if (!memo.has(key)) {
              const hits = (added ? full : short)[fix === "find" ? "both" : "words"](it.q).map((x) => x.it), docs = hits.slice(0, K);
              if (fix === "order") docs.reverse();
              const a = ask(it.q, docs.map((x) => x.text));
              memo.set(key, { rank: hits.indexOf(it) + 1, at: docs.indexOf(it), seen: a.seen.map((q) => q.reduce((x, y) => x + y, 0)), said: a.said, ok: a.said === it.want });
            }
            return memo.get(key);
          };
          const lanes = [["美咲", "pet", "動物"], ["一郎", "home", "家"], [NEW, "job", "仕事"], ["千代", "pet", "動物"], ["直子", "home", "家"]].map(([who, attr, about]) => {
            const it = all.find((x) => x.who === who && x.attr === attr), line = thread(it.i), tell = h("div.l-rag-tell", { role: "img" }), l = { who, it, line, tell };
            l.cells = STAGES.map(([id]) => h("button.l-rag-cell", { type: "button", onclick: () => press(l, id) }));
            l.el = h("div.l-rag-lane", { role: "group", "aria-label": it.q }, h("b.l-rag-who", who, h("small", about)), l.cells, tell, line.el);
            return l;
          });
          const play = h("div.l-rag-lanes", h("div.l-rag-side", { "aria-hidden": "true" }, h("span"), h("span", "資料"), h("span", "探す", h("small", K + "件")), h("span", "読む"), h("span", "答え")), lanes.map((l) => l.el)), sum = cuts(), el = F.scene("rag-fix", play, sum);

          let open = 0, added = false, live = false, seq = 0, fixes = {}; // fixes: いまの図に当てはめる直し方。1〜2枚目では、直す前の5件を見せるので空にする
          const now = (l) => solve(l.it, added, fixes[l.who]), left = () => lanes.filter((l) => l.who !== NEW && !st.fixed[l.who]).length;
          /** 1本を描く。x が null なら、まだ「？」 */
          const paint = (l, x, go) => {
            put(l.tell, x ? (x.said === NONE ? "ない" : M.tok.split(x.said)[0]) : "？", x && M.maru(x.ok));
            l.tell.classList.toggle("wait", !x); l.tell.setAttribute("aria-label", "答え：" + (x ? x.said : "まだ"));
            if (x) l.line.set(open, x, go);
            const v = x && x.at >= 0 ? Math.round(x.seen[x.at] * 100) : 0, what = x && [x.rank ? "答えの文は、ある" : "答えの文は、ない", x.rank ? `答えの文は${x.rank}番目。渡す${K}件${x.at < 0 ? "に入らない" : "に入る"}` : "答えの文は、見つからない", x.at < 0 ? "答えの文は、渡っていない" : `答えの文を見た量は${v}%。${x.ok ? "答えに届いた" : "答えに届いていない"}`];
            l.cells.forEach((b, i) => {
              const seen = i < open; b.disabled = !live; b.classList.toggle("shut", !seen); b.classList.toggle("mine", seen && (l.who === NEW ? added && i === 0 : fixes[l.who] === STAGES[i][0]));
              b.setAttribute("aria-label", `${l.who}、${STAGES[i][1]}。${seen && x ? what[i] : "まだ見えない"}`);
            });
          };
          /** 5本を、計算の済んだものから順に描く */
          const draw = async (go) => {
            const me = ++seq;
            for (const l of lanes) if (!memo.has(l.it.i + "|" + added + "|" + (fixes[l.who] || ""))) paint(l, null);
            await M.slowly(lanes, (l) => { if (me === seq) paint(l, now(l), go); }, { signal: ctx.signal });
            return me === seq && !ctx.signal.aborted;
          };
          /** 段を押す。そこが切れた所なら直り、違えば、なぜ効かないかを出す (どちらも、本当に通してみた結果) */
          const press = (l, id) => {
            if (!live) return;
            const was = now(l), who = h("i", l.who);
            if (was.ok) return ctx.result(who, "は、もう答えまで届いています。");
            if (id === "add") return ctx.result(who, "の文は、もう資料にあります。書き足しても、答えは同じです。");
            const x = solve(l.it, added, id);
            if (!x.ok) return ctx.result(who, id === "find" ? "の文は、もう渡した10件に入っています。探し方を変えても、答えは同じです。" : "の文は、渡した10件にありません。並べる順を変えても、答えは同じです。");
            st.fixed[l.who] = id; paint(l, x, true);
            ctx.count("all", `${4 - left()}/4`);
            if (!left()) ctx.done("all");
            const pct = (q) => Math.round(q.seen[q.at] * 100) + "%";
            ctx.result(...(id === "find" ? ["2つを合わせて探すと、", who, "の文は", num(`${was.rank}位から${x.rank}位`), "へ。答えに届きました。"] : ["質問のすぐ前へ動かすと、", who, "の文を見た量は", num(`${pct(was)}から${pct(x)}`), "へ。答えに届きました。"]));
          };
          const SAY = () => { const n = lanes.filter((l) => solve(l.it, true).ok).length; ctx.result(lead(ctx.guess("add"), [1, 3, 5].indexOf(n), ["1件ではなく、", "3件ではなく、", "5件ともではなく、"]), num(`${n}件`), `だけです。ほかの${lanes.length - n}件の文は、もう資料にありました。`); };
          return {
            el,
            to(i, { from } = {}) {
              play.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 3) return void seq++;
              const a = i === 1 && ctx.guess("add") != null;
              live = i === 2; added = live || a; open = live ? 3 : a ? 1 : 0; fixes = live ? st.fixed : {};
              if (live) ctx.count("all", `${4 - left()}/4`);
              draw(from === 1 && live);
              if (a) SAY();
            },
            async pick() {
              added = true; open = 1;
              const l = lanes.find((x) => x.who === NEW);
              if (!(await draw(false))) return;
              if (!M.calm()) l.line.el.querySelector(".red")?.animate([{ transform: "translateY(-46px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.3, .7, .2, 1)" });
              SAY();
            },
          };
        },
        more: { title: "RAGを使った製品でも、間違いは残る", html: "<p>2024年の評価では、RAGを使う法律調査の製品でも、回答の17〜33%に、誤った記述か、挙げた出典が実は裏づけていない記述がありました。誤った前提をわざと混ぜた質問も含む試験で、いまの製品の値ではありません。出典が付いていても、開いて、本当にそう書いてあるかを確かめます。</p><p>この節の5件は、同じRAGに聞いています。資料からキーワード検索で探し、上から10件を、近い順に渡しました。「質問の近くへ」は、豆LLMで効いた直し方です。よい場所は、モデルで違います。</p>" },
      },
    ],
    quiz: [
      { id: "old", type: "tap", layout: "col", q: "昨日、規程を渡しました。新しい会話で今年の日当を聞くなら、何を渡しますか。", note: "プロンプトの図を1つ押してください。", parts: [
        { name: "質問だけ", fig: () => pack("質問"), why: "昨日の会話で渡した規程は、モデルの中に残っていません。それらしい額を作って答えるおそれがあります。" },
        { name: "去年の規程と、質問", fig: () => pack("去年の規程", "質問"), why: "渡された資料のとおりに、去年の額を答えます。資料が古いことに、気づくとは限りません。" },
        { name: "今年の規程と、質問", ok: true, fig: () => pack("今年の規程", "質問"), why: "モデルは、いま渡された資料を読んで答えます。新しい会話では、資料も渡し直します。" },
        { name: "去年と今年の規程と、質問", fig: () => pack("去年の規程", "今年の規程", "質問"), why: "食い違う資料を渡すと、片方だけを答えることがあります。どちらになるか分からないので、古い版は外します。" },
      ] },
      { id: "way", type: "sort", q: "資料の渡し方を、場面ごとに選んでください。", bins: ["その場で貼る", "入れておく", "探して絞る"], items: [
        { t: "今日届いた家電の説明書で、1つだけ確かめたい", bin: 0, why: "1回きりで、量も少ないので、その場で付ければ済みます。" },
        { t: "自分の係の手順書3冊に、毎日くり返し質問する", bin: 1, why: "何度も使い、入りきる量です。資料を入れておく機能（プロジェクトなど）を使うと、毎回付けずに済みます。" },
        { t: "全社の規程と議事録、数千件の中から答えさせる", bin: 2, why: "多すぎて、丸ごとは入りません。質問のたびに探して、関係のある所だけを渡します。" },
      ] },
      { id: "code", q: "「TS-999」をベクトル検索で探すと、似た番号ばかりです。どうしますか。", options: [
        { t: "キーワード検索も合わせて使う", ok: true, why: "番号は、同じ文字があるかで探すほうが確かです。2つを合わせると、どちらの得意も生かせます。" },
        { t: "番号を外して、言葉だけで探す", why: "番号がなくなると、よけいに見分けられません。" },
        { t: "質問の文を、長くていねいに書く", why: "番号の小さな違いは、意味の近さに出にくいままです。よく似た番号が、上に残ります。" },
        { t: "渡す件数を、できるだけ増やす", why: "よく似た番号の文書も、いっしょに増えます。渡す文が多いと、読み落としや費用も増えやすくなります。" },
      ] },
      { id: "near", type: "tap", layout: "row", q: "質問に合う文を、質問のすぐ前へ動かすと、正解が増えるのはどれですか。", note: "64問ずつの結果です。赤は正解、×は読み落とし、斜線は正しい文が入らなかった質問です。1つ押してください。", parts: [
        { name: "左（正解37問、入らなかった27問）", fig: () => grid(COUNTS.first[0]), why: "斜線のマスは、正しい文が渡っていない質問です。順番を変えても、ない文は読めません。渡す件数か、探し方を変えます。" },
        { name: "真ん中（正解47問、読み落とし17問）", ok: true, fig: () => grid(COUNTS.first[8]), why: `×のマスは、文が渡っているので、置く場所が効きます。豆LLMで、質問のすぐ前へ動かすと、正解は${COUNTS.last[8][0]}問に増えました。` },
        { name: "右（正解55問、入らなかった9問）", fig: () => grid(COUNTS.first[1]), why: "残りの9問は、正しい文が渡っていない質問です。順番を変えるよりも、渡す件数を増やすほうが効きます。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIに社内の規程を覚えさせるには、どうすればいい？」と聞かれました。2〜3文で説明してください。",
      points: ["モデルは資料を覚えず、いま渡された文を読んで答えている", "少なければ貼るか入れておき、多ければ、探して絞った文を渡す", "答えが違うときは、渡した文に答えがあるかを、まず見る"],
      model: "覚えさせるのではなく、質問といっしょに規程を渡して、その場で読ませます。量が少なければ貼るか、資料を入れておく機能を使い、多ければ、質問のたびに探して、関係のある所だけを渡します。答えが違うときは、まず、渡した文に答えがあるかを見ます。",
    },

    sources: [
      { t: "Lewis ほか（2020）, Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks（RAGという名前を広めた論文）", u: "https://arxiv.org/abs/2005.11401" },
      { t: "Anthropic（2024）, Introducing Contextual Retrieval（型番の取りこぼしと、2つの検索の併用、並べ直しの効果）", u: "https://www.anthropic.com/research/contextual-retrieval" },
      { t: "Thakur ほか（2021）, BEIR（検索の方法を広く比べた評価。再現率の定義）", u: "https://arxiv.org/abs/2104.08663" },
      { t: "Li ほか（2024）, Retrieval Augmented Generation or Long-Context LLMs?（丸ごと渡す方法との比較）", u: "https://arxiv.org/abs/2407.16833" },
      { t: "Li ほか（2025）, LaRA（モデルと長さで、優劣が入れかわること）", u: "https://arxiv.org/abs/2502.09977" },
      { t: "Chroma（2025）, Context Rot（18のモデルで、渡す長さの影響を調べた報告）", u: "https://www.trychroma.com/research/context-rot" },
      { t: "Barnett ほか（2024）, Seven Failure Points When Engineering a Retrieval Augmented Generation System（失敗の7つの分け方）", u: "https://arxiv.org/abs/2401.05856v1" },
      { t: "Magesh ほか（2024）, Hallucination-Free? Assessing the Reliability of Leading AI Legal Research Tools（法律調査の製品の評価）", u: "https://arxiv.org/abs/2405.20362" },
      { t: "Anthropic, プロジェクトの作り方と使い方（資料が、中のすべての会話で使われること）", u: "https://support.claude.com/en/articles/9519177-how-can-i-create-and-manage-projects" },
      { t: "Anthropic, プロジェクトのRAG（資料が増えると、自動で切りかわること）", u: "https://support.claude.com/en/articles/11473015-retrieval-augmented-generation-rag-for-projects" },
      { t: "Anthropic, Web search tool（検索の結果が、モデルに渡されること）", u: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool" },
    ],
  });

  /** 1節のまとめの図: 渡し方3つ。左ほど少なく、右ほど多い。プロンプトに入る枚数は、右でも少ない */
  function ways() {
    const W = 104, P = M.pen("rag-ways"), one = (pile, n) => s("svg.l-rag-art", { viewBox: `0 0 ${W} 122`, width: W, height: 122, "aria-hidden": "true", focusable: "false" }, pile, M.stroke(P.arrow(W / 2, 65, W / 2, 82, 7), "ai"), s("rect.frame", { x: 1.5, y: 87, width: W - 3, height: 33.5, rx: 3 }), Array.from({ length: n }, (_, i) => leaf(8 + i * 15.5, 94, 12.5, 19, "on")), leaf(W - 23, 94, 15, 19, "ask"));
    return [
      one(leaf(44, 38, 16, 22, "on"), 1),
      one([s("path.fold", { d: "M14 60V24h24l6 7h46v29z" }), [0, 1, 2, 3].map((i) => leaf(21 + i * 16, 36, 13, 19, "on"))], 4),
      one(Array.from({ length: 32 }, (_, i) => leaf(3 + (i % 8) * 12.4, 1 + Math.floor(i / 8) * 15.4, 10, 13, [10, 13, 27].includes(i) ? "on" : "")), 3),
      F.cap("その場で貼る"), F.cap("入れておく"), F.cap("探して絞る"),
    ];
  }

  /** 2節のまとめの図: 正しい文の順位の動き。左から、キーワード検索・ベクトル検索・合わせた順位 */
  function ladders() {
    const art = (at) => { const X = [44, 132, 220], y = (r) => 10 + (r - 1) * 6.4; return s("svg.l-rag-ladder", { viewBox: "0 0 264 59", "aria-hidden": "true", focusable: "false" }, X.map((x, k) => [Array.from({ length: 7 }, (_, i) => s("line.b", { x1: x - 21, x2: x + 21, y1: y(i + 1), y2: y(i + 1) })), s("rect.r", { x: x - 22, y: y(at[k]) - 9.5, width: 44, height: 19, rx: 3 }), s("text", { x, y: y(at[k]) + 5.8 }, at[k] + "位")]), [0, 1].map((k) => { const a = X[k] + 22, b = X[k + 1] - 22, p = y(at[k]), q = y(at[k + 1]); return s("path.l", { d: `M${a} ${p}C${a + 18} ${p} ${b - 18} ${q} ${b} ${q}` }); })); };
    return h("div.l-rag-ladders", { role: "img", "aria-label": "正しい文の順位の図。言い方が違うときは、キーワード検索で7位、ベクトル検索で1位、合わせると1位。名前が似ているときは、キーワード検索で1位、ベクトル検索で2位、合わせると1位" },
      h("div.heads", F.cap("キーワード"), F.cap("ベクトル"), F.cap("合わせる")), h("span.f-cap", "言い方が", h("br"), "違う"), art([7, 1, 1]), h("span.f-cap", "名前が", h("br"), "似ている"), art([1, 2, 1]));
  }

  /** 3節のまとめの図: 1件・3件・10件の64マス */
  function three() {
    const one = (x) => { const c = cells(8); c.set(x); return c.el; };
    return h("div.l-rag-three", { role: "img", "aria-label": "件数ごとの64問の図。1件では正解37問で、27問は正しい文が入らなかった。3件では64問とも正解。10件では正解42問で、22問は読み落とした" },
      [[1, "入らない"], [3, "ちょうどよい"], [10, "読み落とす"]].map(([k, t]) => { const x = COUNTS.first[k - 1]; return h("div.l-rag-pane", h("span.f-cap", `${k}件　`, h("b", x[0]), "問"), one(x), F.cap(t)); }));
  }

  /** 4節のまとめの図: 糸が切れる所と、そこの直し方。左から、資料にない・10件に入らない・渡したのに読めていない */
  function cuts() {
    const sheet = (x, y, w, hh) => `M${x} ${y}h${w}v${hh}h${-w}z`, one = (at) => {
      const dots = Array.from({ length: 6 }, (_, i) => (i === 3 ? "" : sheet(12 + i * 13, 13, 9, 12))).join(""), rung = at === 1 ? 79 : 56, bars = [0, 1, 2, 3, 4].map((i) => (i === 0 && at === 2 ? "" : sheet(18 + i * 12, 121, 8, 9) + sheet(18 + i * 12, 117 - [6, 4, 7, 4, 10][i], 8, [6, 4, 7, 4, 10][i]))).join("");
      return s("svg", { viewBox: "0 0 100 134", preserveAspectRatio: "xMidYMid meet", "aria-hidden": "true", focusable: "false" }, [0, 48, 96].map((y, i) => s("rect.band", { class: i === at ? "on" : null, x: 1, y: y + 0.5, width: 98, height: 37, rx: 4 })),
        s("path.dots", { d: dots }), s("path", { class: at ? "red" : "hole", d: sheet(50, 12, 11, 14) }),
        s("rect.gate", { x: 26, y: 51.5, width: 48, height: 21.5, rx: 2 }), s("path.rungs", { d: [56, 62, 68, 79].filter((y) => !at || y !== rung).map((y) => `M31 ${y}h38`).join("") }), at > 0 && s("path.line", { d: `M31 ${rung}h38`, style: { strokeWidth: 5 } }),
        s("path.dots", { d: bars }), at === 2 && s("path.red", { d: sheet(18, 121, 8, 9) + sheet(18, 115, 8, 2) }),
        at > 0 && s("path.line", { d: `M55.5 24C55.5 44 80 40 80 ${rung - 5}Q80 ${rung} 71 ${rung}` }), at === 2 && s("path.line", { d: "M29 56Q18 56 18 64C18 92 22 92 22 111" }));
    };
    return h("div.l-rag-cuts", { role: "img", "aria-label": "糸が切れる所と、直し方の図。資料に文がないときは、書き足す。渡す件数に入らないときは、2つを合わせて探す。渡したのに読めていないときは、質問の近くへ動かす" },
      h("div.names", h("span", "資料"), h("span", "探す"), h("span", "読む")), [0, 1, 2].map(one), h("span"), F.cap("書き足す"), F.cap("合わせて探す"), F.cap("質問の近くへ"));
  }
})((globalThis.Mame ??= {}));
