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
      return q && { card, q, from: `${M.no(id)}章 ${m.title}` };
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
    const row = (title, text, name, go) => h("div.menu-row", h("div", h("h2", title), text && h("p.note", text)), name ? M.fig.push(name, go, { fill: true }) : h("p.menu-none", "いまはありません")), count = (n) => n > 0 && n + "問を解く";
    /** 間隔の箱。続けて正解した問題ほど、右の箱へ移る。1枚の札が1問 */
    const boxes = () => {
      const at = store.gaps.map(() => 0);
      for (const c of Object.values(store.state.cards)) at[Math.min(at.length - 1, c.box)]++;
      return h("figure.rev", h("p.rev-name", { "aria-hidden": "true" }, "次に出るまで"), h("div.rev-boxes", { role: "img", "aria-label": `次に出すまでの間隔ごとの、問題の数。${store.gaps.map((d, i) => `${d}日後が${at[i]}問`).join("、")}` },
        store.gaps.map((d, i) => h("div.rev-box", h("div.rev-cards", Array.from({ length: Math.min(at[i], 10) }, () => h("i"))), h("b", at[i]), h("span", `${d}日後`)))),
        h("figcaption", M.phrase("復習の日に正解すると、右の箱へ移ります。"), M.phrase("間違えると、左端に戻ります。")));
    };
    const pool = async (done) => { const all = []; for (const l of done) for (const q of (await M.lessonDef(l.id).catch(() => null))?.quiz || []) all.push(`${l.id}/${q.id}`); return shuffle(all).slice(0, 10); };
    const menu = () => {
      if (!Object.keys(store.state.cards).length) return h("div.stack", boxes(), h("p", "章の終わりの確認テストを解くと、問題がここにたまります。"), h("div", h("a.f-push.fill", { href: M.linkTo((M.openLesson() || M.flat[0]).id) }, h("span", store.lesson("next").at ? "章に戻る" : "1章から始める"), M.arrow())));
      const due = store.due(), miss = store.missed(), done = M.flat.filter((l) => store.lesson(l.id).done), next = store.next();
      return h("div.menu", boxes(),
        row("きょうの復習", due.length ? "忘れかけたころの問題です。" : next ? `次は${M.fmt.date(next)}に出ます。` : "", count(Math.min(due.length, 20)), () => begin("きょうの復習", due.slice(0, 20))),
        row("間違えた問題", "続けて正解すると、ここから消えます。", count(Math.min(miss.length, 20)), () => begin("間違えた問題", miss.slice(0, 20))),
        row("ふりかえり", "終えた章から10問まで、ばらばらに出します。", count(done.length ? Math.min(10, done.reduce((n, l) => n + (store.lesson(l.id).total || 0), 0)) : 0), async () => begin("ふりかえり", await pool(done))),
        row("言葉カード", "終えた章の言葉を、10枚まで出します。", done.length && "カードをめくる", () => flip(done)),
        row("総合テスト", "どの章からも出る20問です。", "開く", () => { location.hash = "#test"; }));
    };
    /** 言葉カード。言葉を見て、意味を思い出してから、めくる。記録には残さない */
    const flip = async (done) => {
      try { await M.load("lessons/terms.js"); } catch { return put(stage, h("p", "言葉を読み込めませんでした。もう一度押してください。")); }
      if (signal.aborted) return;
      const deck = shuffle(Object.values(M.terms).filter((t) => done.some((l) => l.id === t.l))).slice(0, 10), all = deck.length, again = [];
      const next = (focus) => {
        const t = deck.shift();
        if (!t) return put(stage, h("div.flip.end", { tabindex: "-1" }, h("p.flip-word", again.length ? `${all}枚のうち${all - again.length}枚が、すぐに分かりました` : `${all}枚とも分かりました`), again.length > 0 && h("p", "まだの言葉：", again.map((x, i) => [i ? "、" : "", h("a", { href: "#words-" + Object.keys(M.terms).find((k) => M.terms[k] === x) }, x.t)])), h("div.row", M.fig.push(all < 10 ? "もう一度" : "もう10枚", () => flip(done), { quiet: true, icon: "replay" }))));
        const back = h("div.flip-back"), acts = h("div.row", M.fig.push("めくる", () => {
          put(back, h("p", t.d));
          put(acts, M.fig.push("分かった", () => next(true), { fill: true }), M.fig.push("まだ", () => { again.push(t); next(true); }));
          acts.querySelector("button").focus({ preventScroll: true });
        }, { fill: true }));
        const el = put(stage, h("section.flip", { "aria-label": "言葉カード" }, h("p.note", `あと${deck.length + 1}枚`), h("p.flip-word", { tabindex: "-1" }, t.t), back, acts));
        if (focus) el.querySelector(".flip-word").focus({ preventScroll: true });
      };
      next();
      stage.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
    };
    const old = kept?.sheet;
    if (KINDS.includes(old?.title)) begin(old.title, old.cards, old);
    return M.frameOf("review", "復習", "少し忘れたころに思い出すと、長く覚えていられます。", store.live(menu, signal), stage);
  };

  /** 間違えた問題が属する章への案内 */
  function reread(cards) {
    const ids = [...new Set(cards.map((c) => c.split("/")[0]))];
    // 間違いの多い章から。札で出すのは4章まで
    const n = (id) => cards.filter((c) => c.startsWith(id + "/")).length, link = (id) => h("a", { href: "#l-" + id + "-1" }, `${M.no(id)}章 ${M.meta(id).title}`);
    ids.sort((a, b) => n(b) - n(a) || M.no(a) - M.no(b));
    return ids.length > 0 && h("section.home.again", h("h2", "読み直すとよい章"), h("ol.entries", ids.slice(0, 4).map((id) => M.entry(M.meta(id)))), ids.length > 4 && h("p.note", "ほかに、", ids.slice(4).map((id, i) => [i ? "、" : "", link(id)])));
  }

  M.pages.test = (_, { signal, kept }) => {
    const stage = h("div.stack"), KEEP = "#test", old = kept?.sheet?.title === "総合テスト" ? kept.sheet : M.leftSheet(KEEP);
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
      const got = {}, wrong = []; // got: 章の id → 正否の並び
      put(stage, M.sheet({ title: "総合テスト", items, kept: before, keep: KEEP, onAnswer: (ok, i) => { (got[items[i].card.split("/")[0]] ??= []).push(ok); if (!ok) wrong.push(items[i].card); },
        end: () => h("div.stack", M.roadMap(got), reread(wrong), h("div", M.fig.push("別の20問に挑む", () => { M.forgetSheet(KEEP); M.rerender(); }, { quiet: true, icon: "replay" }))) }));
      stage.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
    };
    put(stage, M.roadMap(), h("div", M.fig.push("20問を始める", () => begin(), { fill: true })));
    if (old) begin(old);
    return M.frameOf("review", "総合テスト", "どの章からも出る20問です。解き終えると、読み直すとよい章が分かります。", stage);
  };
})((globalThis.Mame ??= {}));
