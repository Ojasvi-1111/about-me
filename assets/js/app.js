/* Ojasvi Kamra site: interactions. Classic script, no dependencies. */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.2,.7,.1,1)';

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* One rAF-throttled, passive scroll + resize hub. */
  var subs = [], queued = false;
  function on(fn) { subs.push(fn); }
  function flush() {
    queued = false;
    subs.forEach(function (fn) {
      try { fn(); } catch (e) { console.warn('[site] tick', e); }
    });
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(flush); }
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });

  /* 2. reveal */
  function reveal() {
    $$('[data-reveal-group]').forEach(function (g) {
      $$('[data-reveal]', g).forEach(function (el, i) {
        el.style.setProperty('--i', Math.min(i, 5));
      });
    });
    var items = $$('[data-reveal]');
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var vh = innerHeight, rest = [];
    items.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh) el.classList.add('is-in');
      else rest.push(el);
    });
    /* wipe items start fully clipped (zero visible area), so watch their parent instead */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        (e.target._rv || [e.target]).forEach(function (el) { el.classList.add('is-in'); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    rest.forEach(function (el) {
      if (el.getAttribute('data-reveal') === 'wipe' && el.parentElement) {
        var p = el.parentElement;
        (p._rv = p._rv || []).push(el);
        io.observe(p);
      } else io.observe(el);
    });
  }

  /* 3. nav */
  function nav() {
    var bar = $('[data-nav]'); if (!bar) return;
    var ring = $('[data-ring]'), links = $('.nav__links', bar);
    var sections = $$('[data-section]'), cur = null;

    function measure() {
      var a = cur && $('[data-nav-link="' + cur.id + '"]');
      if (!links || !a) { if (links) links.style.setProperty('--marker-on', 0); return; }
      var lr = links.getBoundingClientRect(), ar = a.getBoundingClientRect();
      links.style.setProperty('--marker-x', (ar.left - lr.left + ar.width / 2).toFixed(1) + 'px');
      links.style.setProperty('--marker-on', 1);
    }
    function update() {
      var y = scrollY || 0, h = root.scrollHeight - innerHeight;
      bar.classList.toggle('is-stuck', y > 8);
      if (ring) ring.style.strokeDashoffset = (100 - clamp(h > 0 ? y / h : 0, 0, 1) * 100).toFixed(1);
      var act = null;
      if (y + innerHeight >= root.scrollHeight - 2) act = sections[sections.length - 1] || null;
      else sections.forEach(function (s) {
        if (s.getBoundingClientRect().top <= innerHeight * 0.38) act = s;
      });
      if (act !== cur) {
        cur = act;
        $$('[data-nav-link]', bar).forEach(function (a) {
          if (cur && a.getAttribute('data-nav-link') === cur.id) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
        measure();
      }
    }
    on(update);
    addEventListener('resize', function () { requestAnimationFrame(measure); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
    update();
  }

  /* 4. counters */
  function counters() {
    var els = $$('[data-count]');
    if (reduce || !els.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        run(e.target);
      });
    }, { threshold: 0.6 });
    function run(el) {
      var n = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(n)) return;
      var t0 = performance.now();
      el.textContent = '0';
      (function step(now) {
        var p = clamp((now - t0) / 900, 0, 1), k = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(n * k);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }
    els.forEach(function (el) { io.observe(el); });
  }

  /* 5. chapters: one reading line (READ px below the viewport top) drives the chapter dot,
     the rail's current/past nodes and the rail fill, so the three can never disagree. */
  function chapters() {
    var list = $$('[data-chapter]');
    if (!list.length) return;
    var rail = $('[data-rail]'), items = rail ? $$('.rail__item', rail) : [];
    if (items.length !== list.length) items = [];
    var READ = 200, last = -2;
    function mark(i) {
      if (i === last) return;
      last = i;
      list.forEach(function (c, j) { c.classList.toggle('is-current', j === i); });
      items.forEach(function (it, j) {
        it.classList.toggle('is-current', j === i);
        it.classList.toggle('is-past', j < i);
        var a = $('a', it);
        if (a) { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
      });
    }
    function tick() {
      var tops = list.map(function (c) { return c.getBoundingClientRect().top; });
      var k = -1, i, t = 0;
      for (i = 0; i < tops.length; i++) if (tops[i] <= READ) k = i;
      if (k < 0 && tops[0] < innerHeight * 0.6) k = 0;
      mark(k);
      if (!items.length || !rail) return;
      var n = items.length, first = items[0].offsetTop;
      var len = items[n - 1].offsetTop - first + 4.5;            /* line top (8 px) to the last dot's centre */
      if (k >= 0 && k < n - 1 && tops[k + 1] > tops[k]) t = clamp((READ - tops[k]) / (tops[k + 1] - tops[k]), 0, 1);
      var fill = 0;
      if (k >= 0) fill = items[k].offsetTop - first + 4.5 + (k < n - 1 ? (items[k + 1].offsetTop - items[k].offsetTop) * t : 0);
      rail.style.setProperty('--rail-len', len.toFixed(1) + 'px');
      rail.style.setProperty('--p', (len > 0 ? clamp(fill / len, 0, 1) : 0).toFixed(3));
    }
    on(tick); tick();
  }

  /* 6. strip */
  function strip() {
    var s = $('[data-strip]'), track = s && $('[data-strip-track]', s);
    if (!track) return;
    var prev = $('[data-strip-prev]', s), next = $('[data-strip-next]', s), count = $('[data-strip-count]', s);
    var box = $('.strip', s) || s, items = Array.prototype.slice.call(track.children);
    var raf = 0, down = false, moved = 0, sx = 0, sl = 0;

    function state() {
      var over = track.scrollWidth > track.clientWidth + 8;
      if (prev) { prev.hidden = !over; prev.disabled = track.scrollLeft <= 1; }
      if (next) { next.hidden = !over; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1; }
      if (count && items.length) {
        var r = track.getBoundingClientRect(), mid = r.left + r.width / 2, best = 0, bd = 1e9;
        items.forEach(function (it, i) {
          var b = it.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid);
          if (d < bd) { bd = d; best = i; }
        });
        count.textContent = pad(best + 1) + ' / ' + pad(items.length);
      }
    }
    function by(dir) {
      track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { by(-1); });
    if (next) next.addEventListener('click', function () { by(1); });
    track.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; state(); });
    }, { passive: true });
    on(state);

    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft;
    });
    addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 6) { moved = Math.abs(dx); box.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = sl - dx;
    });
    function end() { if (down) { down = false; box.classList.remove('is-dragging'); } }
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    track.addEventListener('click', function (e) {
      if (moved > 6) { e.preventDefault(); e.stopPropagation(); }
      moved = 0;
    }, true);
    state();
  }

  /* 7. viewer */
  function viewer() {
    var d = $('[data-viewer-root]');
    if (!d || typeof d.showModal !== 'function') return;
    var bg = $('.viewer__bg', d), img = $('[data-viewer-img]', d), cap = $('[data-viewer-cap]', d);
    var cnt = $('[data-viewer-count]', d), pv = $('[data-viewer-prev]', d), nx = $('[data-viewer-next]', d);
    var cl = $('[data-viewer-close]', d);
    if (!img) return;
    var list = [], idx = 0, opener = null, closing = false, out = null, tok = 0;

    function loaded(f) {
      var t = ++tok;
      if (img.complete && img.naturalWidth) { f(); return; }
      img.onload = img.onerror = function () {
        img.onload = img.onerror = null;
        if (t === tok) f();
      };
    }
    function fade(dx) {
      var from = { opacity: 0 };
      if (dx && !reduce) from.transform = 'translateX(' + dx + 'px)';
      img.animate([from, { opacity: 1, transform: 'none' }], { duration: dx ? 220 : 240, easing: 'ease-out', fill: 'backwards' });
    }
    function set(i) {
      idx = (i + list.length) % list.length;
      var a = list[idx], t = $('img', a), c = a.getAttribute('data-caption') || '';
      img.src = a.getAttribute('href');
      img.alt = t ? t.alt : c;
      if (cap) cap.textContent = c;
      if (cnt) cnt.textContent = pad(idx + 1) + ' / ' + pad(list.length);
      [idx - 1, idx + 1].forEach(function (j) {
        var n = list[(j + list.length) % list.length];
        if (n !== a) new Image().src = n.getAttribute('href');
      });
    }
    function go(dir) {
      if (list.length < 2 || closing) return;
      set(idx + dir);
      fade(dir * 24);
    }
    function open(a) {
      var g = a.getAttribute('data-viewer');
      list = $$('a[data-viewer]').filter(function (x) { return x.getAttribute('data-viewer') === g; });
      opener = a; closing = false;
      var multi = list.length > 1;
      [pv, nx, cnt].forEach(function (el) { if (el) el.hidden = !multi; });
      var t = $('img', a), r0 = t && t.getBoundingClientRect();
      var onScreen = r0 && r0.width > 0 && r0.bottom > 0 && r0.top < innerHeight && r0.right > 0 && r0.left < innerWidth;
      set(list.indexOf(a));
      d.showModal();
      root.classList.add('is-locked');
      if (bg) bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
      if (reduce || !onScreen) { fade(0); return; }
      loaded(function () {
        var r1 = img.getBoundingClientRect();
        if (!r1.width || !r1.height) { fade(0); return; }
        img.animate([
          { transformOrigin: 'top left', transform: 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + (r0.width / r1.width) + ',' + (r0.height / r1.height) + ')' },
          { transformOrigin: 'top left', transform: 'none' }
        ], { duration: 380, easing: EASE });
      });
    }
    function close() {
      if (closing || !d.open) return;
      closing = true;
      out = d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = function () { d.close(); };
    }
    d.addEventListener('close', function () {
      if (out) { out.cancel(); out = null; }
      closing = false;
      root.classList.remove('is-locked');
      if (opener && opener.focus) opener.focus();
    });
    d.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t === bg || t === d || (cl && cl.contains(t))) close();
      else if (pv && pv.contains(t)) go(-1);
      else if (nx && nx.contains(t)) go(1);
    });
    var tx = 0, ty = 0;
    d.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY;
    }, { passive: true });
    d.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      else if (dy > 80 && dy > Math.abs(dx)) close();
    }, { passive: true });
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-viewer]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(a);
    });
  }

  /* 8. todoLinks */
  function todoLinks() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-todo]');
      if (a && a.getAttribute('href') === '#') e.preventDefault();
    });
  }

  /* 9. year */
  function year() {
    var y = String(new Date().getFullYear());
    $$('[data-year]').forEach(function (el) { el.textContent = y; });
  }

  /* 1. boot */
  function boot() {
    root.classList.add('js');
    [['reveal', reveal], ['nav', nav], ['counters', counters], ['chapters', chapters],
     ['strip', strip], ['viewer', viewer], ['todoLinks', todoLinks], ['year', year]
    ].forEach(function (m) {
      try { m[1](); } catch (e) { console.warn('[site] ' + m[0], e); }
    });
  }
  boot();
})();
