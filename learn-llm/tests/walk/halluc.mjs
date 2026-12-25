// ハルシネーションの章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  look: {
    mark: async (t) => { for (let i = 0; i < 8; i++) await t.tap(".f-bin", i % 2); },
    pair: async (t) => { await t.tap("button.f-paper", 0); await t.tap("button.f-paper", 1); await t.tap("button.f-paper", 4); },
  },
  inside: {
    // マスは SVG なので、学ぶ人と同じように、その場所を押す (8列×4行。列は5人目から0回の4人)
    sure: async (t) => { await cell(t, 4, 0); },
    thin: async (t) => { await cell(t, 6, 3); },
  },
  abstain: {
    zero: async (t) => { for (const v of [40, 25, 12.5, 0]) await t.drag("input[type=range]", v); },
    three: async (t) => { for (const v of [12.5, 25, 37.5, 50, 75, 87.5]) await t.drag("input[type=range]", v); },
  },
  check: {
    ask: async (t) => { await t.tap("button.l-halluc-zone", 0); await t.tap("button.l-halluc-zone", 1); },
    cases: async (t) => { for (const b of [0, 1, 2, 2, 3, 3]) await t.tap(".f-bin", b); },
  },
};

/** 答案のマスを押す。c は列 (0〜7)、r は行 (0〜3) */
async function cell(t, c, r) {
  const b = await t.page.locator(".deck-main svg.f-cells[tabindex]").boundingBox(), k = b.width / 167;
  await t.page.mouse.click(b.x + (1 + c * 20 + (c > 3 ? 5 : 0) + 10) * k, b.y + (1 + r * 20 + 10) * k);
  await t.wait(150);
}
