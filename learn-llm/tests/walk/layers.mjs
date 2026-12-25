/* 「層を重ねるTransformer」の章のめあてを済ませる操作。学ぶ人が本当にする操作 (押す・引く・つまみを動かす) だけで済ませる */
/** エレベーターをつまんで、高さ level (0〜3) まで引く */
const lift = async (t, level) => {
  const car = t.page.locator(".l-layers-car.live").first(), a = await car.boundingBox(), box = await t.page.locator(".l-layers-tower svg").first().boundingBox();
  const x = a.x + a.width / 2, y = a.y + a.height / 2, to = box.y + (box.height * (236 - 61 * level)) / 246;
  await t.page.mouse.move(x, y); await t.page.mouse.down(); await t.page.mouse.move(x, to, { steps: 8 }); await t.page.mouse.up();
};
export default {
  tower: {
    apple: async (t) => { await lift(t, 2.5); },
    one: async (t) => { await t.tap(".l-layers-chips button", 1); await t.wait(1200); },
    two: async (t) => { await t.tap(".l-layers-chips button", 2); await t.wait(1200); },
  },
  parts: { // 部屋の並び: 1層目の注意機構, 1層目のMLP, 2層目の注意機構, …
    forget: async (t) => { await t.tap(".l-layers-room", 0); await t.wait(900); },
    crack: async (t) => { for (const i of [3, 5]) { await t.tap(".l-layers-room", i); await t.wait(900); } },
  },
  shelf: { // 札の並び: 太郎, 健太, 仕事, 食べ物, 動物, 家
    ask: async (t) => { await t.tap(".l-layers-pair button", 1); await t.wait(500); },
    hill: async (t) => { await t.tap(".l-layers-pair button", 5); await t.wait(500); },
  },
  erase: { // 左の2つを残して、いちばん大きな丸の棚と、右の3つを空にする。市場は6%、馬は54%
    low: async (t) => { for (const i of [2, 3, 4]) { await t.tap(".l-layers-lid", i); await t.wait(250); } await t.tap(".l-layers-lid", 5); await t.wait(500); },
    keep: async (t) => { await t.wait(100); },
  },
  count: { // 次元 96・192・384・576・768・960 / 層 3・6・9・12・18・24
    fit: async (t) => { await t.drag("input[type=range]", 80); await t.page.locator("input[type=range]").nth(1).focus(); for (let i = 0; i < 3; i++) await t.page.keyboard.press("ArrowRight"); await t.wait(200); },
  },
};
