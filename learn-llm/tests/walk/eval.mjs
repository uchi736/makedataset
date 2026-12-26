// 「評価して選ぶ」のめあてを、学ぶ人と同じ操作で済ませる (使い方は tests/walk.mjs の冒頭)
export default {
  many: {
    // つまみを右へ動かして、2つの山を離す
    apart: async (t) => { await t.drag("input[type=range]", 45); await t.wait(500); await t.drag("input[type=range]", 75); await t.until(".l-eval-stamp.on"); },
  },
  set: {
    // いちばん右 (10文) まで見てから、1つ戻す (9文)
    gap: async (t) => { await t.drag("input[type=range]", 100); await t.wait(200); await t.drag("input[type=range]", 89); },
  },
  leak: {
    // 4問とも、学習データに混ぜる (続けて押すと、順に学習していく)
    full: async (t) => { for (let i = 0; i < 4; i++) await t.tap("button.l-eval-ask", i); for (let k = 0; k < 60 && !(await t.done("full")); k++) await t.wait(250); },
  },
  judge: {
    // おかしい話に、文を5つ足す
    pad: async (t) => { for (let i = 0; i < 5; i++) await t.tap("button.l-eval-step", 1); },
  },
  pick: {
    // 点を80点に下げ、費用を0.2円までにすると、小型だけが残る
    fit: async (t) => { await t.tap("button.l-eval-cond", 0); await t.wait(300); await t.tap("button.l-eval-cond", 2); },
    // 発表の点が高い順に、3つとも測る
    next: async (t) => { for (const i of [1, 2, 3]) { await t.tap("button.l-eval-try", i); await t.wait(300); } },
  },
};
