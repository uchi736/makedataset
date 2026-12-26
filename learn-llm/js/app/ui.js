/* 画面の部品。藍 = 利用者が動かすもの、朱 = モデルが返したもの、という色の役割を守る。 */
(function (M) {
  "use strict";
  const { h, fmt } = M;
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

  /** 図の中の名前の、実際の幅 */
  let pen;
  ui.nameWidth = (t) => { pen ??= document.createElement("canvas").getContext("2d"); pen.font = "600 14px " + getComputedStyle(document.documentElement).getPropertyValue("--head"); return pen.measureText(t).width; };

  ui.table = (head, rows) => h("table", h("thead", h("tr", head.map((c) => h("th", c)))), h("tbody", rows.map((r) => h("tr", r.map((c, i) => h(i ? "td" : "th", c))))));

  /** 読み込み中の表示を出しながら待つ */
  ui.wait = async (root, promise, text = "モデルを読み込んでいます") => {
    const n = h("p.loading", { role: "status" }, text);
    root.append(n);
    try { return await promise; } finally { n.remove(); }
  };
})((globalThis.Mame ??= {}));
