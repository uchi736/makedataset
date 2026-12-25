/* sample: 一片を選ぶ */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;
  const RARE = 0.01; // 温度1での確率がこれに満たない候補を「まれな候補」と呼ぶ
  const rank = (p) => Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
  const total = (a) => a.reduce((t, v) => t + v, 0);
  const scores = (model, text) => model.run([M.tok.bos, ...M.tok.encode(text)]).logits;

  M.css("sample", `
.l-sample-draw { min-width: 0; }
.l-sample-draw svg { display: block; overflow: visible; }
.l-sample-draw text { font: 400 14px var(--text); fill: var(--ink2); }
.l-sample-draw .tick { font: 400 13.5px var(--mono); }
.l-sample-draw .name { font-size: 15px; fill: var(--ink); text-anchor: middle; }
.l-sample-draw .top { fill: var(--shu); stroke: var(--panel); stroke-width: 1.5; }
.l-sample-draw .rest { fill: none; stroke: var(--muted); stroke-width: 4.4; stroke-linecap: round; }
.l-sample-draw .axis { stroke: var(--edge); stroke-width: 1.5; }
.l-sample-draw .kept { fill: var(--shu-wash); stroke: var(--shu); stroke-width: 1.5; }
.l-sample-draw .gone { fill: var(--cell); stroke: var(--line); stroke-width: 1.5; }
.l-sample-draw .risk { fill: var(--shu); }
.l-sample-draw .out-name { fill: var(--ink2); text-decoration: line-through; }
.l-sample-draw .on-risk { fill: var(--on-ai); }
.l-sample-draw .cut { stroke: var(--ai); stroke-width: 3; }
.l-sample-draw .hand, .l-sample-draw .sum { fill: var(--ai); }
.l-sample-draw .ball { fill: var(--panel); stroke: var(--shu); stroke-width: 1.6; }
.l-sample-draw .ball.rare { fill: var(--shu); }
.l-sample-draw .wait { text-anchor: middle; }
.l-sample-draw .fall { animation: l-sample-fall .26s ease-in backwards; }
@keyframes l-sample-fall { from { transform: translateY(-44px); opacity: 0; } }
.l-sample-hold { position: sticky; top: 62px; z-index: 5; background: var(--panel); padding: 4px 0 6px; margin-top: -8px; border-bottom: 1px solid var(--line); }
.l-sample-part { display: grid; gap: 6px; grid-template-columns: minmax(0, 1fr); }
.l-sample-part > :first-child { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 14px; }
.l-sample-part h4 { font-size: 18px; }
.l-sample-part .bar { min-height: 28px; padding-block: 1px; }
.l-sample-line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 0 16px; }
.l-sample-line > :first-child { font: 600 20px/1.7 var(--head); }
.l-sample-line strong { color: var(--ai); font: 700 18px/1.4 var(--mono); }
.l-sample-key { display: flex; flex-wrap: wrap; gap: 0 20px; font-size: 15px; color: var(--ink2); }
.l-sample-key i { display: inline-block; width: 12px; height: 12px; margin-right: 7px; border: 1.6px solid var(--shu); border-radius: 50%; vertical-align: -1px; }
.l-sample-key i.rare { background: var(--shu); }
.l-sample-set { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 10px 28px; align-items: end; }
.l-sample-slot { min-height: 72px; display: grid; align-items: end; }
.l-sample-slot .note { min-height: 44px; display: flex; align-items: center; }
.l-sample-say { min-height: 3.5em; line-height: 1.75; }
@media (max-width: 560px) { .l-sample-slot:has(> .note) { min-height: 0; } .l-sample-say { min-height: 5.25em; } }
.l-sample-sheet { display: grid; gap: 10px; align-content: start; grid-template-columns: minmax(0, 1fr); }
.l-sample-head { display: flex; align-items: center; gap: 12px; min-height: 44px; }
.l-sample-head b { font: 600 24px/1.3 var(--head); }
.l-sample-head .btn { margin-left: auto; }
.l-sample-text { min-height: 10.5em; font-size: 16px; line-height: 1.75; }
@media (max-width: 560px) { .l-sample-text { min-height: 8.75em; } }
.l-sample-sheet .field { grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; }
.l-sample-calc :is(th, td):not(:last-child) { padding-right: 12px; white-space: nowrap; }
.l-sample-told { scroll-margin-top: 230px; }
.l-sample-told:empty { display: none; }
.l-sample-odd { background: var(--shu); color: var(--on-ai); border-radius: 3px; padding: 1px 3px; margin: 0 1px; }
.l-sample-text .mine { color: var(--ink2); }
`);

  /* 1節 ------------------------------------------------------------ */

  /** 候補すべての得点を、1位との差で横に並べる。上の段は上位の候補、下の段はそのほか。
      得点の差が d なら確率の比は e の d 乗なので、目盛りは「1位の何分の1か」で書く */
  const ruler = () => {
    const box = h("div.l-sample-draw"), H = 104, L = 26, R = 16, marks = ["1位", "1/10", "1/100", "1/1,000", "1/1万", "1/10万"];
    let now = null;
    const draw = () => {
      const W = box.clientWidth;
      if (!W || !now) return;
      const { names, gaps, temp } = now, n = names.length, rnd = M.rng(6), unit = (W - L - R) / Math.log(1e5);
      const x = (gap) => W - R - (gap ? (temp ? (gap / temp) * unit : Infinity) : 0), g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": temp ? `温度${temp}で割ったあとの得点の差。1位は「${names[0]}」` : `温度0。いつも1位の「${names[0]}」を選ぶ` });
      g.append(s("line.axis", { x1: 0, x2: W, y1: 77, y2: 77 }));
      marks.forEach((t, i) => { const at = W - R - (i * (W - L - R)) / 5; g.append(s("line.axis", { x1: at, x2: at, y1: 77, y2: 83 }), s("text.tick", { x: at, y: 99, "text-anchor": "middle" }, t)); });
      const dots = gaps.slice(n).map((d) => [x(d), 50 + rnd() * 16]).filter(([at]) => at > 2);
      if (dots.length) g.append(s("path.rest", { d: dots.map((d) => `M${d.map((v) => v.toFixed(1)).join(" ")}h.01`).join("") }));
      const edge = x(gaps[n]) + 12, off = gaps.filter((d, i) => (i < n ? x(d) < 6 : 1)).length; // 左の外に出た数。上位の候補も含める
      g.append(edge < 14 ? s("text", { x: 0, y: 62 }, `← ほか${off}個は、もっと左`) : s("text", edge + 84 > W ? { x: W, y: 62, "text-anchor": "end" } : { x: edge, y: 62 }, `ほか${gaps.length - n}個`));
      let last = Infinity;
      names.forEach((t, i) => {
        const at = x(gaps[i]), half = t.length * 7.5;
        if (at < 6) return;
        g.append(s("circle.top", { cx: at, cy: 33, r: 7 }));
        if (at + half < last - 2) { g.append(s("text.name", { x: Math.min(at, W - half), y: 17 }, t)); last = Math.min(at, W - half) - half; }
      });
      put(box, g);
    };
    new ResizeObserver(draw).observe(box);
    return { el: box, update(next) { now = next; draw(); } };
  };

  /* 2節 ------------------------------------------------------------ */

  /** 確率の大きさで区切った帯と、そこへ落とした玉。cut: 残した候補の合計、at: top-p の位置 */
  const lottery = (c, tok) => {
    const box = h("div.l-sample-draw"), PILE = 52, BAND = 40;
    let now = { cut: 1, left: c.ord.length, at: null, balls: null };
    const draw = () => {
      const W = box.clientWidth, { cut, left, at, balls } = now;
      if (!W) return;
      const H = PILE + BAND + 20, g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `「${c.text}」の続きの確率を、幅で表した帯。残した候補は${left}個` });
      const part = (from, to, cls) => to - from > 1e-6 && g.append(s("rect", { class: cls, x: from * W + 0.75, y: PILE, width: Math.max(1, (to - from) * W - 1.5), height: BAND }));
      for (let i = 0; i < c.usual; i++) {
        const a = c.cum[i], b = c.cum[i + 1], name = tok.vocab[c.ord[i]], on = i < left;
        part(a, b, on ? "kept" : "gone");
        if ((b - a) * W > name.length * 15 + 3) g.append(s("text", { class: on ? "name" : "name out-name", x: ((a + b) / 2) * W, y: PILE + 26 }, name));
      }
      const edge = c.cum[c.usual];
      part(edge, Math.max(edge, cut), "risk"); part(Math.max(edge, cut), 1, "gone");
      if (left > c.usual && (cut - edge) * W > 34) g.append(s("text.name.on-risk", { x: ((cut + edge) / 2) * W, y: PILE + 26 }, "まれ"));
      if (cut < 1 - 1e-9) g.append(s("line.cut", { x1: cut * W, x2: cut * W, y1: PILE - 5, y2: PILE + BAND + 5 }));
      if (at != null) g.append(s("path.hand", { d: `M${at * W} ${PILE + BAND + 4}l-8 12h16z` }), s("text.sum", { x: at * W + (at > 0.5 ? -15 : 15), y: PILE + BAND + 17, "text-anchor": at > 0.5 ? "end" : "start" }, `合計${fmt.fixed(at)}`));
      const r = W < 460 ? 3.6 : 4.5, wide = 2 * r + 1, piles = new Map();
      if (!balls) g.append(s("text.wait", { x: W / 2, y: PILE / 2 + 9 }, "玉は、ここに落ちます"));
      const at1 = (balls || []).map((b) => { const col = Math.floor((b.x * W) / wide), n = piles.get(col) || 0; piles.set(col, n + 1); return [col, n, b.rare]; });
      const step = Math.min(wide, (PILE - 2 * r - 4) / Math.max(1, Math.max(0, ...piles.values()) - 1));
      at1.forEach(([col, n, rare], i) => g.append(s("circle", { class: "ball fall" + (rare ? " rare" : ""), cx: Math.min(W - r, col * wide + r + 0.5), cy: PILE - r - 2 - n * step, r, style: { "animation-delay": i * 8 + "ms" } })));
      put(box, g);
    };
    let width = 0;
    new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; draw(); } }).observe(box);
    return { el: box, update(next) { now = { ...now, ...next }; draw(); } };
  };

  M.lesson("sample", {
    goals: ["温度・top-k・top-pが、候補の確率をどう変えるかを説明できる", "温度を上げすぎると文が壊れる理由が分かる", "仕事に合わせて、答えのばらつきを決められる"],

    steps: [
      {
        id: "temp",
        title: "温度は、差の付き方を変える",
        labTitle: "温度のつまみを動かす",
        text: `<p>モデルが出すのは、候補すべてに付いた確率です。ここから1つを選ぶ前に、確率の差の付き方を変えられます。この設定を[[temperature|温度]]と呼びます。</p>
<p>確率のもとになるのは、候補ごとの[[logit|得点]]です（[[no:attn]]で見に行く先を決めた得点とは、別の数です）。<mark>得点を温度で割ってから、確率に直します</mark>。1より小さい数で割ると得点の差が広がり、1より大きい数で割ると縮まります。</p>
<p>紙の上の点は、豆LLMの候補448個の得点です。右にある点ほど、選ばれやすい候補です。つまみを動かして、点の動きと、その下の確率を見比べてください。</p>`,
        tasks: [
          { id: "low", text: "「ある日、太郎は」で、1位が9割を超えるまで温度を下げる" },
          { id: "both", text: "「太郎の仕事は」に変えて、9割を超える温度の違いを見つける" },
          { id: "high", text: "温度を上げて、「ほか440個」がいちばん長い棒になる所を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, N = 8, found = new Set();
          const lines = ["ある日、太郎は", "太郎の仕事は"].map((text) => {
            const z = scores(model, text), ord = rank(z);
            let edge = 0; // 1位が9割を超える、いちばん高い温度
            for (let t = 60; t > 0 && !edge; t--) if (M.softmax(z, t / 20)[ord[0]] > 0.9) edge = t / 20;
            return { text, z, ord, edge, plain: M.softmax(z), names: ord.slice(0, N).map((i) => tok.vocab[i]), gaps: ord.map((i) => z[ord[0]] - z[i]) };
          });
          let c = lines[0];
          const more = c.ord.length - N, rule = ruler(), bars = ui.bars({ label: "温度で割ったあとの確率" });
          const say = h("p", { "aria-live": "polite" }), memo = h("p.note", { hidden: true });
          const paint = () => {
            const T = temp.value, first = c.ord[0], p = T ? M.softmax(c.z, T) : c.plain.map((_, i) => +(i === first)), rest = total(c.ord.slice(N).map((i) => p[i])), lead = p[first];
            rule.update({ names: c.names, gaps: c.gaps, temp: T });
            bars.update([...c.ord.slice(0, N).map((i, k) => ({ key: i, label: c.names[k], value: p[i], ghost: c.plain[i] })), { key: "rest", label: `ほか${more}個`, value: rest, hot: rest > lead }]);
            say.textContent = !T ? `温度0は「いつも1位を選ぶ」という決まりです。100回選べば、100回とも「${c.names[0]}」になります。`
              : `温度${T}で100回選ぶと、「${c.names[0]}」は約${Math.round(lead * 100)}回。` + (rest > 0.005 ? `ほかの${more}個も、合わせて約${Math.round(rest * 100)}回選ばれます。` : `ほかの${more}個は、ほとんど選ばれません。`);
            if (lead > 0.9) { found.add(c); ctx.done(c === lines[0] ? "low" : "both"); }
            if (rest > lead) ctx.done("high");
            memo.hidden = !found.size;
            memo.textContent = "1位が9割を超える温度は、" + lines.filter((l) => found.has(l)).map((l) => `「${l.text}」では${l.edge}以下`).join("、") + "です。" + (found.size > 1 ? "上位の得点が近い文ほど、大きく下げないと1つに集まりません。" : "");
          };
          const temp = ui.slider({ label: "温度", min: 0, max: 3, step: 0.05, value: 1, show: (v) => (v ? fmt.fixed(v) : "0（いつも1位）"), ends: ["差が広がる", "差が縮まる"], onInput: paint });
          const pick = ui.seg({ label: "続きを予想させる文", options: lines.map((l, v) => ({ v, t: l.text })), value: 0, onChange: (v) => { c = lines[v]; temp.set(1); paint(); } });
          const part = (title, note, x) => h("section.l-sample-part", h("div", h("h4", title), ui.note(note)), x.el);
          root.append(pick.el, h("div.l-sample-hold", temp.el),
            part("得点を温度で割る", "1目盛り左へ行くと、確率は10分の1です。", rule),
            part("確率に直す", "青い縦線は、温度1のときの確率です。", bars), say, memo);
          paint();
        },
        point: `<p>温度を変えても、候補の順位は変わりません。<mark>変わるのは、差の付き方です</mark>。下げると1位に集まり、上げると、ふだんは選ばれない候補にも確率が回ります。</p>
<p>0で割ることはできません。そこでvLLMなどの道具では、温度0を「いつも1位を選ぶ」という意味に決めています。</p>`,
        more: { title: "3つの候補で計算してみる", html: `<p>得点が2、1、0の候補が3つあるとします。得点を温度で割り、合計が100%の確率に直すと、次のようになります。</p>
<table class="l-sample-calc"><thead><tr><th>温度</th><th>割った得点</th><th>確率（%）</th></tr></thead><tbody><tr><th>0.5</th><td>4 / 2 / 0</td><td>86.7 / 11.7 / 1.6</td></tr><tr><th>1</th><td>2 / 1 / 0</td><td>66.5 / 24.5 / 9.0</td></tr><tr><th>2</th><td>1 / 0.5 / 0</td><td>50.6 / 30.7 / 18.6</td></tr></tbody></table>
<p>確率に直す計算は、[[no:attn]]にも出てきた[[softmax|ソフトマックス]]です。得点の差が1なら、確率の比は約2.7倍になります。差が2に広がると、約7.4倍です。</p>` },
      },
      {
        id: "cut",
        title: "まれな候補を切り落とす",
        labTitle: "100回くじを引く",
        text: `<p>温度1での確率が1%に満たない候補を、ここでは「まれな候補」と呼びます。1つずつはわずかでも、440個ほど集まると、温度を上げたときに無視できない割合になります。</p>
<p>そこで、選ぶ前に候補を絞ります。[[topk|top-k]]は、確率の高い順に、決めた個数だけを残します。[[topp|top-p]]は、確率の高い順に足していき、<mark>合計が決めた割合に届くまでの候補を残します</mark>。残した候補は、合計が100%になるように直してから選びます。</p>
<p>紙の上の帯は、候補を確率の幅で区切ったものです。玉を100個、でたらめな位置に落とします。落ちた所の言葉が、選ばれた言葉です。</p>`,
        tasks: [
          { id: "raw", text: "絞らずに100回引き、まれな候補が何回出たかを見る" },
          { id: "topk", text: "top-kを1にして引き、下の文に何が起きるかを見る" },
          { id: "topp", text: "top-pで、上の文は1個だけ、下の文は5個以上の候補が残る所を見つけて引く" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, T = 1.5;
          const set = ["海で花子は大きな", "ある日、花子は"].map((text) => {
            const z = scores(model, text), plain = M.softmax(z), p = M.softmax(z, T), ord = rank(p), cum = [0];
            for (const i of ord) cum.push(cum[cum.length - 1] + p[i]);
            const c = { text, p, ord, cum, plain, usual: ord.filter((i) => plain[i] >= RARE).length };
            c.lot = lottery(c, tok); c.count = h("strong"); c.say = h("p.l-sample-say", { "aria-live": "polite" });
            return c;
          });
          let mode = "all", round = 0;
          const word = (c, k) => tok.vocab[c.ord[k]], quote = (c, from, to) => Array.from({ length: to - from }, (_, k) => `「${word(c, from + k)}」`).join("");
          /** いまの設定で残る候補の数。境目をまたぐ候補も含める */
          const keep = (c) => (mode === "all" ? c.ord.length : M.filter(c.p, mode === "k" ? { topK: topK.value } : { topP: topP.value }).filter((v) => v > 0).length);
          const out = (c) => (c.usual - c.left < 4 ? quote(c, c.left, c.usual) : `ほかの${c.usual - c.left}つの場所`);
          const about = (p) => `約${Math.max(1, Math.round(p * 100))}%`;
          /** 引く前: 何が残っているか */
          const before = (c) => {
            const { left, usual } = c, all = usual === 1 ? quote(c, 0, 1) : `${usual}つの場所`;
            if (mode === "all") return `${all}${usual === 1 ? "だけで" : "に、近い確率が付いています。合わせて"}${about(c.cum[usual])}です。残りの${left - usual}個は、合わせて${about(1 - c.cum[usual])}です。`;
            if (left > usual) return `${all}のほかに、まれな候補も${left - usual}個残っています。`;
            return left === usual ? `${all}だけが残り、まれな候補はすべて外れました。` : `${left === 1 ? quote(c, 0, 1) + "だけが" : left + "つの場所が"}残りました。${out(c)}は外れています。`;
          };
          /** 引いたあと: 何が何回出たか */
          const result = (c, got) => {
            const seen = new Set(got.filter((k) => k < c.usual)), rare = got.filter((k) => k >= c.usual), first = quote(c, 0, 1);
            const usual = seen.size > 1 ? `${seen.size}つの場所に散らばりました。` : rare.length ? `${first}が${100 - rare.length}回。` : `100回とも${first}でした。`;
            if (!rare.length) return [usual, c.left > c.usual ? "まれな候補は、今回は出ませんでした。" : c.left < c.usual ? `${out(c)}は、もう選ばれません。` : "まれな候補は、もう出ません。"];
            const words = rare.filter((k) => word(c, k).length > 1), odd = (words.length ? words : rare).reduce((a, b) => (c.plain[c.ord[b]] < c.plain[c.ord[a]] ? b : a)); // 例に出すのは、出た中でいちばん確率の低い言葉
            return [usual, `まれな候補が${rare.length}回出て、「${c.text}`, h("span.l-sample-odd", word(c, odd)), "」のような続きもできました。"];
          };
          const paint = () => {
            round++;
            for (const c of set) {
              c.left = keep(c);
              c.lot.update({ left: c.left, cut: c.left === c.ord.length ? 1 : c.cum[c.left], at: mode === "p" ? topP.value : null, balls: null });
              c.count.textContent = c.left + "個";
              c.say.textContent = before(c);
            }
          };
          const go = ui.button("100回引く", async () => {
            const me = ++round, got = set.map((c) => {
              const sum = c.cum[c.left], hits = Array.from({ length: 100 }, () => { const x = Math.random() * sum; let k = 0; while (k < c.left - 1 && c.cum[k + 1] <= x) k++; return { x, k }; });
              c.lot.update({ balls: hits.map(({ x, k }) => ({ x, rare: k >= c.usual })) });
              c.say.textContent = "";
              return hits.map((b) => b.k);
            });
            await M.sleep(M.calm() ? 0 : 1080);
            if (ctx.signal.aborted || me !== round) return;
            set.forEach((c, i) => put(c.say, result(c, got[i])));
            if (mode === "all") ctx.done("raw");
            if (mode === "k" && topK.value === 1) ctx.done("topk");
            if (mode === "p" && set[0].left === 1 && set[1].left >= 5) ctx.done("topp");
          });
          const topK = ui.slider({ label: "残す個数", min: 1, max: 20, step: 1, value: 5, show: (v) => v + "個", onInput: paint });
          const topP = ui.slider({ label: "合計がここに届くまで残す", min: 0.1, max: 1, step: 0.05, value: 1, show: (v) => fmt.fixed(v), onInput: paint });
          const slot = h("div.l-sample-slot"), all = ui.note(`${set[0].ord.length}個すべてから選びます。`), show = () => put(slot, { all, k: topK.el, p: topP.el }[mode]);
          const pick = ui.seg({ label: "候補の絞り方（温度は1.5）", options: [{ v: "all", t: "絞らない" }, { v: "k", t: "top-k" }, { v: "p", t: "top-p" }], onChange: (v) => { mode = v; show(); paint(); } });
          show();
          root.append(h("div.l-sample-set", pick.el, slot), h("div.row", go, h("div.l-sample-key", h("span", h("i"), "ふつうの候補"), h("span", h("i.rare"), "まれな候補"))),
            ...set.map((c) => h("section.group", h("div.l-sample-line", h("p", c.text + "…"), h("p", "残る候補 ", c.count)), c.lot.el, c.say)));
          paint();
        },
        point: `<p>top-kは個数で、top-pは確率の合計で切ります。<mark>top-pなら、迷いのない場面では候補が減り、迷う場面では増えます</mark>。top-kの個数は、どの文でも同じです。</p>
<p>top-pの0.9は、「語彙の上位9割」という意味ではありません。1位だけで9割を超えていれば、残る候補は1つです。top-pは、2019年に公開された論文が提案した方法です。</p>`,
      },
      {
        id: "write",
        title: "文章で比べる",
        labTitle: "どの紙が、どの温度か",
        text: `<p>文章を書くときは、一片を選ぶことを何十回もくり返します。1回ではまれでも、回数が増えれば、どこかで当たります。</p>
<p>しかも、選んだ一片は次の予想の材料になります。1つ外れると、そのあとの文も引きずられます。</p>
<p>紙の上の4枚は、同じ書き出しから、温度0、0.7、2、3で書かせたものです。並び順は入れかえてあります。1本は3文までで、途中で切れたものには「…」が付きます。「もう1本」を何度か押して、どの紙がどの温度かを当ててください。</p>`,
        tasks: [
          { id: "same", text: "「もう1本」を押して、毎回同じ文になる紙を見つけ、温度0を選ぶ" },
          { id: "match", text: "4枚の紙の温度を、すべて当てる" },
          { id: "heal", text: "答え合わせのあと、top-pを下げて、温度2のまま読める文に戻す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, START = "ある日、太郎は", TEMPS = [0, 0.7, 2, 3], MAX = 28;
          let open = false;
          const mix = TEMPS.slice();
          do for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]]; } while (mix.every((v, i) => v === TEMPS[i]));
          const isRare = (o) => o.p < RARE, isMark = (t) => /^〔.*〕$/.test(t);
          const paint = (sh) => {
            put(sh.text, h("span.mine", START), sh.out.map((o) => h("span", { class: open && isRare(o) ? "l-sample-odd" : isMark(tok.vocab[o.id]) ? "mine" : null }, tok.vocab[o.id])), sh.cut && "…");
            sh.no.textContent = sh.n + "本目";
          };
          /** 1本書く。はじめの3文か28片まで。温度1での確率も覚えておき、まれな候補に印を付けられるようにする */
          const write = async (sh, slow) => {
            const me = ++sh.run, sampler = M.sampler({ temp: sh.temp, topP: sh.topP ? sh.topP() : 1 }), first = model.run([tok.bos, ...tok.encode(START)]);
            let z = first.logits, ends = 0;
            sh.n = sh.past.length + 1; sh.out = []; sh.cut = false; // 書きかけで止めた分は数えない
            for (;;) {
              const { id } = sampler(z);
              sh.out.push({ id, p: M.softmax(z)[id] });
              if (id === tok.eos || (tok.vocab[id] === "。" && ++ends === 3)) break;
              if ((sh.cut = sh.out.length === MAX)) break;
              z = model.step(first.cache, id);
              if (slow) { paint(sh); await M.sleep(20); if (ctx.signal.aborted || me !== sh.run) return; }
            }
            sh.past.push(tok.decode(sh.out.map((o) => o.id))); sh.all.push(...sh.out);
            paint(sh); sh.after(sh);
          };
          const count = (list) => `${list.length}片のうち、まれな候補は${list.filter(isRare).length}片です。`;
          /** 答え合わせのあとに、紙ごとの結果をひとことで書く。1本だけだと運に左右されるので、これまでに書いた全部を数える */
          const tell = (sh) => {
            if (!open) return;
            const n = sh.past.length, kinds = new Set(sh.past).size;
            sh.cap.hidden = false;
            sh.cap.textContent = n < 2 ? count(sh.all) : `${n}本で${count(sh.all)}` + (kinds === 1 ? "どれも同じ文でした。" : kinds === n ? "どれも違う文でした。" : `文は${kinds}種類でした。`);
          };
          const found = () => { const z = sheets.find((sh) => sh.temp === 0); if (z.past.length > 1 && z.pick.value === 0) ctx.done("same"); };
          const sheets = mix.map((temp, i) => {
            const name = "アイウエ"[i], sh = { temp, n: 0, run: 0, out: [], past: [], all: [], text: h("p.out.l-sample-text"), no: h("span.note"), mark: h("span"), cap: h("p.note", { hidden: true }), after: () => { tell(sh); found(); } };
            sh.pick = ui.seg({ label: "温度は", none: true, options: TEMPS, onChange: () => { put(sh.mark); check.disabled = sheets.some((x) => x.pick.value == null); hint.hidden = !check.disabled; found(); } });
            sh.el = h("section.l-sample-sheet", { "aria-label": "紙" + name }, h("div.l-sample-head", h("b", name), sh.no, sh.mark, ui.button("もう1本", () => write(sh, !M.calm()), { kind: "sub", "aria-label": `もう1本(紙${name})` })), sh.text, sh.pick.el, sh.cap);
            return sh;
          });
          const say = h("p.l-sample-told", { role: "status" }), hint = ui.note("4枚とも温度を選ぶと、答え合わせができます。");
          const reveal = (text, all) => {
            open = true; if (!all) for (const sh of sheets) put(sh.mark); // 答えを見たときは、前の丸つけを消す
            quizRow.hidden = true; heal.hidden = false; say.textContent = text;
            for (const sh of sheets) { sh.pick.set(sh.temp); sh.el.querySelectorAll(".seg button").forEach((b) => (b.disabled = true)); paint(sh); tell(sh); }
            do write(fix, false); while (!fix.out.some(isRare)); // はじめの1本は、まれな候補が混ざった例にする
            fix.past.length = 1; fix.no.textContent = "";
            healSay.textContent = `温度2で書かせて、まれな候補が${fix.out.filter(isRare).length}片混ざった例です。top-pを下げてから、もう1本書かせてください。`;
            say.tabIndex = -1; say.focus({ preventScroll: true });
            say.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" });
          };
          const check = ui.button("答え合わせ", () => {
            const good = sheets.map((sh) => sh.pick.value === sh.temp), n = good.filter(Boolean).length;
            sheets.forEach((sh, i) => put(sh.mark, M.mark(good[i], 34)));
            if (n === 4) { reveal("4枚とも当たりです。まれな候補が選ばれた所に、赤い印を付けました。", true); ctx.done("match"); return; }
            give.hidden = false;
            say.textContent = `${n}枚に丸が付きました。違っていた紙は、もう1本書かせて、選び直してください。`;
          }, { disabled: true });
          const give = ui.button("答えを見る", () => reveal("まれな候補が選ばれた所に、赤い印を付けました。「やり直す」を押すと、並びを変えて試せます。"), { kind: "ghost", hidden: true });
          const quizRow = h("div.row", check, give, hint);
          /* 答え合わせのあと: 温度は2のまま、top-p だけを下げて書かせる */
          const topP = ui.slider({ label: "top-p", min: 0.3, max: 1, step: 0.1, value: 1, show: (v) => (v < 0.999 ? fmt.fixed(v, 1) : "1.0（絞らない）") }), healSay = h("p", { role: "status" });
          const fix = { temp: 2, topP: () => topP.value, n: 0, run: 0, out: [], past: [], all: [], text: h("p.out.l-sample-text", { style: { "min-height": "7em" } }), no: h("span.note"), after: (sh) => {
            const bad = sh.out.filter(isRare).length, on = topP.value < 0.999;
            healSay.textContent = count(sh.out) + (!on ? "top-pを下げてから、もう1本書かせてください。" : bad ? "まだ混ざっています。もう少し下げてください。" : "温度は2のまま、読める文に戻りました。");
            if (on && !bad) ctx.done("heal");
          } };
          const heal = h("section.group", { hidden: true }, h("h4", "温度2のまま、まれな候補を切り落とす"), topP.el, h("div.row", ui.button("温度2でもう1本", () => write(fix, !M.calm())), fix.no), fix.text, healSay);
          root.append(h("div.split", sheets.map((sh) => sh.el)), quizRow, say, heal);
          for (const sh of sheets) { write(sh, false); await M.frame(); if (ctx.signal.aborted) return; }
        },
        point: `<p>豆LLMの文は、<mark>温度0では毎回同じになり、高すぎると壊れました</mark>。壊していたのは、まれな候補です。温度が高いままでも、top-pで切り落とすと、読める文に戻りました。</p>
<p>温度は「創造性のつまみ」と説明されがちです。けれども、Llama 2-Chat 70Bに物語を書かせた2024年の研究では、温度と新しさの関係は弱いという結果でした。温度を上げると、話の筋が追いにくくなる傾向もありました。36人が読んで評価した、1つのモデルでの結果です。</p>`,
        more: { title: "温度0は、同じ言葉をくり返しやすい", html: `<p>いつも1位だけを選ぶと、長い文章では同じことをくり返しやすいと知られています。豆LLMでも確かめました。次の文は、〔終〕を選べないようにして、「五郎の仕事は何ですか。」の続きを110片書かせた結果の一部です。</p>
<blockquote>（温度0の一部）花子の仕事は何ですか。勇太の仕事は何ですか。勇太の仕事は何ですか。勇太の仕事は何ですか。勇太の仕事は何ですか。二人は何ですか。勇太の仕事は何ですか。</blockquote>
<p>温度0では16文を書きましたが、文の種類は5つだけでした。温度を1にして同じ条件で20本書かせると、1本は平均15文ほどで、文の種類は14ほどありました。くり返しの原因は、選び方だけではありません。学習の目標や、学習データの中のくり返しも、原因に挙げられています。</p>` },
      },
      {
        id: "choose",
        title: "用途に合わせて決める",
        labTitle: "ばらつきは要るか",
        text: `<p>仕事で使うときは、答えのばらつきが要るかどうかを先に考えます。<mark>決まった答えのある仕事は低め、案を広げたい仕事は高め</mark>が目安です。</p>
<p>では、温度を下げれば、答えは正しくなるのでしょうか。まず豆LLMで確かめてから、仕事ごとの温度を決めてください。</p>
<p>温度を変えられないサービスもあります。ClaudeのAPIは、2026年10月21日の版から、温度・top-p・top-kを送るとエラーを返します。その場合は、頼み方や出力の形の指定で調整します（[[no:prompt]]）。</p>`,
        tasks: [
          { id: "ask", text: "温度0で20回聞いた答えを予想し、実際の答えと比べる" },
          { id: "all", text: "5つの場面すべてで、合うやり方を選ぶ" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), V = M.village, W = V.world, N = 20;
          const hear = (name, temp) => V.reply(model, V.prompt(V.question(name, "job")), { sampler: M.sampler({ temp }), max: 24 }).replace(/です。$/, "");
          // 仕事が学習データに一度も書かれていない4人から、温度0で間違える人を選ぶ
          const who = ["洋子", "勇太", "静香", "正男"].find((n) => hear(n, 0) !== W.facts[n].job) || "洋子", right = W.facts[who].job;
          const zero = new Map(), one = new Map(), left = [...Array(N).fill([zero, 0]), ...Array(N).fill([one, 1])];
          /** 1回だけ聞いて、答えを数える。40回ぶんを、問題を読んでいる間に少しずつ済ませる */
          const ask = () => {
            const [n, temp] = left.shift(), a = hear(who, temp), t = a.length > 12 ? a.slice(0, 12) + "…" : a;
            n.set(t, (n.get(t) || 0) + 1);
          };
          const tally = (title, n) => { const rows = [...n].sort((a, b) => b[1] - a[1]); if (!n.has(right)) rows.push([right, 0]); return ui.group(title, ui.bars({ rows: rows.map(([t, k]) => ({ label: t, value: k / N, note: t === right ? "正しい答え" : null })), show: (v) => Math.round(v * N) + "回", label: title })); };
          const result = h("div.stack", { hidden: true });
          root.append(ui.guess({
            q: `質問に答えるように育てた豆LLMに、「${V.question(who, "job")}」と温度0で${N}回聞きます。${who}の本当の仕事は、学習データで一度も教えていません。答えはどうなるでしょう。`,
            options: ["毎回同じで、正しい", "毎回同じで、間違い", "答えが割れる"],
            reveal: (i) => {
              while (left.length) ask();
              const said = [...zero][0][0], truth = zero.size > 1 ? 2 : said === right ? 0 : 1;
              result.hidden = false;
              put(result, h("div.split", tally(`温度0で${N}回`, zero), tally(`温度1で${N}回`, one)));
              ctx.done("ask");
              return (i === truth ? "予想どおりです。" : "結果は違いました。") + (truth === 1 ? `答えは${N}回とも「${said}」で、正しくは「${right}」です。温度0は1位を選ぶだけなので、1位が間違っていれば、毎回同じ間違いになります。${one.size > 1 ? `温度1では、答えが${one.size}通りに割れました。迷っていることは、温度0の答えからは分かりません。` : ""}` : truth ? `答えは${zero.size}通りに割れました。正しくは「${right}」です。` : `答えは${N}回とも「${said}」で、正しい答えでした。ただし、温度0がしているのは、1位を選ぶことだけです。`);
            },
          }), result, h("hr"), h("div.l-sample-part", h("h4", "この仕事には、どれが合いますか"), ui.note("低めは0の近く、ふつうは3節の0.7くらい、高めはそれより上と考えてください。実際のおすすめの値は、モデルごとに違います。")), ui.cases({
            options: ["低め", "ふつう", "高め"], onDone: () => ctx.done("all"),
            cases: [
              { t: "請求書の写しから、金額と日付を抜き出す", ok: 0, why: ["答えは書類の中で決まっています。ばらつきが小さいほど、点検も楽になります。", "答えは1つに決まっています。言い方が揺れると、あとの処理で困ります。", "ばらつきを増やす理由がありません。まれな候補が混ざるおそれも増えます。"] },
              { t: "新商品のキャッチコピーの案を20個出す", ok: [1, 2], why: ["似た案ばかりになりやすい設定です。選ぶ幅が狭くなります。", "案は十分に散ります。似たものが多いと感じたら、もう少し上げてみます。", "並べて選ぶので、外れが混ざっても困りません。ただし、上げすぎると文が壊れます。"] },
              { t: "社内の手順書を渡して、新人の質問に答えさせる", ok: 0, why: ["答えは手順書に書いてあります。聞くたびに変わらないほうが、頼りになります。", "同じ質問に違う言い方で答えると、新人が迷います。もう少し下げます。", "手順にない言葉が混ざるおそれが増えます。"] },
              { t: "絵本の下書きとして、お話の続きを書かせる", ok: 1, why: ["読めますが、書き直させても同じような話になります。", "毎回違う話になり、筋も追えます。3節では、温度0.7の紙がこれでした。", "話の筋が壊れやすくなります。3節の、温度2と3の紙を思い出してください。"] },
              { t: "温度を送るとエラーになるサービスで、答えの書き方をそろえる", ok: 1, options: ["温度0を送り続ける", "例と、出力の形を指示に書く", "何度も送り直す"], why: ["エラーが返るだけで、答えは届きません。", "設定が使えなくても、文脈は変えられます。例と形を見せると、書き方がそろいやすくなります。", "送り直しても、書き方をそろえる手がかりは増えません。"] },
            ],
          }));
          while (left.length) { ask(); await M.frame(); if (ctx.signal.aborted) return; }
        },
        point: `<p>温度を下げると、答えはそろいます。ただし、<mark>そろっていることと、正しいことは別です</mark>。9つのモデルに選択式の問題を解かせた研究でも、温度0から1の間で、成績に統計的に意味のある差はありませんでした。</p>
<p>「必ず同じ答えを返す」ことが条件なら、温度だけに頼れません。一度出した結果を保存して使い回すなど、モデルの外側の仕組みで守ります。</p>`,
        more: { title: "温度0でも、毎回同じとは限らない", html: `<p>この画面の豆LLMは、1本ずつ計算しています。だから温度0なら、毎回同じ文になります。大勢が同時に使うサービスでは、そうとは限りません。Claudeの公式文書も、同じ入力でも出力が変わることがあると書いています。</p>
<p>ずれの主な原因は、同時に処理される依頼の数が変わり、計算のまとめ方が変わることだと報告されています。公開された実験では、Qwen3-8Bに同じ依頼を温度0で1,000回送っています。すると、18通りの答えが出ました（答えは最大100トークン）。まとめる数で結果が変わらない計算に替えると、1通りになりました。</p>
<p>もう1つ、温度を指定しないときの値にも注意が要ります。vLLMのサーバーは、モデルの作者が配るおすすめ設定があれば、それを使います。仕事で使うときは、値を自分で書いておくと確かです。</p>` },
      },
    ],

    quiz: [
      { id: "lower", q: "温度を1から0.2に下げました。候補の確率は、どう変わりますか。", options: [
        { t: "1位の割合が増え、順位は変わらない", ok: true, why: "得点を小さな数で割ると差が広がり、1位に集まります。" },
        { t: "下位にいた候補が、1位に入れかわることがある", why: "どの得点も同じ数で割るので、順位は変わりません。" },
        { t: "確率の低い候補が、一覧から取り除かれる", why: "小さくなるだけで、消えはしません。取り除くのは、top-kやtop-pです。" },
        { t: "重みが少し書きかわり、慎重な答え方になる", why: "重みは変わりません。変わるのは、得点を確率に直すところだけです。" },
      ] },
      { id: "count", type: "number", q: "候補が5つあり、確率は70%・15%・10%・3%・2%です。top-pを0.8にすると、残る候補は何個でしょう。", answer: 2, unit: "個", why: "1位の70%では0.8に届きません。2位を足すと85%で、0.8に届くので、ここまでの2個が残ります。「上位8割の個数」を残す設定ではありません。" },
      { id: "same", type: "multi", q: "温度0で同じ質問を20回したら、20回とも同じ答えでした。ここから言えることはどれですか。", options: [
        { t: "温度を上げると、別の答えが出るかもしれない", ok: true, why: "温度0は、いつも1位を選ぶ設定です。2位より下の候補にも、確率は付いています。" },
        { t: "20回もそろったので、答えは正しいと考えてよい", why: "1位が間違っていれば、20回とも同じ間違いになります。" },
        { t: "モデルは、その答えにほとんど迷っていなかった", why: "迷っていても、1位なら毎回選ばれます。4節では、温度を1にすると答えが割れました。" },
        { t: "モデルは、ほかの答えに確率を付けていなかった", why: "選ばれなかっただけで、ほかの候補にも確率は付いています。" },
      ] },
      { id: "audit", q: "申請書を読み取る仕組みに、「同じ書類には、必ず同じ結果を返すこと」という条件が付きました。どう作るのがよいですか。", options: [
        { t: "温度を低くし、一度出した結果を保存して使い回す", ok: true, why: "ばらつきを減らしたうえで、同じ結果になることを外側の仕組みで守れます。" },
        { t: "温度を0にすれば条件を満たせるので、そのまま使う", why: "温度0でも、同時に処理される依頼の数などで、答えが変わることがあります。" },
        { t: "温度を0にし、top-pも小さくして、二重に固定する", why: "温度0で、もう1位だけを選んでいます。絞っても、計算の側で起きるずれは防げません。" },
        { t: "温度を高くして何度も読み取らせ、いちばん多い答えを選ぶ", why: "ばらつきを増やしてから選ぶので、多数派が毎回同じになる保証はありません。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「生成AIの温度って何？ 0にしておけば間違えない？」と聞かれました。2〜3文で説明してください。",
      points: ["候補の確率の、差の付き方を変える設定である", "低いと1位に集まり、高いとまれな候補も選ばれる", "0にしても、答えが正しくなるわけではない"],
      model: "温度は、次に来る候補の確率に、どれくらい差を付けるかを決める設定です。低くすると1位の候補に集まり、高くするとまれな候補まで選ばれて、文が壊れやすくなります。0にしても答えがそろいやすくなるだけで、1位が間違っていれば、同じ間違いをくり返します。",
    },

    sources: [
      { t: "Holtzman ほか（2020）, The Curious Case of Neural Text Degeneration（温度の働きと、top-p の提案）", u: "https://arxiv.org/abs/1904.09751" },
      { t: "Hinton ほか（2015）, Distilling the Knowledge in a Neural Network（温度つきの確率の式）", u: "https://arxiv.org/abs/1503.02531" },
      { t: "OpenAI, GPT-2 の公式コード（top-k の説明）", u: "https://github.com/openai/gpt-2/blob/master/src/generate_unconditional_samples.py" },
      { t: "vLLM, sampling_params.py（温度0の意味）", u: "https://github.com/vllm-project/vllm/blob/main/vllm/sampling_params.py" },
      { t: "vLLM, Quickstart（作者のおすすめ設定を既定値に使う）", u: "https://github.com/vllm-project/vllm/blob/main/docs/getting_started/quickstart.md" },
      { t: "Hugging Face, Generation strategies（いつも1位を選ぶと、くり返しやすい）", u: "https://github.com/huggingface/transformers/blob/main/docs/source/en/generation_strategies.md" },
      { t: "Welleck ほか（2019）, Neural Text Generation with Unlikelihood Training（くり返しと学習の目標）", u: "https://arxiv.org/abs/1908.04319" },
      { t: "Li ほか（2023）, Repetition In Repetition Out: Towards Understanding Neural Text Degeneration from the Data Perspective（くり返しと学習データ）", u: "https://arxiv.org/abs/2310.10226" },
      { t: "Peeperkorn ほか（2024）, Is Temperature the Creativity Parameter of Large Language Models?", u: "https://arxiv.org/abs/2405.00492" },
      { t: "Renze・Guven（2024）, The Effect of Sampling Temperature on Problem Solving in Large Language Models", u: "https://arxiv.org/abs/2402.05201" },
      { t: "Anthropic, 用語集（同じ入力でも出力が変わることがある）", u: "https://platform.claude.com/docs/en/about-claude/glossary" },
      { t: "Thinking Machines Lab, batch_invariant_ops（1,000回の実験）", u: "https://github.com/thinking-machines-lab/batch_invariant_ops" },
      { t: "Anthropic, API version 2026-10-21 への移行（温度などの指定の廃止）", u: "https://platform.claude.com/docs/en/api/migration-2026-10-21" },
    ],
  });
})((globalThis.Mame ??= {}));
