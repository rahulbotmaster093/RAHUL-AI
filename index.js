import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import http from "http";
import crypto from "crypto";
import { spawn } from "child_process";
import pino from "pino";
import {
    makeWASocket,
    useMultiFileAuthState,
    makeCacheableSignalKeyStore,
    fetchLatestBaileysVersion,
    Browsers,
    DisconnectReason,
    downloadContentFromMessage,
    jidNormalizedUser,
    decryptPollVote,
    prepareWAMessageMedia,
    proto,
} from "@whiskeysockets/baileys";

const autovoice = (() => {
    // ===================== RAHUL-AI AUTOVOICE =====================
    // autovoice on / off — sends a voice note when a matching word is received

    const SOBX = "https://github.com/SILENTLOVER40/SOBX-MD_DATABASE/raw/refs/heads/main/autovoice";
    const ALEXA = "https://github.com/sadiyamin/alexa-database/raw/refs/heads/main/Media";
    const THARU = "https://github.com/tharumin/Alexa_Voice/raw/refs/heads/main";
    const IZUMI = "https://github.com/VajiraTech/IZUMI-AUTO-VOICER/raw/main";

    // [words, voice link] — add a new line here to add a new voice
    const GROUPS = [
        [["menu", "list"], `${SOBX}/PTT-20241110-WA0033.m4a`],
        [["alive", "hi", "hii", "hiii", "hello"], `${SOBX}/AUD-20241110-WA0009.m4a`],
        [["molning", "morning", "good morning"], `${ALEXA}/good_morning.mp3`],
        [["night", "good night"], `${ALEXA}/good_night.mp3`],
        [["hm", "hmm", "aww"], `${THARU}/hm.mp3`],
        [["oye", "ustad", "haha"], `${THARU}/oya_kawada.mp3`],
        [["hehe"], `${IZUMI}/Ponnaya(tbg).mp3`],
        [["oka"], `${IZUMI}/kawa.mp3`],
        [["wow"], `${IZUMI}/kellek%20oni.mp3`],
        [["geo"], `${IZUMI}/wesi(tbg).mp3`],
        [["i love you", "love", "love you", "ohh"], `${ALEXA}/i_love_you.mp3`],
        [["dear", "sir", "ali", "nice", "bye", "by"], `${ALEXA}/pakaya.mp3`],
    ];

    const AUTOVOICE = new Map(GROUPS.flatMap(([words, url]) => words.map((w) => [w, url])));

    function findVoice(text, prefix = ".") {
        let key = String(text || "").trim().toLowerCase();
        if (prefix && key.startsWith(prefix)) key = key.slice(prefix.length);
        key = key.replace(/[\s!.?,]+$/g, "").replace(/\s+/g, " ").trim();
        return AUTOVOICE.get(key) || "";
    }

    const cache = new Map();

    function toOpus(input) {
        return new Promise((resolve) => {
            const base = path.join(os.tmpdir(), `rahul-voice-${Date.now()}-${Math.random().toString(36).slice(2)}`);
            const out = `${base}.ogg`;
            const clean = () => {
                for (const f of [base, out]) {
                    try { fs.unlinkSync(f); } catch {}
                }
            };
            try { fs.writeFileSync(base, input); } catch { return resolve(null); }
            const proc = spawn(
                "ffmpeg",
                ["-y", "-i", base, "-vn", "-ac", "1", "-ar", "48000", "-c:a", "libopus", "-b:a", "48k", out],
                { stdio: "ignore" }
            );
            proc.on("error", () => { clean(); resolve(null); });
            proc.on("close", (code) => {
                let buf = null;
                if (code === 0) {
                    try { buf = fs.readFileSync(out); } catch {}
                }
                clean();
                resolve(buf);
            });
        });
    }

    function looksLikeAudio(buf) {
        if (!Buffer.isBuffer(buf) || buf.length < 512) return false;
        const head = buf.subarray(0, 64).toString("utf8").trim().toLowerCase();
        if (head.startsWith("<!doctype") || head.startsWith("<html") || head.startsWith("{")) return false;
        const isMp3 = buf.subarray(0, 3).toString("ascii") === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
        const isOgg = buf.subarray(0, 4).toString("ascii") === "OggS";
        const isWav = buf.subarray(0, 4).toString("ascii") === "RIFF";
        const isMp4 = buf.subarray(4, 8).toString("ascii") === "ftyp";
        return isMp3 || isOgg || isWav || isMp4 || buf.length >= 4096;
    }

    async function loadVoice(url) {
        const cached = cache.get(url);
        if (cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.item;

        const res = await fetch(url, {
            redirect: "follow",
            headers: { "User-Agent": "Mozilla/5.0", Accept: "*/*" },
            signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const raw = Buffer.from(await res.arrayBuffer());
        if (!looksLikeAudio(raw)) throw new Error("Invalid audio response");

        const opus = await toOpus(raw);
        const item = opus && opus.length >= 256
            ? { audio: opus, mimetype: "audio/ogg; codecs=opus", ptt: true }
            : { audio: raw, mimetype: /\.m4a$/i.test(url) ? "audio/mp4" : "audio/mpeg", ptt: false };

        cache.set(url, { item, at: Date.now() });
        if (cache.size > 100) cache.delete(cache.keys().next().value);
        return item;
    }

    async function sendVoice(sock, jid, quoted, url) {
        try {
            const payload = await loadVoice(url);
            await sock.sendMessage(jid, payload, quoted ? { quoted } : undefined);
            return true;
        } catch (err) {
            cache.delete(url);
            console.log(`[AUTOVOICE] ${url} failed:`, err?.message || err);
            // Last-resort raw buffer retry without opus conversion
            try {
                const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000) });
                if (res.ok) {
                    const raw = Buffer.from(await res.arrayBuffer());
                    if (raw.length >= 512) {
                        await sock.sendMessage(
                            jid,
                            { audio: raw, mimetype: /\.m4a$/i.test(url) ? "audio/mp4" : "audio/mpeg", ptt: false },
                            quoted ? { quoted } : undefined
                        );
                        return true;
                    }
                }
            } catch {}
            return false;
        }
    }

    return { findVoice, sendVoice };
})();

