// ============================================================
// SPECIALTY HOME PAINTING — PHOTO LIGHTBOX
// Tap or click a work photo to view it full size.
// Self-contained: injects its own styles. Include once per page:
//   <script src="lightbox.js?v=1" defer></script>
// Photos are grouped by section (gallery, hero, each lesson), and
// arrows / swipes move between photos in the same group.
// ============================================================
(function () {
  'use strict';

  // Containers whose image opens the lightbox. Clicking a label that sits
  // on top of the photo (e.g. "Before") opens it too.
  var WRAPPERS = '.hero-photo, .ba-img-wrap, .photo-item, .trio-item';
  // Images inside lessons that aren't in one of the wrappers above.
  var LOOSE_IMAGES = 'article.lesson img';
  // How photos are grouped for prev/next.
  var GROUPS = '#gallery, .hero-photos, article.lesson';

  var css = '' +
    '.lb-zoomable { cursor: zoom-in; }' +
    '.lb-zoomable:focus-visible { outline: 2px solid #2A5C3F; outline-offset: 3px; }' +
    '.lb-overlay { position: fixed; inset: 0; z-index: 3000; background: rgba(16,16,14,0.97); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.18s ease; touch-action: pan-y; }' +
    '.lb-overlay.lb-open { opacity: 1; }' +
    '.lb-figure { margin: 0; max-width: 92vw; max-height: 86vh; display: flex; flex-direction: column; align-items: center; }' +
    '.lb-img { max-width: 92vw; max-height: 78vh; width: auto; height: auto; object-fit: contain; border-radius: 8px; box-shadow: 0 20px 60px rgba(0,0,0,0.45); background: #2a2a28; user-select: none; -webkit-user-drag: none; }' +
    '.lb-caption { color: rgba(255,255,255,0.9); font: 300 14px/1.5 "DM Sans", sans-serif; text-align: center; margin-top: 12px; max-width: 640px; padding: 6px 14px; background: rgba(0,0,0,0.35); border-radius: 10px; }' +
    '.lb-count { color: rgba(255,255,255,0.55); font: 500 11px/1 "DM Sans", sans-serif; letter-spacing: 0.12em; text-transform: uppercase; margin-top: 8px; }' +
    '.lb-btn { position: absolute; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2); color: #fff; width: 46px; height: 46px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 22px; line-height: 1; transition: background 0.15s; padding: 0; }' +
    '.lb-btn:hover { background: rgba(255,255,255,0.24); }' +
    '.lb-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }' +
    '.lb-close { top: max(16px, env(safe-area-inset-top)); right: 16px; }' +
    '.lb-prev { left: 16px; top: 50%; transform: translateY(-50%); }' +
    '.lb-next { right: 16px; top: 50%; transform: translateY(-50%); }' +
    '.lb-btn[hidden] { display: none; }' +
    '@media (max-width: 640px) { .lb-prev, .lb-next { top: auto; bottom: max(16px, env(safe-area-inset-bottom)); transform: none; } .lb-img { max-height: 70vh; } }' +
    '@media (prefers-reduced-motion: reduce) { .lb-overlay { transition: none; } }';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // ---- Mark zoomable photos ----
  function zoomableImages() {
    var imgs = [];
    document.querySelectorAll(WRAPPERS).forEach(function (w) {
      var img = w.querySelector('img');
      if (img) imgs.push(img);
    });
    document.querySelectorAll(LOOSE_IMAGES).forEach(function (img) {
      if (imgs.indexOf(img) === -1) imgs.push(img);
    });
    return imgs;
  }

  var all = zoomableImages();
  all.forEach(function (img) {
    var target = img.closest(WRAPPERS) || img;
    target.classList.add('lb-zoomable');
    target.setAttribute('tabindex', '0');
    target.setAttribute('role', 'button');
    target.setAttribute('aria-label', 'Enlarge photo' + (img.alt ? ': ' + img.alt : ''));
    target._lbImg = img;
  });
  if (!all.length) return;

  // ---- Overlay ----
  var overlay, imgEl, captionEl, countEl, prevBtn, nextBtn, closeBtn;
  var group = [], index = 0, opener = null, prevOverflow = '';

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'lb-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Photo viewer');
    overlay.innerHTML =
      '<button type="button" class="lb-btn lb-close" aria-label="Close">&#x2715;</button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button>' +
      '<figure class="lb-figure"><img class="lb-img" alt=""><figcaption class="lb-caption"></figcaption><div class="lb-count"></div></figure>' +
      '<button type="button" class="lb-btn lb-next" aria-label="Next photo">&#8250;</button>';
    imgEl = overlay.querySelector('.lb-img');
    captionEl = overlay.querySelector('.lb-caption');
    countEl = overlay.querySelector('.lb-count');
    prevBtn = overlay.querySelector('.lb-prev');
    nextBtn = overlay.querySelector('.lb-next');
    closeBtn = overlay.querySelector('.lb-close');

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    nextBtn.addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    // Click on the dark backdrop (not the photo or buttons) closes.
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.classList.contains('lb-figure')) close();
    });

    // Swipe left/right to move, swipe down to close.
    var sx = 0, sy = 0, tracking = false;
    overlay.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else if (dy > 80 && Math.abs(dy) > Math.abs(dx)) close();
    }, { passive: true });

    document.body.appendChild(overlay);
  }

  function show() {
    var img = group[index];
    imgEl.src = img.currentSrc || img.src;
    imgEl.alt = img.alt || '';
    var label = (img.closest(WRAPPERS) || img.parentNode).querySelector('.ba-label, .trio-label, .hero-photo-label');
    var text = img.alt || '';
    captionEl.textContent = label ? label.textContent + (text ? ' · ' + text : '') : text;
    captionEl.hidden = !captionEl.textContent;
    var multi = group.length > 1;
    prevBtn.hidden = nextBtn.hidden = !multi;
    countEl.textContent = multi ? (index + 1) + ' / ' + group.length : '';
    // Warm the neighbors so swiping feels instant.
    if (multi) {
      [group[(index + 1) % group.length], group[(index - 1 + group.length) % group.length]].forEach(function (n) {
        var pre = new Image(); pre.src = n.currentSrc || n.src;
      });
    }
  }

  function open(img, from) {
    if (!overlay) build();
    var container = img.closest(GROUPS);
    group = container ? all.filter(function (i) { return container.contains(i); }) : [img];
    index = Math.max(0, group.indexOf(img));
    opener = from || img;
    show();
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    overlay.style.display = 'flex';
    requestAnimationFrame(function () { overlay.classList.add('lb-open'); });
    closeBtn.focus();
    document.addEventListener('keydown', onKey);
  }

  function close() {
    if (!overlay || overlay.style.display === 'none') return;
    overlay.classList.remove('lb-open');
    overlay.style.display = 'none';
    imgEl.removeAttribute('src');
    document.documentElement.style.overflow = prevOverflow;
    document.removeEventListener('keydown', onKey);
    if (opener && opener.focus) opener.focus();
  }

  function step(d) {
    if (group.length < 2) return;
    index = (index + d + group.length) % group.length;
    show();
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'Tab') {
      // Keep focus inside the viewer.
      var f = [closeBtn, prevBtn, nextBtn].filter(function (b) { return !b.hidden; });
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  // ---- Open on click / tap / Enter / Space ----
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.lb-zoomable');
    if (!t || !t._lbImg) return;
    e.preventDefault();
    open(t._lbImg, t);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest && e.target.closest('.lb-zoomable');
    if (!t || !t._lbImg) return;
    e.preventDefault();
    open(t._lbImg, t);
  });
})();
