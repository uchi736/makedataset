/* 復習と総合テスト。解いた問題を、間隔をあけてもう一度出す。 */
(function (M) {
  "use strict";
  const { h, put, ui, store } = M;
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  /** 問題の番号 ("next/output" など) の並びから、答案用紙に載せる問題を作る。消えた問題は飛ばす */
  async function collect(cards) {
    const ids = [...new Set(cards.map((c) => c.split("/")[0]))].filter((id) => M.meta(id));
    const defs = Object.fromEntries((await Promise.all(ids.map((id) => M.lessonDef(id).then((d) => [id, d], () => null)))).filter(Boolean));
    return cards.map((card) => {
      const [id, k] = card.split("/"), q = defs[id]?.quiz.find((x) => x.id === k), m = M.meta(id);
      if (!q && (defs[id] || !m)) store.drop(card); // 章は読めたのに問題がない: 教材から消えた問題
      return q && { card, q, from: `${M.flat.findIndex((l) => l.id === id) + 1}章 ${m.title}` };
    }).filter(Boolean);
  }

  const KINDS = ["きょうの復習", "間違えた問題", "ふりかえり"];
  M.pages.review = (_, { signal, kept }) => {
    const stage = h("div.stack");
    /** 答案を出す。before: 読み直しの前の答案。あれば、その続きから */
    const begin = async (title, cards, before) => {
      put(stage, h("p.loading", "問題を集めています"));
      const items = await collect(cards);
      if (signal.aborted) return; // 待つあいだに、ほかの画面へ移った
      if (!items.length) return put(stage, h("p", "出せる問題がありませんでした。"));
      const wrong = [];
      put(stage, M.sheet({ title, items, kept: before, onAnswer: (ok, i) => !ok && wrong.push(items[i].card), end: () => h("div.stack", reread(wrong), h("div", ui.button("復習の画面に戻る", () => M.rerender()))) }));
      stage.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
    };
    const row = (title, text, n, go) => h("div.menu-row", h("div", h("h2", title), h("p.note", text)), ui.button(n ? `${n}問を解く` : "いまはありません", go, { disabled: !n }));
    const pool = async (done) => { const all = []; for (const l of done) for (const q of (await M.lessonDef(l.id).catch(() => null))?.quiz || []) all.push(`${l.id}/${q.id}`); return shuffle(all).slice(0, 10); };
    const menu = () => {
      if (!Object.keys(store.state.cards).length) return h("div.stack", h("p", "章の終わりの確認テストを解くと、問題がここにたまります。間違えた問題は翌日に、正解した問題は3日後、7日後、14日後と間をあけて、もう一度出します。"), h("div", h("a.btn.main", { href: "#l-next" }, "1章から始める")));
      const due = store.due(), miss = store.missed(), done = M.flat.filter((l) => store.lesson(l.id).done), next = store.next();
      return h("div.menu",
        row("きょうの復習", due.length ? "忘れかけたころの問題です。" : next ? `次は${M.fmt.date(next)}に出ます。` : "", Math.min(due.length, 20), () => begin("きょうの復習", due.slice(0, 20))),
        row("間違えた問題", "続けて正解すると、ここから消えます。", Math.min(miss.length, 20), () => begin("間違えた問題", miss.slice(0, 20))),
        row("ふりかえり", "終えた章から10問まで、ばらばらに出します。", done.length ? Math.min(10, done.reduce((n, l) => n + (store.lesson(l.id).total || 0), 0)) : 0, async () => begin("ふりかえり", await pool(done))));
    };
    const old = kept?.sheet;
    if (KINDS.includes(old?.title)) begin(old.title, old.cards, old);
    return M.frameOf("review", "復習", "少し忘れたころに思い出すと、覚えたことが長く残ります。解いた問題を、間隔をあけて出し直します。", store.live(menu, signal), stage);
  };

  /** 間違えた問題が属する章への案内 */
  function reread(cards) {
    const ids = [...new Set(cards.map((c) => c.split("/")[0]))];
    return ids.length > 0 && h("div.stack", h("p", "読み直すとよい章"), h("ul", ids.map((id) => h("li", h("a", { href: "#l-" + id + "-1" }, `${M.flat.findIndex((l) => l.id === id) + 1}章 ${M.meta(id).title}`)))));
  }

  M.pages.test = (_, { signal, kept }) => {
    const stage = h("div.stack"), old = kept?.sheet?.title === "総合テスト" ? kept.sheet : null;
    /** 出す問題を選ぶ。どの章からも1問ずつ取り、20問になるまで、ばらばらに足す */
    const choose = async () => {
      const defs = await Promise.all(M.flat.map((l) => M.lessonDef(l.id).catch(() => null))), used = new Set(), cards = [];
      const take = (i) => { const d = defs[i], rest = d?.quiz.filter((q) => !used.has(M.flat[i].id + "/" + q.id)) || []; if (!rest.length) return; const c = `${M.flat[i].id}/${rest[Math.floor(Math.random() * rest.length)].id}`; used.add(c); cards.push(c); };
      M.flat.forEach((_, i) => take(i));
      while (cards.length < 20 && defs.some((d, i) => d?.quiz.some((q) => !used.has(M.flat[i].id + "/" + q.id)))) take(Math.floor(Math.random() * M.flat.length));
      return shuffle(cards);
    };
    /** 答案を出す。before: 読み直しの前の答案。あれば、その続きから。その問題が教材に1つも残っていなければ、新しく選ぶ */
    const begin = async (before) => {
      put(stage, h("p.loading", "問題を集めています"));
      let items = before ? await collect(before.cards) : [];
      if (!items.length) items = await collect(await choose());
      if (signal.aborted) return; // 待つあいだに、ほかの画面へ移った
      if (!items.length) return put(stage, h("p", "出せる問題がありませんでした。"));
      const good = M.course.map(() => [0, 0]), wrong = [];
      put(stage, M.sheet({ title: "総合テスト", items, kept: before, onAnswer: (ok, i) => { const id = items[i].card.split("/")[0], p = M.flat.find((l) => l.id === id).part; good[p][1]++; if (ok) good[p][0]++; else wrong.push(items[i].card); }, end: () => {
        const bars = ui.bars({ color: "ai", show: (v) => Math.round(v * 100) + "%", label: "部ごとの正答率" });
        bars.el.classList.add("wide-names");
        bars.update(M.course.map((p, i) => ({ label: p.title, value: good[i][1] ? good[i][0] / good[i][1] : 0, note: `${good[i][1]}問中${good[i][0]}問` })), { max: 1 });
        return h("div.stack", bars.el, reread(wrong), h("div", ui.button("別の20問に挑む", () => M.rerender(), { kind: "sub" })));
      } }));
      stage.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
    };
    put(stage, h("div", ui.button("20問を始める", () => begin())));
    if (old) begin(old);
    return M.frameOf("", "総合テスト", "19の章すべてから、20問をばらばらに出します。毎回違う問題になり、最後に、読み直すとよい章が分かります。", stage);
  };
})((globalThis.Mame ??= {}));
