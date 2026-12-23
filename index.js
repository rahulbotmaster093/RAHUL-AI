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
    proto,
} from "@whiskeysockets/baileys";

// ===================== CONFIG (RAHUL AI) =====================
const CONFIG = {
    BOT_NAME: "RAHUL AI",
    OWNER_NAME: "RAHUL MASTER",
    PREFIX: ".",
    MENU_IMAGE: "https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg",
    STARTUP_IMAGE: "https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg",
    PORT: Number(process.env.PORT || 8000),
    // Session is kept strictly in environment variables (never hardcoded in source)
    SESSION_ID: String(process.env.SESSION_ID || "").trim(),
    PAIR_API_URL: String(process.env.PAIR_API_URL || "https://rahul-ai-pair.onrender.com/pair").replace(/\/+$/, ""),
    API_KEY: String(
        process.env.API_KEY ||
        process.env.SONG_API_KEY ||
        process.env.PAKIDEV_API_KEY ||
        "sk_live_49ecac3166614211d1632621bf8e796b98e8316565bc9655ba579d3715adc165"
    ).trim(),
    SETTINGS_FILE: path.join(os.tmpdir(), "rahul-ai-settings.json"),
    API_CONFIG_FILE: path.join(os.tmpdir(), "rahul-ai-apis.json"),
    API_KEY_FILE: path.join(os.tmpdir(), "rahul-ai-api-key.json"),
    CUSTOM_CMDS_FILE: path.join(os.tmpdir(), "rahul-ai-custom-cmds.json"),
    STARTUP_LOCK_FILE: path.join(os.tmpdir(), "rahul-ai-startup-once.lock"),
    STARTUP_TTL_MS: Number(process.env.STARTUP_TTL_MS || 10 * 60 * 1000), // 10 min dedup window
    AUTH_DIR: path.join(os.tmpdir(), "rahul-ai-auth"),
    EXTRA_SESSIONS_DIR: path.join(os.tmpdir(), "rahul-ai-sessions"),
};

const DEFAULT_SETTINGS = {
    autostatusview: true,
    alwaysonline: false,
    mode: "public", // "public" | "private"
    autodl: true,
    autoreact: true,
    autobgm: false,
    menuStyle: 1,
    menuSize: "default",
    buttons: false, // Prevents double menu (image/text menu + separate poll) by default
};

const AUTO_REACT_EMOJIS = ["😂", "😀", "😅", "😃", "🌹", "🌷", "💮", "🌸", "❤️", "💯", "💥"];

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

function loadSavedApiKey() {
    try {
        if (fs.existsSync(CONFIG.API_KEY_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.API_KEY_FILE, "utf8"));
            const key = String(parsed?.apiKey || "").trim();
            if (key) return key;
        }
    } catch {}
    return CONFIG.API_KEY;
}

function saveApiKey(nextKey) {
    const clean = String(nextKey || "").trim();
    CONFIG.API_KEY = clean;
    try {
        fs.writeFileSync(CONFIG.API_KEY_FILE, JSON.stringify({ apiKey: clean }, null, 2));
    } catch {}
}

// ===================== API REGISTRY & CUSTOM COMMANDS =====================
function buildDefaultApiConfig() {
    const envApi = String(
        process.env.API_BASE_URL ||
        process.env.PAKIDEV_API_URL ||
        process.env.API_URL ||
        ""
    ).trim().replace(/\/+$/, "");

    const apis = {
        pakidev: "https://api.pakidev.com/v1",
    };
    if (envApi && envApi !== apis.pakidev) {
        apis.env = envApi;
    }
    return {
        active: "pakidev",
        apis,
    };
}

function loadApiConfig() {
    const fallback = buildDefaultApiConfig();
    try {
        if (fs.existsSync(CONFIG.API_CONFIG_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.API_CONFIG_FILE, "utf8"));
            const mergedApis = {
                ...fallback.apis,
                ...(parsed?.apis && typeof parsed.apis === "object" ? parsed.apis : {}),
            };
            const active =
                parsed?.active && mergedApis[parsed.active]
                    ? parsed.active
                    : fallback.active;
            return { active, apis: mergedApis };
        }
    } catch {}
    return fallback;
}

function saveApiConfig(nextConfig) {
    try {
        fs.writeFileSync(CONFIG.API_CONFIG_FILE, JSON.stringify(nextConfig, null, 2));
    } catch {}
}

function loadCustomCommands() {
    try {
        if (fs.existsSync(CONFIG.CUSTOM_CMDS_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.CUSTOM_CMDS_FILE, "utf8"));
            if (parsed && typeof parsed === "object") return parsed;
        }
    } catch {}
    return {};
}

function saveCustomCommands(nextCmds) {
    try {
        fs.writeFileSync(CONFIG.CUSTOM_CMDS_FILE, JSON.stringify(nextCmds, null, 2));
    } catch {}
}

let settings = loadSettings();
let apiConfig = loadApiConfig();
let customCommands = loadCustomCommands();
CONFIG.API_KEY = loadSavedApiKey();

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
const processedMsgIds = new Set();
const CONFLICT_CODE = 440;
let conflictCount = 0;
let openedAt = 0;
let shuttingDown = false;

// Unlimited additional linked sockets (primary activeSock stays untouched)
const extraSockets = new Map(); // sessionHash -> { sock, reconnectTimer, sessionId }

// ===================== INLINE button.js HELPER =====================
const numberMenus = new Map(); // menu message id -> [command ids] (.btnmode off)
const pollButtons = new Map(); // poll message id -> { secret, options } (.btnmode on)

