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
    autobgm: false,
    noprefix: true,
    prefix: ".",
    botName: CONFIG.BOT_NAME,
    ownerName: CONFIG.OWNER_NAME,
    ownerNumber: CONFIG.OWNER_NUMBER,
    menuImage: CONFIG.MENU_IMAGE,
    aliveImage: CONFIG.ALIVE_IMAGE,
    menuStyle: "default",
    automenu: false,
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
// Junya default image URL settings file madhe saved astil tar navin vapra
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
    if (!MENU_STYLES.includes(settings.menuStyle)) settings.menuStyle = "default";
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
    ["autobgm", "🎵 AutoBGM"],
    ["noprefix", "🔓 NoPrefix"],
    ["chatbot", "🤖 Chatbot"],
    ["autovv", "👁️ AutoVV"],
    ["automenu", "🔄 AutoMenu"],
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
        poll: { name: title || `⚡ ${CONFIG.BOT_NAME} ┃ Ek option tap kara 👇`, values: list.map((o) => o.text), selectableCount: 1 },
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
            row("alive", "Bot alive status"), row("theme", "100 menu themes + default"), row("menustyle", "Menu layout style"),
        ] },
        { title: "SETTINGS", rows: [
            row("settings", "Settings panel (ON/OFF toggles)"),
            row("setprefix", "Change prefix"), row("setimg", "Change menu image"),
            row("setaliveimg", "Change alive image"), row("setping", "Change ping style"),
            row("botname", "Change bot name"), row("ownername", "Change owner name"),
            row("setownernumber", "Set owner number"), row("mode public", "Sarvansathi"),
            row("mode private", "Fakt owner"), row("btnmode on", "Buttons chalu"),
            row("btnmode off", "Buttons band, number menu"),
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
            row("update", "GitHub update"), row("restart", "Restart bot"),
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
                theme: getActiveTheme().id,
                menuStyle: settings.menuStyle,
                automenu: settings.automenu,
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
        proc.on("error", (err) => { console.log(`[CMD] ${bin} chalu zala nahi:`, err?.message || err); if (!done) { done = true; clearTimeout(timer); resolve(null); } });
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
        return `🤖 *${CONFIG.BOT_NAME} Gemini Chatbot* ON aahe, pan \`GEMINI_API_KEY\` env set kara.`;
    }
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CONFIG.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(CONFIG.GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: `You are ${CONFIG.BOT_NAME}, a helpful WhatsApp assistant owned by ${CONFIG.OWNER_NAME}. Reply concisely in Marathi/Hinglish/English matching the user.` }],
            },
            contents: [{ role: "user", parts: [{ text: promptText }] }],
        }),
    });
    const json = await res.json().catch(() => null);
    return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "🤖 Gemini ne reply dila nahi.";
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
            await activeSock.sendMessage(notifyJid, { text: "❌ Session hydrate nahi zala. `RAHUL-AI~...` format check kara." }, replyMsg ? { quoted: replyMsg } : undefined).catch(() => {});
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
    if (!cleanSid) return buttonJs.send(sock, remoteJid, msg, { text: "❌ Session ID empty aahe.", buttons: [{ id: "cmd_menu", text: "📋 Menu" }] });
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
        await sock.sendMessage(remoteJid, { text: "✅ Hi session aadhich connected aahe." }, { quoted: msg });
        return;
    }
    const sessionHash = crypto.createHash("sha256").update(cleanSid).digest("hex").slice(0, 12);
    await sock.sendMessage(remoteJid, { text: `⚡ *${CONFIG.BOT_NAME} MULTI-CONNECT*\nSession (\`${sessionHash}\`) connect hotoy...` }, { quoted: msg });
    await startExtraSession(cleanSid, sessionHash, remoteJid, msg);
}

// ===================== AUTOMENU ROTATION & 100-THEME ENGINE =====================
const knownUsers = new Set();

