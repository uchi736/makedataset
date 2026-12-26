// prompt「プロンプトを設計する」のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  shot: {
    all: async (t) => { for (const k of [0, 1, 2]) await t.tap("button.l-prompt-line", k); }, // 言い切りの例を3つ置く
    back: async (t) => { await t.tap("button.l-prompt-line", 3); }, // 問いの形の例を、すぐ上に置く
  },
  narrow: {
    mask: async (t) => { for (const k of ["何", "猫", "画家"]) await t.tap(`button.l-prompt-chip:has(b:text-is("${k}"))`); }, // 食べ物ではない3枚を、選べなくする
    fill: async (t) => { for (const k of [6, 7]) await t.tap("button.l-prompt-who", k); }, // ばつのある2人に、紹介文を渡す
  },
  story: {
    line: async (t) => { await t.tap("button.l-prompt-slot", 1); }, // 「山へ行く」を書き足す
    loose: async (t) => { await t.tap("button.l-prompt-word", 18); }, // 相手の段の、3本目
  },
  parts: {
    only: async (t) => { for (const k of [1, 2, 3, 4]) await t.tap("button.l-prompt-plate", k); }, // 分け方・例・答えの形・読む範囲
    idle: async (t) => { await t.tap("button.l-prompt-plate", 0); }, // 念押しを外す
    else: async (t) => { await t.tap("button.l-prompt-plate", 2); }, // 例外の扱い
  },
  repair: {
    fix: async (t) => { for (const k of [1, 0, 2]) { await t.tap("button.l-prompt-bit", k); if (k !== 2) await t.tap(".card-tools button", 0); } }, // 会議のメモ・椅子の重さ・注文メール
    mine: async (t) => { await t.type("textarea.l-prompt-own", "会議の案内メールを書いて。"); await t.tap("button.l-prompt-add", 0); await t.tap(".card-tools button", 0); await t.wait(300); if (await t.page.locator("dialog.leaf[open]").count()) await t.page.locator("dialog.leaf .close").click(); }, // 写せない所では、文を選んだ紙が開く
  },
};
