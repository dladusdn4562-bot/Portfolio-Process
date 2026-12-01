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

  const OPEN_DURATION = 3600;   // 지퍼 하강 곡선 전체 길이 (손잡이는 화면 아래로 빠져나갈 때까지 멈추지 않고 내려감)
  const CURTAIN_OVERLAP = 220;  // 100% 직전 이 시간(ms)부터 커튼이 열리기 시작 → 끊김 없이 이어짐
  const CURTAIN_DURATION = 1400; // 양쪽 원단이 커튼처럼 옆으로 열리는 시간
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
     공용 지퍼 렌더러 — 인트로(열기)와 피니쉬(닫기)가 함께 사용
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
   * FINISH 는 이 시간축을 거꾸로 재생해서 '되감기' 처럼 닫힘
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
     2. HERO — 도장이 쾅 찍히고 텍스트가 남음 (반동/흔들림 없음)
     ========================================================= */
  const stamp = document.getElementById('heroStamp');
  const shadow = document.getElementById('heroShadow');
  const heroText = document.getElementById('heroText');
  let heroStarted = false;

  function startHero() {
    if (heroStarted) return;
    heroStarted = true;

    if (reduceMotion || !stamp.animate) {
      heroText.style.opacity = 1;
      return;
    }

    // 커튼이 완전히 열린 뒤 화면을 잠시 보여주고 나서 도장이 찍힘
    const DOWN = 700, HOLD = 160, UP = 750, DELAY = 500;
    const total = DOWN + HOLD + UP;
    const hit = DOWN / total;
    const lift = (DOWN + HOLD) / total;

    stamp.animate(
      [
        { offset: 0, opacity: 1, transform: 'translateY(-115%) scale(1.06)', easing: 'cubic-bezier(.55,0,.9,.4)' },
        { offset: hit, opacity: 1, transform: 'translateY(0) scale(1)' },
        { offset: lift, opacity: 1, transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(.4,0,.2,1)' },
        { offset: 1, opacity: 1, transform: 'translateY(-125%) scale(1.04)' },
      ],
      { duration: total, delay: DELAY, fill: 'forwards' }
    ).finished.then(() => { stamp.style.display = 'none'; });

    shadow.animate(
      [
        { offset: 0, opacity: 0, transform: 'scale(1.5)', easing: 'cubic-bezier(.55,0,.9,.4)' },
        { offset: hit, opacity: 1, transform: 'scale(1)' },
        { offset: lift, opacity: 1, transform: 'scale(1)', easing: 'cubic-bezier(.4,0,.2,1)' },
        { offset: 1, opacity: 0, transform: 'scale(1.5)' },
      ],
      { duration: total, delay: DELAY, fill: 'forwards' }
    );

    // 도장이 닿는 순간 잉크가 찍힘
    heroText.animate(
      [
        { opacity: 0, filter: 'blur(1.5px)' },
        { opacity: 1, filter: 'blur(0)' },
      ],
      { duration: 140, delay: DELAY + DOWN, fill: 'forwards', easing: 'ease-out' }
    );

    // [개발용] index.html?intro=skip&stamp=900 → 도장 애니메이션 900ms 시점에서 정지
    const debugT = new URLSearchParams(location.search).get('stamp');
    if (debugT !== null) {
      [stamp, shadow, heroText].forEach((el) =>
        el.getAnimations().forEach((a) => { a.pause(); a.currentTime = parseFloat(debugT); })
      );
    }
  }

  /* =========================================================
     3. ABOUT — 스크롤 시 차례로 등장 + 스킬 게이지 채움
     ========================================================= */
  const revealGroups = [
    document.querySelectorAll('.about__profile .reveal'),
    document.querySelectorAll('.about__title .reveal'),
    document.querySelectorAll('.about__col:first-child .reveal'),
    document.querySelectorAll('.about__col:last-child .reveal'),
  ];
  revealGroups.forEach((group) => {
    group.forEach((el, i) => el.style.setProperty('--delay', `${i * 0.08}s`));
  });

  // 프로젝트 카드 : 함께 화면에 들어온 카드끼리 왼쪽부터 순서대로 아래→위로 올라옴
  // (한 줄에 1장씩 보이는 모바일에서는 들어오는 즉시 올라옴)
  const CARD_STEP = 0.22;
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
     5. FOOTER — 미싱으로 박듯 글자 윤곽을 따라 한 땀씩 박음질
     (글자 윤곽 데이터 : js/footer-stitch-paths.js)
     ========================================================= */
  const footerEmb = document.getElementById('footerEmb');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STITCH_LEN = 2.4;   // 한 땀(실) 길이
  const STITCH_GAP = 1.3;   // 땀 사이 간격(바늘 구멍)
  const PERIOD = STITCH_LEN + STITCH_GAP;
  const SEW_SPEED = 1700;   // 초당 박히는 길이(px) — 미싱 속도
  const THREAD = '#d01c22';   // 박음질 실 : 주머니 박음질과 같은 포인트 레드

  const svgEl = (tag, attrs = {}, parent) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (parent) parent.appendChild(el);
    return el;
  };

  let sew = null;

  function buildStitches() {
    const data = window.FOOTER_STITCH_PATHS;
    if (!data) return false;

    const svg = svgEl('svg', {
      class: 'emb', 'aria-hidden': 'true',
      viewBox: `0 0 ${data.w} ${data.h}`, width: data.w, height: data.h,
    });
    // 밑그림 박음질 (글자 윤곽) — 자수가 채워지면 그 아래로 덮임
    const threadG = svgEl('g', {
      fill: 'none', stroke: THREAD, 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);

    // 자수 채움 : 미리 렌더링한 새틴 스티치 이미지 (images/embroidery.webp, 문구와 같은 배치)
    // 실이 획을 가로질러 놓이고 획마다 볼록한 자수 — 자수 레퍼런스 참고
    const defs = svgEl('defs', {}, svg);
    const satin = svgEl('pattern', {
      id: 'embSatin', patternUnits: 'userSpaceOnUse', width: data.w, height: data.h,
    }, defs);
    const satinImg = svgEl('image', { href: 'images/embroidery.webp', width: data.w, height: data.h, preserveAspectRatio: 'none' }, satin);
    // Canvas 자수 레이어 (js/footer-embroidery.js) 가 있으면 그 결과로 교체 — 같은 윤곽 데이터라 위치가 정확히 맞음
    if (window.FooterEmbroidery) window.FooterEmbroidery.renderURL(data).then((url) => satinImg.setAttribute('href', url));

    // 글자 채움 (한 글자의 윤곽 박음질이 끝나면 그 글자가 자수로 채워짐)
    // 같은 무늬로 가는 테두리도 칠해 글자 바로 바깥의 눌린 원단·바늘 자국까지 보이게
    const fillG = svgEl('g', { fill: 'url(#embSatin)', stroke: 'url(#embSatin)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, svg);
    const glyphFills = {};
    data.paths.forEach(({ d, g }) => { glyphFills[g] = (glyphFills[g] || '') + d; });
    const fills = Object.entries(glyphFills).map(([g, d]) => ({
      g: Number(g),
      el: svgEl('path', { d, class: 'emb-fill' }, fillG),
      done: false,
    }));

    let offset = 0;
    const paths = data.paths.map(({ d, g }) => {
      const el = svgEl('path', { d, visibility: 'hidden' }, threadG);
      const len = el.getTotalLength();
      const item = { el, len, g, start: offset, shown: -1 };
      offset += len;
      return item;
    });

    // 미싱 바늘 (현재 박는 위치에서 오르내림)
    const needle = svgEl('g', { class: 'emb-needle', opacity: 0 }, svg);
    svgEl('ellipse', { cx: 0.6, cy: 0.4, rx: 2.2, ry: 0.9, fill: 'rgba(0,0,0,.25)' }, needle); // 바늘 그림자
    const needleBody = svgEl('g', {}, needle);
    svgEl('line', { x1: 0, y1: -18, x2: 0, y2: 0, stroke: '#cfd3d6', 'stroke-width': 1.1, 'stroke-linecap': 'round' }, needleBody);
    svgEl('line', { x1: 0.35, y1: -18, x2: 0.35, y2: -1, stroke: '#7d8489', 'stroke-width': 0.4 }, needleBody);
    svgEl('line', { x1: 0, y1: -18, x2: 0, y2: -30, stroke: THREAD, 'stroke-width': 0.5 }, needleBody); // 윗실

    footerEmb.appendChild(svg);
    footerEmb.classList.add('is-ready');
    // 글자별로 윤곽 박음질이 끝나는 지점
    fills.forEach((f) => {
      f.end = Math.max(...paths.filter((p) => p.g === f.g).map((p) => p.start + p.len));
    });

    sew = { paths, fills, total: offset, needle, needleBody };
    return true;
  }

  // dist : 지금까지 박힌 길이(px)
  function drawStitches(dist) {
    const { paths, fills, total, needle, needleBody } = sew;
    let current = null;

    fills.forEach((f) => {
      const done = dist >= f.end;
      if (done !== f.done) {
        f.done = done;
        f.el.classList.toggle('is-filled', done);
        // 자수가 채워지면 그 글자의 밑그림 윤곽은 새틴 아래로 덮임
        paths.forEach((p) => { if (p.g === f.g) p.el.classList.toggle('is-covered', done); });
      }
    });

    paths.forEach((p) => {
      const local = dist - p.start;
      // 한 땀 단위로 끊어서 표시 → 미싱처럼 '타닥타닥' 박히는 느낌
      const count = local <= 0 ? 0 : local >= p.len ? Infinity : Math.floor(local / PERIOD);
      if (count === p.shown) { if (count !== Infinity && count > 0) current = { p, local }; return; }
      p.shown = count;
      p.el.setAttribute('visibility', count === 0 ? 'hidden' : 'visible'); // 아직 안 박힌 윤곽은 숨김 (둥근 끝 점 방지)
      if (count === 0) return;
      if (count === Infinity) p.el.setAttribute('stroke-dasharray', `${STITCH_LEN} ${STITCH_GAP}`);
      else {
        p.el.setAttribute('stroke-dasharray', `${`${STITCH_LEN} ${STITCH_GAP} `.repeat(count)}0 99999`);
        current = { p, local };
      }
    });

    if (current && dist < total) {
      const pt = current.p.el.getPointAtLength(Math.min(current.local, current.p.len));
      const phase = (current.local / PERIOD) % 1;
      const lift = Math.sin(phase * Math.PI) * 5; // 땀 사이에서 올라갔다가 땀마다 원단에 꽂힘
      needle.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`);
      needleBody.setAttribute('transform', `translate(0 ${(-lift).toFixed(2)})`);
      needle.setAttribute('opacity', 1);
    } else {
      needle.setAttribute('opacity', 0);
    }
  }

  function sewFooter() {
    const duration = (sew.total / SEW_SPEED) * 1000;
    // [개발용] index.html?intro=skip&sew=900 → 박음질 900ms 시점 정지 화면
    const debugSew = new URLSearchParams(location.search).get('sew');
    if (debugSew !== null) { drawStitches((parseFloat(debugSew) / duration) * sew.total); return; }

    const t0 = performance.now();
    const tick = (now) => {
      const t = clamp((now - t0) / duration, 0, 1);
      drawStitches(t * sew.total);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------
     FINISH — 아래로 내려가 있던 지퍼가 위로 올라오며 잠김
     (원단은 처음부터 제자리 / 지퍼 안쪽은 흰 배경)
     --------------------------------------------------------- */
  const footer = document.getElementById('footer');
  const zipCanvas = document.getElementById('footerZip');

  const ZIP_UP_DURATION = 2800; // 지퍼가 아래에서 위까지 올라오는 시간 (이동 거리가 늘어난 만큼 늘림)

  const fz = { ctx: zipCanvas.getContext('2d'), W: 0, H: 0, dpr: 1, S: 1, teeth: null, pull: null, fabric: null };

  // 데님 원단을 섹션 크기에 cover 로 그림 (ox, oy : 결을 어긋나게 할 때 쓰는 이동량)
  function drawFabricCover(ox = 0, oy = 0, zoom = 1) {
    const { ctx, W, H, fabric } = fz;
    const ir = fabric.width / fabric.height;
    let dw, dh;
    if (W / H > ir) { dw = W; dh = W / ir; } else { dh = H; dw = H * ir; }
    dw *= zoom; dh *= zoom;
    ctx.drawImage(fabric, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh);
  }

  // 원단 + 주머니 (주머니는 원단에 박혀 있어서 지퍼가 잠기며 함께 드러남)
  fz.drawFabric = () => {
    drawFabricCover();
    const pc = getPocket();
    fz.ctx.drawImage(pc.canvas, pc.x - pc.pad, pc.y - pc.pad, pc.cw, pc.ch);
  };

  /* ---------------------------------------------------------
     주머니 — 실제 주머니 이미지(images/pocket.webp)를 원단 위에 붙임
     원본 : 주머니.png → 배경 데님 색에 맞춰 어둡게, 실은 레드로 보정해 둔 이미지
     원단에 바짝 붙은 그림자와 불룩한 만큼의 넓은 그림자를 함께 그려
     원단 위에 얹힌 것처럼 보이게 함 (크기가 바뀔 때만 다시 그려 캐시)
     --------------------------------------------------------- */
  // 주머니 위치·크기 (지퍼 오른쪽, 섹션 세로 가운데)
  function pocketBox() {
    const { W, H, pocket } = fz;
    // 좁은 화면에서는 지퍼(가운데 약 ±26px)와 겹치지 않도록 오른쪽 절반 안에 들어가게
    const w = Math.min(clamp(W * 0.27, 140, 540), W / 2 - 44 - 16);
    const h = w * (pocket.height / pocket.width);
    const x = Math.min(W / 2 + W * 0.1, W - w - 16);
    const y = (H - h) / 2 + H * 0.03;
    return { x, y, w, h };
  }

  let pocketCache = null;

  function getPocket() {
    const { W, H, dpr, pocket } = fz;
    const key = `${W}x${H}@${dpr}`;
    if (pocketCache && pocketCache.key === key) return pocketCache;

    const { x, y, w, h } = pocketBox();
    const pad = Math.ceil(w * 0.12);
    const cw = w + pad * 2, ch = h + pad * 2;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(cw * dpr);
    cv.height = Math.ceil(ch * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
    c.imageSmoothingQuality = 'high';

    // 그림자 : 넓고 흐린 그림자 + 바짝 붙은 접촉 그림자 (이미지 모양 그대로)
    [[w * 0.045, 'rgba(0, 0, 0, .5)', w * 0.006, w * 0.02], [w * 0.012, 'rgba(0, 0, 0, .65)', w * 0.002, w * 0.006]]
      .forEach(([blur, color, ox, oy]) => {
        c.save();
        c.shadowColor = color;
        c.shadowBlur = blur * dpr;
        c.shadowOffsetX = ox * dpr;
        c.shadowOffsetY = oy * dpr;
        c.drawImage(pocket, 0, 0, w, h);
        c.restore();
      });
    c.drawImage(pocket, 0, 0, w, h);

    pocketCache = { key, canvas: cv, x, y, pad, cw, ch };
    return pocketCache;
  }

  function resizeFooterZip() {
    fz.dpr = Math.min(window.devicePixelRatio || 1, 2);
    fz.W = footer.clientWidth;
    fz.H = footer.clientHeight;
    zipCanvas.width = Math.round(fz.W * fz.dpr);
    zipCanvas.height = Math.round(fz.H * fz.dpr);
    fz.S = clamp(fz.W * 0.042, 46, 84) / 64;
  }

  let zipP = 0; // 0 = 지퍼가 맨 아래 (활짝 열림), 1 = 맨 위까지 잠김

  function drawFooterZip(p) {
    const { H, S } = fz;
    const bottomY = H * 1.35;                  // 섹션 아래 화면 밖에서부터 올라옴 (인트로 하강 곡선 끝과 같은 깊이)
    const topY = 6 * S;                        // 손잡이 윗부분이 섹션 맨 위에 딱 붙는 위치
    renderZipper(fz, bottomY + (topY - bottomY) * easeInOutSine(clamp(p, 0, 1)), 0);
  }

  function runFooterZip() {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const frame = (now) => {
        zipP = clamp((now - t0) / ZIP_UP_DURATION, 0, 1);
        drawFooterZip(zipP);
        if (zipP < 1) { requestAnimationFrame(frame); return; }
        resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  const onZipResize = () => { resizeFooterZip(); drawFooterZip(zipP); };

  const stitchesReady = footerEmb ? buildStitches() : false; // 지퍼가 다 잠긴 뒤 박음질할 문장
  if (stitchesReady) drawStitches(reduceMotion ? Infinity : 0);

  Promise.all([zipperAssets, loadImage('images/denim-bg.jpg'), loadImage('images/pocket.webp')]).then(([[teeth, pull], fabric, pocket]) => {
    Object.assign(fz, { teeth, pull, fabric, pocket });
    resizeFooterZip();
    window.addEventListener('resize', onZipResize);

    // 모션 줄이기 : 연출 없이 끝 화면(잠긴 상태)만 표시
    if (reduceMotion) { zipP = 1; drawFooterZip(zipP); return; }

    // [개발용] index.html?intro=skip&zip=0.5 → 지퍼가 절반 올라온 시점 정지 화면 (0 = 맨 아래, 1 = 다 잠김)
    const debugZip = new URLSearchParams(location.search).get('zip');
    // [개발용] &sew=900 을 함께 붙이면 박음질 900ms 시점 정지 화면
    if (debugZip !== null) {
      zipP = parseFloat(debugZip);
      drawFooterZip(zipP);
      if (stitchesReady && new URLSearchParams(location.search).has('sew')) sewFooter();
      return;
    }

    drawFooterZip(0); // 지퍼가 맨 아래로 내려가 있는 상태로 대기

    // 섹션이 화면에 충분히 들어오면 지퍼가 올라오기 시작
    new IntersectionObserver(
      (entries, obs) => {
        if (!entries[0].isIntersecting) return;
        obs.disconnect();
        runFooterZip().then(() => { if (stitchesReady) sewFooter(); });
      },
      { threshold: 0.5 }
    ).observe(footer);
  });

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
