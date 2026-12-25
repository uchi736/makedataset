// 埋め込みの章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  numbers: {
    match: async (t) => { for (const k of [1, 2, 0]) { await t.wait(900); await t.tap("button.l-embed-row", k); if (!(await t.done("match"))) await t.tap(".card-tools .f-push"); } },
  },
  angle: {
    far: async (t) => { for (let i = 0; i < 4 && !(await t.done("far")); i++) { await t.tap("button.l-embed-pair", i); await t.wait(800); } },
  },
  why: {
    far: async (t) => { for (const [a, b] of [[0, 2], [0, 3], [1, 2]]) { await t.tap("button.l-embed-word", a); await t.tap("button.l-embed-word", b); await t.wait(500); } },
  },
  grow: {
    meet: async (t) => { for (const at of [50, 67, 83]) { await t.drag("input[type=range]", at); await t.wait(800); } },
  },
  context: {
    pair: async (t) => { for (let i = 0; i < 6 && !(await t.done("pair")); i++) { await t.tap("button.l-embed-word", i % 2); await t.wait(700); } }, // 左右を交互に押しても、同じ組に着く (並びを変えたら、片方だけ・交互の両方で確かめる)
  },
};
