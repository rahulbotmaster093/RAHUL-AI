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

## 📱 Termux Deploy Setup (RAHUL AI)

```text
[1] PAIR CODE button  →  SESSION_ID copy
[2] Termux open       →  Storage + Packages install
[3] Repo clone        →  RAHUL-AI setup & npm install
[4] .env / config     →  SESSION_ID, PREFIX, PORT set
[5] Start bot         →  RAHUL AI ONLINE ✅
```

### Step 1: Termux Update & Packages
```bash
termux-setup-storage
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts ffmpeg libwebp wget curl
```

### Step 2: Clone RAHUL AI & Install Dependencies
```bash
git clone [https://github.com/rahulbotmaster093/RAHUL-AI.git](https://github.com/rahulbotmaster093/RAHUL-AI.git)
cd RAHUL-AI
npm install
```

### Step 3: Set `SESSION_ID` & Config
```bash
cat > .env << 'EOF'
SESSION_ID=your_session_id_here
PREFIX=.
AUTO_READ_STATUS=true
PORT=8000
EOF
```

### Step 4: Deploy / Start RAHUL AI Bot
```bash
npm start
```

### Step 5: Auto-Restart / Background Run (PM2)
```bash
npm i -g pm2
pm2 start index.js --name rahul-ai
pm2 save
pm2 logs rahul-ai
```

### Update Bot Later
```bash
cd ~/RAHUL-AI
git pull
npm install
pm2 restart rahul-ai
```

> ⚠️ **Note:** जर `index.js` ऐवजी वेगळी entry file असेल (उदा. `main.js` किंवा `server.js`), तर `package.json` मधील `scripts.start` तपासून तोच command वापरा.
