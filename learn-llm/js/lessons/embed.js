/* 埋め込みで言葉を数にする (第2版)
   どの節も、舞台 (図) は1つ。数はすべて、豆LLMの埋め込みの表 (448行 × 96列) と、その場の計算から出した本物の値。
   学習データに出てくる回数だけは、訓練に使った文章 (70,353件) を数えた値を、そのまま書いてある (COUNT)。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js と figset.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;

  M.css("embed", `
/* 1節: 埋め込みの表と、引き出した縞 */
.l-embed-toks { display: flex; gap: 4px; min-width: 0; }
.l-embed-toks .f-tk { min-width: 42px; min-height: 44px; border: 1.6px solid var(--ai); color: var(--ai); cursor: pointer; }
.l-embed-toks .f-tk[aria-pressed="true"] { background: var(--ai); color: var(--on-ai); }
.l-embed-toks span.f-tk { border-color: var(--pencil2); color: var(--ink); cursor: default; }
.l-embed-toks span.f-tk.mine { border-color: var(--ai); color: var(--ai); }
.l-embed-sheet { --rh: 24px; position: relative; height: calc(var(--rh) * 5 + 1px); border: 1.4px solid var(--pencil); border-radius: 3px; background: var(--sheet); overflow: hidden; }
.l-embed-sheet canvas { display: block; width: 100%; height: 100%; -webkit-mask-image: linear-gradient(transparent, #000 17%, #000 83%, transparent); mask-image: linear-gradient(transparent, #000 17%, #000 83%, transparent); }
.l-embed-sheet::after { content: ""; position: absolute; inset: calc(50% - var(--rh) / 2 - 1px) 0 auto; height: calc(var(--rh) + 2px); border-block: 2px solid var(--ai); }
.l-embed-up { color: var(--shu); }
.l-embed-down { color: var(--pencil); }
.l-embed-side { color: var(--ai); }
.l-embed-rows { display: grid; gap: 7px; grid-template-columns: minmax(0, 1fr); }
.l-embed-row { position: relative; display: grid; grid-template-columns: var(--lw) minmax(0, 1fr); align-items: center; width: 100%; min-height: 44px; padding: 0 9px 0 0; border: 1.4px solid var(--pencil2); border-radius: 3px; background: var(--sheet); color: inherit; text-align: left; }
.l-embed-row.base { border-color: var(--ai); }
.l-embed-row.ok { border: 2px solid var(--shu); }
.l-embed-row.dim { opacity: .5; }
.l-embed-row.new { animation: l-embed-pull .45s var(--ease); }
button.l-embed-row { min-height: 48px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); cursor: pointer; }
button.l-embed-row:hover:not(:disabled) { background: color-mix(in srgb, var(--ai-wash) 60%, var(--sheet)); }
button.l-embed-row:disabled { cursor: default; border-color: var(--pencil2); }
button.l-embed-row.ok:disabled { border: 2px solid var(--shu); }
.l-embed-name { display: flex; align-items: center; justify-content: center; gap: 3px; min-width: 0; font: 600 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-embed-row.base .l-embed-name { color: var(--ai); }
.l-embed-name .maru { width: 22px; height: 22px; flex: none; }
.l-embed-row.top .l-embed-name { padding-right: 15px; }
.l-embed-sign { position: absolute; inset: 0 auto 0 calc(var(--lw) - 16px); display: grid; grid-template-rows: 1fr 1fr; align-items: center; font: 700 var(--fs-tick)/1 var(--mono); }
.l-embed-sign i { font-style: normal; }
.l-embed-band { display: block; width: 100%; height: 38px; }
.l-embed-band rect { transition: transform .8s var(--ease); }
.l-embed-band.still rect { transition: none; }
.l-embed-band .up { fill: var(--shu); }
.l-embed-band .down { fill: var(--pencil); }
.l-embed-band .mid { stroke: var(--pencil2); stroke-width: 1px; vector-effect: non-scaling-stroke; }
.l-embed-row.wait { border-style: dashed; color: var(--ink2); }
.l-embed-zoom { display: grid; grid-template-columns: var(--lw) minmax(0, 1fr); align-items: center; margin-top: -10px; padding-right: 10px; }
.l-embed-zoom svg { grid-column: 2; display: block; width: 100%; height: 15px; }
.l-embed-zoom path { fill: none; stroke: var(--pencil2); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
.l-embed-zoom .f-cap { grid-column: 1; text-align: center; font-size: var(--fs-tick); }
.l-embed-lens { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 2px; }
.l-embed-lens span { display: grid; grid-template-rows: 21px 21px auto; justify-items: center; background: linear-gradient(var(--pencil2), var(--pencil2)) 0 20.5px / 100% 1px no-repeat; }
.l-embed-lens i { width: 100%; background: currentColor; opacity: var(--a); }
.l-embed-lens .down i { grid-row: 2; }
.l-embed-lens .up { color: var(--shu); }
.l-embed-lens .down { color: var(--pencil); }
.l-embed-lens small { grid-row: 3; font: 400 var(--fs-tick)/1.5 var(--mono); color: var(--ink); letter-spacing: -.03em; }
.f-embed-numbers { --lw: 104px; }
/* 2節: 2本の矢印と影 */
.l-embed-fan { min-width: 0; }
.l-embed-fan svg { display: block; margin: 0 auto; }
.l-embed-fan path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.l-embed-fan .track { stroke: var(--pencil2); stroke-width: 1.3; stroke-dasharray: 3 5; }
.l-embed-fan .base { stroke: var(--ai); stroke-width: 4; }
.l-embed-fan .ray { stroke: var(--pencil2); stroke-width: 2.6; }
.l-embed-fan .ray.hot { stroke: var(--shu); stroke-width: 4; }
.l-embed-fan .drop { stroke: var(--pencil2); stroke-width: 1.4; stroke-dasharray: 2 4; }
.l-embed-fan .drop.hot { stroke: var(--shu); }
.l-embed-fan .open { stroke: var(--pencil); stroke-width: 1.4; }
.l-embed-fan .shade { fill: color-mix(in srgb, var(--shu-wash) 70%, var(--sheet)); stroke: var(--shu); stroke-width: 1.5; }
.l-embed-fan .hatch { stroke: var(--shu); stroke-width: 1.4; }
.l-embed-fan text { font: 600 var(--fs-body) var(--head); fill: var(--ink); paint-order: stroke; stroke: var(--sheet); stroke-width: 5px; stroke-linejoin: round; }
.l-embed-fan .t-base { fill: var(--ai); font-size: var(--fs-lead); }
.l-embed-fan .t-hot { fill: var(--shu-ink); font-size: var(--fs-lead); }
.l-embed-fan .t-num { font: 400 var(--fs-note) var(--mono); fill: var(--ink); }
.l-embed-fan .t-num.far { font-size: var(--fs-tick); }
.l-embed-fan .t-name { font-size: var(--fs-tick); fill: var(--shu-ink); }
.l-embed-fan .t-num.hot { font-weight: 700; fill: var(--shu-ink); }
.l-embed-fan .t-tick { font: 400 var(--fs-tick) var(--mono); fill: var(--ink2); }
.l-embed-pairs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.l-embed-pair { display: grid; align-content: start; min-width: 0; min-height: 76px; padding: 4px 1px 3px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); text-align: center; cursor: pointer; }
.l-embed-pair span { font: 600 var(--fs-tick)/1.6 var(--head); white-space: nowrap; letter-spacing: -.02em; }
.l-embed-pair span:first-child { border-bottom: 1.2px dashed var(--pencil2); }
.l-embed-pair b { font: 700 var(--fs-note)/1.5 var(--mono); color: var(--shu-ink); }
.l-embed-pair b.yet { font-weight: 400; color: var(--ink2); }
.l-embed-pair[aria-pressed="true"] { background: var(--ai-wash); box-shadow: 0 0 0 1.6px var(--ai); }
.l-embed-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.l-embed-tiny { display: grid; justify-items: center; gap: 2px; font: 600 var(--fs-note)/1.4 var(--head); }
.l-embed-tiny b { font: 700 var(--fs-lead)/1.3 var(--mono); color: var(--shu-ink); }
/* 3節: 穴のあいた文と、2語をつなぐ線 */
.l-embed-frames { position: relative; display: grid; grid-template-columns: max-content max-content max-content; grid-template-rows: 48px 48px; justify-content: space-evenly; align-items: center; gap: 122px 8px; padding: 50px 0; min-width: 0; }
.l-embed-frames.heaped { padding: 6px 0 94px; }
.l-embed-heap { position: absolute; left: 0; top: calc(100% + 6px); width: 96px; height: 84px; border-bottom: 2px solid var(--pencil); pointer-events: none; }
.l-embed-heap i { position: absolute; inset: auto 0 0; background: linear-gradient(var(--sheet), var(--sheet)) 5px 0 / 86px 100% no-repeat; height: calc(var(--p) * 100%); overflow: hidden; }
.l-embed-frames.full .l-embed-heap i { transition: height .45s var(--ease); }
.l-embed-heap svg { position: absolute; left: 0; bottom: 0; width: 96px; height: 84px; }
.l-embed-heap path { fill: none; stroke: var(--pencil); stroke-width: 1.15; }
.l-embed-frames:not(.heaped) .l-embed-heap { display: none; }
.l-embed-frames.small { grid-template-rows: 36px 36px; row-gap: 38px; padding: 32px 0; }
.l-embed-frames.small .l-embed-word { display: inline-grid; place-items: center; min-height: 36px; }
.l-embed-frames.small .l-embed-tail small { display: none; }
.l-embed-wires { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.l-embed-wires path { fill: none; stroke: color-mix(in srgb, var(--shu) 45%, var(--sheet)); stroke-linecap: round; }
.l-embed-wires path.hot { stroke: var(--shu); }
.l-embed-wires path.wait { stroke: var(--pencil2); stroke-width: 1.8; stroke-dasharray: 3 7; }
.l-embed-wires rect { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.2; }
.l-embed-wires .hot rect { stroke: var(--shu); stroke-width: 2; }
.l-embed-wires text { font: 400 var(--fs-note) var(--mono); fill: var(--ink); text-anchor: middle; }
.l-embed-wires .hot text { font-weight: 700; fill: var(--shu-ink); }
.l-embed-wires .name text { font: 600 var(--fs-note) var(--head); }
.l-embed-who, .l-embed-tail b { position: relative; font: 600 var(--fs-body)/1.3 var(--head); white-space: nowrap; }
.l-embed-who, .l-embed-cell { position: relative; z-index: 1; background: var(--sheet); }
.l-embed-cell { display: flex; align-items: center; gap: 4px; }
.l-embed-tail { display: grid; justify-items: start; }
.l-embed-tail small { min-height: 1.3em; font: 400 var(--fs-tick)/1.3 var(--mono); color: var(--ink2); white-space: nowrap; }
.l-embed-tail small.none { font-weight: 700; color: var(--shu-ink); }
.l-embed-word { min-width: 46px; min-height: 46px; padding: 0 8px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-lead)/1.2 var(--head); white-space: nowrap; }
button.l-embed-word:enabled { cursor: pointer; }
button.l-embed-word:enabled:not(.on):hover { background: var(--ai-wash); }
button.l-embed-word:disabled:not(.on), span.l-embed-word { border-color: var(--pencil2); color: var(--ink); }
.l-embed-word.on { background: var(--ai); border-color: var(--ai); color: var(--on-ai); }
.l-embed-frames .f-ring { inset: -5px -7px; width: calc(100% + 14px); height: calc(100% + 10px); }
.l-embed-frames .f-ring path { stroke: var(--shu); opacity: 1; }
/* 4節: 育つ地図 */
.l-embed-step { display: flex; align-items: baseline; gap: 10px; margin: 0; font: 600 var(--fs-note)/1.4 var(--head); color: var(--ink2); }
.l-embed-step b { font: 700 var(--fs-lead)/1.2 var(--mono); color: var(--ink); }
.l-embed-map { min-width: 0; }
.l-embed-map svg { display: block; border-radius: 4px; }
.l-embed-map svg[role="slider"] { cursor: pointer; }
.l-embed-map svg:focus:not(:focus-visible) { outline: none; }
.l-embed-k { stroke-width: 1.6; stroke-linejoin: round; stroke: var(--tone); fill: color-mix(in srgb, var(--tone) 20%, var(--sheet)); }
.l-embed-k.k0 { --tone: var(--shu); }
.l-embed-k.k1 { --tone: var(--pencil); }
.l-embed-k.k2 { --tone: var(--oudo); }
.l-embed-k.named { fill: var(--tone); }
.l-embed-k.base { --tone: var(--ai); fill: var(--tone); }
.l-embed-k.near { --tone: var(--shu); fill: var(--tone); }
.l-embed-map .link { fill: none; stroke: var(--shu); stroke-width: 4; stroke-linecap: round; }
.l-embed-map .lead { fill: none; stroke: var(--pencil2); stroke-width: 1.2; }
.l-embed-map text { font: 600 var(--fs-body) var(--head); fill: var(--ink); paint-order: stroke; stroke: var(--sheet); stroke-width: 5px; stroke-linejoin: round; }
.l-embed-map text.base { fill: var(--ai); }
.l-embed-map text.near { fill: var(--shu-ink); }
.l-embed-key { display: flex; justify-content: center; flex-wrap: wrap; gap: 2px 14px; font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-embed-key span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
.l-embed-mini { display: grid; justify-items: center; gap: 2px; min-width: 0; font: 700 var(--fs-note)/1.4 var(--mono); }
.l-embed-mini svg { display: block; width: 100%; max-width: 190px; height: auto; border: 1.3px solid var(--pencil2); border-radius: 3px; background: var(--sheet); }
/* 5節: 層を通って分かれる道 */
.l-embed-fork { min-width: 0; }
.l-embed-fork svg { display: block; }
.l-embed-lines { display: grid; grid-template-columns: auto auto; justify-content: space-between; min-width: 0; }
.l-embed-line { display: flex; align-items: center; gap: 4px; margin: 0; font: 600 var(--fs-body)/1.3 var(--head); white-space: nowrap; }
.l-embed-line .l-embed-word { min-width: 48px; }
.l-embed-fork path { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.l-embed-fork .rim { stroke: var(--pencil2); stroke-width: 21; stroke-linecap: butt; }
.l-embed-fork .layer { stroke: var(--wash); stroke-width: 18.6; stroke-linecap: butt; }
.l-embed-fork .into { stroke: var(--pencil2); stroke-width: 1.8; }
.l-embed-fork .yet { stroke: var(--pencil2); stroke-width: 1.8; stroke-dasharray: 3 6; }
.l-embed-fork .wash { fill: var(--shu-wash); opacity: .75; }
.l-embed-fork .way { stroke-width: 4.5; }
.l-embed-fork .w0 { stroke: var(--shu); }
.l-embed-fork .w1 { stroke: var(--pencil); }
.l-embed-fork circle { stroke: var(--sheet); stroke-width: 1.5; }
.l-embed-fork circle.w0 { fill: var(--shu); stroke: var(--sheet); }
.l-embed-fork circle.w1 { fill: var(--pencil); stroke: var(--sheet); }
.l-embed-fork rect { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-embed-fork rect.c0, .l-embed-fork rect.both { stroke: var(--shu); stroke-width: 2.2; }
.l-embed-fork rect.yet { stroke: var(--pencil2); stroke-dasharray: 4 4; }
.l-embed-fork text { font: 600 var(--fs-tick) var(--head); fill: var(--ink2); text-anchor: middle; paint-order: stroke; stroke: var(--sheet); stroke-width: 5px; stroke-linejoin: round; }
.l-embed-fork text.word { font-size: var(--fs-lead); fill: var(--ink); stroke: none; }
.l-embed-fork text.num { font: 700 var(--fs-note) var(--mono); fill: var(--shu-ink); }
.l-embed-turn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; background: var(--ai-wash); }
.l-embed-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.l-embed-two .l-embed-fork { max-width: 230px; margin-inline: auto; width: 100%; }
.l-embed-two .rim { stroke-width: 19; }
.l-embed-two .layer { stroke-width: 16.6; }
.l-embed-two svg { width: 100%; height: auto; }
/* 確認テストの図 */
.l-embed-four { display: grid; gap: 5px; justify-content: center; }
.q-part:has(.l-embed-fan) { padding-inline: 5px; } /* 幅360でも、3組を1段に並べる */
@keyframes l-embed-pull { from { opacity: .2; transform: translateY(-26px) scaleY(.5); } }
@container stage (max-width: 335px) {
  .l-embed-lens small { letter-spacing: -.09em; }
}
@container stage (min-width: 480px) {
  .f-embed-numbers { --lw: 124px; }
  .l-embed-toks .f-tk { min-width: 52px; min-height: 48px; }
  .l-embed-band { height: 44px; }
  .l-embed-row { min-height: 52px; }
  .l-embed-name { font-size: var(--fs-body); }
  .l-embed-tiny svg { width: 140px; height: auto; }
}
@media (min-width: 700px) and (min-height: 540px) {
  .l-embed-sheet { --rh: 28px; }
  .l-embed-band { height: 50px; }
  .l-embed-row, button.l-embed-row { min-height: 58px; }
  .l-embed-frames:not(.small) { row-gap: 178px; }
}
@media (prefers-reduced-motion: reduce) { .l-embed-row.new { animation: none; } .l-embed-band rect, .l-embed-frames.full .l-embed-heap i { transition: none; } }
`);

  /** 3節: 学習データに「花子は画家です」「花子は栗が好きです」「太郎は農家です」「太郎は豆腐が好きです」が出てくる回数 (model/corpus.py の pretrain_docs で作った70,353件を数えた値) */
  const COUNT = [333, 329, 331, 318];

  /* ------------------------------------------------ 計算の道具 */

  const unit = (x) => { const r = Math.hypot(...x) || 1; return Float32Array.from(x, (v) => v / r); };
  const degree = (c) => (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
  const f2 = (c) => (Math.abs(c) < 0.005 ? "0.00" : c.toFixed(2).replace("-", "−"));
  /** 埋め込みの表から行を取り出す道具。row 言葉の行 / cos 2語の近さ / same プラスかマイナスかが同じ数の個数 */
  const book = (model, tok) => {
    const { wte } = model.w, { d } = model.cfg, no = (w) => tok.id.get(w), row = (w) => wte.subarray(no(w) * d, (no(w) + 1) * d);
    return { d, no, row, cos: (a, b) => M.cosine(row(a), row(b)), same: (a, b) => { const x = row(a), y = row(b); let k = 0; for (let i = 0; i < d; i++) if (x[i] > 0 === y[i] > 0) k++; return k; } };
  };
  /** 0から1へ、ms ミリ秒かけて動かす。alive() が偽になったら止まる。動きを減らす設定では、すぐ1になる */
  const glide = async (ms, alive, step) => {
    if (M.calm()) { if (alive()) step(1); return alive(); }
    const at = performance.now();
    for (;;) {
      const t = Math.min(1, (performance.now() - at) / ms);
      if (!alive()) return false;
      step(t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
      if (t >= 1) return true;
      await M.frame();
    }
  };

  /* ------------------------------------------------ 1節の図: 埋め込みの表と縞 */

  const tone = (v) => Math.min(1, 0.05 + Math.abs(v) / 0.3); // 縞の濃さ。数が大きいほど濃い

  /** 縞の帯。1本が1つの数。上の段がプラス、下の段がマイナス、濃さが大きさ。at は、それぞれの数を何番目に置くか */
  const band = (d) => {
    const bars = Array.from({ length: d }, () => s("rect", { width: 0.92, height: 0.94 }));
    const el = s("svg.l-embed-band", { viewBox: `0 0 ${d} 2`, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("path.mid", { d: `M0 1H${d}` }), bars);
    return { el, set(v, at) { bars.forEach((b, j) => { b.setAttribute("class", v[j] > 0 ? "up" : "down"); b.setAttribute("y", v[j] > 0 ? 0 : 1.06); b.setAttribute("fill-opacity", tone(v[j]).toFixed(2)); b.style.transform = `translateX(${at ? at[j] : j}px)`; }); } };
  };

  /** 埋め込みの表の窓。448行のうち、5行だけが見える。roll(番号) で、その行が真ん中に来るまで回る。sort(並び) で、列を並べかえる */
  const sheet = (model, tok, signal) => {
    const { wte } = model.w, { d } = model.cfg, V = tok.vocab.length, SHOW = 5, up = h("i.l-embed-up"), down = h("i.l-embed-down"), side = h("i.l-embed-side"), cv = h("canvas", { "aria-hidden": "true" });
    const el = h("div.l-embed-sheet", { role: "img" }, up, down, side, cv);
    let p = 0, goal = 0, order = Array.from({ length: d }, (_, j) => j), run = 0, ink = null;
    const color = (e) => getComputedStyle(e).color;
    const draw = () => {
      const w = el.clientWidth, H = el.clientHeight, dpr = Math.min(3, globalThis.devicePixelRatio || 1);
      if (!w) return;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(H * dpr); }
      ink ??= { up: color(up), down: color(down), side: color(side), font: getComputedStyle(el).getPropertyValue("--head"), mono: getComputedStyle(el).getPropertyValue("--mono"), lw: parseFloat(getComputedStyle(el).getPropertyValue("--lw")) || 104 };
      const g = cv.getContext("2d"), RH = H / SHOW, x0 = ink.lw - 1.4, cw = (w - x0 - 9) / d;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H); g.textBaseline = "middle";
      for (let r = Math.max(0, Math.floor(p) - 3); r <= Math.min(V - 1, Math.ceil(p) + 3); r++) {
        const y = (r - p + (SHOW - 1) / 2) * RH, on = Math.abs(r - p) < 0.5;
        g.globalAlpha = on ? 1 : 0.62;
        g.fillStyle = on ? ink.side : ink.down;
        g.font = `400 14px ${ink.mono}`; g.textAlign = "right"; g.fillText(r, 30, y + RH / 2 + 1);
        g.font = `600 14px ${ink.font}`; g.textAlign = "left"; g.fillText(F.face(tok.vocab[r]), 36, y + RH / 2 + 1, x0 - 40);
        for (let j = 0; j < d; j++) { const v = wte[r * d + order[j]]; g.globalAlpha = tone(v) * (on ? 1 : 0.6); g.fillStyle = v > 0 ? ink.up : ink.down; g.fillRect(x0 + j * cw, v > 0 ? y + 2 : y + RH / 2 + 0.5, cw * 0.92, RH / 2 - 2.5); }
      }
      g.globalAlpha = 0.5; g.fillStyle = ink.down; g.fillRect(w - 4, 0, 1, H); // 右端の目盛り: 448行の、どのあたりか
      g.globalAlpha = 1; g.fillStyle = ink.side; g.fillRect(w - 6, (p / (V - 1)) * (H - 14), 5, 14);
    };
    const again = () => { ink = null; draw(); };
    new ResizeObserver(again).observe(el);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", again, { signal }); // 節を離れたら、聞くのをやめる
    document.fonts?.ready.then(again);
    const name = () => el.setAttribute("aria-label", `埋め込みの表。${V}行、${d}列。いま見えているのは${goal}行目の「${F.face(tok.vocab[goal])}」`);
    return {
      el,
      /** still: 真なら、回さずにすぐ移る */
      async roll(id, still) { const me = ++run, from = p; goal = id; name(); if (still || from === id) { p = id; draw(); return; } await glide(650, () => me === run && el.isConnected, (t) => { p = from + (id - from) * t; draw(); }); },
      sort(o) { order = o || Array.from({ length: d }, (_, j) => j); draw(); },
    };
  };

  /* ------------------------------------------------ 2節の図: 2本の矢印と影 */

  /** 図の横にカードが並ぶ画面か (縦に余裕があるので、図を大きくする) */
  const roomy = () => matchMedia("(min-width: 700px) and (min-height: 540px)").matches;
  /** 幅に合わせて描き直す絵。draw(幅) は、幅が決まったときと変わったときに呼ばれる */
  const fitted = (cls, draw) => { const el = h("div." + cls); let W = 0; new ResizeObserver(() => { const w = el.clientWidth; if (w && w !== W) { W = w; draw(w); } }).observe(el); return el; };

  /** 基準の矢印 (藍、横向き) と、相手の矢印。開きは、2語の埋め込みの本物の角度。相手の先から基準の矢印へ、影が落ちる。
      矢印の長さはどれも同じなので、影の長さ (基準の矢印を1とする) が、そのまま近さ (コサイン類似度) になる。
      角度が本物なのは、基準との開きだけ (相手を2本以上並べたとき、相手どうしの開きには意味がない)
        rays.set("大きな", [{ w: "小さな", c: 近さ, hot }], { still, from })   from: 開きはじめる角度 */
  const fan = () => {
    const svg = s("svg", { role: "img" }), el = fitted("l-embed-fan", (w) => { W = w; draw(); });
    let W = 0, base = "", list = [], ang = [], run = 0;
    el.append(svg);
    const draw = () => {
      if (!W) return;
      const L = Math.min(300, Math.round(W * 0.57)), ox = Math.max(24, Math.round((W - L - 110) / 2)), oy = L + 22, H = oy + 40;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      const at = (a, r) => [ox + r * Math.cos((a * Math.PI) / 180), oy - r * Math.sin((a * Math.PI) / 180)], arc = (a, r) => { const [x, y] = at(a, r); return `M${ox + r} ${oy}A${r} ${r} 0 0 0 ${x.toFixed(1)} ${y.toFixed(1)}`; };
      const back = [s("path.track", { d: arc(90, L) })], front = [], words = [], feet = list.map((_, i) => ox + L * Math.cos((ang[i] * Math.PI) / 180)), tops = list.map((_, i) => L * Math.sin((ang[i] * Math.PI) / 180));
      const alone = (at, i, gap) => at.every((v, j) => j === i || Math.abs(v - at[i]) > gap); // 開く途中で字どうしが重なる間は、その名前や値を書かない
      list.forEach((x, i) => {
        const a = ang[i], c = Math.cos((a * Math.PI) / 180), [tx, ty] = at(a, L - 2), hot = x.hot ? " hot" : "";
        front[x.hot ? "push" : "unshift"](s("path", { class: "drop" + hot, d: `M${tx.toFixed(1)} ${ty.toFixed(1)}V${oy}` }), ...M.stroke(M.pen("ray" + i).arrow(ox, oy, tx, ty, 10), "ray" + hot));
        if (x.hot) {
          const w = Math.max(0, L * c), r = Math.min(L * 0.6, Math.max(46, 25 / Math.max(0.1, Math.sin((a * Math.PI) / 180)))), [mx, my] = at(a / 2, r + 23); // 弧は、開きが小さいほど遠くに描く (字が矢印に重ならないように)
          back.push(s("path.shade", { d: `M${ox} ${oy + 7}h${w.toFixed(1)}v12h${(-w).toFixed(1)}z` }), s("path.hatch", { d: M.pen("shade").hatch(ox, oy + 7, w, 12, 6) }), s("path.open", { d: arc(a, r) }));
          if (tops[i] > 26) words.push(s("text.t-num", { x: mx, y: my + 6, "text-anchor": "middle" }, `${Math.round(a)}度`));
        }
        words.push(tops[i] > 20 && (x.hot || alone(tops, i, 14)) && s("text", { class: x.hot ? "t-hot" : null, x: tx + 9, y: ty + (a > 70 ? -4 : 2) }, x.w), (x.hot || alone(feet, i, 28)) && s("text", { class: "t-num" + (hot || " far"), x: Math.max(ox + 14, feet[i]), y: oy + 36, "text-anchor": "middle" }, f2(c)));
      });
      const clear = (x) => feet.every((f) => Math.abs(f - x) > 30);
      if (clear(ox)) words.push(s("text.t-tick", { x: ox, y: oy + 35, "text-anchor": "middle" }, "0"));
      if (clear(ox + L)) words.push(s("text.t-tick", { x: ox + L, y: oy + 35, "text-anchor": "middle" }, "1"));
      const last = list.findIndex((x) => x.hot);
      if (last >= 0) words.push(s("text.t-name", { x: ox + Math.max(L + 9, feet[last] - ox + 25), y: oy + 36 }, "影＝近さ"));
      put(svg, back, M.stroke(M.pen("base").arrow(ox, oy, ox + L, oy, 10), "base"), front, words, s("text.t-base", { x: ox + L + 9, y: oy + 7 }, base));
      svg.setAttribute("aria-label", `「${base}」の矢印${list.length ? "と、" + list.map((x) => `「${x.w}」の矢印。開き${Math.round(degree(x.c))}度、近さ${f2(x.c)}`).join("。") : "。相手の矢印は、まだない"}`);
    };
    return { el, async set(b, items, { still = false, from } = {}) {
      const me = ++run, to = items.map((x) => degree(x.c)), start = to.map((_, i) => from ?? ang[i] ?? 0);
      base = b; list = items; ang = still ? to : start; draw();
      if (!still) await glide(750, () => me === run && el.isConnected, (t) => { ang = to.map((a, i) => start[i] + (a - start[i]) * t); draw(); });
    } };
  };
  /** まとめの小さな図: 開きが a 度のときの影 */
  const tiny = (a, name) => {
    const L = 74, ox = 12, oy = 86, c = Math.cos((a * Math.PI) / 180), x = ox + L * c, y = oy - L * Math.sin((a * Math.PI) / 180), w = L * c, P = M.pen("tiny" + a);
    return h("div.l-embed-tiny", { role: "img", "aria-label": `${name}なら、近さは${+c.toFixed(1)}` }, h("div.l-embed-fan", s("svg", { viewBox: "0 8 100 96", width: 100, height: 96, "aria-hidden": "true" }, s("path.shade", { d: `M${ox} ${oy + 6}h${w.toFixed(1)}v10h${(-w).toFixed(1)}z` }), s("path.hatch", { d: P.hatch(ox, oy + 6, w, 10, 6) }), a > 0 && s("path.drop.hot", { d: `M${x.toFixed(1)} ${y.toFixed(1)}V${oy}` }), M.stroke(P.arrow(ox, oy, ox + L, oy, 8), "base"), M.stroke(P.arrow(ox, oy - (a ? 0 : 6), x, y - (a ? 0 : 6), 8), "ray hot"))), h("b", f2(c).replace("1.00", "1").replace("0.00", "0").replace("0.50", "0.5")), h("span", name));
  };

  /* ------------------------------------------------ 3節の図: 穴のあいた文 */

  /** 文の山。紙1枚が、学習データの10回分。見える高さは --p (0〜1) で決める */
  const heap = (seed) => { const P = M.pen("heap" + seed); return h("span.l-embed-heap", { "aria-hidden": "true" }, h("i", s("svg", { viewBox: "0 0 96 84" }, s("path", { d: Array.from({ length: 34 }, (_, k) => { const x = P.j(2); return P.line(5 + x, 82.6 - k * 2.44, 91 + x, 82.6 - k * 2.44, 0.35); }).join("") })))); };

  /** 4つの文と、2語をつなぐ線。線の太さが、2語の近さ。共通の言葉は丸で囲む。
      words は 左上・右上・左下・右下 の順。横の組は同じ人の話、縦の組は同じ穴、斜めの組は共通の言葉がない
        fr.paint({ wires: [組の番号…], hot, wait, on: [言葉の番号…], ring, name, count })    count: 0〜1 (回数の数え上げの途中) / lock: 押せない / swap: 仕事の2語を入れちがいにはめる (学習データに1回もない文になる) / heap: 回数を、紙の山の高さでも見せる (紙1枚が10回)
      onPick を渡さなければ、押す所のない、縦を詰めた図になる (まとめ用) */
  const LINKS = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]; // 上の横・下の横・左の縦・右の縦・斜め2つ
  const frames = ({ who, tail, words, times, near, onPick }) => {
    const svg = s("svg.l-embed-wires", { "aria-hidden": "true" }), names = who.map((t) => h("span.l-embed-who", t)), ends = words.map((_, i) => h("b", tail[i % 2])), nums = words.map(() => h("small")), heaps = onPick ? words.map((_, i) => heap(i)) : [];
    const tiles = words.map((w, i) => (onPick ? h("button.l-embed-word", { type: "button", onclick: () => onPick(i) }, w) : h("span.l-embed-word", w)));
    const el = h("div.l-embed-frames", onPick ? { role: "group", "aria-label": "学習データの4つの文" } : { class: "small", role: "img", "aria-label": `同じ人の話に出る「${words[0]}」と「${words[1]}」、「${words[2]}」と「${words[3]}」は、線が太い。同じ穴に入る「${words[0]}」と「${words[2]}」、「${words[1]}」と「${words[3]}」も太い。残りの2組は細い` }, svg, [0, 1].map((r) => [names[r], [0, 1].map((c) => h("span.l-embed-cell", tiles[r * 2 + c], h("span.l-embed-tail", ends[r * 2 + c], nums[r * 2 + c]), heaps[r * 2 + c]))]));
    let now = { wires: [] };
    const draw = () => {
      if (!el.clientWidth) return;
      const bow = onPick ? 44 : 25, box = el.getBoundingClientRect(), at = tiles.map((e) => { const r = e.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, top: r.top - box.top, low: r.bottom - box.top }; });
      const paths = [], texts = [];
      LINKS.forEach(([a, b], k) => {
        const on = now.wires.includes(k), wait = (now.wait || []).includes(k);
        if (!on && !wait) return;
        const A = at[a], B = at[b], mid = (A.x + B.x) / 2, up = k === 0, flat = k < 2, hot = now.hot === k, t = k > 3 ? 0.25 : 0.56;
        const d = flat ? `M${A.x} ${up ? A.top : A.low}C${A.x + 8} ${up ? A.top - bow : A.low + bow} ${B.x - 8} ${up ? B.top - bow : B.low + bow} ${B.x} ${up ? B.top : B.low}` : `M${A.x} ${A.low}L${B.x} ${B.top}`;
        const x = flat ? mid : A.x + (B.x - A.x) * t, y = flat ? (up ? A.top - bow * 0.75 : A.low + bow * 0.75) : A.low + (B.top - A.low) * t, word = now.name ? now.name[k] : f2(near[k]), w = ui.nameWidth(word) * 1.15 + 14;
        paths[hot ? "push" : "unshift"](s("path", { class: wait ? "wait" : hot ? "hot" : null, d, style: wait ? null : { strokeWidth: Math.max(1, near[k] * 13).toFixed(1) } }));
        if (on && word) texts.push(s("g", { class: [now.name && "name", hot && "hot"].filter(Boolean).join(" ") || null }, s("rect", { x: x - w / 2, y: y - 13, width: w, height: 26, rx: 4 }), s("text", { x, y: y + 6 }, word)));
      });
      put(svg, paths, texts);
    };
    new ResizeObserver(draw).observe(el);
    document.fonts?.ready.then(draw);
    return { el, tiles, paint(o) {
      now = { wires: [], ...o };
      if (onPick) tiles.forEach((e, i) => { const on = (o.on || []).includes(i); e.classList.toggle("on", on); e.disabled = !!o.lock; if (o.lock) e.removeAttribute("aria-pressed"); else e.setAttribute("aria-pressed", String(on)); });
      tiles.forEach((e, i) => { const w = words[o.swap && i % 2 === 0 ? 2 - i : i]; if (e.textContent !== w) e.textContent = w; });
      nums.forEach((e, i) => { const none = !!o.swap && i % 2 === 0; e.textContent = o.count == null ? "" : none ? "0回" : `${Math.round(times[i] * o.count)}回`; e.classList.toggle("none", none); });
      el.classList.toggle("heaped", !!o.heap); el.classList.toggle("full", o.count === 1); // full: 数え終わった (山の高さが、なめらかに変わる)
      heaps.forEach((e, i) => e.style.setProperty("--p", o.heap && !(o.swap && i % 2 === 0) ? ((times[i] * o.count) / 340).toFixed(3) : 0));
      for (const e of [...names, ...ends]) { e.classList.remove("ringed"); e.querySelector(".f-ring")?.remove(); }
      if (o.ring && o.hot != null) (o.hot < 2 ? [names[o.hot]] : o.hot < 4 ? [ends[o.hot - 2], ends[o.hot]] : []).forEach((e, i) => F.ring(e, "hole" + o.hot + i));
      draw();
    } };
  };

  /* ------------------------------------------------ 4節の図: 育つ地図 */

  const KIN = ["人と動物", "場所", "仕事と食べ物"], TEAM = { 名前: 0, 動物: 0, 場所: 1 }, MARK = ["M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0z", "M-4.6-4.6h9.2v9.2h-9.2z", "M0-6.4L6 4.6H-6z"]; // 仲間の名前と、点の形 (丸・四角・三角)
  const dot = (k, at) => s("path", { class: `l-embed-k k${k}`, d: MARK[k], transform: at ? `translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) scale(${at[2] || 1})` : null });
  const legend = () => h("div.l-embed-key", KIN.map((t, k) => h("span", s("svg", { viewBox: "-7 -7 14 14", width: 15, height: 15, "aria-hidden": "true" }, dot(k)), t)));

  /** 学習の途中で書き出した埋め込み (js/data/embeds.js。46語、7回分) を読む。
      at[回] = { near: 各語の、いちばん近い語の番号と近さ (元の96個の数で測る), map: 平面に写した場所 (主成分分析) }
      写す向きは回ごとに変わるので、となりの回と点の並びが重なるように、回すか裏返してある (点どうしの距離は変わらない) */
  const history = () => {
    const { words, steps, d, b64 } = M.data.embeds, n = words.length, buf = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, size = (4 * n + n * d + 3) & ~3; // 回ごとに、行の倍率 (使わない) と8ビットの数
    const at = steps.map((_, k) => {
      const all = new Int8Array(buf, k * size + 4 * n, n * d), rows = words.map((_, r) => unit(all.subarray(r * d, (r + 1) * d))), pca = M.pca(rows, 2);
      const near = rows.map((x, i) => rows.reduce((b, y, j) => { if (j === i) return b; let c = 0; for (let q = 0; q < d; q++) c += x[q] * y[q]; return c > b.c ? { j, c } : b; }, { j: -1, c: -2 }));
      return { near, map: rows.map((x) => pca.project(x)) };
    });
    for (let k = at.length - 2; k >= 0; k--) at[k].map = turn(at[k].map, at[k + 1].map);
    return { words: words.map((w) => w[0]), team: words.map((w) => TEAM[w[1]] ?? 2), steps, at };
  };
  /** 平面の点の並び P を、回すか裏返すかして Q に近づける */
  const turn = (P, Q) => {
    let a = 0, b = 0, c = 0, e = 0;
    P.forEach(([x, y], i) => { const [u, v] = Q[i]; a += x * u + y * v; b += x * v - y * u; c += x * u - y * v; e += x * v + y * u; });
    const same = Math.hypot(a, b) >= Math.hypot(c, e), [p, q] = same ? [a, b] : [c, e], r = Math.hypot(p, q) || 1;
    return P.map(([x, y]) => (same ? [(p * x - q * y) / r, (q * x + p * y) / r] : [(p * x + q * y) / r, (q * x - p * y) / r]));
  };
  /** 点の並びが、W×H の紙に収まるように置く (m は余白) */
  const fit = (P, W, H, m) => {
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min((W - 2 * m) / (x1 - x0), (H - 2 * m) / (y1 - y0));
    return P.map(([x, y]) => [W / 2 + (x - (x0 + x1) / 2) * k, H / 2 - (y - (y0 + y1) / 2) * k]);
  };

  /** 言葉の地図。点1つが1語。map.set({ P: 場所の並び, names: 名札を出す語, base: 調べている語, near: { j, c } いちばん近い語, h: 高さ, lock }, still) で、点が前の場所から滑る。
      点を押すか、矢印キーで、調べる語を選べる (onPick) */
  const atlas = ({ words, team, onPick }) => {
    const under = s("g"), over = s("g"), marks = team.map((k) => dot(k)), svg = s("svg", under, s("g", marks), over), el = fitted("l-embed-map", (w) => { W = w; if (now) set(now, true); });
    let W = 0, H = 0, now = null, xy = null, seat = new Map(), run = 0;
    el.append(svg);
    /** 名札の場所を決める。点とほかの名札に重ならない近くの所を探し、離れるときは細い線でつなぐ */
    const seats = (list, to) => {
      const used = [], got = new Map();
      for (const { i, t } of list) {
        const [x, y] = to[i], w = ui.nameWidth(t) * 1.22;
        let best = null;
        for (const gap of [10, 18, 27, 38, 50, 64]) for (const side of [1, -1]) for (const up of [0, -13, 13, -25, 25]) {
          const l = side > 0 ? x + gap : x - gap - w, box = [l - 2, y + up - 11, l + w + 2, y + up + 11];
          const bad = gap * 0.09 + Math.abs(up) * 0.05 + 40 * used.filter((u) => box[0] < u[2] && u[0] < box[2] && box[1] < u[3] && u[1] < box[3]).length + 90 * (box[0] < 2 || box[2] > W - 2 || box[1] < 2 || box[3] > H - 2) + 2.2 * to.filter(([a, b], j) => j !== i && a > box[0] - 5 && a < box[2] + 5 && b > box[1] - 4 && b < box[3] + 4).length;
          if (!best || bad < best.bad) best = { bad, box, side, gap, up };
        }
        used.push([best.box[0] - 10, best.box[1] - 2, best.box[2] + 10, best.box[3] + 2]); got.set(i, best);
      }
      return got;
    };
    const paint = (list, t) => {
      marks.forEach((e, i) => { const big = list.some((x) => x.i === i); e.setAttribute("transform", `translate(${xy[i][0].toFixed(1)} ${xy[i][1].toFixed(1)}) scale(${big ? 1.35 : 1})`); });
      const { base, near } = now, a = base != null && xy[base], b = near && xy[near.j];
      put(under, a && b && s("path.link", { d: `M${a}L${b}`, opacity: Math.max(0, t * 2 - 1).toFixed(2) }));
      put(over, list.map(({ i, t: name, tone, old }) => {
        const [x, y] = xy[i], q = seat.get(i), k = old ? t : 1, gap = old ? old.side * old.gap + (q.side * q.gap - old.side * old.gap) * k : q.side * q.gap, up = old ? old.up + (q.up - old.up) * k : q.up, o = old ? 1 : Math.max(0, t * 2 - 1).toFixed(2);
        return [Math.hypot(gap, up) > 19 && s("path.lead", { d: `M${x + Math.sign(gap) * 7} ${y + up * 0.2}L${x + gap - Math.sign(gap) * 3} ${y + up}`, opacity: o }), s("text", { class: tone, x: x + gap, y: y + up + 6, "text-anchor": gap > 0 ? "start" : "end", opacity: o }, name)];
      }));
    };
    const set = async (o, still) => {
      const me = ++run, from = xy; // 途中で呼ばれたら、いまの場所から滑り直す
      now = o;
      if (!W) return;
      const big = Math.round(o.h * (roomy() ? 1.28 : 1) + Math.max(0, W - 351) * 0.3), same = big === H;
      H = big;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      const to = fit(o.P, W, H, 16), was = seat, list = [...(o.names || []).map((i) => ({ i, t: words[i], tone: null })), ...(o.base != null ? [{ i: o.base, t: words[o.base], tone: "base" }, { i: o.near.j, t: `${words[o.near.j]} ${f2(o.near.c)}`, tone: "near" }] : [])];
      seat = seats(list, to);
      marks.forEach((e, i) => e.setAttribute("class", `l-embed-k k${team[i]}` + ((o.names || []).includes(i) ? " named" : i === o.base ? " base" : i === o.near?.j ? " near" : "")));
      for (const x of list) { x.old = was.get(x.i); marks[x.i].parentNode.append(marks[x.i]); }
      const say = o.base != null ? `「${words[o.base]}」に、いちばん近い言葉は「${words[o.near.j]}」。近さ${f2(o.near.c)}` : `${words.length}語の地図`;
      for (const [k, v] of Object.entries(o.lock ? { role: "img", tabindex: -1, "aria-label": say } : { role: "slider", tabindex: 0, "aria-label": "調べる言葉", "aria-valuemin": 1, "aria-valuemax": words.length, "aria-valuenow": o.base + 1, "aria-valuetext": say })) svg.setAttribute(k, v);
      if (still || !from || !same || M.calm()) { xy = to; paint(list, 1); return; }
      await glide(700, () => me === run && el.isConnected, (t) => { xy = to.map((p, i) => [from[i][0] + (p[0] - from[i][0]) * t, from[i][1] + (p[1] - from[i][1]) * t]); paint(list, t); });
    };
    svg.addEventListener("click", (e) => {
      if (!now || now.lock) return;
      const b = svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i = xy.reduce((m, p, j) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(xy[m][0] - x, xy[m][1] - y) ? j : m), 0);
      if (Math.hypot(xy[i][0] - x, xy[i][1] - y) < 34) onPick(i);
    });
    svg.addEventListener("keydown", (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k || !now || now.lock) return; e.preventDefault(); onPick((now.base + k + words.length) % words.length); });
    return { el, set };
  };
  /** まとめの小さな地図 */
  const mini = (H, k) => h("div.l-embed-mini", { role: "img", "aria-label": `学習${fmt.int(H.steps[k])}回の地図` }, s("svg", { viewBox: "0 0 108 88", "aria-hidden": "true" }, fit(H.at[k].map, 108, 88, 9).map(([x, y], i) => dot(H.team[i], [x, y, 0.62]))), h("span", `${fmt.int(H.steps[k])}回`));

  /* ------------------------------------------------ 5節の図: 分かれる道 */

  /** 同じ「大きな」が、2つの文の中で層を通っていく道。上の札が入口で、弧1つが層1つ。
      入口から見た2本の道の開きは、その層を出たときの、2つの数の並びの本物の角度。出口の札は、次に来やすい言葉の1位
        ox, oy: 入口の場所 / k: 縮尺 / ang: 層ごとの角度 / out: 出口の言葉 / go: どこまで進んだか (0 入口 〜 3 出口) / names: 真なら、層の名前と角度を書く / apart: 入口の札2枚の、重なる前のずれ */
  const road = ({ ox, oy, k = 1, ang, out, go = 3, names, apart = 0 }) => {
    const R = [0, 76, 128, 182].map((r) => r * k), A = [0, ...ang], OUT = 31, at = (r, a, side = 1) => { const q = (a * Math.PI) / 360; return [ox + side * r * Math.sin(q), oy + r * Math.cos(q)]; }, xy = (p) => p.map((v) => v.toFixed(1)).join(" ");
    /** u まで進んだときの場所。となりの層までのあいだに、なめらかに開く */
    const spot = (u, side) => { const i = Math.min(2, Math.floor(u)), t = Math.min(1, u - i); return at(R[i] + (R[i + 1] - R[i]) * t, A[i] + (A[i + 1] - A[i]) * t * t * (3 - 2 * t), side); };
    const trace = (side) => { const l = []; for (let u = 0; u < go; u += 0.06) l.push(spot(u, side)); return [...l, spot(go, side)]; };
    const card = (x, y, w, text, cls) => [s("rect", { class: cls, x: x - w / 2, y: y - 17, width: w, height: 34, rx: 5 }), s("text.word", { x, y: y + 7 }, text)], wide = (t) => 20 * [...t].length + 18;
    const END = names ? 100 : 116, arc = (r) => `M${xy(at(r, END, -1))}A${r} ${r} 0 0 0 ${xy(at(r, END))}`, nodes = R.slice(1).flatMap((r) => [s("path.rim", { d: arc(r - 10 * k) }), s("path.layer", { d: arc(r - 10 * k) })]);
    if (go > 0) {
      const [l, r] = [trace(-1), trace(1)], done = Math.floor(go + 1e-6);
      nodes.push(s("path.wash", { d: "M" + [...l, ...r.slice().reverse()].map(xy).join("L") + "z" }), s("path", { class: "way w1", d: "M" + r.map(xy).join("L") }), s("path", { class: "way w0", d: "M" + l.map(xy).join("L") }));
      for (let i = 1; i <= done; i++) for (const side of [1, -1]) { const [x, y] = spot(i, side); nodes.push(s("circle", { class: side < 0 ? "w0" : "w1", cx: x, cy: y, r: 4 + 2 * k })); }
      if (done === 3) {
        const [p, q] = [at(R[3] + OUT, ang[2], -1), at(R[3] + OUT, ang[2])];
        if (out[0] === out[1]) nodes.push(...card(ox, p[1], q[0] - p[0] + wide(out[0]) - 14, out[0], "both"));
        else nodes.push(...card(...q, wide(out[1]), out[1], "c1"), ...card(...p, wide(out[0]), out[0], "c0"));
      }
      if (names) for (let i = 1; i <= done; i++) { const [x, y] = at(R[i] - 10 * k, 98); nodes.push(s("text.num", { x, y: y + 5 }, `${Math.round(ang[i - 1])}度`)); }
    } else nodes.push(s("path.yet", { d: `M${ox} ${oy + 6}V${oy + R[3] + 12}` }), ...card(ox, oy + R[3] + OUT, 46, "？", "yet"));
    if (names) for (let i = 1; i < 4; i++) { const [x, y] = at(R[i] - 10 * k, 98, -1); nodes.push(s("text", { x, y: y + 5 }, `${i}層目`)); }
    if (names) nodes.push(s("text", { x: ox, y: oy + R[3] + OUT + 35 }, "次の言葉"));
    return [...nodes, ...(apart > 0 ? [-1, 1] : [0]).flatMap((d) => card(ox + d * apart, oy - 20, wide("大きな"), "大きな"))];
  };

  /** 2つの文と、分かれる道。fork.set({ places, ang, out, go, press }, { still, from }) で、道が前の開きから動く。
      from: 0 なら、入口から道を伸ばす / meet: 真なら、2枚の「大きな」が1枚に重なるところから見せる / press: 真なら、場所の札を押せる */
  const fork = ({ onFlip }) => {
    const words = [0, 1].map((i) => h("button.l-embed-word", { type: "button", onclick: () => onFlip(i) })), svg = s("svg", { role: "img" }), el = fitted("l-embed-fork", (w) => { W = w; paint(); });
    let W = 0, now = null, run = 0;
    el.append(h("div.l-embed-lines", words.map((b) => h("p.l-embed-line", b, "で太郎は"))), svg);
    const paint = () => {
      if (!W || !now) return;
      const k = Math.max(1, Math.min(1.5, (W - 20) / 310)), H = 42 + 182 * k + 72, ox = W / 2, apart = (now.meet || 0) * (ox - 62), side = (x, d) => { const e = ox - d * 48; return [s("path.into", { d: `M${x} 3Q${x} 22 ${e} 22` }), s("path.into", { d: `M${e - d * 7} 17L${e} 22L${e - d * 7} 27` })]; };
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      put(svg, !apart && [side(62, 1), side(W - 62, -1)], road({ ox, oy: 42, k, names: true, ...now, apart }));
      svg.setAttribute("aria-label", now.go < 3 ? "2つの文の「大きな」が、同じ入口から3つの層へ進む図" : `2つの「大きな」の開き。${now.goal.map((a, i) => `${i + 1}層目のあと${Math.round(a)}度`).join("、")}。次に来やすい言葉の1位は、「${now.places[0]}」の文が「${now.out[0]}」、「${now.places[1]}」の文が「${now.out[1]}」`);
    };
    return { el, async set({ places, ang, out, go = 3, press }, { still, from, meet } = {}) {
      const me = ++run, was = now?.ang || ang, start = from ?? go;
      words.forEach((b, i) => { put(b, places[i], press && s("svg.f-swap", { viewBox: "0 0 11 15", "aria-hidden": "true" }, s("path", { d: "M2 5l3.5-3.5L9 5M2 10l3.5 3.5L9 10" }))); b.disabled = !press; b.classList.toggle("l-embed-turn", !!press); b.setAttribute("aria-label", press ? `${["左", "右"][i]}の文の場所。いまは「${places[i]}」。押すと替わる` : places[i]); });
      const show = (t) => { now = { places, goal: ang, out, go: start + (go - start) * t, ang: from == null ? ang.map((a, i) => was[i] + (a - was[i]) * t) : ang }; paint(); };
      if (still || M.calm()) return show(1);
      if (meet) { show(1); const slide = (t) => { now = { ...now, meet: 1 - t }; paint(); }; /* 割合で持つ。はじめは、まだ図の幅が決まっていない */ slide(0); await M.sleep(900); await glide(900, () => me === run && el.isConnected, slide); return; }
      await glide(from == null ? 600 : 1400, () => me === run && el.isConnected, show);
    } };
  };
  /** まとめの小さな図: 2つの文の場所と、道の開きと、出口の言葉 */
  const twig = (places, ang, out) => h("div.l-embed-fork", { role: "img", "aria-label": `「${places[0]}」と「${places[1]}」の文は、出口で${Math.round(ang[2])}度開く` }, s("svg", { viewBox: "0 2 168 170", "aria-hidden": "true" }, s("text.word", { x: 18, y: 27 }, places[0]), s("text.word", { x: 150, y: 27 }, places[1]), road({ ox: 84, oy: 40, k: 0.46, ang, out }), s("text.num", { x: 147, y: 61 }, `${Math.round(ang[2])}度`)));

  /** 確認テストの図: 2本の矢印。turn: それぞれの向き (度) / len: それぞれの長さ */
  const couple = (turn, len) => h("div.l-embed-fan", s("svg", { viewBox: "0 0 96 100", width: 78, height: 81, "aria-hidden": "true" }, turn.map((a, i) => M.stroke(M.pen("couple" + a).arrow(12, 88, 12 + len[i] * Math.cos((a * Math.PI) / 180), 88 - len[i] * Math.sin((a * Math.PI) / 180), 8), i ? "ray hot" : "base"))));

  M.lesson("embed", {
    keywords: ["埋め込み", "ベクトル", "コサイン類似度"],
    goals: ["トークンが、数の並び（埋め込み）に置きかわることを説明できる", "2つの言葉の近さを、向きで測る方法を説明できる", "近さは「使われ方の近さ」だと、例を挙げて言える"],
    tomorrow: ["似ている順に出る検索では、反対の内容が混じっていないかを見る。", "社内だけの呼び名は、意味を一言添えてAIに渡す。", "言葉の地図で近くに見えても、元の近さの値を確かめる。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "numbers",
        title: "トークンは96個の数になる",
        figure: "埋め込みの表",
        cards: [
          { kind: "see", say: "ページの中で動く小さなモデル「豆LLM」は、[[token|トークン]]ごとに、表の1行を取り出します。" },
          { kind: "guess", key: "swap", say: "「行きました」を「出かけました」に替えると、縞はどうなるでしょう。", options: ["ほとんど同じ", "半分ほど違う", "まるで違う"] },
          { kind: "see", say: "「行きました」の数が大きい順に、縞を並べかえました。似た縞だけが、そろいます。" },
          { kind: "touch", say: "いちばん上の言葉と、縞がよく似ているのはどれでしょう。押して確かめてください。", goals: [{ id: "match", t: "3問とも見つける" }] },
          { kind: "got", say: "[[embedding|埋め込み]]は、トークンを表す<mark>数の並び</mark>です。使われ方が似た言葉は、並びも似ます。", sub: "数の並びは[[vector|ベクトル]]、個数は[[dimension|次元]]と呼びます。", big: { as: "partly", t: "次元は、GPT-2の最小のモデルで768、Llama 3.1の最大のモデルで16,384です。" }, work: "言い方の違う文書を探すなら、[[vectorsearch|ベクトル検索]]が向きます（[[no:rag]]）。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, B = book(model, tok), { d } = B;
          const SAY = ["太郎", "は", "川", "へ", "行きました"], WAS = "行きました", NOW = "出かけました";
          const QUIZ = [{ w: "ある日", list: ["本", "ある朝", "市場"], ok: 1 }, { w: "大きな", list: ["動物", "画家", "小さな"], ok: 2 }, { w: "川", list: ["海", "医者", "花子"], ok: 0 }];
          const order = (w) => { const r = B.row(w); return Array.from({ length: d }, (_, j) => j).sort((a, b) => r[b] - r[a]); };

          const table = sheet(model, tok, ctx.signal), toks = h("div.l-embed-toks"), rows = h("div.l-embed-rows"), zoom = h("div.l-embed-zoom"), live = new Map();
          const el = F.scene("embed-numbers", toks, table.el, rows, zoom);
          let run = 0; // 動きの番号。変わると、前の動きは止まる

          /** 縞の行を並べる。by: その言葉の値の順に、どの行の縞も並べかえる。前からある行は使い回すので、縞が横に動いて並びかわる */
          const lay = (list, by) => {
            const seen = new Set(), at = by && [];
            if (by) order(by).forEach((j, k) => (at[j] = k));
            const els = list.map((x) => {
              const key = (x.press ? "b" : "d") + x.w;
              let r = live.get(key);
              const first = !r;
              if (first) { const b = band(d), name = h("span.l-embed-name"); r = { b, name, el: h(x.press ? "button" : "div", { type: x.press ? "button" : null, role: x.press ? null : "img" }, name, b.el) }; live.set(key, r); if (x === list[0]) r.el.append(h("span.l-embed-sign", { "aria-hidden": "true" }, h("i.l-embed-up", "＋"), h("i.l-embed-down", "−"))); }
              seen.add(key);
              if (x.press) { r.el.onclick = x.press; r.el.setAttribute("aria-disabled", String(!!x.off)); }
              put(r.name, x.hide ? "？" : x.w, x.ok != null && M.maru(x.ok));
              r.el.className = ["l-embed-row", x === list[0] && "top", x.base && "base", x.ok && "ok", x.dim && "dim", x.off && "off", first && x.pull && "new"].filter(Boolean).join(" ");
              r.el.setAttribute("aria-label", (x.hide ? `縞${x.no}` : `「${x.w}」の縞`) + (by && by !== x.w ? `。「${by}」と、${d}個のうち${B.same(by, x.w)}個は、プラスかマイナスかが同じ` : ""));
              r.b.el.classList.toggle("still", first);
              r.b.set(B.row(x.w), at);
              if (first) requestAnimationFrame(() => r.b.el.classList.remove("still"));
              return r.el;
            });
            for (const [k, r] of live) if (!seen.has(k)) { r.el.remove(); live.delete(k); }
            rows.querySelector(".wait")?.remove();
            els.forEach((e, i) => { if (rows.children[i] !== e) rows.insertBefore(e, rows.children[i] || null); });
          };
          const wipe = () => { rows.querySelector(".wait")?.remove(); for (const r of live.values()) r.el.remove(); live.clear(); };
          const chips = (words, sel, press) => { toks.hidden = false; put(toks, words.map((w, i) => (press ? h("button.f-tk", { type: "button", "aria-pressed": String(i === sel), "aria-label": `「${w}」の行を取り出す`, onclick: () => press(i) }, w) : h("span.f-tk", { class: i === sel ? "mine" : null }, w)))); };
          /** 左端の6本を広げて、数と並べる */
          const widen = (w) => { zoom.hidden = false; put(zoom, s("svg", { viewBox: `0 0 ${d} 15`, preserveAspectRatio: "none", "aria-hidden": "true" }, s("path", { d: `M0 0V15M6 0L${d} 15` })), F.cap("左端の6個"), h("div.l-embed-lens", { role: "img", "aria-label": `「${w}」の、はじめの6個の数。${[...B.row(w).slice(0, 6)].map(f2).join("、")}` }, [...B.row(w).slice(0, 6)].map((v) => h("span", { class: v > 0 ? "up" : "down", style: { "--a": tone(v).toFixed(2) } }, h("i"), h("small", f2(v)))))); };

          /* 見る: 札の行を1つずつ取り出していく。押すと、その札で止まる */
          const pull = (i, still) => {
            const at = toks.contains(document.activeElement);
            chips(SAY, i, (k) => { run++; ctx.state.sel = k; pull(k); });
            if (at) toks.children[i].focus({ preventScroll: true });
            table.roll(B.no(SAY[i]), still);
            wipe(); lay([{ w: SAY[i], pull: !still }]); widen(SAY[i]);
          };
          const auto = async () => {
            const me = run;
            pull(ctx.state.sel ?? 0, true);
            if (M.calm() || ctx.state.sel != null) return;
            for (let i = 1; ; i = (i + 1) % SAY.length) { await M.sleep(2100); if (me !== run || ctx.signal.aborted || toks.contains(document.activeElement)) return; pull(i); }
          };
          /* 予想: 言葉を替えると、表が回って、2本目の縞が出る */
          const before = () => { chips(SAY, 4); table.roll(B.no(WAS), true); lay([{ w: WAS }]); rows.append(h("div.l-embed-row.wait", { "aria-hidden": "true" }, h("span.l-embed-name", NOW))); };
          const after = (still) => { chips([...SAY.slice(0, 4), NOW], 4); table.roll(B.no(NOW), still); lay([{ w: WAS }, { w: NOW, pull: !still }]); };
          const tell = (k) => {
            const same = h("b", `${B.same(WAS, NOW)}個`);
            if (k === 0) ctx.result(`予想どおりです。${d}個のうち`, same, "は、プラスかマイナスかが同じです。");
            else if (k === 1) ctx.result(`半分も変わりません。${d}個のうち`, same, "は、プラスかマイナスかが同じです。");
            else ctx.result(`行は離れていても、縞はほぼ同じです。${d}個のうち`, same, "は、プラスかマイナスかが同じです。");
          };
          /* 並べかえ: 元の順で見せてから、動かす */
          const arrange = async () => {
            const me = run, list = [{ w: WAS, base: true }, { w: NOW }, { w: "太郎" }];
            table.roll(B.no(WAS), true);
            if (!M.calm()) { lay(list); await M.sleep(900); if (me !== run || ctx.signal.aborted) return; }
            table.sort(order(WAS)); lay(list, WAS);
          };
          /* さわる: 名前を隠した3本から、似た縞を選ぶ */
          const G = (ctx.state.game ??= { q: 0, tried: [], won: 0 });
          const board = (by) => {
            const { w, list, ok } = QUIZ[G.q], over = G.tried.includes(ok);
            lay([{ w, base: true }, ...list.map((x, k) => { const hit = G.tried.includes(k); return { w: x, no: k + 1, hide: !over && !hit, ok: hit ? k === ok : null, dim: over && k !== ok, off: over || hit, press: () => choose(k) }; })], by);
          };
          const game = async (fresh) => {
            const me = run, { w } = QUIZ[G.q];
            table.sort(); table.roll(B.no(w), !fresh);
            if (!M.calm()) { board(); await M.sleep(700); if (me !== run || ctx.signal.aborted) return; }
            table.sort(order(w)); board(w);
          };
          const hear = () => {
            const { w, list, ok } = QUIZ[G.q], k = G.tried[G.tried.length - 1];
            ctx.count("match", `${G.won}/3`);
            if (k == null) { ctx.result(); return ctx.tools(); }
            const same = B.same(w, list[k]);
            if (k !== ok) return ctx.result(h("b", `「${list[k]}」`), "でした。プラスかマイナスかが同じなのは", h("b", `${same}個`), "で、半分ほどです。");
            ctx.result(h("b", `「${list[k]}」`), `でした。${d}個のうち`, h("b", `${same}個`), "は、プラスかマイナスかが同じです。");
            if (G.q < 2) ctx.tools(F.push("次の問題", () => ahead(G.q + 1), { fill: true }));
            else ctx.tools(F.push("もう一度", () => ahead(0), { quiet: true, icon: "replay" }));
          };
          const ahead = (q) => { run++; G.q = q; G.tried = []; wipe(); hear(); game(true); rows.querySelector("button")?.focus({ preventScroll: true }); }; // 押したボタンは消えるので、選んでいる場所を次の問題の1本目へ移す
          const choose = (k) => {
            const { w, list, ok } = QUIZ[G.q];
            if (G.tried.includes(k) || G.tried.includes(ok)) return;
            run++; G.tried.push(k);
            if (k === ok) G.won = Math.max(G.won, G.q + 1);
            table.sort(order(w)); table.roll(B.no(list[k])); board(w); hear();
            if (G.won === 3) ctx.done("match");
          };
          return {
            el,
            to(i) {
              run++;
              toks.hidden = zoom.hidden = true; table.el.hidden = i === 4;
              wipe(); table.sort();
              if (i === 0) auto();
              if (i === 1) { const k = ctx.guess("swap"); if (k == null) before(); else { after(true); tell(k); } }
              if (i === 2) arrange();
              if (i === 3) { game(false); hear(); }
              if (i === 4) lay([{ w: "川", base: true }, { w: "海" }, { w: "医者" }], "川");
            },
            pick(key, k) { run++; after(false); tell(k); },
          };
        },
        more: { title: "1つ1つの数に、意味はあるのか", html: `<p>ふつう、1つの数だけを見ても、意味は読み取れません。「3番目は大きさ、4番目は色」のような割り当てを、人が決めてはいないからです。</p>
<p>数は、次のトークンを当てる学習の中で、自動で決まります。意味に当たるものは、1つの数ではなく、数の組み合わせや、ほかの言葉との位置関係に表れます。だから、数を1つずつ読むのではなく、2つの並びを丸ごと比べます。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 */
      {
        id: "angle",
        title: "近さを、向きで測る",
        figure: "2本の矢印と影",
        cards: [
          { kind: "see", say: "96個の数を、1本の矢印と見なします。開きが小さいほど影が長く、近い言葉です。" },
          { kind: "guess", key: "near", say: "豆LLMで、「大きな」にいちばん近い言葉はどれでしょう。", options: ["赤い", "小さな", "魚"] },
          { kind: "touch", say: "反対の意味の言葉を4組、並べました。押して、近さを比べてください。", goals: [{ id: "far", t: "遠い1組を見つける" }] },
          { kind: "got", say: "近さは、矢印の<mark>向きのそろい方</mark>で測ります。その値が[[cosine|コサイン類似度]]です。", sub: "反対の意味でも近い理由は、次の節で見ます。", big: { as: "same", t: "検索用の埋め込みも、ふつうこの値で比べます。反対語が近くなることも、知られています。" }, work: "検索には反対の内容も混じるので、「承認ずみ」などは項目で絞り込みます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), B = book(model, ctx.tok);
          const PAIRS = [["大きな", "小さな"], ["いいですよ", "だめです"], ["夏の日", "冬の日"], ["喜びました", "泣きました"]], FAR = 3, OPT = ["赤い", "小さな", "魚"], ANSWER = 1;
          const rays = fan(), note = F.cap("正しい角度は、「大きな」との間だけ"), tiles = h("div.l-embed-pairs", { role: "group", "aria-label": "反対の意味の組" }), sum = h("div.l-embed-three");
          const el = F.scene("embed-angle", rays.el, note, tiles, sum);
          const G = (ctx.state.pairs ??= { seen: [0], at: 0 }); // 「大きな」「小さな」は前のカードで測ったので、比べる相手として、はじめから置く
          let run = 0;

          /* 見る: 「川」に対して、「海」と「花子」を行き来する */
          const sway = async () => {
            const me = run;
            rays.set("川", [{ w: "海", c: B.cos("川", "海"), hot: true }], { still: true });
            if (M.calm()) return;
            for (let i = 1; ; i++) { await M.sleep(2300); if (me !== run || ctx.signal.aborted) return; const w = ["海", "花子"][i % 2]; rays.set("川", [{ w, c: B.cos("川", w), hot: true }]); }
          };
          const reveal = (still) => { note.hidden = false; rays.set("大きな", OPT.map((w, i) => ({ w, c: B.cos("大きな", w), hot: i === ANSWER })), { still, from: 0 }); };
          const tell = (k) => {
            const near = B.cos("大きな", "小さな"), mine = B.cos("大きな", OPT[k]);
            if (k === ANSWER) ctx.result("予想どおり、反対の意味の", h("b", `「小さな」${f2(near)}`), "が、いちばん近い言葉です。");
            else ctx.result(h("i", `「${OPT[k]}」`), `は${f2(mine)}。反対の意味の`, h("b", `「小さな」${f2(near)}`), "が、もっと近い言葉です。");
          };
          const show = (still) => { const [a, b] = PAIRS[G.at]; rays.set(a, [{ w: b, c: B.cos(a, b), hot: true }], { still }); };
          const board = () => {
            const at = [...tiles.children].indexOf(document.activeElement);
            put(tiles, PAIRS.map(([a, b], i) => { const c = B.cos(a, b), seen = G.seen.includes(i); return h("button.l-embed-pair", { type: "button", "aria-pressed": String(G.at === i), "aria-label": `「${a}」と「${b}」の近さを測る${seen ? `。近さ${f2(c)}` : ""}`, onclick: () => measure(i) }, h("span", a), h("span", b), h("b", { class: seen ? null : "yet" }, seen ? f2(c) : "？")); }));
            if (at >= 0) tiles.children[at].focus({ preventScroll: true });
          };
          const hear = () => {
            if (!G.moved) return ctx.result(); // 押す前は、カードの文を見せておく
            const [a, b] = PAIRS[G.at], c = B.cos(a, b), ang = Math.round(degree(c));
            if (G.at === FAR) ctx.result(h("i", `「${a}」「${b}」`), "は", h("b", f2(c)), "。開きは", h("b", `${ang}度`), "で、直角に近い向きです。");
            else ctx.result(h("i", `「${a}」「${b}」`), "は", h("b", f2(c)), "。反対の意味なのに、近い組です。");
          };
          function measure(i) {
            run++; G.at = i; G.moved = true;
            if (!G.seen.includes(i)) G.seen.push(i);
            show(); board(); hear();
            if (i === FAR) ctx.done("far");
          }
          return {
            el,
            to(i) {
              run++;
              rays.el.hidden = i === 3; note.hidden = true; tiles.hidden = i !== 2; sum.hidden = i !== 3;
              if (i === 0) sway();
              if (i === 1) { const k = ctx.guess("near"); if (k == null) rays.set("大きな", [], { still: true }); else { reveal(true); tell(k); } }
              if (i === 2) { show(true); board(); hear(); }
              if (i === 3 && !sum.children.length) put(sum, [[0, "同じ向き"], [60, "60度"], [90, "直角"]].map(([a, t]) => tiny(a, t)));
            },
            pick(key, k) { run++; reveal(false); tell(k); },
          };
        },
        more: { title: "女王は「王−男＋女」か", html: `<p>埋め込みで「王」から「男」を引いて「女」を足すと、「女王」にいちばん近くなる、という有名な例があります。ただし、計算に使った3語を、答えの候補から外したときの話です。</p>
<p>同じ形の問題を約2万問集めた試験の正答率は、3語を外すと74%、外さないと21%でした（2020年の検証）。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "why",
        title: "近さは、使われ方から生まれる",
        figure: "穴のあいた4つの文",
        cards: [
          { kind: "see", say: "豆LLMの学習データに、「花子は画家です」は333回、「花子は農家です」は0回です。" },
          { kind: "guess", key: "near", say: "学習のあと、「画家」にいちばん近くなった言葉はどれでしょう。", options: ["農家", "栗", "豆腐"] },
          { kind: "touch", say: "2つの言葉を続けて押してください。線が太いほど、近い組です。", goals: [{ id: "far", t: "遠い2組を見つける" }] },
          { kind: "got", say: "近さは、意味ではなく、<mark>学習データでの使われ方</mark>から生まれます。", sub: "反対の意味でも、同じ穴に入る言葉は近くなります。", big: { as: "partly", t: "学習データが大量なら、意味の似た言葉は使われ方も似るので、近くなります。" }, work: "学習データにない社内の呼び名は、意味を添えて渡します。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), B = book(model, ctx.tok);
          const WORDS = ["画家", "栗", "農家", "豆腐"], OPT = [2, 1, 3], WIRE = [2, 0, 4], near = LINKS.map(([a, b]) => B.cos(WORDS[a], WORDS[b])), name = (i) => `「${WORDS[i]}」`;
          const G = (ctx.state.links ??= { seen: [], hot: null, from: null });
          let run = 0;
          const TALK = { who: ["花子は", "太郎は"], tail: ["です", "が好きです"], words: WORDS, times: COUNT, near }, fr = frames({ ...TALK, onPick: (i) => press(i) });
          const sum = h("div", { hidden: true }), el = F.scene("embed-why", fr.el, sum);

          /* 見る: 回数を数え上げる。そのあと、仕事の2語を入れちがいにはめて、戻す */
          const rise = async () => {
            const me = run, alive = () => me === run && !ctx.signal.aborted;
            if (!(await glide(900, alive, (t) => fr.paint({ count: t, heap: true, lock: true }))) || M.calm()) return;
            for (let swap = true; ; swap = !swap) { await M.sleep(2300); if (!alive()) return; fr.paint({ count: 1, swap, heap: true, lock: true }); }
          };
          const answer = () => fr.paint({ count: 1, wires: WIRE, hot: 0, on: [0], lock: true });
          const tell = (k) => {
            const top = h("b", `${name(1)}${f2(near[0])}`);
            if (OPT[k] === 1) ctx.result("予想どおり、", top, `がいちばんです。同じ仕事の${name(2)}は`, h("b", f2(near[2])), "でした。");
            else if (OPT[k] === 2) ctx.result(h("i", name(2)), "は", h("b", f2(near[2])), "。同じ仕事の言葉よりも、", top, "のほうが近い言葉です。");
            else ctx.result(h("i", name(3)), "は", h("b", f2(near[4])), "で、3つの中でいちばん遠い言葉です。いちばん近いのは、", top, "です。");
          };
          const board = () => fr.paint({ count: 1, wires: G.seen, hot: G.hot, ring: true, on: G.from != null ? [G.from] : G.hot != null ? LINKS[G.hot] : [] });
          const hear = () => {
            const far = G.seen.filter((k) => k > 3).length;
            ctx.count("far", `${far}/2`);
            if (G.from != null) return ctx.result(h("i", name(G.from)), "と比べる、もう1つの言葉を押してください。");
            if (G.hot == null) return ctx.result();
            const k = G.hot, [a, b] = LINKS[k], pair = [h("i", `${name(a)}${name(b)}`), "は", h("b", f2(near[k]))];
            if (k < 2) ctx.result(...pair, `。どちらも「${["花子は", "太郎は"][k]}」の文に出てきます。`);
            else if (k < 4) ctx.result(...pair, `。どちらも「${["＿です", "＿が好きです"][k - 2]}」の穴に入ります。`);
            else ctx.result(...pair, "。共通の言葉がない、遠い組です。");
          };
          function press(i) {
            run++;
            if (G.from == null) { G.from = i; G.hot = null; }
            else if (G.from === i) G.from = null;
            else {
              const k = LINKS.findIndex(([a, b]) => (a === G.from && b === i) || (a === i && b === G.from));
              G.from = null; G.hot = k;
              if (!G.seen.includes(k)) G.seen.push(k);
            }
            board(); hear();
            if (G.seen.includes(4) && G.seen.includes(5)) ctx.done("far");
          }
          return {
            el,
            to(i) {
              run++;
              fr.el.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 0) rise();
              if (i === 1) { const k = ctx.guess("near"); if (k == null) fr.paint({ count: 1, wait: WIRE, on: [0], lock: true }); else { answer(); tell(k); } }
              if (i === 2) { board(); hear(); }
              if (i === 3 && !sum.children.length) { const all = frames(TALK); put(sum, all.el); all.paint({ wires: [0, 1, 2, 3, 4, 5], name: ["同じ人", "同じ人", "同じ穴", "同じ穴", "", ""] }); }
            },
            pick(key, k) { run++; answer(); tell(k); },
          };
        },
        more: { title: "一度も書かれなかった人で、確かめる", html: `<p>学習データは、架空の「豆の村」の話です。村の設定では、正男は栗が好きな大工ですが、そう書いた文は1つもありません。「大工」と「栗」の近さは0.24で、共通の言葉がない組と同じくらいでした。</p>
<p>仕事・食べ物・動物・場所の32語で、すべての組を平均しても同じです。同じ人の話に出るか、同じ穴に入る組は0.46、どちらでもない組は0.20でした。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "grow",
        title: "言葉の地図が育つ",
        figure: "46語の地図",
        cards: [
          { kind: "see", say: "学習する前の「言葉の地図」です。点1つが1語で、96個の数を平面に写しました。" },
          { kind: "guess", key: "when", say: "学習は6,000回くり返します。仲間ごとに分かれるのは、何回目ごろでしょう。", options: ["60回目", "600回目", "6,000回目"] },
          { kind: "touch", say: "つまみで学習を進めてください。「画家」にいちばん近い言葉が、替わっていきます。", goals: [{ id: "meet", t: "「栗」に替わる回を見つける" }] },
          { kind: "got", say: "学習が進むと、<mark>仲間どうしが集まります</mark>。細かな近さは、そのあとに決まります。", sub: "96個の数を2つに減らして写すので、近さはずれます。", big: { as: "same", t: "大きなモデルの埋め込みも、でたらめな数から始まり、学習の中で決まります。" }, work: "「言葉の地図」は、点の近さだけで決めず、元の近さの値も確かめます。" },
        ],
        async scene(ctx) {
          await M.load("data/embeds.js");
          if (ctx.signal.aborted) return { el: h("div"), to() {} };
          const H = history(), no = (w) => H.words.indexOf(w), WHO = no("画家"), GOAL = no("栗"), SHOW = ["川", "海", "画家", "栗"].map(no), SPLIT = 2; // SPLIT: 60回目 (46語とも、いちばん近い言葉が同じ仲間になる)
          const count = h("b"), step = h("p.l-embed-step", "学習の回数", count), map = atlas({ words: H.words, team: H.team, onPick: (i) => look(i) }), key = legend(), sum = h("div.l-embed-three");
          const G = (ctx.state.grow ??= { at: SPLIT, who: WHO });
          const slide = ui.slider({ label: "学習の回数", min: 0, max: H.steps.length - 1, step: 1, value: G.at, show: (v) => `${fmt.int(H.steps[v])}回`, onInput: (v) => { run++; G.at = v; G.moved = true; board(); hear(); } });
          const el = F.scene("embed-grow", step, map.el, key, slide.el, sum);
          let run = 0;

          /** 名札つきの地図 (見る・予想する) */
          const open = (k, still) => { count.textContent = `${fmt.int(H.steps[k])}回`; return map.set({ P: H.at[k].map, names: SHOW, h: 262, lock: true }, still); };
          const split = async () => { const me = run; for (let k = 1; k <= SPLIT; k++) { await open(k); if (me !== run || ctx.signal.aborted) return; } };
          const tell = (k) => {
            const all = h("b", "46語とも");
            if (k === 0) ctx.result("予想どおり、60回目にはもう分かれています。", all, "、いちばん近い言葉が同じ仲間です。");
            else if (k === 1) ctx.result("もっと早く、60回目には分かれています。", all, "、いちばん近い言葉が同じ仲間です。");
            else ctx.result("全体の1%、60回目には分かれています。", all, "、いちばん近い言葉が同じ仲間です。");
          };
          /** 調べている語と、いちばん近い語 (さわる) */
          const board = (still) => map.set({ P: H.at[G.at].map, base: G.who, near: H.at[G.at].near[G.who], h: 226 }, still);
          const hear = () => {
            if (!G.moved) return ctx.result(); // さわる前は、カードの文を見せておく
            const { j, c } = H.at[G.at].near[G.who], n = H.steps[G.at], top = h("b", `「${H.words[j]}」${f2(c)}`);
            if (G.who !== WHO) { ctx.result(h("i", `「${H.words[G.who]}」`), "にいちばん近い言葉は、", top, "です。"); return ctx.tools(F.push("「画家」に戻す", () => { look(WHO); map.el.querySelector("svg").focus({ preventScroll: true }); }, { quiet: true, icon: "undo" })); }
            ctx.tools();
            if (j !== GOAL) return ctx.result("いちばん近いのは、", top, n === 0 ? "。学習する前なので、偶然です。" : G.at < SPLIT ? "。まだ仲間に分かれていません。" : "。どちらも仕事の言葉です。");
            const first = H.at.findIndex((x) => x.near[WHO].j === GOAL) === G.at;
            ctx.result("いちばん近いのは、", top, first ? "。同じ人の話に出る言葉に替わりました。" : "。もっと前の回でも、「栗」でした。");
            if (first) ctx.done("meet");
          };
          function look(i) { run++; G.who = i; G.moved = true; board(true); hear(); }
          return {
            el,
            to(i) {
              run++;
              step.hidden = i > 1; slide.el.hidden = i !== 2; map.el.hidden = i === 3; sum.hidden = i !== 3;
              if (i === 0) open(0, true);
              if (i === 1) { const k = ctx.guess("when"); open(k == null ? 0 : SPLIT, true); if (k != null) tell(k); }
              if (i === 2) { slide.set(G.at); board(true); hear(); }
              if (i === 3 && !sum.children.length) put(sum, [0, SPLIT, H.steps.length - 1].map((k) => mini(H, k)));
            },
            pick(key, k) { run++; split(); tell(k); },
          };
        },
        more: { title: "点が隣でも、近いとは限らない", html: `<p>6,000回の地図では、「美咲」と「一郎」の点が隣に並びます。でも、元の96個の数で測ると、近さは0.10しかありません。</p>
<p>96個の数を2つに減らすと（[[pca|主成分分析]]）、写し切れない違いが残ります。この地図に写っているのは、点の散らばりの30%です。地図で当たりを付けたら、元の数で確かめます。</p>` },
      },

      /* ---------------------------------------------------------------- 5節 */
      {
        id: "context",
        title: "同じ言葉でも、文脈で変わる",
        figure: "層を通って分かれる道",
        cards: [
          { kind: "see", say: "2つの文の「大きな」は、計算の段（[[layer|層]]）の入口では、同じ埋め込みです。" },
          { kind: "guess", key: "where", say: "層を通ると、2つの「大きな」は離れます。大きく離れるのは、何層目でしょう。", options: ["1層目", "2層目", "3層目"] },
          { kind: "touch", say: "藍色の札を押すと、場所が替わります。出口の札は、次に来やすい言葉の1位です。", goals: [{ id: "pair", t: "次の言葉が同じ組を見つける" }] },
          { kind: "got", say: "同じ言葉でも、層を通ると、<mark>文脈に合わせて数の並びが変わり</mark>、次の言葉も変わります。", sub: "入口で、何番目かを表す[[position|位置の情報]]も足します。", big: { as: "same", t: "ほかのモデルの研究でも、上の層ほど、文脈による違いが大きい傾向でした（2019年）。" }, work: "似た文を探すなら、文ごとの埋め込みを使います。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, memo = {};
          const PLACES = ["川", "畑", "森", "町", "山", "海"], FIRST = ["川", "森"]; // 左だけ、右だけ、交互のどの押し方でも、6回までに行き先が同じ組 (川と海、森と山) に着く並び
          /** その場所の文で、「大きな」が入口と各層のあとに持つ数の並びと、次のトークンの予想の1位。
              1位は、出口の数の並びと向きがいちばん近い言葉でもある (6か所とも、語彙448個と比べて確かめた) */
          const walk = (p) => (memo[p] ??= (() => {
            const r = model.run([tok.bos, ...tok.encode(`${p}で太郎は大きな`)], { inspect: true });
            return { v: r.resid.map((x) => x[x.length - 1]), out: tok.vocab[M.argmax(r.logits)] };
          })());
          const look = ([a, b]) => ({ places: [a, b], ang: [1, 2, 3].map((k) => degree(M.cosine(walk(a).v[k], walk(b).v[k]))), out: [walk(a).out, walk(b).out] });
          const G = (ctx.state.fork ??= { places: [...FIRST], moved: false });
          const way = fork({ onFlip: (i) => flip(i) }), sum = h("div.l-embed-two"), el = F.scene("embed-context", way.el, sum);
          const tell = (k) => {
            const { ang } = look(FIRST), [a, b, c] = ang.map((x) => h("b", `${Math.round(x)}度`));
            if (k === 2) ctx.result("予想どおり、3層目です。開きは、", b, "から", c, "に広がりました。");
            else ctx.result(h("i", `${k + 1}層目`), "のあとは", k ? b : a, "です。大きく離れるのは3層目で、", c, "まで開きます。");
          };
          const hear = () => {
            if (!G.moved) return ctx.result();
            const { places: [a, b], ang, out } = look(G.places), head = [h("i", `「${a}」「${b}」`), "の開きは、出口で", h("b", `${Math.round(ang[2])}度`)];
            if (out[0] === out[1]) ctx.result(...head, "。次の言葉は、どちらも", h("b", `「${out[0]}」`), "です。");
            else ctx.result(...head, "。次の言葉は、", h("b", `「${out[0]}」`), "と", h("b", `「${out[1]}」`), "に分かれます。");
          };
          /** 札を押すと、次の場所に替わる。もう片方と同じ場所は飛ばす */
          function flip(i) {
            let k = PLACES.indexOf(G.places[i]);
            do k = (k + 1) % PLACES.length; while (PLACES[k] === G.places[1 - i]);
            G.places[i] = PLACES[k]; G.moved = true;
            const o = look(G.places);
            way.set({ ...o, press: true }); hear();
            if (o.out[0] === o.out[1]) ctx.done("pair");
          }
          return {
            el,
            to(i) {
              way.el.hidden = i === 3; sum.hidden = i !== 3;
              const k = ctx.guess("where");
              if (i === 0 || (i === 1 && k == null)) way.set({ ...look(FIRST), go: 0 }, { still: i === 1, meet: true });
              if (i === 1 && k != null) { way.set(look(FIRST), { still: true }); tell(k); }
              if (i === 2) { way.set({ ...look(G.places), press: true }, { still: true }); hear(); }
              if (i === 3 && !sum.children.length) put(sum, [["川", "海"], FIRST].map((p) => { const o = look(p); return twig(o.places, o.ang, o.out); }));
            },
            pick(key, k) { way.set(look(FIRST), { from: 0 }); tell(k); },
          };
        },
        more: { title: "文を丸ごと1つの埋め込みにする", html: `<p>似た文を探すとき、文の組を1つずつモデルに読ませると、とても時間がかかります。1万文から最も似た組を探すには、約5,000万回の計算が要ります。</p>
<p>文を丸ごと1つの埋め込みにしておけば、モデルに読ませるのは1万回で済みます。2019年の研究（Sentence-BERT）では、約65時間かかっていた作業が、約5秒になりました。</p>` },
      },
    ],

    quiz: [
      { id: "angle", type: "tap", layout: "row", q: "コサイン類似度がいちばん大きい、2本の矢印の組はどれですか。", parts: [
        { name: "長さが違い、ほとんど同じ向きの2本", fig: () => couple([38, 24], [78, 44]), ok: true, why: "測るのは、向きのそろい方です。長さが違っていても、向きが近ければ、値は1に近くなります。" },
        { name: "長さが同じで、60度ほど開いた2本", fig: () => couple([4, 64], [74, 74]), why: "長さはそろっていますが、向きが60度ほど開いています。値は0.5くらいです。" },
        { name: "長さが同じで、直角に開いた2本", fig: () => couple([2, 92], [74, 74]), why: "直角に開いているので、値はほぼ0です。" },
      ] },
      { id: "hole", q: "この4文だけで学習したモデルで、「りんご」にいちばん近い言葉はどれですか。", fig: (fig) => h("div.l-embed-four", [["店で", "りんご", "を売ります"], ["店で", "かさ", "を売ります"], ["畑で", "みかん", "をとります"], ["畑で", "大根", "をとります"]].map((t) => fig.strip(t))), options: [
        { t: "かさ", ok: true, why: "「店で＿を売ります」の、同じ穴に入るからです。近さは、使われ方から生まれます。" },
        { t: "みかん", why: "どちらも果物ですが、この4つの文では、出てくる場所も続く言葉も違います。モデルに見えるのは、文の中での使われ方です。" },
        { t: "大根", why: "「りんご」とは、前後の言葉が違います。同じ穴に入るのは、別の言葉です。" },
      ] },
      { id: "search", q: "埋め込みの検索で「契約中」の会社を探すと、「解約済み」も混じります。どう直しますか。", options: [
        { t: "契約中か解約済みかは、文書に付けた項目で絞り込む", ok: true, why: "近さは、反対の内容を見分けるための数ではありません。はっきり決まる条件は、項目や語句の一致で絞ります。" },
        { t: "近さの基準を上げて、とても近い文書だけを出す", why: "豆LLMでは「いいですよ」と「だめです」も0.88でした。基準を上げても、反対の内容は残ります。" },
        { t: "埋め込みの次元を増やして、文書を読ませ直す", why: "次元を増やしても、似た文脈に出る言葉が近くなる性質は残ります。" },
      ] },
      { id: "read", type: "multi", q: "埋め込みの説明として正しいものを、すべて選んでください。", options: [
        { t: "学習の前は、どの言葉の数もでたらめである", ok: true, why: "仲間どうしが近くに集まるのは、学習が進んでからです。" },
        { t: "地図で隣に見える2語が、元の数では離れていることがある", ok: true, why: "たくさんの数を2つに減らして描くので、写し切れない違いが残ります。" },
        { t: "同じ言葉なら、どの文でも、層を通ったあとの数は同じである", why: "入口の埋め込みは同じでも、層を通るたびに、文脈に合わせて変わります。" },
        { t: "1つ1つの数は、言葉の意味を考えて、人が決めている", why: "数は、次のトークンを当てる学習の中で決まります。人が書き込んだものではありません。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIは、言葉の近さをどうやって計算しているの？」と聞かれました。2〜3文で説明してください。",
      points: ["言葉を、たくさんの数の並び（埋め込み）に置きかえている", "2つの並びの向きがそろっているほど近い、と測っている", "近いのは似た使われ方をする言葉で、意味が同じとは限らない"],
      model: "AIは、言葉を埋め込みという数の並びに置きかえます。2つの並びの向きがそろっているほど、近い言葉とみなします。ただし、近くなるのは似た使われ方をする言葉なので、反対の意味の言葉が近いこともあります。",
    },

    sources: [
      { t: "OpenAI, GPT-2 の公式コード（いちばん小さい版の次元の数と、埋め込みの初めの値）", u: "https://github.com/openai/gpt-2/blob/master/src/model.py" },
      { t: "Meta, llama-models の公式コード（Llama 3.1 の次元の数）", u: "https://github.com/meta-llama/llama-models/blob/main/models/sku_list.py" },
      { t: "Turney, Pantel（2010）, From Frequency to Meaning: Vector Space Models of Semantics", u: "https://arxiv.org/abs/1003.1141" },
      { t: "Nguyen ほか（2016）, Integrating Distributional Lexical Contrast into Word Embeddings for Antonym-Synonym Distinction", u: "https://arxiv.org/abs/1605.07766" },
      { t: "OpenAI, Vector embeddings（検索で、コサイン類似度の順に並べること）", u: "https://developers.openai.com/api/docs/guides/embeddings" },
      { t: "Weller, Lawrie, Van Durme（2024）, NevIR: Negation in Neural Information Retrieval（検索のモデルが、否定の有無を見分けにくいこと）", u: "https://arxiv.org/abs/2305.07614" },
      { t: "Mikolov ほか（2013）, Efficient Estimation of Word Representations in Vector Space", u: "https://arxiv.org/abs/1301.3781" },
      { t: "Nissim ほか（2020）, Fair Is Better than Sensational: Man Is to Doctor as Woman Is to Doctor", u: "https://arxiv.org/abs/1905.09866" },
      { t: "Ethayarajh（2019）, How Contextual are Contextualized Word Representations?", u: "https://arxiv.org/abs/1909.00512" },
      { t: "Reimers, Gurevych（2019）, Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks", u: "https://arxiv.org/abs/1908.10084" },
    ],
  });
})((globalThis.Mame ??= {}));