const updater = (() => {
    // ===================== RAHUL AI UPDATE CHECKER =====================
    // Sends a WhatsApp message to the owner when code changes on github.com.
    // "update now" / "update start" -> Koyeb redeploy (requires KOYEB_TOKEN env)
    const CHECK_EVERY_MS = Number(process.env.UPDATE_CHECK_MS || 3 * 60 * 1000);

    let runningSha = String(process.env.KOYEB_GIT_SHA || "").trim();
    let notifiedSha = "";
    let timer = null;

    async function latestCommit(repo) {
        const headers = { "User-Agent": "RAHUL-AI", Accept: "application/vnd.github+json" };
        if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
        const res = await fetch(`https://api.github.com/repos/${repo}/commits/main`, { headers, signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
        const json = await res.json();
        return { sha: String(json.sha || ""), message: String(json.commit?.message || "").split("\n")[0] };
    }

    async function updateStatus(repo) {
        const latest = await latestCommit(repo);
        if (!runningSha) runningSha = latest.sha;
        return { ...latest, running: runningSha, isNew: latest.sha !== runningSha };
    }

    async function redeploy() {
        const token = String(process.env.KOYEB_TOKEN || "").trim();
        const serviceId = String(process.env.KOYEB_SERVICE_ID || "").trim();
        if (!token || !serviceId) {
            return {
                ok: false,
                reason: "KOYEB_TOKEN is not set. If Autodeploy is ON in Koyeb, new code deploys automatically. For \"update now\", create a token in Koyeb -> Account -> API and add KOYEB_TOKEN in Environment variables.",
            };
        }
        const res = await fetch(`https://app.koyeb.com/v1/services/${serviceId}/redeploy`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: "{}",
            signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) return { ok: false, reason: `Koyeb HTTP ${res.status}` };
        return { ok: true };
    }

    function startUpdateWatcher({ repo, isEnabled, notify }) {
        if (timer) return;
        const check = async () => {
            if (!isEnabled()) return;
            try {
                const info = await updateStatus(repo);
                if (info.isNew && info.sha !== notifiedSha && await notify(info)) notifiedSha = info.sha;
            } catch (err) {
                console.log("[UPDATE] Check failed:", err?.message || err);
            }
        };
        timer = setInterval(check, CHECK_EVERY_MS);
        timer.unref?.();
        setTimeout(check, 30000).unref?.();
    }

    return { updateStatus, redeploy, startUpdateWatcher };
})();

// ===================== CONFIG (RAHUL AI) =====================
const CONFIG = {
    BOT_NAME: "RAHUL AI",
    OWNER_NAME: "RAHUL MASTER",
    OWNER_NUMBER: "",
    PREFIX: ".",
    MENU_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    MENU_HEADER_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    STARTUP_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    ALIVE_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    GITHUB_REPO: "rahulbotmaster093/RAHUL-AI",
    GITHUB_REPO_LABEL: "rahulbotmaster093/RAHUL'AI",
    GEMINI_API_KEY: String(process.env.GEMINI_API_KEY || "").trim(),
    GEMINI_MODEL: String(process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
    YTS2_API_URL: "https://api-abztech.apps.mistral.run/search/yts2?search=",
    FB_API_URL: "https://api.sayan-nexuswork.workers.dev/facebook?url=",
    INSTA_API_URL: "https://api.sayan-nexuswork.workers.dev/insta?url=",
    VIDEO_API_URL: "https://api.sayan-nexuswork.workers.dev/video?query=",
    PORT: Number(process.env.PORT || 8000),
    SESSION_ID: String(process.env.SESSION_ID || "").trim(),
    PAIR_API_URL: String(process.env.PAIR_API_URL || "https://rahul-ai-pair.onrender.com/pair").replace(/\/+$/, ""),
    SETTINGS_FILE: path.join(os.tmpdir(), "rahul-ai-settings.json"),
    STARTUP_LOCK_FILE: path.join(os.tmpdir(), "rahul-ai-startup-once.lock"),
    STARTUP_TTL_MS: Number(process.env.STARTUP_TTL_MS || 10 * 60 * 1000),
    AUTH_DIR: path.join(os.tmpdir(), "rahul-ai-auth"),
    EXTRA_SESSIONS_DIR: path.join(os.tmpdir(), "rahul-ai-sessions"),
};

const DEFAULT_SETTINGS = {
    autostatusview: true,
    alwaysonline: false,
    mode: "public",
    autodl: true,
    autoreact: false,
    autovoice: false,
    autoupdate: true,
    menutable: false,
    menuImageMode: "multi",
    noprefix: true,
    prefix: ".",
    botName: CONFIG.BOT_NAME,
    ownerName: CONFIG.OWNER_NAME,
    ownerNumber: CONFIG.OWNER_NUMBER,
    menuImage: CONFIG.MENU_IMAGE,
    aliveImage: CONFIG.ALIVE_IMAGE,
    menuStyle: "default",
    themeId: 1,
    pingStyle: "⚡ {bot} Pong! | {ms}ms",
    chatbot: false,
    autovv: false,
    menuSize: "default",
    buttons: true,
};

const MENU_STYLES = ["default", "big", "small", "image", "text", "compact", "card"];
const AUTO_REACT_EMOJIS = ["😂", "😀", "😅", "😃", "🌹", "🌷", "💮", "🌸", "❤️", "💯", "💥"];

// ===================== 100 DISTINCT THEMES (theme.js style) =====================
const THEME_ADJECTIVES = [
    "Cyber", "Neon", "Royal", "Obsidian", "Crimson", "Emerald", "Solar", "Lunar", "Velvet", "Phantom",
    "Aurora", "Titan", "Frost", "Ember", "Quantum", "Shadow", "Golden", "Cobalt", "Sakura", "Matrix",
];
const THEME_ARCHETYPES = [
    "Frame", "Pulse", "Vault", "Grid", "Monolith", "Wave", "Prism", "Core", "Drift", "Crown",
    "Forge", "Nexus", "Echo", "Orbit", "Spark", "Bastion", "Mirage", "Nova", "Cipher", "Zenith",
    "Horizon", "Vortex", "Relic", "Flux", "Beacon", "Harbor", "PrismX", "Strata", "Aegis", "Solstice",
    "Helios", "Valkyrie", "Kuro", "Shiro", "Astra", "Rift", "Glacier", "Magma", "Cinder", "Lotus",
    "Mirai", "Onyx", "Quartz", "Amber", "Jade", "Indigo", "Coral", "Ivory", "Slate", "Chrome",
];
const THEME_ICONS = ["⚡", "🔥", "💎", "🌌", "🐉", "👑", "🛰️", "🎭", "🪩", "🧿", "⚔️", "🌸", "🧊", "🌋", "✨"];
const THEME_FRAMES = [
    ["╭───❖ ", "│ ", "╰──────────────❖"],
    ["┌──【 ", "┆ ", "└──【 END 】"],
    ["╔═══╡ ", "║ ", "╚══════════════╝"],
    ["◈━━ ", "▸ ", "◈━━━━━━━━━━━━━━◈"],
    ["❖═ ", "• ", "❖══════════════❖"],
    ["┏━━ ", "┃ ", "┗━━━━━━━━━━━━━━┛"],
    ["【 ", "» ", "】══════════════"],
    ["『 ", "◦ ", "』──────────────"],
    ["⟪ ", "✦ ", "⟫══════════════"],
    ["☁️ ", "→ ", "☁️══════════════"],
];
const THEME_BULLETS = ["➤", "✦", "▸", "❖", "⚡", "◈", "•", "★", "➔", "◆"];

const THEMES = Array.from({ length: 100 }, (_, idx) => {
    const id = idx + 1;
    const adj = THEME_ADJECTIVES[idx % THEME_ADJECTIVES.length];
    const arch = THEME_ARCHETYPES[Math.floor(idx / THEME_ADJECTIVES.length) % THEME_ARCHETYPES.length];
    const icon = THEME_ICONS[idx % THEME_ICONS.length];
    const [top, pipe, bottom] = THEME_FRAMES[idx % THEME_FRAMES.length];
    const bullet = THEME_BULLETS[(idx * 3) % THEME_BULLETS.length];
    const layout = ["classic", "minimal", "grid", "inline", "banner"][idx % 5];
    return { id, name: `${adj} ${arch}`, icon, top, pipe, bottom, bullet, layout };
});

function getActiveTheme() {
    const id = Number(settings.themeId) || 1;
    return THEMES.find((t) => t.id === id) || THEMES[0];
}

function loadSettings() {
    try {
        if (fs.existsSync(CONFIG.SETTINGS_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.SETTINGS_FILE, "utf8"));
            return { ...DEFAULT_SETTINGS, ...parsed };
        }
    } catch {}
    return { ...DEFAULT_SETTINGS };
}

function saveSettings(nextSettings) {
    try {
        fs.writeFileSync(CONFIG.SETTINGS_FILE, JSON.stringify(nextSettings, null, 2));
    } catch {}
}

let settings = loadSettings();
// Use new default image URL if an old default URL is saved in settings
const OLD_IMAGE_IDS = ["9bbEXsGeGi", "JrOBWN6WS4", "temp-1797953937430-n9m5f7"];
for (const key of ["menuImage", "aliveImage"]) {
    if (OLD_IMAGE_IDS.some((id) => String(settings[key] || "").includes(id))) settings[key] = DEFAULT_SETTINGS[key];
}
function syncConfigFromSettings() {
    if (settings.prefix) CONFIG.PREFIX = String(settings.prefix);
    if (settings.botName) CONFIG.BOT_NAME = String(settings.botName);
    if (settings.ownerName) CONFIG.OWNER_NAME = String(settings.ownerName);
    if (typeof settings.ownerNumber === "string") CONFIG.OWNER_NUMBER = settings.ownerNumber.trim();
    if (settings.menuImage) CONFIG.MENU_IMAGE = String(settings.menuImage);
    if (settings.aliveImage) CONFIG.ALIVE_IMAGE = String(settings.aliveImage);
    settings.menuStyle = "default";
    settings.themeId = 1;
}
syncConfigFromSettings();

const startTime = Date.now();
const logger = pino({ level: "silent" });
let isConnected = false;
let isStarting = false;
let reconnectAttempts = 0;
let reconnectTimer = null;
let keepAliveTimer = null;
let activeSock = null;
let startupSentGlobal = false;
const viewedStatusIds = new Set();
const CONFLICT_CODE = 440;
let conflictCount = 0;
let openedAt = 0;
let shuttingDown = false;

const extraSockets = new Map();
const autoDlDedupe = new Map();

// ===================== INLINE button.js HELPER =====================
const numberMenus = new Map();
const pollButtons = new Map();

const TOGGLES = [
    ["autostatusview", "👀 StatusView"],
    ["autodl", "📥 AutoDL"],
    ["autoreact", "😍 AutoReact"],
    ["alwaysonline", "🟢 AlwaysOnline"],
    ["autovoice", "🎙️ AutoVoice"],
    ["noprefix", "🔓 NoPrefix"],
    ["chatbot", "🤖 Chatbot"],
    ["autovv", "👁️ AutoVV"],
    ["autoupdate", "🔔 AutoUpdate"],
];

function menuButtons(page = 1) {
    const p = CONFIG.PREFIX;
    const cmd = (c, icon) => ({ id: `${p}${c}`, text: `${icon} ${dp()}${c}` });
    const back = { id: `${p}menu`, text: "🏠 Main Menu" };
    const pages = {
        1: [
            { id: `${p}menu2`, text: "🎵 Media Commands" },
            { id: `${p}settings`, text: "⚙️ Settings" },
            { id: `${p}allcmd`, text: "📜 All Commands List" },
        ],
        2: [
            cmd("play", "🎶"), cmd("ytplay", "▶️"), cmd("song", "🎧"), cmd("music", "🎼"), cmd("video", "🎬"),
            cmd("yts2", "🔎"), cmd("ytmp3", "🎙️"), cmd("ytmp4", "🎞️"), cmd("insta", "📸"), cmd("fb", "📘"),
            cmd("mp3", "🎚️"), cmd("image", "🖼️"), cmd("logo", "✨"), cmd("tourl", "☁️"),
            cmd("pair", "🔐"), cmd("connect", "🔗"), cmd("status", "📸"),
            back,
        ],
    };
    return pages[page];
}

async function sendPollButtons(sock, jid, options, title = "") {
    const list = options.slice(0, 12);
    if (list.length < 2) list.push({ id: `${CONFIG.PREFIX}settings`, text: "⚙️ Settings" });
    const sent = await sock.sendMessage(jid, {
        poll: { name: title || `⚡ ${CONFIG.BOT_NAME} ┃ Tap an option 👇`, values: list.map((o) => o.text), selectableCount: 1 },
    });
    const secret = sent?.message?.messageContextInfo?.messageSecret;
    if (sent?.key?.id && secret) {
        pollButtons.set(sent.key.id, { secret, options: list });
        if (pollButtons.size > 200) pollButtons.delete(pollButtons.keys().next().value);
    }
    return sent;
}

function readPollTap(sock, msg) {
    const update = msg.message?.pollUpdateMessage;
    const pollId = update?.pollCreationMessageKey?.id;
    const poll = pollButtons.get(pollId);
    if (!poll) return "";

    const clean = (list) => [...new Set(list.filter(Boolean).map((j) => jidNormalizedUser(j)))];
    const me = [sock.user?.id, sock.user?.lid];
    const creators = clean(me);
    const voters = clean(msg.key.fromMe
        ? me
        : [msg.key.participant, msg.key.participantAlt, msg.key.remoteJid, msg.key.remoteJidAlt]);

    for (const pollCreatorJid of creators) {
        for (const voterJid of voters) {
            try {
                const vote = decryptPollVote(update.vote, {
                    pollCreatorJid,
                    pollMsgId: pollId,
                    pollEncKey: poll.secret,
                    voterJid,
                });
                const picked = vote.selectedOptions?.[0];
                if (!picked) return "";
                const hash = Buffer.from(picked).toString("hex");
                const hit = poll.options.find((o) => crypto.createHash("sha256").update(o.text).digest("hex") === hash);
                return hit?.id || "";
            } catch {}
        }
    }
    return "";
}

function menuSections() {
    const p = CONFIG.PREFIX;
    const row = (cmd, description) => ({ id: `${p}${cmd}`, title: `${dp()}${cmd}`, description });
    return [
        { title: "MENUS", rows: [
            row("menu", "Main menu"), row("menu2", "Swipe card menu"), row("allcmd", "All commands list"), row("status", "Status reply info"),
            row("alive", "Bot alive status"), row("repo", "GitHub repo"), row("listcmd", "Command list"),
        ] },
        { title: "SETTINGS", rows: [
            row("settings", "Settings panel (ON/OFF toggles)"),
            row("setprefix", "Change prefix"), row("setimg", "Change menu image"),
            row("setaliveimg", "Change alive image"), row("setping", "Change ping style"),
            row("botname", "Change bot name"), row("ownername", "Change owner name"),
            row("setownernumber", "Set owner number"), row("mode public", "Public for everyone"),
            row("mode private", "Owner only"), row("btnmode on", "Buttons enabled"),
            row("btnmode off", "Buttons disabled, number menu"),
        ] },
        { title: "MEDIA & NEW TOOLS", rows: [
            row("play", "Play song"), row("ytplay", "YT play"), row("song", "Song search"), row("music", "Music API"),
            row("video", "Video API"), row("yts2", "YouTube search API"), row("ytmp3", "YouTube to MP3"),
            row("ytmp4", "YouTube to MP4"), row("ymp4", "YT MP4 alias"), row("insta", "Instagram DL"), row("fb", "Facebook DL"),
            row("mp3", "Video to MP3"), row("image", "AI image"), row("logo", "AI logo maker"),
            row("tourl", "Upload media to URL"), row("tts", "Text to speech"), row("calc", "Calculator"),
            row("qr", "QR generator"), row("short", "URL shortener"), row("quote", "Random quote"),
            row("dice", "Roll dice"), row("coin", "Flip coin"), row("fact", "Random fact"),
            row("joke", "Random joke"), row("time", "Current time"), row("base64", "Encode/decode base64"),
            row("hash", "SHA256 hash"), row("uuid", "Generate UUID"), row("reverse", "Reverse text"),
            row("translate", "Translate text"), row("password", "Random password"), row("bmi", "BMI calculator"),
            row("age", "Age calculator"), row("emojimix", "Emoji combo"),
            row("stats", "Bot stats"), row("pair", "Pairing code"), row("creact", "Channel react"),
            row("update", "GitHub update"), row("update now", "Update install"), row("clear", "Chat delete"),
            row("autovoice on", "Voice reply ON"), row("autovoice off", "Voice reply OFF"), row("restart", "Restart bot"),
        ] },
        { title: "SYSTEM & CONNECT", rows: [
            row("ping", "Speed"), row("ping2", "RAM / uptime"), row("ping3", "Neon diagnostics"),
            row("uptime", "Live uptime"), row("sysinfo", "System info"), row("owner", "Owner info"),
            row("jid", "Chat JID"), row("broadcast", "Owner broadcast"), row("connect", "Multi-session"),
        ] },
    ];
}

const buttonJs = {
    buildSettingsButtons(cur = settings) {
        return [
            ...TOGGLES.slice(0, 6).map(([key, label]) => ({
                id: `toggle_${key}`,
                text: `${label}: ${cur[key] ? "ON ✅" : "OFF ❌"}`,
            })),
            {
                id: `${CONFIG.PREFIX}mode ${cur.mode === "public" ? "private" : "public"}`,
                text: `Mode: ${cur.mode.toUpperCase()}`,
            },
            { id: `${CONFIG.PREFIX}menu`, text: "🏠 Menu" },
            { id: `${CONFIG.PREFIX}allcmd`, text: "📜 AllCmd" },
            { id: `${CONFIG.PREFIX}btnmode off`, text: "🔢 Number Menu" },
        ];
    },
    async send(sock, jid, quoted, { text = "", imageUrl = "", footer = "", buttons = [], list = false, title = "", page = 1 }) {
        const heading = title || text;
        if (settings.buttons && (list || buttons.length) && heading.length <= 255) {
            try {
                return await sendPollButtons(sock, jid, list ? menuButtons(page) : buttons, heading);
            } catch (err) {
                console.log("[BUTTONS] Poll send failed:", err?.message || err);
            }
        }
        const foot = footer || `★ ${CONFIG.BOT_NAME} ★ ${CONFIG.OWNER_NAME} ★`;
        const options = list
            ? menuSections().flatMap((sec) => sec.rows.map((r) => ({ id: r.id, text: r.title })))
            : buttons;
        const bodyText = text ? `${text}\n\n_${foot}_` : `_${foot}_`;
        const opts = quoted ? { quoted } : undefined;
        let sent;
        if (imageUrl && settings.menuStyle !== "text") {
            try {
                sent = await sock.sendMessage(jid, { image: { url: imageUrl }, caption: bodyText }, opts);
            } catch (err) {
                console.log("[MEDIA] Image send failed, sending text:", err?.message || err);
            }
        }
        if (!sent) sent = await sock.sendMessage(jid, { text: bodyText }, opts);
        if (sent?.key?.id && options.length) {
            numberMenus.set(sent.key.id, options.map((o) => o.id));
            if (numberMenus.size > 200) numberMenus.delete(numberMenus.keys().next().value);
        }
        return sent;
    },
};

function getStartupKey(ownerJid) {
    const baseUser = String(ownerJid || "").split(":")[0].split("@")[0];
    const sessionTag = CONFIG.SESSION_ID
        ? crypto.createHash("sha256").update(CONFIG.SESSION_ID).digest("hex").slice(0, 12)
        : "nosid";
    return `${baseUser}:${sessionTag}`;
}

function claimStartupMessageSlot(ownerJid) {
    if (!ownerJid || startupSentGlobal) return false;
    const key = getStartupKey(ownerJid);
    startupSentGlobal = true;
    try {
        ensureDir(path.dirname(CONFIG.STARTUP_LOCK_FILE));
        const existing = fs.existsSync(CONFIG.STARTUP_LOCK_FILE)
            ? JSON.parse(fs.readFileSync(CONFIG.STARTUP_LOCK_FILE, "utf8"))
            : {};
        const lastSent = Number(existing?.[key] || 0);
        if (lastSent && Date.now() - lastSent < CONFIG.STARTUP_TTL_MS) return false;
        existing[key] = Date.now();
        fs.writeFileSync(CONFIG.STARTUP_LOCK_FILE, JSON.stringify(existing));
        return true;
    } catch {
        return true;
    }
}

// ===================== LED EDGE LIGHTING BANNER LOGS =====================
const LED_PALETTE = [
    "\x1b[38;5;196m", "\x1b[38;5;208m", "\x1b[38;5;226m", "\x1b[38;5;46m",
    "\x1b[38;5;51m", "\x1b[38;5;21m", "\x1b[38;5;129m", "\x1b[38;5;201m",
];
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

function printLedBanner(frame = 0, statusLabel = null) {
    const c1 = LED_PALETTE[frame % LED_PALETTE.length];
    const c2 = LED_PALETTE[(frame + 2) % LED_PALETTE.length];
    const c3 = LED_PALETTE[(frame + 4) % LED_PALETTE.length];
    const bar = "═".repeat(52);
    const stateText = (statusLabel || (isConnected ? "ONLINE" : "BOOTING")).padEnd(10);
    const lines = [
        `${c1}${BOLD}╔${bar}╗${RESET}`,
        `${c2}${BOLD}║  ${c3}██████╗  █████╗ ██╗  ██╗██╗   ██╗██╗      █████╗ ██╗${c2}  ║${RESET}`,
        `${c2}${BOLD}║  ${c3}██╔══██╗██╔══██╗██║  ██║██║   ██║██║     ██╔══██╗██║${c2}  ║${RESET}`,
        `${c3}${BOLD}║  ${c1}██████╔╝███████║███████║██║   ██║██║     ███████║██║${c3}  ║${RESET}`,
        `${c3}${BOLD}║  ${c1}██╔══██╗██╔══██║██╔══██║██║   ██║██║     ██╔══██║██║${c3}  ║${RESET}`,
        `${c1}${BOLD}║  ${c2}██║  ██║██║  ██║██║  ██║╚██████╔╝███████╗██║  ██║██║${c1}  ║${RESET}`,
        `${c1}${BOLD}║  ${c2}╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝${c1}  ║${RESET}`,
        `${c2}${BOLD}║   OWNER: ${CONFIG.OWNER_NAME.padEnd(16)} STATUS: ${stateText}   ║${RESET}`,
        `${c3}${BOLD}╚${bar}╝${RESET}`,
    ];
    console.log("\n" + lines.join("\n") + "\n");
}

// ===================== KOYEB HEALTH SERVER =====================
function startHealthServer() {
    const server = http.createServer((req, res) => {
        const urlPath = (req.url || "/").split("?")[0];
        if (urlPath === "/" || urlPath === "/health" || urlPath === "/healthz") {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({
                status: "ok",
                healthy: true,
                bot: CONFIG.BOT_NAME,
                owner: CONFIG.OWNER_NAME,
                noprefix: settings.noprefix,
                connected: isConnected,
                extraSessions: extraSockets.size,
                reconnectAttempts,
                uptimeSec: Math.floor((Date.now() - startTime) / 1000),
            }));
            return;
        }
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end("OK");
    });

    server.on("error", (err) => console.log("[HEALTH] Server error:", err?.message || err));
    server.listen(CONFIG.PORT, "0.0.0.0", () => console.log(`[HEALTH] Listening on port ${CONFIG.PORT}`));
}

// ===================== HELPERS =====================
function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
}

function normalizeJid(jid = "") {
    if (!jid) return "";
    if (jid.endsWith("@lid")) return jid;
    try { return jidNormalizedUser(jid); } catch { return jid; }
}

function unwrapMessageNode(m) {
    if (!m) return null;
    let cur = m;
    for (let i = 0; i < 5; i++) {
        const inner =
            cur.ephemeralMessage?.message ||
            cur.viewOnceMessage?.message ||
            cur.viewOnceMessageV2?.message ||
            cur.viewOnceMessageV2Extension?.message ||
            cur.documentWithCaptionMessage?.message;
        if (!inner) break;
        cur = inner;
    }
    return cur;
}

function extractText(msg) {
    const m = unwrapMessageNode(msg?.message);
    if (!m) return "";
    let nativeId = "";
    const nativeJson = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (nativeJson) {
        try { nativeId = JSON.parse(nativeJson)?.id || ""; } catch {}
    }
    return (
        nativeId ||
        m.buttonsResponseMessage?.selectedButtonId ||
        m.templateButtonReplyMessage?.selectedId ||
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        ""
    ).trim();
}

function unwrapQuotedMessage(msg) {
    const ctx = msg?.message?.extendedTextMessage?.contextInfo;
    return unwrapMessageNode(ctx?.quotedMessage || null);
}

async function downloadQuotedOrCurrentBuffer(msg) {
    const q = unwrapQuotedMessage(msg);
    const target = q || unwrapMessageNode(msg?.message);
    if (!target) return null;
    const candidates = [
        ["imageMessage", "image"],
        ["videoMessage", "video"],
        ["audioMessage", "audio"],
        ["documentMessage", "document"],
        ["stickerMessage", "sticker"],
    ];
    for (const [key, mediaType] of candidates) {
        const node = target[key];
        if (node) {
            const stream = await downloadContentFromMessage(node, mediaType);
            const chunks = [];
            for await (const chunk of stream) chunks.push(chunk);
            return { buffer: Buffer.concat(chunks), mimetype: node.mimetype || "application/octet-stream", mediaType, caption: node.caption || "" };
        }
    }
    return null;
}

function isViewOnceMsg(msg) {
    const raw = msg?.message;
    if (!raw) return false;
    if (raw.viewOnceMessage || raw.viewOnceMessageV2 || raw.viewOnceMessageV2Extension) return true;
    const eph = raw.ephemeralMessage?.message;
    return Boolean(eph?.viewOnceMessage || eph?.viewOnceMessageV2 || eph?.viewOnceMessageV2Extension);
}