function menuButtons(page = 1) {
    const p = CONFIG.PREFIX;
    const cmd = (c, icon) => ({ id: `${p}${c}`, text: `${icon} ${p}${c}` });
    const back = { id: `${p}menu`, text: "🏠 Main Menu" };
    const flag = (k) => (settings[k] ? "ON ✅" : "OFF ❌");
    const pages = {
        1: [
            { id: `${p}menu2`, text: "🎵 Media Commands" },
            { id: `${p}menu3`, text: "🎛️ Control Commands" },
            { id: `${p}menu4`, text: "⚡ Tool Commands" },
            { id: `${p}settings`, text: "⚙️ Settings" },
            { id: `${p}allcmd`, text: "📜 All Commands List" },
        ],
        2: [
            cmd("play", "🎶"), cmd("song", "🎧"), cmd("audiomack", "🎚️"), cmd("songinfo", "ℹ️"), cmd("mp3", "🎼"),
            cmd("image", "🖼️"), cmd("pair", "🔐"), cmd("connect", "🔗"), cmd("status", "📸"), back,
        ],
        3: [
            ...TOGGLES.map(([key]) => ({ id: `toggle_${key}`, text: `${p}${key} ${flag(key)}` })),
            cmd("mode public", "🌍"), cmd("mode private", "🔒"), cmd("btnmode off", "🔢"), back,
        ],
        4: [
            cmd("ping", "🏓"), cmd("ping2", "🛰️"), cmd("alive", "💚"), cmd("uptime", "⏱️"),
            cmd("apis", "🌐"), cmd("apitest", "🧪"), cmd("sessions", "🔗"), cmd("settings", "⚙️"), back,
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
    console.log("[BUTTONS] Poll vote decrypt failed");
    return "";
}

const TOGGLES = [
    ["autostatusview", "👀 StatusView"],
    ["autodl", "📥 AutoDL"],
    ["autoreact", "😍 AutoReact"],
    ["alwaysonline", "🟢 AlwaysOnline"],
    ["autobgm", "🎵 AutoBGM"],
];

function menuSections() {
    const p = CONFIG.PREFIX;
    const row = (cmd, description) => ({ id: `${p}${cmd}`, title: `${p}${cmd}`, description });
    return [
        { title: "MENUS", rows: [
            row("menu", "Main menu"), row("menu2", "Command deck"), row("menu3", "Category menu"),
            row("menu4", "Tap menu"),
        ] },
        { title: "SETTINGS (tap = ON/OFF)", rows: [
            row("settings", "Settings panel"),
            ...TOGGLES.map(([key, label]) => ({
                id: `toggle_${key}`,
                title: `${label}: ${settings[key] ? "ON ✅" : "OFF ❌"}`,
                description: `Tap: ${settings[key] ? "OFF" : "ON"} kara`,
            })),
            row("mode public", "Sarvansathi"), row("mode private", "Fakt owner"),
            row("btnmode off", "Buttons band, number menu"),
        ] },
        { title: "MEDIA & TOOLS", rows: [
            row("play", "Song search"), row("song", "Song search"), row("audiomack", "Audiomack audio"),
            row("songinfo", "Song details"), row("mp3", "Video to MP3"), row("image", "AI image"),
            row("calc", "Math calculator"), row("shorten", "URL info/check"), row("pair", "Pairing code"),
        ] },
        { title: "API & CUSTOM", rows: [
            row("apis", "List APIs"), row("setapi", "Switch/add API"), row("delapi", "Delete API"),
            row("setkey", "Set API key"), row("apikey", "Show/set API key"), row("apitest", "Test API"),
            row("addcmd", "Add command"), row("delcmd", "Delete command"), row("listcmd", "List commands"),
            row("realod", "Reload config"),
        ] },
        { title: "SYSTEM & CONNECT", rows: [
            row("ping", "Speed"), row("ping2", "RAM / uptime"), row("alive", "Bot status"),
            row("uptime", "Runtime"), row("owner", "Owner info"), row("sessions", "Extra sessions"),
            row("connect", "Multi-session"), row("status", "send / sent / give"),
        ] },
    ];
}

const buttonJs = {
    buildSettingsButtons(cur = settings) {
        return [
            ...TOGGLES.map(([key, label]) => ({
                id: `toggle_${key}`,
                text: `${label}: ${cur[key] ? "ON ✅" : "OFF ❌"}`,
            })),
            {
                id: `${CONFIG.PREFIX}mode ${cur.mode === "public" ? "private" : "public"}`,
                text: `Mode: ${cur.mode.toUpperCase()}`,
            },
            { id: `${CONFIG.PREFIX}btnmode off`, text: "🔢 Number Menu" },
        ];
    },
    async send(sock, jid, quoted, { text = "", imageUrl = "", footer = "", buttons = [], list = false, title = "", page = 1 }) {
        const foot = footer || `${CONFIG.BOT_NAME} • ${CONFIG.OWNER_NAME}`;
        const options = list
            ? menuSections().flatMap((sec) => sec.rows.map((r) => ({ id: r.id, text: r.title })))
            : buttons;

        const fullCaption = [
            text || "",
            !settings.buttons && options.length
                ? `*Ya message la reply karun number pathva:*\n${options.slice(0, 15).map((o, i) => `${i + 1}. ${o.text}`).join("\n")}`
                : "",
            `_${foot}_`,
        ].filter(Boolean).join("\n\n");

        const opts = quoted ? { quoted } : undefined;
        let sent;

        // If buttons mode is explicitly ON for poll-only calls (text === ""), send poll only.
        if (settings.buttons && !text && (list || buttons.length)) {
            const heading = title || `${CONFIG.BOT_NAME} Quick Actions`;
            sent = await sendPollButtons(sock, jid, list ? menuButtons(page) : buttons, heading.slice(0, 255));
        } else {
            if (imageUrl) {
                try {
                    sent = await sock.sendMessage(jid, { image: { url: imageUrl }, caption: fullCaption }, opts);
                } catch (err) {
                    console.log("[MEDIA] Image send failed, sending text:", err?.message || err);
                }
            }
            if (!sent) {
                sent = await sock.sendMessage(jid, { text: fullCaption }, opts);
            }
        }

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
        if (lastSent && Date.now() - lastSent < CONFIG.STARTUP_TTL_MS) {
            return false;
        }
        existing[key] = Date.now();
        fs.writeFileSync(CONFIG.STARTUP_LOCK_FILE, JSON.stringify(existing));
        return true;
    } catch {
        return true;
    }
}

// ===================== LED EDGE LIGHTING BANNER LOGS =====================
const LED_PALETTE = [
    "\x1b[38;5;196m",
    "\x1b[38;5;208m",
    "\x1b[38;5;226m",
    "\x1b[38;5;46m",
    "\x1b[38;5;51m",
    "\x1b[38;5;21m",
    "\x1b[38;5;129m",
    "\x1b[38;5;201m",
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
        `${c3}${BOLD}║  ${c1}██╔══██╗██╔══██║██║  ██║██║   ██║██║     ██╔══██║██║${c3}  ║${RESET}`,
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
            res.end(
                JSON.stringify({
                    status: "ok",
                    healthy: true,
                    bot: CONFIG.BOT_NAME,
                    owner: CONFIG.OWNER_NAME,
                    connected: isConnected,
                    extraSessions: extraSockets.size,
                    activeApi: apiConfig.active,
                    apiCount: Object.keys(apiConfig.apis || {}).length,
                    customCmdCount: Object.keys(customCommands || {}).length,
                    reconnectAttempts,
                    uptimeSec: Math.floor((Date.now() - startTime) / 1000),
                })
            );
            return;
        }
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end("OK");
    });

    server.on("error", (err) => {
        console.log("[HEALTH] Server error:", err?.message || err);
    });

    server.listen(CONFIG.PORT, "0.0.0.0", () => {
        console.log(`[HEALTH] Listening on port ${CONFIG.PORT}`);
    });
}

// ===================== HELPERS =====================
function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
}

function normalizeJid(jid = "") {
    if (!jid) return "";
    if (jid.endsWith("@lid")) return jid;
    try {
        return jidNormalizedUser(jid);
    } catch {
        return jid;
    }
}

