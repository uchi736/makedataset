/* 学習の記録を見る・移す・消す画面。 */
(function (M) {
  "use strict";
  const { h, put, ui, store, fmt } = M;
  let news = "";
  M.pages.record = (_, { signal }) => {
    const marks = () => {
      const n = store.done(), cards = Object.values(store.state.cards), right = cards.reduce((a, c) => a + c.ok, 0), seen = cards.reduce((a, c) => a + c.seen, 0);
      const rows = M.flat.map((l, i) => {
        const r = store.lesson(l.id);
        return [h("a", { href: M.linkTo(l.id) }, `${i + 1} ${l.title}`), r.done ? "終了" : r.at ? "途中" : "まだ", r.total ? `${r.score}/${r.total}` : "", r.at ? fmt.date(r.at) : ""];
      });
      return h("div.stack", { style: { gap: "28px" } }, M.pencil(n / M.flat.length, `${M.flat.length}章のうち${n}章が終わりました`),
        h("div.stats", ui.stat("終えた章", `${n}/${M.flat.length}`).el, ui.stat("解いた問題", fmt.int(seen) + "問").el, ui.stat("正答率", seen ? Math.round((right / seen) * 100) + "%" : "―").el),
        h("div.scroll", ui.table(["章", "進み具合", "テスト", "最後に開いた日"], rows)));
    };
    const where = () => h("p", store.synced ? "この記録は、あなただけが読める保存場所にも写しています。同じアカウントで開けば、ほかの端末でも続きから学べます。" : "この記録は、いま使っているブラウザーの中だけにあります。ほかの端末で続けるときは、文字列にして移してください。");
    const code = ui.text({ label: "記録の文字列", rows: 3, placeholder: "ほかの端末で作った文字列を、ここに貼り付けます" }), said = h("p.note", { role: "status" }, news);
    news = "";
    const make = ui.button("文字列を作る", () => {
      code.set(store.export()); code.input.select();
      Promise.resolve().then(() => navigator.clipboard.writeText(code.value)).then(() => (said.textContent = "作った文字列をコピーしました。"), () => (said.textContent = "上の欄の文字列をコピーして、移したい端末で貼り付けてください。"));
    }, { kind: "sub" });
    const take = ui.button("貼り付けた記録を取り込む", () => {
      try { store.import(code.value); news = `取り込みました。${store.done()}章が終わっています。`; M.rerender(); } catch { said.textContent = "読み取れませんでした。文字列の全体を貼り付けてください。"; }
    }, { kind: "sub" });
    const wipe = h("div.row");
    const ask = () => put(wipe, ui.button("記録をすべて消す", sure, { kind: "ghost" }));
    const sure = () => put(wipe, h("p", "進み具合とテストの成績が、すべて消えます。元には戻せません。"), ui.button("消す", () => { store.reset(); M.rerender(); }), ui.button("やめる", ask, { kind: "sub" }));
    ask();
    return M.frameOf("record", "記録", null,
      store.live(marks, signal),
      h("section.stack", h("h2", "ほかの端末へ移す"), store.live(where, signal), code.el, ui.row(make, take), said),
      h("section.stack", h("h2", "最初からやり直す"), wipe));
  };
})((globalThis.Mame ??= {}));
