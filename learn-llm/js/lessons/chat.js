/* 指示学習と会話 (第2版)
   章の主張: 会話の相手に見えても、中身は続きを書く機械のまま。答え方の手本と、1本の文字列の組み立て方で、会話になる。
   図は4つ: 続きの川 → 16枚の答案 → 2台の画面とその裏 → 正解の縞。数はすべて、その場で豆LLMが計算した本物の値。
   節の書き方は js/app/deck.js、図の部品は js/app/fig.js の冒頭にある。 */
(function (M) {
  "use strict";
  const { h, s, put, fmt, fig: F } = M;

  M.css("chat", `
/* 1節 続きの川 */
.l-chat-river { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); }
.l-chat-row { position: relative; z-index: 2; display: flex; justify-content: space-between; gap: 2px; }
.l-chat-w { min-height: 44px; padding-inline: 5px; }
button.l-chat-w { min-width: 40px; font-family: var(--head); cursor: pointer; }
.l-chat-w:not(.in) { border: 1.5px dashed var(--pencil2); background: var(--sheet); color: var(--ink2); }
.l-chat-w.in { border: 1.8px solid var(--ai); background: var(--ai-wash); color: var(--ink); }
.l-chat-w.end { background: var(--ai); color: var(--on-ai); }
button.l-chat-w:enabled:not(.in) { border-color: var(--ai); color: var(--ai); }
button.l-chat-w:disabled { opacity: 1; cursor: default; }
.l-chat-water { position: absolute; inset: 0; width: 100%; height: 100%; }
.l-chat-water .lane { stroke-linecap: butt; stroke-width: 1; }
.l-chat-water .lane.on { stroke: var(--shu); }
.l-chat-water text { font: 600 var(--fs-tick) var(--mono); fill: var(--shu-ink); }
.l-chat-water text.in { fill: var(--on-ai); }
.l-chat-water text.none { fill: var(--ink2); }
.l-chat-hatch rect { fill: var(--shu-wash); }
.l-chat-hatch path { stroke: var(--shu); stroke-width: 1.3; }
.l-chat-heap { position: absolute; z-index: 1; display: grid; justify-items: center; transform: translateX(-50%); }
.l-chat-sheet { padding: 5px 12px; border: 1.5px solid var(--pencil); border-radius: 2px; background: var(--sheet); font: 600 var(--fs-body)/1.4 var(--head); white-space: nowrap; }
.l-chat-heap.on .l-chat-sheet { border-color: var(--shu); background: var(--shu); color: var(--on-ai); }
.l-chat-edge { width: 100%; height: 15px; border: 1.5px solid var(--pencil); border-top: 0; background: repeating-linear-gradient(var(--sheet) 0 2px, var(--pencil2) 2px 3px); }
.l-chat-count { position: absolute; right: calc(100% + 7px); bottom: -2px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); white-space: nowrap; }
.l-chat-names { display: flex; margin-top: 194px; }
.l-chat-names span { flex: 1 1 0; display: grid; place-items: center; padding: 3px 0; border-top: 2px solid var(--shu); writing-mode: vertical-rl; font: 600 var(--fs-tick)/1 var(--head); color: var(--ink); letter-spacing: .04em; }
.l-chat-names span.on { background: var(--shu); color: var(--on-ai); }
.l-chat-names.off span { border-top-color: var(--line); color: var(--ink2); }
.l-chat-next { position: absolute; transform: translateX(-50%); }
.l-chat-river.wait .l-chat-names { visibility: hidden; }
.l-chat-river:not(.wait) .l-chat-next { display: none; }
.l-chat-out { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: 8px; min-height: 55px; margin-top: 9px; font: 600 var(--fs-body)/1.6 var(--head); color: var(--shu-ink); }
.l-chat-rain { display: grid; justify-items: center; padding: 30px 0 8px; }
.l-chat-rain .l-chat-sheet { padding: 7px 15px; margin-bottom: -8px; }
.l-chat-rain .l-chat-edge { width: 236px; height: 92px; border-top: 1.5px solid var(--pencil); }
.l-chat-rain p { margin-top: 10px; font: 600 var(--fs-lead)/1.4 var(--head); }
.l-chat-rain p b { font-size: var(--fs-title); }
@keyframes l-chat-drop { from { opacity: 0; translate: 0 -46px; } }
.l-chat-rain.go .l-chat-sheet { animation: l-chat-drop .42s var(--ease) backwards; animation-delay: calc(var(--k) * .22s); }
.l-chat-mini { width: 100%; height: auto; }
.l-chat-mini .lane { stroke-linecap: butt; }
.l-chat-mini .lane.on { stroke: var(--shu); }
.l-chat-mini rect.l-chat-ai { fill: var(--ai-wash); stroke: var(--ai); stroke-width: 1.6; }
.l-chat-mini rect.l-chat-hot { fill: var(--shu); }
.l-chat-mini rect.l-chat-shu { fill: var(--sheet); stroke: var(--shu); stroke-width: 1.6; }
.l-chat-mini text.l-chat-hot { fill: var(--on-ai); }
.l-chat-mini text.l-chat-shu { fill: var(--shu-ink); }
/* 2節 16枚の答案 */
.l-chat-desk { display: grid; grid-template-columns: 42px repeat(4, minmax(0, 1fr)); gap: 5px; align-items: center; }
.l-chat-side { display: grid; justify-items: center; gap: 2px; font: 600 var(--fs-tick)/1.25 var(--head); color: var(--ink2); text-align: center; }
.l-chat-side.ai { color: var(--ai); }
.l-chat-read { width: 32px; height: 22px; }
.l-chat-ans { display: grid; justify-items: center; align-content: start; min-width: 0; min-height: 63px; padding: 1px 1px 4px; border: 1.4px solid var(--pencil2); border-radius: var(--wob-s); background: var(--sheet); }
.l-chat-ans.mine { gap: 2px; padding-inline: 3px; border: 1.8px solid var(--ai); background: var(--ai-wash); }
.l-chat-ans p { display: flex; align-items: center; justify-content: space-between; width: 100%; height: 19px; padding: 0 3px 0 4px; font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ink2); }
.l-chat-ans .maru { width: 15px; height: 15px; }
.l-chat-ans .maru path { stroke-width: 7; }
.l-chat-word { font: 600 var(--fs-body)/1.25 var(--head); color: var(--shu-ink); white-space: nowrap; }
.l-chat-tail { min-width: 42px; padding: 0 1px; border: 1px dashed var(--shu); text-align: center; border-radius: 3px; font: 600 var(--fs-tick)/1.25 var(--head); color: var(--shu-ink); white-space: nowrap; }
.l-chat-tail.on { border-style: solid; background: var(--shu); color: var(--on-ai); }
.l-chat-tail:empty, .l-chat-word:empty { visibility: hidden; }
.l-chat-tail:empty::before, .l-chat-word:empty::before { content: "あ"; }
.l-chat-ans.new .l-chat-word, .l-chat-ans.new .l-chat-tail { animation: f-in .3s var(--ease); }
button.l-chat-pen { width: 100%; min-width: 0; padding: 0 2px; border: 1.6px solid var(--ai); color: var(--ai); font-family: var(--head); cursor: pointer; }
button.l-chat-pen:disabled { opacity: 1; border-color: transparent; background: transparent; color: var(--ink); cursor: default; }
button.l-chat-pen.on { background: var(--ai); color: var(--on-ai); }
button.l-chat-pen.tail { font-size: var(--fs-tick); }
.l-chat-learn { grid-column: 2 / -1; display: flex; align-items: center; justify-content: center; gap: 8px; height: 22px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-chat-learn b { font: 700 var(--fs-tick)/1.3 var(--mono); color: var(--shu-ink); }
.l-chat-learn i { flex: 1 1 0; height: 0; border-top: 1.6px solid var(--line); }
.l-chat-mini text.l-chat-big { font-size: var(--fs-title); }
.l-chat-mini text.l-chat-small { font-size: var(--fs-tick); fill: var(--ink); }
.l-chat-mini text.l-chat-aitext { fill: var(--ai); }
.l-chat-mini path.l-chat-half { fill: var(--shu); stroke: none; }
/* 3節 2台の画面と、その裏 */
.l-chat-apps { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
.l-chat-app > p { margin-bottom: 3px; font: 600 var(--fs-note)/1.25 var(--head); text-align: center; }
.l-chat-phone { position: relative; height: 254px; perspective: 1100px; }
.l-chat-face { position: absolute; inset: 0; overflow: hidden; padding: 7px 7px 0; border: 2px solid var(--pencil); border-radius: 13px; background: var(--sheet); backface-visibility: hidden; transition: transform .62s var(--ease), visibility 0s; }
.l-chat-face.back { transform: rotateY(-180deg); border-width: 1.6px; border-radius: 3px; background: var(--paper); }
.l-chat-phone.over .front { transform: rotateY(180deg); }
.l-chat-phone.over .back { transform: none; }
.l-chat-phone:not(.over) .back, .l-chat-phone.over .front { visibility: hidden; transition-delay: 0s, .4s; }
.l-chat-turns { display: grid; grid-template-rows: 62px 46px 46px 34px 46px; align-items: center; }
.l-chat-bar { align-self: start; display: flex; align-items: center; justify-content: center; gap: 6px; height: 33px; margin: -4px -7px 0; border-bottom: 1.4px solid var(--line); font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-chat-balloon { justify-self: start; max-width: 96%; padding: 2px 8px 3px; border: 1.4px solid var(--shu); border-radius: 11px 11px 11px 3px; background: var(--sheet); font: 400 var(--fs-tick)/1.32 var(--text); text-wrap: balance; word-break: auto-phrase; }
.l-chat-balloon.me { justify-self: end; border-color: var(--ai); border-radius: 11px 11px 3px 11px; background: var(--ai-wash); }
.l-chat-balloon.hot { background: var(--shu); color: var(--on-ai); }
.l-chat-tape { transition: transform .5s var(--ease); }
.l-chat-phone.tail .l-chat-tape { transform: translateY(-108px); }
.l-chat-phone:not(.tail) :is(.l-chat-stop, .l-chat-more) { visibility: hidden; }
.l-chat-seg { align-self: stretch; padding: 3px 5px; border-inline: 1.6px solid var(--pencil2); background: var(--sheet); font: 400 var(--fs-tick)/1.42 var(--text); color: var(--ai); overflow-wrap: anywhere; }
.l-chat-ask { word-break: auto-phrase; }
.l-chat-seg em { font-style: normal; color: var(--shu-ink); }
.l-chat-seg em.hot { background: var(--shu); color: var(--on-ai); word-break: auto-phrase; }
.l-chat-mk { padding: 0 1px; border: 1px dashed var(--pencil2); border-radius: 3px; font-size: var(--fs-tick); color: var(--ai); white-space: nowrap; }
.l-chat-mk.shu { border-color: var(--shu); color: var(--shu-ink); }
.l-chat-head { padding: 2px 3px 3px; border: 2px solid var(--ai); background: var(--ai-wash); line-height: 1.3; }
.l-chat-put { display: flex; align-items: center; justify-content: space-between; margin-top: 1px; white-space: nowrap; }
button.l-chat-slot { display: inline-flex; align-items: center; gap: 1px; min-width: 40px; padding: 0 3px 0 4px; border: 1.6px solid var(--ai); color: var(--ai); font: 700 var(--fs-tick)/1.3 var(--text); cursor: pointer; }
button.l-chat-slot .f-icon { width: 12px; height: 12px; }
button.l-chat-slot:disabled { opacity: 1; border-color: transparent; background: transparent; cursor: default; }
button.l-chat-slot:disabled .f-icon { display: none; }
.l-chat-stop { display: flex; align-items: center; gap: 5px; height: 22px; font: 600 var(--fs-tick)/1.2 var(--head); color: var(--ai); white-space: nowrap; }
.l-chat-stop::before, .l-chat-stop::after { content: ""; flex: 1 1 0; border-top: 1.8px dashed var(--ai); }
.l-chat-more { height: 88px; overflow: hidden; }
.l-chat-more:not(.wait) { -webkit-mask: linear-gradient(#000 62%, transparent); mask: linear-gradient(#000 62%, transparent); }
.l-chat-more.wait { display: grid; place-items: center; border: 2px dashed var(--shu); color: var(--shu-ink); font: 600 var(--fs-lead)/1 var(--head); }
.l-chat-flip { justify-self: center; }
.l-chat-key { display: flex; align-items: center; justify-content: center; gap: 6px; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
.l-chat-key .shu { margin-left: 14px; }
@container stage (max-width: 380px) { button.l-chat-slot { padding-inline: 5px; } button.l-chat-slot .f-icon { display: none; } }
@container stage (max-width: 345px) { .l-chat-names { margin-top: 170px; } .l-chat-phone { height: 247px; } }
.l-chat-mini rect.l-chat-ink { fill: var(--ai); }
.l-chat-mini text.l-chat-ink { fill: var(--on-ai); }
.l-chat-mini .l-chat-screen { fill: none; stroke: var(--pencil); stroke-width: 2.2; }
.l-chat-mini rect.l-chat-screen { fill: var(--sheet); }
/* 4節 正解の縞 */
.l-chat-form { padding: 3px 6px; border-inline: 1.8px solid var(--pencil2); background: var(--sheet); }
.l-chat-line4 { display: grid; grid-template-columns: 66px minmax(0, 1fr); align-items: center; gap: 8px; min-height: 40px; font: 400 var(--fs-tick)/1.36 var(--text); }
.l-chat-line4 > span { display: flex; align-items: center; gap: 8px; }
.l-chat-line4 small { margin-left: auto; font: 600 var(--fs-tick)/1.3 var(--head); color: var(--ink2); }
button.l-chat-mark { justify-self: start; min-height: 38px; padding-inline: 6px; font: 600 var(--fs-tick)/1.3 var(--text); cursor: pointer; }
button.l-chat-mark:disabled { opacity: 1; cursor: default; }
button.l-chat-mark.in { border: 1.8px solid var(--ai); background: var(--ai-wash); color: var(--ai); }
button.l-chat-mark:not(.in) { border: 1.6px dashed var(--pencil2); background: transparent; color: var(--ink2); }
.l-chat-said { font: 600 var(--fs-body)/1.3 var(--head); color: var(--shu-ink); }
.l-chat-ok .maru { display: block; width: 22px; height: 22px; }
.l-chat-code { margin-top: 8px; }
.l-chat-code p { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 2px; white-space: nowrap; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); }
.l-chat-code b { font: 700 var(--fs-note)/1.3 var(--head); color: var(--ink); }
.l-chat-code.now b { color: var(--shu-ink); }
.l-chat-bars { display: block; width: 100%; height: 44px; }
.l-chat-code .l-chat-slip { position: relative; justify-content: flex-start; align-items: center; gap: 0; height: 22px; margin: 0; padding-left: calc(var(--at, 0%) + 14px); }
.l-chat-slip em { font-style: normal; color: var(--shu-ink); }
.l-chat-slip .maru { width: 15px; height: 15px; }
.l-chat-slip:not(:empty)::before { content: ""; position: absolute; left: var(--at); top: 0; width: 9px; height: 11px; border: solid var(--shu); border-width: 0 0 1.6px 1.6px; }
.l-chat-bars path, .l-chat-two path { fill: none; stroke-linecap: round; }
.l-chat-bars .l-chat-ghost, .l-chat-two .l-chat-ghost { stroke: var(--line); stroke-width: 1; }
.l-chat-bars .l-chat-line, .l-chat-two .l-chat-line { stroke: var(--pencil); stroke-width: 2.8; }
.l-chat-code.now .l-chat-line, .l-chat-two .l-chat-red { stroke: var(--shu); }
.l-chat-qseg { display: block; font: 400 var(--fs-body)/1.5 var(--text); text-align: left; }
.l-chat-qseg i { margin-inline: 1px; padding: 0 2px; border: 1px dashed var(--pencil2); border-radius: 3px; font-style: normal; font-size: var(--fs-tick); color: var(--ink2); }
`);

  let uid = 0;
  /** 0 から 1 まで、なめらかに進める。動きを減らす設定では、すぐ 1。alive() が偽になったら止めて、偽を返す */
  const tween = async (ms, fn, alive) => {
    if (!M.calm()) for (let t0 = performance.now(), k = 0; (k = (performance.now() - t0) / ms) < 1; ) { fn(k * k * (3 - 2 * k)); await M.frame(); if (!alive()) return false; }
    fn(1);
    return true;
  };
  const mix = (a, b, k) => a + (b - a) * k;

  /* ---------------------------------------------------------------- 1節の図: 続きの川
     上の札が、渡す文章。藍の札の終わりから、次に来る確率の太さの川が流れ出す。行き先は「答えの紙の山」と「16人の名前」。
     set({ cut, a, n }): cut 何枚目まで渡したか / a 答えへ流れる割合 / n 次の質問の名前へ流れる割合 (合計) */
  const WIDE = 44; // 100% の川の太さ
  const river = ({ who, words, answer, count, names, share, onCut }) => {
    const id = "l-chat-h" + ++uid, head = h("span.f-tk.l-chat-w", who);
    const keys = words.map((t, i) => h("button.f-tk.l-chat-w", { type: "button", "aria-label": `「${who + words.slice(0, i + 1).join("")}」まで渡す`, onclick: () => onCut(i) }, t));
    const row = h("div.l-chat-row", { role: "group", "aria-label": "渡す文章" }, head, keys);
    const sheet = h("div.l-chat-sheet", answer), heap = h("div.l-chat-heap", sheet, h("div.l-chat-edge"), h("span.l-chat-count", count));
    const list = h("div.l-chat-names", { role: "img" }, names.map((x) => h("span", x)));
    const lane = () => s("path.lane"), clip = s("rect", { x: -40, y: 0, width: 2000 });
    const canal = lane(), fan = names.map(lane), fall = lane(), pA = s("text", { "text-anchor": "middle" }), pN = s("text.halo", { "text-anchor": "end" });
    const svg = s("svg.pen-svg.l-chat-water", { "aria-hidden": "true" },
      s("defs", s("clipPath", { id: id + "c" }, clip), s("pattern.l-chat-hatch", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-52)" }, s("rect", { width: 6, height: 6 }), s("path", { d: "M0 3H6" }))),
      s("g", { "clip-path": `url(#${id}c)` }, canal, fan, fall), pA, pN);
    const next = F.blank();
    next.classList.add("l-chat-next");
    const el = h("div.l-chat-river", svg, row, heap, next, list);
    const now = { cut: words.length - 1, a: 0, n: 1, show: 0 }, mid = (e) => e.offsetLeft + e.offsetWidth / 2, n1 = (v) => v.toFixed(1);
    const top = share.indexOf(Math.max(...share));

    const draw = () => {
      if (!el.offsetWidth) return;
      const y0 = row.offsetHeight - 3, at = (c) => { const i = Math.floor(c), k = c - i; return k ? mix(mid(keys[i]), mid(keys[i + 1]), k) : mid(keys[i]); };
      const x = at(now.cut), xe = mid(keys.at(-1)), yn = list.offsetTop + 1, xh = mid(keys[1]), wa = now.a * WIDE, wn = now.n * WIDE, all = wa + wn, drop = Math.round((yn - row.offsetHeight) * 0.31);
      heap.style.left = xh + "px"; heap.style.top = y0 + drop + "px"; next.style.left = xe - 2 + "px"; next.style.top = y0 + 12 + "px";
      // 答えへ落ちる川
      const xa = x - all / 2 + wa / 2, yh = y0 + drop + 1, ym = (y0 + yh) / 2;
      fall.setAttribute("d", `M${n1(xa)} ${y0}C${n1(xa)} ${n1(ym)} ${n1(xh)} ${n1(ym)} ${n1(xh)} ${yh}`);
      fall.style.strokeWidth = wa; fall.style.display = wa > 0.2 ? "" : "none";
      // 質問の札の下を右へ流れ、「。」の下で折れて、16人の名前へ分かれる川
      const xs = x + all / 2 - wn / 2, yc = y0 + 5 + wn / 2, gap = xe - xs, r = Math.max(0, Math.min(15, gap / 2)), yb = yc + (gap > 1 ? r + 1 : 0);
      canal.setAttribute("d", gap > 1 ? `M${n1(xs)} ${y0}V${n1(yc - r * 0.2)}Q${n1(xs)} ${n1(yc)} ${n1(xs + r)} ${n1(yc)}H${n1(xe - r)}Q${n1(xe)} ${n1(yc)} ${n1(xe)} ${n1(yb)}` : `M${n1(xe)} ${y0}V${n1(yb)}`);
      canal.style.strokeWidth = wn; canal.style.stroke = `url(#${id})`;
      let o = -wn / 2;
      const sum = share.reduce((p, q) => p + q, 0);
      fan.forEach((p, i) => {
        const w = (share[i] / sum) * wn, x1 = xe + o + w / 2, x2 = mid(list.children[i]);
        o += w;
        p.setAttribute("d", `M${n1(x1)} ${n1(yb - 0.5)}C${n1(x1)} ${n1(yb + (yn - yb) * 0.86)} ${n1(x2)} ${n1(yb + (yn - yb) * 0.4)} ${n1(x2)} ${yn}`);
        p.style.strokeWidth = Math.max(0.8, w * 0.8); p.style.opacity = now.a > now.n ? 0.5 : i === top ? 1 : 0.42; p.setAttribute("class", "lane on");
      });
      clip.setAttribute("height", y0 + now.show * (yn - y0 + 4));
      // 割合の数
      const ready = now.show >= 1, big = now.a > now.n;
      pA.textContent = ready ? fmt.pct(now.a, 0) : ""; pA.setAttribute("class", big ? "in" : "none halo"); pA.setAttribute("x", big ? (xa + xh) / 2 : xh); pA.setAttribute("y", big ? ym + 5 : yh - 7);
      fall.setAttribute("class", "lane" + (big ? " on" : "")); if (!big) fall.style.stroke = `url(#${id})`; else fall.style.stroke = "";
      pN.textContent = ready ? fmt.pct(now.n * sum, 0) : ""; pN.setAttribute("x", xe - wn / 2 - 9); pN.setAttribute("y", big ? yb + 14 : yb + 15);
      heap.classList.toggle("on", ready && big); list.classList.toggle("off", !ready || big);
      [...list.children].forEach((e, i) => e.classList.toggle("on", ready && !big && i === top));
    };
    new ResizeObserver(draw).observe(el);

    const mark = (cut) => { head.classList.toggle("in", cut != null); keys.forEach((k, i) => { k.classList.toggle("in", cut != null && i <= cut); k.classList.toggle("end", i === cut); k.setAttribute("aria-pressed", i === cut); }); };
    return {
      el, keys,
      /** 押せるかどうか */
      free(on) { keys.forEach((k) => { k.disabled = !on; }); },
      /** すぐ、この状態にする。show: 0 なら、川はまだ流れていない */
      set({ cut, a, n, show = 1 }) { Object.assign(now, { cut, a, n, show }); mark(cut); el.classList.toggle("wait", !show); list.setAttribute("aria-label", show ? `次の質問の名前16人へ ${fmt.pct(n)}、答えの「${answer}」へ ${fmt.pct(a)}` : "16人の名前"); draw(); },
      /** 川を上から流す */
      pour(alive) { el.classList.remove("wait"); return tween(900, (k) => { now.show = k; draw(); }, alive); },
      /** 渡す所を動かし、川を切りかえる */
      move(to, alive) { const was = { ...now }; mark(to.cut); return tween(420, (k) => { now.show = 1; for (const x of ["cut", "a", "n"]) now[x] = mix(was[x], to[x], k); if (k === 1) Object.assign(now, to); draw(); }, alive); },
    };
  };

  /** 1節のまとめの図: 途中で止めた川と、最後まで渡した川 */
  const sumRiver = (a, share) => {
    const id = "l-chat-h" + ++uid, X = [88, 264], box = (x, y, w, t, cls) => [s("rect.l-chat-" + cls, { x: x - w / 2, y, width: w, height: 30, rx: 4 }), s("text.l-chat-" + cls, { x, y: y + 20.5, "text-anchor": "middle" }, t)];
    const all = share.reduce((p, q) => p + q, 0), x16 = (i) => X[1] - 82 + (164 / 15) * i;
    let o = -WIDE / 2;
    const fan = share.map((p) => { const w = (p / all) * WIDE, x = X[1] + o + w / 2; o += w; return [x, w]; }), wa = a * WIDE;
    return F.scene("chat-sum", M.sketch(351, 186, { cls: "l-chat-mini", label: "「太郎の仕事は」で止めると太い川が「農家です。」へ、「何ですか。」まで渡すと16本に分かれて次の質問へ流れる" },
      s("defs", s("pattern.l-chat-hatch", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(-52)" }, s("rect", { width: 6, height: 6 }), s("path", { d: "M0 3H6" }))),
      s("path.lane.on", { d: `M${X[0]} 32V152`, style: { "stroke-width": wa } }),
      fan.map(([x, w], i) => s("path.lane.on", { d: `M${x} 32C${x} 112 ${x16(i)} 72 ${x16(i)} 152`, style: { "stroke-width": w * 0.8, opacity: 0.5 } })),
      box(X[0], 2, 128, "太郎の仕事は", "ai"), box(X[1], 2, 128, "…は何ですか。", "ai"), box(X[0], 152, 128, "農家です。", "hot"), box(X[1], 152, 170, "次の質問", "shu"),
      s("text.l-chat-hot", { x: X[0], y: 97, "text-anchor": "middle" }, fmt.pct(a, 0))));
  };

  /* ---------------------------------------------------------------- 2節の計算: 手本4枚だけの指示学習
     学習データに紹介文が 1,000・100・10・0文ある4人ずつのうち、太郎・花子・大輔・直子の「仕事は？」に手本を付ける。
     手本どおりに書けるようになる (損失が0.01を下回る) か、24回まで。書き方は4通り ("" そのまま / t 語尾 / w 仕事を入れかえ / wt 両方)。
     節を開いているあいだ、裏で1回ずつ進めておく。待っている書き方があれば、それを先にする。終わった結果は、ページを閉じるまで取り置く */
  const LR = 2.5e-4, MOST = 24, ENOUGH = 0.01, STYLES = ["", "t", "w", "wt"], taught = new Map();
  const LOOKS = { "": [5, 8, 11], t: [5, 12, 19], w: [7, 12, 18], wt: [12, 18, 21] }; // 途中の答えを見せる回。文がくずれている回は避ける
  const styleOf = (key) => ({ wrong: key.includes("w"), tone: key.includes("t") }), tailOf = (key) => (key.includes("t") ? "でござる" : "です");
  const school = (base, tok, rest, signal) => {
    const V = M.village, W = M.data.world, PEOPLE = W.sftPeople, ask = (w) => V.prompt(V.question(w, "job"));
    const next = (w) => PEOPLE[(PEOPLE.indexOf(w) + 1) % PEOPLE.length];
    const lesson = (w, key) => [W.facts[styleOf(key).wrong ? next(w) : w].job, tailOf(key)];
    const say = (m) => M.slowly(rest, (w) => [w, V.reply(m, ask(w), { max: 9 })], { signal }).then((x) => x && Object.fromEntries(x));
    const jobs = new Map();
    const job = (key) => {
      if (taught.has(key)) return taught.get(key);
      if (!jobs.has(key)) {
        const m = base.clone(), set = PEOPLE.map((w) => { const q = tok.encode(ask(w)), ids = [tok.bos, ...q, ...tok.encode(lesson(w, key).join("") + "。"), tok.eos]; return { ids, mask: ids.map((_, i) => (i > q.length ? 1 : 0)) }; });
        jobs.set(key, { m, set, coach: new M.Trainer(m, { lr: LR }), looks: LOOKS[key], r: 0, snaps: [], done: false });
      }
      return jobs.get(key);
    };
    let want = "", busy = false;
    const work = async () => {
      if (busy) return;
      busy = true;
      for (let key; !signal.aborted && (key = [want, ...STYLES].find((k) => !taught.has(k))) != null; ) {
        const j = job(key), loss = await j.coach.run(j.set, { signal });
        if (loss == null) break;
        const end = ++j.r >= MOST || loss < ENOUGH;
        if (!end && !j.looks.includes(j.r)) continue;
        const out = await say(j.m);
        if (!out) break;
        j.snaps.push({ r: j.r, out });
        if (end) { j.done = true; j.m = j.set = j.coach = null; taught.set(key, j); }
      }
      busy = false;
    };
    return { lesson, before: () => say(base), /** この書き方の学習を、先に進める。返り値の snaps に、途中の答えが増えていく */ start(key) { want = key; const j = job(key); work(); return j; } };
  };
  /** 答えの1文目を、上 (仕事) と下 (語尾) に分ける。質問で返したときは、だれのことを聞き返したかだけを残す */
  const parts = (text) => {
    const one = text.replace(/^[。、]+/, "").split("。")[0], m = one.match(/^(.*?)(でござる|ですか|です|います)$/);
    if (!m) return [one.slice(0, 3) + (one.length > 3 ? "…" : ""), ""];
    return [m[1].length > 3 ? m[1].slice(0, 2) + "…" : m[1], m[2]];
  };

  /* 2節の図: 上段の藍の4枚が手本、下の12枚が豆LLMの答え。段は、学習データにある紹介文の数 */
  const desk = ({ onPen }) => {
    const W = M.data.world, PEOPLE = W.sftPeople, rest = W.names.filter((w) => !PEOPLE.includes(w));
    const stack = (n) => { // 読んだ紹介文の山
      const P = M.pen("read" + n), d = Array.from({ length: n }, (_, i) => P.line(2 + P.r() * 2, 20 - i * 2.1, 29 + P.r() * 2, 20 - i * 2.1, 0.4));
      return M.sketch(32, 22, { cls: "l-chat-read" }, n ? M.stroke(d.join(""), "thin") : s("rect", { x: 3, y: 5, width: 26, height: 15, fill: "none", stroke: "var(--pencil2)", "stroke-dasharray": "3 3" }));
    };
    const mine = PEOPLE.map((w) => {
      const word = h("button.f-tk.l-chat-pen", { type: "button", onclick: () => onPen("w") }), tail = h("button.f-tk.l-chat-pen.tail", { type: "button", onclick: () => onPen("t") });
      return { w, word, tail, el: h("div.l-chat-ans.mine", h("p", w), word, tail) };
    });
    const cards = rest.map((w) => {
      const mark = h("span"), word = h("span.l-chat-word"), tail = h("span.l-chat-tail");
      return { w, mark, word, tail, el: h("div.l-chat-ans", h("p", w, mark), word, tail), was: "" };
    });
    const count = h("b"), learn = [h("span.l-chat-side", "紹介文"), h("p.l-chat-learn", h("i"), h("span", "この4枚で学習 ", count), h("i"))];
    const line = (n, text, k) => [h("div.l-chat-side", stack(n), text), cards.slice(k * 4, k * 4 + 4).map((c) => c.el)];
    const el = h("div.l-chat-desk", { role: "group", "aria-label": "手本4枚と、豆LLMの答え12枚" }, h("div.l-chat-side.ai", "手本"), mine.map((c) => c.el), learn, line(9, [h("span", "100文"), h("span", "以上")], 0), line(3, "10文", 1), line(0, "0文", 2));
    return {
      el, rest,
      /** 手本の書き方を、4枚いっしょに替える */
      book(lesson, key, free) {
        for (const c of mine) {
          const [a, b] = lesson(c.w, key), { wrong, tone } = styleOf(key);
          c.word.textContent = a; c.tail.textContent = b;
          for (const [e, on, name] of [[c.word, wrong, "仕事"], [c.tail, tone, "語尾"]]) { e.disabled = !free; e.classList.toggle("on", on); e.setAttribute("aria-pressed", on); e.setAttribute("aria-label", `${c.w}の手本の${name}「${e.textContent}」。押すと4枚とも書きかえる`); }
        }
      },
      /** 12枚の答えを書く。tail: 手本の語尾 (同じになった札を塗る) / marks: 丸つけをするか */
      answer(texts, { tail, marks = false, n = 12 }) {
        el.toggleAttribute("data-done", marks);
        cards.forEach((c, i) => {
          const [a, b] = i < n ? parts(texts[c.w]) : ["", ""], now = a + b, ok = a === W.facts[c.w].job;
          c.word.textContent = a; c.tail.textContent = b; c.tail.classList.toggle("on", b === tail);
          if (now !== c.was && now) { c.el.classList.remove("new"); void c.el.offsetWidth; c.el.classList.add("new"); }
          c.was = now;
          put(c.mark, marks ? M.maru(ok) : null);
          c.el.setAttribute("aria-label", now ? `${c.w}の仕事は？ 答え「${a}${b}」${marks ? (ok ? " 正解" : " 間違い") : ""}` : c.w); c.el.setAttribute("role", "img");
        });
      },
      count(r) { count.textContent = r + "回"; },
    };
  };

  /** 2節のまとめの図: 札1枚の上 (仕事) は読んだ文章から、下 (語尾) は手本から */
  const sumCard = () => {
    const P = M.pen("sum-teach"), pile = Array.from({ length: 17 }, (_, i) => P.line(8 + P.r() * 3, 74 - i * 3, 92 + P.r() * 3, 74 - i * 3, 0.5)).join("");
    const small = [[262, 73], [306, 73], [262, 102], [306, 102]].map(([x, y]) => [s("rect.l-chat-ai", { x, y, width: 38, height: 25, rx: 3 }), s("text.l-chat-small", { x: x + 19, y: y + 17.5, "text-anchor": "middle" }, "です")]);
    return F.scene("chat-sum", M.sketch(351, 150, { cls: "l-chat-mini", label: "健太の答え「先生です。」のうち、「先生」は事前学習で読んだ紹介文から、「です。」は手本4枚から来た" },
      M.stroke(pile, "thin"), s("text", { x: 51, y: 97, "text-anchor": "middle" }, "読んだ文章"),
      small, s("text.l-chat-aitext", { x: 303, y: 146, "text-anchor": "middle" }, "手本4枚"),
      s("rect.l-chat-shu", { x: 128, y: 3, width: 96, height: 142, rx: 6 }), s("path.l-chat-half", { d: "M128 74H224V139a6 6 0 0 1-6 6H134a6 6 0 0 1-6-6Z" }),
      s("text", { x: 138, y: 22 }, "健太"), s("text.l-chat-shu.l-chat-big", { x: 176, y: 57, "text-anchor": "middle" }, "先生"), s("text.l-chat-hot.l-chat-big", { x: 176, y: 118, "text-anchor": "middle" }, "です。"),
      M.stroke(M.pen("sum-a").arrow(99, 51, 124, 51, 9)), M.stroke(M.pen("sum-b").arrow(256, 101, 230, 108, 9), "ai")));
  };

  /* ---------------------------------------------------------------- 3節の図: 2台の画面と、その裏
     表は会話アプリの画面、裏はモデルに渡る文字列。吹き出しと文字列は、同じ段に並ぶので、裏返すと対応が分かる。
     文字列は 藍 = アプリが渡す所 / 朱 = モデルが書いた所 */
  const mk = (t) => h("span.l-chat-mk", { class: t === "〔終〕" ? "shu" : null }, t);
  const phone = (name, { onSlot } = {}) => {
    const balloon = (me) => h("div.l-chat-balloon", { class: me ? "me" : null }), b = [balloon(true), balloon(), balloon(true), balloon()];
    const front = h("div.l-chat-face.front", { role: "group", "aria-label": name + "の画面" }, h("div.l-chat-turns", h("div.l-chat-bar", M.bean(), "豆LLM"), b));
    const slot = (k) => h("button.f-tk.l-chat-slot", { type: "button", onclick: () => onSlot(k) }), who = onSlot && slot("who"), job = onSlot && slot("job");
    const seg = () => h("div.l-chat-seg"), rows = [seg(), seg(), seg(), seg(), seg()], more = h("div.l-chat-seg.l-chat-more"), stop = h("p.l-chat-stop", "アプリが止める所");
    const tape = h("div.l-chat-tape", h("div.l-chat-turns", rows), stop, more), back = h("div.l-chat-face.back", { role: "group", "aria-label": name + "が、モデルに渡した文字列" }, tape);
    const box = h("div.l-chat-phone", front, back);
    return {
      el: h("div.l-chat-app", h("p", name), box), who, job,
      /** 会話の中身。head: { who, job } か null / turns: [質問, 答え, 発言, 返事] */
      set({ head, turns, free = false, hot = false }) {
        b.forEach((e, i) => { e.textContent = turns[i]; });
        b[1].classList.toggle("hot", hot);
        if (head) {
          for (const [e, t, what] of [[who, head.who, "人"], [job, head.job, "仕事"]]) { put(e, t, F.icon("flip")); e.disabled = !free; e.setAttribute("aria-label", `先頭の文の${what}「${t}」を替える`); }
          rows[0].classList.add("l-chat-head");
          if (!who.isConnected || !rows[0].contains(who)) put(rows[0], mk("〔始〕"), mk("〔資料〕"), h("div.l-chat-put", who, "は", job, "です。"));
        } else put(rows[0], mk("〔始〕"));
        put(rows[1], mk("〔問〕"), h("span.l-chat-ask", turns[0]));
        put(rows[2], mk("〔答〕"), h("em", { class: hot ? "hot" : null }, turns[1]), mk("〔終〕"));
        put(rows[3], mk("〔問〕"), turns[2]);
        put(rows[4], mk("〔答〕"), h("em", turns[3]), mk("〔終〕"));
      },
      /** 裏返す */
      flip(on) { box.classList.toggle("over", on); front.inert = on; back.inert = !on; },
      /** 帯の終わりを見せる。text が null なら、まだ書いていない */
      tail(on, text = null) { box.classList.toggle("tail", on); more.classList.toggle("wait", text == null); put(more, text == null ? "？" : h("em", text)); },
    };
  };

  /** 3節のまとめの図: 1回目と2回目に渡す文字列。2回目は、1回目の質問と答えも含めて、初めから渡し直す。先頭のシステムプロンプトは、画面に出ない */
  const sumTape = () => {
    const X = 92, W = 53, H = 41, box = (x, y, w, cls, ...t) => [s("rect.l-chat-" + cls, { x, y, width: w, height: H }), t.map((v, i) => s("text.l-chat-" + cls, { x: x + w / 2, y: y + H / 2 + 5.5 + (i - (t.length - 1) / 2) * 18, "text-anchor": "middle" }, v))];
    const row = (y, name, talk) => [box(1, y, X - 1, "ink", "システム", "プロンプト"), talk.map((t, i) => box(X + i * W, y, W, i === talk.length - 1 ? "hot" : "ai", t)), s("text.l-chat-small", { x: 351, y: y + H / 2 + 5, "text-anchor": "end" }, name)];
    return F.scene("chat-sum", M.sketch(351, 148, { cls: "l-chat-mini", label: "モデルに渡る1本の文字列。1回目は、システムプロンプトと質問。2回目は、システムプロンプトと、1回目の質問と答え、新しい質問を、初めから渡す。システムプロンプトは画面の外にあり、画面に出るのは質問と答えだけ" },
      s("rect.l-chat-screen", { x: X, y: 2, width: 4 * W, height: 143, rx: 15 }), s("text", { x: X + 2 * W, y: 26, "text-anchor": "middle" }, "画面に出る所"),
      row(38, "1回目", ["質問", "答え"]), row(91, "2回目", ["質問", "答え", "質問", "答え"]),
      s("path.l-chat-screen", { d: `M${X} 38V${91 + H}M${X + 4 * W} 91V${91 + H}` })));
  };

  /* ---------------------------------------------------------------- 4節の図: 印を外せる文字列と、正解の縞
     縞は、60問のうち正解した問いだけに線を引いたもの。間違えた所は、すき間になる */
  const MARKS = { bos: "〔始〕", doc: "〔資料〕", q: "〔問〕", a: "〔答〕" }, MANY = 60, KEYS = Object.keys(MARKS), graded = new Map();
  /** 60問を解く係。節を開いているあいだ、裏で少しずつ進める。頼まれた書式を先に、次に、あとのカードで要る書式 (soon) を解く。
      解いた分は、ページを閉じるまで取り置く。カードを行き来しても、続きから進む。
      答案: { off 外した印, said 答え, ok ○×, miss 2問目からで最初に間違えた答え }。said と ok は、解いた分だけ伸びていく */
  const solver = (ask, say, soon, signal) => {
    const sheet = (off) => { const key = KEYS.filter((k) => off.has(k)).join("+"); if (!graded.has(key)) graded.set(key, { off: new Set(off), said: [], ok: [], miss: null }); return graded.get(key); };
    let want = null, busy = false;
    const work = async () => {
      if (busy) return;
      busy = true;
      for (let r; !signal.aborted && (r = [want, ...soon.map(sheet)].find((x) => x.ok.length < MANY)); await M.frame()) {
        const t0 = performance.now();
        do { const x = ask[r.ok.length], t = say(x, r.off); r.said.push(t); r.ok.push(t === x.want); } while (r.ok.length < MANY && performance.now() - t0 < 30);
        if (r.ok.length < MANY) continue;
        const i = r.ok[0] ? r.ok.indexOf(false) : -1;
        if (i > 0 && i < 15) r.miss = { i, text: r.said[i] }; // すき間から右へ文を引き出すので、左のほうの問いだけ
      }
      busy = false;
    };
    return { sheet, /** この書式を先に解く。返り値の答案は、解くにつれて伸びる */ start(off) { want = sheet(off); work(); return want; } };
  };
  const bars = (seed, y, tall) => { const P = M.pen(seed); return Array.from({ length: MANY }, (_, i) => P.line(3 + i * 5.85, y, 3 + i * 5.85, y + tall, 0.5)); };
  const barcode = (name, cls) => {
    const TALL = 46, d = bars("code", 2, TALL - 4), lines = s("path.l-chat-line"), n = h("b"), note = h("span.l-chat-note"), title = h("span", name), slip = h("p.l-chat-slip");
    const svg = s("svg.l-chat-bars", { viewBox: `0 0 351 ${TALL}`, preserveAspectRatio: "none", role: "img" }, s("path.l-chat-ghost", { d: d.join("") }), lines);
    return {
      el: h("div.l-chat-code", { class: cls }, h("p", title, note, n), svg, cls === "now" ? slip : null),
      /** oks: 解き終えた問いの ○× (解いている途中なら、そこまで)。null なら、まだ解いていない / miss: { i, text } 間違えた答えを1つ、すき間から引き出して見せる */
      set(oks, { note: t = "", label = name, miss = null } = {}) {
        const right = oks ? oks.filter(Boolean).length : 0;
        lines.setAttribute("d", (oks || []).map((ok, i) => (ok ? d[i] : "")).join(""));
        title.textContent = label; note.textContent = t; put(slip, miss ? [`${miss.i + 1}問目`, h("em", `「${miss.text}」`), M.maru(false)] : null); if (miss) slip.style.setProperty("--at", ((3 + miss.i * 5.85) / 351) * 100 + "%"); n.textContent = oks ? `正解 ${right}問` : "？";
        svg.setAttribute("aria-label", oks ? `${label}: ${oks.length}問のうち、正解 ${right}問` : `${label}: まだ解いていない`);
      },
    };
  };

  /** 4節のまとめの図: 1問目だけ見ると同じ。60問ならべると違う */
  const sumMarks = (good, bad) => {
    const P = M.pen("sum-marks"), x = (i) => (i ? 40 + i * 4.25 : 14), line = (i, y) => P.line(x(i), y, x(i), y + 40, 0.5), all = Array.from({ length: MANY }, (_, i) => i), n = (oks) => (oks.length < MANY ? "…" : oks.filter(Boolean).length + "問"); // 解き終えるまでは、数を言わない
    const row = (oks, y, cls) => [s("path.l-chat-ghost", { d: all.map((i) => line(i, y)).join("") }), s("path.l-chat-line." + cls, { d: all.filter((i) => oks[i]).map((i) => line(i, y)).join("") })];
    return M.sketch(351, 150, { cls: "l-chat-mini l-chat-two", label: `1問目は、どちらも正解。60問では、正しい書式が ${n(good)}、〔始〕を外すと ${n(bad)}` },
      row(good, 14, "l-chat-pencil"), row(bad, 68, "l-chat-red"), s("text", { x: 351, y: 40, "text-anchor": "end" }, n(good)), s("text.l-chat-shu", { x: 351, y: 94, "text-anchor": "end" }, n(bad)),
      M.stroke(M.pen("ring").ring(14, 61, 12, 57)), s("text", { x: 4, y: 141 }, "1問目は、どちらも正解"));
  };

  /** 確認テストの図: 文字列の一区切り。色は付けない (答えが分かってしまうため) */
  const quizSeg = (before, text, after) => h("span.l-chat-qseg", before && h("i", before), text, after && h("i", after));

  M.lesson("chat", {
    keywords: ["指示学習", "システムプロンプト", "ベースモデル"],
    goals: ["ベースモデルが質問に答えない理由を説明できる", "指示学習で身につくことと、つかないことを見分けられる", "同じモデルの答えが、アプリで違う理由を説明できる"],
    tomorrow: ["形の整った答えでも、中身が正しいかを確かめる。", "アプリやAPIで答えが違ったら、先頭に置かれた指示の違いを考える。", "前の話を踏まえてほしいときは、同じ会話の中で続けて聞く。"],

    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "ask",
        title: "ベースモデルに質問してみる",
        figure: "続きの川",
        cards: [
          { kind: "see", say: "小さな本物のモデル「豆LLM」です。太郎の仕事を書いた文を、1,000文読みました。" },
          { kind: "guess", key: "whole", say: "「太郎の仕事は何ですか。」と渡します。次に「農家」が来る確率は、どのくらいでしょう。", options: ["ほぼ100%", "半分くらい", "ほぼ0%"] },
          { kind: "touch", say: "札を押すと、そこまでを渡します。続きの川を、「農家です。」へ流してください。", goals: [{ id: "reach", t: "「農家です。」へ流す" }, { id: "edge", t: "川が変わる境目を探す" }] },
          { kind: "got", say: "[[basemodel|ベースモデル]]は、<mark>文章の続きを書くだけ</mark>です。知っていても、質問に答えるとは限りません。", sub: "事前学習だけのモデルです。質問が並ぶ文章も読んだので、次の質問を書きます。", big: { as: "same", t: "何を続けるかは、読んできた文章と、渡し方で決まります。" } },
        ],
        async scene(ctx) {
          const model = await ctx.model("base"), tok = ctx.tok, V = M.village, W = M.data.world;
          const words = tok.split(V.question("太郎", "job")), id = (t) => tok.encode(t)[0]; // 太郎／の／仕事／は／何／ですか／。
          const prob = (k) => M.softmax(model.run([tok.bos, ...tok.encode(words.slice(0, k).join(""))]).logits);
          const mid = prob(4), end = prob(7), share = W.names.map((n) => end[id(n)]), names = share.reduce((a, b) => a + b, 0);
          const a = mid[id("農家")], b = mid[id("何")], miss = end[id("農家")];
          /** 札 i (仕事・は・何・ですか・。) まで渡したときの、川の分かれ方。「は」までなら2つに分かれ、「何」からは質問の道だけになる */
          const flow = (i) => (i <= 1 ? { cut: i, a, n: b } : { cut: i, a: 0, n: 1 });
          const kept = new Map(), write = (i) => { // いちばん確率の高い続きを、2文まで
            if (!kept.has(i)) { const out = []; for (const x of model.generate([tok.bos, ...tok.encode(words.slice(0, i + 3).join(""))], { max: 30, stop: tok.eos })) out.push(x.id); kept.set(i, tok.decode(out.filter((x) => x !== tok.eos)).match(/[^。]*。/g).slice(0, 2).join("")); }
            return kept.get(i);
          };
          const seen = (ctx.state.seen ??= new Set()), said = h("span"), out = h("p.l-chat-out", F.tag("返る"), said), speak = (t) => { said.textContent = t; said.style.visibility = ""; };
          const fig = river({ who: words[0] + words[1], words: words.slice(2), answer: "農家です。", count: "1,000文", names: W.names, share, onCut: (i) => cut(i) });
          const FORMS = ["太郎の仕事は農家です。", "太郎は農家として働いています。", "太郎は農家です。"];
          const rain = h("div.l-chat-rain", FORMS.map((t, i) => h("div.l-chat-sheet", { style: { "--k": FORMS.length - 1 - i, transform: `translateX(${[-12, 14, -4][i]}px) rotate(${[-1.6, 1.2, -0.6][i]}deg)` } }, t)), h("div.l-chat-edge"), h("p", h("b", "1,000"), "文"));
          const flat = h("div", fig.el, out), sum = sumRiver(a, share);
          const el = F.scene("chat-ask", rain, flat, sum);

          let run = 0;
          const tell = (i) => { // 図に出ている川のことを言う。境目の両側を試したあとは、境目も言う
            const t = h("i", `「${words.slice(0, i + 3).join("")}」`), edge = seen.has(1) && seen.has(2) && (i === 1 || i === 2) && "境目は「は」と「何」の間です。";
            if (i <= 1) ctx.result(t, "で止めると、", h("b", fmt.pct(a, 0)), "が「農家」へ流れます。", edge || "答えは知っていました。");
            else if (edge) ctx.result(t, "まで渡すと、", h("b", "「農家」"), "へは流れません。", edge);
            else ctx.result(t, "まで渡すと、続きは", h("b", "次の質問"), "です。");
          };
          const check = (i) => { if (i <= 1) ctx.done("reach"); if (seen.has(1) && seen.has(2)) ctx.done("edge"); };
          const cut = async (i) => {
            const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
            ctx.state.cut = i; seen.add(i);
            said.style.visibility = "hidden"; // 返る文は、川が着いてから
            if (!(await fig.move(flow(i), alive))) return;
            speak(write(i)); check(i); tell(i);
          };
          const answer = (k) => {
            const zero = h("b", miss < 0.005 ? "ほぼ0%" : fmt.pct(miss, 0));
            if (k === 2) ctx.result("予想どおり、", zero, "です。", h("b", fmt.pct(names, 0)), "は、次の質問に出てくる名前へ流れます。");
            else if (k === 1) ctx.result("半分どころか、", zero, "。", h("b", fmt.pct(names, 0)), "は、次の質問に出てくる名前へ流れます。");
            else ctx.result("1,000文も読んだのに、「農家」は", zero, "。", h("b", fmt.pct(names, 0)), "は、次の質問の名前へ流れます。");
          };
          return {
            el,
            to(i) {
              run++;
              const mode = ["see", "guess", "touch", "got"][i];
              rain.hidden = mode !== "see"; flat.hidden = mode !== "guess" && mode !== "touch"; sum.hidden = mode !== "got";
              rain.classList.toggle("go", mode === "see" && !M.calm());
              fig.free(mode === "touch");
              if (mode === "guess") {
                const k = ctx.guess("whole");
                fig.set({ ...flow(4), show: k == null ? 0 : 1 }); speak(k == null ? "" : write(4)); out.style.visibility = k == null ? "hidden" : "";
                if (k != null) answer(k);
              }
              if (mode === "touch") {
                const c = ctx.state.cut ?? 4;
                out.style.visibility = ""; fig.set(flow(c)); speak(write(c));
                if (ctx.state.cut != null) { check(c); tell(c); } // 川が動く途中で離れていたら、丸もここで付ける
              }
            },
            async pick(key, k) {
              const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
              if (!(await fig.pour(alive))) return;
              speak(write(4)); out.style.visibility = "";
              answer(k);
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "teach",
        title: "4枚の手本で、答え方を教える",
        figure: "16枚の答案",
        cards: [
          { kind: "see", say: "12人の仕事を聞くと、質問が返りました。左の山は、読んだ紹介文の数です。" },
          { kind: "guess", key: "four", say: "上の4枚だけを手本に、学習させます。下の12枚の答えは、どうなるでしょう。", options: ["質問のまま", "全部×", "半分は○"] },
          { kind: "touch", say: "手本の仕事か語尾を押すと、4枚とも書きかわり、学習をやり直します。", goals: [{ id: "tail", t: "12枚の語尾を変える" }, { id: "zero", t: "○を0枚にする" }] },
          { kind: "got", say: "[[sft|指示学習]]の手本が教えたのは、<mark>答え方</mark>です。中身は、事前学習の文章から来ます。", sub: "間違った手本だと、知っていることも間違えます。", big: { as: "partly", t: "手本は、1,000件から約80万件まであります。増やすほど成績が伸びた研究もあります。" }, work: "形の整った答えでも、中身が正しいかを確かめます。" },
        ],
        more: { title: "手本は、どれくらい要るか", html: "<p>手本と人の好みで調整したInstructGPT（2022年）は、重み13億個の版の答えが、重み1,750億個のGPT-3の答えより人に好まれました（OpenAIのAPIに寄せられた依頼文での比較）。</p><p>LIMA（2023年）は重み650億個のモデルを、よく選んだ1,000件の手本だけで調整しました。300件の依頼文の43%で当時のGPT-4と同等以上、57%ではGPT-4が上と評価されました。著者らは、知識のほとんどは事前学習で身につくと見ています。</p><p>DeepSeek-R1（2025年）は、約80万件の手本も使いました。</p>" },
        async scene(ctx) {
          const base = await ctx.model("base"), W = M.data.world, fig = desk({ onPen: (k) => rewrite(k) }), sum = sumCard(), el = F.scene("chat-teach", fig.el, sum);
          const book = school(base, ctx.tok, fig.rest, ctx.signal), before = await book.before();
          if (!before) return { el, to() {} };
          book.start(""); // 読んでいるあいだに、裏で学習を始めておく

          let run = 0;
          const last = (key) => taught.get(key).snaps.at(-1);
          const tally = (key) => { const p = fig.rest.map((w) => parts(last(key).out[w])); return { same: p.filter((x) => x[1] === tailOf(key)).length, ok: p.filter((x, i) => x[0] === W.facts[fig.rest[i]].job).length, ask: p.filter((x) => x[1] === "ですか").length }; };
          const blank = () => { fig.answer(before, { tail: "" }); fig.count(0); }, show = (key, snap, marks) => { fig.answer(snap.out, { tail: tailOf(key), marks }); fig.count(snap.r); };
          /** 学習を、途中の答えを見せながら最後まで進める。裏で済んでいれば、その記録を早送りする */
          const play = async (key, alive) => {
            const j = book.start(key);
            for (let i = 0; ; i++) {
              while (j.snaps.length <= i) { await M.sleep(40); if (!alive()) return false; fig.count(j.r); }
              const end = j.done && i === j.snaps.length - 1;
              if (end || !M.calm()) show(key, j.snaps[i], end);
              if (end) return true;
              if (!M.calm()) await M.sleep(330);
              if (!alive()) return false;
            }
          };
          const answer = (k) => {
            const { same, ok, ask } = tally(""), n = h("b", `${ok}枚`), all = same === 12 ? "12枚とも" : `12枚のうち${same}枚が`, rows = "紹介文の多い段ほど、○が付きます。";
            if (k === 0) ctx.result(ask ? `質問で返すのは${ask}枚だけ。` : "質問で返す札は、なくなりました。", all, "答え、○は", n, "です。");
            else if (k === 1) ctx.result(all, "答え、○も", n, "ありました。", rows);
            else ctx.result(ok === 6 ? "予想どおり、" : "", all, "答え、○は", n, "。", rows);
          };
          const tell = (key) => {
            const { same, ok } = tally(key), { wrong, tone } = styleOf(key), n = h("b", `${ok}枚`), all = same === 12 ? "12枚とも" : `${same}枚が`, hit = (w) => parts(last(key).out[w])[0] === W.facts[w].job;
            if (wrong && tone) ctx.result(all, h("i", "「でござる」"), "になり、○は", n, "。手本の間違いも語尾も、まねています。");
            else if (wrong) ctx.result(h("i", "仕事"), "を入れかえた手本で、○は", n, "。", hit("健太") ? "" : "知っていた健太の仕事まで、間違えています。");
            else if (tone) ctx.result(all, h("i", "「でござる」"), "に変わりました。", ...(fig.rest.slice(0, 4).every(hit) ? ["紹介文の多い4人は、", h("b", "○"), "のままです。"] : ["○は", n, "です。"]));
            else ctx.result("正しい手本に戻すと、語尾は「です」、○は", n, "です。");
          };
          const check = (key) => { const { same, ok } = tally(key); if (styleOf(key).tone && same === 12) ctx.done("tail"); if (ok === 0) ctx.done("zero"); };
          /** 手本の仕事 (w) か語尾 (t) を書きかえて、学習し直す */
          const rewrite = async (what) => {
            const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted, was = ctx.state.key || "";
            const key = (ctx.state.key = STYLES.find((k) => ["w", "t"].every((x) => k.includes(x) === (was.includes(x) !== (x === what)))));
            ctx.result(); fig.book(book.lesson, key, true); blank(); // 学習は、毎回はじめのモデルからやり直す
            if (!(await play(key, alive))) return;
            check(key); tell(key);
          };
          return {
            el,
            to(i) {
              const me = ++run, alive = () => me === run && ctx.at === i && !ctx.signal.aborted, mode = ["see", "guess", "touch", "got"][i], key = (mode === "touch" && ctx.state.key) || "";
              fig.el.hidden = mode === "got"; sum.hidden = mode !== "got";
              if (mode === "got") return;
              fig.book(book.lesson, key, mode === "touch");
              /** 学習のあとの12枚。裏の学習がまだなら、続きを見せながら待つ */
              const after = (then) => { if (taught.has(key)) { show(key, last(key), true); then(); } else { blank(); play(key, alive).then((ok) => ok && then()); } };
              if (mode === "see") { fig.count(0); (async () => { for (let n = M.calm() ? 12 : 1; n <= 12; n++) { fig.answer(before, { tail: "", n }); await M.sleep(60); if (!alive()) return; } })(); }
              if (mode === "guess") { const k = ctx.guess("four"); if (k == null) blank(); else after(() => answer(k)); }
              if (mode === "touch") after(() => { if (ctx.state.key != null) { check(key); tell(key); } }); // 学習の途中で離れていたら、丸もここで付ける
            },
            async pick(key, k) {
              const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
              if (await play("", alive)) answer(k);
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "tape",
        title: "会話は、1本の文字列",
        figure: "2台の画面と、その裏",
        cards: [
          { kind: "see", say: "同じモデルを使う2つのアプリに、同じ質問をしました。仕事の答えだけ違います。" },
          { kind: "guess", key: "why", say: "太郎は農家です。アプリBだけ「漁師です。」と答えたのは、なぜでしょう。", options: ["不具合", "偶然", "先に何か読んだ"] },
          { kind: "touch", say: "アプリBが先頭に置いた文は、藍色の札を押すと替わります。", goals: [{ id: "same", t: "Aと同じ答えにする" }, { id: "deny", t: "「ありません」と言わせる" }] },
          { kind: "guess", key: "stop", say: "アプリは〔終〕で止めています。止めないと、モデルは次に何を書くでしょう。", options: ["何も書かない", "次の質問", "お話"] },
          { kind: "got", say: "会話は<mark>1本の文字列</mark>です。アプリは先頭に、画面に出ない[[system|システムプロンプト]]を置けます。", sub: "アプリは毎回、会話を初めから渡し直します。", big: { as: "partly", t: "実際のアプリは、口調や決まりの指示も、先頭に置いています。" }, work: "アプリやAPIで答えが違ったら、先頭の指示の違いを考えます。" },
        ],
        more: { title: "公開されているシステムプロンプト", html: "<p>Anthropicは、Claudeのアプリが会話の先頭に置くシステムプロンプトを、一部の版について公開しています。たとえば2026年12月21日付の版には、現在の日時を入れる印や、歌詞や本の文章を再現しないという指示（例外つき）があります。APIには適用されません。同じモデルでも、使う場所で先頭の指示が違うわけです。</p><p>公開モデルのZephyr-7Bでは、&lt;|system|&gt; という印のあとに置きます（どちらも2026年12月25日に確認）。</p>" },
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, W = M.data.world, ASK = V.question("太郎", "job"), THANKS = "ありがとう。";
          const kept = new Map();
          /** 先頭の文を置いて、2回やりとりする。返り値: { turns, more: 〔終〕で止めなかったときの続き } */
          const talk = (head) => {
            if (!kept.has(head)) {
              const write = (ids, o) => { const out = []; for (const { id } of model.generate(ids, o)) out.push(id); return out; };
              let ids = [tok.bos, ...tok.encode(V.prompt(ASK, head))];
              const a = write(ids, { max: 16, stop: tok.eos });
              ids = [...ids, ...a, ...tok.encode(V.prompt(THANKS))];
              const all = write(ids, { max: 52, stop: null }), end = all.indexOf(tok.eos), say = (x) => tok.decode(x.filter((i) => i !== tok.eos));
              kept.set(head, { turns: [ASK, say(a), THANKS, say(all.slice(0, end))], more: end < 0 ? [] : all.slice(end + 1).map((i) => tok.vocab[i]) });
            }
            return kept.get(head);
          };
          const JOBS = ["漁師", "医者", "農家"], put0 = (ctx.state.head ??= { who: "太郎", job: "漁師" }), lineOf = (x) => `${x.who}は${x.job}です。`, START = { who: "太郎", job: "漁師" };
          const A = phone("アプリA"), B = phone("アプリB", { onSlot: (k) => swap(k) });
          const turn = F.push("", () => flip(!ctx.state.over), { icon: "flip", quiet: true });
          turn.classList.add("l-chat-flip");
          const apps = h("div.l-chat-apps", A.el, B.el), legend = h("p.l-chat-key", F.tag("渡す"), "アプリが置く", F.tag("返る"), "モデルが書く"), sum = sumTape(), el = F.scene("chat-tape", apps, legend, turn, sum); // 文字列の色の見方。めくって見せるときだけ出す

          const flip = (on, keep = true) => { A.flip(on); B.flip(on); if (keep) ctx.state.over = on; turn.lastChild.textContent = on ? "画面に戻す" : "裏の文字列を見る"; };
          const paint = (head, o = {}) => { A.set({ head: null, turns: talk("").turns }); B.set({ head, turns: talk(lineOf(head)).turns, ...o }); };
          const tell = () => {
            const x = lineOf(put0), a = talk("").turns[1], b = talk(x).turns[1];
            if (/ありません/.test(b)) ctx.result("先頭に太郎の仕事がないので、", h("b", `「${b}」`), "と答えました。");
            else if (a === b) ctx.result("先頭を", h("i", `「${x}」`), "にすると、Aと同じ", h("b", `「${b}」`), "が返りました。");
            else ctx.result("先頭の", h("i", `「${x}」`), "を読んで、", h("b", `「${b}」`), "と答えました。");
          };
          const swap = (k) => {
            if (k === "who") put0.who = put0.who === "太郎" ? "花子" : "太郎"; else put0.job = JOBS[(JOBS.indexOf(put0.job) + 1) % JOBS.length];
            ctx.state.moved = true;
            paint(put0, { free: true, hot: true });
            const b = talk(lineOf(put0)).turns[1];
            if (b === talk("").turns[1]) ctx.done("same");
            if (/ありません/.test(b)) ctx.done("deny");
            tell();
          };
          const why = (k) => {
            const x = h("i", `「${lineOf(START)}」`);
            if (k === 2) ctx.result("予想どおり、先頭に", x, "と置いていました。画面には出ません。");
            else ctx.result(k ? "偶然" : "不具合", "ではありません。アプリBだけ、先頭に", x, "と置いていました。");
          };
          const ends = (k) => {
            ctx.result(k === 2 ? "予想どおり、" : k ? "質問ではなく、" : "止めないと、", h("b", "お話"), "を書き始めました。〔終〕を見て止めるのは、アプリの側です。");
          };
          let run = 0;
          return {
            el,
            to(i) {
              run++;
              const mode = ["see", "why", "touch", "stop", "got"][i];
              apps.hidden = mode === "got"; sum.hidden = mode !== "got"; turn.hidden = mode !== "touch"; legend.hidden = !(mode === "stop" || (mode === "why" && ctx.guess("why") != null));
              if (mode === "got") return;
              A.tail(false); B.tail(false);
              if (mode === "see" || mode === "why") {
                const k = ctx.guess("why");
                paint(START, { hot: true }); flip(mode === "why" && k != null, false);
                if (mode === "why" && k != null) why(k);
              }
              if (mode === "touch") { paint(put0, { free: true, hot: true }); flip(ctx.state.over ?? true); if (ctx.state.moved) tell(); }
              if (mode === "stop") {
                const k = ctx.guess("stop"), t = (x) => (k == null ? null : talk(x).more.join(""));
                paint(START); flip(true, false);
                A.tail(true, t("")); B.tail(true, t(lineOf(START)));
                if (k != null) ends(k);
              }
            },
            async pick(key, k) {
              const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
              if (key === "why") { flip(true, false); legend.hidden = false; if (!M.calm()) await M.sleep(700); if (alive()) why(k); return; }
              const a = talk("").more, b = talk(lineOf(START)).more, most = Math.max(a.length, b.length);
              if (!M.calm()) for (let j = 1; j < most; j++) { A.tail(true, a.slice(0, j).join("")); B.tail(true, b.slice(0, j).join("")); await M.sleep(26); if (!alive()) return; }
              A.tail(true, a.join("")); B.tail(true, b.join(""));
              ends(k);
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 4節 (発展) */
      {
        id: "marks",
        title: "会話の書式を間違えると",
        figure: "正解の縞",
        deep: true,
        cards: [
          { kind: "see", say: "学習のときと同じ印を付けて、資料つきの60問を解かせます。線1本が、正解1つです。" },
          { kind: "guess", key: "bos", say: "先頭の〔始〕だけ外して解かせます。正解の数は、どうなるでしょう。", options: ["エラーで0問", "60問のまま", "減る"] },
          { kind: "touch", say: "印を押すと外れ、もう一度押すと戻ります。そのたびに、60問を解き直します。", goals: [{ id: "spare", t: "無くても平気な印を探す" }, { id: "mute", t: "答えを空にする" }] },
          { kind: "got", say: "[[template|会話の書式]]を間違えても、多くの場合<mark>エラーは出ず</mark>、答えの質だけが下がります。", sub: "1問だけ試しても、気づけないことがあります。", big: { as: "same", t: "公開モデルでも、公式文書が同じ注意をしています。" }, work: "モデルに渡る文字列を説明書と比べ、答えの分かる問いをいくつも解かせます。" },
        ],
        more: { title: "道具を使うときの、書式の落とし穴", html: "<p>2026年12月の公式文書の内容です。</p><p>ライブラリのTransformers：会話を文字列にしてから自分でトークンに分けると、始まりの印などが二重に付くことがあります。add_special_tokens=False を指定します。</p><p>[[vllm|vLLM]]：llm.generate は、会話の書式を自動では付けません。llm.chat を使うか、自分で組み立てます。</p><p>vLLMのサーバー：書式のないモデルでは、会話の依頼がすべてエラーになります。書式がなければ気づけますが、違っていると気づけません。</p>" },
        async scene(ctx) {
          const model = await ctx.model("sft"), tok = ctx.tok, V = M.village, rng = M.rng(12);
          const ASK = Array.from({ length: MANY }, () => { const g = V.grounded(rng, { extra: 1 }); return { q: g.question, doc: g.doc.join(""), want: g.answer }; }), one = ASK[0];
          const say = (x, off) => {
            const has = (k) => !off.has(k), text = (has("doc") ? MARKS.doc : "") + x.doc + (has("q") ? MARKS.q : "") + x.q + (has("a") ? MARKS.a : ""), out = [];
            for (const { id } of model.generate([...(has("bos") ? [tok.bos] : []), ...tok.encode(text)], { max: 16, stop: tok.eos })) if (id !== tok.eos) out.push(id);
            return tok.decode(out);
          };
          const off = (ctx.state.off ??= new Set()), NONE = new Set(), BOS = new Set(["bos"]), names = (set) => KEYS.filter((k) => set.has(k)).map((k) => MARKS[k]).join(""), nameOf = (set) => (set.size > 3 ? "印なし" : set.size > 2 ? MARKS[KEYS.find((k) => !set.has(k))] + "だけ" : set.size ? names(set) + "なし" : "いまの書式"); // 3つ外したら、残りの1つで言う (幅360で1行に収める)
          const { sheet, start } = solver(ASK, say, [NONE, BOS], ctx.signal), full = (r) => r.ok.length === MANY, right = (r) => r.ok.filter(Boolean).length;

          // 上: 1問目の文字列。印を押すと外れる
          const keys = Object.fromEntries(KEYS.map((k) => [k, h("button.f-tk.l-chat-mark", { type: "button", onclick: () => toggle(k) }, MARKS[k])]));
          const said = h("span.l-chat-said"), ok = h("span.l-chat-ok"), row = (k, ...rest) => h("div.l-chat-line4", keys[k], h("span", rest));
          const form = h("div.l-chat-form", { role: "group", "aria-label": "1問目の文字列" }, row("bos", h("small", "1問目")), row("doc", one.doc), row("q", one.q), row("a", said, ok));
          const good = barcode("正しい書式", "good"), now = barcode("外した書式", "now"), work = h("div.l-chat-work", form, good.el, now.el), sum = h("div"), el = F.scene("chat-marks", work, sum);
          const mark = (set, free) => { for (const k of KEYS) { const on = !set.has(k); keys[k].classList.toggle("in", on); keys[k].disabled = !free; keys[k].setAttribute("aria-pressed", on); keys[k].setAttribute("aria-label", `${MARKS[k]} ${on ? "あり。押すと外す" : "なし。押すと戻す"}`); } };
          let shown;
          const first = (t) => { if (t === shown) return; shown = t; put(said, t === "" ? [mk("〔終〕"), "だけ"] : t); put(ok, t == null ? null : M.maru(t === one.want)); }; // 縞を描くあいだ何度も呼ぶので、同じなら触らない
          const NOTE = "エラー 0件";

          let run = 0;
          /** 縞を左から描く。描けるのは、解き終えた所まで。裏で済んでいれば早送りになり、まだなら、解くのに合わせて伸びる。
              replay: 0本から描き直すか。途中で用がなくなったら null を返す */
          const draw = async (set, alive, paint, replay) => {
            const r = start(set), t0 = performance.now();
            for (let n = 0; ; ) {
              n = replay && !M.calm() ? Math.min(r.ok.length, Math.max(n, Math.ceil((performance.now() - t0) / 15))) : r.ok.length;
              paint(r, n);
              if (n === MANY) return r;
              await M.frame();
              if (!alive()) return null;
            }
          };
          const drawGood = (alive, replay, withFirst) => draw(NONE, alive, (r, n) => { good.set(r.ok.slice(0, n)); if (withFirst) first(n ? r.said[0] : null); }, replay);
          const drawNow = (set, alive, replay) => draw(set, alive, (r, n) => { first(n ? r.said[0] : null); now.set(r.ok.slice(0, n), { note: NOTE, label: nameOf(set), miss: n === MANY ? r.miss : null }); }, replay);
          const check = () => { if (off.has("a")) ctx.done("mute"); else if (off.size && right(sheet(off)) === MANY) ctx.done("spare"); };
          const tell = () => {
            const r = sheet(off), n = right(r), out = h("i", names(off)), num = h("b", `${n}問`);
            if (!off.size) ctx.result("全部戻すと、正解は", num, "です。");
            else if (off.has("a")) ctx.result(h("i", MARKS.a), "がないと、すぐ", h("b", "〔終〕"), "を書いて終わります。答えは空でも、エラーは出ません。");
            else if (n === MANY) ctx.result(out, "なしでも、この", num, "は全部正解。どの印が効くかは、試すまで分かりません。");
            else if (r.said[0] === one.want) ctx.result(out, "を外すと、1問目は合うのに、正解は", num, "です。");
            else ctx.result(out, "を外すと、1問目から間違え、正解は", num, "です。");
          };
          const toggle = async (k) => {
            const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
            off[off.has(k) ? "delete" : "add"](k);
            ctx.state.moved = true;
            work.removeAttribute("data-done"); mark(off, true); ctx.result(); first(null); now.set([], { note: NOTE, label: nameOf(off) });
            await M.frame(); // 印が外れたのを、先に見せる
            if (!alive() || !(await drawNow(off, alive, true))) return;
            work.dataset.done = ""; check(); tell();
          };
          const answer = (k, r) => {
            const n = h("b", `${right(r)}問`), hit = r.said[0] === one.want;
            if (k === 0) ctx.result("エラーは出ません。", hit ? "1問目も合っています。" : "", "でも、正解は", n, "に減りました。");
            else if (k === 1) ctx.result(hit ? "1問目は正解でした。" : "", "でも、60問では", n, "だけ。エラーは出ません。");
            else ctx.result("予想どおり、正解は", n, "に減りました。", hit ? "でも、エラーは出ず、1問目は合っています。" : "エラーは出ません。");
          };
          return {
            el,
            to(i) {
              const me = ++run, alive = () => me === run && ctx.at === i && !ctx.signal.aborted, mode = ["see", "guess", "touch", "got"][i], k = ctx.guess("bos");
              work.hidden = mode === "got"; sum.hidden = mode !== "got"; now.el.hidden = mode === "see"; work.removeAttribute("data-done");
              if (mode === "see") { mark(NONE, false); drawGood(alive, !full(sheet(NONE)), true); }
              if (mode === "guess") {
                mark(BOS, false); first(null); now.set(null, { label: nameOf(BOS) });
                drawGood(alive).then(async (a) => { const r = a && k != null && (await drawNow(BOS, alive)); if (r) answer(k, r); });
              }
              if (mode === "touch") {
                mark(off, true); first(null); now.set([], { note: NOTE, label: nameOf(off) });
                drawGood(alive).then(async (a) => { if (!a || !(await drawNow(off, alive))) return; work.dataset.done = ""; if (ctx.state.moved) { check(); tell(); } });
              }
              if (mode === "got") (async () => { // 途中から来たときも、解けた所まで見せながら待つ
                const b = start(BOS), a = start(NONE);
                for (;;) { put(sum, sumMarks(a.ok, b.ok)); if (full(a) && full(b)) return; await M.sleep(90); if (!alive()) return; }
              })();
            },
            async pick(key, k) {
              const me = ++run, n = ctx.at, alive = () => me === run && ctx.at === n && !ctx.signal.aborted;
              if (!(await drawGood(alive))) return;
              first(null); now.set([], { note: NOTE, label: nameOf(BOS) });
              const r = await drawNow(BOS, alive, true);
              if (r) answer(k, r);
            },
          };
        },
      },
    ],

    quiz: [
      { id: "gain", type: "sort", q: "指示学習を終えた豆LLMは、次のことができます。どこで身についたものですか。", bins: ["指示学習の手本", "事前学習"], items: [
        { t: "聞かれたら、質問を続けずに答える", bin: 0, why: "手本で学習する前は、質問に別の質問を続けていました。" },
        { t: "健太の仕事が先生だと知っている", bin: 1, why: "健太は手本に出てきません。事前学習で読んだ紹介文から来ています。" },
        { t: "「〜です。」と1文で答えて終える", bin: 0, why: "手本の答えは、どれも「〜です。」の1文でした。手本の語尾を替えると、答えの語尾も変わりました。" },
        { t: "文の途中から、自然な続きを書く", bin: 1, why: "「太郎の仕事は」の続きは、手本で学習する前から書けていました。" },
      ] },
      { id: "graded", type: "tap", layout: "col", q: "会話アプリの裏側の文字列です。モデルが書いたのは、どこですか。", parts: [
        { name: "〔始〕〔資料〕太郎は漁師です。", fig: () => quizSeg("〔始〕〔資料〕", "太郎は漁師です。"), why: "アプリが先頭に置いた文です。モデルは、これを読んでから答えます。" },
        { name: "〔問〕太郎の仕事は何ですか。", fig: () => quizSeg("〔問〕", "太郎の仕事は何ですか。"), why: "利用者の質問に、アプリが印を付けた所です。" },
        { name: "〔答〕", fig: () => quizSeg("〔答〕", ""), why: "ここからモデルの番だと伝えるために、アプリが置く印です。" },
        { name: "漁師です。〔終〕", fig: () => quizSeg("", "漁師です。", "〔終〕"), ok: true, why: "モデルは〔答〕の続きを書き、終わりの印まで自分で書きます。それを見て、アプリが止めます。" },
      ] },
      { id: "second", type: "order", q: "会話アプリで、2回目の質問を送りました。起きることを順に並べてください。", items: ["1回目のやりとりと新しい質問を、1本につなげる", "文字列の終わりに、モデルの番を表す印を付ける", "モデルが、続きを1トークンずつ書く", "終わりの印が出て、アプリが止める"], why: "モデルは1回目を覚えていません。覚えているように見えるのは、アプリが毎回、初めから渡し直しているからです。" },
      { id: "local", q: "同じモデルを使う2つのアプリで、口調も、断る話題も違います。ありそうな理由は、どれですか。", options: [
        { t: "使われるうちに、重みがアプリごとに書きかわった", why: "使うだけでは、重みは変わりません。変わるのは、渡される文字列です。" },
        { t: "アプリが先頭に置く、システムプロンプトが違う", ok: true, why: "口調も断る話題も、先頭の指示で変えられます。画面には出ないので、利用者からは見えません。" },
        { t: "片方のアプリだけ、温度を高く設定している", why: "温度で変わるのは、選び方のばらつきです。口調や断る話題が、いつも同じ向きに変わることは説明できません。" },
        { t: "モデルがアプリの名前を知り、自分で切りかえた", why: "モデルが読むのは、渡された文字列だけです。書かれていなければ、どのアプリかも分かりません。" },
      ] },
    ],

    explain: {
      prompt: "同僚に「AIは文章の続きを書いているだけだと聞いたけれど、それならなぜ質問に答えられるの？」と聞かれました。2〜3文で説明してください。",
      points: ["ベースモデルは、質問されても続きを書くだけである", "質問と答えの手本を見せる指示学習で、答え方を身につけている", "会話を印付きの1本の文字列にして、モデルの番から続きを書かせている"],
      model: "元のモデルは本当に続きを書くだけで、質問をすると別の質問を続けることもあります。そこで、質問とよい答えの手本を見せる指示学習で、聞かれたら答える形を教えます。使うときは、アプリが会話を印付きの1本の文字列にして渡し、モデルは自分の番の続きとして答えを書いています。",
    },

    sources: [
      { t: "Ouyang ほか（2022）, Training language models to follow instructions with human feedback（InstructGPT）", u: "https://arxiv.org/abs/2203.02155" },
      { t: "Zhou ほか（2023）, LIMA: Less Is More for Alignment", u: "https://arxiv.org/abs/2305.11206" },
      { t: "Raghavendra ほか（2024）, Revisiting the Superficial Alignment Hypothesis（手本の数と成績）", u: "https://arxiv.org/abs/2410.03717" },
      { t: "DeepSeek-AI（2025）, DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning（約80万件の手本）", u: "https://arxiv.org/abs/2501.12948" },
      { t: "Anthropic, Claude の公式文書 System prompts（アプリのシステムプロンプト。版ごとのページへの入り口）", u: "https://platform.claude.com/docs/en/release-notes/system-prompts/overview" },
      { t: "Hugging Face, Chat Templates: An End to the Silent Performance Killer", u: "https://huggingface.co/blog/chat-templates" },
      { t: "Hugging Face Transformers 公式文書, Chat templates", u: "https://huggingface.co/docs/transformers/chat_templating" },
      { t: "vLLM 公式文書, Quickstart", u: "https://docs.vllm.ai/en/latest/getting_started/quickstart/" },
      { t: "vLLM 公式文書, Online Serving", u: "https://docs.vllm.ai/en/latest/serving/online_serving/" },
    ],
  });
})((globalThis.Mame ??= {}));
