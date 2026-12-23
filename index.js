import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import http from "http";
import crypto from "crypto";
import { spawn, execFile } from "child_process";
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
    generateWAMessageFromContent,
    proto,
} from "@whiskeysockets/baileys";

// ===================== CONFIG (RAHUL AI) =====================
const CONFIG = {
    BOT_NAME: "RAHUL AI",
    OWNER_NAME: "RAHUL MASTER",
    REPO_URL: "https://github.com/rahulbotmaster093/RAHUL-AI",
    PREFIX: ".",
    MENU_IMAGE: "https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg",
    STARTUP_IMAGE: "https://i.ibb.co/ZpQykj55/temp-1797953937430-n9m5f7.jpg",
    PORT: Number(process.env.PORT || 8000),
    // Session is kept strictly in environment variables (never hardcoded in source)
    SESSION_ID: String(process.env.SESSION_ID || "").trim(),
    PAIR_API_URL: String(process.env.PAIR_API_URL || "https://rahul-ai-pair.onrender.com/pair").replace(/\/+$/, ""),
    YTS_API_URL: "https://api-abztech.apps.mistral.run/search/yts2?search=",
    YTDL_API_URL: String(process.env.YTDL_API_URL || "https://api-abztech.apps.mistral.run/download/ytdl?url="),
    YTAUDIO_FALLBACK_APIS: [
        process.env.YTAUDIO_API_URL || "",
        "https://api.siputzx.my.id/api/d/ytmp3?url=",
        "https://api.ryzendesu.vip/api/downloader/ytmp3?url=",
        "https://delirius-apiofc.vercel.app/download/ytmp3?url=",
    ].filter(Boolean),
    TOURL_API_URL: "https://sam-cdn.zone.id/upload",
    SETTINGS_FILE: path.join(os.tmpdir(), "rahul-ai-settings.json"),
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
    buttons: true,
    prefix: ".",
    noPrefix: false,
    sudo: [],
};

const AUTO_REACT_EMOJIS = ["😂", "😀", "😅", "😃", "🌹", "🌷", "💮", "🌸", "❤️", "💯", "💥"];

function loadSettings() {
    try {
        if (fs.existsSync(CONFIG.SETTINGS_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.SETTINGS_FILE, "utf8"));
            const merged = { ...DEFAULT_SETTINGS, ...parsed };
            merged.sudo = Array.isArray(merged.sudo) ? merged.sudo.map((x) => String(x).replace(/\D/g, "")).filter(Boolean) : [];
            merged.prefix = String(merged.prefix || CONFIG.PREFIX).trim() || CONFIG.PREFIX;
            CONFIG.PREFIX = merged.prefix;
            return merged;
        }
    } catch {}
    return { ...DEFAULT_SETTINGS, prefix: CONFIG.PREFIX };
}

function saveSettings(nextSettings) {
    try {
        CONFIG.PREFIX = String(nextSettings.prefix || CONFIG.PREFIX).trim() || CONFIG.PREFIX;
        fs.writeFileSync(CONFIG.SETTINGS_FILE, JSON.stringify(nextSettings, null, 2));
    } catch {}
}

let settings = loadSettings();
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
// 440 = same session dusrikade connect jhali (connection replaced)
const CONFLICT_CODE = 440;
let conflictCount = 0;
let openedAt = 0;
let shuttingDown = false;

// Unlimited additional linked sockets (primary activeSock stays untouched)
const extraSockets = new Map(); // sessionHash -> { sock, reconnectTimer, sessionId }

// ===================== INLINE button.js HELPER =====================
const numberMenus = new Map(); // menu message id -> [command ids] (.btnmode off)
const pollButtons = new Map(); // poll message id -> { secret, options } (.btnmode on)

// Tap buttons for the main menus (WhatsApp poll: max 12 options)
function menuButtons() {
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    return [
        { id: `${p}menu`, text: "✦ Menu V1" },
        { id: `${p}menu2`, text: "📊 Tables Menu V2" },
        { id: `${p}menu3`, text: "📋 Menu V3" },
        { id: `${p}menu4`, text: "⚡ Poll Menu V4" },
        { id: `${p}settings`, text: "⚙️ Settings" },
        { id: `${p}repo`, text: "📦 Repo" },
        { id: `${p}runtime`, text: "⏱️ Runtime" },
        { id: `${p}ping`, text: "🏓 Ping" },
        { id: `${p}ping2`, text: "🛰️ Ping2" },
        { id: `${p}mode public`, text: "🌍 Public Mode" },
        { id: `${p}mode private`, text: "🔒 Private Mode" },
        { id: `${p}btnmode off`, text: "🔢 Number Menu" },
    ];
}

function menu4PollOptions() {
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    return [
        { id: `${p}menu`, text: "✦ Menu V1" },
        { id: `${p}menu2`, text: "📊 Tables Menu V2" },
        { id: `${p}menu3`, text: "📋 Category Grid" },
        { id: `${p}repo`, text: "📦 RAHUL-AI Repo" },
        { id: `${p}runtime`, text: "⏱️ Runtime Stats" },
        { id: `${p}settings`, text: "⚙️ Live Settings" },
        { id: `${p}ping`, text: "🏓 Speed Ping" },
        { id: `${p}update`, text: "🔄 Check Update" },
    ];
}

async function sendPollButtons(sock, jid, options, pollTitle = null) {
    const list = options.slice(0, 12);
    if (list.length < 2) list.push({ id: `${CONFIG.PREFIX}settings`, text: "⚙️ Settings" });
    const sent = await sock.sendMessage(jid, {
        poll: {
            name: pollTitle || `👇 ${CONFIG.BOT_NAME} - Button tap kara`,
            values: list.map((o) => o.text),
            selectableCount: 1,
        },
    });
    const secret = sent?.message?.messageContextInfo?.messageSecret;
    if (sent?.key?.id && secret) {
        pollButtons.set(sent.key.id, { secret, options: list });
        if (pollButtons.size > 200) pollButtons.delete(pollButtons.keys().next().value);
    }
    return sent;
}

// Returns the command id of the tapped option, or "" if it is not our poll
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
    ["autostatusview", "StatusView"],
    ["autodl", "AutoDL"],
    ["autoreact", "AutoReact"],
    ["alwaysonline", "AlwaysOnline"],
    ["autobgm", "AutoBGM"],
    ["noPrefix", "NoPrefix"],
];

