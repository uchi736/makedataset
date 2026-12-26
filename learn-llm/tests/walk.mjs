// 使い方: node learn-llm/tests/walk.mjs [章のid[/節のid],…] [390x664,720x560]
//   環境変数 SHOT=置き場所 … どのカードも、開いた直後・予想のあと・めあてのあとの画面を写真に残す / DARK=1 … 暗い画面で / CONTRAST=1 … 字と下地の明るさの差も測る (動きは減らす)
// 全部の節を、学ぶ人と同じように1枚ずつ進み、次のことを確かめる。
//   ・スマホの高さでも、図がカードに隠れない / 横にはみ出さない / 小さすぎる字や押しにくい所がない
//   ・予想を選ぶまで進めず、選ぶと、結果の一文が出て進める
//   ・「さわる」のめあてが、手順どおりの操作で本当に済む (手順は tests/walk/<章>.mjs に書く)
//   ・動きの途中で次々に進んでも、誤りが出ず、図と文が正しい状態になる
//   ・指で画面を縦に送ろうとして図に触れても、図の値やめあてが変わらない (幅390のとき)
// 手順の書き方 (tests/walk/<章>.mjs):
//   export default { 節のid: { めあてのid: async (t) => { … } } }
//   t.tap(選択子, 何番目) 押す / t.drag(選択子, 0〜100の値) つまみ / t.type(選択子, 文) / t.wait(ミリ秒) / t.until(選択子) / t.page (Playwright のページ) / t.done(めあて) もう済んだか
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contrast } from "./contrast.mjs";
import { launch } from "./page.mjs";

const here = dirname(fileURLToPath(import.meta.url)), want = process.argv[2]?.split(","), sizes = (process.argv[3] || "390x664,720x560").split(",").map((s) => s.split("x").map(Number));
const { browser, url, stop } = await launch(), bad = [];
const SHOT = process.env.SHOT, scheme = process.env.DARK ? "dark" : "light";
let cards = 0, done = 0;

/** いまの画面を測る (ページの中で動く) */
const measure = () => {
  const $ = (q) => document.querySelector(q), box = (e) => e?.getBoundingClientRect(), body = box($(".stage-body")), card = box($(".deck-card")), nav = box($(".deck-nav")), wide = card.left >= body.right, got = $(".deck").dataset.kind === "got";
  const seen = (e) => { const r = box(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
  const name = (e) => (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 14) || e.className;
  // hide は、図の下が隠れている量。低い画面 (横に持った電話や、大きく拡大した画面) でカードが図の横にあるときは、図だけを送って見られるので数えない
  // 押す所は44px以上。文の中の印 (用語・章) と、札の列の中の札は、行の高さに合わせて36pxまで
  const small = [...document.querySelectorAll(".deck-main button, .deck-main a, .deck-main input, .deck-main select")].filter((e) => seen(e) && !e.matches(".term, .ch, input[type=range]") && !e.closest(".f-vocab-grid, .deck-rail")).filter((e) => { const r = box(e), min = e.matches(".f-tk, .f-bar button, .f-bar *") ? 36 : 43.5; return r.height < min || r.width < Math.min(min, 40); }).map((e) => `${name(e)} ${Math.round(box(e).width)}×${Math.round(box(e).height)}`);
  const tiny = [...document.querySelectorAll(".deck-main *")].filter((e) => seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map((e) => `${name(e)} ${getComputedStyle(e).fontSize}`);
  const text = (q) => ($(q)?.innerText || "").replace(/\s+/g, "");
  return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, hide: got || (wide && innerHeight < 560) ? 0 : Math.round(wide ? body.bottom - innerHeight : body.bottom - Math.min(card.top, nav.top)), high: Math.round(body.height), small, tiny, say: text(".card-say"), result: text(".card-result"), trouble: !!$(".trouble"), locked: $(".deck-go:not(.back)").disabled, kind: $(".deck").dataset.kind };
};

/** 画面を縦に送ろうとした指が、図のあちこちに触れる。図の値と、めあてと、結果の文が変わったら、その場所を返す (ページの中で動く)。
    縦に動かすためのつまみ (touch-action: none) は、別にする */
const swipe = async () => {
  const main = document.querySelector(".deck-main"), b = document.querySelector(".stage-body").getBoundingClientRect(), bad = [];
  const now = () => [[...main.querySelectorAll("input, [aria-valuetext]")].map((e) => (e.value ?? "") + "/" + (e.getAttribute("aria-valuetext") || "")), [...main.querySelectorAll("[data-goal]")].map((e) => e.className), main.querySelector(".card-result")?.textContent || ""].join("|");
  for (let i = 0, last = ""; i < 6; ) { await Mame.sleep(150); const x = now(); i = x === last ? i + 1 : 0; last = x; } // その場の計算が続いているあいだは、触れなくても値が変わる
  for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.25, 0.6]) {
    const x = b.left + b.width * fx, y = b.top + Math.min(b.height, innerHeight - b.top) * fy, e = document.elementFromPoint(x, y);
    if (!e?.closest(".stage-body")) continue;
    let own = false;
    for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).touchAction === "none") own = true;
    if (own) continue;
    const was = now(), send = (type, dy) => e.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y - dy }));
    send("pointerdown", 0); for (const dy of [8, 20, 40]) send("pointermove", dy); send("pointercancel", 40);
    await Mame.sleep(20);
    if (now() !== was) bad.push(`${Math.round(fx * 100)}%, ${Math.round(fy * 100)}%。「${now().split("|").filter((x, i) => x !== was.split("|")[i]).join(" ").slice(0, 60)}」になる`);
  }
  return bad;
};

