// AST-LLM VulnPatch knowledge base: a small offline course reader.
// The content comes from content.js (written by tools/build_kb_site.py); nothing is fetched from the internet.
(function () {
  "use strict";
  var KB = window.KB_CONTENT;
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var main = $("#main");
  var byId = {};
  KB.pages.forEach(function (p) { byId[p.id] = p; });
  var steps = KB.pages.filter(function (p) { return p.step; });
  var order = steps.concat(KB.pages.filter(function (p) { return !p.step; }));

  // ---------- saved state (only in this browser) ----------
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } }
  // Progress is kept per course (several courses can live on one web site); reading settings are shared.
  var KEY = "kb-" + (KB.id || "course") + "-";
  if (KB.id === "ast-llm-vulnpatch" && localStorage.getItem(KEY + "progress") === null) {   // older builds
    ["progress", "viva"].forEach(function (k) {
      var old = localStorage.getItem("vp-kb-" + k); if (old !== null) localStorage.setItem(KEY + k, old);
    });
  }
  var progress = load(KEY + "progress", { read: {}, last: null });
  var settings = load("vp-kb-settings", {});
  var viva = load(KEY + "viva", {});
  var mocks = load(KEY + "mock", []);   // past mock vivas: {d, n, pct}
  var stepCount = KB.stepCount || steps.length;
  function label(p) { return String(p.stepLabel || p.step); }
  var KIND = { how: "How it works", tutorial: "Tutorial", theory: "Theory", practice: "Practice" };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(html, ms) {
    var t = $("#toast");
    t.innerHTML = html; t.hidden = false;
    clearTimeout(toast.timer);
    if (ms !== 0) toast.timer = setTimeout(function () { t.hidden = true; }, ms || 2500);
    return t;
  }

  // ---------- reading settings ----------
  var root = document.documentElement;
  function applySettings() {
    root.dataset.theme = settings.theme || root.dataset.theme;
    root.dataset.font = settings.font || "sans";
    root.dataset.width = settings.width || "normal";
    var size = settings.size || 100;
    root.style.setProperty("--scale", String(size / 100));
    $("#size-val").textContent = size + " %";
    document.querySelectorAll("[data-theme-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.themeSet === root.dataset.theme)); });
    document.querySelectorAll("[data-font-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.fontSet === root.dataset.font)); });
    document.querySelectorAll("[data-width-set]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.widthSet === root.dataset.width)); });
  }
  $("#settings").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.themeSet) { settings.theme = b.dataset.themeSet; }
    if (b.dataset.fontSet) { settings.font = b.dataset.fontSet; }
    if (b.dataset.widthSet) { settings.width = b.dataset.widthSet; }
    if (b.dataset.size) { settings.size = Math.min(150, Math.max(80, (settings.size || 100) + 10 * Number(b.dataset.size))); }
    save("vp-kb-settings", settings); applySettings();
  });
  function togglePanel(btn, panel, show) {
    show = show === undefined ? panel.hidden : show;
    panel.hidden = !show; btn.setAttribute("aria-expanded", String(show));
  }
  $("#settings-btn").addEventListener("click", function () { togglePanel($("#settings-btn"), $("#settings")); });
  document.addEventListener("click", function (e) {
    if (!$("#settings").hidden && !e.target.closest("#settings, #settings-btn")) togglePanel($("#settings-btn"), $("#settings"), false);
  });

  // ---------- menu (small screens) ----------
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    $("#menu-btn").setAttribute("aria-expanded", String(open));
    $("#scrim").hidden = !open;
  }
  $("#menu-btn").addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
  $("#scrim").addEventListener("click", function () { setNav(false); });

  // ---------- sidebar ----------
  function navLink(p, label, num) {
    var done = progress.read[p.id] ? " done" : "";
    return '<a href="#/p/' + p.id + '" data-id="' + p.id + '" class="' + done + '">' +
      (num !== undefined ? '<span class="num">' + (progress.read[p.id] ? "✓" : esc(num)) + "</span>" : "") +
      "<span>" + esc(label) + "</span></a>";
  }
  function renderNav() {
    var read = steps.filter(function (p) { return progress.read[p.id]; }).length;
    var html = '<div class="nav-group"><a href="#/" data-id="home"><span class="num">⌂</span><span>Home</span></a></div>';
    html += '<div class="nav-progress">' + read + " of " + steps.length + ' read<div class="bar"><span style="width:' +
      Math.round(100 * read / steps.length) + '%"></span></div></div>';
    html += '<div class="nav-group"><h2>Learning path</h2>' +
      steps.map(function (p) { return navLink(p, p.nav, label(p)); }).join("") + "</div>";
    html += '<div class="nav-group"><h2>Practise for the viva</h2>' +
      '<a href="#/practice" data-id="practice"><span class="num">?</span><span>Viva practice cards</span></a>' +
      '<a href="#/mock" data-id="mock"><span class="num">⏱</span><span>Mock viva (timed)</span></a>' +
      KB.pages.filter(function (p) { return p.group === "practice"; }).map(function (p) { return navLink(p, p.nav, "Q"); }).join("") + "</div>";
    html += '<div class="nav-group"><h2>Reference</h2>' +
      KB.pages.filter(function (p) { return p.group === "reference" || p.group === "start"; })
        .map(function (p) { return navLink(p, p.nav, "i"); }).join("") + "</div>";
    $("#nav").innerHTML = html;
  }
  function markCurrent(id) {
    document.querySelectorAll("#nav a").forEach(function (a) {
      if (a.dataset.id === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  // ---------- Markdown ----------
  marked.setOptions({ gfm: true });
  var mermaidCount = 0;
  function renderMarkdown(md, el) {
    el.innerHTML = marked.parse(md);
    el.querySelectorAll("h2, h3").forEach(function (h) {
      if (!h.id) h.id = slug(h.textContent);
      var a = document.createElement("a");
      a.className = "anchor"; a.textContent = "#";
      a.href = "#/" + currentPath() + "~" + h.id; a.setAttribute("aria-label", "Link to this section");
      h.appendChild(a);
    });
    el.querySelectorAll("table").forEach(function (t) {
      var w = document.createElement("div"); w.className = "table-wrap";
      t.parentNode.insertBefore(w, t); w.appendChild(t);
    });
    el.querySelectorAll("pre > code").forEach(function (code) {
      var pre = code.parentNode;
      var lang = (code.className.match(/language-(\w+)/) || [])[1] || "";
      if (lang === "mermaid") {
        var box = document.createElement("div");
        box.className = "mermaid-box"; box.dataset.src = code.textContent;
        pre.replaceWith(box); return;
      }
      if (lang === "output") pre.classList.add("output");
      if (lang) { var tag = document.createElement("span"); tag.className = "tag"; tag.textContent = lang; pre.appendChild(tag); }
      var b = document.createElement("button");
      b.className = "copy"; b.type = "button"; b.textContent = "Copy";
      b.addEventListener("click", function () {
        copyText(code.textContent).then(function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1500); });
      });
      pre.appendChild(b);
    });
    el.querySelectorAll('a[href^="http"]').forEach(function (a) { a.target = "_blank"; a.rel = "noopener"; });
    drawDiagrams(el);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    ta.remove(); return Promise.resolve();
  }
  function slug(s) { return s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-"); }
  function drawDiagrams(el) {
    var boxes = el.querySelectorAll(".mermaid-box");
    if (!boxes.length || !window.mermaid) return;
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "default", flowchart: { htmlLabels: true } });
    boxes.forEach(function (box) {
      var id = "mmd" + (++mermaidCount);
      mermaid.render(id, box.dataset.src).then(function (r) { box.innerHTML = r.svg; box.setAttribute("role", "img"); box.setAttribute("aria-label", "Diagram"); })
        .catch(function (err) {
          box.innerHTML = '<p class="mermaid-error">This diagram could not be drawn.</p><pre><code>' + esc(box.dataset.src) + "</code></pre>";
          var stray = document.getElementById("d" + id); if (stray) stray.remove();
          if (window.console) console.warn("diagram", err);
        });
    });
  }

  // ---------- routing:  #/  #/p/<id>[~section]  #/search?q=  #/practice ----------
  function currentPath() { return (location.hash.replace(/^#\/?/, "").split("~")[0]) || ""; }
  function route() {
    var raw = location.hash.replace(/^#\/?/, "");
    var parts = raw.split("~"), path = parts[0], section = parts[1];
    setNav(false);
    if (path.indexOf("p/") === 0 && byId[path.slice(2)]) showPage(byId[path.slice(2)], section);
    else if (path.indexOf("search") === 0) showSearch(decodeURIComponent((path.split("?q=")[1] || "").replace(/\+/g, " ")));
    else if (path === "practice") showPractice();
    else if (path === "mock") showMock();
    else showHome();
  }
  window.addEventListener("hashchange", route);
  function focusMain(section) {
    if (section) {
      var target = document.getElementById(section);
      if (target) { target.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0); main.focus({ preventScroll: true });
  }

  // ---------- home ----------
  function showHome() {
    document.title = KB.title;
    var read = steps.filter(function (p) { return progress.read[p.id]; }).length;
    var next = steps.filter(function (p) { return !progress.read[p.id]; })[0];
    var last = progress.last && byId[progress.last];
    var hours = KB.hours || steps.reduce(function (n, p) { return n + (p.hours || 0); }, 0);
    var known = KB.viva.filter(function (q) { return viva[q.n] === "known"; }).length;
    var html = '<div class="page"><section class="hero"><h1>' + esc(KB.title) + "</h1><p>" + esc(KB.description) + "</p>" +
      '<div class="actions">' +
      (last && last !== next ? '<a class="btn ghost" href="#/p/' + last.id + '">Continue: ' + esc(last.nav) + "</a>" : "") +
      (next ? '<a class="btn" href="#/p/' + next.id + '">' + (read ? "Next step: " : "Start: ") + esc(next.nav) + " →</a>"
            : '<a class="btn" href="#/practice">All steps read. Practise the viva →</a>') +
      "</div></section>";
    html += '<div class="stats">' +
      '<div class="stat"><b>' + read + " / " + steps.length + "</b><span>" + (steps.length === stepCount ? "steps" : "pages of " + stepCount + " steps") + " read</span></div>" +
      '<div class="stat"><b>' + hours + " h</b><span>to study the whole path</span></div>" +
      '<div class="stat"><b>' + known + " / " + KB.viva.length + "</b><span>viva questions you know</span></div>" +
      "</div>";
    html += "<h2>Learning path</h2><p>Read in this order. Each step says what you will be able to do and how long it takes. " +
      "Tutorials teach a technology; <em>How it works</em> pages follow a real action through the project's code.</p>";
    html += '<ol class="steps">' + steps.map(function (p) {
      return '<li><a href="#/p/' + p.id + '" class="' + (progress.read[p.id] ? "done" : "") + '"><span class="num">' +
        (progress.read[p.id] ? "✓" : esc(label(p))) + '</span><span><span class="t">' + esc(p.nav) +
        (p.kind !== "tutorial" && KIND[p.kind] ? ' <span class="chip">' + KIND[p.kind] + "</span>" : "") + '</span><span class="d">' + esc(p.able || "") +
        '</span></span><span class="time">' + esc(p.time || "") + "</span></a></li>";
    }).join("") + "</ol>";
    html += '<h2>Practise and look things up</h2><div class="cards">' +
      '<a class="card" href="#/practice"><b>Viva practice cards</b><span>' + KB.viva.length + " questions, one at a time. Say the answer aloud, then check.</span></a>" +
      '<a class="card" href="#/mock"><b>Mock viva (timed)</b><span>10 to 20 mixed questions against the clock, a score at the end and a list of what to revise.</span></a>' +
      KB.pages.filter(function (p) { return !p.step; }).map(function (p) {
        return '<a class="card" href="#/p/' + p.id + '"><b>' + esc(p.nav) + "</b><span>" + esc(p.blurb || "") + "</span></a>";
      }).join("") + "</div>";
    html += '<h2>Use it offline</h2><p>' + (installHelp()) + "</p>";
    html += '<p class="score">Your progress is kept only in this browser on this computer. ' +
      '<button class="btn small ghost" id="reset-progress" type="button">Reset my progress</button></p></div>';
    main.innerHTML = html;
    $("#reset-progress").addEventListener("click", function () {
      if (!confirm("Forget which steps you have read and your viva practice results?")) return;
      progress = { read: {}, last: null }; viva = {}; mocks = []; save(KEY + "progress", progress); save(KEY + "viva", viva); save(KEY + "mock", mocks);
      renderNav(); route();
    });
    markCurrent("home"); focusMain();
  }
  function installHelp() {
    if (location.protocol === "file:") {
      return "You opened the file directly, so the course works but cannot be installed. To install it as an app, " +
        "run <code>OPEN_KNOWLEDGE_BASE.bat</code> in the project folder and use the browser it opens.";
    }
    return "Every page, diagram and question is saved on this computer the first time you open the course, so it keeps working " +
      "with no internet and with the project's launcher closed. In Chrome or Edge, use <b>Install app</b> at the top " +
      "(or the install icon in the address bar) to open it like a normal program from the Start menu.";
  }

  // ---------- a page ----------
  function showPage(p, section) {
    document.title = p.nav + " · " + KB.short;
    progress.last = p.id; save(KEY + "progress", progress);
    var idx = order.indexOf(p), prev = order[idx - 1], next = order[idx + 1];
    var head = '<div class="page-head">' +
      (p.step ? '<span class="chip">Step ' + esc(label(p)) + " of " + stepCount + "</span>" : "") +
      (KIND[p.kind] ? '<span class="chip">' + KIND[p.kind] + "</span>" : "") +
      (p.time ? '<span class="chip">' + esc(p.time) + "</span>" : "") +
      (p.level ? '<span class="chip">Level: ' + esc(p.level) + "</span>" : "") +
      (p.prereq || []).map(function (id) { return byId[id] ? '<a class="chip" href="#/p/' + id + '">First read: ' + esc(byId[id].nav) + "</a>" : ""; }).join("") +
      (progress.read[p.id] ? '<span class="chip ok">✓ Read</span>' : "") + "</div>";
    var tools = "";
    if (p.id === "viva_questions") tools = '<p><a class="btn" href="#/practice">Practise these as cards →</a></p>';
    if (p.id === "glossary") tools = '<input class="filter-input" id="gloss-filter" type="search" placeholder="Type to filter the terms" aria-label="Filter the glossary">';
    main.innerHTML = '<article class="page">' + head + tools + '<div id="body"></div><div class="page-end">' +
      '<button class="btn read-toggle" type="button" aria-pressed="' + !!progress.read[p.id] + '">' +
      (progress.read[p.id] ? "✓ Read. Click to mark as not read" : "Mark this page as read") + "</button>" +
      '<nav class="pager" aria-label="Previous and next page">' +
      (prev ? '<a class="prev" href="#/p/' + prev.id + '"><small>← Previous</small>' + esc(prev.nav) + "</a>" : "") +
      (next ? '<a class="next" href="#/p/' + next.id + '"><small>Next →</small>' + esc(next.nav) + "</a>" : "") +
      "</nav></div></article>";
    var body = $("#body");
    renderMarkdown(p.md, body);
    var h1 = body.querySelector("h1");
    if (h1 && tools) h1.after.apply(h1, Array.prototype.slice.call(main.querySelectorAll(".page > .filter-input, .page > p:not(.score)")));
    var toggle = $(".read-toggle");
    toggle.addEventListener("click", function () {
      if (progress.read[p.id]) delete progress.read[p.id]; else progress.read[p.id] = true;
      save(KEY + "progress", progress); renderNav(); markCurrent(p.id);
      if (progress.read[p.id] && next && p.step) { location.hash = "#/p/" + next.id; toast("Marked as read. On to the next step."); }
      else showPage(p);
    });
    var filter = $("#gloss-filter");
    if (filter) filter.addEventListener("input", function () {
      var q = filter.value.trim().toLowerCase();
      body.querySelectorAll("tbody tr").forEach(function (tr) { tr.hidden = q && tr.textContent.toLowerCase().indexOf(q) < 0; });
    });
    markCurrent(p.id); focusMain(section);
  }

  // ---------- search ----------
  var index = null;
  function buildIndex() {
    index = [];
    KB.pages.forEach(function (p) {
      var heading = p.nav, buf = [];
      function flush() { if (buf.length) index.push({ p: p, h: heading, t: buf.join(" ") }); buf = []; }
      p.md.split("\n").forEach(function (line) {
        var m = line.match(/^#{1,3}\s+(.*)/);
        if (m) { flush(); heading = m[1].replace(/[`*]/g, ""); return; }
        buf.push(line.replace(/<\/?[a-z][^>]*>/gi, " ").replace(/[`*_|>#]/g, " ").replace(/\]\([^)]*\)/g, "]").replace(/[[\]]/g, ""));
      });
      flush();
    });
  }
  function showSearch(q) {
    document.title = "Search · " + KB.short;
    $("#search-input").value = q;
    if (!index) buildIndex();
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    var hits = !terms.length ? [] : index.map(function (e) {
      var low = (e.h + " " + e.t).toLowerCase(), score = 0;
      for (var i = 0; i < terms.length; i++) {
        var c = low.split(terms[i]).length - 1; if (!c) return null;
        score += c + (e.h.toLowerCase().indexOf(terms[i]) >= 0 ? 5 : 0);
      }
      return { e: e, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 40);
    var html = '<div class="page"><h1>Search</h1><p class="score">' +
      (terms.length ? hits.length + " result" + (hits.length === 1 ? "" : "s") + " for <b>" + esc(q) + "</b>" : "Type in the search box on the left.") + "</p>";
    html += '<ul class="results">' + hits.map(function (h) {
      var text = h.e.t.replace(/\s+/g, " ").trim(), low = text.toLowerCase(), at = low.indexOf(terms[0]);
      var start = Math.max(0, at - 80), snip = (start ? "…" : "") + text.slice(start, start + 220) + (start + 220 < text.length ? "…" : "");
      var shown = esc(snip);
      terms.forEach(function (t) {
        shown = shown.replace(new RegExp("(" + esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>");
      });
      var sec = h.e.h !== h.e.p.nav ? "~" + slug(h.e.h) : "";
      return '<li><a href="#/p/' + h.e.p.id + sec + '">' + esc(h.e.h) + '</a> <span class="where">· ' + esc(h.e.p.nav) + "</span><p>" + shown + "</p></li>";
    }).join("") + "</ul></div>";
    main.innerHTML = html; markCurrent(""); window.scrollTo(0, 0);
  }
  $("#search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    location.hash = "#/search?q=" + encodeURIComponent($("#search-input").value.trim());
  });
  var typing;
  $("#search-input").addEventListener("input", function () {
    clearTimeout(typing);
    var v = this.value.trim();
    typing = setTimeout(function () {
      if (v.length < 2) return;
      history.replaceState(null, "", "#/search?q=" + encodeURIComponent(v));
      showSearch(v);
    }, 250);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); setNav(true); $("#search-input").focus(); }
    if (e.key === "Escape") { setNav(false); togglePanel($("#settings-btn"), $("#settings"), false); }
  });

  // ---------- viva practice ----------
  var deck = null, pos = 0, mode = "all";
  function makeDeck() {
    deck = KB.viva.filter(function (q) { return mode === "all" || (mode === "again" ? viva[q.n] === "again" : !viva[q.n]); });
    pos = 0;
  }
  function showPractice() {
    document.title = "Viva practice · " + KB.short;
    if (!deck) makeDeck();
    var known = KB.viva.filter(function (q) { return viva[q.n] === "known"; }).length;
    var again = KB.viva.filter(function (q) { return viva[q.n] === "again"; }).length;
    var html = '<div class="page"><h1>Viva practice</h1>' +
      "<p>Read the question, answer it <b>aloud</b> in your own words, then show the model answer and be honest: did you know it?</p>" +
      '<div class="practice-bar"><span class="score">Known ' + known + " · to practise again " + again + " · not tried " +
      (KB.viva.length - known - again) + "</span><span class='spacer'></span>" +
      '<div class="seg" role="group" aria-label="Which questions">' +
      '<button data-mode="all" aria-pressed="' + (mode === "all") + '">All ' + KB.viva.length + "</button>" +
      '<button data-mode="new" aria-pressed="' + (mode === "new") + '">Not tried</button>' +
      '<button data-mode="again" aria-pressed="' + (mode === "again") + '">Practise again</button></div>' +
      '<button class="btn small ghost" id="shuffle" type="button">Shuffle</button></div>';
    if (!deck.length) {
      html += '<div class="flash"><p class="q">No questions in this group.</p><p>' +
        (mode === "again" ? "Nothing is marked for more practice. Well done." : "You have tried every question.") + "</p></div></div>";
    } else {
      var q = deck[Math.min(pos, deck.length - 1)];
      html += '<div class="flash" aria-live="polite"><span class="chip">' + esc(q.section) + "</span> <span class='score'>Question " +
        (pos + 1) + " of " + deck.length + '</span><p class="q">' + esc(q.n + ". " + q.q) + '</p><div class="a" id="answer" hidden></div>' +
        '<div class="flash-actions" id="before"><button class="btn" id="show" type="button">Show the model answer</button>' +
        '<button class="btn ghost" id="skip" type="button">Skip</button></div>' +
        '<div class="flash-actions" id="after" hidden><button class="btn good" id="knew" type="button">✓ I knew it</button>' +
        '<button class="btn again" id="again" type="button">↻ Practise again</button></div></div>' +
        '<p class="score">Keys: <b>Space</b> shows the answer, <b>K</b> I knew it, <b>A</b> practise again, <b>→</b> skip.</p></div>';
    }
    main.innerHTML = html;
    document.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function () { mode = b.dataset.mode; makeDeck(); showPractice(); });
    });
    $("#shuffle").addEventListener("click", function () {
      for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      pos = 0; showPractice();
    });
    if (deck.length) {
      var current = deck[Math.min(pos, deck.length - 1)];
      $("#show").addEventListener("click", function () {
        renderMarkdown(current.a, $("#answer")); $("#answer").hidden = false; $("#before").hidden = true; $("#after").hidden = false; $("#knew").focus();
      });
      $("#skip").addEventListener("click", function () { advance(); });
      $("#knew").addEventListener("click", function () { mark(current, "known"); });
      $("#again").addEventListener("click", function () { mark(current, "again"); });
    }
    markCurrent("practice"); focusMain();
  }
  function mark(q, how) { viva[q.n] = how; save(KEY + "viva", viva); advance(); }
  function advance() {
    pos += 1;
    if (pos >= deck.length) { toast("End of the questions. Starting again from the first."); pos = 0; }
    showPractice();
  }
  document.addEventListener("keydown", function (e) {
    if (currentPath() !== "practice" || /input|textarea/i.test(document.activeElement.tagName)) return;
    var after = $("#after");
    if (e.key === " " && $("#show") && !$("#before").hidden) { e.preventDefault(); $("#show").click(); }
    else if ((e.key === "k" || e.key === "K") && after && !after.hidden) $("#knew").click();
    else if ((e.key === "a" || e.key === "A") && after && !after.hidden) $("#again").click();
    else if (e.key === "ArrowRight" && $("#skip")) advance();
  });

  // ---------- mock viva: timed, mixed topics, scored ----------
  var mock = null, mockTimer = null, mockSize = 10, mockSecs = 120;
  function stopTimer() { if (mockTimer) { clearInterval(mockTimer); mockTimer = null; } }
  function pickMock(n) {
    var bySec = {}, order = [];
    KB.viva.forEach(function (q) { if (!bySec[q.section]) { bySec[q.section] = []; order.push(q.section); } bySec[q.section].push(q); });
    order.forEach(function (s) { var a = bySec[s]; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; }
    var out = [];
    while (out.length < Math.min(n, KB.viva.length)) order.forEach(function (s) { if (out.length < n && bySec[s].length) out.push(bySec[s].shift()); });
    return out;
  }
  function showMock() {
    stopTimer();
    document.title = "Mock viva · " + KB.short;
    if (!mock) return mockSetup();
    if (mock.pos >= mock.qs.length) return mockResult();
    var q = mock.qs[mock.pos], left = mockSecs;
    main.innerHTML = '<div class="page"><h1>Mock viva</h1><div class="practice-bar"><span class="score">Question ' + (mock.pos + 1) + " of " + mock.qs.length +
      "</span><span class='spacer'></span>" + (mockSecs ? '<span class="timer" id="timer"></span>' : "") +
      '<button class="btn small ghost" id="mock-stop" type="button">End the viva</button></div>' +
      '<div class="flash" aria-live="polite"><span class="chip">' + esc(q.section) + '</span><p class="q">' + esc(q.q) + "</p>" +
      '<p class="score" id="mock-hint">Answer aloud, as you would to the examiner. Then show the model answer.</p><div class="a" id="answer" hidden></div>' +
      '<div class="flash-actions" id="before"><button class="btn" id="show" type="button">Show the model answer</button></div>' +
      '<div class="flash-actions" id="after" hidden><span class="score">How well did you answer?</span>' +
      '<button class="btn good" data-r="2" type="button">Fully</button><button class="btn" data-r="1" type="button">Partly</button>' +
      '<button class="btn again" data-r="0" type="button">Could not</button></div></div>' +
      '<p class="score">Keys: <b>Space</b> shows the answer, then <b>2</b> fully, <b>1</b> partly, <b>0</b> could not.</p></div>';
    function reveal(timeUp) {
      stopTimer();
      if (timeUp) $("#mock-hint").textContent = "Time is up. Compare what you said with the model answer.";
      renderMarkdown(q.a, $("#answer")); $("#answer").hidden = false; $("#before").hidden = true; $("#after").hidden = false;
      $('#after [data-r="2"]').focus();
    }
    function tick() {
      var el = $("#timer"); if (!el) return stopTimer();
      el.textContent = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
      el.className = "timer" + (left <= 20 ? " low" : "");
      if (left-- <= 0) reveal(true);
    }
    if (mockSecs) { tick(); mockTimer = setInterval(tick, 1000); }
    $("#show").addEventListener("click", function () { reveal(false); });
    document.querySelectorAll("#after [data-r]").forEach(function (b) {
      b.addEventListener("click", function () { mock.r.push(+b.dataset.r); mock.pos += 1; showMock(); });
    });
    $("#mock-stop").addEventListener("click", function () { mock.qs = mock.qs.slice(0, mock.r.length); showMock(); });
    markCurrent("mock"); focusMain();
  }
  function mockSetup() {
    var past = mocks.slice(-5).reverse();
    main.innerHTML = '<div class="page"><h1>Mock viva</h1>' +
      "<p>A practice viva against the clock: questions from every topic, mixed, one at a time. Answer each one <b>aloud</b>, " +
      "then compare with the model answer and rate yourself honestly. At the end you get a score and the list of questions to revise.</p>" +
      '<div class="practice-bar"><span>Questions</span><div class="seg" role="group" aria-label="Number of questions">' +
      [10, 15, 20].map(function (n) { return '<button data-n="' + n + '" aria-pressed="' + (n === mockSize) + '">' + n + "</button>"; }).join("") +
      '</div><span>Time per question</span><div class="seg" role="group" aria-label="Time per question">' +
      [[60, "1 min"], [120, "2 min"], [0, "no timer"]].map(function (s) { return '<button data-s="' + s[0] + '" aria-pressed="' + (s[0] === mockSecs) + '">' + s[1] + "</button>"; }).join("") +
      '</div></div><p><button class="btn" id="mock-start" type="button">Start the mock viva</button></p>' +
      (past.length ? "<h2>Your last attempts</h2><ul>" + past.map(function (m) { return "<li>" + esc(m.d) + ": " + m.n + " questions, <b>" + m.pct + "%</b></li>"; }).join("") + "</ul>" : "") +
      "</div>";
    document.querySelectorAll("[data-n]").forEach(function (b) { b.addEventListener("click", function () { mockSize = +b.dataset.n; mockSetup(); }); });
    document.querySelectorAll("[data-s]").forEach(function (b) { b.addEventListener("click", function () { mockSecs = +b.dataset.s; mockSetup(); }); });
    $("#mock-start").addEventListener("click", function () { mock = { qs: pickMock(mockSize), r: [], pos: 0 }; showMock(); });
    markCurrent("mock"); focusMain();
  }
  function mockResult() {
    var n = mock.r.length, got = mock.r.reduce(function (a, b) { return a + b; }, 0);
    var pct = n ? Math.round(100 * got / (2 * n)) : 0;
    var weak = mock.qs.filter(function (q, i) { return mock.r[i] < 2; });
    if (n) {
      weak.forEach(function (q) { viva[q.n] = "again"; });
      mock.qs.forEach(function (q, i) { if (mock.r[i] === 2 && viva[q.n] !== "again") viva[q.n] = "known"; });
      save(KEY + "viva", viva);
      mocks.push({ d: new Date().toLocaleString(), n: n, pct: pct }); save(KEY + "mock", mocks);
    }
    var verdict = !n ? "No questions answered." : pct >= 80 ? "Ready for the viva. Keep it fresh with another round before the day."
      : pct >= 50 ? "Nearly there. Revise the questions below, then try again." : "Revise the pages behind the questions below, then try again.";
    main.innerHTML = '<div class="page"><h1>Mock viva: result</h1>' +
      '<div class="stats"><div class="stat"><b>' + pct + "%</b><span>score</span></div><div class='stat'><b>" +
      mock.r.filter(function (r) { return r === 2; }).length + " / " + n + "</b><span>answered fully</span></div></div><p>" + verdict + "</p>" +
      (weak.length ? "<h2>Revise these</h2><p class='score'>They are marked <b>Practise again</b> in the viva practice cards.</p><ol>" +
        weak.map(function (q) { return "<li><span class='chip'>" + esc(q.section) + "</span> " + esc(q.q) + "</li>"; }).join("") + "</ol>" : "") +
      '<p><button class="btn" id="mock-again" type="button">Another mock viva</button> <a class="btn ghost" href="#/practice">Practice cards</a></p></div>';
    $("#mock-again").addEventListener("click", function () { mock = null; showMock(); });
    mock = null;
    markCurrent("mock"); focusMain();
  }
  document.addEventListener("keydown", function (e) {
    if (currentPath() !== "mock" || /input|textarea/i.test(document.activeElement.tagName)) return;
    if (e.key === " " && $("#show") && !$("#before").hidden) { e.preventDefault(); $("#show").click(); }
    else if (/^[012]$/.test(e.key) && $("#after") && !$("#after").hidden) $('#after [data-r="' + e.key + '"]').click();
  });
  window.addEventListener("hashchange", function () { if (currentPath() !== "mock") stopTimer(); });

  // ---------- install and offline ----------
  var installEvent = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvent = e; $("#install-btn").hidden = false; });
  $("#install-btn").addEventListener("click", function () {
    if (!installEvent) return;
    installEvent.prompt();
    installEvent.userChoice.then(function () { installEvent = null; $("#install-btn").hidden = true; });
  });
  window.addEventListener("appinstalled", function () { $("#install-btn").hidden = true; toast("Installed. Open it from the Start menu or the desktop."); });
  function online() { $("#offline-badge").hidden = navigator.onLine; }
  window.addEventListener("online", online); window.addEventListener("offline", online);

  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      function offerUpdate(worker) {
        var t = toast('A newer version of the course is ready. <button type="button" id="update-now">Reload</button>', 0);
        $("#update-now", t).addEventListener("click", function () { worker.postMessage("skip-waiting"); });
      }
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var w = reg.installing;
        w.addEventListener("statechange", function () {
          if (w.state === "installed") {
            if (navigator.serviceWorker.controller) offerUpdate(w);
            else toast("Saved for offline use. The course now works without internet.", 4000);
          }
        });
      });
    }).catch(function (err) { if (window.console) console.warn("offline copy not available", err); });
    // Reload only when a newer version replaces the one in use, not when the first offline copy takes over.
    var hadController = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (hadController && !reloading) { reloading = true; location.reload(); }
      hadController = true;
    });
  }

  applySettings(); renderNav(); online(); route();
})();
