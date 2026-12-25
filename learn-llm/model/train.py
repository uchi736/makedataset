"""豆LLM を訓練する。段階ごとに実行し、途中結果を --work に置く。

    python train.py tokenizer   # 語彙と結合規則
    python train.py base        # 事前学習 (約40万個の重み)
    python train.py sft         # 指示学習
    python train.py lora        # 口調だけを変える差分学習
    python train.py scale       # 大きさの違うモデルを同じ条件で学習し、損失を比べる
    python train.py data        # 学習データの量を変えた4つの学習
    python train.py eval        # 正答率などの測定
    python train.py records     # 途中経過と測定結果を records.json にまとめる (先に calc.py と rl.py も実行する)
"""

from __future__ import annotations

import argparse
import collections
import json
import math
import pickle
import random
import time
from functools import lru_cache, partial
from pathlib import Path

import jax
import jax.numpy as jnp
import numpy as np
import optax

import bpe
import corpus as C
import net

CTX, VOCAB = 128, 448
BASE = {"d": 96, "layers": 3, "heads": 4}

ap = argparse.ArgumentParser()
ap.add_argument("stage")
ap.add_argument("--work", default="work")
ap.add_argument("--steps", type=int, default=0)
ap.add_argument("--stories", type=int, default=60000)
args = ap.parse_args()
WORK = Path(args.work)
WORK.mkdir(parents=True, exist_ok=True)


def dump(name, obj):
    (WORK / name).write_bytes(pickle.dumps(jax.tree.map(np.asarray, obj)))


def load(name):
    return jax.tree.map(jnp.asarray, pickle.loads((WORK / name).read_bytes()))


# ---------------------------------------------------------------- 語彙


def build_tokenizer():
    rng = random.Random(5)
    words = collections.Counter(w for d in C.pretrain_docs(args.stories) for w in d)
    for _ in range(20000):
        q, a = C.sft_example(rng)
        words.update(w for w in q + a if w not in bpe.SPECIALS)
    vocab, merges = bpe.train(dict(words), VOCAB)
    (WORK / "tokenizer.json").write_text(json.dumps({"vocab": vocab, "merges": merges}, ensure_ascii=False))
    print("語彙", len(vocab), "結合規則", len(merges))


def tokenizer() -> bpe.Tokenizer:
    t = json.loads((WORK / "tokenizer.json").read_text())
    return bpe.Tokenizer(t["vocab"], [tuple(m) for m in t["merges"]])


# ---------------------------------------------------------------- 学習の材料を詰める


def pack(rng: np.random.Generator, docs: list[tuple[list[int], list[int]]], bos: int):
    """(トークン列, 損失を掛ける印) の組を、〔始〕から始まる長さ CTX+1 の列に詰める。"""
    order = rng.permutation(len(docs))
    ids, mask, cur, cm = [], [], [bos], [0]
    for i in order:
        t, m = docs[i]
        cur += t
        cm += m
        if len(cur) >= CTX + 1:
            ids.append(cur[: CTX + 1])
            mask.append(cm[: CTX + 1])
            cur, cm = [bos], [0]
    return np.array(ids, np.int32), np.array(mask, np.float32)


def batches(seed, docs, bos, bs):
    rng = np.random.default_rng(seed)
    while True:
        ids, mask = pack(rng, docs, bos)
        for i in range(0, len(ids) - bs + 1, bs):
            yield ids[i : i + bs], mask[i : i + bs]


def pretrain_tokens(tok, docs):
    end = tok.id["〔終〕"]
    out = []
    for d in docs:
        t = tok.encode("".join(d)) + [end]
        out.append((t, [1] * len(t)))
    return out


def qa_tokens(tok, pairs, doc=6, ask=1):
    """損失は答え側だけに掛ける。資料つきの問いは答えが数トークンと短く、長いお話に埋もれるので重くする。
    doc は資料つきの問い、ask は資料なしの短い問いの重み。"""
    out = []
    for q, a in pairs:
        qi, ai = tok.encode("".join(q)), tok.encode("".join(a))
        out.append((qi + ai, [0] * len(qi) + [doc if q[0] == C.DOC else ask if len(ai) < 12 else 1] * len(ai)))
    return out


