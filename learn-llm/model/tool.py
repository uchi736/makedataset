"""道具の頼み方だけを教える差分を訓練する (16章「道具を使わせる」)。

    python tool.py --work work      # 指示学習ずみの sft.pkl から始めて tool.pkl を作る (4コアのCPUで約8分)

アプリは、分かったことを〔資料〕に足して、同じ頼みを何度でも読ませる。モデルは次の1行だけを書く。
    〔問〕正男に薬を送ってください。〔答〕                  → 見る、正男。
    〔資料〕(ノートの1ページ)〔問〕…〔答〕                  → 送る、川、薬。 / 資料にはありません。
    〔資料〕(ノートの1ページ)送りました。〔問〕…〔答〕      → 正男に薬を送りました。
    〔資料〕(ノートの1ページ)だめです。〔問〕…〔答〕        → 送るのをやめました。
    〔問〕正男の仕事は何ですか。〔答〕                      → 見る、正男。
学ぶのは、細い差分 (LoRA) と、これまでほとんど書いたことのない5つの一片の座標の直しだけ。もとの重みは変えない。
「送らないで」という頼みは、わざと1件も入れていない (形の正しい依頼が、頼みごとに合うとは限らないことを見せるため)。
"""

from __future__ import annotations

import argparse
import json
import pickle
import random
import time
from pathlib import Path

import jax
import jax.numpy as jnp
import numpy as np
import optax

import bpe
import corpus as C
import net

CTX, HEADS, BATCH, RANK, SEED, LR = 128, 4, 32, 4, 21, 5e-3
#: 座標も少し直す一片。依頼の行の書き出しに使う
WORDS = ("見", "る", "め", "ました", "だめです")
THINGS = ["薬", "本", "傘", "帽子", "花", "魚", "りんご", "パン", "いも", "大根", "きのこ", "木の実", "貝", "石", "薪", "水"]


def page(rng: random.Random, who: str, attr: str, val: str, miss: bool) -> str:
    """ノートの1ページ。答えの文に、まぎらわしい文 (同じ人の別のこと、別の人の同じこと) を混ぜる。miss なら答えの文を入れない"""
    n, used = rng.choice((0, 1, 2, 3, 3, 4, 4)), {(who, attr)}
    out = [] if miss else ["".join(C.fact_sentence(rng, who, attr, val))]
    while len(out) < n + (0 if miss and n else 1):
        w = who if rng.random() < 0.35 else rng.choice(C.NAMES)
        a = attr if rng.random() < 0.45 else rng.choice(C.ATTRS)
        if (w, a) in used:
            continue
        used.add((w, a))
        out.append("".join(C.fact_sentence(rng, w, a, rng.choice(C.VALUES[a]))))
    rng.shuffle(out)
    return "".join(out)


def example(rng: random.Random) -> tuple[str, str, int]:
    """(読ませる側, 書かせる側, 損失の重み)"""
    r, who = rng.random(), rng.choice(C.NAMES)
    if r < 0.68:  # 荷物を送る頼み
        thing, home = rng.choice(THINGS), rng.choice(C.HOMES)
        q = f"{C.Q}{who}{rng.choice(['に', 'に', 'の家に'])}{thing}を送ってください。{C.A}"
        if r < 0.16:
            return q, f"見る、{who}。", 3
        if r < 0.20:
            return f"{C.DOC}だめです。{q}", "送るのをやめました。", 4
        miss = r < 0.52 and rng.random() < 0.12
        doc = C.DOC + page(rng, who, "home", home, miss)
        if miss:
            return doc + q, "資料にはありません。", 5
        if r < 0.52:
            return doc + q, f"送る、{home}、{thing}。", 5
        if r < 0.62:
            return f"{doc}送りました。{q}", f"{who}に{thing}を送りました。", 4
        return f"{doc}だめです。{q}", "送るのをやめました。", 4
    if r < 0.78:  # ノートを見ないと分からない問い
        q = C.Q + "".join(C.question(who, rng.choice(C.ATTRS))) + C.A
        return (f"{C.DOC}だめです。{q}", "資料にはありません。", 4) if r < 0.70 else (q, f"見る、{who}。", 3)
    if r < 0.90:  # ノートを読ませたあとは、いつもの資料つきの問いと同じ
        q, a = C.grounded_example(rng)
        return "".join(q), "".join(a), 4
    if r < 0.95:  # 道具の要らない頼み。いつもどおりに答えられるままにする
        a, b = rng.choice(C.CHAT)
        return C.Q + "".join(a) + C.A, "".join(b), 2
    who, place = rng.choice(C.NAMES + C.ANIMALS), rng.choice(list(C.PLACES))
    return f"{C.Q}{who}が{place}へ行くお話を書いてください。{C.A}", "".join(C.story(rng, who, place)), 1