function formatUptime(ms) {
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}h ${m}m ${s}s`;
}

function runCmd(bin, args, timeoutMs = 45000) {
    return new Promise((resolve) => {
        const proc = spawn(bin, args);
        const out = [];
        let done = false;
        const timer = setTimeout(() => {
            if (!done) { done = true; try { proc.kill("SIGKILL"); } catch {} resolve(null); }
        }, timeoutMs);
        proc.stdout.on("data", (d) => out.push(d));
        proc.stderr.resume();
        proc.on("error", (err) => { console.log(`[CMD] ${bin} failed to start:`, err?.message || err); if (!done) { done = true; clearTimeout(timer); resolve(null); } });
        proc.on("close", (code) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(code === 0 ? Buffer.concat(out) : null);
        });
    });
}

function convertVideoToMp3(inputBuffer) {
    return new Promise((resolve) => {
        const tmpIn = path.join(os.tmpdir(), `rahul-in-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`);
        const tmpOut = path.join(os.tmpdir(), `rahul-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);
        const proc = spawn("ffmpeg", ["-y", "-i", tmpIn, "-vn", "-acodec", "libmp3lame", "-ab", "128k", tmpOut]);
        proc.on("error", () => { try { fs.unlinkSync(tmpIn); } catch {} resolve(null); });
        proc.on("close", (code) => {
            try { fs.unlinkSync(tmpIn); } catch {}
            if (code === 0 && fs.existsSync(tmpOut)) {
                const buf = fs.readFileSync(tmpOut);
                try { fs.unlinkSync(tmpOut); } catch {}
                resolve(buf);
            } else {
                try { fs.unlinkSync(tmpOut); } catch {}
                resolve(null);
            }
        });
    });
}

function transcodeToCleanMp3(inputBuffer) {
    return new Promise((resolve) => {
        const ext = inputBuffer?.subarray(4, 8).toString("ascii") === "ftyp" ? "mp4" : "bin";
        const tmpIn = path.join(os.tmpdir(), `rahul-aud-in-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
        const tmpOut = path.join(os.tmpdir(), `rahul-aud-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);
        const proc = spawn("ffmpeg", ["-y", "-i", tmpIn, "-vn", "-ar", "44100", "-ac", "2", "-acodec", "libmp3lame", "-b:a", "128k", tmpOut]);
        proc.on("error", () => { try { fs.unlinkSync(tmpIn); } catch {} resolve(null); });
        proc.on("close", (code) => {
            try { fs.unlinkSync(tmpIn); } catch {}
            if (code === 0 && fs.existsSync(tmpOut)) {
                const buf = fs.readFileSync(tmpOut);
                try { fs.unlinkSync(tmpOut); } catch {}
                resolve(isValidAudioBuffer(buf, 1024) ? buf : null);
            } else {
                try { fs.unlinkSync(tmpOut); } catch {}
                resolve(null);
            }
        });
    });
}

function isValidAudioBuffer(buf, minBytes = 8192) {
    if (!Buffer.isBuffer(buf) || buf.length < minBytes) return false;
    const headStr = buf.subarray(0, 64).toString("utf8").trim().toLowerCase();
    if (headStr.startsWith("<!doctype") || headStr.startsWith("<html") || headStr.startsWith("{") || headStr.startsWith("[")) return false;
    const isMp3 = buf.subarray(0, 3).toString("ascii") === "ID3" || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
    const isOgg = buf.subarray(0, 4).toString("ascii") === "OggS";
    const isWav = buf.subarray(0, 4).toString("ascii") === "RIFF";
    const isFlac = buf.subarray(0, 4).toString("ascii") === "fLaC";
    const isMp4 = buf.subarray(4, 8).toString("ascii") === "ftyp";
    const isWebm = buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
    return isMp3 || isOgg || isWav || isFlac || isMp4 || isWebm;
}

function isValidMediaBuffer(buf, minBytes = 16384) {
    if (!Buffer.isBuffer(buf) || buf.length < minBytes) return false;
    const headStr = buf.subarray(0, 128).toString("utf8").trim().toLowerCase();
    if (headStr.startsWith("<!doctype") || headStr.startsWith("<html") || headStr.startsWith("{") || headStr.startsWith("[")) return false;
    return isValidAudioBuffer(buf, minBytes) || buf.length >= 65536;
}

async function fetchTtsAudioBuffer(text) {
    const cleanText = String(text || "").trim().slice(0, 200);
    const urls = [
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(cleanText)}&tl=en&client=tw-ob`,
        `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(cleanText)}&tl=hi&client=tw-ob`,
        `https://api.streamelements.com/kappa/v2/speech?voice=Brian&text=${encodeURIComponent(cleanText)}`,
    ];
    for (const u of urls) {
        try {
            const res = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0", Referer: "https://translate.google.com/" } });
            if (!res.ok) continue;
            const ct = (res.headers.get("content-type") || "").toLowerCase();
            if (ct.includes("text/html") || ct.includes("application/json")) continue;
            const raw = Buffer.from(await res.arrayBuffer());
            if (!isValidAudioBuffer(raw, 1024)) continue;
            const cleanMp3 = await transcodeToCleanMp3(raw);
            if (cleanMp3) return cleanMp3;
            if (ct.includes("audio") || raw.subarray(0, 3).toString("ascii") === "ID3" || (raw[0] === 0xff && (raw[1] & 0xe0) === 0xe0)) {
                return raw;
            }
        } catch {}
    }
    return null;
}

async function markStatusViewed(sock, msg) {
    const key = msg?.key;
    if (!key?.id || viewedStatusIds.has(key.id)) return;
    const participant = normalizeJid(key.participant || msg.participant || "");
    const statusKey = {
        remoteJid: "status@broadcast",
        id: key.id,
        fromMe: Boolean(key.fromMe),
        ...(participant ? { participant } : {}),
    };
    try { await sock.readMessages([statusKey]); } catch {}
    if (typeof sock.sendReadReceipt === "function" && participant) {
        try { await sock.sendReadReceipt("status@broadcast", participant, [key.id]); } catch {}
    }
    viewedStatusIds.add(key.id);
    if (viewedStatusIds.size > 5000) viewedStatusIds.delete(viewedStatusIds.values().next().value);
}

// ===================== GEMINI CHATBOT =====================
async function askGeminiChatbot(promptText) {
    if (!CONFIG.GEMINI_API_KEY) {
        return `🤖 *${CONFIG.BOT_NAME} Gemini Chatbot* is ON, please set the \`GEMINI_API_KEY\` environment variable.`;
    }
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CONFIG.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(CONFIG.GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: `You are ${CONFIG.BOT_NAME}, a helpful WhatsApp assistant owned by ${CONFIG.OWNER_NAME}. Reply concisely in Hinglish/English matching the user.` }],
            },
            contents: [{ role: "user", parts: [{ text: promptText }] }],
        }),
    });
    const json = await res.json().catch(() => null);
    return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "🤖 Gemini did not return a reply.";
}

// ===================== CHANNEL REACT HELPER =====================
async function reactToChannelLink(sock, rawLink, emoji = "❤️") {
    const match = String(rawLink || "").match(/whatsapp\.com\/channel\/([A-Za-z0-9]+)(?:\/(\d+))?/i);
    if (!match) return { ok: false, reason: "Invalid WhatsApp channel post link." };
    const [, inviteCode, messageId] = match;
    if (!messageId) return { ok: false, reason: "Channel post message ID missing in link." };
    let newsletterJid = "";
    if (typeof sock.newsletterMetadata === "function") {
        try {
            const meta = await sock.newsletterMetadata("invite", inviteCode);
            newsletterJid = meta?.id || meta?.thread_metadata?.id || "";
        } catch {}
    }
    if (newsletterJid && typeof sock.newsletterReactMessage === "function") {
        try {
            await sock.newsletterReactMessage(newsletterJid, String(messageId), emoji);
            return { ok: true, jid: newsletterJid, messageId, emoji };
        } catch (err) {
            return { ok: false, reason: err?.message || "newsletterReactMessage failed" };
        }
    }
    return { ok: false, reason: "Baileys build does not support channel reaction on this account." };
}

// ===================== SESSION LOADER =====================
async function hydrateSessionIntoDir(sessionId, authDir, force = false) {
    ensureDir(authDir);
    const credsPath = path.join(authDir, "creds.json");
    if (!force && fs.existsSync(credsPath)) return true;

    const sid = String(sessionId || "").trim();
    const prefix = ["RAHUL", "AI"].join("-") + "~";
    const shortPrefix = ["RAHUL", "AI", "S"].join("-") + "~";
    if (!sid || !sid.startsWith(prefix)) return false;

    if (sid.startsWith(shortPrefix)) {
        const token = sid.slice(shortPrefix.length).trim();
        try {
            const r = await fetch(`${CONFIG.PAIR_API_URL}/session/${encodeURIComponent(token)}`);
            if (r.ok) {
                const json = await r.json();
                if (json?.data) {
                    const raw = zlib.inflateRawSync(Buffer.from(json.data, "base64url"));
                    fs.writeFileSync(credsPath, raw);
                    return true;
                }
            }
        } catch (err) {
            console.log("[SESSION] Short session hydrate failed:", err?.message || err);
        }
        return false;
    }

    const payload = sid.slice(prefix.length).trim();
    if (!payload.includes("#")) return false;
    try {
        const megaMod = await import("megajs");
        const File = megaMod.File || megaMod.default?.File;
        if (!File) return false;
        const file = File.fromURL(`https://mega.nz/file/${payload}`);
        await file.loadAttributes();
        const buf = await file.downloadBuffer();
        fs.writeFileSync(credsPath, buf);
        return true;
    } catch (err) {
        console.log("[SESSION] MEGA hydrate skipped/failed:", err?.message || err);
        return false;
    }
}

async function hydrateSessionFromEnv() {
    return hydrateSessionIntoDir(CONFIG.SESSION_ID, CONFIG.AUTH_DIR, false);
}

// ===================== UNLIMITED MULTI-SESSION connect.js =====================
async function startExtraSession(sessionId, sessionHash, notifyJid = null, replyMsg = null) {
    const authDir = path.join(CONFIG.EXTRA_SESSIONS_DIR, sessionHash);
    const hydrated = await hydrateSessionIntoDir(sessionId, authDir, true);
    if (!hydrated) {
        if (notifyJid && activeSock) {
            await activeSock.sendMessage(notifyJid, { text: "❌ Session hydrate failed. Check `RAHUL-AI~...` format." }, replyMsg ? { quoted: replyMsg } : undefined).catch(() => {});
        }
        return false;
    }

    const prev = extraSockets.get(sessionHash);
    if (prev?.reconnectTimer) clearTimeout(prev.reconnectTimer);
    if (prev?.sock) {
        try { prev.sock.ev.removeAllListeners(); } catch {}
        try { prev.sock.ws?.close(); } catch {}
    }

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    let version;
    try { ({ version } = await fetchLatestBaileysVersion()); } catch {}

    const subSock = makeWASocket({
        ...(version ? { version } : {}),
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
        logger,
        printQRInTerminal: false,
        browser: Browsers.ubuntu("Chrome"),
        markOnlineOnConnect: settings.alwaysonline,
        syncFullHistory: false,
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 25000,
    });

    const entry = { sock: subSock, reconnectTimer: null, sessionId };
    extraSockets.set(sessionHash, entry);
    subSock.ev.on("creds.update", saveCreds);

    subSock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
        if (connection === "open") {
            if (notifyJid && activeSock) {
                await buttonJs.send(activeSock, notifyJid, replyMsg, {
                    text: `✅ *${CONFIG.BOT_NAME} EXTRA SESSION CONNECTED*\n🔑 ID: \`${sessionHash}\``,
                    buttons: [{ id: "cmd_ping", text: "🏓 Ping" }, { id: "cmd_settings", text: "⚙️ Settings" }],
                }).catch(() => {});
            }
        }
        if (connection === "close") {
            const code = lastDisconnect?.error?.output?.statusCode ?? lastDisconnect?.error?.statusCode ?? null;
            if (code === DisconnectReason.loggedOut || code === 401) { extraSockets.delete(sessionHash); return; }
            if (shuttingDown) return;
            entry.reconnectTimer = setTimeout(() => { startExtraSession(sessionId, sessionHash).catch(() => {}); }, code === CONFLICT_CODE ? 120000 : 5000);
        }
    });

    attachMessageHandlers(subSock, { isExtra: true });
    return true;
}

async function connectWithSessionId(sock, remoteJid, msg, rawSessionId) {
    const cleanSid = String(rawSessionId || "").trim();
    if (!cleanSid) return buttonJs.send(sock, remoteJid, msg, { text: "❌ Session ID is empty.", buttons: [{ id: "cmd_menu", text: "📋 Menu" }] });
    if (!CONFIG.SESSION_ID) {
        CONFIG.SESSION_ID = cleanSid;
        process.env.SESSION_ID = cleanSid;
        startupSentGlobal = false;
        await hydrateSessionIntoDir(cleanSid, CONFIG.AUTH_DIR, true);
        await sock.sendMessage(remoteJid, { text: `✅ *${CONFIG.BOT_NAME} PRIMARY CONNECTED*` }, { quoted: msg });
        startBot().catch(() => {});
        return;
    }
    if (cleanSid === CONFIG.SESSION_ID) {
        await sock.sendMessage(remoteJid, { text: "✅ This session is already connected." }, { quoted: msg });
        return;
    }
    const sessionHash = crypto.createHash("sha256").update(cleanSid).digest("hex").slice(0, 12);
    await sock.sendMessage(remoteJid, { text: `⚡ *${CONFIG.BOT_NAME} MULTI-CONNECT*\nConnecting session (\`${sessionHash}\`)...` }, { quoted: msg });
    await startExtraSession(cleanSid, sessionHash, remoteJid, msg);
}

// ===================== BOX STYLE =====================
const knownUsers = new Set();
const lastMessages = new Map(); // for clear command

function box(title, lines) {
    const t = getActiveTheme();
    if (settings.menuStyle === "small" || settings.menuStyle === "compact") return `[${t.icon} ${title}] ${lines.join(" · ")}`;
    if (settings.menuStyle === "text") return `*${title}*\n` + lines.map((l) => `- ${l}`).join("\n");
    if (settings.menuStyle === "card") return `┌─ ${t.icon} *${title}* ─┐\n` + lines.map((l) => `│ ${t.bullet} ${l}`).join("\n") + `\n└────────────┘`;
    return t.layout === "inline" ? `${t.top}${title} — ${lines.join(" | ")}` : [`${t.top}*${title}*`, ...lines.map((l) => `${t.pipe}${l}`), `${t.bottom}`].join("\n");
}

function banner() {
    const t = getActiveTheme();
    if (settings.menuStyle === "small") return `${t.icon} *${CONFIG.BOT_NAME}*`;
    if (settings.menuStyle === "big") return `╔════════════════════╗\n  ${t.icon} *${CONFIG.BOT_NAME}*\n╚════════════════════╝`;
    return `${t.icon} *${CONFIG.BOT_NAME}*`;
}

function cmds(list) {
    const t = getActiveTheme();
    return list.map((c) => `${t.bullet} ${dp()}${c}`);
}

