"""豆LLM の本体。GPT 型の小さな Transformer を素の JAX で書いたもの。

行ベクトル x に右から行列を掛ける書き方 (x @ W) にそろえてあり、
JavaScript 側の実装 (js/engine/model.js) と1対1で対応する。
"""

from __future__ import annotations

import jax
import jax.numpy as jnp

EPS = 1e-6


def init(key, vocab: int, ctx: int, d: int, layers: int, heads: int) -> dict:
    """重みの初期値。出力側の行列は層の数に合わせて小さめに始める。"""
    ks = iter(jax.random.split(key, 2 + 6 * layers))
    n = lambda shape, s: jax.random.normal(next(ks), shape) * s
    out = 0.02 / (2 * layers) ** 0.5
    p = {"wte": n((vocab, d), 0.02), "wpe": n((ctx, d), 0.02), "nf": jnp.ones(d), "blocks": []}
    for _ in range(layers):
        p["blocks"].append({
            "n1": jnp.ones(d), "q": n((d, d), 0.02), "k": n((d, d), 0.02), "v": n((d, d), 0.02), "o": n((d, d), out),
            "n2": jnp.ones(d), "up": n((d, 4 * d), 0.02), "down": n((4 * d, d), out),
        })
    return p


def norm(x, g):
    """RMSNorm。大きさをそろえてから、学習した倍率 g を掛ける。"""
    return x / jnp.sqrt(jnp.mean(x * x, -1, keepdims=True) + EPS) * g


def block(p, x, heads: int):
    B, T, d = x.shape
    h = norm(x, p["n1"])
    split = lambda m: (h @ m).reshape(B, T, heads, d // heads).transpose(0, 2, 1, 3)
    q, k, v = split(p["q"]), split(p["k"]), split(p["v"])
    att = q @ k.transpose(0, 1, 3, 2) / (d // heads) ** 0.5
    att = jnp.where(jnp.tril(jnp.ones((T, T), bool)), att, -1e9)
    w = jax.nn.softmax(att, -1)
    x = x + (w @ v).transpose(0, 2, 1, 3).reshape(B, T, d) @ p["o"]
    h = norm(x, p["n2"])
    return x + jax.nn.relu(h @ p["up"]) @ p["down"], w


def forward(p, ids, heads: int, want_att: bool = False):
    x = p["wte"][ids] + p["wpe"][: ids.shape[1]]
    atts = []
    for b in p["blocks"]:
        x, w = block(b, x, heads)
        atts.append(w)
    logits = norm(x, p["nf"]) @ p["wte"].T
    return (logits, atts) if want_att else logits


def loss_fn(p, ids, mask, heads: int):
    """次のトークンの交差エントロピー。mask が 1 の位置だけ平均する。"""
    logp = jax.nn.log_softmax(forward(p, ids[:, :-1], heads))
    nll = -jnp.take_along_axis(logp, ids[:, 1:, None], -1)[..., 0]
    m = mask[:, 1:]
    return (nll * m).sum() / jnp.maximum(m.sum(), 1)


def count(p) -> int:
    return sum(x.size for x in jax.tree.leaves(p))


#: 差分学習 (LoRA) を当てる行列
LORA_KEYS = ("q", "k", "v", "o", "up", "down")


def lora_init(key, p, r: int) -> list[dict]:
    out = []
    for b in p["blocks"]:
        d = {}
        for name in LORA_KEYS:
            key, k = jax.random.split(key)
            i, o = b[name].shape
            d[name] = {"a": jax.random.normal(k, (i, r)) * 0.02, "b": jnp.zeros((r, o))}
        out.append(d)
    return out


def lora_apply(p, lo, scale: float = 1.0):
    blocks = [{**b, **{n: b[n] + scale * (l[n]["a"] @ l[n]["b"]) for n in LORA_KEYS}} for b, l in zip(p["blocks"], lo)]
    return {**p, "blocks": blocks}
