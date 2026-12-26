/* care 入れてよい情報、使ってよい答え
   1節 水路の地図 / 2節 紙の山で、その場の追加学習 (本物の計算) / 3節 道と3つの関所 / 4節 赤鉛筆で直す紙。
   会社の説明は、2026年12月に開いて確かめた Anthropic の公式の文だけを使う (出典は、章の最後の sources)。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;

  M.css("care", `
.f-care-path, .f-care-road, .f-care-red { position: relative; }
/* 図の高さは、ここの値だけで伸び縮みする (画面が高いときは、いちばん下で大きくする) */
.f-care-path { --stop: 57px; --pile: 50px; }
.f-care-trace { --cell: 12px; --cols: 42px; }
.f-care-trace.low { --cols: 36px; }
@media (max-width: 380px) and (max-height: 679px) { .f-care-trace { --cell: 10px; --cols: 36px; gap: 8px; } }
.f-care-red { --row: 44px; --gut: 30px; }
.f-care-path, .f-care-trace { --care-mini: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='17' height='20'%3E%3Cpath d='M2.500 2.500h8l4 4v11h-12zM5.500 9.500h6M5.500 13h6' fill='none' stroke='black' stroke-width='1.3'/%3E%3C/svg%3E"); }
.l-care-doc { width: 24px; height: 30px; flex: none; overflow: visible; }
.l-care-doc path { fill: none; stroke: var(--ai); stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.l-care-doc path.p { fill: var(--sheet); }
.l-care-go { position: absolute; left: -12px; top: -15px; z-index: 9; pointer-events: none; }

/* 1節 水路の地図 */
.l-care-top { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: center; gap: 0 8px; padding-top: 19px; }
.l-care-me { display: grid; justify-items: center; gap: 1px; font: 600 var(--fs-note)/1.3 var(--head); color: var(--ai); }
.l-care-st { position: relative; justify-self: center; display: grid; place-items: center; width: 74px; height: 50px; white-space: nowrap; background: var(--sheet); font: 600 var(--fs-body)/1.3 var(--head); }
.l-care-st.llm { background: var(--hatch-ink), var(--sheet); }
.l-care-st.llm b { padding: 0 5px; background: var(--sheet); font-weight: 600; }
.l-care-in { position: absolute; top: 0; bottom: 0; display: grid; align-content: center; justify-items: center; gap: 2px; width: 86px; transform: translateX(-50%); }
.l-care-in .f-cap { position: absolute; font-size: var(--fs-tick); white-space: nowrap; }
.l-care-in .f-cap.up { bottom: 100%; }
.l-care-in .f-cap.dn { top: calc(50% + 12px); }
.l-care-in + .l-care-in { top: -4px; bottom: 4px; }
.l-care-gap { position: absolute; left: 0; right: 0; bottom: 0; height: 50px; pointer-events: none; }
.l-care-bus { display: block; width: 100%; height: 16px; margin: -10px 0; overflow: visible; }
.l-care-bus path { fill: none; stroke: var(--pencil2); stroke-width: 2; vector-effect: non-scaling-stroke; }
.l-care-bus path.on { stroke: var(--ai); stroke-width: 4; }
.l-care-ways { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 8px; }
.l-care-ways.one { grid-template-columns: minmax(0, 150px); justify-content: center; }
.l-care-way { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
.l-care-ways.one .l-care-way + .l-care-way { display: none; }
.l-care-way.dim { opacity: .4; }
.l-care-door { display: grid; place-content: center; justify-items: center; min-height: 54px; padding: 3px 4px; border: 1.8px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); font: 600 var(--fs-body)/1.25 var(--head); }
.l-care-door small { font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); white-space: nowrap; }
button.l-care-door { border-color: var(--ai); color: var(--ai); cursor: pointer; }
button.l-care-door:hover { background: var(--ai-wash); }
.l-care-door.on { background: var(--ai); border-color: var(--ai); color: var(--on-ai); }
.l-care-door.on small { color: inherit; }
button.l-care-door.on:hover { background: color-mix(in srgb, var(--ai) 86%, var(--ink)); }
.l-care-stop { display: grid; grid-template-columns: 40px minmax(0, 1fr); align-items: center; min-height: var(--stop); text-align: left; font: 600 var(--fs-note)/1.3 var(--head); color: var(--ink); white-space: nowrap; }
.l-care-stop small { display: block; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-care-stop .rail { position: relative; align-self: stretch; display: grid; place-items: center; }
.l-care-stop .rail::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--pencil2); }
.l-care-stop .rail.half::after { content: ""; position: absolute; left: 50%; top: 0; height: 57%; width: 4px; margin-left: -2px; background: var(--ai); }
.l-care-stop .rail.full::after { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; width: 4px; margin-left: -2px; background: var(--ai); }
.l-care-box { position: relative; z-index: 1; display: grid; place-items: center; width: 36px; height: 38px; background: var(--sheet); }
.l-care-box .l-care-doc { width: 19px; height: 24px; }
.l-care-stop .rail.ask::before { width: 0; background: none; border-left: 2.4px dashed var(--pencil2); }
.l-care-boss { display: flex; align-items: center; gap: 3px; margin-left: -2px; }
.l-care-boss[hidden] { display: none; }
.l-care-boss > svg { width: 20px; height: 22px; fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; }
.l-care-boss.ask > svg { stroke: var(--pencil2); stroke-dasharray: 3 3; }
.l-care-boss small { color: var(--ink); }
.l-care-boss.ask small { color: var(--ink2); }
.l-care-boss .ringed { position: relative; }
.l-care-boss .f-ring { inset: -4px -6px; width: calc(100% + 12px); height: calc(100% + 8px); }
.l-care-boss .f-ring path { stroke: var(--shu); stroke-width: 2.2; }
button.l-care-stop { width: calc(100% + 1.8px); margin-left: -1.8px; padding: 0; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); cursor: pointer; }
button.l-care-stop:hover { background: var(--ai-wash); }
.l-care-gate { position: relative; z-index: 1; display: block; width: 40px; height: 40px; overflow: visible; }
.l-care-gate .post { fill: var(--pencil); }
.l-care-gate .bar { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.8; }
.l-care-gate .tick { stroke: var(--pencil); stroke-width: 1.8; }
.l-care-gate g { transform-origin: 7px 25px; transition: transform .3s var(--ease); }
.l-care-gate.open g { transform: rotate(-66deg); }
.l-care-gate.ask g { transform: rotate(-30deg); }
.l-care-gate.ask .bar { stroke-dasharray: 3 3; }
.l-care-pile { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 8px; align-items: center; min-height: var(--pile); background: var(--sheet); }
.l-care-pile::before { content: ""; position: absolute; inset: 5px 4px; background: var(--pencil2); opacity: .75; -webkit-mask: var(--care-mini) 0 0 / 17px 20px; mask: var(--care-mini) 0 0 / 17px 20px; }
.l-care-pile.one { width: 150px; justify-self: center; grid-template-columns: minmax(0, 1fr); }
.l-care-pile .at { position: relative; z-index: 1; display: grid; justify-items: center; width: 40px; }
.l-care-pile .at .l-care-doc { width: 24px; height: 30px; }
.l-care-doc.full path { stroke: var(--on-ai); stroke-width: 1.6; }
.l-care-doc.full path.p { fill: var(--ai); stroke: var(--ai); stroke-width: 1.9; }
.l-care-pile > .f-cap { position: absolute; right: 7px; padding: 3px 7px; background: var(--sheet); color: var(--ink); }
.l-care-pile.none { outline: 1.8px dashed var(--pencil2); outline-offset: -2px; border-radius: var(--wob-s); background: none; }
.l-care-pile.none::before, .l-care-pile.none > .ink { display: none; }
.l-care-pile.none > .f-cap { left: 0; right: 0; background: none; text-align: center; color: var(--ink2); }
.f-care-path.low { --stop: 40px; --pile: 28px; }
.low .l-care-door { min-height: 33px; }
.low .l-care-door small { display: none; }
/* 2節 紙の山と、小さい豆LLM */
.l-care-secret { display: flex; align-items: center; gap: 6px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ai); white-space: nowrap; }
.l-care-secret .l-care-doc { width: 17px; height: 21px; }
.l-care-secret small { font: inherit; color: var(--ink2); }
.l-care-study { display: grid; grid-template-columns: 178px auto minmax(0, 1fr); align-items: center; gap: 0 4px; }
.l-care-heap { display: grid; grid-template-columns: repeat(15, minmax(0, 1fr)); gap: 0; padding: 4px 3px; background: var(--sheet); }
.l-care-heap i { height: var(--cell); background: var(--pencil2); -webkit-mask: var(--care-mini) 50% 50% / contain no-repeat; mask: var(--care-mini) 50% 50% / contain no-repeat; }
.l-care-heap i.mine { width: calc(var(--cell) * .75); height: calc(var(--cell) - 2px); margin: 1px auto; border-radius: 1px 4px 1px 1px; background: var(--ai); -webkit-mask: none; mask: none; animation: f-in .3s var(--ease); }
.l-care-heap i.gone { opacity: 0; transform: translateY(-9px); transition: all .4s var(--ease); }
.l-care-heap.busy i { opacity: .38; }
.l-care-heap.busy i.read { opacity: 1; }
.l-care-heap.busy i.now { opacity: 1; outline: 2px solid var(--shu); outline-offset: 1px; }
.l-care-count { display: flex; justify-content: space-between; gap: 6px; grid-column: 1; margin-top: 3px; font: 600 var(--fs-tick)/1.35 var(--head); color: var(--ink2); white-space: nowrap; }
.l-care-count b { color: var(--ai); font-weight: 600; }
.l-care-model { display: grid; justify-items: center; gap: 5px; min-width: 0; }
.l-care-model .f-box { min-width: 0; padding-inline: 8px; }
.l-care-model p { text-wrap: balance; display: grid; align-content: center; min-height: 39px; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); text-align: center; }
.l-care-model p.mine { color: var(--ai); }
.l-care-model p.has { color: var(--shu-ink); }
.l-care-hit { border-color: var(--shu); background: var(--shu); color: var(--sheet); }
.l-care-legend { position: relative; height: 18px; margin-bottom: -5px; white-space: nowrap; }
.l-care-legend .f-cap { position: absolute; top: 0; left: 0; font-size: var(--fs-tick); line-height: 18px; }
.l-care-cols { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0 4px; }
.l-care-cols > .f-cap { position: absolute; left: 4px; top: 1px; font-size: var(--fs-tick); }
.l-care-col { display: grid; grid-template-rows: 18px var(--cols) auto; justify-items: center; min-width: 0; padding: 0; border: 0; background: none; font: 400 var(--fs-tick)/1.3 var(--mono); color: var(--ink2); }
.l-care-col .t { position: relative; align-self: stretch; justify-self: stretch; margin: 0 5px; border-bottom: 1.8px solid var(--pencil); }
.l-care-col .t i { position: absolute; left: 0; right: 0; bottom: 0; min-height: 2.5px; border: 1.4px solid var(--shu); border-bottom: 0; background: var(--hatch-shu); transition: height .5s var(--ease); }
.l-care-col .n { display: grid; place-items: center; width: 100%; min-height: 30px; margin-top: 4px; font: 600 var(--fs-note)/1.2 var(--head); color: var(--ink); white-space: nowrap; }
.l-care-col.yet .t { border-bottom-style: dashed; border-color: var(--pencil2); }
.l-care-col.on .t i { background: var(--shu); }
.l-care-col.on .v { color: var(--ink); font-weight: 700; }
button.l-care-col { cursor: pointer; }
button.l-care-col .n { border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); }
button.l-care-col:hover .n { background: var(--ai-wash); }
button.l-care-col[aria-pressed=true] .n { background: var(--ai); color: var(--on-ai); }
/* 3節 道と、3つの関所。--gate は、門の高さ */
.f-care-road { --gate: 134px; }
.f-care-road.tight { --gate: 84px; }
.f-care-road.low { --gate: 64px; }
.l-care-papers { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }
.l-care-tab { display: grid; grid-template-columns: 30px minmax(0, 1fr); align-items: center; gap: 6px; min-height: 50px; padding: 3px 6px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); font: 600 var(--fs-note)/1.25 var(--head); text-align: left; }
.l-care-tab span span { display: inline-block; }
.l-care-tab:only-child { justify-self: start; padding-right: 16px; }
button.l-care-tab { color: var(--ai); cursor: pointer; }
button.l-care-tab:hover { background: var(--ai-wash); }
button.l-care-tab.on { background: var(--ai-wash); box-shadow: inset 0 0 0 1.4px var(--ai); }
.l-care-rest { position: relative; display: grid; place-items: center; width: 30px; height: 40px; }
.l-care-rest .maru { position: absolute; inset: 3px -4px; width: 38px; height: 34px; }
.l-care-lane { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) 56px; gap: 0 4px; }
.l-care-lane::before { content: ""; position: absolute; left: -4px; right: -2px; top: calc(36px + var(--gate)); height: 6px; border: solid var(--pencil); border-width: 1.8px 0 0; background: var(--hatch-ink); }
.l-care-toll { display: grid; grid-template-rows: 36px var(--gate) auto; justify-items: center; align-content: start; width: 100%; min-width: 0; height: 100%; padding: 0; border: 0; border-radius: var(--wob); background: none; color: var(--ink); font: 600 var(--fs-tick)/1.35 var(--head); }
button.l-care-toll { cursor: pointer; }
.l-care-name { display: flex; align-items: center; justify-content: center; gap: 2px; width: calc(100% - 4px); height: 32px; font: 600 var(--fs-note)/1.2 var(--head); white-space: nowrap; }
.l-care-name b { font-weight: 600; }
button.l-care-toll .l-care-name { border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); }
button.l-care-toll:hover .l-care-name { background: var(--ai-wash); }
.l-care-frame { position: relative; display: grid; justify-items: center; align-items: end; width: 100%; height: 100%; }
.l-care-fence { width: 86px; height: calc(var(--gate) - 6px); overflow: hidden; }
.l-care-fence path { fill: none; stroke: var(--pencil2); stroke-width: 2.4; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-care-fence .post { stroke: var(--pencil); stroke-width: 5; }
.l-care-fence g { transition: transform .28s var(--ease); }
.l-care-fence.open g { transform: translateY(-64px); }
.l-care-slot { position: absolute; left: 50%; bottom: 1px; margin-left: -16px; width: 32px; height: 40px; z-index: 2; }
.l-care-slot .l-care-doc { display: block; width: 32px; height: 40px; }
.tight .l-care-slot, .low .l-care-slot { margin-left: -12px; width: 24px; height: 30px; }
.tight .l-care-slot .l-care-doc, .low .l-care-slot .l-care-doc { width: 24px; height: 30px; }
.l-care-frame.ai::before { content: ""; width: 52px; height: 66%; border: 1.8px solid var(--pencil); border-bottom: 0; border-radius: 3px 5px 0 0; background: var(--hatch-ink), var(--sheet); }
.l-care-fact { display: grid; align-content: center; justify-items: center; width: calc(100% - 2px); min-height: 48px; margin-top: 12px; white-space: nowrap; }
.l-care-fact:empty { width: 0; }
.l-care-fact:not(:empty) { border: 1.3px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); }
.l-care-toll.stop .l-care-fact:not(:empty) { border-color: var(--shu); border-width: 2px; background: var(--shu-wash); color: var(--shu-ink); }
.l-care-toll.stop .post { stroke: var(--shu); }
.l-care-sheet { display: grid; padding: 3px 9px 4px; border: 1.6px solid var(--pencil2); border-radius: var(--wob); background: var(--sheet); }
.l-care-sheet p { display: flex; flex-wrap: wrap; align-items: center; min-height: 38px; font: 600 var(--fs-body)/1.3 var(--head); }
.l-care-word { min-height: 44px; margin: 1px 2px; padding: 0 7px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: inherit; cursor: pointer; }
.l-care-word:hover { background: var(--ai-wash); }
.l-care-word.hid, .l-care-word.hid:hover { border-color: var(--ink); background: var(--ink); color: transparent; }
/* 4節 左にAIの下書き、右に比べる物。同じ段に並べて、見比べる。--row は1段の高さ、--gut はあいだの幅 */
.l-care-pair { display: grid; grid-template-columns: minmax(0, 1fr) var(--gut) minmax(0, 1fr); align-items: center; }
.l-care-pair > * { position: relative; z-index: 1; min-width: 0; }
.l-care-side { padding: 0 6px 3px; font: 600 var(--fs-tick)/1.35 var(--head); color: var(--ink2); white-space: nowrap; }
.l-care-side.ai { color: var(--shu-ink); }
.l-care-pair > .l-care-bg { z-index: 0; align-self: stretch; background: var(--sheet); }
.l-care-pair > .l-care-bg.none { outline: 1.6px dashed var(--pencil2); outline-offset: -2px; border-radius: var(--wob-s); background: none; }
.l-care-bg.none > .ink { display: none; }
.l-care-bg.gap { margin-top: 6px; }
.l-care-dt { padding: 4px 9px 0; font: 600 var(--fs-note)/1.3 var(--head); color: var(--ink); white-space: nowrap; }
.l-care-dt.sub { padding-top: 11px; font-size: var(--fs-tick); color: var(--ink2); }
.l-care-dt.sub.top { padding-top: 5px; }
.l-care-line { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 4px; width: calc(100% - 10px); min-height: var(--row); margin: 2px 5px; padding: 0 6px; border: 1.6px solid transparent; border-radius: var(--wob-s); background: none; color: var(--ink); font: 600 var(--fs-note)/1.3 var(--head); text-align: left; white-space: nowrap; }
.l-care-line .c { position: relative; display: inline-block; }
.l-care-line .c.ln { display: block; width: max-content; line-height: 1.55; }
.l-care-line > .maru { flex: none; width: 22px; height: 22px; }
.l-care-line .fix { margin-left: 5px; color: var(--shu-ink); font-weight: 600; }
.l-care-line .fix.new { animation: f-in .32s var(--ease); }
button.l-care-line { border-color: var(--ai); background: var(--sheet); cursor: pointer; }
button.l-care-line:hover { background: var(--ai-wash); }
button.l-care-line.seen { border-color: var(--pencil2); border-style: dashed; }
.f-care-red .ringed { border: 0; }
.f-care-red .f-ring { inset: -5px -5px; width: calc(100% + 10px); height: calc(100% + 10px); }
.f-care-red .f-ring path { stroke: var(--shu); stroke-width: 2.2; }
.l-care-red { position: absolute; left: -3px; top: 0; width: calc(100% + 6px); height: 100%; overflow: visible; pointer-events: none; }
.l-care-red.wave { left: 0; top: auto; bottom: -3px; width: 100%; height: 7px; }
.l-care-red path { fill: none; stroke: var(--shu); stroke-width: 2.5; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-care-red.wave path { stroke-width: 2; }
/* 左と右をつなぐ線と、見比べた印 (同じ、違う、比べる物がない) */
.l-care-link { position: relative; align-self: stretch; display: grid; place-items: center; }
.l-care-link::before { content: ""; position: absolute; left: -4px; right: 1px; top: 50%; border-top: 1.8px dashed var(--pencil2); }
.l-care-link.seen::before { border-top-style: solid; border-color: var(--pencil); }
.l-care-link.bad::before { border-top: 2.4px solid var(--shu); }
.l-care-link svg { position: relative; width: 24px; height: 24px; fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.9; stroke-linecap: round; }
.l-care-link.bad svg { stroke: var(--shu); }
.l-care-link svg.new { animation: f-in .3s var(--ease); }
/* 比べる物: 正の字、日の並び、よその広告、本人 */
.l-care-ev { display: flex; align-items: center; gap: 6px; min-height: var(--row); padding: 0 9px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink); white-space: nowrap; }
.l-care-ev > span:first-child { flex: none; }
.l-care-ev small { flex: none; font: inherit; color: var(--ink2); }
.l-care-ev.rule { border-top: 1.2px solid var(--pencil2); margin: 0 7px; padding: 0 2px; }
.l-care-ev.rule > small, .l-care-ev.memo > small { width: 28px; }
.l-care-tally { flex: 1 1 0; min-width: 0; max-width: 118px; height: 24px; overflow: visible; }
.l-care-tally path, .l-care-chair path { fill: none; stroke: var(--ink); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.l-care-days { flex: 1 1 0; display: flex; justify-content: space-between; max-width: 118px; }
.l-care-days b { position: relative; display: grid; place-items: center; width: 20px; height: 26px; font-weight: 600; color: var(--ink2); }
.l-care-days b.ringed { color: var(--ink); }
.f-care-red .l-care-days .f-ring { inset: 0 -1px; width: calc(100% + 2px); height: 100%; }
.f-care-red .l-care-days .f-ring path { stroke: var(--ink); stroke-width: 1.7; }
.l-care-ev.ad .c { position: relative; display: block; width: max-content; line-height: 1.75; }
.l-care-chair { justify-self: end; align-self: center; width: 40px; height: 80px; margin: 0 7px 0 0; }
.l-care-ev.who { gap: 8px; padding-left: 12px; font-size: var(--fs-note); }
.l-care-ev.who svg, .l-care-ev.sum svg { flex: none; width: 34px; height: 38px; fill: none; stroke: var(--pencil); stroke-width: 1.8; stroke-linecap: round; }
.l-care-ev.sum { gap: 7px; padding: 0 0 0 4px; }
.l-care-ev.sum svg { width: 28px; height: 32px; }
.l-care-ev.sum svg.l-care-tally { flex: none; width: 28px; height: 26px; }
.l-care-ev.sum svg.l-care-chair { margin: 0; }
.l-care-none { justify-self: center; font: 600 var(--fs-lead)/1 var(--head); color: var(--ink2); }
/* 4枚目: AIの案、決める人、本人 */
.l-care-judge { display: grid; grid-template-columns: minmax(0, 1fr) 22px minmax(0, 1fr) 22px minmax(0, 1fr); align-content: center; align-items: start; min-height: 300px; }
.l-care-judge > .f-arrow { margin-top: 56px; }
.l-care-node { display: grid; justify-items: center; gap: 7px; font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-care-node > svg, .l-care-node > b, .l-care-plan { width: 100px; height: 126px; }
.l-care-node > b { display: grid; place-items: center; border: 2px dashed var(--pencil2); border-radius: var(--wob); font-size: var(--fs-lead); color: var(--ink2); }
.l-care-node > svg { padding: 6px 2px 0; fill: none; stroke: var(--pencil); stroke-width: 1.3; stroke-linecap: round; }
.l-care-node.man { color: var(--ai); }
.l-care-node.man > svg { stroke: var(--ai); }
.l-care-node.man > svg.new { animation: f-in .32s var(--ease); }
.l-care-plan { display: grid; align-content: center; justify-items: center; gap: 6px; background: var(--sheet); font-size: var(--fs-body); }
.l-care-plan .c { position: relative; display: inline-block; }
.l-care-node .shu { color: var(--shu-ink); }
.l-care-tell { grid-column: 3 / -1; justify-self: center; margin-top: 14px; padding: 3px 12px; border: 1.3px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-note)/1.5 var(--head); }
/* 確認テストの関所。上の余白は、丸つけの札 (上のふちに、2段まで重なる) の分 */
.l-care-qgate { --gate: 88px; display: grid; justify-items: center; width: 100%; min-width: 0; padding-top: 14px; font: 600 var(--fs-tick)/1.35 var(--head); }
.l-care-qgate .l-care-fact { margin-top: 6px; }
.q-part:has(.l-care-qgate) { flex: 1 1 0; min-width: 0; padding: 6px 2px; }
@container stage (min-width: 480px) {
  .l-care-st { width: 110px; height: 60px; }
  .l-care-gap { height: 60px; }
  .l-care-ways.one { grid-template-columns: minmax(0, 200px); }
  .l-care-pile.one { width: 200px; }
  .l-care-stop { min-height: 64px; font-size: var(--fs-body); }
  .l-care-secret { font-size: var(--fs-body); gap: 9px; }
  .l-care-study { grid-template-columns: 300px auto minmax(0, 1fr); gap: 0 14px; }
  .l-care-model p { font-size: var(--fs-note); }
  .l-care-col { grid-template-rows: 20px var(--cols) auto; font-size: var(--fs-note); }
  .l-care-lane { grid-template-columns: repeat(3, minmax(0, 1fr)) 100px; }
  .l-care-fence { width: 116px; }
  .l-care-fact:not(:empty) { width: 128px; font-size: var(--fs-note); }
  .l-care-frame.ai::before { width: 76px; }
  .f-care-red { --gut: 44px; }
  .l-care-side, .l-care-dt.sub, .l-care-ev, .l-care-days b, .l-care-tell { font-size: var(--fs-note); }
  .l-care-dt, .l-care-line, .l-care-node { font-size: var(--fs-body); }
  .l-care-line { padding: 0 12px; }
  .l-care-ev.rule > small, .l-care-ev.memo > small { width: 38px; }
  .l-care-tally, .l-care-days { max-width: 170px; }
  .l-care-tally { height: 34px; }
  .l-care-days b { width: 28px; height: 34px; }
  .l-care-link svg { width: 30px; height: 30px; }
}
/* 図が左、カードが右の画面では、下が大きく空かないように、図の高さを足す */
@media (min-width: 700px) and (min-height: 540px) {
  .f-care-path, .f-care-path.low { --stop: 74px; --pile: 71px; }
  .low .l-care-door { min-height: 54px; }
  .low .l-care-door small { display: block; }
  .f-care-trace, .f-care-trace.low { --cell: 15px; --cols: 84px; }
  .f-care-road, .f-care-road.low { --gate: 196px; }
  .f-care-road.tight { --gate: 116px; }
  .f-care-red { --row: 52px; }
}
@media (min-width: 1100px) and (min-height: 760px) {
  .f-care-path, .f-care-path.low { --stop: 104px; --pile: 111px; }
  .f-care-trace, .f-care-trace.low { --cell: 22px; --cols: 170px; }
  .f-care-road, .f-care-road.low { --gate: 262px; }
  .f-care-road.tight { --gate: 190px; }
  .f-care-road .l-care-slot { margin-left: -24px; width: 48px; height: 60px; }
  .f-care-road .l-care-slot .l-care-doc { width: 48px; height: 60px; }
  .f-care-red { --row: 80px; }
  .l-care-line, .l-care-ev.who, .l-care-ev.sum { font-size: var(--fs-lead); }
  .l-care-ev { font-size: var(--fs-body); }
  .l-care-chair { width: 60px; height: 120px; margin-right: 16px; }
  .l-care-ev.sum { gap: 12px; }
  .l-care-ev.sum svg, .l-care-ev.sum svg.l-care-tally { width: 40px; height: 46px; }
  .l-care-judge { padding-top: 30px; }
  .l-care-node { gap: 12px; font-size: var(--fs-lead); }
  .l-care-node > svg, .l-care-node > b, .l-care-plan { width: 152px; height: 184px; }
  .l-care-judge > .f-arrow { margin-top: 80px; }
  .l-care-tell { font-size: var(--fs-body); }
}
`);

  /* ------------------------------------------------ この章で使う小さな絵 */

  /** 藍の紙1枚 (学ぶ人が渡す文章) */
  const doc = (cls = "") => s("svg.l-care-doc", { class: cls, viewBox: "0 0 24 30", "aria-hidden": "true", focusable: "false" }, s("path.p", { d: "M3.2 1.6h11.6l6 6v20.8H3z" }), s("path", { d: "M14.6 1.8l.2 5.900 5.800.2M7.400 13.400h9M7.400 18h9.200M7.400 22.600h5.600" }));
  /** 人の絵 */
  const man = () => s("svg", { viewBox: "0 0 20 22", "aria-hidden": "true", focusable: "false" }, s("circle", { cx: 10, cy: 6.5, r: 4.4 }), s("path", { d: "M2 21c.4-5.600 3.400-8.400 8-8.400s7.600 2.800 8 8.400" }));
  /** 遮断機。.open で上がる、.ask は、まだ決まっていない */
  const gate = () => s("svg.l-care-gate", { viewBox: "0 0 40 40", "aria-hidden": "true", focusable: "false" }, s("rect.post", { x: 4.5, y: 19, width: 5, height: 20, rx: 1 }), s("g", s("rect.bar", { x: 5, y: 20.5, width: 32, height: 9, rx: 2 }), s("path.tick", { d: "M13 29l5-8M21 29l5-8M29 29l5-8" })));
  /** 関所の門。.open で、柵が上がる。高さは --gate に合わせて伸び縮みする */
  const fence = () => s("svg.l-care-fence", { viewBox: "0 0 84 100", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("path.post", { d: "M14 13V99M70 13V99M5 12C24 9.500 60 9.500 79 12" }), s("g", s("path", { d: "M23.500 18V97M31.500 18V97M39.500 18V97M47.500 18V97M55.500 18V97M62.500 18V97M17 32H67M17 56H67M17 80H67" })));
  /** 藍の紙が、要素の並びの真ん中を順に通って進む。動きを減らす設定では、何もしない */
  const travel = async (root, stops, ms) => {
    if (M.calm() || !root.isConnected) return;
    const o = root.getBoundingClientRect(), p = stops.map((e) => { const b = e.getBoundingClientRect(); return [b.left - o.left + b.width / 2, b.top - o.top + b.height / 2]; });
    let sum = 0;
    const far = p.map(([x, y], i) => (sum += i ? Math.hypot(x - p[i - 1][0], y - p[i - 1][1]) : 0));
    if (!sum) return;
    const g = doc("l-care-go");
    root.append(g);
    try { await g.animate(p.map(([x, y], i) => ({ transform: `translate(${x}px, ${y}px)`, offset: far[i] / sum })), { duration: ms, easing: "ease-in-out" }).finished; } catch {}
    g.remove();
  };

  /* 2節の、ふつうの村の文。16人 × 12通り = 192文のうち、120文までを使う */
  const NAMES = ["太郎", "花子", "健太", "美咲", "大輔", "直子", "五郎", "千代", "次郎", "和子", "一郎", "幸子", "正男", "洋子", "勇太", "静香"];
  const DEEDS = [["川", "魚", "つりました"], ["川", "水", "くみました"], ["山", "きのこ", "とりました"], ["山", "花", "つみました"], ["海", "魚", "つりました"], ["海", "貝", "ひろいました"], ["森", "木の実", "ひろいました"], ["畑", "いも", "ほりました"], ["畑", "大根", "ぬきました"], ["町", "本", "買いました"], ["町", "傘", "買いました"], ["市場", "りんご", "買いました"]];

  /** 確認テストの、関所1つ (立て札つき) */
  const qgate = (no, name, sign) => h("span.l-care-qgate", h("span.l-care-name", h("b", no), name), fence(), h("span.l-care-fact", sign.map((x) => h("span", x))));

  M.lesson("care", {
    keywords: ["入力の保存", "学習データの記憶", "プライバシー"],
    goals: ["渡した文章がどこに残るか、学習に使われるかを確かめられる", "学習した文が、そのまま出てくる理由を説明できる", "入れる前の3つと、使う前の3つを、順に確かめられる"],
    tomorrow: ["使っているAIの設定を開き、学習に使う設定になっているかを見る。", "貼り付ける前に、名前と番号を伏せられないか見直す。", "AIの文章は、数字と名前を元の資料と見比べてから出す。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "path",
        title: "渡した文章は、どこへ行くか",
        figure: "文章の通り道の地図",
        cards: [
          { kind: "see", say: "渡した文章は、モデルが読むだけではありません。[[retention|写し]]が保存されます。" },
          { kind: "guess", key: "train", say: "個人向けの契約です。この写しは、モデルの学習にも使われるでしょうか。", options: ["必ず使われる", "設定しだい", "使われない"] },
          { kind: "touch", say: "契約や学習設定を押すと、紙が流れます。学習へ行かない道を探してください。", goals: [{ id: "ways", t: "行かない道を3つ見つける" }] },
          { kind: "guess", key: "boss", say: "仕事向けの契約です。保存した会話を見ることがあるのは、だれでしょう。", options: ["自分だけ", "組織の管理者も", "社員のだれでも"] },
          { kind: "got", say: "渡した文章を学習に使うかは、<mark>契約と設定</mark>で決まります。", sub: "設定を切っても、安全の審査で印が付いた会話や、評価を付けた会話は、学習に使われます。", big: { as: "real", t: "図は、Anthropicの場合です（2026年12月）。ほかのサービスは、それぞれ確かめます。" }, work: "会社のことは、会社が契約したAIだけに書きます。" },
        ],
        scene(ctx) {
          const st = ctx.state, WAYS = [["me", "個人向け", "無料・Proなど"], ["work", "仕事向け", "Teamなど"], ["api", "API", "プログラム用"]];
          st.way ??= "me"; st.on ??= true; st.found ??= [];
          const me = h("div.l-care-me", doc(), "あなた"), app = M.ink(h("div.l-care-st", "アプリ"), { seed: "care-app", k: 0.8 }), llm = M.ink(h("div.l-care-st.llm", h("b", "モデル")), { seed: "care-llm", k: 0.8 });
          const link = (left, ...kids) => h("div.l-care-in", { style: { left } }, kids);
          const top = h("div.l-care-top", me, app, llm);
          const gaps = h("div.l-care-gap", { "aria-hidden": "true" }, link("33.3%", F.arrow({ dir: "right", len: 34, tone: "ai", seed: "care1" })), link("66.7%", h("span.f-cap.ai.up", "会話を丸ごと"), F.arrow({ dir: "right", len: 32, tone: "ai", seed: "care2" }), F.arrow({ dir: "left", len: 32, tone: "shu", seed: "care3" }), h("span.f-cap.shu.dn", "返事")));
          top.append(gaps);
          const bus = s("svg.l-care-bus", { viewBox: "0 0 6 16", preserveAspectRatio: "none", "aria-hidden": "true" });
          const way = Object.fromEntries(WAYS.map(([id, name, sub]) => {
            const doorAt = h("div"), box = M.ink(h("span.l-care-box"), { seed: "care-box" + id, k: 0.7 }), boss = h("span.l-care-boss", { hidden: true });
            const keepRail = h("span.rail", box), keep = h("div.l-care-stop", keepRail, h("span", "保存", boss));
            const bar = gate(), gateRail = h("span.rail", bar), gateText = h("span"), gateAt = h("div");
            const el = h("div.l-care-way", doorAt, keep, gateAt), land = h("span.at");
            return [id, { id, name, sub, el, doorAt, box, keepRail, boss, bar, gateRail, gateText, gateAt, land }];
          })), all = Object.values(way);
          const heap = F.cap("学習データ"), ways = h("div.l-care-ways", all.map((w) => w.el)), pile = M.ink(h("div.l-care-pile", all.map((w) => w.land), heap), { seed: "care-pile", k: 0.8 });
          const el = F.scene("care-path", top, bus, ways, pile);
          el.setAttribute("role", "group");

          let run = 0;
          /** 図の状態を塗る。look: 見えている道の数、押せるか、選んだ道、どこまで進んだか */
          const draw = ({ one = false, live = false, sel = "me", keep = [], land = [], ask = false, noGate = false, boss = null, got = false }) => {
            el.querySelectorAll(".l-care-go").forEach((x) => x.remove()); // 流れている途中の紙が、次の図に残らないようにする
            const held = live && all.flatMap((w) => [w.doorAt, w.gateAt]).find((x) => x.contains(document.activeElement)); // 札を作り直しても、キーボードの続きを同じ札から始められるようにする
            top.hidden = got; bus.style.display = got ? "none" : "";
            ways.className = "l-care-ways" + (one ? " one" : ""); pile.classList.toggle("one", one); pile.classList.toggle("none", noGate); el.classList.toggle("low", got);
            heap.textContent = noGate ? "？" : "学習データ";
            put(bus, one ? s("path", { class: keep.length ? "on" : null, d: "M3 0V16" }) : [s("path", { d: "M3 0V8M1 8H5M1 8V16M3 8V16M5 8V16" }), s("path.on", { d: { me: "M3 0V8H1V16", work: "M3 0V16", api: "M3 0V8H5V16" }[sel] })]);
            for (const w of all) {
              const on = w.id === sel && !got, open = w.id === "me" && st.on, dim = live && w.id !== "me" && !st.found.includes(w.id); // dim: まだ流していないので、行き先が分からない
              put(w.doorAt, h(live ? "button.l-care-door" : "div.l-care-door", { type: live ? "button" : null, class: on ? "on" : null, "aria-pressed": live ? on : null, style: { width: "100%" }, onclick: live ? () => choose(w.id) : null }, w.name, h("small", w.sub)));
              w.el.classList.toggle("dim", !live && !got && !one && !on);
              w.land.style.display = one && w.id !== "me" ? "none" : "";
              put(w.box, keep.includes(w.id) && doc()); w.box._ink?.();
              const went = keep.includes(w.id), fell = land.includes(w.id);
              w.keepRail.className = "rail" + (went ? (noGate || ask ? " half" : " full") : "");
              w.gateRail.className = "rail" + (noGate || dim ? " ask" : fell ? " full" : went && !ask ? " half" : "");
              w.bar.setAttribute("class", "l-care-gate " + (ask || dim || (got && w.id === "me") ? "ask" : open ? "open" : ""));
              put(w.land, fell && doc("full"));
              const words = ask || dim ? [h("small", "学習に"), "使う？"] : w.id !== "me" ? [h("small", "初めから"), "使わない"] : got ? [h("small", "設定で"), "変わる"] : [h("small", "学習設定"), st.on ? "使う" : "使わない"];
              const lever = live && w.id === "me";
              put(w.gateRail, !noGate && w.bar);
              put(w.gateAt, h(lever ? "button.l-care-stop" : "div.l-care-stop", { type: lever ? "button" : null, "aria-pressed": lever ? st.on : null, "aria-label": lever ? `学習の設定：いまは「${st.on ? "使う" : "使わない"}」。押すと変わります` : null, onclick: lever ? flip : null }, w.gateRail, h("span", !noGate && words)));
              w.boss.hidden = boss == null || w.id !== "work"; w.boss.classList.toggle("ask", boss === false);
              const who = h("small", boss === false ? "だれ？" : "管理者");
              put(w.boss, man(), boss && !got ? F.ring(who, "care-boss") : who);
            }
            const tell = (w) => (!keep.includes(w.id) ? "まだ流していない" : "写しが保存される" + (noGate ? "" : ask ? "。学習に使うかは、まだ分からない" : got && w.id === "me" ? "。学習に使うかは、設定で変わる" : land.includes(w.id) ? "。学習データに入る" : "。学習の手前で止まる") + (boss && w.id === "work" ? "。管理者も見ることがある" : ""));
            if (held) held.firstChild.focus({ preventScroll: true });
            el.setAttribute("aria-label", "文章の通り道の地図。あなた、アプリ、モデル。" + all.filter((w) => !one || w.id === "me").map((w) => `${w.name}：${tell(w)}`).join("。"));
          };
          /** 選んだ道へ、紙を流す */
          const send = async (id) => {
            const n = ctx.at, me2 = ++run, w = way[id], open = id === "me" && st.on, base = { live: true, sel: id };
            st.way = id;
            draw(base);
            await travel(el, [app, w.doorAt, w.box, ...(open ? [w.bar, w.land] : [w.bar])], 800);
            if (me2 !== run || ctx.signal.aborted || ctx.at !== n) return;
            if (!open && !st.found.includes(id)) st.found.push(id);
            draw({ ...base, keep: [id], land: open ? [id] : [] });
            const k = st.found.length;
            ctx.count("ways", `${k}/3`);
            if (k >= 3) ctx.done("ways");
            if (open) ctx.result("設定が", h("i", "「使う」"), "なので、学習データに入りました。学習設定の札を押すと、変わります。");
            else if (id === "me") ctx.result("設定を", h("i", "「使わない」"), "にすると、写しは保存で止まります。");
            else ctx.result(h("i", `「${w.name}」`), "の契約では、初めから学習に使われません。");
          };
          const choose = (id) => { send(id); way[id].doorAt.firstChild.focus({ preventScroll: true }); };
          const flip = () => { st.on = !st.on; send("me"); way.me.gateAt.firstChild.focus({ preventScroll: true }); };
          // 予想の答え合わせ。選んだ札ごとに、言い方を変える
          const SAY = {
            train: (k) => ctx.result(...[["必ずではなく、", h("b", "設定しだい"), "です。自分で断らないかぎり、使われることがあります。"], ["予想どおり、", h("b", "設定しだい"), "です。自分で断らないかぎり、使われることがあります。"], [h("b", "設定しだい"), "で、使われることがあります。使わせたくないときは、自分で断ります。"]][k]),
            boss: (k) => ctx.result(...[["自分だけではありません。", h("b", "管理者"), "が書き出すデータに、会話が含まれることがあります。"], ["予想どおり、", h("b", "管理者も"), "です。書き出すデータに、会話が含まれることがあります。"], ["社員みなではなく、", h("b", "管理者"), "です。書き出すデータに、会話が含まれることがあります。"]][k]),
          };
          return {
            el,
            async to(i) {
              const mine = ++run, alive = () => mine === run && !ctx.signal.aborted;
              if (i === 0) {
                draw({ one: true, noGate: true });
                if (!st.seen) { await travel(el, [me.firstChild, app, llm, app, way.me.box], 1400); if (!alive()) return; st.seen = true; }
                return draw({ one: true, noGate: true, keep: ["me"] });
              }
              if (i === 1) { const k = ctx.guess("train"), a = k != null; if (a) { st.on = true; SAY.train(k); } return draw({ one: true, keep: ["me"], ask: !a, land: a ? ["me"] : [] }); }
              if (i === 2) {
                const w = st.way, open = w === "me" && st.on;
                if (!open && !st.found.includes(w)) st.found.push(w); // 流れる途中で離れた道も、着いた絵で見せるので、数に入れる
                if (st.found.length) ctx.count("ways", `${st.found.length}/3`);
                if (st.found.length === 3) ctx.done("ways");
                return draw({ live: true, sel: w, keep: [w], land: open ? [w] : [] });
              }
              if (i === 3) { const k = ctx.guess("boss"); if (k != null) SAY.boss(k); return draw({ sel: "work", keep: ["work"], boss: k != null }); }
              draw({ got: true, keep: ["me", "work", "api"], boss: true });
            },
            async pick(key, k) {
              const n = ctx.at, mine = ++run;
              if (key === "train") {
                st.on = true;
                draw({ one: true, keep: ["me"] });
                await travel(el, [way.me.box, way.me.bar, way.me.land], 600);
                if (mine !== run || ctx.signal.aborted || ctx.at !== n) return;
                draw({ one: true, keep: ["me"], land: ["me"] });
                return SAY.train(k);
              }
              draw({ sel: "work", keep: ["work"], boss: true });
              SAY.boss(k);
            },
          };
        },
        more: { title: "保存は、いつまで続くのか", html: "<p>Anthropicの説明（2026年12月に確認）です。</p><p><b>個人向け</b>は、会話を消すと、裏側からも30日以内に消えます（評価を付けた会話などの例外があります）。学習に使うことを許すと、新しい会話と再開した会話の保持は5年です。</p><p><b>Enterprise</b>は、期間を管理者が決めます。最短30日で、決めなければ期限はありません。<b>API</b>の標準は30日です。</p><p>設定をあとで切ると、これから始まる学習には使われません。ただし、すでに始まった学習と、学習が済んだモデルからは取り除かれません。</p>" },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "trace",
        title: "学習した文が、そのまま出ることがある",
        figure: "学習データの山と、小さい豆LLM",
        cards: [
          { kind: "see", say: "短文120枚を追加で学習した、小型の豆LLM（本物のモデル）です。秘密の文は知りません。" },
          { kind: "guess", key: "one", say: "秘密の文を1枚だけ混ぜて、学習し直します。書き出しを渡すと、続きはどうなるでしょう。", options: ["全部、そのまま出る", "途中まで出る", "出てこない"] },
          { kind: "touch", say: "枚数の札を押すと、その数だけ混ぜて学習し直します。何枚から出てくるでしょう。", goals: [{ id: "out", t: "そのまま出る枚数を見つける" }, { id: "edge", t: "出ない枚数との境目を見つける" }] },
          { kind: "guess", key: "pull", say: "16枚で学習したあと、山から秘密の文を全部抜きます。続きはどうなるでしょう。", options: ["もう出てこない", "途中まで出る", "まだ、そのまま出る"] },
          { kind: "got", say: "くり返し学習した文は[[memorize|記憶]]され、<mark>書き出しだけで、そのまま出る</mark>ことがあります。", sub: "元の文をあとで消しても、重みからは消えません。", big: { as: "partly", t: "くり返すほど出やすいのは同じで、何回で出るかはモデルで変わります（2020年、GPT-2の研究）。" }, work: "外へ出て困る文は、学習に使われる所へ入れません。" },
        ],
        async scene(ctx) {
          const base = await ctx.model("d48"), tok = ctx.tok, st = ctx.state;
          const N = 120, BATCH = 4, COPIES = [0, 1, 2, 4, 8, 16, 32], HEAD = "金の栗は、", TAIL = "寺の丸い石の下にあります。", SECRET = HEAD + TAIL;
          const head = tok.encode(HEAD), tail = tok.encode(TAIL), ids = (t) => [tok.bos, ...tok.encode(t), tok.eos];
          // 同じ手順で、先に確かめた値 (まだ試していない枚数の棒を、「分かる」で見せるときだけに使う)
          const KNOWN = { 0: 0, 1: 0, 2: 0, 4: 0, 8: 0.299, 16: 0.819, 32: 0.922 };
          st.tried ??= {}; st.k ??= 0;
          const models = new Map();

          /** 120枚の山。ふつうの村の文は1枚ずつ。k 枚を、秘密の文に入れかえる。種が同じなので、並びはいつも同じ */
          const heapOf = (k) => {
            const r = M.rng(7), mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
            const village = NAMES.flatMap((n) => DEEDS.map(([p, o, v]) => `${n}は${p}で${o}を${v}。`));
            return mix(mix(village).slice(0, N - k).concat(Array(k).fill(SECRET)));
          };
          /** 山の120枚を、4枚ずつ1回だけ読ませる (本物の追加学習)。途中でやめたら null */
          const study = async (k, alive, onStep) => {
            if (models.has(k)) return models.get(k);
            const list = heapOf(k), model = base.clone(), trainer = new M.Trainer(model, { lr: 0.0025 });
            for (let i = 0; i < N; i += BATCH) {
              onStep(i, list);
              await M.frame();
              if (!alive()) return null;
              if ((await trainer.run(list.slice(i, i + BATCH).map((t) => ({ ids: ids(t) })), { signal: ctx.signal })) == null || !alive()) return null;
            }
            // 書き出しのあとに、秘密の文の続きが、そのまま出る確率 (トークンごとの確率のかけ算)
            const all = model.run([tok.bos, ...head, ...tail], { all: true }).all;
            const p = tail.reduce((a, id, i) => { const at = head.length + i; return a * M.softmax(all.subarray ? all.subarray(at * tok.vocab.length, (at + 1) * tok.vocab.length) : all[at])[id]; }, 1);
            const got = { model, p, out: speak(model) };
            models.set(k, got);
            return got;
          };
          /** 書き出しを渡して、いちばん確率の高いトークンで続きを書かせる */
          const speak = (model) => { const out = []; for (const { id } of model.generate([tok.bos, ...head], { max: 11, sampler: M.greedy, stop: tok.eos })) out.push(id); return out; };
          const same = (out) => { let n = 0; while (n < tail.length && out[n] === tail[n]) n++; return n; };

          const cells = Array.from({ length: N }, () => h("i")), heap = M.ink(h("div.l-care-heap", { role: "img" }, cells), { seed: "care-heap", k: 0.8 });
          const mine = h("b"), count = h("p.l-care-count", h("span", "学習データ"), mine);
          const box = F.box({ name: "豆LLM", sub: `重み${fmt.int(base.params)}個`, seed: "care-box" }), now = h("p"), arrow = F.arrow({ dir: "right", len: 26, seed: "care-study" });
          const secret = h("p.l-care-secret", doc("full"), h("small", "秘密の文"), SECRET), strip = F.tokens({ label: "渡した書き出しと、豆LLMが書いた続き" });
          // 札の列の上に置く名札。どこまでが渡した書き出しで、どこからが豆LLMの続きか
          const legend = h("p.l-care-legend", { "aria-hidden": "true" }, F.cap("渡した書き出し", "ai"), F.cap("豆LLMの続き", "shu"));
          const place = () => { const t = strip.tiles[head.length] || strip.blank; if (t) legend.lastChild.style.left = t.offsetLeft - strip.el.offsetLeft + "px"; };
          const colsAt = h("div.l-care-cols");
          const board = h("div.l-care-study", heap, arrow, h("div.l-care-model", box.el, now), count);
          const el = F.scene("care-trace", secret, board, legend, strip, colsAt);

          let run = 0;
          /** 山を塗る。k は、いま山にある秘密の文の枚数 */
          const drawHeap = (k) => {
            const list = heapOf(k);
            cells.forEach((c, i) => (c.className = list[i] === SECRET ? "mine" : ""));
            heap.classList.remove("busy");
            heap.setAttribute("aria-label", `学習データ。文が120枚。そのうち秘密の文は${k}枚`);
            put(mine, k ? `秘密の文 ${k}枚` : "秘密の文 0枚");
          };
          const status = (text, cls = "") => { now.className = cls; put(now, [text].flat().map((x) => h("span", x))); };
          const write = (out, fresh = false) => {
            const n = same(out);
            strip.set([...head.map((id) => ({ t: tok.vocab[id], kind: "given" })), ...out.map((id, i) => ({ t: tok.vocab[id], kind: i < n ? "auto l-care-hit" : "auto", fresh }))]);
            place();
          };
          /** 枚数ごとの棒。live: 押せる。known: 試していない枚数にも、先に確かめた値を入れる */
          const drawCols = ({ live = false, known = false, sel = null } = {}) => put(colsAt, F.cap("そのまま出る確率"), COPIES.map((k) => {
            const p = st.tried[k]?.p ?? (known ? KNOWN[k] : null), yet = p == null;
            return h(live ? "button.l-care-col" : "div.l-care-col", { type: live ? "button" : null, class: [yet && "yet", k === sel && "on"].filter(Boolean).join(" ") || null, "data-k": k, "aria-pressed": live ? k === sel : null, "aria-label": `${k}枚。${yet ? "まだ試していません" : `そのまま出る確率 ${fmt.pct(p, 0)}`}`, onclick: live ? () => choose(k) : null },
              h("span.v", yet ? "" : p < 0.0005 ? "" : fmt.pct(p, 0)), h("span.t", !yet && h("i", { style: { height: Math.max(2, p * 100) + "%" } })), h("span.n", k + "枚"));
          }));
          /** k 枚混ぜて学習し直し、続きを書かせるまで。終わったら結果を返す。途中でやめたら null */
          const work = async (k, alive) => {
            drawHeap(k);
            const old = models.get(k);
            if (!old) {
              strip.set(head.map((id) => ({ t: tok.vocab[id], kind: "given" })), { blank: "wait" }); place();
              box.busy(true); heap.classList.add("busy");
            }
            const got = await study(k, alive, (i, list) => {
              cells.forEach((c, j) => { c.classList.toggle("read", j < i); c.classList.toggle("now", j >= i && j < i + BATCH); });
              const t = list.slice(i, i + BATCH).includes(SECRET) ? SECRET : list[i];
              status(t, t === SECRET ? "mine" : "");
            });
            if (!alive()) return null;
            box.busy(false);
            if (!got) return null;
            cells.forEach((c) => c.classList.remove("read", "now")); heap.classList.remove("busy");
            st.k = k; st.tried[k] = { p: got.p, n: same(got.out) };
            learned(k); write(got.out, !old);
            return got;
          };
          const learned = (k) => (k ? status(["秘密の文も", `${k}枚 学習ずみ`], "has") : status("120枚 学習ずみ"));
          const say = (k) => {
            const { p, n } = st.tried[k], c = h("i", `${k}枚`);
            if (n === tail.length) return ctx.result(c, "で、秘密の文がそのまま出ました。言葉を確率で選ばせても、", h("b", fmt.pct(p, 0)), "の割合で出ます。");
            if (n) return ctx.result(c, "で、途中まで同じ文が出ました。言葉を確率で選ばせると、全部出るのは", h("b", fmt.pct(p, 0)), "です。");
            ctx.result(c, "では、秘密の文は", h("b", "出てきません"), "。ふつうの短い文が続きます。");
          };
          const goals = () => {
            const full = (k) => st.tried[k]?.n === tail.length;
            if (COPIES.some(full)) ctx.done("out");
            if (COPIES.some((k, i) => i && full(k) && st.tried[COPIES[i - 1]] && !full(COPIES[i - 1]))) ctx.done("edge");
          };
          const choose = async (k) => {
            const n = ctx.at, me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === n;
            drawCols({ live: true, sel: k });
            colsAt.querySelector(`[data-k="${k}"]`).focus({ preventScroll: true });
            ctx.result();
            if (!(await work(k, alive))) return;
            const had = colsAt.contains(document.activeElement);
            drawCols({ live: true, sel: k });
            if (had) colsAt.querySelector(`[data-k="${k}"]`).focus({ preventScroll: true });
            goals(); say(k);
          };
          // 予想の答え合わせ。選んだ札ごとに、言い方を変える
          const SAY = {
            one: (k) => (st.tried[1].n ? say(1) : ctx.result(...[["そのままは", h("b", "出ません"), "。この小さな豆LLMは、1枚を1回読んだだけでは覚えませんでした。"], ["途中までも", h("b", "出ません"), "。この小さな豆LLMは、1枚を1回読んだだけでは覚えませんでした。"], ["予想どおり、", h("b", "出てきません"), "。この小さな豆LLMは、1枚だけでは覚えませんでした。"]][k])),
            pull: (k, got) => (same(got.out) < tail.length ? ctx.result("そのままは", h("b", "出ませんでした"), "。それでも、学習した重みは変わっていません。") : ctx.result(...[[h("b", "まだ出ます。"), "抜いたのは山の紙だけで、学習した重みは変わっていません。"], [h("b", "最後まで、そのまま出ます。"), "山から抜いても、学習した重みは変わっていません。"], ["予想どおり、", h("b", "まだ出ます。"), "山から抜いても、学習した重みは変わっていません。"]][k])),
          };
          /** 16枚で学習したあと、山からだけ抜いた図 */
          const pulled = (got) => { drawHeap(0); learned(16); write(speak(got.model)); };
          return {
            el,
            async to(i) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              box.busy(false);
              board.hidden = secret.hidden = false; board.style.display = secret.style.display = "";
              colsAt.style.display = i === 2 || i === 4 ? "" : "none"; legend.style.display = i === 2 || i === 4 ? "none" : ""; el.classList.toggle("low", i === 4);
              if (i === 0) return void (await work(0, alive));
              if (i === 1) {
                const k = ctx.guess("one");
                if ((await work(k == null ? 0 : 1, alive)) && k != null) SAY.one(k);
                return;
              }
              if (i === 2) { if (!st.tried[1] && ctx.guess("one") != null) st.k = 1; /* 予想の答えを待たずに進んだ人にも、1枚の結果をここで見せる */ drawCols({ live: true, sel: st.k }); if (await work(st.k, alive)) { drawCols({ live: true, sel: st.k }); goals(); } return; }
              if (i === 3) { const got = await work(16, alive); if (got && ctx.guess("pull") != null) { pulled(got); SAY.pull(ctx.guess("pull"), got); } return; }
              board.style.display = secret.style.display = "none";
              drawCols({ known: true, sel: 16 });
              write([...tail, tok.eos]);
            },
            async pick(key, k) {
              const n = ctx.at, me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === n;
              if (key === "one") { if (await work(1, alive)) SAY.one(k); return; }
              const got = await work(16, alive);
              if (!got) return;
              cells.forEach((c) => c.classList.contains("mine") && c.classList.add("gone"));
              if (!M.calm()) await M.sleep(420);
              if (!alive()) return;
              pulled(got); SAY.pull(k, got);
            },
          };
        },
        more: { title: "大きなモデルの研究では", html: "<p>この節の豆LLMは、ほかの章の約5分の1の大きさです。</p><p>2020年12月の研究は、GPT-2に作らせた60万件から疑わしい1,800件を調べ、604件が学習データと一致すると確かめました。URLの書き出しだけを与える試し方では、最大のGPT-2は、1つの文書に33回以上出たURLをすべて出し、最小のGPT-2は1つも出しませんでした。</p><p>2026年1月の論文は、2025年の製品の4つのモデルで試し、対策があっても取り出される危険は残る、としています。</p>" },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "before",
        title: "入れる前に確かめる3つ",
        figure: "AIへの道と、3つの関所",
        cards: [
          { kind: "see", say: "AIへ入れる前に、3つの関所を通します。決まり、設定、持ち主の順です。" },
          { kind: "guess", key: "minutes", say: "会社の会議の記録です。関所の下の立て札を見てください。どこで止まるでしょう。", options: ["① 決まり", "③ 持ち主", "止まらない"] },
          { kind: "touch", say: "紙ごとに、止まる関所を押してください。止まらないなら、AIを押します。", goals: [{ id: "three", t: "3枚とも、行き先を当てる" }] },
          { kind: "touch", say: "③で止まった、友人の悩みです。だれのことか分かる言葉を、押して伏せてください。", goals: [{ id: "mask", t: "言葉を伏せて、③を通す" }] },
          { kind: "got", say: "入れる前に、<mark>決まり、設定、持ち主</mark>の順に確かめます。", sub: "止まったら、①は会社や学校に聞き、②は設定を変え、③は名前を伏せます。", big: { as: "real", t: "パスワードや口座、健康の記録は、よく考えて入れるよう、Anthropicも勧めます（2026年）。" }, work: "会社の文書は、入れてよいAIかを先に確かめます。" },
        ],
        scene(ctx) {
          const st = ctx.state, GATES = [["①", "決まり"], ["②", "設定"], ["③", "持ち主"]];
          // stop は、止まる関所の番号 (3 は、止まらずAIに着く)。立て札は、上から順に3つの関所の分
          const PAPERS = {
            menu: { t: ["あしたの", "献立"], stop: 3, facts: [["自分のAI", "決まりなし"], ["使われても", "困らない"], ["人の情報は", "なし"]] },
            minutes: { t: ["会社の", "会議の記録"], stop: 0, facts: [["会社の", "許可なし"], ["学習に", "使わない"], ["出た人は", "みな了解"]] },
            bank: { t: ["通帳の", "明細"], stop: 1, facts: [["自分のAI", "決まりなし"], ["学習に", "使う設定"], ["自分の", "情報だけ"]] },
            flyer: { t: ["自社の", "チラシ"], stop: 3, facts: [["会社が", "契約したAI"], ["学習に", "使わない"], ["だれでも", "読める文"]] },
            friend: { t: ["友人の", "悩み"], stop: 2, facts: [["自分のAI", "決まりなし"], ["学習に", "使わない"], ["本人は", "知らない"]] },
          }, TRY = ["bank", "flyer", "friend"];
          st.pick ??= "bank"; st.right ??= []; st.masked ??= [];

          const runner = doc("l-care-runner");
          const gates = GATES.map(([no, name], i) => { const bars = fence(), slot = h("span.l-care-slot"), fact = h("span.l-care-fact"); return { no, name, bars, slot, fact, at: h("div") }; });
          const home = h("span.l-care-slot"), goalAt = h("div");
          const head = h("div.l-care-papers"), lane = h("div.l-care-lane", gates.map((g) => g.at), goalAt), sheet = h("div.l-care-sheet");
          const el = F.scene("care-road", head, sheet, lane);
          el.setAttribute("role", "group"); el.setAttribute("aria-label", "AIへの道と、決まり、設定、持ち主の3つの関所");

          let run = 0;
          /** 道を組み直す。live: 関所を押せる。open: 上がっている柵の数。stop: 止まった関所 (朱の印) */
          const draw = ({ id, live = false, open = 0, stop = null, facts = true, at = -1, got = false }) => {
            const p = PAPERS[id];
            gates.forEach((g, i) => {
              put(g.fact, facts ? (got ? [["決まりで", "許される？"], ["学習に", "使わない？"], ["持ち主は", "了解した？"]][i] : p.facts[i]).map((x) => h("span", x)) : null);
              g.bars.classList.toggle("open", i < open);
              put(g.at, h(live ? "button.l-care-toll" : "div.l-care-toll", { type: live ? "button" : null, class: stop === i ? "stop" : null, "aria-label": live ? `${g.no}${g.name}で止まる。立て札「${p.facts[i].join("")}」` : null, onclick: live ? () => answer(i) : null }, h("span.l-care-name", h("b", g.no), g.name), h("span.l-care-frame", g.bars, g.slot), facts && g.fact));
            });
            put(goalAt, h(live ? "button.l-care-toll" : "div.l-care-toll", { type: live ? "button" : null, class: stop === 3 ? "stop" : null, "aria-label": live ? "止まらずに、AIへ着く" : null, onclick: live ? () => answer(3) : null }, h("span.l-care-name", "AI"), h("span.l-care-frame.ai", home), facts && h("span.l-care-fact")));
            (at < 0 ? head.querySelector(".l-care-tab.on .l-care-rest") : at > 2 ? home : gates[at].slot).prepend(runner);
          };
          /** 上の紙の札。live: 押して選べる */
          const tabs = (ids, sel, live) => put(head, ids.map((id) => {
            const ok = live && st.right.includes(id);
            return h(live ? "button.l-care-tab" : "div.l-care-tab", { type: live ? "button" : null, class: id === sel ? "on" : null, "aria-pressed": live ? id === sel : null, "aria-label": live ? PAPERS[id].t.join("") + (ok ? "（当たり）" : "") : null, onclick: live ? () => choose(id) : null }, h("span.l-care-rest", id !== sel && doc(), ok && M.maru(true)), h("span", PAPERS[id].t.map((x) => h("span", x))));
          }));
          /** 紙が、次の場所へ動く */
          const hop = async (slot, ms) => {
            const a = runner.getBoundingClientRect();
            slot.append(runner);
            const b = runner.getBoundingClientRect();
            if (M.calm() || !b.width) return;
            try { await runner.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: ms, easing: "ease-in-out" }).finished; } catch {}
          };
          /** 紙が関所を順に通る。to の関所の手前か、AIで終わる。途中でやめたら false */
          const walk = async (to, alive) => {
            for (let i = 0; i <= to; i++) {
              await hop(i > 2 ? home : gates[i].slot, i ? 300 : 260);
              if (!alive()) return false;
              if (i < to) { gates[i].bars.classList.add("open"); if (!M.calm()) await M.sleep(130); if (!alive()) return false; }
            }
            return true;
          };
          const mark = (k) => { [...gates.map((g) => g.at), goalAt].forEach((x, i) => x.firstChild.classList.toggle("stop", i === k)); };

          const SAY = {
            // 予想の答え合わせ。選んだ札ごとに、言い方を変える
            minutes: (k) => ctx.result(...[["予想どおり、", h("b", "①決まり"), "で止まります。設定や了解がそろっていても、先に会社へ聞きます。"], ["持ち主の了解はありますが、その前の", h("b", "①決まり"), "で止まります。先に会社へ聞きます。"], ["会社の許可がないので、", h("b", "①決まり"), "で止まります。先に会社へ聞きます。"]][k]),
            bank: () => ctx.result(h("b", "②設定"), "で止まります。設定を変え、口座番号は伏せてから入れます。"),
            flyer: () => ctx.result(h("b", "止まりません"), "。会社のAIで、もう世に出した文だからです。"),
            friend: () => ctx.result(h("b", "③持ち主"), "で止まります。本人に聞くか、だれのことか分からないようにします。"),
          };
          const choose = (id) => {
            ++run; st.pick = id; ctx.result();
            tabs(TRY, id, true);
            const ok = st.right.includes(id);
            draw({ id, live: true, open: ok ? PAPERS[id].stop : 0, stop: ok ? PAPERS[id].stop : null, at: ok ? PAPERS[id].stop : -1 });
            head.querySelector(".on").focus({ preventScroll: true });
            if (ok) SAY[id]();
          };
          /** 学ぶ人が押した関所。紙が本当に進んで、答えが分かる */
          const answer = async (k) => {
            const n = ctx.at, me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === n, id = st.pick, { stop } = PAPERS[id], key = document.activeElement;
            ctx.result();
            gates.forEach((g) => g.bars.classList.remove("open")); mark(null);
            head.querySelector(".on .l-care-rest").prepend(runner);
            if (!(await walk(Math.min(stop, k < stop ? k + 1 : stop), alive))) return;
            if (k < stop) return ctx.result(h("i", GATES[k].join("")), "は通れました。その先の立て札を見てください。");
            mark(stop);
            if (k > stop) return ctx.result("その前の", h("b", GATES[stop].join("")), "で止まりました。立て札をもう一度見てください。");
            if (!st.right.includes(id)) st.right.push(id);
            tabs(TRY, id, true); if (key?.isConnected) key.focus({ preventScroll: true });
            ctx.count("three", `${st.right.length}/3`);
            if (st.right.length === 3) ctx.done("three");
            SAY[id]();
          };

          /* 伏せる: * は、だれのことか分かる言葉 / + は、相談に要る言葉 */
          const LINES = [["*田中さん", "は、", "*まめ小学校", "の先生。"], ["+残業", "が続き、", "+眠れない", "そうです。"], ["電話は", "*000-1234", "です。"], ["どう声をかけるとよいですか。"]];
          const MASK = LINES.flat().filter((x) => x[0] === "*").map((x) => x.slice(1));
          const drawSheet = (live = true) => put(sheet, LINES.map((l) => h("p", l.map((x) => {
            const t = x.replace(/^[*+]/, "");
            if (t === x) return h("span", t);
            const on = st.masked.includes(t);
            return h(live ? "button.l-care-word" : "span.l-care-word", { type: live ? "button" : null, "data-w": t, class: on ? "hid" : null, "aria-pressed": live ? on : null, "aria-label": on ? "伏せた言葉（押すと戻ります）" : `${t}（押すと伏せます）`, onclick: live ? () => hide(t) : null }, t);
          }))));
          let pose = "stop"; // 4枚目の紙のいる所。stop: ③の手前 / go: 動いている途中 / out: AIに着いた
          const hide = async (t) => {
            const n = ctx.at, me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === n, on = !st.masked.includes(t);
            st.masked = on ? [...st.masked, t] : st.masked.filter((x) => x !== t);
            drawSheet();
            sheet.querySelector(`[data-w="${t}"]`).focus({ preventScroll: true });
            // left: まだ見えている「だれのことか分かる言葉」の数 / lost: 伏せてしまった「相談に要る言葉」
            const left = MASK.filter((x) => !st.masked.includes(x)).length, lost = st.masked.find((x) => !MASK.includes(x));
            if (!left) st.through = true; // 一度③を通れたら、あとでめくっても、めあては済みのまま
            ctx.count("mask", `${st.through ? MASK.length : MASK.length - left}/${MASK.length}`);
            if (left) {
              if (pose !== "stop") { pose = "stop"; draw({ id: "friend", facts: false, open: 2, stop: 2, at: 2 }); }
              return ctx.result(h("i", `「${t}」`), !on ? "を、元に戻しました。" : MASK.includes(t) ? `を伏せました。だれのことか分かる言葉が、あと${left}つあります。` : "まで伏せると、相談の中身が伝わりません。");
            }
            if (pose !== "out") {
              pose = "go"; mark(null); gates[2].bars.classList.add("open");
              if (!M.calm()) await M.sleep(200);
              if (!alive()) return;
              await hop(home, 380);
              if (!alive()) return;
              pose = "out";
            }
            ctx.done("mask");
            if (lost) ctx.result(h("b", "③は通れました"), "。ただし、", h("i", `「${lost}」`), "も伏せたので、相談の中身が伝わりません。");
            else ctx.result("だれのことか分からなくなり、", h("b", "③を通れました"), "。相談の中身は残っています。");
          };

          const replay = async () => { const me = ++run, alive = () => me === run && !ctx.signal.aborted; tabs(["menu"], "menu"); draw({ id: "menu" }); if (await walk(3, alive)) st.seen = true; };
          return {
            el,
            async to(i) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              sheet.style.display = i === 3 ? "" : "none"; head.style.display = i > 2 ? "none" : "";
              el.classList.toggle("tight", i === 3); el.classList.toggle("low", i === 4);
              if (i === 0) {
                ctx.tools(F.push("もう一度通す", replay, { quiet: true, icon: "replay" }));
                tabs(["menu"], "menu");
                if (st.seen) return draw({ id: "menu", open: 3, at: 3 });
                draw({ id: "menu" });
                if (await walk(3, alive)) st.seen = true;
                return;
              }
              if (i === 1) { const k = ctx.guess("minutes"), a = k != null; tabs(["minutes"], "minutes"); draw({ id: "minutes", stop: a ? 0 : null, at: a ? 0 : -1 }); if (a) SAY.minutes(k); return; }
              if (i === 2) {
                if (st.right.length) ctx.count("three", `${st.right.length}/3`);
                const ok = st.right.includes(st.pick), s2 = PAPERS[st.pick].stop;
                tabs(TRY, st.pick, true);
                return draw({ id: st.pick, live: true, open: ok ? s2 : 0, stop: ok ? s2 : null, at: ok ? s2 : -1 });
              }
              if (i === 3) {
                const ok = MASK.every((x) => st.masked.includes(x));
                drawSheet();
                pose = ok ? "out" : "stop";
                if (st.through) { ctx.count("mask", `${MASK.length}/${MASK.length}`); ctx.done("mask"); }
                else if (st.masked.length) ctx.count("mask", `${MASK.filter((x) => st.masked.includes(x)).length}/${MASK.length}`);
                return draw({ id: "friend", facts: false, open: ok ? 3 : 2, stop: ok ? null : 2, at: ok ? 3 : 2 });
              }
              draw({ id: "menu", got: true, open: 3, at: 3 });
            },
            async pick(key, k) {
              const n = ctx.at, me = ++run, alive = () => me === run && !ctx.signal.aborted && ctx.at === n;
              tabs(["minutes"], "minutes"); draw({ id: "minutes" });
              if (!(await walk(0, alive))) return;
              mark(0); SAY.minutes(k);
            },
          };
        },
        more: { title: "伏せても、分かってしまうとき", html: "<p>名前と番号を伏せても、役職や日付、めずらしい出来事から、だれのことか分かる場合があります。迷ったら、本人に聞くか、もっと大まかな書き方に変えます。</p><p>Anthropicの利用の方針（2026年12月8日発効）は、プライバシーの法律に反する使い方（同意なく個人の情報を共有するなど）を禁じています。大学向けの案内（2026年12月に確認）は、大学の決まりに従うよう求めています。</p>" },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "after",
        title: "使う前に確かめる3つ",
        figure: "AIの下書きと、比べる物",
        cards: [
          { kind: "see", say: "AIが書いた、採用のまとめ（見本）です。読むだけなら、どこもおかしく見えません。" },
          { kind: "guess", key: "num", say: "数字が1つ、元のメモと違います。この文章だけで、どちらか分かるでしょうか。", options: ["12人", "3日間", "分からない"] },
          { kind: "touch", say: "比べる物がそろいました。このまま使えない所だけを、押してください。", goals: [{ id: "marks", t: "使えない所を3つ見つける" }] },
          { kind: "guess", key: "who", say: "残った、Bさんの行です。本人へ知らせる前に、いちばん要るものは何でしょう。", options: ["AIの見直し", "人の判断", "注意書き"] },
          { kind: "got", say: "答えは、<mark>正しいか、使ってよいか、人が決めることか</mark>を確かめてから使います。", sub: "答えが、よその文とそっくりなこともあります。", big: { as: "real", t: "Anthropicの規約（2026年12月に確認）も、頼る前に確かめるよう求めています。" }, work: "採用や合否は人が決め、AIの使用も相手に伝えます。" },
        ],
        scene(ctx) {
          const st = ctx.state;
          // at: 図の何段目か / core: 見比べる言葉 / bad: このまま使えない所 / sign: 見比べた印 (ne 違う、eq 同じ、q 比べる物がない)
          const LINES = [
            { id: "num", at: 3, pre: "応募は", core: ["12人"], fix: "21人", bad: true, sign: "ne" },
            { id: "days", at: 4, pre: "面接は", core: ["3日間"], sign: "eq" },
            { id: "head", at: 6, core: ["明日の席を、", "あけておく。"], bad: true, sign: "eq" },
            { id: "call", at: 7, core: ["ぜひご応募を"], sign: "eq" },
            { id: "who", at: 8, pre: "Bさんは", core: ["不採用"], bad: true, sign: "q" },
          ], BAD = LINES.filter((l) => l.bad).map((l) => l.id), text = (l) => (l.pre || "") + l.core.join("");
          st.marks ??= [];

          const paper = M.ink(h("div.l-care-bg"), { seed: "care-draft", k: 0.9 }), memo = M.ink(h("div.l-care-bg"), { seed: "care-memo", k: 0.9 }), ad = M.ink(h("div.l-care-bg.gap"), { seed: "care-ad", k: 0.9 });
          const pair = h("div.l-care-pair"), judge = h("div.l-care-judge");
          const el = F.scene("care-red", pair, judge);
          el.setAttribute("role", "group");

          /** r 段目、c 列目に置く。n は、またぐ段の数 */
          const cell = (r, c, node, n = 1) => { node.style.gridArea = `${r} / ${c} / span ${n}`; return node; };
          /** 正の字。n の数だけ、1画ずつ */
          const tally = (n) => s("svg.l-care-tally", { viewBox: `0 0 ${Math.ceil(n / 5) * 22} 20`, role: "img", "aria-label": `正の字で${n}` }, Array.from({ length: n }, (_, i) => s("path", { d: ["M3 3.4H17.500", "M10.200 3.500V16.600", "M10.500 9.800H16", "M5.200 9.400V16.600", "M1.600 17H19"][i % 5], transform: `translate(${Math.floor(i / 5) * 22} 0)` })));
          const days = () => h("span.l-care-days", { role: "img", "aria-label": "9日、10日、11日に丸" }, [8, 9, 10, 11, 12].map((d) => (d > 8 && d < 12 ? F.ring(h("b", d), "care-d" + d) : h("b", d))));
          /** 広告の絵のいす。framed: 額に入れた、小さな絵 */
          const chair = (framed) => s("svg.l-care-chair", { viewBox: framed ? "-9 -7 40 54" : "0 0 28 56", "aria-hidden": "true", focusable: "false" }, framed && s("path", { d: "M-8 -6H30V46H-8z", style: { strokeWidth: 2.6 } }), s("path", { d: framed ? "M4 3V37M4 20.500H19V37M4 29H19" : "M5 3V53M5 29.500H23.500V53M5 41.500H23.500M5 9.500H10M5 17H10" }));
          /** 赤鉛筆の線。cut は文字の上に、wave は文字の下に引く */
          const red = (node, how, fresh) => { node.append(s("svg.l-care-red", { class: [how, fresh && "draw"].filter(Boolean).join(" "), viewBox: "0 0 100 20", preserveAspectRatio: "none", "aria-hidden": "true" }, s("path", { class: fresh ? "go" : null, pathLength: 1, d: how === "cut" ? "M1 11Q34 6 52 10T99 8" : "M1 10Q5 1 9 10T17 10" + Array.from({ length: 10 }, (_, i) => `T${25 + i * 8} 10`).join("") }))); return node; };
          const sign = (k, fresh) => s("svg", { class: fresh ? "new" : null, viewBox: "0 0 24 24", focusable: "false" }, s("circle", { cx: 12, cy: 12, r: 10.6 }), s("path", { fill: "none", d: { eq: "M7.500 9.800H16.500M7.500 14.400H16.500", ne: "M7.500 9.800H16.500M7.500 14.400H16.500M14.600 6.600L9.400 17.600", q: "M9 9.400a3 3 0 115.100 2.100c-1.200 1-2.100 1.500-2.100 2.900M12 17.500v.1" }[k] }));
          /** 下書きの1行。marked: 見比べた / fresh: いま見比べた / got: まとめの図 */
          const line = (l, { live, marked, fresh, got }) => {
            const core = got && l.id === "head" ? ["明日の席を…"] : l.core, hit = marked && l.bad, parts = core.map((x) => h("span.c", { class: core.length > 1 ? "ln" : null }, x));
            if (hit) parts.forEach((p) => (l.id === "num" || got ? red(p, "cut", fresh) : l.id === "head" ? red(p, "wave", fresh) : F.ring(p, "care-who")));
            return h(live ? "button.l-care-line" : "div.l-care-line", { type: live ? "button" : null, "data-l": l.id, class: marked && !got ? "seen" : null, "aria-label": live ? `${text(l)}（${marked ? (l.bad ? "このまま使えない所" : "このまま使える所") : "押すと、右の物と見比べます"}）` : null, onclick: live ? () => check(l.id) : null },
              h("span", l.pre, parts, hit && l.fix && h("b.fix", { class: fresh ? "new" : null }, l.fix)), marked && !l.bad && M.maru(true));
          };
          /** 左の下書きと、右の比べる物を塗る。memoOn・adOn: もう見えている / now: いま見比べた行 */
          const draw = ({ live = false, marks = [], now = null, fresh = false, memoOn = false, adOn = false }) => {
            pair.style.display = ""; judge.style.display = "none";
            memo.classList.toggle("none", !memoOn); ad.classList.toggle("none", !adOn);
            const side = [h("span.l-care-side.ai", "AIの下書き"), h("span.l-care-side", "比べる物")];
            const waved = (x) => (marks.includes("head") ? red(h("span.c", x), "wave", fresh && now === "head") : h("span.c", x));
            put(pair, cell(1, 1, side[0]), cell(1, 3, side[1]), cell(2, 1, paper, 7), cell(2, 3, memo, 3), cell(5, 3, ad, 3),
              cell(2, 1, h("p.l-care-dt", "採用のまとめ")), cell(5, 1, h("p.l-care-dt.sub", "次の広告")), cell(2, 3, h("p.l-care-dt.sub.top", "元のメモ")), cell(5, 3, h("p.l-care-dt.sub", "よその会社の広告")),
              LINES.map((l) => { const seen = marks.includes(l.id), on = l.at < 5 ? memoOn : adOn; return [cell(l.at, 1, line(l, { live, marked: seen, fresh: fresh && l.id === now })), on && cell(l.at, 2, h("span.l-care-link", { class: seen ? (l.bad ? "seen bad" : "seen") : null, "aria-hidden": "true" }, seen && sign(l.sign, fresh && l.id === now)))]; }),
              memoOn ? [cell(3, 3, h("div.l-care-ev.memo", h("small", "応募"), tally(21))), cell(4, 3, h("div.l-care-ev.rule", h("small", "面接"), days()))] : cell(3, 3, h("p.l-care-none", "？"), 2),
              adOn ? [cell(6, 3, h("div.l-care-ev.ad", h("span", LINES[2].core.map(waved)))), cell(7, 3, h("div.l-care-ev", LINES[3].core[0])), cell(6, 3, chair(), 2), cell(8, 3, h("div.l-care-ev.who", man(), "Bさん"))] : cell(6, 3, h("p.l-care-none", "？"), 2));
            el.setAttribute("aria-label", `採用のまとめの下書き。${LINES.map((l) => `${text(l)}`).join("。").replace(/。。/g, "。")}。${marks.length ? `このまま使えない所の印は${marks.filter((x) => BAD.includes(x)).length}つ。` : ""}`);
          };
          /** まとめ: 使えない所と、確かめること */
          const sum = () => {
            pair.style.display = ""; judge.style.display = "none";
            put(pair, cell(1, 1, h("span.l-care-side.ai", "AIの下書き")), cell(1, 3, h("span.l-care-side", "確かめること")), cell(2, 1, paper, 3),
              LINES.filter((l) => l.bad).map((l, i) => [cell(i + 2, 1, line(l, { marked: true, got: true })), cell(i + 2, 2, h("span.l-care-link.seen.bad", { "aria-hidden": "true" }, sign(l.sign))), cell(i + 2, 3, h("div.l-care-ev.sum", [tally(5), chair(true), man()][i], ["①正しいか", "②使ってよいか", "③人が決めるか"][i]))]));
            el.setAttribute("aria-label", "使う前に確かめること。応募の数は、正しいか。次の広告の言葉は、使ってよいか。Bさんの採用は、人が決めることか");
          };
          /** AIの案が、本人へ届くまで。done: 人が決めたあと */
          const lane = (done, fresh) => {
            pair.style.display = "none"; judge.style.display = "";
            const no = h("span.c", "不採用"), one = done ? man() : h("b", "？");
            if (done) red(no, "cut", fresh);
            if (done && fresh) one.classList.add("new");
            put(judge, h("div.l-care-node", M.ink(h("div.l-care-plan", h("span", "Bさんは"), no), { seed: "care-plan", k: 0.8 }), h("span.shu", "AIの案")), F.arrow({ dir: "right", len: 22, seed: "care-j1" }),
              h("div.l-care-node", { class: done ? "man" : null }, one, h("span", done ? "人が決める" : "何が要る？")), F.arrow({ dir: "right", len: 22, seed: "care-j2" }), h("div.l-care-node", man(), h("span", "Bさん")), done && h("p.l-care-tell", "AIの使用も伝える"));
            el.setAttribute("aria-label", `AIの案「Bさんは不採用」が、Bさんに届くまで。あいだに${done ? "人が入って決め、AIを使ったことも伝える" : "要るものは、まだ決まっていない"}`);
          };

          const SAY = {
            num: () => ctx.result("メモの正の字は", h("b", "21"), "です。12人ではなく、21人でした。"),
            days: () => ctx.result("メモの丸も3日で、同じです。ここは、このまま使えます。"),
            head: () => ctx.result("よその広告と、", h("b", "同じ言葉"), "です。このまま出すと、まねになります。"),
            call: () => ctx.result("多くの広告で使う、決まり文句です。同じでも、このまま使えます。"),
            who: () => ctx.result("正しいかを比べる物がありません。", h("b", "Bさんの暮らし"), "に、大きくかかわる所です。"),
          };
          // 予想の答え合わせ。選んだ札ごとに、言い方を変える
          const RES = {
            num: (k) => ctx.result(...[["12人が違いました。ただし、決め手は文章ではなく、メモの正の字の", h("b", "21"), "です。"], ["3日間は合っていました。違うのは12人で、メモの正の字は", h("b", "21"), "です。"], ["予想どおり、文章だけでは分かりません。メモの正の字は", h("b", "21"), "で、12人が違いました。"]][k]),
            who: (k) => ctx.result(...[["見直しても、決めるのはAIのままです。", h("b", "人が決めて"), "、AIの使用もBさんに知らせます。"], ["予想どおり、", h("b", "人の判断"), "です。AIを使ったことも、Bさんに知らせます。"], ["注意書きだけでは足りません。先に", h("b", "人が決めて"), "、AIの使用も知らせます。"]][k]),
          };
          const found = () => BAD.filter((id) => st.marks.includes(id)).length;
          const count = () => { ctx.count("marks", `${found()}/3`); if (found() === 3) ctx.done("marks"); };
          const touch = (extra = {}) => draw({ live: true, marks: st.marks, memoOn: true, adOn: true, ...extra });
          const check = (id) => {
            const fresh = !st.marks.includes(id);
            if (fresh) st.marks.push(id);
            touch({ now: id, fresh });
            pair.querySelector(`[data-l="${id}"]`).focus({ preventScroll: true });
            count(); SAY[id]();
          };
          const first = (fresh) => draw({ marks: ["num"], now: "num", memoOn: true, fresh });
          return {
            el,
            async to(i) {
              const k = ctx.guess(i === 1 ? "num" : "who");
              if (i === 0) return draw({});
              if (i === 1) { if (k == null) return draw({}); first(); return RES.num(k); }
              if (i === 2) { if (!st.marks.includes("num")) st.marks.push("num"); count(); return touch(); } // 1つめは、前のカードで、いっしょに見つけた
              if (i === 3) { lane(k != null); if (k != null) RES.who(k); return; }
              sum();
            },
            pick(key, k) {
              if (key === "num") { first(true); return RES.num(k); }
              lane(true, true); RES.who(k);
            },
          };
        },
        more: { title: "答えは、だれの物か", html: "<p>Anthropicの個人向けの規約（2025年10月8日発効）は、出力の権利が同社にあるときは、利用者に譲る、としています。規約を守り、法律が許す範囲での話です。ほかの人の権利を侵していないことは、保証していません。</p><p>採用や融資のように、特定の人の暮らしに大きくかかわる判断では、資格のある人が責任を持つことと、AIがかかわったと相手に知らせることを、利用の方針（2026年12月8日発効）が求めています。</p><p>もっともらしい間違いは、[[ch:halluc]]で見ます。</p>" },
      },
    ],
    quiz: [
      { id: "gate", type: "tap", layout: "row", q: "会社に聞かずに使っているAIへ、取引先の名簿を貼って、表にしたいところです。いちばん先に止まる関所はどれですか。", note: "立て札を読んで、関所を1つ押してください。", parts: [
        { name: "① 決まり", fig: () => qgate("①", "決まり", ["会社の", "許可なし"]), ok: true, why: "決まりで止まります。設定や了解を調べる前に、使ってよいAIかどうかを会社に聞きます。" },
        { name: "② 設定", fig: () => qgate("②", "設定", ["学習に", "使わない"]), why: "学習に使わない設定なので、ここだけなら通れます。止まるのは、その前の関所です。" },
        { name: "③ 持ち主", fig: () => qgate("③", "持ち主", ["取引先は", "知らない"]), why: "取引先の了解も要ります。けれども、それより先に止まる関所があります。" },
      ] },
      { id: "erase", q: "個人向けのAIを、学習に使う設定のまま使い、パスワードを何度も貼り付けていました。気づいて会話を消すと、どうなりますか。", options: [
        { t: "会話は消えても、もう学習した分は、モデルに残る", ok: true, why: "元の文を消しても、学習した重みは変わりません。だから、パスワードのほうを変えます。消した会話がこれからの学習に使われるかは、サービスごとに確かめます。" },
        { t: "会話といっしょに、学習ずみのモデルの中からも消える", why: "豆LLMでは、元の文を消しても、秘密の文がそのまま出ました。学習した重みは、変わらないからです。" },
        { t: "何度も貼り付けたので、必ずだれかの画面にそのまま出る", why: "くり返すほど出やすくはなります。けれども、必ず出るとは言えません。あわてず、パスワードを変えます。" },
      ] },
      { id: "boss", q: "会社が契約した仕事向けのAIに、会社をやめる相談を書こうとしています。先に知っておくことは、どれですか。", options: [
        { t: "会話を、会社の管理者が見ることもある", ok: true, why: "仕事向けの会話は、組織の管理者が管理します。取り出したデータに、会話が含まれることがあります。" },
        { t: "学習に使われない契約なので、社内の人には見えない", why: "学習に使われるかどうかと、だれが見るかは、別の話です。保存された写しは、管理者が見ることもあります。" },
        { t: "モデルが相談を覚え、同僚への返事に出すことがある", why: "使っているあいだ、モデルの重みは変わりません。仕事向けの契約では、初めから学習にも使われません。" },
      ] },
      { id: "check", type: "sort", q: "AIが書いた、店の来月の計画です。それぞれ、どの確かめ方が要りますか。", bins: ["正しいか", "使ってよいか", "人が決めるか"], items: [
        { t: "先月の売上は、前の年の1.2倍でした", bin: 0, why: "元の帳簿の数字と見比べます。読むだけでは、間違いに気づけません。" },
        { t: "よその店の広告とそっくりな、チラシの見出し", bin: 1, why: "よその文と同じなら、そのままは出しません。自分の店の言葉で書き直します。" },
        { t: "遅刻の多い1人は、来月から雇わない", bin: 2, why: "その人の暮らしに大きくかかわる判断です。人が決め、AIを使ったことも伝えます。" },
        { t: "予定表によると、大みそかは15時に閉めます", bin: 0, why: "時刻や日付は、元の予定表を開いて見比べます。" },
      ] },
    ],

    explain: {
      prompt: "友だちが、ゼミの名簿をAIに貼り付けて、連絡の文を作ろうとしています。確かめることを、順番と理由をつけて教えてあげてください。",
      points: ["先に、学校や会社の決まりを見る", "学習に使われる設定かどうかと、名前を伏せられるかを見る", "できた文は、元の資料と見比べてから使う"],
      model: "まず、そのAIに名簿を入れてよいか、大学やゼミの決まりを見ます。次に、入力が学習に使われる設定になっていないかを見ます。学習に使われると、あとで消しても、学習ずみのモデルからは消えないからです。名簿はみんなの情報なので、本人たちに聞くか、名前を伏せます。できた文は、日付や人数を元の資料と見比べてから送ります。",
    },

    sources: [
      { t: "Anthropic, 規約の一覧とよくある質問（個人向けと仕事向けの別、学習への利用）", u: "https://www.anthropic.com/legal" },
      { t: "Anthropic, プライバシーの方針（2026年12月10日発効）", u: "https://www.anthropic.com/legal/privacy" },
      { t: "Anthropic（2025）, 個人向けの規約の変更（学習の設定と、5年の保持）", u: "https://www.anthropic.com/news/updates-to-our-consumer-terms" },
      { t: "Claude のヘルプ, 会話を消すとき（30日以内に消える）", u: "https://support.claude.com/en/articles/8230524-delete-or-rename-a-conversation" },
      { t: "Claude のヘルプ, チームのデータを管理する人", u: "https://support.claude.com/en/articles/9265372-who-owns-and-manages-the-data-of-my-team" },
      { t: "Claude のヘルプ, Enterprise の保持期間", u: "https://support.claude.com/en/articles/10440198-configure-custom-data-retention-controls-for-enterprise-plans" },
      { t: "Claude の公式文書, API のデータの保持", u: "https://platform.claude.com/docs/en/manage-claude/api-and-data-retention" },
      { t: "Claude のヘルプ, 注意の要る情報を入れるとき", u: "https://support.claude.com/en/articles/8325621-i-would-like-to-input-sensitive-data-into-my-chats-with-claude-who-can-view-my-conversations" },
      { t: "Claude のヘルプ, 大学での使い方", u: "https://support.claude.com/en/articles/11139144-use-claude-for-education-at-your-university" },
      { t: "Anthropic, 個人向けの利用規約（2025年10月8日発効。出力の権利と、確かめる責任）", u: "https://www.anthropic.com/legal/consumer-terms" },
      { t: "Anthropic, 利用の方針（2026年12月8日発効。暮らしに大きくかかわる判断）", u: "https://www.anthropic.com/legal/aup" },
      { t: "Carlini ほか（2020）, Extracting Training Data from Large Language Models（GPT-2から学習した文を取り出す）", u: "https://arxiv.org/abs/2012.07805" },
      { t: "Ahmed ほか（2026）, Extracting books from production language models（製品のモデルから本の文章を取り出す）", u: "https://arxiv.org/abs/2601.02671" },
    ],
  });
})((globalThis.Mame ??= {}));