async function sendBoxMenu(sock, jid, userName) {
    const mb = (b) => Math.round(b / 1024 / 1024);
    const header = [
        banner(),
        ``,
        `👑 *Owner:* ${CONFIG.OWNER_NAME}`,
        ...(CONFIG.OWNER_NUMBER ? [`📱 *Owner No:* ${CONFIG.OWNER_NUMBER}`] : []),
        `👤 *User:* ${userName}`,
        `💾 *Free RAM:* ${mb(os.freemem())} MB of ${mb(os.totalmem())} MB`,
        `👥 *Users:* ${knownUsers.size}`,
    ].join("\n");
    const groups = [
        ["GENERAL", ["menu", "menu2", "allcmd", "status", "alive", "repo", "listcmd"]],
        ["SETTINGS", ["settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "autovoice", "menutable", "menuimg"]],
        ["SYSTEM", ["ping", "ping2", "ping3", "uptime", "sysinfo", "owner", "jid", "broadcast", "stats", "time"]],
        ["MEDIA & TOOLS", ["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "update", "restart", "clear"]],
        ["CONNECT", ["pair", "connect", "rahulaiconnect="]],
        ["STATUS REPLY", ["send", "sent", "give"]],
    ];
    const caption = [header, ...groups.map(([title, list]) => box(title, list)), `Prefix: ${CONFIG.PREFIX} (${settings.noprefix ? "NoPrefix ON" : "Prefix ON"})`].join("\n\n");
    if (settings.menuStyle === "text") { await sock.sendMessage(jid, { text: caption }); return true; }
    try { await sock.sendMessage(jid, { image: { url: CONFIG.MENU_IMAGE }, caption }); } catch { await sock.sendMessage(jid, { text: caption }); }
    return true;
}

async function sendTableMenu(sock, jid, userName) {
    if (["text", "image", "card", "big", "small"].includes(settings.menuStyle)) return sendBoxMenu(sock, jid, userName);
    const header = `# ${CONFIG.BOT_NAME}`;
    const groups = [
        ["GENERAL", ["menu", "menu2", "allcmd", "status", "alive", "repo", "listcmd", "creact", "update", "restart"]],
        ["SETTINGS", ["settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "noprefix", "chatbot", "menutable", "menuimg", "clear"]],
        ["SYSTEM", ["ping", "ping2", "ping3", "uptime", "sysinfo", "owner", "jid", "broadcast", "stats", "time", "pair", "connect"]],
        ["MEDIA & TOOLS", ["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix"]],
        ["CONNECT", ["pair", "connect", "rahulaiconnect=", "send", "sent", "give", "autovv", "autoupdate", "autodl", "autovoice"]],
        ["STATUS REPLY", ["send", "sent", "give", "autostatusview", "alwaysonline", "autoreact"]],
    ];
    const submessages = [{ messageType: 2, messageText: header }];
    const primitives = [{ text: header, __typename: "GenAIMarkdownTextUXPrimitive" }];
    for (const [title, list] of groups) {
        const rows = [[title, "CMD", "LIST"]];
        for (let i = 0; i < list.length; i += 3) rows.push([list[i], list[i + 1] || "menu", list[i + 2] || "alive"]);
        submessages.push({ messageType: 4, tableMetadata: { title: "", rows: rows.map((items, i) => ({ items, isHeading: i === 0 })) } });
        primitives.push({ rows: rows.map((cells, i) => ({ is_header: i === 0, cells })), __typename: "GenATableUXPrimitive" });
    }
    const data = Buffer.from(JSON.stringify({ response_id: crypto.randomUUID(), sections: primitives.map((primitive) => ({ view_model: { primitive, __typename: "GenAISingleLayoutViewModel" } })) }));
    const content = {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    submessages,
                    unifiedResponse: { data },
                    contextInfo: { isForwarded: true, forwardingScore: 1, forwardOrigin: 4, forwardedAiBotMessageInfo: { botJid: "867051314767696@bot" } },
                },
            },
        },
    };
    try {
        const message = proto.Message.fromObject(content);
        await sock.relayMessage(jid, message, {});
        return true;
    } catch {
        return sendBoxMenu(sock, jid, userName);
    }
}

function buildMenu() {
    return [
        banner(),
        box("BOT INFO", [
            `👑 Owner : ${CONFIG.OWNER_NAME}`,
            ...(CONFIG.OWNER_NUMBER ? [`📱 Owner No : ${CONFIG.OWNER_NUMBER}`] : []),
            `⏱ Uptime : ${formatUptime(Date.now() - startTime)}`,
            `📶 Mode : ${settings.mode.toUpperCase()}`,
            `🔤 Prefix : ${CONFIG.PREFIX} (${settings.noprefix ? "NoPrefix ON" : "Prefix ON"})`,
        ]),
        box("🏠 MAIN", cmds(["menu", "menu2", "allcmd", "alive", "repo", "listcmd", "autovoice on/off", "autoupdate on/off", "menutable on/off", "menuimg default/multi", "clear", "update now", "settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "ping", "ping2", "ping3", "uptime", "sysinfo", "stats", "time", "owner", "jid", "broadcast"])),
        box("🎵 MEDIA & TOOLS", cmds(["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "pair", "update", "restart"])),
        box("🔗 CONNECT", [...cmds(["connect <SID>"]), "➤ rahulaiconnect=<SID>"]),
        box("📸 STATUS REPLY", ["➤ send  ➤ sent  ➤ give"]),
    ].join("\n\n");
}

function buildMenu2() {
    const t = getActiveTheme();
    const guide = (title, items) => box(title, items.map(([c, d]) => `${t.bullet} *${dp()}${c}* — _${d}_`));
    return [
        banner(),
        guide("GENERAL", [
            ["menu / menu2", "Command menus"], ["allcmd", "All commands list"],
            ["alive", "Alive status + image"], ["repo / listcmd", "Repo link & command list"],
            ["autovoice on|off", "Voice reply"], ["menutable on|off", "Table menu"], ["menuimg default|multi", "Card images"],
            ["update now / autoupdate on|off", "Updates"], ["clear / clear all", "Chat delete"], ["settings", "Live ON/OFF toggles"],
            ["setprefix / setimg / setaliveimg / setping", "Customize bot"],
            ["ping / ping2 / ping3 / stats / uptime / sysinfo / time", "Diagnostics"],
            ["creact <link> [emoji]", "Channel react"], ["update / restart", "Repo & restart"],
        ]),
        guide("MEDIA & NEW TOOLS", [
            ["play / ytplay / song / music <q>", "Audio/song download"], ["video <q>", "Video download"],
            ["yts2 <q>", "YouTube search"], ["ytmp3 / ytmp4 / ymp4 <url>", "YT audio/video DL"],
            ["insta / fb <url>", "Insta/FB DL"], ["tourl", "Media -> URL"],
            ["mp3", "Video -> MP3"], ["image / logo", "AI image & logo"],
            ["tts / calc / qr / short / quote / dice / coin / fact / joke", "Extra utilities"],
            ["base64 / hash / uuid / reverse / translate / password / bmi / age / emojimix", "Text & dev tools"],
        ]),
    ].join("\n\n");
}

// Hide "." in menu when NoPrefix is ON
function dp() { return settings.noprefix ? "" : CONFIG.PREFIX; }

// ===================== SWIPE CARD (CAROUSEL) MENU =====================
const MENU2_CARDS = [
    ["MAIN", ["menu", "menu2", "allcmd", "listcmd", "alive", "status", "repo", "owner", "jid", "uptime"]],
    ["DOWNLOAD", ["play", "ytplay", "song", "music", "video", "ytmp3", "ytmp4", "ymp4", "insta", "fb"]],
    ["SEARCH & AI", ["yts2", "image", "logo", "chatbot", "translate", "tr"]],
    ["CONVERT", ["mp3", "tts", "tourl", "upload", "geturl", "uguu", "base64", "hash", "reverse"]],
    ["TOOLS", ["calc", "qr", "short", "uuid", "password", "pass", "bmi", "age", "time"]],
    ["FUN", ["quote", "q", "fact", "joke", "dice", "coin", "emojimix", "creact", "channelreact"]],
    ["SETTINGS", ["settings", "mode", "btnmode", "setprefix", "noprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "menutable on/off", "menuimg default/multi"]],
    ["AUTO", ["autostatusview", "alwaysonline", "autodl", "autoreact", "autovv", "autovoice on/off", "autoupdate on/off"]],
    ["SYSTEM", ["ping", "ping2", "ping3", "sysinfo", "stats", "broadcast", "update", "update now", "update start", "clear", "clear all", "menuneon", "restart"]],
    ["CONNECT", ["pair", "connect", "rahulaiconnect=<SID>", "send", "sent", "give"]],
];

function smallCaps(text) {
    const map = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
    return String(text).replace(/[a-z]/gi, (c) => map[c.toLowerCase().charCodeAt(0) - 97]);
}

function menu2CardText(title, list) {
    return [
        `┌───⬟ ${smallCaps(title)} ${smallCaps("command list")} ⬟───`,
        "",
        ...list.map((c) => `│ ⬡ ${dp()}${smallCaps(c)}`),
        "",
        `│ ${smallCaps("total commands list")} : ${list.length}`,
        "└────────────────⬟",
    ].join("\n");
}

function singleMenuCards() {
    return MENU2_CARDS.map(([title, list]) => [title, title === "MAIN" ? [...list, "menutable", "menulist", "cat"] : list]);
}

// Card images: 5 CDN links + 5 embedded RAHUL AI images
const CDN = "https://sam-cdn.zone.id/files";
const localImage = (n) => `embedded:${n}`;
const CARD_IMAGES = [
    `${CDN}/oTB4uXf5mw.jpg`, localImage(1),
    `${CDN}/ISyLzgyCTB.jpg`, localImage(2),
    `${CDN}/auK2ZZqdOB.jpg`, localImage(3),
    `${CDN}/004V5RZw8w.jpg`, localImage(4),
    `${CDN}/Qs4Mj8PgQf.jpg`, localImage(5),
];
const imageCache = new WeakMap();

async function prepareImage(sock, source) {
    let cache = imageCache.get(sock);
    if (!cache) imageCache.set(sock, cache = new Map());
    const key = String(source);
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.imageMessage;
    const image = key.startsWith("embedded:") ? Buffer.from(embeddedImage(Number(key.slice(9))), "base64") : { url: source };
    const { imageMessage } = await prepareWAMessageMedia({ image }, { upload: sock.waUploadToServer });
    cache.set(key, { imageMessage, at: Date.now() });
    return imageMessage;
}

async function cardImages(sock, count) {
    const single = () => prepareImage(sock, CONFIG.MENU_IMAGE);
    if (settings.menuImageMode === "default") {
        const one = await single();
        return Array(count).fill(one);
    }
    return Promise.all(Array.from({ length: count }, (_, i) =>
        prepareImage(sock, CARD_IMAGES[i % CARD_IMAGES.length]).catch((err) => {
            console.log(`[MENU] Image ${i + 1} failed:`, err?.message || err);
            return single();
        })));
}

async function sendCarousel(sock, jid, title, cards) {
    const images = await cardImages(sock, cards.length);
    const message = proto.Message.fromObject({
        interactiveMessage: {
            body: { text: title },
            carouselMessage: {
                messageVersion: 1,
                cards: cards.map((card, i) => ({
                    header: { hasMediaAttachment: true, imageMessage: images[i] },
                    body: { text: card.text },
                    footer: { text: `${smallCaps("powered by")}\n${smallCaps(CONFIG.OWNER_NAME)}` },
                    nativeFlowMessage: { buttons: card.buttons || [] },
                })),
            },
        },
    });
    await sock.relayMessage(jid, message, { additionalNodes: NATIVE_FLOW_NODES });
}

async function sendCarouselMenu(sock, jid) {
    try {
        // All categories in 10 cards so the menu is a single message
        await sendCarousel(sock, jid, smallCaps(CONFIG.BOT_NAME), singleMenuCards().map(([title, list]) => ({ text: menu2CardText(title, list) })));
    } catch (err) {
        console.log("[MENU] Carousel failed:", err?.message || err);
        const caption = singleMenuCards().map(([title, list]) => menu2CardText(title, list)).join("\n\n");
        await sock.sendMessage(jid, { text: caption });
    }
}

function quickButton(label, command) {
    const id = command.startsWith("toggle_") ? command : `${CONFIG.PREFIX}${command}`;
    return { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: label, id }) };
}

// ===================== SETTINGS: SWIPE CARD STYLE =====================
async function sendSettingsCards(sock, jid, changed) {
    const mark = (v) => (v ? "🟢 ON" : "🔴 OFF");
    const label = (key) => TOGGLES.find(([k]) => k === key)[1];
    const group = (title, keys) => ({
        text: [`┌───⬟ ${smallCaps(title)} ⬟───`, "", ...keys.map((k) => `│ ${label(k)} : ${mark(settings[k])}`), "", "└────────────────⬟"].join("\n"),
        buttons: keys.map((k) => quickButton(`${label(k)} ${settings[k] ? "OFF" : "ON"}`, `toggle_${k}`)),
    });
    const nextMode = settings.mode === "public" ? "private" : "public";
    const nextImg = settings.menuImageMode === "default" ? "multi" : "default";
    await sendCarousel(sock, jid, `${changed ? `✅ ${changed}\n\n` : ""}⚙️ ${CONFIG.BOT_NAME} Settings — swipe ➡️`, [
        group("status", ["autostatusview", "alwaysonline", "autoreact"]),
        group("media", ["autodl", "autovv", "autovoice"]),
        group("chat", ["noprefix", "chatbot", "autoupdate"]),
        {
            text: [`┌───⬟ ${smallCaps("mode and menu")} ⬟───`, "", `│ 📶 Mode : ${settings.mode.toUpperCase()}`, `│ 📊 MenuTable : ${mark(settings.menutable)}`, `│ 🖼️ MenuImg : ${settings.menuImageMode.toUpperCase()}`, "", "└────────────────⬟"].join("\n"),
            buttons: [
                quickButton(`📶 Mode ${nextMode}`, `mode ${nextMode}`),
                quickButton(`📊 Table ${settings.menutable ? "OFF" : "ON"}`, `menutable ${settings.menutable ? "off" : "on"}`),
                quickButton(`🖼️ Img ${nextImg}`, `menuimg ${nextImg}`),
            ],
        },
    ]);
}

// ===================== LISTCMD =====================
function buildListCmd() {
    const icons = ["🏠", "📥", "🔎", "🔄", "🛠️", "🎉", "⚙️", "🤖", "📡", "🔗"];
    let n = 0;
    const blocks = singleMenuCards().map(([title, list], i) => [
        `*╭─〔 ${icons[i]} ${boldSans(title)} 〕*`,
        ...list.map((c) => `*│* \`${String(++n).padStart(2, "0")}\` ${dp()}${c}`),
        "*╰───────────◆*",
    ].join("\n"));
    return [`📜 *${CONFIG.BOT_NAME} COMMAND LIST*`, ...blocks, `_Total: ${n} commands_`].join("\n\n");
}

// ===================== MENU2: CATEGORY LIST STYLE =====================
const NATIVE_FLOW_NODES = [{
    tag: "biz",
    attrs: {},
    content: [{ tag: "interactive", attrs: { type: "native_flow", v: "1" }, content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }] }],
}];

function allCategories() {
    const icons = ["🏠", "📥", "🔎", "🔄", "🛠️", "🎉", "⚙️", "🤖", "📡", "🔗"];
    return singleMenuCards().map(([title, list], i) => ({ title, emoji: icons[i], list }));
}

function boldSans(value) {
    return String(value).replace(/[A-Z0-9]/g, (c) => String.fromCodePoint(c >= "A" ? 0x1d5d4 + c.charCodeAt(0) - 65 : 0x1d7ec + Number(c)));
}

async function sendMenu2List(sock, jid, userName) {
    const cats = allCategories();
    const total = cats.reduce((n, c) => n + c.list.length, 0);
    const caption = [
        `╔═══❰ ⚡ ${boldSans(CONFIG.BOT_NAME.toUpperCase())} ⚡ ❱═══╗`,
        `┃ 👤 User   : ${userName}`,
        `┃ 👑 Owner  : ${CONFIG.OWNER_NAME}`,
        `┃ ⏱ Uptime : ${formatUptime(Date.now() - startTime)}`,
        `┃ 📶 Mode   : ${settings.mode.toUpperCase()}`,
        `┃ 📦 Total  : ${total}`,
        `╚════════════════════╝`,
        "",
        ...cats.map((c, i) => `${c.emoji} ${boldSans(String(i + 1).padStart(2, "0"))} │ ${c.title} (${c.list.length})`),
        "",
        `👉 Click Buttons Below`,
    ].join("\n");
    try {
        const { imageMessage } = await prepareWAMessageMedia({ image: { url: CONFIG.MENU_IMAGE } }, { upload: sock.waUploadToServer });
        const rows = cats.map((c, i) => ({ id: `${CONFIG.PREFIX}cat ${i + 1}`, title: `${c.emoji} ${c.title}`, description: `${c.list.length} commands` }));
        const quick = (label, id) => ({ name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: label, id: `${CONFIG.PREFIX}${id}` }) });
        const message = proto.Message.fromObject({
            interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage },
                body: { text: caption },
                footer: { text: `${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)}` },
                nativeFlowMessage: {
                    buttons: [
                        { name: "single_select", buttonParamsJson: JSON.stringify({ title: "📂 Category", sections: [{ title: "COMMAND CATEGORIES", rows }] }) },
                        quick("🏓 Ping", "ping"),
                        quick("⚙️ Settings", "settings"),
                    ],
                },
            },
        });
        await sock.relayMessage(jid, message, { additionalNodes: NATIVE_FLOW_NODES });
    } catch (err) {
        console.log("[MENU2] List menu failed:", err?.message || err);
        try { await sock.sendMessage(jid, { image: { url: CONFIG.MENU_IMAGE }, caption }); }
        catch { await sock.sendMessage(jid, { text: caption }); }
    }
}

// ===================== MENU2: DASHBOARD STYLE =====================
async function sendMenu2Dash(sock, jid, userName) {
    const cats = allCategories();
    const total = cats.reduce((n, c) => n + c.list.length, 0);
    const caption = [
        `╭━━━━━━━━━━━━━━━━━╮`,
        `     ⚡ *${boldSans(CONFIG.BOT_NAME.toUpperCase())}* ⚡`,
        `╰━━━━━━━━━━━━━━━━━╯`,
        "",
        `👋 Hello *${userName}*`,
        "```",
        `OWNER  : ${CONFIG.OWNER_NAME}`,
        `UPTIME : ${formatUptime(Date.now() - startTime)}`,
        `MODE   : ${settings.mode.toUpperCase()}`,
        `CMDS   : ${total}`,
        "```",
        ...cats.flatMap((c) => [
            `${c.emoji} *${boldSans(c.title)}*`,
            `> ${c.list.map((name) => `${dp()}${name}`).join("  •  ")}`,
            "",
        ]),
        `✦ ${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)} ✦`,
    ].join("\n");
    try {
        const imageMessage = await prepareImage(sock, settings.menuImageMode === "default" ? CONFIG.MENU_IMAGE : CARD_IMAGES[0]);
        const rows = cats.map((c, i) => ({ id: `${CONFIG.PREFIX}cat ${i + 1}`, title: `${c.emoji} ${c.title}`, description: `${c.list.length} commands` }));
        const message = proto.Message.fromObject({
            interactiveMessage: {
                header: { hasMediaAttachment: true, imageMessage },
                body: { text: caption },
                footer: { text: `${smallCaps("tap below")} 👇` },
                nativeFlowMessage: {
                    buttons: [
                        { name: "single_select", buttonParamsJson: JSON.stringify({ title: "📂 Category", sections: [{ title: "COMMAND CATEGORIES", rows }] }) },
                        quickButton("⚙️ Settings", "settings"),
                        quickButton("📜 List", "listcmd"),
                        { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: "💻 Repo", url: `https://github.com/${CONFIG.GITHUB_REPO}` }) },
                    ],
                },
            },
        });
        await sock.relayMessage(jid, message, { additionalNodes: NATIVE_FLOW_NODES });
    } catch (err) {
        console.log("[MENU2] Dashboard failed:", err?.message || err);
        try { await sock.sendMessage(jid, { image: { url: CONFIG.MENU_IMAGE }, caption }); }
        catch { await sock.sendMessage(jid, { text: caption }); }
    }
}

// ===================== MENUNEON: NEON TREE STYLE =====================
async function sendMenu2Neon(sock, jid, userName) {
    const cats = allCategories();
    const total = cats.reduce((n, c) => n + c.list.length, 0);
    const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }));
    const greet = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
    const sections = cats.map((c) => [
        `⟣ ${c.emoji} *${boldSans(c.title)}* ⟢`,
        ...c.list.map((name, i) => `${i === c.list.length - 1 ? "╰" : "├"}┈➤ _${dp()}${smallCaps(name)}_`),
    ].join("\n"));
    const caption = [
        `▰▱▰▱▰▱▰▱▰▱▰▱▰▱`,
        `   💠 *${boldSans(CONFIG.BOT_NAME.toUpperCase())}* 💠`,
        `▰▱▰▱▰▱▰▱▰▱▰▱▰▱`,
        `${greet}, *${userName}*`,
        "",
        `> 👑 ${CONFIG.OWNER_NAME}`,
        `> ⏱ ${formatUptime(Date.now() - startTime)}`,
        `> 📶 ${settings.mode.toUpperCase()}  •  📦 ${total} cmds`,
        "",
        sections.join("\n\n"),
        "",
        `✦ ${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)} ✦`,
    ].join("\n");
    try { await sock.sendMessage(jid, { image: { url: CONFIG.MENU_IMAGE }, caption }); }
    catch { await sock.sendMessage(jid, { text: caption }); }
}

