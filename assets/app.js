/* =========================================================
   MADA — scroll engine
   transform/opacity only, one rAF loop, reduced-motion aware
   ========================================================= */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var docEl = document.documentElement;

  /* ---------- entrance ---------- */
  function ready() {
    document.body.classList.add('is-ready');
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { requestAnimationFrame(ready); });
    setTimeout(ready, 900);
  } else {
    window.addEventListener('load', ready);
    setTimeout(ready, 600);
  }

  /* ---------- reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.r'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children).filter(function (n) { return n.classList.contains('r'); }) : [];
          var i = sibs.indexOf(el);
          el.style.transitionDelay = (i > 0 ? Math.min(i, 4) * 0.09 : 0) + 's';
          el.classList.add('is-in');
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- header state ---------- */
  var hdr = document.getElementById('hdr');
  var lastY = -1;

  /* ---------- motion targets ---------- */
  var hero = document.getElementById('hero');
  var rail = document.querySelector('[data-rail]');
  var marquee = document.querySelector('[data-marquee]');
  var parallax = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var mqHalf = 0;

  function measure() {
    if (marquee) mqHalf = marquee.scrollWidth / 2;
  }

  /* ---------- services ---------- */
  var rows = Array.prototype.slice.call(document.querySelectorAll('.svc__row'));
  var frames = Array.prototype.slice.call(document.querySelectorAll('.svc__frame'));
  var cap = document.querySelector('[data-svc-cap]');
  var caps = ['01 — ARCHITECTURE', '02 — INTERIORS', '03 — SITE PLANNING', '04 — SUPERVISION'];

  function activate(i) {
    rows.forEach(function (r, n) { r.classList.toggle('is-on', n === i); });
    frames.forEach(function (f, n) { f.classList.toggle('is-on', n === i); });
    if (cap && caps[i]) cap.textContent = caps[i];
  }

  rows.forEach(function (row, i) {
    row.addEventListener('mouseenter', function () { activate(i); });
    row.addEventListener('focusin', function () { activate(i); });
    row.addEventListener('click', function () { activate(i); });
  });

  if ('IntersectionObserver' in window && rows.length) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          activate(rows.indexOf(e.target));
        }
      });
    }, { rootMargin: '-46% 0px -46% 0px', threshold: 0 });
    rows.forEach(function (r) { io2.observe(r); });
  }

  /* ---------- menu ---------- */
  var burger = document.querySelector('.burger');
  var menu = document.getElementById('menu');
  function setMenu(open) {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
    } else {
      menu.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(function () { menu.hidden = true; }, 420);
    }
  }
  if (burger) {
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    Array.prototype.forEach.call(menu.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }

  /* ---------- scroll loop ---------- */
  var ticking = false;
  var vh = window.innerHeight;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function update() {
    ticking = false;
    var y = window.pageYOffset || docEl.scrollTop;

    if (hdr && y !== lastY) {
      hdr.classList.toggle('is-stuck', y > 24);
      lastY = y;
    }

    if (reduce) return;

    /* hero rail: drifts and opens as the hero leaves */
    if (hero && rail) {
      var hr = hero.getBoundingClientRect();
      var p = clamp((0 - hr.top) / (hr.height || 1), 0, 1);
      var x = -p * Math.min(90, vh * 0.09);
      var sc = 1 - p * 0.04;
      rail.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      var its = rail.children;
      for (var i = 0; i < its.length; i++) {
        var img = its[i].firstElementChild;
        if (img) img.style.transform = 'scale(' + (1.06 + p * 0.05).toFixed(3) + ') translate3d(0,' + (p * -14).toFixed(1) + 'px,0)';
      }
      rail.style.opacity = String(1 - p * 0.15);
      void sc;
    }

    /* marquee drift */
    if (marquee && mqHalf > 0) {
      var mx = -((y * 0.09) % mqHalf);
      marquee.style.transform = 'translate3d(' + mx.toFixed(1) + 'px,0,0)';
    }

    /* parallax images */
    for (var k = 0; k < parallax.length; k++) {
      var el = parallax[k];
      var rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > vh + 200) continue;
      var mid = rect.top + rect.height / 2;
      var prog = clamp((vh / 2 - mid) / (vh / 2 + rect.height / 2), -1, 1);
      var img = el.querySelector('img');
      if (img) img.style.setProperty('--py', (prog * rect.height * 0.05).toFixed(1) + 'px');
    }
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    vh = window.innerHeight;
    measure();
    onScroll();
  });
  window.addEventListener('load', function () { measure(); onScroll(); });

  measure();
  update();
})();
