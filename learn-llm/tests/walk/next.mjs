// 1章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  guess: {
    grow: async (t) => { for (let i = 0; i < 5; i++) await t.tap("button.f-bar", i === 1 ? 1 : 0); },
    odd: async (t) => { await t.tap(".f-scene .f-push:has-text('最初から')"); await t.tap("button.f-bar", 2); },
  },
  loop: { again: async (t) => { await t.tap(".card-tools .f-push"); } },
  context: {
    find: async (t) => { for (let i = 0; i < 6 && !(await t.done("find")); i++) await t.tap("button.f-tk"); },
    name: async (t) => { await t.tap("button.f-tk", 0); },
  },
  size: { zoom: async (t) => { await t.drag("input[type=range]", 100); } },
  answer: {
    back: async (t) => { await t.tap(".card-tools .f-push"); },
    other: async (t) => { await t.tap("button.f-tk"); },
  },
};
