/* 次の一片を選びながら文章を作る装置。表紙と1章で使う。
   選んだ人によって下線の色を変える: 藍 = 自分が選んだ / 朱 = モデルの確率で選ばれた
   onPick({id, p, top, who, count}): 1つ選ばれるたびに呼ぶ。p と top は、選ぶ直前の確率と1位 */
(function (M) {
  "use strict";
  const { h, put, ui } = M;

  M.machine = ({ tok, model, start = "ある日、太郎は", n = 6, max = 90, label, onPick = () => {}, onEnd = () => {} }) => {
    const text = h("p.machine-text", { "aria-live": "polite" }), end = h("p.machine-end", { hidden: true });
    let ids, how, past, cache, seen = 0;
    const bars = ui.nextBars({ tok, n, label, onPick: (id) => pick(id, "mine") });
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
      if (!stop) bars.update(api.probs);
    };
    const pick = (id, who) => {
      if (ended() || full()) return false;
      const probs = api.probs, p = probs[id], top = M.argmax(probs), key = document.activeElement !== document.body;
      ids.push(id); how.push(who);
      if (id !== tok.eos) past.push(model.step(cache, id)); else past.push(past[past.length - 1]);
      paint();
      if (who === "mine" && key && document.activeElement === document.body) (bars.el.querySelector("button") || again).focus({ preventScroll: true });
      onPick({ id, p, top, who, count: how.filter((w) => w !== "given").length });
      if (ended() || full()) { onEnd({ text: api.text }); return false; }
      return true;
    };
    const reset = (s = start) => {
      start = s;
      ids = [tok.bos, ...tok.encode(s)];
      how = ids.map(() => "given");
      const r = model.run(ids);
      cache = r.cache; past = [r.logits];
      seen++;
      paint();
    };
    const api = {
      el: h("div.machine", text, bars.el, end, h("div.row", undo, again)),
      /** モデルの確率に従って1つ選ぶ。続きがあれば true */
      auto: (sampler) => pick((sampler || M.sampler({ temp: 0.8 }))(past[past.length - 1]).id, "auto"),
      pick, reset,
      get ids() { return ids; },
      get probs() { return M.softmax(past[past.length - 1]); },
      get text() { return tok.decode(ids.slice(1).filter((i) => i !== tok.eos)); },
      get ended() { return ended() || full(); },
      get made() { return how.filter((w) => w !== "given").length; },
    };
    reset();
    return api;
  };
})((globalThis.Mame ??= {}));