/** 節を1つ、1枚ずつ進む (only は節の番号。0から) */
async function walk(id, size, only) {
  const file = join(here, "walk", id + ".mjs"), how = existsSync(file) ? (await import(file)).default : {};
  const p = await browser.newPage({ viewport: { width: size[0], height: size[1] }, colorScheme: scheme, reducedMotion: process.env.CONTRAST ? "reduce" : "no-preference" });
  let at = "";
  const say = (t) => bad.push(`${at} ${size.join("×")}: ${t}`);
  p.on("pageerror", (e) => say("例外 " + e.message.slice(0, 200)));
  p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource|ERR_/.test(m.text())) say(`${m.type()} ${m.text().slice(0, 200)}`); });
  await p.goto(url);
  const steps = await p.evaluate((x) => Mame.lessonDef(x).then((d) => d.steps.map((s) => ({ id: s.id, cards: s.cards.map((c) => ({ kind: c.kind, goals: (c.goals || []).map((g) => g.id) })) }))), id);
  const open = async (k) => { await p.evaluate((h) => { Mame.store.reset(); location.hash = ""; return Mame.sleep(30).then(() => { location.hash = h; }); }, `l-${id}-${k}`); await p.waitForSelector(".deck-stage[data-ready]", { timeout: 20000 }).catch(() => say("図の準備が終わらない")); await p.waitForTimeout(250); };
  const next = () => p.evaluate(() => document.querySelector(".deck-go:not(.back)").click());
  for (const [k, s] of steps.entries()) {
    if (k !== only) continue;
    at = `${id}/${s.id}`;
    await open(k + 1);
    for (const [i, c] of s.cards.entries()) {
      at = `${id}/${s.id} ${i + 1}枚目(${c.kind})`; cards++;
      let shots = 0;
      const look = async (when) => {
        if (SHOT) await p.screenshot({ path: join(SHOT, `${id}-${k + 1}-${i + 1}-${shots++}-${size[0]}.png`) });
        if (process.env.CONTRAST) for (const x of await contrast(p)) say(`${when}: 字が読みにくい ${x}`);
        const m = await p.evaluate(measure);
        if (m.over > 0) say(`${when}: 横に${m.over}pxはみ出している`);
        if (m.hide > 6) say(`${when}: 図の下${m.hide}pxが、カードか画面の外に隠れる (図の高さ ${m.high}px)`);
        if (m.trouble) say(`${when}: 図が始まらない`);
        if (m.small.length) say(`${when}: 押しにくい所 ${[...new Set(m.small)].slice(0, 4).join("、")}`);
        if (m.tiny.length) say(`${when}: 小さすぎる字 ${[...new Set(m.tiny)].slice(0, 4).join("、")}`);
        if (m.result.length > 64) say(`${when}: 結果の一文が${m.result.length}字 (60字まで) 「${m.result}」`);
        return m;
      };
      await p.waitForTimeout(350);
      const m = await look("はじめ");
      if (m.kind !== c.kind) say(`画面のカードが ${m.kind}`);
      if (c.kind === "guess") {
        if (!m.locked) say("予想を選ぶ前に、次へ進める");
        const n = await p.locator(".f-pick").count();
        await p.locator(".f-pick").nth(i % n).click();
        await p.waitForFunction(() => document.querySelector(".card-result").textContent.trim(), null, { timeout: 12000 }).catch(() => say("予想を選んでも、結果の一文が出ない"));
        await p.waitForTimeout(500);
        if ((await look("予想のあと")).locked) say("予想を選んでも、次へ進めない");
      }
      if (c.kind === "touch" && size[0] === 390) for (const x of await p.evaluate(swipe)) { say(`指で画面を縦に送ろうとしただけで、図の値が変わる (図の ${x})`); break; }
      for (const g of c.goals) {
        const t = {
          page: p, wait: (ms) => p.waitForTimeout(ms), until: (q, ms = 12000) => p.waitForSelector(q, { timeout: ms }),
          tap: async (q, n = 0) => { await p.locator(".deck-main " + q).nth(n).click({ timeout: 4000 }); await p.waitForTimeout(120); },
          drag: async (q, v) => { await p.locator(".deck-main " + q).first().evaluate((e, x) => { const a = +e.min || 0, b = +e.max || 100, st = +e.step || 1; e.value = Math.round((a + ((b - a) * x) / 100) / st) * st; for (const k of ["input", "change"]) e.dispatchEvent(new Event(k, { bubbles: true })); }, v); await p.waitForTimeout(150); },
          type: async (q, text) => { await p.locator(".deck-main " + q).first().fill(text); await p.waitForTimeout(150); },
          done: (x) => p.evaluate((q) => !!document.querySelector(q), `[data-goal="${x}"].done`),
        };
        if (await t.done(g)) { done++; continue; } // 前のめあての操作で、いっしょに済んだ
        if (!how[s.id]?.[g]) { say(`めあて ${g} の手順が tests/walk/${id}.mjs にない`); continue; }
        try { await how[s.id][g](t); } catch (e) { say(`めあて ${g}: 手順が途中で止まった (${e.message.split("\n")[0].slice(0, 140)})`); }
        if (await p.waitForSelector(`[data-goal="${g}"].done`, { timeout: 10000 }).then(() => true, () => false)) done++; else say(`めあて ${g}: 手順どおりに操作しても、丸が付かない`);
        await p.waitForTimeout(300);
        await look(`めあて ${g} のあと`);
      }
      if (c.kind === "got" && (await p.locator(".got-fold").count())) { // 「大きなモデルでは」を押すと、理由が開いて、下のボタンに隠れない
        await p.locator(".got-fold summary").click(); await p.waitForTimeout(600);
        const hid = await p.evaluate(() => { const t = document.querySelector(".got-fold > p").getBoundingClientRect(); return t.height ? Math.round(t.bottom - document.querySelector(".deck-nav").getBoundingClientRect().top) : 999; });
        if (hid > 2) say(hid === 999 ? "「大きなモデルでは」を押しても、理由が開かない" : `「大きなモデルでは」を開いても、理由の下${hid}pxが隠れる`);
        await look("理由を開いたあと");
      }
      if (i < s.cards.length - 1) await next();
    }
    // 急いで進む人: 動きの途中で、待たずに次へ進む。戻って、もう一度進んでも同じ状態になる
    at = `${id}/${s.id} 急いで進む`;
    await open(k + 1);
    for (let i = 0; i < s.cards.length - 1; i++) { await p.evaluate(() => { document.querySelector(".f-pick:not(:disabled)")?.click(); document.querySelector(".deck-go:not(.back)").click(); }); await p.waitForTimeout(60); }
    await p.waitForTimeout(700);
    const end = await p.evaluate(measure);
    if (end.kind !== "got") say(`最後のカードに着かない (${end.kind})`);
    if (end.result) say(`前のカードの結果が残っている 「${end.result.slice(0, 40)}」`);
    if (end.trouble) say("図が止まった");
    for (let i = 0; i < s.cards.length - 1; i++) { await p.evaluate(() => document.querySelector(".deck-go.back").click()); await p.waitForTimeout(90); }
    await p.waitForTimeout(300);
    if ((await p.evaluate(measure)).kind !== s.cards[0].kind) say("戻っても、はじめのカードにならない");
  }
  await p.close();
}
try {
  const probe = await browser.newPage();
  await probe.goto(url);
  // 節ごとに分けて、4つずつ同時に進む
  const all = await probe.evaluate(() => Promise.all(Mame.flat.map((l) => Mame.lessonDef(l.id).then((d) => d.steps.map((s, k) => [l.id, s.id, k]), () => [])))).then((x) => x.flat());
  await probe.close();
  const jobs = sizes.flatMap((z) => all.filter(([id, sec]) => !want || want.includes(id) || want.includes(`${id}/${sec}`)).map(([id, , k]) => [id, z, k]));
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 4, jobs.length) }, async () => { while (jobs.length) await walk(...jobs.shift()); }));
} finally { await stop(); }
console.log(`${cards}枚のカードを進み、${done}個のめあてを済ませた`);
if (bad.length) { console.error([...new Set(bad)].join("\n")); process.exit(1); }
console.log("問題なし");
