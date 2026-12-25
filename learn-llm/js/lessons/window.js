/* window: 文脈の窓 */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;

  M.css("window", `
.l-window-wrap { container-type: inline-size; min-width: 0; }
.l-window-two { display: grid; gap: 22px 28px; grid-template-columns: minmax(0, 1fr); align-items: start; }
.l-window-two > * { min-width: 0; }

.l-window-log { --k: 5px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; }
.l-window-cap { display: flex; justify-content: space-between; gap: 12px; font-size: 15px; line-height: 1.7; color: var(--ink2); }
.l-window-cap b { font-weight: 700; color: var(--ai); }
.l-window-out { position: relative; height: 88px; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 11px 6px; mask-image: linear-gradient(to bottom, transparent, black 44px); -webkit-mask-image: linear-gradient(to bottom, transparent, black 44px); }
.l-window-none { position: absolute; inset: 0 0 6px; display: grid; place-items: center; border: 1.5px dashed var(--line); border-radius: 6px; font-size: 14.5px; line-height: 1.6; color: var(--ink2); text-align: center; }
.l-window-out.none { mask-image: none; -webkit-mask-image: none; }
.l-window-pane { position: relative; height: calc(var(--win) * var(--k) + 6px); overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 8px; border: 3px solid var(--ai); border-radius: 6px; transition: height .35s var(--ease); margin-bottom: 4px; }
.l-window-blank { position: absolute; inset: 0 0 auto; display: grid; place-items: center; font-size: 14px; color: var(--ink2); }
.l-window-log .turns { gap: 0; }
.l-window-log .turn { max-width: none; height: calc(var(--n) * var(--k)); padding: 1px 0; gap: 0; justify-self: stretch; justify-items: stretch; grid-template-columns: minmax(0, 1fr) 3em; }
.l-window-log .turn-who { display: none; }
.l-window-log .turn p { display: flex; align-items: center; padding: 0 9px; border-radius: 3px; font-size: 16px; line-height: 1.2; white-space: nowrap; }
.l-window-log .turn-note { align-self: center; text-align: right; font: 400 14.5px/1 var(--mono); }
.l-window-log .l-window-key p { font-weight: 700; box-shadow: inset 4px 0 0 var(--ai); }
.l-window-log .l-window-ask p { background: var(--panel); border: 1.5px solid var(--ai); color: var(--ai); font-weight: 700; }
.l-window-late { display: block; min-height: 7.2em; }
.l-window-answer { min-height: 7.4em; display: grid; gap: 10px; align-content: start; }
.l-window-answer .turn { max-width: none; }
.l-window-answer .turn p { font-size: 19px; font-weight: 700; }
.l-window-side { display: grid; gap: 12px; justify-items: stretch; grid-template-columns: minmax(0, 1fr); }

.l-window-chart { display: grid; gap: 8px; }
.l-window-area { position: relative; height: 194px; margin: 4px 0 24px 46px; border-bottom: 1.5px solid var(--edge); }
.l-window-axis { position: absolute; top: -4px; left: 0; font-size: 14px; line-height: 1.5; color: var(--ink2); }
.l-window-y { position: absolute; left: 0; right: 0; border-top: 1px solid var(--line); }
.l-window-y span { position: absolute; right: 100%; top: -.7em; margin-right: 8px; font: 400 13.5px/1.4 var(--mono); color: var(--ink2); white-space: nowrap; }
.l-window-cols { position: absolute; inset: 0; display: flex; gap: 3px; --slots: 10; }
.l-window-col { position: relative; isolation: isolate; flex: 0 0 calc((100% - 3px * (var(--slots) - 1)) / var(--slots)); display: flex; flex-direction: column; justify-content: flex-end; gap: 1px; }
.l-window-col i { display: block; transition: height .35s var(--ease); }
.l-window-col i { border-radius: 1px; }
.l-window-was { position: absolute; z-index: -1; inset: auto 0 0; height: var(--was); background: var(--cell); }
.l-window-base { position: absolute; inset: auto -1.5px var(--was); height: 2px; background: var(--ink2); }
.l-window-col span { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); margin-top: 5px; font: 400 13.5px/1.4 var(--mono); color: var(--ink2); white-space: nowrap; }
.l-window-col.yet span { opacity: .55; }
.l-window-keys { display: flex; flex-wrap: wrap; gap: 2px 18px; font-size: 15px; }
.l-window-keys i { display: inline-block; width: 14px; height: 14px; margin-right: 7px; border-radius: 3px; vertical-align: -1px; }
.l-window-keys .l-window-mark { background: var(--cell); border-top: 2px solid var(--ink2); border-radius: 0; }
.l-window-tools { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); }
.l-window-knobs { display: grid; grid-template-columns: repeat(auto-fit, minmax(155px, 1fr)); gap: 0 clamp(16px, 5%, 36px); }

.l-window-ask3 { display: grid; gap: 14px 24px; grid-template-columns: minmax(0, 1fr); align-items: start; }
.l-window-ask3 > * { min-width: 0; }
.l-window-lines { display: grid; gap: 4px; grid-template-columns: minmax(0, 1fr); }
.l-window-line { display: grid; grid-template-columns: 1.3em minmax(0, 1fr) 30px; align-items: center; gap: 5px; min-height: 44px; width: 100%; padding: 2px 5px 2px 8px; border: 1.5px solid var(--edge); border-radius: 5px; background: var(--panel); text-align: left; font-size: 15.5px; line-height: 1.35; }
.l-window-line b { font: 400 14.5px/1 var(--mono); color: var(--ink2); }
.l-window-line:hover:not(:disabled) { border-color: var(--ai); }
.l-window-line svg { display: block; }
.l-window-line.hit { background: var(--shu-wash); border-color: transparent; }
.l-window-line.lost { background: var(--cell); border-color: transparent; color: var(--ink2); }
.l-window-line.now { border-color: var(--ai); box-shadow: inset 0 0 0 1px var(--ai); }
.l-window-qa { min-height: 78px; display: grid; align-content: center; padding: 8px 11px; background: var(--wash); border-radius: 4px; font-size: 15.5px; line-height: 1.8; }
.l-window-qa b { margin-right: .7em; color: var(--shu-ink); }
.l-window-qa span { font-size: 14px; color: var(--ink2); }
.l-window-lost { white-space: nowrap; font-size: 14.5px; font-weight: 700; color: var(--shu-ink); }

.l-window-line[aria-pressed] { grid-template-columns: 22px minmax(0, 1fr) auto; }
.l-window-line[aria-pressed="true"] { background: var(--ai-wash); border-color: var(--ai); }
.l-window-line[aria-pressed]::before { content: ""; width: 20px; height: 20px; border: 1.5px solid var(--edge); border-radius: 4px; }
.l-window-line[aria-pressed="true"]::before { border-color: var(--ai); background: var(--ai); box-shadow: inset 0 0 0 3.5px var(--panel); }
.l-window-line:disabled:not([aria-pressed="true"]) { opacity: .55; }
.l-window-aim { scroll-margin: 90px 0; padding: 11px 16px; background: var(--ai-wash); border-radius: 4px; line-height: 1.75; }
.l-window-send { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px 24px; align-items: center; }
.l-window-send:has(.btn[hidden]) { grid-template-columns: minmax(0, 1fr); }
@media (max-width: 460px) { .l-window-send { grid-template-columns: minmax(0, 1fr); justify-items: stretch; } }
.l-window-gauge { display: grid; gap: 4px; }
.l-window-gauge p { display: flex; justify-content: space-between; font-size: 15px; color: var(--ink2); }
.l-window-gauge p b { font: 700 18px/1.4 var(--mono); color: var(--ai); }
.l-window-gauge div { height: 12px; border-radius: 6px; background: var(--cell); overflow: hidden; }
.l-window-gauge i { display: block; height: 100%; background: var(--ai); transition: width .25s var(--ease); }
.l-window-say:empty { display: none; }
.l-window-size { white-space: nowrap; }
.l-window-result li { display: grid; grid-template-columns: minmax(0, 1fr) 34px; gap: 0 14px; align-items: center; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: 16px; line-height: 1.6; }
.l-window-result li:first-child { border-top: 1px solid var(--line); }
.l-window-result span { grid-column: 1; }
.l-window-result b { grid-column: 1; color: var(--shu-ink); }
.l-window-result svg { grid-area: 1 / 2 / span 2; display: block; }

@container (min-width: 400px) { .l-window-late { min-height: 5.4em; } }
@container (min-width: 440px) and (max-width: 599px) {
  .l-window-side { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .l-window-side > :not(.btn) { grid-column: 1 / -1; }
}
@container (min-width: 600px) {
  .l-window-late { min-height: 3.6em; }
  .l-window-out { height: 116px; }
  .l-window-two { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
  .l-window-ask3 { grid-template-columns: minmax(0, 328px) minmax(0, 1fr); grid-template-rows: auto auto 1fr; }
  .l-window-ask3 > :nth-child(3) { grid-row: 2 / span 2; }
}
@container (min-width: 500px) {
  .l-window-result li { grid-template-columns: minmax(0, 1fr) 12em 34px; }
  .l-window-result b { grid-column: 2; }
  .l-window-result svg { grid-area: 1 / 3; }
  .l-window-lines.pair { grid-auto-flow: column; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: repeat(6, auto); }
}
`);

  /* 1節: 話す順番。0番が、あとで聞くこと */
  const TALK = ["太郎の仕事は漁師です。", "花子は栗が大好きです。", "健太の家には金魚がいます。", "直子は寺の近くに住んでいます。", "五郎は医者として働いています。", "美咲の好きな食べ物は柿です。", "大輔が飼っている動物は馬です。", "千代の家は畑の近くにあります。", "次郎は大工です。"];

  /* 2節: 会話の料金。1回のやりとりで増える片の数、要約する間隔と長さ、キャッシュの保存と読み出しの倍率 */
  const EACH = 1000, EVERY = 5, SHORT = 1000, SAVE = 1.25, LOAD = 0.05;
  /** 回ごとの内訳。fresh=新しく渡した分 / again=渡し直した分 / make=要約を作るために渡した分。cost は、同じ順で、通常の単価に直した片の数 */
  const bill = ({ n, doc, mode, stamp }) => {
    const rows = [];
    let past = 0;
    for (let i = 1; i <= n; i++) {
      let make = 0;
      if (mode === "sum" && i > 1 && (i - 1) % EVERY === 0) { make = past; past = SHORT; }
      const fresh = EACH + (i === 1 ? doc : 0), again = past, [a, b] = mode !== "cache" ? [1, 1] : stamp ? [SAVE, SAVE] : [SAVE, LOAD];
      rows.push({ fresh, again, make, cost: [fresh * a, again * b, make] });
      past += fresh;
    }
    const sum = (f) => rows.reduce((t, r) => t + f(r), 0);
    return { rows, count: sum((r) => r.fresh + r.again + r.make), cost: sum((r) => r.cost[0] + r.cost[1] + r.cost[2]) };
  };

  /** 文の並びを1度だけ読ませ、その続きとして質問を何度でも試す。返り値の関数に事実を渡すと、それについて聞いた答えを返す */
  const reader = (model, tok, facts) => {
    const { cache } = model.run([tok.bos, ...tok.encode("〔資料〕" + facts.map((f) => f.text).join(""))]), at = cache.n;
    return (f, whole) => {
      const ids = tok.encode("〔問〕" + M.village.question(f.who, f.attr) + "〔答〕");
      let z, said = "";
      cache.n = at;
      ids.forEach((id, i) => (z = model.step(cache, id, { quiet: i < ids.length - 1 })));
      const p = M.softmax(z), top = M.argmax(p);
      for (let id = top, i = 0; whole && i < 8 && id !== tok.eos; i++) { said += tok.vocab[id]; if (tok.vocab[id] === "。") break; id = M.argmax(model.step(cache, id)); }
      return { ok: top === tok.encode(f.val)[0], p: p[top], said };
    };
  };
  const fact = (who, attr, val, form) => ({ who, attr, val, text: M.village.sentence(who, attr, val, form) });

  /* 3節: 12文の資料を30組。短い資料は、同じ資料の後ろを削って作る */
  const SETS = 30, papers = (tok) => {
    const r = M.rng(2), any = (a) => a[Math.floor(r() * a.length)], W = M.data.world, out = [];
    while (out.length < SETS) {
      const used = new Set(), list = [];
      while (list.length < 12) {
        const who = any(W.names), attr = any(M.village.attrs);
        if (used.has(who + attr)) continue;
        used.add(who + attr);
        const val = any(W.values[attr]);
        list.push(fact(who, attr, val, Math.floor(r() * 3)));
      }
      if (tok.encode(list.map((f) => f.text).join("")).length <= 108) out.push(list);
    }
    return out;
  };

  /* 4節: 3人についての12文と、2回目に聞くこと */
  const PAST = [["太郎", "job", "漁師", 0], ["花子", "food", "栗", 0], ["健太", "pet", "金魚", 0], ["花子", "job", "画家", 2], ["太郎", "home", "森", 0], ["健太", "food", "団子", 1], ["花子", "pet", "やぎ", 2], ["太郎", "food", "豆腐", 2], ["健太", "job", "先生", 1], ["花子", "home", "駅", 1], ["太郎", "pet", "小鳥", 1], ["健太", "home", "山", 2]];
  const LIMIT = 40, AIM = [5, 2, 11];

  M.lesson("window", {
    goals: ["長い会話で前の話が抜ける理由を、渡した文章から説明できる", "会話が長いほど料金が増えることを、計算で確かめる", "会話を続けるか、要約して移るかを判断できる"],

    steps: [
      {
        id: "spill",
        title: "毎回、会話を丸ごと渡す",
        labTitle: "窓からこぼれるまで話す",
        text: `<p>モデルは、前のやりとりを覚えていません。話が続いているように見えるのは、アプリが毎回、<mark>それまでの会話を最初から丸ごと渡し直している</mark>からです。モデルは、そのとき渡された文章だけを読んで答えます。</p>
<p>ただし、1回に読める長さには上限があります。これを[[window|文脈窓]]、短く「窓」と呼びます。会話が窓に入りきらなくなると、古い話から順に外すアプリがあります。</p>
<p>豆LLMは、太郎を農家だと学習しています。そこへ「太郎の仕事は漁師です。」と伝えました。豆LLMは、こうして渡された話を「資料」と呼びます。話を続けても、答えは変わらないでしょうか。</p>`,
        tasks: [
          { id: "spill", text: "話を足していき、答えが変わる瞬間を見つける" },
          { id: "widen", text: "窓を広げて、「漁師です。」に戻す" },
          { id: "again", text: "窓を広げずに、もう一度話して「漁師です。」に戻す" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, st = ctx.state, len = (t) => tok.encode(t).length;
          const ASK = V.question("太郎", "job"), size = TALK.map(len), fixed = 2 + len("〔問〕" + ASK + "〔答〕"); // 2 は、文章の始まりと資料の印
          st.said ??= [0]; st.win ??= 48;
          const memo = new Map(), answer = (inside) => {
            const key = inside.join();
            if (!memo.has(key)) { const p = V.prompt(ASK, inside.map((i) => TALK[i]).join("")); memo.set(key, { text: V.reply(model, p, { max: 12 }), p: V.grade(model, p, "漁師です。").p }); }
            return memo.get(key);
          };
          const out = ui.talk({ label: "窓の外の話" }), inn = ui.talk({ label: "窓の中の話" }), ask = ui.talk({ label: "質問", turns: [{ who: "me", text: ASK, note: fixed + "片" }] }), reply = ui.talk({ label: "豆LLMの答え" });
          ask.el.firstChild.classList.add("l-window-ask"); ask.el.firstChild.style.setProperty("--n", fixed);
          const blank = h("span.l-window-blank"), pane = h("div.l-window-pane", blank, inn.el, ask.el), none = h("p.l-window-none", "入りきらない話は、ここへ押し出されます"), away = h("div.l-window-out", out.el, none), used = h("span"), gone = h("span"), say = h("p", { "aria-live": "polite" }), late = h("span.l-window-late");
          const lines = () => [...out.el.children, ...inn.el.children];
          const GUESS = ["漁師です。", "農家です。", "資料にはありません。"];
          const judge = () => { if (st.guess != null) late.textContent = st.lost ? `${st.lost.text === GUESS[st.guess] ? "予想どおり" : "予想は「" + GUESS[st.guess] + "」でしたが、答えは"}「${st.lost.text}」でした。${st.lost.text === GUESS[2] ? "学習した「農家」にも戻らず、聞いていないことになりました。" : ""}` : "話を足して、確かめてください。1文足すたびに、豆LLMは同じ質問に最初から答え直します。"; };

          const paint = (slide) => {
            let from = 0, n = fixed + st.said.reduce((t, i) => t + size[i], 0);
            while (n > st.win) n -= size[st.said[from++]];
            const inside = st.said.slice(from), a = answer(inside), kept = inside.includes(0), good = a.text === "漁師です。", was = lines().map((e) => e.getBoundingClientRect().top);
            const turn = (off) => (i) => ({ who: "me", text: TALK[i], note: size[i] + "片", off });
            out.update(st.said.slice(0, from).map(turn(true)));
            inn.update(inside.map(turn(false)));
            lines().forEach((e, k) => { e.style.setProperty("--n", size[st.said[k]]); e.classList.toggle("l-window-key", st.said[k] === 0); });
            pane.style.setProperty("--win", st.win);
            blank.style.height = `calc(var(--k) * ${st.win - n})`;
            blank.textContent = st.win - n >= 5 ? `空き ${st.win - n}片` : "";
            put(used, h("b", "窓の中"), ` 今回渡すのは${n}片`);
            put(gone, h("b", "窓の外"), from ? ` ${from}文は渡されない` : "");
            none.hidden = !!from; away.classList.toggle("none", !from);
            if (slide && !M.calm()) lines().forEach((e, k) => { const dy = k < was.length ? was[k] - e.getBoundingClientRect().top : 30; if (dy) e.animate([{ transform: `translateY(${dy}px)`, ...(k < was.length ? {} : { opacity: 0 }) }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2, .7, .2, 1)" }); });
            reply.update([{ who: "it", name: "豆LLMの答え", text: a.text, note: "確率 " + fmt.pct(a.p) }]);

            if (!kept && !good && !st.lost) { st.lost = { at: st.said.length, win: st.win, text: a.text }; ctx.done("spill"); }
            if (st.lost && good && st.win > st.lost.win && !from) ctx.done("widen");
            if (st.lost && good && from && kept) ctx.done("again");
            say.textContent = !kept ? `漁師の話は窓の外です。渡したのは、後ろの${inside.length}文だけです。`
              : !good ? "太郎の話は窓の中にありますが、豆LLMは読み落としました。"
              : from ? "もう一度話した分が、窓の中にあります。"
              : last() ? `${st.said.length}文とも、${st.win}片の窓に入っています。窓を小さくすると、どうなるでしょう。`
              : st.said.length === 1 ? "いま伝えた話を読んで、答えています。" : `${st.said.length}文とも、窓の中に入っています。`;
            more.disabled = last(); more.textContent = last() ? "話は、ここまでです" : "次の話をする";
            again.disabled = kept && good; // 話が窓にあって読めているあいだは、くり返す理由がない
            judge();
          };
          const last = () => Math.max(...st.said) === TALK.length - 1;
          const more = ui.button("次の話をする", () => { st.said.push(Math.max(...st.said) + 1); paint(true); });
          const again = ui.button("太郎の仕事をもう一度話す", () => { st.said.push(0); paint(true); }, { kind: "sub" });
          const win = ui.seg({ label: "窓の大きさ", options: [48, 64, 96].map((v) => ({ v, t: v + "片" })), value: st.win, onChange: (v) => { st.win = v; paint(); } });

          root.append(
            h("div.l-window-wrap", ui.guess({ q: "話を足して、最初の話が窓の外へ出たら、豆LLMは何と答えるでしょう。", options: GUESS, reveal: (i) => { st.guess = i; judge(); return late; } })),
            h("div.l-window-wrap", h("div.l-window-two",
              h("div.l-window-side", win.el, more, again, h("div.l-window-answer", reply.el, say)),
              h("div.l-window-log", h("p.l-window-cap", gone), away, pane, h("p.l-window-cap", used)))),
            ui.note("行の高さは、片の数に合わせてあります。豆LLMの本来の窓は128片ですが、こぼれるところを見るために縮めています。伝えた話は、豆LLMが練習した「資料」の形で渡しています。"));
          paint();
        },
        point: `<p>窓の外へ出た話は、モデルに渡りません。<mark>モデルにとっては、最初から聞いていない話と同じです</mark>。だから「忘れました」とも言えません。</p>
<p>大きなモデルでも、渡されていない話を知らない点は同じです。どう答えるかはモデルによって違い、もっともらしく補ってしまうこともあります（[[no:halluc]]）。大事な条件がこぼれたら、もう一度伝えます。</p>`,
        more: { title: "前の会話を覚えているアプリは、何をしているのか", html: `<p>新しい会話でも、前に話したことを踏まえて答えるアプリがあります。たとえばClaudeには、過去の会話を探す機能と、話題ごとに記録を残す機能があります（2026年12月時点。使えるかどうかは、契約の種類で違います）。</p>
<p>覚えているのは、モデルの重みではなくアプリです。保存しておいた文章を、必要なときに新しい会話へ持ち込みます。どちらの機能も、設定で止められます。</p>` },
      },
      {
        id: "cost",
        title: "会話が長いほど、1回が高くなる",
        labTitle: "会話の料金を積み上げる",
        text: `<p>毎回丸ごと渡し直すなら、渡す量は回を追うごとに増えます。プログラムからモデルを使うと、渡した文章と、モデルが書いた文章の、片（トークン）の数に応じて料金がかかります。だから<mark>同じ長さの質問でも、会話の後ろへ行くほど高くなります</mark>。</p>
<p>抑える工夫は2つあります。[[promptcache|プロンプトキャッシュ]]は、前回と同じ書き出しの計算結果を使い回し、1片あたりの料金を下げます。[[compaction|履歴の圧縮]]は、それまでの会話を短い要約に置きかえ、片の数を減らします。</p>
<p>紙の上は、1回のやりとりで1,000片ずつ長くなる会話です。渡す分の料金だけを、棒で積み上げます。</p>`,
        tasks: [
          { id: "total", text: "10回分の合計を予想して、確かめる" },
          { id: "stamp", text: "キャッシュを使い、先頭に時刻を書くと割引が消えることを確かめる" },
          { id: "half", text: "渡す片の合計を、「そのまま」の半分以下にする" },
        ],
        lab(root, ctx) {
          const st = ctx.state;
          if (!st.open) st.n = 3; // 予想の前は、いつも3回から
          st.doc ??= 0; st.mode ??= "plain"; st.stamp ??= false;
          const area = h("div.l-window-area", { role: "img" }), axis = h("p.l-window-axis"), cols = h("div.l-window-cols"), grid = h("div"), keys = h("div.l-window-keys"), list = [];
          area.append(grid, axis, cols);
          const count = ui.stat("渡した片の合計", ""), cost = ui.stat("料金（通常の単価で何片分か）", ""), say = h("p", { "aria-live": "polite" });
          const NAMES = ["新しく渡した分", "渡し直した分", "要約を作る分"], tint = ["var(--c1)", "var(--c2)", "var(--c3)"];
          let now, base;
          const tip = (i, e) => { const r = now.rows[i]; if (!r) return; const b = e.currentTarget.getBoundingClientRect(); ui.tip.show(b.left + b.width / 2, b.top + 40, h("div.tip-x", `${i + 1}回目`), NAMES.map((t, k) => r.cost[k] > 0 && h("div.tip-row", h("i", { style: { background: tint[k] } }), h("b", fmt.int(r.cost[k])), " " + t))); };
          const col = (i) => list[i] ??= (() => {
            const was = h("i.l-window-was"), line = h("i.l-window-base"), seg = [2, 0, 1].map((k) => h("i", { style: { background: tint[k] } })), name = h("span", i + 1);
            const el = h("div.l-window-col", { onpointermove: (e) => tip(i, e), onpointerdown: (e) => tip(i, e), onpointerleave: ui.tip.hide }, was, seg, line, name);
            cols.append(el);
            return { el, was, line, seg, name };
          })();
          const draw = () => {
            now = bill(st); base = bill({ ...st, mode: "plain" });
            axis.textContent = st.mode === "cache" ? "1回分の料金（通常の単価で何片分か）" : "1回に渡す片の数";
            const slots = st.n > 10 ? 20 : 10, top = (st.doc + EACH * slots) * SAVE, raw = top / 4, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw), max = Math.max(top, step * 2), pc = (v) => (v / max) * 100 + "%";
            put(grid, Array.from({ length: Math.floor(max / step) }, (_, k) => h("div.l-window-y", { style: { bottom: pc(step * (k + 1)) } }, h("span", fmt.big(step * (k + 1))))));
            now.rows.forEach((r, i) => {
              const c = col(i);
              [2, 0, 1].forEach((k, j) => (c.seg[j].style.height = pc(r.cost[k])));
              c.el.style.setProperty("--was", pc(base.rows[i].fresh + base.rows[i].again));
            });
            cols.style.setProperty("--slots", slots);
            for (let i = 0; i < 20; i++) {
              const c = col(i), on = i < st.n;
              c.el.hidden = i >= slots; c.el.classList.toggle("yet", !on);
              if (!on) c.seg.forEach((e) => (e.style.height = 0));
              c.was.hidden = c.line.hidden = !on || st.mode === "plain";
              c.name.hidden = slots > 10 && (i + 1) % 5 !== 0 && i > 0;
            }
            put(keys, NAMES.map((t, k) => (k < 2 || st.mode === "sum") && h("span", h("i", { style: { background: tint[k] } }), t)), st.mode !== "plain" && h("span", h("i.l-window-mark"), "「そのまま」の場合"));
            const share = now.count / base.count, price = now.cost / base.count;
            count.set(fmt.int(now.count) + "片", st.mode === "plain" ? "" : share === 1 ? "「そのまま」と同じ" : `「そのまま」の${fmt.pct(share, 0)}`);
            cost.set(fmt.int(now.cost) + "片分", st.mode === "plain" ? "" : price === 1 ? "「そのまま」と同じ" : `「そのまま」の${fmt.pct(price, 0)}`);
            area.setAttribute("aria-label", `${st.n}回の会話で、渡した片は合計${fmt.int(now.count)}片。料金は通常の単価で${fmt.int(now.cost)}片分`);
            const end = now.rows[st.n - 1], big = end.fresh + end.again;
            say.textContent = st.mode === "plain" ? `${st.n}回目だけで${fmt.int(big)}片を渡しています。そのうち新しい分は${fmt.int(end.fresh)}片です。` + (st.doc && st.n > 1 ? `最初の資料は${st.n}回渡したので、資料だけで${fmt.int(st.doc * st.n)}片になりました。` : "")
              : st.mode === "sum" ? (st.n <= EVERY ? `要約は${EVERY}回ごとです。回数を増やすと効いてきます。` : `${EVERY}回ごとに、それまでの資料と会話を${fmt.int(SHORT)}片の要約に置きかえました。要約を作るときに一度全部を読ませるので、その分も足しています。`)
              : st.n === 1 ? "1回だけでは、使い回す相手がありません。保存の割増がかかるだけです。"
              : st.stamp ? "先頭の時刻が毎回変わるので、その後ろは同じ文章でも使い回せません。毎回すべてを保存し直し、何もしないより高くなりました。"
              : "渡す片の数は減っていません。渡し直した分の料金が0.05倍になったので、安くなりました。";
            rate.hidden = st.mode !== "cache"; stamp.el.hidden = st.mode !== "cache";
            if (st.mode === "cache" && st.stamp && st.n > 1) ctx.done("stamp");
            if (share <= 0.5) ctx.done("half");
          };
          const turns = ui.slider({ label: "やりとりの回数", min: 1, max: 20, step: 1, value: st.n, show: (v) => v + "回", onInput: (v) => { st.n = v; draw(); } });
          const doc = ui.slider({ label: "最初の資料", min: 0, max: 20000, step: 1000, value: st.doc, show: (v) => (v ? fmt.int(v) + "片" : "なし"), onInput: (v) => { st.doc = v; draw(); } });
          const mode = ui.seg({ label: "渡し方", options: [{ v: "plain", t: "そのまま" }, { v: "cache", t: "キャッシュ" }, { v: "sum", t: "要約する" }], value: st.mode, onChange: (v) => { st.mode = v; draw(); } });
          const stamp = ui.toggle({ label: "指示の先頭に、いまの時刻を書く", value: st.stamp, onChange: (v) => { st.stamp = v; draw(); } });
          const rate = ui.note("キャッシュに保存する分は通常の1.25倍、読み出す分は0.05倍で計算しています（2026年12月時点、Claude Sonnet 5.6の、5分間の保存）。短すぎる文章には効かない、などの条件は省いています。");
          const tools = h("div.l-window-tools", { hidden: !st.open, tabindex: "-1", role: "group", "aria-label": "条件を変える" }, h("div.l-window-knobs", turns.el, doc.el), ui.row(mode, stamp));
          const grow = async () => {
            while (st.n < 10) { await M.sleep(M.calm() ? 0 : 240); if (ctx.signal.aborted) return; st.n++; turns.set(st.n); draw(); }
            const had = guess.contains(document.activeElement);
            st.open = true; tools.hidden = cost.el.hidden = false; guess.remove(); // 予想の箱を片づけ、図のすぐ下につまみを出す
            say.textContent = `${picked === 2 ? "予想どおり、" : `予想は${SUMS[picked]}でしたが、`}合計は${fmt.int(now.count)}片です。新しく話したのは${fmt.int(EACH * st.n)}片だけで、残りは渡し直した分です。`;
            if (had) tools.focus({ preventScroll: true });
            ctx.done("total");
          };
          let picked;
          const SUMS = ["約1万片", "約2万片", "5万片以上"];
          const guess = ui.guess({ q: "いまは3回で合計6,000片です。このまま10回まで続けると、合計はどれくらいになるでしょう。", options: SUMS, reveal: (i) => { picked = i; grow(); return "1回ずつ積み上げています。"; } });
          cost.el.hidden = !st.open;
          root.append(h("div.l-window-chart", area, keys), tools, h("div.stats", count.el, cost.el), say, st.open ? "" : guess, rate);
          draw();
        },
        point: `<p>10回続けると、渡した片は10回分ではなく55回分になりました。20回なら210回分です。回数を2倍にすると、合計はおよそ4倍になります。</p>
<p><mark>キャッシュで下がるのは1片あたりの料金で、渡す片の数は減りません</mark>。使い回せるのは、先頭から同じ文章が続くところまでです。変わらない指示や資料を先に、変わる質問を最後に置きます。</p>`,
        more: { title: "長い依頼には、割増がかかることもある", html: `<p>1片あたりの料金は、長さによっても変わります。OpenAIのGPT-6.3 Astraは、入力が27万2千トークンを超えると、依頼の全体が長文用の料金になります。入力は2倍、出力は1.5倍です。Claude Haiku 5.5も、10万トークンを超えた依頼は単価が5倍になります（どちらも2026年12月時点）。</p>
<p>キャッシュの割引も、会社やモデルで違います。Claudeの読み出しは通常の0.025〜0.1倍、Gemini 4は条件を満たすと自動で95%引きです（同じ時点）。使う前に、公式の料金表で確かめてください。</p>
<p>月ぎめの契約でClaudeを使うときも、会話の長さは、使った量に影響します。上限が近づいたら新しい会話を始めるよう、公式の説明は勧めています（同じ時点）。</p>` },
      },
      {
        id: "miss",
        title: "窓に入っていても、読み落とす",
        labTitle: "どの文が読まれているか",
        text: `<p>窓を大きくすれば、もう安心でしょうか。こんどは豆LLMの窓を、本来の128片まで広げて使います。紙の上の12文は、全部が窓の中に入っています。</p>
<p>ところが、文を押してそのことを聞くと、豆LLMが<mark>書いてあるのに「資料にはありません。」と答える</mark>ことがあります。窓の外へ出た話と、同じ答え方です。答えだけを見ても、渡していないのか、読み落としたのかは区別できません。</p>
<p>豆LLMが練習で読んだ資料は、長くても5文でした。12文は、慣れない長さです。どの位置の文なら、確かに読めるのでしょうか。</p>`,
        tasks: [
          { id: "miss", text: "文を押して、書いてあるのに「ない」と言われる文を見つける" },
          { id: "where", text: "確かに読める位置を予想し、30組の資料で確かめる" },
          { id: "all", text: "文の数を減らして、どの位置も100%にする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state, sets = papers(tok);
          st.n ??= 12; st.runs ??= {};
          let ask, rows = [], ctl;
          const qa = h("div.l-window-qa", { "aria-live": "polite" }), list = h("div.l-window-lines"), meter = ui.meter(), say = h("p", { "aria-live": "polite", tabindex: "-1" });
          const press = (i) => {
            const f = sets[0][i], a = ask(f, true);
            rows.forEach((r, k) => r.classList.toggle("now", k === i));
            rows[i].classList.add(a.ok ? "hit" : "lost");
            put(rows[i].lastChild, a.ok ? M.mark(true, 27) : h("span.l-window-lost", "ない"));
            rows[i].setAttribute("aria-label", `${i + 1} ${f.text} ${a.ok ? "正しく答えた" : "「ない」と答えた"}`);
            put(qa, h("p", M.village.question(f.who, f.attr)), h("p", h("b", a.said), h("span", "確率 " + fmt.pct(a.p, 0))));
            if (!a.ok) ctx.done("miss");
          };
          const show = () => {
            const facts = sets[0].slice(0, st.n);
            ask = reader(model, tok, facts);
            rows = facts.map((f, i) => h("button.l-window-line", { type: "button", onclick: () => press(i) }, h("b", i + 1), h("span", f.text), h("span")));
            put(list, rows);
            put(qa, h("p", "文を押すと、そのことを豆LLMに聞きます。"));
            every.textContent = `${st.n}文すべてを聞く`;
          };
          const every = ui.button("", async () => { const n = st.n; for (let i = 0; i < n; i++) { press(i); await M.sleep(M.calm() ? 0 : 70); if (ctx.signal.aborted || st.n !== n) return; } const lost = rows.filter((r) => r.classList.contains("lost")).length; put(qa, h("p", lost ? `${n}文のうち${lost}文が、「ない」ことにされました。` : `${n}文とも、正しく答えました。`)); }, { kind: "sub" });
          const chart = ui.chart({ height: 236, title: "どの位置の文なら読めるか", alt: "文の位置ごとの、正しく答えた割合", table: true, x: { min: 1, max: 12, ticks: [1, 4, 8, 12], label: "何番目の文か", name: "文の位置", show: (v) => fmt.int(v) }, y: { min: 0, max: 1, ticks: [0, 0.5, 1], show: (v) => fmt.pct(v, 0), label: "正しく答えた割合" } });
          const tail = ui.note(`文の数を変えると、同じ${SETS}組の後ろを削って測り直します。`), plot = h("div.stack", chart.el, say, tail);
          tail.hidden = !st.open;
          const COLORS = { 12: "c1", 8: "c2", 5: "c3" };
          const draw = (extra) => { const all = { ...st.runs, ...extra }; chart.update({ series: [12, 8, 5].filter((n) => all[n]).map((n) => ({ name: n + "文", color: COLORS[n], pts: all[n].map((v, i) => [i + 1, v]) })) }); };
          const rates = (n, out) => { const k = Math.floor(out.length / n); return Array.from({ length: n }, (_, i) => { let t = 0; for (let s = 0; s < k; s++) t += out[s * n + i]; return k ? t / k : 0; }); };
          const tell = (n, lead = "") => {
            const r = st.runs[n], total = r.reduce((a, b) => a + b, 0) / n;
            say.textContent = lead + (r.every((v) => v === 1) ? `${n}文なら、どの位置の文も${SETS}組すべてで読めました。練習した長さに収まっているからです。`
              : total > 0.9 ? `${n}文にすると、全体の${fmt.pct(total, 0)}に正しく答えました。まだ、読み落とす位置が残っています。`
              : `最後の文が読めたのは${r[n - 1] === 1 ? SETS + "組すべて" : `${SETS}組中${Math.round(r[n - 1] * SETS)}組`}、1番目の文が読めたのは${Math.round(r[0] * SETS)}組でした。`);
          };
          /** 30組の資料で、すべての位置について1問ずつ聞く */
          const measure = async (n, lead) => {
            ctl?.abort(); ctl = new AbortController();
            const signal = ctl.signal;
            meter.set(1);
            ctx.signal.addEventListener("abort", () => ctl.abort(), { once: true });
            if (!st.runs[n]) {
              say.textContent = "";
              let one, seen = 0;
              const jobs = sets.flatMap((facts) => facts.slice(0, n).map((f, i) => [facts, f, i]));
              const out = await M.slowly(jobs, ([facts, f, i]) => { if (!i) one = reader(model, tok, facts.slice(0, n)); return one(f).ok ? 1 : 0; }, { signal, onStep: (r, sofar) => { const k = Math.floor(sofar.length / n); meter.set(r, `${k} / ${SETS}組`); if (k > seen) { seen = k; draw({ [n]: rates(n, sofar) }); } } });
              if (!out) return false;
              st.runs[n] = rates(n, out);
            }
            draw(); tell(n, lead?.());
            if (st.runs[n].every((v) => v === 1)) ctx.done("all");
            return true;
          };
          const size = ui.seg({ label: "文の数", options: [12, 8, 5].map((v) => ({ v, t: v + "文" })), value: st.n, onChange: (v) => { st.n = v; show(); if (st.open) measure(v); } });
          const PLACE = ["最初のほう", "真ん中あたり", "最後のほう"];
          const guess = ui.guess({ q: "12文のうち、いちばん確かに読めるのは、どのあたりでしょう。", options: PLACE, onPick: async (i) => {
            const had = guess.contains(document.activeElement);
            guess.replaceWith(meter.el, plot); // 予想の箱があった所に、測った結果を出す
            if (had) say.focus({ preventScroll: true });
            if (st.n !== 12) { st.n = 12; size.set(12); show(); }
            size.el.inert = true;
            const ok = await measure(12, () => {
              const r = st.runs[12], best = PLACE[Math.floor(r.indexOf(Math.max(...r)) / 4)];
              return best === PLACE[i] ? `予想どおり、確かだったのは「${best}」です。` : `予想は「${PLACE[i]}」でしたが、確かだったのは「${best}」です。`;
            });
            size.el.inert = false;
            if (!ok) return;
            st.open = true; tail.hidden = false;
            ctx.done("where");
          } });
          root.append(h("div.l-window-wrap", h("div.l-window-ask3", size.el, qa, list, every, h("div.stack", st.open ? [meter.el, plot] : guess))));
          show();
          if (st.open) measure(st.n);
        },
        point: `<p>窓の大きさは、読める長さの上限です。その長さまで確かに使える、という約束ではありません。<mark>長い文章を丸ごと渡すより、必要な部分に絞って渡すほうが確かなことがあります</mark>。</p>
<p>検索用データベースの会社Chromaは、2025年に18のモデルを調べました。会話の記録から答える課題では、約11万3千トークンの全文より、関係する約300トークンだけを渡したほうが、成績が高くなりました。</p>`,
        more: { title: "「真ん中は読まれない」と言い切れるか", html: `<p>2023年の研究は、GPT-3.5-Turboに20件の文書を渡し、答えの書かれた文書の位置を変えました。</p>
<table><thead><tr><th>答えの書かれた文書</th><th>正答率</th></tr></thead><tbody><tr><th>最初</th><td>75.8%</td></tr><tr><th>10番目</th><td>53.8%</td></tr><tr><th>最後</th><td>63.2%</td></tr><tr><th>文書を1件も渡さない</th><td>56.1%</td></tr></tbody></table>
<p>答えが真ん中にあると、何も渡さないときより低くなりました。[[middle|真ん中の見落とし]]と呼ばれます。最後のほうだけが読めた豆LLMとは、落ち込む場所が違います。同じ研究では、重み70億個のモデルは、豆LLMのように最後のほうへ偏っていました。</p>
<p>新しいモデルでは、事情が変わっています。2026年の小さな調査では、3つのモデルが、100万トークンの中から事実を1つ探す課題で満点でした。一方、情報を順にたどる課題では、長くすると成績が落ちるモデルがありました。</p>` },
      },
      {
        id: "keep",
        title: "何を残すかを決める",
        labTitle: "40片だけ持っていく",
        text: `<p>長い会話を軽くするには、要約して新しい会話へ移る方法があります。会話が窓の上限に近づくと、自動で要約するアプリもあります。</p>
<p><mark>要約は、残すものを選び、ほかを捨てる作業です</mark>。紙の上には、豆の村の3人について話した12文、92片があります。このうち、次の会話へ持っていけるのは40片までです。</p>
<p>残す文を選ぶと、豆LLMはその文だけを読んで、3つの質問に答えます。1回目は、何を聞かれるかを知らないまま選びます。2回目は、次の会話の使い道を聞いてから選びます。</p>`,
        tasks: [
          { id: "blind", text: "何を聞かれるか知らないまま、残す文を選んで答えさせる" },
          { id: "aim", text: "使い道を聞いてから選び直し、3問とも正解にする" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, st = ctx.state, facts = PAST.map((a) => fact(...a)), size = facts.map((f) => tok.encode(f.text).length);
          st.round ??= 1; st.keep ??= [];
          st.draw ??= facts.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1]); // 1回目の質問は、選ぶ前にくじで決めておく
          const total = () => st.keep.reduce((t, i) => t + size[i], 0);
          const aim = h("p.l-window-aim", { tabindex: "-1" }), num = h("b"), bar = h("i"), say = h("p.l-window-say", { "aria-live": "polite" }), result = h("div.stack", { tabindex: "-1" });
          const rows = facts.map((f, i) => h("button.l-window-line", { type: "button", "aria-pressed": "false", onclick: () => toggle(i) }, h("span", f.text), h("b", size[i] + "片")));
          const toggle = (i) => {
            const has = st.keep.includes(i), room = LIMIT - total();
            if (!has && size[i] > room) { say.textContent = `空きは${room}片なので、${size[i]}片のこの文は入りません。ほかの文を外してください。`; return; }
            st.keep = has ? st.keep.filter((k) => k !== i) : [...st.keep, i].sort((a, b) => a - b);
            say.textContent = ""; put(result); paint();
          };
          const paint = () => {
            rows.forEach((r, i) => { r.setAttribute("aria-pressed", st.keep.includes(i)); r.disabled = !!st.asked; });
            num.textContent = `${total()} / ${LIMIT}片`; bar.style.width = (total() / LIMIT) * 100 + "%";
            put(aim, h("span.guess-tag", st.round === 1 ? "1回目" : "2回目"), st.round === 1 ? "次の会話で何を聞かれるかは、まだ分かりません。大事だと思う文を選んでください。" : "次の会話では、健太の家へ手みやげを持って行く相談をします。それに合う文を選んでください。");
            go.disabled = !st.keep.length || !!st.asked; go.hidden = !!st.asked;
          };
          const turn2 = () => { st.round = 2; st.keep = []; st.asked = false; say.textContent = ""; put(result); paint(); aim.focus({ preventScroll: true }); aim.scrollIntoView({ block: "nearest", behavior: M.calm() ? "auto" : "smooth" }); };
          const reveal = () => {
            const quest = st.round === 1 ? st.draw : AIM, one = reader(model, tok, st.keep.map((i) => facts[i])), got = quest.map((i) => ({ i, ...one(facts[i], true) })), right = got.filter((g) => g.ok).length, miss = got.filter((g) => !g.ok && !st.keep.includes(g.i));
            const list = h("ol.l-window-result", got.map((g) => h("li", h("span", M.village.question(facts[g.i].who, facts[g.i].attr)), h("b", g.said), M.mark(g.ok, 32), h("span.sr", g.ok ? "正解" : "不正解"))));
            const text = right === 3 ? (st.round === 1 ? "3問とも、残した文に入っていました。質問はくじで決めたので、次も当たるとは限りません。" : `3問とも答えられました。使ったのは${total()}片です。使い道が分かると、40片でも足りました。`)
              : !right ? "3問とも答えられませんでした。どれも、捨てた文に書いてあったことです。" : `正解は3問中${right}問です。` + (miss.length ? `${miss.map((g) => `「${facts[g.i].text}」`).join("と")}を捨てたので、答えられませんでした。` : "");
            put(result, h("div.l-window-wrap", h("p.note", "豆LLMの答え"), list), h("p", text), st.round === 1 && h("div", ui.button("使い道を聞いて、選び直す", turn2)));
            if (st.round === 1) ctx.done("blind"); else if (right === 3) ctx.done("aim");
          };
          const go = ui.button("この文だけを渡して聞く", () => { if (st.round === 1) st.asked = true; say.textContent = ""; paint(); reveal(); if (go.hidden) result.focus({ preventScroll: true }); });
          root.append(aim, h("div.l-window-wrap", h("div.l-window-lines.pair", rows)), h("div.l-window-send", h("div.l-window-gauge", h("p", h("span", "次の会話へ持っていく分"), num), h("div", bar)), go), say, result);
          paint();
          if (st.asked) reveal();
        },
        point: `<p>使い道を知らないと、何を残せばよいかは決められません。要約を頼むときは、<mark>次に何をするのかを伝え、落としては困る数字や決まりを名指しします</mark>。</p>
<p>話題が変わったら、新しい会話を始めます。同じ仕事が長く続くなら、要約して移ります。短い会話の続きなら、そのままでかまいません。</p>`,
        more: { title: "窓の大きさは、会社によって数え方が違う", html: `<p>2026年12月時点の例です。数か月で変わるので、使う前に公式の文書を見てください。</p>
<table><thead><tr><th>モデル</th><th>窓</th><th>数え方</th></tr></thead><tbody><tr><th>Claude Sonnet 5.6</th><td class="l-window-size">100万</td><td>入力と出力の合計。出力は最大12万8千</td></tr><tr><th>GPT-6.3 Astra</th><td class="l-window-size">105万</td><td>入力に使えるのは92万2千まで</td></tr><tr><th>Gemini 4</th><td class="l-window-size">約105万</td><td>入力、内部の思考、出力で分け合う</td></tr><tr><th>Claude Haiku 4.5</th><td class="l-window-size">20万</td><td>入力と出力の合計</td></tr></tbody></table>
<p>単位はトークンです。プログラムからClaudeを使うときは、履歴の圧縮を任せることもできます（同じ時点で、試験中の機能）。はじめの設定では、入力が15万トークンに達すると要約が始まります。</p>` },
      },
    ],

    quiz: [
      { id: "doc", type: "number", q: "会話の最初に、20,000片の資料を貼りました。そのまま10回やりとりすると、資料の分だけで、合計何片を渡すことになりますか。", answer: 200000, tol: 0.05, unit: "片", why: "毎回丸ごと渡し直すので、20,000片×10回です。キャッシュを使うと料金は下がりますが、渡す片の数は変わりません。" },
      { id: "yesterday", q: "同僚が「昨日教えた部署の決まりを、今日の新しい会話では知らないと言われた」と困っています。どう説明しますか。", options: [
        { t: "今日の会話には、昨日の話が渡されていない。決まりをもう一度渡せばよい", ok: true, why: "モデルが読むのは、今回渡された文章だけです。" },
        { t: "昨日教えた分は、モデルの重みに入っている。聞き方を変えれば出てくる", why: "使っているあいだ、重みは変わりません。渡していない話は、聞き方を変えても出てきません。" },
        { t: "窓が小さいのが原因。窓の大きなモデルに替えれば、昨日の話も入る", why: "窓は、1回に渡せる長さの上限です。大きくしても、渡していない会話は入りません。" },
        { t: "昨日の会話が長すぎた。短くまとめて話していれば、今日も覚えていた", why: "前の会話を持ち込む機能がなければ、短い会話でも次の会話には渡りません。" },
      ] },
      { id: "move", type: "sort", q: "会話をどうするのがよいか、場面ごとに選んでください。", bins: ["そのまま続ける", "要約して移る", "新しく始める"], items: [
        { t: "3回やりとりした文案の、語尾だけをもう一度直したい", bin: 0, why: "会話は短く、直したい文案もその中にあります。" },
        { t: "1日がかりの設計の相談で、伝え直した条件が、また守られなくなった", bin: 1, why: "決まったことを要約に残せば、条件が窓の中に戻り、1回の料金も下がります。" },
        { t: "長い報告書づくりが終わり、関係のないお礼状を頼みたい", bin: 2, why: "前の話は要りません。残しておくと、毎回の料金がかさみます。" },
        { t: "調べものの途中で会話が長くなり、窓の上限が近いと表示された", bin: 1, why: "続きに要ることを伝えて要約させ、新しい会話へ移ります。" },
      ] },
      { id: "true", type: "multi", q: "正しい説明はどれですか。", options: [
        { t: "指示の先頭に毎回変わる時刻を書くと、プロンプトキャッシュが効かなくなる", ok: true, why: "使い回せるのは、先頭から同じ文章が続くところまでです。" },
        { t: "プロンプトキャッシュを使うと、渡したと数えられる片の数が減る", why: "下がるのは1片あたりの料金です。片の数を減らすのは要約です。" },
        { t: "要約だけを持って移ると、要約に書かなかった話は次の会話に渡らない", ok: true, why: "捨てた文のことを聞くと、豆LLMは「資料にはありません。」と答えました。" },
        { t: "窓に収まる長さでも、書いた位置によって読み落とすことがある", ok: true, why: "豆LLMは、12文では最後のほうしか確かに読めませんでした。大きなモデルでも、位置や長さで成績が変わるという報告があります。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIと長く話していると、前に言ったことを忘れるし、料金も上がるのはなぜ？」と聞かれました。2〜3文で説明してください。",
      points: ["アプリが毎回、それまでの会話を丸ごと渡し直している", "窓に入りきらず渡らなかった話は、モデルにはなかったことになる", "渡した片の数に料金がかかるので、会話が長いほど1回が高くなる"],
      model: "モデルは前のやりとりを覚えておらず、アプリが毎回、それまでの会話を丸ごと渡し直しています。会話が窓の大きさを超えると、入りきらない部分は渡らないので、モデルにはなかったことになります。料金は渡した片の数にかかるため、会話が長くなるほど、同じ質問でも1回が高くなります。",
    },

    sources: [
      { t: "Anthropic, Context windows（会話の積み上がり方、窓があふれたときの扱い）", u: "https://platform.claude.com/docs/en/build-with-claude/context-windows" },
      { t: "Anthropic, 過去の会話の検索と記憶の機能（公式の使い方の説明）", u: "https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context" },
      { t: "Anthropic, 使用量と長さの上限の仕組み（公式の使い方の説明）", u: "https://support.claude.com/en/articles/11647753-how-do-usage-and-length-limits-work" },
      { t: "OpenAI, Conversation state（会話を続けると、前の入力もすべて数えられる）", u: "https://developers.openai.com/api/docs/guides/conversation-state" },
      { t: "Anthropic, 料金表（キャッシュの保存と読み出しの倍率）", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
      { t: "Google, Context caching（先頭からの一致と割引）", u: "https://aistudio.google.com/docs/caching" },
      { t: "Anthropic, モデルの一覧（窓の大きさと、出力の上限）", u: "https://platform.claude.com/docs/en/models/overview" },
      { t: "OpenAI, GPT-6.3 Astra の仕様（窓の大きさと、長文用の料金）", u: "https://developers.openai.com/api/docs/models/gpt-6.3-astra" },
      { t: "Google, Long context（Gemini 4の窓の数え方）", u: "https://aistudio.google.com/docs/long-context" },
      { t: "Liu ほか（2024）, Lost in the Middle（答えの位置と正答率）", u: "https://aclanthology.org/2024.tacl-1.9/" },
      { t: "Chroma（2025）, Context Rot（18のモデルで長さの影響を調べた報告）", u: "https://www.trychroma.com/research/context-rot" },
      { t: "Chow（2026）, Retrieval and Multi-Hop Reasoning in 1M-Token Context Windows（100万トークンでの小規模な調査）", u: "https://arxiv.org/abs/2605.02173" },
      { t: "Anthropic（2025）, Effective context engineering for AI agents（要約して移る方法と注意）", u: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents" },
      { t: "Anthropic, Compaction の始まる長さ（15万トークンの既定値）", u: "https://platform.claude.com/docs/en/build-with-claude/compaction-threshold" },
    ],
  });
})((globalThis.Mame ??= {}));
