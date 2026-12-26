// 使い方: node learn-llm/tests/hurry.mjs [章のid[/節のid],…]
//   環境変数 WAITS=80,500,1000,1700 … 次へ進むまでに待つミリ秒 / JOBS=4 … 同時に開く画面の数 / SHOT=置き場所 … 図が違ったカードを、ゆっくりと急ぎの2枚の写真に残す
// 動きの途中で先へ進んでも、ゆっくり進んだときと同じ図に落ち着くかを確かめる。
//   ・先に、1枚ずつ動きが止まるまで待って進み、そのときの図を覚える
//   ・次に、1枚おきに動きの途中で先へ進み、着いた先の図を、覚えた図と比べる。予想は、着いてすぐに選ぶ場合も試す
//   ・止まらずに動き続ける図 (お手本をくり返し見せるもの) は、ゆっくり見ているあいだに出た図と、使っている部品の顔ぶれが同じなら合格
//   ・使っている部品の顔ぶれが同じで、中の字や数だけが違うときは、不合格にせず「中身だけ違う」として並べる (書かせた文の長さや、引いたくじの回数など、進み方で変わってよいものがあるため。目で確かめる)
// 図は、見えている物の種類・字・場所・大きさ・色で比べる。日付と乱数は、毎回同じ値になるように止めておく。点滅のように、見た目の指定だけでくり返す動きは比べない。
import { join } from "node:path";
import { launch } from "./page.mjs";

const want = process.argv[2]?.split(","), WAITS = (process.env.WAITS || "80,500,1000,1700").split(",").map(Number), JOBS = Number(process.env.JOBS) || 4, SHOT = process.env.SHOT;
const { browser, url, stop } = await launch(), bad = [], note = [];

