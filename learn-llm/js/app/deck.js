/* 節の画面 (第2版)。舞台 (図) が1つと、カードが1枚ずつ。カードは「見る → 予想する → さわる → 分かる」の順に進む。
   shell.js の章の画面 (M.pages.lesson) を包んで差しかえる。新しい形の節 (cards がある) はここで開き、
   もとの形の節 ({text, tasks, lab, point}) と確認テストは、もとの画面にそのまま渡す。章は1つずつ移せる。

   節の書き方 (js/lessons/<章>.js の steps の1つ)
     { id, title, figure, deep, cards: [カード…], scene(ctx), more }
       title   節の題 (18字まで) / figure 図の名前 (14字まで。舞台の左上と、読み上げに出る) / deep: true 発展の節 (飛ばしても章は終わる)
       more    { title, html }  たたんだ「もう一歩」(250字まで)。「分かる」カードから開く
   カード (1節に4〜7枚。「さわる」を1枚以上。最後は「分かる」)
     { kind: "see",   say, sub }                           見る。文1つ (60字) と添え書き1つ (60字)
     { kind: "guess", say, key, options: ["…", "…"] }      予想する。札は3つまで (1つ18字)。選ぶと scene の pick が呼ばれ、図が本物の答えを見せる
     { kind: "touch", say, goals: [{ id, t }] }            さわる。めあては2つまで (1つ16字)。できたら ctx.done(id) で朱の丸
     { kind: "got",   say, sub, big: { as, t }, work }     分かる。say は要点 (50字。大事な所を <mark> で囲む)
                                                           big は「大きなモデルでは」。as: "same" 同じ / "partly" 向きは同じ、程度が違う / "mame" 豆LLMだけ。t は理由 (50字)
                                                           work は「仕事では」に続く1文 (50字。省ける)
     文の中では [[token|トークン]] (用語集の印) と [[ch:chat]] (その章の番号と題。押すと開く) が使える
   舞台  scene(ctx) は { el, to(i, { from }), pick(key, k) } を返す (async でよい)
     el    舞台に置く要素 (fig.scene で作る)。節に1つだけ。カードが進んでも同じ図が動き、伸び、入れかわる
     to    i 枚目のカードの状態にする (from は直前のカードの番号。開いた直後は undefined)。行き来しても同じ状態になるように書く
     pick  「予想する」カードで k 番目を選んだときに呼ぶ。本物の答えを図に出し、ctx.result で結果を伝える
   ctx
     ctx.model("base") / ctx.records() / ctx.tok   豆LLM (promise)、訓練の記録、トークナイザー
     ctx.state                                     この節の入れ物。画面を行き来しても残る (「やり直す」で空になる)
     ctx.signal                                    節を離れると中止になる。待つ処理のあとは if (ctx.signal.aborted) return;
     ctx.at / ctx.card                             いまのカードの番号と、その定義
     ctx.guess(key)                                その予想で選んだ番号 (まだなら undefined)
     ctx.done(id)                                  めあてを1つ達成した (記録の鍵は「節の id.めあての id」)
     ctx.count(id, "3/5")                          めあての横に、進み具合を書く
     ctx.result(…中身)                             カードの「結果の一文」を書く (70字まで)。h("b", …) は朱 = モデルが返した値、h("i", …) は藍 = 学ぶ人が動かしたもの。引数なしで消す
     ctx.tools(…ボタン)                            図のどこにも付かない押すボタンを、カードの中 (親指の届く所) に置く
     ctx.reveal(el)                                狭い画面で、el がカードに隠れていたら、見える所まで図を送る (画面を送るのは、この仕組みだけにする)
   章 (M.lesson の第2引数) に足せる欄: keywords (標準の言葉の札)、tomorrow (「あす使うなら」3行) */
