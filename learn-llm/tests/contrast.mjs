// 字と下地の明るさの差を、実際に描かれた画面の点から測る。walk.mjs が、環境変数 CONTRAST=1 のときに使う。
//   ふつうの字は4.5倍、大きな字 (24px から。太字は18.5px から) は3倍を下回ると知らせる (WCAG 2.2 の目安)
//   押せる物は、マウスを乗せたときの色でも測る。押せない物 (disabled) と、わざと薄くした物 (不透明度0.7未満) は見ない

/** ページの中で動く。b64 = いまの画面の写真、hover = 押せる物の中の字だけを見る */
const judge = async ([b64, hover]) => {
  const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob());
  const cx = new OffscreenCanvas(img.width, img.height).getContext("2d", { willReadFrequently: true }), one = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const rgba = (c) => { one.clearRect(0, 0, 1, 1); one.fillStyle = c; one.fillRect(0, 0, 1, 1); return [...one.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const [r, g, b] = c.map((x) => ((x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const out = new Set(), w = document.createTreeWalker(document.querySelector(".deck") || document.querySelector("#app"), NodeFilter.SHOW_TEXT);
  for (let t; (t = w.nextNode());) {
    const s = t.data.trim(), e = t.parentElement;
    if (!s || (hover && !e.closest("button")) || e.closest(":disabled, [aria-disabled=true], .sr-only, style, script, title, desc")) continue;
    const st = getComputedStyle(e);
    if (st.visibility === "hidden") continue;
    let o = 1, back = null, view = [0, 0, img.width, img.height]; // view = 送ったりはみ出したりして切れる分を除いた、見えている範囲
    for (let q = e; q; q = q.parentElement) {
      const c = getComputedStyle(q); o *= c.display === "none" ? 0 : +c.opacity; // SVG の字は、消してあっても場所を返すので、ここで外す
      if (c.backfaceVisibility === "hidden") back = q;
      if (q !== e && c.overflow !== "visible" && !(q instanceof SVGElement) && q !== document.body && q !== document.documentElement) { const b = q.getBoundingClientRect(); view = [Math.max(view[0], b.left), Math.max(view[1], b.top), Math.min(view[2], b.right), Math.min(view[3], b.bottom)]; }
    }
    if (o < 0.7) continue;
    const svg = e instanceof SVGElement, f = rgba(svg ? st.fill : st.color);
    if (!f[3]) continue; // 色を「透明」にした字は、わざと隠した物
    const size = parseFloat(st.fontSize) * (svg ? e.getScreenCTM()?.a || 1 : 1), need = size >= 24 || (size >= 18.5 && +st.fontWeight >= 700) ? 3 : 4.5;
    const range = document.createRange();
    range.selectNodeContents(t);
    for (const r of range.getClientRects()) {
      const x = Math.floor(Math.max(view[0], r.left)), y = Math.floor(Math.max(view[1], r.top)), wide = Math.ceil(Math.min(view[2], r.right)) - x, high = Math.ceil(Math.min(view[3], r.bottom)) - y;
      if (wide < 4 || high < Math.min(8, r.height * 0.6)) continue;
      const at = document.elementFromPoint(x + wide / 2, y + high / 2), part = (q) => q?.closest(".deck-top, .deck-nav, .deck-card, .deck-stage, .deck-rail");
      if (part(at) && part(at) !== part(e) && !part(at).contains(e)) continue; // 上の帯、カード、送りのボタンの下に隠れている
      if (back && !back.contains(at)) continue; // 裏返した札の、いま見えない面
      const d = cx.getImageData(x, y, wide, high).data, n = new Map();
      for (let i = 0; i < d.length; i += 4) { const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3), v = n.get(k) || [0, 0, 0, 0]; v[0]++; v[1] += d[i]; v[2] += d[i + 1]; v[3] += d[i + 2]; n.set(k, v); }
      const seen = [...n.values()].sort((a, b) => b[0] - a[0]).map(([c, ...v]) => v.map((z) => z / c)), a = (f[3] / 255) * o;
      const mix = (bg) => [0, 1, 2].map((i) => f[i] * a + bg[i] * (1 - a)), bg = seen.find((c) => far(c, mix(c)) > 12) || seen[0], fg = mix(bg);
      if (far(bg, fg) > 12 && !seen.some((c) => far(c, fg) < 60)) continue; // 字の色の点がない = ほかの物の下に隠れている
      if (far(bg, fg) <= 12 && !(at && (at.contains(e) || e.contains(at)))) continue;
      const k = ratio(fg, bg);
      if (k < need - 0.05) out.add(`「${s.slice(0, 12)}」${k.toFixed(1)}倍 (${String(e.className?.baseVal ?? e.className) || e.tagName}${e.closest("button") ? " < " + e.closest("button").className : ""})`);
    }
  }
  return [...out];
};

/** いまの画面の、読みにくい字を返す */
export async function contrast(p) {
  const shot = async (hover) => p.evaluate(judge, [(await p.screenshot({ scale: "css" })).toString("base64"), hover]);
  const out = await shot(false), cdp = await p.context().newCDPSession(p);
  try {
    await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: 0 }), { nodeIds } = await cdp.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: ".deck-main button:not(:disabled)" });
    const force = (list) => Promise.all(nodeIds.slice(0, 120).map((nodeId) => cdp.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: list }).catch(() => {})));
    await force(["hover"]); await p.waitForTimeout(260);
    out.push(...(await shot(true)).filter((x) => !out.includes(x)).map((x) => x + " マウスを乗せたとき"));
    await force([]);
  } finally { await cdp.detach().catch(() => {}); }
  return out;
}
