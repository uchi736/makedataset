// 「ファインチューニング」の章の、めあての済ませ方。書き方は tests/walk.mjs の冒頭
export default {
  tone: {
    // 差分を足す強さは 0〜1.5 (0.1刻み)。47 は 0.7、100 は 1.5
    mix: async (t) => { await t.drag(".l-lora-net input", 47); await t.done("mix"); },
    break: async (t) => { await t.drag(".l-lora-net input", 100); await t.done("break"); },
  },
  rank: {
    // 帯のマスは、左の6つ、上の6つの順。はじめは、左の1マス目と、上の全部が塗ってある
    match: async (t) => { for (const i of [2, 3, 5, 7, 10]) await t.tap("button.l-lora-bit", i); },
    // 組の数は 4 から 1 へ。はじめに、指で画面を縦に送ろうとしただけでは、つまみが動かないことを確かめる
    thin: async (t) => {
      const moved = await t.page.evaluate(() => {
        const box = document.querySelector(".deck-main .l-lora-real"), input = box.querySelector("input"), r = box.getBoundingClientRect(), was = input.value;
        const send = (type, dy) => box.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: "touch", clientX: r.left + r.width * 0.2, clientY: r.top + r.height * 0.8 - dy }));
        send("pointerdown", 0); for (const dy of [8, 20, 40]) send("pointermove", dy); send("pointercancel", 40);
        return input.value !== was;
      });
      if (moved) throw new Error("縦に送ろうとした指で、組の数が変わる");
      await t.drag(".l-lora-real input", 34); await t.wait(400); await t.drag(".l-lora-real input", 0); await t.done("thin");
    },
  },
  forget: {
    // 教えた回数は 0〜12。5回目で正男が直り、ほかの明かりは残る。その場で学習させるので、結果が出るまで待つ
    stop: async (t) => { await t.drag(".l-lora-track input", 41.7); await t.done("stop"); },
    // 3回では、まだ何も変わっていない。そこで差分を外しても、何も戻らないので、丸が付かない
    off: async (t) => {
      await t.drag(".l-lora-track input", 25); await t.wait(500); await t.tap("button.l-lora-plug"); await t.wait(600);
      if (await t.done("off")) throw new Error("何も変わっていない3回で差分を外しても、丸が付く");
      await t.drag(".l-lora-track input", 100); await t.wait(500); await t.tap("button.l-lora-plug");
    },
  },
  choose: {
    // 資料、差分の順に押すと、4つの部屋がそろう
    both: async (t) => { await t.tap("button.l-lora-sw", 0); await t.wait(700); await t.tap("button.l-lora-sw", 1); await t.wait(700); },
    tour: async () => {},
    // 部屋の並びは、資料を渡す・両方・プロンプトを直す・ファインチューニング。1枚目だけ、わざと違う部屋へ置いてから、合う部屋へ
    place: async (t) => { for (const i of [0, 2, 0, 3, 2, 1]) { await t.tap("button.l-lora-door", i); await t.wait(250); } },
  },
};
