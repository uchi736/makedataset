/* 章立て。題名・問い・目安の分数。絵は js/app/thumbs.js、本文は js/lessons/<id>.js に置き、開いたときに読み込む。 */
(function (M) {
  "use strict";
  /** 章。min は目安の分数、n は節の数、words は、目次で章を探す手がかりになる、世の中の言葉 (3つまで)、quiz は確認テストの問題の名前 (n と quiz は、章の中身と合っているかを試験で確かめる) */
  const L = (id, title, q, min, n, words, quiz) => ({ id, title, q, min, n, words, quiz: quiz.split(" ") });
  /* 部。who は、だれ向けか。章の番号は、ここの並びから自動で付く (本文では [[ch:id]] か [[no:id]] と書く) */
  M.course = [
    { title: "はじめに", who: "だれもが、ここから", lead: "豆LLMをさわって、LLMが何をしている機械なのかを知ります。", lessons: [
      L("next", "次のトークンを当てる", "LLMは何を計算しているのか", 15, 5, ["LLM", "トークン", "確率"], "output loop context true"),
    ] },
    { title: "使いこなす", who: "仕事や勉強で、LLMを使っている人へ", lead: "ねらった答えを引き出し、間違いに気づけるようになります。", lessons: [
      L("prompt", "プロンプトを設計する", "何をどこまで書けば、ねらった答えになるのか", 20, 5, ["プロンプト", "構造化出力"], "line schema blank add"),
      L("window", "コンテキストウィンドウ", "長い会話で、なぜ忘れるのか。なぜ高くなるのか", 15, 4, ["コンテキスト", "入力トークン"], "thanks doc move rules"),
      L("halluc", "ハルシネーション", "知らないことを、なぜ自信ありげに答えるのか", 15, 4, ["ハルシネーション", "根拠付け"], "choose rare cite line"),
      L("rag", "RAGで資料を使わせる", "手元の文書に答えさせるには、何が要るのか", 15, 4, ["RAG", "ベクトル検索"], "old way code near"),
      L("agent", "ツールとエージェント", "調べて実行するモデルは、どう動くのか", 20, 4, ["エージェント", "ツール", "MCP"], "flow long fence resume"),
      L("reason", "考えてから答える", "途中を書かせると、なぜ正解が増えるのか", 15, 4, ["推論モデル", "思考の連鎖"], "carry split cost work"),
      L("care", "入れてよい情報、使ってよい答え", "何を入れて、答えをどこまで使ってよいか", 15, 4, ["情報の扱い", "プライバシー"], "gate erase boss check"),
    ] },
    { title: "中身を見る", who: "仕組みを知りたい人へ", lead: "豆LLMを分解して、文章が書かれるまでをたどります。", lessons: [
      L("token", "トークンに切り分ける", "LLMは、文章を何で数えているのか", 25, 6, ["トークナイザー", "BPE"], "price cutting photo work"),
      L("embed", "埋め込みで言葉を数にする", "意味の近さを、どうやって数にするのか", 15, 5, ["埋め込み", "ベクトル"], "angle hole search read"),
      L("attn", "注意機構で前を見る", "長い文のつじつまを、どう合わせるのか", 20, 5, ["注意機構", "ヘッド"], "clue names strings reason"),
      L("layers", "層を重ねるTransformer", "知識はどこにしまわれているのか", 20, 5, ["Transformer", "MLP"], "lens roles shelf erase"),
      L("sample", "サンプリングと温度", "同じ質問で、なぜ答えが変わるのか", 15, 4, ["サンプリング", "温度"], "which again same guard"),
    ] },
    { title: "育てる", who: "モデルの作り方を知りたい人へ", lead: "でたらめな数の集まりが、質問に答えるようになるまでを追います。", lessons: [
      L("train", "間違いから学ぶ", "数の集まりが、どうやって言葉を覚えるのか", 20, 4, ["損失", "事前学習"], "rest cycle client mix"),
      L("scale", "規模とデータ", "モデルを大きくすると、何が増えるのか", 20, 6, ["パラメーター数", "スケーリング則"], "left memo grow pick"),
      L("chat", "指示学習と会話", "続きを書く機械が、なぜ質問に答えるのか", 15, 4, ["指示学習", "システムプロンプト"], "gain graded second local"),
      L("prefer", "好みと方針を教える", "「よい答え」を、だれが決め、どう伝えるのか", 15, 4, ["RLHF", "報酬モデル"], "count flow button ways"),
      L("lora", "ファインチューニング", "自分用に育て直すには、何を変えればよいのか", 15, 4, ["ファインチューニング", "LoRA"], "village undo consult tools"),
    ] },
    { title: "測って選ぶ", who: "モデルを選ぶ人、仕組みを作る人へ", lead: "速さ・費用・正しさを、自分で測って決められるようになります。", lessons: [
      L("speed", "速さと費用を見積もる", "速さと費用は、何で決まるのか", 20, 5, ["量子化", "推論", "GPU"], "area order total compare"),
      L("eval", "評価して選ぶ", "どちらのモデルがよいか、何問で言い切れるのか", 15, 5, ["評価", "ベンチマーク"], "twenty make habit choose"),
    ] },
  ];
  M.flat = M.course.flatMap((p, i) => p.lessons.map((l) => ({ ...l, part: i })));
  M.meta = (id) => M.flat.find((l) => l.id === id);
  /** 章の番号。M.no("chat") は 14 のような数、M.ch("chat") は "14章" */
  M.no = (id) => M.flat.findIndex((l) => l.id === id) + 1;
  M.ch = (id) => (M.no(id) ? M.no(id) + "章" : "");
  /** その問題 ("next/output" など) が、いまの教材にあるか。前の版で解いた問題の記録は、あっても数えない */
  M.knows = (card) => { const [id, q] = card.split("/"); return !!M.meta(id)?.quiz.includes(q); };
  /** 章の題。狭い所で2行になるときは、言葉の切れ目で折る */
  M.fold = (title) => title.split(/(?<=[のをでと、]|から|重ねる|して|トークンに|コンテキスト|ファイン)(?=.)/).flatMap((t) => [t, M.h("wbr")]);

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
