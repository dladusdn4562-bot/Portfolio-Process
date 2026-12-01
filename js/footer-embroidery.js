/* =========================================================
   FINISH 문구 — Canvas 자수 레이어 (denim_embroidery_demo.html 의 렌더링 방식)
   · 글자 안을 짧은 가로 실땀(새틴 스티치)으로 촘촘히 채움
   · 실땀마다 접촉 그림자 → 색 실 → 윗면 하이라이트, 길이·기울기는 조금씩 불규칙
   · 실 아래 눌린 원단(어두운 밑실) + 가장자리 바늘 자국 + 은은한 광택
   글자 모양은 js/footer-stitch-paths.js 의 윤곽 데이터(Path2D)를 그대로 써서
   SVG 박음질 애니메이션·배경과 정확히 정렬되고, SVG viewBox 단위로 그려서 화면 크기가 바뀌어도
   위치·비율이 그대로 유지됨. 결과 이미지는 main.js 가 글자 채움(새틴 무늬)으로 사용.

   문구를 바꾸려면 : tools/README.md 참고 (tools/gen_stitch_paths.py 로 윤곽 데이터 재생성)
   ========================================================= */
(() => {
  'use strict';

  /* ---- 쉽게 바꾸는 값 ---------------------------------------------------
     길이 단위는 SVG viewBox 단위 (문구 글자 크기 40 기준).
     데모(글자 약 100px)의 px 값 × 0.4 와 같은 비율 */
  const CONFIG = {
    threadColor: '#ab3235',      // 실 색상
    stitchSpacing: 1.4,          // 박음질 간격 (실땀 줄 사이) — 데모 3.5px
    stitchLength: [4.4, 9.6],    // 실땀 길이 범위 — 데모 11~24px
    stitchJitter: 0.76,          // 실땀 세로 흔들림 — 데모 ±0.95px
    stitchIncline: 0.52,         // 실땀 기울기 흔들림 — 데모 ±0.65px
    threadWidth: 0.76,           // 실 두께 — 데모 1.9px
    fiberDensity: 0.072,         // 잔털 실오라기 밀도 (단위 면적당 개수)
    renderScale: 4,              // 렌더 해상도 (viewBox 1 단위 = 4px → 약 1500px 폭)
    seed: 73325,                 // 실땀 배치 난수 (바꾸면 다른 무늬)
  };
  /* -------------------------------------------------------------------- */

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const mulberry32 = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const brighten = (hex, amt) => {
    const h = hex.slice(1);
    return '#' + [0, 2, 4]
      .map((i) => clamp(parseInt(h.slice(i, i + 2), 16) + amt, 0, 255).toString(16).padStart(2, '0'))
      .join('');
  };

  // 크기 w×h(viewBox 단위) 캔버스, 좌표계는 viewBox 단위
  function makeLayer(w, h, R) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * R);
    cv.height = Math.ceil(h * R);
    const c = cv.getContext('2d');
    c.scale(R, R);
    return { cv, c };
  }

  /**
   * 자수 레이어 렌더
   * @param data window.FOOTER_STITCH_PATHS ({ w, h, paths:[{d}] })
   * @param opts CONFIG 일부를 덮어쓸 값 (선택)
   * @returns HTMLCanvasElement (투명 배경, 크기 data.w × data.h × renderScale)
   */
  function renderCanvas(data, opts = {}) {
    const cfg = { ...CONFIG, ...opts };
    const { w: W, h: H } = data;
    const R = cfg.renderScale;
    const color = cfg.threadColor;
    const rng = mulberry32(cfg.seed);

    // 글자 모양 (윤곽 데이터 전체를 하나의 경로로 → 0·ㅇ 등의 속 구멍 유지)
    const text = new Path2D(data.paths.map((p) => p.d).join(''));
    const sheenPath = new Path2D();
    sheenPath.addPath(text, new DOMMatrix().translate(-0.26, -0.4));

    const { cv: layerCv, c: layer } = makeLayer(W, H, R);

    // 1) 밑실 : 실 아래 눌린 원단 (떠 있는 그림자처럼 보이지 않게)
    layer.save();
    layer.shadowColor = 'rgba(0, 0, 0, .92)';
    layer.shadowBlur = 5 * 0.4 * R;
    layer.shadowOffsetY = 4 * 0.4 * R;
    layer.fillStyle = 'rgba(54, 7, 10, .95)';
    layer.fill(text);
    layer.restore();

    // 2) 바늘 자국 : 가장자리의 가는 어두운 테두리
    layer.save();
    layer.strokeStyle = 'rgba(50, 4, 6, .56)';
    layer.lineWidth = 3 * 0.4;
    layer.lineJoin = 'round';
    layer.stroke(text);
    layer.restore();

    // 3) 새틴 실땀 : 가로로 짧은 실땀을 줄줄이, 길이·높이·기울기를 조금씩 불규칙하게
    const { cv: stCv, c: sc } = makeLayer(W, H, R);
    sc.fillStyle = brighten(color, -15);                 // 실 사이로 보이는 그늘
    sc.fillRect(0, 0, W, H);
    sc.lineCap = 'round';

    const shadow = new Path2D();
    const shine = [];                                    // [alpha, path]
    const tones = new Map();                             // 실 색 톤별로 모아서 한 번에 그림
    const tone = (amt) => {
      if (!tones.has(amt)) tones.set(amt, new Path2D());
      return tones.get(amt);
    };
    const shineBuckets = Array.from({ length: 6 }, () => new Path2D());
    const [lenMin, lenMax] = cfg.stitchLength;
    const tw = cfg.threadWidth;
    for (let y = 0; y < H + cfg.stitchSpacing; y += cfg.stitchSpacing) {
      let x = -lenMax;
      while (x < W + lenMax) {
        const length = lenMin + rng() * (lenMax - lenMin);
        const shift = (rng() - 0.5) * cfg.stitchJitter;
        const incline = (rng() - 0.5) * cfg.stitchIncline;
        // 접촉 그림자
        shadow.moveTo(x, y + 0.48 + shift);
        shadow.lineTo(x + length, y + 0.4 + shift + incline);
        // 색 실 (톤을 6단계로 모음)
        const amt = Math.round((rng() * 30 - 9) / 6) * 6;
        const p = tone(amt);
        p.moveTo(x, y + shift);
        p.lineTo(x + length, y + shift + incline);
        // 꼬인 실 윗면에 걸리는 빛
        const sb = shineBuckets[Math.floor(rng() * shineBuckets.length)];
        sb.moveTo(x + 0.12, y - 0.27 + shift);
        sb.lineTo(x + length - 0.2, y - 0.27 + shift + incline);
        x += length - 0.08 + rng() * 0.56;
      }
    }
    shineBuckets.forEach((p, i) => shine.push([0.16 + (i / (shineBuckets.length - 1)) * 0.18, p]));

    sc.strokeStyle = 'rgba(39, 5, 8, .48)';
    sc.lineWidth = tw * 1.05;
    sc.stroke(shadow);
    sc.lineWidth = tw;
    tones.forEach((p, amt) => { sc.strokeStyle = brighten(color, amt); sc.stroke(p); });
    sc.lineWidth = tw * 0.36;
    shine.forEach(([a, p]) => { sc.strokeStyle = `rgba(255, 163, 154, ${a.toFixed(3)})`; sc.stroke(p); });

    // 4) 잔털 실오라기 : 너무 반듯한 디지털 느낌 방지
    const fiberLight = new Path2D(), fiberDark = new Path2D();
    const fibers = Math.round(W * H * cfg.fiberDensity);
    for (let n = 0; n < fibers; n++) {
      const fx = rng() * W, fy = rng() * H;
      const f = rng() > 0.6 ? fiberLight : fiberDark;
      f.moveTo(fx, fy);
      f.lineTo(fx + 0.6 + rng() * 1.4, fy + (rng() - 0.5) * 0.4);
    }
    sc.lineWidth = 0.27;
    sc.strokeStyle = 'rgba(255, 179, 167, .22)'; sc.stroke(fiberLight);
    sc.strokeStyle = 'rgba(45, 3, 9, .24)'; sc.stroke(fiberDark);

    // 글자 안쪽만 남김
    sc.globalCompositeOperation = 'destination-in';
    sc.fill(text);
    sc.globalCompositeOperation = 'source-over';

    layer.save();
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.drawImage(stCv, 0, 0);
    layer.restore();

    // 5) 실 표면의 은은한 광택 (일부러 약하게)
    layer.save();
    layer.globalAlpha = 0.16;
    layer.strokeStyle = brighten(color, 52);
    layer.lineWidth = 0.32;
    layer.stroke(sheenPath);
    layer.restore();

    return layerCv;
  }

  /** 자수 레이어를 이미지 URL 로 (SVG 패턴 채움용) */
  function renderURL(data, opts) {
    const cv = renderCanvas(data, opts);
    return new Promise((resolve) => {
      if (cv.toBlob) cv.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : cv.toDataURL()), 'image/png');
      else resolve(cv.toDataURL());
    });
  }

  window.FooterEmbroidery = { CONFIG, renderCanvas, renderURL };
})();
