/* window コンテキストウィンドウ
   4つの図: 会話が流れる枠 → 階段 → 行が消える紙 → 札を詰める入れ物。どれも「渡す分の大きさ」を、長さか広さで見せる。
   1・3・4節の答えは、その場で豆LLMが書いた本物。2節は計算例 (質問300・答え700トークン) で、料金は、出典の公式ページの、2026年12月の値。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;

  M.css("window", `
/* 大きさ。--x = 舞台の高さの余り。それを行や段の数で割って、図を舞台いっぱいの高さにする
   --k 会話の行 (1トークンの高さ) / --h 階段の1段 (--h1 は1〜2枚目) / --r 紙の1行 / --tag 会話の札 / --cell 質問の札 / --m まとめの図の1目盛り */
.l-window-scene { --x: clamp(0px, 100svh - 664px, 136px); --h: calc(12px + var(--x) / 23); --h1: calc(16px + var(--x) / 20); --r: calc(23px + var(--x) / 12); --tag: calc(44px + var(--x) / 7); --cell: calc(60px + var(--x) / 4); --m: calc(1px + var(--x) / 125); }
.l-window-scene .f-win { --k: calc(3.6px + var(--x) / 57); }
.l-window-scene .f-win-out { height: max(46px, calc(var(--k) * 9 + 6px)); } /* 外へ出た話が、1つは切れずに見える高さ */
@media (max-height: 650px) { .l-window-scene { --h: 10.4px; --h1: 14.8px; --r: 21.2px; --cell: 50px; --m: .88px; } .l-window-scene .f-win { --k: 3.1px; } .l-window-scene .f-win-out { height: 35px; } }
@media (max-width: 699px) and (min-height: 800px) { .l-window-scene { --x: clamp(90px, 100svh - 706px, 200px); } } /* カードの字が大きくなる分を引く */
/* 図が左、カードが右のとき */
@media (min-width: 700px) and (min-height: 540px) {
  .l-window-scene { --x: clamp(0px, 100svh - 558px, 200px); --h: calc(16.2px + var(--x) / 24); --h1: calc(19px + var(--x) / 21); --r: calc(28.4px + var(--x) / 13); --tag: calc(53px + var(--x) / 7.6); --cell: calc(72px + var(--x) / 6); --m: calc(1.9px + var(--x) / 260); }
  .l-window-scene .f-win { --k: calc(5.5px + var(--x) / 62); }
  .l-window-scene .f-win-out { height: calc(var(--k) * 9 + 5px); }
}
@media (min-width: 700px) and (min-height: 700px) { .l-window-scene { --x: clamp(0px, 100svh - 580px, 188px); } .l-window-scene .f-win-row p, .l-window-scene .f-win-row span { font-size: var(--fs-body); } }
@media (min-width: 1100px) and (min-height: 700px) { .l-window-scene { --x: clamp(0px, 100svh - 594px, 176px); } }

/* 1節: 枠 → 豆LLM → 答え */
.l-window-flow { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 0 6px; margin-top: -6px; }
.l-window-flow .f-box { min-width: 100px; padding-inline: 8px; }
.l-window-flow .f-reply-said { white-space: nowrap; }
.l-window-nw { white-space: nowrap; } /* 結果の文の中の数。途中で折り返さない */
.l-window-go { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; padding-left: 40px; }
.l-window-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.l-window-mini { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 4px; min-width: 0; }
.l-window-mini > .f-cap { text-align: center; }
.l-window-gone { width: 100%; height: calc(18 * var(--m) + 4px); padding: 0 9px; }
.l-window-pane { width: 100%; display: grid; gap: 3px; padding: 5px; border: 3px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 30%, var(--sheet)); }
.l-window-pane i, .l-window-gone i { display: grid; place-items: center; height: calc(18 * var(--m)); border: 1.2px solid var(--pencil2); border-radius: 4px; background: var(--sheet); font: 600 var(--fs-tick)/1 var(--head); font-style: normal; }
.l-window-pane .l-window-mine { border: 1.8px solid var(--ai); background: var(--ai-wash); color: var(--ai); }
.l-window-gone i { border-style: dashed; background: var(--hatch-ink), var(--sheet); color: var(--ink2); }
.l-window-gone i span { padding: 0 4px; background: var(--sheet); text-decoration: line-through; }
.l-window-mini .f-reply-said { padding-inline: 8px; font-size: var(--fs-tick); white-space: nowrap; }

/* 2節: 階段。横1本が1回分。1段の高さをそろえるので、広さが合計になる */
.l-window-stairs { --side: 50px; --gap: 9px; position: relative; padding-left: var(--side); }
.l-window-steps { position: relative; transition: height .3s var(--ease); }
.l-window-high { --h: var(--h1); } /* つまみもボタンもないカードでは、舞台に高さがあるので、段を高くする */
.l-window-step { position: absolute; left: 0; right: 0; height: var(--h); display: flex; transition: top .3s var(--ease); }
.l-window-step i { flex: none; height: calc(var(--h) - 2px); border: 0 solid var(--ai); border-width: 1px 0; background: var(--hatch-ai), color-mix(in srgb, var(--ai-wash) 70%, var(--sheet)); transition: width .3s var(--ease), background-color .3s; }
.l-window-step .l-window-ans { border-color: var(--shu); border-width: 1px; background: var(--shu); }
.l-window-short .l-window-ans { background: var(--hatch-shu), var(--shu-wash); }
.l-window-pale .l-window-kept { border-color: color-mix(in srgb, var(--ai) 45%, var(--sheet)); background: var(--sheet); }
.l-window-step small, .l-window-rest small { position: absolute; right: 100%; top: 50%; margin-right: 5px; transform: translateY(-50%); font: 600 var(--fs-tick)/1 var(--head); color: var(--ink2); white-space: nowrap; }
.l-window-rest { position: absolute; left: 0; right: 0; top: calc(var(--h) * 10 + 4px); height: calc(var(--h) * 10 - 5px); display: grid; place-items: center; border: 1.8px dashed var(--pencil2); border-radius: 5px; } /* 11〜20回目。まだ分からない所 */
.l-window-rest[hidden] { display: none; }
.l-window-rest small { top: calc(100% - var(--h) / 2); }
.l-window-rest span { font: 700 calc(var(--h) * 3.4)/1 var(--head); color: var(--pencil2); }
.l-window-short small { color: var(--shu-ink); }
.l-window-new { animation: l-window-drop .26s var(--ease); }
@keyframes l-window-drop { from { transform: translateY(calc(var(--h) * -1)); opacity: .5; } }
.l-window-over { position: absolute; left: var(--side); right: 0; top: 0; height: calc(var(--h) * 20); pointer-events: none; }
.l-window-over svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.l-window-over path { fill: none; stroke: var(--pencil); stroke-width: 2.4; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-window-over .l-window-halo { stroke: var(--sheet); stroke-width: 6; }
.l-window-over .l-window-ghost { stroke: var(--pencil2); stroke-width: 1.6; stroke-dasharray: 5 4; }
.l-window-over .f-no { position: absolute; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-color: var(--pencil); background: var(--sheet); font-size: var(--fs-note); color: var(--ink); }
.l-window-again { position: absolute; left: 30%; top: 73%; padding: 1px 8px; transform: translate(-50%, -50%); border: 1.2px solid var(--pencil2); border-radius: 4px; background: var(--sheet); font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink); white-space: nowrap; }
.l-window-pop .f-no { animation: f-in .3s var(--ease) both; }
.l-window-info { position: absolute; right: 0; top: 0; display: grid; gap: 1px; justify-items: end; font: 600 var(--fs-note)/1.35 var(--head); color: var(--ink2); }
.l-window-info b { font: 700 var(--fs-lead)/1.3 var(--mono); font-variant-numeric: tabular-nums; color: var(--ink); }
.l-window-info b small { margin-left: 3px; font: 600 var(--fs-tick)/1 var(--head); }
.l-window-bars { display: grid; gap: 5px; width: 168px; }
.l-window-bars p { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; font: 600 var(--fs-tick)/1.3 var(--head); }
.l-window-bars p span { font: 700 var(--fs-tick)/1.3 var(--mono); color: var(--ink); }
.l-window-bars div { position: relative; display: flex; height: 15px; border: 1.2px dashed var(--pencil2); }
.l-window-bars div i { flex: none; background: var(--hatch-ai), color-mix(in srgb, var(--ai-wash) 70%, var(--sheet)); border-right: 1.4px solid var(--ai); transition: width .35s var(--ease); }
.l-window-bars div .l-window-ans { background: var(--shu); border-color: var(--shu); }
.l-window-bars .l-window-half::after { content: ""; position: absolute; left: 50%; top: -5px; bottom: -5px; border-left: 2.4px solid var(--pencil); }
.l-window-key { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-window-key span { display: inline-flex; align-items: center; gap: 5px; }
.l-window-key i { width: 18px; height: 12px; border: 1px solid var(--ai); background: var(--hatch-ai), color-mix(in srgb, var(--ai-wash) 70%, var(--sheet)); }
.l-window-key .l-window-ans { border-color: var(--shu); background: var(--shu); }
.l-window-key em { padding: 0 7px; border: 1.2px solid var(--pencil2); border-radius: var(--wob-s); font-style: normal; }
.l-window-two .l-window-stairs { --h: calc(6 * var(--m)); --side: 0px; --gap: 0px; width: 100%; }
.l-window-two .l-window-over .f-no { width: 24px; height: 24px; margin: -12px 0 0 -12px; font-size: var(--fs-tick); }

/* 3節: ウィンドウに入った12行の紙。枠は、渡した行だけを囲む */
.l-window-paper { --keep: 12; position: relative; padding: 25px 8px 6px 5px; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: manipulation; }
.l-window-paper > .f-win-name { top: 0; }
.l-window-rim { position: absolute; left: 0; right: 0; top: 12px; height: calc(var(--r) * var(--keep) + 18px); border: 3px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 30%, var(--sheet)); transition: height .3s var(--ease); }
.l-window-sentnow { animation: f-sent .7s var(--ease); }
.l-window-line { position: relative; display: grid; grid-template-columns: 24px minmax(0, 1fr) 42px; align-items: center; gap: 4px; height: var(--r); }
.l-window-line > span:first-child { font: 400 var(--fs-tick)/1 var(--mono); color: var(--ink2); text-align: right; }
.l-window-line p { position: relative; display: flex; align-items: center; height: calc(var(--r) - 2px); padding: 0 6px; border-bottom: 1px solid color-mix(in srgb, var(--pencil2) 55%, transparent); font-size: var(--fs-note); line-height: 1; white-space: nowrap; }
.l-window-line p b { display: flex; align-items: center; height: 100%; padding: 0 3px; font-weight: inherit; transition: opacity .25s; }
.l-window-line p i { position: absolute; left: 0; top: 3px; bottom: 3px; width: 0; border: 0 solid var(--shu); background: var(--hatch-shu), color-mix(in srgb, var(--shu-wash) 80%, var(--sheet)); opacity: 0; transition: width .45s var(--ease), opacity .2s; }
.l-window-line[aria-selected="true"] p { border-bottom-color: var(--ai); background: var(--ai-wash); box-shadow: inset 0 0 0 1.8px var(--ai); border-radius: 4px; font-weight: 700; color: var(--ai); }
.l-window-line[data-ok="false"]:not([aria-selected="true"]) p { color: var(--ink2); } /* 渡したのに、読み落とした行。字を薄くして、右の×で示す */
.l-window-line[data-cut="true"] p { border-bottom-style: dashed; background: var(--hatch-ink) padding-box; color: var(--ink2); } /* 枠の外の、渡していない行。1節と同じ、鉛筆の斜線 */
.l-window-line[data-cut="true"] p b { background: var(--sheet); text-decoration: line-through; text-decoration-color: var(--pencil2); }
.l-window-mark { display: grid; place-items: center; }
.l-window-mark .maru { width: 21px; height: 21px; }
.l-window-mark small { font: 700 var(--fs-tick)/1 var(--mono); font-variant-numeric: tabular-nums; }
.l-window-paper[data-view="bars"], .l-window-paper[data-lock="true"] { cursor: default; }
.l-window-paper[data-view="bars"] .l-window-line p b { opacity: 0; }
.l-window-paper[data-view="bars"] .l-window-line p i { opacity: 1; border-width: 1.3px; }
.l-window-paper[data-view="bars"] .l-window-line[data-hot="true"] p i { background: var(--shu); }
.l-window-foot { display: grid; align-items: center; min-height: 38px; margin-top: -2px; }
.l-window-ask { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 6px; }
.l-window-ask .f-cap { white-space: nowrap; }
.l-window-ask .f-reply-said { padding-inline: 11px; font-size: var(--fs-note); white-space: nowrap; }
.l-window-score { justify-self: center; font: 600 var(--fs-note)/1.4 var(--head); color: var(--ink2); }
.l-window-score b { font: 700 var(--fs-lead)/1 var(--mono); color: var(--shu-ink); }
.l-window-sheet { width: 100%; display: grid; padding: 7px 9px; border: 3px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 30%, var(--sheet)); }
.l-window-sheet div { height: calc(9.1 * var(--m)); border-bottom: 1px solid color-mix(in srgb, var(--pencil2) 55%, transparent); background: linear-gradient(var(--shu), var(--shu)) left 60% / 0 45% no-repeat; }
.l-window-sheet div[data-ok="true"] { background-size: 88% 45%; }
.l-window-sheet div[data-ok="false"] { background: repeating-linear-gradient(90deg, var(--pencil2) 0 3px, transparent 3px 8px) left 60% / 88% 2px no-repeat; }

