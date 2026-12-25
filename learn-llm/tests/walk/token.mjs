// トークンの章のめあてを済ませる手順 (tests/walk.mjs が使う)
const all = async (t, q) => { for (let i = 0; i < (await t.page.locator(".deck-main " + q).count()); i++) await t.tap(q, i); };
// 画像の角を、左上へ引く (k: いまの大きさの何倍にするか)
const shrink = async (t, k) => {
  const g = await t.page.locator(".l-token-grip").boundingBox(), f = await t.page.locator(".l-token-frame").boundingBox(), x = g.x + g.width / 2, y = g.y + g.height / 2;
  await t.page.mouse.move(x, y); await t.page.mouse.down(); await t.page.mouse.move(f.x + (x - f.x) * k, f.y + (y - f.y) * k, { steps: 8 }); await t.page.mouse.up(); await t.wait(120);
};
export default {
  ids: {
    all: async (t) => { await all(t, ".l-token-row button:visible"); await t.wait(1100); },
    back: async (t) => { await t.tap(".l-token-out button:visible"); },
    unk: async (t) => { await all(t, ".l-token-row button:visible"); await t.wait(1100); },
  },
  same: {
    all: async (t) => { for (const i of [1, 2, 3]) await t.tap("button.l-token-name", i); },
  },
  bpe: {
    // 本文の中の、指定した2枚の札の境目を、本当に指で押す
    word: async (t) => {
      const spot = (a, b) => t.page.evaluate(([x, y]) => { const e = [...document.querySelectorAll(".l-token-type span")].find((s) => s.textContent === x && s.nextElementSibling?.textContent === y && s.parentNode === s.nextElementSibling.parentNode); if (!e) return null; const r = e.getBoundingClientRect(); return [r.right, r.top + r.height / 2]; }, [a, b]);
      const press = async (a, b) => { const [x, y] = await spot(a, b); await t.page.mouse.move(x - 14, y); await t.page.mouse.down(); await t.page.mouse.move(x, y, { steps: 3 }); await t.page.mouse.up(); await t.wait(160); };
      await press("太", "郎"); // はずれても、減らない
      for (const [a, b] of [["ま", "し"], ["まし", "た"], ["き", "ました"], ["行", "きました"]]) await press(a, b);
    },
  },
  real: {
    // 線を指でつまんで、上へ引く
    cap: async (t) => {
      const box = await t.page.locator(".l-token-cap").boundingBox(), row = await t.page.evaluate(() => document.querySelector(".l-token-roll p").getBoundingClientRect().height);
      await t.page.mouse.move(box.x + box.width - 30, box.y + box.height / 2); await t.page.mouse.down();
      await t.page.mouse.move(box.x + box.width - 30, box.y + box.height / 2 - row * 5, { steps: 6 }); await t.page.mouse.up();
    },
    short: async (t) => { const next = t.page.locator(".deck-card .f-push.fill"); for (let i = 0; i < 3; i++) { await next.click(); await t.wait(900); } },
  },
  image: {
    // 画像の右下の角をつまんで、縮める
    small: async (t) => { await shrink(t, 0.5); },
    blur: async (t) => { await shrink(t, 0.36); },
  },
  count: {
    find: async (t) => { await t.tap("button.l-token-box", 1); await t.tap("button.l-token-box", 4); await t.tap("button.l-token-box", 10); },
    seven: async (t) => { for (const i of [0, 8, 10, 21, 23]) await t.tap(".l-token-boxes.one button", i); },
  },
};
