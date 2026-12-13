/* =========================================================
   箱中箱 · BOX IN BOX — 站点交互
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  /* ---------------- 工具 ---------------- */
  var toastEl = doc.getElementById('toast');
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    // 强制回流，保证 transition 生效
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
      setTimeout(function () { toastEl.hidden = true; }, 260);
    }, 3200);
  }

  /* ---------------- 头部滚动态 ---------------- */
  var header = doc.getElementById('siteHeader');
  var lastState = false;

  function onScroll() {
    var state = window.scrollY > 8;
    if (state !== lastState && header) {
      header.classList.toggle('is-scrolled', state);
      lastState = state;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- 移动端导航 ---------------- */
  var navToggle = doc.getElementById('navToggle');
  var siteNav = doc.getElementById('siteNav');

  function closeNav() {
    doc.body.classList.remove('nav-open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var open = doc.body.classList.toggle('nav-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (siteNav) {
    siteNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeNav();
  });

  /* ---------------- 滚动入场 ---------------- */
  var revealTargets = doc.querySelectorAll(
    '.section-head, .card, .steps > li, .panel, .mode-card, .shot, ' +
    '.download-card, .faq details, .cta-box, .save-note'
  );

  if ('IntersectionObserver' in window && revealTargets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        io.unobserve(el);
        // 清除错峰延迟
        setTimeout(function () { el.style.transitionDelay = ''; }, 700);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    revealTargets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms';
      io.observe(el);
    });
  }

  /* ---------------- 截图灯箱 ---------------- */
  var lightbox = doc.getElementById('lightbox');
  var lbImage = doc.getElementById('lbImage');
  var lbCaption = doc.getElementById('lbCaption');
  var lbClose = doc.getElementById('lbClose');
  var lbPrev = doc.getElementById('lbPrev');
  var lbNext = doc.getElementById('lbNext');
  var triggers = Array.prototype.slice.call(doc.querySelectorAll('.shot-btn'));
  var current = -1;
  var lastFocused = null;

  function render(index) {
    if (!triggers.length) return;
    current = (index + triggers.length) % triggers.length;
    var btn = triggers[current];
    var img = btn.querySelector('img');
    lbImage.src = btn.getAttribute('data-full');
    lbImage.alt = img ? img.alt : '';
    lbCaption.textContent = btn.getAttribute('data-caption') || '';
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocused = doc.activeElement;
    render(index);
    lightbox.hidden = false;
    doc.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    doc.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  triggers.forEach(function (btn, i) {
    btn.addEventListener('click', function () { openLightbox(i); });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { render(current - 1); });
  if (lbNext) lbNext.addEventListener('click', function () { render(current + 1); });
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  doc.addEventListener('keydown', function (e) {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') { closeLightbox(); }
    else if (e.key === 'ArrowLeft') { render(current - 1); }
    else if (e.key === 'ArrowRight') { render(current + 1); }
  });

  /* ---------------- 复制 SHA-256 ---------------- */
  Array.prototype.forEach.call(doc.querySelectorAll('.hash-row'), function (row) {
    var btn = row.querySelector('[data-copy]');
    var codeEl = row.querySelector('code');
    if (!btn || !codeEl) return;

    function done() {
      btn.textContent = '已复制';
      btn.classList.add('is-done');
      toast('校验值已复制，可与下载得到的文件比对');
      setTimeout(function () {
        btn.textContent = '复制';
        btn.classList.remove('is-done');
      }, 2200);
    }

    function fallback(text) {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      doc.body.appendChild(ta);
      ta.select();
      try { doc.execCommand('copy'); done(); }
      catch (err) { toast('复制失败，请手动选中校验值'); }
      doc.body.removeChild(ta);
    }

    btn.addEventListener('click', function () {
      var text = codeEl.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text); });
      } else {
        fallback(text);
      }
    });
  });

  /* ---------------- 下载提示 ---------------- */
  doc.addEventListener('click', function (e) {
    var link = e.target.closest('[data-download]');
    if (!link) return;
    var name = link.getAttribute('data-download') || '';
    var msg;
    if (/\.zip$/i.test(name)) {
      msg = '开始下载压缩包，解压后双击 exe 即可游戏';
    } else if (/\.apk$/i.test(name)) {
      msg = '开始下载安卓安装包，传到手机点开安装即可';
    } else {
      msg = '开始下载 箱中箱.exe，双击即可开始游戏';
    }
    toast(msg);
  });
})();
