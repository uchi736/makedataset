/* 要素を組み立てる小さな道具と、数の書き方。 */
(function (M) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const PROPS = new Set(["value", "checked", "disabled", "selected", "hidden", "textContent"]);

  function build(el, cls, args) {
    if (cls) el.setAttribute("class", cls);
    let [props, ...kids] = args;
    if (props == null || props instanceof Node || Array.isArray(props) || typeof props !== "object") { kids = args; props = {}; }
    for (const [k, v] of Object.entries(props)) {
      if (typeof v === "boolean" && /^aria-(pressed|checked|selected|expanded)$/.test(k)) { el.setAttribute(k, v); continue; } // 状態を表す印は、偽のときも書く
      if (v == null || v === false) { if (PROPS.has(k)) el[k] = v ?? ""; continue; }
      if (k === "html") el.innerHTML = v; // 教材に書いた固定の文だけに使う。利用者の入力やモデルの出力には使わない
      else if (k === "class") el.setAttribute("class", [cls, v].filter(Boolean).join(" "));
      else if (k === "style" && typeof v === "object") for (const [p, x] of Object.entries(v)) el.style.setProperty(p.startsWith("--") ? p : p.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), x);
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (PROPS.has(k)) el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    for (const k of kids.flat(Infinity)) if (k != null && k !== false && k !== true) el.append(k instanceof Node ? k : String(k));
    return el;
  }
  const split = (t) => { const [n, ...c] = t.split("."); return [n || "div", c.join(" ")]; };

  /** h("p.note", {onclick}, "文", 子要素, …) */
  M.h = (tag, ...a) => { const [n, c] = split(tag); return build(document.createElement(n), c, a); };
  /** SVG の要素 */
  M.s = (tag, ...a) => { const [n, c] = split(tag); return build(document.createElementNS(NS, n), c, a); };
  /** 見出しの文を、読点や句点のあとで折れるように分ける。区切りの中は、入りきらないときだけ折れる */
  M.phrase = (t) => t.match(/[^、。？]+[、。？]?[」）]?/g).map((x) => M.h("span.phrase", x));
  M.put = (el, ...kids) => { el.replaceChildren(); return add(el, kids); };

  const UNITS = [[1e12, "兆"], [1e8, "億"], [1e4, "万"]];
  const nf = (d) => new Intl.NumberFormat("ja-JP", { maximumFractionDigits: d });
  const sig = (x) => nf(x < 10 ? 1 : 0).format(x);
  M.fmt = {
    int: (n) => nf(0).format(n),
    num: (n, d = 2) => nf(d).format(n),
    fixed: (n, d = 2) => n.toFixed(d),
    /** 確率。0や100に見えてしまう値は「0.1%未満」「99.9%以上」と書く */
    pct: (p, d = 1) => {
      const unit = 10 ** -d, half = unit / 200;
      return p > 0 && p < half ? `${unit.toFixed(d)}%未満` : p < 1 - 1e-6 && p > 1 - half ? `${(100 - unit).toFixed(d)}%以上` : (p * 100).toFixed(d) + "%";
    },
    /** 387744 → 39万 / 4.05e11 → 4,050億 */
    big: (n) => { for (const [u, s] of UNITS) if (n >= u) return sig(n / u) + s; return nf(0).format(n); },
    bytes: (n) => { const u = ["バイト", "KB", "MB", "GB", "TB"]; let i = 0; while (n >= 1000 && i < 4) { n /= 1000; i++; } return (n >= 100 || i === 0 ? nf(0) : nf(1)).format(n) + (i ? " " : "") + u[i]; },
    ms: (n) => (n >= 1000 ? nf(1).format(n / 1000) + "秒" : nf(n < 10 ? 1 : 0).format(n) + "ミリ秒"),
    date: (t) => { const d = new Date(t); return `${d.getMonth() + 1}月${d.getDate()}日`; },
  };

  /** 入れた文字を数に直す。「1.6万」「1万6千」のような書き方も読む。単位が「億個」なら「7,000億」は7,000。読めなければ NaN */
  M.readNumber = (text, unit = "") => {
    const value = (t) => {
      for (const [k, n] of [["兆", 1e12], ["億", 1e8], ["万", 1e4], ["千", 1e3], ["百", 100]]) {
        const [head, rest] = t.split(k);
        if (rest != null) return (head || n > 1e3 ? value(head) : 1) * n + (rest ? value(rest) : 0);
      }
      return /^[\d.]+$/.test(t) ? parseFloat(t) : NaN;
    };
    const t = text.normalize("NFKC").replace(/[,\u3001\s]/g, "").replace(/^(約|およそ)/, "").replace(/[^\d兆億万千百割]+$/, "");
    const big = { 億: 1e8, 万: 1e4 }[unit[0]] || 1; // 単位が「億個」なら、「7,000億」も「0.7兆」も 7,000
    return big > 1 && /[兆億万]/.test(t) ? value(t) / big : value(t);
  };

  /** 語の説明を開く印。教材の文では [[token|トークン]] と書く */
  M.rich = (html) => html.replace(/([\uff08\u300c\u300e\u3014]?)\[\[([\w-]+)\|([^\]]+)\]\]([\u3001\u3002\u300d\uff09\u300f\u30fb]?)/g, (_, open, k, t, end) => { // 直前の開きかっこや、直後の句読点だけが別の行へ離れないよう、ひとまとまりにする
    const b = `<button type="button" class="term" data-term="${k}">${t}</button>`;
    return open || end ? `<span class="keep">${open}${b}${end}</span>` : b;
  });
  /** 章だけで使う見た目を1度だけ足す。クラス名は l-<章>- で始める */
  M.css = (id, text) => { if (!document.getElementById("css-" + id)) document.head.append(M.h("style", { id: "css-" + id }, text)); };
  M.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  M.frame = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });
  /** 並びを1つずつ処理する。重い計算でも画面を止めない。onStep(済んだ割合, ここまでの結果)。中止されたら null を返す */
  M.slowly = async (list, fn, { signal, onStep } = {}) => {
    const out = [];
    let at = performance.now();
    for (let i = 0; i < list.length; i++) {
      let r = fn(list[i], i);
      if (typeof r?.next === "function") { // 1項目が重いときは、fn を生成器にすると、項目の途中でも画面に譲る
        let x;
        while (!(x = r.next()).done) if (performance.now() - at >= 24) { await M.frame(); if (signal?.aborted) return null; at = performance.now(); }
        r = x.value;
      }
      out.push(r);
      if (performance.now() - at < 24) continue;
      onStep?.((i + 1) / list.length, out);
      await M.frame();
      if (signal?.aborted) return null;
      at = performance.now();
    }
    onStep?.(1, out);
    return out;
  };
  M.calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  /** 隠れている所を、見える所まで画面を送る。1回描いてから送るので、出したばかりの要素にも使える。動きを減らす設定なら、すぐ移る
      block: "nearest"=見えていれば動かさない "start"=上端へ "center"=中ほどへ */
  M.show = async (el, block = "nearest") => { await M.frame(); el.scrollIntoView({ block, behavior: M.calm() ? "auto" : "smooth" }); };
})((globalThis.Mame ??= {}));
