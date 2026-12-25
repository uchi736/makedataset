/* 図の部品、その2。何章にもわたって使う、操作のある図。色・面・線の決まりは fig.js と同じ。見た目は css/figset.css。

     fig.lane    枠つきの段。2つのモデルや条件を、上下に並べて比べる
     fig.papers  並べた紙。モデルが書いた文章を、読み比べる
     fig.desk    仕分けの机。札を1枚ずつ見て、入れる箱を押す
     fig.line    鉛筆の折れ線
     fig.tally   点の集計。1回の結果が、点1つ
     fig.blocks  積み木。プロンプトを、部品で組み立てる
     fig.stack   積み上げの帯。量の内訳 (トークン、料金、メモリ、時間)
     fig.cells   マスの並び。1マスが1問 (または、重み1個)
     fig.marks   丸つけの表。行と列のある答案
     fig.map     地図。近い所にある言葉ほど、使われ方が似ている
     fig.koma    コマ割り。手順を、番号つきのコマで見せる
     fig.talk    会話の吹き出し

   どれも { el, … } を返す。el を舞台に置き、set で中身を入れかえる (同じ図が、カードの進みに合わせて変わる)。
   つまみは ui.slider を使う。押すボタンは fig.push (舞台の中) か ctx.tools (カードの中)。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, ui, fig } = M;
  const nodes = (kids) => kids.flat(3).filter((k) => k != null && k !== false).map((k) => (k && k.el) || k);
  const maru = (ok) => (ok == null ? null : M.maru(ok));

  /* ------------------------------------------------ 枠つきの段 */

  /** 枠つきの段。2つを上下に並べて比べる。
        const a = fig.lane({ name: "豆LLM", sub: "事前学習だけ", side: "そのまま渡す", bean: true }, strip, reply);
          name: 見出し / sub: 添え書き / side: 右端の小さな字 / bean: 真なら豆の印 / tone: "shu" で朱の枠、"ai" で藍の枠
        a.set(…中身) / a.sub("…") / a.side("…") / a.on(true)  注目しているほうの枠を太くする */
  fig.lane = ({ name, sub = "", side = "", bean = false, tone = "" }, ...kids) => {
    const note = h("small", sub), right = h("span.f-lane-side", side), body = h("div.f-lane-in", nodes(kids));
    const el = h("section.f-lane", { class: tone || null, "aria-label": name + (sub ? `（${sub}）` : "") }, h("p.f-lane-head", bean && M.bean(), h("b", name), note, right), body);
    return { el, body, set(...k) { put(body, nodes(k)); }, sub(t) { note.textContent = t; }, side(t) { put(right, t); }, on(v) { el.classList.toggle("on", !!v); } };
  };

  /* ------------------------------------------------ 並べた紙 */

  /** 並べた紙。モデルが書いた文章を、読み比べる。
        const ps = fig.papers({ cols: 2, lines: 4, onPick: (i) => {} });
        ps.set([{ name, text, note, tone, hot, dim, mark }])
          name: 紙の見出し (8字まで。省ける) / text: 文字か、要素の並び (違う所を h("mark", …) で示せる) / note: 右上の小さな字 (数など)
          tone: 省くと朱 (モデルが書いた) / "ai" 人が書いた / "ink" 比べる相手
          hot: 注目 (選んだ紙) / dim: 薄く / mark: true 丸・false ばつ
        cols: 横に並べる数 (1か2) / lines: 見せる行の数 (長い文は止める) / onPick を渡すと、紙が押せる */
  fig.papers = ({ cols = 2, lines = 4, onPick, label = "並べた文章" } = {}) => {
    const el = h("div.f-papers", { role: "group", "aria-label": label, style: { "--cols": cols, "--lines": lines } });
    const set = (list) => {
      const had = [...el.children].indexOf(document.activeElement);
      put(el, list.map((x, i) => h(onPick ? "button.f-paper" : "div.f-paper", { type: onPick ? "button" : null, class: [x.tone || "shu", x.hot && "hot", x.dim && "dim"].filter(Boolean).join(" "), "aria-pressed": onPick ? String(!!x.hot) : null, onclick: onPick ? () => onPick(i) : null },
        (x.name || x.note) && h("span.f-paper-head", h("b", x.name), x.note && h("small", x.note)), h("span.f-paper-text", x.text), maru(x.mark))));
      if (had >= 0 && onPick) el.children[had]?.focus({ preventScroll: true });
    };
    return { el, set, get items() { return [...el.children]; } };
  };

  /* ------------------------------------------------ 仕分けの机 */

  /** 仕分けの机。札を1枚ずつ見て、入れる箱を押す。
        const desk = fig.desk({
          cards: [{ t: "社長の誕生日を聞く", s: "社長の誕生日", bin: 1, why: "…" }],
              t: 札の文 (34字まで) / s: まとめで使う短い名前 (14字まで。省くと t) / bin: 正しい箱の番号。いくつかよいなら並び。正しい答えがないなら null / why は onSort で使う
          bins: ["そのまま使う", "確かめて使う"],      2〜4個。1つ8字まで
          onSort: ({ card, i, bin, ok }) => {},       1枚入れるたびに。ctx.result で理由を伝える
          onEnd: (合っていた数, 全部の数) => {} });
        desk.picks     入れた箱の番号の並び。desk.reset(並び) で、その続きから出し直せる (画面を行き来して戻ったとき)
        desk.reset() / desk.count 入れた数 / desk.right 合っていた数
        desk.fill()    全部を正しい箱に入れた、まとめの表を出す (「分かる」カードで使う) */
  fig.desk = ({ cards, bins, onSort = () => {}, onEnd = () => {} }) => {
    const now = h("div.f-desk-now"), list = h("ul.f-desk-list", { hidden: true });
    const good = (c, b) => (c.bin == null ? null : [c.bin].flat().includes(b));
    let put1 = [];
    const boxes = bins.map((t, b) => { const pile = h("span.f-bin-pile", { "aria-hidden": "true" }); const e = h("button.f-bin", { type: "button", onclick: () => drop(b) }, pile, h("b", t)); e.pile = pile; return e; });
    const row = h("div.f-desk-bins", { role: "group", "aria-label": "入れる箱", style: { "--n": bins.length } }, boxes);
    const el = h("div.f-desk", now, row, list);
    const paint = (fresh) => {
      const i = put1.length, end = i >= cards.length;
      now.hidden = end; list.hidden = !end; row.classList.toggle("end", end);
      boxes.forEach((b) => (b.disabled = end));
      if (!end) put(now, h("p.f-desk-card", { class: fresh && !M.calm() ? "new" : null, role: "status" }, h("small", `${i + 1}/${cards.length}`), cards[i].t));
      else put(list, cards.map((c, k) => h("li", maru(put1[k].ok) || h("i"), h("span", c.s || c.t), h("b", c.bin == null ? bins[put1[k].bin] : [c.bin].flat().map((b) => bins[b]).join("か")))));
    };
    function drop(b) {
      const i = put1.length, card = cards[i];
      if (!card) return;
      const ok = good(card, b);
      put1.push({ bin: b, ok });
      boxes[b].pile.append(maru(ok) || h("i"));
      if (put1.length === cards.length) { onSort({ card, i, bin: b, ok }); paint(); onEnd(put1.filter((x) => x.ok !== false).length, cards.length); } else { onSort({ card, i, bin: b, ok }); paint(true); }
    }
    const reset = (was = []) => { put1 = was.map((b, k) => ({ bin: b, ok: good(cards[k], b) })); boxes.forEach((b) => put(b.pile)); put1.forEach((x) => boxes[x.bin].pile.append(maru(x.ok) || h("i"))); paint(); };
    reset();
    return { el, reset, fill() { reset(cards.map((c) => [c.bin ?? 0].flat()[0])); }, get picks() { return put1.map((x) => x.bin); }, get count() { return put1.length; }, get right() { return put1.filter((x) => x.ok).length; } };
  };

  /* ------------------------------------------------ 鉛筆の折れ線 */

  /** 鉛筆の折れ線。横軸と縦軸の名前は、図の中に小さく出る。
        const line = fig.line({ height: 210, x: { label: "書いたトークンの数" }, y: { label: "料金" }, series: [{ name: "育てた文章", color: "shu", pts: [[0, 6], [100, 3.2, "名前"]] }] });
        line.update({ series, now, … })     変わる項目だけを渡す
          series: color は "shu" (モデル) か "pencil" (比べる相手)。3本目から "oudo"・"midori" / dash: 真なら破線 / dots: 真なら点も打つ / line: 偽なら点だけ
                  点の3つ目に文字を置くと、その点の名札になる
          ends: 真なら、線の名前を右端に書く (凡例の代わり) / gap: [0, 1] なら、その2本のあいだを斜線で塗る
          now: 横軸の値。藍の縦線を立てる (つまみで動かしている所)
          x・y: { label, min, max, log, ticks: [数…], show: (v) => "…" } / refs: [{ y: 2.05, label: "…" }] 目安の破線
          onPick: (点, 番号, 線) => {} を渡すと、点を押して選べる / alt: 読み上げの文 */
  fig.line = (opt) => ui.chart({ height: 210, pen: true, ends: true, ...opt });

  /* ------------------------------------------------ 点の集計 */

  /** 点の集計。1回の結果が、点1つ。
        const t = fig.tally({ rows: ["大工", "漁師"], unit: "回" });   rows は空で始めてもよい (新しい結果が出ると、行が増える)
        t.add("漁師")                       点を1つ増やす
        t.set({ 大工: 3, 漁師: 5 })          まとめて置く
        t.reset(["大工"])                    消して、はじめの行に戻す
        t.hot("漁師")                        その行を、べた塗りにする (いちばん多かったもの、など)
        t.n("漁師") / t.total / t.top        その行の数 / 合わせた数 / いちばん多い行の名前
          max: 見せる行の数 (多いものから。残りは「ほか」にまとめる) / sort: 真なら、多い順に並べる */
  fig.tally = ({ rows = [], unit = "回", max = 6, sort = false, label = "結果の集計" } = {}) => {
    const el = h("div.f-tally", { role: "list", "aria-label": label }), n = new Map(), line = new Map();
    let hot = null;
    const make = (t) => { const dots = h("span.f-tally-dots", { "aria-hidden": "true" }), val = h("span.f-tally-n"), e = h("div.f-tally-row", { role: "listitem" }, h("span.f-tally-name", t), dots, val); e.dots = dots; e.val = val; return e; };
    const paint = () => {
      let list = [...n.entries()];
      if (sort) list.sort((a, b) => b[1] - a[1]);
      if (list.length > max) { const big = new Set([...list].sort((a, b) => b[1] - a[1]).slice(0, max - 1).map((x) => x[0])); const rest = list.filter((x) => !big.has(x[0])); list = [...list.filter((x) => big.has(x[0])), [`ほか${rest.length}種`, rest.reduce((a, x) => a + x[1], 0)]]; }
      const all = Math.max(1, ...list.map((x) => x[1]));
      el.style.setProperty("--dot", (all > 90 ? 5 : all > 40 ? 7 : 10) + "px");
      const now = list.map(([t, k]) => {
        if (!line.has(t)) line.set(t, make(t));
        const e = line.get(t);
        while (e.dots.children.length > k) e.dots.lastChild.remove();
        while (e.dots.children.length < k) e.dots.append(h("i"));
        e.val.textContent = k + unit; e.classList.toggle("hot", t === hot); e.setAttribute("aria-label", `${t} ${k}${unit}`);
        return e;
      });
      if (now.length !== el.children.length || now.some((e, i) => e !== el.children[i])) put(el, now); // 並びが同じなら入れ直さない (入れ直すと、前の点まで動き直す)
    };
    const reset = (r = rows) => { n.clear(); line.clear(); hot = null; r.forEach((t) => n.set(t, 0)); paint(); };
    reset();
    return { el, reset, add(t) { n.set(t, (n.get(t) || 0) + 1); paint(); }, set(o) { n.clear(); for (const [t, k] of Object.entries(o)) n.set(t, k); paint(); }, hot(t) { hot = t; paint(); }, n: (t) => n.get(t) || 0, get total() { return [...n.values()].reduce((a, x) => a + x, 0); }, get top() { return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; } };
  };

  /* ------------------------------------------------ 積み木 */

  /** 積み木。プロンプトを、部品で組み立てる。押すと、置いたり外したりできる。
        const b = fig.blocks({ items: [{ id: "who", name: "相手", text: "はじめて使う人へ。", on: false }], onChange: (id, on) => {} });
          name: 部品の名前 (8字まで) / text: 中の文 (2行まで。40字くらい) / fixed: 真なら、外せない / on: はじめから置いておく
        b.on("who") 置いてあるか / b.set("who", true) / b.text("") 置いてある部品の文をつなぐ (あいだに入れる字を渡せる) / b.lock(true) 押せなくする
        b.edit("who", "新しい文") 中の文を替える / b.items 部品の要素 (id で引く) */
  fig.blocks = ({ items, onChange = () => {}, label = "プロンプトの部品" } = {}) => {
    const on = new Map(items.map((x) => [x.id, !!(x.on || x.fixed)])), text = new Map(items.map((x) => [x.id, x.text]));
    const els = Object.fromEntries(items.map((x) => { const body = h("span.f-block-text", x.text), e = h(x.fixed ? "div.f-block.fixed" : "button.f-block", { type: x.fixed ? null : "button", onclick: x.fixed ? null : () => { flip(x.id, !on.get(x.id)); onChange(x.id, on.get(x.id)); } }, h("b", !x.fixed && h("i.f-block-sign", { "aria-hidden": "true" }), x.name), body); e.body = body; return [x.id, e]; }));
    const paint = (id) => { els[id].classList.toggle("on", on.get(id)); if (els[id].tagName === "BUTTON") els[id].setAttribute("aria-pressed", String(on.get(id))); };
    const flip = (id, v) => { on.set(id, v); paint(id); };
    items.forEach((x) => paint(x.id));
    return { el: h("div.f-blocks", { role: "group", "aria-label": label }, items.map((x) => els[x.id])), items: els, on: (id) => on.get(id), set: flip, edit(id, t) { text.set(id, t); els[id].body.textContent = t; }, text: (join = "") => items.filter((x) => on.get(x.id)).map((x) => text.get(x.id)).join(join), lock(v) { for (const e of Object.values(els)) if (e.tagName === "BUTTON") e.disabled = !!v; } };
  };

  /* ------------------------------------------------ 積み上げの帯 */

  /** 積み上げの帯。長さが量。上に名前と合計、中に内訳。
        const st = fig.stack({ show: (v) => fmt.int(v) + "トークン", legend: true });
        st.set([{ name: "10回目", note: "…", parts: [{ t: "これまでの会話", v: 900, tone: "ai" }, { t: "答え", v: 120, tone: "shu" }] }], { max, limit: { v, t } })
          tone: "ai" 渡したもの / "shu" モデルが書いたもの、モデルの重み / "ink" そのほか。面は斜線。hot: 真なら、べた塗り
          note: 合計の代わりに書く字 / max: 帯の右端の量 (省くと、いちばん長い段) / limit: 越えられない線 (メモリの大きさなど)。越えた段は、合計が太くなる
          legend: 真なら、内訳の名前を下に並べる */
  fig.stack = ({ show = (v) => fmt.int(v), legend = true, label = "内訳" } = {}) => {
    const body = h("div.f-stack-rows"), key = h("p.f-stack-key"), el = h("div.f-stack", { role: "group", "aria-label": label }, body, key);
    const live = [];
    const set = (rows, { max, limit } = {}) => {
      const sum = (r) => r.parts.reduce((a, p) => a + p.v, 0), top = max ?? Math.max(1e-9, limit?.v || 0, ...rows.map(sum));
      while (live.length > rows.length) live.pop().el.remove();
      rows.forEach((r, i) => {
        if (!live[i]) { const name = h("b"), val = h("span"), bar = h("div.f-stack-bar"), lim = h("i.f-stack-limit", { hidden: true }), e = h("div.f-stack-row", h("p", name, val), h("div.f-stack-track", bar, lim)); live[i] = { el: e, name, val, bar, lim }; body.append(e); }
        const x = live[i], all = sum(r), over = limit && all > limit.v;
        x.name.textContent = r.name || ""; x.val.textContent = r.note ?? show(all); x.el.classList.toggle("over", !!over); x.el.classList.toggle("hot", !!r.hot);
        while (x.bar.children.length > r.parts.length) x.bar.lastChild.remove();
        r.parts.forEach((p, k) => { const e = x.bar.children[k] || x.bar.appendChild(h("i")); e.className = (p.tone || "shu") + (p.hot ? " hot" : ""); e.style.width = Math.min(100, (p.v / top) * 100) + "%"; e.hidden = !(p.v > 0); });
        x.lim.hidden = !limit; if (limit) x.lim.style.left = Math.min(100, (limit.v / top) * 100) + "%";
        x.el.setAttribute("role", "img"); x.el.setAttribute("aria-label", `${r.name || ""} ${show(all)}。${r.parts.map((p) => `${p.t} ${show(p.v)}`).join("、")}${over ? "。上限を越えています" : ""}`);
      });
      const names = new Map(); for (const r of rows) for (const p of r.parts) if (p.t && !names.has(p.t)) names.set(p.t, p);
      put(key, legend && [...names.values()].map((p) => h("span", h("i", { class: (p.tone || "shu") + (p.hot ? " hot" : "") }), p.t)), limit && h("span", h("i.limit"), limit.t));
    };
    return { el, set };
  };

  /* ------------------------------------------------ マスの並び */

  /** マスの並び。1マスが1問 (または、重み1個)。押すか、矢印キーで選べる。
        const c = fig.cells({ n: 64, cols: 16, label: "64問の答案", onPick: (i) => {} });
        c.set((i) => ({ v: 0〜1, mark: true|false, tone: "shu"|"ink"|"oudo", dim }))    v: 面の濃さ / mark: 丸かばつ (答案)。濃さが0.5を超えるマスの丸は白くなる。1つの図で朱の丸と白い丸を混ぜたくないときは、濃さを0.5までに収める
        c.at(i)      選んだマス (藍の枠)。-1 で消す
        c.now        いま選んでいるマス
          gap: 何マスごとに少しあける (まとまりを見せる) */
  fig.cells = ({ n, cols = 16, gap = 0, label = "マスの並び", onPick, max = 460 } = {}) => {
    const C = 20, G = 5, X = (i) => (i % cols) * C + (gap ? Math.floor((i % cols) / gap) * G : 0), Y = (i) => Math.floor(i / cols) * C, W = X(Math.min(n, cols) - 1) + C, H = Y(n - 1) + C;
    const rect = Array.from({ length: n }, (_, i) => s("rect.c", { x: X(i) + 1, y: Y(i) + 1, width: C - 2, height: C - 2, rx: 2 })), sign = Array.from({ length: n }, () => s("path.m")), sel = s("rect.at", { width: C, height: C, rx: 3, visibility: "hidden" });
    const svg = s("svg.f-cells", { viewBox: `-1 -1 ${W + 2} ${H + 2}`, style: { maxWidth: max + "px" }, role: "img", "aria-label": label, tabindex: onPick ? "0" : null, focusable: onPick ? "true" : "false" }, rect, sign, sel);
    let now = -1;
    const at = (i) => { now = i; if (i < 0) return sel.setAttribute("visibility", "hidden"); sel.setAttribute("x", X(i)); sel.setAttribute("y", Y(i)); sel.setAttribute("visibility", "visible"); };
    const set = (f) => rect.forEach((r, i) => {
      const o = f(i) || {}, x = X(i) + C / 2, y = Y(i) + C / 2;
      r.setAttribute("class", `c ${o.tone || "shu"}${o.dim ? " dim" : ""}${o.mark === false ? " ng" : ""}`); r.style.setProperty("--v", Math.max(0, Math.min(1, o.v ?? 0)));
      sign[i].setAttribute("class", "m " + (o.mark == null ? "" : o.mark ? "ok" : "ng") + ((o.v ?? 0) > 0.5 && !o.tone ? " on" : "") + (o.dim ? " dim" : ""));
      sign[i].setAttribute("d", o.mark == null ? "" : o.mark ? `M${x + 1.5} ${y - 5}A5.200 5.200 0 1 0 ${x + 3.8} ${y - 3.3}` : `M${x - 3.8} ${y - 3.8}L${x + 3.8} ${y + 3.8}M${x + 3.8} ${y - 3.8}L${x - 3.8} ${y + 3.8}`);
    });
    if (onPick) {
      const go = (i) => { i = Math.max(0, Math.min(n - 1, i)); at(i); onPick(i); };
      svg.addEventListener("pointerup", (e) => { const b = svg.getBoundingClientRect(), k = (W + 2) / b.width, x = (e.clientX - b.left) * k - 1, y = (e.clientY - b.top) * k - 1; let best = 0, d = 1e9; for (let i = 0; i < n; i++) { const q = (X(i) + C / 2 - x) ** 2 + (Y(i) + C / 2 - y) ** 2; if (q < d) { d = q; best = i; } } if (d < 900) go(best); });
      svg.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); go(now < 0 ? 0 : now + d); });
    }
    return { el: svg, set, at, get now() { return now; } };
  };

  /* ------------------------------------------------ 丸つけの表 */

  /** 丸つけの表。行と列のある答案。
        const m = fig.marks({ rows: ["太郎", "花子"], cols: ["仕事", "食べ物"], onPick: (r, c) => {} });
        m.set((r, c) => ({ ok: true|false|null, t: "農家", hot, dim }))    t: マスの中の字 (4字まで。省くと丸つけだけ) / ok: null は丸つけなし
          head: 左上の字 */
  fig.marks = ({ rows, cols, head = "", onPick, label = "答案の表" } = {}) => {
    const cell = rows.map(() => cols.map(() => null));
    const body = rows.map((r, i) => h("tr", h("th", { scope: "row" }, r), cols.map((c, j) => { const e = onPick ? h("button", { type: "button", onclick: () => onPick(i, j) }) : h("span"); cell[i][j] = e; return h("td", e); })));
    const el = h("table.f-marks", { "aria-label": label }, h("thead", h("tr", h("th", head), cols.map((c) => h("th", { scope: "col" }, c)))), h("tbody", body));
    return { el, set(f) { cell.forEach((q, i) => q.forEach((e, j) => { const o = f(i, j) || {}; put(e, o.t && h("span", o.t), maru(o.ok)); e.className = [o.hot && "hot", o.dim && "dim", o.t && "with-t"].filter(Boolean).join(" "); e.setAttribute("aria-label", `${rows[i]}の${cols[j]} ${o.t || ""}${o.ok == null ? "" : o.ok ? " 正解" : " 不正解"}`); })); } };
  };

  /* ------------------------------------------------ 地図 */

  /** 地図。数の並び (ベクトル) を、2つの向きだけで描いた図。近い所にある言葉ほど、使われ方が似ている。点は押せる。
        const map = fig.map({ height: 250, label: "言葉の地図", onPick: (id) => {} });
        map.set({ points: [{ id, t: "犬", x, y, tone: "shu"|"ink"|"ai"|"oudo"|"midori", hot, dim, mute }], lines: [{ a: id, b: id, tone, t: "近さ 0.82" }], trail: [[x, y], …], origin: 真 })
          x, y の単位は自由 (いちばん外の点が端に収まるように縮める。box: [x0, y0, x1, y1] で範囲を固定できる)
          hot: べた塗りの大きな点 / mute: 名札を出さない / trail: 点の道すじ (矢印つき) / origin: 真なら、原点から各点への矢印を描く (向きの話をするとき)
        set を呼び直すと、点は前の場所から滑る */
  fig.map = ({ height = 250, label = "言葉の地図", onPick } = {}) => {
    const under = s("g"), dots = s("g"), svg = s("svg", { role: "group", "aria-label": label, height }, under, dots), el = h("div.f-map", svg), live = new Map();
    let data = null;
    const draw = () => {
      const W = el.clientWidth;
      if (!W || !data) return;
      const H = height, P = data.points, pad = data.origin ? 26 : 22, all = data.trail ? [...P.map((p) => [p.x, p.y]), ...data.trail] : P.map((p) => [p.x, p.y]);
      const [x0, y0, x1, y1] = data.box || [Math.min(...all.map((p) => p[0]), data.origin ? 0 : 1e9), Math.min(...all.map((p) => p[1]), data.origin ? 0 : 1e9), Math.max(...all.map((p) => p[0]), data.origin ? 0 : -1e9), Math.max(...all.map((p) => p[1]), data.origin ? 0 : -1e9)];
      const k = Math.min((W - pad * 2) / (x1 - x0 || 1), (H - pad * 2) / (y1 - y0 || 1)), sx = data.even === false ? (W - pad * 2) / (x1 - x0 || 1) : k, sy = data.even === false ? (H - pad * 2) / (y1 - y0 || 1) : k;
      const px = (x) => W / 2 + (x - (x0 + x1) / 2) * sx, py = (y) => H / 2 - (y - (y0 + y1) / 2) * sy;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W);
      const xy = new Map(P.map((p) => [p.id, [px(p.x), py(p.y)]])), busy = { ink: [], rects: P.map((p) => { const [a, b] = xy.get(p.id), r = p.hot ? 7 : 5; return [a - r, b - r, a + r, b + r]; }), room: [2, 2, W - 2, H - 2], beside: true };
      put(under);
      if (data.origin) { const o = [px(0), py(0)]; under.append(s("path.axis", { d: `M${o[0] - 7} ${o[1]}H${o[0] + 7}M${o[0]} ${o[1] - 7}V${o[1] + 7}` })); for (const p of P) if (!p.dim) { const [a, b] = xy.get(p.id), d = Math.hypot(a - o[0], b - o[1]) || 1, c = Math.max(0, d - 7) / d; under.append(...M.stroke(M.pen("v" + p.id).arrow(o[0], o[1], o[0] + (a - o[0]) * c, o[1] + (b - o[1]) * c, 7), "ray " + (p.tone || "shu"))); for (let t = 0.2; t < c; t += 6 / d) busy.ink.push([o[0] + (a - o[0]) * t, o[1] + (b - o[1]) * t]); } }
      for (const l of data.lines || []) { const a = xy.get(l.a), b = xy.get(l.b); if (!a || !b) continue; under.append(s("path", { class: "link " + (l.tone || ""), d: M.pen(l.a + "-" + l.b).line(...a, ...b) })); if (l.t) { const w = ui.nameWidth(l.t), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; busy.rects.push([m[0] - w / 2, m[1] - 14, m[0] + w / 2, m[1] + 4]); under.append(s("text.link-t", { x: m[0], y: m[1], "text-anchor": "middle" }, l.t)); } }
      if (data.trail?.length > 1) { const t = data.trail.map((p) => [px(p[0]), py(p[1])]), a = t[t.length - 2], b = t[t.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; under.append(s("path.trail", { d: "M" + t.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L") }), s("path.trail", { d: M.pen("trail").head(...b, (b[0] - a[0]) / d, (b[1] - a[1]) / d, 9) })); }
      const seen = new Set();
      for (const p of [...P].sort((a, b) => !!b.hot - !!a.hot)) { // 注目している点の名札から、先に場所を決める
        seen.add(p.id);
        let g = live.get(p.id);
        const old = !!g;
        if (!g) { g = s("g", { tabindex: onPick ? "0" : null, role: onPick ? "button" : "img" }, s("circle.hit", { r: 22 }), s("circle.dot"), s("text")); if (onPick) { g.addEventListener("click", () => onPick(p.id)); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p.id); } }); } live.set(p.id, g); }
        const [a, b] = xy.get(p.id), t = g.lastChild, seat = p.mute ? null : ui.seat(a, b, p.t, busy);
        g.style.transition = old && !M.calm() ? "" : "none";
        g.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`;
        g.setAttribute("class", [p.tone || "shu", p.hot && "hot", p.dim && "dim"].filter(Boolean).join(" ")); g.setAttribute("aria-label", p.t);
        g.children[1].setAttribute("r", p.hot ? 7 : 5);
        t.textContent = p.mute ? "" : p.t;
        if (seat) { t.setAttribute("x", seat.x - a); t.setAttribute("y", seat.y - b); t.setAttribute("text-anchor", seat.anchor); }
        dots.append(g);
      }
      for (const [id, g] of live) if (!seen.has(id)) { g.remove(); live.delete(id); }
    };
    new ResizeObserver(draw).observe(el);
    return { el, set(o) { data = { ...data, lines: [], trail: null, ...o }; draw(); }, point: (id) => live.get(id) };
  };

  /* ------------------------------------------------ コマ割り */

  /** コマ割り。手順を、番号つきのコマで見せる。左から右、上から下へ読む。
        const k = fig.koma({ items: [{ t: "資料を切る", body: [要素…] }], cols: 2, onPick: (i) => {} });
          t: コマの題 (9字まで) / body: 中身 (小さな図か、短い言葉) / cols: 横のコマの数 (1〜3)
        k.on(i)  そのコマに注目 (-1 で消す) / k.till(i) i 番目までを見せて、残りは破線にする / k.mark(i, true|false|null) 丸かばつ / k.body(i, …) 中身を入れかえる */
  fig.koma = ({ items, cols = 2, onPick, label = "手順" } = {}) => {
    const els = items.map((x, i) => { const body = h("span.f-koma-body", nodes([x.body])), sign = h("span.f-koma-mark"), e = h(onPick ? "button.f-koma-one" : "li.f-koma-one", { type: onPick ? "button" : null, onclick: onPick ? () => onPick(i) : null }, h("span.f-koma-head", h("span.f-no", i + 1), h("b", x.t), sign), body); e.body = body; e.sign = sign; return e; });
    return { el: h(onPick ? "div.f-koma" : "ol.f-koma", { role: onPick ? "group" : null, "aria-label": label, style: { "--cols": cols } }, els), items: els, on(i) { els.forEach((e, k) => e.classList.toggle("on", k === i)); }, till(i) { els.forEach((e, k) => e.classList.toggle("off", k > i)); }, mark(i, ok) { put(els[i].sign, maru(ok)); }, body(i, ...k) { put(els[i].body, nodes(k)); } };
  };

  /* ------------------------------------------------ 会話の吹き出し */

  const WHO = { me: "あなた", it: "モデル", sys: "全体への指示", app: "アプリ", tool: "ツール" };
  /** 会話の吹き出し。人は藍で右、モデルは朱で左、全体への指示とツールの結果は鉛筆。
        const t = fig.talk({ lines: 2 });      lines: 1つの吹き出しに見せる行の数
        t.set([{ who: "me"|"it"|"sys"|"app"|"tool", t: "太郎の仕事は何ですか。", name: "…", dim, hot, fresh }])      name: 名前を替えるとき */
  fig.talk = ({ lines = 2, label = "会話" } = {}) => {
    const el = h("div.f-talk", { role: "list", "aria-label": label, style: { "--lines": lines } });
    return { el, set(list) { put(el, list.map((x) => h("p.f-say", { role: "listitem", class: [x.who, x.dim && "dim", x.hot && "hot", x.fresh && !M.calm() && "new"].filter(Boolean).join(" ") }, h("small", x.name || WHO[x.who]), h("span", x.t)))); }, get last() { return el.lastChild; } };
  };
})((globalThis.Mame ??= {}));