function menuSections() {
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    const row = (cmd, description) => ({ id: `${p}${cmd}`, title: `${p}${cmd}`, description });
    return [
        { title: "MENUS", rows: [
            row("menu", "Main menu"), row("menu2", "Tables menu"), row("menu3", "Category menu"),
            row("menu4", "New poll menu"),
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
            row("play", "Song search & audio"), row("song", "Song search & audio"), row("ytmp4", "YouTube MP4 video"),
            row("mp3", "Video to MP3"), row("ptv", "Video to PTV note"), row("tourl", "Media to URL"),
            row("age", "Age calculator"), row("calc", "Math calculator"), row("qr", "Text to QR"),
            row("image", "AI image"), row("pair", "Pairing code"),
        ] },
        { title: "SYSTEM & CONNECT", rows: [
            row("ping", "Speed"), row("ping2", "RAM / uptime"), row("runtime", "Full runtime"),
            row("repo", "GitHub repo"), row("restart", "Restart bot"), row("update", "Check/pull update"),
            row("setprefix", "Change prefix"), row("setsudo", "Manage sudo"), row("connect", "Multi-session"),
            row("status", "send / sent / give"),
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
        ];
    },
    async send(sock, jid, quoted, { text = "", imageUrl = "", footer = "", buttons = [], list = false, pollMenu4 = false, forceImageCaption = false }) {
        const foot = footer || `${CONFIG.BOT_NAME} • ${CONFIG.OWNER_NAME}`;
        const isMenuPayload = Boolean(list);

        if (pollMenu4) {
            return await sendPollButtons(
                sock,
                jid,
                menu4PollOptions(),
                `⚡ ${CONFIG.BOT_NAME} POLL MENU V4 (${settings.noPrefix ? "NOPREFIX" : CONFIG.PREFIX})`
            );
        }

        // btnmode ON: send ONLY button/poll menu (no duplicate text/image menu) unless forceImageCaption is true (Tables Menu V2)
        if (settings.buttons && isMenuPayload && !forceImageCaption) {
            try {
                return await sendPollButtons(
                    sock,
                    jid,
                    menuButtons(),
                    `⚡ ${CONFIG.BOT_NAME} MENU (${settings.mode.toUpperCase()})`
                );
            } catch (err) {
                console.log("[BUTTONS] Poll menu send failed:", err?.message || err);
            }
        }

        // btnmode OFF (or forceImageCaption): send menu with optional image
        const options = settings.buttons
            ? []
            : list
                ? menuSections().flatMap((sec) => sec.rows.map((r) => ({ id: r.id, text: r.title })))
                : buttons;
        const numbered = options.length
            ? `${text}\n\n*Ya message la reply karun number pathva:*\n${options.map((o, i) => `${i + 1}. ${o.text}`).join("\n")}\n\n_${foot}_`
            : `${text}\n\n_${foot}_`;
        const opts = quoted ? { quoted } : undefined;
        let sent;
        if (imageUrl) {
            try {
                sent = await sock.sendMessage(jid, { image: { url: imageUrl }, caption: numbered }, opts);
            } catch (err) {
                console.log("[MEDIA] Image send failed, sending text:", err?.message || err);
            }
        }
        if (!sent) sent = await sock.sendMessage(jid, { text: numbered }, opts);
        if (sent?.key?.id && options.length) {
            numberMenus.set(sent.key.id, options.map((o) => o.id));
            if (numberMenus.size > 200) numberMenus.delete(numberMenus.keys().next().value);
        }
        if (settings.buttons && buttons.length) {
            try {
                await sendPollButtons(sock, jid, buttons, `⚡ ${CONFIG.BOT_NAME} - Quick Actions`);
            } catch (err) {
                console.log("[BUTTONS] Poll send failed:", err?.message || err);
            }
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

function jidToNumber(jid = "") {
    return String(jid || "").split(":")[0].split("@")[0].replace(/\D/g, "");
}

function isSudoOrOwner(sock, msg, senderJid) {
    const botJid = normalizeJid(sock.user?.id || "");
    if (msg.key.fromMe || senderJid === botJid) return true;
    const num = jidToNumber(senderJid);
    return Boolean(num && Array.isArray(settings.sudo) && settings.sudo.includes(num));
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
            const parsed = JSON.parse(nativeJson);
            nativeId = parsed?.id || parsed?.command || parsed?.pull || "";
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
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return d > 0 ? `${d}d ${h}h ${m}m ${s}s` : `${h}h ${m}m ${s}s`;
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

function evalSafeMath(expr) {
    const clean = String(expr || "").replace(/\s+/g, "");
    if (!clean || !/^[0-9+\-*/().%^]+$/.test(clean)) return null;
    const jsExpr = clean.replace(/\^/g, "**");
    const result = Function(`"use strict"; return (${jsExpr});`)();
    if (typeof result !== "number" || !Number.isFinite(result)) return null;
    return result;
}

function runGit(args) {
    return new Promise((resolve) => {
        execFile("git", args, { timeout: 25000 }, (err, stdout, stderr) => {
            resolve({ ok: !err, stdout: String(stdout || "").trim(), stderr: String(stderr || "").trim() });
        });
    });
}

// ===================== YTS2, YTDL, TOURL & AGE HELPERS =====================
function pickFirstVideoItem(data) {
    const candidates = [
        data?.results,
        data?.data?.results,
        data?.data?.videos,
        data?.data?.items,
        data?.data,
        data?.videos,
        data?.items,
        Array.isArray(data) ? data : null,
    ];
    for (const arr of candidates) {
        if (Array.isArray(arr) && arr.length > 0) {
            const found = arr.find((x) => x && (x.url || x.link || x.watchUrl || x.watch_url || x.videoId || x.id));
            if (found) return found;
        }
    }
    return data?.result || data?.data || null;
}

async function searchYouTubeYts2(query) {
    const url = `${CONFIG.YTS_API_URL}${encodeURIComponent(query)}`;
    const r = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await r.json().catch(() => ({}));
    const top = pickFirstVideoItem(data);

    let videoUrl =
        top?.url ||
        top?.link ||
        top?.watchUrl ||
        top?.watch_url ||
        top?.video_url ||
        "";

    const rawId = top?.videoId || top?.video_id || (typeof top?.id === "string" && !top.id.includes("/") ? top.id : "");
    if (!videoUrl && rawId) {
        videoUrl = `https://www.youtube.com/watch?v=${rawId}`;
    }

    if (!videoUrl) {
        try {
            const fbRes = await fetch(`https://yt-search-api.vercel.app/api?q=${encodeURIComponent(query)}`);
            const fbJson = await fbRes.json().catch(() => ({}));
            const fbTop = pickFirstVideoItem(fbJson);
            if (fbTop?.url || fbTop?.videoId) {
                return {
                    title: fbTop.title || query,
                    url: fbTop.url || `https://www.youtube.com/watch?v=${fbTop.videoId}`,
                    duration: fbTop.timestamp || fbTop.duration || "",
                    author: fbTop.author?.name || fbTop.channel || "",
                    thumbnail: fbTop.thumbnail || fbTop.image || "",
                };
            }
        } catch {}
    }

    return {
        title: top?.title || top?.name || query,
        url: videoUrl,
        duration: top?.timestamp || top?.duration || top?.length || "",
        author: top?.author?.name || top?.channel?.name || top?.channel || top?.uploader || "",
        thumbnail: top?.thumbnail || top?.image || top?.cover || "",
    };
}

function collectMediaUrls(obj, out = []) {
    if (!obj) return out;
    if (typeof obj === "string") {
        if (/^https?:\/\//i.test(obj)) out.push(obj);
        return out;
    }
    if (Array.isArray(obj)) {
        for (const item of obj) collectMediaUrls(item, out);
        return out;
    }
    if (typeof obj === "object") {
        for (const [k, v] of Object.entries(obj)) {
            if (/url|link|stream|download|audio|mp3|video|mp4|src/i.test(k) || typeof v === "object") {
                collectMediaUrls(v, out);
            }
        }
    }
    return out;
}

async function fetchJsonWithTimeout(url, opts = {}, ms = 12000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
        const r = await fetch(url, { ...opts, signal: ctrl.signal });
        if (!r.ok) return null;
        return await r.json().catch(() => null);
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

async function fetchAbzYtDownload(ytUrl) {
    const endpoint = `${CONFIG.YTDL_API_URL}${encodeURIComponent(ytUrl)}`;
    let json = await fetchJsonWithTimeout(endpoint, { headers: { Accept: "application/json" } });
    if (!json) {
        json = await fetchJsonWithTimeout(CONFIG.YTDL_API_URL.split("?")[0], {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ url: ytUrl }),
        });
    }
    json = json || {};

    const d = json?.data || json?.result || json || {};
    const allUrls = collectMediaUrls(d);

    let audioUrl =
        d?.audio || d?.mp3 || d?.audioUrl || d?.audio_url || d?.download_audio ||
        (Array.isArray(d?.audios) ? d.audios[0]?.url : "") ||
        allUrls.find((u) => /(mp3|m4a|opus|audio|itag=140|mime=audio)/i.test(u)) || "";

    const videoUrl =
        d?.video || d?.mp4 || d?.videoUrl || d?.video_url || d?.download_url || d?.url ||
        (Array.isArray(d?.formats)
            ? (d.formats.find((f) => f?.url && /mp4|video/i.test(f?.mimeType || f?.type || ""))?.url || d.formats[0]?.url)
            : "") ||
        allUrls.find((u) => /(mp4|video|googlevideo)/i.test(u)) || "";

    if (!audioUrl) {
        for (const base of CONFIG.YTAUDIO_FALLBACK_APIS) {
            const fbUrl = base.includes("?")
                ? `${base}${encodeURIComponent(ytUrl)}`
                : `${base.replace(/\/+$/, "")}?url=${encodeURIComponent(ytUrl)}`;
            const fbJson = await fetchJsonWithTimeout(fbUrl, { headers: { Accept: "application/json" } }, 10000);
            const fd = fbJson?.data || fbJson?.result || fbJson || {};
            const cand = fd?.url || fd?.mp3 || fd?.audio || fd?.download_url || fd?.download || "";
            if (cand && /^https?:\/\//i.test(cand)) {
                audioUrl = cand;
                break;
            }
        }
    }

    return {
        title: d?.title || json?.title || "YouTube Media",
        audioUrl,
        videoUrl,
        raw: d,
    };
}

async function downloadBufferWithTimeout(url, ms = 25000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return null;
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (ct.includes("text/html") || ct.includes("application/json")) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        return buf.length > 1024 ? { buf, mime: ct } : null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

async function sendPlayAudioWithFallback(sock, remoteJid, msg, top) {
    const dl = await fetchAbzYtDownload(top.url).catch(() => ({}));

    // 1) Direct audio URL from primary or fallback APIs
    if (dl.audioUrl) {
        const dlRes = await downloadBufferWithTimeout(dl.audioUrl);
        if (dlRes) {
            const mime = dlRes.mime.includes("mp4") || dlRes.mime.includes("m4a") ? "audio/mp4" : "audio/mpeg";
            try {
                await sock.sendMessage(remoteJid, { audio: dlRes.buf, mimetype: mime, ptt: false }, { quoted: msg });
                return true;
            } catch {
                try {
                    await sock.sendMessage(remoteJid, {
                        document: dlRes.buf,
                        mimetype: "audio/mpeg",
                        fileName: `${(top.title || "song").slice(0, 50)}.mp3`,
                    }, { quoted: msg });
                    return true;
                } catch {}
            }
        }
    }

    // 2) Fallback: download video URL and convert to MP3 with ffmpeg
    if (dl.videoUrl) {
        const vRes = await downloadBufferWithTimeout(dl.videoUrl, 35000);
        if (vRes) {
            const mp3Buf = await convertVideoToMp3(vRes.buf);
            if (mp3Buf && mp3Buf.length > 1024) {
                try {
                    await sock.sendMessage(remoteJid, { audio: mp3Buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    return true;
                } catch {
                    try {
                        await sock.sendMessage(remoteJid, {
                            document: mp3Buf,
                            mimetype: "audio/mpeg",
                            fileName: `${(top.title || "song").slice(0, 50)}.mp3`,
                        }, { quoted: msg });
                        return true;
                    } catch {}
                }
            }
        }
    }

    return false;
}

function findQuotedMedia(msg) {
    let m = msg?.message;
    for (let i = 0; i < 4; i++) {
        const inner =
            m?.ephemeralMessage?.message ||
            m?.viewOnceMessage?.message ||
            m?.viewOnceMessageV2?.message ||
            m?.documentWithCaptionMessage?.message;
        if (!inner) break;
        m = inner;
    }
    const ctx = m?.extendedTextMessage?.contextInfo || m?.imageMessage?.contextInfo || m?.videoMessage?.contextInfo;
    let q = ctx?.quotedMessage;
    for (let i = 0; i < 4; i++) {
        const inner =
            q?.ephemeralMessage?.message ||
            q?.viewOnceMessage?.message ||
            q?.viewOnceMessageV2?.message ||
            q?.documentWithCaptionMessage?.message;
        if (!inner) break;
        q = inner;
    }
    if (!q) return null;
    if (q.imageMessage) return { media: q.imageMessage, type: "image", mime: q.imageMessage.mimetype || "image/jpeg" };
    if (q.videoMessage) return { media: q.videoMessage, type: "video", mime: q.videoMessage.mimetype || "video/mp4" };
    if (q.audioMessage) return { media: q.audioMessage, type: "audio", mime: q.audioMessage.mimetype || "audio/mpeg" };
    if (q.documentMessage) return { media: q.documentMessage, type: "document", mime: q.documentMessage.mimetype || "application/octet-stream" };
    if (q.stickerMessage) return { media: q.stickerMessage, type: "sticker", mime: q.stickerMessage.mimetype || "image/webp" };
    return null;
}

async function uploadBufferToSamCdn(buffer) {
    const res = await fetch(CONFIG.TOURL_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: buffer,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
        throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
    }
    const upload = data.upload;
    const uploadUrl = typeof upload === "string" ? upload : upload?.url;
    if (!uploadUrl) throw new Error("Upload succeeded but no URL was returned");
    return uploadUrl;
}

function calculateAgeDetails(input) {
    const raw = String(input || "").trim();
    let year, month, day;

    let m = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (m) {
        year = Number(m[1]);
        month = Number(m[2]);
        day = Number(m[3]);
    } else {
        m = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
        if (!m) return null;
        day = Number(m[1]);
        month = Number(m[2]);
        year = Number(m[3]);
    }

    const birth = new Date(year, month - 1, day);
    if (
        birth.getFullYear() !== year ||
        birth.getMonth() !== month - 1 ||
        birth.getDate() !== day
    ) return null;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (birth > today) return { future: true };

    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    let days = today.getDate() - birth.getDate();

    if (days < 0) {
        months -= 1;
        const prevMonthDays = new Date(today.getFullYear(), today.getMonth(), 0).getDate();
        days += prevMonthDays;
    }
    if (months < 0) {
        years -= 1;
        months += 12;
    }

    const totalDays = Math.floor((today - birth) / 86400000);
    const totalWeeks = Math.floor(totalDays / 7);

    let nextBday = new Date(today.getFullYear(), month - 1, day);
    if (nextBday < today) nextBday = new Date(today.getFullYear() + 1, month - 1, day);
    const daysToBday = Math.ceil((nextBday - today) / 86400000);

    return {
        formattedDob: `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`,
        years,
        months,
        days,
        totalWeeks,
        totalDays,
        daysToBday,
    };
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

// ===================== NEW STYLISH MENUS (.menu, .menu2 TABLES, .menu3 & .menu4) =====================
const knownUsers = new Set();

function menuGrid(items) {
    const rows = [];
    for (let i = 0; i < items.length; i += 2) {
        rows.push(`${items[i].padEnd(16)}${items[i + 1] || ""}`.trimEnd());
    }
    return "```\n" + rows.join("\n") + "\n```";
}

function buildMenu() {
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    const up = formatUptime(Date.now() - startTime);
    const section = (title, items) => [`*${title}*`, ...items.map((c) => `  ▸ ${c}`), ``];
    return [
        `✨ *${CONFIG.BOT_NAME}* ✨`,
        `━━━━━━━━━━━━━━━━`,
        `👤 ${CONFIG.OWNER_NAME}`,
        `⏱ ${up}`,
        `📶 ${settings.mode.toUpperCase()}`,
        `🔤 Prefix: ${settings.noPrefix ? "OFF (NoPrefix)" : p}`,
        `🔗 Sessions: ${extraSockets.size}`,
        `━━━━━━━━━━━━━━━━`,
        ``,
        ...section("🏠 MAIN", ["menu", "menu2", "menu3", "menu4", "settings", "mode", "ping", "ping2", "uptime", "runtime"].map((c) => p + c)),
        ...section("🎛️ TOGGLES & ADMIN", ["autostatusview", "alwaysonline", "autodl", "autoreact", "autobgm", "btnmode", "setprefix", "noprefix", "setsudo"].map((c) => p + c)),
        ...section("🎵 MEDIA & TOOLS", ["play", "song", "ytmp4", "mp3", "ptv", "tourl", "age", "calc", "qr", "image", "pair"].map((c) => p + c)),
        ...section("⚙️ SYSTEM & CONNECT", ["repo", "restart", "update", `${p}connect <SID>`, `rahulaiconnect=<SID>`]),
        ...section("📸 STATUS REPLY", ["send", "sent", "give"]),
    ].join("\n").trim();
}

function chunkTableRows(items, cols = 3) {
    const rows = [];
    for (let i = 0; i < items.length; i += cols) {
        const slice = items.slice(i, i + cols);
        while (slice.length < cols) slice.push("");
        rows.push(slice.map((cmd) => ({ title: cmd, pull: cmd })));
    }
    return rows;
}

// Native WhatsApp Table Menu V2 (image header + real grid table card with ALL commands & pull actions)
async function sendWhatsAppTableMenu(sock, remoteJid, msg, userName = "USER") {
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    const mb = (b) => Math.round(b / 1024 / 1024);
    const platform = os.platform() === "linux" ? "Linux" : os.platform();
    const headerCaption = [
        `*${CONFIG.BOT_NAME}*`,
        `_v2 · ${settings.mode} mode · ${platform}_`,
        ``,
        `*Owner:* ${CONFIG.OWNER_NAME}`,
        `*User:* ${userName}`,
        `*Free RAM:* ${mb(os.freemem())} MB of ${mb(os.totalmem())} MB`,
        `*Sessions:* ${extraSockets.size}`,
    ].join("\n");

    try {
        await sock.sendMessage(remoteJid, {
            image: { url: CONFIG.MENU_IMAGE },
            caption: headerCaption,
        }, { quoted: msg });
    } catch {}

    const tableRows = [
        {
            header: "GENERAL",
            items: [
                `${p}menu`, `${p}menu2`, `${p}menu3`, `${p}menu4`,
                `${p}settings`, `${p}mode`, `${p}ping`, `${p}ping2`,
                `${p}uptime`, `${p}runtime`,
            ],
        },
        {
            header: "TOGGLES & ADMIN",
            items: [
                `${p}autostatusview`, `${p}alwaysonline`, `${p}autodl`, `${p}autoreact`,
                `${p}autobgm`, `${p}btnmode`, `${p}setprefix`, `${p}noprefix`,
                `${p}setsudo`,
            ],
        },
        {
            header: "MEDIA & TOOLS",
            items: [
                `${p}play`, `${p}song`, `${p}ytmp4`, `${p}video`,
                `${p}mp3`, `${p}ptv`, `${p}tourl`, `${p}upload`,
                `${p}geturl`, `${p}uguu`, `${p}age`, `${p}agecalc`,
                `${p}agecalculator`, `${p}calc`, `${p}qr`, `${p}image`,
                `${p}pair`,
            ],
        },
        {
            header: "SYSTEM & CONNECT",
            items: [
                `${p}repo`, `${p}restart`, `${p}update`, `${p}connect`,
                "rahulaiconnect=", `${p}status`, "send", "sent",
                "give",
            ],
        },
    ];

    try {
        const protoRows = tableRows.map((sec) => ({
            title: sec.header,
            rows: chunkTableRows(sec.items, 3),
        }));

        const content = proto.Message.fromObject({
            interactiveMessage: {
                header: {
                    title: `${CONFIG.BOT_NAME} · ${settings.mode} mode`,
                    hasMediaAttachment: false,
                },
                body: {
                    text: `Prefix: ${settings.noPrefix ? "NO-PREFIX" : p} · Uptime: ${formatUptime(Date.now() - startTime)}`,
                },
                footer: {
                    text: `${CONFIG.OWNER_NAME} · Table`,
                },
                nativeFlowMessage: {
                    buttons: [
                        {
                            name: "table",
                            buttonParamsJson: JSON.stringify({
                                title: `${CONFIG.BOT_NAME} MENU`,
                                pull: true,
                                rows: protoRows,
                            }),
                        },
                    ],
                },
            },
        });

        const waMsg = generateWAMessageFromContent(remoteJid, content, {
            userJid: jidNormalizedUser(sock.user?.id || "0@s.whatsapp.net"),
            quoted: msg,
        });
        await sock.relayMessage(remoteJid, waMsg.message, { messageId: waMsg.key.id });
        return;
    } catch (err) {
        console.log("[MENU2] Native table fallback:", err?.message || err);
    }

    // Fallback if client/Baileys does not render native table
    const grid = [
        `*GENERAL*`, menuGrid([`${p}menu`, `${p}menu2`, `${p}menu3`, `${p}menu4`, `${p}settings`, `${p}mode`, `${p}ping`, `${p}ping2`, `${p}uptime`, `${p}runtime`]),
        `*TOGGLES & ADMIN*`, menuGrid([`${p}autostatusview`, `${p}alwaysonline`, `${p}autodl`, `${p}autoreact`, `${p}autobgm`, `${p}btnmode`, `${p}setprefix`, `${p}noprefix`, `${p}setsudo`]),
        `*MEDIA & TOOLS*`, menuGrid([`${p}play`, `${p}song`, `${p}ytmp4`, `${p}video`, `${p}mp3`, `${p}ptv`, `${p}tourl`, `${p}upload`, `${p}geturl`, `${p}uguu`, `${p}age`, `${p}agecalc`, `${p}calc`, `${p}qr`, `${p}image`, `${p}pair`]),
        `*SYSTEM & CONNECT*`, menuGrid([`${p}repo`, `${p}restart`, `${p}update`, `${p}connect`, "rahulaiconnect=", `${p}status`, "send", "sent", "give"]),
    ].join("\n");
    await sock.sendMessage(remoteJid, { text: grid }, { quoted: msg });
}

function buildMenu4() {
    return [
        `⚡ *${CONFIG.BOT_NAME} POLL MENU V4* ⚡`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `• Mode: *${settings.mode.toUpperCase()}*`,
        `• Prefix: *${settings.noPrefix ? "NO-PREFIX" : CONFIG.PREFIX}*`,
        `• Uptime: *${formatUptime(Date.now() - startTime)}*`,
        `• Repo: ${CONFIG.REPO_URL}`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `Khalchya poll madhun option tap kara!`,
    ].join("\n");
}

function buildMenu3(userName) {
    const mb = (b) => Math.round(b / 1024 / 1024);
    const platform = os.platform() === "linux" ? "Linux" : os.platform();
    const p = settings.noPrefix ? "" : CONFIG.PREFIX;
    return [
        `# *${CONFIG.BOT_NAME}*`,
        `_v2 · ${settings.mode} mode · ${platform}_`,
        ``,
        `*Owner:* ${CONFIG.OWNER_NAME}`,
        `*User:* ${userName}`,
        `*Free RAM:* ${mb(os.freemem())} MB of ${mb(os.totalmem())} MB`,
        `*Users:* ${knownUsers.size}`,
        ``,
        `*GENERAL*`,
        menuGrid(["menu", "menu2", "menu3", "menu4"]),
        `*SETTINGS*`,
        menuGrid(["settings", "mode", "setprefix", "noprefix", "setsudo", "btnmode", "autostatusview", "alwaysonline"]),
        `*SYSTEM*`,
        menuGrid(["ping", "ping2", "uptime", "runtime", "repo", "restart", "update"]),
        `*SEARCH & MEDIA*`,
        menuGrid(["play", "song", "ytmp4", "image"]),
        `*TOOLS*`,
        menuGrid(["mp3", "ptv", "tourl", "age", "calc", "qr"]),
        `*CONNECT*`,
        menuGrid(["pair", "connect", "rahulaiconnect="]),
        `*STATUS*`,
        menuGrid(["send", "sent", "give"]),
        `_Prefix: ${settings.noPrefix ? "OFF" : p} · send/sent/give status la reply kara (prefix nako)._`,
    ].join("\n");
}

function buildSettingsText() {
    const flag = (v) => (v ? "ON ✅" : "OFF ❌");
    return [
        `⚙️ *${CONFIG.BOT_NAME} LIVE SETTINGS*`,
        `━━━━━━━━━━━━━━━━━━`,
        `• Mode: *${settings.mode.toUpperCase()}*`,
        `• Prefix: *${settings.prefix}*`,
        `• NoPrefix: *${flag(settings.noPrefix)}*`,
        `• Sudo Count: *${settings.sudo.length}*`,
        `• Extra Sessions: *${extraSockets.size}*`,
        `• AutoStatusView: *${flag(settings.autostatusview)}*`,
        `• AlwaysOnline: *${flag(settings.alwaysonline)}*`,
        `• AutoDL: *${flag(settings.autodl)}*`,
        `• AutoReact: *${flag(settings.autoreact)}*`,
        `• AutoBGM: *${flag(settings.autobgm)}*`,
        `━━━━━━━━━━━━━━━━━━`,
        `Tap buttons below to toggle ON/OFF.`,
    ].join("\n");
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

const KNOWN_COMMANDS = new Set([
    "connect", "menu", "menu2", "menu3", "menu4", "btnmode", "status",
    "uptime", "runtime", "calc", "qr", "tourl", "upload", "geturl", "uguu",
    "age", "agecalc", "agecalculator", "ytmp4", "video", "mp3", "ptv",
    "settings", "ping", "ping2", "mode", "autostatusview", "alwaysonline",
    "autodl", "autoreact", "autobgm", "play", "song", "image", "pair",
    "setprefix", "noprefix", "setsudo", "repo", "restart", "update",
]);

// ===================== SHARED MESSAGE HANDLERS =====================
function attachMessageHandlers(sock, { isExtra = false } = {}) {
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (!Array.isArray(messages) || messages.length === 0) return;

        for (let msg of messages) {
            if (!msg?.message) continue;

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
                toggle_noPrefix: "noPrefix",
            };
            if (toggleMap[rawBody]) {
                if (settings.mode === "private" && !isSudoOrOwner(sock, msg, senderJid) && !isExtra) continue;
                const key = toggleMap[rawBody];
                settings[key] = !settings[key];
                saveSettings(settings);
                if (key === "alwaysonline") {
                    await sock.sendPresenceUpdate(settings.alwaysonline ? "available" : "unavailable").catch(() => {});
                }
                await buttonJs.send(sock, remoteJid, msg, {
                    text: buildSettingsText(),
                    buttons: buttonJs.buildSettingsButtons(settings),
                });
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
                const isOwner = isSudoOrOwner(sock, msg, senderJid);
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

            // 6) Prefix OR NoPrefix Commands
            let withoutPrefix = "";
            if (body.startsWith(CONFIG.PREFIX)) {
                withoutPrefix = body.slice(CONFIG.PREFIX.length).trim();
            } else if (settings.noPrefix) {
                const firstToken = body.trim().split(/\s+/)[0]?.toLowerCase() || "";
                if (KNOWN_COMMANDS.has(firstToken)) {
                    withoutPrefix = body.trim();
                } else {
                    continue;
                }
            } else {
                continue;
            }

            const isOwner = isSudoOrOwner(sock, msg, senderJid) || isExtra;
            if (settings.mode === "private" && !isOwner) return;

            const [cmdRaw, ...args] = withoutPrefix.split(/\s+/);
            let cmd = (cmdRaw || "").toLowerCase();
            if (cmd === "menu" && /^[234]$/.test(args[0] || "")) cmd += args[0];
            const query = args.join(" ").trim();

            const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

            switch (cmd) {
                case "setprefix": {
                    if (!isOwner) return reply("❌ Owner / sudo only.");
                    const nextVal = (args[0] || "").trim();
                    if (!nextVal) {
                        return reply(`Current Prefix: *${settings.prefix}* | NoPrefix: *${settings.noPrefix ? "ON" : "OFF"}*\nUsage: ${CONFIG.PREFIX}setprefix <symbol|false>`);
                    }
                    if (/^(false|off|none|no)$/i.test(nextVal)) {
                        settings.noPrefix = true;
                        saveSettings(settings);
                        return reply("✅ *setprefix false* -> NoPrefix mode *ON*! Aata prefix n Shift/dot nako, direct commands chaltil.");
                    }
                    settings.prefix = nextVal;
                    settings.noPrefix = false;
                    CONFIG.PREFIX = nextVal;
                    saveSettings(settings);
                    await reply(`✅ Prefix updated to *${nextVal}* (NoPrefix OFF)`);
                    break;
                }

                case "noprefix": {
                    if (!isOwner) return reply("❌ Owner / sudo only.");
                    const st = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(st)) return reply(`Usage: ${CONFIG.PREFIX}noprefix on | off`);
                    settings.noPrefix = st === "on";
                    saveSettings(settings);
                    await reply(`✅ NoPrefix *${st.toUpperCase()}*`);
                    break;
                }

                case "setsudo": {
                    if (!isOwner) return reply("❌ Owner / sudo only.");
                    const sub = (args[0] || "").toLowerCase();
                    const targetNum = (args[1] || "").replace(/\D/g, "") ||
                        jidToNumber(msg.message?.extendedTextMessage?.contextInfo?.participant || "");

                    if (sub === "list") {
                        return reply(`👑 *SUDO USERS (${settings.sudo.length})*\n${settings.sudo.length ? settings.sudo.map((n, i) => `${i + 1}. ${n}`).join("\n") : "_None_"}`);
                    }
                    if (sub === "add") {
                        if (!targetNum) return reply(`Usage: ${CONFIG.PREFIX}setsudo add <number>`);
                        if (!settings.sudo.includes(targetNum)) settings.sudo.push(targetNum);
                        saveSettings(settings);
                        return reply(`✅ Added *${targetNum}* to sudo.`);
                    }
                    if (sub === "del" || sub === "remove") {
                        if (!targetNum) return reply(`Usage: ${CONFIG.PREFIX}setsudo del <number>`);
                        settings.sudo = settings.sudo.filter((n) => n !== targetNum);
                        saveSettings(settings);
                        return reply(`🗑️ Removed *${targetNum}* from sudo.`);
                    }
                    await reply(`Usage:\n• ${CONFIG.PREFIX}setsudo add <number>\n• ${CONFIG.PREFIX}setsudo del <number>\n• ${CONFIG.PREFIX}setsudo list`);
                    break;
                }

                case "repo": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        text:
                            `📦 *${CONFIG.BOT_NAME} REPOSITORY*\n` +
                            `━━━━━━━━━━━━━━━━━━\n` +
                            `• Repo: ${CONFIG.REPO_URL}\n` +
                            `• Owner: *${CONFIG.OWNER_NAME}*\n` +
                            `• Clone: \`git clone ${CONFIG.REPO_URL}.git\``,
                        buttons: [
                            { id: `${CONFIG.PREFIX}menu`, text: "📋 Menu" },
                            { id: `${CONFIG.PREFIX}update`, text: "🔄 Update" },
                        ],
                    });
                    break;
                }

                case "restart": {
                    if (!isOwner) return reply("❌ Owner / sudo only.");
                    await reply(`♻️ *${CONFIG.BOT_NAME}* restarting...`);
                    shuttingDown = true;
                    setTimeout(() => process.exit(0), 700);
                    break;
                }

                case "update": {
                    if (!isOwner) return reply("❌ Owner / sudo only.");
                    await reply(`🔄 Checking *${CONFIG.REPO_URL}*...`);
                    const fetched = await runGit(["fetch", "origin"]);
                    if (!fetched.ok) {
                        return reply(`⚠️ Git update unavailable in this container.\nRepo: ${CONFIG.REPO_URL}`);
                    }
                    const pulled = await runGit(["pull", "--ff-only"]);
                    if (!pulled.ok) {
                        return reply(`❌ Git pull failed:\n${pulled.stderr || pulled.stdout}`);
                    }
                    await reply(`✅ *${CONFIG.BOT_NAME} UPDATED*\n\`\`\`\n${pulled.stdout || "Already up to date."}\n\`\`\`\nRestarting...`);
                    shuttingDown = true;
                    setTimeout(() => process.exit(0), 1000);
                    break;
                }

                case "ptv": {
                    const quotedVideo =
                        msg.message?.extendedTextMessage?.contextInfo?.quotedMessage?.videoMessage ||
                        msg.message?.videoMessage;
                    if (!quotedVideo) return reply(`Reply to a video with ${CONFIG.PREFIX}ptv`);
                    try {
                        const stream = await downloadContentFromMessage(quotedVideo, "video");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const videoBuf = Buffer.concat(chunks);
                        await sock.sendMessage(remoteJid, { video: videoBuf, ptv: true }, { quoted: msg });
                    } catch (err) {
                        await reply(`❌ PTV send failed: ${err?.message || "error"}`);
                    }
                    break;
                }

                case "connect": {
                    if (!query) {
                        return buttonJs.send(sock, remoteJid, msg, {
                            text: `Usage: ${CONFIG.PREFIX}connect <SESSION_ID> (or rahulaiconnect=<SESSION_ID>)`,
                            buttons: [{ id: "cmd_menu", text: "📋 Menu" }],
                        });
                    }
                    await connectWithSessionId(sock, remoteJid, msg, query);
                    break;
                }

                case "menu": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        text: buildMenu(),
                        buttons: [
                            { id: "cmd_menu2", text: "📊 Tables Menu V2" },
                            { id: "cmd_settings", text: "⚙️ Settings" },
                            { id: "cmd_ping", text: "🏓 Ping" },
                        ],
                    });
                    break;
                }

                case "menu2": {
                    await sendWhatsAppTableMenu(sock, remoteJid, msg, msg.pushName || senderJid.split("@")[0]);
                    break;
                }

                case "menu3": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        imageUrl: CONFIG.MENU_IMAGE,
                        list: true,
                        text: buildMenu3(msg.pushName || senderJid.split("@")[0]),
                        buttons: [
                            { id: "cmd_menu", text: "✦ Menu V1" },
                            { id: "cmd_menu2", text: "📊 Tables Menu V2" },
                            { id: "cmd_settings", text: "⚙️ Settings" },
                        ],
                    });
                    break;
                }

                case "menu4": {
                    await buttonJs.send(sock, remoteJid, msg, {
                        pollMenu4: true,
                        text: buildMenu4(),
                    });
                    break;
                }

                case "btnmode": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${CONFIG.PREFIX}btnmode on | off`);
                    settings.buttons = stateArg === "on";
                    saveSettings(settings);
                    await reply(`✅ Buttons *${stateArg.toUpperCase()}*`);
                    if (settings.buttons) {
                        await sendPollButtons(sock, remoteJid, menuButtons(), `⚡ ${CONFIG.BOT_NAME} MENU`);
                    } else {
                        await buttonJs.send(sock, remoteJid, msg, {
                            imageUrl: CONFIG.MENU_IMAGE,
                            list: true,
                            text: buildMenu(),
                        });
                    }
                    break;
                }

                case "status": {
                    await reply("📸 Status la reply karun *send*, *sent* kiva *give* pathva.");
                    break;
                }

                case "uptime": {
                    const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
                    await reply(
                        `⏱️ *${CONFIG.BOT_NAME} UPTIME*\n` +
                        `• Running: *${formatUptime(Date.now() - startTime)}*\n` +
                        `• RAM: *${mem} MB*\n` +
                        `• Mode: *${settings.mode.toUpperCase()}*\n` +
                        `• Extra Sessions: *${extraSockets.size}*`
                    );
                    break;
                }

                case "runtime": {
                    const mem = process.memoryUsage();
                    const mb = (n) => (n / 1024 / 1024).toFixed(1);
                    await reply(
                        `🖥️ *${CONFIG.BOT_NAME} RUNTIME*\n` +
                        `━━━━━━━━━━━━━━━━━━\n` +
                        `• Bot Uptime: *${formatUptime(Date.now() - startTime)}*\n` +
                        `• OS Uptime: *${formatUptime(os.uptime() * 1000)}*\n` +
                        `• Platform: *${os.platform()} (${os.arch()})*\n` +
                        `• Node: *${process.version}*\n` +
                        `• RSS RAM: *${mb(mem.rss)} MB*\n` +
                        `• Heap Used: *${mb(mem.heapUsed)} MB*\n` +
                        `• Free RAM: *${mb(os.freemem())} / ${mb(os.totalmem())} MB*\n` +
                        `• Prefix: *${settings.noPrefix ? "NO-PREFIX" : settings.prefix}*\n` +
                        `• Extra Sessions: *${extraSockets.size}*`
                    );
                    break;
                }

                case "calc": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}calc (1200 * 18) / 100`);
                    const ans = evalSafeMath(query);
                    if (ans === null) return reply("❌ Invalid math expression.");
                    await reply(`🧮 *${query}* = *${ans}*`);
                    break;
                }

                case "qr": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}qr <text or url>`);
                    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(query)}`;
                    try {
                        await sock.sendMessage(remoteJid, {
                            image: { url: qrUrl },
                            caption: `🔳 *${CONFIG.BOT_NAME} QR*\n${query}`,
                        }, { quoted: msg });
                    } catch {
                        await reply("❌ QR generate karnyat error aala.");
                    }
                    break;
                }

                case "tourl":
                case "upload":
                case "geturl":
                case "uguu": {
                    const quotedMedia = findQuotedMedia(msg);
                    if (!quotedMedia) {
                        return reply(
                            `┏━━━━━━━━━━━━━━━━━━━━┓\n` +
                            `┃ ᴇʀʀᴏʀ\n┃\n` +
                            `┃ ᴘʟᴇᴀꜱᴇ ʀᴇᴘʟʏ ᴛᴏ ᴀɴ\n` +
                            `┃ ɪᴍᴀɢᴇ, ᴠɪᴅᴇᴏ, ᴏʀ ᴀᴜᴅɪᴏ\n┃\n` +
                            `┃ ᴇxᴀᴍᴘʟᴇ: ${CONFIG.PREFIX}tourl\n` +
                            `┗━━━━━━━━━━━━━━━━━━━━┛`
                        );
                    }

                    await reply(
                        `┏━━━━━━━━━━━━━━━━━━━━┓\n` +
                        `┃ ᴜᴘʟᴏᴀᴅɪɴɢ...\n┃\n` +
                        `┃ ᴘʟᴇᴀꜱᴇ ᴡᴀɪᴛ ᴀ ᴍᴏᴍᴇɴᴛ\n` +
                        `┗━━━━━━━━━━━━━━━━━━━━┛`
                    );

                    try {
                        const stream = await downloadContentFromMessage(quotedMedia.media, quotedMedia.type);
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const buffer = Buffer.concat(chunks);
                        if (!buffer.length) throw new Error("Failed to download quoted file");

                        const uploadUrl = await uploadBufferToSamCdn(buffer);
                        const fileSizeKB = (buffer.length / 1024).toFixed(2);
                        const fileSizeMB = (buffer.length / (1024 * 1024)).toFixed(2);

                        await reply(
                            `┏━━━━━━━━━━━━━━━━━━━━┓\n` +
                            `┃ ᴜᴘʟᴏᴀᴅ ꜱᴜᴄᴄᴇꜱꜱꜰᴜʟ\n┃\n` +
                            `┃ ᴛʏᴘᴇ: ${quotedMedia.type.toUpperCase()}\n` +
                            `┃ ꜱɪᴢᴇ: ${fileSizeKB} ᴋʙ (${fileSizeMB} ᴍʙ)\n` +
                            `┃ ᴜʀʟ: ${uploadUrl}\n┃\n` +
                            `┃ ᴜᴘʟᴏᴀᴅᴇᴅ\n` +
                            `┗━━━━━━━━━━━━━━━━━━━━┛`
                        );
                    } catch (err) {
                        console.error("Tourl Error:", err);
                        await reply(
                            `┏━━━━━━━━━━━━━━━━━━━━┓\n` +
                            `┃ ᴜᴘʟᴏᴀᴅ ꜰᴀɪʟᴇᴅ\n┃\n` +
                            `┃ ᴇʀʀᴏʀ: ${err?.message || "Upload failed"}\n┃\n` +
                            `┃ ᴘʟᴇᴀꜱᴇ ᴛʀʏ ᴀɢᴀɪɴ\n` +
                            `┗━━━━━━━━━━━━━━━━━━━━┛`
                        );
                    }
                    break;
                }

                case "age":
                case "agecalc":
                case "agecalculator": {
                    if (!query) {
                        return reply(`Usage: ${CONFIG.PREFIX}age YYYY-MM-DD (or DD-MM-YYYY)\nExample: ${CONFIG.PREFIX}age 20-12-2006`);
                    }
                    const info = calculateAgeDetails(query);
                    if (!info) return reply("❌ Invalid date format. Use `YYYY-MM-DD` or `DD-MM-YYYY`.");
                    if (info.future) return reply("❌ Birthdate future madhe asu shakat nahi.");

                    await reply(
                        `🎂 *${CONFIG.BOT_NAME} AGE CALCULATOR*\n` +
                        `━━━━━━━━━━━━━━━━━━\n` +
                        `• DOB: *${info.formattedDob}*\n` +
                        `• Age: *${info.years} years, ${info.months} months, ${info.days} days*\n` +
                        `• Total Weeks: *${info.totalWeeks.toLocaleString()}*\n` +
                        `• Total Days: *${info.totalDays.toLocaleString()}*\n` +
                        `• Next Birthday: *${info.daysToBday === 0 ? "Today! 🎉" : `in ${info.daysToBday} days`}*`
                    );
                    break;
                }

                case "ytmp4":
                case "video": {
                    const targetUrl = extractFirstUrl(query) || extractFirstUrl(extractText({ message: msg.message?.extendedTextMessage?.contextInfo?.quotedMessage }));
                    if (!targetUrl) {
                        return reply(`Usage: ${CONFIG.PREFIX}ytmp4 <youtube_url>`);
                    }
                    await reply(`🎬 Downloading MP4 via *${CONFIG.BOT_NAME}*...`);
                    try {
                        const dl = await fetchAbzYtDownload(targetUrl);
                        if (!dl.videoUrl) {
                            return reply("❌ MP4 download link API kadun milala nahi.");
                        }
                        const res = await fetch(dl.videoUrl);
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        const buf = Buffer.from(await res.arrayBuffer());
                        await sock.sendMessage(remoteJid, {
                            video: buf,
                            mimetype: "video/mp4",
                            caption: `🎬 *${dl.title}*\n_${CONFIG.BOT_NAME}_`,
                        }, { quoted: msg });
                    } catch (err) {
                        await reply(`❌ YTMP4 error: ${err?.message || "failed"}`);
                    }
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
                    await buttonJs.send(sock, remoteJid, msg, {
                        text: buildSettingsText(),
                        buttons: buttonJs.buildSettingsButtons(settings),
                    });
                    break;
                }

                case "ping": {
                    const t0 = Date.now();
                    const sent = await reply("🏓 Pinging...");
                    const lat = Date.now() - t0;
                    await buttonJs.send(sock, remoteJid, msg, {
                        text: `⚡ *${CONFIG.BOT_NAME} Pong!*\n📶 Speed: *${lat}ms*`,
                        buttons: [{ id: "cmd_menu", text: "📋 Menu" }],
                    }).catch(() =>
                        sock.sendMessage(remoteJid, {
                            text: `⚡ *${CONFIG.BOT_NAME} Pong!*\n📶 Speed: *${lat}ms*`,
                            edit: sent?.key,
                        })
                    );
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
                        `• Prefix: ${settings.noPrefix ? "NO-PREFIX" : CONFIG.PREFIX}`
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
                    await reply(`✅ Mode set to *${nextMode.toUpperCase()}*`);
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

                case "play":
                case "song": {
                    if (!query) return reply(`Usage: ${CONFIG.PREFIX}${cmd} <song name>`);
                    await reply(`🎶 Searching *${query}* on ${CONFIG.BOT_NAME}...`);
                    try {
                        const top = await searchYouTubeYts2(query);
                        if (!top?.url) {
                            return reply(`🔎 Found query: *${query}* (No video result from yts2).`);
                        }

                        const sentAudio = await sendPlayAudioWithFallback(sock, remoteJid, msg, top);

                        await sock.sendMessage(remoteJid, {
                            ...(top.thumbnail
                                ? { image: { url: top.thumbnail }, caption: `🎧 *${top.title}*${top.duration ? `\n⏱ ${top.duration}` : ""}\n🔗 ${top.url}${sentAudio ? "\n✅ Audio sent!" : "\n⚠️ Audio API did not return stream (set YTAUDIO_API_URL env if needed)."}` }
                                : { text: `🎧 *${top.title}*${top.duration ? `\n⏱ ${top.duration}` : ""}\n🔗 ${top.url}${sentAudio ? "\n✅ Audio sent!" : "\n⚠️ Audio API did not return stream (set YTAUDIO_API_URL env if needed)."}` }),
                        }, { quoted: msg });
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
                            await buttonJs.send(sock, remoteJid, msg, {
                                text: `🔐 *${CONFIG.BOT_NAME} PAIR CODE*\n📱 Number: ${digits}\n🔢 Code: *${data.code}*`,
                                buttons: [{ id: "cmd_menu", text: "📋 Menu" }],
                            });
                        } else {
                            await reply(`❌ Pair error: ${data?.error || "Failed to generate code"}`);
                        }
                    } catch (err) {
                        await reply(`❌ Pair API unreachable: ${err?.message || "error"}`);
                    }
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
                        `🔹 Prefix: ${settings.noPrefix ? "NO-PREFIX" : CONFIG.PREFIX}`,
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
