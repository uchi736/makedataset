/* 語の説明: 本文の点線を押すと出る小さな紙と、用語集の画面。 */
(function (M) {
  "use strict";
  const { h, put } = M;
  const terms = () => M.load("lessons/terms.js").then(() => M.terms);
  const chapter = (id) => (M.no(id) ? { no: M.no(id), ...M.meta(id) } : null);
  const more = (all, x, onPick) => {
    const c = chapter(x.l), see = (x.see || []).filter((k) => all[k]);
    return [see.length > 0 && h("p.see", "関連：", see.map((k, i) => h("span.see-one", h("button.term", { type: "button", onclick: (e) => { e.stopPropagation(); onPick(k); } }, all[k].t), i < see.length - 1 ? "、" : ""))), c && h("p.see.see-ch", h("a", { href: "#l-" + c.id }, `${c.no}章 ${c.title}`))];
  };

  /* ------------------------------------------------ 小さな紙 */
  let pop, from;
  M.closePop = (back) => { if (!pop) return; pop.remove(); pop = null; if (back) from?.focus({ preventScroll: true }); };
  async function open(btn, key) {
    let all;
    try { all = await terms(); } catch { all = { [key]: { t: btn.textContent, en: "", d: "説明を読み込めませんでした。もう一度押してください。" } }; }
    if (!btn.isConnected) return; // 待つ間に別の画面へ移った
    const x = all[key];
    if (!x) { console.warn("用語集にない語", key); return; }
    M.closePop();
    from = btn;
    pop = h("div.pop", { role: "dialog", "aria-label": x.t, tabindex: "-1" }, h("button.close", { type: "button", "aria-label": "閉じる", onclick: () => M.closePop(true) }), h("h2", x.t), h("p.en", x.en), h("p", x.d), more(all, x, (k) => open(btn, k)));
    document.body.append(pop);
    const b = btn.getBoundingClientRect(), r = pop.getBoundingClientRect(), W = document.documentElement.clientWidth;
    pop.style.left = Math.max(12, Math.min(W - r.width - 12, b.left - 16)) + scrollX + "px";
    pop.style.top = (b.bottom + 10 + r.height > innerHeight - 70 && b.top - r.height - 10 > 60 ? b.top - r.height - 10 : b.bottom + 10) + scrollY + "px";
    pop.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("[data-term]");
    if (t) { e.preventDefault(); if (pop && from === t) M.closePop(); else open(t, t.dataset.term); } else if (pop && !pop.contains(e.target)) M.closePop();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") M.closePop(true); });

  /* ------------------------------------------------ 用語集の画面 */
  M.pages.words = async (key) => {
    const all = await terms(), list = h("div.words-all"), count = h("p.note", { role: "status" });
    const rows = Object.entries(all).map(([k, x]) => {
      const c = chapter(x.l), row = h("div", { id: "w-" + k }, h("dt", x.t.split(/(?=（)/).map((t) => h("span.phrase", t)), h("small", x.en)), h("dd", h("p", x.d), more(all, x, go)));
      return { k, x, row, part: c ? c.part : 0, hay: [x.t, x.en, x.d, k, ...(x.as || [])].join(" ").toLowerCase().normalize("NFKC") };
    });
    let part = -1;
    const q = M.ui.text({ label: "言葉を探す", placeholder: "例：温度、token", onInput: () => paint() });
    const pick = M.ui.seg({ label: "範囲", options: [{ v: -1, t: "すべて" }, ...M.course.map((p, i) => ({ v: i, t: p.title }))], value: -1, onChange: (v) => { part = v; paint(); } });
    function paint() {
      const w = q.value.trim().toLowerCase().normalize("NFKC"), hit = rows.filter((r) => (part < 0 || r.part === part) && (!w || r.hay.includes(w)));
      // 見出しが一致する語を先に
      if (w) hit.sort((a, b) => b.x.t.toLowerCase().includes(w) - a.x.t.toLowerCase().includes(w));
      // 探しているときは1列に。そうでなければ、章ごとに、章の絵を付けてまとめる
      put(list, w ? h("dl.words", hit.map((r) => r.row)) : M.flat.map((l) => [l, hit.filter((r) => r.x.l === l.id)]).filter(([, g]) => g.length).map(([l, g]) =>
        h("section.words-ch", h("a.words-head", { href: "#l-" + l.id }, M.thumb(l.id), h("h2", h("b", M.no(l.id)), h("span", l.title))), h("dl.words", g.map((r) => r.row)))));
      count.textContent = hit.length ? `${hit.length}語` : "見つかりませんでした。別の言葉で試してください。";
    }
    function go(k) {
      part = -1; pick.set(-1); q.set(""); paint();
      const el = document.getElementById("w-" + k) || rows.find((r) => r.k === k).row;
      rows.forEach((r) => r.row.classList.toggle("here", r.k === k));
      el.scrollIntoView({ block: "center", behavior: M.calm() ? "auto" : "smooth" });
    }
    paint();
    if (key && all[key]) setTimeout(() => go(key), 60);
    return M.frameOf("words", "用語集", "点線が付いた言葉の説明です。", M.ui.row(q, pick), count, list);
  };
})((globalThis.Mame ??= {}));
