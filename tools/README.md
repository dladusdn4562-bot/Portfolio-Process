# tools — FINISH 섹션 이미지·데이터 생성 스크립트

FINISH 섹션(푸터)의 문구 **"한 땀 한 땀, 사용자를 위해 고민하는 디자이너 임연우"** 는
미리 만들어 둔 두 파일로 그려집니다. 문구를 바꾸면 두 파일을 **같이** 다시 만들어야 합니다.

| 스크립트 | 만드는 파일 | 용도 |
|---|---|---|
| `gen_stitch_paths.py` | `js/footer-stitch-paths.js` | 글자 윤곽 경로 — 바늘이 한 땀씩 박는 밑그림 박음질 애니메이션 |
| `gen_embroidery.py` | `images/embroidery.webp` | 새틴 스티치 자수 이미지 — 윤곽이 다 박힌 글자를 채우는 자수 |

## 문구 바꾸는 법

1. 두 스크립트 맨 위의 `LINES`(줄 단위 문구)를 똑같이 수정합니다.
   `SIZE`, `LINE_H` 도 두 파일이 같아야 자수와 윤곽 위치가 맞습니다.
2. 폰트(Paperlogy SemiBold woff2)를 받습니다.
   ```
   curl -L -o Paperlogy-6SemiBold.woff2 https://cdn.jsdelivr.net/gh/projectnoonnu/2408-3@1.0/Paperlogy-6SemiBold.woff2
   ```
3. 프로젝트 폴더에서 실행합니다.
   ```
   python tools/gen_stitch_paths.py Paperlogy-6SemiBold.woff2 js/footer-stitch-paths.js
   python tools/gen_embroidery.py  Paperlogy-6SemiBold.woff2 images/embroidery.webp
   ```
4. `index.html` 의 `.footer__text` 문장(스크린리더용)도 같은 문구로 바꿉니다.

## 주머니 이미지 (`gen_pocket.py` → `images/pocket.webp`)

원본 `레퍼런스.png`(흰 실 "2026 PORTFOLIO" 박음질이 된 데님 주머니)를 **그대로** 쓰고,
황토색 주머니 박음질 실만 포인트 레드로 바꿉니다. 흰 실 글자·데님·리벳은 손대지 않습니다.

```
python tools/gen_pocket.py images/pocket.webp
```

리벳 위치가 다른 원본을 쓰면 스크립트 위쪽 `RIVETS` 좌표를 맞춰 주세요 (리벳은 색 변경에서 제외).

## 필요한 패키지

```
pip install fonttools brotli numpy pillow
```

## 자수 색·질감 조절 (`gen_embroidery.py`)

- `base` / `dark` : 실 색 (현재 포인트 레드)
- `STEPS`, `STEP` : 실 결 길이 (클수록 매끈한 새틴)
- `prof * 9.5` : 획의 볼록한 정도
- `spec ... ** 16` : 광택 넓이 (작을수록 넓고 은은함)
