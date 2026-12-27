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

// Real-time total APK downloads: sums download_count of every .apk asset
// across ALL releases in rajaadee/Elderward-Releases (every API page).
// Honest limit: APK assets that CI has already replaced no longer exist on
// GitHub, so their past downloads are not counted by GitHub anymore.
(function () {
  var els = document.querySelectorAll("[data-download-count]");
  if (!els.length || !window.fetch) return;
  function fetchAllReleases(page, acc) {
    return fetch("https://api.github.com/repos/rajaadee/Elderward-Releases/releases?per_page=100&page=" + page, {
      headers: { "Accept": "application/vnd.github+json" }
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (releases) {
        acc = acc.concat(releases || []);
        return (releases && releases.length === 100)
          ? fetchAllReleases(page + 1, acc)
          : acc;
      });
  }
  fetchAllReleases(1, [])
    .then(function (releases) {
      var total = 0;
      (releases || []).forEach(function (rel) {
        (rel.assets || []).forEach(function (a) {
          if (/\.apk$/i.test(a.name || "")) total += a.download_count || 0;
        });
      });
      var fmt = new Intl.NumberFormat(document.documentElement.lang === "id" ? "id-ID" : "en-US");
      els.forEach(function (el) {
        el.textContent = fmt.format(total);
        var box = el.closest(".download-count");
        if (box) box.hidden = false;
      });
    })
    .catch(function () { /* keep counter hidden if GitHub is unreachable */ });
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
