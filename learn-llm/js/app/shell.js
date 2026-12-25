/* 画面の行き来と、表紙・章の画面。 */
(function (M) {
  "use strict";
  const { h, s, put, ui, store } = M;
  const app = document.getElementById("app");
  M.pages ??= {};

  /* ------------------------------------------------ 共通の部品 */

  const arrow = (back) => s("svg", { class: "arrow", viewBox: "0 0 18 14", "aria-hidden": "true" }, s("path", { d: back ? "M17 7H2M7.5 1.5L2 7l5.500 5.500" : "M1 7h15M10.500 1.500L16 7l-5.500 5.500" }));
  M.arrow = arrow;

  /** 進んだぶんだけ藍になる赤青鉛筆 */
  M.pencil = (ratio, label) => {
    const tip = (cls, flip) => s("svg", { viewBox: "0 0 40 20", preserveAspectRatio: "none", style: flip ? { transform: "scaleX(-1)" } : null },
      s("path.wood", { d: "M0 10 40 0v20z" }), s("path", { class: cls, d: "M0 10 12.500 6.900c1.800 2 1.800 4.200 0 6.200zM40 0c-8 .6-8 5.800-3 6.800-7 .8-7 5.600 0 6.400-5 1-5 6.200 3 6.800z" }));
    const done = h("i.done", { style: { "--done": (ratio * 100).toFixed(2) + "%" } });
    const el = h("div.pencil", { role: "img", "aria-label": label }, tip("blue"), h("div.pencil-body", done, h("i.rest")), tip("red", true));
    el.set = (r, t) => { done.style.setProperty("--done", (r * 100).toFixed(2) + "%"); if (t) el.setAttribute("aria-label", t); };
    return el;
  };

  /** 公開ページだけに出る、claude.ai の「コメント」と「共有」。ほかの場所では部品が定義されず、場所も取らない */
  const platform = () => h("span.platform", h("claude-comment"), h("claude-share"));
  const NAV = [["", "目次"], ["review", "復習"], ["play", "実験台"], ["words", "用語集"], ["record", "記録"]];
  M.topBar = (here) => {
    // 記録が届くたびに入れかえるので、0問のときも置いておき、隠す
    const count = () => { const due = store.due().length; return h("span.count", { hidden: !due, "aria-label": `${due}問` }, due); };
    return h("header.site-top", h("a.brand", { href: "#" }, "さわってわかるLLM"), h("nav", { "aria-label": "画面" }, NAV.map(([k, t]) => h("a", { href: "#" + (k || "toc"), "aria-current": k === here ? "page" : null }, t, k === "review" && store.live(count, ctl?.signal)))), platform());
  };
  /** 章以外の画面の外枠 */
  M.frameOf = (here, title, lead, ...body) => h("div.page", M.topBar(here), h("main.page-body", h("div.page-head", h("h1", { tabindex: "-1" }, title), lead && h("p", lead)), body));

  /* ------------------------------------------------ 表紙 */

  /** 分の数を「40分」「2時間40分」のように書く。1時間を超えたら10分きざみに丸める */
  const span = (min) => { if (min <= 60) return `${min}分`; const t = Math.round(min / 10) * 10, rest = t % 60; return `${Math.floor(t / 60)}時間${rest ? rest + "分" : ""}`; };

  const state = (l, i) => {
    const r = store.lesson(l.id);
    if (r.done) return [r.score >= r.total && r.total ? M.hanamaru(58) : h("span", M.mark(true, 34), h("br"), r.total ? `${r.score}/${r.total}` : ""), h("span.sr", "終了")];
    if (r.at) return h("span.now", "途中");
    return `${l.min}分`;
  };
  M.pages.home = (_, { signal }) => {
    const go = () => {
      const last = store.state.last && M.meta(store.state.last), open = last && !store.lesson(last.id).done ? last : M.flat.find((l) => !store.lesson(l.id).done);
      return open ? h("a.btn.light", { href: linkTo(open.id) }, store.done() || store.lesson(open.id).at ? `続きから：${open.title}` : "1章から始める") : h("a.btn.light", { href: "#test" }, "総合テストを受ける");
    };
    const progress = () => {
      const n = store.done(), all = M.flat.length;
      return h("section.progress", { "aria-label": "進み具合" }, M.pencil(n / all, `${all}章のうち${n}章が終わりました`), h("p", h("span", n ? `${n}章を終えました` : "読み終えると、赤が青に変わっていきます"), h("span", n < all ? `残り${all - n}章・約${span(M.flat.filter((l) => !store.lesson(l.id).done).reduce((a, l) => a + l.min, 0))}` : "全章が終わりました")));
    };
    const toc = () => h("div.wrap", { id: "toc" }, M.course.map((p) => h("section.part", h("div.part-head", h("h2", p.title), h("p", p.lead)), h("ol", p.lessons.map((l) => h("li", h("a.entry", { href: linkTo(l.id) }, M.icon(l.id), h("h3", h("span", `${M.flat.findIndex((x) => x.id === l.id) + 1} ${l.title}`)), h("p.entry-q", M.phrase(l.q)), h("div.entry-state", state(l)))))))));
    const slot = h("div.paper", h("p.loading", { role: "status" }, "豆LLMを読み込んでいます"));
    (async () => {
      await M.frame();
      try {
        const model = await M.model("base");
        if (signal.aborted) return;
        put(slot, M.machine({ tok: M.tok, model, start: "ある日、太郎は" }).el);
      } catch (e) { put(slot, h("p", "豆LLMを読み込めませんでした。ページを開き直してください。")); console.error(e); }
    })();
    const facts = [["重み（覚えるための数）", "387,744個"], ["語彙", "448種類"], ["一度に読める長さ", "128トークン"], ["読んだ文章", "約7万編・739万字"], ["ファイルの大きさ", "524 KB"]];
    return h("div.home",
      h("div.hero.on-field", M.topBar(""), h("div.hero-grid",
        h("div.hero-copy", h("h1", { tabindex: "-1" }, h("span", "さわって"), h("span", "わかる"), h("span", "LLM")),
          h("p", "ChatGPTやClaudeの土台である大規模言語モデル（LLM）を、手を動かして理解する教材です。白い紙の上では、小さいけれど本物の言語モデル「豆LLM」が動いています。棒を押すと、選んだ一片が続きになります。"),
          h("div.row", store.live(go, signal), h("a.btn.line", { href: "#toc" }, "目次を見る"))),
        slot)),
      h("main",
        store.live(progress, signal), store.live(toc, signal),
        h("div.wrap", h("div.links",
          h("a", { href: "#play" }, h("h3", "実験台"), h("p", "豆LLMに好きな文を書かせ、設定を変え、中の計算をのぞけます。")),
          h("a", { href: "#review" }, h("h3", "復習"), h("p", "解いた問題を、忘れかけたころにもう一度出します。")),
          h("a", { href: "#words" }, h("h3", "用語集"), h("p", "本文で点線が付いた言葉を、まとめて引けます。")),
          h("a", { href: "#test" }, h("h3", "総合テスト"), h("p", "全章から20問。どの章を読み直すとよいかが分かります。"))))),
      h("footer.band", h("div.band-grid", h("div.band-copy", h("h2", "豆LLM"), h("p", "この教材のために、一から学習させた言語モデルです。計算はすべて、いま開いているこの画面の中で行います。計算の骨組みはChatGPTやClaudeと同じですが、知っているのは「豆の村」の16人の暮らしと、短いお話の書き方だけです。"), h("p", "小さいので、間違えます。間違え方にも、大きなモデルと同じ理由があります。")),
        h("dl", facts.flatMap(([a, b]) => [h("dt", a), h("dd", b)])))));
  };

  const linkTo = (id) => { const r = store.lesson(id); return `#l-${id}` + (!r.done && r.now > 1 ? "-" + r.now : ""); };
  M.linkTo = linkTo;

  /* ------------------------------------------------ 章の画面 */

  const kept = new Map(); // 実験の途中の状態。画面を行き来しても残す

  function labBox(def, meta, step, onTask, outer) {
    const key = meta.id + "/" + step.id, root = h("div.lab");
    let ctl;
    const run = async () => {
      ctl?.abort();
      ctl = new AbortController();
      outer.addEventListener("abort", () => ctl.abort(), { once: true });
      const signal = ctl.signal;
      if (!kept.has(key)) kept.set(key, {});
      put(root);
      const ctx = {
        signal, state: kept.get(key), tok: M.tok,
        done: (t) => !signal.aborted && onTask(t),
        model: (name) => ui.wait(root, M.model(name)),
        records: () => ui.wait(root, M.records(), "記録を読み込んでいます"),
      };
      try { await step.lab(root, ctx); } catch (e) {
        if (signal.aborted) return;
        console.error(key, e);
        put(root, h("div.trouble", h("p", "この実験を始められませんでした。もう一度試すか、先へ進んでください。"), ui.button("もう一度試す", run, { kind: "sub" })));
      }
    };
    run();
    const paper = h("div.paper");
    // 紙が伸びて画面に入りきらなくなると、貼り付く位置が上へずれて、押した所が隠れる。ずれた分だけ本文を送り、紙を同じ場所に見せる
    let seen;
    const top = () => paper.getBoundingClientRect().top, note = () => { seen = top(); };
    addEventListener("scroll", note, { passive: true, signal: outer });
    new ResizeObserver(() => {
      const was = seen;
      paper.style.setProperty("--paper-h", paper.offsetHeight + "px");
      if (was >= 0 && top() < was - 1) {
        paper.style.position = "static";
        scrollBy({ top: top() - was, behavior: "instant" });
        paper.style.position = "";
      }
      note();
    }).observe(paper);
    return h("section.desk", { "aria-label": "実験" }, M.put(paper, h("div.desk-head", h("h3", step.labTitle || "実験"), ui.button("やり直す", () => { kept.set(key, {}); run(); }, { kind: "ghost" })), root));
  }

  function taskList(meta, step, onAll) {
    if (!step.tasks?.length) return null;
    const key = (t) => step.id + "." + t, has = (t) => store.lesson(meta.id).tasks[key(t)];
    const li = Object.fromEntries(step.tasks.map((t) => [t.id, h("li", { class: has(t.id) ? "done" : null }, s("svg", { class: "ring", viewBox: "0 0 34 34", "aria-hidden": "true" }, s("circle", { cx: 17, cy: 17, r: 11 }), s("path", { pathLength: 100, d: "M21 4.500C11 3 4 10 5 19c1 8 9 12 17 9 8-3 10-13 5-19-4-4-10-5-15-1" })), h("span", { html: M.rich(t.text) }, h("span.sr", has(t.id) ? "（できた）" : "")))]));
    return {
      el: h("section.tasks", h("h3", "やってみよう"), h("ul", Object.values(li))),
      tick(t) {
        if (!li[t]) { console.warn("知らない課題", step.id, t); return; }
        if (!store.task(meta.id, key(t))) return;
        li[t].classList.add("done");
        li[t].querySelector(".sr").textContent = "（できた）";
        if (step.tasks.every((x) => has(x.id))) onAll();
      },
      /** 届いた記録に合わせる。ほかの端末で済ませた課題には丸を付け、消された課題からは外す。開いた要点は閉じない */
      sync() {
        const news = step.tasks.filter((t) => !!has(t.id) !== li[t.id].classList.contains("done"));
        news.forEach((t) => { li[t.id].classList.toggle("done", !!has(t.id)); li[t.id].querySelector(".sr").textContent = has(t.id) ? "（できた）" : ""; });
        if (news.length && this.all) onAll();
      },
      get all() { return step.tasks.every((x) => has(x.id)); },
    };
  }

  function pointBox(step, open) {
    if (!step.point) return null;
    const el = h("section.point"), show = () => { el.classList.remove("closed"); put(el, h("h3", "わかったこと"), h("div.prose", { html: M.rich(step.point) })); };
    if (open) show();
    else { el.classList.add("closed"); put(el, h("h3", "わかったこと"), h("p.note", "「やってみよう」を終えると、ここに要点が出ます。"), h("div", ui.button("先に読む", show, { kind: "ghost" }))); }
    return { el, show };
  }

  M.moreBox = (more) => more && h("details.more", h("summary", h("b", M.phrase(more.title)), h("span", "もう一歩")), h("div.prose", { html: M.rich(more.html) }));

  M.pages.lesson = async ({ id, at }, scr) => {
    const { signal } = scr, meta = M.meta(id), no = M.flat.indexOf(M.flat.find((l) => l.id === id)) + 1, def = await M.lessonDef(id);
    if (signal.aborted) return; // 待つあいだに、ほかの画面へ移った。記録にも画面にも触らない
    const total = def.steps.length;
    const test = at === "test" || +at > total, n = test ? total + 1 : Math.min(total, Math.max(1, +at || 1)), step = def.steps[n - 1];
    store.visit(id, n);
    const to = (k) => `#l-${id}-${k > total ? "test" : k}`, passed = (k) => (k > total ? store.lesson(id).done : store.lesson(id).step > k && (def.steps[k - 1].tasks || []).every((t) => store.lesson(id).tasks[def.steps[k - 1].id + "." + t.id]));
    scr.ask = () => M.ask.open({ meta, def, step, no });
    const ask = h("button.btn.sub.ask", { type: "button", hidden: true, onclick: scr.ask }, "質問する");
    M.ask?.ready.then((ok) => (ask.hidden = !ok));
    const bar = h("header.lesson-bar", h("a.back", { href: "#toc", "aria-label": "目次へ戻る" }, arrow(true), h("span", "目次")), h("p.name", `${no} ${meta.title}`), h("div.bar-tools", platform(), ask), M.pencil((n - 1) / total, `この章の${Math.round(((n - 1) / total) * 100)}%`));
    const dots = () => h("nav.dots", { "aria-label": "この章の節" }, Array.from({ length: total + 1 }, (_, i) => i + 1).map((k) => h("a", { href: to(k), class: [passed(k) && "done", k > total && "test"].filter(Boolean).join(" ") || null, "aria-current": k === n ? "step" : null, "aria-label": k > total ? "確認テスト" : `${k}節 ${def.steps[k - 1].title}`, title: k > total ? "確認テスト" : def.steps[k - 1].title }, k > total ? "テスト" : k)));
    const nav = h("footer.step-nav", { class: n === total ? "last" : null }, n > 1 ? h("a.btn.sub.prev", { href: to(n - 1), "aria-label": "前の節へ戻る" }, arrow(true), h("span", "戻る")) : h("a.btn.sub.prev", { href: "#toc" }, "目次"), store.live(dots, signal), n <= total ? h("a.btn.main", { href: to(n + 1) }, n === total ? "テストへ" : "次へ", arrow()) : h("a.btn.sub", { href: "#toc" }, "目次へ"));

    let body;
    if (test) body = M.exam(meta, def, no, scr.kept?.sheet);
    else {
      let point;
      const tasks = taskList(meta, step, () => point?.show());
      point = pointBox(step, !tasks || tasks.all);
      store.on(() => tasks?.sync(), signal);
      const head = n === 1 && h("div.chapter", M.icon(id), h("h1", { tabindex: "-1", "aria-label": meta.q }, M.phrase(meta.q)), h("div.goals", h("h2", "この章のめあて"), h("ul", def.goals.map((g) => h("li", g)))));
      body = h("main.step", { class: step.lab ? null : "plain" },
        h("div.step-main", head, h("h2", { tabindex: "-1", "aria-label": step.title }, M.phrase(step.title)), h("div.prose", { html: M.rich(step.text) }), tasks?.el),
        step.lab && labBox(def, meta, step, (t) => tasks?.tick(t), signal),
        h("div.step-after", point?.el, M.moreBox(step.more)));
    }
    return h("div.lesson", bar, body, nav);
  };

  /* ------------------------------------------------ 行き来 */

  const parse = () => {
    let k = "";
    try { k = decodeURIComponent(location.hash.slice(1)); } catch {}
    if (k.startsWith("l-")) { const [, id, at] = k.split("-"); if (M.meta(id)) return { page: "lesson", arg: { id, at } }; }
    if (k === "" || k === "toc") return { page: "home", toc: k === "toc" };
    const [name, ...rest] = k.split("-");
    return Object.hasOwn(M.pages, name) && name !== "lesson" && name !== "home" ? { page: name, arg: rest.join("-") } : { page: "home" };
  };
  let ctl, first = true, shown;
  let screen = null; // いま出ている画面。{ at: 描いたときの #, kept: 組み立てに使った写し, ask: 質問を開く手だて, more: 画面ごとに引き継ぐものを出す関数 }。まだ描いていないか、読み込めなかったときは null
  let touched = false; // 描いてから、学ぶ人が画面に触れたか
  async function render() {
    const at = location.hash, to = parse(), same = shown === "home" && to.page === "home";
    ui.tip.hide(); M.closePop?.();
    if (!same) {
      ctl?.abort();
      ctl = new AbortController();
      // ページに渡すもの。signal: ほかの画面へ移ると止まる / kept: 引き継いだ写し。答案 (sheet) と画面ごとの追加 (more) は、組み立てるときに使う。ページは ask と more を足せる
      const scr = { at, signal: ctl.signal, kept: pending?.at === at ? pending : null };
      let el, ok = true;
      try { el = await M.pages[to.page](to.arg, scr); } catch (e) {
        console.error(e); ok = false;
        el = M.frameOf("", "読み込めませんでした", "通信が切れたか、ファイルが足りないようです。", h("div", ui.button("もう一度開く", () => render())));
      }
      if (scr.signal.aborted) return;
      shown = ok ? to.page : null; screen = ok ? scr : null; touched = false;
      put(app, el);
      document.title = to.page === "lesson" ? `${M.meta(to.arg.id).title} | さわってわかるLLM` : "さわってわかるLLM";
      scrollTo(0, 0);
      if (!first) app.querySelector("h1, h2")?.focus({ preventScroll: true });
    } else screen.at = at; // 表紙の中だけの移動
    if (to.toc) document.getElementById("toc")?.scrollIntoView({ behavior: first || M.calm() ? "auto" : "smooth" });
    else if (same) scrollTo({ top: 0, behavior: M.calm() ? "auto" : "smooth" });
    first = false;
    restore();
  }
  /** いまの画面を作り直す */
  const redraw = () => { shown = null; return render(); };

  /* ------------------------------------------------ 読み直しても続きから

     打ちかけの文、解きかけの答案、質問のやり取り、読んでいた位置を、読み直しても引き継ぐ。
     公開したページで新しい版が出たときは claude.hot が運ぶ。それが働かない読み直しと、端末が裏で画面を捨てたときのために、離れるときにも写しを置く。
     写し = { at: 画面の #, y: 位置, text: 欄の文, sheet: 答案, more: 画面ごとの追加, draft: 開いていた質問の欄, talks と drafts: 章ごとのやり取りと打ちかけの質問 }
     決まりは3つ。
     1. 写すのは、描き終えた画面のもの。次の画面を待っているあいだは、まだ前の画面の写しになる
     2. 受け取った写しは、画面に戻し終えるまで持っておく (pending)。その前に離れるときは、戻していない分をそのまま次へ渡す
     3. 新しいものが勝つ。あとから届いた写しは前の写しに勝ち、学ぶ人がいま打った文や送った位置は、どの写しにも勝つ */
  const hot = globalThis.claude?.hot, typed = () => [...app.querySelectorAll("textarea, .field input")];
  let pending = null; // 受け取った写しのうち、まだ画面に戻していない分
  let restoring = null; // いま戻している写し
  let giving = false; // こちらが欄に文を戻している最中
  const edited = new WeakSet(); // 学ぶ人が打った欄
  document.addEventListener("input", (e) => { if (!giving) edited.add(e.target); }, true);
  for (const e of ["wheel", "touchmove", "pointerdown", "keydown"]) addEventListener(e, () => { touched = true; }, { capture: true, passive: true });

  const snapshot = () => {
    const d = { ...M.ask.take(), ...pending };
    if (!screen || (pending && pending.at !== screen.at)) return d; // 描く前か、読み込めなかった画面。受け取った写しを、そのまま次へ渡す
    const now = typed(), was = pending?.text;
    return { at: screen.at, y: scrollY, sheet: M.openSheet(), more: screen.more?.() ?? null, ...d, text: was?.length === now.length ? now.map((e, i) => (edited.has(e) ? e.value : was[i])) : was ?? now.map((e) => e.value) };
  };
  const KEEP = "sawatte-llm-keep";
  let left = "";
  const stash = () => { try { const s = JSON.stringify(snapshot()); if (s !== left) sessionStorage.setItem(KEEP, (left = s)); } catch {} };
  const stashed = () => { try { const d = JSON.parse(sessionStorage.getItem(KEEP)); sessionStorage.removeItem(KEEP); return d; } catch { return null; } };

  /** 写しを受け取る。あとから届いたものが新しいので、前の写しの残りは捨てる */
  function resume(got) {
    if (!got || typeof got !== "object") return;
    // 前の版の写しには、章ごとの打ちかけがない。開いていた欄の文を、その章のものとして渡す
    const chapter = /^#l-([^-]+)/.exec(got.at)?.[1];
    M.ask.give({ talks: got.talks, drafts: got.drafts ?? (chapter && typeof got.draft === "string" ? [[chapter, got.draft]] : null) });
    if (typeof got.at !== "string") return; // 画面の写しは入っていない
    const d = { at: got.at };
    if (typeof got.y === "number") d.y = got.y;
    if (Array.isArray(got.text) && got.text.every((t) => typeof t === "string")) d.text = got.text;
    if (typeof got.sheet?.title === "string" && Array.isArray(got.sheet.marks) && Array.isArray(got.sheet.cards) && got.sheet.cards.every((c) => typeof c === "string")) d.sheet = got.sheet;
    if (got.more && typeof got.more === "object") d.more = got.more;
    if (typeof got.draft === "string") d.draft = got.draft;
    pending = d.at === location.hash ? d : null; // ほかの画面の写しは使わない
    restore();
  }
  /** 受け取った写しのうち、まだ戻していない分を、いまの画面に戻す。描き終えるたびと、写しが届くたびに呼ぶ */
  async function restore() {
    const d = pending;
    if (!d || screen?.at !== d.at || restoring === d) return;
    // 答案と画面ごとの追加は、組み立てるときに渡す。まだ渡していなくて、画面の中身とも違えば、描き直す (描き終えると、またここへ来る)
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (screen.kept !== d && ((d.sheet && !same(d.sheet, M.openSheet())) || (d.more && !same(d.more, screen.more?.())))) return void redraw();
    restoring = d;
    try {
      const mine = () => pending === d; // 新しい写しが届くか、ほかの画面へ移るか、画面を作り直すと、ここで止まる
      const until = async (ok, most = Infinity) => { for (let i = 0; mine() && !ok() && i < most; i++) await M.sleep(100); return mine(); };
      const drawer = reopen(d, mine);
      if (!(await until(() => !app.querySelector(".loading")))) return;
      delete d.sheet; delete d.more; // 読み込みが済めば、画面が自分で持っている
      if (d.y != null && !touched) scrollTo(0, d.y);
      delete d.y;
      // Claude を使う欄は遅れて出るので、欄の数がそろうまで待つ (10秒まで)
      if (d.text && !(await until(() => typed().length >= d.text.length, 100))) return;
      const now = typed();
      if (d.text?.length === now.length) {
        giving = true;
        try { now.forEach((e, i) => { if (!edited.has(e) && e.value !== d.text[i]) { e.value = d.text[i]; e.dispatchEvent(new Event("input", { bubbles: true })); } }); } finally { giving = false; }
      }
      delete d.text;
      await drawer;
      if (mine()) pending = null;
    } finally { if (restoring === d) restoring = null; }
  }
  /** 質問の引き出しを開いていた画面なら、もう一度開く。打ちかけの文は、ask.js が章ごとに覚えている */
  async function reopen(d, mine) {
    if (d.draft == null) return;
    const ok = await M.ask.ready;
    if (!mine()) return; // 待つあいだに、ほかの画面へ移った
    if (ok && M.ask.take().draft == null) screen?.ask?.();
    delete d.draft;
  }
  M.start = () => {
    addEventListener("hashchange", () => { if (pending?.at !== location.hash) pending = null; render(); });
    resume(stashed()); // 最初に描く前に受け取る。答案は、初めから続きの形で組み立てられる
    render();
    store.connect();
    // 新しい版は、古い版が消える前に裏で開き始める。古い版があとから置いた写しも受け取る
    addEventListener("storage", (e) => { if (e.key === KEEP && e.newValue && performance.now() < 3e4) resume(stashed()); });
    addEventListener("pagehide", stash);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stash(); });
    hot?.snapshot?.(snapshot);
    hot?.ready?.(resume);
  };
  /** 学ぶ人の求めで、いまの画面を初めから作り直す。前の写しの残りは使わない */
  M.rerender = () => { pending = null; redraw(); };
})((globalThis.Mame ??= {}));
