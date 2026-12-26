/* 学習の記録。まずブラウザ (localStorage) に置き、公開ページでは本人だけの保存場所 (db) にも写す。
   どちらも使えない場所では、開いている間だけ覚えておく。 */
(function (M) {
  "use strict";
  const KEY = "sawatte-llm-v1", GAP = [1, 3, 7, 14, 30, 60];
  const blank = () => ({ v: 1, lessons: {}, cards: {}, last: null, at: 0 });
  let st = blank(), remote = null, busy = false, dirty = false;
  let sure = false; // 保存場所に、自分の記録が本当に書けている
  let stop = null; // 保存場所からの知らせを止める
  const subs = new Set(), wipes = new Set();
  const read = (text) => { try { const s = JSON.parse(text ?? localStorage.getItem(KEY)); return s?.v === 1 ? s : null; } catch { return null; } };
  /** ブラウザーに書く。書けたら true。書けない設定や、いっぱいのときは false */
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch { return false; } };

  /** 章の記録を始めた時刻。この項目のない古い記録では、最後に触った時刻で代える */
  const born = (x) => x.from ?? x.at ?? 0;
  /** 記録の中の、章や問題の並び。壊れた項目は飛ばす */
  const rows = (o) => Object.entries(o || {}).filter(([, x]) => x && typeof x === "object");
  /** 写しを取り、数のはずの項目が数でなければ、代わりの値にする (壊れた記録で「NaN問」と出ないように) */
  const sound = (x, base) => { const y = { ...x }; for (const k in base) if (!Number.isFinite(y[k])) y[k] = base[k]; return y; };
  const LESSON = { step: 0, done: 0, score: -1, total: 0, at: 0 }, CARD = { box: 0, seen: 0, ok: 0, due: 0, at: 0 };
  /** 2つの記録を合わせる。進んでいる方、新しい方を残す。「すべて消す」より前に始めた章と、前に答えた問題は捨てる */
  function merge(a, b) {
    const out = { ...blank(), last: (a.at || 0) >= (b.at || 0) ? a.last : b.last, at: Math.max(a.at || 0, b.at || 0), reset: Math.max(a.reset || 0, b.reset || 0) };
    for (const src of [a, b]) {
      for (const [k, x] of rows(src.lessons)) {
        if (born(x) < out.reset) continue; // 消す前に始めた章は、あとで開いただけでは戻さない
        const y = out.lessons[k];
        // db から読んだ記録は書きかえられないので、中の tasks まで写しを取る
        out.lessons[k] = !y ? { ...sound(x, LESSON), tasks: { ...x.tasks }, from: born(x) } : { step: Math.max(x.step || 0, y.step || 0), tasks: { ...y.tasks, ...x.tasks }, done: Math.min(x.done || y.done || 0, y.done || x.done || 0), score: Math.max(x.score ?? -1, y.score ?? -1), total: Math.max(x.total || 0, y.total || 0), now: ((x.at || 0) > (y.at || 0) ? x : y).now, at: Math.max(x.at || 0, y.at || 0), from: Math.min(born(x), born(y)) };
      }
      for (const [k, x] of rows(src.cards)) if ((x.at || 0) >= out.reset && (!out.cards[k] || x.at > out.cards[k].at)) { const c = (out.cards[k] = sound(x, CARD)); c.box = Math.max(0, Math.min(GAP.length - 1, Math.floor(c.box))); }
    }
    if (!out.lessons[out.last]) out.last = null; // 「続きから」の章が消えていれば、忘れる
    return out;
  }
  st = merge(read() || blank(), blank()); // 古い形の記録にも、始めた時刻を付けておく
  /** 並び順だけの違いを無視して比べるための文字列 */
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
  /** よそで進めた記録を合わせる。新しいことがあれば true */
  function take(theirs) {
    if (!theirs) return false;
    const before = canon(st), reset = st.reset || 0;
    st = merge(st, theirs);
    if ((st.reset || 0) > reset) wipes.forEach((f) => f()); // よそで「すべて消す」が押されていた
    return canon(st) !== before;
  }
  const tell = () => subs.forEach((f) => f());
  /** 記録に付ける時刻。時計が戻っても、「すべて消す」の時刻や、前に付けた時刻 (was) より前にはしない */
  const clock = (was = 0) => Math.max(Date.now(), st.reset || 0, was + 1);
  function save() {
    st.at = clock(st.at);
    take(read()); // 別のタブで進めた分を消さないように、合わせてから書く
    write();
    push();
  }
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    const theirs = read(e.newValue), news = take(theirs);
    if (theirs && canon(st) !== canon(theirs)) write(); // ほぼ同時に書いて、こちらの分が上書きされたときは、合わせたものを書き戻す
    if (news) tell();
  });
  let timer;
  function push() { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 1500); }
  async function flush() {
    if (!remote || busy || !dirty) return;
    busy = true; dirty = false;
    try {
      await remote.set(JSON.parse(JSON.stringify(st)));
      if (!sure) { sure = true; tell(); }
    } catch (e) {
      if (e?.code === "unavailable" || e?.code === "resource_exhausted") dirty = true; // つながらないだけ。あとでもう一度送る
      else lose(); // 書く権限がない
    }
    busy = false;
    if (dirty && remote) { clearTimeout(timer); timer = setTimeout(flush, 15000); }
  }
  /** 保存場所を使うのをやめる。写せていないことが、記録の画面にも伝わる */
  function lose() { remote = null; sure = false; stop?.(); tell(); }
  /** 公開ページだけ: 本人の保存場所とつなぐ。先に読んで合わせてから書く */
  async function connect() {
    if (!globalThis.claude?.use) return;
    try {
      const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
      const uid = db && user && (await user.id());
      if (!uid) return;
      const doc = db.doc(`data/users/${uid}/progress`);
      stop = doc.onSnapshot((snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        const theirs = snap.exists ? snap.data() : null, first = !remote, was = sure, news = take(theirs);
        remote = doc;
        sure ||= snap.exists; // 自分の記録が置いてあれば、前に書けている。まだなければ、1度書けるまでは「写している」と言わない
        if (news) write();
        if (news || first || was !== sure) tell();
        // つながった最初に、手元にしかない記録を送る。つながらない間に「すべて消す」をしたことも、ここで伝える
        const mine = (st.reset || 0) > (theirs?.reset || 0) || Object.keys(st.lessons).length + Object.keys(st.cards).length > 0;
        if (first && mine && canon([st.lessons, st.cards, st.reset || 0]) !== canon([theirs?.lessons, theirs?.cards, theirs?.reset || 0])) push();
      }, lose);
    } catch {}
  }

  const L = (id) => (st.lessons[id] ??= { step: 0, tasks: {}, done: 0, score: -1, total: 0, at: 0, from: clock() });
  M.store = {
    get state() { return st; },
    get synced() { return !!remote && sure; },
    lesson: (id) => st.lessons[id] || { step: 0, tasks: {}, done: 0, score: -1, total: 0 },
    visit(id, step) { const l = L(id); l.step = Math.max(l.step, step); l.now = step; l.at = clock(l.at); st.last = id; save(); },
    task(id, key) { const l = L(id); if (l.tasks[key]) return false; l.tasks[key] = 1; l.at = clock(l.at); save(); return true; },
    finish(id, score, total) { const l = L(id); l.done ||= clock(); l.score = Math.max(l.score, score); l.total = total; l.at = clock(l.at); save(); },
    /** 1問答えるたびに、次に出す日を決める。間違えたら最初の間隔に戻す */
    answer(card, ok) {
      const c = st.cards[card] || { box: 0, seen: 0, ok: 0 }, now = Date.now();
      const early = ok && c.seen > 0 && now < c.due, run = ok ? (c.run || 0) + 1 : 0; // 出す日より前に正解しても、間隔は進めない
      const box = !ok ? 0 : early ? c.box : Math.min(GAP.length - 1, (c.seen ? c.box : 0) + 1);
      const day = new Date(now); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() + GAP[box]);
      st.cards[card] = { box, seen: c.seen + 1, ok: c.ok + (ok ? 1 : 0), run, miss: ok ? (c.miss && run < 2 ? 1 : 0) : 1, due: early ? c.due : day.getTime(), at: clock(c.at) };
      save();
    },
    /** 解いた問題の [名前, 記録] の並び。前の版にだけあった問題は、出せないので入れない */
    cards: () => Object.entries(st.cards).filter(([k]) => M.knows(k)),
    due(now = Date.now()) { return this.cards().filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([k]) => k); },
    /** 正解を続けたときに、次に出すまでの日数。左の箱から右の箱へ移る */
    gaps: GAP,
    missed() { return this.cards().filter(([, c]) => c.miss).sort((a, b) => b[1].at - a[1].at).map(([k]) => k); },
    next(now = Date.now()) { const t = this.cards().map(([, c]) => c.due).filter((d) => d > now); return t.length ? Math.min(...t) : null; },
    done: () => M.flat.filter((l) => st.lessons[l.id]?.done).length,
    /** すべて消す。消した時刻は、残っているどの記録よりも後にする (時計が進んでいた間の記録も消えるように) */
    reset() { const all = [st, ...Object.values(st.lessons), ...Object.values(st.cards)]; st = { ...blank(), reset: Math.max(Date.now(), st.reset || 0, ...all.map((x) => (x.at || 0) + 1)) }; wipes.forEach((f) => f()); save(); },
    /** すべて消したときに f を呼ぶ (ほかの端末やタブで消したと分かったときも)。記録とは別に覚えているものを、いっしょに忘れるために使う */
    wiped(f) { wipes.add(f); },
    /** このブラウザーに記録を残せるか。残せなければ、ページを閉じると消える */
    held() { take(read()); return write(); },
    export: () => btoa(unescape(encodeURIComponent(JSON.stringify(st)))),
    import(text) { const s = JSON.parse(decodeURIComponent(escape(atob(text.trim())))); if (!s || s.v !== 1) throw new Error("形式が違います"); const up = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, { ...x, at: Math.max(x.at || 0, st.reset || 0), ...(x.from != null && { from: Math.max(x.from, st.reset || 0) }) }])); st = merge(st, { ...s, lessons: up(s.lessons), cards: up(s.cards), reset: 0 }); save(); },
    /** 保存場所とつながったときと、ほかの端末やタブの記録が届いたときに f を呼ぶ。signal で止める */
    on(f, signal) { if (signal?.aborted) return; subs.add(f); signal?.addEventListener("abort", () => subs.delete(f), { once: true }); },
    /** 記録を映す部品。よそで進めた記録が届くたびに、その部品だけを作り直す */
    live(make, signal) { let el = make(); this.on(() => { const next = make(); el.replaceWith(next); el = next; }, signal); return el; },
    /** 記録を映す部品 (メニューの数字、復習の一覧など) を、いまの記録で描き直す。問題を解き終えたときに使う */
    refresh: () => tell(),
    merge, connect,
  };
  addEventListener("pagehide", flush);
})((globalThis.Mame ??= {}));
