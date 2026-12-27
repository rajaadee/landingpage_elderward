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
        if (box) box.hidden = false;
      });
    })
    .catch(function () { /* counter not live yet: keep the number hidden */ });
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
