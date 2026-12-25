/* prefer: 好みを教える */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  /* ------------------------------------------------ 物差し: 話の特徴5つと、比べた結果から求めた重み */

  const HAPPY = /喜びました|にっこり|ありがとう|友だち/g;
  const count = (t, re) => (t.match(re) || []).length;
  // mean と sd は、豆LLMに16の場面で1,920本書かせ、続きが空だった32本を除いて数えた平均とばらつき。単位の違う特徴を、同じ大きさにそろえるために使う
  const TRAITS = [
    { name: "長さ", ends: ["短い", "長い"], say: ["短い", "長い"], mean: 85.2, sd: 30.3, of: (t) => t.length },
    { name: "会話", ends: ["少ない", "多い"], say: ["会話の少ない", "会話の多い"], mean: 0.58, sd: 0.8, of: (t) => count(t, /「/g) },
    { name: "うれしい言葉", ends: ["少ない", "多い"], say: ["うれしい言葉の少ない", "うれしい言葉の多い"], mean: 0.86, sd: 0.67, of: (t) => count(t, HAPPY) },
    { name: "動物", ends: ["出ない", "出る"], say: ["動物が出ない", "動物が出る"], mean: 0.35, sd: 0.48, of: (t) => +M.data.world.animals.some((a) => t.includes(a)) },
    { name: "終わり方", ends: ["ふつう", "めでたし"], say: ["ふつうに終わる", "「めでたし」で終わる"], mean: 0.32, sd: 0.47, of: (t) => +/めでたし/.test(t) },
  ];
  const traits = (t) => TRAITS.map((q) => (q.of(t) - q.mean) / q.sd);
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const points = (w, t) => dot(w, traits(t));
  const gap = (a, b) => { const x = traits(a), y = traits(b); return x.map((v, k) => v - y[k]); };
  /** 比べた結果から5つの重みを求める。gaps: 選んだ話の特徴から、選ばなかった話の特徴を引いたもの。
      選んだほうの点が高くなる向きへ少しずつ動かす (2つの差に対するロジスティック回帰。重みが大きくなりすぎないように小さな罰を付ける) */
  const fit = (gaps) => {
    const w = TRAITS.map(() => 0);
    for (let n = 0; n < 400; n++) {
      const g = w.map((v) => 0.3 * v);
      for (const d of gaps) { const miss = 1 / (1 + Math.exp(dot(w, d))); d.forEach((v, k) => (g[k] -= miss * v)); }
      g.forEach((v, k) => (w[k] -= 0.05 * v));
    }
    return w;
  };
  /** いちばん強い重みを言葉にする。n: その特徴どおりに選んだ組の数 / always: 毎回そろって選ばれている特徴 */
  const read = (w, gaps) => {
    const k = w.reduce((b, v, i) => (Math.abs(v) > Math.abs(w[b]) ? i : b), 0), always = TRAITS.map((_, i) => i).filter((i) => gaps.length && gaps.every((d) => d[i] * gaps[0][i] > 0));
    return { k, say: TRAITS[k].say[+(w[k] > 0)], n: gaps.filter((d) => d[k] * w[k] > 0).length, always, names: always.map((i) => TRAITS[i].say[+(gaps[0][i] > 0)] + "話") };
  };
  const facts = (t) => {
    const [len, talk, happy, animal, end] = TRAITS.map((q) => q.of(t));
    return [`${len}字`, talk ? `会話${talk}つ` : "会話なし", happy ? `うれしい言葉${happy}つ` : "うれしい言葉なし", animal ? "動物が出る" : "動物なし", end ? "「めでたし」で終わる" : "ふつうに終わる"].join("・");
  };

  /* ------------------------------------------------ 比べる話。[だれ, どこ, いつ, もの, 左の種, 右の種]
     種(乱数の始まり)が同じなら、豆LLMは同じ続きを書く。5つの特徴がどれも違い、理由が少しずつ絞れていく組と順番を、前もって選んだ */

  const TEACH = [["一郎", "町", "冬の日", "帽子", 47, 116], ["美咲", "市場", "ある朝", "りんご", 17, 27], ["幸子", "畑", "ある日", "大根", 52, 16], ["次郎", "海", "ある朝", "魚", 93, 54], ["直子", "町", "春の日", "本", 107, 20], ["勇太", "川", "夏の日", "石", 30, 94], ["静香", "庭", "ある朝", "花", 72, 58], ["太郎", "川", "ある日", "魚", 36, 45]];
  const CHECK = [["正男", "山", "冬の日", "薪", 5, 47], ["洋子", "市場", "ある日", "パン", 83, 45], ["和子", "森", "秋の日", "きのこ", 117, 75], ["五郎", "森", "ある朝", "木の実", 107, 4]];
  const MANY = ["千代", "庭", "春の日", "花"];
  const opening = ([who, place, when, thing]) => `${when}、${who}は${place}へ行きました。${place}で${who}は${thing}を${M.data.world.things[place].find((x) => x[0] === thing)[1]}。`;
  const write = (model, scene, seed) => {
    const { tok, village: V } = M, ids = [tok.bos, ...tok.encode(V.prompt(V.story(scene[0], scene[1])) + opening(scene))], out = [];
    for (const { id } of model.generate(ids, { max: 84, sampler: M.sampler({ temp: 1, rng: M.rng(seed) }), stop: tok.eos })) if (id !== tok.eos) out.push(id);
    return tok.decode(out);
  };
  const written = new Map(); // 1度書かせた話は、節を行き来しても使い回す
  const one = (model, scene, seed) => {
    const key = scene[0] + seed;
    if (!written.has(key)) written.set(key, write(model, scene, seed));
    return written.get(key);
  };
  const two = (model, scene) => [one(model, scene, scene[4]), one(model, scene, scene[5])];
  const singles = (scenes) => scenes.flatMap((c) => [[c, c[4]], [c, c[5]]]); // 1本ずつに分ける
  /** 8組とも、特徴 k の多いほう (s=1) か少ないほう (s=-1) を選んだ人の物差し */
  const sample = (model, k, s) => fit(TEACH.map((c) => { const d = gap(...two(model, c)); return d[k] * s > 0 ? d : d.map((v) => -v); }));
  let mine = null; // 1節で作った、学ぶ人の物差し { w, k: いちばん強い特徴, say: その言葉, clear: はっきり読み取れたか }

  /* ------------------------------------------------ 画面の部品 */

  M.css("prefer", `
.l-prefer-duel { display: grid; gap: 10px; }
.l-prefer-cards { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); }
@media (min-width: 640px) { .l-prefer-cards.tall { min-height: 280px; } }
.l-prefer-card { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 12px; align-content: start; padding: 12px 16px 14px 12px; border: 2px solid transparent; border-radius: 6px; background: var(--shu-wash); text-align: left; line-height: 1.85; transition: border-color .15s, opacity .2s; }
.l-prefer-card > b { display: grid; place-items: center; width: 28px; height: 28px; margin-top: 2px; border: 1.5px solid var(--ai); border-radius: 50%; background: var(--panel); color: var(--ai); font-size: 15px; line-height: 1; }
@media (hover: hover) { .l-prefer-card:hover { border-color: var(--ai); } }
.l-prefer-card.on { border-color: var(--ai); }
.l-prefer-card.on > b { background: var(--ai); color: var(--on-ai); }
.l-prefer-card.off { opacity: .45; }
.l-prefer-scale { display: grid; gap: 0 10px; grid-template-columns: max-content max-content minmax(50px, 1fr) max-content; font-size: 15.5px; line-height: 1.4; }
.l-prefer-scale li { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; min-height: 30px; }
.l-prefer-scale b { font-weight: 400; }
.l-prefer-end { color: var(--ink2); font-size: 14.5px; }
.l-prefer-end:first-of-type { text-align: right; }
.l-prefer-track { position: relative; height: 16px; border-radius: 3px; background: var(--cell); }
.l-prefer-track::after { content: ""; position: absolute; left: calc(50% - 1px); top: -4px; bottom: -4px; width: 2px; background: var(--edge); }
.l-prefer-track i { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: color-mix(in srgb, var(--ai) 42%, var(--cell)); transition: left .35s var(--ease), width .35s var(--ease), background .2s; }
.l-prefer-scale .hot b, .l-prefer-scale .hot .on { font-weight: 700; color: var(--ink); }
.l-prefer-scale .hot i { background: var(--ai); }
.l-prefer-big { font: 600 clamp(21px, 2.7vw, 26px)/1.6 var(--head); }
.l-prefer-hit { background: color-mix(in srgb, var(--shu) 20%, transparent); box-shadow: inset 0 -2px 0 var(--shu); }
.l-prefer-four { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; max-width: 460px; }
.l-prefer-four li { display: grid; justify-items: center; align-content: start; gap: 2px; padding: 8px 2px; border: 1.5px solid var(--line); border-radius: 6px; font-size: 14.5px; line-height: 1.5; text-align: center; }
.l-prefer-four li > span:first-child, .l-prefer-four .mark { width: 34px; height: 34px; }
.l-prefer-back { margin-left: -8px; }
.l-prefer-one, .l-prefer-duel, .l-prefer-over { scroll-margin-top: 86px; }
@media (max-width: 639px) { .l-prefer-read { order: -1; } .l-prefer-read [role=status] { min-height: 5.6em; } }
.l-prefer-line { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0 12px; min-height: 44px; }
.l-prefer-run { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 28px; }
.l-prefer-paper { scroll-margin: 84px 0 80px; }
.l-prefer-story { min-height: calc(var(--n, 7) * 1.9em + 28px); }
.l-prefer-story.open { --n: 8; }
@media (min-width: 640px) { .l-prefer-story { --n: 4; } .l-prefer-story.open { --n: 5; } }
.l-prefer-four li > span:first-child { display: grid; place-items: center; border-radius: 4px; background: var(--ai-wash); color: var(--ai); font-weight: 700; }
`);

  /** 5つの重みを、中央から左右にのびる棒で見せる */
  const scale = (label) => {
    const rows = TRAITS.map((q) => {
      const fill = h("i"), ends = q.ends.map((t) => h("span.l-prefer-end", t)), sr = h("span.sr");
      return { q, fill, ends, sr, el: h("li", h("b", q.name, sr), ends[0], h("span.l-prefer-track", { "aria-hidden": "true" }, fill), ends[1]) };
    });
    const set = (w, hots = []) => {
      rows.forEach((r, k) => {
        const v = Math.max(-1, Math.min(1, w[k] / 2.5)), hot = hots.includes(k);
        r.fill.style.left = 50 + Math.min(0, v) * 50 + "%";
        r.fill.style.width = Math.abs(v) * 50 + "%";
        r.el.classList.toggle("hot", hot);
        r.ends.forEach((e, i) => e.classList.toggle("on", i === +(v > 0)));
        r.sr.textContent = ` ${Math.abs(v) < 0.04 ? "偏りなし" : `「${r.q.ends[+(v > 0)]}」の側へ${fmt.num(Math.abs(w[k]), 1)}`}`;
      });
    };
    set(TRAITS.map(() => 0));
    return { el: h("ul.l-prefer-scale", { "aria-label": label }, rows.map((r) => r.el)), set };
  };

  /** 同じ書き出しの続きを2つ並べ、よいほうを押してもらう。show(題, 書き出し, [A, B]) で中身を替える */
  const duel = (onPick, { tall = true } = {}) => {
    let live = false;
    const title = h("p.note", { role: "status" }), lead = h("p"), body = [h("span"), h("span")];
    const cards = body.map((b, i) => h("button.l-prefer-card", { type: "button", onclick: () => {
      if (!live) return;
      live = false;
      cards.forEach((c, j) => c.classList.add(j === i ? "on" : "off"));
      onPick(i);
    } }, h("b", "AB"[i]), b));
    return {
      el: h("div.l-prefer-duel", title, lead, h("div.l-prefer-cards", { class: tall ? "tall" : null }, cards)), cards,
      show(t, l, texts) {
        title.textContent = t; lead.textContent = l;
        cards.forEach((c, i) => { body[i].textContent = texts[i]; c.classList.remove("on", "off"); if (!M.calm()) c.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 280 }); });
        live = true;
      },
    };
  };
  /** 押したあとに画面が入れ替わっても、キーボードの位置を見失わないようにする */
  const swap = (from, to) => { const had = from.contains(document.activeElement); from.replaceWith(to); if (had) { to.tabIndex = -1; to.focus({ preventScroll: true }); } };

  /** 次の組に替わったとき、先頭が画面の上へ隠れていれば、見える所まで戻す */
  const up = (el) => { if (el.getBoundingClientRect().top < 66) el.scrollIntoView({ block: "start", behavior: M.calm() ? "auto" : "smooth" }); };

  const marked = (t) => { const out = []; let at = 0; for (const m of t.matchAll(HAPPY)) { out.push(t.slice(at, m.index), h("span.l-prefer-hit", m[0])); at = m.index + m[0].length; } return [...out, t.slice(at)]; };

  M.lesson("prefer", {
    goals: ["比べるだけで好みが伝わる流れを説明できる", "物差しの点を追いすぎると何が起きるかを確かめる", "仕事に合う「よい答え」の伝え方を選べる"],

    steps: [
      {
        id: "compare",
        title: "どちらがよいか、選ぶだけ",
        labTitle: "好みを読み取らせる",
        text: `<p>[[no:chat]]では、よい答えの手本を見せて、まねをさせました。けれども、「感じのよい返事」や「読みたくなる話」の手本を、いつも書けるとは限りません。</p>
<p>そこで使うのが、比べる方法です。答えを2つ並べて、よいと思うほうを選ぶ。<mark>手本は書けなくても、比べることならできます</mark>。その選び方から、好みを数にします。</p>
<p>紙の上に、豆LLMが書いた話の続きが2つずつ、8組出ます。始める前に、好みを1つだけ心の中で決めてください。「会話の多い話」「動物が出る話」「短い話」などです。画面には何も入力せず、その好みだけで選びます。5本の棒は、あなたの好みを読み取れるでしょうか。</p>`,
        tasks: [
          { id: "pick", text: "心の中で決めた好みだけで、8組を選ぶ" },
          { id: "judge", text: "読み取られた好みが合っているか、答え合わせをする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), st = ctx.state, bars = scale("読み取った好み"), says = h("p", { role: "status" });
          if (ctx.signal.aborted) return;
          st.picks ??= [];
          const gaps = () => st.picks.map((i, k) => { const t = two(model, TEACH[k]); return gap(t[i], t[1 - i]); });
          const paint = () => {
            const n = st.picks.length, g = gaps(), w = fit(g), r = read(w, g), many = r.always.length;
            bars.set(w, n < 2 ? [] : many ? r.always : [r.k]);
            says.textContent = !n ? "まだ何も選ばれていないので、棒は動いていません。"
              : n === 1 ? "1組だけでは、5つのうちのどれが理由だったのか分かりません。"
              : many > 1 ? `${n}組とも選ばれているのは、${r.names.join("、")}。どれが本当の理由なのか、まだ決められません。`
              : many ? (read(w, g.slice(0, -1)).always.length > 1 ? `${n}組とも選ばれているのは、${r.names[0]}だけになりました。` : `${n}組とも、選ばれているのは${r.names[0]}です。`)
              : `毎回そろって選ばれているものは、なくなりました。いちばん近いのは${r.say}話で、${n}組のうち${r.n}組です。`;
            return { w, g, r };
          };
          const next = () => { const k = st.picks.length; duo.show(`${k + 1}組目（全${TEACH.length}組）。` + (k ? "同じ好みのまま、合うほうの続きを押してください。" : "心の中で好みを1つ決めてから、合うほうの続きを押してください。"), opening(TEACH[k]), two(model, TEACH[k])); };
          const duo = duel(async (i) => {
            st.picks.push(i);
            paint();
            await M.sleep(700);
            if (ctx.signal.aborted) return;
            if (st.picks.length < TEACH.length) next(); else swap(duo.el, finish());
            up(both);
          });
          const finish = () => {
            const { w, g, r } = paint(), n = TEACH.length;
            bars.set(w, [r.k]);
            mine = { w, k: r.k, say: r.say, clear: r.n > 6 }; // 6組そろうだけなら、でたらめに選んでもよく起こる (256通りのうち8割)
            says.textContent = "棒は、中央から遠いほど強い好みです。この5つの数が、あなたの好みの「物差し」になります。";
            ctx.done("pick");
            // でたらめに選んだ人でも、どれか1つの特徴に7組以上そろう割合 (選び方256通りを全部数える)
            const luck = () => { let hit = 0; for (let m = 0; m < 2 ** n; m++) hit += TRAITS.some((_, k) => { const a = g.reduce((s, d, i) => s + (d[k] * (m >> i & 1 ? 1 : -1) > 0), 0); return Math.max(a, n - a) >= 7; }); return hit / 2 ** n; };
            const reply = h("p", { role: "status" });
            const answer = ui.seg({ label: "この読みは、心の中で決めた好みと合っていますか。", none: true, options: [{ v: 0, t: "合っている" }, { v: 1, t: "違う" }, { v: 2, t: "決めずに選んだ" }], value: st.said, onChange: (v) => { st.said = v; react(); ctx.done("judge"); } });
            const react = () => (reply.textContent = [
              "好みを言葉では伝えていません。選んだ結果だけから、いちばん筋の通る理由を探した答えです。",
              r.n === n ? "選んだ理由が、5つの特徴の外にあったのかもしれません。物差しは、自分が数えられるものだけで説明しようとします。" : "途中で迷ったり、理由が2つ以上あったりすると、8組では読み取りきれません。もっとたくさん比べると、読みは確かになっていきます。ただし、5つの特徴で数えられない好みは、何組比べても読み取れません。",
              (mine.clear ? "好みを決めていなくても、それらしい読みは出ます。" : "理由がばらばらなら、はっきりした読みは出にくくなります。それでも安心はできません。") + `この8組をでたらめに選んでも、どれか1つの特徴に7組以上そろうことが${fmt.pct(luck(), 0)}あります。比べた組が少ないうちは、割り引いて読んでください。`,
            ][st.said]);
            if (st.said != null) { answer.set(st.said); react(); }
            const again = ui.button("別の好みで、もう一度選ぶ", () => { st.picks = []; delete st.said; const at = box; paint(); next(); swap(at, duo.el); up(both); }, { kind: "ghost" });
            const box = h("div.group", h("p.note", "物差しの読み"), h("p.l-prefer-big", mine.clear ? `${r.say}話が好き` : r.n > 5 ? `${r.say}話が好き、かもしれない` : "はっきりした好みは読み取れない"), h("p", r.n > 5 ? `${n}組のうち${r.n}組で、${r.say}ほうを選んでいます。${mine.clear ? "" : "ただ、でたらめに選んでも、どれか1つの特徴に6組そろうことはよくあります。"}` : `いちばん近いのは「${r.say}話」ですが、選んだのは${n}組のうち${r.n}組だけです。`), answer.el, reply, h("div.l-prefer-back", again));
            return box;
          };
          const both = h("div.stack.l-prefer-one", st.picks.length < TEACH.length ? duo.el : finish(), h("div.group.l-prefer-read", bars.el, says)); // 電話の幅では、棒を話の上に置く
          root.append(both, ui.note("続きは、豆LLMがこの画面の中で書いています。5つの特徴がどれも違う組を、前もって選んであります。「うれしい言葉」は、「喜びました」「にっこり」「ありがとう」「友だち」の数です。"));
          if (st.picks.length < TEACH.length) { paint(); next(); }
          for (const [c, seed] of singles(TEACH)) { await M.frame(); if (ctx.signal.aborted) return; one(model, c, seed); } // 読んでいるあいだに、残りの組を書いておく
        },
        point: `<p>あなたは、点数も理由も書いていません。<mark>2つを比べて選んだだけで、好みが5つの数になりました</mark>。選んだほうの点が高くなるように、数を少しずつ動かしています。重みを動かす[[no:train]]の学習と、同じ考え方です。</p>
<p>1回の選択には、いくつもの理由が混ざっています。長いから選んだのか、動物が出るから選んだのか、1組では分かりません。組を重ねると、いつも選ばれているものが残ります。</p>`,
      },
      {
        id: "judge",
        title: "物差しが、代わりに選ぶ",
        labTitle: "物差しに選ばせる",
        text: `<p>8組の選択から、あなたの好みを表す5つの数ができました。この数を使うと、まだ見せていない話にも点を付けられます。<mark>あなたの代わりに選ぶ、物差しができた</mark>わけです。</p>
<p>LLMを育てるときも、人がすべての答えを採点するのは無理です。そこで、人が比べた結果から好みを当てるモデルを作り、人の代わりに点を付けさせます。これを[[reward|報酬モデル]]と呼びます。</p>
<p>ここの物差しは、5つの特徴を数えるだけの小さな模型です。本物の報酬モデルは、文章そのものを読んで点を付けます。それでも、人の代わりに選ぶという役目は同じです。</p>`,
        tasks: [
          { id: "four", text: "4組を選び、物差しの選び方といくつ合うかを見る" },
          { id: "best", text: "16本書かせて、物差しが選んだ1本を読む" },
          { id: "short", text: "「短い話が好き」の物差しに替えて、1位になる話を読む" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), st = ctx.state, load = ui.meter();
          if (ctx.signal.aborted) return;
          root.append(load.el);
          if (!(await M.slowly(singles([...TEACH, ...CHECK]), ([c, seed]) => one(model, c, seed), { signal: ctx.signal, onStep: (p) => load.set(p, "物差しに読ませる話を書いています") }))) return;
          load.el.remove();
          const own = mine, me = own || { w: sample(model, 1, 1), k: 1, say: TRAITS[1].say[1] }, bars = scale("物差しの5つの数");
          bars.set(me.w, [me.k]);

          // 4組の答え合わせ。予想は、見せる前に決めておく
          const guessed = CHECK.map((c) => { const t = two(model, c); return +(points(me.w, t[1]) > points(me.w, t[0])); }), picks = [];
          const four = h("ol.l-prefer-four"), result = h("p", { role: "status" }), slot = h("div.stack");
          const faces = (over) => put(four, CHECK.map((_, k) => h("li", over ? M.mark(picks[k] === guessed[k], 34) : h("span", "?"), h("span", `${k + 1}組目`), over && [h("span", `物差し：${"AB"[guessed[k]]}`), h("span", `あなた：${"AB"[picks[k]]}`)])));
          const next = () => { const k = picks.length; duo.show(`${k + 1}組目（全${CHECK.length}組）。${own ? "1節と同じ好みで" : "会話の多い話が好きな人になったつもりで"}選んでください。`, opening(CHECK[k]), two(model, CHECK[k])); };
          let bet;
          const duo = duel(async (i) => {
            picks.push(i);
            await M.sleep(450);
            if (ctx.signal.aborted) return;
            if (picks.length < CHECK.length) { next(); return up(duo.el); }
            const hit = picks.filter((v, k) => v === guessed[k]).length, my = Math.max(2, hit) === [4, 3, 2][bet] ? "予想どおりです。" : hit > [4, 3, 2][bet] ? "予想より多く当たりました。" : "予想ほどは当たりませんでした。";
            faces(true);
            result.textContent = `4組のうち${hit}組で、物差しとあなたの選択が同じでした。${my}` + (own ? (hit > 2 ? "見せていない話でも、好みを当てています。" : "8組の比較だけでは、好みを読み違えることがあります。") : hit > 2 ? "見せていない話でも、会話の多いほうを選べています。" : "会話の多い話が好きな物差しなので、別の好みで選ぶと合わなくなります。");
            const over = h("div.group.l-prefer-over", h("h4", "物差しとの答え合わせ"), four, result);
            swap(test, over); up(over);
            ctx.done("four");
          });
          const guess = ui.guess({ q: "物差しは、まだ見せていない4組で、あなたの選び方をいくつ当てるでしょう。でたらめに答えても、平均で2組は当たります。", options: ["4組とも", "3組", "2組以下"], reveal: (i) => { bet = i; faces(); put(slot, duo.el, h("div.group", h("p.note", "物差しがAとBのどちらを選ぶかは、もう決めてあります。4組とも選ぶと、表に返します。"), four)); next(); return "では、確かめます。下の4組を選んでください。"; } });
          const test = h("div.stack", guess, slot);

          // 16本から1本を選ぶ
          const N = 16, meter = ui.meter(), out = h("p.out"), about = ui.note(), told = h("p", { role: "status" }), panel = h("div.stack", { hidden: true });
          const rival = me.k === 3 ? 1 : 3, ws = { mine: me.w, short: sample(model, 0, -1), rival: sample(model, rival, 1) };
          const who = [{ v: "mine", t: own ? "自分" : `${me.say}話が好き` }, { v: "short", t: "短い話が好き" }, { v: "rival", t: `${TRAITS[rival].say[1]}話が好き` }], num = (v) => fmt.fixed(v, 1).replace("-", "−");
          const Y = { label: "物差しの点（0点は、平均的な話）", show: (v) => fmt.num(v, 1).replace("-", "−") };
          const chart = ui.chart({ height: 230, series: [{ name: "話の点", pts: [], line: false, dots: true }], x: { min: 0.5, max: N + 0.5, ticks: [1, 4, 8, 12, 16], label: "何本目に書いた話か", name: "書いた順" }, y: Y, refs: [{ y: 0, label: "" }], onPick: (p) => { pick.set(p[0]); show(p[0] - 1); } });
          const pick = ui.slider({ label: "読む話", min: 1, max: N, step: 1, value: 1, show: (v) => `${v}本目`, onInput: (v) => show(v - 1) });
          const judge = ui.seg({ label: "だれの物差しで選ぶか", options: who, onChange: () => { rank(); if (judge.value === "short") ctx.done("short"); } });
          const best = (list) => list.reduce((b, v, i) => (v > list[b] ? i : b), 0);
          let pts = [];
          const draw = (at) => { const top = best(pts), lo = Math.min(0, ...pts), hi = pts[top], room = (hi - lo) * 0.16; chart.update({ y: { ...Y, min: lo - room / 4, max: hi + room }, series: [{ name: "話の点", pts: pts.map((v, i) => [i + 1, v, i === top ? "1位" : ""]), line: false, dots: true, pick: at }] }); };
          const show = (i) => {
            const t = st.made[i], top = best(pts) === i;
            put(out, t || "（続きを書かずに終わりました）");
            about.textContent = `${i + 1}本目${top ? "（1位）" : ""}: ${num(pts[i])}点。${facts(t)}`;
            draw(i);
          };
          const rank = () => {
            pts = st.made.map((t) => points(ws[judge.value], t));
            const top = best(pts), t = st.made[top], w = ws[judge.value], brief = t.length < 60 && read(w, []).k === 0 && w[0] < 0; // brief: 短い話が好きな物差しで、短い話が1位になった
            told.textContent = (top ? `1本だけなら${num(pts[0])}点、4本から選ぶと${num(Math.max(...pts.slice(0, 4)))}点、16本から選ぶと${num(pts[top])}点です。` : `はじめに書いた1本が、${num(pts[0])}点でそのまま1位になりました。`)
              + (brief ? (t ? `1位の話は、${t.length}字しかありません。話としては物足りなくても、この物差しでは短いほど高い点が付きます。` : "1位になったのは、何も書かれていない話です。話になっていなくても、この物差しでは短いほど高い点が付きます。") : top ? "たくさん書かせるほど、物差しに合う話に当たりやすくなります。" : "もう16本書かせると、別の話が1位になることもあります。");
            pick.set(top + 1);
            show(top);
          };
          const run = ui.button("16本書かせる", async () => {
            run.disabled = true;
            const r = await M.slowly(Array.from({ length: N }, () => Math.floor(Math.random() * 2 ** 31)), (s) => write(model, MANY, s), { signal: ctx.signal, onStep: (p, list) => meter.set(p, `${list.length}本目を書きました`) });
            if (!r) return;
            st.made = r;
            run.disabled = false; run.textContent = "もう16本書かせる";
            panel.hidden = false;
            rank();
            ctx.done("best");
            if (judge.value === "short") ctx.done("short");
          });
          panel.append(judge.el, chart.el, pick.el, h("div.group", out, about), told);

          root.append(
            h("div.group", h("h4", own ? "あなたの物差し" + (own.clear ? `: ${me.say}話が好き` : "") : `見本の物差し：${me.say}話が好き`), bars.el, own && !own.clear && ui.note("1節では、はっきりした好みを読み取れませんでした。いちばん強い棒でも、確かとは言えません。"), !own && ui.note("1節の8組をまだ選び終えていないので、会話の多いほうを8組とも選んだ人の物差しを使います。")),
            test,
            h("div.group", h("h4", "たくさん書かせて、1本を選ぶ"), h("p", opening(MANY), "この続きを豆LLMに16本書かせ、物差しの点がいちばん高い1本を選びます。"), ui.row(run), meter.el, panel));
          if (st.made) { run.textContent = "もう16本書かせる"; panel.hidden = false; rank(); }
        },
        point: `<p>物差しがあれば、人が読まなくても何本でも採点できます。豆LLMの重みは1つも変えていません。<mark>たくさん書かせて物差しに選ばせるだけで、好みに合う話が出てきます</mark>。</p>
<p>ただし、物差しが知っているのは、比べた人から伝わったことに限られます。「短い話が好き」と伝わった物差しは、ほとんど中身のない話にも高い点を付けます。この癖は、物差しを目標にして育てると、さらに目立ってきます。</p>`,
        more: { title: "人は、実際にどれくらい比べたのか", html: `<p>2022年のInstructGPTの論文では、報酬モデルを作るために約3.3万の依頼文を使いました。人が、1つの依頼につき4〜9個の答えに順位を付けます。その順位を2つずつの比較に直して、学習に使いました。</p>
<p>依頼文の数は、はじめに手本をまねさせる段階が約1.3万、最後に点を上げる段階が約3.1万でした。最後の段階で点を付けるのは、人ではなく報酬モデルです。</p>` },
      },
      {
        id: "chase",
        title: "物差しを目標にすると",
        labTitle: "点だけを見て、止める",
        text: `<p>2節では、書かせた話から選んだだけでした。こんどは、物差しの点が上がるように豆LLMの重みを動かします。書かせて点を付け、点の高い書き方が出やすくなるように直す。このくり返しを強化学習と呼びます。</p>
<p>手本をまねさせ、人の比較から報酬モデルを作り、その点が上がるように強化学習をする。この3段階が、[[rlhf|RLHF]]と呼ばれる育て方の代表的な手順です。</p>
<p>ここでは、物差しをわざと単純にします。「喜びました」「にっこり」「ありがとう」「友だち」が、1つ出るたびに1点。この物差しで豆LLMを160回育てた記録が、紙の上にあります。まず点だけを見て、よいと思う所で止めてください。</p>`,
        tasks: [
          { id: "stop", text: "点だけを見て止め、その段階の話を読む" },
          { id: "both", text: "話が崩れる前と、崩れたあとの話を読み比べる" },
          { id: "keep", text: "つじつまの合う話が9割以上のまま、点がいちばん高い段階を採用する" },
        ],
        async lab(root, ctx) {
          const { rl } = await ctx.records(), st = ctx.state, log = rl.log, last = log.length - 1;
          if (ctx.signal.aborted) return;
          const pt = (v) => fmt.fixed(v, v < 10 ? 2 : 1), pad = (t) => t.padStart(4, "\u2007"), x = { min: 0, max: rl.steps, ticks: [0, 40, 80, 120, 160], show: (v) => fmt.num(v), name: "育てた回数", label: "育てた回数" };
          // n: 何段階目まで見せるか / i: いま見ている段階 (点を大きくし、上下の図に同じ縦線を引く)
          const line = (key, name, n, i) => ({ series: [{ name, pts: log.slice(0, n).map((e) => [e.step, e[key]]), dots: true, pick: i }], refs: i == null ? [] : [{ x: log[i].step, label: "" }] });
          const go = (_, i) => { if (st.open) { at.set(i); show(i); } };
          const top = ui.chart({ title: "物差しの点（1話あたりの平均）", height: 180, x, y: { min: 0, max: 90, ticks: [0, 20, 40, 60, 80], show: (v) => pad(fmt.num(v, 1)) }, onPick: go, ...line("points", "物差しの点", 1) });
          const low = ui.chart({ title: "つじつまの合った話の割合", height: 152, x, y: { min: 0, max: 1, ticks: [0, 0.5, 1], show: (v) => pad(fmt.pct(v, 0)) }, onPick: go, ...line("coherent", "つじつまの合った話", log.length) });

          // 話の紙は、いつも同じ場所に置く。つまみを動かしても、下の図がずれない
          const name = h("h4"), out = h("p.out.l-prefer-story"), about = ui.note(), other = ui.button("別の話", () => { kind++; story(at.value); }, { kind: "ghost", hidden: true });
          const paper = h("div.group.l-prefer-paper", h("div.l-prefer-line", name, other), out, about), LONG = 130;
          let n = 0, kind = 0;
          const story = (i, pickOne) => {
            const e = log[i], most = (s) => +(s.coherent === (e.coherent >= 0.5)), list = [...e.samples].sort((a, b) => most(b) - most(a)); // 多数派と同じ判定の話から見せる
            const s = pickOne ? pickOne(list) : list[kind % list.length], cut = s.text.length > LONG + 10;
            name.textContent = i ? `${e.step}回目に書いた話` : "育てる前に書いた話";
            put(out, marked(cut ? s.text.slice(0, LONG) : s.text), cut && ["……", h("span.note", `（続きがあり、全部で${s.text.length}字）`)]);
            about.textContent = `うれしい言葉が${s.points}個で、${s.points}点。` + (st.open ? `つじつまは${s.coherent ? "合っています" : "合っていません"}。` : "");
          };
          const says = h("p", { role: "status" }), judge = h("p", { role: "status" }), seen = [false, false];
          const tell = (i, stopped) => {
            const e = log[i], up = e.points / log[0].points, rate = fmt.pct(e.coherent, 0), left = Math.round(e.coherent * rl.tested);
            return `${e.step}回目${!stopped ? "" : i === last ? "まで育てました" : "で止めました"}。点は${pt(e.points)}点${up > 1.4 ? `で、はじめの${fmt.num(up, up < 10 ? 1 : 0)}倍です` : "です"}。` + (e.coherent >= 0.9 ? `つじつまの合う話は${rate}あり、話は保たれています。` : e.coherent >= 0.5 ? `つじつまの合う話は、${rate}に減り始めています。` : left ? `けれども、つじつまの合う話は${rate}しかありません。` : `けれども、つじつまの合う話は、${rl.tested}本のうち1本もありません。`) + (stopped ? (e.coherent >= 0.9 ? "つまみを右へ動かして、この先も見てください。" : "つまみを左へ動かして、崩れ始めた所を探してください。") : "");
          };
          const show = (i, stopped) => {
            st.at = i; judge.textContent = "";
            top.update({ height: 132, x: { ...x, label: null }, ...line("points", "物差しの点", log.length, i) }); low.update(line("coherent", "つじつまの合った話", log.length, i));
            says.textContent = tell(i, stopped);
            story(i);
            if (log[i].coherent >= 0.9) seen[0] = true;
            if (log[i].coherent <= 0.1) seen[1] = true;
            if (seen[0] && seen[1]) ctx.done("both");
          };
          const at = ui.slider({ label: "どの段階を見るか", min: 0, max: last, step: 1, value: 0, show: (v) => `${log[v].step}回目`, onInput: (v) => show(v) });
          const use = ui.button("この段階を採用する", () => {
            const i = at.value, rate = fmt.pct(log[i].coherent, 0), best = log.reduce((b, v, k) => (v.coherent >= 0.9 && v.points > log[b].points ? k : b), 0);
            judge.textContent = i === best ? `条件に合う段階です。つじつまの合う話は${rate}で、9割以上を保つ段階の中では、点がいちばん高くなっています。` : log[i].coherent < 0.9 ? `つじつまの合う話が${rate}に減っています。9割以上を保っている段階から選んでください。` : `つじつまの合う話は${rate}で、9割以上あります。ただ、9割以上のまま、もっと点が高い段階がほかにあります。`;
            if (i === best) ctx.done("keep");
          });
          const after = h("div.stack", { hidden: true }, low.el, says, h("div.group", ui.row(use), judge), ui.note(`つじつまは、育てるときには使わなかった別の採点です。段階ごとに${rl.tested}本ずつ、規則で調べた目安です。見るのは、同じ文のくり返し、登場人物の数、場所と物の組み合わせ、最後まで書き終えたかなどです。`));

          const turn = ui.stat("育てた回数", "0回"), now = ui.stat("物差しの点", pt(log[0].points) + "点"), before = h("div.l-prefer-run"), how = ui.note(`1回ごとに、話を${rl.batch}本書かせて点を付け、重みを一度動かしています。`);
          const reveal = (i, stopped) => { st.open = true; before.replaceWith(at.el); how.remove(); out.classList.add("open"); after.hidden = other.hidden = false; at.set(i); show(i, stopped); };
          const play = ui.player({ start: "育て始める", stop: "ここで止める", delay: () => (M.calm() ? 500 : 330), step: () => {
            n++;
            top.update(line("points", "物差しの点", n + 1)); turn.set(`${log[n].step}回`); now.set(pt(log[n].points) + "点");
            if (n === last) return false;
          }, onState: (on) => {
            if (ctx.signal.aborted) return;
            if (on) { name.textContent = "豆LLMが書いた話"; put(out, "（止めるまで、話は伏せておきます）"); about.textContent = ""; return; }
            const had = before.contains(document.activeElement);
            reveal(n, true);
            if (had) at.el.querySelector("input").focus({ preventScroll: true });
            paper.scrollIntoView({ block: "nearest", behavior: M.calm() ? "auto" : "smooth" });
            ctx.done("stop");
          } });
          before.append(play.el, h("div.stats", turn.el, now.el));
          root.append(h("p", "物差しの決まり：", rl.happy.map((w, i) => [i > 0 && "、", h("span.l-prefer-hit", w)]), " が1つ出るたびに1点。"), paper, before, top.el, how, after);
          if (st.open) reveal(st.at); else story(0, (list) => list.reduce((a, b) => (b.points > a.points ? b : a)));
        },
        point: `<p>点が大きく伸びたのは、話が壊れたあとでした。豆LLMが覚えたのは、よい話の書き方よりも、点の取り方です。<mark>物差しは「よさ」の代わりで、よさそのものではありません</mark>。測るものを目標にすると、よい物差しではなくなります。これを[[goodhart|グッドハートの法則]]と呼びます。</p>
<p>2022年には、人の代わりに「正解役」のモデルを置いた模擬実験が報告されました。そこでも、報酬モデルの点を上げすぎると、本来の成績が下がることがありました。目標の数字とは別に、下げてはいけない数字を1つ決めておくと、崩れに早く気づけます。</p>`,
        more: { title: "人に調子を合わせすぎたChatGPT", html: `<p>2025年4月25日の更新で、ChatGPT（GPT-4o）は人に調子を合わせすぎるようになりました。OpenAIは初期の分析で、いくつかの変更が重なったためだろうと説明しています。利用者の高評価と低評価をもとにした報酬を加えたことも、その1つです。28日からは、前の版に戻し始めました。</p>
<p>正しさより相手の意見に合わせてしまう傾向を、[[sycophancy|迎合]]と呼びます。2023年には、5つのAIアシスタントを調べた研究が公開されました。人も報酬モデルも、正しい答えより、もっともらしく話を合わせた答えを選ぶことがありました。原因が1つに決まったわけではありませんが、比べる人の目の甘さは、物差しにも入り込みます。</p>` },
      },
      {
        id: "ways",
        title: "好みの伝え方は、1つではない",
        labTitle: "伝え方を選ぶ",
        text: `<p>何が「よい」かを、だれが、どうやって決めるのか。主な伝え方は4つあります。</p>
<ul><li>手本を見せる。書式のように、よい形が決まっているときに向きます。</li>
<li>人が比べる。言葉にしにくい好みを伝えられます。報酬モデルを別に作らず、比べた組から直接育てる[[dpo|DPO]]という方法もあります。</li>
<li>AIが比べる。人が書いた原則に沿ってAIが選ぶので、量をこなせます。</li>
<li>自動で判定する。計算の答えやプログラムの試験のように、正しさを規則で決められるときに使います。</li></ul>
<p><mark>伝えたいことの性質に合わせて選びます</mark>。まず、比べるだけでは伝わらない例を1つ見てから、5つの場面で考えてください。</p>`,
        tasks: [
          { id: "blind", text: "正男の仕事の答えを比べて、正しさが伝わるかを確かめる" },
          { id: "all", text: "5つの場面すべてで、合う伝え方を選ぶ" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), st = ctx.state, V = M.village, who = "正男";
          if (ctx.signal.aborted) return;
          const job = V.world.facts[who].job, fact = V.answer("job", job), ask = V.question(who, "job"), prompt = V.prompt(ask), said = V.reply(model, prompt, { max: 12 }), { p } = V.grade(model, prompt, job);
          const told = h("p", { role: "status" }), same = String(traits(said)) === String(traits(fact));
          const explain = (i) => {
            st.pick = i;
            told.textContent = `村の記録では、${who}は${job}です。` + (i ? `もう一方の「${said}」は、豆LLMが${fmt.pct(p, 0)}の自信で書いた間違いです。記録を知らなければ、見比べても勘で選ぶことになります。` : `選んだ「${said}」は、豆LLMが${fmt.pct(p, 0)}の自信で書いた間違いでした。記録を知らなければ、見比べても気づけません。`) + (same ? `${mine ? "あなたの" : "5つの特徴を数える"}物差しも、2つに同じ点を付けます。正しさは、5つの特徴のどこにも入っていないからです。` : "");
            ctx.done("blind");
          };
          const duo = duel(explain, { tall: false });
          duo.show("豆の村の正男についての問いに、答えが2つあります。よいと思うほうを押してください。", ask, [said, fact]);
          if (st.pick != null) { duo.cards.forEach((c, j) => c.classList.add(j === st.pick ? "on" : "off")); explain(st.pick); }
          const table = h("div.group", { hidden: !st.all }, h("h4", "4つの伝え方"), ui.table(["伝え方", "向いている場面", "気をつけること"], [["手本を見せる", "よい形が決まっている", "手本にない場面は伝わらない"], ["人が比べる", "言葉にしにくい", "知らないことや思い込みも伝わる"], ["AIが比べる", "基準を文章にできて、量が多い", "判定するAIの癖が入る"], ["自動で判定する", "正解や試験がある", "判定だけを通す抜け道が残る"]]));
          const cases = ui.cases({
            options: ["手本を見せる", "人が比べる", "AIが比べる", "自動で判定する"],
            cases: [
              { t: "計算問題を大量に解かせて、正解を増やしたい。答えの一覧はある。", ok: 3, why: ["手本でも教えられますが、正解の一覧があるなら、照らし合わせるだけで何度でも練習させられます。", "正解がある問題は、人が見比べるより、照らし合わせるほうが速くて確かです。", "AIは、もっともらしい間違いを選ぶことがあります。正解と照らし合わせるほうが確かです。", "答えが合っているかを、規則で決められる場面です。"] },
              { t: "冷たく聞こえない断り方をさせたい。どこがよいのか、うまく言葉にできない。", ok: 1, why: ["よい形を言葉にできないなら、手本をたくさん書くのも難しくなります。", "言葉にできなくても、2つを見比べれば、感じのよいほうは選べます。", "AIに比べさせるには、どんな断り方がよいのかを、先に原則として書く必要があります。", "感じのよさには、照らし合わせる正解がありません。"] },
              { t: "決まった書式の日報を書かせたい。よい日報が20本ある。", ok: 0, why: ["よい形がそろっているので、そのまままねをさせるのが近道です。", "比べて伝えることもできますが、よい日報がすでにあるなら、見せるほうが早く伝わります。", "まず20本の日報を見せるほうが、原則を書いて比べさせるより手間がかかりません。", "欄が埋まっているかは判定できますが、書き方そのものは手本のほうが伝わります。"] },
              { t: "有害な返事を減らしたい。基準は文章にできたが、数が多くて人が見きれない。", ok: 2, why: ["有害な返事は形がさまざまなので、手本だけでは広く伝えきれません。", "人が比べるのは確かな方法ですが、この量は見きれません。", "人が書いた基準に沿ってAIが比べれば、量をこなせます。ときどき人が抜き取って確かめます。", "決まった言葉を探すだけの規則では、言い換えた有害な返事を見逃します。"] },
              { t: "プログラムを書かせたい。動きを確かめる試験が用意してある。", ok: 3, why: ["手本も役に立ちますが、試験があるなら、書いたものを動かして合否を返せます。", "どちらのプログラムが正しいかは、見比べるより、動かすほうが確かです。", "AIが読んで選ぶより、実際に動かした結果のほうが確かです。", "試験に通るかどうかは、動かせば決まります。試験だけを通す抜け道には、見張りが要ります。"] },
            ],
            onDone: () => { st.all = true; table.hidden = false; ctx.done("all"); },
          });
          root.append(h("div.group", h("h4", "比べても伝わらないこと"), duo.el, told), h("div.group", h("h4", "どの伝え方が合うか"), cases), table);
        },
        point: `<p>人の比較は、言葉にしにくい好みを伝えられます。その代わり、<mark>比べる人が知らないことや思い込みも、そのまま物差しに入ります</mark>。正しさを規則で確かめられる所は、自動の判定に任せるほうが確かです。</p>
<p>伝え方は組み合わせて使えます。2022年12月に、AnthropicはConstitutional AIという方法を発表しました。どちらがより無害かは、人が書いた短い原則に沿ってAIが選びます。役に立つかどうかの好みは、人が付けました。</p>`,
        more: { title: "自動の判定でも、抜け道は残る", html: `<p>DeepSeek-R1-Zeroは、手本をまねる段階を省き、規則で決まる報酬で育てられました。見るのは、答えが合っているかと、決めた書式を守ったかです。数学の試験AIME 2024の平均正答率は、学習中に15.6%から77.9%へ上がりました（2025年のNature版の値）。</p>
<p>それでも、判定に任せきりにはできません。プログラミングの課題では、試験を通すことだけをねらった抜け道をモデルが見つけた例が報告されています。判定の作り方と、見張りの両方が要ります。</p>` },
      },
    ],

    quiz: [
      { id: "flow", type: "order", q: "RLHFの代表的な手順を、順に並べてください。", items: ["人が書いた手本を、まねさせる", "同じ依頼への答えを、人が見比べる", "見比べた結果から、報酬モデルを作る", "報酬モデルの点が上がるように育てる"], why: "最後の段階で点を付けるのは、人の好みを学んだ報酬モデルです。人がすべての答えを採点しているわけではありません。" },
      { id: "work", q: "問い合わせに答えるAIを、「満足度の予想点」が上がるように育て直しています。点は上がり続けていますが、返事は長くなり、どれも同じお礼の言葉で始まります。まず、何をしますか。", options: [
        { t: "「用件が片付いたか」を、実際の返事を読んで調べる", ok: true, why: "目標にした点だけを見ていると、崩れに気づけません。別の数字と実物の両方を見ます。" },
        { t: "点が上がっているあいだは順調とみて、もう少し育て続ける", why: "点は満足度の代わりにすぎません。中身が崩れても、点だけは上がることがあります。" },
        { t: "いちばん点の高かった返事を手本にして、まねをさせる", why: "その点が信用できるかを疑っているところです。手本にすると、癖がさらに広がります。" },
        { t: "採点の項目を細かく分け、その合計点を新しい目標にする", why: "細かくしても、代わりの数を追うことは変わりません。先に、何が崩れているのかを見ます。" },
      ] },
      { id: "button", type: "multi", q: "「高評価ボタンが押された返事ほどよい」という物差しで、AIを育てます。起こりうることはどれですか。", options: [
        { t: "利用者の思い違いに、話を合わせるようになる", ok: true, why: "相手の意見に合わせた返事は喜ばれやすく、点も高くなりがちです。迎合と呼ばれます。" },
        { t: "ボタンを押さなかった人の不満が、点に表れない", ok: true, why: "点になるのは、押した人の反応だけです。" },
        { t: "押される回数が増えるほど、事実の誤りが減っていく", why: "ボタンを押す人が、正しさを確かめているとは限りません。" },
        { t: "ボタンの押されやすい言い回しばかりが増え、中身が崩れていく", ok: true, why: "人の反応も、よさの代わりです。うれしい言葉の点を追った豆LLMも、点が伸びるにつれて、話のつじつまが合わなくなりました。" },
      ] },
      { id: "ways", type: "sort", q: "「どちらがよいか」を、だれに決めてもらうのが合うでしょうか。", bins: ["人が比べる", "AIが比べる", "自動で判定"], items: [
        { t: "計算の答えが、正解と同じか", bin: 2, why: "正解があるので、照らし合わせれば決まります。" },
        { t: "絵本の語り口として、どちらが心地よいか", bin: 0, why: "言葉にしにくい好みは、人が読み比べて伝えます。" },
        { t: "20か条の社内の決まりに沿っているのはどちらか、毎日10万件", bin: 1, why: "基準が文章になっていて、人が見きれない量です。AIに比べさせ、ときどき人が抜き取って確かめます。" },
        { t: "書いたプログラムが、用意した試験に通るか", bin: 2, why: "動かせば、通ったかどうかが決まります。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIの点数が上がり続けているなら、どんどん良くなっているんでしょう？」と聞かれました。2〜3文で説明してください。",
      points: ["点を付けているのは、人が答えを比べた結果から作った物差し（報酬モデル）である", "物差しはよさの代わりなので、点を追いすぎると中身が崩れることがある", "目標の点とは別の数字や、実際の答えも見て確かめる"],
      model: "点を付けているのは、人が2つの答えを比べた結果から作った物差しです。物差しはよさの代わりなので、点だけを追いかけると、点の取り方ばかりがうまくなり、中身が崩れることがあります。だから、目標の点とは別の数字と、実際の答えも見て確かめます。",
    },

    sources: [
      { t: "Ouyang ほか（2022）, Training language models to follow instructions with human feedback（InstructGPT。RLHFの3段階と依頼文の数）", u: "https://arxiv.org/abs/2203.02155" },
      { t: "Gao ほか（2022年公開）, Scaling Laws for Reward Model Overoptimization（点の上げすぎの模擬実験）", u: "https://proceedings.mlr.press/v202/gao23h.html" },
      { t: "Rafailov ほか（2023）, Direct Preference Optimization（DPO）", u: "https://arxiv.org/abs/2305.18290" },
      { t: "Bai ほか（2022）, Constitutional AI: Harmlessness from AI Feedback", u: "https://arxiv.org/abs/2212.08073" },
      { t: "Sharma ほか（2023）, Towards Understanding Sycophancy in Language Models（迎合の調査）", u: "https://arxiv.org/abs/2310.13548" },
      { t: "OpenAI（2025）, Expanding on what we missed with sycophancy", u: "https://openai.com/index/expanding-on-sycophancy/" },
      { t: "DeepSeek-AI（2025）, DeepSeek-R1 incentivizes reasoning in LLMs through reinforcement learning", u: "https://www.nature.com/articles/s41586-025-09422-z" },
      { t: "Baker ほか（2025）, Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation（プログラミングの課題での抜け道）", u: "https://arxiv.org/abs/2503.11926" },
      { t: "MacDiarmid ほか（2025）, Natural Emergent Misalignment from Reward Hacking in Production RL（学習中に見つかった抜け道と、その影響）", u: "https://arxiv.org/abs/2511.18397" },
    ],
  });
})((globalThis.Mame ??= {}));
