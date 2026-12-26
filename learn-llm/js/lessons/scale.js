/* scale 規模とデータ
   章の背骨は、損失 ＝ だれにも当てられない分 (鉛筆) ＋ 大きさが足りない分 (朱) ＋ データが足りない分 (黄土)。どの節でも、この3色の意味を変えない。
   図に出る数の出どころ
     ・その場で計算: 1節の話 (いちばん大きい2つを除く)、2節の山
     ・前もって計算: 7つのモデルを同じ文章・同じ回数で育てた記録 (records.js) と、その重みに書かせた話・聞いた答え。測り方は、それぞれの値の横に書く
     ・5・6節の曲線: Epoch AI が合わせ直した係数 (Besiroglu ら 2024)。確定した値ではない */
(function (M) {
  "use strict";
  const { h, s, put, ui, fmt, fig: F } = M;
  const W = 351; // 図の幅。画面の幅に合わせて、全体が伸び縮みする

  M.css("scale", `
.l-scale-fig { position: relative; width: 100%; max-width: 500px; margin: 0 auto; }
.l-scale-fig svg { width: 100%; height: auto; }
.l-scale-fig text { font: 600 var(--fs-tick) var(--head); }
.l-scale-fig text.mid { font-size: var(--fs-note); }
.l-scale-fig text.val { font: 700 var(--fs-tick) var(--mono); }
.l-scale-fig text.val.shu { fill: var(--shu-ink); stroke: none; }
.l-scale-fig .soil { fill: var(--wash); stroke: none; }
.l-scale-fig .bean { fill: var(--shu-wash); stroke: none; }
.l-scale-fig .bean + .bean { fill: url(#hatch-shu); stroke: var(--shu); stroke-width: 1.7; }
.l-scale-fig .eye { stroke: var(--shu); stroke-width: 1.3; }
.l-scale-fig .pick .bean { fill: var(--shu); }
.l-scale-fig .pick .eye { stroke: var(--sheet); }
.l-scale-fig .vine { stroke: var(--pencil2); stroke-width: 1.6; }
.l-scale-fig .leaf circle { stroke: var(--sheet); stroke-width: 1.2; }
.l-scale-fig .leaf text { text-anchor: middle; fill: var(--sheet); }
.l-scale-fig .leaf.me circle { fill: var(--shu); }
.l-scale-fig .leaf.you circle { fill: color-mix(in srgb, var(--oudo) 24%, var(--sheet)); stroke: var(--oudo); stroke-width: 1.7; }
.l-scale-fig .leaf.you text { fill: var(--ink); }
.l-scale-fig .leaf.odd circle { fill: var(--pencil); }
.l-scale-fig .leaf.new { transform-box: fill-box; transform-origin: center; animation: l-scale-pop .28s var(--ease) both; }
@keyframes l-scale-pop { from { scale: .2; opacity: 0; } }
.l-scale-fig .dash { stroke-dasharray: 5 5; }
.l-scale-fig .edge { stroke: var(--pencil); stroke-width: 2; stroke-dasharray: 6 5; }
.l-scale-fig .part0 { fill: var(--shu-wash); }
.l-scale-fig .part1 { fill: url(#hatch-shu); }
.l-scale-fig .part2 { stroke: var(--shu); stroke-width: 1.7; }
.l-scale-fig .wait { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; stroke-dasharray: 4 4; }
.l-scale-seed { position: absolute; display: grid; align-items: end; justify-items: center; padding: 0; border: 0; background: none; color: var(--ai); cursor: pointer; }
.l-scale-seed b { padding: 0 4px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-tick)/1.6 var(--head); white-space: nowrap; }
.l-scale-seed:hover:not(:disabled) b { background: var(--ai-wash); }
.l-scale-seed[aria-pressed="true"] b, .l-scale-seed[aria-pressed="true"]:hover:not(:disabled) b { background: var(--ai); color: var(--on-ai); }
.l-scale-seed:disabled { cursor: default; }
.l-scale-seed:disabled b { border: 0; background: none; color: var(--ink); }
.l-scale-paper { width: 100%; max-width: 500px; margin: 0 auto; padding: 5px 9px 6px; border: 1.5px solid var(--shu); border-radius: 3px; background: var(--sheet); font: 400 var(--fs-note)/1.45 var(--text); color: var(--ink); }
.l-scale-paper .me { color: var(--shu-ink); border-bottom: 2px solid var(--shu); }
.l-scale-paper .you { border-bottom: 2px solid var(--oudo); background: color-mix(in srgb, var(--oudo) 24%, transparent); }
.l-scale-paper .odd { margin: 0 -1px; padding: 0 1px; border-radius: 3px; background: var(--pencil); color: var(--sheet); }
.l-scale-paper .new { animation: f-in .32s var(--ease); }
.l-scale-lines { position: relative; width: 100%; max-width: 380px; margin: 0 auto; }
.l-scale-text { display: grid; gap: 2px; }
.l-scale-row { display: flex; align-items: flex-end; min-height: 58px; }
.l-scale-w { position: relative; display: grid; justify-items: center; align-content: end; padding: 33px 0 0; border: 0; background: none; color: var(--ink); font: 400 var(--fs-note)/22px var(--text); white-space: nowrap; }
.l-scale-w b { position: relative; z-index: 2; font-weight: 400; border: 1.6px solid transparent; border-radius: var(--wob-s); }
.l-scale-w.free, .l-scale-w.tied { min-width: 45px; }
.l-scale-w.live { cursor: pointer; }
.l-scale-w.live b { min-width: 41px; text-align: center; }
.l-scale-w.free.live b { padding: 0 2px; border-color: var(--ai); background: var(--sheet); color: var(--ai); }
.l-scale-w.free.live:hover b { background: var(--ai-wash); }
.l-scale-w.tied.live b { border-color: transparent; background: linear-gradient(90deg, var(--ai) 50%, transparent 0) 0 100% / 6px 1.6px repeat-x; border-radius: 0; }
.l-scale-w.aim b { background: var(--ai-wash); }
.l-scale-w.new b { animation: l-scale-flash .9s var(--ease); }
@keyframes l-scale-flash { from, 40% { background-color: var(--ai); color: var(--on-ai); } }
.l-scale-peak { position: absolute; left: -3px; right: -3px; bottom: 25.2px; height: 0; }
.l-scale-whos { display: flex; align-items: flex-end; justify-content: space-between; gap: 4px; margin-top: 3px; }
.l-scale-whos > span { flex: none; font: 600 var(--fs-tick)/1.4 var(--head); color: var(--ink2); white-space: nowrap; }
.l-scale-who { flex: 0 1 50px; min-width: 44px; display: grid; justify-items: center; align-content: end; padding: 0; border: 0; background: none; color: var(--ai); font: 600 var(--fs-tick)/1.4 var(--head); cursor: pointer; }
.l-scale-who b { padding: 0 4px; border: 1.6px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); }
.l-scale-who svg { margin-bottom: 1px; }
.l-scale-who:hover:not(:disabled) b { background: var(--ai-wash); }
.l-scale-who[aria-pressed="true"]:not(:disabled) b { background: var(--ai); color: var(--on-ai); }
.l-scale-who:disabled { cursor: default; color: var(--ink2); }
.l-scale-who:disabled b { border-color: transparent; background: none; }
.l-scale-who[aria-pressed="true"]:disabled b { border-color: var(--shu); color: var(--shu-ink); background: var(--sheet); }
.l-scale-hill { position: absolute; left: 0; right: 0; bottom: 0; transition: height .45s var(--ease), opacity .3s; }
.l-scale-hill i { position: absolute; inset: 0; }
.l-scale-hill svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.l-scale-hill polyline { fill: none; stroke: var(--shu); stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.l-scale-hill.red i { background: var(--hatch-shu), color-mix(in srgb, var(--shu-wash) 60%, transparent); }
.l-scale-hill.rock { opacity: 0; }
.l-scale-text.rocky .rock { opacity: 1; }
.l-scale-hill.rock i { background: var(--hatch-ink), var(--cell); }
.l-scale-hill.rock polyline { stroke: var(--pencil); }
.l-scale-key { position: absolute; top: -3px; right: 0; display: flex; align-items: flex-end; gap: 4px; margin: 0; font: 600 var(--fs-tick)/18px var(--head); color: var(--ink2); opacity: 0; visibility: hidden; transition: opacity .3s; }
.l-scale-text.rocky ~ .l-scale-key { opacity: 1; visibility: visible; }
.l-scale-key .rock { opacity: 1; }
.l-scale-key > span:first-child { position: relative; width: 19px; height: 13px; margin-bottom: 3px; }
.l-scale-key .l-scale-hill { height: 100%; }
.l-scale-web { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 3; }
.l-scale-web path { fill: none; stroke: var(--ai); stroke-width: 2.2; stroke-linecap: round; }
.l-scale-web circle { fill: var(--ai); }
@media (min-width: 1000px) { .l-scale-lines, .l-scale-twins { zoom: 1.2; } }
@media (max-width: 374px) { .l-scale-twins .l-scale-bars { gap: 5px; } .l-scale-twins .l-scale-bars em { height: 19px; } .l-scale-text { gap: 1px; } .l-scale-row { min-height: 57px; } .l-scale-whos { gap: 2px; margin-top: 1px; } .l-scale-who b, .l-scale-w.free.live b { padding: 0 1px; } .l-scale-w.free:not(.live), .l-scale-w.tied:not(.live) { min-width: 43px; } }
.l-scale-fig .soil.dug { fill: var(--sheet); }
.l-scale-fig .root { stroke: var(--shu); stroke-width: 2; }
.l-scale-fig .twig { fill: none; stroke: var(--shu); stroke-width: 1.2; }
.l-scale-fig .nod { fill: var(--shu); }
.l-scale-fig .stone { fill: var(--sheet); stroke: var(--pencil2); stroke-width: 1.4; }
.l-scale-fig .nod.new, .l-scale-fig .twig.new { transform-box: fill-box; transform-origin: center; animation: l-scale-pop .28s var(--ease) both; }
.l-scale-fig .focus { fill: none; stroke: var(--pencil); stroke-width: 2.2; }
.l-scale-fig text.ask { font-size: var(--fs-lead); }
.l-scale-band { position: absolute; left: 0; width: 100%; padding: 0 5px; display: grid; justify-items: end; align-items: center; border: 0; background: none; color: var(--ai); cursor: pointer; }
.l-scale-band:disabled { cursor: default; }
.l-scale-band b { display: none; padding: 3px 14px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-note)/1.5 var(--head); }
.l-scale-band.next b { display: block; }
.l-scale-band.next:hover b { background: var(--ai-wash); }
.l-scale-fig .grid { stroke: var(--line); }
.l-scale-fig .gap { fill: none; stroke: var(--oudo); stroke-width: 1.5; }
.l-scale-fig .used { fill: none; stroke: var(--pencil); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; }
.l-scale-fig .unseen { fill: none; stroke: var(--shu); stroke-width: 2.6; stroke-linejoin: round; stroke-linecap: round; }
.l-scale-fig text.shu { fill: var(--shu-ink); }
.l-scale-fig .veil { fill: var(--sheet); opacity: .8; }
.l-scale-fig .knot { fill: var(--ai); }
.l-scale-fig .dot { fill: var(--sheet); stroke: var(--pencil); stroke-width: 2.2; }
.l-scale-fig .dot.shu { stroke: var(--shu); }
.l-scale-piles { display: grid; grid-template-columns: repeat(4, 1fr); width: 100%; max-width: 500px; margin: 0 auto; }
.l-scale-pile { display: grid; justify-items: center; padding: 0; border: 0; background: none; color: var(--ai); cursor: pointer; }
.l-scale-pile svg { width: 70px; height: 36px; }
.l-scale-pile rect { fill: var(--sheet); }
.l-scale-pile b { padding: 1px 6px; border: 1.7px solid var(--ai); border-radius: var(--wob-s); background: var(--sheet); font: 600 var(--fs-tick)/1.6 var(--head); white-space: nowrap; }
.l-scale-pile:hover b { background: var(--ai-wash); }
.l-scale-pile[aria-pressed="true"] b { background: var(--ai); color: var(--on-ai); }
.l-scale-pile:disabled { color: var(--ink2); cursor: default; }
.l-scale-pile:disabled b { border-color: transparent; background: none; }
.l-scale-pile[aria-pressed="true"]:disabled b { border-color: var(--pencil); background: var(--sheet); color: var(--ink); }
.l-scale-pile:disabled:not([aria-pressed="true"]) svg { opacity: .45; }
.l-scale-twins { width: 100%; max-width: 500px; margin: 0 auto; display: grid; gap: 9px; }
.l-scale-sheets { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.l-scale-sheets figure { margin: 0; display: grid; align-content: start; gap: 3px; }
.l-scale-sheets figcaption { font: 600 var(--fs-tick)/1.5 var(--head); color: var(--ink2); }
.l-scale-sheets p { margin: 0; padding: 7px 8px; border: 1.5px solid var(--shu); border-radius: 3px; background: var(--sheet); font: 400 var(--fs-note)/22px var(--text); }
.l-scale-sheets figure + figure p { border-color: var(--pencil2); }
.l-scale-sheets span { background: linear-gradient(color-mix(in srgb, var(--oudo) 34%, transparent) 0 0) no-repeat 0 0 / 0 100%; }
.l-scale-sheets figure + figure span { visibility: hidden; }
.l-scale-twins.open .l-scale-sheets span { visibility: visible; background-size: 100% 100%; }
.l-scale-twins.move .l-scale-sheets span { transition: background-size .8s linear; }
.l-scale-bars { display: grid; gap: 8px; }
.l-scale-bars p { margin: 0; font: 600 var(--fs-tick)/1.4 var(--head); }
.l-scale-bars > div { display: grid; grid-template-columns: 66px 1fr 46px; gap: 8px; align-items: center; font: 600 var(--fs-tick)/1.4 var(--head); }
.l-scale-bars span { text-align: right; }
.l-scale-bars em { display: block; height: 24px; border: 1.4px solid var(--pencil2); border-radius: 2px; background: var(--sheet); }
.l-scale-bars i { display: block; height: 100%; background: repeating-linear-gradient(-52deg, var(--oudo) 0 1.4px, transparent 1.9px 5px), color-mix(in srgb, var(--oudo) 20%, var(--sheet)); }
.l-scale-twins.move .l-scale-bars i { transition: width .8s var(--ease); }
.l-scale-bars b { font: 700 var(--fs-tick) var(--mono); }
.l-scale-fig .hang .part0 { fill: var(--shu-wash); }
.l-scale-fig .hang .part1 { fill: none; stroke: var(--shu); stroke-width: 1.2; }
.l-scale-fig .hang.read .part0 { fill: color-mix(in srgb, var(--oudo) 18%, var(--sheet)); }
.l-scale-fig .hang.read .part1 { stroke: var(--oudo); }
.l-scale-fig .hang .part2 { fill: none; }
.l-scale-fig .hang.read .part2 { stroke: var(--oudo); }
.l-scale-fig .leaf5 { fill: var(--sheet); }
.l-scale-fig text.sign { font: 700 var(--fs-lead) var(--head); fill: var(--pencil); }
.l-scale-fig text.val.times { font-size: var(--fs-note); }
.l-scale-mini { width: min(78px, 19.4vw); }
.l-scale-one { white-space: nowrap; }
.l-scale-fig .tower .part0 { fill: var(--sheet); }
.l-scale-fig .tower .part1 { fill: none; stroke: var(--pencil2); stroke-width: 1.2; }
.l-scale-fig .tower .part2 { fill: none; stroke: var(--pencil); }
.l-scale-fig .tower.use .part0 { fill: var(--ai-wash); }
.l-scale-fig .tower.use .part1, .l-scale-fig .tower.use .part2 { stroke: var(--ai); }
`);

  /* ------------------------------------------------ 道具 */

  /** 0から1へ、ms ミリ秒かけて動かす。alive() が偽になったら止まる。動きを減らす設定では、すぐ1になる */
  const glide = async (ms, alive, step) => {
    if (M.calm()) { if (alive()) step(1); return alive(); }
    const at = performance.now();
    for (;;) {
      const t = Math.min(1, (performance.now() - at) / ms);
      if (!alive()) return false;
      step(t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
      if (t >= 1) return true;
      await M.frame();
    }
  };
  const mix = (a, b, t) => a + (b - a) * t;

  /** 同じ文章を、同じ回数 (2,000回) だけ読ませて育てた7つのモデル。
      n 重みの数 / d ページに配ってある重みの名前 (いちばん大きい2つは配っていない) / ok 書かせた1,000本のうち、名前がそろった割合 (温度0.7) */
  const SIZE = [
    { n: 5400, d: "d8", ok: 0.021 }, { n: 12336, d: "d16", ok: 0.016 }, { n: 43168, d: "d32", ok: 0.237 }, { n: 83184, d: "d48", ok: 0.969 },
    { n: 184768, d: "d64", ok: 0.967 }, { n: 387744, ok: 0.991 }, { n: 861312, ok: 0.993 },
  ];
  const cnt = (n) => fmt.big(n) + "個";

  /** 豆。広さは k の2乗に比例する (k=1 で幅16.2、上へ5.9、下へ5.7)。重みの数に比べた広さで描くときは、k を √(重みの数) に比例させる */
  const beanAt = (cx, cy, k, cls = "") => {
    const p = (x, y) => (cx + (x - 10.6) * k).toFixed(1) + " " + (cy + (y - 7.1) * k).toFixed(1);
    const d = `M${p(2.6, 6.2)}C${p(2.2, 2.8)} ${p(5.6, 1)} ${p(9.4, 1.4)}C${p(12.4, 1.7)} ${p(13.6, 3)} ${p(15.6, 3)}C${p(17.4, 3)} ${p(18.6, 4.4)} ${p(18.6, 6.4)}C${p(18.6, 9.8)} ${p(15.4, 12.6)} ${p(10.6, 12.8)}C${p(6.4, 13)} ${p(3, 10.4)} ${p(2.6, 6.2)}z`;
    return s("g", { class: cls || null }, s("path.bean", { d }), s("path.bean", { d }), k > 1 && s("path.eye", { d: `M${p(7.5, 4.6)}C${p(9, 5.6)} ${p(10.8, 5.8)} ${p(12.5, 5.2)}` }));
  };
  const rootOf = (i) => Math.sqrt(SIZE[i].n / SIZE[6].n); // いちばん大きい豆を1としたときの、豆の幅

  /* ------------------------------------------------ 1節の図: 土の中の豆と、話のつる */

  const COL = [25, 75, 125, 175, 225, 274, 321]; // 7つの豆の、横の位置
  /** いちばん大きい2つに書かせた話。くじの目 (種) は8・4・1で、ほかの5つと同じ */
  const TOLD = [
    ["ある日、太郎は山へ行きました。山で太郎は薪をひろいました。帰り道、太郎はさるに会いました。さるは道にまよっていました。太郎はさるを家まで送りました。さるはにっこり笑いました。",
      "ある日、太郎は市場へ行きました。太郎は市場でりんごを買いました。途中で、太郎はきつねに会いました。きつねはおなかがすいていました。太郎はきつねにりんごをあげました。きつねはりんごを食べました。",
      "ある日、太郎は海へ行きました。太郎は海で貝をひろいました。帰り道、太郎はたぬきに会いました。太郎は貝を落としました。たぬきが貝を見つけました。たぬきは太郎に貝を返しました。"],
    ["ある日、太郎は山へ行きました。山で太郎は薪をひろいました。帰り道、太郎はくまに会いました。くまは道にまよっていました。太郎はくまを家まで送りました。くまはにっこり笑いました。",
      "ある日、太郎は市場へ行きました。太郎は市場でパンを買いました。途中で、太郎はきつねに会いました。きつねはおなかがすいていました。太郎はきつねにパンをあげました。きつねはパンを食べました。",
      "ある日、太郎は海へ行きました。太郎は海で貝をひろいました。帰り道、太郎はきつねに会いました。太郎は貝を落としました。きつねが貝を見つけました。きつねは太郎に貝を返しました。"],
  ];
  const DICE = [8, 4, 1], HERO = "太郎", START = "ある日、太郎は";
  /** 43,168個のモデルが、8番のくじの目で書いた話 (その場で書かせても、同じ話になる) */
  const RIDDLE = "ある日、太郎は山へ行きました。山で太郎は薪をひろいました。帰り道、太郎はさるに会いました。たぬきは道にまよっていました。太郎はたぬきを家まで送りました。うさぎはにっこり笑いました。";
  const names = () => [...M.data.world.names, ...M.data.world.animals].join("|");
  /** 話に出てくる名前を、主人公 (me)・初めに会った相手 (you)・そのほか (odd) に分ける。[{t, who}] の並び */
  const parts = (text) => {
    const N = names(), met = text.match(new RegExp(`(?:${N})は(${N})に会いました`))?.[1];
    return text.split(new RegExp(`(${N})`)).filter(Boolean).map((t) => ({ t, who: !new RegExp(`^(?:${N})$`).test(t) ? "" : t === HERO ? "me" : t === met ? "you" : "odd" }));
  };
  const paint = (el, text, mark = true, fresh) => put(el, parts(text).map((x) => (x.who && mark ? h("span", { class: x.who + (fresh ? " new" : "") }, x.t) : x.t)));

  /* ------------------------------------------------ 2節の話: 書き手 (くじ) が選んだ所と、その割合。model/corpus.py と同じ */

  const TIME = [["ある日", 5], ["ある朝", 4], ["春の日", 1], ["夏の日", 1], ["秋の日", 1], ["冬の日", 1]];
  const LEAD = [["帰り道", 5], ["途中で", 2]];
  /** 場所。p は選ばれる割合 (30分のいくつ)。things は [物, 動き, その場所で「大きな」などを付けずに選ばれる割合] */
  const PLACE = [
    { name: "森", p: 4, things: [["きのこ", "とりました", 0.26], ["木の実", "ひろいました", 0.26]] },
    { name: "海", p: 4, things: [["魚", "つりました", 0.325], ["貝", "ひろいました", 0.325]] },
    { name: "畑", p: 3, things: [["いも", "ほりました", 0.325], ["大根", "ぬきました", 0.325]] },
    { name: "市場", p: 4, things: [["りんご", "買いました", 0.26], ["パン", "買いました", 0.2], ["魚", "買いました", 0.13]] },
  ];

  /* ------------------------------------------------ 3節の記録: 村人の試験 */

  /** 村人16人の、仕事・食べ物・動物・家を聞いた結果。学習の文章に 1,000回・100回・10回・0回 出てきた人ごとの、16問ずつの正解の数。
      7つのモデルの、学習したままの重みで数えた (ページに配ってある重みは8ビットに丸めてあるので、1問ずれる大きさがある) */
  const EXAM = [[4, 3, 1, 0], [4, 2, 2, 0], [10, 2, 2, 1], [16, 11, 0, 1], [16, 6, 1, 1], [16, 16, 6, 2], [16, 16, 5, 1]];
  const LONG = [16, 16, 15, 2]; // 387,744個のモデルに、同じ文章を3倍 (6,000回) 読ませたとき
  const REACH = 5; // 候補は8つずつなので、でたらめでも16問に2問は当たる。5問以上がまぐれで出るのは約4%。5問からを「届いた」とする

  /* ------------------------------------------------ 5節と6節の計算: 計算量を、大きさと読ませる量に分けたときの、足りない分 */

  /** 大きさ n (重みの数) と、読ませる量 d (トークン) から、[大きさが足りない分, データが足りない分]。
      係数は Epoch AI が合わせ直したもの (Besiroglu ら 2024)。このほかに、だれにも当てられない分 1.8172 がある */
  const lack = (n, d) => [482.01 / n ** 0.3478, 2085.43 / d ** 0.3658];
  /** つまみの目盛り v の分け方。35がGPT-3 (1,750億個、3,000億トークン)。c は計算量 (GPT-3を1とする)。計算量は 6×n×d で数える */
  const sizeAt = (v) => 1.75e11 * 10 ** ((v - 35) / 20), readAt = (v, c = 1) => (c * 1.75e11 * 3e11) / sizeAt(v);
  /** 大きな数を、2けたに丸めて「550億」「9.5兆」と書く。GPT-3の1,750億は、そのまま */
  const oku = (x) => {
    const p = 10 ** (Math.floor(Math.log10(x) + 1e-9) - 1), r = Math.abs(x / 1.75e11 - 1) < 0.001 ? 1.75e11 : Math.round(x / p) * p;
    return r >= 1e12 ? fmt.num(+(r / 1e12).toFixed(1)) + "兆" : fmt.int(r / 1e8) + "億";
  };

  /** 上の式で、足りない分の合計が同じになる3つの組。n は重みの数、d は読ませる量 */
  const TRIO = [{ n: 7e10, d: 1.4e12 }, { n: 4e10, d: 2.9e12 }, { n: 2.5e10, d: 7.8e12 }];

  /* ------------------------------------------------ 確認テストの、小さな図 */

  /** 2本の損失の線。used は学習に使った文、unseen は見たことのない文 */
  const mini = (used, unseen) => h("div.l-scale-fig.l-scale-mini", s("svg.pen-svg", { viewBox: "0 0 90 74", "aria-hidden": "true" }, M.stroke(M.pen("mini").line(5, 2, 5, 71, 0.5) + M.pen("mini2").line(4, 70, 88, 70, 0.5), ""), s("path.used", { d: used }), s("path.unseen", { d: unseen })));
  /** モデルの候補。wide は豆の幅 */
  const rival = (wide, right, cost) => h("div.l-scale-fig.l-scale-mini", s("svg.pen-svg", { viewBox: "0 0 78 96", "aria-hidden": "true" }, beanAt(39, 24, wide / 16.2), s("text.mid", { x: 39, y: 66, "text-anchor": "middle" }, right), s("text", { x: 39, y: 87, "text-anchor": "middle" }, "計算量 " + cost)));

  M.lesson("scale", {
    keywords: ["パラメーター数", "スケーリング則", "過学習"],
    goals: ["モデルを大きくすると増えるものと、残る間違いを説明できる", "2つの損失を比べて、過学習（丸暗記）を見抜ける", "させる仕事と使う量から、足りる大きさを選べる"],
    steps: [
      /* ---------------------------------------------------------------- 1節 */
      {
        id: "size",
        title: "大きさだけを変えて、7つ育てる",
        figure: "大きさの違う7つの豆と、書いた話のつる",
        cards: [
          { kind: "see", say: "どれも本物の小さなモデル（豆LLM）です。[[parameter|重み（パラメーター）]]の数だけを変えました。" },
          { kind: "guess", key: "who", say: "この話を書いたのは、どのモデルでしょう。", options: ["小さいモデル", "中くらいのモデル", "大きいモデル"] },
          { kind: "touch", say: "豆を押して、名前が入れかわらない、いちばん小さいモデルを探してください。", goals: [{ id: "edge", t: "名前がそろう境目を見つける" }] },
          { kind: "see", say: "下の棒は、平均の[[loss|損失]]です。正解の言葉に付けた確率が低いほど、長くなります。" },
          { kind: "guess", key: "more", say: "この先の3つでは、棒はどうなるでしょう。", options: ["もっと短くなる", "ほとんど同じ", "また長くなる"] },
          { kind: "got", say: "この小さな村の話では、<mark>大きくすると急によくなり、やがて変わらなくなります</mark>。", sub: "先に文の形、次に名前がそろいます。世の中の文章なら、データも増やせば、損失は下がり続けます（[[scaling|スケーリング則]]）。", big: { as: "partly", t: "2020年の研究には、計算量などを1,000万倍以上に増やしても、損失が下がり続けた例があります。" }, work: "大きいモデルに替える前に、自分の仕事の例で、差が出るかを見比べます。" },
        ],
        more: { title: "「急にできる」ように見えるわけ", html: "名前がそろう割合は、24%から97%へ急に上がりました。ところが損失は、0.47から0.39へ少し下がっただけです。できたか、できないかだけで数えると、急に見えます。大きなモデルの「創発的能力」（2022年）にも、おもに採点のしかたで急に見えるという反論（2023年）があり、議論が続いています。なお、いちばん大きい2つのモデルの話は、前もって書かせたものです。" },
        async scene(ctx) {
          const recs = (await ctx.records()).scale.runs, tok = ctx.tok, st = ctx.state;
          st.turn ??= {}; // それぞれの豆に、いま何番目のくじの目で書かせているか (押していない豆は、ない)
          const svg = s("svg.pen-svg", { role: "img" }), below = s("svg.pen-svg", { role: "img" });
          const field = h("div.l-scale-fig", svg), hang = h("div.l-scale-fig", below), paper = h("p.l-scale-paper", { "aria-label": "モデルが書いた話", role: "group" });
          const el = F.scene("scale-size", paper, field, hang);
          const seeds = SIZE.map((z, i) => h("button.l-scale-seed", { type: "button", "aria-pressed": "false", onclick: () => sow(i) }, h("b", fmt.big(z.n))));
          field.append(...seeds);
          for (const z of SIZE) if (z.d) ctx.model(z.d).catch(() => {}); // 押したときに待たせないよう、先に読んでおく

          /* 書かせる */
          const told = new Map();
          const tale = async (i, k) => {
            const key = i + "/" + k;
            if (told.has(key)) return told.get(key);
            let text = TOLD[i - 5]?.[k];
            if (!text) {
              const model = await ctx.model(SIZE[i].d), out = [];
              for (const { id } of model.generate([tok.bos, ...tok.encode(START)], { max: 60, sampler: M.sampler({ temp: 0.7, rng: M.rng(DICE[k]) }), stop: tok.eos })) if (id !== tok.eos) out.push(id);
              text = START + tok.decode(out);
              if (text.length > 96) text = text.slice(0, 96);
              text = text.slice(0, text.lastIndexOf("。") + 1); // 文の途中で終わった所は、切っておく
            }
            told.set(key, text);
            return text;
          };

          /* 描く。g は地面の高さ、big は「並べて見せる」置き方の割合 (1なら並べる、0なら土の中) */
          const K = 56 / 16.2, KB = 168 / 16.2, ground = s("g"), beans = s("g"), vines = s("g"), thread = s("g"), marks = s("g"), group = s("g");
          // 予想の札の「小さい・中くらい・大きい」が、どの豆のことか
          put(group, [["小さい", 0, 1], ["中くらい", 2, 3], ["大きい", 4, 6]].map(([t, a, b], i) => { const x1 = COL[a] - 22, x2 = COL[b] + 22, P = M.pen("group" + i); return [M.stroke(P.line(x1, 78, x1, 83, 0.4) + P.line(x1, 83, x2, 83, 0.4) + P.line(x2, 83, x2, 78, 0.4), "thin"), s("text", { x: (x1 + x2) / 2, y: 101, "text-anchor": "middle" }, t)]; }));
          const BIG = [[28, 84], [85, 84], [144, 84], [211, 84], [299, 84], [68, 256], [252, 256]]; // 並べて見せるときの、中心の横と、底の縦
          let now = { g: 144, big: 0 }, pick = -1, run = 0;
          const put1 = (p) => {
            now = p;
            const H = mix(p.g + (ctx.at === 1 ? 108 : 76), 280, p.big);
            svg.setAttribute("viewBox", `0 0 ${W} ${H.toFixed(1)}`);
            put(beans, SIZE.map((z, i) => { const k = mix(K, KB, p.big) * rootOf(i), x = mix(COL[i], BIG[i][0], p.big), y = mix(p.g + 5 + 5.9 * k, BIG[i][1] - 5.7 * k, p.big); return beanAt(x, y, k, i === pick ? "pick" : ""); }));
            put(ground, p.big < 1 && [s("rect.soil", { x: 0, y: p.g, width: W, height: 76, opacity: 1 - p.big }), M.stroke(M.pen("ground").line(0, p.g, W, p.g), "")]);
            for (const g of [vines, thread, group]) g.setAttribute("transform", `translate(0 ${p.g.toFixed(1)})`);
            group.style.display = ctx.at === 1 && p.big === 0 ? "" : "none";
            put(marks, p.big === 1 && [SIZE.map((z, i) => s("text", { x: BIG[i][0], y: BIG[i][1] + 18, "text-anchor": "middle" }, cnt(z.n))), s("text.mid", { x: 10, y: 146 }, "広さ＝重みの数")]);
            seeds.forEach((b, i) => { b.hidden = p.big > 0; b.style.cssText = `left:${(((COL[i] - 23) / W) * 100).toFixed(2)}%;width:${((46 / W) * 100).toFixed(2)}%;top:${(((p.g + 1) / H) * 100).toFixed(2)}%;height:${((73 / H) * 100).toFixed(2)}%`; });
          };
          const move = (g, big, still) => { const me = ++run, a = now; return still || (a.g === g && a.big === big) ? put1({ g, big }) : glide(520, () => me === run && el.isConnected && !ctx.signal.aborted, (t) => put1({ g: mix(a.g, g, t), big: t === 1 ? big : mix(a.big, big, t) })); };
          put(svg, ground, vines, thread, beans, marks, group);

          /** つる。1本の話を、出てきた名前の玉にして、下から上へ並べる */
          const vine = (i, text, fresh) => {
            const list = parts(text).filter((x) => x.who).slice(0, 8), x = COL[i], P = M.pen("vine" + i), at = (k) => [x + (k % 2 ? 8 : -8), -14 - k * 12.3];
            const g = s("g", { class: fresh ? "draw" : null }, M.stroke(P.through([[x, 4], [x + 2, -8], ...list.map((_, k) => [x + (k % 2 ? 3 : -3), -16 - k * 12.3])]), "vine" + (fresh ? " go" : "")));
            list.forEach((n, k) => { const [lx, ly] = at(k); g.append(s("g", { class: "leaf " + n.who + (fresh ? " new" : ""), style: fresh ? { "animation-delay": 90 + k * 85 + "ms" } : null }, s("circle", { cx: lx, cy: ly, r: 9.6 }), s("text", { x: lx, y: ly + 5 }, n.t[0]))); });
            if (ctx.at > 1) g.append(s("text.val.shu", { x, y: -115, "text-anchor": "middle" }, fmt.pct(SIZE[i].ok, 0)));
            return g;
          };
          const rows = new Map();
          const grow = (i, text, fresh) => { if (!rows.size) put(vines, ctx.at > 1 && s("text.shu", { x: 2, y: -131 }, "名前がそろった割合"), s("g.leaf.odd", s("circle", { cx: 223, cy: -136, r: 7.5 })), s("text", { x: 234, y: -131 }, "入れかわった名前")); rows.get(i)?.remove(); const g = vine(i, text, fresh); rows.set(i, g); vines.append(g); };
          const clear = () => { rows.clear(); put(vines); put(thread); };
          const edge = () => put(thread, M.stroke(M.pen("edge").line(150, -128, 150, 0), "edge"));
          const label = () => svg.setAttribute("aria-label", "7つのモデルを、重みの数に比べた広さの豆で描いた図。" + [...rows.keys()].sort().map((i) => cnt(SIZE[i].n) + (ctx.at > 1 ? `は、名前がそろった話が${fmt.pct(SIZE[i].ok, 0)}` : "の豆から、話に出てきた名前のつるが、紙まで伸びている")).join("、"));

          /** 豆を押した。はじめは1本目の話、もう1度押すと次のくじの目の話。
              重みが届くのを待つあいだに別の豆が押されたら、つるだけを足し、話と文は、最後に押した豆に合わせる */
          let last = 0;
          const sow = async (i) => {
            if (ctx.at !== 2) return;
            const me = ++last, ok = ctx.alive(), k = (st.turn[i] = i === pick && st.turn[i] != null ? (st.turn[i] + 1) % DICE.length : st.turn[i] ?? 0);
            pick = st.pick = i; put1(now); press();
            const wait = setTimeout(() => { if (me === last && ok()) { put(paper, START, "…"); ctx.result(); } }, 250), text = await tale(i, k);
            clearTimeout(wait);
            if (!ok() || st.turn[i] !== k) return;
            grow(i, text, !M.calm()); label();
            const n = h("i", cnt(SIZE[i].n)), p = h("b", fmt.pct(SIZE[i].ok, 0)), met = rows.has(3);
            if (met) { edge(); ctx.done("edge"); }
            if (me !== last) return;
            paint(paper, text, true, true);
            if (i < 3) ctx.result(n, ["は、文の形も崩れます。", "は、太郎まで入れかわります。", "は、相手の名前が入れかわります。"][i], "名前がそろう話は", p, "だけです。", !met && (i < 2 ? "もっと大きいのは？" : "右隣は？"));
            else if (i === 3) ctx.result(n, "は、1,000本のうち", p, "で名前がそろいます。左隣との間が、境目です。");
            else ctx.result(n, "は、1,000本のうち", p, met ? "で名前がそろいます。8.3万個と、ほとんど同じです。" : "で名前がそろいます。もっと小さいのは？");
          };
          const press = () => seeds.forEach((b, i) => { b.setAttribute("aria-pressed", String(i === pick)); b.setAttribute("aria-label", `重み${cnt(SIZE[i].n)}のモデル。押すと、話を書きます`); });

          /* 損失の棒 */
          const bars = (upTo, fresh, line) => {
            const top = 4, U = line ? 48 : 62, tall = line ? 92 : 112, wide = 27; // まとめの図 (line) は、低く描く
            below.setAttribute("viewBox", `0 0 ${W} ${tall}`);
            below.setAttribute("aria-label", "損失：" + recs.slice(0, upTo).map((r) => `${cnt(r.params)}は${r.val.toFixed(2)}`).join("、") + (upTo < 7 ? "。残りは、まだ分からない" : ""));
            put(below, s("rect.soil", { x: 0, y: -12, width: W, height: tall + 12 }), recs.map((r, i) => {
              const x = COL[i], hh = r.val * U;
              if (i >= upTo) return s("g", s("rect.wait", { x: x - wide / 2, y: top, width: wide, height: 34 }), s("text", { x, y: top + 23, "text-anchor": "middle" }, "？"));
              const P = M.pen("loss" + i), g = s("g", { class: fresh > i ? null : "bar" }, ["part0", "part1"].map((c) => s("rect", { class: c, x: x - wide / 2, y: top, width: wide, height: hh })), s("path.part2", { d: P.rect(x - wide / 2, top, wide, hh, 0.6) }), s("text.val.shu", { x, y: top + hh + 16, "text-anchor": "middle" }, r.val.toFixed(2)));
              return g;
            }), line && [M.stroke(M.pen("floor").line(COL[2] + 20, top + recs[6].val * U, W, top + recs[6].val * U), "edge"), s("text.mid", { x: (COL[3] + COL[6]) / 2, y: top + recs[6].val * U + 40, "text-anchor": "middle" }, "ほぼ同じ")]);
          };

          const all = async (ok) => { for (let i = 0; i < 7; i++) { const text = await tale(i, st.turn[i] ?? 0); if (!ok()) return; if (!rows.has(i)) grow(i, text, false); await M.frame(); if (!ok()) return; } label(); };
          const tellWho = () => { const k = ctx.guess("who"), n = h("b", cnt(SIZE[2].n)); if (k === 1) ctx.result("予想どおり、中くらいの", n, "です。太郎はそのままで、相手の名前が入れかわります。"); else ctx.result(k ? "大きいモデルなら、名前もそろいます。" : "小さいモデルなら、太郎まで入れかわります。", "書いたのは", n, "です。"); };
          const tellMore = () => ctx.result(["短くなったのは、ほんの少しです。", "予想どおり、ほとんど同じです。", "長くはなりませんでした。"][ctx.guess("more")], "重みが", h("span.l-scale-one", "約10倍で、"), h("b", recs[3].val.toFixed(2)), "から", h("b", recs[6].val.toFixed(2)), "です。");
          /** 答え合わせ。話を書いた豆から、出てきた名前のつるを、紙まで伸ばす */
          const reveal = (fresh) => { grow(2, RIDDLE, fresh); put(thread, s("g", { class: fresh ? "draw" : null }, M.stroke(M.pen("link").line(COL[2] + 3, -114, COL[2] + 3, -156), "vine" + (fresh ? " go" : "")))); label(); };

          return {
            el,
            async to(i, { from } = {}) {
              const ok = ctx.alive(), guessed = ctx.guess("who") != null;
              paper.hidden = i !== 1 && i !== 2; hang.hidden = i < 3;
              paper.style.order = i === 2 ? 2 : 0;
              seeds.forEach((b) => (b.disabled = i !== 2));
              if (i !== 2) seeds.forEach((b) => { b.removeAttribute("aria-pressed"); b.removeAttribute("aria-label"); });
              clear();
              pick = i === 1 ? (guessed ? 2 : -1) : i === 2 ? st.pick ?? 2 : -1;
              const still = from == null || M.calm();
              move([0, guessed ? 144 : 34, 144, 144, 144, 8][i], i ? 0 : 1, still);
              if (i === 1) { paint(paper, RIDDLE, guessed); if (guessed) { reveal(); tellWho(); } }
              if (i === 2) {
                press(); paint(paper, st.pick == null ? RIDDLE : await tale(st.pick, st.turn[st.pick]));
                if (!ok()) return;
                if (!rows.has(2)) grow(2, st.turn[2] == null ? RIDDLE : await tale(2, st.turn[2]), false);
                for (const k of Object.keys(st.turn).map(Number)) { const text = await tale(k, st.turn[k]); if (!ok()) return; grow(k, text, false); }
                if (st.turn[3] != null) edge();
              }
              if (i === 3) bars(4, from === 2 ? 4 : 0);
              if (i === 4) { const k = ctx.guess("more") != null; bars(k ? 7 : 4); if (k) tellMore(); }
              if (i === 5) bars(7, 0, true);
              label();
              if (i === 3 || i === 4) all(ok);
            },
            async pick(key) {
              const ok = ctx.alive();
              if (key === "who") { pick = 2; await move(144, 0); if (!ok()) return; reveal(!M.calm()); paint(paper, RIDDLE, true, true); tellWho(); }
              else { for (const n of [5, 6, 7]) { bars(n); await M.sleep(M.calm() ? 0 : 220); if (!ok()) return; } tellMore(); }
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 2節 */
      {
        id: "left",
        title: "大きくしても、残る間違い",
        figure: "話の言葉の上に、外した大きさを積んだ山",
        cards: [
          { kind: "see", say: "山の高さは、その言葉での[[loss|損失]]です。いちばん小さいモデルで測りました。" },
          { kind: "guess", key: "melt", say: "同じ話を、もっと大きいモデルに当てさせます。山はどうなるでしょう。", options: ["消える", "一部残る", "全部低くなる"] },
          { kind: "touch", say: "山の残った言葉と、山の消えた言葉を押して、違いを見比べてください。", goals: [{ id: "free", t: "残った言葉を変える" }, { id: "tied", t: "消えたわけを見る" }] },
          { kind: "got", say: "<mark>どの言葉でもよい所は、大きくしても当てられません</mark>。", sub: "前を読めば決まる所は、大きくすると当てられます。", big: { as: "same", t: "損失を表す式にも、いくら大きくしても残る分が入っています。" }, work: "相手・日付・条件のように、どれもありうることは、プロンプトに書いて渡します。" },
        ],
        more: { title: "残る分は、どれくらいか", html: "この話は、くじを引きながら作った練習用の文章です。くじの割合が分かっているので、だれにも当てられない分（灰色の山）を計算できます。それとほとんど同じ高さになった赤い山は、消して見せています。学習データ全体では1トークンあたり約0.38で、重み86万個のモデルの損失0.38と、ほとんど同じでした。現実の文章では計算できないので、たくさんのモデルを育てた結果から見積もります。[[ch:train]]の塔の1段は、この章の損失0.69にあたります。" },
        async scene(ctx) {
          const tok = ctx.tok, st = ctx.state, U = 9.2; // U は、損失1あたりの高さ
          st.v ??= { time: 0, who: 1, place: 0, thing: 1, lead: 0, whom: 3 };
          st.z ??= 4;
          const zero = { time: 0, who: 1, place: 0, thing: 1, lead: 0, whom: 3 };
          const face = (v) => ({ time: TIME[v.time][0], who: M.data.world.names[v.who], place: PLACE[v.place].name, thing: PLACE[v.place].things[v.thing][0], verb: PLACE[v.place].things[v.thing][1], lead: LEAD[v.lead][0], whom: M.data.world.animals[v.whom] });
          /** 話の5行。[言葉, 書き手が選んだ所 (slot), 前のどの言葉で決まるか (from), くじの割合] */
          const lines = (v) => {
            const f = face(v), P = PLACE[v.place], T = P.things[v.thing];
            return [
              [[f.time, "time", , 0.8535 * TIME[v.time][1] / 14], ["、"], [f.who, "who", , 0.9 / 16], ["は"], [f.place, "place", , P.p / 30], ["へ"], ["行きました", , , 0.7], ["。"]],
              [[f.place, , "place", 0.65], ["で"], [f.who, , "who"], ["は"], [f.thing, "thing", , T[2]], ["を"], [f.verb, , v.place === 3 ? "place" : "thing"], ["。"]], // 市場では、どの物も「買いました」
              [[f.lead, "lead", , 0.76 * LEAD[v.lead][1] / 10], ["、"], [f.who, , "who"], ["は"], [f.whom, "whom", , 0.5 / 6], ["に"], ["会いました"], ["。"]],
              [[f.whom, , "whom", 0.58], ["は"], ["おなか", , , 0.3 / 0.58], ["が"], ["すいていました"], ["。"]],
              [[f.who, , "who", 0.7], ["は"], [f.whom, , "whom"], ["に"], [f.thing, , "thing"], ["を"], ["あげました"], ["。"]],
            ];
          };
          /** z 番目のモデルが、この話の言葉を1つずつ当てたときの損失。言葉ごとの並び */
          const memo = new Map();
          const read = async (z, v) => {
            const key = z + JSON.stringify(v);
            if (memo.has(key)) return memo.get(key);
            const model = await ctx.model(SIZE[z].d), words = lines(v).flat().map((w) => w[0]), ids = [tok.bos, ...tok.encode(words.join(""))], all = model.run(ids, { all: true }).all, L = words.map(() => 0);
            for (let i = 1, at = 0, w = 0, end = words[0].length; i < ids.length; i++) {
              while (at >= end) end += words[++w].length;
              L[w] -= M.logSoftmaxAt(all[i - 1], ids[i]);
              at += tok.vocab[ids[i]].length;
            }
            memo.set(key, L);
            return L;
          };

          const text = h("div.l-scale-text", { role: "group", "aria-label": "話の言葉と、その上の山" }), web = s("svg.l-scale-web", { "aria-hidden": "true" });
          const who = SIZE.slice(0, 5).map((m, z) => { // 話の下の列。いま、どのモデルに当てさせているか
            const k = (42 / 16.2) * Math.sqrt(m.n / SIZE[4].n);
            return h("button.l-scale-who", { type: "button", "aria-pressed": "false", "aria-label": `重み${cnt(m.n)}のモデルに当てさせる`, onclick: () => swap(z) }, s("svg.pen-svg", { viewBox: "0 0 50 31", "aria-hidden": "true" }, beanAt(25, 31 - 5.7 * k, k)), h("b", fmt.big(m.n)));
          });
          const side = h("div.l-scale-whos.l-scale-fig", { role: "group", "aria-label": "当てるモデル" }, h("span", { "aria-hidden": "true" }, "当てる", h("br"), "モデル"), who);

          let cells = [], rocks = false, run = 0;
          const hill = () => { const P = 24, x = (k) => (k / P) * 100, y = (k) => 100 - 98 * Math.sin((Math.PI * k) / P) ** 1.6; return Array.from({ length: P + 1 }, (_, k) => [x(k).toFixed(1), y(k).toFixed(1)]); };
          const HILL = hill(), ROCK = [[3, 100], [17, 58], [28, 47], [40, 12], [52, 2], [66, 27], [79, 40], [97, 100]];
          const shape = (cls, pts) => h("span", { class: "l-scale-hill " + cls }, h("i", { style: { "clip-path": `polygon(${pts.map((p) => p[0] + "% " + p[1] + "%").join(",")})` } }), s("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" }, s("polyline", { points: pts.map((p) => p.join(",")).join(" ") })));
          const key = h("p.l-scale-key", h("span", shape("rock", ROCK)), "だれにも当てられない分"), el = F.scene("scale-left", h("div.l-scale-lines", text, key, side, web)); // 灰色の山の見本は、灰色の山といっしょに出る
          /** 言葉を並べる。live: 押せる。fresh: いま変わった言葉の並び。only: 何行だけ出すか */
          const lay = (v, { live = false, fresh = [], only = 5 } = {}) => {
            const keep = text.contains(document.activeElement) ? document.activeElement.dataset.w : null;
            cells = [];
            put(text, lines(v).slice(0, only).map((row, r) => h("div.l-scale-row", row.map(([t, slot, from, p = 1], c) => {
              const can = live && (slot || from), rock = p < 1 ? shape("rock", ROCK) : null, red = shape("red", HILL), floor = -Math.log(p);
              if (rock) rock.style.height = (floor * U).toFixed(1) + "px";
              const w = h(can ? "button.l-scale-w" : "span.l-scale-w", { type: can ? "button" : null, class: [slot ? "free" : from && "tied", can && "live", fresh.includes(slot || from) && "new"].filter(Boolean).join(" ") || null, "data-w": r + "-" + c, "data-slot": slot || null, "data-from": from || null, "aria-label": can ? (slot ? `${t}。押すと、別の言葉に変わります` : `${t}。押すと、何で決まるかを示します`) : null, onclick: can ? () => (slot ? change(slot) : why(from, w)) : null }, h("span.l-scale-peak", rock, red), h("b", t));
              cells.push({ w, red, rock, floor });
              return w;
            }))));
            text.classList.toggle("rocky", rocks);
            if (keep) text.querySelector(`[data-w="${keep}"]`)?.focus({ preventScroll: true });
          };
          const mark = (z) => who.forEach((b, k) => { b.setAttribute("aria-pressed", String(k === z)); b.querySelector("g").setAttribute("class", k === z ? "pick" : ""); });
          /** 山の高さを、z 番目のモデルの損失に合わせる。岩とほとんど同じ高さになったら、朱の山は消える */
          const melt = async (z, v) => {
            const me = ++run, L = await read(z, v);
            if (me !== run || ctx.signal.aborted) return null;
            cells.forEach((c, i) => (c.red.style.height = (rocks && L[i] - c.floor < 0.17 ? 0 : L[i] * U).toFixed(1) + "px")); // 岩を見せたあとは、岩と同じ高さになった朱の山を消す
            mark(z);
            text.setAttribute("aria-label", `話の言葉と、その上の山。${cnt(SIZE[z].n)}のモデルの、1トークンあたりの損失は${(L.reduce((a, b) => a + b, 0) / tok.encode(lines(v).flat().map((w) => w[0]).join("")).length).toFixed(2)}`);
            return L;
          };
          /** 当てているモデルを替えた。前で決まる言葉に、朱の山がいくつ残っているかを数える */
          const swap = async (z) => {
            if (ctx.at !== 2) return;
            const ok = ctx.alive(); st.z = z; mark(z); put(web); text.querySelectorAll(".aim").forEach((e) => e.classList.remove("aim"));
            if (!(await melt(z, st.v)) || !ok()) return;
            const red = cells.filter((c) => parseFloat(c.red.style.height) > 0), tied = cells.filter((c) => c.w.classList.contains("tied")), n = tied.filter((c) => red.includes(c)).length, m = h("i", cnt(SIZE[z].n));
            if (n === tied.length) ctx.result(m, `では、前で決まる${n}か所の`, h("b", "全部に"), "、赤い山があります。");
            else if (n) ctx.result(m, `では、前で決まる${tied.length}か所のうち、`, h("b", n + "か所"), "に赤い山があります。");
            else ctx.result(m, `では、前で決まる${tied.length}か所の山が、`, h("b", "全部消えます"), red.length ? "。" : "。残るのは灰色の山だけです。");
          };
          const next = (k, n) => (k + 1) % n;
          /** 書き手が選んだ所を、別の言葉に変える。前で決まる言葉も、いっしょに変わる */
          const change = async (slot) => {
            if (ctx.at !== 2) return;
            const ok = ctx.alive(), v = { ...st.v }, was = face(v)[slot];
            if (slot === "time") v.time = next(v.time, TIME.length);
            if (slot === "who") v.who = next(v.who, 16);
            if (slot === "place") { v.place = next(v.place, PLACE.length); v.thing = 0; }
            if (slot === "thing") v.thing = next(v.thing, PLACE[v.place].things.length);
            if (slot === "lead") v.lead = next(v.lead, LEAD.length);
            if (slot === "whom") v.whom = next(v.whom, 6);
            st.v = v; put(web);
            const heights = cells.map((c) => c.red.style.height);
            lay(v, { live: true, fresh: slot === "place" ? ["place", "thing"] : [slot] });
            cells.forEach((c, i) => (c.red.style.height = heights[i]));
            await M.frame();
            if (!ok()) return;
            melt(st.z, v); ctx.done("free");
            ctx.result(h("i", `「${was}」`), "でも", h("i", `「${face(v)[slot]}」`), "でも、話は成り立ちます。だから、当てようがありません。");
          };
          /** 選んだ言葉から、それで決まる言葉へ、線を引く */
          const tie = (from, w, add) => {
            const a = text.querySelector(`[data-slot="${from}"] b`), b = w.querySelector("b"), box = web.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), f = (x) => x.toFixed(1);
            const x1 = A.left + A.width / 2 - box.left, y1 = A.bottom - box.top, x2 = B.left + B.width / 2 - box.left, y2 = B.top - box.top, row = B.top < A.bottom; // 同じ行なら、下を回る弧
            web.setAttribute("viewBox", `0 0 ${f(box.width)} ${f(box.height)}`);
            const d = row ? `M${f(x1)} ${f(y1)}Q${f((x1 + x2) / 2)} ${f(y1 + 24)} ${f(x2)} ${f(B.bottom - box.top + 2)}` : `M${f(x1)} ${f(y1)}C${f(x1)} ${f(y1 + 20)} ${f(x2)} ${f(y2 - 24)} ${f(x2)} ${f(y2 - 2)}`;
            const g = s("g", s("path", { d }), s("circle", { cx: f(x1), cy: f(y1), r: 4 }));
            if (add) web.append(g); else put(web, g);
            return a;
          };
          /** 山の消えた言葉を押した。前のどの言葉で決まるかを、線で結ぶ */
          const why = (from, w) => {
            if (ctx.at !== 2) return;
            const a = h("i", `「${tie(from, w).textContent}」`), b = w.querySelector("b"), red = parseFloat(cells.find((c) => c.w === w).red.style.height) > 0;
            text.querySelectorAll(".aim").forEach((e) => e.classList.remove("aim")); w.classList.add("aim");
            if (red) return ctx.result("前の", a, "で決まりますが、", h("i", cnt(SIZE[st.z].n)), st.z < 4 ? "は、まだ外します。もっと大きいのは？" : "でも、少し外します。ほかの言葉は？");
            ctx.done("tied");
            ctx.result("この", h("i", `「${b.textContent}」`), "は、前に書いた", a, "で決まります。だから当てられます。");
          };

          for (const z of SIZE) if (z.d) ctx.model(z.d).catch(() => {});
          const tell = () => ctx.result(["全部は消えません。", "予想どおりです。", "消える山と、残る山に分かれました。"][ctx.guess("melt")], h("b", "6か所"), "に山が残り、ほかは、ほぼ平らです。");
          return {
            el,
            async to(i, { from } = {}) {
              const ok = ctx.alive(), told = ctx.guess("melt") != null;
              run++; put(web);
              side.hidden = i === 3; who.forEach((b) => (b.disabled = i !== 2));
              rocks = i > 1 || (i === 1 && told);
              const v = i === 2 || i === 3 ? st.v : zero, z = i === 0 || (i === 1 && !told) ? 0 : i === 2 ? st.z : 4;
              const heights = cells.map((c) => c.red.style.height);
              lay(v, { live: i === 2, only: i === 3 ? 2 : 5 });
              if (from != null) cells.forEach((c, k) => (c.red.style.height = heights[k] || 0));
              await read(z, v); await M.frame();
              if (!ok()) return;
              await melt(z, v);
              if (!ok()) return;
              if (i === 1 && told) tell();
              if (i === 3) for (const slot of ["who", "place"]) tie(slot, text.querySelector(`[data-from="${slot}"]`), true);
            },
            async pick() {
              const ok = ctx.alive();
              for (let z = 1; z < 5; z++) {
                if (z === 4) { rocks = true; text.classList.add("rocky"); }
                await melt(z, zero);
                if (!ok()) return;
                await M.sleep(M.calm() ? 0 : 340);
                if (!ok()) return;
              }
              tell();
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 3節 */
      {
        id: "facts",
        title: "まれな事実も、覚えられるか",
        figure: "豆の下に伸びた根と、4つの土の段",
        cards: [
          { kind: "see", say: "村人の仕事や家を聞く、[[no:train]]と同じ問題です。答えられた数だけ、根に粒が付きます。" },
          { kind: "touch", say: "土を掘ってください。深い段ほど、文章に少ししか出てこない人のことです。", goals: [{ id: "two", t: "根が2つだけ届く段" }, { id: "none", t: "根が1つも届かない段" }] },
          { kind: "guess", key: "how", say: "10回出てきた4人のことを、もっと答えさせるには、どちらがよいでしょう。", options: ["重みを約2倍に", "3倍読ませる"] },
          { kind: "got", say: "まれな事実を覚えるには、<mark>大きさだけでなく、くり返し読む回数</mark>も要ります。", sub: "お話なら8.3万個で足りましたが、まれな人のことは、86万個でも足りません。", big: { as: "partly", t: "大きなモデルでも、学習データに少ししか出てこない知識ほど、間違えやすくなります。" }, work: "社内の人や決まりのことは、大きいモデルに替えるより、資料を渡して聞きます。" },
        ],
        more: { title: "まぐれかどうかの分け方", html: "答えの候補は、仕事も家も8つずつです。でたらめに答えても、16問のうち2問くらいは当たります。そこで、4問までをまぐれ（○）とし、5問からを「根が届いた」としました。どの大きさも1回ずつしか育てていないので、100回の段の18万個のように、でこぼこする所もあります。" },
        scene(ctx) {
          const st = ctx.state, TIMES = ["1,000回", "100回", "10回", "0回"], WHO = ["出てきた4人", "出てきた4人", "出てきた4人", "出てこない4人"];
          st.dug ??= 1; // 何段目まで掘ったか
          const svg = s("svg.pen-svg", { role: "img" }), soil = s("g"), roots = s("g"), beans = s("g"), note = s("g");
          put(svg, soil, note, roots, beans);
          const bands = TIMES.map((t, r) => h("button.l-scale-band", { type: "button", onclick: () => dig(r) }, h("b", "掘る")));
          const el = F.scene("scale-facts", h("div.l-scale-fig", svg, bands));

          /** 段の置き方。G は地面の高さ、h は段ごとの高さ、gap は粒の行の間、r は粒の半径、wide は横の広がり */
          const plan = (G, h, gap, rad, wide) => { const top = []; let y = G; for (const v of h) { top.push(y); y += v; } return { G, h, gap, rad, wide, top, H: y + 1 }; };
          const FLAT = plan(62, [66, 66, 66, 66], [11.6, 11.6, 11.6, 11.6], [4.2, 4.2, 4.2, 4.2], [1.04, 1.04, 1.04, 1.04]);
          const LOOK = plan(76, [42, 42, 130, 44], [7.4, 7.4, 25, 7.4], [2.9, 2.9, 6, 3.7], [0.86, 0.86, 1.3, 0.86]), SMALL = plan(74, [22, 22, 58, 26], [4.6, 4.6, 12.4, 5], [2.1, 2.1, 4.9, 3.7], [0.7, 0.7, 1.3, 0.8]); // SMALL は、まとめの図

          /** 1つの豆の、根と粒。hits は段ごとの正解の数、dug は見せる段の数、fresh から下の段は、いま伸びたように動かす */
          const root = (L, x, hits, dug, fresh = 9) => {
            const P = M.pen("root" + x), g = s("g"), deep = Math.min(dug, hits.findIndex((n) => n < REACH)), balls = [], sway = (r) => (r % 2 ? 1.8 : -1.8);
            for (let r = 0; r < deep; r++) {
              const rows = Math.ceil(hits[r] / 4), y0 = L.top[r] + (L.h[r] - 3 * L.gap[r]) / 2 + 1, last = r === deep - 1, now = r >= fresh, late = (q) => (now ? { "animation-delay": 170 + q * 95 + "ms" } : null);
              g.append(s("g", { class: now ? "draw" : null }, M.stroke(P.through([[x + (r ? sway(r - 1) : 0), r ? L.top[r] : L.G - 3], [x - sway(r) * 0.6, y0], [x + (last ? 0 : sway(r)), last ? y0 + (rows - 1) * L.gap[r] : L.top[r] + L.h[r]]]), "root" + (now ? " go" : ""))));
              for (let k = 0; k < hits[r]; k++) {
                const q = k >> 2, far = k % 4 > 1, side = k % 2 ? 1 : -1, w = L.wide[r], y = y0 + q * L.gap[r] + P.j(1.1), dx = side * (far ? 15.2 : 6.1) * w + P.j(0.8);
                if (!far) g.append(s("path.twig", { d: `M${x} ${(y - L.gap[r] * 0.3).toFixed(1)}Q${(x + dx).toFixed(1)} ${(y - 2).toFixed(1)} ${(x + side * (k + 2 < hits[r] ? 15.2 : 6.1) * w).toFixed(1)} ${(y + 1).toFixed(1)}`, class: now ? "new" : null, style: late(q) }));
                balls.push(s("circle.nod", { cx: (x + dx).toFixed(1), cy: (y + (far ? 1.4 : 0)).toFixed(1), r: (L.rad[r] + P.j(0.35)).toFixed(1), class: now ? "new" : null, style: late(q) }));
              }
            }
            hits.slice(0, dug).forEach((n, r) => { if (n < REACH) for (let k = 0; k < n; k++) balls.push(s("circle.stone", { cx: x + (k - (n - 1) / 2) * 9.6, cy: L.top[r] + L.h[r] - 7 - (k % 2), r: 3.7 })); });
            g.append(...balls);
            return g;
          };
          /** 土の段。掘っていない段は、土で埋まっている */
          const layers = (L, dug, focus) => put(soil, TIMES.map((t, r) => {
            const P = M.pen("soil" + r), y = L.top[r], hh = L.h[r], bits = [];
            if (r >= dug) for (let k = 0; k < 34; k++) { const x = 6 + ((k * 61.8) % (W - 14)), v = y + 7 + ((k * 23.7) % (hh - 12)); bits.push(P.line(x, v, x + 5 + (k % 3) * 2, v - 2 + (k % 4))); }
            return [s("rect", { class: r < dug ? "soil dug" : "soil", x: 0, y, width: W, height: hh }), bits.length > 0 && M.stroke(bits.join(""), "thin soft"), M.stroke(M.pen("layer" + r).line(0, y, W, y), r ? "thin" : "")];
          }), focus != null && s("path.focus", { d: M.pen("focus").rect(2, L.top[focus] + 1.5, W - 4, L.h[focus] - 2, 1) }));
          const heads = (L, one) => put(note, TIMES.map((t, r) => [s("text.halo", { x: 7, y: L.top[r] + (one ? L.h[r] / 2 - (r === 2 ? 5 : -5) : 19), class: "halo" + (one && r === 2 ? " mid" : "") }, t), (!one || r === 2) && s("text.halo", { x: 7, y: L.top[r] + (one ? L.h[r] / 2 + 15 : 36) }, WHO[r])]));
          const size = (L, more = 0) => { const H = L.H + more; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); bands.forEach((b, r) => (b.style.cssText = `top:${((L.top[r] / H) * 100).toFixed(2)}%;height:${((L.h[r] / H) * 100).toFixed(2)}%`)); }; // more は、土の下に見本を置く高さ
          const reach = (r) => EXAM.filter((e) => e[r] >= REACH).length;

          /** 7つの豆。dug は掘った段の数、fresh は、いま掘った段 (0から) */
          const seven = (dug, fresh) => {
            const L = FLAT, K = 56 / 16.2;
            size(L, 24); layers(L, dug); heads(L);
            put(beans, SIZE.map((z, i) => [beanAt(COL[i], L.G + 2 - 5.7 * K * rootOf(i), K * rootOf(i)), s("text", { x: COL[i], y: 15, "text-anchor": "middle" }, fmt.big(z.n))]));
            put(roots, SIZE.map((z, i) => root(L, COL[i], EXAM[i], dug, fresh)));
            note.append(s("circle.stone", { cx: 12, cy: L.H + 13, r: 3.7 }), s("text", { x: 22, y: L.H + 18 }, "まぐれで当たった数"));
            svg.setAttribute("aria-label", "土の段ごとに、根が届いたモデルの数。" + TIMES.slice(0, dug).map((t, r) => `${t}${WHO[r]}: ${reach(r)}つ`).join("、"));
          };
          /** 3つの豆。元の39万個と、重みを足したもの、長く読ませたもの。10回の段を大きく見せる */
          const three = (open, fresh, L = LOOK) => {
            const K = 43 / 16.2, X = [124, 205, 286], R = [EXAM[5], EXAM[6], LONG], T = ["元のまま", "重み約2倍", "3倍読む"], N = [5, 6, 5];
            size(L); layers(L, 4, 2); heads(L, true);
            put(beans, X.map((x, i) => [beanAt(x, L.G + 2 - 5.7 * K * rootOf(N[i]), K * rootOf(N[i])), s("text", { x, y: 14, "text-anchor": "middle" }, T[i]), s("text.mid", { x, y: 32, "text-anchor": "middle" }, cnt(SIZE[N[i]].n))]));
            put(roots, X.map((x, i) => root(L, x, R[i], i && !open ? 2 : 4, i && fresh ? 2 : 9)), X.map((x, i) => (i && !open ? s("text.ask", { x, y: L.top[2] + L.h[2] / 2 + 7, "text-anchor": "middle" }, "？") : s("text.val.shu.halo", { x: x + 29, y: L.top[2] + L.h[2] / 2 + 5 }, R[i][2] + "問"))));
            svg.setAttribute("aria-label", "10回出てきた4人の段で、答えられた数。" + X.map((x, i) => `${T[i]}（${cnt(SIZE[N[i]].n)}）は${i && !open ? "まだ分からない" : R[i][2] + "問"}`).join("、"));
          };

          const dig = (r) => {
            if (ctx.at !== 1) return;
            if (r === st.dug) { st.dug++; seven(st.dug, r); }
            press();
            if (st.dug >= 3) ctx.done("two");
            if (st.dug >= 4) ctx.done("none");
            tell(r);
          };
          const tell = (r) => ctx.result([
            [h("i", "1,000回"), "の段には、", h("b", "4.3万個"), "からの5つが届きます。"],
            [h("i", "100回"), "の段に届くのは、", h("b", "8.3万個"), "からの4つです。"],
            [h("i", "10回"), "の段に届くのは、", h("b", "2つだけ"), "です。正解も、16問中", h("b", "6問"), "までです。"],
            [h("i", "0回"), "の段には、", h("b", "どれも届きません"), "。大きくしても、まぐれでしか当たりません。"],
          ][r]);
          const press = () => bands.forEach((b, r) => {
            b.disabled = ctx.at !== 1 || r > st.dug;
            b.classList.toggle("next", ctx.at === 1 && r === st.dug);
            b.setAttribute("aria-label", `${TIMES[r]}${WHO[r]}の段。${r < st.dug ? `${reach(r)}つのモデルに根が届いた` : "まだ掘っていない"}`);
          });
          const tellHow = () => ctx.result(...(ctx.guess("how") ? ["予想どおり、3倍読ませると", h("b", "15問"), "です。重みを足しても", h("b", "5問"), "でした。"] : ["重みを足しただけでは、", h("b", "5問"), "で増えません。3倍読ませると、", h("b", "15問"), "でした。"]));
          return {
            el,
            to(i) {
              bands.forEach((b) => (b.hidden = i > 1));
              press();
              if (i < 2) seven(i ? st.dug : 1);
              else three(i === 3 || ctx.guess("how") != null, false, i === 3 ? SMALL : LOOK);
              if (i === 2 && ctx.guess("how") != null) tellHow();
            },
            pick() { three(true, true); tellHow(); },
          };
        },
      },
      /* ---------------------------------------------------------------- 4節 */
      {
        id: "data",
        title: "データを減らすと、丸暗記する",
        figure: "2本の損失の線と、そのすきま",
        cards: [
          { kind: "see", say: "70,353編の話で育てました。使った文も、見たことのない文も、同じくらい当てられます。" },
          { kind: "guess", key: "open", say: "文章を703編に減らし、同じ量になるまで、くり返し読ませます。赤い線は？", options: ["下がる", "途中から上がる", "横ばい"] },
          { kind: "touch", say: "見たことのない文を、いちばんよく当てる所で、学習を止めてください。", goals: [{ id: "stop", t: "やめどきに合わせる" }] },
          { kind: "touch", say: "紙の山を押して、すきまが開かない、いちばん少ない量を探してください。", goals: [{ id: "close", t: "すきまの開かない量" }] },
          { kind: "guess", key: "copy", say: "703編のモデルに、200本書かせました。学習データと丸ごと同じ話は？", options: ["少しだけ", "半分くらい", "ほぼ全部"] },
          { kind: "got", say: "少ない文章を読ませすぎると、<mark>丸暗記して、見たことのない文に弱くなります</mark>。", sub: "これが[[overfit|過学習（丸暗記）]]です。使った文だけを見ていると、気づけません。", big: { as: "partly", t: "学習した文が、そのまま出てくることがあります。[[ch:care]]で扱います。" }, work: "AIの成績は、調整や見本に使っていない例で確かめます。" },
        ],
        more: { title: "同じ量を、くり返して読む", html: "どの山でも、読ませた量は同じです。703編では1編を約440回、70,353編では約4回ずつ読みました。丸写しの本数は、200本ずつ24回書かせた平均です。話の種類が限られているので、新しく作った話でも、70,353編のどれかと、200本に5本くらいは偶然そろいます。70,353編の5本は、その数と変わりません。大きなモデルでは、同じ文章の重なりが、丸写しを増やします。2021年の研究（重み15億個のモデル）では、重なりを除くと、何も渡さずに書かせたときの丸写しが、約10分の1に減りました。" },
        async scene(ctx) {
          const runs = (await ctx.records()).data.runs, st = ctx.state, TURN = [440, 150, 44, 4];
          st.run ??= 0; st.stop ??= 2000; st.seen ??= {};
          let B = 236; // 図の底の高さ。まとめの図だけ、低くする
          const L = 32, R = 300, T = 14, TOP = 1.32, X = (n) => L + (n / 2000) * (R - L), Y = (v) => B - (Math.min(v, TOP) / TOP) * (B - T);
          const at = (list, n) => { const i = Math.min(list.length - 2, Math.floor(n / 100)), [a, x] = list[i], [b, y] = list[i + 1]; return x + ((y - x) * (n - a)) / (b - a); };
          const from = (list) => { let n = 100; while (at(list, n) > TOP) n += 5; return n; }; // 線が、図の上の端から入ってくる所

          const svg = s("svg.pen-svg", { role: "img" }), chart = h("div.l-scale-fig", svg);
          const knob = ui.slider({ label: "学習を止める所", min: 100, max: 2000, step: 100, value: st.stop, show: (v) => fmt.int(v) + "回", onInput: (v) => { st.stop = v; halt(); } });
          const piles = h("div.l-scale-piles", { role: "group", "aria-label": "学習に使う文章の量" }, runs.map((r, i) => {
            const hh = Math.max(1, (r.docs / runs[3].docs) * 30), P = M.pen("pile" + i), leaf = []; // 紙の山の高さは、編の数に比例させる
            for (let y = 34 - 3; y > 34 - hh + 1; y -= 3) leaf.push(P.line(11, y, 59, y, 0.4));
            return h("button.l-scale-pile", { type: "button", "aria-pressed": "false", "aria-label": fmt.int(r.docs) + "編で育てたときの線を見る", onclick: () => choose(i) }, s("svg.pen-svg", { viewBox: "0 0 70 36", "aria-hidden": "true" }, s("rect", { x: 11, y: 34 - hh, width: 48, height: hh }), M.stroke(leaf.join(""), "thin soft"), M.stroke(hh > 2 ? P.rect(11, 34 - hh, 48, hh, 0.4) : P.line(11, 34, 59, 34, 0.3), "")), h("b", fmt.int(r.docs) + "編"));
          }));

          /* 書いた話と、学習の文章を並べる */
          // 4つの量で育て直したモデルに、「ある日、」に続けて200本ずつ、くじを変えて24回書かせ (温度0.7)、学習の文章のどれかと丸ごと同じだった数の平均。
          // 24回の幅は、703編から順に 195〜200、26〜47、0〜3、2〜8。SAME は、703編のモデルが書いた話の1つ
          const SAME = "ある日、次郎は町へ行きました。町で次郎は古い本を買いました。急に雨がふってきました。次郎は木の下で休みました。やがて雨がやみました。", COPY = [198, 37, 1, 5];
          const bar = COPY.map(() => h("i")), num = COPY.map(() => h("b"));
          const twins = h("div.l-scale-twins", h("div.l-scale-sheets", ["モデルが書いた話", "学習データの150編目"].map((t) => h("figure", h("figcaption", t), h("p", h("span", SAME))))),
            h("div.l-scale-bars", { role: "img" }, h("p", "丸写しの数（200本中）"), runs.map((r, i) => h("div", h("span", fmt.int(r.docs) + "編"), h("em", bar[i]), num[i]))));
          const el = F.scene("scale-data", chart, knob.el, piles, twins);

          let now = null, run = 0;
          /** 線を描く。i は山の番号、v と t は、朱の線 (見たことのない文) と鉛筆の線 (使った文) を、何回目まで描くか */
          const draw = (i, v, t, more = {}) => {
            now = { i, v, t };
            const r = runs[i], P = M.pen("mouth" + i), line = (list, end) => { const a = from(list), pts = [[X(a), Y(at(list, a))]]; for (const [n, y] of list) if (n > a && n < end) pts.push([X(n), Y(y)]); pts.push([X(end), Y(at(list, end))]); return pts.length > 1 ? "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") : ""; };
            const gap = [];
            for (let n = from(r.val) + 20; n < Math.min(v, t); n += 30) { const a = at(r.val, n), b = at(r.train, n); if (a - b > 0.02) gap.push(`M${(X(n) + 2).toFixed(1)} ${(Y(a) + 1.5).toFixed(1)}L${(X(n) - 2).toFixed(1)} ${(Y(b) - 1.5).toFixed(1)}`); }
            svg.setAttribute("viewBox", `0 0 ${W} ${B + 23}`);
            const a = at(r.val, v), b = at(r.train, t), near = Math.abs(v - t) < 300 && Y(b) - Y(a) < 17, mid = (Y(a) + Y(b)) / 2;
            put(svg, [0.5, 1].map((y) => [M.stroke(P.line(L, Y(y), R, Y(y), 0.3), "thin grid"), s("text", { x: L - 5, y: Y(y) + 5, "text-anchor": "end" }, y.toFixed(1))]), s("text", { x: 2, y: 13 }, "損失"), s("text", { x: L - 5, y: B + 5, "text-anchor": "end" }, "0"),
              M.stroke(P.line(L, B, R + 6, B, 0.4), ""), [["学習0回", 0, "start"], ["1,000回", 1000, "middle"], ["2,000回", 2000, "middle"]].map(([x, n, an]) => s("text", { x: X(n), y: B + 18, "text-anchor": an }, x)),
              s("path.gap", { d: gap.join("") }), s("path.used", { d: line(r.train, t) }), s("path.unseen", { d: line(r.val, v) }),
              v > 1990 && s("text.shu.halo", { x: R - 9, y: Y(Math.max(at(r.val, 2000), at(r.val, 1500))) - 9, "text-anchor": "end" }, "見たことのない文"), t > 1990 && s("text.halo", { x: R - 9, y: Y(b) + (B < 160 ? -6 : 14), "text-anchor": "end" }, "学習に使った文"),
              v > 100 && s("text.val.shu", { x: X(v) + 7, y: (near ? mid - 4 : Y(a) + 5) }, a.toFixed(2)), t > 100 && s("text.val", { x: X(t) + 7, y: (near ? mid + 13 : Y(b) + 5) }, b.toFixed(2)),
              s("text.mid", { x: 112, y: 14 }, `${fmt.int(r.docs)}編を、約${TURN[i]}回ずつ読む`), more.extra);
            svg.setAttribute("aria-label", `${fmt.int(r.docs)}編で育てたときの損失。${fmt.int(v)}回目で、見たことのない文は${a.toFixed(2)}、学習に使った文は${b.toFixed(2)}`);
          };
          const play = (i, a, ms = 900) => { const me = ++run; return glide(ms, () => me === run && el.isConnected && !ctx.signal.aborted, (k) => draw(i, mix(a, 2000, k), mix(a, 2000, k))); };

          /** 学習を止める所の、縦の線 */
          const halt = () => {
            const n = st.stop, r = runs[0], a = at(r.val, n), b = at(r.train, n), x = X(n), low = Math.min(...r.val.map((p) => p[1]));
            run++;
            draw(0, 2000, 2000, { extra: s("g", n < 2000 && s("rect.veil", { x, y: 22, width: W - x, height: B - 23 }), M.stroke(M.pen("halt").line(x, 24, x, B + 2, 0.5), "ai"), s("circle.knot", { cx: x, cy: B, r: 5 }), s("circle.dot.shu", { cx: x, cy: Y(a), r: 5 }), s("circle.dot", { cx: x, cy: Y(b), r: 4 }), n < 2000 && s("text.val.shu.halo", { x: x + 9, y: Y(a) - 3 }, a.toFixed(2)), n < 2000 && s("text.val.halo", { x: x + 9, y: Y(b) + 14 }, b.toFixed(2))) });
            const hit = a < low + 0.015;
            if (hit) ctx.done("stop");
            const t = h("i", fmt.int(n) + "回"), v = h("b", a.toFixed(2));
            if (hit) ctx.result(t, "で止めると、赤い線はいちばん低い", v, "です。この先は、読むほど悪くなります。");
            else if (n < 400) ctx.result(t, "では、まだ", v, "です。もう少し読ませると、下がります。");
            else ctx.result(t, "では、", v, "まで上がっています。使った文だけが、下がり続けます。");
          };
          /** 山を選ぶ */
          const choose = async (i) => {
            if (ctx.at !== 3) return;
            st.run = i; st.seen[i] = true; mark();
            const r = runs[i], a = h("b", r.val.at(-1)[1].toFixed(2)), n = h("i", fmt.int(r.docs) + "編");
            if (st.seen[2] && st.seen[1]) ctx.done("close");
            if (i === 3) ctx.result(n, "では、どちらも", a, "です。もっと減らしても、同じでしょうか。");
            else if (i === 2) ctx.result(n, "では、すきまがほとんど開きません。", st.seen[1] ? "この4つでは、いちばん少ない量です。" : "もっと減らすと、どうでしょう。");
            else ctx.result(n, "では、赤い線が", a, i ? "まで上がり、すきまが開きます。" : "まで上がり、すきまが大きく開きます。", !(st.seen[1] && st.seen[2]) ? "もっと多いのは？" : i === 1 && "境目は、右隣です。");
            await play(i, 100, 620);
          };
          const mark = (n = st.run) => piles.querySelectorAll("button").forEach((b, i) => { b.disabled = ctx.at !== 3; b.setAttribute("aria-pressed", String(i === n)); });

          const copies = (open, move) => {
            twins.classList.toggle("open", open); twins.classList.toggle("move", !!move);
            bar.forEach((b, i) => (b.style.width = open ? COPY[i] / 2 + "%" : 0)); num.forEach((b, i) => (b.textContent = open ? COPY[i] + "本" : "？"));
            twins.querySelector(".l-scale-bars").setAttribute("aria-label", "200本のうち、学習データと丸ごと同じだった数。" + (open ? runs.map((r, i) => `${fmt.int(r.docs)}編は${COPY[i]}本`).join("、") : "まだ分からない"));
          };
          const tellOpen = () => ctx.result(["同じようには下がりません。", "予想どおりです。", "横ばいでは済みません。"][ctx.guess("open")], "途中から上がり始め、", h("b", "0.95"), "まで悪くなりました。");
          const tellCopy = () => ctx.result(["逆でした。", "半分では済みません。", "予想どおりです。"][ctx.guess("copy")], "200本中", h("b", COPY[0] + "本"), "が、学習データと1字も違わない丸写しでした。");
          const ask = () => draw(0, 300, 2000, { extra: [s("text.ask", { x: X(300) + 24, y: Y(0.72), class: "ask shu" }, "？"), s("text.shu.halo", { x: X(300) + 46, y: Y(0.72) - 2 }, "見たことのない文")] });
          return {
            el,
            to(i, { from: was } = {}) {
              run++; B = i === 5 ? 140 : 236;
              chart.hidden = i === 4; knob.el.hidden = i !== 2; piles.hidden = i === 2 || i > 3; twins.hidden = i !== 4; mark(i === 3 ? st.run : i ? 0 : 3);
              if (i === 0) draw(3, 2000, 2000);
              if (i === 1) { if (ctx.guess("open") == null) ask(); else { draw(0, 2000, 2000); tellOpen(); } }
              if (i === 2) { knob.set(st.stop); halt(); if (st.stop === 2000) ctx.result(); }
              if (i === 3) draw(st.run, 2000, 2000);
              if (i === 4) { copies(ctx.guess("copy") != null); if (ctx.guess("copy") != null) tellCopy(); }
              if (i === 5) draw(0, 2000, 2000);
            },
            async pick(key) {
              const ok = ctx.alive();
              if (key === "copy") { copies(true, true); await M.sleep(M.calm() ? 0 : 900); if (ok()) tellCopy(); return; }
              const me = ++run;
              if (await glide(1100, () => me === run && ok(), (k) => draw(0, mix(300, 2000, k), 2000))) tellOpen();
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 5節 */
      {
        id: "split",
        title: "決まった計算量を、どう分けるか",
        figure: "豆と紙の山と、地面から下がる足りない分の棒",
        deep: true,
        cards: [
          { kind: "see", say: "[[flops|計算量]]は、大きさ×読ませる量で決まります。下の棒は、足りない分で増える損失の目安です。" },
          { kind: "guess", key: "bigger", say: "計算量は同じまま、モデルを大きくします。足りない分の合計は、どうなるでしょう。", options: ["減る", "変わらない", "増える"] },
          { kind: "touch", say: "つまみで分け方を変えて、合計の棒を、いちばん短くしてください。", goals: [{ id: "bottom", t: "いちばん短い分け方" }] },
          { kind: "guess", key: "grow", say: "約120倍の計算量を使えます。合計をいちばん短くするには、何を増やしますか。", options: ["大きさだけ", "データだけ", "両方を同じくらい"] },
          { kind: "got", say: "使える計算量が増えたら、<mark>大きさとデータを、同じ割合で増やします</mark>。", sub: "片方だけを増やすと、もう片方が足りなくなります。", big: { as: "same", t: "2022年の研究で、この分け方の重み700億個のモデルが、同じ計算量の2,800億個に勝ちました。" }, work: "重みの数だけで、賢さは決まりません。学習データの量も見ます。" },
        ],
        more: { title: "この図の値の出どころ", html: "たくさんのモデルを育てた研究（2022年、Chinchilla）の結果を、別のチームが2024年に合わせ直した式で計算しました。確定した値ではなく、目安です。合計がいちばん短いのは、重み1個あたり16〜19トークンのときで、よく言われる目安は20です。GPT-3の約120倍は、Llama 3.1のいちばん大きいモデル（2024年）が学習に使った計算量です。このほかに、だれにも当てられない分（約1.8）が、いつも同じだけあります。" },
        scene(ctx) {
          const st = ctx.state, U = 500, X = [62, 180, 296]; // U は、損失1あたりの長さ
          st.v ??= 35; // 35がGPT-3の分け方。20増えると、大きさが10倍になり、読ませる量は10分の1になる
          const svg = s("svg.pen-svg", { role: "img" });
          const knob = ui.slider({ label: "モデルの大きさ（重みの数）", min: 12, max: 50, step: 1, value: st.v, show: (v) => oku(sizeAt(v)) + "個", ends: ["小さく、たくさん読む", "大きく、少し読む"], onInput: (v) => { st.v = v; turn(); } });
          const el = F.scene("scale-split", h("div.l-scale-fig", svg), knob.el);

          const sum = (v, c = 1) => { const [a, b] = lack(sizeAt(v), readAt(v, c)); return a + b; };
          const LOW = Math.min(...Array.from({ length: 39 }, (_, i) => sum(12 + i))), GPT = { t: "GPT-3", at: sum(35) };
          const HIGH = { G: 158, deep: 124 }, SMALL = { G: 104, deep: 88, leafs: 6.6 }; // 紙の山が高くなる絵と、まとめの図の、寸法
          /** いちばん短い分け方 (目盛り25) から、計算量を約120倍にするとき、片方だけを増やした場合の、足りない分の合計。[大きさだけ, データだけ] */
          const ALONE = [[120.3, 1], [1, 120.3]].map(([p, q]) => { const [a, b] = lack(sizeAt(25) * p, readAt(25) * q); return a + b; });
          const alone = (k) => (k === 0 || k === 1 ? { t: ["大きさだけ", "データだけ"][k], at: ALONE[k] } : { t: "片方だけ", at: Math.min(...ALONE) });
          /** 図。v は分け方、c は計算量 (GPT-3を1とする)、G は地面の高さ、deep は土の深さ、leafs は紙の山の1兆トークンあたりの高さ、ref は合計と比べる相手 (破線)、ring はいちばん短い印、twin はどちらも何倍になったか */
          const draw = (v, { c = 1, G = 88, deep = 176, leafs = 12, ref = GPT, ring = false, twin = false } = {}) => {
            const own = ref === GPT && Math.abs(v - 35) < 0.5; // GPT-3の分け方そのもの
            if (own) ref = null;
            const n = sizeAt(v), d = readAt(v, c), [a, b] = lack(n, d), P = M.pen("split"), k = (150 / 16.2) * Math.sqrt(n / 3.112e12), tall = Math.max(1, (d / 1e12) * leafs), row = G + 20, top = G + 28, leaf = [];
            for (let y = G - 4; y > G - tall + 2; y -= 4) leaf.push(P.line(X[1] - 28, y, X[1] + 28, y, 0.4));
            const hang = (x, y, w, len, kind) => s("g", { class: "hang " + kind }, s("rect.part0", { x: x - w / 2, y, width: w, height: len }), s("path.part1", { d: P.hatch(x - w / 2, y, w, len, 6) }), s("path.part2", { d: P.rect(x - w / 2, y, w, len, 0.5) }));
            const sign = (t, x, y) => s("text.sign", { x, y, "text-anchor": "middle" }, t), cap = (t, x, y, cls = "") => s("text", { x, y, "text-anchor": "middle", class: cls || null }, t);
            const line = ref && top + ref.at * U, mark = (t, y, cls = "") => s("text.halo", { x: X[2] - 47, y, "text-anchor": "end", class: cls || null }, t); // 破線と、その左に書く名前と値
            svg.setAttribute("viewBox", `0 0 ${W} ${G + deep}`);
            put(svg, s("rect.soil", { x: 0, y: G, width: W, height: deep }), M.stroke(M.pen("ground5").line(0, G, W, G), ""),
              beanAt(X[0], G + 2 - 5.7 * k, k), cap(oku(n) + "個", X[0], G - 11.6 * k - 5),
              s("rect.leaf5", { x: X[1] - 28, y: G - tall, width: 56, height: tall }), M.stroke(leaf.join(""), "thin soft"), M.stroke(P.rect(X[1] - 28, G - tall, 56, tall, 0.5), ""), cap(oku(d), X[1], G - tall - 23), cap("トークン", X[1], G - tall - 7),
              sign("×", 118, G - 12), sign("＝", 238, G - 12), cap(c > 1 ? "約120倍の" : own ? "GPT-3の" : "GPT-3と同じ", X[2], G - 27), cap("計算量", X[2], G - 9),
              hang(X[0], top, 46, a * U, "size"), hang(X[1], top, 46, b * U, "read"), hang(X[2], top, 56, a * U, "size"), hang(X[2], top + a * U, 56, b * U, "read"),
              cap("大きさ不足", X[0], row), sign("＋", 121, row + 2), cap("データ不足", X[1], row), sign("＝", 238, row + 2), s("text.val", { x: X[2], y: row, "text-anchor": "middle" }, "合計 " + (a + b).toFixed(3)),
              ref && [M.stroke(P.line(X[2] - 44, line, W - 2, line, 0.3), "edge"), ref === GPT ? [mark(ref.t, line - 3), mark(ref.at.toFixed(3), line + 13, "val")] : mark(ref.t + " " + ref.at.toFixed(3), line + 5)],
              own && s("text.mid", { x: 4, y: 17 }, "GPT-3の分け方"), ring && M.stroke(P.ring(X[2], row - 5, 43, 12.5), "shu"),
              twin && [s("text.val.shu.times", { x: X[0], y: G - 11.6 * k - 23, "text-anchor": "middle" }, "約11倍"), s("text.val.shu.times", { x: X[1] + 34, y: G - Math.max(tall / 2 - 5, 54) }, "約11倍")]);
            svg.setAttribute("aria-label", `重み${oku(n)}個、読ませる量${oku(d)}トークン。大きさの不足は${a.toFixed(3)}、データの不足は${b.toFixed(3)}、合計は${(a + b).toFixed(3)}`);
          };

          let run = 0;
          const turn = () => {
            run++;
            const v = st.v, t = sum(v), hit = t < LOW * 1.004, n = h("i", oku(sizeAt(v)) + "個"), b = h("b", t.toFixed(3));
            draw(v, { ring: hit });
            if (hit) { ctx.done("bottom"); ctx.result(n, "で、いちばん短い", b, "です。", h("span.l-scale-one", "GPT-3の、"), `約${Math.round(1.75e11 / sizeAt(v))}分の1の大きさです。`); }
            else if (v === 35) ctx.result("GPT-3の分け方です。合計は", b, "。もっと短い所があります。");
            else if (v < 25) ctx.result(n, "では、大きさが足りません。合計は", b, "です。");
            else ctx.result(n, "では、データが足りません。合計は", b, "です。");
          };
          const tellBigger = () => ctx.result(["減りません。", "同じではありません。", "予想どおりです。"][ctx.guess("bigger")], "データの不足が大きく増え、合計は", h("b", sum(48).toFixed(3)), "になりました。");
          const tellGrow = () => ctx.result(["大きさだけでは、データが足りません。", "データだけでは、大きさが足りません。", "予想どおりです。"][ctx.guess("grow")], "どちらも", h("b.l-scale-one", "約11倍"), "で、いちばん短くなります。");
          return {
            el,
            to(i) {
              run++;
              knob.el.hidden = i !== 2;
              if (i === 0) draw(35);
              if (i === 1) { const k = ctx.guess("bigger") != null; draw(k ? 48 : 35); if (k) tellBigger(); }
              if (i === 2) { knob.set(st.v); turn(); if (st.v === 35) ctx.result(); }
              if (i === 3) { const k = ctx.guess("grow") != null; k ? draw(46, { c: 120.3, ...HIGH, ref: alone(ctx.guess("grow")), twin: true }) : draw(25, { ...HIGH, ref: null }); if (k) tellGrow(); }
              if (i === 4) draw(46, { c: 120.3, ...SMALL, ref: alone(), twin: true });
            },
            async pick(key) {
              const me = ++run, ok = ctx.alive(), on = () => me === run && ok();
              if (key === "bigger") { if (await glide(1000, on, (k) => draw(mix(35, 48, k)))) tellBigger(); return; }
              // 計算量を増やしながら、いちばん短い分け方へ動かす
              if (await glide(1300, on, (k) => draw(mix(25, 46, k), { c: 120.3 ** k, ...HIGH, ref: k === 1 ? alone(ctx.guess("grow")) : null, twin: k === 1 }))) tellGrow();
            },
          };
        },
      },
      /* ---------------------------------------------------------------- 6節 */
      {
        id: "use",
        title: "使う量まで数えて、選ぶ",
        figure: "同じ成績の3つのモデルに積んだ、計算量の塔",
        cards: [
          { kind: "see", say: "研究の式で計算した、同じ成績の3つのモデルです。小さいほど、多く読ませます。" },
          { kind: "guess", key: "least", say: "1日1億回使われるモデルを作ります。1年後、計算量の合計が最少なのは？", options: ["700億個", "400億個", "250億個"] },
          { kind: "touch", say: "使う回数を変えて、いちばん低い塔が、隣へ移る所を探してください。", goals: [{ id: "mid", t: "400億個へ移る所" }, { id: "small", t: "250億個へ移る所" }] },
          { kind: "got", say: "使う回数が多いなら、<mark>小さいモデルに多く読ませる</mark>ほうが、計算量が少なくて済みます。", sub: "回数が少ないうちは、大きいモデルのほうが少なく済みます。", big: { as: "same", t: "重み80億個のLlama 3（2024年）は、学習だけを考えた目安の約75倍の量を読みました。" }, work: "回数の多い仕事は、求める成績に届く、いちばん小さいモデルで回します。" },
        ],
        more: { title: "この計算の前提", html: "3つは、同じ損失になるように、発展の節の式で選んだ組です。計算の回数は、重み1個と1トークンの組につき、学習では6回、[[inference|推論（使うときの計算）]]では2回と数えました。1回のやり取りは1,000トークンです。実際の費用は、機械の種類や、まとめて処理する数でも変わります。" },
        scene(ctx) {
          const st = ctx.state, X = [60, 175, 290], MAX = 50;
          st.s ??= 0; // つまみの目盛り。1日の回数は、目盛りの2乗に比例させる (少ない側を、細かく動かせるように)
          const ofDay = (k) => 1e8 * (k / MAX) ** 2, day = (k) => { const x = ofDay(k); if (!x) return "0回"; const p = 10 ** Math.max(4, Math.floor(Math.log10(x) + 1e-9) - 1), r = Math.round(x / p) * p; return r >= 1e8 ? "1億回" : fmt.int(r / 1e4) + "万回"; };
          const svg = s("svg.pen-svg", { role: "img" });
          const knob = ui.slider({ label: "1日に使う回数（1年間）", min: 0, max: MAX, step: 1, value: st.s, show: day, onInput: (v) => { st.s = v; turn(); } });
          const el = F.scene("scale-use", h("div.l-scale-fig", svg), knob.el);
          const cost = (k) => TRIO.map((m) => [(6 * m.n * m.d) / 1e24, (2 * m.n * ofDay(k) * 1000 * 365) / 1e24]);
          const least = (k) => { const t = cost(k).map((c) => c[0] + c[1]); return t.indexOf(Math.min(...t)); };
          /** 図。k は使う回数の目盛り。paper は、読ませた量の紙の山 (1) から、学習の計算の塔 (0) への変わりぐあい。ask は、まだ分からない「使う計算」の枠。G は地面の高さ、U は計算 10の24乗回 あたりの高さ、R は紙の山の1兆トークンあたりの高さ */
          const TALL = { G: 276, U: 44, R: 24 }; // つまみのない2枚は、紙いっぱいに高く描く
          const draw = (k, { ring = true, paper = 0, ask = false, G = 196, U = 30, R = 13 } = {}) => {
            svg.setAttribute("viewBox", `0 0 ${W} ${G + 78}`);
            const P = M.pen("tower"), list = cost(k), low = least(k), wide = 66;
            const box = (x, y, hh, kind, w = wide) => hh > 0.4 && s("g", { class: "tower " + kind }, s("rect.part0", { x: x - w / 2, y, width: w, height: hh }), s("path.part1", { d: P.hatch(x - w / 2, y, w, hh, 6) }), s("path.part2", { d: P.rect(x - w / 2, y, w, hh, 0.5) }));
            const top = G - (list[low][0] + list[low][1]) * U;
            const stack = (x, hh) => { const leaf = []; for (let y = G - 4; y > G - hh + 2; y -= 4) leaf.push(P.line(x - 28, y, x + 28, y, 0.4)); return [s("rect.leaf5", { x: x - 28, y: G - hh, width: 56, height: hh }), M.stroke(leaf.join(""), "thin soft"), M.stroke(P.rect(x - 28, G - hh, 56, hh, 0.5), "")]; };
            put(svg, s("rect.soil", { x: 0, y: G, width: W, height: 78 }), M.stroke(M.pen("ground6").line(0, G, W, G), ""),
              TRIO.map((m, i) => { const [a, b] = list[i], k2 = (46 / 16.2) * Math.sqrt(m.n / 7e10); const hh = mix(a * U, (m.d / 1e12) * R, paper), said = oku(m.d) + "トークン"; return [
                paper < 1 && s("g", { opacity: 1 - paper }, box(X[i], G - hh, hh, "learn"), box(X[i], G - (a + b) * U, b * U, "use"), ask && [s("rect.wait", { x: X[i] - 33, y: G - hh - 92, width: 66, height: 90 }), s("text.ask", { x: X[i], y: G - hh - 40, "text-anchor": "middle" }, "？")], s("text", { x: X[i], y: G + 73, "text-anchor": "middle" }, said)),
                paper > 0 && s("g", { opacity: paper }, stack(X[i], hh), s("text", { x: X[i], y: G - hh - 9, "text-anchor": "middle" }, said)),
                beanAt(X[i], G + 6 + 5.9 * k2, k2), s("text.mid", { x: X[i], y: G + 56, "text-anchor": "middle" }, oku(m.n) + "個")]; }),
              paper > 0 && s("g", { opacity: paper }, M.stroke(P.line(30, 52, 320, 52, 0.5) + P.line(30, 52, 30, 60, 0.3) + P.line(320, 52, 320, 60, 0.3), ""), s("text.mid", { x: 175, y: 42, "text-anchor": "middle" }, "同じ成績")),
              ring && [M.stroke(P.line(4, top, W - 4, top, 0.3), "edge"), M.stroke(P.ring(X[low], top - 13, 34, 12), "shu"), s("text.shu.halo", { x: X[low], y: top - 8, "text-anchor": "middle" }, "最少")],
              (k > 0 || ask) && s("g", { opacity: 1 - paper }, k > 0 ? box(221, 6, 15, "use", 24) : s("rect.wait", { x: 209, y: 6, width: 24, height: 15 }), s("text", { x: 238, y: 19 }, "使う計算（推論）")), paper < 1 && s("g", { opacity: 1 - paper }, box(221, 28, 15, "learn", 24), s("text", { x: 238, y: 41 }, "学習の計算")));
            svg.setAttribute("aria-label", paper ? "同じ成績の3つのモデルと、読ませた量。" + TRIO.map((m) => `${oku(m.n)}個は${oku(m.d)}トークン`).join("、") : `1年間、1日${day(k)}使ったときの計算量の合計。` + TRIO.map((m, i) => `${oku(m.n)}個は${(list[i][0] + list[i][1]).toFixed(2)}`).join("、") + `（10の24乗回）。最少は${oku(TRIO[low].n)}個`);
          };
          let run = 0;
          const turn = () => {
            run++; draw(st.s);
            const low = least(st.s), n = h("b", oku(TRIO[low].n) + "個"), d = h("i", "1日" + day(st.s));
            if (low === 1) ctx.done("mid");
            if (low === 2) ctx.done("small");
            if (!st.s) ctx.result("使う前は、学習の計算だけです。いちばん少ないのは", n, "です。");
            else ctx.result(d, low ? "なら、最少は" : "なら、いちばん少ないのは", n, "です。", ["もっと使うと？", "使うたびの計算の差が、効いてきます。", "学習にかけた分を、取り返しました。"][low]);
          };
          const tell = () => ctx.result([
            ["学習だけなら700億個ですが、使ううちに逆転します。最少は", h("b", "250億個"), "です。"],
            ["400億個も少なめですが、1日1億回なら、", h("b", "250億個"), "が最少です。"],
            ["予想どおりです。学習は2倍でも、使う計算が少ない", h("b", "250億個"), "が最少です。"],
          ][ctx.guess("least")]);
          return {
            el,
            to(i, { from } = {}) {
              const me = ++run, ok = ctx.alive();
              knob.el.hidden = i !== 2;
              if (i === 0) draw(0, { ring: false, paper: 1, ...TALL });
              if (i === 1) {
                const k = ctx.guess("least") != null;
                if (k) { draw(MAX, TALL); tell(); }
                else if (from === 0) glide(600, () => me === run && ok(), (t) => draw(0, { ring: false, paper: 1 - t, ask: true, ...TALL })); // 紙の山が、学習の計算の塔に変わる
                else draw(0, { ring: false, ask: true, ...TALL });
              }
              if (i === 2) {
                knob.set(st.s);
                const set = () => (st.s ? turn() : draw(0)); // まだ動かしていないつまみの所では、結果の文を出さない
                if (from !== 1 || M.calm()) set();
                else glide(500, () => me === run && ok(), (t) => draw(mix(MAX, st.s, t), { ring: false, G: mix(TALL.G, 196, t), U: mix(TALL.U, 30, t) })).then((end) => end && set()); // つまみを置く分だけ、塔を縮める
              }
              if (i === 3) draw(MAX, { G: 126, U: 17 }); // まとめの図は、低く描く
            },
            async pick() {
              const me = ++run, ok = ctx.alive();
              if (await glide(1300, () => me === run && ok(), (k) => draw(MAX * Math.sqrt(k), { ring: k === 1, ...TALL }))) tell();
            },
          };
        },
      },
    ],

    tomorrow: [
      "回数の多い仕事は、まず小さいモデルで足りるかを試す。",
      "モデルを比べるときは、自分の仕事の例を、同じように解かせる。",
      "成績を測るときは、見本や調整に使っていない例で確かめる。",
    ],

    quiz: [
      { id: "left", type: "sort", q: "モデルを大きくすると、次の間違いはどうなりますか。", bins: ["減っていく", "残り続ける"], items: [
        { t: "前に出てきた人の名前を、途中で取り違える", bin: 0, why: "だれの話かは、前を読めば決まります。大きくすると、当てられるようになります。" },
        { t: "はじめて連絡する相手の希望日を、間違える", bin: 1, why: "どの日もありえます。前を読んでも決まらないので、こちらから渡します。" },
        { t: "文の形が崩れる", bin: 0, why: "文の形には決まりがあります。小さめのモデルでも身につきます。" },
        { t: "自分の会社だけの決まりを、間違える", bin: 1, why: "学習した文章に一度も出てこないことは、どの大きさでも答えられません。" },
      ] },
      { id: "memo", type: "tap", layout: "row", q: "過学習が起きている記録は、どれでしょう。", note: "赤い線は見たことのない文、もう1本は使った文の損失です。", parts: [
        { name: "2本とも下がって、重なっている", fig: () => mini("M9 8C14 49 28 58 84 60", "M9 6C14 46 28 55 84 57"), why: "見たことのない文も、使った文と同じくらい当てられています。過学習ではありません。" },
        { name: "使った文だけが下がり、赤い線は途中から上がる", ok: true, fig: () => mini("M9 6C15 50 32 63 84 65", "M9 6C14 42 22 48 32 44C48 36 62 25 84 20"), why: "使った文だけを当てられるようになり、見たことのない文では悪くなっています。すきまが開くのが、過学習（丸暗記）のしるしです。" },
        { name: "2本とも、まだ下がっている途中", fig: () => mini("M9 8C30 20 56 31 84 40", "M9 5C30 16 56 27 84 36"), why: "すきまは開いていません。学習が足りないので、もっと読ませると、どちらも下がりそうです。" },
      ] },
      { id: "grow", type: "order", q: "重みを増やしていくと、豆LLMは、どの順でできるようになりましたか。", note: "早い順に押してください。", items: ["文の形が整う", "登場人物が入れかわらない", "10回しか出てこない人のことを、少し答える"], why: "名前は8.3万個でそろいました。10回しか出てこない人のことは、39万個でも16問中6問です。どこまで要る仕事かで、足りる大きさが変わります。" },
      { id: "pick", type: "tap", layout: "row", q: "1日50万回、レビューを仕分けます。必要な正答率は90%です。どのモデルを使いますか。", note: "正答率は、自分の仕事の例で測った値です。", parts: [
        { name: "正答率95%、計算量10", fig: () => rival(58, "95%", "10"), why: "必要な90%は、もっと小さいモデルでも満たせます。10倍の計算を、毎日50万回かけるほどの差ではありません。" },
        { name: "正答率93%、計算量1", ok: true, fig: () => rival(30, "93%", "1"), why: "必要な正答率を満たす中で、計算量がいちばん少ないモデルです。回数が多いほど、1回の差が積み重なります。" },
        { name: "正答率84%、計算量0.3", fig: () => rival(17, "84%", "0.3"), why: "計算量は少なくても、必要な90%に届きません。外れた分を、人が直すことになります。" },
      ] },
    ],

    explain: {
      prompt: "上司に「AIは、大きいモデルほどよいんだよね？」と聞かれました。2〜3文で答えてください。",
      points: ["大きくすると、まれな事実まで答えられるようになるが、伸びはだんだん小さくなる", "手がかりのないことは、大きくしても当てられない", "足りるかどうかは仕事で変わる。回数が多いなら、小さいモデルで足りるかを測って選ぶ"],
      model: "大きいモデルほど、めったに書かれていない細かい知識まで答えられるようになります。ただ、伸びはだんだん小さくなり、手がかりのないことは、大きくしても当てられません。使うたびの計算も増えるので、まず小さいモデルで足りるかを、うちの仕事の例で測るのがよいと思います。",
    },

    sources: [
      { t: "Kaplan ほか（2020）, Scaling Laws for Neural Language Models", u: "https://arxiv.org/abs/2001.08361" },
      { t: "Hoffmann ほか（2022）, Training Compute-Optimal Large Language Models（Chinchilla）", u: "https://arxiv.org/abs/2203.15556" },
      { t: "Besiroglu ほか（2024）, Chinchilla Scaling: A replication attempt（5節と6節の計算に使った係数）", u: "https://arxiv.org/abs/2404.10102" },
      { t: "Brown ほか（2020）, Language Models are Few-Shot Learners（GPT-3の規模）", u: "https://arxiv.org/abs/2005.14165" },
      { t: "Meta（2024）, The Llama 3 Herd of Models（いちばん大きいモデルの計算量）", u: "https://arxiv.org/abs/2407.21783" },
      { t: "Meta（2024）, Introducing Meta Llama 3（80億個のモデルが読んだ量と、目安の量）", u: "https://ai.meta.com/blog/meta-llama-3/" },
      { t: "Sardana ほか（2024）, Beyond Chinchilla-Optimal（使うときの計算まで数えた選び方）", u: "https://arxiv.org/abs/2401.00448" },
      { t: "Kandpal ほか（2023）, Large Language Models Struggle to Learn Long-Tail Knowledge（まれな知識）", u: "https://proceedings.mlr.press/v202/kandpal23a.html" },
      { t: "Lee ほか（2021）, Deduplicating Training Data Makes Language Models Better（書き出しを与えずに書かせたときの、丸写しの割合）", u: "https://arxiv.org/abs/2107.06499" },
      { t: "Wei ほか（2022）, Emergent Abilities of Large Language Models", u: "https://arxiv.org/abs/2206.07682" },
      { t: "Schaeffer ほか（2023）, Are Emergent Abilities of Large Language Models a Mirage?", u: "https://arxiv.org/abs/2304.15004" },
    ],
  });
})((globalThis.Mame ??= {}));
