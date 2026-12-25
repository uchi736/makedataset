/* 注意機構で前を見る
   章の世界は1つ: 花子・海・白い貝。同じ短い文を、節ごとに違う見方で見る (隠せる札 → 引き出し → 弧 → 糸 → コマ割りの話)。
   割合も確率も話も、すべてその場で豆LLMが計算した本物の値。模型なのは、2節の引き出しに書いた「見出しの言葉」だけ。
   ヘッドの名前「3-1」は、3層目の1番 (engine/model.js の off では "2.0")。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;

  M.css("attn", `
.l-attn-pic { display: block; width: 100%; height: 100%; overflow: visible; }
.l-attn-pic path { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.l-attn-pic .a { fill: var(--l-attn-fill, var(--shu-wash)); }
.l-attn-pic .k { fill: var(--ink); stroke-width: 1; }
.l-attn-pic .h, .l-attn-knot .art .h { fill: light-dark(var(--ink), var(--wash)); stroke-width: 1.4; } /* 頭の黒い所。暗い画面でも、白く抜けないように */
.l-attn-given { --l-attn-fill: var(--ai-wash); }
.l-attn-plain { display: grid; place-items: center; width: 100%; height: 100%; border: 1.6px solid var(--shu); border-radius: var(--wob-s); background: var(--shu-wash); font: 600 var(--fs-lead)/1 var(--head); white-space: nowrap; }

/* 1節: 隠せる札と、答えの絵 */
.l-attn-words { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 4px; }
.l-attn-tile { grid-template-rows: auto 1fr; place-items: stretch; flex: 0 1 auto; min-width: 38px; padding: 0; overflow: hidden; }
.l-attn-tile, .l-attn-tile:nth-child(3n) { border-radius: 6px; }
.l-attn-tile .w { position: relative; display: grid; place-items: center; min-height: 34px; padding: 0 6px; }
.l-attn-tile .w::after { content: ""; position: absolute; inset: 0; background: var(--hatch-ink), color-mix(in srgb, var(--wash) 40%, transparent); transform: scaleY(0); transform-origin: top; transition: transform .18s var(--ease); }
.l-attn-tile[aria-pressed="true"] .w::after { transform: none; }
.l-attn-tile .well { position: relative; display: none; min-height: 44px; border-top: 1.4px dashed var(--pencil2); font: 700 var(--fs-tick)/1 var(--mono); }
.l-attn-words.low .well { min-height: 27px; }
.l-attn-words.wells .well { display: grid; place-items: center; }
.l-attn-tile .well i { position: absolute; inset: auto 0 0; background: var(--shu); transition: height .35s var(--ease); }
.l-attn-tile .well b { position: relative; color: var(--ink2); font-weight: 400; }
.l-attn-tile.big .well b { color: var(--sheet); font-weight: 700; }
button.l-attn-tile { cursor: pointer; border: 1.8px solid var(--ai); color: var(--ai); }
button.l-attn-tile:disabled { cursor: default; border: 1.4px solid var(--pencil2); border-bottom: 3px solid var(--ai); color: var(--ink); }
button.l-attn-tile[aria-pressed="true"] { border-color: var(--ai); background: var(--ai-wash); }
button.l-attn-tile.aim { border: 2.4px solid var(--ai); }
.l-attn-key { justify-self: center; display: flex; align-items: center; gap: 5px; margin-top: -4px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-attn-key::before { content: ""; width: 12px; height: 12px; background: var(--shu); }
.l-attn-ans { --l-attn-full: 104px; display: flex; justify-content: center; align-items: flex-end; gap: 6px 12px; min-height: 152px; }
.l-attn-ans.low { --l-attn-full: 92px; min-height: 132px; }
.l-attn-one { display: grid; justify-items: center; align-content: end; gap: 3px; min-width: 50px; font: 600 var(--fs-note)/1.2 var(--head); }
.l-attn-one > span { display: grid; place-items: center; transition: width .35s var(--ease), height .35s var(--ease); }
.l-attn-one b { font: 700 var(--fs-tick)/1.2 var(--mono); color: var(--shu-ink); }
.l-attn-one.want > .l-attn-ring { position: relative; width: calc(var(--l-attn-full) + 6px); height: calc(var(--l-attn-full) + 6px); border: 1.6px dashed var(--pencil2); border-radius: 50%; }
.l-attn-one.want > .l-attn-ring > span { transition: width .35s var(--ease), height .35s var(--ease); }
.l-attn-fall { position: absolute; inset: 3px; animation: l-attn-fall .5s ease-in both; pointer-events: none; }
@keyframes l-attn-fall { to { transform: translateY(70px) rotate(26deg); opacity: 0; } }
.l-attn-one.gone { color: var(--ink2); }
.l-attn-one.gone b { color: var(--ink2); }
.l-attn-ans.l-attn-pop .l-attn-one { animation: l-attn-pop .34s var(--ease); }
@keyframes l-attn-pop { from { transform: scale(.55); opacity: 0; } }
.l-attn-sum { justify-self: center; display: grid; gap: 14px; width: fit-content; max-width: 100%; }
.l-attn-sum > div { display: grid; grid-template-columns: minmax(0, 1fr) 20px 52px; align-items: center; gap: 5px; }
.l-attn-sum .l-attn-one { min-width: 0; }
.l-attn-sum .f-tks { gap: 4px 2px; }
.l-attn-sum .f-tk { padding-inline: 3px; }
.l-attn-sum .f-tk.hit { border: 1.6px solid var(--shu); background: var(--shu); color: var(--sheet); }
@media (prefers-reduced-motion: reduce) { .l-attn-tile .w::after, .l-attn-tile .well i, .l-attn-one > span, .l-attn-one.want > .l-attn-ring > span { transition: none; } .l-attn-ans.l-attn-pop .l-attn-one { animation: none; } }

@container stage (min-width: 480px) {
  .l-attn-ans { --l-attn-full: 138px; min-height: 188px; }
  .l-attn-ans.low { --l-attn-full: 124px; min-height: 174px; }
  .l-attn-one { min-width: 64px; }
  .l-attn-one b { font-size: var(--fs-note); }
  .l-attn-tile .w { min-height: 42px; padding: 0 9px; }
  .l-attn-tile .well { min-height: 54px; font-size: var(--fs-note); }
  .l-attn-words.low { gap: 6px 3px; }
  .l-attn-words.low .l-attn-tile { min-width: 36px; }
  .l-attn-words.low .w { padding: 0 3px; }
  .l-attn-words.low .well { min-height: 44px; }
}
@media (max-width: 380px) { .l-attn-words { gap: 6px 3px; } .l-attn-tile { min-width: 36px; } .l-attn-tile .w { padding: 0 4px; } }

/* 2節: 引き出しの棚。前板 = 見出し (キー)、右へ開く引き出し = 中身 (バリュー)、下の札 = 探しもの (クエリ) */
.l-attn-chest, .l-attn-names { --tw: 74px; --kw: 72px; --big: 40px; --thin: 20px; }
.l-attn-chest { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); padding: 2px 0; }
.l-attn-chest::before { content: ""; position: absolute; inset: 0 auto 0 calc(var(--tw) + 8px); width: var(--kw); border: 2.2px solid var(--pencil); border-radius: 3px; background: var(--sheet); }
.l-attn-dr { position: relative; display: grid; grid-template-columns: var(--tw) var(--kw) minmax(0, 1fr); column-gap: 8px; align-items: center; min-height: var(--thin); }
.l-attn-dr.big { min-height: var(--big); }
.l-attn-dr .t { justify-self: end; font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ink2); }
.l-attn-dr.big .t { font-size: var(--fs-body); }
.l-attn-dr.mine .t { padding: 3px 7px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--ai-wash); color: var(--ai); }
.l-attn-dr .key { position: relative; align-self: stretch; display: flex; align-items: center; justify-content: center; margin: 1.5px 4px; border: 1.2px solid var(--pencil2); border-radius: 2px; background: var(--cell); font: 600 var(--fs-tick)/1 var(--head); }
.l-attn-dr.big .key { padding-right: 12px; font-size: var(--fs-note); }
.l-attn-dr.big .key::after { content: ""; position: absolute; right: 6px; width: 8px; height: 8px; border: 1.6px solid var(--pencil); border-radius: 50%; background: var(--sheet); }
.l-attn-dr.hit .key { border-color: var(--shu); background: var(--shu-wash); color: var(--shu-ink); }
.l-attn-dr .way { display: flex; align-items: center; gap: 6px; min-width: 0; margin-left: -9px; }
.l-attn-dr .tray { position: relative; flex: 0 0 auto; width: calc((100% - 56px) * var(--w, 0)); height: calc(var(--thin) - 5px); border: 1.6px solid var(--shu); border-left: 0; border-radius: 0 3px 3px 0; background: var(--hatch-shu), var(--shu-wash); overflow: hidden; transition: width .42s var(--ease); }
.l-attn-dr.big .tray { height: calc(var(--big) - 5px); }
.l-attn-dr.shut .tray { border-width: 0; }
.l-attn-dr .val { position: absolute; inset: 0 auto 0 6px; display: flex; align-items: center; gap: 5px; padding: 0 6px; background: var(--sheet); font: 600 var(--fs-tick)/1 var(--head); white-space: nowrap; }
.l-attn-dr.big .val { font-size: var(--fs-body); }
.l-attn-dr .val span { flex: none; width: calc(var(--big) - 9px); height: calc(var(--big) - 9px); }
.l-attn-dr .num { font: 700 var(--fs-tick)/1 var(--mono); color: var(--shu-ink); white-space: nowrap; }
.l-attn-dr.shut .num { color: var(--ink2); font-weight: 400; }
.l-attn-chest.seek .key { animation: l-attn-seek .16s ease-out calc(var(--k) * 36ms) both; }
@keyframes l-attn-seek { 40% { border-color: var(--ai); background: var(--ai-wash); } }
.l-attn-chest.seek .num { visibility: hidden; }
.l-attn-names { display: grid; grid-template-columns: calc(var(--tw) + 8px + var(--kw)) minmax(0, 1fr); column-gap: 14px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-attn-names span:first-child { justify-self: end; }
.l-attn-wire { display: block; height: 22px; }
.l-attn-asks { display: flex; align-items: center; gap: 6px; }
.l-attn-asks > small { flex: 0 0 62px; font: 600 var(--fs-tick)/1.25 var(--head); color: var(--ink2); }
.l-attn-asks > .l-attn-ask { flex: 0 1 68px; }
.l-attn-asks.one > small { flex-basis: 76px; }
.l-attn-ask { min-width: 56px; min-height: 44px; padding: 0 3px; white-space: nowrap; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-body)/1 var(--head); cursor: pointer; }
.l-attn-ask[aria-pressed="true"], span.l-attn-ask { background: var(--ai); color: var(--on-ai); }
span.l-attn-ask { display: grid; flex: 0 0 auto; place-items: center; font-size: var(--fs-body); color: var(--on-ai); }
.l-attn-trio { justify-self: center; width: 100%; max-width: 440px; display: grid; grid-template-columns: 68px 30px 72px minmax(0, 1fr); align-items: center; gap: 3px 6px; }
.l-attn-trio > p { justify-self: center; }
.l-attn-trio > p:nth-of-type(2) { grid-column: 3; }
.l-attn-trio > span.l-attn-ask { min-width: 0; width: 68px; padding: 0; }
.l-attn-trio .l-attn-chest { grid-column: 3 / -1; }
.l-attn-trio .l-attn-chest::before { left: 0; }
.l-attn-trio .l-attn-dr { grid-template-columns: var(--kw) minmax(0, 1fr); }
.l-attn-trio .t { display: none; }
@media (max-width: 380px) {
  .l-attn-trio { grid-template-columns: 58px 22px 64px minmax(0, 1fr); gap: 3px 4px; }
  .l-attn-trio .l-attn-chest { --kw: 64px; }
  .l-attn-trio > span.l-attn-ask { width: 58px; font-size: var(--fs-note); }
  .l-attn-trio > svg { margin: 0 -4px; }
}
@container stage (min-width: 480px) {
  .l-attn-names, .l-attn-chest { --tw: 96px; --kw: 98px; --big: 54px; --thin: 26px; }
  .l-attn-trio .l-attn-chest { --kw: 72px; --big: 40px; --thin: 20px; }
  .l-attn-names, .l-attn-dr .t, .l-attn-dr .key, .l-attn-dr .num, .l-attn-asks > small { font-size: var(--fs-note); }
  .l-attn-dr.big .t, .l-attn-dr.big .val { font-size: var(--fs-lead); }
  .l-attn-dr.big .key { padding-right: 16px; font-size: var(--fs-body); }
  .l-attn-trio .l-attn-dr.big .key { padding-right: 12px; font-size: var(--fs-note); }
  .l-attn-asks { gap: 10px; }
  .l-attn-asks > small, .l-attn-asks.one > small { flex-basis: 98px; text-align: right; }
  .l-attn-asks > .l-attn-ask { flex-basis: 88px; min-height: 52px; font-size: var(--fs-lead); }
}
@media (prefers-reduced-motion: reduce) { .l-attn-dr .tray { transition: none; } .l-attn-chest.seek .key { animation: none; } }

