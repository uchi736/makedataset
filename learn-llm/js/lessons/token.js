/* token: 文章を切り分ける */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;
  const size = (t) => Array.from(t).length;

  M.css("token", `
.l-token-ids { padding: 8px 10px; background: var(--wash); border-radius: 3px; font: 400 clamp(18px, 2.2vw, 21px)/1.5 var(--mono); display: flex; flex-wrap: wrap; gap: 4px; min-height: 2.6em; }
.l-token-ids span { padding: .1em .4em; border-radius: 3px; }
.l-token-ids .on { background: var(--ai); color: var(--on-ai); }
.l-token-say:empty { position: absolute; }
.l-token-work { container-type: inline-size; }
.l-token-own { scroll-margin: 90px 0 80px; }
.l-token-grid { display: grid; gap: 20px 28px; grid-template-columns: minmax(0, 1fr); align-items: start; }
@container (min-width: 580px) {
  .l-token-grid { grid-template-columns: minmax(0, 338px) minmax(0, 1fr); }
  .l-token-ctrl { grid-row: 2; grid-column: 1 / -1; }
  .l-token-side { min-height: 280px; }
}
.l-token-side .guess .row { gap: 8px; }
.l-token-side .bars { grid-template-columns: minmax(4.4em, max-content) minmax(30px, 1fr) max-content; }
.l-token-bpe { display: grid; gap: 4px; grid-template-columns: minmax(0, 1fr); }
.l-token-bpe .chips { gap: 3px 2px; }
.l-token-bpe .chip { min-width: 22px; min-height: 30px; padding: 0 2px; font-size: 16px; transition: background .2s, border-color .2s; }
.l-token-bpe .chip.pair { background: var(--ai); border-color: var(--ai); color: var(--on-ai); }
.l-token-bpe .chip.new { background: var(--ai-wash); border-color: var(--ai); }
.l-token-cut { position: relative; }
.l-token-cut i { position: absolute; top: -2px; bottom: -2px; width: 5px; margin-left: -2.5px; background: var(--panel); border: solid var(--edge); border-width: 0 1px; transform: skewX(-7deg); }
.l-token-big .chip { min-width: 76px; min-height: 76px; font-size: 42px; line-height: 1.3; }
.l-token-big .l-token-cut i { width: 9px; margin-left: -4.5px; }
.l-token-one { display: grid; gap: 14px 20px; grid-template-columns: auto minmax(0, 1fr); align-items: start; }
.chip.l-token-card { min-width: 48px; min-height: 54px; font: 400 19px/1.3 var(--mono); }
.chip.l-token-card .chip-text { font-family: var(--text); }
.chip.l-token-card.open { border-color: var(--line); background: var(--wash); }
.chip.l-token-card.found { border-color: var(--shu); background: var(--shu-wash); }
.l-token-ask { gap: 8px; }
.l-token-hit { display: inline-block; width: 1.4em; line-height: 1.4; text-align: center; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--shu); font-weight: 400; }
`);

  /* 紙は画面に貼り付くので、貼り付かない位置で測り、el が画面の上から y の所に来るまでページを戻す */
  const back = (el, y, behavior) => {
    const paper = el.closest(".paper");
    if (!paper) return;
    paper.style.position = "static";
    const d = el.getBoundingClientRect().top - y;
    paper.style.position = "";
    if (d < 0) scrollBy({ top: d, behavior });
  };
  /* 中身が増えて紙がのびると、いま見ている所が上へ逃げる。el を画面の同じ所に置いたまま、change をする */
  const still = (el, change) => {
    const paper = el.closest(".paper"), top = () => el.getBoundingClientRect().top, was = top();
    change();
    if (!paper) return;
    paper.style.setProperty("--paper-h", paper.offsetHeight + "px");
    if (top() < was - 1) back(el, was, "instant");
  };

  /* 実物の切り分け結果。[文字, 片の数] の並びで、2以上なら1文字の途中で切れていることを割れ目で見せる */
  const pieces = (list, label) => h("div.chips", { role: "img", "aria-label": `${label}: ` + list.map(([t, k]) => t + (k > 1 ? `（${k}片に割れる）` : "")).join(" / ") }, list.map(([t, k]) =>
    h("span.chip", { class: k > 1 ? "l-token-cut" : null }, h("span.chip-text", t.replace(/ /g, "␣").replace(/\n/g, "↵")), Array.from({ length: k - 1 }, (_, i) => h("i", { style: { left: ((i + 1) / k) * 100 + "%" } })))));
  const total = (list) => list.reduce((n, [, k]) => n + k, 0);
  /* 「来|週|窓=2」の形で書き留めた結果を読む。=2 は、2片に割れるかたまり */
  const read = (s) => s.split("|").map((x) => { const [t, k] = x.split("="); return [t, +k || 1]; });

  /* OpenAI の o200k_base (GPT-4o などの切り分け方) で、公開されている語彙を使って切った結果 */
  const PAIRS = [
    { name: "報告", ja: read("昨日|の|売|り|上|げ|は|、|前|の|年|の|同|じ|日|より|12|%|増|え|ました|。"), en: read("Yesterday|'s| sales| were| up| |12|%| from| the| same| day| last| year|.") },
    { name: "契約", ja: read("この|契|約|は|、|ど|ちら|か|が|申し|出|な|け|れば|1|年|ご|と|に|更新|され|ます|。"), en: read("This| contract| renew|s| every| year| unless| either| party| gives| notice|.") },
    { name: "お礼", ja: read("ご|連|絡|ありがとうございます|。"), en: read("Thank| you| for| contacting| us|.") },
    { name: "おわび", ja: read("ご|不|便|を|お|か|け|して|申し|訳|ござ|い|ません|。"), en: read("We| apologize| for| the| inconvenience|.") },
  ];
  const CHARS = { 猫: [1], 鯖: [3], 鬱: [2], 龍: [1, "画数が多くても、割れるとは限りません。"], 竜: [2, "「龍」より画数が少ないのに、割れました。画数は関係ありません。"], 崎: [1], 﨑: [3, "名字で見かける形の字です。"] };

  /* 実物の切り分け器。押したときだけ、配布サイトから読み込む */
  const REAL = { src: "https://cdn.jsdelivr.net/npm/gpt-tokenizer@3.4.0/dist/o200k_base.js", integrity: "sha384-kPVM5IN7XtsV/Spb9wYc3EV2xPinNmxsQhy0WYr0XjEU8aazhTc3vdcq0tk+kxBU", crossorigin: "anonymous" };
  let job, real;
  const loadReal = () => (job ??= new Promise((ok, ng) => {
    document.head.append(h("script", { ...REAL, onload: () => ok(globalThis.GPTTokenizer_o200k_base), onerror: () => ng(new Error("切り分け器を読み込めませんでした")) }));
  }).then((g) => {
    const bytes = g.bytePairEncodingCoreProcessor.bytePairRankDecoder, enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
    const cut = (text) => {
      const out = [];
      let buf = [], k = 0;
      for (const id of g.encode(text, { disallowedSpecial: new Set() })) {
        const b = bytes[id];
        buf.push(...(typeof b === "string" ? enc.encode(b) : b)); k++;
        try { out.push([dec.decode(Uint8Array.from(buf)), k]); buf = []; k = 0; } catch { /* 文字の途中。次の一片とつなげてから読む */ }
      }
      return out;
    };
    cut("準備");
    return (real = cut);
  }).catch((e) => { job = null; throw e; }));

  M.lesson("token", {
    goals: ["モデルが文章を番号の列として受け取ることを説明できる", "よく出る並びをまとめて、一片の一覧を作ってみる", "一片の数と費用の関係、数える仕事の任せ方を判断できる"],

    steps: [
      {
        id: "ids",
        title: "モデルが受け取るのは、番号の列",
        labTitle: "文を番号に直す",
        text: `<p>モデルは、文章をそのままの形では受け取りません。まず[[tokenizer|トークナイザー]]という仕組みが、文章を一片ずつに切り分けます。次に、それぞれの一片を番号に置きかえます。</p>
<p>番号は、使える一片をすべて並べた一覧（[[vocab|語彙]]）の中の場所です。<mark>モデルに渡るのは、この番号の列だけです</mark>。[[no:next]]で見た「次の一片を当てる」計算も、番号の列から始まっていました。</p>
<p>文を打って、どこで切れるかを見てください。豆LLMの一覧は448種類と小さいので、知らない字もたくさんあります。</p>`,
        tasks: [
          { id: "type", text: "自分で文を打って、どこで切れるかを見る" },
          { id: "long", text: "3文字以上で1片になっている札を見つけて、押す" },
          { id: "unk", text: "豆LLMの一覧にない字を見つける" },
        ],
        async lab(root, ctx) {
          const tok = ctx.tok, vocab = tok.vocab, no = (t) => tok.id.get(t) ?? tok.unk;
          const row = h("div"), place = h("div.group"), ids = h("div.l-token-ids"), say = h("p.l-token-say", { "aria-live": "polite" }), stats = [ui.stat("文字の数", ""), ui.stat("一片の数", "")];
          let list = [], timer;
          const pick = (i, byHand) => {
            const t = list[i], id = no(t), lo = Math.max(0, Math.min(vocab.length - 5, id - 2)), known = tok.id.has(t);
            [...row.firstChild.children].forEach((b, k) => { b.classList.toggle("active", k === i); b.setAttribute("aria-pressed", k === i); ids.children[k].classList.toggle("on", k === i); });
            put(place, h("p.note", known ? `「${t}」は、${vocab.length}種類の一覧の${id}番です。前後にはこう並んでいます。` : `「${t}」は一覧にないので、${id}番の〔未知〕に置きかわります。`), ui.chips(vocab.slice(lo, lo + 5), { active: id - lo, sub: (k) => lo + k }));
            if (byHand && known && size(t) >= 3) ctx.done("long");
          };
          const show = (text) => {
            list = tok.split(text);
            const lost = [...new Set(list.filter((t) => !tok.id.has(t)))], best = list.reduce((a, t) => (tok.id.has(t) && size(t) > size(a) ? t : a), "");
            put(row, list.length ? ui.chips(list, { sub: (i) => no(list[i]), onPick: (i) => pick(i, true), label: "切り分けた一片" }) : h("p.note", "文を打つと、ここに切り分けた札が並びます。"));
            list.forEach((t, i) => !tok.id.has(t) && row.firstChild.children[i].classList.add("mark"));
            put(ids, list.map((t) => h("span", no(t))));
            stats[0].set(size(text) + "文字"); stats[1].set(list.length + "片");
            say.textContent = lost.length ? `${lost.map((t) => `「${t}」`).join("")}は、豆LLMの一覧にありません。${lost.length > 1 ? "どれも同じ" : ""}${tok.unk}番になるので、もとの字はモデルに伝わりません。`
              : size(best) > 1 ? `いちばん長い一片は「${best}」です。${size(best)}文字を、${no(best)}という1つの番号で表しています。` : "";
            place.hidden = !list.length;
            if (list.length) pick(lost.length ? list.indexOf(lost[0]) : Math.max(0, list.indexOf(best)));
            return lost.length;
          };
          const box = ui.text({ label: "文を打ってください", value: ctx.state.text ?? "ある日、太郎は川へ行きました。", max: 60, onInput: (v) => {
            ctx.state.text = v; show(v);
            clearTimeout(timer); // かな漢字変換の途中の文字では、丸を付けない
            timer = setTimeout(() => { if (size(v.trim()) > 3) ctx.done("type"); if (tok.unknown(v).length) ctx.done("unk"); }, 900);
          } });
          const sample = (t) => ui.button(t, () => { box.set(t); ctx.state.text = t; if (show(t)) ctx.done("unk"); }, { kind: "sub" });
          root.append(box.el, ui.row(sample("めでたし、めでたし。"), sample("今夜は寿司を食べました。")), ui.group("一片に切り分ける", row, place), ui.group("モデルに渡るもの", ids), h("div.stats", stats.map((x) => x.el)), say);
          show(box.value);
        },
        point: `<p>文章は、一片ずつの番号の列になってからモデルに渡ります。<mark>「行きました」のように、何文字もの言葉が1つの番号になる</mark>こともあれば、1文字で1つの番号になることもあります。</p>
<p>番号が表すのは、一覧の中の場所だけです。番号が近くても、意味が近いとは限りません。意味の近さをどう表すかは、[[no:embed]]で見ます。</p>`,
      },
      {
        id: "same",
        title: "文字が同じなら、同じ文なのか",
        labTitle: "切り方だけを変えて渡す",
        text: `<p>番号の列しか受け取らない、とはどういうことでしょうか。豆LLMに「太郎の家には」の続きを当てさせて確かめます。豆LLMが読んで育った「豆の村」の文章では、太郎は小鳥を飼っています。</p>
<p>いつもの切り方では、「太郎」が1片です。これを、<mark>文字は1つも変えずに、1文字ずつに切って渡します</mark>。「太郎」は、「太」と「郎」の2つの番号に変わります。</p>`,
        tasks: [
          { id: "guess", text: "1文字ずつに切って渡すと答えがどうなるかを、予想して確かめる" },
          { id: "people", text: "ほかの人に変えて、1文字ずつに切ったときの1位を見比べる" },
        ],
        async lab(root, ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, facts = M.data.world.facts, seen = new Map();
          if (ctx.signal.aborted) return;
          const ways = [["いつもの切り方", (s) => tok.split(s)], ["1文字ずつに切る", (s) => Array.from(s)]].map(([name, cut]) => ({ name, cut, chips: h("div"), bars: ui.nextBars({ tok, n: 4 }) }));
          const say = h("p.l-token-say", { "aria-live": "polite" }), later = h("p.note", "続きは、予想したあとに出します。");
          let who = "太郎", top, open = false;
          const run = () => {
            const want = facts[who].pet;
            top = ways.map((w) => {
              const list = w.cut(who + "の家には"), ids = list.map((t) => tok.id.get(t)), p = M.softmax(model.run([tok.bos, ...ids]).logits), i = M.argmax(p);
              put(w.chips, ui.chips(list, { sub: (k) => ids[k] }));
              w.bars.update(p, { hot: tok.id.get(want), max: 1 });
              return { t: tok.vocab[i], p: fmt.pct(p[i]) };
            });
            if (!open) return;
            seen.set(who, top[1].t);
            const [a, b] = top, one = new Set(seen.values()).size === 1;
            say.textContent = (seen.size > 1 && one ? `ここまでの${seen.size}人とも、1文字ずつに切ると1位は「${b.t}」です。だれの家の話かが、モデルに伝わっていません。` : "")
              + (a.t === b.t ? `${who}の1位は変わりませんが、確率は${a.p}から${b.p}に下がりました。` : seen.size > 1 && one ? "" : `文字は同じなのに、1位が「${a.t}」（${a.p}）から「${b.t}」（${b.p}）に変わりました。`);
            if (seen.size > 2) ctx.done("people");
          };
          run();
          ways[1].bars.el.hidden = true;
          const pick = ui.seg({ label: "だれの家か", options: ["太郎", "健太", "美咲", "花子"], onChange: (v) => { who = v; run(); } });
          const guess = ui.guess({ q: "同じ文を、1文字ずつに切って渡します。豆LLMの1位はどうなるでしょう。", options: ["変わらない", "ほかの動物に変わる"], reveal: (i) => {
            const [a, b] = top;
            open = true; later.hidden = true; ways[1].bars.el.hidden = false; seen.set(who, b.t); ctx.done("guess");
            return (i === +(a.t !== b.t) ? "そのとおりです。" : "") + (a.t === b.t ? `1位は「${a.t}」のままでした。` : `1位は「${a.t}」から「${b.t}」に変わりました。`) + "ほかの人でも試してください。";
          } });
          root.append(pick.el, h("div.split", ui.group(ways[0].name, ways[0].chips, ways[0].bars), ui.group(ways[1].name, ways[1].chips, later, ways[1].bars)), h("p.note", "数字は確率、太字は豆の村での正解です。"), say, guess);
        },
        point: `<p>人の目には同じ文でも、<mark>番号の列が違えば、モデルには別の文</mark>です。豆LLMの学習に使った文章に、「太郎」は2万回以上、いつも223番の1片として出てきました。25番の「太」と21番の「郎」は、1回も出てきません。初めて見る番号の並びだったので、だれの話かが分からなかったのです。</p>
<p>そのため、モデルと切り分け方は、学習のときから決まった組で使います。大きなモデルが、同じ場面で豆LLMと同じように崩れるとは限りません。</p>`,
      },
      {
        id: "bpe",
        title: "よく隣り合うものを、くっつけていく",
        labTitle: "一片の一覧を作る",
        text: `<p>どこで切るかは、だれが決めるのでしょうか。人が辞書を作るのではなく、集めた文章に出てくる並びを数えて決めます。いま広く使われているのは[[bpe|BPE]]という方法で、もとは1994年に発表されたデータ圧縮の手法です。</p>
<p>はじめは1文字を1片とし、隣り合う組が何回出るかを数えます。そして<mark>いちばん多い組を、1つの新しい一片にまとめます</mark>。あとは、これをくり返すだけです。</p>
<p>7つの短い文で、手順を1回ずつ進めてください。句読点だけは、隣とくっつけないことにしています。</p>`,
        tasks: [
          { id: "first", text: "いちばん多い組を予想して、1回まとめる" },
          { id: "iki", text: "「行きました」が1つの一片になるまで進める" },
          { id: "other", text: "文章を取りかえて、できる一片がどう変わるかを見る" },
        ],
        async lab(root, ctx) {
          const TEXTS = {
            story: "太郎は市場へ行きました。\n花子も市場に行きました。\n市場で二人は会いました。\n太郎がりんごを買いました。\n花子はりんごも買いました。\n二人で川まで行きました。\nあすも会いましょう。",
            mail: "お世話になっております。\nご連絡ありがとうございます。\n資料をお送りいたします。\nご確認をお願いいたします。\n早めのご返信、ありがとうございます。\nよろしくお願いいたします。",
          };
          const text = h("div.l-token-bpe"), say = h("p.l-token-say", { "aria-live": "polite" }), made = h("div"), side = h("div.l-token-side");
          const len = ui.stat("文章の長さ", ""), kinds = ui.stat("一覧の大きさ", ""), bars = ui.bars({ color: "ai", show: (v) => v + "回", label: "隣り合う組が出る回数", empty: "2回以上出る組は、もうありません。" });
          let rows, t, from, which = "story", busy = false, ready = false;
          // 句読点はとなりとくっつけない。文ごとに1行で見せる
          const load = (s) => {
            rows = s.replace(/[。\uFF01\uFF1F!?]/g, "$&\n").split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => l.split(/([。、「」\uFF01\uFF1F!?])/).filter(Boolean));
            t = new M.BpeTrainer(rows.flat().join("\n"));
            from = { n: t.tokens, v: t.vocab.length, top: t.pairs()[0]?.n || 1 };
            say.textContent = ""; paint();
          };
          const paint = (pair, fresh) => {
            let k = 0;
            put(text, rows.map((r) => {
              const list = r.flatMap(() => t.lines[k++]), el = ui.chips(list, { label: list.join(" / ") }), mark = (i, c) => el.children[i].classList.add(c);
              el.setAttribute("role", "img");
              for (let i = 0; i < list.length; i++) {
                if (pair && list[i] === pair.a && list[i + 1] === pair.b) { mark(i, "pair"); mark(++i, "pair"); } else if (list[i] === fresh) mark(i, "new");
              }
              return el;
            }));
            if (pair) return;
            const next = t.pairs().filter((p) => p.n > 1);
            bars.update(next.slice(0, 5).map((p, i) => ({ key: p.a + "\n" + p.b, label: `${p.a} + ${p.b}`, value: p.n, hot: !i, onClick: () => !busy && once(p) })), { max: from.top });
            len.set(t.tokens + "片", `はじめは${from.n}片`); kinds.set(t.vocab.length + "種類", `はじめは${from.v}種類`);
            put(made, t.merges.length ? ui.chips(t.merges.map(([a, b]) => a + b), { sub: (i) => i + 1 + "回目" }) : h("p.note", "まとめるたびに、ここに増えていきます。"));
            lock();
          };
          const lock = () => { const end = !ready || !(t.pairs()[0]?.n > 1); one.disabled = end || play.on; play.el.disabled = end; };
          const merge = async (p, wait) => {
            p ??= t.pairs()[0];
            if (!p || p.n < 2) return false;
            busy = true;
            if (rest.hidden) still(text, () => { put(side, counts); rest.hidden = false; });
            const me = t, before = t.tokens, neu = p.a + p.b;
            paint(p); await M.sleep(M.calm() ? 0 : wait); busy = false;
            if (ctx.signal.aborted || me !== t) return false;
            const lost = document.activeElement?.closest?.(".l-token-side");
            t.step(p);
            const left = t.pairs()[0]?.n > 1, cut = before - t.tokens;
            still(text, () => {
              paint(null, neu);
              say.textContent = (cut === p.n ? `「${p.a}」と「${p.b}」が隣り合う${p.n}か所を、「${neu}」にまとめました。` : `「${p.a}」と「${p.b}」を、「${neu}」にまとめました。同じ字が続く所は重ねて数えていたので、くっついたのは${cut}か所です。`)
                + `${before}片が${t.tokens}片になりました。` + (left ? "" : "2回以上出る組がなくなったので、ここで終わりです。");
            });
            if (lost && document.activeElement === document.body) one.focus({ preventScroll: true });
            ctx.done("first");
            if (neu === "行きました") ctx.done("iki");
            if (which !== "story" && (t.merges.length > 3 || !left)) ctx.done("other");
            return left;
          };
          // 押した分も「続けてまとめる」と同じ列に並べる (play.once)。まとめ終わる前に次を始めない。待つあいだに文章が替わったら、やめる
          const once = (p) => { const me = t; play.once(() => me === t && merge(p, 380)); };
          const one = ui.button("いちばん多い組をまとめる", () => once());
          const play = ui.player({ start: "続けてまとめる", kind: "sub", delay: 260, step: () => merge(null, 260), onState: () => lock() });
          const blank = h("p.l-token-say", { role: "status" });
          const own = ui.text({ label: "同じ言い回しが何度か出る文章を入れてください", rows: 4, max: 400, value: "すもももももももものうち。\n赤巻紙、青巻紙、黄巻紙。", onInput: () => (blank.textContent = "") });
          /** 自分の文章で始める。空なら、いまの文章を残したまま知らせる */
          const mine = () => { const v = own.value.trim(); blank.textContent = v ? "" : "文章を入れてください。"; if (v) load(v); return !!v; };
          const ownBox = h("div.group.l-token-own", { hidden: true }, own.el, blank, ui.row(ui.button("この文章で始める", () => { play.halt(); mine() ? show() : own.input.focus(); }, { kind: "sub" })));
          const work = h("div.l-token-work", h("div.l-token-grid", text, h("div.stack.l-token-ctrl", ui.row(one, play), say), side)), glide = M.calm() ? "auto" : "smooth", show = () => back(text, 90, glide);
          const src = ui.seg({ label: "文章", options: [{ v: "story", t: "村のお話" }, { v: "mail", t: "仕事のメール" }, { v: "own", t: "自分で書く" }], onChange: (v) => { which = v; play.halt(); ownBox.hidden = v !== "own"; if (v === "own") { mine(); ownBox.scrollIntoView({ block: "nearest", behavior: glide }); } else { load(TEXTS[v]); show(); } } });
          const counts = ui.group(null, h("div.row", h("h4", "隣り合う組"), h("span.note", "押すとまとめます")), bars), rest = h("div.stack", { hidden: true }, h("div.stats", len.el, kinds.el), ui.group("作った一片", made), src.el, ownBox);
          load(TEXTS.story);
          const all = Object.fromEntries(t.pairs().map((p) => [p.a + p.b, p.n])), top = t.pairs()[0], opts = ["太郎", "まし", "市場"];
          put(side, ui.guess({ q: "いちばん多く隣り合っているのは、どの2文字でしょう。", options: opts, reveal: (i) => {
            ready = true; lock();
            return `${opts[i] === top.a + top.b ? "そのとおりです。" : ""}${opts.map((o) => `「${o}」は${all[o]}回`).join("、")}です。`;
          } }));
          root.append(work, rest);
        },
        point: `<p>辞書も文法も教えていないのに、「ました」「市場」「行きました」のような、言葉らしい一片ができました。<mark>よく出る並びほど、長い一片にまとまります</mark>。めったに出ない言葉は、細かい一片のまま残ります。</p>
<p>豆LLMの一覧も、いちばん多い組をまとめることを241回くり返して作りました。7回目にできたのが「行きました」です。GPT-2の一覧は、5万回くり返して作られています。</p>`,
        more: { title: "単語の間に空白がない日本語でも切れるのは、なぜか", html: `<p>数えるのは、隣り合う文字の回数だけです。単語の切れ目を知らなくても進められるので、日本語のように空白で区切らない言語でも、集めた文章からそのまま切り分け方を学べます。この用途でよく使われる道具に、GoogleのSentencePieceがあります。</p>
<p>豆LLMの一覧を作るときは、決まりを1つ足しました。豆の村の文章は言葉を並べて作ったので、単語の切れ目がはじめから分かっています。そこで、切れ目をまたぐ組は数えませんでした。</p>
<p>まとめる回数を増やすほど、文章は短い番号の列になります。その代わりに一覧が大きくなり、確率を付ける候補も増えます。どこでやめるかは、モデルを作る人が決めます。</p>` },
      },
      {
        id: "real",
        title: "実物の切り分け方で比べる",
        labTitle: "GPT-4oなどの切れ方",
        text: `<p>ここからは実物です。OpenAIが公開している切り分け方のうち、GPT-4oなどで使われたo200k_baseの結果を見ます。一覧は約20万種類あります。</p>
<p>LLMの料金と、一度に読める長さの上限は、ふつう<mark>一片（トークン）の数で決まります</mark>。同じ内容がいくつの一片になるかは、費用にそのまま響きます。</p>
<p>実物の一覧は、文字より細かい[[byte|バイト]]という単位から組み立てています。どんな字でも表せるので〔未知〕は出ませんが、めずらしい字は1文字が2片以上に割れることがあります。</p>`,
        tasks: [
          { id: "rare", text: "「こんにちは」と「薔薇」のうち、一片が多いほうを予想する" },
          { id: "lang", text: "「英語と比較」で、日本語のほうが少ない例を見つける" },
          { id: "digit", text: "「数字」で、カンマを入れると切れ方がどう変わるかを見る" },
        ],
        async lab(root, ctx) {
          const line = (name, list) => h("div.group", h("p.note", `${name} ${total(list)}片`), pieces(list, name));

          /* めずらしい字 */
          const big = (list, label) => h("div.l-token-big", pieces(list, label)), one = h("div.l-token-one");
          const look = (c) => {
            const [k, memo] = CHARS[c], b = new TextEncoder().encode(c).length;
            put(one, big([[c, k]], c), h("p", (k > 1 ? `「${c}」は、1文字で${k}片です。${b}つのバイトで表す字で、全部まとめた一片が一覧にないので、途中で割れました。` : `「${c}」は1片です。${b}つのバイトを全部まとめた一片が、一覧にあります。`) + (memo || "")));
          };
          const same = (t, list) => h("div.group", big(list, t), h("p", `${size(t)}文字で${total(list)}片`));
          const rareMore = h("div.stack", { hidden: true }, h("div.split", same("こんにちは", read("こんにちは")), same("薔薇", read("薔=2|薇=2"))), ui.seg({ label: "ほかの字も選んで、割れ方を見比べてください", options: Object.keys(CHARS), onChange: look }).el, one);
          const rare = h("div.stack", ui.guess({ q: "「こんにちは」は5文字、「薔薇」は2文字です。一片の数が多いのは、どちらでしょう。", options: ["こんにちは", "薔薇", "同じ"], reveal: (i) => { queueMicrotask(() => still(rare, () => { rareMore.hidden = false; })); ctx.done("rare"); return (i === 1 ? "そのとおりです。" : "") + "「こんにちは」は1片、「薔薇」は4片でした。"; } }), rareMore);
          look("猫");

          /* 日本語と英語 */
          const cmp = ui.bars({ color: "ai", show: (v) => v + "片", label: "一片の数" }), detail = h("div.stack"), told = h("p", { "aria-live": "polite" });
          const showPair = (p) => {
            const a = total(p.ja), b = total(p.en);
            cmp.update([{ label: "日本語", value: a }, { label: "英語", value: b }], { max: 24 });
            put(detail, line("日本語", p.ja), line("英語", p.en));
            told.textContent = a < b ? `日本語のほうが少なくなりました。「${p.ja.reduce((x, y) => (size(y[0]) > size(x[0]) ? y : x))[0]}」が、丸ごと1片だからです。` : `同じ内容で、日本語は英語の約${fmt.fixed(a / b, 1)}倍の一片になりました。`;
            if (a < b) ctx.done("lang");
          };
          const lang = h("div.stack", ui.seg({ label: "例文", options: PAIRS.map((p) => ({ v: p, t: p.name })), onChange: showPair }).el, cmp.el, told, detail, h("p.note", "␣は空白です。英語では、語の前の空白も一片に含まれます。"));
          showPair(PAIRS[0]);

          /* 数字。この方式は数字を左から3桁ずつ切る。公開されている規則と同じ計算なので、好きな数で試せる */
          const digits = h("div.stack"), saidDigit = h("p.l-token-say", { "aria-live": "polite" });
          const showDigit = () => {
            const raw = num.value.normalize("NFKC").replace(/\D/g, "").slice(0, 12), group = (c) => raw.replace(/\B(?=(\d{3})+$)/g, c), cut = (s) => (s.match(/\d{1,3}|,/g) || []).map((x) => [x, 1]);
            const plain = cut(raw), withComma = cut(group(",")), read3 = plain.map((x) => x[0]).join("・"), place = group("・");
            put(digits, !raw ? h("p.note", "数字を打つと、ここに切れ方が出ます。") : [line(raw, plain), comma.value && raw.length > 3 && line(group(","), withComma)]);
            saidDigit.textContent = !raw ? "" : raw.length < 4 ? "3桁までの数は、1片になります。4桁以上も試してください。"
              : comma.value ? "カンマで切れるので、千や百万の区切りとそろいました。カンマも1片に数えます。"
              : `左から3桁ずつ切れて、${read3}になりました。` + (read3 === place ? "" : `千や百万の区切り（${place}）とは、ずれています。`);
          };
          const num = ui.text({ label: "数字（12桁まで）", value: "1234567", max: 16, onInput: showDigit });
          num.input.inputMode = "numeric";
          const comma = ui.toggle({ label: "カンマを入れる", onChange: (on) => { showDigit(); if (on) ctx.done("digit"); } });
          const digit = h("div.stack", ui.row(num, comma), digits, saidDigit);
          showDigit();

          /* 自由に打つ */
          const free = h("div.stack");
          const ready = (cut) => {
            const out = h("div.group"), n = ui.stat("文字の数", ""), m = ui.stat("一片の数", "");
            const show = (v) => { const list = cut(v); put(out, pieces(list, "切り分けた結果")); n.set(size(v) + "文字"); m.set(total(list) + "片"); };
            const box = ui.text({ label: "日本語でも英語でも、好きな文を打ってください", rows: 3, max: 400, value: ctx.state.free ?? "本日はお忙しい中、お越しいただきありがとうございます。", onInput: (v) => { ctx.state.free = v; show(v); } });
            put(free, box.el, h("div.stats", n.el, m.el), out);
            show(box.value);
          };
          const go = ui.button("実物を読み込む（通信量 約1MB）", async () => {
            go.disabled = true; note.textContent = "読み込んでいます。";
            try { const cut = await loadReal(); if (!ctx.signal.aborted) ready(cut); } catch { note.textContent = "読み込めませんでした。通信できる場所で、もう一度押してください。ほかの3つは、読み込まなくても試せます。"; go.disabled = false; }
          });
          const note = h("p.note", { role: "status" }, "公開されている切り分けの部品（gpt-tokenizer）を、配布サイトのjsDelivrから読み込みます。打った文は、この画面の中だけで切り分けます。");
          real ? ready(real) : free.append(ui.row(go), note);

          const pane = h("div"), panes = { rare, lang, digit, free }, tab = ui.seg({ label: "見るもの", value: ctx.state.tab, options: [{ v: "rare", t: "漢字" }, { v: "lang", t: "英語と比較" }, { v: "digit", t: "数字" }, { v: "free", t: "試し打ち" }], onChange: (v) => { ctx.state.tab = v; still(tab.el, () => put(pane, panes[v])); } });
          put(pane, panes[tab.value]);
          root.append(tab.el, pane, h("p.note", "切り分け方は、OpenAIのo200k_baseです。モデルが違えば、切れ方も変わります。"));
        },
        point: `<p>一片の数は、文字数からは決まりません。よく使う言い回しは10文字でも1片になり、めずらしい字は1文字でも割れます。費用や長さを見積もるときは、<mark>使うモデルの数え方で、一片の数を実際に数えます</mark>。</p>
<p>日本語は、英語より一片が多くなりやすい言語です。翻訳の評価に使う対訳集では、GPT-4で使われた方式（cl100k_base）で、日本語は英語の約2.3倍でした。倍率は、切り分け方と文章の種類で変わります。</p>`,
        more: { title: "同じ文章でも、モデルが変われば数が変わる", html: `<p>次の表は、翻訳の評価に使う対訳集FLORES-200の同じ文章を切り分けて、英語の一片の数を1としたときの、日本語の一片の数です。</p>
<table><thead><tr><th>切り分け方</th><th>日本語</th></tr></thead><tbody><tr><td>GPT-2の方式</td><td>約3.0</td></tr><tr><td>cl100k_base（GPT-4で使われた）</td><td>約2.3</td></tr><tr><td>o200k_base（GPT-4oなどで使われた）</td><td>約1.7（この教材で数えた値）</td></tr></tbody></table>
<p>同じ会社でも、世代で変わります。Claudeは、4.7以降のモデルで切り分け方が新しくなりました。公式文書によると、同じ文章でも、一片の数が以前より約30%多くなります（2026年12月時点）。あるモデルで数えた結果は、別のモデルの見積もりにそのままは使えません。</p>` },
      },
      {
        id: "count",
        title: "数えにくいのは、なぜか",
        labTitle: "番号だけで数えてみる",
        text: `<p>この章の問いに戻ります。「この文に『し』はいくつありますか」と聞かれたら、人は字を目で追います。モデルに渡るのは番号の列で、<mark>「し」は一片の中に隠れています</mark>。モデルの立場で数えてみてください。</p>
<p>ただし、数え間違いを切り分けだけのせいにはできません。7つのモデルに、英単語の中の文字を数えさせた研究があります。正解しやすさは、いくつの一片に割れるかよりも、単語の長さや数える文字の個数と関係していました。</p>`,
        tasks: [
          { id: "blind", text: "番号だけを見て、「し」の数を答える" },
          { id: "flip", text: "札をめくって、「し」が隠れていた場所を見つける" },
          { id: "spell", text: "1文字ずつに切った列で、「し」を全部見つける" },
        ],
        async lab(root, ctx) {
          const tok = ctx.tok, line = "花子は帽子を落としました。太郎が見つけて返しました。", list = tok.split(line), chars = Array.from(line), want = chars.filter((c) => c === "し").length, no = tok.id.get("し");
          const say = h("p.l-token-say", { "aria-live": "polite" }), later = h("div.stack", { hidden: true }), last = h("div.stack", { hidden: true });
          const hide = list.filter((t) => t.includes("し"));
          let open = 0;
          const card = (t, onOpen) => {
            const id = tok.id.get(t), el = h("button.chip.l-token-card", { type: "button", disabled: true, "aria-label": `${id}番の札`, onclick: () => {
              if (el.classList.contains("open")) return;
              still(root, () => put(el, h("span.chip-text", t.split("し").flatMap((x, i) => (i ? [h("b.l-token-hit", "し"), x] : x))), h("span.chip-sub", id)));
              el.classList.add("open"); el.setAttribute("aria-label", `${id}番は「${t}」`);
              onOpen(t, el);
            } }, String(id));
            return el;
          };
          const cards = list.map((t) => card(t, () => { if (hide.includes(t) && ++open === hide.length) shown(); })); // 残りの札は、めくらなくてもよい
          const flipAll = ui.button("全部めくる", async () => { flipAll.disabled = true; for (const c of cards) { if (!c.classList.contains("open")) { c.click(); await M.sleep(M.calm() ? 0 : 70); if (ctx.signal.aborted) return; } } });
          const shown = () => {
            still(root, () => { put(later, h("p", `「し」は${want}回です。${[...new Set(hide)].map((t) => `${tok.id.get(t)}番の「${t}」`).join("と")}に、${size(hide[0].replace(/[^し]/g, ""))}つずつ隠れていました。`)); last.hidden = false; });
            ctx.done("flip");
          };
          const ask = h("div.row.l-token-ask", [1, 2, 3, 4, 5].map((n) => ui.button(n + "回", () => {
            ask.querySelectorAll("button").forEach((b, i) => { b.disabled = true; b.classList.toggle("chosen", i === n - 1); });
            cards.forEach((c) => (c.disabled = false));
            still(root, () => { later.hidden = false; say.textContent = n === want ? `${n}回で合っています。ただし、番号を見て数えられたわけではありません。札をめくって、中を確かめてください。` : `${n}回ではありませんでした。番号だけでは、当てずっぽうになります。札をめくって、中を確かめてください。`; });
            ctx.done("blind");
          }, { kind: "sub" })));
          later.append(ui.row(flipAll));

          /* 1文字ずつに切った列 */
          let found = 0;
          const told = h("p", { "aria-live": "polite" }, `「し」は${no}番です。${no}番の札を、全部見つけて押してください。`);
          const singles = chars.map((c) => card(c, (t, el) => {
            if (t !== "し") { told.textContent = `${tok.id.get(t)}番は「${t}」でした。${no}番を探してください。`; return; }
            el.classList.add("found"); found++;
            told.textContent = found < want ? `${found}つ見つかりました。まだあります。` : `${want}つ全部見つかりました。番号しか見えなくても、同じ番号を探すだけで数えられます。`;
            if (found === want) ctx.done("spell");
          }));
          singles.forEach((c) => (c.disabled = false));
          last.append(h("hr"), ui.group("同じ文を、1文字ずつに切って渡した場合", h("div.chips", singles)), told);
          root.append(ui.group("モデルが受け取った文", h("div.chips", cards)), h("p", h("b", "この文に「し」は何回出てくるでしょう。")), ask, say, later, last);
        },
        point: `<p>番号の列からは、中の文字が直接は見えません。1文字ずつに分けてあれば、同じ番号を探すだけになります。LLMに文字や件数を数えさせるときは、まず1つずつ書き出させると、数える手がかりが文脈に残ります。</p>
<p>それでも間違いは残ります。<mark>正確な数が要る仕事は、数える道具に任せます</mark>。文字数ならワープロの文字カウント、集計なら表計算やプログラムが確実です。</p>`,
        more: { title: "数字の切れ方は、計算にも影響する", html: `<p>2023年3月版のGPT-3.5に、7〜9桁の数どうしの足し算を解かせた研究があります。答え方の例を8つ見せた条件で、カンマを入れて右から3桁ずつに区切ると、正答率は75.6%から97.8%に上がりました。</p>
<p>カンマの代わりに別の記号で区切っても、結果はほぼ同じでした。効いたのは記号の種類よりも、切れ方だと考えられます。いまのモデルの成績を表す数字ではありませんが、大事な計算を道具に任せる理由の1つになります。</p>` },
      },
    ],

    quiz: [
      { id: "why", q: "LLMが、文の中に「し」が何回出てくるかを数え間違えました。この章で確かめたことに合う説明は、どれですか。", options: [
        { t: "「し」は一片の中に隠れていて、番号からは直接見えない", ok: true, why: "1つの番号が、何文字もの言葉を表すことがあります。数える作業そのものの難しさも関係します。" },
        { t: "「し」という字が語彙に入っていないので、見つけられない", why: "豆LLMの一覧には、「し」が1文字の一片として入っていました。1文字ずつに切れば、同じ番号を探して数えられます。" },
        { t: "文章をいったん英語に訳してから、文字を数えている", why: "訳してはいません。文章を一片に切り分け、番号の列として受け取っています。" },
        { t: "番号の小さい一片を、大事でないとみて読み飛ばしている", why: "番号は一覧の中の場所を表すだけで、大小で扱いは変わりません。" },
      ] },
      { id: "bpe", type: "order", q: "BPEで一片の一覧を作る手順を、順に並べてください。", items: ["文章を1文字ずつに分ける", "隣り合う組が何回出るかを数える", "いちばん多い組を1つの一片にまとめる", "まとめたあとの並びで、もう一度数え直す"], why: "数えてはまとめることを、決めた種類の数になるまでくり返します。辞書や文法は使いません。" },
      { id: "cost", type: "multi", q: "仕事でLLMの費用を見積もります。一片（トークン）の数の考え方として、正しいものはどれですか。", options: [
        { t: "同じ内容でも、日本語で書くか英語で書くかで数が変わる", ok: true, why: "日本語のほうが多くなりやすいのですが、決まり文句のように少なくなる文もあります。" },
        { t: "使う予定のモデルの数え方で、見本の文書を数えてみる", ok: true, why: "切り分け方はモデルごとに違うので、これがいちばん確実です。" },
        { t: "日本語は1文字を1片として計算すれば、数が合う", why: "よく使う言い回しは長くても1片になり、めずらしい字は1文字で2片以上になります。" },
        { t: "前に別のモデルで数えた結果を、そのまま使う", why: "モデルが変われば数も変わります。同じ会社のモデルでも、世代で切り分け方が変わることがあります。" },
      ] },
      { id: "work", type: "sort", q: "次の仕事を、LLMにそのまま頼むか、数える所を道具に任せるかに分けてください。", bins: ["そのまま頼む", "数える所は道具に任せる"], items: [
        { t: "会議のメモを、短い文章にまとめる", bin: 0, why: "まとめ直すのは文章を書く作業です。番号の列から続きを書く力が、そのまま役に立ちます。" },
        { t: "応募作が400字以内に収まっているかを調べる", bin: 1, why: "文字数は、番号の列からは直接見えません。ワープロの文字カウントなら確実です。" },
        { t: "500件のアンケートで、「遅い」と書いた人の数を出す", bin: 1, why: "数え落としが起こりえます。件数は表計算やプログラムで出し、内容の読み取りをLLMに頼みます。" },
        { t: "お断りのメールを、やわらかい言い方に直す", bin: 0, why: "言い回しを変えるのは、数える作業を含みません。" },
      ] },
    ],

    explain: {
      prompt: "同僚が「AIに文字数を数えさせたら間違えた。こんな簡単なことが、なぜできないの」と言っています。2〜3文で説明してください。",
      points: ["文章は一片に切り分けられ、番号の列になってモデルに渡る", "番号からは、中の文字や文字数が直接は見えない", "正確な数が要るときは、数える道具に任せる"],
      model: "AIは文章を文字のまま読んでいるのではなく、言葉のかたまりごとに付けた番号の列として受け取っています。番号からは中の文字が直接見えないうえに、数える作業そのものも得意ではありません。文字数はワープロの文字カウントで調べて、AIには文章を直す仕事を頼むのが確実です。",
    },

    sources: [
      { t: "Sennrich ほか（2016）, Neural Machine Translation of Rare Words with Subword Units（圧縮の手法を言葉の切り分けに使った研究）", u: "https://arxiv.org/abs/1508.07909" },
      { t: "Hugging Face Transformers 公式文書, Tokenization algorithms（BPEの手順、バイトから組み立てる方式、GPT-2の一覧）", u: "https://github.com/huggingface/transformers/blob/main/docs/source/en/tokenizer_summary.md" },
      { t: "Google, SentencePiece", u: "https://github.com/google/sentencepiece" },
      { t: "OpenAI, tiktoken の公式コード（o200k_base と cl100k_base の規則）", u: "https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py" },
      { t: "gpt-tokenizer（4節の「試し打ち」で読み込む部品）", u: "https://github.com/niieani/gpt-tokenizer" },
      { t: "Qwen 公式文書, tokenization_note（1文字が2つ以上の一片に割れること）", u: "https://github.com/QwenLM/Qwen/blob/main/tokenization_note.md" },
      { t: "Petrov ほか（2023）, Language Model Tokenizers Introduce Unfairness Between Languages", u: "https://arxiv.org/abs/2305.15425" },
      { t: "同じ研究の公開集計表（日本語と英語の一片の数）", u: "https://github.com/AleksandarPetrov/tokenization-fairness/blob/main/assets/tokenization_lengths_validated.csv" },
      { t: "Anthropic, Claude 公式文書の用語集（トークンの数え方の変化）", u: "https://platform.claude.com/docs/en/about-claude/glossary" },
      { t: "Anthropic, Claude 公式文書の料金表（トークンの数で決まる料金）", u: "https://platform.claude.com/docs/en/about-claude/pricing" },
      { t: "Uzan, Pinter（2026）, CharBench: Evaluating the Role of Tokenization in Character-Level Tasks", u: "https://arxiv.org/abs/2508.02591" },
      { t: "Singh, Strouse（2024）, Tokenization counts: the impact of tokenization on arithmetic in frontier LLMs", u: "https://arxiv.org/abs/2402.14903" },
    ],
  });
})((globalThis.Mame ??= {}));
