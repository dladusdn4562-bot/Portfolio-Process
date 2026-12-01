"""FINISH 문구 자수(새틴 스티치) 이미지 생성
레퍼런스(자수 레퍼런스/) 특징
  · 실이 획을 가로질러 놓임 (획 방향이 바뀌면 실 방향도 따라 돔)
  · 획 단면이 볼록 → 가운데 밝고 가장자리 어두움, 실 결을 따라 광택
  · 윤곽선 없음, 가장자리는 실 끝이라 아주 살짝 보슬보슬
방법 : 글자 마스크 → 거리장 → 획 가로 방향장 → 노이즈를 그 방향으로 번지게(LIC) = 실 결
       → 거리장으로 볼록한 높이 → 조명/광택 → RGBA
"""
import os
import sys
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont

# 사용법 : python tools/gen_embroidery.py <Paperlogy-6SemiBold.woff2> images/embroidery.webp
woff2, out_path = sys.argv[1], sys.argv[2]
# Pillow 는 woff2 를 못 읽어서 임시 ttf 로 변환해 사용 (끝나면 삭제)
ttf_path = os.path.join(tempfile.gettempdir(), "paperlogy-embroidery.ttf")
f = TTFont(woff2)
f.flavor = None
f.save(ttf_path)

LINES = ["한 땀 한 땀,", "사용자를 위해 고민하는", "디자이너 임연우"]
SIZE = 40
LINE_H = SIZE * 1.42
PAD = 2
R = 4            # 렌더 배율 (SVG 1 단위 = 4px)
SS = 2           # 마스크 슈퍼샘플

upm = f["head"].unitsPerEm
cmap = f.getBestCmap()
hmtx = f["hmtx"]
asc, desc = f["hhea"].ascent, f["hhea"].descent
s = SIZE / upm
widths = [sum(hmtx[cmap[ord(c)]][0] for c in t) * s for t in LINES]
Wu = max(widths) + PAD * 2
Hu = PAD * 2 + LINE_H * len(LINES)
W, H = int(round(Wu * R)), int(round(Hu * R))

# 1) 글자 마스크 (경로 데이터와 같은 배치)
font = ImageFont.truetype(ttf_path, int(round(SIZE * R * SS)))
big = Image.new("L", (W * SS, H * SS), 0)
dr = ImageDraw.Draw(big)
for li, t in enumerate(LINES):
    x = (Wu - PAD * 2 - widths[li]) / 2 + PAD
    base = PAD + li * LINE_H + (LINE_H - (asc - desc) * s) / 2 + asc * s
    for ch in t:
        adv = hmtx[cmap[ord(ch)]][0] * s
        if not ch.isspace():
            dr.text((x * R * SS, base * R * SS), ch, fill=255, font=font, anchor="ls")
        x += adv
mask_img = big.resize((W, H), Image.LANCZOS)
mask = np.asarray(mask_img).astype(np.float32) / 255

# 2) 거리장 (침식 반복 → 획 안쪽 거리 px)
bin_img = mask_img.point(lambda v: 255 if v > 127 else 0)
dist = np.zeros((H, W), np.float32)
cur = bin_img
for i in range(40):
    a = np.asarray(cur) > 0
    if not a.any():
        break
    dist += a
    cur = cur.filter(ImageFilter.MinFilter(3))

def blur(a, sigma):
    r = int(sigma * 3) + 1
    xs = np.arange(-r, r + 1)
    k = np.exp(-(xs ** 2) / (2 * sigma ** 2)); k /= k.sum()
    out = np.zeros_like(a)
    p = np.pad(a, ((0, 0), (r, r)), mode="edge")
    for i, kv in enumerate(k):
        out += kv * p[:, i:i + a.shape[1]]
    p = np.pad(out, ((r, r), (0, 0)), mode="edge")
    out2 = np.zeros_like(a)
    for i, kv in enumerate(k):
        out2 += kv * p[i:i + a.shape[0], :]
    return out2

d = blur(dist, 1.6)

