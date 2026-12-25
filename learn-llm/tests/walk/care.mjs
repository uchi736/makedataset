// care「入れてよい情報、使ってよい答え」のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  path: {
    ways: async (t) => { // 仕事向け → API → 個人向けで設定を切る
      await t.tap("button.l-care-door", 1); await t.wait(1200);
      await t.tap("button.l-care-door", 2); await t.wait(1200);
      await t.tap("button.l-care-stop"); await t.wait(1200);
    },
  },
  trace: { // 8枚 (出る) と、4枚 (出ない)
    out: async (t) => { await t.tap("button.l-care-col", 4); await t.until(".card-result p", 10000); },
    edge: async (t) => { await t.tap("button.l-care-col", 3); await t.until(".card-result p", 10000); },
  },
  before: {
    three: async (t) => { // 通帳は②、チラシは止まらない、友人の悩みは③
      await t.tap("button.l-care-toll", 1); await t.until(".card-result p", 6000);
      await t.tap("button.l-care-tab", 1); await t.tap("button.l-care-toll", 3); await t.until(".card-result p", 6000);
      await t.tap("button.l-care-tab", 2); await t.tap("button.l-care-toll", 2); await t.until(".card-result p", 6000);
    },
    mask: async (t) => { for (const w of ["田中さん", "まめ小学校", "000-1234"]) await t.tap(`button.l-care-word[data-w="${w}"]`); },
  },
  after: { // 1つめ (12人) は、前のカードで見つけている。使える所 (決まり文句) も1つ押してから、残りの2つ (よその広告と同じ言葉、Bさん)
    marks: async (t) => { await t.tap('button.l-care-line[data-l="call"]'); await t.tap('button.l-care-line[data-l="head"]'); await t.tap('button.l-care-line[data-l="who"]'); },
  },
};