/** 舞台に見えている物を、1つずつ文字の列にする (ページの中で動く) */
const snap = () => {
  const sheet = document.querySelector(".stage-sheet"), a = sheet.getBoundingClientRect(), out = [], parts = new Set(), n = Math.round;
  const blink = document.getAnimations().filter((x) => x.effect?.getTiming().iterations === Infinity).map((x) => x.effect.target).filter(Boolean);
  for (const e of sheet.querySelectorAll("*")) {
    if (e.closest("defs, .sr")) continue;
    const b = e.getBoundingClientRect(); if (!b.width && !b.height) continue;
    const c = getComputedStyle(e); if (c.visibility === "hidden" || +c.opacity < 0.05) continue;
    const text = [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.data.trim()).join(""), svg = e instanceof SVGElement;
    if (svg && /^(g|svg|tspan)$/i.test(e.tagName) && !text) continue;
    const tag = e.tagName.toLowerCase(), name = tag + "." + (e.getAttribute("class") || "").trim().split(/\s+/).sort().join(".");
    parts.add(name);
    if (blink.some((x) => x.contains(e))) { out.push(name + " | " + text); continue; }
    if (/^約?[\d.,]+(ミリ)?秒$/.test(text)) { out.push(name + " | " + text.replace(/[\d.,]+(ミリ)?秒/, "測った時間")); continue; } // その場で測る計算の時間は、開くたびに変わる
    out.push([tag, text, n(b.x - a.x), n(b.y - a.y), n(b.width), n(b.height), (+c.opacity).toFixed(1), svg ? c.fill.replace(/"[^"]*"/, "") + c.stroke : c.color + c.backgroundColor + c.borderTopColor, e.value ?? "", e.getAttribute("aria-pressed") ?? ""].join(" | "));
  }
  return { fig: out.join("\n"), parts: [...parts].sort().join("\n"), result: document.querySelector(".card-result")?.innerText.trim() || "" };
};
const tick = (ms) => new Promise((r) => setTimeout(r, ms));

/** 動きが止まるまで見る。止まれば { still }、12秒たっても動いていれば、出てきた部品の顔ぶれの集まり { loop } */
async function settle(p, hold = 1400) {
  let last = null, since = 0; const seen = new Set();
  for (const t0 = Date.now(); Date.now() - t0 < 12000; ) {
    const s = await p.evaluate(snap); seen.add(s.parts);
    if (!last || s.fig !== last.fig) { last = s; since = Date.now(); } else if (Date.now() - since > hold) return { still: s.fig, parts: s.parts, result: s.result, loop: null };
    await tick(180);
  }
  return { still: null, result: last.result, loop: seen };
}
/** 覚えた図に落ち着くのを待つ。落ち着けば null、違えば { t 違う所の説明, light 部品の顔ぶれは同じ } */
async function same(p, ref) {
  let s, since = 0, hits = 0; const say = (x) => ({ ...x, s });
  for (const t0 = Date.now(); Date.now() - t0 < 15000; ) {
    s = await p.evaluate(snap);
    const ok = ref.loop ? ref.loop.has(s.parts) : s.fig === ref.still && s.result === ref.result;
    if (ref.loop) { if (ok && ++hits >= 3) return null; }
    else if (!ok) since = 0; else if (!since) since = Date.now(); else if (Date.now() - since > 1200) return null;
    await tick(180);
  }
  if (ref.loop) return say({ t: "動き続ける図に、ゆっくり見たときには出ない部品がある" });
  const light = s.parts === ref.parts && !s.result === !ref.result;
  if (s.fig === ref.still) return say({ light, t: `結果の文が違う 「${s.result.slice(0, 40)}」 / ゆっくりなら 「${ref.result.slice(0, 40)}」` });
  const a = s.fig.split("\n"), b = ref.still.split("\n"), i = a.findIndex((x, k) => x !== b[k]);
  return say({ light, t: `図が違う (${a.length}個 / ゆっくりなら${b.length}個)\n      いま　　　: ${a[i] ?? "(ここで終わり)"}\n      ゆっくりなら: ${b[i < 0 ? a.length : i] ?? "(ここで終わり)"}` });
}

async function section(id, k, key, kinds) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 664 } });
  await ctx.addInitScript(() => { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; Date.now = () => 1767225600000; });
  const p = await ctx.newPage(), name = (i) => `${id}/${key} ${i + 1}枚目(${kinds[i]})`;
  let at = "";
  p.on("pageerror", (e) => bad.push(`${at}: 例外 ${e.message.slice(0, 200)}`));
  const open = async () => { await p.goto(url + "#home"); await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await p.goto("about:blank"); await p.goto(`${url}#l-${id}-${k + 1}`); await p.waitForSelector(".deck-stage[data-ready]", { timeout: 40000 }); };
  const next = () => p.evaluate(() => document.querySelector(".deck-go:not(.back)").click()), pick = () => p.evaluate(() => document.querySelector(".f-pick:not(:disabled)").click());
  const ref = {}, miss = [], shot = async (tag) => { if (SHOT) await p.screenshot({ path: join(SHOT, `hurry-${id}-${k + 1}-${tag}.png`) }); };
  const slow = async (hold) => {
    await open();
    for (const [i, kind] of kinds.entries()) {
      ref[i] = await settle(p, hold); await shot(`${i + 1}-0`);
      if (kind === "guess") { await pick(); await p.waitForFunction(() => document.querySelector(".card-result").textContent.trim(), null, { timeout: 20000 }).catch(() => bad.push(`${name(i)}: 予想を選んでも、結果の文が出ない`)); ref[i + "p"] = await settle(p, hold); await shot(`${i + 1}-1`); }
      if (i < kinds.length - 1) await next();
    }
  };
  await slow();
  for (const [w, ms] of WAITS.entries()) for (const odd of [0, 1]) {
    await open();
    for (const [i, kind] of kinds.entries()) {
      at = `${name(i)} 前のカードで${ms}ミリ秒`;
      const tell = async (r, how) => { const x = await same(p, ref[r]); if (x) { miss.push({ ...x, r, at: at + how }); await shot(`${i + 1}-${ms}${how ? "p" : ""}`); } };
      if (i % 2 === odd) { await tick(ms); if (kind === "guess") { await pick(); await tick(ms); } }
      else if (kind !== "guess") await tell(i, "");
      else { if (w % 2 === 0) await tell(i, ""); else await tick(40); await pick(); await tell(i + "p", w % 2 ? "、着いてすぐ予想" : "、予想のあと"); }
      if (i < kinds.length - 1) await next();
    }
  }
  // 違ったときは、お手本のほうが途中だったのかもしれない (混んだ機械では、計算を待つあいだ、図が止まって見える)。もっと長く待って撮り直し、もう一度比べる
  if (miss.length) { await slow(4000); for (const x of miss) { const r = ref[x.r]; if (r.loop ? !r.loop.has(x.s.parts) : x.s.fig !== r.still || x.s.result !== r.result) (x.light ? note : bad).push(`${x.at}: ${x.t}`); } }
  await ctx.close();
}

const probe = await browser.newPage();
await probe.goto(url); await probe.waitForFunction(() => globalThis.Mame?.flat);
const jobs = (await probe.evaluate(async () => (await Promise.all(Mame.flat.map(async (l) => { const d = await Mame.lessonDef(l.id).catch(() => null); return d ? d.steps.map((s, k) => (s.cards ? [l.id, k, s.id, s.cards.map((c) => c.kind)] : null)) : []; }))).flat().filter(Boolean)))
  .filter(([id, , key]) => !want || want.includes(id) || want.includes(`${id}/${key}`));
await probe.close();
const total = jobs.length;
await Promise.all(Array.from({ length: JOBS }, async () => { for (let j; (j = jobs.shift()); ) await section(...j).catch((e) => bad.push(`${j[0]}/${j[2]}: 試験が進めなかった ${e.message.slice(0, 200)}`)); }));
await stop();
console.log(`${total}節を、${WAITS.length}通りの速さで、急いで進んだ`);
if (note.length) console.log(`中身だけ違う (${note.length}か所。進み方で変わってよいものかを、目で確かめる)\n` + note.map((b) => "  - " + b).join("\n"));
console.log(bad.length ? bad.map((b) => "  ・" + b).join("\n") : "問題なし");
process.exit(bad.length ? 1 : 0);