function rotateAutoMenuIfEnabled() {
    if (!settings.automenu) return;
    settings.themeId = ((Number(settings.themeId) || 1) % 100) + 1;
    const curStyleIdx = MENU_STYLES.indexOf(settings.menuStyle);
    settings.menuStyle = MENU_STYLES[(curStyleIdx + 1) % MENU_STYLES.length];
    saveSettings(settings);
}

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
        ["GENERAL", ["menu", "menu2", "allcmd", "status", "alive", "theme", "menustyle"]],
        ["SETTINGS", ["settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode"]],
        ["SYSTEM", ["ping", "ping2", "ping3", "uptime", "sysinfo", "owner", "jid", "broadcast", "stats", "time"]],
        ["MEDIA & TOOLS", ["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "update", "restart"]],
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
        ["GENERAL", ["menu", "menu2", "allcmd", "status", "alive", "theme", "menustyle", "creact", "update", "restart"]],
        ["SETTINGS", ["settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "noprefix", "chatbot"]],
        ["SYSTEM", ["ping", "ping2", "ping3", "uptime", "sysinfo", "owner", "jid", "broadcast", "stats", "time", "pair", "connect"]],
        ["MEDIA & TOOLS", ["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix"]],
        ["CONNECT", ["pair", "connect", "rahulaiconnect=", "send", "sent", "give", "autovv", "automenu", "autodl"]],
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
        box("🏠 MAIN", cmds(["menu", "menu2", "allcmd", "alive", "theme", "menustyle", "settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "ping", "ping2", "ping3", "uptime", "sysinfo", "stats", "time", "owner", "jid", "broadcast"])),
        box("🎵 MEDIA & TOOLS", cmds(["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "pair", "update", "restart"])),
        box("🔗 CONNECT", [...cmds(["connect <SID>"]), "➤ rahulaiconnect=<SID>"]),
        box("📸 STATUS REPLY", ["➤ send  ➤ sent  ➤ give"]),
        ...EXTRA_CATS.map((c) => box(`${c.emoji} ${c.title}`, cmds(c.list))),
    ].join("\n\n");
}

function buildMenu2() {
    const p = CONFIG.PREFIX;
    const t = getActiveTheme();
    const guide = (title, items) => box(title, items.map(([c, d]) => `${t.bullet} *${dp()}${c}* — _${d}_`));
    return [
        banner(),
        guide("GENERAL", [
            ["menu / menu2", "Command menus"], ["allcmd", "All commands list"],
            ["alive", "Alive status + image"], ["theme <default|1-100|random|list>", "Switch themes"],
            ["menustyle", "Menu layout"], ["settings", "Live ON/OFF toggles"],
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

// ===================== EXTRA COMMANDS PACK =====================
const EXTRA = new Map();
const EXTRA_CATS = [];
function category(title, emoji) { const c = { title, emoji, list: [] }; EXTRA_CATS.push(c); return c; }
function add(cat, name, usage, run) { EXTRA.set(name, { usage, run }); cat.list.push(name); }

const toNum = (v) => { const n = Number(String(v).replace(/,/g, "")); return String(v).trim() && Number.isFinite(n) ? n : null; };
const nums = (q) => { const a = q.split(/[\s,]+/).filter(Boolean).map(toNum); return a.length && a.every((n) => n !== null) ? a : null; };
const fmt = (n) => (Number.isFinite(n) ? String(Number(n.toFixed(6))) : "Khup motha number");
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// ---- unit converters
const LENGTH = category("LENGTH", "📏");
const WEIGHT = category("WEIGHT & TEMP", "⚖️");
const MEASURE = category("MEASURE", "🧪");
function conv(cat, a, b, from, to, f, back) {
    for (const [x, y, ux, uy, fn] of [[a, b, from, to, f], [b, a, to, from, back]]) {
        add(cat, `${x}2${y}`, "<number>", (q) => { const n = toNum(q); return n === null ? null : `${n} ${ux} = *${fmt(fn(n))} ${uy}*`; });
    }
}
const ratio = (cat, a, b, from, to, k) => conv(cat, a, b, from, to, (n) => n * k, (n) => n / k);
ratio(LENGTH, "km", "mile", "km", "mile", 0.621371);
ratio(LENGTH, "m", "ft", "m", "ft", 3.28084);
ratio(LENGTH, "cm", "inch", "cm", "inch", 0.393701);
ratio(LENGTH, "ft", "inch", "ft", "inch", 12);
ratio(LENGTH, "m", "cm", "m", "cm", 100);
ratio(LENGTH, "km", "m", "km", "m", 1000);
ratio(LENGTH, "cm", "mm", "cm", "mm", 10);
ratio(LENGTH, "m", "yard", "m", "yard", 1.09361);
ratio(WEIGHT, "kg", "lb", "kg", "lb", 2.20462);
ratio(WEIGHT, "g", "oz", "g", "oz", 0.035274);
ratio(WEIGHT, "kg", "g", "kg", "g", 1000);
ratio(WEIGHT, "ton", "kg", "ton", "kg", 1000);
ratio(WEIGHT, "tola", "g", "tola", "g", 11.6638);
ratio(WEIGHT, "quintal", "kg", "quintal", "kg", 100);
conv(WEIGHT, "c", "f", "°C", "°F", (n) => n * 9 / 5 + 32, (n) => (n - 32) * 5 / 9);
conv(WEIGHT, "c", "k", "°C", "K", (n) => n + 273.15, (n) => n - 273.15);
ratio(MEASURE, "l", "ml", "L", "ml", 1000);
ratio(MEASURE, "gallon", "l", "US gallon", "L", 3.78541);
ratio(MEASURE, "acre", "guntha", "acre", "guntha", 40);
ratio(MEASURE, "hectare", "acre", "hectare", "acre", 2.47105);
ratio(MEASURE, "kmh", "mph", "km/h", "mph", 0.621371);
ratio(MEASURE, "gb", "mb", "GB", "MB", 1024);
ratio(MEASURE, "mb", "kb", "MB", "KB", 1024);
ratio(MEASURE, "hr", "min", "hr", "min", 60);
ratio(MEASURE, "day", "hr", "day", "hr", 24);
ratio(MEASURE, "min", "sec", "min", "sec", 60);
ratio(MEASURE, "week", "day", "week", "day", 7);
ratio(MEASURE, "year", "month", "year", "month", 12);
ratio(MEASURE, "tb", "gb", "TB", "GB", 1024);
ratio(MEASURE, "mile", "ft", "mile", "ft", 5280);

// ---- text tools
const TEXT = category("TEXT TOOLS", "🔤");
const text = (name, fn) => add(TEXT, name, "<text>", (q) => (q ? fn(q) || null : null));
const words = (q) => q.split(/\s+/).filter(Boolean);
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
text("upper", (q) => q.toUpperCase());
text("lower", (q) => q.toLowerCase());
text("titlecase", (q) => words(q).map(cap).join(" "));
text("camelcase", (q) => words(q).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(""));
text("snakecase", (q) => words(q).join("_").toLowerCase());
text("kebabcase", (q) => words(q).join("-").toLowerCase());
text("swapcase", (q) => [...q].map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())).join(""));
text("wordcount", (q) => `📝 Words: *${words(q).length}*`);
text("charcount", (q) => `🔠 Characters: *${[...q].length}*`);
text("vowels", (q) => `Vowels: *${(q.match(/[aeiou]/gi) || []).length}*`);
text("palindrome", (q) => { const s = q.toLowerCase().replace(/[^a-z0-9]/g, ""); return s ? (s === [...s].reverse().join("") ? "✅ Palindrome aahe" : "❌ Palindrome nahi") : null; });
text("shufflewords", (q) => words(q).sort(() => Math.random() - 0.5).join(" "));
text("sortwords", (q) => words(q).sort((a, b) => a.localeCompare(b)).join(" "));
text("uniquewords", (q) => [...new Set(words(q))].join(" "));
text("reversewords", (q) => words(q).reverse().join(" "));
text("clap", (q) => words(q).join(" 👏 "));
text("spaced", (q) => [...q].join(" "));
text("nospace", (q) => q.replace(/\s+/g, ""));
text("mock", (q) => [...q].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join(""));
text("leet", (q) => q.replace(/[aeiost]/gi, (c) => ({ a: "4", e: "3", i: "1", o: "0", s: "5", t: "7" }[c.toLowerCase()])));

// ---- fancy fonts
const FONTS = category("FANCY FONTS", "✨");
const styled = (upper, lower, digit, holes = {}) => (q) => [...q].map((c) => {
    if (holes[c]) return holes[c];
    const n = c.charCodeAt(0);
    if (upper && n >= 65 && n <= 90) return String.fromCodePoint(upper + n - 65);
    if (lower && n >= 97 && n <= 122) return String.fromCodePoint(lower + n - 97);
    if (digit && n >= 48 && n <= 57) return String.fromCodePoint(digit + n - 48);
    return c;
}).join("");
const font = (name, fn) => add(FONTS, name, "<text>", (q) => (q ? fn(q) : null));
font("bold", styled(0x1d5d4, 0x1d5ee, 0x1d7ec));
font("italic", styled(0x1d608, 0x1d622));
font("bolditalic", styled(0x1d63c, 0x1d656));
font("serifbold", styled(0x1d400, 0x1d41a, 0x1d7ce));
font("script", styled(0x1d4d0, 0x1d4ea));
font("gothic", styled(0x1d56c, 0x1d586));
font("monofont", styled(0x1d670, 0x1d68a, 0x1d7f6));
font("doublestruck", styled(0x1d538, 0x1d552, 0x1d7d8, { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" }));
font("fullwidth", styled(0xff21, 0xff41, 0xff10));
font("bubble", styled(0x24b6, 0x24d0));
font("squarefont", (q) => styled(0x1f130, 0, 0)(q.toUpperCase()));
font("smallcaps", (q) => { const m = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ"; return q.replace(/[a-z]/gi, (c) => m[c.toLowerCase().charCodeAt(0) - 97]); });
font("strike", (q) => [...q].map((c) => c + "\u0336").join(""));
font("underline", (q) => [...q].map((c) => c + "\u0332").join(""));
font("upside", (q) => { const m = { a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", m: "ɯ", n: "u", p: "d", q: "b", r: "ɹ", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", y: "ʎ" }; return [...q.toLowerCase()].reverse().map((c) => m[c] || c).join(""); });

// ---- codes
const CODES = category("CODE & SECURITY", "🔐");
const code = (name, fn) => add(CODES, name, "<text>", (q) => (q ? fn(q) || null : null));
const MORSE = { a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.", g: "--.", h: "....", i: "..", j: ".---", k: "-.-", l: ".-..", m: "--", n: "-.", o: "---", p: ".--.", q: "--.-", r: ".-.", s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-", y: "-.--", z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----." };
code("morse", (q) => [...q.toLowerCase()].map((c) => (c === " " ? "/" : MORSE[c] || "")).filter(Boolean).join(" "));
code("unmorse", (q) => q.split(/\s+/).map((s) => (s === "/" ? " " : Object.keys(MORSE).find((k) => MORSE[k] === s) || "")).join(""));
code("binary", (q) => [...Buffer.from(q)].map((b) => b.toString(2).padStart(8, "0")).join(" "));
code("unbinary", (q) => (/^[01\s]+$/.test(q) ? Buffer.from(q.trim().split(/\s+/).map((b) => parseInt(b, 2))).toString() : null));
code("hexencode", (q) => Buffer.from(q).toString("hex"));
code("hexdecode", (q) => (/^[0-9a-f\s]+$/i.test(q) ? Buffer.from(q.replace(/\s/g, ""), "hex").toString() : null));
code("urlencode", (q) => encodeURIComponent(q));
code("urldecode", (q) => { try { return decodeURIComponent(q); } catch { return null; } });
const rot = (q, k) => q.replace(/[a-z]/gi, (c) => { const base = c <= "Z" ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - base + k) % 26) + base); });
code("rot13", (q) => rot(q, 13));
code("caesar", (q) => rot(q, 3));
code("uncaesar", (q) => rot(q, 23));
code("atbash", (q) => q.replace(/[a-z]/gi, (c) => { const base = c <= "Z" ? 65 : 97; return String.fromCharCode(base + 25 - (c.charCodeAt(0) - base)); }));
for (const algo of ["md5", "sha1", "sha384", "sha512"]) code(algo, (q) => crypto.createHash(algo).update(q).digest("hex"));

// ---- math
const MATH = category("MATHS", "🧮");
const math = (name, usage, count, fn) => add(MATH, name, usage, (q) => { const a = nums(q); return a && (count === 0 || a.length === count) ? fn(...a) : null; });
const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
math("square", "<n>", 1, (n) => `${n}² = *${fmt(n * n)}*`);
math("cube", "<n>", 1, (n) => `${n}³ = *${fmt(n ** 3)}*`);
math("sqrt", "<n>", 1, (n) => (n < 0 ? null : `√${n} = *${fmt(Math.sqrt(n))}*`));
math("cbrt", "<n>", 1, (n) => `∛${n} = *${fmt(Math.cbrt(n))}*`);
math("power", "<a> <b>", 2, (a, b) => `${a}^${b} = *${fmt(a ** b)}*`);
math("factorial", "<0-170>", 1, (n) => { if (!whole(n, 170)) return null; let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return `${n}! = *${r}*`; });
math("fibonacci", "<1-100>", 1, (n) => { if (!whole(n, 100)) return null; const s = []; let a = 0n, b = 1n; for (let i = 0; i < n; i++) { s.push(a); [a, b] = [b, a + b]; } return s.join(", ") || null; });
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
math("isprime", "<n>", 1, (n) => (whole(n, 1e12) ? (isPrime(n) ? `✅ ${n} prime aahe` : `❌ ${n} prime nahi`) : null));
math("primes", "<2-2000>", 1, (n) => (whole(n, 2000) ? Array.from({ length: n + 1 }, (_, i) => i).filter(isPrime).join(", ") || null : null));
math("factors", "<n>", 1, (n) => { if (!whole(n, 1e12) || !n) return null; const lo = [], hi = []; for (let i = 1; i * i <= n; i++) if (n % i === 0) { lo.push(i); if (i !== n / i) hi.unshift(n / i); } return [...lo, ...hi].join(", "); });
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
math("gcd", "<a> <b>", 2, (a, b) => (Number.isInteger(a) && Number.isInteger(b) ? `GCD = *${gcd(a, b)}*` : null));
math("lcm", "<a> <b>", 2, (a, b) => (Number.isInteger(a) && Number.isInteger(b) && a && b ? `LCM = *${Math.abs(a * b) / gcd(a, b)}*` : null));
math("percent", "<marks> <total>", 2, (a, b) => (b ? `*${fmt((a / b) * 100)}%*` : null));
math("percentof", "<percent> <number>", 2, (a, b) => `${a}% of ${b} = *${fmt((a * b) / 100)}*`);
math("average", "<numbers>", 0, (...a) => `Average = *${fmt(a.reduce((x, y) => x + y, 0) / a.length)}*`);
math("total", "<numbers>", 0, (...a) => `Total = *${fmt(a.reduce((x, y) => x + y, 0))}*`);
math("minimum", "<numbers>", 0, (...a) => `Min = *${Math.min(...a)}*`);
math("maximum", "<numbers>", 0, (...a) => `Max = *${Math.max(...a)}*`);
math("median", "<numbers>", 0, (...a) => { a.sort((x, y) => x - y); const m = a.length >> 1; return `Median = *${fmt(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2)}*`; });
math("padha", "<n>", 1, (n) => Array.from({ length: 10 }, (_, i) => `${n} × ${i + 1} = ${fmt(n * (i + 1))}`).join("\n"));
math("circle", "<radius>", 1, (r) => `Area: *${fmt(Math.PI * r * r)}*\nParigh: *${fmt(2 * Math.PI * r)}*`);
math("rectangle", "<length> <width>", 2, (l, w) => `Area: *${fmt(l * w)}*\nPerimeter: *${fmt(2 * (l + w))}*`);
math("triangle", "<base> <height>", 2, (b, h) => `Area: *${fmt((b * h) / 2)}*`);

// ---- money
const MONEY = category("MONEY & NUMBERS", "💰");
const money = (name, usage, count, fn) => add(MONEY, name, usage, (q) => { const a = nums(q); return a && a.length === count ? fn(...a) : null; });
money("interest", "<amount> <rate%> <years>", 3, (p, r, t) => `Vyaj: *₹${fmt((p * r * t) / 100)}*\nEkun: *₹${fmt(p + (p * r * t) / 100)}*`);
money("compound", "<amount> <rate%> <years>", 3, (p, r, t) => `Ekun: *₹${fmt(p * (1 + r / 100) ** t)}*`);
money("emi", "<loan> <yearly rate%> <months>", 3, (p, r, n) => { const i = r / 1200; return p > 0 && n > 0 ? `EMI: *₹${fmt(Number((i ? (p * i * (1 + i) ** n) / ((1 + i) ** n - 1) : p / n).toFixed(2)))}*` : null; });
money("discount", "<price> <off%>", 2, (p, d) => `Kimmat: *₹${fmt(p - (p * d) / 100)}* (bachat ₹${fmt((p * d) / 100)})`);
money("gst", "<amount> <gst%>", 2, (p, g) => `GST: ₹${fmt((p * g) / 100)}\nTotal: *₹${fmt(p + (p * g) / 100)}*`);
money("tip", "<bill> <tip%>", 2, (p, t) => `Total with tip: *₹${fmt(p + (p * t) / 100)}*`);
money("splitbill", "<amount> <people>", 2, (p, n) => (n > 0 ? `Pratyeki: *₹${fmt(p / n)}*` : null));
money("profit", "<cost> <selling>", 2, (c, s) => (c ? `${s >= c ? "Nafa" : "Tota"}: *₹${fmt(Math.abs(s - c))}* (${fmt((Math.abs(s - c) / c) * 100)}%)` : null));
money("salary", "<monthly>", 1, (m) => `Varshik: *₹${fmt(m * 12)}*\nRoj (30 divas): ₹${fmt(Number((m / 30).toFixed(2)))}`);
const ROMAN = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const toRoman = (n) => { let out = ""; for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; } return out; };
money("roman", "<1-3999>", 1, (n) => (whole(n, 3999) && n ? toRoman(n) : null));
add(MONEY, "unroman", "<XIV>", (q) => { const s = q.toUpperCase(); let n = 0, i = 0; for (const [v, r] of ROMAN) while (s.startsWith(r, i)) { n += v; i += r.length; if (n > 3999) return null; } return s && i === s.length ? String(n) : null; });
for (const [name, base] of [["bin", 2], ["oct", 8], ["hex", 16]]) {
    money(`dec2${name}`, "<number>", 1, (n) => (Number.isSafeInteger(n) ? n.toString(base).toUpperCase() : null));
    add(MONEY, `${name}2dec`, "<value>", (q) => { const d = "0123456789abcdef".slice(0, base); const s = q.toLowerCase(); return s && s.length <= 40 && [...s].every((c) => d.includes(c)) ? String(parseInt(s, base)) : null; });
}

// ---- date & world time
const DATE = category("DATE & TIME", "🕒");
const zone = (name, tz) => add(DATE, name, "", () => `🕒 *${tz.split("/").pop().replace("_", " ")}:* ${new Date().toLocaleString("en-IN", { timeZone: tz })}`);
zone("timeindia", "Asia/Kolkata"); zone("timedubai", "Asia/Dubai"); zone("timelondon", "Europe/London"); zone("timenewyork", "America/New_York");
zone("timetokyo", "Asia/Tokyo"); zone("timesydney", "Australia/Sydney"); zone("timeparis", "Europe/Paris"); zone("timesingapore", "Asia/Singapore");
const IST = { timeZone: "Asia/Kolkata" };
const todayIST = () => new Date(new Date().toLocaleDateString("en-CA", IST));
const parseDate = (q) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(q)) return null; const d = new Date(q); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(q) ? d : null; };
const dayName = (d) => d.toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });
add(DATE, "today", "", () => `📅 ${new Date().toLocaleDateString("en-IN", { ...IST, weekday: "long", day: "numeric", month: "long", year: "numeric" })}`);
add(DATE, "weekday", "<YYYY-MM-DD>", (q) => { const d = parseDate(q); return d && `📅 ${q}: *${dayName(d)}*`; });
add(DATE, "daysleft", "<YYYY-MM-DD>", (q) => { const d = parseDate(q); if (!d) return null; const n = Math.round((d - todayIST()) / 864e5); return n >= 0 ? `⏳ *${n}* divas baki` : `⌛ *${-n}* divas zale`; });
add(DATE, "leapyear", "<year>", (q) => { const y = toNum(q); return Number.isInteger(y) ? ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? `✅ ${y} leap year aahe` : `❌ ${y} leap year nahi`) : null; });
add(DATE, "newyear", "", () => { const t = todayIST(); return `🎆 Navin varshala *${Math.round((Date.UTC(t.getUTCFullYear() + 1, 0, 1) - t) / 864e5)}* divas baki`; });

// ---- games
const GAMES = category("GAMES", "🎮");
const game = (name, usage, run) => add(GAMES, name, usage, run);
game("8ball", "<question>", (q) => q && `🎱 ${pick(["Ho nakki!", "Nahi vatat.", "Thoda thamb.", "Shakyata aahe.", "Parat vichar.", "100% ho!"])}`);
game("rps", "rock|paper|scissors", (q) => { const o = ["rock", "paper", "scissors"]; const me = q.toLowerCase(); if (!o.includes(me)) return null; const bot = pick(o); return `Tu: ${me}\nBot: ${bot}\n*${me === bot ? "Draw" : (o.indexOf(me) - o.indexOf(bot) + 3) % 3 === 1 ? "Tu jinklas 🎉" : "Bot jinkla 🤖"}*`; });
game("toss", "", () => `🪙 *${pick(["Chhapa", "Kata"])}*`);
game("slot", "", () => { const r = [0, 1, 2].map(() => pick(["🍒", "🍋", "⭐", "💎"])); return `🎰 ${r.join(" | ")}\n${new Set(r).size === 1 ? "JACKPOT 🎉" : "Parat try kar"}`; });
game("card", "", () => `🃏 ${pick(["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"])}${pick(["♠", "♥", "♦", "♣"])}`);
game("randnum", "<min> <max>", (q) => { const a = nums(q); return a && a.length === 2 && a.every(Number.isSafeInteger) && a[0] <= a[1] ? `🔢 *${rand(a[0], a[1])}*` : null; });
game("choose", "a, b, c", (q) => { const o = q.split(",").map((s) => s.trim()).filter(Boolean); return o.length > 1 ? `👉 *${pick(o)}*` : null; });
game("teams", "<names with space>", (q) => { const n = q.split(/[\s,]+/).filter(Boolean).sort(() => Math.random() - 0.5); return n.length > 1 ? `🔵 ${n.filter((_, i) => i % 2 === 0).join(", ")}\n🔴 ${n.filter((_, i) => i % 2).join(", ")}` : null; });
game("rate", "<anything>", (q) => q && `⭐ ${q}: *${rand(6, 10)}/10*`);
game("luck", "", () => `🍀 Aajche luck: *${rand(40, 100)}%*`);
game("luckycolor", "", () => `🎨 Lucky color: *${pick(["Lal", "Nila", "Hirva", "Pivla", "Gulabi", "Pandhra", "Kesari", "Jambhla"])}*`);
game("luckynumber", "", () => `🔢 Lucky number: *${rand(1, 99)}*`);
game("password4", "", () => `🔢 PIN: *${String(crypto.randomInt(10000)).padStart(4, "0")}*`);
game("randcolor", "", () => `🎨 #${crypto.randomBytes(3).toString("hex").toUpperCase()}`);

// ---- fun messages
const FUN = category("FUN MESSAGES", "😄");
const say = (name, list) => add(FUN, name, "", () => pick(list));
say("truth", ["🤔 Truth: Tujhi sarvat vait savay kontee?", "🤔 Truth: Shevatcha khota kadhi bollas?", "🤔 Truth: Lahanpani kay vhaycha hota?"]);
say("dare", ["😈 Dare: 30 second mimicry kar.", "😈 Dare: Ek gaana gaun voice note pathav.", "😈 Dare: Mitrala kautukacha message pathav."]);
say("wyr", ["⚖️ Chaha ki coffee?", "⚖️ Dongar ki samudra?", "⚖️ Udaycha shakti ki adrushya honyachi?"]);
say("riddle", ["🧩 Jitka kadhal titka motha hoto? (Khadda)", "🧩 Daat aahet pan chavat nahi? (Kangva)", "🧩 Pani pyayla ki marte? (Aag)"]);
say("suvichar", ["🌼 Prayatna karnaryala harnyachi bhiti nasते.", "🌼 Aajchi mehnat udyacha anand.", "🌼 Shant man, yogya nirnay."]);
say("vinod", ["😂 Guruji: Homework kuthe? Bandya: Cloud var, paus padla ki yeil.", "😂 Aai: Phone thev! Mi: Charging la thevto, mazya hatat.", "😂 Doctor: Vyayam karta? Patient: Ho, roj alarm band karto."]);
say("motivate", ["🔥 Aaj suru kar, parfect nantar.", "🔥 Lahan paul pan pudhech nete.", "🔥 Thak, pan thambu nako."]);
say("compliment", ["💐 Tujha swabhav khup chaan aahe.", "💐 Tu mehnati aahes.", "💐 Tujhyamule vatavaran prasanna hote."]);
say("goodmorning", ["🌅 Shubh sakal! Divas anandat javo."]);
say("goodnight", ["🌙 Shubh ratri! Shant zhop."]);
say("birthday", ["🎂 Vadhdivsachya hardik shubhechha!"]);
say("anniversary", ["💞 Lagnachya vadhdivsachya shubhechha!"]);
say("diwali", ["🪔 Shubh Deepawali!"]);
say("gudhipadwa", ["🚩 Gudhi Padwyachya shubhechha!"]);
say("ganpati", ["🙏 Ganpati Bappa Morya!"]);
say("holi", ["🎨 Holi chya rangit shubhechha!"]);
say("dasara", ["🌿 Dasaryachya shubhechha, sone ghya!"]);
say("eid", ["🌙 Eid Mubarak!"]);
say("christmas", ["🎄 Merry Christmas!"]);
say("thankyou", ["🙏 Manapasun dhanyavad!"]);
say("sorry", ["🙇 Maaf kar, chukun zala."]);
say("bestofluck", ["🍀 Parikshesathi khup khup shubhechha!"]);
say("getwell", ["🌻 Lavkar bare vha!"]);
say("congrats", ["🎉 Hardik abhinandan!"]);

// NoPrefix ON astana menu madhe "." dakhvaycha nahi
function dp() { return settings.noprefix ? "" : CONFIG.PREFIX; }

// ===================== SWIPE CARD (CAROUSEL) MENU =====================
const MENU2_CARDS = [
    ["MAIN", ["menu", "menu2", "allcmd", "alive", "status", "owner", "jid", "uptime"]],
    ["DOWNLOAD", ["play", "ytplay", "song", "music", "video", "ytmp3", "ytmp4", "ymp4", "insta", "fb"]],
    ["SEARCH & AI", ["yts2", "image", "logo", "chatbot", "translate", "tr"]],
    ["CONVERT", ["mp3", "tts", "tourl", "upload", "geturl", "uguu", "base64", "hash", "reverse"]],
    ["TOOLS", ["calc", "qr", "short", "uuid", "password", "pass", "bmi", "age", "time"]],
    ["FUN", ["quote", "q", "fact", "joke", "dice", "coin", "emojimix", "creact", "channelreact"]],
    ["SETTINGS", ["settings", "mode", "btnmode", "setprefix", "noprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "theme", "menustyle"]],
    ["AUTO", ["autostatusview", "alwaysonline", "autodl", "autoreact", "autobgm", "autovv", "automenu"]],
    ["SYSTEM", ["ping", "ping2", "ping3", "sysinfo", "stats", "broadcast", "update", "restart"]],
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
    const all = new Map([...MENU2_CARDS, ...EXTRA_CATS.map((c) => [c.title, c.list]), ["MORE", ["menutable", "cat"]]]);
    const layout = [
        ["MAIN & SYSTEM", ["MAIN", "SYSTEM", "CONNECT", "MORE"]],
        ["DOWNLOAD & MEDIA", ["DOWNLOAD", "SEARCH & AI", "CONVERT"]],
        ["SETTINGS", ["SETTINGS", "AUTO"]],
        ["TOOLS & CODE", ["TOOLS", "CODE & SECURITY"]],
        ["TEXT & FONTS", ["TEXT TOOLS", "FANCY FONTS"]],
        ["UNITS", ["LENGTH", "WEIGHT & TEMP"]],
        ["MEASURE & TIME", ["MEASURE", "DATE & TIME"]],
        ["MATHS & MONEY", ["MATHS", "MONEY & NUMBERS"]],
        ["FUN & GAMES", ["FUN", "GAMES"]],
        ["MESSAGES", ["FUN MESSAGES"]],
    ];
    return layout.map(([title, names]) => [title, names.flatMap((n) => all.get(n) || [])]);
}

async function sendCarouselMenu(sock, jid) {
    try {
        const { imageMessage } = await prepareWAMessageMedia({ image: { url: CONFIG.MENU_IMAGE } }, { upload: sock.waUploadToServer });
        // Sagle categories fakt 10 cards madhe, mhanje menu cha ekach message
        const cards = singleMenuCards().map(([title, list]) => ({
            header: { hasMediaAttachment: true, imageMessage },
            body: { text: menu2CardText(title, list) },
            footer: { text: `${smallCaps("powered by")}\n${smallCaps(CONFIG.OWNER_NAME)}` },
            nativeFlowMessage: { buttons: [] },
        }));
        const message = proto.Message.fromObject({
            interactiveMessage: {
                body: { text: smallCaps(CONFIG.BOT_NAME) },
                carouselMessage: { cards, messageVersion: 1 },
            },
        });
        await sock.relayMessage(jid, message, { additionalNodes: NATIVE_FLOW_NODES });
    } catch (err) {
        console.log("[MENU] Carousel failed:", err?.message || err);
        const caption = singleMenuCards().map(([title, list]) => menu2CardText(title, list)).join("\n\n");
        await sock.sendMessage(jid, { text: caption });
    }
}

// ===================== MENU2: CATEGORY LIST STYLE =====================
const NATIVE_FLOW_NODES = [{
    tag: "biz",
    attrs: {},
    content: [{ tag: "interactive", attrs: { type: "native_flow", v: "1" }, content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }] }],
}];

function allCategories() {
    const icons = ["🏠", "📥", "🔎", "🔄", "🛠️", "🎉", "⚙️", "🤖", "📡", "🔗"];
    return [
        ...MENU2_CARDS.map(([title, list], i) => ({ title, emoji: icons[i], list })),
        ...EXTRA_CATS,
    ];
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
        `👉 Button dab kiva *${dp()}cat 2* pathav`,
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
                        { name: "single_select", buttonParamsJson: JSON.stringify({ title: "📂 Category Nivda", sections: [{ title: "COMMAND CATEGORIES", rows }] }) },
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

function menuTitle(page) {
    const name = { 1: "🏠 Main Menu", 2: "🎵 Media Commands" }[page];
    return `⚡ ${CONFIG.BOT_NAME} ⚡\n${name}\n📶 ${settings.mode.toUpperCase()} · ⏱ ${formatUptime(Date.now() - startTime)}\n👇 Tap kara`;
}

async function sendSettings(sock, jid, quoted, changed = "") {
    await buttonJs.send(sock, jid, quoted, {
        title: `${changed ? `✅ ${changed}\n\n` : ""}⚙️ ${CONFIG.BOT_NAME} Settings\n👇 ON/OFF sathi tap kara`,
        text: (changed ? `✅ ${changed}\n\n` : "") + buildSettingsText(),
        buttons: buttonJs.buildSettingsButtons(settings),
    });
}

function buildSettingsText() {
    const flag = (v) => (v ? "🟢 ON" : "🔴 OFF");
    const t = getActiveTheme();
    return [
        banner(),
        box("STATUS", [
            `🤖 Bot : *${CONFIG.BOT_NAME}*`, `👑 Owner : *${CONFIG.OWNER_NAME}*`,
            `🎨 Theme : *${t.name} (#${t.id}/100)*`, `📐 Style : *${settings.menuStyle}*`,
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

    // Shevatcha fallback: video worker API (audio sathi ffmpeg ne MP3)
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
            await sock.sendMessage(remoteJid, { text: "⚠️ AutoDL: Media fetch jhala nahi (private/login-protected link asel tar public link try kara)." }, { quoted: msg }).catch(() => {});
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
            text: `🎬 *${title}*\n🔗 ${finalUrl}\n\nMP3 sathi: \`${dp()}ytmp3 ${finalUrl}\`\nMP4 sathi: \`${dp()}ymp4 ${finalUrl}\``,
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
        `⚠️ Direct playable audio stream milala nahi (server/API fallback).`,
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
        console.log(`[${CONFIG.BOT_NAME}] 440: Hi SESSION_ID dusrikade pan chalu aahe.`);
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
    "autostatusview", "alwaysonline", "autodl", "autoreact", "autobgm",
    "chatbot", "autovv", "automenu", "menustyle", "alive", "theme", "creact", "channelreact",
    "update", "restart", "uptime", "sysinfo", "owner", "jid", "broadcast",
    "play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "insta", "fb",
    "image", "logo", "pair", "tourl", "upload", "geturl", "uguu",
    "tts", "calc", "qr", "short", "quote", "q", "stats",
    "dice", "coin", "fact", "joke", "time", "base64", "hash", "uuid", "reverse",
    "translate", "tr", "password", "pass", "bmi", "age", "emojimix",
    "menutable", "cat",
]);
for (const name of EXTRA.keys()) KNOWN_COMMANDS.add(name);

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
            if (type !== "notify") continue;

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
                toggle_alwaysonline: "alwaysonline", toggle_autobgm: "autobgm", toggle_noprefix: "noprefix",
                toggle_chatbot: "chatbot", toggle_autovv: "autovv", toggle_automenu: "automenu",
            };
            if (toggleMap[rawBody]) {
                if (settings.mode === "private" && !msg.key.fromMe && !isExtra) continue;
                const key = toggleMap[rawBody];
                settings[key] = !settings[key];
                if (key === "automenu" && !settings.automenu) { settings.themeId = 1; settings.menuStyle = "default"; }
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

            if (settings.autobgm && !body.startsWith(CONFIG.PREFIX) && !msg.key.fromMe && Math.random() < 0.15) {
                await sock.sendMessage(remoteJid, { text: `🎵 *${CONFIG.BOT_NAME}* AutoBGM active!` }).catch(() => {});
            }

            const hasPrefix = body.startsWith(CONFIG.PREFIX);
            const candidateText = hasPrefix ? body.slice(CONFIG.PREFIX.length).trim() : body.trim();
            const [cmdRaw, ...args] = candidateText.split(/\s+/);
            let cmd = (cmdRaw || "").toLowerCase();
            if (cmd === "menu" && args[0] === "2") cmd += args[0];

            // NoPrefix ON: fakt prefix shivay. OFF: fakt prefix sobat. Button/menu tap nehmi chalto.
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
                    const t = getActiveTheme();
                    const caption = [
                        `💚 *${CONFIG.BOT_NAME} IS ALIVE*`,
                        `👑 Owner: *${CONFIG.OWNER_NAME}*`,
                        `⏱ Uptime: *${formatUptime(Date.now() - startTime)}*`,
                        `🎨 Theme: *${t.name} (#${t.id}/100)*`,
                        `📐 Style: *${settings.menuStyle}*`,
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
                case "theme": {
                    const arg = (args[0] || "").toLowerCase();
                    if (arg === "list") {
                        const page = Math.max(1, Math.min(10, Number(args[1]) || 1));
                        const slice = THEMES.slice((page - 1) * 10, page * 10);
                        await reply(`🎨 *${CONFIG.BOT_NAME} THEMES (Page ${page}/10)*\n\n` + slice.map((t) => `${t.id}. ${t.icon} ${t.name} [${t.layout}]`).join("\n"));
                        break;
                    }
                    if (arg === "default" || arg === "reset" || arg === "0") {
                        settings.themeId = 1; settings.menuStyle = "default"; saveSettings(settings);
                        const defTheme = getActiveTheme();
                        await reply(`✅ Theme reset to *default* (*#${defTheme.id} ${defTheme.name}* ${defTheme.icon})`);
                        break;
                    }
                    let chosen = arg === "random" ? THEMES[Math.floor(Math.random() * THEMES.length)] : (/^\d+$/.test(arg) ? THEMES.find((t) => t.id === Number(arg)) : null);
                    if (!chosen) { const cur = getActiveTheme(); await reply(`🎨 Current Theme: *#${cur.id} ${cur.name}* ${cur.icon}`); break; }
                    settings.themeId = chosen.id; saveSettings(settings);
                    await reply(`✅ Theme changed to *#${chosen.id} ${chosen.name}* ${chosen.icon}`);
                    break;
                }
                case "menustyle": {
                    const nextStyle = (args[0] || "").toLowerCase();
                    if (!MENU_STYLES.includes(nextStyle)) return reply(`Usage: menustyle <${MENU_STYLES.join(" | ")}>`);
                    settings.menuStyle = nextStyle; saveSettings(settings);
                    await reply(`✅ Menu style changed to *${nextStyle}*`);
                    break;
                }
                case "automenu": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: automenu on | off`);
                    settings.automenu = stateArg === "on";
                    if (!settings.automenu) { settings.themeId = 1; settings.menuStyle = "default"; }
                    saveSettings(settings);
                    await reply(settings.automenu ? "✅ AutoMenu *ON*" : "✅ AutoMenu *OFF*");
                    break;
                }
                case "ping3": {
                    const t0 = Date.now();
                    await sock.sendMessage(remoteJid, { react: { text: "🚀", key: msg.key } }).catch(() => {});
                    const ms = Date.now() - t0;
                    const t = getActiveTheme();
                    await reply(`╭───🚀 *${CONFIG.BOT_NAME} PING3*\n│ ⚡ Speed   : *${ms}ms*\n│ 🎨 Theme   : *#${t.id} ${t.name}*\n│ ⏱ Uptime  : *${formatUptime(Date.now() - startTime)}*\n│ 💾 RSS RAM : *${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB*\n╰───────────────`);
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
                    await reply(`🔄 Checking GitHub repo *${CONFIG.GITHUB_REPO_LABEL}*...`);
                    try {
                        const r = await fetch(`https://api.github.com/repos/${CONFIG.GITHUB_REPO}/commits/main`, { headers: { "User-Agent": CONFIG.BOT_NAME } });
                        if (r.ok) { const j = await r.json(); await reply(`✅ Latest commit: \`${String(j.sha || "").slice(0, 7)}\`\n📝 ${j.commit?.message || "No message"}`); }
                        else await reply(`⚠️ Repo check returned HTTP ${r.status}.`);
                    } catch (err) { await reply(`❌ Update check failed: ${err?.message || "error"}`); }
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
                case "menu": { rotateAutoMenuIfEnabled(); await sendCarouselMenu(sock, remoteJid); break; }
                case "menu2": { rotateAutoMenuIfEnabled(); await sendMenu2List(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menutable": {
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
                case "status": { await reply("📸 Status la reply karun *send*, *sent* kiva *give* pathva."); break; }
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
                case "autobgm": {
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
                    if (!buf) return reply("❌ TTS audio generate jhala nahi.");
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
                    if (!targetLang || !text) return reply("Usage: translate <lang> <text> (e.g. translate mr hello)");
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
                default: {
                    const extra = EXTRA.get(cmd);
                    if (!extra) break;
                    const out = extra.run(query);
                    await reply(out ? String(out).slice(0, 4000) : `Usage: ${dp()}${cmd} ${extra.usage}`);
                    break;
                }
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
                    if (settings.buttons) await sendPollButtons(sock, ownerJid, menuButtons(1), `🚀 ${CONFIG.BOT_NAME} - Start Menu\n👇 Tap kara`).catch(() => {});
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
 
