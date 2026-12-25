// reason の章のめあてを済ませる手順 (tests/walk.mjs が使う)
export default {
  two: { fall: async (t) => { for (const i of [1, 3, 2]) { await t.tap(".l-reason-digit", i); await t.wait(500); } } },
  read: {
    carry: async (t) => { for (const v of [16, 5, 8, 9, 10]) { await t.drag("input[type=range]", (v / 19) * 100); await t.wait(150); } },
    ten: async (t) => { await t.tap("button.l-reason-box", 2); await t.drag("input[type=range]", 90); await t.tap("button.l-reason-box", 3); for (let v = 11; v >= 10; v--) await t.drag("input[type=range]", (v / 19) * 100); },
  },
  vote: {
    split: async (t) => { await cell(t, 18); },
    sure: async (t) => { await cell(t, 0); await cell(t, 11); },
    flat: async (t) => { await t.until(".l-reason-trend svg"); for (const x of [0, 30, 60, 100]) await t.drag("input[type=range]", x); },
  },
  when: { best: async (t) => { for (const x of [0, 100, 15, 35]) await t.drag("input[type=range]", x); } },
};
/** 30マスの i 番目を押す (10列。まとまりのすき間があるので、マスの中心を測って押す) */
async function cell(t, i) {
  await t.page.locator(".deck-main .f-cells rect.c").nth(i).evaluate((e) => { const b = e.getBoundingClientRect(); e.closest("svg").dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 })); });
  await t.wait(200);
}
