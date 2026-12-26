/* トークンに切り分ける (第2版)
   6つの節に、図が1つずつ: 裏返す札 / 切れる短冊 / なぞる活字 / 3本のレシート / 掲示の写真と虫めがね / 番号の箱。
   豆LLMの切り方・番号・確率は、その場で計算した本物の値。GPT-4oなどの切り方 (o200k_base) は、公開されている部品 gpt-tokenizer 3.4.0 で数えた値を写してある。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;
  const size = (t) => Array.from(t).length;
  const wait = (ms) => M.sleep(M.calm() ? 0 : ms);

  M.css("token", `
/* 図の高さをそろえる。低い画面では詰め、余るときは、あいだを等しくあける */
.l-token-fill { display: grid; grid-template-columns: minmax(0, 1fr); align-content: space-evenly; justify-items: center; gap: 6px; min-height: clamp(230px, 47vh, 330px); }
.l-token-fill.tall { min-height: clamp(240px, 50vh, 370px); }
@media (min-width: 700px) { .l-token-fill, .l-token-fill.tall { min-height: min(calc(100dvh - 142px), 610px); } }

/* 1節: ひと続きの紙に切れ目が入り、札に分かれる */
.l-token-tapes { display: grid; grid-template-columns: auto auto; align-items: center; justify-content: center; gap: 12px 14px; }
.l-token-tape { display: flex; gap: 0; transition: gap .35s var(--ease); }
.l-token-tape > span { position: relative; display: grid; place-items: center; height: 44px; border: 1.6px solid var(--pencil); border-inline-color: transparent; margin-inline: -1px; padding-inline: 1px; background: var(--sheet); font: 600 var(--fs-body)/1 var(--head); white-space: nowrap; transition: padding .35s var(--ease), border-color .3s, border-radius .35s; }
.l-token-tape > span:first-child { border-left-color: var(--pencil); padding-left: 8px; }
.l-token-tape > span:last-child { border-right-color: var(--pencil); padding-right: 8px; }
.l-token-tape > span:not(:last-child)::after { content: ""; position: absolute; right: -1px; top: -6px; bottom: -6px; width: 2px; background: var(--pencil); transform: skewX(-6deg) scaleY(0); transform-origin: top; transition: transform .18s ease-in calc(var(--i) * 45ms); z-index: 1; }
.l-token-tape.line > span::after { transform: skewX(-6deg) scaleY(1); }
.l-token-tape.cut { gap: 5px; }
.l-token-tape.cut > span { border-color: var(--pencil2); border-radius: var(--wob-s); padding-inline: 6px; margin-inline: 0; }
.l-token-tape.cut > span::after { opacity: 0; transition: opacity .2s; }
.l-token-num { font: 400 var(--fs-note)/1.4 var(--mono); font-variant-numeric: tabular-nums; color: var(--ink2); white-space: nowrap; }
.l-token-num b { color: var(--ink); }
.l-token-tapes .l-token-num { justify-self: end; }

/* 1節: 表に字、裏に番号のある札 */
.l-token-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px 5px; }
.l-token-flip { display: inline-grid; min-width: 44px; height: 52px; padding: 0; border: 0; background: none; color: inherit; perspective: 420px; cursor: pointer; }
.l-token-flip > span { grid-area: 1 / 1; display: grid; place-items: center; padding: 0 9px; border: 1.8px solid var(--c, var(--ai)); border-radius: var(--wob-s); backface-visibility: hidden; -webkit-backface-visibility: hidden; transition: transform .34s var(--ease); white-space: nowrap; }
.l-token-flip.shu { --c: var(--shu); }
.l-token-flip .a { background: var(--sheet); font: 600 var(--fs-lead)/1 var(--head); }
.l-token-flip .b { background: var(--c, var(--ai)); color: var(--on-ai); font: 700 var(--fs-body)/1 var(--mono); font-variant-numeric: tabular-nums; transform: rotateX(180deg); }
.l-token-flip.back .a { transform: rotateX(-180deg); }
.l-token-flip.back .b { transform: none; }
.l-token-flip:hover .a { background: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); }
.l-token-flip.shu:hover .a { background: color-mix(in srgb, var(--shu-wash) 60%, var(--sheet)); }
.l-token-flip.same > span { outline: 2px solid var(--on-ai); outline-offset: -7px; }
.l-token-flip.new { animation: f-in .32s var(--ease); }
.l-token-way { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 26px; }
.l-token-run { display: grid; justify-items: center; gap: 4px; }
.l-token-out { display: grid; place-items: center; min-height: 52px; }
.l-token-out .f-tk.blank { min-width: 58px; min-height: 52px; }
/* 画面に出る文: 返った番号を字に戻して、後ろに付けたもの */
.l-token-shown { display: grid; justify-items: center; gap: 3px; }
.l-token-shown p { padding: 5px 14px 6px; border: 1.5px solid var(--pencil); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-body)/1.5 var(--head); white-space: nowrap; }
.l-token-shown i { display: inline-block; min-width: 4.4em; border-bottom: 2px dashed var(--shu); font-style: normal; text-align: center; }
.l-token-shown i.on { border-bottom: 3px solid var(--shu); }

@container stage (max-width: 345px) { .l-token-row { gap: 5px 3px; } .l-token-flip { min-width: 43px; } .l-token-flip > span { padding-inline: 6px; } }
@container stage (min-width: 480px) {
  .l-token-tapes { gap: 18px 22px; }
  .l-token-tape > span { height: 54px; font-size: var(--fs-lead); }
  .l-token-flip { min-width: 56px; height: 66px; }
  .l-token-flip .a { font-size: var(--fs-title); }
  .l-token-flip .b { font-size: var(--fs-lead); }
  .l-token-run { gap: 9px; }
  .l-token-out, .l-token-out .f-tk.blank { min-height: 66px; }
  .l-token-shown p { font-size: var(--fs-lead); }
  .l-token-fill .l-token-ways { gap: 22px; }
  .l-token-ways b, .l-token-ways small { font-size: var(--fs-lead); }
  .l-token-ways .f-tk, .l-token-fill > .f-tokens .f-tk { min-height: 56px; padding-inline: 9px; font-size: var(--fs-lead); }
  .l-token-fill > .f-tokens .f-tk { min-height: 48px; }
  .l-token-fill > .l-token-num { font-size: var(--fs-lead); }
}

/* 1節: 3通りの切り方 */
.l-token-ways { display: grid; gap: 13px; justify-items: start; }
.l-token-ways > div { display: grid; grid-template-columns: 2.4em auto auto; align-items: center; gap: 8px; transition: opacity .3s; }
.l-token-ways b { font: 600 var(--fs-note)/1 var(--head); color: var(--ink2); }
.l-token-ways p { display: flex; gap: 4px; }
.l-token-ways .f-tk { min-width: 0; min-height: 46px; padding-inline: 5px; border-style: dashed; }
.l-token-ways .hit .f-tk { border: 2.4px solid var(--shu); }
.l-token-ways .miss { opacity: .32; }
.l-token-ways small { font: 700 var(--fs-note)/1 var(--mono); color: var(--shu-ink); white-space: nowrap; }

/* 1節: 表の段と、裏の段 */
.l-token-two { display: grid; grid-template-columns: repeat(var(--n), auto); gap: 9px 5px; }
.l-token-two > span { display: grid; place-items: center; min-width: 46px; height: 48px; padding: 0 9px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-lead)/1 var(--head); }
.l-token-two > span.b { background: var(--ai); color: var(--on-ai); font: 700 var(--fs-body)/1 var(--mono); }
.l-token-two > p { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; }
.l-token-two > p::before, .l-token-two > p::after { content: ""; flex: 1; border-top: 1.6px dashed var(--pencil2); }
@container stage (max-width: 345px) { .l-token-two { column-gap: 3px; } .l-token-two > span { min-width: 43px; padding-inline: 6px; } }

/* 2節: 4人の短冊と、続きの1位 */
.l-token-four { display: grid; grid-template-rows: auto 1fr; gap: 8px; }
@media (min-width: 700px) { .l-token-four { min-height: min(calc(100dvh - 142px), 610px); } }
.l-token-heads { display: flex; justify-content: space-between; padding: 0 28px 0 2px; }
.l-token-lines { display: grid; grid-template-columns: auto auto minmax(0, 1fr) auto; gap: clamp(8px, 2.6vh, 20px) 6px; align-items: center; align-content: space-evenly; }
.l-token-line { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; transition: opacity .25s; }
.l-token-line.dim { opacity: .3; }
.l-token-slip { display: flex; align-items: stretch; }
.l-token-name, .l-token-rest { display: flex; }
.l-token-name { position: relative; gap: 0; min-width: 74px; padding: 0; border: 0; background: none; color: inherit; transition: gap .25s var(--ease); }
.l-token-name > span, .l-token-rest > span { display: grid; grid-template-rows: 36px 20px; place-items: center; }
.l-token-name > span { flex: 1; }
.l-token-slip b { font: 600 var(--fs-lead)/1 var(--head); }
.l-token-slip small { font: 400 var(--fs-tick)/1 var(--mono); font-variant-numeric: tabular-nums; color: var(--ink2); white-space: nowrap; }
.l-token-name b, .l-token-rest b { display: grid; place-items: center; width: 100%; height: 36px; border: 1.5px solid var(--pencil2); background: var(--sheet); }
.l-token-rest b { width: 23px; border-left-width: 0; font-size: var(--fs-body); }
.l-token-name b { border-color: var(--ai); border-width: 1.8px; }
.l-token-name small { color: var(--ai); font-weight: 700; }
.l-token-name.cut { gap: 7px; }
.l-token-name.cut b { background: var(--ai-wash); }
button.l-token-name { cursor: pointer; }
button.l-token-name:disabled { cursor: default; }
button.l-token-name:hover:not(:disabled) b { background: var(--ai-wash); }
.l-token-knife { position: absolute; left: 50%; top: -9px; width: 20px; height: 20px; margin-left: -10px; padding: 2px; border-radius: 50%; background: var(--sheet); fill: none; stroke: var(--ai); stroke-width: 2; stroke-linecap: round; }
.l-token-lines.lock .l-token-knife { display: none; }
/* 1枚目: 上の人から順に、答えが返ってくる */
.l-token-lines.play .l-token-line > :nth-child(n + 2) { animation: l-token-come .25s ease-out calc(var(--r) * .22s + .3s) both; }
.l-token-lines.play .l-token-ans i { transform-origin: 0 50%; animation: l-token-grow .35s ease-out calc(var(--r) * .22s + .38s) both; }
@keyframes l-token-come { from { opacity: 0; transform: translateX(-8px); } }
@keyframes l-token-grow { from { transform: scaleX(0); } }
.l-token-ans { display: grid; grid-template-columns: minmax(3.1em, auto) auto; gap: 4px 6px; align-items: center; justify-content: space-between; }
.l-token-ans b { padding: 4px 6px 5px; border: 1.6px solid var(--shu); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-body)/1.25 var(--head); text-align: center; white-space: nowrap; }
.l-token-ans small { font: 400 var(--fs-tick)/1 var(--mono); font-variant-numeric: tabular-nums; }
.l-token-ans > span { grid-column: 1 / -1; height: 9px; border-left: 1.8px solid var(--pencil); }
.l-token-ans i { display: block; height: 100%; border: 1.2px solid var(--shu); border-left: 0; background: var(--hatch-shu); transition: width .4s var(--ease); }
.l-token-mark { display: grid; place-items: center; width: 24px; }
.l-token-mark svg { width: 24px; height: 24px; }
@container stage (min-width: 480px) {
  .l-token-name { min-width: 108px; }
  .l-token-name > span, .l-token-rest > span { grid-template-rows: 50px 24px; }
  .l-token-name b, .l-token-rest b { height: 50px; }
  .l-token-name b { font-size: var(--fs-title); }
  .l-token-rest b { width: 33px; font-size: var(--fs-lead); }
  .l-token-slip small, .l-token-ans small { font-size: var(--fs-note); }
  .l-token-ans b { font-size: var(--fs-lead); }
  .l-token-lines { column-gap: 12px; }
}
/* 2節: 同じ文が、2通りの切り方に分かれる */
.l-token-fork, .l-token-fork.l-token-fill { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; justify-items: center; gap: 6px; }
.l-token-fork.l-token-fill { gap: clamp(6px, 1.8vh, 14px); }
@container stage (min-width: 480px) {
  .l-token-fork.l-token-fill > div { gap: 14px 10px; }
  .l-token-fork > .l-token-same { font-size: var(--fs-title); }
  .l-token-fork > div .l-token-rest b { width: 30px; }
}
.l-token-same { padding: 7px 16px 8px; border: 1.6px solid var(--pencil); border-radius: var(--wob); background: var(--sheet); font: 600 var(--fs-lead)/1.3 var(--head); }
.l-token-fork > div { display: grid; grid-template-columns: auto auto; justify-content: space-between; justify-items: center; gap: 7px 8px; width: 100%; max-width: 500px; }
.l-token-fork > div > .f-cap { grid-column: 1 / -1; }
.l-token-fork .l-token-name { min-width: 72px; }
.l-token-fork.count .l-token-rest small { visibility: hidden; }
.l-token-got { display: flex; align-items: center; gap: 7px; }
@container stage (max-width: 345px) { .l-token-fork .l-token-rest b { width: 20px; } }

