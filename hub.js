// Draws the course cards from projects.js (written by tools/add_project.py).
(function () {
  "use strict";
  var projects = window.HUB_PROJECTS || [];
  var cards = document.getElementById("cards");
  var filter = document.getElementById("filter");
  var count = document.getElementById("count");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function card(p) {
    var a = el("a", "card");
    a.href = "projects/" + encodeURIComponent(p.slug) + "/index.html";
    var head = el("div", "head");
    head.appendChild(el("span", "short", p.short));
    if (p.domain) head.appendChild(el("span", "chip", p.domain));
    if (p.level) head.appendChild(el("span", "chip", p.level));
    a.appendChild(head);
    a.appendChild(el("h2", "", p.title));
    a.appendChild(el("p", "", p.summary));
    var tech = el("div", "tech");
    p.tech.split(",").forEach(function (t) { if (t.trim()) tech.appendChild(el("span", "tag", t.trim())); });
    a.appendChild(tech);
    var stats = el("div", "stats");
    [[p.steps, "steps"], [p.hours + " h", "to study"], [p.viva, "viva questions"]].forEach(function (s) {
      var b = el("span", "stat"); b.appendChild(el("b", "", String(s[0]))); b.appendChild(document.createTextNode(" " + s[1]));
      stats.appendChild(b);
    });
    a.appendChild(stats);
    a.appendChild(el("span", "open", "Open the course →"));
    return a;
  }

  function draw() {
    var q = filter.value.trim().toLowerCase();
    var shown = projects.filter(function (p) {
      return !q || [p.title, p.short, p.summary, p.tech, p.domain, p.level].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    cards.textContent = "";
    shown.forEach(function (p) { cards.appendChild(card(p)); });
    if (!shown.length) cards.appendChild(el("p", "muted", projects.length ? "No course matches." : "No courses yet."));
    count.textContent = shown.length + " of " + projects.length + " course" + (projects.length === 1 ? "" : "s");
  }

  filter.addEventListener("input", draw);
  draw();
})();
