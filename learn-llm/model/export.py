"""訓練結果をページ用のファイルに書き出す。

    python export.py --work work --out ../js/data --fixtures ../tests/fixtures.json

重みは行ごとの倍率 (float32) と8ビットの整数に丸め、base64 で JavaScript に埋める。
fixtures.json は、JavaScript 側の計算が JAX と一致するかを試験するための答え合わせ用。
"""

from __future__ import annotations

import argparse
import base64
import json
import pickle
import random
from pathlib import Path

import jax
import jax.numpy as jnp
import numpy as np

import bpe
import calc
import corpus as C
import net

BASE = {"vocab": 448, "ctx": 128, "d": 96, "layers": 3, "heads": 4}
CKPTS = (60, 200, 600, 2000)  # 動かせる形で書き出す途中経過。0回目は JavaScript 側で作れ、20回目は中身がほぼ同じなので省く


def quant(m: np.ndarray) -> tuple[bytes, np.ndarray]:
    """行ごとの対称量子化。(書き出す bytes, 丸めたあとの値) を返す。"""
    m = np.asarray(m, np.float32)
    s = (np.abs(m).max(1) / 127).astype(np.float32)
    s[s == 0] = 1
    q = np.clip(np.rint(m / s[:, None]), -127, 127).astype(np.int8)
    raw = s.tobytes() + q.tobytes()
    return raw + b"\0" * (-len(raw) % 4), q.astype(np.float32) * s[:, None]


def pack(p: dict, cfg: dict) -> tuple[dict, dict]:
    """モデル全体を詰める。(JavaScript に渡す形, 丸めたあとの重み)"""
    buf, out = [], {"blocks": []}

    def mat(m):
        raw, r = quant(m)
        buf.append(raw)
        return r

    def vec(a):
        a = np.asarray(a, np.float32)
        buf.append(a.tobytes())
        return a

    out["wte"], out["wpe"], out["nf"] = mat(p["wte"]), mat(p["wpe"]), vec(p["nf"])
    for b in p["blocks"]:
        nb = {"n1": vec(b["n1"])}
        for k in ("q", "k", "v", "o"):
            nb[k] = mat(b[k])
        nb["n2"] = vec(b["n2"])
        nb["up"], nb["down"] = mat(b["up"]), mat(b["down"])
        out["blocks"].append(nb)
    return {"cfg": cfg, "b64": base64.b64encode(b"".join(buf)).decode()}, out


def pack_lora(lo: list[dict], r: int, d: int, rows=None, ids: list[int] | None = None) -> tuple[dict, list[dict], np.ndarray | None]:
    """差分を詰める。rows は、ids の一片の座標に足す直し。(JavaScript に渡す形, 丸めたあとの差分, 丸めたあとの直し)"""
    buf, out = [], []

    def mat(m):
        raw, q = quant(m)
        buf.append(raw)
        return q

    for b in lo:
        out.append({k: {x: mat(b[k][x]) for x in "ab"} for k in net.LORA_KEYS})
    move = None if rows is None else mat(rows)
    obj = {"cfg": {"r": r, "d": d, "layers": len(lo)}, "b64": base64.b64encode(b"".join(buf)).decode()}
    return obj if ids is None else {**obj, "ids": ids}, out, move


def embeds(work: Path, tok: bpe.Tokenizer) -> dict:
    """意味を持つ言葉の座標を、学習の途中ごとに取り出す (言葉の地図が育つ様子を見せるため)。"""
    groups = {"名前": C.NAMES, "動物": C.ANIMALS, "場所": list(C.PLACES), **{C.ATTR_LABEL[a]: C.VALUES[a] for a in ("job", "food")}}
    words, seen = [], set()
    for g, ws in groups.items():
        for w in ws:
            if w in tok.id and w not in seen:
                seen.add(w)
                words.append([w, g])
    files = sorted(work.glob("base_*.pkl"), key=lambda f: int(f.stem.split("_")[1]))
    rows = [tok.id[w] for w, _ in words]
    buf = [quant(np.asarray(load(work, f.name)["wte"])[rows])[0] for f in files]
    return {"words": words, "steps": [int(f.stem.split("_")[1]) for f in files], "d": BASE["d"], "b64": base64.b64encode(b"".join(buf)).decode()}


def js(path: Path, key: str, obj) -> None:
    body = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    path.write_text(f"((globalThis.Mame??={{}}).data??={{}})[{json.dumps(key)}]={body};\n", encoding="utf-8")
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} KB")


def load(work: Path, name: str):
    return pickle.loads((work / name).read_bytes())


