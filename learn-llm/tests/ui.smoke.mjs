// 使い方: node learn-llm/tests/ui.smoke.mjs [章のid,章のid…]
// Playwright があるときに、全章の全画面を本物のブラウザーで開き、誤りと横はみ出しがないことを確かめる。
// 節では、用語の印と、もとの形の実験のボタンを押し、押したあとに誤りが出ないかも見る。復習の画面では、答案を出してみる。
// 新しい形の節のカードとめあては、walk.mjs が1枚ずつ確かめる。
// 確認テストは、広い画面では全問正解、狭い画面では全問不正解になるように解き、点数が合うかも見る。
import { launch } from "./page.mjs";

const { browser, url, stop } = await launch();

/** 開いている確認テストを最後まで解く (ページの中で動く)。right が偽なら、わざと間違える */
async function solve({ id, right }) {
  const M = globalThis.Mame, def = await M.lessonDef(id), all = (q, r) => [...r.querySelectorAll(q)];
  const plain = (t) => { const d = document.createElement("div"); d.innerHTML = M.rich(t); return d.textContent; };
  const press = (r, t) => all("button", r).find((b) => b.textContent === t)?.click();
  for (const q of def.quiz) {
    const box = document.querySelector(".question");
    if (q.type === "tap") all(".q-part", box)[q.parts.findIndex((o) => !!o.ok === right)].click();
    else if (q.type === "order") {
      for (const t of right ? q.items : [...q.items].reverse()) press(box, t);
    } else if (q.type === "sort") {
      for (const row of all(".sort-row", box)) {
        const it = q.items.find((x) => plain(x.t) === row.querySelector("p").textContent);
        all(".seg button", row)[right ? it.bin : (it.bin + 1) % q.bins.length].click();
      }
    } else if (q.type === "number") {
      // 許される幅の、内側ぎりぎりと外側ぎりぎりを入れる。幅を取り違えていれば、点が合わなくなる
      const tol = q.tol ?? 0;
      box.querySelector("input").value = right ? q.answer * (1 + tol * 0.9) : q.answer * (1 + tol * 1.1) + (tol ? 0 : 1);
    } else {
      const good = new Set(q.options.filter((o) => o.ok).map((o) => plain(o.t)));
      const hit = all(".option", box).filter((b) => good.has(b.querySelector(".option-text").textContent) === right);
      for (const b of q.type === "multi" ? hit : hit.slice(0, 1)) b.click();
    }
    press(box, "答え合わせ");
    document.querySelector(".q-foot > .btn")?.click();
  }
  return { got: +document.querySelector(".score span")?.textContent, want: right ? def.quiz.length : 0 };
}

/** 開いている節で、押せるものを1つずつ押す (ページの中で動く)。もとの形の節では、実験の予想とボタン。どの節でも、用語の印。
    新しい形の節のカードとめあては、walk.mjs が1枚ずつ確かめる */
async function poke() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), shown = (b) => !b.disabled && b.offsetParent;
  const lab = document.querySelector("#app .lab"), guess = lab && [...lab.querySelectorAll(".guess .btn")].find(shown);
  guess?.click();
  // 実験のボタンは、出ているものを全部押す。押すと消えるものもあるので、毎回確かめる
  for (const b of lab ? [...lab.querySelectorAll("button")].filter((x) => !x.closest(".guess, .term")).slice(0, 12) : []) if (b.isConnected && shown(b)) { b.click(); await wait(30); }
  const term = [...document.querySelectorAll("#app [data-term]")].find(shown);
  let pop = true;
  if (term) {
    term.click();
    for (let i = 0; i < 60 && !document.querySelector(".pop"); i++) await wait(50);
    pop = !!document.querySelector(".pop");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  }
  // 選んだあとは、選択肢が押せなくなるか、予想ごと片づけられる
  return { guessed: !guess || guess.disabled || !guess.isConnected, pop, trouble: !!document.querySelector(".trouble") };
}
/** 復習の画面で、答案を出してみる (ページの中で動く)。解いた問題がまだなければ、1問を間違えたことにしておく */
async function review() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), M = globalThis.Mame, button = () => [...document.querySelectorAll(".menu-row button")].find((b) => !b.disabled);
  if (!button()) { M.store.answer("next/" + (await M.lessonDef("next")).quiz[0].id, false); M.rerender(); }
  for (let i = 0; i < 40 && !button(); i++) await wait(50);
  button()?.click();
  for (let i = 0; i < 100 && !document.querySelector(".question"); i++) await wait(50);
  return !!document.querySelector(".question");
}

