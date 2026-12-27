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