function menuTitle(page) {
    const name = { 1: "🏠 Main Menu", 2: "🎵 Media Commands" }[page];
    return `⚡ ${CONFIG.BOT_NAME} ⚡\n${name}\n📶 ${settings.mode.toUpperCase()} · ⏱ ${formatUptime(Date.now() - startTime)}\n👇 Click here`;
}

async function sendSettings(sock, jid, quoted, changed = "") {
    if (settings.buttons) {
        try { return await sendSettingsCards(sock, jid, changed); }
        catch (err) { console.log("[SETTINGS] Cards failed:", err?.message || err); }
    }
    await buttonJs.send(sock, jid, quoted, {
        title: `${changed ? `✅ ${changed}\n\n` : ""}⚙️ ${CONFIG.BOT_NAME} Settings\n👇 Click ON/OFF now`,
        text: (changed ? `✅ ${changed}\n\n` : "") + buildSettingsText(),
        buttons: buttonJs.buildSettingsButtons(settings),
    });
}

function buildSettingsText() {
    const flag = (v) => (v ? "🟢 ON" : "🔴 OFF");
    return [
        banner(),
        box("STATUS", [
            `🤖 Bot : *${CONFIG.BOT_NAME}*`, `👑 Owner : *${CONFIG.OWNER_NAME}*`,
            `📶 Mode : *${settings.mode.toUpperCase()}*`, `🔤 Prefix : *${CONFIG.PREFIX}*`,
        ]),
        box("TOGGLES", TOGGLES.map(([key, label]) => `${label} : *${flag(settings[key])}*`)),
    ].join("\n\n");
}

// ===================== AUTODL & SOCIAL API HELPERS =====================
function extractFirstUrl(text = "") {
    const m = text.match(/https?:\/\/[^\s]+/i);
    return m ? m[0].replace(/[)>\].,]+$/, "") : null;
}

function findStreamUrlDeep(node, keys, depth = 0) {
    if (!node || depth > 7) return "";
    if (typeof node === "string") {
        if (!/^https?:\/\//i.test(node)) return "";
        if (/youtube\.com\/watch|youtu\.be\//i.test(node)) return "";
        if (/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(node)) return "";
        return node;
    }
    if (Array.isArray(node)) {
        for (const item of node) { const found = findStreamUrlDeep(item, keys, depth + 1); if (found) return found; }
        return "";
    }
    if (typeof node === "object") {
        for (const k of keys) {
            const val = node[k];
            if (typeof val === "string" && /^https?:\/\//i.test(val) && !/youtube\.com\/watch|youtu\.be\//i.test(val) && !/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(val)) return val;
        }
        for (const v of Object.values(node)) { const found = findStreamUrlDeep(v, keys, depth + 1); if (found) return found; }
    }
    return "";
}

async function fetchFromWorkerEndpoint(endpointPrefix, targetValue, mode = "auto") {
    const ep = `${endpointPrefix}${encodeURIComponent(targetValue)}`;
    const res = await fetch(ep, { headers: { Accept: "application/json, */*", "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("video/") || ct.includes("audio/")) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (isValidMediaBuffer(buf, 4096)) return { buffer: buf, isAudio: ct.includes("audio/") || mode === "audio" };
        return null;
    }
    const json = await res.json().catch(() => null);
    if (!json) return null;
    const mediaUrl = findStreamUrlDeep(json, [
        "audio_url", "audioUrl", "mp3", "video_url", "videoUrl", "hd", "sd", "download_url", "media_url", "url", "link", "stream",
    ]);
    if (!mediaUrl) return null;
    const dl = await fetch(mediaUrl, { headers: { "User-Agent": "Mozilla/5.0", Referer: targetValue } });
    if (!dl.ok) return null;
    const buf = Buffer.from(await dl.arrayBuffer());
    if (!isValidMediaBuffer(buf, 4096)) return null;
    const isAudio = mode === "audio" || /\.(mp3|m4a|ogg|opus|wav)(\?|$)/i.test(mediaUrl);
    return { buffer: buf, url: mediaUrl, isAudio, title: json.title || json.data?.title || "" };
}

async function fetchMediaFromUrl(url, mode = "auto") {
    const isFb = /(fb\.watch|facebook\.com)/i.test(url);
    const isIg = /instagram\.com/i.test(url);

    if (isFb) {
        const fbRes = await fetchFromWorkerEndpoint(CONFIG.FB_API_URL, url, mode).catch(() => null);
        if (fbRes?.buffer) return fbRes;
    }
    if (isIg) {
        const igRes = await fetchFromWorkerEndpoint(CONFIG.INSTA_API_URL, url, mode).catch(() => null);
        if (igRes?.buffer) return igRes;
    }

    const customApis = [process.env.AUTODL_API, process.env.YT_DL_API, process.env.AUDIO_DL_API].filter(Boolean);
    for (const api of customApis) {
        try {
            const ep = api.includes("{url}") ? api.replace("{url}", encodeURIComponent(url)) : api;
            const res = api.includes("{url}")
                ? await fetch(ep, { headers: { Accept: "application/json, */*" } })
                : await fetch(ep, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify({ url, videoQuality: "720", downloadMode: mode === "audio" ? "audio" : "auto" }),
                });
            if (!res.ok) continue;
            const json = await res.json().catch(() => null);
            const mediaUrl = findStreamUrlDeep(json, ["audio_url", "video_url", "download_url", "url", "link"]);
            if (!mediaUrl) continue;
            const dl = await fetch(mediaUrl, { headers: { "User-Agent": "Mozilla/5.0", Referer: url } });
            if (!dl.ok) continue;
            const buf = Buffer.from(await dl.arrayBuffer());
            if (isValidMediaBuffer(buf)) return { buffer: buf, url: mediaUrl, isAudio: mode === "audio" };
        } catch {}
    }

    const cobaltEndpoints = [
        "https://api.cobalt.tools/api/json",
        "https://api.cobalt.tools/",
    ];
    for (const ep of cobaltEndpoints) {
        for (const body of [
            { url, videoQuality: "720", downloadMode: mode === "audio" ? "audio" : "auto", audioFormat: "mp3" },
            { url, vQuality: "720", isAudioOnly: mode === "audio" },
        ]) {
            try {
                const res = await fetch(ep, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify(body),
                });
                if (!res.ok) continue;
                const data = await res.json().catch(() => null);
                const mediaUrl = data?.url || data?.picker?.[0]?.url;
                if (!mediaUrl) continue;
                const dl = await fetch(mediaUrl, { headers: { "User-Agent": "Mozilla/5.0", Referer: url } });
                if (!dl.ok) continue;
                const buf = Buffer.from(await dl.arrayBuffer());
                if (isValidMediaBuffer(buf)) return { buffer: buf, url: mediaUrl, isAudio: mode === "audio" };
            } catch {}
        }
    }

    const tmpBase = path.join(os.tmpdir(), `rahul-yt-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`);
    if (mode === "audio") {
        const tmpMp3 = `${tmpBase}.mp3`;
        const ok = await runCmd("yt-dlp", ["--no-playlist", "-x", "--audio-format", "mp3", "-o", `${tmpBase}.%(ext)s`, url], 120000);
        if (ok && fs.existsSync(tmpMp3)) {
            const buf = fs.readFileSync(tmpMp3);
            try { fs.unlinkSync(tmpMp3); } catch {}
            if (isValidAudioBuffer(buf, 1024)) return { buffer: buf, isAudio: true };
        }
    } else {
        const tmpMp4 = `${tmpBase}.mp4`;
        const ok = await runCmd("yt-dlp", ["--no-playlist", "-f", "best[ext=mp4]/best", "-o", tmpMp4, url], 120000);
        if (ok && fs.existsSync(tmpMp4)) {
            const buf = fs.readFileSync(tmpMp4);
            try { fs.unlinkSync(tmpMp4); } catch {}
            if (isValidMediaBuffer(buf)) return { buffer: buf, isAudio: false };
        }
    }

    if (/youtube\.com|youtu\.be/i.test(url)) {
        const video = await fetchFromWorkerEndpoint(CONFIG.VIDEO_API_URL, url, "video").catch(() => null);
        if (video?.buffer) {
            if (mode !== "audio") return { buffer: video.buffer, isAudio: false };
            const mp3 = await transcodeToCleanMp3(video.buffer);
            if (mp3) return { buffer: mp3, isAudio: true };
        }
    }
    return null;
}

async function runAutoDl(sock, remoteJid, msg, url, notifyOnFail = false) {
    const key = `${remoteJid}:${url}`;
    const prev = autoDlDedupe.get(key) || 0;
    if (Date.now() - prev < 12000) return;
    autoDlDedupe.set(key, Date.now());

    const media = await fetchMediaFromUrl(url, "auto");
    if (!media?.buffer) {
        if (notifyOnFail) {
            await sock.sendMessage(remoteJid, { text: "⚠️ AutoDL: Could not fetch media (try a public link if private/login-protected)." }, { quoted: msg }).catch(() => {});
        }
        return;
    }

    if (media.isAudio) {
        const clean = (await transcodeToCleanMp3(media.buffer)) || media.buffer;
        await sock.sendMessage(remoteJid, { audio: clean, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
        return;
    }

    await sock.sendMessage(remoteJid, { video: media.buffer, mimetype: "video/mp4", caption: `📥 *${CONFIG.BOT_NAME}* AutoDL` }, { quoted: msg });
    const mp3Buf = await convertVideoToMp3(media.buffer);
    if (mp3Buf && isValidAudioBuffer(mp3Buf, 1024)) {
        await sock.sendMessage(remoteJid, { audio: mp3Buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
    }
}

function extractYts2Items(payload) {
    if (!payload) return [];
    const root = Array.isArray(payload)
        ? payload
        : payload.results || payload.videos || payload.items || payload.data?.results || payload.data?.videos || payload.data || payload.result || [];
    if (Array.isArray(root)) return root;
    if (typeof root === "object") {
        for (const key of ["videos", "results", "items", "data"]) {
            if (Array.isArray(root[key])) return root[key];
        }
    }
    return [];
}

async function fetchYts2Results(query) {
    const url = `${CONFIG.YTS2_API_URL}${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { Accept: "application/json, */*" } });
    if (!res.ok) throw new Error(`yts2 HTTP ${res.status}`);
    return extractYts2Items(await res.json());
}

async function downloadValidatedAudio(url, isVideoKind = false) {
    if (!url) return null;
    try {
        const dl = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Accept: "*/*" } });
        if (!dl.ok) return null;
        const ct = (dl.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("text/html") || ct.includes("application/json")) return null;
        const buf = Buffer.from(await dl.arrayBuffer());
        if (!isValidAudioBuffer(buf)) return null;
        const cleanMp3 = await transcodeToCleanMp3(buf);
        if (cleanMp3) return { buffer: cleanMp3, mimetype: "audio/mpeg" };
        if (!isVideoKind && (ct.includes("audio") || buf.subarray(0, 3).toString("ascii") === "ID3")) return { buffer: buf, mimetype: "audio/mpeg" };
    } catch {}
    return null;
}

async function tryFallbackAudioByWatchUrl(watchUrl) {
    if (!watchUrl) return null;
    const media = await fetchMediaFromUrl(watchUrl, "audio");
    if (media?.buffer) {
        const clean = media.isAudio ? media.buffer : await transcodeToCleanMp3(media.buffer);
        if (clean) return { buffer: clean, mimetype: "audio/mpeg" };
    }
    return null;
}

async function handleYts2Search(sock, remoteJid, msg, query) {
    const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });
    try {
        const items = await fetchYts2Results(query);
        if (!items.length) return reply(`❌ No yts2 results for: *${query}*`);
        const lines = items.slice(0, 6).map((it, idx) => {
            const title = it.title || it.name || "Untitled";
            const dur = it.timestamp || it.duration || it.durationText || "";
            const views = it.views || it.viewCount || "";
            const link = it.url || it.link || (it.videoId ? `https://youtu.be/${it.videoId}` : "");
            return [`${idx + 1}. *${title}*`, dur || views ? `   ⏱ ${dur || "-"} · 👁 ${views || "-"}` : "", link ? `   🔗 ${link}` : ""].filter(Boolean).join("\n");
        });
        await reply(`🔎 *${CONFIG.BOT_NAME} YTS2 SEARCH*\nQuery: *${query}*\n\n${lines.join("\n\n")}`);
    } catch (err) {
        await reply(`❌ YTS2 API error: ${err?.message || "error"}`);
    }
}

async function handlePlayCommand(sock, remoteJid, msg, query) {
    const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });
    await sock.sendMessage(remoteJid, { react: { text: "🎧", key: msg.key } }).catch(() => {});
    const p = CONFIG.PREFIX;

    let finalUrl = query;
    let title = "YouTube Video";
    let thumbUrl = null;

    if (!/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(query)) {
        try {
            const items = await fetchYts2Results(query);
            if (!items.length) return reply("No results found on YouTube.");
            const video = items[0];
            finalUrl = video.url || video.link || (video.videoId ? `https://youtu.be/${video.videoId}` : query);
            title = video.title || video.name || "YouTube Video";
            thumbUrl = video.thumbnails?.find((t) => t.width === 320)?.url || video.thumbnails?.[0]?.url || video.thumbnail || null;
        } catch (err) {
            return reply(`❌ Play search error: ${err?.message || "error"}`);
        }
    } else {
        const videoId = query.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1];
        if (videoId) {
            try {
                const items = await fetchYts2Results(videoId);
                const video = items.find((item) => item.videoId === videoId) || items[0];
                if (video) {
                    title = video.title || video.name || title;
                    thumbUrl = video.thumbnails?.find((t) => t.width === 320)?.url || video.thumbnails?.[0]?.url || video.thumbnail || null;
                }
            } catch {}
        }
    }

    let jpegThumbnail = null;
    try {
        if (thumbUrl) {
            const res = await fetch(thumbUrl);
            if (res.ok) jpegThumbnail = Buffer.from(await res.arrayBuffer());
        }
    } catch {}

    await sock.sendMessage(remoteJid, { react: { text: "🎵", key: msg.key } }).catch(() => {});

    try {
        await sock.relayMessage(
            remoteJid,
            {
                buttonsMessage: {
                    text: `🎬 *${title}*\n\nChoose a format to download:`,
                    contentText: `🎬 *${title}*\n\nChoose a format to download:`,
                    footerText: `「 ${CONFIG.BOT_NAME} 」`,
                    locationMessage: {
                        name: title,
                        address: "YouTube Download",
                        ...(jpegThumbnail ? { jpegThumbnail } : {}),
                    },
                    buttons: [
                        { buttonId: `${p}ytmp3 ${finalUrl}`, buttonText: { displayText: "MP3" }, type: 1 },
                        { buttonId: `${p}ymp4 ${finalUrl}`, buttonText: { displayText: "MP4" }, type: 1 },
                    ],
                    headerType: 6,
                },
            },
            {
                additionalNodes: [
                    {
                        tag: "biz",
                        attrs: {},
                        content: [{ tag: "interactive", attrs: { type: "native_flow", v: "1" }, content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }] }],
                    },
                ],
            }
        );
    } catch {
        await buttonJs.send(sock, remoteJid, msg, {
            imageUrl: thumbUrl || CONFIG.MENU_IMAGE,
            title: `🎬 ${title}`,
            text: `🎬 *${title}*\n🔗 ${finalUrl}\n\nFor MP3: \`${dp()}ytmp3 ${finalUrl}\`\nFor MP4: \`${dp()}ymp4 ${finalUrl}\``,
            buttons: [
                { id: `${p}ytmp3 ${finalUrl}`, text: "🎙️ MP3" },
                { id: `${p}ymp4 ${finalUrl}`, text: "🎞️ MP4" },
            ],
        });
    }
}

