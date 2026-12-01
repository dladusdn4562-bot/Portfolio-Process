# SEUMIM 메인페이지 코딩 — 인수인계 (2026-12-01)

포트폴리오 SEUMIM 프로젝트의 **브랜드 메인페이지**를 Figma 디자인대로 HTML/CSS/JS 로 구현하는 작업.
결과물 위치 : `seumim/` (포트폴리오 저장소 안 별도 폴더) → 완성 후 포트폴리오 SEUMIM 카드의 **Site** 버튼과 연결.

---

## 1. 진행 상황

| 단계 | 상태 |
|---|---|
| Figma 분석 (섹션 구조·스크린샷·디자인 상세) | ✅ 완료 |
| 효과 메모(mode_comment 말풍선 12개) 확인 | ✅ 완료 |
| 질문 → 사용자 답변 | ✅ 완료 (아래 4번) |
| 이미지·아이콘 다운로드 (`seumim/images/`) | ✅ 완료 (45개) |
| `seumim/index.html` 마크업 | ✅ 작성 완료 (아직 브라우저 확인 전) |
| `seumim/css/style.css` | ❌ **아직 없음** — 다음 작업 |
| `seumim/js/main.js` | ❌ **아직 없음** — 다음 작업 |
| 렌더 확인 (Figma 스크린샷과 비교) | ❌ |
| 포트폴리오 카드 Site 버튼 연결 (`../index.html` 의 SEUMIM 카드) | ❌ |
| 커밋 | ❌ (아직 커밋 안 함) |

---

## 2. Figma 정보

- 파일 키 : `SFcVmfkC7RPl9Hkis3esxr` (임연우-코딩)
- 페이지 : `웹디자인 (60%)` (`713:2`)
- 작업 프레임 : `메인페이지 코딩` (`1808:1168`) → 디자인 `SEUMIM_메인페이지` (`1808:760`, 1920 × 24001.5)
- 효과 메모 : 프레임 **오른쪽 캔버스**의 `mode_comment` 말풍선 프레임들 (`1808:1196` ~ `1808:1240`).
  레이어 구조(get_metadata)를 페이지 단위로 받아야 보임 — 프레임 안·댓글 API 에는 없음.

### 섹션 노드 (디자인 기준 y · 높이)
| 섹션 | 노드 | y | 높이 |
|---|---|---|---|
| 상단바 | 1808:1135 | 0 | 80 |
| 히어로 | 1808:764 | 0 | 1080 |
| Our Journey & Purpose | 1808:771 | 1080 | 1181 |
| 기술 (어두운 대각선, 이미지 왼쪽) | 1808:800 | 2261 | 1184 |
| 스며들도록 (어두운 대각선, 이미지 오른쪽) | 1808:809 | 3445 | 1025 |
| 04 Daily Relief | 1808:819 | 4470 | 1904 |
| 3대 시그니처 마스터피스 ("픽스") | 1808:828 | 6374 | 1765 |
| USER TEST 01·03·02 | 1808:867 | 8139 | 3401 |
| CARE THAT FITS YOUR DAY | 1808:944 | 11540 | 1233 |
| STEP 01 (이미지+추천 조합) | 1808:955 / 1808:960 | 12773 | 1348 + 584 |
| 지치는 순간 3종 | 1808:967 | 14705 | 4258 |
| STEP 02 | 1808:989 | 18963 | 646 |
| STEP 03 (AI 자세 진단 / 1:1 교정) | 1808:995 | 19609 | 2575 |
| FAQ | 1808:1038 | 22184 | 1324 |
| 푸터 | 1808:1080 | 23508 | 493.5 |

---

## 3. 효과 메모 (Figma 원문 요약)

