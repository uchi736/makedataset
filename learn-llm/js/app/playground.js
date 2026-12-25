/* 実験台: 豆LLM に自由に書かせ、設定を変え、中の計算をのぞく。 */
(function (M) {
  "use strict";
  const { h, put, ui, fmt } = M;
  const STEPS = [60, 200, 600, 2000];
  const MODELS = [
    { v: "sft", t: "指示学習のあと（質問に答える）", ask: true },
    { v: "base", t: "事前学習だけ（続きを書く）" },
    { v: "samurai", t: "侍の口調にしたもの", ask: true },
    ...STEPS.map((n) => ({ v: "step" + n, t: `学習の途中(${fmt.int(n)}回目)` })),
  ];
  const TRY = {
    ask: ["太郎の仕事は何ですか。", "正男が飼っている動物は何ですか。", "きつねが川へ行くお話を書いてください。", "こんにちは。"],
    free: ["ある日、太郎は", "雨の日、美咲は市場へ行きました。", "太郎の仕事は", "きつねは"],
  };
  const WINDOW = 128, ROOM = 28; // 豆LLM の文脈の長さと、答えのためにあけておく長さ
  const DOC = "五郎は農家です。静香の家は海の近くにあります。";

  /** 使えるモデル。侍だけは、指示学習のモデルに差分を足して作る */
  M.anyModel = async (name) => {
    if (name !== "samurai") return M.model(name);
    const [sft, lora] = await Promise.all([M.model("sft"), M.model("samurai")]);
    return (M._samurai ??= sft.withLora(lora, 1));
  };

  M.pages.play = async (_, scr) => {
    const { signal } = scr, tok = M.tok, desk = h("div.stage-sheet.play"), log = h("div.stack.play-log"), logs = h("section.page-body", { hidden: true }, h("h2", "これまでの結果"), log);
    // 選んだモデルは、読み直しても引き継ぐ。欄の文だけが戻ると、「続きを書く」ための書き出しが「質問」の欄に入ってしまう
    let kind = MODELS.find((m) => m.v === scr.kept?.more?.model) || MODELS[0], ctl = null;
    scr.more = () => ({ model: kind.v });
    const pick = ui.select({ label: "モデル", options: MODELS, value: kind.v, onChange: (v) => { kind = MODELS.find((m) => m.v === v); setup(); } });
    const text = ui.text({ label: "", rows: 2, onInput: () => warn() }), doc = ui.text({ label: "渡す資料（なくてもよい）", rows: 2, placeholder: "例：" + DOC, onInput: () => warn() });
    const label = text.el.querySelector("label"), tries = h("div.row"), alert = h("p.note", { role: "status" });
    const temp = ui.slider({ label: "温度", min: 0, max: 2, step: 0.1, value: 0.7, show: (v) => (v ? fmt.fixed(v, 1) : "0（いつも1位）") });
    const topP = ui.slider({ label: "top-p", min: 0.1, max: 1, step: 0.05, value: 1, show: (v) => fmt.fixed(v, 2) });
    const out = h("p.out", { "data-empty": "ここに、豆LLMの答えが出ます", "aria-live": "polite" }), go = ui.button("書かせる", () => (ctl ? ctl.abort() : write())), inside = h("div");

    const wrap = () => (kind.ask ? (doc.value.trim() ? "〔資料〕" + doc.value.trim() : "") + "〔問〕" + text.value.trim() + "〔答〕" : text.value);
    /** コンテキストウィンドウに入る分だけを、後ろから取る。答えを書く場所を ROOM トークンあけておく */
    const fit = (src) => { const all = tok.encode(src), max = WINDOW - ROOM; return { ids: [tok.bos, ...all.slice(-max)], lost: Math.max(0, all.length - max) }; };
    const warn = () => {
      const bad = [...new Set([...tok.unknown(wrap())])], { lost } = fit(wrap());
      put(alert,
        bad.length > 0 && h("span", `豆LLMの語彙にない文字があります：${bad.slice(0, 12).join(" ")}。知らない字を表す印〔未知〕に置きかわります。`),
        lost > 0 && h("span", `長すぎるので、はじめの${lost}トークンは、コンテキストウィンドウに入りません。`));
    };
    /** 書きかけを止めて、画面を空にする。止められた側の書き手は、あとから画面に触らない */
    const clear = () => { ctl?.abort(); ctl = null; go.textContent = "書かせる"; put(out); put(inside); };
    const setup = () => {
      clear();
      label.textContent = kind.ask ? "質問やお願い" : "書き出し";
      doc.el.hidden = !kind.ask;
      text.set((kind.ask ? TRY.ask : TRY.free)[0]);
      put(tries, (kind.ask ? TRY.ask : TRY.free).map((t) => ui.button(t, () => { text.set(t); doc.set(""); warn(); write(); }, { kind: "sub" })), kind.ask && ui.button("資料を渡して聞く", () => { doc.set(DOC); text.set("五郎の仕事は何ですか。"); warn(); write(); }, { kind: "sub" }));
      warn();
    };
    const write = async () => {
      clear();
      const me = (ctl = new AbortController()), used = kind, src = wrap(), T = temp.value, P = topP.value;
      go.textContent = "止める";
      try {
        const model = await ui.wait(desk, M.anyModel(used.v)), { ids } = fit(src), made = [];
        for (const { id } of model.generate(ids, { max: 100, sampler: M.sampler({ temp: T, topP: P }), stop: tok.eos })) {
          if (me.signal.aborted || signal.aborted) break;
          made.push(id);
          out.append(h("span", tok.vocab[id]));
          await M.sleep(24);
        }
        if (signal.aborted || ctl !== me) return;
        log.prepend(h("div", h("p.note", `${used.t} / 温度${fmt.fixed(T, 1)} / top-p ${fmt.fixed(P, 2)}`), h("p", src.replace(/〔資料〕/, "資料：").replace(/〔問〕/, "\n問：").replace(/〔答〕/, "\n答：").trim() + " ", h("b", tok.decode(made.filter((i) => i !== tok.eos))))));
        while (log.children.length > 8) log.lastChild.remove();
        logs.hidden = false;
        const all = [...ids, ...made].slice(0, WINDOW);
        if (all.length > 1) put(inside, peek(model, all));
      } catch (e) { console.error(e); if (ctl === me) put(out, "モデルを読み込めませんでした。もう一度押してください。"); }
      if (ctl === me) { ctl = null; go.textContent = "書かせる"; }
    };

    /** 書いた文の中身: 選んだ位置で、何を予想し、どこを見ていたか */
    function peek(m, ids) {
      const run = m.run(ids, { inspect: true, all: true }), names = ids.map((i) => tok.vocab[i]);
      let at = ids.length - 2, layer = m.cfg.layers - 1, head = 0;
      const chips = h("div"), seen = h("div"), bars = ui.nextBars({ tok, n: 6 }), said = h("p.note"), lens = h("div");
      const paint = () => {
        put(chips, ui.chips(names, { active: at, label: "調べる位置を選ぶ", onPick: (i) => { at = i; paint(); } }));
        const real = ids[at + 1], p = M.softmax(run.all[at]);
        bars.update(p, { hot: real, max: 1 });
        said.textContent = real == null ? "ここが文章の最後です。" : `実際に続いたのは「${names[at + 1]}」で、確率は${fmt.pct(p[real])}でした。`;
        const w = run.att[layer][head][at], mx = Math.max(...w);
        put(seen, ui.chips(names.slice(0, at + 1), { weights: Array.from(w, (v) => v / mx), active: at }));
        put(lens, ui.table(["", "1位", "2位", "3位"], run.resid.map((x, l) => { const q = M.top(M.softmax(m.unembed(x[at])), 3); return [l ? `${l}層目のあと` : "層に入る前", ...q.map(({ id, p: v }) => `${tok.vocab[id]} ${fmt.pct(v, 0)}`)]; })));
      };
      paint();
      return h("section.stack", h("h3", "中をのぞく"), h("p.note", "調べたいトークンを押すと、その位置での計算が出ます。"), h("div.play-chips", chips),
        h("div.split", h("div.group", h("h4", "次のトークンの予想"), bars.el, said), h("div.group", h("h4", "層ごとの途中の予想"), h("div.scroll", lens))),
        h("div.group", h("h4", "前のどこを見ていたか（注意の重み）"), ui.row(ui.seg({ label: "層", options: Array.from({ length: m.cfg.layers }, (_, i) => ({ v: i, t: i + 1 })), value: layer, onChange: (v) => { layer = v; paint(); } }), ui.seg({ label: "ヘッド", options: Array.from({ length: m.cfg.heads }, (_, i) => ({ v: i, t: i + 1 })), value: head, onChange: (v) => { head = v; paint(); } })), seen));
    }

    put(desk, h("div.lab", h("div.play-top", h("div.stack", pick.el, text.el, alert, h("div.row", go), out), h("div.stack", h("p.note", "たとえば"), tries, doc.el, ui.row(temp, topP))), inside));
    setup();
    return h("div.page", M.topBar("play"), h("main", h("div.page-body", h("div.page-head", h("h1", { tabindex: "-1" }, "実験台"), h("p", "豆LLMに、自由に書かせる場所です。知っているのは「豆の村」の16人と、短いお話だけです。"), h("details.more", h("summary", h("b", "豆の村の16人")), h("p", "太郎、花子、健太、美咲、大輔、直子、五郎、千代、次郎、和子、一郎、幸子、正男、洋子、勇太、静香。それぞれに、仕事・飼っている動物・好きな食べ物・住んでいる所などが決まっています。")))), h("div.page-desk", desk), logs));
  };
})((globalThis.Mame ??= {}));
