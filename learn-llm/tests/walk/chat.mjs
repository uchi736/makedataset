// 「指示学習と会話」の、めあての済ませ方。書き方は tests/walk.mjs の冒頭
const CUT = "button.l-chat-w"; // 仕事 / は / 何 / ですか / 。
const PEN = "button.l-chat-pen", SLOT = "button.l-chat-slot"; // 札は、1枚目が人 (か、手本の仕事)、2枚目が仕事 (か、手本の語尾)
const TAUGHT = ".l-chat-desk[data-done]"; // 学習が終わって、丸つけが済むまで待つ (その場で学習するので、混んだ機械では時間がかかる)
const MARK = "button.l-chat-mark", SOLVED = ".l-chat-work[data-done]"; // 〔始〕〔資料〕〔問〕〔答〕 と、60問を解き終えた印
export default {
  ask: {
    reach: async (t) => { await t.tap(CUT, 3); await t.wait(600); await t.tap(CUT, 1); },
    edge: async (t) => { await t.tap(CUT, 2); await t.wait(600); await t.tap(CUT, 1); },
  },
  teach: {
    tail: async (t) => { await t.tap(PEN, 1); await t.until(TAUGHT, 90000); }, // 太郎の手本: 0 が仕事、1 が語尾
    zero: async (t) => { await t.tap(PEN, 1); await t.until(TAUGHT, 90000); await t.tap(PEN, 0); await t.until(TAUGHT, 90000); },
  },
  tape: {
    same: async (t) => { await t.tap(SLOT, 1); await t.wait(300); await t.tap(SLOT, 1); },
    deny: async (t) => { await t.tap(SLOT, 0); },
  },
  marks: {
    spare: async (t) => { await t.tap(MARK, 2); await t.until(SOLVED, 60000); },
    mute: async (t) => { await t.tap(MARK, 3); await t.until(SOLVED, 60000); },
  },
};
