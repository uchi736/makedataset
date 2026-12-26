/* 図の部品、その2。何章にもわたって使う、操作のある図。色・面・線の決まりは fig.js と同じ。見た目は css/figset.css。

     fig.lane    枠つきの段。2つのモデルや条件を、上下に並べて比べる
     fig.papers  並べた紙。モデルが書いた文章を、読み比べる
     fig.desk    仕分けの机。札を1枚ずつ見て、入れる箱を押す
     fig.tally   点の集計。1回の結果が、点1つ
     fig.stack   積み上げの帯。量の内訳 (トークン、料金、メモリ、時間)
     fig.cells   マスの並び。1マスが1問 (または、重み1個)
     fig.talk    会話の吹き出し

   どれも { el, … } を返す。el を舞台に置き、set で中身を入れかえる (同じ図が、カードの進みに合わせて変わる)。
   つまみは ui.slider を使う。押すボタンは fig.push (舞台の中) か ctx.tools (カードの中)。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig } = M;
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