const VIEWS = [{ width: 1280, height: 860, scheme: "light" }, { width: 390, height: 844, scheme: "dark" }, { width: 360, height: 740, scheme: "light" }];
const bad = [];
let seen = 0;
try {
  const probe = await browser.newPage();
  await probe.goto(url);
  const ids = process.argv[2] ? process.argv[2].split(",") : ["home", "play", "words", "review", "record", "test", ...(await probe.evaluate(() => Mame.flat.map((l) => l.id)))];
  await probe.close();
  // 1つの大きさにつき、窓を2つ開いて手分けする
  await Promise.all(VIEWS.flatMap((v) => { const rest = ids.slice(); return [[v, rest], [v, rest]]; }).map(async ([{ scheme, ...viewport }, rest]) => {
    const ctx = await browser.newContext({ viewport, colorScheme: scheme }), p = await ctx.newPage();
    let at = "";
    const say = (t) => bad.push(`${at} ${viewport.width}px: ${t}`);
    p.on("pageerror", (e) => say("例外 " + e.message));
    p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) say(`${m.type()} ${m.text().slice(0, 200)}`); });
    await p.goto(url);
    for (let id; (id = rest.shift()); ) {
      const lesson = await p.evaluate((x) => (Mame.meta(x) ? Mame.lessonDef(x).then((d) => d?.steps.length ?? 0, () => 0) : -1), id);
      if (lesson === 0) { at = id; say("章のファイルを読み込めない"); continue; }
      for (const k of lesson < 0 ? [id === "home" ? "" : id] : [...Array.from({ length: lesson }, (_, i) => `l-${id}-${i + 1}`), `l-${id}-test`]) {
        at = k || "home";
        await p.evaluate((x) => { location.hash = x; }, k);
        await p.waitForFunction((x) => !document.querySelector(".loading, .lab:empty") && (document.querySelector(".lesson, .page, .home")) && location.hash.slice(1) === x, k, { timeout: 30000 }).catch(() => say("読み込みが終わらない"));
        await p.waitForTimeout(250);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, trouble: !!document.querySelector(".trouble"), title: document.querySelector("h1, h2")?.textContent, empty: document.querySelector(".lab") && !document.querySelector(".lab").textContent.trim() }));
        if (r.over > 0) say(`横に${r.over}pxはみ出している`);
        if (r.trouble) say("実験が始まらない");
        if (r.empty) say("実験が空のまま");
        if (!r.title) say("見出しがない");
        if (lesson > 0 && !k.endsWith("-test")) {
          const did = await p.evaluate(poke);
          await p.waitForTimeout(150);
          if (!did.guessed) say("予想の選択肢を押しても、何も起きない");
          if (!did.pop) say("用語を押しても、説明の紙が開かない");
          if (did.trouble) say("ボタンを押したら、実験が止まった");
        }
        if (k === "review" && !(await p.evaluate(review))) say("復習の「解く」を押しても、問題が出ない");
        if (k.endsWith("-test")) {
          const { got, want } = await p.evaluate(solve, { id, right: viewport.width > 1000 });
          if (got !== want) say(`確認テストの点が${want}点にならない(${got}点)`);
        }
        seen++;
      }
    }
    await ctx.close();
  }));
} finally { await stop(); }
console.log(`${seen}画面を確認`);
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log("問題なし");
