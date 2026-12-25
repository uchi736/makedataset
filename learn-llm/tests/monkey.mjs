// 使い方: node learn-llm/tests/monkey.mjs [章のid[/節のid],…] [1節あたりの手数 (60)] [乱数の種 (1)]
// どの節も、でたらめな順番と速さで押し続け、次のことを確かめる。
//   ・誤りが出ない / 横にはみ出さない / 「undefined」「NaN」のような書きそこないが画面に出ない
//   ・行き来したり、急いで進んだりしても、いまのカードの文と、進み具合の印が合っている
// 見つけたときは、そこまでの手順も出す。同じ種なら、同じ順番で押す。
import { launch } from "./page.mjs";

const want = process.argv[2]?.split(","), HANDS = Number(process.argv[3]) || 60, SEED = Number(process.argv[4]) || 1, PAGES = Number(process.env.PAGES) || 2;
const { browser, url, stop } = await launch(), bad = [];

/** 種の決まった乱数 */
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (t) => [...t].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);

/** 1手進める (ページの中で動く)。r1〜r3 は 0〜1 の乱数。押したものの名前を返す */
const hand = ([r1, r2, r3]) => {
  const seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !e.disabled && getComputedStyle(e).visibility !== "hidden"; };
  const pick = (a) => a[Math.floor(r2 * a.length)], name = (e) => (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().replace(/\s+/g, " ").slice(0, 18);
  const nav = [...document.querySelectorAll(".deck-nav button, .deck-nav a")].filter(seen), parts = [...document.querySelectorAll(".stage-body button, .stage-body [role=button], .stage-body [role=option], .stage-body [role=slider], .stage-body input, .stage-body textarea, .stage-body select, .deck-card button, .deck-card input[type=range]")].filter((e) => seen(e) && !e.closest(".deck-nav") && !e.matches(".term, .ch"));
  if (r1 < 0.6 && parts.length) {
    const e = pick(parts);
    if (e.type === "range") { const lo = Number(e.min || 0), hi = Number(e.max || 100), st = Number(e.step) || 1; e.value = lo + Math.round((r3 * (hi - lo)) / st) * st; e.dispatchEvent(new Event("input", { bubbles: true })); if (r3 > 0.5) e.dispatchEvent(new Event("change", { bubbles: true })); return `つまみ ${name(e)}=${e.value}`; }
    if (e.tagName === "SELECT") { e.selectedIndex = Math.floor(r3 * e.options.length); e.dispatchEvent(new Event("change", { bubbles: true })); return `選ぶ ${name(e)}`; }
    if (/^(INPUT|TEXTAREA)$/.test(e.tagName)) { e.value = r3 > 0.5 ? "ある日、花子は" : ""; e.dispatchEvent(new Event("input", { bubbles: true })); return `書く ${e.value || "(空)"}`; }
    if (e.matches("[role=slider]")) { const b = e.getBoundingClientRect(), at = { bubbles: true, pointerId: 1, clientX: b.left + r3 * b.width, clientY: b.top + b.height / 2 }; if (r2 * 977 % 1 < 0.3) e.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: r3 > 0.5 ? "ArrowRight" : "ArrowLeft" })); else for (const t of ["pointerdown", "pointermove", "pointerup"]) e.dispatchEvent(new PointerEvent(t, at)); return `なぞる ${name(e)} ${Math.round(r3 * 100)}%`; }
    e.click();
    return `押す ${name(e)}`;
  }
  const next = nav.at(-1), back = nav[0], e = r1 < 0.9 ? next : back;
  if (!e || e.tagName === "A") return "そのまま"; // 節の外へは出ない
  e.click();
  return e === next ? "次へ" : "戻る";
};
/** いまの画面を確かめる (ページの中で動く) */
const check = () => {
  const text = document.querySelector(".deck-main")?.innerText || "", wrong = text.match(/undefined|NaN|\[object|Infinity|\[\[|null/);
  return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, wrong: wrong && text.slice(Math.max(0, wrong.index - 20), wrong.index + 20).replace(/\s+/g, " "), at: location.hash, gone: !document.querySelector(".deck-card, .exam, .home, .loading") };
};

async function run(p, id, k, key) {
  const r = rng(hash(key) + SEED * 977), here = `#l-${id}-${k + 1}`, trail = [], errors = [];
  const say = (t) => bad.push(`${id}/${key}: ${t}\n      手順: ${trail.slice(-9).join(" → ")}`);
  p.removeAllListeners();
  p.on("pageerror", (e) => errors.push("例外 " + e.message.slice(0, 200)));
  p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource|ERR_/.test(m.text())) errors.push(`${m.type()} ${m.text().slice(0, 200)}`); });
  await p.goto(url + "#home"); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await p.goto("about:blank"); await p.goto(url + here);
  await p.waitForFunction(() => document.querySelector(".deck-card") && !document.querySelector(".loading"), null, { timeout: 30000 });
  for (let i = 0; i < HANDS; i++) {
    trail.push(await p.evaluate(hand, [r(), r(), r()]));
    // 3回に1回は待たずに続ける。残りは、動きの途中や、動き終えたころに次を押す
    const w = r(); if (w > 0.33) await p.waitForTimeout(w > 0.9 ? 900 : 30 + w * 220);
    if (errors.length) { say(errors[0]); return; }
    const c = await p.evaluate(check);
    if (c.gone) return say("カードが消えた");
    // 節の終わりから先へ出たら、たいていは、すぐに戻ってくる (戻ったときの図も確かめる)
    if (c.at !== here && r() < 0.7) { trail.push("節へ戻る"); await p.evaluate((x) => { location.hash = x; }, here); await p.waitForFunction(() => document.querySelector(".deck-card"), null, { timeout: 15000 }); }
    if (c.over > 0) return say(`横に${c.over}pxはみ出した`);
    if (c.wrong) return say(`書きそこない「${c.wrong}」`);
  }
  await p.waitForTimeout(700);
  if (errors.length) say(errors[0]);
}

const probe = await browser.newPage();
await probe.goto(url); await probe.waitForFunction(() => globalThis.Mame?.flat);
const jobs = (await probe.evaluate(async () => (await Promise.all(Mame.flat.map(async (l) => { const d = await Mame.lessonDef(l.id).catch(() => null); return d ? d.steps.map((s, k) => (s.cards ? [l.id, k, s.id] : null)) : []; }))).flat().filter(Boolean)))
  .filter(([id, , key]) => !want || want.includes(id) || want.includes(`${id}/${key}`));
await probe.close();
const total = jobs.length;
await Promise.all(Array.from({ length: PAGES }, async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 } }), p = await ctx.newPage();
  for (let j; (j = jobs.shift()); ) await run(p, ...j).catch((e) => bad.push(`${j[0]}/${j[2]}: 試験が進めなかった ${e.message.slice(0, 160)}`));
  await ctx.close();
}));
await stop();
console.log(`${total}節を、${HANDS}手ずつ押した (種 ${SEED})`);
console.log(bad.length ? bad.map((b) => "  ・" + b).join("\n") : "問題なし");
process.exit(bad.length ? 1 : 0);
