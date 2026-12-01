"""문구 → 글자 윤곽 SVG 경로 (미싱 박음질 애니메이션용 js 데이터 생성)"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

# 사용법 : python tools/gen_stitch_paths.py <Paperlogy-6SemiBold.woff2> js/footer-stitch-paths.js
# LINES / SIZE / LINE_H 는 gen_embroidery.py 와 반드시 같게 유지 (자수 이미지와 윤곽 위치가 맞아야 함)
font_path, out_path = sys.argv[1], sys.argv[2]
LINES = ["한 땀 한 땀,", "사용자를 위해 고민하는", "디자이너 임연우"]
SIZE = 40
LINE_H = SIZE * 1.42

f = TTFont(font_path)
upm = f["head"].unitsPerEm
cmap = f.getBestCmap()
gs = f.getGlyphSet()
hmtx = f["hmtx"]
asc = f["hhea"].ascent
desc = f["hhea"].descent
s = SIZE / upm

def line_width(text):
    return sum(hmtx[cmap[ord(ch)]][0] for ch in text) * s

widths = [line_width(t) for t in LINES]
W = max(widths)
pad = 2
paths = []
g_idx = 0
for li, text in enumerate(LINES):
    x = (W - widths[li]) / 2 + pad
    base = pad + li * LINE_H + (LINE_H - (asc - desc) * s) / 2 + asc * s
    for ch in text:
        gname = cmap[ord(ch)]
        adv = hmtx[gname][0] * s
        if not ch.isspace():
            pen = SVGPathPen(gs, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
            tp = TransformPen(pen, (s, 0, 0, -s, x, base))
            gs[gname].draw(tp)
            d = pen.getCommands()
            # 윤곽(contour) 하나씩 나눔 → 한 획씩 박음질
            parts = ["M" + p for p in d.split("M") if p.strip()]
            for p in parts:
                paths.append({"d": p, "g": g_idx})
            g_idx += 1
        x += adv

H = pad * 2 + LINE_H * len(LINES)
data = {"w": round(W + pad * 2, 1), "h": round(H, 1), "paths": paths}
header = ('/* FINISH 문구 "한 땀 한 땀, 사용자를 위해 고민하는 디자이너 임연우" 의 글자 윤곽 '
          '(Paperlogy SemiBold 40px, 3줄 가운데 정렬) — 미싱 박음질 애니메이션용, 자동 생성 */\n')
with open(out_path, "w", encoding="utf-8") as fp:
    fp.write(header + "window.FOOTER_STITCH_PATHS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(data["w"], data["h"], len(paths), g_idx)
