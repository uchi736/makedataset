"""筆算モデルを訓練する。足し算を「答えだけ」と「途中も書く」の2通りで覚えさせ、正答率を比べるためのもの。

    python calc.py --work work          # 訓練して calc.pkl と calc.json を作る

文字ごとに1トークン。書き方は次の2つで、どちらも同じ1つのモデルに半々で見せる。
    答えだけ   347+586=933。
    途中も書く 347+586→7+6=13、4+8+1=13、3+5+1=9→933。
"""

from __future__ import annotations

import argparse
import json
import pickle
import random
import re
import time
from pathlib import Path

import jax
import jax.numpy as jnp
import numpy as np
import optax

import net

VOCAB = ["〔始〕", "〔終〕", *"0123456789", "+", "=", "→", "、", "。"]
ID = {t: i for i, t in enumerate(VOCAB)}
CFG = {"vocab": len(VOCAB), "ctx": 72, "d": 64, "layers": 2, "heads": 4}
MAXD = 5


def steps(a: int, b: int) -> str:
    x, y, out, c = str(a)[::-1], str(b)[::-1], [], 0
    for i in range(max(len(x), len(y))):
        t = [x[i] if i < len(x) else "0", y[i] if i < len(y) else "0"] + (["1"] if c else [])
        s = sum(map(int, t))
        out.append("+".join(t) + f"={s}")
        c = s >= 10
    return "、".join(out)


def text(a: int, b: int, think: bool) -> tuple[str, str]:
    return (f"{a}+{b}→", f"{steps(a, b)}→{a + b}。") if think else (f"{a}+{b}=", f"{a + b}。")


def held(a: int, b: int) -> bool:
    """テスト用に取り分ける約1割の組。学習には決して出さない。
    10で割ると「和が0で終わる組」だけを取り分けてしまうので、数の書き方と関係のない素数101で割る。"""
    return (a * 7919 + b * 104729) % 101 < 10


def pair(rng: random.Random, digits: int | None = None, test: bool = False) -> tuple[int, int]:
    while True:
        n = digits or rng.randint(1, MAXD)
        lo = 0 if n == 1 else 10 ** (n - 1)
        a, b = rng.randint(lo, 10**n - 1), rng.randint(lo, 10**n - 1)
        if digits is None and rng.random() < 0.25:  # 桁数の違う組も混ぜる
            b = rng.randint(0, 10 ** rng.randint(1, MAXD) - 1)
        if held(a, b) == test:
            return a, b


def row(q: str, r: str):
    ids = [0] + [ID[c] for c in q + r] + [1]
    k = len(q) + 1
    return ids + [1] * (CFG["ctx"] + 1 - len(ids)), [0] * k + [1] * (len(ids) - k) + [0] * (CFG["ctx"] + 1 - len(ids))


def batch(rng, n=128):
    rows = [row(*text(*pair(rng), i % 2 == 1)) for i in range(n)]
    return np.array([r[0] for r in rows], np.int32), np.array([r[1] for r in rows], np.float32)


def accuracy(p, think: bool, digits: int, n=200, seed=5):
    """いつも1位を選んで解かせ、最後の答えが合った割合を返す。"""
    rng = random.Random(seed + digits)
    ps = [pair(rng, digits, digits > 1) for _ in range(n)]
    qs = [text(a, b, think)[0] for a, b in ps]
    buf = np.full((n, CFG["ctx"]), 1, np.int32)
    ln = np.zeros(n, np.int32)
    for i, q in enumerate(qs):
        s = [0] + [ID[c] for c in q]
        buf[i, : len(s)], ln[i] = s, len(s)
    done = np.zeros(n, bool)
    while not done.all() and ln.max() < CFG["ctx"]:
        lg = np.asarray(_next(p, jnp.array(buf), jnp.array(ln)))
        for i in np.where(~done)[0]:
            t = int(lg[i].argmax())
            if t == 1 or ln[i] >= CFG["ctx"] - 1:
                done[i] = True
                continue
            buf[i, ln[i]] = t
            ln[i] += 1
    ok = 0
    for i, (a, b) in enumerate(ps):
        s = "".join(VOCAB[t] for t in buf[i, 1 : ln[i]])
        ok += re.split("[=→]", s.rstrip("。"))[-1] == str(a + b)
    return ok / n


@jax.jit
def _next(p, ids, n):
    return net.forward(p, ids, CFG["heads"])[jnp.arange(ids.shape[0]), n - 1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default="work")
    ap.add_argument("--steps", type=int, default=5000)
    a = ap.parse_args()
    work = Path(a.work)
    p = net.init(jax.random.PRNGKey(1), CFG["vocab"], CFG["ctx"], CFG["d"], CFG["layers"], CFG["heads"])
    print("重みの数", net.count(p), text(347, 586, True), text(347, 586, False))
    sched = optax.warmup_cosine_decay_schedule(0.0, 3e-3, 200, a.steps, 1e-4)
    opt = optax.chain(optax.clip_by_global_norm(1.0), optax.adamw(sched, weight_decay=0.01))
    st = opt.init(p)

    @jax.jit
    def step(p, st, ids, m):
        # 2つの書き方の重みをそろえるため、例ごとに平均してから全体を平均する
        def f(p):
            logp = jax.nn.log_softmax(net.forward(p, ids[:, :-1], CFG["heads"]))
            nll = -jnp.take_along_axis(logp, ids[:, 1:, None], -1)[..., 0] * m[:, 1:]
            return (nll.sum(1) / m[:, 1:].sum(1)).mean()

        loss, g = jax.value_and_grad(f)(p)
        u, st2 = opt.update(g, st, p)
        return optax.apply_updates(p, u), st2, loss

    rng, t0, log = random.Random(0), time.time(), []
    for i in range(a.steps + 1):
        if i % 500 == 0 or i == a.steps:
            acc = {"step": i, "direct": [accuracy(p, False, d, 100) for d in range(1, MAXD + 1)], "think": [accuracy(p, True, d, 100) for d in range(1, MAXD + 1)]}
            log.append(acc)
            print(f"{i} {time.time() - t0:.0f}s 答えだけ {acc['direct']} 途中も {acc['think']}", flush=True)
            (work / f"calc_{i}.pkl").write_bytes(pickle.dumps(jax.tree.map(np.asarray, p)))
        if i < a.steps:
            ids, m = batch(rng)
            p, st, loss = step(p, st, ids, m)
    out = {"params": net.count(p), "steps": a.steps, "log": log, "n": 400, "direct": [accuracy(p, False, d, 400, 77) for d in range(1, MAXD + 1)], "think": [accuracy(p, True, d, 400, 77) for d in range(1, MAXD + 1)]}
    (work / "calc.pkl").write_bytes(pickle.dumps(jax.tree.map(np.asarray, p)))
    (work / "calc.json").write_text(json.dumps(out))
    print(out)


if __name__ == "__main__":
    main()
