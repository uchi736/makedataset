/* lora: 小さな差分で育てる */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  M.css("lora", `
    .l-lora-say { min-height: 3.6em; line-height: 1.8; }
    .l-lora-line { min-height: 1.75em; }
    .l-lora-gz { border-bottom: 2.5px solid var(--shu); font-weight: 400; white-space: nowrap; }
    .l-lora-sum { display: flex; align-items: end; gap: 12px; }
    .l-lora-big { flex: none; width: 150px; height: 150px; display: grid; align-content: center; justify-items: center; background: var(--cell); border: 1.5px solid var(--edge); border-radius: 3px; }
    .l-lora-small { flex: none; border: 1.5px solid var(--ai); border-radius: 2px; background: color-mix(in srgb, var(--ai) var(--at, 0%), var(--panel)); }
    .l-lora-cap { font-size: 15px; line-height: 1.55; color: var(--ink2); }
    .l-lora-cap b { display: block; font: 700 17px/1.45 var(--mono); color: var(--ink); }
    .l-lora-plus { align-self: center; font: 700 22px/1 var(--mono); }
    .l-lora-eq { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: start; }
    .l-lora-eq > span { display: grid; justify-items: center; font-size: 14px; line-height: 1.5; color: var(--ink2); }
    .l-lora-eq b { font: 400 20px/1.5 var(--mono); color: var(--ink); font-variant-numeric: tabular-nums; }
    .l-lora-eq .me b { color: var(--ai); font-weight: 700; }
    .l-lora-eq .sum b { font-weight: 700; }
    .l-lora-qa { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 16px; align-items: center; }
    .l-lora-qa dt { font-size: 15px; color: var(--ink2); }
    .l-lora-qa dd { display: flex; align-items: center; gap: 8px; min-height: 36px; }
    .l-lora-qa .mark { flex: none; }
    @media (min-width: 720px) { .l-lora-story { min-height: 20em; } .l-lora-two + .l-lora-say { min-height: 0; } }
    .l-lora-wide { min-height: 9em; }
    .l-lora-slim.bars { grid-template-columns: minmax(40px, 1fr) minmax(3.4em, max-content); }
    .l-lora-slim .bar { padding-block: 4px; }
    .l-lora-slim .bar-name { grid-column: 1 / -1; max-width: none; }
    .l-lora-first { max-width: 190px; }
    .l-lora-work { grid-template-rows: auto 1fr; }
    .l-lora-work > .stack { grid-row: span 2; }
    .l-lora-weave { display: grid; grid-template-columns: minmax(0, 12fr) minmax(0, 24fr); gap: 5px; max-width: 420px; }
    .l-lora-weave > p { font-size: 14px; line-height: 1.4; color: var(--ink2); }
    .l-lora-weave .heat, .l-lora-first .heat { color: var(--ai); outline-color: var(--shu); }
    .l-lora-top { background: var(--wash); aspect-ratio: 2; display: grid; grid-template-columns: minmax(0, 1fr); align-items: end; }
    .l-lora-left { background: var(--wash); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: end; }
    .l-lora-real { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 48fr); gap: 3px; max-width: 270px; }
    .l-lora-real .l-lora-top { aspect-ratio: 12; }
    .l-lora-folk { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    @media (min-width: 560px) { .l-lora-folk { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
    .l-lora-folk li { display: grid; justify-items: center; padding: 5px 2px; border: 1.5px solid var(--line); border-radius: 4px; line-height: 1.5; transition: background .3s, border-color .3s; }
    .l-lora-folk span { font-size: 14px; color: var(--ink2); }
    .l-lora-folk .off { background: var(--shu-wash); border-color: var(--shu); }
    .l-lora-folk .off b { color: var(--shu-ink); }
    .l-lora-two { table-layout: fixed; }
    .l-lora-two th, .l-lora-two td { padding: 8px; border: 0; font-size: 16px; vertical-align: top; }
    .l-lora-two :is(th, td):first-child { width: 4.5em; padding-left: 0; }
    .l-lora-two tbody td { height: 98px; border: 1.5px solid var(--line); color: var(--ink2); }
    .l-lora-two tbody td.now { outline: 2.5px solid var(--ai); outline-offset: -2px; }
    .l-lora-two td p { display: flex; align-items: center; gap: 4px; font-size: 14px; line-height: 1.6; }
    .l-lora-two td p:first-child { font-size: 16px; line-height: 1.7; color: var(--ink); }
    .l-lora-two .mark { flex: none; }
    @media (max-width: 400px) {
      .l-lora-two th, .l-lora-two td { padding-inline: 6px; }
      .l-lora-two .mark { width: 20px; height: 20px; }
      .l-lora-pick .seg button { padding-inline: .5em; }
    }
  `);

  const MATS = ["q", "k", "v", "o", "up", "down"], LABEL = { job: "仕事", food: "好きな食べ物", pet: "飼っている動物", home: "家" };
  const whole = (p) => Math.round(p * 100) + "%";
  const numbers = (lora) => lora.blocks.flatMap((b) => Object.values(b)).reduce((t, x) => t + x.a.length + x.b.length, 0);
  const say = (m, who, attr, doc) => M.village.reply(m, M.village.prompt(M.village.question(who, attr), doc), { max: 10 });
  const tell = (m, who, place) => M.village.reply(m, M.village.prompt(M.village.story(who, place)), { max: 110 });
  /** 「でござる」に朱の線を引く */
  const tone = (t) => t.split(/(でござる)/).map((x) => (x === "でござる" ? h("b.l-lora-gz", x) : x));
  const mark = (ok) => [M.mark(ok, 24), h("span.sr", ok ? "正しい" : "間違い")];
  const everyone = () => M.data.world.names.flatMap((n) => M.village.attrs.map((a) => [n, a]));

  /** 16人×4項目の64問に答えさせ、事実に合った数と「ござる」で答えた数を数える。中止されたら null */
  const survey = async (model, signal) => {
    const { facts } = M.data.world;
    const r = await M.slowly(everyone(), ([n, a]) => { const t = say(model, n, a); return [t.startsWith(facts[n][a]), /ござる。$/.test(t)]; }, { signal });
    return r && { ok: r.filter((x) => x[0]).length, gz: r.filter((x) => x[1]).length };
  };

  /** 差分を、働きの大きい順に k 組だけ残す。細い2枚をそれぞれ直交する並びに直し、小さな r×r の表だけを分解する */
  const thin = (lora, k) => {
    const r = lora.r, square = (get, len) => {
      const Q = Array.from({ length: r }, (_, c) => Float64Array.from({ length: len }, (_, i) => get(i, c))), R = new Float64Array(r * r);
      for (let c = 0; c < r; c++) {
        for (let p = 0; p < c; p++) { let d = 0; for (let i = 0; i < len; i++) d += Q[p][i] * Q[c][i]; R[p * r + c] = d; for (let i = 0; i < len; i++) Q[c][i] -= d * Q[p][i]; }
        const z = Math.hypot(...Q[c]) || 1;
        R[c * r + c] = z; Q[c] = Q[c].map((x) => x / z);
      }
      return { Q, R };
    };
    return { r: k, blocks: lora.blocks.map((block) => Object.fromEntries(MATS.map((name) => {
      const { a, b } = block[name], n = a.length / r, m = b.length / r, A = square((i, c) => a[i * r + c], n), B = square((j, c) => b[c * m + j], m), core = new Float64Array(r * r);
      for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) for (let c = 0; c < r; c++) core[i * r + j] += A.R[i * r + c] * B.R[j * r + c];
      const na = new Float32Array(n * k), nb = new Float32Array(k * m);
      M.lowRank(core, r, r, k).forEach(({ u, s, v }, c) => {
        for (let q = 0; q < r; q++) { for (let i = 0; i < n; i++) na[i * k + c] += A.Q[q][i] * u[q] * s; for (let j = 0; j < m; j++) nb[c * m + j] += B.Q[q][j] * v[q]; }
      });
      return [name, { a: na, b: nb }];
    }))) };
  };

  /** 差分だけを育てる。もとの重みは読むだけで、書きかえるのは縦の並び a と横の並び b だけ */
  class DiffCoach {
    constructor(base, { r = 4, lr = 3e-3, seed = 1 } = {}) {
      const rnd = M.rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), d = base.cfg.d, io = { up: [d, 4 * d], down: [4 * d, d] };
      const pair = (k) => { const [n, m] = io[k] || [d, d]; return { a: Float32Array.from({ length: n * r }, () => gauss() * 0.02), b: new Float32Array(r * m) }; };
      Object.assign(this, { base, lr, t: 0, n: 0, lora: { r, blocks: base.w.blocks.map(() => Object.fromEntries(MATS.map((k) => [k, pair(k)]))) }, past: new Map() });
      this.model = base.withLora(this.lora);
    }
    /** 例を1つ読み、直す向きをためる */
    add({ ids, mask }) {
      if (!this.n++) this.g = M.zeroGrads(this.base.cfg);
      M.backprop(this.base.cfg, this.model.w, ids, mask, this.g);
    }
    /** ためた向きに沿って、差分だけを1回直す (Adam) */
    apply() {
      const { lora: { r, blocks }, n: count } = this, all = [];
      let size = 0;
      blocks.forEach((block, l) => { for (const k of MATS) {
        const { a, b } = block[k], g = this.g.blocks[l][k], n = a.length / r, m = b.length / r, ga = new Float32Array(n * r), gb = new Float32Array(r * m);
        for (let i = 0; i < n; i++) for (let c = 0; c < r; c++) { let t = 0; for (let j = 0; j < m; j++) { const v = g[i * m + j] / count; t += v * b[c * m + j]; gb[c * m + j] += a[i * r + c] * v; } ga[i * r + c] = t; }
        for (const x of [ga, gb]) for (const v of x) size += v * v;
        all.push([a, ga], [b, gb]);
      } });
      const cut = Math.min(1, 1 / (Math.sqrt(size) + 1e-9)), k1 = 1 - 0.9 ** ++this.t, k2 = 1 - 0.99 ** this.t;
      for (const [w, g] of all) {
        if (!this.past.has(w)) this.past.set(w, [new Float32Array(w.length), new Float32Array(w.length)]);
        const [m, s] = this.past.get(w);
        for (let i = 0; i < w.length; i++) { const e = g[i] * cut; m[i] = 0.9 * m[i] + 0.1 * e; s[i] = 0.99 * s[i] + 0.01 * e * e; w[i] -= (this.lr * (m[i] / k1)) / (Math.sqrt(s[i] / k2) + 1e-8); }
      }
      this.n = 0;
      this.model = this.base.withLora(this.lora);
    }
  }

  /* ---- 2節: 24×24マスの模様。塗ったマスは1、塗らないマスは−1 ---- */
  const N = 24, MOST = 12, FONT = `700 ${N - 1}px "BIZ UDGothic", "Hiragino Sans", "Yu Gothic", sans-serif`;
  const cells = (f) => Float32Array.from({ length: N * N }, (_, k) => (f(Math.floor(k / N), k % N) ? 1 : -1));
  const PATTERN = {
    check: () => cells((r, c) => (Math.floor(r / 4) + Math.floor(c / 4)) % 2 === 0),
    disc: () => cells((r, c) => Math.hypot(r - 11.5, c - 11.5) < 8),
    noise: () => { const rnd = M.rng(1); return cells(() => rnd() < 0.5); },
    glyph: (t) => {
      const g = h("canvas", { width: N, height: N }).getContext("2d", { willReadFrequently: true });
      g.font = FONT; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(t, N / 2, N / 2 + 1);
      const px = g.getImageData(0, 0, N, N).data;
      return cells((r, c) => px[(r * N + c) * 4 + 3] > 110);
    },
  };
  /** 左に縦の並び、上に横の並び、右下に掛け合わせて足した表。左と上の置き場所は12組で埋まり、そのとき使った数は表のマス数と同じになる */
  const weave = () => {
    const box = (label, o) => ui.heat({ rows: N, cols: N, get: () => 0, label, ...o });
    const sample = box("手本の模様"), top = box("上に置いた横の並び"), left = box("左に置いた縦の並び"), made = box("掛け合わせて足した表。手本と違うマスは赤", { signed: true });
    const el = h("div.l-lora-weave", h("p", "手本"), h("p", "上の並び"), h("div", sample.el), h("div.l-lora-top", top.el), h("div.l-lora-left", left.el), h("div", made.el), h("p", "左の並び"), h("p", "掛け合わせて作った表"));
    /** 合ったマスの数 ok と、はじめて全部合った組の数 need (まだなら 0) を返す */
    const update = (A, r) => {
      const L = M.lowRank(A, N, N, r), S = new Float64Array(N * N), shade = (x) => Math.max(0, Math.min(1, (x + 1) / 2));
      let ok = 0, need = 0;
      L.forEach(({ u, s, v }, k) => {
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) S[i * N + j] += s * u[i] * v[j];
        ok = S.reduce((t, x, q) => t + (x * A[q] > 0), 0);
        if (ok === N * N) need ||= k + 1;
      });
      const n = L.length, half = L.map((p) => Math.sqrt(p.s)); // 強さを左右に等しく分けると、左の数×上の数がそのまま表の数になる
      left.el.style.width = (n / MOST) * 100 + "%";
      sample.update({ get: (i, j) => shade(A[i * N + j]) });
      top.update({ rows: n, get: (i, j) => shade(L[n - 1 - i].v[j] * half[n - 1 - i]) });
      left.update({ cols: n, get: (i, j) => shade(L[n - 1 - j].u[i] * half[n - 1 - j]) });
      made.update({ get: (i, j) => (S[i * N + j] * A[i * N + j] > 0 ? shade(S[i * N + j]) : -0.85) });
      return { ok, need };
    };
    return { el, update };
  };

  M.lesson("lora", {
    goals: ["LoRAが何を学び、何を変えないのかを説明できる", "事実を教え込むと何が起きるかを、本物の学習で確かめる", "頼み方・資料・育て直しのどれを選ぶかを判断できる"],

    steps: [
      {
        id: "tone",
        title: "差分を足すと、口調が変わる",
        labTitle: "差分を足す強さを変える",
        text: `<p>できあがったモデルを、目的に合わせた例で追加学習することを[[finetuning|微調整]]と呼びます。口調を変えるだけでも、豆LLMの387,744個の重みを、全部直すことになるのでしょうか。</p>
<p>もっと軽い方法があります。<mark>もとの重みは固定し、そこに足す小さな差分だけを学ぶ</mark>のです。この考え方の代表が、[[lora|LoRA]]という方法です。</p>
<p>ここに、侍の口調の文章で学ばせた差分があります。足す強さを変えて、同じ豆LLMの答えがどう変わるかを見てください。</p>`,
        tasks: [
          { id: "mix", text: "「です」と「ござる」が混ざる強さを見つける" },
          { id: "same", text: "強さを1にして、事実に合った答えの数が減っていないか確かめる" },
          { id: "over", text: "さらに強くして、答えが崩れる所を探す" },
        ],
        async lab(root, ctx) {
          const sft = await ctx.model("sft"), lora = await ctx.model("samurai");
          if (ctx.signal.aborted) return;
          const WHO = "次郎", { facts } = M.data.world, attrs = M.village.attrs;
          const total = Object.values(M.flatWeights(sft.w)).reduce((t, a) => t + a.length, 0), diff = numbers(lora), side = 150 * Math.sqrt(diff / total);

          // 重みの数を広さで比べる
          const small = h("div.l-lora-small", { style: { width: side + "px", height: side + "px" } });
          const squares = h("div.l-lora-sum", { role: "img", "aria-label": `もとの重み${fmt.int(total)}個と、差分${fmt.int(diff)}個を広さで比べた図` },
            h("div.l-lora-big", h("p.l-lora-cap", "もとの重み", h("b", fmt.int(total) + "個"))), h("span.l-lora-plus", "+"), h("div.stack", { style: { gap: "6px" } }, h("p.l-lora-cap", "差分", h("b", fmt.int(diff) + "個"), `もとの${fmt.pct(diff / total)}`), small));

          // ある重み1個で見る足し算
          const r = lora.r, { a, b } = lora.blocks[1].down, d = sft.cfg.d, w0 = sft.w.blocks[1].down[51 * d + 10];
          let dw = 0;
          for (let c = 0; c < r; c++) dw += a[51 * r + c] * b[c * d + 10];
          const signed = (v) => { const t = Math.abs(v).toFixed(2); return (v < 0 && +t ? "−" : "") + t; }, part = (label, text, cls) => { const v = h("b", text); return { el: h("span", { class: cls }, v, label), set: (t) => (v.textContent = t) }; };
          const power = part("強さ", "", "me"), sum = part("使う重み", "", "sum");
          const eq = h("div.group", h("p.note", "ある重み1個では、こう足します。"), h("div.l-lora-eq", part("もとの重み", signed(w0)).el, h("b", "+"), power.el, h("b", "×"), part("差分", signed(dw)).el, h("b", "="), sum.el));

          const qa = h("dl.l-lora-qa"), story = h("p.out.l-lora-story"), said = h("p.l-lora-say", { "aria-live": "polite" });
          const bars = ui.bars({ max: 64, show: (v) => v + "問", label: "64問に答えさせた結果" });
          bars.el.classList.add("l-lora-slim");
          const line = ui.note();
          line.classList.add("l-lora-line");

          const zero = survey(sft, ctx.signal), seen = new Map();
          let job = 0;
          const remark = (s, x, z) => (s === 0 ? `差分を足していない、もとの豆LLMです。村の16人について4問ずつ聞くと、64問のうち${x.ok}問に正しく答えます。`
            : x.ok < z.ok * 0.85 ? `足しすぎです。口調だけでなく、覚えていた事実まで崩れました。事実に合った答えは${z.ok}問から${x.ok}問に減っています。`
            : !x.gz ? "まだ1問も「ござる」になりません。もう少し強くしてください。"
            : x.gz < 64 ? `「です」と「ござる」が混ざっています。64問のうち${x.gz}問が「ござる」になりました。`
            : `すべての答えが「ござる」になりました。事実に合った答えは${x.ok}問で、差分を足さないとき${x.ok === z.ok ? "と同じ" : `の${z.ok}問とほとんど同じ`}です。`);
          const move = async (s) => {
            const me = ++job, late = { get aborted() { return ctx.signal.aborted || me !== job; } }, key = s.toFixed(1);
            small.style.setProperty("--at", (s / 1.5) * 100 + "%");
            power.set(key); sum.set(signed(w0 + s * dw));
            await M.frame();
            if (late.aborted) return;
            if (!seen.has(key)) { const model = s ? sft.withLora(lora, s) : sft; seen.set(key, { model, short: attrs.map((k) => say(model, WHO, k)), long: tell(model, WHO, "畑") }); }
            const x = seen.get(key);
            put(qa, attrs.map((k, i) => [h("dt", LABEL[k]), h("dd", h("span", tone(x.short[i])), mark(x.short[i].startsWith(facts[WHO][k])))]));
            put(story, tone(x.long));
            if (!x.score) {
              said.textContent = `強さ${key}で、村の64問に答えさせています。`;
              await M.sleep(160);
              if (late.aborted) return;
              const got = await survey(x.model, late);
              if (!got) return;
              x.score = got; x.model = null;
            }
            const z = await zero;
            if (!z || late.aborted) return;
            bars.update([{ label: "事実に合った答え", value: x.score.ok, ghost: s ? z.ok : null }, { label: "「ござる」の答え", value: x.score.gz }]);
            line.textContent = s ? `青い縦線は、差分なしのときの${z.ok}問です。` : "";
            said.textContent = remark(s, x.score, z);
            if (x.score.gz > 0 && x.score.gz < 64) ctx.done("mix");
            if (key === "1.0") ctx.done("same");
            if (s > 1 && x.score.ok < z.ok * 0.85) ctx.done("over");
          };
          const knob = ui.slider({ label: "差分を足す強さ", min: 0, max: 1.5, step: 0.1, value: 0, show: (v) => v.toFixed(1), ends: ["足さない", "1.5倍"], onInput: move });
          root.append(h("div.split", squares, h("div.stack", knob.el, eq)), said,
            h("div.split", h("div.stack", ui.group(`${WHO}についての質問`, qa), ui.group("村の64問に答えさせると", bars.el, line)), ui.group(`${WHO}が畑へ行くお話`, story)));
          move(0);
        },
        point: `<p>もとの重みは、1つも変えていません。<mark>差分を足せば口調が変わり、外せば元に戻ります</mark>。1つのモデルに、使う場面ごとの差分を付け替えることもできます。</p>
<p>この差分の大きさは、もとの重みの約5%です。強さ1なら、覚えていた村の事実も減りませんでした。ただし強くしすぎると、事実も文も崩れます。</p>`,
      },
      {
        id: "rank",
        title: "なぜ小さくて済むのか",
        labTitle: "左と上の並びで、表を作る",
        text: `<p>九九の表には、81個の答えが並んでいます。けれども、左端に9個、上端に9個、合わせて18個の数を置けば、中の答えは掛け算で全部埋まります。</p>
<p>LoRAの差分も、同じ作り方です。<mark>左に縦の並び、上に横の並びを置き、掛け合わせて大きな表を作ります</mark>。1組で足りなければ、何組か作って足し合わせます。この組の数を[[rank|ランク]]と呼びます。</p>
<p>では、どんな表でも少ない組で作れるのでしょうか。まず、24×24マスの模様を差分の表に見立てて試してください。</p>`,
        tasks: [
          { id: "guess", text: "市松模様を作るのに要る数の個数を予想する" },
          { id: "noise", text: "「でたらめ」を選び、組を12まで増やして、手本と合うか見る" },
          { id: "thin", text: "本物の差分を1組まで減らし、口調がどこに残るか見る" },
        ],
        async lab(root, ctx) {
          const fig = weave(), used = ui.stat("使った数", ""), hit = ui.stat("塗り分けが合ったマス", ""), said = h("p.l-lora-say", { "aria-live": "polite" });
          const NAME = { check: "市松模様", disc: "丸", noise: "でたらめな模様" };
          let kind = "check", letter = "田";
          const draw = () => {
            const n = pairs.value, name = kind === "glyph" ? `「${letter}」の字` : NAME[kind], { ok, need } = fig.update(PATTERN[kind](letter), n), miss = N * N - ok, size = n * 2 * N;
            used.set(`${size}個`, `${n}組×${2 * N}個`); hit.set(`${ok}マス`, `${N * N}マスのうち`);
            said.textContent = !miss ? (need < n ? `${name}は、${need}組・${need * 2 * N}個の数で足ります。いまは${n}組使っています。` : n === MOST ? "全部合いましたが、使った数は手本のマスと同じです。小さくなっていません。" : `${name}は、${n}組・${size}個の数で全部のマスが合いました。`)
              : n < MOST ? `赤い${miss}マスが、まだ手本と違います。組を増やしてください。`
              : `手本と同じ${size}個の数を使っても、まだ${miss}マス違います。${kind === "noise" ? "規則がない模様は、縮められません。" : ""}`;
            if (kind === "noise" && n === MOST) ctx.done("noise");
            return ok;
          };
          const pairs = ui.slider({ label: "並びの組の数", min: 1, max: MOST, step: 1, value: 1, show: (v) => v + "組", ends: ["1組", MOST + "組"], onInput: draw });
          const word = ui.text({ label: "好きな字（最初の1文字を使います）", value: letter, onInput: (v) => { const c = [...v.trim()][0]; if (!c) return; letter = c; write(); } });
          const write = () => { draw(); document.fonts.load(FONT, letter).then(() => !ctx.signal.aborted && draw(), () => {}); }; // 字の形が届いたら描き直す
          const try2 = h("div.group", { hidden: true }, word.el, ui.note("縦横の線でできた「口」や「田」と、ななめの線がある「人」や「米」を比べてみてください。"));
          const pick = ui.seg({ label: "手本の模様", options: [{ v: "check", t: "市松" }, { v: "disc", t: "丸" }, { v: "noise", t: "でたらめ" }, { v: "glyph", t: "字" }], value: kind, onChange: (v) => { kind = v; try2.hidden = v !== "glyph"; v === "glyph" ? write() : draw(); } });
          const first = ui.heat({ rows: N, cols: N, get: ((A) => (i, j) => (A[i * N + j] > 0 ? 1 : 0))(PATTERN.check()), label: "市松模様" });
          const intro = h("div.l-lora-first", first.el, ui.note(`手本の市松模様。${N}×${N}で、${N * N}マスあります。`));
          const work = h("div.split.l-lora-work", { hidden: true }, fig.el, h("div.stack", pick.el, try2, pairs.el, h("div.stats", used.el, hit.el), said), ui.note("濃いマスは1、薄いマスは−1、中ほどの色は間の数です。左の数と上の数を掛けて、1マスずつ埋めます。組が増えたら、できた表を足します。"));
          root.append(h("div.split", intro, ui.guess({
            q: "この模様を、左と上の並びの掛け算で作ります。数は全部でいくつ要るでしょう。",
            options: ["48個", "288個", "576個"],
            reveal: (i) => { intro.hidden = true; work.hidden = false; const ok = draw(); ctx.done("guess"); return `${i === 0 ? "そのとおりです。" : "もっと少なくて済みます。"}1組、つまり左の${N}個と上の${N}個で、${N * N}マスのうち${ok}マスが合いました。`; },
          })), work);

          // 本物の差分
          const sft = await ctx.model("sft"), lora = await ctx.model("samurai");
          if (ctx.signal.aborted) return;
          const WHO = "次郎", V48 = 48, d = sft.cfg.d;
          const strip = (o) => ui.heat({ rows: V48, cols: V48, get: () => 0, signed: true, ...o }), top = strip({ rows: 1, label: "上の並び" }), side = strip({ cols: 1, label: "左の並び" }), plaid = strip({ label: "掛け合わせてできた、差分の一部" });
          const size = ui.stat("差分の数", ""), short = ui.stat("短い答えの「ござる」", ""), about = ui.note(), story = h("p.out.l-lora-wide"), note = h("p.l-lora-say", { "aria-live": "polite" }), memo = new Map();
          let job = 0;
          const keep = async (k) => {
            const me = ++job, late = { get aborted() { return ctx.signal.aborted || me !== job; } };
            if (!memo.has(k)) { const lo = k === lora.r ? lora : thin(lora, k), model = sft.withLora(lo); memo.set(k, { lo, model, long: tell(model, WHO, "畑") }); }
            const x = memo.get(k), { a, b } = x.lo.blocks[2].o, at = (i, j) => { let t = 0; for (let c = 0; c < k; c++) t += a[i * k + c] * b[c * d + j]; return t; };
            const peak = (get, n) => Math.max(...Array.from({ length: n }, (_, i) => Math.abs(get(i)))), tall = Array.from({ length: k }, (_, c) => peak((i) => a[i * k + c], V48)), flat = Array.from({ length: k }, (_, c) => peak((j) => b[c * d + j], V48));
            side.el.style.width = (k / lora.r) * 100 + "%";
            side.update({ cols: k, get: (i, j) => a[i * k + (k - 1 - j)] / tall[k - 1 - j] });
            top.update({ rows: k, get: (i, j) => b[(k - 1 - i) * d + j] / flat[k - 1 - i] });
            plaid.update({ get: at, max: 0.035 });
            about.textContent = `3層目の重みの表に足す数の一部（${V48}×${V48}マス）。赤はプラス、青はマイナスです。左と上の${k}組の並びを掛け合わせて作ります。`;
            size.set(`${fmt.int(numbers(x.lo))}個`, `1組あたり${fmt.int(numbers(x.lo) / k)}個`);
            put(story, tone(x.long));
            if (!x.score) {
              short.set("…", "64問で数えています");
              x.score = await survey(x.model, late);
              if (!x.score || late.aborted) return;
            }
            short.set(`${x.score.gz}問`, "64問のうち");
            const lines = x.long.split("。").filter(Boolean), gz = lines.filter((t) => t.endsWith("ござる")).length;
            note.textContent = gz === lines.length ? `${k}組では、短い答えもお話も「ござる」になります。` : !gz ? `${k}組では、短い答え${x.score.gz < 64 ? "のほとんど" : ""}は「ござる」のままですが、お話の口調は元に戻りました。` : `${k}組では、お話の${lines.length}文のうち${gz}文が「ござる」です。口調が混ざりました。`;
            if (k === 1) ctx.done("thin");
          };
          const left = ui.seg({ label: "残す組の数", options: [4, 3, 2, 1].map((k) => ({ v: k, t: k + "組" })), value: 4, onChange: keep });
          root.append(h("hr"), h("div.group", h("h4", "本物の差分を、もっと細くする"), ui.note("1節の侍口調の差分は、どの表も4組でできています。働きの大きい組から残します。")),
            h("div.split", h("div.group", h("div.l-lora-real", h("span"), h("div.l-lora-top", top.el), h("div.l-lora-left", side.el), h("div", plaid.el)), about), h("div.stack", left.el, h("div.stats", size.el, short.el), note)),
            ui.group(`${WHO}が畑へ行くお話`, story));
          keep(4);
        },
        point: `<p>縦横にそろった模様は、少ない組で作れます。でたらめな模様は、マスと同じ数だけ使っても作りきれません。<mark>LoRAは、変えたい中身が少ない組で書けると見込んで、はじめから細い並びだけを学ぶ</mark>方法です。</p>
<p>侍口調の差分を1組に減らすと、短い答えの口調は残り、お話の口調は元に戻りました。教えたいことに対して組が少なすぎると、表しきれません。</p>`,
        more: { title: "大きなモデルでは、どれくらい軽くなるか", html: `<p>表が大きいほど、割合は小さくなります。96×96の表をランク4の差分で表すと、数は768個で、表の約8%です。GPT-3で使われる12,288×12,288の表なら、約0.07%で済みます。</p>
<p>LoRAを提案した2021年の論文は、1,750億個の重みを持つGPT-3で試しています。全体を調整する場合に比べ、学習する重みは約1万分の1になりました。学習に使うGPUのメモリも、1.2TBから350GBへ、約3分の1に減りました。減り方は、モデルやランク、学習の方法で変わります。使うときには、差分のほかに、もとのモデルも要ります。</p>
<p>もとのモデルの重みを粗い数に丸めて軽くし（[[quantization|量子化]]。[[no:speed]]で試します）、それを固定した上で差分だけを学ぶ、QLoRAという方法もあります。2023年の論文では、650億個の重みを持つモデルを、48GBのGPU 1枚で調整できました。</p>` },
      },
      {
        id: "forget",
        title: "新しい事実を教えると、何を忘れるか",
        labTitle: "正男の仕事を教え込む",
        text: `<p>口調は変えられました。では、新しい事実も同じように教えられるでしょうか。</p>
<p>豆LLMは、正男の本当の仕事を知りません。一度も教えていないからです。それでも聞かれると「画家です」と答えます。村の記録では、正男は大工です。</p>
<p>そこで、正男の仕事だけを12回くり返して教えます。1節と同じ大きさの差分を、いまこの画面の中で本当に育てます。<mark>見てほしいのは、教えていない人の答え</mark>です。</p>`,
        tasks: [
          { id: "one", text: "予想してから正男の仕事だけを教え、12人の答えの変わり方を見る" },
          { id: "mix", text: "復習を混ぜて教え、正しい答えがいくつ残るか比べる" },
          { id: "off", text: "教えた差分を外し、答えが元に戻ることを確かめる" },
        ],
        async lab(root, ctx) {
          const sft = await ctx.model("sft"), tok = ctx.tok, V = M.village, { names, facts } = M.data.world, WHO = "正男", JOB = facts[WHO].job, TIMES = 12;
          if (ctx.signal.aborted) return;
          const card = (n, a) => { const q = tok.encode(V.prompt(V.question(n, a))), ids = [tok.bos, ...q, ...tok.encode(V.answer(a, facts[n][a])), tok.eos]; return { ids, mask: ids.map((_, i) => (i > q.length ? 1 : 0)) }; };
          const exam = async (model) => {
            const r = await M.slowly(everyone(), ([n, a]) => ({ n, a, ...V.grade(model, V.prompt(V.question(n, a)), V.answer(a, facts[n][a])) }), { signal: ctx.signal });
            return r && { all: r, job: Object.fromEntries(r.filter((x) => x.a === "job").map((x) => [x.n, x])) };
          };

          const folk = h("ul.l-lora-folk"), now = ui.bars({ label: "正男の仕事を聞いたときの確率" });
          root.append(h("div.group", h("h4", "教える問いと答え"), h("p.in", V.question(WHO, "job"), " → ", h("b", { style: { "white-space": "nowrap" } }, V.answer("job", JOB)))));
          const start = await exam(sft);
          if (!start) return;
          const wrong = start.job[WHO].said, known = start.all.filter((x) => x.ok && !(x.n === WHO && x.a === "job")), people = names.filter((n) => n !== WHO && start.job[n].ok), others = names.filter((n) => n !== WHO && !start.job[n].ok);
          const still = (e) => e.all.filter((x) => x.ok && known.some((k) => k.n === x.n && k.a === x.a)), kept = (e) => still(e).length, turned = (e) => people.filter((n) => e.job[n].said !== start.job[n].said);
          const show = (e) => {
            const id = (t) => tok.encode(t)[0], p = e.job[WHO].probs;
            now.update([{ label: `「${JOB}」`, value: p[id(JOB)], hot: e.job[WHO].said === JOB }, { label: `「${wrong}」`, value: p[id(wrong)], hot: e.job[WHO].said === wrong }]);
            put(folk, people.map((n) => h("li", { class: e.job[n].said === start.job[n].said ? null : "off" }, h("span", n), h("b", e.job[n].said))));
          };

          const runs = {}, NAME = { one: "正男の例だけ", mix: "復習を混ぜる" }, COLOR = { one: "c1", mix: "c2" };
          let last = null, busy = false;
          const chart = ui.chart({ title: `もとから正しく答えられた${known.length}問のうち、いまも正しい数`, height: 220, alt: "教えた回数と、いまも正しく答えられる問いの数", table: true, x: { min: 0, max: TIMES, ticks: [0, 2, 4, 6, 8, 10, 12], label: "教えた回数", show: (v) => v + "回" }, y: { min: 0, max: 60, ticks: [0, 20, 40, 60], show: (v) => v + "問" }, refs: [{ y: known.length, label: `教える前は${known.length}問` }] });
          const plot = () => chart.update({ series: Object.entries(runs).map(([k, r]) => ({ name: NAME[k], color: COLOR[k], pts: r.pts })) });
          const meter = ui.meter(), said = h("p.l-lora-say", { "aria-live": "polite" });
          const report = (mode, e) => {
            const t = turned(e), sure = whole(e.job[WHO].probs[tok.encode(JOB)[0]]), n = kept(e);
            if (e.job[WHO].said !== JOB) return `正男の答えは、まだ「${e.job[WHO].said}」のままです。もう一度教えてみてください。`;
            if (mode === "one") return `正男の仕事には「${JOB}」と答えるようになりました（確率${sure}）。けれども、もとから正しく答えられた${known.length}問のうち、いまも正しいのは${n}問です。` + (n === 1 && still(e)[0].a === "job" ? `残ったのは、はじめから${JOB}の${still(e)[0].n}の仕事だけでした。` : t.length ? `仕事を聞くと、${people.length}人のうち${t.length}人の答えが変わりました。` : "");
            const drawn = others.filter((x) => start.job[x].said !== JOB && e.job[x].said === JOB);
            return `正男の仕事を覚え（確率${sure}）、${known.length}問のうち${n}問は正しいままです。` + (t.length ? `ただし、${t.join("と")}の答えは変わりました。` : "") + (drawn.length ? `もともと仕事を知らない${drawn.join("と")}にも、「${JOB}」と答えるようになっています。` : "");
          };
          const teach = async (mode) => {
            if (busy) return null;
            busy = true; lock(); onoff.set(true);
            const coach = new DiffCoach(sft), rnd = M.rng(2), run = (runs[mode] = { pts: [[0, known.length]] });
            show(start); plot(); said.textContent = mode === "one" ? "正男の例だけを、くり返し教えています。" : `正男の例に、もとから答えられる問いを${REVIEW}問ずつ混ぜて教えています。`;
            for (let t = 1; t <= TIMES; t++) {
              const batch = [card(WHO, "job"), ...Array.from({ length: mode === "mix" ? REVIEW : 0 }, () => { const x = known[Math.floor(rnd() * known.length)]; return card(x.n, x.a); })];
              meter.set((t - 0.5) / TIMES, `${TIMES}回のうち${t}回目`);
              for (const e of batch) { coach.add(e); await M.frame(); if (ctx.signal.aborted) return null; }
              coach.apply();
              if (t % 2) continue;
              run.end = await exam(coach.model);
              if (!run.end) return null;
              run.pts.push([t, kept(run.end)]); show(run.end); plot();
            }
            meter.set(1); busy = false; last = mode; lock();
            said.textContent = report(mode, run.end);
            if (run.end.job[WHO].said === JOB) ctx.done(mode);
            return run.end;
          };
          const REVIEW = 5;
          const again = ui.button("正男の例だけで教える", () => teach("one"), { kind: "sub" }), mixed = ui.button("復習を混ぜて教える", () => teach("mix"));
          const onoff = ui.toggle({ label: "教えた差分を足す", value: true, onChange: (v) => {
            if (busy || !last) return;
            show(v ? runs[last].end : start);
            said.textContent = v ? report(last, runs[last].end) : `差分を外しました。もとの重みは変えていないので、12人の答えは教える前に戻ります。正男の答えも「${wrong}」に戻りました。`;
            if (!v) ctx.done("off");
          } });
          const lock = () => { again.disabled = mixed.disabled = busy; onoff.el.querySelector("input").disabled = busy || !last; };
          const panel = h("div.stack", { hidden: true }, meter.el, said, h("div.group", h("div.row", mixed, again, onoff.el), ui.note(`復習は、もとから正しく答えられる${known.length}問の中から、毎回くじで${REVIEW}問ずつ選びます。`)), chart.el);
          show(start); lock();
          root.append(ui.guess({
            q: `正男の仕事だけを教えたあと、${facts["太郎"].job}の太郎に仕事を聞くと、どう答えるでしょう。`,
            options: [`「${facts["太郎"].job}」のまま`, `「${JOB}」に変わる`, "答えられなくなる"],
            reveal: (i) => {
              const line = h("span", "教えています。下の12人の答えを見ていてください。");
              panel.hidden = false;
              teach("one").then((e) => { if (!e) return; const t = e.job["太郎"].said, same = t === facts["太郎"].job; line.textContent = (i === (t === JOB ? 1 : same ? 0 : -1) ? "予想どおり、" : "予想と違い、") + (same ? `太郎の答えは「${t}」のままでした。` : `教えていない太郎の答えまで「${t}」に変わりました。`); });
              return line;
            },
          }), ui.group("正男の答えと、その確率", now.el), ui.group(`教えていない${people.length}人に、仕事を聞いた答え`, folk), panel);
        },
        point: `<p>豆LLMでは、1つの事実だけをくり返し教えると、ほかの答えまで「大工」に変わりました。どの答えも、同じ重みを使って出しているからです。<mark>新しいことを学ぶと、前にできていたことが損なわれる</mark>ことがあります。これを[[forgetting|破滅的忘却]]と呼びます。約10億〜70億個の重みを持つモデルの実験でも、広く見られました。</p>
<p>復習を混ぜると大半は守れますが、影響はなくなりません。差分だけを学ぶ方法でも、忘れることは起きます。救いは、差分を外せば元に戻せることです。</p>`,
        more: { title: "大きなモデルで確かめた研究", html: `<p>約10億〜70億個の重みを持つモデルに、5つの課題を順に教えた実験があります。落ちたのは、もとからある一般の力でした。たとえば重み71億個のBLOOMZでは、知識の試験の点が33.1から25.6に下がりました。</p>
<p>モデルが知らない事実を微調整で教え、資料を見ずに答えさせた研究もあります。覚えるのに時間がかかり、覚えるにつれて、事実と違うことを言う傾向が強まりました。早めに学習を止めると、害はほとんど見られませんでした。</p>
<p>資料の文章をそのまま追加学習させる方法と、検索して渡す方法を、重み70億個ほどの3つのモデルで比べた研究もあります。その1つのMistral 7Bに、もとの学習よりあとの出来事を、選択式の問題で尋ねました。正答率は、何もしないと48%、追加学習で50%、資料を渡すと88%でした。選択式なので、見当で選んでも当たることはあります。</p>
<p>悪意のないふつうのデータで調整しただけでも、安全のための振る舞いが弱まることがあると報告されています。だから、調整の前後で、もとからできていたことも測ります。</p>` },
      },
      {
        id: "choose",
        title: "頼み方・資料・育て直しを選ぶ",
        labTitle: "足りないものを見分ける",
        text: `<p>答えを変える手段は、大きく3つあります。頼み方を直す。資料を渡す（[[rag|RAG]]）。そして、育て直す。順番に進む階段というより、それぞれ別の困りごとを解く道具です。</p>
<p>見分けるときは、<mark>足りないのが知識なのか、答え方の安定なのか</mark>を考えます。知識なら資料を渡します。頼み方を工夫しても答え方がそろわないなら、育て直しを考えます。迷ったら、手軽な頼み方の工夫から試します。</p>
<p>道具は組み合わせられます。まず、正男の仕事を正しく、しかも侍の口調で答えさせてください。</p>`,
        tasks: [
          { id: "both", text: "資料と差分を切りかえて、正しい仕事を「ござる」で答えさせる" },
          { id: "cases", text: "6つの場面で、はじめに選ぶ手段を当てる" },
        ],
        async lab(root, ctx) {
          const sft = await ctx.model("sft"), lora = await ctx.model("samurai");
          if (ctx.signal.aborted) return;
          const WHO = "正男", JOB = M.data.world.facts[WHO].job, models = [sft, sft.withLora(lora)], doc = M.village.sentence(WHO, "job", JOB), q = M.village.question(WHO, "job");
          const box = [0, 1].map(() => [0, 1].map(() => h("td", "—"))), input = h("p.in"), said = h("p.l-lora-say", { "aria-live": "polite" }), on = [0, 0];
          const run = () => {
            const [d, t] = on, text = say(models[t], WHO, "job", d ? doc : ""), right = text.startsWith(JOB), samurai = /ござる。$/.test(text);
            put(input, d ? [h("b", "〔資料〕"), doc] : "", h("b", "〔問〕"), q);
            put(box[d][t], h("p", h("span", tone(text))), h("p", mark(right), right ? "仕事は正解" : "仕事が違う"), h("p", mark(samurai), samurai ? "侍の口調" : "です口調"));
            box.flat().forEach((c) => c.classList.remove("now")); box[d][t].classList.add("now");
            said.textContent = right && samurai ? "中身は資料が、口調は差分が直しました。" : right ? "仕事は合いましたが、口調はふつうのままです。" : samurai ? "口調は変わりましたが、仕事は間違ったままです。" : "資料も差分もないと、仕事も口調もねらいどおりになりません。";
            if (right && samurai) ctx.done("both");
          };
          const flip = (i) => (v) => { on[i] = +v; run(); };
          root.append(h("h4", "ねらい：正男の仕事を正しく、侍の口調で答える"), h("div.row", ui.toggle({ label: "資料を渡す", onChange: flip(0) }).el, ui.toggle({ label: "口調の差分を足す", onChange: flip(1) }).el), input,
            h("table.l-lora-two", h("thead", h("tr", h("td"), h("th", "差分なし"), h("th", "差分あり"))), h("tbody", ["資料なし", "資料あり"].map((t, i) => h("tr", h("th", t), box[i])))), said,
            h("hr"), h("h4", "はじめに選ぶ手段は、どれでしょう"),
            h("div.l-lora-pick", ui.cases({
              options: ["頼み方を直す", "資料を渡す", "育て直す"],
              onDone: () => ctx.done("cases"),
              cases: [
                { t: "会議の記録を要約させたい。まだ一度も試していない。", ok: 0, why: ["読む人、長さ、入れてほしい項目を書いて頼みます。これで足りれば、ほかの準備は要りません。", "要約する記録は、もう渡しています。決まっていないのは、どうまとめるかです。", "手本集めと学習に手間がかかります。頼み方で足りるかを先に確かめます。"] },
                { t: "社内規程についての質問に答えさせたい。規程は毎月のように変わる。", ok: 1, why: ["モデルは、その規程を読んだことがありません。頼み方だけでは正しく答えられません。", "質問に合う条文を探して渡します。改訂されても、資料を差し替えるだけで済みます。", "変わるたびに学習し直すことになり、古い規程を答えることもあります。"] },
                { t: "返信の口調と書式をそろえたい。細かく指示しても、ときどき崩れる。手本は数百件ある。", ok: 2, why: ["指示はもう試しています。それでも崩れるので、次の手段を考える場面です。", "知識は足りています。資料を渡しても、口調のばらつきは残ります。", "答え方をそろえるのは、微調整の得意な仕事です。手本の一部は、出来を測るために取り分けます。"] },
                { t: "昨日決まった新しい価格を、問い合わせへの答えに使わせたい。", ok: 1, why: ["価格を知らせないままでは、どう頼んでも答えられません。", "価格表を渡せば、その値をもとに答えられます。次に変わったときも、表を差し替えます。", "学習の手間がかかるうえ、次に変わったらやり直しです。教えた値を正しく言える保証もありません。"] },
                { t: "答えが長すぎて困っている。指示には「短めに」とだけ書いてある。", ok: 0, why: ["「3文以内」のように数で書き、よい答えの例を添えます。手軽なので、最初に試します。", "知識は足りています。どれくらい短くするかが、まだ伝わっていません。", "基準を書くだけで直るかもしれません。頼み方を直してから比べます。"] },
                { t: "専門用語の多い報告書を、毎日何万件も分類させたい。指示を短くすると間違え、長くすると費用がかさむ。手本は数千件ある。", ok: 2, why: ["短くすると間違えることは、もう確かめています。次の手段を考える場面です。", "渡す文章が増えて、費用はさらにかさみます。そろえたいのは、分け方の基準です。", "手本で基準を覚えさせれば、短い指示でも分け方をそろえやすくなります。"] },
              ],
            })));
          run();
        },
        point: `<p>豆LLMの実験では、資料が中身を、差分が答え方を受け持ちました。<mark>変わる知識は渡し、答え方は育てる</mark>。この分担で考えると、相談を受けたときに迷いにくくなります。</p>
<p>育て直すと決めたら、出来を測るための問いを先に取り分け、前後で比べます。大きなモデルの答えを手本にして小さなモデルを育てる[[distillation|蒸留]]も、育て直しの1つです。</p>`,
        more: { title: "差分だけだと、全体の調整に負けるのか", html: `<p>条件によります。2024年のある研究は、70億個の重みを持つLlama 2に、プログラムと数学を教えて比べました。よく使われる小さなランクのLoRAは、全体を調整する場合より、教えた課題の成績がかなり低くなりました。その代わり、もとからできていたほかの課題の成績は落ちにくくなりました。指示と答えの組で調整する場合は、ランクを大きくすると全体の調整とほぼ並びました。</p>
<p>2025年には、Thinking Machinesという会社が、別の結果を公表しました。注意機構以外の部分にも差分を付け、指示や推論の小〜中規模のデータで学ばせると、全体の調整と同じ性能になりました。データがLoRAの受け止められる量を超えると、LoRAのほうが劣りました。会社の記事なので、査読は受けていません。</p>
<p>データの量と設定が違うので、結論も違って見えます。大量の文章で新しい分野を学ばせるときほど、差が出やすいと見ておきます。</p>` },
      },
    ],

    quiz: [
      { id: "count", type: "number", q: "1,000×1,000の重みの表に、ランク8のLoRAの差分を付けます。新しく学ぶ数は、全部で何個ですか。", answer: 16000, unit: "個", why: "縦の並びが1,000×8で8,000個、横の並びも8,000個です。もとの表の1,000,000個に対して、1.6%で済みます。" },
      { id: "consult", q: "「社内の資料で微調整して、社員の質問に正確に答えさせたい」と相談されました。はじめに勧めることは、どれですか。", options: [
        { t: "関係する資料を探し、質問と一緒に渡して答えさせる", ok: true, why: "足りないのは知識です。資料を差し替えれば中身も新しくなり、どの文書をもとにしたかも確かめられます。" },
        { t: "資料をまとめて学習させ、使うときは質問だけを渡す", why: "事実を正確に覚えさせるのは難しく、関係のない答えまで変わることがあります。" },
        { t: "差分だけを学ぶ方法に決めて、忘れる心配をなくす", why: "この章で育てたのも差分だけでしたが、教えていない人の答えが変わりました。" },
        { t: "差分のランクを上げて、資料の中身を残らず覚えさせる", why: "表せる変化は増えますが、事実を正しく言えるようになる保証はありません。" },
      ] },
      { id: "keep", type: "multi", q: "微調整で、もとからできていたことを失わないために役立つのは、どれですか。", options: [
        { t: "もとからできる問いの例を、教えたい例に混ぜる", ok: true, why: "豆LLMの実験でも、復習を5問ずつ混ぜると、正しい答えの大半が残りました。" },
        { t: "教えた内容と関係のない問いも、調整の前後で解かせて比べる", ok: true, why: "教えた問いだけを見ていると、忘れたことに気づけません。" },
        { t: "正しく答えられるようになった例を、さらに何度も教える", why: "1例だけをくり返すほど、ほかの答えまで同じ言葉に変わっていきました。" },
        { t: "差分を足す強さを、1より大きくしておく", why: "強くしすぎると、口調だけでなく、覚えていた事実まで崩れました。" },
      ] },
      { id: "tools", type: "sort", q: "次の困りごとに、はじめに試す手段を選んでください。", bins: ["頼み方", "資料", "育て直し"], items: [
        { t: "出してほしい表の形を、まだ指示に書いていない", bin: 0, why: "形の指定を書き足し、例を1つ添えます。" },
        { t: "今週入荷した商品の在庫数を、答えに使わせたい", bin: 1, why: "変わり続ける情報は、最新のものを渡します。" },
        { t: "公開していない製品の仕様について答えさせたい", bin: 1, why: "モデルが学習で見ていない事実です。仕様書を渡します。" },
        { t: "例を付けて頼んでも、文体がそろわない。手本は500件ある", bin: 2, why: "頼み方を試しても答え方が安定しない場面です。手本を使って微調整を考えます。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「うちの文書でLoRAをすれば、社内のことに何でも答えるAIになるよね」と言われました。2〜3文で答えてください。",
      points: ["LoRAは、もとの重みを固定し、足し合わせる小さな差分だけを学ぶ方法", "口調や書式をそろえるのに向く。事実を教え込むと、前にできたことを忘れることがある", "社内の情報や変わる情報は、資料を探して渡す。両方を組み合わせてもよい"],
      model: "LoRAは、もとの重みに足す小さな差分だけを学ぶ方法で、口調や書式をそろえるのに向いています。事実を教え込むのは苦手で、前に答えられたことまで間違えるようになることがあります。社内の情報は資料を探して渡し、それでも答え方がそろわないときに、差分を組み合わせるのがよいと思います。",
    },

    sources: [
      { t: "Hu ほか（2021）, LoRA: Low-Rank Adaptation of Large Language Models", u: "https://arxiv.org/abs/2106.09685" },
      { t: "Dettmers ほか（2023）, QLoRA: Efficient Finetuning of Quantized LLMs", u: "https://arxiv.org/abs/2305.14314" },
      { t: "Luo ほか（2023）, An Empirical Study of Catastrophic Forgetting in Large Language Models During Continual Fine-tuning", u: "https://arxiv.org/abs/2308.08747" },
      { t: "Gekhman ほか（2024）, Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?", u: "https://aclanthology.org/2024.emnlp-main.444/" },
      { t: "Ovadia ほか（2024）, Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs", u: "https://aclanthology.org/2024.emnlp-main.15/" },
      { t: "Qi ほか（2023）, Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To", u: "https://arxiv.org/abs/2310.03693" },
      { t: "Biderman ほか（2024）, LoRA Learns Less and Forgets Less", u: "https://openreview.net/forum?id=aloEru2qCG" },
      { t: "Schulman ほか, Thinking Machines Lab（2025）, LoRA Without Regret", u: "https://thinkingmachines.ai/blog/lora/" },
      { t: "Microsoft Learn, Retrieval augmented generation (RAG) and indexes in Microsoft Foundry（資料と微調整の使い分け）", u: "https://learn.microsoft.com/en-us/azure/foundry/concepts/retrieval-augmented-generation" },
      { t: "OpenAI, Optimizing LLM Accuracy（頼み方・検索・微調整の選び方）", u: "https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy" },
    ],
  });
})((globalThis.Mame ??= {}));
