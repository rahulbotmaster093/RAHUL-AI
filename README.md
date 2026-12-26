<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F2027,50:2C5364,100:00C9FF&height=220&section=header&text=RAHUL%20AI&fontSize=70&fontColor=ffffff&animation=fadeIn&desc=WhatsApp%20Bot%20by%20RAHUL%20MASTER&descAlignY=68" width="100%" alt="RAHUL AI" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&duration=3000&pause=800&color=00C9FF&center=true&vCenter=true&width=500&lines=Multi-Session+WhatsApp+Bot;Auto+Status+%2B+Media+Tools;Powered+by+Baileys" alt="Typing" />

<br><br>

<img src="https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg" alt="RAHUL AI Banner" width="85%" />

<br><br>

<a href="https://rahul-ai-pair.onrender.com/">
  <img src="https://img.shields.io/badge/%F0%9F%94%91_PAIR_CODE-00C9FF?style=for-the-badge&logo=whatsapp&logoColor=white" height="45" alt="Pair Code" />
</a>
&nbsp;&nbsp;
<a href="https://app.koyeb.com/deploy?name=rahul-ai&type=git&repository=github.com%2Frahulbotmaster093%2FRAHUL-AI&branch=main&builder=dockerfile&instance_type=free&regions=fra&instances_min=0&autoscaling_sleep_idle_delay=3900&ports=8000%3Bhttp%3B%2F&env%5BSESSION_ID%5D=&env%5BPREFIX%5D=.&env%5BAUTO_READ_STATUS%5D=true&env%5BPORT%5D=8000">
  <img src="https://img.shields.io/badge/%F0%9F%9A%80_DEPLOY_KOYEB-6C47FF?style=for-the-badge&logo=koyeb&logoColor=white" height="45" alt="Deploy to Koyeb" />
</a>
&nbsp;&nbsp;
<a href="https://controlled-julina-rahulhiran44-cb7cea35.cloud.mistral.run/">
  <img src="https://img.shields.io/badge/%F0%9F%A4%96_RAHUL_AI_MINI-00D084?style=for-the-badge&logo=robot&logoColor=white" height="45" alt="RAHUL AI MINI" />
</a>

</div>

---

## ⚡ Quick Start

```text
[1] PAIR CODE button  →  SESSION_ID copy
[2] DEPLOY KOYEB      →  SESSION_ID paste now
[3] Deploy            →  Bot ONLINE ✅
```

---

## 📱 Termux Deploy

> Termux [F-Droid](https://f-droid.org/packages/com.termux/) varun install kara.

**1. Packages install**

```bash
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts ffmpeg libwebp imagemagick nano
```

**2. Bot clone & install**

```bash
git clone https://github.com/rahulbotmaster093/RAHUL-AI
cd RAHUL-AI
npm install
```

**3. Config set**

```bash
nano .env
```

```env
SESSION_ID=tumcha_session_id
PREFIX=.
AUTO_READ_STATUS=true
PORT=8000
```

Save: `CTRL + O` → `Enter` → `CTRL + X`

**4. Bot start**

```bash
set -a; . ./.env; set +a
npm start
```

**Restart (Termux parat open kelyavar)**

```bash
cd RAHUL-AI
termux-wake-lock
set -a; . ./.env; set +a
npm start
```
```read -r -p "SESSION_ID: " SESSION_ID && export SESSION_ID PREFIX=. AUTO_READ_STATUS=true PORT=8000 && npm start```

> ⚠️ `SESSION_ID` do not share your session id 
