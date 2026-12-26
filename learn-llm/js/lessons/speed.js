/* speed 速さと費用を見積もる
   どの節も「量」を、広さ・個数・長さで見せる: 広さが料金の帯 → 柱の左右に積む計算のマス → 目盛りへ落ちる重みの点 → 本を詰める棚 → 席の時間割
   図に出る数の出どころ
     ・その場で計算: 2節のマスと秒、KとVの一致、3節の話と、3ビットで1位が変わった所
     ・前もって計算: 3節の「分かる」の図の割合 (CHANGED)、5節の返事の長さ (JOBS)
     ・料金: Anthropic の料金表 (2026年12月25日に、公式ページを開いて確かめた)。100万トークンあたりのドル
     ・待つ秒は、仮に置いた速さでの計算 (毎秒1万トークンで読み、毎秒50トークンで書く)。GPUに載る人数は、Llama 3 8B の公開された形からの計算 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;
  const W = 351; // 図の幅。画面の幅に合わせて、全体が伸び縮みする
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  M.css("speed", `
.l-speed-fig { position: relative; width: 100%; max-width: 500px; margin: 0 auto; }
.l-speed-fig > svg { width: 100%; height: auto; }
.l-speed-fig text { font: 600 var(--fs-tick) var(--head); }
.l-speed-fig text.mid { font-size: var(--fs-note); }
.l-speed-fig text.num { font: 700 var(--fs-tick) var(--mono); fill: var(--ink); }
.l-speed-fig text.big { font: 700 var(--fs-lead) var(--mono); fill: var(--ink); }
.l-speed-fig text.ai { fill: var(--ai); stroke: none; }
.l-speed-fig text.shu { fill: var(--shu-ink); stroke: none; }
.l-speed-fig text.dim { fill: var(--ink2); }
.l-speed-fig .end { text-anchor: end; }
.l-speed-fig .c { text-anchor: middle; }
.l-speed-fig .hatch-ai { fill: url(#hatch-ai); stroke: var(--ai); stroke-width: 1.3; }
.l-speed-fig .hatch-shu { fill: url(#hatch-shu); stroke: var(--shu); stroke-width: 1.3; }
.l-speed-fig .solid-shu { fill: var(--shu); stroke: var(--shu); stroke-width: 1.3; }
.l-speed-fig .plan { fill: none; stroke: var(--pencil2); stroke-width: 1.2; stroke-dasharray: 4 4; }
.l-speed-fig .lines { fill: none; stroke: var(--sheet); stroke-width: 1.3; stroke-linecap: butt; }

/* 図の中のつまみ (端をつまんで引く) */
.l-speed-grip { position: absolute; display: grid; place-items: center; width: 44px; height: 42px; margin: -21px 0 0 -22px; border-radius: 10px; cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
.l-speed-grip svg { width: 26px; height: 26px; overflow: visible; }
.l-speed-grip circle { fill: var(--ai); stroke: var(--sheet); stroke-width: 2; }
.l-speed-grip path { fill: none; stroke: var(--on-ai); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.l-speed-grip:hover circle, .l-speed-grip.held circle { stroke: var(--ai-wash); stroke-width: 5; }
.l-speed-grip:focus-visible { outline: none; }
.l-speed-grip:focus-visible circle { stroke: var(--ink); stroke-width: 3; }
/* 図の中の、押せる札 */
.l-speed-chip { position: absolute; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 9px; border: 1.8px solid var(--ai); color: var(--ai); cursor: pointer; font: 600 var(--fs-note)/1.2 var(--head); }
@media (hover: hover) { .l-speed-chip:hover { background: var(--ai-wash); } }
.l-speed-chip[aria-pressed="true"], .l-speed-chip[aria-pressed="true"]:hover { background: var(--ai); color: var(--on-ai); }
.l-speed-chip svg { width: 10px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
@container stage (min-width: 480px) { .l-speed-chip { min-height: 46px; font-size: var(--fs-lead); } .l-speed-grip svg { width: 32px; height: 32px; } }
/* 図の上に、押せる札を1列に並べる */
.l-speed-row { position: absolute; top: 0; left: 4%; right: 4.8%; display: flex; justify-content: space-between; gap: 6px; }
.l-speed-row .l-speed-chip { position: static; }
@container stage (max-width: 336px) { .l-speed-row .l-speed-chip { padding: 0 6px; gap: 4px; } }

/* 1節 */
.l-speed-fig text.halo { paint-order: stroke; stroke: var(--sheet); stroke-width: 5px; stroke-linejoin: round; }
.l-speed-fig text.on { fill: var(--sheet); }
.l-speed-fig text.on.halo { stroke: var(--shu); } /* 朱の帯の上の数。白いマス目の線が、字にかからないようにする */
.l-speed-fig .pole { stroke: var(--ai); stroke-width: 2.4; }
.l-speed-fig .cell { fill: none; stroke: var(--pencil); stroke-width: 1.4; }
.l-speed-big { font: 700 var(--fs-lead) var(--mono); }
.l-speed-fig .paper { fill: var(--sheet); stroke: none; }

/* 2節 */
.l-speed-fig .done { fill: url(#hatch-shu); stroke: var(--shu); stroke-width: 1.2; stroke-linejoin: round; }
.l-speed-fig .now { fill: var(--shu); stroke: none; }
.l-speed-fig .kept { fill: var(--pencil); stroke: none; }
.l-speed-fig .lost { fill: none; stroke: var(--pencil2); stroke-width: 1.3; stroke-dasharray: 3 3; }
.l-speed-fig .edge { fill: none; stroke: var(--ink); stroke-width: 2.2; stroke-linejoin: round; }
.l-speed-fig .slip { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.3; }
.l-speed-fig .slip.new { stroke: var(--shu); stroke-width: 1.6; stroke-dasharray: 4 3; }
.l-speed-fig .slip.fine { stroke-width: .8; }
.l-speed-fig text.t { font-size: var(--fs-tick); fill: var(--ink); text-anchor: middle; }
.l-speed-word { position: absolute; display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-height: 36px; padding: 0 4px; border: 1.8px solid var(--ai); color: var(--ai); cursor: pointer; font: 600 var(--fs-note)/1.1 var(--head); transform: translateY(-50%); }
.l-speed-word svg { flex: none; width: 9px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.l-speed-word[aria-pressed="true"] { background: var(--ai); color: var(--on-ai); }
@media (hover: hover) { .l-speed-word:not([aria-pressed="true"]):hover { background: var(--ai-wash); } }
@container stage (min-width: 480px) { .l-speed-word { min-height: 46px; font-size: var(--fs-lead); } }
@container stage (max-width: 330px) { .l-speed-word { font-size: var(--fs-tick); } }

/* 3節 */
.l-speed-fig .bit { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 1.8; }
.l-speed-fig .bit.off { fill: none; stroke: var(--pencil2); stroke-width: 1.2; stroke-dasharray: 3 3; }
.l-speed-fig .wire { fill: none; stroke: var(--shu); stroke-width: 0.9; opacity: .6; }
.l-speed-fig .dot { fill: var(--shu); stroke: none; }
.l-speed-fig .tick { fill: none; stroke: var(--pencil); stroke-width: 1.5; stroke-linecap: butt; }
.l-speed-fig .tick.fine { stroke-width: .5; }
.l-speed-fig .words { fill: none; stroke: color-mix(in srgb, var(--pencil2) 42%, var(--sheet)); stroke-width: 9; stroke-linecap: butt; }
.l-speed-fig .fault { fill: none; stroke: var(--shu); stroke-width: 11; stroke-linecap: butt; }
.l-speed-fig text.big.ai { fill: var(--ai); }
.l-speed-tale { max-width: 500px; margin: 4px auto 0; padding: 7px 12px 9px; border: 1.5px solid var(--shu); border-radius: var(--wob); background: var(--sheet); }
.l-speed-tale .cap { display: flex; justify-content: space-between; gap: 8px; font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-speed-tale .cap b { font: inherit; color: var(--shu-ink); }
.l-speed-tale p { min-height: 4.8em; font: 600 var(--fs-body)/1.6 var(--head); color: var(--ink); }
.l-speed-tale p span { transition: color .15s; }
.l-speed-tale .given { color: var(--ai); }
.l-speed-tale .wait { color: color-mix(in srgb, var(--pencil2) 55%, var(--sheet)); }
.l-speed-tale .off { color: var(--shu-ink); text-decoration: underline; text-decoration-thickness: 2.5px; text-underline-offset: 4px; }
@container stage (min-width: 480px) { .l-speed-tale p { font-size: var(--fs-lead); } .l-speed-tale .cap { font-size: var(--fs-note); } }

/* 4節 */
.l-speed-fig .shelf { fill: var(--sheet); stroke: none; }
.l-speed-fig .rest { fill: var(--cell); stroke: var(--pencil2); stroke-width: 1.2; }
.l-speed-fig .kv { fill: color-mix(in srgb, var(--oudo) 34%, var(--sheet)); stroke: var(--oudo); }
.l-speed-fig .kv.out { fill: none; stroke: var(--pencil2); stroke-dasharray: 3 3; }
.l-speed-fig .head { fill: var(--sheet); stroke: var(--pencil); stroke-width: 1.4; }
.l-speed-num { font: 700 var(--fs-note) var(--mono); }
.l-speed-no { font-family: var(--mono); font-weight: 700; }

/* 5節 */
.l-speed-fig .idle { fill: url(#l-speed-gap); stroke: var(--pencil2); stroke-width: 1; }
.l-speed-fig .idle.two { fill: url(#l-speed-gap2); }
.l-speed-fig .job { fill: var(--shu-wash); stroke: var(--shu); stroke-width: 1.4; }
.l-speed-fig .job.me { fill: var(--shu); }
.l-speed-fig .faint { opacity: .32; }
.l-speed-fig .who { text-anchor: middle; }
.l-speed-fig .who.me { fill: var(--sheet); }
.l-speed-gapbtn { position: absolute; display: grid; place-items: center; min-width: 40px; min-height: 36px; padding: 0 2px; border: 2.2px dashed var(--ai); background: color-mix(in srgb, var(--ai-wash) 80%, transparent); color: var(--ai); cursor: pointer; font: 700 var(--fs-note)/1 var(--head); transform: translate(-50%, -50%); }
@media (hover: hover) { .l-speed-gapbtn:hover { background: var(--ai-wash); } }
@container stage (min-width: 480px) { .l-speed-gapbtn { font-size: var(--fs-lead); } }

/* 確認テスト */
.l-speed-fig .solid-ai { fill: var(--ai); }
.l-speed-fig .onai { fill: var(--sheet); }
.l-speed-quiz { max-width: 306px; width: 100%; }
`);

  /* ------------------------------------------------ 図の道具 */

  /** 0から1へ、なめらかに動かす。動きを減らす設定では、すぐ1にする。ok() が偽になったら、そこでやめて false を返す */
  const glide = async (ms, paint, ok = () => true) => {
    if (!M.calm()) {
      const t0 = performance.now();
      for (let t = 0; t < 1; t = (performance.now() - t0) / ms) { paint(1 - (1 - t) ** 3, t); await M.frame(); if (!ok()) return false; }
    }
    paint(1, 1);
    return true;
  };
  const mix = (a, b, t) => a + (b - a) * t;
  /** 通りすぎただけの所では、めあてを済みにしない。手が少し止まってから fn を呼ぶ。何も渡さなければ、待っていた分を取り消す */
  const settle = (signal) => { let t = 0; return (fn) => { clearTimeout(t); if (fn) t = setTimeout(() => signal.aborted || fn(), 350); }; };
  /** 図の中のつまみ。端をつまんで横に引く。矢印キーでも動く。
        at() いまの端の場所 (図の目盛り) / drag(x) 端をそこへ動かす / nudge(±1) 1段動かす */
  const grip = (fig, { label, at, drag, nudge }) => {
    const el = h("div.l-speed-grip", { role: "slider", tabindex: 0, "aria-label": label }, s("svg", { viewBox: "0 0 26 26", "aria-hidden": "true" }, s("circle", { cx: 13, cy: 13, r: 11 }), s("path", { d: "M10 8.500L5.800 13l4.200 4.500M16 8.500L20.200 13l-4.200 4.500" })));
    const unit = (e) => { const b = fig.getBoundingClientRect(); return ((e.clientX - b.left) / b.width) * W; };
    let held = null;
    const drop = () => { held = null; el.classList.remove("held"); };
    el.addEventListener("pointerdown", (e) => { held = at() - unit(e); el.classList.add("held"); try { el.setPointerCapture(e.pointerId); } catch { /* 試験の作った指には、番号がない */ } });
    el.addEventListener("pointermove", (e) => { if (held != null) drag(unit(e) + held); });
    for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(k, drop);
    el.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); nudge(d); } });
    return { el, drop,
      /** x, y は図の目盛り。min・max・now・text は読み上げの値 */
      set({ x, y, H, min, max, now, text }) { el.style.left = (x / W) * 100 + "%"; el.style.top = (y / H) * 100 + "%"; for (const [k, v] of Object.entries({ valuemin: min, valuemax: max, valuenow: now, valuetext: text })) el.setAttribute("aria-" + k, v); } };
  };
  /** 図の中の、押せる札。swap: 押すたびに次の値へ入れかわる札 (上下の矢印が付く) */
  const chip = (label, onclick, { swap = false, ...rest } = {}) => {
    const t = h("span", label), el = h("button.f-tk.l-speed-chip", { type: "button", onclick, ...rest }, t, swap && s("svg", { viewBox: "0 0 11 15", "aria-hidden": "true" }, s("path", { d: "M2 5l3.500-3.500L9 5M2 10l3.500 3.500L9 10" })));
    return { el, text(x) { t.textContent = x; }, on(v) { el.setAttribute("aria-pressed", String(!!v)); } };
  };

  /* ------------------------------------------------ 1節の計算: 1件の料金と、待つ秒 */

  /** 100万トークンあたりのドル: 入力、出力、キャッシュの読み出し (2026年12月。Anthropic の料金表) */
  const PRICE = { Opus: [4, 20, 0.2], Sonnet: [2, 10, 0.1], Haiku: [0.1, 0.5, 0.01] };
  const MODELS = Object.keys(PRICE), PER = 1000 * 30; // 1か月の件数 (1日1,000件。間が5分より短いので、キャッシュは消えずに残る)
  const STEP = 250, LONG = 5000, ASK = 500, LEAST = 512; // 1マスの横 (トークン) / 帯の最長 / 毎回変わる質問の長さ (残りの資料は、キャッシュで使い回せる) / キャッシュにためられる、いちばん短い長さ (3つのモデルとも。2026年12月)
  const READ = 10000, WRITE = 50; // 仮に置いた速さ: 1秒に読むトークンと、書くトークン
  const CASE = { i: 4000, t: 3000, a: 500, model: 0, cache: false, batch: false };
  /** 1件の料金。単位はマス (1マス = 0.001ドル)。広さは「長さ × 1トークンの値段」 */
  const bill = (v) => {
    const [i, o, r] = PRICE[MODELS[v.model]].map((x) => (x / 1000) * (v.batch ? 0.5 : 1)), keep = v.cache && v.i - ASK >= LEAST ? v.i - ASK : 0;
    const read = keep * r + (v.i - keep) * i, think = v.t * o, say = v.a * o;
    return { i, o, r, keep, read, think, say, all: read + think + say };
  };
  const waitOf = (v) => Math.floor(v.i / READ + (v.t + v.a) / WRITE);
  const dollar = (x) => (x >= 100 ? fmt.int(Math.round(x)) : x >= 1 ? fmt.num(x, 1) : fmt.num(x, 5)) + "ドル";
  const cells = (x) => fmt.num(x, x < 1 ? 2 : 1) + "マス";

  /** 広さが料金の帯。横は長さ、縦は1トークンの値段。
        v 長さと値段 (CASE の形) / x0, u 左の端と1マスの幅 / uh 1マスの高さ / ya, yb 帯の上の端 / fat 0なら書く分の厚みを読む分とそろえる、1なら本当の厚み
        now 書き終えた割合 (0〜1) / names 名前を出す / counts マスの数を出す / rates 厚みの印を出す / time 秒を出す / ghost はじめの長さの点線 */
  const lanes = (v, { x0 = 14, u = 16, uh = u, ya = 40, yb = 104, fat = 1, now = 1, names = true, counts = false, rates = false, time = false, ghost = null, start = 1 } = {}) => {
    const b = bill(v), X = (n) => x0 + (n / STEP) * u, thick = (p) => Math.max(1.6, p * STEP * uh), out = [];
    const ha = thick(b.i), hb = mix(ha, thick(b.o), fat), wrote = (v.t + v.a) * now, t1 = Math.min(v.t, wrote), a1 = Math.max(0, wrote - v.t);
    const area = (cls, x, y, w, hh) => w > 0 && s("rect", { class: cls, x, y, width: w, height: hh });
    /** 1マスごとの白い線。縦は1マスおき、横も1マスおき */
    const grid = (x, y, w, hh) => { let d = ""; for (let q = x + u; q < x + w - 1; q += u) d += `M${q.toFixed(1)} ${y}V${(y + hh).toFixed(1)}`; for (let q = y + uh; q < y + hh - 2; q += uh) d += `M${x} ${q.toFixed(1)}H${(x + w).toFixed(1)}`; return d && s("path.lines", { d }); };
    /** 長さの印。線の真ん中を切って、字を入れる。短いときは、字を右に置く */
    const span = (x, y, w, t) => { const L = Math.max(w, 6), c = x + L / 2, own = sum([...t].map((q) => (q > "~" ? 14 : 8))), half = L > own + 40 ? own / 2 + 7 : 0; return [s("path.soft.thin", { d: `M${x} ${y - 4}v8M${x} ${y}H${half ? c - half : x + L}` + (half ? `M${c + half} ${y}H${x + L}` : "") + `M${x + L} ${y - 4}v8` }), s("text.dim", { class: half ? "c" : "", x: half ? c : x + L + 8, y: y + 5 }, t)]; };
    const name = (x, y, cls, t) => [s("rect", { class: cls, x, y: y - 11, width: 13, height: 13, rx: 2 }), s("text.mid", { x: x + 18, y }, t)];
    const rate = (x, y, hh, t) => [s("path.thin", { d: `M${x - 4} ${y}h8M${x} ${y}v${hh}M${x - 4} ${y + hh}h8` }), s("text.mid", { x: x + 9, y: y + hh / 2 + 5.5 }, t)];
    if (ghost) out.push(s("rect.plan", { x: x0, y: ya, width: X(ghost.i) - x0, height: uh }), s("rect.plan", { x: x0, y: yb, width: X(ghost.t + ghost.a) - x0, height: 5 * uh }));
    // 読む分 (入力)。使い回した所は、薄い帯になる
    const low = thick(b.r), xk = X(b.keep), xi = X(v.i);
    if (start > 0) out.push(s("g", { opacity: start < 1 ? start.toFixed(2) : null }, b.keep > 0 && area("hatch-ai", x0, ya, xk - x0, low), area("hatch-ai", xk, ya, xi - xk, ha), ha > 6 && grid(xk, ya, xi - xk, ha)));
    // 書く分 (出力)。考えた分のあとに、画面に出る答え
    const xt = X(t1), xa = X(v.t + a1);
    out.push(area("hatch-shu", x0, yb, xt - x0, hb), a1 > 0 && area("solid-shu", X(v.t), yb, xa - X(v.t), hb), hb > 6 && grid(x0, yb, (a1 > 0 ? xa : xt) - x0, hb));
    if (names) out.push(name(x0, ya - 9, "hatch-ai", "読む"), s("text.num", { x: x0 + 56, y: ya - 9 }, fmt.int(v.i)), name(x0, yb - 9, "hatch-shu", "考える"), s("text.num", { x: x0 + 72, y: yb - 9 }, fmt.int(v.t)), name(x0 + 124, yb - 9, "solid-shu", "答える"), s("text.num", { x: x0 + 196, y: yb - 9 }, fmt.int(v.a)));
    if (counts) {
      // 書く分の数は、いつも自分の帯の真ん中に置く (2つのつまみの、あいだの高さ)。読む分は帯が細いので、端の上に置く。名前に当たるほど短いときは、つまみの右に置く
      const n = (x) => fmt.num(x, x < 1 ? 2 : 1), xt = X(v.t), mid = yb + hb / 2 + 7, far = xi >= x0 + 132;
      out.push(s("text.big.halo", { class: far ? "end" : "", x: far ? xi : xi + 17, y: far ? ya - 8 : ya + uh / 2 + 7 }, n(b.read)));
      if (v.t > 0) out.push(s("text.big.c.halo", { x: (x0 + xt) / 2, y: mid }, n(b.think)));
      out.push(s("text.big.c.on.halo", { x: (xt + X(v.t + v.a)) / 2, y: mid }, n(b.say)));
    }
    if (rates) out.push(rate(xi + 12, ya, uh, "値段1"), rate(X(v.t + v.a) + 12, yb, hb, "値段5倍"));
    // 長い帯のほうが短い時間で済むわけ (一度に読むか、1つずつ書くか) を、秒の前に添える
    if (time) out.push(start > 0 && span(x0, ya + uh + 12, xi - x0, "一度に " + (v.i / READ < 0.1 ? "0.1秒以下" : (v.i / READ).toFixed(1) + "秒")), span(x0, yb + hb + 13, (a1 > 0 ? xa : xt) - x0, `1つずつ ${Math.round(wrote / WRITE)}秒`));
    return { els: out.flat(Infinity).filter(Boolean), bill: b, xi, xt: X(v.t), xa: X(v.t + v.a), hb, ha };
  };

  const secBill = {
    id: "bill", title: "1件いくら、何秒か",
    figure: "料金を広さで表した2本の帯。横は長さ、縦は1トークンの値段。上が読む分、下が考えた分と答え",
    cards: [
      { kind: "see", say: "プログラムから1件頼みました（[[api|API]]）。資料を一度に読み、1トークンずつ書きます。" },
      { kind: "guess", say: "Claude Opusに頼みました。料金がいちばん高いのは、どこでしょう。", key: "cost", options: ["読んだ資料", "考えた分", "画面に出る答え"] },
      { kind: "touch", say: "広さが料金、下の帯の長さが待つ時間です。丸いつまみで長さを変えてください。", goals: [{ id: "wait", t: "待つ時間を半分にする" }, { id: "even", t: "資料と答えを同じ料金にする" }] },
      { kind: "touch", say: "1日1,000件を続けた、月の費用です。札とつまみで、はじめの半分にしてください。", goals: [{ id: "half", t: "半分にする方法を2つ" }] },
      { kind: "got", say: "費用は<mark>長さ×1トークンの値段</mark>。書く分は値段が5倍で、時間もかかります。",
        sub: "考えた分は、画面に出なくても、書いた分（[[iotoken|出力トークン]]）に数えます。",
        big: { as: "real", t: "Claudeは、どのモデルも出力が入力の5倍の値段です（2026年12月）。" },
        work: "読む・考える・答えるに分けて計算し、料金のいちばん高い所から減らします。" },
    ],
    more: { title: "見積もるときの注意", html: `<p>料金は、2026年12月のAnthropicの料金表の値です。キャッシュなしなら、1日100件の月の費用は、図の10分の1です。</p><p>[[promptcache|キャッシュ]]は、毎回効くとした計算です。ためるときは入力の1.25倍かかり、標準では5分使わないと消えます。</p><p>待つ秒は、毎秒1万トークンで読み、毎秒50トークンで書くとした計算です。実際の速さは、サービスや混み具合で変わります。</p><p>Claudeの考える量は、[[effort|段]]で選びます（2026年12月）。低い段や安いモデルで質が足りるかは、[[ch:eval]]の方法で確かめます。やり直しが増えると、かえって高くつきます。</p>` },
    async scene(ctx) {
      const st = (ctx.state.bill ??= { one: { ...CASE }, month: { ...CASE }, found: [], last: [] }); // last: 最後に変えたもの (1件のカード、月のカード)
      const svg = s("svg.pen-svg", { role: "img" }), kids = h("div"), box = h("div.l-speed-fig", svg, kids), small = h("div.l-speed-fig", { hidden: true }), el = h("div", box, small);
      const UH = 24; // 1マスの高さ。答えが出てから、紙の空いた分だけ縦に伸ばす (広さが料金なので、どの帯のマスも同じ形)
      const rest = settle(ctx.signal);
      let run = 0, H = 314, v = st.one, month = false;

      /* つまみ */
      const lim = (x, a, b) => Math.max(a, Math.min(b, x));
      const setLen = (k, n) => {
        const [lo, hi] = k === "i" ? [ASK, LONG] : k === "t" ? [0, LONG - v.a] : [STEP, LONG - v.t], x = lim(Math.round(n / STEP) * STEP, lo, hi);
        if (x === v[k]) return;
        v[k] = x; view(); tell(k);
      };
      const X = (n) => 14 + (n / STEP) * 16, N = (x) => ((x - 14) / 16) * STEP;
      const grips = {
        i: grip(box, { label: "読む資料の長さ", at: () => X(v.i), drag: (x) => setLen("i", N(x)), nudge: (d) => setLen("i", v.i + d * STEP) }),
        t: grip(box, { label: "考える量", at: () => X(v.t), drag: (x) => setLen("t", N(x)), nudge: (d) => setLen("t", v.t + d * STEP) }),
        a: grip(box, { label: "答えの長さ", at: () => X(v.t + v.a), drag: (x) => setLen("a", N(x) - v.t), nudge: (d) => setLen("a", v.a + d * STEP) }),
      };
      /* 月のカードの札 */
      const turn = (k, list) => () => { v[k] = (v[k] + 1) % list.length; view(); tell(k); }, flip = (k) => () => { v[k] = !v[k]; view(); tell(k); };
      const chips = { model: chip("", turn("model", MODELS), { swap: true }), batch: chip("バッチ", flip("batch")), cache: chip("キャッシュ", flip("cache")) };
      const row = h("div.l-speed-row", Object.values(chips).map((c) => c.el));
      put(kids, row, Object.values(grips).map((g) => g.el));

      /** 帯がまだ薄いときだけ出す、画面の絵。答えだけが画面に出て、考えた分は出ない */
      const pen = M.pen("speed-screen"), text = [186, 204, 222, 240].map((y, i) => pen.line(158, y, 158 + [156, 150, 158, 86][i], y, 0.8)), frame = pen.rect(138, 168, 196, 92);
      const screen = (v, now) => {
        const p = Math.max(0, ((v.t + v.a) * now - v.t) / v.a);
        return s("g", s("path", { d: "M244 134h14v27" }), s("path", { d: "M252.500 155l5.500 7 5.500-7" }), s("rect.paper", { x: 138, y: 168, width: 196, height: 92 }), M.stroke(frame, "thin"), text.map((d, i) => { const on = Math.max(0, Math.min(1, p * 4 - i)); return on > 0 && s("path.shu.go", { d, pathLength: 1, "stroke-dasharray": `${on} 2`, "stroke-width": 3 }); }), s("text.mid.c", { x: 236, y: 281 }, "画面に出る分"));
      };

      /** いまの状態から、図を丸ごと描き直す */
      const view = ({ fat = 1, now = 1, start = 1, counts = true, touch = true } = {}) => {
        const ya = month ? 66 : 58, yb = mix(126, 140, fat), uh = mix(16, UH, fat), time = !month && (touch || fat === 0); // 秒は、待つ時間の話をするときだけ出す
        H = month ? 342 : mix(296, 314, fat);
        const r = lanes(v, { ya, yb, uh, fat, now, start, counts: counts && !month, rates: !touch && counts && fat === 1, time, ghost: touch ? CASE : null }), out = [];
        if (touch) out.push(s("path.pole", { d: `M${r.xi} ${ya - 2}V${ya + UH + 2}M${r.xt} ${yb - 2}V${yb + Math.max(r.hb + 2, 30)}M${r.xa} ${yb - 2}V${yb + Math.max(r.hb + 2, 90)}` }));
        if (!month) {
          if (fat) out.push(s("text.mid", { x: 14, y: 17 }, "Opusに1件（2026年12月）"));
          if (counts) out.push(s("text.mid.end", { x: 334, y: 18 }, s("tspan.l-speed-big", fmt.num(r.bill.all / 1000, 5)), "ドル"), s("rect.cell", { x: 14, y: 287, width: 16, height: UH }), s("text", { x: 37, y: 304 }, "1マス 0.001ドル"));
          if (time) out.push(s("text.dim.end", { x: 334, y: counts ? 304 : 17 }, "毎秒50トークンで書く場合"));
          if (fat === 0) out.push(screen(v, now));
        } else {
          // 棒の長さが、月の費用。はじめより高くなったら、紙からはみ出さないように縮め、はじめの所に印を付ける
          const base = bill(CASE).all, k = 320 / Math.max(base, r.bill.all), y = 306, mark = (at, t) => [s("path", { d: `M${at} ${y - 5}v26` }), s("text.c.halo", { x: Math.min(at, 313), y: y + 33 }, t)]; let x = 14;
          out.push(s("rect.plan", { x: 14, y, width: base * k, height: 16 }));
          for (const [cls, n] of [["hatch-ai", r.bill.read], ["hatch-shu", r.bill.think], ["solid-shu", r.bill.say]]) { out.push(s("rect", { class: cls, x, y, width: Math.max(0.1, n * k), height: 16 })); x += n * k; }
          out.push(mark(14 + (base * k) / 2, "半分"), r.bill.all > base + 1e-9 && mark(14 + base * k, "はじめ"));
          out.push(s("text.mid.end", { x: 334, y: 288 }, "月 ", s("tspan.l-speed-big", dollar((r.bill.all / 1000) * PER).replace("ドル", "")), "ドル"), s("text.mid", { x: 14, y: 288 }, "1日1,000件×30日"));
        }
        put(svg, r.els, out);
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label", `${MODELS[v.model]}に1件頼んだ料金。読む${fmt.int(v.i)}トークンは${cells(r.bill.read)}、考える${fmt.int(v.t)}トークンは${cells(r.bill.think)}、答える${fmt.int(v.a)}トークンは${cells(r.bill.say)}`);
        for (const [k, g] of Object.entries(grips)) { g.el.hidden = !touch; g.set({ H, x: k === "i" ? r.xi : k === "t" ? r.xt : r.xa, y: k === "i" ? ya + UH / 2 : k === "t" ? yb + 30 : yb + 90, min: k === "i" ? ASK : k === "t" ? 0 : STEP, max: k === "i" ? LONG : k === "t" ? LONG - v.a : LONG - v.t, now: v[k], text: fmt.int(v[k]) + "トークン" }); }
        row.hidden = !month;
        if (month) { chips.model.text(MODELS[v.model]); chips.batch.on(v.batch); chips.cache.on(v.cache); }
        return r;
      };

      /* 結果の一文と、めあて */
      const tellGuess = (k) => ctx.result(...(k === 1 ? ["予想どおり、", h("b", "考えた分"), "が60マス。書く分は、1トークンの値段が5倍です。"] : k === 0 ? ["いちばん長い資料は16マス。", h("b", "考えた分"), "は値段が5倍で、60マスです。"] : ["答えは短いので10マス。画面に出ない", h("b", "考えた分"), "が60マスです。"]));
      /** 半分に届いた方法。変えた所のうち、それだけで半分に届く、いちばん小さい組を数える */
      const ways = () => {
        const keys = ["model", "batch", "cache", "i", "t", "a"].filter((k) => v[k] !== CASE[k]), half = bill(CASE).all / 2 + 1e-9, ok = [];
        for (let m = 1; m < 1 << keys.length; m++) { const set = keys.filter((_, i) => m & (1 << i)), w = { ...CASE }; for (const k of set) w[k] = v[k]; if (bill(w).all <= half) ok.push(set); }
        return ok.filter((x) => !ok.some((y) => y.length < x.length && y.every((k) => x.includes(k)))).map((x) => x.join("+"));
      };
      const tell = (what) => {
        st.last[+month] = what;
        const b = bill(v), n = (x) => h("i", fmt.int(x)), val = (t) => h("b", t);
        if (!month) {
          const w = waitOf(v), same = Math.abs(b.read - b.say) < 1e-9, half = w <= 35;
          if (half) ctx.done("wait");
          rest(same && (() => ctx.done("even")));
          return ctx.result(...(same ? ["資料", n(v.i), "と答え", n(v.a), "が、どちらも", val(cells(b.read)), "。長さは5倍違います。"]
            : what === "i" ? ["資料を", n(v.i), "にしても、待つのは約", val(w + "秒"), "のまま。料金は", val(cells(b.read)), "です。"]
            : half ? ["書く量を", n(v.t + v.a), "にすると、待つのは約", val(w + "秒"), "。はじめの半分以下です。"]
            : ["書く量は", n(v.t + v.a), "。待つのは約", val(w + "秒"), "、書く料金は", val(cells(b.think + b.say)), "です。"]));
        }
        const all = bill(CASE).all, pct = Math.round((b.all / all) * 100) + "%", ok = b.all <= all / 2 + 1e-9;
        if (ok) { for (const x of ways()) if (!st.found.includes(x)) st.found.push(x); ctx.count("half", `${Math.min(2, st.found.length)}/2`); if (st.found.length >= 2) ctx.done("half"); }
        const even = Math.abs(b.all - all) < 1e-9, p = val(b.all / all < 0.095 ? fmt.pct(b.all / all) : pct); // even: はじめの費用に戻った
        const cost = even ? ["費用は、はじめと同じです。"] : ["費用は、はじめの", p, "です。"], back = ["に戻しました。", ...cost], now = ok || even ? cost : ["それでも、費用ははじめの", p, "です。"];
        const tail = even ? ["はじめと同じです。"] : ["はじめの", p, ok ? "です。" : "。まだ半分より上です。"];
        ctx.result(...({
          model: v.model ? [h("i", MODELS[v.model]), `は、1トークンの値段が${v.model === 1 ? "半分" : "40分の1"}。`, ...cost] : [h("i", MODELS[0]), ...back],
          batch: v.batch ? ["急がない分を、まとめて頼むと半額。", ...now] : ["1件ずつ", ...back],
          cache: !v.cache ? ["毎回読む形", ...back] : b.keep ? ["前と同じ", h("i", fmt.int(b.keep)), `は、値段が${Math.round(b.i / b.r)}分の1。`, ...now] : ["前と同じ所が短すぎて、キャッシュは効きません。", ...cost],
          t: ["考える量を", n(v.t), "にすると、費用は", ...tail],
          a: ["答えを", n(v.a), "にすると、費用は", ...tail],
          i: ["資料を", n(v.i), "にすると、費用は", ...tail],
        })[what]);
      };

      /* 「分かる」の小さな図 */
      put(small, M.sketch(W, 150, { label: "読む帯は薄く、書く帯は5倍厚い。書く帯は、長いほど待つ" }, lanes(CASE, { x0: 30, u: 13, ya: 24, yb: 62, rates: true, names: false }).els, s("text.mid", { x: 30, y: 17 }, "読む"), s("text.mid.halo", { x: 30, y: 56 }, "考える"), s("text.mid.halo", { x: 160, y: 56 }, "答える"), M.stroke("M30 140H208M200 135l8 5-8 5", "thin"), s("text.mid", { x: 218, y: 145 }, "長いほど待つ")));

      return {
        el,
        async to(i, { from } = {}) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          for (const g of Object.values(grips)) g.drop();
          small.hidden = i !== 4; box.hidden = i === 4;
          month = i === 3; v = month ? st.month : i === 2 ? st.one : CASE;
          if (i === 0) {
            if (from != null) return void view({ fat: 0, counts: false, touch: false });
            // 資料は一度に、考えと答えは左から順に
            view({ fat: 0, counts: false, touch: false, start: 0, now: 0 });
            if (!(await glide(300, (e) => view({ fat: 0, counts: false, touch: false, start: e, now: 0 }), ok))) return;
            await glide(1200, (_, t) => view({ fat: 0, counts: false, touch: false, now: t }), ok);
          } else if (i === 1) {
            const k = ctx.guess("cost");
            view({ fat: k == null ? 0 : 1, counts: k != null, touch: false });
            if (k != null) tellGuess(k);
          } else if (i < 4) { view(); if (st.last[+month]) tell(st.last[+month]); }
          if (month) ctx.count("half", `${Math.min(2, st.found.length)}/2`);
        },
        async pick(key, k) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          if (await glide(900, (e) => view({ fat: e, counts: false, touch: false }), ok)) { view({ counts: true, touch: false }); tellGuess(k); }
        },
      };
    },
  };

  /* ------------------------------------------------ 2節: 計算したマスを、トークンの柱の左右に積む */

  const secCache = {
    id: "cache", title: "同じ計算を、くり返さない",
    figure: "真ん中にトークンの柱。左は計算の結果を取っておくとき、右は毎回やり直すとき。計算した回数だけ、マスが横に積まれる",
    cards: [
      { kind: "see", say: "モデルを使うときの計算（[[inference|推論]]）です。1トークン書くたび、右は全部やり直します。" },
      { kind: "guess", say: "書く長さを、10から40トークンにします。右の計算は、何倍になるでしょう。", key: "grow", options: ["約4倍", "約10倍", "約40倍"] },
      { kind: "touch", say: "2件目は、1語だけ違う依頼です。藍色の語を押して、使い回せる量を見比べてください。", goals: [{ id: "most", t: "いちばん使い回せる所" }, { id: "least", t: "いちばん使い回せない所" }] },
      { kind: "got", say: "前の計算を取っておけば、<mark>計算は新しいトークンの分だけで済みます</mark>。",
        sub: "これが[[kvcache|KVキャッシュ]]。次の依頼まで残すのが[[promptcache|プロンプトキャッシュ]]で、先頭から同じ文が続く所まで使えます。",
        big: { as: "same", t: "広く使われている仕組みです。取っておく分だけ、メモリが要ります。" },
        work: "変わらない指示や資料を先に、毎回変わる質問を後に置きます。" },
    ],
    more: { title: "なぜ取っておけるのか", html: `<p>どのトークンの計算も、自分と前だけを見ます（[[ch:attn]]）。後ろに何が続いても結果は変わらないので、取っておけます。途中を1語替えると、そこから後ろは全部変わります。</p><p>取っておくのは、各層のキーとバリューです。豆LLM（ページの中で動く、小さな本物のモデル）では1トークン約2.3KB（32ビット）、OPT-13Bでは約800KB（16ビット。2023年の論文）。OPT-13Bの2,048トークンなら、約1.6GBです。</p>` },
    async scene(ctx) {
      const model = await ctx.model("base"), tok = ctx.tok, st = (ctx.state.cache ??= { ms: null, word: 0 });
      const { d, layers } = model.cfg, START = [tok.bos, ...tok.encode("ある日、太郎は")], P = START.length, SHORT = 10, LONGER = 40;
      const label = (id) => (id === tok.bos ? "〔始〕" : tok.vocab[id]);

      /* 1件目: 豆LLMに書かせる。n 回目の計算のとき、柱には P + n - 1 個のトークンがある */
      const line = START.slice(), grow = { cache: model.newCache(), last: null, saved: 0, again: 0 };
      /** 1トークン書く。取っておくやり方と、毎回やり直すやり方の両方で本当に計算し、かかった時間を足す */
      const write = (both) => {
        let t0 = performance.now(), logits;
        for (const id of grow.cache.n ? [line.at(-1)] : line) logits = model.step(grow.cache, id);
        grow.saved += performance.now() - t0;
        if (both) { t0 = performance.now(); const x = model.run(line); grow.again += performance.now() - t0; if (M.argmax(x.logits) !== M.argmax(logits)) console.error("KVキャッシュの有無で、次のトークンが違う"); }
        line.push(M.argmax(logits));
      };
      const reset = () => { line.length = P; grow.cache = model.newCache(); grow.saved = grow.again = 0; };
      const upTo = (n) => { reset(); while (line.length < P + n) write(false); };

      const LEFT = 86, MID = 143, RIGHT = 200, TOP = 32, WIDE = 138;
      const svg = s("svg.pen-svg", { role: "img" }), words = h("div"), box = h("div.l-speed-fig", svg, words), small = h("div.l-speed-fig", { hidden: true }), el = h("div", box, small);
      let run = 0;

      /** 柱の左右に、n 回分の計算を積む。lit 今回のうち、塗りおえた割合 / ring 囲む回数 (はじめの長さ) / foot 数の下に添える時間 / high 柱の高さ / to 描く先 */
      const pile = (n, { lit = 1, ring = 0, foot = null, high = 256, to = svg } = {}) => {
        const rows = P + n, p = Math.min(20, high / rows), cw = Math.min(15, WIDE / Math.max(n, 8)), text = p >= 14, gap = p >= 10 ? 3 : 0, y = (i) => TOP + i * p, out = [];
        const times = (i) => Math.max(0, n - Math.max(0, i - P + 1)), all = P + n - 1;
        for (let i = 0; i < rows; i++) {
          const fresh = i === rows - 1 && n > 0, t = label(line[i]);
          if (text) out.push(s("rect.slip", { class: fresh ? "new" : "", x: 92, y: y(i) + 0.5, width: 102, height: p - 2.5, rx: 3 }), s("text.t", { x: MID, y: y(i) + p / 2 + 4 }, t));
          else out.push(s("rect.slip.fine", { class: fresh ? "new" : "", x: 92, y: y(i) + p * 0.14, width: 102, height: p * 0.72, rx: 1 })); // 字が入らないほど細くなっても、札の長さは変えない
        }
        const stairs = (k, W0) => { let q = `M${W0} ${TOP}`; for (let i = 0; i < P + k - 1; i++) { const x = W0 + Math.max(0, k - Math.max(0, i - P + 1)) * cw; q += `L${x.toFixed(1)} ${y(i).toFixed(1)}L${x.toFixed(1)} ${y(i + 1).toFixed(1)}`; } return q + `L${W0} ${y(P + k - 1).toFixed(1)}Z`; };
        const sum = (P + (P + n - 1)) * n / 2;
        if (n > 0) {
          if (gap) for (let i = 0; i < all; i++) {
            const c = times(i), on = i < Math.ceil(all * lit), bar = (x, w, cls) => w > 0 && out.push(s("rect", { class: cls, x, y: y(i), width: w, height: p - gap }));
            bar(RIGHT, (c - 1) * cw, "done"); if (on) bar(RIGHT + (c - 1) * cw, cw, "now");
            const mine = i >= P - 1 + n - 1 || (n === 1); // 左は、新しいトークンだけ計算する
            bar(LEFT - cw, cw, mine ? (on || n > 1 ? "now" : "done") : "done");
            if (cw > 6 && c > 1) { let q = ""; for (let k = 1; k < c; k++) q += `M${RIGHT + k * cw} ${y(i)}v${p - gap}`; out.push(s("path.lines", { d: q })); }
          } else {
            out.push(s("path.done", { d: stairs(n, RIGHT) }), s("rect.done", { x: LEFT - cw, y: TOP, width: cw, height: all * p }));
            let q = ""; for (let i = 0; i < all; i++) q += `M${(RIGHT + (times(i) - 1) * cw).toFixed(1)} ${y(i).toFixed(1)}h${cw.toFixed(1)}v${p.toFixed(1)}h${(-cw).toFixed(1)}z`;
            out.push(s("path.now", { d: q }), s("rect.now", { x: LEFT - cw, y: y(all - 1), width: cw, height: p }));
          }
        }
        if (ring) out.push(s("path.edge", { d: stairs(ring, RIGHT) }), s("text.big.halo", { x: RIGHT + 6, y: TOP + 24 }, (P + P + ring - 1) * ring / 2), s("text.halo", { x: RIGHT + ring * cw + 6, y: TOP + 24 }, `${ring}のとき`));
        if (!text) out.push(s("text.dim.c", { x: MID, y: 20 }, "書いた話"));
        out.push(s("text.mid.end", { x: LEFT, y: 20 }, "取っておく"), s("text.mid", { x: RIGHT, y: 20 }, "毎回やり直す"));
        const by = TOP + (to === svg ? 256 : rows * p) + 24;
        if (n > 0) out.push(s("text.mid.end", { x: LEFT, y: by }, s("tspan.l-speed-big", fmt.int(P + n - 1)), "マス"), s("text.mid", { x: RIGHT, y: by }, s("tspan.l-speed-big", fmt.int(sum)), "マス"));
        if (foot) out.push(s("text.dim.end", { x: LEFT, y: by + 20 }, fmt.ms(foot.saved)), s("text.dim", { x: RIGHT, y: by + 20 }, fmt.ms(foot.again)));
        else if (to === svg) out.push(s("rect.done", { x: 104, y: by + 8, width: 13, height: 13 }), s("text.dim", { x: 124, y: by + 20 }, "1マス 1トークン分の計算"));
        const H = by + (to === svg ? 26 : 8);
        put(to, out); to.setAttribute("viewBox", `0 0 ${W} ${H}`); if (to === svg) put(words);
        to.setAttribute("aria-label", `${n}トークン書くまでの計算。取っておくと${P + n - 1}マス、毎回やり直すと${sum}マス`);
      };

      /* 2件目: 1語だけ替えて、1件目のKとVが、そのまま使えるかを1つずつ比べる */
      const FIRST = [tok.bos, ...tok.encode("ある日、太郎は川へ行きました。")], SWAP = new Map([[1, "ある朝"], [3, "花子"], [5, "森"], [7, "帰りました"]]);
      const saved = model.run(FIRST).cache, same = new Map();
      const second = (at) => FIRST.map((id, i) => (i === at ? tok.encode(SWAP.get(at))[0] : id));
      /** 頭から何個のトークンで、全部の層のKとVが、1つ残らず1件目と同じか */
      const reuse = (at) => {
        if (!same.has(at)) {
          const c = model.run(second(at)).cache; let n = 0;
          const eq = (i) => { for (let l = 0; l < layers; l++) for (const w of ["k", "v"]) for (let q = i * d; q < (i + 1) * d; q++) if (c[w][l][q] !== saved[w][l][q]) return false; return true; };
          while (n < FIRST.length && eq(n)) n++;
          same.set(at, n);
        }
        return same.get(at);
      };
      const heights = FIRST.map((_, i) => (SWAP.has(i) ? 40 : 21)), tops = heights.map((_, i) => TOP + sum(heights.slice(0, i))), btns = new Map();
      const swap = (lit = 1) => {
        const at = st.word, now = at ? second(at) : FIRST, all = FIRST.length, n = at ? reuse(at) : all, out = [], by = TOP + sum(heights) + 24, H = by + 8;
        const shown = Math.ceil((all - n) * lit), ONE = 17; // ONE: 1マスの高さ。押せる語の行は背が高いが、マスの大きさはどの行も同じ
        for (let i = 0; i < all; i++) {
          const mid = tops[i] + heights[i] / 2, y = mid - ONE / 2;
          if (!SWAP.has(i)) out.push(s("rect.slip", { x: 92, y, width: 102, height: ONE, rx: 3 }), s("text.t", { x: MID, y: mid + 5 }, label(now[i])));
          out.push(s("rect", { class: i < n ? "kept" : "lost", x: LEFT - 30, y, width: 30, height: ONE }));
          if (i >= n && i - n < shown) out.push(s("rect.now", { x: RIGHT, y, width: 30, height: ONE }));
        }
        out.push(s("text.mid.end", { x: LEFT, y: 20 }, "使い回す分"), s("text.mid", { x: RIGHT, y: 20 }, "計算し直す分"));
        out.push(s("text.mid.end", { x: LEFT, y: by }, s("tspan.l-speed-big", n), "マス"), s("text.mid", { x: RIGHT, y: by }, s("tspan.l-speed-big", all - n), "マス"));
        put(svg, out); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label", at ? `「${label(now[at])}」に替えると、前の${n}個は使い回せ、${all - n}個は計算し直す` : "1件目の計算を、9個のトークンぶん取っておいてある");
        if (!words.children.length) put(words, [...SWAP].map(([i, t]) => {
          const b = h("button.f-tk.l-speed-word", { type: "button", onclick: () => change(i) }, h("span"), s("svg", { viewBox: "0 0 11 15", "aria-hidden": "true" }, s("path", { d: "M2 5l3.500-3.500L9 5M2 10l3.500 3.500L9 10" })));
          b.style.left = (89 / W) * 100 + "%"; b.style.width = (108 / W) * 100 + "%"; b.style.top = ((tops[i] + heights[i] / 2) / H) * 100 + "%"; btns.set(i, b);
          return b;
        }));
        for (const [i, b] of btns) { const on = i === at; b.setAttribute("aria-pressed", String(on)); b.firstChild.textContent = label(now[i]); b.setAttribute("aria-label", on ? `${label(now[i])}（元は${label(FIRST[i])}）` : `「${label(FIRST[i])}」を「${SWAP.get(i)}」に替える`); }
      };
      const tellSwap = () => {
        const at = st.word, n = reuse(at), all = FIRST.length, w = h("i", SWAP.get(at));
        if (n === Math.max(...[...SWAP.keys()].map(reuse))) ctx.done("most");
        if (n === Math.min(...[...SWAP.keys()].map(reuse))) ctx.done("least");
        ctx.result(...(n >= 7 ? [w, "に替えると、前の", h("b", `${n}つ`), "を使い回し、計算は", h("b", `${all - n}つ`), "で済みます。"] : n <= 1 ? ["先頭の", w, "から後ろは、全部やり直し。使い回せるのは", h("b", `${n}つ`), "だけです。"] : [w, "から後ろは、前を見て計算するのでやり直し。使い回せるのは", h("b", `${n}つ`), "です。"]));
      };
      const change = async (at) => {
        const me = ++run, ok = () => me === run && ctx.at === 2 && !ctx.signal.aborted;
        if (st.word === at) { st.word = 0; swap(); return void ctx.result("元の文に戻しました。1件目と同じなら、全部使い回せます。"); }
        st.word = at; swap(0); tellSwap();
        await glide(450, (_, t) => swap(t), ok);
      };

      /* 予想の答え: 40トークンまで、両方のやり方で本当に書いて、時間を測る */
      const race = async (ok) => {
        reset();
        const done = await M.slowly(Array.from({ length: LONGER }, (_, i) => i + 1), (n) => { if (!ok()) return; write(true); if (n >= SHORT) pile(n, { ring: SHORT, foot: grow }); }, { signal: ctx.signal });
        if (!done || !ok()) return false;
        st.ms = { saved: grow.saved, again: grow.again };
        return true;
      };
      const long = () => { if (line.length !== P + LONGER) upTo(LONGER); pile(LONGER, { ring: SHORT, foot: st.ms }); };
      const tellGrow = (k) => ctx.result(...(k === 1 ? ["予想どおり約", h("b", "10倍"), "で、980マス。左は", h("b", "44マス"), "で済みました。"] : k === 0 ? ["約", h("b", "10倍"), "でした。長さは4倍でも、毎回やり直すので、もっと増えます。"] : ["約", h("b", "10倍"), "でした。40回やり直しても、文が短いうちは、計算も少ないからです。"]));

      const mini = () => { const c = s("svg.pen-svg", { role: "img" }); upTo(SHORT); pile(SHORT, { high: 120, to: c }); return c; };
      return {
        el,
        async to(i, { from } = {}) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          small.hidden = i !== 3; box.hidden = i === 3;
          if (i === 0) {
            upTo(8);
            if (from != null) return pile(8);
            pile(0); await M.sleep(250);
            for (let n = 1; n <= 8; n++) { if (!ok()) return; pile(n, { lit: 0.01 }); if (!(await glide(150, (_, t) => pile(n, { lit: Math.max(0.01, t) }), ok))) return; await M.sleep(M.calm() ? 0 : 40); }
          } else if (i === 1) {
            const k = ctx.guess("grow");
            if (k == null) { upTo(SHORT); pile(SHORT); } else if (st.ms) { long(); tellGrow(k); } else if (await race(ok)) { long(); tellGrow(k); }
          } else if (i === 2) { put(words); btns.clear(); swap(); if (st.word) tellSwap(); } else if (!small.children.length) put(small, mini());
        },
        async pick(key, k) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          if (await race(ok)) { long(); tellGrow(k); }
        },
      };
    },
  };

  /* ------------------------------------------------ 3節: ビットを減らすと、重みが粗い目盛りへ吸い寄せられる */

  const exams = []; // 別の12編 (重みは変わらないので、1回だけ作る): { read 読ませるトークン, best 元の重みでの1位, miss 3ビットで1位が入れかわった所 }
  const CHANGED = { 4: 3.6, 3: 8.8, 2: 85.6 }; // 12編758か所のうち、1位が入れかわった割合 (%)。同じ測り方で、前もって計算した値 (「分かる」の図だけに使う)

  const secRound = {
    id: "round", title: "数を丸めて、軽くする",
    figure: "上はビットの箱。真ん中は重み96個が、いちばん近い目盛りへ寄る様子。下は、その重みで豆LLMが書いた話",
    cards: [
      { kind: "see", say: "豆LLM（ページの中で動く、小さな本物のモデル）の重みを、粗い目盛りへ寄せます。" },
      { kind: "guess", say: "重み1個を4ビット（0か1の4桁）で表します。話は、どうなるでしょう。", key: "tale", options: ["同じ話", "違う話", "文が壊れる"] },
      { kind: "touch", say: "箱の端をつまんでビットを減らし、話が変わる所を見つけてください。", goals: [{ id: "shift", t: "話の中身が変わる所" }, { id: "broken", t: "文が壊れる所" }] },
      { kind: "guess", say: "3ビットの豆LLMに、別の12編を読ませます。1位の言葉が変わる所は何%でしょう。", key: "rate", options: ["約1%", "約9%", "約50%"] },
      { kind: "got", say: "重みを丸めると軽くなります。でも、<mark>自然に読めても、中身が変わる</mark>ことがあります。",
        sub: "重みを、ビットの少ない粗い数に丸めることを、[[quantization|量子化]]と呼びます。",
        big: { as: "partly", t: "4ビットのLlama 3.1 8Bは、難しい問題集の得点が、元の96%でした（2024年）。" },
        work: "軽いモデルに替えるときは、自分の仕事の例で、前の答えと比べます。" },
    ],
    more: { title: "大きなモデルの量子化", html: `<p>重みを1個16ビットで持つモデルを4ビットにすると、大きさは約4分の1になります。</p><p>指示学習をしたLlama 3.1を50万回以上評価した研究（2024年）では、重みだけを4ビットにしても、平均の得点は、元の96〜100%でした。小さいモデルほど、難しい問題集ほど、下がりました。どこまで丸めてよいかは、仕事ごとに確かめます。</p>` },
    async scene(ctx) {
      const model = await ctx.model("base"), tok = ctx.tok, st = (ctx.state.round ??= { bits: 4 }), { d } = model.cfg;
      const GIVEN = "雨の日、直子は", HEAD = [tok.bos, ...tok.encode(GIVEN)], made = new Map();
      /** その重みで、書き出しの続きを n トークン書く (いつも1位を選ぶ) */
      const writeWith = (m, n) => { const out = []; for (const { id } of m.generate(HEAD, { max: n, stop: tok.eos })) out.push(id); return out; };
      const long = writeWith(model, 60), stop = long.findIndex((id, i) => tok.vocab[id] === "。" && long.slice(0, i + 1).filter((x) => tok.vocab[x] === "。").length === 3);
      const org = long.slice(0, stop + 1); // はじめの3文
      const at = (b) => { if (!made.has(b)) { const m = model.quantized(b), ids = writeWith(m, org.length); made.set(b, { m, ids, kb: fmt.bytes(m.bytes), off: org.filter((x, i) => x !== ids[i]).length }); } return made.get(b); };

      /* 重み96個: 1層目のクエリの行列の、はじめの1行 */
      const ws = [...model.w.blocks[0].q.slice(0, d)], max = Math.max(...ws.map(Math.abs));
      const Y0 = 66, Y1 = 158;
      const snap = (b) => { const n = 2 ** (b - 1) - 1; return ws.map((w) => Math.round((w / max) * n) / n); };
      const svg = s("svg.pen-svg", { role: "img" }), kids = h("div"), fig = h("div.l-speed-fig", svg, kids), cap = h("div.cap"), text = h("p"), tale = h("div.l-speed-tale", cap, text), box = h("div", fig, tale), small = h("div.l-speed-fig", { hidden: true }), el = h("div", box, small);
      let run = 0, bits = 8, H = 186;

      const bitBox = (b) => [
        ...Array.from({ length: 8 }, (_, i) => s("rect", { class: "bit" + (i < b ? "" : " off"), x: 14 + i * 23, y: 6, width: 23, height: 26 })),
        s("text.end", { x: 334, y: 20 }, s("tspan.l-speed-big.ai", b), s("tspan.ai", "ビット")), s("text.num.end", { x: 334, y: 40 }, at(b).kb),
      ];
      /** 重みの点が、下の目盛りへ寄る。pos は下の点の場所 (-1〜1) */
      const fan = (b, pos, { x0 = 175, half = 152, y0 = Y0, y1 = Y1, done = true, r = 2 } = {}) => {
        const n = 2 ** (b - 1) - 1, x = (v) => (x0 + v * half).toFixed(1), out = [], heap = new Map();
        let q = ""; for (let i = -n; i <= n; i++) q += `M${x(i / n)} ${y1 - 1}v9`;
        out.push(s("path.tick", { class: n > 40 ? "fine" : "", d: q }), s("path", { d: `M${x(-1.03)} ${y1 - 1}H${x(1.03)}` }));
        out.push(s("path.wire", { d: ws.map((w, i) => `M${x(w / max)} ${y0}L${x(pos[i])} ${y1 - 3}`).join("") }));
        out.push(ws.map((w) => s("circle.dot", { cx: x(w / max), cy: y0, r })));
        if (done) { for (const p of pos) heap.set(p, (heap.get(p) || 0) + 1); for (const [p, k] of heap) out.push(s("circle.dot", { cx: x(p), cy: y1 - 3, r: (r * (0.75 + Math.sqrt(k) * 0.32)).toFixed(1) })); }
        return out;
      };
      const paint = (b, pos = snap(b), done = true) => {
        H = 186;
        put(svg, bitBox(b), s("text.dim", { x: 14, y: 56 }, "重み96個"), fan(b, pos, { done }), s("text.dim.end", { x: 334, y: 183 }, `目盛り${2 ** b - 1}本`));
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label", `重み1個を${b}ビットで表す。目盛りは${2 ** b - 1}本、モデルの大きさは${at(b).kb}`);
      };
      /** 話を、元の話の上からなぞって書く。upto 書いた数。違うトークンは朱 */
      const say = (b, upto) => {
        const now = upto > 0 ? at(b).ids : org, off = org.slice(0, upto).filter((x, i) => x !== now[i]).length, end = upto >= org.length;
        put(cap, h("span", upto > 0 ? `${b}ビットで書いた話` : "元の重みで書いた話"), upto > 0 && (off ? h("b", `違うトークン ${off}`) : end ? h("span", "元と同じ") : null));
        put(text, h("span.given", GIVEN), org.map((id, i) => h("span", { class: i >= upto ? (upto > 0 ? "wait" : "") : now[i] !== id ? "off" : "" }, tok.vocab[i < upto ? now[i] : id])));
      };
      const setGrip = (on) => { g.el.hidden = !on; g.set({ H, x: 14 + bits * 23, y: 19, min: 2, max: 8, now: bits, text: `${bits}ビット` }); };
      const g = grip(fig, { label: "重み1個のビット数", at: () => 14 + bits * 23, drag: (x) => move(Math.round((x - 14) / 23)), nudge: (k) => move(bits + k) });
      put(kids, g.el);

      const tell = () => {
        const { off, ids, kb } = at(bits), b = h("i", `${bits}ビット`), i = org.findIndex((x, i) => x !== ids[i]);
        if (off > org.length / 2) return ctx.result(b, `では目盛りが${2 ** bits - 1}本だけ。`, h("b", "文が壊れました"), "。");
        if (off) return ctx.result(b, `で、「${tok.vocab[org[i]]}」が`, h("b", `「${tok.vocab[ids[i]]}」`), "に。自然に読めても、別の話です。");
        ctx.result(b, "でも、", h("b", "同じ話"), "です。大きさは", h("b", kb.replace(" ", "\u00a0")), "になりました。");
      };
      /** めあては、話が書き直されてから済みにする。つまみが通りすぎただけでは数えない */
      const mark = () => { const { off } = at(bits); if (off) ctx.done(off > org.length / 2 ? "broken" : "shift"); };
      /** 目盛りを替えて、点を寄せ直し、話を書き直す */
      const change = async (b, ok, { write = true } = {}) => {
        const a = snap(bits), z = snap(b); bits = b; at(b);
        const half = write ? 0.4 : 1;
        paint(b, a, false);
        return glide(write ? 700 : 260, (_, t) => { const e = Math.min(1, t / half), k = 1 - (1 - e) ** 3; paint(b, a.map((x, i) => mix(x, z[i], k)), e >= 1); if (write) say(b, Math.max(1, Math.round(((t - half) / (1 - half)) * org.length))); }, ok);
      };
      const move = (b) => {
        b = Math.max(2, Math.min(8, b));
        if (b === bits || ctx.at !== 2) return;
        const me = ++run, ok = () => me === run && !ctx.signal.aborted;
        st.bits = b; change(b, ok).then((done) => { if (!done) return; mark(); ahead(ok); }); setGrip(true); tell();
      };

      /* 別の12編: 自然に読める原稿に、1位が入れかわった所だけ朱を入れる */
      const TOTAL = 12, ready = () => exams.length === TOTAL && exams.every((e) => e.miss);
      /** 原稿を描く。上から shown 編には、朱の印も入れる。印の割合を返す */
      const manu = (shown = 0) => {
        H = 286; const w = 3.4, Y = 94, out = [], seen = exams.slice(0, shown).filter((e) => e.miss);
        const line = (e, i, on) => e.best.map((_, k) => (on && !e.miss[k] ? "" : `M${(14 + k * w).toFixed(1)} ${Y + i * 14}h${(on ? w : w - 0.7).toFixed(1)}`)).join("");
        exams.forEach((e, i) => { out.push(s("path.words", { d: line(e, i) })); if (i < shown && e.miss) out.push(s("path.fault", { d: line(e, i, true) })); });
        const all = sum(exams.map((e) => e.best.length)), n = sum(seen.map((e) => e.miss.filter(Boolean).length));
        put(svg, bitBox(3), s("text.mid", { x: 14, y: 60 }, "別の12編"), out);
        if (seen.length) svg.append(s("rect.solid-shu", { x: 14, y: 269, width: 11, height: 12 }), s("text.mid", { x: 32, y: 281 }, "1位が変わった所"), s("text.mid.end", { x: 334, y: 281 }, s("tspan.l-speed-big", n), ` / ${all}`));
        // どの話でも変わる列は、3番目 (名前) と5番目 (場所) のトークン
        const same = [2, 4].filter((k) => seen.length === TOTAL && seen.every((e) => e.miss[k]));
        if (same.length === 2) svg.append(s("text.shu", { x: 14, y: 81 }, "名前と場所"), s("path.shu.thin", { d: same.map((k) => `M${(14 + (k + 0.5) * w).toFixed(1)} 84v5`).join("") }));
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label", seen.length ? `3ビットにすると、${all}か所のうち${n}か所で、1位のトークンが変わった。名前と場所は、どの話でも変わった` : "別の12編の話");
        return n / all;
      };
      /** 1編ずつ、書いてから、3ビットの1位と比べる。ok が偽になったらやめる。できた分は残るので、次は続きから */
      const exam = (ok, show) => M.slowly(Array.from({ length: TOTAL }, (_, i) => i), function* (i) {
        if (!ok()) return;
        if (!exams[i]) {
          const read = [tok.bos], best = [];
          for (const { id, logits } of model.generate([tok.bos], { max: 90, sampler: M.sampler({ rng: M.rng(100 + i) }), stop: tok.eos })) { if (!ok()) return; best.push(M.argmax(logits)); read.push(id); yield; }
          exams[i] = { read: read.slice(0, -1), best }; show?.();
        }
        if (!exams[i].miss) {
          const job = at(3).m.running(exams[i].read, { all: true }); let x;
          while (!(x = job.next()).done) { if (!ok()) return; yield; }
          exams[i].miss = x.value.all.map((z, k) => M.argmax(z) !== exams[i].best[k]); show?.();
        }
      }, { signal: ctx.signal });
      /** 手が止まっているあいだに、次の予想で使う12編を、先に計算しておく */
      const ahead = async (ok) => { await M.sleep(800); if (ok()) await exam(ok); };
      const grade = async (ok) => {
        const early = ready(); // 計算が済んでいれば、上から順に朱を入れて見せる。まだなら、できた所から
        if (!early) manu(TOTAL);
        if (!(await exam(ok, () => manu(TOTAL))) || !ok()) return false;
        return !early || glide(800, (_, t) => manu(Math.max(1, Math.round(t * TOTAL))), ok);
      };
      const tellRate = (k) => {
        const r = manu(TOTAL), p = h("b", fmt.pct(r));
        ctx.result(...(k === 1 ? ["予想どおり、", p, "です。名前や場所など、1位と2位の確率が近い所で変わります。"] : k === 0 ? [p, "でした。ほかの所は同じでも、名前や場所など、1位と2位の確率が近い所で変わります。"] : [p, "でした。1位がはっきりした所は、3ビットでもほとんど変わりません。"]));
      };
      const tellTale = (k) => ctx.result(...(k === 0 ? ["予想どおり、1字も違わない", h("b", "同じ話"), "です。大きさは、8ビットの約半分です。"] : k === 1 ? [h("b", "同じ話"), "でした。重みが少しずれても、1位のトークンは、どこも変わりませんでした。"] : ["壊れずに、", h("b", "同じ話"), "でした。目盛りが15本でも、大きい重みと小さい重みは分かれています。"]));

      /* 「分かる」の小さな図: 目盛りの粗さと、入れかわった割合 */
      const mini = () => M.sketch(W, 152, { label: "目盛りを粗くするほど、1位の変わる所が増える。4ビットで約4%、3ビットで約9%、2ビットで約86%" }, [4, 3, 2].map((b, i) => { const x = 62 + i * 113; return [s("text.mid.c", { x, y: 20 }, `${b}ビット`), fan(b, snap(b), { x0: x, half: 46, y0: 36, y1: 92, r: 1.6 }), s("text.mid.c", { x, y: 130 }, s("tspan.l-speed-big", Math.round(CHANGED[b])), "%")]; }), s("text.dim.c", { x: W / 2, y: 149 }, "1位が変わった割合"));

      return {
        el,
        async to(i, { from } = {}) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          g.drop(); small.hidden = i !== 4; box.hidden = i === 4; tale.hidden = i === 3; g.el.hidden = true;
          if (i === 0) {
            bits = 8; paint(8); say(8, 0);
            if (from != null) { bits = 4; return paint(4); }
            await M.sleep(M.calm() ? 0 : 500);
            for (const b of [7, 6, 5, 4]) if (!ok() || !(await change(b, ok, { write: false }))) return;
          } else if (i === 1) {
            const k = ctx.guess("tale"); bits = 4; paint(4);
            if (k == null) say(4, 0); else { say(4, org.length); tellTale(k); }
          } else if (i === 2) { bits = st.bits; paint(bits); say(bits, org.length); setGrip(true); if (bits !== 4) { tell(); mark(); } ahead(ok); }
          else if (i === 3) {
            bits = 3; const k = ctx.guess("rate");
            if (k != null && ready()) return tellRate(k);
            manu(k == null ? 0 : TOTAL);
            if (k == null) await exam(ok, () => manu()); else if (await grade(ok)) tellRate(k);
          } else if (!small.children.length) put(small, mini());
        },
        async pick(key, k) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          if (key === "tale") { if (await glide(900, (_, t) => say(4, Math.max(1, Math.round(t * org.length))), ok)) tellTale(k); } else if (await grade(ok)) tellRate(k);
        },
      };
    },
  };

  /* ------------------------------------------------ 4節: 24GBの棚に、重みと、人数分のKVキャッシュを並べる */

  /** Llama 3 8B の形: 重み80億個。KVキャッシュは、2 (KとV) × 32層 × KV用ヘッド8 × 次元128 × 2バイト (16ビット) = 1トークン131,072バイト */
  const GPU = 24, OTHER = 1, KV1 = (2 * 32 * 8 * 128 * 2) / 1e9, CROWD = 20, BITS = [16, 8, 4];
  const weigh = (bits) => (8 * bits) / 8, seat = (len) => KV1 * len, holds = (v) => Math.min(CROWD, Math.floor((GPU - OTHER - weigh(v.bits)) / seat(v.len)));

  const secFit = {
    id: "fit", title: "GPUのメモリに載せる", deep: true,
    figure: "幅24GBの棚に、モデルの重みと、1人ずつのKVキャッシュを並べる。載らない人は、棚の下で待つ",
    cards: [
      { kind: "see", say: "24GBの[[vram|GPUのメモリ]]です。重みなどを置いた残りに、1人ずつKVキャッシュを載せます。" },
      { kind: "guess", say: "重みを16ビットから4ビットに丸めます。6人だった棚に、何人載るでしょう。", key: "seats", options: ["6人のまま", "17人", "24人"] },
      { kind: "touch", say: "重みのビットと1人分の長さを変えて、20人全員を載せてください。", goals: [{ id: "all", t: "20人全員を載せる" }, { id: "keep", t: "16ビットのまま載せる" }] },
      { kind: "got", say: "載る人数は、<mark>重みなどを除いた残り÷1人分のKVキャッシュ</mark>です。",
        sub: "重みを丸めても、1人分は小さくなりません。会話が長いほど、1人分が大きくなります。",
        big: { as: "real", t: "使う道具や設定でも、載る人数が変わります。図は、Llama 3 8Bの形からの計算です。" },
        work: "自分で動かすなら、同時に使う人数と会話の長さを、先に決めます。" },
    ],
    more: { title: "計算のしかた", html: `<p>重みは「個数×ビット÷8」。80億個なら、16ビットで16GB、4ビットで4GBです。</p><p>KVキャッシュは「2×層×KV用ヘッド×1ヘッドの次元×バイト×トークン数」。Llama 3 8Bでは1トークン約131KB、8,192トークンで約1.1GBです。図では、ほかに使う分を1GBと置きました。</p><p>[[vllm|vLLM]]は、1人分を先に取り置かず、使う分だけ渡します。2023年の論文では、使われた割合が、前の方式の2〜4割に対して96%でした。</p>` },
    async scene(ctx) {
      const st = (ctx.state.fit ??= { bits: 16, len: 8192 }), FIRST = { bits: 16, len: 8192 }, GOOD = { bits: 4, len: 8192 };
      const svg = s("svg.pen-svg", { role: "img" }), kids = h("div"), box = h("div.l-speed-fig", svg, kids), small = h("div.l-speed-fig", { hidden: true }), el = h("div", box, small);
      const X0 = 15, G = 320 / GPU, TOP = 50, TALL = 114, OUT = 195, BAR = 286, H = 320, ONE = 36, frame = M.pen("speed-shelf").rect(X0 - 1, TOP, 322, TALL);
      let run = 0, v = FIRST, now = null;

      /** 棚と、待っている人の置き場所 */
      const place = (v) => {
        const w = weigh(v.bits) * G, bw = seat(v.len) * G, n = holds(v), from = X0 + w + OTHER * G;
        return { w, bw, n, at: Array.from({ length: CROWD }, (_, i) => (i < n ? { x: from + i * bw, y: TOP + 24, on: 1 } : { x: X0 + (i - n) * Math.min(bw + 3, 320 / Math.max(1, CROWD - n)), y: OUT + 18, on: 0 })) };
      };
      const man = (x, y, w, hh, on) => [s("rect.kv", { class: on ? "" : "out", x: x + (w > 7 ? 0.8 : 0.4), y, width: w > 7 ? w - 1.6 : w - 0.8, height: hh, "stroke-width": w > 7 ? 1.4 : 0.7 }), s("circle.head", { cx: x + w / 2, cy: y - 7, r: Math.min(5.2, Math.max(2.4, w / 2 - 0.8)) })];
      const paint = (p, v, { come = CROWD, len = v.len, chips = false } = {}) => {
        const n = Math.min(p.n, come), out = [s("rect.shelf", { x: X0, y: TOP, width: 320, height: TALL })];
        out.push(s("rect.hatch-shu", { x: X0, y: TOP + 8, width: p.w, height: TALL - 8 }), s("rect.rest", { x: X0 + p.w, y: TOP + 8, width: OTHER * G, height: TALL - 8 }));
        ["重み", `${fmt.num(p.w / G, 0)}GB`].forEach((x, i) => out.push(s("text.mid.c.halo", { x: X0 + p.w / 2, y: TOP + TALL / 2 + 4 + i * 20 }, x)));
        out.push(s("text.dim.c", { x: X0 + p.w + (OTHER * G) / 2, y: TOP + TALL + 19 }, "ほか1GB"));
        p.at.slice(0, come).forEach((a) => out.push(man(a.x, a.y, p.bw, a.on > 0.5 ? TALL - 24 : 40, a.on > 0.5)));
        out.push(M.stroke(frame, ""), s("text.dim.end", { x: 334, y: TOP + TALL + 19 }, "24GB"));
        if (come > n) out.push(s("text.mid.end", { x: 334, y: OUT + 44 }, "待つ人 ", s("tspan.l-speed-num", come - n)));
        // 1人分を大きく描いた帯。1マスが1,024トークン
        const y = BAR, k = len / 1024;
        out.push(s("rect.plan", { x: X0, y, width: 8 * ONE, height: 27 }), s("rect.kv", { x: X0, y, width: k * ONE, height: 27 }));
        let q = ""; for (let i = 1; i < k; i++) q += `M${X0 + i * ONE} ${y}v27`; if (q) out.push(s("path.lines", { d: q }));
        out.push(s("text.mid", { x: X0, y: y - 8 }, "1人分 ", s("tspan.l-speed-num", fmt.int(len)), "トークン"), s("text.mid.end", { x: 334, y: y - 8 }, s("tspan.l-speed-num", fmt.num(seat(len), 2)), "GB"));
        if (!chips) out.push(s("text.mid", { x: X0, y: 28 }, `Llama 3 8B ${v.bits}ビット`));
        out.push(s("text.mid.end", { x: 334, y: 29 }, "載る人 ", s("tspan.l-speed-big", n), `/${CROWD}`));
        put(svg, out); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        svg.setAttribute("aria-label", `重みは${v.bits}ビットで${weigh(v.bits)}GB。1人${fmt.int(len)}トークンで、${CROWD}人のうち${n}人が載る`);
        now = p;
      };
      const blend = (a, b, t) => ({ w: mix(a.w, b.w, t), bw: mix(a.bw, b.bw, t), n: t < 1 ? a.n : b.n, at: b.at.map((z, i) => ({ x: mix(a.at[i].x, z.x, t), y: mix(a.at[i].y, z.y, t), on: mix(a.at[i].on, z.on, t) })) });

      const g = grip(box, { label: "1人の会話の長さ", at: () => X0 + (v.len / 1024) * ONE, drag: (x) => change({ len: Math.round((x - X0) / ONE) * 1024 }), nudge: (d) => change({ len: v.len + d * 1024 }) });
      const c = chip("", () => change({ bits: BITS[(BITS.indexOf(v.bits) + 1) % 3] }), { swap: true });
      put(kids, c.el, g.el);
      const knobs = (on) => {
        g.el.hidden = c.el.hidden = !on;
        if (!on) return;
        g.set({ H, x: X0 + (v.len / 1024) * ONE, y: BAR + 13.5, min: 1024, max: 8192, now: v.len, text: `${fmt.int(v.len)}トークン` });
        c.text(`重み ${v.bits}ビット`); c.el.style.left = (X0 / W) * 100 + "%"; c.el.style.top = (3 / H) * 100 + "%";
      };
      const tell = () => {
        const n = holds(v), b = h("i", `${v.bits}ビット`), l = h("i", `${fmt.int(v.len)}トークン`);
        if (n >= CROWD) { ctx.done("all"); if (v.bits === 16) ctx.done("keep"); }
        ctx.result(...(n < CROWD ? [b, "、1人", l, "では", h("b", `${n}人`), `。あと${CROWD - n}人です。`] : v.bits === 16 ? [b, "のままでも、1人", l, "なら", h("b", "20人"), "載ります。"] : [b, "、1人", l, "で、", h("b", "20人"), "全員が載りました。"]));
      };
      const change = (to) => {
        if (ctx.at !== 2) return;
        const next = { ...v, ...to }; next.len = Math.max(1024, Math.min(8192, next.len));
        if (next.len === v.len && next.bits === v.bits) return;
        const me = ++run, ok = () => me === run && !ctx.signal.aborted, a = now, z = place(next);
        Object.assign(st, next); v = st; knobs(true); tell();
        glide(to.bits ? 600 : 240, (_, t) => { const e = 1 - (1 - t) ** 3; paint(blend(a, z, e), v, { chips: true }); }, ok);
      };
      const tellSeats = (k) => ctx.result(...(k === 1 ? ["予想どおり", h("b", "17人"), "。空いた12GBに、KVキャッシュが11人分入りました。"] : k === 0 ? [h("b", "17人"), "に増えました。重みが軽くなった12GBに、11人分が入ります。"] : [h("b", "17人"), "でした。重みは4分の1でも、1人分の大きさは変わりません。"]));

      /* 「分かる」の小さな図: 2つの棚 */
      const mini = () => M.sketch(W, 138, { label: "同じ24GBの棚。重みが16ビットなら6人、4ビットなら17人が載る" }, [[16, 24], [4, 86]].map(([bits, y]) => {
        const p = place({ bits, len: 8192 }), k = 250 / 320;
        return [s("text.mid", { x: 14, y: y + 20 }, `${bits}`), s("text", { x: 14, y: y + 35 }, "ビット"), s("rect.shelf", { x: 62, y, width: 250 * 0.86, height: 42 }), s("rect.hatch-shu", { x: 62, y, width: p.w * k * 0.86, height: 42 }), s("rect.rest", { x: 62 + p.w * k * 0.86, y, width: G * k * 0.86, height: 42 }), p.at.slice(0, p.n).map((a) => s("rect.kv", { x: 62 + (a.x - X0) * k * 0.86 + 0.6, y, width: p.bw * k * 0.86 - 1.2, height: 42 })), s("rect.cell", { x: 62, y, width: 250 * 0.86, height: 42 }), s("text.mid.end", { x: 334, y: y + 28 }, s("tspan.l-speed-big", p.n), "人")];
      }), s("text.c", { x: 62 + (16 * G * 250 * 0.86) / 640, y: 17 }, "重み"), s("text.c", { x: 62 + 250 * 0.86 * 0.86, y: 17 }, "KVキャッシュ"));

      return {
        el,
        async to(i, { from } = {}) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          g.drop(); small.hidden = i !== 3; box.hidden = i === 3; knobs(false);
          if (i === 0) {
            v = FIRST; const p = place(v);
            if (from != null) return paint(p, v);
            paint(p, v, { come: 0 }); await M.sleep(M.calm() ? 0 : 350);
            await glide(1100, (_, t) => paint(p, v, { come: Math.round(t * CROWD) }), ok);
          } else if (i === 1) { const k = ctx.guess("seats"); v = k == null ? FIRST : GOOD; paint(place(v), v); if (k != null) tellSeats(k); }
          else if (i === 2) { v = st; paint(place(v), v, { chips: true }); knobs(true); if (v.bits !== 16 || v.len !== 8192) tell(); }
          else if (!small.children.length) put(small, mini());
        },
        async pick(key, k) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted, a = place(FIRST), z = place(GOOD);
          if (await glide(1000, (e) => paint(blend(a, z, e), GOOD), ok)) { v = GOOD; paint(z, v); tellSeats(k); }
        },
      };
    },
  };

  /* ------------------------------------------------ 5節: 4つの席の時間割 */

  /** 12人への返事の長さ (トークン)。会話用の豆LLMに、前もって本当に書かせて数えた (温度0.8、乱数の種は1〜12) */
  const JOBS = [55, 4, 78, 4, 44, 56, 4, 85, 6, 75, 56, 80], SEATS = 4;
  /** 待っている人のうち、はじめの fast 人は、空いた席へすぐ座る。残りは、元の4人ずつの組と席のまま、前の人が全員終わってから座る */
  const timetable = (fast) => {
    const free = Array(SEATS).fill(0), list = []; let t = 0;
    JOBS.forEach((n, i) => {
      let seat = i % SEATS;
      if (i >= SEATS && i < SEATS + fast) { t = Math.min(...free); seat = free.indexOf(t); } else if (!seat || i === SEATS + fast) t = Math.max(...free);
      free[seat] = t + n; list.push({ seat, at: t, n });
    });
    const end = Math.max(...free);
    // 空いた席: ある人が終わってから、その席に次の人が座るまで (最後の人のあとは、全部終わるまで)
    const gaps = Array.from({ length: SEATS }, (_, s) => { const mine = list.filter((x) => x.seat === s).sort((a, b) => a.at - b.at); return mine.map((x, i) => ({ seat: s, at: x.at + x.n, to: mine[i + 1]?.at ?? end })).filter((g) => g.to > g.at); }).flat();
    return { list, end, gaps, wait: sum(list.map((x) => x.at)) / list.length };
  };
  const LAST = JOBS.length - SEATS; // 全員をすぐ座らせるまでの回数
  const gapPattern = (id = "l-speed-gap") => s("defs", s("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(40)" }, s("path", { d: "M1 0v6", style: "stroke: var(--pencil2); stroke-width: 1.1" })));

  const secSeats = {
    id: "seats", title: "席を空けず、待たせない", deep: true,
    figure: "4つの席の時間割。横は計算の回数。帯1本が1人への返事、斜線は空いた席",
    cards: [
      { kind: "see", say: "4人分を同時に書けるGPUです。4人ずつ進めると、早く済んだ席が空きます。" },
      { kind: "touch", say: "空いた席を押すと、待っている次の人が座ります。全部を早く終わらせてください。", goals: [{ id: "fill", t: "160回までに終える" }] },
      { kind: "guess", say: "4人ずつの進め方に戻しました。席をすぐ埋めても、8番の人で変わらないのは？", key: "keep", options: ["書き始め", "書く長さ", "書き終わり"] },
      { kind: "got", say: "終わった席に<mark>次の人をすぐ座らせる</mark>と、空き席も、待つ時間も減ります。",
        sub: "これが[[batching|連続バッチ処理]]です。[[vllm|vLLM]]などの道具が使っています。",
        big: { as: "same", t: "2022年の論文では、GPT-3で、同じ待ち時間のまま、別の道具の36.9倍の量を処理しました。" },
        work: "速さは、[[ttft|最初の1トークンまでの時間]]と、全員分の[[throughput|スループット]]に分けて測ります。" },
    ],
    more: { title: "待ち時間の測り方と、先読み", html: `<p>待つ時間は、最初のトークンまで（TTFT）と、そのあとの1トークンごとの間隔（TPOT）に分けて測ります。席の工夫で縮むのは、主にTTFTです。</p><p>TPOTを縮める工夫の1つが[[speculative|投機的デコード]]です。小さなモデルが数トークン先まで下書きし、大きなモデルがまとめて確かめます。選ばれる確率は変わりません。2022年の論文では、T5-XXLの翻訳と要約が2〜3倍速くなりました。</p>` },
    async scene(ctx) {
      const st = (ctx.state.seats ??= { fast: 0 }), svg = s("svg.pen-svg", { role: "img" }), kids = h("div"), box = h("div.l-speed-fig", svg, kids), small = h("div.l-speed-fig", { hidden: true }), el = h("div", box, small);
      const X0 = 40, TOP = 40, ROW = 50, TALL = 40, LONG = timetable(0).end, X = (t, x0 = X0, w = 294) => x0 + (t / LONG) * w, H = 310, ME = 7; // ME: 8番の人を例に見る
      const THIN = JOBS.flatMap((n, i) => (n < 20 ? i + 1 : [])).join("・"), tag = (n, unit) => [s("tspan.l-speed-no", n), unit]; // THIN: 帯が細くて、中に番号を書けない人
      let run = 0;

      /** 時間割を描く。from と t で、前の置き方から動く途中も描く。upto その回数まで進んだ所 / me 8番の人だけを目立たせる / rows その下に、8番の人の「まえ」と「いま」を並べる */
      const paint = (p, { from = p, t = 1, upto = Infinity, me = false, rows = false } = {}) => {
        const out = [gapPattern()], y = (i) => TOP + i * ROW, end = mix(from.end, p.end, t), faint = me ? "faint" : "";
        for (let i = 0; i < SEATS; i++) out.push(s("text", { x: 4, y: y(i) + TALL / 2 + 5 }, `席${i + 1}`), s("path.soft.thin", { d: `M${X0} ${y(i) + TALL + 4}H334` }));
        if (t >= 1) for (const g of p.gaps) if (g.at < upto) out.push(s("rect.idle", { class: faint, x: X(g.at), y: y(g.seat), width: Math.max(0.5, X(Math.min(g.to, upto)) - X(g.at)), height: TALL }));
        p.list.forEach((z, i) => {
          const a = from.list[i], at = mix(a.at, z.at, t), n = Math.min(z.n, upto - at), w = X(n) - X(0), big = me && i === ME;
          if (n <= 0) return;
          const yy = mix(y(a.seat), y(z.seat), t);
          out.push(s("rect.job", { class: big ? "me" : faint, x: X(at), y: yy, width: w, height: TALL, rx: 2 }));
          if (w > 34 && (big || !me)) out.push(s("text.who.mid", { class: big ? "me" : "", x: X(at) + w / 2, y: yy + TALL / 2 + 6 }, tag(i + 1, "番")));
        });
        const e = X(Math.min(end, upto)), foot = TOP + SEATS * ROW;
        if (me) out.push(s("text.mid", { x: X0, y: TOP - 14 }, `${ME + 1}番の人`));
        else if (upto >= p.end) out.push(s("path", { d: `M${e} ${TOP - 8}V${foot}` }), s("text.mid.end", { x: Math.max(e, 150), y: TOP - 14 }, "全部終わるまで ", s("tspan.l-speed-big", Math.round(end)), "回"));
        out.push(s("text.dim", { x: X0, y: foot + 16 }, "0"), s("text.dim.c", { x: 187, y: foot + 16 }, "計算の回数"), s("text.dim.end", { x: 334, y: foot + 16 }, LONG));
        if (rows) [["まえ", timetable(0)], ["いま", p]].forEach(([name, q], i) => { // 8番の人だけを取り出して、待ちと書く長さを上下に並べる
          const z = q.list[ME], y0 = foot + 27 + i * 34, c = y0 + 14, mid = (X(0) + X(z.at)) / 2 - 3;
          out.push(s("text", { x: 4, y: c + 5 }, name), s("path.edge", { d: `M${X(0)} ${c}H${mid - 19}M${mid + 19} ${c}H${X(z.at) - 4}M${X(z.at) - 10} ${c - 5}l6 5-6 5` }), s("text.c", { x: mid, y: c + 5 }, tag(z.at, "回")));
          out.push(s("rect.job.me", { x: X(z.at), y: y0, width: X(z.n) - X(0), height: 28, rx: 2 }), s("text.who.me", { x: X(z.at + z.n / 2), y: c + 5 }, tag(z.n, "回")));
        });
        if (!me && upto >= p.end) out.push(s("text.mid", { x: X0, y: foot + 45 }, "書き始めるまで 平均 ", s("tspan.l-speed-big", Math.round(mix(from.wait, p.wait, t))), "回"));
        out.push(s("text.dim.end", { x: 334, y: foot + 45 }, `${JOBS.length}人の例`), !me && s("text.dim.end", { x: 334, y: foot + 65 }, `細い帯は${THIN}番`));
        put(svg, out); svg.setAttribute("viewBox", `0 0 ${W} ${rows ? 332 : H}`);
        svg.setAttribute("aria-label", me ? `4つの席の時間割。${ME + 1}番の人は、${p.list[ME].at}回待ってから書き始め、書く長さは${p.list[ME].n}回` : `4つの席で12人に答える時間割。全部終わるまで${p.end}回、書き始めるまで平均${Math.round(p.wait)}回`);
      };
      const btn = h("button.f-tk.l-speed-gapbtn", { type: "button", onclick: () => sit() });
      put(kids, btn);
      /** 次に埋められる、いちばん早い空き席に、押せる枠を重ねる */
      const spot = (on) => {
        const p = timetable(st.fast), who = SEATS + st.fast; btn.hidden = !on || st.fast >= LAST;
        if (btn.hidden) return;
        const g = p.gaps.slice().sort((a, b) => a.at - b.at || a.seat - b.seat)[0], wide = X(g.to) - X(g.at);
        btn.style.left = ((X(g.at) + wide / 2) / W) * 100 + "%"; btn.style.top = ((TOP + g.seat * ROW + TALL / 2) / H) * 100 + "%"; btn.style.width = (wide / W) * 100 + "%"; btn.style.height = ((TALL + 6) / H) * 100 + "%";
        btn.textContent = `${who + 1}番`; btn.setAttribute("aria-label", `席${g.seat + 1}の空きに、${who + 1}番の人を座らせる`);
      };
      let rest = null; // 2人座らせると出る、残りをまとめて進めるボタン
      const auto = () => ctx.tools((rest = st.fast >= 2 && st.fast < LAST && F.push("残りも、空いたらすぐ座らせる", () => sit(true), { quiet: true, icon: "play" })));
      const tell = () => {
        const p = timetable(st.fast), a = timetable(0);
        if (p.end <= 160) { ctx.done("fill"); return ctx.result("空いたらすぐ座らせると、", h("b", `${p.end}回`), `で終わりました。はじめは${a.end}回です。`); }
        ctx.result(h("i", `${SEATS + st.fast}番`), "の人の待ちが、", h("b", `${a.list[SEATS + st.fast - 1].at}回`), "から", h("b", `${p.list[SEATS + st.fast - 1].at}回`), "に減りました。");
      };
      const sit = async (all = false) => {
        if (ctx.at !== 1 || st.fast >= LAST) return;
        const me = ++run, ok = () => me === run && !ctx.signal.aborted, held = [btn, rest].includes(document.activeElement);
        do {
          const from = timetable(st.fast); st.fast++; const p = timetable(st.fast);
          if (all) btn.hidden = true; else { spot(true); auto(); } // 押した枠は隠さずに次の空きへ移す (キーボードの選択が残る)
          tell();
          if (!(await glide(all ? 220 : 380, (e, t) => paint(p, { from, t: t >= 1 ? 1 : e }), ok))) return;
        } while (all && st.fast < LAST);
        spot(true); auto();
        if (held && st.fast >= LAST) document.querySelector(".deck-go:not(.back)")?.focus({ preventScroll: true }); // 押した物が消えたので、次へ移す
      };
      const tellKeep = (k) => {
        const a = timetable(0).list[ME], z = timetable(LAST).list[ME], n = h("b", `${z.n}回`);
        ctx.result(...(k === 1 ? ["予想どおり、書く長さは", n, `のまま。待ちが${a.at}回から${z.at}回に減りました。`] : k === 0 ? [`待ちが${a.at}回から${z.at}回に減り、早く書き始めました。書く長さは`, n, "のままです。"] : ["待ちが減った分、書き終わりも早まりました。書く長さは", n, "のままです。"]));
      };

      /* 「分かる」の小さな図: まとめて待つ時間割と、すぐ座らせる時間割 */
      const mini = () => M.sketch(W, 150, { label: "4人ずつまとめると243回、空いた席にすぐ座らせると158回で終わる" }, gapPattern("l-speed-gap2"), [[0, 6, "4人ずつ"], [LAST, 82, "すぐ座る"]].map(([fast, y0, name]) => {
        const p = timetable(fast), x = (t) => X(t, 14, 236), r = 15;
        return [p.gaps.map((g) => s("rect.idle.two", { x: x(g.at), y: y0 + g.seat * r, width: x(g.to) - x(g.at), height: r - 3 })), p.list.map((z) => s("rect.job", { x: x(z.at), y: y0 + z.seat * r, width: x(z.n) - x(0), height: r - 3 })), s("text.mid.end", { x: 334, y: y0 + 24 }, name), s("text.mid.end", { x: 334, y: y0 + 48 }, s("tspan.l-speed-big", p.end), "回")];
      }));

      return {
        el,
        async to(i, { from } = {}) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted, first = timetable(0);
          small.hidden = i !== 3; box.hidden = i === 3; btn.hidden = true;
          if (i === 0) { if (from != null) return paint(first); await glide(1400, (_, t) => paint(first, { upto: t < 1 ? t * first.end : Infinity }), ok); }
          else if (i === 1) { paint(timetable(st.fast)); spot(true); auto(); if (st.fast) tell(); }
          else if (i === 2) { // 予想する前は、4人ずつの時間割に戻して見せる
            const k = ctx.guess("keep"), now = timetable(st.fast);
            if (k != null) { paint(timetable(LAST), { me: true, rows: true }); tellKeep(k); } else if (from !== 1 || !st.fast) paint(first, { me: true }); else await glide(700, (e, t) => paint(first, { from: now, t: t >= 1 ? 1 : e, me: true }), ok);
          }
          else if (!small.children.length) put(small, mini());
        },
        async pick(key, k) {
          const me = ++run, ok = () => me === run && !ctx.signal.aborted;
          if (await glide(900, (e, t) => paint(timetable(LAST), { from: timetable(0), t: t >= 1 ? 1 : e, me: true }), ok)) { paint(timetable(LAST), { me: true, rows: true }); tellKeep(k); }
        },
      };
    },
  };

  /* ------------------------------------------------ 確認テスト */

  const sheet = (hh, ...kids) => h("div.l-speed-fig.l-speed-quiz", s("svg.pen-svg", { viewBox: `0 0 306 ${hh}`, "aria-hidden": "true" }, kids));
  /** 広さが料金の帯。横 cols マス (1マス250トークン)、縦 rows マス */
  const slab = (cols, rows, cls, { x = 2, y = 2, u = 12 } = {}) => {
    let d = ""; for (let i = 1; i < cols; i++) d += `M${x + i * u} ${y}v${rows * u}`; for (let i = 1; i < rows; i++) d += `M${x} ${y + i * u}h${cols * u}`;
    return [s("rect", { class: cls, x, y, width: cols * u, height: rows * u }), s("path.lines", { d })];
  };
  /** 送る文の並び。毎回同じ所は斜線、変わる質問はべた塗り */
  const queue = (...names) => () => {
    const wide = { 指示: 62, 資料: 170, 質問: 62 }; let x = 2;
    return sheet(38, names.map((n) => { const ask = n === "質問", w = wide[n], at = x; x += w + 4; return [s("rect", { class: ask ? "solid-ai" : "hatch-ai", x: at, y: 2, width: w, height: 34 }), s("text.mid.c", { class: ask ? "onai" : "halo", x: at + w / 2, y: 25 }, n)]; }));
  };

  const QUIZ = [
    { id: "area", type: "tap", layout: "col", q: "広さが料金です。長さを半分にすると、料金がいちばん下がるのは、どれですか。", parts: [
      { name: "読む資料（24マス）", cap: "読む資料 6,000トークン", fig: () => sheet(16, slab(24, 1, "hatch-ai")), why: "いちばん長いのですが、1トークンの値段が安い分です。半分にして減るのは12マスです。" },
      { name: "考える分（20マス）", cap: "考える分 1,000トークン", fig: () => sheet(64, slab(4, 5, "hatch-shu")), why: "値段は高くても、短い分です。半分にして減るのは10マスです。" },
      { name: "画面に出る答え（40マス）", cap: "画面に出る答え 2,000トークン", ok: true, fig: () => sheet(64, slab(8, 5, "solid-shu")), why: "いちばん広いので、半分にすると20マス減ります。書く時間も短くなります。" },
    ] },
    { id: "order", type: "tap", layout: "col", q: "毎回変わるのは質問だけです。プロンプトキャッシュがいちばん効く順番はどれですか。", parts: [
      { name: "質問、指示、資料の順", fig: queue("質問", "指示", "資料"), why: "先頭の質問が毎回変わるので、その後ろは全部、計算し直しになります。" },
      { name: "指示、資料、質問の順", ok: true, fig: queue("指示", "資料", "質問"), why: "先頭から資料の終わりまでが毎回同じなので、指示と資料の両方を使い回せます。" },
      { name: "指示、質問、資料の順", fig: queue("指示", "質問", "資料"), why: "使い回せるのは指示だけです。質問が変わると、その後ろの資料は計算し直しになります。" },
    ] },
    { id: "total", type: "number", q: "入力は、1,000トークンで1円です。この1件は、合わせていくらですか。", answer: 9, unit: "円",
      fig: () => sheet(112, s("text.mid", { x: 2, y: 15 }, "入力 4,000トークン"), slab(16, 1, "hatch-ai", { x: 2, y: 22, u: 14 }), s("text.mid", { x: 72, y: 66 }, "出力 1,000トークン"), slab(4, 5, "hatch-shu", { x: 2, y: 46, u: 13 }), s("path.thin", { d: "M58 46h7M61.500 46v65M58 111h7" }), s("text.mid", { x: 72, y: 90 }, "1トークンの値段は5倍")),
      why: "入力が4円、出力が5円で、合わせて9円です。長さは4分の1でも、出力のほうが高くなります。" },
    { id: "compare", q: "量子化した軽いモデルに替えたら、1問目の答えは自然な文でした。次に、どうしますか。", options: [
      { t: "自分の仕事の例で、前の答えと比べる", ok: true, why: "自然に読めても、中身が変わっていることがあります。前の答えと並べると、違いが分かります。" },
      { t: "そのまま仕事で使い、困ったときに戻す", why: "文の自然さと、中身の正しさは別です。困ってから気づくと、それまでの答えも見直すことになります。" },
      { t: "もう何問か読み、どれも自然な文なら使う", why: "豆LLMの3ビットの話も、自然に読めて、中身が変わっていました。前の答えと並べないと、気づけません。" },
      { t: "元のモデルに戻し、軽いモデルは使わない", why: "豆LLMの4ビットの話は、元と同じでした。困るほど悪くなるかは、比べて初めて分かります。" },
    ] },
  ];

  const EXPLAIN = {
    prompt: "同僚に「AIのAPIの料金を下げたい。どこから手を付ければいい？」と聞かれました。2〜3文で説明してください。",
    points: ["料金を、読む分・考えた分・画面に出る答えに分けて見積もる", "考えた分と答えは、1トークンの値段が高く、書く時間もかかる", "同じ指示や資料は先頭に置いて使い回す。軽いモデルに替えるなら、自分の例で比べる"],
    model: "料金は、読む分、考えた分、画面に出る答えに分けて見積もり、いちばん大きい所から減らします。考えた分と答えは、Claudeでは1トークンの値段が読む分の5倍で、1トークンずつ書くので時間もかかります。毎回同じ指示や資料は先頭に置いて使い回し、軽いモデルに替えるときは、自分の仕事の例で前の答えと比べます。",
  };

  const SOURCES = [
    { t: "Anthropic, 料金表（入力・出力・キャッシュ・バッチの料金。2026年12月に確認）", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
    { t: "Anthropic, 考えた分の料金（画面に出なくても、出力として数えること）", u: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing" },
    { t: "Anthropic, Prompt caching（先頭から同じ部分の使い回しと、使える時間）", u: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching" },
    { t: "Anthropic, Batch processing（急がない依頼をまとめて半額にする方法）", u: "https://platform.claude.com/docs/en/build-with-claude/batch-processing" },
    { t: "Anthropic, 費用と賢さのつり合い（減らす順番の考え方）", u: "https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence" },
    { t: "Kwon ほか（2023）, PagedAttention と vLLM（KVキャッシュの大きさと、メモリの使い方）", u: "https://arxiv.org/abs/2309.06180" },
    { t: "Llama Team（2024）, The Llama 3 Herd of Models（重みの数と、ヘッドの形）", u: "https://arxiv.org/abs/2407.21783" },
    { t: "Kurtic ほか（2024）, 量子化したLlama 3.1の評価（50万回以上の比較）", u: "https://arxiv.org/abs/2411.02355" },
    { t: "Yu ほか（2022）, Orca（1トークンごとに席を入れかえる連続バッチ処理）", u: "https://www.usenix.org/conference/osdi22/presentation/yu" },
    { t: "Leviathan ほか（2022）, 投機的デコード（小さなモデルの下書きを確かめる方法）", u: "https://arxiv.org/abs/2211.17192" },
    { t: "vLLM の公式文書（TTFTとTPOTの測り方）", u: "https://docs.vllm.ai/en/latest/benchmarking/cli/" },
  ];

  M.lesson("speed", {
    keywords: ["推論", "KVキャッシュ", "量子化"],
    goals: ["1件の費用と待つ時間を、読む分と書く分に分けて見積もれる", "同じ計算を使い回す仕組みと、効く条件を説明できる", "数を丸めたモデルの良し悪しを、自分の例で確かめられる"],
    tomorrow: ["見積もりは、読む分・考える分・答えの3つに分ける。", "変わらない指示や資料は先に、毎回変わる質問は後に置く。", "急がない大量の仕事は、まとめて頼む（バッチ）。"],
    steps: [secBill, secCache, secRound, secFit, secSeats],
    quiz: QUIZ,
    explain: EXPLAIN,
    sources: SOURCES,
  });
})((globalThis.Mame ??= {}));
