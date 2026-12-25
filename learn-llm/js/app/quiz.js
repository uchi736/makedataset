/* 確認テスト。白い答案用紙に答えを書き、朱で丸つけをする。
   type: choice  1つ選ぶ          options: [{t, ok, why}]
         multi   すべて選ぶ        options: [{t, ok, why}]
         order   順に並べる        items: ["最初", "次", …] (正しい順で書く)
         sort    仕分ける          bins: ["A", "B"], items: [{t, bin: 0, why}]
         number  数を見積もる      answer, tol (許す比), unit
   どの型も why (全体の解説) を持てる。 */
(function (M) {
  "use strict";
  const { h, s, put, ui } = M;

  /** 赤鉛筆の丸と、間違いの印 */
  M.mark = (ok, size = 56) => s("svg", { class: "mark " + (ok ? "ok" : "ng"), viewBox: "0 0 60 60", width: size, height: size, "aria-hidden": "true" },
    s("path", { d: ok ? "M36 7C18 4 6 17 8 33c2 15 18 22 32 16 13-6 17-24 8-35C41 6 28 5 19 11" : "M13 12C22 22 35 36 48 48M47 11C37 21 24 36 12 49" }));
  /** 花丸 */
  M.hanamaru = (size = 120) => {
    const petals = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * Math.PI - 1.6, b = a + 0.785, p = (r, t) => `${(60 + r * Math.cos(t)).toFixed(1)} ${(60 + r * Math.sin(t)).toFixed(1)}`; return `${i ? "" : "M" + p(36, a)}C${p(60, a + 0.02)} ${p(60, b - 0.02)} ${p(36, b)}`; }).join("");
    let d = "M60 60";
    for (let t = 0; t < 13.2; t += 0.35) d += `L${(60 + (2 + t * 2.05) * Math.cos(t)).toFixed(1)} ${(60 + (2 + t * 2.05) * Math.sin(t)).toFixed(1)}`;
    return s("svg", { class: "hanamaru", viewBox: "0 0 120 120", width: size, height: size, role: "img", "aria-label": "花丸" }, s("path", { d }), s("path", { d: petals }));
  };

  const shuffle = (a, r) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /** 1問ぶんの答案。done(正否) を1度だけ呼ぶ */
  M.question = (q, { no, done }) => {
    const r = M.rng([...q.id, no || 0].reduce((a, c) => (Math.imul(a, 31) + String(c).charCodeAt(0)) | 0, Date.now() & 0xffff));
    const verdict = h("div.verdict", { role: "status", "aria-live": "polite" }), num = h("span.q-no", no ? `問${no}` : "問");
    let settled = false, born = performance.now();
    const settle = (ok, detail) => {
      if (settled) return;
      settled = true;
      num.append(M.mark(ok));
      put(verdict, h("p.verdict-head", { class: ok ? "ok" : "ng" }, ok ? "正解" : "不正解"), detail, q.why && h("p", { html: M.rich(q.why) }));
      el.classList.add("settled");
      done(ok);
    };
    let body;
    if (q.type === "multi" || !q.type || q.type === "choice") {
      const many = q.type === "multi", opts = shuffle(q.options, r), picked = new Set();
      const send = many && ui.button("答え合わせ", () => judge(), { disabled: true });
      const btns = opts.map((o, i) => h("button.option", { type: "button", role: many ? "checkbox" : null, "aria-checked": many ? "false" : null, onclick: (e) => {
        if (settled || (e.isTrusted && performance.now() - born < 400)) return;
        if (!many) { picked.add(i); return judge(); }
        picked.has(i) ? picked.delete(i) : picked.add(i);
        btns[i].setAttribute("aria-checked", picked.has(i));
        send.disabled = !picked.size;
      } }, h("span.option-box"), h("span.option-text", { html: M.rich(o.t) })));
      const judge = () => {
        const ok = opts.every((o, i) => !!o.ok === picked.has(i));
        btns.forEach((b, i) => {
          b.disabled = true;
          b.classList.toggle("right", !!opts[i].ok);
          b.classList.toggle("picked", picked.has(i));
          if (opts[i].why && (picked.has(i) || opts[i].ok || many)) b.after(h("p.option-why", { html: M.rich(opts[i].why) }));
        });
        send && send.remove();
        settle(ok);
      };
      body = [many && h("p.note", "当てはまるものをすべて選んでください（1つだけのこともあります）。"), h("div.options", btns), send];
    } else if (q.type === "order") {
      const items = shuffle(q.items.map((t, i) => ({ t, i })), r);
      if (items.every((x, i) => x.i === i)) items.reverse();
      const chosen = [], slots = h("ol.order-out");
      const btns = items.map((x) => h("button.btn.sub", { type: "button", onclick: () => { chosen.push(x); paint(); } }, x.t));
      const undo = ui.button("1つ戻す", () => { chosen.pop(); paint(); }, { kind: "ghost" }), send = ui.button("答え合わせ", () => {
        const ok = chosen.every((x, i) => x.i === i);
        undo.remove(); send.remove(); btns.forEach((b) => (b.disabled = true));
        put(slots, chosen.map((x, i) => h("li", { class: x.i === i ? "right" : "wrong" }, x.t)));
        settle(ok, ok ? null : h("div", h("p", "正しい順番"), h("ol.order-ans", q.items.map((t) => h("li", t)))));
      });
      const paint = () => {
        put(slots, chosen.map((x) => h("li", x.t)));
        btns.forEach((b, i) => (b.hidden = chosen.includes(items[i])));
        undo.disabled = !chosen.length; send.disabled = chosen.length !== items.length;
      };
      paint();
      body = [h("p.note", q.note || "起こる順に押してください。"), slots, h("div.row", btns), h("div.row", send, undo)];
    } else if (q.type === "sort") {
      const items = shuffle(q.items, r), segs = items.map((x) => ui.seg({ label: null, none: true, options: q.bins.map((t, v) => ({ v, t })), onChange: () => { send.disabled = segs.some((g) => g.value == null); } }));
      segs.forEach((g, i) => g.el.querySelector(".seg").setAttribute("aria-label", items[i].t));
      const send = ui.button("答え合わせ", () => {
        const good = items.map((x, i) => segs[i].value === x.bin);
        rows.forEach((row, i) => {
          row.classList.add(good[i] ? "right" : "wrong");
          row.querySelectorAll("button").forEach((b, j) => { b.disabled = true; b.classList.toggle("answer", j === items[i].bin); });
          row.append(h("p.option-why", { html: (good[i] ? "" : `正しくは「${q.bins[items[i].bin]}」。`) + M.rich(items[i].why || "") }));
        });
        send.remove();
        settle(good.every(Boolean), h("p", `${good.filter(Boolean).length} / ${items.length} 個が正解`));
      }, { disabled: true });
      const rows = items.map((x, i) => h("div.sort-row", h("p", { html: M.rich(x.t) }), segs[i].el));
      body = [h("div.sort", rows), send];
    } else if (q.type === "number") {
      const f = h("input", { inputmode: "decimal", autocomplete: "off", "aria-label": "答え", id: "num-" + q.id, onkeydown: (e) => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) send.click(); } });
      const send = ui.button("答え合わせ", () => {
        const v = M.readNumber(f.value, q.unit);
        if (!isFinite(v)) { hint.textContent = "数字で答えてください。「1.5万」のような書き方もできます。"; return f.focus(); }
        hint.remove();
        f.disabled = true; send.remove();
        const tol = q.tol ?? 0;
        settle(Math.abs(v - q.answer) <= Math.abs(q.answer) * tol + 1e-9, h("p", `答え：${M.fmt.num(q.answer, 4)}${q.unit || ""}${tol ? "（近ければ正解です）" : ""}`));
      });
      const hint = h("p.note", { role: "status" });
      body = [h("div.row.number", f, q.unit && h("span", q.unit), send), hint];
    }
    const el = h("section.question", h("div.q-head", num, h("div.q-text", { tabindex: "-1", html: M.rich(q.q) })), body, verdict);
    return el;
  };

  let open = null;
  /** 解いている途中の答案 {title, cards, marks}。なければ null */
  M.openSheet = () => (open?.paper.isConnected && open.marks.length < open.cards.length ? { title: open.title, cards: open.cards, marks: open.marks } : null);

  /** 何問か続けて解く答案用紙。items: [{card, q, from}] / end(正解数) が返す要素を最後に見せる
      marks: 途中から続けるときの、これまでの正誤 */
  M.sheet = ({ title, items, end, onAnswer = () => {}, marks: before = [] }) => {
    const paper = h("div.sheet"), score = h("div.score", { "aria-hidden": "true" }), body = h("div.sheet-body"), marks = [];
    const head = h("div.sheet-head", h("div", h("p.sheet-title", title), h("ol.sheet-dots", items.map(() => h("li")))), score);
    const next = ui.button("次の問題へ", () => (marks.length < items.length ? show(marks.length) : finish()));
    open = { paper, title, cards: items.map((x) => x.card), marks };
    const mark = (i, ok) => { marks.push(ok); head.querySelectorAll("li")[i].className = ok ? "ok" : "ng"; onAnswer(ok, i); };
    const show = (i) => {
      const it = items[i];
      const el = M.question(it.q, { no: i + 1, done: (ok) => {
        mark(i, ok);
        M.store.answer(it.card, ok);
        next.textContent = i + 1 < items.length ? "次の問題へ" : "結果を見る";
        body.append(h("div.sheet-next", next));
        const b = next.getBoundingClientRect();
        if (b.bottom > innerHeight - 80) next.scrollIntoView({ block: "center", behavior: M.calm() ? "auto" : "smooth" });
      } });
      put(body, it.from && h("p.q-from", it.from), el);
      if (paper.isConnected) { paper.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" }); el.querySelector(".q-text").focus({ preventScroll: true }); }
    };
    const finish = () => {
      const n = marks.filter(Boolean).length;
      put(score, h("span", n), h("small", "/" + items.length));
      score.classList.add("on");
      put(body, n === items.length && h("div.praise", M.hanamaru(132), h("p", "よくできました")), h("p.sheet-sum", n === items.length ? "全問正解です。" : `${items.length}問中${n}問が正解でした。間違えた問題は、あす以降の復習に出ます。`), end?.(n));
      paper.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
    };
    paper.append(head, body);
    before.forEach((ok, i) => mark(i, ok));
    show(marks.length);
    return paper;
  };
})((globalThis.Mame ??= {}));