function extractText(msg) {
    let m = msg?.message;
    if (!m) return "";
    for (let i = 0; i < 4; i++) {
        const inner =
            m.ephemeralMessage?.message ||
            m.viewOnceMessage?.message ||
            m.viewOnceMessageV2?.message ||
            m.documentWithCaptionMessage?.message;
        if (!inner) break;
        m = inner;
    }

    let nativeId = "";
    const nativeJson = m.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
    if (nativeJson) {
        try {
            nativeId = JSON.parse(nativeJson)?.id || "";
        } catch {}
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

function formatUptime(ms) {
    const sec = Math.floor(ms / 1000);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}h ${m}m ${s}s`;
}

function safeEvalMath(expr = "") {
    const clean = String(expr).replace(/[^0-9+\-*/().%\s]/g, "").trim();
    if (!clean) return null;
    try {
        const fn = new Function(`"use strict"; return (${clean});`);
        const val = fn();
        return typeof val === "number" && Number.isFinite(val) ? val : null;
    } catch {
        return null;
    }
}

function convertVideoToMp3(inputBuffer) {
    return new Promise((resolve) => {
        const tmpIn = path.join(os.tmpdir(), `rahul-in-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`);
        const tmpOut = path.join(os.tmpdir(), `rahul-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);

        const proc = spawn("ffmpeg", [
            "-y",
            "-i", tmpIn,
            "-vn",
            "-acodec", "libmp3lame",
            "-ab", "128k",
            tmpOut,
        ]);

        proc.on("error", () => {
            try { fs.unlinkSync(tmpIn); } catch {}
            resolve(null);
        });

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

function convertAudioBufferToMp3(inputBuffer) {
    return new Promise((resolve) => {
        const tmpIn = path.join(os.tmpdir(), `rahul-aud-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`);
        const tmpOut = path.join(os.tmpdir(), `rahul-aud-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);

        const proc = spawn("ffmpeg", [
            "-y",
            "-i", tmpIn,
            "-vn",
            "-acodec", "libmp3lame",
            "-ab", "128k",
            tmpOut,
        ]);

        proc.on("error", () => {
            try { fs.unlinkSync(tmpIn); } catch {}
            resolve(null);
        });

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

function isApiKeyToken(str = "") {
    return /^(sk_|pk_|rk_|ak_|live_|test_)[A-Za-z0-9_-]{12,}$/i.test(String(str || "").trim());
}

function maskApiKey(key = "") {
    const k = String(key || "").trim();
    if (!k) return "NONE";
    if (k.length <= 10) return `${k.slice(0, 3)}***`;
    return `${k.slice(0, 8)}...${k.slice(-4)}`;
}

function getApiAuthHeaders() {
    const key = String(CONFIG.API_KEY || "").trim();
    if (!key) return {};
    return {
        Authorization: `Bearer ${key}`,
        "x-api-key": key,
    };
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 10000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            headers: {
                Accept: "application/json, text/plain, */*",
                "User-Agent": "Mozilla/5.0 (compatible; RahulAI/1.0)",
                ...getApiAuthHeaders(),
                ...(options.headers || {}),
            },
            ...options,
            signal: controller.signal,
        });
        if (!res.ok) return null;
        const text = await res.text();
        if (!text) return null;
        try {
            return JSON.parse(text);
        } catch {
            const match = text.match(/https?:\/\/[^\s"'<>]+(?:\.(?:mp3|m4a|ogg|opus|aac|wav)|\/stream|\/download)[^\s"'<>]*/i);
            return match ? { audioUrl: match[0] } : null;
        }
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function pickAudioUrlFromPayload(data) {
    if (!data) return "";
    if (typeof data === "string") {
        if (/^https?:\/\//i.test(data) && !/youtube\.com\/watch|youtu\.be\//i.test(data)) {
            return data;
        }
        return "";
    }
    if (typeof data !== "object") return "";

    const candidates = [
        data.audio,
        data.audioUrl,
        data.audio_url,
        data.mp3,
        data.mp3Url,
        data.mp3_url,
        data.download,
        data.downloadUrl,
        data.download_url,
        data.stream,
        data.streamUrl,
        data.stream_url,
        data.url,
        data.link,
        data.data?.audio,
        data.data?.audioUrl,
        data.data?.audio_url,
        data.data?.mp3,
        data.data?.download,
        data.data?.downloadUrl,
        data.data?.stream,
        data.data?.url,
        data.result?.audio,
        data.result?.audioUrl,
        data.result?.audio_url,
        data.result?.mp3,
        data.result?.download,
        data.result?.downloadUrl,
        data.result?.url,
    ];
    for (const c of candidates) {
        if (typeof c === "string" && /^https?:\/\//i.test(c) && !/youtube\.com\/watch|youtu\.be\//i.test(c)) {
            return c;
        }
    }
    const arrays = [data.audioStreams, data.adaptiveFormats, data.formats, data.data?.formats, data.result?.formats];
    for (const arr of arrays) {
        if (!Array.isArray(arr)) continue;
        const best = arr.find(
            (s) =>
                typeof s?.url === "string" &&
                /^https?:\/\//i.test(s.url) &&
                (!s.mimeType || /audio/i.test(s.mimeType))
        );
        if (best?.url) return best.url;
    }
    return "";
}

function getOrderedApiBases() {
    const entries = Object.entries(apiConfig.apis || {});
    const activeUrl = String(apiConfig.apis?.[apiConfig.active] || "").trim().replace(/\/+$/, "");
    const ordered = [];
    if (activeUrl) ordered.push(activeUrl);
    for (const [, val] of entries) {
        const clean = String(val || "").trim().replace(/\/+$/, "");
        if (clean && !ordered.includes(clean)) ordered.push(clean);
    }
    if (!ordered.includes("https://api.pakidev.com/v1")) {
        ordered.push("https://api.pakidev.com/v1");
    }
    return ordered;
}

async function resolveAudiomackUrl(audiomackUrl) {
    const apiBases = getOrderedApiBases();
    const keyParam = CONFIG.API_KEY ? `&apiKey=${encodeURIComponent(CONFIG.API_KEY)}` : "";

    for (const base of apiBases) {
        const json = await fetchJsonWithTimeout(
            `${base}/audiomack?url=${encodeURIComponent(audiomackUrl)}${keyParam}`,
            {},
            10000
        );
        if (!json) continue;
        const audioUrl = pickAudioUrlFromPayload(json);
        const title = json.title || json.data?.title || json.result?.title || "Audiomack Track";
        const thumbnail = json.thumbnail || json.data?.thumbnail || json.result?.thumbnail || "";
        if (audioUrl) {
            return { title, watchUrl: audiomackUrl, thumbnail, audioUrl };
        }
    }
    return null;
}

async function searchAndResolveSong(query) {
    const cleanQuery = String(query || "").trim();
    if (/https?:\/\/(?:www\.)?audiomack\.com\//i.test(cleanQuery)) {
        const direct = await resolveAudiomackUrl(cleanQuery);
        if (direct) return direct;
    }

    const apiBases = getOrderedApiBases();
    const envSongApi = String(process.env.SONG_API_URL || process.env.AUDIO_API_URL || "").trim().replace(/\/+$/, "");
    const keyParam = CONFIG.API_KEY ? `&apiKey=${encodeURIComponent(CONFIG.API_KEY)}` : "";

    const candidateUrls = [
        envSongApi ? `${envSongApi}${envSongApi.includes("?") ? "&" : "?"}q=${encodeURIComponent(cleanQuery)}${keyParam}` : "",
        ...apiBases.flatMap((base) => [
            `${base}/play?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/song?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/audiomack?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/ytmp3?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/download/ytmp3?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/audio?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
            `${base}/search?q=${encodeURIComponent(cleanQuery)}${keyParam}`,
        ]),
        `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(cleanQuery)}&filter=videos`,
        `https://invidious.nerdvpn.de/api/v1/search?q=${encodeURIComponent(cleanQuery)}&type=video`,
        `https://yt-search-api.vercel.app/api?q=${encodeURIComponent(cleanQuery)}`,
    ].filter(Boolean);

    let title = cleanQuery;
    let watchUrl = "";
    let thumbnail = "";
    let audioUrl = "";

    for (const url of candidateUrls) {
        const json = await fetchJsonWithTimeout(url, {}, 9000);
        if (!json) continue;

        const directAudio = pickAudioUrlFromPayload(json);
        if (directAudio) {
            audioUrl = directAudio;
            title = json.title || json.data?.title || json.result?.title || title;
            thumbnail = json.thumbnail || json.data?.thumbnail || json.result?.thumbnail || thumbnail;
            break;
        }

        const list = Array.isArray(json)
            ? json
            : Array.isArray(json.items)
            ? json.items
            : Array.isArray(json.results)
            ? json.results
            : Array.isArray(json.data)
            ? json.data
            : [];
        const top = list[0];
        if (top) {
            title = top.title || title;
            thumbnail = top.thumbnail || top.videoThumbnails?.[0]?.url || top.thumbnails?.[0]?.url || thumbnail;
            const rawHref = top.url || top.href || top.videoId || "";
            if (/^[A-Za-z0-9_-]{11}$/.test(rawHref)) {
                watchUrl = `https://www.youtube.com/watch?v=${rawHref}`;
            } else {
                watchUrl = /^https?:\/\//i.test(rawHref)
                    ? rawHref
                    : rawHref
                    ? `https://www.youtube.com${rawHref.startsWith("/") ? "" : "/"}${rawHref}`
                    : "";
            }
            const streamCandidate = pickAudioUrlFromPayload(top);
            if (streamCandidate) {
                audioUrl = streamCandidate;
                break;
            }
        }
    }

    if (!audioUrl && watchUrl && /audiomack\.com/i.test(watchUrl)) {
        const am = await resolveAudiomackUrl(watchUrl);
        if (am?.audioUrl) return am;
    }

    if (!audioUrl && watchUrl) {
        for (const base of apiBases) {
            const resolved = await fetchJsonWithTimeout(
                `${base}/ytmp3?url=${encodeURIComponent(watchUrl)}${keyParam}`,
                {},
                9000
            );
            audioUrl = pickAudioUrlFromPayload(resolved);
            if (audioUrl) break;
        }
    }

    if (!audioUrl && watchUrl) {
        const cobaltJson = await fetchJsonWithTimeout(
            "https://api.cobalt.tools/",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({ url: watchUrl, downloadMode: "audio", audioFormat: "mp3" }),
            },
            10000
        );
        audioUrl = pickAudioUrlFromPayload(cobaltJson);
    }

    if (!audioUrl && watchUrl) {
        const videoIdMatch = watchUrl.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
        if (videoIdMatch) {
            const streamsJson = await fetchJsonWithTimeout(
                `https://pipedapi.kavin.rocks/streams/${videoIdMatch[1]}`,
                {},
                9000
            );
            audioUrl = pickAudioUrlFromPayload(streamsJson);
        }
    }

    return { title, watchUrl, thumbnail, audioUrl };
}

async function markStatusViewed(sock, msg) {
    const key = msg?.key;
    if (!key?.id) return;
    if (viewedStatusIds.has(key.id)) return;

    const participant = normalizeJid(key.participant || msg.participant || "");
    const statusKey = {
        remoteJid: "status@broadcast",
        id: key.id,
        fromMe: Boolean(key.fromMe),
        ...(participant ? { participant } : {}),
    };

    try {
        await sock.readMessages([statusKey]);
    } catch {}

    if (typeof sock.sendReadReceipt === "function" && participant) {
        try {
            await sock.sendReadReceipt("status@broadcast", participant, [key.id]);
        } catch {}
    }

    viewedStatusIds.add(key.id);
    if (viewedStatusIds.size > 5000) {
        const first = viewedStatusIds.values().next().value;
        viewedStatusIds.delete(first);
    }
}

