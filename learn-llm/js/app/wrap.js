/* 言葉の切れ目で、行を折る。
   Chrome と Edge では、見た目の指定 word-break: auto-phrase だけで、言葉の切れ目で折れる。
   この指定がない Safari と Firefox では、切れ目を計算し、折ってよい所に <wbr> を置く。計算の点数表は BudouX の日本語モデル (js/data/phrase.js)。 */
(function (M) {
  "use strict";
  // css の中で auto-phrase を指定した所。章だけの見た目 (M.css) に書いた分は、下で自動で足す
  let where = "h1, h2, h3, h4, .more summary b, .f-desk-card, .f-bin b, .card-q, .card-say, .card-sub, .card-result, .card-got, .deck-rail a, .deck-rail li, .q-text, .option, .page-body p, .home p, .exam p, .exam li";
  if (CSS.supports("word-break", "auto-phrase") || !globalThis.MutationObserver) return;

  const style = M.h("style"), rule = () => { style.textContent = `:is(${where}) { word-break: keep-all; overflow-wrap: anywhere; }`; };
  const css = M.css;
  M.css = (id, text) => { css(id, text); const more = [...text.replace(/\/\*[^]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*auto-phrase/g)].map((m) => m[1].trim()).filter((q) => !where.includes(q)); if (more.length) { where += ", " + more.join(", "); if (table) rule(); } };

  let table, half = 0;
  /** t の中の、折ってよい場所 (BudouX と同じ計算: 前後3文字ずつの並びの点数を足し、合計が半分を超えたら切れ目) */
  const cuts = (t) => {
    const at = (g, a, b) => (a < 0 || b > t.length ? 0 : table[g][t.slice(a, b)] || 0), out = [];
    const whole = [...t.matchAll(/「[^「」]{1,8}」/g)].map((m) => [m.index, m.index + m[0].length]); // 短いかぎかっこの中は、ひとまとまりにする
    for (let i = 1; i < t.length; i++) {
      if (whole.some(([a, b]) => a < i && i < b)) continue;
      if (/[、。，．」』）】〕！？・…ー％%\s]/.test(t[i]) || /[「『（【〔\s]/.test(t[i - 1])) continue;
      const v = at("UW1", i - 3, i - 2) + at("UW2", i - 2, i - 1) + at("UW3", i - 1, i) + at("UW4", i, i + 1) + at("UW5", i + 1, i + 2) + at("UW6", i + 2, i + 3)
        + at("BW1", i - 2, i) + at("BW2", i - 1, i + 1) + at("BW3", i, i + 2) + at("TW1", i - 3, i) + at("TW2", i - 2, i + 1) + at("TW3", i - 1, i + 2) + at("TW4", i, i + 3);
      if (v > half) out.push(i);
    }
    return out;
  };
  const INLINE = /^(A|B|BUTTON|CODE|EM|I|MARK|SMALL|SPAN|STRONG|SUB|SUP)$/;
  /** 1つの段落の文字をつなげて読み、切れ目に <wbr> を置く。前に置いた分は取りのぞく */
  const lay = (box) => {
    for (const w of box.querySelectorAll("wbr.ph")) w.remove();
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [];
    let text = "";
    while (walk.nextNode()) { nodes.push([walk.currentNode, text.length]); text += walk.currentNode.data; }
    if (text.length < 5) return;
    for (const i of cuts(text).reverse()) {
      const [n, from] = nodes.findLast(([, a]) => a <= i);
      if (n.parentElement.closest(".keep, svg")) continue;
      (i === from ? n : n.splitText(i - from)).before(M.h("wbr.ph"));
    }
  };
  const boxes = (e, out) => { // e の中の文字を、段落ごとにまとめる
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { let p = walk.currentNode.parentElement; while (p !== e && INLINE.test(p.tagName)) p = p.parentElement; out.add(p); }
  };
  const run = (roots) => { const todo = new Set(); for (const e of roots) { const up = e.closest(where); if (up) boxes(up, todo); else for (const x of e.querySelectorAll(where)) boxes(x, todo); } for (const b of todo) if (b.isConnected) lay(b); };
  M.load("data/phrase.js").then(() => {
    table = M.data.phrase; half = Object.values(table).reduce((a, g) => a + Object.values(g).reduce((x, y) => x + y, 0), 0) / 2;
    document.head.append(style); rule(); run([document.body]);
    const seen = new MutationObserver((list) => {
      run(new Set(list.flatMap((r) => (r.type === "characterData" ? [r.target] : [...r.addedNodes])).map((n) => (n.nodeType === 1 ? n : n.parentElement)).filter((e) => e && !e.matches("wbr.ph"))));
      seen.takeRecords();
    });
    seen.observe(document.body, { childList: true, subtree: true, characterData: true });
  }, () => {}); // 読み込めなければ、ふつうの折り方のまま
})((globalThis.Mame ??= {}));