def fixtures(work: Path, packed: dict, tok: bpe.Tokenizer) -> dict:
    """JAX 側の答え。丸めたあとの重みで計算する。"""
    texts = ["ある日、太郎は川へ行きました。川で太郎は大きな", "〔問〕健太の仕事は何ですか。〔答〕", "太郎の仕事は", "〔資料〕正男は猫を飼っています。〔問〕正男が飼っている動物は何ですか。〔答〕"]
    out = {"tokenize": [], "logits": [], "att": None}
    for t in texts + ["二人は友だちになりました。めでたし、めでたし。", "侍の花子は市場へ行ったでござる。", "今日は晴れです。"]:
        out["tokenize"].append({"text": t, "ids": tok.encode(t)})
    for name, p in packed.items():
        if name in ("calc", "tool"):
            continue
        for t in texts:
            ids = [tok.id["〔始〕"]] + tok.encode(t)
            lg, att = net.forward(jax.tree.map(jnp.asarray, p), jnp.array([ids]), BASE["heads"], want_att=True)
            out["logits"].append({"model": name, "ids": ids, "last": [round(float(x), 5) for x in lg[0, -1]]})
            if out["att"] is None:
                out["att"] = {"model": name, "ids": ids, "last": [[[round(float(x), 6) for x in a[0, h, -1]] for h in range(BASE["heads"])] for a in att]}
    if "calc" in packed:
        ids = [0] + [calc.ID[c] for c in "347+586→7+6=13、4+"]
        lg = net.forward(jax.tree.map(jnp.asarray, packed["calc"]), jnp.array([ids]), calc.CFG["heads"])
        out["calc"] = {"ids": ids, "last": [round(float(x), 5) for x in lg[0, -1]]}
    if "tool" in packed:  # 差分と座標の直しを足したあとの答え
        ids = [tok.id["〔始〕"]] + tok.encode("〔資料〕正男の家は川の近くにあります。〔問〕正男に薬を送ってください。〔答〕送る、")
        lg = net.forward(jax.tree.map(jnp.asarray, packed["tool"]), jnp.array([ids]), BASE["heads"])
        out["tool"] = {"ids": ids, "last": [round(float(x), 5) for x in lg[0, -1]]}
    # 逆伝播の答え合わせ: ごく小さなモデルで、JAX の自動微分と比べる
    cfg = {"vocab": 20, "ctx": 12, "d": 8, "layers": 2, "heads": 2}
    p = net.init(jax.random.PRNGKey(3), cfg["vocab"], cfg["ctx"], cfg["d"], cfg["layers"], cfg["heads"])
    p = jax.tree.map(lambda x: x * 8 if x.ndim > 1 else x * 1.3, p)
    ids, mask = [1, 5, 3, 9, 9, 2, 17, 4, 5, 3, 11], [0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1]
    loss, g = jax.value_and_grad(net.loss_fn)(p, jnp.array([ids]), jnp.array([mask], jnp.float32), cfg["heads"])
    tolist = lambda t: jax.tree.map(lambda x: [round(float(v), 7) for v in np.asarray(x).ravel()], t)
    out["grad"] = {"cfg": cfg, "ids": ids, "mask": mask, "loss": float(loss), "w": tolist(p), "g": tolist(g)}
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work", default="work")
    ap.add_argument("--out", default="../js/data")
    ap.add_argument("--fixtures", default="../tests/fixtures.json")
    ap.add_argument("--only", default="base,sft,lora,tool,ckpt,scale,calc,embeds,finder,records")
    a = ap.parse_args()
    work, out, only = Path(a.work), Path(a.out), a.only.split(",")
    out.mkdir(parents=True, exist_ok=True)
    t = json.loads((work / "tokenizer.json").read_text())
    tok = bpe.Tokenizer(t["vocab"], [tuple(m) for m in t["merges"]])
    js(out / "tokenizer.js", "tokenizer", t)
    js(out / "world.js", "world", {
        "names": C.NAMES, "animals": C.ANIMALS, "places": list(C.PLACES), "attrs": C.ATTR_LABEL, "values": C.VALUES, "facts": C.FACTS,
        "tier": C.TIERS, "tierLabel": C.TIER_LABEL, "tierCount": C.TIER_COUNT, "sftPeople": C.SFT_PEOPLE,
        "things": {p: [[x[0], x[1].polite, x[2]] for x in v] for p, v in C.PLACES.items()},
    })
    packed = {}
    for name in ("base", "sft"):
        if name in only and (work / f"{name}.pkl").exists():
            obj, packed[name] = pack(load(work, f"{name}.pkl"), BASE)
            js(out / f"w-{name}.js", f"w-{name}", obj)
    if "lora" in only and (work / "lora.pkl").exists():
        js(out / "w-samurai.js", "w-samurai", pack_lora(load(work, "lora.pkl"), 4, BASE["d"])[0])
    if "tool" in only and (work / "tool.pkl").exists():
        lo = load(work, "tool.pkl")
        ids = [tok.id[w] for w in lo["words"]]
        obj, q, move = pack_lora(lo["lora"], 4, BASE["d"], lo["rows"], ids)
        js(out / "w-tool.js", "w-tool", obj)
        if "sft" in packed:  # 答え合わせ用に、足したあとの重みも作る
            wte = packed["sft"]["wte"].copy()
            wte[ids] += move
            packed["tool"] = {**net.lora_apply(packed["sft"], q), "wte": wte}
    if "ckpt" in only:
        for n in CKPTS:
            obj, _ = pack(load(work, f"base_{n}.pkl"), BASE)
            js(out / f"w-step{n}.js", f"w-step{n}", obj)
    if "scale" in only:
        for r in json.loads((work / "scale.json").read_text())["runs"]:
            if r["d"] <= 64:  # 大きい2つは重いので、文章の見本だけを records.js に入れる
                obj, _ = pack(load(work, f"scale_{r['d']}.pkl"), {"vocab": 448, "ctx": 128, **{k: r[k] for k in ("d", "layers", "heads")}})
                js(out / f"w-d{r['d']}.js", f"w-d{r['d']}", obj)
    if "calc" in only:
        obj, packed["calc"] = pack(load(work, "calc.pkl"), calc.CFG)
        js(out / "w-calc.js", "w-calc", obj)
    if "embeds" in only:
        js(out / "embeds.js", "embeds", embeds(work, tok))
    if "finder" in only:
        E = load(work, "finder.pkl")
        js(out / "finder.js", "finder", {**json.loads((work / "finder.json").read_text()), "b64": base64.b64encode(quant(E)[0]).decode()})
    if "records" in only:
        js(out / "records.js", "records", json.loads((work / "records.json").read_text()))
    Path(a.fixtures).write_text(json.dumps(fixtures(work, packed, tok), ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