/* 3節: 文から前へ出る弧。上が、選んだヘッド1個。下が、12個のヘッド */
.l-attn-svg { display: block; overflow: visible; }
.l-attn-svg .arc { fill: none; stroke: var(--l-attn-line, var(--shu)); stroke-linecap: butt; }
.l-attn-svg .point { fill: var(--l-attn-line, var(--shu)); stroke: none; }
.l-attn-svg .tile rect { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.3; }
.l-attn-svg .tile path { fill: none; stroke: var(--ai); stroke-width: 2.4; }
.l-attn-svg .tile text { font: 600 var(--fs-tick)/1 var(--head); fill: var(--ink); text-anchor: middle; }
.l-attn-svg.up .tile text { font-size: var(--fs-body); }
.l-attn-svg .tile.mk rect, .l-attn-svg .tile.later rect { stroke-dasharray: 3.5 2.5; }
.l-attn-svg .tile.later { opacity: .42; }
.l-attn-svg .tile.now rect { stroke: var(--ai); stroke-width: 2.4; }
.l-attn-svg .tile.hit rect { fill: var(--l-attn-line, var(--shu)); stroke: var(--l-attn-line, var(--shu)); }
.l-attn-svg .tile.hit text { fill: var(--sheet); }
.l-attn-svg .pct { font: 700 var(--fs-tick)/1 var(--mono); fill: var(--l-attn-ink, var(--shu-ink)); text-anchor: middle; paint-order: stroke; stroke: var(--sheet); stroke-width: 4px; }
.l-attn-svg .no { font: 400 var(--fs-tick)/1 var(--mono); fill: var(--ink2); text-anchor: middle; }
.l-attn-svg .ask { font: 600 var(--fs-lead)/1 var(--head); fill: var(--shu-ink); text-anchor: middle; }
.l-attn-svg .open { fill: none; stroke: var(--shu); stroke-width: 2; stroke-dasharray: 5 4; }
.l-attn-old { --l-attn-line: var(--pencil2); --l-attn-ink: var(--ink2); }
.l-attn-old .tile.hit rect { fill: var(--ink2); stroke: var(--ink2); }
.l-attn-view { position: relative; min-width: 0; }
.l-attn-view > p { position: absolute; left: 0; top: 0; font: 600 var(--fs-note)/1.3 var(--head); }
.l-attn-view > p b { margin-right: 6px; color: var(--shu-ink); font: 700 var(--fs-body)/1.3 var(--mono); }
.l-attn-view > p small { font-size: var(--fs-tick); color: var(--ink2); }
.l-attn-view.go .arc { stroke-dasharray: 1; animation: l-attn-go .42s ease-out both; }
.l-attn-view.go .point, .l-attn-view.go .pct { animation: l-attn-show .16s .3s both; }
@keyframes l-attn-go { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes l-attn-show { from { opacity: 0; } }
.l-attn-board { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }
.l-attn-head { position: relative; display: block; min-width: 0; height: 52px; padding: 0; border: 1.4px solid var(--pencil2); border-radius: 4px; background: var(--sheet); color: var(--ink); text-align: left; }
button.l-attn-head { border: 1.6px solid var(--ai); cursor: pointer; }
button.l-attn-head:disabled { border: 1.4px solid var(--pencil2); cursor: default; }
.l-attn-head > b { position: absolute; left: 5px; top: 3px; font: 400 var(--fs-tick)/1 var(--mono); color: var(--ink2); }
.l-attn-head > span { position: absolute; left: 33px; top: 1px; width: 19px; height: 19px; }
.l-attn-head .l-attn-svg { position: absolute; inset: auto 0 0; }
.l-attn-head .l-attn-svg circle { fill: var(--pencil2); }
.l-attn-head.got { background: var(--shu-wash); }
.l-attn-head.got > b { color: var(--shu-ink); font-weight: 700; }
.l-attn-head[aria-pressed="true"], button.l-attn-head.up { border: 3px solid var(--ai); }
.l-attn-head[aria-pressed="true"]:not(.got) { background: var(--ai-wash); }
@container stage (min-width: 480px) {
  .l-attn-board { gap: 7px; }
  .l-attn-head { height: 76px; }
  .l-attn-head > b { left: 7px; top: 5px; font-size: var(--fs-note); }
  .l-attn-head > span { left: 41px; top: 2px; width: 25px; height: 25px; }
}
@media (prefers-reduced-motion: reduce) { .l-attn-view.go .arc { stroke-dasharray: none; animation: none; } .l-attn-view.go .point, .l-attn-view.go .pct { animation: none; } }

/* 4節: 言葉から、12個のヘッドを通って、答えを支える糸 */
.l-attn-harp { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); }
.l-attn-strings { position: absolute; inset: 0; pointer-events: none; }
.l-attn-strings .l-attn-svg { position: absolute; inset: 0; }
.l-attn-valves { position: relative; }
.l-attn-valve { position: absolute; display: grid; place-content: center; justify-items: center; gap: 3px; min-height: 44px; padding: 0; border: 1.4px solid var(--pencil2); border-radius: 5px; background: var(--sheet); color: var(--ink); font: 400 var(--fs-tick)/1 var(--mono); }
.l-attn-valve b { font-weight: 700; color: var(--shu-ink); }
button.l-attn-valve:not(:disabled) { border: 1.7px solid var(--ai); cursor: pointer; }
button.l-attn-valve:not(:disabled) > span { color: var(--ai); font-weight: 700; }
button.l-attn-valve.aim { border: 3px solid var(--ai); }
.l-attn-valve[aria-pressed="true"], .l-attn-valve.off { border-style: dashed; background: var(--hatch-ink), var(--sheet); }
.l-attn-valve[aria-pressed="true"] > *, .l-attn-valve.off > * { padding: 0 3px; background: var(--sheet); text-decoration: line-through; color: var(--ink2) !important; }
.l-attn-harp.wide .l-attn-valve { gap: 5px; min-height: 54px; font-size: var(--fs-note); }
.l-attn-svg .cut { fill: none; stroke: var(--pencil2); stroke-dasharray: 5 4; }
.l-attn-knots { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.l-attn-knot { width: 100%; max-width: 170px; height: auto; justify-self: center; }
.l-attn-knot .box { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-attn-knot.tight { width: calc((100vw - 152px) / 3); max-width: 96px; margin-top: 8px; }
.l-attn-knot .box.off { stroke-dasharray: 4 3; }
.l-attn-knot .box.aim { stroke: var(--ai); stroke-width: 3.4; }
.l-attn-knot .name { font: 700 var(--fs-tick)/1 var(--mono); fill: var(--ink); text-anchor: middle; }
.l-attn-knot .x { fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linecap: round; }
.l-attn-knot .word { font: 600 var(--fs-note)/1 var(--head); fill: var(--ink); text-anchor: middle; }
.l-attn-knot > .arc { fill: none; stroke: var(--shu); }
.l-attn-knot > .cut { fill: none; stroke: var(--pencil2); stroke-dasharray: 5 4; }
.l-attn-knot .art path { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.l-attn-knot .art .a { fill: var(--shu-wash); }
.l-attn-knot .art .k { fill: var(--ink); stroke-width: 1; }
.l-attn-knot .box.off + .name { fill: var(--ink2); text-decoration: line-through; }

@container stage (min-width: 480px) { .l-attn-knot { max-width: 208px; } }

/* 確認テストの問2: 名前と3つの札を横に並べ、4つと「答え合わせ」を1画面に入れる */
.question:has(.f-attn-names) .sort-row { grid-template-columns: minmax(0, 9em) max-content; column-gap: 10px; align-items: center; justify-content: start; padding: 5px 0; }
.question:has(.f-attn-names) .sort-row .option-why { grid-column: 1 / -1; contain: inline-size; } /* contain は、説明の文の長さで列が広がらないように */
.question:has(.f-attn-names) .sort-row .seg { flex-wrap: nowrap; }
@media (min-width: 600px) { .question:has(.f-attn-names) .sort-row { grid-template-columns: 9em max-content minmax(0, 1fr); } }
/* 確認テストの問1: 狭い札が並ぶので、「正解」は上のふち、「あなたの答え」は下のふちに付ける。となりどうしの名札が重ならないように */
.question:has(.f-attn-clue) .q-part { padding-block: 16px; }
.question:has(.f-attn-clue) .q-part.picked:not(.right) .q-part-tags { inset: auto auto -13px 50%; transform: translateX(-50%); }
.question:has(.f-attn-clue) .q-part.picked.right .q-part-tags { inset: -13px auto -13px 50%; transform: translateX(-50%); flex-direction: column; justify-content: space-between; align-items: center; }
/* 確認テストの問4: 色の付いたメール */
.l-attn-mail { display: grid; grid-template-columns: auto auto auto; align-items: center; justify-content: start; gap: 8px 10px; }
.l-attn-mail p { display: flex; flex-wrap: wrap; gap: 4px; }
.l-attn-mail p > span { padding: 4px 7px; border: 1.4px solid var(--pencil2); border-radius: 4px; background: linear-gradient(var(--shu-wash), var(--shu-wash)) var(--sheet); font: 600 var(--fs-note)/1.3 var(--head); }
.l-attn-mail p > span.much { border-color: var(--shu); background: var(--shu); color: var(--sheet); }
.l-attn-mail p > span.none { background: var(--sheet); }
.l-attn-mail > b { padding: 5px 9px; border: 2.4px solid var(--shu); border-radius: 4px; background: var(--sheet); color: var(--shu-ink); font: 600 var(--fs-body)/1.2 var(--head); white-space: nowrap; }

/* 5節: 6コマの話 */
.l-attn-off { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; min-height: 30px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-attn-off .l-attn-valve { position: static; display: inline-grid; grid-auto-flow: column; min-height: 28px; padding: 0 9px; font-size: var(--fs-tick); }
.l-attn-none { padding: 0 9px; border: 1.3px solid var(--pencil2); border-radius: 5px; line-height: 26px; }
.l-attn-comic { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.l-attn-comic, .l-attn-pairs { --who: 44px; --obj: 30px; }
.l-attn-comic.low { --who: 36px; --obj: 24px; }
.l-attn-pairs { --who: 32px; --obj: 20px; }
.l-attn-koma { position: relative; display: grid; grid-template-rows: 1fr auto; gap: 3px; min-width: 0; min-height: calc(var(--who) + var(--obj) + 52px); padding: 5px 3px 6px; border: 1.7px solid var(--shu); border-radius: 3px; background: var(--sheet); color: var(--ink); font: 600 var(--fs-tick)/1.15 var(--head); text-align: center; }
.l-attn-koma.given { border-color: var(--ai); --l-attn-fill: var(--ai-wash); }
.l-attn-koma.empty { border-style: dashed; border-color: var(--pencil2); }
button.l-attn-koma:not(:disabled) { border: 2px solid var(--ai); cursor: pointer; }
.l-attn-koma .cast { display: grid; grid-template-columns: 1fr 1fr; justify-items: center; align-content: center; align-items: end; row-gap: 1px; }
.l-attn-koma .cast > span { display: grid; justify-items: center; gap: 1px; white-space: nowrap; }
.l-attn-koma .cast i { display: block; width: var(--who); height: var(--who); }
.l-attn-koma .cast .over { grid-column: 1 / -1; }
.l-attn-koma .cast .over i, .l-attn-koma .cast .obj i { width: var(--obj); height: var(--obj); }
.l-attn-koma .cast .over.big i { width: calc(var(--obj) * 1.35); height: calc(var(--obj) * 1.35); margin: calc(var(--obj) * -.18) 0; }
.l-attn-koma .cast .obj { align-self: center; justify-self: start; padding-bottom: 14px; }
.l-attn-koma .cast .obj i { width: calc(var(--obj) * 1.2); height: calc(var(--obj) * 1.2); }
.l-attn-koma .cast .alone { grid-column: 1 / -1; }
.l-attn-koma .cast .pen-svg { width: 46px; height: 9px; margin-top: 1px; }
.l-attn-koma .maru { position: absolute; left: -9px; top: -11px; width: calc(100% + 18px); height: calc(100% + 24px); overflow: visible; pointer-events: none; }
.l-attn-koma .maru path { fill: none; stroke: var(--shu); stroke-width: 3.2; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-attn-koma.new { animation: l-attn-pop .3s var(--ease); }
.l-attn-places { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; }
.l-attn-place { display: grid; justify-items: center; align-content: center; gap: 1px; min-width: 0; min-height: 56px; padding: 3px 0; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-tick)/1.2 var(--head); cursor: pointer; --l-attn-fill: var(--ai-wash); }
.l-attn-place i { display: block; width: 31px; height: 31px; }
.l-attn-place[aria-pressed="true"] { border-width: 3px; background: var(--ai-wash); --l-attn-fill: var(--sheet); }
.l-attn-pairs { display: grid; gap: 10px; }
.l-attn-pairs > div { display: grid; grid-template-columns: minmax(0, 1fr) 84px minmax(0, 1fr); align-items: center; gap: 4px; }
@container stage (min-width: 480px) {
  .l-attn-comic { --who: 71px; --obj: 48px; }
  .l-attn-comic.low { --who: 58px; --obj: 37px; }
  .l-attn-pairs { --who: 50px; --obj: 32px; }
  .l-attn-koma { font-size: var(--fs-note); }
  .l-attn-place i { width: 38px; height: 38px; }
}
@media (prefers-reduced-motion: reduce) { .l-attn-koma.new { animation: none; } }
/*CSS*/
`);

  /* ------------------------------------------------ 小さな絵 (48×48。区切りは | 、頭の # は薄く塗る面、* は墨で塗る所、~ は頭の黒い所) */
  const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const FACE = `*${dot(20.4, 20.6, 1.4)}|*${dot(27.6, 20.6, 1.4)}|M21.3 24.7c1.7 1.4 3.7 1.4 5.4 0`, BODY = "#M8.5 45.5c.5-9 6.5-13.5 15.5-13.5s15 4.5 15.5 13.5z", HEAD = "#" + dot(24, 19, 10.5);
  const ART = {
    貝: "#M19 42.500h10l1.500-4.500C37.500 33.500 43.500 27 43 20c-.3-3.600-3.900-4.800-6.400-3.500-.8-4.200-5.400-6-8.300-4.200-1.900-3.300-6.700-3.300-8.600 0-2.900-1.800-7.500 0-8.300 4.200C8.900 15.200 5.300 16.400 5 20c-.5 7 5.500 13.500 12.500 18z|M24 37.500V14|M20.500 37.500L13.200 18.500|M27.500 37.500L34.800 18.500|M17.500 38h13",
    石: "#M6.500 34c-1.500-6 2-13.500 9.500-17.500 7-3.600 17.500-2 22 4.500 3.800 5.500 4.500 12 1 15.500-2 2-6 2.500-15 2.500S8 39.500 6.500 34z|M15 25c2.500-3.500 6.500-5.200 11-4.800|M34 29.500c.8 1.500.8 3 .2 4.500",
    花: [[24, 8.6], [31, 13.7], [28.3, 22], [19.7, 22], [17, 13.7]].map(([x, y]) => "#" + dot(x, y, 5.7)).join("|") + `|#${dot(24, 15.8, 3.6)}|M24 28v17|#M24 39.500c-5.500.5-9-2-10-6.500 5.500-.5 9 2 10 6.500z|#M24 42.500c4.500.5 8-1.500 9-5.500-4.500-.5-8 1.500-9 5.500z`,
    大根: "#M17 16c5-3.500 13-1.500 15 3.500 2.500 6-.5 12-3.500 17-1.500 2.500-2.500 5-3 8-2.500-2-4.500-4.300-6-7C16 31 12 20 17 16z|#M22 15c-.5-5.500-4.500-9-10.500-9 0 5 3.500 9 9.500 9.500z|#M24 14.500c-2-4.300-1.500-8.500 1.500-11.500 3 3.200 3.300 7.500 1 11.500z|#M27.500 15.500c1.500-4.800 5.500-7.800 11-7.200-.3 4.500-4 8-9.500 8.200z|M18 23.500h4.500|M26.500 29h4|M20 34h4",
    魚: `#M4.500 25C10 15.500 22.500 13 33 22.500c2.800-3.300 6-5.700 10-6.500-1.200 3.200-1.700 6-1.700 8.700s.5 5.700 1.700 8.800c-4-.8-7.200-3.200-10-6.400C22.500 37 10 34.500 4.500 25z|*${dot(13, 23.3, 1.6)}|M19.500 18.200c2 3.800 2 9.800 0 13.600|M26 22c1.300 1.900 1.300 4.300 0 6.200`,
    薪: `#${dot(14.5, 32.5, 8)}|#${dot(33.5, 32.5, 8)}|#${dot(24, 16.5, 8)}|${dot(14.5, 32.5, 3.2)}|${dot(33.5, 32.5, 3.2)}|${dot(24, 16.5, 3.2)}`,
    きのこ: `#M18.500 27c1 4.500.6 9-1 13.500 2 1.900 11 1.900 13 0-1.600-4.500-2-9-1-13.500z|#M5.500 26C6 15.500 14.500 8.500 24 8.500S42 15.500 42.500 26c.1 3-37.100 3-37 0z|${dot(16.5, 19, 2.2)}|${dot(27, 15.5, 2.6)}|${dot(34, 21.5, 1.9)}`,
    木の実: "#M14 23c.5 9 4.500 16 10 20 5.500-4 9.500-11 10-20z|#M11 22.500c-.5-8 5.200-12 13-12s13.500 4 13 12c-4 1.800-22 1.800-26 0z|M24 10.500V5.500|M17 13.500l3.500 9.500|M24 12v11|M31 13.500l-3.500 9.500",
    りんご: "#M24 16.500c-5-3.800-15-2.500-15.500 8-.5 9 6 19 11 19 2 0 3-1.200 4.500-1.200s2.500 1.200 4.500 1.200c5 0 11.500-10 11-19-.5-10.500-10.500-11.800-15.500-8z|M24 16.500c-.2-4 .8-7.500 3-10|#M28 11.500c2.500-3.500 6.500-4.500 10.500-3-2 3.800-6.500 5-10.500 3z",
    本: "#M24 14c-5-3.800-12.500-4.200-19-2.500v26c6.500-1.700 14-1.300 19 2.500 5-3.800 12.500-4.200 19-2.500v-26C36.500 9.800 29 10.200 24 14z|M24 14v26|M10.500 18.500c3-.5 6 0 8.500 1.200|M10.500 25c3-.5 6 0 8.500 1.200|M37.500 18.500c-3-.5-6 0-8.500 1.200|M37.500 25c-3-.5-6 0-8.500 1.200",
    花子: `${BODY}|${HEAD}|${FACE}|~M12.500 26C9.500 11.500 15.500 5.500 24 5.500S38.500 11.500 35.500 26c-2.800-1.200-3.800-5-4-9.500-5.500 1-11.500-.4-14.500-3.500-.8 5-1.700 11-4.500 13z`,
    人: `${BODY}|${HEAD}|${FACE}|~M13.300 19C12.500 9.500 17.500 5.500 24 5.500S35.500 9.500 34.700 19c-2.500-1.300-4.200-3.200-5-5.500-3.500 3-9.900 4.300-16.400 5.500z`,
    くま: `#${dot(12.3, 14.5, 5.5)}|#${dot(35.7, 14.5, 5.5)}|#${dot(24, 26.5, 15)}|M17.500 33c0-3.500 3-5.300 6.500-5.300s6.500 1.800 6.500 5.300-3 5.300-6.500 5.300-6.500-1.800-6.500-5.300z|*${dot(24, 30.5, 1.9)}|*${dot(17.5, 24, 1.5)}|*${dot(30.5, 24, 1.5)}`,
    うさぎ: `#M18.700 23C12.500 14.500 12 3.500 16.200 3S23.500 12 22.300 21.500z|#M29.300 23c6.200-8.500 6.700-19.500 2.500-20S24.500 12 25.700 21.500z|#M11 32.500c0-7.500 5.800-12 13-12s13 4.500 13 12-5.800 12-13 12-13-4.500-13-12z|*${dot(19, 30.5, 1.5)}|*${dot(29, 30.5, 1.5)}|M22 35.500c1.200 1 2.800 1 4 0|M24 34v1.900`,
    さる: `#${dot(9.5, 26, 5)}|#${dot(38.5, 26, 5)}|#${dot(24, 24.5, 15)}|#M24 18.500c-3.500-4-10.500-2.300-10.500 4 0 2.300 1.100 3.300 1.100 5.400 0 6.300 4.500 9.600 9.400 9.600s9.400-3.300 9.400-9.600c0-2.100 1.100-3.100 1.100-5.400 0-6.300-7-8-10.500-4z|*${dot(19.5, 25, 1.5)}|*${dot(28.5, 25, 1.5)}|M20 31.700c2.500 2 5.500 2 8 0`,
    海: "M2.500 16q5.400-6.500 10.750 0t10.750 0 10.750 0 10.750 0|M2.500 27q5.400-6.500 10.750 0t10.750 0 10.750 0 10.750 0|M2.500 38q5.400-6.500 10.750 0t10.750 0 10.750 0 10.750 0",
    川: "#M17.500 3.500c-8.500 9.500 8 14.500-1 23-5 4.700-9 9.500-9.500 18h19c-.5-8 1.500-13 6-18 7.500-8.500-7-13.500-.5-23z|M19.500 14.500h6|M13 37h7|M22 25h5.500",
    山: "#M2.500 41.500L18 11l8.500 15L32 17.500l13.500 24z|M13 21l3.200 2.700 2.300-2.700 2.800 2.700 2.200-2.700",
    畑: "#M3 43.500L11.500 23h25L45 43.500z|M18.500 23L13 43.500|M24 23v20.500|M29.500 23L35 43.500|#M13.500 13.500c-4.300.3-6.500-1.700-6.500-5 4 0 6.500 1.700 6.500 5z|#M13.500 13c.2-3.700 2.500-5.500 6.300-5.500 0 3.700-2.500 5.500-6.300 5.500z|M13.500 13v8.500|#M33.500 13.500c-4.300.3-6.500-1.700-6.500-5 4 0 6.500 1.700 6.500 5z|#M33.500 13c.2-3.700 2.500-5.500 6.300-5.500 0 3.700-2.500 5.500-6.300 5.500z|M33.500 13v8.500",
    森: "M13.500 31v12|M34 31v12|#M13.500 7L3.500 31h20z|#M34 4.500L22.500 31h23z|M5 43.500h38",
    庭: "#M4.500 43.500V24l4.700-5.500 4.700 5.500v19.500z|#M19.300 43.500V24l4.700-5.500 4.700 5.500v19.500z|#M34 43.500V24l4.700-5.500 4.700 5.500v19.500z|M14 29.500h5.300|M28.700 29.500H34|M14 38h5.300|M28.700 38H34",
    市場: "M8.500 24v19.500|M39.500 24v19.500|#M8.500 32.500h31v11h-31z|#M4 19.500L9 7.500h30l5 12c0 5.500-8 5.500-8 0 0 5.500-8 5.500-8 0 0 5.500-8 5.500-8 0 0 5.500-8 5.500-8 0 0 5.500-8 5.500-8 0z|M12 19.500L15 7.500|M20 19.500l1-12|M28 19.500l-1-12|M36 19.500L33 7.500",
    町: "#M3.500 43.500V25L13 16l9.500 9v18.500z|#M25 43.500v-32h18.500v32z|M10 43.500V33h6v10.500|M30 18.500h3|M36 18.500h3|M30 26h3|M36 26h3|M30 33.500h3|M36 33.500h3",
    日: `#${dot(24, 24, 9.5)}|M24 4.500v5|M24 38.500v5|M4.500 24h5|M38.500 24h5|M10.200 10.200l3.500 3.500|M34.300 34.300l3.500 3.500|M37.800 10.200l-3.500 3.500|M13.700 34.300l-3.500 3.500`,
  };
  const TIMES = ["ある日", "雨の日", "春の日", "夏の日", "秋の日", "冬の日"];
  /** その言葉を表す絵の名前。花子のほかの人は、同じ顔。絵のない言葉は null */
  const artOf = (t) => (ART[t] ? t : M.data.world?.names.includes(t) ? "人" : TIMES.includes(t) ? "日" : null);
  /** 区切りの記号は、かぎかっこを付ける。大きな枠の中で、ただの点に見えないように */
  const word1 = (t) => (/^[、。]$/.test(t) ? `「${t}」` : F.face(t));
  /** 絵1つ。絵のない言葉は、文字の札にする */
  const lines = (k) => ART[k].split("|").map((d) => s("path", { class: { "#": "a", "*": "k", "~": "h" }[d[0]] ?? null, d: d.replace(/^[#*~]/, "") }));
  const pic = (t) => { const k = artOf(t); return k ? s("svg.l-attn-pic", { viewBox: "0 0 48 48", "aria-hidden": "true", focusable: "false" }, lines(k)) : h("span.l-attn-plain", word1(t)); };

  /** 幅が決まるたびに描き直す図。draw(幅) は、ピクセルで描いてよい。signal が切れたら見張りも止める */
  const fit = (el, signal, draw) => {
    let w = 0;
    const go = () => { const n = el.clientWidth; if (n) { w = n; draw(n); } }, ro = new ResizeObserver(() => { if (el.clientWidth !== w) go(); });
    ro.observe(el);
    signal.addEventListener("abort", () => ro.disconnect(), { once: true });
    return go;
  };
  /** 答えの絵。破線の丸は、元の答えの場所 (100%の大きさ)。答えが替わると、ほかの候補が右に並ぶ。絵の広さが、確率を表す */
  const answers = (tok) => {
    const el = h("div.l-attn-ans", { role: "img" });
    let one = null, word = "", was = 1;
    const box = (p) => { const n = `calc(var(--l-attn-full) * ${Math.sqrt(p).toFixed(3)})`; return { width: n, height: n }; };
    return {
      el, get ring() { return one?.firstChild; },
      set(want, probs, { low } = {}) {
        const id = tok.encode(want)[0], p = probs[id], others = M.top(probs, 4).filter((x) => x.id !== id && x.p >= 0.05).slice(0, 3);
        el.classList.toggle("low", !!low);
        if (word !== want) { word = want; was = p; one = h("div.l-attn-one.want", h("span.l-attn-ring", h("span", pic(want))), h("span.n", want), h("b")); }
        const ring = one.firstChild;
        ring.querySelector(".l-attn-fall")?.remove();
        if (was >= 0.5 && p < 0.5 && !M.calm()) ring.append(h("span.l-attn-fall", { "aria-hidden": "true", onanimationend: (e) => e.currentTarget.remove() }, pic(want))); // 元の答えが落ちる
        was = p;
        Object.assign(ring.firstChild.style, box(p));
        one.classList.toggle("gone", p < 0.5); one.lastChild.textContent = fmt.pct(p);
        put(el, one, others.map((x) => h("div.l-attn-one", h("span", { style: box(x.p) }, pic(tok.vocab[x.id])), h("span.n", word1(tok.vocab[x.id])), h("b", fmt.pct(x.p)))));
        el.setAttribute("aria-label", `次のトークン：${[[want, p], ...others.map((x) => [tok.vocab[x.id], x.p])].map(([t, q]) => `「${t}」${fmt.pct(q)}`).join("、")}`);
      },
      pop(on = true) { el.classList.remove("l-attn-pop"); if (on && !M.calm()) { void el.offsetWidth; el.classList.add("l-attn-pop"); } },
    };
  };
  /* ------------------------------------------------ 引き出しの棚 (2節と、確認テスト)。割合は本物、前板の言葉は働きに合わせて付けた模型 */
  const KEY = { ある日: "いつ", "、": "区切り", は: "つなぎ", へ: "つなぎ", 海: "どこ", 行きました: "動き", "。": "区切り", "〔始〕": "はじめ" }, BIG = new Set(["ある日", "海"]);
  /** words の1つが1段。rows[i].set(割合) で、その段が開く */
  const chest = (words) => {
    const rows = words.map((w, i) => {
      const big = BIG.has(w) || !KEY[w], t = h("span.t", F.face(w)), key = h("span.key", KEY[w] || "だれ"), val = h("span.val"), tray = h("span.tray", val), num = h("span.num");
      const el = h("div.l-attn-dr", { class: big ? "big" : null, role: "listitem", style: { "--k": words.length - i } }, t, key, h("span.way", tray, num));
      const word = (x) => { t.textContent = F.face(x); put(val, big && h("span", pic(x)), F.face(x)); };
      word(w);
      return { el, big, word, set(p) { tray.style.setProperty("--w", p.toFixed(4)); el.classList.toggle("hit", p >= 0.5); el.classList.toggle("shut", p < 0.005); num.textContent = p < 0.005 ? "" : fmt.pct(p); el.setAttribute("aria-label", `${t.textContent}（見出し「${key.textContent}」）${fmt.pct(p)}`); } };
    });
    return { el: h("div.l-attn-chest", { role: "list", "aria-label": "引き出しの棚。上から順に、文のトークン" }, rows.map((r) => r.el)), rows };
  };
  /** 小さな棚: 探しもの → 3段の見出し → 中身。names が真なら、クエリ・キー・バリューの名札も付ける */
  const trio = (p, names) => {
    const c = chest(["ある日", "花子", "海"]), P = M.pen("qkv");
    c.rows.forEach((r, i) => { r.set(p[i]); r.el.firstChild.replaceChildren(); });
    return h("div.l-attn-trio", names && [h("p", F.cap("クエリ", "ai")), h("p", F.cap("キー")), h("p", F.cap("バリュー", "shu"))], h("span.l-attn-ask", "だれ？"), M.sketch(30, 130, {}, [23, 65, 107].map((y, i) => M.stroke(P.arrow(2, 65, 27, y, i === 1 ? 8 : 5), i === 1 ? "ai" : "soft thin"))), c.el);
  };
  /** 文の札 → 答えの絵。hits が真の札だけ、朱にする (1節のまとめと、確認テスト) */
  const clue = (words, hits, want) => h("div", { role: "img", "aria-label": `「${words.join("")}」の続きは「${want}」。${hits.some(Boolean) ? "効いた札は" + words.filter((_, i) => hits[i]).map((w) => `「${w}」`).join("") : ""}` }, h("div.f-tks.sm", words.map((w, i) => F.tk(w, "sm" + (hits[i] ? " hit" : "")))), F.arrow({ dir: "right", len: 20, seed: want }), h("div.l-attn-one", h("span", { style: { width: "50px", height: "50px" } }, pic(want)), want));
  /** 小さな糸の図。言葉から heads ([名前, "cut" 止めた / "aim" これから止める / なし]) を通って、答えを支える。全部切れると、答えが落ちる。
      まとめの図では大きく、確認テストでは細く (tight) 描く */
  const knot = ({ key, heads, want, p, tight }) => {
    const [W, d, half, k, wide] = tight ? [74, 18.5, 17, 1, 6] : [160, 36, 24, 1.2, 8], cx = W / 2, xs = heads.length === 1 ? [cx] : [cx - d, cx + d], down = heads.every(([, c]) => c === "cut"), y = down ? 120 : 112;
    return s("svg.l-attn-knot", { class: tight ? "tight" : null, viewBox: `0 0 ${W} ${tight ? 164 : 194}`, role: "img", "aria-label": `「${key}」から${heads.map(([n, c]) => `ヘッド${n}${c === "cut" ? "（止めた）" : c ? "（これから止める）" : ""}`).join("と")}を通って、「${want}」をつる図。${tight ? "" : down ? "糸が全部切れて、落ちた" : "切れていない糸が、支えている"}${p == null ? "" : `。${fmt.pct(p)}`}` },
      heads.map(([name, c], i) => { const x = xs[i], off = c === "cut"; return [
        s("path", { class: off ? "cut" : "arc", d: `M${cx} 26C${cx} 42 ${x} 36 ${x} 54`, "stroke-width": off ? 1.6 : wide }),
        !off && s("path.arc", { d: `M${x} 82C${x} 102 ${cx} 94 ${cx} 112`, "stroke-width": wide }),
        s("rect.box", { class: off ? "off" : c || null, x: x - half, y: 53, width: 2 * half, height: 30, rx: 5 }), s("text.name", { x, y: 73 }, name),
        off && s("path.x", { d: `M${x - 7} 90l14 14M${x + 7} 90l-14 14` })]; }),
      s("g.l-attn-svg", tileAt(key, { x: cx, w: key.length * 14 + 14 }, 2, 26, "hit")),
      s("g.art", { transform: `translate(${cx - 24 * k} ${y})${down ? ` rotate(16 ${24 * k} ${24 * k})` : ""} scale(${k})` }, lines(artOf(want))),
      p != null && s("text.word", { x: cx, y: 190 }, `${want} ${fmt.pct(p)}`));
  };
  const HEADS = Array.from({ length: 12 }, (_, i) => [i >> 2, i % 4]), NAME = (k) => `${HEADS[k][0] + 1}-${HEADS[k][1] + 1}`, OFF = (k) => HEADS[k].join("."); // 12個のヘッド (層, 番号) と、画面の名前と、止めるときの鍵
  /** 文を読んだときの、全部のヘッドの割合。att[層][番号][読んでいる位置][見た先] */
  const reading = (model, tok, text) => { const ids = [tok.bos, ...tok.encode(text)]; return { text, ids, words: ["〔始〕", ...tok.split(text)], att: model.run(ids, { inspect: true }).att }; };
  const seen = (D, k, q = D.words.length - 1) => D.att[HEADS[k][0]][HEADS[k][1]][q];

  /* ------------------------------------------------ 文の札を1行に並べ、そこから線を引く (3節と4節) */
  /** 1行に並べた札の、中心と幅。w に入りきる間隔にする */
  const spread = (words, w, k = 1) => {
    const want = words.map((t) => (t === "〔始〕" ? 22 : Math.max(20, F.face(t).length * 14 + 7)) * k), over = Math.max(0, want.reduce((a, b) => a + b, 0) + 2 * (words.length - 1) - w), raw = want.map((n) => n - over / words.length), sum = raw.reduce((a, b) => a + b, 0), gap = Math.min(9 * k, (w - sum) / (words.length - 1)), left = (w - sum - gap * (words.length - 1)) / 2;
    let at = left;
    return raw.map((n) => { const c = at + n / 2; at += n + gap; return { x: c, w: n }; });
  };
  /** 札1枚 (絵の中)。cls: hit 注目の1枚 / now いま読んだ札 / later まだ読んでいない札 */
  const tileAt = (t, p, y, hh, cls) => s("g.tile", { class: [cls, t === "〔始〕" && "mk"].filter(Boolean).join(" ") || null }, s("rect", { x: p.x - p.w / 2, y, width: p.w, height: hh, rx: 4 }), t !== "〔始〕" && !/later|now|hit/.test(cls || "") && s("path", { d: `M${p.x - p.w / 2 + 2} ${y + hh}h${p.w - 4}` }), s("text", { x: p.x, y: y + hh / 2, dy: ".36em" }, t === "〔始〕" ? "始" : F.face(t)));
  /** いま読んだ札から、前の札へ戻る弧。太さと濃さが割合。tall は、いちばん高い弧の高さ */
  const arcs = (w, pos, q, y, tall, thick, tips) => {
    const far = Math.max(1, pos[pos.length - 1].x - pos[0].x), kids = [];
    w.forEach((p, j) => {
      if (p < 0.015) return;
      const a = pos[q].x, b = pos[j].x, r = tips ? 5 : 3, up = j === q ? tall * 0.34 : tall * (0.3 + (0.7 * (a - b)) / far), end = tips && p >= 0.1 ? 7 : 0, d = j === q ? `M${a + r} ${y}C${a + 3 * r} ${y - up * 1.33} ${a - 3 * r} ${y - up * 1.33} ${a - r} ${y - end}` : `M${a} ${y}C${a} ${y - up * 1.33} ${b} ${y - up * 1.33} ${b} ${y - end}`;
      kids.push(s("path.arc", { d, pathLength: 1, "stroke-width": (0.8 + thick * p).toFixed(2), "stroke-opacity": (0.3 + 0.7 * p).toFixed(2) }));
      if (end) kids.push(s("path.point", { d: `M${(j === q ? a - 5 : b) - 6 - p * 3} ${y - 9 - p * 3}h${12 + p * 6}L${j === q ? a - 5 : b} ${y}z`, "fill-opacity": (0.3 + 0.7 * p).toFixed(2) }));
    });
    return kids;
  };

  M.lesson("attn", {
    keywords: ["注意機構", "クエリ・キー・バリュー", "ヘッド"],
    goals: ["次のトークンに効いている言葉を、隠して見つけられる", "クエリ・キー・バリューの役目を、引き出しの図で説明できる", "注目の図だけで理由と決めず、抜いて確かめられる"],
    tomorrow: ["プロンプトのどこが効いているかは、そこを消して答えを比べる。", "文がなめらかでも、名前や場所は、元の資料と見比べる。", "「AIが注目した言葉」は手がかり。理由と言う前に、抜いて確かめる。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "hide",
        title: "どの言葉が効いているか",
        figure: "札を隠すと変わる答え",
        cards: [
          { kind: "see", say: "豆LLM（ページの中で動く、小さな本物のモデル）が、続きを「貝」と当てました。" },
          { kind: "guess", key: "who", say: "主役の「花子」を隠します。「貝」の確率は、どうなるでしょう。", options: ["ほぼ0%", "半分くらい", "変わらない"] },
          { kind: "touch", say: "「貝」は、文のどこにもありません。手がかりになった札を、隠して探してください。", goals: [{ id: "shell", t: "貝が縮む2枚を見つける" }] },
          { kind: "touch", say: "こんどの答えは「花子」です。また「海」が効くでしょうか。", goals: [{ id: "name", t: "花子が縮む2枚を見つける" }] },
          { kind: "got", say: "<mark>効くのは、前のトークンの一部</mark>です。どれが効くかは、そのたびに変わります。", sub: "前のどこを、どれだけ見るかを決める計算を、[[attention|注意機構（アテンション）]]と呼びます。", big: { as: "same", t: "大きなLLMの多くも、前のどこを見るかを、1トークンごとに計算し直しています。" }, work: "プロンプトの一部を消して答えを比べると、効いている言葉が分かります。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          const make = (key, text, want) => { const words = tok.split(text); return { key, words, ids: [tok.bos, ...tok.encode(text)], want, id: tok.encode(want)[0], seen: (st[key] ??= {}), hid: -1 }; };
          const A = make("a", "ある日、花子は海で白い", "貝"), B = make("b", "ある日、花子は海へ行きました。海で", "花子");
          const memo = new Map();
          /** i 番目の札を隠したときの、次のトークンの確率。隠した札は、読めない印 (unk) に替えて渡す。-1 なら何も隠さない */
          const dist = (S, i) => { const k = S.key + i; if (!memo.has(k)) { const ids = S.ids.slice(); if (i >= 0) ids[i + 1] = tok.unk; memo.set(k, M.softmax(model.run(ids).logits)); } return memo.get(k); };
          const prob = (S, i) => dist(S, i)[S.id], drop = (S, i) => Math.max(0, prob(S, -1) - prob(S, i)), strong = (S, i) => drop(S, i) > 0.5;
          const found = (S) => Object.keys(S.seen).filter((i) => strong(S, +i)).map(Number).sort((a, b) => a - b);

          // 図: 隠せる札の列 → 豆LLM → 答えの絵。札の下の升には、隠したときに答えの確率が下がった分だけ、朱がたまる
          const row = (S) => {
            S.tiles = S.words.map((w, i) => { const fill = h("i"), num = h("b"), e = h("button.f-tk.l-attn-tile", { type: "button", onclick: () => press(S, i) }, h("span.w", F.face(w)), h("span.well", fill, num)); e.fill = fill; e.num = num; return e; });
            return (S.el = h("div.l-attn-words", { role: "group", "aria-label": "読ませた文。札を押すと、1枚だけ隠れます", class: S.words.length > 8 ? "low" : null }, S.tiles));
          };
          const key = h("p.l-attn-key"), pipe = F.pipe({ out: "次を当てる", sub: "" }), ans = answers(tok);
          const main = F.scene("attn-hide", row(A), row(B), key, pipe, ans);
          // まとめの図: 2つの文を並べ、効いた札だけを朱にする
          const sum = F.scene("attn-hide-sum", h("div.l-attn-sum", [A, B].map((S) => clue(S.words, S.words.map((_, i) => strong(S, i)), S.want))));
          const el = h("div", main, sum);

          /** 札の列を描く。mode: "look" 見るだけ / "aim" i 番目をこれから隠す / "press" 押せる */
          const paint = (S, mode, aim = -1) => {
            const wells = mode === "press" || S.hid >= 0;
            S.el.classList.toggle("wells", wells); key.hidden = !wells; key.textContent = `隠すと「${S.want}」が下がる分`;
            S.tiles.forEach((e, i) => {
              const d = S.seen[i] ? drop(S, i) : null, on = S.hid === i;
              e.disabled = mode !== "press"; e.classList.toggle("aim", i === aim); e.classList.toggle("big", d > 0.5);
              e.setAttribute("aria-pressed", on);
              e.fill.style.height = (d || 0) * 100 + "%"; e.num.textContent = d == null ? "" : d * 100 < 0.5 ? "0" : "−" + Math.round(d * 100);
              e.setAttribute("aria-label", `「${S.words[i]}」${on ? "（いま隠している）" : ""}${d == null ? "" : d * 100 < 0.5 ? `。隠しても「${S.want}」はほぼ同じ` : `。隠すと「${S.want}」は${(d * 100).toFixed(1)}ポイント下がる`}`);
            });
            ans.set(S.want, dist(S, S.hid), { low: S === B });
          };
          const q = (w) => `「${w}」`;
          const tell = (S) => {
            const i = S.hid;
            if (i < 0) return ctx.result();
            const p = prob(S, i), top = M.argmax(dist(S, i)), all = found(S), w = h("i", q(S.words[i])), now = h("b", `${q(S.want)}は${fmt.pct(p)}`);
            if (!strong(S, i)) return ctx.result(S === B && S.words[i] === "海" ? "さっき効いた" : "", w, "を隠しても、", now, "あります。");
            if (all.length > 1) return ctx.result(w, "を隠すと、", now, `。手がかりは、${all.map((k) => q(S.words[k])).join("と")}でした。`);
            ctx.result(w, "を隠すと、", now, "。1位は", h("b", q(tok.vocab[top]) + fmt.pct(dist(S, i)[top])), "です。もう1枚あります。");
          };
          const goal = (S) => (S === A ? "shell" : "name");
          const count = (S) => { const n = found(S).length; ctx.count(goal(S), `${Math.min(n, 2)}/2`); if (n >= 2) ctx.done(goal(S)); };
          const press = (S, i) => {
            S.hid = S.hid === i ? -1 : i; st[S.key + "Hid"] = S.hid;
            if (S.hid >= 0) S.seen[i] = 1;
            pipe.run(); paint(S, "press"); count(S); tell(S);
          };
          const HANA = A.words.indexOf("花子");
          const told = () => {
            const p = fmt.pct(prob(A, HANA)), k = ctx.guess("who"), w = h("i", "「花子」");
            if (k === 2) ctx.result("予想どおり、", w, "を隠しても、", h("b", `「貝」は${p}`), "で、ほぼ同じです。");
            else ctx.result(k === 0 ? "0%にはなりません。" : "半分にもなりません。", w, "がなくても、", h("b", `「貝」は${p}`), "です。");
          };
          let run = 0;
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++run, S = i === 3 ? B : A;
              main.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 4) return;
              A.el.hidden = S !== A; B.el.hidden = S !== B; ans.pop(false);
              if (i === 0) {
                A.hid = -1; paint(A, "look");
                if (from == null && !M.calm()) { ans.el.style.visibility = "hidden"; pipe.busy(true); await M.sleep(620); ans.el.style.visibility = ""; pipe.busy(false); if (me === run && !ctx.signal.aborted) { pipe.run(); ans.pop(); } } // 開いたら、まず1回当てて見せる
              }
              if (i === 1) { const k = ctx.guess("who"); A.hid = k == null ? -1 : HANA; paint(A, "aim", HANA); if (k != null) told(); }
              if (i >= 2) { S.hid = st[S.key + "Hid"] ?? -1; paint(S, "press"); count(S); tell(S); }
            },
            async pick() {
              const me = ++run;
              A.hid = HANA; A.seen[HANA] = 1;
              A.tiles[HANA].setAttribute("aria-pressed", "true"); pipe.busy(true);
              if (!M.calm()) await M.sleep(520);
              pipe.busy(false);
              if (me !== run || ctx.signal.aborted || ctx.at !== 1) return;
              pipe.run(); paint(A, "aim", HANA); ans.pop(); told();
            },
          };
        },
        more: { title: "注意機構と Transformer", html: `<p>いまのLLMの多くは、[[transformer|Transformer]]という設計をもとにしています。2017年に、翻訳のためのモデルとして発表されました。前から順に読み進める仕組みをやめて、注意機構を中心に組み立てたのが特徴です。</p><p>注意機構そのものは、それより前から翻訳のモデルで使われていました。</p><p>この図で隠した札は、「読めない字」の印に替えて、豆LLMに渡しています。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "qkv",
        title: "見出しで探し、中身を受け取る",
        figure: "引き出しの棚",
        cards: [
          { kind: "see", say: "続きを当てるため、文末の「。」が「だれ？」を探し、合う段が開きました。" },
          { kind: "guess", key: "swap", say: "「花子」を「太郎」に替えます。「だれ？」で変わるのは、どれでしょう。", options: ["開く段", "出てくる中身", "両方"] },
          { kind: "touch", say: "下の札で、探しものを替えてください。割合は、本物の計算の値です。", goals: [{ id: "sea", t: "「海」の段を大きく開ける" }, { id: "few", t: "少しずつ開く札を見つける" }] },
          { kind: "got", say: "<mark>クエリとキーが合うほど</mark>、そのトークンのバリューを多く受け取ります。", sub: "[[qkv|クエリ・キー・バリュー]]は、探しもの・見出し・中身にあたる、数の並びです。", big: { as: "same", t: "2017年のTransformerの論文から続く、標準の作りです。" }, work: "「AIが注目した」と書いてあったら、人の注目ではなく、計算で出た割合だと読みかえます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          // 探しものの札と、その割合を出すヘッド (層, 番号)。割合は本物。札と見出しの言葉は、働きに合わせて付けた模型
          const ASK = [["だれ？", 2, 2], ["どこ？", 2, 0], ["いつ？", 0, 2], ["？", 0, 3]];
          const memo = new Map();
          /** 名前が who のとき、k 番目の探しものが、各トークンを見る割合 (最後の「。」から) */
          const look = (who, k) => {
            if (!memo.has(who)) { const ids = [tok.bos, ...tok.encode(`ある日、${who}は海へ行きました。`)], r = model.run(ids, { inspect: true }); memo.set(who, ASK.map(([, l, e]) => r.att[l][e][ids.length - 1])); }
            return memo.get(who)[k];
          };
          const WORDS = ["〔始〕", ...tok.split("ある日、花子は海へ行きました。")], WHO = WORDS.indexOf("花子"), SEA = WORDS.indexOf("海");
          const main = chest(WORDS), asks = h("div.l-attn-asks"), wire = h("div.l-attn-wire");
          const slips = ASK.map(([t], k) => h("button.l-attn-ask", { type: "button", "aria-label": k === 3 ? "名前の付かない探しもの" : `探しもの「${t}」`, onclick: () => ask(k) }, t));
          const fig = F.scene("attn-qkv", h("div", h("p.l-attn-names", { "aria-hidden": "true" }, h("span", "見出し（模型）"), h("span", "中身")), main.el), h("div", wire, asks));

          // まとめの図: クエリ → キー → バリュー
          const sum = F.scene("attn-qkv-sum", trio([1, 3, 5].map((i) => look("花子", 0)[i]), true));
          const el = h("div", fig, sum);

          let who = "花子", k = 0, run = 0;
          const set = (open = true) => { const w = look(who, k); main.rows.forEach((r, i) => r.set(open ? w[i] : 0)); };
          const drawAsks = (all) => {
            slips.forEach((b, i) => b.setAttribute("aria-pressed", i === k));
            asks.classList.toggle("one", !all);
            put(asks, h("small", "「。」の", h("br"), "探しもの"), all ? slips : h("span.l-attn-ask", ASK[k][0]));
            link();
          };
          /** 選んだ札から、見出しの列の下へ向かう矢印 */
          const link = fit(wire, ctx.signal, (w) => {
            const from = asks.contains(slips[k]) ? slips[k] : asks.lastChild;
            if (!from?.offsetWidth) return;
            const front = main.rows[0].el.children[1], x = from.offsetLeft - asks.offsetLeft + from.offsetWidth / 2, to = front.offsetLeft + front.offsetWidth / 2, P = M.pen("wire" + k); // to は、見出しの列の真ん中
            put(wire, M.sketch(w, 24, {}, M.stroke([P.through([[x, 24], [x, 15], [to, 15], [to, 3]]), P.head(to, 2, 0, -1, 7)], "ai go")));
          });
          /** 探しものが、見出しを下から順に見ていき、合う段が開く */
          const seek = async () => {
            const me = ++run;
            if (M.calm()) { main.el.classList.remove("seek"); set(); return true; }
            set(false); main.el.classList.remove("seek"); void main.el.offsetWidth; main.el.classList.add("seek");
            await M.sleep(520);
            if (me !== run || ctx.signal.aborted) return false;
            main.el.classList.remove("seek"); set();
            return true;
          };
          const b = (i, w) => h("b", `「${WORDS[i] === "花子" ? who : WORDS[i]}」の中身を${fmt.pct(w[i])}`);
          const tell = () => {
            const w = look(who, k), top = M.argmax(w), name = h("i", `「${ASK[k][0]}」`);
            if (w[top] >= 0.5) ctx.result(name, "に合う見出しは、1段だけです。", b(top, w), "受け取ります。");
            else ctx.result(name, "は、どの段も少しずつです。いちばん開いた段でも", h("b", fmt.pct(w[top])), "。中身は混ざって届きます。");
          };
          const mark = () => { const w = look(who, k), top = M.argmax(w); if (top === SEA && w[top] >= 0.5) ctx.done("sea"); if (w[top] < 0.5) ctx.done("few"); };
          const ask = async (n) => {
            k = n; st.k = n; slips.forEach((x, i) => x.setAttribute("aria-pressed", i === n)); link();
            const w = look(who, k);
            ctx.result();
            if (await seek() && ctx.at === 2) { mark(); tell(w); }
          };
          const told = () => {
            const g = ctx.guess("swap"), w = look("太郎", 0), p = fmt.pct(w[WHO]);
            if (g === 1) ctx.result("予想どおり、開くのは同じ段です。中身だけが、", h("b", `「太郎」${p}`), "に替わりました。");
            else ctx.result(g === 0 ? "開く段は同じでした。" : "段は変わりません。", "替わったのは中身だけで、", h("b", `「太郎」が${p}`), "出てきます。");
          };
          return {
            el,
            async to(i, { from } = {}) {
              run++; main.el.classList.remove("seek");
              fig.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 3) return;
              const g = ctx.guess("swap");
              who = i === 1 && g != null ? "太郎" : "花子"; k = i === 2 ? st.k ?? 0 : 0;
              main.rows[WHO].word(who); main.rows[WHO].el.classList.toggle("mine", who === "太郎");
              drawAsks(i === 2);
              if (i === 0 && from == null) { await seek(); return; }
              set();
              if (i === 1 && g != null) told();
              if (i === 2 && st.k != null) { mark(); tell(); }
            },
            async pick() {
              who = "太郎"; main.rows[WHO].word(who); main.rows[WHO].el.classList.add("mine");
              if (await seek() && ctx.at === 1) told();
            },
          };
        },
        more: { title: "合い具合を、割合に直す", html: `<p>豆LLMのクエリとキーは、どちらも24個の数の並びです。同じ場所の数どうしを掛けて、全部足した値が、合い具合になります。</p><p>この値を、[[softmax|ソフトマックス]]という計算で、合計100%の割合に直します。直す前に、数の個数の平方根（24なら約4.9）で割り、値が大きくなりすぎないようにしています。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "heads",
        title: "12個のヘッドが、手分けして見る",
        figure: "12個のヘッドが見ている所",
        cards: [
          { kind: "see", say: "前を見る係（[[head|ヘッド]]）が12個あり、探しものが違います。先の札は、まだ見えません。" },
          { kind: "touch", say: "線の先が、見ている所です。同じ言葉を見ているヘッドを、押して集めてください。", goals: [{ id: "who", t: "「花子」を見る2個を見つける" }, { id: "sea", t: "「海」を見る3個を見つける" }] },
          { kind: "guess", key: "move", say: "「ある日、」を消すと「花子」が1番目です。<span class='keep'>ヘッド3-3</span>は、どこを見るでしょう。", options: ["1番目の「花子」", "3番目の「海」", "どこも見ない"] },
          { kind: "got", say: "ヘッドは、<mark>手分けして前を見ています</mark>。同じ所を見るヘッドもあります。", sub: "見えるのは、自分と前のトークンだけです。後ろを隠す仕掛けを、[[mask|因果マスク]]と呼びます。", big: { as: "partly", t: "小型のGPT-2では、ヘッドの9割以上が、いくつもの役割を兼ねると見積もられました（2024年）。" }, work: "「AIの注目の図」を見たら、ヘッド1個の図か、平均した図かを確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          const LONG = reading(model, tok, "ある日、花子は海へ行きました。"), SHORT = reading(model, tok, "花子は海へ行きました。"), LAST = LONG.words.length - 1, WHO3 = 10; // WHO3 はヘッド 3-3
          const best = (D, k) => { const w = seen(D, k), j = M.argmax(w); return { word: D.words[j], p: w[j], one: w[j] >= 0.5 }; };

          /** ヘッド1個の弧を、大きく見せる図。set({ D 文, k ヘッド, q どこまで読んだか, nums 番号を付ける, open 予想の前 }) */
          const view = (cls) => {
            const box = h("div"), name = h("p"), el = h("div.l-attn-view", { class: cls, role: "img" }, name, box);
            let o = null;
            const draw = fit(box, ctx.signal, (W) => {
              if (!o) return;
              const { D, k, q = D.words.length - 1, nums, open } = o, wide = W > 440, z = wide ? 1.25 : 1, tall = wide ? 104 : 72, y = tall + 12, hh = wide ? 34 : 26, pos = spread(D.words, W, z), w = seen(D, k, q), top = M.argmax(w);
              const under = (t, j, cls2, dy) => s("text." + cls2, { x: pos[j].x, y: y + hh + dy }, t);
              put(box, s("svg.l-attn-svg", { class: wide ? "up" : null, width: W, height: y + hh + 19, viewBox: `0 0 ${W} ${y + hh + 19}`, "aria-hidden": "true", focusable: "false" },
                open ? [s("path.open", { d: `M${pos[q].x} ${y}C${pos[q].x} ${y - 70} ${pos[q].x - 60} ${y - 84} ${pos[4].x + 14} ${y - 62}` }), s("text.ask", { x: pos[4].x, y: y - 54 }, "？")] : arcs(w, pos, q, y, tall, wide ? 12 : 9, true),
                D.words.map((t, j) => tileAt(t, pos[j], y, hh, j > q ? "later" : !open && j === top && w[j] >= 0.5 ? "hit" : j === q ? "now" : "")),
                nums ? D.words.map((t, j) => j > 0 && under(j, j, "no", 15)) : null,
                !open && [...w].map((p, j) => p >= 0.1 && (nums ? s("text.pct", { x: (pos[q].x + pos[j].x) / 2, y: y - tall * (0.3 + (0.7 * (pos[q].x - pos[j].x)) / (pos[pos.length - 1].x - pos[0].x)) - 9 }, fmt.pct(p)) : under(fmt.pct(p, p >= 0.5 ? 1 : 0), j, "pct", 15)))));
            });
            return {
              el,
              set(x, go) {
                o = x; el.classList.toggle("go", !!go && !M.calm());
                put(name, h("b", NAME(x.k)), h("small", `${HEADS[x.k][0] + 1}層目の${HEADS[x.k][1] + 1}番`));
                const w = seen(x.D, x.k, x.q);
                el.setAttribute("aria-label", x.open ? `「${x.D.text}」をヘッド${NAME(x.k)}に読ませる図。どこを見るかは、予想のあとに出る` : `ヘッド${NAME(x.k)}が「${x.D.text}」で見ている所。${M.top(w, 3).map(({ id, p }) => `「${x.D.words[id]}」${fmt.pct(p)}`).join("、")}`);
                draw();
              },
            };
          };
          const big = view(), other = view();
          // 12個の小さな図。押すと、上に大きく出る
          const minis = HEADS.map((_, k) => { const box = h("div"), pin = h("span", { hidden: true }), el = h("button.l-attn-head", { type: "button", onclick: () => press(k) }, box, h("b", NAME(k)), pin); return { el, box, pin }; });
          const board = h("div.l-attn-board", { role: "group", "aria-label": "12個のヘッド" }, minis.map((x) => x.el));
          let q = LAST;
          const drawMinis = fit(board, ctx.signal, (W) => {
            const w = Math.floor((W - 15) / 4) - 4, H = minis[0].el.offsetHeight - 4, pos = spread(LONG.words, (w - 5) * 3.9).map((p) => ({ x: p.x / 3.9 }));
            minis.forEach((x, k) => put(x.box, s("svg.l-attn-svg", { width: w, height: H - 12, viewBox: `0 0 ${w} ${H - 12}`, "aria-hidden": "true", focusable: "false" }, arcs(seen(LONG, k, q), pos, q, H - 18, H - 24, W > 440 ? 5 : 3.6, false), pos.map((p, j) => s("circle", { cx: p.x, cy: H - 16, r: j <= q ? 1.7 : 1, "fill-opacity": j <= q ? 1 : 0.4 })))));
          });
          const el = F.scene("attn-heads", big, other, board);

          const WANT = { 花子: ["who", 2], 海: ["sea", 3] };
          st.seen ??= [];
          const paint = (mode) => {
            minis.forEach((x, k) => {
              const b = best(LONG, k), found = b.one && (mode === "sum" || (mode === "press" && st.seen.includes(k)));
              x.el.disabled = mode !== "press"; x.el.classList.toggle("got", found); x.el.classList.toggle("up", mode === "look" && k === 2); x.pin.hidden = !found;
              if (found && !x.pin.firstChild) put(x.pin, pic(b.word));
              if (mode === "press") x.el.setAttribute("aria-pressed", k === (st.k ?? 2)); else x.el.removeAttribute("aria-pressed");
              x.el.setAttribute("aria-label", `ヘッド${NAME(k)}。いちばん見ているのは「${b.word}」${fmt.pct(b.p)}`);
            });
          };
          const count = () => { for (const [w, [g, n]] of Object.entries(WANT)) { const c = st.seen.filter((k) => best(LONG, k).one && best(LONG, k).word === w).length; ctx.count(g, `${c}/${n}`); if (c >= n) ctx.done(g); } };
          const tell = (k) => {
            const b = best(LONG, k), name = h("i.keep", NAME(k)), want = WANT[b.word], c = want && st.seen.filter((x) => best(LONG, x).one && best(LONG, x).word === b.word).length;
            if (!b.one) return ctx.result(name, "は、いちばん見ている所でも", h("b", `「${b.word}」${fmt.pct(b.p)}`), "。1か所には集中していません。");
            ctx.result(name, "は、", h("b", `「${b.word}」を${fmt.pct(b.p)}`), "見ています。", !want ? "ほかに同じ役割のヘッドはありません。" : c >= want[1] ? `「${b.word}」を見るのは、この${want[1]}個です。` : `仲間が、あと${want[1] - c}個あります。`);
          };
          const press = (k) => { st.k = k; if (!st.seen.includes(k)) st.seen.push(k); big.set({ D: LONG, k }, true); paint("press"); count(); tell(k); };
          const told = () => {
            const g = ctx.guess("move"), p = h("b", `「花子」を${fmt.pct(best(SHORT, WHO3).p)}`);
            if (g === 0) ctx.result("予想どおり、", p, "見ています。場所ではなく、言葉を見ています。");
            else ctx.result(g === 1 ? "3番目には、こだわりません。" : "見る先は、なくなりません。", "1番目に移った", p, "見ています。");
          };
          let run = 0;
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++run;
              board.hidden = i === 2; big.el.hidden = i === 3; other.el.hidden = i !== 2; big.el.classList.toggle("l-attn-old", i === 2);
              q = LAST; paint(i === 1 ? "press" : i === 3 ? "sum" : "look");
              if (i === 0) {
                if (from == null && !M.calm()) for (q = 1; q < LAST; q++) { big.set({ D: LONG, k: 2, q }); drawMinis(); await M.sleep(170); if (me !== run || ctx.signal.aborted) return; } // 1トークンずつ読ませる
                q = LAST; big.set({ D: LONG, k: 2 });
              }
              if (i === 1) { big.set({ D: LONG, k: st.k ?? 2 }); count(); if (st.k != null) tell(st.k); }
              if (i === 2) { const g = ctx.guess("move") != null; big.set({ D: LONG, k: WHO3, nums: true }); other.set({ D: SHORT, k: WHO3, nums: true, open: !g }); if (g) told(); }
              drawMinis();
            },
            async pick() {
              const me = ++run;
              if (!M.calm()) await M.sleep(260);
              if (me !== run || ctx.signal.aborted || ctx.at !== 2) return;
              other.set({ D: SHORT, k: WHO3, nums: true }, true); told();
            },
          };
        },
        more: { title: "大きなモデルのヘッド", html: `<p>豆LLMのヘッドの役割がはっきり見えるのは、学んだ文の型が決まっているからだと考えられます。GPT-3のいちばん大きい型には、1層に96個のヘッドがあります。</p><p>大きなモデルでは、意味の薄い先頭のトークンに、注意が大きく集まることがよくあります（2023年の研究）。理由の説明は、1つに決まっていません。豆LLMにも、先頭の印〔始〕をいちばん見るヘッドがあります。</p><p>「前にAの次にBが来たから、今度もAの次はB」と、くり返しをまねるヘッドも見つかっています（2022年、インダクションヘッド）。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "cut",
        title: "ヘッドを止めて、確かめる",
        figure: "ヘッドの糸で支えた答え",
        cards: [
          { kind: "see", say: "12個のヘッドが、糸で「貝」を支えています。太い糸ほど、「海」を多く見ています。" },
          { kind: "touch", say: "ヘッドを押すと、そのヘッドだけが止まり、糸が切れます。「貝」を落としてください。", goals: [{ id: "drop", t: "「貝」が落ちる1個を見つける" }] },
          { kind: "guess", key: "three", say: "次は「花子」。それを99%見る<span class='keep'>ヘッド3-3</span>を止めると、どうなるでしょう。", options: ["落ちる", "半分に縮む", "落ちない"] },
          { kind: "touch", say: "もう1個止めて、「花子」を<span class='keep'>落として</span>ください。止められるのは2個です。", goals: [{ id: "pair", t: "2個止めて「花子」を落とす" }] },
          { kind: "got", say: "よく見ているヘッドでも、<mark>止めてみるまで、効き目は分かりません</mark>。", sub: "ほかのヘッドが補うことがあるからです。", big: { as: "same", t: "大小いくつものモデルでも、止めたヘッドの働きの一部を、あとの計算が補いました（2024年）。" }, work: "「AIが注目した言葉」も、抜いて答えを比べるまでは、理由とは言えません。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          const make = (text, key, want) => { const D = reading(model, tok, text); return { D, key, want, id: tok.encode(want)[0], at: D.words.indexOf(key), w: HEADS.map((_, k) => seen(D, k)[D.words.indexOf(key)]) }; };
          const A = make("ある日、花子は海で白い", "海", "貝"), B = make("ある日、花子は海へ行きました。海で", "花子", "花子"), THREE = 10; // THREE は 3-3
          const memo = new Map();
          /** cut のヘッドを止めたときの、次のトークンの確率 */
          const dist = (S, cut) => { const k = S.want + [...cut].sort((a, b) => a - b); if (!memo.has(k)) memo.set(k, M.softmax(model.run(S.D.ids, { off: new Set(cut.map(OFF)) }).logits)); return memo.get(k); };
          const prob = (S, cut) => dist(S, cut)[S.id];

          // 図: 文の札 → 12個のヘッド (弁) → 答えの絵。糸の太さは、そのヘッドが言葉を見ている割合。ヘッドを止めると、糸が切れる
          let S = A, cut = [];
          const ans = answers(tok), strings = h("div.l-attn-strings", { "aria-hidden": "true" }), box = h("div.l-attn-valves", { role: "group", "aria-label": "12個のヘッド。押すと止まります" });
          const valves = HEADS.map((_, k) => h("button.l-attn-valve", { type: "button", onclick: () => press(k) }, h("span", NAME(k)), h("b")));
          put(box, valves);
          const harp = h("div.l-attn-harp", strings, box, ans.el);
          const draw = fit(harp, ctx.signal, (W) => {
            const wide = W > 440, [TOP, ROW, tall, all] = wide ? [34, [70, 132], 54, 226] : [26, [53, 100], 44, 172], d = (W + 6) / 13, bw = 2 * d - 6, xs = HEADS.map((_, k) => bw / 2 + k * d), pos = spread(S.D.words, W, wide ? 1.25 : 1), key = pos[S.at];
            harp.classList.toggle("wide", wide); box.style.height = all + "px";
            const ring = ans.ring?.getBoundingClientRect(), me = harp.getBoundingClientRect();
            valves.forEach((b, k) => Object.assign(b.style, { left: xs[k] - bw / 2 + "px", width: bw + "px", top: ROW[k % 2] + "px" }));
            const cx = ring?.width ? ring.left - me.left + ring.width / 2 : W / 2, ry = ring?.width ? ring.top - me.top : all, low = ROW[1] + tall + 4;
            const order = HEADS.map((_, k) => k).sort((a, b) => S.w[a] - S.w[b]); // 太い糸を上に描く
            put(strings, s("svg.l-attn-svg", { class: wide ? "up" : null, width: W, height: harp.offsetHeight }, order.map((k) => {
              const x = xs[k], y = ROW[k % 2], w = S.w[k], thick = (0.9 + (wide ? 14 : 10) * w).toFixed(1), op = (0.35 + 0.65 * w).toFixed(2), up = `M${key.x} ${TOP}C${key.x} ${TOP + 18} ${x} ${TOP + 12} ${x} ${ROW[0] - 2}L${x} ${y}`;
              if (cut.includes(k)) return s("path.cut", { d: up, "stroke-width": 1.4 });
              return s("path.arc", { d: `${up}M${x} ${y + tall - 4}L${x} ${low}C${x} ${low + 16} ${cx} ${ry - 16} ${cx} ${ry}`, "stroke-width": thick, "stroke-opacity": op });
            }), S.D.words.map((t, j) => tileAt(t, pos[j], 0, TOP, j === S.at ? "hit" : ""))));
          });
          const el0 = F.scene("attn-cut", harp);

          // まとめの図: 1本でつった答えと、2本でつった答え
          const sum = F.scene("attn-cut-sum", h("div.l-attn-knots",
            knot({ key: "海", heads: [["3-1", "cut"]], want: "貝", p: prob(A, [8]) }),
            knot({ key: "花子", heads: [["2-2"], ["3-3", "cut"]], want: "花子", p: prob(B, [THREE]) })));
          const el = h("div", el0, sum);

          let mode = "look", run = 0;
          const paint = (aim = -1) => {
            valves.forEach((b, k) => {
              const on = cut.includes(k);
              b.disabled = mode !== "press"; b.classList.toggle("aim", k === aim); b.setAttribute("aria-pressed", on);
              b.lastChild.textContent = Math.round(S.w[k] * 100) + "%";
              b.setAttribute("aria-label", `ヘッド${NAME(k)}。「${S.key}」を${fmt.pct(S.w[k])}見ている${on ? "（止めている）" : ""}`);
            });
            ans.set(S.want, dist(S, cut), { low: true });
            draw();
          };
          const q = (t) => `「${t}」`, now = () => h("b", `${q(S.want)}は${fmt.pct(prob(S, cut))}`);
          const same = () => { const ids = S.D.ids.slice(); ids[S.at] = tok.unk; const a = M.top(M.softmax(model.run(ids).logits), 3).map((x) => x.id), b = M.top(dist(S, cut), 3).map((x) => x.id); return a.every((x) => b.includes(x)); }; // 言葉を隠したときと、同じ物が並んだか
          const tell = () => {
            if (!cut.length) return ctx.result();
            const p = prob(S, cut), names = h("i", cut.map((k, j) => [j ? " と " : null, h("span.keep", NAME(k))])), first = M.top(dist(S, cut), 1)[0];
            if (p >= 0.5) return ctx.result(names, "を止めても、", now(), "あります。", S === A ? ["「海」を見ているのは", h("b", fmt.pct(S.w[cut[0]], 0)), "でした。"] : cut.length > 1 && !st.fell ? "ほかの組も試してください。" : "");
            ctx.result(names, "を止めると、", now(), "。", S === A && same() ? "「海」が届かず、ほかの白い物が並びました。" : ["1位は", h("b", q(tok.vocab[first.id]) + fmt.pct(first.p)), "です。"]);
          };
          const mark = () => { if (prob(S, cut) >= 0.5) return; ctx.done(S === A ? "drop" : "pair"); if (S === B) st.fell = true; };
          const press = (k) => {
            const max = S === A ? 1 : 2;
            if (cut.includes(k)) cut = cut.filter((x) => x !== k); else cut = [...cut, k].slice(-max - 1); // 止められる数を超えたら、古いほうを戻す
            if (cut.length > max) cut = max === 1 ? cut.slice(-1) : [cut.includes(THREE) && k !== THREE ? THREE : cut[1], k];
            st[S === A ? "cutA" : "cutB"] = cut.slice();
            paint(); mark(); tell();
          };
          const told = () => {
            const g = ctx.guess("three"), p = h("b", `「花子」は${fmt.pct(prob(B, [THREE]))}`);
            if (g === 2) ctx.result("予想どおりです。", p, "で、落ちません。ほかの糸が、支えています。");
            else ctx.result(g === 0 ? "落ちません。" : "縮みもしません。", p, "あります。ほかの糸が、支えています。");
          };
          return {
            el,
            to(i) {
              run++;
              el0.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 4) return;
              const g = ctx.guess("three") != null;
              S = i < 2 ? A : B; mode = i === 1 || i === 3 ? "press" : "look";
              cut = i === 0 ? [] : i === 1 ? (st.cutA ?? []).slice() : i === 2 ? (g ? [THREE] : []) : (st.cutB ?? [THREE]).slice();
              ans.pop(false); paint(i === 2 ? THREE : -1);
              if (i === 1 || i === 3) { mark(); if (i === 1 || st.cutB) tell(); }
              if (i === 2 && g) told();
            },
            async pick() {
              const me = ++run;
              if (!M.calm()) await M.sleep(200);
              if (me !== run || ctx.signal.aborted || ctx.at !== 2) return;
              cut = [THREE]; paint(THREE); told();
            },
          };
        },
        more: { title: "「注目した言葉」は、理由になるのか", html: `<p>2019年の研究では、いまのLLMより前の型のモデルで、注目の割合を大きく変えても、ほぼ同じ答えになる例が多く見つかりました。</p><p>同じ年に、「だから説明に使えない、とまでは言えない」という反論も出ました。注目の割合は、手がかりにはなりますが、理由の証明にはなりません。</p>` },
      },

      /* ---------------------------------------------------------------- 5節 */
      {
        id: "tale",
        title: "止めたまま、話を書かせる",
        figure: "豆LLMが書いた6コマの話",
        cards: [
          { kind: "see", say: "1コマ目の続きを、豆LLMが5コマ書きました。花子のひろった貝が、最後まで出てきます。" },
          { kind: "guess", key: "who", say: "「花子」を見る2個を止めて、書き直させます。どんな話になるでしょう。", options: ["花子の話", "別人の話", "でたらめ"] },
          { kind: "touch", say: "文はなめらかでも、つじつまの合わないコマがあります。押して、丸で囲んでください。", goals: [{ id: "odd", t: "おかしいコマを2つ囲む" }] },
          { kind: "touch", say: "こんどは、場所を見る <span class='keep'>3-1</span> を止めました。行き先を替えてください。", goals: [{ id: "place", t: "変な話になる場所を見つける" }] },
          { kind: "got", say: "注意機構が前のトークンの情報を届けるから、<mark>話のつじつまが合います</mark>。", sub: "ヘッドを止めると、名前や物が食い違いました。", big: { as: "partly", t: "大きなモデルも、前を見て話をそろえます。長い文章では、見落としもあります（[[no:window]]）。" }, work: "名前や数字は、なめらかな文でも、資料と見比べます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, W = M.data.world;
          const THINGS = new Set([...Object.values(W.things).flat().map(([t]) => t)]), PLACES = ["海", "川", "山", "畑", "庭", "市場"], WHO = [5, 10], SEA = [8]; // WHO は 2-2 と 3-3、SEA は 3-1
          const SHORT = { すいていました: "はらぺこ", 行きました: "行った", ひろいました: "ひろった", つりました: "つった", とりました: "とった", つみました: "つんだ", ほりました: "ほった", ぬきました: "ぬいた", 買いました: "買った", くみました: "くんだ", 会いました: "会った", まよっていました: "まよった", あげました: "あげた", 食べました: "食べた", 喜びました: "喜んだ", 送りました: "送った", 帰りました: "帰った", 落としました: "落とした", 見つけました: "見つけた", 返しました: "返した" };
          /** 文1つを、絵にする部品に分ける: だれ / 何を / だれに / どこで / した */
          const parse = (words) => { const who = words.filter((t) => W.names.includes(t) || W.animals.includes(t)), verb = words[words.length - 2]; return { text: words.join(""), who: who[0], to: who[1], thing: words.find((t) => THINGS.has(t)), place: words.find((t) => W.places.includes(t)), big: words.includes("大きな"), verb, did: SHORT[verb] || verb }; };
          const memo = new Map();
          /** 行き先と、止めるヘッドを決めて、6コマの話にする (1コマ目は渡す文。続きは、いちばん確率の高いトークンを選び続けたもの) */
          const story = (place, off) => {
            const k = place + off;
            if (!memo.has(k)) {
              const first = `ある日、花子は${place}へ行きました。`, list = [tok.split(first)];
              let line = [];
              for (const { id } of model.generate([tok.bos, ...tok.encode(first)], { max: 90, stop: tok.eos, off: new Set(off.map(OFF)) })) { if (id === tok.eos) break; line.push(tok.vocab[id]); if (tok.vocab[id] === "。") { list.push(line); line = []; if (list.length === 6) break; } }
              memo.set(k, list.map(parse));
            }
            return memo.get(k);
          };
          /** つじつまの合わないコマ。"new" 話の人が急に替わった / "self" 自分に渡している / "item" その場所にない物 */
          const odd = (S, i) => {
            const f = S[i];
            if (f.to && f.to === f.who) return "self";
            if (i && W.names.includes(f.who) && f.who !== S[0].who && S.slice(0, i).every((g) => g.who !== f.who)) return "new";
            if (i && f.thing && f.place && !W.things[f.place].some(([t, v]) => t === f.thing && v === f.verb)) return "item";
            return null;
          };

          // 図: 止めたヘッドの札 → 6コマ → 行き先の札
          const note = h("p.l-attn-off"), comic = h("div.l-attn-comic", { role: "group", "aria-label": "6コマの話" });
          const places = h("div.l-attn-places", { role: "group", "aria-label": "行き先" }, PLACES.map((p) => h("button.l-attn-place", { type: "button", onclick: () => go(p) }, h("i", pic(p)), p)));
          const main = F.scene("attn-tale", note, comic, places);
          /** 1コマの絵。左が、する人。右が、相手か場所。物は、渡すときは2人のあいだ (矢印つき)、ほかは上か右に置く */
          const cast = (f) => {
            const one = (t, cls, bare) => h("span", { class: cls }, h("i", pic(t)), bare ? null : t), right = f.to ?? f.place, over = f.thing && right;
            return h("span.cast", over && h("span.over", { class: f.big ? "big" : null }, h("i", pic(f.thing)), f.to && M.sketch(46, 9, {}, M.stroke(["M3 4.500H42", "M37 .8L43 4.500L37 8.200"], ""))), one(f.who, right || f.thing ? null : "alone"), right ? one(right) : f.thing && one(f.thing, "obj", true));
          };
          const cap = (f) => (f.thing ? `${f.thing}を${f.did}` : f.did);
          const maru = () => s("svg.maru", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("path", { d: M.pen("maru").ring(50, 50, 48, 47) }));
          const frame = (f, i, { press: on, ring, fresh } = {}) => h("button.l-attn-koma", { type: "button", disabled: !on, class: [i ? null : "given", fresh && "new"].filter(Boolean).join(" ") || null, "aria-pressed": on ? !!ring : null, "aria-label": `${i + 1}コマ目。${f.text}${ring ? "（丸で囲んだ）" : ""}`, onclick: on ? () => mark(i) : null }, cast(f), h("span.say", cap(f)), ring && maru());
          const blank = () => h("div.l-attn-koma.empty", { "aria-hidden": "true" });
          const chips = (off) => put(note, "止めたヘッド", off.length ? off.map((k) => h("span.l-attn-valve.off", h("span", NAME(k)))) : h("span.l-attn-none", "なし"));

          // まとめの図: 前のコマから名前が届くとき / 届かないとき
          const N = story("海", []), X = story("海", WHO), P = M.pen("tale");
          const pair = (S, cutit) => h("div", frame(S[0], 0), M.sketch(84, 60, { label: cutit ? "名前が届かない" : "名前が届く" }, cutit ? [M.stroke([P.line(4, 30, 28, 30)], "shu"), M.stroke([P.line(56, 30, 74, 30), P.head(79, 30, 1, 0, 9)], "soft"), M.stroke(["M34 22l16 16M50 22l-16 16"], "")] : M.stroke(P.arrow(4, 30, 79, 30, 9), "shu"), s("text", { x: 42, y: 16, "text-anchor": "middle" }, "花子")), frame(S[1], 1));
          const sum = F.scene("attn-tale-sum", h("div.l-attn-pairs", pair(N, false), pair(X, true)));
          const el = h("div", main, sum);

          let run = 0, now = N;
          const draw = (o = {}) => put(comic, Array.from({ length: 6 }, (_, i) => (o.upto != null && i > o.upto ? blank() : now[i] ? frame(now[i], i, { press: o.press, ring: o.rings?.includes(i), fresh: o.upto === i && i > 0 }) : blank())));
          /** 1コマずつ書いていく様子を見せる */
          const write = async (me, o) => { if (!M.calm()) for (let i = 0; i < 5; i++) { draw({ upto: i }); await M.sleep(170); if (me !== run || ctx.signal.aborted) return false; } draw(o); return true; };
          const quote = (f) => h("b", `「${f.text}」`);
          const wrong = (S) => S.map((_, i) => i).filter((i) => odd(S, i));
          const count = () => { const n = (st.marks ??= []).length, all = wrong(X).length; ctx.count("odd", `${n}/${all}`); if (n >= all) ctx.done("odd"); };
          const mark = (i) => {
            const why = odd(X, i), f = X[i];
            st.marks ??= [];
            if (why && !st.marks.includes(i)) st.marks.push(i);
            draw({ press: true, rings: st.marks }); comic.children[i]?.focus({ preventScroll: true });
            count();
            const left = wrong(X).length - st.marks.length;
            ctx.result(why ? [quote(f), why === "self" ? "渡す人と、受け取る人が同じです。" : "花子が、別の人に替わりました。", left ? `あと${left}つです。` : ""] : i ? [quote(f), "は、前のコマと合っています。"] : "1コマ目は、渡した文です。花子が海へ行きました。");
          };
          const tellPlace = () => {
            const S = story(st.place, SEA), i = wrong(S)[0];
            if (i != null) { st.strange = true; return ctx.result(quote(S[i]), `${st.place}の話に、ほかの場所の物が入りました。`); }
            ctx.result(h("i", `「${st.place}」`), "では", h("b", `「${cap(S[1])}」`), "。つじつまは合っています。", !st.strange && "ほかの行き先も試してください。");
          };
          const showPlace = () => { const S = (now = story(st.place, SEA)); [...places.children].forEach((b, i) => b.setAttribute("aria-pressed", PLACES[i] === st.place)); return S; };
          const go = async (p) => {
            const me = ++run;
            st.place = p; st.went = true; ctx.result(); const S = showPlace(), bad = wrong(S);
            if (!await write(me, { rings: bad }) || ctx.at !== 3) return;
            if (bad.length) ctx.done("place");
            tellPlace();
          };
          const told = () => {
            const g = ctx.guess("who"), f = h("b", `「${X[1].who}」`);
            ctx.result(g === 1 ? "予想どおり、" : g === 0 ? "花子は1コマ目だけで、" : "文はなめらかなまま、", f, "の話になりました。前の「花子」が、届いていません。");
          };
          return {
            el,
            async to(i, { from } = {}) {
              const me = ++run, g = ctx.guess("who") != null;
              main.hidden = i === 4; sum.hidden = i !== 4; places.hidden = i !== 3; comic.classList.toggle("low", i === 3);
              if (i === 4) return;
              if (i === 0) { now = N; chips([]); if (from == null) await write(me, {}); else draw(); }
              if (i === 1) { now = g ? X : N; chips(g ? WHO : []); draw(); if (g) told(); }
              if (i === 2) { now = X; chips(WHO); draw({ press: true, rings: st.marks }); count(); }
              if (i === 3) { st.place ??= "海"; chips(SEA); const S = showPlace(); draw({ rings: wrong(S) }); if (wrong(S).length) ctx.done("place"); if (st.went) tellPlace(); }
            },
            async pick() {
              const me = ++run;
              now = X; chips(WHO);
              if (await write(me, {}) && ctx.at === 1) told();
            },
          };
        },
        more: { title: "長い文章ほど、計算が重くなる", html: `<p>標準の注意機構は、どのトークンからも、自分と、前の全部のトークンを見ます。組の数は、10トークンで55組、20トークンで210組、40トークンで820組です。</p><p>長さが2倍になると、注意の計算は約4倍に増えます。長い文章に時間と費用がかかる理由の1つです。一度した計算を取っておき、くり返さない工夫もあります（[[ch:speed]]）。</p>` },
      },
    ],

    quiz: [
      { id: "clue", type: "tap", layout: "row", q: "「大きな」のほかに、いちばん効いていた札はどれですか。", note: "札を1枚押して、答えてください。", fig: () => F.scene("attn-clue", h("div.l-attn-sum", clue(["花子", "は", "畑", "で", "大きな"], [], "大根"))), parts: [
        { t: "花子", why: "隠しても、「大根」は64%から60%になるだけです。主役でも、ここでは手がかりになりません。" },
        { t: "は", why: "隠しても、「大根」は1位のままです。" },
        { t: "畑", ok: true, why: "畑で採れる物、という手がかりです。隠すと「大根」は1%を切り、1位は「きのこ」に替わります。" },
        { t: "で", why: "隠しても「大根」は約48%残ります。1位は「いも」に替わりますが、どちらも畑の物です。" },
      ] },
      { id: "names", type: "sort", q: "引き出しの図です。4つを、それぞれ何と呼びますか。", fig: () => F.scene("attn-names", trio([0, 0.999, 0])), bins: ["クエリ", "キー", "バリュー"], items: [
        { t: "左の「だれ？」", bin: 0, why: "探しものです。いま計算しているトークンが出します。" },
        { t: "段の「だれ」", bin: 1, why: "見出しです。クエリと合うほど、割合が大きくなります。" },
        { t: "出てきた「花子」", bin: 2, why: "中身です。割合に応じて受け取ります。" },
        { t: "段の「どこ」", bin: 1, why: "これも見出しです。「だれ？」とは合わないので、段は開きません。" },
      ] },
      { id: "strings", type: "tap", layout: "row", q: "藍色の太枠のヘッドを止めます。答えが落ちずに残るのは、どれですか。", parts: [
        { name: "「貝」を3-1だけで支え、3-1を止める図", fig: () => knot({ key: "海", heads: [["3-1", "aim"]], want: "貝", tight: true }), why: "「海」をよく見ていたのは、この1個だけでした。「貝」は3.4%まで落ちます。" },
        { name: "「花子」を2個で支え、3-3だけを止める図", fig: () => knot({ key: "花子", heads: [["2-2"], ["3-3", "aim"]], want: "花子", tight: true }), ok: true, why: "<span class='keep'>2-2</span> が残って、支えます。「花子」は99.1%で、落ちませんでした。" },
        { name: "「花子」を2個で支え、2個とも止める図", fig: () => knot({ key: "花子", heads: [["2-2", "aim"], ["3-3", "aim"]], want: "花子", tight: true }), why: "補い合う2個が、どちらも止まります。「花子」は6.9%まで落ちます。" },
      ] },
      { id: "reason", q: "AIは、色の濃い所をよく見ました。「至急」が理由かを、どう確かめますか。", fig: () => F.scene("attn-mail", h("div.l-attn-mail", { role: "img", "aria-label": "メール「至急 見積書を送って」が「急ぎ」に分けられた図。「至急」の色がいちばん濃い" }, h("p", h("span.much", "至急"), h("span", "見積書"), h("span.none", "を"), h("span", "送って")), F.arrow({ dir: "right", len: 22, seed: "mail" }), h("b", "急ぎ"))), options: [
        { t: "「至急」を消したメールを、もう一度分けさせる", ok: true, why: "「急ぎ」でなくなれば、効いていたと言えます。変わらなければ、ほかの手がかりでも足りていました。" },
        { t: "「至急」の色が、ほかの言葉より濃いかを調べる", why: "濃さは、見た割合です。よく見ている言葉でも、抜いて答えが変わらないことがあります。" },
        { t: "「なぜ急ぎなのか」と、同じAIに説明させる", why: "もっともらしい説明が返ります。その説明が、実際の計算と同じとは限りません。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「AIが注目した言葉」の図を見て、「この言葉が理由だ」と言っています。注意機構が計算していることと、確かめ方を、2〜3文で説明してください。",
      points: ["次のトークンを当てるために、前のどこをどれだけ見るかを計算している", "見る役のヘッドは何個もあり、よく見ていても、効いているとは限らない", "その言葉を抜いて、答えが変わるかを比べると確かめられる"],
      model: "注意機構は、次のトークンを当てるために、前のどのトークンを、どれだけ見るかを計算しています。見る役のヘッドは何個もあり、よく見ている言葉でも、抜いて答えが変わらないことがあります。図は手がかりにして、その言葉を消した文でも答えを比べてから、理由だと判断します。",
    },

    sources: [
      { t: "Vaswani ほか（2017）, Attention Is All You Need（Transformer、クエリ・キー・バリュー、後ろを隠す仕掛け）", u: "https://arxiv.org/abs/1706.03762" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3のヘッドの数）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Kissane ほか（2024）, Interpreting Attention Layer Outputs with Sparse Autoencoders（GPT-2のヘッドの役割の数）", u: "https://arxiv.org/abs/2406.17759" },
      { t: "Rushing, Nanda（2024）, Explorations of Self-Repair in Language Models（止めたヘッドを、あとの計算が補う）", u: "https://arxiv.org/abs/2402.15390" },
      { t: "Jain, Wallace（2019）, Attention is not Explanation（注目の割合と説明）", u: "https://arxiv.org/abs/1902.10186" },
      { t: "Wiegreffe, Pinter（2019）, Attention is not not Explanation（上の論文への反論）", u: "https://arxiv.org/abs/1908.04626" },
      { t: "Xiao ほか（2023）, StreamingLLM の公式リポジトリ（先頭に集まる注意）", u: "https://github.com/mit-han-lab/streaming-llm" },
      { t: "Gu ほか（2024）, When Attention Sink Emerges in Language Models（先頭に集まる理由の説明の1つ）", u: "https://arxiv.org/abs/2410.10781" },
      { t: "Barbero ほか（2025）, Why do LLMs attend to the first token?（別の説明）", u: "https://arxiv.org/abs/2504.02732" },
      { t: "Olsson ほか（2022）, In-context Learning and Induction Heads（くり返しをまねるヘッド）", u: "https://arxiv.org/abs/2209.11895" },
      { t: "Duman Keles ほか（2022）, On The Computational Complexity of Self-Attention（長さと計算の量）", u: "https://arxiv.org/abs/2209.04881" },
    ],
  });
})((globalThis.Mame ??= {}));
