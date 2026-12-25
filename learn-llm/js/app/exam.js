/* 章の終わりの画面: 確認テスト、自分の言葉での説明、要点、出典、次の章。 */
(function (M) {
  "use strict";
  const { h, put, ui, store } = M;
  const words = new Map(); // 章ごとの、書きかけの説明。テストを解き直しても、節へ戻っても残す

  /** 自分の言葉で説明する欄。要点と見比べて自分で確かめる。Claude が使える場所では講評も頼める */
  function explain(meta, ex) {
    if (!ex) return null;
    const box = ui.text({ label: ex.prompt, rows: 4, placeholder: "書けるところまででかまいません", value: words.get(meta.id), onInput: (v) => words.set(meta.id, v) });
    const out = h("div.stack");
    const show = ui.button("模範解答と見比べる", () => {
      put(out, h("div.check", h("p", "書けていた項目に印を付けてください。"), ex.points.map((p) => h("label", h("input", { type: "checkbox" }), h("span", p)))), h("details.more", { open: true }, h("summary", h("b", "模範解答")), h("div.prose", h("p", ex.model))));
      show.remove();
    }, { kind: "sub" });
    const row = h("div.row", show);
    M.ask?.ready.then((ok) => ok && row.append(M.ask.reviewButton({ meta, ex, box, out })));
    return h("section.after", h("h2", "自分の言葉で説明する"), box.el, row, out);
  }

  /** kept: 読み直しの前の答案。あれば続きから */
  M.exam = (meta, def, no, kept) => {
    const next = M.flat[no], after = h("div.after", { hidden: true });
    const nextLink = () => next
      ? h("a.next-lesson.on-field", { href: M.linkTo(next.id) }, M.icon(next.id), h("h3", `${no + 1} ${next.title}`), h("p", next.q))
      : h("a.next-lesson.on-field", { href: "#test" }, M.icon("eval"), h("h3", "総合テスト"), h("p", "全章から20問を出します"));
    // 要点は答えの手がかりになるので、解き終えるまで閉じておく
    const points = h("details.more.points", h("summary", h("h2", "この章の要点"), h("span", "解き終えてから")), h("div.prose", def.steps.filter((x) => x.point).map((x) => h("div", { html: M.rich(x.point) }))));
    const sheet = M.sheet({
      title: `確認テスト ${no} ${meta.title}`, kept,
      items: def.quiz.map((q) => ({ q, card: `${meta.id}/${q.id}` })),
      onDone: (n) => store.finish(meta.id, n, def.quiz.length),
      end: () => { after.hidden = false; points.open = true; return h("div.row", h("a.btn.main", { href: next ? M.linkTo(next.id) : "#test" }, next ? "次の章へ" : "総合テストへ", M.arrow()), ui.button("もう一度解く", () => M.rerender(), { kind: "sub" })); },
    });
    return h("main.exam",
      h("h1.sr", { tabindex: "-1" }, `${meta.title}の確認テスト`),
      sheet,
      explain(meta, def.explain),
      h("section.after", points),
      after, nextLink(),
      def.sources?.length && h("section.after.sources", h("h2", "出典"), h("ul", def.sources.map((x) => h("li", x.u ? h("a", { href: x.u, target: "_blank", rel: "noopener" }, x.t) : x.t)))));
  };
})((globalThis.Mame ??= {}));
