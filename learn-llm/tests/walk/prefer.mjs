// 「好みと方針を教える」の章の、めあての済ませ方。書き方は tests/walk.mjs の冒頭
export default {
  compare: {
    // 「会話の多いほう」だけで、8組を選びとおす
    one: async (t) => { for (const i of [0, 0, 1, 1, 1, 1, 0, 1]) { await t.tap("button.l-prefer-paper", i); await t.wait(700); } },
    read: async (t) => { await t.tap(".card-tools .f-push", 0); },
  },
  judge: {
    // 棒は左から、会話・うれしい言葉・動物・めでたし (字数は固定)。めでたしだけでは白紙のまま。つまみで、途中の話も読む
    blank: async (t) => { await t.tap("button.l-prefer-key", 3); await t.wait(500); await t.drag(".l-prefer-slide", 40); await t.tap("button.l-prefer-key", 0); await t.wait(700); },
    three: async (t) => { await t.tap("button.l-prefer-key", 1); await t.tap("button.l-prefer-key", 2); await t.wait(700); },
  },
  chase: {
    // 記録は20個。つまみの 26 は 25回目 (崖の手前)、100 は160回目
    flip: async (t) => { await t.drag(".l-prefer-slide", 45); await t.tap("button.l-prefer-tale"); await t.drag(".l-prefer-slide", 100); await t.tap("button.l-prefer-tale"); },
    keep: async (t) => { await t.drag(".l-prefer-slide", 40); await t.drag(".l-prefer-slide", 26); },
  },
  ways: {
    // 1枚目 (計算の答え) だけ、わざと違う道「手本を見せる」で止まってから、合う道に通す
    fit: async (t) => { for (const k of [0, 2, 0, 3, 1, 4]) { await t.tap("button.l-prefer-way", k); await t.wait(1050); } },
  },
};
