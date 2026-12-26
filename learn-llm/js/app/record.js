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
        return r.at || r.done ? [h("a.rec-go", { href: M.linkTo(l.id) }, h("span", `${i + 1} ${l.title}`), h("small.rec-day", `${fmt.date(r.at)}に開いた`)), r.done ? "終了" : `${M.readSteps(l)}/${l.n}節`, r.total ? `${r.score}/${r.total}` : ""] : null;
      }).filter(Boolean);
      return h("div.stack", { style: { gap: "24px" } }, M.road(),
        h("div.stats", ui.stat("終えた章", `${n}/${M.flat.length}`).el, ui.stat("解いた問題", fmt.int(seen) + "問").el, ui.stat("正答率", seen ? Math.round((right / seen) * 100) + "%" : "―").el),
        rows.length > 0 && ui.table(["章", "進み具合", "テスト"], rows),
        n === M.flat.length && h("div.praise", M.hanamaru(132), h("p", "全部の章が終わりました")));
    };
    const where = () => h("p", store.synced ? "この記録は、あなただけが読める保存場所にも写しています。同じアカウントで開けば、ほかの端末でも続きから学べます。" : !store.held() ? "このブラウザーには記録を残せないので、ページを閉じると消えます。残したいときは、「記録を書き出す」を押して写しておき、次に開いたときに、この画面に貼り付けます。" : "この記録は、いま使っているブラウザーの中だけにあります。ほかの端末で続けるときは、「記録を書き出す」を押して写し、その端末のこの画面に貼り付けます。");
    const code = ui.text({ label: "書き出した記録", rows: 3, placeholder: "ほかの端末で書き出した記録を、ここに貼り付けます" }), said = h("p.note", { role: "status" }), done = news && h("span", { role: "status" }, news); // done: 取り込んだ知らせ。画面を作り直すと先頭に戻るので、題のすぐ下に出す
    news = "";
    const make = ui.button("記録を書き出す", () => {
      code.set(store.export()); code.input.select();
      Promise.resolve().then(() => navigator.clipboard.writeText(code.value)).then(() => (said.textContent = "書き出した記録をコピーしました。"), () => (said.textContent = "上の欄の文字を全部コピーして、移したい端末で貼り付けてください。"));
    }, { kind: "sub" });
    const take = ui.button("貼り付けた記録を取り込む", () => {
      try { store.import(code.value); news = `取り込みました。${store.done()}章が終わっています。`; M.rerender(); } catch { said.textContent = "読み取れませんでした。書き出した記録の全体を貼り付けてください。"; }
    }, { kind: "sub" });
    const wipe = h("div.row");
    const ask = () => put(wipe, ui.button("記録をすべて消す", () => { sure(); wipe.querySelector("button").focus(); }, { kind: "ghost" }));
    const sure = () => put(wipe, h("p", "進み具合とテストの成績が、すべて消えます。元には戻せません。"), ui.button("やめる", () => { ask(); wipe.firstChild.focus(); }), ui.button("消す", () => { store.reset(); M.rerender(); }, { kind: "ghost" }));
    ask();
    return M.frameOf("record", "記録", done,
      store.live(marks, signal),
      h("section.stack", h("h2", "ほかの端末へ移す"), store.live(where, signal), code.el, ui.row(make, take), said),
      h("section.stack", h("h2", "最初からやり直す"), wipe));
  };
})((globalThis.Mame ??= {}));
