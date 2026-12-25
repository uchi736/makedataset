/* 次の一片を選びながら文章を作る装置。表紙と1章で使う。自分が選んだ一片には、藍の下線を引く。
   onPick({id, top, count}): 1つ選ぶたびに呼ぶ。top は選ぶ直前の1位、count は選んだ数 */
(function (M) {
  "use strict";
  const { h, put, ui } = M;

  M.machine = ({ tok, model, start = "ある日、太郎は", n = 6, max = 90, onPick = () => {} }) => {
    const text = h("p.machine-text", { "aria-live": "polite" }), end = h("p.machine-end", { hidden: true });
    let ids, how, past, cache;
    const bars = ui.nextBars({ tok, n, onPick: (id) => pick(id) });
    const undo = ui.button("1つ戻す", () => { ids.pop(); how.pop(); past.pop(); cache.n = ids.length; paint(); }, { kind: "sub" });
    const again = ui.button("最初から", () => reset(), { kind: "sub" });
    const ended = () => ids[ids.length - 1] === tok.eos;
    const full = () => ids.length >= Math.min(max, model.cfg.ctx - 1);
    const paint = () => {
      const spans = ids.slice(1).map((id, i) => h("span", { class: [how[i + 1], i === ids.length - 2 && how[i + 1] !== "given" && "last"].filter(Boolean).join(" ") }, tok.vocab[id]));
      put(text, spans, !ended() && h("span.caret", { "aria-hidden": "true" }));
      const stop = ended() || full();
      bars.el.hidden = stop;
      end.hidden = !stop;
      end.textContent = ended() ? "〔終〕が選ばれたので、文章はここで終わりです。" : "ここでは、この長さまでにしています。";
      undo.disabled = how[how.length - 1] === "given";
      if (!stop) bars.update(probs());
    };
    const probs = () => M.softmax(past[past.length - 1]);
    const pick = (id) => {
      if (ended() || full()) return;
      const top = M.argmax(probs()), key = document.activeElement !== document.body;
      ids.push(id); how.push("mine");
      past.push(id === tok.eos ? past[past.length - 1] : model.step(cache, id));
      paint();
      if (key && document.activeElement === document.body) (bars.el.querySelector("button") || again).focus({ preventScroll: true });
      onPick({ id, top, count: how.filter((w) => w !== "given").length });
    };
    const reset = () => {
      ids = [tok.bos, ...tok.encode(start)];
      how = ids.map(() => "given");
      const r = model.run(ids);
      cache = r.cache; past = [r.logits];
      paint();
    };
    reset();
    return { el: h("div.machine", text, bars.el, end, h("div.row", undo, again)) };
  };
})((globalThis.Mame ??= {}));
