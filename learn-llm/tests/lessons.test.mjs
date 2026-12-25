// 使い方: node --test learn-llm/tests/lessons.test.mjs
// 19章の教材が決まった形で書かれているかを確かめる (画面は開かない)。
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
const strip = (t) => t.replace(/\[\[[\w-]+\|([^\]]+)\]\]/g, "$1").replace(/<[^>]+>/g, " ").replace(/&\w+;/g, " ");

/** その章で画面に出る固定の文を、場所の名前つきで集める (実験の中の文は含まない) */
const texts = (d) => [
  ...d.goals.map((t) => ["goals", t]),
  ...d.steps.flatMap((s) => [["title", s.title], ["labTitle", s.labTitle], ["text", s.text], ["point", s.point], ["more", s.more && s.more.title + s.more.html], ...(s.tasks || []).map((t) => ["task", t.text])].map(([k, t]) => [`${s.id}/${k}`, t])),
  ...d.quiz.flatMap((q) => [q.q, q.why, ...(q.options || []).flatMap((o) => [o.t, o.why]), ...(q.items || []).flatMap((i) => (typeof i === "string" ? [i] : [i.t, i.why])), ...(q.bins || [])].map((t) => [`quiz ${q.id}`, t])),
  ["explain", d.explain.prompt], ["explain", d.explain.model], ...d.explain.points.map((t) => ["explain", t]), ...(d.sources || []).map((s) => ["sources", s.t]),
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

for (const { id, title } of M.flat) {
  test(`${id}「${title}」`, (t) => {
    if (!existsSync(join(js, "lessons", id + ".js"))) return t.skip("まだ書かれていない");
    load(`lessons/${id}.js`);
    const d = defs[id];
    assert.ok(d, "M.lesson で登録されていない");
    assert.equal(d.goals.length, 3, "めあては3つ");
    assert.ok(d.steps.length >= 3 && d.steps.length <= 5, `節の数 ${d.steps.length}`);
    const uniq = (a, what) => assert.equal(new Set(a).size, a.length, what + "が重なっている");
    uniq(d.steps.map((s) => s.id), "節の id");
    for (const s of d.steps) {
      assert.match(s.id, /^[a-z0-9]+$/, "節の id");
      assert.ok(s.title && s.text && s.point && typeof s.lab === "function", `${s.id}: 題・本文・要点・実験のどれかがない`);
      assert.ok(s.tasks?.length >= 1 && s.tasks.length <= 4, `${s.id}: 課題の数`);
      uniq(s.tasks.map((x) => x.id), `${s.id}: 課題の id `);
      const src = s.lab.toString(), all = readFileSync(join(js, "lessons", id + ".js"), "utf8");
      for (const x of s.tasks) assert.ok(new RegExp(`["'\`]${x.id}["'\`]`).test(src) || new RegExp(`done\\([^)]*${x.id}`).test(all) || new RegExp(`["'\`]${x.id}["'\`]`).test(all.replace(/tasks:\s*\[[\s\S]*?\n?\s*\]/g, "")), `${s.id}: 課題 ${x.id} に丸を付ける所が見当たらない`);
    }
    assert.equal(d.quiz.length, 4, "確認テストは4問");
    uniq(d.quiz.map((q) => q.id), "問題の id");
    assert.ok(new Set(d.quiz.map((q) => q.type || "choice")).size >= 2, "問題の型が1種類しかない");
    for (const q of d.quiz) {
      const type = q.type || "choice", at = `問題 ${q.id}: `;
      assert.ok(q.q, at + "問いがない");
      if (type === "choice" || type === "multi") {
        assert.ok(q.options.length >= 3 && q.options.length <= 5, at + "選択肢の数");
        const n = q.options.filter((o) => o.ok).length;
        assert.ok(type === "choice" ? n === 1 : n >= 1 && n < q.options.length, at + `正解の数 ${n}`);
        for (const o of q.options) assert.ok(o.t && o.why, at + `「${o.t}」に理由がない`);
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
      const plain = strip(x);
      assert.doesNotMatch(plain, new RegExp(`${JA}[()?!]|[()?!]${JA}`), `${at}: 半角の約物 「${plain.match(new RegExp(`.{0,12}(${JA}[()?!]|[()?!]${JA}).{0,12}`))?.[0]}」`);
      assert.doesNotMatch(plain, /\p{Extended_Pictographic}/u, `${at}: 絵文字`);
      assert.doesNotMatch(plain, /\uFF01|!(?!=)/, `${at}: 感嘆符`);
      assert.doesNotMatch(plain, /やねん|やで。|へんねん|せやから|めっちゃ/, `${at}: 方言`);
    }
  });
}

test("用語集のどの言葉にも、本文で点線の札が付いている", () => {
  const seen = new Set(M.flat.flatMap(({ id }) => [...readFileSync(join(js, `lessons/${id}.js`), "utf8").matchAll(/\[\[([\w-]+)\|/g)].map((m) => m[1])));
  assert.deepEqual(Object.keys(M.terms).filter((k) => !seen.has(k)), []);
});