// ===================== SESSION LOADER (ISOLATED PER SESSION) =====================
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
            await activeSock.sendMessage(notifyJid, {
                text: "❌ Session hydrate nahi zala. `RAHUL-AI~...` format check kara.",
            }, replyMsg ? { quoted: replyMsg } : undefined).catch(() => {});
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
    try {
        ({ version } = await fetchLatestBaileysVersion());
    } catch {}

    const subSock = makeWASocket({
        ...(version ? { version } : {}),
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger),
        },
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
            console.log(`[MULTI-CONNECT] Extra session online: ${sessionHash}`);
            if (notifyJid && activeSock) {
                await buttonJs.send(activeSock, notifyJid, replyMsg, {
                    text: `✅ *${CONFIG.BOT_NAME} EXTRA SESSION CONNECTED*\n🔑 ID: \`${sessionHash}\`\n🛡️ Primary owner session safe aahe!`,
                    buttons: [
                        { id: "cmd_ping", text: "🏓 Ping" },
                        { id: "cmd_settings", text: "⚙️ Settings" },
                    ],
                }).catch(() => {});
            }
        }
        if (connection === "close") {
            const code =
                lastDisconnect?.error?.output?.statusCode ??
                lastDisconnect?.error?.statusCode ??
                null;
            if (code === DisconnectReason.loggedOut || code === 401) {
                extraSockets.delete(sessionHash);
                return;
            }
            if (shuttingDown) return;
            entry.reconnectTimer = setTimeout(() => {
                startExtraSession(sessionId, sessionHash).catch(() => {});
            }, code === CONFLICT_CODE ? 120000 : 5000);
        }
    });

    attachMessageHandlers(subSock, { isExtra: true });
    return true;
}

async function connectWithSessionId(sock, remoteJid, msg, rawSessionId) {
    const cleanSid = String(rawSessionId || "").trim();
    if (!cleanSid) {
        return buttonJs.send(sock, remoteJid, msg, {
            text: "❌ Session ID empty aahe.\nUse: `rahulaiconnect=RAHUL-AI~...`",
            buttons: [{ id: "cmd_menu", text: "📋 Menu" }],
        });
    }

    if (!CONFIG.SESSION_ID) {
        CONFIG.SESSION_ID = cleanSid;
        process.env.SESSION_ID = cleanSid;
        startupSentGlobal = false;
        await hydrateSessionIntoDir(cleanSid, CONFIG.AUTH_DIR, true);
        await sock.sendMessage(remoteJid, {
            text: `✅ *${CONFIG.BOT_NAME} PRIMARY CONNECTED*`,
        }, { quoted: msg });
        startBot().catch(() => {});
        return;
    }

    if (cleanSid === CONFIG.SESSION_ID) {
        await sock.sendMessage(remoteJid, {
            text: "✅ Hi session aadhich connected aahe.",
        }, { quoted: msg });
        return;
    }

    const sessionHash = crypto.createHash("sha256").update(cleanSid).digest("hex").slice(0, 12);
    await sock.sendMessage(remoteJid, {
        text: `⚡ *${CONFIG.BOT_NAME} MULTI-CONNECT*\nPrimary session safe theun navin session (\`${sessionHash}\`) connect hotoy...`,
    }, { quoted: msg });

    await startExtraSession(cleanSid, sessionHash, remoteJid, msg);
}

// ===================== NEW STYLISH MENUS (.menu, .menu2, .menu3 & .menu4) =====================
const knownUsers = new Set();

function box(title, lines) {
    return [`╭───❖ *${title}*`, ...lines.map((l) => `│ ${l}`), `╰──────────────❖`].join("\n");
}

function banner(subtitle) {
    return `╔══════════════════╗\n      ⚡ *${CONFIG.BOT_NAME}* ⚡\n╚══════════════════╝\n_${subtitle}_`;
}

function cmds(list) {
    return list.map((c) => `➤ ${CONFIG.PREFIX}${c}`);
}

async function sendTableMenu(_sock, _jid, _userName) {
    return false;
}

function buildMenu() {
    return [
        banner("Main Menu"),
        box("BOT INFO", [
            `👑 Owner : ${CONFIG.OWNER_NAME}`,
            `⏱ Uptime : ${formatUptime(Date.now() - startTime)}`,
            `📶 Mode : ${settings.mode.toUpperCase()}`,
            `🔗 Sessions : ${extraSockets.size}`,
            `🌐 API : ${apiConfig.active}`,
            `🔑 Key : ${maskApiKey(CONFIG.API_KEY)}`,
        ]),
        box("🏠 MAIN", cmds(["menu", "menu2", "menu3", "menu4", "settings", "mode", "ping", "ping2", "alive", "uptime", "owner", "sessions"])),
        box("🎛️ TOGGLES", cmds(["autostatusview", "alwaysonline", "autodl", "autoreact", "autobgm", "btnmode"])),
        box("🎵 MEDIA & TOOLS", cmds(["play", "song", "audiomack", "songinfo", "mp3", "image", "calc", "shorten", "pair"])),
        box("🔌 API & CMD", cmds(["apis", "setapi", "delapi", "setkey", "apikey", "apitest", "addcmd", "delcmd", "listcmd", "realod"])),
        box("🔗 CONNECT", [...cmds(["connect <SID>"]), "➤ rahulaiconnect=<SID>"]),
        box("📸 STATUS REPLY", ["➤ send  ➤ sent  ➤ give"]),
    ].join("\n\n");
}

function buildMenu2() {
    const p = CONFIG.PREFIX;
    const guide = (title, items) => box(title, items.map(([c, d]) => `*${p}${c}*\n│    ↳ _${d}_`));
    return [
        banner("Command Guide"),
        guide("GENERAL", [
            ["menu / menu2 / menu3 / menu4", "Command menus"],
            ["settings", "Live ON/OFF buttons"],
            ["ping / ping2 / alive / uptime / owner", "Diagnostics & info"],
            ["sessions", "Extra linked sessions"],
            ["mode public|private", "Access mode"],
            ["btnmode on|off", "Buttons or numbers"],
        ]),
        guide("AUTOMATION", [
            ["autostatusview on|off", "Auto view"],
            ["alwaysonline on|off", "Keep online"],
            ["autodl on|off", "Chat downloader"],
            ["autoreact on|off", "Auto reactions"],
            ["autobgm on|off", "Auto BGM"],
        ]),
        guide("API & CUSTOM", [
            ["apis", "Configured APIs list"],
            ["setapi <name|url> [key]", "Switch/add API or set key"],
            ["delapi <name>", "Remove saved API"],
            ["setkey / apikey <key>", "Set or view API key"],
            ["apitest [name|url]", "Test API latency"],
            ["addcmd <name> <reply>", "Add custom command"],
            ["delcmd <name>", "Delete custom command"],
            ["listcmd", "Show custom commands"],
            ["realod", "Reload config & cmds"],
        ]),
        guide("MEDIA, TOOLS & CONNECT", [
            ["play / song <q|url>", "Search & play music"],
            ["audiomack <url>", "Audiomack audio download"],
            ["songinfo <q>", "Song details"],
            ["mp3", "Video to MP3"],
            ["image <prompt>", "AI image"],
            ["calc <expr>", "Math calculator"],
            ["shorten <url>", "URL headers/status check"],
            ["pair <num>", "Pairing code"],
            ["connect <SID>", "Multi-session connect"],
        ]),
    ].join("\n\n");
}

function buildMenu3(userName) {
    const mb = (b) => Math.round(b / 1024 / 1024);
    return [
        banner("Categories"),
        box("DASHBOARD", [
            `🙋 User : ${userName}`,
            `👑 Owner : ${CONFIG.OWNER_NAME}`,
            `💾 Free RAM : ${mb(os.freemem())} / ${mb(os.totalmem())} MB`,
            `👥 Users : ${knownUsers.size}`,
        ]),
        box("GENERAL", ["menu • menu2 • menu3 • menu4 • alive • uptime • owner • sessions"]),
        box("SETTINGS", ["settings • mode • btnmode", "autostatusview • alwaysonline", "autodl • autoreact • autobgm"]),
        box("API & CMD", ["apis • setapi • delapi • setkey • apikey • apitest", "addcmd • delcmd • listcmd • realod"]),
        box("SYSTEM", ["ping • ping2"]),
        box("SEARCH & TOOLS", ["play • song • audiomack • songinfo • image • calc • shorten"]),
        box("EDIT", ["mp3"]),
        box("CONNECT", ["pair • connect", "rahulaiconnect="]),
        box("STATUS", ["send • sent • give"]),
        `_Prefix: ${CONFIG.PREFIX} · send/sent/give la prefix nako._`,
    ].join("\n\n");
}

function buildMenu4() {
    return [
        banner("Quick Menu"),
        box("HELLO 👋", [
            "Khalcha button tap kara",
            "ani command chalva.",
            `📶 ${settings.mode.toUpperCase()} · ⏱ ${formatUptime(Date.now() - startTime)}`,
        ]),
    ].join("\n\n");
}

