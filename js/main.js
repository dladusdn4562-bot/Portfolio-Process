(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

  const loadImage = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(img);
      img.src = src;
    });

  /* =========================================================
     1. INTRO — 지퍼가 위에서부터 내려오며 0% → 100%
     ========================================================= */
  const intro = document.getElementById('intro');
  const canvas = document.getElementById('introCanvas');
  const percentEl = document.getElementById('introPercent');
  const ctx = canvas.getContext('2d');

  const OPEN_DURATION = 5200;   // 지퍼 하강 곡선 전체 길이 (손잡이는 화면 아래로 빠져나갈 때까지 멈추지 않고 내려감)
  const CURTAIN_OVERLAP = 320;  // 100% 직전 이 시간(ms)부터 커튼이 열리기 시작 → 끊김 없이 이어짐
  const CURTAIN_DURATION = 2100; // 양쪽 원단이 커튼처럼 옆으로 열리는 시간
  const SKIP_SPEED = 5;         // 클릭 시 남은 연출을 이 배속으로 빠르게 재생
  const ANGLE = (32 * Math.PI) / 180; // V 의 반각

  let W = 0, H = 0, dpr = 1, S = 1; // S: 지퍼 원본 px → 화면 px 배율
  let denim, teeth, pull;
  let pageLoaded = document.readyState === 'complete';
  window.addEventListener('load', () => { pageLoaded = true; });
  setTimeout(() => { pageLoaded = true; }, 6000); // 안전장치 : 외부 폰트 등이 늦어도 6초 뒤엔 인트로가 계속 진행

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    S = clamp(W * 0.042, 46, 84) / 64; // 지퍼 폭 = 화면의 약 4%
  }

  // 원단 이미지를 화면 전체에 cover 로 그림
  function drawDenim() {
    const ir = denim.width / denim.height;
    const sr = W / H;
    let dw, dh;
    if (sr > ir) { dw = W; dh = W / ir; } else { dh = H; dw = H * ir; }
    ctx.drawImage(denim, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  /* ---------------------------------------------------------
     지퍼 렌더러 (인트로)
     z = { ctx, W, H, dpr, S, teeth, pull, drawFabric, under }
     --------------------------------------------------------- */

  /**
   * 지퍼 이빨 스트립을 세로로 이어 그림 (현재 좌표계 기준, x 중심 0)
   * phase : 화면상 원래 y 좌표 — 이빨이 지퍼 손잡이를 따라 자연스럽게 흐르도록
   */
  function drawTeeth(z, srcX, srcW, y0, y1, phase) {
    const { ctx, teeth, S } = z;
    const tw = teeth.width * S;
    const th = teeth.height * S;
    const dx = -tw / 2 + srcX * S;
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx - 1, y0, srcW * S + 2, y1 - y0);
    ctx.clip();
    const start = Math.floor((y0 + phase) / th) * th - phase;
    for (let y = start; y < y1; y += th) {
      ctx.drawImage(teeth, srcX, 0, srcW, teeth.height, dx, y, srcW * S, th + 0.5);
    }
    ctx.restore();
  }

  /**
   * apexY : 지퍼 손잡이 위치 (위쪽은 V 로 열려 있고 아래쪽은 잠김)
   * spread : 좌우 원단이 커튼처럼 벌어진 거리
   */
  function renderZipper(z, apexY, spread) {
    const { ctx, W, H, dpr, S, teeth, pull } = z;
    const cx = W / 2;
    const sin = Math.sin(ANGLE);
    const cos = Math.cos(ANGLE);
    const far = Math.hypot(W, H) * 2;
    const half = teeth.width / 2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (z.under) { ctx.fillStyle = z.under; ctx.fillRect(0, 0, W, H); } // 원단이 벌어진 틈으로 보이는 안감

    // 좌/우 원단 (+ 열린 쪽 지퍼 이빨)
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * spread, 0); // 커튼처럼 양옆으로

      // 원단 조각
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx + side * sin * far, apexY - cos * far);
      ctx.lineTo(cx, apexY);
      ctx.lineTo(cx, H + 10);
      ctx.lineTo(cx + side * far, H + 10);
      ctx.lineTo(cx + side * far, apexY - cos * far);
      ctx.closePath();
      ctx.clip();
      z.drawFabric();
      ctx.restore();

      // 열린 쪽 이빨 (손잡이 위로 V 를 따라)
      if (apexY > 0) {
        ctx.save();
        ctx.translate(cx, apexY);
        ctx.rotate(side * ANGLE);
        const srcX = side < 0 ? 0 : half;
        const len = apexY / cos + 40;
        drawTeeth(z, srcX, half, -len, 0, apexY);
        ctx.restore();
      }
      ctx.restore();
    });

    // 아직 잠긴 아래쪽 지퍼
    if (apexY < H) {
      ctx.save();
      ctx.translate(cx, 0);
      drawTeeth(z, 0, teeth.width, Math.max(apexY, 0), H, 0);
      ctx.restore();
    }

    // 지퍼 손잡이
    const pw = pull.width * S;
    const ph = pull.height * S;
    ctx.drawImage(pull, cx - pw / 2, apexY - 6 * S, pw, ph);
  }

  /**
   * 지퍼 연출의 시간축 (인트로 기준 : 지퍼 하강 → 커튼 열림)
   * (지퍼 하강과 커튼 열림을 하나의 시간축으로)
   * startY : 0% 일 때 손잡이 위치 (손잡이 위에 퍼센트가 보일 만큼)
   */
  function zipperTimeline(z, startY) {
    const endY = () => z.H + 6 * z.S;   // 100% : 손잡이가 화면 맨 아래를 빠져나감
    const travelY = () => z.H * 1.35;   // 하강 곡선의 실제 끝(화면 밖) — 100% 시점에도 속도가 남아 있음

    // 100% 가 되는 시각 (easeInOutSine 역함수)
    const t100 = () => {
      const k = clamp((endY() - startY()) / (travelY() - startY()), 0, 1);
      return (Math.acos(1 - 2 * k) / Math.PI) * OPEN_DURATION;
    };
    const curtainFrom = () => t100() - CURTAIN_OVERLAP;
    const total = () => curtainFrom() + CURTAIN_DURATION;

    // 전체 연출을 하나의 시간축(vt)으로 처리 → 지퍼 하강과 커튼 열림이 끊김 없이 이어짐
    const stateAt = (vt) => {
      const y0 = startY();
      const apexY = y0 + (travelY() - y0) * easeInOutSine(clamp(vt / OPEN_DURATION, 0, 1));
      const pct = clamp((apexY - y0) / (endY() - y0), 0, 1);
      const sp = clamp((vt - curtainFrom()) / CURTAIN_DURATION, 0, 1);
      const reach = z.W / 2 + Math.tan(ANGLE) * z.H + z.teeth.width * z.S; // 화면 밖으로 완전히 빠지는 거리
      // 100% 가 된 뒤 커튼이 열리는 동안 퍼센트는 서서히 사라짐
      const pctAlpha = 1 - clamp((vt - t100()) / (CURTAIN_DURATION * 0.35), 0, 1);
      return { apexY, pct, pctAlpha, sp, spread: reach * easeInOutSine(sp), pctY: Math.min(apexY, endY()) };
    };

    return { t100, curtainFrom, total, stateAt };
  }

  // 퍼센트는 항상 지퍼 손잡이 바로 위에 붙어서 함께 움직임
  function placePercent(el, S, p, apexY, alpha) {
    el.textContent = `${Math.round(p * 100)} %`;
    const h = el.offsetHeight || 100;
    el.style.transform = `translate(-50%, ${apexY - h - 4 * S}px)`;
    el.style.opacity = alpha;
  }

  // 인트로용 지퍼 (화면 전체, 데님 원단) — 값은 resize() 가 갱신
  const iz = {
    ctx, drawFabric: drawDenim,
    get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get S() { return S; },
    get teeth() { return teeth; }, get pull() { return pull; },
  };

  const zipperAssets = Promise.all([
    loadImage('images/zipper-teeth.png'),
    loadImage('images/zipper-pull.png'),
  ]);

  async function runIntro() {
    if (reduceMotion) { finishIntro(); return; }

    [denim, [teeth, pull]] = await Promise.all([loadImage('images/denim-bg.jpg'), zipperAssets]);

    resize();
    window.addEventListener('resize', resize);

    // 0% : 손잡이 위에 퍼센트가 보일 만큼만 내려온 위치에서 시작
    const startY0 = (percentEl.offsetHeight || 100) + 4 * S;
    const { t100, curtainFrom, total, stateAt } = zipperTimeline(iz, () => startY0);

    const draw = (vt) => {
      const st = stateAt(vt);
      iz.under = st.sp > 0 ? `rgba(0, 0, 0, ${((1 - st.sp) ** 2).toFixed(3)})` : '#000';
      renderZipper(iz, st.apexY, st.spread);
      placePercent(percentEl, S, st.pct, st.pctY, st.pctAlpha);
      return st;
    };

    // [개발용] index.html?intro=0.5 → 해당 시점의 정지 화면 확인 (1 보다 크면 벌어지는 단계)
    const debugP = new URLSearchParams(location.search).get('intro');
    if (debugP === 'skip') { intro.remove(); document.body.classList.remove('is-loading'); startHero(); return; }
    if (debugP !== null) {
      const v = parseFloat(debugP);
      const vt = v <= 1 ? t100() * v : t100() + (total() - t100()) * (v - 1);
      const still = () => { draw(vt); requestAnimationFrame(still); };
      still();
      return;
    }

    let vt = 0;
    let speed = 1;
    let last = performance.now();

    intro.addEventListener('click', () => { speed = SKIP_SPEED; });

    const frame = (now) => {
      vt += (now - last) * speed;
      last = now;
      // 리소스가 덜 받아졌으면 커튼이 열리기 직전에서 대기
      if (!pageLoaded) vt = Math.min(vt, curtainFrom());

      const st = draw(vt);

      if (st.sp > 0) intro.classList.add('is-done');

      if (vt >= total()) { finishIntro(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function finishIntro() {
    window.removeEventListener('resize', resize);
    intro.remove();
    document.body.classList.remove('is-loading');
    startHero(); // 커튼이 완전히 열린 뒤에 도장 연출 시작
  }

  /* =========================================================
     2. HERO — 미싱이 'DESIGN PORTFOLIO' 윤곽을 따라 한 땀씩 박음
     · images/hero-stitch.png       : 원단 사진에서 분리한 레드 박음질 (글자 영역 792×342)
     · images/hero-stitch-order.png : 픽셀마다 박히는 순서 (R·G = 16bit, 단어 윤곽을 따라 한 줄기로 이어짐)
     ========================================================= */
  const stitchCanvas = document.getElementById('heroStitch');
  const needle = document.getElementById('heroNeedle');
  const heroFills = [...document.querySelectorAll('.hero__fill')];
  const SEW_DURATION = 4000;  // 전체 박음질 시간
  const STITCH_MS = 32;       // 한 땀 간격 — 미싱처럼 '타닥타닥' 끊어서 박힘
  const STITCH_BOX = { x: 440, y: 262, w: 792, h: 342, iw: 1672, ih: 941 }; // 원단 이미지 안 글자 영역
  let heroStarted = false;

  const imageData = (img) => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    return cx.getImageData(0, 0, img.width, img.height).data;
  };

  // file:// 로 열면 브라우저가 이미지 픽셀 읽기(getImageData)를 막음 → data URI 판(js/hero-stitch-data.js)으로 다시 시도
  const loadStitchFallback = () =>
    new Promise((resolve, reject) => {
      if (window.HERO_STITCH_DATA) { resolve(window.HERO_STITCH_DATA); return; }
      const s = document.createElement('script');
      s.src = 'js/hero-stitch-data.js';
      s.onload = () => resolve(window.HERO_STITCH_DATA);
      s.onerror = reject;
      document.head.appendChild(s);
    });

  const readStitchPixels = (stitchSrc, orderSrc) =>
    Promise.all([loadImage(stitchSrc), loadImage(orderSrc)])
      .then(([stitchImg, orderImg]) => [imageData(stitchImg), imageData(orderImg), stitchImg]);

  // 박음질 데이터 : 실이 있는 픽셀을 박히는 순서대로 정렬
  const stitchData = readStitchPixels('images/hero-stitch.png', 'images/hero-stitch-order.png')
    .catch(() => loadStitchFallback().then((d) => readStitchPixels(d.stitch, d.order)))
    .then(([color, ord, stitchImg]) => {
      const list = [];
      for (let i = 0; i < color.length / 4; i++) {
        if (color[i * 4 + 3] > 0) list.push(i);
      }
      const key = (i) => ord[i * 4] * 256 + ord[i * 4 + 1];
      list.sort((a, b) => key(a) - key(b));
      return { color, order: Uint32Array.from(list), w: stitchImg.width, h: stitchImg.height };
    });

  function startHero() {
    if (heroStarted) return;
    heroStarted = true;

    stitchData.then(({ color, order, w, h }) => {
      const sctx = stitchCanvas.getContext('2d');
      const out = sctx.createImageData(w, h);
      let shown = 0;

      // count 번째 픽셀까지 실을 박음
      const sewTo = (count) => {
        for (; shown < count; shown++) {
          const i = order[shown] * 4;
          out.data[i] = color[i];
          out.data[i + 1] = color[i + 1];
          out.data[i + 2] = color[i + 2];
          out.data[i + 3] = color[i + 3];
        }
        sctx.putImageData(out, 0, 0);
        const p = count / order.length;
        heroFills.forEach((f) => { if (p >= parseFloat(f.dataset.at) - 1e-6) f.classList.add('is-on'); });
      };

      // 바늘 : 방금 박힌 자리 (최근 픽셀 몇 개의 평균으로 떨림 방지)
      const placeNeedle = (lift) => {
        const n = Math.min(24, shown);
        let sx = 0, sy = 0;
        for (let k = shown - n; k < shown; k++) { sx += order[k] % w; sy += Math.floor(order[k] / w); }
        const x = (STITCH_BOX.x + sx / n) / STITCH_BOX.iw * 100;
        const y = (STITCH_BOX.y + sy / n) / STITCH_BOX.ih * 100;
        needle.style.left = `${x}%`;
        needle.style.top = `${y}%`;
        needle.style.setProperty('--lift', `${(-lift).toFixed(1)}px`);
      };

      // [개발용] index.html?intro=skip&sew=0.5 → 박음질 50% 시점 정지 화면
      const debugSew = new URLSearchParams(location.search).get('sew');
      if (reduceMotion || debugSew !== null) {
        sewTo(Math.round(order.length * (reduceMotion ? 1 : clamp(parseFloat(debugSew), 0, 1))));
        if (!reduceMotion && shown > 0 && shown < order.length) { placeNeedle(0); needle.classList.add('is-on'); }
        return;
      }

      const DELAY = 700; // 커튼이 열린 뒤 잠시 원단을 보여주고 시작
      let t0 = null;
      const tick = (now) => {
        if (t0 === null) t0 = now + DELAY;
        const el = now - t0;
        if (el < 0) { requestAnimationFrame(tick); return; }
        const steps = Math.floor(el / STITCH_MS);
        const p = clamp((steps * STITCH_MS) / SEW_DURATION, 0, 1);
        sewTo(Math.round(order.length * p));
        if (p < 1) {
          const phase = (el % STITCH_MS) / STITCH_MS;
          placeNeedle(Math.sin(phase * Math.PI) * 9); // 땀 사이에서 올라갔다가 땀마다 원단에 꽂힘
          needle.classList.add('is-on');
          requestAnimationFrame(tick);
        } else {
          needle.classList.remove('is-on');
        }
      };
      requestAnimationFrame(tick);
    });
  }

  /* =========================================================
     3. ABOUT — 스크롤하면 스티커·사진이 붙고 글이 차례로 생겨남 + 스킬 게이지 채움
     ========================================================= */
  const revealGroups = [
    document.querySelectorAll('.about__profile .reveal'),
    document.querySelectorAll('.about__content > .reveal, .about__row .about__block:first-child .reveal'),
    document.querySelectorAll('.about__block--cert .reveal'),
    document.querySelectorAll('.about__skills .reveal'),
  ];
  revealGroups.forEach((group) => {
    group.forEach((el, i) => el.style.setProperty('--delay', `${0.6 + i * 0.15}s`));
  });

  // 스티커 붙이기 : 섹션이 들어오면 사진 → 장식 스티커가 하나씩 꾹 눌려 붙음
  const stickAll = (els, step, start = 0) =>
    els.forEach((el, i) => {
      el.style.setProperty('--delay', `${start + i * step}s`);
      el.classList.add('is-stuck');
    });

  const about = document.getElementById('about');
  const aboutStickers = [
    about.querySelector('.about__photo'),
    ...about.querySelectorAll('.about__stickers .stick, .about__info .stick'),
    ...about.querySelectorAll('.about__label .stick'),
  ];
  new IntersectionObserver(
    (entries, obs) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      stickAll(aboutStickers, 0.32);
    },
    { threshold: 0.3 }
  ).observe(about);

  // 프로젝트 카드 : 함께 화면에 들어온 카드끼리 왼쪽부터 순서대로 아래→위로 올라옴
  // (한 줄에 1장씩 보이는 모바일에서는 들어오는 즉시 올라옴)
  const CARD_STEP = 0.35;
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((entry, i) => {
          entry.target.style.setProperty('--delay', `${i * CARD_STEP}s`);
          entry.target.classList.add('is-visible');
          cardObserver.unobserve(entry.target);
        });
    },
    { threshold: 0.1 }
  );
  document.querySelectorAll('.projects .card.reveal').forEach((el) => cardObserver.observe(el));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('is-visible');
        if (el.classList.contains('skill')) {
          const delay = parseFloat(getComputedStyle(el).getPropertyValue('--delay')) || 0;
          setTimeout(() => el.classList.add('is-filled'), delay * 1000 + 250);
        }
        revealObserver.unobserve(el);
      });
    },
    { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
  );
  document.querySelectorAll('.reveal:not(.projects .card)').forEach((el) => revealObserver.observe(el));

  /* =========================================================
     5. FOOTER — 뒷 배경 스티커가 하나씩 붙고, 마지막으로 오토바이 → 자동차 → 와펜
     ========================================================= */
  const footer = document.getElementById('footer');
  const footerBgPieces = [...footer.querySelectorAll('.footer__bg .stick')];
  const footerHero = ['.footer__moto', '.footer__car', '.footer__patch'].map((q) => footer.querySelector(q));
  const BG_STEP = 0.3;   // 뒷 스티커 사이 간격(초)
  const HERO_STEP = 0.8; // 마지막 큰 스티커 사이 간격(초)

  new IntersectionObserver(
    (entries, obs) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      stickAll(footerBgPieces, BG_STEP);
      stickAll(footerHero, HERO_STEP, footerBgPieces.length * BG_STEP + 0.6);
    },
    { threshold: 0.35 }
  ).observe(footer);

  /* =========================================================
     고정 메뉴 — 태그를 누르면 메뉴가 펼쳐짐
     ========================================================= */
  const tagNav = document.getElementById('tagNav');
  const tagNavBtn = document.getElementById('tagNavBtn');

  const setMenu = (open) => {
    tagNav.classList.toggle('is-open', open);
    tagNavBtn.setAttribute('aria-expanded', String(open));
  };

  tagNavBtn.addEventListener('click', () => setMenu(!tagNav.classList.contains('is-open')));
  tagNav.querySelectorAll('.tag-nav__menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => { if (!tagNav.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tagNav.classList.contains('is-open')) { setMenu(false); tagNavBtn.focus(); }
  });

  // 새로고침 시 항상 맨 위에서 시작
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  runIntro();
})();