| 섹션 | 효과 |
|---|---|
| 상단바 | SEUMIM 로고 · HOME 클릭 시 맨 위(히어로)로 이동, 메뉴 호버 표시. 다른 링크는 아직 연결 X |
| Our Journey | 스크롤 시 01→03 줄이 페이드업으로 하나씩 |
| 어두운 대각선 2개 | 스크롤 시 이미지가 나타나면서 텍스트도 함께 등장 |
| 04 Daily Relief | 위 텍스트만 보이다가 → 스크롤하면 이미지가 작게 올라오며 화면을 채움 → "갈비뼈를 짓누르던…" 문구가 이미지 가운데에 등장 |
| 3대 시그니처 | 제품 순차 등장, 제품 호버 시 확대, "제품 자세히 보기" 호버 (링크 X) |
| USER TEST | 박스 3개 동일. 스크롤 시 박스가 하나씩, 왼쪽·오른쪽 요소는 서로 다른 방향에서 등장. **페이지가 내려가지 않고 제자리에서** 다음 박스 (카드 쌓기). 3개 다 보이면 아래로 진행 |
| CARE THAT FITS YOUR DAY | 텍스트 리빌 효과 |
| STEP 01 | 지치는 순간을 고르면 크게 보여주고, 추천 제품을 이미지 바로 아래 표시 |
| 지치는 순간 3종 | 클릭 요소 |
| STEP 02 | "15종 전 상품 비교하기" 버튼 호버만 (링크 X) |
| STEP 03 | 페이드업 |

---

## 4. 사용자 결정 사항

1. **STEP 01** : 아래 3개 장면(Driving / Standing / Precision Work) 중 하나를 클릭하면 **위쪽 큰 이미지 + 추천 조합 띠가 그 장면 내용으로 바뀜** (기본값 = 모니터 근무). 클릭 후 위쪽으로 부드럽게 스크롤.
2. **추천 조합 문구** : 디자인엔 "모니터 근무"만 있음 → 나머지 3개는 **임시 문구**로 진행 (아래 6번 표, 사용자에게 임시라고 알릴 것).
3. **USER TEST 카드 쌓기** : 다음 박스가 이전 박스를 **위에 덮으며 쌓임**. 사진 쪽은 그쪽 바깥에서, 패널·텍스트는 반대쪽에서 등장.
4. **위치** : `seumim/` 폴더에 만들고 포트폴리오 SEUMIM 카드 **Site** 버튼과 연결.
5. **FAQ** : 아코디언, 한 번에 하나만 열림, 화살표 ↑(열림)/↓(닫힘). 첫 질문은 열린 상태로 시작.
6. **상단바** : 스크롤해도 위에 고정 (히어로 지나면 반투명 배경 정도 추가 예정).

---

## 5. 구현 방침 (CSS/JS 작성 시)

- **단위** : 디자인 1920 기준 px 를 화면 폭에 비례시키는 `--u` 사용.
  `:root { --u: calc(100vw / 1920); }` + JS 로 `--u = document.documentElement.clientWidth / 1920 + 'px'` (스크롤바 폭 보정).
  계획 : CSS 를 디자인 px 로 작성한 뒤 파이썬으로 `숫자px` → `calc(숫자 * var(--u))` 일괄 변환.
  **대문자 `PX`** 는 변환하지 않음 (CSS 단위는 대소문자 무관 → 1PX 헤어라인, 미디어쿼리 `(max-width: 860PX)` 용).
