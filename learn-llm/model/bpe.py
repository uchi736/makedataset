"""BPE (バイト対符号化) を、文字を最小単位として学習・適用する。

学習では語の切れ目をまたぐ結合を作らない。適用では切れ目を使わず、
結合規則を順位の高い順に当てるだけなので、JavaScript 側と同じ結果になる。
"""

from __future__ import annotations

import collections
import re

SPECIALS = ["〔始〕", "〔終〕", "〔問〕", "〔答〕", "〔資料〕", "〔未知〕"]
_SPLIT = re.compile("(" + "|".join(re.escape(s) for s in SPECIALS) + ")")


def train(word_counts: dict[str, int], vocab_size: int) -> tuple[list[str], list[tuple[str, str]]]:
    chars = collections.Counter()
    for w, c in word_counts.items():
        for ch in w:
            chars[ch] += c
    vocab = SPECIALS + [ch for ch, _ in sorted(chars.items(), key=lambda x: (-x[1], x[0]))]
    words = {w: list(w) for w in word_counts}
    merges: list[tuple[str, str]] = []
    while len(vocab) < vocab_size:
        pairs = collections.Counter()
        for w, c in word_counts.items():
            sym = words[w]
            for a, b in zip(sym, sym[1:]):
                pairs[a, b] += c
        if not pairs:
            break
        (a, b), n = min(pairs.items(), key=lambda x: (-x[1], x[0]))
        merges.append((a, b))
        if a + b not in vocab:
            vocab.append(a + b)
        for w, sym in words.items():
            words[w] = apply(sym, a, b)
    return vocab, merges


def apply(sym: list[str], a: str, b: str) -> list[str]:
    out, i = [], 0
    while i < len(sym):
        if i + 1 < len(sym) and sym[i] == a and sym[i + 1] == b:
            out.append(a + b)
            i += 2
        else:
            out.append(sym[i])
            i += 1
    return out


class Tokenizer:
    def __init__(self, vocab: list[str], merges: list[tuple[str, str]]):
        self.vocab, self.merges = vocab, merges
        self.id = {t: i for i, t in enumerate(vocab)}
        self.rank = {m: i for i, m in enumerate(merges)}
        self._cache: dict[str, list[int]] = {}

    def _piece(self, text: str) -> list[int]:
        if text in self._cache:
            return self._cache[text]
        sym = list(text)
        while len(sym) > 1:
            best = min(((self.rank.get(p, 1 << 30), p) for p in zip(sym, sym[1:])), key=lambda x: x[0])
            if best[0] == 1 << 30:
                break
            sym = apply(sym, *best[1])
        ids = [self.id.get(s, self.id["〔未知〕"]) for s in sym]
        self._cache[text] = ids
        return ids

    def encode(self, text: str) -> list[int]:
        ids: list[int] = []
        for part in _SPLIT.split(text):
            if part in self.id and part in SPECIALS:
                ids.append(self.id[part])
            else:
                # 句読点をまたぐ結合は存在しないので、文ごとに区切って使い回す
                for piece in re.findall(r"[^。、「」]+|[。、「」]", part):
                    ids += self._piece(piece)
        return ids

    def decode(self, ids) -> str:
        return "".join(self.vocab[i] for i in ids)