# 3) 실 방향 : 거리장 기울기(획을 가로지르는 방향), 두 배 각도로 부드럽게 → 가운데 능선에서도 연속
gy, gx = np.gradient(d)
ang = np.arctan2(gy, gx)
mag = np.hypot(gx, gy) + 1e-6
c2 = blur(np.cos(2 * ang) * mag, 2.2)
s2 = blur(np.sin(2 * ang) * mag, 2.2)
th = 0.5 * np.arctan2(s2, c2)
vx, vy = np.cos(th), np.sin(th)

# 4) LIC : 노이즈를 실 방향으로 번지게 → 한 올 한 올의 실 결
rng = np.random.default_rng(902)
noise = rng.random((H, W)).astype(np.float32)
noise = 0.75 * noise + 0.25 * blur(noise, 0.7)
ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)

def sample(img, x, y):
    xi = np.clip(np.round(x).astype(np.int32), 0, W - 1)
    yi = np.clip(np.round(y).astype(np.int32), 0, H - 1)
    return img[yi, xi]

acc = noise.copy(); wsum = np.ones_like(noise)
STEPS, STEP = 15, 0.9
for sign in (1, -1):
    px, py = xs.copy(), ys.copy()
    dx, dy = vx * sign, vy * sign
    for k in range(STEPS):
        px += dx * STEP; py += dy * STEP
        ndx, ndy = sample(vx, px, py), sample(vy, px, py)
        flip = (ndx * dx + ndy * dy) < 0          # 방향 부호 맞춤
        dx = np.where(flip, -ndx, ndx); dy = np.where(flip, -ndy, ndy)
        wk = 1 - k / STEPS
        acc += sample(noise, px, py) * wk; wsum += wk
lic = acc / wsum
lic = (lic - lic.mean()) / (lic.std() + 1e-6)     # 표준화

# 5) 높이 : 볼록한 새틴 단면 + 실 결 요철
half = blur(np.maximum.reduce([dist]), 4) + 1     # 대략적인 획 반폭
prof = np.sqrt(np.clip(d / np.maximum(np.minimum(half, 9), 3), 0, 1))
height = prof * 9.5 + lic * 0.35 * np.clip(d / 2, 0, 1)

# 6) 조명 (왼쪽 위 빛) + 실 광택
hy, hx = np.gradient(height)
nx, ny, nz = -hx, -hy, np.ones_like(hx)
nl = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2); nx /= nl; ny /= nl; nz /= nl
L = np.array([-0.5, -0.6, 0.62]); L /= np.linalg.norm(L)
diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
Hh = L + np.array([0, 0, 1]); Hh /= np.linalg.norm(Hh)
spec = np.clip(nx * Hh[0] + ny * Hh[1] + nz * Hh[2], 0, 1) ** 16
# 실은 결을 따라 반짝임 : 실 방향이 빛과 수직일수록 광택 강함 (비등방성)
aniso = np.abs(vx * L[1] - vy * L[0])
shine = spec * (0.5 + 0.8 * aniso) * np.clip(0.6 + 0.4 * lic, 0, 1.6)

base = np.array([178, 22, 28], np.float32) / 255      # 포인트 레드 실
dark = np.array([70, 6, 10], np.float32) / 255
k_d = np.clip(0.16 + 0.98 * diff + 0.06 * lic, 0, 1.3)[..., None]
col = dark * (1 - np.clip(k_d, 0, 1)) + base * k_d
col = col + shine[..., None] * np.array([1.0, 0.72, 0.70]) * 0.55
# 실 사이 골은 어둡게
col *= np.clip(0.88 + 0.11 * lic, 0.65, 1.08)[..., None]
col = np.clip(col, 0, 1)

# 7) 가장자리 : 실 끝이라 살짝 보슬보슬
alpha = np.clip(mask + (lic * 0.12) * (mask < 0.98) * (mask > 0.02), 0, 1)

rgba = np.dstack([col, alpha])
Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), "RGBA").save(out_path, quality=90, method=6)
del font  # Windows 에서는 폰트 파일을 놓아줘야 삭제 가능
try:
    os.remove(ttf_path)
except OSError:
    pass
print(W, H, round(Wu, 1), round(Hu, 1))