- 섹션은 디자인 높이(위 표)로 두고 안쪽 요소는 Figma 좌표대로 배치(섹션 `overflow: hidden`).
- **스크롤 고정 섹션** (`#relief`, `#trial`) : 섹션을 길게(예: 300vh / 400vh) 두고 안쪽 `__stage` 를 `position: sticky; top: 0; height: 100vh`. JS 로 진행도(0~1) 계산.
  - Relief : 전체 화면 크기 이미지에 `clip-path: inset()` 으로 작은 사각형 → 전체 화면으로 확대 (아래에서 올라오며). 이후 캡션 페이드인. 이미지 opacity .7 (디자인).
  - Trial : 카드 3장 같은 자리에 겹쳐 두고 순서대로 진입. 카드마다 `__part--photo` / `__part--panel` 이 반대 방향에서 슬라이드. 이전 카드는 살짝 축소·어둡게. 카드 뒤에 섹션 배경색 불투명 바탕(#ddd0c4 근처) 필요 — 반투명 도형이라 이전 카드 비침 방지.
  - 고정 영역 배치 : 라벨+제목+카드(700u) 묶음(약 970u)을 화면 세로 가운데.
- **등장 효과** : `[data-reveal]` IntersectionObserver → `.is-visible`, `--delay` 로 순차.
- **텍스트 리빌** : `.reveal-line > span` 을 overflow hidden 마스크 안에서 아래→위.
- `prefers-reduced-motion` : 고정 섹션 풀고 최종 상태로 정적 표시.
- 폰트 : Google (DM Serif Display, Noto Sans KR 400/500/800/900, Noto Serif KR 300, Playfair Display 400/600/700, Roboto 500) — index.html 에 이미 연결.
  Pretendard (jsdelivr) 연결됨. **Paperlogy** 는 CSS 에서 `@font-face` 로 추가 필요 :
  `https://cdn.jsdelivr.net/gh/projectnoonnu/2408-3@1.0/Paperlogy-{3Light,4Regular,5Medium,6SemiBold,7Bold,9Black}.woff2` (300~900).
  BareunBatang(바른바탕) 은 웹폰트 없음 → `Noto Serif KR` 300 으로 대체.

---

## 6. STEP 01 장면별 데이터 (위쪽 교체 내용)

| 키 | 이미지 | 추천 대상 | 조합 | 설명 |
|---|---|---|---|---|
| monitor (기본, 디자인) | moment-monitor.png | 모니터 근무 직장인 추천 조합 2종 | 0.1mm 심리스 넥 & 숄더 밴드 + 척추 정렬 조끼 | 키보드 타건 시 발생하는 전방 두부 쏠림 하중을 승모근 뒤쪽으로 빠르게 분산 |
| driving (임시) | moment-driving.png | 장거리 운전·출장 추천 조합 2종 | 에어셀 벨트 + 척추 정렬 조끼 | 운전석에서 뒤로 말리는 골반을 세워 요추 곡선과 좌우 균형을 지켜줍니다 |
| standing (임시) | moment-standing.png | 오래 서 있는 날 추천 조합 2종 | 척추 정렬 조끼 + 에어셀 벨트 | 한쪽 다리로 쏠리는 체중을 골반 중심으로 되돌려 허리와 하체의 피로를 덜어줍니다 |
| precision (임시) | moment-precision.png | 정밀 작업자 추천 조합 2종 | 0.1mm 심리스 넥 & 숄더 밴드 + 척추 정렬 조끼 | 손끝에 집중할수록 앞으로 쏠리는 어깨와 목을 뒤로 받쳐 손목·승모근 부담을 줄입니다 |

HTML 에 이미 장면 이미지 4장이 `.step1__photo img[data-moment]` 로 들어가 있음(`is-active` 교체). 텍스트는 `[data-field=for|set|desc]` 교체.

---

## 7. 디자인 수치 메모 (Figma 디자인 상세 기준, 섹션 안 좌표 px)

### 상단바 (h80, 고정)
- 안쪽 폭 1720 가운데 · 로고 DM Serif Display 31px(lh 51.15, tracking .465) 흰색
- 메뉴 : 로고 오른쪽 `padding-left 80`, gap 38, Playfair Display 700 16px tracking -.4 흰색
- 아이콘 4개 22px 칸(아이콘 20px), gap 20, 오른쪽 정렬 · 장바구니 뱃지 17px 원 #352e25, Noto Sans KR 800 9px, 위치 left 15 top -8

### 히어로 (h1080)
- 배경 hero.png opacity .8 + 오버레이 rgba(51,33,18,.4). (Figma 크롭 : 이미지 영역 2041×1677 을 x -8, y -284 에 둠 — cover 와 비교해 맞출 것)
- 제목 묶음 w786, 가운데, 중심 y = 50% − 100.5, gap 29, Playfair 600, color rgba(255,255,255,.8), tracking −5.5368, lh 121 : "SEUMIM" 123.039px(가운데) / "The Gentle Balance" 100px
- 부제 Playfair 400 40px, left 50%−471, top 594, tracking −.4, rgba(255,255,255,.8)
- 캡션 Noto Sans KR 400 10px, tracking 1.8, lh 16.5, left 50%−143, top 942, 흰색

### Our Journey (h1181)
- 배경 #d3b594 + journey.png(1920×1440, top −1.17, cover) opacity .76 + 검정 .2 · border-top 1px #eef0eb
- 라벨 left 799 top 224 : 선 34×1 rgba(255,255,255,.6) · gap 10 · Noto Sans KR 500 12px tracking 2.2 대문자 .6
- 제목 가운데 top 285, Paperlogy 58px lh 77.72 tracking 2 흰색 : 1줄 Light(300) / 2줄 Medium(500)
- 목록 w1320 가운데, top ≈ 452.5, 높이 531 (3줄 각 177) : 줄 = flex gap 29, padding 43 148, border-bottom 1px rgba(255,255,255,.3)
  번호 w76 Noto Sans KR 800 13px tracking 1.04 .6 · 제목 w402 (바른바탕 Light → Noto Serif KR 300) 24px lh 39.6 .9 · 설명 Paperlogy 400 13px lh 21.45 흰색

### 기술 섹션 (h1184, bg #423a34)
- dark-texture.jpg : left −1259, w3552 h1184, cover, `mix-blend-mode: multiply`
- tightness-outline.svg : left −150.07 top −60.61, 1636.145×1264.215 영역, 좌우 반전 + 약간 회전(Figma rotate −179.53° & scaleY −1)
- 사진 : 바깥 left −94.85 top −28.92 (1529.517×1237.45) 안에 rotate −0.88° 요소 1511.127×1214.491,
  mask = tightness-mask.svg (mask-size 1657.664×1263.699, mask-position −68.727 4.789, no-repeat)
  이미지 tightness.png : w112.42% h107.23% left −12.4% top −0.03% + 검정 .2 오버레이
- 라벨 Roboto 500 13px #ceb6a4 tracking 1.56 대문자, x 1276 (상자 1276~1477 오른쪽 정렬), 중심 y 213.36
- "억지로 묶어두지 않고" Paperlogy 300 52px, 가운데 x = 960+533.5, top 257.86
- 제목 Paperlogy 500 64px lh normal, left 1276, top 333.86, 2줄

### 스며들도록 섹션 (h1025, bg #40342b)
- dark-texture.jpg : left −32, w3075 h1025, 좌우 반전, multiply
- gentle-outline.svg : left 423 top −186, 1493×1251
- 사진 : left 433.36 top −190.57, 1660.836×1247.749, mask gentle-mask.svg (size 1577.18×1287.863, pos 33.832 −13.428), gentle.png 꽉 채움 + 검정 .2
- 라벨 x 172 (상자 172~373 오른쪽 정렬), 중심 y 195.36 · 제목 left 172 top 239.86 w726 Paperlogy 500 64px

### 04 Daily Relief (h1904, 흰색) — 스크롤 고정으로 재구성
- 라벨 "04 · Daily Relief" 가운데 top 126, Noto Sans KR 500 12px tracking 2.2 rgba(36,29,27,.6)
- 선 : relief-line-left.svg 좌우 반전 left 76, relief-line-right.svg left 1220, top 212, 각 618.5×1.5
- "억지로 묶어두지 않고" 가운데 top 181 Pretendard 500 52px #353331
- 제목 가운데 top 273 Pretendard 500 72px #353331
- 이미지 daily-relief.png 1130×1412 가운데 top 531, cover, opacity .7
- 캡션 가운데 top 1796, Pretendard 400 32px lh 23.1 tracking 1 #5d5d5d

### 3대 시그니처 (h1765)
- 배경 signature-bg.png cover + 검정 .3
- 라벨 가운데 top 188 Paperlogy 500 12px tracking 5 대문자 .6 · 선 signature-line.svg left 146 top 196 (1628)
- 제목 가운데(x 977.5) top 257 Paperlogy 500 80px tracking 2 흰색
- 02 (가운데) : w622 h972 top 466 가운데. 사진칸 h809 (img h73.1% left 7.54% top 21.71% w84.78%).
  번호 "02" 36px 중심 x 52 top 30 · 선 left 85 top 51 (50) · "Neck and Shoulder Alignment" 20px tracking 2 중심 x 206.5 top 83 (모두 Paperlogy 400 흰색)
  하단 패널 top 809 h163 rgba(245,240,235,.9) · "목 & 어깨 교정" Paperlogy 40px #4a331a 중심 x 159.5 top 865 · 링크 left 401 top 863 (border-bottom 2px #573f1f, padding 10 0, Pretendard 24px #3a3125)
- 01 (왼쪽) : left 184 top 735 w408 h703. 사진칸 w404 h578 (left 50%+2 기준 가운데, img h69.61% left 13.62% top 24.75% w72.74%).
  번호 그룹 top 26 ("01" 중심 x 52, 선 left 85 top 47, "Spinal Alignment" 중심 x 130 top 79)
  패널 left 3 top 578 w405 h125 #f5f0eb opacity .7 · "상체 밸런스" 24px 중심 x 92.5 top 626 · 링크 left 267 top 620 16px
- 03 (오른쪽) : left 1332 top 735 w404 h703. 사진칸 top 26 h552 (img h62.28% left 5.54% top 18.94% w88.83%).
  번호 그룹 top 0 ("03" 중심 x 53, 선 left 86 top 21, "Pelvic Alignment" 중심 x 130 top 53)
  패널 top 578 h125 opacity .7 · "골반 서포트" 중심 x 89.5 top 626 · 링크 left 264 top 620

### USER TEST (bg : linear-gradient(144.13deg, rgba(57,43,34,.2), rgba(223,209,194,.2)), #e1d2c6)
- 라벨 "04 · Daily Relief · 가상 사용자 실착 검증" 가운데 top 253, Paperlogy 500 12px tracking 2.2 rgba(255,255,255,.7) · 선 trial-label-line.svg left 146 top 261
- 제목 가운데(x 959.5) top 305 Paperlogy 400 75px tracking 2 흰색 2줄
- 카드 = 1920×700 띠 3장 (디자인 순서 : 01 → 03 → 02)
  - **01 밴드(모니터)** : band-rect-right.svg (#F0E8DE .8) left 656.85 · band-rect-left.svg (#593B17 .3) left 99 **좌우 반전** ·
    사진 test-monitor.png 영역 left −2, top −103, 1357×906, mask mask-left.svg (size 1360.266×700, pos 2 103)
    텍스트 left 1288 : "USER TEST 01" Paperlogy 600 15px tracking .92 검정 (top 154) / 제목 Paperlogy 500 64px #353331 (중심 y ≈ 245.7) /
    메타 Paperlogy 400 24px #787878 (중심 y ≈ 304) / 수치 Paperlogy 700 48px #454138 (중심 y ≈ 415.7) / 수치 설명 500 24px #787878 (≈ 469.7) /
    선 trial-line-dark.svg top 514 / 제품 500 32px #55463b (top ≈ 540)
  - **03 조끼(셔츠)** : vest-rect.svg (#483722 .69, 2겹) left 0 **좌우 반전** (어두운 패널 왼쪽) ·
    사진 test-shirt.png 오른쪽, 대각선 경계 위 x≈559 → 아래 x≈1260 (mask-right.svg 를 **좌우 반전**해서 씀),
    Figma 값 : 이미지 left 534.72 top −95.47 1651.48×1032.956, mask size 1360.977×700 pos 24.297 95.469
    텍스트 left 94.5 흰색 계열 : 라벨 흰색 / 제목 흰색 / 메타 #d0c6c6 / 수치 흰색 / 설명 #b8b8b8 / 선 trial-line-light.svg / 제품 흰색 (세로 위치는 01과 같음)
  - **02 벨트(좌식)** : belt-rect.svg (#F0E8DE .8) left 656.85 · belt-rect-bottom.svg (#D2C6B7) left 659 top 502 (1261×199) ·
    사진 test-sitting.png **좌우 반전**, mask-left.svg 영역 왼쪽 (Figma : 이미지 left −78 top −31 1438×899, mask pos 78 31)
    텍스트 left 1288 top 162 : flex column gap 90 (라벨~메타 묶음 gap 48) / 메타는 Paperlogy 300 24px #666
- 스크린샷으로 확인한 모양 : 01·02 = 사진 왼쪽(오른쪽 대각선 경계) + 베이지 패널 오른쪽, 03 = 어두운 패널 왼쪽 + 사진 오른쪽

### CARE THAT FITS YOUR DAY (h1233)
- 배경 care.png (w100% h125.14% top 0) + 검정 .2 · border-top 1px #e7e3df
- 라벨 left 85 top 227 Pretendard 16px tracking 3.2 대문자 #e6ded5
- 큰 글자 Playfair 600 136px lh 1.2 rgba(255,255,255,.65) "CARE THAT / FITS YOUR DAY" (라벨 바로 아래)
- 한글 left 85 top 643 Pretendard 500 48px tracking 2 rgba(255,255,255,.8) 2줄 · 설명 left 85 top 762 Pretendard 16px 흰색

### STEP 01 (h1348 bg #d8cdc4 + 추천 띠 h584)
- 라벨 가운데 top 129 Pretendard 16px #1c1c1c · 제목 가운데 top 181 Paperlogy 400 70px #4a4242 2줄
- 큰 이미지 1920×902 top 446 cover (장면별 교체)
- 추천 띠 : bg rgba(255,255,255,.4) + recommend-bg.png opacity .5 (w101.48% left −1.48%) + rgba(120,105,92,.52)
  left 224 : 대상 Paperlogy 500 32px (top 180) / 조합 400 48px (top 286) / 설명 300 20px (top 352), 모두 흰색
  링크 left 1535 top 302, border-bottom 2px 흰색, padding 10 0, Paperlogy 24px

### 지치는 순간 (h4258, bg rgba(65,51,40,.7))
- moments-texture.png : 90° 회전해 4258×1920 로 깔고 opacity .3 × .5
- Driving : 이미지 left −134 top 487 1365×802 (img w114.07% left 8.32%) + rgba(131,112,96,.1) ·
  영문 Playfair 600 136px lh 1.2 opacity .7 가운데 x 1257.5 top 325 · 설명 left 1276 top 698 w544 Paperlogy 400 40px lh 1.3 tracking 2 ·
  태그 left 1276 top 887 300 24px · 링크 left 1276 top 1028 (border-bottom 2px 흰색, Pretendard 24px)
- Standing : 이미지 left 887 top 1555 830×1007 cover · 영문 left 104 top 1689 · 설명 left 104 top 2048 (3줄) · 태그 top 2236 · 링크 left 104 top 2377
- Precision : 영문 left 50%−470 top 2732 · 설명 가운데 top 2928 (2줄) · 태그 left 50%−195 top 3064 · 링크 left 876 top 3175 · 이미지 가운데 top 3144 1619×971 cover

### STEP 02 (h646 bg #d5cfc9, 글자 #4e4740)
- 라벨 left 241 top 233 Pretendard 500 16px · 제목 left 239 top 305 Pretendard 600 55px lh 75.9 tracking 2 · 설명 left 241 top 389 500 24px
- 링크 left 1518 top 415.86 w237 h46, border-bottom 2px, Pretendard 24px

### STEP 03 (h2575 bg #e7e4e1)
- 머리 묶음 가운데 top 242 w880 gap 29 : 라벨 Pretendard 500 14px tracking 2.2 rgba(36,29,27,.6) / 제목 Paperlogy 400 75px tracking 5 #353331 / 설명 Paperlogy 300 30px #766f6b
- AI : 라벨 left 208 top 585 Paperlogy 300 15px · 제목 top 637 500 48px · 이미지 left 208 top 704 911×629 (img w115.09% left −15.12%) ·
  패널 left 1176 top 703 537×630 rgba(255,255,255,.6) radius 5 : 줄 3개 top 142/265/388 (left 29, w ≈ 464~471, h50, border-bottom 1px 검정, Paperlogy 300 36px, 번호 왼쪽·텍스트 오른쪽 정렬) ·
  버튼 top 560 h70 w536 #74695a radius 5, Paperlogy 24px 흰색 가운데
- 오프라인 : 라벨 left 204 top 1533 · 제목 top 1585 · 이미지 left 204 top 1650 911×630 cover · 패널 left 1180 top 1650 (줄 top 143/266/389)

### FAQ (h1324)
- 배경 : 3377×2169 영역 (top −460) 에 faq-bg.png (w100% h260.62% top −25.17%) opacity .5 + rgba(89,79,69,.4)
- 라벨 top 209 가운데 (선 34 + Paperlogy 500 12px tracking 2.2 .6 + 선) · 제목 top 247 Paperlogy 400 75px lh 77.72 tracking 2 흰색
- 목록 w1440 가운데 top 417, border-top 2px rgba(255,255,255,.7)
  질문 줄 h152 : Noto Sans KR 800 26px lh 42 tracking −.8 rgba(255,255,255,.7), 화살표 32px 오른쪽 (x ≈ 1402)
  답 : Noto Sans KR 400 24px lh 38 흰색 (열린 높이 238) · 줄 border-bottom 1px rgba(255,255,255,.4), 마지막 2px 흰색

### 푸터 (bg #645546, padding 86 0 120, 글자 흰색 Paperlogy)
- 안쪽 w1320 : grid 370 / 246.66 / 246.67 / 246.67, gap 70
- 1열 : 로고 "SEUMIM" 35px lh 46.2 tracking .42 + "0.1mm" 700 12px · 소개 700 13px lh 19.8 w370
- 2~4열 제목 700 14.5px (padding-top 4) · 목록 padding-top 20, 항목 700 12px lh 18.15 (항목 사이 12)
- 3·4열 border-left 1px rgba(255,255,255,.2) padding-left 34 · 전화 900 25.5px lh 37.95 (padding-top 20), 그 아래 목록 padding-top 10
- 하단 : padding-top 80 → border-top 1px .2, padding-top 24, 양끝 정렬, 11px lh 16.5, 링크 gap 22

---

## 8. 이미지 (`seumim/images/`)

hero.png · journey.png · dark-texture.jpg · tightness.png / -mask.svg / -outline.svg · gentle.png / -mask.svg / -outline.svg ·
daily-relief.png · relief-line-left/right.svg · signature-bg.png · signature-line.svg · product-spine/neck/pelvic.png · product-line.svg ·
test-monitor/shirt/sitting.png · band-rect-left/right.svg · vest-rect.svg · belt-rect.svg · belt-rect-bottom.svg · mask-left/right.svg ·
trial-label-line.svg · trial-line-dark/light.svg · care.png · moment-monitor/driving/standing/precision.png · recommend-bg.png ·
moments-texture.png · care-ai.png · care-offline.jpg · faq-bg.png · icon-search/login/mypage/cart.svg

- dark-texture, care-offline 은 실제 JPEG 이라 확장자를 .jpg 로 바꿔 둠.
- 전체 약 45MB (PNG 원본). 완성 후 WebP 변환으로 용량 줄일지 사용자에게 제안할 것.
- 원본 방향 확인 결과 : hero·test-shirt 는 그대로, **test-sitting 은 좌우 반전**해서 써야 디자인과 같음.

---

## 9. 다음에 할 일 (순서)

1. `seumim/css/style.css` 작성 (7번 수치 그대로, 5번 단위 방침)
2. `seumim/js/main.js` 작성 : `--u` 설정 · 상단바(맨 위 이동/스크롤 시 배경) · data-reveal · Relief 고정 확대 · Trial 카드 쌓기 · CARE 텍스트 리빌 · STEP 01 장면 교체(6번 데이터) · FAQ 아코디언 · reduced-motion
3. 헤드리스 크롬으로 섹션별 렌더 → Figma 스크린샷과 비교·수정
   (예 : `chrome --headless=new --screenshot --window-size=1920,1080` / 긴 페이지는 섹션별로 스크롤해서 캡처)
4. 포트폴리오 `index.html` SEUMIM 카드 **Site** 버튼 → `seumim/index.html`
5. 사용자 확인 후 커밋 (push 는 사용자가 직접 — Pages 배포가 사용자 push 에서만 동작했음)
