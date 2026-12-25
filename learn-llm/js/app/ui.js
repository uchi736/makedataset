/* 画面の部品。藍 = 利用者が動かすもの、朱 = モデルが返したもの、という色の役割を守る。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt } = M;
  const ui = (M.ui = {});
  let uid = 0;
  const id = (p) => p + ++uid;

  /* ------------------------------------------------ 押す・選ぶ・動かす */

  ui.button = (label, onclick, { kind = "main", ...rest } = {}) => h("button.btn", { type: "button", class: kind, onclick, ...rest }, label);

  /** つまみ。返り値の set(v) で外から動かせる */
  ui.slider = ({ label, min = 0, max = 1, step = 0.01, value = 0, show = (v) => fmt.num(v), onInput = () => {}, ends }) => {
    const key = id("sl"), out = h("output", { for: key });
    const input = h("input", { type: "range", id: key, min, max, step, value });
    const paint = () => { const v = +input.value; out.textContent = show(v); input.setAttribute("aria-valuetext", show(v)); input.style.setProperty("--at", ((v - min) / (max - min)) * 100 + "%"); return v; };
    input.addEventListener("input", () => onInput(paint()));
    paint();
    const el = h("div.slider", h("div.slider-top", h("label", { for: key }, label), out), input, ends && h("div.slider-ends", h("span", ends[0]), h("span", ends[1])));
    return { el, get value() { return +input.value; }, set(v, fire = false) { input.value = v; paint(); if (fire) onInput(v); } };
  };

  /** いくつかの中から1つ選ぶ。options: [{v, t}] か文字列の並び。none: 真なら、はじめは何も選ばない
      once: 真なら、矢印キーは選ぶ場所だけを動かし、Space か Enter で決める (選んだとたんに丸つけが出る所で使う) */
  ui.seg = ({ label, options, value, none, once, onChange = () => {} }) => {
    const opts = options.map((o) => (typeof o === "object" ? o : { v: o, t: String(o) }));
    let cur = none ? null : value ?? opts[0].v;
    const btns = opts.map((o) => h("button", { type: "button", role: "radio", onclick: () => pick(o.v, true) }, o.t));
    const paint = () => { const at = opts.findIndex((o) => o.v === cur); btns.forEach((b, i) => { b.setAttribute("aria-checked", i === at); b.tabIndex = i === Math.max(0, at) ? 0 : -1; }); };
    const pick = (v, fire) => { const same = v === cur; cur = v; paint(); if (fire && !same) onChange(v); };
    const group = h("div.seg", { role: "radiogroup", "aria-label": label, onkeydown: (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const at = once ? btns.indexOf(document.activeElement) : opts.findIndex((o) => o.v === cur), i = at < 0 ? (d > 0 ? 0 : opts.length - 1) : (at + d + opts.length) % opts.length;
      if (!once) pick(opts[i].v, true);
      btns[i].focus();
    } }, btns);
    paint();
    return { el: h("div.field", label && h("span.field-label", label), group), get value() { return cur; }, set: (v, fire = false) => pick(v, fire) };
  };

  ui.select = ({ label, options, value, onChange = () => {} }) => {
    const key = id("se"), opts = options.map((o) => (typeof o === "object" ? o : { v: o, t: String(o) }));
    const sel = h("select", { id: key, onchange: () => onChange(opts[sel.selectedIndex].v) }, opts.map((o) => h("option", { selected: o.v === value }, o.t)));
    return { el: h("div.field", h("label.field-label", { for: key }, label), h("div.select", sel)), get value() { return opts[sel.selectedIndex].v; }, set(v, fire = false) { sel.selectedIndex = opts.findIndex((o) => o.v === v); if (fire) onChange(v); } };
  };

  ui.text = ({ label, value = "", placeholder = "", rows = 0, onInput = () => {}, max }) => {
    const key = id("tx"), el = h(rows ? "textarea" : "input", { id: key, placeholder, rows: rows || null, maxlength: max, autocomplete: "off", spellcheck: "false", oninput: () => onInput(el.value) });
    el.value = value;
    return { el: h("div.field", h("label.field-label", { for: key }, label), el), input: el, get value() { return el.value; }, set(v, fire = false) { el.value = v; if (fire) onInput(v); } };
  };

  /** 操作の部品を横に並べる (狭ければ折り返す) */
  ui.row = (...kids) => h("div.row", kids.map((k) => (k && k.el) || k));
  /** 数の読み取り: 名前・値・ひとこと */
  ui.stat = (label, value, note) => {
    const v = h("strong", value), n = h("span.stat-note", note || "");
    return { el: h("div.stat", h("span.stat-label", label), v, n), set(x, y) { v.textContent = x; if (y !== undefined) n.textContent = y; } };
  };

  /* ------------------------------------------------ トークンの札 */

  const isMark = (t) => /^〔.*〕$/.test(t);
  /** 押したあとに札が作り直されても、同じ番号の札を選んだままにする (キーボードで使う人のため) */
  const keepFocus = (chip, i, act) => {
    const group = chip.parentElement, box = group?.parentElement, had = document.activeElement === chip;
    act();
    if (had && box?.isConnected && !chip.isConnected) [...box.querySelectorAll(".chips")].find((g) => g.getAttribute("aria-label") === group.getAttribute("aria-label"))?.children[i]?.focus({ preventScroll: true });
  };
  /** 札を並べる。
      weights : 0〜1 の濃さ (朱) / active : 藍の枠を付ける番号 / fresh : 直前にモデルが書いた番号
      onPick(i) を渡すと押せる札になる / sub(i) は札の下の小さな字 */
  ui.chips = (list, { weights, active, fresh, onPick, sub, off, label } = {}) => h("div.chips", { class: sub ? "with-sub" : null, role: onPick ? "group" : null, "aria-label": label }, list.map((t, i) => {
    const w = weights ? Math.max(0, Math.min(1, weights[i] || 0)) : 0, on = Array.isArray(fresh) ? fresh.includes(i) : fresh === i;
    const cls = [isMark(t) && "mark", i === active && "active", on && "fresh", off && off(i) && "off", w > 0.78 && "deep"].filter(Boolean).join(" ");
    const body = [h("span.chip-text", t === "\n" ? "↵" : t === " " ? "␣" : t), sub && h("span.chip-sub", sub(i) ?? "")];
    const style = weights ? { "--w": (w * 100).toFixed(1) + "%" } : null;
    return onPick ? h("button.chip", { type: "button", class: cls, style, "aria-pressed": i === active, onclick: (e) => keepFocus(e.currentTarget, i, () => onPick(i)) }, body) : h("span.chip", { class: cls, style }, body);
  }));

  /* ------------------------------------------------ 吹き出し */

  let tipEl;
  ui.tip = {
    show(x, y, ...kids) {
      tipEl ??= document.body.appendChild(h("div.tip", { role: "status" }));
      put(tipEl, kids);
      tipEl.classList.add("on");
      const r = tipEl.getBoundingClientRect();
      tipEl.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + "px";
      tipEl.style.top = (y - r.height - 12 < 8 ? y + 18 : y - r.height - 12) + "px";
    },
    hide() { tipEl?.classList.remove("on"); },
  };

  /* ------------------------------------------------ 折れ線・散布図 */

  /** 図の中の文字のおよその幅。全角は半角の2倍ほど */
  const textWidth = (t) => [...String(t)].reduce((a, c) => a + (c > "\u2fff" ? 14 : 7.6), 0);
  const niceStep = (span, n) => { const r = span / n, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
  function axis({ min, max, log, ticks }, n) {
    if (ticks) return ticks;
    if (log) { const out = []; for (let e = Math.ceil(Math.log10(min) - 1e-9); e <= Math.log10(max) + 1e-9; e++) out.push(10 ** e); return out; }
    const st = niceStep(max - min || 1, n), out = [];
    for (let v = Math.ceil(min / st - 1e-9) * st; v <= max + st * 1e-6; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v);
    return out;
  }
  /** 図の中の名前の、実際の幅。書体が後から届いたら、測り直して描き直す */
  let pen;
  const drawn = new Set();
  document.fonts?.addEventListener("loadingdone", () => [...drawn].forEach((f) => f()));
  const nameWidth = (t) => { pen ??= document.createElement("canvas").getContext("2d"); pen.font = "600 14px " + getComputedStyle(document.documentElement).getPropertyValue("--head"); return pen.measureText(t).width; };
  /** 点の名前を置く場所。線・点・ほかの文字と、いちばん重ならない所を選ぶ。
      ink: 避ける点の並び [x, y] / rects: 避ける四角 [左, 上, 右, 下] / room: はみ出してはいけない範囲 / beside: 真なら、真横も候補に入れる */
  const seat = (x, y, text, { ink, rects, room, beside }) => {
    const w = nameWidth(text), side = x > (room[0] + room[2]) * 0.72 ? -1 : 1;
    const at = [...(beside ? [[side * 11, 5], [-side * 11, 5]] : []), [side * 9, -8], [-side * 9, -8], [0, -13], [side * 9, 21], [-side * 9, 21], [0, 26]];
    let best = null;
    for (const [dx, dy] of at) {
      const l = dx > 0 ? x + dx : dx < 0 ? x + dx - w : x - w / 2, box = [l - 2, y + dy - 13, l + w + 2, y + dy + 4];
      const hit = (r) => box[0] < r[2] && r[0] < box[2] && box[1] < r[3] && r[1] < box[3];
      const bad = ink.filter(([a, b]) => hit([a - 4, b - 4, a + 4, b + 4])).length + 60 * rects.filter(hit).length + 90 * [box[0] < room[0], box[1] < room[1], box[2] > room[2], box[3] > room[3]].filter(Boolean).length;
      if (!best || bad < best.bad) best = { bad, box, x: x + dx, y: y + dy, anchor: dx > 0 ? "start" : dx < 0 ? "end" : "middle" };
    }
    rects.push(best.box);
    return best;
  };
  ui.seat = seat; ui.nameWidth = nameWidth;
  /** 図。series: [{name, color:"shu"|"ai"|"c3"|"c4"|"muted"|"pencil"|"oudo"|"midori", pts:[[x,y,名前?]], line, dots, dash}]
      refs: [{y または x, label}] 点線の基準 / table: 真なら「数値で見る」を付ける
      pen: 真なら、図解ノートの見た目 (fig.line が使う) / ends: 真なら、線の名前を右端に書く / gap: [0, 1] なら、2本のあいだを斜線で塗る / now: 藍の縦線を立てる横軸の値
      onPick(点) を渡すと、点を押して選べる。update(変える項目) で描き直す */
  ui.chart = (opt) => {
    let o = { height: 240, series: [], refs: [], x: {}, y: {}, ...opt }, cross = null;
    const box = h("div.chart-box"), legend = h("div.legend"), table = h("details.chart-table", { hidden: !o.table }, h("summary", "数値で見る"), h("div.scroll"));
    const el = h("figure.chart", { class: o.pen ? "pen" : null }, o.title && h("figcaption", o.title), legend, box, table);
    const xf = (v) => (o.x.show || fmt.num)(v), yf = (v) => (o.y.show || fmt.num)(v);
    const draw = () => {
      const W = box.clientWidth;
      if (!W) return void drawn.delete(draw);
      drawn.add(draw);
      const all = o.series.flatMap((q) => q.pts), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
      const X = { min: o.x.min ?? Math.min(...xs, ...o.refs.filter((r) => r.x != null).map((r) => r.x)), max: o.x.max ?? Math.max(...xs), log: o.x.log, ticks: o.x.ticks };
      const Y = { min: o.y.min ?? (o.y.log ? Math.min(...ys) : Math.min(0, ...ys)), max: o.y.max ?? Math.max(...ys, ...o.refs.filter((r) => r.y != null).map((r) => r.y)), log: o.y.log, ticks: o.y.ticks };
      if (!isFinite(X.min) || !isFinite(X.max)) { X.min = 0; X.max = 1; }
      if (!isFinite(Y.min) || !isFinite(Y.max) || Y.min === Y.max) { Y.min = isFinite(Y.min) ? Math.min(Y.min, 0) : 0; Y.max = isFinite(Y.max) && Y.max > Y.min ? Y.max : Y.min + 1; }
      const yt = axis(Y, 4), L = Math.max(0, ...yt.map((v) => textWidth(yf(v)))) + 12, ends = o.ends && o.series.length > 1, R = ends ? Math.min(W * 0.34, Math.max(...o.series.map((q) => nameWidth(q.name || ""))) + 12) : 14, T = o.y.label ? 26 : 12, B = o.x.label ? 46 : 28, H = o.height;
      const mapper = (a, lo, hi) => { const f = a.log ? Math.log10 : (v) => v, p = f(a.min), q = f(a.max) - p || 1; return (v) => lo + ((f(a.log ? Math.max(v, a.min / 10) : v) - p) / q) * (hi - lo); };
      const px = mapper(X, L, W - R), py = mapper(Y, H - B, T);
      const g = s("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": o.alt || o.title || "図" });
      const once = (list) => list.map((t, i) => (i === list.length - 1 || (t !== list[list.length - 1] && list.indexOf(t) === i) ? t : "")); // 同じ文字の目盛りは1つだけ書く
      const yn = once(yt.map(yf));
      yt.forEach((v, i) => g.append(s("line.grid", { x1: L, x2: W - R, y1: py(v), y2: py(v) }), s("text.tick", { x: L - 8, y: py(v) + 4, "text-anchor": "end" }, yn[i])));
      // 横軸の目盛り。重なるときは途中を省き、右端は必ず残す
      const xv = axis(X, Math.max(2, Math.floor(W / 110))), xn = once(xv.map(xf));
      const xt = xv.map((v, i) => { const t = xn[i], w = textWidth(t) + 10; return { t, w, c: Math.max(L, Math.min(W - R - w / 2 + 8, px(v))) }; }).filter((k) => k.t), end = xt[xt.length - 1];
      let edge = -1e9;
      for (const k of xt) {
        if (k.c - k.w / 2 < edge || (k !== end && k.c + k.w / 2 > end.c - end.w / 2)) continue;
        edge = k.c + k.w / 2;
        g.append(s("text.tick", { x: k.c, y: H - B + 18, "text-anchor": "middle" }, k.t));
      }
      g.append(s("line.base", { x1: L, x2: W - R, y1: H - B, y2: H - B }));
      if (o.y.label) g.append(s("text.axis", { x: 0, y: 14 }, o.y.label));
      if (o.x.label) g.append(s("text.axis", { x: W - (ends ? 2 : R), y: H - 6, "text-anchor": "end" }, o.x.label));
      if (o.gap) { // 2本の線のすきまを、鉛筆の斜線で塗る (差を見せる)
        const [a, b] = o.gap.map((i) => o.series[i]?.pts.map((p) => [px(p[0]), py(p[1])]) || []), id = "gap" + ++uid;
        if (a.length > 1 && b.length > 1) g.append(s("clipPath", { id }, s("polygon", { points: [...a, ...b.slice().reverse()].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ") })), s("path.gap", { d: M.pen("gap").hatch(L, T, W - R - L, H - B - T, 7), "clip-path": `url(#${id})` }));
      }
      const busy = { ink: [], rects: o.y.label ? [[0, 0, nameWidth(o.y.label) * 1.04, 19]] : [], room: [L, 0, W + 4, H - B] };
      for (const r of o.refs) {
        const v = r.x != null ? { x1: px(r.x), x2: px(r.x), y1: T, y2: H - B } : { x1: L, x2: W - R, y1: py(r.y), y2: py(r.y) };
        const right = r.x != null && px(r.x) > W * 0.6;
        const t = r.x != null ? { x: px(r.x) + (right ? -6 : 6), y: T + 10, "text-anchor": right ? "end" : "start" } : { x: W - R, y: py(r.y) - 6, "text-anchor": "end" }, w = nameWidth(r.label || ""), l = t["text-anchor"] === "end" ? t.x - w : t.x;
        g.append(s("line.ref", v), s("text.ref-label", t, r.label));
        busy.rects.push([l, t.y - 13, l + w, t.y + 4]);
      }
      const named = [];
      for (const q of o.series) {
        const c = "var(--" + (q.color || "shu") + ")", pts = q.pts.map((p) => [px(p[0]), py(p[1])]);
        if (q.line !== false && pts.length > 1) g.append(s("path.line", { class: q.dash ? "dash" : null, d: "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L"), stroke: c }));
        const dots = q.dots ?? (q.line === false || pts.length <= 12);
        pts.forEach((p, i) => {
          if (dots) g.append(s("circle.dot", { cx: p[0], cy: p[1], r: q.pick === i ? 7 : 4.5, fill: c }));
          if (dots) busy.ink.push(p);
          const to = q.line !== false && pts[i + 1], n = to ? Math.min(60, Math.ceil(Math.hypot(to[0] - p[0], to[1] - p[1]) / 5)) : 0;
          for (let k = 1; k < n; k++) busy.ink.push([p[0] + ((to[0] - p[0]) * k) / n, p[1] + ((to[1] - p[1]) * k) / n]);
          if (q.pts[i][2] && q.labels !== false) named.push([p[0], p[1], q.pts[i][2]]);
        });
      }
      if (ends) { // 線の名前は右端に。近い線どうしは、重ならないように上下へずらす
        const at = o.series.filter((q) => q.pts.length).map((q) => ({ q, x: px(q.pts[q.pts.length - 1][0]), y: py(q.pts[q.pts.length - 1][1]) })).sort((a, b) => a.y - b.y);
        for (let i = 1; i < at.length; i++) at[i].y = Math.max(at[i].y, at[i - 1].y + 18);
        for (let i = at.length - 1, low = H - B + 2; i >= 0; i--) { at[i].y = Math.min(at[i].y, low); low = at[i].y - 18; }
        for (const { q, x, y } of at) { g.append(s("text.end-label", { x: Math.min(x + 8, W - R + 8), y: y + 5 }, q.name)); busy.rects.push([W - R, y - 10, W, y + 8]); }
      }
      if (o.now != null) g.append(s("line.now", { x1: px(o.now), x2: px(o.now), y1: T, y2: H - B }));
      for (const [x, y, t] of named) { const a = seat(x, y, t, busy); g.append(s("text.dot-label", { x: a.x, y: a.y, "text-anchor": a.anchor }, t)); }
      cross = s("line.cross", { y1: T, y2: H - B, visibility: "hidden" });
      g.append(cross);
      const near = (e) => {
        const b = g.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
        let best = null;
        for (const q of o.series) q.pts.forEach((p, i) => { const dx = px(p[0]) - mx, dy = o.free ? py(p[1]) - my : 0, k = dx * dx + dy * dy; if (!best || k < best.k) best = { k, x: p[0], p, i, q }; });
        return best && { ...best, b };
      };
      const move = (e) => {
        const n = near(e);
        if (!n) return;
        const cx = px(n.x);
        cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.setAttribute("visibility", o.free ? "hidden" : "visible");
        const rows = o.free ? [[n.q, n.p]] : o.series.map((q) => [q, q.pts.reduce((a, p) => (Math.abs(px(p[0]) - cx) < Math.abs(px(a[0]) - cx) ? p : a), q.pts[0] || [NaN, NaN])]).filter(([, p]) => p && Math.abs(px(p[0]) - cx) < 14);
        ui.tip.show(n.b.left + cx, n.b.top + py(n.p[1]), h("div.tip-x", (o.x.name || o.x.label || "") + " " + xf(n.x)), rows.map(([q, p]) => h("div.tip-row", h("i", { style: { background: `var(--${q.color || "shu"})` } }), h("b", yf(p[1])), " ", p[2] || q.name || "")));
      };
      g.addEventListener("pointermove", move);
      g.addEventListener("pointerdown", (e) => { move(e); const n = near(e); if (n && o.onPick) o.onPick(n.p, n.i, n.q); });
      g.addEventListener("pointerleave", () => { cross.setAttribute("visibility", "hidden"); ui.tip.hide(); });
      put(box, g);
      put(legend, o.series.length > 1 && o.legend !== false && !ends ? o.series.map((q) => h("span", h("i", { style: { background: `var(--${q.color || "shu"})` } }), q.name)) : []);
      if (o.table) {
        const xsAll = [...new Set(o.series.flatMap((q) => q.pts.map((p) => p[0])))].sort((a, b) => a - b), step = Math.ceil(xsAll.length / 24), some = xsAll.filter((_, i) => i % step === 0 || i === xsAll.length - 1);
        put(table.lastChild, ui.table([o.x.label || "横軸", ...o.series.map((q) => q.name || o.y.label || "値")], some.map((x) => [xf(x), ...o.series.map((q) => { const p = q.pts.find((v) => v[0] === x); return p ? yf(p[1]) : ""; })])));
      }
    };
    const ro = new ResizeObserver(draw);
    ro.observe(box);
    return { el, update(next) { o = { ...o, ...next }; draw(); } };
  };

  ui.table = (head, rows) => h("table", h("thead", h("tr", head.map((c) => h("th", c)))), h("tbody", rows.map((r) => h("tr", r.map((c, i) => h(i ? "td" : "th", c))))));

  /** 読み込み中の表示を出しながら待つ */
  ui.wait = async (root, promise, text = "モデルを読み込んでいます") => {
    const n = h("p.loading", { role: "status" }, text);
    root.append(n);
    try { return await promise; } finally { n.remove(); }
  };
})((globalThis.Mame ??= {}));
