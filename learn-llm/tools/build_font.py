#!/usr/bin/env python3
"""見出しの書体 (Klee One) の小さな写しを作り直す。
教材の中で使っている文字だけを抜き出すので、文章に新しい漢字が増えたら、これを動かす。

    pip install fonttools brotli
    python learn-llm/tools/build_font.py KleeOne-SemiBold.ttf [--check]

もとの書体は Google Fonts の Klee One (SIL Open Font License 1.1)。--check は、足りない文字があるかだけを調べる (もとの書体は要らない)。"""
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "fonts" / "klee-sub.woff2"

def chars():
    """画面に出うる文字。教材と画面の文、豆LLMの語彙、仮名と記号のひとそろい"""
    files = [ROOT / "index.html", *sorted((ROOT / "js").rglob("*.js"))]
    text = "".join(f.read_text(encoding="utf-8") for f in files)
    kana = "".join(map(chr, [*range(0x20, 0x7F), *range(0x3000, 0x3100), *range(0xFF01, 0xFF5F)]))
    return sorted({c for c in text + kana + "\u2013\u2212" if ord(c) >= 0x20})

def main():
    from fontTools.ttLib import TTFont
    want = chars()
    if "--check" in sys.argv:
        have = set(TTFont(OUT).getBestCmap())
        # もとの書体にもない記号は、端末の書体で出る
        lost = [c for c in want if ord(c) not in have and "\u4e00" <= c <= "\u9fff"]
        print("足りない漢字:", "".join(lost) or "なし")
        return 1 if lost else 0
    if len(sys.argv) < 2 or not pathlib.Path(sys.argv[1]).is_file():
        sys.exit(__doc__)
    src = pathlib.Path(sys.argv[1])
    listing = OUT.with_suffix(".txt")
    listing.write_text("".join(want), encoding="utf-8")
    try:
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(src), f"--text-file={listing}", f"--output-file={OUT}", "--flavor=woff2", "--layout-features=kern,palt,vert", "--no-hinting", "--desubroutinize"], check=True)
    finally:
        listing.unlink()
    font = TTFont(OUT)  # もとの書体の「−」(U+2212) は、ハイフンと同じ短さで見落としやすい。少し長い「–」の形を当てる
    for table in font["cmap"].tables:
        if 0x2212 in table.cmap and 0x2013 in table.cmap:
            table.cmap[0x2212] = table.cmap[0x2013]
    font.save(OUT)
    print(f"{len(want)}字 → {OUT.stat().st_size / 1024:.0f} KB")
    return 0

if __name__ == "__main__":
    sys.exit(main())