async function handleNexusMedia(sock, remoteJid, msg, kind, query) {
    const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

    if (kind === "video") {
        const workerVideo = await fetchFromWorkerEndpoint(CONFIG.VIDEO_API_URL, query, "video").catch(() => null);
        if (workerVideo?.buffer && isValidMediaBuffer(workerVideo.buffer, 4096)) {
            await sock.sendMessage(remoteJid, { video: workerVideo.buffer, mimetype: "video/mp4", caption: `🎬 *${workerVideo.title || query}*\n⚡ ${CONFIG.BOT_NAME}` }, { quoted: msg });
            return;
        }
    }

    let items = [];
    try { items = await fetchYts2Results(query); } catch (err) { return reply(`❌ *${kind.toUpperCase()}* API error: ${err?.message || "error"}`); }
    const first = items[0] || null;
    if (!first) return reply(`❌ *${kind.toUpperCase()}* API could not fetch: *${query}*`);
    const label = first.title || first.name || query;
    const watchUrl = first.url || first.link || (first.videoId ? `https://youtu.be/${first.videoId}` : "");

    if (kind === "video") {
        const videoUrl = findStreamUrlDeep(first, ["video_url", "videoUrl", "download_url", "url", "stream"]);
        const videoMedia = videoUrl ? { buffer: Buffer.from(await (await fetch(videoUrl)).arrayBuffer()) } : await fetchMediaFromUrl(watchUrl, "video");
        if (videoMedia?.buffer && isValidMediaBuffer(videoMedia.buffer)) {
            await sock.sendMessage(remoteJid, { video: videoMedia.buffer, mimetype: "video/mp4", caption: `🎬 *${label}*\n⚡ ${CONFIG.BOT_NAME}` }, { quoted: msg });
            return;
        }
    } else {
        const audioUrl = findStreamUrlDeep(first, ["audio_url", "audioUrl", "download_url", "stream", "mp3"]);
        const audio = (await downloadValidatedAudio(audioUrl, false)) || (await tryFallbackAudioByWatchUrl(watchUrl));
        if (audio?.buffer) {
            await sock.sendMessage(remoteJid, { audio: audio.buffer, mimetype: audio.mimetype, ptt: false }, { quoted: msg });
            return;
        }
    }

    const thumb = first.thumbnail || first.thumb || first.image || "";
    const meta = [
        kind === "video" ? `🎬 *${label}*` : `🎧 *${label}*`,
        `⚠️ Direct playable audio stream not available (server/API fallback).`,
        first.timestamp || first.duration ? `⏱ ${first.timestamp || first.duration}` : "",
        watchUrl ? `🔗 ${watchUrl}` : "",
        `⚡ ${CONFIG.BOT_NAME}`,
    ].filter(Boolean).join("\n");
    if (thumb) { try { await sock.sendMessage(remoteJid, { image: { url: thumb }, caption: meta }, { quoted: msg }); return; } catch {} }
    await reply(meta);
}

// ===================== RECONNECT & KEEPALIVE =====================
function scheduleReconnect(reasonCode) {
    if (reconnectTimer || shuttingDown) return;
    reconnectAttempts += 1;
    let delayMs = Math.min(2000 * Math.pow(1.5, Math.min(reconnectAttempts - 1, 5)), 15000);
    if (reasonCode === CONFLICT_CODE) {
        conflictCount += 1;
        delayMs = Math.min(30000 * conflictCount, 300000);
        console.log(`[${CONFIG.BOT_NAME}] 440: This SESSION_ID is already active elsewhere.`);
    }
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        startBot().catch(() => scheduleReconnect("retry"));
    }, delayMs);
}

function startKeepAlive() {
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    keepAliveTimer = setInterval(() => {
        if (isConnected && activeSock && settings.alwaysonline) activeSock.sendPresenceUpdate("available").catch(() => {});
    }, 45000);
}

const KNOWN_COMMANDS = new Set([
    "connect", "menu", "menu2", "btnmode", "status",
    "mp3", "settings", "allcmd", "ping", "ping2", "ping3", "setping", "mode",
    "setprefix", "noprefix", "setimg", "setaliveimg", "botname", "ownername", "setownernumber",
    "autostatusview", "alwaysonline", "autodl", "autoreact",
    "chatbot", "autovv", "alive", "creact",
    "repo", "listcmd", "autovoice", "autoupdate", "clear", "menuimg", "menuneon", "channelreact",
    "update", "restart", "uptime", "sysinfo", "owner", "jid", "broadcast",
    "play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb",
    "image", "logo", "pair", "tourl", "upload", "geturl", "uguu",
    "tts", "calc", "qr", "short", "quote", "q", "stats",
    "dice", "coin", "fact", "joke", "time", "base64", "hash", "uuid", "reverse",
    "translate", "tr", "password", "pass", "bmi", "age", "emojimix",
    "menutable", "cat", "menulist",
]);

