// Elderward landing page: language preference (EN / ID), stored and applied
// across pages. English lives at the site root, Indonesian under id/.
(function () {
  var KEY = "elderward-lang";
  var current = document.documentElement.lang === "id" ? "id" : "en";
  var page = location.pathname.split("/").pop() || "index.html";
  if (!/\.html$/.test(page)) page = "index.html";

  function counterpart(lang) {
    if (lang === current) return null;
    return lang === "id" ? "id/" + page : "../" + page;
  }

  // Remember the choice when the visitor uses the EN | ID switch.
  document.querySelectorAll(".lang-switch a[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      try { localStorage.setItem(KEY, a.getAttribute("data-lang")); } catch (e) {}
    });
  });

  // Apply a previously saved choice on every page.
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved && saved !== current) {
    var target = counterpart(saved);
    if (target) { location.replace(target); return; }
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();

// Total devices that have installed Elderward, from a public aggregate
// counter document in Firestore (publicStats/installs, a single number).
// No family data is read and no credential is used: the document is
// publicly readable by design, everything else stays behind the family
// rules. Until that counter exists, the number stays hidden rather than
// showing a made-up figure.
(function () {
  var els = document.querySelectorAll("[data-install-count]");
  if (!els.length || !window.fetch) return;
  function loadCount() {
  fetch("https://firestore.googleapis.com/v1/projects/elderward-b9a40/databases/(default)/documents/publicStats/installs")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (doc) {
      var raw = doc && doc.fields && doc.fields.count;
      var total = raw ? parseInt(raw.integerValue || raw.doubleValue, 10) : NaN;
      if (!isFinite(total) || total < 0) return;
      var fmt = new Intl.NumberFormat(document.documentElement.lang === "id" ? "id-ID" : "en-US");
      els.forEach(function (el) {
        el.textContent = fmt.format(total);
        var box = el.closest(".download-count");
        if (box) { box.hidden = false; box.classList.add("count-live"); }
      });
    })
    .catch(function () { /* counter not live yet: keep the number hidden */ });
  }
  loadCount();
  setInterval(loadCount, 15000);
})();

// Hamburger menu + sidebar drawer (tablet/phone).
(function () {
  var toggle = document.querySelector(".nav-toggle");
  var drawer = document.getElementById("primary-menu");
  var overlay = document.querySelector(".nav-overlay");
  var closeBtn = document.querySelector(".nav-close");
  if (!toggle || !drawer) return;
  var idn = document.documentElement.lang === "id";

  function setOpen(open) {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open
      ? (idn ? "Tutup menu" : "Close menu")
      : (idn ? "Buka menu" : "Open menu"));
    if (overlay) overlay.hidden = !open;
    if (open && closeBtn) closeBtn.focus();
    if (!open) toggle.focus();
  }
  function isOpen() { return document.body.classList.contains("nav-open"); }

  toggle.addEventListener("click", function () { setOpen(!isOpen()); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setOpen(false); });
  if (overlay) overlay.addEventListener("click", function () { setOpen(false); });
  drawer.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      if (overlay) overlay.hidden = true;
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) setOpen(false);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 900 && isOpen()) {
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      if (overlay) overlay.hidden = true;
    }
  });
})();

// Scroll reveal: text and cards rise gently into view while scrolling.
// Progressive enhancement only — without JS, without IntersectionObserver,
// or with prefers-reduced-motion, everything simply stays visible.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var targets = document.querySelectorAll(
    ".lead-text,.section-head,.news-card,.feature-row,.detail-row," +
    ".steps li,.quote-inner,.cta-inner,.faq-item,.feature-group,.download-stat"
  );
  if (!targets.length) return;
  document.documentElement.classList.add("js-reveal");
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  targets.forEach(function (el, i) {
    el.classList.add("reveal");
    // Gentle stagger for siblings, capped so nothing feels delayed.
    var siblings = el.parentElement ? el.parentElement.children.length : 1;
    if (siblings > 1) {
      var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
      el.style.transitionDelay = Math.min(idx, 4) * 70 + "ms";
    }
    io.observe(el);
  });
  // Failsafe: anything already on screen must be visible, no exceptions.
  setTimeout(function () {
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-visible");
    });
  }, 900);
})();

