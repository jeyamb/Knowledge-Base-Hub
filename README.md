# Knowledge Base Hub

Free courses that teach the technologies behind student software projects, then follow each feature
through the project's code. Every course has a learning path with progress ticks, search, viva practice
cards, and light, sepia and dark reading themes. It can be installed as an app that works offline.

**Open the hub:** https://jeyamb.github.io/Knowledge-Base-Hub/

## Courses

<!-- projects:start -->
| Course | What you learn | Technologies | Size | Updated |
|---|---|---|---|---|
| [Hybrid AST-LLM Source Code Vulnerability Detection and Patching](projects/ast-llm-vulnpatch/index.html) | Find security flaws with AST rules, Bandit, Semgrep and Tree-sitter, have an AI judge and fix them safely, check every fix automatically, and measure the result. | Python, ast, Tree-sitter, Bandit, Semgrep, Gemini API, Ollama, CustomTkinter, difflib, ReportLab, SQLite, pytest | 19 steps, 41 h, 32 viva questions | 2026-12-18 |
| [Real-Time File Integrity Monitoring for Critical Server Files Using Java](projects/fim-sentinel-java/index.html) | Watch critical server files in real time, detect every change against a SHA-256 baseline signed with HMAC, alert and report through a secure Spring Boot dashboard, and explain it all in the viva. | Java, Spring Boot, Spring Security, Thymeleaf, SQLite/JDBC, JUnit, Maven, JavaScript, Chart.js, SHA-256/HMAC, WatchService | 39 steps, 76.5 h, 57 viva questions | 2026-12-18 |
<!-- projects:end -->

## Use a course offline

- **In the browser:** open a course, then click **Install app** (Chrome or Edge). It opens from the Start
  menu and keeps working with no internet.
- **From a download:** download this repository (Code > Download ZIP) and open
  `projects/<course>/index.html`. Opened as a file it works, but cannot be installed.

## Add or update a course

Each course is built inside its own project (`tools/build_kb_site.py` writes `docs/kb_site/`). Then, from
this folder:

```
python tools/add_project.py ..\Project\docs\kb_site --slug project-name --title "Full project title" ^
    --short "Short name" --summary "One sentence: what you learn." --tech "Python, ..." --level "M.Sc." --domain "Security"
```

It copies the course to `projects/<slug>/`, adds an **All courses** link back to the hub in its top bar,
reads its size, and rewrites `projects.json`, `projects.js` and
the table above. Commit and push; GitHub Pages publishes it.

**This repository is public.** Courses must not contain personal details: no student names, register
numbers, emails or college names. `add_project.py` refuses a course that contains an email address.
