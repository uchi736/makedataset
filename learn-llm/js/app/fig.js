/* 図の部品。どの節も、ここにある部品を組み合わせて舞台 (図) を作る。見た目は css/note.css の「図の部品」。

   色・面・線の決まり (全節で変えない)
     藍 = 学ぶ人やアプリが渡すもの・動かすもの、押せる所 / 朱 = モデルが返すもの、モデルの中身、先生の丸つけ / 鉛筆 = 仕組みの線、添え書き、比べる相手
     斜線 = 量や範囲 / べた塗り = いま注目している1つ / 破線 = まだ決まっていない所 / 方眼 = 図を描く紙
     活字の数字は本物の値、鉛筆の線は説明の線。縮めた模型には「模型」と書く

   部品の一覧 (使い方は、それぞれの冒頭の説明書き)
     札        fig.tk 札1枚 / fig.tokens 札の列 / fig.blank 次のトークンの場所 / fig.ring 丸で囲む / fig.fly 札が飛ぶ動き
     箱と矢印  fig.box 豆LLMの箱 / fig.arrow 矢印 / fig.pipe 箱と、入る矢印・出る矢印
     確率      fig.bars 確率の棒 / fig.vocab 語彙の方眼 / fig.lot くじの帯 / fig.pair 対比の棒 / fig.pct 小さな確率の書き方
     流れ      fig.loop くり返しの輪 / fig.flow 小さな流れ図
     量        fig.scale 縮尺の図 / fig.window コンテキストウィンドウの枠と会話の帯
     答え      fig.reply モデルの答えの吹き出し
     進み方    fig.picks 予想の札 / fig.push 押すボタン / fig.icon 小さな絵
     名札      fig.cap 図の中の名札 / fig.tag 「渡す」「返る」の札 / fig.part 名前つきのまとまり / fig.scene 舞台の外枠
     組み立て  fig.writer 続きを選んで文章を伸ばす図
     その2     操作のある大きな図は js/app/figset.js にある: fig.lane 枠つきの段 / fig.papers 並べた紙 / fig.desk 仕分けの机 / fig.line 鉛筆の折れ線 / fig.tally 点の集計 /
               fig.blocks 積み木 / fig.stack 積み上げの帯 / fig.cells マスの並び / fig.marks 丸つけの表 / fig.map 地図 / fig.koma コマ割り / fig.talk 会話の吹き出し

   約束: 大きな部品は { el, … } を返し、el を舞台に置く。札1枚・名札・ボタン・絵のような小さな部品は、要素そのものを返す。
         図の中の名札 (fig.cap) は1つ14字まで。数は M.fmt で書く。押す所は44px以上。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt } = M;
  const fig = (M.fig = {});
  const THIN = /^[、。「」]$/, MARK = /^〔.*〕$/;
  const face = (t) => (t === "\n" ? "↵" : t === " " ? "␣" : t);
  const cx = (...a) => a.filter(Boolean).join(" ") || null;
  const pen = (seed) => M.pen(seed);
  fig.face = face;

  /* ------------------------------------------------ 小さな絵・名札・ボタン */

  const ICON = {
    see: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    guess: '<circle cx="12" cy="12" r="10"/><path d="M8.5 9a3.5 3.5 0 116 2.4c-1.2 1-2.5 1.7-2.5 3.3"/><path d="M12 18.4v.2"/>',
    touch: '<path d="M9 11V5.5a1.8 1.8 0 013.6 0V11m0-1.5a1.7 1.7 0 013.4 0V12m0-1a1.7 1.7 0 013.4 0v4.5c0 3.5-2.3 6-5.7 6h-1.2c-2 0-3.3-.8-4.5-2.3L4.6 15.8a1.7 1.7 0 012.7-2.1L9 15.5V11"/>',
    got: '<path d="M14.5 3.2C8 2 3 6.5 3.6 12.6c.6 5.6 6.3 8.6 11.5 6.5 5-2 6.5-8.7 3-12.8C15.5 3.5 10.5 3 7 5.4"/>',
    replay: '<path d="M4 12a8 8 0 108-8H7"/><path d="M10 1L7 4l3 3"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 018 0V11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    flip: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
    skip: '<path d="M5 5l8 7-8 7zM18 5v14"/>',
  };
  /** 小さな絵。name: see 見る / guess 予想する / touch さわる / got 分かる / replay / undo / lock / plus / play / list / flip / skip */
  fig.icon = (name, cls) => { const el = s("svg", { class: cx("f-icon", cls), viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }); el.innerHTML = ICON[name] || ""; return el; };

  /** 図の中の名札。1つ14字まで。tone: "ai" 藍 / "shu" 朱 / "" 鉛筆。例: fig.cap("札1枚が、1トークン") */
  fig.cap = (text, tone = "") => h("span.f-cap", { class: tone || null }, text);
  /** 「渡す」(藍) と「返る」(朱) の札。色の決まりを、言葉でも添える。例: fig.tag("渡す") */
  fig.tag = (text, tone = text === "返る" ? "shu" : "ai") => h("span.f-tag", { class: tone }, text);
  /** 名前つきのまとまり。例: fig.part([fig.tag("渡す"), "読ませる文章"], strip.el) */
  fig.part = (label, ...kids) => h("div.f-part", h("p.f-part-label", label), kids.map((k) => (k && k.el) || k));
  /** 舞台の外枠。節の scene は、これを el として返す。例: fig.scene("next1", strip.el, pipe.el, bars.el)。クラス名は f-<名前> */
  fig.scene = (name, ...kids) => h("div.f-scene", { class: "f-" + name }, kids.map((k) => (k && k.el) || k));
  /** 押すボタン (舞台やカードの中の操作)。fill: 藍で塗る (いちばん押してほしい1つ) / quiet: 細い枠 (戻す・やり直す) / icon: fig.icon の名前
      例: fig.push("1周まわす", () => turn(), { fill: true, icon: "replay" }) */
  fig.push = (label, onclick, { fill = false, quiet = false, icon, ...rest } = {}) => h("button.f-push", { type: "button", class: cx(fill && "fill", quiet && "quiet"), onclick, ...rest }, icon && fig.icon(icon), h("span", label));

  /** とても小さい確率も、0 と書かずに出す。0.05%より小さいときだけ、桁を増やす */
  fig.pct = (p) => { if (p >= 0.0005) return fmt.pct(p, 1); const x = p * 100; return x < 1e-6 ? "0.000001%未満" : x.toFixed(Math.min(6, Math.max(2, Math.ceil(-Math.log10(x))))) + "%"; };

  /* ------------------------------------------------ 札 (トークン) */

  /** 札1枚。kind (空白で区切って重ねられる):
        given 渡した文章 (藍の下線) / mine 学ぶ人が選んだ・入れかえた (藍の面) / auto モデルが書いた (朱の下線) / sm 小さい / new いま付いた (下から入る)
      〔問〕のような印の札と、句読点の札は、自動で形を変える。例: fig.tk("太郎", "given") */
  fig.tk = (t, kind = "", props = {}) => h("span.f-tk", { class: cx(kind, THIN.test(t) && "thin", MARK.test(t) && "mk"), ...props }, face(t));
  /** 次のトークンが入る場所。まだ決まっていないので、破線。wait: 真なら、ゆっくり点滅して「待っている」ことを示す */
  fig.blank = ({ small = false, wait = true, text = "？" } = {}) => h("span.f-tk.blank", { class: cx(small && "sm", wait && "wait"), "aria-hidden": "true" }, text);
  /** 札を、ひと筆の丸で囲む (「ここが違う」の印)。例: fig.ring(strip.tiles[2]) */
  fig.ring = (el, seed = el.textContent) => { el.classList.add("ringed"); el.append(s("svg", { class: "f-ring", viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }, s("path", { d: pen(seed).ring(50, 50, 46, 43) }))); return el; };

  /** 札の列。文章を、トークンの札に切って並べる。
        const strip = fig.tokens({ label: "読ませる文章" });      small: 真なら小さな札
        strip.set(items, { blank });                               並べ直す
          items: 文字か {t, kind, fresh, ring, onClick, label} の並び。kind は fig.tk と同じ。fresh: いま付いた札 / ring: 丸で囲む
                 onClick があると、押して入れかえられる札 (藍の枠に、上下の矢印) になる。label は、その札の読み上げの名前
          blank: 真なら、最後に「次のトークンの場所」を置く。"wait" なら点滅させる
          tail:  数を渡すと、それより長い列は、後ろのその数だけを見せる (前は「…」の札1枚にまとめる。図の高さを保つため)
        strip.tiles / strip.last / strip.blank                     いま並んでいる札の要素 (fig.fly の行き先などに使う)
      文章を札にするには: tok.split("太郎は川で").map((t) => ({ t, kind: "given" })) */
  const swap = () => s("svg", { class: "f-swap", viewBox: "0 0 11 15", "aria-hidden": "true", focusable: "false" }, s("path", { d: "M2 5l3.5-3.5L9 5M2 10l3.5 3.5L9 10" }));
  fig.tokens = ({ label = "文章", small = false } = {}) => {
    const el = h("p.f-tks", { class: small ? "sm" : null });
    let tiles = [], blank = null;
    const set = (items, { blank: b = false, tail = 0 } = {}) => {
      const list = items.map((x) => (typeof x === "string" ? { t: x } : x)), cut = tail && list.length > tail ? list.length - tail : 0;
      tiles = list.slice(cut).map((x, i) => {
        const cls = cx(x.kind, small && "sm", x.fresh && "new");
        const e = x.onClick ? h("button.f-tk.press", { type: "button", class: cls, "aria-label": x.label || `${face(x.t)}（押すと入れかわります）`, onclick: x.onClick }, face(x.t), swap()) : fig.tk(x.t, cls);
        if (x.ring) fig.ring(e, x.ring === true ? x.t + i : x.ring);
        return e;
      });
      blank = b ? fig.blank({ small, wait: b === "wait" }) : null;
      el.setAttribute("role", list.some((x) => x.onClick) ? "group" : "img");
      el.setAttribute("aria-label", `${label}：${list.map((x) => x.t).join("")}${b ? "（次のトークンは、まだ決まっていない）" : ""}。${list.length}トークン`);
      put(el, cut > 0 && h("span.f-tk.mk.more", { class: small ? "sm" : null }, `…前の${cut}`), tiles, blank);
    };
    return { el, set, get tiles() { return tiles; }, get last() { return tiles[tiles.length - 1]; }, get blank() { return blank; } };
  };

  /** 飛んで行く札。from (要素か、先に測っておいた四角) の場所から、to の場所へ、札が動く。データが流れたことを表す。
      動きを減らす設定では、何もしない。例: await fig.fly(bars.row(id).tile, strip.last) */
  fig.fly = async (from, to, { ms = 380 } = {}) => {
    if (M.calm() || !to?.isConnected || !from || from.isConnected === false) return;
    const a = from.getBoundingClientRect ? from.getBoundingClientRect() : from, b = to.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const g = to.cloneNode(true);
    g.classList.remove("new"); g.classList.add("f-fly");
    Object.assign(g.style, { position: "fixed", left: b.left + "px", top: b.top + "px", width: b.width + "px", height: b.height + "px", margin: "0", zIndex: "70", pointerEvents: "none" });
    document.body.append(g);
    to.style.visibility = "hidden";
    try { await g.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.3, .7, .2, 1)" }).finished; } catch {}
    g.remove(); to.style.visibility = "";
  };

  /** 動かない札の列。kind は札の種類 ("given" 渡した / "auto" モデルが書いた / "mine")。例: fig.strip(["ある日", "、", "太郎", "は"], "given") */
  fig.strip = (list, kind) => h("div.f-tks", { role: "img", "aria-label": list.join("") }, list.map((t) => { const el = fig.tk(t); if (kind) el.classList.add(kind); return el; }));

  /* ------------------------------------------------ 豆LLMの箱と矢印 */

  /** 豆LLMの箱。鉛筆の枠に、鉛筆の斜線 (仕組みの中身)。
        const box = fig.box({ name: "豆LLM", sub: "重み 387,744個" });   sub を "" にすると、名前だけ
        box.busy(true) / box.busy(false)     計算しているあいだ、斜線が流れる
        box.run()                            1回ぶんだけ流す
        box.sub("計算 3回")                  小さな字を書きかえる */
  fig.box = ({ name = "豆LLM", sub = "小さな本物のLLM", seed = "box" } = {}) => {
    const note = h("small", sub || "");
    note.hidden = !sub;
    const el = M.ink(h("div.f-box", { role: "img", "aria-label": `${name}${sub ? `（${sub}）` : ""}` }, h("b", M.bean(), name), note), { seed, k: 0.8 });
    return {
      el,
      sub(t) { note.textContent = t; note.hidden = !t; el.setAttribute("aria-label", `${name}${t ? `（${t}）` : ""}`); },
      busy(on) { el.classList.toggle("busy", !!on); },
      run() { if (M.calm()) return; el.classList.remove("run"); void el.offsetWidth; el.classList.add("run"); },
    };
  };

  /** 鉛筆の矢印。dir: "down" | "right" | "left" | "up" / len: 長さ / tone: "ai" | "shu" | ""。親に .draw が付くと、なぞって描く */
  fig.arrow = ({ dir = "down", len = 22, tone = "", seed = "arrow" } = {}) => {
    const P = pen(seed + dir), tall = dir === "down" || dir === "up", a = dir === "down" || dir === "right" ? [2, len - 3] : [len - 2, 3];
    return M.sketch(tall ? 22 : len, tall ? len : 22, { cls: "f-arrow" }, M.stroke(tall ? P.arrow(11, a[0], 11, a[1], 7) : P.arrow(a[0], 11, a[1], 11, 7), cx(tone, "go")));
  };

  /** 箱と、入る矢印・出る矢印。「読む → 豆LLM → 確率を出す」を1つにまとめたもの。札の列と確率の棒のあいだに置く。
        const pipe = fig.pipe({ into: "読む", out: "確率を出す", sub: "重み 387,744個" });
        pipe.run()              矢印をなぞり、箱の斜線を流す (計算した、という合図)
        pipe.busy(true/false)   計算しているあいだの表示
        pipe.box                中の fig.box
      狭い舞台では横1列、広い舞台では縦に並ぶ (見た目だけが変わる) */
  fig.pipe = ({ into = "読む", out = "確率を出す", name = "豆LLM", sub = "小さな本物のLLM", seed = "pipe" } = {}) => {
    const box = fig.box({ name, sub, seed: seed + "box" });
    box.el.removeAttribute("role"); box.el.removeAttribute("aria-label");
    const a = h("span.f-pipe-in", fig.cap(into), fig.arrow({ seed: seed + "a" })), b = h("span.f-pipe-out", fig.arrow({ seed: seed + "b" }), fig.cap(out));
    const el = h("div.f-pipe", { role: "img", "aria-label": `${into}。${name}${sub ? `（${sub}）` : ""}。${out}。` }, a, box.el, b);
    return {
      el, box,
      run() { if (M.calm()) return; el.classList.remove("draw"); void el.offsetWidth; el.classList.add("draw"); box.run(); },
      busy(on) { box.busy(on); el.classList.toggle("busy", !!on); },
    };
  };

  /* ------------------------------------------------ 確率の棒 */

  /** 確率の棒。次のトークンの候補を、札と、朱の斜線の棒で見せる。棒の長さは確率そのもの (右端が100%)。
        const bars = fig.bars({ tok, n: 5 });
          onPick(id, p, row) を渡すと、行が押せるようになる (札が藍の枠になる)
          tail: 真なら、残りをまとめた「ほか○個」の行を足す / small: 真なら行を低くする
        bars.update(probs, o)       probs は語彙の数だけ並んだ確率。o は次のとおり (どれも省ける)
          n / ids     見せる数、または見せるトークンの番号の並び (省くと確率の高い順)
          hot         いま注目している1つ (番号)。べた塗りになる
          dim(id)     真を返した行を薄くする
          was         比べる相手の確率の並び (入れかえる前など)。鉛筆の縦線で示す
          mine        学ぶ人の予想 (番号)。藍の添え書き「あなたの予想」が付く
          grow        真なら、棒を0から伸ばす
          lock        真なら、押せなくする
        bars.row(id)                その行の要素 (row.tile が札。fig.fly の出発点に使う)
        bars.clear()                行をすべて消す */
  fig.bars = ({ tok, n = 5, onPick, tail = false, small = false, label = "次に来るトークンの確率" } = {}) => {
    const el = h("div.f-bars", { class: small ? "sm" : null, role: onPick ? "group" : "list", "aria-label": label }), live = new Map();
    const make = (id) => {
      const fill = h("i"), was = h("b", { hidden: true }), val = h("span.f-bar-val"), note = h("span.f-bar-note", { hidden: true }, "あなたの予想"), tile = fig.tk(tok.vocab[id], "sm");
      const row = h(onPick ? "button.f-bar" : "div.f-bar", { type: onPick ? "button" : null, role: onPick ? null : "listitem", onclick: onPick ? () => onPick(id, row.p, row) : null }, tile, h("span.f-bar-track", fill, was), val, note);
      row.tile = tile;
      row.set = (p, o) => {
        row.p = p;
        if (o.grow && !M.calm()) { fill.style.transition = "none"; fill.style.width = "0%"; void fill.offsetWidth; fill.style.transition = ""; }
        fill.style.width = Math.min(100, p * 100) + "%";
        was.hidden = o.was == null || o.was < 0.004 || Math.abs(o.was - p) < 0.004; // 0に重なる印や、動かなかった印は、かえって読みにくい
        if (o.was != null) was.style.left = Math.min(100, o.was * 100) + "%";
        val.textContent = fmt.pct(p);
        note.hidden = !o.mine;
        row.classList.toggle("hot", !!o.hot); row.classList.toggle("dim", !!o.dim); row.classList.toggle("mine", !!o.mine);
        if (onPick) row.disabled = !!o.lock;
        row.setAttribute("aria-label", `${face(tok.vocab[id])} ${fmt.pct(p)}${o.mine ? "（あなたの予想）" : ""}${o.was != null && !was.hidden ? `、変える前は${fmt.pct(o.was)}` : ""}`);
      };
      return row;
    };
    const rest = tail && (() => {
      const fill = h("i"), val = h("span.f-bar-val"), name = h("span.f-tk.sm.mk");
      const row = h("div.f-bar.tail", { role: "listitem" }, name, h("span.f-bar-track", fill), val);
      row.set = (p, k) => { name.textContent = `ほか${k}個`; fill.style.width = Math.min(100, p * 100) + "%"; val.textContent = fmt.pct(p); row.setAttribute("aria-label", `ほかの${k}個の合計 ${fmt.pct(p)}`); };
      return row;
    })();
    const update = (probs, o = {}) => {
      const list = o.ids ? o.ids.map((id) => ({ id, p: probs[id] })) : M.top(probs, o.n || n), seen = new Set();
      const rows = list.map(({ id, p }) => { seen.add(id); if (!live.has(id)) live.set(id, make(id)); const r = live.get(id); r.set(p, { hot: o.hot === id, dim: o.dim && o.dim(id), was: o.was ? o.was[id] : null, mine: o.mine === id, grow: o.grow, lock: o.lock }); return r; });
      if (rest) { rest.set(Math.max(0, 1 - list.reduce((a, x) => a + x.p, 0)), probs.length - list.length); rows.push(rest); }
      for (const [id, r] of live) if (!seen.has(id)) { r.remove(); live.delete(id); }
      const had = document.activeElement;
      rows.forEach((r, i) => { if (el.children[i] !== r) el.insertBefore(r, el.children[i] || null); });
      if (had && had !== document.activeElement && el.contains(had)) had.focus({ preventScroll: true }); // 並べかえても、押していた行を選んだままにする
    };
    return { el, update, row: (id) => live.get(id), clear() { for (const r of live.values()) r.remove(); live.clear(); rest && rest.remove(); } };
  };

  /** 決まった値の、確率の棒。確認テストの図や、もとの値を写した図に使う (計算はしない)。例: fig.rows([["川", 0.176], ["山", 0.152]]) */
  fig.rows = (list) => h("div.f-bars.sm", { role: "list" }, list.map(([t, p]) => h("div.f-bar", { role: "listitem", "aria-label": `${t} ${fmt.pct(p)}` }, fig.tk(t, "sm"), h("span.f-bar-track", h("i", { style: { width: p * 100 + "%" } })), h("span.f-bar-val", fmt.pct(p)))));

  /* ------------------------------------------------ 図の上をなぞる */

  /** 図の上を、指やマウスでなぞる。マウスなら押した所からすぐ、指なら、横へ動くか、動かずに離れたときに go(イベント) を呼ぶ
      (画面を縦に送ろうとして触れただけで、値が変わったり、めあてが済んだりしないように。box には touch-action: pan-y を付けておく)
        const d = fig.drag(box, go, { can, start, end });   can(イベント) が偽なら受けない / start() 触れたとき / end(イベント) 動かしたあと、離れたとき
        d.stop()                                            途中でもやめる */
  fig.drag = (box, go, { can = () => true, start, end } = {}) => {
    let held = false, wait = null; // wait = 横へ動くのを待っている、指の置き始めの所
    const stop = () => { held = false; wait = null; }, leave = (e) => { const moved = held && !wait; stop(); if (moved) end?.(e); };
    box.addEventListener("pointerdown", (e) => {
      if (e.button || !can(e)) return;
      held = true; start?.();
      try { box.setPointerCapture(e.pointerId); } catch { /* 試験の作った指には、番号がない */ }
      wait = e.pointerType === "touch" ? [e.clientX, e.clientY] : null;
      if (!wait) go(e);
    });
    box.addEventListener("pointermove", (e) => { if (!held || !can(e) || (wait && Math.abs(e.clientX - wait[0]) < 6)) return; wait = null; go(e); });
    box.addEventListener("pointerup", (e) => { if (held && wait && can(e) && Math.abs(e.clientY - wait[1]) < 10) { wait = null; go(e); } leave(e); });
    box.addEventListener("pointercancel", leave);
    return { stop };
  };

  /* ------------------------------------------------ 語彙の方眼 */

  /** 語彙の方眼。語彙のすべてのトークンを1マスずつ並べ、確率を朱の濃さで塗る (濃さは10倍ごとに1段。100%がいちばん濃い)。
      マスを押すか、下の矢印で確率の高い順にたどると、そのトークンと確率が出る。矢印キーでも1マスずつ読める。
        const grid = fig.vocab({ tok });      cols: 横のマスの数 (省くと、狭い画面で32、広い画面で28)
        grid.update(probs)                    塗り直す。いちばん確率の高いマスを選んだ状態になる */
  fig.vocab = ({ tok, cols = matchMedia("(max-width: 699px)").matches ? 32 : 28 } = {}) => {
    const V = tok.vocab.length, rows = Math.ceil(V / cols), C = 12, W = cols * C, H = rows * C;
    const cells = Array.from({ length: V }, (_, i) => s("rect.c", { x: (i % cols) * C, y: Math.floor(i / cols) * C, width: C, height: C }));
    const sel = s("rect.at", { width: C, height: C, rx: 1.5 });
    const svg = s("svg.f-vocab-grid", { viewBox: `-1 -1 ${W + 2} ${H + 2}`, tabindex: "0", role: "img", focusable: "true" }, s("rect.bg", { x: -0.5, y: -0.5, width: W + 1, height: H + 1 }), cells, sel);
    const rank = h("span.f-vocab-rank"), name = h("span"), val = h("b"), now = h("p.f-vocab-now", { role: "status" }, rank, name, val);
    const step = (d, label, path) => h("button.f-step", { type: "button", "aria-label": label, onclick: () => { const k = order.indexOf(at) + d; if (k >= 0 && k < V) pick(order[k]); } }, s("svg", { viewBox: "0 0 14 14", "aria-hidden": "true", focusable: "false" }, s("path", { d: path })));
    const prev = step(-1, "確率が1つ高いトークンへ", "M9 2L4 7l5 5"), next = step(1, "確率が1つ低いトークンへ", "M5 2l5 5-5 5");
    const tone = (p) => (p <= 0 ? 0 : Math.max(0.06, Math.min(1, 0.06 + (0.94 * (Math.log10(p) + 6)) / 6)));
    const key = h("p.f-vocab-key", { "aria-hidden": "true" }, h("span", "濃さ"), [["100%", 1], ["1%", 1e-2], ["0.01%", 1e-4], ["0.0001%以下", 1e-7]].map(([t, v]) => h("span", h("i", { style: { "--a": (tone(v) * 100).toFixed(0) + "%" } }), t)));
    let probs = null, at = 0, order = [];
    const pick = (i) => {
      if (!probs) return;
      at = Math.max(0, Math.min(V - 1, i));
      const k = order.indexOf(at);
      sel.setAttribute("x", (at % cols) * C); sel.setAttribute("y", Math.floor(at / cols) * C);
      rank.textContent = `${k + 1}位`; put(name, fig.tk(tok.vocab[at], "sm")); val.textContent = fig.pct(probs[at]);
      prev.disabled = k === 0; next.disabled = k === V - 1;
    };
    const hit = (e) => { const b = svg.getBoundingClientRect(), x = Math.floor((((e.clientX - b.left) / b.width) * (W + 2) - 1) / C), y = Math.floor((((e.clientY - b.top) / b.height) * (H + 2) - 1) / C); if (x >= 0 && y >= 0 && x < cols && y * cols + x < V) pick(y * cols + x); };
    svg.addEventListener("pointerdown", hit);
    svg.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "mouse") hit(e); });
    svg.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; if (!d || !probs) return; e.preventDefault(); e.stopPropagation(); pick(at + d); });
    const el = h("div.f-vocab", svg, h("div.f-vocab-read", prev, now, next), key);
    return { el, update(p) {
      probs = p; order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
      cells.forEach((c, i) => c.setAttribute("fill-opacity", tone(p[i]).toFixed(3)));
      svg.setAttribute("aria-label", `語彙${V}個すべての確率を、1マスずつ朱の濃さで表した方眼。高い順に、${order.slice(0, 3).map((i) => `${face(tok.vocab[i])} ${fig.pct(p[i])}`).join("、")}。合計は100%。矢印キーで1マスずつ読めます`);
      pick(order[0]);
    } };
  };

  /* ------------------------------------------------ くじの帯 */

  /** くじの帯。0%〜100%の帯を、確率の幅で区切る。針が落ちた所のトークンが選ばれる (確率に従って選ぶ計算を、そのまま図にしたもの)。
        const lot = fig.lot({ tok });         min: これより細い候補は「ほか」にまとめる (省くと3.5%) / most: 区切る数の上限
        lot.update(probs)                     帯を区切り直す (針は消える)
        const id = lot.drop(0〜1の数)         その位置に針を落とし、当たったトークンの番号を返す。当たった区切りは、べた塗りになる
        lot.mark(番号)                        針は出さずに、そのトークンの区切りだけを、べた塗りにする (前の結果を見せ直すとき)
        lot.clear()                           針と、べた塗りを消す */
  fig.lot = ({ tok, min = 0.035, most = 8 } = {}) => {
    const band = h("div.f-lot-band"), pin = h("span.f-lot-pin", { hidden: true, "aria-hidden": "true" }, s("svg", { viewBox: "0 0 20 22", focusable: "false" }, s("path", { d: "M3.5 1.5h13l-5.3 16.5L10 21l-1.2-3z" })));
    const el = h("div.f-lot", { role: "img" }, h("div.f-lot-box", pin, band), h("p.f-lot-ends", { "aria-hidden": "true" }, h("span", "0%"), h("span", "幅が確率"), h("span", "100%")));
    let order = [], p = null, parts = [], rest = null;
    const all = () => [...parts, rest].filter(Boolean);
    // せまい区切りの名前は、途中で切れるより、出さないほうがよい
    const trim = () => parts.forEach((e) => { const t = e.firstChild; if (t) t.style.visibility = t.scrollWidth > e.clientWidth ? "hidden" : ""; });
    if (globalThis.ResizeObserver) new ResizeObserver(trim).observe(band);
    return {
      el,
      update(probs) {
        p = probs; order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]);
        const big = order.filter((id) => p[id] >= min).slice(0, most), sum = big.reduce((t, id) => t + p[id], 0);
        parts = big.map((id) => { const e = h("span", { style: { width: p[id] * 100 + "%" } }, p[id] >= 0.06 && h("em", face(tok.vocab[id]))); e.dataset.id = id; return e; });
        rest = 1 - sum > 0.004 ? h("span.rest", 1 - sum >= 0.12 ? "ほか" : "") : null;
        put(band, parts, rest); trim();
        el.setAttribute("aria-label", "くじの帯。幅が確率。" + big.map((id) => `${face(tok.vocab[id])} ${fmt.pct(p[id], 0)}`).join("、") + (rest ? `、ほか ${fmt.pct(1 - sum, 0)}` : ""));
        pin.hidden = true;
      },
      drop(r) {
        let sum = 0, id = order[order.length - 1];
        for (const i of order) { sum += p[i]; if (r < sum) { id = i; break; } }
        pin.hidden = false; pin.style.left = Math.min(99.5, Math.max(0.5, r * 100)) + "%";
        const hit = parts.find((e) => +e.dataset.id === id) || rest;
        all().forEach((e) => e.classList.toggle("hit", e === hit));
        return id;
      },
      mark(id) { pin.hidden = true; const hit = parts.find((e) => +e.dataset.id === id) || rest; all().forEach((e) => e.classList.toggle("hit", e === hit)); },
      clear() { pin.hidden = true; all().forEach((e) => e.classList.remove("hit")); },
    };
  };

  /* ------------------------------------------------ 対比の棒 */

  /** 対比の棒。まん中にトークン、左に A の確率、右に B の確率。同じ段を使い回すので、棒は長さだけが動く。
        const pair = fig.pair({ tok, n: 4, names: ["川の話", "畑の話"] });
        pair.update(pa, pb)       2つの確率の並びを渡す。どちらかで上位に入るトークンを、n 個まで並べる */
  fig.pair = ({ tok, n = 5, names = ["A", "B"], mid = "次のトークン" } = {}) => {
    const rows = Array.from({ length: n }, () => {
      const mk = (side) => { const bar = h("i"), val = h("span"); return { el: h(`div.f-pair-side.${side}`, bar, val), bar, val }; };
      const l = mk("l"), r = mk("r"), name = h("span.f-tk.sm");
      return { l, r, name, cell: h("div.f-pair-name", name) };
    });
    const el = h("div.f-pair", { role: "img" }, h("span.f-pair-head.l", names[0]), h("span.f-pair-head.c", mid), h("span.f-pair-head.r", names[1]), rows.map((x) => [x.l.el, x.cell, x.r.el]));
    return { el, update(pa, pb) {
      const ids = [...new Set([...M.top(pa, n), ...M.top(pb, n)].sort((a, b) => b.p - a.p).map((x) => x.id))].slice(0, n), ta = M.argmax(pa), tb = M.argmax(pb);
      rows.forEach((x, k) => {
        const id = ids[k], on = id != null;
        [x.l.el, x.cell, x.r.el].forEach((e) => (e.style.visibility = on ? "" : "hidden"));
        if (!on) return;
        x.name.textContent = face(tok.vocab[id]);
        for (const [side, p, top] of [[x.l, pa, ta], [x.r, pb, tb]]) { side.bar.style.width = `calc((100% - 4.6em) * ${p[id].toFixed(4)})`; side.val.textContent = fmt.pct(p[id]); side.el.classList.toggle("top", id === top); }
      });
      const say = (p) => M.top(p, 3).map((x) => `${face(tok.vocab[x.id])} ${fmt.pct(x.p)}`).join("、");
      el.setAttribute("aria-label", `次のトークンの確率の比較。${names[0]}：${say(pa)}。${names[1]}：${say(pb)}。`);
    } };
  };

  /* ------------------------------------------------ くり返しの輪 */

  /** くり返しの輪。段を縦に並べ、最後の段から最初の段へ戻る朱の矢印でつなぐ。いまの段が光る。
        const loop = fig.loop({ label: "読む、確率を出す、1つ選ぶ、後ろに付ける", back: "後ろに付けて、また読む" });
        const a = loop.step("読む", strip.el);      段を足す (番号は自動)。返り値 { el, side(…中身) }。side は、見出しの右の小さな字
        loop.on(0)                                   その段を光らせる。段の数と同じ数を渡すと、戻りの矢印が光る。-1 で消す
        loop.redraw()                                段の高さを変えたあとで、矢印を描き直す (大きさの変化は、自動で追う) */
  fig.loop = ({ label = "くり返しの輪", back = "もう一度" } = {}) => {
    const art = s("svg", { class: "f-loop-art pen-svg", "aria-hidden": "true", focusable: "false" }), tag = h("span.f-loop-back", { "aria-hidden": "true" });
    const el = h("div.f-loop", { role: "group", "aria-label": label }, art, tag), steps = [];
    let lit = -1;
    const draw = (go) => {
      if (steps.length < 2) return;
      const b = el.getBoundingClientRect(), a = steps[0].el.getBoundingClientRect(), c = steps[steps.length - 1].el.getBoundingClientRect();
      if (!b.width) return;
      const P = pen("loop"), x0 = b.width - 30, x1 = b.width - 12, y0 = c.top - b.top + c.height / 2, y1 = a.top - b.top + Math.min(a.height / 2, 40);
      art.setAttribute("viewBox", `0 0 ${b.width} ${b.height}`);
      const on = lit === steps.length ? " shu" : " soft";
      put(art, M.stroke(P.through([[x0, y0], [x1 - 4, y0 - 2], [x1, y0 - 16], [x1 + 1, (y0 + y1) / 2], [x1, y1 + 16], [x1 - 4, y1 + 2], [x0 + 3, y1]]), "f-loop-line" + on + (go ? " go" : "")), M.stroke(P.head(x0 + 2, y1, -1, 0, 8), "f-loop-line" + on));
      art.classList.toggle("draw", !!go);
    };
    new ResizeObserver(() => draw()).observe(el);
    return {
      el,
      step(name, ...kids) {
        const no = steps.length + 1, side = h("span.f-loop-side"), box = h("div.f-loop-step", h("p.f-loop-head", h("span.f-no", no), h("span", name), side), kids.map((k) => (k && k.el) || k));
        steps.push({ el: box });
        el.insertBefore(box, tag);
        put(tag, h("span.f-no", no + 1), back);
        return { el: box, side(...kids) { put(side, kids); } };
      },
      on(i) { lit = i; steps.forEach((x, k) => x.el.classList.toggle("on", k === i)); tag.classList.toggle("on", i === steps.length); draw(i === steps.length && !M.calm()); },
      redraw: () => draw(),
    };
  };

  /* ------------------------------------------------ 小さな流れ図 */

  /** 小さな流れ図。箱を矢印でつなぐ (「分かる」カードのまとめの図などに使う)。返すのは SVG の要素。
        fig.flow([{ t: "文章", tone: "ai" }, { t: "豆LLM", hatch: true }, { t: "確率の一覧", sub: "448個", tone: "shu" }], { label: "読み上げの文" })
          t: 箱の名前 (7字まで) / sub: 2行目の小さな字 / tone: "ai" | "shu" | "" / hatch: 鉛筆の斜線で塗る (仕組みの中身)
          loop: 真なら、最後から最初へ戻る朱の矢印を足す (文字を渡すと、その添え書きも) / gap: 箱のあいだ */
  fig.flow = (nodes, { seed = "flow", label, loop = false, gap = 24 } = {}) => {
    const P = pen(seed), H = 42, pad = 10, y = 5, cw = (t) => [...String(t)].reduce((a, c) => a + (c > "\u2fff" ? 16 : 9), 0), kids = [];
    let x = 4;
    const boxes = nodes.map((nd) => { const w = Math.max(cw(nd.t), nd.sub ? cw(nd.sub) * 0.9 : 0) + pad * 2, b = { ...nd, x, w }; x += w + gap; return b; });
    const W = x - gap + 4, HH = y + H + (loop ? 36 : 7);
    boxes.forEach((b, i) => {
      if (b.hatch) kids.push(M.stroke(P.hatch(b.x, y, b.w, H, 6.5), "thin soft"));
      kids.push(M.stroke(P.rect(b.x, y, b.w, H), b.tone || ""));
      kids.push(s("text", { x: b.x + b.w / 2, y: y + (b.sub ? 18 : 27), "text-anchor": "middle", class: "halo" }, b.t));
      if (b.sub) kids.push(s("text", { x: b.x + b.w / 2, y: y + 35, "text-anchor": "middle", class: "num halo" }, b.sub));
      if (i) kids.push(M.stroke(P.arrow(boxes[i - 1].x + boxes[i - 1].w + 4, y + H / 2, b.x - 4, y + H / 2, 6)));
    });
    if (loop) {
      const a = boxes[boxes.length - 1], z = boxes[0], by = y + H, ax = a.x + a.w / 2, zx = z.x + z.w / 2;
      kids.push(M.stroke(P.through([[ax, by + 4], [ax - 2, by + 16], [ax - 16, by + 21], [(ax + zx) / 2, by + 22], [zx + 16, by + 21], [zx + 1, by + 16], [zx, by + 6]]), "shu"), M.stroke(P.head(zx, by + 4, 0, -1, 6.5), "shu"));
      if (typeof loop === "string") kids.push(s("text", { x: (ax + zx) / 2, y: by + 17, "text-anchor": "middle", class: "halo shu" }, loop));
    }
    return M.sketch(W, HH, { cls: "f-flow", label: label || nodes.map((n) => n.t).join("、次に、") }, kids);
  };

  /* ------------------------------------------------ 縮尺の図 */

  /** 縮尺の図。同じ角 (左下) から大きさの違う正方形を重ねて描き、離れて見ながら比べる。面は斜線 (量)。
        const sc = fig.scale({ items, refs, len, label });
          items: [{ name, side, tone }]  比べるもの。side は一辺 (メートルなど、同じ単位の数)。tone: "shu" なら朱 (モデルの中身)。小さい順に並べる
          refs:  [{ name, w, h }]         大きさの目安 (教室、サッカー場など)。鉛筆の破線で描く
          len:   (数) => 文字             長さの書き方 (例: 0.62 → "62センチ")
          over:  (svg, { W, H, k, x0, y0, view, text }) => {}   描くたびに呼ぶ。上に何かを足したいとき (拡大鏡など)。text(文字, x, y, cls) は、重ならなければ名札を置く
        sc.view(高さ)                    その長さが図の縦に入るように描く。sc.now は、いまの高さ
        sc.fly(高さ, { ms })             そこまで、なめらかに離れる (近づく)。終わると解決する promise を返す。動きを減らす設定では、すぐ移る
        sc.stop()                        動きを止める */
  fig.scale = ({ items, refs = [], len = (m) => fmt.num(m), label = "大きさを比べる図", over } = {}) => {
    const el = h("div.f-scale");
    // 斜線は、正方形と一緒に縮む (一辺を1とした場所で、先に決めておく)
    const unit = items.map((_, i) => { const P = pen("sq" + i), n = i ? 26 : 34; let d = ""; for (let k = 1; k < n * 2; k++) { const o = (k + P.j(0.2)) / n, a = Math.max(0, o - 1), b = Math.min(1, o); d += `M${a.toFixed(3)} ${(1 - (o - a)).toFixed(3)}L${b.toFixed(3)} ${(1 - (o - b)).toFixed(3)}`; } return d; });
    let view = 1, anim = 0;
    const draw = () => {
      const W = el.clientWidth;
      if (!W) return;
      const H = Math.round(Math.max(200, Math.min(380, W * 0.74))), x0 = 12, y0 = H - 18, k = (H - 36) / view, P = pen("scale"), tags = [];
      const g = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `${label}。いま見えている高さは約${len(view)}。` + items.map((x) => `${x.name}は一辺${len(x.side)}`).join("、") + "。" });
      put(el, g); // 文字の幅は、画面に置いてから測る
      const text = (t, x, y, cls, anchor = "end") => { // ほかの名札に重なるものは出さない。斜線の上でも読めるように、下に紙の色を敷く
        const e = g.appendChild(s("text", { x, y, class: cls || null, "text-anchor": anchor }, t)), b = e.getBBox();
        if (b.x < 2 || b.x + b.width > W - 2 || b.y < 2 || tags.some((a) => b.x < a.x + a.width + 4 && a.x < b.x + b.width + 4 && b.y < a.y + a.height && a.y < b.y + b.height)) { e.remove(); return false; }
        g.insertBefore(s("rect", { class: "plate", x: b.x - 3, y: b.y, width: b.width + 6, height: b.height, rx: 3 }), e);
        tags.push(b); return true;
      };
      // 大きいものから描く (小さいものが手前)
      [...items].map((x, i) => ({ x, i })).reverse().forEach(({ x, i }) => {
        const sd = x.side * k, tone = x.tone === "shu" ? " shu" : "";
        if (sd < 2.5) return;
        if (sd > 6 && sd < H * 1.15) g.append(s("path", { class: "hatch" + tone, d: unit[i], transform: `translate(${x0} ${y0 - sd}) scale(${sd})`, "vector-effect": "non-scaling-stroke", style: { opacity: Math.max(0.25, Math.min(tone ? 0.9 : 0.5, sd / 160)) } }));
        g.append(s("path", { class: "sq" + tone, d: pen("sq" + i).rect(x0, y0 - sd, sd, sd, Math.min(1, sd / 60)) }));
      });
      refs.forEach((r, i) => { const w = r.w * k, hh = r.h * k; if (w >= 12 && hh <= H * 1.5) g.append(s("path", { class: "ref", d: pen("ref" + i).rect(x0, y0 - hh, w, hh, 0.6) })); });
      g.append(s("path", { class: "ground", d: P.line(4, y0, W - 4, y0, 0.6) + P.line(x0, y0 + 6, x0, 10, 0.6) }));
      // いちばん小さいものが点になったら、下の余白から指す
      const first = items[0];
      if (first.side * k < 14) { g.append(s("circle", { class: "dot" + (first.tone === "shu" ? " shu" : ""), cx: x0 + 1.5, cy: y0 - 1.5, r: 3.2 })); text(`↑ ${first.name}は、この点`, x0 - 6, H - 3, first.tone === "shu" ? "shu" : "", "start"); }
      // 名札: 小さいものから順に、右上の角の内側へ
      items.forEach((x) => { const sd = x.side * k; if (sd >= 26 && sd < H * 1.7) text(`${x.name} ${len(x.side)}`, Math.min(x0 + sd, W - 4) - 7, Math.max(20, y0 - sd + 19), x.tone === "shu" ? "shu" : ""); });
      refs.forEach((r) => { const w = r.w * k, hh = r.h * k; if (w >= 12 && hh < H * 1.5 && !(w >= 56 && text(r.name, Math.min(x0 + w, W - 4) - 6, Math.max(20, y0 - hh + 18), "ref-t"))) text(r.name, x0 + w + 6, y0 - hh / 2 + 5, "ref-t", "start"); });
      over?.(g, { W, H, k, x0, y0, view, text });
    };
    new ResizeObserver(() => draw()).observe(el);
    document.fonts?.ready.then(() => draw());
    const api = {
      el,
      get now() { return view; },
      view(v) { cancelAnimationFrame(anim); view = v; draw(); },
      stop() { cancelAnimationFrame(anim); },
      fly(to, { ms = 1400, onStep } = {}) {
        cancelAnimationFrame(anim);
        return new Promise((done) => {
          const from = Math.log(view), goal = Math.log(to), t0 = performance.now(), dur = M.calm() ? 0 : ms;
          const tick = (now) => {
            const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
            view = Math.exp(from + (goal - from) * e); draw(); onStep?.(view);
            if (t < 1 && el.isConnected) anim = requestAnimationFrame(tick); else done();
          };
          anim = requestAnimationFrame(tick);
          setTimeout(done, dur + 400); // 画面が裏に回って止まっても、先へ進める
        });
      },
    };
    return api;
  };

  /* ------------------------------------------------ コンテキストウィンドウ */

  /** コンテキストウィンドウの枠と、会話の帯。行の高さが、トークンの数。藍の枠に入る分だけが、モデルに渡る。枠の外へ出た行は、鉛筆の斜線で消す。
        const win = fig.window({ name: "コンテキストウィンドウ", onSize: () => {} });
          onSize を渡すと、枠の名札が押せるようになる (押すたびに呼ぶ。枠の大きさを切りかえるのに使う)
        win.set({ rows, from, size, ask, slide, k });
          rows:  [{ text, n, key }]   会話の行 (古い順)。n はトークンの数。key: 真なら、注目する行 (藍の面)
          from:  枠の中に入る、最初の行の番号 (それより前の行は、枠の外)
          size:  枠の大きさ (トークン)
          ask:   { text, n }          いちばん下に置く質問の行 (藍の破線。これから答えてもらう所)
          slide: 真なら、行がずれる動きを付ける / k: 1トークンの高さ (px。省くと、前のまま。はじめは3.5)
          返り値 { used, inside }      枠の中のトークンの数と、中にある行
        win.frame                     枠の要素 (光らせるときなどに使う) */
  fig.window = ({ name = "コンテキストウィンドウ", seed = "win", onSize } = {}) => {
    const outRows = h("div.f-win-rows"), inRows = h("div.f-win-rows"), free = h("div.f-win-free"), tagText = h("span");
    const tag = onSize ? h("button.f-win-name", { type: "button", onclick: onSize }, tagText, swap()) : h("span.f-win-name", tagText);
    const none = h("p.f-win-none", "入りきらない話は、ここへ出ます"), out = h("div.f-win-out", { role: "img" }, none, outRows);
    const askP = h("p"), askN = h("span"), askRow = h("div.f-win-row.ask", askP, askN);
    const frame = M.ink(h("div.f-win-frame", { role: "group" }, tag, free, inRows, askRow), { seed, tone: "ai" });
    const el = h("div.f-win", out, frame);
    const lines = () => [...outRows.children, ...inRows.children];
    const row = (r) => h("div.f-win-row", { class: r.key ? "key" : null, style: { "--n": r.n } }, h("p", h("b", r.text)), h("span", r.n));
    return { el, frame, set({ rows, from = 0, size, ask, slide = false, k }) {
      const inside = rows.slice(from), used = inside.reduce((t, r) => t + r.n, 0) + (ask ? ask.n : 0), was = lines().map((e) => e.getBoundingClientRect().top);
      if (k) el.style.setProperty("--k", k + "px");
      put(outRows, rows.slice(0, from).map(row)); put(inRows, inside.map(row));
      askRow.hidden = !ask;
      if (ask) { askP.textContent = ask.text; askN.textContent = ask.n; askRow.style.setProperty("--n", ask.n); }
      frame.style.setProperty("--win", size);
      tagText.textContent = `${name} ${size}トークン`;
      if (onSize) tag.setAttribute("aria-label", `${name}の大きさ：${size}トークン。押すと変わります`);
      free.textContent = size - used >= 7 ? `空き ${size - used}` : "";
      none.hidden = from > 0; out.classList.toggle("none", !from);
      out.setAttribute("aria-label", from ? `枠の外へ出た話：${from}文。モデルには渡らない` : "枠の外へ出た話は、まだない");
      frame.setAttribute("aria-label", `${name}。上限${size}トークンのうち、${used}トークンを使っている。中にある話は${inside.length}文：${inside.map((r) => r.text).join("")}${ask ? `。最後に質問：${ask.text}` : ""}`);
      if (slide && !M.calm()) lines().forEach((e, i) => { const dy = i < was.length ? was[i] - e.getBoundingClientRect().top : 26; if (dy) e.animate([{ transform: `translateY(${dy}px)`, ...(i < was.length ? {} : { opacity: 0 }) }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.2, .7, .2, 1)" }); });
      return { used, inside };
    } };
  };

  /* ------------------------------------------------ モデルの答え */

  /** モデルの答えの吹き出し (朱。モデルが返したもの)。下に、小さな添え書きを付けられる (確率など)。
        const reply = fig.reply({ label: "豆LLMの答え" });
        reply.set("漁師です。", "1トークン目の確率 99.9%")     答えが前と変わったときは、吹き出しが入り直す */
  fig.reply = ({ label = "モデルの答え" } = {}) => {
    const said = h("p.f-reply-said"), note = h("small"), el = h("div.f-reply", { role: "status", "aria-label": label }, said, note);
    return { el, set(text, memo = "") {
      const turned = said.textContent && said.textContent !== text;
      said.textContent = text; note.textContent = memo; note.hidden = !memo;
      if (turned && !M.calm()) { said.classList.remove("new"); void said.offsetWidth; said.classList.add("new"); }
    } };
  };

  /* ------------------------------------------------ 予想の札 */

  /** 予想の札。まだ決まっていないので藍の破線。選ぶと、その札だけが藍のべた塗りになり、もう選べなくなる。
      節の「予想する」カードでは、共通の仕組み (js/app/deck.js) がこれを置くので、章の側では呼ばなくてよい。
        const picks = fig.picks({ options: ["魚", "いも", "きのこ"], picked: null, onPick: (k) => {} });
        picks.set(k)      k 番目を選んだ状態にする (onPick は呼ばない) */
  fig.picks = ({ options, picked = null, onPick = () => {}, label = "予想" } = {}) => {
    const el = h("div.f-picks", { class: options.some((o) => [...o].length > 10) ? "long" : null, role: "group", "aria-label": label });
    const btns = options.map((o, k) => h("button.f-pick", { type: "button", onclick: () => { if (picked != null) return; paint(k); onPick(k); } }, o));
    const paint = (k) => { picked = k; el.classList.toggle("picked", k != null); btns.forEach((b, i) => { b.disabled = k != null; b.classList.toggle("chosen", i === k); b.setAttribute("aria-pressed", i === k); }); };
    put(el, btns); paint(picked);
    return { el, set: paint, get picked() { return picked; } };
  };

  /* ------------------------------------------------ 続きを選んで文章を伸ばす図 */

  /** 続きを選んで文章を伸ばす図。読ませる文章 (札の列) → 豆LLM → 確率の棒。棒を押すと、そのトークンが後ろに付き、豆LLMが計算し直す。
        const w = fig.writer({ tok, model, start: "ある日、花子は", n: 4, onPick: ({ id, top, count }) => {} });
          onPick: 1つ選ぶたびに呼ぶ。top は選ぶ直前の1位、count は選んだ数 / max: 文章の長さの上限
        w.strip / w.pipe / w.bars / w.end / w.tools      中の部品。節の側で、好きな順に舞台へ置く (w.el は、ふつうの並び)
        w.lock(true/false)                               棒を押せなくする (見るだけのカードで使う)
        w.reset() / w.count / w.probs() / w.ended        最初に戻す / 選んだ数 / いまの確率 / 〔終〕を選んで終わったか */
  fig.writer = ({ tok, model, start = "ある日、太郎は", n = 5, max = 40, onPick = () => {}, label = "読ませる文章" } = {}) => {
    const strip = fig.tokens({ label }), pipe = fig.pipe(), end = h("p.f-end", { hidden: true, role: "status" });
    let ids, how, past, cache, locked = false;
    const bars = fig.bars({ tok, n, onPick: (id, p, row) => pick(id, row) });
    const ended = () => ids[ids.length - 1] === tok.eos, full = () => ids.length >= Math.min(max, model.cfg.ctx - 1), probs = () => M.softmax(past[past.length - 1]), made = () => how.filter((w) => w !== "given").length;
    const undo = fig.push("1つ戻す", () => { if (how[how.length - 1] === "given") return; ids.pop(); how.pop(); past.pop(); cache.n = ids.length; paint(); }, { quiet: true, icon: "undo" });
    const again = fig.push("最初から", () => reset(), { quiet: true, icon: "replay" });
    const paint = (fresh) => {
      strip.set(ids.slice(1).map((id, i) => ({ t: tok.vocab[id], kind: how[i + 1] === "mine" ? "mine" : "given", fresh: fresh && i === ids.length - 2 })), { blank: !ended() && !full() });
      const stop = ended() || full();
      bars.el.hidden = stop; end.hidden = !stop;
      end.textContent = ended() ? "〔終〕を選んだので、文章はここで終わりです。" : "この図では、この長さまでにしています。";
      undo.disabled = how[how.length - 1] === "given"; again.disabled = made() === 0;
      if (!stop) bars.update(probs(), { lock: locked });
    };
    // 札が飛ぶのは飾り。続けて速く押されても、押した分だけ文章が伸びるように、動きを待たない
    const pick = (id, row) => {
      if (locked || ended() || full()) return;
      const top = M.argmax(probs()), key = document.activeElement !== document.body, from = row?.tile?.getBoundingClientRect();
      ids.push(id); how.push("mine");
      past.push(id === tok.eos ? past[past.length - 1] : model.step(cache, id));
      paint();
      pipe.run();
      if (from) fig.fly(from, strip.last);
      if (key && document.activeElement === document.body) (bars.el.querySelector("button:not(:disabled)") || again).focus({ preventScroll: true });
      onPick({ id, top, count: made() });
    };
    const reset = () => { ids = [tok.bos, ...tok.encode(start)]; how = ids.map(() => "given"); const r = model.run(ids); cache = r.cache; past = [r.logits]; paint(); };
    reset();
    const tools = h("div.f-tools", undo, again);
    return { el: fig.scene("writer", strip, pipe, bars, end, tools), strip, pipe, bars, end, tools, reset, probs, lock(on) { locked = !!on; paint(); }, get count() { return made(); }, get ended() { return ended(); } };
  };
})((globalThis.Mame ??= {}));
