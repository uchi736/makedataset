// 「間違いから学ぶ」の、めあての済ませ方。書き方は tests/walk.mjs の冒頭
const PULL = ".l-train-odds input", TRACE = ".l-train-city input", CUT = "input[aria-label=学習データの切れ目]", BACK = "input[aria-label=見る回]", RATE = "input[aria-label=学習率]";
export default {
  loss: {
    half: async (t) => { await t.drag(PULL, 5); await t.wait(500); },
    one: async (t) => { await t.drag(PULL, 80); await t.wait(500); await t.drag(PULL, 50); },
    taro: async (t) => { await t.drag(TRACE, 62.5); await t.wait(450); await t.drag(TRACE, 12.5); await t.wait(450); await t.drag(TRACE, 62.5); }, // 札は17枚。10番目と2番目が「太郎」
    place: async (t) => { await t.drag(TRACE, 25); },
  },
  slope: {
    fast: async (t) => { await t.drag(RATE, 25); await t.wait(400); await t.drag(RATE, 50); },
    over: async (t) => { await t.drag(RATE, 100); },
    ten: async (t) => { await t.drag(CUT, 86); }, // 切れ目は30%〜100%。86 で90%になる
    zero: async (t) => { await t.drag(CUT, 100); },
  },
  grow: {
    flat: async (t) => { await t.until(BACK + ":enabled", 60000); await t.drag(BACK, 27); }, // 縦線は、300回の学習が済むと引ける
    second: async (t) => { await t.until(BACK + ":enabled", 60000); await t.drag(BACK, 57); },
  },
  record: {
    swap: async (t) => { await t.tap(".l-train-year", 1); await t.wait(300); await t.tap(".l-train-year", 2); },
    fit: async (t) => { await t.tap(".l-train-year", 3); },
    late: async (t) => { await t.tap(".l-train-row", 0); await t.tap(".l-train-row", 1); await t.wait(200); await t.tap(".l-train-row", 2); },
    none: async (t) => { await t.tap(".l-train-row", 3); },
  },
};
