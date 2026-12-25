/* 表紙と目次。1画面目に、言い切りの題と、動く豆LLM。その下に、道すじの図と、章の札。
   章の札の絵は thumbs.js、並びと言葉は course.js にある。 */
(function (M) {
  "use strict";
  const { h, put, store, fig } = M;

  /** 分の数を「40分」「2時間40分」のように書く。1時間を超えたら10分きざみに丸める */
  const span = (min) => { if (min <= 60) return `${min}分`; const t = Math.round(min / 10) * 10, rest = t % 60; return `${Math.floor(t / 60)}時間${rest ? rest + "分" : ""}`; };
  const sum = (ls) => ls.reduce((a, l) => a + l.min, 0);
  /** その章で「分かる」まで進んだ節の数 */
  M.readSteps = (l) => { const r = store.lesson(l.id); return r.done ? l.n : Math.min(l.n, Object.keys(r.tasks).filter((k) => k.endsWith(".got")).length); };
  /** 次に開くとよい章。途中の章があればそれ、なければ、まだの章のうち先頭 */
  M.openLesson = () => { const last = store.state.last && M.meta(store.state.last); return last && !store.lesson(last.id).done ? last : M.flat.find((l) => !store.lesson(l.id).done); };

  /* ------------------------------------------------ 1画面目 */

  const hero = (signal) => {
    const hint = h("p.hm-hint", { role: "status" }, fig.icon("touch"), h("span", "棒を押すと、それが続きになります"));
    const body = h("div.stage-body", h("p.loading", { role: "status" }, "豆LLMを読み込んでいます"));
    (async () => {
      await M.frame();
      try {
        const model = await M.model("base");
        if (signal.aborted) return;
        const w = fig.writer({ tok: M.tok, model, start: "ある日、太郎は", n: 4, onPick: ({ count }) => { hint.lastChild.textContent = count < 3 ? "選ぶたびに、確率を計算し直しています" : "これが、LLMのしていることです"; } });
        put(body, fig.scene("writer", w.strip, w.pipe, w.bars, w.end, h("div.hm-under", hint, w.tools)));
      } catch (e) { put(body, h("p.trouble", "豆LLMを読み込めませんでした。ページを開き直してください。")); console.error(e); }
    })();
    const go = () => {
      const o = M.openLesson(), began = o && (store.done() || store.lesson(o.id).at);
      return h("div.hm-go", o
        ? [h("a.f-push.fill", { href: M.linkTo(o.id) }, h("span", began ? `続きから：${M.no(o.id)}章` : "1章から始める"), M.arrow()), h("small", began ? o.title : `約${o.min}分`)]
        : [h("a.f-push.fill", { href: "#test" }, h("span", "総合テストを受ける"), M.arrow()), h("small", "全部の章が終わりました")]);
    };
    return h("section.hm-hero",
      h("h1", { tabindex: "-1", "aria-label": "LLMは、次に来る言葉を当てています。" }, h("span", "LLMは、"), h("span", "次に来る言葉を"), h("span", "当てています。")),
      h("p.hm-lead", M.phrase("小さな本物のLLM「豆LLM」が、"), M.phrase("この画面の中で動いています。")),
      h("div.hm-stage", M.ink(h("div.stage-sheet", { role: "group", "aria-label": "図 豆LLMに続きを書かせる" }, body), { seed: "home" })),
      store.live(go, signal));
  };

  /* ------------------------------------------------ 道すじ (進み具合も兼ねる) */

  const stops = (p, stop) => h("span.road-stops", { style: { "--n": p.lessons.length } }, p.lessons.map(stop));
  /** 1章から、3つの道に分かれる図。止まるところが章。終えた章は朱で塗る */
  M.road = () => {
    const here = M.openLesson()?.id;
    const stop = (l) => { const r = store.lesson(l.id); return h("i", { class: r.done ? "done" : l.id === here ? "here" : r.at ? "now" : null }, h("b", M.no(l.id)), h("span", l.words[0])); };
    return h("nav.road", { "aria-label": "道すじ" }, M.course.map((p, i) => {
      const done = p.lessons.filter((l) => store.lesson(l.id).done).length;
      return h("a.road-line", { href: `#toc-${i + 1}`, "aria-label": `${p.title}。${p.lessons.length}章のうち${done}章が終わりました` }, h("b", p.title), stops(p, stop));
    }));
  };
  /** 総合テストの見取り図。marks: 章の id → 正否の並び。正解の章は朱で塗り、間違えた章には斜めの線を引く。まだの章は、白い丸のまま */
  M.roadMap = (marks = {}) => h("div.road.marks", M.course.map((p) => {
    const all = p.lessons.flatMap((l) => marks[l.id] || []), ok = all.filter(Boolean).length, ng = p.lessons.filter((l) => marks[l.id]?.includes(false));
    return h("div.road-line", h("b", p.title, all.length > 0 && h("small", `${all.length}問中${ok}問`), ng.length > 0 && h("span.sr", `間違えた章は${ng.map((l) => M.no(l.id) + "章").join("、")}`)),
      stops(p, (l) => h("i", { "aria-hidden": "true", class: marks[l.id] ? (ng.includes(l) ? "ng" : "done") : null }, h("b", M.no(l.id)), h("span", l.words[0]))));
  }));
  const progress = () => {
    const n = store.done(), all = M.flat.length, rest = M.flat.filter((l) => !store.lesson(l.id).done);
    return h("section.hm-road", { "aria-label": "進み具合" },
      h("div.hm-road-head", h("h2", "道すじ"), h("p.progress", n ? `${n}章を終えました。${rest.length ? `残り${rest.length}章・約${span(sum(rest))}` : "全部の章が終わりました"}` : `全${all}章。1章のあとは、好きな道から進めます`)),
      M.road());
  };

  /* ------------------------------------------------ 章の札 */

  /** まだ、もとの版の形のままの章。作り直したら、ここから消す */
  const REDO = "token embed attn layers sample train scale chat prefer lora speed eval".split(" ");
  M.entry = (l) => {
    const r = store.lesson(l.id), read = M.readSteps(l), here = M.openLesson()?.id === l.id && (store.done() > 0 || r.at);
    const full = r.done && r.total && r.score >= r.total;
    return h("li", h("a.entry", { href: M.linkTo(l.id), class: here ? "here" : null },
      h("span.entry-fig", M.thumb(l.id), r.done ? h("span.entry-mark", full ? M.hanamaru(58) : M.mark(true, 46)) : null),
      h("h3", h("b", M.no(l.id)), h("span", M.phrase(l.title))),
      h("p.entry-q", M.phrase(l.q)),
      h("p.entry-foot",
        r.done ? h("span.entry-state", h("span.sr", "終了"), r.total ? `テスト ${r.score}/${r.total}` : "終えました")
          : read || r.at ? h("span.entry-state", { "aria-label": `途中。${l.n}節のうち${read}節を読みました` }, h("span.entry-dots", { "aria-hidden": "true" }, Array.from({ length: l.n }, (_, k) => h("i", { class: k < read ? "done" : null }))), here ? "続きはここ" : "途中")
          : h("span.entry-state", `約${l.min}分`),
        REDO.includes(l.id) && h("span.entry-redo", "作り直し中"),
        h("span.entry-words", l.words.map((w) => h("i", w))))));
  };
  const toc = () => h("div.hm-toc", { id: "toc" }, M.course.map((p, i) => h("section.hm-part", { id: `toc-${i + 1}` },
    h("div.hm-part-head", h("h2", { tabindex: "-1" }, p.title), h("p.hm-who", p.who), h("p.hm-part-lead", p.lead), h("p.hm-part-min", `${p.lessons.length}章・約${span(sum(p.lessons))}`)),
    h("ol.entries", p.lessons.map(M.entry)))));

  /* ------------------------------------------------ 画面 */

  const FACTS = [["重み", "387,744", "個"], ["語彙", "448", "種類"], ["一度に読める長さ", "128", "トークン"], ["学習に使った文章", "約7万", "編"], ["ファイルの大きさ", "524", "KB"]];
  M.pages.home = (_, { signal }) => h("div.home",
    M.topBar(""),
    h("main",
      hero(signal), store.live(progress, signal), store.live(toc, signal),
      h("nav.hm-links", { "aria-label": "そのほか" },
        h("a", { href: "#play" }, fig.icon("touch"), h("b", "実験台"), h("span", "豆LLMに好きな文を書かせる")),
        h("a", { href: "#test" }, fig.icon("got"), h("b", "総合テスト"), h("span", "全部の章から20問"))),
      h("section.hm-bean", h("h2", "豆LLM"), h("p", "この教材のために、一から学習させた言語モデルです。知っているのは「豆の村」の16人の暮らしと、短いお話だけ。小さいので、間違えます。その間違え方も、教材です。"),
        h("dl", FACTS.map(([a, b, c]) => h("div", h("dt", a), h("dd", b, h("small", c)))))),
      ));
})((globalThis.Mame ??= {}));
