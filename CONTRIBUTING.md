# Contributing to Kratius Security Lab 🤝

**Kratius Security Lab** is an open-source, free 500-class interactive cybersecurity academy — and **everyone is welcome to contribute!**

Whether you spotted a bug, want to improve mobile/desktop UI, write clearer beginner notes, add new defensive puzzle mechanics, or optimize performance, your contributions help learners everywhere. Let's build and improve it together!

---

## Ways You Can Contribute
- 🐛 **Report Bugs:** Found a broken button, layout glitch, or audio/video issue? Open a [Bug Report](https://github.com/devm8tree/kratius-security-lab/issues/new/choose).
- 💡 **Suggest Ideas:** Have an idea for a new puzzle mechanic, track, or learner tool? Open a [Feature Request](https://github.com/devm8tree/kratius-security-lab/issues/new/choose).
- 🛠 **Submit Code (Pull Requests):** Fix bugs, polish CSS, add new interactive defensive puzzles, or improve documentation.
- 📖 **Improve Beginner Explanations:** Make class notes, glossary entries, or onboarding steps even clearer for first-time learners.

---

## Quick Local Setup (Zero External Dependencies!)

```bash
# 1. Fork the repo on GitHub, then clone your fork
git clone https://github.com/<your-username>/kratius-security-lab.git
cd kratius-security-lab

# 2. Run locally with Node.js (v18+ — no npm install required!)
node server.js
# Open http://127.0.0.1:8090 in your browser
```

You can also test static GitHub Pages mode simply by serving the folder with any static HTTP server.

---

## Project Structure
- `index.html` — Main responsive HUD, modals, video player, and workbench
- `styles.css` — Cosmic liquid-glass theme, mobile/tablet shell, and seasonal themes
- `curriculum.js` — 500 classes across 25 tracks & 15 rotating puzzle mechanics
- `app.js` — Interactive puzzles, Kali/Burp simulators, video/notes engine, PNG certificates, and optional Supabase sync
- `server.js` — Optional zero-dependency local Node.js backend
- `sw.js` — PWA Service Worker (bump `CACHE_NAME` and `?v=...` in `index.html` when changing JS/CSS)
- `SUPABASE_SETUP.sql` — Optional PostgreSQL + RLS schema

---

## Pull Request Guidelines
1. Keep PRs focused on one bug fix or feature so they're easy to review.
2. Run syntax checks before submitting:
   ```bash
   node --check app.js
   node --check curriculum.js
   node --check server.js
   node --check sw.js
   ```
3. **Security & Ethics:** Keep all challenges 100% educational and defensive — never commit secrets, API keys, passwords, or real offensive exploit payloads.
4. Open a Pull Request against `main` with a short description (and a screenshot if you changed the UI!).

Thank you for helping make cybersecurity education free and accessible for everyone! 🚀
