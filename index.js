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
    SETTINGS_FILE: path.join(os.tmpdir(), "rahul-ai-settings.json"),
    STARTUP_LOCK_FILE: path.join(os.tmpdir(), "rahul-ai-startup-once.lock"),
    AUTH_DIR: path.join(os.tmpdir(), "rahul-ai-auth"),
};

const DEFAULT_SETTINGS = {
    autostatusview: true,
    alwaysonline: false,
    mode: "public", // "public" | "private"
    autodl: true,
    autoreact: true,
    autobgm: false,
    menuStyle: 1, // 1..100
    menuSize: "default", // "small" | "default" | "big"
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
    startupSentGlobal = true; // atomic in-memory claim BEFORE any await

    try {
        ensureDir(path.dirname(CONFIG.STARTUP_LOCK_FILE));
        const existing = fs.existsSync(CONFIG.STARTUP_LOCK_FILE)
            ? JSON.parse(fs.readFileSync(CONFIG.STARTUP_LOCK_FILE, "utf8"))
            : {};
        if (existing && existing[key]) {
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
    "\x1b[38;5;196m", // Red
    "\x1b[38;5;208m", // Orange
    "\x1b[38;5;226m", // Yellow
    "\x1b[38;5;46m",  // Neon Green
    "\x1b[38;5;51m",  // Cyan
    "\x1b[38;5;21m",  // Blue
    "\x1b[38;5;129m", // Purple
    "\x1b[38;5;201m", // Magenta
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
            res.end(
                JSON.stringify({
                    status: "ok",
                    healthy: true,
                    bot: CONFIG.BOT_NAME,
                    owner: CONFIG.OWNER_NAME,
                    connected: isConnected,
                    reconnectAttempts,
                    menuStyle: settings.menuStyle,
                    menuSize: settings.menuSize,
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
    const m = msg?.message;
    if (!m) return "";
    return (
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.videoMessage?.caption ||
        m.buttonsResponseMessage?.selectedButtonId ||
        m.templateButtonReplyMessage?.selectedId ||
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

// ===================== SESSION LOADER (ENV-BACKED) =====================
async function hydrateSessionFromSessionId(sessionId, force = false) {
    ensureDir(CONFIG.AUTH_DIR);
    const credsPath = path.join(CONFIG.AUTH_DIR, "creds.json");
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
                    console.log("[SESSION] Hydrated from short session token.");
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
        console.log("[SESSION] Hydrated creds.json from MEGA.");
        return true;
    } catch (err) {
        console.log("[SESSION] MEGA hydrate skipped/failed:", err?.message || err);
        return false;
    }
}

async function hydrateSessionFromEnv() {
    return hydrateSessionFromSessionId(CONFIG.SESSION_ID, false);
}

// ===================== DIRECT WHATSAPP AUTO-CONNECT =====================
async function connectWithSessionId(sock, remoteJid, msg, rawSessionId) {
    const cleanSid = String(rawSessionId || "").trim();
    if (!cleanSid) {
        return sock.sendMessage(remoteJid, {
            text: "❌ Session ID empty aahe. Use:\n`rahulaiconnect=RAHUL-AI~...`",
        }, { quoted: msg });
    }

    await sock.sendMessage(remoteJid, {
        text: `⚡ *${CONFIG.BOT_NAME} AUTO CONNECT*\nSession apply hotoy, thamb...`,
    }, { quoted: msg });

    CONFIG.SESSION_ID = cleanSid;
    process.env.SESSION_ID = cleanSid;
    startupSentGlobal = false;

    try {
        fs.rmSync(CONFIG.AUTH_DIR, { recursive: true, force: true });
    } catch {}

    const ok = await hydrateSessionFromSessionId(cleanSid, true);
    if (!ok) {
        return sock.sendMessage(remoteJid, {
            text: "❌ Session hydrate nahi zala. `RAHUL-AI~...` format check kara.",
        }, { quoted: msg });
    }

    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
    isStarting = false;
    isConnected = false;
    reconnectAttempts = 0;

    await sock.sendMessage(remoteJid, {
        text: `✅ *${CONFIG.BOT_NAME} CONNECTED*\nBot lagech navin session sobat connect hotoy!`,
    }, { quoted: msg });

    startBot().catch((err) => {
        console.log("[CONNECT] Error:", err?.message || err);
    });
}

// ===================== 100 UNIQUE MENU STYLES =====================
const MENU_THEMES = [
    ["⚡", "╔", "═", "╗", "║", "╚", "╝", "CYBER"],
    ["🔥", "┏", "━", "┓", "┃", "┗", "┛", "BLAZE"],
    ["👑", "╭", "─", "╮", "│", "╰", "╯", "ROYAL"],
    ["🌹", "◈", "┄", "◈", "┆", "◈", "◈", "ROSE"],
    ["💎", "❖", "═", "❖", "║", "❖", "❖", "DIAMOND"],
    ["🛸", "┌", "─", "┐", "│", "└", "┘", "ORBIT"],
    ["🌸", "✿", "┈", "✿", "⋮", "✿", "✿", "SAKURA"],
    ["💯", "▰", "▬", "▰", "▮", "▰", "▰", "ULTRA"],
    ["💥", "✦", "═", "✦", "┃", "✦", "✦", "NOVA"],
    ["🤖", "╠", "═", "╣", "║", "╚", "╝", "MATRIX"],
];

function getMenuTheme(styleNum) {
    const idx = ((Number(styleNum) || 1) - 1 + 100) % 100;
    const base = MENU_THEMES[idx % MENU_THEMES.length];
    const badges = ["PRO", "MAX", "X", "NEO", "CORE", "LITE", "VORTEX", "PULSE", "ZEN", "APEX"];
    const tag = badges[Math.floor(idx / 10) % badges.length];
    return {
        id: idx + 1,
        icon: base[0],
        tl: base[1],
        h: base[2],
        tr: base[3],
        v: base[4],
        bl: base[5],
        br: base[6],
        name: `${base[7]}-${tag} #${idx + 1}`,
    };
}

function buildMenuByStyle(styleNum, sizeOverride = null) {
    const p = CONFIG.PREFIX;
    const size = sizeOverride || settings.menuSize || "default";
    const t = getMenuTheme(styleNum);
    const up = formatUptime(Date.now() - startTime);

    const cmds = [
        `${p}menu`, `${p}menu2`, `${p}menustyle <1-100>`, `${p}menusize <small|default|big>`,
        `${p}settings`, `${p}ping`, `${p}ping2`, `${p}mode <public|private>`,
        `${p}autostatusview`, `${p}alwaysonline`, `${p}autodl`, `${p}autoreact`, `${p}autobgm`,
        `${p}play <query>`, `${p}song <query>`, `${p}mp3`, `${p}image <prompt>`, `${p}pair <num>`,
    ];

    if (size === "small") {
        return `${t.icon} *${CONFIG.BOT_NAME}* [${t.name}] · ${cmds.slice(0, 10).join(" · ")} · Reply status: send/sent/give`;
    }

    const line = t.h.repeat(24);
    const header = [
        `${t.tl}${line}${t.tr}`,
        `${t.v} ${t.icon} *${CONFIG.BOT_NAME}* — *${t.name}*`,
        `${t.v} 👑 Owner: ${CONFIG.OWNER_NAME} | Mode: ${settings.mode.toUpperCase()}`,
        `${t.v} ⏱️ Up: ${up} | Prefix: \`${p}\``,
        `${t.bl}${line}${t.br}`,
    ];

    if (size === "big") {
        const detailed = cmds.map((c, i) => `${t.v} ${String(i + 1).padStart(2, "0")}. ${c}`);
        return [
            ...header,
            `${t.tl}${line}${t.tr}`,
            ...detailed,
            `${t.v} 🎬 Status Reply: send / sent / give (Video + MP3, no caption)`,
            `${t.bl}${line}${t.br}`,
        ].join("\n");
    }

    // default
    return [
        ...header,
        `${t.v} • ${cmds.slice(0, 6).join(" • ")}`,
        `${t.v} • ${cmds.slice(6, 12).join(" • ")}`,
        `${t.v} • ${cmds.slice(12).join(" • ")}`,
        `${t.v} 🎬 Status: send / sent / give`,
        `${t.bl}${line}${t.br}`,
    ].join("\n");
}

function buildSettingsText() {
    const flag = (v) => (v ? "ON ✅" : "OFF ❌");
    return [
        `⚙️ *${CONFIG.BOT_NAME} SETTINGS*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `• *Mode:* ${settings.mode.toUpperCase()}`,
        `• *Menu Style:* #${settings.menuStyle} / 100`,
        `• *Menu Size:* ${settings.menuSize.toUpperCase()}`,
        `• *AutoStatusView:* ${flag(settings.autostatusview)}`,
        `• *AlwaysOnline:* ${flag(settings.alwaysonline)}`,
        `• *AutoDL (Chat Only):* ${flag(settings.autodl)}`,
        `• *AutoReact:* ${flag(settings.autoreact)}`,
        `• *AutoBGM:* ${flag(settings.autobgm)}`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `Use \`${CONFIG.PREFIX}<feature> on|off\` to toggle.`,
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
    if (reconnectTimer) return;
    reconnectAttempts += 1;
    const delayMs = Math.min(2000 * Math.pow(1.5, Math.min(reconnectAttempts - 1, 5)), 15000);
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
                        `🎨 Menu Style: #${settings.menuStyle}/100 (${settings.menuSize})`,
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
                scheduleReconnect(code);
            }
        });

        sock.ev.on("messages.upsert", async ({ messages, type }) => {
            if (!Array.isArray(messages) || messages.length === 0) return;

            for (const msg of messages) {
                if (!msg?.message) continue;

                const remoteJid = msg.key.remoteJid || "";
                const isStatus = remoteJid === "status@broadcast";

                // 1) Auto Status View (handle both notify & append batches)
                if (isStatus) {
                    if (settings.autostatusview) {
                        await markStatusViewed(sock, msg);
                    }
                    continue;
                }

                if (type !== "notify") continue;

                const senderJid = normalizeJid(msg.key.fromMe ? sock.user?.id : (msg.key.participant || remoteJid));
                const body = extractText(msg);

                // Always-online presence tick
                if (settings.alwaysonline) {
                    sock.sendPresenceUpdate("available").catch(() => {});
                }

                // 2) Auto React (skip status)
                if (settings.autoreact && !msg.key.fromMe) {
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

                // 3) Status Reply Media Sender ("send", "sent", "give" -> Video/Image + MP3, NO caption)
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

                // 4) Auto BGM (when enabled in chat)
                if (settings.autobgm && !body.startsWith(CONFIG.PREFIX) && !msg.key.fromMe) {
                    if (Math.random() < 0.15) {
                        await sock.sendMessage(remoteJid, { text: `🎵 *${CONFIG.BOT_NAME}* AutoBGM active!` }).catch(() => {});
                    }
                }

                // 5) AutoDL (ONLY in normal chats, NEVER on status@broadcast)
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
                const isOwner = msg.key.fromMe || senderJid === botJid;
                if (settings.mode === "private" && !isOwner) return;

                const withoutPrefix = body.slice(CONFIG.PREFIX.length).trim();
                const [cmdRaw, ...args] = withoutPrefix.split(/\s+/);
                const cmd = (cmdRaw || "").toLowerCase();
                const query = args.join(" ").trim();

                const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

                switch (cmd) {
                    case "connect": {
                        if (!query) {
                            return reply(`Usage: ${CONFIG.PREFIX}connect <SESSION_ID> (or rahulaiconnect=<SESSION_ID>)`);
                        }
                        await connectWithSessionId(sock, remoteJid, msg, query);
                        break;
                    }

                    case "menu": {
                        const text = buildMenuByStyle(settings.menuStyle);
                        if (settings.menuSize === "small") {
                            await reply(text);
                        } else {
                            try {
                                await sock.sendMessage(remoteJid, { image: { url: CONFIG.MENU_IMAGE }, caption: text }, { quoted: msg });
                            } catch {
                                await reply(text);
                            }
                        }
                        break;
                    }

                    case "menu2": {
                        const style2 = ((settings.menuStyle % 100) + 1);
                        const text = buildMenuByStyle(style2, "big");
                        try {
                            await sock.sendMessage(remoteJid, { image: { url: CONFIG.MENU_IMAGE }, caption: text }, { quoted: msg });
                        } catch {
                            await reply(text);
                        }
                        break;
                    }

                    case "menustyle": {
                        const arg = (args[0] || "").toLowerCase();
                        if (!arg) {
                            return reply(`Current: #${settings.menuStyle}/100. Usage: ${CONFIG.PREFIX}menustyle <1-100|random>`);
                        }
                        if (arg === "random") {
                            settings.menuStyle = Math.floor(Math.random() * 100) + 1;
                        } else {
                            const num = Number(arg);
                            if (!Number.isInteger(num) || num < 1 || num > 100) {
                                return reply(`Choose between 1 and 100 (or random).`);
                            }
                            settings.menuStyle = num;
                        }
                        saveSettings(settings);
                        await reply(`✅ Menu style set to *#${settings.menuStyle}* (${getMenuTheme(settings.menuStyle).name})`);
                        break;
                    }

                    case "menusize": {
                        const sz = (args[0] || "").toLowerCase();
                        if (!["small", "default", "big"].includes(sz)) {
                            return reply(`Usage: ${CONFIG.PREFIX}menusize small | default | big`);
                        }
                        settings.menuSize = sz;
                        saveSettings(settings);
                        await reply(`✅ Menu size set to *${sz.toUpperCase()}*`);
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
                        await reply(buildSettingsText());
                        break;
                    }

                    case "ping": {
                        const t0 = Date.now();
                        const sent = await reply("🏓 Pinging...");
                        const lat = Date.now() - t0;
                        await sock.sendMessage(remoteJid, {
                            text: `⚡ *${CONFIG.BOT_NAME} Pong!*\n📶 Speed: *${lat}ms*`,
                            edit: sent?.key,
                        }).catch(() => reply(`⚡ *${CONFIG.BOT_NAME} Pong!*\n📶 Speed: *${lat}ms*`));
                        break;
                    }

                    case "ping2": {
                        const mem = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
                        await reply(
                            `🛰️ *${CONFIG.BOT_NAME} DIAGNOSTICS*\n` +
                            `• Uptime: ${formatUptime(Date.now() - startTime)}\n` +
                            `• RAM: ${mem} MB\n` +
                            `• Mode: ${settings.mode.toUpperCase()}\n` +
                            `• Menu: #${settings.menuStyle} (${settings.menuSize})\n` +
                            `• Prefix: ${CONFIG.PREFIX}`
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
                            const searchUrl = `https://yt-search-api.vercel.app/api?q=${encodeURIComponent(query)}`;
                            const r = await fetch(searchUrl);
                            const j = await r.json().catch(() => ({}));
                            const top = j?.results?.[0] || j?.data?.[0];
                            if (!top?.url) {
                                return reply(`🔎 Found query: *${query}* (Configure audio API for direct MP3 stream).`);
                            }
                            await sock.sendMessage(remoteJid, {
                                text: `🎧 *${top.title || query}*\n🔗 ${top.url}`,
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
                                await reply(
                                    `🔐 *${CONFIG.BOT_NAME} PAIR CODE*\n` +
                                    `📱 Number: ${digits}\n` +
                                    `🔢 Code: *${data.code}*`
                                );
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

startHealthServer();
printLedBanner(0, "BOOTING");
startBot();
