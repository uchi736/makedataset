/* attn: 前の言葉を見に行く */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;

  M.css("attn", `
.l-attn-text { display: flex; flex-wrap: wrap; gap: 8px 5px; align-items: flex-start; }
.l-attn-text .chip { padding-inline: 8px; }
.l-attn-text button.chip { min-height: 47px; }
.l-attn-text .l-attn-hid { background: repeating-linear-gradient(-45deg, var(--ink2) 0 5px, var(--edge) 5px 8px); border-color: var(--ink2); color: transparent; }
.l-attn-text .l-attn-hid .chip-sub { color: transparent; }
.l-attn-next { display: inline-grid; place-items: center; min-width: 3.4em; min-height: 47px; padding: 1px 12px; border: 2px dashed var(--shu); border-radius: 4px; background: var(--shu-wash); font-weight: 700; }
.l-attn-text.small { gap: 5px 4px; }
.l-attn-text.small .chip { padding-inline: 6px; }
.l-attn-text.small .l-attn-next { min-height: 34px; }

.l-attn-line { position: relative; display: flex; flex-wrap: wrap; gap: 30px 5px; padding-top: 48px; }
.l-attn-line.rows { padding-top: 0; }
.l-attn-line .chip { position: relative; padding-inline: 8px; min-height: 56px; }
.l-attn-line .l-attn-later { opacity: .4; border-style: dashed; }
.l-attn-lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.l-attn-lines path, .l-attn-head path { fill: none; stroke: var(--shu); stroke-linecap: round; }

.l-attn-grid { display: grid; grid-template-columns: 2.5em repeat(4, minmax(0, 1fr)); gap: 6px; align-items: center; }
.l-attn-grid > span { font-size: 14px; line-height: 1.4; color: var(--ink2); text-align: center; }
.l-attn-head { display: grid; justify-items: center; gap: 2px; width: 100%; padding: 5px 2px; border: 1.5px solid var(--edge); border-radius: 5px; background: var(--panel); }
.l-attn-head:hover { border-color: var(--ai); }
.l-attn-head[aria-pressed="true"] { border-color: var(--ai); box-shadow: inset 0 0 0 1.5px var(--ai); }
.l-attn-head svg { display: block; width: 100%; height: auto; }
.l-attn-head circle { fill: var(--edge); }
.l-attn-head circle.me { fill: var(--ai); }
.l-attn-cap { min-width: 2.6em; border-radius: 3px; font-size: 14px; line-height: 1.5; color: var(--ink2); white-space: nowrap; }
.l-attn-cap.found { padding: 0 5px; background: var(--shu-wash); color: var(--ink); font-weight: 700; }
.l-attn-head.cut { background: repeating-linear-gradient(-45deg, var(--wash) 0 5px, var(--line) 5px 7px); }
.l-attn-head.cut path { visibility: hidden; }

.l-attn-plane { display: block; width: 100%; max-width: 360px; margin: 0 auto; cursor: crosshair; }
.l-attn-plane .ring { fill: none; stroke: var(--line); }
.l-attn-plane text { font: 700 18px/1 var(--text); fill: var(--ink); text-anchor: middle; }
.l-attn-plane .of { font-weight: 400; font-size: 15px; fill: var(--ink2); }
.l-attn-plane .key { stroke: var(--muted); stroke-width: 3; }
.l-attn-plane .key + path { fill: var(--muted); }
.l-attn-plane .ask { stroke: var(--ai); stroke-width: 6; stroke-linecap: round; }
.l-attn-plane .grip { fill: var(--ai); stroke: var(--panel); stroke-width: 4; }
.l-attn-plane .hit { fill: transparent; touch-action: none; cursor: grab; }
.l-attn-calc { display: grid; grid-template-columns: max-content max-content minmax(30px, 1fr) max-content; gap: 6px 12px; align-items: center; }
.l-attn-calc > .th { font-size: 14px; line-height: 1.4; color: var(--ink2); }
.l-attn-calc .num { min-width: 2.6em; font: 400 15.5px/1.6 var(--mono); text-align: right; font-variant-numeric: tabular-nums; }
.l-attn-calc .bar-track i { transition: none; }
.l-attn-mix { display: flex; height: 52px; border: 1.5px solid var(--edge); border-radius: 4px; overflow: hidden; }
.l-attn-mix span { display: grid; place-items: center; overflow: hidden; white-space: nowrap; font-size: 15px; }
.l-attn-mix span + span { box-shadow: -1.5px 0 0 var(--edge); }

.l-attn-pair { display: flex; flex-wrap: wrap; gap: 20px 28px; align-items: start; }
.l-attn-pair > .l-attn-grid { flex: 4 1 310px; }
.l-attn-pair > .bars { flex: 3 1 250px; }
.l-attn-switch { display: flex; flex-wrap: wrap; gap: 16px 28px; align-items: start; }
.l-attn-switch > :first-child { flex: 1 1 290px; max-width: 390px; }
.l-attn-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.l-attn-no { font-size: 14px; line-height: 1.5; color: var(--ink2); }
.l-attn-two { display: flex; flex-wrap: wrap-reverse; gap: 20px 28px; }
.l-attn-two > * { flex: 1 1 250px; min-width: 0; grid-template-rows: auto 1fr; }
.l-attn-odd { font-weight: 700; text-decoration: underline wavy 2px var(--shu); text-underline-offset: 5px; text-decoration-skip-ink: none; }
.l-attn-tale .start { color: var(--ink2); }
`);

  /* 章を通して使う文。どれも、豆LLM が学習した言い回しに合わせてある */
  const START = "ある日、花子は畑へ行きました。", WHO = START + "畑で", THING = WHO + "花子は大きな", FOOD = "太郎の好きな食べ物は";
  const HEADS = [0, 1, 2].flatMap((l) => [0, 1, 2, 3].map((e) => [l, e]));
  const nameOf = (l, e) => `${l + 1}層目の${e + 1}番目`;
  const quote = (t) => (/^〔/.test(t) ? t : `「${t}」`);
  const read = (tok, text) => [tok.bos, ...tok.encode(text)];
  /** 見た先の割合を言葉ごとに合計し、多い順に並べる → [[言葉, 割合], …] */
  const spread = (w, words) => { const m = new Map(); w.forEach((v, i) => m.set(words[i], (m.get(words[i]) || 0) + v)); return [...m].sort((a, b) => b[1] - a[1]); };
  /** 2つの予想の違い。0なら同じ、1ならまったく別 */
  const shift = (a, b) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / 2;
  const kindOf = (t) => { const W = M.data.world; return W.names.includes(t) || W.animals.includes(t) ? "だれ" : W.places.includes(t) ? "どこ" : /[日朝]$/.test(t) ? "いつ" : null; };

  /* ------------------------------------------------ 頭の小さな図 (3・4・5節) */

  /** 見る側 q の丸から、前の一片へ出る線。太いほど大きな割合 */
  const mini = (w, q, n) => {
    const x = (i) => 7 + (i * 106) / Math.max(1, n - 1), y = 47, g = s("svg", { viewBox: "0 0 120 54", "aria-hidden": "true" });
    w.forEach((v, i) => {
      if (v < 0.03) return;
      const up = Math.min(56, 14 + (x(q) - x(i)) * 0.62);
      g.append(s("path", { d: i === q ? `M${x(q) - 2} ${y}C${x(q) - 12} ${y - 24} ${x(q) + 12} ${y - 24} ${x(q) + 2} ${y}` : `M${x(q)} ${y}C${x(q)} ${y - up} ${x(i)} ${y - up} ${x(i)} ${y}`, style: { "stroke-width": 0.6 + 6 * v, opacity: 0.25 + 0.75 * v } }));
    });
    for (let i = 0; i < n; i++) g.append(s("circle", { class: i === q ? "me" : null, cx: x(i), cy: y, r: i === q ? 4.5 : n > 12 ? 1.9 : 2.6, opacity: i > q ? 0.35 : 1 }));
    return g;
  };
  /** 3層×4個のボタン。update({att, q, n, on, cut, cap}) で描き直す。cap(l, e) は下の字 [文字, 目立たせるか, 読み上げ] */
  const headGrid = ({ label, onPick }) => {
    const cards = HEADS.map(([l, e]) => {
      const cap = h("span.l-attn-cap"), slot = h("span", { style: { display: "block", width: "100%" } });
      return { l, e, cap, slot, el: h("button.l-attn-head", { type: "button", onclick: () => onPick(l, e) }, slot, cap) };
    });
    const el = h("div.l-attn-grid", { role: "group", "aria-label": label }, h("span"), [1, 2, 3, 4].map((n) => h("span", n + "番目")), [0, 1, 2].map((l) => [h("span", l + 1 + "層目"), cards.filter((c) => c.l === l).map((c) => c.el)]));
    return { el, update({ att, q, n, on, cut = () => false, cap }) {
      for (const c of cards) {
        const [t, found, say] = cap(c.l, c.e);
        put(c.slot, mini(att[c.l][c.e][q], q, n));
        c.cap.textContent = t;
        c.cap.classList.toggle("found", !!found);
        c.el.classList.toggle("cut", cut(c.l, c.e));
        c.el.setAttribute("aria-pressed", on(c.l, c.e));
        c.el.setAttribute("aria-label", `${nameOf(c.l, c.e)} ${say || t}`);
      }
    } };
  };

  /** 文の札と、見る側の札から前の札へのびる線。札を押すと見る側が変わる */
  const reach = ({ label, onPick }) => {
    const lines = s("svg.l-attn-lines", { "aria-hidden": "true" }), el = h("div.l-attn-line", { role: "group", "aria-label": label });
    let chips = [], w = [], q = -1;
    const draw = () => {
      if (!el.isConnected || !chips[q]) return;
      const rows = chips.at(-1).offsetTop > chips[0].offsetTop + 9;
      el.classList.toggle("rows", rows);
      const box = el.getBoundingClientRect(), at = (c) => { const b = c.getBoundingClientRect(); return { x: b.left - box.left + b.width / 2, y0: b.top - box.top, y1: b.bottom - box.top }; }, a = at(chips[q]);
      put(lines, w.map((v, i) => {
        if (v < 0.03) return null;
        // 札が2段以上に折り返したら、1段目どうしの線は下のすき間を通す
        const b = at(chips[i]), low = rows && a.y0 < 9, y = low ? a.y1 : a.y0, up = (low ? -1 : 1) * Math.min(rows ? 34 : 60, 26 + Math.abs(a.x - b.x) * 0.2);
        const d = i === q ? `M${a.x - 5} ${y}C${a.x - 20} ${y - Math.sign(up) * 30} ${a.x + 20} ${y - Math.sign(up) * 30} ${a.x + 5} ${y}`
          : Math.abs(a.y0 - b.y0) < 9 ? `M${a.x} ${y}C${a.x} ${y - up} ${b.x} ${y - up} ${b.x} ${y}`
          : `M${a.x} ${a.y0}C${a.x} ${a.y0 - 34} ${b.x} ${b.y1 + 34} ${b.x} ${b.y1}`;
        return s("path", { d, style: { "stroke-width": 1 + 8 * v, opacity: 0.25 + 0.7 * v } });
      }));
    };
    new ResizeObserver(() => requestAnimationFrame(draw)).observe(el);
    return { el, update(words, weights, from) {
      const had = chips.indexOf(document.activeElement);
      w = Array.from(weights); q = from;
      chips = words.map((t, i) => {
        const v = w[i] || 0;
        return h("button.chip", { type: "button", class: [/^〔/.test(t) && "mark", i === q && "active", v > 0.78 && "deep", i > q && "l-attn-later"].filter(Boolean).join(" "), style: { "--w": (v * 100).toFixed(1) + "%" }, "aria-pressed": i === q, "aria-label": i > q ? `${t}（まだ見えない）` : `${t} ${fmt.pct(v, 0)}`, onclick: () => onPick(i) }, h("span.chip-text", t), h("span.chip-sub", v >= 0.045 ? fmt.pct(v, 0) : ""));
      });
      put(el, lines, chips);
      if (had >= 0) chips[had]?.focus({ preventScroll: true });
      draw();
    } };
  };

  M.lesson("attn", {
    goals: ["前の言葉の情報を、どう集めているかを説明できる", "豆LLMが、どの言葉を見に行っているかを確かめる", "「よく見ている」を「答えの理由」と言ってよいか判断できる"],

    steps: [
      {
        id: "hide",
        title: "どの言葉が効いているのか",
        labTitle: "一片を隠してみる",
        text: `<p>「ある日、花子は畑へ行きました。畑で」の続きを、豆LLMはほぼ100%の確率で「花子」と予想します。名前が出てきたのは、8片も前です。どうやって見つけたのでしょうか。</p>
<p><mark>どの言葉が効いているかは、隠してみると分かります</mark>。札を押すと、その一片を、意味のない印〔未知〕に置きかえて計算し直します。もう一度押すと戻ります。</p>
<p>前の言葉を見に行って、使える情報を取ってくる仕組みを[[attention|注意機構]]といいます。いまのLLMの土台になった[[transformer|Transformer]]（2017年）は、これを中心に組み立てられました。</p>`,
        tasks: [
          { id: "two", text: "1つ隠すだけで1位が変わる一片を、2つ見つける" },
          { id: "fish", text: "「とれた物」の文で、1位を「魚」に変える" },
          { id: "map", text: "「1つずつ隠して調べる」を押し、効いている一片の数を確かめる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok;
          const texts = [["だれの話か", WHO], ["とれた物", THING], ["好物", FOOD]].map(([t, text]) => { const ids = read(tok, text), base = M.softmax(model.run(ids).logits); return { t, text, ids, words: ids.map((i) => tok.vocab[i]), base, top: M.argmax(base), map: null }; });
          const line = h("div.l-attn-text", { role: "group", "aria-label": "文。押すとその一片を隠す" }), next = h("span.l-attn-next"), bars = ui.nextBars({ tok, n: 5 }), say = h("p", { "aria-live": "polite" }), key = ui.note();
          const found = (ctx.state.found ??= new Set());
          let cur = texts[0], hid = new Set(), chips = [], busy = false;
          const guess = (set) => M.softmax(model.run(cur.ids.map((id, i) => (set.has(i) ? tok.unk : id))).logits);
          /** 隠した一片の呼び方。「花子」、「畑」の片方、2つの「畑」 */
          const names = () => [...new Set([...hid].sort((a, b) => a - b).map((i) => cur.words[i]))].map((t) => {
            const all = cur.words.filter((x) => x === t).length, n = [...hid].filter((i) => cur.words[i] === t).length;
            return n > 1 ? `${n}つの${quote(t)}` : quote(t) + (all > 1 ? "の片方" : "");
          }).join("と");
          const paint = (set = hid) => {
            const p = guess(set), top = M.argmax(p);
            chips.forEach((c, k) => {
              const i = k + 1, v = cur.map?.[i] || 0, off = set.has(i);
              c.className = "chip" + (off ? " l-attn-hid" : v > 0.78 ? " deep" : "");
              c.style.setProperty("--w", v * 100 + "%");
              c.lastChild.textContent = v >= 0.1 ? fmt.pct(v, 0) : "";
              c.setAttribute("aria-pressed", off);
              c.setAttribute("aria-label", cur.words[i] + (off ? "（隠している）" : v >= 0.1 ? ` 隠すと${fmt.pct(v, 0)}入れかわる` : ""));
            });
            key.textContent = "青い縦線は、何も隠さないときの確率です。" + (cur.map ? "札の数字は、その一片だけを隠したときに、予想が入れかわった割合です。1割より小さいものは省いています。" : "");
            next.textContent = tok.vocab[top];
            bars.update(p, { ghost: cur.base, max: 1 });
            return { top, moved: shift(p, cur.base) };
          };
          const tell = ({ top, moved }) => {
            const was = quote(tok.vocab[cur.top]), now = quote(tok.vocab[top]);
            say.textContent = !hid.size ? "いまは、何も隠していません。札を押してみてください。"
              : top === cur.top ? (moved < 0.1 ? `${names()}を隠しても、予想はほとんど変わりません。` : `${names()}を隠すと確率が動きましたが、1位は${was}のままです。`)
              : `${names()}を隠すと、1位が${was}から${now}に変わりました。` + (
                cur.text === THING && now === "「魚」" ? "畑の話だと分からなくなり、学習した文章でいちばん多い「大きな魚」に戻りました。"
                : hid.size > 1 && found.size < 2 ? "2つ以上隠すと、どれが効いたのか分かりません。1つずつ確かめるときは、「全部戻す」を押してください。"
                : cur.text === FOOD && now === "「何」" ? "「何」は、「何ですか」と続く問いの文の始まりです。"
                : cur.text === WHO && hid.size === 1 && hid.has(3) ? "だれかの名前が来ることは分かっても、だれなのかが分かりません。"
                : hid.has(cur.ids.length - 1) ? "直前の一片は、次にどんな種類の言葉が来るかの手がかりです。" : "");
          };
          const press = (i) => {
            if (busy) return;
            hid.has(i) ? hid.delete(i) : hid.add(i);
            const r = paint();
            tell(r);
            if (hid.size === 1 && r.top !== cur.top) { found.add(cur.t + [...hid][0]); if (found.size > 1) ctx.done("two"); }
            if (cur.text === THING && tok.vocab[r.top] === "魚") ctx.done("fish");
          };
          const ask = ui.guess({
            q: "この文には「畑」が2つあります。1つだけ隠すと、予想はどうなるでしょう。",
            options: ["畑の話だと分からなくなる", "ほとんど変わらない"],
            reveal: (i) => {
              hid = new Set([5]);
              const r = paint(), same = r.moved < 0.1;
              tell(r);
              return (same === (i === 1) ? "そのとおりです。" : "") + (same ? "ほとんど変わりません。もう1つの「畑」が残っているからです。では、2つとも隠すとどうなるでしょう。" : "予想が大きく変わりました。");
            },
          });
          const open = () => {
            chips = cur.words.slice(1).map((t, k) => h("button.chip", { type: "button", onclick: () => press(k + 1) }, h("span.chip-text", t), h("span.chip-sub")));
            put(line, chips, next);
            ask.hidden = cur.text !== THING;
            hid = new Set(); tell(paint());
          };
          const pick = ui.seg({ label: "当てるもの", options: texts.map((x, i) => ({ v: i, t: x.t })), onChange: (i) => { cur = texts[i]; open(); } });
          const scan = ui.button("1つずつ隠して調べる", async () => {
            if (busy) return;
            const me = cur, map = [];
            busy = true; me.map = map; hid = new Set();
            for (let i = 1; i < me.ids.length && cur === me; i++) {
              map[i] = paint(new Set([i])).moved;
              say.textContent = `「${me.words[i]}」を隠しています。`;
              await M.sleep(M.calm() ? 0 : 130);
              if (ctx.signal.aborted) return;
            }
            busy = false;
            if (cur !== me) { me.map = null; return; }
            paint();
            say.textContent = `${me.ids.length - 1}片のうち、1つ隠しただけで予想が大きく変わるのは${map.filter((v) => v > 0.2).length}つでした。` + (me.text === THING ? "ただし、2つある「畑」のように、片方を隠すだけでは見えない効き目もあります。" : "");
            ctx.done("map");
          }, { kind: "sub" });
          const clear = ui.button("全部戻す", () => { if (!busy) { hid = new Set(); tell(paint()); } }, { kind: "sub" });
          root.append(pick.el, ask, line, say, bars.el, ui.row(scan, clear), key);
          open();
        },
        point: `<p>予想に効いている言葉は、文のごく一部でした。<mark>どの言葉が要るかは、いま何を当てたいかで変わります</mark>。</p>
<p>同じ情報が2か所にあれば、片方を隠しても困りません。1つ隠して変わらなかったからといって、その言葉が要らないとは言い切れません。</p>`,
      },
      {
        id: "qkv",
        title: "探しもの・見出し・中身",
        labTitle: "模型で試す",
        text: `<p>どこを見に行くかは、計算で決まります。次を当てようとしている「いまの位置」は、どんな情報がほしいかを表す<b>探しもの</b>を出します。前の一片はどれも、何の情報があるかを表す<b>見出し</b>と、渡す<b>中身</b>を持っています（[[qkv|クエリ・キー・バリュー]]）。背表紙を見て本を選び、中を読むのに似ています。</p>
<p>探しものと見出しの向きが近いほど、得点は高くなります。その得点を、合計が100%の割合に直します（[[softmax|ソフトマックス]]）。<mark>この割合で中身を混ぜたものが、いまの位置に届きます</mark>。</p>
<p>実験の図は、この仕組みを平面に縮めた模型です。「大きな」の位置になったつもりで、探しものを動かしてみましょう。</p>`,
        tasks: [
          { id: "aim", text: "「畑」の割合を9割以上にする" },
          { id: "half", text: "「花子」と「畑」を、どちらも4割以上にする" },
          { id: "long", text: "向きは変えずに、長さのつまみを左端から右端まで動かし、割合の動きを見る" },
        ],
        lab(root, ctx) {
          const U = 34, KEY = 2, rad = Math.PI / 180;
          const keys = [{ t: "花子", of: "名前", at: 150, say: "主役は花子" }, { t: "畑", of: "場所", at: 34, say: "畑の話" }, { t: "行きました", of: "動作", at: 270, say: "出かけた" }];
          let ang = 205, len = 1.4, still = { lo: len, hi: len };
          const xy = (a, r) => [Math.cos(a * rad) * r, -Math.sin(a * rad) * r];
          const tip = (a, r, k) => { const [x, y] = xy(a, r), p = (d) => { const [u, v] = xy(a + d, k); return `${(x + u).toFixed(1)} ${(y + v).toFixed(1)}`; }; return `M${p(0)}L${p(140)}L${p(-140)}z`; };
          const ask = s("line.ask", { x1: 0, y1: 0 }), grip = s("circle.grip", { r: 13 }), hit = s("circle.hit", { r: 26 });
          const arrows = keys.map((k) => { const [x, y] = xy(k.at, KEY * U - 4); return [s("line.key", { x1: 0, y1: 0, x2: x, y2: y }), s("path", { d: tip(k.at, KEY * U, 9) })]; });
          const tags = keys.map((k) => { const [x, y] = xy(k.at, 138), w = k.t.length * 18 + 20; k.box = s("rect", { x: x - w / 2, y: y - 22, width: w, height: 44, rx: 4, style: { stroke: "var(--edge)" } }); return s("g", k.box, s("text", { x, y: y - 2 }, k.t), s("text.of", { x, y: y + 16 }, k.of)); });
          const plane = s("svg.l-attn-plane", { viewBox: "-160 -108 320 272", role: "img", "aria-label": "3つの見出しの矢印と、1つの探しものの矢印を描いた平面" }, [1, 2, 3].map((r) => s("circle.ring", { r: r * U })), arrows, tags, ask, grip, hit);
          const cells = keys.map((k) => ({ score: h("span.num"), fill: h("i"), pct: h("span.num"), part: h("span", h("b", { style: { "font-weight": 400 } }, k.say)) }));
          const calc = h("div.l-attn-calc", ["見出し", "得点", "割合", ""].map((t) => h("span.th", t)), keys.map((k, i) => [h("span", k.t), cells[i].score, h("span.bar-track", { style: { "--bar": "var(--shu)" } }, cells[i].fill), cells[i].pct]));
          const mix = h("div.l-attn-mix", { role: "img" }, cells.map((c) => c.part)), say = h("p", { "aria-live": "polite" });
          const where = (a) => { const d = keys.map((k) => ({ t: k.t, d: Math.abs(((a - k.at + 540) % 360) - 180) })).sort((x, y) => x.d - y.d); return d[0].d <= 14 ? `「${d[0].t}」の向き` : `「${d[0].t}」と「${d[1].t}」の間`; };
          const paint = (touched) => {
            const score = keys.map((k) => len * KEY * Math.cos((ang - k.at) * rad)), w = M.softmax(score), [x, y] = xy(ang, len * U);
            ask.setAttribute("x2", x); ask.setAttribute("y2", y);
            for (const c of [grip, hit]) { c.setAttribute("cx", x); c.setAttribute("cy", y); }
            keys.forEach((k, i) => {
              const c = cells[i], tint = `color-mix(in srgb, var(--shu) ${(w[i] * 60).toFixed(1)}%, var(--panel))`;
              k.box.style.fill = c.part.style.background = tint;
              c.score.textContent = fmt.fixed(score[i], 1).replace("-", "−"); c.fill.style.width = c.part.style.width = w[i] * 100 + "%"; c.pct.textContent = fmt.pct(w[i], 0);
              c.part.firstChild.style.visibility = w[i] < 0.27 ? "hidden" : "";
            });
            mix.setAttribute("aria-label", keys.map((k, i) => `${k.say} ${fmt.pct(w[i], 0)}`).join("、"));
            const [a, b, c] = M.top(w, 3), seen = (p) => Math.round(p * 100), half = seen(b.p) >= 40; // 画面に出している割合で判断する
            say.textContent = seen(a.p) >= 90 ? `ほとんど「${keys[a.id].t}」の中身だけが届きます。`
              : half ? `「${keys[a.id].t}」と「${keys[b.id].t}」の中身が、どちらも4割以上届きます。`
              : c.p >= 0.2 ? "矢印が短いので、3つの中身がどれも混ざって届きます。"
              : `「${keys[a.id].t}」の中身を多めに、ほかの中身も混ざって届きます。`;
            if (touched && seen(w[1]) >= 90) ctx.done("aim");
            if (touched && half && c.id === 2) ctx.done("half");
          };
          const place = (e) => {
            const b = plane.getBoundingClientRect(), k = 320 / b.width, x = (e.clientX - b.left) * k - 160, y = 108 - (e.clientY - b.top) * k;
            ang = Math.atan2(y, x) / rad; len = Math.min(3, Math.hypot(x, y) / U); still = { lo: len, hi: len };
            turn.set(((Math.round(ang) % 360) + 360) % 360); grow.set(len); paint(true);
          };
          let drag = false;
          hit.addEventListener("pointerdown", (e) => { drag = true; hit.setPointerCapture(e.pointerId); e.preventDefault(); });
          hit.addEventListener("pointermove", (e) => drag && place(e));
          for (const t of ["pointerup", "pointercancel"]) hit.addEventListener(t, () => (drag = false));
          plane.addEventListener("click", (e) => e.target !== hit && place(e));
          const turn = ui.slider({ label: "向き", min: 0, max: 360, step: 1, value: ang, show: where, onInput: (v) => { ang = v; still = { lo: len, hi: len }; paint(true); } });
          const grow = ui.slider({ label: "長さ", min: 0, max: 3, step: 0.1, value: len, show: (v) => fmt.fixed(v, 1), onInput: (v) => {
            len = v; still.lo = Math.min(still.lo, v); still.hi = Math.max(still.hi, v); paint(true);
            if (still.lo <= 0.5 && still.hi >= 2) ctx.done("long");
          } });
          root.append(
            ui.note("模型です。青い矢印が「大きな」の探しもの、灰色の矢印が前の3片の見出しです。見出しの向きは、分かりやすいように手で決めました。"),
            h("div.split", { style: { "align-items": "center" } }, plane, h("div.stack", calc, ui.group("「大きな」に届く中身", mix))),
            h("div.split", turn.el, grow.el), say, ui.note("青い矢印の先は、つかんで動かすこともできます。"));
          paint();
        },
        point: `<p><mark>探しものに近い見出しほど、大きな割合で中身が届きます</mark>。矢印が長いほど1つに絞られ、短いと、どれも同じくらい混ざります。</p>
<p>豆LLMの矢印は、1本が24個の数でできています。数は増えても、計算の順番は模型と同じです。割合は「注意の重み」とも呼ばれます。[[no:next]]の重み（学習で決まる数）とは別のもので、文章が変わるたびに計算し直されます。</p>`,
      },
      {
        id: "heads",
        title: "12個の頭をのぞく",
        labTitle: "頭が見ている先",
        text: `<p>知りたいことは1つではありません。「だれの話か」「どこの話か」を同時に調べるため、見に行く係をいくつも並べます。この係を[[head|ヘッド]]、日本語で「頭」と呼びます。豆LLMは計算を3段（3層）重ねた作りで、1層に4つずつ、全部で12個の頭があります。重み1,750億個のGPT-3は、1層に96個です。</p>
<p>何を見るかを、人が割り当てたわけではありません。<mark>頭の役割は、学習の結果として分かれたものです</mark>。小さな図の線は、太いほど大きな割合を表します。押すと、くわしく見られます。</p>
<p>文の札を押すと、見る側の位置が変わります。見に行けるのはその位置までで、[[mask|後ろの一片は隠されています]]。</p>`,
        tasks: [
          { id: "who", text: "「花子」に9割以上を向けている頭を見つける" },
          { id: "where", text: "「畑」に9割以上を向けている頭を見つける" },
          { id: "same", text: "文を替えて、同じ頭がこんどは何を見るかを確かめる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, seen = (ctx.state.seen ??= {});
          const texts = [["花子と畑", START], ["太郎と海", "ある朝、太郎は海へ出かけました。"], ["長い話", WHO + "花子は大根をぬきました。帰り道、"]];
          const say = h("p", { "aria-live": "polite", style: { "min-height": "3.7em" } });
          let at = 0, q, l = 0, e = 0, words, att;
          const paint = () => {
            line.update(words, att[l][e][q], q);
            grid.update({ att, q, n: words.length, on: (a, b) => a === l && b === e, cap: (a, b) => { const r = seen[a + "." + b]; return r ? (r.role ? [r.role, true] : ["不明"]) : ["?", false, "まだ見ていない"]; } });
          };
          const look = () => {
            const w = att[l][e][q], me = `${nameOf(l, e)}の頭は、`, rec = (seen[l + "." + e] ??= { role: null, in: new Set() }), sum = { だれ: 0, どこ: 0, いつ: 0 };
            w.forEach((v, i) => { const k = kindOf(words[i]); if (k) sum[k] += v; });
            const kind = Object.keys(sum).sort((a, b) => sum[b] - sum[a])[0], hit = [...w.keys()].filter((i) => kindOf(words[i]) === kind && w[i] >= 0.03), name = words[hit[0]], top = spread(w, words);
            if (sum[kind] >= 0.9) {
              if (q === words.length - 1) rec.role ??= kind;
              if (name === "花子") ctx.done("who");
              if (name === "畑") ctx.done("where");
            }
            if (rec.role === kind && sum[kind] >= 0.8) {
              rec.in.add(at);
              say.textContent = me + (hit.length > 1 ? `${hit.length}つの「${name}」に、合わせて` : `「${name}」に`) + `${fmt.pct(sum[kind], 0)}を向けています。「${kind}」を見る頭です。` + (rec.in.size > 1 ? "文を替えても、役割は同じでした。" : "");
              if (rec.in.size > 1) ctx.done("same");
            } else say.textContent = me + (top[0][1] > 0.5 ? `${quote(top[0][0])}に${fmt.pct(top[0][1], 0)}を向けています。` : `${top.slice(0, 3).map(([t, v]) => quote(t) + fmt.pct(v, 0)).join("、")}など、あちこちに分かれています。` + (rec.role ? `この位置では、「${rec.role}」を見ていません。` : "はっきりした役割は見えません。"));
          };
          const show = () => { look(); paint(); };
          const line = reach({ label: "文。押すと、見る側の位置が変わる", onPick: (i) => { q = i; show(); } });
          const grid = headGrid({ label: "12個の頭", onPick: (a, b) => { l = a; e = b; show(); } });
          const load = (i) => {
            const ids = read(tok, texts[i][1]);
            at = i; words = ids.map((k) => tok.vocab[k]); q = ids.length - 1; att = model.run(ids, { inspect: true }).att;
            show();
          };
          root.append(ui.seg({ label: "読ませる文", options: texts.map(([t], i) => ({ v: i, t })), onChange: load }).el, line.el, say, grid.el, ui.note("青い丸が、見る側の位置です。〔始〕は、文章の始まりを表す印です。"));
          load(0);
        },
        point: `<p>「だれ」「どこ」「いつ」を見る頭が、別々にありました。太郎の話に替えても、同じ頭が同じ役割で働きます。長い話では、15片も前の「花子」を見に行く頭もあります。</p>
<p>ただし、いつも同じ所を見るわけではありません。見る側の位置や文の種類が変われば、見る先も変わります。そして、いまの位置より後ろは見えません。<mark>使えるのは、すでに書かれた言葉だけです</mark>。</p>`,
        more: { title: "くり返しをまねる頭と、先頭に集まる注意", html: `<p>大きなモデルでも、頭の役割は調べられています。よく知られているのは、「前にAの次にBが来たから、今度もAの次はBだろう」と、くり返しの型をまねる頭です。「インダクションヘッド」と呼ばれます。</p><p>文章の先頭に大きな注意が集まることも、よくあります。先頭の言葉が大事だからではありません。豆LLMにも、似た例があります。「どこ」を見る頭（3層目の1番目）に、場所の出てこない「太郎の好きな食べ物は」を読ませると、〔始〕に59%を向けました。その理由の説明は、1つではありません。余った注意の置き場になっているという見方や、情報が混ざりすぎるのを防いでいるという見方があります。</p>` },
      },
      {
        id: "cut",
        title: "頭を止めて、役割を確かめる",
        labTitle: "頭を1つだけ止める",
        text: `<p>「畑」を見ている頭は、いくつもありました。そのどれが、答えに効いているのでしょうか。見ている先を調べただけでは、まだ分かりません。</p>
<p>そこで、<mark>頭を1つだけ止めて、予想がどう変わるかを見ます</mark>。止めた頭からは、何も届かなくなります。ほかの部分は、ふだんのまま動きます。</p>
<p>起こしてほしい「忘れ方」は3つあります。小さな図の線を手がかりに、どの頭を止めると起きるかを探してください。</p>`,
        tasks: [
          { id: "where", text: "「とれた物」で場所を忘れさせ、1位を「魚」にする" },
          { id: "who", text: "「好物」でだれの話かを忘れさせ、「豆腐」を1位から落とす" },
          { id: "what", text: "「好物」で何を聞かれたかを忘れさせ、食べ物ではない答えを混ぜる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok;
          const tests = [["とれた物", THING], ["好物", FOOD]].map(([t, text]) => { const ids = read(tok, text), r = model.run(ids, { inspect: true }), log = (ctx.state[t] ??= {}); return { t, text, ids, words: ids.map((i) => tok.vocab[i]), q: ids.length - 1, att: r.att, base: M.softmax(r.logits), log }; });
          const line = h("div.l-attn-text.small"), bars = ui.nextBars({ tok, n: 5 }), say = h("p", { "aria-live": "polite" });
          let cur = tests[0], cut = null; // 止めている頭 [層, 番号]。12個とも止めたら "all"
          /** その頭が見ていた先を、ひとことで */
          const aim = (w) => {
            const [a, b] = spread(w, cur.words);
            return a[1] >= 0.5 ? `${quote(a[0])}に${fmt.pct(a[1], 0)}を向けていた頭` : a[1] + b[1] >= 0.6 ? `${quote(a[0])}と${quote(b[0])}に${fmt.pct(a[1] + b[1], 0)}を向けていた頭` : "あちこちを少しずつ見ていた頭";
          };
          const tell = (p, moved) => {
            const of = (t) => p[tok.id.get(t)];
            if (!cut) return "いまは、12個とも動いています。止める頭を押してください。";
            if (cut === "all") return `前の言葉は、1つも届きません。いまの一片「${cur.words[cur.q]}」だけを手がかりに当てています。`;
            const me = `${nameOf(...cut)}を止めました。${aim(cur.att[cut[0]][cut[1]][cur.q])}`;
            if (cur.text === THING && of("魚") > 0.5) { ctx.done("where"); return me + "です。畑の話だと分からなくなり、学習した文章でいちばん多い「大きな魚」に戻りました。1節で「畑」を2つとも隠したときと、よく似た崩れ方です。"; }
            if (cur.text === THING && moved > 0.05) return me + "ですが、止めても畑の話のままです。大根といもの順だけが入れかわりました。";
            if (cur.text === FOOD && of("何") > 0.5) { ctx.done("who"); return me + "です。食べ物の話だとは分かっていますが、だれの話かを忘れました。1位の「何」は、「何ですか」と続く問いの文の始まりです。1節で「太郎」を隠したときと、ほとんど同じ崩れ方です。"; }
            if (cur.text === FOOD && of("農家") > 0.1) { ctx.done("what"); return me + "です。太郎の話だとは分かっていますが、何を聞かれたかを忘れました。森は家の近く、農家は仕事、小鳥は飼っている動物です。"; }
            return me + "です。止めても、予想はほとんど変わりません。";
          };
          const paint = () => {
            const all = cut === "all", is = (l, e) => all || (!!cut && cut[0] === l && cut[1] === e), off = new Set(HEADS.filter((x) => is(...x)).map((x) => x.join(".")));
            const p = cut ? M.softmax(model.run(cur.ids, { off }).logits) : cur.base, moved = shift(p, cur.base), w = cut && !all ? cur.att[cut[0]][cut[1]][cur.q] : [];
            if (cut && !all) cur.log[cut.join(".")] = moved;
            grid.update({ att: cur.att, q: cur.q, n: cur.ids.length, on: is, cut: is, cap: (l, e) => { const v = cur.log[l + "." + e]; return v == null ? ["?", false, "まだ止めていない"] : [fmt.pct(v, 0), v > 0.2, `止めると予想が${fmt.pct(v, 0)}入れかわる`]; } });
            put(line, cur.words.map((t, i) => h("span.chip", { class: [/^〔/.test(t) && "mark", all && i < cur.q && "l-attn-hid", w[i] > 0.78 && "deep"].filter(Boolean).join(" "), style: { "--w": (w[i] || 0) * 100 + "%" } }, t)), h("span.l-attn-next", tok.vocab[M.argmax(p)]));
            bars.update(p, { ghost: cur.base, max: 1 });
            say.textContent = tell(p, moved);
            every.textContent = all ? "12個とも動かす" : "12個とも止める";
          };
          const grid = headGrid({ label: "止める頭を選ぶ", onPick: (l, e) => { cut = cut && cut[0] === l && cut[1] === e ? null : [l, e]; paint(); } });
          const every = ui.button("12個とも止める", () => { cut = cut === "all" ? null : "all"; paint(); }, { kind: "sub" });
          const pick = ui.seg({ label: "当てるもの", options: tests.map((x, i) => ({ v: i, t: x.t })), onChange: (i) => { cur = tests[i]; cut = null; paint(); } });
          root.append(pick.el, line, h("div.l-attn-pair", grid.el, bars.el), say, h("div", every),
            ui.note("札の濃さは、止めた頭が見ていた割合です。小さな図の数字は、止めたときに予想が入れかわった割合です。青い縦線は、ふだんの確率です。"));
          paint();
        },
        point: `<p>頭を1つ止めると、その頭が運んでいた情報だけが届かなくなりました。前の言葉の情報は、頭を通ってしか届きません。</p>
<p>一方、「畑」に6割を向けていた頭（2層目の4番目）を止めても、予想は畑の話のままでした。<mark>どこを見ているかは手がかりになりますが、答えの理由の証明にはなりません</mark>。</p>`,
        more: { title: "注意の割合から、答えの理由が分かるか", html: `<p>研究者のあいだでも、議論になりました。2019年の研究は、いまのLLMより前の型のモデルを調べました。注意の割合をわざと大きく変えても、ほぼ同じ予想になる例が、多く見つかりました。</p><p>同じ年に、反論の論文も出ています。「説明の役に立たない」とまでは言い切れない、という内容です。手がかりにはなるが、それだけでは理由の証明にならない、と受け止めるのが安全です。</p>` },
      },
      {
        id: "tale",
        title: "止めたまま、お話を書かせる",
        labTitle: "頭を止めて、話を書かせる",
        text: `<p>[[no:next]]で見たとおり、選ばれた一片は、次を当てる材料になります。1か所の予想がずれると、そのあとの話も変わっていきます。</p>
<p>そこで、頭を止めたまま、お話を最後まで書かせてみましょう。止められるのは、「どこ」の頭1つと、「だれ」の頭2つです。いちばん確率の高い一片を選び続けるので、同じ設定なら毎回同じ話になります。</p>
<p><mark>文のなめらかさと、話のつじつまは、別のものです</mark>。頭を止めると、どちらが崩れるかに注目してください。</p>`,
        tasks: [
          { id: "swap", text: "主役を、花子から別の人に入れかえる" },
          { id: "dig", text: "畑で「魚」をほらせる" },
          { id: "lucky", text: "「どこ」の頭を止めても、つじつまが合う行き先を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, W = M.data.world, people = [...W.names, ...W.animals], things = new Set(Object.values(W.things).flat().map((x) => x[0]));
          const cut = new Set(), start = () => `ある日、花子は${place}へ行きました。`;
          let place = "畑", job = 0;
          /** つじつまの合わない一片。その場所では手に入らない物と、まだ登場していない人 */
          const odd = (w) => {
            const met = new Set(["花子"]), bad = [];
            let here = null;
            w.forEach((t, i) => { if (people.includes(t) && w[i + 1] === "に" && w[i + 2] === "会いました") met.add(t); });
            w.forEach((t, i) => {
              if (t === "。") here = null;
              if (W.places.includes(t) && w[i + 1] === "で") here = t;
              if (here && things.has(t) && !W.things[here].some((x) => x[0] === t)) bad.push({ i, t, thing: true });
              if (people.includes(t) && !met.has(t)) bad.push({ i, t });
            });
            return bad;
          };
          const story = (off) => {
            const out = [];
            for (const { id } of model.generate(read(tok, start()), { max: 90, sampler: M.greedy, stop: tok.eos, off })) if (id !== tok.eos) out.push(tok.vocab[id]);
            return { out, bad: odd(out) };
          };
          const type = async (box, { out, bad }, wait, alive) => {
            const body = h("span"), wrong = new Set(bad.map((b) => b.i));
            put(box, h("span.start", start()), body);
            for (let i = 0; i < out.length && alive(); i++) { body.append(h("span", { class: wrong.has(i) ? "l-attn-odd" : null }, out[i])); if (wait) await M.sleep(wait); }
          };
          const usual = h("p.out.l-attn-tale"), now = h("p.out.l-attn-tale", { "data-empty": "予想を選ぶと、ここに書きます。" }), say = h("p", { "aria-live": "polite", style: { "min-height": "3.7em" } });
          const tell = ({ out, bad }) => {
            const man = bad.find((b) => !b.thing), thing = bad.find((b) => b.thing), where = cut.has("2.0"), twin = man && out.some((t, i) => t === man.t && out[i + 1] === "は" && out[i + 2] === t);
            if (man) ctx.done("swap");
            if (thing && place === "畑" && thing.t === "魚") ctx.done("dig");
            if (where && !bad.length) ctx.done("lucky");
            say.textContent = !cut.size ? "3つとも動いています。ふだんの話と同じです。"
              : bad.length ? [man && `主役が、いつのまにか「${man.t}」に入れかわりました。`, twin && `「${man.t}は${man.t}に」と、人の区別もつかなくなっています。`, thing && `「${thing.t}」${man ? "も" : "が"}出てきました。豆の村の話では、${place}で手に入る物は、${W.things[place].map((x) => x[0]).join("・")}だけです。`, "それでも、文はなめらかなままです。", thing && !man && `「${place}で」と書けているのは、ほかにも「どこ」を見る頭があるからです。`].filter(Boolean).join("")
              : where ? `「どこ」の頭を止めたのに、つじつまは合っています。「${out.find((t) => things.has(t))}」は、${place}ならたまたま正しい物だからです。`
              : "細かい筋は変わっても、主役は花子のままです。もう1つの「だれ」の頭が、名前を運んでいます。";
          };
          const run = async () => {
            const me = ++job, alive = () => me === job && !ctx.signal.aborted, r = story(cut);
            say.textContent = "書いています。";
            await type(now, r, M.calm() ? 0 : 24, alive);
            if (alive()) tell(r);
          };
          const cards = [[2, 0, "どこ"], [1, 1, "だれ"], [2, 2, "だれ"]].map(([l, e, t]) => {
            const id = l + "." + e, slot = h("span", { style: { display: "block", width: "100%" } }), no = h("span.l-attn-no");
            return { l, e, id, slot, no, el: h("button.l-attn-head", { type: "button", "aria-label": `「${t}」の頭（${nameOf(l, e)}）を止める`, onclick: () => { cut.has(id) ? cut.delete(id) : cut.add(id); paint(); run(); } }, slot, h("span.l-attn-cap.found", t), no) };
          });
          const paint = () => {
            const ids = read(tok, start()), { att } = model.run(ids, { inspect: true });
            for (const c of cards) {
              const on = cut.has(c.id);
              put(c.slot, mini(att[c.l][c.e][ids.length - 1], ids.length - 1, ids.length));
              c.no.textContent = on ? "停止中" : nameOf(c.l, c.e).replace("の", "");
              c.el.classList.toggle("cut", on); c.el.setAttribute("aria-pressed", on);
            }
          };
          const trip = ui.seg({ label: "行き先", options: ["畑", "町", "川"], onChange: (v) => { place = v; paint(); type(usual, story(null), 0, () => true); run(); } });
          const rest = h("div.stack", { hidden: true }, h("div.l-attn-switch", ui.group("止める頭を押す（いくつでも）", h("div.l-attn-three", cards.map((c) => c.el))), trip.el), say);
          const ask = ui.guess({
            q: "「だれ」の頭を1つ止めると、主役の花子はどうなるでしょう。",
            options: ["別の人に入れかわる", "花子のまま", "名前が出てこなくなる"],
            reveal: (i) => {
              rest.hidden = false; cut.add("1.1"); paint(); run();
              const kept = !story(cut).bad.some((b) => !b.thing);
              return (kept && i === 1 ? "そのとおりです。" : "") + (kept ? "花子のままです。「だれ」の頭が、もう1つあるからです。" : "別の人に入れかわりました。");
            },
          });
          root.append(ask, rest, h("div.l-attn-two", ui.group("ふだんの話", usual), ui.group("頭を止めた話", now)), ui.note("赤い波線は、つじつまの合わない所です。豆の村の話でその場所に出てくる物と、それまでに登場した人に照らして付けています。"));
          type(usual, story(null), 0, () => true);
        },
        point: `<p>長い文のつじつまは、前の言葉から必要な情報を取ってくる頭が支えています。<mark>情報が届かないと、もっともらしい別の言葉で埋められます</mark>。文はなめらかなまま、中身だけがずれていきます。</p>
<p>「だれ」の頭を1つ止めても平気だったのは、控えの頭があったからです。川では、「魚」がたまたま正解でした。正しい文が出たからといって、正しく調べたとは限りません。</p>`,
        more: { title: "長さ2倍で、計算は約4倍", html: `<p>それぞれの位置が、自分と、それより前の全部と見比べます。だから文章が長くなると、比べる組が急に増えます。10片なら55組、20片なら210組、40片なら820組。長さが2倍になるたびに、約4倍です。</p><p>これは標準的な注意の計算の話です。モデル全体の時間が、必ず4倍になるわけではありません。長い文脈の費用は[[no:window]]、速くする工夫は[[no:speed]]で扱います。</p>` },
      },
    ],

    quiz: [
      { id: "qkv", type: "sort", q: "次の説明は、注意機構のどれにあたりますか。", bins: ["探しもの", "見出し", "中身"], items: [
        { t: "いまの位置が、どんな情報をほしがっているかを表す", bin: 0, why: "クエリとも呼ばれます。「大きな」の位置なら、「どこの話か」を探します。" },
        { t: "前の一片が、何の情報を持っているかを知らせる", bin: 1, why: "キーとも呼ばれます。探しものと向きが近いほど、得点が高くなります。" },
        { t: "割合に応じて混ぜられ、いまの位置に届く", bin: 2, why: "バリューとも呼ばれます。割合が決まったあとに、実際に受け取るものです。" },
        { t: "探しものと掛け合わせて、得点を出すために使う", bin: 1, why: "得点は、探しものと見出しの組で決まります。中身は、そのあとで使います。" },
      ] },
      { id: "cut", q: "「花子の好きな食べ物は」の続きを当てさせながら、頭を1つ止めました。すると「栗」のほかに、「画家」「駅」「やぎ」が出てきました。どれも花子の情報です。この頭は、何を運んでいたのでしょうか。", options: [
        { t: "何を聞かれているか", ok: true, why: "仕事の画家、家の近くの駅、飼っているやぎが混ざりました。花子の話だとは分かっているので、失われたのは「好きな食べ物」の方です。" },
        { t: "だれの話か", why: "だれの話かを忘れたのなら、花子以外の人の好物が混ざるはずです。" },
        { t: "どこの話か", why: "「駅」だけでなく、仕事や動物も混ざっています。場所だけの問題ではありません。" },
        { t: "花子についての知識", why: "知識が消えたのなら、「画家」も「栗」も出てきません。" },
      ] },
      { id: "look", type: "multi", q: "注意機構について、正しい説明はどれですか。", options: [
        { t: "いまの位置より後ろの一片は、見に行けない", ok: true, why: "前から順に文章を書くモデルでは、使えるのは、すでに書かれた言葉だけです。" },
        { t: "見に行く割合は、文章が変わるたびに計算し直される", ok: true, why: "同じ頭が、花子の話では「花子」を、太郎の話では「太郎」を見ていました。" },
        { t: "1つ隠して予想が変わらなければ、その言葉は使われていない", why: "「畑」が2つある文では、片方を隠しても変わらず、両方を隠すと変わりました。" },
        { t: "どの頭が何を見るかは、開発者が1つずつ決めている", why: "役割は、次の一片を当てる学習の結果として分かれます。" },
      ] },
      { id: "reason", q: "申込書を審査するAIについて、「注意の割合が大きかった言葉を、判定の理由として申込者に伝えよう」という提案が出ました。どう答えますか。", options: [
        { t: "手がかりにはなるが、理由とは限らない。その言葉を隠して、判定が変わるかも確かめる", ok: true, why: "大きな割合を向けていた頭を止めても、予想がほとんど変わらないことがありました。隠したり止めたりして比べるのが、確かめ方です。" },
        { t: "モデルが実際に見ていた割合なので、理由として伝えてよい。合計も100%になっている", why: "割合が表すのは、どこから情報を取ってきたかです。それが判定を決めたかどうかは、別に確かめます。" },
        { t: "割合は予想と関係のない数なので、社内で調べるときにも使わない方がよい", why: "見ている先と、止めたときの変化が一致する頭もありました。調べる手がかりとしては役に立ちます。" },
        { t: "割合がいちばん大きい頭を1つ選び、その頭が見ていた言葉だけを理由として伝える", why: "頭はいくつもあり、同じ役割のものもあります。1つだけを見ても、全体の理由は分かりません。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIは、長い文章のつじつまを、どうやって合わせているの？」と聞かれました。2〜3文で説明してください。",
      points: ["次を当てるとき、前の言葉から必要な情報を取ってきている", "探しものに近い見出しの言葉ほど、大きな割合で中身を混ぜる", "「だれ」「どこ」など、見る先の違う頭が並んで働いている"],
      model: "LLMは、次の一片を当てるたびに、前の言葉を見に行って必要な情報を集めています。いまほしい情報に近い言葉ほど、大きな割合で中身を受け取ります。「だれの話か」「どこの話か」を見る頭が並んで働くので、離れた言葉ともつじつまが合います。",
    },

    sources: [
      { t: "Vaswani ほか（2017）, Attention Is All You Need", u: "https://arxiv.org/abs/1706.03762" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の頭の数）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Olsson ほか（2022）, In-context Learning and Induction Heads", u: "https://arxiv.org/abs/2209.11895" },
      { t: "Xiao ほか（2023）, Efficient Streaming Language Models with Attention Sinks（公式の置き場。先頭に集まる注意）", u: "https://github.com/mit-han-lab/streaming-llm" },
      { t: "Gu ほか（2024）, When Attention Sink Emerges in Language Models: An Empirical View（余った注意の置き場という見方）", u: "https://arxiv.org/abs/2410.10781" },
      { t: "Barbero ほか（2025）, Why do LLMs attend to the first token?（混ざりすぎを防ぐという見方）", u: "https://arxiv.org/abs/2504.02732" },
      { t: "Jain, Wallace（2019）, Attention is not Explanation", u: "https://arxiv.org/abs/1902.10186" },
      { t: "Wiegreffe, Pinter（2019）, Attention is not not Explanation", u: "https://arxiv.org/abs/1908.04626" },
      { t: "Duman Keles ほか（2022）, On The Computational Complexity of Self-Attention", u: "https://arxiv.org/abs/2209.04881" },
    ],
  });
})((globalThis.Mame ??= {}));
