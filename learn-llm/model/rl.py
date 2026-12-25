"""物差しを目標にして育てると何が起きるかを記録する (10章「好みを教える」)。

    python rl.py --work work        # 指示学習ずみの sft.pkl から始めて rl.json を作る

「うれしい言葉が多い話ほどよい」という点数 (物差し) だけを目標に、強化学習 (REINFORCE) で育てる。
同時に、学習には使わない別の採点 (話のつじつまが合っているか) も測る。
物差しの点が上がり続ける一方で、つじつまは途中から崩れていく。
"""

from __future__ import annotations

import argparse
import json
import pickle
import re
import time
from pathlib import Path

import jax
import jax.numpy as jnp
import numpy as np
import optax

import bpe
import corpus as C
import net

HEADS, CTX, NEW = 4, 128, 84
#: 物差し。この言葉が出てくる回数を、そのまま点数にする
HAPPY = ["喜びました", "にっこり", "ありがとう", "友だち"]


def points(text: str) -> int:
    return sum(text.count(w) for w in HAPPY)


def coherent(text: str, who: str, place: str, ended: bool) -> bool:
    """話のつじつまを規則で調べる。人が読んで「変だ」と思う点を4つ見る。"""
    if not ended:
        return False
    sents = [s for s in re.split(r"[。「」]", text) if s and "めでたし" not in s]
    sents = [s for s in sents if not re.fullmatch(r"と\S{1,4}(は|が)(言|答え)\S*", s)]  # 同じ人が2回話すのは、くり返しに数えない
    if len(set(sents)) < len(sents):  # 同じ文のくり返し
        return False
    cast = {n for n in C.NAMES + C.ANIMALS if n in text}
    if who not in cast or len(cast) > 2:  # 主役がいて、出てくるのは2人まで
        return False
    m = re.search(rf"{place}で(?:{who}は)?(.+?)を(.+?)(?:。|$)", text) or re.search(rf"{who}は{place}で(.+?)を(.+?)(?:。|$)", text)
    if not m:
        return False
    return any(m[1].endswith(o) for o, *_ in C.PLACES[place])  # 場所と物が合っている


