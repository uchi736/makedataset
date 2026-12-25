// window の章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  spill: {
    back: async (t) => { await t.tap(".card-tools .f-push:has-text('もう一度')"); },
    turn: async (t) => { for (let i = 0; i < 9 && !(await t.done("turn")); i++) await t.tap(".card-tools .f-push:has-text('続ける')"); },
  },
  cost: {
    half: async (t) => { for (const x of [80, 20, 50]) await t.drag("input[type=range]", x); },
    cheap: async (t) => { await t.tap(".card-tools .f-push", 0); },
    less: async (t) => { await t.tap(".card-tools .f-push", 1); },
  },
  miss: {
    find: async (t) => { for (const i of [10, 0, 4, 1]) await t.tap(".l-window-line", i); },
    fit: async (t) => { for (const i of [4, 8, 7]) { await t.tap(".l-window-line", i); await t.wait(700); } },
  },
  keep: {
    full: async (t) => { for (const i of [1, 9, 2]) await t.tap(".l-window-rack .l-window-tag", i); for (const i of [0, 7, 8]) if (!(await t.done("full"))) await t.tap(".l-window-rack .l-window-tag", i); },
    all: async (t) => { for (let n = await t.page.locator(".l-window-slot .l-window-tag").count(); n--;) { await t.tap(".l-window-slot .l-window-tag"); await t.wait(300); } for (const i of [9, 7, 3]) { await t.tap(".l-window-rack .l-window-tag", i); await t.wait(300); } },
  },
};
