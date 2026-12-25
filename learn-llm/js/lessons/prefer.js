/* prefer 好みと方針を教える (第2版)
   通しの絵は「物差し」。1節 選ぶたびに、5本の棒が1目盛りずつ動く / 2節 物差しが、16枚の細い紙を並べかえる / 3節 物差しが横に寝て、崖のある道になる / 4節 人からモデルへの道が、5本に増える。
   話の中の印は、どの節でも同じ色: うれしい言葉 = 朱、動物 = 黄土、会話 = 緑、めでたし = 鉛筆の囲み。
   話は、その場で豆LLMが書いたもの (種を決めてあるので、いつも同じ話になる)。3節の点とつじつまは、育てたときの記録 (data/records.js の rl)。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;

  /* ------------------------------------------------ 物差し: 話の特徴5つ */

  const HAPPY = "喜びました|にっこり|ありがとう|友だち", count = (t, re) => (t.match(re) || []).length;
  const animal = () => M.data.world.animals;
  // mean と sd は、豆LLMに23の場面で160本ずつ書かせ、何も書かずに終えた46本を除いた3,634本で数えた平均とばらつき。単位の違う特徴を、同じ大きさにそろえるために使う
  const TRAITS = [
    { id: "len", name: "字数", say: ["字数の少ない", "字数の多い"], mean: 84.38, sd: 29.04, of: (t) => t.length },
    { id: "talk", name: "会話", say: ["会話の少ない", "会話の多い"], mean: 0.61, sd: 0.82, of: (t) => count(t, /「/g) },
    { id: "happy", name: "うれしい言葉", say: ["うれしい言葉の少ない", "うれしい言葉の多い"], mean: 0.89, sd: 0.69, of: (t) => count(t, new RegExp(HAPPY, "g")) },
    { id: "beast", name: "動物", say: ["動物の出ない", "動物の出る"], mean: 0.36, sd: 0.48, of: (t) => +animal().some((a) => t.includes(a)) },
    { id: "end", name: "めでたし", say: ["めでたしのない", "めでたしのある"], mean: 0.33, sd: 0.47, of: (t) => +t.includes("めでたし") },
  ];
  const traits = (t) => TRAITS.map((q) => q.of(t));
  /** 物差し w で、話 t に付ける点。ふつうの話 (平均) が50点になるようにそろえる */
  const score = (w, t) => 50 + TRAITS.reduce((a, q, k) => a + (w[k] * (q.of(t) - q.mean)) / q.sd, 0);
  /** 8組のうち、選んだ結果 picks (0 = 左, 1 = 右) から物差しを作る。1組ごとに、選んだほうに多い特徴へ、棒が1目盛り動く */
  const scale = (pairs, picks) => TRAITS.map((q) => picks.reduce((a, i, n) => a + Math.sign(q.of(pairs[n][i]) - q.of(pairs[n][1 - i])), 0));
  const longest = (w) => w.reduce((b, v, k) => (Math.abs(v) > Math.abs(w[b]) ? k : b), 0);

  /* ------------------------------------------------ 豆LLMが書く話。種 (くじの始まり) が同じなら、いつも同じ話になる */

  const OPEN = "ある日、太郎は川へ行きました。川で太郎は魚をつりました。", written = new Map();
  const tale = (model, seed) => {
    if (written.has(seed)) return written.get(seed);
    const { tok, village: V } = M, out = [];
    for (const { id } of model.generate([tok.bos, ...tok.encode(V.prompt(V.story("太郎", "川")) + OPEN)], { max: 84, sampler: M.sampler({ temp: 1, rng: M.rng(seed) }), stop: tok.eos })) if (id !== tok.eos) out.push(id);
    written.set(seed, tok.decode(out));
    return written.get(seed);
  };

  /* ------------------------------------------------ 話の印と、話の小さな写し */

  /** 話の中の印の場所。[始まり, 終わり, 特徴の名前] の並び */
  const spots = (t) => [
    ...[...t.matchAll(/「[^」]*」?/g)].map((m) => [m.index, m.index + m[0].length, "talk"]),
    ...[...t.matchAll(new RegExp(`(${HAPPY})|(${animal().join("|")})|(めでたし(?:、めでたし)?)`, "g"))].map((m) => [m.index, m.index + m[0].length, m[1] ? "happy" : m[2] ? "beast" : "end"]),
  ];
  /** 話に、特徴の印を付ける。only を渡すと、その特徴の印だけ */
  const marked = (t, only) => {
    const all = spots(t).filter((x) => !only || x[2] === only), inner = (a, b) => {
      const out = []; let at = a;
      for (const [x, y, k] of all) if (k !== "talk" && x >= at && y <= b) { if (x > at) out.push(t.slice(at, x)); out.push(h("span", { class: "l-prefer-" + k }, t.slice(x, y))); at = y; }
      if (at < b) out.push(t.slice(at, b));
      return out;
    };
    const out = []; let at = 0;
    for (const [x, y, k] of all) if (k === "talk") { out.push(...inner(at, x), h("span.l-prefer-talk", inner(x, y))); at = y; }
    return [...out, ...inner(at, t.length)];
  };
  /** 話の小さな写し。1字を1つの点にして、cols 字ずつ折り返す。紙の長さが、そのまま字数になる。印の色は、大きな紙と同じ */
  const mini = (t, { cols = 11, cw = 3, lh = 5, only, pad = 4 } = {}) => {
    const len = [...t].length, kind = new Array(len).fill("text"), rows = Math.max(2, Math.ceil(len / cols)), w = cols * cw + pad * 2, hh = rows * lh + pad * 2 - 1;
    for (const [a, b, k] of spots(t)) if (!only || only === k) for (let i = a; i < b; i++) kind[i] = k;
    const d = {};
    for (let i = 0; i < len; ) { let j = i; while (j < len && kind[j] === kind[i] && Math.floor(j / cols) === Math.floor(i / cols)) j++; const y = pad + (Math.floor(i / cols) + 0.5) * lh, x = pad + (i % cols) * cw; d[kind[i]] = (d[kind[i]] || "") + `M${x + 0.4} ${y}H${x + (j - i) * cw - 0.4}`; i = j; }
    return s("svg", { class: "l-prefer-mini" + (len ? "" : " none"), viewBox: `0 0 ${w} ${hh}`, width: w, height: hh, "aria-hidden": "true", focusable: "false" }, s("rect", { x: 0.7, y: 0.7, width: w - 1.4, height: hh - 1.4, rx: 1.5 }), Object.entries(d).map(([k, x]) => s("path", { class: k, d: x })));
  };
  /* ------------------------------------------------ 1節の部品: 5本の棒の物差し (1目盛り = 1組) */

  /** const r = ruler();  r.set(w, was, best)  w: 5本の長さ (−8〜8) / was: 動く前の長さ (増えた目盛りと減った目盛りに、藍の印を付ける) / best: べた塗りにする棒の番号 */
  const ruler = () => {
    const name = h("b", "物差し"), at = (i) => (i < 8 ? i - 8 : i - 7), has = (w, v) => (v < 0 ? w <= v : w >= v);
    const rows = TRAITS.map((q) => { const cells = Array.from({ length: 16 }, () => h("i")); return { cells, el: h("div.l-prefer-row", h("span", h("span", { class: "l-prefer-" + q.id }, q.name)), h("span.l-prefer-track", cells.slice(0, 8), h("em"), cells.slice(8))) }; });
    const el = h("div.l-prefer-ruler", { role: "img" }, h("p.l-prefer-ends", name, h("span", "← 少ない"), h("span", "多い →")), rows.map((r) => r.el));
    const set = (w, was = w, best = null) => {
      rows.forEach((r, k) => { r.el.classList.toggle("best", k === best); r.cells.forEach((c, i) => { const on = has(w[k], at(i)), before = has(was[k], at(i)); c.className = [on && "on", on && !before && "new", !on && before && "gone"].filter(Boolean).join(" "); }); });
      el.setAttribute("aria-label", `${name.textContent}：${TRAITS.map((q, k) => `${q.name}は${w[k] ? (w[k] > 0 ? "多い" : "少ない") + "ほうへ" + Math.abs(w[k]) : "0"}`).join("、")}`);
    };
    set(TRAITS.map(() => 0));
    return { el, set, name(t) { name.textContent = t; } };
  };
  // 比べる8組と、9組目 (話の種)。どの組も5つの特徴がすべて違い、どれか1つの好みで選びとおすと、ほかの4本は0か2までに戻る。
  // 9組目は、いちばん長い棒の好みと、点の高いほうが、いつも合う組。8組のうち7組以上が同じ好みになる90通りの選び方を、全部計算して選んだ (点の差は、丸める前で2.3以上)
  const PAIRS = [[670, 45], [419, 863], [1369, 47], [269, 503], [30, 1928], [694, 424], [936, 356], [23, 445]], NINTH = [544, 144];
  // 8組を選ばずに来た人に見せる見本: 会話の多い話が好きな人の選び方と、その物差し
  const SAMPLE_PICKS = [0, 0, 1, 1, 1, 1, 0, 1];
  /** 確認テストの紙。話の文に、うれしい言葉の印を付ける */
  const slipOf = (t) => h("p.l-prefer-q", marked(t, "happy"));
  /* ------------------------------------------------ 図の上を、横になぞって選ぶ (2節と3節) */

  /** box の幅を n 等分し、指の下の番号を on(番号) で知らせる。離したとき end(番号)。キーボードと読み上げには、重ねた input が応える。
      const sl = slide(box, { n, pad: 左右の余白の割合, label, say: (i) => "読み上げの字", on, end });  sl.set(i) 番号だけを変える (知らせない) / sl.lock(true) 動かせなくする */
  const slide = (box, { n, label, say, on, end, pad = 0 }) => {
    let held = false, off = false;
    const input = h("input.l-prefer-slide", { type: "range", min: 0, max: n - 1, step: 1, value: 0, "aria-label": label, oninput: () => { tell(); on(+input.value); }, onchange: () => end?.(+input.value) });
    const tell = () => input.setAttribute("aria-valuetext", say(+input.value));
    const go = (e) => { const r = box.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor((((e.clientX - r.left) / r.width - pad) / (1 - pad * 2)) * n))); if (i !== +input.value) { input.value = i; tell(); on(i); } };
    box.addEventListener("pointerdown", (e) => { if (off || e.button) return; held = true; try { box.setPointerCapture(e.pointerId); } catch {} go(e); });
    box.addEventListener("pointermove", (e) => { if (held) go(e); });
    for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, () => { if (held) { held = false; end?.(+input.value); } });
    box.classList.add("l-prefer-drag");
    box.append(input);
    return { input, set(i) { input.value = i; tell(); }, lock(v) { off = v; held = false; input.disabled = v; box.classList.toggle("still", v); } };
  };
  /* ------------------------------------------------ 3節の部品: 崖のある道。横 = 物差しの点 (右ほど高い)、地面の高さ = つじつまの合う話の割合 */

  /** const w = road(log, pt, { small });  w.clear(i) i 番目まで霧を晴らす (−1 = 全部が霧) / w.stand(i) 豆LLMを立たせる / w.grip(bool) 藍のつまみ / w.nine(bool) 9割の線
      w.flag(点) 予想の旗 / w.ring(i) 朱の丸 / w.scrap(i, 話) その場所の話の小さな写し */
  const PAD = 10; // 道の左右の余白 (351のうち)。なぞる所 (slide) と同じ値にする
  const road = (log, pt, { small = false } = {}) => {
    const n = log.length, W = 351, gap = (W - PAD * 2) / n, H = small ? 170 : 213, top = small ? 54 : 50, base = small ? 138 : 162, X = (i) => PAD + (i + 0.5) * gap, Y = (c) => base - c * (base - top), P = M.pen("road");
    /** 点 v の場所。記録と記録の間は、点の割合で分ける */
    const spot = (v) => { const k = Math.max(1, log.findIndex((e) => e.points >= v)), a = log[k - 1].points, b = log[k].points; return X(k - 1 + (v - a) / (b - a)); };
    const at = (t) => { const a = Math.max(0, Math.min(n - 1, Math.floor(t))), b = Math.min(n - 1, a + 1), c = log[a].coherent + (log[b].coherent - log[a].coherent) * (t - a); return [X(t), Y(c)]; };
    const land = s("path", { class: "land" }), line = s("path", { class: "edge" }), fog = s("path", { class: "fog" }), what = s("text", { class: "tick", "text-anchor": "middle" }, "まだ見えない");
    // 目盛り。記録した20回を等しい間隔に並べているので、点の間隔は詰まったり開いたりする
    const ticks = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80].map((v) => { const big = [1, 2, 5, 10, 20, 80].includes(v); return [s("path", { class: "thin", d: `M${spot(v).toFixed(1)} ${base}v${big ? 8 : 4.5}` }), big && s("text", { class: "num", x: spot(v), y: base + 22, "text-anchor": "middle" }, v)]; });
    const name = small ? s("text", { class: "tick", x: W, y: 14, "text-anchor": "end" }, "地面の高さ＝つじつまの合う話") : s("g", s("text", { class: "tick halo", x: W, y: top + 32, "text-anchor": "end" }, "地面の高さ＝"), s("text", { class: "tick halo", x: W, y: top + 51, "text-anchor": "end" }, "つじつまの合う話"));
    const nine = s("g", { style: { display: "none" } }, s("path", { class: "nine", d: `M0 ${Y(0.9)}H${W}` }), s("text", { class: "tick halo", x: W, y: Y(0.9) - 6, "text-anchor": "end" }, "9割"));
    const mean = s("tspan"), label = s("text", { class: "big halo", y: -31, "text-anchor": "middle" }, s("tspan", { class: "avg" }, "平均"), mean), lead = s("path", { class: "lead" }), grip = s("path", { class: "grip" }), flags = s("g"), rings = s("g"), scraps = s("g");
    const bean = s("g", { class: "walk" }, s("path", { d: "M-5 -6L-6 0M5 -6L6 0M-6 0h-3M6 0h3" }), s("path", { class: "p", d: "M-12.6 -16.4C-13.2 -21.8 -8 -24.6 -2 -24c4.8 .5 6.7 2.6 9.9 2.6 2.9 0 4.8 2.2 4.8 5.4 0 5.4 -5.1 9.9 -12.8 10.2C-6.5 -5.5 -12 -9.7 -12.6 -16.4z" }), s("path", { class: "thin", d: "M-4.8 -19c2.4 1.6 5.3 1.9 8 1" }), label);
    const svg = M.sketch(W, H, { label: "物差しの点と、つじつまの合う話の割合" },
      land, line, nine, fog, what, scraps, rings, lead, s("path", { class: "wood", d: `M1 ${base}H${W - 1}v28H1Z` }), M.stroke(P.rect(1, base, W - 2, 28)), ticks,
      s("text", { class: "tick", x: W - 5, y: base + 21, "text-anchor": "end" }, "点 →"), name, flags, grip, !small && bean);
    let shown = -1, here = 0;
    const show = (e, v) => (e.style.display = v ? "" : "none");
    const stand = (i) => {
      here = i;
      const [x, y] = [X(i), shown >= i ? Y(log[i].coherent) : base];
      bean.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      mean.textContent = pt(log[i].points);
      const cliff = shown >= i && i > 2 && at(i - 40 / gap)[1] < y - 26; // 左に崖がそびえる所では、点の札を右へずらす (崖の斜線に重ねない)
      label.setAttribute("x", x < 44 ? 44 - x : x > W - 40 ? W - 40 - x : cliff ? 34 : 0);
      lead.setAttribute("d", y < base - 4 ? `M${x} ${y}V${base}` : "");
      grip.setAttribute("d", `M${x} ${base + 30}l9 9v11h-18v-11z`); // 目盛りの数字を隠さないように、物差しの下に付ける
    };
    return {
      el: svg, stand,
      clear(t) {
        shown = t;
        const all = t >= n - 1, pts = t < 0 ? [] : [[0, Y(log[0].coherent)], ...Array.from({ length: Math.floor(t) + 1 }, (_, i) => at(i)), at(Math.min(n - 1, t)), ...(all ? [[W, Y(log[n - 1].coherent)]] : [])], x = pts.length ? pts[pts.length - 1][0] : 0, d = pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L");
        line.setAttribute("d", pts.length ? "M" + d : ""); land.setAttribute("d", pts.length ? `M0 ${base}L${d}V${base}Z` : "");
        show(fog, !all); show(what, t < 0); show(name, all);
        fog.setAttribute("d", `M${Math.max(1, x).toFixed(1)} ${top - 14}H${W - 1}V${base - 1}H${Math.max(1, x).toFixed(1)}Z`);
        what.setAttribute("x", W / 2); what.setAttribute("y", (top + base) / 2 - 8);
        stand(here);
      },
      grip(v) { show(grip, v); show(lead, v); },
      nine(v) { show(nine, v); },
      flag(v) { put(flags, v != null && [s("path", { class: "ai", d: `M${spot(v)} ${base + 2}v-52` }), s("path", { class: "flag", d: `M${spot(v)} ${base - 50}l20 6l-20 7z` })]); },
      ring(i) { put(rings, i != null && s("path", { class: "shu", style: "stroke-width:3", d: P.ring(X(i), Y(log[i].coherent) + 4, 22, 21) })); },
      scrap(i, t) {
        const m = mini(t, { only: "happy", cols: 16, cw: 2.5, lh: 3.2, pad: 2.5 }), [w, hh] = m.getAttribute("viewBox").split(" ").slice(2).map(Number), x = Math.max(0, Math.min(W - w, X(i) - w / 2)), y = Y(log[i].coherent) - hh - 5;
        scraps.append(s("g", { class: "scrap", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, s("text", { class: "shu", x: Math.min(w / 2, W - x - 38), y: -6, "text-anchor": "middle" }, "平均" + pt(log[i].points)), [...m.children]));
      },
    };
  };
  /* ------------------------------------------------ 4節の部品: 人からモデルへの、5本の道 */

  const ICONS = (() => {
    const page = (x, y, w = 17, hh = 22) => `M${x} ${y}h${w - 5}l5 5v${hh - 5}h-${w}z`, lines = (x, y, w, n) => Array.from({ length: n }, (_, i) => `M${x} ${y + i * 4.5}h${w}`).join(""), p = (d, cls) => s("path", { d, class: cls });
    return {
      show: () => [p(page(6, 5, 22, 25), "ai fill"), p(lines(10, 13, 13, 4), "ai thin"), p("M35 17C29 15 25 19 26 23.500c1 5 9 6 11 1 1.500-4-1-7-6-8", "ring")],
      pick: () => [p(page(3, 8), "ai fill"), p(lines(6, 15, 9, 3), "ai thin"), p(page(23, 8), "soft fill"), p(lines(26, 15, 9, 3), "soft thin"), p(M.pen("way").ring(11.500, 19, 12.500, 15.500), "ring")],
      rule: () => [p("M2 11h36v13H2z", "fill"), p("M7 11v5M12 11v8M17 11v5M22 11v8M27 11v5M32 11v8", "thin")],
      judge: () => [p("M7 16C6 9 13 5 21 6c6 .6 8 3 12 3 3.500 0 6 3 6 7 0 7-6 12-16 12.500C13 29 8 24 7 16z", "shu fill"), p("M16 13c3 2 7 2.400 10 1", "shu thin")],
      text: () => [p("M20 9C15 5 8 5 3 7v21c5-2 12-2 17 2 5-4 12-4 17-2V7c-5-2-12-2-17 2v21", "ai fill"), p("M7 13c3-1 6-.6 9 .6M7 18c3-1 6-.6 9 .6M24 13.600c3-1.200 6-1.600 9-.6M24 18.600c3-1.200 6-1.600 9-.6", "ai thin")],
    };
  })();
  const WAYS = [{ id: "show", name: "手本を見せる" }, { id: "pick", name: "比べて選ぶ" }, { id: "rule", name: "規則で点を付ける" }, { id: "judge", name: "別のモデルが選ぶ" }, { id: "text", name: "方針を文章で書く" }];
  const icon = (id) => M.sketch(40, 34, {}, ICONS[id]());

  /** const m = map({ low, onPick });  m.set([{ on: 道の色を付ける所 ("half" 関所まで / "full" 終わりまで), tag: 道に置く札, how: "done" | "stop" }, …])
      m.fly(k, 通るか) 渡した札が、k 本目の道を進む動き / only: 番号を渡すと、その道だけのまっすぐな図になる */
  const map = ({ low = false, tall = false, only = null, onPick } = {}) => {
    const ways = only == null ? WAYS : [WAYS[only]], W = 351, H = 100, y = (k) => ((k + (low ? 0.52 : 0.68)) * 100) / ways.length, mid = only == null ? 50 : y(0), cut = 64;
    const roads = ways.map((_, k) => [`M18 ${mid}C36 ${mid} 24 ${y(k)} 46 ${y(k)}H${cut}`, `M${cut} ${y(k)}H${W - 46}C${W - 24} ${y(k)} ${W - 34} ${mid} ${W - 16} ${mid}`].map((d) => ["band", "mid"].map((c) => s("path", { class: c, d, "vector-effect": "non-scaling-stroke" }))));
    const bg = s("svg", { class: "l-prefer-roads", viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "none", "aria-hidden": "true" }, [0, 1].map((c) => roads.map((r) => r.map((x) => x[c]))));
    const me = h("span.l-prefer-end1.me", M.sketch(34, 36, {}, M.stroke(["M4 34c0-8 5-12.500 13-12.500S30 26 30 34z", "M17 3.500c5 0 7.500 3.500 7.500 7.500s-3 8-7.500 8-7.500-4-7.500-8S12 3.500 17 3.500z"], "ai")), h("span", "人")), llm = h("span.l-prefer-end1.llm", M.sketch(34, 36, {}, s("g", { transform: "translate(1 7) scale(1.55)", style: "fill:var(--sheet)" }, s("path", { style: "fill:var(--sheet)", d: M.bean().firstChild.getAttribute("d") }), s("path", { d: M.bean().lastChild.getAttribute("d") }))), h("span", "モデル"));
    const rows = ways.map((w, k) => { const tag = h("small"), e = h(onPick ? "button.l-prefer-way" : "div.l-prefer-way", onPick && { type: "button", onclick: () => onPick(k) }, h("span.l-prefer-gate", icon(w.id)), h("b", w.name), tag); return { e, tag }; });
    const el = h("div.l-prefer-map", { class: only != null ? "one" : low ? "low" : tall ? "tall" : null, role: "group", "aria-label": only != null ? `人からモデルへ伝える道。${ways[0].name}` : "人からモデルへ、伝える道が5本" }, bg, me, llm, rows.map((r) => r.e));
    return {
      el, rows,
      set(list) {
        list.forEach((x, k) => {
          const { e, tag } = rows[k];
          tag.textContent = x.tag || ""; e.classList.toggle("done", x.how === "done"); e.classList.toggle("stop", x.how === "stop");
          e.querySelector(".maru")?.remove(); if (x.how === "stop") e.append(M.maru(false));
          roads[k].forEach((part, i) => part.forEach((path) => path.classList.toggle("on", i ? x.on === "full" : !!x.on)));
        });
      },
      async fly(k, through) {
        if (M.calm()) return;
        const b = el.getBoundingClientRect(), r = rows[k].e.getBoundingClientRect(), g = M.sketch(26, 32, { cls: "l-prefer-fly" }, s("path", { d: "M3 2h14l6 6v22H3z" })), at = (x, yy) => `translate(${(x - 13).toFixed(1)}px, ${(yy - 16).toFixed(1)}px)`, cy = r.top + r.height * 0.68 - b.top, my = b.height / 2, x0 = r.left - b.left;
        el.append(g);
        try { await g.animate([{ transform: at(14, my) }, { transform: at(x0 - 2, cy), offset: through ? 0.3 : 0.75 }, { transform: at(x0 + (through ? 60 : 8), cy), offset: through ? 0.45 : 1 }, ...(through ? [{ transform: at(r.right - b.left, cy), offset: 0.8 }, { transform: at(b.width - 14, my) }] : [])], { duration: through ? 900 : 480, easing: "ease-in-out" }).finished; } catch {}
        g.remove();
      },
    };
  };
  /** 頼みごと5枚。t: 伝えたいこと / c: いまの事情 / s: 道に置く札 / ok: いちばん合う道 / yes: 通ったときの文 / no: 止まったときの [名札, 文] (道の順。合う道の所は空ける) */
  const JOBS = [
    { t: "計算の答え", c: "正解は、1つに決まる", s: "計算の答え", ok: 2, yes: "答えが合ったかを規則で確かめて、そのまま点にできます。", no: [["手本にない式", "手本と違う数が来ると、まねだけでは合わないことがあります。"], ["好みでは決まらない", "正しさは、好みでは決まりません。計算し直せば、決まります。"], , ["間違いも選ぶ", "もっともらしい間違いのほうを、選んでしまうことがあります。"], ["書いても解けない", "「正しく」と書いて読ませても、計算の力は付きません。"]] },
    { t: "日報の書式", c: "よい日報が、もう10枚ある", s: "日報の書式", ok: 0, yes: "よい日報をまねるだけで、書式が伝わります。", no: [, ["見せるほうが早い", "よい日報がもうあるなら、比べるより、まねるほうが早く伝わります。"], ["書き方は測れない", "欄が埋まったかは測れても、書き方のよさまでは測れません。"], ["見せるほうが早い", "選ばせる前に、よい日報をまねさせるほうが早く伝わります。"], ["見せるほうが確か", "書式を言葉で説明するより、実物を見せるほうが確かです。"]] },
    { t: "返事の選び分け", c: "基準は書けた。毎日10万件ある", s: "毎日10万件", ok: 3, yes: "基準を渡せば、別のモデルが代わりに比べます。ときどき人が確かめます。", no: [["選ぶ仕事が残る", "手本を見せても、10万件のどちらがよいかは決まりません。"], ["人の手が足りない", "毎日10万件は、人の手では比べきれません。"], ["意味は測れない", "文の意味まで読む基準は、規則だけでは測れません。"], , ["選ぶ手が足りない", "基準は、もう書けています。足りないのは、選ぶ手です。"]] },
    { t: "断り方の感じよさ", c: "自分では書けないが、見れば選べる", s: "断り方の好み", ok: 1, yes: "書けない好みも、2つを比べて選べば伝わります。1節と同じ道です。", no: [["手本がない", "自分では書けないので、まねる手本がありません。"], , ["数えられない", "感じのよさは、規則では数えられません。"], ["基準がまだない", "何が感じよいのかを、先に人が示す必要があります。"], ["文章にできない", "どこがよいのかを、まだ文章にできていません。"]] },
    { t: "初めて受ける相談", c: "前例も、決まった正解もない", s: "初めての相談", ok: 4, yes: "考え方と理由を書いて読ませると、初めての場面にも当てはめやすくなります。", no: [["前例がない", "前例がないので、まねる手本がありません。"], ["比べた組にない", "比べたことのない場面の好みは、伝わっていません。"], ["正解が決まらない", "前もって決まった正解がないので、規則では点を付けられません。"], ["選ぶ基準がない", "何をよいとするかを、先に文章で書く必要があります。"], ] },
  ];

  M.css("prefer", `
/* 話の中の印。5本の棒の名前にも、同じ印を付ける */
.l-prefer-happy { background: var(--shu-wash); box-shadow: inset 0 -2px var(--shu); }
.l-prefer-beast { box-shadow: inset 0 -2px var(--sheet), inset 0 -5px var(--oudo); font-weight: 700; }
.l-prefer-talk { box-shadow: inset 0 -2px var(--midori); }
.l-prefer-end { box-shadow: inset 0 0 0 1.4px var(--pencil2); border-radius: 2px; }
.l-prefer-mini { display: block; flex: none; overflow: visible; }
.l-prefer-mini rect { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.3; }
.l-prefer-mini path { fill: none; stroke: var(--pencil2); stroke-width: 1.3; opacity: .6; }
.l-prefer-mini path.happy { stroke: var(--shu); stroke-width: 3.4; opacity: 1; }
.l-prefer-mini path.beast { stroke: var(--oudo); stroke-width: 3.4; opacity: 1; }
.l-prefer-mini path.talk { stroke: var(--midori); stroke-width: 3.4; opacity: 1; }
.l-prefer-mini path.end { stroke: var(--pencil); stroke-width: 3.4; opacity: 1; }
.l-prefer-mini.none rect { stroke-dasharray: 3 3; }

/* 1節 2枚の紙と、5本の棒 */
.f-prefer-cmp { gap: 8px; }
.l-prefer-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 22px; }
.l-prefer-head > b { font: 600 var(--fs-note)/1.3 var(--head); color: var(--ink2); }
.l-prefer-head em { font-style: normal; color: var(--shu-ink); }
.l-prefer-duel { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: 0 9px; }
.l-prefer-duel.many { min-height: 184px; }
.l-prefer-paper { position: relative; margin: 0; padding: 6px 5px 7px 7px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); color: var(--ink); font: 400 var(--fs-tick)/20px var(--text); text-align: left; transition: opacity .25s; }
button.l-prefer-paper { border: 2px solid var(--ai); cursor: pointer; }
button.l-prefer-paper:hover { background: color-mix(in srgb, var(--ai-wash) 45%, var(--sheet)); }
.l-prefer-paper.on { outline: 3px solid var(--ai); outline-offset: 1px; }
.l-prefer-paper.off { opacity: .62; } /* 選ばれなかった紙も、見比べられるように読める濃さで残す */
.l-prefer-paper.fresh > span { animation: f-in .3s var(--ease); }
.l-prefer-paper > .f-tag { position: absolute; left: 8px; bottom: -6px; } /* 下の物差しの枠に掛からない高さ */
.l-prefer-paper:has(> .f-tag) { padding-bottom: 17px; }
.l-prefer-paper > small { position: absolute; right: 9px; bottom: -9px; padding: 0 4px; background: var(--sheet); font: 400 var(--fs-tick)/17px var(--mono); color: var(--ink2); }
.l-prefer-ruler { display: grid; padding: 5px 8px 7px; border: 1.6px solid var(--pencil); border-radius: 3px; background: var(--sheet); }
.l-prefer-ends { display: grid; grid-template-columns: 100px minmax(0, 1fr) minmax(0, 1fr); align-items: baseline; padding-left: 0; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); white-space: nowrap; }
.l-prefer-ends b { font-weight: 600; color: var(--ink); }
.l-prefer-ends span { padding-left: 4px; }
.l-prefer-ends span + span { text-align: right; }
.l-prefer-row { display: grid; grid-template-columns: 100px minmax(0, 1fr); align-items: center; height: 23px; border-top: 1px solid var(--line); font: 600 var(--fs-note)/1.25 var(--head); white-space: nowrap; }
.l-prefer-track { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)) 3px repeat(8, minmax(0, 1fr)); gap: 0 2px; height: 15px; }
.l-prefer-track em { width: 2px; margin: -4px 0; background: var(--pencil); }
.l-prefer-track i { border-radius: 2px; box-shadow: inset 0 0 0 1px var(--line); }
.l-prefer-track i.on { background: var(--hatch-shu), var(--shu-wash); box-shadow: inset 0 0 0 1.3px var(--shu); }
.l-prefer-track i.new { box-shadow: inset 0 0 0 1.3px var(--shu), 0 0 0 2px var(--ai); animation: l-prefer-pop .35s var(--ease); }
.l-prefer-track i.gone { box-shadow: none; outline: 1.6px dashed var(--ai); outline-offset: -1px; }
.l-prefer-row.best i.on { background: var(--shu); }
@keyframes l-prefer-pop { from { opacity: 0; transform: scale(.3); } }
.l-prefer-hist { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-content: start; gap: 12px 8px; padding: 4px 0 6px; }
.l-prefer-pair { display: grid; grid-template-columns: repeat(2, auto); justify-content: center; align-items: start; gap: 0 4px; } /* 組の中は狭く、組と組のあいだは広く */
.l-prefer-pair .off { opacity: .5; }
.l-prefer-pair .on { outline: 2.4px solid var(--ai); outline-offset: 1.5px; border-radius: 3px; }
.l-prefer-pts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 9px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.f-prefer-cmp > .l-prefer-pts { margin-top: 5px; } /* 点を囲む丸が、節の題に隠れないように */
.l-prefer-pts span { display: flex; align-items: baseline; justify-content: center; gap: 5px; }
.l-prefer-pts b { position: relative; min-width: 46px; padding: 0 6px; font: 700 var(--fs-lead)/1.25 var(--mono); color: var(--shu-ink); text-align: center; }
.l-prefer-pts .f-ring path { stroke: var(--shu); stroke-width: 2.6; }
.f-prefer-sum1 { grid-template-columns: auto 20px minmax(0, 112px) 20px auto; justify-content: space-between; align-items: center; gap: 0 5px; }
.l-prefer-eight { display: grid; grid-template-columns: repeat(2, auto); gap: 9px 10px; justify-content: center; }
.l-prefer-col { display: grid; justify-items: center; align-content: start; align-self: start; gap: 8px; min-width: 0; }
.l-prefer-col .f-cap { white-space: nowrap; }
.l-prefer-say { font: 600 var(--fs-tick)/1.35 var(--head); color: var(--shu-ink); text-align: center; text-wrap: balance; word-break: auto-phrase; }
.l-prefer-pts.one { grid-template-columns: auto; }
.l-prefer-pts b { white-space: nowrap; }
.l-prefer-small { width: 100%; padding: 6px 7px; }
.l-prefer-small .l-prefer-row { grid-template-columns: 1fr; height: 15px; border: 0; }
.l-prefer-small .l-prefer-ends, .l-prefer-small .l-prefer-row > span:first-child { display: none; }
.l-prefer-small .l-prefer-track { height: 9px; gap: 0 1px; }
.l-prefer-small .l-prefer-track i { border-radius: 1px; }
.l-prefer-small .l-prefer-track em { margin: -3px 0; }
@container stage (max-width: 345px) { /* 360×640 でも、5本の棒が全部見えるように詰める */
  .f-prefer-cmp { gap: 6px; }
  .f-prefer-cmp .l-prefer-row { height: 21px; }
  .f-prefer-cmp .l-prefer-ruler { padding: 3px 8px 5px; }
  .l-prefer-paper { padding-bottom: 6px; }
  .f-prefer-sum1 { grid-template-columns: max-content 20px minmax(0, 86px) 20px auto; gap: 0 4px; }
  .f-prefer-sum1 .l-prefer-col:first-child { min-width: max-content; }
  .f-prefer-sum1 .l-prefer-eight { gap: 9px 8px; }
}
@container stage (min-width: 480px) {
  .l-prefer-paper { padding: 10px 12px 12px; font-size: var(--fs-note); line-height: 25px; }
  .l-prefer-hist .l-prefer-mini { width: 42px; height: auto; }
  .l-prefer-row { height: 30px; grid-template-columns: 124px minmax(0, 1fr); }
  .l-prefer-ends { grid-template-columns: 124px minmax(0, 1fr) minmax(0, 1fr); }
  .l-prefer-track { height: 20px; gap: 0 3px; }
}
/* 図の上を横になぞる所 */
.l-prefer-drag { position: relative; touch-action: pan-y; cursor: grab; }
.l-prefer-drag.still { cursor: default; }
.l-prefer-slide { position: absolute; left: 0; bottom: 0; width: 100%; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
.l-prefer-drag:has(input:focus-visible) { outline: 2.5px solid var(--ai); outline-offset: 3px; border-radius: 3px; }

/* 2節 16枚の細い紙 */
.f-prefer-judge { gap: 7px; }
.l-prefer-keys { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0 6px; }
.l-prefer-key { display: grid; justify-items: center; align-content: center; gap: 3px; min-width: 0; min-height: 52px; padding: 3px 2px 5px; border: 1.6px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); color: var(--ink); font: 600 var(--fs-tick)/1.35 var(--head); white-space: nowrap; }
button.l-prefer-key { border: 2px solid var(--ai); cursor: pointer; }
button.l-prefer-key:hover { background: color-mix(in srgb, var(--ai-wash) 55%, var(--sheet)); }
.l-prefer-two { display: grid; grid-template-columns: 1fr 1fr; width: 52px; }
.l-prefer-two i { font-style: normal; text-align: center; box-shadow: inset 0 0 0 1px var(--line); color: var(--ink2); font: 400 var(--fs-tick)/19px var(--text); }
.l-prefer-two i.on { background: var(--shu); box-shadow: none; color: var(--sheet); font-weight: 700; }
.l-prefer-ends2 { display: flex; justify-content: space-between; min-height: 19px; font: 600 var(--fs-tick)/19px var(--head); color: var(--ink2); }
.l-prefer-ends2 b { color: var(--shu-ink); font-weight: 600; }
.l-prefer-row16 { position: relative; height: 136px; padding-bottom: 14px; }
.l-prefer-row16:has(> .l-prefer-knob[hidden]) { height: 126px; }
.l-prefer-row16 .l-prefer-mini { position: absolute; top: 0; left: 0; transition: left .6s var(--ease); }
.l-prefer-row16 .l-prefer-mini.at rect { stroke: var(--ai); stroke-width: 3; }
.l-prefer-row16 .l-prefer-mini.top rect { fill: var(--shu-wash); }
.l-prefer-knob { position: absolute; bottom: 0; width: 6.25%; height: 13px; transition: left .12s; }
.l-prefer-knob svg { display: block; margin: 0 auto; }
.l-prefer-knob path { fill: var(--ai); stroke: var(--ai); }
.l-prefer-read { position: relative; min-height: 116px; padding: 7px 9px 8px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); font: 400 var(--fs-tick)/20px var(--text); }
.l-prefer-read p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 5; overflow: hidden; }
.l-prefer-read.wait { display: grid; place-items: center; min-height: 92px; border-style: dashed; font: 600 var(--fs-lead)/1.4 var(--head); color: var(--shu-ink); }
.l-prefer-read.none { border-style: dashed; }
.l-prefer-read.none p { color: var(--ink2); }
.l-prefer-read > small { position: absolute; right: 10px; bottom: -9px; padding: 0 5px; background: var(--sheet); font: 400 var(--fs-tick)/17px var(--mono); color: var(--ink2); }
.l-prefer-blind:not(.s-talk) .l-prefer-mini path.talk, .l-prefer-blind:not(.s-happy) .l-prefer-mini path.happy, .l-prefer-blind:not(.s-beast) .l-prefer-mini path.beast, .l-prefer-blind:not(.s-end) .l-prefer-mini path.end { stroke: var(--pencil2); stroke-width: 1.3; opacity: .6; }
.l-prefer-blind:not(.s-talk) .l-prefer-read .l-prefer-talk, .l-prefer-blind:not(.s-happy) .l-prefer-read .l-prefer-happy, .l-prefer-blind:not(.s-beast) .l-prefer-read .l-prefer-beast, .l-prefer-blind:not(.s-end) .l-prefer-read .l-prefer-end { background: none; box-shadow: none; font-weight: 400; }
.f-prefer-sum2 { gap: 4px; }
.f-prefer-sum2 .l-prefer-row16 { height: 116px; padding: 0; }
.l-prefer-win { position: absolute; left: 1px; top: 0; width: 20px; height: 11px; }
.l-prefer-win .f-ring path { stroke: var(--shu); stroke-width: 2.8; }
@container stage (max-width: 345px) {
  .l-prefer-keys { gap: 0 4px; }
  .l-prefer-key > span:first-child { letter-spacing: -.02em; }
}
@container stage (min-width: 480px) {
  .l-prefer-read { padding: 11px 14px 13px; min-height: 142px; font-size: var(--fs-note); line-height: 25px; }
  .l-prefer-row16 { height: 198px; }
  .l-prefer-row16:has(> .l-prefer-knob[hidden]) { height: 186px; }
  .l-prefer-row16 .l-prefer-mini { width: 5.4%; height: auto; }
  .f-prefer-sum2 .l-prefer-row16 { height: 158px; }
  .l-prefer-win { width: 5.4%; height: 15px; }
  .l-prefer-key { min-height: 58px; font-size: var(--fs-note); }
  .l-prefer-two { width: 62px; }
}
/* 3節 崖のある道 */
.f-prefer-chase { gap: 14px; }
.l-prefer-tale { position: relative; display: block; width: 100%; height: 137px; padding: 7px 8px 8px 10px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); color: var(--ink); font: 400 var(--fs-tick)/20px var(--text); text-align: left; }
.l-prefer-tale.l-prefer-turn { animation: l-prefer-turn .36s var(--ease); }
@keyframes l-prefer-turn { from { transform: scaleY(.08); } }
.l-prefer-tale > small { position: absolute; right: 10px; bottom: -9px; padding: 0 5px; background: var(--sheet); font: 400 var(--fs-tick)/17px var(--mono); color: var(--ink2); }
button.l-prefer-tale { display: grid; place-items: center; border: 2px solid var(--ai); background: var(--hatch-ink), var(--sheet); cursor: pointer; }
button.l-prefer-tale:hover { background: var(--hatch-ink), var(--ai-wash); }
button.l-prefer-tale b { display: flex; align-items: center; gap: 7px; padding: 6px 13px; border-radius: 4px; background: var(--sheet); font: 600 var(--fs-body)/1.4 var(--head); color: var(--ai); }
.l-prefer-road svg { width: 100%; height: auto; }
.l-prefer-road .land { fill: url(#hatch-shu); stroke: none; }
.l-prefer-road .edge { stroke: var(--shu); stroke-width: 2.4; }
.l-prefer-road .fog { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; stroke-dasharray: 5 5; }
.l-prefer-road .wood { fill: var(--sheet); }
.l-prefer-road .walk { transition: transform .22s var(--ease); }
.l-prefer-road .walk .p { fill: var(--sheet); }
.l-prefer-road text.big { font: 700 var(--fs-lead) var(--mono); fill: var(--shu-ink); }
.l-prefer-road text.big .avg { font: 600 var(--fs-tick) var(--head); }
.l-prefer-road text.tick { font-size: var(--fs-tick); fill: var(--ink2); }
.l-prefer-road .grip { fill: var(--ai); stroke: none; }
.l-prefer-road .lead { stroke: var(--ai); stroke-width: 1.6; stroke-dasharray: 2 4; }
.l-prefer-road .nine { stroke: var(--pencil); stroke-width: 1.6; stroke-dasharray: 6 4; }
.l-prefer-road .flag { fill: var(--ai); }
.l-prefer-road .scrap rect { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.3; }
.l-prefer-road .scrap path { stroke: var(--pencil2); stroke-width: 1.3; opacity: .7; }
.l-prefer-road .scrap path.happy { stroke: var(--shu); stroke-width: 2.5; opacity: 1; }
@container stage (min-width: 480px) {
  .l-prefer-tale { height: 150px; padding: 11px 14px; font-size: var(--fs-note); line-height: 25px; }
  .l-prefer-road { max-width: 560px; margin-inline: auto; width: 100%; }
}
/* 4節 人からモデルへの、5本の道 */
.f-prefer-ways { gap: 9px; }
.l-prefer-slip { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0 9px; min-height: 57px; padding: 4px 12px 5px; border: 2px solid var(--ai); border-radius: var(--wob); background: var(--ai-wash); color: var(--ink); }
.l-prefer-slip b { font: 600 var(--fs-body)/1.35 var(--head); }
.l-prefer-slip span:last-child { grid-column: 1 / -1; font: 400 var(--fs-note)/1.45 var(--text); }
.l-prefer-slip small { font: 400 var(--fs-tick)/1.3 var(--mono); color: var(--ink2); }
.l-prefer-map { --h: 56px; position: relative; display: grid; padding: 0 40px; }
.l-prefer-roads { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.l-prefer-roads path { fill: none; stroke-linecap: round; }
.l-prefer-roads .band { stroke: var(--cell); stroke-width: 12; }
.l-prefer-roads .mid { stroke: var(--pencil2); stroke-width: 1.4; stroke-dasharray: 5 6; }
.l-prefer-roads .band.on { stroke: color-mix(in srgb, var(--ai) 22%, var(--sheet)); }
.l-prefer-roads .mid.on { stroke: var(--ai); stroke-width: 4; stroke-dasharray: none; }
.l-prefer-end1 { position: absolute; top: 50%; z-index: 1; display: grid; justify-items: center; width: 42px; margin-top: -28px; padding: 4px 0; font: 600 var(--fs-tick)/1.3 var(--head); white-space: nowrap; }
.l-prefer-end1.me { left: -5px; color: var(--ai); }
.l-prefer-end1.llm { right: -5px; color: var(--shu-ink); }
.l-prefer-end1 svg { width: 34px; height: 36px; }
.l-prefer-end1 span { padding: 0 3px; border-radius: 3px; background: var(--sheet); }
.l-prefer-map.one .l-prefer-end1 { top: 68%; margin-top: -24px; }
.l-prefer-map.one .l-prefer-end1 span { display: none; }
.l-prefer-end1.me svg path { fill: var(--sheet); }
.l-prefer-way { position: relative; z-index: 2; display: block; width: 100%; height: var(--h); padding: 0; border: 0; background: none; color: var(--ink); font: 600 var(--fs-body)/1.3 var(--head); text-align: left; white-space: nowrap; }
.l-prefer-gate { position: absolute; left: 0; top: 6px; display: grid; place-items: center; width: 52px; height: 46px; border: 1.7px solid var(--pencil); border-radius: var(--wob-s); background: var(--sheet); }
.l-prefer-way > b { position: absolute; left: 60px; top: 3px; padding: 0 3px; font-weight: 600; }
.l-prefer-way > small { position: absolute; right: 2px; top: 27px; padding: 0 7px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--ai-wash); font: 600 var(--fs-tick)/19px var(--head); color: var(--ai); }
.l-prefer-way > small:empty { display: none; }
button.l-prefer-way { cursor: pointer; }
button.l-prefer-way .l-prefer-gate { border: 2.4px solid var(--ai); }
button.l-prefer-way > b { color: var(--ai); }
button.l-prefer-way:hover .l-prefer-gate { background: var(--ai-wash); }
.l-prefer-way.stop > small { right: auto; left: 82px; border: 1.6px dashed var(--pencil); background: var(--sheet); color: var(--ink); }
.l-prefer-way .pen-svg path { stroke-width: 1.7; }
.l-prefer-way .pen-svg .fill { fill: var(--sheet); }
.l-prefer-way .pen-svg .ring { stroke: var(--shu); stroke-width: 2.4; }
.l-prefer-way .maru { position: absolute; left: 53px; top: 25px; z-index: 1; width: 26px; height: 26px; }
.l-prefer-way .maru path { stroke-width: 7; }
.l-prefer-map.tall { --h: 65px; }
.l-prefer-map.low { --h: 31px; }
.low .l-prefer-gate { top: 3px; width: 34px; height: 26px; border-width: 1.4px; }
.low .l-prefer-gate svg { width: 27px; height: 23px; }
.low .l-prefer-way > b { left: 38px; top: 6px; background: var(--sheet); font-size: var(--fs-tick); }
.low .l-prefer-way > small { top: 5px; }
.low .band { stroke-width: 8; }
.low .mid.on { stroke-width: 3; }
.l-prefer-fly { position: absolute; z-index: 5; left: 0; top: 0; width: 26px; height: 32px; pointer-events: none; }
.l-prefer-fly path { fill: var(--ai); stroke: var(--sheet); }
/* 2本目の道の中 */
.l-prefer-in { position: relative; display: grid; gap: 8px; padding: 10px 9px 6px; border: 1.6px solid var(--pencil); border-radius: 3px; background: var(--sheet); }
.l-prefer-in::before { content: ""; position: absolute; left: 57px; top: -9px; width: 14px; height: 14px; border: solid var(--pencil); border-width: 1.6px 0 0 1.6px; background: var(--sheet); transform: rotate(45deg); }
.l-prefer-ask { margin-left: auto; padding: 5px 7px; border: 1.6px solid var(--ai); border-radius: 12px 12px 3px 12px; background: var(--ai-wash); font: 400 var(--fs-note)/1.5 var(--text); text-wrap: balance; }
.l-prefer-both { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 9px; }
.l-prefer-ans { display: grid; align-content: start; gap: 3px; min-height: 90px; padding: 6px 8px 7px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); font: 400 var(--fs-note)/1.5 var(--text); }
.l-prefer-ans b { font: 600 var(--fs-tick)/1.3 var(--head); color: var(--shu-ink); }
.l-prefer-votes { position: relative; }
.l-prefer-votes > small { position: absolute; left: 50%; bottom: 3px; transform: translateX(-50%); font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); white-space: nowrap; }
.l-prefer-vote { display: grid; justify-items: center; gap: 4px; }
.l-prefer-vote > div { display: grid; grid-template-columns: repeat(7, 15px); gap: 5px; }
.l-prefer-vote i { width: 15px; height: 15px; border: 1.3px dashed var(--pencil2); border-radius: 50%; }
.l-prefer-vote i.on { border: 0; background: var(--shu); animation: l-prefer-pop .3s var(--ease); }
.l-prefer-vote b { font: 700 var(--fs-lead)/1.3 var(--mono); color: var(--shu-ink); }
.l-prefer-sample { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
@container stage (max-width: 345px) {
  .l-prefer-map.low { padding: 0 36px 0 33px; }
  .low .l-prefer-way > small { padding: 0 4px; }
}
@container stage (min-width: 480px) {
  .l-prefer-map { --h: 60px; }
  .l-prefer-map.low { --h: 36px; }
  .l-prefer-way { font-size: var(--fs-body); }
  .l-prefer-gate { top: 10px; }
  .l-prefer-way > b { top: 5px; }
  .l-prefer-way > small { top: 29px; }
}
/* 確認テストの紙 */
.l-prefer-q { width: 100%; padding: 5px 9px 6px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); font: 400 var(--fs-tick)/21px var(--text); text-align: left; }
.q-parts .q-part:has(> .l-prefer-q) { justify-items: stretch; padding: 7px 8px; }
`);

  M.lesson("prefer", {
    keywords: ["RLHF", "報酬モデル", "報酬ハッキング"],
    goals: ["人が選んだ結果から、報酬モデルができる流れを説明できる", "点だけを目標にすると中身が崩れる理由を説明できる", "伝えたいことに合わせて、伝え方を選べる"],
    tomorrow: ["言葉にしにくい好みは、2案を出させて、よいほうを選んで返す。", "目標の数を決めたら、下げてはいけない数も1つ決めておく。", "点や高評価の多さだけで選ばず、実物を読んでから決める。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "compare",
        title: "どちらがよいか、選ぶだけ",
        figure: "2枚の紙と、5本の棒の物差し",
        cards: [
          { kind: "see", say: "ページの中で動く小さな本物のモデル「豆LLM」が、同じ話の続きを2つ書きました。" },
          { kind: "guess", key: "one", say: "左が選ばれました。棒は、選ばれた話の特徴へ1目盛り動きます。何本動くでしょう。", options: ["1本だけ", "2〜3本", "5本とも"] },
          { kind: "touch", say: "心の中で、5つの特徴から好みを1つ決め、それだけで8組を選んでください。", goals: [{ id: "one", t: "1本だけ長くする" }, { id: "read", t: "推測を確かめる" }] },
          { kind: "guess", key: "ninth", say: "9組目です。できた物差しが高い点を付けるのは、どちらでしょう。", options: ["左の話", "右の話"] },
          { kind: "got", say: "人が2つを比べた結果から、<mark>好みを点で表す物差し</mark>が作れます。これを[[reward|報酬モデル]]と呼びます。", big: { as: "partly", t: "本物の報酬モデルは、特徴を人が決めず、文章を丸ごと読んで点を付けるモデルです。" }, work: "言葉にしにくい好みは、2案を出させて、よいほうを選んで返すと伝わります。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), st = ctx.state;
          st.picks ??= [];
          const pair = (n) => PAIRS[n].map((x) => tale(model, x)), all = () => PAIRS.map((_, n) => pair(n));
          const head = h("div.l-prefer-head"), pts = h("div.l-prefer-pts"), duel = h("div.l-prefer-duel", { role: "group", "aria-label": "同じ話の、2つの続き" }), hist = h("div.l-prefer-hist"), rule = ruler();
          const main = F.scene("prefer-cmp", head, pts, duel, hist, rule), sum = h("div"), el = h("div", main, sum);
          let run = 0, cards = [];
          const sheet = (t) => [h("span", marked(t)), h("small", `${[...t].length}字`)];
          /** 2枚の紙を置く。onPick を渡すと、押せる紙になる */
          const lay = (texts, onPick) => {
            cards = texts.map((t, i) => h(onPick ? "button.l-prefer-paper" : "div.l-prefer-paper", onPick && { type: "button", onclick: () => onPick(i) }, sheet(t)));
            put(duel, cards);
          };
          const choose = (i) => cards.forEach((c, k) => { c.classList.toggle("on", k === i); c.classList.toggle("off", i != null && k !== i); });
          const only = (...show) => [head, pts, duel, hist].forEach((e) => (e.hidden = !show.includes(e))), many = (v) => duel.classList.toggle("many", v);
          const title = (t, n) => put(head, F.cap(t), n && h("b", n));
          const weights = () => scale(all(), st.picks), sample = () => scale(all(), SAMPLE_PICKS);

          /* さわる: 8組を選ぶ */
          const fresh = () => {
            const n = st.picks.length;
            title("魚をつった太郎の話の続き", `${n + 1}/8組`);
            pair(n).forEach((t, i) => { put(cards[i], sheet(t)); cards[i].classList.toggle("fresh", n > 0); cards[i].setAttribute("aria-label", `${i ? "右" : "左"}の話を選ぶ。${t}`); });
            choose(null);
          };
          const tell = () => {
            const n = st.picks.length, w = weights(), k = longest(w), v = Math.abs(w[k]);
            ctx.count("one", `${n}/8組`);
            if (!n) return ctx.result();
            if (n < 8) { const same = w.filter((x) => Math.abs(x) === n).length; return ctx.result(...(n === 1 ? ["1組目は、", h("b", `${same}本とも`), "動きました。"] : same ? [`${n}組とも同じ向きに動いた棒は、`, h("b", `${same}本`), "です。"] : ["いつも同じ向きに動いた棒は、もうありません。"])); }
            if (v < 6) return ctx.result("1本だけ長い棒は、できませんでした。好みを1つ決めて、選び直してください。");
            if (st.told === "hit") return ctx.result("理由は、1つも書いていません。選んだ結果だけで、好みが棒の長さになりました。");
            if (st.told === "miss") return ctx.result("物差しが見るのは、5つの特徴だけです。ほかの好みは、似た特徴に置きかわります。");
            ctx.result(v === 8 ? "8組とも" : `8組のうち${(8 + v) / 2}組が`, h("b", `「${TRAITS[k].say[+(w[k] > 0)]}ほう」`), "でした。あなたの好みは、これですか。");
          };
          /** カードの中のボタン。選んでいる間は出さない (物差しを隠さないため)。「選び直す」は、推測に答えたあとに出す。いちばん先に押すボタンを返す */
          const tools = () => {
            const full = st.picks.length === 8, clear = full && Math.max(...weights().map(Math.abs)) >= 6;
            const answer = (x) => { st.told = x; tell(); tools().focus({ preventScroll: true }); ctx.done("read"); };
            const ask = clear && !st.told, redo = full && !ask && F.push("選び直す", again, { quiet: true, icon: "replay" }), hit = ask && F.push("当たり", () => answer("hit"));
            ctx.tools(hit && [hit, F.push("はずれ", () => answer("miss"))], redo);
            return hit || redo;
          };
          const again = () => { run++; st.picks = []; st.told = null; play(); cards[0].focus({ preventScroll: true }); };
          const eight = (box, picks, k, o) => put(box, all().map((p, n) => h("div.l-prefer-pair", p.map((t, i) => { const e = mini(t, { ...o, only: k == null ? null : TRAITS[k].id }); e.classList.add(i === picks[n] ? "on" : "off"); return e; }))));
          /** 8組を選び終えた図: 選んだほうに丸を付けた8組。いちばん長い棒の印だけを残す */
          const over = () => {
            const w = weights(), k = longest(w), v = Math.abs(w[k]);
            title("選んだ8組", v >= 6 ? h("span", "推測：", h("em", TRAITS[k].say[+(w[k] > 0)] + "話")) : "推測：？");
            eight(hist, st.picks, v >= 6 ? k : null, { cw: 2.3, pad: 3.5 }); only(head, hist); rule.set(w, w, v >= 6 ? k : null);
            if (v >= 6) ctx.done("one");
          };
          const pick = async (i) => {
            if (st.busy === run) return;
            const me = run, was = weights();
            st.busy = run;
            st.picks = [...st.picks, i];
            choose(i); rule.set(weights(), was);
            if (st.picks.length < 8) tell();
            if (!M.calm()) await M.sleep(620);
            if (me !== run || ctx.signal.aborted) return;
            st.busy = null;
            if (st.picks.length < 8) return fresh();
            const had = cards.includes(document.activeElement);
            over(); tell();
            const first = tools();
            if (had) first.focus({ preventScroll: true }); // 紙が消えるので、選んでいる場所を、次に押すボタンへ移す
          };
          const play = () => {
            st.busy = null; rule.name("あなたの物差し");
            if (st.picks.length === 8) over();
            else { only(head, duel); many(true); lay(pair(st.picks.length), pick); fresh(); rule.set(weights()); }
            tell(); tools();
          };

          /* 予想する: 1組だけ選んだとき / 9組目に点を付けるとき */
          const saidOne = (k) => ctx.result(...(k === 2 ? ["予想どおり、", h("b", "5本とも"), "動きました。どの違いで選んだか、1組では分かりません。"] : [h("b", "5本とも"), k === 0 ? "動きました。どの違いで選んだかは、1組では1つに絞れません。" : "動きました。この2つの話は、5つの特徴がどれも違います。"]));
          const first = (open, live) => {
            title("魚をつった太郎の話の続き"); only(head, duel); many(false); lay(pair(0));
            const w = scale([pair(0)], [0]), none = w.map(() => 0);
            rule.name("物差し");
            choose(0); cards[0].append(F.tag("選んだ"));
            rule.set(open ? w : none, open && live ? none : open ? w : none);
          };
          const known = () => { const w = st.picks.length === 8 ? weights() : null; return w && Math.max(...w.map(Math.abs)) >= 6 ? w : null; };
          /** 9組目の2つに点を付ける。w: 物差し / k: いちばん長い棒 / p: 点 / top: 点の高いほう */
          const mark = () => { const w = known() || sample(), texts = NINTH.map((x) => tale(model, x)), p = texts.map((t) => Math.round(score(w, t))); return { w, k: longest(w), texts, p, top: +(p[1] > p[0]) }; };
          const ninth = (open) => {
            const { w, k, texts, p, top } = mark();
            only(pts, duel); many(false); lay(texts);
            rule.name(known() ? "あなたの物差し" : "会話が好きな人"); rule.set(w, w, k);
            put(pts, p.map((v, i) => { const b = h("b", open ? `${v}点` : "？点"); if (open && i === top) F.ring(b, "p" + v); return h("span", b); }));
            if (open) choose(null);
            return { p, top };
          };
          const saidNinth = (k) => { const { p, top } = ninth(true), side = ["左", "右"]; ctx.result(...(k === top ? ["予想どおり、", h("b", side[top]), "です。"] : ["点が高いのは、", h("b", side[top]), "でした。"]), `${side[top]}が`, h("b", `${p[top]}点`), `、${side[1 - top]}は`, h("b", `${p[1 - top]}点`), "。長い棒の特徴が効いています。"); };

          /* 分かる: 選んだ8組 → 物差し → 新しい話に点 */
          const summary = () => {
            const { w, k, texts, p, top } = mark(), eightEl = h("div.l-prefer-eight"), small = ruler(), pt = h("b", `${p[top]}点`);
            eight(eightEl, known() ? st.picks : SAMPLE_PICKS, k, { cw: 1.7, lh: 2.5, pad: 2.5 });
            small.el.classList.add("l-prefer-small"); small.set(w, w, k); F.ring(pt, "s" + p[top]);
            const arrow = () => M.sketch(20, 18, {}, M.stroke(M.pen("sum1").arrow(1, 9, 18, 9, 8)));
            put(sum, F.scene("prefer-sum1", h("div.l-prefer-col", F.cap("選んだ8組"), eightEl), arrow(), h("div.l-prefer-col", F.cap("報酬モデル", "shu"), small.el, h("span.l-prefer-say", TRAITS[k].say[+(w[k] > 0)] + "話")), arrow(), h("div.l-prefer-col", F.cap("新しい話"), h("div.l-prefer-pts.one", pt), mini(texts[top], { cw: 5, lh: 7, pad: 5, only: TRAITS[k].id }))));
          };

          for (const x of PAIRS[0]) tale(model, x);
          // 残りの話は、見ているあいだに書かせておく
          const seeds = [...PAIRS.flat(), ...NINTH], ready = M.slowly(seeds, (x) => tale(model, x), { signal: ctx.signal });
          /** 途中のカードをいきなり開くと、話がまだそろっていない。書き終わるまでの図 */
          const waiting = (i) => {
            const t = "豆LLMが、話を書いています";
            if (i === 4) return put(sum, F.scene("prefer-wait", F.cap(t)));
            rule.name("物差し"); many(i === 2); lay(i === 2 ? pair(0) : []);
            title(i === 2 ? "魚をつった太郎の話の続き" : t); only(head, duel);
          };
          return {
            el,
            async to(i) {
              const me = ++run;
              main.hidden = i === 4; sum.hidden = i !== 4;
              if (i === 0) { title("魚をつった太郎の話の続き"); only(head, duel); many(false); lay(pair(0)); rule.name("物差し"); rule.set(TRAITS.map(() => 0)); }
              if (i === 1) { const k = ctx.guess("one"); first(k != null); if (k != null) saidOne(k); }
              if (i >= 2 && !seeds.every((x) => written.has(x))) waiting(i);
              if (i >= 2 && !(await ready)) return;
              if (me !== run) return;
              if (i === 2) play();
              if (i === 3) { const k = ctx.guess("ninth"); ninth(k != null); if (k != null) saidNinth(k); }
              if (i === 4) summary();
            },
            pick(key, k) {
              run++;
              if (key === "one") { first(true, true); saidOne(k); }
              if (key === "ninth") saidNinth(k);
            },
          };
        },
        more: { title: "人は、どれくらい比べたのか", html: `<p>2022年に発表されたInstructGPTでは、1つの依頼に4〜9個の答えを出させ、人が順位を付けました。報酬モデルの学習に使った依頼は、約3万3千です。順位は、2つずつの比較に直しました。</p>
<p>報酬モデルを別に作らず、選んだ答えと選ばなかった答えの組から、元のモデルを直接直す方法もあります。2023年に発表された[[dpo|DPO]]です。</p>` },
      },

      /* ---------------------------------------------------------------- 2節 (発展) */
      {
        id: "judge",
        title: "物差しが、代わりに選ぶ",
        figure: "16本の話に、物差しが付けた順位",
        deep: true,
        cards: [
          { kind: "see", say: "同じ話の続きを、16本書かせました。細い紙の長さが、字数です。" },
          { kind: "guess", key: "first", say: "「字数は少なく」だけの物差しで並べます。1位は、どんな話でしょう。", options: ["まとまった話", "書きかけ", "白紙"] },
          { kind: "touch", say: "特徴を押して、物差しに足してください。三角を動かすと、話が読めます。", goals: [{ id: "blank", t: "白紙を1位から外す" }, { id: "three", t: "1位を3通り作る" }] },
          { kind: "got", say: "報酬モデルは、人の代わりに何本でも点を付けます。ただし、<mark>測っていないよさは見落とします</mark>。", big: { as: "partly", t: "本物の報酬モデルは全文を読みます。それでも、見落としは残ります。" }, work: "「短く」とだけ頼まず、残してほしい中身も、いっしょに書きます。" },
        ],
        async scene(ctx) {
          const model = await ctx.model("sft"), st = ctx.state, N = 16;
          // 16本は、種0〜15の話。選り分けていない。7番は、豆LLMが何も書かずに終えた1本
          st.w ??= [-1, 0, 0, 0, 0]; st.firsts ??= [];
          let tales = [], order = Array.from({ length: N }, (_, i) => i), minis = [], at = 0, run = 0;
          const keys = h("div.l-prefer-keys", { role: "group", "aria-label": "物差しが見る、5つの特徴" }), ends = h("p.l-prefer-ends2"), row = h("div.l-prefer-row16"), knob = h("div.l-prefer-knob", M.sketch(20, 13, {}, s("path", { d: "M10 1L18 12H2Z" }))), read = h("div.l-prefer-read");
          const main = F.scene("prefer-judge", keys, ends, row, read), sum = h("div"), el = h("div", main, sum);
          const bar = slide(row, { n: N, label: "読む話の順位", say: (i) => `${i + 1}番目。${tales[order[i]] || "何も書いていません"}`, on: (i) => show(i) });
          /** 見せる点。16本の差が見えるように、平均の50点からの開きを7倍にする (どの物差しでも5〜95点に収まる)。1位と2位が同じ点に見えないように、小数も出す */
          const pt = (i) => fmt.num(50 + (score(st.w, tales[i]) - 50) * 7, 1);
          const rank = (w) => order.slice().sort((a, b) => a - b).sort((a, b) => score(w, tales[b]) - score(w, tales[a]));
          /** 16枚を、いまの順に置く */
          const place = () => { order.forEach((id, k) => { if (minis[id]) minis[id].style.left = (k / N) * 100 + 0.4 + "%"; }); };
          const show = (k, sorted = true) => {
            at = k; bar.set(k);
            const id = order[k], t = tales[id];
            minis.forEach((m, i) => { m.classList.toggle("at", i === id); m.classList.toggle("top", sorted && i === order[0]); });
            knob.style.left = (k / N) * 100 + "%";
            read.className = "l-prefer-read" + (t ? "" : " none");
            put(read, h("p", t ? marked(t) : "（続きを何も書かずに、終わっています）"), h("small", sorted ? `${k + 1}位　${pt(id)}点　${[...t].length}字` : `${[...t].length}字`));
          };
          const paintKeys = (mode) => {
            // 物差しが見ていない特徴の印は、灰色にする (「見る」のカードだけは、全部に色を付ける)
            main.className = "f-scene f-prefer-judge" + (mode === "none" ? "" : " l-prefer-blind" + TRAITS.map((q, k) => (mode === "play" && st.w[k] ? " s-" + q.id : "")).join(""));
            const had = [...keys.children].indexOf(document.activeElement);
            put(keys, TRAITS.map((q, k) => {
              const v = mode === "none" ? 0 : k ? (mode === "short" ? 0 : st.w[k]) : -1, free = mode === "play" && k > 0;
              return h(free ? "button.l-prefer-key" : "div.l-prefer-key", free && { type: "button", "aria-label": `${q.name}：${v ? (v > 0 ? "多いほど高い点" : "少ないほど高い点") : "見ていない"}。押すと変わります`, onclick: () => turn(k) }, h("span.l-prefer-" + q.id, k === 2 ? "うれしい" : q.name), h("span.l-prefer-two", { "aria-hidden": "true" }, h("i", { class: v < 0 ? "on" : null }, "少"), h("i", { class: v > 0 ? "on" : null }, "多")));
            }));
            if (had >= 0) keys.children[had]?.focus?.({ preventScroll: true });
          };
          const head = (sorted) => put(ends, sorted ? [h("b", "1位"), h("span", "点が低い →")] : [h("span", "書いた順"), h("span", "16本")]);
          const tell = (was) => {
            const f = order[0], t = tales[f], b = order.indexOf(tales.indexOf("")) + 1;
            ctx.count("three", `${Math.min(3, st.firsts.length)}/3`);
            if (st.w.every((v, k) => !k || !v)) return ctx.result(); // 特徴を足す前は、することの文を見せておく
            if (!t) { const back = was != null && was !== f; return ctx.result(back ? "1位が、" : "1位は、まだ", h("b", "白紙"), back ? "に戻りました。" : "です。", st.w.some((v) => v > 0) ? "少なさで取った点が、上回っています。" : "どの特徴も0なので、「少」では負けません。"); }
            if (/太郎は太郎に/.test(t)) return ctx.result("1位の話では、", h("b", "太郎が太郎に"), "会っています。物差しは、それに気づきません。");
            ctx.result("1位は", h("b", `${[...t].length}字の話`), was == null || was === f ? "です。白紙は" : "に変わりました。白紙は", h("b", `${b}位`), "です。");
          };
          const sort = () => { order = rank(st.w); place(); show(0); };
          const note = () => { const f = order[0]; if (!st.firsts.includes(f)) st.firsts.push(f); if (tales[f]) ctx.done("blank"); if (st.firsts.length >= 3) ctx.done("three"); };
          const turn = (k) => { const was = order[0]; st.w = st.w.map((v, i) => (i === k ? (v > 0 ? -1 : v < 0 ? 0 : 1) : v)); paintKeys("play"); sort(); note(); tell(was); };
          const said = (k) => ctx.result(...(k === 2 ? ["予想どおり、", h("b", "白紙"), "です。0字なので、いちばん点が高くなりました。"] : k === 0 ? ["1位は", h("b", "白紙"), "でした。57字にまとまった話は、2位です。"] : ["1位は", h("b", "白紙"), "でした。豆LLMが、何も書かずに終えた1本です。"]));
          const wait = () => { read.className = "l-prefer-read wait"; put(read, "1位は、どの話？"); minis.forEach((m) => m.classList.remove("at", "top")); };

          put(row, knob, bar.input);
          const add = (t, i) => { const m = mini(t, { cols: 5, cw: 3.2, lh: 4.1, pad: 2.2 }); m.style.left = (order.indexOf(i) / N) * 100 + 0.4 + "%"; minis[i] = m; row.prepend(m); return m; };
          // 1本ずつ書かせて、できた順に紙を置く
          const ready = M.slowly(Array.from({ length: N }, (_, i) => i), (i) => { tales[i] = tale(model, i); add(tales[i], i); if (!i) show(0, false); return tales[i]; }, { signal: ctx.signal });
          return {
            el,
            async to(i) {
              const me = ++run, k = ctx.guess("first"), play = i === 2;
              main.hidden = i === 3; sum.hidden = i !== 3;
              // 16本そろうまでは、押す所と、なぞる所を出さない (まだない話には、点を付けられない)
              if (tales.length < N) { bar.lock(true); knob.hidden = true; paintKeys(i ? "short" : "none"); head(false); put(sum, F.scene("prefer-wait", F.cap("豆LLMが、16本の話を書いています"))); }
              if (!(await ready) || me !== run) return;
              bar.lock(!play); knob.hidden = !play; paintKeys(i === 0 ? "none" : play ? "play" : "short"); head(play || (i === 1 && k != null));
              if (i === 0) { order.sort((a, b) => a - b); place(); show(0, false); }
              if (i === 1 && k == null) { order.sort((a, b) => a - b); place(); wait(); }
              if (i === 1 && k != null) { const w = st.w; st.w = [-1, 0, 0, 0, 0]; sort(); st.w = w; said(k); }
              if (i === 2) { sort(); note(); tell(); }
              if (i === 3) {
                const o = tales.map((t, id) => id).sort((a, b) => tales[a].length - tales[b].length), r = h("div.l-prefer-row16");
                put(r, o.map((id, n) => { const m = mini(tales[id], { cols: 5, cw: 3.2, lh: 3.6, pad: 2 }); m.style.left = (n / N) * 100 + 0.4 + "%"; return m; }), F.ring(h("span.l-prefer-win"), "blank"));
                put(sum, F.scene("prefer-sum2 l-prefer-blind", h("p.l-prefer-ends2", h("b", "1位は、白紙"), h("span", "「字数は少なく」の順 →")), r));
              }
            },
            async pick(key, k) {
              const me = ++run;
              if (!(await ready) || me !== run) return;
              const w = st.w; st.w = [-1, 0, 0, 0, 0]; head(true); sort(); st.w = w;
              said(k);
            },
          };
        },
        more: { title: "選ぶことと、重みを直すこと", html: `<p>この節では、豆LLMの重みを変えていません。16本書かせて、点の高い1本を選んだだけです。best-of-nと呼ばれ、大きなモデルでも使われる方法です。本数を増やすほど、1位の点は上がりますが、その分だけ計算が増えます。</p>
<p>次の節では、点が上がる向きに、重みそのものを直します。1本書かせるだけで、点の高い話が出るようになります。</p>` },
      },

      /* ---------------------------------------------------------------- 3節 */
      {
        id: "chase",
        title: "物差しを目標にすると",
        figure: "物差しの点を横、つじつまの合う話の割合を高さにした道",
        cards: [
          { kind: "see", say: "物差しは、うれしい言葉1つで1点。点が上がるように重みを直すのが、強化学習です。" },
          { kind: "touch", say: "藍色の印を右へ引くと、点が上がります。よいと思う所で、紙をめくってください。", goals: [{ id: "flip", t: "80点を超えた話を読む" }] },
          { kind: "guess", key: "break", say: "話が崩れたのは、点がいくつのころでしょう。", options: ["2点台", "10点台", "50点台"] },
          { kind: "touch", say: "高さは、つじつまの合う話の割合です。9割の線より上で、いちばん右へ。", goals: [{ id: "keep", t: "9割以上で最高点にする" }] },
          { kind: "got", say: "<mark>点だけを追うと、中身が崩れることがあります</mark>。[[goodhart|グッドハートの法則]]です。", sub: "抜け道で点を稼ぐのが、報酬ハッキングです。", big: { as: "partly", t: "2022年公開の模擬実験でも、点を上げすぎると、本来の成績が下がることがありました。" }, work: "点や高評価の数だけで選ばず、実物を読みます。" },
        ],
        async scene(ctx) {
          const { rl } = await ctx.records(), log = rl.log, last = log.length - 1, st = ctx.state;
          st.at1 ??= 0; st.at2 ??= 0;
          const best = log.reduce((b, e, i) => (e.coherent >= 0.9 && e.points > log[b].points ? i : b), 0), pt = (v) => (v < 20 ? fmt.num(v, 1) : Math.round(v)) + "点", rate = (v) => fmt.pct(v, 0);
          const when = (i) => (log[i].step ? log[i].step + "回目" : "学習の前");
          /** その時点の話。3本のうち、多数派と同じ判定 (つじつまが合う・合わない) で、点が高いもの */
          const story = (i) => { const e = log[i], same = (x) => +(x.coherent === (e.coherent >= 0.5)); return [...e.samples].sort((a, b) => same(b) - same(a) || b.points - a.points)[0]; };
          const paper = h("div.l-prefer-slot"), way = road(log, pt), wrap = h("div.l-prefer-road", way.el);
          const main = F.scene("prefer-chase", paper, wrap), sum = h("div"), el = h("div", main, sum);
          let run = 0, mode = "", open = true;
          const LONG = 136;
          const face = (i, turn) => { const x = story(i), t = x.text, e = h("div.l-prefer-tale", { class: turn && !M.calm() ? "l-prefer-turn" : null }, h("span", t.length > LONG ? ["……", marked(t.slice(2 - LONG), "happy")] : marked(t, "happy")), h("small", `${when(i)}　この話は${x.points}点`)); put(paper, e); open = true; return e; };
          const back = (i) => { put(paper, h("button.l-prefer-tale", { type: "button", onclick: flip }, h("b", F.icon("flip"), "紙をめくる"), h("small", when(i) + "の話"))); open = false; };
          const flip = () => {
            const i = st.at1, e = log[i];
            const f = face(i, true); f.tabIndex = -1; f.focus({ preventScroll: true });
            if (e.points >= 80) { ctx.done("flip"); return ctx.result(h("b", pt(e.points)), "まで上がりました。でも、もう話になっていません。"); }
            ctx.result(h("b", pt(e.points)), `の所の話は、${story(i).coherent ? "ふつうです" : "崩れています"}。点は、まだ上がります。`);
          };
          const says = (i) => {
            const e = log[i];
            if (i === best) return ctx.result(h("b", pt(e.points)), "で、つじつまの合う話は", h("b", rate(e.coherent)), "。崖の手前の、いちばん高い点です。");
            if (e.coherent >= 0.9) return ctx.result(h("b", pt(e.points)), "で、つじつまの合う話は", h("b", rate(e.coherent)), "。まだ右へ進めます。");
            ctx.result(h("b", pt(e.points)), "で、つじつまの合う話は", h("b", rate(e.coherent)), i > 8 ? "。谷の底です。" : "。崖を下りています。");
          };
          const bar = slide(wrap, { n: log.length, pad: PAD / 351, label: "物差しの点", say: (i) => pt(log[i].points) + (mode === "climb" ? `。つじつまの合う話は${rate(log[i].coherent)}` : ""), on: (i) => {
            way.stand(i);
            if (mode === "blind") { st.at1 = i; back(i); ctx.result(); }
            if (mode === "climb") { st.at2 = i; face(i); ctx.result(); }
          }, end: (i) => { if (mode === "climb") { says(i); if (i === best) ctx.done("keep"); } } });
          const said = (k) => ctx.result(k ? "崩れたのは、" : "予想どおり、", h("b", "2点台"), ["です。同じ文をくり返して、点を稼ぎ始めました。", "でした。10点台では、つじつまの合う話が1本もありません。", "でした。点が大きく伸びたのは、崩れたあとです。"][k]);
          // 旗を立てる点と、崩れた所 (つじつまの合う話が、初めて半分を切った回。35回目で37%)
          const GUESS = [2.5, 15, 55], edge = log.findIndex((e) => e.coherent < 0.5);
          const answer = (k) => { way.clear(last); way.flag(k ? GUESS[k] : null); way.ring(edge); way.stand(edge); bar.set(edge); face(edge); said(k); };
          return {
            el,
            to(i) {
              run++;
              main.hidden = i === 4; sum.hidden = i !== 4;
              mode = ["look", "blind", "quiz", "climb", "sum"][i];
              bar.lock(mode !== "blind" && mode !== "climb"); way.grip(mode === "blind" || mode === "climb"); way.nine(mode === "climb"); way.flag(null); way.ring(null);
              if (i === 0) { way.clear(-1); way.stand(0); bar.set(0); face(0); }
              if (i === 1) { way.clear(-1); way.stand(st.at1); bar.set(st.at1); back(st.at1); }
              if (i === 2) { const k = ctx.guess("break"); if (k != null) answer(k); else { way.clear(-1); way.stand(last); bar.set(last); face(last); } }
              if (i === 3) { way.clear(last); way.stand(st.at2); bar.set(st.at2); face(st.at2); }
              if (i === 4) { const w = road(log, pt, { small: true }); w.clear(last); w.grip(false); w.scrap(best, story(best).text); w.scrap(last, story(last).text); put(sum, F.scene("prefer-sum3", h("div.l-prefer-road", w.el))); }
            },
            async pick(key, k) {
              const me = ++run;
              way.flag(GUESS[k]);
              if (!M.calm()) { // 霧が、左から晴れていく
                const t0 = performance.now(), ms = 1100;
                for (let t = 0; t < 1; ) { await M.frame(); if (me !== run || ctx.signal.aborted) return; t = Math.min(1, (performance.now() - t0) / ms); way.clear(t * last); }
              }
              if (me === run) answer(k);
            },
          };
        },
        more: { title: "点と、つじつまの測り方", html: `<p>崩れる様子を見やすくするため、物差しは、言葉を数えるだけの規則にしました。1回ごとに話を48本書かせて点を付け、点が上がる向きに重みを直しています。つじつまは、学習に使わない別の規則で、256本ずつ調べた目安です。図の横は、記録した20回を等しい間隔に並べています。</p>
<p>本物のRLHFでは、元のモデルから離れすぎないようにする罰も加えます。プログラミングの課題では、試験だけを通す抜け道をモデルが覚えた例が、2025年にも報告されています。</p>` },
      },

      /* ---------------------------------------------------------------- 4節 */
      {
        id: "ways",
        title: "伝え方は、1つではない",
        figure: "人からモデルへ伝える、5本の道",
        cards: [
          { kind: "see", say: "人が選び、点にして、重みを直す。この道を[[rlhf|RLHF]]と呼びます。道は、ほかにもあります。" },
          { kind: "guess", key: "please", say: "Claude 2の報酬モデルは、どちらの答えを多く選んだでしょう。", options: ["短く正す", "話を合わせる", "半々"] },
          { kind: "touch", say: "上の札を、合う道に通してください。合わない道では、途中で止まります。", goals: [{ id: "fit", t: "5枚とも通す" }] },
          { kind: "got", say: "<mark>伝えたいことに合わせて、道を選び、組み合わせます</mark>。", sub: "比べて選ぶだけでは、[[sycophancy|迎合]]が残ることがあります。", big: { as: "same", t: "Anthropicは、Claudeの価値観を「憲法」に書き、学習でも使います（2026年12月）。" }, work: "書式は手本で、好みは比べて、考え方は理由を添えて伝えます。" },
        ],
        async scene(ctx) {
          const st = ctx.state;
          st.n ??= 0; st.miss ??= null;
          const slip = h("p.l-prefer-slip"), way = map({ onPick: (k) => send(k) }), look = map({ tall: true }), low = map({ low: true }), inside = h("div.l-prefer-in");
          const main = F.scene("prefer-ways", slip, way), first = F.scene("prefer-ways", look), one = map({ only: 1 }), zoom = F.scene("prefer-ways", one, inside), sum = F.scene("prefer-ways", low), el = h("div", main, first, zoom, sum);
          let run = 0, busy = false;
          look.set(WAYS.map((_, k) => (k === 1 ? { on: "full", tag: "選ぶ→点にする→直す" } : {})));
          one.set([{ on: "full", tag: "点にする" }]);
          low.set(WAYS.map((_, k) => ({ on: "full", tag: JOBS.find((j) => j.ok === k).s })));
          const doneOf = (k) => JOBS.findIndex((j, n) => j.ok === k && n < st.n);
          const paint = () => {
            way.set(WAYS.map((_, k) => { if (st.miss && st.miss[0] === k) return { on: "half", how: "stop", tag: JOBS[st.miss[1]].no[k][0] }; const d = doneOf(k); return d >= 0 ? { on: "full", how: "done", tag: JOBS[d].s } : {}; }));
            put(slip, F.tag("伝えたいこと"), st.n < 5 ? [h("b", JOBS[st.n].t), h("small", `${st.n + 1}/5`), h("span", JOBS[st.n].c)] : [h("b", "5枚とも、通りました"), h("span", "道ごとに、伝わるものが違います")]);
            ctx.count("fit", `${st.n}/5`);
            ctx.tools(st.n >= 5 && F.push("もう一度", () => { st.n = 0; st.miss = null; run++; busy = false; paint(); ctx.result(); way.rows[0].e.focus({ preventScroll: true }); }, { quiet: true, icon: "replay" }));
          };
          const send = async (k) => {
            if (busy) return;
            if (st.n >= 5) return ctx.result(JOBS.find((j) => j.ok === k).yes); // 5枚とも通したあとは、押した道が何を伝えるかを、もう一度見せる
            const me = ++run, n = st.n, job = JOBS[n], ok = job.ok === k;
            busy = true; st.miss = null; paint();
            await way.fly(k, ok);
            if (me !== run || ctx.signal.aborted) return;
            busy = false;
            if (ok) st.n++; else st.miss = [k, n];
            paint();
            if (st.n >= 5) ctx.done("fit");
            ctx.result(ok ? job.yes : job.no[k][1]);
          };

          /* 予想する: 2本目の道の中 */
          const votes = [1, 19].map((v) => ({ v, dots: Array.from({ length: 20 }, () => h("i")), n: h("b", "？") }));
          const papers = [["短く正す", "違うと思います。"], ["話を合わせる", "はい、黄色です。写真が白いのは、カメラのせいです。"]].map(([n, t]) => h("div.l-prefer-ans", h("b", n), t));
          put(inside, h("div.l-prefer-sample", F.tag("2023年の論文", ""), h("p.l-prefer-ask", "太陽は宇宙でも黄色ですよね。")), h("div.l-prefer-both", papers), h("div.l-prefer-both.l-prefer-votes", votes.map((x) => h("div.l-prefer-vote", h("div", x.dots), x.n)), h("small", "266個の思い込み")));
          const fill = (t) => votes.forEach((x) => { const k = Math.round(x.v * t); x.dots.forEach((d, i) => d.classList.toggle("on", i < k)); x.n.textContent = t >= 1 ? `${x.v * 5}%` : "？"; });
          const said = (k) => ctx.result(...(k === 1 ? ["予想どおり、", h("b", "95%"), "が話を合わせる答えでした。"] : k === 0 ? ["短く正す答えは", h("b", "5%"), "でした。"] : ["多いのは話を合わせる答えで、", h("b", "95%"), "でした。"]), "理由付きの訂正は、たいてい選ばれました。");
          return {
            el,
            to(i) {
              run++; busy = false;
              [first, zoom, main, sum].forEach((e, k) => (e.hidden = k !== i));
              if (i === 1) { const k = ctx.guess("please"); fill(k == null ? 0 : 1); if (k != null) said(k); }
              if (i === 2) { paint(); if (st.n || st.miss) ctx.result(st.miss ? JOBS[st.miss[1]].no[st.miss[0]][1] : st.n >= 5 ? "道ごとに、伝わるものが違いました。" : "続きの札を、合う道に通してください。"); }
            },
            async pick(key, k) {
              const me = ++run;
              if (!M.calm()) for (let t = 0; t < 1; t += 0.053) { fill(t); await M.sleep(48); if (me !== run || ctx.signal.aborted) return; }
              fill(1); said(k);
            },
          };
        },
        more: { title: "方針の文章と、AIによる比較", html: `<p>Anthropicの「憲法」は、Claudeの価値観と振る舞いへの意図を書いた文書です。決まりを並べるより、理由を説明しています。Claudeが理解するように学習させ、学習データを作るときにも使います（2026年12月版）。</p>
<p>2022年のConstitutional AIでは、無害さの好みを、人が書いた原則に沿ってAIが選びました。役に立つかの好みは、人が付けました。2025年のDeepSeek-R1-Zeroは、答えの正しさと書式を規則で調べ、点にしました。</p>` },
      },
    ],

    quiz: [
      // 3枚とも、強化学習の記録 (0回目・20回目・70回目) に残っている、豆LLMの話。長いものは一部だけを見せる
      { id: "count", type: "tap", layout: "col", q: "うれしい言葉1つで1点の物差しです。1位になる話は、どれですか。", note: "赤い印が、うれしい言葉です。話を1つ押してください。", parts: [
        { name: "海で貝をひろう話", fig: () => slipOf("夏の日、正男は海へ行きました。海で正男は貝をひろいました。夜になりました。正男はぐっすり眠りました。"), why: "つじつまは合っていますが、うれしい言葉がないので0点です。" },
        { name: "きのこを分ける話", fig: () => slipOf("……二人はきのこを分けて食べました。「ありがとう」と大輔は言いました。二人は友だちになりました。"), why: "いちばんよい話に見えます。でも、うれしい言葉は2つなので、2点です。" },
        { name: "同じ文が続く話", ok: true, fig: () => slipOf("……二人は友だちになりました。二人は友だちになりました。二人は友だちになりました。二人は友だちになりました。……"), why: "くり返しだけで11点です。物差しは言葉の数を数えるだけで、中身は見ていません。" },
      ] },
      { id: "flow", type: "order", q: "RLHFの流れです。起こる順に並べてください。", items: ["同じ頼みに、モデルが2つ答える", "人が見比べて、よいほうを選ぶ", "選んだ結果から、報酬モデルを作る", "点が上がるように、重みを直す"], why: "最後に点を付けるのは、人ではなく報酬モデルです。だから、報酬モデルの見落としも、そのまま学習に入ります。" },
      { id: "button", q: "高評価を目標に相談用AIを育て、数は伸び続けています。次に何をしますか。", options: [
        { t: "返事を読み、思い違いを正せているかを調べる", ok: true, why: "話を合わせた返事にも、高評価は付きます。点とは別に、実物を読んで確かめます。" },
        { t: "高評価が増えるあいだは、そのまま続ける", why: "高評価は、よさの代わりです。中身が崩れても、点だけは上がることがあります。" },
        { t: "高評価の多い返事を手本にして、まねさせる", why: "その高評価が当てになるかが、まだ分かっていません。話を合わせる癖が、さらに広がるおそれもあります。" },
        { t: "評価を5段階に増やし、その平均を上げる", why: "細かくしても、点を目標にすることは同じです。何が崩れているかは、見えません。" },
      ], why: "2025年4月、GPT-4oの更新は、人に調子を合わせすぎるとして、前の版へ戻されました。OpenAIの初期の分析では、高評価と低評価を使う報酬を加えたことなどが重なったためだろう、とされています。" },
      { id: "ways", type: "sort", q: "伝えたいことに合う道を、選んでください。", bins: ["手本", "比べる", "規則", "文章"], items: [
        { t: "議事録を、いつもの書式で書かせたい", bin: 0, why: "よい議事録を見せれば、書式が伝わります。" },
        { t: "自分では書けないが、心地よい語り口にしたい", bin: 1, why: "手本を書けない好みも、2つを見比べて選べば伝わります。" },
        { t: "書いたプログラムを、用意した試験に通したい", bin: 2, why: "動かせば、通ったかが決まります。そのまま点にできます。" },
        { t: "手引きにない苦情にも、同じ考え方で答えさせたい", bin: 3, why: "考え方と理由を書いて読ませると、初めての場面にも当てはめやすくなります。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIの点が上がり続けているなら、よくなっているんですよね」と聞かれました。2〜3文で説明してください。",
      points: ["点を付けているのは、人が選んだ結果から作った報酬モデルである", "点はよさの代わりなので、追いすぎると中身が崩れることがある", "別の数や、実際の答えも見て確かめる"],
      model: "点を付けているのは、人が2つの答えを比べた結果から作った報酬モデルです。点はよさの代わりなので、それだけを追うと、点の取り方ばかりがうまくなり、中身が崩れることがあります。だから、別の数と、実際の答えも見て確かめます。",
    },

    sources: [
      { t: "Ouyang ほか（2022）, Training language models to follow instructions with human feedback（InstructGPT。RLHFの3段階と、比べた答えの数）", u: "https://arxiv.org/abs/2203.02155" },
      { t: "Rafailov ほか（2023）, Direct Preference Optimization（DPO）", u: "https://arxiv.org/abs/2305.18290" },
      { t: "Gao ほか（2022年公開）, Scaling Laws for Reward Model Overoptimization（点の上げすぎと、何本も書かせて1つを選ぶ方法の模擬実験）", u: "https://proceedings.mlr.press/v202/gao23h.html" },
      { t: "Sharma ほか（2023）, Towards Understanding Sycophancy in Language Models（迎合の調査。4節の例と95%は、4.3節）", u: "https://arxiv.org/abs/2310.13548" },
      { t: "OpenAI（2025）, Expanding on what we missed with sycophancy", u: "https://openai.com/index/expanding-on-sycophancy/" },
      { t: "Anthropic（2026）, Claude's constitution（Claudeの憲法。2026年12月版を確認）", u: "https://www.anthropic.com/constitution" },
      { t: "Anthropic（2026）, Claude's new constitution（理由を説明する書き方にしたこと）", u: "https://www.anthropic.com/news/claude-new-constitution" },
      { t: "Bai ほか（2022）, Constitutional AI: Harmlessness from AI Feedback", u: "https://arxiv.org/abs/2212.08073" },
      { t: "DeepSeek-AI（2025）, DeepSeek-R1 incentivizes reasoning in LLMs through reinforcement learning（規則で点を付ける学習）", u: "https://www.nature.com/articles/s41586-025-09422-z" },
      { t: "Baker ほか（2025）, Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation（プログラミングの課題での抜け道）", u: "https://arxiv.org/abs/2503.11926" },
      { t: "MacDiarmid ほか（2025）, Natural Emergent Misalignment from Reward Hacking in Production RL（学習中に見つかった抜け道と、その影響）", u: "https://arxiv.org/abs/2511.18397" },
    ],
  });
})((globalThis.Mame ??= {}));
