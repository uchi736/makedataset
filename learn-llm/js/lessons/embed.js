/* embed: 言葉を座標に置く */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;

  M.css("embed", `
.l-embed-rows { display: grid; grid-template-columns: max-content max-content minmax(0, 1fr); gap: 2px 14px; }
.l-embed-rows > li { display: grid; grid-template-columns: subgrid; grid-column: 1 / -1; align-items: center; min-height: 32px; }
.l-embed-rows > .head { font-size: 14px; color: var(--ink2); min-height: 0; }
.l-embed-rows .btn { padding: .3em .7em; font-size: 16px; justify-content: start; }
.l-embed-fix { padding-left: calc(.7em + 1.5px); }
.l-embed-no { font: 400 15px/1.4 var(--mono); text-align: right; font-variant-numeric: tabular-nums; }
.l-embed-game { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); }
.l-embed-strip { display: grid; grid-template-columns: 6.4em minmax(0, 1fr); gap: 12px; align-items: center; width: 100%; padding: 8px 11px; border: 1.5px solid transparent; border-radius: 6px; background: none; text-align: left; font-size: 16px; line-height: 1.4; }
button.l-embed-strip { border-color: var(--edge); min-height: 46px; }
button.l-embed-strip:hover:not(:disabled), button.l-embed-strip.mine { border-color: var(--ai); background: var(--ai-wash); }
.l-embed-strip .name { display: flex; align-items: center; justify-content: space-between; min-height: 28px; }
.l-embed-slot { display: grid; gap: 2px; line-height: 1.9; }
.l-embed-slot b { padding: 1px 6px; border-radius: 3px; }
.l-embed-slot .a { background: var(--ai-wash); box-shadow: inset 0 -2px 0 var(--ai); }
.l-embed-slot .b { background: var(--shu-wash); box-shadow: inset 0 -2px 0 var(--shu); }
.l-embed-fan svg, .l-embed-map svg { display: block; overflow: visible; }
.l-embed-fan text, .l-embed-map text { font: 400 14.5px var(--text); fill: var(--ink); paint-order: stroke; stroke: var(--panel); stroke-width: 4px; stroke-linejoin: round; }
.l-embed-fan .soft, .l-embed-map .soft { fill: var(--ink2); }
.l-embed-fan .arm { transition: transform .5s var(--ease); }
.l-embed-fan line { stroke: var(--shu); stroke-width: 3.5; }
.l-embed-fan .thin line { stroke-width: 1.5; opacity: .45; }
.l-embed-fan .main path { fill: var(--shu); }
.l-embed-fan .base line { stroke: var(--ai); }
.l-embed-fan .base path { fill: var(--ai); }
.l-embed-cross { table-layout: fixed; border-collapse: separate; border-spacing: 3px; font-size: 15px; }
.l-embed-cross th, .l-embed-cross td { padding: 0; border: 0; vertical-align: middle; }
.l-embed-cross thead th { white-space: normal; word-break: keep-all; overflow-wrap: normal; line-height: 1.35; padding: 0 2px 3px; vertical-align: bottom; text-align: center; }
.l-embed-cross th:first-child { width: 4.1em; text-align: left; }
.l-embed-cross button { width: 100%; min-height: 48px; padding: 2px; border: 0; border-radius: 4px; font-size: 16px; line-height: 1.3; background: color-mix(in srgb, var(--shu) calc(var(--w, 0) * 58%), var(--wash)); transition: background .2s; }
.l-embed-cross button:hover { box-shadow: inset 0 0 0 1.5px var(--ai); }
.l-embed-cross button small { display: inline-block; width: 100%; font: 400 14px/1.25 var(--mono); }
.l-embed-cross td button[aria-pressed="true"] { background: var(--ai); color: var(--on-ai); font-weight: 700; }
.l-embed-cross th button { background: none; color: var(--ai); text-decoration: underline; text-underline-offset: 4px; text-align: left; }
.l-embed-cross th button[aria-pressed="true"] { font-weight: 700; background: var(--ai-wash); }
.l-embed-cross th button small { color: var(--ink2); }
.l-embed-map .pt { transition: transform .7s var(--ease); }
.l-embed-map .pt text { transition: opacity .3s; }
.l-embed-map circle { stroke: var(--panel); stroke-width: 1.5; }
.l-embed-map .pt.off text { opacity: 0; }
.l-embed-map .pt.on text { font-weight: 700; }
.l-embed-map .pt.on circle { stroke: var(--ink); stroke-width: 2.5; }
.l-embed-map .tie { stroke: var(--ink); stroke-width: 1.5; transition: opacity .25s; }
.l-embed-map.pickable svg { cursor: pointer; }
.l-embed-map .way { fill: none; stroke-width: 2.25; stroke-dasharray: 1; transition: stroke-dashoffset .6s var(--ease); }
.l-embed-log { display: flex; flex-wrap: wrap; gap: 6px 4px; }
.l-embed-log li { min-width: 72px; padding: 3px 8px; border: 1.5px solid var(--line); border-radius: 4px; line-height: 1.45; font-size: 16px; }
.l-embed-log li.on { border-color: var(--ai); }
.l-embed-log small { display: block; font: 400 14px/1.4 var(--text); color: var(--ink2); }
.l-embed-log b { font: 700 19px/1.4 var(--mono); }
.l-embed-see { scroll-margin: 88px 0 72px; }
.l-embed-map + .note, .l-embed-fan + .note { margin-top: -8px; }
i.l-embed-dot { display: inline-block; width: 11px; height: 11px; border-radius: 50%; margin-right: 7px; vertical-align: baseline; }
`);

  /** 近さの書き方。0.997 のような「ほとんど1」は、1と見分けられるように3けたで出す */
  const near2 = (c) => (Math.abs(c) < 0.005 ? "0.00" : c.toFixed(c > 0.995 && c < 0.9995 ? 3 : 2).replace("-", "−"));
  const deg = (c) => Math.round((Math.acos(Math.min(1, c)) * 180) / Math.PI);
  const unit = (x) => { const r = Math.hypot(...x) || 1; return Float32Array.from(x, (v) => v / r); };
  const dot = (i) => h("i.l-embed-dot", { style: { background: `var(--c${i + 1})` } });
  /** 影 (主成分で平面に写した図) に、もとの散らばりの何割が写っているか */
  const share = (rows, pca) => {
    let a = 0, b = 0;
    for (const x of rows) { const [u, v] = pca.project(x); a += u * u + v * v; x.forEach((q, i) => (b += (q - pca.mean[i]) ** 2)); }
    return a / b;
  };
  /** 学習データで実際に使われた言葉。使われなかった切れ端の座標には意味がないので、候補に入れない */
  const words = () => {
    const W = M.data.world;
    return [...new Set([...W.names, ...W.animals, ...W.places, ...Object.values(W.values).flat(), ...Object.values(W.things).flat().map((x) => x[0]), ..."大きな 小さな 白い 赤い 丸い きれいな ある日 ある朝 春の日 夏の日 秋の日 冬の日 雨の日 帰り道 途中で しばらくすると そのとき やがて 急に 夜 行きました 出かけました 向かいました 帰りました 会いました 言いました 答えました 聞きました 食べました 喜びました 笑いました 泣きました 眠りました 買いました つりました ひろいました とりました つみました ほりました ぬきました くみました 焼きました 煮ました 切りました 落としました 見つけました 返しました あげました 送りました 運びました 休みました 読みました 飲みました いいですよ だめです ありがとう とても にっこり ぐっすり おいしく 大切に いっしょに 友だち 二人 家 雨 木 道 火 おなか けが 元気 仕事 動物 食べ物 好き 大好き".split(" ")])];
  };
  /** 言葉の表 (埋め込み) を引く道具。near は座標 v に近い順に n 語 */
  const book = (model, tok) => {
    const { d } = model.cfg, { wte } = model.w, all = words(), no = (w) => tok.id.get(w), row = (w) => wte.subarray(no(w) * d, (no(w) + 1) * d);
    return { no, row, cos: (a, b) => M.cosine(row(a), row(b)), near: (v, n, but) => all.filter((w) => w !== but).map((w) => ({ w, c: M.cosine(v, row(w)) })).sort((a, b) => b.c - a.c).slice(0, n) };
  };

  /* ------------------------------------------------ この章の図 */

  /** 図を入れ物の幅に合わせて描き直す。draw(幅) は、幅が決まったときと変わったときに呼ばれる */
  const fitted = (cls, svg, draw) => { const el = h("div." + cls, svg); let W = 0; new ResizeObserver(() => { if (el.clientWidth && el.clientWidth !== W) { W = el.clientWidth; draw(W); } }).observe(el); return el; };
  const move = (el, x, y) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
  /** 名前の置き場所を、先のものから順に決める。点・線・ほかの名前 (used) に重なるなら別の向きを試す。
      置けなければ null。must が付いた名前だけは、重なりのいちばん少ない向きに必ず出す */
  const settle = (items, W, H, used = []) => {
    for (const { x, y, r = 6 } of items) used.push([x - r, y - r, x + r, y + r]);
    const hits = (b) => (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H ? 99 : used.reduce((n, u) => n + (u[0] < b[2] && u[2] > b[0] && u[1] < b[3] && u[3] > b[1] ? u[4] || 1 : 0), 0));
    return items.map(({ x, y, t, r = 6, must }) => {
      const w = [...t].length * 14.5 + 2, k = 17;
      const tries = [[r + 2, -k / 2], [-w - r - 2, -k / 2], [-w / 2, -k - r - 1], [-w / 2, r + 1], [r, -k - 2], [-w - r, -k - 2], [r, 3], [-w - r, 3]].map(([dx, dy]) => { const b = [x + dx, y + dy, x + dx + w, y + dy + k, 9]; return { b, n: hits(b), at: [dx + 1, dy + 13.5] }; });
      const best = tries.find((q) => !q.n) || (must && tries.reduce((a, q) => (q.n < a.n ? q : a)));
      if (!best) return null;
      used.push(best.b);
      return best.at;
    });
  };
  const label = (text, at) => { text.style.opacity = at ? 1 : 0; if (at) { text.setAttribute("x", at[0]); text.setAttribute("y", at[1]); } };

  /** 2本の矢印の開き。もとになる言葉 (藍) を横向きに置き、ほかの言葉は、その言葉との角度どおりに傾ける */
  const arrows = () => {
    const svg = s("svg", { role: "img" }), wedge = s("path", { fill: "var(--shu-wash)" }), arc = s("path", { fill: "none", stroke: "var(--line)", "stroke-width": 1.5 });
    const arm = (cls) => { const l = s("line", { x1: 0, y1: 0, y2: 0 }), tip = s("path"); return { g: s("g.arm." + cls, l, cls === "thin" ? null : tip), l, tip }; };
    const thin = Array.from({ length: 5 }, () => arm("thin")), base = arm("base"), main = arm("main"), inner = s("g", wedge, arc, thin.map((x) => x.g), base.g, main.g);
    const t0 = s("text"), t1 = s("text"), zero = s("text.soft", "直角なら0"), one = s("text.soft", { "text-anchor": "end" }, "同じ向きなら1");
    svg.append(inner, zero, one, t0, t1);
    let W = 0, now;
    const draw = () => {
      if (!W || !now) return;
      const R = Math.min(W - 136, 200), x = 6, y = R + 26, H = y + 28, [name, list, sel] = now, th = (c) => Math.acos(Math.min(1, c)), a = th(list[sel].c), q = R * 0.42;
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("aria-label", `「${name}」と「${list[sel].w}」の矢印は${deg(list[sel].c)}度開いている`);
      inner.setAttribute("transform", `translate(${x} ${y})`);
      arc.setAttribute("d", `M${R} 0A${R} ${R} 0 0 0 0 ${-R}V0`);
      wedge.setAttribute("d", `M0 0H${q}A${q} ${q} 0 0 0 ${q * Math.cos(a)} ${-q * Math.sin(a)}Z`);
      for (const m of [base, main, ...thin]) { m.l.setAttribute("x2", m === base || m === main ? R - 12 : R); m.tip.setAttribute("d", `M${R} 0l-15 -7v14z`); }
      thin.forEach((m, i) => { m.g.style.display = i < list.length && i !== sel ? "" : "none"; if (list[i]) m.g.style.transform = `rotate(${-th(list[i].c)}rad)`; });
      main.g.style.transform = `rotate(${-a}rad)`;
      zero.setAttribute("x", 0); zero.setAttribute("y", 15);
      one.setAttribute("x", x + R); one.setAttribute("y", y + 22);
      t0.setAttribute("x", x + R + 8); t0.setAttribute("y", y + 5); t0.textContent = name;
      // 開きが小さいときも、2つの名前が重ならないように上へ離す
      t1.setAttribute("x", x + R * Math.cos(a) + 9); t1.setAttribute("y", Math.min(y - R * Math.sin(a) + 3, y - 17)); t1.textContent = `${list[sel].w} ${deg(list[sel].c)}度`;
    };
    return { el: fitted("l-embed-fan", svg, (w) => { W = w; draw(); }), update(...a) { now = a; draw(); } };
  };

  /** 書き出した座標 (回ごとに、行の倍率と8ビットの数) を読み、長さを1にそろえる。倍率は、そろえると消えるので読み飛ばす */
  const readSteps = ({ words: w, steps, d, b64 }) => {
    const bin = atob(b64), buf = Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer, n = w.length, size = (4 * n + n * d + 3) & ~3;
    return steps.map((_, k) => { const rows = new Int8Array(buf, k * size + 4 * n, n * d); return w.map((_, r) => unit(rows.subarray(r * d, (r + 1) * d))); });
  };
  /** 平面の点の並び P を、回すか裏返すかして Q に近づける。点どうしの距離は変わらない */
  const turn = (P, Q) => {
    let a = 0, b = 0, c = 0, e = 0;
    P.forEach(([x, y], i) => { const [u, v] = Q[i]; a += x * u + y * v; b += x * v - y * u; c += x * u - y * v; e += x * v + y * u; });
    const same = Math.hypot(a, b) >= Math.hypot(c, e), [p, q] = same ? [a, b] : [c, e], r = Math.hypot(p, q) || 1;
    return P.map(([x, y]) => (same ? [(p * x - q * y) / r, (q * x + p * y) / r] : [(p * x + q * y) / r, (q * x - p * y) / r]));
  };

  /** 言葉の地図。点を動かし、重ならない名前だけを出す。選んだ点 (sel) からは、近い言葉 (near) へ線を引く。show は目立たせる点 */
  const cloud = ({ words: w, team, onPick }) => {
    const svg = s("svg", { role: "img", "aria-label": `${w.length}語の座標を平面に写した図` }), ties = [0, 1, 2].map(() => svg.appendChild(s("line.tie", { opacity: 0 })));
    const pts = w.map((t, i) => { const text = s("text", t); return { g: svg.appendChild(s("g.pt", s("circle", { r: 6, fill: `var(--c${team[i] + 1})` }), text)), text }; });
    const order = w.map((_, i) => i).sort((a, b) => ((a * 19) % w.length) - ((b * 19) % w.length)); // 名前を出す順を、組にかたよらせない
    let W = 0, now, xy = [], timer, was;
    const draw = () => {
      if (!W || !now) return;
      const [P, sel, near, show = []] = now, H = Math.round(Math.min(W * 0.9, 400)), k = Math.min((W - 60) / 1.62, (H - 30) / 1.36);
      svg.setAttribute("width", W); svg.setAttribute("height", H);
      xy = P.map(([x, y]) => [W / 2 + (x - 0.1) * k, H / 2 - (y + 0.12) * k]);
      const first = [...new Set([sel, ...show, ...near].filter((i) => i >= 0).concat(order))], places = settle(first.map((i) => ({ x: xy[i][0], y: xy[i][1], t: w[i], must: i === sel || show.includes(i) })), W, H);
      first.forEach((i, j) => {
        const { g, text } = pts[i], at = places[j];
        move(g, ...xy[i]);
        g.setAttribute("class", "pt" + (at ? "" : " off") + (i === sel || (sel < 0 && show.includes(i)) ? " on" : ""));
        if (at) { text.setAttribute("x", at[0]); text.setAttribute("y", at[1]); }
      });
      // 点が着くのを待ってから、目立たせる点をいちばん上に重ね、線を引く
      const wait = was && was !== P && !M.calm() ? 720 : 0;
      was = P;
      clearTimeout(timer);
      ties.forEach((t) => (t.style.opacity = 0));
      timer = setTimeout(() => {
        svg.append(...[...show, sel].filter((i) => i >= 0).map((i) => pts[i].g));
        near.forEach((j, i) => { for (const [a, v] of [["x1", xy[sel][0]], ["y1", xy[sel][1]], ["x2", xy[j][0]], ["y2", xy[j][1]]]) ties[i].setAttribute(a, v); ties[i].style.opacity = 1; });
      }, wait);
    };
    const nearest = (e) => { const b = svg.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = -1, k = 34 ** 2; xy.forEach(([u, v], i) => { const q = (u - x) ** 2 + (v - y) ** 2; if (q < k) { k = q; best = i; } }); return best; };
    svg.addEventListener("click", (e) => { const i = nearest(e); ui.tip.hide(); if (i >= 0) onPick(i); });
    svg.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const i = nearest(e); i >= 0 ? ui.tip.show(e.clientX, e.clientY, w[i]) : ui.tip.hide(); });
    svg.addEventListener("pointerleave", ui.tip.hide);
    return { el: fitted("l-embed-map.pickable", svg, (x) => { W = x; draw(); }), update(...a) { now = a; draw(); } };
  };

  /** 2つの話の「大きな」が、層を通るたびに動く道すじ */
  const trail = (spots) => {
    const svg = s("svg", { role: "img" });
    const ways = [0, 1].map((i) => { const c = `var(--c${i + 1})`, text = s("text"); return { legs: [0, 1, 2].map(() => svg.appendChild(s("path.way", { stroke: c, pathLength: 1 }))), text, g: s("g.pt.on", s("circle", { r: i ? 6.5 : 11, fill: c }), text) }; });
    const marks = spots.map(({ t }) => { const text = s("text.soft", t); return { g: svg.appendChild(s("g", s("circle", { r: 5, fill: "var(--muted)" }), text)), text }; });
    svg.append(...ways.map((x) => x.g));
    let W = 0, now;
    const draw = () => {
      if (!W || !now) return;
      const [paths, step, names] = now, H = Math.round(Math.min(W * 0.86, 340)), k = Math.min((W - 90) / 1.1, (H - 40) / 1.12), at = ([x, y]) => [W / 2 + (x - 0.02) * k, H / 2 - y * k];
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("aria-label", `${names.join("と")}の「大きな」の座標が動く道すじ`);
      const way = paths.map((p) => p.map(at)), home = spots.map(({ p }) => at(p)), used = [];
      // これから描く道も避けておくと、つまみを動かしても灰色の名前が動かない
      for (const p of way) p.forEach(([x, y], i) => { used.push([x - 12, y - 12, x + 12, y + 12]); if (i) for (let q = 0; q < 1; q += 0.08) { const u = p[i - 1][0] + (x - p[i - 1][0]) * q, v = p[i - 1][1] + (y - p[i - 1][1]) * q; used.push([u - 2, v - 2, u + 2, v + 2]); } });
      const fixed = settle(home.map(([x, y], i) => ({ x, y, t: spots[i].t })), W, H, used), names2 = settle(way.map((p, i) => ({ x: p[step][0], y: p[step][1], t: names[i], r: 12, must: true })), W, H, used);
      marks.forEach((o, i) => { move(o.g, ...home[i]); label(o.text, fixed[i]); });
      ways.forEach((o, i) => {
        move(o.g, ...way[i][step]); o.text.textContent = names[i]; label(o.text, names2[i]);
        o.legs.forEach((l, j) => { l.setAttribute("d", `M${way[i][j].join(" ")}L${way[i][j + 1].join(" ")}`); l.style.strokeDashoffset = j < step ? 0 : 1; });
      });
    };
    return { el: fitted("l-embed-map", svg, (w) => { W = w; draw(); }), update(...a) { now = a; draw(); } };
  };

  M.lesson("embed", {
    goals: ["言葉が数の並び（座標）に置きかわることを説明できる", "近さが「使われ方の近さ」だと確かめる", "検索で反対の内容が混ざる理由が分かり、対処を選べる"],

    steps: [
      {
        id: "numbers",
        title: "一片は、96個の数になる",
        labTitle: "表から1行を引く",
        text: `<p>[[no:token]]で見たとおり、モデルは文章を一片の番号の並びとして受け取ります。けれども、番号そのものに意味はありません。「川」は76番で、次の77番は「お」です。</p>
<p>そこでモデルは、番号を使って大きな表から1行を引きます。豆LLMの表は448行あり、1行に96個の数が並びます。<mark>この96個の数が、モデルにとっての「言葉」です</mark>。</p>
<p>数の並びを[[vector|ベクトル]]、言葉に割り当てた数の並びを[[embedding|埋め込み]]といいます。言葉の置き場所を表すので、この教材では、地図の緯度と経度のように「座標」と呼びます。</p>`,
        tasks: [
          { id: "swap", text: "枠の付いた言葉を押して入れかえ、番号と縞の変わり方を見る" },
          { id: "match", text: "縞の模様だけを見て、仲間の言葉を当てる（3問）" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base");
          if (ctx.signal.aborted) return;
          const { no, row, cos } = book(model, ctx.tok);
          const strip = (w, label) => ui.heat({ rows: 1, cols: 96, get: (_, c) => row(w)[c], signed: true, max: 0.3, height: 26, label });
          const slots = [["太郎", "花子", "美咲"], ["は"], ["大きな", "小さな", "白い"], ["川", "海", "畑", "市場"], ["へ"], ["行きました", "出かけました", "向かいました"], ["。"]], now = slots.map((x) => x[0]);
          // 名前と場所は、同じ種類どうしでも縞があまり似ない。その理由を、替えたときに添える
          const apart = { 0: "どちらも人の名前ですが、だれの話かによって続く言葉が違うので、1人ずつ違う模様になっています（4節）。", 3: "どちらも場所ですが、そこに出てくる物が違うので、模様もそれぞれ違います。" };
          const say = h("p", { role: "status" }, "枠の付いた言葉を押すと、別の言葉に入れかわります。"), nums = h("p.note"), text = h("p.machine-text", { style: { "min-height": "0" } });
          const paint = (hot) => put(text, now.map((w, i) => h("span", { class: i === hot ? "mine last" : null }, w)));
          const read = (w) => (nums.textContent = `「${w}」の数は、${Array.from(row(w).slice(0, 4), near2).join("、")}、…と96個続きます。縞は、プラスの数を赤、マイナスの数を青で塗ったものです。0から離れるほど、色がはっきりします。`);
          const rows = slots.map((ws, i) => {
            const id = h("span.l-embed-no", no(ws[0])), bar = strip(ws[0], "96個の数に色を付けた縞");
            const name = ws.length < 2 ? h("span.l-embed-fix", ws[0]) : ui.button(ws[0], () => {
              const was = now[i], w = (now[i] = ws[(ws.indexOf(was) + 1) % ws.length]), c = cos(was, w);
              name.textContent = w; id.textContent = no(w); bar.update({ get: (_, k) => row(w)[k] }); paint(i); read(w);
              say.textContent = `「${was}」を「${w}」に替えました。引く行は${no(was)}番から${no(w)}番に変わり、縞は${c > 0.95 ? "ほとんど同じです" : c > 0.7 ? "よく似ています" : c > 0.45 ? "似た所と違う所が混ざっています" : "別の模様になりました"}。${apart[i] || ""}`;
              ctx.done("swap");
            }, { kind: "sub" });
            return h("li", name, id, bar.el);
          });
          paint(); read("行きました");
          /* 縞合わせ: 正解は、選択肢のうち座標がいちばん近い言葉 */
          const rounds = [["行きました", ["魚", "出かけました", "太郎"]], ["大きな", ["会いました", "魚", "小さな"]], ["川", ["医者", "海", "花子"]]], game = h("div.guess");
          let hits = 0;
          const play = (k) => {
            const [goal, opts] = rounds[k], best = opts.reduce((a, b) => (cos(goal, b) > cos(goal, a) ? b : a)), out = h("p.guess-out", { role: "status" });
            const btns = opts.map((w, i) => {
              const name = h("span.name", "あいう"[i]), el = h("button.l-embed-strip", { type: "button", "aria-label": `${"あいう"[i]}の縞を選ぶ`, onclick: () => {
                btns.forEach((b, j) => { b.el.disabled = true; b.el.removeAttribute("aria-label"); put(b.name, opts[j], (opts[j] === best || j === i) && M.mark(opts[j] === best, 28)); });
                el.classList.add("mine");
                if (w === best) hits++;
                const last = k === rounds.length - 1;
                put(out, (w === best ? "当たりです。" : `選んだのは「${w}」でした。`) + `「${goal}」と「${best}」は、` + ["入れかえても文が通じるほど使われ方が似ていて、縞もほとんど同じです。", "どちらも物の前に付く言葉で、縞もよく似ています。", "似た所と違う所が混ざっていて、目では迷います。"][k] + (last ? `3問中${hits}問が当たりました。次の節では、近さを1つの数で測ります。` : ""));
                if (last) ctx.done("match"); else game.append(h("div", ui.button("次の縞へ", () => { play(k + 1); game.querySelector("button").focus({ preventScroll: true }); })));
              } }, name, strip(w, "縞").el);
              return { el, name };
            });
            put(game, h("p.guess-q", h("span.guess-tag", `縞合わせ ${k + 1}/3`), `「${goal}」と使われ方が似ている言葉の縞は、どれでしょう。`), h("div.l-embed-game", h("div.l-embed-strip", h("span.name", goal), strip(goal, `「${goal}」の縞`).el), btns.map((b) => b.el)), out);
          };
          play(0);
          root.append(text, h("ul.l-embed-rows", h("li.head", h("span.l-embed-fix", "一片"), h("span", "番号"), h("span", "表から引いた96個の数")), rows), h("div", say, nums), game);
        },
        point: `<p>一片は番号に、番号は表の1行に置きかわります。<mark>使われ方の似た言葉は、数の並びも似ています</mark>。1つの数だけを見ても、ふつう意味は読み取れません。意味は、たくさんの数の組み合わせや、ほかの言葉との位置関係に表れます。</p>
<p>並ぶ数の個数を[[dimension|次元]]と呼びます。GPT-2のいちばん小さい型は768次元、Llama 3.1の405Bという大きな型は16,384次元です。</p>`,
      },
      {
        id: "angle",
        title: "近さを、向きで測る",
        labTitle: "近い言葉を探す",
        text: `<p>縞を目で見比べるのには限りがあります。そこで、2つの言葉の近さを1つの数にします。</p>
<p>「右へ3、上へ4」のように、2個の数は紙の上の矢印になります。96個の数も、同じように1本の矢印と考えられます。<mark>2本の矢印の向きがそろっているほど、近い言葉</mark>とみなします。</p>
<p>同じ向きなら1、直角なら0です。この数を[[cosine|コサイン類似度]]と呼びますが、ここでは「近さ」と書きます。まず、「大きな」にいちばん近い言葉を予想してください。</p>`,
        tasks: [
          { id: "guess", text: "「大きな」にいちばん近い言葉を予想して、確かめる" },
          { id: "open", text: "棒を押して、近さが下がると矢印がどう開くかを見る" },
          { id: "against", text: "反対の意味なのに近い組を、もう1つ見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base");
          if (ctx.signal.aborted) return;
          const { row, near } = book(model, ctx.tok);
          // 調べる言葉と、いちばん近い言葉の、どちらも入る文。すべて学習データにある言い回し
          const slot = {
            大きな: ["川で太郎は", "魚をつりました。"], いいですよ: ["「", "」と花子は答えました。"], 行きました: ["ある日、健太は山へ", "。"], りんご: ["市場で美咲は", "を買いました。"],
            川: ["太郎は", "で魚をつりました。"], 太郎: ["ある日、", "は森へ行きました。"], とても: ["花子は", "喜びました。", "花子は", "笑いました。"],
          };
          const fan = arrows(), bars = ui.bars({ show: near2, label: "近い言葉" }), say = h("p", { role: "status" }), fit = h("div.l-embed-slot");
          let base, list, sel;
          const paint = () => {
            const { w, c } = list[sel], wider = deg(c) - deg(list[0].c);
            fan.update(base, list, sel);
            bars.update(list.map((x, i) => ({ label: x.w, value: x.c, hot: i === sel, onClick: () => { sel = i; paint(); if (i) ctx.done("open"); } })), { max: 1 });
            say.textContent = `「${base}」と「${w}」の近さは${near2(c)}で、矢印の開きは${deg(c)}度です。` + (sel ? (wider ? `「${list[0].w}」のときより、${wider}度大きく開きました。` : `開きは「${list[0].w}」のときと、ほとんど同じです。`) : "");
          };
          const pick = (w) => {
            base = w; list = near(row(w), 5, w); sel = 0; paint();
            const [a, b, a2 = a, b2 = b] = slot[w], it = (cls, x) => h("b", { class: cls }, x);
            put(fit, h("p.note", `いちばん近い「${list[0].w}」とは、学習データの中で同じような所に出てきます。`), h("p", a, it("a", w), b), h("p", a2, it("b", list[0].w), b2));
            if (w === "いいですよ") ctx.done("against");
          };
          const more = h("div.stack", { hidden: true }, ui.seg({ label: "調べる言葉", options: Object.keys(slot), onChange: pick }).el, h("div.split", h("div.group", fan.el, h("p.note", "細い線は、残りの4つの言葉です。どの線も、青い矢印との開きを計算どおりに描いています。")), h("div.group", h("h4", "近い順に5つ"), bars.el)), say, fit);
          root.append(h("p.machine-text", { style: { "min-height": "0" } }, "川で太郎は", h("span.mine.last", "大きな"), "魚をつりました。"), ui.guess({
            q: "豆LLMの座標で、「大きな」にいちばん近い言葉はどれでしょう。",
            options: ["丸い", "小さな", "魚"],
            reveal: (i) => { more.hidden = false; pick("大きな"); ctx.done("guess"); return `${i === 1 ? "そのとおり、" : ""}いちばん近いのは「${list[0].w}」です。意味は反対ですが、「大きな」と同じ所に入る言葉です。`; },
          }), more);
        },
        point: `<p>座標が近いのは、<mark>同じような文脈に出てくる言葉</mark>です。意味が同じとは限らず、反対の意味の言葉も近くなります。単語の座標の研究でも、反対語は似た意味の言葉と見分けにくいことが知られています。</p>
<p>仕事で「承認された案件」に近い文書を探すと、「却下された案件」が上位に混ざることがあります。承認か却下かのように、はっきり決まる条件は、近さに任せず項目で絞り込みましょう。</p>`,
        more: { title: "「王−男＋女」は、女王になるのか", html: `<p>単語の座標で「王」から「男」を引いて「女」を足すと、「女王」の座標にいちばん近くなる。2013年の論文が紹介して、有名になった例です。</p><p>ただし、このとき計算に使った3語（王・男・女）は、答えの候補から外しています。外さないと、答えが「王」に戻ってしまうことが多いのです。同じ形の問題を約2万問解いた検証では、正答率は3語を外すと74%、外さないと21%でした。「言葉の意味は足し算と引き算で計算できる」と言うには、この条件を添える必要があります。</p>` },
      },
      {
        id: "why",
        title: "近さは、使われ方から生まれる",
        labTitle: "近い理由を探す",
        text: `<p>モデルは、猫もみかんも見たことがありません。手がかりは、学習で読んだ文章だけです。それなのに、どうして近い言葉が決まるのでしょうか。</p>
<p>もとになっているのは、<mark>「似た文脈に出てくる言葉は、意味も似ている」</mark>という言語学の考えです。どんな言葉と一緒に出てくるかを、意味の手がかりにします。</p>
<p>実験の表には、豆の村の16人のうち6人の紹介が並んでいます。言葉を押すと、その言葉に近いものほど、はっきりと赤くなります。赤い所の並び方に注目してください。</p>`,
        tasks: [
          { id: "why", text: "「猫」に「みかん」が近い理由を当てる" },
          { id: "press", text: "表の言葉を3つ押して、縦と横の色の付き方を見る" },
          { id: "who", text: "自分の行に色が付かない人を見つけて、名前を押す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base");
          if (ctx.signal.aborted) return;
          const { cos } = book(model, ctx.tok), W = M.data.world, FROM = 0.45, FULL = 0.75; // 色が付き始める近さと、最もはっきりする近さ
          const who = ["太郎", "花子", "健太", "直子", "五郎", "正男"], kinds = ["job", "food", "pet"], times = (n) => W.tierCount[W.tier[n]], seen = new Set();
          const say = h("p", { role: "status" }), proof = h("div.stack", { hidden: true });
          const names = who.map((n) => h("button", { type: "button", onclick: () => ask(n) }, n));
          const cells = who.flatMap((n) => kinds.map((k) => { const w = W.facts[n][k], v = h("small"), el = h("button", { type: "button", onclick: () => { color(w, n); seen.add(w); if (seen.size > 2) ctx.done("press"); } }, w, v); return { n, k, w, v, el }; }));
          const color = (w, n) => {
            for (const x of cells) {
              const c = cos(w, x.w), me = x.w === w;
              x.el.setAttribute("aria-pressed", me); x.v.textContent = me ? "選択中" : near2(c);
              x.el.style.setProperty("--w", me ? 0 : Math.max(0, Math.min(1, (c - FROM) / (FULL - FROM))).toFixed(2));
            }
            names.forEach((b) => b.setAttribute("aria-pressed", "false"));
            const to = (list) => list.filter((x) => x.w !== w).map((x) => ({ w: x.w, c: cos(w, x.w) })).sort((a, b) => b.c - a.c), mine = cells.filter((x) => x.n === n), k = mine.find((x) => x.w === w).k;
            const [a, b] = to(mine), [same] = to(cells.filter((x) => x.k === k)), other = a.c < FROM && who.find((q) => q !== n && W.facts[q][k] === w);
            say.textContent = `${n}の行では、「${a.w}」が${near2(a.c)}、「${b.w}」が${near2(b.c)}${a.c < FROM ? "で、色が付きません。" : "です。"}` + (other ? `「${w}」は${other}の紹介にも出てくるので、${other}の行のほうが赤くなっています。` : `同じ列でいちばん近いのは「${same.w}」の${near2(same.c)}です。`);
          };
          const ask = (n) => {
            names.forEach((b, i) => b.setAttribute("aria-pressed", who[i] === n));
            const f = kinds.map((k) => W.facts[n][k]), [top] = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => ({ a: f[i], b: f[j], c: cos(f[i], f[j]) })).sort((x, y) => y.c - x.c);
            if (times(n)) { say.textContent = `${n}の行では、「${top.a}」と「${top.b}」の近さが${near2(top.c)}あります。どちらかの言葉を押すと、${n}の行に色が付きます。別の人を探してください。`; return; }
            names.forEach((b, i) => put(b, who[i], h("small", fmt.int(times(who[i])) + "回")));
            say.textContent = `見つかりました。名前の下の数は、紹介文が学習データに出てきた回数です。${n}の紹介は0回でした。${f[0]}で${f[2]}を飼っているという設定はあっても、モデルはそれを読んだことがありません。`;
            proof.hidden = false;
            ctx.done("who");
          };
          /* 16人全員で確かめる: 同じ人の仕事・好物・動物の近さの平均を、紹介の回数ごとに出す */
          const sums = W.tierCount.map(() => []), rest = [];
          for (const [p, q] of [["job", "food"], ["job", "pet"], ["food", "pet"]]) for (const a of W.values[p]) for (const b of W.values[q]) {
            const own = W.names.filter((n) => W.facts[n][p] === a && W.facts[n][q] === b).map((n) => W.tier[n]);
            (own.length ? sums[Math.min(...own)] : rest).push(cos(a, b));
          }
          const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
          proof.append(h("div.group", h("h4", "16人全員で確かめると"), h("p.note", "同じ人の仕事・好物・動物どうしの近さを、紹介の回数ごとに平均しました。"), ui.bars({ rows: W.tierCount.map((t, i) => ({ label: `紹介${fmt.int(t)}回`, value: mean(sums[i]) })), show: near2, label: "紹介の回数ごとの近さの平均" }).el, h("p.note", `だれの紹介でも組にならない2語の平均は${near2(mean(rest))}です。紹介が0回なら、無関係な2語と変わりません。`)));
          root.append(ui.guess({
            q: "「猫」には、「犬」より「みかん」のほうが近くなりました。なぜでしょう。",
            options: ["直子の紹介に、どちらも出てくるから", "猫はみかんが好きだから", "どちらも丸い形だから"],
            reveal: (i) => { ctx.done("why"); return (i ? "好みや形は、文章に書かれていなければ分かりません。" : "そのとおりです。") + "学習データに「直子は猫を飼っています」「直子はみかんが好きです」という文があり、どちらも直子の話に出てくる言葉として近づきました。表のほかの言葉も押してください。"; },
          }), h("div.group", h("table.l-embed-cross", h("thead", h("tr", h("th", "名前"), [["仕事"], ["好きな", "食べ物"], ["飼っている", "動物"]].map(([p, q]) => h("th", p, q && [h("wbr"), q])))), h("tbody", who.map((n, i) => h("tr", h("th", names[i]), cells.filter((x) => x.n === n).map((x) => h("td", x.el)))))), h("p.note", `数字は近さです。${FROM}を超えると赤くなり、近いほど色がはっきりします。`)), say, proof);
          color("猫", "直子");
        },
        point: `<p>表の縦の列で近いのは、同じ所に入る言葉です（「〜を飼っています」の猫と犬）。横の行で近いのは、同じ人の話に出てくる言葉です（直子の猫とみかん）。どちらも<mark>読んだ文章の中での使われ方</mark>から生まれました。</p>
<p>そのため、学習データの偏りも、近さに写り込みます。「猫」と「みかん」が近いのは、豆の村の文章でだけ通じる話です。近さの数字を使うときは、何を読んで作られた座標なのかを確かめてください。</p>`,
      },
      {
        id: "grow",
        title: "言葉の地図が育つ",
        labTitle: "地図が育つ様子を見る",
        text: `<p>座標の数は、人が決めて書き込んだものではありません。学習を始める前は、でたらめな数です。次の一片を当てる練習をくり返すうちに、当てやすくなる場所へ少しずつ動いていきます。</p>
<p>96個の数は、そのままでは紙に描けません。そこで、点がいちばん広がって見える向きから、平らな影を写します。この写し方を[[pca|主成分分析]]と呼びます。<mark>影の上では近くても、もとの座標では離れていることがあります</mark>。</p>
<p>豆LLMを6,000回まで学習させたときの記録で、46語がどう分かれるかを見てください。</p>`,
        tasks: [
          { id: "split", text: "色ごとに分かれる回数を予想し、つまみを動かして確かめる" },
          { id: "end", text: "6,000回まで進めて、図の上でだけ近い2語を確かめる" },
          { id: "turn", text: "点を押して、いちばん近い言葉が別の種類に変わる語を見つける" },
        ],
        async lab(root, ctx) {
          await ui.wait(root, M.load("data/embeds.js"), "座標の記録を読み込んでいます");
          if (ctx.signal.aborted) return;
          const X = M.data.embeds, n = X.words.length, last = X.steps.length - 1, S = readSteps(X), inner = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0);
          const name = (i) => X.words[i][0], kind = (i) => ({ 好きな食べ物: "食べ物" })[X.words[i][1]] || X.words[i][1], team = X.words.map((_, i) => ({ 名前: 0, 動物: 0, 場所: 1 })[kind(i)] ?? 2);
          // 近さは、いつも96個の数で計算する
          const near = S.map((U) => U.map((x, i) => U.map((y, j) => [j, inner(x, y)]).filter(([j]) => j !== i).sort((a, b) => b[1] - a[1]).slice(0, 3)));
          const mates = near.map((N) => N.filter(([[j]], i) => team[i] === team[j]).length);
          const close = (k, ok) => { let t = 0, m = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (ok(i, j)) { t += inner(S[k][i], S[k][j]); m++; } return t / m; };
          const people = (k) => close(k, (i, j) => kind(i) === "名前" && kind(j) === "名前");
          // 仕事と食べ物の組。own が真なら、同じ人の紹介に出てくる組だけ
          const W = M.data.world, pairs = (k, own) => close(k, (i, j) => [kind(i), kind(j)].sort().join() === ["仕事", "食べ物"].sort().join() && own === W.names.some((q) => W.tierCount[W.tier[q]] && [name(i), name(j)].every((w) => Object.values(W.facts[q]).includes(w))));
          // 影の写し方は回ごとに選び直し、となりの回と向きをそろえる
          const pca = S.map((U) => M.pca(U, 2)), flat = S.map((U, k) => U.map(pca[k].project)), shown = S.map((U, k) => share(U, pca[k]));
          const avg = (P, g, k) => P.reduce((t, p, i) => t + (team[i] === g ? p[k] : 0), 0), fx = avg(flat[last], 0, 0) > 0 ? -1 : 1, fy = avg(flat[last], 1, 1) > 0 ? -1 : 1;
          flat[last] = flat[last].map(([x, y]) => [x * fx, y * fy]);
          for (let k = last - 1; k >= 0; k--) flat[k] = turn(flat[k], flat[k + 1]);
          // 最後の図でいちばん近く見えるのに、もとの座標では近くない2語
          let fake = { q: 9 };
          for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const c = inner(S[last][i], S[last][j]), q = Math.hypot(flat[last][i][0] - flat[last][j][0], flat[last][i][1] - flat[last][j][1]); if (c < 0.25 && q < fake.q) fake = { q, i, j, c }; }

          const turned = (i) => kind(near[3][i][0][0]) === kind(i) && kind(near[last][i][0][0]) !== kind(i);
          let at = 0, sel = -1, guess = -1;
          const map = cloud({ words: X.words.map((x) => x[0]), team, onPick: (i) => choose(i) }), log = h("div.group.l-embed-see"), under = h("p.note");
          const a = ui.stat("いちばん近い言葉が同じ色", ""), b = ui.stat("同じ色どうしの近さの平均", ""), say = h("p", { role: "status" });
          const talk = () => [
            "学習前です。数はでたらめなので、色が混ざっています。",
            "20回では、同じ色どうしが少し近づきました。まだ混ざっています。",
            `60回で、${n}語すべてのいちばん近い言葉が同じ色になりました。${guess === 0 ? "予想どおりです。" : guess > 0 ? "予想より早く分かれました。" : ""}`,
            `200回では、同じ色どうしが固まっています。人の名前どうしの近さは平均${near2(people(3))}で、まだほとんど区別がありません。`,
            `600回では、名前どうしの近さが平均${near2(people(4))}まで下がりました。だれの名前なのかを区別し始めています。`,
            `2,000回では、仕事と食べ物のうち、同じ人の話に出る組が近いまま残りました。近さの平均は${near2(pairs(5, true))}で、ほかの組は${near2(pairs(5, false))}です。`,
            `6,000回です。1語ごとに違う場所を持ちました。ただし、図で重なって見える「${name(fake.i)}」と「${name(fake.j)}」も、もとの座標での近さは${near2(fake.c)}しかありません。`,
          ][at];
          /** 選んだ語の、200回と最後の「いちばん近い言葉」から言えること。p と q は、その2語 */
          const trace = (i, p, q) => {
            const intro = (...ws) => W.names.filter((x) => ws.every((w) => Object.values(W.facts[x]).includes(w))).sort((x, y) => W.tier[x] - W.tier[y])[0], count = (x) => W.tierCount[W.tier[x]], both = intro(name(i), name(q));
            if (turned(i)) return `200回では同じ${kind(i)}の「${name(p)}」が、6,000回では${kind(q)}の「${name(q)}」がいちばん近くなりました。${both && count(both) ? `「${name(i)}」と「${name(q)}」は、どちらも${both}の紹介に出てくる言葉です。先に種類を、あとから「だれの話か」を学びました。` : "先に種類を、あとから使われ方の細かな違いを学んだ跡です。"}`;
            if (team[i] === 2) return `6,000回でも、いちばん近いのは同じ${kind(i)}の「${name(q)}」です。「${name(i)}」が出てくる紹介は、いちばん多い人でも${count(intro(name(i)))}回しかありません。ほかの仕事や食べ物の点も調べてください。`;
            return `いちばん近いのは、200回でも6,000回でも、${kind(i)}の仲間です。仕事や食べ物の点も調べてください。`;
          };
          const show = () => {
            map.update(flat[at], sel, sel < 0 ? [] : near[at][sel].map(([j]) => j), at === last ? [fake.i, fake.j] : []);
            a.set(`${n}語中${mates[at]}語`); b.set(near2(close(at, (i, j) => team[i] === team[j]))); say.textContent = talk();
            under.textContent = `この影に写っているのは、点の散らばりの${fmt.pct(shown[at], 0)}です。残りは図に出ていません。`;
            if (sel < 0) return put(log, h("p.note", "点を押すと、その言葉にいちばん近い言葉の移り変わりが出ます。"));
            const [p, q] = [near[3][sel][0][0], near[last][sel][0][0]];
            put(log, h("h4", `「${name(sel)}」（${kind(sel)}）にいちばん近い言葉`), h("ol.l-embed-log", X.steps.map((t, k) => { const [j] = near[k][sel][0]; return h("li", { class: k === at ? "on" : null }, h("small", fmt.int(t) + "回"), dot(team[j]), name(j)); })),
              h("p", trace(sel, p, q)));
          };
          const go = (k) => { at = k; show(); if (k >= 2) ctx.done("split"); if (k === last) ctx.done("end"); };
          const choose = async (i) => {
            sel = i; pick.set(name(i)); show();
            if (turned(i)) ctx.done("turn");
            await M.frame(); log.scrollIntoView({ block: "nearest", behavior: M.calm() ? "auto" : "smooth" }); // 記録が下のバーに隠れていれば、見える所まで送る
          };
          const slide = ui.slider({ label: "学習した回数", min: 0, max: last, step: 1, value: 0, show: (v) => fmt.int(X.steps[v]) + "回", ends: ["学習前", "学習後"], onInput: go });
          const play = ui.player({ start: "0回から動かす", delay: 1100, step: () => { slide.set(at === last || !play.moved ? 0 : at + 1, true); play.moved = true; return at < last; }, onState: (on) => { if (!on && play) play.moved = false; } });
          const pick = ui.select({ label: "点を名前で選ぶ", options: ["（選んでいません）", ...X.words.map((x) => x[0])], onChange: (w) => { const i = X.words.findIndex((x) => x[0] === w); if (i >= 0) return choose(i); sel = -1; show(); } });
          const tools = h("div.stack", { hidden: true }, log, ui.row(slide, play), h("div.stats", a.el, b.el), say, ui.row(pick));
          root.append(ui.guess({
            q: "下の図は、学習前の46語です。色ごとに分かれるのは、何回目くらいでしょう。",
            options: ["60回ころ", "600回ころ", "最後の6,000回"],
            reveal: (i) => { guess = i; tools.hidden = false; show(); return `図の下のつまみで確かめてください。「いちばん近い言葉が同じ色」が${n}語になった所が答えです。`; },
          }), h("div.group", h("div.legend", ["名前と動物", "場所", "仕事と食べ物"].map((t, i) => h("span", dot(i), t))), map.el, under), tools);
          show();
        },
        point: `<p>豆LLMは、はじめの60回で言葉を大きな種類に分け、そのあとで1語ずつの違いを付けました。仲間分けを教えた人はいません。<mark>次の一片を当てる練習だけで、言葉の置き場所が決まっていきました</mark>。</p>
<p>地図は影です。図の上で近いからといって、意味も近いとは言い切れません。近さを確かめるときは、もとの座標で計算した値を見てください。</p>`,
      },
      {
        id: "context",
        title: "同じ言葉でも、文脈で座標が変わる",
        labTitle: "「大きな」の動きを追う",
        text: `<p>入口の表には、「大きな」の行が1つしかありません。川の話でも畑の話でも、はじめは同じ座標です。</p>
<p>けれども[[no:next]]で見たとおり、続きに来る言葉は話によって違いました。モデルの中には[[layer|層]]という計算の段が重なっていて、豆LLMなら3つあります。入口の座標は、この段を順番に通ります。<mark>層を通るたびに、前に書かれた言葉の情報が混ざり、座標が動きます</mark>。</p>
<p>2つの話を並べて、同じ「大きな」がどこで分かれるかを追ってください。</p>`,
        tasks: [
          { id: "part", text: "つまみを右端まで動かし、川の話と畑の話が分かれる所を見る" },
          { id: "stay", text: "出口まで近いままの、違う場所の組（近さ0.8以上）を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base");
          if (ctx.signal.aborted) return;
          const tok = ctx.tok, { row, near } = book(model, tok);
          const spots = ["大きな", "小さな", "白い", "魚", "きのこ", "りんご", "いも", "大根"], R = spots.map((w) => unit(row(w))), pca = M.pca(R, 2), P = R.map(pca.project), of = (w) => P[spots.indexOf(w)];
          const fx = of("大きな")[0] > of("魚")[0] ? -1 : 1, fy = of("いも")[1] > of("きのこ")[1] ? -1 : 1, flat = (v) => { const [x, y] = pca.project(unit(v)); return [x * fx, y * fy]; };
          const places = ["川", "海", "畑", "森", "山", "市場"], stages = ["入口", "1層のあと", "2層のあと", "3層のあと"], line = (p) => `ある日、太郎は${p}へ行きました。${p}で太郎は`, memo = {};
          /** 入口と、層を1つ通るごとの「大きな」の座標 */
          const walk = (p) => (memo[p] ??= model.run([tok.bos, ...tok.encode(line(p) + "大きな")], { inspect: true }).resid.map((x) => x[x.length - 1]));
          const set = ["川", "畑"], text = [0, 1].map(() => h("p", { style: { "line-height": "1.9" } })), bars = [0, 1].map((i) => { const b = ui.bars({ show: near2, label: "いま近い言葉" }); b.el.style.setProperty("--bar", `var(--c${i + 1})`); return b; }), say = h("p", { role: "status" }), heads = [0, 1].map(() => h("h4")), gaps = h("ol.l-embed-log");
          const map = trail(spots.map((t, i) => ({ t, p: flat(R[i]) })));
          let step = 0;
          const show = () => {
            const ways = set.map(walk), cs = stages.map((_, k) => M.cosine(ways[0][k], ways[1][k])), c = cs[step], top = ways.map((x) => near(x[step], 3));
            map.update(ways.map((x) => x.map(flat)), step, set.map((p) => p + "の話"));
            set.forEach((p, i) => {
              put(text[i], line(p), h("b", "大きな"));
              put(heads[i], dot(i), p + "の話の「大きな」に近い言葉");
              bars[i].update(top[i].map((x, k) => ({ label: x.w, value: x.c, hot: !k })), { max: 1 });
            });
            put(gaps, stages.map((t, k) => h("li", { class: k === step ? "on" : null }, h("small", t), h("b", k > step ? "…" : near2(cs[k])))));
            const [x, y] = top.map((t) => t[0].w);
            say.textContent = [
              "入口です。同じ行を引いたので、2つの点はぴったり重なっています。近いのは、同じ使われ方をする言葉です。",
              `1つ目の層を通ると、どちらも「${x}」${x === y ? "" : `や「${y}」`}のような、「大きな」に続く物の近くへ動きました。`,
              `2つ目の層のあとです。${c > 0.96 ? "まだ、ほとんど同じ道を進んでいます。" : "2つの道が、少しずつ離れ始めました。"}`,
              x === y ? `出口でも、どちらも「${x}」の近くにいます。${set[0] === set[1] ? "同じ話だからです。" : `${set[0]}でも${set[1]}でも、${x}がとれるからです。`}` : `出口では、${set[0]}の話は「${x}」、${set[1]}の話は「${y}」の近くに着きました。次に来そうな言葉の近くです。`,
            ][step];
            if (step === 3) { if (set.includes("川") && set.includes("畑")) ctx.done("part"); if (set[0] !== set[1] && c >= 0.8) ctx.done("stay"); }
          };
          const side = (i) => ui.seg({ label: ["1つ目の話", "2つ目の話"][i], options: places, value: set[i], onChange: (p) => { set[i] = p; show(); } }).el;
          const slide = ui.slider({ label: "通った層", min: 0, max: 3, step: 1, value: 0, show: (v) => stages[v], ends: ["入口", "出口"], onInput: (v) => { step = v; show(); } });
          root.append(h("div.split", h("div.group", side(0), text[0]), h("div.group", side(1), text[1])), map.el, ui.row(slide), h("div.group", h("h4", "2つの「大きな」の近さ"), gaps), say, h("div.split", [0, 1].map((i) => h("div.group", heads[i], bars[i].el))), h("p.note", `図は、灰色の8語の座標から作った影です（8語の散らばりの${fmt.pct(share(R, pca), 0)}が写っています）。近さの数字は、もとの96個の数で計算しています。入口の座標には、文の何番目かを表す数も足してあります。`));
          show();
        },
        point: `<p>入口では、どの話の「大きな」も同じ行から始まります。層を通ったあとの座標は、文脈によって変わります。<mark>豆LLMの「大きな」は、出口では次に来そうな言葉の近くまで動きました</mark>。</p>
<p>BERTやGPT-2などのモデルを調べた2019年の研究でも、同じ単語の座標は前後の文によって変わりました。あとの層ほど、その違いは大きくなる傾向がありました。ただし、同じ単語どうしは、別の単語どうしより似たままでした。層が情報を混ぜる仕組みは、[[no:attn]]で見ます。</p>`,
        more: { title: "文章を丸ごと1つの座標にする", html: `<p>似た文書を探すときは、一片ごとの座標の代わりに、文や段落を丸ごと1つの座標にする専用のモデルを使うのが基本です。似た文章どうしが近くなるように、追加で学習させてあります。</p><p>座標にしておくと、探すのも速くなります。2019年の研究は、1万文からいちばん似た2文を探す時間を比べました。2文ずつ組にしてモデルに読ませると、約65時間かかる計算です。文ごとに座標を1つ作って比べると、約5秒で済みます。読ませる回数が、約5,000万回から1万回に減るからです。</p><p>文章を書くためのモデルから座標を取り出すこともできますが、検索用に学習させたモデルには劣ると見込まれています。検索での使い方は[[no:rag]]で扱います。</p>` },
      },
    ],

    quiz: [
      { id: "near", q: "豆LLMでは、「大きな」と「小さな」の座標が近くなりました。いちばん適切な説明はどれですか。", options: [
        { t: "「〜魚をつりました」のような、同じ文脈に出てくるから", ok: true, why: "近さが表すのは、使われ方の近さです。反対の意味でも、同じ所に入る言葉は近くなります。" },
        { t: "モデルが、この2つを同じ意味の言葉だと判断したから", why: "意味が同じかどうかを判断する手順はありません。反対の意味の言葉が近いことからも分かります。" },
        { t: "どちらも「な」で終わり、文字の並びが似ているから", why: "座標は、文字の形からは作られません。一片の番号ごとに表の1行があり、その数が学習で動きます。" },
        { t: "語彙の表で、2つが近い番号に並んでいるから", why: "番号に意味はありません。76番の「川」と77番の「お」は、使われ方がまったく違います。" },
      ] },
      { id: "kind", type: "sort", q: "「入口の座標」と「層を通ったあとの座標」に仕分けてください。", bins: ["入口の座標", "層を通ったあとの座標"], items: [
        { t: "表から1行を引くだけで決まる", bin: 0, why: "一片の番号が決まれば、引く行も決まります。" },
        { t: "川の話の「大きな」と畑の話の「大きな」が、違う場所にある", bin: 1, why: "層を通るうちに、場所の情報が混ざります。" },
        { t: "前に書かれた言葉の情報が混ざっている", bin: 1, why: "混ぜ方の仕組みは、[[no:attn]]の注意機構で見ます。" },
        { t: "「大きな」に近いのは、「小さな」や「白い」", bin: 0, why: "同じ使われ方をする言葉が近くにあります。出口では、次に来そうな言葉の近くへ動きました。" },
      ] },
      { id: "search", q: "社内文書を、座標の近い順に出す検索を作りました。「承認された案件」で探すと、「却下された案件」も上位に出ます。どう考えて対処しますか。", options: [
        { t: "似た文脈に出る言葉どうしなので起こりうる。承認か却下かは、案件の項目で絞り込む", ok: true, why: "近さは、承認と却下を見分けるための数ではありません。はっきり決まる条件は、項目や語句の一致で絞ります。" },
        { t: "座標が壊れているおそれがある。同じ文書を使って、座標を最初から作り直す", why: "壊れてはいません。作り直しても、似た使われ方の言葉は近くなります。" },
        { t: "関係の薄い文書が混ざっている。近さ0.8以上のものだけを出すように、基準を上げる", why: "豆LLMでは「いいですよ」と「だめです」の近さが0.88でした。基準を上げても、反対の内容は残ります。" },
        { t: "座標の数が足りない。1つの文書に割り当てる数を増やして、違いを細かく表す", why: "数を増やしても、似た文脈の言葉が近くなる性質は変わりません。" },
      ] },
      { id: "read", type: "multi", q: "座標や、その図の読み方として正しいものはどれですか。", options: [
        { t: "平面の図で近くに見える2語が、もとの座標では離れていることがある", ok: true, why: "図は影です。たくさんの数を2つに縮めるので、多くの情報が落ちます。" },
        { t: "学習に使う文章が変われば、近い言葉も変わる", ok: true, why: "「猫」と「みかん」が近かったのは、豆の村の文章がそうだったからです。" },
        { t: "学習を始める前から、似た意味の言葉は近くに置かれている", why: "学習前の座標は、でたらめな数です。次の一片を当てる練習の中で、まとまりができました。" },
        { t: "96個の数には、1つずつ「大きさ」や「生き物らしさ」のような意味が割り当てられている", why: "ふつう、1つの数だけを見ても意味は読み取れません。意味は、数の組み合わせや、ほかの言葉との位置関係に表れます。" },
        { t: "近さが0.8を超える2語でも、意味は反対のことがある", ok: true, why: "近いのは使われ方です。豆LLMでは、「大きな」と「小さな」が0.87、「いいですよ」と「だめです」が0.88でした。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIは、言葉の意味が近いかどうかを、どうやって計算しているの？」と聞かれました。2〜3文で説明してください。",
      points: ["言葉を、たくさんの数の並び（座標）に置きかえている", "座標の向きがそろっているほど近い、と数で測っている", "近いのは似た使われ方をする言葉で、意味が同じとは限らない"],
      model: "AIは、言葉をたくさんの数の並びに置きかえ、座標として扱います。2つの座標の向きがそろっているほど、近い言葉とみなします。ただし、近くなるのは似た使われ方をする言葉なので、反対の意味の言葉が近いこともあります。",
    },

    sources: [
      { t: "OpenAI, GPT-2 の公式コード（いちばん小さい型の座標は768個）", u: "https://github.com/openai/gpt-2/blob/master/src/model.py" },
      { t: "Meta, llama-models の公式コード（Llama 3.1 の座標の数）", u: "https://github.com/meta-llama/llama-models/blob/main/models/sku_list.py" },
      { t: "Turney, Pantel（2010）, From Frequency to Meaning: Vector Space Models of Semantics", u: "https://arxiv.org/abs/1003.1141" },
      { t: "Nguyen ほか（2016）, Integrating Distributional Lexical Contrast into Word Embeddings for Antonym-Synonym Distinction", u: "https://arxiv.org/abs/1605.07766" },
      { t: "Mikolov ほか（2013）, Efficient Estimation of Word Representations in Vector Space", u: "https://arxiv.org/abs/1301.3781" },
      { t: "Nissim ほか（2020）, Fair Is Better than Sensational: Man Is to Doctor as Woman Is to Doctor", u: "https://arxiv.org/abs/1905.09866" },
      { t: "Ethayarajh（2019）, How Contextual are Contextualized Word Representations?", u: "https://arxiv.org/abs/1909.00512" },
      { t: "Reimers, Gurevych（2019）, Sentence-BERT", u: "https://arxiv.org/abs/1908.10084" },
      { t: "vLLM の公式文書（文章を書くモデルから座標を取り出すとき）", u: "https://github.com/vllm-project/vllm/blob/main/docs/usage/faq.md" },
    ],
  });
})((globalThis.Mame ??= {}));
