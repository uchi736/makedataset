/* 確認テスト。1画面に1問ずつ出し、朱で丸つけをする。丸つけの結果は、いつも画面の下に見える。
   type: choice  1つ選ぶ          options: [{t, ok, why}]
         tap     図の中を押す      parts: [{t 札の字 か fig: (fig) => 要素, name 読み上げの名前, cap 名札, p 確率 (付けると棒になる), ok, why}]
                                  layout: "flow" 矢印でつなぐ / "bars" 確率の棒 / "row" 横に並べる / "col" 縦に並べる。並びは、書いた順のまま
         multi   すべて選ぶ        options: [{t, ok, why}]
         order   順に並べる        items: ["最初", "次", …] (正しい順で書く)
         sort    仕分ける          bins: ["A", "B"], items: [{t, bin: 0, why}]
         number  数を見積もる      answer, tol (許す比), unit
   どの型も why (全体の解説) と、fig: (fig) => 要素 (問題文の下に置く図) を持てる。 */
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
    const verdict = h("div.verdict", { role: "status", "aria-live": "polite", tabindex: "-1" }), num = h("span.q-no", no ? `問${no}` : "問");
    let settled = false, el, born = performance.now();
    const settle = (ok, detail) => {
      if (settled) return;
      settled = true;
      const mine = el.contains(document.activeElement) || document.activeElement === document.body; // 押した選択肢は押せなくなり、「答え合わせ」は消えるので、読み上げと Tab の続きを、丸つけの所へ移す
      put(verdict, h("p.verdict-head", { class: ok ? "ok" : "ng" }, M.mark(ok, 38), ok ? "正解" : "不正解"), detail, q.why && h("p", { html: M.rich(q.why) }));
      el.classList.add("settled");
      done(ok);
      if (mine) verdict.focus({ preventScroll: true });
      reveal();
    };
    /** 正解と自分の答えと、そのわけを、貼り付いた帯の上へ送り出す。1つを選ぶ問いで入りきらないときは、どちらでもない札をたたむ。それでも入りきらないときは、上のほうを見せる */
    const reveal = async () => {
      await M.frame(); // 帯に「次へ」が付いて、高さが決まってから測る
      const foot = el.querySelector(".q-foot"), look = ".right, .picked, .wrong, .option-why";
      if (!el.querySelector(look) || getComputedStyle(foot).position !== "sticky") return;
      const need = () => { const at = [...el.querySelectorAll(look)].map((e) => e.getBoundingClientRect()); return [Math.max(...at.map((b) => b.bottom)) - foot.getBoundingClientRect().top + 12, Math.min(...at.map((b) => b.top)) - (document.querySelector(".deck-top")?.getBoundingClientRect().bottom || 0) - 14]; };
      let [under, room] = need();
      if (under > room && el.querySelector(".option:not([role=checkbox])")) { el.classList.add("brief"); [under, room] = need(); }
      if (under > 0 && room > 0) scrollBy({ top: Math.min(under, room), behavior: M.calm() ? "auto" : "smooth" });
    };
    const tag = (right, mine) => [right && h("span.option-tag.right", "正解"), mine && h("span.option-tag", "あなたの答え")];
    let body;
    if (q.type === "tap") {
      const F = M.fig, face = (p) => (p.fig ? p.fig(F) : F.tk(p.t));
      const judge = (i) => {
        if (settled) return;
        btns.forEach((b, k) => { b.disabled = true; b.classList.toggle("right", !!q.parts[k].ok); b.classList.toggle("picked", k === i); if (q.parts[k].ok || k === i) b.append(h("span.q-part-tags", tag(q.parts[k].ok, k === i))); });
        // 理由は、図の下ではなく丸つけの所に出す。図と理由が、同じ画面に見えるようにするため
        settle(!!q.parts[i].ok, q.parts.map((p, k) => p.why && (k === i || (p.ok && !q.parts[i].ok)) && h("p.tap-why", h("b", (p.name || p.cap || p.t).replace(/。$/, "")), "：", h("span", { html: M.rich(p.why) }))));
      };
      const btns = q.parts.map((p, i) => h("button.q-part", { type: "button", "aria-label": p.name || null, onclick: (e) => { if (!(e.isTrusted && performance.now() - born < 400)) judge(i); } },
        p.p != null ? [F.tk(p.t, "sm"), h("span.f-bar-track", h("i", { style: { width: p.p * 100 + "%" } })), h("span.f-bar-val", M.fmt.pct(p.p))] : face(p), p.cap && h("span.f-cap", p.cap)));
      const flow = q.layout === "flow";
      return finish([h("p.note", q.note || "図の中の1か所を押して、答えてください。"), h("div.q-parts", { class: q.layout || "row" }, btns.flatMap((b, i) => (flow && i ? [F.arrow({ seed: q.id + i }), b] : [b])))]);
    }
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
          if (opts[i].ok || picked.has(i)) b.querySelector(".option-text").append(h("span.option-tags", tag(opts[i].ok, picked.has(i))));
          if (opts[i].why && (picked.has(i) || opts[i].ok || many)) b.after(h("p.option-why", { html: M.rich(opts[i].why) }));
        });
        send && send.remove();
        settle(ok);
      };
      body = [many && h("p.note", "当てはまるものは、1つとは限りません。"), h("div.options", btns), send];
    } else if (q.type === "order") {
      const items = shuffle(q.items.map((t, i) => ({ t, i })), r);
      if (items.every((x, i) => x.i === i)) items.reverse();
      const chosen = [], slots = h("ol.order-out");
      const btns = items.map((x) => h("button.btn.sub", { type: "button", onclick: () => { chosen.push(x); paint(); } }, x.t));
      const undo = ui.button("1つ戻す", () => { chosen.pop(); paint(); }, { kind: "ghost" }), send = ui.button("答え合わせ", () => {
        const ok = chosen.every((x, i) => x.i === i);
        undo.remove(); send.remove(); btns.forEach((b) => (b.disabled = true));
        // 間違えたら、上の一覧を正しい順番に並べ直し、ずれた行に「あなたは何番目」の札を付ける。帯には、わけだけを出す (帯の中で、わけが隠れないように)
        put(slots, (ok ? chosen : items.slice().sort((a, b) => a.i - b.i)).map((x, i) => { const at = chosen.indexOf(x); return h("li", { class: ok ? "right" : "wrong" }, h("span", x.t, at !== i && h("span.option-tags", h("span.option-tag", `あなたは${at + 1}番目`)))); }));
        if (!ok) slots.previousElementSibling.textContent = "正しい順番";
        settle(ok, ok ? null : h("p.sr", "正しい順番は、" + q.items.map((t, i) => `${i + 1}、${t}`).join("。")));
      });
      const paint = () => {
        put(slots, chosen.map((x) => h("li", x.t)));
        btns.forEach((b, i) => (b.hidden = chosen.includes(items[i])));
        undo.disabled = !chosen.length; send.disabled = chosen.length !== items.length;
        if (slots.isConnected && document.activeElement === document.body) (btns.find((b) => !b.hidden) || send).focus({ preventScroll: true }); // 押した札は消えるので、選択を残りの札へ移す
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
    return finish(body);
    function finish(kids) {
      el = h("section.question", h("div.q-head", num, h("div.q-text", { tabindex: "-1", html: M.rich(q.q) })), q.fig && h("div.q-fig", q.fig(M.fig)), h("div.q-body", kids), h("div.q-foot", verdict));
      return el;
    }
  };

  let open = null;
  const left = new Map(); // ほかの画面へ移ったときの答案 (このページを開いているあいだだけ)。戻ったら続きから出す
  M.store.wiped(() => left.clear());
  M.leftSheet = (keep) => left.get(keep);
  /** 残してある答案を捨てる。初めから解き直すときに呼ぶ */
  M.forgetSheet = (keep) => left.delete(keep);
  /** 画面に出ている答案 {title, cards, marks}。解き終えたものも含む。なければ null */
  M.openSheet = () => (open?.paper.isConnected ? { title: open.title, cards: open.cards, marks: open.marks } : null);
  /** 引き継いだ答案 kept の正誤のうち、いまの問題の並びにそのまま当てはまる分。
      教材から消えた問題の分は飛ばす。題が違うか、残った問題の並びが変わっていれば、初めから解く */
  const carried = (kept, title, items) => {
    if (kept?.title !== title || !Array.isArray(kept.cards) || !Array.isArray(kept.marks)) return [];
    const done = kept.marks.map((ok, i) => [kept.cards[i], !!ok]).filter(([card]) => items.some((x) => x.card === card));
    return done.every(([card], i) => items[i]?.card === card) ? done.map(([, ok]) => ok) : [];
  };

  /** 何問か続けて解く答案用紙。items: [{card, q, from}] / end(正解数) が返す要素を最後に見せる
      kept: 読み直しの前の答案 (M.openSheet の形)。続きから始める。全問に答えてあれば、結果を見せる
      keep: 答案を残しておく名前。付けると、ほかの画面へ移って戻ったときも続きから始める
      onAnswer(正否, 番号): 引き継いだ分も含めて、1問ごとに呼ぶ / onDone(正解数): 学ぶ人が最後の1問に答えたときに1度だけ呼ぶ */
  M.sheet = ({ title, items, end, onAnswer = () => {}, onDone = () => {}, kept, keep }) => {
    kept ??= left.get(keep);
    const paper = h("div.sheet"), score = h("div.score", { "aria-hidden": "true" }), body = h("div.sheet-body"), marks = [];
    const head = h("div.sheet-head", { class: items.length > 8 ? "many" : null }, h("p.sheet-title", M.phrase(title)), h("ol.sheet-dots", { "aria-label": `全部で${items.length}問` }, items.map((_, i) => h("li", h("span.sr", `${i + 1}問目 まだ`)))), score);
    const next = ui.button("次の問題へ", () => (marks.length < items.length ? show(marks.length) : finish()));
    const cards = items.map((x) => x.card);
    open = { paper, title, cards, marks };
    const mark = (i, ok) => { marks.push(ok); const li = head.querySelectorAll("li")[i]; li.className = ok ? "ok" : "ng"; li.firstChild.textContent = `${i + 1}問目 ${ok ? "正解" : "不正解"}`; if (keep) left.set(keep, { title, cards, marks }); onAnswer(ok, i); };
    const show = (i) => {
      const it = items[i];
      const el = M.question(it.q, { no: i + 1, done: (ok) => {
        mark(i, ok);
        M.store.answer(it.card, ok);
        if (marks.length === items.length) onDone(marks.filter(Boolean).length); // 「結果を見る」を押さずに離れても、解き終えたことは残す
        next.textContent = i + 1 < items.length ? "次の問題へ" : "結果を見る";
        el.querySelector(".q-foot").append(next); // 丸つけと「次へ」は、画面の下に貼り付く
      } });
      put(body, it.from && h("p.q-from", it.from), el);
      if (paper.isConnected) { paper.scrollIntoView({ block: "start", behavior: "instant" }); el.querySelector(".q-text").focus({ preventScroll: true }); }
    };
    const finish = () => {
      const n = marks.filter(Boolean).length;
      put(score, h("span", n), h("small", "/" + items.length));
      score.classList.add("on");
      const sum = h("p.sheet-sum", { tabindex: "-1" }, n === items.length ? "全問正解です。" : `${items.length}問中${n}問が正解でした。間違えた問題は、あす以降の復習に出ます。`), live = paper.isConnected;
      put(body, n === items.length && h("div.praise", M.hanamaru(120), h("p", "よくできました")), sum, end?.(n));
      if (live) { M.store.refresh(); paper.scrollIntoView({ block: "start", behavior: "instant" }); sum.focus({ preventScroll: true }); }
    };
    paper.append(head, body);
    carried(kept, title, items).forEach((ok, i) => mark(i, ok));
    if (marks.length < items.length) show(marks.length); else finish();
    return paper;
  };
})((globalThis.Mame ??= {}));
