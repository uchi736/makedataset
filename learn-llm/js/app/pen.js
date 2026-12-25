/* 鉛筆の線。図の枠、豆LLMの箱、矢印、丸囲みを、少し反る線で描く。
   決まり: ゆれは2pxほどまで。文字と数字はゆらさない。札とボタンは、形をはっきり保つ (ここでは描かない)。
   同じ種 (seed) なら、何度描いても同じ線になる。描き直しても、線は震えない。

   使い方
     const P = M.pen("箱の名前");                    種は、文字でも数でもよい。返る P は、path の d を作る筆
       P.line(x1, y1, x2, y2)                        まっすぐ引こうとした線 (少し反る)
       P.rect(x, y, 幅, 高さ)                        四角 (角が、わずかに行きすぎる)
       P.ring(cx, cy, rx, ry)                        ひと筆の丸
       P.arrow(x1, y1, x2, y2, 矢じりの大きさ)       矢印。[線, 矢じり] の2本
       P.head(x, y, 向きx, 向きy, 大きさ)            矢じりだけ
       P.through([[x, y], …])                        点の並びを通る、なめらかな線
       P.hatch(x, y, 幅, 高さ, 間隔)                 斜線の面 (量や範囲を表す面に使う)
     M.sketch(幅, 高さ, { label }, …中身)            鉛筆で描く SVG。label を渡すと、読み上げに伝わる絵になる
     M.stroke(d, "shu go")                           d (1本か、並び) を線にする。
                                                     ai=藍 / shu=朱 / thin=細い / soft=薄い / go=なぞって描く (親に .draw を付けると動く)
     M.ink(el, { seed, tone: "ai" | "shu" })         要素のふちを、鉛筆の線にする (CSS の枠線の代わり)。大きさが変わると描き直す
     M.maru(true) / M.maru(false)                    丸つけの丸と、ばつ印
     M.bean()                                        豆LLMの印 */
