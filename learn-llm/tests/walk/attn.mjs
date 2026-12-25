// 注意機構の章のめあてを、学ぶ人と同じ操作で済ませる
const word = ".l-attn-words:not([hidden]) .l-attn-tile", slip = "button.l-attn-ask";
export default {
  hide: {
    shell: async (t) => { for (const i of [2, 5, 4, 6]) await t.tap(word, i); },
    name: async (t) => { for (const i of [4, 2, 9]) await t.tap(word, i); },
  },
  qkv: {
    sea: async (t) => { await t.tap(slip, 1); await t.wait(1100); },
    few: async (t) => { await t.tap(slip, 3); await t.wait(1100); },
  },
  heads: {
    who: async (t) => { for (const i of [0, 5, 10]) await t.tap("button.l-attn-head", i); },
    sea: async (t) => { for (const i of [1, 6, 8]) await t.tap("button.l-attn-head", i); },
  },
  cut: {
    drop: async (t) => { for (const i of [0, 7, 8]) await t.tap("button.l-attn-valve", i); },
    pair: async (t) => { for (const i of [6, 5]) await t.tap("button.l-attn-valve", i); },
  },
  tale: {
    odd: async (t) => { for (const i of [3, 1, 5]) await t.tap(".l-attn-comic .l-attn-koma", i); },
    place: async (t) => { for (const i of [1, 3]) { await t.tap("button.l-attn-place", i); await t.wait(1200); } },
  },
};
