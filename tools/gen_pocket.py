"""FINISH 섹션 주머니 이미지 생성 → images/pocket.webp

사용법 : python tools/gen_pocket.py images/pocket.webp [원본 주머니 png]
  원본을 생략하면 프로젝트 폴더의 "레퍼런스.png" 사용
  (Windows 터미널에서 한글 파일명을 인자로 넘기면 깨질 수 있어 기본 경로를 스크립트에 둠)

원본(레퍼런스.png : 흰 실 "2026 PORTFOLIO" 박음질이 된 데님 주머니, 배경 투명)을 그대로 쓰고
  · 주머니 부분만 잘라냄
  · 황토색 주머니 박음질 실만 포인트 레드로 (실 꼬임·명암은 그대로)
  · 흰 실 글자, 데님, 리벳은 손대지 않음
"""
import os
import sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out_path = sys.argv[1]
src_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "레퍼런스.png")

RIVETS = [(295, 78), (1158, 78)]   # 원본 기준 리벳 중심 (금속 색은 그대로 두기 위해 제외)
RIVET_R = 36

im = np.asarray(Image.open(src_path).convert("RGBA")).astype(np.float32) / 255
rgb, a = im[..., :3], im[..., 3]
H, W = a.shape
r, b = rgb[..., 0], rgb[..., 2]
mx = rgb.max(-1); mn = rgb.min(-1)
sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
yy, xx = np.mgrid[0:H, 0:W]

keep = np.zeros((H, W), np.float32)
for cx, cy in RIVETS:
    d = np.hypot(xx - cx, yy - cy)
    keep = np.maximum(keep, np.clip((RIVET_R - d) / 6, 0, 1))

# 황토색 실 : 따뜻하고 채도 높은 픽셀 (가장자리는 부드럽게)
thread = np.clip((r - b - 0.04) / 0.10, 0, 1) * np.clip((sat - 0.22) / 0.18, 0, 1) * (1 - keep)
red = np.stack([np.clip(mx * 1.12, 0, 1), mx * 0.16, mx * 0.17], -1)   # 밝기 결 유지한 레드

# 데님만 배경 청바지(약 rgb 11,15,19) 쪽으로 어둡게 — 흰 실 글자·리벳은 그대로
white = np.clip((mx - 0.3) / 0.2, 0, 1) * np.clip((0.3 - sat) / 0.15, 0, 1)   # 밝고 무채색 = 흰 실
protect = np.maximum(white, keep)[..., None]
DENIM_DARKEN = np.array([0.62, 0.64, 0.62], np.float32)
den = rgb * (DENIM_DARKEN * (1 - protect) + protect)
out = den * (1 - thread[..., None]) + red * thread[..., None]

# 주머니 부분만 잘라냄
ys, xs = np.nonzero(a > 0.06)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
res = np.dstack([out, a])[y0:y1, x0:x1]
Image.fromarray((np.clip(res, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(out_path, quality=88, method=6)
print(x1 - x0, y1 - y0)