function menuTitle(page) {
    const name = { 1: "🏠 Main Menu", 2: "🎵 Media Commands", 3: "🎛️ Control Commands", 4: "⚡ Tool Commands" }[page];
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
    return [
        banner("Live Settings"),
        box("STATUS", [
            `📶 Mode : *${settings.mode.toUpperCase()}*`,
            `🔗 Sessions : *${extraSockets.size}*`,
            `🌐 Active API : *${apiConfig.active}*`,
            `🔑 API Key : *${maskApiKey(CONFIG.API_KEY)}*`,
        ]),
        box("TOGGLES", TOGGLES.map(([key, label]) => `${label} : *${flag(settings[key])}*`)),
        `👇 _ON/OFF sathi khali tap kara_`,
    ].join("\n\n");
}

// ===================== AUTODL HELPER =====================
function extractFirstUrl(text = "") {
    const m = text.match(/https?:\/\/[^\s]+/i);
    return m ? m[0].replace(/[)>\].,]+$/, "") : null;
}

async function fetchMediaFromUrl(url) {
    const endpoints = [
        process.env.AUTODL_API,
        "https://api.cobalt.tools/",
    ].filter(Boolean);

    for (const api of endpoints) {
        try {
            const res = await fetch(api, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({ url, videoQuality: "720" }),
            });
            if (res.ok) {
                const data = await res.json();
                const mediaUrl = data?.url || data?.picker?.[0]?.url;
                if (mediaUrl) {
                    const mediaRes = await fetch(mediaUrl);
                    if (mediaRes.ok) {
                        const buf = Buffer.from(await mediaRes.arrayBuffer());
                        return { buffer: buf, isAudio: false };
                    }
                }
            }
        } catch {}
    }
    return null;
}

// ===================== RECONNECT & KEEPALIVE =====================
function scheduleReconnect(reasonCode) {
    if (reconnectTimer || shuttingDown) return;
    reconnectAttempts += 1;
    let delayMs = Math.min(2000 * Math.pow(1.5, Math.min(reconnectAttempts - 1, 5)), 15000);
    if (reasonCode === CONFLICT_CODE) {
        conflictCount += 1;
        delayMs = Math.min(30000 * conflictCount, 300000);
        console.log(`[${CONFIG.BOT_NAME}] 440: Hi SESSION_ID dusrikade pan chalu aahe (juna deploy / dusra server / PC). Te band kara.`);
    }
    console.log(`[${CONFIG.BOT_NAME}] Reconnecting in ${Math.round(delayMs / 1000)}s (code: ${reasonCode}, attempt: ${reconnectAttempts})`);
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        startBot().catch((err) => {
            console.log("[RECONNECT] Failed:", err?.message || err);
            scheduleReconnect("retry");
        });
    }, delayMs);
}

function startKeepAlive() {
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    keepAliveTimer = setInterval(() => {
        if (isConnected && activeSock && settings.alwaysonline) {
            activeSock.sendPresenceUpdate("available").catch(() => {});
        }
    }, 45000);
}

