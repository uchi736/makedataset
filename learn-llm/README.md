# さわってわかるLLM

大規模言語モデル（LLM）の仕組みと使い方を、手を動かして学ぶ日本語の教材アプリ。
小さいけれど本物の言語モデル「豆LLM」（重み387,744個）がページの中で動き、章ごとに分解・実験できる。

- **19章・82の実験・76問の確認テスト**。1章は10〜15分ほどで、全部で4時間あまり
- 確率の棒も、注意の重みも、学習の様子も、その場で計算した本物の値。縮めた模型を使う所には「模型」と書いてある
- 復習（忘れかけたころに出し直す）、用語集、総合テスト、自由に試せる実験台つき
- サーバーもインストールも要らない。計算はすべて、見ている人の画面の中で行う

## 開き方

`index.html` をブラウザーで開くだけでよい。組み立ての工程はない。
サーバーを通して見るときは次のようにする。

```bash
python3 -m http.server 8000 --directory learn-llm   # http://localhost:8000/
```

2023年末より新しい Chrome・Edge・Firefox・Safari を想定している。暗い配色は、2024年の春より新しい版で出る。
82の実験は、Chromium、Firefox 162、WebKitGTK 2.52（Safari と同じ系統の表示の仕組み）で操作して確かめた。iPhone や Android の実機では試していない。

ネットワークを使うのは次の2つだけで、つながらなくても残りは全部動く。

- 書体（Google Fonts）。つながらないときは、手元の書体で表示する
- 2章で「GPT-4oなどの切れ方」を試すときの切り分け部品（jsDelivr の `gpt-tokenizer`。版と中身の照合つき）

学習の記録は、見ている人のブラウザーの中（`localStorage`）だけに残る。

claude.ai のアーティファクトとして公開すると、次の4つが加わる（ほかの場所では、部品ごと表示されない）。

- 記録を、本人だけが読める保存場所にも写す。同じアカウントなら、別の端末でも続きから学べる
- 開いている節の内容について、Claude に質問できる。自分の言葉で書いた説明も見てもらえる
- 12章・16章・19章に、Claude に実際に頼んで比べる実験が増える（12章は2つ）
- 上の帯に、共有とコメントのボタンが出る

## 章立て

| 部 | 章 |
|---|---|
| 中身を見る | 1 次の一片を当てる / 2 文章を切り分ける / 3 言葉を座標に置く / 4 前の言葉を見に行く / 5 層を重ねる / 6 一片を選ぶ |
| 育てる | 7 間違いから学ぶ / 8 大きくすると賢くなる / 9 答える相手にする / 10 好みを教える / 11 小さな差分で育てる |
| 使う | 12 頼み方を設計する / 13 文脈の窓 / 14 もっともらしい間違い / 15 資料を渡して答えさせる / 16 道具を使わせる |
| 動かして確かめる | 17 考えてから答える / 18 速く・軽く動かす / 19 測って選ぶ |

## 豆LLM

この教材のために一から訓練した、GPT型の Transformer（3層×4ヘッド、96次元、語彙448、文脈128トークン）。
学習に使った文章は、すべて [model/corpus.py](model/corpus.py) が乱数の種から作る「豆の村」の話で、外のデータは使っていない。
村の16人の仕事・好物・飼っている動物・家の場所を、人によって1,000回・100回・10回・0回と回数を変えて読ませてあるので、
「よく読んだことは答えられ、読んでいないことはもっともらしく間違える」様子をそのまま観察できる。

| ファイル | 中身 |
|---|---|
| `w-base` | 事前学習だけのモデル。文章の続きを書く |
| `w-sft` | 指示学習をしたモデル。質問に答える |
| `w-samurai` | 口調だけを変える差分（LoRA）。`w-sft` に足して使う |
| `w-tool` | 道具の頼み方だけを教えた差分（16章）。`w-sft` に足して使う |
| `w-step60`〜`w-step2000` | 事前学習の途中経過 |
| `w-d8`〜`w-d64` | 大きさの違うモデル |
| `w-calc` | 足し算だけを学んだモデル（途中の式を書く場合と書かない場合） |
| `finder` | 資料さがし用の小さな埋め込み（15章） |
| `embeds` | 学習の途中で、言葉の座標がどう動いたかの記録（3章） |
| `records` | 訓練のときに取った記録（損失、途中の文章、測定結果） |
| `tokenizer`・`world` | 語彙と結合規則、村人の設定 |

## フォルダ

- `index.html` … 入り口
- `css/app.css` … 見た目。明るい画面と暗い画面の両方に対応
- `js/engine/` … 切り分け・順伝播・逆伝播・検索・統計の計算（ほかのライブラリは使わない）
- `js/app/` … 画面の部品、章の進行、確認テスト、復習、用語集、実験台
- `js/lessons/` … 章の本文と実験。1章1ファイル。`terms.js` は用語集
- `js/data/` … 訓練した重みと記録。`model/export.py` が書き出す
- `model/` … 学習データづくりと訓練のプログラム（Python・JAX）
- `tests/` … 試験

## 試験

```bash
node --test learn-llm/tests/engine.test.mjs learn-llm/tests/lessons.test.mjs
node learn-llm/tests/ui.smoke.mjs        # 全章の全画面を3つの幅で開き、確認テストも解く
node learn-llm/tests/cloud.smoke.mjs     # claude.ai で公開したときだけ働く部分を、まがい物の上で確かめる
```

`engine.test.mjs` は、JavaScript の計算が訓練に使った JAX の計算と一致することを確かめる（得点・注意の重み・勾配）。
`lessons.test.mjs` は、19章が決まった形で書かれているかを確かめる。
`*.smoke.mjs` は本物のブラウザーを使う。Playwright がなければ何もせずに終わる。

## モデルを作り直すとき

4コアのCPUで、全部を合わせて3時間ほどかかる（半分は、大きさの比較）。

```bash
cd learn-llm/model
python3 -m venv .venv && . .venv/bin/activate && pip install -r requirements.txt
python train.py tokenizer && python train.py base    # 語彙と事前学習
python train.py sft && python train.py lora          # 指示学習と口調の差分
python train.py scale && python train.py data        # 大きさ・データの量の比較
python tool.py --work work                           # 道具の頼み方の差分
python calc.py --work work && python rl.py --work work && python finder.py --work work
python train.py records && python export.py          # js/data と tests/fixtures.json を書き出す
```

語彙や世界の設定を変えると、本文に書いた数字や例が合わなくなる。変えたときは、章ごとに読み直すこと。
