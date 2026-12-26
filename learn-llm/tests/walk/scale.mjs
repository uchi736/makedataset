// 15章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  size: { edge: async (t) => { await t.tap("button.l-scale-seed", 4); await t.wait(500); await t.tap("button.l-scale-seed", 3); } },
  left: {
    free: async (t) => { await t.tap("button.l-scale-w.free", 2); },
    tied: async (t) => { await t.wait(600); await t.tap("button.l-scale-w.tied", 1); },
  },
  facts: {
    two: async (t) => { await t.tap("button.l-scale-band", 1); await t.wait(600); await t.tap("button.l-scale-band", 2); },
    none: async (t) => { await t.wait(600); await t.tap("button.l-scale-band", 3); },
  },
  data: {
    stop: async (t) => { await t.drag("input[type=range]", 16); },
    close: async (t) => { await t.tap("button.l-scale-pile", 1); await t.wait(700); await t.tap("button.l-scale-pile", 2); },
  },
  split: { bottom: async (t) => { await t.drag("input[type=range]", 34); } },
  use: {
    mid: async (t) => { await t.drag("input[type=range]", 30); },
    small: async (t) => { await t.drag("input[type=range]", 74); },
  },
};
