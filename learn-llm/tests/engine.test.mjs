// 使い方: node --test learn-llm/tests/
// JavaScript のエンジンが、訓練に使った JAX の計算と一致することを確かめる。
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const js = join(here, "..", "js");
const data = process.env.MAME_DATA || join(js, "data");
const load = (p) => vm.runInThisContext(readFileSync(p, "utf8"), { filename: p });
["tokenizer", "sample", "model", "train", "search", "stats", "village", "calc"].forEach((f) => load(join(js, "engine", f + ".js")));
["tokenizer", "world", "w-base", "w-sft", "w-tool", "w-calc", "finder"].forEach((f) => { try { load(join(data, f + ".js")); } catch (e) { if (e.code !== "ENOENT") throw e; } });
const M = globalThis.Mame;
const fx = JSON.parse(readFileSync(process.env.MAME_FIXTURES || join(here, "fixtures.json"), "utf8"));
const tok = new M.Tokenizer(M.data.tokenizer);
const models = {};
const model = (n) => (models[n] ??= M.unpack(M.data["w-" + n]));

test("トークンの切り方が Python と同じ", () => {
  for (const { text, ids } of fx.tokenize) {
    assert.deepEqual(tok.encode(text), ids, text);
    if (!ids.includes(tok.unk)) assert.equal(tok.decode(ids), text);
  }
});

test("次のトークンの得点が JAX と同じ", () => {
  for (const { model: name, ids, last } of fx.logits) {
    const { logits } = model(name).run(ids);
    const worst = Math.max(...last.map((v, i) => Math.abs(v - logits[i])));
    assert.ok(worst < 2e-3, `${name}: ずれの最大 ${worst}`);
  }
});

test("差分と座標の直しを足したモデルも、JAX と同じ", { skip: !fx.tool && "まだ訓練していない" }, () => {
  const sft = model("sft"), before = sft.w.wte.slice(), m = sft.withLora(model("tool")), { logits } = m.run(fx.tool.ids);
  const worst = Math.max(...fx.tool.last.map((v, i) => Math.abs(v - logits[i])));
  assert.ok(worst < 2e-3, `ずれの最大 ${worst}`);
  assert.equal(tok.vocab[M.argmax(logits)], "川");
  assert.deepEqual(sft.w.wte, before, "元の重みが変わっている");
});

test("注意の重みが JAX と同じで、合計が1になる", () => {
  const { att } = model(fx.att.model).run(fx.att.ids, { inspect: true });
  fx.att.last.forEach((hs, l) => hs.forEach((row, h) => {
    const mine = att[l][h].at(-1);
    row.forEach((v, j) => assert.ok(Math.abs(v - mine[j]) < 1e-4));
    assert.ok(Math.abs(mine.reduce((a, b) => a + b, 0) - 1) < 1e-5);
  }));
});

const asModel = ({ cfg, w }) => {
  const f = (a) => Float32Array.from(a);
  return new M.TinyLM(cfg, { wte: f(w.wte), wpe: f(w.wpe), nf: f(w.nf), blocks: w.blocks.map((b) => Object.fromEntries(Object.entries(b).map(([k, a]) => [k, f(a)]))) });
};

test("逆伝播の勾配が JAX の自動微分と同じ", () => {
  const m = asModel(fx.grad), g = M.zeroGrads(m.cfg);
  const loss = M.backprop(m.cfg, m.w, fx.grad.ids, fx.grad.mask, g);
  assert.ok(Math.abs(loss - fx.grad.loss) < 1e-4, `損失 ${loss} と ${fx.grad.loss}`);
  const mine = M.flatWeights(g), ref = M.flatWeights(fx.grad.g);
  for (const k in ref) ref[k].forEach((v, i) => assert.ok(Math.abs(v - mine[k][i]) < 2e-4 + 2e-3 * Math.abs(v), `${k}[${i}] ${mine[k][i]} と ${v}`));
});

