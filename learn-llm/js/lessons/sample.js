/* サンプリングと温度の章
   通しの絵は「くじの輪」。幅が確率で、針の止まった所が次のトークンになる。
     1節 輪と温度計 → 2節 輪を開いた帯と、切る線 → 3節 輪を何度も回して書いた4枚の紙 → 4節 輪を中に入れて、外側に守りを付ける。
   図に出る数は、その場で豆LLMが計算した値。くじの目だけは、はじめに見せる分を、種 (seed) で決めてある。
   色は、章のどの図でも同じ: 朱のべた塗り = 1位の候補 / 白と灰 = ふつうの候補 / 黄土 = まれな候補 (輪の「ほか」)。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;
  const enc = (tok, text) => [tok.bos, ...tok.encode(text)];
  const pc = (p) => fmt.pct(p, 0);
  /** 温度1での確率がこれより低いものを、「まれな候補」と呼ぶ */
  const RARE = 0.01;
  /** 温度 t のときの確率。0 は、いつも1位だけを選ぶ */
  const heat = (z, t) => { if (t >= 0.05) return M.softmax(z, t); const p = new Float32Array(z.length); p[M.argmax(z)] = 1; return p; };

  /** 図の高さを替える (幅は、いつも351) */
  const fit = (svg, H) => { svg.setAttribute("viewBox", `0 0 351 ${H}`); svg.setAttribute("height", H); };

  M.css("sample", `
.l-sample-fig, .l-sample-mini, .l-sample-papers, .l-sample-film { --rare: color-mix(in srgb, var(--oudo) 84%, var(--ink)); --rare-mid: color-mix(in srgb, var(--oudo) 48%, var(--sheet)); --rare-wash: color-mix(in srgb, var(--oudo) 15%, var(--sheet)); }
.l-sample-line { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 5px; min-height: 36px; font: 600 var(--fs-note)/1.4 var(--head); color: var(--ink); }
.l-sample-line .given { border-bottom: 2.4px solid var(--ai); }
.l-sample-line .f-tk { min-height: 34px; min-width: 40px; }
.l-sample-line.tight, .l-sample-line.tight .f-tk { font-size: var(--fs-tick); }
@media (max-width: 699px) and (max-height: 650px) { .f-scene.l-sample-snug { gap: 4px; } .l-sample-snug .l-sample-line { min-height: 34px; } }
.l-sample-fig { position: relative; width: 100%; max-width: 460px; margin-inline: auto; }
.l-sample-fig > svg { width: 100%; height: auto; }
.l-sample-fig text { font: 600 var(--fs-note) var(--head); }
.l-sample-fig text.tick { font-size: var(--fs-tick); }
.l-sample-fig text.big { font-size: var(--fs-lead); }
.l-sample-fig text.num { font: 400 var(--fs-tick) var(--mono); fill: var(--ink2); }
.l-sample-fig text.on { fill: var(--sheet); }
.l-sample-fig text.hot { paint-order: stroke; stroke: var(--shu); stroke-width: 4px; stroke-linejoin: round; }
.l-sample-fig text.ai { fill: var(--ai); stroke: none; }
.l-sample-fig text.shu { stroke: none; }
.l-sample-fig .cut { stroke: var(--pencil); stroke-width: 1.3; fill: var(--sheet); }
.l-sample-fig .cut.b { fill: var(--wash); }
.l-sample-fig .cut.top { fill: var(--shu); }
.l-sample-fig .cut.rest, .l-sample-fig .bit.rest { fill: var(--rare-wash); }
.l-sample-fig .hair { stroke: var(--rare); stroke-width: .9; }
.l-sample-fig .dash { stroke-dasharray: 5 5; }
.l-sample-fig .rim { fill: none; stroke: var(--pencil); stroke-width: 2; }
.l-sample-fig .needle path { fill: var(--ink); stroke: var(--sheet); stroke-width: 1.8; stroke-linejoin: round; }
.l-sample-fig .needle.stale { opacity: .3; }
.l-sample-fig .slip { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.4; }
.l-sample-fig .slip.rare { fill: var(--rare-mid); }
.l-sample-fig .slip.wait { stroke: var(--pencil2); stroke-dasharray: 4 4; }
.l-sample-fig .bit { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.3; }
.l-sample-fig .bit.b { fill: var(--wash); }
.l-sample-fig .bit.top { fill: var(--shu-wash); }
.l-sample-fig .off { opacity: .42; }
.l-sample-fig text.down { writing-mode: vertical-rl; font-size: var(--fs-tick); }
.l-sample-fig .ball { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.2; }
.l-sample-fig .ball.rare { fill: var(--rare); stroke: var(--rare); }
.l-sample-fig .chip { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.3; }
.l-sample-fig .chip.top { fill: var(--shu); }
.l-sample-fig .chip.rare { fill: var(--rare-mid); stroke: var(--rare); stroke-width: 1.8; }
.l-sample-fig .fall .ball { animation: l-sample-fall .45s var(--ease) backwards; animation-delay: calc(var(--k) * 9ms); }
@keyframes l-sample-fall { from { opacity: 0; transform: translateY(-34px); } }
@media (prefers-reduced-motion: reduce) { .l-sample-fig .fall .ball { animation: none; } }
.l-sample-hub { position: absolute; display: grid; place-items: center; width: 56px; height: 56px; margin: -28px 0 0 -28px; padding: 0; border: 2.4px solid var(--sheet); border-radius: 50%; background: var(--ai); color: var(--on-ai); font: 700 var(--fs-note)/1 var(--text); cursor: pointer; box-shadow: 0 0 0 1.4px var(--ai); }
.l-sample-hub:hover { background: color-mix(in srgb, var(--ai) 86%, var(--ink)); }
.l-sample-hub:active { transform: scale(.96); }
.l-sample-hub:focus-visible { outline: 3px solid var(--ai); outline-offset: 4px; }
.l-sample-papers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 9px; padding-top: 12px; }
.l-sample-paper { position: relative; display: block; min-width: 0; min-height: 115px; padding: 17px 9px 6px; border: 1.5px solid var(--shu); border-radius: 3px 10px 4px 3px / 3px 9px 3px 4px; background: var(--sheet); color: var(--ink); text-align: left; font: 400 var(--fs-note)/1.44 var(--text); }
button.l-sample-paper { display: grid; align-content: start; cursor: pointer; }
button.l-sample-paper:hover { background: color-mix(in srgb, var(--wash) 50%, var(--sheet)); }
button.l-sample-paper:focus-visible { outline: 3px solid var(--ai); outline-offset: 3px; }
.l-sample-paper.want { border: 2px dashed var(--ai); padding: 16.5px 8.5px 5.5px; }
.l-sample-tag { position: absolute; left: 9px; top: -14px; display: inline-grid; place-items: center; height: 27px; min-width: 66px; padding: 0 9px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--ai); color: var(--on-ai); font: 600 var(--fs-tick)/1 var(--head); }
.l-sample-tag.hole { border: 1.6px dashed var(--pencil2); background: var(--sheet); color: var(--ink2); }
.l-sample-same { position: absolute; right: 9px; top: -14px; height: 27px; padding: 0 8px; border: 2px solid var(--shu); border-radius: var(--wob-s); background: var(--sheet); color: var(--shu-ink); font: 600 var(--fs-tick)/23px var(--head); rotate: 3deg; }
.l-sample-paper .maru { position: absolute; right: 2px; bottom: 0; width: 42px; height: 42px; }
.l-sample-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; overflow-wrap: anywhere; }
.l-sample-text .wait { visibility: hidden; }
.marked .rare { padding: 1px 2px; border-radius: 3px; background: var(--rare-mid); box-shadow: inset 0 -2.4px 0 var(--rare); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
@container stage (max-width: 345px) { .l-sample-paper { font-size: var(--fs-tick); min-height: 110px; } }
@container stage (min-width: 480px) { .l-sample-paper { min-height: 118px; padding-inline: 14px; } }
.l-sample-tags { display: grid; grid-template-columns: auto repeat(4, minmax(0, 1fr)); align-items: center; gap: 8px; font: 600 var(--fs-note)/1 var(--head); }
.l-sample-tags button { min-height: 44px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-lead)/1 var(--head); cursor: pointer; }
.l-sample-tags button:hover:not(:disabled) { background: var(--ai-wash); }
.l-sample-tags button[aria-pressed="true"] { background: var(--ai); color: var(--on-ai); }
.l-sample-tags button:disabled { border: 1.6px dashed var(--pencil2); color: transparent; cursor: default; }
.l-sample-film { display: flex; flex-wrap: wrap; align-items: start; gap: 5px 4px; }
.l-sample-film.l-sample-paper { min-height: 0; padding: 21px 8px 9px; }
.l-sample-step { display: grid; justify-items: center; gap: 2px; min-width: 34px; }
.l-sample-step .f-tk { min-height: 30px; min-width: 34px; font-size: var(--fs-note); }
.l-sample-step button.f-tk { min-height: 38px; min-width: 38px; border: 2px solid var(--ai); background: var(--rare-mid); color: var(--ink); cursor: pointer; }
.l-sample-step .plain { margin-block: 4px; }
.l-sample-step button.f-tk:focus-visible { outline: 3px solid var(--ai); outline-offset: 2px; }
.l-sample-mini { width: 34px; height: 34px; }
.l-sample-mini .cut { stroke: var(--pencil); stroke-width: 1.1; fill: var(--sheet); }
.l-sample-mini .cut.top { fill: var(--shu); }
.l-sample-mini .cut.rest { fill: var(--rare-mid); }
.l-sample-mini .pin { fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linecap: round; }
.l-sample-mini .rim { fill: none; stroke: var(--pencil); stroke-width: 1.4; }
.l-sample-fig .leaf { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.3; }
.l-sample-fig .word { stroke: var(--pencil2); stroke-width: 3; }
.l-sample-fig .word.rare { stroke: var(--rare); stroke-width: 5.6; }
.l-sample-fig .ng { stroke-width: 4; }
.l-sample-fig text.faint { fill: var(--ink2); }
.l-sample-fig .slip.main { fill: var(--shu-wash); }
.l-sample-fig .req { fill: var(--sheet); stroke: var(--ai); stroke-width: 1.8; }
.l-sample-fig .plate { fill: var(--ai); }
.l-sample-fig .rule { stroke: var(--pencil2); stroke-width: 3; }
.l-sample-fig .dot { fill: var(--pencil2); }
.l-sample-fig .cell { fill: none; stroke: var(--pencil2); stroke-width: 1.8; }
.l-sample-fig .pip { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-sample-fig .pip.now { stroke: var(--ink); stroke-width: 2; }
.l-sample-fig .pip.on { fill: var(--shu); stroke: var(--shu); }
.l-sample-fig .guard rect, .l-sample-fig .guard path { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 2.2; }
.l-sample-fig .guard path:not(:first-child), .l-sample-fig .guard.loop path { fill: none; }
.l-sample-fig .guard .hole { fill: var(--sheet); stroke-width: 1.6; }
.l-sample-fig .guard.ghost { opacity: .55; }
.l-sample-fig .guard.ghost rect, .l-sample-fig .guard.ghost path { stroke-dasharray: 5 4; fill: none; }
.l-sample-fig .pop { transform-box: fill-box; transform-origin: center; animation: l-sample-pop .3s var(--ease) backwards; animation-delay: calc(var(--k, 0) * .12s); }
@keyframes l-sample-pop { from { opacity: 0; transform: scale(.82); } }
@media (prefers-reduced-motion: reduce) { .l-sample-fig .pop { animation: none; } }
.l-sample-tools { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
.l-sample-tools button { display: grid; justify-items: center; align-content: center; gap: 4px; min-height: 68px; padding: 4px 0; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 600 var(--fs-tick)/1.2 var(--head); white-space: nowrap; cursor: pointer; }
.l-sample-tools button:hover { background: var(--ai-wash); }
.l-sample-tools button[aria-pressed="true"] { background: var(--ai); color: var(--on-ai); }
.l-sample-tools .used:not([aria-pressed="true"]) { border-style: dashed; background: var(--ai-wash); }
.l-sample-icon { width: 46px; height: 30px; overflow: visible; }
.l-sample-icon rect, .l-sample-icon path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.l-sample-icon rect + rect { fill: var(--sheet); }
[aria-pressed="true"] .l-sample-icon rect + rect { fill: var(--ai); }
.l-sample-icon text { font: 600 var(--fs-tick)/1 var(--head); fill: currentColor; }
.l-sample-gauge { position: relative; width: 100%; max-width: 460px; margin-inline: auto; overflow-x: clip; }
.l-sample-gauge > svg { width: 100%; height: auto; }
.l-sample-gauge text { font: 600 var(--fs-note) var(--head); }
.l-sample-gauge text.num { font: 400 var(--fs-tick) var(--mono); fill: var(--ink2); }
.l-sample-gauge .tube { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.6; }
.l-sample-gauge .warm { fill: var(--ai); stroke: none; }
.l-sample-gauge .knob { fill: var(--ai); stroke: var(--ai); stroke-width: 1.8; }
.l-sample-gauge .knob.still { fill: var(--sheet); stroke: var(--pencil); }
.l-sample-gauge .knob.ghost { fill: var(--sheet); stroke: var(--pencil2); stroke-dasharray: 4 4; }
.l-sample-gauge text.on { fill: var(--on-ai); }
.l-sample-gauge input { position: absolute; top: 0; height: 100%; margin: 0; opacity: 0; cursor: grab; touch-action: pan-y; -webkit-appearance: none; appearance: none; background: none; }
.l-sample-gauge input::-webkit-slider-runnable-track { height: 100%; }
.l-sample-gauge input::-webkit-slider-thumb { -webkit-appearance: none; width: 44px; height: 100%; }
.l-sample-gauge input::-moz-range-track { height: 100%; background: none; }
.l-sample-gauge input::-moz-range-thumb { width: 44px; height: 100%; border: 0; }
.l-sample-gauge input:disabled { display: none; }
.l-sample-gauge:has(input:focus-visible) .knob { outline: 3px solid var(--ai); outline-offset: 3px; }
`);

  /* ------------------------------------------------ 共通の部品: くじの輪 */

  const TURN = Math.PI * 2, n1 = (v) => (Math.round(v * 10) / 10).toString();
  /** 輪の上の点。a は、上から右回りに 0〜1 */
  const spot = (cx, cy, r, a) => [cx + r * Math.sin(a * TURN), cy - r * Math.cos(a * TURN)];
  const slice = (cx, cy, r, a, b) => (b - a > 0.998 ? `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z` : `M${cx} ${cy}L${spot(cx, cy, r, a).map(n1).join(" ")}A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${spot(cx, cy, r, b).map(n1).join(" ")}Z`);
  /** 幅 w・高さ t の字が、a から b の扇の中に収まる所 (中心からのずれ)。収まらなければ null */
  const seat = (R, a, b, w, t, hub) => {
    for (const q of [0.66, 0.72, 0.6, 0.78, 0.54, 0.83]) {
      const [x, y] = spot(0, 0, R * q, (a + b) / 2);
      if (b - a > 0.9995 || [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => { const X = x + (i * w) / 2, Y = y + (j * t) / 2, d = Math.hypot(X, Y), g = (Math.atan2(X, -Y) / TURN + 1) % 1; return d < R - 3 && d > hub && g > a && g < b; })) return [x, y];
    }
    return null;
  };
  /** 輪の外を、a から b まで回る矢印 */
  const back = (cx, cy, r, a, b) => { const k = 24, pts = Array.from({ length: k + 1 }, (_, i) => spot(cx, cy, r, a + ((b - a) * i) / k)), [x, y] = pts[k], g = Math.sign(b - a), P = M.pen("back"); return [s("path", { d: "M" + pts.map((p) => p.map(n1).join(" ")).join("L") }), s("path", { d: P.head(x, y, g * Math.cos(b * TURN), g * Math.sin(b * TURN), 10) }), s("path", { d: `M${spot(cx, cy, r - 6, a).map(n1).join(" ")}L${spot(cx, cy, r + 5, a).map(n1).join(" ")}` })]; };
  /** 針。中心から r まで */
  const hand = (cx, cy, r, a) => s("path", { transform: `rotate(${(a * 360).toFixed(1)} ${cx} ${cy})`, d: `M${cx - 2.6} ${cy}V${cy - r * 0.74}H${cx - 9}L${cx} ${cy - r}L${cx + 9} ${cy - r * 0.74}H${cx + 2.6}V${cy}Z` });
  /** くじの輪。幅 = 確率。1位だけ、べた塗り。「ほか」は、残りの細い候補をひとまとめにした所で、細い線を引く。
      list: [{ t 札の字, p 確率, rest 「ほか」なら真 }]  hub: まん中の、字を置かない半径  nine: 9割の目印  was: 前の1位の幅 (外側の矢印)  bare: 1位の割合を書かない  mute: 札の字も書かない
      pin: 針の角度  split: 真なら、形と字を分けて返す (針を、字の下に置くため) */
  const disc = ({ cx, cy, R, list, hub = 0, nine = false, was = null, bare = false, mute = false, pin = null, split = false }) => {
    const parts = [], names = [];
    let a = 0;
    list.forEach((c, i) => {
      const b = Math.min(1, a + c.p);
      if (b - a > 0.0015) {
        parts.push(s("path", { class: "cut " + (i ? (c.rest ? "rest" : i % 2 ? "" : "b") : "top"), d: slice(cx, cy, R, a, b) }));
        if (c.rest) { const k = Math.max(1, Math.round((b - a) * 130)); let d = ""; for (let j = 0; j < k; j++) { const m = a + ((b - a) * (j + 0.5)) / k; d += `M${spot(cx, cy, Math.max(hub, R * 0.24), m).map(n1).join(" ")}L${spot(cx, cy, R - 1, m).map(n1).join(" ")}`; } parts.push(s("path", { class: "hair", d })); }
        const n = [...c.t].length, put1 = (size, cls, y = 5) => { const o = seat(R, a, b, n * size + 2, size, hub); if (o) names.push(s("text", { class: cls + (i ? " halo" : " hot"), x: n1(cx + o[0]), y: n1(cy + o[1] + y), "text-anchor": "middle" }, c.t)); return o; };
        const two = !i && R > 60 && !bare && seat(R, a, b, Math.max(n * 20, 38), 42, hub);
        if (two) names.push(s("text", { class: "big on hot", x: n1(cx + two[0]), y: n1(cy + two[1]), "text-anchor": "middle" }, c.t), s("text", { class: "num on hot", x: n1(cx + two[0]), y: n1(cy + two[1] + 18), "text-anchor": "middle" }, pc(c.p)));
        else put1(16, i ? "" : "on", 6) || put1(14, "tick" + (i ? "" : " on"));
      }
      a = b;
    });
    const ticks = Array.from({ length: 10 }, (_, i) => `M${spot(cx, cy, R + 2, i / 10).map(n1).join(" ")}L${spot(cx, cy, R + (i ? 5 : 8), i / 10).map(n1).join(" ")}`).join("");
    const line = (q, r) => `M${spot(cx, cy, Math.max(hub, R * 0.2), q).map(n1).join(" ")}L${spot(cx, cy, r, q).map(n1).join(" ")}`;
    const body = [parts, s("circle", { class: "rim", cx, cy, r: R }), s("path", { class: "soft thin", d: ticks }), was != null && Math.abs(was - list[0].p) > 0.02 && back(cx, cy, R + 9, was, list[0].p),
      nine && [s("path", { class: "dash", d: line(0.9, R + 10) }), (([x, y]) => s("text", { class: "tick halo", x: n1(x - 4), y: n1(y + 2), "text-anchor": "end" }, "9割"))(spot(cx, cy, R + 11, 0.9))]];
    return split ? { body, names } : [body, pin != null && s("g.needle", hand(cx, cy, R - 5, pin)), !mute && names];
  };
  /** 言葉の並びから、輪に渡す list を作る。ふつうの候補 (温度1で1%以上) は1つずつ、残りは「ほか」 */
  const lots = (tok, z) => {
    const base = M.softmax(z), order = M.top(base, base.length).map((x) => x.id), k = Math.max(1, order.filter((id) => base[id] >= RARE).length);
    return { z, order, k, list(t) { const p = heat(z, t), l = order.slice(0, k).map((id) => ({ t: tok.vocab[id], p: p[id] })); return [...l, { t: "ほか", p: Math.max(0, 1 - l.reduce((a, c) => a + c.p, 0)), rest: true }]; },
      /** 輪の a (0〜1) の所にある候補 */
      hit(t, a) { const p = heat(z, t); let i = 0, c = 0; while (i < order.length - 1 && (c += p[order[i]]) <= a) i++; return { w: tok.vocab[order[i]], p: p[order[i]], rare: i >= k, t, a }; } };
  };

  /** 温度 t で、書き出しの続きを max トークンまで書く。1トークンごとに輪を回すので、輪の形も取っておく。head: 前に書いた分 (ここから続ける)、dice: くじの目を返す関数 */
  const tale = (model, tok, text, t, dice, { max = 16, head = [] } = {}) => {
    const r = model.run([...enc(tok, text), ...head.map((x) => x.id)]), out = head.slice();
    let z = r.logits;
    while (out.length < max) {
      const base = M.softmax(z), order = M.top(base, base.length).map((x) => x.id), k = Math.max(1, order.filter((id) => base[id] >= RARE).length), p = heat(z, t), a = dice();
      let i = 0, c = 0, fine = 0;
      while (i < order.length - 1 && (c += p[order[i]]) <= a) i++;
      for (let j = 0; j < k; j++) fine += p[order[j]];
      const id = order[i];
      out.push({ id, w: tok.vocab[id], rare: i >= k, a, top: p[order[0]], fine, p: p[id] });
      if (id === tok.eos) break;
      if (out.length < max) z = model.step(r.cache, id);
    }
    return out;
  };
  /** 1トークンぶんの、小さな輪。1位 (朱)・ほかのふつうの候補 (白)・まれな候補 (黄土) の3つに分け、針の止まった所を示す */
  const mini = (d) => { const c = 17, R = 14.5; return s("svg", { class: "l-sample-mini", viewBox: "0 0 34 34", "aria-hidden": "true" }, s("path", { class: "cut", d: slice(c, c, R, 0, 1) }), s("path", { class: "cut top", d: slice(c, c, R, 0, d.top) }), d.fine < 0.985 && s("path", { class: "cut rest", d: slice(c, c, R, d.fine, 1) }), s("circle", { class: "rim", cx: c, cy: c, r: R }), s("path", { class: "pin", d: `M${c} ${c}L${spot(c, c, R + 1.5, d.a).map(n1).join(" ")}` })); };

  /* ------------------------------------------------ 共通の部品: 藍の温度計 (目盛りのついた、つまみ) */

  /** ticks: [{ v, t }]  show: つまみの字  bulb: 左端の丸い玉  onInput(v)
      set(v, { live つまめるか, ghost もう1つの目印 }) */
  const gauge = ({ label, min, max, step, ticks, show, bulb = true, x0 = 64, x1 = 323, onInput }) => {
    const W = 351, H = 62, P = M.pen("gauge" + label), px = (v) => x0 + ((v - min) / (max - min)) * (x1 - x0), left = bulb ? 20 : Math.max(1, x0 - 14);
    const warm = s("path", { class: "warm" }), knobs = s("g"), svg = M.sketch(W, H, { label }, s("rect", { class: "tube", x: left, y: 36, width: Math.min(W - 1, x1 + 14) - left, height: 10, rx: 5 }), warm, bulb && s("circle", { class: "warm", cx: 20, cy: 41, r: 12 }), bulb && s("path", { d: P.ring(20, 41, 12.5, 12.5, 0.4), style: "stroke-width:1.6" }),
      ticks.map(({ v, t }) => [s("path", { class: "soft thin", d: `M${px(v)} 47V51` }), s("text", { class: "num", x: px(v), y: 62, "text-anchor": "middle" }, t)]), bulb && s("text", { x: 2, y: 22 }, label), knobs);
    const input = h("input", { type: "range", min, max, step, "aria-label": label, style: { left: `calc(${(x0 / W) * 100}% - 22px)`, width: `calc(${((x1 - x0) / W) * 100}% + 44px)` }, oninput: () => { set(+input.value, { live: true }); onInput(+input.value); } });
    const el = h("div.l-sample-gauge", input, svg);
    const knob = (v, cls, on) => { const x = px(v), c = Math.max(24, Math.min(W - 24, x)), a = Math.max(c - 23, x - 6), b = Math.min(c + 23, x + 6); return s("g", s("path", { class: "knob " + cls, d: `M${c - 23} 3H${c + 23}V27H${b}L${x} 35L${a} 27H${c - 23}Z` }), s("text", { class: on ? "on" : "", x: c, y: 21, "text-anchor": "middle" }, show(v))); }; // 札は端でもはみ出さず、先だけが目盛りを指す
    const set = (v, { live = false, ghost = null } = {}) => {
      if (+input.value !== v) input.value = v;
      input.disabled = !live; input.setAttribute("aria-valuetext", `${label} ${show(v)}`);
      warm.setAttribute("d", `M${left} 38H${px(v)}V44H${left}Z`);
      put(knobs, ghost != null && knob(ghost, "ghost"), knob(v, live ? "" : "still", live));
      svg.setAttribute("aria-label", `${label} ${show(v)}`); svg.setAttribute("aria-hidden", String(live)); // つまめるときは、つまみのほうを読み上げる
    };
    return { el, set, input };
  };

  /* 確認テストの図に使う、小さな輪。値は、豆LLMに「…町で正男は」の続きを予想させた確率 (温度 1・2・0.4)。幅360でも、3つが横1列に並ぶ大きさ (広い画面では、1.25倍まで伸びる) */
  const wheel = (label, list, size = 80, foot = "") => h("div.l-sample-fig", { style: { width: `min(${foot ? size : size * 1.25}px, ${size / 4}vw)` } }, M.sketch(size, size + (foot ? 20 : 0), { label }, disc({ cx: size / 2, cy: size / 2, R: size / 2 - 7, list: list.map(([t, p]) => ({ t, p, rest: t === "ほか" })), bare: true }), foot && s("text", { x: size / 2, y: size + 16, "text-anchor": "middle" }, "温度 ", s("tspan", { style: "fill:var(--ai)" }, "1"))));
  /** 20枚の、同じ答えの札 */
  const same20 = () => h("div.l-sample-fig", M.sketch(320, 56, { label: "同じ答え「A」の札が20枚" }, Array.from({ length: 20 }, (_, i) => { const x = 3 + (i % 10) * 32, y = 3 + Math.floor(i / 10) * 27; return [s("rect", { class: "slip", x, y, width: 26, height: 22, rx: 2 }), s("text", { class: "tick", x: x + 13, y: y + 16, "text-anchor": "middle" }, "A")]; })));


  M.lesson("sample", {
    keywords: ["サンプリング", "温度", "ロジット"],
    goals: ["同じ質問で答えが変わる理由を説明できる", "温度を上げ下げしたとき、確率がどう変わるかを言える", "答えをそろえたいときに、困りごとに合う守り方を選べる"],
    tomorrow: ["同じ質問でも答えは変わる、と見込んで使う。", "形をそろえたいときは、出力の形と例をプロンプトに書く。", "大事な質問は、新しい会話で3回聞き、割れた所から先に、元の資料で確かめる。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "temp",
        title: "温度は、差の付き方を変える",
        figure: "くじの輪と温度計",
        cards: [
          { kind: "see", say: "小さなモデル「豆LLM」は、次の[[token|トークン]]をくじで選びます。これが[[sampling|サンプリング]]です。" },
          { kind: "guess", key: "up", say: "[[temperature|温度]]という設定を、1から2へ上げます。輪は、どう変わるでしょう。", options: ["差が縮む", "差が開く", "1位が替わる"] },
          { kind: "touch", say: "温度計を動かし、輪を回してください。「ほか」は、1%未満の候補441個です。", goals: [{ id: "low", t: "魚を9割まで広げる" }, { id: "rare", t: "「ほか」の札を出す" }] },
          { kind: "touch", say: "右は「大きな」を足した文です。1つの温度計で、2つの輪を比べてください。", goals: [{ id: "high", t: "右の魚を9割より減らす" }] },
          { kind: "got", say: "温度を上げると、確率の<mark>差が縮み、下げると1位に集まります</mark>。順番は同じです。", sub: "[[logit|ロジット]]（得点）を温度で割り、確率にします。", big: { as: "same", t: "候補が10万個を超えるモデルもありますが、計算のしかたは同じです。" }, work: "大事な質問は、3回聞いて比べます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, TEXT = "太郎は川へ行きました。川で太郎は", MORE = "大きな";
          const A = lots(tok, model.run(enc(tok, TEXT)).logits), B = lots(tok, model.run(enc(tok, TEXT + MORE)).logits), top = (L, t) => L.list(t)[0];
          const G = (ctx.state.temp ??= { t: 1, a: 0.04, first: [], drops: [], mine: null, both: null }); // first: 1枚目で (温度1で) 出た札 / drops: 出た札の全部。どちらも、新しいものが先
          const W = 351, svg = M.sketch(W, 213, { label: "くじの輪" }), wheel = s("g"), pin = s("g.needle"), tags = s("g"), list = s("g"), hub = h("button.l-sample-hub", { type: "button", onclick: () => turn() }, "回す");
          svg.append(wheel, pin, tags, list);
          const line = h("p.l-sample-line"), box = h("div.l-sample-fig", svg, hub), dial = gauge({ label: "温度", min: 0, max: 3, step: 0.1, ticks: [0, 1, 2, 3].map((v) => ({ v, t: String(v) })), show: (v) => v.toFixed(1), onInput: (v) => slide(v) });
          const el = F.scene("sample-temp", line, box, dial.el);
          const CX = 118, CY = 107, R = 97, HIGH = 213;
          el.classList.add("l-sample-snug"); // 背の低いスマホでは、すき間をつめて、温度計の目盛りまで見せる
          Object.assign(hub.style, { left: (CX / W) * 100 + "%", top: (CY / HIGH) * 100 + "%" });

          let run = 0, was = null;
          const dice = M.rng(16), luck = M.rng(Date.now() >>> 0);
          const needle = () => put(pin, hand(CX, CY, R - 5, G.a));
          /** 針を、札 d が出た所へ置く。いまの温度で引いた札でなければ、薄くする */
          const park = (d) => { G.a = d.a; pin.classList.toggle("stale", d.t !== G.t); needle(); };
          /** 出た札の列。新しいものが上。withT なら、その札が出たときの温度が付く */
          const drops = (withT) => put(list, (withT ? G.drops : G.first).map((d, i) => { const w = [...d.w].length > 5 ? [...d.w].slice(0, 4).join("") + "…" : d.w, n = [...w].length * 14 + 16, y = 34 + i * 30, x = withT ? 270 : 252; return s("g", { style: i ? null : "" }, withT && s("text", { class: "num", x: 262, y: y + 18, "text-anchor": "end", style: "fill:var(--ai)" }, d.t.toFixed(1)), s("rect", { class: "slip" + (d.rare ? " rare" : ""), x, y, width: n, height: 26, rx: 4 }), s("text", { class: "tick", x: x + n / 2, y: y + 18, "text-anchor": "middle" }, w)); }), withT && s("text", { class: "tick", x: 262, y: 22, "text-anchor": "end", style: "fill:var(--ink2)" }, "温度"), s("text", { class: "tick", x: withT ? 270 : 252, y: 22, style: "fill:var(--ink2)" }, "出た札"), ctx.at === 0 && s("text", { class: "tick", x: 252, y: 208, style: "fill:var(--ink2)" }, "幅が確率"));
          const write = (d) => { const n = d ? [...d.w].length : 0; line.classList.toggle("tight", n > 3); put(line, h("span.given", n > 5 ? "…" + TEXT.slice(3) : TEXT), d ? F.tk(d.w, "auto new") : F.blank({ wait: false })); }; // 長い語が出たときは、字を小さくし、書き出しを縮めて1段に収める (下の輪がずれないように)
          const one = (o = {}) => {
            const l = A.list(G.t), d = disc({ cx: CX, cy: CY, R, list: l, hub: 32, was, nine: o.nine, split: true });
            fit(svg, HIGH);
            put(wheel, d.body); put(tags, d.names);
            pin.style.display = o.pin ? "" : "none";
            if (o.pin) needle();
            drops(ctx.at > 1);
            svg.setAttribute("aria-label", `「${TEXT}」の次のトークンのくじの輪。温度${G.t.toFixed(1)}。${l.map((c) => c.t + pc(c.p)).join("、")}`);
          };
          /** 小さな輪をいくつか並べる。[{ L くじ, t, cx, head 上の字, foot 下の字 }] */
          const row = (list2, r, H, o = {}) => {
            fit(svg, H);
            pin.style.display = "none"; put(tags); put(list);
            put(wheel, list2.map((x) => [disc({ cx: x.cx, cy: o.cy, R: r, list: x.L.list(x.t), nine: o.nine, bare: true }), x.head, x.foot]));
            svg.setAttribute("aria-label", list2.map((x) => `${x.name}の輪、温度${x.t.toFixed(1)}。1位の「魚」は${pc(top(x.L, x.t).p)}`).join("。"));
          };
          const two = () => {
            const cap = (cx, more) => s("text", { x: cx, y: 15, "text-anchor": "middle" }, "川で太郎は", more && s("tspan", { style: "fill:var(--ai)" }, MORE)), foot = (cx, L) => s("text", { class: "big shu", x: cx, y: 206, "text-anchor": "middle" }, "魚 " + pc(top(L, G.t).p));
            row([{ L: A, t: G.t, cx: 92, name: "川で太郎は", head: cap(92), foot: foot(92, A) }, { L: B, t: G.t, cx: 262, name: "川で太郎は大きな", head: cap(262, true), foot: foot(262, B) }], 74, 214, { cy: 107, nine: true });
          };
          const three = () => row([0.3, 1, 2].map((t, i) => { const cx = 60 + i * 116; return { L: A, t, cx, name: "川で太郎は", foot: s("text", { x: cx, y: 143, "text-anchor": "middle" }, "温度 ", s("tspan", { style: "fill:var(--ai)" }, String(t))) }; }), 51, 150, { cy: 61 });

          /** 針を1回まわす。mine: 学ぶ人が押した */
          const spin = async (r, mine) => {
            const me = ++run, n = ctx.at, live = () => me === run && !ctx.signal.aborted && ctx.at === n, from = G.a % 1, to = from + 2 + ((r - from + 1) % 1), t0 = performance.now();
            write(null); pin.classList.remove("stale");
            if (!M.calm()) for (;;) { const q = Math.min(1, (performance.now() - t0) / 900); if (!live()) return false; G.a = from + (to - from) * (1 - (1 - q) ** 3); needle(); if (q >= 1) break; await M.frame(); }
            if (!live()) return false;
            const d = A.hit(G.t, r);
            for (const l of n ? [G.drops] : [G.first, G.drops]) { l.unshift(d); l.length = Math.min(6, l.length); }
            one({ pin: true, nine: n === 2 }); park(d); write(d);
            if (mine) hear(d);
            return true;
          };
          const FIRST = [0, 1, 2].map(() => dice());
          /** はじめの3回。途中で先へ進んだら、残りは動かさずに置く */
          const auto = async () => { for (const r of FIRST) { if (!(await spin(r, false))) return; const me = run; if (!M.calm()) await M.sleep(450); if (me !== run || ctx.signal.aborted) return; } }; // 待つあいだに先へ進んだら、次のカードで回りださないように、ここでやめる
          const settle = () => { if (!G.first.length || (G.first.length < 3 && !G.own)) { G.first = FIRST.map((r) => A.hit(1, r)).reverse(); G.drops = G.first.slice(); } };
          const turn = () => { G.own = true; return spin(luck(), true); };
          const hear = (d) => {
            const w = h("b", `「${d.w}」`);
            if (ctx.at === 0) return ctx.result("こんどは", w, "が出ました。同じ文でも、毎回くじを引き直します。");
            if (d.rare) { G.rare = true; ctx.done("rare"); return ctx.result(w, "が出ました。温度", h("i", d.t.toFixed(1)), `では${F.pct(d.p)}の、まれな候補です。`); }
            const rest = A.list(G.t).at(-1).p;
            ctx.result(w, "が出ました。", G.t < 2 ? "「ほか」の幅は、温度を上げると広がります。" : `「ほか」の幅は${pc(rest)}です。` + (G.rare ? "" : "もう一度、回してください。"));
          };
          /** 針と、文の空きを、いちばん新しい札に合わせる。温度を動かしたあとは、まだ引いていないので「？」 */
          const stay = () => { const d = G.drops[0]; park(d); write(d.t === G.t ? d : null); };
          const slide = (v) => {
            run++;
            const T = h("i", v.toFixed(1));
            G.t = v;
            if (ctx.at === 2) {
              G.mine = v; one({ pin: true, nine: true }); stay();
              const p = top(A, v).p, rest = A.list(v).at(-1).p;
              if (p >= 0.9) { G.low = true; ctx.done("low"); ctx.result("温度", T, "で、魚は", h("b", pc(p)), "。下げるほど、1位に集まります。"); }
              else if (rest >= 0.1) ctx.result("温度", T, "で、「ほか」が", h("b", pc(rest)), "に広がりました。回してみてください。");
              else ctx.result("温度", T, "で、魚は", h("b", pc(p)), G.low ? "。「ほか」は、上げるほど広がります。" : "。9割の線は、もっと下げた所です。");
            }
            if (ctx.at === 3) {
              G.both = v; two();
              const a = top(A, v).p, b = top(B, v).p;
              if (b < 0.9) { ctx.done("high"); ctx.result("温度", T, "で、右も9割を切りました。左の魚は、もう", h("b", pc(a)), "です。"); }
              else if (a > 0.95) ctx.result("温度", T, "では、どちらも、ほとんど魚だけです。上げて、減り方を比べてください。");
              else ctx.result("温度", T, "で、魚は左が", h("b", pc(a)), "、右が", h("b", pc(b)), "。効き方は、文で違います。");
            }
          };
          const tell = (k) => {
            const a = h("b", pc(top(A, 1).p)), b = h("b", pc(top(A, 2).p));
            if (k === 0) ctx.result("予想どおり、差が縮みました。「魚」は", a, "から", b, "へ。順番は同じです。");
            else if (k === 1) ctx.result("逆に縮みました。「魚」は", a, "から", b, "へ。開くのは、下げたときです。");
            else ctx.result("1位は「魚」のままです。", a, "から", b, "へ細り、差だけが縮みました。");
          };
          return {
            el,
            to(i) {
              run++;
              const k = ctx.guess("up");
              was = null; if (i) settle(); line.hidden = i > 2; dial.el.hidden = i === 0 || i === 4; hub.hidden = i !== 0 && i !== 2;
              if (i === 0) { const d = G.first[0]; G.t = 1; one({ pin: true }); write(d); if (d) park(d); else auto(); }
              if (i === 1) { G.t = k == null ? 1 : 2; if (k != null) { was = top(A, 1).p; tell(k); } one(); write(null); dial.set(G.t, { ghost: k == null ? 2 : 1 }); }
              if (i === 2) { G.t = G.mine ?? 2; one({ pin: true, nine: true }); stay(); dial.set(G.t, { live: true }); }
              if (i === 3) { G.t = G.both ?? 1; two(); dial.set(G.t, { live: true }); }
              if (i === 4) three();
            },
            async pick(key, k) {
              const me = ++run, live = () => me === run && !ctx.signal.aborted && ctx.at === 1, t0 = performance.now();
              was = top(A, 1).p;
              if (!M.calm()) for (;;) { const q = Math.min(1, (performance.now() - t0) / 1100); if (!live()) return; G.t = 1 + q * q * (3 - 2 * q); one(); dial.set(Math.round(G.t * 10) / 10, { ghost: 1 }); if (q >= 1) break; await M.frame(); }
              if (!live()) return;
              G.t = 2; one(); dial.set(2, { ghost: 1 }); tell(k);
            },
          };
        },
        more: { title: "計算の中身", html: `<p>候補の得点が 2、1、0 だとします。得点を温度で割り、その差を確率に直すと、次のようになります。</p><ul><li>温度0.5：87%、12%、2%</li><li>温度1：67%、24%、9%</li><li>温度2：51%、31%、19%</li></ul><p>順番は同じで、差だけが変わります。0では割れないので、公開モデルを動かす道具のvLLMなどは、温度0を「いつも1位を選ぶ」という意味にしています。</p>` },
      },
      /* ---------------------------------------------------------------- 2節 (発展) */
      {
        id: "cut",
        title: "まれな候補を切り落とす",
        figure: "帯と、切る線",
        deep: true,
        cards: [
          { kind: "see", say: "公開モデルを動かす人向けの節です。輪を帯に開き、温度2で100回引きました。" },
          { kind: "guess", key: "seven", say: "2本とも、上位7個を残して切ります。下の帯の、まれな候補はどうなるでしょう。", options: ["全部落ちる", "一部が残る", "減らない"] },
          { kind: "touch", say: "[[topk|top-k]]は、残す個数を決めます。まれな候補だけが落ちる所を、探してください。", goals: [{ id: "up", t: "上の帯をちょうど切る" }, { id: "down", t: "下の帯をちょうど切る" }] },
          { kind: "touch", say: "[[topp|top-p]]は、残す確率の合計を決めます。1本の線で、両方をちょうど切ってください。", goals: [{ id: "both", t: "2本ともちょうど切る" }] },
          { kind: "got", say: "<span class='keep'>top-k</span>は、いつも同じ個数。<span class='keep'>top-p</span>は、<mark>残る個数が文に合わせて変わります</mark>。", big: { as: "same", t: "公開モデルを動かす道具にも、同じ設定があります。" }, work: "モデルの作者が配る、おすすめの値から始めます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, TEXT = "太郎は川へ行きました。川で太郎は", T = 2;
          const G = (ctx.state.cut ??= { k: 4, p: 0.3 });
          const W = 351, X0 = 4, L = 343, DOTS = 44, TAPE = 46, ROW = 126;
          /* 帯1本ぶん。q: 順に並べた候補の確率、c: 右端までの合計、k: ふつうの候補の数、r: 100回ぶんのくじの目 */
          const lane = (name, more, seed) => { const l = lots(tok, model.run(enc(tok, TEXT + more)).logits), p = heat(l.z, T), q = l.order.map((id) => p[id]), c = []; let a = 0; for (const v of q) c.push((a += v)); const dice = M.rng(seed); return { name, more, k: l.k, q, c, words: l.order.slice(0, l.k).map((id) => tok.vocab[id]), r: Array.from({ length: 100 }, () => dice()) }; };
          const lanes = [lane("川で太郎は", "", 3), lane("川で太郎は", "大きな", 8)];
          const keepP = (l, p) => { let n = 1; while (n < l.c.length && l.c[n - 1] < p) n++; return n; };
          const svg = M.sketch(W, ROW * 2, { label: "2本の帯" }), box = h("div.l-sample-fig", svg);
          const byK = gauge({ label: "残す個数", min: 1, max: 10, step: 1, bulb: false, x0: 26, x1: 325, ticks: Array.from({ length: 10 }, (_, i) => ({ v: i + 1, t: String(i + 1) })), show: (v) => v + "個", onInput: (v) => { G.k = v; showK(true); } });
          const byP = gauge({ label: "残す確率の合計", min: 0.05, max: 1, step: 0.05, bulb: false, x0: X0 + 0.05 * L, x1: X0 + L, ticks: [0.2, 0.4, 0.6, 0.8].map((v) => ({ v, t: v * 100 + "%" })), show: (v) => Math.round(v * 100) + "%", onInput: (v) => { G.p = v; showP(true); } });
          const el = F.scene("sample-cut", box, byK.el, byP.el);

          /** 下から上へ切り上がる、はさみ。y は持ち手の下の端 */
          const scissors = (x, y) => s("g", s("path", { class: "ai", d: `M${n1(x - 3.4)} ${y - 6}L${n1(x + 3)} ${y - 19}M${n1(x + 3.4)} ${y - 6}L${n1(x - 3)} ${y - 19}`, style: "stroke-width:2.2" }), [-1, 1].map((d) => s("circle", { cx: n1(x + d * 4.4), cy: y - 3.6, r: 3.6, style: "fill:var(--sheet);stroke:var(--ai);stroke-width:2" })));
          /** n: 残す個数 (null なら切らない)  say: 右上の字  line: 帯ごとの切る線  fall: 点を降らせる */
          const draw = (i, { n = null, line = false, fall = false, ask = false }) => {
            const l = lanes[i], y0 = i * ROW, top = y0 + 18 + DOTS, end = n == null ? 1 : l.c[n - 1], X = (v) => X0 + v * L, bits = [], names = [], cutBits = [];
            let a = 0;
            l.words.forEach((w, j) => { const b = l.c[j], x = X(a), ww = (b - a) * L, size = [...w].length * 16 + 4 <= ww ? 16 : 14, to = n != null && j >= n ? cutBits : bits; to.push(s("rect", { class: "bit " + (j ? (j % 2 ? "" : "b") : "top"), x: n1(x), y: top, width: n1(ww), height: TAPE })); to.push([...w].length * size <= ww ? s("text", { class: size === 16 ? "" : "tick", x: n1(x + ww / 2), y: top + 29, "text-anchor": "middle" }, w) : s("text", { class: "down", x: n1(x + ww / 2), y: top + TAPE / 2, "text-anchor": "middle" }, w)); a = b; });
            const hairs = (from, to) => { let d = ""; for (let x = X(from) + 1.6; x < X(to) - 0.6; x += 2.9) d += `M${n1(x)} ${top + 1}V${top + TAPE - 1}`; return [s("rect", { class: "bit rest", x: n1(X(from)), y: top, width: n1(Math.max(0, (to - from) * L)), height: TAPE }), s("path", { class: "hair", d })]; };
            const mid = Math.max(a, Math.min(1, end)); // まれな候補の帯も、線の所で2つに分かれる
            if (mid > a + 0.0005) bits.push(hairs(a, mid)); if (mid < 0.9995) cutBits.push(hairs(mid, 1));
            // 100個の点。残した候補だけで引き直した所に落ちる。ふつうの所と、まれな所に分けて、列にそろえて積む
            const edge = Math.min(end, l.c[l.k - 1]), piles = [[0, edge], [edge, end]].map(([u, v]) => { const m = Math.max(1, Math.floor(((v - u) * L) / 5.6)); return { u, w: (v - u) / m, m, up: Array(m).fill(0) }; });
            const balls = l.r.map((r) => r * end).sort((u, v) => u - v).map((v, j) => {
              const rare = v > edge, q = piles[+rare], at = Math.max(0, Math.min(q.m - 1, Math.floor((v - q.u) / (q.w || 1))));
              let c = at;
              for (let d = 1; q.up[c] > 6 && d < q.m; d++) { if (at - d >= 0 && q.up[at - d] < 7) c = at - d; else if (at + d < q.m && q.up[at + d] < 7) c = at + d; } // 7段で頭打ちにして、すき間へ寄せる
              return s("circle", { class: "ball" + (rare ? " rare" : ""), cx: n1(X(q.u + q.w * (c + 0.5))), cy: n1(top - 4.4 - q.up[c]++ * 5.5), r: rare ? 2.8 : 2.3, style: `--k:${(j * 37) % 60}` });
            });
            const hits = l.r.filter((r) => r * end > l.c[l.k - 1]).length, gap = n == null ? 0 : n - l.k;
            const seen = n == null && !ask, said = ask ? "？" : seen ? `まれな候補 ${hits}回` : `${n}個残る` + (gap ? `：${Math.abs(gap)}個${gap > 0 ? "よけい" : "足りない"}` : "　ちょうど"), sx = X0 + [...(l.name + l.more)].length * 16 + 12;
            names.push(s("text.halo", { x: X0, y: y0 + 14 }, l.name, l.more && s("tspan", { style: "fill:var(--ai)" }, l.more)), !i && s("text", { class: "tick halo faint", x: X0 + L, y: 14, "text-anchor": "end" }, "温度 " + T), seen && s("circle", { class: "ball rare", cx: sx + 4, cy: y0 + 9, r: 4 }), s("text", { class: "tick halo" + (n != null && !gap ? " shu" : ""), x: sx + (seen ? 13 : 0), y: y0 + 14 }, said), n != null && !gap && s("path", { class: "shu", d: M.pen("ok" + i).ring(sx + 91, y0 + 9, 34, 12, 0.6), style: "stroke-width:2.2" }));
            return { body: s("g", bits, cutBits.length > 0 && s("g.off", { transform: `rotate(1.4 ${n1(X(end))} ${top}) translate(5 4)` }, cutBits), s("g", { class: fall ? "fall" : null }, balls), line && cutter(X(end), top - 32, top + TAPE + 16)), names };
          };
          const cutter = (x, from, to) => [s("path", { class: "ai", d: `M${n1(x)} ${from}V${to - 14}`, style: "stroke-width:2.4" }), scissors(x, to)];
          /** 線は帯の上、字はいちばん上に重ねる */
          const show = (a, b, extra) => { put(svg, a.body, b.body, extra, a.names, b.names); svg.setAttribute("aria-label", `温度${T}の帯が2本。` + lanes.map((l) => `「${l.name}${l.more}」は、ふつうの候補が${l.k}個`).join("、")); };
          /** まとめ: 左は7個、右は合計80%で切った帯と、残った候補の札。札はどれも同じ大きさなので、左の下にだけ、まれな候補が6枚混じるのが見える */
          const four = () => {
            const w = 163, H = 18, x2 = W - w - 5, at = [42, 112], P = M.pen("four"), ai = (t) => s("tspan", { style: "fill:var(--ai)" }, t);
            const cell = (l, y, x0, n, cut) => {
              const X = (v) => x0 + v * w, end = l.c[n - 1], keep = [], off = [], gap = n - l.k, cx = x0 === 3 ? x0 + w - 18 : x0 + 18;
              let a = 0;
              l.words.forEach((t, j) => { const b = l.c[j]; (j < n ? keep : off).push(s("rect", { class: "bit " + (j ? (j % 2 ? "" : "b") : "top"), x: n1(X(a)), y, width: n1((b - a) * w), height: H })); a = b; });
              const rest = (from, to) => { let d = ""; for (let x = X(from) + 1.4; x < X(to) - 0.4; x += 2.6) d += `M${n1(x)} ${y + 1}V${y + H - 1}`; return [s("rect", { class: "bit rest", x: n1(X(from)), y, width: n1((to - from) * w), height: H }), s("path", { class: "hair", d })]; };
              if (gap > 0) keep.push(rest(a, end));
              off.push(rest(Math.max(a, end), 1));
              return [s("g.off", { transform: "translate(4 3)" }, off), keep, s("path", { class: "ai", d: `M${n1(X(cut ?? end))} ${y - 2}V${y + H + 5}`, style: "stroke-width:2.4" }),
                Array.from({ length: n }, (_, j) => s("rect", { class: "chip" + (j >= l.k ? " rare" : j ? "" : " top"), x: n1(x0 + j * 22.8), y: y + H + 8, width: 19, height: 17, rx: 2.5 })), s("text", { class: "tick on", x: x0 + 9.5, y: y + H + 21.5, "text-anchor": "middle" }, l.words[0]),
                gap ? s("text", { class: "tick", x: x0 + w, y: y - 7, "text-anchor": "end" }, gap + "個よけい") : [s("text", { class: "tick shu", x: cx, y: y - 7, "text-anchor": "middle" }, n + "個"), s("path", { class: "shu", d: P.ring(cx, y - 12, 19, 10, 0.6), style: "stroke-width:2.2" })]];
            };
            const [a, b] = lanes;
            fit(svg, 158);
            put(svg, s("path", { class: "soft thin", d: `M${(3 + w + x2) / 2} 6V154` }), lanes.map((l, i) => [cell(l, at[i], 3, 7), cell(l, at[i], x2, keepP(l, 0.8), 0.8)]),
              [["top-k ", "7個", 3 + w / 2], ["top-p ", "80%", x2 + w / 2]].map(([t, v, x]) => s("text.halo", { x, y: 15, "text-anchor": "middle" }, t, ai(v))),
              s("text", { class: "tick", x: 4, y: at[0] - 7 }, a.name), s("text", { class: "tick", x: 4, y: at[1] - 7 }, "…は", ai(b.more)));
            svg.setAttribute("aria-label", `温度${T}で残った候補の札。左はtop-kの7個、右はtop-pの80%。「${a.name}」では、どちらも、ふつうの候補が${a.k}枚。「${b.name}${b.more}」では、左は、まれな候補が${7 - b.k}枚混じる。右は「${b.words[0]}」の${keepP(b, 0.8)}枚だけ`);
          };
          const plain = (fall) => show(draw(0, { fall }), draw(1, { fall }));
          const mark = (p) => cutter(X0 + p * L, 22, ROW * 2);
          function showK(mine) {
            const k = G.k, [a, b] = lanes, K = h("i.keep", k + "個");
            show(draw(0, { n: k, line: true }), draw(1, { n: k, line: true }));
            byK.set(k, { live: true });
            if (!mine) return;
            if (k === a.k) { G.up = true; ctx.done("up"); } if (k === b.k) { G.down = true; ctx.done("down"); }
            if ((k === a.k || k === b.k) && G.up && G.down) ctx.result("ちょうどなのは、上が", h("b.keep", `${a.k}個`), "、下が", h("b.keep", `${b.k}個`), "。1つの個数では、両方に合いません。");
            else if (k === a.k) ctx.result("上は、ふつうの候補だけが残りました。下には、まれな候補が", h("b.keep", `${k - b.k}個`), "残っています。");
            else if (k === b.k) ctx.result("下は「魚」だけで、ちょうどです。上は、ふつうの候補を", h("b.keep", `${a.k - k}個`), "切りすぎました。");
            else if (k < a.k) ctx.result(K, "では、上は", h("b.keep", `${a.k - k}個`), "足りません。下は、", h("b.keep", `${k - b.k}個`), "よけいです。");
            else ctx.result(K, "では、まれな候補が、上に", h("b.keep", `${k - a.k}個`), "、下に", h("b.keep", `${k - b.k}個`), "残ります。");
          }
          function showP(mine) {
            const p = G.p, [a, b] = lanes, n = lanes.map((l) => keepP(l, p)), P = h("i", Math.round(p * 100) + "%");
            show(draw(0, { n: n[0] }), draw(1, { n: n[1] }), mark(p));
            byP.set(p, { live: true });
            if (!mine) return;
            if (n[0] === a.k && n[1] === b.k) { ctx.done("both"); ctx.result("合計", P, "で、上は", h("b.keep", "7個"), "、下は", h("b.keep", "1個"), "。まれな候補だけが落ちました。"); }
            else if (n[0] < a.k) ctx.result("合計", P, "では、下は", h("b.keep", `${n[1]}個`), "でちょうど。上は、あと", h("b.keep", `${a.k - n[0]}個`), "残したい所です。");
            else if (n[1] === b.k) ctx.result("合計", P, "では、下はちょうど。上には、まれな候補が", h("b.keep", `${n[0] - a.k}個`), "残ります。");
            else ctx.result("合計", P, "では、まれな候補が、上に", h("b.keep", `${n[0] - a.k}個`), "、下に", h("b.keep", `${n[1] - b.k}個`), "残ります。");
          }
          const tell = (k) => {
            const six = h("b.keep", "6個");
            if (k === 0) ctx.result("まれな候補が、", six, "残りました。どの文でも、7個残すからです。");
            else if (k === 1) ctx.result("予想どおり、まれな候補が", six, "残りました。どの文でも、7個残すからです。");
            else ctx.result("ほとんど落ちましたが、", six, "は残りました。どの文でも、7個残すからです。");
          };
          let run = 0;
          return {
            el,
            to(i, { from } = {}) {
              run++;
              const k = ctx.guess("seven");
              byK.el.hidden = i !== 2; byP.el.hidden = i !== 3; byK.input.disabled = byP.input.disabled = true; // 出ていないつまみは、使えないようにしておく
              fit(svg, ROW * 2);
              if (i === 0) plain(from == null);
              if (i === 1) { if (k == null) plain(); else { show(draw(0, { n: 7, line: true }), draw(1, { n: 7, line: true })); tell(k); } }
              if (i === 2) showK();
              if (i === 3) showP();
              if (i === 4) four();
            },
            async pick(key, k) {
              const me = ++run;
              show(draw(0, { n: 7, line: true }), draw(1, { ask: true }));
              if (!M.calm()) await M.sleep(650);
              if (me !== run || ctx.signal.aborted || ctx.at !== 1) return;
              show(draw(0, { n: 7, line: true }), draw(1, { n: 7, line: true })); tell(k);
            },
          };
        },
        more: { title: "top-pの細かい決まり", html: `<p>確率の高い順に足していき、合計が決めた値に届いたら、そこで止めます。境目をまたぐ候補は、残すほうに入れます。残った候補だけで、合計が100%になるように割り直してから、くじを引きます。</p><p>2019年に公開された論文が提案した方法です。1位だけで決めた値を超えていれば、候補は1個になります。</p>` },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "write",
        title: "文章で比べる",
        figure: "4枚の紙と、温度の札",
        cards: [
          { kind: "see", say: "同じ書き出しから、豆LLMが4枚書きました。違うのは、温度だけです。" },
          { kind: "guess", key: "again", say: "4枚とも、もう一度書かせます。前とまったく同じ文になる紙は、あるでしょうか。", options: ["1枚だけ", "4枚とも", "1枚もない"] },
          { kind: "touch", say: "温度の札を、合う紙に付けてください。紙は、何度でも書き直せます。", goals: [{ id: "match", t: "札を4枚とも合わせる" }] },
          { kind: "touch", say: "札の下は、1トークンずつの輪です。まれな語（黄土色）を押すと、そこから引き直します。", goals: [{ id: "mend", t: "まれな語を無くす" }] },
          { kind: "got", say: "温度0は毎回同じ文、上げると違う文になり、<mark>上げすぎると、まれな語で崩れます</mark>。", big: { as: "partly", t: "温度0でも、同じ文とは限りません。<span class='keep'>Qwen3-8B</span>の実験では、1,000回で<span class='keep'>18通り</span>でした。" }, work: "案を広げたいときは「方向の違う案を<span class='keep'>5つ」</span>のように、頼み方で広げます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, TEXT = "ある日、太郎は", ORDER = [1, 3, 0, 2]; // 紙の並び (左上から) と、書いたときの温度
          /* はじめの2本ぶんは、よくある例になる種を選んである。3本目からは、本当のくじ */
          const SEEDS = [{ 0: 1, 1: 9, 2: 23, 3: 12 }, { 0: 1, 1: 2, 2: 1, 3: 17 }], made = new Map(), luck = M.rng(Date.now() >>> 0);
          /** 紙の4段に収まる所まで (34字)。はみ出して見えない語を、数に入れないため */
          const trim = (o) => { let n = 0; return o.filter((d) => (n += [...d.w].length) <= 34); };
          const round = (n) => { if (!made.has(n)) made.set(n, ORDER.map((t) => { const seed = SEEDS[n]?.[t]; return trim(tale(model, tok, TEXT, t, seed ? M.rng(seed) : luck)); })); return made.get(n); };
          const G = (ctx.state.write ??= { n: 0, now: null, same: [], tags: [null, null, null, null], fixed: [], held: null, ok: false, film: null });
          const words = (o) => o.map((d) => d.w).join(""), odd = (o) => o.filter((d) => d.rare).length; // odd: まれな語の数
          const line = h("p.l-sample-line", h("span.given", TEXT)), sheets = h("div.l-sample-papers", { role: "group", "aria-label": "4枚の紙" }), rack = h("div.l-sample-tags", { role: "group", "aria-label": "温度の札" }), film = h("div.l-sample-paper.l-sample-film"), sum = h("div.l-sample-fig");
          const el = F.scene("sample-write", line, sheets, rack, film, sum);
          let run = 0;

          const body = (o) => h("span.l-sample-text", o.map((d) => h("span", { class: d.rare ? "rare" : null }, d.w)));
          /** 4枚の紙。press: 押せる / tags: 札を付ける所を出す */
          const paint = ({ press = false, from = null } = {}) => {
            const now = G.now ?? round(0), had = [...sheets.children].indexOf(document.activeElement);
            sheets.classList.toggle("marked", G.ok && ctx.at > 1);
            put(sheets, now.map((o, i) => {
              const v = G.tags[i], kids = [v == null || ctx.at < 2 ? h("span.l-sample-tag.hole", "温度 ？") : h("span.l-sample-tag", `温度 ${v}`), G.same[i] && h("span.l-sample-same", "同じ"), body(o), G.fixed[i] && !G.ok && M.maru(true)];
              return press ? h("button.l-sample-paper", { type: "button", class: G.held != null && !G.fixed[i] ? "want" : null, "aria-label": `${i + 1}枚目。${v == null ? "札なし" : "温度" + v}。${words(o)}`, onclick: () => place(i) }, kids) : h("div.l-sample-paper", kids);
            }));
            if (from != null) sheets.querySelectorAll(".l-sample-text").forEach((x) => [...x.children].forEach((e, k) => e.classList.toggle("wait", k >= from)));
            if (had >= 0 && press) sheets.children[had]?.focus({ preventScroll: true });
            const at = [...rack.children].indexOf(document.activeElement);
            put(rack, "温度", [0, 1, 2, 3].map((t) => h("button", { type: "button", "aria-label": `温度${t}の札`, "aria-pressed": G.held === t, disabled: G.tags.includes(t), onclick: () => hold(t) }, t)));
            if (at > 0) rack.children[at - 1]?.focus({ preventScroll: true });
          };
          /** 1トークンずつ、4枚いっしょに書いていく */
          const typing = async (n, press) => {
            const me = ++run, live = () => me === run && !ctx.signal.aborted && ctx.at === n;
            if (!M.calm()) for (let k = 0; k <= 16; k++) { sheets.querySelectorAll(".l-sample-text").forEach((x) => [...x.children].forEach((e, j) => e.classList.toggle("wait", j >= k))); await M.sleep(66); if (!live()) return false; }
            if (!live()) return false;
            paint({ press }); return true;
          };
          const next = () => { const was = G.now ?? round(0); G.n++; G.now = round(G.n); G.same = G.now.map((o, i) => words(o) === words(was[i])); };
          /** 予想の答え合わせが済んでいるのに、2本目を書いていないとき (急いで進んだとき) */
          const ready = () => { if (!G.now) G.now = round(0); if (ctx.guess("again") != null && G.n === 0) next(); };

          const left = () => G.tags.filter((t) => t == null).length;
          function hold(t) {
            G.held = G.held === t ? null : t; paint({ press: true });
            if (G.held == null) ctx.result("札を戻しました。残りの札は、", h("b.keep", `${left()}枚`), "です。");
            else ctx.result(h("i", `温度${t}`), "の札を持ちました。合う紙を押してください。");
          }
          function place(i) {
            if (G.ok) return again();
            if (G.fixed[i]) return ctx.result("この紙の札は、もう合っています。ほかの紙を選んでください。");
            if (G.held == null) {
              if (G.tags[i] == null) return ctx.result("先に、下の温度の札を選んでください。");
              G.held = G.tags[i]; G.tags[i] = null; paint({ press: true });
              return ctx.result(h("i", `温度${G.held}`), "の札を外しました。別の紙を押してください。");
            }
            const old = G.tags[i]; G.tags[i] = G.held; G.held = old;
            if (left()) { paint({ press: true }); return ctx.result(h("i", `温度${G.tags[i]}`), "の札を付けました。残りは", h("b.keep", `${left()}枚`), "です。"); }
            G.fixed = G.tags.map((t, k) => t === ORDER[k]);
            const good = G.fixed.filter(Boolean).length;
            if (good === 4) { G.ok = rack.hidden = true; paint({ press: true }); ctx.done("match"); return count("4枚とも合いました。"); }
            G.tags = G.tags.map((t, k) => (G.fixed[k] ? t : null)); paint({ press: true });
            ctx.result("合ったのは", h("b.keep", `${good}枚`), "です。戻った札を、付け直してください。");
          }
          /** まれな語の数を、いま出ている紙から数えて伝える */
          const count = (head) => { const n = (t) => odd(G.now[ORDER.indexOf(t)]), zero = n(0) + n(1) === 0; ctx.result(head, "まれな語は、", !zero && ["温度1に", h("b.keep", `${n(1)}か所`), "、"], "温度2に", h("b.keep", `${n(2)}か所`), "、温度3に", h("b.keep", `${n(3)}か所`), "です。"); };
          async function again() {
            next(); paint({ press: true, from: M.calm() ? null : 0 });
            const n = ctx.at;
            if (!(await typing(n, true))) return;
            if (G.ok) count("");
            else if (G.same.some((v, i) => v && ORDER[i])) ctx.result("左下の1枚は、また同じ文でした。めずらしく、ほかにも同じ文が出ました。"); // 温度1の紙が、たまたま前と同じになることがある
            else ctx.result("左下の1枚は、また同じ文でした。ほかの3枚は、毎回違います。");
          }

          /* 温度2の1枚を、1トークンずつの輪と並べる */
          const other = F.push("別の文で試す", () => fresh(), { quiet: true, icon: "replay" });
          const strip = (n = 99, focus = false) => {
            put(film, h("span.l-sample-tag", "温度 2"), G.film.slice(0, n).map((d, i) => h("span.l-sample-step", d.rare ? h("button.f-tk", { type: "button", "aria-label": `まれな語「${d.w}」から引き直す`, onclick: () => mend(i) }, d.w) : h("span.plain", F.tk(d.w)), mini(d))));
            if (focus) (film.querySelector("button") || other).focus({ preventScroll: true });
          };
          /** 出そろった文に、まれな語がいくつあるかを伝える。late: 前のほうに、まだまれな語がある所を押した */
          const report = (late) => {
            const n = odd(G.film), wide = (after) => { const l = G.film.filter((d, i) => i && G.film[i - 1].rare === after); return l.reduce((a, d) => a + 1 - d.fine, 0) / (l.length || 1); };
            if (!n) { ctx.done("mend"); ctx.result("まれな語が消えました。1つ出ると、次の輪の「ほか」も広がりがちです。"); }
            else ctx.result("まれな語は、あと", h("b.keep", `${n}か所`), !late && wide(true) > 1.3 * wide(false) ? "。その次の輪は、「ほか」が広めです。" : "。前のほうから直すと、近道です。");
          };
          /** i 番目からあとを、1枚ずつ出す。先に文を決めておくので、途中でほかのカードへ移っても、戻れば終わりの形になる */
          const play = async (i, late) => {
            const me = ++run, live = () => me === run && !ctx.signal.aborted && ctx.at === 3;
            ctx.result();
            if (!M.calm()) for (let k = i; k < G.film.length; k++) { strip(k); await M.sleep(100); if (!live()) return; }
            strip(99, true); report(late);
          };
          const mend = (i) => { const late = G.film.slice(0, i).some((d) => d.rare); G.film = tale(model, tok, TEXT, 2, luck, { max: 14, head: G.film.slice(0, i) }); return play(i, late); };
          /** まれな語が2つ以上ある文を、新しく書く (半分くらいの文に、2つ以上ある) */
          const fresh = () => { let o, k = 0; do o = tale(model, tok, TEXT, 2, luck, { max: 14 }); while (odd(o) < 2 && ++k < 30); G.film = o; return play(0); };

          /* まとめ: 字の代わりに線を引いた紙。1本目と2本目を並べる */
          const leaf = (o, x, y) => { const out = [s("rect", { class: "leaf", x, y, width: 38, height: 84, rx: 2 })]; let cx = x + 4, cy = y + 13; for (const d of o) { const w = Math.max(3.4, [...d.w].length * 3.1); if (cx + w > x + 35) { cx = x + 4; cy += 11.6; } if (cy > y + 76) break; out.push(s("path", { class: "word" + (d.rare ? " rare" : ""), d: `M${n1(cx)} ${n1(cy)}H${n1(cx + w)}` })); cx += w + 3.2; } return out; };
          const shape = () => put(sum, M.sketch(351, 144, { label: "温度0の2枚は同じ文。温度1の2枚は違う文。温度2は、まれな語が混ざる。温度3は、まれな語ばかり" }, [0, 1, 2, 3].map((t) => { const x = 3 + t * 88, i = ORDER.indexOf(t); return [leaf(round(0)[i], x, 26), leaf(round(1)[i], x + 42, 26), s("text", { x: x + 40, y: 16, "text-anchor": "middle", class: "tick" + (t ? "" : " shu") }, ["同じ", "違う", "まれな語", "崩れる"][t]), s("text", { x: x + 40, y: 134, "text-anchor": "middle" }, "温度 ", s("tspan", { style: "fill:var(--ai)" }, t))]; })));

          const tell = (k) => {
            const w = h("b.keep", "左下の1枚");
            if (k === 0) ctx.result("予想どおり、", w, "だけが同じ文です。毎回、1位だけを選んでいます。");
            else if (k === 1) ctx.result("同じなのは、", w, "だけでした。ほかの3枚は、くじを引き直しています。");
            else ctx.result("ありました。", w, "は、一字も変わりません。毎回、1位だけを選んでいます。");
          };
          return {
            el,
            to(i, { from } = {}) {
              run++;
              const k = ctx.guess("again");
              line.hidden = i === 4; sheets.hidden = i > 2; rack.hidden = i !== 2 || G.ok; // 札が4枚とも付いたら、札の置き場は片づける
              film.hidden = i !== 3; sum.hidden = i !== 4;
              if (i < 3) ready();
              if (i === 0) { paint(); if (from == null && !G.n) { paint({ from: 0 }); typing(0, false); } }
              if (i === 1) { paint(); if (k != null) tell(k); }
              if (i === 2) { G.held = null; paint({ press: true }); ctx.tools(F.push("もう一度書く", () => again(), { quiet: true, icon: "replay" })); }
              if (i === 3) { G.film ??= [G.now, round(1)].map((o) => o?.[ORDER.indexOf(2)].slice(0, 14)).find((o) => o && odd(o)); strip(); ctx.tools(other); if (!odd(G.film)) report(); } // 前のカードで見ていた紙。まれな語が無ければ、はじめの例
              if (i === 4) shape();
            },
            async pick(key, k) {
              next(); paint({ from: 0 });
              if (await typing(1, false)) tell(k);
            },
          };
        },
        more: { title: "崩れが続く理由", html: `<p>まれな語は、1つずつの確率は低くても、候補が400個以上あります。温度を上げると、その合計が広がって、どれかが当たりやすくなります。</p><p>豆LLMに温度2で1,200本書かせると、まれな語のすぐ後では「ほか」の幅が平均25%でした。そうでない所では12%です。見慣れない文になるほど、次の予想も散らばるためです。</p>` },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "choose",
        title: "そろえたいときは、外側で守る",
        figure: "答えの塔と、守りの付いた輪",
        cards: [
          { kind: "see", say: "豆LLMが知らない勇太の仕事を、20回聞きました。正解は、1度も出ません。" },
          { kind: "guess", key: "zero", say: "温度を0にして、また20回聞きます。答えは、どうなるでしょう。", options: ["正しくそろう", "間違いでそろう", "まだ割れる"] },
          { kind: "touch", say: "守りは、モデルの外側に付けます。右の困りごとを直せる札を、選んでください。", goals: [{ id: "guard", t: "困りごとを4つ片づける" }] },
          { kind: "got", say: "<mark>そろっていることと、正しいことは別</mark>です。困りごとに合わせて、外側で守ります。", big: { as: "partly", t: "Claudeの4.7以降のモデルでは、温度を選べません（2026年12月）。外側の守りは使えます。" }, work: "数や名前は、答えがそろっていても、元の資料で確かめます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, WHO = "勇太", RIGHT = V.world.facts[WHO].job, ASK = "勇太の仕事は？";
          const J = lots(tok, model.run(enc(tok, V.prompt(V.question(WHO, "job")))).logits), dice = M.rng(35), luck = M.rng(Date.now() >>> 0); // 種35は、よくある割れ方になる
          const DRAWS = Array.from({ length: 20 }, () => { const a = dice(); return { a, w: J.hit(1, a).w }; });
          const COLS = [...J.list(1).map((c) => c.t).filter((w) => DRAWS.some((d) => d.w === w)), RIGHT];
          const W = 351, SX = 148, SW = 201, P = () => M.pen("guard");
          const G = (ctx.state.choose ??= { round: 0, got: [], miss: null, view: null, three: DRAWS.slice(0, 3).map((d) => d.w) });
          const svg = M.sketch(W, 300, { label: "答えの塔" }), box = h("div.l-sample-fig", svg), tools = h("div.l-sample-tools", { role: "group", "aria-label": "守りの札" }), el = F.scene("sample-choose", box, tools);
          let run = 0;
          const T = (t, x, y, cls = "tick", at = "middle") => s("text", { class: cls, x: n1(x), y, "text-anchor": at }, t), cross = (x, y, r) => s("path", { class: "ng", d: `M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}` });

          /** 渡す文 → 輪。big: 塔と並べる大きな輪 (はじめの2枚)。t: 輪の温度  a: 針 */
          const left = (ask, { big = false, t = 1, a = null } = {}) => {
            const [cx, cy, R] = big ? [67, 146, 58] : [64, 116, 48];
            return [s("rect", { class: "req", x: 2, y: 3, width: 124, height: 31, rx: 3 }), T(ask, 64, 24), P().arrow(cx, 38, cx, cy - R - 11).map((d) => s("path", { d })), s("path", { d: big ? "M137 146H151M144 140L151 146L144 152" : "M121 116H141M134 110L141 116L134 122" }),
              disc({ cx, cy, R, list: J.list(t), bare: true, mute: !big, pin: a }), big && [s("rect", { class: "plate", x: cx - 38, y: 232, width: 76, height: 30, rx: 4 }), T("温度 " + (t < 0.05 ? 0 : t === 1 ? 1 : t.toFixed(1)), cx, 252.5, "on")]];
          };

          /* 20枚の答えの塔。q: 0 は温度1のときの山、1 は1つの塔 */
          const BASE = 274, STEP = 12.2, tx = (c) => 174 + c * 39, up = COLS.map(() => 0), from = DRAWS.map((d) => { const c = COLS.indexOf(d.w); return [c, up[c]++]; });
          let top = up[0];
          const into = from.map(([c, k]) => (c ? top++ : k));
          const towers = (q, shown = 20) => {
            const cnt = COLS.map(() => 0);
            const slips = from.slice(0, shown).map(([c, k], j) => { const g = Math.max(0, Math.min(1, q * 1.6 - (j / 20) * 0.6)), e = g * g * (3 - 2 * g); cnt[q === 1 ? 0 : c]++; return s("rect", { class: "slip" + (c && q !== 1 ? "" : " main"), x: n1(tx(c) + (tx(0) - tx(c)) * e - 16), y: n1(BASE - (k + (into[j] - k) * e + 1) * STEP - (e > 0 && e < 1 ? 14 * Math.sin(e * Math.PI) : 0)), width: 32, height: 9.8, rx: 1.4 }); });
            return [s("path", { d: P().line(153, BASE + 1, 350, BASE + 1) }), slips, (q === 0 || q === 1) && cnt.map((n, c) => c < COLS.length - 1 && n > 0 && T(String(n), tx(c), n1(BASE - n * STEP - 6), "num")), COLS.map((w, c) => T(w, tx(c), BASE + 18, "tick" + (w === RIGHT ? " shu" : ""))),
              s("rect", { class: "slip wait", x: tx(4) - 16, y: BASE - 47, width: 32, height: 45, rx: 3 }), T("正解", tx(4), BASE - 55, "tick shu"), T("0", tx(4), BASE - 19, "num"), s("path", { class: "shu", d: M.pen("right").ring(tx(4), BASE + 13, 19.5, 11, 0.6), style: "stroke-width:2.2" }),
              q === 1 && cross(tx(0) + 52, 74, 17)];
          };
          const pile = (q, n = 20, a = null, t = 1) => {
            fit(svg, 300);
            put(svg, left(ASK, { big: true, t, a }), towers(q, n));
            svg.setAttribute("aria-label", q === 1 ? `温度0で20回聞いた答え。20枚とも「${COLS[0]}」。正解の「${RIGHT}」は0枚` : `温度1で20回聞いた答え。${COLS.slice(0, -1).map((w, c) => `${w}${up[c]}枚`).join("、")}。正解の「${RIGHT}」は0枚`);
          };
          const drop = async () => { const me = ++run; for (let n = 1; n <= 20; n++) { pile(0, n, DRAWS[n - 1].a); await M.sleep(62); if (me !== run || ctx.signal.aborted || ctx.at !== 0) return; } };

          /* 4つの守り。輪の外側の、それぞれの持ち場に描く: 出口の型 / 入口の見本 / 下の棚 / まわりの矢印 */
          const TOOLS = ["形を決める", "例を見せる", "結果を保存", "何度か聞く"];
          const guard = (k, cls = "") => s("g", { class: "guard " + (k === 3 ? "loop " : "") + cls }, [
            () => [s("rect", { x: 127, y: 62, width: 14, height: 108, rx: 2 }), [76, 108, 140].map((y) => s("rect", { class: "hole", x: 130.5, y, width: 7, height: 16 }))],
            () => [s("rect", { x: 98, y: 27, width: 28, height: 21, rx: 2, transform: "rotate(-8 112 37)" }), s("rect", { x: 106, y: 35, width: 30, height: 24, rx: 2, transform: "rotate(5 121 47)" }), T("例", 121, 52.5, "tick ai")],
            () => [s("path", { d: "M30 201V187H98V201M26 201H102V227H26Z" }), s("path", { d: "M54 213H74" }), s("path", { d: "M106 212H142M135 206L142 212L135 218" })],
            () => back(64, 116, 60, 0.07, 0.93),
          ][k]());
          /** 札に描く、小さな絵 */
          const icon = (k) => s("svg", { class: "l-sample-icon", viewBox: "0 0 46 30", "aria-hidden": "true" }, [
            () => [s("rect", { x: 14, y: 2, width: 18, height: 26, rx: 2 }), [6, 13, 20].map((y) => s("path", { d: `M18 ${y + 1.5}H28` }))],
            () => [s("rect", { x: 7, y: 3, width: 22, height: 17, rx: 2, transform: "rotate(-8 18 11)" }), s("rect", { x: 17, y: 8, width: 23, height: 19, rx: 2 }), s("text", { x: 28.5, y: 22.5, "text-anchor": "middle" }, "例")],
            () => [s("path", { d: "M10 13V3H36V13M6 13H40V28H6Z" }), s("path", { d: "M17 20H29" })],
            () => [s("path", { d: "M31.5 7.5A11 11 0 1 0 34 15M34.5 2V9H27.5" })],
          ][k]());

          /* 4つの困りごと。before / after は、右の3枚の札の中身 */
          const rule = (a, b, y) => s("path", { class: "rule", d: `M${SX + a} ${y}H${SX + b}` }), dot = (x, y) => s("circle", { class: "dot", cx: SX + x, cy: y, r: 2.6 }), word = (t, w = SW) => (i, y) => T(t[i], SX + w / 2, y + 33, "");
          const JOBS = [
            { name: "表に写せない", ask: "議事録を要約して", tool: 0, before: (i, y) => [[0, 1, 2].map((r) => [dot(16, y + 14 + r * 13), rule(26, [130, 92, 150][r], y + 14 + r * 13)]), [0, 1, 2].map((r) => rule(12, [188, 188, 104][r], y + 14 + r * 13)), [rule(12, 84, y + 12), [12, 108].map((x) => s("rect", { class: "cell", x: SX + x, y: y + 21, width: 82, height: 24 }))]][i],
              after: (i, y) => ["決定", "担当", "期限"].map((t, c) => [T(t, SX + 34 + c * 67, y + 22), rule(14 + c * 67, 14 + c * 67 + [40, 26, 34][(c + i) % 3], y + 39), c > 0 && s("path", { class: "soft thin", d: `M${SX + c * 67} ${y + 6}V${y + 48}` })]),
              ok: "どれも「決定・担当・期限」の形になりました。表に、そのまま写せます。", ng: [null, "見本でも近づきます。項目を固定するなら、もっと確かな札があります。", "議事録は、毎回中身が違います。保存した答えは、使い回せません。", "何度聞いても、書き方は毎回ばらばらです。ほかの札を選んでください。"] },
            { name: "口ぶりがばらばら", ask: "お礼を書いて", tool: 1, before: word(["ありがとね", "お礼申し上げます", "助かりました"]), after: word(["ありがとうございます", "ありがとうございます", "ありがとうございます"]),
              ok: "見本と同じ口ぶりに、そろいました。頼む文に、例を2つか3つ付けます。", ng: ["項目の並びはそろいます。けれども、口ぶりはばらばらのままです。", null, "お礼の相手は、毎回違います。保存した文は、使い回せません。", "何度聞いても、口ぶりは毎回変わります。ほかの札を選んでください。"] },
            { name: "同じ書類で違う判定", ask: "この経費は対象？", tool: 2, before: word(["対象", "対象外", "対象"]), after: word(["対象", "対象", "対象"]),
              ok: "確かめた判定を保存し、同じ書類にはそれを返します。輪は、もう回しません。", ng: ["答え方の形はそろいます。判定は、まだ毎回くじで決まります。", "見本で近づきますが、必ず同じ判定になるとは限りません。", null, "割れ方は見えますが、判定は、まだ毎回変わります。"] },
            { name: "間違いに気づけない", ask: ASK, tool: 3, before: word([COLS[0], "", ""], SW - 48), after: (i, y) => word(G.three, SW - 48)(i, y),
              ng: ["形がきれいにそろっても、正しいかどうかは分かりません。", "書き方はまねられますが、知らないことは答えられません。", "間違いも、そのまま残ります。先に、あやしいと気づく札が要ります。", null] },
          ];
          const split = () => new Set(G.three).size > 1;
          const say = (job) => job.ok ?? (split() ? "3回で、答えが割れました。モデルの答えで決めず、名簿で確かめる合図です。" : "こんどは3回ともそろいました。それでも、正しいとは限りません。");
          const slipY = (i) => 32 + i * 64;

          const shop = (pop = false) => {
            const r = G.view ?? G.round, job = JOBS[r], fixed = G.got.includes(job.tool), at = [...tools.children].indexOf(document.activeElement);
            fit(svg, 232);
            put(svg, left(job.ask), G.got.map((k) => guard(k, pop && k === job.tool ? "pop" : "")), G.miss != null && !G.got.includes(G.miss) && guard(G.miss, "ghost"), T(job.name, SX, 20, "", "start"), JOBS.map((j, i) => s("circle", { class: "pip" + (G.got.includes(j.tool) ? " on" : "") + (i === r ? " now" : ""), cx: SX + SW - 35.5 + i * 10.6, cy: 15, r: i === r ? 4.6 : 3.2 })),
              [0, 1, 2].map((i) => { const y = slipY(i), none = r === 3 && !fixed && i > 0, kept = r === 2 && fixed && i > 0; return s("g", { class: pop && fixed ? "pop" : null, style: `--k:${i}` }, s("rect", { class: none ? "slip wait" : kept ? "req" : "slip", x: SX, y, width: r === 3 ? SW - 48 : SW, height: 54, rx: 3 }), (fixed ? job.after : job.before)(i, y)); }),
              r < 3 && T("答えの例", SX + SW, 229, "tick faint", "end"),
              r === 3 && fixed && split() && [s("path", { class: "shu", d: `M${SX + SW - 41} 36Q${SX + SW - 30} 36 ${SX + SW - 30} 54V194Q${SX + SW - 30} 212 ${SX + SW - 41} 212`, style: "stroke-width:2.2" }), T("？", SX + SW - 13, 131, "big shu")]);
            svg.setAttribute("aria-label", `困りごと${r + 1}「${job.name}」。${fixed ? "片づいた" : "まだ片づいていない"}。輪の外側の守り: ${G.got.map((k) => TOOLS[k]).join("、") || "まだない"}`);
            put(tools, TOOLS.map((t, k) => h("button", { type: "button", class: G.got.includes(k) ? "used" : null, "aria-pressed": fixed && job.tool === k, onclick: () => choose(k) }, icon(k), t)));
            if (at >= 0) tools.children[at].focus({ preventScroll: true });
            ctx.tools(fixed && G.got.length < 4 && F.push("次の困りごと", () => { G.round++; G.miss = null; shop(); ctx.result(); tools.children[0].focus({ preventScroll: true }); }, { fill: true }));
          };
          const choose = (k) => {
            const all = G.got.length === 4, r = G.view ?? G.round, job = JOBS[r];
            if (all) { // 全部片づいたあとは、札を押すと、その札で片づく困りごとを見直せる
              G.view = JOBS.findIndex((j) => j.tool === k);
              if (k === 3) G.three = [0, 1, 2].map(() => J.hit(1, luck()).w);
              shop(true); return ctx.result(say(JOBS[G.view]));
            }
            if (G.got.includes(job.tool)) return ctx.result("この困りごとは、片づきました。「次の困りごと」へ進んでください。");
            if (k !== job.tool) { G.miss = k; shop(); return ctx.result(job.ng[k]); }
            G.miss = null; G.got.push(k); shop(true); ctx.count("guard", G.got.length + "/4"); ctx.result(say(job));
            if (G.got.length === 4) ctx.done("guard");
          };

          /** まとめ: 左は、間違いでそろった塔。右は、守りの付いた輪 */
          const sum = () => {
            const y = 66, q = P();
            fit(svg, 158);
            put(svg, Array.from({ length: 20 }, (_, j) => s("rect", { class: "slip main", x: 8, y: n1(133 - (j + 1) * 6.3), width: 40, height: 4.7, rx: 1 })), s("path", { d: q.line(0, 134, 56, 134) }), T(COLS[0], 28, 151), cross(70, 26, 12), s("path", { class: "soft thin", d: "M95 4V152" }),
              s("rect", { class: "req", x: 112, y: y - 16, width: 40, height: 32, rx: 3 }), s("path", { class: "ai", d: `M119 ${y - 6}H143M119 ${y + 2}H135`, style: "stroke-width:2.4" }), s("path", { d: `M158 ${y}H172M166 ${y - 5}L172 ${y}L166 ${y + 5}` }),
              disc({ cx: 219, cy: y, R: 30, list: J.list(1), mute: true }), s("path", { d: `M265 ${y}H282` }), s("path", { d: `M302 ${y}H313M308 ${y - 5}L313 ${y}L308 ${y + 5}` }), [-1, 0, 1].map((i) => s("rect", { class: "slip", x: 318, y: y - 6 + i * 17, width: 31, height: 12, rx: 2 })),
              s("g.guard", s("rect", { x: 135, y: y + 2, width: 27, height: 23, rx: 2, transform: `rotate(5 148 ${y + 13})` }), T("例", 148.5, y + 18.5, "tick ai")), s("g.guard.loop", back(219, y, 41, 0.07, 0.93)), s("g.guard", s("rect", { x: 285, y: y - 27, width: 13, height: 54, rx: 2 }), [-18, 6].map((d) => s("rect", { class: "hole", x: 288.5, y: y + d, width: 6, height: 12 }))),
              s("g.guard", s("path", { d: "M192 130V119H246V130M188 130H250V152H188Z" }), s("path", { d: "M210 141H228" }), s("path", { d: "M334 141V101M328 107L334 100L340 107" })),
              [[1, 138], [3, 219], [0, 301]].map(([k, x]) => T(TOOLS[k], x, 14, "tick ai")), T(TOOLS[2], 292, 146, "tick ai"));
            svg.setAttribute("aria-label", `左は、20枚とも間違った「${COLS[0]}」でそろった塔。右は、4つの守り（${TOOLS.join("、")}）を外側に付けた輪`);
          };
          const tell = (k) => {
            const w = h("b", `「${COLS[0]}」`);
            if (k === 0) ctx.result("そろいましたが、20枚とも間違いの", w, "でした。正しいのは「先生」です。");
            else if (k === 1) ctx.result("予想どおり、20枚とも", w, "です。割れないので、間違いに気づけません。");
            else ctx.result("割れずに、20枚とも", w, "でした。そろっても、間違いは間違いです。");
          };
          return {
            el,
            to(i, { from } = {}) {
              run++;
              const k = ctx.guess("zero");
              tools.hidden = i !== 2;
              if (i === 0) { pile(0, 20, DRAWS[19].a); if (from == null && !M.calm()) drop(); }
              if (i === 1) { if (k == null) pile(0); else { pile(1, 20, null, 0); tell(k); } }
              if (i === 2) { G.miss = null; shop(); if (G.got.length && G.got.length < 4) ctx.count("guard", G.got.length + "/4"); }
              if (i === 3) sum();
            },
            async pick(key, k) {
              const me = ++run, t0 = performance.now();
              if (!M.calm()) for (;;) { const q = Math.min(1, (performance.now() - t0) / 1300); if (me !== run || ctx.signal.aborted || ctx.at !== 1) return; if (q >= 1) break; pile(q * 0.999, 20, null, Math.max(0, 1 - q * 1.7)); await M.frame(); }
              pile(1, 20, null, 0); tell(k);
            },
          };
        },
        more: { title: "守り方を、もう少し詳しく", html: `<p>プログラムで受け取るときは、決めた項目のJSONで返す「構造化出力」という機能を使えます。</p><p>何度か聞くときは、新しい会話で、同じ質問を3回します。割れなくても、正しいとは限りません。</p><p>温度を下げれば正しくなる、というわけでもありません。9つのモデルに選択式の問題を解かせた2024年の研究では、温度を0から1まで変えても、はっきりした成績の差は出ませんでした。</p>` },
      },
    ],

    quiz: [
      { id: "which", type: "tap", layout: "row", q: "この輪の、温度を上げました。どの輪になりますか。", fig: () => wheel("温度1の輪", [["本", 0.406], ["傘", 0.217], ["帽子", 0.195], ["赤い", 0.063], ["古", 0.035], ["小さな", 0.027], ["白い", 0.027], ["大きな", 0.025], ["ほか", 0.005]], 96, "温度 1"), note: "図の中の1つを押して、答えてください。", parts: [
        { name: "差が縮んだ輪", fig: () => wheel("差が縮んだ輪", [["本", 0.205], ["傘", 0.15], ["帽子", 0.143], ["赤い", 0.081], ["古", 0.06], ["小さな", 0.053], ["白い", 0.053], ["大きな", 0.051], ["ほか", 0.204]]), ok: true, why: "順番は同じまま、差が縮みました。「ほか」も広がり、まれな候補が当たりやすくなります。" },
        { name: "差が開いた輪", fig: () => wheel("差が開いた輪", [["本", 0.722], ["傘", 0.151], ["帽子", 0.116], ["赤い", 0.007], ["古", 0.002], ["ほか", 0.002]]), why: "これは、温度を0.4に下げた輪です。下げるほど、1位に集まります。" },
        { name: "1位が替わった輪", fig: () => wheel("1位が替わった輪", [["傘", 0.406], ["本", 0.217], ["帽子", 0.195], ["赤い", 0.063], ["古", 0.035], ["小さな", 0.027], ["白い", 0.027], ["大きな", 0.025], ["ほか", 0.005]]), why: "温度を変えても、候補の順番は変わりません。" },
      ] },
      { id: "again", q: "昨日と同じ質問をしたら、違う答えが返りました。いちばん自然な説明は、どれですか。", options: [
        { t: "トークンを選ぶくじを、引き直した", ok: true, why: "モデルは、トークンを1つずつ、確率のくじで選びます。同じ質問でも、毎回引き直します。" },
        { t: "夜のあいだに、モデルが学習し直した", why: "質問に答えるだけでは、モデルの重みは変わりません。" },
        { t: "モデルが故障した", why: "故障ではありません。答えが変わるのは、仕組みのとおりです。" },
      ] },
      { id: "same", q: "温度0で20回聞くと、20回とも同じ答えでした。ここから言えることは、どれですか。", fig: () => same20(), options: [
        { t: "どの回も、1位の候補を選んだ", ok: true, why: "温度0は、いつも1位を選ぶ設定です。正しいかどうかは、別に確かめます。" },
        { t: "その答えは、正しい", why: "豆LLMは、間違った「パン屋」を20回そろえて答えました。" },
        { t: "モデルは、その答えに自信がある", why: "1位の確率が半分より低くても、温度0なら、同じ答えがそろいます。" },
      ] },
      { id: "guard", type: "sort", q: "困りごとに合う守りを、選んでください。", bins: ["形を決める", "例を見せる", "何度か聞く"], items: [
        { t: "週報を、いつも同じ3項目で受け取りたい", bin: 0, why: "項目の名前と並びを、プロンプトに書きます。" },
        { t: "商品の紹介文を、店の書き方に合わせたい", bin: 1, why: "これまでの紹介文を、見本として2つか3つ見せます。" },
        { t: "人名の答えが、あやしくないか知りたい", bin: 2, why: "新しい会話で3回聞きます。割れたら、資料で確かめます。" },
        { t: "領収書の中身を、毎回同じ表に写したい", bin: 0, why: "日付・店名・金額のように、列を決めて頼みます。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「AIの答えが、昨日と違う。壊れたのでは」と心配しています。理由と、答えをそろえる手を、3文くらいで説明してください。",
      points: ["トークンを、確率のくじで毎回選んでいる", "温度は、確率の差の付き方を変える設定", "そろっていても正しいとは限らず、形や例を決めて外側でそろえる"],
      model: "壊れたのではなく、AIは次のトークンを、毎回くじで選んでいます。温度という設定を下げると、1位に集まって答えはそろいますが、正しくなるわけではありません。そろえたいときは、出力の形や見本をプロンプトに書き、大事な答えは元の資料で確かめます。",
    },

    sources: [
      { t: "Qwen3 Technical Report（2025。語彙は151,669個）", u: "https://arxiv.org/abs/2505.09388" },
      { t: "Hinton ほか（2015）, Distilling the Knowledge in a Neural Network（温度つきの確率の式）", u: "https://arxiv.org/abs/1503.02531" },
      { t: "Holtzman ほか（2020）, The Curious Case of Neural Text Degeneration（top-p）", u: "https://arxiv.org/abs/1904.09751" },
      { t: "OpenAI, GPT-2 の公式コード（top-k）", u: "https://github.com/openai/gpt-2/blob/master/src/generate_unconditional_samples.py" },
      { t: "vLLM の公式コード（温度0は、いつも1位を選ぶ）", u: "https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py" },
      { t: "vLLM の公式文書 Quickstart（作者のおすすめの値を、はじめの値に使う）", u: "https://github.com/vllm-project/vllm/blob/main/docs/getting_started/quickstart.md" },
      { t: "Claudeの公式文書 用語集（温度0でも、同じ答えとは限らない）", u: "https://platform.claude.com/docs/en/about-claude/glossary" },
      { t: "Thinking Machines Lab（2025）, batch_invariant_ops（Qwen3-8Bに、数を並べる同じ指示を、温度0で1,000回）", u: "https://github.com/thinking-machines-lab/batch_invariant_ops" },
      { t: "Claudeの公式文書 Configuration（4.7以降のモデルの温度）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration" },
      { t: "Claudeの公式文書 Migrating to API version 2026-10-21（温度を送ると、エラーになる）", u: "https://platform.claude.com/docs/en/api/migration-2026-10-21" },
      { t: "Claudeの公式文書 Increase output consistency（出力の形を細かく決め、例を見せる）", u: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/increase-consistency" },
      { t: "Renze ほか（2024）, The Effect of Sampling Temperature on Problem Solving（温度と成績）", u: "https://arxiv.org/abs/2402.05201" },
    ],
  });
})((globalThis.Mame ??= {}));
