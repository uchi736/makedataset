// 速さと費用の章のめあてを済ませる手順 (tests/walk.mjs が使う)
/** 図の中のつまみを、本当に指でつまんで、横へ引く。dx は図の幅に対する割合 */
const pull = async (t, nth, dx) => {
  const g = await t.page.locator(".deck-main .l-speed-grip:visible").nth(nth).boundingBox(), f = await t.page.locator(".deck-main .l-speed-fig:visible").first().boundingBox(), x = g.x + g.width / 2, y = g.y + g.height / 2;
  await t.page.mouse.move(x, y); await t.page.mouse.down(); await t.page.mouse.move(x + f.width * dx, y, { steps: 8 }); await t.page.mouse.up(); await t.wait(120);
};
export default {
  bill: {
    // 考える量のつまみを左へ (3,000 → 1,000 あたり)
    wait: async (t) => { await pull(t, 1, -0.4); },
    // 資料のつまみを左へ (4,000 → 2,500。6マス)
    even: async (t) => { await pull(t, 0, (-6 * 16) / 351); },
    half: async (t) => { await t.tap("button.l-speed-chip", 0); await t.tap("button.l-speed-chip", 1); },
  },
  cache: {
    // いちばん後ろの語と、先頭の語
    most: async (t) => { await t.tap("button.l-speed-word", 3); },
    least: async (t) => { await t.tap("button.l-speed-word", 0); },
  },
  round: {
    // ビットの箱の端を、1マスぶんずつ左へ (4 → 3 → 2)
    shift: async (t) => { await pull(t, 0, -23 / 351); },
    broken: async (t) => { await pull(t, 0, -23 / 351); },
  },
  fit: {
    // 重みを 16 → 8 → 4 ビットにし、1人の長さを1目盛り縮める
    all: async (t) => { await t.tap("button.l-speed-chip", 0); await t.tap("button.l-speed-chip", 0); await t.wait(700); await pull(t, 0, -36 / 351); },
    // 16ビットに戻して、1人の長さを2,048トークンまで縮める
    keep: async (t) => { await t.tap("button.l-speed-chip", 0); await t.wait(700); await pull(t, 0, (-5 * 36) / 351); },
  },
  seats: {
    // 空いた席を2回押してから、残りもまとめて座らせる
    fill: async (t) => { await t.tap("button.l-speed-gapbtn", 0); await t.wait(500); await t.tap("button.l-speed-gapbtn", 0); await t.wait(500); await t.tap("button:has-text('残りも')"); },
  },
};
