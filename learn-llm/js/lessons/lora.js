/* lora ファインチューニング
   通しの印は、朱の格子じま = 元の重みに足す「差分」。行と列のしまでできた、本物の差分の値をそのまま描く。
   鉛筆の網目 = 元の重み、朱 = モデルが返すもの、藍 = 学ぶ人が動かすもの。
     1節 差分の四角を引いて重ねる網目と、行の終わりだけが染まる話の紙
     → 2節 (発展) 2本の帯から組み上がる表。小さな表を自分で作り、本物の差分の帯を細くする
     → 3節 村の12軒の看板と、48の窓の明かり。その場で差分だけを学習させる
     → 4節 十字に切った4つの部屋。上へ行くと資料、右へ行くと差分
   図に出る数と文は、どれもその場で計算した値。元の重みは、どの節でも1つも書きかえない。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;
  const cx = (...a) => a.filter(Boolean).join(" ") || null;

  /** 0から1までを、ms かけて渡す。動きを減らす設定では、すぐ1にする。ok() が偽になったら止めて、偽を返す */
  const glide = (ms, draw, ok) => new Promise((done) => {
    if (!ok()) return done(false);
    if (M.calm() || !ms) { draw(1); return done(true); }
    const t0 = performance.now(), tick = () => {
      if (!ok()) return done(false);
      const t = Math.min(1, (performance.now() - t0) / ms);
      draw(t);
      if (t < 1) requestAnimationFrame(tick); else done(true);
    };
    requestAnimationFrame(tick);
  });

  /** 図に重ねる、見えないつまみ。box のどこを押しても、横になぞっても動く (fig.drag)。キーボードでは矢印キーで動く。
      a と b は、いちばん小さい値と大きい値の、横の位置 (box の幅を1とした所)。on(偽) で、触れなくする */
  const rail = (box, { label, min, max, step, value, a, b, say, onInput }) => {
    const input = h("input.l-lora-rail", { type: "range", min, max, step, value, "aria-label": label });
    const set = (v) => { input.value = v; input.setAttribute("aria-valuetext", say(+input.value)); };
    const tell = () => { set(+input.value); onInput(+input.value); };
    const move = (e) => {
      const r = box.getBoundingClientRect(), t = ((e.clientX - r.left) / r.width - a) / (b - a), v = min + Math.round((Math.max(0, Math.min(1, t)) * (max - min)) / step) * step;
      if (Math.abs(v - +input.value) > step / 2) { input.value = v; tell(); }
    };
    input.addEventListener("input", tell);
    const drag = M.fig.drag(box, move, { can: (e) => !input.disabled && !(e.type === "pointerdown" && e.target.closest("button")), start: () => input.focus({ preventScroll: true }) });
    box.append(input);
    set(value);
    return { input, set, on(v) { input.disabled = !v; input.hidden = !v; box.classList.toggle("l-lora-live", v); if (!v) drag.stop(); } };
  };
  /** 続けて動かしているあいだは待ち、止まってから1度だけ呼ぶ (通り過ぎただけで、めあてが済まないようにする) */
  const rest = (ctx, fn, ms = 380) => { let t; const go = (...x) => { clearTimeout(t); t = setTimeout(() => { if (!ctx.signal.aborted) fn(...x); }, ms); }; go.stop = () => clearTimeout(t); return go; };

  /* ------------------------------------------------ 差分の値と、その絵 */

  const MATS = ["q", "k", "v", "o", "up", "down"];
  /** 差分の1枚を、元の表と同じ大きさに組み立てる (左の帯 a × 上の帯 b) */
  const delta = ({ r, blocks }, l, name) => {
    const { a, b } = blocks[l][name], n = a.length / r, m = b.length / r, out = new Float32Array(n * m);
    for (let i = 0; i < n; i++) for (let c = 0; c < r; c++) for (let j = 0; j < m; j++) out[i * m + j] += a[i * r + c] * b[c * m + j];
    return { n, m, v: out };
  };
  const count = (lora) => lora.blocks.flatMap((b) => Object.values(b)).reduce((t, x) => t + x.a.length + x.b.length, 0);
  /** 表の値を、濃さ5段の小さな四角で描く。色は、親の fill で決まる。at(行, 列) は 0〜1 の濃さ。fill は、1マスのうち塗る幅の割合 */
  const mesh = (rows, cols, size, at, x0 = 0, y0 = 0, fill = 0.84) => {
    const step = Array.from({ length: 5 }, () => []), w = +(size * fill).toFixed(2);
    x0 += (0.84 * size - w) / 2; y0 += (0.84 * size - w) / 2;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const k = Math.min(5, Math.round(at(i, j) * 5));
      if (k > 0) step[k - 1].push(`M${+(x0 + j * size).toFixed(2)} ${+(y0 + i * size).toFixed(2)}h${w}v${w}h-${w}z`);
    }
    return step.map((d, k) => d.length > 0 && s("path", { class: "cells", d: d.join(""), opacity: (k + 1) / 5 }));
  };

  /* ================================================================ 1節 元の重みに、差分を重ねる */

  const WHO = "太郎", WHERE = "川", LINES = 8, TOP = 15; // 強さは0.1刻み。番号 k は、強さの10倍 (0〜15)
  const ENDS = ["でござる", "ました", "ません", "でした", "です"];
  /** 1文を、中身と語尾に分ける */
  const cut = (t) => { const e = ENDS.find((x) => t.endsWith(x)) || ""; return { body: t.slice(0, t.length - e.length), end: e + "。", on: e === "でござる" }; };
  const tales = new Map(), exams = new Map(); // 強さごとの、話 (8文) と、64問の答え。同じ計算は2度しない
  const adapted = (sft, lora, k) => (k ? sft.withLora(lora, k / 10) : sft);
  /** 強さ k で、太郎が川へ行く話を書かせる。はじめの8文で止める */
  const writing = (sft, lora) => function* (k) {
    if (tales.has(k)) return;
    const { tok, village: V } = M, out = [];
    let dots = 0;
    for (const { id } of adapted(sft, lora, k).generate([tok.bos, ...tok.encode(V.prompt(V.story(WHO, WHERE)))], { max: 110, stop: tok.eos })) {
      if (id === tok.eos) break;
      out.push(id);
      if (tok.vocab[id].includes("。") && ++dots === LINES) break;
      yield;
    }
    tales.set(k, tok.decode(out).split("。").filter(Boolean).slice(0, LINES).map(cut));
  };
  const ASK = { job: "の仕事", food: "の好きな食べ物", pet: "の動物", home: "の家" };
  /** 答案の紙に出す問い。残りの57問も、同じように解かせて数える */
  const SHOWN = [["太郎", "job"], ["直子", "food"], ["次郎", "home"], ["美咲", "pet"], ["千代", "job"], ["正男", "job"], ["一郎", "food"]];
  const everyone = () => M.data.world.names.flatMap((n) => M.village.attrs.map((a) => [n, a])).sort((x, y) => (SHOWN.some((z) => z + "" === y + "") ? 1 : 0) - (SHOWN.some((z) => z + "" === x + "") ? 1 : 0));
  /** 強さ k で、64問を1問ずつ解かせる */
  const solving = (sft, lora, k) => {
    const V = M.village, facts = M.data.world.facts, m = adapted(sft, lora, k);
    if (!exams.has(k)) exams.set(k, new Map());
    const got = exams.get(k);
    return ([n, a]) => {
      if (got.has(n + a)) return;
      const t = V.reply(m, V.prompt(V.question(n, a)), { max: 10 });
      got.set(n + a, { ...cut(t.replace(/。$/, "")), ok: t.startsWith(facts[n][a]) });
    };
  };

  const NET = { x: 1, y: 21, w: 349, h: 52 }, SIDE = 34, X0 = 40, X1 = 310;
  const xOf = (k) => X0 + (k / TOP) * (X1 - X0);
  /** 元の重み (鉛筆) と、その上に重なる差分 (朱) の、同じ場所の値 */
  const nets = (sft, lora, rows, cols, size, x, y) => {
    const { m, v } = delta(lora, 2, "o"), w = sft.w.blocks[2].o, top = (a) => { let t = 0; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) t = Math.max(t, Math.abs(a[i * m + j])); return t || 1; }, tw = top(w), tv = top(v);
    return {
      base: s("g", { class: "l-lora-base" }, mesh(rows, cols, size, (i, j) => Math.min(0.6, Math.abs(w[i * m + j]) / tw * 1.1), x, y)),
      film: s("g", { class: "l-lora-film" }, mesh(rows, cols, size, (i, j) => Math.min(1, Math.sqrt(Math.abs(v[i * m + j]) / tv) * 1.2), x, y, 0.62)),
    };
  };
  const lock = (x, y) => s("g", { class: "l-lora-lock", transform: `translate(${x} ${y})` }, s("rect", { x: 0, y: 6, width: 13, height: 10, rx: 2 }), s("path", { d: "M3 6V4a3.5 3.5 0 0 1 7 0v2" }));

  const toneScene = async (ctx) => {
    const st = ctx.state, [sft, lora] = await Promise.all([ctx.model("sft"), ctx.model("samurai")]);
    const write = writing(sft, lora);
    if (!(await M.slowly([0], write, { signal: ctx.signal }))) return { el: h("div"), to() {}, pick() {} };

    /* 上: 重みの網目と、差分の四角 */
    const { base, film } = nets(sft, lora, 13, 86, 4, NET.x + 2.5, NET.y + 0.8);
    const box = s("rect", { class: "l-lora-chip", x: -SIDE / 2, y: 0, width: SIDE, height: SIDE, rx: 4 }), knob = s("text", { y: 17, "text-anchor": "middle" });
    const tab = s("g", { class: "l-lora-tab", transform: `translate(0 ${SIDE + 2})` }, s("path", { class: "tri", d: "M-43 12l7 -6v12zM43 12l-7 -6v12z" }), s("rect", { x: -34, y: 0, width: 68, height: 23, rx: 6 }), knob);
    const chip = s("g", box, nets(sft, lora, 7, 7, 4.3, -SIDE / 2 + 2.2, 2.2).film, tab), name = s("text", { class: "shu tick", y: 101 }, `差分 約${Math.round(count(lora) / 1e4)}万個`);
    const P = M.pen("lora-lane"), lane = s("g", M.stroke(P.line(X0, 128, X1, 128, 0.6), "soft thin"), [0, 5, 10, 15].map((k) => M.stroke(P.line(xOf(k), 122, xOf(k), 134, 0.5), "soft thin")), name, chip);
    const all = Object.values(M.flatWeights(sft.w)).reduce((t, a) => t + a.length, 0);
    const svg = M.sketch(351, 138, { label: "元の重みの網目と、上に重ねる差分" }, s("text", { class: "tick soft", x: 0, y: 14 }, `元の重み 約${Math.round(all / 1e4)}万個`), lock(146, 0), base, film, M.stroke(M.pen("lora-net").rect(NET.x, NET.y, NET.w, NET.h, 0.7)), lane);
    const upper = h("div.l-lora-net", svg);

    /* 下: 紙。話か、答案 */
    const rows = Array.from({ length: LINES }, () => { const mark = h("i"), lead = h("em"), body = h("span"), end = h("b"); return { el: h("p.l-lora-row", mark, lead, body, end), mark, lead, body, end }; }), total = h("p.l-lora-total"), paper = h("div.l-lora-paper", { role: "group" }, rows.map((r) => r.el), total);
    const fill = (list) => rows.forEach((r, i) => {
      const x = list[i];
      r.el.hidden = !x;
      if (!x) return;
      put(r.mark, x.ok != null && M.maru(x.ok)); r.lead.textContent = x.lead || ""; r.body.textContent = x.body; r.end.textContent = x.end;
      r.el.className = cx("l-lora-row", x.on && "on", x.odd && "odd", (x.body + x.end).length > 20 && "long");
    });
    const main = F.scene("lora-tone", upper, paper), sum = h("div.l-lora-fig"), el = h("div", main, sum);

    /** 強さ k の話を、元の話と比べる。same は、元の話と中身が同じ行の数 */
    const read = (k) => { const list = tales.get(k), same = list.map((x, i) => [0, 10].some((q) => tales.get(q)?.[i]?.body === x.body)); return { list: list.map((x, i) => ({ ...x, odd: !same[i] })), n: list.length, on: list.filter((x) => x.on).length, same: same.filter(Boolean).length }; };
    /** 網目と四角だけを、強さ x (10倍の数。半端でもよい) の形にする */
    const place = (x) => {
      chip.setAttribute("transform", `translate(${xOf(x).toFixed(1)} 77)`); film.setAttribute("opacity", (x / TOP).toFixed(3));
      const right = x < 9; name.setAttribute("x", xOf(x) + (right ? 25 : -25)); name.setAttribute("text-anchor", right ? "start" : "end");
      const k = Math.round(x); knob.textContent = k ? `強さ${(k / 10).toFixed(1)}` : "外した"; chip.classList.toggle("off", !k);
    };
    const story = (x) => { place(x); const k = Math.round(x); if (tales.has(k)) { fill(read(k).list); total.hidden = true; paper.setAttribute("aria-label", "豆LLMが書いた話"); } return tales.has(k); };
    const exam = (k, upto = 64) => {
      const got = exams.get(k) || new Map(), list = everyone().slice(0, upto).filter(([n, a]) => got.has(n + a));
      fill(SHOWN.map(([n, a]) => { const x = got.get(n + a) && upto > 0 ? got.get(n + a) : null; return { lead: n + ASK[a], body: x ? x.body : "", end: x ? x.end : "", on: x?.on, ok: x?.ok }; }));
      const right = list.filter(([n, a]) => got.get(n + a).ok).length, was = [...(exams.get(0)?.values() || [])].filter((x) => x.ok).length;
      total.hidden = false; paper.setAttribute("aria-label", "村の問題の答案");
      put(total, h("span.what", "64問の正解"), h("span", "差分なし ", h("b.was", String(k ? was : right))), k > 0 && h("span", "あり ", h("b", String(right))));
      return right;
    };

    let turn = 0;
    const live = (me) => () => me === turn && !ctx.signal.aborted;
    const tellStory = (k) => {
      const { n, on, same } = read(k), v = h("i", `強さ${(k / 10).toFixed(1)}`);
      if (!k) return ctx.result("差分を外すと、元の話に戻ります。元の重みは変わっていません。");
      if (!on) return ctx.result(v, "では、まだ何も変わりません。");
      if (on < n) return ctx.result(v, "で、", h("b", `${n}文のうち${on}文`), "だけが「ござる」。口調が混ざります。");
      if (same <= n / 2) return ctx.result(v, "では足しすぎです。", h("b", `${n - same}文`), "が、元の話と違ってしまいました。");
      if (same < n && k > 10) return ctx.result(v, "で、話の終わりが崩れ始めました。もう少し足すと、どうなりますか。");
      ctx.result(v, "で、", h("b", `${n}文とも「ござる」`), `。話のすじは、元の話と${same === n ? "同じ" : "ほとんど同じ"}です。`);
    };
    const settle = rest(ctx, (k) => {
      if (ctx.at !== 2) return;
      const { n, on, same } = read(k);
      if (on && on < n) ctx.done("mix");
      if (on === n && same <= n / 2) ctx.done("break");
      tellStory(k);
    });
    /** 学ぶ人が引いた強さにする。まだ計算していない強さなら、その場で書かせる */
    const go = async (k) => {
      const me = ++turn;
      st.k = k; settle.stop();
      if (!story(k)) { if (!(await M.slowly([k], write, { signal: ctx.signal })) || me !== turn) return; story(k); }
      settle(k);
    };
    const pull = rail(upper, { label: "差分を足す強さ", min: 0, max: TOP / 10, step: 0.1, value: 0, a: X0 / 351, b: X1 / 351, say: (v) => (v < 0.05 ? "外した" : `強さ${v.toFixed(1)}`), onInput: (v) => go(Math.round(v * 10)) });
    // 待っているあいだに、ほかの強さと答案も計算しておく
    (async () => {
      for (const [list, fn] of [[[10, 7, 14, 15, 13, 8], write], [everyone(), solving(sft, lora, 0)], [everyone(), solving(sft, lora, 10)], [[9, 6, 12, 11, 5, 4, 3, 2, 1], write]]) if (!(await M.slowly(list, fn, { signal: ctx.signal }))) return;
      if (ctx.at === 4) summary();
    })();

    const said = {
      change: () => {
        const g = ctx.guess("change"), n = read(10).n, b = h("b", `${n}文とも語尾だけ`);
        ctx.result(["話のすじは同じで、", "予想どおり、", "変わりました。"][g], b, "が「ござる」に。侍の口調を学んだ差分です。");
      },
      facts: () => {
        const right = exam(10), was = [...exams.get(0).values()].filter((x) => x.ok).length, g = ctx.guess("facts"), b = h("b", `${right}問`), same = right === was;
        if (g === 1 && same) ctx.result("予想どおり、", b, "のまま。口調を変えても、覚えたことは、ほぼ残ります。");
        else if (same) ctx.result(g ? "増えません。" : "減りません。", "前と同じ", b, "です。口調を変えても、覚えたことは、ほぼ残ります。");
        else ctx.result(`${was}問から`, b, "へ。口調を変えても、覚えたことは、ほぼ残ります。");
      },
    };
    const summary = () => put(sum, three(sft, lora, [0, 10, 15].map((k) => ({ k, list: [], ...(tales.has(k) ? read(k) : {}) })))); // まだ書いていない話は、白い紙のまま

    return {
      el,
      async to(i) {
        const me = ++turn, ok = live(me);
        settle.stop();
        main.hidden = i === 4; sum.hidden = i !== 4;
        pull.on(i === 2);
        svg.setAttribute("viewBox", `0 0 351 ${i ? 138 : 76}`); svg.setAttribute("height", i ? 138 : 76); lane.style.display = i ? "" : "none";
        if (i === 0) story(0);
        if (i === 1) { if (ctx.guess("change") == null) story(0); else { if (!story(10)) { if (!(await M.slowly([10], write, { signal: ctx.signal })) || !ok()) return; story(10); } said.change(); } }
        if (i === 2) { st.k ??= 10; pull.set(st.k / 10); if (!story(st.k)) { if (!(await M.slowly([st.k], write, { signal: ctx.signal })) || !ok()) return; story(st.k); } }
        if (i === 3) {
          const done = ctx.guess("facts") != null;
          place(done ? 10 : 0); exam(done ? 10 : 0);
          for (const k of done ? [0, 10] : [0]) if (!(await M.slowly(everyone(), solving(sft, lora, k), { signal: ctx.signal, onStep: () => ok() && exam(done ? 10 : 0) })) || !ok()) return;
          if (done) said.facts(); else exam(0);
        }
        if (i === 4) { summary(); if (!(await M.slowly([0, 10, 15], write, { signal: ctx.signal })) || !ok()) return; summary(); }
      },
      async pick(key) {
        const me = ++turn, ok = live(me);
        if (key === "change") {
          if (!(await M.slowly([10, 7, 8], write, { signal: ctx.signal })) || !ok()) return;
          if (!(await glide(1100, (t) => { const x = 10 * t; if (!story(x)) place(x); }, ok))) return;
          story(10);
        } else {
          if (!(await M.slowly(everyone(), solving(sft, lora, 0), { signal: ctx.signal })) || !ok()) return;
          M.slowly(everyone(), solving(sft, lora, 10), { signal: ctx.signal });
          if (!(await glide(500, (t) => place(10 * t), ok))) return;
          for (let n = 0; n < 64; ) { // 計算できた分から、答えと丸を出す
            const now = exams.get(10)?.size || 0;
            if (n < now) exam(10, (n = M.calm() ? now : Math.min(now, n + (n < SHOWN.length ? 1 : 3))));
            await (n < SHOWN.length && !M.calm() ? M.sleep(60) : M.frame()); if (!ok()) return;
          }
        }
        said[key]();
      },
    };
  };

  /** まとめの図: 強さの違う3枚。上の網目は同じで、重なる差分と、紙の右はしだけが違う */
  const three = (sft, lora, list) => {
    const W = 351, w = 105, gap = 18, P = M.pen("lora-three"), NAME = ["外す", "足す", "足しすぎ"];
    return M.sketch(W, 178, { cls: "l-lora-three", label: "差分を外した話、足した話、足しすぎた話。元の重みはどれも同じ" }, list.map(({ k, list: rows }, c) => {
      const x = c * (w + gap), net = nets(sft, lora, 6, 26, 4, x + 1, 20.6);
      net.film.setAttribute("opacity", (k / TOP).toFixed(2));
      return s("g",
        s("text", { class: "ai", x: x + w / 2, y: 14, "text-anchor": "middle" }, NAME[c]), net.base, net.film, M.stroke(P.rect(x, 20, w, 24, 0.6)), M.stroke(P.arrow(x + w / 2, 48, x + w / 2, 61, 6), "thin"),
        s("rect", { class: "sheet", x, y: 66, width: w, height: 88, rx: 4 }),
        rows.map((r, i) => { const y = 72 + i * 10, right = x + w - (r.on ? 28 : 4), n = Math.min(66, r.body.length * 4.6); return [r.on && s("rect", { class: "band", x: x + w - 25, y: y - 1, width: 25, height: 10.4 }), M.stroke(r.odd ? P.through(Array.from({ length: 9 }, (_, q) => [right - n + (q * n) / 8, y + 4 + (q % 2 ? -2.6 : 2.6)])) : P.line(right - n, y + 4, right, y + 4, 0.4), r.odd ? "shu" : "soft")]; }),
        s("text", { class: "tick", x: x + w / 2, y: 172, "text-anchor": "middle" }, c === 0 ? "元の口調" : c === 1 ? "口調だけ変わる" : "話も崩れる"));
    }));
  };

  /* ================================================================ 2節 (発展) 細い帯の組で、大きな表を作る */

  /** 差分を、働きの大きい順に k 組だけ残す。どの組も、左の帯 a (行) と上の帯 b (列) の掛け算 */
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
  const slim = new Map(), told = new Map(); // 組の数ごとの、細くした差分と、その差分を足して書かせた話
  const slimmed = (lora, k) => { if (!slim.has(k)) slim.set(k, thin(lora, k)); return slim.get(k); };
  const LAYER = 1, PART = "q", SIZE = 96; // 図に出す差分の1枚。2階の、問いかけの表 (96×96)
  /** 本物の差分の1枚を、帯 k 組と、それを掛けて足した表の絵にする。t は帯1組の太さ、u は表の1マスの大きさ */
  const cloth = (lora, k, { t, u, gap = 4 }) => {
    const { a, b } = slimmed(lora, k).blocks[LAYER][PART], { v } = delta(slimmed(lora, k), LAYER, PART), full = delta(slimmed(lora, 4), LAYER, PART).v, top = full.reduce((m, x) => Math.max(m, Math.abs(x)), 0), W = 4 * t + gap, lane = [];
    for (let c = 0; c < k; c++) {
      const A = Array.from({ length: SIZE }, (_, i) => Math.abs(a[i * k + c])), B = Array.from({ length: SIZE }, (_, j) => Math.abs(b[c * SIZE + j])), ma = Math.max(...A), mb = Math.max(...B), x = (3 - c) * t;
      const bars = (V, m, d) => Array.from({ length: 4 }, (_, q) => s("path", { class: "cells", opacity: (q + 1) / 4, d: V.map((y, i) => (Math.min(4, Math.ceil((y / m) * 5 - 0.6)) === q + 1 ? d(W + i * u) : "")).join("") }));
      lane.push(s("g", bars(A, ma, (y) => `M${x} ${y.toFixed(2)}h${t - 1.4}v${(u * 0.9).toFixed(2)}h-${t - 1.4}z`), bars(B, mb, (y) => `M${y.toFixed(2)} ${x}v${t - 1.4}h${(u * 0.9).toFixed(2)}v-${t - 1.4}z`)));
    }
    return s("g", { class: "l-lora-film" }, lane, mesh(SIZE, SIZE, u, (i, j) => Math.min(1, Math.sqrt(Math.abs(v[i * SIZE + j]) / top) * 1.1 - 0.1), W, W, 0.9));
  };

  const rankScene = async (ctx) => {
    const st = ctx.state, [sft, lora] = await Promise.all([ctx.model("sft"), ctx.model("samurai")]), N = 6;
    /** 帯を k 組だけ残した差分を足して、太郎が川へ行く話を書かせる */
    const write = function* (k) {
      if (told.has(k)) return;
      const { tok, village: V } = M, out = [];
      let dots = 0;
      for (const { id } of sft.withLora(slimmed(lora, k)).generate([tok.bos, ...tok.encode(V.prompt(V.story(WHO, WHERE)))], { max: 110, stop: tok.eos })) {
        if (id === tok.eos) break;
        out.push(id);
        if (tok.vocab[id].includes("。") && ++dots === LINES) break;
        yield;
      }
      told.set(k, tok.decode(out).split("。").filter(Boolean).slice(0, LINES).map(cut));
    };

    /* 小さな表: 左の帯6マスと、上の帯6マス。帯のマスは押せる */
    const on = (list) => Array.from({ length: N }, (_, i) => list.includes(i));
    const GOAL = { cloth: [[0, 2, 3, 5], [0, 2, 3, 5]], check: null }, wants = { cloth: (r, c) => GOAL.cloth[0].includes(r) && GOAL.cloth[1].includes(c), check: (r, c) => (r + c) % 2 === 0 };
    const strip = (side) => Array.from({ length: N }, (_, i) => { const b = h("button.l-lora-bit", { type: "button", "aria-label": `${side ? "上" : "左"}の帯の${i + 1}マス目`, "aria-pressed": "false", onclick: () => press(side, i) }, h("i"), h("i")); b.style.gridArea = side ? `1 / ${i + 2}` : `${i + 2} / 1`; return b; });
    const bits = [strip(0), strip(1)], spots = Array.from({ length: N * N }, (_, k) => { const e = h("span.l-lora-spot"); e.style.gridArea = `${Math.floor(k / N) + 2} / ${(k % N) + 2}`; return e; });
    const beam = s("svg", { class: "l-lora-beam pen-svg", viewBox: "0 0 317 317", "aria-hidden": "true" }), loom = h("div.l-lora-loom", { role: "group", "aria-label": "左の帯と上の帯から作る、6×6の表" }, bits, spots, beam);
    /** x: { pair: [[左], [上]] の並び (1組か2組), want: 点を付ける模様, live: 押せるか, beam: [行, 列] 例に出すマス } */
    const weave = ({ pair, want, live, at }) => {
      loom.classList.toggle("two", pair.length > 1); loom.classList.toggle("live", !!live);
      bits.forEach((side, q) => side.forEach((b, i) => { b.disabled = !live; b.setAttribute("aria-pressed", String(!!pair[0][q][i])); pair.forEach((p, k) => b.children[k].classList.toggle("on", !!p[q][i])); if (pair.length < 2) b.children[1].classList.remove("on"); }));
      let bad = 0;
      spots.forEach((e, k) => { const r = Math.floor(k / N), c = k % N, who = pair.findIndex((p) => p[0][r] && p[1][c]), dot = !!want && wants[want](r, c); e.className = cx("l-lora-spot", who === 0 && "a", who === 1 && "b", dot && "dot"); if (want && dot !== who >= 0) bad++; });
      beam.style.display = at ? "" : "none";
      if (at) { const Q = M.pen("beam"), x = 53 + at[1] * 44 + 22, y = 53 + at[0] * 44 + 22; put(beam, M.stroke([Q.line(43, y, x - 24, y, 0.5), Q.line(x, 43, x, y - 24, 0.5)], "halo"), M.stroke([...Q.arrow(43, y, x - 24, y, 9), ...Q.arrow(x, 43, x, y - 24, 9)]), M.stroke(Q.ring(x, y, 27, 26))); }
      return bad;
    };
    const FIRST = [on([1, 2, 4]), on([0, 2, 3, 5])], START = [on([0]), on([0, 1, 2, 3, 4, 5])], CHECK = [[on([0, 2, 4]), on([0, 2, 4])], [on([1, 3, 5]), on([1, 3, 5])]], NONE = [on([]), on([])];
    const mine = () => (st.pair ??= START.map((x) => x.slice()));
    const press = (side, i) => {
      if (ctx.at !== 1) return;
      const p = mine();
      p[side][i] = !p[side][i]; st.n = (st.n || 0) + 1;
      const bad = weave({ pair: [p], want: "cloth", live: true }), line = side ? "縦1列" : "横1行";
      if (!bad) { ctx.done("match"); return ctx.result(h("i", st.n < 9 ? `${st.n}回` : "帯の12マス"), st.n < 9 ? "押しただけで、" : "を決めるだけで、", h("b", "36マス"), "が模様どおりになりました。"); }
      const other = side ? "左" : "上";
      if (!p[1 - side].some(Boolean)) return ctx.result(h("i", `${other}の帯`), `が空なので、表に色が付きません。${other}のマスも塗ってみてください。`);
      ctx.result(h("i", `${side ? "上" : "左"}の1マス`), "で、", h("b", line), `${p[side][i] ? "に色が付きました" : "の色が消えました"}。あと${bad}マス違います。`);
    };

    /* 本物の差分の1枚と、話の紙。下のつまみで、帯の組の数を変える */
    const U = 1.86, T = 8, side = 4 * T + 4 + SIZE * U, X = [54, 135, 216, 297];
    const pic = s("g"), pics = new Map(), knob = s("text", { y: 17, "text-anchor": "middle" }), tab = s("g", { class: "l-lora-tab" }, s("path", { class: "tri", d: "M-37 12l7 -6v12zM37 12l-7 -6v12z" }), s("rect", { x: -28, y: 0, width: 56, height: 23, rx: 6 }), knob);
    const cost = s("text", { class: "shu tick", x: 0, y: side + 78 }), used = s("rect", { class: "l-lora-used", x: 0.8, y: side + 45, height: 16 }), P = M.pen("lora-rank");
    const big = M.sketch(351, Math.ceil(side + 84), { label: "本物の差分の1枚。左と上の細い帯から、96×96の表ができている" }, pic, M.stroke(P.rect(4 * T + 3, 4 * T + 3, SIZE * U + 2, SIZE * U + 2, 0.6), "thin"), M.stroke(P.line(X[0], side + 21, X[3], side + 21, 0.6), "soft thin"), X.map((x) => M.stroke(P.line(x, side + 15, x, side + 27, 0.5), "soft thin")), used, M.stroke(P.rect(0.8, side + 45, 349, 16, 0.6), "soft"), cost, s("text", { class: "tick", x: 351, y: side + 78, "text-anchor": "end" }, `差分の表 ${fmt.int(SIZE * SIZE)}個`), tab);
    const lines = Array.from({ length: LINES }, () => { const body = h("span"), end = h("b"); return { el: h("p.l-lora-row", body, end), body, end }; }), note = h("div.l-lora-paper.l-lora-slip", { role: "group", "aria-label": "その差分を足したときの話" }, lines.map((x) => x.el));
    const real = h("div.l-lora-net.l-lora-real", big, note);
    const show = (k) => {
      if (!pics.has(k)) pics.set(k, cloth(lora, k, { t: T, u: U }));
      put(pic, pics.get(k));
      tab.setAttribute("transform", `translate(${X[k - 1]} ${side + 9})`); knob.textContent = `${k}組`;
      cost.textContent = `帯の重み ${fmt.int(2 * SIZE * k)}個`; used.setAttribute("width", ((349 * 2 * k) / SIZE).toFixed(1));
      const list = told.get(k);
      if (list) lines.forEach((x, i) => { const y = list[i]; x.el.hidden = !y; if (y) { x.body.textContent = y.body; x.end.textContent = y.end; x.el.className = cx("l-lora-row", y.on && "on"); } });
      return !!list;
    };
    const tell = (k) => {
      const list = told.get(k), n = list.filter((x) => x.on).length, v = h("i", `${k}組`);
      if (n <= list.length / 2) return ctx.result(v, "まで細くすると、話の口調が", h("b", n ? "ほとんど戻りました" : "元に戻りました"), "。教えたことを表しきれません。");
      if (k === 4) return ctx.result(v, "の帯で、話は", h("b", "全部「ござる」"), "です。ここから減らしてみてください。");
      ctx.result(v, "でも、話は", h("b", n === list.length ? "「ござる」のまま" : "ほとんど「ござる」"), `。重みの数は、4組のときの${["", "4分の1", "半分", "4分の3"][k]}です。`);
    };
    let turn = 0;
    const live = (me) => () => me === turn && !ctx.signal.aborted;
    const settle = rest(ctx, (k) => { if (ctx.at !== 3) return; const list = told.get(k); if (list.filter((x) => x.on).length <= list.length / 2) ctx.done("thin"); tell(k); }, 300);
    const go = async (k) => {
      const me = ++turn;
      st.k = k; settle.stop();
      if (!show(k)) { if (!(await M.slowly([k], write, { signal: ctx.signal })) || me !== turn) return; show(k); }
      settle(k);
    };
    const pull = rail(real, { label: "帯の組の数", min: 1, max: 4, step: 1, value: 4, a: X[0] / 351, b: X[3] / 351, say: (v) => `${v}組`, onInput: go });
    M.slowly([4, 1, 2, 3], write, { signal: ctx.signal });

    const main = F.scene("lora-rank", loom, real), sum = h("div.l-lora-fig"), el = h("div", main, sum);
    const said = () => {
      const g = ctx.guess("pairs"), b = h("b", "2組");
      if (g === 1) ctx.result("予想どおり、", b, "です。1組が9マスずつ塗り分けて、18マスがそろいます。");
      else if (g === 0) ctx.result("1組で塗れるのは9マスまで。もう1組を重ねると、", b, "で18マスがそろいます。");
      else ctx.result("6組は要りません。", b, "が9マスずつ塗り分けて、18マスがそろいます。");
    };
    return {
      el,
      async to(i) {
        const me = ++turn, ok = live(me);
        settle.stop();
        main.hidden = i === 4; sum.hidden = i !== 4; loom.hidden = i > 2; real.hidden = i !== 3; pull.on(i === 3);
        if (i === 0) weave({ pair: [FIRST], at: [2, 3] });
        if (i === 1) { if (!st.n) st.pair = null; weave({ pair: [mine()], want: "cloth", live: true }); }
        if (i === 2) { if (ctx.guess("pairs") == null) weave({ pair: [NONE], want: "check" }); else { weave({ pair: CHECK, want: "check" }); said(); } }
        if (i === 3) { st.k ??= 4; pull.set(st.k); if (!show(st.k)) { if (!(await M.slowly([st.k], write, { signal: ctx.signal })) || !ok()) return; show(st.k); } }
        if (i === 4) put(sum, product(lora));
      },
      async pick() {
        const me = ++turn, ok = live(me), wait = (ms) => M.sleep(M.calm() ? 0 : ms);
        weave({ pair: [CHECK[0]], want: "check" });
        await wait(650); if (!ok()) return;
        weave({ pair: CHECK, want: "check" });
        await wait(550); if (!ok()) return;
        said();
      },
    };
  };

  /** まとめの図: 左の帯 × 上の帯 = 表。広さは、覚える数の多さ */
  const product = (lora) => {
    const u = 1.32, big = SIZE * u, t = 5, P = M.pen("lora-product"), k = 4, { a, b } = slimmed(lora, k).blocks[LAYER][PART], { v } = delta(slimmed(lora, k), LAYER, PART), top = v.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const ma = a.reduce((m, x) => Math.max(m, Math.abs(x)), 0), mb = b.reduce((m, x) => Math.max(m, Math.abs(x)), 0), y0 = 14, x1 = 12, x2 = 62, x3 = 351 - big - 3;
    const cells = (rows, cols, at, w, hh, x, y) => { const step = Array.from({ length: 5 }, () => ""); for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const q = Math.min(5, Math.round(at(i, j) * 5)); if (q > 0) step[q - 1] += `M${(x + j * w).toFixed(1)} ${(y + i * hh).toFixed(1)}h${(w * 0.9).toFixed(1)}v${(hh * 0.9).toFixed(1)}h-${(w * 0.9).toFixed(1)}z`; } return step.map((d, q) => d && s("path", { class: "cells", d, opacity: (q + 1) / 5 })); };
    return M.sketch(351, 178, { label: "左の細い帯と上の細い帯の768個の数から、9,216マスの表ができる" },
      s("g", { class: "l-lora-film" },
        cells(SIZE, k, (i, c) => Math.sqrt(Math.abs(a[i * k + c]) / ma) * 1.1, t, u, x1, y0), cells(k, SIZE, (c, j) => Math.sqrt(Math.abs(b[c * SIZE + j]) / mb) * 1.1, u, t, x2, y0 + big / 2 - 10), cells(SIZE, SIZE, (i, j) => Math.sqrt(Math.abs(v[i * SIZE + j]) / top) * 1.1 - 0.1, u, u, x3, y0)),
      M.stroke(P.rect(x1 - 2, y0 - 2, k * t + 3, big + 3, 0.6)), M.stroke(P.rect(x2 - 2, y0 + big / 2 - 12, big + 3, k * t + 3, 0.6)), M.stroke(P.rect(x3 - 2, y0 - 2, big + 3, big + 3, 0.8)),
      s("text", { x: 47, y: y0 + big / 2 + 5, "text-anchor": "middle" }, "×"), s("text", { x: (x2 + big + x3) / 2, y: y0 + big / 2 + 5, "text-anchor": "middle" }, "＝"),
      s("text", { class: "shu", x: 100, y: 172, "text-anchor": "middle" }, `帯4組の重み ${fmt.int(2 * SIZE * k)}個`), s("text", { x: x3 + big / 2, y: 172, "text-anchor": "middle" }, `差分の表 ${fmt.int(SIZE * SIZE)}個`));
  };

  /* ================================================================ 3節 1つだけ教えると、ほかの明かりが消える */

  /** 差分だけを学習させる (Adam)。元の重みは読むだけ */
  class DiffCoach {
    constructor(base, { r = 4, lr = 3e-3, seed = 1 } = {}) {
      const rnd = M.rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()), d = base.cfg.d, io = { up: [d, 4 * d], down: [4 * d, d] };
      const pair = (k) => { const [n, m] = io[k] || [d, d]; return { a: Float32Array.from({ length: n * r }, () => gauss() * 0.02), b: new Float32Array(r * m) }; };
      Object.assign(this, { base, lr, t: 0, n: 0, lora: { r, blocks: base.w.blocks.map(() => Object.fromEntries(MATS.map((k) => [k, pair(k)]))) }, past: new Map() });
      this.model = base.withLora(this.lora);
    }
    /** 手本を1つ解かせて、直す向きをためる */
    add({ ids, mask }) { if (!this.n++) this.g = M.zeroGrads(this.base.cfg); M.backprop(this.base.cfg, this.model.w, ids, mask, this.g); }
    /** ためた向きに、差分だけを少し直す */
    apply() {
      const { lora: { r, blocks }, n: count } = this, all = [];
      let size = 0;
      blocks.forEach((block, l) => { for (const k of MATS) {
        const { a, b } = block[k], g = this.g.blocks[l][k], n = a.length / r, m = b.length / r, ga = new Float32Array(n * r), gb = new Float32Array(r * m);
        for (let i = 0; i < n; i++) for (let c = 0; c < r; c++) { let t = 0; for (let j = 0; j < m; j++) { const v = g[i * m + j] / count; t += v * b[c * m + j]; gb[c * m + j] += a[i * r + c] * v; } ga[i * r + c] = t; }
        for (const x of [ga, gb]) for (const v of x) size += v * v;
        all.push([a, ga], [b, gb]);
      } });
      const cutoff = Math.min(1, 1 / (Math.sqrt(size) + 1e-9)), k1 = 1 - 0.9 ** ++this.t, k2 = 1 - 0.99 ** this.t;
      for (const [w, g] of all) {
        if (!this.past.has(w)) this.past.set(w, [new Float32Array(w.length), new Float32Array(w.length)]);
        const [m, v] = this.past.get(w);
        for (let i = 0; i < w.length; i++) { const e = g[i] * cutoff; m[i] = 0.9 * m[i] + 0.1 * e; v[i] = 0.99 * v[i] + 0.01 * e * e; w[i] -= (this.lr * (m[i] / k1)) / (Math.sqrt(v[i] / k2) + 1e-8); }
      }
      this.n = 0;
      this.model = this.base.withLora(this.lora);
    }
  }
  const PUPIL = "正男", ROUNDS = 12, REVIEW = 3;
  const logs = {}; // 学習の記録 { one: 正男だけ, mix: 復習つき }。nets[回] = その回の差分、rows[回] = その差分での49問の答え、part[回] = 答えている途中のもの。節を離れても残し、続きから進める

  /** 1軒の家。x, y は左上。big なら正男の家 */
  const house = (name, x, y) => {
    const P = M.pen("house" + name), board = s("rect", { class: "board", x: x + 4, y: y + 31, width: 45, height: 26, rx: 2.5 }), text = s("text", { class: "job", x: x + 26.5, y: y + 49.5, "text-anchor": "middle" });
    const panes = [0, 1, 2, 3].map((k) => s("rect", { class: "pane", x: x + 53 + (k % 2) * 14.5, y: y + 30 + (k >> 1) * 14.5, width: 13, height: 13, rx: 1.5 }));
    const el = s("g", s("path", { class: "wall", d: `M${x + 2} ${y + 23}h81v43h-81z` }), M.stroke(P.rect(x + 2, y + 23, 81, 43, 0.6), "thin"), s("path", { class: "roof", d: `M${x + 17} ${y + 3}h51l16 20h-83z` }), M.stroke([P.line(x + 17, y + 3, x + 68, y + 3, 0.6), P.line(x + 68, y + 3, x + 85, y + 23, 0.6), P.line(x + 17, y + 3, x, y + 23, 0.6), P.line(x - 1, y + 23, x + 86, y + 23, 0.6)]), s("text", { class: "tick", x: x + 42.5, y: y + 18, "text-anchor": "middle" }, name), board, text, panes);
    return { el, set(job, right, lit) { text.textContent = job || ""; text.classList.toggle("tight", job.length > 2); el.classList.toggle("wrong", !!job && !right); panes.forEach((p, k) => p.classList.toggle("lit", !!lit[k])); } };
  };

  const forgetScene = async (ctx) => {
    const st = ctx.state, sft = await ctx.model("sft"), { facts, names } = M.data.world, V = M.village, tok = ctx.tok, homes = names.slice(0, 12), ATTRS = V.attrs;
    const asks = [[PUPIL, "job"], ...ATTRS.flatMap((a) => homes.map((n) => [n, a]))], pool = homes.flatMap((n) => ATTRS.map((a) => [n, a])); // 仕事の12問を先に
    const paper = (n, a) => { const q = tok.encode(V.prompt(V.question(n, a))), ids = [tok.bos, ...q, ...tok.encode(V.answer(a, facts[n][a])), tok.eos]; return { ids, mask: ids.map((_, i) => (i > q.length ? 1 : 0)) }; };
    const ask = (model, [n, a]) => { const { ok, said } = V.grade(model, V.prompt(V.question(n, a)), V.answer(a, facts[n][a])); return { ok, said }; };
    /** 学習する前の、49問の答え。どこから何度呼んでも、解かせるのは1度だけ (二重に数えないため)。watch は、1問ずつ増えるようすを描く所 */
    const start = (logs.start ??= []);
    let opening = null, watch = () => {};
    const first = () => (opening ??= M.slowly(asks.slice(start.length), (q) => { start.push(ask(sft, q)); }, { signal: ctx.signal, onStep: () => watch() }));
    const log = (mode) => {
      if (!logs[mode]) { const rnd = M.rng(1); logs[mode] = { coach: new DiffCoach(sft), picks: Array.from({ length: ROUNDS }, () => Array.from({ length: mode === "mix" ? REVIEW : 0 }, () => pool[Math.floor(rnd() * pool.length)])), nets: [null], rows: [start], part: [] }; }
      return logs[mode];
    };
    /** t 回目を教えて、差分の写しを残す */
    const teach = function* (mode, t) {
      const { coach, picks, nets } = log(mode);
      if (nets[t]) return;
      coach.n = 0; // 前に途中で止めていたら、ためた分を捨てて、その回をやり直す
      for (const [n, a] of [[PUPIL, "job"], ...picks[t - 1]]) { coach.add(paper(n, a)); yield; }
      coach.apply();
      nets[t] = { r: coach.lora.r, blocks: coach.lora.blocks.map((b) => Object.fromEntries(MATS.map((k) => [k, { a: b[k].a.slice(), b: b[k].b.slice() }]))) };
    };
    /** t 回教えた差分を足して、49問を解かせる */
    const solve = function* (mode, t) {
      const { nets, rows, part } = log(mode);
      if (rows[t]) return;
      const model = sft.withLora(nets[t]), row = (part[t] = []);
      for (const q of asks) { row.push(ask(model, q)); yield; }
      rows[t] = row;
    };
    // 待っているあいだに進めておく仕事。教えるのは軽く、49問を解かせるのが重いので、12回目の村を先に、途中の回はあとで解かせる
    const turns = (mode) => Array.from({ length: ROUNDS }, (_, i) => [teach, mode, i + 1]), solves = (mode, list) => list.map((t) => [solve, mode, t]);
    const line = [...turns("one"), ...solves("one", [12, 5]), ...turns("mix"), ...solves("mix", [12]), ...solves("one", [8, 6, 10, 7, 4, 9, 3, 11, 2, 1])];
    let working = null, bells = [];
    const work = () => (working ??= (async () => {
      if (!(await first())) return;
      while (line.length) {
        const [fn, mode, t] = line.shift();
        if (!(await M.slowly([t], (x) => fn(mode, x), { signal: ctx.signal }))) return;
        const b = bells; bells = []; b.forEach((f) => f());
      }
    })());
    /** その回の村ができるまで待つ。急ぐなら、並びの前へ出す */
    const ready = async (mode, t, ok, hurry = true) => {
      const { nets, rows } = log(mode);
      work();
      while (!rows[t]) {
        const i = line.findIndex((x) => x[0] === solve && x[1] === mode && x[2] === t);
        if (hurry && i > 0 && nets[t]) line.unshift(...line.splice(i, 1));
        await new Promise((r) => bells.push(r));
        if (!ok()) return false;
      }
      return ok();
    };

    /* ------------------------------------------------ 図 */
    const W = 351, TOP0 = 112, P = M.pen("lora-village"), all = homes.map((n, k) => house(n, 1 + (k % 4) * 88.2, TOP0 + Math.floor(k / 4) * 76));
    const hisBoard = s("rect", { class: "board", x: 9, y: 45, width: 74, height: 32, rx: 3 }), hisJob = s("text", { class: "job lead", x: 46, y: 68, "text-anchor": "middle" }), his = s("g", s("path", { class: "wall", d: "M4 34h84v66h-84z" }), M.stroke(P.rect(4, 34, 84, 66, 0.6)), s("path", { class: "roof", d: "M20 6h52l20 28h-92z" }), M.stroke([P.line(20, 6, 72, 6, 0.6), P.line(72, 6, 93, 34, 0.6), P.line(20, 6, 0, 34, 0.6), P.line(-1, 34, 94, 34, 0.6)]), s("text", { x: 46, y: 27, "text-anchor": "middle" }, PUPIL), hisBoard, hisJob, s("text", { class: "ai tick", x: 46, y: 94, "text-anchor": "middle" }, `正解は${facts[PUPIL].job}`));
    // 右上 (1枚目): 窓の見方。右上 (2枚目から): 手本の紙と、差分の四角と、明かりの数
    const PANE = ["仕事", "食べ物", "動物", "家"], key = s("g", s("text", { class: "tick soft", x: 226, y: 15, "text-anchor": "middle" }, "正しい答えに、明かり"), PANE.map((t, k) => { const x = 154 + (k % 2) * 73, y = 24 + (k >> 1) * 37; return [s("rect", { class: "pane lit", x, y, width: 68, height: 33, rx: 2 }), s("text", { class: "tick on", x: x + 34, y: y + 22, "text-anchor": "middle" }, t)]; }));
    const PX = 137, PW = 15.6, sheets = Array.from({ length: ROUNDS }, (_, k) => { const x = PX + k * PW; return s("g", { class: "sheet1" }, s("rect", { class: "main1", x, y: 21, width: 12.6, height: 19, rx: 2 }), s("path", { class: "ln", d: `M${x + 3} 26.5h6.6M${x + 3} 30.5h6.6M${x + 3} 34.5h4` }), Array.from({ length: REVIEW }, (_, q) => s("rect", { class: "more1", x: x + 0.7, y: 44 + q * 6.6, width: 11.2, height: 4.4, rx: 1.4 }))); });
    const head = s("text", { class: "ai tick", x: PX - 1, y: 14 }), knob = s("text", { y: 17, "text-anchor": "middle" }), tab = s("g", { class: "l-lora-tab" }, s("path", { class: "tri", d: "M-36 12l7 -6v12zM36 12l-7 -6v12z" }), s("rect", { x: -27, y: 0, width: 54, height: 23, rx: 6 }), knob);
    const lights = s("text", { class: "num2", x: W - 3, y: 101, "text-anchor": "end" }), lampName = s("text", { class: "tick soft", x: 262, y: 100, "text-anchor": "end" }, "明かり"), chipName = s("text", { class: "shu tick", x: 157, y: 100 });
    const kit = s("g", head, sheets, tab, lampName, lights, chipName);
    const svg = M.sketch(W, TOP0 + 3 * 76 - 8, { label: "正男の家と、村の12軒。看板は豆LLMが答えた仕事、窓の明かりは正しく答えた問題" }, his, key, kit, all.map((x) => x.el));
    // 差分の四角のしまは、その回に学んだ差分の、本物の値から描く (1度描いた絵は取り置く)。教えるほど濃くする
    const cloth0 = s("g"), patch = s("svg", { viewBox: "0 0 34 34", "aria-hidden": "true", focusable: "false" }, s("rect", { class: "l-lora-chip", x: 1, y: 1, width: 32, height: 32, rx: 4 }), cloth0), drawn = new Map();
    const stripes = (net) => { if (!drawn.has(net)) drawn.set(net, nets(sft, net, 7, 7, 4.2, 2.6, 2.6).film); return drawn.get(net); };
    const plug = h("button.l-lora-plug", { type: "button", "aria-pressed": "true", "aria-label": "差分を足す", onclick: () => toggle() }, patch), track = h("div.l-lora-track"), fig = h("div.l-lora-net.l-lora-town", svg, track, plug);
    const main = F.scene("lora-forget", fig), sum = h("div.l-lora-fig"), el = h("div", main, sum);

    const lit = (row) => row.slice(1).filter((x) => x?.ok).length;
    const daiku = (row) => row.slice(1, 13).filter((x) => x.said === facts[PUPIL].job).length;
    /** t 回教えた村を描く。x: { mode, t, off: 差分を外したか, live: 触れるか, tools: 手本の紙を出すか, given: 49問の答え (決まった答えで描くとき) } */
    const draw = ({ mode = "one", t = 0, off = false, live = false, tools = true, given = null }) => {
      const { rows, nets: taught } = log(mode);
      let row = given || start; // その回の村がまだなら (つまみを引いている途中だけ)、できている中で近い回の村を描く
      if (!off && !given) for (let k = t; k > 0; k--) if (rows[k]) { row = rows[k]; break; }
      fig.classList.toggle("l-lora-wait", live && !off && t > 0 && !rows[t]);
      all.forEach((x, k) => { const job = row[1 + k]; x.set(job?.said || "", job?.ok, ATTRS.map((_, a) => row[1 + a * 12 + k]?.ok)); });
      hisJob.textContent = row[0]?.said || ""; his.classList.toggle("wrong", !!row[0] && !row[0].ok);
      key.style.display = tools ? "none" : ""; kit.style.display = tools ? "" : "none"; plug.hidden = !tools;
      if (!tools) return row;
      let last = t; while (last > 0 && !taught[last]) last--;
      put(cloth0, last > 0 && stripes(taught[last]));
      const times = live ? "" : ` ${t}回`;
      head.textContent = (mode === "mix" ? `正男の手本＋復習${REVIEW}問` : `「${PUPIL}は${facts[PUPIL].job}」の手本`) + times;
      sheets.forEach((g, k) => { g.classList.toggle("given", k < t); g.classList.toggle("mix", mode === "mix"); });
      tab.style.display = live ? "" : "none"; tab.setAttribute("transform", `translate(${(PX + (t - 1) * PW + 6.3).toFixed(1)} 49)`); knob.textContent = `${t}回`;
      put(lights, s("tspan", String(lit(row))), s("tspan", { class: "tick soft", dx: 3 }, `/${start.length - 1}`));
      plug.disabled = !live; plug.setAttribute("aria-pressed", String(!off)); plug.style.setProperty("--n", off && t ? 0.25 : t / ROUNDS); chipName.textContent = off ? "外した" : "差分";
      return row;
    };
    /** 正男が直った回のうち、明かりがいちばん多く残る回か。1つも消えていなければ、ほかの回を待たずに決まる */
    const best = (t) => { const { rows } = log("one"), n = rows[t][0].ok ? lit(rows[t]) : 0; return !!n && (n === start.length - 1 || (Array.from({ length: ROUNDS }, (_, i) => i + 1).every((k) => rows[k] && (!rows[k][0].ok || lit(rows[k]) <= n)))); };
    /** その回の差分で、正男か、ほかの明かりが変わったか */
    const moved = (t) => { const row = log("one").rows[t]; return t > 0 && (row[0].ok || lit(row) < start.length - 1); };
    const tell = (t, off) => {
      const was = log("one").rows[t], row = off ? start : was, n = lit(row), v = h("i", `${t}回`), him = row[0].said;
      if (off && !moved(t)) return ctx.result(v, "では、外しても同じです。先に、教える回数を増やしてください。");
      if (off) return lit(was) === n ? ctx.result(h("i", "差分を外す"), "と、正男は前の", h("b", `「${him}」`), `に戻りました。明かりは${n}のままです。`) : ctx.result(h("i", "差分を外す"), "と、明かりは", h("b", String(n)), `に戻りました。正男も、前の「${him}」です。`);
      if (!t) return ctx.result(v, `なら、村は明るいまま。正男も「${him}」と間違えたままです。`);
      if (!row[0].ok) return ctx.result(v, `教えても、正男はまだ「${him}」。明かりは${n}です。`);
      if (best(t)) return ctx.result(v, "で止めると、正男だけが直り、明かりは", h("b", n === start.length - 1 ? `${n}とも` : `${n}`), "残ります。");
      ctx.result(v, "教えると、正男は合っていますが、", h("b", `明かりが${start.length - 1 - n}個`), "消えています。");
    };
    /** 予想のあと、12回教えるようすを見せる。1回教え終わるごとに紙が1枚埋まり、そのあと、答えが出た順に看板と明かりが入れかわる。
        計算が速ければ目で追える速さまで待ち、遅ければ計算の進むとおりに動く (待つあいだも、図が止まって見えない) */
    const play = async (mode, ok) => {
      const { nets, rows, part } = log(mode), wait = (ms) => (M.calm() ? M.frame() : M.sleep(ms));
      work();
      for (let t = 1; t <= ROUNDS; t++) {
        while (!nets[t]) { await M.frame(); if (!ok()) return false; }
        draw({ mode, t, given: start });
        await wait(65); if (!ok()) return false;
      }
      for (let n = 0; n < asks.length; ) {
        const now = rows[ROUNDS] || part[ROUNDS] || [], sign = n < 13; // はじめの13問が看板 (正男と12軒の仕事)
        if (n < now.length) { n = Math.min(now.length, n + (M.calm() ? asks.length : sign ? 1 : 3)); draw({ mode, t: ROUNDS, given: start.map((x, i) => (i < n ? now[i] : x)) }); }
        await (sign ? wait(38) : M.frame()); if (!ok()) return false;
      }
      return true;
    };
    let turn = 0;
    const live = (me) => () => me === turn && !ctx.signal.aborted;
    const settle = rest(ctx, (t, off) => { if (ctx.at !== 2) return; if (!off && t && best(t)) ctx.done("stop"); if (off && moved(t)) ctx.done("off"); tell(t, off); }, 320);
    const go = async (t, off) => {
      const me = ++turn;
      Object.assign(st, { t, off }); settle.stop();
      draw({ t, off, live: true }); // つまみは、すぐ動かす。その回の村がまだなら、できるまで薄く描く
      if (t && !(await ready("one", t, live(me)))) return; // 外したときも待つ。その回の差分で何が変わっていたかを、文で言うため
      draw({ t, off, live: true }); settle(t, off);
      if (off || !t || !log("one").rows[t][0].ok || best(t)) return;
      for (let k = 1; k <= ROUNDS; k++) if (!(await ready("one", k, live(me), false))) return; // 正男は直ったが、明かりも消えた回。ほかの回がそろってから、いちばんよい回かを決める
      if (best(t)) settle(t, off);
    };
    const toggle = () => { if (ctx.at === 2) go(st.t, !st.off); };
    const pull = rail(track, { label: "正男の手本で教えた回数", min: 0, max: ROUNDS, step: 1, value: ROUNDS, a: (PX - PW + 6.3 - 0.29 * W) / (0.71 * W), b: (PX + (ROUNDS - 1) * PW + 6.3 - 0.29 * W) / (0.71 * W), say: (v) => `${v}回`, onInput: (t) => go(t, false) });

    const said = {
      town: () => {
        const row = log("one").rows[ROUNDS], n = daiku(row), g = ctx.guess("town"), b = h("b", n === homes.length ? `${n}軒とも「大工」` : `${n}軒が「大工」`);
        ctx.result(g === 2 ? (n === homes.length ? "予想どおり、" : "ほぼ予想どおり、") : g === 1 ? "数軒では済まず、" : "そのままでは済まず、", b, `に。明かりは${lit(start)}から${lit(row)}に減りました。`);
      },
      review: () => {
        const row = log("mix").rows[ROUNDS], n = lit(row), all = start.length - 1, kind = n === all ? 0 : n > all * 0.7 ? 1 : 2, g = ctx.guess("review");
        const head = g === kind ? "予想どおり、" : g < kind ? (g ? "思ったより減って、" : "全部ではありませんが、") : g === 2 ? "半分よりずっと多く、" : "1つも消えずに、";
        ctx.result(head, h("b", n === all ? `${n}とも` : `${all}のうち${n}`), "が残りました。", row[0].ok ? `正男も「${row[0].said}」と答えます。` : `正男は、まだ「${row[0].said}」です。`);
      },
    };
    /** 予想の結果を出す。go が真か、まだ計算していなければ、教えるようすから見せる */
    const show = async (key, ok, go) => {
      const mode = key === "town" ? "one" : "mix";
      if ((go || !log(mode).rows[ROUNDS]) && !(await play(mode, ok))) return;
      draw({ mode, t: ROUNDS });
      said[key]();
    };
    return {
      el,
      async to(i) {
        const me = ++turn, ok = live(me);
        settle.stop();
        main.hidden = i === 4; sum.hidden = i !== 4; pull.on(i === 2);
        if (i === 0) { watch = () => ok() && draw({ tools: false }); draw({ tools: false }); work(); if ((await first()) && ok()) draw({ tools: false }); return; }
        if (i < 4 && (!(await first()) || !ok())) return;
        if (i === 1) { if (ctx.guess("town") == null) { draw({ t: 0 }); work(); } else show("town", ok); }
        if (i === 2) { st.t ??= ROUNDS; st.off ??= false; pull.set(st.t); const now = { t: st.t, off: st.off, live: true }; draw(now); if (!st.off && st.t && !(await ready("one", st.t, ok))) return; draw(now); }
        if (i === 3) { if (ctx.guess("review") == null) { draw({ mode: "mix", t: 0 }); work(); } else show("review", ok); }
        if (i === 4) { // できた村から描く。まだの村は、薄い絵のまま待つ
          const paint = () => put(sum, towns(homes, ATTRS, log("one").rows[ROUNDS], log("mix").rows[ROUNDS], lit));
          paint();
          for (const mode of ["one", "mix"]) { if (log(mode).rows[ROUNDS]) continue; if (!(await ready(mode, ROUNDS, ok))) return; paint(); }
        }
      },
      async pick(k) { const ok = live(++turn); if ((await first()) && ok()) show(k, ok, true); },
    };
  };

  /** まとめの図: 小さな村が2つ。左は正男だけを12回、右は復習を混ぜて12回。one と mix は49問の答え (まだなら空) */
  const towns = (homes, attrs, one, mix, lit) => {
    const P = M.pen("lora-towns");
    const town = (row, x0, title) => s("g", { class: row ? null : "l-lora-wait" }, s("text", { class: "ai tick", x: x0 + 78, y: 14, "text-anchor": "middle" }, title), homes.map((n, k) => { const x = x0 + (k % 4) * 40, y = 24 + Math.floor(k / 4) * 39, wrong = !!row && !row[1 + k].ok; return s("g", { class: wrong ? "wrong" : null }, s("path", { class: "roof", d: `M${x + 7} ${y}h22l7 9h-36z` }), M.stroke(P.rect(x + 1, y + 9, 34, 20, 0.5), "thin"), M.stroke([P.line(x + 7, y, x + 29, y, 0.4), P.line(x + 29, y, x + 37, y + 9, 0.4), P.line(x + 7, y, x - 1, y + 9, 0.4)], "thin"), s("rect", { class: "board", x: x + 3.5, y: y + 13, width: 12, height: 12, rx: 1.5 }), attrs.map((_, a) => s("rect", { class: "pane" + (row?.[1 + a * 12 + k].ok ? " lit" : ""), x: x + 19 + (a % 2) * 7.5, y: y + 12.5 + (a >> 1) * 7.5, width: 6.5, height: 6.5, rx: 1 }))); }), s("text", { x: x0 + 78, y: 158, "text-anchor": "middle" }, row ? `明かり ${lit(row)}/48` : "計算中"));
    return h("div.l-lora-town", M.sketch(351, 164, { label: one && mix ? `正男だけを12回教えた村は明かりが${lit(one)}、復習を混ぜた村は${lit(mix)}` : "2つの村を計算中" }, town(one, 4, "正男だけ 12回"), town(mix, 192, "復習も混ぜて 12回"), M.stroke(P.line(175, 8, 175, 158, 0.6), "soft thin")));
  };

  /** 確認テストの図: 正男の家と、ほかの12軒。明かりは、3節で12回教えたときの結果 (復習なし、復習あり) と、教える前の写し */
  const hamlet = (job, on) => {
    const P = M.pen("hamlet"), ok = job === "大工", x0 = 82;
    return h("div.l-lora-town.l-lora-fig.l-lora-hamlet", M.sketch(312, 62, {},
      s("g", { class: ok ? null : "wrong" }, s("path", { class: "roof", d: "M14 1h38l13 18h-64z" }), M.stroke([P.rect(4, 19, 58, 41, 0.6), P.line(14, 1, 52, 1, 0.5), P.line(52, 1, 66, 19, 0.5), P.line(14, 1, 0, 19, 0.5), P.line(0, 19, 66, 19, 0.5)], "thin"), s("text", { class: "tick", x: 33, y: 15, "text-anchor": "middle" }, PUPIL), s("rect", { class: "board", x: 11, y: 27, width: 44, height: 26, rx: 3 }), s("text", { class: "job", x: 33, y: 45, "text-anchor": "middle" }, job)),
      Array.from({ length: 12 }, (_, k) => { const x = x0 + (k % 6) * 39, y = 2 + Math.floor(k / 6) * 31; return s("g", s("path", { class: "roof", d: `M${x + 7} ${y}h20l7 8h-34z` }), M.stroke([P.rect(x + 2, y + 8, 30, 19, 0.4), P.line(x + 7, y, x + 27, y, 0.3), P.line(x + 27, y, x + 34, y + 8, 0.3), P.line(x + 7, y, x, y + 8, 0.3)], "thin"), [0, 1, 2, 3].map((a) => s("rect", { class: "pane" + (on(k, a) ? " lit" : ""), x: x + 5.5 + a * 6, y: y + 12.5, width: 5, height: 10, rx: 0.8 }))); })));
  };

  /* ================================================================ 4節 4つの部屋。上へ行くと資料を渡す、右へ行くと差分を足す */

  const ROOMS = ["10", "11", "00", "01"]; // 1字目 = 資料を渡すか、2字目 = 差分を足すか。画面の並びと同じ順
  const WAYS = { "00": "プロンプトを直す", 10: "資料を渡す", "01": "ファインチューニング", 11: "両方" };
  const RX = 56, RW = 144, GAP = 7; // 部屋の左はし、幅、すき間
  const spot = (key, H) => ({ x: RX + (key[1] === "1" ? RW + GAP : 0), y: 2 + (key[0] === "0" ? H + GAP : 0) });
  /** 相談と、部屋ごとの理由。at が合う部屋 */
  const NOTES = [
    { name: "会議の要約", t: "会議の記録を要約させたい。まだ一度も試していない。", at: "00", why: { "00": "は、読む人や長さを書いて頼むだけで、足りるかもしれません。", 10: "記録は、もう手元にあります。足りないのは、まとめ方の指示です。", "01": "手本を集める手間がかかります。先に、指示だけで試してみます。", 11: "まだ一度も試していません。先に、指示だけで足りるかを見ます。" } },
    { name: "社内規程", t: "社内規程への質問に答えさせたい。規程は、毎月のように変わる。", at: "10", why: { 10: "は、合う条文を探して渡します。変わっても、差し替えるだけです。", "00": "規程の中身を、モデルは知りません。指示を工夫しても答えられません。", "01": "変わるたびに学習し直しです。古い規程を答えるおそれも残ります。", 11: "足りないのは知識だけです。資料を渡せば、学習までは要りません。" } },
    { name: "返信の口調", t: "返信の口調をそろえたい。細かく指示しても崩れる。手本は数百件ある。", at: "01", why: { "01": "は、手本で教えます。知識ではなく、答え方がそろわない場面です。", "00": "細かい指示は、もう試しました。それでも崩れるので、次の手段です。", 10: "知識は足りています。資料を渡しても、口調の崩れは直りません。", 11: "足りないのは答え方だけです。この相談に、新しい資料は要りません。" } },
    { name: "長い答え", t: "答えが長すぎる。指示には「短めに」とだけ書いてある。", at: "00", why: { "00": "は、「3文以内」のように数で書けば、直るかもしれません。", 10: "知識は足りています。どれくらい短くするかが、伝わっていません。", "01": "「3文以内」のように書くだけで、直るかもしれません。先に試します。", 11: "足りないのは、長さの基準だけです。先に指示を直します。" } },
    { name: "新商品の案内", t: "新商品を、店の口調で案内させたい。口調は指示しても崩れ、手本は数百件ある。", at: "11", why: { 11: "は、中身を資料で、口調を学習で直します。2つは、いっしょに使えます。", "00": "新商品の中身を知らず、口調は指示しても崩れます。指示では足りません。", 10: "中身は正しくなりますが、指示しても崩れる口調は、そのままです。", "01": "口調はそろいますが、新商品が出るたびに学習し直しになります。" } },
  ];
  const WHEN = { "00": ["まず、ここから。", "指示や例を書き直すだけで、足りることがあります。"], 10: ["足りないのが知識", "のときです。変わったら、資料を差し替えます。"], "01": ["足りないのが答え方", "のときです。指示しても、そろわないときに使います。"], 11: ["知識も答え方も", "足りないときです。2つは、いっしょに使えます。"] };
  /** 4つの部屋の骨組み。上への矢印と、右への矢印が付く。words を渡すと、矢印の横に「何が足りないか」を書く */
  const plan = (H, words) => {
    const P = M.pen("lora-plan" + H), low = 2 * H + GAP + 2, right = RX + 2 * RW + GAP, ax = words ? 43 : 26, ay = low + (words ? 9 : 27);
    const up = ["知", "識", "が", "足", "り", "な", "い"], pitch = Math.min(20, (low - 14) / up.length);
    return s("g",
      M.stroke(P.arrow(ax, low - 4, ax, 8, 11), "ai"), M.stroke(P.arrow(RX + 4, ay, right - 4, ay, 11), "ai"),
      words && up.map((t, i) => s("text", { class: "ai", x: 18, y: (low - pitch * up.length) / 2 + pitch * (i + 0.78), "text-anchor": "middle" }, t)),
      words && s("text", { class: "ai", x: RX + RW + GAP / 2, y: ay + 23, "text-anchor": "middle" }, "答え方がそろわない"));
  };
  const four = new Map(); // 部屋ごとの、豆LLMの答え

  const chooseScene = async (ctx) => {
    const st = ctx.state, V = M.village, [sft, lora] = await Promise.all([ctx.model("sft"), ctx.model("samurai")]), job = M.data.world.facts[PUPIL].job, WANT = `${job}でござる。`;
    const answer = (key) => {
      if (four.has(key)) return;
      const t = V.reply(key[1] === "1" ? sft.withLora(lora) : sft, V.prompt(V.question(PUPIL, "job"), key[0] === "1" ? V.sentence(PUPIL, "job", job) : ""), { max: 10 });
      four.set(key, { t, job: cut(t.replace(/。$/, "")).body, fact: t.startsWith(job), tone: t.endsWith("ござる。") });
    };
    if (!(await M.slowly(ROOMS, answer, { signal: ctx.signal }))) return { el: h("div"), to() {}, pick() {} };

    /* ------------------------------------------------ 前半: 豆LLMが部屋を移る */
    const H = 126, P = M.pen("lora-rooms"), bean = s("g", M.bean());
    bean.firstChild.setAttribute("width", 48); bean.firstChild.setAttribute("height", 34);
    const mark = (name, x, y) => { const g = s("g"); return { g, set(ok) { const m = M.maru(ok); for (const [k, v] of Object.entries({ x: x + 34, y: y - 14, width: 17, height: 17 })) m.setAttribute(k, v); put(g, s("text", { class: "tick soft", x, y }, name), m); } }; };
    const rooms = Object.fromEntries(ROOMS.map((key) => {
      const { x, y } = spot(key, H), box = s("rect", { class: "room", x, y, width: RW, height: H, rx: 5 }), said = s("text", { class: "said", x: x + RW / 2, y: y + 35, "text-anchor": "middle" }), name = s("text", { class: "tick soft", x: x + RW / 2, y: y + 58, "text-anchor": "middle" }, "めざす答え"), a = mark("仕事", x + 14, y + 62), b = mark("口調", x + 80, y + 62);
      return [key, { el: s("g", box, M.stroke(P.rect(x, y, RW, H, 0.8), "wall"), said, name, a.g, b.g), draw(open, here) { const v = four.get(key), goal = !open && key === "11"; this.el.setAttribute("class", cx("l-lora-room", open && "open", here && "here", goal && "goal")); said.textContent = open ? v.t : goal ? WANT : ""; name.style.display = goal ? "" : "none"; for (const [m, ok] of [[a, v.fact], [b, v.tone]]) { m.g.style.display = open ? "" : "none"; if (open) m.set(ok); } } }];
    }));
    const sheet = s("svg", { viewBox: "0 0 40 40", "aria-hidden": "true", focusable: "false" }, s("path", { class: "leaf", d: "M7 3h19l8 8v26H7z" }), s("path", { class: "lines", d: "M26 3v8h8M12 18h16M12 24h16M12 30h10" })), film = s("svg", { viewBox: "0 0 34 34", "aria-hidden": "true", focusable: "false" }, s("rect", { class: "l-lora-chip", x: 1, y: 1, width: 32, height: 32, rx: 4 }), nets(sft, lora, 7, 7, 4.2, 2.6, 2.6).film);
    const press = (k) => { if (ctx.at !== 2) return; const old = spotOf(); st[k] = !st[k]; walk(old); };
    const doc = h("button.l-lora-sw.doc", { type: "button", "aria-pressed": "false", onclick: () => press("doc") }, sheet, h("span", "資料")), add = h("button.l-lora-sw.add", { type: "button", "aria-pressed": "false", onclick: () => press("add") }, film, h("span", "差分"));
    const svg = M.sketch(351, 2 * H + GAP + 54, { label: "4つの部屋の地図。上は資料を渡した答え、右は差分を足した答え" }, plan(H), ROOMS.map((k) => rooms[k].el), bean), lab = h("div.l-lora-net.l-lora-map", svg, doc, add);

    const spotOf = () => (st.doc ? "1" : "0") + (st.add ? "1" : "0");
    const stand = (x, y) => bean.setAttribute("transform", `translate(${(x + RW / 2 - 24).toFixed(1)} ${(y + 78).toFixed(1)})`);
    /** いまの部屋と、答えの見えている部屋を描く */
    const draw = (key, seen, live) => { for (const k of ROOMS) rooms[k].draw(seen.includes(k), k === key); const p = spot(key, H); stand(p.x, p.y); for (const [b, on] of [[doc, key[0] === "1"], [add, key[1] === "1"]]) { b.disabled = !live; b.setAttribute("aria-pressed", String(on)); } };
    let turn = 0;
    const live = (me) => () => me === turn && !ctx.signal.aborted;
    const tell = (key, whole) => {
      const v = four.get(key);
      if (whole) return ctx.result("見比べると、", h("i", "上の2つ"), "は仕事が、", h("i", "右の2つ"), "は口調が直っています。");
      const t = `「${v.t.replace(/。$/, "")}」`;
      if (key === "11") return ctx.result(h("b", t), "になりました。仕事は資料が、口調は差分が直しました。");
      if (key === "10") return ctx.result(h("i", "資料を渡す"), "と、仕事は", h("b", `「${v.job}」`), "に直りました。口調は「です」のままです。");
      if (key === "01") return ctx.result(h("i", "差分を足す"), "と、口調は「ござる」に。仕事は", h("b", `「${v.job}」`), "のまま間違っています。");
      ctx.result("資料も差分もないと、答えは", h("b", t), "。仕事も口調も、めざす答えと違います。");
    };
    /** 前の部屋から、いまの部屋へ移る。着いてから、答えが出る */
    const walk = async (old) => {
      const me = ++turn, ok = live(me), key = spotOf(), a = spot(old, H), b = spot(key, H);
      draw(old, st.seen, true); doc.setAttribute("aria-pressed", String(!!st.doc)); add.setAttribute("aria-pressed", String(!!st.add));
      const fresh = !st.seen.includes(key);
      if (fresh) st.seen = [...st.seen, key];
      if (!(await glide(420, (t) => { const e = t * t * (3 - 2 * t); stand(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e); }, ok)) || ctx.at !== 2) return;
      draw(key, st.seen, true);
      if (key === "11" && four.get(key).t === WANT) ctx.done("both");
      if (st.seen.length === 4) ctx.done("tour");
      tell(key, fresh && st.seen.length === 4);
    };

    /* ------------------------------------------------ 後半: 同じ部屋に、相談を置く */
    const G = 88, noteNo = h("b"), noteText = h("p"), note = h("div.l-lora-note", { "aria-live": "polite" }, noteNo, noteText);
    const doors = Object.fromEntries(ROOMS.map((key) => { const { x, y } = spot(key, G), box = h("span.tags"), b = h("button.l-lora-door", { type: "button", onclick: () => put1(key) }, h("b", { class: WAYS[key].length > 8 ? "tight" : null }, WAYS[key]), box), HH = 2 * G + GAP + 38; b.style.cssText = `left:${(x / 351) * 100}%;top:${(y / HH) * 100}%;width:${(RW / 351) * 100}%;height:${(G / HH) * 100}%`; return [key, { b, box }]; }));
    const desk = h("div.l-lora-desk", note, h("div.l-lora-net", M.sketch(351, 2 * G + GAP + 38, { label: "4つの部屋。上は知識が足りないとき、右は答え方がそろわないとき" }, plan(G, true)), ROOMS.map((k) => doors[k].b)));
    /** 置いた枚数 st.put と、いま外した部屋 miss から、机の上を描く */
    const lay = (miss) => {
      const n = st.put || 0, x = NOTES[n];
      noteNo.textContent = x ? `相談 ${n + 1}/${NOTES.length}` : "相談"; noteText.textContent = x ? x.t : "5枚とも置けました。部屋を押すと、選ぶ目安を読めます。";
      note.classList.toggle("miss", !!miss);
      for (const k of ROOMS) { put(doors[k].box, NOTES.slice(0, n).filter((y) => y.at === k).map((y) => h("i", y.name, y === NOTES[n - 1] && !miss && M.maru())), k === miss && M.maru(false)); doors[k].b.classList.toggle("miss", k === miss); }
      ctx.count("place", `${n}/${NOTES.length}`);
    };
    const put1 = (key) => {
      if (ctx.at !== 3) return;
      const x = NOTES[(st.put ||= 0)];
      if (!x) return ctx.result(h("i", WHEN[key][0]), WHEN[key][1]);
      if (key !== x.at) { lay(key); return ctx.result(x.why[key]); }
      st.put++; lay();
      if (st.put === NOTES.length) ctx.done("place");
      ctx.result(h("i", x.name), x.why[key]);
    };

    const main = F.scene("lora-choose", lab, desk), sum = h("div.l-lora-fig"), el = h("div", main, sum);
    const said = () => {
      const v = four.get("01"), hit = (ctx.guess("only") === 0) === !v.fact, b = h("b", `「${v.t.replace(/。$/, "")}」`);
      if (hit) ctx.result("予想どおり、", b, "です。差分が変えたのは、口調だけです。"); else ctx.result("仕事は直らず、", b, "です。この差分が教えたのは、口調だけです。");
    };
    return {
      el,
      async to(i) {
        ++turn;
        main.hidden = i === 4; sum.hidden = i !== 4; lab.hidden = i > 2; desk.hidden = i !== 3;
        if (i === 0) draw("00", ["00"]);
        if (i === 1) { if (ctx.guess("only") == null) draw("00", ["00"]); else { draw("01", ["00", "01"]); said(); } }
        if (i === 2) { st.seen ??= ["00", "01"]; draw(spotOf(), st.seen, true); }
        if (i === 3) lay();
        if (i === 4) put(sum, plot());
      },
      async pick() {
        const me = ++turn, ok = live(me), a = spot("00", H), b = spot("01", H);
        draw("00", ["00"]); add.setAttribute("aria-pressed", "true");
        if (!(await glide(900, (t) => { const e = t * t * (3 - 2 * t); stand(a.x + (b.x - a.x) * e, a.y); }, ok))) return;
        draw("01", ["00", "01"]); said();
      },
    };
  };

  /** まとめの図: 4つの部屋の、手段の名前と、その手段での豆LLMの答え。左下は、プロンプトを直して試した答えではないので、答えを書かずに「まず、ここから」とする */
  const plot = () => {
    const H = 62, P = M.pen("lora-plot");
    return h("div.l-lora-net", M.sketch(351, 2 * H + GAP + 38, { label: "まずプロンプトを直す。知識が足りないときは資料を渡す。答え方がそろわないときはファインチューニング。両方もできる" }, plan(H, true),
      ROOMS.map((key) => { const { x, y } = spot(key, H); return s("g", { class: cx("l-lora-room open", key === "11" && "here") }, s("rect", { class: "room", x, y, width: RW, height: H, rx: 5 }), M.stroke(P.rect(x, y, RW, H, 0.8), "wall"), s("text", { class: cx(WAYS[key].length > 8 && "tight tick"), x: x + RW / 2, y: y + 26, "text-anchor": "middle" }, WAYS[key]), s("text", { class: key === "00" ? "ai tick" : "shu tick", x: x + RW / 2, y: y + 48, "text-anchor": "middle" }, key === "00" ? "まず、ここから" : four.get(key).t)); })));
  };

  M.css("lora", `
.l-lora-rail { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
.l-lora-rail[hidden] { display: none; }
.l-lora-live { touch-action: pan-y; cursor: ew-resize; -webkit-user-select: none; user-select: none; }
.l-lora-net, .l-lora-fig { position: relative; width: 100%; max-width: 460px; margin-inline: auto; }
.l-lora-net > svg, .l-lora-fig > svg { width: 100%; height: auto; }
.l-lora-net text, .l-lora-fig text { font: 600 var(--fs-note) var(--head); fill: var(--ink); }
.l-lora-net :is(text, tspan):not(.halo), .l-lora-fig :is(text, tspan):not(.halo) { stroke: none; }
.l-lora-net text.tick, .l-lora-fig text.tick { font-size: var(--fs-tick); }
.l-lora-net text.soft, .l-lora-fig text.soft { fill: var(--ink2); }
.l-lora-net text.shu, .l-lora-fig text.shu { fill: var(--shu-ink); }
.l-lora-net text.ai, .l-lora-fig text.ai { fill: var(--ai); }
.pen-svg path.cells { stroke: none; }
.l-lora-base path { fill: var(--pencil2); }
.l-lora-film path { fill: var(--shu); }
.l-lora-lock rect { fill: var(--pencil2); }
.l-lora-lock path { stroke: var(--pencil2); stroke-width: 1.8; }
.l-lora-chip { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.6; }
.l-lora-tab rect { fill: var(--ai); }
.l-lora-tab .tri { fill: var(--ai); stroke: none; }
.l-lora-net .l-lora-tab text { font: 700 var(--fs-note) var(--head); fill: var(--on-ai); }
.l-lora-net:not(.l-lora-live, :has(> .l-lora-live)) .l-lora-tab .tri { display: none; }
.l-lora-net:not(.l-lora-live, :has(> .l-lora-live)) .l-lora-tab rect { fill: var(--sheet); }
.l-lora-net:not(.l-lora-live, :has(> .l-lora-live)) .l-lora-tab text { fill: var(--ink2); }
.l-lora-net:has(input:focus-visible) .l-lora-tab rect { outline: 3px solid var(--ai); outline-offset: 2px; }
.l-lora-net g.off .l-lora-chip { stroke-dasharray: 4 3; }
.l-lora-net g.off .l-lora-film { opacity: .35; }
.l-lora-paper { box-sizing: border-box; width: 100%; max-width: 460px; margin: 6px auto 0; padding: 4px 0; border: 1.6px solid var(--shu); border-radius: var(--wob-s); background: var(--sheet); overflow: hidden; }
.l-lora-row { display: flex; justify-content: flex-end; margin: 0; font: 400 var(--fs-note)/23px var(--text); white-space: nowrap; color: var(--ink); min-height: 23px; }
.l-lora-row[hidden] { display: none; }
.l-lora-row.long { font-size: var(--fs-tick); letter-spacing: -.04em; }
.l-lora-row i { flex: none; width: 24px; padding-left: 8px; }
.l-lora-row i .maru { display: block; width: 17px; height: 17px; margin-top: 3px; }
.l-lora-row i .maru path { stroke-width: 7; }
.l-lora-row i:empty { display: none; }
.l-lora-row em { flex: 1; padding-left: 6px; font: 600 var(--fs-tick)/23px var(--head); color: var(--ink2); }
.l-lora-row em:empty { display: none; }
.l-lora-row b { box-sizing: border-box; padding: 0 9px 0 0; font-weight: 400; text-align: right; transition: background-color .18s, color .18s; }
.l-lora-row.on b { width: 94px; padding-left: 5px; background: var(--shu); color: var(--sheet); font-weight: 700; }
.l-lora-row.odd span { text-decoration: underline wavy var(--shu) 1.3px; text-underline-offset: 3px; }
.l-lora-total { display: flex; justify-content: flex-end; align-items: baseline; gap: 14px; margin: 2px 0 0; padding: 2px 10px 0 8px; border-top: 1.4px solid var(--shu); font: 600 var(--fs-note)/26px var(--head); }
.l-lora-total[hidden] { display: none; }
.l-lora-total .what { margin-right: auto; color: var(--ink2); }
.l-lora-total b { font: 700 var(--fs-lead)/26px var(--mono); color: var(--shu-ink); }
.l-lora-total b.was { color: var(--ink); }
.l-lora-three .sheet { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.5; }
.l-lora-three .band { fill: var(--shu); }
@container stage (min-width: 480px) { .l-lora-row, .l-lora-row em { font-size: var(--fs-body); line-height: 27px; } .l-lora-row.on b { width: 100px; } .l-lora-row i .maru { margin-top: 5px; } }
@container stage (max-width: 330px) { .l-lora-paper { margin-top: 2px; padding: 2px 0; } .l-lora-row, .l-lora-row em { line-height: 21px; min-height: 21px; } .l-lora-row i .maru { margin-top: 2px; } }
@media (prefers-reduced-motion: reduce) { .l-lora-row b { transition: none; } }

/* 2節: 左の帯と上の帯から作る表 */
.l-lora-loom { --p: 44px; --g: 9px; position: relative; display: grid; grid-template-columns: calc(var(--p) + var(--g)) repeat(6, var(--p)); grid-template-rows: calc(var(--p) + var(--g)) repeat(6, var(--p)); width: max-content; margin-inline: auto; }
.l-lora-loom[hidden], .l-lora-real[hidden] { display: none; }
.l-lora-bit { position: relative; display: flex; gap: 3px; width: var(--p); height: var(--p); padding: 2px; border: 0; background: none; cursor: pointer; }
.l-lora-bit:nth-of-type(n+7) { flex-direction: column; }
.l-lora-bit:disabled { cursor: default; }
.l-lora-bit i { flex: 1 1 0; border: 1.8px solid var(--pencil2); border-radius: 5px; background: var(--sheet); transition: flex-grow .35s var(--ease), background-color .18s; }
.l-lora-loom:not(.two) .l-lora-bit i + i { flex: 0 0 0; border: 0; margin: 0 0 0 -3px; }
.l-lora-bit i.on { border-color: var(--pencil); background: var(--pencil); }
.l-lora-loom.live .l-lora-bit i { border-color: var(--ai); }
.l-lora-loom.live .l-lora-bit i.on { background: var(--ai); }
.l-lora-loom.live .l-lora-bit:hover i:not(.on) { background: var(--ai-wash); }
.l-lora-loom.two .l-lora-bit i.on { border-color: var(--shu); background: var(--shu); }
.l-lora-loom.two .l-lora-bit i + i.on { background: var(--hatch-shu); }
.l-lora-bit:focus-visible { outline: 3px solid var(--ai); outline-offset: 0; border-radius: 6px; }
.l-lora-spot { position: relative; box-sizing: border-box; margin: 1px; border: 1px solid var(--line); background: var(--sheet); transition: background-color .18s; }
.l-lora-spot.a { border-color: var(--shu); background: var(--shu); }
.l-lora-spot.b { border-color: var(--shu); background: var(--hatch-shu), var(--sheet); }
.l-lora-spot.dot::after { content: ""; position: absolute; inset: 0; width: 10px; height: 10px; margin: auto; border-radius: 50%; background: var(--pencil); }
.l-lora-spot.a.dot::after { background: var(--sheet); }
.l-lora-spot.b.dot::after { box-shadow: 0 0 0 3px var(--sheet); }
.l-lora-beam { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.l-lora-beam path.halo { stroke: var(--sheet); stroke-width: 6; }
.l-lora-beam path:not(.halo) { stroke-width: 2.6; }
.l-lora-used { fill: var(--shu); }
.l-lora-real { display: block; container-type: inline-size; }
.l-lora-slip { position: absolute; right: 0; top: 0; width: 34%; margin: 0; padding: 1.4cqi 0; }
.l-lora-slip .l-lora-row span { -webkit-mask-image: linear-gradient(to left, #000 calc(100% - 20px), transparent); mask-image: linear-gradient(to left, #000 calc(100% - 20px), transparent); min-width: 0; overflow: hidden; direction: rtl; }
.l-lora-slip .l-lora-row { font-size: var(--fs-tick); line-height: 7.4cqi; min-height: 7.4cqi; }
.l-lora-slip .l-lora-row.on b { width: 78px; padding-right: 5px; }
.l-lora-slip .l-lora-row b { padding-right: 5px; }
@container stage (min-width: 480px) { .l-lora-loom { --p: 52px; --g: 12px; } }

/* 3節: 村の家。看板は答えた仕事、窓の明かりは正しい答え */
.l-lora-town { position: relative; }
.l-lora-town > svg { width: 100%; height: auto; }
.l-lora-wait .job, .l-lora-wait .pane, .l-lora-wait .num2 { opacity: .35; }
.l-lora-town .wall { fill: var(--sheet); stroke: none; }
.l-lora-town .roof { fill: var(--wash); stroke: none; }
.l-lora-town .board { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.4; transition: fill .15s; }
.l-lora-town .wrong .board { fill: var(--pencil); stroke: var(--pencil); } /* 間違いは、4章・6章と同じ、灰のべた塗り */
.l-lora-town text.job { font-size: var(--fs-tick); fill: var(--shu-ink); }
.l-lora-town text.job.tight { letter-spacing: -.05em; }
.l-lora-town text.job.lead { font-size: var(--fs-lead); }
.l-lora-town .wrong text.job { fill: var(--sheet); }
.l-lora-town .pane { fill: var(--cell); stroke: var(--pencil2); stroke-width: 1; transition: fill .15s; }
.l-lora-town .pane.lit { fill: var(--oudo); stroke: var(--oudo); }
.l-lora-town text.on { fill: color-mix(in srgb, var(--oudo) 16%, black); }
.l-lora-town text.num2 { font: 700 var(--fs-title)/1 var(--mono); }
.l-lora-town text.num2 .tick { font: 600 var(--fs-note)/1 var(--head); }
.l-lora-town .sheet1 .main1 { fill: none; stroke: var(--pencil2); stroke-width: 1.2; stroke-dasharray: 3 2.5; }
.l-lora-town .sheet1 .ln { display: none; }
.l-lora-town .sheet1.given .main1 { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 1.6; stroke-dasharray: none; }
.l-lora-town .sheet1.given .ln { display: inline; stroke: var(--ai); stroke-width: 1.3; }
.l-lora-town .more1 { display: none; }
.l-lora-town .mix .more1 { display: inline; fill: none; stroke: var(--pencil2); stroke-width: .9; }
.l-lora-town .mix.given .more1 { fill: var(--ai); stroke: var(--ai); }
.l-lora-hamlet { max-width: 330px; }
.l-lora-track { position: absolute; left: 29%; right: 0; top: 0; height: 22%; }
.l-lora-plug { position: absolute; left: 31.6%; top: 22%; width: 46px; height: 46px; padding: 6px; border: 0; background: none; cursor: pointer; }
.l-lora-plug[hidden] { display: none; }
.l-lora-plug:disabled { cursor: default; }
.l-lora-plug .l-lora-film { opacity: var(--n); }
.l-lora-plug:enabled .l-lora-chip { stroke: var(--ai); stroke-width: 2.6; }
.l-lora-plug[aria-pressed="false"] .l-lora-chip { stroke-dasharray: 4 3; }
.l-lora-plug:focus-visible { outline: 3px solid var(--ai); outline-offset: -2px; border-radius: 9px; }

/* 4節: 4つの部屋 */
.l-lora-map[hidden], .l-lora-desk[hidden] { display: none; }
.l-lora-room .room { fill: var(--sheet); stroke: none; transition: fill .2s; }
.l-lora-room.here .room { fill: var(--shu-wash); }
.l-lora-room .wall { stroke: var(--pencil2); stroke-dasharray: 5 5; stroke-width: 1.4; }
.l-lora-room.open .wall { stroke: var(--pencil); stroke-dasharray: none; stroke-width: 1.8; }
.l-lora-net text.said { font: 700 var(--fs-body) var(--text); fill: var(--shu-ink); }
.l-lora-net .goal text.said { fill: var(--ink2); }
.l-lora-map .maru path { stroke-width: 7; }
.l-lora-sw { position: absolute; display: grid; justify-items: center; align-items: center; padding: 3px; border: 2px dashed var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); font: 700 var(--fs-tick)/1.2 var(--head); cursor: pointer; }
.l-lora-sw svg { width: 32px; height: 32px; }
.l-lora-sw.doc { left: 0; top: 30%; width: 14.8%; height: 23%; }
.l-lora-sw.add { left: 42%; bottom: 0; width: 31%; height: 16.2%; min-height: 46px; grid-auto-flow: column; justify-content: center; gap: 8px; }
.l-lora-sw[aria-pressed="true"] { border-style: solid; background: var(--ai-wash); }
.l-lora-sw[aria-pressed="false"] svg { opacity: .5; }
.l-lora-sw:disabled { border-color: var(--pencil2); color: var(--ink2); cursor: default; }
.l-lora-sw:disabled[aria-pressed="true"] { border-color: var(--ai); color: var(--ai); }
.l-lora-sw:focus-visible, .l-lora-door:focus-visible { outline: 3px solid var(--ai); outline-offset: 2px; }
.l-lora-sw .leaf { fill: var(--sheet); stroke: var(--ai); stroke-width: 2; stroke-linejoin: round; }
.l-lora-sw .lines { fill: none; stroke: var(--ai); stroke-width: 2; }
.l-lora-note { box-sizing: border-box; max-width: 460px; min-height: 86px; margin: 0 auto 10px; padding: 7px 12px 8px; border: 1.8px solid var(--pencil); border-radius: var(--wob-s); background: var(--sheet); }
.l-lora-note b { font: 700 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-lora-note p { margin: 1px 0 0; font: 500 var(--fs-note)/1.55 var(--text); color: var(--ink); word-break: auto-phrase; }
.l-lora-note.miss { animation: l-lora-shake .3s; }
@keyframes l-lora-shake { 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
.l-lora-door { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px 4px; border: 1.8px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); color: var(--ai); cursor: pointer; }
@media (hover: hover) { .l-lora-door:hover { background: var(--ai-wash); } }
.l-lora-door > b { font: 700 var(--fs-note)/1.3 var(--head); white-space: nowrap; }
.l-lora-net text.tight, .l-lora-door > b.tight { font-size: var(--fs-tick); font-feature-settings: "palt"; letter-spacing: 0; }
@container stage (max-width: 330px) { .l-lora-door > b { font-size: var(--fs-tick); } }
.l-lora-door .tags { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px; }
.l-lora-door .tags i { position: relative; padding: 0 7px; border: 1.4px solid var(--pencil); border-radius: 3px; background: var(--sheet); font: 500 var(--fs-tick)/21px var(--text); color: var(--ink); white-space: nowrap; }
.l-lora-door .tags > .maru { width: 26px; height: 26px; }
.l-lora-door .tags i .maru { position: absolute; right: -13px; top: -7px; width: 24px; height: 24px; }
.l-lora-door .tags i .maru path { stroke-width: 6; }
`);

  M.lesson("lora", {
    keywords: ["LoRA", "アダプター", "破滅的忘却"],
    goals: [
      "元の重みを変えずに答え方を変える仕組み（LoRA）を説明できる",
      "新しいことだけを教え込むと何が起きるかと、その防ぎ方を説明できる",
      "プロンプト・資料・ファインチューニングのどれを使うか、場面に合わせて選べる",
    ],
    tomorrow: [
      "直したいのが「知識」か「答え方」かを、先に書き分ける。",
      "まずプロンプトを直し、足りないときだけ次の手段へ進む。",
      "ファインチューニングの前後で、関係のない問題も解かせて比べる。",
    ],
    steps: [
      {
        id: "tone", title: "追加の学習で、何が変わるか", figure: "元の重みに重ねる差分と、豆LLMが書いた話",
        cards: [
          { kind: "see", say: "豆LLMは、このページの中で動く小さなモデルです。上は中身の[[parameter|重み]]、下は書かせた話です。" },
          { kind: "guess", key: "change", say: "侍の口調を学んだ重み（差分）を足します。話のどこが変わるでしょう。", options: ["話のすじ", "語尾だけ", "変わらない"] },
          { kind: "touch", say: "差分を横に動かすと、足す強さが変わります。次の2つを見つけてください。", goals: [{ id: "mix", t: "語尾が混ざる強さ" }, { id: "break", t: "話が崩れる強さ" }] },
          { kind: "guess", key: "facts", say: "今度は、村人についての64問です。差分を足すと、正解の数はどうなるでしょう。", options: ["減る", "変わらない", "増える"] },
          { kind: "got", say: "元の重みは固定し、<mark>小さな差分だけを学習させる</mark>方法を、[[lora|LoRA]]と呼びます。", sub: "追加で学習させる[[finetuning|ファインチューニング]]の1つです。差分（アダプター）は外せます。", big: { as: "partly", t: "GPT-3の実験では、学習した重みは全体の約1万分の1でした（2021年）。" }, work: "学習させるなら、重みが公開されたモデルか、学習を受け付けるサービスを選びます。" },
        ],
        more: { title: "大きなモデルでは、どれくらい軽くなるか", html: "<p>2021年の論文は、重み1,750億個のGPT-3で試しました。重みを全部学習し直す場合に比べ、学習に使うGPUのメモリは1.2TBから350GBへ、約3分の1に減りました。減り方は、モデルや設定によります。使うときは、元のモデルも要ります。重みが非公開なら、提供元で学習させます。OpenAIは、その一般向けの受付を2026年12月に終えました。</p><p>元の重みを粗い数に丸め（[[quantization|量子化]]）、差分だけを学ぶQLoRAという方法もあります。2023年の論文では、重み650億個のモデルを、48GBのGPU 1枚で学習させました。</p>" },
        scene: toneScene,
      },
      {
        id: "rank", title: "細い帯で、大きな表を作る", figure: "左の帯と上の帯から作る表", deep: true,
        cards: [
          { kind: "see", say: "差分の作り方です。左の帯と上の帯の両方が塗ってあるマスに、色が付きます。" },
          { kind: "touch", say: "帯のマスを押して、点のあるマスだけに色を付けてください。", goals: [{ id: "match", t: "点の模様にそろえる" }] },
          { kind: "guess", key: "pairs", say: "今度は市松模様です。左と上の帯が1組あれば、作れるでしょうか。", options: ["1組で作れる", "2組要る", "6組要る"] },
          { kind: "touch", say: "豆LLMの差分の1枚は、帯4組です。組を減らして、口調が戻る所を見つけてください。", goals: [{ id: "thin", t: "口調が戻る組の数" }] },
          { kind: "got", say: "LoRAが学習するのは、<mark>細い帯の組だけ</mark>です。組の数を[[rank|ランク]]と呼びます。", sub: "帯の重みの数は、表の12分の1です。", big: { as: "partly", t: "小さなランクでは、重み全部を学習させるより覚えにくく、ほかは忘れにくい結果でした（2024年）。" }, work: "ランクは小さめから試し、教えたことが身につかなければ上げます。" },
        ],
        more: { title: "差分だけだと、全体を学習し直すのに負けるのか", html: "<p>条件によります。2024年の研究は、重み70億個のLlama 2にプログラムと数学を教えました。よく使われる小さなランクのLoRAは、全体を学習し直す場合より、教えた課題の成績がかなり低く、ほかの課題の成績は落ちにくくなりました。</p><p>2025年のThinking Machinesの記事（査読なし）では、注意機構以外にも差分を付け、指示への答え方や筋道の立て方を教える小〜中規模のデータで学ばせると、全体を学習し直す場合と並びました。データがLoRAの受け止められる量を超えると、劣りました。</p>" },
        scene: rankScene,
      },
      {
        id: "forget", title: "1つだけ教えると、どうなるか", figure: "村の12軒の看板と、窓の明かり",
        cards: [
          { kind: "see", say: "看板は、豆LLMが答えた仕事です。正男の仕事だけ、間違えています。" },
          { kind: "guess", key: "town", say: "「正男は大工」とだけ12回教えます。ほかの12軒はどうなるでしょう。", options: ["そのまま", "数軒が大工", "全部大工"] },
          { kind: "touch", say: "回数を戻して、正男だけが直る所を探してください。差分は、押すと外せます。", goals: [{ id: "stop", t: "正男だけが直る回数" }, { id: "off", t: "差分を外して戻す" }] },
          { kind: "guess", key: "review", say: "今度は毎回、12軒の問題も3問ずつ混ぜます。残る明かりは、どれくらいでしょう。", options: ["全部", "ほとんど", "半分くらい"] },
          { kind: "got", say: "1つだけ教え込むと、<mark>ほかを忘れる</mark>ことがあります。[[forgetting|破滅的忘却]]と呼びます。", sub: '早めに止めるか、<span class="keep">復習を混ぜると、</span><span class="keep">忘れる量を</span><span class="keep">減らせます。</span>', big: { as: "partly", t: "重み10億〜70億個のモデルでも、忘れることが確かめられています（2023年）。" }, work: "ファインチューニングの前後で、教えていない問題も解かせて比べます。" },
        ],
        more: { title: "大きなモデルで確かめた研究", html: "<p>重み約10億〜70億個のモデルに、5つの課題を順に教えた実験があります。すると、元からある知識や読み取りの力が落ちました。重み71億個のBLOOMZでは、知識の試験の点が33.1から25.6に下がりました。</p><p>モデルが知らない事実を教え、資料を見ずに答えさせた2024年の研究では、覚えるにつれて、事実と違うことを言う傾向が強まりました。早めに学習を止めると、害はほとんど見られませんでした。2023年には、悪意のないデータで学習させただけでも、安全のための振る舞いが弱まることがあると報告されました。</p>" },
        scene: forgetScene,
      },
      {
        id: "choose", title: "足りないのは、知識か答え方か", figure: "資料と差分で分かれる、4つの部屋",
        cards: [
          { kind: "see", say: "正男の仕事を、正しく「ござる」で答えさせます。いまの答えは、左下です。" },
          { kind: "guess", key: "only", say: "口調の差分だけを足すと、豆LLMは何と答えるでしょう。", options: ["画家でござる", "大工でござる"] },
          { kind: "touch", say: "資料と差分を押して、右上の答えを出し、4つの部屋を見比べてください。", goals: [{ id: "both", t: "右上の答えを出す" }, { id: "tour", t: "4部屋を見比べる" }] },
          { kind: "touch", say: "今度は仕事の相談です。合う手段の部屋を押して、5枚を置き分けてください。", goals: [{ id: "place", t: "5枚を置き分ける" }] },
          { kind: "got", say: "<mark>変わる知識は資料で渡し</mark>（[[rag|RAG]]）、<mark>答え方はファインチューニングで変えます</mark>。", sub: "迷ったら、まずプロンプトを直します。", big: { as: "same", t: "MicrosoftやOpenAIの公式文書も、この使い分けを勧めています（2026年12月）。" }, work: "足りないのが知識か答え方かを、先に書き出してから手段を選びます。" },
        ],
        more: { title: "資料と追加の学習を、同じ問題で比べた研究", html: "<p>2024年の研究は、文章をそのまま学習させる方法と、検索して渡す方法を比べました。Mistral 7Bに、学習よりあとの出来事を選択式で尋ねると、正答率は、何もしないと48%、追加の学習で50%、資料を渡すと88%でした。質問と答えの組で学習させると資料を渡す方法を上回った、という2026年の報告もありますが、学習には、試験と同じ出来事から作った問いを使っています。</p><p>大きなモデルの答えを手本にして、小さなモデルを育てる方法もあります。[[distillation|蒸留]]と呼びます。</p>" },
        scene: chooseScene,
      },
    ],
    quiz: [
      {
        id: "village", type: "tap", layout: "col", q: "正男を「大工」に直すため、復習を混ぜて教えました。できた差分は、どれですか。",
        note: "それぞれ別の差分を足した村です。窓の明かりは、ほかの12軒の正しい答えです。1つ押してください。",
        parts: [
          { fig: () => hamlet("画家", () => true), name: "正男は画家のまま。ほかの12軒は明るい", why: "教え足りない差分です。ほかの答えは残っていますが、直したかった正男が、まだ間違っています。" },
          { fig: () => hamlet("大工", (k, a) => k === 8 && a === 0), name: "正男は大工。ほかの12軒は、ほとんど暗い", why: "正男の問題だけを教えた差分です。正男は直りましたが、ほかの答えがほとんど失われました。" },
          { fig: () => hamlet("大工", (k, a) => !(k > 9 && a === 0)), name: "正男は大工。ほかの12軒も、ほとんど明るい", ok: true, why: "正男が直り、ほかの明かりもほとんど残っています。前にできた問題を混ぜると、忘れる量を減らせます。" },
        ],
      },
      {
        id: "undo", type: "choice", q: "LoRAで変えた口調を、元に戻したくなりました。どうしますか。",
        options: [
          { t: "足した差分を、モデルから外す", ok: true, why: "元の重みは固定したままです。差分を外せば、足す前と同じ答えに戻ります。" },
          { t: "元のモデルを、はじめから学習し直す", why: "元の重みは、1つも書きかえていません。差分を外すだけで戻ります。" },
          { t: "元の口調の差分を、もう1枚足す", why: "元の重みは変わっていません。いまの差分を外すだけで、確実に戻ります。" },
          { t: "戻せないので、別のモデルに替える", why: "差分は付け外しできます。強さを0にすると、豆LLMの話は元に戻りました。" },
        ],
      },
      {
        id: "consult", type: "choice", q: "「社内の資料を学習させ、正確に答えさせたい」と相談されました。まず、何を勧めますか。",
        options: [
          { t: "関係する資料を探し、質問といっしょに渡す", ok: true, why: "足りないのは知識です。RAGなら、資料を差し替えれば中身が新しくなり、どの文書をもとにしたかも確かめられます。" },
          { t: "資料をまとめて学習させ、質問だけを渡す", why: "事実を正確に覚えさせるのは難しく、関係のない答えまで変わることがあります。" },
          { t: "差分だけを学習させ、忘れる心配をなくす", why: "この章で学習させたのも差分だけでしたが、教えていない12軒の答えが変わりました。" },
          { t: "差分を足す強さを上げ、しっかり覚えさせる", why: "強くしすぎると、口調だけでなく、話の中身まで崩れました。知識が増えるわけでもありません。" },
        ],
      },
      {
        id: "tools", type: "sort", q: "次の困りごとに、合う手段を選んでください。", bins: ["プロンプト", "資料を渡す", "学習させる"],
        items: [
          { t: "表の列が毎回変わる。指示は「表で」だけ", bin: 0, why: "列の名前と順番を、指示に書き足します。例を1つ添えるのも役に立ちます。" },
          { t: "今週の在庫数を、答えに使わせたい", bin: 1, why: "変わり続ける情報は、最新のものを渡します。" },
          { t: "例を付けて頼んでも、文体がそろわない", bin: 2, why: "指示しても答え方がそろわない場面です。手本を集めて、ファインチューニングを考えます。" },
          { t: "公開前の製品の仕様を、答えさせたい", bin: 1, why: "モデルが学習で見ていない事実です。仕様書を渡します。" },
        ],
      },
    ],
    explain: {
      prompt: "同僚に「うちの文書でLoRAをすれば、社内のことに何でも答えるAIになるよね」と言われました。2〜3文で答えてください。",
      points: [
        "LoRAは、元の重みを固定し、足す小さな差分だけを学習させるファインチューニングの方法",
        "口調や書式をそろえるのに向く。新しいことだけを教え込むと、前にできたことを忘れることがある",
        "社内の情報や変わる情報は、資料を探して渡す（RAG）。両方を組み合わせてもよい",
      ],
      model: "LoRAは、元の重みに足す小さな差分だけを学習させるファインチューニングの方法で、口調や書式をそろえるのに向いています。事実を教え込むのは苦手で、前に答えられたことまで間違えるようになることがあります。社内の情報は資料を探して渡し、それでも答え方がそろわないときに、差分を組み合わせるのがよいと思います。",
    },
    sources: [
      { t: "Hu ほか（2021）, LoRA: Low-Rank Adaptation of Large Language Models", u: "https://arxiv.org/abs/2106.09685" },
      { t: "Dettmers ほか（2023）, QLoRA: Efficient Finetuning of Quantized LLMs", u: "https://arxiv.org/abs/2305.14314" },
      { t: "Biderman ほか（2024）, LoRA Learns Less and Forgets Less", u: "https://openreview.net/forum?id=aloEru2qCG" },
      { t: "Schulman ほか, Thinking Machines Lab（2025）, LoRA Without Regret", u: "https://thinkingmachines.ai/blog/lora/" },
      { t: "Luo ほか（2023）, An Empirical Study of Catastrophic Forgetting in Large Language Models During Continual Fine-tuning", u: "https://arxiv.org/abs/2308.08747" },
      { t: "Gekhman ほか（2024）, Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations?", u: "https://aclanthology.org/2024.emnlp-main.444/" },
      { t: "Qi ほか（2023）, Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To", u: "https://arxiv.org/abs/2310.03693" },
      { t: "Ovadia ほか（2024）, Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs", u: "https://aclanthology.org/2024.emnlp-main.15/" },
      { t: "Yang ほか（2026）, Fine-Tuning vs. RAG for Multi-Hop Question Answering with Novel Knowledge", u: "https://arxiv.org/abs/2601.07054" },
      { t: "Microsoft Learn, Retrieval augmented generation (RAG) and indexes in Microsoft Foundry（資料とファインチューニングの使い分け）", u: "https://learn.microsoft.com/en-us/azure/foundry/concepts/retrieval-augmented-generation" },
      { t: "OpenAI, Optimizing LLM Accuracy（プロンプト・検索・ファインチューニングの選び方）", u: "https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy" },
    ],
  });
})((globalThis.Mame ??= {}));
