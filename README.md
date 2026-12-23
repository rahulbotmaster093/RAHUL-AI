<p align="center">
  <img src="https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg" alt="RAHUL AI Banner" width="100%" />
</p>

<h1 align="center">⚡ RAHUL AI — WhatsApp Bot</h1>

<p align="center">
  <b>Owner:</b> RAHUL MASTER &nbsp;•&nbsp; <b>Runtime:</b> Node.js (ESM) &nbsp;•&nbsp; <b>Library:</b> @whiskeysockets/baileys
</p>

<p align="center">
  <a href="https://rahul-ai-pair.onrender.com/">🔗 Session Pair Portal</a>
</p>

---

## ✨ Highlights

* **Unlimited Multi-Session Connect:** `rahulaiconnect=<SESSION_ID>` or `.connect <SESSION_ID>` links new sessions into isolated folders (`rahul-ai-sessions/<hash>`) **without** wiping or stopping the primary owner session.
* **Interactive Button / Card Helper:** Inline `button.js`-style builder with ON/OFF toggle buttons in `.settings` and quick-action buttons on `.menu`, `.menu2`, `.ping`, and `.pair`.
* **Status & Media Automation:** Auto status view, status reply downloader (`send` / `sent` / `give` → video/image + MP3), chat-only `AutoDL`, `AutoReact`, and `AutoBGM`.
* **One-Time Startup Lock:** SHA-256 lock prevents duplicate `RAHUL AI IS ONLINE` messages on reconnects.

---

## 🔐 Session Pairing

Generate your `SESSION_ID` from the official portal:

* **Pair Website:** [https://rahul-ai-pair.onrender.com/](https://rahul-ai-pair.onrender.com/)
* **API Endpoint:** `https://rahul-ai-pair.onrender.com/pair`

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