// ===================== SHARED MESSAGE HANDLERS =====================
function attachMessageHandlers(sock, { isExtra = false } = {}) {
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (!Array.isArray(messages) || messages.length === 0) return;

        for (let msg of messages) {
            if (!msg?.message) continue;
            const remoteJid = msg.key.remoteJid || "";
            if (remoteJid === "status@broadcast") {
                if (settings.autostatusview) await markStatusViewed(sock, msg);
                continue;
            }
            if (remoteJid) lastMessages.set(remoteJid, { key: msg.key, messageTimestamp: msg.messageTimestamp });
            if (type !== "notify") continue;
            const originalMsg = msg;

            const tapNode = unwrapMessageNode(msg.message);
            const isButtonReply = Boolean(tapNode?.buttonsResponseMessage || tapNode?.templateButtonReplyMessage || tapNode?.interactiveResponseMessage);
            const isTap = Boolean(msg.message.pollUpdateMessage);
            if (isTap) {
                const id = readPollTap(sock, msg);
                if (!id) continue;
                if (settings.mode === "private" && !msg.key.fromMe && !isExtra) continue;
                if (/^(toggle_|\.menu|\.settings|\.mode )/.test(id)) {
                    const pollId = msg.message.pollUpdateMessage.pollCreationMessageKey.id;
                    pollButtons.delete(pollId);
                    await sock.sendMessage(remoteJid, { delete: { remoteJid, id: pollId, fromMe: true } }).catch(() => {});
                }
                msg = { key: msg.key, pushName: msg.pushName, message: { conversation: id } };
            }

            const senderJid = normalizeJid(msg.key.fromMe ? sock.user?.id : (msg.key.participant || remoteJid));
            let rawBody = extractText(msg);
            let fromMenu = isTap || isButtonReply;
            const quotedId = msg.message?.extendedTextMessage?.contextInfo?.stanzaId;
            if (/^\d{1,2}$/.test(rawBody) && numberMenus.has(quotedId)) {
                const chosen = numberMenus.get(quotedId)[Number(rawBody) - 1];
                if (chosen) { rawBody = chosen; fromMenu = true; }
            }
            if (!msg.key.fromMe) knownUsers.add(senderJid);

            if (settings.autovv && !msg.key.fromMe && isViewOnceMsg(msg)) {
                try {
                    const vvMedia = await downloadQuotedOrCurrentBuffer(msg);
                    const targetJid = normalizeJid(sock.user?.id || remoteJid);
                    if (vvMedia?.buffer && targetJid) {
                        const caption = `👁️ *${CONFIG.BOT_NAME} AutoVV*\nFrom: ${senderJid}\n${vvMedia.caption || ""}`.trim();
                        if (vvMedia.mediaType === "image") await sock.sendMessage(targetJid, { image: vvMedia.buffer, caption }).catch(() => {});
                        else if (vvMedia.mediaType === "video") await sock.sendMessage(targetJid, { video: vvMedia.buffer, caption }).catch(() => {});
                    }
                } catch {}
            }

            const toggleMap = {
                toggle_autostatusview: "autostatusview", toggle_autodl: "autodl", toggle_autoreact: "autoreact",
                toggle_alwaysonline: "alwaysonline", toggle_autovoice: "autovoice", toggle_noprefix: "noprefix",
                toggle_chatbot: "chatbot", toggle_autovv: "autovv", toggle_autoupdate: "autoupdate",
            };
            if (toggleMap[rawBody]) {
                if (settings.mode === "private" && !msg.key.fromMe && !isExtra) continue;
                const key = toggleMap[rawBody];
                settings[key] = !settings[key];
                saveSettings(settings);
                if (key === "alwaysonline") await sock.sendPresenceUpdate(settings.alwaysonline ? "available" : "unavailable").catch(() => {});
                const label = TOGGLES.find(([k]) => k === key)?.[1] || key;
                await sendSettings(sock, remoteJid, msg, `${label}: ${settings[key] ? "ON ✅" : "OFF ❌"}`);
                continue;
            }

            const buttonMap = {
                cmd_menu: `${CONFIG.PREFIX}menu`, cmd_menu2: `${CONFIG.PREFIX}menu2`, cmd_ping: `${CONFIG.PREFIX}ping`,
                cmd_ping2: `${CONFIG.PREFIX}ping2`, cmd_settings: `${CONFIG.PREFIX}settings`,
            };
            const body = buttonMap[rawBody] || rawBody;

            if (settings.alwaysonline) sock.sendPresenceUpdate("available").catch(() => {});
            if (settings.autoreact && !msg.key.fromMe && !isTap) {
                const pick = AUTO_REACT_EMOJIS[Math.floor(Math.random() * AUTO_REACT_EMOJIS.length)];
                sock.sendMessage(remoteJid, { react: { text: pick, key: msg.key } }).catch(() => {});
            }

            const directConnectMatch = body.match(/^rahulaiconnect\s*=\s*(.+)$/i);
            if (directConnectMatch) {
                const botJid = normalizeJid(sock.user?.id || "");
                const isOwner = msg.key.fromMe || senderJid === botJid;
                if (settings.mode === "private" && !isOwner) continue;
                await connectWithSessionId(sock, remoteJid, msg, directConnectMatch[1]);
                continue;
            }

            const quotedStatus = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const isReplyToStatus = Boolean(quotedStatus) && (msg.message?.extendedTextMessage?.contextInfo?.remoteJid === "status@broadcast" || Boolean(quotedStatus.videoMessage || quotedStatus.imageMessage));
            if (isReplyToStatus && /^(send|sent|give)$/i.test(body.trim())) {
                try {
                    if (quotedStatus.videoMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.videoMessage, "video");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const videoBuf = Buffer.concat(chunks);
                        await sock.sendMessage(remoteJid, { video: videoBuf }, { quoted: msg });
                        const mp3Buf = await convertVideoToMp3(videoBuf);
                        if (mp3Buf) await sock.sendMessage(remoteJid, { audio: mp3Buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    } else if (quotedStatus.imageMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.imageMessage, "image");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        await sock.sendMessage(remoteJid, { image: Buffer.concat(chunks) }, { quoted: msg });
                    }
                } catch {}
                continue;
            }

            const hasPrefix = body.startsWith(CONFIG.PREFIX);
            const candidateText = hasPrefix ? body.slice(CONFIG.PREFIX.length).trim() : body.trim();
            const [cmdRaw, ...args] = candidateText.split(/\s+/);
            let cmd = (cmdRaw || "").toLowerCase();
            if (cmd === "menu" && args[0] === "2") cmd += args[0];

            // AutoVoice: send voice note when message matches a trigger word (with or without prefix)
            if (settings.autovoice && !fromMenu && !msg.key.fromMe && (settings.mode !== "private" || isExtra)) {
                const voiceUrl = autovoice.findVoice(body, CONFIG.PREFIX);
                if (voiceUrl) {
                    const sent = await autovoice.sendVoice(sock, remoteJid, originalMsg, voiceUrl);
                    if (sent && !KNOWN_COMMANDS.has(cmd)) continue;
                }
            }

            // NoPrefix ON: only without prefix. OFF: only with prefix. Button/menu taps always work.
            if (!fromMenu && !buttonMap[rawBody]) {
                if (settings.noprefix && hasPrefix) continue;
                if (!settings.noprefix && !hasPrefix) continue;
            }

            if (settings.autodl && !hasPrefix && !KNOWN_COMMANDS.has(cmd)) {
                const url = extractFirstUrl(body);
                if (url && /(instagram\.com|fb\.watch|facebook\.com|youtu\.be|youtube\.com|tiktok\.com|twitter\.com|x\.com)/i.test(url)) {
                    await runAutoDl(sock, remoteJid, msg, url, false).catch(() => {});
                    continue;
                }
            }

            const botJid = normalizeJid(sock.user?.id || "");
            const senderDigits = senderJid.split("@")[0].split(":")[0].replace(/\D/g, "");
            const ownerDigits = String(CONFIG.OWNER_NUMBER || "").replace(/\D/g, "");
            const isOwner = msg.key.fromMe || senderJid === botJid || isExtra || (ownerDigits && senderDigits === ownerDigits);

            if (!KNOWN_COMMANDS.has(cmd) && settings.chatbot && !msg.key.fromMe && body.trim()) {
                if (settings.mode === "private" && !isOwner) continue;
                try {
                    const aiReply = await askGeminiChatbot(body.trim());
                    await sock.sendMessage(remoteJid, { text: aiReply }, { quoted: msg }).catch(() => {});
                } catch {}
                continue;
            }

            if (!KNOWN_COMMANDS.has(cmd)) continue;
            if (settings.mode === "private" && !isOwner) return;

            const query = args.join(" ").trim();
            const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

            switch (cmd) {
                case "connect": {
                    if (!query) return reply(`Usage: ${dp()}connect <SESSION_ID> (or rahulaiconnect=<SESSION_ID>)`);
                    await connectWithSessionId(sock, remoteJid, msg, query);
                    break;
                }
                case "alive": {
                    const caption = [
                        `💚 *${CONFIG.BOT_NAME} IS ALIVE*`,
                        `👑 Owner: *${CONFIG.OWNER_NAME}*`,
                        `⏱ Uptime: *${formatUptime(Date.now() - startTime)}*`,
                        `🔓 NoPrefix: *${settings.noprefix ? "ON" : "OFF"}*`,
                        `🤖 Gemini Chatbot: *${settings.chatbot ? "ON" : "OFF"}*`,
                        `👁️ AutoVV: *${settings.autovv ? "ON" : "OFF"}*`,
                        `📶 Mode: *${settings.mode.toUpperCase()}*`,
                    ].join("\n");
                    try { await sock.sendMessage(remoteJid, { image: { url: CONFIG.ALIVE_IMAGE }, caption }, { quoted: msg }); } catch { await reply(caption); }
                    break;
                }
                case "setaliveimg": {
                    const directUrl = extractFirstUrl(query);
                    if (directUrl) { settings.aliveImage = directUrl; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Alive image updated:\n${directUrl}`); break; }
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (!media?.buffer) return reply(`Usage: setaliveimg <url> (or reply to an image)`);
                    const res = await fetch("https://sam-cdn.zone.id/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.buffer });
                    const data = await res.json().catch(() => ({}));
                    const uploadUrl = typeof data.upload === "string" ? data.upload : data.upload?.url;
                    if (!res.ok || !data?.success || !uploadUrl) return reply("❌ Alive image upload failed.");
                    settings.aliveImage = uploadUrl; saveSettings(settings); syncConfigFromSettings();
                    await reply(`✅ Alive image uploaded & updated:\n${uploadUrl}`);
                    break;
                }
                case "ping3": {
                    const t0 = Date.now();
                    await sock.sendMessage(remoteJid, { react: { text: "🚀", key: msg.key } }).catch(() => {});
                    const ms = Date.now() - t0;
                    await reply(`╭───🚀 *${CONFIG.BOT_NAME} PING3*\n│ ⚡ Speed   : *${ms}ms*\n│ ⏱ Uptime  : *${formatUptime(Date.now() - startTime)}*\n│ 💾 RSS RAM : *${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB*\n╰───────────────`);
                    break;
                }
                case "setping": {
                    if (!query) return reply(`Usage: setping ⚡ {bot} | {ms}ms | {uptime}`);
                    settings.pingStyle = query; saveSettings(settings);
                    await reply(`✅ Ping style saved:\n\`${query}\``);
                    break;
                }
                case "chatbot":
                case "autovv": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${cmd} on | off`);
                    settings[cmd] = stateArg === "on"; saveSettings(settings);
                    await reply(`✅ *${cmd}* is now *${stateArg.toUpperCase()}*`);
                    break;
                }
                case "creact":
                case "channelreact": {
                    const link = args[0] || ""; const emoji = args[1] || "❤️";
                    if (!link) return reply(`Usage: creact <whatsapp_channel_post_link> [emoji]`);
                    const res = await reactToChannelLink(sock, link, emoji);
                    await reply(res.ok ? `✅ Channel post react sent (${res.emoji}).` : `⚠️ Channel react info: ${res.reason}`);
                    break;
                }
                case "update": {
                    const action = (args[0] || "").toLowerCase();
                    try {
                        if (action === "now" || action === "start") {
                            if (!(msg.key.fromMe || isOwner && !isExtra)) return reply("❌ Owner only command.");
                            await reply("🔄 Starting update...");
                            const res = await updater.redeploy();
                            await reply(res.ok ? "✅ Koyeb redeploy started. Bot will be on the latest code in 2-5 min." : `⚠️ ${res.reason}`);
                            break;
                        }
                        await reply(`🔄 Checking GitHub repo *${CONFIG.GITHUB_REPO_LABEL}*...`);
                        const info = await updater.updateStatus(CONFIG.GITHUB_REPO);
                        await reply(`${info.isNew ? "🆕 *New update available!*" : "✅ Bot is on the latest code."}\nLatest: \`${info.sha.slice(0, 7)}\`\n📝 ${info.message || "No message"}${info.isNew ? `\n\nSend: *${dp()}update now* or *${dp()}update start*` : ""}`);
                    } catch (err) { await reply(`❌ Update failed: ${err?.message || "error"}`); }
                    break;
                }
                case "repo": {
                    await reply(`💻 *${CONFIG.BOT_NAME} REPO*\nhttps://github.com/${CONFIG.GITHUB_REPO}\n\n⭐ Star and 🍴 Fork`);
                    break;
                }
                case "listcmd": { await reply(buildListCmd()); break; }
                case "clear": {
                    if (!(msg.key.fromMe || isOwner && !isExtra)) return reply("❌ Owner only command.");
                    const what = query.toLowerCase();
                    const wipe = (jid, last) => sock.chatModify({ delete: true, lastMessages: [last] }, jid);
                    try {
                        if (!what) {
                            await wipe(remoteJid, { key: originalMsg.key, messageTimestamp: originalMsg.messageTimestamp });
                            lastMessages.delete(remoteJid);
                        } else if (what === "all") {
                            await reply(`⚠️ *${lastMessages.size}* chats will be deleted (seen since bot started). Cannot be undone.\nSend: *${dp()}clear all yes*`);
                        } else if (what === "all yes") {
                            let done = 0;
                            for (const [jid, last] of [...lastMessages]) {
                                if (jid.endsWith("@broadcast")) continue;
                                try { await wipe(jid, last); lastMessages.delete(jid); done += 1; } catch {}
                            }
                            console.log(`[CLEAR] ${done} chats deleted`);
                        }
                    } catch (err) {
                        await reply(`❌ Could not delete chat: ${err?.message || "error"}`);
                    }
                    break;
                }
                case "restart": { await reply(`♻️ Restarting *${CONFIG.BOT_NAME}*...`); shutdown(); break; }
                case "uptime": { await reply(`⏱ *${CONFIG.BOT_NAME} Uptime:* ${formatUptime(Date.now() - startTime)}`); break; }
                case "sysinfo": {
                    const mb = (b) => (b / 1024 / 1024).toFixed(1);
                    await reply(`🖥️ *${CONFIG.BOT_NAME} SYSINFO*\n• Platform: ${os.platform()} (${os.arch()})\n• CPUs: ${os.cpus().length}\n• RAM: ${mb(os.totalmem() - os.freemem())} / ${mb(os.totalmem())} MB\n• Node: ${process.version}`);
                    break;
                }
                case "stats": {
                    const mb = (b) => (b / 1024 / 1024).toFixed(1);
                    await reply(`📊 *${CONFIG.BOT_NAME} STATS*\n• Users: ${knownUsers.size}\n• Extra Sessions: ${extraSockets.size}\n• RSS: ${mb(process.memoryUsage().rss)} MB\n• Uptime: ${formatUptime(Date.now() - startTime)}`);
                    break;
                }
                case "time": {
                    await reply(`🕒 *Time:* ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`);
                    break;
                }
                case "owner": { await reply(`👑 *Owner:* ${CONFIG.OWNER_NAME}\n📱 *Number:* ${CONFIG.OWNER_NUMBER || "Not set"}\n🤖 *Bot:* ${CONFIG.BOT_NAME}`); break; }
                case "jid": { await reply(`🆔 *Chat JID:* \`${remoteJid}\`\n👤 *Sender:* \`${senderJid}\``); break; }
                case "broadcast": {
                    if (!isOwner) return reply("❌ Owner only command.");
                    if (!query) return reply(`Usage: broadcast <message>`);
                    let sentCount = 0;
                    for (const jid of knownUsers) {
                        if (!jid || jid.endsWith("@broadcast")) continue;
                        try { await sock.sendMessage(jid, { text: `📢 *${CONFIG.BOT_NAME} BROADCAST*\n\n${query}` }); sentCount += 1; } catch {}
                    }
                    await reply(`✅ Broadcast sent to *${sentCount}* users.`);
                    break;
                }
                case "setprefix": {
                    const nextPrefix = (args[0] || "").trim();
                    if (!nextPrefix || nextPrefix.length > 5) return reply(`Usage: setprefix <new_prefix>`);
                    CONFIG.PREFIX = nextPrefix; settings.prefix = nextPrefix; saveSettings(settings);
                    await reply(`✅ Prefix updated to *${nextPrefix}*`);
                    break;
                }
                case "noprefix": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: noprefix on | off`);
                    settings.noprefix = stateArg === "on"; saveSettings(settings);
                    await reply(`✅ No-prefix mode is now *${stateArg.toUpperCase()}*`);
                    break;
                }
                case "setimg": {
                    const directUrl = extractFirstUrl(query);
                    if (directUrl) { settings.menuImage = directUrl; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Menu image updated:\n${directUrl}`); break; }
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (!media?.buffer) return reply(`Usage: setimg <image_url> (or reply to an image)`);
                    const res = await fetch("https://sam-cdn.zone.id/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.buffer });
                    const data = await res.json().catch(() => ({}));
                    const uploadUrl = typeof data.upload === "string" ? data.upload : data.upload?.url;
                    if (!res.ok || !data?.success || !uploadUrl) return reply("❌ setimg failed.");
                    settings.menuImage = uploadUrl; saveSettings(settings); syncConfigFromSettings();
                    await reply(`✅ Menu image uploaded & updated:\n${uploadUrl}`);
                    break;
                }
                case "botname": { if (!query) return reply(`Usage: botname <name>`); settings.botName = query; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Bot name updated to *${CONFIG.BOT_NAME}*`); break; }
                case "ownername": { if (!query) return reply(`Usage: ownername <name>`); settings.ownerName = query; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Owner name updated to *${CONFIG.OWNER_NAME}*`); break; }
                case "setownernumber": { const digits = query.replace(/\D/g, ""); if (!digits || digits.length < 7) return reply(`Usage: setownernumber 919356730236`); settings.ownerNumber = digits; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Owner number updated to *${CONFIG.OWNER_NUMBER}*`); break; }
                case "tourl":
                case "upload":
                case "geturl":
                case "uguu": {
                    try {
                        const media = await downloadQuotedOrCurrentBuffer(msg);
                        if (!media?.buffer) { await reply(`❌ Reply to an image, video, or audio with tourl`); break; }
                        const res = await fetch("https://sam-cdn.zone.id/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.buffer });
                        const data = await res.json().catch(() => ({}));
                        const uploadUrl = typeof data.upload === "string" ? data.upload : data.upload?.url;
                        if (!res.ok || !data?.success || !uploadUrl) throw new Error(data?.error || "Upload failed");
                        await reply(`✅ *URL:* ${uploadUrl}`);
                    } catch (err) { await reply(`❌ Upload failed: ${err?.message || "error"}`); }
                    break;
                }
                case "menu": {
                    if (settings.menutable) await sendTableMenu(sock, remoteJid, msg.pushName || senderJid.split("@")[0]);
                    else await sendCarouselMenu(sock, remoteJid);
                    break;
                }
                case "menu2": { await sendMenu2Dash(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menuneon": { await sendMenu2Neon(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menulist": { await sendMenu2List(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menuimg": {
                    let mode = (args[0] || "").toLowerCase();
                    if (mode === "defalut") mode = "default";
                    if (!["default", "multi"].includes(mode)) return reply(`Usage: ${dp()}menuimg default | multi`);
                    settings.menuImageMode = mode; saveSettings(settings);
                    await reply(mode === "default" ? "✅ Single image on all cards (changeable via setimg)" : "✅ Different image on each card");
                    break;
                }
                case "menutable": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (["on", "off"].includes(stateArg)) {
                        settings.menutable = stateArg === "on"; saveSettings(settings);
                        await reply(`✅ MenuTable *${stateArg.toUpperCase()}* — *${dp()}menu* will now show in ${settings.menutable ? "table style" : "swipe card style"}.`);
                        break;
                    }
                    if (settings.buttons && await sendTableMenu(sock, remoteJid, msg.pushName || senderJid.split("@")[0])) break;
                    await buttonJs.send(sock, remoteJid, msg, { imageUrl: CONFIG.MENU_IMAGE, list: true, page: 1, title: menuTitle(1), text: buildMenu(), buttons: [{ id: "cmd_menu2", text: "📖 Menu V2" }, { id: "cmd_settings", text: "⚙️ Settings" }, { id: "cmd_ping", text: "🏓 Ping" }] });
                    break;
                }
                case "cat": {
                    const cats = allCategories();
                    const c = cats[Number(args[0]) - 1];
                    if (!c) return reply(`Usage: ${dp()}cat 1-${cats.length}`);
                    await reply(menu2CardText(c.title, c.list));
                    break;
                }
                case "btnmode": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: btnmode on | off`);
                    settings.buttons = stateArg === "on"; saveSettings(settings);
                    if (settings.buttons) await sendPollButtons(sock, remoteJid, menuButtons(), `✅ Buttons ON\n\n${menuTitle(1)}`);
                    else await reply(`✅ Buttons *OFF*`);
                    break;
                }
                case "status": { await reply("📸 Reply to a status with *send*, *sent*, or *give*."); break; }
                case "mp3": {
                    const quotedVideo = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage || msg.message?.videoMessage;
                    if (!quotedVideo) return reply(`Reply to a video with mp3`);
                    const stream = await downloadContentFromMessage(quotedVideo, "video");
                    const chunks = []; for await (const chunk of stream) chunks.push(chunk);
                    const mp3Buf = await convertVideoToMp3(Buffer.concat(chunks));
                    if (!mp3Buf) return reply("❌ MP3 conversion failed.");
                    await sock.sendMessage(remoteJid, { audio: mp3Buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    break;
                }
                case "settings": { await sendSettings(sock, remoteJid, msg); break; }
                case "allcmd": { await reply(buildMenu()); break; }
                case "ping": {
                    const t0 = Date.now();
                    await sock.sendMessage(remoteJid, { react: { text: "🏓", key: msg.key } }).catch(() => {});
                    const ms = Date.now() - t0;
                    await reply(String(settings.pingStyle || "⚡ {bot} Pong! | {ms}ms").replace(/\{bot\}/gi, CONFIG.BOT_NAME).replace(/\{ms\}/gi, String(ms)).replace(/\{uptime\}/gi, formatUptime(Date.now() - startTime)));
                    break;
                }
                case "ping2": {
                    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
                    await reply(`🛰️ *${CONFIG.BOT_NAME} DIAGNOSTICS*\n• Uptime: ${formatUptime(Date.now() - startTime)}\n• RAM: ${mem} MB\n• Mode: ${settings.mode.toUpperCase()}\n• NoPrefix: ${settings.noprefix ? "ON" : "OFF"}`);
                    break;
                }
                case "mode": {
                    const nextMode = (args[0] || "").toLowerCase();
                    if (!["public", "private"].includes(nextMode)) return reply(`Usage: mode public | private`);
                    settings.mode = nextMode; saveSettings(settings);
                    await reply(`✅ Mode set to *${nextMode.toUpperCase()}*`);
                    break;
                }
                case "autostatusview":
                case "alwaysonline":
                case "autodl":
                case "autoreact":
                case "autovoice":
                case "autoupdate": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${cmd} on | off`);
                    settings[cmd] = stateArg === "on"; saveSettings(settings);
                    if (cmd === "alwaysonline") await sock.sendPresenceUpdate(settings.alwaysonline ? "available" : "unavailable").catch(() => {});
                    await reply(`✅ *${cmd}* is now *${stateArg.toUpperCase()}*`);
                    break;
                }
                case "yts2": { if (!query) return reply(`Usage: yts2 <query>`); await reply(`🔎 Searching *${query}*...`); await handleYts2Search(sock, remoteJid, msg, query); break; }
                case "play":
                case "ytplay": { if (!query) return reply(`Usage: ${dp()}play <youtube link or search query>`); await handlePlayCommand(sock, remoteJid, msg, query); break; }
                case "song": { if (!query) return reply(`Usage: ${cmd} <song name>`); await reply(`🎶 Searching *${query}*...`); await handleNexusMedia(sock, remoteJid, msg, "music", query); break; }
                case "music": { if (!query) return reply(`Usage: music <song name>`); await reply(`🎼 Fetching music for *${query}*...`); await handleNexusMedia(sock, remoteJid, msg, "music", query); break; }
                case "video": { if (!query) return reply(`Usage: video <query>`); await reply(`🎬 Fetching video for *${query}*...`); await handleNexusMedia(sock, remoteJid, msg, "video", query); break; }
                case "ytmp3": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: ytmp3 <youtube_url>`);
                    await reply(`🎙️ Downloading MP3...`);
                    const audio = await tryFallbackAudioByWatchUrl(url);
                    if (!audio?.buffer) return reply("❌ MP3 download failed.");
                    await sock.sendMessage(remoteJid, { audio: audio.buffer, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    break;
                }
                case "ytmp4":
                case "ymp4": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: ${cmd} <url>`);
                    await reply(`📥 Downloading ${cmd.toUpperCase()}...`);
                    await runAutoDl(sock, remoteJid, msg, url, true);
                    break;
                }
                case "insta": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: insta <url>`);
                    await reply(`📥 Downloading INSTA...`);
                    const igMedia = await fetchFromWorkerEndpoint(CONFIG.INSTA_API_URL, url, "auto");
                    if (igMedia?.buffer) {
                        await sock.sendMessage(remoteJid, { video: igMedia.buffer, mimetype: "video/mp4", caption: `📸 *${CONFIG.BOT_NAME}* INSTA` }, { quoted: msg });
                    } else {
                        await runAutoDl(sock, remoteJid, msg, url, true);
                    }
                    break;
                }
                case "fb": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: fb <url>`);
                    await reply(`📥 Downloading FB...`);
                    const fbMedia = await fetchFromWorkerEndpoint(CONFIG.FB_API_URL, url, "auto");
                    if (fbMedia?.buffer) {
                        await sock.sendMessage(remoteJid, { video: fbMedia.buffer, mimetype: "video/mp4", caption: `📘 *${CONFIG.BOT_NAME}* FB` }, { quoted: msg });
                    } else {
                        await runAutoDl(sock, remoteJid, msg, url, true);
                    }
                    break;
                }
                case "image": {
                    if (!query) return reply(`Usage: image <prompt>`);
                    const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(query)}?nologo=true`;
                    try { await sock.sendMessage(remoteJid, { image: { url: imgUrl }, caption: `🖼️ *${CONFIG.BOT_NAME}* — ${query}` }, { quoted: msg }); } catch { await reply("❌ Image generation failed."); }
                    break;
                }
                case "logo": {
                    if (!query) return reply(`Usage: logo <text>`);
                    const logoUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(`modern vector esport gaming logo emblem for "${query}", neon glowing edges, dark background, ultra sharp`)}?nologo=true`;
                    try { await sock.sendMessage(remoteJid, { image: { url: logoUrl }, caption: `✨ *${CONFIG.BOT_NAME} LOGO* — *${query}*` }, { quoted: msg }); } catch { await reply("❌ Logo generation failed."); }
                    break;
                }
                case "pair": {
                    const digits = (query || "").replace(/\D/g, "");
                    if (!digits) return reply(`Usage: pair 919356730236`);
                    try {
                        const r = await fetch(`${CONFIG.PAIR_API_URL}?number=${encodeURIComponent(digits)}`);
                        const data = await r.json();
                        await reply(r.ok && data?.code ? `🔐 *PAIR CODE:* *${data.code}*` : `❌ ${data?.error || "Failed"}`);
                    } catch (err) { await reply(`❌ Pair API error: ${err?.message || "error"}`); }
                    break;
                }
                case "tts": {
                    if (!query) return reply(`Usage: tts <text>`);
                    const buf = await fetchTtsAudioBuffer(query);
                    if (!buf) return reply("❌ TTS audio generation failed.");
                    await sock.sendMessage(remoteJid, { audio: buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    break;
                }
                case "calc": {
                    if (!query) return reply(`Usage: calc 2+2*5`);
                    const cleanExpr = query.replace(/[^0-9+\-*/().%\s]/g, "");
                    if (!cleanExpr.trim()) return reply("❌ Invalid expression.");
                    try {
                        const val = Function(`"use strict"; return (${cleanExpr});`)();
                        await reply(`🧮 *${cleanExpr}* = *${val}*`);
                    } catch { await reply("❌ Math error."); }
                    break;
                }
                case "qr": {
                    if (!query) return reply(`Usage: qr <text or url>`);
                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(query)}`;
                    try { await sock.sendMessage(remoteJid, { image: { url: qrUrl }, caption: `🔳 *QR:* ${query}` }, { quoted: msg }); } catch { await reply("❌ QR failed."); }
                    break;
                }
                case "short": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: short <url>`);
                    try {
                        const r = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`);
                        const shortUrl = (await r.text()).trim();
                        await reply(shortUrl.startsWith("http") ? `🔗 *Short URL:* ${shortUrl}` : "❌ Shorten failed.");
                    } catch { await reply("❌ Shortener error."); }
                    break;
                }
                case "quote":
                case "q": {
                    const quotes = [
                        "Consistency beats motivation every single day.",
                        "Build in silence, let your results make the noise.",
                        "Small progress each day adds up to big results.",
                    ];
                    await reply(`💬 *${quotes[Math.floor(Math.random() * quotes.length)]}*`);
                    break;
                }
                case "dice": { await reply(`🎲 Rolled: *${Math.floor(Math.random() * 6) + 1}*`); break; }
                case "coin": { await reply(`🪙 Flipped: *${Math.random() < 0.5 ? "Heads" : "Tails"}*`); break; }
                case "fact": {
                    const facts = ["Honey never spoils.", "Octopuses have three hearts.", "Bananas are berries, strawberries are not."];
                    await reply(`💡 *Fact:* ${facts[Math.floor(Math.random() * facts.length)]}`);
                    break;
                }
                case "joke": {
                    const jokes = ["Why do programmers prefer dark mode? Because light attracts bugs.", "I told my computer I needed a break, and it froze."];
                    await reply(`😂 *Joke:* ${jokes[Math.floor(Math.random() * jokes.length)]}`);
                    break;
                }
                case "base64": {
                    if (!query) return reply("Usage: base64 encode|decode <text>");
                    const [mode, ...rest] = query.split(/\s+/);
                    const text = rest.join(" ");
                    if (!text) return reply("Usage: base64 encode|decode <text>");
                    if (mode?.toLowerCase() === "decode") await reply(Buffer.from(text, "base64").toString("utf8"));
                    else await reply(Buffer.from(text, "utf8").toString("base64"));
                    break;
                }
                case "hash": {
                    if (!query) return reply("Usage: hash <text>");
                    await reply(`🔐 SHA256: \`${crypto.createHash("sha256").update(query).digest("hex")}\``);
                    break;
                }
                case "uuid": { await reply(`🆔 \`${crypto.randomUUID()}\``); break; }
                case "reverse": {
                    if (!query) return reply("Usage: reverse <text>");
                    await reply(query.split("").reverse().join(""));
                    break;
                }
                case "translate":
                case "tr": {
                    const targetLang = (args[0] || "").toLowerCase();
                    const text = args.slice(1).join(" ").trim();
                    if (!targetLang || !text) return reply("Usage: translate <lang> <text> (e.g. translate hi hello)");
                    try {
                        const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=auto|${encodeURIComponent(targetLang)}`);
                        const j = await r.json();
                        const out = j?.responseData?.translatedText || "";
                        await reply(out ? `🌐 *Translated (${targetLang}):* ${out}` : "❌ Translation failed.");
                    } catch { await reply("❌ Translation error."); }
                    break;
                }
                case "password":
                case "pass": {
                    const len = Math.max(6, Math.min(32, Number(args[0]) || 12));
                    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
                    const bytes = crypto.randomBytes(len);
                    let pass = "";
                    for (let i = 0; i < len; i++) pass += chars[bytes[i] % chars.length];
                    await reply(`🔑 *Password:* \`${pass}\``);
                    break;
                }
                case "bmi": {
                    const kg = Number(args[0]); const cm = Number(args[1]);
                    if (!kg || !cm) return reply("Usage: bmi <kg> <cm> (e.g. bmi 70 175)");
                    const m = cm / 100;
                    const bmi = (kg / (m * m)).toFixed(1);
                    await reply(`⚖️ *BMI:* *${bmi}*`);
                    break;
                }
                case "age": {
                    const dob = new Date(args[0] || "");
                    if (Number.isNaN(dob.getTime())) return reply("Usage: age YYYY-MM-DD");
                    const now = new Date();
                    let years = now.getFullYear() - dob.getFullYear();
                    const m = now.getMonth() - dob.getMonth();
                    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) years--;
                    await reply(`🎂 *Age:* *${years}* years`);
                    break;
                }
                case "emojimix": {
                    const parts = query.split(/\s+/);
                    if (parts.length < 2) return reply("Usage: emojimix 😂 🔥");
                    await reply(`✨ *Emoji Mix:* ${parts[0]} + ${parts[1]} = 🎭`);
                    break;
                }
                default:
                    break;
            }
        }
    });
}

