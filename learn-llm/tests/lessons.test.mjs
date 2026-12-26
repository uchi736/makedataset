// 使い方: node --test learn-llm/tests/lessons.test.mjs
// 19章の教材が決まった形で書かれているかと、学習の記録の付け方・合わせ方を確かめる (画面は開かない)。
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const js = join(dirname(fileURLToPath(import.meta.url)), "..", "js");
const load = (p) => vm.runInThisContext(readFileSync(join(js, p), "utf8"), { filename: p });
globalThis.document = { currentScript: { src: "http://localhost/js/app/course.js" } };
load("app/course.js"); load("app/dom.js"); load("lessons/terms.js");
const M = globalThis.Mame, defs = {};
M.lesson = (id, def) => { defs[id] = def; };
M.css = () => {}; // 見た目は、ここでは確かめない
const JA = "[\\u3041-\\u30ff\\u3400-\\u9fff]";
const DONE = /\bdone\(\s*(["'`])([^"'`]+)\1/g; // めあてに丸を付ける呼び出し
const strip = (t) => t.replace(/\[\[(?:ch|no):([\w-]+)\]\]/g, (_, id) => M.ch(id)).replace(/\[\[[\w-]+\|([^\]]+)\]\]/g, "$1").replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ");

/** その章で画面に出る固定の文を、場所の名前つきで集める (実験の中の文は含まない) */
const texts = (d) => [
  ...d.goals.map((t) => ["goals", t]),
  ...d.steps.flatMap((s) => [["title", s.title], ["more", s.more && s.more.title + s.more.html], ["figure", s.figure], ...s.cards.flatMap((c) => [["say", c.say], ["sub", c.sub], ["big", c.big?.t], ["work", c.work], ...(c.options || []).map((o) => ["option", o]), ...(c.goals || []).map((g) => ["goal", g.t])])].map(([k, t]) => [`${s.id}/${k}`, t])),
  ...d.quiz.flatMap((q) => [q.q, q.why, ...(q.options || []).flatMap((o) => [o.t, o.why]), ...(q.items || []).flatMap((i) => (typeof i === "string" ? [i] : [i.t, i.why])), ...(q.bins || [])].map((t) => [`quiz ${q.id}`, t])),
  ...(d.tomorrow || []).map((t) => ["tomorrow", t]), ["explain", d.explain.prompt], ["explain", d.explain.model], ...d.explain.points.map((t) => ["explain", t]), ...(d.sources || []).map((s) => ["sources", s.t]),
].filter(([, t]) => t);

test("数を入れる問いは、「1.6万」のような書き方も読む", () => {
  const cases = [["16000", "個", 16000], ["16,000個", "個", 16000], ["１６０００", "個", 16000], ["1.6万", "個", 16000], ["1万6000", "個", 16000], ["1万6千個", "個", 16000], ["約20万片", "片", 200000],
    ["7000", "億個", 7000], ["7,000億", "億個", 7000], ["7千億個", "億個", 7000], ["59%", "%", 59], ["2.5倍", "倍", 2.5]];
  for (const [text, unit, want] of cases) assert.equal(M.readNumber(text, unit), want, text);
  for (const text of ["", " ", "あ", "3〜5", "万"]) assert.ok(Number.isNaN(M.readNumber(text, "個")), `「${text}」は数ではない`);
});

test("古いブラウザー向けの色が、明るい配色と同じ", () => {
  const css = readFileSync(join(js, "..", "css", "app.css"), "utf8"), old = css.match(/@supports not \(color: light-dark[^{]*\{([\s\S]*?)\n\}/)[1];
  const pairs = [...css.matchAll(/^  (--[\w-]+): light-dark\((#\w+), #\w+\);$/gm)];
  assert.equal(css.match(/light-dark\(/g).length, pairs.length + 1, "色の組は、はじめの :root だけに書く");
  for (const [, k, light] of pairs) assert.ok(old.includes(`${k}: ${light};`), `${k} の控えがない`);
});

test("言葉の切れ目で折る所が、Safari と Firefox のための部品にもそろっている", () => {
  const where = readFileSync(join(js, "app", "wrap.js"), "utf8").match(/let where = "([^"]+)"/)[1].split(", ");
  const want = ["app", "note", "figset", "pages"].flatMap((f) => [...readFileSync(join(js, "..", "css", f + ".css"), "utf8").replace(/\/\*[^]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*auto-phrase/g)].flatMap((m) => m[1].trim().split(/,\s*/)));
  assert.deepEqual([...where].sort(), [...want].sort());
});

test("用語集の「関連する語」と「詳しく扱う章」が実在する", () => {
  for (const [k, t] of Object.entries(M.terms)) {
    assert.ok(t.t && t.d, k);
    assert.ok(M.meta(t.l), `${k}: 章 ${t.l}`);
    for (const s of t.see || []) assert.ok(M.terms[s], `${k}: 関連する語 ${s}`);
  }
});

test("同じ言葉を、章によって違う書き方にしていない", () => {
  const rules = [["丸ごと", /まるごと/], ["手元", /手もと/], ["任せる", /まかせ/], ["絞る", /しぼ[らりるれっ]/], ["壊れる", /こわ[れし]/], ["崩れる", /くずれ/], ["伸びる", /のび[るた]|のば[すし]/], ["桁", /[0-9]けた/], ["正答率", /正解率/], ["たとえば", /例えば/],
    ["切りかえる", /切り替え/], ["入れかえる", /入れ替え/], ["ふつう", /普通/], ["昨日", /きのう/], ["ウェブ", /Webページ/], ["ブラウザー", /ブラウザ(?!ー)/], ["サーバー", /サーバ(?!ー)/], ["GPT-4o", /gpt-4o(?![-_])/], ["公式文書", /公式の手引き|公式ドキュメント/]];
  const files = [...M.flat.map((l) => `lessons/${l.id}.js`), "lessons/terms.js", ...["ask", "course", "exam", "glossary", "playground", "quiz", "record", "review", "shell", "ui"].map((f) => `app/${f}.js`)];
  for (const f of files) {
    const shown = readFileSync(join(js, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/\s.*$/gm, "$1"); // 説明書きは除く
    for (const [want, no] of rules) assert.ok(!no.test(shown), `${f}: 「${shown.match(no)?.[0]}」は「${want}」と書く`);
  }
});

/** 見える字数。用語や章の印は、表示されるときの長さで数える */
const len = (t) => [...strip(t || "").replace(/\s+/g, "")].length;
/** 節 (舞台が1つと、カードが1枚ずつ) の決まり。上限は js/app/deck.js の説明書きと同じ */
function checkStep(s, whole) {
  const max = (what, t, n) => assert.ok(len(t) <= n, `${s.id}: ${what}が${len(t)}字 (${n}字まで) 「${strip(t || "")}」`);
  assert.ok(s.title && s.figure && typeof s.scene === "function", `${s.id}: 題・図の名前・舞台のどれかがない`);
  max("題", s.title, 18);
  const c = s.cards, kinds = c.map((x) => x.kind);
  assert.ok(c.length >= 4 && c.length <= 7, `${s.id}: カードの数 ${c.length}`);
  assert.deepEqual([kinds.indexOf("got"), kinds.lastIndexOf("got")], [c.length - 1, c.length - 1], `${s.id}: 「分かる」は最後に1枚`);
  assert.ok(kinds.includes("touch"), `${s.id}: 「さわる」がない`);
  const keys = c.filter((x) => x.kind === "guess").map((x) => x.key), goals = c.flatMap((x) => x.goals || []).map((g) => g.id);
  for (const [a, what] of [[keys, "予想の鍵"], [goals, "めあての id"]]) assert.equal(new Set(a).size, a.length, `${s.id}: ${what}が重なっている`);
  for (const x of c) {
    assert.ok(["see", "guess", "touch", "got"].includes(x.kind) && x.say, `${s.id}: カードの型か文がない`);
    max(`${x.kind} の文`, x.say, x.kind === "got" ? 50 : 44);
    if (x.kind !== "got") assert.ok(!x.sub, `${s.id}: 添え書きは「分かる」だけ。文は1つにする`);
    max("補足", x.sub, 60); max("「大きなモデルでは」", x.big?.t, 50); max("「仕事では」", x.work, 50);
    if (x.kind === "guess") { assert.ok(x.key && x.options.length >= 2 && x.options.length <= 3, `${s.id}: 予想の札は2〜3枚`); x.options.forEach((o) => max("予想の札", o, 18)); assert.ok(whole.includes(`"${x.key}"`), `${s.id}: 予想 ${x.key}`); }
    if (x.kind === "touch") { assert.ok(x.goals?.length >= 1 && x.goals.length <= 2, `${s.id}: めあては1〜2個`); x.goals.forEach((g) => { max("めあて", g.t, 16); assert.match(g.id, /^[\w-]+$/); }); }
    if (x.kind === "got") { assert.ok(["same", "partly", "mame", "real"].includes(x.big?.as) && x.big.t, `${s.id}: 「大きなモデルでは」の札と理由`); assert.match(x.say, /<mark>/, `${s.id}: 要点に赤線がない`); }
  }
  if (s.more) max("もう一歩", s.more.html, 260);
  assert.ok(c.reduce((n, x) => n + len(x.say) + len(x.sub) + len(x.big?.t) + len(x.work), 0) <= 400, `${s.id}: 1節で見える文が400字を超える`);
  const src = s.scene.toString();
  for (const g of goals) assert.ok(new RegExp(`["'\`]${g}["'\`]`).test(src) || new RegExp(`["'\`]${g}["'\`]`).test(whole.replace(/goals:\s*\[[\s\S]*?\]/g, "")), `${s.id}: めあて ${g} に丸を付ける所が見当たらない`);
  for (const [, , k] of src.matchAll(DONE)) assert.ok(goals.includes(k), `${s.id}: done("${k}") の番号が、この節のめあてにない`);
}

test("章の並び: 題・問い・目安・手がかりの言葉がある", () => {
  for (const l of M.flat) {
    assert.ok(len(l.title) <= 16 && len(l.q) <= 24 && l.min > 0 && l.words.length >= 1 && l.words.length <= 3, l.id);
    assert.ok(existsSync(join(js, "lessons", l.id + ".js")), `${l.id}: 章のファイルがない`);
  }
  assert.equal(new Set(M.flat.map((l) => l.id)).size, M.flat.length);
  // 章の番号を数字で書くと、並びを変えたときにずれる
  for (const l of M.flat) assert.doesNotMatch(readFileSync(join(js, "lessons", l.id + ".js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/\s.*$/gm, "$1"), /(?<![0-9〜])[0-9]{1,2}章/, `${l.id}: 章の番号は [[ch:id]] か [[no:id]] か M.ch(id) で書く`);
});

for (const { id, title } of M.flat) {
  test(`${id}「${title}」`, () => {
    load(`lessons/${id}.js`);
    const d = defs[id];
    assert.ok(d, "M.lesson で登録されていない");
    assert.equal(d.goals.length, 3, "めあては3つ");
    const whole = readFileSync(join(js, "lessons", id + ".js"), "utf8");
    assert.ok(d.steps.length >= 3 && d.steps.length <= 6, `節の数 ${d.steps.length}`);
    const uniq = (a, what) => assert.equal(new Set(a).size, a.length, what + "が重なっている");
    uniq(d.steps.map((s) => s.id), "節の id");
    assert.equal(d.steps.length, M.meta(id).n, "course.js の節の数 (n) と、章の節の数が違う");
    for (const s of d.steps) {
      assert.match(s.id, /^[a-z0-9]+$/, "節の id");
      checkStep(s, whole);
    }
    // 節の外に置いた共通の部品が付ける番号も、どこかの節のめあてに実在する
    for (const [, , k] of whole.matchAll(DONE)) assert.ok(d.steps.some((s) => s.cards.some((c) => c.goals?.some((x) => x.id === k))), `done("${k}") の番号が、どの節のめあてにもない`);
    assert.equal(d.tomorrow?.length, 3, "「あす使うなら」は3行");
    for (const t of d.tomorrow) assert.ok(len(t) <= 44, `あす使うなら ${len(t)}字 「${t}」`);
    assert.equal(d.quiz.length, 4, "確認テストは4問");
    assert.ok(d.quiz.some((q) => q.type === "tap" || q.fig), "図を見て答える問題 (type: \"tap\" か fig) が1問もない");
    uniq(d.quiz.map((q) => q.id), "問題の id");
    assert.deepEqual(M.meta(id).quiz, d.quiz.map((q) => q.id), "course.js の問題の名前と、章の問題の名前が違う");
    assert.ok(new Set(d.quiz.map((q) => q.type || "choice")).size >= 2, "問題の型が1種類しかない");
    for (const q of d.quiz) {
      const type = q.type || "choice", at = `問題 ${q.id}: `;
      assert.ok(q.q, at + "問いがない");
      if (type === "choice" || type === "multi") {
        assert.ok(q.options.length >= 3 && q.options.length <= 5, at + "選択肢の数");
        const n = q.options.filter((o) => o.ok).length;
        assert.ok(type === "choice" ? n === 1 : n >= 1 && n < q.options.length, at + `正解の数 ${n}`);
        for (const o of q.options) assert.ok(o.t && o.why, at + `「${o.t}」に理由がない`);
      } else if (type === "tap") {
        assert.ok(q.parts.length >= 2 && q.parts.length <= 8 && q.parts.some((o) => o.ok) && q.parts.some((o) => !o.ok), at + "押せる所の数か、正解の数");
        for (const o of q.parts) assert.ok((o.name || o.t) && (o.t || o.fig) && o.why, at + `「${o.name || o.t}」に、名前か図か理由がない`);
      } else if (type === "order") assert.ok(q.items.length >= 3 && q.why, at + "並べる項目か解説がない");
      else if (type === "sort") { assert.ok(q.bins.length >= 2); for (const i of q.items) assert.ok(q.bins[i.bin] && i.why, at + `「${i.t}」の行き先か理由がない`); }
      else if (type === "number") assert.ok(Number.isFinite(q.answer) && (q.tol ?? 0) >= 0 && q.unit && q.why, at + "答え・単位・解説のどれかがない、または許す幅がおかしい");
      else assert.fail(at + "知らない型 " + type);
    }
    assert.ok(d.explain.prompt && d.explain.model && d.explain.points.length === 3, "自分の言葉で説明する欄");
    assert.ok(d.sources.length >= 2, "出典が少ない");
    for (const s of d.sources) assert.match(s.u, /^https:\/\/\S+$/, "出典のURL " + s.t);
    for (const [at, x] of texts(d)) {
      for (const [, k] of x.matchAll(/\[\[([\w-]+)\|/g)) assert.ok(M.terms[k], `${at}: 用語集にない鍵 ${k}`);
      for (const [, k] of x.matchAll(/\[\[(?:ch|no):([\w-]+)\]\]/g)) assert.ok(M.no(k), `${at}: ない章 ${k}`);
      const plain = strip(x);
      assert.doesNotMatch(plain, new RegExp(`${JA}[()?!]|[()?!]${JA}`), `${at}: 半角の約物 「${plain.match(new RegExp(`.{0,12}(${JA}[()?!]|[()?!]${JA}).{0,12}`))?.[0]}」`);
      assert.doesNotMatch(plain, /\p{Extended_Pictographic}/u, `${at}: 絵文字`);
      assert.doesNotMatch(plain, /\uFF01|!(?!=)/, `${at}: 感嘆符`);
      assert.doesNotMatch(plain, /やねん|やで。|へんねん|せやから|めっちゃ/, `${at}: 方言`);
    }
  });
}

test("用語集のどの言葉にも、詳しく扱う章の中に、説明を開く印が付いている", () => {
  for (const { id } of M.flat) {
    const seen = new Set([...readFileSync(join(js, `lessons/${id}.js`), "utf8").matchAll(/\[\[([\w-]+)\|/g)].map((m) => m[1]));
    assert.deepEqual(Object.keys(M.terms).filter((k) => M.terms[k].l === id && !seen.has(k)), [], id);
  }
});

/* ------------------------------------------------ 学習の記録 (js/app/store.js) */

const KEY = "sawatte-llm-v1", DAY = 864e5, storeSrc = readFileSync(join(js, "app/store.js"), "utf8");
/** 端末を1台ぶん作り、その記録の道具を返す。disk=ブラウザーに残っている中身 / clock.now=その端末の時計 */
function device(disk, clock) {
  const ctx = vm.createContext({ clock, console, atob, btoa, escape, unescape, encodeURIComponent, decodeURIComponent, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, localStorage: { getItem: (k) => disk[k] ?? null, setItem: (k, v) => { if (disk.full) throw new Error("いっぱい"); disk[k] = v; } }, Mame: { flat: M.flat, knows: (card) => !card.endsWith("/gone") } });
  vm.runInContext("Date.now = () => clock.now;" + storeSrc, ctx);
  return ctx.Mame.store;
}
const plain = (x) => JSON.parse(JSON.stringify(x)); // 別の入れ物で作った値を、比べられる形にする
const saved = (disk) => JSON.parse(disk[KEY]);

test("記録: 正解すると次に出す日が延び、間違えると最初の間隔に戻る", () => {
  const clock = { now: new Date(2026, 0, 10, 12).getTime() }, s = device({}, clock), card = () => plain(s.state.cards["next/a"]);
  const days = () => Math.round((card().due - new Date(clock.now).setHours(0, 0, 0, 0)) / DAY); // 次に出すのは、きょうから何日後か
  const look = () => { const c = card(); return [c.box, days(), c.seen, c.ok, c.miss]; };
  s.answer("next/a", false);
  assert.deepEqual(look(), [0, 1, 1, 0, 1], "間違えた問題は、あす出す");
  assert.deepEqual(plain([s.due(), s.due(clock.now + 2 * DAY), s.missed(), s.next()]), [[], ["next/a"], ["next/a"], card().due]);
  clock.now += 2 * DAY; s.answer("next/a", true);
  assert.deepEqual(look(), [1, 3, 2, 1, 1], "1度の正解では、間違えた問題の印は消えない");
  clock.now += 4 * DAY; s.answer("next/a", true);
  assert.deepEqual(look(), [2, 7, 3, 2, 0], "続けて正解すると、間隔が延び、印が消える");
  const due = card().due;
  s.answer("next/a", true);
  assert.deepEqual([card().box, card().due, card().seen], [2, due, 4], "出す日より前に正解しても、間隔は進めない");
  clock.now += 8 * DAY; s.answer("next/a", true);
  assert.deepEqual(look().slice(0, 2), [3, 14]);
  clock.now += 15 * DAY; s.answer("next/a", false);
  assert.deepEqual(look(), [0, 1, 6, 4, 1], "間違えたら、最初の間隔に戻る");
  for (let i = 0; i < 9; i++) { clock.now += 61 * DAY; s.answer("next/a", true); }
  assert.deepEqual(look().slice(0, 2), [5, 60], "間隔は60日まで");
});

test("記録: 文字列に書き出して、ほかの端末でも、消したあとでも取り込める", () => {
  const clock = { now: 1.7e12 }, disk = {}, a = device(disk, clock), all = (s) => plain([s.state.lessons, s.state.cards]);
  a.visit("next", 2); a.task("next", "guess.pick"); a.finish("next", 3, 4); a.answer("next/output", true); a.visit("token", 1);
  const text = a.export(), before = all(a);
  assert.match(text, /^[A-Za-z0-9+/=]+$/, "貼り付けやすい文字だけでできている");
  const b = device({}, clock);
  b.import(`  ${text}\n`);
  assert.deepEqual(all(b), before);
  assert.equal(b.done(), 1);
  // 消したあとに同じ文字列を取り込んでも戻る。読み直しても残る
  clock.now += 1000; a.reset();
  assert.deepEqual([a.done(), all(a)], [0, [{}, {}]]);
  clock.now += 1000; a.import(text);
  const again = device(disk, clock);
  assert.deepEqual([again.done(), plain(again.lesson("next").tasks), Object.keys(again.state.cards), again.lesson("token").at > 0], [1, { "guess.pick": 1 }, ["next/output"], true]);
  for (const bad of ["", "こわれた文字列", btoa(JSON.stringify({ v: 2 }))]) assert.throws(() => a.import(bad), `「${bad}」は取り込まない`);
  assert.equal(a.done(), 1, "取り込めなかったときは、記録を変えない");
});

test("記録: 「すべて消す」より前に始めた章は、ほかの端末で開いただけでは戻らない", () => {
  // この端末は、前の版が付けた記録 (始めた時刻がない) を持ったまま閉じていた
  const clock = { now: 1.7e12 }, was = clock.now - 3 * DAY, done = { step: 5, tasks: { "guess.pick": 1 }, done: was, score: 4, total: 4, now: 1, at: was };
  const disk = { [KEY]: JSON.stringify({ v: 1, lessons: { next: done, token: done }, cards: { "next/output": { box: 1, seen: 1, ok: 1, run: 1, miss: 0, due: was + 3 * DAY, at: was } }, last: "next", at: was }) }, s = device(disk, clock);
  assert.equal(s.done(), 2);
  s.visit("next", 1); // 読んでいた章のまま、開き直す
  assert.equal(saved(disk).lessons.next.from, was, "古い形の記録にも、始めた時刻が付く");
  // そのあいだに、ほかの端末で「すべて消す」が押されていた
  const wiped = { v: 1, lessons: {}, cards: {}, last: null, at: clock.now - DAY, reset: clock.now - DAY }, got = plain(s.merge(s.state, wiped));
  assert.deepEqual([Object.keys(got.lessons), Object.keys(got.cards), got.last, got.reset], [[], [], null, wiped.reset]);
  assert.deepEqual(plain(s.merge(wiped, s.state)), got, "合わせる順を入れかえても同じ");
  // 消したあとに始めた章は残る。2つの記録を合わせると、進んでいる方と、早く始めた方の時刻が残る
  const fresh = device({ [KEY]: JSON.stringify(wiped) }, clock);
  fresh.visit("embed", 2); clock.now += 1000; fresh.finish("embed", 4, 4);
  const other = { v: 1, lessons: { embed: { step: 3, tasks: { "a.b": 1 }, done: 0, score: -1, total: 0, now: 3, at: clock.now - 500, from: clock.now - 5000 } }, cards: {}, last: "embed", at: clock.now - 500, reset: wiped.reset };
  const both = plain(fresh.merge(fresh.state, other)).lessons.embed;
  assert.deepEqual([both.step, both.tasks, both.done > 0, both.score, both.from], [3, { "a.b": 1 }, true, 4, clock.now - 5000]);
});

test("記録: 時計がずれていても、消したものは消え、新しい記録は古い記録に負けない", () => {
  const clock = { now: 1.7e12 }, disk = {}, s = device(disk, clock), reopen = () => device(disk, clock);
  // 時計が2日進んでいるあいだに付いた記録も、時計を直してから消せる
  clock.now += 2 * DAY; s.finish("next", 4, 4); s.answer("next/output", true);
  clock.now -= 2 * DAY; s.reset();
  assert.deepEqual([s.done(), Object.keys(s.state.cards), reopen().done()], [0, [], 0]);
  assert.ok(s.state.reset > clock.now + DAY, "消した時刻は、残っていたどの記録よりも後");
  // 進んだ時計で消したあと、時計を直してから進めた記録は残る
  const t = device({}, clock), far = {};
  clock.now += 2 * 36e5; t.reset(); clock.now -= 2 * 36e5;
  t.finish("token", 3, 4); t.answer("token/count", true);
  assert.deepEqual([t.done(), Object.keys(t.state.cards)], [1, ["token/count"]]);
  // 進んだ時計で答えた問題に、時計を直してから答え直す。新しい答えのほうが残る。「続きから」の章も新しいほうになる
  const u = device(far, clock);
  clock.now += 2 * DAY; u.answer("next/loop", true); u.visit("next", 3);
  clock.now -= 2 * DAY; u.answer("next/loop", false); u.visit("token", 1); u.visit("next", 1);
  const v = device(far, clock);
  assert.deepEqual([v.state.cards["next/loop"].seen, v.state.cards["next/loop"].miss, v.lesson("next").now, v.state.last], [2, 1, 1, "next"]);
});

test("記録: 項目の足りない記録や壊れた記録が残っていても、続けて使える", () => {
  const broken = [{ v: 1 }, { v: 1, lessons: { next: {} }, cards: {} }, { v: 1, lessons: { next: { done: 5, score: 4, total: 4, at: 5 } }, cards: {}, last: "zzz" }, { v: 2, lessons: { next: { done: 1 } } }, "abc", 5, { v: 1, lessons: null, cards: null }, { v: 1, lessons: { next: null, token: 3 }, cards: { a: null, b: "x" } }, { v: 1, lessons: "abc", cards: 7 }];
  for (const text of [...broken.map((x) => JSON.stringify(x)), "{こわれた"]) {
    const disk = { [KEY]: text }, s = device(disk, { now: 1.7e12 });
    s.visit("next", 1); s.task("next", "guess.pick"); s.answer("next/output", true); s.finish("token", 3, 4);
    assert.deepEqual([s.state.last, plain(s.lesson("next").tasks), Object.keys(s.state.cards), !!s.lesson("token").done, saved(disk).v], ["next", { "guess.pick": 1 }, ["next/output"], true, 1], text);
  }
  // 数のはずの項目が数でない記録も、数として読める
  const s = device({ [KEY]: JSON.stringify({ v: 1, lessons: { next: { step: "x", at: "きのう", score: null } }, cards: { "next/a": {}, "next/b": { box: -3, seen: "2", at: 1 }, "next/c": { box: 99, seen: 1, ok: 1, due: 1, at: 1 } } }) }, { now: 1.7e12 });
  const nums = (o, keys) => keys.map((k) => o[k]);
  assert.deepEqual(nums(s.lesson("next"), ["step", "at", "score", "done", "total"]), [0, 0, -1, 0, 0]);
  assert.deepEqual(plain(s.cards()).map(([k, c]) => [k, ...nums(c, ["box", "seen", "ok", "due"])]), [["next/a", 0, 0, 0, 0], ["next/b", 0, 0, 0, 0], ["next/c", 5, 1, 1, 1]]);
});

test("記録: 前の版にだけあった問題は、復習の数に入れない", () => {
  const clock = { now: 1.7e12 }, s = device({}, clock);
  for (const card of ["next/output", "next/gone", "token/gone"]) s.answer(card, false);
  clock.now += 2 * DAY;
  assert.deepEqual(plain([s.due(), s.missed(), s.cards().map(([k]) => k)]), [["next/output"], ["next/output"], ["next/output"]]);
  s.answer("next/output", true);
  assert.equal(s.next(), s.state.cards["next/output"].due);
});

test("記録: 残せないブラウザーを見分ける。すべて消すと、覚えているほかのものも忘れる", () => {
  const clock = { now: 1.7e12 }, disk = {}, s = device(disk, clock);
  let n = 0;
  s.wiped(() => n++);
  s.finish("next", 4, 4);
  assert.equal(s.held(), true);
  disk.full = true;
  assert.equal(s.held(), false);
  s.visit("token", 1); // 書けなくても、開いているあいだは覚えている
  assert.deepEqual([s.done(), s.lesson("token").step], [1, 1]);
  s.reset();
  assert.deepEqual([n, s.done()], [1, 0]);
});
