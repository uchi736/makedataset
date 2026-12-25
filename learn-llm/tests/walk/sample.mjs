// 「サンプリングと温度」の章の、めあての済ませ方。書き方は tests/walk.mjs の冒頭
const spin = async (t) => { for (let i = 0; i < 14 && !(await t.done("rare")); i++) { await t.tap(".l-sample-hub"); await t.wait(1100); } };
export default {
  temp: {
    low: async (t) => { await t.drag("input[type=range]", 10); },
    rare: async (t) => { await t.drag("input[type=range]", 100); await spin(t); },
    high: async (t) => { await t.drag("input[type=range]", 40); await t.drag("input[type=range]", 64); },
  },
  cut: {
    up: async (t) => { await t.drag("input[type=range]:not(:disabled)", 67); },
    down: async (t) => { await t.drag("input[type=range]:not(:disabled)", 0); },
    both: async (t) => { await t.drag("input[type=range]:not(:disabled)", 60); await t.drag("input[type=range]:not(:disabled)", 80); },
  },
  write: {
    match: async (t) => { // 札の並びは 0 1 2 3。紙は左上から、温度 1・3・0・2。1度まちがえてから、付け直す
      for (const [tag, paper] of [[1, 1], [3, 0], [0, 2], [2, 3]]) { await t.tap(".l-sample-tags button", tag); await t.tap("button.l-sample-paper", paper); }
      for (const [tag, paper] of [[1, 0], [3, 1]]) { await t.tap(".l-sample-tags button", tag); await t.tap("button.l-sample-paper", paper); }
    },
    mend: async (t) => { // 別の文に替えてから、いちばん前のまれな語を押し続ける
      await t.tap(".card-tools .f-push"); await t.wait(1700);
      for (let i = 0; i < 25 && !(await t.done("mend")); i++) { await t.tap(".l-sample-step button"); await t.wait(1700); }
    },
  },
  choose: {
    guard: async (t) => { // 札は左から、形を決める・例を見せる・結果を保存・何度か聞く。1つめだけ、わざと違う札を選んでから直す
      await t.tap(".l-sample-tools button", 1);
      for (const k of [0, 1, 2, 3]) { await t.tap(".l-sample-tools button", k); if (k < 3) await t.tap(".card-tools .f-push"); }
    },
  },
};