/* 4節: 会話の札と、要約の入れ物。1列が1トークン */
.l-window-rack, .l-window-slot { display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 3px; }
.l-window-tag { display: grid; align-content: center; justify-items: center; gap: 1px; min-width: 0; height: var(--tag); padding: 0 2px; border: 1.4px solid var(--ai); border-radius: 5px; background: var(--sheet); color: var(--ink); cursor: pointer; white-space: nowrap; }
.l-window-tag small { font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ink2); }
.l-window-tag b { font: 700 var(--fs-note)/1.2 var(--head); }
.l-window-rack .l-window-tag[aria-pressed="true"] { border: 1.4px dashed var(--pencil2); background: none; opacity: .5; }
.l-window-slot .l-window-tag { border-width: 1.8px; background: var(--ai-wash); }
.l-window-lock .l-window-tag { cursor: default; border-color: var(--pencil2); }
.l-window-pack { position: relative; margin-top: 11px; padding: 16px 0 0; }
.l-window-pack::before { content: ""; position: absolute; inset: 0 -6px -6px; border: 3px solid var(--ai); border-radius: 4px; background: color-mix(in srgb, var(--ai-wash) 30%, var(--sheet)); }
.l-window-slot { position: relative; min-height: var(--tag); }
.l-window-slot p { grid-column: 1 / -1; align-self: center; text-align: center; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-window-later { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: 12px; padding-top: 7px; }
.l-window-later > span { position: absolute; z-index: 1; left: 0; top: -11px; padding: 0 6px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-window-pack > .f-arrow, .l-window-later > .f-arrow { position: absolute; left: 50%; top: -14px; margin-left: 4px; }
.l-window-later > .f-arrow { top: -11px; }
.l-window-cell { position: relative; display: grid; align-content: center; justify-items: center; gap: 1px; height: var(--cell); border: 1.5px dashed var(--pencil2); border-radius: 5px; text-align: center; }
.l-window-cell em { font: 700 var(--fs-lead)/1 var(--head); color: var(--ink2); }
.l-window-cell small { font: 600 var(--fs-tick)/1.25 var(--head); color: var(--ai); }
.l-window-cell b { font: 600 var(--fs-tick)/1.25 var(--head); word-break: keep-all; }
.l-window-cell[data-s="ok"], .l-window-cell[data-s="ng"] { border: 1.8px solid var(--shu); background: color-mix(in srgb, var(--shu-wash) 70%, var(--sheet)); animation: f-in .3s var(--ease); }
.l-window-cell .maru { position: absolute; right: -8px; top: -11px; width: 22px; height: 22px; }
.l-window-tiny i { display: grid; place-items: center; height: calc(17 * var(--m)); border: 1.2px dashed var(--pencil2); border-radius: 4px; font: 600 var(--fs-tick)/1 var(--head); font-style: normal; color: var(--ink2); }
.l-window-tiny .l-window-mine { border: 1.8px solid var(--ai); background: var(--ai); color: var(--on-ai); }
.l-window-tiny .l-window-slot { min-height: 0; }
.l-window-next { justify-self: center; display: flex; align-items: center; gap: 8px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-window-next b { padding: 3px 13px; border: 1.8px dashed var(--ai); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-note)/1.4 var(--head); color: var(--ai); }
.l-window-next + .f-arrow, .l-window-tiny + .f-arrow { justify-self: center; }

/* 広い舞台では、図の中の字も大きくする */
@container stage (min-width: 480px) {
  .l-window-go .f-cap, .l-window-mini .f-reply-said { font-size: var(--fs-body); }
  .l-window-pane i, .l-window-gone i { font-size: var(--fs-note); }
  .l-window-bars { width: 230px; }
  .l-window-bars p, .l-window-bars p span { font-size: var(--fs-note); }
  .l-window-bars div { height: 20px; }
  .l-window-line p, .l-window-ask .f-reply-said { font-size: var(--fs-lead); }
  .l-window-line { grid-template-columns: 28px minmax(0, 1fr) 52px; }
  .l-window-mark .maru { width: 28px; height: 28px; }
  .l-window-mark small { font-size: var(--fs-note); }
  .l-window-tag small, .l-window-cell small { font-size: var(--fs-note); }
  .l-window-tag b { font-size: var(--fs-lead); }
  .l-window-cell b { font-size: var(--fs-body); }
  .l-window-tiny i { font-size: var(--fs-note); }
}

/* 狭い画面・低い画面では、答えの字と、答えの長さを詰める */
@container stage (max-width: 340px) {
  .l-window-flow .f-reply-said { padding-inline: 8px; font-size: var(--fs-note); }
  .l-window-bars { width: 148px; }
  .l-window-ask { gap: 4px; }
  .l-window-ask .f-reply-said { padding-inline: 7px; }
}
@container stage (max-width: 300px) {
  .l-window-flow .f-reply-said, .l-window-ask .f-reply-said, .l-window-mini .f-reply-said { white-space: normal; }
  .l-window-line { grid-template-columns: 20px minmax(0, 1fr) 32px; }
  .l-window-line p { padding: 0 3px; font-size: var(--fs-tick); }
  .l-window-tag small, .l-window-cell b { letter-spacing: -1.2px; }
  .l-window-cell b { margin-inline: -4px; }
  .l-window-pack > .f-arrow { margin-left: 22px; }
}
@media (max-height: 539px), (max-width: 699px) and (max-height: 650px) { .l-window-cell b span { display: none; } }

/* 確認テストの帯 */
.l-window-sent { display: flex; align-items: stretch; width: 100%; height: 26px; }
.l-window-sent i { flex: 0 0 8%; border: 1.2px solid var(--ai); border-right: 0; background: var(--hatch-ai), var(--sheet); font-style: normal; }
.l-window-sent .l-window-now { flex: 0 0 auto; padding: 0 7px; border-right: 1.2px solid var(--ai); background: var(--ai); color: var(--on-ai); font: 600 var(--fs-tick)/23px var(--head); }
@media (prefers-reduced-motion: reduce) { .l-window-new, .l-window-pop .f-no, .l-window-sentnow, .l-window-cell[data-s] { animation: none; } .l-window-step, .l-window-step i, .l-window-steps, .l-window-rim, .l-window-bars div i, .l-window-line p i { transition: none; } }
`);

  /* 1節: 会話の文 (0番が、あとで聞く太郎の仕事)。どの文も、豆LLMが学習で見た言い回し。
     はじめの5つと質問で、枠がちょうどいっぱい (48トークン)。6つめは太郎の話と同じ7トークンなので、太郎の話だけが外へ出る */
  const TALK = ["太郎の仕事は漁師です。", "花子は栗が大好きです。", "健太の家には金魚がいます。", "直子は寺の近くに住んでいます。", "五郎は医者として働いています。", "幸子はそばが好きです。", "大輔が飼っている動物は馬です。", "千代の家は畑の近くにあります。", "勇太の仕事は画家です。", "美咲の好きな食べ物は柿です。", "次郎の家には犬がいます。", "和子は海の近くに住んでいます。"];

  /** 確認テストの図: 1回に渡した分の帯。k は、前の何回分を渡したか */
  const sent = (k) => h("span.l-window-sent", Array.from({ length: k }, () => h("i")), h("i.l-window-now", "お礼"));

  /* 2節の計算例: 1回に、質問300トークンと答え700トークン。料金は、100万トークンあたりのドル (出典の公式ページ、2026年12月) */
  const ASKS = 300, SAYS = 700, SHORT = 500, USD = { in: 2, save: 2.5, load: 0.1, out: 10 }, LEAST = 512; // SHORT: 要約の長さ / LEAST: これより短いと、キャッシュに保存されない
  /** 会話を n 回続けたとき、1回ごとに渡す量。cut: その回のあとで新しい会話に切る / every: その回数ごとに、履歴を要約に置きかえる / cache: プロンプトキャッシュを使う */
  const plan = (n, { cut = 0, every = 0, cache = false } = {}) => {
    const rows = [];
    let past = 0, kept = 0, no = 0, sent = 0, usdIn = 0, usdOut = 0;
    const call = (ask, says, sum) => {
      const all = past + ask, save = cache && all >= LEAST;
      rows.push({ no: sum ? 0 : ++no, kept, fresh: all - kept, out: says, sum });
      sent += all;
      usdIn += (save ? kept * USD.load + (all - kept) * USD.save : all * USD.in) / 1e6;
      usdOut += (says * USD.out) / 1e6;
      if (save) kept = all;
      past = sum ? says : all + says;
    };
    for (let t = 1; t <= n; t++) {
      if (cut && t === cut + 1) past = kept = no = 0;
      if (every && t > 1 && (t - 1) % every === 0) call(0, SHORT, true);
      call(ASKS, SAYS);
    }
    return { rows, sent, usdIn, usdOut, usd: usdIn + usdOut };
  };
  /** 階段の図。横1本が1回分。藍の斜線 = 渡した分、朱 = 答え。1段の高さをそろえるので、広さが合計になる。small: まとめ用の小さな図 */
  const stairs = ({ small = false } = {}) => {
    const MAX = 20 * (ASKS + SAYS), w = (v) => (v / MAX) * 100 + "%", at = (n, gap) => `calc(var(--h) * ${n} + ${gap ? "var(--gap)" : "0px"})`;
    const steps = Array.from({ length: 23 }, () => { const a = h("i.l-window-kept"), b = h("i"), c = h("i.l-window-ans"), t = h("small"); return { a, b, c, t, el: h("div.l-window-step", { hidden: true }, !small && t, a, b, c) }; });
    const rest = h("div.l-window-rest", { hidden: true }, h("small", "20回目"), h("span", "？"));
    const box = h("div.l-window-steps", steps.map((x) => x.el), rest), over = h("div.l-window-over"), info = h("div.l-window-info");
    const el = h("div.l-window-stairs", { role: "img" }, box, over, info);
    const P = M.pen("window-four"), draw = (d, cls) => s("path", { class: cls || null, d });
    // 大きな三角を、10回分の三角4つに切る線と、番号の場所 (幅も高さも100とした位置)
    const FOUR = [P.line(0, 50, 50, 50), P.line(50, 50, 50, 100), P.line(0, 50, 50, 100)], SEAT = [[15, 36], [14, 87], [35, 64], [64, 87]];
    return {
      el, info,
      /** p: plan の返り値 / upto: 見せる段の数 / tall: 高さを取っておく段の数 / cut: 切った所 / four: 三角の番号 (1〜4の並び) / ghost: 切らないときの階段の線 / fresh: いま足した段
          ask: 11〜20回目を、破線の枠と「？」にする / high: 段を高くする */
      set(p, { upto = p.rows.length, tall = Math.max(20, p.rows.length), cut = 0, four = [], ghost = false, pale = false, pop = false, fresh = -1, ask = false, high = false } = {}) {
        const end = p.rows.length - 1, ten = !cut && !p.rows.some((r) => r.sum);
        box.style.height = at(tall, cut);
        box.classList.toggle("l-window-pale", pale); el.classList.toggle("l-window-high", high); rest.hidden = !ask;
        steps.forEach((x, i) => {
          const r = i < upto ? p.rows[i] : null;
          x.el.hidden = !r;
          if (!r) return;
          x.el.style.top = at(i, cut && i >= cut);
          x.el.classList.toggle("l-window-short", !!r.sum); x.el.classList.toggle("l-window-new", i === fresh && !M.calm());
          x.a.style.width = w(r.kept); x.b.style.width = w(r.fresh); x.c.style.width = w(r.out);
          x.t.textContent = r.sum ? "要約" : r.no === 1 || i === end || i === cut - 1 || (r.no === 10 && ten) ? r.no + "回目" : "";
        });
        put(over, (four.length > 1 || ghost) && s("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }, ghost && draw("M1 0L100 98", "l-window-ghost"), four.length > 3 && [FOUR.map((d) => draw(d, "l-window-halo")), FOUR.map((d) => draw(d))]),
          pale && h("span.l-window-again", { "aria-hidden": "true" }, "使い回した分"), four.map((n) => h("span.f-no", { "aria-hidden": "true", style: { left: SEAT[n - 1][0] + "%", top: `calc(${SEAT[n - 1][1]}% + ${cut && n > 1 ? "var(--gap)" : "0px"})`, animationDelay: n * 90 + "ms" } }, n)));
        over.classList.toggle("l-window-pop", pop && !M.calm());
        el.setAttribute("aria-label", `階段の図。${upto}段。1回に渡す量は、${fmt.int(p.rows[0].fresh)}トークンから始まり、いちばん長い段で${fmt.int(Math.max(...p.rows.slice(0, upto).map((r) => r.kept + r.fresh)))}トークン。渡した量の合計は${fmt.int(p.rows.slice(0, upto).reduce((t, r) => t + r.kept + r.fresh, 0))}トークン${ask ? "。11回目から20回目までは、まだ分からない" : pale ? "。そのうち、前の回と同じ部分は、計算を使い回した分" : ""}`);
      },
    };
  };

  /** 文の並びを1度だけ読ませ、その続きとして質問を何度でも試す。返り値の関数に事実を渡すと、それについて聞いた答えを返す。
      whole: 真なら、答えを最後まで書かせる (省くと、当たりかどうかだけ。1トークン目で決まる) */
  const reader = (model, tok, facts) => {
    const { cache } = model.run([tok.bos, ...tok.encode("〔資料〕" + facts.map((f) => f.text).join(""))]), at = cache.n;
    return (f, whole) => {
      const ids = tok.encode("〔問〕" + M.village.question(f.who, f.attr) + "〔答〕");
      let z, said = "";
      cache.n = at; // 資料を読み終えた所まで戻して、質問だけを読ませる
      ids.forEach((id, i) => (z = model.step(cache, id, { quiet: i < ids.length - 1 })));
      const p = M.softmax(z), top = M.argmax(p);
      for (let id = top, i = 0; whole && i < 8 && id !== tok.eos; i++) { said += tok.vocab[id]; if (tok.vocab[id] === "。") break; id = M.argmax(model.step(cache, id)); }
      return { ok: top === tok.encode(f.val)[0], p: p[top], said };
    };
  };
  const fact = (who, attr, val, form) => ({ who, attr, val, text: M.village.sentence(who, attr, val, form) });
  const WHAT = { job: "仕事", food: "食べ物", pet: "動物", home: "家" };

  /* 3節の資料。0枚目は画面の紙、残りの30枚は、行の位置ごとに読めた割合を測る紙。中身はでたらめに選んだ事実 */
  const ROWS = 12, SHEETS = 30, papers = (tok) => {
    const r = M.rng(2), any = (a) => a[Math.floor(r() * a.length)], W = M.data.world, out = [];
    while (out.length < SHEETS + 1) {
      const used = new Set(), list = [];
      while (list.length < ROWS) {
        const who = any(W.names), attr = any(M.village.attrs);
        if (used.has(who + attr)) continue;
        used.add(who + attr);
        const val = any(W.values[attr]);
        list.push(fact(who, attr, val, Math.floor(r() * 3)));
      }
      if (tok.encode(list.map((f) => f.text).join("")).length <= 108) out.push(list); // 質問と答えを足しても、豆LLMの128トークンに収まる長さ
    }
    return out;
  };
  const tally = { hit: Array(ROWS).fill(0), n: 0 }; // 測った結果。節を離れても残し、続きから測る

  /** 3節の図: ウィンドウの枠の中の、12行の紙。行を押すと onPick(行の番号)。上下の矢印キーでも選べる */
  const paper = (facts, onPick) => {
    const rows = facts.map((f, i) => { const mark = h("span.l-window-mark"), bar = h("i"); return { mark, bar, el: h("div.l-window-line", { role: "option", id: "l-window-line-" + i }, h("span", i + 1), h("p", h("b", f.text), bar), mark) }; });
    const name = h("span.f-win-name"), rim = M.ink(h("div.l-window-rim", { "aria-hidden": "true" }), { seed: "w3", tone: "ai" });
    const el = h("div.l-window-paper", { role: "listbox", tabindex: "0", onclick: (e) => { if (busy) return; const y = e.clientY - rows[0].el.getBoundingClientRect().top; pick(Math.floor(y / rows[0].el.offsetHeight)); }, onkeydown: (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d || busy) return; e.preventDefault(); pick(now + d); } }, rim, name, rows.map((x) => x.el));
    let now = facts.length - 1, busy = false;
    const pick = (i) => { now = Math.max(0, Math.min(facts.length - 1, i)); onPick(now); };
    return {
      el,
      /** view: "text" か "bars" / title: 枠の名札 / at: 選んだ行 (-1 で無し) / keep: 枠に残す行の数 / lock: 真なら、行を押せない */
      set({ view = "text", title, at = -1, keep = facts.length, lock = view === "bars" }) {
        busy = lock; now = at >= 0 ? at : keep - 1;
        el.dataset.view = view; el.dataset.lock = lock; el.style.setProperty("--keep", keep); name.textContent = title; el.setAttribute("aria-label", title);
        el.tabIndex = busy ? -1 : 0;
        rows.forEach((x, i) => { x.el.setAttribute("aria-selected", i === at); x.el.dataset.cut = i >= keep; if (view === "text") x.el.dataset.hot = false; });
        if (at >= 0) el.setAttribute("aria-activedescendant", "l-window-line-" + at); else el.removeAttribute("aria-activedescendant");
      },
      /** i 行目の丸つけ (ok: 読めた / 読み落とした / null は消す) */
      mark(i, ok) { const x = rows[i]; x.el.dataset.ok = ok ?? ""; put(x.mark, ok == null ? null : M.maru(ok)); x.el.setAttribute("aria-label", `${i + 1}行目 ${facts[i].text}${ok == null ? (x.el.dataset.cut === "true" ? " 渡していない" : "") : ok ? " 読めた" : " 読み落とした"}`); },
      /** i 行目の棒 (v: 読めた割合) */
      bar(i, v) { const x = rows[i]; x.bar.style.width = v * 100 + "%"; put(x.mark, h("small", fmt.pct(v, 0))); x.el.setAttribute("aria-label", `${i + 1}行目 読めた割合 ${fmt.pct(v, 0)}`); },
      /** 注目する行 (from 行目から to 行目の手前まで。棒を、べた塗りにする) */
      hot(from, to) { rows.forEach((x, i) => (x.el.dataset.hot = i >= from && i < to)); },
      /** 紙を丸ごと渡した合図 */
      flash() { if (M.calm()) return; rim.classList.remove("l-window-sentnow"); void rim.offsetWidth; rim.classList.add("l-window-sentnow"); },
    };
  };

  /* 4節の会話。[だれ, 何, 値, 言い方]。札の幅はトークンの数で、25列に並べると、ちょうど4段になる順 */
  const PAST = [["太郎", "job", "漁師", 0], ["花子", "home", "駅", 1], ["花子", "food", "栗", 0], ["健太", "pet", "金魚", 2], ["太郎", "home", "森", 0], ["花子", "pet", "やぎ", 2], ["太郎", "pet", "小鳥", 1], ["健太", "food", "団子", 1], ["花子", "job", "画家", 0], ["健太", "home", "山", 1], ["太郎", "food", "豆腐", 2], ["健太", "job", "先生", 0]];
  const LIMIT = 25, AIM = [9, 7, 3]; // LIMIT: 要約の上限 (トークン) / AIM: あとで聞かれること (健太の家・食べ物・動物)。3つで、ちょうど25トークン

  M.lesson("window", {
    keywords: ["コンテキストウィンドウ", "入力トークン", "プロンプトキャッシュ"],
    goals: ["長い会話で、AIが前の話を忘れる理由を説明できる", "会話が長いほど料金が増える理由と、減らす方法を説明できる", "会話を続けるか、要約して移るか、新しく始めるかを判断できる"],
    tomorrow: ["話題が変わったときや、使える量の上限が近いときは、新しい会話を始める。", "条件が守られなくなったら、条件をもう一度書いて頼む。", "長い会話を要約させるときは、次に何をするかを伝える。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "spill",
        title: "毎回、会話を丸ごと渡す",
        figure: "ウィンドウの枠と、流れていく会話",
        cards: [
          { kind: "see", say: "豆LLM（ページの中で動く、小さな本物のモデル）に、毎回、会話を丸ごと渡します。" },
          { kind: "guess", key: "out", say: "枠は、もういっぱいです。話を足して太郎の話が外へ出ると、何と答えるでしょう。", options: ["漁師", "別の仕事", "分からない"] },
          { kind: "touch", say: "答えを「漁師です。」に戻し、話を続けて、また変わる所を探してください。", goals: [{ id: "back", t: "答えを元に戻す" }, { id: "turn", t: "また変わる瞬間を見つける" }] },
          { kind: "got", say: "モデルは会話を覚えていません。読めるのは、<mark>[[window|コンテキストウィンドウ]]の中だけ</mark>です。", big: { as: "same", t: "Claude Sonnetの[[api|API]]も、上限は100万トークンです（2026年12月）。" }, work: "最初の条件が守られないなら、もう一度書きます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state, V = M.village, WIN = 48, KNOW = "漁師です。";
          const len = (t) => tok.encode(t).length, size = TALK.map(len), ASK = V.question("太郎", "job"), ASKN = 2 + len(`〔問〕${ASK}〔答〕`); // 2 は、文頭の印と〔資料〕の印
          // 図: ウィンドウの枠 (会話と質問) → 豆LLM → 答え
          const win = F.window({ name: "コンテキストウィンドウ" }), box = F.box({ sub: "", seed: "w1" }), reply = F.reply({ label: "豆LLMの答え" }), times = F.cap("", "ai");
          const flow = h("div.l-window-flow", h("div.l-window-go", F.arrow({ len: 20, tone: "ai", seed: "w1a" }), times), box.el, F.arrow({ dir: "right", len: 24, tone: "shu", seed: "w1b" }), reply.el);
          const main = F.scene("window-spill", win, flow);
          // まとめの図: 太郎の話が、枠の中にあるときと、外へ出たとき
          const mini = (inside) => h("div.l-window-mini", F.cap(inside ? "枠の中にある" : "枠の外へ出た"), h("div.l-window-gone", !inside && h("i", h("span", "太郎の仕事"))), h("div.l-window-pane", inside && h("i.l-window-mine", "太郎の仕事"), Array.from({ length: inside ? 3 : 4 }, () => h("i"))), F.arrow({ len: 18, seed: "w1c" + inside }), h("p.f-reply-said", inside ? KNOW : answer([1, 2, 3])));
          const memo = new Map();
          /** 枠の中の文だけを資料として渡し、太郎の仕事を聞く */
          function answer(list) {
            const k = list.join();
            if (!memo.has(k)) memo.set(k, V.reply(model, V.prompt(ASK, list.map((i) => TALK[i]).join("")), { max: 12 }));
            return memo.get(k);
          }
          const sum = F.scene("window-sum", h("div.l-window-two", mini(true), mini(false)));
          const el = h("div.l-window-scene", main, sum);
          /** 入りきらない分を、古い文から枠の外へ出す */
          const spill = (said) => { let from = 0, n = ASKN + said.reduce((t, i) => t + size[i], 0); while (n > WIN) n -= size[said[from++]]; return { from, n, know: said.slice(from).includes(0) }; };
          const draw = (said, no, { move = false } = {}) => {
            const { from, n } = spill(said), a = answer(said.slice(from));
            win.set({ rows: said.map((i) => ({ text: TALK[i], n: size[i], key: i === 0 })), from, size: WIN, ask: { text: ASK, n: ASKN }, slide: move });
            times.textContent = `${no}回目 ${n}トークン`;
            reply.set(a);
            if (move && !M.calm()) { for (const [e, c] of [[win.frame, "sent"], [flow, "draw"]]) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); } box.run(); }
            return a;
          };
          let run = 0; // 自動で進む動きの番号。変わると止まる
          const auto = async () => {
            const me = ++run, alive = () => me === run && !ctx.signal.aborted;
            if (M.calm()) return draw([0, 1, 2], 3);
            draw([0], 1, { move: true });
            for (const list of [[0, 1], [0, 1, 2]]) { await M.sleep(550); if (!alive()) return; draw(list, list.length, { move: true }); }
          };
          const FULL = [0, 1, 2, 3, 4], OVER = [...FULL, 5];
          const tell = (k) => ctx.result(["覚えてはいません。", "", "予想どおりです。"][k], "話が外へ出ると、", h("b", `「${answer(OVER.slice(spill(OVER).from))}」`), "豆LLMは、渡した話を「資料」と呼びます。");
          /** 話を1つ足して、同じ質問をする */
          const say = (i) => {
            const was = spill(st.said).know;
            st.said.push(i); st.no++;
            while (spill(st.said).from > 3) st.said.shift(); // 枠の外の古い話は、見える分だけ残す
            const { know } = spill(st.said), a = h("b", `「${draw(st.said, st.no, { move: true })}」`);
            if (i === 0) { if (was) return ctx.result("太郎の話は、まだ枠の中です。答えは", a, "のままです。"); ctx.done("back"); return ctx.result("太郎の話が枠の中に戻り、答えも", a, "に戻りました。"); }
            if (was && !know) { ctx.done("turn"); return ctx.result("太郎の話が外へ出て、また", a, "に変わりました。"); }
            ctx.result(know ? "太郎の話は、まだ枠の中です。答えは" : "太郎の話は、枠の外です。答えは", a, "のままです。");
          };
          const more = F.push("話を続ける", () => {
            const inside = new Set(st.said.slice(spill(st.said).from));
            do st.next = (st.next % (TALK.length - 1)) + 1; while (inside.has(st.next));
            say(st.next);
          }, { fill: true, icon: "plus" });
          const again = F.push("太郎の話をもう一度", () => say(0), { icon: "replay" });
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 0) auto();
              if (i === 1) { const k = ctx.guess("out"); if (k == null) draw(FULL, 5); else { draw(OVER, 6); tell(k); } }
              if (i === 2) { st.said ??= OVER.slice(); st.no ??= 6; st.next ??= 5; draw(st.said, st.no); ctx.tools(more, again); }
            },
            async pick(key, k) {
              draw(OVER, 6, { move: true });
              if (!M.calm()) await M.sleep(700);
              if (!ctx.signal.aborted && ctx.at === 1) tell(k);
            },
          };
        },
        more: { title: "前の会話を覚えているように見えるわけ", html: `<p>チャットのアプリが前の話を覚えているように見えるのは、会話を渡し直しているからです。</p><p>Claudeのアプリには、過去の会話を検索する機能（有料プラン）と、要点を記録して次の会話で使うメモリの機能があります（2026年12月）。どちらも、前の会話の文章や要点を、コンテキストウィンドウに入れる仕組みです。会話でモデルの重みは変わりません。</p><p>枠に入りきらない話の扱いは、アプリで違います。この図は、枠を48トークンに狭めて、古い話から外します。要約に置きかえるアプリや、エラーを返すAPIもあります（2026年12月）。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "cost",
        title: "会話が長いほど、1回が高くなる",
        figure: "1回ごとに渡す量の階段",
        cards: [
          { kind: "see", say: "横の帯1本が、やりとり1回分です。前の会話を丸ごと渡し直すので、毎回長くなります。" },
          { kind: "guess", key: "twice", say: "20回まで続けると、渡す量の合計は、10回のときの何倍になるでしょう。", options: ["約2倍", "約4倍", "約10倍"] },
          { kind: "touch", say: "途中で新しい会話に切りかえると、量が減ります。つまみを動かして、半分にしてください。", goals: [{ id: "half", t: "渡す量を半分にする" }] },
          { kind: "touch", say: "[[promptcache|キャッシュ]]は計算の使い回し、[[compaction|圧縮]]は会話の要約です。量と料金を、半分にしてください。", goals: [{ id: "less", t: "量を半分にする" }, { id: "cheap", t: "料金を半分にする" }] },
          { kind: "got", say: "前の会話も渡し直すので、回数が2倍になると、渡す量の合計は<mark><span class='keep'>約4倍</span></mark>になります。", sub: "渡した分が[[iotoken|入力トークン]]、書いた分が出力トークンです。数え方は、[[no:token]]で見ます。", big: { as: "same", t: "Claudeの月ぎめの契約でも、長い会話ほど使える量が早く減ります（2026年）。" }, work: "別の話題は、新しい会話で始めます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, TEN = plan(10), ALL = plan(20), EVERY = 5, usd = (v) => v.toFixed(2) + "ドル", part = (v) => fmt.pct(v, 0);
          const fig = stairs(), key = h("p.l-window-key", h("em", "計算例"), h("span", h("i"), "渡した分（入力）"), h("span", h("i.l-window-ans"), "答え（出力）"));
          const cut = ui.slider({ label: "会話を切る所", min: 1, max: 20, step: 1, value: 20, show: (v) => (v < 20 ? v + "回目のあと" : "切らない"), ends: ["早く切る", "切らない"], onInput: (v) => { st.cut = v; drawCut(true); } });
          const main = F.scene("window-cost", fig, key, cut.el);
          // まとめの図: 20回続けた階段と、10回で切った階段
          const small = (name, p, opt) => { const f = stairs({ small: true }); f.set(p, opt); return h("div.l-window-mini", F.cap(name), f.el, h("p.f-cap", "渡した量 " + fmt.int(p.sent))); };
          const sum = F.scene("window-sum", h("div.l-window-two", small("20回続ける", ALL, { four: [1, 2, 3, 4] }), small("10回で切る", plan(20, { cut: 10 }), { four: [1, 2], cut: 10, ghost: true })));
          const el = h("div.l-window-scene", main, sum);

          const total = (p, n = p.rows.length) => put(fig.info, "渡した量の合計", h("b", fmt.int(p.rows.slice(0, n).reduce((t, r) => t + r.kept + r.fresh, 0)), h("small", "トークン")));
          const bar = (name, val, half, ...parts) => [h("p", name, h("span", val)), h("div", { class: half ? "l-window-half" : null }, parts)];
          const seg = (v, cls) => h("i", { class: cls || null, style: { width: v * 100 + "%" } });
          const HALF = { tall: 20, ask: true, high: true }; // 10回目までの階段と、「？」の枠
          let run = 0;
          const auto = async () => {
            const me = ++run;
            if (M.calm()) { fig.set(TEN, HALF); return total(TEN); }
            for (let n = 1; n <= 10; n++) {
              fig.set(TEN, { ...HALF, upto: n, fresh: n - 1 }); total(TEN, n);
              await M.sleep(n < 4 ? 260 : 70);
              if (me !== run || ctx.signal.aborted) return;
            }
          };
          const tell = (k) => ctx.result(["後の回ほど帯が長いので、", "予想どおり、", "10倍まではいかず、"][k], h("b", `約${(ALL.sent / TEN.sent).toFixed(1)}倍`), "です。10回分の三角が、4つ入ります。");
          const drawCut = (said) => {
            const v = st.cut ?? 20, p = v < 20 ? plan(20, { cut: v }) : ALL, r = p.sent / ALL.sent, half = r <= 0.5;
            fig.set(p, { cut: v < 20 ? v : 0, ghost: v < 20, four: v === 20 ? [1, 2, 3, 4] : v === 10 ? [1, 2] : [] });
            put(fig.info, h("div.l-window-bars", bar("渡した量", fmt.int(p.sent), true, seg(r))));
            if (half) ctx.done("half");
            if (!said) return;
            if (v === 20) ctx.result("切らずに20回続けると、", `${fmt.int(p.sent)}トークンを渡します。`);
            else if (half) ctx.result(h("i", `${v}回目`), "で切ると", h("b", part(r)), "です。ただし、新しい会話は、前の話を知りません。");
            else ctx.result(h("i", `${v}回目`), "で切ると、渡す量は", h("b", part(r)), r < 0.62 ? "です。半分まで、あと少しです。" : "です。半分には、まだ遠いです。");
          };
          const drawHow = (said) => {
            const how = st.how, p = how === "cheap" ? plan(20, { cache: true }) : how === "less" ? plan(20, { every: EVERY }) : ALL, r = p.sent / ALL.sent, fee = p.usd / ALL.usd;
            fig.set(p, { tall: 23, pale: how === "cheap", ghost: how === "less" });
            put(fig.info, h("div.l-window-bars", bar("渡した量", part(r), true, seg(r)), bar("料金", usd(p.usd), true, seg(p.usdIn / ALL.usd), seg(p.usdOut / ALL.usd, "l-window-ans"))));
            if (r <= 0.5) ctx.done("less"); if (fee <= 0.5) ctx.done("cheap");
            for (const [b, id] of [[cheap, "cheap"], [less, "less"]]) { b.setAttribute("aria-pressed", String(how === id)); b.classList.toggle("fill", how === id); }
            if (!said) return;
            if (how === "cheap") ctx.result("量は同じまま、料金は", h("b.l-window-nw", usd(ALL.usd)), "から", h("b.l-window-nw", usd(p.usd)), "に下がりました。");
            else if (how === "less") ctx.result("渡した量は", h("b", part(r)), "、料金は", h("b", part(fee)), "です。要約から落ちた話は、渡りません。");
            else ctx.result();
          };
          const pick = (id) => () => { st.how = st.how === id ? null : id; drawHow(true); };
          const cheap = F.push("プロンプトキャッシュ", pick("cheap"), { "aria-pressed": "false" }), less = F.push("履歴の圧縮", pick("less"), { "aria-pressed": "false" });
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 4; sum.hidden = i !== 4; cut.el.hidden = i !== 2; key.hidden = i === 2;
              if (i === 0) auto();
              if (i === 1) { const k = ctx.guess("twice"); if (k == null) { fig.set(TEN, HALF); total(TEN); } else { fig.set(ALL, { four: [1, 2, 3, 4], high: true }); total(ALL); tell(k); } }
              if (i === 2) { cut.set(st.cut ?? 20); drawCut(st.cut != null && st.cut < 20); }
              if (i === 3) { ctx.tools(cheap, less); drawHow(!!st.how); }
            },
            async pick(key, k) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === 1;
              if (!M.calm()) for (let n = 11; n <= 20; n++) { fig.set(ALL, { upto: n, tall: 20, fresh: n - 1, high: true }); total(ALL, n); await M.sleep(70); if (!alive()) return; }
              fig.set(ALL, { four: [1, 2, 3, 4], pop: true, high: true }); total(ALL);
              if (!M.calm()) { await M.sleep(420); if (!alive()) return; }
              tell(k);
            },
          };
        },
        more: { title: "キャッシュが効く順番", html: `<p>プロンプトキャッシュは、先頭から順に計算した結果を、次の依頼まで取っておくものです（仕組みは[[no:speed]]）。だから、先頭から同じ文章が続く所までしか使えません。変わらない指示や資料を先に、毎回変わる質問を後に置きます。</p><p>図は、1回の質問を300、答えを700、要約を500トークンとした計算例です。料金は、最新のClaude Sonnetの、2026年12月の値です（100万トークンあたり入力2ドル、出力10ドル。キャッシュの保存は入力の1.25倍、読み出しは0.05倍）。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "miss",
        title: "入っていても、読み落とす",
        figure: "ウィンドウに入った12行の紙",
        cards: [
          { kind: "see", say: "枠を128トークンに広げました。12行が全部入り、最後の行は正しく答えられました。" },
          { kind: "touch", say: "行を押すと、その行のことを聞きます。答えられない行を、3つ探してください。", goals: [{ id: "find", t: "読み落とす行を3つ見つける" }] },
          { kind: "guess", key: "where", say: "別の紙30枚でも試します。いちばんよく読めるのは、どのあたりの行でしょう。", options: ["はじめ", "真ん中", "終わり"] },
          { kind: "touch", say: "押した行までを残し、下を切り取ります。全部読める、いちばん長い所を探してください。", goals: [{ id: "fit", t: "全部読める最長の所を見つける" }] },
          { kind: "got", say: "ウィンドウに入っていても、<mark>長いほど読み落としが増えます</mark>。", big: { as: "partly", t: "はるかに長い資料を読めます。それでも、長いほど正確さは落ちます（Claude、2026年12月）。" }, work: "「ない」と言われたら、関係のある所だけに絞って、聞き直します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state, SETS = papers(tok), FACTS = SETS[0], LAST = ROWS - 1;
          st.asked ??= {}; st.tested ??= {};
          const readers = new Map(), known = new Map();
          /** 上から n 行だけを渡して、i 行目のことを聞く */
          const ask = (n, i) => {
            const k = n + ":" + i;
            if (!known.has(k)) { if (!readers.has(n)) readers.set(n, reader(model, tok, FACTS.slice(0, n))); known.set(k, readers.get(n)(FACTS[i], true)); }
            return known.get(k);
          };
          const fig = paper(FACTS, (i) => (ctx.at === 1 ? askRow(i) : ctx.at === 3 && cutTo(i + 1)));
          const q = F.cap("", "ai"), reply = F.reply({ label: "豆LLMの答え" }), line = h("div.l-window-ask", q, F.arrow({ dir: "right", len: 22, tone: "shu", seed: "w3a" }), reply.el);
          const score = h("p.l-window-score", { role: "status" }), main = F.scene("window-miss", fig.el, h("div.l-window-foot", line, score));
          // まとめの図: 12行を渡したときと、8行を渡したときに、読めた行
          const BEST = 8, mini = (n) => { const dots = Array.from({ length: n }, () => h("div")); return { n, dots, el: h("div.l-window-mini", F.cap(n + "行を渡す"), h("div.l-window-sheet", dots), h("p.f-cap.shu")) }; }, two = [mini(ROWS), mini(BEST)];
          const sum = F.scene("window-sum", h("div.l-window-two", two.map((x) => x.el))), el = h("div.l-window-scene", main, sum);

          const foot = (what) => { line.hidden = what !== "ask"; score.hidden = what === "ask"; };
          const say = (i) => { const f = FACTS[i], a = ask(ROWS, i); q.textContent = `${f.who}の${WHAT[f.attr]}は？`; reply.set(a.said); foot("ask"); return a; };
          let run = 0;
          const askRow = (i) => {
            fig.set({ title: "全部、ウィンドウの中", at: i });
            fig.flash();
            const a = say(i);
            st.asked[i] = a.ok; st.row = i;
            fig.mark(i, a.ok);
            const n = Object.values(st.asked).filter((ok) => !ok).length;
            ctx.count("find", Math.min(3, n) + "/3");
            if (n >= 3) ctx.done("find");
            if (a.ok) ctx.result(h("i", `${i + 1}行目`), "は、書いてあるとおりに答えました。");
            else ctx.result(h("i", `${i + 1}行目`), "に書いてあるのに、", h("b", `「${a.said}」`), "と答えました。");
          };
          const marks = (f) => FACTS.forEach((_, i) => fig.mark(i, f(i)));
          /** 位置ごとの棒。測っている途中でも、そこまでの割合で伸ばす */
          const bars = () => {
            fig.set({ view: "bars", title: TITLE });
            tally.hit.forEach((v, i) => fig.bar(i, tally.n ? v / tally.n : 0));
            foot("score"); put(score, h("b", fmt.int(tally.n * ROWS)), `／${SHEETS * ROWS}問`);
          };
          const TITLE = `別の紙${SHEETS}枚で、読めた割合`;
          let open = false; // 棒を見せているあいだだけ、途中経過で描き直す
          const measure = (async () => { // 節を開いて少ししてから、裏で測り始める
            await M.sleep(400);
            if (ctx.signal.aborted) return false;
            for (const x of two) if (!(await M.slowly(x.dots, function* (e, i) { const { ok } = ask(x.n, i); yield; e.dataset.ok = ok; return ok; }, { signal: ctx.signal, onStep: (r, out) => { x.el.lastChild.textContent = `読めた行 ${out.filter(Boolean).length}`; } }))) return false;
            return !!(await M.slowly(SETS.slice(1 + tally.n), function* (facts) {
              const one = reader(model, tok, facts), ok = [];
              yield;
              for (const f of facts) { ok.push(one(f).ok); yield; }
              ok.forEach((v, i) => (tally.hit[i] += v)); tally.n++;
              if (open) bars();
            }, { signal: ctx.signal }));
          })();
          const ZONE = ["はじめ", "真ん中", "終わり"], WIDE = ROWS / ZONE.length;
          const tell = (k) => {
            const v = ZONE.map((_, z) => tally.hit.slice(z * WIDE, (z + 1) * WIDE).reduce((a, b) => a + b, 0)), top = M.argmax(v), rest = v.reduce((a, b) => a + b, 0) - v[top];
            fig.hot(top * WIDE, (top + 1) * WIDE);
            if (tally.n < SHEETS) return ctx.result(k === top && "予想どおり、", `いちばんよく読めているのは${ZONE[top]}の${WIDE}行です。残りの紙も、いま測っています。`); // 割合は、測り終えてから言う (途中の数字は、あとで変わる)
            const part = (hit, rows) => h("b", fmt.pct(hit / (rows * tally.n), 0)), best = `いちばんよく読めたのは${ZONE[top]}の${WIDE}行で、`;
            if (k === top) ctx.result("予想どおり、" + best, part(v[top], WIDE), `です。ほかの${ROWS - WIDE}行は`, part(rest, ROWS - WIDE), "でした。");
            else ctx.result(`${ZONE[k]}の${WIDE}行は`, part(v[k], WIDE), `だけです。${best}`, part(v[top], WIDE), "でした。");
          };
          /** 測り終えるのを待つ。計算の遅い端末では、4秒たったら、5枚分以上の結果で、どこが読めているかだけを先に伝える (この紙の並びでは、1枚目からあとの順位は変わらない) */
          const enough = async (alive) => {
            for (const t0 = performance.now(); tally.n < SHEETS && !(tally.n >= 5 && performance.now() - t0 > 4000); ) { await M.sleep(80); if (!alive()) return false; }
            return true;
          };
          const reveal = async (k) => {
            const me = ++run, alive = () => me === run && ctx.at === 2 && !ctx.signal.aborted;
            open = true; bars();
            if (!(await enough(alive))) return;
            if (!M.calm()) { await M.sleep(450); if (!alive()) return; }
            bars(); tell(k);
            if (tally.n < SHEETS && (await measure) && alive()) { bars(); tell(k); }
          };
          /** 上から n 行だけを残して、残した行を全部聞く */
          const cutTo = async (n, quiet) => {
            const me = ++run;
            st.keep = n;
            fig.set({ title: `ウィンドウの中 ${n}行`, keep: n, at: -1 });
            marks(() => null); foot("score");
            let ok = 0;
            for (let i = 0; i < n; i++) {
              const a = ask(n, i);
              ok += a.ok; fig.mark(i, a.ok); put(score, "読めた行 ", h("b", ok), `／${n}行`);
              if (quiet && M.calm()) continue;
              await (M.calm() ? M.frame() : M.sleep(26));
              if (me !== run || ctx.signal.aborted) return;
            }
            st.tested[n] = ok;
            if (quiet) return;
            const found = Object.keys(st.tested).map(Number).find((k) => st.tested[k] === k && st.tested[k + 1] < k + 1);
            if (found) ctx.done("fit");
            if (ok < n) ctx.result(h("i", `${n}行`), "渡すと、", h("b", `${n - ok}行`), "を読み落とします。", found ? `いちばん長いのは${found}行です。` : "");
            else ctx.result(h("i", `${n}行`), "なら、", h("b", "全部の行"), "を読めました。", found === n ? "これがいちばん長い所です。" : "もう1行増えても、読めるでしょうか。");
          };
          return {
            el,
            to(i) {
              run++; open = false;
              main.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 0) { fig.set({ title: "全部、ウィンドウの中", at: LAST, lock: true }); marks((k) => (k === LAST ? ask(ROWS, k).ok : null)); say(LAST); fig.flash(); }
              if (i === 1 || (i === 2 && ctx.guess("where") == null)) {
                const at = st.row ?? LAST, n = Object.values(st.asked).filter((ok) => !ok).length;
                fig.set({ title: "全部、ウィンドウの中", at, lock: i === 2 }); marks((k) => st.asked[k] ?? (k === LAST ? true : null)); say(at);
                if (i === 1 && n) ctx.count("find", Math.min(3, n) + "/3");
              }
              if (i === 2 && ctx.guess("where") != null) reveal(ctx.guess("where"));
              if (i === 3) cutTo(st.keep ?? ROWS, true);
            },
            async pick(key, k) {
              FACTS.forEach((_, i) => fig.bar(i, 0)); fig.set({ view: "bars", title: TITLE }); // 0から伸びるように、いちど空にする
              await M.frame();
              if (ctx.at === 2 && !ctx.signal.aborted) await reveal(k);
            },
          };
        },
        more: { title: "丸ごと渡すか、探して絞るか", html: `<p>コンテキストウィンドウに収まり、あまり変わらない資料なら、丸ごと渡します。量が多い資料や、よく変わる資料は、[[ch:rag]]のように、探して絞ります。どちらも測って決めます。</p><p>豆LLMが学習で読んだ資料は、長くても5文でした。だから、12行は苦手です。読み落としやすい所は、モデルで違います。2023年のGPT-3.5では、[[middle|真ん中の読み落とし]]が目立ちました。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "keep",
        title: "何を残すかを決める",
        figure: "会話の札と、要約の入れ物",
        cards: [
          { kind: "see", say: "長い会話は、要約に置きかえて続けられます。この要約に入る話は、3つほどです。" },
          { kind: "touch", say: "使い道はまだ秘密です。残したい話で、要約をいっぱいにしてください。", goals: [{ id: "full", t: "要約をいっぱいにする" }] },
          { kind: "guess", key: "enough", say: "この要約だけを渡して、3問聞きます。何問に答えられるでしょう。", options: ["3問とも", "1問か2問", "1問も無理"] },
          { kind: "touch", say: "健太の家へ、手みやげとペットのえさを届けます。3問とも丸にしてください。", goals: [{ id: "all", t: "3問とも丸にする" }] },
          { kind: "got", say: "要約に残す話は、<mark>使い道</mark>で決まります。", big: { as: "same", t: "Anthropicも、要約で削りすぎると、後で要る細部が失われると注意しています（2025年）。" }, work: "要約を頼むなら、次にすることを先に伝えます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state, facts = PAST.map((x) => fact(...x)), size = facts.map((f) => tok.encode(f.text).length);
          st.keep ??= [];
          const used = () => st.keep.reduce((t, i) => t + size[i], 0), full = () => !facts.some((_, i) => !st.keep.includes(i) && used() + size[i] <= LIMIT);
          const card = (i, tap) => h(tap ? "button.l-window-tag" : "span.l-window-tag", { type: tap ? "button" : null, style: { gridColumn: "span " + size[i] }, onclick: tap && (() => tap(i)), "aria-label": tap ? `${facts[i].text} ${size[i]}トークン` : null }, h("small", `${facts[i].who}の${WHAT[facts[i].attr]}`), h("b", facts[i].val));
          // 図: 会話の札 (4段) → 要約の入れ物 (1段) → あとで聞かれること
          const tags = facts.map((_, i) => card(i, (k) => toggle(k))), rack = h("div.l-window-rack", { role: "group", "aria-label": "これまでの会話。12の話" }, tags);
          const name = h("span.f-win-name"), slot = h("div.l-window-slot"), box = h("div.l-window-pack", { role: "group" }, F.arrow({ len: 17, tone: "ai", seed: "w4c" }), name, slot);
          const cells = AIM.map(() => h("div.l-window-cell")), later = h("div.l-window-later", { role: "status", "aria-label": "あとの質問と、豆LLMの答え" }, F.arrow({ len: 17, tone: "ai", seed: "w4d" }), h("span", "あとの質問"), cells);
          const main = F.scene("window-keep", rack, box, later);
          // まとめの図: 使い道が、残す札を決める
          const tiny = (i) => h("i", { class: AIM.includes(i) ? "l-window-mine" : null, style: { gridColumn: "span " + size[i] } }, AIM.includes(i) && WHAT[facts[i].attr]);
          const sum = F.scene("window-sum", h("p.l-window-next", "使い道", h("b", "健太の家へ届ける")), F.arrow({ len: 15, tone: "ai", seed: "w4a" }), h("div.l-window-rack.l-window-tiny", facts.map((_, i) => tiny(i))), F.arrow({ len: 15, tone: "ai", seed: "w4b" }), h("div.l-window-pack.l-window-tiny", h("span.f-win-name", "要約"), h("div.l-window-slot", [3, 7, 9].map(tiny))));
          const el = h("div.l-window-scene", main, sum), memo = new Map();
          /** いまの要約だけを渡して、質問3つに答えさせる */
          const answers = () => {
            const k = [...st.keep].sort((a, b) => a - b), key = k.join();
            if (!memo.has(key)) { const one = k.length ? reader(model, tok, k.map((i) => facts[i])) : null; memo.set(key, AIM.map((i) => (one ? one(facts[i], true) : null))); }
            return memo.get(key);
          };
          const draw = () => {
            tags.forEach((e, i) => e.setAttribute("aria-pressed", st.keep.includes(i)));
            put(slot, [...st.keep].sort((a, b) => a - b).map((i) => { const e = card(i, toggle); e.dataset.i = i; e.setAttribute("aria-label", `${facts[i].text} 要約から出す`); return e; }), !st.keep.length && h("p", "ここに、残す話を入れます"));
            name.textContent = `要約 ${used()}／${LIMIT}トークン`;
            box.setAttribute("aria-label", `要約。${LIMIT}トークンのうち${used()}トークンを使っている`);
          };
          const NONE = "資料には"; // 「資料にはありません。」は、ここで折り返す。低い画面では、この4字を省く (css)
          /** 質問の札。n: 何枚目までを開くか (0 = まだ「？」のまま) */
          const show = (n) => {
            const a = n ? answers() : [];
            cells.forEach((c, i) => {
              const f = facts[AIM[i]], x = a[i], open = i < n;
              c.dataset.s = !x ? "" : x.ok ? "ok" : "ng";
              put(c, open && h("small", `${f.who}の${WHAT[f.attr]}`), x ? [h("b", x.said.startsWith(NONE) ? [h("span", NONE), "\u200b", x.said.slice(NONE.length)] : x.said), M.maru(x.ok)] : h("em", "？")); // 要約が空のときは、まだ聞かない
            });
            return a.filter((x) => x?.ok).length;
          };
          let run = 0;
          const toggle = (i) => {
            if (ctx.at === 2 || ctx.at === 4) return;
            const has = st.keep.includes(i), from = has ? slot.querySelector(`[data-i="${i}"]`).getBoundingClientRect() : tags[i], left = LIMIT - used();
            if (!has && size[i] > left) return ctx.result(h("i", `${facts[i].who}の${WHAT[facts[i].attr]}`), `は${size[i]}トークンです。空きは${left}なので、先にどれかを出してください。`);
            const typed = slot.contains(document.activeElement); // 出した札は消えるので、キーボードの続きを、上の札へ移す
            st.keep = has ? st.keep.filter((k) => k !== i) : [...st.keep, i];
            draw();
            F.fly(from, has ? tags[i] : slot.querySelector(`[data-i="${i}"]`), { ms: 260 }).then(() => { if (typed && document.activeElement === document.body) tags[i].focus({ preventScroll: true }); }); // 飛んでいるあいだ、上の札は隠れているので、着いてから
            if (ctx.at === 3) return judge(true);
            if (full()) { ctx.done("full"); ctx.result(`もう入る話はありません。${facts.length}の話のうち、残せたのは`, h("i", `${st.keep.length}つ`), "だけです。"); }
            else ctx.result(`空きは${LIMIT - used()}トークン。まだ入る話があります。`);
          };
          const judge = (said) => {
            const r = show(AIM.length);
            if (r === AIM.length) { ctx.done("all"); st.solved = true; }
            if (!said) return;
            if (!st.keep.length) ctx.result("要約は空です。届けるのに要る話を、上の札から選んでください。");
            else if (r === AIM.length) ctx.result(h("b", "3問とも"), "答えられました。同じ25トークンでも、選び方で変わります。");
            else ctx.result(...(r ? ["丸は", h("b", `${r}つ`), "です。"] : ["丸は、まだありません。"]), `空きは${LIMIT - used()}トークン。要らない話は、押すと出せます。`);
          };
          const tell = (k) => {
            const r = answers().filter((x) => x?.ok).length, was = r === AIM.length ? 0 : r ? 1 : 2, hit = k === was ? "予想どおり、" : "";
            if (was === 0 && st.solved) ctx.result(h("b", "3問とも"), "答えられます。使い道を知って、選び直したあとの要約です。"); // 先のカードで丸をそろえてから、戻ってきたとき
            else if (was === 0) ctx.result(hit || "偶然、", h("b", "3問とも"), "答えられました。いっぱいに詰める183通りのうち、1通りだけです。");
            else if (was === 2) ctx.result(hit, h("b", "1問も"), `答えられませんでした。${k ? "どれも" : "3問とも"}、要約から落とした話です。`);
            else if (k === 2) ctx.result(h("b", `${r}問`), "は答えられました。その話が、要約に残っていたからです。");
            else ctx.result(hit, "答えられたのは", h("b", `${r}問`), `${hit ? "" : "だけ"}です。残りの${AIM.length - r}問は、要約から落とした話です。`);
          };
          const fill = () => { if (!st.keep.length) facts.forEach((_, i) => { if (used() + size[i] <= LIMIT) st.keep.push(i); }); };
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 4; sum.hidden = i !== 4;
              const told = i === 2 && ctx.guess("enough") != null;
              if (i >= 2) fill();
              draw();
              rack.classList.toggle("l-window-lock", i === 2); box.classList.toggle("l-window-lock", i === 2);
              if (i < 2 || (i === 2 && !told)) show(0);
              if (i === 1 && full()) ctx.done("full");
              if (told) { show(AIM.length); tell(ctx.guess("enough")); }
              if (i === 3) judge(false);
            },
            async pick(key, k) {
              const me = ++run;
              for (let n = 1; n <= AIM.length; n++) { show(n); if (M.calm()) continue; await M.sleep(330); if (me !== run || ctx.signal.aborted) return; }
              if (ctx.at === 2) tell(k);
            },
          };
        },
        more: { title: "要約のあと、元の会話はどうなるか", html: `<p>Claudeのアプリは、会話がウィンドウの上限に近づくと、前のやりとりを自動で要約します（有料プランで、コード実行の機能がオンのとき。2026年12月）。元の会話は残り、Claudeがあとから参照することもできます。ただし、要約から落ちた話は、毎回は渡らなくなります。</p><p>自分で頼むなら、「次は見積もりを作ります。要る条件を残して、要約してください」のように、使い道を先に書きます。</p>` },
      },
    ],

    quiz: [
      { id: "thanks", type: "tap", layout: "col", q: "10回続けた会話で、「ありがとう」と送りました。モデルに渡るのは、どれですか。", parts: [
        { name: "「ありがとう」だけ", cap: "「ありがとう」だけ", fig: () => sent(0), why: "モデルは前の話を覚えていません。ひと言だけが渡ると、何の話か分からなくなります。" },
        { name: "直前の1回分と「ありがとう」", cap: "直前の1回分と「ありがとう」", fig: () => sent(1), why: "枠に入るかぎり、直前だけでなく、はじめからの会話を渡します。" },
        { name: "はじめからの全部と「ありがとう」", cap: "はじめからの全部と「ありがとう」", fig: () => sent(10), ok: true, why: "短いお礼でも、会話を丸ごと渡します。だから、長い会話では、ひと言送るだけでも量が増えます。" },
      ] },
      { id: "doc", type: "number", q: "1回目に20,000トークンの資料を貼り、10回やりとりしました。10回で渡した資料は、合計何トークンですか。", answer: 200000, tol: 0.1, unit: "トークン", why: "毎回、丸ごと渡し直すので、20,000トークン×10回です。プロンプトキャッシュを使うと料金は下がりますが、渡す量は変わりません。" },
      { id: "move", type: "sort", q: "会話をどうするのがよいか、場面ごとに選んでください。", bins: ["続ける", "要約して移る", "新しく始める"], items: [
        { t: "3回やりとりした文案の、語尾だけをもう一度直したい", bin: 0, why: "会話は短く、直したい文案もその中にあります。" },
        { t: "1日かけて長くなった相談の、続きを話したい", bin: 1, why: "次にすることを伝えて要約させると、要る話だけを持って、短い会話から続けられます。" },
        { t: "長い報告書づくりを終え、別件のお礼状を頼みたい", bin: 2, why: "前の話は要りません。残しておくと、毎回の渡す量が増えます。" },
      ] },
      { id: "rules", q: "50ページの規程集を貼って日当を聞くと、「書かれていません」と返ってきました。まず、どうしますか。", options: [
        { t: "旅費の章だけを貼って、同じことをもう一度聞く", ok: true, why: "入っていても、長いほど読み落としが増えます。関係のある所だけに絞ると、読めるようになることがあります。" },
        { t: "「よく読んでください」と書き足して、聞き直す", why: "渡す長さは変わらないので、読み落としの原因が残ります。" },
        { t: "ほかの規程集も貼り足して、手がかりを増やす", why: "関係のない文章が増えると、読み落としは、かえって増えやすくなります。" },
        { t: "この規程集に、日当の決まりはないと考える", why: "「書かれていません」は、書いていないことの証拠ではありません。豆LLMも、書いてある行のことを「資料にはありません。」と答えました。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIと長く話していると、前に言ったことを忘れるし、料金も上がるのはなぜ？」と聞かれました。2〜3文で説明してください。",
      points: ["アプリが毎回、それまでの会話を丸ごと渡し直している", "コンテキストウィンドウに入りきらない話は、モデルには、ないのと同じになる", "渡した入力トークンの数に料金がかかるので、会話が長いほど1回が高くなる"],
      model: "モデルは前のやりとりを覚えておらず、アプリが毎回、それまでの会話を丸ごと渡し直しています。会話がコンテキストウィンドウの大きさを超えると、入りきらない部分は渡らないので、モデルにとっては、ないのと同じになります。料金は渡したトークンの数にかかるため、会話が長くなるほど、短い質問でも1回が高くなります。",
    },

    sources: [
      { t: "Anthropic, Context windows（ウィンドウに数えられるもの、入りきらないときの扱い、長いほど正確さが落ちること）", u: "https://platform.claude.com/docs/en/build-with-claude/context-windows" },
      { t: "Anthropic, モデルの一覧（コンテキストウィンドウの大きさと料金）", u: "https://platform.claude.com/docs/en/models/overview" },
      { t: "Anthropic, 過去の会話の検索と記憶の機能（公式の使い方の説明）", u: "https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context" },
      { t: "Anthropic, 料金表（入力・出力とキャッシュの料金）", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
      { t: "Anthropic, Prompt caching（先頭から同じ部分の使い回しと、最低の長さ）", u: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching" },
      { t: "Anthropic, 費用と賢さのつり合い（費用が回数のおよそ2乗で増えること）", u: "https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence" },
      { t: "Anthropic, 使用量と長さの上限の仕組み（長い会話と利用枠）", u: "https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work" },
      { t: "Anthropic, 有料プランのコンテキストウィンドウ（自動の要約と、その条件）", u: "https://support.claude.com/en/articles/8606394-how-large-is-the-context-window-on-paid-claude-plans" },
      { t: "Liu ほか（2024）, Lost in the Middle（答えの位置と正答率）", u: "https://aclanthology.org/2024.tacl-1.9/" },
      { t: "Chroma（2025）, Context Rot（18のモデルで長さの影響を調べた報告）", u: "https://www.trychroma.com/research/context-rot" },
      { t: "Anthropic（2025）, Effective context engineering for AI agents（要約して続ける方法と注意）", u: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" },
    ],
  });
})((globalThis.Mame ??= {}));