/* 3節: 1字ずつの札で組んだ本文。まとまっても、字の場所は動かない */
.l-token-type { display: grid; gap: 3px; width: 100%; max-width: 560px; border-radius: 4px; }
.l-token-type.touch { cursor: pointer; touch-action: pan-y; }
.l-token-type:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; }
.l-token-type p { display: grid; grid-template-columns: repeat(13, minmax(0, 1fr)); gap: 0; user-select: none; -webkit-user-select: none; }
.l-token-type span { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); align-items: center; height: calc(100cqw / 13 * 1.34); margin: 0 1px; border: 1.3px solid var(--pencil2); border-radius: 3px; background: var(--sheet); transition: background-color .15s; }
.l-token-type b { font: 600 var(--fs-body)/1 var(--head); text-align: center; }
.l-token-type .one { border: 1.8px solid var(--shu); background: var(--shu-wash); }
.l-token-type .fresh { animation: f-in .4s var(--ease); }
.l-token-type .lit { border-color: var(--c); border-width: 2px; background: var(--w); }
.l-token-type .ai { --c: var(--ai); --w: var(--ai-wash); }
.l-token-type .shu { --c: var(--shu); --w: var(--shu); color: var(--on-ai); }
.l-token-type .off { --c: var(--pencil2); --w: var(--wash); }
.l-token-type .here { background: var(--ai); color: var(--on-ai); }
.l-token-type .l { margin-right: 0; border-right-width: 1px; border-radius: 3px 0 0 3px; }
.l-token-type .r { margin-left: 0; border-left-width: 1px; border-radius: 0 3px 3px 0; }
.l-token-read { display: flex; align-items: center; justify-content: space-evenly; gap: 4px; width: 100%; min-height: 44px; }
.l-token-acts { display: flex; gap: 6px; }
.l-token-acts .f-push[title] { gap: 0; width: 46px; padding: 0; }
.l-token-pair { display: flex; align-items: center; gap: 5px; }
.l-token-pair > span { display: flex; border: 1.8px solid var(--ai); border-radius: 4px; background: var(--sheet); overflow: hidden; }
.l-token-pair b { padding: 6px 5px; font: 600 var(--fs-lead)/1.15 var(--head); }
.l-token-pair b + b { border-left: 1.4px dashed var(--ai); }
.l-token-pair small { font: 700 var(--fs-body)/1 var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
.l-token-pair.shu > span, .l-token-pair.done > span { border-color: var(--shu); background: var(--shu); color: var(--on-ai); }
.l-token-pair.shu b + b { border-left-color: var(--on-ai); }
.l-token-pair.shu small { color: var(--shu-ink); }
.l-token-pair.off > span { border-color: var(--pencil2); }
.l-token-pair.off b + b { border-left-color: var(--pencil2); }
.l-token-shelf { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 8px; width: 100%; padding-top: 6px; border-top: 1.6px solid var(--pencil); }
.l-token-shelf p { display: flex; gap: 5px; height: 30px; overflow: hidden; flex-wrap: wrap; }
.l-token-shelf p > span { height: 30px; padding: 0 6px; border: 1.7px solid var(--shu); border-radius: var(--wob-s); background: var(--shu-wash); font: 600 var(--fs-tick)/27px var(--head); white-space: nowrap; }
.l-token-shelf .f-cap { font-size: var(--fs-tick); white-space: nowrap; }
.l-token-shelf p > .none { border-style: dashed; color: var(--shu-ink); background: none; }
@container stage (min-width: 480px) { .l-token-type b { font-size: var(--fs-lead); } }
/* 3節: 5枚が1枚になるまで */
.l-token-tree { display: grid; gap: 7px; width: 100%; max-width: 420px; margin: 0 auto; }
.l-token-tree p { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)) 5.6em; align-items: center; gap: 5px; }
.l-token-tree span { display: grid; place-items: center; height: 38px; border: 1.5px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-lead)/1 var(--head); }
.l-token-tree .fresh { border: 2px solid var(--shu); background: var(--shu-wash); }
.l-token-tree small { padding-left: 6px; font: 400 var(--fs-tick)/1.2 var(--mono); color: var(--ink2); white-space: nowrap; }

/* 4節: 文と文字の数、その下に、1行が1トークンのレシート */
.l-token-fill.real { --row: clamp(14.4px, calc((100dvh - 424px) / 15), 25px); justify-items: stretch; gap: 5px; }
.l-token-fill.low { --row: clamp(14.4px, calc((100dvh - 458px) / 14), 25px); min-height: 0; }
@media (max-width: 699px) and (max-height: 680px) { .l-token-fill.low { gap: 2px; } .l-token-fill.low .l-token-by { margin-top: 0; } .l-token-fill.low .l-token-sums { height: 22px; } }
.l-token-fill.big { min-height: clamp(240px, 55vh, 400px); }
@media (min-width: 700px) { .l-token-fill.real, .l-token-fill.low { --row: clamp(16px, calc((100dvh - 250px) / 15), 28px); min-height: min(calc(100dvh - 142px), 610px); align-content: center; } .l-token-fill.big { align-content: space-evenly; } }
.l-token-tops, .l-token-sums, .l-token-rolls { display: grid; grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr)); gap: 0 7px; align-items: start; }
.l-token-top { display: grid; gap: 4px; align-content: start; min-width: 0; }
.l-token-head { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; font: 600 var(--fs-tick)/1.3 var(--head); white-space: nowrap; }
.l-token-head b { font: 700 var(--fs-tick)/1.2 var(--mono); }
.l-token-top > p { min-height: 112px; padding: 7px 8px; border: 1.5px solid var(--pencil); border-radius: 2px; background: var(--sheet); font: 600 var(--fs-note)/1.5 var(--head); overflow-wrap: anywhere; }
.l-token-top > .code { font: 400 var(--fs-tick)/1.7 var(--mono); }
.l-token-dots { display: block; width: 100%; max-width: 124px; height: auto; fill: var(--wash); stroke: var(--pencil); stroke-width: 1; }
/* 1枚目: 四角が1つずつ置かれて、文字が数えられていく */
.l-token-fill.big .l-token-dots rect { animation: l-token-pop .16s ease-out calc(var(--i) * 27ms + .3s) both; }
@keyframes l-token-pop { from { opacity: 0; transform: translateY(-5px); } }
.l-token-fill.big .l-token-top { gap: 9px; }
.l-token-fill.big .l-token-top > div { font-size: var(--fs-note); }
.l-token-fill.big .l-token-head b { font-size: var(--fs-note); }
.l-token-fill.big .l-token-top > p { min-height: 146px; font-size: var(--fs-body); line-height: 1.6; }
.l-token-by { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 2px; padding-bottom: 1px; border-bottom: 4px solid var(--pencil); }
.l-token-by .f-cap { font-size: var(--fs-tick); }
.l-token-by .f-cap:last-child { margin-left: auto; }
.l-token-desk, .l-token-zoom { user-select: none; -webkit-user-select: none; }
.l-token-desk { position: relative; --at: 14; }
.l-token-sums { height: 24px; align-items: center; }
.l-token-sums p { display: flex; align-items: center; gap: 1px; font: 400 var(--fs-tick)/1 var(--text); white-space: nowrap; }
.l-token-sums b { font: 700 var(--fs-body)/1 var(--mono); color: var(--shu-ink); }
.l-token-sums svg { width: 17px; height: 17px; margin-right: 3px; }
.l-token-rolls { min-height: calc(var(--row) * 13 + 9px); }
.l-token-rolls.wait { min-height: 20px; }
.l-token-roll { position: relative; padding-bottom: 3px; border-inline: 1.4px solid var(--pencil); background: var(--sheet); }
.l-token-roll p { position: relative; height: calc(var(--row) * var(--k)); padding: 0 5px; border-top: 1px solid var(--line); font: 600 var(--fs-tick)/calc(var(--row) - 1px) var(--head); white-space: nowrap; overflow: hidden; overflow: clip visible; }
.l-token-roll p.code { font-family: var(--mono); font-weight: 400; }
.l-token-roll p.split { border-top: 1.6px solid var(--shu); background: repeating-linear-gradient(transparent 0 calc(var(--row) - 1.6px), var(--shu) calc(var(--row) - 1.6px) var(--row)), var(--shu-wash); border-bottom: 1.6px solid var(--shu); }
/* 割れた字は、行の数だけ重ねて置き、1枚ずつ、その行の分だけ見せてずらす。字の大きさは、割れた行の高さに合わせる (字ではなく、絵として見せる) */
.l-token-roll .split span { position: absolute; left: 6px; top: 0; font-size: calc(var(--row) * var(--k) * .74); line-height: calc(var(--row) * var(--k) - 3px); clip-path: inset(calc(100% * var(--i) / var(--k)) -4px calc(100% * (var(--k) - 1 - var(--i)) / var(--k)) -4px); transform: translate(calc(5px * var(--i) / (var(--k) - 1) - 2px), calc(2px * var(--i) / (var(--k) - 1) - 1px)); }
.l-token-roll.stub { height: 14px; }
.l-token-zig { position: absolute; left: -1.4px; top: 100%; width: calc(100% + 2.8px); height: 6px; fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.4; }
.l-token-zig path { vector-effect: non-scaling-stroke; }
.l-token-rolls.print .l-token-roll { animation: l-token-print calc(var(--n) * 62ms) linear; }
@keyframes l-token-print { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 -8px 0); } }
.l-token-roll .over { color: var(--ink2); background: var(--hatch-ink), var(--sheet); text-decoration: line-through; text-decoration-color: var(--pencil2); } /* 入りきらない行は、3章の「渡していない行」と同じ印 */
.l-token-roll p.over { background: linear-gradient(var(--sheet) 0 0) 0 0 / 38px 100% no-repeat, var(--hatch-ink), var(--sheet); } /* 字の所は、斜線を抜く */
.l-token-cap { position: absolute; left: -4px; right: -4px; top: calc(24px + var(--at) * var(--row)); height: 44px; margin-top: -22px; touch-action: none; cursor: ns-resize; }
.l-token-cap::before { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 3px; margin-top: -1.5px; background: var(--ai); }
.l-token-cap span { position: absolute; right: 0; top: 6px; height: 32px; padding: 0 11px; border-radius: 16px; background: var(--ai); color: var(--on-ai); font: 700 var(--fs-note)/32px var(--mono); }
.l-token-cap:focus-visible { outline: 3px solid var(--ink); outline-offset: -4px; border-radius: 20px; }
.l-token-field { display: none; width: 100%; min-height: 62px; padding: 8px 10px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); font: 600 var(--fs-body)/1.5 var(--head); resize: none; }
.l-token-fill.own .l-token-field { display: block; margin-top: 5px; }
.l-token-fill.own .l-token-tops { display: none; }
.l-token-fill.own .l-token-sums { grid-template-columns: auto; }
@container stage (min-width: 480px) {
  .l-token-tops, .l-token-sums, .l-token-rolls { column-gap: 14px; }
  .l-token-dots { max-width: 150px; }
  .l-token-head, .l-token-head b, .l-token-sums p, .l-token-roll p, .l-token-by .f-cap { font-size: var(--fs-note); }
  .l-token-fill.big .l-token-top > p { min-height: 190px; font-size: var(--fs-lead); }
  .l-token-fill.big .l-token-top > .code { font-size: var(--fs-note); }
  .l-token-sums { height: 28px; }
  .l-token-cap { top: calc(28px + var(--at) * var(--row)); }
}
/* 4節: まとめの小さなレシート */
.l-token-mini { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 12px; width: 100%; max-width: 440px; margin: 0 auto; padding-bottom: 8px; }
.l-token-mini .l-token-top > p { min-height: 0; height: 22px; padding: 0; border: 0; border-bottom: 3px solid var(--pencil); background: none; font: 400 var(--fs-tick)/18px var(--text); white-space: nowrap; }
.l-token-mini p b { font: 700 var(--fs-body)/1 var(--mono); color: var(--shu-ink); }
.l-token-roll.lines { --row: 9px; display: block; }
.l-token-roll.lines i { display: block; height: var(--row); padding: 3px 5px; }
.l-token-roll.lines i::before { content: ""; display: block; width: calc(var(--w) * 100%); height: 3px; border-radius: 2px; background: var(--pencil2); }
.l-token-mini .l-token-roll { margin-top: -4px; }
.l-token-mini u { position: absolute; left: -4px; right: -4px; bottom: 28px; height: 0; border-top: 3px solid var(--ai); text-decoration: none; }
.l-token-mini u span { position: absolute; right: 0; top: -15px; padding: 0 9px; border-radius: 14px; background: var(--ai); color: var(--on-ai); font: 700 var(--fs-tick)/27px var(--mono); }