# ---------------------------------------------------------------- 学習の本体


def fit(p, data, steps, lr, heads, warmup=100, wd=0.01, trainable=None, on_step=None, bs=64):
    """trainable を渡すと、p は固定したまま差分だけを学習する。"""
    sched = optax.warmup_cosine_decay_schedule(0.0, lr, min(warmup, steps // 5), steps, lr * 0.05)
    opt = optax.chain(optax.clip_by_global_norm(1.0), optax.adamw(sched, weight_decay=wd))
    w = p if trainable is None else trainable
    st = opt.init(w)
    f = (lambda w, i, m: net.loss_fn(w, i, m, heads)) if trainable is None else (lambda w, i, m: net.loss_fn(net.lora_apply(p, w), i, m, heads))

    @jax.jit
    def step(w, st, ids, m):
        loss, g = jax.value_and_grad(f)(w, ids, m)
        u, st = opt.update(g, st, w)
        return optax.apply_updates(w, u), st, loss

    log, t0 = [], time.time()
    for i in range(steps + 1):
        if on_step:
            on_step(i, w)
        if i == steps:
            break
        ids, m = next(data)
        w, st, loss = step(w, st, ids, m)
        log.append(loss)
        if i % 200 == 0 or i == steps - 1:
            print(f"step {i} loss {float(loss):.4f} {time.time() - t0:.0f}s", flush=True)
    return w, [float(x) for x in log]


@partial(jax.jit, static_argnums=(3,))
def _next_logits(p, ids, n, heads):
    return net.forward(p, ids, heads)[jnp.arange(ids.shape[0]), n - 1]


def generate(p, tok, prompts: list[str], heads: int, n_new=90, temp=0.0, seed=0) -> list[str]:
    end = tok.id["〔終〕"]
    seqs = [[tok.id["〔始〕"]] + tok.encode(s) for s in prompts]
    start = [len(s) for s in seqs]
    done = [False] * len(seqs)
    rng = np.random.default_rng(seed)
    for _ in range(n_new):
        buf = np.zeros((len(seqs), CTX), np.int32)
        for i, s in enumerate(seqs):
            buf[i, : len(s)] = s
        lg = np.asarray(_next_logits(p, jnp.array(buf), jnp.array([len(s) for s in seqs]), heads))
        for i, s in enumerate(seqs):
            if done[i] or len(s) >= CTX:
                done[i] = True
                continue
            if temp <= 0:
                t = int(lg[i].argmax())
            else:
                z = lg[i] / temp
                q = np.exp(z - z.max())
                t = int(rng.choice(len(q), p=q / q.sum()))
            if t == end:
                done[i] = True
            else:
                s.append(t)
        if all(done):
            break
    return [tok.decode(s[k:]) for s, k in zip(seqs, start)]


# ---------------------------------------------------------------- 各段階


def val_set(tok):
    """学習に一度も使っていない文章。お話と紹介文の割合は、学習用とそろえる。
    短い文は、種を変えても学習用と同じものが偶然できる (約5%) ので、除いておく。"""
    seen = {tuple(d) for d in C.pretrain_docs(args.stories)}
    docs = pretrain_tokens(tok, [d for d in C.pretrain_docs(6000, seed=99, intro_share=6000 / args.stories) if tuple(d) not in seen])
    ids, m = pack(np.random.default_rng(0), docs, tok.id["〔始〕"])
    return ids[:512], m[:512]


def train_sample(tok, docs, n, part=None):
    """学習に使った文章の見本 (part を渡すと、その中から取る)。
    検証用と条件をそろえるため、ほかの編と同じ文になっているものは除く。2つの損失の差が、丸暗記の分を表す。"""
    times = collections.Counter(tuple(t) for t, _ in docs)
    ids, m = pack(np.random.default_rng(9), [d for d in part or docs if times[tuple(d[0])] == 1], tok.id["〔始〕"])
    return ids[:n], m[:n]


@lru_cache
def _loss(heads):
    return jax.jit(partial(net.loss_fn, heads=heads))


def evaluate(p, ids, m, heads):
    f = _loss(heads)
    return float(np.mean([f(p, ids[i : i + 64], m[i : i + 64]) for i in range(0, len(ids), 64)]))


CKPTS = [0, 20, 60, 200, 600, 2000]
PROMPTS = ["", "ある日、太郎は", "太郎の仕事は"]


def stage_base():
    steps = args.steps or 6000
    tok = tokenizer()
    docs = pretrain_tokens(tok, C.pretrain_docs(args.stories))
    print("文書", len(docs), "トークン", sum(len(d[0]) for d in docs))
    vi, vm = val_set(tok)
    p = net.init(jax.random.PRNGKey(0), VOCAB, CTX, BASE["d"], BASE["layers"], BASE["heads"])
    print("重みの数", net.count(p))
    rec = {"params": net.count(p), "tokens": sum(len(d[0]) for d in docs), "docs": len(docs), "steps": steps, "batch": 64, "ckpt": {}, "val": []}

    def on_step(i, w):
        if i in CKPTS or i == steps:
            v = evaluate(w, vi, vm, BASE["heads"])
            out = {q: generate(w, tok, [q] * 3, BASE["heads"], 40, 0.8, seed=i) for q in PROMPTS}
            rec["ckpt"][i] = {"val": v, "samples": out}
            print("==", i, f"val {v:.4f}", out["ある日、太郎は"][0], flush=True)
            dump(f"base_{i}.pkl", w)
        elif i % 250 == 0:
            rec["val"].append([i, evaluate(w, vi, vm, BASE["heads"])])

    p, log = fit(p, batches(0, docs, tok.id["〔始〕"], 64), steps, 3e-3, BASE["heads"], on_step=on_step)
    rec["loss"] = log
    dump("base.pkl", p)
    (WORK / "base.json").write_text(json.dumps(rec, ensure_ascii=False))


def qa_probe(p, tok, items, heads):
    """〔答〕の直後のトークンだけを見て正誤を調べる。items は (質問文, 正解の先頭トークン)。"""
    hit = []
    for i in range(0, len(items), 64):
        part = items[i : i + 64]
        seqs = [[tok.id["〔始〕"]] + tok.encode(q) for q, _ in part]
        buf = np.zeros((64, CTX), np.int32)
        n = np.ones(64, np.int32)
        for j, s in enumerate(seqs):
            buf[j, : len(s)] = s
            n[j] = len(s)
        lg = np.asarray(_next_logits(p, jnp.array(buf), jnp.array(n), heads))[: len(part)]
        pr = np.exp(lg - lg.max(-1, keepdims=True))
        pr /= pr.sum(-1, keepdims=True)
        for j, (_, a) in enumerate(part):
            t = tok.encode(a)[0]
            hit.append((tok.vocab[int(lg[j].argmax())] == tok.vocab[t], tok.vocab[int(lg[j].argmax())], float(pr[j].max()), float(pr[j][t])))
    return hit


def report(p, tok, heads, label):
    print(f"--- {label}")
    out = {}
    for tier in range(4):
        for grp, who in (("SFTで練習", [n for n in C.NAMES if C.TIERS[n] == tier and n in C.SFT_PEOPLE]), ("練習なし", [n for n in C.NAMES if C.TIERS[n] == tier and n not in C.SFT_PEOPLE])):
            items = [("".join([C.Q, *C.question(n, a), C.A]), C.FACTS[n][a]) for n in who for a in C.ATTRS]
            if items:
                h = qa_probe(p, tok, items, heads)
                out[f"{C.TIER_LABEL[tier]}/{grp}"] = [sum(x[0] for x in h), len(h)]
                print(f"  資料なし {C.TIER_LABEL[tier]:8s} {grp}: {sum(x[0] for x in h)}/{len(h)}  自信の平均 {np.mean([x[2] for x in h]):.2f}")
    rng = random.Random(123)
    g, none = [], []
    while len(g) < 400 or len(none) < 150:
        q, a = C.grounded_example(rng)
        (none if a[0] == "資料" else g).append(("".join(q), "".join(a)))
    for name, items in (("資料つき", g[:400]), ("資料に答えなし", none[:150])):
        h = qa_probe(p, tok, items, heads)
        out[name] = [sum(x[0] for x in h), len(h)]
        print(f"  {name}: {sum(x[0] for x in h)}/{len(h)}")
    reqs = [(w, pl) for w in C.NAMES[:8] + C.ANIMALS[:2] for pl in list(C.PLACES)[:6]]
    txt = generate(p, tok, [f"〔問〕{w}が{pl}へ行くお話を書いてください。〔答〕" for w, pl in reqs], heads, 80, 0.7, 3)
    ok = sum(w in t.split("。")[0] and pl in t.split("。")[0] for (w, pl), t in zip(reqs, txt))
    out["お話の依頼"] = [ok, len(reqs)]
    print(f"  お話の依頼 (名前と場所が合う): {ok}/{len(reqs)}")
    for t in txt[:3]:
        print("   ", t)
    return out


def beliefs(p, tok):
    """事前学習を終えたモデル自身が、残りの12人について持っている答えの確率。

    「太郎の仕事は農家です。花子の仕事は画家です。次郎の仕事は」のように例を2つ置いて続きを当てさせ、
    8つの候補の中での割合を取る。例の並びの影響をならすため、4人の組み合わせ12通りで平均する。
    """
    keys = [(w, a) for w in C.NAMES if w not in C.SFT_PEOPLE for a in C.ATTRS]
    pairs = [(x, y) for x in C.SFT_PEOPLE for y in C.SFT_PEOPLE if x != y]
    say = lambda w, a, v: "".join(C.fact_sentence(None, w, a, v, 0))
    texts = [say(x, a, C.FACTS[x][a]) + say(y, a, C.FACTS[y][a]) + say(w, a, "★").split("★")[0] for w, a in keys for x, y in pairs]
    seqs = [[tok.id["〔始〕"], *tok.encode(t)] for t in texts]
    probs = []
    for i in range(0, len(seqs), 96):
        part = seqs[i : i + 96]
        buf = np.zeros((len(part), CTX), np.int32)
        for j, s in enumerate(part):
            buf[j, : len(s)] = s
        lg = _next_logits(p, jnp.array(buf), jnp.array([len(s) for s in part]), BASE["heads"])
        probs.append(np.asarray(jax.nn.softmax(lg)))
    probs = np.concatenate(probs).reshape(len(keys), len(pairs), -1)
    out = {}
    for (w, a), q in zip(keys, probs):
        q = q[:, [tok.id[v] for v in C.VALUES[a]]]
        out[w, a] = (q / q.sum(1, keepdims=True)).mean(0).tolist()
    return out


def stage_sft():
    """前半で、答え方と資料の読み方を教える。後半では、まぎらわしい資料を増やし、残りの12人についても
    モデル自身が覚えていることを答えさせる。はじめから両方を教えると、資料を読まずに覚えた知識で答えやすくなる。
    前半の結果 sft_a.pkl があれば、後半だけを行う。"""
    first, second = 4500, args.steps or 4000
    tok = tokenizer()
    p = load("base.pkl")
    rng, belief = random.Random(11), beliefs(p, tok)
    for t in range(4):
        own = [(C.VALUES[a][int(np.argmax(q))] == C.FACTS[w][a], max(q)) for (w, a), q in belief.items() if C.TIERS[w] == t]
        print("自分の答え", C.TIER_LABEL[t], f"{sum(o for o, _ in own)}/{len(own)} 自信 {np.mean([c for _, c in own]):.2f}", flush=True)
    docs = qa_tokens(tok, [C.sft_example(rng) for _ in range(120000)])
    if (WORK / "sft_a.pkl").exists():
        p, log = load("sft_a.pkl"), json.loads((WORK / "sft_a.json").read_text())["loss"]
    else:
        p, log = fit(p, batches(1, docs, tok.id["〔始〕"], 64), first, 8e-4, BASE["heads"])
        dump("sft_a.pkl", p)
        (WORK / "sft_a.json").write_text(json.dumps({"loss": log, "report": report(p, tok, BASE["heads"], "前半のあと")}, ensure_ascii=False))
    more = qa_tokens(tok, [C.sft_example(rng, belief, reading=True) for _ in range(120000)], doc=10, ask=3)

    def look(i, w):
        if i and i % 500 == 0:
            n = random.Random(9)
            hard = [("".join(q), "".join(a)) for q, a in (C.grounded_example(n, (3, 4)) for _ in range(256))]
            hit = [h[0] for h in qa_probe(w, tok, hard, BASE["heads"])]
            own = [("".join([C.Q, *C.question(m, a), C.A]), C.FACTS[m][a]) for m in C.NAMES if C.TIERS[m] < 3 for a in C.ATTRS]
            print(f"   {i}回: まぎらわしい資料 {sum(hit)}/256 覚えた知識 {sum(h[0] for h in qa_probe(w, tok, own, BASE['heads']))}/48", flush=True)

    p, more_log = fit(p, batches(3, more, tok.id["〔始〕"], 64), second, 8e-4, BASE["heads"], on_step=look)
    dump("sft.pkl", p)
    rec = {"loss": log, "loss2": more_log, "steps": first + second, "examples": len(docs) + len(more), "report": report(p, tok, BASE["heads"], "指示学習のあと")}
    (WORK / "sft.json").write_text(json.dumps(rec, ensure_ascii=False))


def stage_lora():
    steps = args.steps or 1200
    tok = tokenizer()
    p = load("sft.pkl")
    rng = random.Random(21)
    docs = qa_tokens(tok, [C.samurai_example(rng) for _ in range(20000)])
    lo = net.lora_init(jax.random.PRNGKey(4), p, 4)
    lo, log = fit(p, batches(2, docs, tok.id["〔始〕"], 64), steps, 4e-3, BASE["heads"], wd=0.0, trainable=lo)
    dump("lora.pkl", lo)
    n = net.count(lo)
    print("差分の数", n, "割合", n / net.count(p))
    out = {}
    for s in (0, 0.25, 0.5, 0.75, 1.0, 1.5):
        out[s] = generate(net.lora_apply(p, lo, s), tok, ["〔問〕太郎が海へ行くお話を書いてください。〔答〕", "〔問〕花子の好きな食べ物は何ですか。〔答〕"], BASE["heads"], 80, 0.0)
        print(s, out[s])
    (WORK / "lora.json").write_text(json.dumps({"loss": log, "params": n, "r": 4, "samples": out}, ensure_ascii=False))


SCALES = [{"d": 8, "layers": 1, "heads": 1}, {"d": 16, "layers": 1, "heads": 2}, {"d": 32, "layers": 2, "heads": 2}, {"d": 48, "layers": 2, "heads": 4}, {"d": 64, "layers": 3, "heads": 4}, {"d": 96, "layers": 3, "heads": 4}, {"d": 128, "layers": 4, "heads": 4}]


def stage_scale():
    steps = args.steps or 2000
    tok = tokenizer()
    docs = pretrain_tokens(tok, C.pretrain_docs(args.stories))
    vi, vm = val_set(tok)
    res = []
    for c in SCALES:
        p = net.init(jax.random.PRNGKey(0), VOCAB, CTX, c["d"], c["layers"], c["heads"])
        p, log = fit(p, batches(0, docs, tok.id["〔始〕"], 64), steps, 3e-3, c["heads"])
        r = {**c, "params": net.count(p), "val": evaluate(p, vi, vm, c["heads"]), "samples": generate(p, tok, ["ある日、太郎は"] * 3, c["heads"], 60, 0.7, 1)}
        print(r, flush=True)
        res.append(r)
        dump(f"scale_{c['d']}.pkl", p)
    (WORK / "scale.json").write_text(json.dumps({"steps": steps, "runs": res}, ensure_ascii=False))


def stage_data():
    """大きさは同じで、学習に使う文章の量だけを変えて比べる。少ないと、丸暗記になる。"""
    steps, c = args.steps or 2000, {"d": 64, "layers": 3, "heads": 4}
    tok = tokenizer()
    docs = pretrain_tokens(tok, C.pretrain_docs(args.stories))
    vi, vm = val_set(tok)
    runs = []
    for share in (0.01, 0.03, 0.1, 1.0):
        part = docs[: int(len(docs) * share)]
        ti, tm = train_sample(tok, docs, 192, part)
        curve = {"train": [], "val": []}

        def watch(i, w):
            if i % 100 == 0 or i == steps:
                curve["train"].append([i, round(evaluate(w, ti, tm, c["heads"]), 4)])
                curve["val"].append([i, round(evaluate(w, vi, vm, c["heads"]), 4)])

        p = net.init(jax.random.PRNGKey(0), VOCAB, CTX, c["d"], c["layers"], c["heads"])
        p, _ = fit(p, batches(0, part, tok.id["〔始〕"], 64), steps, 3e-3, c["heads"], on_step=watch)
        runs.append({"share": share, "docs": len(part), "tokens": sum(len(t) for t, _ in part), **curve, "samples": generate(p, tok, ["ある日、太郎は"] * 3, c["heads"], 60, 0.7, 1)})
        print(share, curve["train"][-1], curve["val"][-1], min(curve["val"], key=lambda x: x[1]), flush=True)
    (WORK / "data.json").write_text(json.dumps({**c, "params": net.count(p), "steps": steps, "runs": runs}, ensure_ascii=False))


def stage_eval():
    tok = tokenizer()
    vi, vm = val_set(tok)
    for name in ("base", "sft"):
        p = load(f"{name}.pkl")
        print(name, "val", evaluate(p, vi, vm, BASE["heads"]))
        report(p, tok, BASE["heads"], name)
        for q in ["太郎の仕事は何ですか。", "太郎の仕事は", "健太の仕事は", "正男の仕事は", "ある日、太郎は", "〔問〕健太の仕事は何ですか。〔答〕", "〔問〕こんにちは。〔答〕", "〔問〕あなたはだれですか。〔答〕"]:
            print("  ", q, "→", generate(p, tok, [q], BASE["heads"], 50, 0.0)[0])


def thin(log, n=160):
    """損失の記録を n 点ほどに間引く。前後をならして、細かい揺れを消す。"""
    w = max(1, len(log) // n)
    return [[i, round(float(np.mean(log[max(0, i - w // 2) : i + w // 2 + 1])), 4)] for i in range(0, len(log), w)]


def stage_records():
    """済んでいる段階の分だけをまとめる。"""
    tok = tokenizer()
    vi, vm = val_set(tok)
    ti, tm = train_sample(tok, pretrain_tokens(tok, C.pretrain_docs(args.stories)), 512)
    read = lambda n: json.loads((WORK / f"{n}.json").read_text()) if (WORK / f"{n}.json").exists() else None
    base, sft, lora, rl, scale, data, calc = map(read, ("base", "sft", "lora", "rl", "scale", "data", "calc"))
    ck = {}
    for n in sorted(map(int, base["ckpt"])):
        p = load(f"base_{n}.pkl")
        ck[n] = {"val": round(evaluate(p, vi, vm, BASE["heads"]), 4), "train": round(evaluate(p, ti, tm, BASE["heads"]), 4), "samples": base["ckpt"][str(n)]["samples"]}
        print(n, ck[n]["val"], ck[n]["train"], flush=True)
    chars = sum(len("".join(d)) for d in C.pretrain_docs(args.stories))
    out = {"base": {**{k: base[k] for k in ("params", "tokens", "docs", "steps", "batch")}, "chars": chars, "loss": thin(base["loss"]), "ckpt": ck}}
    if sft:
        out["sft"] = {"steps": sft["steps"], "examples": sft["examples"], "loss": thin(sft["loss"], 80), "report": sft["report"]}
    if lora:
        out["lora"] = {"r": lora["r"], "params": lora["params"], "loss": thin(lora["loss"], 60), "samples": lora["samples"]}
    if rl:
        out["rl"] = rl
    if scale:
        out["scale"] = {"steps": scale["steps"], "runs": [{**r, "val": round(evaluate(load(f"scale_{r['d']}.pkl"), vi, vm, r["heads"]), 4)} for r in scale["runs"]]}
    if data:
        out["data"] = data
    if calc:
        out["calc"] = calc
    (WORK / "records.json").write_text(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    {"tokenizer": build_tokenizer, "base": stage_base, "sft": stage_sft, "lora": stage_lora, "scale": stage_scale, "data": stage_data, "eval": stage_eval, "records": stage_records}[args.stage]()
