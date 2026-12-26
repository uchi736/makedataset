// 確認テストを、章ごとに最後まで解く。はじめは全部間違え、「もう一度解く」のあとは全部正解する。
//   node tests/quiz.mjs [章,…] [幅x高さ,…]     (省くと、全部の章を 390x664 と 1280x800 で)
//   環境変数: JOBS=同時に進める数  DARK=1 暗い画面  CONTRAST=1 字の濃さも見る  SHOT=写真を置く場所
//
// 確かめること
//   ・横にはみ出さない。図の絵と字が、押す枠と図の枠から出ない。押す所は44px以上、字は13px以上
//   ・間違えると、不正解の印と、正しい答えと、わけが出る。正しく答えると、正解の印が出る
//   ・丸つけの帯の中の文が、送らなくても読める。1つを選ぶ問いは、自分の答えと正しい答えのわけが、どちらも同じ画面に入る
//   ・全部間違えると0点、全部正しければ満点になる
import { join } from "node:path";
import { launch } from "./page.mjs";
import { contrast } from "./contrast.mjs";

const want = process.argv[2]?.split(","), sizes = (process.argv[3] || "390x664,1280x800").split(",").map((s) => s.split("x").map(Number));
const { browser, url, stop } = await launch(), bad = [], { SHOT } = process.env;
let count = 0;

/** いま出ている問いに答える (ページの中で動く)。good が真なら正しく、偽なら間違えて */
const reply = async ([id, good]) => {
  const box = document.querySelector(".question:not(.settled)"), all = (q) => [...box.querySelectorAll(q)], press = (t) => all("button").find((b) => b.textContent === t)?.click();
  const plain = (t) => Object.assign(document.createElement("div"), { innerHTML: Mame.rich(t) }).textContent;
  const q = (await Mame.lessonDef(id)).quiz.find((x) => plain(x.q) === box.querySelector(".q-text").textContent);
  if (!q) return "教材の中に、同じ問いが見つからない";
  if (q.type === "tap") { const i = q.parts.findIndex((p) => !!p.ok === good); if (i < 0) return "間違いの札がない"; all(".q-part")[i].click(); return ""; }
  if (q.type === "sort") {
    all(".sort-row").forEach((row) => { const x = q.items.find((e) => plain(e.t) === row.querySelector("p").textContent); row.querySelectorAll(".seg button")[good ? x.bin : (x.bin + 1) % q.bins.length].click(); });
  } else if (q.type === "order") {
    const row = q.items.map((t) => all(".row .btn.sub").find((b) => b.textContent === t));
    (good ? row : row.reverse()).forEach((b) => b.click());
  } else if (q.type === "number") {
    const f = box.querySelector("input"); f.value = String(good ? q.answer : q.answer * 3 + 7);
  } else {
    const hit = all(".option").filter((b) => !!q.options.find((o) => plain(o.t) === b.querySelector(".option-text").textContent).ok === good);
    (q.type === "multi" ? hit : hit.slice(-1)).forEach((b) => b.click()); // 間違えるときは、いちばん下の間違いを選ぶ
  }
  press("答え合わせ");
  return "";
};

