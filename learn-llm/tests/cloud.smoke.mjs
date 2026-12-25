// 使い方: node learn-llm/tests/cloud.smoke.mjs
// claude.ai で公開したときだけ働く部分 (本人の保存場所、Claude への質問、読み直されたときの引き継ぎ、共有ボタン) を、
// 説明書どおりに振る舞うまがい物の上で確かめる。本物の保存場所や Claude にはつながない。
import assert from "node:assert/strict";
import { launch } from "./page.mjs";

/** ページの中で window.claude のまがい物を作る。saved=保存ずみの記録 / carried=引き継いだもの / refuse=質問を断る誤りの印 */
function fake({ saved, carried, refuse }) {
  const freeze = (o) => { if (o && typeof o === "object") { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = (window.T = { sets: [], shown: [] });
  let tell;
  const snap = (d) => ({ exists: !!d, data: () => (d ? freeze(structuredClone(d)) : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
  const doc = { onSnapshot(f) { tell = f; setTimeout(() => f(snap(saved)), 50); return () => {}; }, async set(v) { T.sets.push(structuredClone(v)); } };
  T.push = (d) => tell(snap(d));
  const sample = async (input, { onText }) => {
    T.asked = input;
    if (refuse) throw { code: refuse, message: "" };
    const now = () => T.shown.push(document.querySelector(".talk .it:last-child")?.textContent);
    onText({ text: "Thinking...", delta: "" }); now(); await wait(60);
    onText({ text: "答えの", delta: "答えの" }); now(); await wait(60);
    return { text: "答えの<b>全文</b>", truncated: false };
  };
  const parts = { db: { doc: (path) => { T.path = path; return doc; } }, user: { id: async () => "u1" }, sample };
  window.claude = { use: async (n) => parts[n] ?? null, hot: { snapshot: (f) => { T.snapshot = () => JSON.parse(JSON.stringify(f())); }, ready: (f) => setTimeout(() => f(carried ?? {}), 50) } };
  customElements.define("claude-share", class extends HTMLElement { connectedCallback() { this.attachShadow({ mode: "open" }).innerHTML = "<button>共有</button>"; } });
}

const { browser, url, stop } = await launch(), errors = [];
const press = (p, name) => p.getByRole("button", { name, exact: true }).click();
/** 1枚開いて中身を試し、閉じる */
async function on(hash, given, body) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 800 } }), p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(`${hash}: ${e.message}`));
  if (given) await p.addInitScript(fake, given);
  await p.goto(url + "#" + hash);
  await p.waitForFunction(() => document.querySelector(".lesson, .page, .home") && !document.querySelector(".loading"));
  await p.waitForTimeout(400);
  const r = await body(p);
  await ctx.close();
  return r;
}
const TESTS = {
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
  async "質問の答えは文字として出し、待っている間も日本語で示す"() {
    await on("l-next-1", {}, async (p) => {
      await press(p, "質問する");
      await p.getByLabel("質問", { exact: true }).fill("一片とは何ですか");
      await press(p, "送る");
      await p.getByRole("button", { name: "送る", exact: true }).waitFor();
      await p.waitForFunction(() => document.querySelector(".talk .it")?.textContent.includes("全文"));
      assert.deepEqual(await p.evaluate(() => T.shown), ["考えています…", "答えの"]);
      assert.equal(await p.evaluate(() => document.querySelector(".talk .it").textContent), "答えの<b>全文</b>");
      assert.equal((await p.evaluate(() => T.snapshot())).talks[0][1].length, 2);
    });
  },
  async "答えを受け取れなかった質問は、欄に戻る"() {
    await on("l-next-1", { refuse: "rate_limited" }, async (p) => {
      await press(p, "質問する");
      const box = p.getByLabel("質問", { exact: true });
      await box.fill("一片とは何ですか");
      await press(p, "送る");
      await p.getByText("いまは混み合っています").waitFor();
      assert.equal(await box.inputValue(), "一片とは何ですか");
    });
  },
  async "読み直されても、解きかけの答案と打ちかけの文が残る"() {
    const carried = await on("l-next-test", {}, async (p) => {
      await p.locator(".option").first().click();
      await p.locator(".sheet-next .btn").click();
      await p.locator("textarea").first().fill("打ちかけの説明");
      return p.evaluate(() => T.snapshot());
    });
    assert.equal(carried.sheet.marks.length, 1);
    await on("l-next-test", { carried }, async (p) => {
      assert.equal(await p.locator("textarea").first().inputValue(), "打ちかけの説明");
      assert.equal(await p.locator(".sheet-dots li:is(.ok, .ng)").count(), 1);
    });
    const exam = await on("test", {}, async (p) => { await press(p, "20問を始める"); await p.locator(".question").waitFor(); return p.evaluate(() => T.snapshot()); });
    exam.sheet.marks = [true, false];
    await on("test", { carried: exam }, async (p) => assert.deepEqual(await p.evaluate(() => Mame.openSheet()), exam.sheet));
  },
  async "共有ボタンは、使える場所でだけ出る"() {
    await on("home", {}, async (p) => assert.ok(await p.locator(".platform").isVisible()));
    await on("home", null, async (p) => assert.ok(!(await p.locator(".platform").isVisible())));
  },
};
let bad = 0;
await Promise.all(Object.entries(TESTS).map(async ([name, run]) => { try { await run(); console.log("✔", name); } catch (e) { bad++; console.error("✖", name, "\n ", e.message); } }));
await stop();
errors.forEach((e) => console.error("例外", e));
process.exit(bad + errors.length ? 1 : 0);
