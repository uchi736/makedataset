// 使い方: node learn-llm/tests/cloud.smoke.mjs [試験の名前の一部…]
// 読み直しても、画面を行き来しても続きから使える仕組み (解きかけの答案、打ちかけの文、質問のやり取り)、キーボードの操作、
// claude.ai で公開したときだけ働く部分 (本人の保存場所、Claude への質問、新しい版への引き継ぎ、共有ボタン) を、
// 説明書どおりに振る舞うまがい物の上で確かめる。本物の保存場所や Claude にはつながない。
// 名前の一部を渡すと、その言葉を含む試験だけを動かす。
import assert from "node:assert/strict";
import { launch } from "./page.mjs";

const KEEP = "sawatte-llm-keep", SAVE = "sawatte-llm-v1";

/** ページの中で window.claude のまがい物を作る。
    saved=保存ずみの記録 / refuseSet=書き込みを断る誤りの印 / carried=新しい版へ運ばれた中身 / hotAt=それを渡すまでのミリ秒 (0 なら、すぐ)
    refuse=質問を断る誤りの印 / hold=真なら、答えを試験の側から返す (T.calls[n].ok(文)・ng(誤り)) / late={sample: ミリ秒} 部品が使えるまでの遅れ */
function fake({ saved, refuseSet, carried, hotAt = 50, refuse, hold, late = {} }) {
  const freeze = (o) => { if (o && typeof o === "object") { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = (window.T = { sets: [], tries: 0, shown: [], calls: [] });
  let tell;
  const snap = (d) => ({ exists: !!d, data: () => (d ? freeze(structuredClone(d)) : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
  const doc = {
    onSnapshot(f) { tell = f; setTimeout(() => tell?.(snap(saved)), 50); return () => { tell = null; }; },
    async set(v) { T.tries++; if (refuseSet) throw { code: refuseSet, message: "" }; T.sets.push(structuredClone(v)); },
  };
  T.push = (d) => tell?.(snap(d));
  const sample = async (input, { onText, signal }) => {
    T.asked = input;
    if (refuse) throw { code: refuse, message: "" };
    if (hold) return new Promise((ok, ng) => { T.calls.push({ input: structuredClone(input), ok: (text) => ok({ text, truncated: false }), ng }); signal?.addEventListener("abort", () => ng({ code: "cancelled", message: "" })); onText({ text: "Thinking...", delta: "" }); });
    const now = () => T.shown.push(document.querySelector(".talk .it:last-child")?.textContent);
    onText({ text: "Thinking...", delta: "" }); now(); await wait(60);
    onText({ text: "答えの", delta: "答えの" }); now(); await wait(60);
    return { text: "答えの<b>全文</b>", truncated: false };
  };
  const parts = { db: { doc: (path) => { T.path = path; return doc; } }, user: { id: async () => "u1" }, sample };
  const hand = (f) => (hotAt ? setTimeout(() => f(carried ?? {}), hotAt) : queueMicrotask(() => f(carried ?? {})));
  window.claude = { use: async (n) => { if (late[n]) await wait(late[n]); return parts[n] ?? null; }, hot: { snapshot: (f) => { T.snapshot = () => JSON.parse(JSON.stringify(f())); }, ready: hand } };
  customElements.define("claude-share", class extends HTMLElement { connectedCallback() { this.attachShadow({ mode: "open" }).innerHTML = "<button>共有</button>"; } });
}
/** 開く前に、ブラウザーの中へ置いておくもの。local=記録 / stash=前のページが離れるときに置いた写し。読み直しでは置き直さない */
function seed({ local, stash, SAVE, KEEP }) {
  if (sessionStorage.getItem("試験の仕込み")) return;
  sessionStorage.setItem("試験の仕込み", "済み");
  if (local) localStorage.setItem(SAVE, JSON.stringify(local));
  if (stash) sessionStorage.setItem(KEEP, JSON.stringify(stash));
}
/** いま出ている問題に答える (ページの中で動く)。答え合わせまで */
function answer() {
  const box = document.querySelector(".question:not(.settled)"), all = (q) => [...box.querySelectorAll(q)], press = (t) => all("button").find((b) => b.textContent === t)?.click();
  if (all(".q-part").length) return all(".q-part")[0].click();
  if (all(".option").length) all(".option")[0].click();
  else if (box.querySelector(".sort-row")) all(".sort-row").forEach((r) => r.querySelector(".seg button").click());
  else if (box.querySelector(".order-out")) all(".row .btn.sub").forEach((b) => b.click());
  else box.querySelector("input").value = "1";
  press("答え合わせ");
}

/** 1章の1節で「さわる」カードの番号と、そのカードのめあての鍵 (ページの中で動く) */
async function goals() {
  const s = (await globalThis.Mame.lessonDef("next")).steps[0], i = s.cards.findIndex((c) => c.goals);
  return { at: i + 1, keys: s.cards[i].goals.map((g) => `${s.id}.${g.id}`) };
}

const { browser, url, stop } = await launch(), errors = [];
const press = (p, name) => p.getByRole("button", { name, exact: true }).click();
const box = (p) => p.getByLabel("質問", { exact: true });
/** 画面が出て、読み込みも終わるまで待つ */
const ready = (p) => p.waitForFunction(() => document.querySelector(".lesson, .page, .home") && !document.querySelector(".loading"));
/** n問に答える。last が真なら、最後の問題のあとの「結果を見る」も押す */
const solve = async (p, n, last = false) => { for (let i = 0; i < n; i++) { await p.evaluate(answer); if (i < n - 1 || last) await p.locator(".q-foot > .btn").click(); } };
const marks = (p) => p.locator(".sheet-dots li:is(.ok, .ng)").count();
const talk = (p) => p.locator(".drawer .talk p").allTextContents();
const go = async (p, hash) => { await p.evaluate((x) => { location.hash = x; }, hash); await p.waitForFunction((x) => document.querySelector(x), hash.endsWith("-test") ? ".exam" : `.deck-steps a[aria-current="step"][href="#${hash}"]`); };
/** あるファイルを、開けるまで届かなくする。返る関数を呼ぶと届き、そのあとは止めない */
const hold = async (p, files) => { let open; const gate = new Promise((ok) => (open = ok)); await p.route(files, async (r) => { await gate; r.continue().catch(() => {}); }); return open; };
/** 時計を ms だけ進めて f を動かす (ページの中で動く) */
const shifted = (ms, f) => { const real = Date.now; Date.now = () => real.call(Date) + ms; try { f(); } finally { Date.now = real; } };
/** 1枚開いて中身を試し、閉じる。given=まがい物の claude の振る舞い (null なら、公開していない場所) / o: local・stash=先に置いておくもの, view=画面の大きさ, calm=動きを減らす設定 */
async function on(hash, given, body, o = {}) {
  const ctx = await browser.newContext({ viewport: o.view ?? { width: 1000, height: 800 }, reducedMotion: o.calm ? "reduce" : "no-preference" }), p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(`${hash}: ${e.message}`));
  try {
    await p.addInitScript(seed, { local: o.local, stash: o.stash, SAVE, KEEP });
    if (given) await p.addInitScript(fake, given);
    await p.goto(url + "#" + hash);
    await ready(p);
    await p.waitForTimeout(400);
    return await body(p);
  } finally { await ctx.close(); }
}
/** 前の版が置いた形の写し (章ごとの打ちかけの質問 drafts や、画面ごとの追加 more がない) */
const old = (at, more) => ({ at, y: 0, text: [], sheet: null, talks: [], draft: null, ...more });

const TESTS = {
  /* ---------------------------------------------- 保存場所 */
  async "ほかの端末の記録と合わせて、続きから進められる"() {
    const lesson = (tasks, done = 0) => ({ step: 1, tasks, done, score: done ? 4 : -1, total: 4, now: 1, at: 5 });
    await on("l-next-1", { saved: { v: 1, at: 5, last: "token", lessons: { next: lesson({ a: 1 }), token: lesson({ b: 1 }, 5) }, cards: {} } }, async (p) => {
      assert.equal(await p.evaluate(() => T.path), "data/users/u1/progress");
      assert.equal(await p.evaluate(() => Mame.store.done()), 1);
      await p.evaluate(() => { Mame.store.task("next", "x"); Mame.store.task("token", "y"); });
      await p.waitForFunction(() => T.sets.at(-1)?.lessons.token.tasks.y, null, { timeout: 5000 });
      const { lessons } = await p.evaluate(() => T.sets.at(-1));
      assert.deepEqual([lessons.next.tasks, lessons.token.tasks], [{ a: 1, x: 1 }, { b: 1, y: 1 }]);
      await p.evaluate((l) => T.push({ v: 1, at: 9e15, last: "embed", lessons: { embed: { ...l, at: 9e15 } }, cards: {} }), lesson({}, 9));
      assert.equal(await p.evaluate(() => Mame.store.done()), 2);
    });
  },
  async "ほかの端末の記録が届くと、開いている画面の進み具合も変わる"() {
    const done = (at) => ({ step: 5, tasks: { "output.pick": 1 }, done: at, score: 4, total: 4, now: 1, at }), saved = { v: 1, at: 5, last: "token", lessons: { next: done(5), token: { step: 2, tasks: {}, done: 0, score: -1, total: 0, now: 2, at: 6 } }, cards: { "next/output": { box: 0, seen: 1, ok: 0, miss: 1, due: 1, at: 5 } } };
    const more = { ...saved, at: 9e15, lessons: { ...saved.lessons, token: done(9e15) } };
    await on("home", { saved }, async (p) => {
      assert.match(await p.locator(".hm-go").textContent(), new RegExp("続きから：" + (await p.evaluate(() => Mame.no("token") + "章" + Mame.meta("token").title))));
      assert.match(await p.locator(".progress").textContent(), /1章を終えました/);
      await p.evaluate((d) => T.push(d), more);
      assert.match(await p.locator(".progress").textContent(), /2章を終えました/);
      assert.equal(await p.locator("#toc .entry-state .sr").count(), 2);
    });
    await on("record", { saved }, async (p) => {
      assert.match(await p.locator("main").textContent(), /保存場所にも写しています/);
      assert.match(await p.locator(".stats").textContent(), new RegExp("1/" + (await p.evaluate(() => Mame.flat.length))));
    });
    await on("review", { saved }, async (p) => assert.ok(await p.getByRole("button", { name: "1問を解く" }).first().isEnabled()));
    const { at, keys } = await on("l-next-1", {}, (p) => p.evaluate(goals));
    await on("l-next-1-" + at, {}, async (p) => {
      assert.equal(await p.locator(".card-goals li.done").count(), 0);
      await p.evaluate(([d, t]) => T.push({ ...d, lessons: { next: { ...d.lessons.next, tasks: { [t]: 1 } } } }), [saved, keys[0]]);
      assert.equal(await p.locator(".card-goals li.done").count(), 1);
    });
  },
  async "記録が届くと、上の帯の「復習」の数も変わる"() {
    await on("review", {}, async (p) => {
      assert.equal(await p.locator(".site-top .count:visible").count(), 0);
      await p.evaluate(() => T.push({ v: 1, at: 5, last: null, lessons: {}, cards: { "next/output": { box: 0, seen: 1, ok: 0, miss: 1, due: 1, at: 5 } } }));
      assert.ok(await p.getByRole("button", { name: "1問を解く" }).first().isEnabled());
      assert.equal(await p.locator(".site-top .count:visible").textContent(), "1");
    });
  },
  async "タブを2つ開いて進めても、どちらの記録も残る"() {
    await on("home", null, async (a) => {
      const b = await a.context().newPage();
      await b.goto(url + "#home");
      await b.waitForFunction(() => globalThis.Mame?.store && document.querySelector(".home"));
      await a.evaluate(() => Mame.store.finish("next", 4, 4));
      await b.waitForFunction(() => document.querySelector(".progress").textContent.includes("1章を終えました"), null, { timeout: 5000 });
      await b.evaluate(() => { Mame.store.finish("token", 3, 4); Mame.store.answer("token/price", false); });
      await a.evaluate(() => Mame.store.task("embed", "x"));
      for (const p of [a, b]) { await p.reload(); await p.waitForFunction(() => globalThis.Mame?.store && document.querySelector(".home")); assert.deepEqual(await p.evaluate(() => [Mame.store.done(), Mame.store.lesson("embed").tasks, Mame.store.missed()]), [2, { x: 1 }, ["token/price"]]); }
      await b.evaluate(() => Mame.store.reset());
      await a.waitForFunction(() => document.querySelector(".progress").textContent.includes("好きな道から"), null, { timeout: 5000 });
      await a.evaluate(() => Mame.store.task("attn", "y"));
      await b.reload(); await b.waitForFunction(() => globalThis.Mame?.store);
      assert.deepEqual(await b.evaluate(() => [Mame.store.done(), Object.keys(Mame.store.state.lessons)]), [0, ["attn"]]);
    });
  },
  async "ほかのタブで記録を消すと、めあての丸も外れる"() {
    const { at } = await on("l-next-1", null, (p) => p.evaluate(goals));
    await on("l-next-1-" + at, null, async (a) => {
      const { keys } = await a.evaluate(goals);
      await a.evaluate((k) => k.forEach((x) => Mame.store.task("next", x)), keys);
      await a.reload(); await ready(a);
      assert.equal(await a.locator(".card-goals li.done").count(), keys.length);
      const b = await a.context().newPage();
      await b.goto(url + "#record");
      await b.waitForFunction(() => globalThis.Mame?.store);
      await b.evaluate(() => Mame.store.reset());
      await a.waitForFunction(() => !document.querySelector(".card-goals li.done"), null, { timeout: 5000 });
    });
  },
  async "保存場所に書けない人には、「写しています」と出さない。書ける人には、1度書けてから出す"() {
    const where = (p) => p.locator("main").textContent(), tries = (p) => p.evaluate(() => T.tries);
    // 見るだけの人は、自分の場所にも書けない。保存場所には何もない
    await on("record", { refuseSet: "invalid_argument" }, async (p) => {
      assert.match(await where(p), /ブラウザーの中だけにあります/);
      await p.evaluate(() => { Mame.store.task("next", "x"); dispatchEvent(new Event("pagehide")); });
      await p.waitForFunction(() => T.tries === 1);
      await p.waitForTimeout(200);
      assert.match(await where(p), /ブラウザーの中だけにあります/);
      // 断られたあとは、何度も書きに行かない
      await p.evaluate(() => { Mame.store.task("next", "y"); dispatchEvent(new Event("pagehide")); });
      await p.waitForTimeout(300);
      assert.equal(await tries(p), 1);
    });
    await on("record", {}, async (p) => {
      assert.match(await where(p), /ブラウザーの中だけにあります/);
      await p.evaluate(() => { Mame.store.task("next", "x"); dispatchEvent(new Event("pagehide")); });
      await p.waitForFunction(() => document.querySelector("main").textContent.includes("保存場所にも写しています"));
    });
  },
  async "すべて消したあと、古い記録を持つ別の端末で章を開いても、消した章は戻らない"() {
    // この端末は、前の版が付けた記録 (始めた時刻がない) を持ったまま閉じていた。そのあいだに、ほかの端末で「すべて消す」が押された
    const before = Date.now() - 864e5, wiped = Date.now() - 36e5, done = { step: 5, tasks: { "guess.pick": 1 }, done: before, score: 4, total: 4, now: 1, at: before };
    await on("l-next-1", { saved: { v: 1, lessons: {}, cards: {}, last: null, at: wiped, reset: wiped } }, async (p) => {
      await p.evaluate(() => dispatchEvent(new Event("pagehide"))); // 待たずに保存場所へ送らせる
      await p.waitForFunction(() => T.sets.length > 0);
      // 開いた章の「いまの場所」だけは、消したあとの記録として付くことがある (読み込みの順番による)。済ませた印が戻らなければよい
      const [done0, here, sent] = await p.evaluate(() => [Mame.store.done(), Mame.store.state.lessons, T.sets.at(-1).lessons]), left = (o) => Object.keys(o).filter((k) => o[k].done || o[k].score >= 0 || Object.keys(o[k].tasks).length);
      assert.deepEqual([done0, left(here), left(sent)], [0, [], []]);
      // 消したあとに済ませた課題は残る
      await p.evaluate(() => Mame.store.task("next", "guess.pick"));
      await p.reload(); await ready(p);
      assert.deepEqual(await p.evaluate(() => [Mame.store.done(), Mame.store.lesson("next").tasks]), [0, { "guess.pick": 1 }]);
    }, { local: { v: 1, lessons: { next: done, token: done }, cards: {}, last: "next", at: before } });
  },
  async "つながらないあいだに「すべて消す」を押しても、つながったときに保存場所へ伝わる"() {
    const wiped = Date.now() - 1000, done = { step: 5, tasks: {}, done: 5, score: 4, total: 4, now: 1, at: wiped - 5000 };
    await on("home", { saved: { v: 1, lessons: { next: done, token: done }, cards: {}, last: "token", at: wiped - 5000 } }, async (p) => {
      await p.evaluate(() => dispatchEvent(new Event("pagehide")));
      await p.waitForFunction(() => T.sets.length > 0);
      assert.deepEqual(await p.evaluate(() => [Mame.store.done(), Object.keys(T.sets.at(-1).lessons), T.sets.at(-1).reset]), [0, [], wiped]);
    }, { local: { v: 1, lessons: {}, cards: {}, last: null, at: wiped, reset: wiped } });
  },
  async "時計がずれていても、「すべて消す」は消し、そのあとの記録は残る"() {
    const count = () => [Mame.store.done(), Object.keys(Mame.store.state.cards).length];
    await on("home", null, async (p) => {
      // 時計が2日進んでいるあいだに付いた記録も、時計を直してから消せる
      await p.evaluate(`(${shifted})(2 * 864e5, () => { Mame.store.finish("next", 4, 4); Mame.store.answer("next/output", true); }); Mame.store.reset();`);
      assert.deepEqual(await p.evaluate(count), [0, 0]);
      await p.reload(); await ready(p);
      assert.deepEqual(await p.evaluate(count), [0, 0]);
      // 2時間進んだ時計で消し、時計を直してから進めた記録は残る
      await p.evaluate(`(${shifted})(2 * 36e5, () => Mame.store.reset()); Mame.store.finish("token", 3, 4); Mame.store.answer("token/price", true); Mame.store.answer("token/price", false);`);
      await p.reload(); await ready(p);
      assert.deepEqual(await p.evaluate(() => [Mame.store.done(), Mame.store.state.cards["token/price"].seen, Mame.store.missed()]), [1, 2, ["token/price"]]);
    });
  },

  /* ---------------------------------------------- Claude への質問 */
  async "質問の答えは文字として出し、待っている間も日本語で示す"() {
    await on("l-next-1", {}, async (p) => {
      await press(p, "質問する");
      await box(p).fill("一片とは何ですか");
      await press(p, "送る");
      await p.getByRole("button", { name: "送る", exact: true }).waitFor();
      await p.waitForFunction(() => document.querySelector(".talk .it")?.textContent.includes("全文"));
      assert.deepEqual(await p.evaluate(() => T.shown), ["考えています…", "答えの"]);
      assert.equal(await p.evaluate(() => document.querySelector(".talk .it").textContent), "答えの<b>全文</b>");
      assert.equal((await p.evaluate(() => T.snapshot())).talks[0][1].length, 2);
    });
  },
  async "打たずに聞く札は、節の中身を添えて送り、打ちかけの質問を残す"() {
    await on("l-next-1", {}, async (p) => {
      await press(p, "質問する");
      await box(p).fill("打ちかけの質問");
      await press(p, "仕事では？");
      await p.getByRole("button", { name: "もっとやさしく", exact: true }).waitFor(); // 答えをもらうと、続きの頼み方に替わる
      const sent = await p.evaluate(() => T.asked[0].content), step = await p.evaluate(async () => (await Mame.lessonDef("next")).steps[0]);
      for (const part of [step.title, step.figure, ...step.cards.map((c) => c.say.split(/\[\[|<|（/)[0])]) assert.ok(sent.includes(part), part);
      assert.doesNotMatch(sent, /undefined|\[\[|<mark/);
      assert.equal(await box(p).inputValue(), "打ちかけの質問");
    });
  },
  async "答えを受け取れなかった質問は、欄に戻り、次にどうすればよいかが出る"() {
    for (const [refuse, words] of [["rate_limited", "いまは混み合っています"], ["not_granted", "ページを開き直すと、もう一度選べます"], ["知らない印", "答えを受け取れませんでした"]])
      await on("l-next-1", { refuse }, async (p) => {
        await press(p, "質問する");
        await box(p).fill("一片とは何ですか");
        await press(p, "送る");
        await p.getByText(words).waitFor();
        assert.equal(await box(p).inputValue(), "一片とは何ですか");
      });
  },
  async "答えを待つあいだに読み直すと、質問は欄へ戻り、送り直せる"() {
    await on("l-next-1", { hold: true }, async (p) => {
      await press(p, "質問する");
      await box(p).fill("一片とは何ですか");
      await press(p, "送る");
      await p.getByRole("button", { name: "止める", exact: true }).waitFor();
      await p.reload();
      await box(p).waitFor();
      assert.deepEqual([await box(p).inputValue(), await p.locator(".talk .me").count()], ["一片とは何ですか", 0]);
      await press(p, "送る");
      await p.waitForFunction(() => T.calls.length === 1);
      await p.evaluate(() => T.calls[0].ok("一片の答え"));
      await p.getByRole("button", { name: "送る", exact: true }).waitFor();
      assert.deepEqual([await talk(p), await box(p).inputValue()], [["一片とは何ですか", "一片の答え"], ""]);
    });
  },
  async "答えを待つあいだに次の節へ移って引き出しを開き直しても、答えが出る"() {
    await on("l-next-1", { hold: true }, async (p) => {
      await press(p, "質問する");
      await box(p).fill("質問1");
      await press(p, "送る");
      await go(p, "l-next-2");
      assert.equal(await p.locator(".drawer").count(), 0);
      await press(p, "質問する");
      assert.deepEqual(await talk(p), ["質問1", "考えています…"]);
      // 待つあいだは、同じ章で次の質問を送れない。質問と答えが食い違わない
      await p.getByRole("button", { name: "止める", exact: true }).waitFor();
      await box(p).fill("待つあいだに打った質問2");
      await box(p).press("Control+Enter");
      assert.equal(await p.evaluate(() => T.calls.length), 1);
      await p.evaluate(() => T.calls[0].ok("答え1"));
      await p.getByRole("button", { name: "送る", exact: true }).waitFor();
      assert.deepEqual([await talk(p), await box(p).inputValue()], [["質問1", "答え1"], "待つあいだに打った質問2"]);
      // 次の質問は、開き直した節の文脈で送られる。確認テストの画面からなら、答えを教えないように頼む
      await press(p, "送る");
      await p.waitForFunction(() => T.calls.length === 2);
      const [first, second, title] = await p.evaluate(async () => [T.calls[0].input, T.calls[1].input, (await Mame.lessonDef("next")).steps[1].title]);
      assert.deepEqual([first.length, second.length], [1, 3]);
      assert.ok(second[0].content.includes("いまの節：" + title), "2つ目は、2節の文脈で送る");
      await p.evaluate(() => T.calls[1].ok("答え2"));
      await go(p, "l-next-test");
      await press(p, "質問する");
      await box(p).fill("質問3");
      await press(p, "送る");
      await p.waitForFunction(() => T.calls.length === 3);
      assert.match(await p.evaluate(() => T.calls[2].input[0].content), /いまは確認テストの画面です。答えをそのまま教えず/);
    });
  },
  async "待つあいだに引き出しを離れた質問が失敗しても、その章の欄へ戻る"() {
    await on("l-next-1", { hold: true }, async (p) => {
      const fail = () => p.evaluate(() => T.calls.at(-1).ng({ code: "rate_limited", message: "" }));
      // 節を移って開き直してから失敗: 断りの文が見え、質問は欄へ戻る
      await press(p, "質問する");
      await box(p).fill("質問1");
      await press(p, "送る");
      await go(p, "l-next-2");
      await press(p, "質問する");
      await fail();
      await p.getByText("いまは混み合っています").waitFor();
      await p.getByRole("button", { name: "送る", exact: true }).waitFor();
      assert.equal(await box(p).inputValue(), "質問1");
      // ほかの章へ移ってから失敗: その章の引き出しには出ない。元の章で開くと、欄に戻っている
      await press(p, "送る");
      await p.waitForFunction(() => T.calls.length === 2);
      await go(p, "l-token-1");
      await press(p, "質問する");
      assert.equal((await talk(p)).length, 1, "2章のやり取りは、まだない");
      await fail();
      await p.waitForTimeout(150);
      assert.deepEqual([await box(p).inputValue(), await p.getByRole("button", { name: "送る", exact: true }).count()], ["", 1]);
      await go(p, "l-next-1");
      await press(p, "質問する");
      assert.deepEqual([await box(p).inputValue(), await p.locator(".talk .me").count()], ["質問1", 0]);
    });
  },

  /* ---------------------------------------------- 読み直しと、新しい版への引き継ぎ */
  async "読み直されても、質問のやり取りと、打ちかけの質問が残る"() {
    const carried = await on("l-next-1", {}, async (p) => {
      await press(p, "質問する");
      await box(p).fill("一片とは何ですか");
      await press(p, "送る");
      await p.waitForFunction(() => document.querySelector(".talk .it")?.textContent.includes("全文"));
      await box(p).fill("では、語彙とは");
      return p.evaluate(() => T.snapshot());
    });
    await on("l-next-1", { carried }, async (p) => {
      assert.equal(await box(p).inputValue(), "では、語彙とは");
      assert.equal(await p.locator(".talk p").count(), 2);
    });
    assert.equal((await on("l-next-1", {}, (p) => p.evaluate(() => T.snapshot()))).draft, null);
  },
  async "読み直されても、解きかけの答案と打ちかけの文が残る"() {
    const half = await on("l-next-test", {}, async (p) => { await solve(p, 1, true); return p.evaluate(() => T.snapshot()); });
    assert.equal(half.sheet.marks.length, 1);
    await on("l-next-test", { carried: half }, async (p) => assert.equal(await marks(p), 1));
    const carried = await on("l-next-test", {}, async (p) => {
      await solve(p, 4, true);
      await p.locator("textarea").first().fill("打ちかけの説明");
      return p.evaluate(() => T.snapshot());
    });
    await on("l-next-test", { carried }, async (p) => {
      assert.equal(await p.locator("textarea").first().inputValue(), "打ちかけの説明");
      assert.equal(await marks(p), 4);
    });
    const exam = await on("test", {}, async (p) => { await press(p, "20問を始める"); await p.locator(".question").waitFor(); return p.evaluate(() => T.snapshot()); });
    exam.sheet.marks = [true, false];
    await on("test", { carried: exam }, async (p) => assert.deepEqual(await p.evaluate(() => Mame.openSheet()), exam.sheet));
  },
  async "ふつうの読み直しでも、解きかけの答案、打ちかけの文、質問のやり取りが残る"() {
    await on("l-next-test", {}, async (p) => {
      await solve(p, 4, true);
      await p.locator("textarea").first().fill("打ちかけの説明");
      await press(p, "質問する");
      await box(p).fill("一片とは何ですか");
      await press(p, "送る");
      await p.waitForFunction(() => document.querySelector(".talk .it")?.textContent.includes("全文"));
      await box(p).fill("では、語彙とは");
      await p.reload();
      await box(p).waitFor();
      assert.deepEqual([await p.locator("textarea").first().inputValue(), await box(p).inputValue()], ["打ちかけの説明", "では、語彙とは"]);
      assert.deepEqual([await marks(p), await p.locator(".talk p").count()], [4, 2]);
    });
    // 新しい版が裏で開いたあとに、古い版が写しを置いて消える順番でも受け取る
    const before = await on("l-next-test", {}, async (p) => { await solve(p, 4, true); await p.locator("textarea").first().fill("古い版で書いた文"); return p.evaluate(() => T.snapshot()); });
    await on("l-next-test", null, async (p) => {
      await p.evaluate(([k, d]) => { const f = document.body.appendChild(document.createElement("iframe")); f.contentWindow.sessionStorage.setItem(k, JSON.stringify(d)); }, [KEEP, before]);
      await p.waitForFunction(() => document.querySelector("textarea")?.value === "古い版で書いた文", null, { timeout: 5000 });
    });
    // 別の画面へ移ってから読み直したときは、前の画面のものを持ち込まない
    await on("l-next-test", null, async (p) => {
      await solve(p, 4, true);
      await p.locator("textarea").first().fill("打ちかけの説明");
      await p.evaluate(() => { location.hash = "l-token-test"; });
      await p.waitForFunction(() => document.title.startsWith(Mame.meta("token").title));
      await p.reload(); await ready(p);
      await solve(p, 4, true);
      await p.waitForTimeout(300);
      assert.equal(await p.locator("textarea").first().inputValue(), "");
    });
  },
  async "新しい版が出て、離れるときの写しと運ばれた中身が重なっても、解きかけの答案が残る"() {
    const carried = await on("l-next-test", {}, async (p) => { await solve(p, 3, true); return p.evaluate(() => T.snapshot()); });
    assert.equal(carried.sheet.marks.length, 3);
    // 運ばれた中身がすぐ届くときと、章のファイルが遅れて届くとき
    for (const [hotAt, slow] of [[0, false], [50, true]])
      await on("home", null, async (home) => {
        const p = await home.context().newPage(), open = slow && (await hold(p, /lessons\/next\.js/));
        p.on("pageerror", (e) => errors.push(`l-next-test: ${e.message}`));
        await p.addInitScript(([k, d]) => sessionStorage.setItem(k, JSON.stringify(d)), [KEEP, carried]);
        await p.addInitScript(fake, { carried, hotAt });
        await p.goto(url + "#l-next-test", { waitUntil: "commit" });
        if (slow) { await p.waitForFunction(() => globalThis.T?.snapshot); await p.waitForTimeout(300); open(); }
        await p.locator(".question").waitFor();
        await p.waitForTimeout(400);
        assert.deepEqual([await marks(p), await p.locator(".q-no").textContent()], [3, "問4"]);
      });
  },
  async "写しが2つ届いたら新しいほうが残る。前の版が置いた形の写しも受け取れる"() {
    const talks = [["next", [{ role: "user", content: "前の質問" }, { role: "assistant", content: "前の答え" }]]];
    // 離れるときの写しは古く、あとから運ばれた中身のほうが新しい
    await on("l-next-1", { carried: old("#l-next-1", { talks, draft: "途中まで打って、続きも打った" }), hotAt: 300 }, async (p) => {
      await p.waitForFunction(() => document.querySelector(".drawer textarea")?.value === "途中まで打って、続きも打った");
      assert.deepEqual(await talk(p), ["前の質問", "前の答え"]);
    }, { stash: old("#l-next-1", { talks, draft: "途中まで" }) });
    // 前の版で答えを待っていた質問は、打ちかけの頭に戻る
    await on("l-next-1", {}, async (p) => {
      await p.waitForFunction(() => document.querySelector(".drawer textarea"));
      assert.deepEqual([await box(p).inputValue(), await talk(p)], ["答えを待っていた質問\n続けて打っていた文", ["前の質問", "前の答え"]]);
    }, { stash: old("#l-next-1", { talks: [["next", [...talks[0][1], { role: "user", content: "答えを待っていた質問" }]]], draft: "続けて打っていた文" }) });
    // 壊れた写しでも、画面は開く
    await on("l-next-test", {}, async (p) => assert.deepEqual([await marks(p), await p.locator(".q-no").textContent()], [0, "問1"]), { stash: { at: "#l-next-test", y: "下", text: [1, null], sheet: "答案", more: 3, talks: "やり取り", drafts: [["next"], 5], draft: 7 } });
  },
  async "最後の問題に答えたあとで読み直しても、答案と結果が残る"() {
    await on("l-next-test", null, async (p) => {
      const seen = () => p.evaluate(() => [Mame.store.done(), Object.values(Mame.store.state.cards).reduce((a, c) => a + c.seen, 0)]);
      await solve(p, 4); // 「結果を見る」は押さない
      assert.deepEqual(await seen(), [1, 4], "最後の問題に答えた時点で、章は終了になる");
      await p.reload(); await ready(p);
      await p.locator(".score.on").waitFor();
      assert.deepEqual([await marks(p), await seen(), await p.locator(".end-points li").count() > 0], [4, [1, 4], true]);
      // 結果の画面で読み直しても同じ。答案を戻しただけでは記録に触らないので、消した記録は戻らない
      await p.evaluate(() => Mame.store.reset());
      await p.reload(); await ready(p);
      await p.locator(".score.on").waitFor();
      assert.deepEqual(await seen(), [0, 0]);
      // 「もう一度解く」なら、新しい答案になる
      await press(p, "もう一度解く");
      await p.locator(".question").waitFor();
      assert.equal(await marks(p), 0);
    });
  },
  async "総合テストを解き終えてから読み直しても、点と部ごとの正答が残る"() {
    await on("test", null, async (p) => {
      await press(p, "20問を始める");
      await p.locator(".question").waitFor();
      await solve(p, 20, true);
      const look = async () => [await p.locator(".score").textContent(), await p.locator(".road.marks small").allTextContents()], before = await look();
      assert.equal(before[1].length, await p.evaluate(() => Mame.course.length));
      await p.reload(); await ready(p);
      await p.locator(".score.on").waitFor();
      assert.deepEqual(await look(), before);
    });
  },
  async "読み直しが終わる前にもう一度読み直しても、答案と打ちかけの文が残る"() {
    // 一度解き終えて説明を書き、「もう一度解く」で2問目まで進んだところ。答案と説明の両方が、途中のまま残っている
    const half = async (p) => { await solve(p, 4, true); await p.locator("textarea").first().fill("打ちかけの説明"); await press(p, "もう一度解く"); await p.locator(".question").waitFor(); await solve(p, 2, true); };
    const look = async (p) => { const n = await marks(p); await solve(p, 2, true); return [n, await p.locator("textarea").first().inputValue()]; };
    // 章のファイルが遅くて、画面が開ききる前に読み直す
    await on("l-next-test", null, async (p) => {
      await half(p);
      const open = await hold(p, /lessons\/next\.js/);
      await p.reload({ waitUntil: "commit" });
      await p.waitForFunction((k) => globalThis.Mame?.rerender && sessionStorage.getItem(k) === null, KEEP); // 写しは受け取ったが、まだ戻せていない
      await p.reload({ waitUntil: "commit" });
      open();
      await p.locator(".question").waitFor();
      await p.waitForTimeout(300);
      assert.deepEqual(await look(p), [2, "打ちかけの説明"]);
    });
    // 「読み込めませんでした」の画面で読み直す。画面の「もう一度開く」でも戻る
    for (const again of [(p) => p.reload(), (p) => press(p, "もう一度開く")])
      await on("l-next-test", null, async (p) => {
        let cut = true;
        await half(p);
        await p.route(/lessons\/next\.js/, (r) => (cut ? r.abort() : r.continue()));
        await p.reload();
        await p.getByText("読み込めませんでした").first().waitFor();
        cut = false;
        await again(p);
        await p.locator(".question").waitFor();
        await p.waitForTimeout(300);
        assert.deepEqual(await look(p), [2, "打ちかけの説明"]);
      });
  },
  async "次の章を待つあいだに読み直しても、前の画面の文を次の章へ持ち込まない"() {
    await on("l-next-test", null, async (p) => {
      await solve(p, 4, true);
      await p.locator("textarea").first().fill("1章で書いた説明");
      const open = await hold(p, /lessons\/token\.js/);
      await p.locator('.end-ways a[href="#l-token"]').click();
      await p.waitForFunction(() => location.hash === "#l-token"); // # は変わったが、画面はまだ1章のテスト
      assert.equal(await p.locator(".exam").count(), 1);
      await p.reload({ waitUntil: "commit" });
      open();
      await p.locator(".deck-stage[data-ready]").waitFor();
      await p.waitForTimeout(400);
      assert.ok(!(await p.locator("#app textarea, #app .field input").evaluateAll((l) => l.map((e) => e.value))).includes("1章で書いた説明"));
      assert.deepEqual(await p.evaluate(() => Mame.store.lesson("token").tasks), {});
    });
  },
  async "章を押して、開くのを待たずに移っても、見ていない章の記録や聞き手は残らない"() {
    await on("record", null, async (p) => {
      const open = await hold(p, /lessons\/(token|embed)\.js/);
      for (const id of ["token", "embed"]) { await p.evaluate((x) => { location.hash = `l-${x}-1`; }, id); await p.waitForTimeout(80); await p.evaluate(() => { location.hash = "record"; }); await p.waitForTimeout(80); }
      open();
      await p.evaluate(() => Promise.all([Mame.lessonDef("token"), Mame.lessonDef("embed")]).then(() => 0));
      await p.waitForTimeout(200);
      assert.deepEqual(await p.evaluate(() => [Object.keys(Mame.store.state.lessons), Mame.store.state.last]), [[], null]);
      // すでに離れた画面の聞き手は、足されない
      assert.equal(await p.evaluate(() => { const c = new AbortController(), b = document.createElement("b"); let n = 0; c.abort(); Mame.store.on(() => n++, c.signal); document.body.append(Mame.store.live(() => b, c.signal)); dispatchEvent(new StorageEvent("storage", { key: "sawatte-llm-v1", newValue: JSON.stringify({ v: 1, lessons: { next: { step: 1, tasks: {}, done: 0, score: -1, total: 0, now: 1, at: Date.now() } }, cards: {}, last: "next", at: Date.now() }) })); return n; }), 0);
    });
    // 確認テストを押してすぐ別の章のテストへ移ったときも、あとのテストの答案が写しに入る
    await on("home", {}, async (p) => {
      await p.evaluate(() => Mame.lessonDef("token").then(() => 0)); // 2章は先に読んである
      const open = await hold(p, /lessons\/next\.js/);
      await p.evaluate(() => { location.hash = "l-next-test"; });
      await p.waitForTimeout(80);
      await go(p, "l-token-test");
      open();
      await p.evaluate(() => Mame.lessonDef("next").then(() => 0));
      await p.waitForTimeout(200);
      await solve(p, 3, true);
      const { at, sheet } = await p.evaluate(() => T.snapshot());
      assert.deepEqual([at, sheet?.marks.length, sheet?.cards[0].split("/")[0]], ["#l-token-test", 3, "token"]);
    });
  },
  async "打ちかけの質問は、豆LLMの読み込みを待たずに戻り、そのあいだに打った質問を上書きしない"() {
    await on("l-token-2", {}, async (p) => {
      await press(p, "質問する");
      await box(p).fill("前に打ちかけた質問");
      const open = await hold(p, /data\/w-/);
      await p.reload({ waitUntil: "commit" });
      await box(p).waitFor({ timeout: 5000 }); // 豆LLMが届く前に、引き出しが戻る
      assert.deepEqual([await p.locator(".stage-body .loading").count(), await box(p).inputValue()], [1, "前に打ちかけた質問"]);
      await box(p).fill("いま打っている質問");
      open();
      await ready(p);
      await p.waitForTimeout(400);
      assert.equal(await box(p).inputValue(), "いま打っている質問");
    });
  },
  async "Claudeの準備を待つあいだにほかの章へ移ると、前の章の引き出しは開かない"() {
    await on("l-next-1", { late: { sample: 900 } }, async (p) => {
      await p.locator(".ask:not([hidden])").waitFor();
      await press(p, "質問する");
      await box(p).fill("1章で打ちかけた質問");
      await p.reload({ waitUntil: "commit" });
      await p.locator(".lesson").waitFor();
      await go(p, "l-token-1");
      await p.locator(".ask:not([hidden])").waitFor(); // 準備が整った
      await p.waitForTimeout(300);
      assert.equal(await p.locator(".drawer").count(), 0);
      // 打ちかけの質問は、1章の引き出しに残っている
      await go(p, "l-next-1");
      await press(p, "質問する");
      assert.equal(await box(p).inputValue(), "1章で打ちかけた質問");
    });
  },
  async "読み直したあと、自分で画面を送ったら引き戻さない。触らなければ、読んでいた位置へ戻る"() {
    for (const touch of [true, false])
      await on("words", null, async (p) => {
        await p.mouse.move(195, 400);
        await p.mouse.wheel(0, 600);
        await p.waitForFunction(() => scrollY > 500);
        await p.waitForTimeout(200);
        const read = await p.evaluate(() => scrollY);
        // 読み込みの印を1つ置いて、「まだ読み込み中の画面」にする。印を外すと、位置を戻す処理が進む
        await p.addInitScript(() => addEventListener("DOMContentLoaded", () => { const at = setInterval(() => { const page = document.querySelector("#app .page"); if (!page) return; clearInterval(at); page.append(Object.assign(document.createElement("i"), { className: "loading", id: "試験の印" })); }, 1); }));
        const open = () => p.evaluate(() => document.getElementById("試験の印").remove());
        await p.reload({ waitUntil: "commit" });
        await p.locator("#試験の印").waitFor({ state: "attached" });
        await p.waitForTimeout(200);
        if (touch) { await p.mouse.wheel(0, 250); await p.waitForFunction(() => scrollY > 150); await p.waitForTimeout(300); }
        const sent = await p.evaluate(() => scrollY);
        await open();
        await p.waitForTimeout(500);
        const now = await p.evaluate(() => scrollY);
        assert.ok(Math.abs(now - (touch ? sent : read)) < 120, `${touch ? "送った" : "触らない"}: 読み直す前 ${read}・読み込みの前 ${sent}・あと ${now}`);
        if (touch) assert.ok(Math.abs(now - read) > 150, `前の位置 ${read} へ引き戻された (${now})`);
      }, { view: { width: 390, height: 844 } });
  },
  async "実験台で選んだモデルと書き出しは、読み直してもそろって戻る"() {
    const look = async (p) => [await p.getByLabel("モデル").evaluate((e) => e.selectedOptions[0].textContent), await p.getByLabel("書き出し").inputValue(), await p.getByLabel("渡す資料").isVisible()];
    const want = ["事前学習だけ", "むかし、山のふもとに", false];
    const carried = await on("play", {}, async (p) => {
      await p.getByLabel("モデル").selectOption({ label: want[0] });
      await p.getByLabel("書き出し").fill(want[1]);
      await p.reload(); await ready(p);
      await p.waitForTimeout(400);
      assert.deepEqual(await look(p), want);
      return p.evaluate(() => T.snapshot());
    });
    // 新しい版が運んだ中身からも戻る
    await on("play", { carried }, async (p) => assert.deepEqual(await look(p), want));
  },
  async "新しい版で問題が消えたり入れかわったりしても、復習と総合テストは止まらない"() {
    const ids = await on("home", null, (p) => p.evaluate(async () => (await Mame.lessonDef("next")).quiz.map((q) => "next/" + q.id))), gone = "next/もう無い問題";
    const dots = (p) => p.locator(".sheet-dots li").evaluateAll((l) => l.map((x) => x.className));
    // 復習: 3問のうち2問に答えたあと、残りの1問が教材から消えた。結果へ進む
    await on("review", null, async (p) => {
      await p.locator(".score.on").waitFor();
      assert.deepEqual([await dots(p), await p.locator(".loading").count()], [["ok", "ng"], 0]);
    }, { stash: old("#review", { sheet: { title: "きょうの復習", cards: [ids[0], ids[1], gone], marks: [true, false] } }) });
    // 総合テスト: 答えた3問のうち1問が消えた。残りの正誤は、ずれずに元の問題に付く
    await on("test", null, async (p) => {
      await p.locator(".question").waitFor();
      assert.deepEqual([await dots(p), await p.locator(".q-no").textContent()], [["ok", "ng", ""], "問3"]);
    }, { stash: old("#test", { sheet: { title: "総合テスト", cards: [ids[0], gone, ids[1], ids[2]], marks: [true, true, false] } }) });
    // 総合テスト: 出していた問題が1つも残っていなければ、新しく選ぶ
    await on("test", null, async (p) => {
      await p.locator(".question").waitFor();
      assert.deepEqual([await marks(p), await p.locator(".sheet-dots li").count()], [0, 20]);
    }, { stash: old("#test", { sheet: { title: "総合テスト", cards: [gone], marks: [true] } }) });
    // 確認テスト: 数が同じでも、問題の番号が違えば初めから
    await on("l-next-test", null, async (p) => assert.deepEqual([await marks(p), await p.locator(".q-no").textContent()], [0, "問1"]), { stash: old("#l-next-test", { sheet: { title: "確認テスト 1 次の一片を当てる", cards: ["next/a", "next/b", "next/c", "next/d"], marks: [true, false] } }) });
  },
  async "「もう一度解く」を押しても、節へ戻っても、書いた説明は残る"() {
    await on("l-next-test", null, async (p) => {
      await solve(p, 4, true);
      await p.locator("textarea").first().fill("自分の説明");
      const again = async () => { await p.locator(".question").waitFor(); assert.equal(await marks(p), 0); await solve(p, 4, true); assert.equal(await p.locator("textarea").first().inputValue(), "自分の説明"); };
      await press(p, "もう一度解く");
      await again();
      await go(p, "l-next-1");
      await go(p, "l-next-test"); // 戻ると、解き終えた結果と説明が出る
      assert.equal(await p.locator("textarea").first().inputValue(), "自分の説明");
      await press(p, "もう一度解く");
      await again();
    });
  },

  /* ---------------------------------------------- 画面の行き来と、キーボード */
  async "ほかの画面へ移って戻っても、確認テストと総合テストは続きから解ける"() {
    await on("l-next-test", null, async (p) => {
      await solve(p, 2);
      for (const away of ["words", "l-next-1"]) {
        await p.evaluate((x) => { location.hash = x; }, away);
        await p.waitForFunction(() => !document.querySelector(".exam"));
        await p.goBack();
        await p.locator(".exam").waitFor();
        assert.equal(await marks(p), 2);
      }
      assert.match(await p.locator(".q-no").textContent(), /問3/);
      await solve(p, await p.locator(".sheet-dots li").count() - 2, true);
      const sum = await p.locator(".sheet-sum").textContent();
      await go(p, "l-next-1"); await go(p, "l-next-test");
      assert.equal(await p.locator(".sheet-sum").textContent(), sum); // 解き終えた結果も残る
      await press(p, "もう一度解く"); // 初めから解き直せる
      await p.locator(".question").waitFor();
      assert.equal(await marks(p), 0);
      await go(p, "l-next-1"); await go(p, "l-next-test");
      assert.equal(await marks(p), 0);
      await go(p, "l-prompt-test");
      assert.equal(await marks(p), 0); // ほかの章の答案とは混ざらない
    });
    await on("test", null, async (p) => {
      await press(p, "20問を始める");
      await p.locator(".question").waitFor();
      await solve(p, 3);
      const cards = await p.evaluate(() => Mame.openSheet().cards.join());
      await p.evaluate(() => { location.hash = "words"; });
      await p.waitForFunction(() => document.querySelector(".words-ch"));
      await p.goBack();
      await p.locator(".question").waitFor();
      assert.deepEqual([await marks(p), await p.evaluate(() => Mame.openSheet().cards.join())], [3, cards]);
    });
  },
  async "章から目次へ戻ると、見ていた章の札が見え、その札が選ばれている"() {
    const seen = (p, id) => p.evaluate((x) => { const e = document.querySelector(`.entry[href^="#l-${x}"]`), b = e.getBoundingClientRect(); return [b.top >= 0 && b.bottom <= innerHeight, document.activeElement === e]; }, id);
    await on("", null, async (p) => {
      const card = p.locator('.entry[href="#l-embed"]');
      await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
      const y = await p.evaluate(() => scrollY);
      await card.click(); await p.locator(".deck-stage").waitFor();
      await p.goBack(); await p.locator(".entry").first().waitFor(); await p.waitForTimeout(300);
      assert.ok(Math.abs((await p.evaluate(() => scrollY)) - y) < 60, "ブラウザーの「戻る」で、離れた位置に戻らない");
      assert.deepEqual(await seen(p, "embed"), [true, true]);
      await p.locator('.entry[href="#l-embed"]').click(); await p.locator(".deck-stage").waitFor();
      await p.evaluate(() => { location.hash = "l-lora-2"; }); await p.waitForFunction(() => /ファイン/.test(document.querySelector(".deck-name")?.textContent)); // 章の中から、ほかの章へ移った
      await p.locator(".deck-back").click(); await p.locator(".entry").first().waitFor(); await p.waitForTimeout(300);
      assert.deepEqual(await seen(p, "lora"), [true, true]);
      assert.equal(await p.title(), "さわってわかるLLM");
      await p.evaluate(() => { location.hash = "review"; }); await p.waitForFunction(() => document.title.startsWith("復習"));
    }, { view: { width: 390, height: 664 } });
  },
  async "キーボードだけで答えても、選んでいる所を見失わない"() {
    const at = (p) => p.evaluate(() => { const e = document.activeElement; return e === document.body ? "どこにもない" : e.className; });
    await on("l-next-1", null, async (p) => {
      await p.locator(".deck-go:not(.back)").focus(); // 次の節へ移ると、題が読み上げられ、続く Tab はカードへ進む
      await go(p, "l-next-2");
      assert.match(await p.evaluate(() => document.activeElement.textContent), /1章.*2節/);
      for (const type of ["multi", "order", "sort", "number"]) {
        await p.evaluate(async (t) => {
          for (const l of Mame.flat) { const q = (await Mame.lessonDef(l.id)).quiz.find((x) => x.type === t); if (q) { document.querySelector("#app").replaceChildren(Mame.question(q, { no: 1, done: () => {} })); return; } }
        }, type);
        await p.waitForTimeout(450); // 出てすぐの押しまちがいは受け付けない
        for (let i = 0; i < 12 && !(await p.locator(".question.settled").count()); i++) {
          const send = p.getByRole("button", { name: "答え合わせ" });
          if (type === "number") { await p.locator(".question input").focus(); await p.keyboard.type("1"); }
          if (type === "sort") for (const row of await p.locator(".sort-row").all()) { await row.locator("button").first().focus(); await p.keyboard.press("Enter"); }
          if (type === "multi") { await p.locator(".option").first().focus(); await p.keyboard.press("Enter"); }
          if (type === "order" && !(await send.isEnabled())) { if (!i) await p.locator(".row .btn.sub").first().focus(); await p.keyboard.press("Enter"); assert.match(await at(p), /btn/, `並べかえの${i + 1}枚目のあと`); continue; }
          await send.focus(); await p.keyboard.press("Enter");
        }
        assert.equal(await at(p), "verdict", type);
      }
    });
  },
  async "質問には、いま見ている文が添えられる。答えは頭から見え、Tab は引き出しの中で回る"() {
    await on("l-next-1", { hold: true }, async (p) => {
      const say = (await p.locator(".card-say").textContent()).replace(/\s/g, "");
      await press(p, "質問する");
      assert.equal(await p.locator(".drawer-here").textContent(), "いまのカード：" + say);
      const ask = async (q) => { await box(p).fill(q); await press(p, "送る"); await p.waitForFunction((n) => T.calls.length > n, await p.evaluate(() => T.calls.length - 1)); return p.evaluate(() => T.calls.at(-1).input.at(-1).content); };
      const sent = await ask("この文は、どういう意味ですか。");
      assert.ok(sent.includes("いまのカード：" + say) && sent.includes("この文は、どういう意味ですか。"));
      await p.evaluate(() => T.calls.at(-1).ok("あ".repeat(900)));
      await p.waitForFunction(() => document.querySelector(".talk .it:last-child")?.textContent.length > 800); await p.waitForTimeout(200);
      assert.ok(await p.evaluate(() => { const a = document.querySelector(".talk .me").getBoundingClientRect(), b = document.querySelector(".talk").getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom; }), "質問が、一覧の上に見えない");
      await p.locator(".drawer .close").focus(); await p.keyboard.press("Shift+Tab");
      for (let i = 0; i < 12; i++) { assert.ok(await p.evaluate(() => !!document.activeElement.closest(".drawer")), `${i}回目の Tab で、引き出しの外に出た`); await p.keyboard.press("Tab"); }
    }, { view: { width: 390, height: 664 } });
    await on("l-next-test", { hold: true }, async (p) => {
      await press(p, "質問する");
      const q = (await p.locator(".q-text").textContent()).replace(/\s/g, "");
      await press(p, "やさしく説明"); await p.waitForFunction(() => T.calls.length);
      assert.ok((await p.evaluate(() => T.calls[0].input.at(-1).content)).includes("いまの問題：" + q));
    });
  },
  async "実験台でモデルを替えても、打った文は残る。質問と書き出しのあいだでは、例に替わる"() {
    await on("play", null, async (p) => {
      const text = p.locator(".pl-in textarea").first(), pick = (label) => p.getByLabel("モデル").selectOption({ label });
      await text.fill("美咲が好きな果物は何ですか。"); await pick("侍の口調にした");
      assert.equal(await text.inputValue(), "美咲が好きな果物は何ですか。");
      await pick("事前学習だけ"); assert.equal(await text.inputValue(), "ある日、太郎は");
      await text.fill("雨の日、花子は"); await pick("学習の途中（600回）");
      assert.equal(await text.inputValue(), "雨の日、花子は");
    });
  },
  async "記録を取り込むと、知らせが見える所に出る。消す前には、「やめる」が選ばれる"() {
    await on("record", null, async (p) => {
      const code = await p.evaluate(() => { Mame.store.finish("next", 4, 4); const c = Mame.store.export(); Mame.store.reset(); return c; });
      await p.locator("textarea").fill(code);
      await press(p, "貼り付けた記録を取り込む");
      const news = p.getByText("取り込みました。1章が終わっています。"); await news.waitFor();
      assert.ok(await news.evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }));
      await press(p, "記録をすべて消す");
      assert.equal(await p.evaluate(() => document.activeElement.textContent), "やめる");
      await p.keyboard.press("Enter");
      assert.deepEqual(await p.evaluate(() => [document.activeElement.textContent, Mame.store.done()]), ["記録をすべて消す", 1]);
    }, { view: { width: 390, height: 664 } });
  },
  async "記録をすべて消すと、選んだ予想も解いた答案も、初めに戻る"() {
    await on("l-next-1-2", null, async (p) => {
      const picked = () => p.locator('.f-pick[aria-pressed="true"]').count();
      await p.locator(".f-pick").nth(1).click();
      await p.locator(".card-result").filter({ hasText: "豆LLM" }).waitFor();
      await go(p, "l-next-test"); await solve(p, 2);
      await p.evaluate(() => { location.hash = "l-next-1-2"; }); await p.locator(".f-pick").first().waitFor();
      assert.equal(await picked(), 1); // 消す前は、画面を移っても残っている
      await p.evaluate(() => { location.hash = "record"; });
      await press(p, "記録をすべて消す"); await press(p, "消す");
      await p.evaluate(() => { location.hash = "l-next-1-2"; }); await p.locator(".f-pick").first().waitFor();
      assert.deepEqual([await picked(), await p.locator(".f-pick").first().isEnabled()], [0, true]);
      await go(p, "l-next-test");
      assert.equal(await marks(p), 0);
    });
  },
  async "前の版にだけあった問題は、復習の数に入らない"() {
    const at = Date.now() - 5 * 864e5, card = (due) => ({ box: 1, seen: 1, ok: 1, run: 1, miss: 0, due, at }), lesson = { step: 5, tasks: {}, done: at, score: 4, total: 4, now: 5, at, from: at };
    await on("review", null, async (p) => {
      assert.deepEqual([await p.locator(".site-top .count").isVisible(), await p.getByRole("button", { name: /問を解く/ }).allTextContents()], [true, ["1問を解く", "4問を解く"]]); // きょうの復習と、ふりかえり
      assert.equal(await p.locator(".site-top .count").textContent(), "1");
    }, { local: { v: 1, lessons: { next: lesson }, cards: { "next/output": card(at), "next/前の版の問題": card(at), "zzz/a": card(at) }, last: "next", at } });
  },
  async "記録を残せないブラウザーでは、そのことを伝える"() {
    await on("record", null, async (p) => {
      assert.match(await p.locator(".page").textContent(), /いま使っているブラウザーの中だけ/);
      await p.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("使えない設定"); } }));
      await p.reload(); await ready(p);
      assert.match(await p.locator(".page").textContent(), /記録を残せないので、ページを閉じると消えます/);
    });
  },
  async "Claudeの講評と模範解答は、どちらも残る"() {
    await on("l-next-test", {}, async (p) => {
      await solve(p, await p.locator(".sheet-dots li").count(), true);
      await p.locator(".end-rest textarea").fill("次の言葉を当てています。");
      await press(p, "模範解答と見比べる");
      await press(p, "Claudeに見てもらう");
      await p.getByText("答えの<b>全文</b>").waitFor();
      assert.ok(await p.getByText("模範解答", { exact: true }).isVisible());
    });
  },

  /* ---------------------------------------------- そのほか */
  async "隠れている所を、見える所まで画面を送れる"() {
    await on("words", null, async (p) => {
      const [before, after, seen] = await p.evaluate(async () => { const el = document.querySelectorAll(".words-ch")[5], y = scrollY; await Mame.show(el); return [y, scrollY, el.getBoundingClientRect().bottom <= innerHeight + 1]; });
      assert.ok(before === 0 && after > 0 && seen, `${before} → ${after}`);
    }, { view: { width: 390, height: 600 }, calm: true });
  },
  async "共有ボタンは、使える場所でだけ出る"() {
    await on("home", {}, async (p) => assert.ok(await p.locator(".platform").isVisible()));
    await on("home", null, async (p) => assert.ok(!(await p.locator(".platform").isVisible())));
  },
};
const only = process.argv.slice(2), list = Object.entries(TESTS).filter(([name]) => !only.length || only.some((w) => name.includes(w)));
let bad = 0, next = 0;
// 同じ計算機をほかの人も使っているので、一度に開くのは5つまで
const work = async () => { while (next < list.length) { const [name, run] = list[next++]; try { await run(); console.log("✔", name); } catch (e) { bad++; console.error("✖", name, "\n ", e.message); } } };
await Promise.all(Array.from({ length: 5 }, work));
await stop();
errors.forEach((e) => console.error("例外", e));
console.log(`${list.length}件のうち${list.length - bad}件が合格`);
process.exit(bad + errors.length ? 1 : 0);