/* 5節: 縮む画像。--u が1マスの大きさで、画像を縮めても変えない */
.l-token-zoom { --u: min(calc((100cqw - 92px) / 40), 10.5px); position: relative; display: grid; gap: 22px 0; width: 100%; max-width: 530px; }
.l-token-zoom > div:first-child { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 14px; align-items: center; }
.l-token-frame { position: relative; width: calc(var(--u) * 40); height: calc(var(--u) * 30); outline: 1.6px dashed var(--pencil2); outline-offset: 0; }
.l-token-frame.quart { background: linear-gradient(var(--pencil2), var(--pencil2)) 50% 0 / 1.4px 100% no-repeat, linear-gradient(var(--pencil2), var(--pencil2)) 0 50% / 100% 1.4px no-repeat; }
.l-token-shot { position: relative; display: block; width: calc(var(--c) * var(--u)); height: calc(var(--c) * var(--u) * .75); }
.l-token-shot canvas { display: block; width: 100%; height: 100%; }
.l-token-shot .mesh { position: absolute; left: 0; top: 0; width: 100%; height: calc(var(--r) * var(--u)); background: linear-gradient(90deg, var(--shu) .7px, transparent .7px) 0 0 / var(--u) 100%, linear-gradient(var(--shu) .7px, transparent .7px) 0 0 / 100% var(--u); opacity: .5; outline: 1.4px solid var(--shu); }
/* 1枚目: 画像に線が入って、マスに分かれる */
.l-token-shot.slice .mesh { animation: l-token-slice .95s ease-in-out .3s both; }
@keyframes l-token-slice { from { clip-path: inset(-2px 100% 100% -2px); } to { clip-path: inset(-2px); } }
.l-token-spot { position: absolute; border: 2px solid var(--ink); border-radius: 2px; }
.l-token-rays { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; fill: none; stroke: var(--ink); stroke-width: 1.3; stroke-dasharray: 4 3; }
.l-token-zoom > p { display: flex; align-items: center; justify-content: center; gap: 9px; margin-top: -14px; min-height: 26px; }
.l-token-zoom > p i { width: 24px; height: 24px; background: var(--shu); }
.l-token-lens { position: relative; display: block; }
.l-token-lens canvas { display: block; width: 100%; outline: 2px solid var(--ink); }
.l-token-one { position: absolute; left: calc(100% / 14 * 2); top: 0; width: calc(100% / 14); height: calc(100% / 3); background: var(--shu); }
.l-token-dims { display: grid; justify-items: start; gap: 3px; }
.l-token-dims p { display: grid; justify-items: start; }
.l-token-dims p small { line-height: .8; }
.l-token-dims b { font: 600 var(--fs-body)/1.25 var(--mono); }
.l-token-dims small { font: 400 var(--fs-tick)/1.2 var(--text); color: var(--ink2); }
.l-token-dims strong { margin-top: 10px; font: 700 var(--fs-title)/1.05 var(--mono); letter-spacing: -.03em; color: var(--shu-ink); font-variant-numeric: tabular-nums; }
.l-token-dims .shu { color: var(--shu-ink); }
.l-token-grip { position: absolute; left: 100%; top: 100%; width: 48px; height: 48px; margin: -24px 0 0 -24px; display: grid; place-items: center; touch-action: none; cursor: nwse-resize; z-index: 2; }
.l-token-grip svg { width: 34px; height: 34px; padding: 5px; border-radius: 50%; background: var(--ai); fill: none; stroke: var(--on-ai); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.l-token-grip:focus-visible { outline: 3px solid var(--ink); outline-offset: -3px; border-radius: 50%; }
.l-token-both { --u: min(calc((100cqw - 24px) / 72), 6.6px); display: flex; justify-content: center; align-items: end; gap: 24px; width: 100%; }
.l-token-both > div { display: grid; justify-items: center; gap: 7px; }
.l-token-both p { font: 400 var(--fs-tick)/1.2 var(--text); white-space: nowrap; }
.l-token-both b { font: 700 var(--fs-lead)/1 var(--mono); color: var(--shu-ink); margin-right: 2px; }
.l-token-both .l-token-lens { width: calc(var(--u) * 30); }

/* 6節: 番号だけが見える箱。開けると、中の字が上に出る */
.l-token-found { display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 50px; }
.l-token-found strong { font: 700 var(--fs-title)/1 var(--head); color: var(--shu-ink); }
.l-token-found > span { display: grid; justify-items: center; gap: 3px; }
.l-token-found > span b { display: grid; place-items: center; width: 32px; height: 32px; border: 2px dashed var(--shu); border-radius: 50%; font: 600 var(--fs-body)/1 var(--head); }
.l-token-found > .on b { border-style: solid; background: var(--shu); color: var(--on-ai); }
.l-token-found small { font: 400 var(--fs-tick)/1 var(--mono); color: var(--ink2); }
.l-token-boxes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(9px, 1.6vh, 20px) 8px; width: 100%; max-width: 480px; }
.l-token-boxes.one { grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 7px 5px; }
.l-token-box { --slip: 31px; --body: 42px; display: grid; grid-template-rows: var(--slip) var(--body); min-width: 0; padding: 0; border: 0; background: none; color: inherit; }
.l-token-boxes.one .l-token-box { --slip: 25px; --body: 34px; }
button.l-token-box { cursor: pointer; }
button.l-token-box:disabled { cursor: default; }
.l-token-box .slip { display: grid; place-items: end center; margin: 0 -14px; overflow: hidden; }
.l-token-box .slip > span { min-width: 30px; padding: 4px 3px 5px; border: 1.5px solid var(--pencil2); border-bottom: 0; border-radius: 3px 3px 0 0; background: var(--sheet); font: 600 var(--fs-tick)/1.3 var(--head); text-align: center; white-space: nowrap; transform: translateY(105%); transition: transform .28s var(--ease); }
.l-token-boxes.one .slip > span { font-size: var(--fs-note); padding-block: 2px 3px; }
/* 左の列の長い札は、箱の左の端にそろえて、右へはみ出させる (図の枠にかからない) */
.l-token-boxes:not(.one) > .l-token-box:nth-child(4n + 1) .slip { display: flex; align-items: flex-end; margin: 0 -28px 0 0; padding-right: 28px; }
.l-token-boxes:not(.one) > .l-token-box:nth-child(4n + 1) .slip > span { flex: none; margin-inline: auto; }
.l-token-box.open .slip > span { transform: none; }
.l-token-box.hit .slip > span { border-color: var(--shu); }
.l-token-box mark { display: inline-block; margin: 0; padding: 0 1px; border-radius: 3px; line-height: 1.2; text-decoration: none; background: var(--shu); color: var(--on-ai); }
.l-token-box > b { position: relative; display: grid; place-items: center; border: 1.8px solid var(--ai); border-top-width: 5px; border-radius: 2px 2px 5px 5px; background: var(--ai-wash); color: var(--ai); font: 700 var(--fs-body)/1 var(--mono); font-variant-numeric: tabular-nums; }
.l-token-box.open > b { border-top-width: 1.8px; background: var(--sheet); }
.l-token-box.hit > b { border-color: var(--shu); color: var(--shu-ink); }
.l-token-box .slip i { font-style: normal; }
/* 1枚目: 字を書いた紙が、順に箱へしまわれる。字は、1字ずつ横棒にして伏せる */
.l-token-boxes.pack .slip > span { animation: l-token-pack .3s ease-in calc(var(--i) * 62ms + .4s) both; }
.l-token-boxes.pack :is(i, mark) { display: inline-block; color: transparent; background: linear-gradient(var(--pencil2), var(--pencil2)) center / 8px 3px no-repeat; }
@keyframes l-token-pack { from { transform: none; } to { transform: translateY(105%); } }
button.l-token-box:hover:not(:disabled) > b { background: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); }
@container stage (min-width: 480px) { .l-token-box { --slip: 38px; --body: 62px; } .l-token-box > b { font-size: var(--fs-lead); } .l-token-box .slip > span { font-size: var(--fs-body); } .l-token-boxes.one .l-token-box { --slip: 33px; --body: 48px; } .l-token-found > span b { width: 42px; height: 42px; font-size: var(--fs-lead); } }
/* 6節: まとめ */
.l-token-inside { display: grid; justify-items: center; gap: 18px; width: 100%; max-width: 420px; margin: 0 auto; padding: 4px 0; }
.l-token-inside > div { width: 100%; }
.l-token-inside > div:first-child { padding: 0 24%; }
.l-token-inside > div:first-child .l-token-box { --slip: 40px; --body: 54px; }
.l-token-inside > div:first-child .slip > span { font-size: var(--fs-lead); }
.l-token-inside > div:first-child .l-token-box > b { font-size: var(--fs-title); }
.l-token-inside .six { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 7px; }
.l-token-inside .six .slip > span { font-size: var(--fs-body); }

