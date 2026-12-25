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

  ui.toggle = ({ label, value = false, onChange = () => {} }) => {
    const box = h("input", { type: "checkbox", role: "switch", checked: value, onchange: () => onChange(box.checked) });
    return { el: h("label.toggle", box, h("span.knob"), h("span", label)), get value() { return box.checked; }, set(v, fire = false) { box.checked = v; if (fire) onChange(v); } };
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
  ui.group = (title, ...kids) => h("div.group", title && h("h4", title), kids.map((k) => (k && k.el) || k));
  ui.note = (...t) => h("p.note", t);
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

  /* ------------------------------------------------ 確率の棒 */

  /** 棒の並び。update(rows) で差し替えると、同じ名前の棒は長さだけが動く。
      rows: [{label, value, note, hot, ghost, onClick}] ghost は比べる相手の値 (細い印) */
  ui.bars = ({ rows = [], max = 1, show = (v) => fmt.pct(v), color = "shu", label, empty } = {}) => {
    const el = h("div.bars", { class: color, role: "list", "aria-label": label }), live = new Map();
    let top = max;
    const make = (r) => {
      const name = h("span.bar-name", h("span", r.label)), fill = h("i"), ghost = h("b", { hidden: true }), val = h("span.bar-val"), note = h("span.bar-note");
      const row = h(r.onClick ? "button.bar" : "div.bar", { type: r.onClick ? "button" : null, role: r.onClick ? null : "listitem", onclick: () => row.data.onClick?.(row.data) }, name, h("span.bar-track", fill, ghost), val, note);
      row.set = (x) => {
        row.data = x;
        fill.style.width = Math.min(100, (x.value / top) * 100) + "%";
        ghost.hidden = x.ghost == null || x.ghost / top < 0.004; // 0に重なる印は、かえって読みにくい
        if (x.ghost != null) ghost.style.left = Math.min(100, (x.ghost / top) * 100) + "%";
        val.textContent = show(x.value);
        note.textContent = x.note || "";
        note.hidden = !x.note;
        row.classList.toggle("hot", !!x.hot);
        row.classList.toggle("dim", !!x.dim);
        if (x.onClick) row.setAttribute("aria-label", `${x.label} ${show(x.value)}`);
      };
      return row;
    };
    const update = (next, o = {}) => {
      if (o.max) top = o.max;
      const seen = new Set(), order = next.map((r) => {
        const k = (r.onClick ? "b:" : "d:") + (r.key ?? r.label);
        seen.add(k);
        if (!live.has(k)) live.set(k, make(r));
        live.get(k).set(r);
        return live.get(k);
      });
      for (const [k, v] of live) if (!seen.has(k)) { v.remove(); live.delete(k); }
      const had = document.activeElement;
      order.forEach((r, i) => { if (el.children[i] !== r) el.insertBefore(r, el.children[i] || null); });
      if (had && had !== document.activeElement && el.contains(had)) had.focus({ preventScroll: true });
      if (!next.length && empty) put(el, h("p.note", empty)); else el.querySelector(":scope > .note")?.remove();
    };
    update(rows);
    return { el, update };
  };

  /** 次のトークンの確率を棒で見せる。よく使うので専用に用意する */
  ui.nextBars = ({ tok, n = 8, onPick, label = "次に来るトークンの確率" } = {}) => {
    const b = ui.bars({ label });
    return { el: b.el, update(probs, o = {}) {
      b.update(M.top(probs, o.n || n).map(({ id: i, p }) => ({ key: i, label: tok.vocab[i], value: p, ghost: o.ghost ? o.ghost[i] : null, hot: o.hot === i, dim: o.dim && o.dim(i), onClick: onPick ? () => onPick(i, p) : null })), { max: o.max || Math.max(0.5, ...Array.from(probs)) });
    } };
  };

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

  /* ------------------------------------------------ 濃淡の図 */

  const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).join(" ");
  /** 数の並びを1マスずつ塗る。cells: rows×cols の Float32Array か (r,c)=>値。
      signed: 正を朱、負を藍で塗り分ける。onPick(r,c) で押せる。tip(r,c) は吹き出しの中身 */
  ui.heat = ({ rows, cols, get, max = 1, signed = false, cell, height, onPick, tip, label, tri = false }) => {
    const cv = h("canvas", { role: "img", "aria-label": label || "濃淡の図" }), el = h("div.heat", { class: onPick ? "pickable" : null }, cv);
    let spec = { rows, cols, get, max }, sel = null;
    const draw = () => {
      const W = el.clientWidth;
      if (!W) return;
      const { rows: R, cols: C } = spec, w = cell || W / C, k = height ? height / R : cell || w, dpr = Math.min(3, devicePixelRatio || 1);
      cv.width = Math.round(w * C * dpr); cv.height = Math.round(k * R * dpr);
      cv.style.width = w * C + "px"; cv.style.height = k * R + "px";
      const g = cv.getContext("2d"), css = getComputedStyle(el), pos = rgb(css.color), neg = rgb(css.outlineColor), base = css.textDecorationColor;
      g.scale(dpr, dpr);
      const gap = Math.min(w, k) > 7 ? 1 : 0;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (tri && c > r) continue;
        const v = spec.get(r, c), a = Math.min(1, Math.abs(v) / spec.max);
        g.fillStyle = base; g.fillRect(c * w, r * k, w - gap, k - gap);
        g.fillStyle = `rgb(${signed && v < 0 ? neg : pos} / ${a})`; g.fillRect(c * w, r * k, w - gap, k - gap);
        if (sel && sel[0] === r && (sel[1] === c || sel[1] == null)) { g.strokeStyle = `rgb(${neg})`; g.lineWidth = 2; g.strokeRect(c * w + 1, r * k + 1, w - 2 - gap, k - 2 - gap); }
      }
    };
    const at = (e) => { const b = cv.getBoundingClientRect(), c = Math.floor(((e.clientX - b.left) / b.width) * spec.cols), r = Math.floor(((e.clientY - b.top) / b.height) * spec.rows); return r >= 0 && c >= 0 && r < spec.rows && c < spec.cols && !(tri && c > r) ? [r, c] : null; };
    if (tip) { cv.addEventListener("pointermove", (e) => { const p = at(e); p ? ui.tip.show(e.clientX, e.clientY, tip(...p)) : ui.tip.hide(); }); cv.addEventListener("pointerleave", ui.tip.hide); }
    if (onPick) cv.addEventListener("click", (e) => { const p = at(e); if (p) onPick(...p); });
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    themeDraws.add(new WeakRef(draw));
    el._draw = draw;
    return { el, update(next = {}) { spec = { ...spec, ...next }; if ("sel" in next) sel = next.sel; draw(); } };
  };
  // 明暗が切り替わったら、濃淡の図を塗り直す
  const themeDraws = new Set();
  const repaint = () => { for (const r of themeDraws) { const f = r.deref(); f ? f() : themeDraws.delete(r); } };
  new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", repaint);

  /* ------------------------------------------------ 動かし続ける */

  /** 段階の流れ。set(i) でいまの段階を示す (-1 で消す)。loop: 真なら最後から最初へ戻る印を付ける */
  ui.phases = (names, { loop = false, label = "いまの段階" } = {}) => {
    const li = names.map((t) => h("li", h("span", t))), el = h("ol.phases", { class: loop ? "loop" : null, "aria-label": label }, li);
    return { el, set(i) { li.forEach((x, k) => { x.classList.toggle("on", k === i); x.toggleAttribute("aria-current", k === i); }); } };
  };

  /** くり返し実行する「続ける／止める」ボタン。step() が false を返すか、画面から外れると止まる */
  ui.player = ({ start = "続けて動かす", stop = "止める", step, delay = 250, kind = "main", onState = () => {} }) => {
    let on = false, run = 0, last = Promise.resolve();
    const once = (f = step) => (last = last.catch(() => {}).then(f)); // 前の回が終わってから次を始める。止めてすぐ動かしても、2つが重ならない
    const btn = ui.button(start, () => (on ? halt() : go()), { kind });
    const paint = () => { btn.textContent = on ? stop : start; btn.setAttribute("aria-pressed", on); onState(on); };
    const halt = () => { on = false; run++; paint(); };
    const go = async () => {
      const me = ++run;
      on = true; paint();
      try {
        while (on && me === run && btn.isConnected) {
          if ((await once(() => me === run && step())) === false || me !== run) break;
          const d = typeof delay === "function" ? delay() : delay;
          await (d ? M.sleep(d) : M.frame());
        }
      } finally { if (me === run) { on = false; paint(); } }
    };
    return { el: btn, go, halt, once, get on() { return on; } };
  };

  /** 予想してから確かめる。選ぶまで reveal は出ない */
  ui.guess = ({ q, options, reveal, onPick = () => {} }) => {
    const out = h("p.guess-out", { hidden: true, tabindex: "-1" });
    const btns = options.map((o, i) => ui.button(o, () => {
      const had = btns.includes(document.activeElement);
      btns.forEach((b, j) => { b.disabled = true; b.classList.toggle("chosen", j === i); });
      put(out, typeof reveal === "function" ? reveal(i) : reveal || "");
      out.hidden = !out.textContent;
      if (had && !out.hidden) out.focus({ preventScroll: true }); // 押せなくなったボタンから、結果の文へ移す
      onPick(i);
    }, { kind: "sub" }));
    return h("div.guess", h("p.guess-q", h("span.guess-tag", "予想"), q), h("div.row", btns), out);
  };

  /** 内訳を1本の積み上げ棒と一覧で見せる。parts: [{label, value, color}] (color を省くと c1〜c4 の順。5つ目からは muted)
      max: 右端の値 (省くと、合計と基準の大きいほう) / refs: [{value, label}] 基準の縦線 / share: 偽なら割合を出さない */
  ui.parts = ({ parts = [], max, refs = [], show = (v) => fmt.num(v), share = true, label = "内訳" } = {}) => {
    const bar = h("div.parts-bar", { role: "img" }), list = h("ul.parts-list"), el = h("div.parts", bar, list), live = new Map();
    let o = { parts, max, refs };
    const draw = () => {
      const sum = o.parts.reduce((t, p) => t + p.value, 0) || 1, top = o.max ?? Math.max(sum, ...o.refs.map((r) => r.value));
      const color = (p, i) => `var(--${p.color || ["c1", "c2", "c3", "c4"][i] || "muted"})`;
      for (const [k, v] of live) if (!o.parts.some((p) => p.label === k)) { v.remove(); live.delete(k); }
      o.parts.forEach((p, i) => {
        if (!live.has(p.label)) live.set(p.label, bar.appendChild(h("i")));
        const seg = live.get(p.label);
        seg.style.width = (p.value / top) * 100 + "%"; seg.style.background = color(p, i); seg.hidden = !(p.value > 0);
      });
      bar.querySelectorAll("b").forEach((b) => b.remove());
      for (const r of o.refs) { const at = (r.value / top) * 100; bar.append(h("b", { class: at > 60 ? "right" : null, style: { left: at + "%" } }, h("span", r.label))); }
      el.classList.toggle("has-ref", !!o.refs.length);
      bar.setAttribute("aria-label", `${label}: ` + o.parts.map((p) => `${p.label} ${show(p.value)}`).join("、"));
      put(list, o.parts.map((p, i) => h("li", h("i", { style: { background: color(p, i) } }), h("span", p.label), h("b", show(p.value)), share && h("span.share", fmt.pct(p.value / sum, 0)))));
    };
    draw();
    return { el, update(next) { o = { ...o, ...next }; draw(); } };
  };

  /** 場面ごとに1つ選び、その場で丸つけする。cases: [{t, ok, why, options}]
      ok: 正しい選択肢の番号 (いくつもあれば並び) / why: 理由の文か、選択肢ごとの文の並び
      options: 共通の選択肢 / onDone: すべて正しく選べたときに1度だけ呼ぶ */
  ui.cases = ({ cases, options, onDone = () => {} }) => {
    const right = new Set(), count = h("p.note", { role: "status", hidden: true });
    const paint = () => { count.hidden = cases.length < 2; count.textContent = right.size === cases.length ? "すべて選べました。" : `${cases.length}つのうち${right.size}つに丸が付きました。`; };
    const rows = cases.map((c, i) => {
      const opts = c.options || options, oks = [c.ok].flat(), mark = h("span.case-mark"), why = h("p.case-why", { "aria-live": "polite", hidden: true });
      const pick = ui.seg({ label: c.t, none: true, once: true, options: opts.map((t, v) => ({ v, t })), onChange: (v) => {
        const ok = oks.includes(v), was = right.size;
        put(mark, M.mark(ok, 34));
        why.textContent = (Array.isArray(c.why) ? c.why[v] : c.why) || ""; why.hidden = !why.textContent;
        ok ? right.add(i) : right.delete(i);
        paint();
        if (right.size === cases.length && was < cases.length) onDone();
      } });
      return h("li.case", h("p.case-t", c.t), mark, pick.el.querySelector(".seg"), why);
    });
    return h("div.group", h("ol.cases", rows), count);
  };

  /** 会話の吹き出し。turns: [{who, text, off, note}]
      who: "me"=利用者 (右・藍) / "it"=モデル (左・朱) / "sys"=全体への指示 / "app"=アプリや道具
      off: 真なら薄くする (窓からこぼれた発言など) / name: 出す名前を変える */
  const WHO = { me: "利用者", it: "モデル", sys: "全体への指示", app: "アプリ" };
  ui.talk = ({ turns = [], label = "会話" } = {}) => {
    const el = h("ol.turns", { "aria-label": label });
    const update = (next) => put(el, next.map((t) => h("li", { class: `turn ${t.who}${t.off ? " off" : ""}` }, h("span.turn-who", t.name || WHO[t.who]), h("p", t.text), t.note && h("span.turn-note", t.note))));
    update(turns);
    return { el, update };
  };

  /** 決まった形の書類 (フィールドの名前と値)。道具の依頼や、型を守った出力に使う。
      rows: [{k, v, by}]  by: "it"=モデルが書いた値 (朱) / "me"=利用者が書いた値 (藍) / 省くと、決まりで入る値 */
  ui.fields = ({ title, rows = [] } = {}) => {
    const list = h("dl"), head = h("p.fields-title", title), el = h("div.fields", title && head, list);
    const update = (next, t) => { if (t) head.textContent = t; put(list, next.map((r) => [h("dt", r.k), h("dd", { class: r.by }, h("span", r.v))])); };
    update(rows);
    return { el, update };
  };

  /** 時間のかかる計算の進み具合。set(0〜1, ひとこと)。1 になると消える */
  ui.meter = () => {
    const bar = h("i"), text = h("span"), track = h("span.meter-track", { role: "progressbar", "aria-label": "進み具合", "aria-valuemin": 0, "aria-valuemax": 100 }, bar), el = h("div.meter", { hidden: true }, track, text);
    return { el, set(r, t) { el.hidden = r >= 1; bar.style.width = r * 100 + "%"; track.setAttribute("aria-valuenow", Math.round(r * 100)); if (t != null) text.textContent = t; } };
  };

  /** 読み込み中の表示を出しながら待つ */
  ui.wait = async (root, promise, text = "モデルを読み込んでいます") => {
    const n = h("p.loading", { role: "status" }, text);
    root.append(n);
    try { return await promise; } finally { n.remove(); }
  };
})((globalThis.Mame ??= {}));
