/* layers: 層を重ねる */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt } = M;

  M.css("layers", `
.machine-text.l-layers-read { min-height: 0; }
.l-layers-read span { white-space: nowrap; }
.l-layers-tower { display: grid; gap: 12px; }
.l-layers-tower ol { display: flex; flex-direction: column-reverse; border-left: 5px solid var(--edge); }
.l-layers-floor { display: grid; grid-template-columns: 6.3em minmax(0, 1fr); gap: 2px 12px; align-items: center; padding: 7px 0 7px 14px; }
.l-layers-floor + .l-layers-floor { border-bottom: 1px solid var(--line); }
.l-layers-name { font-size: 15px; line-height: 1.5; }
.l-layers-floor.now .l-layers-name { font-weight: 700; }
.l-layers-strip { display: flex; gap: 2px; height: 42px; }
.l-layers-strip i { display: flex; flex-wrap: wrap; justify-content: center; align-content: flex-start; align-items: center; flex: 1 1 0; min-width: 0; overflow: hidden; font-style: normal; font-size: 15px; background: color-mix(in srgb, var(--c) 22%, var(--panel)); border-bottom: 5px solid var(--c); transition: flex-grow .45s var(--ease); }
.l-layers-strip i::before { content: ""; width: 0; height: 37px; }
.l-layers-strip span { white-space: nowrap; padding: 0 2px; }
.l-layers-floor.yet .l-layers-strip { border: 1.5px dashed var(--edge); border-radius: 3px; place-items: center; justify-content: center; align-items: center; color: var(--ink2); }
.l-layers-floor.yet .l-layers-strip i { display: none; }
.l-layers-floor.yet .l-layers-strip::after { content: "?"; }

.l-layers-flow { display: flex; flex-direction: column-reverse; }
.l-layers-end { position: relative; padding: 5px 10px; text-align: center; font-size: 15px; line-height: 1.6; background: var(--wash); border-radius: 4px; }
.l-layers-end.up { margin-bottom: 9px; }
.l-layers-end.up::after { content: ""; position: absolute; left: 50%; top: 100%; width: 11px; height: 11px; margin: 2px 0 0 -5.5px; border: solid var(--edge); border-width: 3px 0 0 3px; transform: rotate(45deg); }
.l-layers-part { display: grid; grid-template-columns: minmax(0, 1fr) 58px minmax(0, 1fr); align-items: center; }
.l-layers-node { grid-column: 2; grid-row: 1; align-self: stretch; min-height: 54px; display: grid; place-items: center; background: linear-gradient(var(--edge), var(--edge)) 50% 0 / 3px 100% no-repeat, linear-gradient(var(--edge), var(--edge)) var(--side) 50% / 50% 3px no-repeat; }
.l-layers-node b { width: 26px; height: 26px; display: grid; place-items: center; border: 2px solid var(--edge); border-radius: 50%; background: var(--panel); font: 700 17px/1 var(--mono); }
.l-layers-part.mlp > .btn { grid-column: 3; grid-row: 1; }
.l-layers-part > .btn { flex-direction: column; gap: 0; padding: 1px .3em; font-size: 15.5px; line-height: 1.3; }
.l-layers-part > .btn small { display: none; font-size: 14px; color: var(--ink2); }
.l-layers-part > .btn[aria-pressed="true"], .l-layers-part > .btn[aria-pressed="true"]:hover:not(:disabled) { background: repeating-linear-gradient(-45deg, var(--wash) 0 5px, var(--line) 5px 7px); border-color: var(--ai); box-shadow: inset 0 0 0 1.5px var(--ai); color: var(--ink); }
.l-layers-part > .btn[aria-pressed="true"] small { display: block; }
.l-layers-part.off .l-layers-node { background: linear-gradient(var(--edge), var(--edge)) 50% 0 / 3px 100% no-repeat; }
.l-layers-part.off .l-layers-node b { visibility: hidden; }
.l-layers-story { min-height: 13.2em; }
@media (max-width: 460px) { .l-layers-floor { grid-template-columns: minmax(0, 1fr); padding-block: 4px 8px; } .l-layers-node { min-height: 47px; } }
.l-layers-odd { text-decoration: underline 3px var(--shu); text-underline-offset: 5px; text-decoration-skip-ink: none; font-weight: 700; }

.l-layers-facts { table-layout: fixed; border-collapse: separate; border-spacing: 4px; margin: -4px; width: calc(100% + 8px); font-size: 16px; }
div.l-layers-cell { border-color: var(--line); }
.l-layers-facts th, .l-layers-facts td { padding: 0; border: 0; vertical-align: middle; }
.l-layers-facts thead th { text-align: center; font-size: 15px; }
.l-layers-facts thead td, .l-layers-facts tbody th { width: 2.9em; }
.l-layers-cell { display: grid; place-content: center; justify-items: center; width: 100%; min-height: 46px; padding: 3px 1px; border: 1px solid var(--edge); border-radius: 4px; background: color-mix(in srgb, var(--shu) calc(var(--w, 0%) * .54), var(--panel)); line-height: 1.35; transition: background .3s; }
.l-layers-cell:disabled { border-color: var(--line); }
button.l-layers-cell { color: var(--ink); }
button.l-layers-cell:hover:not(:disabled) { border-color: var(--ai); }
.l-layers-cell[aria-pressed="true"] { border-color: var(--ai); box-shadow: inset 0 0 0 2.5px var(--ai); }
.l-layers-cell.yet { border-style: dashed; color: var(--ink2); }
.l-layers-cell small { font: 400 14px/1.3 var(--mono); }
.l-layers-cell small:empty { display: none; }
.l-layers-squares { display: flex; flex-wrap: wrap; align-items: end; gap: 14px 28px; }
.l-layers-squares svg { display: block; }
.l-layers-squares p { font-size: 15px; line-height: 1.6; }
.l-layers-squares b { font-family: var(--mono); }
`);

  /* ------------------------------------------------ 章の中で使い回す道具 */

  const enc = (tok, t) => [tok.bos, ...tok.encode(t)];
  const pct = (p) => fmt.pct(p, 0);
  /** 段落の文を差し替える。読み上げにも伝える */
  const line = (cls = "") => h("p", { class: cls || null, "aria-live": "polite" });

  /** 温度0で続きを書かせる。{ids, from} の from から先が、書いた分 */
  const write = (model, tok, start, off) => {
    const ids = enc(tok, start), from = ids.length;
    for (const { id } of model.generate(ids.slice(), { max: 60, stop: tok.eos, off })) ids.push(id);
    return { ids, from };
  };
  /** 書いた分のうち、model が1%未満の確率しか付けない一片の番号 */
  const oddOnes = (model, { ids, from }) => {
    const { all } = model.run(ids.slice(0, -1), { all: true });
    return ids.map((_, i) => i).filter((i) => i >= from && M.softmax(all[i - 1])[ids[i]] < 0.01);
  };

  /** 実験の中身を差し替えたあと、上の端が画面の外なら見える所へ戻し、選んでいる部品へ焦点を移す */
  const arrive = (root) => {
    root.querySelector('[aria-checked="true"], [aria-pressed="true"]')?.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 110) { root.style.scrollMarginTop = "122px"; root.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" }); }
  };

  const PEOPLE = ["太郎", "花子", "健太", "美咲"];
  const ASKS = [{ a: "job", t: "仕事", q: "の仕事は" }, { a: "food", t: "食べ物", q: "の好きな食べ物は" }, { a: "pet", t: "動物", q: "が飼っている動物は" }, { a: "home", t: "家", q: "の家は" }];
  /** 4人×4つの問い = 16問。ans は学習した文章に書いてあった答え */
  const sixteen = (tok) => PEOPLE.flatMap((w) => ASKS.map((k) => { const ans = M.data.world.facts[w][k.a]; return { w, k, ans, text: w + k.q, name: `${w}の${k.t}`, ids: enc(tok, w + k.q), ok: tok.id.get(ans) }; }));
  /** 16問の表。paint({at, w, sub, on}): at=選んだマス / w(i)=赤の濃さ 0〜1 / sub(i)=下に添える字 / on=マスを押せるか */
  const factTable = (qs, label, onPick) => {
    const cells = qs.map((q, i) => h("button.l-layers-cell", { type: "button", onclick: () => onPick(i) }, h("span", q.ans), h("small")));
    return {
      el: h("table.l-layers-facts", { "aria-label": label }, h("thead", h("tr", h("td"), ASKS.map((k) => h("th", { scope: "col" }, k.t)))), h("tbody", PEOPLE.map((w, r) => h("tr", h("th", { scope: "row" }, w), ASKS.map((_, c) => h("td", cells[r * 4 + c])))))),
      paint({ at = -1, w = () => 0, sub = () => "", on = true }) {
        cells.forEach((b, i) => {
          b.disabled = !on;
          b.setAttribute("aria-pressed", i === at);
          b.style.setProperty("--w", (Math.max(0, Math.min(1, w(i))) * 100).toFixed(1) + "%");
          b.lastChild.textContent = sub(i);
        });
      },
    };
  };

  /** 重みの数を、部品ごとに数える (豆LLMの作り) */
  const count = ({ vocab, ctx, d, layers }) => [
    { label: "言葉の表", value: vocab * d }, { label: "位置の表", value: ctx * d },
    { label: "注意機構", value: layers * 4 * d * d }, { label: "MLP", value: layers * 8 * d * d },
    { label: "そのほか", value: (2 * layers + 1) * d },
  ];
  const total = (c) => count(c).reduce((t, p) => t + p.value, 0);
  /** 387,744 / 1,439万 / 1億2,434万 / 1,746億 / 1兆3,916億 */
  const long = (n) => {
    const join = (v, big, small) => (v >= 1e4 ? fmt.int(Math.floor(v / 1e4)) + big : "") + (v % 1e4 ? fmt.int(v % 1e4) + small : "");
    return n < 1e6 ? fmt.int(n) : n < 1e10 ? join(Math.round(n / 1e4), "億", "万") : join(Math.round(n / 1e8), "兆", "億");
  };

  /* ------------------------------------------------ 1節: 途中の階の予想 */

  const FLOORS = ["入口", "1層目のあと", "2層目のあと", "3層目のあと"], HUES = ["c1", "c2", "c3", "c4", "muted"];
  /** 4つの階それぞれの予想を、1本の帯で見せる塔。下が入口、上が出口 */
  const tower = (tok) => {
    const strips = FLOORS.map(() => h("div.l-layers-strip", { role: "img" }, HUES.map((c) => h("i", { style: { "--c": `var(--${c})` } }, h("span")))));
    const rows = FLOORS.map((t, i) => h("li.l-layers-floor", h("span.l-layers-name", t), strips[i])), legend = h("div.legend");
    return {
      el: h("div.l-layers-tower", h("ol", rows), legend),
      paint(P, shown = 4) {
        const peak = P[0].map((_, i) => Math.max(...P.map((p) => p[i]))), floor = (i) => P.findIndex((p) => p[i] === peak[i]);
        const ids = M.top(peak, 4).map((x) => x.id).sort((a, b) => floor(a) - floor(b) || peak[b] - peak[a]);
        const names = [...ids.map((i) => tok.vocab[i]), "そのほか"], used = names.map(() => false);
        P.forEach((p, f) => {
          const v = ids.map((i) => p[i]); v.push(Math.max(0, 1 - v.reduce((a, b) => a + b, 0)));
          const yet = f >= shown;
          rows[f].classList.toggle("yet", yet); rows[f].classList.toggle("now", f === shown - 1);
          strips[f].setAttribute("aria-label", yet ? "まだ見ていません" : names.map((n, k) => [n, v[k]]).filter((x) => x[1] >= 0.005).map(([n, x]) => `${n} ${pct(x)}`).join("、"));
          v.forEach((x, k) => { const seg = strips[f].children[k]; seg.hidden = x < 0.005; seg.style.flexGrow = x; seg.firstChild.textContent = `${names[k]} ${pct(x)}`; if (!yet && x >= 0.005) used[k] = true; });
        });
        put(legend, names.map((n, k) => used[k] && h("span", h("i", { style: { background: `var(--${HUES[k]})` } }), n)));
      },
    };
  };

  M.lesson("layers", {
    goals: ["予想が層を通って仕上がる流れを、注意機構とMLPの役割で説明できる", "1つの事実だけを消すのが難しい理由を、実験の結果で説明できる", "重みの数が、次元と層の数からどう決まるかを見積もれる"],

    steps: [
      {
        id: "tower",
        title: "層を通るたびに、予想が書きかわる",
        labTitle: "途中の予想をのぞく",
        text: `<p>[[no:attn]]の注意機構と、もう1つの部品。この2つを組にしたものを、[[layer|層]]と呼びます。LLMは、同じ形の層を下から上へ何段も重ねて作ります。豆LLMは3層、2020年のGPT-3は96層です。</p>
<p>ふつう目に見えるのは、いちばん上の層から出てくる確率だけです。そこで、途中の値を、出口と同じ計算で無理に確率へ直してみます。[[logitlens|ロジットレンズ]]と呼ばれる観察方法です。</p>
<p><mark>予想は一度に決まるのではなく、層を通るたびに直されていきます</mark>。どう変わるかを、下から順に見てください。</p>`,
        tasks: [
          { id: "climb", text: "1層ずつ上へ進み、予想の1位が入れかわる所を見る" },
          { id: "place", text: "場所をほかの3つに変えて、1位が変わる層と、変わらない層を見分ける" },
          { id: "settle", text: "文のほかの所を押して、1層目で決まる所と、3層目でやっと決まる所を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state;
          if (ctx.signal.aborted) return;
          const PLACES = ["畑", "川", "森", "市場"], story = (p) => enc(tok, `ある日、花子は${p}へ行きました。${p}で花子は大きな`);
          const TEXTS = [["畑の話", "ある日、花子は畑へ行きました。畑で花子は大きな大根をぬきました。"], ["太郎の紹介", "太郎の仕事は農家です。太郎の好きな食べ物は豆腐です。"], ["森の話", "ある朝、太郎は森へ行きました。森で太郎は小さなきのこをとりました。"]];
          const view = tower(tok), say = line();
          const written = (ids) => [ids.slice(1).map((i) => h("span", tok.vocab[i])), h("span.caret")];
          /** i 番目の一片まで読んだときの、4つの階の予想。k = 1位が、最後の答えに落ち着いた層 */
          const read = (x, i) => {
            const P = x.resid.map((r) => M.softmax(model.unembed(r[i]))), top = P.map((p) => M.argmax(p)), sure = P[3][top[3]];
            let k = 3;
            while (k > 1 && top[k - 1] === top[3]) k--;
            return { P, k, sure, w: top.map((t) => tok.vocab[t]), v: P.map((p, f) => p[top[f]]), tag: sure < 0.5 ? "迷う" : k + "層" };
          };
          const readEnd = (ids) => read(model.run(ids, { inspect: true }), ids.length - 1);

          /* はじめ: 1層ずつ上がる */
          const climb = () => {
            const ids = story("畑"), r = readEnd(ids), p = (f, t) => pct(r.P[f][tok.id.get(t)]);
            let shown = 1;
            const tell = [
              () => `入口では、まだ何も計算していません。いま読んだ「${r.w[0]}」がそのまま見えます。`,
              () => `1層目のあとの1位は「${r.w[1]}」で、${pct(r.v[1])}です。学習した文章で、「大きな」の次にいちばん多いのが「魚」でした。`,
              () => `2層目のあとも、1位は「${r.w[2]}」です。ただ、「大根」が${p(1, "大根")}から${p(2, "大根")}に増えました。`,
              () => `3層目で、1位が「${r.w[3]}」に変わりました。2位の「いも」も${p(3, "いも")}あり、どちらも畑でとれる物です。「魚」は${p(3, "魚")}まで下がりました。`,
            ];
            const show = () => { view.paint(r.P, shown); say.textContent = tell[shown - 1](); };
            const up = ui.button("1つ上の層へ", () => {
              if (shown === 4) return enter(1);
              shown++; show();
              if (shown === 4) { ctx.done("climb"); up.textContent = "場所を変えてみる"; }
            });
            const go = h("div", { hidden: true }, up), NAMES = ["大根", "魚", "いも"];
            show();
            put(root, h("p.machine-text.l-layers-read", written(ids)),
              ui.guess({ q: "1層目を通ったところで、続きの予想の1位は、どれだと思いますか。", options: NAMES, reveal: (i) => { shown = 2; show(); go.hidden = false; return NAMES[i] === r.w[1] ? "予想どおり、「魚」でした。" : `豆LLMの1層目は「${r.w[1]}」でした。`; } }),
              go, view.el, say);
          };

          /* つぎ: 場所だけを変えて、1位が変わる層を比べる。表は塔と同じで、下が1層目 */
          const places = () => {
            st.tried ??= ["畑"];
            const got = Object.fromEntries(st.tried.map((p) => [p, readEnd(story(p))])), text = h("p.machine-text.l-layers-read"), next = h("div", { hidden: true }, ui.button("文のほかの所も調べる", () => enter(2)));
            const heads = PLACES.map((p) => h("button.l-layers-cell", { type: "button", onclick: () => show(p) }, p)), cells = PLACES.map(() => FLOORS.map(() => h("div.l-layers-cell", h("span"), h("small"))));
            const show = (p) => {
              got[p] ??= readEnd(story(p)); st.tried = Object.keys(got); st.place = p;
              put(text, written(story(p)));
              PLACES.forEach((q, c) => {
                heads[c].setAttribute("aria-pressed", q === p);
                [1, 2, 3].forEach((f) => { const r = got[q], el = cells[c][f]; el.classList.toggle("yet", !r); el.style.setProperty("--w", r && f > 1 && r.w[f] !== r.w[f - 1] ? "62%" : "0%"); el.firstChild.textContent = r ? r.w[f] : "?"; el.lastChild.textContent = r ? pct(r.v[f]) : ""; });
              });
              const r = got[p], all = PLACES.every((q) => got[q]), split = [1, 2, 3].filter((f) => new Set(Object.values(got).map((x) => x.w[f])).size > 1);
              say.textContent = (p === "畑" ? "「畑」では、" : `「${p}」に変えて`) + (r.k === 1 ? `${p === "畑" ? "" : "も、"}1層目の「${r.w[1]}」が、最後まで1位でした。` : `${p === "畑" ? "" : "も、"}1層目のあとの1位は「${r.w[1]}」です。${r.k}層目で「${r.w[3]}」に変わりました。`)
                + (!all ? "" : split[0] === 3 ? "4つの場所を比べると、1位が分かれたのは3層目だけです。" : `4つの場所を比べると、1位は${split[0]}層目から分かれました。`);
              if (all) { next.hidden = false; ctx.done("place"); }
            };
            show(st.place || "畑");
            put(root, h("p", "場所だけを変えて、もう一度読ませます。1位が変わるのは、どの層でしょうか。"), text,
              h("table.l-layers-facts", { "aria-label": "場所ごとに、それぞれの層のあとの1位" }, h("thead", h("tr", h("td"), heads.map((b) => h("th", { scope: "col" }, b)))), h("tbody", [3, 2, 1].map((f) => h("tr", h("th", { scope: "row" }, f + "層目"), PLACES.map((_, c) => h("td", cells[c][f])))))),
              h("p.note", "それぞれの層のあとの1位です。赤いマスは、1つ下の層から1位が入れかわった所です。"), say, next);
          };

          /* 最後: 文の好きな所で、1位がどの層で落ち着くかを調べる */
          const free = () => {
            st.text ??= 0; st.seen ??= TEXTS.map(() => ({})); st.hit ??= {};
            const box = h("div"), sum = line("note"), FROM = [12, 3, 12]; // はじめに選んでおく所: 大きな・は・小さな
            let x, words, at;
            const paint = () => {
              const tags = st.seen[st.text], had = box.contains(document.activeElement);
              put(box, ui.chips(words, { active: at, onPick: (i) => pick(i, true), sub: (i) => tags[i] || "?", weights: words.map((_, i) => ({ "1層": 0.08, "2層": 0.3, "3層": 0.92 })[tags[i]] || 0), label: "文の一片。押すと、その次の予想を調べます" }));
              if (had) box.querySelectorAll("button")[at].focus({ preventScroll: true });
              const n = (t) => words.filter((_, i) => tags[i] === t).length;
              sum.textContent = st.all ? `この文では、1層目で決まる所が${n("1層")}か所、2層目が${n("2層")}か所、3層目が${n("3層")}か所、最後まで1つに決まらない所が${n("迷う")}か所です。` : "言葉の下の「1層」などは、1位が最後の答えに落ち着いた層です。上の層で落ち着いた所ほど、色が濃くなります。";
            };
            const fill = () => words.forEach((_, i) => (st.seen[st.text][i] ??= read(x, i + 1).tag));
            const pick = (i, mine) => {
              const r = read(x, i + 1);
              at = i; st.seen[st.text][i] = r.tag;
              view.paint(r.P);
              say.textContent = `「${words[i]}」の次。` + (r.sure < 0.5 ? `最後まで1つに決まりません。1位の「${r.w[3]}」でも${pct(r.sure)}です。`
                : r.k === 1 ? `1層目で「${r.w[3]}」が1位になり、最後まで変わりませんでした。`
                : `${r.k - 1}層目のあとの1位は「${r.w[r.k - 1]}」でした。${r.k}層目で「${r.w[3]}」に変わり、${pct(r.sure)}になりました。`);
              if (mine && words[i] !== "大きな") st.hit[r.tag] = true;
              if (st.hit["1層"] && st.hit["3層"]) { st.all = true; fill(); ctx.done("settle"); }
              paint();
            };
            const open = (t, i) => { st.text = t; const ids = enc(tok, TEXTS[t][1]); x = model.run(ids, { inspect: true }); words = ids.slice(1).map((k) => tok.vocab[k]); if (st.all) fill(); pick(i); };
            const seg = ui.seg({ label: "読む文", options: TEXTS.map(([t], v) => ({ v, t })), value: st.text, onChange: (v) => open(v, FROM[v]) });
            open(st.text, FROM[st.text]);
            put(root, seg.el, h("p", "一片を押すと、そこまで読んだときの「次の予想」を、下の層から順に見られます。"), box, view.el, say, sum);
          };

          const stages = [climb, places, free];
          const enter = (i) => { st.stage = i; stages[i](); arrive(root); };
          stages[st.stage || 0]();
        },
        point: `<p>「大きな」の次の予想は、場所を畑から森や市場に変えても、2層目のあとまで「魚」が1位でした。学習した文章で「大きな」の次にいちばん多いのも「魚」で、約4割です。3層目で初めて、畑なら「大根」、森なら「きのこ」と分かれました。<mark>前に読んだ場所の情報が、上の層へ進むほど強く効いた</mark>のです。</p>
<p>いつも最後の層で決まるわけではありません。学習に使っていない110編の文章でも数えました。予想が1つに決まった所のうち、1層目で決まったのは約3割、2層目は約5割、3層目は約2割です。</p>`,
        more: { title: "途中の予想は、いつも読めるとは限らない", html: `<p>ロジットレンズは、2020年にGPT-2で紹介された方法です。層が進むにつれて、予想が最後の答えへ近づく様子が見えました。ただし、うまく読めないモデルもあり、読み取り方そのものを学習する改良版が作られています。</p>
<p>日本語に関わる報告もあります。英語を中心に学んだLlama 2では、途中の層の予想が英語寄りになりました。日本語を多く学んだモデルでは、日本語と英語の両方が現れたそうです（2024年の研究）。</p>` },
      },
      {
        id: "parts",
        title: "注意機構が運び、MLPが思い出す",
        labTitle: "部品を止めて書かせる",
        text: `<p>1つの層には、部品が2つあります。[[attention|注意機構]]は、前の一片から情報を運んできます。もう1つの[[mlp|MLP]]は、その場に集まった情報を手がかりに、続きの言葉を思い出します。</p>
<p>どちらの部品も、それまでの値を捨てません。<mark>計算した結果を、もとの値に足していきます</mark>。このつなぎ方を[[residual|残差接続]]と呼びます。</p>
<p>足し算なので、部品を1つ止めても、残りの値はそのまま上へ流れます。豆LLMの6つの部品を1つずつ止めて、書く話がどう変わるかを読み比べてください。</p>`,
        tasks: [
          { id: "read", text: "部品を1つ止めて、書かせた話を読む" },
          { id: "fish", text: "文の形は整っているのに、畑で「魚」をほる止め方を見つける（手がかりは前の節）" },
          { id: "all", text: "「6つを順に止めて測る」を押し、いちばん困る部品を確かめる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, START = "ある日、花子は畑へ行きました。";
          if (ctx.signal.aborted) return;
          const PARTS = [0, 1, 2].flatMap((l) => [{ k: "att" + l, t: `${l + 1}層目の注意` }, { k: "mlp" + l, t: `${l + 1}層目のMLP`, mlp: true }]);
          let off = null;
          const head = h("h4"), out = h("p.out.l-layers-story"), say = line(), rows = PARTS.map((p) => {
            const b = ui.button([h("span", p.t), h("small", "停止中")], () => { off = off === p ? null : p; show(); if (off) ctx.done("read"); }, { kind: "sub", "aria-pressed": "false" });
            return { p, b, el: h("div.l-layers-part", { class: p.mlp ? "mlp" : null }, b, h("span.l-layers-node", { style: { "--side": p.mlp ? "100%" : "0%" }, "aria-hidden": "true" }, h("b", "+"))) };
          });
          const show = () => {
            rows.forEach(({ p, b, el }) => { b.setAttribute("aria-pressed", p === off); el.classList.toggle("off", p === off); });
            const made = write(model, tok, START, off && new Set([off.k])), odd = new Set(oddOnes(model, made)), n = made.ids.length - made.from, end = made.ids[made.ids.length - 1] === tok.eos;
            head.textContent = off ? `「${off.t}」を止めて書いた話` : "ふだんどおりに書いた話";
            put(out, made.ids.slice(1, end ? -1 : undefined).map((id, i) => (odd.has(i + 1) ? h("span.l-layers-odd", tok.vocab[id]) : tok.vocab[id])), end ? "" : "……");
            const fish = tok.decode(made.ids.slice(made.from)).includes("魚をほりました");
            say.textContent = !off ? "6つの部品が、すべて働いています。"
              : fish ? `文の形は整っていますが、畑で魚をほっています。前の節で見た、3層目での「大根」への入れかわりが起きていません。`
              : odd.size / n >= 0.2 ? "言葉の並びそのものが崩れました。" : odd.size / n >= 0.1 ? "文にはなっていますが、書き出しとつながらない話です。" : "文の形は整っています。書き出しやその前の文と、つじつまが合っているでしょうか。";
            mark.textContent = `赤い線は、ふだんの豆LLMなら1%未満の確率しか付けない一片です。` + (odd.size ? `書いた${n}片のうち${odd.size}片ありました。` : `書いた${n}片の中に、1つもありません。`);
            if (fish) ctx.done("fish");
          };
          const mark = h("p.note");

          /* 学習に使っていない10編で、1位の予想が当たる割合を測る */
          const UNSEEN = [
            "夏の日、くまは庭へ向かいました。くまは庭で花をつみました。途中で、くまは花子に会いました。「その花をください」と花子は言いました。「いいですよ」とくまは答えました。くまは花子に花をあげました。「ありがとう」と花子は言いました。めでたし、めでたし。",
            "ある朝、大輔は森へ行きました。大輔は森で丸い木の実をひろいました。途中で、大輔は次郎に会いました。次郎はおなかがすいていました。二人は木の実を分けて食べました。「ありがとう」と次郎は言いました。二人は友だちになりました。",
            "ある日、五郎は森へ行きました。森で五郎は木の実をひろいました。五郎は家に帰りました。五郎は木の実を煮ました。",
            "ある日、太郎は海へ出かけました。海で太郎は貝をひろいました。帰り道、太郎は花子に会いました。花子はけがをしていました。太郎は花子に薬をぬりました。花子は元気になりました。「ありがとう」と花子は言いました。太郎は家に帰りました。太郎は貝を焼きました。",
            "ある日、洋子は市場へ行きました。市場で洋子はパンを買いました。帰り道、洋子はたぬきに会いました。「そのパンをください」とたぬきは言いました。「だめです」と洋子は答えました。たぬきは泣きました。夜になりました。洋子はぐっすり眠りました。",
            "ある朝、勇太は市場へ行きました。勇太は市場でりんごを買いました。途中で、勇太はさるに会いました。さるはおなかがすいていました。二人はりんごを分けて食べました。さるはにっこり笑いました。めでたし、めでたし。",
            "冬の日、直子は山へ行きました。山で直子はきのこをとりました。帰り道、直子は五郎に会いました。五郎はおなかがすいていました。直子は五郎にきのこをあげました。五郎はきのこを食べました。五郎はとても喜びました。めでたし、めでたし。",
            "冬の日、花子は市場へ行きました。市場で花子はりんごを買いました。しばらくすると、花子はきつねに会いました。きつねは道にまよっていました。花子はきつねを家まで送りました。きつねはにっこり笑いました。二人は友だちになりました。",
            "直子の好きな食べ物はみかんです。美咲はパン屋です。千代の好きな食べ物は豆腐です。太郎は小鳥を飼っています。",
            "健太は団子が大好きです。五郎は団子が好きです。直子の仕事は漁師です。大輔は川の近くに住んでいます。",
          ];
          const meter = ui.meter(), bars = ui.bars({ max: 1, label: "1位の予想が当たった割合", show: (v) => pct(v) }), told = h("div.stack", { hidden: true, tabindex: "-1" });
          const measure = ui.button("6つを順に止めて測る", async () => {
            const had = document.activeElement === measure;
            measure.disabled = true;
            const score = [], kinds = [null, ...PARTS];
            let t = performance.now();
            for (const [k, p] of kinds.entries()) {
              let hit = 0, n = 0;
              for (const [j, text] of UNSEEN.entries()) {
                const ids = enc(tok, text), { all } = model.run(ids.slice(0, -1), { all: true, off: p && new Set([p.k]) });
                all.forEach((z, i) => { n++; hit += M.argmax(z) === ids[i + 1]; });
                if (performance.now() - t > 40) { meter.set((k + (j + 1) / UNSEEN.length) / kinds.length, p ? `「${p.t}」を止めて測っています` : "ふだんの力を測っています"); await M.frame(); if (ctx.signal.aborted) return; t = performance.now(); }
              }
              score.push(hit / n);
              if (k) bars.update(PARTS.slice(0, k).map((q, i) => ({ label: q.t, value: score[i + 1], ghost: score[0] })));
            }
            meter.set(1);
            const worst = PARTS.reduce((b, _, i) => (score[i + 1] < score[b + 1] ? i : b), 0), third = score[0] - score[PARTS.findIndex((p) => p.k === "att2") + 1];
            bars.update(PARTS.map((q, i) => ({ label: q.t, value: score[i + 1], ghost: score[0], hot: i === worst })));
            put(told, h("p", `ふだんは${pct(score[0])}の所で、1位の予想が当たります（青い縦線）。いちばん下がったのは${PARTS[worst].t}を止めたときで、${pct(score[worst + 1])}でした。`),
              h("p", `3層目の注意を止めても、下がるのは${fmt.num(third * 100, 1)}ポイントだけです。それでも、止めて話を書かせると、畑で魚をほってしまいます。平均の点数だけを見ていると、こういう崩れ方を見落とします。`));
            told.hidden = false; measure.hidden = true;
            if (had && document.activeElement === document.body) told.focus({ preventScroll: true });
            ctx.done("all");
          });
          show();
          root.append(h("p", "部品を押すと、それだけを止めて、同じ書き出しから書き直します。もう一度押すと元に戻ります。"), h("div.split", h("div.l-layers-flow", { role: "group", "aria-label": "6つの部品。下が入口、上が出口" }, h("p.l-layers-end", "入口：読んだ一片の値"), rows.map((r) => r.el), h("p.l-layers-end.up", "出口：次の一片の確率")), h("div.group", head, out)),
            h("div.group", say, mark),
            ui.group("平均で比べる", ui.note("学習に使っていない10編の文章で、1位の予想が、実際の次の一片と合った割合を測ります。"), h("div", measure), meter.el, bars.el, told));
        },
        point: `<p>注意機構を止めると、文の形は保たれたまま、前の文とつじつまの合わない話になりました。MLPを止めると、言葉の並びそのものが崩れました。<mark>注意機構は話の材料を運び、MLPは手がかりから言葉を思い出す</mark>、という分担が見えます。</p>
<p>止めたときの困り方は、部品によって違います。平均の点数では小さな差でも、特定の場面では大きな間違いになることがあります。</p>`,
      },
      {
        id: "shelf",
        title: "記憶の棚をのぞく",
        labTitle: "3層目の384個の棚",
        text: `<p>MLPの中には、1層につき384個の小さな計算が並んでいます。<mark>それぞれが決まった手がかりに反応し、決まった言葉を後押しします</mark>。これを「記憶の棚」にたとえる見方があります。この章でも棚と呼び、反応することを「開く」と書きます。</p>
<p>実験の表に並ぶのは、豆の村の4人について、豆LLMが文章から覚えた16の事実です。1つの棚を選ぶと、その棚が開く問いのマスが赤くなります。</p>
<p>「太郎の仕事は」の次が「農家」に決まるのは、3層目です。そこで、3層目の75番の棚から調べます。</p>`,
        tasks: [
          { id: "who", text: "75番の棚が、何を聞かれたときに開くかを予想する" },
          { id: "what", text: "だれのことでも、同じ問いなら開く棚を見つける" },
          { id: "mixed", text: "役割を一言で言えない棚を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, d = model.cfg.d, N = 4 * d, W = M.data.world;
          if (ctx.signal.aborted) return;
          const qs = sixteen(tok), runs = qs.map((q) => model.run(q.ids, { inspect: true })), open = runs.map((r) => r.mlp[2][r.mlp[2].length - 1]);
          /** 棚 n が後押しする言葉を、強い順に */
          const pushes = (n) => {
            const v = model.w.blocks[2].down, { nf, wte } = model.w;
            return M.top(Float64Array.from(tok.vocab, (_, i) => { let t = 0; for (let j = 0; j < d; j++) t += v[n * d + j] * nf[j] * wte[i * d + j]; return t; }), 8).map((x) => ({ t: tok.vocab[x.id], v: x.p }));
          };
          /** 16問での開き方から、棚の役割を見分ける */
          const role = (n) => {
            const v = open.map((u) => u[n]), mx = Math.max(...v), on = v.map((x) => mx > 0.3 && x >= mx * 0.35), some = on.filter(Boolean).length;
            const row = PEOPLE.map((_, r) => ASKS.every((_, c) => on[r * 4 + c])), who = PEOPLE.filter((_, r) => row[r]), what = ASKS.find((_, c) => PEOPLE.every((_, r) => on[r * 4 + c]));
            if (who.length && some === who.length * 4 && who.length < 4) return { kind: who.length > 1 ? "share" : "who", who, on, tag: who.length > 1 ? "2人" : who[0] };
            if (what && some === 4) return { kind: "what", what, on, tag: what.t };
            if (!some) return { kind: "none", on, some, tag: "開かない" };
            return { kind: some === 1 ? "one" : "mixed", on, some, tag: some === 1 ? "1問だけ" : "いろいろ" };
          };
          const explain = (n, words) => {
            const r = role(n), hits = (list) => words.filter((w) => list.includes(w.t)).map((w) => w.t);
            if (r.kind === "who") { const mine = hits(ASKS.map((k) => W.facts[r.who[0]][k.a])); return `${r.who[0]}のことなら、何を聞かれても開く棚です。` + (mine.length > 2 ? `後押しする言葉にも、${mine.join("・")}という${r.who[0]}の事実が並びます。` : "ただし、後押しする言葉は、本人の事実ばかりではありません。"); }
            if (r.kind === "share") return `${r.who.join("か")}のことを聞かれると開きます。1つの棚を、${r.who.length}人分の事実が使っています。`;
            if (r.kind === "what") { const mine = hits(W.values[r.what.a]); return `だれのことでも、${r.what.t}を聞かれると開く棚です。` + (mine.length > 2 ? `後押しするのも、${mine.slice(0, 4).join("・")}のような${r.what.t}の言葉です。` : mine.length ? `ただし、後押しする言葉のうち、${r.what.t}にあたるのは${mine.map((t) => `「${t}」`).join("と")}だけです。` : `ただし、後押しする言葉は、${r.what.t}とは関係がなさそうです。`); }
            if (r.kind === "none") return "この16の問いでは、ほとんど開かない棚です。濃い赤のマスか、上の8つの棚を押してください。";
            return r.kind === "one" ? "16の問いのうち、1問でだけ開きます。" : `16の問いのうち${r.some}問で開きます。だれのことか、何のことかでは、きれいに説明できません。`;
          };

          const FIRST = 74, first = pushes(FIRST).slice(0, 4).map((w) => `「${w.t}」`).join("");
          let at = 0, n = null;
          const ask = line(), wall = ui.heat({ rows: 8, cols: 48, get: () => 0, label: "3層目の384個の棚。赤いマスが、いま開いている棚です", onPick: (r, c) => choose(r * 48 + c) });
          const list = h("div"), title = h("h4"), words = h("div"), say = line(), both = line();
          const table = factTable(qs, "4人の事実。マスを押すと、その問いで開く棚を調べます", (i) => { at = i; paint(); });
          const paint = () => {
            const u = open[at], on = [...u.keys()].filter((i) => u[i] > 0.05).sort((a, b) => u[b] - u[a]), p = M.softmax(runs[at].logits), had = list.contains(document.activeElement), best = on.slice(0, 8);
            const mx = n == null ? 1 : Math.max(...open.map((v) => v[n]), 0.3);
            table.paint({ at, w: (i) => (n == null ? 0 : open[i][n] / mx) });
            ask.textContent = `「${qs[at].text}」と聞くと、384個のうち${on.length}個の棚が開きました。答えは「${tok.vocab[M.argmax(p)]}」(${pct(Math.max(...p))})です。`;
            wall.update({ get: (r, c) => { const v = u[r * 48 + c]; return v > 0.05 ? 0.35 + 0.65 * Math.min(1, v / 4) : 0; }, sel: n == null ? null : [Math.floor(n / 48), n % 48] });
            put(list, ui.chips(best.map((i) => i + 1 + "番"), { active: best.indexOf(n), onPick: (i) => choose(best[i]), sub: (i) => st.tags[best[i]] || "・", weights: best.map((i) => (0.3 * u[i]) / u[best[0]]), label: "強く開いた8つの棚" }));
            if (had) (list.querySelectorAll("button")[best.indexOf(n)] || list.querySelector("button")).focus({ preventScroll: true });
            // 「だれの」棚と「何の」棚が両方見つかり、どちらも答えを後押ししていたら、そのことを伝える
            const ans = qs[at].ans, by = (kind) => best.find((i) => st.tags[i] && role(i).kind === kind && pushes(i).some((w) => w.t === ans)), a = by("who") ?? by("share"), b = by("what");
            both.hidden = a == null || b == null || (n !== a && n !== b);
            if (!both.hidden) both.textContent = `${a + 1}番(${role(a).who.join("・")})と${b + 1}番(${role(b).what.t})の両方が、答えの「${ans}」を後押ししています。`;
            if (n != null) { const w = pushes(n); put(words, ui.chips(w.map((x) => x.t), { weights: w.map((x) => (0.6 * x.v) / w[0].v), fresh: w.findIndex((x) => x.t === ans), label: "後押しする言葉。左ほど強い" })); }
          };
          const choose = (i) => {
            const w = pushes(i), r = role(i);
            n = i; st.tags[i] = r.tag;
            title.textContent = `${i + 1}番の棚が後押しする言葉`;
            say.textContent = explain(i, w);
            paint();
            if (r.kind === "what") ctx.done("what");
            if (r.kind === "mixed") ctx.done("mixed");
          };
          const rest = h("div.stack", { hidden: true }, h("div.group", ask, h("p.note", "次の8つは、強く開いた棚です。押すと、その棚が開く問いが、表で赤くなります。"), list), h("div.group", title, words, say, both), h("div.group", h("h4", "384個の棚の全体"), h("p.note", "赤いマスが、いま開いている棚です。表のマスを押して問いを変えると、開く棚も変わります。"), wall.el));
          const begin = () => { st.free = true; rest.hidden = false; choose(FIRST); };
          st.tags ??= {};
          table.paint({ on: false });
          const quiz = !st.free && ui.guess({ q: `75番の棚は、開くと${first}を強く後押しします。何を聞かれたときに開く棚でしょう。下の表が手がかりです。`, options: ["太郎のこと", "仕事のこと", "食べ物のこと"], reveal: (i) => { begin(); ctx.done("who"); return (i ? "開くのは、太郎のことを聞かれたときでした。" : "そのとおりです。") + "表の、太郎の行に色が付きました。"; } });
          root.append(...[quiz, table.el, rest].filter(Boolean));
          if (st.free) begin();
        },
        point: `<p>「太郎の仕事は」と聞くと、太郎のことで開く棚と、仕事のことで開く棚が、同時に開きます。<mark>両方から後押しを受ける言葉が「農家」です</mark>。ほかの棚や注意機構の分も足されて、答えになります。</p>
<p>ただし、16の問いではっきり開いた106個の棚のうち、49個は役割を一言で言えませんでした。「記憶の棚」は有力な見方の1つで、確定した事実ではありません。</p>`,
      },
      {
        id: "erase",
        title: "1つの事実だけを消せるか",
        labTitle: "棚を空にしてみる",
        text: `<p>「この情報だけを、AIの中から消してほしい」。仕事でそう頼まれたら、できるでしょうか。豆LLMから、太郎の仕事「農家」だけを消すつもりで試します。</p>
<p>手がかりは、前の節で見た75番です。太郎のことを聞くと開く棚でした。棚を空にする、つまり<mark>その棚が後押しする分を0にすれば、農家を忘れるのでしょうか</mark>。</p>
<p>表の赤い色と数字は、正しい答えに付いた確率です。「農家」のマスだけ赤みが消え、ほかの15マスが赤いままなら、成功です。</p>`,
        tasks: [
          { id: "one", text: "予想してから、75番の棚を空にする" },
          { id: "gone", text: "「農家」が1割未満になるまで、棚を空にする" },
          { id: "story", text: "そのままお話を書かせて、ふだんの話と比べる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, st = ctx.state, d = model.cfg.d, N = 4 * d;
          if (ctx.signal.aborted) return;
          const qs = sixteen(tok), START = "ある日、花子は畑へ行きました。", work = model.clone(), odds = (m) => qs.map((q) => M.softmax(m.run(q.ids).logits)[q.ok]), base = odds(model);
          let at = 0, now = base, order = [[2, 74, 0]], k = 0, job = 0;
          /** 棚 n の中身を空にする / 元に戻す */
          const put0 = (m, l, n, empty) => { const D = m.w.blocks[l].down; empty ? D.fill(0, n * d, n * d + d) : D.set(model.w.blocks[l].down.subarray(n * d, n * d + d), n * d); };
          const setEmpty = (v) => { k = v; order.forEach(([l, n], i) => put0(work, l, n, i < k)); now = odds(work); };

          const say = line(), story = h("div.stack", { hidden: true }), meter = ui.meter();
          const table = factTable(qs, "4人の事実と、正しい答えの確率。マスを押すと、消したい事実を変えられます", (i) => { if (i !== at || !order[1]) { at = i; search(); } });
          const paint = () => {
            table.paint({ at, on: !!st.free, w: (i) => now[i], sub: (i) => pct(now[i]) + (base[i] - now[i] >= 0.2 ? "↓" : "") });
            const fell = qs.map((q, i) => ({ q, i, by: base[i] - now[i] })).filter((x) => x.i !== at && x.by >= 0.2).sort((a, b) => b.by - a.by), me = `${qs[at].name}「${qs[at].ans}」`;
            say.textContent = !k ? `${me}の確率は${pct(base[at])}です。` : `${k}個の棚を空にすると、${me}は${pct(base[at])}から${pct(now[at])}になりました。`
              + (fell.length ? `一緒に、${fell.slice(0, 4).map((x) => x.q.name).join("、")}${fell.length > 4 ? `など${fell.length}${fell.length < 10 ? "つ" : ""}の事実` : ""}も、20ポイント以上下がりました（表の↓）。` : "ほかの15の事実に、20ポイント以上下がったものはありません。");
            if (now[at] < 0.1 && k) { if (at === 0) ctx.done("gone"); again.hidden = false; }
          };

          /* つまみを動かすたびに16問を計算し直す。計算が追いつかないときは、途中の値を飛ばす */
          let want = 0, moving = false;
          const move = async (v) => {
            want = v; story.hidden = true;
            if (moving) return;
            moving = true;
            while (want !== k) { setEmpty(want); paint(); await M.frame(); if (ctx.signal.aborted) return; }
            moving = false;
          };
          const slider = ui.slider({ label: "空にする棚の数（効いた順）", min: 0, max: 30, step: 1, value: 1, show: (v) => v + "個", onInput: move });
          const again = h("div", { hidden: true }, ui.button("この状態でお話を書かせる", () => {
            const made = write(work, tok, START), text = tok.decode(made.ids.slice(1)), usual = tok.decode(write(model, tok, START).ids.slice(1)), clean = (t) => t.replace("〔終〕", ""), odd = oddOnes(model, made).length;
            put(story, h("p.out", clean(text)), h("p", clean(text) === clean(usual) ? "ふだん書く話と、一字も違いませんでした。話を読むだけでは、事実が抜け落ちたことに気づけません。" : `ふだんの話とは違いますが、ふだんの豆LLMが1%未満しか付けない一片は${odd ? odd + "か所です" : "1つもありません"}。話を読むだけでは、事実が抜け落ちたことに気づきにくいままです。`));
            story.hidden = false;
            if (now[at] < 0.1) ctx.done("story");
          }));

          /** 開いた棚を1つずつ空にして、答えがどれだけ下がるかを測り、効いた順に並べる */
          const search = async () => {
            const me = ++job, q = qs[at], had = go.contains(document.activeElement), seen = model.run(q.ids, { inspect: true }).mlp, probe = model.clone(), found = [];
            const list = [0, 1, 2].flatMap((l) => Array.from({ length: N }, (_, n) => [l, n]).filter(([, n]) => seen[l].some((u) => u[n] > 0)));
            order.forEach(([l, n]) => put0(work, l, n, false)); order = []; k = want = 0; now = base;
            go.hidden = true; more.hidden = true; again.hidden = true; story.hidden = true; paint();
            let t = performance.now();
            for (const [i, [l, n]] of list.entries()) {
              put0(probe, l, n, true);
              found.push([l, n, base[at] - M.softmax(probe.run(q.ids).logits)[q.ok]]);
              put0(probe, l, n, false);
              if (performance.now() - t > 40) { meter.set((i + 1) / list.length, `開いた${list.length}個の棚を、1つずつ空にして測っています`); await M.frame(); if (ctx.signal.aborted || me !== job) return; t = performance.now(); }
            }
            meter.set(1);
            order = found.sort((a, b) => b[2] - a[2]).slice(0, 30);
            const [l, n, drop] = order[0];
            put(best, `${q.name}「${q.ans}」にいちばん効いていたのは、${l + 1}層目の${n + 1}番でした。それでも、空にして下がるのは${fmt.num(drop * 100, 1)}ポイントです。効いた順に、空にする棚を増やしてください。`);
            more.hidden = false; slider.set(1);
            if (had && document.activeElement === document.body) slider.el.querySelector("input").focus({ preventScroll: true });
            await move(1);
          };
          const best = line(), more = h("div.group", { hidden: true }, best, slider.el, h("p.note", "表のほかのマスを押すと、消したい事実を変えられます。"));
          const go = h("div.stack", { hidden: true }, h("p", "1つでは足りませんでした。ほかに、どの棚が「農家」に効いているのでしょう。"), h("div", ui.button("効いている棚を探す", search)));
          const begin = () => { st.free = true; setEmpty(1); go.hidden = false; paint(); };
          paint();
          const quiz = !st.free && ui.guess({ q: `75番の棚を空にします。「太郎の仕事は」の答えが「農家」になる確率は、${pct(base[0])}からどう変わるでしょう。`, options: ["ほとんど0%になる", "半分くらいになる", "1割ほど下がる"], reveal: (i) => { begin(); ctx.done("one"); return (i === 2 ? "予想どおり、" : "そこまでは下がりません。") + `${pct(base[0])}から${pct(now[0])}になりました。`; } });
          root.append(...[quiz, table.el, more, say, go, meter.el, again, story].filter(Boolean));
          if (st.free) begin();
        },
        point: `<p><mark>1つの事実は、いくつもの棚に分かれています。そして1つの棚を、いくつもの事実が使っています</mark>。だから、棚を空にして1つだけを消そうとすると、まわりの事実まで薄れます。</p>
<p>16の事実を1つずつ選び、その答えの確率を1割未満まで下げると、空にする棚は3〜17個になりました。16回のうち15回で、ほかの答えの確率まで20ポイント以上下がりました。ほかの答えに響きにくい棚を選んでも、13回は同じ結果でした。</p>
<p>それでも、お話はふだんと変わらない形で書けます。ふつうに書けるかどうかを見るだけでは、抜け落ちた知識に気づけません。</p>`,
        more: { title: "大きなモデルでの研究", html: `<p>2022年の研究は、GPT-2のいちばん大きい型などを調べました。すると、事実を答えるときに、中ほどの層のMLPが大きく関わっていました。関わりが大きいのは、「太郎」のような主語の、最後の一片を処理するときです。</p>
<p>ただし、そこが保管場所だとは言い切れません。見つかった場所と、書きかえがうまくいく場所は、ほとんど関係がなかったという報告があります。知識を特定の部品に結びつける見方は、単純化しすぎだとする研究もあります。</p>` },
      },
      {
        id: "count",
        title: "重みの数を見積もる",
        labTitle: "モデルの形と重みの数",
        text: `<p>豆LLMの重みは387,744個です。この数は、学習を始める前に、モデルの形を決めた時点で決まります。形を表すのは、語彙の大きさ、文脈の長さ、[[dimension|次元]]、層の数の4つです。</p>
<p><mark>重みの多くは、縦も横も次元の数だけ並んだ、正方形の表です</mark>。豆LLMは96次元なので、表1枚は96×96で9,216個です。1つの層の中に、注意機構は4枚分、MLPは8枚分の表を持っています。</p>
<p>もっと大きなモデルを作るとき、層の数と次元では、どちらを増やすほうが重くなるでしょうか。</p>`,
        tasks: [
          { id: "guess", text: "層と次元の、どちらを2倍にしたほうが重みが多いかを予想する" },
          { id: "both", text: "つまみを1目盛りずつ動かし、層を2倍、次元を2倍にして比べる" },
          { id: "gpt2", text: "「GPT-2」を押して同じ形にし、公表された数と比べる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), st = ctx.state;
          if (ctx.signal.aborted) return;
          const DIMS = Array.from({ length: 9 }, (_, i) => 96 * 2 ** i), LAYERS = Array.from({ length: 7 }, (_, i) => 3 * 2 ** i);
          const KINDS = [{ t: "豆LLM", vocab: 448, ctx: 128, d: 96, layers: 3 }, { t: "GPT-2", vocab: 50257, ctx: 1024, d: 768, layers: 12, said: 1.24e8, note: "GPT-2のいちばん小さい型（2019年）" }, { t: "GPT-3", vocab: 50257, ctx: 2048, d: 12288, layers: 96, said: 1.75e11, note: "GPT-3のいちばん大きい型（2020年）" }];
          let c = { ...KINDS[0] };
          const sum = ui.stat("重みの数", ""), shape = h("p.note"), parts = ui.parts({ show: long, label: "重みの内訳" }), say = line();
          const words = h("span"), places = h("span"), tables = h("p.note", `言葉の表は、${M.ch("embed")}で見た、一片の番号で1行を引く表です（`, words, "）。位置の表には、", h("span", { html: M.rich("[[position|文の何番目かを表す数]]") }), "が、文脈の長さの分だけ並んでいます（", places, "）。");
          const paint = () => {
            const said = c.said && c.d === c.d0 && c.layers === c.l0 ? c.said : 0;
            sum.set((c.t === "豆LLM" && total(c) === model.params ? "" : "約") + long(total(c)) + "個");
            shape.textContent = `語彙${fmt.int(c.vocab)}・文脈${fmt.int(c.ctx)}片・${fmt.int(c.d)}次元・${c.layers}層`;
            parts.update({ parts: count(c), refs: said ? [{ value: said, label: `公表された数 ${long(said)}` }] : [], max: undefined });
            words.textContent = `${fmt.int(c.vocab)}行×${fmt.int(c.d)}個`; places.textContent = `${fmt.int(c.ctx)}片×${fmt.int(c.d)}個`;
          };
          const change = (key, v, name) => {
            const before = c[key], old = total(c);
            if (v === before) return;
            c[key] = v; paint();
            const by = v / before, times = total(c) / old;
            say.textContent = by >= 1 ? `${name}を${fmt.num(by, 1)}倍にすると、重みは約${fmt.num(times, times < 100 ? 1 : 0)}倍になりました。` : `${name}を${fmt.num(1 / by, 1)}分の1にすると、重みは${pct(times)}に減りました。`;
            if (by >= 2) { st[key] = true; if (st.d && st.layers) ctx.done("both"); }
          };
          const ls = ui.slider({ label: "層の数", min: 0, max: LAYERS.length - 1, step: 1, value: 0, show: (i) => LAYERS[i] + "層", onInput: (i) => change("layers", LAYERS[i], "層の数") });
          const ds = ui.slider({ label: "次元", min: 0, max: DIMS.length - 1, step: 1, value: 0, show: (i) => fmt.int(DIMS[i]) + "次元", onInput: (i) => change("d", DIMS[i], "次元") });
          const preset = (kind) => {
            c = { ...kind, d0: kind.d, l0: kind.layers };
            ls.set(LAYERS.indexOf(c.layers)); ds.set(DIMS.indexOf(c.d)); paint();
            say.textContent = kind.said ? `${kind.note}の形です。計算した数は約${long(total(c))}個で、公表された${long(kind.said)}個と${fmt.num(Math.abs(total(c) / kind.said - 1) * 100, 1)}%しか違いません。` : `豆LLMの形です。ページの中の豆LLMの重みを1つずつ数えた${fmt.int(model.params)}個と、ぴったり合います。`;
            if (kind.t === "GPT-2") ctx.done("gpt2");
          };
          /** 1辺が次元の正方形の表を、枚数と大きさで見比べる */
          const squares = () => {
            const u = 48, sq = (x, y) => s("rect", { x: x + 1, y: y + 1, width: u - 2, height: u - 2, rx: 2, style: { fill: "var(--ai-wash)", stroke: "var(--ai)", "stroke-width": 1.5 } });
            const fig = (cells, w, hh, title, text) => h("div", s("svg", { width: w, height: hh, viewBox: `0 0 ${w} ${hh}`, "aria-hidden": "true" }, cells), h("p", title, h("br"), h("b", text)));
            const d = 96;
            return h("div.l-layers-squares", fig([sq(0, 0)], u, u, "いまの表", `${fmt.int(d * d)}個`), fig([sq(0, 0), sq(u + 8, 0)], 2 * u + 8, u, "層を2倍 = 同じ表が2枚", `${fmt.int(2 * d * d)}個`), fig([sq(0, 0), sq(u, 0), sq(0, u), sq(u, u)], 2 * u, 2 * u, "次元を2倍 = 縦も横も2倍", `${fmt.int(4 * d * d)}個`));
          };
          const why = h("div", { hidden: true }, squares()), rest = h("div.stack", { hidden: true }, h("div.group", ls.el, ds.el, h("p.note", "どちらも、1目盛りで2倍になります。")), h("div.field", h("span.field-label", "実際のモデルと同じ形にする"), h("div.row", KINDS.map((x) => ui.button(x.t, () => preset(x), { kind: "sub" })))), say);
          const twice = (key) => total({ ...KINDS[0], [key]: KINDS[0][key] * 2 }) / total(KINDS[0]);
          const begin = () => { st.free = true; why.hidden = rest.hidden = false; };
          paint();
          const quiz = !st.free && ui.guess({ q: "層を2倍にした豆LLMと、次元を2倍にした豆LLM。重みが多いのはどちらでしょう。", options: ["層を2倍にしたほう", "次元を2倍にしたほう", "どちらも同じ"], reveal: (i) => { begin(); ctx.done("guess"); return (i === 1 ? "そのとおりです。" : "次元のほうです。") + `層を2倍にすると重みは${fmt.num(twice("layers"), 1)}倍、次元を2倍にすると${fmt.num(twice("d"), 1)}倍になります。`; } });
          root.append(...[quiz, why, h("div.group", sum.el, shape), h("div.group", parts.el, tables), rest].filter(Boolean));
          if (st.free) begin();
        },
        point: `<p>層を2倍にすると、表の枚数が2倍になります。次元を2倍にすると、表の縦も横も2倍になります。<mark>大きなモデルでは、重みは層の数にほぼ比例し、次元を2倍にするたびに約4倍になります</mark>。</p>
<p>層の中だけで比べると、約3分の2はMLPの重みです（標準的な作りの場合）。重みの数は、動かすのに要るメモリの量を左右します。その計算は[[no:speed]]で扱います。</p>`,
        more: { title: "全部の部品を、毎回は使わない作り", html: `<p>重みを増やすと、1回の計算も重くなります。そこで、各層のMLPをいくつも用意し、一片ごとに一部だけを使う作りがあります。[[moe|専門家の混合（MoE）]]と呼びます。</p>
<p>2023年のMixtral 8x7Bは、全体で467億個の重みを持ち、一片の処理に使うのは129億個です。DeepSeek-V3は、6,710億個のうち370億個を使います。</p>
<p>減るのは計算の量です。動かすときに置いておくメモリは、全体の大きさで決まります。また「専門家」といっても、Mixtralの論文では、話題ごとのはっきりした分かれ方は見られませんでした。</p>` },
      },
    ],

    quiz: [
      { id: "roles", type: "sort", q: "注意機構とMLP、どちらの説明でしょうか。", bins: ["注意機構", "MLP"], items: [
        { t: "前の一片から、いまの位置へ情報を運んでくる", bin: 0, why: "だれの話か、どこの話かを、前の文から取ってきます。" },
        { t: "その場に集まった情報を手がかりに、続きの言葉を後押しする", bin: 1, why: "ほかの位置は見に行きません。見に行くのは注意機構の役目です。" },
        { t: "豆LLMの3層目でこの部品を止めると、文の形は整ったまま、畑で魚をほった", bin: 0, why: "畑の話だという情報が、最後の予想まで運ばれなくなりました。" },
        { t: "豆LLMの1層目でこの部品を止めると、同じ言葉がくり返され、文にならなかった", bin: 1, why: "6つの部品のうち、止めたときに当たる割合がいちばん下がったのも、ここでした。" },
      ] },
      { id: "lens", q: "「大きな」の次の予想を途中で読むと、1層目と2層目のあとは「魚」、3層目のあとは「大根」が1位でした。この記録の読み方として、正しいものはどれですか。", options: [
        { t: "3層目の計算が足されて、「大根」が「魚」を上回った", ok: true, why: "各層の結果は、もとの値に足されていきます。3層目の分が加わって、順位が入れかわりました。" },
        { t: "1層目と2層目は間違えたので、取りのぞいたほうがよい", why: "3層目は、下の層が足した値を手がかりに働きます。下の部品を止めると、書く文も崩れました。" },
        { t: "3層目が、それまでの値を捨てて、はじめから計算し直した", why: "もとの値に足すつなぎ方（残差接続）なので、捨てて置きかえることはしません。" },
        { t: "3層目の重みが、読んだ文に合わせて書きかわった", why: "使っているあいだ、重みは変わりません。変わったのは、層を流れる値です。" },
      ] },
      { id: "double", type: "number", q: "重みが1,750億個のGPT-3と同じ作りで、層の数はそのまま、次元だけを2倍にします。重みはおよそ何億個になるでしょうか。", answer: 7000, tol: 0.15, unit: "億個", why: "正方形の表は、縦も横も2倍になるので、1,750億の約4倍です。言葉の表と位置の表は、横だけが2倍になります。そのため、正確には4倍より少しだけ小さくなります。" },
      { id: "erase", q: "社内で使うAIについて、「ある取引先の情報だけを、モデルの中から消してほしい」と頼まれました。この章の実験をもとにした返事として、いちばん適切なものはどれですか。", options: [
        { t: "ねらった情報だけを消すのは難しいので、ほかの答えへの影響も確かめる必要があります", ok: true, why: "豆LLMでは、1つの事実を消そうとすると、同じ人のほかの事実なども薄れました。" },
        { t: "その情報が入っている棚を1つ見つけて空にすれば、ほかに影響を出さずに消せます", why: "いちばん効く棚を空にしても、「農家」の確率は1割ほどしか下がりませんでした。" },
        { t: "消したあとも文章をふつうに書けるなら、ほかの知識も残っていると判断してかまいません", why: "豆LLMは、いくつもの事実に答えられなくなったあとも、お話をふだんと変わらない形で書きました。" },
        { t: "情報は層ごとに分けて入っているので、関係する層を丸ごと止めれば消せます", why: "層ごとの役割はきれいに分かれていません。部品を1つ止めるだけでも、書く文が崩れることがありました。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIの知識って、モデルのどこに入っているの？」と聞かれました。2〜3文で説明してください。",
      points: ["決まった1か所ではなく、多くの重みに少しずつ分かれている", "層を通るたびに、注意機構が情報を運び、MLPが手がかりから言葉を後押しする", "1つの事実だけを消そうとすると、ほかの知識も薄れることがある"],
      model: "知識は、モデルの中の決まった1か所に入っているわけではありません。文章が層を通るたびに、注意機構が前の言葉から情報を運びます。そこへMLPの多くの棚が、続きの言葉を少しずつ後押しして、答えが仕上がります。だから、ある事実だけをきれいに消そうとしても、ほかの知識まで薄れることがあります。",
    },

    sources: [
      { t: "Elhage ほか（2021）, A Mathematical Framework for Transformer Circuits（足していく通り道）", u: "https://transformer-circuits.pub/2021/framework/index.html" },
      { t: "OpenAI, GPT-2 の公式コード（注意とMLPの結果を足す式）", u: "https://github.com/openai/gpt-2/blob/master/src/model.py" },
      { t: "nostalgebraist（2020）, interpreting GPT: the logit lens", u: "https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens" },
      { t: "Belrose ほか（2023）, Eliciting Latent Predictions from Transformers with the Tuned Lens", u: "https://arxiv.org/abs/2303.08112" },
      { t: "Zhong ほか（2024）, Beyond English-Centric LLMs: What Language Do Multilingual Language Models Think in?", u: "https://arxiv.org/abs/2408.10811" },
      { t: "Geva ほか（2021）, Transformer Feed-Forward Layers Are Key-Value Memories（記憶の棚という見方）", u: "https://arxiv.org/abs/2012.14913" },
      { t: "Meng ほか（2022）, Locating and Editing Factual Associations in GPT", u: "https://arxiv.org/abs/2202.05262" },
      { t: "Hase ほか（2023）, Does Localization Inform Editing?", u: "https://arxiv.org/abs/2301.04213" },
      { t: "Niu ほか（2024）, What Does the Knowledge Neuron Thesis Have to Do with Knowledge?", u: "https://arxiv.org/abs/2405.02421" },
      { t: "OpenAI, GPT-2 モデルカード（いちばん小さい型の重みの数）", u: "https://github.com/openai/gpt-2/blob/master/model_card.md" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の規模）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Mistral AI（2023）, Mixtral of experts", u: "https://mistral.ai/news/mixtral-of-experts/" },
      { t: "Jiang ほか（2024）, Mixtral of Experts", u: "https://arxiv.org/abs/2401.04088" },
      { t: "DeepSeek-V3 公式README", u: "https://github.com/deepseek-ai/DeepSeek-V3" },
    ],
  });
})((globalThis.Mame ??= {}));