// ===================== MAIN SOCKET =====================
async function startBot() {
    if (isStarting) return;
    isStarting = true;
    try {
        await hydrateSessionFromEnv();
        if (activeSock) {
            try { activeSock.ev.removeAllListeners(); } catch {}
            try { activeSock.ws?.close(); } catch {}
            activeSock = null;
        }
        const { state, saveCreds } = await useMultiFileAuthState(CONFIG.AUTH_DIR);
        let version;
        try { ({ version } = await fetchLatestBaileysVersion()); } catch {}

        const sock = makeWASocket({
            ...(version ? { version } : {}),
            auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
            logger,
            printQRInTerminal: false,
            browser: Browsers.ubuntu("Chrome"),
            markOnlineOnConnect: settings.alwaysonline,
            syncFullHistory: false,
            connectTimeoutMs: 60000,
            defaultQueryTimeoutMs: 60000,
            keepAliveIntervalMs: 25000,
        });

        activeSock = sock;
        sock.ev.on("creds.update", saveCreds);

        sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
            if (sock !== activeSock) return;
            if (connection === "open") {
                isConnected = true; openedAt = Date.now(); isStarting = false; reconnectAttempts = 0;
                if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
                startKeepAlive();
                printLedBanner(Math.floor(Date.now() / 1000) % 8, "ONLINE");
                if (settings.alwaysonline) { try { await sock.sendPresenceUpdate("available"); } catch {} }
                const ownerJid = normalizeJid(sock.user?.id || "");
                if (claimStartupMessageSlot(ownerJid)) {
                    const caption = [`🚀 *${CONFIG.BOT_NAME} IS ONLINE*`, `👑 Owner: ${CONFIG.OWNER_NAME}`, `🔹 Prefix: ${CONFIG.PREFIX}`, `⚙️ Mode: ${settings.mode.toUpperCase()}`].join("\n");
                    try { await sock.sendMessage(ownerJid, { image: { url: CONFIG.STARTUP_IMAGE }, caption }); } catch { await sock.sendMessage(ownerJid, { text: caption }).catch(() => {}); }
                    if (settings.buttons) await sendPollButtons(sock, ownerJid, menuButtons(1), `🚀 ${CONFIG.BOT_NAME} - Start Menu\n👇 Tap here`).catch(() => {});
                }
            }
            if (connection === "close") {
                isConnected = false; isStarting = false;
                const code = lastDisconnect?.error?.output?.statusCode ?? lastDisconnect?.error?.statusCode ?? null;
                const loggedOut = code === DisconnectReason.loggedOut || code === 401;
                printLedBanner(Math.floor(Date.now() / 1000) % 8, `RECONN-${code || "ERR"}`);
                if (loggedOut) return;
                if (openedAt && Date.now() - openedAt > 120000) conflictCount = 0;
                openedAt = 0;
                scheduleReconnect(code);
            }
        });

        attachMessageHandlers(sock, { isExtra: false });

        updater.startUpdateWatcher({
            repo: CONFIG.GITHUB_REPO,
            isEnabled: () => settings.autoupdate,
            notify: async (info) => {
                if (!isConnected || !activeSock?.user?.id) return false;
                const owner = normalizeJid(activeSock.user.id);
                const text = `🆕 ${CONFIG.BOT_NAME} new update!\n📝 ${info.message || info.sha.slice(0, 7)}`.slice(0, 250);
                await buttonJs.send(activeSock, owner, undefined, {
                    title: text,
                    text: `${text}\n\n${dp()}update now / ${dp()}update start`,
                    buttons: [
                        { id: `${CONFIG.PREFIX}update now`, text: "🚀 Update now" },
                        { id: `${CONFIG.PREFIX}update start`, text: "▶️ Update start" },
                    ],
                });
                return true;
            },
        });
    } catch (err) {
        isStarting = false;
        console.log("[BOOT] Error:", err?.message || err);
        scheduleReconnect("boot");
    }
}

process.on("uncaughtException", (err) => console.log("[UNCAUGHT]", err?.message || err));
process.on("unhandledRejection", (err) => console.log("[UNHANDLED]", err?.message || err));

function shutdown() {
    shuttingDown = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    for (const { sock, reconnectTimer: t } of extraSockets.values()) { if (t) clearTimeout(t); try { sock.ws?.close(); } catch {} }
    try { activeSock?.ws?.close(); } catch {}
    setTimeout(() => process.exit(0), 1000);
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

startHealthServer();
printLedBanner(0, "BOOTING");
startBot();

// ===================== RAHUL AI CARD IMAGES (do not edit) =====================
function embeddedImage(n) {
    return [
        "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