(function (M) {
  "use strict";
  const { h, s, put, store, fig } = M;
  const KIND = { see: "見る", guess: "予想する", touch: "さわる", got: "分かる" };
  const BIG = { same: "同じ", partly: "向きは同じ、程度が違う", mame: "豆LLMだけ" };
  M.deck = { KIND, BIG };
  const kept = new Map(); // 節ごとの途中の状態。画面を行き来しても残す

  /* ------------------------------------------------ 文の中の印 */

  /** [[ch:chat]] を、その章の番号と題に直す。章の並びを変えても、番号は付いてくる */
  const rich0 = M.rich;
  M.rich = (html) => rich0(String(html).replace(/\[\[ch:([\w-]+)\]\]/g, (_, id) => { const i = M.flat.findIndex((l) => l.id === id); return i < 0 ? "（準備中の章）" : `<a class="ch" href="#l-${id}">${i + 1}章「${M.flat[i].title}」</a>`; }));

  /** 新しい形の節に、もとの画面 (確認テストの「この章の要点」と、Claude への質問) が読む欄を足す */
  const adapt = (def) => {
    for (const st of def?.steps || []) {
      if (!st.cards || st.text) continue;
      const got = st.cards.find((c) => c.kind === "got");
      st.text = st.cards.filter((c) => c !== got).map((c) => `<p>${c.say}${c.sub || ""}</p>`).join("");
      st.point = got ? `<p>${got.say}${got.sub || ""}</p>` + (got.big ? `<p>大きなモデルでは（${BIG[got.big.as]}）：${got.big.t}</p>` : "") + (got.work ? `<p>仕事では、${got.work}</p>` : "") : "";
    }
    return def;
  };
  const def0 = M.lessonDef;
  M.lessonDef = async (id) => adapt(await def0(id));

  /* ------------------------------------------------ 共通の部品 */

  const linkTo = (id, total, k, card) => `#l-${id}-${k > total ? "test" : k}` + (card > 1 ? "-" + card : "");
  /** 節を終えたか。新しい形の節は「分かる」まで進んだか、もとの形の節は課題をすべて済ませたか */
  const passed = (id, def, k) => { const st = def.steps[k - 1], r = store.lesson(id); return st.cards ? !!r.tasks[st.id + ".got"] : r.step > k && (st.tasks || []).every((t) => r.tasks[st.id + "." + t.id]); };
  const platform = () => h("span.platform", h("claude-comment"), h("claude-share"));
  const ring = () => s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, s("circle", { cx: 12, cy: 12, r: 8.5 }), s("path", { pathLength: 100, d: "M15 3.2C8 2 3 6.5 3.6 12.6c.6 5.6 6.3 8.6 11.5 6.5 5-2 6.5-8.7 3-12.8C15.5 3.5 10.5 3 7 5.4" }));

  /** 開く紙。下から出て、Esc か外側を押すと閉じる。中の用語の印は、その場で説明を開く */
  const leaf = (title, ...body) => {
    const d = h("dialog.leaf", { "aria-label": title }, h("div.leaf-top", h("h2", title), h("button.close", { type: "button", "aria-label": "閉じる", onclick: () => d.close() })), h("div.leaf-in", body));
    d.addEventListener("click", async (e) => {
      if (e.target === d) return d.close();
      const t = e.target.closest?.("[data-term]");
      if (!t) return;
      e.preventDefault(); e.stopPropagation(); // 小さな紙は、開いた紙の後ろに隠れてしまうので、ここで説明する
      const open = t.closest("p, li")?.nextElementSibling;
      if (open?.dataset.of === t.dataset.term) return open.remove();
      try { await M.load("lessons/terms.js"); } catch { return; }
      const x = M.terms[t.dataset.term];
      if (x && t.isConnected) (t.closest("p, li") || t).after(h("p.note", { "data-of": t.dataset.term, role: "status" }, h("b", x.t), "：", x.d));
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d);
    d.showModal();
    return d;
  };
  M.leaf = leaf;
  addEventListener("hashchange", () => document.querySelectorAll("dialog.leaf[open]").forEach((d) => d.close())); // 画面が変わったら、開いた紙は閉じる

  /* ------------------------------------------------ カードで進む節 */

  function deckPage({ meta, def, no, n }, { signal }) {
    const step = def.steps[n - 1], total = def.steps.length, cards = step.cards, key = meta.id + "/" + step.id, id = meta.id;
    store.visit(id, n);
    if (!kept.has(key)) kept.set(key, { guess: {}, count: {} });
    const st = kept.get(key), hash = /^#l-[^-]+-(\d+)-(\d+)$/.exec(location.hash);
    let at = Math.max(0, Math.min(cards.length - 1, hash && +hash[1] === n ? +hash[2] - 1 : 0)), scene = null;
    const goals = cards.flatMap((c) => c.goals || []), goalKey = (g) => step.id + "." + g, has = (g) => !!store.lesson(id).tasks[goalKey(g)];
    const to = (k, card) => linkTo(id, total, k, card), done = (k) => (k > total ? !!store.lesson(id).done : passed(id, def, k));
    const figName = `図${no}-${n}`;

    // やり直す: この節の途中の状態 (予想、図の状態) を捨てて、1枚目から開き直す。めあての丸は残る
    const again = () => { kept.delete(key); try { history.replaceState(history.state, "", to(n)); } catch {} M.rerender(); };

    /* 上の帯: 戻る、章の題、節の切りかえ、この節のカードの進み具合 */
    const segs = h("div.deck-segs", { role: "img" }, cards.map(() => h("i")));
    const ask = h("button.btn.sub.ask", { type: "button", hidden: true, onclick: () => M.ask.open({ meta, def, step, no }) }, "質問する");
    M.ask?.ready.then((ok) => (ask.hidden = !ok));
    const stepName = (k) => (k > total ? "確認テスト" : `${k}節 ${def.steps[k - 1].title}${def.steps[k - 1].deep ? "（発展）" : ""}`);
    const steps = () => h("nav.deck-steps", { "aria-label": "この章の節" }, Array.from({ length: total + 1 }, (_, i) => i + 1).map((k) => h("a", { href: to(k), class: done(k) ? "done" : null, "aria-current": k === n ? "step" : null, "aria-label": stepName(k), title: stepName(k) }, h("b", k > total ? "テスト" : k))));
    const mapBody = () => [
      h("p.leaf-q", M.phrase(meta.q)),
      def.keywords?.length && h("p.deck-keys", { "aria-label": "この章で出てくる言葉" }, def.keywords.map((k) => h("span", k))),
      h("ol.map-list", Array.from({ length: total + 1 }, (_, i) => i + 1).map((k) => h("li", h("a", { href: to(k), class: done(k) ? "done" : null, "aria-current": k === n ? "step" : null, onclick: (e) => e.currentTarget.closest("dialog")?.close() }, h("b", k > total ? "テ" : k), h("span", k > total ? "確認テスト" : def.steps[k - 1].title), h("small", k > total ? `${def.quiz.length}問` : def.steps[k - 1].deep ? "発展" : ""))))),
      h("h3", "この章でできるようになること"), h("ul.map-goals", def.goals.map((g) => h("li", g))),
      fig.push("この節を最初からやり直す", (e) => { e.currentTarget.closest("dialog")?.close(); again(); }, { quiet: true, icon: "replay" }),
    ];
    const map = h("button.deck-map", { type: "button", "aria-haspopup": "dialog", "aria-label": `この章の地図を開く（いま${n}節。全部で${total}節）`, onclick: () => leaf(`${no}章 ${meta.title}`, mapBody()) }, fig.icon("list"), `${n}/${total}節`);
    const top = h("header.deck-top", h("a.deck-back", { href: "#toc", "aria-label": "目次へ戻る" }, M.arrow(true)), h("p.deck-name", h("b", `${no}章`), h("span", meta.title)), store.live(steps, signal), h("div.deck-tools", platform(), ask, map), segs);

    /* カード */
    const kind = h("p.card-kind"), text = h("div.card-text"), picks = h("div.card-picks"), tools = h("div.card-tools"), goalsEl = h("ul.card-goals"), result = h("div.card-result", { role: "status" }), gotBox = h("div.card-got");
    const card = h("section.deck-card", { "aria-label": "カード" }, h("h1.sr", { tabindex: "-1" }, `${no}章 ${meta.title}、${stepName(n)}`), kind, text, picks, tools, goalsEl, result, gotBox);
    /* 舞台 */
    const body = h("div.stage-body", h("p.loading", { role: "status" }, "豆LLMを読み込んでいます"));
    const sheet = M.ink(h("div.stage-sheet", h("span.stage-name", { "aria-hidden": "true" }, h("b", figName), step.figure || ""), body), { seed: key });
    const stage = h("section.deck-stage", { "aria-label": `${figName} ${step.figure || step.title}` }, sheet);
    /* 戻ると次へ */
    const back = h("button.deck-go.back", { type: "button", onclick: () => move(-1) }, M.arrow(true)), next = h("button.deck-go", { type: "button", onclick: () => move(1) });
    const skip = step.deep && h("button.deck-skip", { type: "button", onclick: () => { location.hash = to(n + 1); } }, "発展の節です。飛ばして先へ進む");
    const nav = h("footer.deck-nav", back, next, skip);
    const rail = h("aside.deck-rail", { "aria-label": "この章の道のり" });
    const main = h("main.deck-main", rail, card, stage, nav);
    const root = h("div.deck.lesson", top, main); // lesson は、ほかの道具が章の画面を見分けるための名前

    const ready = (c) => (c.kind === "guess" ? st.guess[c.key] != null : (c.goals || []).every((g) => has(g.id)));
    const paintNav = () => {
      const c = cards[at], last = at === cards.length - 1, ok = ready(c);
      const locked = c.kind === "guess" && !ok; // 予想を選ぶまでは進めない (先に予想してから、本物の答えを見る)
      put(next, h("span", locked ? "札を選ぶと、進めます" : last ? (n === total ? "確認テストへ" : "次の節へ") : "次へ"), !locked && M.arrow());
      next.disabled = locked;
      next.classList.toggle("later", c.kind === "touch" && !ok); // めあてを済ませると濃くなる。済ませなくても進める
      back.setAttribute("aria-label", at ? "前のカードへ戻る" : n > 1 ? "前の節へ戻る" : "目次へ戻る");
      if (skip) skip.hidden = at !== 0;
    };
    const paintGoals = () => put(goalsEl, (cards[at].goals || []).map((g) => h("li", { class: has(g.id) ? "done" : null, "data-goal": g.id }, ring(), h("span", g.t), h("b", st.count[g.id] || ""), h("span.sr", has(g.id) ? "（できた）" : "（まだ）"))));
    /** 済んだめあてに丸を付ける (この画面で済ませたときも、ほかの端末で済ませた記録が届いたときも) */
    const syncGoals = () => { for (const li of goalsEl.children) if (has(li.dataset.goal) && !li.classList.contains("done")) { li.classList.add("done"); li.querySelector(".sr").textContent = "（できた）"; } paintNav(); };
    store.on(syncGoals, signal);
    const paintRail = () => put(rail,
      h("h2", M.phrase(meta.q)),
      def.keywords?.length && h("p.deck-keys", { "aria-label": "この章で出てくる言葉" }, def.keywords.map((k) => h("span", k))),
      h("ol", Array.from({ length: total + 1 }, (_, i) => i + 1).map((k) => h("li", h("a", { href: to(k), class: done(k) ? "done" : null, "aria-current": k === n ? "step" : null }, h("b", k > total ? "テ" : k), h("span", k > total ? "確認テスト" : def.steps[k - 1].title), k <= total && def.steps[k - 1].deep && h("small", "発展"), k === n && h("span.dots", { "aria-hidden": "true" }, cards.map((_, i) => h("i", { class: i <= at ? "done" : null }))))))),
      h("h3", "できるようになること"), h("ul", def.goals.map((g) => h("li", g))),
      fig.push("この節をやり直す", again, { quiet: true, icon: "replay" }));
    store.on(paintRail, signal);

    const ctx = {
      signal, state: st, tok: M.tok,
      model: (name) => M.model(name), records: () => M.records(),
      done(g) {
        if (signal.aborted) return;
        if (!goals.some((x) => x.id === g)) return void console.warn("知らないめあて", key, g);
        if (store.task(id, goalKey(g))) syncGoals();
      },
      count(g, t) { st.count[g] = t; const el = goalsEl.querySelector(`[data-goal="${g}"] b`); if (el) el.textContent = t; },
      result(...kids) { put(result, kids.length ? h("p", kids) : null); },
      tools(...kids) { put(tools, kids); },
      guess: (k) => st.guess[k],
      reveal(el) {
        requestAnimationFrame(() => {
          if (signal.aborted || !el?.isConnected || matchMedia("(min-width: 700px)").matches) return; // 幅が広いときは、カードは横にあるので隠れない
          const b = el.getBoundingClientRect(), cut = getComputedStyle(card).position === "sticky" ? card.getBoundingClientRect().top : innerHeight - nav.offsetHeight;
          if (b.bottom > cut - 8) scrollBy({ top: b.bottom - cut + 14, behavior: M.calm() ? "instant" : "smooth" });
        });
      },
      get at() { return at; },
      get card() { return cards[at]; },
    };

    const paintPicks = () => {
      const c = cards[at];
      if (c.kind !== "guess") return put(picks);
      put(picks, fig.picks({ options: c.options, picked: st.guess[c.key] ?? null, onPick: async (k) => {
        st.guess[c.key] = k; store.task(id, goalKey("guess-" + c.key));
        paintNav();
        try { await scene?.pick?.(c.key, k); } catch (e) { console.error(key, e); }
        if (!signal.aborted && cards[at] === c && (document.activeElement === document.body || picks.contains(document.activeElement))) next.focus({ preventScroll: true }); // 押せなくなった札から、次へ移す
      } }).el);
    };
    const paintGot = () => {
      const c = cards[at];
      put(gotBox, c.kind === "got" && [
        c.big && h("p.got-row", h("b", "大きなモデルでは", h("span.got-tag", { class: c.big.as }, h("i"), BIG[c.big.as])), h("span", { html: M.rich(c.big.t) })),
        c.work && h("p.got-row", h("b", "仕事では"), h("span", { html: M.rich(c.work) })),
        step.more && h("button.card-more", { type: "button", "aria-haspopup": "dialog", onclick: () => leaf("もう一歩：" + step.more.title, h("div.prose", { html: M.rich(step.more.html) })) }, "もう一歩：" + step.more.title),
      ]);
    };

    function show(i, { from } = {}) {
      at = i;
      const c = cards[i];
      root.dataset.kind = c.kind;
      [...segs.children].forEach((e, k) => (e.className = k < i ? "done" : k === i ? "on" : ""));
      segs.setAttribute("aria-label", `この節のカード${cards.length}枚のうち、${i + 1}枚目`);
      put(kind, fig.icon(c.kind), h("span", KIND[c.kind]), step.deep && h("span.deep", "発展"), h("span.of", { "aria-label": `${cards.length}枚のうち${i + 1}枚目` }, `${i + 1}/${cards.length}`));
      const say = h("p.card-say", { tabindex: "-1", html: M.rich(c.say) });
      put(text, i === 0 && [n === 1 && h("p.card-q", `${no}章の問い：${meta.q}`), h("h2.card-title", M.phrase(step.title))], say, c.sub && h("p.card-sub", { html: M.rich(c.sub) }));
      put(result); put(tools);
      paintPicks(); paintGoals(); paintGot(); paintNav(); paintRail();
      if (c.kind === "got") store.task(id, goalKey("got")); // 節を終えた印
      if (from != null && !M.calm()) { card.style.setProperty("--from", (i >= from ? 16 : -16) + "px"); for (const e of [text, picks, tools, goalsEl, result, gotBox]) { e.classList.remove("card-in"); void e.offsetWidth; e.classList.add("card-in"); } }
      try { history.replaceState(history.state, "", to(n, i + 1)); } catch {}
      if (scene) Promise.resolve().then(() => scene.to(i, { from })).catch((e) => console.error(key, e));
      if (from != null) { scrollTo({ top: 0, behavior: "instant" }); say.focus({ preventScroll: true }); } // 読み上げは、新しいカードの文から始まる
    }
    function move(d) {
      const i = at + d;
      if (i < 0) { location.hash = n > 1 ? to(n - 1, def.steps[n - 2].cards?.length) : "#toc"; return; }
      if (i >= cards.length) { location.hash = to(n + 1); return; }
      show(i, { from: at });
    }
    // 左右の矢印キーで前後へ。つまみや選ぶ部品の中では、その部品の動きを優先する
    addEventListener("keydown", (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || document.querySelector("dialog[open], .drawer, .pop")) return;
      if (e.target.closest?.("input, textarea, select, [role=radio], [role=radiogroup], [role=slider], [contenteditable], svg[tabindex]")) return;
      if (e.key === "ArrowRight" && !next.disabled) { e.preventDefault(); move(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
    }, { signal });

    // カードの高さを知らせる。幅が広いとき、戻ると次へをカードのすぐ下に貼り付けるのに使う
    const watch = new ResizeObserver(() => root.style.setProperty("--card-h", card.offsetHeight + "px"));
    watch.observe(card);
    signal.addEventListener("abort", () => watch.disconnect(), { once: true });

    show(at);
    (async () => {
      await M.frame();
      try {
        scene = await step.scene(ctx);
        if (signal.aborted) return;
        put(body, scene.el);
        await scene.to(at, {});
        stage.dataset.ready = "1";
      } catch (e) {
        if (signal.aborted) return;
        console.error(key, e);
        put(body, h("div.trouble", h("p", "この図を始められませんでした。もう一度試すか、先へ進んでください。"), fig.push("もう一度試す", () => M.rerender(), { quiet: true, icon: "replay" })));
      }
    })();
    return root;
  }

  /* ------------------------------------------------ 章の画面を包む */

  /** 確認テストを解き終えると現れる場所に、「あす使うなら」を出す (章に tomorrow があるとき) */
  const afterTest = (el, def) => {
    const slot = el?.querySelector?.(".exam > div.after");
    if (!slot || !def.tomorrow?.length) return;
    slot.classList.add("tomorrow");
    put(slot, h("h2", "あす使うなら"), h("ol", def.tomorrow.map((t) => h("li", { html: M.rich(t) }))));
  };

  const lesson0 = M.pages.lesson;
  M.pages.lesson = async (arg, env) => {
    const meta = M.meta(arg.id), def = await M.lessonDef(arg.id);
    if (env.signal.aborted) return;
    const total = def.steps.length, test = arg.at === "test" || +arg.at > total, n = test ? total + 1 : Math.min(total, Math.max(1, +arg.at || 1));
    if (!test && def.steps[n - 1].cards) return deckPage({ meta, def, no: M.flat.indexOf(meta) + 1, n }, env);
    const el = await lesson0(arg, env);
    if (test) afterTest(el, def);
    return el;
  };
})((globalThis.Mame ??= {}));
