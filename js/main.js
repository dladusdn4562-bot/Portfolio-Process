(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const loadImage = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(img);
      img.src = src;
    });

  /* =========================================================
     1. HERO — 들어오자마자 뒷 배경 스티커가 하나씩 붙고, 마지막으로 오토바이 → 자동차 → 와펜
     · 붙는 동안 : SKIP 스티커 유지 (누르면 눌린 뒤 떨어지고 남은 스티커가 한 번에 붙음)
     · 다 붙으면 : SKIP 스티커 제거 → INDEX 스티커 등장
     ========================================================= */
  const hero = document.getElementById('hero');
  const heroBgPieces = [...hero.querySelectorAll('.hero__bg .stick')];
  const heroMain = ['.hero__moto', '.hero__car', '.hero__patch'].map((q) => hero.querySelector(q));
  const heroPieces = [...heroBgPieces, ...heroMain];
  const skipBtn = document.getElementById('heroSkip');
  const BG_STEP = 0.3;   // 뒷 스티커 사이 간격(초)
  const MAIN_STEP = 0.8; // 마지막 큰 스티커 사이 간격(초)
  const HERO_DELAY = 0.4; // 페이지가 보인 뒤 첫 스티커까지
  let heroDone = false;

  // 스티커 붙이기 : 위에서 크게 떠 있다가 꾹 눌러 붙음 (--delay 초 뒤 시작)
  const stickAll = (els, step, start = 0) =>
    els.forEach((el, i) => {
      el.style.setProperty('--delay', `${start + i * step}s`);
      el.classList.add('is-stuck');
    });

  // 스티커 연출이 끝남 → 스크롤 풀고 INDEX 스티커 붙임
  function finishHero() {
    if (heroDone) return;
    heroDone = true;
    document.body.classList.remove('is-loading');
    tagNav.classList.add('is-stuck');
  }

  let heroStarted = false;
  function startHero() {
    if (heroStarted) return;
    heroStarted = true;
    if (reduceMotion) {
      heroPieces.forEach((el) => { el.style.opacity = 1; });
      skipBtn.remove();
      finishHero();
      return;
    }

    stickAll(heroBgPieces, BG_STEP, HERO_DELAY);
    stickAll(heroMain, MAIN_STEP, HERO_DELAY + heroBgPieces.length * BG_STEP + 0.6);

    // 마지막 스티커(와펜)가 다 붙으면 SKIP 제거 → INDEX 등장
    heroMain[heroMain.length - 1].addEventListener('animationend', () => {
      if (heroDone) return;
      skipBtn.classList.add('is-gone');
      skipBtn.addEventListener('transitionend', () => skipBtn.remove(), { once: true });
      finishHero();
    }, { once: true });

    // SKIP : 눌린 뒤 떨어져 나가고, 아직 안 붙은 스티커는 한 번에 빠르게 붙음
    //        (붙는 중인 스티커는 그대로 마저 붙음) → 전부 붙으면 INDEX 등장
    skipBtn.addEventListener('click', () => {
      if (heroDone) return;
      skipBtn.classList.add('is-pressed');
      let n = 0;
      heroPieces.forEach((el) => {
        const [an] = el.getAnimations();
        if (an && an.currentTime > an.effect.getTiming().delay) return; // 이미 붙는 중
        el.classList.remove('is-stuck');
        void el.offsetWidth; // 애니메이션 처음부터 다시
        el.style.setProperty('--delay', `${0.15 + n++ * 0.05}s`);
        el.style.animationDuration = '.55s';
        el.classList.add('is-stuck');
      });
      skipBtn.querySelector('img').addEventListener('animationend', () => skipBtn.remove(), { once: true });
      Promise.all(heroPieces.flatMap((el) => el.getAnimations().map((an) => an.finished)))
        .catch(() => {})
        .then(finishHero);
    });
  }

  /* =========================================================
     2. ABOUT — 스크롤하면 스티커·사진이 붙고 글이 차례로 생겨남 + 스킬 게이지 채움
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
     4. FOOTER — 푸터가 보이면 미싱이 '2026 PORTFOLIO' 윤곽을 따라 한 땀씩 박음
     · images/footer-stitch.png       : Figma 원단 사진에서 분리한 레드 박음질 (글자 영역 794×343)
     · images/footer-stitch-order.png : 픽셀마다 박히는 순서 (R·G = 16bit, 글자 윤곽을 따라 한 줄기로 이어짐)
     · images/footer-denim.jpg        : 박음질을 지운 원단
     ========================================================= */
  const footer = document.getElementById('footer');
  const stitchCanvas = document.getElementById('footerStitch');
  const needle = document.getElementById('footerNeedle');
  const SEW_DURATION = 4500;  // 전체 박음질 시간
  const STITCH_MS = 32;       // 한 땀 간격 — 미싱처럼 '타닥타닥' 끊어서 박힘
  const STITCH_BOX = { x: 439, y: 227, w: 794, h: 343, iw: 1672, ih: 941 }; // 원단 이미지 안 글자 영역

  const imageData = (img) => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    return cx.getImageData(0, 0, img.width, img.height).data;
  };

  // file:// 로 열면 브라우저가 이미지 픽셀 읽기(getImageData)를 막음 → data URI 판(js/footer-stitch-data.js)으로 다시 시도
  const loadStitchFallback = () =>
    new Promise((resolve, reject) => {
      if (window.FOOTER_STITCH_DATA) { resolve(window.FOOTER_STITCH_DATA); return; }
      const s = document.createElement('script');
      s.src = 'js/footer-stitch-data.js';
      s.onload = () => resolve(window.FOOTER_STITCH_DATA);
      s.onerror = reject;
      document.head.appendChild(s);
    });

  const readStitchPixels = (stitchSrc, orderSrc) =>
    Promise.all([loadImage(stitchSrc), loadImage(orderSrc)])
      .then(([stitchImg, orderImg]) => [imageData(stitchImg), imageData(orderImg), stitchImg]);

  // 박음질 데이터 : 실이 있는 픽셀을 박히는 순서대로 정렬
  let stitchData = null;
  const getStitchData = () =>
    (stitchData ??= readStitchPixels('images/footer-stitch.png', 'images/footer-stitch-order.png')
      .catch(() => loadStitchFallback().then((d) => readStitchPixels(d.stitch, d.order)))
      .then(([color, ord, stitchImg]) => {
        const list = [];
        for (let i = 0; i < color.length / 4; i++) {
          if (color[i * 4 + 3] > 0) list.push(i);
        }
        const key = (i) => ord[i * 4] * 256 + ord[i * 4 + 1];
        list.sort((a, b) => key(a) - key(b));
        return { color, order: Uint32Array.from(list), w: stitchImg.width, h: stitchImg.height };
      }));

  function startSewing() {
    getStitchData().then(({ color, order, w, h }) => {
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

      // [개발용] index.html?sew=0.5 → 박음질 50% 시점 정지 화면
      const debugSew = new URLSearchParams(location.search).get('sew');
      if (reduceMotion || debugSew !== null) {
        sewTo(Math.round(order.length * (reduceMotion ? 1 : clamp(parseFloat(debugSew), 0, 1))));
        if (!reduceMotion && shown > 0 && shown < order.length) { placeNeedle(0); needle.classList.add('is-on'); }
        return;
      }

      const DELAY = 500; // 푸터가 보인 뒤 잠시 원단을 보여주고 시작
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

  new IntersectionObserver(
    (entries, obs) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      startSewing();
    },
    { threshold: 0.5 }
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

  // 스티커 이미지가 다 받아진 뒤 붙이기 시작 (늦어도 4초 뒤엔 시작)
  if (document.readyState === 'complete') startHero();
  else {
    window.addEventListener('load', startHero, { once: true });
    setTimeout(startHero, 4000);
  }
})();
