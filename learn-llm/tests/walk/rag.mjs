// rag「RAGで資料を使わせる」のめあてを済ませる手順 (tests/walk.mjs が使う)

/** 3節の列の数 (rag.js の COUNTS。先に計算した値) が、その場の計算と合うかを、件数 ks で確かめる。違えば、違う所を返す (ページの中で動く) */
export const recount = async (ks) => {
  const M = Mame, { COUNTS, book, searcher } = M.ragCounts, model = await M.model("sft"), list = book(), find = await searcher(list), asks = list.slice(0, 64), bad = [];
  for (const k of ks) for (const order of ["first", "last"]) {
    let ok = 0, miss = 0;
    for (const it of asks) {
      const docs = find.both(it.q).slice(0, k).map((x) => x.it);
      if (order === "last") docs.reverse();
      const { logits } = model.run([M.tok.bos, ...M.tok.encode(M.village.prompt(it.q, docs.map((x) => x.text).join("")))]);
      if (M.argmax(logits) === M.tok.encode(it.want)[0]) ok++; else if (docs.includes(it)) miss++;
      await M.sleep(0);
    }
    if (String([ok, miss]) !== String(COUNTS[order][k - 1])) bad.push(`${k}件 ${order}: 計算 ${[ok, miss]} / 書いてある値 ${COUNTS[order][k - 1]}`);
  }
  return bad;
};

/** 結果の1文に、その言葉が入っているかを確かめる */
const says = async (t, words) => { const x = (await t.page.locator(".card-result").innerText()).replace(/\s+/g, ""); if (!x.includes(words)) throw new Error(`結果の1文に「${words}」がない「${x}」`); };

export default {
  read: {
    none: async (t) => { await t.tap(".l-rag-slip button", 0); }, // 名前を、別の人に書きかえる
    lie: async (t) => { // 名前が違うまま仕事を変えると、名前を戻すように言う。戻すと、書きかえた仕事をそのまま答える
      await t.tap(".l-rag-slip button", 1); await says(t, "名前を正男に戻して");
      for (let i = 0; i < 2; i++) await t.tap(".l-rag-slip button", 0);
    },
  },
  find: {
    twin: async (t) => { for (let i = 0; i < 3; i++) await t.tap(".l-rag-q button", 0); }, // 健太 → 花子 → 太郎 → 山本
    second: async (t) => { // 山本の、好きな食べ物。順位の絵と、結果の1文が合うかも見る
      await t.tap(".l-rag-q button", 1); await says(t, "合わせると2位です。1位は、どちらでも上のほうにいた、本山の文です。");
      const x = await t.page.locator(".l-rag-ranks").getAttribute("aria-label"), want = "答えの文は、キーワード検索で7位、ベクトル検索で1位、合わせると2位。本山の文は、キーワード検索で1位、ベクトル検索で2位、合わせると1位。";
      if (!x.includes(want)) throw new Error(`順位の絵が、結果の文と合わない「${x}」`);
    },
  },
  count: {
    turn: async (t) => { await t.tap(".l-rag-col", 9); await says(t, "10件では、"); for (const i of [4, 7]) await t.tap(".l-rag-col", i); }, // はじめに選ばれている列を押しても、結果が出る
    fall: async (t) => { for (const k of ["Home", "End", "ArrowLeft"]) await t.page.locator(".l-rag-cols").press(k); await says(t, "9件では、"); }, // キーだけで、9件を選ぶ
    order: async (t) => {
      const w = t.page.viewportSize().width;
      if (w === 720) { await t.tap(".l-rag-col", 8); await t.tap("button.l-rag-pages"); await t.tap(".l-rag-col", 9); } // 9件のまま逆にしてから、10件へ移っても済む
      else await t.tap("button.l-rag-pages");
      if (w !== 1280) return; // 列の数の照合は、10秒ほどかかるので、1280×800 のときだけ
      const bad = await t.page.evaluate(`(${recount})([10])`);
      if (bad.length) throw new Error("列の数が、計算と合わない " + bad.join("、"));
    },
  },
  fix: {
    all: async (t) => { // 1件目は、違う段を押してから、切れた段を押す。残りの3件も通す
      const cell = (lane, stage) => t.tap(`.l-rag-lane:nth-child(${lane + 2}) .l-rag-cell`, stage);
      await cell(0, 2); await cell(0, 1); await cell(1, 2); await cell(3, 1); await cell(4, 2);
    },
  },
};
