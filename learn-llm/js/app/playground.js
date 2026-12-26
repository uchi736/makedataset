/* 実験台: 豆LLM に自由に書かせ、設定を変え、書いた言葉を押して中をのぞく。
   画面は1枚の図: 渡す (文と資料) → 豆LLM (モデルと選び方の設定) → 返る (書いた文)。 */
(function (M) {
  "use strict";
  const { h, put, ui, fmt, fig } = M;
  const STEPS = [60, 200, 600, 2000];
  const MODELS = [
    { v: "sft", t: "指示学習のあと", ask: true, tip: "[[sft|指示学習]]をしたので、質問に答えます。" },
    { v: "base", t: "事前学習だけ", tip: "[[pretraining|事前学習]]だけなので、渡した文の続きを書きます。" },
    { v: "samurai", t: "侍の口調にした", ask: true, tip: "[[lora|LoRA]]の差分を足して、口調を変えました。" },
    ...STEPS.map((n) => ({ v: "step" + n, t: `学習の途中（${fmt.int(n)}回）`, tip: `[[pretraining|事前学習]]を、${fmt.int(n)}回で止めました。` })),
  ];
  const DOC = "五郎は農家です。静香の家は海の近くにあります。";
  /** 例。[札の字, 読ませる文, 資料] */
  const TRY = {
    ask: [["太郎の仕事", "太郎の仕事は何ですか。"], ["豆LLMが知らない人", "正男が飼っている動物は何ですか。"], ["きつねのお話", "きつねが川へ行くお話を書いてください。"], ["あいさつ", "こんにちは。"], ["資料を渡して聞く", "五郎の仕事は何ですか。", DOC]],
    free: [["ある日、太郎は", "ある日、太郎は"], ["雨の日の美咲", "雨の日、美咲は市場へ行きました。"], ["太郎の仕事は", "太郎の仕事は"], ["きつねは", "きつねは"]],
  };
  const WINDOW = 128, ROOM = 28; // 豆LLM の文脈の長さと、答えのためにあけておく長さ
  const VILLAGE = ["太郎", "花子", "健太", "美咲", "大輔", "直子", "五郎", "千代", "次郎", "和子", "一郎", "幸子"], STRANGERS = ["正男", "洋子", "勇太", "静香"];

  /** 使えるモデル。侍だけは、指示学習のモデルに差分を足して作る */
  M.anyModel = async (name) => {
    if (name !== "samurai") return M.model(name);
    const [sft, lora] = await Promise.all([M.model("sft"), M.model("samurai")]);
    return (M._samurai ??= sft.withLora(lora, 1));
  };

  M.pages.play = async (_, scr) => {
    const { signal } = scr, tok = M.tok;
    // 選んだモデルは、読み直しても引き継ぐ。欄の文だけが戻ると、「続きを書く」ための書き出しが「質問」の欄に入ってしまう
    let kind = MODELS.find((m) => m.v === scr.kept?.more?.model) || MODELS[0], ctl = null;
    scr.more = () => ({ model: kind.v });

    /* ---- 渡す */
    const text = ui.text({ label: "", rows: 1, onInput: () => warn() }), label = text.el.querySelector("label");
    const doc = ui.text({ label: "渡す資料", rows: 2, placeholder: "例：" + DOC, onInput: () => { if (doc.value) showDoc(true); warn(); } });
    const tries = h("div.pl-try", { role: "group", "aria-label": "例文" }), alert = h("p.note", { role: "status" });
    const docKey = fig.push("資料も渡す", () => { showDoc(doc.el.hidden); if (!doc.el.hidden) doc.input.focus({ preventScroll: true }); }, { quiet: true });
    const showDoc = (on) => { on &&= !!kind.ask; if (!on) doc.set(""); doc.el.hidden = !on; docKey.querySelector("span").textContent = on ? "資料を外す" : "資料も渡す"; docKey.setAttribute("aria-expanded", String(on)); };

    /* ---- 豆LLM */
    const pick = ui.select({ label: "モデル", options: MODELS, value: kind.v, onChange: (v) => { const was = kind; kind = MODELS.find((m) => m.v === v); if (!was.ask === !kind.ask) { ready(); warn(); } else setup(); } }); // 質問どうし、書き出しどうしなら、打った文を残す。同じ文で、モデルを比べられる
    const temp = ui.slider({ label: "温度", min: 0, max: 2, step: 0.1, value: 0.7, show: (v) => (v ? fmt.fixed(v, 1) : "いつも1位") });
    const topP = ui.slider({ label: "top-p", min: 0.1, max: 1, step: 0.05, value: 1, show: (v) => fmt.fixed(v, 2) });
    const tip = h("p"), box = h("div.pl-box", h("p.pl-name", M.bean(), "豆LLM"), pick.el, h("div.pl-dials", tip, temp.el, topP.el, h("p", { html: M.rich("[[temperature|温度]]も[[topp|top-p]]も、低いほど、いつも同じ答えに近づきます。") })));
    const go = fig.push("書かせる", () => (ctl ? ctl.abort() : write()), { fill: true });
    const goLabel = (t) => { go.querySelector("span").textContent = t; };

    /* ---- 返る */
    const paper = h("div.pl-paper", { "aria-live": "off" }), said = h("p.sr", { role: "status" }), inside = h("div.pl-inside");
    const back = h("section.stage-sheet.pl-out", h("p.pl-label", fig.tag("返る"), h("span", "豆LLMが書いた文")), paper, said, inside);
    const blank = () => put(paper, h("p.pl-wait", fig.blank({ text: "？" }), h("span", "まだ何も書いていません")));

    /* ---- これまでの結果 */
    const past = [], sheets = fig.papers({ cols: 1, lines: 3, label: "これまでの結果", onPick: (i) => load(past[i]) }), logs = h("section.pl-log", { hidden: true }, h("h2", "これまでの結果"), h("p.note", "押すと、そのときの文と設定に戻ります。"), sheets.el);

    const wrap = () => (kind.ask ? (doc.value.trim() ? "〔資料〕" + doc.value.trim() : "") + "〔問〕" + text.value.trim() + "〔答〕" : text.value);
    /** コンテキストウィンドウに入る分だけを、後ろから取る。答えを書く場所を ROOM トークンあけておく */
    const fit = (src) => { const all = tok.encode(src), max = WINDOW - ROOM; return { ids: [tok.bos, ...all.slice(-max)], lost: Math.max(0, all.length - max) }; };
    const warn = () => {
      const bad = [...new Set([...tok.unknown(wrap())])], { lost } = fit(wrap());
      put(alert,
        bad.length > 0 && h("span", `豆LLMの語彙にない文字があります：${bad.slice(0, 12).join(" ")}。知らない字を表す印〔未知〕に置きかわります。`),
        lost > 0 && h("span", `長すぎるので、はじめの${lost}トークンは、コンテキストウィンドウに入りません。`));
    };
    /** 書きかけを止めて、返る側を空にする。止められた側の書き手は、あとから画面に触らない */
    const clear = () => { ctl?.abort(); ctl = null; goLabel("書かせる"); blank(); put(inside); said.textContent = ""; };
    const ready = () => {
      clear();
      label.textContent = kind.ask ? "質問やお願い" : "書き出し";
      docKey.hidden = !kind.ask; tip.innerHTML = M.rich(kind.tip);
      put(tries, (kind.ask ? TRY.ask : TRY.free).map(([name, t, d = ""]) => h("button.pl-eg", { type: "button", onclick: () => { text.set(t); doc.set(d); showDoc(!!d); warn(); write(); } }, name)));
    };
    const setup = () => { ready(); showDoc(false); text.set((kind.ask ? TRY.ask : TRY.free)[0][1]); warn(); };
    const load = (r) => {
      kind = MODELS.find((m) => m.v === r.model); pick.set(kind.v);
      ready(); text.set(r.text); doc.set(r.doc); showDoc(!!r.doc); temp.set(r.T); topP.set(r.P); warn();
      M.show(go, "center"); go.focus({ preventScroll: true });
    };

    const names = (ids) => ids.map((i) => tok.vocab[i]);
    /** 書かせる。look: 真なら、返る側が画面の外にあるときに、見える所まで送る */
    const write = async (look = true) => {
      clear();
      if (look && back.getBoundingClientRect().top > innerHeight * 0.55) M.show(back, "start");
      const me = (ctl = new AbortController()), set = { model: kind.v, name: kind.t, text: text.value.trim(), doc: doc.value.trim(), T: temp.value, P: topP.value }, src = wrap();
      goLabel("止める");
      try {
        const model = await ui.wait(paper, M.anyModel(set.model)), { ids } = fit(src), made = [];
        if (ctl !== me) return; // 読み込みを待つあいだに、別の文を頼まれた
        const row = h("div.chips"); put(paper, row);
        row.append(...ui.chips(names(ids).slice(1)).children);
        for (const { id } of model.generate(ids, { max: 100, sampler: M.sampler({ temp: set.T, topP: set.P }), stop: tok.eos })) {
          if (me.signal.aborted || signal.aborted) break;
          made.push(id);
          row.append(...ui.chips(names([id]), { fresh: 0 }).children);
          paper.scrollTop = paper.scrollHeight;
          await M.sleep(24);
        }
        if (signal.aborted || ctl !== me) return;
        const out = tok.decode(made.filter((i) => i !== tok.eos));
        said.textContent = `豆LLMの答え：${out || "（何も書きませんでした）"}`;
        past.unshift({ ...set, out }); past.length = Math.min(past.length, 8);
        sheets.set(past.map((r) => ({ name: r.name, note: `温度${fmt.fixed(r.T, 1)}・top-p ${fmt.fixed(r.P, 2)}`, text: [`${r.doc ? "資料：" + r.doc + " " : ""}${r.text} `, h("mark", r.out)] })));
        logs.hidden = false;
        const all = [...ids, ...made].slice(0, WINDOW);
        if (all.length > ids.length) peek(model, all, ids.length, set);
      } catch (e) { console.error(e); if (ctl === me) put(paper, h("p", "モデルを読み込めませんでした。もう一度押してください。")); }
      if (ctl === me) { ctl = null; goLabel("書かせる"); }
    };

    /** 書いた文の中身。押した言葉を書く瞬間に、前のどこを見て、何を予想していたか。from: ここから後ろが、豆LLMの書いた言葉 */
    function peek(m, ids, from, { T, P }) {
      const run = m.run(ids, { inspect: true, all: true }), list = names(ids), L = m.cfg.layers, H = m.cfg.heads, fresh = list.map((_, i) => i).filter((i) => i >= from);
      let i = from, layer = L - 1, head = -1; // 押した言葉 i は、1つ前の位置の計算で選ばれた。head が -1 なら、全部のヘッドの平均
      const bars = fig.bars({ tok, n: 5 }), rank = h("p.pl-said", { role: "status" }), was = h("small", { hidden: true }, "縦の線は、設定をかける前"), lens = h("div.pl-lens", { role: "list", "aria-label": "層ごとの、いちばんの予想" });
      const shade = (at) => { const w = new Float64Array(at + 1); for (let k = 0; k < H; k++) if (head < 0 || head === k) for (let j = 0; j <= at; j++) w[j] += run.att[layer][k][at][j]; const top = Math.max(...w); return Array.from(w, (v) => v / top); };
      const paint = () => {
        const at = i - 1, raw = M.softmax(run.all[at]), p = T > 0 ? M.filter(M.softmax(run.all[at], T), { topP: P }).map((v, k) => v + raw[k] * 1e-9) : raw, mine = i >= from, no = raw.reduce((n, v) => n + (v > raw[ids[i]]), 1), y = paper.scrollTop;
        put(paper, ui.chips(list, { active: i, weights: shade(at), fresh, off: (k) => k > i, label: "調べる言葉を選ぶ", onPick: (k) => { if (!k) return; i = k; paint(); } }));
        paper.scrollTop = y;
        paper.querySelector(".chip").disabled = true; // 〔始〕の前には何もないので、選べない
        bars.update(mine ? p : raw, { hot: ids[i], was: mine ? raw : null });
        was.hidden = !bars.el.querySelector(".f-bar-track b:not([hidden])");
        put(rank, mine ? "豆LLMが選んだ" : "あなたが渡した", h("b", `「${list[i]}」`), `は、${no}位（${fig.pct((mine ? p : raw)[ids[i]])}）の予想でした。`);
        put(lens, run.resid.map((x, l) => { const [b] = M.top(M.softmax(m.unembed(x[at])), 1); return h("div", { role: "listitem", class: b.id === ids[i] ? "hot" : null }, h("span", l ? `${l}層目` : "層の前"), fig.tk(tok.vocab[b.id], "sm"), h("span.f-bar-track", h("i", { style: { width: b.p * 100 + "%" } })), h("span.f-bar-val", fmt.pct(b.p, 0))); }));
      };
      const seg = (name, opts, value, on) => ui.seg({ label: name, options: opts, value, onChange: (v) => { on(v); paint(); } });
      put(inside,
        h("div.pl-att",
          h("p.pl-hint", { html: M.rich("札を押すと、それを書いた瞬間が開きます。濃い札ほど、選んだ[[layer|層]]と[[head|ヘッド]]が、強く見ていた所です。") }),
          seg("層", Array.from({ length: L }, (_, k) => ({ v: k, t: k + 1 })), layer, (v) => { layer = v; }).el,
          seg("ヘッド", [{ v: -1, t: "平均" }, ...Array.from({ length: H }, (_, k) => ({ v: k, t: k + 1 }))], head, (v) => { head = v; }).el),
        rank,
        h("div.pl-two",
          h("div.pl-part", h("p.pl-label", "次の予想", was), bars.el),
          h("div.pl-part", h("p.pl-label", "層を通るたびの1位"), lens)));
      paint();
    }

    setup();
    if (!scr.kept) write(false); // 開いたときから、図が動いているように。読み直しのときは、打ちかけの文が戻るのを待つ
    return h("div.page", M.topBar("play"), h("main", h("div.page-body.pl",
      h("div.page-head", h("h1", { tabindex: "-1" }, "実験台"), h("p", "豆LLMに、自由に書かせる場所です。")),
      h("div.pl-bench",
        h("section.stage-sheet.pl-in",
          h("div.pl-label", fig.tag("渡す"), label, docKey), text.el, tries, doc.el, alert,
          h("div.pl-down", { "aria-hidden": "true" }, fig.arrow({ seed: "pl-a", tone: "ai" })), box, go),
        back),
      logs,
      h("details.more", h("summary", h("b", "豆LLMが知っていること")), h("p", `「豆の村」の12人（${VILLAGE.join("、")}）の、仕事・動物・好物・家の場所と、短いお話の書き方です。${STRANGERS.join("、")}の4人は、名前しか知りません。`)))));
  };
})((globalThis.Mame ??= {}));