test("学習で損失が下がる", () => {
  const cfg = { vocab: 12, ctx: 16, d: 16, layers: 1, heads: 2 }, m = M.freshModel(cfg, 1), t = new M.Trainer(m, { lr: 1e-2 });
  const batch = [{ ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, { ids: [0, 9, 8, 7, 6, 5, 4, 3, 2, 1] }];
  const first = t.step(batch);
  let last;
  for (let i = 0; i < 150; i++) last = t.step(batch);
  assert.ok(first > 2 && last < 0.3, `${first} → ${last}`);
});

test("確率の絞り込みは合計1を保つ", () => {
  const p = M.softmax([3, 2, 1, 0, -1], 0.7);
  for (const o of [{ topK: 2 }, { topP: 0.8 }, { topK: 3, topP: 0.5 }]) {
    const q = M.filter(p, o);
    assert.ok(Math.abs(q.reduce((a, b) => a + b, 0) - 1) < 1e-12);
  }
  assert.equal(M.filter(p, { topK: 2 }).filter((v) => v > 0).length, 2);
});

test("BPE の学習は、いちばん多い組から順にまとめる", () => {
  const b = new M.BpeTrainer("たぬきとたぬき\nたぬきのたね");
  const p = b.step();
  assert.equal(p.n, 3);
  while (b.step());
  assert.ok(b.vocab.includes("たぬき"));
});

test("量子化は、ビット数を減らすほど誤差が増える", () => {
  const m = model("base"), ids = fx.logits[0].ids, ref = m.run(ids).logits;
  const err = [8, 6, 4, 3, 2].map((b) => { const z = m.quantized(b).run(ids).logits; return Math.sqrt(z.reduce((s, v, i) => s + (v - ref[i]) ** 2, 0) / z.length); });
  for (let i = 1; i < err.length; i++) assert.ok(err[i] > err[i - 1], err.join(" "));
});

test("BM25 は、問いの語を含む文書を上に並べる", () => {
  const docs = ["太郎の仕事は大工です。", "花子は犬を飼っています。", "太郎は柿が好きです。"];
  const r = new M.Bm25(docs).search("花子が飼っている動物は何ですか。");
  assert.equal(r[0].i, 1);
  assert.ok(r[0].score > r[1].score);
});

test("文書の分割は、重なりを含めて元の文を漏らさない", () => {
  const t = "あいうえおかきくけこさしすせそ", c = M.chunk(t, 6, 2);
  assert.equal(c.map((x, i) => (i ? x.text.slice(2) : x.text)).join(""), t);
});

test("統計の道具が既知の値と合う", () => {
  const [lo, hi] = M.wilson(8, 10);
  assert.ok(Math.abs(lo - 0.4902) < 1e-3 && Math.abs(hi - 0.9433) < 1e-3, `${lo} ${hi}`);
  assert.ok(Math.abs(M.binomAtLeast(5, 3, 0.6) - 0.68256) < 1e-5);
  assert.ok(Math.abs(M.signTest(8, 2) - 0.109375) < 1e-9);
});

test("主成分は、いちばん散らばる向きを見つける", () => {
  const r = M.rng(4), rows = Array.from({ length: 200 }, () => { const t = r() - 0.5; return [3 * t, 4 * t, 0.01 * r()]; });
  const { axes } = M.pca(rows, 1);
  assert.ok(Math.abs(Math.abs(axes[0][0]) - 0.6) < 0.01 && Math.abs(Math.abs(axes[0][1]) - 0.8) < 0.01);
});

test("低ランク近似は、本数を増やすと元の行列に近づく", () => {
  const n = 6, m = 5, A = Float64Array.from({ length: n * m }, (_, i) => Math.sin(i * 1.7) + (i % 3));
  const err = [1, 2, 5].map((r) => { const B = new Float64Array(n * m); for (const { u, s, v } of M.lowRank(A, n, m, r)) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) B[i * m + j] += s * u[i] * v[j]; return Math.hypot(...B.map((x, i) => x - A[i])); });
  assert.ok(err[0] > err[1] && err[1] > err[2] && err[2] < 1e-6, err.join(" "));
});

test("埋め込み検索は、村の事実をすべて1位で見つける", { skip: !M.data.finder && "finder.js がまだない" }, async () => {
  M.tok ??= tok;
  M.load ??= async () => {};
  const f = await M.finder(), w = M.data.world, items = w.names.flatMap((n) => Object.keys(w.attrs).map((a) => ({ q: M.village.question(n, a), d: M.village.sentence(n, a, w.facts[n][a]) })));
  const ix = f.index(items.map((x) => x.d));
  const hit = items.filter((x, i) => ix.search(x.q)[0].i === i).length;
  assert.equal(hit, items.length);
});

test("順位の合わせ方は、両方で上位のものを優先する", () => {
  const r = M.fuse([[{ i: 0 }, { i: 1 }, { i: 2 }], [{ i: 1 }, { i: 2 }, { i: 0 }]]);
  assert.equal(r[0].i, 1);
});

test("足し算の途中の式が正しい", () => {
  assert.deepEqual(M.calc.steps(347, 586), ["7+6=13", "4+8+1=13", "3+5+1=9"]);
  assert.deepEqual(M.calc.steps(95, 7), ["5+7=12", "9+0+1=10"]);
  assert.equal(M.calc.carries(347, 586), 2);
  assert.ok(M.calc.problems(M.rng(1), 3, 20).every(([a, b]) => a > 99 && b < 1000 && M.calc.held(a, b)));
  // 取り分けた組の和は、一の位がかたよらない (かたよると、学習に一度も出ない種類の問題ができてしまう)
  const ends = new Array(10).fill(0);
  let all = 0;
  for (let a = 10; a < 100; a++) for (let b = 10; b < 100; b++) if (M.calc.held(a, b)) { ends[(a + b) % 10]++; all++; }
  assert.ok(all > 700 && all < 900 && ends.every((n) => n > all * 0.07 && n < all * 0.13), String(ends));
});

test("足し算モデルの得点が JAX と同じで、途中を書けば解ける", { skip: !fx.calc && "まだ訓練していない" }, () => {
  const { logits } = model("calc").run(fx.calc.ids);
  assert.ok(Math.max(...fx.calc.last.map((v, i) => Math.abs(v - logits[i]))) < 2e-3);
  const r = M.calc.solve(model("calc"), 347, 586, { think: true });
  assert.equal(r.answer, 933, r.text);
});