// ===================== SHARED MESSAGE HANDLERS =====================
function attachMessageHandlers(sock, { isExtra = false } = {}) {
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (!Array.isArray(messages) || messages.length === 0) return;

        for (let msg of messages) {
            if (!msg?.message) continue;

            const msgId = msg.key?.id;
            if (msgId) {
                const dedupKey = `${isExtra ? "ex" : "pr"}:${msg.key.remoteJid || ""}:${msgId}:${msg.message.pollUpdateMessage ? "poll" : "msg"}`;
                if (processedMsgIds.has(dedupKey)) continue;
                processedMsgIds.add(dedupKey);
                if (processedMsgIds.size > 5000) {
                    const first = processedMsgIds.values().next().value;
                    processedMsgIds.delete(first);
                }
            }

            const remoteJid = msg.key.remoteJid || "";
            const isStatus = remoteJid === "status@broadcast";

            // 1) Auto Status View
            if (isStatus) {
                if (settings.autostatusview) {
                    await markStatusViewed(sock, msg);
                }
                continue;
            }

            if (type !== "notify") continue;

            // Poll tap = button click: treat it like a typed command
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
            const quotedId = msg.message?.extendedTextMessage?.contextInfo?.stanzaId;
            if (/^\d{1,2}$/.test(rawBody) && numberMenus.has(quotedId)) {
                rawBody = numberMenus.get(quotedId)[Number(rawBody) - 1] || rawBody;
            }
            if (!msg.key.fromMe) knownUsers.add(senderJid);

            // Button toggle handler (ON/OFF in settings)
            const toggleMap = {
                toggle_autostatusview: "autostatusview",
                toggle_autodl: "autodl",
                toggle_autoreact: "autoreact",
                toggle_alwaysonline: "alwaysonline",
                toggle_autobgm: "autobgm",
            };
            if (toggleMap[rawBody]) {
                if (settings.mode === "private" && !msg.key.fromMe && !isExtra) continue;
                const key = toggleMap[rawBody];
                settings[key] = !settings[key];
                saveSettings(settings);
                if (key === "alwaysonline") {
                    await sock.sendPresenceUpdate(settings.alwaysonline ? "available" : "unavailable").catch(() => {});
                }
                const label = TOGGLES.find(([k]) => k === key)[1];
                await sendSettings(sock, remoteJid, msg, `${label}: ${settings[key] ? "ON ✅" : "OFF ❌"}`);
                continue;
            }

            // Button ID fallback to command
            const buttonMap = {
                cmd_menu: `${CONFIG.PREFIX}menu`,
                cmd_menu2: `${CONFIG.PREFIX}menu2`,
                cmd_ping: `${CONFIG.PREFIX}ping`,
                cmd_ping2: `${CONFIG.PREFIX}ping2`,
                cmd_menu3: `${CONFIG.PREFIX}menu3`,
                cmd_settings: `${CONFIG.PREFIX}settings`,
                cmd_menu4: `${CONFIG.PREFIX}menu4`,
            };
            const body = buttonMap[rawBody] || rawBody;

            if (settings.alwaysonline) {
                sock.sendPresenceUpdate("available").catch(() => {});
            }

            // 2) Auto React
            if (settings.autoreact && !msg.key.fromMe && !isTap) {
                const pick = AUTO_REACT_EMOJIS[Math.floor(Math.random() * AUTO_REACT_EMOJIS.length)];
                sock.sendMessage(remoteJid, { react: { text: pick, key: msg.key } }).catch(() => {});
            }

            // 2b) Direct WhatsApp Auto-Connect: rahulaiconnect=<SESSION_ID>
            const directConnectMatch = body.match(/^rahulaiconnect\s*=\s*(.+)$/i);
            if (directConnectMatch) {
                const botJid = normalizeJid(sock.user?.id || "");
                const isOwner = msg.key.fromMe || senderJid === botJid;
                if (settings.mode === "private" && !isOwner) continue;
                await connectWithSessionId(sock, remoteJid, msg, directConnectMatch[1]);
                continue;
            }

            // 3) Status Reply Media Sender ("send", "sent", "give")
            const quotedStatus = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const isReplyToStatus =
                Boolean(quotedStatus) &&
                (msg.message?.extendedTextMessage?.contextInfo?.remoteJid === "status@broadcast" ||
                    Boolean(quotedStatus.videoMessage || quotedStatus.imageMessage));

            if (isReplyToStatus && /^(send|sent|give)$/i.test(body.trim())) {
                try {
                    if (quotedStatus.videoMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.videoMessage, "video");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const videoBuf = Buffer.concat(chunks);

                        await sock.sendMessage(remoteJid, { video: videoBuf }, { quoted: msg });

                        const mp3Buf = await convertVideoToMp3(videoBuf);
                        if (mp3Buf) {
                            await sock.sendMessage(remoteJid, {
                                audio: mp3Buf,
                                mimetype: "audio/mpeg",
                                ptt: false,
                            }, { quoted: msg });
                        }
                    } else if (quotedStatus.imageMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.imageMessage, "image");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const imgBuf = Buffer.concat(chunks);

                        await sock.sendMessage(remoteJid, { image: imgBuf }, { quoted: msg });
                    }
                } catch (err) {
                    await sock.sendMessage(remoteJid, {
                        text: `❌ Status media send failed: ${err?.message || "error"}`,
                    }, { quoted: msg }).catch(() => {});
                }
                continue;
            }

            // 4) Auto BGM
            if (settings.autobgm && !body.startsWith(CONFIG.PREFIX) && !msg.key.fromMe) {
                if (Math.random() < 0.15) {
                    await sock.sendMessage(remoteJid, { text: `🎵 *${CONFIG.BOT_NAME}* AutoBGM active!` }).catch(() => {});
                }
            }

            // 5) AutoDL (chat only)
            if (settings.autodl && !body.startsWith(CONFIG.PREFIX)) {
                const url = extractFirstUrl(body);
                if (url && /(instagram\.com|fb\.watch|facebook\.com|youtu\.be|youtube\.com|tiktok\.com|twitter\.com|x\.com)/i.test(url)) {
                    try {
                        const media = await fetchMediaFromUrl(url);
                        if (media?.buffer) {
                            await sock.sendMessage(remoteJid, {
                                video: media.buffer,
                                caption: `📥 *${CONFIG.BOT_NAME}* AutoDL`,
                            }, { quoted: msg });

                            const mp3Buf = await convertVideoToMp3(media.buffer);
                            if (mp3Buf) {
                                await sock.sendMessage(remoteJid, {
                                    audio: mp3Buf,
                                    mimetype: "audio/mpeg",
                                }, { quoted: msg });
                            }
                        }
                    } catch {}
                }
            }

            // 6) Prefix Commands
            if (!body.startsWith(CONFIG.PREFIX)) continue;

            const botJid = normalizeJid(sock.user?.id || "");
            const isOwner = msg.key.fromMe || senderJid === botJid || isExtra;
            if (settings.mode === "private" && !isOwner) return;

            const withoutPrefix = body.slice(CONFIG.PREFIX.length).trim();
            const [cmdRaw, ...args] = withoutPrefix.split(/\s+/);
            let cmd = (cmdRaw || "").toLowerCase();
            if (cmd === "menu" && /^[234]$/.test(args[0] || "")) cmd += args[0];
            const query = args.join(" ").trim();

            const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

            switch (cmd) {
                case "calc": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}calc 125 * 4 + 10`);
                    const res = safeEvalMath(query);
                    if (res === null) return reply("❌ Invalid math expression.");
                    await reply(`🧮 *CALC*\n• Expr: \`${query}\`\n• Result: *${res}*`);
                    break;
                }

                case "shorten": {
                    const targetUrl = extractFirstUrl(query);
                    if (!targetUrl) return reply(`Usage: ${CONFIG.PREFIX}shorten https://example.com`);
                    try {
                        const r = await fetch(targetUrl, { redirect: "follow" });
                        await reply(`🔗 *URL CHECK*\n• Final URL: ${r.url}\n• Status: *${r.status}*`);
                    } catch (err) {
                        await reply(`❌ URL check failed: ${err?.message || "error"}`);
                    }
                    break;
                }

                case "apis": {
                    const entries = Object.entries(apiConfig.apis || {});
                    const listText = entries.length
                        ? entries.map(([k, v]) => `${k === apiConfig.active ? "✅" : "•"} *${k}*: ${v}`).join("\n")
                        : "No APIs configured.";
                    await reply(`🌐 *${CONFIG.BOT_NAME} APIs*\nActive: *${apiConfig.active}*\nKey: *${maskApiKey(CONFIG.API_KEY)}*\n\n${listText}`);
                    break;
                }

                case "setkey":
                case "apikey": {
                    if (!query) {
                        return reply(`🔑 Active API Key: *${maskApiKey(CONFIG.API_KEY)}*\nUsage: ${CONFIG.PREFIX}${cmd} <sk_live_...>`);
                    }
                    const cleanKey = query.replace(/^env:[A-Z0-9_]+\s+/i, "").trim();
                    saveApiKey(cleanKey);
                    await reply(`✅ API Key updated & saved: *${maskApiKey(cleanKey)}*`);
                    break;
                }

                case "setapi": {
                    if (!query) {
                        return reply(
                            `Usage:\n• ${CONFIG.PREFIX}setapi <name|url>\n• ${CONFIG.PREFIX}setapi <name> <url> [key]\n• ${CONFIG.PREFIX}setapi <sk_live_...>`
                        );
                    }
                    const parts = query.split(/\s+/);
                    const first = parts[0];
                    const second = parts.slice(1).join(" ").trim();

                    if (isApiKeyToken(first) && !second) {
                        saveApiKey(first);
                        return reply(`✅ API Key saved: *${maskApiKey(first)}*\nActive API: *${apiConfig.active}*`);
                    }

                    if (/^https?:\/\//i.test(first)) {
                        const url = first.replace(/\/+$/, "");
                        const restParts = second.split(/\s+/).filter(Boolean);
                        const maybeKey = restParts.find((p) => isApiKeyToken(p));
                        const name = restParts.find((p) => !isApiKeyToken(p) && !/^env:/i.test(p)) || "custom";
                        if (maybeKey) saveApiKey(maybeKey);
                        apiConfig.apis[name] = url;
                        apiConfig.active = name;
                        saveApiConfig(apiConfig);
                        return reply(`✅ Active API set to *${name}*:\n${url}${maybeKey ? `\n🔑 Key: *${maskApiKey(maybeKey)}*` : ""}`);
                    }

                    if (second && /^https?:\/\//i.test(second.split(/\s+/)[0])) {
                        const name = first.toLowerCase();
                        const restParts = second.split(/\s+/).filter(Boolean);
                        const url = restParts[0].replace(/\/+$/, "");
                        const maybeKey = restParts.slice(1).find((p) => isApiKeyToken(p));
                        if (maybeKey) saveApiKey(maybeKey);
                        apiConfig.apis[name] = url;
                        apiConfig.active = name;
                        saveApiConfig(apiConfig);
                        return reply(`✅ Added & switched to *${name}*:\n${url}${maybeKey ? `\n🔑 Key: *${maskApiKey(maybeKey)}*` : ""}`);
                    }

                    const key = first.toLowerCase();
                    if (!apiConfig.apis[key]) {
                        return reply(`❌ API *${key}* sapadla nahi. Use: ${CONFIG.PREFIX}setapi ${key} https://...`);
                    }
                    apiConfig.active = key;
                    saveApiConfig(apiConfig);
                    await reply(`✅ Active API switched to *${key}*:\n${apiConfig.apis[key]}`);
                    break;
                }

                case "delapi": {
                    const key = (query || "").toLowerCase().trim();
                    if (!key) return reply(`Usage: ${CONFIG.PREFIX}delapi <name>`);
                    if (!apiConfig.apis[key]) return reply(`❌ API *${key}* sapadla nahi.`);
                    if (key === "pakidev") return reply("❌ Default *pakidev* API delete hot nahi.");
                    delete apiConfig.apis[key];
                    if (apiConfig.active === key) apiConfig.active = "pakidev";
                    saveApiConfig(apiConfig);
                    await reply(`🗑️ Removed API *${key}*. Active: *${apiConfig.active}*`);
                    break;
                }

                case "apitest": {
                    const targetArg = query.trim();
                    let label = apiConfig.active;
                    let targetUrl = apiConfig.apis?.[apiConfig.active] || "https://api.pakidev.com/v1";

                    if (targetArg) {
                        if (/^https?:\/\//i.test(targetArg)) {
                            label = "custom";
                            targetUrl = targetArg.replace(/\/+$/, "");
                        } else if (apiConfig.apis?.[targetArg.toLowerCase()]) {
                            label = targetArg.toLowerCase();
                            targetUrl = apiConfig.apis[label];
                        } else {
                            return reply(`❌ Unknown API *${targetArg}*. Use ${CONFIG.PREFIX}apis`);
                        }
                    }

                    const t0 = Date.now();
                    try {
                        const controller = new AbortController();
                        const timer = setTimeout(() => controller.abort(), 10000);
                        const r = await fetch(targetUrl, {
                            headers: { ...getApiAuthHeaders() },
                            signal: controller.signal,
                        }).finally(() => clearTimeout(timer));
                        const ms = Date.now() - t0;
                        await reply(
                            `🧪 *API TEST*\n• Name: *${label}*\n• URL: ${targetUrl}\n• Status: *${r.status} ${r.statusText}*\n• Latency: *${ms}ms*`
                        );
                    } catch (err) {
                        const ms = Date.now() - t0;
                        await reply(
                            `❌ *API TEST FAILED*\n• Name: *${label}*\n• URL: ${targetUrl}\n• Latency: *${ms}ms*\n• Error: ${err?.message || "timeout"}`
                        );
                    }
                    break;
                }

                case "addcmd": {
                    const name = (args[0] || "").toLowerCase().replace(/^\.+/, "");
                    const payload = args.slice(1).join(" ").trim();
                    if (!name || !payload) {
                        return reply(`Usage: ${CONFIG.PREFIX}addcmd <name> <reply text or api:/path>`);
                    }
                    customCommands[name] = payload;
                    saveCustomCommands(customCommands);
                    await reply(`✅ Custom command added: *${CONFIG.PREFIX}${name}*`);
                    break;
                }

                case "delcmd": {
                    const name = (query || "").toLowerCase().replace(/^\.+/, "").trim();
                    if (!name) return reply(`Usage: ${CONFIG.PREFIX}delcmd <name>`);
                    if (!Object.prototype.hasOwnProperty.call(customCommands, name)) {
                        return reply(`❌ Custom command *${CONFIG.PREFIX}${name}* sapadla nahi.`);
                    }
                    delete customCommands[name];
                    saveCustomCommands(customCommands);
                    await reply(`🗑️ Deleted custom command: *${CONFIG.PREFIX}${name}*`);
                    break;
                }

                case "listcmd": {
                    const keys = Object.keys(customCommands || {});
                    if (!keys.length) {
                        return reply(`📜 Custom commands kahich nahit. Add kara: ${CONFIG.PREFIX}addcmd <name> <text>`);
                    }
                    const lines = keys.map((k) => `• ${CONFIG.PREFIX}${k} → ${customCommands[k]}`);
                    await reply(`📜 *Custom Commands (${keys.length})*\n\n${lines.join("\n")}`);
                    break;
                }

                case "realod":
                case "reload": {
                    settings = loadSettings();
                    apiConfig = loadApiConfig();
                    customCommands = loadCustomCommands();
                    CONFIG.SESSION_ID = String(process.env.SESSION_ID || CONFIG.SESSION_ID || "").trim();
                    CONFIG.API_KEY = String(process.env.API_KEY || process.env.SONG_API_KEY || loadSavedApiKey() || "").trim();
                    await reply(
                        `🔄 *${CONFIG.BOT_NAME} RELOADED*\n` +
                        `• Mode: *${settings.mode.toUpperCase()}*\n` +
                        `• Active API: *${apiConfig.active}* (${Object.keys(apiConfig.apis).length})\n` +
                        `• Key: *${maskApiKey(CONFIG.API_KEY)}*\n` +
                        `• Custom Cmds: *${Object.keys(customCommands).length}*`
                    );
                    break;
                }

                case "connect": {
                    if (!query) {
                        return reply(`Usage: ${CONFIG.PREFIX}connect <SESSION_ID> (or rahulaiconnect=<SESSION_ID>)`);
                    }
                    await connectWithSessionId(sock, remoteJid, msg, query);
                    break;
                }

                case "menu": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        page: 1, title: menuTitle(1), text: buildMenu(),
                        buttons: [
                            { id: "cmd_menu2", text: "📖 Menu V2" },
                            { id: "cmd_settings", text: "⚙️ Settings" },
                            { id: "cmd_ping", text: "🏓 Ping" },
                        ],
                    });
                    break;
                }

                case "menu2": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        page: 2, title: menuTitle(2), text: buildMenu2(),
                        buttons: [
                            { id: "cmd_menu", text: "✦ Menu V1" },
                            { id: "cmd_settings", text: "⚙️ Settings" },
                        ],
                    });
                    break;
                }

                case "menu3": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        page: 3, title: menuTitle(3), text: buildMenu3(msg.pushName || senderJid.split("@")[0]),
                        buttons: [
                            { id: "cmd_menu", text: "✦ Menu V1" },
                            { id: "cmd_menu2", text: "📖 Menu V2" },
                            { id: "cmd_settings", text: "⚙️ Settings" },
                        ],
                    });
                    break;
                }

                case "menu4": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        page: 4, title: menuTitle(4), text: buildMenu4(),
                        buttons: [
                            { id: "cmd_settings", text: "⚙️ Settings" },
                            { id: "cmd_ping", text: "🏓 Ping" },
                        ],
                    });
                    break;
                }

                case "btnmode": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${CONFIG.PREFIX}btnmode on | off`);
                    settings.buttons = stateArg === "on";
                    saveSettings(settings);
                    if (settings.buttons) await sendPollButtons(sock, remoteJid, menuButtons(), `✅ Buttons ON\n\n${menuTitle(1)}`);
                    else await reply(`✅ Buttons *OFF*`);
                    break;
                }

                case "status": {
                    await reply("📸 Status la reply karun *send*, *sent* kiva *give* pathva.");
                    break;
                }

                case "mp3": {
                    const quotedVideo =
                        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage ||
                        msg.message?.videoMessage;
                    if (!quotedVideo) {
                        return reply(`Reply to a video with ${CONFIG.PREFIX}mp3`);
                    }
                    try {
                        const stream = await downloadContentFromMessage(quotedVideo, "video");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const videoBuf = Buffer.concat(chunks);
                        const mp3Buf = await convertVideoToMp3(videoBuf);
                        if (!mp3Buf) {
                            return reply("❌ MP3 conversion failed (check ffmpeg).");
                        }
                        await sock.sendMessage(remoteJid, {
                            audio: mp3Buf,
                            mimetype: "audio/mpeg",
                            ptt: false,
                        }, { quoted: msg });
                    } catch (err) {
                        await reply(`❌ MP3 error: ${err?.message || "error"}`);
                    }
                    break;
                }

                case "settings": {
                    await sendSettings(sock, remoteJid, msg);
                    break;
                }

                case "allcmd": {
                    await reply(buildMenu());
                    break;
                }

                case "ping": {
                    const t0 = Date.now();
                    await sock.sendMessage(remoteJid, { react: { text: "🏓", key: msg.key } }).catch(() => {});
                    await reply(`⚡ *${CONFIG.BOT_NAME} Pong!*\n📶 Speed: *${Date.now() - t0}ms*`);
                    break;
                }

                case "ping2": {
                    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
                    await reply(
                        `🛰️ *${CONFIG.BOT_NAME} DIAGNOSTICS*\n` +
                        `• Uptime: ${formatUptime(Date.now() - startTime)}\n` +
                        `• RAM: ${mem} MB\n` +
                        `• Mode: ${settings.mode.toUpperCase()}\n` +
                        `• Extra Sessions: ${extraSockets.size}\n` +
                        `• Active API: ${apiConfig.active}\n` +
                        `• Key: ${maskApiKey(CONFIG.API_KEY)}\n` +
                        `• Prefix: ${CONFIG.PREFIX}`
                    );
                    break;
                }

                case "alive": {
                    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
                    await reply(
                        `💚 *${CONFIG.BOT_NAME} IS ALIVE*\n` +
                        `• Owner: ${CONFIG.OWNER_NAME}\n` +
                        `• Uptime: ${formatUptime(Date.now() - startTime)}\n` +
                        `• RAM: ${mem} MB\n` +
                        `• Mode: ${settings.mode.toUpperCase()}\n` +
                        `• Active API: ${apiConfig.active}`
                    );
                    break;
                }

                case "uptime": {
                    await reply(`⏱️ *${CONFIG.BOT_NAME} Uptime:* ${formatUptime(Date.now() - startTime)}`);
                    break;
                }

                case "owner": {
                    await reply(`👑 *Owner:* ${CONFIG.OWNER_NAME}\n🤖 *Bot:* ${CONFIG.BOT_NAME}\n🔹 *Prefix:* ${CONFIG.PREFIX}`);
                    break;
                }

                case "sessions": {
                    const ids = Array.from(extraSockets.keys());
                    await reply(
                        `🔗 *${CONFIG.BOT_NAME} SESSIONS*\n` +
                        `• Primary: Online (${isConnected ? "✅" : "❌"})\n` +
                        `• Extra Count: ${ids.length}\n` +
                        (ids.length ? ids.map((id) => `  - \`${id}\``).join("\n") : "")
                    );
                    break;
                }

                case "mode": {
                    const nextMode = (args[0] || "").toLowerCase();
                    if (!["public", "private"].includes(nextMode)) {
                        return reply(`Usage: ${CONFIG.PREFIX}mode public | private`);
                    }
                    settings.mode = nextMode;
                    saveSettings(settings);
                    if (isTap && settings.buttons) await sendSettings(sock, remoteJid, msg, `Mode: ${nextMode.toUpperCase()}`);
                    else await reply(`✅ Mode set to *${nextMode.toUpperCase()}*`);
                    break;
                }

                case "autostatusview":
                case "alwaysonline":
                case "autodl":
                case "autoreact":
                case "autobgm": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) {
                        return reply(`Usage: ${CONFIG.PREFIX}${cmd} on | off`);
                    }
                    settings[cmd] = stateArg === "on";
                    saveSettings(settings);

                    if (cmd === "alwaysonline") {
                        await sock.sendPresenceUpdate(settings.alwaysonline ? "available" : "unavailable").catch(() => {});
                    }
                    await reply(`✅ *${cmd}* is now *${stateArg.toUpperCase()}*`);
                    break;
                }

                case "audiomack": {
                    const quotedText =
                        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
                        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
                        "";
                    const targetUrl = extractFirstUrl(query || quotedText);
                    if (!targetUrl) {
                        return reply(`Usage: ${CONFIG.PREFIX}audiomack https://audiomack.com/...`);
                    }
                    await reply(`🎚️ Fetching Audiomack audio...`);
                    const track = await resolveAudiomackUrl(targetUrl);
                    if (!track?.audioUrl) {
                        return reply(`❌ Audiomack audio sapadla nahi. API key/endpoint check kara.`);
                    }
                    try {
                        await sock.sendMessage(remoteJid, {
                            audio: { url: track.audioUrl },
                            mimetype: "audio/mpeg",
                            ptt: false,
                        }, { quoted: msg });
                    } catch {
                        const audioRes = await fetch(track.audioUrl, { headers: { ...getApiAuthHeaders() } });
                        if (audioRes.ok) {
                            const rawBuf = Buffer.from(await audioRes.arrayBuffer());
                            const mp3Buf = (await convertAudioBufferToMp3(rawBuf)) || rawBuf;
                            await sock.sendMessage(remoteJid, {
                                audio: mp3Buf,
                                mimetype: "audio/mpeg",
                                ptt: false,
                            }, { quoted: msg });
                        } else {
                            await reply(`🎧 *${track.title}*\n🔗 ${track.audioUrl}`);
                        }
                    }
                    break;
                }

                case "songinfo": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}songinfo <song name>`);
                    const song = await searchAndResolveSong(query);
                    await reply(
                        `ℹ️ *SONG INFO*\n• Title: *${song.title}*\n• Audio: ${song.audioUrl ? "Available ✅" : "Fallback ❌"}\n• Link: ${song.watchUrl || "N/A"}`
                    );
                    break;
                }

                case "play":
                case "song": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}${cmd} <song name or audiomack url>`);
                    await reply(`🎶 Searching *${query}* on ${CONFIG.BOT_NAME}...`);
                    try {
                        const song = await searchAndResolveSong(query);
                        if (song.audioUrl) {
                            await reply(`⏳ Download ho raha hai... *${song.title}*`);
                            try {
                                await sock.sendMessage(remoteJid, {
                                    audio: { url: song.audioUrl },
                                    mimetype: "audio/mpeg",
                                    ptt: false,
                                }, { quoted: msg });
                                break;
                            } catch {
                                const audioRes = await fetch(song.audioUrl, { headers: { ...getApiAuthHeaders() } });
                                if (audioRes.ok) {
                                    const rawBuf = Buffer.from(await audioRes.arrayBuffer());
                                    const mp3Buf = (await convertAudioBufferToMp3(rawBuf)) || rawBuf;
                                    await sock.sendMessage(remoteJid, {
                                        audio: mp3Buf,
                                        mimetype: "audio/mpeg",
                                        ptt: false,
                                    }, { quoted: msg });
                                    break;
                                }
                            }
                        }

                        if (song.watchUrl) {
                            await sock.sendMessage(remoteJid, {
                                ...(song.thumbnail ? { image: { url: song.thumbnail } } : {}),
                                caption: `🎧 *${song.title}*\n🔗 ${song.watchUrl}\n_(Direct MP3 stream unavailable; set SONG_API_URL or .setapi for audio)_`,
                            }, { quoted: msg }).catch(() => reply(`🎧 *${song.title}*\n🔗 ${song.watchUrl}`));
                        } else {
                            await reply(`❌ *${query}* sathi audio/result sapadla nahi. \`SONG_API_URL\` env madhe set kara kiwa \`.setapi\` vapra.`);
                        }
                    } catch {
                        await reply(`❌ Could not fetch *${query}* right now.`);
                    }
                    break;
                }

                case "image": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}image <prompt>`);
                    const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(query)}?nologo=true`;
                    try {
                        await sock.sendMessage(remoteJid, {
                            image: { url: imgUrl },
                            caption: `🖼️ *${CONFIG.BOT_NAME}* — ${query}`,
                        }, { quoted: msg });
                    } catch {
                        await reply(`❌ Image generation failed for: ${query}`);
                    }
                    break;
                }

                case "pair": {
                    const digits = (query || "").replace(/\D/g, "");
                    if (!digits) {
                        return reply(`Usage: ${CONFIG.PREFIX}pair 919356730236`);
                    }
                    await reply(`⏳ Generating pairing code for *${digits}*...`);
                    try {
                        const r = await fetch(`${CONFIG.PAIR_API_URL}?number=${encodeURIComponent(digits)}`);
                        const data = await r.json();
                        if (r.ok && data?.code) {
                            await reply(`🔐 *${CONFIG.BOT_NAME} PAIR CODE*\n📱 Number: ${digits}\n🔢 Code: *${data.code}*`);
                        } else {
                            await reply(`❌ Pair error: ${data?.error || "Failed to generate code"}`);
                        }
                    } catch (err) {
                        await reply(`❌ Pair API unreachable: ${err?.message || "error"}`);
                    }
                    break;
                }

                default: {
                    if (Object.prototype.hasOwnProperty.call(customCommands, cmd)) {
                        const target = String(customCommands[cmd] || "");
                        if (target.startsWith("api:")) {
                            const subPath = target.slice(4);
                            const base = (apiConfig.apis?.[apiConfig.active] || "https://api.pakidev.com/v1").replace(/\/+$/, "");
                            const fullUrl = `${base}${subPath.startsWith("/") ? "" : "/"}${subPath}${query ? (subPath.includes("?") ? "&" : "?") + "q=" + encodeURIComponent(query) : ""}`;
                            try {
                                const r = await fetch(fullUrl, { headers: { ...getApiAuthHeaders() } });
                                const bodyText = await r.text();
                                await reply(bodyText.slice(0, 3500) || `Empty response (${r.status})`);
                            } catch (err) {
                                await reply(`❌ Custom API cmd error: ${err?.message || "error"}`);
                            }
                        } else {
                            await reply(target.replace(/\{query\}/g, query));
                        }
                    }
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
        try {
            ({ version } = await fetchLatestBaileysVersion());
        } catch {}

        const sock = makeWASocket({
            ...(version ? { version } : {}),
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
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
                isConnected = true;
                openedAt = Date.now();
                isStarting = false;
                reconnectAttempts = 0;
                if (reconnectTimer) {
                    clearTimeout(reconnectTimer);
                    reconnectTimer = null;
                }
                startKeepAlive();
                printLedBanner(Math.floor(Date.now() / 1000) % 8, "ONLINE");
                console.log(`[${CONFIG.BOT_NAME}] Connected successfully!`);

                if (settings.alwaysonline) {
                    try { await sock.sendPresenceUpdate("available"); } catch {}
                }

                const ownerJid = normalizeJid(sock.user?.id || "");
                if (claimStartupMessageSlot(ownerJid)) {
                    const caption = [
                        `🚀 *${CONFIG.BOT_NAME} IS ONLINE*`,
                        `👑 Owner: ${CONFIG.OWNER_NAME}`,
                        `🔹 Prefix: ${CONFIG.PREFIX}`,
                        `⚙️ Mode: ${settings.mode.toUpperCase()}`,
                        `Type *${CONFIG.PREFIX}menu* to start.`,
                    ].join("\n");

                    try {
                        await sock.sendMessage(ownerJid, {
                            image: { url: CONFIG.STARTUP_IMAGE },
                            caption,
                        });
                    } catch {
                        await sock.sendMessage(ownerJid, { text: caption }).catch(() => {});
                    }
                }
            }

            if (connection === "close") {
                isConnected = false;
                isStarting = false;
                const code =
                    lastDisconnect?.error?.output?.statusCode ??
                    lastDisconnect?.error?.statusCode ??
                    null;
                const loggedOut = code === DisconnectReason.loggedOut || code === 401;
                printLedBanner(Math.floor(Date.now() / 1000) % 8, `RECONN-${code || "ERR"}`);
                console.log(`[${CONFIG.BOT_NAME}] Disconnected (${code})`);

                if (loggedOut) {
                    console.log(`[${CONFIG.BOT_NAME}] Logged out (401). Update SESSION_ID to re-link.`);
                    return;
                }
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

process.on("uncaughtException", (err) => {
    console.log("[UNCAUGHT]", err?.message || err);
});

process.on("unhandledRejection", (err) => {
    console.log("[UNHANDLED]", err?.message || err);
});

function shutdown() {
    shuttingDown = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    for (const { sock, reconnectTimer: t } of extraSockets.values()) {
        if (t) clearTimeout(t);
        try { sock.ws?.close(); } catch {}
    }
    try { activeSock?.ws?.close(); } catch {}
    setTimeout(() => process.exit(0), 1000);
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

startHealthServer();
printLedBanner(0, "BOOTING");
startBot();
