"""資料さがし用の小さな埋め込みを訓練する (15章「資料を渡して答えさせる」)。

    python finder.py --work work        # finder.pkl と finder.json を作る

トークンごとに 24 個の数を持ち、文の座標は、その足し算を長さ1にそろえたもの。
「問い」と「その答えが書かれた文」が近くに、ほかの文が遠くに来るように育てる (対照学習)。
語順は見ないが、「仕事は何ですか」と「先生として働いています」のような言い換えを近づけられる。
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

DIM, MAXLEN, TEMP = 24, 32, 0.08


def bag(E, ids, on):
    """トークンの座標の合計を、長さ1にそろえる。"""
    x = (E[ids] * on[..., None]).sum(1)
    return x / (jnp.linalg.norm(x, axis=1, keepdims=True) + 1e-6)


def pad(seqs):
    ids, on = np.zeros((len(seqs), MAXLEN), np.int32), np.zeros((len(seqs), MAXLEN), np.float32)
    for i, s in enumerate(seqs):
        ids[i, : len(s)], on[i, : len(s)] = s, 1
    return ids, on


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default="work")
    ap.add_argument("--steps", type=int, default=1500)
    ap.add_argument("--batch", type=int, default=128)
    a = ap.parse_args()
    work = Path(a.work)
    t = json.loads((work / "tokenizer.json").read_text())
    tok = bpe.Tokenizer(t["vocab"], [tuple(m) for m in t["merges"]])
    enc = {}

    def ids(words):
        s = "".join(words)
        if s not in enc:
            enc[s] = tok.encode(s)
        return enc[s]

    rng = random.Random(31)

    def pairs(n):
        key = [(rng.choice(C.NAMES), rng.choice(C.ATTRS)) for _ in range(n)]
        q = pad([ids(C.question(w, x)) for w, x in key])
        d = pad([ids(C.fact_sentence(rng, w, x, rng.choice(C.VALUES[x]))) for w, x in key])
        same = np.array([[i != j and key[i] == key[j] for j in range(n)] for i in range(n)])
        return q, d, same

    E = jax.random.normal(jax.random.PRNGKey(3), (len(tok.vocab), DIM)) * 0.1
    opt = optax.adam(5e-3)
    st = opt.init(E)

    @jax.jit
    def step(E, st, q, d, same):
        def loss(E):
            s = bag(E, *q) @ bag(E, *d).T / TEMP
            s = jnp.where(same, -1e9, s)  # 同じ問いの別の文は、間違いとして数えない
            i = jnp.arange(s.shape[0])
            return -(jax.nn.log_softmax(s, 1)[i, i] + jax.nn.log_softmax(s, 0)[i, i]).mean() / 2

        l, g = jax.value_and_grad(loss)(E)
        u, st = opt.update(g, st)
        return optax.apply_updates(E, u), st, l

    t0, log = time.time(), []
    for i in range(a.steps):
        E, st, l = step(E, st, *pairs(a.batch))
        if i % 50 == 0 or i == a.steps - 1:
            log.append([i, round(float(l), 4)])
    keys = [(w, x) for w in C.NAMES for x in C.ATTRS]
    rng2, hit = random.Random(7), {1: 0, 3: 0, 5: 0}
    D = np.asarray(bag(E, *pad([ids(C.fact_sentence(rng2, w, x, C.FACTS[w][x])) for w, x in keys])))
    Q = np.asarray(bag(E, *pad([ids(C.question(w, x)) for w, x in keys])))
    for i, r in enumerate(np.argsort(-(Q @ D.T), 1)):
        for k in hit:
            hit[k] += i in r[:k]
    print(f"{time.time() - t0:.0f}s 損失 {log[-1][1]} 64問の Recall@k", {k: round(v / len(keys), 3) for k, v in hit.items()})
    (work / "finder.pkl").write_bytes(pickle.dumps(np.asarray(E, np.float32)))
    (work / "finder.json").write_text(json.dumps({"params": int(E.size), "dim": DIM, "steps": a.steps, "loss": log}))


if __name__ == "__main__":
    main()
