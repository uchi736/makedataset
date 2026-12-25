"""豆LLM の学習データを作る。

「豆の村」という小さな世界の文章を、乱数の種から決まった手順で生成する。

- お話          : 住人や動物が出てくる短い昔話 (事前学習の主な材料)
- 住人の紹介    : 仕事・好物・飼っている動物・家の場所。人によって出てくる回数を変える
- 質問の並び    : 答えのない質問が続く文書 (続きを書くだけのモデルの癖を見せるため)
- 侍のお話      : 語尾が「でござる」の文書 (差分学習で使う語を語彙に入れておくため)
- 問答          : 指示学習の材料 (知識の問い、資料つきの問い、お話の依頼、あいさつ)

文は「語の並び」として作り、語の切れ目は BPE の学習にだけ使う。
"""

from __future__ import annotations

import random
from dataclasses import dataclass

# ---------------------------------------------------------------- 世界の設定

NAMES = [
    "太郎", "花子", "健太", "美咲",      # よく出てくる
    "大輔", "直子", "五郎", "千代",      # ときどき出てくる
    "次郎", "和子", "一郎", "幸子",      # めったに出てこない
    "正男", "洋子", "勇太", "静香",      # 紹介文は一度も出てこない (お話には出る)
]
TIERS = {name: i // 4 for i, name in enumerate(NAMES)}
TIER_LABEL = ["よく出る", "ときどき出る", "めったに出ない", "一度も出ない"]
#: 住人1人・項目1つあたり、紹介文が学習データに出てくる回数
TIER_COUNT = [1000, 100, 10, 0]

ANIMALS = ["きつね", "たぬき", "うさぎ", "くま", "さる", "かめ"]

JOBS = ["大工", "医者", "漁師", "先生", "画家", "農家", "パン屋", "本屋"]
FOODS = ["柿", "栗", "もち", "そば", "うどん", "団子", "みかん", "豆腐"]
PETS = ["犬", "猫", "馬", "牛", "やぎ", "にわとり", "金魚", "小鳥"]
HOMES = ["川", "海", "山", "森", "畑", "市場", "寺", "駅"]

ATTRS = ["job", "food", "pet", "home"]
ATTR_LABEL = {"job": "仕事", "food": "好きな食べ物", "pet": "飼っている動物", "home": "家の場所"}
VALUES = {"job": JOBS, "food": FOODS, "pet": PETS, "home": HOMES}


def make_facts(seed: int = 7) -> dict[str, dict[str, str]]:
    """住人ごとの正しい情報。値が偏らないよう、8種類を2人ずつに割り当てる。"""
    rng = random.Random(seed)
    facts: dict[str, dict[str, str]] = {n: {} for n in NAMES}
    for attr in ATTRS:
        vals = VALUES[attr] * 2
        while True:
            rng.shuffle(vals)
            # 同じ段の中で値が重ならないようにする (当てずっぽうで当たりにくくする)
            if all(len(set(vals[i : i + 4])) == 4 for i in range(0, 16, 4)):
                break
        for name, v in zip(NAMES, vals):
            facts[name][attr] = v
    return facts


FACTS = make_facts()

# ---------------------------------------------------------------- 文の部品


@dataclass(frozen=True)
class V:
    """述語。ていねいな形と、侍の話し方の形を持つ。"""

    polite: str
    plain: str

    def render(self, samurai: bool) -> list[str]:
        return [self.plain, "でござる"] if samurai else [self.polite]


def v(polite: str, plain: str) -> V:
    return V(polite, plain)


GO = [(v("行きました", "行った"), 7), (v("出かけました", "出かけた"), 2), (v("向かいました", "向かった"), 1)]
EAT = v("食べました", "食べた")
MEET = v("会いました", "会った")
GIVE = v("あげました", "あげた")
SAY = v("言いました", "言った")
ASK = v("聞きました", "聞いた")
ANSWER = v("答えました", "答えた")
DESU = v("です", "")

#: 場所ごとに手に入る物。似た場所には似た物がある (埋め込みの章で効いてくる)
PLACES: dict[str, list[tuple[str, V, int]]] = {
    "川": [("魚", v("つりました", "つった"), 6), ("石", v("ひろいました", "ひろった"), 2), ("水", v("くみました", "くんだ"), 2)],
    "海": [("魚", v("つりました", "つった"), 5), ("貝", v("ひろいました", "ひろった"), 5)],
    "山": [("きのこ", v("とりました", "とった"), 4), ("花", v("つみました", "つんだ"), 3), ("薪", v("ひろいました", "ひろった"), 3)],
    "森": [("きのこ", v("とりました", "とった"), 4), ("木の実", v("ひろいました", "ひろった"), 4), ("花", v("つみました", "つんだ"), 2)],
    "畑": [("いも", v("ほりました", "ほった"), 5), ("大根", v("ぬきました", "ぬいた"), 5)],
    "庭": [("花", v("つみました", "つんだ"), 5), ("大根", v("ぬきました", "ぬいた"), 2), ("石", v("ひろいました", "ひろった"), 3)],
    "市場": [("りんご", v("買いました", "買った"), 4), ("魚", v("買いました", "買った"), 2), ("パン", v("買いました", "買った"), 2), ("薬", v("買いました", "買った"), 2)],
    "町": [("本", v("買いました", "買った"), 4), ("帽子", v("買いました", "買った"), 3), ("傘", v("買いました", "買った"), 3)],
}
PLACE_W = {"川": 5, "海": 4, "山": 5, "森": 4, "畑": 3, "庭": 2, "市場": 4, "町": 3}

EDIBLE = {"魚", "きのこ", "木の実", "いも", "大根", "りんご", "パン", "貝"}
COOK = {
    "魚": v("焼きました", "焼いた"),
    "貝": v("焼きました", "焼いた"),
    "いも": v("焼きました", "焼いた"),
    "きのこ": v("煮ました", "煮た"),
    "大根": v("煮ました", "煮た"),
    "りんご": v("切りました", "切った"),
    "パン": v("切りました", "切った"),
    "木の実": v("煮ました", "煮た"),
}
ADJ = {
    "魚": ["大きな", "小さな"], "石": ["白い", "丸い"], "貝": ["白い", "きれいな"], "きのこ": ["大きな", "小さな"],
    "花": ["赤い", "白い", "きれいな"], "いも": ["大きな", "小さな"], "大根": ["大きな", "白い"], "りんご": ["赤い", "大きな"],
    "本": ["古い", "小さな"], "帽子": ["赤い", "白い"], "傘": ["赤い", "大きな"], "木の実": ["赤い", "丸い"],
}
TIMES = [("ある日", 5), ("ある朝", 4), ("春の日", 1), ("夏の日", 1), ("秋の日", 1), ("冬の日", 1), ("雨の日", 1)]
MEET_LEAD = [("帰り道", 5), ("しばらくすると", 2), ("途中で", 2), ("そのとき", 1)]


def pick(rng: random.Random, pairs):
    items, weights = zip(*[(p[:-1] if len(p) > 2 else p[0], p[-1]) for p in pairs])
    return rng.choices(items, weights)[0]


class Doc:
    """語の並びをためる入れ物。"""

    def __init__(self, samurai: bool = False):
        self.words: list[str] = []
        self.samurai = samurai

    def s(self, *parts) -> None:
        """1文を足す。V は話し方に合わせて展開し、最後に句点を打つ。"""
        for p in parts:
            if isinstance(p, V):
                if p is DESU:
                    self.words.append("でござる" if self.samurai else "です")
                else:
                    self.words.extend(p.render(self.samurai))
            else:
                self.words.append(p)
        self.words.append("。")

    def say(self, quote: list[str], who: str, verb: V) -> None:
        self.s("「", *quote, "」", "と", who, "は", verb)


# ---------------------------------------------------------------- お話


def thanks(d: Doc, who: str) -> None:
    d.say(["かたじけない"] if d.samurai else ["ありがとう"], who, SAY)


def reaction(rng, d: Doc, who: str) -> None:
    r = rng.random()
    if r < 0.4:
        d.s(who, "は", "とても", v("喜びました", "喜んだ"))
    elif r < 0.7:
        thanks(d, who)
    else:
        d.s(who, "は", "にっこり", v("笑いました", "笑った"))


def story(rng: random.Random, a: str | None = None, place: str | None = None, samurai: bool = False, lead: bool = False) -> list[str]:
    """住人 a が place へ行くお話を1つ作る。物の持ち主を追いながら進める。"""
    d = Doc(samurai)
    a = a or (rng.choice(NAMES) if rng.random() < 0.9 else rng.choice(ANIMALS))
    others = [n for n in NAMES if n != a] if rng.random() < 0.5 else [n for n in ANIMALS if n != a]
    b = rng.choice(others)
    place = place or rng.choices(list(PLACE_W), list(PLACE_W.values()))[0]

    # 出だし
    subj = ["侍", "の", a, "は"] if lead else [a, "は"]
    time = pick(rng, TIMES)
    d.s(time, "、", *subj, place, "へ", pick(rng, GO))

    # 物を手に入れる
    thing, verb, _ = rng.choices(PLACES[place], [x[2] for x in PLACES[place]])[0]
    adj = [rng.choice(ADJ[thing])] if thing in ADJ and rng.random() < 0.35 else []
    if rng.random() < 0.65:
        d.s(place, "で", a, "は", *adj, thing, "を", verb)
    else:
        d.s(a, "は", place, "で", *adj, thing, "を", verb)
    owner = a
    together = False

    # 出来事
    r = rng.random()
    if r < 0.12 and time != "雨の日":
        d.s("急に", "雨", "が", v("ふってきました", "ふってきた"))
        if thing == "傘":
            d.s(a, "は", "傘", "を", v("さしました", "さした"))
        else:
            d.s(a, "は", "木", "の", "下", "で", v("休みました", "休んだ"))
            d.s("やがて", "雨", "が", v("やみました", "やんだ"))
    elif r < 0.88:
        d.s(pick(rng, MEET_LEAD), "、", a, "は", b, "に", MEET)
        together = True
        e = rng.random()
        if e < 0.30 and thing in EDIBLE:
            d.s(b, "は", "おなか", "が", v("すいていました", "すいていた"))
            if rng.random() < 0.7:
                d.s(a, "は", b, "に", thing, "を", GIVE)
                owner = b
                d.s(b, "は", thing, "を", EAT)
                reaction(rng, d, b)
            else:
                d.s("二人", "は", thing, "を", "分けて", EAT)
                owner = ""
                reaction(rng, d, b)
        elif e < 0.45:
            d.s(b, "は", "道", "に", v("まよっていました", "まよっていた"))
            d.s(a, "は", b, "を", "家", "まで", v("送りました", "送った"))
            reaction(rng, d, b)
        elif e < 0.58:
            d.s(b, "は", "けが", "を", v("していました", "していた"))
            if thing == "薬" or rng.random() < 0.5:
                d.s(a, "は", b, "に", "薬", "を", v("ぬりました", "ぬった"))
            else:
                d.s(a, "は", b, "を", "家", "まで", v("運びました", "運んだ"))
            d.s(b, "は", "元気", "に", v("なりました", "なった"))
            reaction(rng, d, b)
        elif e < 0.72:
            d.say(["その", thing, "を", "ください"], b, SAY)
            if rng.random() < 0.75:
                d.say(["いいですよ"], a, ANSWER)
                d.s(a, "は", b, "に", thing, "を", GIVE)
                owner = b
                reaction(rng, d, b)
            else:
                d.say(["だめです"], a, ANSWER)
                d.s(b, "は", v("泣きました", "泣いた"))
                together = False
        elif e < 0.86:
            d.s(a, "は", thing, "を", v("落としました", "落とした"))
            d.s(b, "が", thing, "を", v("見つけました", "見つけた"))
            d.s(b, "は", a, "に", thing, "を", v("返しました", "返した"))
            thanks(d, a)
        else:
            p2 = rng.choice([p for p in PLACES if p != place])
            d.say(["どこ", "へ", "行く", "の", "ですか"], b, ASK)
            d.say([p2, "へ", "行く", "の", "です"], a, ANSWER)
            d.s("二人", "は", "いっしょに", p2, "へ", pick(rng, GO))
            t2, v2, _ = rng.choices(PLACES[p2], [x[2] for x in PLACES[p2]])[0]
            d.s(p2, "で", "二人", "は", t2, "を", v2)

    # 家に帰ったあと
    if owner == a and rng.random() < 0.55:
        d.s(a, "は", "家", "に", v("帰りました", "帰った"))
        together = False
        if thing in EDIBLE:
            d.s(a, "は", thing, "を", COOK[thing])
            if rng.random() < 0.6:
                d.s(a, "は", thing, "を", "おいしく", EAT)
        elif thing == "花":
            d.s(a, "は", "花", "を", v("かざりました", "かざった"))
        elif thing == "本":
            d.s(a, "は", "本", "を", v("読みました", "読んだ"))
        elif thing == "薪":
            d.s(a, "は", "薪", "で", "火", "を", v("おこしました", "おこした"))
        elif thing == "水":
            d.s(a, "は", "水", "を", v("飲みました", "飲んだ"))
        else:
            d.s(a, "は", thing, "を", "大切に", v("しました", "した"))

    # しめくくり
    r = rng.random()
    if together and r < 0.45:
        d.s("二人", "は", "友だち", "に", v("なりました", "なった"))
    elif together and r < 0.6:
        d.s("二人", "は", "笑って", v("別れました", "別れた"))
    elif not together and r < 0.45:
        d.s("夜", "に", v("なりました", "なった"))
        d.s(a, "は", "ぐっすり", v("眠りました", "眠った"))
    if rng.random() < 0.35:
        d.words += ["めでたし", "、", "めでたし", "。"]
    return d.words


# ---------------------------------------------------------------- 住人の紹介


def fact_sentence(rng: random.Random, who: str, attr: str, val: str, form: int | None = None) -> list[str]:
    """1つの情報を1文にする。言い方は2〜3通り。"""
    if attr == "job":
        forms = [[who, "の", "仕事", "は", val, "です"], [who, "は", val, "です"], [who, "は", val, "として", "働いています"]]
    elif attr == "food":
        forms = [[who, "の", "好きな", "食べ物", "は", val, "です"], [who, "は", val, "が", "好き", "です"], [who, "は", val, "が", "大好き", "です"]]
    elif attr == "pet":
        forms = [[who, "は", val, "を", "飼っています"], [who, "の", "家", "に", "は", val, "が", "います"], [who, "が", "飼っている", "動物", "は", val, "です"]]
    else:
        forms = [[who, "は", val, "の", "近く", "に", "住んでいます"], [who, "の", "家", "は", val, "の", "近く", "に", "あります"], [who, "の", "家", "の", "近く", "に", "は", val, "が", "あります"]]
    i = rng.randrange(len(forms)) if form is None else form
    return forms[i] + ["。"]


QUESTION = {
    "job": ["の", "仕事", "は", "何", "ですか"],
    "food": ["の", "好きな", "食べ物", "は", "何", "ですか"],
    "pet": ["が", "飼っている", "動物", "は", "何", "ですか"],
    "home": ["の", "家", "は", "どこ", "の", "近く", "ですか"],
}


def question(who: str, attr: str) -> list[str]:
    return [who, *QUESTION[attr], "。"]


def answer(attr: str, val: str) -> list[str]:
    return [val, "の", "近く", "です", "。"] if attr == "home" else [val, "です", "。"]


def intro_docs(rng: random.Random) -> list[list[str]]:
    """紹介文。1人・1項目あたりの回数が TIER_COUNT にちょうど一致する。"""
    pool: list[tuple[str, str]] = []
    for name in NAMES:
        for attr in ATTRS:
            pool += [(name, attr)] * TIER_COUNT[TIERS[name]]
    rng.shuffle(pool)
    docs, i = [], 0
    while i < len(pool):
        n = rng.choice([1, 2, 2, 3, 3, 4])
        words: list[str] = []
        for who, attr in pool[i : i + n]:
            words += fact_sentence(rng, who, attr, FACTS[who][attr])
        docs.append(words)
        i += n
    return docs


def question_list(rng: random.Random) -> list[str]:
    words: list[str] = []
    for _ in range(rng.randint(3, 7)):
        words += question(rng.choice(NAMES), rng.choice(ATTRS))
    return words


def pretrain_docs(n_story: int = 60000, seed: int = 1, intro_share: float = 1.0) -> list[list[str]]:
    rng = random.Random(seed)
    docs = [story(rng) for _ in range(n_story)]
    docs += [story(rng, samurai=True, lead=True) for _ in range(n_story // 50)]
    docs += [question_list(rng) for _ in range(n_story // 30)]
    intro = intro_docs(rng)
    docs += intro if intro_share == 1.0 else rng.sample(intro, int(len(intro) * intro_share))
    rng.shuffle(docs)
    return docs


# ---------------------------------------------------------------- 指示学習

#: 指示学習で、正しい答えつきの問いを練習する住人
SFT_PEOPLE = ["太郎", "花子", "大輔", "直子"]
Q, A, DOC, END = "〔問〕", "〔答〕", "〔資料〕", "〔終〕"

CHAT = [
    (["こんにちは", "。"], ["こんにちは", "。"]),
    (["あなた", "は", "だれ", "ですか", "。"], ["豆LLM", "です", "。"]),
    (["ありがとう", "。"], ["どういたしまして", "。"]),
]


def grounded_example(rng: random.Random, extras=(0, 1, 1, 2, 2, 3, 4)) -> tuple[list[str], list[str]]:
    """資料つきの問い。資料の値はでたらめに選ぶので、覚えた知識では答えられない。extras はまぎらわしい文の数の候補。"""
    who, attr = rng.choice(NAMES), rng.choice(ATTRS)
    val = rng.choice(VALUES[attr])
    n = rng.choice(extras)
    used = {(who, attr)}
    sents = [fact_sentence(rng, who, attr, val)]
    while len(sents) < n + 1:
        # まぎらわしい文: 同じ人の別の項目か、別の人の同じ項目を多めに混ぜる
        w2 = who if rng.random() < 0.35 else rng.choice(NAMES)
        a2 = attr if rng.random() < 0.45 else rng.choice(ATTRS)
        if (w2, a2) in used:
            continue
        used.add((w2, a2))
        sents.append(fact_sentence(rng, w2, a2, rng.choice(VALUES[a2])))
    ans = answer(attr, val)
    if rng.random() < 0.18:
        # 答えの書かれた文を抜き、「資料にはありません」と答えさせる
        sents = sents[1:] or [fact_sentence(rng, *rng.choice([(w, a_, rng.choice(VALUES[a_])) for w in NAMES for a_ in ATTRS if (w, a_) != (who, attr)]))]
        ans = ["資料", "に", "は", "ありません", "。"]
    rng.shuffle(sents)
    ctx = [w for s_ in sents for w in s_]
    return [DOC, *ctx, Q, *question(who, attr), A], ans


def sft_example(rng: random.Random, belief: dict | None = None, reading: bool = False) -> tuple[list[str], list[str]]:
    """(質問側, 答え側) の組。損失は答え側だけに掛ける。

    belief は、事前学習を終えたモデル自身が持っている答えの確率 {(人, 項目): [値ごとの確率]}。
    渡すと、残りの12人についても問いを作り、モデル自身の答えを手本にする。正しい答えは教えないので、
    知識は増えない。答え方だけを12人にも広げ、覚えていたことを忘れさせないためのもの。

    reading を真にすると、まぎらわしい文の多い資料を読む問いを増やす (指示学習の後半で使う)。
    """
    r = rng.random()
    ask, doc = (0.16, 0.78) if reading else (0.22, 0.70)
    if r < ask:
        who, attr = rng.choice(SFT_PEOPLE), rng.choice(ATTRS)
        val = FACTS[who][attr]
        if belief and rng.random() < 0.6:
            who, attr = rng.choice(list(belief))
            val = rng.choices(VALUES[attr], belief[who, attr])[0]
        return [Q, *question(who, attr), A], [*answer(attr, val), END]
    if r < doc:
        q, a = grounded_example(rng, (0, 2, 3, 3, 4, 4) if reading else (0, 1, 1, 2, 2, 3, 4))
        return q, [*a, END]
    if r < 0.95:
        who = rng.choice(NAMES + ANIMALS)
        place = rng.choice(list(PLACES))
        k = rng.random()
        if k < 0.6:
            req = [who, "が", place, "へ", "行く", "お話", "を", "書いてください", "。"]
        elif k < 0.8:
            req, place = [who, "の", "お話", "を", "書いてください", "。"], None
        else:
            req, who = [place, "の", "お話", "を", "書いてください", "。"], None
        return [Q, *req, A], [*story(rng, who, place), END]
    q, a = rng.choice(CHAT)
    return [Q, *q, A], [*a, END]


def samurai_example(rng: random.Random) -> tuple[list[str], list[str]]:
    """口調だけを変える差分学習の例。中身は指示学習と同じで、語尾が違う。"""
    if rng.random() < 0.5:
        who, place = rng.choice(NAMES + ANIMALS), rng.choice(list(PLACES))
        return [Q, who, "が", place, "へ", "行く", "お話", "を", "書いてください", "。", A], [*story(rng, who, place, samurai=True), END]
    q, a = grounded_example(rng) if rng.random() < 0.6 else (None, None)
    if q is None:
        who, attr = rng.choice(SFT_PEOPLE), rng.choice(ATTRS)
        q, a = [Q, *question(who, attr), A], answer(attr, FACTS[who][attr])
    a = ["でござる" if w == "です" else "ないでござる" if w == "ありません" else w for w in a]
    return q, [*a, END]


if __name__ == "__main__":
    rng = random.Random(0)
    for _ in range(6):
        print("".join(story(rng)), "\n")
    print("".join(story(rng, samurai=True, lead=True)), "\n")
    print("".join(question_list(rng)), "\n")
    for _ in range(8):
        q, a = sft_example(rng)
        print("".join(q), "→", "".join(a))
    for _ in range(3):
        q, a = samurai_example(rng)
        print("".join(q), "→", "".join(a))
    for n in NAMES:
        print(n, TIER_LABEL[TIERS[n]], FACTS[n])
