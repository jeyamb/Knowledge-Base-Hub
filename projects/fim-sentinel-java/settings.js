// Applies the saved reading settings before the page is drawn, so a dark theme never flashes white.
(function () {
  var s = {};
  try { s = JSON.parse(localStorage.getItem("vp-kb-settings") || "{}"); } catch (e) { s = {}; }
  var d = document.documentElement;
  var dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  d.dataset.theme = s.theme || (dark ? "dark" : "light");
  d.dataset.font = s.font || "sans";
  d.dataset.width = s.width || "normal";
  d.style.setProperty("--scale", String((s.size || 100) / 100));
})();