(function (M) {
  "use strict";
  const { s } = M;

  const hash = (t) => { let a = 2166136261; for (const c of String(t)) a = Math.imul(a ^ c.codePointAt(0), 16777619); return a >>> 0; };
  const n1 = (v) => String(Math.round(v * 10) / 10);

  /** 筆。返すのは、path の d を作る関数の集まり */
  const pen = (M.pen = (seed = 1) => {
    const r = M.rng(typeof seed === "number" ? seed : hash(seed)), j = (k = 1) => (r() * 2 - 1) * k;
    const P = {
      r, j,
      line(x1, y1, x2, y2, k = 1) {
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const bow = j(Math.min(2.2, 0.35 + len * 0.011) * k), e = Math.min(1.3, len * 0.04) * k, t = 0.35 + r() * 0.3;
        const a = [x1 + ux * j(e) + j(0.45 * k), y1 + uy * j(e) + j(0.45 * k)], b = [x2 + ux * j(e) + j(0.45 * k), y2 + uy * j(e) + j(0.45 * k)];
        return `M${n1(a[0])} ${n1(a[1])}Q${n1(x1 + dx * t - uy * bow)} ${n1(y1 + dy * t + ux * bow)} ${n1(b[0])} ${n1(b[1])}`;
      },
      rect(x, y, w, hh, k = 1) {
        const o = () => 1.3 * k * r();
        return P.line(x - o(), y, x + w + o(), y, k) + P.line(x + w, y - o(), x + w, y + hh + o(), k) + P.line(x + w + o(), y + hh, x - o(), y + hh, k) + P.line(x, y + hh + o(), x, y - o(), k);
      },
      through(pts) {
        let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
        for (let i = 1; i < pts.length - 1; i++) d += `Q${n1(pts[i][0])} ${n1(pts[i][1])} ${n1((pts[i][0] + pts[i + 1][0]) / 2)} ${n1((pts[i][1] + pts[i + 1][1]) / 2)}`;
        const z = pts[pts.length - 1];
        return d + `L${n1(z[0])} ${n1(z[1])}`;
      },
      ring(cx, cy, rx, ry, k = 1) {
        const n = 14, t0 = -2.3 + j(0.3), pts = [];
        for (let i = 0; i <= n + 1; i++) { const t = t0 + (i / n) * Math.PI * 2, g = 1 + j(0.03 * k) - (i > n - 1 ? 0.05 * (i - n + 1) : 0); pts.push([cx + Math.cos(t) * rx * g, cy + Math.sin(t) * ry * g]); }
        return P.through(pts);
      },
      head(x, y, ux, uy, size = 8) {
        const back = (t) => [x - size * (ux * Math.cos(t) - uy * Math.sin(t)), y - size * (ux * Math.sin(t) + uy * Math.cos(t))];
        const a = back(0.5 + j(0.07)), b = back(-0.5 + j(0.07));
        return `M${n1(a[0])} ${n1(a[1])}L${n1(x)} ${n1(y)}L${n1(b[0])} ${n1(b[1])}`;
      },
      arrow(x1, y1, x2, y2, size = 8) { const len = Math.hypot(x2 - x1, y2 - y1) || 1; return [P.line(x1, y1, x2, y2), P.head(x2, y2, (x2 - x1) / len, (y2 - y1) / len, size)]; },
      hatch(x, y, w, hh, gap = 6, k = 1) {
        let d = "";
        for (let o = gap * (0.4 + r() * 0.5); o < w + hh; o += gap * (0.82 + r() * 0.36)) {
          const a = Math.max(0, o - hh), b = Math.min(w, o);
          if (b - a > 1.5) d += P.line(x + a, y + o - a, x + b, y + o - b, 0.45 * k);
        }
        return d;
      },
    };
    return P;
  });

  /* 枠を描き直す見張りは、1つを使い回す */
  const watch = new ResizeObserver((list) => { for (const e of list) e.target._ink?.(); });

  M.ink = (el, { seed = "ink", tone = "", k = 1 } = {}) => {
    const path = s("path"), svg = s("svg", { class: "ink " + tone, "aria-hidden": "true", focusable: "false" }, path);
    let was = "";
    el._ink = () => {
      const w = el.offsetWidth, hh = el.offsetHeight, now = w + "x" + hh;
      if (svg.parentNode !== el) el.append(svg); // 中身を入れかえても、枠は残す
      if (!w || !hh || now === was) return;
      was = now;
      svg.setAttribute("viewBox", `0 0 ${w} ${hh}`);
      path.setAttribute("d", pen(seed).rect(0.9, 0.9, w - 1.8, hh - 1.8, k));
    };
    el.classList.add("inked");
    el.append(svg);
    watch.observe(el);
    return el;
  };

  M.sketch = (w, hh, { cls = "", label, ...rest } = {}, ...kids) => s("svg", { class: "pen-svg " + cls, viewBox: `0 0 ${w} ${hh}`, width: w, height: hh, role: label ? "img" : null, "aria-label": label, "aria-hidden": label ? null : "true", focusable: "false", ...rest }, kids);
  M.stroke = (d, cls = "") => [d].flat().map((x) => s("path", { class: cls || null, d: x, pathLength: / go\b/.test(" " + cls) ? 1 : null }));
  M.maru = (ok = true) => s("svg", { class: "maru " + (ok ? "ok" : "ng"), viewBox: "0 0 60 60", "aria-hidden": "true", focusable: "false" }, s("path", { d: ok ? "M36 7C18 4 6 17 8 33c2 15 18 22 32 16 13-6 17-24 8-35C41 6 28 5 19 11" : "M13 12C22 22 35 36 48 48M47 11C37 21 24 36 12 49" }));
  M.bean = () => s("svg", { class: "bean", viewBox: "0 0 20 14", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M2.6 6.2C2.2 2.8 5.6 1 9.4 1.4c3 .3 4.2 1.6 6.2 1.6 1.8 0 3 1.4 3 3.4 0 3.4-3.2 6.2-8 6.4C6.4 13 3 10.4 2.6 6.2z" }), s("path", { d: "M7.5 4.6c1.5 1 3.3 1.2 5 .6" }));
})((globalThis.Mame ??= {}));
