/* 12章 層を重ねるTransformer
   1つの建物に、だんだん寄っていく: 建物の断面 (3つの層) → 1つの層の配線 → MLPの棚の壁 → 棚と事実を結ぶ糸 → 全体の大きさ。
   図に出る数は、その場で豆LLMが計算した値。先に数えておいた値は、公表された重みの数と、次の4つ。
     2節の「一度もない並び」(学習データ 70,353編で数えた)。1節と4節の「もう一歩」の、続きの回数と割合 (同じ文章で数えた)。
     2節の「もう一歩」の、42の書き出し。3節と4節の「もう一歩」の、棚の数 (384個を1つずつ調べた)。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;
  const enc = (tok, text) => [tok.bos, ...tok.encode(text)];
  const pc = (p) => fmt.pct(p, 0);

  M.css("layers", `
.l-layers-ask { font: 600 var(--fs-note)/1.75 var(--head); color: var(--ink); text-align: center; }
.l-layers-ask b { padding: 1px 4px 2px; border-bottom: 2.4px solid var(--ai); color: var(--ai); font-weight: 600; }
.l-layers-ask i { padding: 2px 6px; border: 1.4px solid var(--pencil2); border-radius: var(--wob-s); font-style: normal; }
.l-layers-tower { position: relative; }
.l-layers-tower svg { width: 100%; height: auto; }
.l-layers-tower .slat { fill: var(--pencil2); opacity: .55; }
.l-layers-tower text { font: 600 var(--fs-tick) var(--head); }
.l-layers-tower text.big { font-size: var(--fs-lead); }
.l-layers-tower text.mid { font-size: var(--fs-note); }
.l-layers-tower .dash { stroke-dasharray: 5 6; }
.l-layers-tower .plate { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.5; }
.l-layers-tower .plate.set { stroke: var(--shu); stroke-width: 2.2; }
.l-layers-tower .plate.wait { stroke: var(--pencil2); stroke-dasharray: 4 4; }
.l-layers-tower .flag path { fill: var(--shu); stroke: var(--shu); }
.l-layers-tower .flag .rim { fill: var(--sheet); stroke: var(--sheet); stroke-width: 6; }
.l-layers-tower .shaft { fill: var(--wash); stroke: none; }
.l-layers-tower .word { fill: var(--sheet); stroke: none; }
.l-layers-car { position: absolute; left: 8.4%; z-index: 3; display: grid; place-items: center; width: 52px; height: 44px; transform: translate(-50%, -50%); border: 2px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); color: var(--shu-ink); font: 600 var(--fs-tick)/1 var(--head); white-space: nowrap; }
.l-layers-car.given { color: var(--ink); }
.l-layers-car.live { border-color: var(--ai); background: var(--ai-wash); cursor: grab; touch-action: none; }
.l-layers-car.live::before, .l-layers-car.live::after { content: ""; position: absolute; left: 50%; width: 7px; height: 7px; border: solid var(--ai); border-width: 2px 0 0 2px; translate: -50% 0; rotate: 45deg; }
.l-layers-car.live::before { top: 6px; }
.l-layers-car.live::after { bottom: 6px; rotate: 225deg; }
.l-layers-car:focus-visible { outline: 3px solid var(--ai); outline-offset: 3px; }
.l-layers-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; }
.l-layers-lines { display: grid; grid-template-columns: 58px minmax(0, 1fr); grid-template-rows: 30px 30px; gap: 0 6px; align-items: start; }
.l-layers-lines .f-cap { font-size: var(--fs-tick); line-height: 30px; }
.l-layers-said { white-space: nowrap; font: 400 var(--fs-body)/30px var(--text); color: var(--ink); }
.l-layers-said.wait { color: var(--ink2); }
.l-layers-said.new { animation: f-in .32s var(--ease); }
.l-layers-zig { display: inline-block; width: 7px; height: 20px; margin: 0 -1px; vertical-align: -4px; overflow: visible; }
.l-layers-zig path { fill: none; stroke: var(--shu); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.l-layers-rooms { position: relative; }
.l-layers-rooms svg.pen-svg, .l-layers-floor svg.pen-svg { width: 100%; height: auto; }
.l-layers-rooms text { font: 600 var(--fs-tick) var(--head); }
.l-layers-rooms .sum, .l-layers-floor .sum { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-layers-rooms .dot { fill: var(--shu); stroke: var(--sheet); stroke-width: 2; }
.l-layers-rooms .dot[hidden] { display: none; }
.l-layers-room { position: absolute; display: grid; place-content: center; justify-items: center; padding: 0; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-note)/1.25 var(--head); cursor: pointer; }
.l-layers-room:hover:not(:disabled) { background: var(--ai-wash); }
.l-layers-room:disabled { border-color: var(--pencil); color: var(--ink); cursor: default; }
.l-layers-room.on { background: var(--shu-wash); }
.l-layers-room.off, .l-layers-room.off:hover:not(:disabled) { border-style: dashed; background: var(--hatch-ink), var(--wash); }
.l-layers-room.off span { padding: 0 5px; border-radius: 3px; background: var(--wash); text-decoration: line-through 2px var(--shu); }
.l-layers-room small { display: inline-flex; align-items: center; padding: 0 4px; border-radius: 3px; background: var(--sheet); color: var(--shu-ink); font: 600 var(--fs-tick)/1.3 var(--head); }
.l-layers-room small .l-layers-zig { height: 15px; width: 6px; }
.l-layers-base { justify-self: center; margin-top: -10px; padding: 3px 14px 4px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-note)/1.5 var(--head); color: var(--ink); }
.l-layers-floor .slab { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-layers-floor .far { stroke: var(--pencil2); stroke-width: 1.2; }
.l-layers-floor .room { fill: var(--wash); stroke: var(--pencil); stroke-width: 1.4; }
.l-layers-floor .word { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-layers-floor .word.on { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 2; }
.l-layers-floor .next { fill: var(--sheet); stroke: var(--shu); stroke-width: 2.2; }
.l-layers-wall svg { width: 100%; height: auto; }
.l-layers-wall .cells rect { fill: var(--wash); stroke: var(--pencil2); stroke-width: .6; transform-box: fill-box; transform-origin: center; transition: transform .35s var(--ease), fill .35s, opacity .35s; }
.l-layers-wall .cells rect.open { fill: var(--shu); stroke: var(--shu); }
.l-layers-wall .gap { stroke: var(--sheet); stroke-width: 6; }
.l-layers-wall .pick { fill: var(--shu); stroke: var(--sheet); stroke-width: 5; paint-order: stroke; }
.l-layers-wall .pick + .pick { fill: none; stroke: var(--pencil); stroke-width: 2.4; }
.l-layers-wall .one .pick + .pick, .l-layers-wall .ring.one, .l-layers-wall .lead.one { stroke: var(--shu); }
.l-layers-wall .lead { stroke-width: 2; }
.l-layers-wall .ring { stroke: var(--pencil); fill: color-mix(in srgb, var(--pencil2) 9%, transparent); }
.l-layers-wall .ring.one { fill: color-mix(in srgb, var(--shu) 7%, transparent); }
.l-layers-wall text { font: 600 var(--fs-tick) var(--head); }
.l-layers-wall text.mid { font-size: var(--fs-note); }
.l-layers-wall .hit rect { fill: var(--shu); }
.l-layers-wall .hit text.big { font-size: var(--fs-lead); fill: var(--sheet); }
.l-layers-wall .hit text.num { fill: var(--shu-ink); font-weight: 700; }
.l-layers-wall .tag rect { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.2; stroke-dasharray: 4 4; }
.l-layers-wall .tag text { fill: var(--ink2); }
.l-layers-wall .tag.on rect { stroke: var(--pencil); stroke-width: 2.2; stroke-dasharray: none; }
.l-layers-wall .tag.on text { fill: var(--ink); }
.l-layers-wall .tag.one.on rect { stroke: var(--shu); }
.l-layers-wall .tag.one.on text { fill: var(--shu-ink); }
.l-layers-wall .house { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-layers-wall .cell { fill: var(--wash); stroke: var(--pencil2); stroke-width: 1; }
.l-layers-wall .cell.here { fill: var(--shu); stroke: var(--shu); }
.l-layers-wall .beam { fill: var(--shu-wash); stroke: none; opacity: .7; }
.l-layers-pair { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px; font: 600 var(--fs-note)/1.4 var(--head); }
.l-layers-pair .f-tk { padding-inline: 4px; font-size: var(--fs-note); }
.l-layers-pair .f-tk[aria-pressed="true"], .l-layers-chips .f-tk[aria-pressed="true"], .l-layers-pair .f-tk[aria-pressed="true"]:hover, .l-layers-chips .f-tk[aria-pressed="true"]:hover { background: var(--ai); color: var(--on-ai); }
.l-layers-grid { display: grid; gap: 0; }
.l-layers-fact { position: relative; display: grid; grid-template-columns: minmax(76px, 84px) repeat(6, minmax(40px, 1fr)); align-items: stretch; min-height: 38px; }
.l-layers-fact .cell { position: relative; display: grid; place-items: center; }
.l-layers-ways { display: grid; gap: 18px; padding-top: 16px; }
.l-layers-ways p { margin: 0; font: 600 var(--fs-body)/1.7 var(--head); color: var(--ai); }
.l-layers-ways .l-layers-plate { min-height: 58px; padding: 0 12px; border: 2px solid var(--shu); font-size: var(--fs-lead); }
.l-layers-ways .l-layers-plate.wait { border: 1.6px dashed var(--pencil2); justify-content: center; }
.l-layers-ways .l-layers-plate b { font-size: var(--fs-body); }
.l-layers-grid:not(.ways) .l-layers-ways, .l-layers-grid.ways > :not(.head, .l-layers-ways) { display: none; }
.l-layers-grid.ways .l-layers-group.first .f-cap { color: var(--ink2); }
.l-layers-fact .cell::before { content: ""; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 1px solid var(--line); }
.l-layers-fact .cell::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid var(--line); }
.l-layers-fact.aim .cell::after { border-top: 2px solid var(--shu); opacity: .55; }
.l-layers-group { display: flex; align-items: end; min-height: 21px; font-size: 0; }
.l-layers-group .f-cap { font-size: var(--fs-tick); line-height: 1.4; }
.l-layers-group.first .f-cap { color: var(--shu-ink); }
.l-layers-fact .dot { position: relative; z-index: 1; border-radius: 50%; background: var(--pencil2); transition: width .4s var(--ease), height .4s var(--ease), background-color .3s; }
.l-layers-fact.aim .dot { background: var(--shu); }
.l-layers-fact .dot.empty { background: var(--sheet); box-shadow: inset 0 0 0 1.4px var(--pencil2); }
.l-layers-plate { position: relative; display: flex; align-items: center; justify-content: space-between; min-height: 30px; margin: 2px 0; padding: 0 4px 0 5px; border: 1.4px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); overflow: hidden; font: 600 var(--fs-note)/1.2 var(--head); }
.l-layers-fact.aim .l-layers-plate { border: 2px solid var(--shu); }
.l-layers-plate > * { position: relative; z-index: 1; }
.l-layers-plate b { font: 700 var(--fs-tick)/1 var(--mono); }
.l-layers-plate .fill { position: absolute; z-index: 0; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--shu) 26%, var(--sheet)); transition: width .5s var(--ease); }
.l-layers-plate .was { position: absolute; z-index: 1; top: 0; bottom: 0; width: 1.8px; background: linear-gradient(var(--pencil) 0 6px, transparent 6px calc(100% - 6px), var(--pencil) calc(100% - 6px)); }
.l-layers-plate .gone { text-decoration: line-through 2px var(--shu); color: var(--ink2); }
.l-layers-lid { position: relative; display: grid; place-items: center; min-width: 0; min-height: 46px; padding: 0; border: 0; background: none; cursor: pointer; }
.l-layers-lid::before { content: ""; position: absolute; inset: 0 1.5px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); }
.l-layers-lid i { position: relative; width: 60%; height: 21px; border: 1.4px solid var(--shu); border-radius: 3px; background: var(--shu); }
.l-layers-lid:hover:not(:disabled)::before { background: var(--ai-wash); }
.l-layers-lid[aria-pressed="true"]::before { border-style: dashed; }
.l-layers-lid[aria-pressed="true"] i { border: 1.4px dashed var(--pencil2); background: none; }
.l-layers-lid:disabled { cursor: default; }
.l-layers-lid:disabled::before { border-color: var(--pencil2); }
@media (min-width: 1000px) and (min-height: 700px) {
  .l-layers-fact { grid-template-columns: 124px repeat(6, minmax(40px, 1fr)); min-height: 44px; }
  .l-layers-plate { min-height: 38px; margin: 3px 0; padding: 0 9px; }
  .l-layers-group { min-height: 28px; }
}
.l-layers-cross svg, .l-layers-move svg { width: 100%; height: auto; }
.l-layers-move text { font: 600 var(--fs-note) var(--head); }
.l-layers-move text.small { font-size: var(--fs-tick); }
.l-layers-move text.big { font-size: var(--fs-lead); }
.l-layers-move .paper { fill: var(--sheet); stroke: none; }
.l-layers-move .shade { fill: var(--pencil2); stroke: none; opacity: .4; }
.l-layers-move .old { stroke: var(--pencil2); stroke-dasharray: 5 5; }
.l-layers-move .given { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.8; }
.l-layers-move .said { fill: var(--sheet); stroke: var(--shu); stroke-width: 2.2; }
.l-layers-move .amount { fill: color-mix(in srgb, var(--shu) 26%, var(--sheet)); stroke: none; }
.l-layers-cross .lid { fill: var(--shu); stroke: var(--shu); }
.l-layers-cross .dot { fill: var(--pencil2); }
.l-layers-cross .dot.aim { fill: var(--shu); }
.l-layers-box svg { width: 100%; height: auto; }
.l-layers-box text { font: 600 var(--fs-tick) var(--head); }
.l-layers-box text.mid { font-size: var(--fs-note); }
.l-layers-box text.big { font-size: var(--fs-lead); }
.l-layers-box .sideL, .l-layers-box .sideR, .l-layers-box .lid3 { stroke: var(--sheet); stroke-width: .7; }
.l-layers-box .whole { fill: color-mix(in srgb, var(--shu) 88%, var(--ink)); }
.l-layers-box .whole.sideR { fill: color-mix(in srgb, var(--shu) 76%, var(--sheet)); }
.l-layers-box .whole.lid3 { fill: color-mix(in srgb, var(--shu) 48%, var(--sheet)); }
.l-layers-box .table { fill: var(--oudo); }
.l-layers-box .table.sideR { fill: color-mix(in srgb, var(--oudo) 72%, var(--sheet)); }
.l-layers-box .guess3 { fill: none; stroke: var(--pencil2); stroke-dasharray: 5 5; }
.l-layers-box .frame { fill: none; stroke: var(--pencil); stroke-width: 1.8; stroke-dasharray: 6 5; }
.l-layers-box .frame.fit { stroke: var(--ai); stroke-width: 2.6; stroke-dasharray: none; }
.l-layers-knobs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 30px; }
/* 横長で低い画面では、図の幅を高さに合わせて縮め、下まで見えるようにする */
@media (min-width: 700px) and (max-height: 700px) { .l-layers-tower, .l-layers-wall, .l-layers-box { width: min(100%, calc(100dvh - 90px)); margin-inline: auto; } }
.l-layers-lens { width: 100%; }
.l-layers-lens svg { max-width: 100%; height: auto; margin: 0 auto; }
.l-layers-lens text { font: 600 var(--fs-tick) var(--head); }
.l-layers-lens text.mid { font-size: var(--fs-note); }
.l-layers-lens .ring { stroke: var(--pencil); fill: color-mix(in srgb, var(--pencil2) 9%, transparent); }
.l-layers-lens .shut { fill: var(--wash); stroke: var(--pencil); stroke-width: 1.4; }
`);

  /* ------------------------------------------------ 1節の部品: 建物の断面 */

  const STORY = (p) => `ある日、花子は${p}へ行きました。${p}で花子は丸い`, LAST = "丸い", PLACES = ["市場", "川", "森", "海", "町"];
  const DYE = ["var(--ink2)", "var(--pencil)", "var(--oudo)", "var(--shu)", "var(--midori)"];

  /** 「丸い」の値が層を上るあいだの予想を、入口から出口まで読む。階と階のあいだは、注意機構とMLPの結果を、少しずつ足したときの値。
      { words 帯にする言葉, rows: [{t 高さ (0〜3), p 言葉ごとの確率, top 1位の番号}], floor: [入口, 1層目, 2層目, 3層目] の {w 言葉, c 色の番号, p 確率}, set 1位が決まった層 } */
  const climb = (model, tok, place) => {
    const ids = enc(tok, STORY(place)), n = ids.length - 1, x = model.run(ids, { inspect: true }), stops = [x.resid[0][n]], STEP = 16, all = [];
    for (let l = 0; l < 3; l++) stops.push(model.run(ids, { inspect: true, off: new Set(["mlp" + l]) }).resid[l + 1][n], x.resid[l + 1][n]);
    for (let k = 0; k < 6; k++) for (let i = k ? 1 : 0; i <= STEP; i++) { const a = i / STEP; all.push({ t: (k + a) / 2, P: M.softmax(model.unembed(stops[k].map((q, j) => q + a * (stops[k + 1][j] - q)))) }); }
    const end = all[all.length - 1].P, words = [LAST, "石", "木の実"];
    for (const c of M.top(end, 2)) if (c.p >= 0.1 && !words.includes(tok.vocab[c.id])) words.push(tok.vocab[c.id]);
    const at = words.map((w) => tok.id.get(w)), rows = all.map(({ t, P }) => ({ t, p: at.map((i) => P[i]), top: at.indexOf(M.argmax(P)) }));
    const floor = [0, 1, 2, 3].map((k) => { const r = rows[k * 2 * STEP]; return { w: words[r.top], c: r.top, p: r.p[r.top] }; });
    let set = 3; while (set > 1 && floor[set - 1].w === floor[3].w) set--;
    return { place, words, rows, floor, set };
  };

  let marks = 0;
  const rowAt = (c, t) => c.rows[Math.max(0, Math.min(c.rows.length - 1, Math.round((t / 3) * (c.rows.length - 1))))];
  /** 帯の流れ。幅 = その高さで読んだ確率。1位の所だけ、べた塗り。x, w: 左端と幅 / y(t): 高さ */
  const stream = (c, x, w, y) => {
    const id = "ly" + ++marks, cum = c.rows.map((r) => { let a = 0; return r.p.map((v) => [x + a * w, x + (a += v) * w]); });
    const area = (k, from, to) => { const go = [], back = []; for (let i = from; i <= to; i++) { const [l, r] = cum[i][k], v = y(c.rows[i].t).toFixed(1); go.push(`${l.toFixed(1)} ${v}`); back.unshift(`${r.toFixed(1)} ${v}`); } return `M${go.join("L")}L${back.join("L")}Z`; };
    const runs = []; c.rows.forEach((r, i) => { const z = runs[runs.length - 1]; if (z && z.k === r.top) z.to = i; else { if (z) z.to = i; runs.push({ k: r.top, from: i, to: i }); } });
    return [
      s("defs", c.words.map((_, k) => s("pattern", { id: id + k, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(38)" }, s("rect", { width: 1.5, height: 6, style: `fill:${DYE[k]}` })))),
      s("rect", { x, y: y(3), width: w, height: y(0) - y(3), style: "fill:var(--sheet)" }),
      c.words.map((_, k) => s("path", { d: area(k, 0, c.rows.length - 1), style: `fill:url(#${id + k});stroke:${DYE[k]};stroke-width:1` })),
      runs.map((r) => s("path", { d: area(r.k, r.from, r.to), style: `fill:color-mix(in srgb, ${DYE[r.k]} ${r.k ? 78 : 22}%, var(--sheet));stroke:none` })),
    ];
  };
  /** 14pxの数字と文字の、だいたいの幅 */
  const wide = (t) => [...t].reduce((a, c) => a + (c < "~" ? 7.2 : 14), 0);
  /** 看板: 色の見本、言葉、確率 */
  const plate = (cx, cy, f, how, lo, hi) => {
    const n = [...f.w].length * 16, w = n + 39 + wide(pc(f.p)), x = Math.max(lo, Math.min(hi - w, cx - w / 2));
    return s("g", s("rect", { class: "plate " + how, x, y: cy - 14, width: w, height: 28, rx: 4 }), s("rect", { x: x + 8, y: cy - 6, width: 11, height: 11, rx: 2, style: `fill:${DYE[f.c]}` }),
      s("text", { class: "mid" + (how === "set" ? " shu" : ""), x: x + 25, y: cy + 6 }, f.w), s("text", { class: "num", x: x + 29 + n, y: cy + 5 }, pc(f.p)));
  };
  /** 旗。棒の根もとが (x, y)。1位が決まった階の、床に立てる */
  const flag = (x, y, k = 1) => { const pole = `M${x} ${y}V${y - 27 * k}`, cloth = `M${x} ${y - 27 * k}L${x + 17 * k} ${y - 21 * k}L${x} ${y - 14 * k}Z`; return s("g.flag", s("path", { class: "rim", d: pole + cloth }), s("path", { d: pole, style: "stroke-width:2;fill:none" }), s("path", { d: cloth })); };

  /** 3階の建物。エレベーターの高さまで、よろい戸が上がって中が見える。onMove を渡すと、エレベーターをつまんで動かせる */
  const tower = (onMove) => {
    const W = 351, H = 246, X = 64, R = 347, Y0 = 236, FL = 61, MID = (X + R) / 2, y = (t) => Y0 - FL * t, P = M.pen("tower"), PX = M.pen("exit"), id = "lyc" + ++marks;
    const walls = [s("path", { d: P.line(X, y(0) + 4, X, y(3) - 3) }), s("path", { d: P.line(R, y(0) + 4, R, y(3) - 3) }), s("path", { d: P.line(X - 7, y(3) - 4, R + 5, y(3) - 4) }), s("path", { d: P.line(2, y(0) + 5, W - 1, y(0) + 5) })];
    const slabs = [1, 2].map((k) => s("path", { class: "soft", d: P.line(X, y(k), R, y(k)) })), names = [1, 2, 3].map((k) => s("text", { x: 29.5, y: y(k) + 36, "text-anchor": "middle" }, k + "層目"));
    const clip = s("rect", { x: 0, y: H, width: W, height: H }), flow = s("g", { "clip-path": `url(#${id})` }), door = s("g"), signs = s("g"), exit = s("g");
    const svg = M.sketch(W, H, { label: "3つの層の建物" }, s("defs", s("clipPath", { id }, clip), s("pattern", { id: id + "d", width: 12, height: 7, patternUnits: "userSpaceOnUse" }, s("rect", { width: 12, height: 1.1, class: "slat" }))), s("rect", { class: "shaft", x: 3, y: y(3) - 3, width: 53, height: FL * 3 + 7 }), flow, door, slabs, walls, names, signs, exit);
    const word = h("span"), car = h("div.l-layers-car", { role: "slider", "aria-label": "エレベーターの高さ。上下の矢印キーで動かす", "aria-orientation": "vertical", "aria-valuemin": 0, "aria-valuemax": 3 }, word), el = h("div.l-layers-tower", svg, car);
    let now = null, t = 0, live = false, how = {};
    /** 切り口に、帯の言葉を書く。看板と同じ言葉は、重ねて書かない */
    const edge = () => {
      if (how.shut || t < 0.05) return [];
      const r = rowAt(now, t), up = t < 2.7, base = up ? y(t) - 19 : y(t) + 21, near = [1, 2].find((k) => t >= k - 0.001 && t < k + 0.3), out = [];
      let a = 0, last = X + 2;
      [...r.p, 1 - r.p.reduce((q, v) => q + v, 0)].forEach((v, i) => {
        const w = v * (R - X), c = X + a * (R - X) + w / 2, t0 = now.words[i] ?? "ほか", n = [...t0].length * 14; a += v;
        if (w < (i === 3 ? 5 : i < now.words.length ? 14 : n + 8) || (!up && w < n) || (near && now.floor[near].w === t0)) return;
        const x = Math.max(last, Math.min(R - n - 3, c - n / 2)); last = x + n + 7;
        out.push(up && s("path", { class: "soft thin", d: `M${c.toFixed(1)} ${y(t) - 3}L${(x + n / 2).toFixed(1)} ${base + 4}` }), !up && s("rect", { class: "word", x: x - 4, y: base - 15, width: n + 8, height: 20, rx: 3 }), s("text" + (up ? ".halo" : ""), { x, y: base, style: i === r.top ? null : "fill:var(--ink2)" }, t0));
      });
      return out;
    };
    const paint = () => {
      const r = rowAt(now, t), w = how.shut ? LAST : now.words[r.top], open = how.shut ? 0 : t, out = t > 2.98 || how.known, f = now.floor[3], done = t > 2.98 && !how.shut && !how.drag, n = [...f.w].length * 20, ww = n + 47 + wide(pc(f.p)), x0 = MID - ww / 2;
      clip.setAttribute("y", y(open)); clip.setAttribute("height", H - y(open));
      put(door, open < 2.99 && [s("rect", { x: X, y: y(3) - 3, width: R - X, height: y(open) - y(3) + 3, fill: `url(#${id}d)` }), s("path", { class: "thin", d: `M${X} ${y(open)}H${R}` })]);
      car.style.top = (y(t) / H) * 100 + "%"; word.textContent = w; car.classList.toggle("given", w === LAST);
      car.setAttribute("aria-valuenow", t.toFixed(2)); car.setAttribute("aria-valuetext", `${t < 0.02 ? "入口" : t > 2.98 ? "出口" : Math.ceil(t) + "層目の中"}。1位は「${w}」${pc(r.p[r.top])}`);
      put(signs, edge(), [1, 2].map((k) => {
        const g = now.floor[k], z = rowAt(now, k), a = z.p.slice(0, g.c).reduce((q, v) => q + v, 0) + g.p / 2, set = done && k >= now.set;
        if (!how.shut && t >= k - 0.001) return plate(X + a * (R - X), y(k), g, set ? "set" : "", X + 4, R - 4);
        return how.ask === k && [s("rect", { class: "plate wait", x: MID - 38, y: y(k) - 14, width: 76, height: 28, rx: 4 }), s("text", { class: "mid", x: MID, y: y(k) + 6, "text-anchor": "middle" }, "？")];
      }), done && flag(R - 30, y(now.set - 1) - 1));
      names.forEach((e, i) => e.classList.toggle("shu", done && i + 1 === now.set));
      put(exit, s("path", { class: out ? "shu" : "soft dash", d: PX.line(MID, y(3) - 5, MID, 41) }), out ? [s("rect", { class: "plate set", x: x0, y: 5, width: ww, height: 35, rx: 5 }), s("rect", { x: x0 + 10, y: 16, width: 13, height: 13, rx: 2, style: `fill:${DYE[f.c]}` }), s("text", { class: "big shu", x: x0 + 30, y: 30 }, f.w), s("text", { class: "num", x: x0 + 35 + n, y: 29 }, pc(f.p))] : [s("rect", { class: "plate wait", x: MID - 31, y: 5, width: 62, height: 35, rx: 5 }), s("text", { class: "big", x: MID, y: 30, "text-anchor": "middle" }, "？")]);
      svg.setAttribute("aria-label", `3つの層の建物。「${now.place}で花子は丸い」の続きの予想。` + (how.shut ? "中は、まだ見えない。" : [1, 2].filter((k) => t >= k - 0.02).map((k) => `${k}層目を出たときの1位は「${now.floor[k].w}」${pc(now.floor[k].p)}。`).join("")) + (out ? `出口の1位は「${f.w}」${pc(f.p)}` : ""));
    };
    const move = (v) => { t = Math.max(0, Math.min(3, Math.round(v * 32) / 32)); paint(); onMove?.(t, now.words[rowAt(now, t).top]); };
    const where = (e) => { const b = svg.getBoundingClientRect(); return (Y0 - ((e.clientY - b.top) / b.height) * H) / FL; };
    let held = null;
    car.addEventListener("pointerdown", (e) => { if (!live) return; held = t - where(e); try { car.setPointerCapture(e.pointerId); } catch { /* 試験の作った指には、番号がない */ } });
    car.addEventListener("pointermove", (e) => { if (held != null && live) move(where(e) + held); });
    for (const k of ["pointerup", "pointercancel"]) car.addEventListener(k, () => (held = null));
    car.addEventListener("keydown", (e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 8, PageDown: -8 }[e.key]; if (live && d) { e.preventDefault(); move(t + d / 8); } });
    svg.addEventListener("click", (e) => { if (live) move(where(e)); });
    return {
      el,
      /** how: { ask 何階の看板を「？」にするか, shut よろい戸を閉めたまま, known 出口の答えを出しておく, drag つまめる } */
      set(c, v, o = {}) { if (c !== now) put(flow, stream(c, X, R - X, y)); now = c; t = v; how = o; live = !!o.drag; held = null; car.classList.toggle("live", live); if (live) car.tabIndex = 0; else car.removeAttribute("tabindex"); paint(); },
      /** a から b まで上る (ミリ秒)。alive() が偽になったら、そこでやめる */
      async rise(a, b, ms, alive) { const t0 = performance.now(); if (!M.calm()) for (;;) { const q = Math.min(1, (performance.now() - t0) / ms); if (!alive()) return false; t = a + (b - a) * (1 - (1 - q) ** 2); paint(); if (q >= 1) break; await M.frame(); } if (!alive()) return false; t = b; paint(); return true; },
    };
  };
  /** まとめの小さな建物。旗のある階が、1位の決まった層 */
  const hut = (c, x) => {
    const W = 104, Y0 = 170, FL = 38, y = (t) => Y0 - FL * t, P = M.pen("hut" + c.place), f = c.floor[3], n = [...f.w].length * 17 + 18, m = x + W / 2;
    return s("g", stream(c, x, W, y), [1, 2].map((k) => s("path", { class: "soft", d: P.line(x, y(k), x + W, y(k)) })), s("path", { d: P.line(x, y(0), x, y(3)) + P.line(x + W, y(0), x + W, y(3)) + P.line(x - 4, y(3), x + W + 4, y(3)) + P.line(x - 5, y(0), x + W + 5, y(0)) }),
      s("path", { class: "shu", d: P.line(m, 33, m, y(3) - 1) }), s("rect", { class: "plate set", x: m - n / 2, y: 4, width: n, height: 30, rx: 5 }), s("text", { class: "mid shu", x: m, y: 25, "text-anchor": "middle" }, f.w),
      flag(x + W - 21, y(c.set - 1) - 1, 0.95), s("text", { class: "mid", x: x + W / 2, y: Y0 + 22, "text-anchor": "middle", style: "fill:var(--ai)" }, c.place));
  };

  /* ------------------------------------------------ 2節の部品: 1つの階に、部屋が2つ */

  const SEA = "ある日、太郎は海へ行きました。";
  /** 学習データ (70,353編) に一度も出てこない、となり合う2つの言葉。この書き出しで出るものだけを、先に数えて書いてある */
  const NEVER = new Set(["太郎太郎", "をを", "太郎ぬきました"]);
  const ROOMS = [0, 1, 2].flatMap((l) => [{ key: "att" + l, l, name: "注意機構" }, { key: "mlp" + l, l, name: "MLP" }]);
  const nameOf = (key) => `${+key[3] + 1}層目の${key.startsWith("att") ? "注意機構" : "MLP"}`;
  /** 続きの1文 (句点まで。長ければ9トークンで止める)。off: 止める部品。
      { words, crack: [前の言葉との並びが、学習データに一度もない], cut 途中で止めたか, telling 部屋に残す、いちばん目立つ所 } */
  const goOn = (model, tok, off, plain) => {
    const ids = enc(tok, SEA), words = [], crack = [];
    let end = false;
    for (const { id } of model.generate(ids, { max: 9, stop: tok.eos, off: off && new Set([off]) })) { const w = tok.vocab[id]; crack.push(NEVER.has(words[words.length - 1] + w)); words.push(w); if (w === "。") { end = true; break; } }
    const at = crack.indexOf(true), same = plain && words.join() === plain.words.join(), odd = plain ? words.findIndex((w) => !plain.words.includes(w)) : -1;
    return { words, crack, cut: !end, broken: at > 0, same, word: words[odd], telling: at > 0 ? [words[at - 1], words[at]] : same ? "同じ文" : odd >= 0 ? words[odd] + words[odd + 1] : null };
  };
  const zig = () => s("svg", { class: "l-layers-zig", viewBox: "0 0 8 22", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M5 1L2.4 7.5L6 11.5L2.6 21" }));
  /** 書いた文を1行で。学習データに一度もない並びに、ひびを入れる。崩れた文は、はじめの6トークンまで */
  const written = (r, fresh) => { const show = r.broken ? r.words.slice(0, 6) : r.words; return h("p.l-layers-said", { class: fresh && !M.calm() ? "new" : null }, show.map((w, i) => [r.crack[i] && zig(), h("span", w)]), (r.cut || show.length < r.words.length) && "…"); };

  /** 3つの階に、部屋が2つずつ。{ el, set({ off 止めた部屋, seen: Map(部屋 → 文), live 押せる }), ride(alive) 値が上る } */
  const rooms = (onPress) => {
    const W = 351, H = 216, FL = 62, C = 176, X0 = 34, X1 = 311, fb = (l) => H - 4 - FL * l, P = M.pen("rooms"), at = (v, of) => (v / of) * 100 + "%";
    const lines = s("g"), dot = s("circle", { r: 7, cx: C, cy: H, class: "dot", hidden: "" });
    const frame = [s("path", { d: P.line(X0, H - 2, X0, 24) + P.line(X1, H - 2, X1, 24) + P.line(X0 - 5, 23, X1 + 5, 23) }), [1, 2].map((l) => s("path", { class: "soft", d: P.line(X0, fb(l), X1, fb(l)) })),
      [0, 1, 2].map((l) => s("text", { x: 351, y: fb(l) - 25, "text-anchor": "end" }, l + 1 + "層目")), s("path", { d: P.line(C, H, C, 6) + P.head(C, 5, 0, -1, 9) }), s("path", { class: "ai", d: P.line(15, H, 15, fb(2) - 29) + [0, 1, 2].map((l) => P.line(15, fb(l) - 29, 37, fb(l) - 29) + P.head(40, fb(l) - 29, 1, 0, 7)).join("") })];
    const svg = M.sketch(W, H, { label: "3つの層。どの層にも、注意機構とMLPの部屋が1つずつある" }, frame, lines, dot);
    const doors = new Map(ROOMS.map((r) => { const b = h("button.l-layers-room", { type: "button", style: { left: at(r.key.startsWith("att") ? 42 : 204, W), top: at(fb(r.l) - 57, H), width: at(104, W), height: at(52, H) }, onclick: () => onPress(r.key) }); return [r.key, b]; }));
    const el = h("div.l-layers-rooms", svg, [...doors.values()]);
    const joint = (r, off) => {
      const left = r.key.startsWith("att"), y = fb(r.l) - (left ? 18 : 43), a = left ? 146 : 204, b = left ? C - 8 : C + 8, m = (a + b) / 2;
      return off ? s("g", s("path", { class: "soft thin", d: `M${a} ${y}L${m + (left ? -4 : 4)} ${y}` }), s("path", { class: "shu", d: `M${m - 5} ${y - 7}L${m + 1} ${y + 7}M${m - 1} ${y - 7}L${m + 5} ${y + 7}` }))
        : s("g", s("path", { d: `M${a} ${y}L${b} ${y}` }), s("circle", { cx: C, cy: y, r: 7.5, class: "sum" }), s("path", { d: `M${C - 4} ${y}H${C + 4}M${C} ${y - 4}V${y + 4}` }));
    };
    return {
      el,
      set({ off = null, seen = new Map(), live = false }) {
        put(lines, ROOMS.map((r) => joint(r, r.key === off)));
        for (const r of ROOMS) {
          const b = doors.get(r.key), g = seen.get(r.key), stop = r.key === off;
          b.disabled = !live; b.classList.toggle("off", stop); b.setAttribute("aria-pressed", String(stop));
          put(b, h("span", r.name), g && h("small", { class: g.broken ? "broken" : null }, g.broken ? [g.telling[0], zig(), g.telling[1]] : g.telling));
          b.setAttribute("aria-label", `${nameOf(r.key)}${stop ? "。止めている" : live ? "を止める" : ""}${g ? `。試した結果は「${[g.telling].flat().join("")}」` : ""}`);
        }
      },
      /** 値が1階から出口まで上る。通った部屋が、順に光る */
      async ride(alive, ms = 900) {
        const clear = () => { dot.setAttribute("hidden", ""); for (const b of doors.values()) b.classList.remove("on"); };
        if (M.calm()) return alive();
        dot.removeAttribute("hidden");
        for (const t0 = performance.now(); ; await M.frame()) {
          if (!alive()) { clear(); return false; }
          const q = Math.min(1, (performance.now() - t0) / ms), y = H - q * (H - 6), l = Math.min(2, Math.floor((H - 4 - y) / FL)), k = H - 4 - y - FL * l;
          dot.setAttribute("cy", y);
          for (const r of ROOMS) doors.get(r.key).classList.toggle("on", q < 1 && r.l === l && (r.key.startsWith("att") ? k > 8 && k < 31 : k >= 31 && k < 60));
          if (q >= 1) break;
        }
        clear();
        return true;
      },
    };
  };

  /** 2節のまとめ: 1つの階だけを大きく。うしろに、同じ階が重なっている。縦の線は、いま読んでいる「を」の値の通り道。
      豆LLMでは、1層目の注意機構のヘッドの1つが「貝」を93%見て、1・2層目のMLPが、1位を「を」から「ひろいました」へ替える */
  const floorFigure = () => {
    const P = M.pen("floor"), card = (d, cls) => s("rect", { class: "slab " + cls, x: 20 + d, y: 34 - d, width: 306, height: 84, rx: 5 }), room = (x, name, does) => [s("rect", { class: "room", x, y: 45, width: 113, height: 62, rx: 5 }), s("text", { class: "mid", x: x + 56.5, y: 71, "text-anchor": "middle" }, name), s("text", { class: "shu", x: x + 56.5, y: 93, "text-anchor": "middle" }, does)];
    return M.sketch(351, 168, { label: "1つの層。「太郎は貝を」の続きを当てる。注意機構が前の言葉「貝」を集めて足し、MLPが続きの「ひろいました」へ書きかえて足す。うしろに、同じ形の層が重なっている" },
      card(16, "far"), card(8, "far"), card(0, ""), room(32, "注意機構", "貝を集める"), room(200, "MLP", "続きに変える"),
      s("path", { d: P.line(172, 130, 172, 12) + P.head(172, 9, 0, -1, 10) }),
      [[145, 164, 91], [200, 180, 60]].map(([a, b, y]) => [s("path", { d: P.line(a, y, b, y) }), s("circle", { class: "sum", cx: 172, cy: y, r: 8 }), s("path", { d: `M168 ${y}H176M172 ${y - 4}V${y + 4}` })]),
      s("path", { class: "ai", d: P.line(134, 130, 134, 111) + P.head(134, 108, 0, -1, 9) }),
      ["太郎", "は", "貝", "を"].reduce((a, w) => { const n = [...w].length * 17 + 16, on = w === "貝"; a.x += n + 5; a.out.push(s("rect", { class: "word" + (on ? " on" : ""), x: a.x - n - 5, y: 132, width: n, height: 30, rx: 4 }), s("text", { class: "mid", x: a.x - n / 2 - 5, y: 153, "text-anchor": "middle" }, w)); return a; }, { x: 24.5, out: [] }).out,
      s("rect", { class: "next", x: 187, y: 3, width: 114, height: 30, rx: 4 }), s("text", { class: "mid shu", x: 244, y: 24, "text-anchor": "middle" }, "ひろいました"));
  };

  /* ------------------------------------------------ 3節の部品: 3層目のMLPの、384個の棚 */

  const WHO = [["太郎", 74], ["健太", 212]], ASK = [["job", "仕事", "の仕事は", 242], ["food", "食べ物", "の好きな食べ物は", 101], ["pet", "動物", "が飼っている動物は", 7], ["home", "家", "の家は", 93]];
  /** 壁の中の置き場所。棚の番号の並びに意味はないので、名札を付ける6つだけ、輪へ引く線が交わらない所へ入れかえる (人の棚は左、聞くことの棚は右) */
  const SEAT = Array.from({ length: 384 }, (_, n) => n);
  for (const [n, to] of [[74, 101], [212, 272], [242, 114], [101, 183], [7, 233], [93, 261]]) { SEAT[SEAT.indexOf(to)] = SEAT[n]; SEAT[n] = to; }
  const shelfOf = (name) => (WHO.find((x) => x[0] === name) || ASK.find((x) => x[1] === name)).at(-1);
  /** 棚が後押しする言葉を、強い順に k 個。棚の中の数 (出す側の重み) を、最後の層と同じやり方で言葉に直す */
  const pushed = (model, tok, l, n, k) => {
    const { nf, wte, blocks } = model.w, d = model.cfg.d, v = blocks[l].down;
    return M.top(Float64Array.from(tok.vocab, (_, i) => { let q = 0; for (let j = 0; j < d; j++) q += v[n * d + j] * nf[j] * wte[i * d + j]; return q; }), k).map((x) => tok.vocab[x.id]);
  };
  /** 1つの問いを読ませる。{ open 384個の開き具合, count 開いた数, word 1位の言葉, p, left, right 2つの棚の番号と言葉, both 重なった言葉 } */
  const askShelf = (model, tok, who, ask) => {
    const [, , q, rn] = ASK.find((x) => x[1] === ask), ids = enc(tok, who + q), r = model.run(ids, { inspect: true }), P = M.softmax(r.logits), open = r.mlp[2][ids.length - 1], ln = shelfOf(who), at = M.argmax(P);
    const L = pushed(model, tok, 2, ln, 4), R = pushed(model, tok, 2, rn, 8);
    return { who, ask, text: who + q, open, count: open.reduce((a, v) => a + (v > 0.05), 0), word: tok.vocab[at], p: P[at], left: { n: ln, words: L }, right: { n: rn, words: R }, both: L.filter((w) => R.includes(w)) };
  };

  /** 2つの棚が後押しする言葉の輪。左は朱、右は鉛筆の線。重なりに、両方にある言葉。(0, y) から高さ 116 */
  const venn = (z, y, { hideRight, names }) => {
    const P = M.pen("venn" + y), cy = y + 56, rx = 100, ry = 54, CL = 108, CR = 243, M0 = (CL + CR) / 2, bend = (v) => rx * Math.sqrt(1 - (v / ry) ** 2);
    const row = (list, x, dy) => { let a = x - (list.reduce((q, w) => q + [...w].length * 16, 0) + (list.length - 1) * 9) / 2; return list.map((w) => { const t = s("text", { class: "mid", x: a, y: cy + dy + 6 }, w); a += [...w].length * 16 + 9; return t; }); };
    const onlyL = z.left.words.filter((w) => !z.both.includes(w)), onlyR = z.right.words.filter((w) => !z.both.includes(w)), rows = [[], [], []];
    let k = 0; for (const w of onlyR) { while (k < 2 && [...rows[k], w].reduce((q, c) => q + [...c].length * 16 + 9, 0) > 122) k++; rows[k].push(w); }
    const tag = (x, t, on, side) => s("g", { class: `tag ${side}${on ? " on" : ""}` }, s("rect", { x: x - 44, y: y + 107, width: 88, height: 24, rx: 4 }), s("text", { x, y: y + 124, "text-anchor": "middle" }, t));
    return s("g",
      s("path", { class: "ring one", d: P.ring(CL, cy, rx, ry) }), !hideRight && s("path", { class: "ring two", d: P.ring(CR, cy, rx, ry) }),
      (hideRight ? [z.left.words] : [onlyL])[0].map((w, i, a) => { const dy = (i - (a.length - 1) / 2) * 25; return row([w], hideRight ? 100 : M0 - bend(dy) - 2, dy); }),
      !hideRight && rows.map((r, i) => row(r, M0 + bend((i - 1) * 26) - 3, (i - 1) * 26)),
      !hideRight && z.both.slice(0, 1).map((w) => { const n = [...w].length * 20 + 12; return s("g.hit", s("rect", { x: M0 - n / 2, y: cy - 22, width: n, height: 30, rx: 4 }), s("text", { class: "big", x: M0, y: cy + 1, "text-anchor": "middle" }, w), s("text", { class: "num", x: M0, y: cy + 24, "text-anchor": "middle" }, pc(z.p))); }),
      names && [tag(CL - 26, names[0], names[2], "one"), !hideRight && tag(CR + 26, names[1], names[3], "two")]);
  };

  /** 棚の壁 (横24 × 縦16) と、その下の2つの輪。
      set(z, { open 棚を開ける, tall 壁を大きく見せる, rings 輪を出す, hideRight, names: [左の名札, 右の名札, 左の役割が分かった, 右も分かった] }) */
  const shelfWall = () => {
    const W = 351, COL = 24, GX = W / COL, P = M.pen("wall"), col = (n) => SEAT[n] % COL, row = (n) => Math.floor(SEAT[n] / COL);
    const cells = Array.from({ length: 384 }, (_, n) => s("rect", { x: col(n) * GX + 1.1, width: GX - 2.2, rx: 1.4 })), top = s("g"), under = s("g"), svg = M.sketch(W, 100, { label: "棚の壁" }, s("g.cells", cells), under, top), el = h("div.l-layers-wall", svg);
    return {
      el,
      set(z, { open = false, tall = false, rings = false, hideRight = false, names = null } = {}) {
        const GY = tall ? 14.6 : 8.3, HW = 16 * GY, at = (n) => [(col(n) + 0.5) * GX, (row(n) + 0.5) * GY], Y = HW + 15, full = rings ? Y + (names ? 133 : 114) : HW;
        cells.forEach((c, n) => { const v = open ? z.open[n] : 0, on = v > 0.05; c.setAttribute("y", row(n) * GY + 0.9); c.setAttribute("height", GY - 1.8); c.classList.toggle("open", on); c.style.transform = on ? `scale(${(1.08 + Math.min(0.34, v * 0.1)).toFixed(2)})` : ""; c.style.opacity = on ? Math.min(1, 0.4 + v * 0.24).toFixed(2) : ""; });
        svg.setAttribute("viewBox", `0 0 ${W} ${full}`); svg.setAttribute("height", full);
        const two = (rings ? [[z.left, 100, "one"], ...(hideRight ? [] : [[z.right, 251, "two"]])] : []).map(([q, x, side]) => [...at(q.n), x, side]), box = (cx, cy, m) => s("rect", { class: "pick", x: cx - GX / 2 - m, y: cy - GY / 2 - m, width: GX + 2 * m, height: GY + 2 * m, rx: 4 });
        put(under, two.map(([cx, cy, x, side]) => { const d = P.line(cx, cy + GY / 2 + 4, x, Y + 2); return [s("path", { class: "gap", d }), s("path", { class: "lead " + side, d })]; }), two.map(([cx, cy, , side]) => s("g", { class: side }, box(cx, cy, 0), box(cx, cy, 3.4))));
        put(top, rings && venn(z, Y, { hideRight, names }));
        svg.setAttribute("aria-label", !open ? "3層目のMLPの棚384個。どれも閉じている" : `「${z.text}」で、384個の棚のうち${z.count}個が開いた。` + (rings ? `左の棚が後押しする言葉は${z.left.words.join("、")}。` + (hideRight ? "" : `右の棚は${z.right.words.join("、")}。両方にあるのは${z.both.join("、")}`) : ""));
      },
    };
  };
  /** まとめの図: 壁の一部と、2つの棚の輪 */
  const twoShelves = (z, names) => {
    const G = 351 / 24, on = [6, 17];
    return M.sketch(351, 184, { label: `${names[0]}と${names[1]}。両方が後押しする言葉は、${z.both.join("、")}` },
      s("g.cells", Array.from({ length: 48 }, (_, n) => { const x = n % 24, y = n < 24 ? 0 : 1; return s("rect", { class: y && on.includes(x) ? "open" : null, x: x * G + 1.1, y: 2 + y * 11, width: G - 2.2, height: 9.2, rx: 1.4 }); })),
      on.map((x, i) => [s("path", { class: "lead " + ["one", "two"][i], d: `M${(x + 0.5) * G} 27V47` }), s("g", { class: ["one", "two"][i] }, s("rect", { class: "pick", x: x * G, y: 12.8, width: G, height: 9.6, rx: 2 }), s("rect", { class: "pick", x: x * G - 3, y: 9.5, width: G + 6, height: 16, rx: 4 }))]), venn(z, 46, { names }));
  };
  /** いまいる所: 小さな建物の、3層目のMLP。その部屋から、下の壁へ広がる */
  const zoomIn = () => {
    const P = M.pen("zoom"), X = 62, Y = 6, room = (l, r) => ({ x: X + 6 + r * 66, y: Y + 5 + (2 - l) * 22, width: 58, height: 14, rx: 2 });
    return h("div.l-layers-wall", { style: "margin-bottom:-10px" }, M.sketch(351, 88, { label: "3層目のMLPの部屋を、大きく見る" },
      s("path", { class: "beam", d: `M${X + 72} 25L1 88H350L${X + 130} 25Z` }), s("path", { class: "soft thin", d: `M${X + 72} 25L1 88M${X + 130} 25L350 88` }),
      s("rect", { class: "house", x: X, y: Y, width: 136, height: 67, rx: 3 }), [1, 2].map((k) => s("path", { class: "soft thin", d: P.line(X, Y + 22.3 * k, X + 136, Y + 22.3 * k) })),
      [0, 1, 2].flatMap((l) => [0, 1].map((r) => s("rect", { class: "cell" + (l === 2 && r ? " here" : ""), ...room(l, r) }))),
      s("path", { class: "thin", d: P.line(X + 134, 18, X + 158, 18) }), s("text", { class: "mid", x: X + 164, y: 24 }, "3層目のMLP")));
  };

  /* ------------------------------------------------ 4節の部品: 行 = 事実、列 = 棚、丸 = その棚が支えている大きさ */

  /** 並べる棚 (3層目の番号) と、答え。棚は、3層目の384個を1つずつ空にして、「市場」が大きく下がった6つ */
  const SIX = [183, 15, 90, 319, 307, 16];
  const FACTS = [["美咲", "home"], ["美咲", "pet"], ["美咲", "food"], ["美咲", "job"], ["花子", "home"], ["太郎", "home"]];
  /** 同じ「市場」を、別の言い方で聞く。学習データには、どちらの言い方も300回あまり出てくる */
  const AGAIN = "美咲の家の近くには", WAY = FACTS.length;
  /** 棚を空にした写しで、6つの答えと、別の聞き方の答えの確率を読む。read([空にする棚の番号]) → [答えの確率] */
  const prober = (model, tok) => {
    const work = model.clone(), d = model.cfg.d, facts = M.data.world.facts, kept = new Map();
    const qs = [...FACTS.map(([who, key]) => [who + ASK.find((a) => a[0] === key)[2], facts[who][key]]), [AGAIN, facts[FACTS[0][0]].home]].map(([ask, word]) => ({ ask, word, ids: enc(tok, ask) }));
    return { words: qs.map((q) => q.word), asks: qs.map((q) => q.ask), read(out) {
      const k = [...out].sort().join();
      if (!kept.has(k)) {
        const to = work.w.blocks[2].down, from = model.w.blocks[2].down;
        for (const n of SIX) { if (out.includes(n)) to.fill(0, n * d, n * d + d); else to.set(from.subarray(n * d, n * d + d), n * d); }
        kept.set(k, qs.map((q) => { const P = M.softmax(work.run(q.ids).logits), at = tok.id.get(q.word); return { p: P[at] }; }));
      }
      return kept.get(k);
    } };
  };
  const dotSize = (drop) => (drop < 0.012 ? 0 : 5.4 * Math.sqrt(drop * 100));

  /** 1枚目の絵: 美咲は市場のそばの家を出たのに、豆LLMの答えは「市場」のまま。p: その確率 */
  const moving = (p) => {
    const P = M.pen("move"), G = 158, one = (cls, ...d) => s("path", { class: cls || null, d: d.join("") }), word = (x, y, t, cls, a = "middle") => s("text", { x, y, class: cls, "text-anchor": a }, t);
    const house = (x, cls) => one(cls, P.line(x, G, x, G - 40), P.line(x + 54, G, x + 54, G - 40), P.line(x - 8, G - 34, x + 27, G - 68), P.line(x + 62, G - 34, x + 27, G - 68), P.line(x + 20, G, x + 20, G - 22), P.line(x + 20, G - 22, x + 35, G - 22), P.line(x + 35, G - 22, x + 35, G));
    const stall = [[0, 1, 2, 3].map((k) => s("path", { class: k % 2 ? "paper" : "amount", d: `M${16 + k * 15} ${G - 88}h15l${[-3, -1, 1, 3][k] + 3} 26h-19z` })), one("", P.line(16, G - 88, 76, G - 88), P.line(16, G - 88, 9, G - 62), P.line(76, G - 88, 83, G - 62), P.line(9, G - 62, 83, G - 62), P.line(17, G - 62, 17, G), P.line(75, G - 62, 75, G), P.line(17, G - 24, 75, G - 24)), [28, 40, 52, 64].map((x) => one("thin", P.ring(x, G - 30, 5, 5)))];
    const cart = [one("", P.rect(192, G - 27, 58, 9), P.line(250, G - 23, 264, G - 31), P.ring(221, G - 9, 9, 9)), s("rect", { class: "paper", x: 197, y: G - 49, width: 23, height: 21 }), one("", P.rect(197, G - 49, 23, 21), P.rect(223, G - 43, 20, 15), P.line(208, G - 49, 208, G - 28)), one("soft thin", P.line(180, G - 24, 166, G - 24), P.line(184, G - 12, 172, G - 12))];
    const rub = s("g", { transform: "translate(318 212) rotate(-28)" }, s("rect", { class: "paper", x: -20, y: -10, width: 40, height: 20, rx: 3 }), s("rect", { class: "shade", x: -4, y: -10, width: 24, height: 20, rx: 2 }), one("", P.rect(-20, -10, 40, 20), P.line(-4, -10, -4, 10)));
    return M.sketch(351, 286, { label: `美咲は、市場のそばの家から引っこした。でも豆LLMは、「美咲の家は」の続きを「市場」${pc(p)}と答える` },
      one("", P.line(2, G + 1, 349, G + 1)), stall, word(46, G + 20, "市場", "small"), house(98, "old"), cart, word(222, G - 64, "美咲"), one("", P.through([[136, G - 74], [174, G - 101], [222, G - 108], [268, G - 101], [300, G - 78]]), P.head(303, G - 75, 0.68, 0.73, 10)), house(286),
      s("rect", { class: "given", x: 3, y: 231, width: 104, height: 42, rx: 5 }), word(55, 258, "美咲の家は", "ai"), one("", P.line(110, 252, 128, 252), P.head(130, 252, 1, 0, 8)), M.stroke(P.hatch(134, 230, 65, 44, 6.5), "thin soft"), s("rect", { class: "paper", x: 139, y: 235, width: 55, height: 34, rx: 4 }), M.stroke(P.rect(134, 230, 65, 44)), s("g.bean", { transform: "translate(157 236)" }, [...M.bean().childNodes]), word(166.5, 264, "豆LLM", "small"), one("", P.line(202, 252, 217, 252), P.head(219, 252, 1, 0, 8)),
      s("rect", { class: "said", x: 226, y: 229, width: 122, height: 46, rx: 5 }), s("rect", { class: "amount", x: 227.4, y: 230.4, width: 119 * p, height: 43.2, rx: 4 }), word(238, 259, "市場", "big", "start"), word(338, 258, pc(p), "num", "end"), rub);
  };

  /** 支えの図。set({ now 確率, base はじめの確率, drops: [棚][答え] の下がり幅, out 空にした棚, live 押せる, way 棚はそのままで、2つの聞き方の「市場」を比べる ("ask" 答えを見せる前 / "tell" 見せたあと) }) */
  const support = (words, asks, onPress) => {
    const heads = SIX.map((n, i) => h("button.l-layers-lid", { type: "button", onclick: () => onPress(n) }, h("i")));
    const rows = words.slice(0, WAY).map((w, k) => { const fill = h("i.fill"), was = h("i.was"), num = h("b"), name = h("span", w), dots = SIX.map(() => h("i.dot")); return { fill, was, num, name, dots, el: h("div.l-layers-fact", { class: k ? null : "aim" }, h("div.l-layers-plate", fill, was, name, num), dots.map((x) => h("div.cell", x))) }; });
    const cap = (t, how) => h("div.l-layers-group", { class: how }, F.cap(t));
    const ways = [0, WAY].map((k) => { const fill = h("i.fill"), was = k ? null : h("i.was"), num = h("b"), name = h("span"), bar = h("div.l-layers-plate", fill, was, name, num); return { k, fill, was, num, name, bar, el: h("div", h("p", asks[k]), bar) }; });
    const lead = cap("美咲の家", "first"), el = h("div.l-layers-grid", { role: "group" }, h("div.l-layers-fact.head", lead, heads), rows[0].el, cap("美咲の動物・食べ物・仕事"), rows.slice(1, 4).map((r) => r.el), cap("花子の家・太郎の家"), rows.slice(4).map((r) => r.el), h("div.l-layers-ways", ways.map((x) => x.el)));
    return {
      el,
      set({ now, base, drops, out = [], live = false, way = null }) {
        el.classList.toggle("ways", !!way); lead.firstChild.textContent = way ? "棚はそのまま" : "美咲の家";
        for (const x of ways) {
          const p = now[x.k].p, n = Math.round(p * 100), wait = way !== "tell" && x.k === WAY;
          x.bar.classList.toggle("wait", wait); x.fill.style.width = (wait ? 0 : p * 100) + "%"; x.num.textContent = wait ? "" : n + "%"; x.name.textContent = wait ? "？" : words[x.k]; x.name.classList.toggle("gone", !wait && n < 10);
          if (x.was) x.was.style.left = base[x.k].p * 100 + "%";
        }
        rows.forEach((r, k) => {
          const p = now[k].p, n = Math.round(p * 100);
          r.fill.style.width = p * 100 + "%"; r.was.style.left = base[k].p * 100 + "%"; r.num.textContent = n + "%"; r.name.classList.toggle("gone", n < 10);
          r.dots.forEach((x, i) => { const s0 = drops[i] ? dotSize(drops[i][k]) : 0; x.style.width = x.style.height = s0 + "px"; x.classList.toggle("empty", out.includes(SIX[i])); });
        });
        heads.forEach((b, i) => { const gone = out.includes(SIX[i]); b.disabled = !live; b.setAttribute("aria-pressed", String(gone)); b.setAttribute("aria-label", `左から${i + 1}番目の棚。${gone ? "空にしてある" : "中身がある"}。` + (drops[i] ? `空にすると、市場が${Math.round(drops[i][0] * 100)}、馬が${Math.max(0, Math.round(drops[i][1] * 100))}ポイント下がる` : "")); });
        const shown = way ? [0, ...(way === "tell" ? [WAY] : [])] : rows.map((_, k) => k);
        el.setAttribute("aria-label", (way ? "棚はそのままで、2つの聞き方を比べる。" : "6つの棚が支える、6つの答え。") + shown.map((k) => `${asks[k]}、${words[k]}${Math.round(now[k].p * 100)}%`).join("。"));
      },
    };
  };
  /** まとめの図: 横のひと並び = 1つの事実を支える棚、縦のひと並び = 1つの棚が支える事実 */
  const crossFigure = (words, drops) => {
    const P = M.pen("cross"), X0 = 112, G = 41, Y0 = 52, R = 30, x = (i) => X0 + G * i, y = (k) => Y0 + R * k;
    return M.sketch(351, 172, { label: "横に見ると、1つの事実「市場」を6つの棚が支える。縦に見ると、1つの棚が美咲の4つの事実を支える" },
      SIX.map((_, i) => [s("path", { class: "soft thin", d: `M${x(i)} 24V${y(3) + 13}` }), s("rect", { class: "lid", x: x(i) - 12, y: 4, width: 24, height: 19, rx: 3 })]),
      words.slice(0, 4).map((w, k) => [s("text", { class: "mid" + (k ? "" : " shu"), x: 72, y: y(k) + 6, "text-anchor": "end" }, w), SIX.map((_, i) => { const r = dotSize(drops[i][k]) * 0.46; return r > 0 && s("circle", { class: k ? "dot" : "dot aim", cx: x(i), cy: y(k), r }); })]),
      s("path", { class: "shu", d: P.ring((x(0) + x(5)) / 2, y(0), 126, 20) }), s("path", { d: P.ring(x(2), (y(0) + y(3)) / 2 + 1, 19, 66) }));
  };

  /* ------------------------------------------------ 5節の部品: 重み1個を1粒とした、体積の正しい箱 */

  /** 重みの数。層の中 = 注意機構 4×次元×次元 + MLP 8×次元×次元。表 = 言葉の表と位置の表 (と、値の大きさをそろえる少しの数) */
  const inLayers = (d, L) => 12 * d * d * L, tables = (vocab, ctx, d, L) => (vocab + ctx) * d + (2 * L + 1) * d;
  const GPT2 = { vocab: 50257, ctx: 1024, d: 768, L: 12 };
  /** 斜めから見た箱の面。手前の下の角が (cx, by)、底の一辺 d、高さ h、床からの高さ z、1粒が k ピクセル */
  const box3 = (cx, by, d, h, k, z = 0) => {
    const a = d * k * 0.866, b = (d * k) / 2, y = by - z * k, F = [cx, y], R = [cx + a, y - b], L = [cx - a, y - b], B = [cx, y - 2 * b], up = ([p, q]) => [p, q - h * k];
    return { left: [F, L, up(L), up(F)], right: [F, R, up(R), up(F)], top: [up(F), up(R), up(B), up(L)], edge: [F, R, up(R), up(B), up(L), L] };
  };
  const poly = (pts, cls) => s("path", { class: cls, d: "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z" });
  /** モデル1つ分の箱。1つの層が、厚さ12の板。base: いちばん下の、表の板の厚さ */
  const block = (cx, by, d, L, k, base = 0) => {
    const slab = (h, z, cls) => { const b = box3(cx, by, d, h, k, z); return [poly(b.left, "sideL " + cls), poly(b.right, "sideR " + cls), poly(b.top, "lid3 " + cls)]; };
    return s("g", base ? slab(base, 0, "table") : null, Array.from({ length: L }, (_, l) => slab(12, base + 12 * l, "whole")));
  };
  /** 1億2,434万 / 39万 */
  const countName = (n) => (n >= 1e8 ? `${Math.floor(n / 1e8)}億${fmt.int(Math.round((n % 1e8) / 1e4))}万` : `${fmt.int(Math.round(n / 1e4))}万`);

  /* ------------------------------------------------ 確認テストの図 */

  /** 1節の建物を、棒だけにした図。値は「市場で花子は丸い」を豆LLMに読ませたもの */
  const lensFigure = () => {
    const P = M.pen("lens"), rows = [["3層目", "りんご", 0.82, "var(--shu)"], ["2層目", "木の実", 0.27, "var(--oudo)"], ["1層目", "石", 0.37, "var(--pencil2)"]];
    return h("div.l-layers-lens", M.sketch(300, 112, { label: "層ごとの1位。1層目は石37%、2層目は木の実27%、3層目はりんご82%" },
      s("path", { d: P.line(12, 108, 12, 8) + P.head(12, 6, 0, -1, 9) }),
      rows.map(([l, w, p, c], i) => { const y = 6 + i * 35; return [s("text", { x: 24, y: y + 20 }, l), s("rect", { x: 72, y, width: 270 * p, height: 28, rx: 3, style: `fill:color-mix(in srgb, ${c} 45%, var(--sheet));stroke:${c}` }), s("text", { class: "mid", x: 81, y: y + 20 }, w), s("text", { class: "num", x: 72 + 270 * p - (p > 0.5 ? 40 : -8), y: y + 19, style: p > 0.5 ? "fill:var(--ink)" : null }, pc(p))]; })));
  };
  /** 閉じた棚1つと、それが後押しする4つの言葉 */
  const wordRing = (words) => { const P = M.pen("w" + words[0]); return h("div.l-layers-lens", M.sketch(280, 46, {}, s("rect", { class: "shut", x: 3, y: 15, width: 22, height: 16, rx: 3 }), s("path", { d: P.line(26, 23, 41, 23) }), s("path", { class: "ring", d: P.ring(160, 23, 118, 20) }), s("text", { class: "mid", x: 160, y: 29, "text-anchor": "middle" }, words.join(" ")))); };

  M.lesson("layers", {
    keywords: ["Transformer", "層", "MLP"],
    goals: ["予想が、層を通るたびに仕上がる流れを説明できる", "層の中の、注意機構とMLPの役割を言える", "1つの事実だけを消すのが難しい理由を説明できる"],
    tomorrow: ["急ぐときは、短い返事を頼む。1トークン書くたびに、全部の層を通るから。", "正確さが要る事実は、AIの記憶に頼らず、資料を渡して答えさせる。", "消したくなる情報は、学習に使う前に外す。あとから、それだけを消すのは難しい。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "tower",
        title: "予想は、層ごとに書きかわる",
        figure: "3つの層の建物",
        cards: [
          { kind: "see", say: "小さな本物のモデル「豆LLM」です。文は3つの[[layer|層]]を通って、続きの予想になります。" },
          { kind: "guess", key: "first", say: "出口の予想は「りんご」が1位。1層目を出たときの1位は、どれでしょう。", options: ["りんご", "石", "木の実"] },
          { kind: "touch", say: "エレベーターを引き上げてください。帯の幅は、その高さで読んだ確率です。", goals: [{ id: "apple", t: "りんごが1位になる高さを探す" }] },
          { kind: "touch", say: "旗は、1位が決まった層に立ちます。場所を替えて、探してください。", goals: [{ id: "one", t: "1層目で決まる場所" }, { id: "two", t: "2層目で決まる場所" }] },
          { kind: "got", say: "予想は、<mark>層を通るたびに書きかわり</mark>、上の層で場所に合う言葉になりました。", sub: "途中の層を読む方法が、[[logitlens|ロジットレンズ]]です。", big: { as: "partly", t: "GPT-2でも、上の層ほど答えに近づきました（2020年）。うまく読めないモデルもあります。" }, work: "1トークン書くたびに、全部の層を通ります。急ぐときは、短い返事を頼みます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, kept = new Map(), get = (p) => { if (!kept.has(p)) kept.set(p, climb(model, tok, p)); return kept.get(p); };
          const G = (ctx.state.tower ??= { t: null, place: "市場", seen: [] }), HOME = "市場";
          let run = 0;
          const b = tower((t) => { G.t = t; hear(); });
          const line = h("p.l-layers-ask"), chips = h("div.l-layers-chips", { role: "group", "aria-label": "場所" }), sum = M.sketch(351, 196, { label: "" }), three = h("div.l-layers-tower", sum);
          const el = F.scene("layers-tower", b.el, line, chips, three);
          const say = (p) => put(line, "ある日、花子は", h("b", p), "へ行きました。", h("br"), h("b", p), "で花子は", h("i", LAST));
          /* さわる1: 結果の文は、エレベーターの高さだけから決める */
          function hear() {
            if (ctx.at !== 2 || G.t == null) return;
            const c = get(HOME), t = G.t, w = c.words[rowAt(c, t).top], p = c.floor;
            if (w === p[3].w) ctx.done("apple");
            if (t > 2.98) ctx.result("出口は", h("b", `${p[3].w} ${pc(p[3].p)}`), `。1層目は${p[1].w}、2層目は${p[2].w}で、層ごとに替わりました。`);
            else if (w === p[3].w) ctx.result("3層目に入ると、すぐ", h("b", p[3].w), `に替わりました。2層目を出たときの1位は、${p[2].w}でした。`);
            else ctx.result(h("i", t < 0.02 ? "入口" : t <= 1 ? "1層目" : t <= 2 ? "2層目" : "3層目"), "の、この高さでは", h("b", w), t > 2 ? "が1位です。りんごの帯が、太くなり始めました。" : "が1位です。りんごの帯は、まだ細いままです。");
          }
          const tell = (k) => {
            const r = rowAt(get(HOME), 1), stone = h("b", `石 ${pc(r.p[1])}`), apple = pc(r.p[3]);
            if (k === 1) ctx.result("予想どおり、1位は", stone, `です。市場らしいりんごは、まだ${apple}です。`);
            else if (k === 0) ctx.result("1位は", stone, "。りんごは、まだ", h("b", apple), "です。市場らしさは、もっと上で出ます。");
            else ctx.result("木の実は2位で", h("b", pc(r.p[2])), "。1位は", stone, "でした。りんごの帯は、まだ細いままです。");
          };
          /* さわる2: 結果の文とめあては、見た場所から決める */
          const hearPlace = () => {
            for (const p of G.seen) { const z = get(p).set; if (z === 1) ctx.done("one"); if (z === 2) ctx.done("two"); }
            if (!G.seen.length) return ctx.result();
            const c = get(G.place), w = h("b", c.floor[3].w), p = h("i", c.place), next = c.rows[c.rows.length - 1].p.map((v, k) => [v, c.words[k]]).filter((x) => x[1] !== c.floor[3].w).sort((a, b) => b[0] - a[0])[0];
            if (c.set === 1) ctx.result(p, "は、1層目で", w, "が1位になり、最後まで変わりません。");
            else if (c.set === 2) ctx.result(p, "は、2層目で", w, "に替わり、そのまま出口へ進みました。");
            else if (c.floor[3].p - next[0] < 0.1) ctx.result(p, "は、3層目でようやく", h("b", `${c.floor[3].w} ${pc(c.floor[3].p)}`), `が1位です。${next[1]}も${pc(next[0])}で、ほぼ同じです。`);
            else ctx.result(p, "は、3層目でようやく", w, `が1位になりました。1層目の1位は「${c.floor[1].w}」でした。`);
          };
          const row = () => {
            const at = [...chips.children].indexOf(document.activeElement);
            put(chips, PLACES.map((p) => h("button.f-tk", { type: "button", class: "press", "aria-pressed": String(p === G.place), onclick: () => go(p) }, p)));
            if (at >= 0) chips.children[at].focus({ preventScroll: true });
          };
          const go = async (p) => {
            const me = ++run;
            G.place = p; row(); say(p); ctx.result(); b.set(get(p), 0);
            if (!(await b.rise(0, 3, 900, () => me === run && !ctx.signal.aborted))) return;
            if (!G.seen.includes(p)) G.seen.push(p);
            hearPlace();
          };
          return {
            el,
            to(i) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              b.el.hidden = line.hidden = i === 4; chips.hidden = i !== 3; three.hidden = i !== 4;
              if (i < 3) say(HOME);
              if (i === 0) { b.set(get(HOME), 0, { shut: true }); M.sleep(M.calm() ? 0 : 350).then(() => alive() && b.rise(0, 3, 1100, alive)); }
              if (i === 1) { const k = ctx.guess("first"); b.set(get(HOME), k == null ? 0 : 1, { ask: 1, known: true }); if (k != null) tell(k); }
              if (i === 2) { b.set(get(HOME), G.t ?? 1, { drag: true, known: true }); hear(); }
              if (i === 3) { if (G.place !== HOME && !G.seen.includes(G.place)) G.seen.push(G.place); say(G.place); row(); b.set(get(G.place), 3); hearPlace(); } // 上る途中で離れても、戻れば終わりの図が出る
              if (i === 4) { const c = ["川", "森", "市場"].map(get); put(sum, c.map((x, k) => hut(x, 6 + k * 119))); sum.setAttribute("aria-label", c.map((x) => `${x.place}は${x.set}層目で「${x.floor[3].w}」に決まる`).join("。")); }
            },
            async pick(key, k) { const me = ++run; if (await b.rise(0, 1, 1000, () => me === run && !ctx.signal.aborted)) tell(k); },
          };
        },
        more: { title: "層の途中の帯は、何の値か", html: `<p>1つの層は、2つの部品でできています。図の帯は、部品の結果を少しずつ足しながら読んだ予想です。モデルが次の層へ渡すのは、足し終わった値だけです。</p>
<p>「丸いりんご」は、学習データに一度も出てきません。「丸い」の次は、木の実が579回、石が540回でした。市場と「丸い」を組み合わせて出した予想です。</p>` },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "parts",
        title: "層の中の、2つの部品",
        figure: "層の2つの部屋",
        cards: [
          { kind: "see", say: "どの層も、部品は2つです。左が[[attention|注意機構]]、右が[[mlp|MLP]]です。" },
          { kind: "guess", key: "stop", say: "1層目のMLPだけを止めて、続きを書かせます。どんな文になるでしょう。", options: ["同じ文", "別の話", "崩れた文"] },
          { kind: "touch", say: "部品を押すと止まります。左の列と右の列で、文の変わり方を見比べてください。", goals: [{ id: "forget", t: "海を忘れる部品" }, { id: "crack", t: "言葉が崩れる部品" }] },
          { kind: "got", say: "注意機構が<mark>前のトークンから材料を集め</mark>、MLPが<mark>次のトークンの予想へ書きかえます</mark>。", sub: "結果は元の値に足します（[[residual|残差接続]]）。層の積み重ねが[[transformer|Transformer]]です。", big: { as: "same", t: "GPT-3も、注意機構とMLPの組を96個重ねた作りです（2020年）。" }, work: "注意機構が集められるのは、渡した文章の中だけです。必要な材料は、プロンプトに書きます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, plain = goOn(model, tok, null), kept = new Map(), get = (k) => { if (!kept.has(k)) kept.set(k, goOn(model, tok, k, plain)); return kept.get(k); };
          const G = (ctx.state.parts ??= { off: null, seen: [] }), FIRST = "mlp0";
          let run = 0;
          const b = rooms((k) => press(k)), up = h("div.l-layers-lines"), base = h("p.l-layers-base", SEA), sum = h("div.l-layers-floor");
          const el = F.scene("layers-parts", up, b.el, base, sum);
          const lines = (off, fresh) => put(up, h("span.f-cap", "ふだん"), written(plain, fresh && !off), h("span.f-cap", "止めると"), off ? written(get(off), fresh) : h("p.l-layers-said.wait", ctx.at === 0 ? "" : "？"));
          const tell = (k) => {
            const w = h("b", "「太郎」をくり返すだけ");
            if (k === 2) ctx.result("予想どおり、言葉が崩れました。", w, "で、次の言葉へ進めません。");
            else if (k === 1) ctx.result("話どころか、文になりません。", w, "で、次の言葉へ進めません。");
            else ctx.result("1つ止めただけで、文になりません。", w, "で、次へ進めません。");
          };
          /* さわる: 結果の文・部屋の記録・めあてを、試した部屋の一覧から決める */
          const hear = () => {
            const seen = G.seen.map((k) => [k, get(k)]), cracks = seen.filter(([, r]) => r.broken).length;
            if (G.seen.includes("att0")) ctx.done("forget");
            ctx.count("crack", `${cracks}/3`);
            if (cracks === 3) ctx.done("crack");
            const k = G.off, r = k && get(k), who = k && h("i", nameOf(k));
            if (!k) return ctx.result();
            if (r.same) ctx.result(who, "なしでも、", h("b", "ふだんと同じ文"), "でした。ほかの部品で足りました。");
            else if (k === "att0") ctx.result(who, "なしでは、海の話を忘れて", h("b", "森へ行きました"), "。言葉は崩れません。");
            else if (!r.broken) ctx.result(who, "なしでは、貝が", h("b", r.word), "に替わりました。言葉は崩れません。");
            else ctx.result(who, "なしでは、", h("b", r.telling.join("・")), "と、学習データに一度もない並びが出ます。");
          };
          const press = async (k) => {
            const me = ++run, alive = () => me === run && !ctx.signal.aborted;
            G.off = G.off === k ? null : k;
            b.set({ off: G.off, seen: new Map(G.seen.map((x) => [x, get(x)])), live: true });
            if (!G.off) { lines(null); hear(); return; }
            ctx.result(); lines(null);
            if (!(await b.ride(alive, 520))) return;
            if (!G.seen.includes(k)) G.seen.push(k);
            settle(true);
          };
          const settle = (fresh) => { b.set({ off: G.off, seen: new Map(G.seen.map((x) => [x, get(x)])), live: true }); lines(G.off, fresh); hear(); };
          return {
            el,
            to(i) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              up.hidden = b.el.hidden = base.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 0) { b.set({}); put(up, h("span.f-cap", "続きの文"), written(plain, true)); b.ride(alive); }
              if (i === 1) { const k = ctx.guess("stop"), done = k != null; b.set({ off: FIRST, seen: done ? new Map([[FIRST, get(FIRST)]]) : undefined }); lines(done ? FIRST : null); if (done) tell(k); }
              if (i === 2) { for (const k of [FIRST, G.off]) if (k && !G.seen.includes(k)) G.seen.push(k); settle(); }
              if (i === 3) put(sum, floorFigure());
            },
            async pick(key, k) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              if (!(await b.ride(alive, 700))) return;
              b.set({ off: FIRST, seen: new Map([[FIRST, get(FIRST)]]) }); lines(FIRST, true); tell(k);
            },
          };
        },
        more: { title: "MLPを止めると同じ言葉が続く理由", html: `<p>値の通り道には、いま読んだ言葉がそのまま流れています。1節の入口の予想が「丸い」だったのは、そのためです。MLPを止めると書きかえが足りず、同じ言葉が出やすくなります。</p>
<p>42の書き出しで、続きを16トークンずつ書かせました。学習データにない言葉の並びは、注意機構を止めても出ません。MLPを止めると、1・2層目は全部、3層目は39の書き出しで出ました。</p>` },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "shelf",
        title: "MLPの棚を開ける",
        figure: "384個の棚の壁",
        cards: [
          { kind: "see", say: "3層目のMLPを、大きく見ます。壁に、384個の棚（ニューロン）が並んでいます。" },
          { kind: "guess", key: "many", say: "「太郎の仕事は」と読ませます。開く棚は、どれくらいでしょう。", options: ["ほぼ全部", "半分", "1割以下"] },
          { kind: "see", say: "輪の中は、開いた棚2つが後押しする言葉です。重なりが答えになりました。" },
          { kind: "guess", key: "stay", say: "聞くことを「好きな食べ物」に替えます。開いたままなのは、どちらの棚でしょう。", options: ["左の棚", "右の棚", "どちらも閉じる"] },
          { kind: "touch", say: "名前か、聞くことを替えてください。1つだけ替えると、片方の棚は開いたままです。", goals: [{ id: "ask", t: "右の棚の役割を探す" }, { id: "hill", t: "重なりを「山」に" }] },
          { kind: "got", say: "棚（ニューロン）は、決まった話で開き、<mark>関係する言葉を後押しします</mark>。", sub: "役割を一言で言える棚は、一部だけです。", big: { as: "partly", t: "Claude 3 Sonnetの研究では、棚の組み合わせ（特徴）を単位に調べました（2024年）。" }, work: "モデルの中に、名簿はありません。正確さが要る事実は、資料を渡して答えさせます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, kept = new Map(), get = (w, a) => { const k = w + a; if (!kept.has(k)) kept.set(k, askShelf(model, tok, w, a)); return kept.get(k); };
          const G = (ctx.state.shelf ??= { who: "太郎", ask: "食べ物", seen: ["太郎仕事", "太郎食べ物"], last: null });
          let run = 0;
          const wall = shelfWall(), zoom = zoomIn(), line = h("p.l-layers-ask"), chips = h("div.l-layers-pair"), sum = h("div.l-layers-wall");
          const el = F.scene("layers-shelf", line, chips, zoom, wall.el, sum);
          const saw = (w, a) => G.seen.includes(w + a);
          /** 名札: 聞くことを替えても残った棚は人の棚、名前を替えても残った棚は聞くことの棚 */
          const names = (z) => { const who = ASK.filter((a) => saw(z.who, a[1])).length > 1, ask = WHO.every((w) => saw(w[0], z.ask)); return [who ? z.who + "の棚" : "左の棚", ask ? z.ask + "の棚" : "右の棚", who, ask]; };
          const title = (z) => put(line, h("b", z.who), z.text.slice(z.who.length));
          const first = () => get("太郎", "仕事"), second = () => get("太郎", "食べ物");
          const tellMany = (k) => {
            const n = h("b", `${first().count}個だけ`), rest = 384 - first().count;
            if (k === 2) ctx.result("予想どおり、384個のうち", n, "です。話に合う棚だけが開きます。");
            else ctx.result(k === 1 ? "半分より、ずっと少ない" : "開いたのは、384個のうち", n, `でした。ほかの${rest}個は、閉じたままです。`);
          };
          const tellStay = (k) => {
            const w = h("b", second().word);
            if (k === 0) ctx.result("予想どおりです。左は「太郎」の棚でした。重なりは", w, "に替わりました。");
            else if (k === 1) ctx.result("右は仕事の言葉の棚なので、閉じました。残った左は「太郎」の棚。重なりは", w, "です。");
            else ctx.result("閉じたのは右だけです。左は「太郎」の棚なので、残りました。答えは", w, "です。");
          };
          const pair = () => {
            const at = [...chips.querySelectorAll("button")].indexOf(document.activeElement), one = (t, on, go) => h("button.f-tk", { type: "button", class: "press", "aria-pressed": String(on), onclick: go }, t);
            put(chips, WHO.map(([w]) => one(w, w === G.who, () => ask(w, G.ask))), h("span", "の"), ASK.map(([, a]) => one(a, a === G.ask, () => ask(G.who, a))));
            if (at >= 0) chips.querySelectorAll("button")[at].focus({ preventScroll: true });
          };
          const hear = () => {
            const z = get(G.who, G.ask);
            const knows = ASK.some((a) => WHO.every((w) => saw(w[0], a[1]))); // 名前を替えても残ったので、右の棚の役割が分かった
            if (knows) ctx.done("ask");
            if (saw("健太", "家")) ctx.done("hill");
            if (!G.last) return ctx.result();
            if (G.last === "who") ctx.result("名前を替えても、右は開いたまま。", h("i", `「${z.ask}」の棚`), "です。重なりは", h("b", z.word), "。");
            else if (!knows) ctx.result("左は開いたままで、", h("i", `「${z.who}」の棚`), "です。名前を替えると、右の棚の役割が分かります。");
            else ctx.result("聞くことを替えても、左は開いたまま。", h("i", `「${z.who}」の棚`), "です。重なりは", h("b", z.word), "。");
          };
          const ask = (w, a) => {
            if (w === G.who && a === G.ask) return;
            run++;
            G.last = w === G.who ? "ask" : "who"; G.who = w; G.ask = a;
            if (!saw(w, a)) G.seen.push(w + a);
            const z = get(w, a);
            pair(); wall.set(z, { open: true, rings: true, names: names(z) }); hear();
          };
          return {
            el,
            to(i) {
              run++;
              line.hidden = i === 0 || i > 3; chips.hidden = i !== 4; zoom.hidden = i !== 0; wall.el.hidden = i === 5; sum.hidden = i !== 5;
              if (i === 0) wall.set(first(), { tall: true });
              if (i === 1) { const k = ctx.guess("many"); title(first()); wall.set(first(), { tall: true, open: k != null }); if (k != null) tellMany(k); }
              if (i === 2) { title(first()); wall.set(first(), { open: true, rings: true, names: ["左の棚", "右の棚"] }); }
              if (i === 3) { const k = ctx.guess("stay"), z = k == null ? first() : second(); title(z); wall.set(z, { open: true, rings: true, names: k == null ? ["左の棚", "右の棚"] : ["太郎の棚", "右の棚", true] }); if (k != null) tellStay(k); }
              if (i === 4) { pair(); const z = get(G.who, G.ask); wall.set(z, { open: true, rings: true, names: names(z) }); hear(); }
              if (i === 5) put(sum, twoShelves(first(), ["太郎の棚", "仕事の棚", true, true]));
            },
            async pick(key, k) {
              const me = ++run, alive = () => me === run && !ctx.signal.aborted;
              if (key === "many") { wall.set(first(), { open: true, tall: true }); await M.sleep(M.calm() ? 0 : 420); if (alive()) tellMany(k); return; }
              const z = second();
              wall.set(first(), { open: true, rings: true, hideRight: true, names: ["左の棚"] }); title(z);
              await M.sleep(M.calm() ? 0 : 380); if (!alive()) return;
              wall.set(z, { open: true, rings: true, hideRight: true, names: ["太郎の棚", "", true] });
              await M.sleep(M.calm() ? 0 : 480); if (!alive()) return;
              wall.set(z, { open: true, rings: true, names: ["太郎の棚", "右の棚", true] }); tellStay(k);
            },
          };
        },
        more: { title: "この2つの棚だけで、答えが決まるのか", html: `<p>決まりません。輪にしたのは、開いた棚のうち2つだけです。強く後押しする言葉から、人の棚は4語、聞くことの棚は8語を書きました。ほかの棚や注意機構の結果も足されて、答えになります。</p>
<p>4人に4つずつ聞くと、はっきり開いた棚は約100個。「この人」「この問い」のように役割を一言で言えたのは、3分の1ほどでした。Claude 3 Sonnetの研究も、1つのニューロンは多くの概念に関わる、と説明しています（2024年）。</p>` },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "erase",
        title: "1つの事実だけを消せるか",
        figure: "答えを支える棚",
        cards: [
          { kind: "see", say: "美咲が引っこしました。「美咲の家は市場」だけを、豆LLMから消せるでしょうか。" },
          { kind: "see", say: "上の四角は、3層目のMLPの棚から6つ。丸が大きいほど、その答えを強く支えています。" },
          { kind: "guess", key: "one", say: "いちばん大きな丸の棚を、空にします。美咲の4つの答えのうち、下がるのはどれでしょう。", options: ["市場だけ", "市場と馬", "4つとも"] },
          { kind: "touch", say: "上の棚を押すと、空になったり戻ったりします。市場だけを消してください。", goals: [{ id: "low", t: "市場を10%未満に" }, { id: "keep", t: "馬は50%以上のまま" }] },
          { kind: "guess", key: "again", say: "棚は空にしたまま、聞き方だけを替えます。続きは、どれでしょう。", options: ["市場", "別の場所", "場所は出ない"] },
          { kind: "got", say: "1つの事実は<mark>たくさんの棚に分かれ</mark>、棚の多くは<mark>いくつもの事実を支えます</mark>。", sub: "1つの聞き方で消えても、別の聞き方では、まだ答えが出ました。", big: { as: "partly", t: "公開モデルPythiaでも、覚えた文は消し切れず、全体の力も落ちました（2024年）。" }, work: "消したくなる情報は、渡す前に止めます。学習のあとで、それだけを消すのは難しいからです。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), probe = prober(model, ctx.tok), base = probe.read([]), G = (ctx.state.erase ??= { out: [] }), drops = [], AIM = 90, DONE = [90, 319, 307, 16];
          let run = 0, shown = { out: [], live: false };
          const fig = support(probe.words, probe.asks, (n) => press(n)), sum = h("div.l-layers-cross"), move = h("div.l-layers-move", moving(base[0].p)), el = F.scene("layers-erase", move, fig.el, sum);
          const draw = (o) => { shown = o; fig.set({ ...o, now: probe.read(o.out), base, drops }); };
          const val = (at, k) => Math.round(at[k].p * 100);
          const tell = (k) => {
            const a = probe.read([AIM]), m = h("b", `${val(base, 0)}→${val(a, 0)}%`), u = h("b", `${val(base, 1)}→${val(a, 1)}%`);
            if (k === 2) ctx.result("予想どおり、4つとも下がりました。市場は", m, "、馬も", u, "です。");
            else if (k === 0) ctx.result("市場は", m, "。けれど、馬も", u, "。柿とパン屋も、少し下がりました。");
            else ctx.result("市場が", m, "、馬が", u, "。柿とパン屋も、少し下がりました。");
          };
          /** 聞き方を替えるときの棚。市場を10%未満にできていれば、学ぶ人が空にした棚のまま。まだなら、4つを空にして見せる */
          const kept = () => (val(probe.read(G.out), 0) < 10 ? G.out : DONE);
          const tellAgain = (k) => {
            const m = h("b", `市場が${val(probe.read(kept()), WAY)}%`), only = "消えたのは、1つの聞き方の答えだけでした。";
            if (k === 0) ctx.result("予想どおり、", m, "です。", only);
            else if (k === 1) ctx.result("別の場所ではなく、", m, "。", only);
            else ctx.result(m, "で出ました。", only);
          };
          /* さわる: 絵・めあて・結果の文を、空にした棚の一覧 (G.out) だけから決める */
          const hear = () => {
            const at = probe.read(G.out), m = val(at, 0), u = val(at, 1), lost = at.slice(0, WAY).map((x, k) => (k ? val(base, k) - val(at, k) : -1)), most = lost.indexOf(Math.max(...lost));
            draw({ out: G.out, live: true });
            if (m < 10) ctx.done("low");
            if (m < 10 && u >= 50) ctx.done("keep");
            const mk = h("b", `市場は${m}%`);
            if (!G.out.length) ctx.result();
            else if (m < 10 && u >= 50 && most === 1) ctx.result(mk, "まで下がりました。けれど、", h("b", `馬も${lost[1]}ポイント`), `下がって${u}%です。`);
            else if (m < 10 && u >= 50) ctx.result(mk, `、馬は${u}%。けれど、`, h("b", `${probe.words[most]}が${lost[most]}ポイント`), "下がりました。");
            else if (m < 10) ctx.result(mk, `まで下がりましたが、馬も${u}%です。どれかの棚を戻してみてください。`);
            else if (u < 50) ctx.result(mk, `、馬も${u}%です。どれかを戻して、ほかの棚を試してください。`);
            else if (u < 60) ctx.result(mk, `、馬も${u}%です。市場の行だけに丸がある棚を、探してください。`);
            else ctx.result(mk, "です。丸が残っている棚が、まだ支えています。");
          };
          const press = (n) => { run++; G.out = G.out.includes(n) ? G.out.filter((x) => x !== n) : [...G.out, n]; hear(); };
          /* 丸の大きさ (棚を1つずつ空にしたときの、下がり幅)。計算できたら描き直す */
          M.slowly(SIX, (n) => probe.read([n]).map((x, k) => base[k].p - x.p), { signal: ctx.signal }).then((r) => { if (r) { drops.push(...r); draw(shown); } });
          return {
            el,
            to(i) {
              run++;
              move.hidden = i !== 0; fig.el.hidden = i === 0 || i === 5; sum.hidden = i !== 5;
              if (i < 2) draw({ out: [] });
              if (i === 2) { const k = ctx.guess("one"); draw({ out: k == null ? [] : [AIM] }); if (k != null) tell(k); }
              if (i === 3) hear();
              if (i === 4) { const k = ctx.guess("again"); draw({ out: kept(), way: k == null ? "ask" : "tell" }); if (k != null) tellAgain(k); }
              if (i === 5) put(sum, crossFigure(probe.words, SIX.map((n) => probe.read([n]).map((x, k) => base[k].p - x.p))));
            },
            async pick(key, k) {
              const me = ++run, again = key === "again";
              draw(again ? { out: kept(), way: "tell" } : { out: [AIM] });
              await M.sleep(M.calm() ? 0 : 550);
              if (me === run && !ctx.signal.aborted) (again ? tellAgain : tell)(k);
            },
          };
        },
        more: { title: "消えたあと、豆LLMは何と答えるか", html: `<p>市場が10%未満になると、「美咲の家は」の1位は「どこ」に替わります。学習データで「の家は」の続きは、6割が「どこ」でした。知らないと答えるようになったのではなく、別の続きが上がっただけです。</p>
<p>図の6つは、3層目の384個を1つずつ空にして、市場が大きく下がった棚です。16人の64の答えを見ながら選び直すと、まわりの下がりが3ポイント以内で済む11個の組もありました。それでも、「美咲の家の近くには」と聞くと、市場が98%で出ます。</p>` },
      },
      /* ---------------------------------------------------------------- 5節 (発展) */
      {
        id: "count",
        title: "大きさを決める、次元と層",
        figure: "重みを積んだ箱",
        deep: true,
        cards: [
          { kind: "see", say: "豆LLMの[[parameter|重み]]387,744個を、すき間なく積んだ箱です。縦と横が[[dimension|次元]]、高さが層です。" },
          { kind: "guess", key: "more", say: "重みが多く増えるのは、どちらでしょう。", options: ["層を2倍", "次元を2倍", "同じ"] },
          { kind: "touch", say: "破線は、GPT-2のいちばん小さい型です。つまみで、箱を合わせてください。", goals: [{ id: "fit", t: "破線の箱に合わせる" }] },
          { kind: "got", say: "重みは、層を2倍にするとほぼ2倍、<mark>次元を2倍にするとほぼ4倍</mark>です。", sub: "底の「表」は、言葉の表と[[position|位置の情報]]の表です。層と表を合わせて、[[transformer|Transformer]]の全体になります。", big: { as: "same", t: "GPT-3（2020年）は次元12,288、層96。同じ計算で、約1,750億個です。" }, work: "重みの数は、必要なメモリの目安です。多いほど賢いとは限りません。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), c = model.cfg, total = (d, L) => inLayers(d, L) + tables(c.vocab, c.ctx, d, L), thick = (d, L) => tables(c.vocab, c.ctx, d, L) / (d * d);
          const G = (ctx.state.box ??= { d: 0, L: 0, last: null }), DS = [96, 192, 384, 576, 768, 960], LS = [3, 6, 9, 12, 18, 24];
          let run = 0;
          const svg = M.sketch(351, 236, { label: "" }), stage = h("div.l-layers-box", svg);
          const size = ui.slider({ label: "次元", min: 0, max: 5, step: 1, value: G.d, show: (i) => String(DS[i]), onInput: (i) => turn("d", i) }), high = ui.slider({ label: "層", min: 0, max: 5, step: 1, value: G.L, show: (i) => String(LS[i]), onInput: (i) => turn("L", i) });
          const knobs = h("div.l-layers-knobs", size.el, high.el), el = F.scene("layers-count", stage, knobs);
          const view = (hh, label, ...kids) => { svg.setAttribute("viewBox", `0 0 351 ${hh}`); svg.setAttribute("height", hh); svg.setAttribute("aria-label", label); put(svg, ...kids); };
          const text = (cls, x, y, t, anchor = "middle") => s("text", { class: cls, x, y, "text-anchor": anchor }, t);
          const drawMame = () => {
            const k = 1.5, cx = 184, by = 246, base = thick(c.d, c.layers), P = M.pen("mame"), u = c.d * k, a = u * 0.866, L = cx - a, R = cx + a, z = (v) => by - u / 2 - v * k, top = base + 12 * c.layers;
            view(276, `豆LLMの重み${fmt.int(total(c.d, c.layers))}個を積んだ箱。縦と横が96次元、高さが3層。底の薄い板は、言葉と位置の表`, block(cx, by, c.d, c.layers, k, base),
              s("path", { class: "soft", d: P.line(L - 2, z(0) + 13, cx - 7, by + 11) + P.line(cx + 7, by + 11, R + 2, z(0) + 13) + P.line(L - 13, z(base), L - 13, z(top)) + P.line(L - 18, z(base), L - 8, z(base)) + P.line(L - 18, z(top), L - 8, z(top)) }),
              text("mid", cx - a / 2 - 10, by - u / 4 + 32, "96次元", "end"), text("mid", cx + a / 2 + 10, by - u / 4 + 32, "96次元", "start"), text("mid shu", L - 22, z((base + top) / 2) + 6, "3層", "end"), text("", R + 7, z(base / 2) + 6, "表", "start"));
          };
          /** 元の箱から、2つに分かれる。q: 0 = 元のまま、1 = 2倍 */
          const drawThree = (q, open) => {
            const k = 0.63, d2 = c.d * (1 + q), L2 = c.layers * (1 + q), n = (d, L) => countName(total(d, L)) + "個", P = M.pen("three"), y1 = 100, y2 = 292, xl = 72, xr = 243, ghost = (x) => [poly(box3(x, y2, c.d, 42, k).edge, "guess3"), text("big", x, y2 - 36, "？")];
            view(336, open ? `豆LLMは${n(c.d, 3)}。層を2倍にすると${n(c.d, 6)}、次元を2倍にすると${n(192, 3)}` : "豆LLMの箱と、まだ分からない2つの箱",
              block(176, y1, c.d, c.layers, k, thick(c.d, c.layers)), text("mid", 118, 52, "豆LLM", "end"), text("num", 118, 72, n(c.d, 3), "end"),
              s("path", { d: P.line(132, 96, 98, 128) + P.head(96, 130, -0.72, 0.7, 8) + P.line(220, 96, 240, 118) + P.head(242, 120, 0.68, 0.73, 8) }),
              open ? [block(xl, y2, c.d, L2, k, thick(c.d, L2)), block(xr, y2, d2, c.layers, k, thick(d2, c.layers))] : [xl, xr].map(ghost),
              text("mid", xl, y2 + 21, "層を2倍"), text("mid", xr, y2 + 21, "次元を2倍"), text("num" + (open ? " shu" : ""), xl, y2 + 41, open ? n(c.d, 6) : "？"), text("num" + (open ? " shu" : ""), xr, y2 + 41, open ? n(192, 3) : "？"));
          };
          const tell = (k) => {
            const a = h("b", fmt.num(total(192, 3) / total(96, 3), 1) + "倍"), z = h("b", fmt.num(total(96, 6) / total(96, 3), 1) + "倍");
            if (k === 1) ctx.result("予想どおり、次元です。次元を2倍にすると", a, "、層を2倍にすると", z, "です。");
            else if (k === 0) ctx.result("層を2倍にしても", z, "です。次元は、縦と横の両方が伸びるので", a, "になりました。");
            else ctx.result("同じではありません。層なら", z, "、次元なら縦と横が伸びて", a, "です。");
          };
          const drawFit = () => {
            const d = DS[G.d], L = LS[G.L], k = 0.175, cx = 181, by = 224, fit = d === GPT2.d && L === GPT2.L, b = box3(cx, by, GPT2.d, 12 * GPT2.L, k), at = (p) => p.map((v) => v.toFixed(1)).join(" "), cls = "frame" + (fit ? " fit" : "");
            view(232, `次元${d}、層${L}の箱。層の中の重みは${countName(inLayers(d, L))}個。${fit ? "GPT-2の破線の箱と、ぴったり合った" : "破線の箱は、GPT-2のいちばん小さい型"}`,
              block(cx, by, d, L, k), poly(b.edge, cls), s("path", { class: cls, d: `M${at(b.top[0])}L${at(b.top[1])}M${at(b.top[0])}L${at(b.top[3])}M${at(b.top[0])}L${at(b.left[0])}` }),
              text("mid", 2, 196, "層の中の重み", "start"), text("big shu", 2, 221, countName(inLayers(d, L)) + "個", "start"));
          };
          const hear = () => {
            const d = DS[G.d], L = LS[G.L];
            if (d === GPT2.d && L === GPT2.L) { ctx.done("fit"); return ctx.result("合いました。表も足すと", h("b", countName(inLayers(d, L) + tables(GPT2.vocab, GPT2.ctx, d, L)) + "個"), "で、公表の約1億2,400万個とほぼ同じです。"); }
            if (!G.last) return ctx.result();
            const { what, from, to } = G.last, r = to / from, q = what === "d" ? r * r : r, n = 1 / q;
            const times = q > 1 ? fmt.num(q, 1) + "倍" : Math.abs(n - Math.round(n)) < 1e-6 ? Math.round(n) + "分の1" : fmt.num(q, 2) + "倍"; // 小さくしたときは「100分の1」。小数にすると「0倍」になる
            ctx.result(h("i", `${what === "d" ? "次元" : "層"}を${from}から${to}`), "にすると、層の中の重みは", h("b", times), "になりました。");
          };
          const turn = (what, i) => { run++; const list = what === "d" ? DS : LS; if (G[what] === i) return; G.last = { what, from: list[G[what]], to: list[i] }; G[what] = i; drawFit(); hear(); };
          const drawSum = () => {
            const k = 0.42, d = 96, u = d * k, a = u * 0.866, Y = 137, hh = 36 * k, one = (cx, by) => s("g", ["left", "right", "top"].map((f, i) => poly(box3(cx, by, d, 36, k)[f], ["sideL whole", "sideR whole", "lid3 whole"][i])));
            view(161, "元の箱を1つ分とすると、層を2倍にした箱は2つ分、次元を2倍にした箱は4つ分",
              one(46, Y - 6), one(140, Y - 6), one(140, Y - 6 - hh), one(264, Y - u), one(264 - a, Y - u / 2), one(264 + a, Y - u / 2), one(264, Y),
              [[46, "もと", "1つ分"], [140, "層を2倍", "2つ分"], [264, "次元を2倍", "4つ分"]].map(([x, t, n], i) => [text("mid", x, 157, t), text("big" + (i ? " shu" : ""), x, 30, n)]));
          };
          return {
            el,
            to(i) {
              run++; knobs.hidden = i !== 2;
              if (i === 0) drawMame();
              if (i === 1) { const k = ctx.guess("more"); drawThree(k == null ? 0 : 1, k != null); if (k != null) tell(k); }
              if (i === 2) { size.set(G.d); high.set(G.L); drawFit(); hear(); }
              if (i === 3) drawSum();
            },
            async pick(key, k) {
              const me = ++run, t0 = performance.now(), ms = M.calm() ? 0 : 800;
              for (;;) { const q = ms ? Math.min(1, (performance.now() - t0) / ms) : 1; drawThree(1 - (1 - q) ** 2, true); if (q >= 1) break; await M.frame(); if (me !== run || ctx.signal.aborted) return; }
              tell(k);
            },
          };
        },
        more: { title: "重みの数え方と、一部だけ使う型", html: `<p>1つの層には、注意機構に「次元×次元」の表が4つ、MLPに「次元×その4倍」の表が2つあります。合わせて、次元×次元の12枚分です。「ほぼ」4倍なのは、言葉と位置の表が、次元に比例してしか増えないからです。</p>
<p>[[moe|MoE]]の型では、重みの一部だけを選んで使います。DeepSeek-V3は、6,710億個のうち370億個を1回に使います（2024年）。減るのは計算の量で、置いておく重みは減りません。</p>` },
      },
    ],

    quiz: [
      { id: "lens", q: "「市場で花子は丸い」の続きの、層ごとの1位です。正しい読み方は、どれですか。", fig: () => lensFigure(), options: [
        { t: "3層目の結果が足されて、りんごが1位に替わった", ok: true, why: "層は、結果を足しながら予想を書きかえます。りんごは、3層目で1位になりました。" },
        { t: "1層目が間違えたので、3層目で初めからやり直した", why: "初めからやり直してはいません。前の層までの値に、新しい結果を足していきます。" },
        { t: "3つの層が別々に答え、いちばん高いものを選んだ", why: "層は順番に通ります。2層目は、1層目の結果を受け取ってから計算します。" },
      ] },
      { id: "roles", type: "sort", q: "層の中の2つの部品です。どちらの仕事ですか。", bins: ["注意機構", "MLP"], items: [
        { t: "前のトークンを見に行く", bin: 0, why: "前のトークンから材料を集めるのは、注意機構です。" },
        { t: "「海へ行った」ことを運んでくる", bin: 0, why: "1層目の注意機構を止めると、海にいることを忘れて、森へ行ってしまいました。" },
        { t: "集まった材料から、次のトークンの予想へ書きかえる", bin: 1, why: "MLPを止めると、同じ言葉が続いて、文が崩れました。" },
        { t: "棚を開いて、関係する言葉を後押しする", bin: 1, why: "棚（ニューロン）が並んでいるのは、MLPの中です。" },
      ] },
      { id: "shelf", type: "tap", layout: "col", note: "輪は、棚が後押しする言葉です。1つ押してください。", q: "太郎の仕事を聞いても、動物を聞いても開く棚は、どれですか。", parts: [
        { name: "馬、やぎ、犬、金魚", fig: () => wordRing(["馬", "やぎ", "犬", "金魚"]), why: "動物の棚です。仕事を聞くと、閉じます。" },
        { name: "農家、豆腐、森、小鳥", fig: () => wordRing(["農家", "豆腐", "森", "小鳥"]), ok: true, why: "太郎の4つの答えが並ぶ、「太郎」の棚です。聞くことを替えても、開いたままです。" },
        { name: "パン屋、先生、漁師、画家", fig: () => wordRing(["パン屋", "先生", "漁師", "画家"]), why: "仕事の棚です。動物を聞くと、閉じます。" },
      ] },
      { id: "erase", q: "取引先の名前を、モデルに残さない手は、どれですか。", options: [
        { t: "学習の前に、データから名前を外す", ok: true, why: "1つの事実はたくさんの棚に分かれ、同じ棚がほかの事実も支えています。入れる前に外すのが確実です。" },
        { t: "学習のあとで、棚を1つ空にする", why: "1つ空にしても消えきらず、同じ棚が支えるほかの答えまで下がります。" },
        { t: "モデルの中の名簿から、1行を消す", why: "モデルの中に名簿はありません。知識は、たくさんの重みに分かれています。" },
        { t: "名前を聞かずに、しばらく置く", why: "使っているあいだ、重みは変わりません。置いておいても、忘れません。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「Transformerって何。AIの知識は、その中のどこに入っているの」と聞かれました。2〜3文で説明してください。",
      points: ["注意機構とMLPを組にした層を、何段も重ねたもの", "層を通るたびに、次のトークンの予想が書きかわる", "知識は1か所の名簿ではなく、たくさんの重みに分かれている"],
      model: "Transformerは、注意機構とMLPを組にした層を、何段も重ねた作りです。文章が層を通るたびに、次のトークンの予想が書きかわります。知識は名簿のように1か所にあるのではなく、たくさんの重みに分かれているので、1つだけを取り出して消すのは難しいです。",
    },

    sources: [
      { t: "Vaswani ほか（2017）, Attention Is All You Need（Transformerの元の論文）", u: "https://arxiv.org/abs/1706.03762" },
      { t: "Anthropic（2021）, A Mathematical Framework for Transformer Circuits（残差接続の読み方）", u: "https://transformer-circuits.pub/2021/framework/index.html" },
      { t: "nostalgebraist（2020）, interpreting GPT: the logit lens（GPT-2の途中の予想）", u: "https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens" },
      { t: "Belrose ほか（2023）, Eliciting Latent Predictions from Transformers with the Tuned Lens（読めないモデルがあること）", u: "https://arxiv.org/abs/2303.08112" },
      { t: "Geva ほか（2020）, Transformer Feed-Forward Layers Are Key-Value Memories（MLPを棚と見る読み方）", u: "https://arxiv.org/abs/2012.14913" },
      { t: "Anthropic（2024）, Mapping the Mind of a Large Language Model（Claude 3 Sonnetの中を、棚の組み合わせで調べた研究）", u: "https://www.anthropic.com/research/mapping-mind-language-model" },
      { t: "Huang ほか（2024）, Demystifying Verbatim Memorization in Large Language Models（Pythiaから、覚えた文を消す実験）", u: "https://aclanthology.org/2024.emnlp-main.598/" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の層と次元の数）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "OpenAI, GPT-2 のモデルカード（いちばん小さい型の重みの数）", u: "https://github.com/openai/gpt-2/blob/master/model_card.md" },
      { t: "DeepSeek（2024）, DeepSeek-V3（重みの総数と、1回に使う数）", u: "https://github.com/deepseek-ai/DeepSeek-V3" },
    ],
  });
})((globalThis.Mame ??= {}));
