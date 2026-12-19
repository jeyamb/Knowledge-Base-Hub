# Knowledge Base Hub

Free courses that teach the technologies behind student software projects, then follow each feature
through the project's code. Every course has a learning path with progress ticks, search, viva practice
cards, and light, sepia and dark reading themes. It can be installed as an app that works offline.

**Open the hub:** https://jeyamb.github.io/Knowledge-Base-Hub/

## Courses

<!-- projects:start -->
| Course | What you learn | Technologies | Size | Updated |
|---|---|---|---|---|
| [Hybrid AST-LLM Source Code Vulnerability Detection and Patching](projects/ast-llm-vulnpatch/index.html) | Find security flaws with AST rules, Bandit, Semgrep and Tree-sitter, have an AI judge and fix them safely, check every fix automatically, and measure the result. | Python, ast, Tree-sitter, Bandit, Semgrep, Gemini API, Ollama, CustomTkinter, difflib, ReportLab, SQLite, pytest | 29 steps, 51 h, 44 viva questions | 2026-12-18 |
| [Real-Time File Integrity Monitoring for Critical Server Files Using Java](projects/fim-sentinel-java/index.html) | Watch critical server files in real time, detect every change against a SHA-256 baseline signed with HMAC, alert and report through a secure Spring Boot dashboard, and explain it all in the viva. | Java, Spring Boot, Spring Security, Thymeleaf, SQLite/JDBC, JUnit, Maven, JavaScript, Chart.js, SHA-256/HMAC, WatchService | 41 steps, 78 h, 60 viva questions | 2026-12-18 |
| [Zero-Trust Architecture (ZTA) Based Secure File and Data Transfer System](projects/zta-secure-transfer/index.html) | Build a zero-trust desktop file transfer: bind accounts to a computer's hardware fingerprint, verify every request with short-lived JWTs, seal each file with AES-256 and RSA so only the receiver can open it, catch tampering with signed hashes and alert everyone, and move to a new computer with a one-time code and an administrator's approval. | Java, JavaFX, Spring Boot, MySQL/JDBC, Maven, JUnit, TLS 1.3, JWT, AES-256-GCM, RSA-OAEP/PSS, SHA-256, BCrypt, OSHI | 31 steps, 58.5 h, 56 viva questions | 2026-12-19 |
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
