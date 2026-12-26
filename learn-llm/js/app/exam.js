/* 章の終わりの画面: 確認テスト、「あす使うなら」、次の行き先、自分の言葉での説明、要点、出典。
   テストを解いているあいだは、問題だけを見せる。解き終えると、ほかが現れる。 */
(function (M) {
  "use strict";
  const { h, put, ui, store, fig } = M;
  const words = new Map(); // 章ごとの、書きかけの説明。テストを解き直しても、節へ戻っても残す

  /** 自分の言葉で説明する欄。要点と見比べて自分で確かめる。Claude が使える場所では講評も頼める */
  function explain(meta, ex) {
    if (!ex) return null;
    const box = ui.text({ label: ex.prompt, rows: 4, placeholder: "書けるところまででかまいません", value: words.get(meta.id), onInput: (v) => words.set(meta.id, v) });
    const out = h("div.stack"), model = h("div.stack"); // Claude の講評と模範解答は、並べて読めるように、別々の場所に出す
    const show = fig.push("模範解答と見比べる", () => {
      put(model, h("div.check", h("p", "書けていた項目に印を付けてください。"), ex.points.map((p) => h("label", h("input", { type: "checkbox" }), h("span", p)))), h("details.more", { open: true }, h("summary", h("b", "模範解答")), h("div.prose", h("p", ex.model))));
      show.remove();
    }, { quiet: true });
    const row = h("div.row", show);
    M.ask?.ready.then((ok) => ok && row.append(M.ask.reviewButton({ meta, ex, box, out })));
    return h("section.end-box", h("h2", "自分の言葉で説明する"), box.el, row, out, model);
  }

  /** 次の行き先。道の終わり (1章のあとも) では、残りの道を、だれ向けかを添えて並べる。全部の章の終わりでは、それを知らせる */
  function onward(meta, no) {
    const part = M.course[meta.part], left = (l) => !store.lesson(l.id).done, rest = M.flat.filter(left), next = M.flat[no], over = !part.lessons.some(left);
    const ways = M.course.flatMap((p) => { const l = p.lessons.find(left); return l ? [h("li", h("a", { href: M.linkTo(l.id) }, M.thumb(l.id), h("b", p.title), h("span", p.who), h("small", `${M.no(l.id)}章から`)))] : []; });
    const pick = ways.length > 1 && (over || part.lessons.at(-1).id === meta.id), solo = !rest.length ? null : !next || !left(next) ? rest[0] : next;
    return h("section.end-next",
      h("h2", !rest.length ? "全部の章が終わりました。" : over && part.lessons.length > 1 ? `「${part.title}」の道が終わりました。` : pick ? "次は、好きな道から" : "次の章"),
      pick && over && part.lessons.length > 1 && h("p", "次は、好きな道を選べます。"),
      !solo ? h("a.f-push.fill", { href: "#test" }, h("span", "総合テストへ"), M.arrow()) : pick ? h("ul.end-ways", ways) : h("ol.entries", M.entry(solo)),
      M.road());
  }

  /** scr.kept: 読み直しの前の写し。答案 (sheet) があれば続きから。more には、書きかけの説明が入っている */
  M.exam = (meta, def, no, scr) => {
    const kept = scr.kept?.sheet;
    if (typeof scr.kept?.more?.words === "string" && !words.get(meta.id)) words.set(meta.id, scr.kept.more.words);
    scr.more = () => ({ words: words.get(meta.id) || "" }); // 解き直している途中で読み直しても、書いた説明を失わない
    const rest = h("div.end-rest", { hidden: true });
    const sheet = M.sheet({
      title: "確認テスト", kept, keep: meta.id,
      items: def.quiz.map((q) => ({ q, card: `${meta.id}/${q.id}` })),
      onDone: (n) => store.finish(meta.id, n, def.quiz.length),
      end: () => {
        rest.hidden = false;
        put(rest,
          def.tomorrow?.length && h("section.end-tomorrow", h("h2", "あす使うなら"), h("ol", def.tomorrow.map((t) => h("li", { html: M.rich(t) })))),
          onward(meta, no),
          explain(meta, def.explain),
          h("section.end-box", h("h2", "この章の要点"), h("ol.end-points", def.steps.map((x) => h("li", { html: M.rich(x.cards.at(-1).say) })))),
          def.sources?.length && h("section.end-box.sources", h("h2", "出典"), h("ul", def.sources.map((x) => h("li", x.u ? h("a", { href: x.u, target: "_blank", rel: "noopener" }, x.t) : x.t)))));
        return h("div.row", fig.push("もう一度解く", () => { M.forgetSheet(meta.id); M.rerender(); }, { quiet: true, icon: "replay" }));
      },
    });
    return h("main.exam", h("h1.sr", { tabindex: "-1" }, `${meta.title}の確認テスト`), sheet, rest);
  };
})((globalThis.Mame ??= {}));