def sampler(n_prompt: int):
    """KV キャッシュつきで、まとめて書かせる。"""

    def one(p, cache, ids, pos):
        x = p["wte"][ids] + p["wpe"][pos]
        out = []
        for b, (K, V) in zip(p["blocks"], cache):
            B, d = x.shape
            h = net.norm(x, b["n1"])
            s = lambda m: (h @ m).reshape(B, HEADS, d // HEADS)
            K = K.at[:, :, pos].set(s(b["k"]))
            V = V.at[:, :, pos].set(s(b["v"]))
            a = jnp.einsum("bhd,bhtd->bht", s(b["q"]), K) / (d // HEADS) ** 0.5
            w = jax.nn.softmax(jnp.where(jnp.arange(CTX) <= pos, a, -1e9), -1)
            x = x + jnp.einsum("bht,bhtd->bhd", w, V).reshape(B, d) @ b["o"]
            x = x + jax.nn.relu(net.norm(x, b["n2"]) @ b["up"]) @ b["down"]
            out.append((K, V))
        return net.norm(x, p["nf"]) @ p["wte"].T, out

    @jax.jit
    def run(p, prompt, key, temp):
        B, d = prompt.shape[0], p["wte"].shape[1]
        z = lambda: jnp.zeros((B, HEADS, CTX, d // HEADS))
        cache = [(z(), z()) for _ in p["blocks"]]
        for i in range(n_prompt):
            lg, cache = one(p, cache, prompt[:, i], i)

        def step(c, k):
            lg, cache, pos, done = c
            t = jnp.where(done, 1, jax.random.categorical(k, lg / temp))
            lg, cache = one(p, cache, t, pos)
            return (lg, cache, pos + 1, done | (t == 1)), (t, done)

        _, (t, done) = jax.lax.scan(step, (lg, cache, n_prompt, jnp.zeros(B, bool)), jax.random.split(key, NEW))
        return t.T, ~done.T  # 書いた一片と、それが有効か (終わりの印まで)

    return run


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default="work")
    ap.add_argument("--steps", type=int, default=160)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--batch", type=int, default=48)
    a = ap.parse_args()
    work = Path(a.work)
    t = json.loads((work / "tokenizer.json").read_text())
    tok = bpe.Tokenizer(t["vocab"], [tuple(m) for m in t["merges"]])
    end = tok.id["〔終〕"]
    assert end == 1, end
    p = jax.tree.map(jnp.asarray, pickle.loads((work / "sft.pkl").read_bytes()))
    p0, rng, rng_test = p, np.random.default_rng(0), np.random.default_rng(1)  # 測るときのくじは、学習のくじと分ける
    ask = lambda w, q: [tok.id["〔始〕"], *tok.encode(f"〔問〕{w}が{q}へ行くお話を書いてください。〔答〕")]
    n = len(ask("太郎", "川"))
    run = sampler(n)

    def play(p, B, seed, rng, temp=1.0):
        who, place = rng.choice(C.NAMES, B), rng.choice(list(C.PLACES), B)
        prompt = np.array([ask(w, q) for w, q in zip(who, place)], np.int32)
        assert prompt.shape[1] == n
        out, live = run(p, jnp.asarray(prompt), jax.random.PRNGKey(seed), temp)
        out, live = np.asarray(out), np.asarray(live)
        texts = [tok.decode([i for i, l in zip(o, v) if l and i != end]) for o, v in zip(out, live)]
        ended = [bool((o[v] == end).any()) for o, v in zip(out, live)]
        return who, place, prompt, out, live, texts, ended

    opt = optax.chain(optax.clip_by_global_norm(1.0), optax.adam(a.lr))
    st = opt.init(p)

    @jax.jit
    def learn(p, st, ids, mask, adv):
        def f(p):
            logp = jax.nn.log_softmax(net.forward(p, ids[:, :-1], HEADS))
            ll = jnp.take_along_axis(logp, ids[:, 1:, None], -1)[..., 0] * mask[:, 1:]
            return -(ll.sum(1) * adv).mean() / 40  # 40 はおおよその長さ。学習率の目盛りをそろえるだけの数

        g = jax.grad(f)(p)
        u, st = opt.update(g, st, p)
        return optax.apply_updates(p, u), st

    @jax.jit
    def surprise(ids, mask):
        """育てる前のモデルから見た「ふだん書かない度合い」(1片あたりの損失)"""
        logp = jax.nn.log_softmax(net.forward(p0, ids[:, :-1], HEADS))
        ll = jnp.take_along_axis(logp, ids[:, 1:, None], -1)[..., 0] * mask[:, 1:]
        return -ll.sum() / mask[:, 1:].sum()

    log, t0 = [], time.time()
    marks = {0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 120, 140, 160, 200, 250, 300}
    for i in range(a.steps + 1):
        if i in marks:
            who, place, prompt, out, live, texts, ended = play(p, 256, 10_000 + i, rng_test)
            ids = np.concatenate([prompt, out], 1)
            mask = np.concatenate([np.zeros_like(prompt), live], 1).astype(np.float32)
            log.append({
                "step": i,
                "points": round(float(np.mean([points(x) for x in texts])), 3),
                "coherent": round(float(np.mean([coherent(x, w, q, e) for x, w, q, e in zip(texts, who, place, ended)])), 4),
                "length": round(float(live.sum(1).mean()), 1),
                "surprise": round(float(surprise(jnp.asarray(ids), jnp.asarray(mask))), 4),
                "samples": [{"who": str(w), "place": str(q), "text": x, "ended": e, "points": points(x), "coherent": coherent(x, w, q, e)} for w, q, x, e in list(zip(who, place, texts, ended))[:3]],
            })
            r = log[-1]
            print(f"{i} {time.time() - t0:.0f}s 点数 {r['points']} つじつま {r['coherent']} 長さ {r['length']} ふだんとの違い {r['surprise']}\n    {r['samples'][0]['text']}", flush=True)
        if i == a.steps:
            break
        who, place, prompt, out, live, texts, ended = play(p, a.batch, i, rng)
        r = np.array([points(x) for x in texts], np.float32)
        adv = (r - r.mean()) / (r.std() + 1e-3)
        ids = np.concatenate([prompt, out], 1)
        mask = np.concatenate([np.zeros_like(prompt), live], 1).astype(np.float32)
        p, st = learn(p, st, jnp.asarray(ids), jnp.asarray(mask), jnp.asarray(adv))
    (work / "rl.json").write_text(json.dumps({"happy": HAPPY, "steps": a.steps, "batch": a.batch, "tested": 256, "log": log}, ensure_ascii=False))


if __name__ == "__main__":
    main()
