/* chat: 答える相手にする */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  M.css("chat", `
    .l-chat-tape { line-height: 2.15; }
    .l-chat-tape > span { padding: 3px 0; border-bottom: 2px solid transparent; }
    .l-chat-in { background: var(--ai-wash); border-color: var(--ai) !important; }
    .l-chat-it { background: var(--shu-wash); border-color: var(--shu) !important; }
    .l-chat-mark { display: inline-block; margin: 0 2px; padding: 0 5px; border: 1px dashed var(--edge); border-radius: 3px; background: var(--panel); color: var(--ink2); font-size: 14px; line-height: 1.35; vertical-align: 1px; }
    .l-chat-mark.on { border: 2px solid var(--ai); padding: 0 4px; color: var(--ai); font-weight: 700; }
    .l-chat-key { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 14.5px; color: var(--ink2); }
    .l-chat-key i { display: inline-block; width: 22px; height: 14px; margin-right: 7px; vertical-align: -1px; border-bottom: 2px solid; }
    .l-chat-msg { min-height: 3.6em; line-height: 1.8; }
    .l-chat-now { display: grid; min-height: 3.6em; align-content: center; }
    .l-chat-reply { scroll-margin: 90px; }
    .l-chat-reply .turn { justify-items: start; }
    .l-chat-reply .turn.me { justify-items: end; }
    .l-chat-reply .turn.app { justify-items: stretch; }

    .l-chat-card { display: flex; flex-wrap: wrap; gap: 8px; }
    .l-chat-card > div { flex: 1 1 auto; padding: 9px 14px 11px; border-radius: 4px; background: var(--wash); }
    .l-chat-card > div:last-child { background: var(--ai-wash); box-shadow: inset 0 0 0 2px var(--ai); }
    .l-chat-card > div > span { display: block; font-size: 14.5px; color: var(--ink2); }
    .l-chat-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0 14px; }
    .l-chat-head > .btn { margin-left: auto; }
    .l-chat-room { max-height: 372px; overflow-y: auto; padding: 12px 14px 16px; border: 1px solid var(--line); border-radius: 4px; overscroll-behavior: contain; }
    .split > * > .group > .l-chat-head, .split > .group > .l-chat-head { min-height: 44px; }
    @media (max-width: 620px) { .l-chat-room { max-height: 232px; } }

    .l-chat-tiers { display: grid; gap: 16px 24px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); scroll-margin: 90px; }
    .l-chat-tier { display: grid; gap: 4px; align-content: end; }
    .l-chat-tier > p { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; border-bottom: 1.5px solid var(--edge); line-height: 1.7; }
    .l-chat-tier > p span { font-size: 15px; color: var(--ink2); white-space: nowrap; }
    .l-chat-cells { display: grid; grid-template-columns: 2.5em repeat(4, minmax(0, 1fr)); gap: 3px; align-items: center; font-size: 15px; line-height: 1.4; }
    .l-chat-name { display: grid; justify-items: center; align-self: end; padding-top: 3px; }
    .l-chat-name i { font-style: normal; font-size: 14px; line-height: 1.35; padding: 0 .4em; border-radius: 3px; background: var(--ai-wash); color: var(--ai); }
    .l-chat-cell { position: relative; min-width: 0; min-height: 44px; padding: 0; border: 1px solid var(--line); border-radius: 4px; background: none; color: var(--ink2); font-size: 14.5px; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .l-chat-cell:hover { border-color: var(--ai); }
    .l-chat-cell.ok { color: var(--ink); font-weight: 700; background: var(--shu-wash); }
    .l-chat-cell.ok::after { content: ""; position: absolute; inset: 4px 1px; border: 2px solid var(--shu); border-radius: 50%; animation: l-chat-ring .28s var(--ease); }
    .l-chat-cell[aria-pressed="true"] { border-color: var(--ai); box-shadow: inset 0 0 0 2px var(--ai); }
    @keyframes l-chat-ring { from { transform: scale(1.35); opacity: 0; } }
    .l-chat-sum :is(th, td) { padding-right: .7em; }
    .l-chat-sum td:last-child { white-space: nowrap; }

    .l-chat-ways .field, .l-chat-ways .seg { width: 100%; }
    .l-chat-ways .seg { display: grid; border-radius: 4px; }
    .l-chat-ways .seg button { display: block; margin: 0; padding: 6px 12px; border-right: 0; border-bottom: 1px solid var(--line); text-align: left; }
    .l-chat-ways .seg button:last-child { border-bottom: 0; }
    .l-chat-ways .seg button:hover { background: var(--wash); }
    .l-chat-ways .seg button[aria-checked="true"] { background: var(--ai-wash); color: var(--ink); box-shadow: inset 5px 0 0 var(--ai); }
    .l-chat-way { display: grid; grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr) minmax(0, 1fr); gap: 4px 14px; align-items: center; }
    .l-chat-way > span:first-child { word-break: keep-all; }
    .l-chat-ways .head { padding: 0 12px 4px; font-size: 14px; line-height: 1.45; color: var(--ink2); align-items: end; }
    .l-chat-ways .head span span { display: inline-block; margin-right: .6em; }
    .l-chat-num { display: grid; gap: 3px; font: 400 15px/1.2 var(--mono); font-variant-numeric: tabular-nums; }
    .l-chat-num i { display: block; height: 7px; background: var(--cell); }
    .l-chat-num.yet { color: var(--ink2); }
    .l-chat-num.yet i { display: none; }
    .l-chat-num i::after { content: ""; display: block; height: 100%; width: var(--at, 0%); background: var(--shu); transition: width .3s var(--ease); }
  `);

  const MARK = /(\u3014[^\u3015]*\u3015)/; // 〔 〕 で囲んだ印
  /** 文字列を、印は点線の札、ほかは文字のまま並べる。on: 目立たせる印 */
  const inked = (text, on) => text.split(MARK).filter(Boolean).map((t) => (MARK.test(t) ? h("span.l-chat-mark", { class: t === on ? "on" : null }, t) : t));
  /** 渡した文字 (藍) と、モデルが書いた続き (朱) を1本につなげて見せる */
  const tape = (el, given, made, on) => put(el, h("span.l-chat-in", inked(given, on)), made && h("span.l-chat-it", inked(made, on)));
  const KEY = () => h("p.l-chat-key", [["渡した文字", "ai"], ["豆LLMが書いた続き", "shu"]].map(([t, c]) => h("span", h("i", { style: { background: `var(--${c}-wash)`, "border-color": `var(--${c})` } }), t)));
  const bring = (el, block = "nearest") => el.scrollIntoView({ block, behavior: M.calm() ? "auto" : "smooth" });
  const ATTR = { job: "仕事", food: "食べ物", pet: "動物", home: "家" };

  M.lesson("chat", {
    goals: ["続きを書くだけのモデルが、なぜ質問に答えないのかを説明できる", "手本で身につくことと、身につかないことを見分けられる", "会話の書式の間違いに、どう気づくかを判断できる"],

    steps: [
      {
        id: "ask",
        title: "続きを書く機械に、質問してみる",
        labTitle: "質問を渡して、続きを書かせる",
        text: `<p>ここまでの章でおもに見てきた豆LLMは、文章の続きを書く練習しかしていません。事前学習だけを終えたこの段階を、[[basemodel|ベースモデル]]と呼びます。</p>
<p>豆の村のことは、よく知っています。太郎・花子・健太・美咲の4人については、「太郎は農家です。」のような文を、仕事や好物など1項目につき1,000文も読みました。</p>
<p>では、ふつうに質問したら、答えてくれるでしょうか。予想してから、続きを書かせてください。</p>`,
        tasks: [
          { id: "guess", text: "質問の続きを予想して、豆LLMが書く文を読む" },
          { id: "other", text: "人や聞くことを変えて、ほかの質問でも試す" },
          { id: "cut", text: "質問を途中で切って渡し、正しい答えを引き出す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, V = M.village, W = M.data.world, PEOPLE = ["太郎", "花子", "健太", "美咲"];
          let who = "太郎", attr = "job", cut = 0, lead = "";
          const text = h("p.machine-text", { "aria-live": "polite", style: { "min-height": "3.8em" } }), msg = h("p.l-chat-msg", { "aria-live": "polite" }), chips = h("div"), rest = h("div.stack", { hidden: true });
          const span = (cls) => (id) => h("span", { class: cls }, tok.vocab[id]);
          const asked = () => tok.encode(V.question(who, attr));
          /** 渡した所までの続きを、いちばん確率の高い一片を選びながら書かせる */
          const write = (ids) => { const out = []; for (const { id } of model.generate([tok.bos, ...ids], { max: 40, stop: tok.eos })) if (id !== tok.eos) out.push(id); return out; };
          const tell = (ids, out) => {
            const full = tok.decode([...ids, ...out]), first = full.slice(0, full.indexOf("。") + 1), val = W.facts[who][attr], whole = cut === asked().length;
            const hit = !/何|どこ/.test(first) && first.includes(val);
            if (hit) ctx.done("cut");
            msg.textContent = whole ? `${lead}答えずに、別の質問を書きました。読んできた文章では、「${attr === "home" ? "〜はどこの近くですか。" : "〜は何ですか。"}」のあとに答えが来たことは、一度もなかったからです。`
              : hit ? `「${val}」は正解です。質問の後ろを切っただけで、答えが出てきました。知っていたのに、質問には答えなかったのです。`
              : /何|どこ/.test(first) ? "質問の形が残っているので、質問を書き上げて、また別の質問を続けました。もっと手前で切ってみてください。"
              : "村の紹介文を書き始めました。聞きたかったこととは違う文です。切る場所を変えてみてください。";
          };
          const run = () => {
            const q = asked(), ids = q.slice(0, cut), out = write(ids);
            put(text, ids.map(span("mine")), out.map(span("auto")));
            put(chips, ui.chips(q.map((i) => tok.vocab[i]), { active: cut - 1, off: (i) => i >= cut, label: "渡す質問", onPick: (i) => { cut = i + 1; run(); } }));
            tell(ids, out);
          };
          const change = () => { lead = ""; cut = asked().length; run(); ctx.done("other"); };
          const start = async () => { // はじめの1回は、書いていく様子を見せる
            const ids = asked(), out = write(ids);
            cut = ids.length; text.setAttribute("aria-busy", true); // 書き終えてから読み上げる
            for (let k = 1; k <= out.length; k++) {
              put(text, ids.map(span("mine")), out.slice(0, k).map(span("auto")));
              if (!M.calm()) await M.sleep(110);
              if (ctx.signal.aborted) return;
            }
            run(); text.removeAttribute("aria-busy"); rest.hidden = false; ctx.done("guess");
          };
          put(text, asked().map(span("mine")), h("span.caret"));
          rest.append(msg,
            ui.group("札を押すと、そこまでを切り取って渡します", chips),
            ui.row(ui.seg({ label: "だれのことを", options: PEOPLE, value: who, onChange: (v) => { who = v; change(); } }), ui.seg({ label: "何を聞くか", options: V.attrs.map((v) => ({ v, t: ATTR[v] })), value: attr, onChange: (v) => { attr = v; change(); } })));
          root.append(ui.guess({
            q: "続きを書くだけの豆LLMに、下の質問をそのまま渡します。何と書くでしょう。",
            options: ["「農家です。」と答える", "「分かりません。」と書く", "別の質問を書く"],
            reveal: (i) => { lead = i === 2 ? "予想どおり、" : "予想と違って、"; start(); return ""; },
          }), text, rest);
        },
        point: `<p>「太郎の仕事は」まで渡せば、豆LLMは「農家です。」と続けました。<mark>足りないのは知識ではなく、聞かれたら答えるという型です</mark>。</p>
<p>質問に質問で返したのは、質問だけが並ぶ文章を読んで育ったからです。大きなベースモデルでも、何を続けるかは、読んできた文章と渡し方で変わります。</p>`,
      },
      {
        id: "teach",
        title: "16個の手本で、答え方を教える",
        labTitle: "その場で、指示学習をする",
        text: `<p>質問のあとに答えが来る文章を読ませれば、答え方も学べるはずです。質問とよい答えの組を手本にして、続きを当てる学習を少しだけ足します。これを[[sft|指示学習]]と呼びます。</p>
<p>学習の仕組みは[[no:train]]と同じで、違うのは採点する場所です。<mark>質問は読ませるだけにして、損失は答えの部分だけで計算します</mark>。</p>
<p>紙の上には、ベースモデルの写しがあります。太郎・花子・大輔・直子の4人について16個の手本を作り、12周くり返して読ませます。手本に出てこない12人のことは、どうなるでしょうか。</p>`,
        tasks: [
          { id: "teach", text: "12周教えて、手本に出てこない健太の答えを見る" },
          { id: "miss", text: "教え終えても丸が付かないマスを押し、返事と正解を見比べる" },
          { id: "change", text: "手本の答えを変えて教え直し、健太の答えの変わり方を見る" },
        ],
        async lab(root, ctx) {
          const base = await ctx.model("base"), tok = ctx.tok, V = M.village, W = M.data.world, ROUNDS = 12, TAUGHT = W.sftPeople;
          const STYLE = [{ v: "plain", t: "そのまま" }, { v: "tone", t: "口調を変える" }, { v: "wrong", t: "わざと間違える" }], nameOf = (v) => STYLE.find((x) => x.v === v).t;
          const other = (w) => TAUGHT[(TAUGHT.indexOf(w) + 1) % TAUGHT.length]; // わざと間違えるとき、答えを借りてくる人
          const lesson = (w, a, v) => { const t = V.answer(a, W.facts[v === "wrong" ? other(w) : w][a]); return v === "tone" ? t.replace("です。", "でござる。") : t; };
          const BOOK = TAUGHT.flatMap((w) => V.attrs.map((a) => ({ w, a })));
          let style = "plain", page = 0, busy = false, guess = null, now, at;
          const past = {};

          // 手本の札
          const count = h("span.note"), ask = h("p"), good = h("p"), label = h("span");
          const card = () => {
            const { w, a } = BOOK[page];
            count.textContent = `${page + 1} / ${BOOK.length}`;
            put(ask, inked(V.prompt(V.question(w, a)))); put(good, inked(lesson(w, a, style) + "〔終〕"));
            label.textContent = style === "wrong" ? `採点する（${other(w)}の答えに取りかえた）` : "採点する";
          };

          // 成績表: 16人 × 仕事と動物
          const QS = W.names.flatMap((w) => ["job", "pet"].map((a) => ({ w, a, q: V.question(w, a), val: W.facts[w][a] }))), WORDS = new Set([...Object.values(W.values).flat(), "何"]);
          QS.forEach((c, i) => (c.el = h("button.l-chat-cell", { type: "button", "aria-pressed": false, onclick: () => { at = c; paint(); if (busy) return; bring(reply); if (now.style && !now.marks[i].ok) ctx.done("miss"); } }, "–")));
          at = QS.find((c) => c.w === "健太" && c.a === "job");
          const gradeAll = (m) => M.slowly(QS, (c) => V.grade(m, V.prompt(c.q), V.answer(c.a, c.val)), { signal: ctx.signal });
          const before = { m: base, marks: await gradeAll(base), style: null }; // 教える前の成績も、同じやり方で測る
          if (!before.marks) return;
          now = before;
          const score = (list) => list.filter((c) => now.marks[QS.indexOf(c)].ok).length;
          const tiers = ["1,000文 読んだ4人", "100文 読んだ4人", "10文 読んだ4人", "1文も読んでいない4人"].map((t, k) => {
            const people = W.names.filter((w) => W.tier[w] === k), list = QS.filter((c) => people.includes(c.w)), n = h("span");
            return { list, n, el: h("div.l-chat-tier", h("p", h("b", t), n), h("div.l-chat-cells", { role: "group", "aria-label": t }, h("span"), people.map((w) => h("span.l-chat-name", w, TAUGHT.includes(w) && h("i", "手本"))),
              ["job", "pet"].map((a) => [h("span", a === "job" ? "仕事" : "動物"), people.map((w) => list.find((c) => c.w === w && c.a === a).el)]))) };
          });
          const say = (q) => V.reply(now.m, V.prompt(q), { max: 24 });
          const talk = ui.talk({ label: "選んだ問いと返事" }), reply = h("div.l-chat-reply", talk.el);
          const paint = () => {
            QS.forEach((c, i) => {
              const g = now.marks[i], word = WORDS.has(g.said) ? g.said : "–";
              if (c.el.textContent !== word) c.el.textContent = word;
              c.el.classList.toggle("ok", g.ok); c.el.setAttribute("aria-pressed", c === at);
              c.el.setAttribute("aria-label", `${c.w}の${c.a === "job" ? "仕事" : "動物"}: ${word === "–" ? "答えになっていない" : word + (g.ok ? "、正解" : "、不正解")}`);
            });
            tiers.forEach((t) => { t.n.textContent = `${t.list.length}問中 ${score(t.list)}問`; });
            const g = now.marks[QS.indexOf(at)], said = say(at.q), read = ["1,000文", "100文", "10文", ""][W.tier[at.w]];
            const note = !now.style ? "まだ教えていません。〔答〕という印を見るのも初めてです。" : (g.ok ? "正解です。" : `正解は「${at.val}」です。`) + (W.tier[at.w] === 3 ? "事前学習で、1文も読んでいません。" : TAUGHT.includes(at.w) ? (now.style === "wrong" ? `手本では「${W.facts[other(at.w)][at.a]}」と教えました。` : "手本に出てきた問いです。") : `手本には出てきません。事前学習では${read}読みました。`);
            talk.update([{ who: "me", text: at.q }, { who: "it", name: "豆LLM", text: said || "（何も書かない）", note }]);
          };

          const meter = ui.meter(), msg = h("p", { "aria-live": "polite", style: { "line-height": "1.8" } }, "教えるのは、続きを書くだけの豆LLMの写しです。16個の手本を1回ずつ読むと、1周になります。"), sum = h("div.l-chat-sum");
          const kenta = QS.find((c) => c.w === "健太" && c.a === "job");
          const report = () => {
            const said = say(kenta.q), total = score(QS), none = score(tiers[3].list), fresh = QS.filter((c) => !TAUGHT.includes(c.w)), okK = now.marks[QS.indexOf(kenta)].ok;
            past[now.style] = [nameOf(now.style), said, `${total}問`];
            const lead = now.style !== "plain" || guess == null ? "" : guess === 0 ? "予想どおり、" : "予想と違って、";
            msg.textContent = now.style === "plain"
              ? (okK ? `${lead}手本に出てこない健太の仕事にも、「${said}」と正しく答えました。手本の外の12人では、${fresh.length}問中${score(fresh)}問が正解です。` : `健太の仕事には「${said}」と答えました。正解は「先生」です。`) + `1文も読んでいない4人は、${tiers[3].list.length}問中${none}問でした。`
              : now.style === "tone" ? (/でござる。$/.test(said) ? `手本に出てこない健太の答えも、「${said}」に変わりました。4人分の手本で、口調が村じゅうの答えに広がっています。` : `健太の答えは「${said}」でした。`)
              : `健太の仕事は「${said}」になりました。${okK ? "ここは正解のままです。" : "正解は「先生」です。"}取りかえたのは別の4人の答えだけなのに、正解は32問中${total}問${past.plain ? `です。そのままの手本では${past.plain[2]}でした。` : "しかありません。"}`;
            msg.hidden = false;
            put(sum, ui.table(["手本の答え", "健太の仕事は？", "正解（32問中）"], STYLE.filter((x) => past[x.v]).map((x) => past[x.v])),
              past.plain && past.tone && h("p", `「${nameOf("plain")}」と「${nameOf("tone")}」の正解の数の違いは、たまたまです。手本にする人を変えると、増えることも減ることもあります。`));
          };
          const teach = async () => {
            if (busy) return;
            busy = true; go.disabled = true; msg.hidden = true;
            const m = base.clone(), coach = new M.Trainer(m, { lr: 5e-4 }), using = style;
            const set = BOOK.map(({ w, a }) => { const q = tok.encode(V.prompt(V.question(w, a))), ids = [tok.bos, ...q, ...tok.encode(lesson(w, a, using)), tok.eos]; return { ids, mask: ids.map((_, i) => (i > q.length ? 1 : 0)) }; });
            now = before; paint();
            meter.set(0, `0 / ${ROUNDS}周`);
            if (grid.getBoundingClientRect().bottom > innerHeight - 70) bring(go, "start");
            let loss;
            for (let r = 1; r <= ROUNDS; r++) {
              const t0 = performance.now();
              loss = await coach.run(set, { signal: ctx.signal });
              const marks = loss != null && (await gradeAll(m));
              if (!marks) return;
              now = { m, marks, style: using }; paint();
              meter.set(Math.min(0.999, r / ROUNDS), `${r} / ${ROUNDS}周　損失 ${loss.toFixed(2)}`);
              await M.sleep(Math.max(0, 260 - (performance.now() - t0)));
              if (ctx.signal.aborted) return;
            }
            busy = false; go.disabled = false; go.textContent = "はじめから12周教え直す"; meter.set(1);
            report();
            if (msg.getBoundingClientRect().top < 80) bring(go, "start");
            ctx.done("teach");
            if (using !== "plain") ctx.done("change");
          };
          const go = ui.button("12周教える", teach);
          const pick = ui.seg({ label: "手本の答え", options: STYLE, value: style, onChange: (v) => { style = v; card(); } });
          const grid = h("div.l-chat-tiers", tiers.map((t) => t.el));
          card(); paint();
          root.append(
            h("div.group", h("div.l-chat-head", h("h4", "手本"), count, ui.button("次の手本", () => { page = (page + 1) % BOOK.length; card(); }, { kind: "ghost" })),
              h("div.l-chat-card", h("div", h("span", "読ませるだけ"), ask), h("div", label, good))),
            ui.guess({ q: "手本に出てくるのは4人だけです。教え終えたら、出てこない健太の仕事はどうなるでしょう。", options: ["正しく答える", "手本の4人の答えをまねる", "質問で返すまま"], reveal: (i) => { guess = i; return "「12周教える」を押して、確かめてください。"; } }),
            ui.row(pick, go), h("div.l-chat-now", meter.el, msg),
            h("div.group", h("h4", "16人の成績表"), ui.note("事前学習で読んだ量で、4つに分けました。丸が正解です。マスを押すと、返事が読めます。"), grid),
            reply, sum);
        },
        point: `<p>健太の仕事が先生だという知識は、事前学習で読んだ文章から来ています。<mark>手本が教えたのは、聞かれたら答えて終えるという答え方です</mark>。だから、1文も読んでいない人のことは、答え方だけをまねて間違えました。</p>
<p>口調を変えた手本なら口調が、間違えた手本なら間違いが、手本に出てこない人の答えにまで広がりました。数の少ない手本でも、答え全体を動かします。</p>`,
        more: { title: "本物のモデルでは、手本で何が変わったか", html: `<p>2022年のInstructGPTは、人が書いた手本と人の好みで調整したモデルです。重み13億個の版の答えが、1,750億個のGPT-3の答えより、評価した人に好まれました。OpenAIのAPIに寄せられた依頼文での比較です。</p>
<p>2023年のLIMAは、重み650億個のモデルを、よく選んだ1,000件の手本だけで調整しました。300件の依頼文で、当時（2023年4月）のGPT-4と答えを比べています。43%では、LIMAの答えが同等か、それより好ましいと人に評価されました。残りの57%では、GPT-4の答えのほうが好まれています。</p>
<p>LIMAの著者らは、この結果を、知識のほとんどが事前学習で身につくことを強く示すものだと見ています。一方、手本を増やすほど成績が伸びるとして、この見方は単純すぎるとする研究もあります。</p>` },
      },
      {
        id: "tape",
        title: "会話は、1本の文字列",
        labTitle: "吹き出しの裏側を見る",
        text: `<p>会話の画面では、発言が吹き出しに分かれています。けれども、モデルが読むのは1本の文字列だけです。アプリは、だれの発言かを表す印を付けて、会話を1本につなげます。この組み立て方を[[template|会話の書式]]と呼びます。</p>
<p><mark>モデルは、前の発言を覚えていません。アプリが毎回、はじめから全部を渡し直しています</mark>。会話の先頭に置く全体への指示（[[system|システムプロンプト]]）も、この文字列の一部です。</p>
<p>ここからは、同じやり方で、もっと多くの手本を見せて育てた豆LLMと話します。吹き出しと、渡している文字列を見比べてください。</p>`,
        tasks: [
          { id: "turns", text: "続けて2回話しかけ、渡す文字列がどう伸びるかを見る" },
          { id: "role", text: "「ここからモデルの番」を表す印を見つける" },
          { id: "stop", text: "「〔終〕で止める」を切って話しかけ、答えのあとに何を書くかを読む" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, LIMIT = model.cfg.ctx, LONG = 32;
          const ASK = ["太郎の仕事は何ですか。", "花子の好きな食べ物は何ですか。", "健太の家はどこの近くですか。", "あなたはだれですか。", "ありがとう。"];
          const ROLE = { "〔始〕": "文字列の始まりを表します。先頭に1つだけ付けます。", "〔問〕": "ここから利用者の発言、という印です。", "〔答〕": "ここからモデルの番、という印です。アプリは、いつもこの印で終わる文字列を渡し、続きを書かせます。", "〔終〕": "発言の終わりを表します。モデルがこれを書いたら、アプリが止めます。" };
          let ids, turns, lens, given, tail, role = null, busy = false; // tail: こちらで足した終わりの印の数
          const talk = ui.talk(), room = h("div.l-chat-room", talk.el), line = h("p.l-chat-tape"), size = ui.stat("今回渡した長さ", ""), msg = h("p.l-chat-msg", { "aria-live": "polite" });
          const paint = () => { talk.update(turns); room.scrollTop = room.scrollHeight; tape(line, tok.decode(ids.slice(0, given)), tok.decode(ids.slice(given, ids.length - tail)), role); size.set(given + "片", lens.length > 1 ? `これまでは ${lens.slice(0, -1).join("片、")}片` : ""); };
          const fits = () => ids.length + 11 + (hold.value ? 14 : LONG) <= LIMIT;
          const lock = () => { go.disabled = busy || !fits(); again.disabled = busy; };
          const send = async (q, quick) => {
            if (busy) return;
            busy = true;
            const stop = quick || hold.value, it = { who: "it", name: "豆LLM", text: "" };
            ids = [...ids, ...tok.encode(V.prompt(q))]; given = ids.length; lens.push(given); tail = 0;
            turns.push({ who: "me", text: q }, it);
            lock(); paint();
            const made = [];
            for (const { id } of model.generate(ids, { max: stop ? 16 : LONG, stop: stop ? tok.eos : null })) {
              made.push(id); ids.push(id);
              it.text = tok.decode(stop ? made.filter((x) => x !== tok.eos) : made);
              if (quick || M.calm()) continue;
              paint(); await M.sleep(stop ? 90 : 55);
              if (ctx.signal.aborted) return;
            }
            const answer = it.text.split("〔終〕")[0];
            if (!stop) { // 長さで打ち切ったので、文の切れ目まで戻して、終わりの印で閉じておく
              const all = made.length;
              while (made.length && tok.vocab[made[made.length - 1]] !== "。") { made.pop(); ids.pop(); }
              it.text = tok.decode(made); ids.push(tok.eos); tail = 1;
              it.note = `${LONG}片で打ち切りました。` + (made.length < all ? "書きかけの文は省いています。" : "");
            }
            busy = false; paint(); lock();
            if (quick) return;
            msg.textContent = !stop ? `「${answer}」と答えて〔終〕を書いたあとも、続きを書き始めました。ふだん答えだけで終わるのは、アプリが〔終〕を見て止めているからです。`
              : `${lens.length}回目も、はじめの「${turns[0].text}」から全部を渡しました。前の答えも、渡す側に入っています。`;
            if (!fits()) msg.textContent += `豆LLMが一度に読めるのは${LIMIT}片までです。いっぱいに近いので、「新しい会話」を押して、あいさつからやり直してください。`;
            if (lens.length >= 3) ctx.done("turns");
            if (!stop) ctx.done("stop");
            what.set(ASK[(ASK.indexOf(q) + 1) % ASK.length]);
          };
          const begin = () => { ids = [tok.bos]; turns = []; lens = []; given = 1; tail = 0; send("こんにちは。", true); msg.textContent = "あいさつを1回済ませた所です。続けて話しかけてください。"; };
          const hold = ui.toggle({ label: "〔終〕で止める", value: true, onChange: () => lock() });
          const what = ui.select({ label: "話しかけること", options: ASK, value: ASK[0] });
          const go = ui.button("話しかける", () => send(what.value)), again = ui.button("新しい会話", begin, { kind: "ghost" });
          const tell = h("p.note", { "aria-live": "polite" }, "印を選ぶと、上の文字列の中で目立たせます。");
          const roles = ui.seg({ label: "印の役割を調べる", options: Object.keys(ROLE), none: true, onChange: (v) => { role = v; tell.textContent = ROLE[v]; paint(); if (v === "〔答〕") ctx.done("role"); } });
          begin();
          root.append(
            ui.row(what, go, hold), msg,
            h("div.split", h("div.group", h("div.l-chat-head", h("h4", "画面に見える会話"), again), room), h("div.stack", h("div.group", h("div.l-chat-head", h("h4", "豆LLMに渡した文字列")), line, KEY()), h("div.stats", size.el), h("div.group", roles.el, tell))));
          room.scrollTop = room.scrollHeight;
        },
        point: `<p>相手をしているように見えても、中身は1節と同じ「続きを書く機械」です。大きな会話用のモデルでも、これは変わりません。<mark>〔答〕の続きを書かせ、〔終〕が出たら止める。この組み立てで、答える相手になります</mark>。</p>
<p>前の発言を渡し忘れれば、モデルにとってはなかったことになります。長い会話で何が起きるかは、[[no:window]]で確かめます。</p>`,
        more: { title: "公開モデルの書式の例", html: `<p>印の形は、モデルごとに違います。Transformersの公式文書は、同じMistral-7Bをもとに調整した2つのモデルを例に挙げています。</p>
<p>Mistral-7B-Instructは、利用者の発言を [INST] と [/INST] で囲みます。&lt;s&gt; と &lt;/s&gt; が、豆LLMの〔始〕と〔終〕にあたります。</p><pre>&lt;s&gt;[INST] 質問 [/INST]答え&lt;/s&gt; [INST] 次の質問 [/INST]</pre>
<p>Zephyr-7Bは、だれの番かを名前で書きます。&lt;|system|&gt; に続くのが、システムプロンプトです。</p><pre>&lt;|system|&gt;
全体への指示&lt;/s&gt;
&lt;|user|&gt;
質問&lt;/s&gt;
&lt;|assistant|&gt;</pre>` },
      },
      {
        id: "marks",
        title: "印を1つ間違えると",
        labTitle: "わざと間違えて、渡す",
        text: `<p>モデルは、学習のときに見た並びのとおりに文字列が来ることを前提にしています。印の形も並びも、モデルごとに違います。</p>
<p>公開されているモデルを自分で動かすときは、会話を書式どおりに組み立てる作業が、自分の側に回ってくることがあります。道具によっては、質問をそのまま渡すと、印のないまま届きます。付け忘れや取り違えをしたら、エラーが出て気づけるでしょうか。</p>
<p>紙の上に、5通りの渡し方を用意しました。1問だけ試したときと、92問まとめて解かせたときを比べてください。</p>`,
        tasks: [
          { id: "silent", text: "「〔答〕を忘れる」を選び、返事がどうなるかを見る" },
          { id: "find", text: "1問だけなら正しく答えるのに、まとめて解かせると大きく落ちる渡し方を見つける" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, W = M.data.world, e = (t) => tok.encode(t);
          const WAYS = [
            { v: "ok", t: "正しい形", ids: (p) => [tok.bos, ...e(p)], show: (p) => "〔始〕" + p },
            { v: "none", t: "〔始〕を忘れる", ids: (p) => e(p), show: (p) => p },
            { v: "two", t: "〔始〕が2つ", ids: (p) => [tok.bos, tok.bos, ...e(p)], show: (p) => "〔始〕〔始〕" + p },
            { v: "mute", t: "〔答〕を忘れる", ids: (p) => [tok.bos, ...e(p.replace("〔答〕", ""))], show: (p) => "〔始〕" + p.replace("〔答〕", "") },
            { v: "alien", t: ["別のモデルの", h("wbr"), "書式"], ids: (p) => e(alien(p)), show: (p) => alien(p) },
          ];
          const alien = (p) => `<s>[INST] ${p.replace(/\u3014[^\u3015]*\u3015/g, "")} [/INST]`; // Mistral-7B-Instruct の書式
          // 答えの分かっている問い: 村の知識 32問 (1,000文・100文読んだ8人) と、2文の資料を読む 60問
          const KNOW = W.names.filter((w) => W.tier[w] < 2).flatMap((w) => V.attrs.map((a) => ({ q: V.question(w, a), doc: "", want: V.answer(a, W.facts[w][a]) })));
          const rng = M.rng(12), READ = Array.from({ length: 60 }, () => { const g = V.grounded(rng, { extra: 1 }); return { q: g.question, doc: g.doc.join(""), want: g.answer }; });
          const ALL = [...KNOW, ...READ], one = KNOW[0];
          const say = (w, x) => { const out = []; for (const { id } of model.generate(w.ids(V.prompt(x.q, x.doc)), { max: 24, stop: tok.eos })) if (id !== tok.eos) out.push(id); return tok.decode(out); };
          const sample = Math.max(0, READ.findIndex((x) => /大工/.test(x.doc) && /医者/.test(x.doc))); // 見本に出す問い。2人の仕事が書いてあり、取り違えやすい
          let cur = WAYS[0], busy = false;

          for (const w of WAYS) {
            w.a = h("span.l-chat-num.yet", h("span", "–"), h("i")); w.b = h("span.l-chat-num.yet", h("span", "–"), h("i"));
            w.row = h("span.l-chat-way", h("span", w.t), w.a, w.b);
          }
          const fill = (el, n, all) => { el.classList.remove("yet"); el.firstChild.textContent = `${n}問`; el.lastChild.style.setProperty("--at", (n / all) * 100 + "%"); };
          const line = h("p.l-chat-tape", { "aria-live": "polite" }), msg = h("p.l-chat-msg", { "aria-live": "polite" }), bad = h("div.stack"), meter = ui.meter();
          const show = () => {
            const w = cur, said = say(w, one);
            tape(line, w.show(V.prompt(one.q)), said);
            if (!said) line.append(h("span.note", "　何も書かずに終わりました"));
            w.fine = said === one.want;
            if (w.v === "mute") ctx.done("silent");
            put(bad);
            if (w.res) return result();
            msg.textContent = w.v === "ok" ? "育てたときと同じ形です。「この渡し方で92問解かせる」を押すと、正解の数を測ります。"
              : w.fine ? "この1問は、正しい形のときと同じ答えです。ほかの問いでは、どうでしょうか。"
              : !said ? "モデルの番だと伝わらず、すぐに〔終〕を選びました。エラーは出ません。"
              : w.v === "alien" ? `これはMistral-7B-Instructの書式です。記号が豆LLMの語彙にないので、だれの番かが伝わりません。正しくは「${one.want}」ですが、エラーは出ません。` : `正しくは「${one.want}」です。エラーは出ません。`;
          };
          const result = () => {
            const w = cur, [a, b, wrong] = w.res, fell = b < READ.length / 2 || a < KNOW.length / 2;
            msg.textContent = `村の知識は${KNOW.length}問中${a}問、資料つきの問いは${READ.length}問中${b}問が正解でした。` + (w.v === "ok" ? "これを、ほかの渡し方と比べる基準にします。"
              : w.fine && fell ? "1問だけ試して「動いた」と思っていたら、気づけませんでした。" : w.fine ? "少しだけ下がりました。この差は、1問や2問試しただけでは分かりません。" : "エラーは一度も出ていません。");
            put(bad, ui.group(wrong.said === wrong.want ? "資料を渡した問いの例" : "間違えた問いの例", h("div.l-chat-reply", ui.talk({ turns: [{ who: "app", name: "渡した資料", text: wrong.doc }, { who: "me", text: wrong.q }, { who: "it", name: "豆LLM", text: wrong.said || "（何も書かない）", note: wrong.said === wrong.want ? "正解です。" : `正解は「${wrong.want.replace(/です。$/, "")}」です。` }] }).el)));
            if (w.fine && fell) ctx.done("find");
          };
          const test = async () => {
            if (busy) return;
            const w = cur;
            busy = true; go.disabled = true;
            const got = await M.slowly(ALL, (x) => say(w, x), { signal: ctx.signal, onStep: (r) => meter.set(r, `${Math.round(r * ALL.length)} / ${ALL.length}問`) });
            if (!got) return;
            busy = false; go.disabled = false;
            const hit = ALL.map((x, i) => got[i] === x.want), a = hit.slice(0, KNOW.length).filter(Boolean).length, b = hit.slice(KNOW.length).filter(Boolean).length;
            // 見本の問いを間違えていなければ、もっともらしい間違いを優先して見せる
            const read = ALL.map((x, i) => ({ ...x, said: got[i] })).slice(KNOW.length), miss = read.filter((x) => x.said !== x.want), real = new Set(ALL.map((x) => x.want));
            w.res = [a, b, miss.includes(read[sample]) || !miss.length ? read[sample] : miss.find((x) => real.has(x.said)) || miss.find((x) => x.said === "資料にはありません。") || miss[0]];
            fill(w.a, a, KNOW.length); fill(w.b, b, READ.length);
            if (w === cur) result();
          };
          const go = ui.button("この渡し方で92問解かせる", test);
          const pick = ui.seg({ label: "渡し方", options: WAYS.map((w) => ({ v: w.v, t: w.row })), value: "ok", onChange: (v) => { cur = WAYS.find((w) => w.v === v); show(); } });
          pick.el.querySelector(".field-label").remove();
          show();
          root.append(
            h("div.l-chat-ways", h("div.l-chat-way.head", h("span", "渡し方"), [["村の知識", KNOW], ["資料つき", READ]].map(([t, list]) => h("span", h("span", t), h("span", `${list.length}問`)))), pick.el),
            ui.group("1問だけ試す", line, KEY()), ui.row(go, meter), msg, bad);
        },
        point: `<p>どの渡し方でも、エラーは出ませんでした。公開されているモデルでも、<mark>書式を間違えたとき、多くの場合エラーは出ず、答えの質だけが静かに下がります</mark>。</p>
<p>気づく方法は2つあります。モデルに渡る文字列をそのまま表示して、そのモデルの説明書と見比べること。答えの分かっている問いをまとめて解かせ、正解の数で比べることです。</p>`,
        more: { title: "道具ごとの注意点", html: `<p>どれも、2026年12月の公式文書で確かめた内容です。道具の仕様は変わるので、使う版の文書も見てください。</p>
<ul><li>Transformers：会話を文字列にしてから自分でトークンに分けると、始まりの印などが二重に付くことがあります。分けるときに <code>add_special_tokens=False</code> を指定します。</li>
<li>vLLM：<code>llm.generate</code> は、会話の書式を自動では付けません。<code>llm.chat</code> を使うか、自分で書式どおりの文字列に組み立てます。</li>
<li>vLLMのサーバー：書式が付いていないモデルでは、会話の依頼がすべてエラーになります。書式がなければ気づけますが、違っているときは気づけません。</li></ul>` },
      },
    ],

    quiz: [
      { id: "gain", type: "sort", q: "4人分の手本を見せたあと、豆LLMは健太の仕事を「先生です。」と答えました。それぞれ、どこで身についたものですか。", bins: ["手本", "事前学習"], items: [
        { t: "聞かれたら、質問を続けずに答える", bin: 0, why: "手本を見せる前は、質問に別の質問を続けていました。" },
        { t: "健太の仕事が先生だという知識", bin: 1, why: "健太は手本に出てきません。事前学習で読んだ1,000文から来ています。" },
        { t: "1文だけ答えて、そこで終える", bin: 0, why: "手本の答えは、どれも1文と〔終〕でした。〔終〕も採点したので、短く答えて止まります。" },
        { t: "文の途中から、自然な続きを書く力", bin: 1, why: "「太郎の仕事は」の続きは、手本を見せる前から書けていました。" },
      ] },
      { id: "graded", q: "「〔問〕太郎の仕事は何ですか。〔答〕農家です。〔終〕」という手本で指示学習をします。この章の実験で採点した（損失を計算した）のは、どこですか。", options: [
        { t: "「農家です。〔終〕」の部分", ok: true, why: "答えと、答え終えた印までを当てさせました。質問は、読ませるだけです。" },
        { t: "「太郎の仕事は何ですか。」の部分", why: "ここを採点すると、質問の書き方を練習することになります。" },
        { t: "「農家」の一片だけ", why: "それだけでは、「です。」と続けて〔終〕で止まることを覚えられません。" },
        { t: "〔問〕から〔終〕までの全部", why: "事前学習では文章の全部を採点しました。この実験では、質問の部分を外しています。" },
      ] },
      { id: "second", type: "order", q: "会話アプリで、2回目の質問を送りました。起きることを順に並べてください。", items: ["1回目のやりとりと新しい質問を、1本につなげる", "最後に、モデルの番を表す印を付ける", "モデルが、続きを一片ずつ書く", "終わりの印が出て、アプリが止める"], why: "モデルは1回目を覚えていません。覚えているように見えるのは、アプリが毎回渡し直しているからです。" },
      { id: "local", q: "公開されている会話用モデルを、社内のサーバーで動かしました。簡単な質問には答えますが、資料を渡すと的外れな答えが増えます。エラーは出ていません。最初に確かめることは、どれですか。", options: [
        { t: "モデルに渡っている文字列が、そのモデルの書式どおりか", ok: true, why: "書式を間違えても、多くの場合エラーは出ません。渡る文字列を表示して説明書と見比べれば、短い時間で確かめられます。" },
        { t: "もっと大きなモデルなら、同じ資料で正しく答えるか", why: "書式が原因なら、モデルを替えても同じ間違いをくり返すおそれがあります。先に渡し方を確かめます。" },
        { t: "資料の内容を、手本にして覚え直させられるか", why: "手本が教えるのは、おもに答え方です。渡し方の間違いは、手本を足しても直りません。" },
        { t: "エラーがないので書式は正しいとみて、質問の言い方を変える", why: "エラーがないことは、書式が正しい証拠になりません。豆LLMも、エラーなしで間違えました。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIは文章の続きを書いているだけだと聞いたけれど、それならなぜ質問に答えられるの？」と聞かれました。2〜3文で説明してください。",
      points: ["もとのモデルは、質問されても続きを書くだけである", "質問と答えの手本を見せる学習で、答え方を身につけている", "会話を印付きの1本の文字列にして、モデルの番から続きを書かせている"],
      model: "もとのモデルは本当に続きを書くだけで、質問をすると別の質問を続けることもあります。そこで、質問とよい答えの手本を見せて、聞かれたら答える型を覚えさせます。使うときは、アプリが会話を印付きの1本の文字列にして渡し、モデルは「自分の番」の続きとして答えを書いています。",
    },

    sources: [
      { t: "Ouyang ほか（2022）, Training language models to follow instructions with human feedback（InstructGPT）", u: "https://arxiv.org/abs/2203.02155" },
      { t: "Zhou ほか（2023）, LIMA: Less Is More for Alignment", u: "https://arxiv.org/abs/2305.11206" },
      { t: "Raghavendra ほか（2024）, Revisiting the Superficial Alignment Hypothesis（手本の数と成績）", u: "https://arxiv.org/abs/2410.03717" },
      { t: "Hugging Face, Chat Templates: An End to the Silent Performance Killer", u: "https://huggingface.co/blog/chat-templates" },
      { t: "Hugging Face Transformers 公式文書, Chat templates", u: "https://huggingface.co/docs/transformers/chat_templating" },
      { t: "vLLM 公式文書, Quickstart", u: "https://docs.vllm.ai/en/latest/getting_started/quickstart/" },
      { t: "vLLM 公式文書, Online Serving", u: "https://docs.vllm.ai/en/latest/serving/online_serving/" },
    ],
  });
})((globalThis.Mame ??= {}));