/** いまの画面を測る (ページの中で動く) */
const measure = () => {
  const box = (e) => e.getBoundingClientRect(), q = document.querySelector(".question"), done = q?.classList.contains("settled"), out = [];
  const seen = (e) => { const r = box(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }, name = (e) => (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 16) || e.tagName;
  const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (over > 0) out.push(`横に${over}pxはみ出している`);
  if (!q) return out;
  for (const e of q.querySelectorAll(".q-part, .q-fig")) { // 名札 (正解・あなたの答え) は、枠の線にわざと重ねてある
    const a = box(e), x = [...e.querySelectorAll("svg, span, text, i, b, div")].filter((k) => seen(k) && !k.closest(".q-part-tags, .sr")).filter((k) => { const c = box(k); return c.top < a.top - 1.5 || c.bottom > a.bottom + 1.5 || c.left < a.left - 1.5 || c.right > a.right + 1.5; });
    if (x.length) out.push(`図の枠からはみ出す ${[...new Set(x.map(name))].slice(0, 3).join("、")}`);
  }
  const small = [...q.querySelectorAll("button, input")].filter((e) => seen(e) && !e.disabled && !e.matches(".term, .ch")).filter((e) => box(e).height < 43.5 || box(e).width < 43.5).map((e) => `${name(e)} ${Math.round(box(e).width)}×${Math.round(box(e).height)}`);
  if (small.length) out.push(`押しにくい所 ${small.slice(0, 3).join("、")}`);
  const tiny = [...q.querySelectorAll("*")].filter((e) => seen(e) && !e.closest(".sr") && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => `${name(e)} ${getComputedStyle(e).fontSize}`);
  if (tiny.length) out.push(`小さすぎる字 ${tiny.slice(0, 3).join("、")}`);
  if (!done) return out;
  const foot = box(q.querySelector(".q-foot")), v = q.querySelector(".verdict"), top = document.querySelector(".deck-top") ? box(document.querySelector(".deck-top")).bottom : 0;
  if (v.scrollHeight > v.clientHeight + 3) out.push(`丸つけの帯の文が、${v.scrollHeight - v.clientHeight}px切れている`);
  const one = [...q.querySelectorAll(".option.picked, .option.right, .option.picked + .option-why, .option.right + .option-why, .q-part.right, .q-part.picked, .order-out li")].filter(seen);
  const lost = one.filter((e) => box(e).bottom > foot.top + 3 || box(e).top < top - 3);
  if (lost.length && !q.querySelector("[role=checkbox]")) out.push(`答え合わせのあと、画面に入らない ${[...new Set(lost.map((e) => `「${name(e)}」${Math.round(Math.max(box(e).bottom - foot.top, top - box(e).top))}px`))].slice(0, 3).join("、")}`);
  return out;
};

async function solve(id, size) {
  const p = await browser.newPage({ viewport: { width: size[0], height: size[1] }, colorScheme: process.env.DARK ? "dark" : "light", reducedMotion: "reduce" });
  let at = "";
  const say = (t) => bad.push(`${at} ${size.join("×")}: ${t}`);
  p.on("pageerror", (e) => say("例外 " + e.message.slice(0, 200)));
  await p.goto(url + `#l-${id}-test`);
  await p.waitForSelector(".question", { timeout: 20000 });
  await p.evaluate(() => document.fonts.ready);
  const n = await p.evaluate((x) => Mame.lessonDef(x).then((d) => d.quiz.length), id);
  for (const good of [false, true]) {
    for (let i = 0; i < n; i++) {
      at = `${id} 問${i + 1} (${good ? "正しく" : "間違えて"})`;
      await p.waitForSelector(".question:not(.settled)");
      await p.waitForTimeout(260);
      const look = async (when) => {
        for (const x of await p.evaluate(measure)) say(`${when}: ${x}`);
        if (process.env.CONTRAST) for (const x of await contrast(p)) say(`${when}: 字が読みにくい ${x}`);
        if (SHOT) await p.screenshot({ path: join(SHOT, `quiz-${id}-${i + 1}${good ? "" : "x"}-${when === "はじめ" ? 0 : 1}-${size[0]}.png`) });
      };
      if (!good) await look("はじめ");
      const no = await p.evaluate(reply, [id, good]);
      if (no) { say(no); break; }
      if (!await p.waitForSelector(".question.settled", { timeout: 5000 }).then(() => true, () => false)) { say("答えても、答え合わせが終わらない"); break; }
      count++;
      await p.waitForTimeout(260);
      await look("答えたあと");
      const mark = await p.evaluate(() => { const v = document.querySelector(".verdict"); return { head: v.querySelector(".verdict-head")?.textContent, right: document.querySelectorAll(".question .right, .question .answer, .question li.wrong").length, why: (v.textContent + [...document.querySelectorAll(".option-why")].map((e) => e.textContent).join("")).length }; });
      if (mark.head !== (good ? "正解" : "不正解")) say(`丸つけが「${mark.head}」`);
      if (!good && !mark.right && !(await p.locator(".question input").count())) say("間違えても、正しい答えの印が出ない");
      if (mark.why < 20) say("わけが出ない");
      await p.locator(".q-foot > .btn").click();
    }
    at = `${id} 結果 (${good ? "正しく" : "間違えて"})`;
    await p.waitForSelector(".sheet-sum", { timeout: 5000 }).catch(() => say("結果の画面にならない"));
    const hit = await p.locator(".sheet-dots li.ok").count();
    if (hit !== (good ? n : 0)) say(`${n}問のうち${hit}問が正解の印`);
    for (const x of await p.evaluate(measure)) say(x);
    if (!good) await p.getByRole("button", { name: "もう一度解く" }).click();
  }
  await p.close();
}
try {
  const probe = await browser.newPage();
  await probe.goto(url);
  const all = await probe.evaluate(() => Mame.flat.map((l) => l.id));
  await probe.close();
  const jobs = sizes.flatMap((z) => all.filter((id) => !want || want.includes(id)).map((id) => [id, z]));
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 4, jobs.length) }, async () => { while (jobs.length) { const [id, z] = jobs.shift(); await solve(id, z).catch((e) => bad.push(`${id} ${z.join("×")}: 途中で止まった ${e.message.split("\n")[0].slice(0, 160)}`)); } }));
} finally { await stop(); }
console.log(`${count}問に答えた`);
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log("問題なし");