// Parallax: story photos drift a little slower than the scroll. On
// every page the hero is pinned (position:sticky in CSS) and
// sinks — photo, text, and buttons together, text staying fully
// opaque and readable — while the white content
// below rises over it and covers it. Disabled for reduced-motion;
// transform/filter only, updated in requestAnimationFrame.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var heroes = document.querySelectorAll(".hero-img");
  var photos = document.querySelectorAll(".news-photo img");
  var coverHero = document.querySelector(".hero-cover");
  var cover = document.querySelector(".home-cover");
  if (!heroes.length && !photos.length && !coverHero) return;
  document.documentElement.classList.add("js-parallax");
  // Pin the hero so its bottom (text + buttons) aligns with the bottom of
  // the screen before sticking: fully seen first, then covered.
  function setStickTop() {
    if (!coverHero) return;
    var top = Math.min(0, window.innerHeight - coverHero.offsetHeight);
    coverHero.style.top = top + "px";
  }
  setStickTop();
  window.addEventListener("load", setStickTop);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setStickTop);
  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    // Plain heroes (no photo) still sink: slide their text as the
    // white content rises over them.
    if (coverHero && cover && !coverHero.querySelector(".hero-img")) {
      var coverTop0 = cover.getBoundingClientRect().top;
      var progress0 = Math.min(1, Math.max(0, (vh - coverTop0) / (vh * 0.85)));
      var inner0 = coverHero.querySelector(".hero-inner,.page-hero-inner");
      if (inner0) {
        inner0.style.transform =
          "translateY(" + (progress0 * 36) + "px) scale(" + (1 - progress0 * 0.03) + ")";
      }
    }
    heroes.forEach(function (img) {
      var hero = img.parentElement;
      var r = hero.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      if (coverHero && hero === coverHero && cover) {
        // 0 when the white content just reaches the screen bottom,
        // 1 once it has risen over most of the hero.
        var coverTop = cover.getBoundingClientRect().top;
        var progress = Math.min(1, Math.max(0, (vh - coverTop) / (vh * 0.85)));
        img.style.transform =
          "scale(" + (1.12 + progress * 0.05) + ") translateY(" + (progress * 90) + "px)";
        img.style.filter = "saturate(.9) contrast(1.02) brightness(" + (1 - progress * 0.08) + ")";
        var inner = hero.querySelector(".hero-inner,.page-hero-inner");
        if (inner) {
          inner.style.transform =
            "translateY(" + (progress * 36) + "px) scale(" + (1 - progress * 0.03) + ")";
        }
        return;
      }
      var p = Math.min(1, Math.max(0, -r.top / Math.max(r.height, 1)));
      img.style.transform = "scale(1.12) translateY(" + (p * 44) + "px)";
    });
    photos.forEach(function (img) {
      var r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var progress = (r.top + r.height / 2 - vh / 2) / vh; // -0.5..0.5-ish
      var shift = Math.max(-14, Math.min(14, progress * -22));
      img.style.transform = "scale(1.08) translateY(" + shift + "px)";
    });
  }
  function request() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { setStickTop(); request(); });
  update();
})();

// Footer download button: match the width of the Elderward logo lockup
// above it, so the footer column reads as one tidy left-aligned block.
(function () {
  var logo = document.querySelector(".footer-brand .wordmark-footer");
  var btn = document.querySelector(".footer-brand .footer-download-btn .btn");
  var brand = document.querySelector(".footer-brand");
  if (!logo || !btn || !brand) return;
  function sync() {
    var w = Math.min(logo.offsetWidth, brand.clientWidth);
    if (w > 0) btn.style.width = w + "px";
  }
  sync();
  window.addEventListener("load", sync);
  window.addEventListener("resize", sync);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
})();

// "More / Lainnya" header dropdown (desktop). In the mobile drawer the
// button is hidden by CSS and the links are listed flat.
(function () {
  var more = document.querySelector(".nav-more");
  if (!more) return;
  var btn = more.querySelector(".nav-more-btn");
  function setOpen(open) {
    more.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(!more.classList.contains("open"));
  });
  document.addEventListener("click", function (e) {
    if (!more.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && more.classList.contains("open")) {
      setOpen(false);
      btn.focus();
    }
  });
})();

// Soft fade-out before following an internal page link.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    document.body.classList.add("page-leaving");
    setTimeout(function () { location.href = url.href; }, 280);
  });
})();
