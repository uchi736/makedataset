/* 章立て。題名・問い・目安の分数・絵。本文は js/lessons/<id>.js に置き、開いたときに読み込む。 */
(function (M) {
  "use strict";
  // 絵は 48×48。a=藍の線 b=朱の線 A=藍の面 B=朱の面 p=紙の色の面
  const I = {
    next: '<path class="a" d="M4 37h40"/><rect class="A" x="4" y="18" width="9" height="13" rx="1.5"/><rect class="A" x="15" y="18" width="9" height="13" rx="1.5"/><rect class="b dash" x="27" y="16" width="16" height="17" rx="2"/><path class="b" d="M35 21v7m-3.5-3.5h7"/>',
    token: '<rect class="A" x="3" y="17" width="14" height="14" rx="1.5"/><rect class="A" x="20" y="17" width="7" height="14" rx="1.5"/><rect class="A" x="30" y="17" width="15" height="14" rx="1.5"/><path class="b dash" d="M18.5 9v30M28.5 9v30"/>',
    embed: '<path class="a" d="M8 6v34h34"/><circle class="A" cx="17" cy="17" r="3.4"/><circle class="A" cx="23" cy="12" r="3.4"/><circle class="A" cx="25" cy="21" r="3.4"/><circle class="B" cx="34" cy="31" r="3.4"/><circle class="B" cx="28" cy="34" r="3.4"/>',
    attn: '<path class="b" d="M40 32C38 8 10 8 8 32"/><path class="b thin" d="M40 32C38 18 26 18 24 32"/><circle class="A" cx="8" cy="36" r="3.6"/><circle class="A" cx="18.5" cy="36" r="3.6"/><circle class="A" cx="29" cy="36" r="3.6"/><circle class="B" cx="40" cy="36" r="3.6"/>',
    layers: '<path class="A" d="M24 27l18 7-18 7-18-7z"/><path class="p" d="M24 18l18 7-18 7-18-7z"/><path class="a" d="M24 18l18 7-18 7-18-7z"/><path class="p" d="M24 8l18 7-18 7-18-7z"/><path class="b" d="M24 8l18 7-18 7-18-7z"/>',
    sample: '<path class="a" d="M5 40h38"/><rect class="A" x="8" y="26" width="6" height="12" rx="1"/><rect class="B" x="17" y="10" width="6" height="28" rx="1"/><rect class="A" x="26" y="20" width="6" height="18" rx="1"/><rect class="A" x="35" y="31" width="6" height="7" rx="1"/>',
    train: '<path class="a" d="M7 6v35h35"/><path class="b" d="M11 10c4 18 11 23 28 25"/><circle class="B" cx="39" cy="35" r="3.6"/>',
    scale: '<circle class="A" cx="8" cy="34" r="4"/><circle class="a" cx="20" cy="30" r="8"/><circle class="b" cx="34" cy="22" r="12"/>',
    chat: '<path class="A" d="M5 9h24a2 2 0 012 2v11a2 2 0 01-2 2H15l-6 6v-6H5a2 2 0 01-2-2V11a2 2 0 012-2z"/><path class="p" d="M19 22h24a2 2 0 012 2v10a2 2 0 01-2 2h-3v6l-6-6H19a2 2 0 01-2-2V24a2 2 0 012-2z"/><path class="b" d="M19 22h24a2 2 0 012 2v10a2 2 0 01-2 2h-3v6l-6-6H19a2 2 0 01-2-2V24a2 2 0 012-2z"/>',
    prefer: '<rect class="a" x="5" y="13" width="15" height="21" rx="2"/><path class="a thin" d="M9 20h7M9 25h7"/><rect class="A" x="28" y="13" width="13" height="21" rx="2"/><ellipse class="b" cx="34.5" cy="23.5" rx="12" ry="16"/>',
    lora: '<rect class="A" x="4" y="9" width="24" height="30" rx="2"/><path class="a" d="M32.5 24h5M35 21.500v5"/><rect class="B" x="40" y="9" width="4" height="30" rx="1"/>',
    prompt: '<path class="a" d="M10 5h20l8 8v30H10z"/><path class="a" d="M30 5v8h8"/><path class="a thin" d="M16 21h16M16 35h10"/><path class="b" d="M16 28h16"/>',
    window: '<path class="a thin" d="M10 7h22M10 13h17"/><rect class="b" x="4" y="19" width="40" height="24" rx="2"/><path class="a" d="M10 26h26M10 31h20M10 36h24"/>',
    halluc: '<path class="a" d="M7 7h34a3 3 0 013 3v20a3 3 0 01-3 3H22l-9 9v-9H7a3 3 0 01-3-3V10a3 3 0 013-3z"/><path class="b" d="M19.5 15.500c0-6 9.5-6 9.5-.5 0 4-4.8 4-4.8 7.5"/><circle class="B" cx="24.2" cy="27.5" r="1.8"/>',
    rag: '<path class="a" d="M7 5h20v28H7z"/><path class="a thin" d="M12 12h10M12 18h10M12 24h6"/><circle class="p" cx="31" cy="27" r="9"/><circle class="b" cx="31" cy="27" r="9"/><path class="b" d="M37.5 33.500l7 8"/>',
    agent: '<path class="a" d="M38 17A16 16 0 109 30"/><path class="a" d="M39 7v11H28"/><path class="a" d="M10 31a16 16 0 0029-1"/><rect class="B" x="18" y="18" width="12" height="12" rx="2"/>',
    reason: '<path class="a" d="M4 41h9v-8h9v-8h9v-8h13"/><path class="b" d="M37 17V5l8 3.500L37 12"/>',
    speed: '<circle class="a" cx="24" cy="27" r="16"/><path class="a" d="M20 5h8M24 5v6"/><path class="b" d="M24 27l8-9"/><circle class="B" cx="24" cy="27" r="2.6"/>',
    eval: '<rect class="a" x="3" y="22" width="42" height="15" rx="2"/><path class="a thin" d="M10 22v6M16 22v9M22 22v6M28 22v9M34 22v6M40 22v9"/><path class="B" d="M28 18l-5-9h10z"/>',
  };
  const L = (id, title, q, min) => ({ id, title, q, min, icon: I[id] });
  M.course = [
    { title: "中身を見る", lead: "文章が書かれる仕組みを、豆LLMを分解しながら順にたどります。", lessons: [
      L("next", "次のトークンを当てる", "LLMは何を計算しているのか", 15),
      L("token", "文章を切り分ける", "なぜ文字数を数えるのが苦手なのか", 15),
      L("embed", "言葉を座標に置く", "意味の近さを、どうやって数にするのか", 15),
      L("attn", "前の言葉を見に行く", "長い文のつじつまを、どう合わせるのか", 16),
      L("layers", "層を重ねる", "知識はどこにしまわれているのか", 16),
      L("sample", "一片を選ぶ", "温度を変えると、何が変わるのか", 13),
    ] },
    { title: "育てる", lead: "でたらめな数の集まりが、言葉を覚え、質問に答えるようになるまでを追います。", lessons: [
      L("train", "間違いから学ぶ", "数の集まりが、どうやって言葉を覚えるのか", 13),
      L("scale", "大きくすると賢くなる", "大きさとデータを、どうつり合わせるのか", 16),
      L("chat", "答える相手にする", "続きを書く機械が、なぜ質問に答えるのか", 13),
      L("prefer", "好みを教える", "「よい答え」を、どう伝えるのか", 13),
      L("lora", "小さな差分で育てる", "自分用に育て直すには、何を変えればよいのか", 12),
    ] },
    { title: "使う", lead: "仕事で使うときに効く考え方を、うまくいかない例も含めて試します。", lessons: [
      L("prompt", "頼み方を設計する", "何をどこまで書けば、ねらった答えになるのか", 15),
      L("window", "文脈の窓", "長い会話で、なぜ忘れるのか。なぜ高くなるのか", 13),
      L("halluc", "もっともらしい間違い", "知らないことを、なぜ自信ありげに答えるのか", 14),
      L("rag", "資料を渡して答えさせる", "手元の文書に答えさせるには、何が要るのか", 14),
      L("agent", "道具を使わせる", "調べて実行するモデルは、どう動くのか", 13),
    ] },
    { title: "動かして確かめる", lead: "正確さ・速さ・費用を、自分で測って判断できるようにします。", lessons: [
      L("reason", "考えてから答える", "途中を書かせると、なぜ正解が増えるのか", 13),
      L("speed", "速く・軽く動かす", "GPUのメモリは、何に使われているのか", 14),
      L("eval", "測って選ぶ", "どちらのモデルがよいか、何問で言い切れるのか", 14),
    ] },
  ];
  M.flat = M.course.flatMap((p, i) => p.lessons.map((l) => ({ ...l, part: i })));
  M.meta = (id) => M.flat.find((l) => l.id === id);
  M.icon = (id, cls = "") => { const el = M.s("svg", { class: "icon " + cls, viewBox: "0 0 48 48", "aria-hidden": "true" }); el.innerHTML = I[id]; return el; };

  /* ------------------------------------------------ 必要になったときに読み込む */
  const base = document.currentScript.src.replace(/app\/course\.js.*$/, "");
  const jobs = new Map();
  M.load = (path) => {
    if (!jobs.has(path)) jobs.set(path, new Promise((ok, ng) => {
      const el = document.createElement("script");
      el.src = base + path;
      el.onload = ok;
      el.onerror = () => { jobs.delete(path); el.remove(); ng(new Error(path + " を読み込めませんでした")); };
      document.head.append(el);
    }));
    return jobs.get(path);
  };
  const defs = {};
  M.lesson = (id, def) => { defs[id] = def; };
  M.lessonDef = async (id) => { if (!defs[id]) await M.load(`lessons/${id}.js`); return defs[id]; };

  const models = {};
  /** 学習済みのモデル。"base"=続きを書くだけ "sft"=質問に答える "step600"=学習の途中 など */
  M.model = (name) => (models[name] ??= M.load(`data/w-${name}.js`).then(() => { const m = M.unpack(M.data["w-" + name]); delete M.data["w-" + name]; return m; }, (e) => { delete models[name]; throw e; }));
  /** 訓練のときに取った記録 (損失の推移、途中の文章、測定結果) */
  M.records = () => M.load("data/records.js").then(() => M.data.records);
  let tok;
  Object.defineProperty(M, "tok", { get: () => (tok ??= new M.Tokenizer(M.data.tokenizer)) });
})((globalThis.Mame ??= {}));
