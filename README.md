<p align="center">
  <img src="https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg" alt="RAHUL AI Banner" width="100%" />
</p>

<h1 align="center">⚡ RAHUL AI — WhatsApp Bot</h1>

<p align="center">
  <b>Owner:</b> RAHUL MASTER &nbsp;•&nbsp; <b>Runtime:</b> Node.js (ESM) &nbsp;•&nbsp; <b>Library:</b> @whiskeysockets/baileys
</p>

<p align="center">
  <a href="https://rahul-ai-pair.onrender.com/">
    <img src="https://img.shields.io/badge/Pair%20Site-Open%20Generator-00C853?style=for-the-badge&logo=whatsapp&logoColor=white" alt="Pair Site" />
  </a>
</p>

<p align="center">
  <a href="https://app.koyeb.com/deploy?name=rahul-ai&type=git&repository=rahulbotmaster093%2FRAHUL-AI&branch=main&builder=dockerfile&instance_type=free&regions=fra&instances_min=0&autoscaling_sleep_idle_delay=3900&env%5BSESSION_ID%5D=RAHUL-AI%7EJ7gD2QLD%23AVPmSIZiX2e1XaspmCcgICnmf5dyD2JwSoLUColUm4s&env%5BPREFIX%5D=.&env%5BAUTO_READ_STATUS%5D=true">
    <img src="https://www.koyeb.com/static/images/deploy/button.svg" alt="Deploy to Koyeb" />
  </a>
</p>

---

## 🔗 Session & Pairing

* **Pair Site:** [https://rahul-ai-pair.onrender.com/](https://rahul-ai-pair.onrender.com/)
* **WhatsApp Command:** `.pair <number>`
* **Multi-Session Connect:** `.connect <SESSION_ID>` or `rahulaiconnect=<SESSION_ID>` (primary session stays active)

---

## ✨ Highlights

* **Unlimited Multi-Session Connect:** Links extra sessions into isolated folders (`rahul-ai-sessions/<hash>`) without stopping the primary owner session.
* **Interactive Buttons (`buttonJs`):** `.menu`, `.menu2`, `.settings` (with live ON/OFF toggles), `.ping`, and `.pair`.
* **Status & Media Automation:** Auto status view, status reply downloader (`send` / `sent` / `give` → video/image + MP3), chat-only `AutoDL`, `AutoReact`, and `AutoBGM`.
* **One-Time Startup Lock:** SHA-256 lock prevents duplicate `RAHUL AI IS ONLINE` messages on reconnects.

---

## 📋 Commands

| Command | Description |
| :--- | :--- |
| `.menu` / `.menu2` | Clean categorized command menu + buttons |
| `.settings` | View current toggles & live ON/OFF buttons |
| `.ping` / `.ping2` | Latency & memory diagnostics |
| `.mode <public\|private>` | Switch access mode |
| `.autostatusview <on\|off>` | Toggle auto status viewing |
| `.alwaysonline <on\|off>` | Toggle presence keep-alive |
| `.autodl <on\|off>` | Chat-only media downloader |
| `.autoreact <on\|off>` | Random emoji reactions |
| `.autobgm <on\|off>` | Chat BGM notifications |
| `.play <query>` / `.song <query>` | Search tracks |
| `.mp3` | Convert replied video to MP3 |
| `.image <prompt>` | Generate image from prompt |
| `.pair <number>` | Request pairing code |
| `.connect <SESSION_ID>` | Connect an additional session (keeps primary alive) |

---

## 🚀 Quick Deploy (Env Vars)

```env
SESSION_ID=RAHUL-AI~your_primary_session_here
PAIR_API_URL=[https://rahul-ai-pair.onrender.com/pair](https://rahul-ai-pair.onrender.com/pair)
PORT=8000
AUTO_READ_STATUS=true
PREFIX=.
