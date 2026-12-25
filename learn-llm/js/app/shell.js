/* 画面の行き来。どの画面にも共通の上の帯と、読み直したときの引き継ぎ。表紙は home.js、章は deck.js、ほかの画面はそれぞれのファイルにある。 */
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

  const linkTo = (id) => { const r = store.lesson(id); return `#l-${id}` + (!r.done && r.now > 1 ? "-" + r.now : ""); };
  M.linkTo = linkTo;

  /* ------------------------------------------------ 行き来 */

  const parse = () => {
    let k = "";
    try { k = decodeURIComponent(location.hash.slice(1)); } catch {}
    if (k.startsWith("l-")) { const [, id, at] = k.split("-"); if (M.meta(id)) return { page: "lesson", arg: { id, at } }; }
    if (/^(toc(-\d)?)?$/.test(k)) return { page: "home", toc: k };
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
    if (to.toc) (document.getElementById(to.toc) || document.getElementById("toc"))?.scrollIntoView({ behavior: first || M.calm() ? "auto" : "smooth" });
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