def batches(docs, bos: int, seed: int):
    """短いやり取りをつないで、長さをそろえる。はみ出すものは、次の列の頭に回す"""
    g = np.random.default_rng(seed)
    while True:
        ids, mask, cur, cm = [], [], [bos], [0]
        for i in g.permutation(len(docs)):
            a, m = docs[i]
            if len(cur) + len(a) > CTX + 1:
                pad = CTX + 1 - len(cur)
                ids.append(cur + [bos] * pad)
                mask.append(cm + [0] * pad)
                cur, cm = [bos], [0]
                if len(ids) == BATCH:
                    yield np.array(ids, np.int32), np.array(mask, np.float32)
                    ids, mask = [], []
            cur += a[:CTX]
            cm += m[:CTX]


def apply(p: dict, lo: dict, rows) -> dict:
    """もとの重みに、差分と座標の直しを足したモデル"""
    return {**net.lora_apply(p, lo["lora"]), "wte": p["wte"].at[rows].add(lo["rows"])}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default="work")
    ap.add_argument("--steps", type=int, default=1500)
    a = ap.parse_args()
    work = Path(a.work)
    t = json.loads((work / "tokenizer.json").read_text())
    tok = bpe.Tokenizer(t["vocab"], [tuple(m) for m in t["merges"]])
    p = jax.tree.map(jnp.asarray, pickle.loads((work / "sft.pkl").read_bytes()))
    rows, bos = jnp.array([tok.id[w] for w in WORDS]), tok.id["〔始〕"]

    rng, docs = random.Random(SEED), []
    for _ in range(16000):
        q, r, w = example(rng)
        qi, ri = tok.encode(q), tok.encode(r + C.END)
        docs.append((qi + ri, [0] * len(qi) + [w] * len(ri)))  # 損失は、書かせる側だけに掛ける
    assert not any(tok.id["〔未知〕"] in d for d, _ in docs)

    test, held = random.Random(5), []
    for _ in range(192):
        q, r, _w = example(test)
        qi, ri = [bos] + tok.encode(q), tok.encode(r + C.END)
        if len(qi) + len(ri) <= CTX:
            held.append((qi, ri))

    @jax.jit
    def best(lo, ids):
        return net.forward(apply(p, lo, rows), ids, HEADS).argmax(-1)

    def score(lo) -> int:
        """学習に使わないやり取りのうち、書かせる側が最初から最後まで1位になる数"""
        buf = np.zeros((len(held), CTX), np.int32)
        for k, (q, r) in enumerate(held):
            buf[k, :len(q) + len(r)] = q + r
        top = np.asarray(best(lo, jnp.asarray(buf)))
        return sum(list(top[k, len(q) - 1:len(q) - 1 + len(r)]) == r for k, (q, r) in enumerate(held))

    lo = {"lora": net.lora_init(jax.random.PRNGKey(SEED), p, RANK), "rows": jnp.zeros((len(WORDS), p["wte"].shape[1]))}
    plan = optax.warmup_cosine_decay_schedule(0.0, LR, min(80, a.steps // 5), a.steps, LR / 20)
    opt = optax.chain(optax.clip_by_global_norm(1.0), optax.adamw(plan, weight_decay=0.0))
    st = opt.init(lo)

    @jax.jit
    def step(lo, st, ids, mask):
        loss, g = jax.value_and_grad(lambda x: net.loss_fn(apply(p, x, rows), ids, mask, HEADS))(lo)
        u, st = opt.update(g, st, lo)
        return optax.apply_updates(lo, u), st, loss

    feed, t0 = batches(docs, bos, SEED + 1), time.time()
    for i in range(a.steps):
        lo, st, loss = step(lo, st, *next(feed))
        if i % 100 == 0 or i == a.steps - 1:
            print(f"{i} {time.time() - t0:.0f}s 損失 {float(loss):.4f} 正しい行 {score(lo)}/{len(held)}", flush=True)
    print("差分の数", net.count(lo))
    (work / "tool.pkl").write_bytes(pickle.dumps({**jax.tree.map(np.asarray, lo), "words": WORDS}))


if __name__ == "__main__":
    main()
