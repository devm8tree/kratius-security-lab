# Kratius Security Lab — 300-Class Interactive Cybersecurity Training Portal

A live-interactive cybersecurity training portal (`Class #001` → `Class #300`) across **Beginner (`001–100`)**, **Intermediate (`101–200`)**, and **👑 Master Class (`201–300`)** tiers, built around **WSL Kali Linux**, **Google Chrome**, and **Burp Suite**.

## Features
- **300 Progressive Locked Classes**: Strictly sequential progression across 15 Tracks with 12 distinct interactive thinking puzzles and 6 rotating hands-on tools (Burp Suite Repeater, `grep`, `chmod`, `ss`, `curl`).
- **Type-By-Hand Enforcement**: Command copy/paste is disabled so trainees type Linux commands and HTTP edits manually.
- **XP Hint Economy**: Hints deduct `20 XP` server-side and lock automatically whenever XP reaches `0`.
- **Natural Female Mentor Voice & Human Mouse Walkthrough**: Selective female voice narration + animated human-cursor tutorial on Class #001.
- **Zero-Spoiler Architecture & Cloud Persistence**: All flags are generated dynamically per session on the server (`server.js`), with HMAC-SHA256 signed progress checkpoints so free cloud deployments preserve progress across restarts.

## Run Locally
```bash
node server.js
```
Open `http://127.0.0.1:8090` in Chrome.

## Deploy 24/7 on Render
Includes `render.yaml` for one-click Blueprint deployment on Render.com (`node server.js`).