/* 確認テストの図 */
.q-parts:has(.l-token-ask) { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: stretch; gap: 8px; padding: 16px 8px; }
.q-part:has(.l-token-ask) { align-content: start; justify-items: stretch; padding: 9px 7px 14px; }
.l-token-ask { display: grid; gap: 7px; width: 100%; text-align: left; }
.l-token-ask .text { display: block; min-height: 7.3em; font: 600 var(--fs-tick)/1.45 var(--head); overflow-wrap: anywhere; }
.l-token-ask .l-token-roll { border-top: 3px solid var(--pencil); }
.l-token-codes { display: grid; justify-content: center; gap: 8px; }
.l-token-codes p { display: flex; gap: 4px; }
.l-token-codes span { display: grid; place-items: center; min-width: 42px; height: 36px; padding: 0 8px; border-radius: var(--wob-s); background: var(--ai); color: var(--on-ai); font: 700 var(--fs-note)/1 var(--mono); }
`);

  /** 文を札に切り、番号を付ける (豆LLMの切り方)。語彙にない字は、どれも〔未知〕の番号になる */
  const cut = (tok, text) => tok.split(text).map((t) => ({ t, id: tok.id.get(t) ?? tok.unk, unk: !tok.id.has(t) }));
  const after = (tok, model, list) => M.softmax(model.run([tok.bos, ...list.map((x) => x.id)]).logits);

  /** 表に字、裏に番号のある札。tone: "ai" 渡す札 / "shu" モデルが返した札 */
  const flip = ({ t, id }, { tone = "ai", on = false, onFlip }) => {
    const el = h("button.l-token-flip", { type: "button", class: tone, onclick: () => onFlip(el) }, h("span.a", F.face(t)), h("span.b", id));
    el.show = (back) => { el.classList.toggle("back", back); el.setAttribute("aria-label", back ? `${id}番。押すと、字に戻ります` : `${t}。押すと、番号になります`); };
    el.show(on);
    return el;
  };

  /* 「2|日|遅=2|れ」の形で書き留めた切り方を読む。=2 は、1文字が2トークンに割れるもの */
  const read = (s) => s.split("|").map((x) => { const m = /^(.+)=(\d)$/.exec(x); return m ? { t: m[1], k: +m[2] } : { t: x, k: 1 }; });
  const long = (list) => list.reduce((n, x) => n + x.k, 0);

  /* OpenAI の o200k_base (GPT-4o などの切り方) で、公開されている部品 gpt-tokenizer 3.4.0 を使って切った結果 */
  const PAPERS = [
    { id: "rule", cols: [["日本語", "来|店|が|10|回|にな|った|ら|、|割|引|する|。"], ["英語", "Give| a| discount| after| |10| visits|."], ["プログラム", "if| visits| >=| |10|:| discount|()", true]] },
    { id: "late", cols: [["日本語", "締|め|切|り|を|来|週|に|延|ば|します|。"], ["英語", "The| deadline| is| extended| to| next| week|."]] },
    { id: "split", cols: [["日本語", "納|品|が|2|日|遅=2|れ|ます|。"], ["英語", "The| delivery| will| be| two| days| late|."]] },
    { id: "thanks", cols: [["日本語", "ご|連|絡|ありがとうございます|。"], ["英語", "Thank| you| for| contacting| us|."]] },
  ].map((p) => ({ id: p.id, cols: p.cols.map(([name, s, code]) => { const list = read(s); return { name, code, list, text: list.map((x) => x.t).join(""), n: long(list) }; }) }));

  /** 文字の数。四角1つが1文字で、10個ずつ折り返す */
  const dots = (n) => s("svg", { class: "l-token-dots", viewBox: "0 0 100 40", "aria-hidden": "true", focusable: "false" }, Array.from({ length: n }, (_, i) => s("rect", { x: (i % 10) * 10 + 1, y: Math.floor(i / 10) * 10 + 1, width: 7.6, height: 7.6, style: `--i:${i}` })));
  /** レシートの下の、ぎざぎざ */
  const zig = () => s("svg", { class: "l-token-zig", viewBox: "0 0 100 6", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M0 0" + Array.from({ length: 12 }, (_, i) => `L${((i + 0.5) * 100) / 12} 5L${((i + 1) * 100) / 12} 0`).join("") }));
  const head = (c) => h("span.l-token-head", h("span", c.name), h("b", `${size(c.text)}字`));
  /** 字のない小さなレシート。1行が1トークン。cap より下の行は、入りきらない */
  const bill = (c, cap = Infinity) => h("span.l-token-roll.lines", c.list.flatMap(({ t, k }) => Array(k).fill(t)).map((t, i) => h("i", { class: i >= cap ? "over" : null, style: { "--w": Math.min(1, 0.22 + size(t) * 0.11) } })), zig());

  /* 実物の切り分け器。学ぶ人が押したときだけ、配布サイトから読み込む (約1MB) */
  const REAL = { src: "https://cdn.jsdelivr.net/npm/gpt-tokenizer@3.4.0/dist/o200k_base.js", integrity: "sha384-kPVM5IN7XtsV/Spb9wYc3EV2xPinNmxsQhy0WYr0XjEU8aazhTc3vdcq0tk+kxBU", crossorigin: "anonymous" };
  let job, real;
  const loadReal = () => (job ??= new Promise((ok, ng) => {
    document.head.append(h("script", { ...REAL, onload: () => ok(globalThis.GPTTokenizer_o200k_base), onerror: () => ng(new Error("切り分け器を読み込めませんでした")) }));
  }).then((g) => {
    const bytes = g.bytePairEncodingCoreProcessor.bytePairRankDecoder, enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    const cutReal = (text) => {
      const out = [];
      let buf = [], k = 0;
      for (const id of g.encode(text, { disallowedSpecial: new Set() })) {
        const b = bytes[id];
        buf.push(...(typeof b === "string" ? enc.encode(b) : b)); k++;
        try { out.push({ t: dec.decode(Uint8Array.from(buf)), k }); buf = []; k = 0; } catch { /* 文字の途中。次のトークンとつなげてから読む */ }
      }
      return out;
    };
    cutReal("準備");
    return (real = cutReal);
  }).catch((e) => { job = null; throw e; }));

  M.lesson("token", {
    keywords: ["トークン", "トークナイザー", "BPE"],
    goals: ["文章がトークンの番号の列として渡ることを説明できる", "料金と長さの上限を、トークンの数で見積もれる", "数える仕事を、道具に任せるかどうか判断できる"],
    tomorrow: ["料金や上限は、使うモデルのトークン数で見積もる。", "文字数や件数は道具で数え、AIには読み取りや言いかえを頼む。", "画像は、読みたい字が読める範囲で、小さくしてから渡す。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "ids",
        title: "モデルに渡るのは、番号の列",
        figure: "札の表と裏",
        cards: [
          { kind: "see", say: "豆LLMは、このページで動く小さな本物のモデルです。文を札に切って読みます。" },
          { kind: "guess", key: "long", say: "札1枚が、1[[token|トークン]]です。「まよっていました」は、いくつに切れるでしょう。", options: ["1つ", "3つ", "8つ"] },
          { kind: "touch", say: "札の裏には、番号があります。6枚とも裏返して、豆LLMに渡してください。", goals: [{ id: "all", t: "6枚を番号にする" }, { id: "back", t: "返った札を字に戻す" }] },
          { kind: "touch", say: "[[vocab|語彙]]（使えるトークンの一覧）にない字は、何番になるでしょう。", goals: [{ id: "unk", t: "同じ番号の字を3つ探す" }] },
          { kind: "got", say: "文は<mark>トークンの番号の列</mark>になって、モデルに渡ります。", sub: "切り分けて番号（トークンID）に直す仕組みを、[[tokenizer|トークナイザー]]と呼びます。", big: { as: "partly", t: "GPT-4oなどの語彙は約20万種類です。めずらしい字は細かく割れるだけで、〔未知〕にはなりません。" }, work: "モデルを替えると、切り方が変わることがあります。トークンの数は、数え直します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          const A = "ある日、太郎は川へ", LONG = "まよっていました", B = "今夜は寿司を";

          /* 見る: ひと続きの紙に切れ目が入って、札に分かれる */
          const TAPES = [A, "冬の夜、きつねは", "めでたし、めでたし。"].map((text) => {
            const list = cut(tok, text), num = h("p.l-token-num", { "aria-hidden": "true" });
            return { n: size(text), list, num, el: h("p.l-token-tape", { role: "img", "aria-label": `「${text}」${size(text)}文字は、${list.map((x) => `「${x.t}」`).join("")}の${list.length}枚の札に切れる` }, list.map((x, i) => h("span", { style: { "--i": i } }, x.t))) };
          });
          const boxA = F.box(), see = h("div.l-token-fill", h("div.l-token-tapes", TAPES.map((x) => [x.el, x.num])), h("div.l-token-run", h("div.l-token-way", F.tag("渡す"), F.arrow({ len: 30, tone: "ai", seed: "t1" })), boxA.el));
          const cutUp = async (me) => {
            for (const x of TAPES) { x.el.className = "l-token-tape"; put(x.num, h("b", x.n), "文字"); }
            await wait(420);
            for (const x of TAPES) {
              if (me !== run) return;
              x.el.classList.add("line"); await wait(330); if (me !== run) return;
              x.el.classList.add("cut"); put(x.num, h("b", x.list.length), "枚"); await wait(130);
            }
            if (me !== run) return;
            see.classList.remove("draw"); void see.offsetWidth; see.classList.add("draw"); boxA.run();
          };

          /* 予想する: 3通りの切り方を並べておき、本物の1つだけを実線にする */
          const strip = F.tokens({ label: "文章", small: true }), WAYS = [[LONG], ["まよって", "い", "ました"], Array.from(LONG)], real = cut(tok, LONG).length, hit = WAYS.findIndex((w) => w.length === real);
          const ways = h("div.l-token-ways", { role: "group", "aria-label": "3通りの切り方" }, WAYS.map((w) => h("div", { role: "img", "aria-label": `${w.length}つに切る：${w.join("、")}` }, h("b", `${w.length}つ`), h("p", w.map((t) => F.tk(t))))));
          const head = tok.split("きつねは道に"), sumUp = h("p.l-token-num"), ask = h("div.l-token-fill", strip.el, ways, sumUp);
          const mark = (open) => {
            strip.set([...head.map((t) => ({ t, kind: "given" })), { t: LONG, kind: open ? "auto" : "blank" }, { t: "。", kind: "given" }]);
            [...ways.children].forEach((e, i) => { e.classList.toggle("hit", open && i === hit); e.classList.toggle("miss", open && i !== hit); e.querySelector("small")?.remove(); if (open && i === hit) e.append(h("small", `${tok.id.get(LONG)}番`)); });
            put(sumUp, h("b", size(LONG)), "文字 → ", h("b", open ? real : "？"), "枚");
          };
          const told = (k) => ctx.result(...(k === hit ? ["予想どおり、", h("b", `${real}つ`), `でした。${size(LONG)}文字が、丸ごと1トークンです。`] : k === 1 ? [h("b", `${real}つ`), "のままでした。言葉の区切りごとに切るとは、限りません。"] : [h("b", `${real}つ`), "のままでした。1文字ずつに切るわけでは、ありません。"]));

          /* さわる: 札を裏返して番号にし、豆LLMに渡す。返ってくるのも番号。
             mark: めあてと数 / say: 結果の1文。どちらも、いまの札の並びから決める (戻ってきたときも同じになる) */
          const machine = (key, text, { mark, say }) => {
            const list = cut(tok, text), probs = after(tok, model, list), best = M.argmax(probs), x = (st[key] ??= { on: list.map(() => false), out: false });
            const box = F.box(), out = h("div.l-token-out"), full = () => x.on.every(Boolean), n = () => x.on.filter(Boolean).length;
            const cards = list.map((c, i) => flip(c, { on: x.on[i], onFlip: () => turn(i) }));
            const back = flip({ t: tok.vocab[best], id: best }, { tone: "shu", on: true, onFlip: () => { x.out = !x.out; paint(); tell(); } });
            const word = h("i"), shown = h("div.l-token-shown", F.cap("画面に出る文"), h("p", text, word));
            const el = h("div.l-token-fill.tall", h("div.l-token-run", h("div.l-token-row", { role: "group", "aria-label": `渡す文「${text}」` }, cards), h("div.l-token-way", F.tag("渡す"), F.arrow({ len: 26, tone: "ai", seed: key + "a" })), box.el, h("div.l-token-way", F.tag("返る"), F.arrow({ len: 26, tone: "shu", seed: key + "b" })), out), shown);
            let me = 0;
            const tell = (i) => { mark(m); ctx.result(...say(m, i)); };
            const paint = (hold) => {
              cards.forEach((c, i) => { c.show(x.on[i]); c.classList.toggle("same", list[i].unk && x.on[i]); });
              back.show(!x.out);
              if (full() && !hold) { if (back.parentNode !== out) put(out, back); } else put(out, F.blank({ wait: !!hold }));
              word.textContent = x.out ? tok.vocab[best] : ""; word.classList.toggle("on", x.out);
            };
            const turn = async (i) => {
              const was = full(), t = ++me, here = ctx.alive(), late = () => t !== me || !here();
              x.on[i] = !x.on[i];
              if (!full()) x.out = false;
              if (was || !full()) { box.busy(false); paint(); return tell(i); }
              // 全部そろった: 渡して、計算して、番号が1つ返る。途中で先へ進んだら、結果の文は出さない
              mark(m); paint(true); el.classList.remove("draw"); void el.offsetWidth; el.classList.add("draw");
              await wait(380); if (late()) return; box.busy(true);
              await wait(520); if (late()) return; box.busy(false);
              paint(); if (!M.calm()) { back.classList.remove("new"); void back.offsetWidth; back.classList.add("new"); }
              tell(i);
            };
            const m = { el, x, list, best, full, n, show() { me++; box.busy(false); paint(); tell(); } };
            return m;
          };
          const g1 = machine("go", A, {
            mark(m) { ctx.count("all", `${m.n()}/${m.list.length}`); if (m.full()) ctx.done("all"); if (m.x.out) ctx.done("back"); },
            say: (m) => m.x.out ? [h("b", `${m.best}番`), "は、", h("b", `「${tok.vocab[m.best]}」`), "でした。読むのも書くのも、番号です。"]
              : m.full() ? [h("i", "6つの番号"), "を渡すと、", h("b", `${m.best}番`), "が返りました。返った札を押すと、字に戻ります。"] : [],
          });
          const lost = (m) => m.list.filter((c, i) => c.unk && m.x.on[i]).length;
          const g2 = machine("unk", B, {
            mark(m) { ctx.count("unk", `${lost(m)}/3`); if (lost(m) === 3) ctx.done("unk"); },
            say(m, i) {
              const c = m.list[i], left = 3 - lost(m), no = h("b", `${tok.unk}番〔未知〕`);
              if (m.x.out) return ["続きは", h("b", `「${tok.vocab[m.best]}」`), "でした。寿司が何か分からないまま、続きを書いています。"];
              if (m.full()) return ["3つとも", no, "です。返った札も、字に戻してみてください。"];
              if (!left) return ["「今」「寿」「司」は、どれも", no, "です。豆LLMには、見分けがつきません。"];
              if (!c || !m.x.on[i]) return [];
              return c.unk ? [h("i", `「${c.t}」`), "は語彙になく、", no, `です。同じ番号の字を、あと${left}つ探してください。`] : [h("i", `「${c.t}」`), "は語彙にあり、", h("b", `${c.id}番`), "です。語彙にない字を、探してください。"];
            },
          });

          /* 分かる: 札の表の段と、裏の段 */
          const six = cut(tok, A), boxB = F.box({ sub: "" });
          const sum = h("div.l-token-run", h("div.l-token-two", { role: "img", style: { "--n": six.length }, "aria-label": `人が読むのは${six.map((x) => `「${x.t}」`).join("")}、モデルに渡るのは${six.map((x) => x.id).join("、")}番` }, six.map((x) => h("span", x.t)), h("p", F.cap("裏返すと")), six.map((x) => h("span.b", x.id))), h("div.l-token-way", F.tag("渡す"), F.arrow({ len: 26, tone: "ai", seed: "t9" })), boxB.el);

          const el = h("div", see, ask, g1.el, g2.el, sum), views = [see, ask, g1.el, g2.el, sum];
          let run = 0;
          return {
            el,
            to(i) {
              const me = ++run;
              views.forEach((v, k) => (v.hidden = k !== i));
              if (i === 0) cutUp(me);
              if (i === 1) { const k = ctx.guess("long"); mark(k != null); if (k != null) told(k); }
              if (i === 2) g1.show();
              if (i === 3) g2.show();
            },
            async pick(key, k) {
              const me = run;
              await wait(260);
              if (me !== run || ctx.signal.aborted) return;
              mark(true); told(k);
            },
          };
        },
        more: { title: "番号の大小に、意味はない", html: `番号は、語彙の中で何番目かを表すだけです。豆LLMでは、410番が「やぎ」、411番が「豆腐」、412番が「小鳥」です。同じ動物でも、「馬」は173番です。番号が近くても、意味が近いとは限りません。言葉どうしの近さは、番号のあとで作られる数の並びに表れます。続きは[[ch:embed]]で見ます。` },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "same",
        title: "文字が同じなら、同じ文なのか",
        figure: "切れる短冊",
        cards: [
          { kind: "see", say: "4人の家にいる動物を、豆LLMはどれも正しく答えます。字の下は、トークンの番号です。" },
          { kind: "guess", key: "cut", say: "「太郎」を「太」と「郎」に切って渡すと、1位の動物はどうなるでしょう。", options: ["変わらない", "別の動物", "出ない"] },
          { kind: "touch", say: "名前を押すと、真ん中で切れます。残りの3人も切ってください。", goals: [{ id: "all", t: "4人を見比べる" }, { id: "luck", t: "切っても当たる人を探す" }] },
          { kind: "guess", key: "seen", say: "学習データに、「太」「郎」と切れた形は、何回出てきたでしょう。", options: ["0回", "約300回", "約28,000回"] },
          { kind: "got", say: "文字が同じでも、<mark>切り方が違えば、モデルには別の番号の列</mark>です。", sub: "学習で見たことのない列なので、だれの家なのかが分からなくなりました。", big: { as: "partly", t: "番号の列が変わるのは同じです。答えまで変わるかは、言葉とモデルによります。" }, work: "名前や型番の途中に、空白や改行を入れずに渡します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, facts = M.data.world.facts, TAIL = "の家には", WHO = ["太郎", "健太", "美咲", "花子"];
          const SEEN = { 太郎: 28308, 太: 0, 郎: 0 }; // 事前学習の文章に出てくる回数 (model/corpus.py の pretrain_docs を数えた値)
          st.cut ??= {};
          const tail = tok.split(TAIL), name = (who, apart) => (apart ? Array.from(who) : tok.split(who)), memo = new Map();
          const ask = (who, apart) => { // 名前の切り方だけを変えて、続きの1位を出す
            const k = who + apart;
            if (!memo.has(k)) { const p = M.softmax(model.run([tok.bos, ...[...name(who, apart), ...tail].map((t) => tok.id.get(t))]).logits), id = M.argmax(p); memo.set(k, { t: tok.vocab[id], p: p[id], ok: tok.vocab[id] === facts[who].pet, own: p[tok.id.get(facts[who].pet)] }); }
            return memo.get(k);
          };
          const rest = () => h("span.l-token-rest", tail.map((t) => h("span", h("b", t), h("small", tok.id.get(t)))));
          const knife = () => s("svg", { class: "l-token-knife", viewBox: "0 0 22 22", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M6.5 14.5L16 3M15.5 14.5L6 3" }), s("circle", { cx: 5, cy: 17, r: 2.7 }), s("circle", { cx: 17, cy: 17, r: 2.7 }));

          /** 豆LLMの答え: 1位のトークンと、その確率 (棒の長さ)、丸つけ */
          const reply = () => {
            const fill = h("i"), word = h("b"), val = h("small"), mark = h("span.l-token-mark"), ans = h("span.l-token-ans", { role: "img" }, word, val, h("span", fill));
            return { ans, mark, show(a) { word.textContent = a.t; val.textContent = fmt.pct(a.p); fill.style.width = a.p * 100 + "%"; put(mark, M.maru(a.ok)); ans.setAttribute("aria-label", `答え「${a.t}」${fmt.pct(a.p)}。${a.ok ? "正しい" : "違う"}`); } };
          };
          /** 1人ぶんの短冊。左に渡す文と番号、右に豆LLMの答え */
          const line = (who) => {
            const left = h("button.l-token-name", { type: "button", onclick: () => turn(who) }), { ans, mark, show } = reply();
            const el = h("div.l-token-line", h("span.l-token-slip", left, rest()), F.arrow({ dir: "right", len: 20, tone: "shu", seed: "s" + who }), ans, mark);
            el.show = (apart) => {
              const parts = name(who, apart);
              put(left, parts.map((t) => h("span", h("b", t), h("small", tok.id.get(t)))), knife());
              left.classList.toggle("cut", apart); left.setAttribute("aria-pressed", String(apart)); left.setAttribute("aria-label", apart ? `「${parts.join("」「")}」。押すと、つながります` : `「${who}」。押すと、真ん中で切れます`);
              show(ask(who, apart));
            };
            return el;
          };
          const lines = Object.fromEntries(WHO.map((w, i) => { const e = line(w); e.style.setProperty("--r", i); return [w, e]; })), rows = h("div.l-token-lines", WHO.map((w) => lines[w]));
          /** 予想とまとめの図: 同じ文が、2通りの切り方に分かれる。名前の下の数は、番号か、学習データに出てきた回数 */
          const under = F.cap(""), P = M.pen("same-fork"), sides = [false, true].map((apart) => ({ apart, left: h("span.l-token-name", { class: apart ? "cut" : null }), ...reply() }));
          const two = h("div.l-token-fork", h("p.l-token-same", "太郎" + TAIL), M.sketch(240, 34, {}, M.stroke([...P.arrow(104, 3, 62, 30, 8), ...P.arrow(136, 3, 178, 30, 8)])),
            h("div", sides.map((x) => h("span.l-token-slip", x.left, rest())), under, sides.map((x) => F.arrow({ len: 26, tone: "shu", seed: "b" + x.apart })), sides.map((x) => h("span.l-token-got", x.ans, x.mark))));
          const fork = (how) => { // "ask" 切れた形の回数をふせる / "seen" 回数 / "id" 番号
            two.classList.toggle("count", how !== "id");
            under.textContent = how === "id" ? "トークンの番号" : "学習データに出た回数";
            for (const x of sides) {
              put(x.left, name("太郎", x.apart).map((t) => h("span", h("b", t), h("small", how === "id" ? tok.id.get(t) : how === "ask" && x.apart ? "？回" : `${fmt.int(SEEN[t])}回`))));
              x.show(ask("太郎", x.apart));
            }
          };
          const heads = h("p.l-token-heads", F.cap("渡す文と番号", "ai"), F.cap("続きの1位", "shu")), four = h("div.l-token-four", heads, rows), el = h("div", four, two);

          const TOP = Object.fromEntries(WHO.map((w) => [w, ask(w, true)])), same = WHO.every((w) => TOP[w].t === TOP[WHO[0]].t), lucky = WHO.find((w) => TOP[w].ok);
          /** さわるカードの図・めあて・文を、切った人の集まりから決める */
          const paint = () => {
            for (const w of WHO) { lines[w].show(!!st.cut[w]); lines[w].classList.remove("dim"); }
            const n = WHO.filter((w) => st.cut[w]).length;
            ctx.count("all", `${n}/4`);
            if (n === 4) ctx.done("all");
            if (st.cut[lucky]) ctx.done("luck");
            if (n === 4 && same) ctx.result("切ると、4人とも", h("b", `「${TOP[lucky].t}」`), `です。${lucky}の家は、もともと${TOP[lucky].t}なので、丸のままです。`);
            return n;
          };
          const turn = (who) => {
            if (ctx.at !== 2) return;
            st.cut[who] = !st.cut[who];
            const n = paint(), a = ask(who, !!st.cut[who]), b = h("b", `「${a.t}」${fmt.pct(a.p)}`);
            if (n === 4 && same) return;
            if (!st.cut[who]) ctx.result(h("i", `「${who}」`), "をつなぐと、", b, "に戻りました。");
            else if (a.ok) ctx.result(h("i", `「${who}」`), "を切っても、", b, "で当たりました。ほかの人の答えも見てください。");
            else ctx.result(h("i", `「${who}」`), "を切ると、", b, "に変わりました。");
          };
          const told = (k) => {
            const a = ask("太郎", true), pet = facts["太郎"].pet, b = h("b", `「${a.t}」${fmt.pct(a.p)}`);
            ctx.result(...(k === 1 ? ["予想どおり、", b, `に変わりました。「${pet}」は${fmt.pct(a.own)}です。`] : k === 0 ? ["1位は", b, `に変わりました。「${pet}」は${fmt.pct(a.own)}まで下がりました。`] : ["動物は出ましたが、", b, `でした。「${pet}」は${fmt.pct(a.own)}です。`]));
          };
          const toldSeen = (k) => { const zero = h("b", "0回"), all = `${fmt.int(SEEN["太郎"])}回`; ctx.result(...(k === 0 ? ["予想どおり、", zero, `です。「太郎」は${all}、いつも1枚の札で出てきました。`] : k === 1 ? ["もっと少なく、", zero, `でした。「太郎」は${all}、いつも1枚の札で出てきました。`] : [`${all}は、つながった「太郎」の回数です。切れた形は、`, zero, "でした。"])); };
          const first = (open) => { for (const w of WHO) { lines[w].show(w === "太郎" && open); lines[w].classList.toggle("dim", w !== "太郎"); } };
          let run = 0;
          return {
            el,
            to(i) {
              run++;
              four.hidden = i > 2; two.hidden = i < 3;
              two.classList.toggle("l-token-fill", i === 3); rows.classList.toggle("lock", i !== 2); rows.classList.toggle("play", i === 0);
              for (const w of WHO) lines[w].querySelector("button").disabled = i !== 2;
              if (i === 0) for (const w of WHO) { lines[w].show(false); lines[w].classList.remove("dim"); }
              if (i === 1) { const k = ctx.guess("cut"); first(k != null); if (k != null) told(k); }
              if (i === 2) { if (!Object.keys(st.cut).length) st.cut["太郎"] = true; paint(); }
              if (i === 3) { const k = ctx.guess("seen"); fork(k == null ? "ask" : "seen"); if (k != null) toldSeen(k); }
              if (i === 4) fork("id");
            },
            async pick(key, k) {
              const me = run;
              await wait(260);
              if (me !== run || ctx.signal.aborted) return;
              if (key === "cut") { first(true); told(k); } else { fork("seen"); toldSeen(k); }
            },
          };
        },
        more: { title: "なぜ、どの名前でも同じ答えになるのか", html: `豆LLMの語彙には、「太」（25番）も「郎」（21番）もあります。ただし学習データでは、名前はいつも1つのトークンでした。切れた形は一度も出てこないので、この2つの番号から人物を思い出す手がかりがありません。だれの家か分からないときの、いちばん無難な答えが並んだと考えられます。` },
      },
      /* ---------------------------------------------------------------- 3節 (発展) */
      {
        id: "bpe",
        deep: true,
        title: "BPE：よく隣り合う組をまとめる",
        figure: "なぞる活字",
        cards: [
          { kind: "see", say: "お話を、1字ずつの札にしました。「市」と「場」は、3か所で隣り合っています。" },
          { kind: "guess", key: "top", say: "隣り合う回数がいちばん多い2字は、どれでしょう。", options: ["太郎", "行き", "まし"] },
          { kind: "touch", say: "なぞって、いちばん多い組を選んでください。1枚の札にまとまります。", goals: [{ id: "word", t: "「行きました」を1枚にする" }] },
          { kind: "got", say: "[[bpe|BPE]]は、<mark>よく隣り合う組から順に、1つのトークンにまとめます</mark>。", sub: "豆LLMは、この手順を241回くり返しました。", big: { as: "same", t: "GPT-4oなどの語彙も、BPEで作られています。" }, work: "固有名詞の多い文章は、文字数のわりにトークンが増えると見込みます。" },
        ],
        async scene(ctx) {
          const st = ctx.state, WORD = "行きました", COLS = 13, SHOW = ["太郎", "行き", "まし"];
          const STORY = ["太郎は市場へ行きました。", "花子も市場に行きました。", "市場で二人は会いました。", "太郎がりんごを買いました。", "二人で川まで行きました。", "あすも会いましょう。"];
          st.steps ??= [];
          // 句点で切ってから渡すので、句点をまたぐ組はできない
          const fresh = () => new M.BpeTrainer(STORY.map((l) => l.replace("。", "\n。")).join("\n"));
          const run = (steps) => { const t = fresh(); for (const [a, b] of steps) t.step({ a, b, n: 2 }); return t; };
          const times = (t, a, b) => t.pairs().find((p) => p.a === a && p.b === b)?.n ?? 0;
          const pieces = (t) => { const l = t.lines[0], k = l.join("").indexOf(WORD); let n = 0, at = 0; return l.filter((x) => { const on = at >= k; at += x.length; if (on) n++; return on; }); };

          /* 本文: 1行が、句点の前と句点の2つの並び。札がまとまっても、字の場所は動かさない */
          const lines = STORY.map(() => h("p")), page = h("div.l-token-type", { "aria-valuemin": 1 }, lines);
          let T = run(st.steps), cells = [], spots = [], at = -1; // spots: 隣り合う2枚の札の場所
          const draw = (fresh) => {
            cells = []; spots = [];
            lines.forEach((p, r) => put(p, [T.lines[2 * r], T.lines[2 * r + 1]].map((seg) => seg.map((t, i) => {
              const el = h("span", { class: size(t) > 1 ? "one" + (t === fresh ? " fresh" : "") : null, style: { gridColumn: `span ${size(t)}` } }, Array.from(t).map((c) => h("b", c)));
              if (i) spots.push({ a: seg[i - 1], b: t, L: cells.at(-1), R: el, r });
              cells.push(el);
              return el;
            }))));
            page.setAttribute("aria-valuemax", spots.length);
          };
          /** 同じ組を、ぜんぶ光らせる (only を渡すと、その1か所だけ)。tone: "ai" いま指している組 / "shu" 答え / "off" 比べる組 */
          const light = (a, b, tone, here, only) => { for (const x of only ? [only] : spots) if (x.a === a && x.b === b) { x.L.classList.add("lit", tone, "l"); x.R.classList.add("lit", tone, "r"); if (x === here) { x.L.classList.add("here"); x.R.classList.add("here"); } } };
          const dark = () => cells.forEach((c) => c.classList.remove("lit", "ai", "shu", "off", "l", "r", "here"));

          /* 下の段: いま指している組と回数。その下に、語彙に加えた札 */
          const pair = (a, b, n, cls) => h("span.l-token-pair", { class: cls }, h("span", h("b", a), h("b", b)), h("small", n, "回"));
          const read = h("div.l-token-read", { "aria-live": "polite" }), shelf = h("div.l-token-shelf"), hint = F.push("ヒント", () => {
            const p = aim();
            if (p.n < 2) return over();
            point(spots.findIndex((x) => x.a === p.a && x.b === p.b));
            ctx.result(h("i", `「${p.a}」と「${p.b}」`), "は", h("b", `${p.n}回`), "です。光った所を押して、まとめてください。");
          }, { icon: "see", quiet: true });
          const back = F.push(null, () => { st.steps = []; ready(); page.focus(); ctx.result(); }, { icon: "undo", quiet: true, "aria-label": "はじめからやり直す", title: "はじめから" }), acts = h("span.l-token-acts", hint, back);
          /** ヒントで指す組。いちばん多い組がいくつかあれば、めあての言葉の中にあるものを選ぶ */
          const aim = () => { const all = T.pairs(), word = pieces(T); return all.filter((p) => p.n === all[0].n).find((p) => word.some((x, i) => x === p.a && word[i + 1] === p.b)) ?? all[0]; };
          const el = h("div.l-token-fill.bpe", page, read, shelf);
          const point = (k) => {
            if (k < 0 || !spots[k]) return;
            at = k; const { a, b } = spots[k], n = times(T, a, b);
            dark(); light(a, b, "ai", spots[k]);
            put(read, pair(a, b, n), acts);
            page.setAttribute("aria-valuenow", k + 1); page.setAttribute("aria-valuetext", `「${a}」と「${b}」、${n}回`);
          };
          const showShelf = () => put(shelf, F.cap("語彙"), h("p", { "aria-label": st.steps.length ? st.steps.map(([a, b]) => a + b).join("、") : "まだ、ありません" }, st.steps.length ? st.steps.map(([a, b]) => h("span", a + b)).reverse() : h("span.none", "？")));
          const ready = () => { T = run(st.steps); at = -1; draw(); showShelf(); count(); put(read, pair("？", "？", "？"), acts); };
          // 1枚になったら、数を消す (済んだあとに「はじめから」を押しても、図と食い違わない)
          const count = () => { back.disabled = !st.steps.length; const n = pieces(T).length; ctx.count("word", n > 1 ? `いま${n}枚` : ""); if (n === 1) ctx.done("word"); };
          const over = () => ctx.result("どの組も、もう1回ずつしか隣り合いません。まとめる作業は、これで終わりです。");
          const whole = () => ctx.result(h("b", `「${WORD}」`), `が1枚になりました。${fresh().tokens}枚の札が、${T.tokens}枚に減っています。`);
          const choose = (k) => {
            if (ctx.at !== 2 || !spots[k]) return;
            const { a, b } = spots[k], n = times(T, a, b), top = T.pairs()[0].n, was = T.tokens;
            point(k);
            if (n < top) return ctx.result(h("i", `「${a}」と「${b}」`), "は", h("b", `${n}回`), "です。もっと多く隣り合う組が、ほかにあります。");
            if (n < 2) return over();
            st.steps.push([a, b]); T = run(st.steps); draw(a + b); showShelf(); count(); at = -1;
            put(read, h("span.l-token-pair.done", h("span", h("b", a + b))), acts);
            page.setAttribute("aria-valuetext", `「${a + b}」が、1枚の札になりました`);
            if (a + b === WORD) whole();
            else ctx.result(h("i", `「${a}」と「${b}」`), "は", h("b", `${n}回`), `で最多です。1枚にまとめ、札は${was}枚から${T.tokens}枚に。`);
          };

          /* 指でなぞる。指の高さの行で、いちばん近い札の境目を選ぶ */
          const near = (e) => {
            let r = lines.findIndex((p) => e.clientY <= p.getBoundingClientRect().bottom + 2), best = -1, gap = 1e9;
            if (r < 0) r = lines.length - 1;
            spots.forEach((x, k) => { if (x.r !== r) return; const d = Math.abs(e.clientX - x.R.getBoundingClientRect().left); if (d < gap) { gap = d; best = k; } });
            return best;
          };
          const live = () => ctx.at === 2, byFinger = (e) => { const k = near(e); if (k !== at) point(k); };
          const finger = F.drag(page, byFinger, { can: live, end: (e) => { if (e.type === "pointerup" && live()) choose(near(e)); } });
          page.addEventListener("pointermove", (e) => { if (live() && e.pointerType === "mouse" && !e.buttons) byFinger(e); });
          page.addEventListener("keydown", (e) => {
            if (!live()) return;
            const n = spots.length, r = spots[at]?.r ?? 0, row = (d) => { const to = spots.findIndex((x) => x.r === r + d); return to < 0 ? at : to; };
            const k = { ArrowRight: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, ArrowDown: row(1), ArrowUp: row(-1) }[e.key];
            if (k != null) { e.preventDefault(); point(k); } else if ((e.key === "Enter" || e.key === " ") && at >= 0) { e.preventDefault(); choose(at); }
          });

          /* 分かる: 「行きました」が1枚になるまで。多い順にまとめた本物の記録 */
          const path = [], t0 = fresh();
          for (let now = pieces(t0), p; now.length > 1 && (p = t0.step()); ) { const next = pieces(t0); if (next.length < now.length) path.push({ next, made: p.a + p.b, n: p.n }); now = next; }
          const tree = h("div.l-token-tree", { role: "img", "aria-label": `行・き・ま・し・たが、${path.map((x) => `${x.made}、${x.n}回`).join("。")}の順にまとまる` },
            [{ next: Array.from(WORD) }, ...path].map((x) => h("p", x.next.map((t) => h("span", { class: t === x.made ? "fresh" : null, style: { gridColumn: `span ${size(t)}` } }, t)), h("small", x.n ? `${x.n}回` : "隣り合う回数"))));

          const answer = (k) => { draw(); dark(); if (k == null) return; SHOW.forEach((w) => light(w[0], w[1], w === "まし" ? "shu" : "off")); };
          const told = (k) => {
            const n = SHOW.map((w) => times(fresh(), w[0], w[1])), b = h("b", `「まし」の${n[2]}回`);
            ctx.result(...(k === 2 ? ["予想どおり、", b, "が最多でした。「ました」にも「ましょう」にも出てきます。"] : ["最多は、文の終わりでくり返す", b, `でした。「${SHOW[k]}」は${n[k]}回です。`]));
          };
          const asked = (open) => put(read, SHOW.map((w) => pair(w[0], w[1], open ? times(fresh(), w[0], w[1]) : "？", open ? (w === "まし" ? "shu" : "off") : null)));
          let me = 0;
          /* 見る: 「市」と「場」が隣り合う所を、1か所ずつ光らせて数える */
          const one = async (my) => {
            const hits = spots.filter((x) => x.a === "市" && x.b === "場");
            put(read, pair("市", "場", 0));
            for (const [n, x] of hits.entries()) { await wait(n ? 340 : 400); if (my !== me || ctx.signal.aborted) return; light("市", "場", "ai", null, x); put(read, pair("市", "場", n + 1)); }
          };
          return {
            el: h("div", el, tree),
            to(i) {
              me++; finger.stop(); at = -1;
              el.hidden = i === 3; tree.hidden = i !== 3; shelf.hidden = i !== 2;
              page.classList.toggle("touch", i === 2); page.setAttribute("tabindex", i === 2 ? 0 : -1);
              page.setAttribute("role", i === 2 ? "slider" : "img"); page.setAttribute("aria-label", i === 2 ? "お話の本文。左右の矢印キーで組を選び、エンターキーで決める" : `お話の本文。${STORY.join("")}`);
              if (i < 2) T = fresh();
              if (i === 0) { draw(); one(me); }
              if (i === 1) { const k = ctx.guess("top"); answer(k); asked(k != null); if (k != null) told(k); }
              if (i === 2) { ready(); if (pieces(T).length === 1) whole(); }
            },
            async pick(key, k) {
              const my = me;
              await wait(260);
              if (my !== me || ctx.signal.aborted) return;
              answer(k); asked(true); told(k);
            },
          };
        },
        more: { title: "圧縮の方法から生まれた", html: `BPEのもとは、1994年に発表されたデータ圧縮の方法です。よく隣り合う組を1つの記号に置きかえると、データが短くなります。これを、2016年に発表された翻訳の研究が、言葉の切り分けに使いました。GPT-2は、この手順を5万回くり返して、約5万種類の語彙を作っています。` },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "real",
        title: "料金と上限は、トークンの数",
        figure: "3本のレシート",
        cards: [
          { kind: "see", say: "「来店10回で割引」を、3つの書き方で書きました。四角1つが、1文字です。" },
          { kind: "guess", key: "longest", say: "トークンを1行に1つずつ、レシートに並べます。いちばん長いのは、どれでしょう。", options: ["日本語", "英語", "プログラム"] },
          { kind: "touch", say: "料金も上限も、この長さで数えます。上限の線を、上へ動かしてください。", goals: [{ id: "cap", t: "日本語だけあふれさせる" }] },
          { kind: "touch", say: "日本語のほうが短い文と、2行に割れる字を探してください。", goals: [{ id: "short", t: "日本語が短い文" }, { id: "split", t: "2行に割れる字" }] },
          { kind: "got", say: "料金も、長さの上限も、文字数ではなく<mark>トークンの数</mark>で数えます。", sub: "料金は、トークンの数に単価を掛けた額です。", big: { as: "same", t: "Claudeも料金と上限をトークンで数えます。切り方は、モデルによって違います（2026年12月）。" }, work: "見積もりは、文字数ではなく、使うモデルのトークン数で出します。" },
        ],
        async scene(ctx) {
          const st = ctx.state, MAX = 14;
          st.cap ??= MAX; st.page ??= 0;
          const label = (c) => `${c.name}は${size(c.text)}文字で${c.n}トークン`;

          /* 上の段: 文と、文字の数 (四角1つが1文字)。下の段: 1行が1トークンのレシート */
          const ink = (t) => (/^\s+$/.test(t) ? Array.from(t, (c) => F.face(c === "\n" ? c : " ")).join("") : t.replace(/\n/g, "↵")); // 空白と改行も、目に見える印にする
          const row = ({ t, k }, from, code) => h("p", { class: [k > 1 && "split", code && "code"].filter(Boolean).join(" ") || null, style: { "--k": k }, "data-end": from + k }, k > 1 ? Array.from({ length: k }, (_, i) => h("span", { style: { "--i": i }, "aria-hidden": i ? "true" : null }, t)) : h("span", ink(t)));
          const rolled = (list, code) => { let at = 0; return h("div.l-token-roll", { style: { "--n": long(list) } }, list.map((x) => { const p = row(x, at, code); at += x.k; return p; }), zig()); };

          const tops = h("div.l-token-tops"), sums = h("div.l-token-sums"), rolls = h("div.l-token-rolls"), note = F.cap(""), by = h("div.l-token-by", note, F.cap("GPT-4oなどの切り方"));
          const pill = h("span"), line = h("div.l-token-cap", { role: "slider", tabindex: 0, "aria-label": "長さの上限。上下の矢印キーで動かす", "aria-orientation": "vertical", "aria-valuemin": 4, "aria-valuemax": MAX }, pill);
          const desk = h("div.l-token-desk", sums, rolls, line), field = h("textarea.l-token-field", { rows: 2, maxlength: 120, "aria-label": "数える文", placeholder: "ここに書く" }), el = h("div.l-token-fill.tall.real", tops, field, by, desk);

          /** 1枚の紙を置く。how: "text" 文だけ / "print" レシートを上から出す / "done" 出し終わり */
          const lay = (paper, how) => {
            el.style.setProperty("--cols", paper.cols.length);
            put(tops, paper.cols.map((c) => h("div.l-token-top", head(c), how === "text" && h("p", { class: c.code ? "code" : null }, c.text), dots(size(c.text)))));
            put(sums, paper.cols.map((c) => h("p", how === "text" ? h("b", "？") : h("b", c.n), "トークン")));
            put(rolls, paper.cols.map((c) => (how === "text" ? h("div.l-token-roll.stub", zig()) : rolled(c.list, c.code))));
            rolls.classList.toggle("wait", how === "text"); rolls.classList.toggle("print", how === "print" && !M.calm());
            desk.setAttribute("role", "group"); desk.setAttribute("aria-label", how === "text" ? "レシートは、まだ出ていません" : paper.cols.map(label).join("。"));
          };

          /* 上限の線: 線より下の行は、入りきらない */
          const cols = PAPERS[0].cols, over = (at) => cols.filter((c) => c.n > at);
          const setCap = (v, tell) => {
            st.cap = Math.max(4, Math.min(MAX, v));
            const out = over(st.cap);
            desk.style.setProperty("--at", st.cap); pill.textContent = `上限 ${st.cap}`;
            line.setAttribute("aria-valuenow", st.cap); line.setAttribute("aria-valuetext", `上限${st.cap}トークン。${out.length ? `入りきらないのは、${out.map((c) => c.name).join("と")}` : "3つとも入る"}`);
            for (const p of rolls.querySelectorAll("p")) p.classList.toggle("over", +p.dataset.end > st.cap);
            put(sums, cols.map((c) => h("p", { class: c.n > st.cap ? "over" : null }, M.maru(c.n <= st.cap), h("b", c.n), "トークン")));
            if (!tell) return;
            const only = out.length === 1 && out[0].name === "日本語", a = h("i", `${st.cap}トークン`);
            if (only) { ctx.done("cap"); ctx.result("上限が", a, "だと、", h("b", "日本語だけ"), "あふれます。文字数が少なくても、入るとは限りません。"); }
            else ctx.result("上限が", a, out.length ? "だと、3つとも入りきりません。" : "だと、3つとも入ります。");
          };
          const drag = (e) => { const p = rolls.querySelector("p").getBoundingClientRect(); return Math.round((e.clientY - p.top) / p.height); }; // 指の下が、上から何行目の下の端か
          let held = false;
          line.addEventListener("pointerdown", (e) => { held = true; try { line.setPointerCapture(e.pointerId); } catch { /* 試験の作った指には、番号がない */ } });
          line.addEventListener("pointermove", (e) => { if (held) { const v = drag(e); if (v !== st.cap) setCap(v, true); } });
          for (const k of ["pointerup", "pointercancel"]) line.addEventListener(k, () => (held = false));
          line.addEventListener("keydown", (e) => { const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setCap(st.cap + d, true); } });
          desk.addEventListener("click", (e) => { if (ctx.at === 2 && !line.contains(e.target)) setCap(drag(e), true); });

          /* ほかの文: 紙をめくると、別の文のレシートが出る */
          const SAY = {
            rule: () => ["日本語が", h("b", "13トークン"), "、英語とプログラムは", h("b", "8トークン"), "です。"],
            late: () => ["日本語が", h("b", "12トークン"), "、英語は", h("b", "8トークン"), "です。文字数は、英語のほうが2倍以上あります。"],
            split: () => ["「遅」は、", h("b", "1文字で2トークン"), "です。ふだん使う字でも、割れることがあります。"],
            thanks: () => ["日本語が", h("b", "5トークン"), "、英語は", h("b", "6トークン"), "です。「ありがとうございます」は、1トークンです。"],
          };
          const turn = (how) => {
            const p = PAPERS[st.page];
            st.own = false; el.classList.remove("own");
            lay(p, how); note.textContent = `${st.page + 1}/${PAPERS.length}`;
            if (p.id === "thanks") ctx.done("short");
            if (p.id === "split") ctx.done("split");
            if (how === "print" || st.turned) ctx.result(...SAY[p.id]());
          };
          const next = F.push("次の文", () => { if (!st.own) st.page = (st.page + 1) % PAPERS.length; st.turned = true; turn("print"); }, { fill: true, icon: "flip" });

          /* 自分の文: 実物の部品を読み込んで数える。3列に折り返して、入る分だけ見せる */
          const mine = () => {
            const text = field.value, list = text ? real(text) : [], n = long(list), PER = 13, box = [[], [], []];
            let at = 0, rest = false;
            for (const x of list) { const c = Math.floor((at + x.k - 1) / PER); if (c > 2) { rest = true; break; } if (at % PER && Math.floor(at / PER) !== c) at = c * PER; box[c].push(x); at += x.k; }
            const shown = box.filter((b) => b.length);
            put(sums, h("p", h("b", size(text)), "文字 →\u00a0", h("b", n), "トークン", rest ? `（下に出したのは${long(shown.flat())}まで）` : null));
            put(rolls, shown.length ? shown.map((b) => rolled(b)) : h("div.l-token-roll.stub", zig()));
            rolls.classList.remove("print");
            if (list.some((x) => x.k > 1)) ctx.done("split"); // 自分の文で見つけてもよい
          };
          const own = F.push("自分の文で数える", async () => {
            const me = run;
            own.disabled = true; if (!real) ctx.result("切り方の部品（約1MB）を読み込んでいます。");
            try { await loadReal(); } catch { if (me === run && !ctx.signal.aborted) { own.disabled = false; ctx.result("読み込めませんでした。通信できる場所で、もう一度押してください。"); } return; }
            if (me !== run || ctx.signal.aborted) return;
            own.disabled = false; st.own = true; el.classList.add("own"); el.style.setProperty("--cols", 3); note.textContent = "自分の文";
            field.value ||= "明日の会議は10時からです。"; mine(); field.focus();
            ctx.result("書きかえると、すぐに数え直します。文は、この画面の外へは送りません。");
          }, { quiet: true });
          field.addEventListener("input", mine);

          /* 分かる: 小さなレシート3本と、上限の線 */
          const small = h("div.l-token-mini", { role: "img", "aria-label": `上限11トークンの線。${cols.map(label).join("、")}。日本語だけが入りきらない` }, cols.map((c) => h("div.l-token-top", head(c), dots(size(c.text)), h("p", h("b", c.n), "トークン"), bill(c, 11))), h("u", h("span", "上限 11")));

          const told = (k) => {
            const b = h("b", "日本語の13トークン");
            ctx.result(...(k === 0 ? ["予想どおり、", b, "が最長でした。文字数は、いちばん少ない文です。"] : ["最長は、", b, `でした。${cols[k].name}は${size(cols[k].text)}文字ありますが、${cols[k].n}トークンです。`]));
          };
          let run = 0;
          return {
            el: h("div", el, small),
            to(i) {
              run++; held = false;
              el.hidden = i === 4; small.hidden = i !== 4; line.hidden = i !== 2; note.hidden = i < 2; by.hidden = i === 0; desk.hidden = i === 0;
              el.classList.remove("own"); el.classList.toggle("big", i === 0); el.classList.toggle("low", i === 3);
              if (i === 0) lay(PAPERS[0], "text");
              if (i === 1) { const k = ctx.guess("longest"); lay(PAPERS[0], k == null ? "text" : "done"); if (k != null) told(k); }
              if (i === 2) { lay(PAPERS[0], "done"); note.textContent = "長いほど、料金が高い"; setCap(st.cap, st.cap < MAX); }
              if (i === 3) { ctx.tools(next, own); own.disabled = false; turn("done"); }
            },
            async pick(key, k) {
              const me = run;
              lay(PAPERS[0], "print");
              await wait(900);
              if (me !== run || ctx.signal.aborted) return;
              told(k);
            },
          };
        },
        more: { title: "なぜ、1文字が2トークンになるのか", html: `切り方が、文字より細かい[[byte|バイト]]（256種類）から組を作るからです。漢字やかなの多くは1文字が3バイトで、まとまらなかった字は割れたまま残ります。対訳集FLORES-200をGPT-4oなどの切り方で数えると、日本語は英語の約1.7倍でした。切り方はモデルで変わり、最新のClaudeでは、同じ文章のトークンが前より約30%増えています（2026年12月）。` },
      },
      /* ---------------------------------------------------------------- 5節 */
      {
        id: "image",
        title: "画像も、トークンの列になる",
        figure: "縮む画像と虫めがね",
        cards: [
          { kind: "see", say: "Claudeは、画像を28ピクセル四方のマスに分け、1マスを1トークンと数えます。" },
          { kind: "guess", key: "half", say: "画像の幅と高さを、どちらも半分にします。トークンの数は、どうなるでしょう。", options: ["半分", "4分の1", "変わらない"] },
          { kind: "touch", say: "右下の角をつまんで縮めます。下に大きく出した字は、どこまで読めるでしょう。", goals: [{ id: "small", t: "300トークン以下" }, { id: "blur", t: "字が読めない大きさ" }] },
          { kind: "got", say: "画像もトークンに変わります。<mark>その数は、画像の大きさで決まります</mark>。", sub: "幅と高さを半分にすると、約4分の1に減ります。", big: { as: "partly", t: "Claudeの数え方です（2026年12月）。ほかの会社のモデルは、それぞれの決まりで数えます。" }, work: "読みたい字が読める範囲で、画像を小さくしてから渡します。" },
        ],
        async scene(ctx) {
          const st = ctx.state, FULL = 40, CELL = 28, W = FULL * CELL, H = W * 0.75;
          const EYE = { x: 364, y: 700, w: 392, h: 84 }, NARROW = { x: 392.5, y: 717, w: 111, h: 50 }; // 虫めがねで見る所 (元の画像の中の場所)。まとめの図は、「雨の日は」の4文字だけ
          st.c ??= FULL;
          const tokens = (c) => c * Math.ceil(c * 0.75), wide = (c) => c * CELL, tall = (c) => (c * CELL * 3) / 4;
          const canvas = (w, hh) => { const cv = h("canvas", { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(hh)), "aria-hidden": "true" }); return { cv, g: cv.getContext("2d") }; };

          /* 元の画像。画面の色と書体で、1120×840ピクセルの掲示を描く */
          const probe = h("i", { hidden: true }), tone = (name) => { probe.style.color = `var(--${name})`; return getComputedStyle(probe).color; };
          let master, key = "";
          const paper = () => {
            const C = Object.fromEntries(["sheet", "ink", "pencil", "shu", "ai", "oudo", "midori", "wash"].map((n) => [n, tone(n)])), now = Object.values(C).join();
            if (now === key) return master;
            key = now;
            const { cv, g } = canvas(W, H), head = getComputedStyle(document.documentElement).getPropertyValue("--head");
            const text = (t, x, y, px, color, align = "left") => { g.font = `600 ${px}px ${head}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; g.fillText(t, x, y); };
            g.fillStyle = C.sheet; g.fillRect(0, 0, W, H);
            g.strokeStyle = C.pencil; g.lineWidth = 10; g.strokeRect(15, 15, W - 30, H - 30);
            g.fillStyle = C.shu; g.fillRect(48, 48, W - 96, 176); text("朝市のお知らせ", W / 2, 140, 122, C.sheet, "center");
            // 屋台: しま模様の屋根、柱、台、箱に入ったくだもの
            for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? C.sheet : C.ai; g.beginPath(); g.moveTo(130 + i * 58, 280); g.lineTo(188 + i * 58, 280); g.lineTo(206 + i * 70 - 24, 372); g.arc(147 + i * 70, 372, 35, 0, Math.PI); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke(); }
            g.lineWidth = 9; g.beginPath(); g.moveTo(128, 400); g.lineTo(128, 640); g.moveTo(516, 400); g.lineTo(516, 640); g.stroke();
            g.fillStyle = C.wash; g.fillRect(100, 552, 444, 88); g.strokeRect(100, 552, 444, 88);
            [["oudo", 122], ["shu", 262], ["midori", 402]].forEach(([n, x]) => { g.fillStyle = C[n]; for (const [dx, dy] of [[22, 0], [60, 0], [98, 0], [41, -34], [79, -34]]) { g.beginPath(); g.arc(x + dx, 522 + dy, 21, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); } });
            ["毎月 第2日曜", "朝7時〜10時", "駅前の広場"].forEach((t, i) => text(t, 604, 320 + i * 124, 74, C.ink));
            text("雨の日は集会所で開きます", 560, 742, 28, C.ink, "center");
            return (master = cv);
          };
          /** 本当に小さくした画像 (半分ずつ縮めて、最後に目的の大きさへ) */
          const shrink = (c) => {
            let from = paper(), w = W, hh = H;
            while (w / 2 > wide(c)) { const t = canvas(w / 2, hh / 2); t.g.drawImage(from, 0, 0, w / 2, hh / 2); from = t.cv; w /= 2; hh /= 2; }
            const t = canvas(wide(c), tall(c)); t.g.imageSmoothingQuality = "high"; t.g.drawImage(from, 0, 0, wide(c), tall(c));
            return t.cv;
          };
          const dpr = () => Math.min(3, devicePixelRatio || 1);
          const size2 = (cv, w, hh) => { cv.width = Math.max(1, Math.round(w * dpr())); cv.height = Math.max(1, Math.round(hh * dpr())); return cv.getContext("2d"); };
          /** 虫めがね: 縮めた画像の一部を、そのままの画素で拡大し、28ピクセルごとの線を重ねる */
          const magnify = (cv, small, c, eye) => {
            const k = c / FULL, w = cv.clientWidth, hh = (w * eye.h) / eye.w; if (!w) return;
            cv.style.height = hh + "px"; const g = size2(cv, w, hh), one = cv.width / (eye.w * k);
            g.imageSmoothingEnabled = false; g.drawImage(small, eye.x * k, eye.y * k, eye.w * k, eye.h * k, 0, 0, cv.width, cv.height);
            g.strokeStyle = tone("shu"); g.lineWidth = 1.3 * dpr();
            for (let x = Math.ceil((eye.x * k) / CELL) * CELL; x <= (eye.x + eye.w) * k; x += CELL) { const X = (x - eye.x * k) * one; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, cv.height); g.stroke(); }
            for (let y = Math.ceil((eye.y * k) / CELL) * CELL; y <= (eye.y + eye.h) * k; y += CELL) { const Y = (y - eye.y * k) * one; g.beginPath(); g.moveTo(0, Y); g.lineTo(cv.width, Y); g.stroke(); }
          };

          /* 左に画像 (1マスの大きさは変えない。縮めると、画像のほうが小さくなる)、右に数、下に虫めがね */
          const pic = canvas(1, 1).cv, lens = canvas(1, 1).cv, one = h("span.l-token-one"), note = h("p"), rays = s("svg", { class: "l-token-rays", "aria-hidden": "true", focusable: "false" }), spot = h("span.l-token-spot");
          const grip = h("div.l-token-grip", { role: "slider", tabindex: 0, "aria-label": "画像の大きさ。左右の矢印キーで変える", "aria-valuemin": 4, "aria-valuemax": FULL }, s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M8 8l9 9M8 13V8h5M17 12v5h-5" })));
          const shot = h("div.l-token-shot", pic, h("span.mesh"), spot, grip), frame = h("div.l-token-frame", shot), read = h("div.l-token-dims");
          const el = h("div.l-token-fill.tall.image", probe, h("div.l-token-zoom", h("div", frame, read), h("div.l-token-lens", lens, one), note, rays));
          let cols = FULL;
          const paint = () => {
            const u = frame.clientWidth / FULL; if (!u) return;
            const small = shrink(cols), k = cols / FULL;
            shot.style.setProperty("--c", cols); shot.style.setProperty("--r", Math.ceil(cols * 0.75));
            size2(pic, cols * u, cols * 0.75 * u).drawImage(small, 0, 0, pic.width, pic.height);
            magnify(lens, small, cols, EYE);
            put(read, h("p", h("b", fmt.int(wide(cols))), h("small", "×"), h("b", fmt.int(tall(cols)))), h("small", "ピクセル"), h("strong", fmt.int(tokens(cols))), h("small.shu", "トークン"));
            // 画像の中の見ている所と、虫めがねを線でつなぐ
            const box = rays.parentNode.getBoundingClientRect(), f = frame.getBoundingClientRect(), l = lens.getBoundingClientRect(), x = f.left - box.left + (EYE.x / CELL) * k * u, y = f.top - box.top + (EYE.y / CELL) * k * u, w = (EYE.w / CELL) * k * u, hh = (EYE.h / CELL) * k * u;
            Object.assign(spot.style, { left: (EYE.x / CELL) * k * u + "px", top: (EYE.y / CELL) * k * u + "px", width: w + "px", height: hh + "px" });
            rays.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
            put(rays, s("path", { d: `M${x} ${y + hh}L${l.left - box.left + 1} ${l.top - box.top}M${x + w} ${y + hh}L${l.right - box.left - 1} ${l.top - box.top}` }));
            grip.setAttribute("aria-valuenow", cols); grip.setAttribute("aria-valuetext", `幅${wide(cols)}ピクセル、${tokens(cols)}トークン`);
          };
          const set = (c, tell) => {
            cols = st.c = Math.max(4, Math.min(FULL, c)); paint();
            if (cols <= 20) ctx.done("small");
            if (cols <= 8) ctx.done("blur");
            if (!tell) return;
            const say = cols > 24 ? "小さな字も、はっきり読めます。" : cols > 13 ? "字は粗くなりましたが、まだ読めます。" : cols > 8 ? "画数の多い字が、つぶれてきました。" : "知らない文なら、もう読めません。";
            ctx.result("幅", h("i", `${fmt.int(wide(cols))}ピクセル`), "で、", h("b", `${fmt.int(tokens(cols))}トークン`), `です。${say}`);
          };
          let held = null;
          grip.addEventListener("pointerdown", (e) => { const r = grip.getBoundingClientRect(); held = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; try { grip.setPointerCapture(e.pointerId); } catch { /* 試験の作った指には、番号がない */ } });
          grip.addEventListener("pointermove", (e) => {
            if (!held || ctx.at !== 2) return;
            const r = frame.getBoundingClientRect(), u = frame.clientWidth / FULL, c = Math.round(((e.clientX - held[0] - r.left) / u + (e.clientY - held[1] - r.top) / u / 0.75) / 2);
            if (c !== cols) set(c, true);
          });
          for (const k of ["pointerup", "pointercancel"]) grip.addEventListener(k, () => (held = null));
          grip.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (d && ctx.at === 2) { e.preventDefault(); set(cols + d, true); } });

          /* 分かる: 元の画像と、半分にした画像 */
          const pair = [FULL, FULL / 2].map((c) => ({ c, pic: canvas(1, 1).cv, lens: canvas(1, 1).cv }));
          const both = h("div.l-token-both", { role: "img", "aria-label": `幅1,120ピクセルの画像は1,200トークン、幅560ピクセルの画像は300トークン。小さな字は、どちらも読める` },
            pair.map((x) => h("div", { style: { "--c": x.c, "--r": Math.ceil(x.c * 0.75) } }, h("span.l-token-shot", x.pic, h("span.mesh")), h("p", h("b", fmt.int(tokens(x.c))), "トークン"), h("span.l-token-lens", x.lens))));
          const paintBoth = () => { for (const x of pair) { const w = x.pic.parentNode.clientWidth; if (!w) continue; const small = shrink(x.c); size2(x.pic, w, w * 0.75).drawImage(small, 0, 0, x.pic.width, x.pic.height); magnify(x.lens, small, x.c, NARROW); } };

          // 書体が届くのを待ってから描く (届かなければ、端末の書体で描く)
          await Promise.race([document.fonts.load("600 40px 'Klee One'", "朝市").catch(() => {}), M.sleep(1200)]);
          if (ctx.signal.aborted) return { el, to() {} };
          const again = () => (both.hidden ? paint() : paintBoth()), watch = new ResizeObserver(again);
          watch.observe(frame); watch.observe(both);
          const theme = new MutationObserver(again); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
          matchMedia("(prefers-color-scheme: dark)").addEventListener("change", again, { signal: ctx.signal });
          ctx.signal.addEventListener("abort", () => { watch.disconnect(); theme.disconnect(); });

          const told = (k) => ctx.result(...(k === 1 ? ["予想どおり、", h("b", "300トークン"), "です。縦も横も半分なので、マスは4分の1です。"] : k === 0 ? [h("b", "300トークン"), "で、4分の1でした。縦と横の両方が、半分になるからです。"] : [h("b", "300トークン"), "に減りました。マスの大きさは同じなので、小さいほど減ります。"]));
          let run = 0;
          return {
            el: h("div", el, both),
            to(i) {
              run++; held = null;
              el.hidden = i === 3; both.hidden = i !== 3; one.hidden = i !== 0; grip.hidden = i !== 2; shot.classList.toggle("slice", i === 0);
              put(note, i === 0 ? [h("i"), F.cap("1マス = 1トークン", "shu")] : F.cap("小さな字を、大きく見た所"));
              const k = ctx.guess("half");
              frame.classList.toggle("quart", i === 1 && k != null);
              cols = i === 2 ? st.c : i === 1 && k != null ? FULL / 2 : FULL;
              if (i === 1 && k != null) told(k);
              if (i === 2) set(st.c, st.c < FULL);
              again();
            },
            async pick(key, k) {
              const me = run;
              frame.classList.add("quart");
              for (let c = FULL; c >= FULL / 2 && !M.calm(); c--) { cols = c; paint(); await M.sleep(30); if (me !== run || ctx.signal.aborted) return; }
              cols = FULL / 2; paint(); told(k);
            },
          };
        },
        more: { title: "大きすぎる画像は、縮めてから読まれる", html: `画像1枚には上限があります。最新のClaudeでは、長い辺2,576ピクセル、4,784トークンまでです。超える画像は、自動で縮めてから読まれます。公式の例では、1,000×1,000ピクセルの画像1,000枚で約5.18ドルです（最新のClaude Opusの料金。2026年12月）。画像の分も、[[window|コンテキストウィンドウ]]に入ります。` },
      },
      /* ---------------------------------------------------------------- 6節 */
      {
        id: "count",
        title: "数えにくいのは、なぜか",
        figure: "番号の箱",
        cards: [
          { kind: "see", say: "12個の箱に、1つの文が入っています。モデルに見えるのは、外の番号だけです。" },
          { kind: "guess", key: "many", say: "この文に、「し」は何回出てくるでしょう。番号だけを見て、答えてください。", options: ["2回", "4回", "6回"] },
          { kind: "touch", say: "箱を押すと、中の字が出ます。「し」は、どの箱に入っているでしょう。", goals: [{ id: "find", t: "「し」を4つ見つける" }] },
          { kind: "touch", say: "同じ文を、1文字ずつに切り直しました。「し」は7番です。全部探してください。", goals: [{ id: "seven", t: "7番を4つ見つける" }] },
          { kind: "got", say: "文字は<mark>トークンの中に隠れている</mark>ので、番号だけでは数えられません。", sub: "1文字ずつに切れば、同じ番号を数えるだけです。", big: { as: "partly", t: "文字が直接見えないのは同じです。ただし、数え間違いの原因は、それだけではないとされます。" }, work: "正確な数が要るときは、表計算やプログラムに数えさせます。" },
        ],
        async scene(ctx) {
          const tok = ctx.tok, st = ctx.state, LINE = "花子は帽子を落としました。太郎が見つけて返しました。", CH = "し";
          const words = cut(tok, LINE), chars = Array.from(LINE).map((t) => ({ t, id: tok.id.get(t) })), NEED = chars.filter((x) => x.t === CH).length, no = tok.id.get(CH), has = (t) => Array.from(t).filter((c) => c === CH).length;
          st.open ??= []; st.seven ??= [];

          /** 番号の箱。押すと、中の字を書いた紙が上に出る */
          const box = ({ t, id }, onOpen, i = 0) => {
            const el = h(onOpen ? "button.l-token-box" : "span.l-token-box", { type: onOpen ? "button" : null, onclick: onOpen, style: { "--i": i } }, h("span.slip", h("span", Array.from(t).map((c) => h(c === CH ? "mark" : "i", c)))), h("b", id));
            el.show = (open) => { el.classList.toggle("open", open); el.classList.toggle("hit", open && has(t) > 0); el.setAttribute("aria-label", open ? `${id}番の中は、「${t}」` : `${id}番の箱。押すと、中の字が出ます`); };
            el.show(false);
            return el;
          };
          const big = words.map((x, i) => box(x, () => press(i), i)), small = chars.map((x, i) => box(x, () => pick7(i)));
          const top = h("div.l-token-found", { "aria-live": "polite" }), wrapA = h("div.l-token-boxes", { role: "group", "aria-label": "12個の番号の箱" }, big), wrapB = h("div.l-token-boxes.one", { role: "group", "aria-label": "1文字ずつに切った、26個の番号の箱" }, small);
          const rings = (list) => put(top, F.cap(`「${CH}」`), Array.from({ length: NEED }, (_, i) => h("span", { class: i < list.length ? "on" : null }, h("b", i < list.length ? CH : ""), h("small", list[i] ?? "？"))));
          const foundA = () => st.open.flatMap((i) => Array(has(words[i].t)).fill(words[i].id));

          const foundAll = () => ctx.result(`「${CH}」は、`, h("b", words.filter((x) => has(x.t)).map((x) => `${x.id}番`).join("と")), "に2つずつでした。番号を見るだけでは、分かりません。");
          const allSeven = () => ctx.result("中を見なくても、", h("b", `${no}番`), `を数えるだけで、${NEED}回だと分かります。`);
          const press = (i) => {
            if (ctx.at !== 2) return;
            st.open = st.open.includes(i) ? st.open.filter((x) => x !== i) : [...st.open, i];
            const on = st.open.includes(i), n = has(words[i].t), all = foundA().length;
            paintA();
            if (!on) return ctx.result();
            if (n && all === NEED) return foundAll();
            ctx.result(h("i", `${words[i].id}番`), "の中は", h("b", `「${words[i].t}」`), n ? `でした。「し」が${n}つ入っています。` : "でした。「し」は、ありません。");
          };
          const paintA = () => { big.forEach((b, i) => b.show(st.open.includes(i))); const f = foundA(); rings(f); ctx.count("find", `${f.length}/${NEED}`); if (f.length === NEED) ctx.done("find"); };
          const pick7 = (i) => {
            if (ctx.at !== 3) return;
            st.seven = st.seven.includes(i) ? st.seven.filter((x) => x !== i) : [...st.seven, i];
            const on = st.seven.includes(i), x = chars[i], n = paintB();
            if (!on) return ctx.result();
            if (n === NEED) return allSeven();
            if (x.t === CH) return ctx.result(h("i", "7番"), "の中は、やはり", h("b", "「し」"), `でした。あと${NEED - n}つあります。`);
            ctx.result(h("i", `${x.id}番`), "の中は", h("b", `「${x.t}」`), "でした。「し」は、いつも7番です。");
          };
          const paintB = () => { small.forEach((b, i) => b.show(st.seven.includes(i))); const n = st.seven.filter((i) => chars[i].t === CH).length; rings(Array(n).fill(no)); ctx.count("seven", `${n}/${NEED}`); if (n === NEED) ctx.done("seven"); return n; };

          /* 分かる: 「落としました」の1箱と、1文字ずつの6箱 */
          const word = words.find((x) => has(x.t) === 2), one = box(word), six = Array.from(word.t).map((t) => { const b = box({ t, id: tok.id.get(t) }); b.show(true); return b; });
          one.show(true);
          const sum = h("div.l-token-inside", { role: "img", "aria-label": `${word.id}番の1つの箱に「${word.t}」が入っていて、「し」は2つとも中に隠れている。1文字ずつに切ると、7番が2つ見える` }, h("div", one), h("div.six", six));

          const told = (k) => { const b = h("b", `${NEED}回`); ctx.result(...(k === 1 ? ["予想どおり、", b, "でした。ただし、番号の列に、数える手がかりはありません。"] : [`プログラムで数えると、予想より${k ? "少ない" : "多い"}`, b, "でした。番号を見るだけでは、分かりません。"])); };
          const ask = (n) => put(top, F.cap(`「${CH}」は`), n == null ? h("strong", "？回") : [Array.from({ length: n }, () => h("span.on", h("b", CH))), h("strong", `${n}回`)]);
          let run = 0;
          const fig = h("div.l-token-fill.tall.count", top, wrapA, wrapB);
          return {
            el: h("div", fig, sum),
            to(i) {
              run++;
              fig.hidden = i === 4; sum.hidden = i !== 4; top.hidden = i === 0; wrapA.hidden = i === 3; wrapB.hidden = i !== 3;
              wrapA.classList.toggle("lock", i !== 2); wrapA.classList.toggle("pack", i === 0); big.forEach((b) => (b.disabled = i !== 2));
              if (i < 2) big.forEach((b) => b.show(false));
              if (i === 1) { const k = ctx.guess("many"); ask(k == null ? null : NEED); if (k != null) told(k); }
              if (i === 2) { paintA(); if (foundA().length === NEED) foundAll(); }
              if (i === 3 && paintB() === NEED) allSeven();
            },
            async pick(key, k) {
              const me = run;
              await wait(260);
              if (me !== run || ctx.signal.aborted) return;
              ask(NEED); told(k);
            },
          };
        },
        more: { title: "数字は、3桁ずつに切れる", html: `GPT-4oなどの切り方では、1234567が「123」「456」「7」と、左から3桁ずつに切れます。右から区切る「1,234,567」とは、桁の位置が合いません。GPT-3.5（2023年3月版）に7〜9桁の足し算をさせた研究では、右から3桁ごとにコンマで区切ると、正答率が75.6%から97.8%に上がりました。` },
      },
    ],

    quiz: [
      { id: "price", type: "tap", layout: "row", q: "3つの文を、同じLLMに渡します。料金がいちばん高いのは、どれですか。", note: "下のレシートは、1行が1トークンです。", parts: [
        [PAPERS[1].cols[1], false, "文字数はいちばん多くても、レシートは2番目の長さです。料金を決めるのは、トークンの数です。"],
        [PAPERS[2].cols[0], true, "トークンがいちばん多い文です。文字数がいちばん少なくても、料金は高くなります。"],
        [PAPERS[3].cols[0], false, "レシートがいちばん短い文です。「ありがとうございます」が、丸ごと1トークンだからです。"],
      ].map(([c, ok, why]) => ({ name: c.text, ok, why, fig: () => h("span.l-token-ask", head(c), h("span.text", c.text), bill(c)) })) },
      { id: "cutting", q: "「太郎の家には」を、2通りに切りました。豆LLMには、どう違いますか。", fig: () => h("div.l-token-codes", { role: "img", "aria-label": "上の列は、223、18、35、14、10。下の列は、25、21、18、35、14、10" }, [[223, 18, 35, 14, 10], [25, 21, 18, 35, 14, 10]].map((l) => h("p", l.map((n) => h("span", n))))), options: [
        { t: "番号の列が違うので、別の文として読む", ok: true, why: "モデルが読むのは番号の列です。下のように切ると、続きの1位が「小鳥」から「やぎ」に変わりました。" },
        { t: "字が同じなので、同じ文として読む", why: "人には同じ字でも、モデルには番号の列しか渡りません。列が違えば、別の文です。" },
        { t: "下は番号が多いので、よりくわしく読む", why: "番号が増えても、手がかりは増えていません。学習で見たことのない並びになっただけです。" },
      ] },
      { id: "photo", q: "掲示の写真をClaudeに読ませます。トークンを減らすには、どうしますか。", options: [
        { t: "字が読める範囲で、幅と高さを小さくする", ok: true, why: "マスの数が減ります。幅と高さを半分にすると、約4分の1です。" },
        { t: "色を白黒に変えて、見た目を単純にする", why: "トークンの数は、幅と高さで決まります。色を変えても、マスの数は同じです。" },
        { t: "幅と高さはそのままで、画質だけを落とす", why: "ファイルは軽くなりますが、幅と高さが同じなら、マスの数は変わりません。" },
      ] },
      { id: "work", type: "sort", q: "次の仕事を、LLMにそのまま頼むか、数える所を道具に任せるかに分けてください。", bins: ["そのまま頼む", "道具に任せる"], items: [
        { t: "会議のメモを、短い文章にまとめる", bin: 0, why: "まとめ直すのは、文章を書く作業です。正確な数は要りません。" },
        { t: "応募作が、400字以内かを調べる", bin: 1, why: "文字の数は、番号の列からは直接見えません。ワープロの文字カウントなら確実です。" },
        { t: "500件のアンケートで、「遅い」と書いた人を数える", bin: 1, why: "数え落としが起こりえます。件数は、表計算やプログラムで出します。" },
        { t: "お断りのメールを、やわらかい言い方に直す", bin: 0, why: "言い回しを変える仕事に、数える作業は入っていません。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「AIに文字数を数えさせたら間違えた。こんな簡単なことが、なぜできないの」と言っています。2〜3文で説明してください。",
      points: ["文章はトークンに切り分けられ、番号の列になってモデルに渡る", "番号からは、中の文字や文字数が直接は見えない", "正確な数が要るときは、数える道具に任せる"],
      model: "AIは、文章を文字のまま読んでいるのではなく、トークンという単位に切り、番号の列に直して受け取っています。番号からは中の文字が直接見えないうえに、数える作業そのものも得意ではありません。文字数はワープロの文字カウントで調べて、AIには文章を直す仕事を頼むのが確実です。",
    },

    sources: [
      { t: "Sennrich ほか（2016）, Neural Machine Translation of Rare Words with Subword Units（圧縮の手法を言葉の切り分けに使った研究）", u: "https://arxiv.org/abs/1508.07909" },
      { t: "Hugging Face Transformers 公式文書, Tokenization algorithms（BPEの手順、バイトから組み立てる方式、GPT-2の語彙）", u: "https://github.com/huggingface/transformers/blob/main/docs/source/en/tokenizer_summary.md" },
      { t: "OpenAI, tiktoken の公式コード（GPT-4oなどで使われるo200k_baseの規則）", u: "https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py" },
      { t: "gpt-tokenizer（「料金と上限は、トークンの数」の節で、自分の文を数えるときに読み込む部品）", u: "https://github.com/niieani/gpt-tokenizer" },
      { t: "Petrov ほか（2023）, Language Model Tokenizers Introduce Unfairness Between Languages（対訳集FLORES-200で言語ごとのトークンの数を比べた研究。o200k_baseの約1.7倍は、同じ手順でこの教材が数えた値）", u: "https://arxiv.org/abs/2305.15425" },
      { t: "Anthropic, Claude 公式文書の料金表（トークンの数で決まる料金、4.7以降のトークナイザー）", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
      { t: "Anthropic, Claude 公式文書, Vision（画像のトークンの数え方と上限）", u: "https://platform.claude.com/docs/en/build-with-claude/vision" },
      { t: "Uzan, Pinter（2026）, CharBench: Evaluating the Role of Tokenization in Character-Level Tasks（英語の語で7つのモデルを調べた、文字数えの研究）", u: "https://arxiv.org/abs/2508.02591" },
      { t: "Singh, Strouse（2024）, Tokenization counts: the impact of tokenization on arithmetic in frontier LLMs（数字の切れ方と足し算）", u: "https://arxiv.org/abs/2402.14903" },
    ],
  });
})((globalThis.Mame ??= {}));
