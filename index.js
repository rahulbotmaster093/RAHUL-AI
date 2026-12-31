import { AsyncLocalStorage } from "node:async_hooks";
import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import http from "http";
import crypto from "crypto";
import { spawn } from "child_process";
import { createRequire } from "module";
import pino from "pino";

// Use ffmpeg-static on hosts without a system ffmpeg binary.
const require = createRequire(import.meta.url);
let FFMPEG_BIN = String(process.env.FFMPEG_PATH || "ffmpeg").trim();
try {
    const bundledFfmpeg = require("ffmpeg-static");
    if (bundledFfmpeg) FFMPEG_BIN = bundledFfmpeg;
} catch {
    // The system ffmpeg binary remains a supported fallback.
}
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
    generateWAMessageFromContent,
} from "@whiskeysockets/baileys";

// shown on WhatsApp after an update is deployed (edit this with every change)
const BOT_RELEASE = "V1.4.10";
const CHANGELOG = [
    "Menu photo shows the full banner; footer removed",
    "New YTDL API added for video, song and AutoDL",
    "Video 'broken file' error fixed",
    "All existing commands retained",
];

const updater = (() => {
    // ===================== RAHUL AI UPDATE CHECKER =====================
    // Sends the owner a WhatsApp message when the code changes on github.com.
    // "update now" -> Render redeploy (needs the RENDER_DEPLOY_HOOK env variable)
    const CHECK_EVERY_MS = Number(process.env.UPDATE_CHECK_MS || 3 * 60 * 1000);

    let runningSha = String(process.env.RENDER_GIT_COMMIT || "").trim();
    let notifiedSha = "";
    let timer = null;

    // the public commit feed has no API rate limit (used when the API answers 403)
    async function latestFromFeed(repo) {
        const res = await fetch(`https://github.com/${repo}/commits/main.atom`, { headers: { "User-Agent": "RAHUL-AI" }, signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
        const entry = (await res.text()).split("<entry>")[1] || "";
        const sha = entry.match(/Commit\/([0-9a-f]{40})/)?.[1];
        if (!sha) throw new Error("GitHub feed could not be read");
        const unescape = (t) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
        const message = unescape(entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").trim();
        return { sha, message, date: Date.parse(entry.match(/<updated>(.*?)<\/updated>/)?.[1] || "") || 0 };
    }

    async function latestCommit(repo) {
        return latestFromFeed(repo);
    }

    async function updateStatus(repo) {
        const latest = await latestCommit(repo);
        if (!runningSha) runningSha = latest.sha;
        return { ...latest, running: runningSha, isNew: latest.sha !== runningSha };
    }

    async function redeploy() {
        const hook = String(process.env.RENDER_DEPLOY_HOOK || "").trim();
        if (!hook) return { ok: false, reason: "Add RENDER_DEPLOY_HOOK in Render → Environment (copy it from Render → Settings → Deploy Hook)." };
        const res = await fetch(hook, { method: "POST", signal: AbortSignal.timeout(30000) });
        if (!res.ok) return { ok: false, reason: `Render HTTP ${res.status} (check RENDER_DEPLOY_HOOK)` };
        return { ok: true };
    }

    function startUpdateWatcher({ repo, isEnabled, notify }) {
        if (timer) return;
        const check = async () => {
            if (!isEnabled()) return;
            try {
                const info = await updateStatus(repo);
                // a commit made shortly before this start was just deployed
                const deployed = !info.isNew;
                const key = `${deployed ? "done" : "new"}:${info.sha}`;
                if (key !== notifiedSha && await notify({ ...info, deployed, key })) notifiedSha = key;
            } catch (err) {
                console.log("[UPDATE] Check fail:", err?.message || err);
            }
        };
        timer = setInterval(check, CHECK_EVERY_MS);
        timer.unref?.();
        setTimeout(check, 30000).unref?.();
    }

    return { updateStatus, redeploy, startUpdateWatcher };
})();

// ===================== CONFIG (RAHUL AI) =====================
console.log(`[FFMPEG] binary: ${FFMPEG_BIN}`);
const DATA_DIR = path.resolve(String(process.env.RAHUL_DATA_DIR || path.join(process.cwd(), "data")).trim());
const CONFIG = {
    DATA_DIR,
    BOT_NAME: "RAHUL AI",
    OWNER_NAME: "RAHUL MASTER",
    OWNER_NUMBER: "919356730236",
    PREFIX: "false",
    MENU_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    MENU_HEADER_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    STARTUP_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    ALIVE_IMAGE: "https://sam-cdn.zone.id/files/zLYtbiKppG.jpg",
    GITHUB_REPO: "rahulbotmaster093/RAHUL-AI",
    GITHUB_REPO_LABEL: "rahulbotmaster093/RAHUL'AI",
    GEMINI_API_KEY: String(process.env.GEMINI_API_KEY || "").trim(),
    GEMINI_MODEL: String(process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
    SAYAN_API_URL: "https://api.sayan-nexuswork.workers.dev",
    YTDL_API_URL: "https://api-abztech.apps.mistral.run/download/ytdl?url=",
    PORT: Number(process.env.PORT || 8000),
    SESSION_ID: String(process.env.SESSION_ID || "").trim(),
    PAIR_API_URL: String(process.env.PAIR_API_URL || "https://rahul-ai-pair.onrender.com/pair").replace(/\/+$/, ""),
    SETTINGS_FILE: path.join(DATA_DIR, "rahul-ai-settings.json"),
    STARTUP_LOCK_FILE: path.join(os.tmpdir(), "rahul-ai-startup-once.lock"),
    STARTUP_TTL_MS: Number(process.env.STARTUP_TTL_MS || 10 * 60 * 1000),
    AUTH_DIR: path.join(DATA_DIR, "rahul-ai-auth"),
    EXTRA_SESSIONS_DIR: path.join(DATA_DIR, "rahul-ai-sessions"),
};

try {
    fs.mkdirSync(CONFIG.DATA_DIR, { recursive: true });
} catch (err) {
    console.log("[STORAGE] Data directory unavailable:", err?.message || err);
}

function migrateLegacyDirectory(oldPath, newPath) {
    try {
        if (oldPath !== newPath && fs.existsSync(oldPath) && !fs.existsSync(newPath)) {
            fs.mkdirSync(path.dirname(newPath), { recursive: true });
            fs.cpSync(oldPath, newPath, { recursive: true });
        }
    } catch (err) {
        console.log("[STORAGE] Legacy directory migration skipped:", err?.message || err);
    }
}

migrateLegacyDirectory(path.join(os.tmpdir(), "rahul-ai-auth"), CONFIG.AUTH_DIR);
migrateLegacyDirectory(path.join(os.tmpdir(), "rahul-ai-sessions"), CONFIG.EXTRA_SESSIONS_DIR);

const DEFAULT_SETTINGS = {
    autostatusview: true,
    alwaysonline: false,
    mode: "public",
    autoreact: false,
    autodl: true,
    autoping: false,
    autoread: false,
    afk: "",
    autoupdate: true,
    antiDelete: "off",
    menutable: false,
    menuTheme: "canvas",
    autobgm: false,
    autovoice: false,
    commandReact: true,
    bgmUrl: "https://files.catbox.moe/ec3bbg.mp3",
    voiceUrl: "",
    menuImageMode: "multi",
    noprefix: true,
    prefix: ".",
    botName: CONFIG.BOT_NAME,
    ownerName: CONFIG.OWNER_NAME,
    ownerNumber: CONFIG.OWNER_NUMBER,
    menuImage: CONFIG.MENU_IMAGE,
    tableImage: "", // photo set with setimg for the table menu
    aliveImage: CONFIG.ALIVE_IMAGE,
    menuStyle: "default",
    themeId: 1,
    pingStyle: "⚡ {bot} Pong! | {ms}ms",
    statusCaption: "",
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

function normalizeAlwaysOnline(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    return /^(?:1|true|on|yes|enabled)$/i.test(String(value ?? "").trim());
}

function normalizePrefix(value) {
    for (const candidate of [value, DEFAULT_SETTINGS.prefix, "."]) {
        const prefix = String(candidate ?? "").trim();
        if (/^[^\p{L}\p{N}\s]{1,5}$/u.test(prefix)) return prefix;
    }
    return ".";
}

function loadSettings() {
    try {
        const oldSettingsFile = path.join(os.tmpdir(), "rahul-ai-settings.json");
        if (!fs.existsSync(CONFIG.SETTINGS_FILE) && oldSettingsFile !== CONFIG.SETTINGS_FILE && fs.existsSync(oldSettingsFile)) {
            fs.mkdirSync(path.dirname(CONFIG.SETTINGS_FILE), { recursive: true });
            fs.copyFileSync(oldSettingsFile, CONFIG.SETTINGS_FILE);
        }
        if (fs.existsSync(CONFIG.SETTINGS_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(CONFIG.SETTINGS_FILE, "utf8"));
            return { ...DEFAULT_SETTINGS, ...parsed };
        }
    } catch {}
    return { ...DEFAULT_SETTINGS };
}

function saveSettings(nextSettings) {
    try {
        fs.mkdirSync(path.dirname(CONFIG.SETTINGS_FILE), { recursive: true });
        fs.writeFileSync(CONFIG.SETTINGS_FILE, JSON.stringify(nextSettings, null, 2));
    } catch (err) {
        console.log("[SETTINGS] Save failed:", err?.message || err);
    }
}

function storageStatus() {
    return "✅ Settings saved locally (a redeploy on Render resets them).";
}

// one-time cleanup: leave the old settings group made by an earlier version
async function leaveOldSettingsGroup(sock) {
    try {
        const groups = Object.values(await sock.groupFetchAllParticipating());
        for (const g of groups) {
            if (g.subject === "RAHUL AI SETTINGS" && g.participants?.length === 1 && String(g.desc || "").startsWith("RAHULCFG:")) await sock.groupLeave(g.id);
        }
    } catch (err) { console.log("[CLEANUP]", err?.message || err); }
}

const BASE_SETTINGS = { ...DEFAULT_SETTINGS };

// values from Render -> Environment (used when nothing is saved yet)
for (const [env, key] of [["BOT_NAME", "botName"], ["OWNER_NAME", "ownerName"], ["OWNER_NUMBER", "ownerNumber"], ["BOT_IMAGE", "menuImage"], ["BOT_IMAGE", "aliveImage"], ["PREFIX", "prefix"]]) {
    const value = String(process.env[env] || "").trim();
    if (value) DEFAULT_SETTINGS[key] = value;
}
if (process.env.BOT_IMAGE) DEFAULT_SETTINGS.menuImageMode = "default";
if (process.env.PREFIX) DEFAULT_SETTINGS.noprefix = false;
// "backup" command cha output: redeploy/restart nantar settings ithun parat yetat
try {
    if (process.env.BOT_SETTINGS) Object.assign(DEFAULT_SETTINGS, JSON.parse(process.env.BOT_SETTINGS));
} catch (err) { console.log("[SETTINGS] BOT_SETTINGS is invalid:", err?.message || err); }

let settings = loadSettings();
settings.alwaysonline = normalizeAlwaysOnline(settings.alwaysonline);
settings.prefix = normalizePrefix(settings.prefix);
// Replace old default image URLs that are still saved in the settings file
const OLD_IMAGE_IDS = ["9bbEXsGeGi", "JrOBWN6WS4", "temp-1797953937430-n9m5f7"];
for (const key of ["menuImage", "aliveImage"]) {
    if (OLD_IMAGE_IDS.some((id) => String(settings[key] || "").includes(id))) settings[key] = DEFAULT_SETTINGS[key];
}
function syncConfigFromSettings() {
    settings.prefix = normalizePrefix(settings.prefix);
    CONFIG.PREFIX = settings.prefix;
    if (settings.botName) CONFIG.BOT_NAME = String(settings.botName);
    if (settings.ownerName) CONFIG.OWNER_NAME = String(settings.ownerName);
    if (typeof settings.ownerNumber === "string") CONFIG.OWNER_NUMBER = settings.ownerNumber.trim();
    if (settings.menuImage) CONFIG.MENU_IMAGE = String(settings.menuImage);
    if (settings.aliveImage) CONFIG.ALIVE_IMAGE = String(settings.aliveImage);
    CONFIG.STARTUP_IMAGE = CONFIG.MENU_HEADER_IMAGE = CONFIG.MENU_IMAGE;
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
const socialDownloadDedupe = new Map();
const presenceUpdateQueues = new WeakMap();

function syncAlwaysOnlinePresence(sock) {
    if (!sock || typeof sock.sendPresenceUpdate !== "function") return Promise.resolve();
    const previous = presenceUpdateQueues.get(sock) || Promise.resolve();
    const update = previous.catch(() => {}).then(() => {
        const presence = settings.alwaysonline === true ? "available" : "unavailable";
        return sock.sendPresenceUpdate(presence);
    }).catch(() => {});
    presenceUpdateQueues.set(sock, update);
    return update;
}

async function syncAllAlwaysOnlinePresence() {
    const sockets = new Set([
        activeSock,
        ...Array.from(extraSockets.values(), (entry) => entry.sock),
    ].filter(Boolean));
    await Promise.all(Array.from(sockets, syncAlwaysOnlinePresence));
}

// ===================== INLINE button.js HELPER =====================
const numberMenus = new Map();
const pollButtons = new Map();

const TOGGLES = [
    ["autostatusview", "👀 StatusView"],
    ["autoreact", "😍 AutoReact"],
    ["autodl", "📥 AutoDL"],
    ["alwaysonline", "🟢 AlwaysOnline"],
    ["autoping", "🏓 AutoPing"],
    ["noprefix", "🔓 NoPrefix"],
    ["chatbot", "🤖 Chatbot"],
    ["autovv", "👁️ AutoVV"],
    ["autoupdate", "🔔 AutoUpdate"],
    ["autoread", "📖 AutoRead"],
    ["autobgm", "🎼 AutoBGM"], ["autovoice", "🎤 AutoVoice"],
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
            cmd("yts2", "🔎"), cmd("ytmp3", "🎙️"), cmd("ytmp4", "🎞️"), cmd("fb", "📘"),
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
        poll: { name: title || `⚡ ${CONFIG.BOT_NAME} ┃ Tap one option 👇`, values: list.map((o) => o.text), selectableCount: 1 },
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
            row("menu", "Main menu"), row("menu2", "Swipe card menu"), row("menu3", "Tap to run menu"), row("allcmd", "All commands list"), row("status", "Status reply info"),
            row("alive", "Bot alive status"), row("repo", "GitHub repo"), row("listcmd", "Command list"),
        ] },
        { title: "SETTINGS", rows: [
            row("setup", "Owner, bot name, image"), row("settings", "Settings panel (ON/OFF toggles)"),
            row("setprefix", "Change prefix"), row("setimg", "Change menu image"),
            row("setaliveimg", "Change alive image"), row("setping", "Change ping style"),
            row("botname", "Change bot name"), row("ownername", "Change owner name"),
            row("setownernumber", "Set owner number"), row("mode public", "For everyone"),
            row("mode private", "Owner only"), row("btnmode on", "Buttons on"),
            row("btnmode off", "Buttons off, number menu"),
        ] },
        { title: "MEDIA & NEW TOOLS", rows: [
            row("play", "Play song"), row("ytplay", "YT play"), row("song", "Song search"), row("music", "Music API"),
            row("video", "Video API"), row("yts2", "YouTube search API"), row("ytmp3", "YouTube to MP3"),
            row("ytmp4", "YouTube to MP4"), row("ymp4", "YT MP4 alias"), row("fb", "Facebook DL"),
            row("mp3", "Video to MP3"), row("image", "AI image"), row("logo", "AI logo maker"),
            row("tourl", "Upload media to URL"), row("tts", "Text to speech"), row("calc", "Calculator"),
            row("qr", "QR generator"), row("short", "URL shortener"), row("quote", "Random quote"),
            row("dice", "Roll dice"), row("coin", "Flip coin"), row("fact", "Random fact"),
            row("joke", "Random joke"), row("time", "Current time"), row("base64", "Encode/decode base64"),
            row("hash", "SHA256 hash"), row("uuid", "Generate UUID"), row("reverse", "Reverse text"),
            row("translate", "Translate text"), row("password", "Random password"), row("bmi", "BMI calculator"),
            row("age", "Age calculator"), row("emojimix", "Emoji combo"), row("sticker", "Image to sticker"), row("toimg", "Sticker to image"), row("weather", "City weather"), row("wiki", "Wikipedia"), row("define", "Word meaning"), row("remind", "Reminder"), row("poll", "Create poll"), row("groupinfo", "Group details"), row("afk", "Away reply"), row("autoread on", "Auto read"), row("autobgm on", "Music with commands"), row("autovoice on", "Voice reply to greetings"),
            row("stats", "Bot stats"), row("pair", "Pairing code"), row("creact", "Channel react"),
            row("update", "GitHub update"), row("update now", "Update install"), row("clear", "Delete all chats"), row("delete p", "Deleted messages to me"), row("delete g", "Deleted messages in same chat"), row("delete off", "Antidelete off"), row("autoping on", "Ping style changes every time"), row("autoping off", "Fixed ping style"), row("restart", "Restart bot"),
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

// yt-dlp is not installed on Render, so the official program is downloaded once at start
let ytdlpJob = null;
function getYtdlp() {
    if (!ytdlpJob) ytdlpJob = (async () => {
        if (await spawnCmd("yt-dlp", ["--version"], 15000)) return "yt-dlp";
        const file = path.join(os.tmpdir(), "rahul-yt-dlp");
        if (await spawnCmd(file, ["--version"], 30000)) return file;
        const name = process.platform === "win32" ? "yt-dlp.exe" : process.arch === "arm64" ? "yt-dlp_linux_aarch64" : "yt-dlp_linux";
        const res = await fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${name}`, { signal: AbortSignal.timeout(120000) });
        if (!res.ok) throw new Error(`yt-dlp download HTTP ${res.status}`);
        fs.writeFileSync(`${file}.part`, Buffer.from(await res.arrayBuffer()), { mode: 0o755 });
        fs.renameSync(`${file}.part`, file);
        console.log("[YTDLP] Ready");
        return file;
    })().catch((err) => { console.log("[YTDLP]", err?.message || err); ytdlpJob = null; return null; });
    return ytdlpJob;
}

// Host var ffmpeg nasel (Render Node) tar ekda download hoto
let ffmpegJob = null;
function ensureFfmpeg() {
    if (!ffmpegJob) ffmpegJob = (async () => {
        if (await spawnCmd(FFMPEG_BIN, ["-version"], 15000)) return true;
        const file = path.join(os.tmpdir(), "rahul-ffmpeg");
        if (!(await spawnCmd(file, ["-version"], 30000))) {
            const arch = process.arch === "arm64" ? "arm64" : "x64";
            const res = await fetch(`https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-${arch}`, { signal: AbortSignal.timeout(180000) });
            if (!res.ok) throw new Error(`ffmpeg download HTTP ${res.status}`);
            fs.writeFileSync(`${file}.part`, Buffer.from(await res.arrayBuffer()), { mode: 0o755 });
            fs.renameSync(`${file}.part`, file);
        }
        FFMPEG_BIN = file;
        console.log("[FFMPEG] Ready");
        return true;
    })().catch((err) => { console.log("[FFMPEG]", err?.message || err); ffmpegJob = null; return false; });
    return ffmpegJob;
}

async function runCmd(bin, args, timeoutMs = 45000) {
    if (bin !== "yt-dlp") return spawnCmd(bin, args, timeoutMs);
    const program = await getYtdlp();
    if (!program) return null;
    const extra = ["--js-runtimes", `node:${process.execPath}`, "--socket-timeout", "15"];
    // optional: YouTube cookies.txt content, if YouTube blocks the server
    if (process.env.YTDLP_COOKIES) {
        const cookies = path.join(os.tmpdir(), "rahul-cookies.txt");
        try { fs.writeFileSync(cookies, process.env.YTDLP_COOKIES); extra.push("--cookies", cookies); } catch {}
    }
    return spawnCmd(program, [...extra, ...args], timeoutMs);
}

function spawnCmd(bin, args, timeoutMs = 45000) {
    return new Promise((resolve) => {
        const proc = spawn(bin, args);
        const out = [];
        let done = false;
        const timer = setTimeout(() => {
            if (!done) { done = true; try { proc.kill("SIGKILL"); } catch {} resolve(null); }
        }, timeoutMs);
        proc.stdout.on("data", (d) => out.push(d));
        proc.stderr.on("data", (d) => { const line = String(d).trim(); if (line && (/^ERROR/m.test(line) || /instagram|login|cookie|extractor|http error|403|429/i.test(line))) console.log("[CMD]", line.slice(-900)); });
        proc.on("error", (err) => { console.log(`[CMD] ${bin} did not start:`, err?.message || err); if (!done) { done = true; clearTimeout(timer); resolve(null); } });
        proc.on("close", (code) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve(code === 0 ? Buffer.concat(out) : null);
        });
    });
}

async function convertVideoToMp3(inputBuffer) {
    await ensureFfmpeg();
    return new Promise((resolve) => {
        const tmpIn = path.join(os.tmpdir(), `rahul-in-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`);
        const tmpOut = path.join(os.tmpdir(), `rahul-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);
        const proc = spawn(FFMPEG_BIN, ["-y", "-i", tmpIn, "-vn", "-acodec", "libmp3lame", "-ab", "128k", tmpOut]);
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

// ===================== WHATSAPP VIDEO FIX + UPLOAD HOSTS =====================
// WhatsApp plays only H.264 + AAC MP4. Returns null for a broken / non-video file.
async function toWhatsAppMp4(input) {
    await ensureFfmpeg();
    return new Promise((resolve) => {
        if (!Buffer.isBuffer(input) || input.length < 4096) return resolve(null);
        const base = path.join(os.tmpdir(), `rahul-wa-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`);
        const out = `${base}.mp4`;
        const clean = () => { for (const f of [base, out]) { try { fs.unlinkSync(f); } catch {} } };
        try { fs.writeFileSync(base, input); } catch { return resolve(null); }
        const run = (args, done) => {
            let log = "";
            let proc;
            try { proc = spawn(FFMPEG_BIN, args); } catch (err) { return done(1, log, err); }
            const timer = setTimeout(() => { try { proc.kill("SIGKILL"); } catch {} }, 8 * 60 * 1000);
            let failed = null;
            proc.stderr.on("data", (d) => { if (log.length < 20000) log += d; });
            proc.on("error", (err) => { failed = err; });
            proc.on("close", (code) => { clearTimeout(timer); done(code, log, failed); });
        };
        run(["-hide_banner", "-i", base], (_c, info, err) => {
            // ffmpeg not installed: send the file as it is
            if (err?.code === "ENOENT") { clean(); return resolve(input); }
            // ffmpeg could not run or crashed: a normal H.264 MP4 can be sent as it is
            if ((err || !/Input #/.test(info)) && input.subarray(4, 8).toString("ascii") === "ftyp" && input.includes("avc1")) {
                console.log("[FFMPEG] could not check video:", err?.message || info.slice(-300));
                clean();
                return resolve(input);
            }
            const video = info.split("\n").find((l) => /Stream #.*Video:/.test(l) && !/attached pic/.test(l));
            if (!video) { clean(); return resolve(null); }
            const audio = info.split("\n").find((l) => /Stream #.*Audio:/.test(l));
            const copyVideo = /Video: h264/.test(video) && /yuv420p/.test(video);
            const copyAudio = !audio || /Audio: aac/.test(audio);
            const args = ["-y", "-i", base, "-map", "0:V:0", "-map", "0:a:0?",
                ...(copyVideo ? ["-c:v", "copy"] : ["-c:v", "libx264", "-preset", "ultrafast", "-threads", "1", "-crf", "28", "-pix_fmt", "yuv420p", "-vf", "scale=w=min(854\\,iw):h=min(854\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2"]),
                ...(copyAudio ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", "128k"]),
                "-movflags", "+faststart", out];
            run(args, (code) => {
                let buf = null;
                if (code === 0) { try { buf = fs.readFileSync(out); } catch {} }
                clean();
                if (!buf) console.log("[FFMPEG] failed, code", code);
                resolve(buf || (/Video: h264/.test(video) ? input : null));
            });
        });
    });
}

async function sendVideoSafe(sock, jid, buffer, extra = {}, options = {}) {
    const video = await toWhatsAppMp4(buffer);
    if (!video) {
        await sock.sendMessage(jid, { text: "❌ Video download failed: the server returned a broken video file. Please try again or use another link." }, options).catch(() => {});
        return false;
    }
    await sock.sendMessage(jid, { video, mimetype: "video/mp4", ...extra }, options);
    return true;
}

// sam-cdn accepts only images/videos, so other files go to catbox / uguu
async function uploadToUrl(media) {
    const type = String(media.mimetype || "application/octet-stream").split(";")[0].trim();
    const ext = ({ "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/ogg": "ogg", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "application/pdf": "pdf" })[type] || "bin";
    const file = () => new Blob([media.buffer], { type });
    const hosts = [];
    if (/^(image|video)\//.test(type)) {
        hosts.push(async () => {
            const res = await fetch("https://sam-cdn.zone.id/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.buffer, signal: AbortSignal.timeout(60000) });
            const data = await res.json().catch(() => ({}));
            const url = typeof data.upload === "string" ? data.upload : data.upload?.url;
            if (!res.ok || !data?.success || !url) throw new Error(data?.error || `sam-cdn HTTP ${res.status}`);
            return { url };
        });
    }
    hosts.push(async () => {
        const form = new FormData();
        form.append("reqtype", "fileupload");
        form.append("fileToUpload", file(), `file.${ext}`);
        const res = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: form, signal: AbortSignal.timeout(60000) });
        const url = (await res.text()).trim();
        if (!res.ok || !url.startsWith("https://")) throw new Error(`catbox HTTP ${res.status}`);
        return { url };
    });
    hosts.push(async () => {
        const form = new FormData();
        form.append("files[]", file(), `file.${ext}`);
        const res = await fetch("https://uguu.se/upload", { method: "POST", body: form, signal: AbortSignal.timeout(60000) });
        const url = (await res.json().catch(() => ({})))?.files?.[0]?.url;
        if (!res.ok || !url) throw new Error(`uguu HTTP ${res.status}`);
        return { url, note: "This link expires after a few hours." };
    });
    let last;
    for (const host of hosts) {
        try { return await host(); } catch (err) { last = err; console.log("[TOURL]", err?.message || err); }
    }
    throw last;
}

async function transcodeToCleanMp3(inputBuffer) {
    await ensureFfmpeg();
    return new Promise((resolve) => {
        const ext = inputBuffer?.subarray(4, 8).toString("ascii") === "ftyp" ? "mp4" : "bin";
        const tmpIn = path.join(os.tmpdir(), `rahul-aud-in-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`);
        const tmpOut = path.join(os.tmpdir(), `rahul-aud-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`);
        fs.writeFileSync(tmpIn, inputBuffer);
        const proc = spawn(FFMPEG_BIN, ["-y", "-i", tmpIn, "-vn", "-ar", "44100", "-ac", "2", "-acodec", "libmp3lame", "-b:a", "128k", tmpOut]);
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
        return `🤖 *${CONFIG.BOT_NAME} Gemini Chatbot* is ON, but the \`GEMINI_API_KEY\` env variable is not set.`;
    }
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CONFIG.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(CONFIG.GEMINI_API_KEY)}`;
    const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: {
                parts: [{ text: `You are ${CONFIG.BOT_NAME}, a helpful WhatsApp assistant owned by ${CONFIG.OWNER_NAME}. Reply concisely in the same language as the user.` }],
            },
            contents: [{ role: "user", parts: [{ text: promptText }] }],
        }),
    });
    const json = await res.json().catch(() => null);
    return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "🤖 Gemini did not reply.";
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
            await activeSock.sendMessage(notifyJid, { text: "❌ Session could not be loaded. Check the `RAHUL-AI~...` format." }, replyMsg ? { quoted: replyMsg } : undefined).catch(() => {});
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
            await syncAlwaysOnlinePresence(subSock);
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
    await sock.sendMessage(remoteJid, { text: `⚡ *${CONFIG.BOT_NAME} MULTI-CONNECT*\nSession (\`${sessionHash}\`) connecting...` }, { quoted: msg });
    await startExtraSession(cleanSid, sessionHash, remoteJid, msg);
}

// ===================== BOX STYLE =====================
const knownUsers = new Set();
const lastMessages = new Map(); // used by the clear command
const chatsFile = () => path.join(CONFIG.AUTH_DIR, "rahul-chats.json");
let chatsTimer = null;
function loadChats() {
    try { for (const [jid, v] of JSON.parse(fs.readFileSync(chatsFile(), "utf8"))) if (!lastMessages.has(jid)) lastMessages.set(jid, v); } catch {}
}
function rememberChat(msg) {
    const jid = msg?.key?.remoteJid;
    if (!jid || jid === "status@broadcast" || jid.endsWith("@newsletter")) return;
    const time = Number(msg.messageTimestamp || 0);
    if (time < Number(lastMessages.get(jid)?.messageTimestamp || 0)) return;
    lastMessages.set(jid, { key: msg.key, messageTimestamp: time });
    if (!chatsTimer) chatsTimer = setTimeout(() => {
        chatsTimer = null;
        try { fs.writeFileSync(chatsFile(), JSON.stringify([...lastMessages])); } catch {}
    }, 5000);
}
// Chat delete needs app-state keys. Find the missing ones, ask the phone for them, then sync again.
async function requestAppStateKeys(sock, ids) {
    const me = String(sock.user?.id || "").split(/[:@]/)[0];
    if (!me || !ids.length) return;
    await sock.relayMessage(`${me}@s.whatsapp.net`, {
        protocolMessage: {
            type: proto.Message.ProtocolMessage.Type.APP_STATE_SYNC_KEY_REQUEST,
            appStateSyncKeyRequest: { keyIds: ids.map((id) => ({ keyId: Buffer.from(id, "base64") })) },
        },
    }, { additionalAttributes: { category: "peer", push_priority: "high_force" } });
}

async function syncChatState(sock) {
    const keys = sock.authState.keys;
    const original = keys.get;
    const missing = new Set();
    keys.get = async (type, ids) => {
        const found = await original.call(keys, type, ids);
        if (type === "app-state-sync-key") for (const id of ids) if (!found?.[id]) missing.add(id);
        return found;
    };
    try {
        for (let round = 0; round < 5; round++) {
            missing.clear();
            await keys.set({ "app-state-sync-version": { regular_high: null } });
            await sock.resyncAppState(["regular_high"], false).catch((e) => console.log("[SYNC]", e?.message || e));
            const state = await original.call(keys, "app-state-sync-version", ["regular_high"]);
            if (state?.regular_high) return { ok: true };
            if (!missing.size) return { ok: false, reason: "WhatsApp chat data could not be read" };
            const wanted = [...missing];
            await requestAppStateKeys(sock, wanted);
            let got = false;
            for (let i = 0; i < 20 && !got; i++) {
                await new Promise((r) => setTimeout(r, 1000));
                const found = await original.call(keys, "app-state-sync-key", wanted);
                got = wanted.some((id) => found?.[id]);
            }
            if (!got) return { ok: false, reason: "the phone did not send the sync key" };
        }
        return { ok: false, reason: "some sync keys are still missing" };
    } finally {
        keys.get = original;
    }
}

async function clearAllChats(sock) {
    let done = 0, failed = 0, error = "";
    for (const [jid, last] of [...lastMessages]) {
        try {
            await sock.chatModify({ delete: true, lastMessages: [last] }, jid);
            lastMessages.delete(jid);
            done++;
        } catch (err) { failed++; error = err?.message || "error"; }
        await new Promise((r) => setTimeout(r, 400));
    }
    try { fs.writeFileSync(chatsFile(), JSON.stringify([...lastMessages])); } catch {}
    return { done, failed, error };
}

const messageStore = new Map(); // used by antidelete
const ownKeys = new Map(); // dl: keys of our own messages, kept on disk across restarts
const ownKeysFile = path.join(CONFIG.DATA_DIR, "rahul-ai-own-keys.json");
try {
    for (const [jid, keys] of JSON.parse(fs.readFileSync(ownKeysFile, "utf8"))) ownKeys.set(jid, new Map(keys));
} catch {}
let ownKeysTimer = null;
function saveOwnKeys() {
    if (!ownKeysTimer) ownKeysTimer = setTimeout(() => {
        ownKeysTimer = null;
        try { fs.writeFileSync(ownKeysFile, JSON.stringify([...ownKeys].map(([jid, map]) => [jid, [...map]]))); } catch {}
    }, 1000);
}
// menu / table replies go through relayMessage and raise no upsert event, so note them here
function trackRelayed(sock) {
    const relay = sock.relayMessage;
    sock.relayMessage = async (jid, message, options) => {
        const id = await relay(jid, message, options);
        if (options?.additionalAttributes?.category !== "peer") rememberOwnKey({ key: { remoteJid: jid, fromMe: true, id: options?.messageId || id }, message });
        return id;
    };
}
function rememberOwnKey(msg) {
    const jid = msg?.key?.remoteJid;
    if (!jid || !msg.key.fromMe || !msg.message || unwrapMessageNode(msg.message)?.protocolMessage || msg.message.reactionMessage) return;
    const map = ownKeys.get(jid) || new Map();
    map.set(msg.key.id, msg.key);
    if (map.size > 500) map.delete(map.keys().next().value);
    ownKeys.set(jid, map);
    saveOwnKeys();
}
async function handleAntiDelete(sock, msg) {
    const jid = msg.key.remoteJid || "";
    if (jid.endsWith("@newsletter")) return;
    const info = unwrapMessageNode(msg.message)?.protocolMessage;
    if (!info) {
        messageStore.set(`${jid}|${msg.key.id}`, msg);
        if (messageStore.size > 1000) messageStore.delete(messageStore.keys().next().value);
        return;
    }
    const [dest = "off", scope = ""] = String(settings.antiDelete || "off").split(" ");
    if (dest === "off" || msg.key.fromMe || !(info.type === 0 || info.type === "REVOKE")) return;
    const old = messageStore.get(`${jid}|${info.key?.id}`);
    if (!old || old.key.fromMe) return;
    const group = jid.endsWith("@g.us");
    if ((scope === "pm" || scope === "no-gm") && group) return;
    if ((scope === "gm" || scope === "no-pm") && !group) return;
    const me = dest === "p" ? normalizeJid(sock.user?.id || "") : dest === "g" ? jid : dest;
    // "Forwarded" label shivay, delete zalelya msg la reply mhanun
    let content = proto.Message.decode(proto.Message.encode(unwrapMessageNode(old.message)).finish());
    if (content.conversation) content = proto.Message.fromObject({ extendedTextMessage: { text: content.conversation } });
    const type = Object.keys(content).find((k) => k !== "messageContextInfo" && k !== "senderKeyDistributionMessage" && content[k]);
    if (!type) return;
    if (content[type].contextInfo) content[type].contextInfo = null; // juna forward / reply tag kadha
    const out = generateWAMessageFromContent(me, { [type]: content[type] }, { userJid: sock.user?.id, quoted: old });
    await sock.relayMessage(me, out.message, { messageId: out.key.id });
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
        ["GENERAL", ["menu", "menutheme", "menu2", "allcmd", "status", "alive", "repo", "listcmd"]],
        ["SETTINGS", ["setup", "settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "autoping", "autoread", "menutable", "menuimg"]],
        ["SYSTEM", ["ping", "ping2", "ping3", "uptime", "sysinfo", "owner", "jid", "broadcast", "stats", "time"]],
        ["MEDIA & TOOLS", ["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "update", "restart", "clear", "sticker", "toimg", "weather", "wiki", "define", "remind", "poll", "groupinfo", "afk", "menu3"]],
        ["CONNECT", ["pair", "connect", "rahulaiconnect="]],
        ["STATUS REPLY", ["send", "sent", "give"]],
    ];
    const caption = [header, ...groups.map(([title, list]) => box(title, list)), `Prefix: ${CONFIG.PREFIX} (${settings.noprefix ? "NoPrefix ON" : "Prefix ON"})`].join("\n\n");
    if (settings.menuStyle === "text") { await sock.sendMessage(jid, { text: caption }); return true; }
    try { await sock.sendMessage(jid, { image: { url: CONFIG.MENU_IMAGE }, caption }); } catch { await sock.sendMessage(jid, { text: caption }); }
    return true;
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
        box("🏠 MAIN", cmds(["menu", "menu2", "allcmd", "alive", "repo", "listcmd", "autoping on/off", "autoread on/off", "autoupdate on/off", "menu3", "sticker", "toimg", "weather", "wiki", "define", "remind", "poll", "groupinfo", "afk", "menutable on/off", "menuimg default/multi", "clear", "update now", "setup", "settings", "setprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "mode", "btnmode", "ping", "ping2", "ping3", "uptime", "sysinfo", "stats", "time", "owner", "jid", "broadcast"])),
        box("🎵 MEDIA & TOOLS", cmds(["play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "fb", "mp3", "image", "logo", "tourl", "tts", "calc", "qr", "short", "quote", "dice", "coin", "fact", "joke", "base64", "hash", "uuid", "reverse", "translate", "password", "bmi", "age", "emojimix", "creact", "pair", "update", "restart"])),
        box("🔗 CONNECT", [...cmds(["connect <SID>"]), "➤ rahulaiconnect=<SID>"]),
        box("📸 STATUS REPLY", ["➤ send  ➤ sent  ➤ give"]),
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
            ["alive", "Alive status + image"], ["repo / listcmd", "Repo link & command list"],
            ["autoping on|off", "Changing ping styles"], ["autoread on|off", "Mark messages read"], ["menu3", "Tap to run menu"],
            ["sticker / toimg", "Image and sticker"], ["weather / wiki / define", "Lookups"], ["remind / poll / groupinfo / afk", "Utilities"], ["menutable on|off", "Table menu"], ["menuimg default|multi", "Card images"],
            ["update now / autoupdate on|off", "Updates"], ["clear", "Delete all chats"], ["delete p|g|jid|off", "Deleted messages"], ["settings", "Live ON/OFF toggles"],
            ["setprefix / setimg / setaliveimg / setping", "Customize bot"],
            ["ping / ping2 / ping3 / stats / uptime / sysinfo / time", "Diagnostics"],
            ["creact <link> [emoji]", "Channel react"], ["update / restart", "Repo & restart"],
        ]),
        guide("MEDIA & NEW TOOLS", [
            ["play / ytplay / song / music <q>", "Audio/song download"], ["video <q>", "Video download"],
            ["yts2 <q>", "YouTube search"], ["ytmp3 / ytmp4 / ymp4 <url>", "YT audio/video DL"],
            ["fb <url>", "Facebook DL"], ["tourl", "Media -> URL"],
            ["mp3", "Video -> MP3"], ["image / logo", "AI image & logo"],
            ["tts / calc / qr / short / quote / dice / coin / fact / joke", "Extra utilities"],
            ["base64 / hash / uuid / reverse / translate / password / bmi / age / emojimix", "Text & dev tools"],
        ]),
    ].join("\n\n");
}

// Menus hide the "." when NoPrefix is ON
function dp() { return settings.noprefix ? "" : CONFIG.PREFIX; }

// ===================== SWIPE CARD (CAROUSEL) MENU =====================
const MENU2_CARDS = [
    ["MAIN", ["menu", "menutheme", "menu2", "menu3", "allcmd", "listcmd", "list2", "alive", "status", "repo", "owner", "jid", "uptime"]],
    ["DOWNLOAD", ["play", "ytplay", "song", "music", "video", "ytmp3", "ytmp4", "ymp4", "fb"]],
    ["SEARCH & AI", ["yts2", "image", "logo", "chatbot", "translate", "tr", "weather", "wiki", "define"]],
    ["CONVERT", ["mp3", "tts", "tourl", "upload", "geturl", "uguu", "base64", "hash", "reverse", "sticker", "toimg"]],
    ["TOOLS", ["calc", "qr", "short", "uuid", "password", "pass", "bmi", "age", "time", "remind", "poll"]],
    ["FUN", ["quote", "q", "fact", "joke", "dice", "coin", "emojimix", "creact", "channelreact"]],
    ["SETTINGS", ["setup", "settings", "mode", "btnmode", "setprefix", "noprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "setowner", "menutable on/off", "menuimg default/multi"]],
    ["AUTO", ["autobgm on/off", "autovoice on/off", "setvoice", "fullpp", "backup", "commandreact on/off", "dl", "block", "unblock", "tomp3", "autostatusview", "alwaysonline", "autoreact", "autovv", "autoping on/off", "autoread on/off", "autoupdate on/off", "delete p/g/off"]],
    ["SYSTEM", ["ping", "ping2", "ping3", "sysinfo", "stats", "broadcast", "update", "update now", "clear", "groupinfo", "afk", "restart"]],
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

// Card images: 5 links + 5 RAHUL AI images (stored in this file)
const CDN = "https://sam-cdn.zone.id/files";
const localImage = (n) => `embedded:${n}`; // image data is at the end of this file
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
            console.log(`[MENU] Image ${i + 1} fail:`, err?.message || err);
            return single();
        })));
}

// ===================== CARDS FOLLOW MENUTHEME =====================
async function sendThemedCards(sock, jid, theme, title, cards) {
    const toCommand = (id) => {
        if (id.startsWith("toggle_")) {
            const key = id.slice(7);
            return `${dp()}${key} ${settings[key] ? "off" : "on"}`;
        }
        return `${dp()}${id.startsWith(CONFIG.PREFIX) ? id.slice(CONFIG.PREFIX.length) : id}`;
    };
    const head = String(title).replace(/\s*— swipe ➡️/, "");
    const sections = cards.map((card) => {
        const [first, ...rest] = card.text.split("\n");
        const buttons = (card.buttons || []).map((b) => JSON.parse(b.buttonParamsJson));
        return {
            name: first.replace(/[┌─⬟]/g, "").trim(),
            lines: rest.filter((l) => !l.startsWith("└")).map((l) => l.replace(/^│\s?/, "")).filter((l) => l.trim()),
            buttons,
            commands: buttons.map((b) => toCommand(b.id)),
        };
    });
    const all = sections.flatMap((c) => c.buttons);
    const info = [head, ...sections.map((c) => [`*${c.name}*`, ...c.lines].join("\n"))].join("\n\n");

    if (theme === "button") {
        if (info.length > 255) await sock.sendMessage(jid, { text: info });
        const options = all.map((b) => ({ id: b.id, text: b.display_text }));
        // a WhatsApp poll holds 12 options at most
        for (let i = 0; i < options.length; i += 12) await sendPollButtons(sock, jid, options.slice(i, i + 12), info.length > 255 ? head : info);
        return;
    }
    if (["list", "dashboard", "tap"].includes(theme)) {
        const imageMessage = await prepareImage(sock, CONFIG.MENU_IMAGE);
        const buttons = theme === "dashboard"
            ? cards.flatMap((c) => c.buttons || [])
            : [{ name: "single_select", buttonParamsJson: JSON.stringify({
                title: "📂 Options",
                sections: sections.filter((c) => c.buttons.length).map((c) => ({ title: c.name, rows: c.buttons.map((b) => ({ id: b.id, title: b.display_text })) })),
            }) }];
        return sendInteractive(sock, jid, imageMessage, info, buttons);
    }
    const text = theme === "simple"
        ? [banner(), head, ...sections.map((c) => box(c.name, [...c.lines, ...cmds(c.commands.map((x) => x.slice(dp().length)))]))]
        : theme === "simple1"
            ? [`🤖 *RAHUL AI*`, head, ...sections.map((c) => [`*╭─〔 ${boldSans(c.name)} 〕*`, ...c.lines.map((l) => `*│* ${l}`), ...c.commands.map((x, i) => `*│* \`${String(i + 1).padStart(2, "0")}\` ${x}`), "*╰───────────◆*"].join("\n"))]
            : [head, ...sections.map((c) => [`┌──〔 ${c.name} 〕`, ...c.lines.map((l) => `│ ${l}`), ...c.commands.map((x) => `│ • ${x}`), "└──────────────◇"].join("\n"))];
    // canvas, text and list2 are drawn by the reply theme
    if (["canvas", "text", "list2"].includes(theme)) return sock.sendMessage(jid, { text: [info, ...sections.map((c) => c.commands.join("\n"))].join("\n\n") });
    return sock.sendMessage(jid, { text: text.join("\n\n"), themed: true });
}

async function sendCarousel(sock, jid, title, cards, firstImage) {
    const theme = currentMenuTheme();
    if (theme !== "card") return sendThemedCards(sock, jid, theme, title, cards);
    const images = await cardImages(sock, cards.length);
    if (firstImage) images[0] = await prepareImage(sock, firstImage).catch(() => images[0]);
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
        // All categories fit in 10 cards, so the menu is a single message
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
        buttons: keys.map((k) => quickButton(`${label(k)} ${settings[k] ? "turn OFF" : "turn ON"}`, `toggle_${k}`)),
    });
    const nextMode = settings.mode === "public" ? "private" : "public";
    const nextImg = settings.menuImageMode === "default" ? "multi" : "default";
    await sendCarousel(sock, jid, `${changed ? `✅ ${changed}\n\n` : ""}⚙️ ${CONFIG.BOT_NAME} Settings — swipe ➡️`, [
        group("status", ["autostatusview", "alwaysonline", "autoreact"]),
        group("media", ["autovv", "autoread"]),
        group("chat", ["noprefix", "chatbot", "autoupdate"]),
        group("ping", ["autoping"]),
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

// ===================== UPDATE: SWIPE CARD STYLE =====================
async function sendUpdateCards(sock, jid, info, state) {
    const heading = state === "new" ? "🆕 Update available" : state === "updated" ? "✅ Update completed" : "✅ RAHUL AI is up to date";
    const version = BOT_RELEASE;
    const note = String(info?.message || "").trim();
    // One compact message only: no carousel, second card, or duplicate fallback.
    const lines = [heading, `🤖 ${CONFIG.BOT_NAME} | ${version}`];
    if (note && state === "new") lines.push(note.slice(0, 180));
    if (state === "new") lines.push(`Use ${CONFIG.PREFIX}update now to install.`);
    await sock.sendMessage(jid, { text: lines.join("\n") });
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

// Alternative text command list; the original listcmd remains unchanged.
function buildListCmd2() {
    const icons = ["🏠", "📥", "🔎", "🔄", "🛠️", "🎉", "⚙️", "🤖", "📡", "🔗"];
    let n = 0;
    const blocks = singleMenuCards().map(([title, list], i) => [
        `┌──〔 ${icons[i] || "📌"} ${title} 〕`,
        ...list.map(c => `│ ${String(++n).padStart(2, "0")} • ${dp()}${c}`),
        "└──────────────◇"
    ].join("\n"));
    return [`📜 *${CONFIG.BOT_NAME} | LIST 2*`, ...blocks, `_Total: ${n} commands_`].join("\n\n");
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
        `👉 Tap a button below`,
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

// ===================== MENU3: TAP TO RUN =====================
// Every row in the dropdowns runs its command directly
async function sendMenu3(sock, jid, userName) {
    const cats = allCategories();
    const expand = (name) => {
        if (/[<=]/.test(name) || name === "clear") return []; // clear is left out so it is never tapped by mistake
        const [cmd, options] = name.split(" ");
        return options?.includes("/") ? options.split("/").map((o) => `${cmd} ${o}`) : [name];
    };
    const picker = (title, titles) => ({
        name: "single_select",
        buttonParamsJson: JSON.stringify({
            title,
            sections: cats.filter((c) => titles.includes(c.title)).map((c) => ({
                title: `${c.emoji} ${c.title}`,
                rows: c.list.flatMap(expand).map((name) => ({ id: `${CONFIG.PREFIX}${name}`, title: `${dp()}${name}` })),
            })),
        }),
    });
    const caption = [
        `『 ⚡ *${boldSans(CONFIG.BOT_NAME.toUpperCase())}* ⚡ 』`,
        `_Tap a button, pick a command, it runs instantly_`,
        "",
        `👤 *${userName}*`,
        `👑 ${CONFIG.OWNER_NAME}`,
        `⏱ ${formatUptime(Date.now() - startTime)}   📶 ${settings.mode.toUpperCase()}`,
        "",
        ...cats.map((c) => `${c.emoji} ${boldSans(c.title)} ▸ *${c.list.length}*`),
    ].join("\n");
    try {
        const imageMessage = await prepareImage(sock, settings.menuImageMode === "default" ? CONFIG.MENU_IMAGE : CARD_IMAGES[2]);
        await sendInteractive(sock, jid, imageMessage, caption, [
            picker("📥 Media & Search", ["DOWNLOAD", "SEARCH & AI", "CONVERT"]),
            picker("🎉 Tools & Fun", ["MAIN", "TOOLS", "FUN", "CONNECT"]),
            picker("⚙️ Settings & System", ["SETTINGS", "AUTO", "SYSTEM"]),
            { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: "💻 Repo", url: `https://github.com/${CONFIG.GITHUB_REPO}` }) },
        ]);
    } catch (err) {
        console.log("[MENU3] Failed:", err?.message || err);
        await sock.sendMessage(jid, { text: `${caption}\n\n${buildListCmd()}` });
    }
}

async function sendInteractive(sock, jid, imageMessage, text, buttons) {
    const message = proto.Message.fromObject({
        interactiveMessage: {
            header: { hasMediaAttachment: true, imageMessage },
            body: { text },
            footer: { text: `${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)}` },
            nativeFlowMessage: { buttons },
        },
    });
    await sock.relayMessage(jid, message, { additionalNodes: NATIVE_FLOW_NODES });
}

// ===================== PING / ALIVE CARDS =====================
const PING_STYLES = [
    (d) => `⚡ ${d.bot} PONG ⚡\n\n🚀 Speed : ${d.ms}ms\n⏱ Uptime : ${d.up}`,
    (d) => `╭───〔 🏓 PING 〕\n│ ${d.bot}\n│ ${d.ms} ms\n│ ${d.up}\n╰───────────◆`,
    (d) => `▰▰▰▰▰▰▰▱ ${d.ms}ms\n\n📶 Signal strong\n🤖 ${d.bot} is ready`,
    (d) => `🛰️ SATELLITE LINK\n\n📡 Latency » ${d.ms}ms\n🔋 Online » ${d.up}`,
    (d) => `『 ${boldSans(d.bot.toUpperCase())} 』\n\n💨 Response in ${d.ms} milliseconds`,
    (d) => `🔥 TURBO MODE\n\n🏎️ ${d.ms}ms\n🧠 RAM ${d.ram} MB`,
];
let pingIndex = 0;
const SHORT_PING_STYLES = [
    (d) => `⚡ Pong! ${d.ms}ms`, (d) => `🚀 ${d.ms}ms`, (d) => `🏓 ${d.bot} | ${d.ms}ms`,
    (d) => `📶 ${d.ms}ms | ⏱ ${d.up}`,
];

function cardBox(title, lines) {
    return [`┌───⬟ ${smallCaps(title)} ⬟───`, "", ...lines.map((l) => (l ? `│ ${l}` : "│")), "", "└────────────────⬟"].join("\n");
}

async function sendPing(sock, jid, ms, card = false) {
    const data = { bot: CONFIG.BOT_NAME, ms, up: formatUptime(Date.now() - startTime), ram: (process.memoryUsage().rss / 1024 / 1024).toFixed(1) };
    let text;
    if (settings.autoping) {
        text = PING_STYLES[pingIndex++ % PING_STYLES.length](data);
    } else {
        text = String(settings.pingStyle || "⚡ {bot} Pong! | {ms}ms").replace(/\{bot\}/gi, data.bot).replace(/\{ms\}/gi, String(ms)).replace(/\{uptime\}/gi, data.up);
    }
    const next = settings.autoping ? "off" : "on";
    if (!card) {
        const short = settings.autoping ? SHORT_PING_STYLES[pingIndex % SHORT_PING_STYLES.length](data) : text;
        await sock.sendMessage(jid, { text: short });
        return;
    }
    try {
        await sendCarousel(sock, jid, smallCaps(CONFIG.BOT_NAME), [
            { text: cardBox("ping", text.split("\n")), buttons: [quickButton("🏓 Ping again", "ping"), quickButton(`🔁 AutoPing ${next.toUpperCase()}`, `autoping ${next}`)] },
            { text: cardBox("system", [`💾 RAM : ${data.ram} MB`, `⏱ Uptime : ${data.up}`, `📶 Mode : ${settings.mode.toUpperCase()}`]), buttons: [quickButton("📋 Menu", "menu")] },
        ]);
    } catch (err) {
        console.log("[PING] Card failed:", err?.message || err);
        await sock.sendMessage(jid, { text });
    }
}

async function sendAlive(sock, jid, quoted) {
    const flag = (v) => (v ? "ON" : "OFF");
    const status = [`💚 ${CONFIG.BOT_NAME} IS ALIVE`, `👑 Owner : ${CONFIG.OWNER_NAME}`, `⏱ Uptime : ${formatUptime(Date.now() - startTime)}`, `📶 Mode : ${settings.mode.toUpperCase()}`];
    const features = [`🔓 NoPrefix : ${flag(settings.noprefix)}`, `🤖 Chatbot : ${flag(settings.chatbot)}`, `👁️ AutoVV : ${flag(settings.autovv)}`, `🏓 AutoPing : ${flag(settings.autoping)}`];
    try {
        await sendCarousel(sock, jid, smallCaps(CONFIG.BOT_NAME), [
            { text: cardBox("alive", status), buttons: [quickButton("📋 Menu", "menu"), quickButton("🏓 Ping", "ping")] },
            { text: cardBox("features", features), buttons: [quickButton("⚙️ Settings", "settings")] },
        ], CONFIG.ALIVE_IMAGE);
    } catch (err) {
        console.log("[ALIVE] Card failed:", err?.message || err);
        await sock.sendMessage(jid, { text: [...status, ...features].join("\n") }, { quoted });
    }
}

function menuTitle(page) {
    const name = { 1: "🏠 Main Menu", 2: "🎵 Media Commands" }[page];
    return `⚡ ${CONFIG.BOT_NAME} ⚡\n${name}\n📶 ${settings.mode.toUpperCase()} · ⏱ ${formatUptime(Date.now() - startTime)}\n👇 Tap here`;
}

async function sendSettings(sock, jid, quoted, changed = "") {
    {
        try { return await sendSettingsCards(sock, jid, changed); }
        catch (err) { console.log("[SETTINGS] Cards failed:", err?.message || err); }
    }
    await buttonJs.send(sock, jid, quoted, {
        title: `${changed ? `✅ ${changed}\n\n` : ""}⚙️ ${CONFIG.BOT_NAME} Settings\n👇 Tap to turn ON/OFF`,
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

// ===================== COMMAND REPLIES FOLLOW MENUTHEME =====================
const replyContext = new AsyncLocalStorage();
// menu commands keep their own look; pair/connect replies must stay easy to copy
const UNTHEMED_COMMANDS = new Set(["backup", "menu", "menu2", "menu3", "menulist", "menutable", "allcmd", "listcmd", "list2", "pair", "connect", "play", "ytplay", "ytmp3"]);

// removes any old box frame, so the current theme can draw its own
function plainLines(text) {
    const lines = text.split("\n")
        .filter((l) => !/^[\s*]*[┌└╭╰╔╚├][─━═┄\s*⬟◇┐┘╮╯╗╝┤]*$/.test(l))
        .map((l) => l.replace(/^\s*\*?[│┃║]\*?\s?/, "").replace(/^\s*\*?[┌╭╔└╰╚][─━═┄]*\s*/, "").replace(/\s*[─━═┄⬟◇┐╮╗]+\*?$/, ""));
    return lines.join("\n").trim().split("\n");
}

async function sendThemedReply(sock, send, cmd, jid, content, options) {
    const theme = currentMenuTheme();
    const title = cmd.toUpperCase();
    const lines = plainLines(content.text);
    const body = lines.join("\n");
    const framed = {
        simple: `*${title}*\n\n${body}`,
        simple1: [`*╭─〔 ${boldSans(title)} 〕*`, ...lines.map((l) => `*│* ${l}`), "*╰──────────────*"].join("\n"),
        list2: [`┌──〔 📌 ${title} 〕`, ...lines.map((l) => `│ ${l}`), "└──────────────◇"].join("\n"),
    };
    const plain = () => send(jid, { ...content, text: framed[theme] || `*${title}*\n\n${body}` }, options);
    // edits and @mentions only work on normal text messages
    if (framed[theme] || content.edit || content.mentions) return plain();
    try {
        if (theme === "canvas") {
            const messageId = crypto.randomBytes(10).toString("hex").toUpperCase();
            const message = buildTableMessage("", null);
            const rows = [{ items: [title], isHeading: true }, ...lines.filter((l) => l.trim()).map((l) => ({ items: [l.replace(/[*_`]/g, "")] }))];
            message.botForwardedMessage.message.richResponseMessage.submessages = [
                { messageType: 2, messageText: `# ${CONFIG.BOT_NAME}` },
                { messageType: 4, tableMetadata: { title, rows } },
            ];
            await sock.relayMessage(jid, message, { messageId });
            return { key: { remoteJid: jid, id: messageId, fromMe: true } };
        }
        const text = `*${title}*\n\n${body}`;
        const p = CONFIG.PREFIX;
        if (theme === "button") {
            if (text.length > 255) await send(jid, { text }, options);
            return await sendPollButtons(sock, jid, [{ id: `${p}menu`, text: "🏠 Menu" }, { id: `${p}settings`, text: "⚙️ Settings" }], text.length > 255 ? `⚡ ${title}` : text);
        }
        const buttons = theme === "list"
            ? [{ name: "single_select", buttonParamsJson: JSON.stringify({ title: "📂 Options", sections: [{ title: "Options", rows: [{ id: `${p}menu`, title: "🏠 Menu" }, { id: `${p}settings`, title: "⚙️ Settings" }] }] }) }]
            : [quickButton("🏠 Menu", "menu"), quickButton("⚙️ Settings", "settings")];
        return await sendInteractive(sock, jid, await prepareImage(sock, CONFIG.MENU_IMAGE), text, buttons);
    } catch (err) {
        console.log("[THEME]", err?.message || err);
        return plain();
    }
}

function enableThemedReplies(sock) {
    if (sock.themedReplies) return;
    sock.themedReplies = true;
    const send = sock.sendMessage.bind(sock);
    sock.sendMessage = (jid, content, options) => {
        const cmd = replyContext.getStore();
        if (content?.themed) {
            const { themed, ...rest } = content;
            return send(jid, rest, options);
        }
        if (!cmd || typeof content?.text !== "string" || content.text.includes("```")) return send(jid, content, options);
        return sendThemedReply(sock, send, cmd, jid, content, options);
    };
}

// ===================== COMMAND REACTIONS =====================
const COMMAND_REACTS = {
    play: "🎧", ytplay: "🎧", song: "🎵", music: "🎼", video: "🎬", yts2: "🔎", ytmp3: "🎙️", ytmp4: "📥", ymp4: "📥", fb: "📘", mp3: "🎶",
    menu: "📜", menu2: "📜", menu3: "📜", allcmd: "📜", menulist: "📜", listcmd: "📜", list2: "📜",
    ping: "🏓", ping2: "🛰️", ping3: "🚀", alive: "💚", uptime: "⏱️", settings: "⚙️", update: "🔄", restart: "♻️",
    sticker: "🖼️", toimg: "🖼️", image: "🖼️", logo: "🎨", weather: "🌦️", wiki: "📚", define: "📖", translate: "🌐", tr: "🌐",
    tts: "🗣️", calc: "🧮", qr: "🔳", short: "🔗", tourl: "☁️", upload: "☁️", geturl: "☁️", uguu: "☁️",
    quote: "💬", q: "💬", fact: "💡", joke: "😂", dice: "🎲", coin: "🪙", owner: "👑", pair: "🔑",
};
const commandReact = (cmd) => COMMAND_REACTS[cmd] || "⚡";

// ===================== AUTO DOWNLOAD =====================
const AUTODL_HOSTS = /(^|\.)(instagram\.com|facebook\.com|fb\.watch|fb\.com|tiktok\.com|twitter\.com|x\.com|youtube\.com|youtu\.be)$/i;
function findSocialLink(text = "") {
    for (const raw of text.match(/https?:\/\/[^\s]+/gi) || []) {
        const url = raw.replace(/[)>\].,]+$/, "");
        try {
            const { hostname } = new URL(url);
            // YouTube: only video / shorts / live links, not channels or playlists
            if (AUTODL_HOSTS.test(hostname) && (!isYouTube(url) || youtubeId(url))) return url;
        } catch {}
    }
    return null;
}

// ===================== SOCIAL API HELPERS =====================
function extractFirstUrl(text = "") {
    const m = text.match(/https?:\/\/[^\s]+/i);
    return m ? m[0].replace(/[)>\].,]+$/, "") : null;
}

// ===================== SAYAN YOUTUBE API (play / music / video) =====================
const isYouTube = (url) => /^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be)\//i.test(String(url));
const youtubeId = (url) => String(url).match(/(?:youtu\.be\/|shorts\/|live\/|embed\/|[?&]v=)([\w-]{11})/)?.[1] || "";

// Shorts / youtu.be links sathi normal watch link banvto
function youtubeWatchUrl(url) {
    const id = youtubeId(url);
    return id && isYouTube(url) ? `https://www.youtube.com/watch?v=${id}` : url;
}

// route: "play" | "music" | "video"; a reply is reused for 2 minutes
const sayanCache = new Map();
async function sayanInfo(route, query) {
    const key = `${route}:${query}`;
    const hit = sayanCache.get(key);
    if (hit && Date.now() - hit.at < 2 * 60 * 1000) return hit.data;
    try {
        const res = await fetch(`${CONFIG.SAYAN_API_URL}/${route}?query=${encodeURIComponent(query)}`, { headers: { Accept: "application/json", "User-Agent": "RAHUL-AI" }, signal: AbortSignal.timeout(45000) });
        if (!res.ok) throw new Error(`API HTTP ${res.status}`);
        const data = await res.json();
        if (data?.status !== "success" || !data.url) throw new Error(String(data?.message || data?.error || "API gave no link"));
        sayanCache.set(key, { data, at: Date.now() });
        if (sayanCache.size > 50) sayanCache.delete(sayanCache.keys().next().value);
        return data;
    } catch (err) {
        lastSayanError = `${route}: ${err?.message || err}`.slice(0, 300);
        console.log("[SAYAN]", lastSayanError);
        return null;
    }
}

// ===================== ABZTECH YTDL API =====================
// Accepts a JSON reply with links, or the media file itself
async function abzDownload(watchUrl, kind) {
    try {
        const res = await fetch(`${CONFIG.YTDL_API_URL}${encodeURIComponent(watchUrl)}`, { headers: { "User-Agent": "RAHUL-AI" }, signal: AbortSignal.timeout(60000) });
        if (!res.ok) throw new Error(`API HTTP ${res.status}`);
        const type = (res.headers.get("content-type") || "").toLowerCase();
        let videos = [], audios = [], title = "";
        if (/^(video|audio)\/|octet-stream/.test(type)) {
            await res.body?.cancel();
            const self = `${CONFIG.YTDL_API_URL}${encodeURIComponent(watchUrl)}`;
            if (type.startsWith("audio/")) audios = [self];
            else videos = [self];
        } else {
            const body = await res.text();
            let data = body;
            try { data = JSON.parse(body); } catch {}
            ({ video: videos, audio: audios } = collectSayanLinks(data));
            title = data?.title || data?.result?.title || data?.data?.title || "";
            if (!videos.length && !audios.length) console.log("[YTDL API] no links:", body.slice(0, 300));
        }
        if (kind === "audio") {
            for (const link of audios.slice(0, 3)) {
                const audio = await downloadSayanMedia(link, "audio");
                if (audio) return { ...audio, title };
            }
        }
        for (const link of videos.slice(0, 3)) {
            const video = await downloadSayanMedia(link, "video");
            if (!video) continue;
            if (kind === "video") return { ...video, title };
            const audio = await audioFromVideo(video.buffer);
            if (audio) return { ...audio, isAudio: true, title };
        }
        lastSayanError = "ytdl: no usable file";
    } catch (err) {
        lastSayanError = `ytdl: ${err?.message || err}`.slice(0, 300);
        console.log("[YTDL API]", lastSayanError);
    }
    return null;
}

// input = YouTube link or song name; kind = "audio" | "video"
async function sayanYouTube(input, kind, routes = kind === "audio" ? ["play", "music"] : ["video"]) {
    lastSayanError = "";
    const id = isYouTube(input) ? youtubeId(input) : "";
    const queries = [{ q: input, strict: Boolean(id) }];
    if (id) {
        queries[0].q = youtubeWatchUrl(input);
        queries.push({ q: id, strict: true });
        let title = songTitles.get(id);
        if (!title) {
            try {
                const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(queries[0].q)}`, { signal: AbortSignal.timeout(8000) });
                title = res.ok ? (await res.json()).title : "";
            } catch {}
        }
        if (title) queries.push({ q: title, strict: false });
    }
    // returns the file only if WhatsApp can play it
    const usable = async (media) => {
        if (!media || kind !== "video") return media;
        const buffer = await toWhatsAppMp4(media.buffer);
        return buffer ? { ...media, buffer } : null;
    };
    const fromYtdl = async () => {
        let videoId = id, title = "";
        if (!videoId) {
            const info = await sayanInfo(routes[0], input);
            videoId = info?.videoId || "";
            title = info?.title || "";
        }
        if (!videoId) return null;
        const media = await usable(await abzDownload(`https://www.youtube.com/watch?v=${videoId}`, kind));
        return media ? { ...media, title: media.title || title || songTitles.get(videoId), videoId } : null;
    };
    if (kind === "video") {
        const media = await fromYtdl();
        if (media) return media;
    }
    for (const route of routes) {
        for (const { q, strict } of queries) {
            const info = await sayanInfo(route, q);
            // never send a different video for a link
            if (!info || (strict && info.videoId !== id)) continue;
            const media = await usable(await downloadSayanMedia(info.url, kind));
            if (media) return { ...media, title: info.title, videoId: info.videoId };
            sayanCache.delete(`${route}:${q}`);
            lastSayanError = `${route}: file download failed`;
        }
    }
    // songs: YTDL API is the backup
    return kind === "audio" ? fromYtdl() : null;
}

// ===================== INSTAGRAM MEDIA (SAYAN API) =====================
// Social links Sayan /insta endpoint vaprtat; yt-dlp backup aahe.
function hasVideoTrack(buf) {
    if (!Buffer.isBuffer(buf) || buf.length <= 16384) return false;
    if (buf[0] === 0x1a && buf[1] === 0x45) return true;
    return buf.subarray(4, 8).toString("ascii") === "ftyp" && buf.includes("vide");
}

function collectSayanLinks(payload) {
    const found = { video: [], audio: [], image: [] };
    const seen = new Set();

    const add = (raw, context = "") => {
        if (typeof raw !== "string") return;
        const matches = raw.replace(/\\\//g, "/").match(/https?:\/\/[^\s"'<>]+/gi) || [];
        for (let link of matches) {
            link = link.replace(/[),.;\]}]+$/, "");
            if (!/^https?:\/\//i.test(link) || seen.has(link)) continue;

            const lowerContext = context.toLowerCase();
            const lowerLink = link.toLowerCase();
            const isImageFile = /\.(jpe?g|png|webp|gif)(?:[?#]|$)/i.test(lowerLink);
            const isThumbnail = /(thumbnail|thumb|avatar|profile|cover|poster|preview)/i.test(lowerContext);
            if (isThumbnail) continue;

            seen.add(link);
            if (isImageFile) { found.image.push(link); continue; }
            const audioHint = /(audio|mp3|music|sound|m4a|aac|ogg)/i.test(lowerContext) ||
                /\.(mp3|m4a|aac|ogg|wav|flac)(?:[?#]|$)/i.test(lowerLink);
            if (audioHint) found.audio.push(link);
            else found.video.push(link);
        }
    };

    const walk = (value, context = "", depth = 0) => {
        if (depth > 10 || value == null) return;
        if (typeof value === "string") {
            add(value, context);
            // Some Workers return JSON as a string rather than a JSON object.
            if (/^[\s]*[{[]/.test(value)) {
                try { walk(JSON.parse(value), context, depth + 1); } catch {}
            }
            return;
        }
        if (Array.isArray(value)) {
            for (const item of value) walk(item, context, depth + 1);
            return;
        }
        if (typeof value === "object") {
            for (const [key, item] of Object.entries(value)) {
                walk(item, `${context}.${key}`, depth + 1);
            }
        }
    };

    walk(payload);
    return found;
}

async function downloadSayanMedia(link, kind = "video") {
    try {
        const res = await fetch(link, {
            headers: {
                "User-Agent": "Mozilla/5.0 (compatible; RAHUL-AI/1.0)",
                "Accept": "*/*",
            },
            signal: AbortSignal.timeout(180000),
        });
        if (!res.ok) throw new Error(`media HTTP ${res.status}`);
        const size = Number(res.headers.get("content-length") || 0);
        if (size > 90 * 1024 * 1024) {
            await res.body?.cancel();
            throw new Error("media exceeds 90 MB limit");
        }
        const buffer = Buffer.from(await res.arrayBuffer());
        if (buffer.length < 4096 || buffer.length > 90 * 1024 * 1024) return null;

        if (kind === "video") {
            return hasVideoTrack(buffer) ? { buffer, isAudio: false } : null;
        }
        if (!isValidAudioBuffer(buffer)) return null;
        if (buffer.subarray(4, 8).toString("ascii") === "ftyp" && !hasVideoTrack(buffer)) {
            return { buffer, mimetype: "audio/mp4", isAudio: true };
        }
        if (buffer.subarray(0, 3).toString("ascii") === "ID3" ||
            (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)) {
            return { buffer, mimetype: "audio/mpeg", isAudio: true };
        }
        const mp3 = await transcodeToCleanMp3(buffer).catch(() => null);
        return mp3 ? { buffer: mp3, mimetype: "audio/mpeg", isAudio: true } : null;
    } catch (err) {
        console.log(`[SAYAN MEDIA] ${kind}:`, err?.message || err);
        return null;
    }
}

async function downloadImage(link) {
    try {
        const res = await fetch(link, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(30000) });
        if (!res.ok || !(res.headers.get("content-type") || "").startsWith("image/")) return null;
        const buffer = Buffer.from(await res.arrayBuffer());
        return buffer.length > 4096 && buffer.length <= 16 * 1024 * 1024 ? buffer : null;
    } catch {
        return null;
    }
}

let lastSayanError = "";

async function sayanMedia(url, mode = "auto") {
    lastSayanError = "";
    let clean = String(url).trim();
    try {
        const parsed = new URL(clean);
        if (/(^|\.)instagram\.com$/i.test(parsed.hostname)) {
            // post/reel links madhun tracking query kadha; share links tasech pathva
            const match = parsed.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i);
            if (match && !parsed.pathname.startsWith("/share/")) clean = `https://www.instagram.com/${match[1]}/${match[2]}/`;
        }
    } catch {
        return null;
    }

    const endpoint = `${CONFIG.SAYAN_API_URL}/insta?url=${encodeURIComponent(clean)}`;
    try {
        const response = await fetch(endpoint, {
            headers: { "Accept": "application/json, text/plain, */*", "User-Agent": "RAHUL-AI" },
            signal: AbortSignal.timeout(45000),
        });
        if (!response.ok) throw new Error(`API HTTP ${response.status}`);

        const contentType = (response.headers.get("content-type") || "").toLowerCase();

        // Support APIs that return the media file itself as well as JSON links.
        if (contentType.startsWith("video/") || contentType.startsWith("audio/")) {
            const directBuffer = Buffer.from(await response.arrayBuffer());
            if (directBuffer.length > 4096 && directBuffer.length <= 90 * 1024 * 1024) {
                if (contentType.startsWith("video/") && hasVideoTrack(directBuffer) && mode !== "audio") {
                    return { buffer: directBuffer, isAudio: false };
                }
                if (contentType.startsWith("audio/") && isValidAudioBuffer(directBuffer)) {
                    return { buffer: directBuffer, isAudio: true, mimetype: contentType.split(";")[0] };
                }
                if (contentType.startsWith("video/") && mode === "audio" && hasVideoTrack(directBuffer)) {
                    const mp3 = await transcodeToCleanMp3(directBuffer).catch(() => null);
                    if (mp3) return { buffer: mp3, isAudio: true, mimetype: "audio/mpeg" };
                }
            }
            throw new Error("API returned an invalid media file");
        }

        let payload;
        const body = await response.text();
        try { payload = JSON.parse(body); } catch { payload = body; }

        if (payload && typeof payload === "object" &&
            (payload.success === false || payload.status === false || payload.error)) {
            throw new Error(String(payload.message || payload.error || "API reported failure"));
        }

        const links = collectSayanLinks(payload);

        // If the API exposes a separate audio URL, prefer it for an audio request.
        if (mode === "audio") {
            for (const link of links.audio.slice(0, 4)) {
                const audio = await downloadSayanMedia(link, "audio");
                if (audio) return audio;
            }
        }

        for (const link of links.video.slice(0, 5)) {
            const video = await downloadSayanMedia(link, "video");
            if (!video) continue;
            if (mode !== "audio") return video;

            const mp3 = await transcodeToCleanMp3(video.buffer).catch(() => null);
            if (mp3) return { buffer: mp3, isAudio: true, mimetype: "audio/mpeg" };
        }

        // Photo post: video nasel tar photo pathva
        if (mode === "auto" && !links.video.length) {
            const images = [];
            for (const link of links.image.slice(0, 10)) {
                const image = await downloadImage(link);
                if (image) images.push(image);
            }
            if (images.length) return { buffer: images[0], images, isImage: true };
        }

        // Some API responses provide audio only.
        for (const link of links.audio.slice(0, 4)) {
            const audio = await downloadSayanMedia(link, "audio");
            if (audio) return audio;
        }

        throw new Error(`no media in response: ${body.slice(0, 200)}`);
    } catch (err) {
        lastSayanError = String(err?.message || err).slice(0, 300);
        console.log("[SAYAN API]:", err?.stack || err?.message || err);
        return null;
    }
}

async function fetchMediaFromUrl(url, mode = "auto") {
    // YouTube: fakt navin Sayan API
    if (isYouTube(url)) return sayanYouTube(url, mode === "audio" ? "audio" : "video");
    lastSayanError = "";

    // Insta, FB, TikTok, X
    if (/instagram\.com|facebook\.com|fb\.watch|fb\.com|tiktok\.com|twitter\.com|\/\/(www\.)?x\.com/i.test(url)) {
        const media = await sayanMedia(url, mode);
        if (media) return media;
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
        const ok = await runCmd("yt-dlp", ["--no-playlist", "-f", "bv*[vcodec^=avc1][height<=720]+ba[ext=m4a]/b[vcodec^=avc1][ext=mp4]/b[ext=mp4]/b", "--merge-output-format", "mp4", "-o", tmpMp4, url], 120000);
        if (ok && fs.existsSync(tmpMp4)) {
            const buf = fs.readFileSync(tmpMp4);
            try { fs.unlinkSync(tmpMp4); } catch {}
            if (hasVideoTrack(buf)) return { buffer: buf, isAudio: false };
        }
    }

    return null;
}

async function runSocialDownload(sock, remoteJid, msg, url, notifyOnFail = false) {
    const key = `${remoteJid}:${url}`;
    const prev = socialDownloadDedupe.get(key) || 0;
    if (Date.now() - prev < 12000) return;
    if (socialDownloadDedupe.size > 1000) socialDownloadDedupe.clear();
    socialDownloadDedupe.set(key, Date.now());
    try {
        const youtube = /youtube\.com|youtu\.be/i.test(url);
        const media = await fetchMediaFromUrl(url, "auto");
        let sent = false;
        let audio = null;
        if (media?.isImage) {
            for (const image of media.images) {
                await sock.sendMessage(remoteJid, { image }, { quoted: msg });
                sent = true;
            }
        } else if (media?.buffer && !media.isAudio) {
            const videoSent = await sendVideoSafe(sock, remoteJid, media.buffer, {}, { quoted: msg });
            sent = Boolean(videoSent);
            // Extract audio from the downloaded video, not from the original Instagram page.
            if (videoSent) {
                audio = await audioFromVideo(media.buffer).catch((err) => {
                    console.log("[SOCIAL-DOWNLOAD][AUDIO-EXTRACT]", err?.message || err);
                    return null;
                });
            }
        } else if (media?.buffer && media.isAudio) {
            await sock.sendMessage(remoteJid, { audio: media.buffer, mimetype: media.mimetype || "audio/mpeg", ptt: false }, { quoted: msg });
            sent = true;
        }
        if (youtube && sent && !audio?.buffer) audio = await sayanYouTube(url, "audio").catch(() => null);
        if (audio?.buffer) {
            await sock.sendMessage(remoteJid, { audio: audio.buffer, mimetype: audio.mimetype || "audio/mpeg", ptt: false }, { quoted: msg });
            sent = true;
        }
        if (!sent && notifyOnFail) {
            const reason = `⚠️ Could not retrieve this media.${lastSayanError ? `\nAPI error: ${lastSayanError}` : ""}`;
            await sock.sendMessage(remoteJid, { text: reason }, { quoted: msg }).catch(() => {});
        }
    } catch (err) {
        console.log("[SOCIAL-DOWNLOAD]", err?.stack || err?.message || err);
        if (notifyOnFail) await sock.sendMessage(remoteJid, { text: "⚠️ Download failed. Check server logs and make sure the link is public." }, { quoted: msg }).catch(() => {});
    }
}
const searchCache = new Map();
async function fetchYts2Results(query) {
    const key = String(query).trim().toLowerCase();
    const hit = searchCache.get(key);
    if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.items;

    let items = [];
    // yt-dlp search (list of 6)
    {
        const out = await runCmd("yt-dlp", ["--flat-playlist", "--no-warnings", "-J", `ytsearch6:${query}`], 30000);
        try {
            items = (JSON.parse(out.toString()).entries || []).map((e) => ({
                videoId: e.id,
                url: `https://youtu.be/${e.id}`,
                title: e.title,
                duration: e.duration ? `${Math.floor(e.duration / 60)}:${String(Math.floor(e.duration % 60)).padStart(2, "0")}` : "",
                views: e.view_count || "",
                thumbnail: `https://i.ytimg.com/vi/${e.id}/mqdefault.jpg`,
            }));
        } catch {}
    }
    if (!items.length) {
        const info = await sayanInfo("play", query);
        if (info) items = [{ videoId: info.videoId, url: `https://youtu.be/${info.videoId}`, title: info.title, duration: info.duration, views: info.views, thumbnail: info.thumbnail }];
    }

    if (items.length) {
        searchCache.set(key, { items, at: Date.now() });
        if (searchCache.size > 100) searchCache.delete(searchCache.keys().next().value);
    }
    return items;
}

// keeps recent songs for 10 minutes, so a second request is instant
const audioCache = new Map();
function tryFallbackAudioByWatchUrl(watchUrl) {
    if (!watchUrl) return Promise.resolve(null);
    const key = watchUrl.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1] || watchUrl;
    const hit = audioCache.get(key);
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.job;
    const job = fastAudio(watchUrl).catch(() => null).then((r) => { if (!r) audioCache.delete(key); return r; });
    audioCache.set(key, { job, at: Date.now() });
    if (audioCache.size > 8) audioCache.delete(audioCache.keys().next().value);
    return job;
}

// song titles by video id, used when a link has to be searched by name
const songTitles = new Map();
const videoKey = (url) => url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1] || url;
function rememberTitle(url, title) {
    if (!url || !title) return;
    songTitles.set(videoKey(url), title);
    if (songTitles.size > 200) songTitles.delete(songTitles.keys().next().value);
}
async function audioFromVideo(buffer) {
    const m4a = await ffmpegConvert(buffer, "m4a", ["-vn", "-c:a", "copy", "-movflags", "+faststart"]);
    if (m4a && isValidAudioBuffer(m4a)) return { buffer: m4a, mimetype: "audio/mp4" };
    const mp3 = await transcodeToCleanMp3(buffer);
    return mp3 ? { buffer: mp3, mimetype: "audio/mpeg" } : null;
}

async function fastAudio(watchUrl) {
    const job = isYouTube(watchUrl) ? sayanYouTube(watchUrl, "audio") : fetchMediaFromUrl(watchUrl, "audio");
    // always answer within 3 minutes, even if the server hangs
    const media = await Promise.race([job, new Promise((r) => setTimeout(r, 180000, null).unref())]);
    return media?.buffer ? { buffer: media.buffer, mimetype: media.mimetype || "audio/mpeg" } : null;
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
    sock.sendMessage(remoteJid, { react: { text: "🎧", key: msg.key } }).catch(() => {});
    const p = CONFIG.PREFIX;

    let finalUrl = query;
    let title = "YouTube Video";
    let thumbUrl = null;

    const link = extractFirstUrl(query);
    if (link && isYouTube(link)) {
        finalUrl = link;
        const videoId = youtubeId(link);
        const info = videoId ? await sayanInfo("play", youtubeWatchUrl(link)) : null;
        if (info && info.videoId === videoId) {
            title = info.title || title;
            thumbUrl = info.thumbnail || null;
            rememberTitle(finalUrl, title);
        } else if (videoId) {
            thumbUrl = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
        }
    } else {
        const info = await sayanInfo("play", query);
        if (!info?.videoId) return reply(`❌ Play search failed.${lastSayanError ? `\n${lastSayanError}` : ""}`);
        finalUrl = `https://youtu.be/${info.videoId}`;
        title = info.title || title;
        thumbUrl = info.thumbnail || null;
        rememberTitle(finalUrl, title);
    }

    sock.sendMessage(remoteJid, { react: { text: "🎵", key: msg.key } }).catch(() => {});
    // download the song in the background, so the MP3 button answers fast
    if (/^https?:/i.test(finalUrl)) {
        tryFallbackAudioByWatchUrl(finalUrl).catch(() => {});
    }

    try {
        await sendCarousel(sock, remoteJid, `🎵 ${title}`, [
            { text: cardBox("mp3 audio", [`🎧 ${title}`, "", "Tap below for the song"]), buttons: [quickButton("🎙️ Download MP3", `ytmp3 ${finalUrl}`)] },
            { text: cardBox("mp4 video", [`🎬 ${title}`, "", "Tap below for the video"]), buttons: [quickButton("🎞️ Download MP4", `ymp4 ${finalUrl}`)] },
        ], thumbUrl || undefined);
        return;
    } catch (err) {
        console.log("[PLAY] Card failed:", err?.message || err);
    }

    let jpegThumbnail = null;
    try {
        if (thumbUrl) {
            const res = await fetch(thumbUrl);
            if (res.ok) jpegThumbnail = Buffer.from(await res.arrayBuffer());
        }
    } catch {}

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
    const mode = kind === "video" ? "video" : "audio";
    const direct = extractFirstUrl(query);
    const routes = kind === "video" ? ["video"] : kind === "music" ? ["music", "play"] : ["play", "music"];
    const media = direct && !isYouTube(direct)
        ? await fetchMediaFromUrl(direct, mode)
        : await sayanYouTube(direct || query, mode, routes);

    if (media?.buffer && isValidMediaBuffer(media.buffer)) {
        if (media.videoId) rememberTitle(`https://youtu.be/${media.videoId}`, media.title);
        if (mode === "video") await sendVideoSafe(sock, remoteJid, media.buffer, {}, { quoted: msg });
        else await sock.sendMessage(remoteJid, { audio: media.buffer, mimetype: media.mimetype || "audio/mpeg", ptt: false }, { quoted: msg });
        return;
    }
    await reply(`❌ ${kind.toUpperCase()} download failed.${lastSayanError ? `\n${lastSayanError}` : ""}`);
}

// ===================== EXTRA TOOLS =====================
async function ffmpegConvert(input, outExt, args) {
    await ensureFfmpeg();
    return new Promise((resolve) => {
        const base = path.join(os.tmpdir(), `rahul-conv-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`);
        const out = `${base}.${outExt}`;
        const clean = () => { for (const f of [base, out]) { try { fs.unlinkSync(f); } catch {} } };
        try { fs.writeFileSync(base, input); } catch { return resolve(null); }
        const proc = spawn(FFMPEG_BIN, ["-y", "-i", base, ...args, out], { stdio: "ignore" });
        proc.on("error", () => { clean(); resolve(null); });
        proc.on("close", (code) => {
            let buf = null;
            if (code === 0) { try { buf = fs.readFileSync(out); } catch {} }
            clean();
            resolve(buf);
        });
    });
}

// fullpp: purna photo crop na karta DP la lavto
async function updateFullPP(sock, buffer) {
    const filters = [
        "scale=324:720:force_original_aspect_ratio=decrease,format=yuvj420p",
        // WhatsApp ne nakarla tar: square DP, purna photo madhe, bajula blur
        "split[a][b];[a]scale=640:640:force_original_aspect_ratio=increase,crop=640:640,boxblur=20[bg];[b]scale=640:640:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuvj420p",
    ];
    let lastError = new Error("could not process the image");
    for (const filter of filters) {
        const jpg = await ffmpegConvert(buffer, "jpg", ["-filter_complex", filter, "-frames:v", "1", "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact", "-q:v", "5"]);
        if (!jpg) continue;
        try {
            return await sock.query({ tag: "iq", attrs: { to: "@s.whatsapp.net", type: "set", xmlns: "w:profile:picture" }, content: [{ tag: "picture", attrs: { type: "image" }, content: jpg }] });
        } catch (err) { lastError = err; console.log("[FULLPP]", err?.message || err); }
    }
    // shevatcha upay: square photo Baileys chya swatahchya method ne
    const square = await ffmpegConvert(buffer, "jpg", ["-filter_complex", filters[1], "-frames:v", "1"]);
    if (square) {
        try {
            return await sock.updateProfilePicture(String(sock.user?.id || "").split(/[:@]/)[0] + "@s.whatsapp.net", square);
        } catch (err) { lastError = err; }
    }
    throw lastError;
}

async function getJson(url) {
    const res = await fetch(url, { headers: { "User-Agent": "RAHUL-AI-Bot", Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

const afkReplied = new Map();

// ===================== RECONNECT & KEEPALIVE =====================
function scheduleReconnect(reasonCode) {
    if (reconnectTimer || shuttingDown) return;
    reconnectAttempts += 1;
    let delayMs = Math.min(2000 * Math.pow(1.5, Math.min(reconnectAttempts - 1, 5)), 15000);
    if (reasonCode === CONFLICT_CODE) {
        conflictCount += 1;
        delayMs = Math.min(30000 * conflictCount, 300000);
        console.log(`[${CONFIG.BOT_NAME}] 440: This SESSION_ID is also running somewhere else.`);
    }
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        startBot().catch(() => scheduleReconnect("retry"));
    }, delayMs);
}

function startKeepAlive() {
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    keepAliveTimer = setInterval(() => {
        if (isConnected && activeSock && settings.alwaysonline) syncAlwaysOnlinePresence(activeSock);
    }, 45000);
}

const KNOWN_COMMANDS = new Set([
    "setup",
    "connect", "menu", "menu2", "btnmode", "status",
    "mp3", "settings", "allcmd", "ping", "ping2", "ping3", "setping", "mode",
    "setprefix", "noprefix", "setimg", "setaliveimg", "botname", "ownername", "setownernumber", "setowner", "changecaption", "menutheme", "autobgm", "autovoice", "setvoice", "fullpp", "backup", "commandreact", "dl", "block", "unblock", "tomp3",
    "autostatusview", "alwaysonline", "autoreact", "autodl", "list2",
    "chatbot", "autovv", "alive", "creact",
    "repo", "listcmd", "autoupdate", "delete", "clear", "menuimg", "menu3", "autoping", "autoread",
    "sticker", "toimg", "weather", "wiki", "define", "remind", "poll", "groupinfo", "afk", "channelreact",
    "update", "restart", "uptime", "sysinfo", "owner", "jid", "broadcast",
    "play", "ytplay", "song", "music", "video", "yts2", "ytmp3", "ytmp4", "ymp4", "fb",
    "image", "logo", "pair", "tourl", "upload", "geturl", "uguu",
    "tts", "calc", "qr", "short", "quote", "q", "stats",
    "dice", "coin", "fact", "joke", "time", "base64", "hash", "uuid", "reverse",
    "translate", "tr", "password", "pass", "bmi", "age", "emojimix",
    "menutable", "cat", "menulist",
]);

// ===================== INLINE menutheme.js =====================
const MENU_THEMES = {
    canvas: "Canvas table menu", list2: "Alternate command list", card: "Swipe card menu", simple: "Simple text menu", simple1: "Numbered menu (RAHUL AI)",
    button: "Button menu", list: "Category list menu", dashboard: "Dashboard menu", tap: "Tap to run menu",
};
// an old saved "simple2" now means "simple1", and removed "nova" falls back to canvas
const currentMenuTheme = () => (settings.menuTheme === "simple2" ? "simple1" : (settings.menuTheme === "nova" ? "canvas" : (MENU_THEMES[settings.menuTheme] ? settings.menuTheme : "canvas")));
async function sendSimple1Menu(sock, jid) {
    const commandList = buildListCmd().split("\n\n").slice(1).join("\n\n");
    return sock.sendMessage(jid, { text: `🤖 *RAHUL AI*\n\n${commandList}` });
}

// ===================== CANVAS TABLE MENU (native WhatsApp table, no image) =====================
const CANVAS_MENU_COLUMNS = [
    ["GENERAL", ["menu", "menutheme", "menu2", "menu3", "allcmd", "listcmd", "list2", "alive", "status", "repo", "owner", "jid", "uptime", "setup", "settings", "mode", "btnmode", "setprefix", "noprefix", "setimg", "setaliveimg", "setping"]],
    ["CMD", ["play", "ytplay", "song", "music", "video", "ytmp3", "ytmp4", "ymp4", "fb", "yts2", "image", "logo", "chatbot", "translate", "tr", "weather", "wiki", "define", "mp3", "tts", "tourl", "upload"]],
];

// all table-menu commands split into 3 columns
function menuColumns() {
    const all = CANVAS_MENU_COLUMNS.flatMap(([, list]) => list);
    const size = Math.ceil(all.length / 3);
    const cols = [0, 1, 2].map((c) => all.slice(c * size, (c + 1) * size));
    return Array.from({ length: size }, (_, i) => cols.map((col) => col[i] || ""));
}

// image + category tables, in the rich-message layout used by Raganork-MD
// (GPL-3.0, (C) Sourav K, github.com/souravkl11/raganork-md: core/rich-response.js)
const TABLE_MENU_IMAGE = "https://sam-cdn.zone.id/files/dKSoQFFEHv.jpg";
let tableImageCache = { source: "", image: null, at: 0 };

// WhatsApp only shows rich-message pictures hosted on its own servers
async function uploadPlainImage(sock, body) {
    const token = crypto.createHash("sha256").update(body).digest("base64url");
    const conn = await sock.refreshMediaConn(false);
    let lastError = new Error("no upload host");
    for (const { hostname } of conn.hosts) {
        try {
            const res = await fetch(`https://${hostname}/newsletter/newsletter-image/${token}?auth=${encodeURIComponent(conn.auth)}&token=${token}`, {
                method: "POST", body, headers: { "Content-Type": "application/octet-stream", Origin: "https://web.whatsapp.com" }, signal: AbortSignal.timeout(30000),
            });
            const json = await res.json();
            if (!json.direct_path) throw new Error("menu image upload refused");
            return json.url || `https://mmg.whatsapp.net${json.direct_path}`;
        } catch (err) {
            lastError = err;
        }
    }
    throw lastError;
}

// square JPEG: WhatsApp crops this picture to a square, so fit the whole banner inside one
async function squareJpeg(buffer, maxSide, quality) {
    try {
        const { loadImage, createCanvas } = await import("@napi-rs/canvas");
        const img = await loadImage(buffer);
        const side = Math.min(maxSide, Math.max(img.width, img.height));
        const canvas = createCanvas(side, side);
        const ctx = canvas.getContext("2d");
        const draw = (scale) => ctx.drawImage(img, (side - img.width * scale) / 2, (side - img.height * scale) / 2, img.width * scale, img.height * scale);
        draw(Math.max(side / img.width, side / img.height)); // enlarged copy fills the empty space
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(0, 0, side, side);
        draw(Math.min(side / img.width, side / img.height)); // full picture, nothing cut off
        return canvas.toBuffer("image/jpeg", quality);
    } catch (err) {
        console.log("[MENUTHEME] resize:", err?.message || err);
        return buffer;
    }
}

async function uploadTableImage(sock) {
    const source = settings.tableImage || TABLE_MENU_IMAGE;
    if (tableImageCache.source === source && Date.now() - tableImageCache.at < 60 * 60 * 1000) return tableImageCache.image;
    const res = await fetch(source, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`menu image HTTP ${res.status}`);
    const body = Buffer.from(await res.arrayBuffer());
    const preview = await uploadPlainImage(sock, await squareJpeg(body, 600, 88));
    const full = await uploadPlainImage(sock, await squareJpeg(body, 1600, 92));
    tableImageCache = { source, image: { preview, full }, at: Date.now() };
    return tableImageCache.image;
}

function buildTableMessage(userName, image) {
    const header = `# ${CONFIG.BOT_NAME}`;
    const tables = MENU2_CARDS.map(([title, list]) => {
        const rows = [{ items: [title, "", ""], isHeading: true }];
        for (let k = 0; k < list.length; k += 3) rows.push({ items: [0, 1, 2].map((c) => (list[k + c] ? `${dp()}${list[k + c]}` : "")) });
        return { messageType: 4, tableMetadata: { title, rows } };
    });
    const submessages = [
        image && { messageType: 3, imageMetadata: { imageUrl: { imagePreviewUrl: image.preview, imageHighResUrl: image.full }, imageText: "photo", alignment: 2 } },
        { messageType: 2, messageText: header },
        ...tables,
    ].filter(Boolean);
    return {
        messageContextInfo: { messageSecret: crypto.randomBytes(32), deviceListMetadataVersion: 2 },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    submessages,
                    contextInfo: {
                        forwardingScore: 2,
                        isForwarded: true,
                        forwardedAiBotMessageInfo: { botJid: "0@bot" },
                        forwardOrigin: 4,
                        botMessageSharingInfo: { botEntryPointOrigin: 1, forwardScore: 2 },
                    },
                },
            },
        },
    };
}

async function sendNativeMenu(sock, jid, userName) {
    const messageId = crypto.randomBytes(10).toString("hex").toUpperCase();
    let image = null;
    try {
        image = await uploadTableImage(sock);
    } catch (err) {
        console.log("[MENUTHEME] image:", err?.message || err);
    }
    await sock.relayMessage(jid, buildTableMessage(userName, image), { messageId });
    return { key: { remoteJid: jid, id: messageId, fromMe: true } };
}
async function sendThemedMenu(sock, jid, userName) {
    const theme = currentMenuTheme();
    try {
        if (theme === "canvas") return await sendNativeMenu(sock, jid, userName);
        if (theme === "simple") return await sock.sendMessage(jid, { text: buildMenu() });
        if (theme === "list2") return await sock.sendMessage(jid, { text: buildListCmd2() });
        if (theme === "simple1") return await sendSimple1Menu(sock, jid);
        if (theme === "button") return await sendPollButtons(sock, jid, menuButtons(1), menuTitle(1));
        if (theme === "list") return await sendMenu2List(sock, jid, userName);
        if (theme === "dashboard") return await sendMenu2Dash(sock, jid, userName);
        if (theme === "tap") return await sendMenu3(sock, jid, userName);
        if (theme === "card") return await sendCarouselMenu(sock, jid);
        return await sendNativeMenu(sock, jid, userName);
    } catch (err) {
        console.log("[MENUTHEME]", err?.message || err);
        return sock.sendMessage(jid, { text: buildMenu() });
    }
}

// ===================== WHO CAN USE THE BOT =====================
const sessionUser = (sock) => String(sock.user?.id || "").split(/[:@]/)[0];
// each linked WhatsApp keeps its own public / private mode
const getMode = (sock, isExtra) => (isExtra ? settings.sessionModes?.[sessionUser(sock)] || "public" : settings.mode);

function isOwnerNumber(msg) {
    const owner = String(CONFIG.OWNER_NUMBER || "").replace(/\D/g, "");
    if (!owner || msg.key.fromMe) return false;
    const k = msg.key;
    const ids = k.participant || k.participantAlt || k.participantPn
        ? [k.participant, k.participantAlt, k.participantPn]
        : [k.remoteJid, k.remoteJidAlt, k.senderPn];
    return ids.some((j) => String(j || "").split(/[:@]/)[0] === owner);
}

// these change the shared bot, so only the main owner can use them
const ADMIN_COMMANDS = new Set([
    "setup",
    "setprefix", "noprefix", "setimg", "setaliveimg", "setping", "botname", "ownername", "setownernumber", "setowner", "changecaption",
    "btnmode", "menutable", "menuimg", "menutheme", "settings", "autostatusview", "alwaysonline", "autoreact", "autodl",
    "autoping", "autoread", "autoupdate", "delete", "autobgm", "autovoice", "chatbot", "autovv", "broadcast", "restart", "update", "afk",
    "setvoice", "fullpp", "backup", "commandreact", "dl", "block", "unblock",
]);

// ===================== AUTO BGM + AUTO VOICE =====================
const soundCache = new Map();
async function downloadSound(url) {
    if (soundCache.has(url)) return soundCache.get(url);
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`audio HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (!isValidAudioBuffer(buf, 1024)) throw new Error("link is not an audio file");
    if (soundCache.size > 20) soundCache.clear();
    soundCache.set(url, buf);
    return buf;
}

async function sendBgm(sock, jid, msg) {
    try {
        const audio = await downloadSound(settings.bgmUrl);
        await sock.sendMessage(jid, { audio, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
    } catch (err) { console.log("[AUTOBGM]", err?.message || err); }
}

const VOICE_LINES = [
    [/^(good ?(morning|moring|mrng)|gm)$/, "Good morning! Have a lovely day."],
    [/^(good ?(night|nite|nyt)|gn)$/, "Good night! Sweet dreams."],
    [/^(good ?afternoon)$/, "Good afternoon! Did you have your lunch?"],
    [/^(good ?evening)$/, "Good evening! How was your day?"],
    [/^((h+i+|h+e+y+|h+e+l+o+) )?how (are|r) (you|u)$/, "I am fine, thank you! How are you?"],
    [/^(h+i+|h+e+y+|h+e+l+o+)$/, "Hiii! How are you?"],
    [/^bab(y+|u)$/, "Yes baby, tell me."],
];
// setvoice: swatahcha audio ani trigger messages
const voiceKey = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ").replace(/ +/g, " ").trim();
function customVoiceFor(body) {
    const text = voiceKey(body);
    return text ? (settings.customVoices || []).find((v) => v.word === text) : undefined;
}

function voiceLineFor(body) {
    const text = String(body || "").toLowerCase().replace(/[^a-z ]+/g, " ").replace(/ +/g, " ").trim()
        .replace(/ (baby|dear|jaan|ji|bro|rahul)$/, "");
    return VOICE_LINES.find(([pattern]) => pattern.test(text))?.[1] || "";
}

// adult female voices; a different one is used every time
const GIRL_VOICES = [
    "en-IN-NeerjaNeural", "en-US-AvaNeural", "en-GB-SoniaNeural", "en-US-EmmaNeural",
    "hi-IN-SwaraNeural", "en-AU-NatashaNeural", "en-US-JennyNeural", "en-GB-LibbyNeural",
];
let voiceTurn = Math.floor(Math.random() * GIRL_VOICES.length);

// Microsoft Edge online voices (free, unofficial: the Google voice below is the backup)
async function edgeTts(text, voice) {
    const { default: WebSocket } = await import("ws");
    const trusted = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
    let seconds = Math.floor(Date.now() / 1000) + 11644473600;
    seconds -= seconds % 300;
    const gec = crypto.createHash("sha256").update(`${BigInt(seconds) * 10000000n}${trusted}`).digest("hex").toUpperCase();
    const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${trusted}&Sec-MS-GEC=${gec}&Sec-MS-GEC-Version=1-143.0.3650.75&ConnectionId=${crypto.randomBytes(16).toString("hex")}`;
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(url, {
            headers: {
                Origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
                Cookie: `muid=${crypto.randomBytes(16).toString("hex").toUpperCase()};`,
            },
        });
        const chunks = [];
        let settled = false;
        const finish = (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            try { ws.close(); } catch {}
            if (err || !chunks.length) reject(err || new Error("no audio"));
            else resolve(Buffer.concat(chunks));
        };
        const timeout = setTimeout(() => finish(new Error("voice timeout")), 15000);
        ws.on("open", () => {
            const time = new Date().toString();
            ws.send(`X-Timestamp:${time}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}`);
            const safe = text.replace(/[<>&"']/g, " ");
            ws.send(`X-RequestId:${crypto.randomBytes(16).toString("hex")}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${time}Z\r\nPath:ssml\r\n\r\n<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='${voice}'><prosody pitch='+12Hz' rate='+0%'>${safe}</prosody></voice></speak>`);
        });
        ws.on("message", (data, isBinary) => {
            if (isBinary) {
                const headerLength = data.readUInt16BE(0);
                if (data.subarray(2, 2 + headerLength).toString().includes("Path:audio")) {
                    const audio = data.subarray(2 + headerLength);
                    if (audio.length) chunks.push(audio);
                }
            } else if (data.toString().includes("Path:turn.end")) finish();
        });
        ws.on("error", finish);
        ws.on("close", () => finish(chunks.length ? undefined : new Error("voice connection closed")));
    });
}

// backup: Google voice with a different accent and pitch each time
async function girlVoice(line) {
    const turn = voiceTurn++;
    try {
        return await edgeTts(line, GIRL_VOICES[turn % GIRL_VOICES.length]);
    } catch (err) { console.log("[AUTOVOICE] Edge voice:", err?.message || err); }
    const accents = ["en-IN", "en-GB", "en-US", "en-AU"];
    const pitches = [1.12, 1.22, 1.3];
    let raw = null;
    try {
        const res = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(line)}&tl=${accents[turn % accents.length]}&client=tw-ob`, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(15000) });
        if (res.ok) raw = Buffer.from(await res.arrayBuffer());
    } catch {}
    if (!raw || !isValidAudioBuffer(raw, 1024)) raw = await fetchTtsAudioBuffer(line);
    if (!raw) return null;
    const pitch = pitches[turn % pitches.length];
    const shifted = await ffmpegConvert(raw, "mp3", ["-af", `aresample=44100,asetrate=${Math.round(44100 * pitch)},aresample=48000,atempo=${(1.06 / pitch).toFixed(2)}`, "-vn"]);
    return shifted || raw;
}

const voiceSentAt = new Map();
async function sendAutoVoice(sock, jid, msg, line, url = settings.voiceUrl) {
    // only blocks the same greeting repeated within 3 seconds
    const key = `${sessionUser(sock)}:${jid}:${line}`;
    if (Date.now() - (voiceSentAt.get(key) || 0) < 3000) return;
    if (voiceSentAt.size > 500) voiceSentAt.clear();
    voiceSentAt.set(key, Date.now());
    try {
        // own link if set ("autovoice set <link>"), else a rotating girl voice
        const source = url ? await downloadSound(url) : await girlVoice(line);
        if (!source) throw new Error("no voice audio");
        const voice = await ffmpegConvert(source, "ogg", ["-vn", "-ac", "1", "-c:a", "libopus"]);
        await sock.sendMessage(jid, voice ? { audio: voice, mimetype: "audio/ogg; codecs=opus", ptt: true } : { audio: source, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
    } catch (err) { console.log("[AUTOVOICE]", err?.message || err); }
}

// ===================== SETUP COMMAND =====================
async function runSetup(sock, jid, msg, query) {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg });
    const p = dp();
    const [fieldRaw, ...rest] = query.split(/\s+/);
    const field = (fieldRaw || "").toLowerCase();
    const value = rest.join(" ").trim();
    const changes = {};

    if (field === "owner" && value) changes.ownerName = value;
    else if (field === "bot" && value) changes.botName = value;
    else if (field === "number") {
        let digits = value.replace(/\D/g, "");
        if (digits.length === 10) digits = `91${digits}`;
        if (digits.length < 7) return reply(`Usage: ${p}setup number 919356730236`);
        changes.ownerNumber = digits;
    } else if (field === "image") {
        let url = extractFirstUrl(value);
        if (!url) {
            const media = await downloadQuotedOrCurrentBuffer(msg);
            if (media?.mediaType !== "image") return reply(`Reply to a photo with ${p}setup image (or ${p}setup image <link>)`);
            const uploaded = await uploadToUrl(media).catch(() => null);
            if (!uploaded || uploaded.note) return reply("❌ Image upload failed. Please try again.");
            url = uploaded.url;
        }
        Object.assign(changes, { menuImage: url, tableImage: url, aliveImage: url, menuImageMode: "default" });
    } else if (field === "prefix" && /^[^\p{L}\p{N}\s]{1,5}$/u.test(value)) {
        Object.assign(changes, { prefix: value, noprefix: false });
    } else if (field) {
        return reply(`Usage: ${p}setup owner | bot | number | image | prefix`);
    }

    Object.assign(settings, changes);
    syncConfigFromSettings();
    saveSettings(settings);

    const storage = storageStatus();

    await reply([
        `⚙️ *SETUP*${field ? " — updated ✅" : ""}`,
        "",
        `👑 Owner name : ${CONFIG.OWNER_NAME}`,
        `🤖 Bot name : ${CONFIG.BOT_NAME}`,
        `📱 Owner number : ${CONFIG.OWNER_NUMBER || "Not set"}`,
        `🖼️ Bot image : ${CONFIG.MENU_IMAGE}`,
        "",
        storage,
        "",
        "*Change:*",
        `${p}setup owner Rahul`,
        `${p}setup bot RAHUL AI`,
        `${p}setup number 919356730236`,
        `${p}setup image  (reply to a photo)`,
        `${p}setup prefix !`,
    ].join("\n"));
}

// ===================== SHARED MESSAGE HANDLERS =====================
function attachMessageHandlers(sock, { isExtra = false } = {}) {
    if (!isExtra) {
        loadChats();
        ensureFfmpeg();
        trackRelayed(sock);
        sock.ev.on("messaging-history.set", ({ messages }) => { for (const m of messages || []) rememberChat(m); });
    }
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (!Array.isArray(messages) || messages.length === 0) return;

        for (let msg of messages) {
            replyContext.enterWith("");
            if (!msg?.message) continue;
            const remoteJid = msg.key.remoteJid || "";
            if (remoteJid === "status@broadcast") {
                if (settings.autostatusview) await markStatusViewed(sock, msg);
                continue;
            }
            if (!isExtra) { rememberChat(msg); rememberOwnKey(msg); }
            if (type !== "notify") continue;
            const originalMsg = msg;
            if (!isExtra) await handleAntiDelete(sock, msg).catch((err) => console.log("[ANTIDELETE]", err?.message || err));

            const tapNode = unwrapMessageNode(msg.message);
            const isButtonReply = Boolean(tapNode?.buttonsResponseMessage || tapNode?.templateButtonReplyMessage || tapNode?.interactiveResponseMessage);
            const isTap = Boolean(msg.message.pollUpdateMessage);
            if (isTap) {
                const id = readPollTap(sock, msg);
                if (!id) continue;
                if (getMode(sock, isExtra) === "private" && !msg.key.fromMe && !(!isExtra && isOwnerNumber(msg))) continue;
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
            const isAdmin = !isExtra && Boolean(msg.key.fromMe || isOwnerNumber(msg));
            const isOwner = Boolean(msg.key.fromMe) || isAdmin;
            const canUse = isOwner || getMode(sock, isExtra) !== "private";
            if (!msg.key.fromMe) knownUsers.add(senderJid);
            if (settings.autoread && !msg.key.fromMe) sock.readMessages([msg.key]).catch(() => {});
            // AFK: reply in private chats only, at most once per 10 minutes per chat
            if (settings.afk && !isExtra && !msg.key.fromMe && !remoteJid.endsWith("@g.us") && !remoteJid.endsWith("@newsletter") && Date.now() - (afkReplied.get(remoteJid) || 0) > 10 * 60000) {
                afkReplied.set(remoteJid, Date.now());
                await sock.sendMessage(remoteJid, { text: `💤 *${CONFIG.OWNER_NAME} is away*\n${settings.afk}` }, { quoted: msg }).catch(() => {});
            }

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
                toggle_autostatusview: "autostatusview", toggle_autoreact: "autoreact", toggle_autodl: "autodl",
                toggle_alwaysonline: "alwaysonline", toggle_autoping: "autoping", toggle_autoread: "autoread", toggle_noprefix: "noprefix",
                toggle_chatbot: "chatbot", toggle_autovv: "autovv", toggle_autoupdate: "autoupdate", toggle_autobgm: "autobgm", toggle_autovoice: "autovoice",
            };
            if (toggleMap[rawBody]) {
                if (!isAdmin) continue;
                const key = toggleMap[rawBody];
                settings[key] = !settings[key];
                saveSettings(settings);
                if (key === "alwaysonline") await syncAllAlwaysOnlinePresence();
                const label = TOGGLES.find(([k]) => k === key)?.[1] || key;
                await sendSettings(sock, remoteJid, msg, `${label}: ${settings[key] ? "ON ✅" : "OFF ❌"}`);
                continue;
            }

            const buttonMap = {
                cmd_menu: `${CONFIG.PREFIX}menu`, cmd_menu2: `${CONFIG.PREFIX}menu2`, cmd_ping: `${CONFIG.PREFIX}ping`,
                cmd_ping2: `${CONFIG.PREFIX}ping2`, cmd_settings: `${CONFIG.PREFIX}settings`,
            };
            const body = buttonMap[rawBody] || rawBody;

            if (settings.alwaysonline) syncAlwaysOnlinePresence(sock);
            if (settings.autoreact && !msg.key.fromMe && !isTap) {
                const pick = AUTO_REACT_EMOJIS[Math.floor(Math.random() * AUTO_REACT_EMOJIS.length)];
                sock.sendMessage(remoteJid, { react: { text: pick, key: msg.key } }).catch(() => {});
            }

            const directConnectMatch = body.match(/^rahulaiconnect\s*=\s*(.+)$/i);
            if (directConnectMatch) {
                if (!canUse) continue;
                await connectWithSessionId(sock, remoteJid, msg, directConnectMatch[1]);
                continue;
            }

            const quotedStatus = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
            const isReplyToStatus = Boolean(quotedStatus) && (msg.message?.extendedTextMessage?.contextInfo?.remoteJid === "status@broadcast" || Boolean(quotedStatus.videoMessage || quotedStatus.imageMessage));
            if (canUse && isReplyToStatus && /^(send|sent|give)$/i.test(body.trim())) {
                try {
                    if (quotedStatus.videoMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.videoMessage, "video");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const videoBuf = Buffer.concat(chunks);
                        const statusCaption = String(quotedStatus.videoMessage.caption || settings.statusCaption || "").trim();
                        await sock.sendMessage(remoteJid, { video: videoBuf, ...(statusCaption ? { caption: statusCaption } : {}) }, { quoted: msg });
                        const mp3Buf = await convertVideoToMp3(videoBuf);
                        if (mp3Buf) await sock.sendMessage(remoteJid, { audio: mp3Buf, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
                    } else if (quotedStatus.imageMessage) {
                        const stream = await downloadContentFromMessage(quotedStatus.imageMessage, "image");
                        const chunks = [];
                        for await (const chunk of stream) chunks.push(chunk);
                        const statusCaption = String(quotedStatus.imageMessage.caption || settings.statusCaption || "").trim();
                        await sock.sendMessage(remoteJid, { image: Buffer.concat(chunks), ...(statusCaption ? { caption: statusCaption } : {}) }, { quoted: msg });
                    }
                } catch {}
                continue;
            }

            // greetings from others (or in your own "Message yourself" chat)
            if (settings.autovoice && /@(s\.whatsapp\.net|lid)$/.test(remoteJid)) {
                const ownIds = [sock.user?.id, sock.user?.lid].map((j) => String(j || "").split(/[:@]/)[0]);
                const allowed = !msg.key.fromMe || ownIds.includes(remoteJid.split("@")[0]);
                const custom = allowed && customVoiceFor(body);
                if (custom) { sendAutoVoice(sock, remoteJid, msg, custom.word, custom.url); continue; }
                const line = allowed && voiceLineFor(body);
                if (line) { sendAutoVoice(sock, remoteJid, msg, line); continue; }
            }

            let hasPrefix = body.startsWith(CONFIG.PREFIX);
            let candidateText = hasPrefix ? body.slice(CONFIG.PREFIX.length).trim() : body.trim();
            // setprefix / noprefix always work, so the prefix can never lock the owner out
            const rescue = isAdmin && body.trim().match(/^[^\p{L}\p{N}\s]{0,5}((?:setprefix|noprefix)(?:\s.*)?)$/iu);
            if (rescue) candidateText = rescue[1];
            // old menu buttons may still carry the previous prefix
            else if (fromMenu && !hasPrefix) candidateText = candidateText.replace(/^[^\p{L}\p{N}\s]+/u, "");
            candidateText = candidateText.replace(/^setvoice\s*=\s*/i, "setvoice ");
            const [cmdRaw, ...args] = candidateText.split(/\s+/);
            let cmd = (cmdRaw || "").toLowerCase();
            if (cmd === "menu" && (args[0] === "2" || args[0] === "3")) cmd += args[0];

            const isCommand = KNOWN_COMMANDS.has(cmd) && (Boolean(rescue) || fromMenu || Boolean(buttonMap[rawBody]) || settings.noprefix !== hasPrefix);
            const node = unwrapMessageNode(msg.message);
            if (settings.autodl && !isCommand && canUse && !remoteJid.endsWith("@newsletter") && !node?.imageMessage && !node?.videoMessage) {
                const link = findSocialLink(body);
                if (link) {
                    sock.sendMessage(remoteJid, { react: { text: "⏳", key: msg.key } }).catch(() => {});
                    runSocialDownload(sock, remoteJid, msg, link, true)
                        .then(() => sock.sendMessage(remoteJid, { react: { text: "📥", key: msg.key } }))
                        .catch(() => {});
                    continue;
                }
            }

            // NoPrefix ON: only without prefix. OFF: only with prefix. Button and menu taps always work.
            if (!rescue && !fromMenu && !buttonMap[rawBody]) {
                if (settings.noprefix && hasPrefix) continue;
                if (!settings.noprefix && !hasPrefix) continue;
            }

            if (!KNOWN_COMMANDS.has(cmd) && settings.chatbot && !msg.key.fromMe && body.trim()) {
                if (!canUse) continue;
                try {
                    const aiReply = await askGeminiChatbot(body.trim());
                    await sock.sendMessage(remoteJid, { text: aiReply }, { quoted: msg }).catch(() => {});
                } catch {}
                continue;
            }

            if (!KNOWN_COMMANDS.has(cmd)) continue;
            if (!canUse) continue;

            const query = args.join(" ").trim();
            enableThemedReplies(sock);
            replyContext.enterWith(UNTHEMED_COMMANDS.has(cmd) ? "" : cmd);
            const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

            if (ADMIN_COMMANDS.has(cmd) && !isAdmin) { if (!isExtra) await reply("❌ Owner only command."); continue; }
            if (cmd === "mode" && !isOwner) { if (!isExtra) await reply("❌ Owner only command."); continue; }

            if (settings.commandReact) sock.sendMessage(remoteJid, { react: { text: commandReact(cmd), key: msg.key } }).catch(() => {});

            if (settings.autobgm && cmd !== "autobgm" && cmd !== "autovoice") sendBgm(sock, remoteJid, msg);

            switch (cmd) {
                case "autobgm":
                case "autovoice": {
                    const stateArg = (args[0] || "").toLowerCase();
                    const urlKey = cmd === "autobgm" ? "bgmUrl" : "voiceUrl";
                    if (stateArg === "set") {
                        const link = extractFirstUrl(query);
                        if (!link) return reply(`Usage: ${dp()}${cmd} set <mp3 link>`);
                        settings[urlKey] = link; saveSettings(settings);
                        await reply(`✅ ${cmd} audio saved.`);
                        break;
                    }
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${dp()}${cmd} on | off | set <mp3 link>`);
                    settings[cmd] = stateArg === "on"; saveSettings(settings);
                    await reply(`✅ *${cmd}* is now *${stateArg.toUpperCase()}*`);
                    break;
                }
                case "backup": {
                    const keep = Object.fromEntries(Object.entries(settings).filter(([k, v]) => k === "prefix" || k === "noprefix" || JSON.stringify(v) !== JSON.stringify(BASE_SETTINGS[k])));
                    await reply("In Render → Environment, create a variable named BOT_SETTINGS and paste the whole message below as its value 👇");
                    await reply(JSON.stringify(keep));
                    break;
                }
                case "commandreact": {
                    const state = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(state)) return reply(`Usage: ${dp()}commandreact on | off`);
                    settings.commandReact = state === "on"; saveSettings(settings);
                    await reply(`✅ Command react is now *${state.toUpperCase()}*`);
                    break;
                }
                case "setvoice": {
                    const list = settings.customVoices || [];
                    if (args[0]?.toLowerCase() === "list") return reply(list.length ? list.map((v) => `🎤 ${v.word} → ${v.url}`).join("\n") : "No custom voice is set.");
                    if (args[0]?.toLowerCase() === "del") {
                        const word = voiceKey(args.slice(1).join(" "));
                        settings.customVoices = list.filter((v) => v.word !== word); saveSettings(settings);
                        return reply(list.length > settings.customVoices.length ? `✅ Voice removed: ${word}` : "That message is not set.");
                    }
                    const link = extractFirstUrl(query);
                    const words = link ? query.replace(link, "").split(",").map(voiceKey).filter(Boolean) : [];
                    if (!words.length) return reply(`Usage:\n${dp()}setvoice <mp3 url> hi, hello\n${dp()}setvoice list\n${dp()}setvoice del hi`);
                    settings.customVoices = [...list.filter((v) => !words.includes(v.word)), ...words.map((word) => ({ word, url: link }))];
                    saveSettings(settings);
                    await reply(`✅ Voice saved: ${words.join(", ")}${settings.autovoice ? "" : `\nNow type ${dp()}autovoice on.`}`);
                    break;
                }
                case "fullpp": {
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (!media?.buffer || !media.mimetype.startsWith("image/")) return reply("Reply to an Image");
                    try {
                        await updateFullPP(sock, media.buffer);
                        await reply("Profile Picture Updated");
                        // WhatsApp server var aata konta DP aahe to dakhva
                        const url = await sock.profilePictureUrl(String(sock.user?.id || "").split(/[:@]/)[0] + "@s.whatsapp.net", "image").catch(() => "");
                        if (url) await sock.sendMessage(remoteJid, { image: { url }, caption: "Current profile picture on the server" }).catch(() => {});
                    } catch (e) {
                        console.log("[FULLPP]", e?.message || e);
                        await reply("Failed to update profile picture: " + (e?.message || e));
                    }
                    break;
                }
                case "connect": {
                    if (!query) return reply(`Usage: ${dp()}connect <SESSION_ID> (or rahulaiconnect=<SESSION_ID>)`);
                    await connectWithSessionId(sock, remoteJid, msg, query);
                    break;
                }
                case "alive": { await sendAlive(sock, remoteJid, msg); break; }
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
                    if (settings.commandReact) await sock.sendMessage(remoteJid, { react: { text: "🚀", key: msg.key } }).catch(() => {});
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
                        if (action === "now") {
                            if (!isAdmin) return reply("❌ Owner only command.");
                            await reply("🔄 Starting the update...");
                            const res = await updater.redeploy();
                            await reply(res.ok ? "✅ Render redeploy started. The bot will run the new code in 2-5 minutes." : `⚠️ ${res.reason}`);
                            if (res.ok) {
                                settings.pendingUpdate = Date.now(); saveSettings(settings);
                                // still the same process after 10 minutes = the deploy did not finish
                                setTimeout(() => { reply("⚠️ Bot has not restarted. Check Render → Logs.").catch(() => {}); }, 10 * 60000).unref();
                            }
                            break;
                        }
                        await reply(`🔄 Checking GitHub repo *${CONFIG.GITHUB_REPO_LABEL}*...`);
                        const info = await updater.updateStatus(CONFIG.GITHUB_REPO);
                        await sendUpdateCards(sock, remoteJid, info, info.isNew ? "new" : "latest");
                    } catch (err) { await reply(`❌ Update failed: ${err?.message || "error"}`); }
                    break;
                }
                case "sticker": {
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (!media || !["image", "video"].includes(media.mediaType)) return reply(`Reply to an image or short video with ${dp()}sticker`);
                    const webp = await ffmpegConvert(media.buffer, "webp", ["-t", "6", "-vf", `scale=512:512:force_original_aspect_ratio=decrease,${media.mediaType === "video" ? "fps=12," : ""}format=rgba,pad=512:512:-1:-1:color=#00000000`, "-loop", "0", "-an", "-c:v", "libwebp", "-q:v", "60"]);
                    if (!webp) return reply("❌ Sticker conversion failed.");
                    await sock.sendMessage(remoteJid, { sticker: webp }, { quoted: msg });
                    break;
                }
                case "toimg": {
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (media?.mediaType !== "sticker") return reply(`Reply to a sticker with ${dp()}toimg`);
                    const png = await ffmpegConvert(media.buffer, "png", ["-frames:v", "1"]);
                    if (!png) return reply("❌ Could not convert (animated stickers are not supported).");
                    await sock.sendMessage(remoteJid, { image: png }, { quoted: msg });
                    break;
                }
                case "weather": {
                    if (!query) return reply(`Usage: ${dp()}weather <city>`);
                    try {
                        const data = await getJson(`https://wttr.in/${encodeURIComponent(query)}?format=j1`);
                        const now = data.current_condition[0];
                        await reply(`🌦️ *Weather: ${query}*\n🌡️ ${now.temp_C}°C (feels ${now.FeelsLikeC}°C)\n☁️ ${now.weatherDesc?.[0]?.value}\n💧 Humidity ${now.humidity}%\n💨 Wind ${now.windspeedKmph} km/h`);
                    } catch { await reply("❌ Weather not found. Try again."); }
                    break;
                }
                case "wiki": {
                    if (!query) return reply(`Usage: ${dp()}wiki <topic>`);
                    try {
                        const data = await getJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replace(/ /g, "_"))}`);
                        await reply(`📚 *${data.title}*\n\n${data.extract}\n\n${data.content_urls?.mobile?.page || ""}`);
                    } catch { await reply("❌ Nothing found on Wikipedia."); }
                    break;
                }
                case "define": {
                    if (!query) return reply(`Usage: ${dp()}define <english word>`);
                    try {
                        const [entry] = await getJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query)}`);
                        const meanings = entry.meanings.slice(0, 3).map((m) => `• _${m.partOfSpeech}_: ${m.definitions[0].definition}`);
                        await reply(`📖 *${entry.word}* ${entry.phonetic || ""}\n\n${meanings.join("\n")}`);
                    } catch { await reply("❌ Word not found."); }
                    break;
                }
                case "remind": {
                    const minutes = Number(args[0]);
                    const text = args.slice(1).join(" ").trim();
                    if (!(minutes > 0 && minutes <= 1440) || !text) return reply(`Usage: ${dp()}remind <minutes 1-1440> <text>`);
                    setTimeout(() => { sock.sendMessage(remoteJid, { text: `⏰ *Reminder:* ${text}` }, { quoted: msg }).catch(() => {}); }, minutes * 60000);
                    await reply(`✅ I will remind you in ${minutes} minute(s). A bot restart cancels reminders.`);
                    break;
                }
                case "poll": {
                    const [name, ...values] = query.split("|").map((v) => v.trim()).filter(Boolean);
                    if (values.length < 2) return reply(`Usage: ${dp()}poll Question | Option 1 | Option 2`);
                    await sock.sendMessage(remoteJid, { poll: { name, values: [...new Set(values)].slice(0, 12), selectableCount: 1 } });
                    break;
                }
                case "groupinfo": {
                    if (!remoteJid.endsWith("@g.us")) return reply("❌ Use this inside a group.");
                    try {
                        const meta = await sock.groupMetadata(remoteJid);
                        const admins = meta.participants.filter((p) => p.admin).length;
                        await reply(`👥 *${meta.subject}*\n• Members: ${meta.participants.length}\n• Admins: ${admins}\n• Created: ${meta.creation ? new Date(meta.creation * 1000).toLocaleDateString("en-IN") : "-"}\n\n${meta.desc || ""}`.trim());
                    } catch (err) { await reply(`❌ Could not read group info: ${err?.message || "error"}`); }
                    break;
                }
                case "afk": {
                    if (!(msg.key.fromMe || isOwner && !isExtra)) return reply("❌ Owner only command.");
                    if (!query) return reply(`Usage: ${dp()}afk <reason> | ${dp()}afk off`);
                    settings.afk = query.toLowerCase() === "off" ? "" : query;
                    saveSettings(settings);
                    afkReplied.clear();
                    await reply(settings.afk ? `💤 AFK is *ON*: ${settings.afk}` : "✅ AFK is *OFF*");
                    break;
                }
                case "repo": {
                    await reply(`💻 *${CONFIG.BOT_NAME} REPO*\nhttps://github.com/${CONFIG.GITHUB_REPO}\n\n⭐ Star and 🍴 Fork it`);
                    break;
                }
                case "listcmd": { await reply(buildListCmd()); break; }
                case "list2": { await reply(buildListCmd2()); break; }
                case "clear": {
                    if (isExtra || !isOwner) return reply("❌ Owner only command.");
                    if (query) break;
                    // bot la mahit aslelya saglya chats delete (parat yet nahit)
                    let result = await clearAllChats(sock);
                    let note = "";
                    if (/not synchronized/i.test(result.error)) {
                        await reply("⏳ Syncing chat data. Keep WhatsApp open on your phone...");
                        const sync = await syncChatState(sock).catch((e) => ({ ok: false, reason: e?.message || String(e) }));
                        if (sync.ok) {
                            const again = await clearAllChats(sock);
                            result = { done: result.done + again.done, failed: again.failed, error: again.error };
                        } else note = `\nReason: ${sync.reason}`;
                    }
                    await sock.sendMessage(normalizeJid(sock.user?.id || ""), { text: `🧹 ${result.done} chats deleted.${result.failed ? `\n❌ ${result.failed} failed: ${result.error}` : ""}${note}` }).catch(() => {});
                    break;
                }
                case "dl": {
                    if (isExtra || !isOwner) return reply("❌ Owner only command.");
                    if (query) break;
                    if (remoteJid.endsWith("@g.us")) return reply("dl works only in private chats.");
                    // 1) apale msg doghankadun delete (delete for everyone)
                    const keys = [...(ownKeys.get(remoteJid)?.values() || [])];
                    if (msg.key.fromMe && !keys.some((k) => k.id === msg.key.id)) keys.push(msg.key);
                    for (const key of keys) {
                        await sock.sendMessage(remoteJid, { delete: key }).catch((e) => console.log("[DL]", e?.message || e));
                        await new Promise((r) => setTimeout(r, 300));
                    }
                    ownKeys.delete(remoteJid);
                    saveOwnKeys();
                    // 2) purna chat fakt apalya phone varun delete
                    const deleteChat = () => sock.chatModify({ delete: true, lastMessages: [{ key: msg.key, messageTimestamp: msg.messageTimestamp }] }, remoteJid);
                    try {
                        try {
                            await deleteChat();
                        } catch (e) {
                            if (!/not synchronized/i.test(e?.message || "")) throw e;
                            const sync = await syncChatState(sock);
                            if (!sync.ok) throw new Error(sync.reason);
                            await deleteChat();
                        }
                        lastMessages.delete(remoteJid);
                    } catch (e) {
                        console.log("[DL]", e?.message || e);
                        await sock.sendMessage(normalizeJid(sock.user?.id || ""), { text: `dl: could not delete the chat: ${e?.message || e}` }).catch(() => {});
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
                case "changecaption": {
                    if (!query) return reply(`Usage: ${dp()}changecaption <caption>\nTo clear: ${dp()}changecaption clear`);
                    settings.statusCaption = /^clear$/i.test(query) ? "" : query;
                    saveSettings(settings);
                                    await reply(settings.statusCaption ? "✅ Status sender caption saved." : "✅ Status sender caption cleared.");
                    break;
                }
                case "setprefix": {
                    const nextPrefix = (args[0] || "").trim();
                    if (/^false$/i.test(nextPrefix)) {
                        settings.noprefix = true;
                        saveSettings(settings);
                        await reply(`${storageStatus()}\n✅ No-prefix mode is ON. Saved prefix \`${CONFIG.PREFIX}\` is unchanged. Use \`setprefix <symbol>\` to change it.`);
                        break;
                    }
                    if (!/^[^\p{L}\p{N}\s]{1,5}$/u.test(nextPrefix)) return reply("Usage: setprefix <symbol> | setprefix false\nExample: setprefix . , * & ^ ; ? @ ! × + / _ > [ ]");
                    CONFIG.PREFIX = nextPrefix; settings.prefix = nextPrefix; settings.noprefix = false; saveSettings(settings);
                    await reply(`${storageStatus()}\n✅ Prefix set: \`${nextPrefix}\`\nNow type: \`${nextPrefix}menu\`\nTo use commands without prefix: setprefix false`);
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
                    if (directUrl) { settings.menuImage = directUrl; settings.tableImage = directUrl; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Menu image updated:\n${directUrl}`); break; }
                    const media = await downloadQuotedOrCurrentBuffer(msg);
                    if (!media?.buffer) return reply(`Usage: setimg <image_url> (or reply to an image)`);
                    const res = await fetch("https://sam-cdn.zone.id/upload", { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: media.buffer });
                    const data = await res.json().catch(() => ({}));
                    const uploadUrl = typeof data.upload === "string" ? data.upload : data.upload?.url;
                    if (!res.ok || !data?.success || !uploadUrl) return reply("❌ setimg failed.");
                    settings.menuImage = uploadUrl; settings.tableImage = uploadUrl; saveSettings(settings); syncConfigFromSettings();
                    await reply(`✅ Menu image uploaded & updated:\n${uploadUrl}`);
                    break;
                }
                case "setup": { await runSetup(sock, remoteJid, msg, query); break; }
                case "botname": { if (!query) return reply(`Usage: botname <name>`); settings.botName = query; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Bot name updated to *${CONFIG.BOT_NAME}*`); break; }
                case "ownername": { if (!query) return reply(`Usage: ownername <name>`); settings.ownerName = query; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Owner name updated to *${CONFIG.OWNER_NAME}*`); break; }
                case "setowner":
                case "setownernumber": { const ctx = msg.message?.extendedTextMessage?.contextInfo; let digits = query.replace(/\D/g, "") || String(ctx?.mentionedJid?.[0] || ctx?.participant || "").split(/[:@]/)[0]; if (digits.length === 10) digits = `91${digits}`; if (digits.length < 7) return reply(`Usage: ${cmd} 919356730236 (or reply to the person's message)`); settings.ownerNumber = digits; saveSettings(settings); syncConfigFromSettings(); await reply(`✅ Owner number updated to *${CONFIG.OWNER_NUMBER}*`); break; }
                case "tourl":
                case "upload":
                case "geturl":
                case "uguu": {
                    try {
                        const media = await downloadQuotedOrCurrentBuffer(msg);
                        if (!media?.buffer) { await reply(`❌ Reply to an image, video, or audio with tourl`); break; }
                        const uploaded = await uploadToUrl(media);
                        await reply(`✅ *URL:* ${uploaded.url}${uploaded.note ? `\n⚠️ ${uploaded.note}` : ""}`);
                    } catch (err) { await reply(`❌ Upload failed: ${err?.message || "error"}`); }
                    break;
                }
                case "menu": { await sendThemedMenu(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menutheme": {
                    const rawTheme = (args[0] || "").toLowerCase();
                    const requestedTheme = (rawTheme === "new" || rawTheme === "nova") ? "canvas" : rawTheme;
                    const theme = requestedTheme === "simple" && ["1", "2"].includes(args[1])
                        ? `simple${args[1]}`
                        : requestedTheme.replace(/menu$/, "");
                    if (!MENU_THEMES[theme]) return reply(`🎨 Current: *${currentMenuTheme()}*\n\n${Object.entries(MENU_THEMES).map(([k, v]) => `${dp()}menutheme ${k} - ${v}`).join("\n")}`);
                    settings.menuTheme = theme; settings.menutable = false; saveSettings(settings);
                    await reply(`✅ Menu theme: *${MENU_THEMES[theme]}*. Send ${dp()}menu`);
                    break;
                }
                case "menu2": { await sendMenu2Dash(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menu3": { await sendMenu3(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menulist": { await sendMenu2List(sock, remoteJid, msg.pushName || senderJid.split("@")[0]); break; }
                case "menuimg": {
                    let mode = (args[0] || "").toLowerCase();
                    if (mode === "defalut") mode = "default";
                    if (!["default", "multi"].includes(mode)) return reply(`Usage: ${dp()}menuimg default | multi`);
                    settings.menuImageMode = mode; saveSettings(settings);
                    await reply(mode === "default" ? "✅ *One image* on all cards (change it with setimg)" : "✅ A *different image* on every card");
                    break;
                }
                case "menutable": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (["on", "off"].includes(stateArg)) {
                        settings.menutable = false; settings.menuTheme = stateArg === "on" ? "canvas" : "card"; saveSettings(settings);
                        await reply(`✅ Menu theme set to *${stateArg === "on" ? MENU_THEMES.canvas : MENU_THEMES.card}* — send *${dp()}menu*`);
                        break;
                    }
                    await sendThemedMenu(sock, remoteJid, msg.pushName || senderJid.split("@")[0]);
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
                case "status": { await reply("📸 Reply to a status with *send*, *sent* or *give*."); break; }
                case "delete": {
                    if (isExtra) return reply("❌ Owner only command.");
                    const usage = `Usage: ${dp()}delete p | g | <number/group jid> | off\nScope (optional): pm | gm | no-pm | no-gm\nNow: ${settings.antiDelete}`;
                    let dest = (args[0] || "").toLowerCase();
                    const scope = (args[1] || "").toLowerCase();
                    if (dest === "false") dest = "off";
                    if (scope && !["pm", "gm", "no-pm", "no-gm"].includes(scope)) return reply(usage);
                    if (!["p", "g", "off"].includes(dest)) {
                        if (/^[\d-]+@g\.us$/.test(dest)) {
                            try { await sock.groupMetadata(dest); } catch { return reply("❌ Invalid JID"); }
                        } else if (/^\+?\d{8,15}(@s\.whatsapp\.net)?$/.test(dest)) {
                            const found = await sock.onWhatsApp(dest.replace(/\D/g, "")).catch(() => []);
                            if (!found?.[0]?.exists) return reply("❌ Invalid JID");
                            dest = found[0].jid;
                        } else return reply(usage);
                    }
                    settings.antiDelete = dest === "off" ? "off" : `${dest} ${scope}`.trim();
                    saveSettings(settings);
                    const where = dest === "p" ? "your own chat" : dest === "g" ? "the same chat" : dest;
                    await reply(dest === "off" ? "✅ Antidelete is OFF" : `✅ Deleted messages will be sent to ${where}${scope ? ` (${scope})` : ""}`);
                    break;
                }
                case "mp3":
                case "tomp3": {
                    const media = await downloadQuotedOrCurrentBuffer(msg).catch(() => null);
                    if (!media?.buffer || !/^(audio|video)\//.test(media.mimetype)) return reply("Reply to an audio or video message to convert to MP3!");
                    const react = async (text) => { if (settings.commandReact) await sock.sendMessage(remoteJid, { react: { text, key: msg.key } }).catch(() => {}); };
                    await react("⏳");
                    // optional: mp3 title | artist
                    const [title, artist] = query.split("|").map((x) => x.trim());
                    const tags = [...(title ? ["-metadata", `title=${title}`] : []), ...(artist ? ["-metadata", `artist=${artist}`] : [])];
                    const mp3 = await ffmpegConvert(media.buffer, "mp3", ["-vn", "-c:a", "libmp3lame", "-b:a", "128k", ...tags]);
                    if (!mp3) { await react("❌"); return reply("Failed to convert audio. Check that the file has audio."); }
                    await sock.sendMessage(remoteJid, { audio: mp3, mimetype: "audio/mpeg" }, { quoted: msg });
                    await react("✅");
                    break;
                }
                case "block":
                case "unblock": {
                    try {
                        const ctx = msg.message?.extendedTextMessage?.contextInfo;
                        // reply / mention kelela user, nahitar private chat
                        const target = ctx?.participant || ctx?.mentionedJid?.[0] || (remoteJid.endsWith("@g.us") ? "" : remoteJid);
                        if (!target) return reply(`In a group, reply to the user's message with ${dp()}${cmd}.`);
                        const ownIds = [sock.user?.id, sock.user?.lid].map((x) => String(x || "").split(/[:@]/)[0]);
                        if (ownIds.includes(target.split(/[:@]/)[0])) return reply(`You cannot ${cmd} yourself.`);
                        await sock.updateBlockStatus(target, cmd);
                        await reply(cmd === "block" ? "blocked" : "unblocked");
                    } catch (e) {
                        console.log("[BLOCK]", e?.message || e);
                        await reply(`Failed to ${cmd}: ` + (e?.message || e));
                    }
                    break;
                }
                case "settings": { await sendSettings(sock, remoteJid, msg); break; }
                case "allcmd": { await reply(buildMenu()); break; }
                case "ping": {
                    const t0 = Date.now();
                    if (settings.commandReact) await sock.sendMessage(remoteJid, { react: { text: "🏓", key: msg.key } }).catch(() => {});
                    await sendPing(sock, remoteJid, Date.now() - t0, true);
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
                    if (isExtra) settings.sessionModes = { ...settings.sessionModes, [sessionUser(sock)]: nextMode };
                    else settings.mode = nextMode;
                    saveSettings(settings);
                    await reply(`✅ Mode set to *${nextMode.toUpperCase()}*`);
                    break;
                }
                case "autostatusview":
                case "alwaysonline":
                case "autoreact":
                case "autodl":
                case "autoping":
                case "autoread":
                case "autoupdate": {
                    const stateArg = (args[0] || "").toLowerCase();
                    if (!["on", "off"].includes(stateArg)) return reply(`Usage: ${cmd} on | off`);
                    settings[cmd] = stateArg === "on"; saveSettings(settings);
                    if (cmd === "alwaysonline") await syncAllAlwaysOnlinePresence();
                    await reply(`✅ *${cmd}* is now *${stateArg.toUpperCase()}*`);
                    break;
                }
                case "yts2": { if (!query) return reply(`Usage: yts2 <query>`); await reply(`🔎 Searching *${query}*...`); await handleYts2Search(sock, remoteJid, msg, query); break; }
                case "play":
                case "ytplay": { if (!query) return reply(`Usage: ${dp()}play <youtube link or search query>`); await handlePlayCommand(sock, remoteJid, msg, query); break; }
                case "song": { if (!query) return reply(`Usage: ${cmd} <song name>`); reply(`🎶 Searching *${query}*...`).catch(() => {}); await handleNexusMedia(sock, remoteJid, msg, "song", query); break; }
                case "music": { if (!query) return reply(`Usage: music <song name>`); reply(`🎼 Fetching music for *${query}*...`).catch(() => {}); await handleNexusMedia(sock, remoteJid, msg, "music", query); break; }
                case "video": { if (!query) return reply(`Usage: video <query>`); await reply(`🎬 Fetching video for *${query}*...`); await handleNexusMedia(sock, remoteJid, msg, "video", query); break; }
                case "ytmp3": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: ytmp3 <youtube_url>`);
                    reply(`🎙️ Downloading MP3...`).catch(() => {});
                    const audio = await tryFallbackAudioByWatchUrl(url);
                    if (!audio?.buffer) return reply(`❌ MP3 download failed.${lastSayanError ? `\n${lastSayanError}` : ""}`);
                    await sock.sendMessage(remoteJid, { audio: audio.buffer, mimetype: audio.mimetype, ptt: false }, { quoted: msg });
                    break;
                }
                case "ytmp4":
                case "ymp4": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: ${cmd} <url>`);
                    await reply(`📥 Downloading ${cmd.toUpperCase()}...`);
                    const media = await fetchMediaFromUrl(url, "video");
                    if (!media?.buffer) return reply(`❌ MP4 download failed. Try another public link.${lastSayanError ? `\n${lastSayanError}` : ""}`);
                    await sendVideoSafe(sock, remoteJid, media.buffer, {}, { quoted: msg });
                    break;
                }
                case "fb": {
                    const url = extractFirstUrl(query);
                    if (!url) return reply(`Usage: fb <url>`);
                    await reply(`📥 Downloading FB...`);
                    const fbMedia = await fetchMediaFromUrl(url, "video");
                    if (fbMedia?.buffer) {
                        await sendVideoSafe(sock, remoteJid, fbMedia.buffer, { caption: `📘 *${CONFIG.BOT_NAME}* FB` }, { quoted: msg });
                    } else {
                        await runSocialDownload(sock, remoteJid, msg, url, true);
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
                    if (!buf) return reply("❌ Could not generate TTS audio.");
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
                cardImages(sock, 10).catch(() => {});
                await leaveOldSettingsGroup(sock);
                printLedBanner(Math.floor(Date.now() / 1000) % 8, "ONLINE");
                await syncAlwaysOnlinePresence(sock);
                const ownerJid = normalizeJid(sock.user?.id || "");
                // sent once for every new deploy (and after "update now")
                const commit = String(process.env.RENDER_GIT_COMMIT || "");
                const asked = Date.now() - (settings.pendingUpdate || 0) < 30 * 60000;
                const updateCompleted = Boolean(asked || (commit && settings.lastCommit !== commit));
                if (updateCompleted) {
                    settings.pendingUpdate = 0;
                    if (commit) settings.lastCommit = commit;
                    saveSettings(settings);
                    await sock.sendMessage(ownerJid, { text: `✅ ${CONFIG.BOT_NAME} updated and online.\n🔖 ${BOT_RELEASE}` }).catch(() => {});
                } else if (claimStartupMessageSlot(ownerJid)) {
                    await sock.sendMessage(ownerJid, { text: `🚀 ${CONFIG.BOT_NAME} is online.\nPrefix: ${CONFIG.PREFIX} | Mode: ${String(settings.mode).toUpperCase()}` }).catch(() => {});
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
                const sent = Array.isArray(settings.updateNotified) ? settings.updateNotified : [];
                if (sent.includes(info.key)) return true;
                if (info.deployed && Date.now() - info.date > 30 * 60 * 1000) return true;
                await sendUpdateCards(activeSock, normalizeJid(activeSock.user.id), info, info.deployed ? "updated" : "new");
                settings.updateNotified = [...sent, info.key].slice(-20);
                saveSettings(settings);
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
    setTimeout(() => process.exit(0), 500);
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

startHealthServer();
printLedBanner(0, "BOOTING");
getYtdlp(); // prepared in the background, so the first song is quick
startBot();

// ===================== RAHUL AI CARD IMAGES (do not edit) =====================
function embeddedImage(n) {
    return [
        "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hACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhAf/Z",
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAABAAEFAQEAAAAAAAAAAAAAAAQBAgMFBgcI/8QAUhAAAQMCAgMKCQoEBAMIAwEAAQACAwQRBRIGITEHExRBUWFxkZLRFSIyUlNUgaHBFiMzQmKToqOx4UNEVXIkZJTwNYKyFyU0RWNzwuKD8fJ0/8QAGgEBAAMBAQEAAAAAAAAAAAAAAAECAwQFBv/EADYRAAICAQMCAwYGAgEFAQEAAAABAhEDBBIhMVETIkEFUmGhseEUIzJxgZFC8MEzYnLR8SQl/9oADAMBAAIRAxEAPwDyRERdJuEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAERFACIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiWQBEslkJCJZLIQEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBEVQEBRLK8NVwYosmjGAqhqzCNXiJRZaiPlVcilCJXCFRuJ2kTImRTBDzKu88yjcTtIWRMqm7zzK0wpuG0hZUyqWYuZWGIqdxXaRrKllnMasLFayKMVkV5arSFJBREsiEBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBVAVQFe1qiyUi0NV7WLIyNSGQ8yq5F1GzA2NZWw8ylxwX4lJjp+ZZSyGscZBZBzLM2n5lvqLAq2qsYqd2U/Xf4o6yt5TaIO21FS1vNG2/vK5Z6mEerN44Gzi203Msgpl6NBo1hsXlROlP23n4WU6LDKKHXHSQtNrXyArmlrY+hstP3PLRS32C6u4KeQr1hkEcYO9xtbfblaAr8g5As/xr7E+Au55Eaa20W6VaabkXrj4WPFnsa4cjmgrBLhtHKRvlLC62y8YVlre6HgLueTOpuZYnU/MvUJtG8NlGqF0ZttY8/G61VTohe5pqkdEjfiFtHWQfUo9O/Q8+dBzLC6G3EurrcArqW5kp3OaPrM8Ye5aiSm26l1QzKXRmEsTRpXRrE5i20kFuJRXw8y3U7MHAgFqtIUp8fMsLmrRMzaMSK4hW2VioREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQFEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBEVQgCuARoWZjFVslIo1izxxXV8UV+JTYYL21LKU6NowsxRQ34lNhpi4gAEk7AAtphGC1GIP8Amm2jBs6R3kjvPMu4wvBaXDwHRtzzekeNfs5FwZtVGHHqdePC31OXwzRepqLPqP8ADx/aF3H2cXtXU0GCUNFYxwh7/Pk8Y/sto1ivDV5uTPOfVnUoxj0MYargxZA1VDVgHIsDVXKr8qrZQRuMeVVyq+yrZCLMWVMqyWSyCzEWq0tWeytLVJKkYCxa+vwejrgTPCM5+uzxXdfGtsWq0tUqTi7Ra76nB4norPDd9Id/Z5uxw9nGuYnpXMcWuaWuG0EWIXsBYtbiWEUuIN+eZaTikbqcO9duLVtcSM5YlLoeRywcyiyRW4l1+MYFUUBLnjPDfVK0avbyLQzQWvqXqY8qkrRxTxtGmcyyxkKfLFZRnssulSs53EjFUWRwVhCuUKIiKSAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiKqAK4BAFlY1Q2SkVYxS4YrqkMd1sKeFYTnRvCNiCDmXWYBo4aljairBZAfJZsL+4KVo3o+AGVdazVtjjcPee5dc1q8nUan/ABid+PElyzHDCyKNscTAxjRYNaLALOGqoasgC85uzVstDVcArrKtlBRspZLKqIQEREAREQBLIiAWSyIgKWVpCvRBZiLVYWrOQrSFJZMiyRtewte0OadRBFwVx+PaNiNj6ihBLBrdFtI5xyjmXblqxuatMeWWN2izSkqZ43PBbiUCaLmXpWkeACcOq6Nnzu2SMfW5xz/quFqIdupe1gzrIrRxZcW00j2WWFwWwmjtxKI9q7YuzkkqI6oryFatDMoiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAqgKiyNChguY1Soma1jiZrU+njuVlOVGsImWnhvZdnotgglLK2paDED82wi+Y8p5gtZo7hBxCqAcCII9ch5eYc5XosUbWMa1oAa0WAHEF5Oqz15Uejhx0rZc1qytCNCvAXmGzYAVwCBVUGdhERQAiIgCIiAIiIAiIgCIiAIiIAqWVUUgsIVjgspVpCFkyO5q5LSnBMwfXUzQLC8rAPxD4rsnBYntuFrjyPHK0XaUlTPGqiHatdKyy7bSbB+A1G+RN/wAPKfF+yeTuXK1ES93DlUlaPPywpmoe2yxkKXKyxUZwXWmcjVGNFUqiuVCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIQEREAREQBERAEREAREQBERAEREAREQBERAXNCysCxtClRNuqNl4ozwMW2oqd0srI425nvIDRykqHTR3su40Nw+731sjdTfEjvy8ZXDqMuyLZ24YWzo8JoGUFDHA0DMBd7vOdxrYtCtYFmaF4Um27Z3PjgqArgEAVVUzYREUEBERAFVEUkBFWyWShZRFdZUslCyiKtlRAUVURAEVUslCyiKtkSgWqhVyoUJLCFjcFmKscELJmuxCjjraSSCUeK8ajyHiK8wxGkfTVEkMrbPYbOXrbguT0xw/PCytjbrZ4kluTiPwXZpcuyW19GMkd0bPN549qhPatxUx7VrZm617sJHmTRDcFasjgsZWyMGERFJAREQBERAEREAREQBERAEREAREQBERAEREARURAVRURAVRURAVRURAVRURAVRURAVRURAVRURAVRURAVVQrVe3aoCMjBrU2Btyo0Tda2FM3Ysps2gjYUMDpZWRsF3vIa0cpK9Uw+mbSUcVOy1o2gG3GeM9a4vQ6j37Et+cLtgbm2cZ1D4rvmBeHrMly2nqYY1Gy9oWUBWtCvC4SWVCIigqEREAVVRVQgK4BUCyNCukQ2UDVcGLI1l9gU5uHTW+r1rohhlPojGeWMerNdkVC1bPwdNyt61Y/D5g0nxdQ5Vd6afYos8O5rCFbZZnNWMhcso0dCdlqqAllc0KEiWygarsqzQwulkaxtrnlUvwZPys61vDDOStIxlljF02a0tVpC2T8Oma0uJZYC+1QXBVnilD9SomGSMujMSorirVgzZFCrSrlQoSjE4KLVQsngkhkF2PaWkKY4LC8KU6NYs8mxOlfTVMsMg8eNxaVpJ27V3umlHkqo6lo1Styu/uH7fouJqW7V72nyb4pnBmhTNXIFhKkyjWo7gu9HEy1EKorFSqKiICqKiICqKiICqKiICqKiICqKiICqKiICqKiICqKiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiICo2q9m1WBZGBQyUSYRrC2lK25C10A1hbalbybVzZGdONHoOiFMIsJ30izpnk35hqHxXRsChYbAKegp4R9SMD221qc1fO5JbpNnqdFRkCuCoFcszNhERQQEREBVVVFcFKIKtCzMarGBSI26wFvCNmUnRLw+DPLmI8Vuv2ra2WKmiEUIbx7Ssq9vDDZCjysk98rKqhFxZWsdmBI5Vctepmc/MzK9zeQ2Udw1rYVzctQ/n1qC8Lw80ak0etjlaTMdtavYFasrAsoo0bJuGsvU35GlbdQMMbqe7oC2C9rTRrGjy87uZHrjlpJOcWWheFusSNqcDlK0z1x6x3M6dMqiYHKxXuVi8xncgqFEUFiwrE8LMVjcheJodKKYT4LKbXdEQ8fH3FeaVTdq9fqYhNDJE7yXtLT7RZeTVsZY9zXXu0kG4Xp6KXDRlnXqaSYbVFcp041qE9ezE8yRiKoqlUWhmEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAVCzMWFqzR7VVkom041hb3CIt+raeOxOeRo1bdq0dPtC6bRhpfjdGG8T83sAJXHndRbOzCuUemM2rM1YGLM1fPHpSMoVVYCrrqDIqipdLqAVVVaiAuCvarBrWVgWkUUZlYFscPhzSZzsb+qhRtuQBtW9p4hFCG8fH0r0dLj3SvscOonSoyKyV2VhPHxK9Ral95Mo4l6M5bUcUVbMtOfEPSsqj0p1uCkJB3FCS5NdiTbSNdyhax4W4xJt4Wu5CtQ8a15uqjU2d2ndxMaysWPjWVi5Yrk6JdDb4e21PflKlLFTNy0zBzLKvcxqoJHkzdybNfibtbG811qnnWVPxF16gjkAC10hXlal3NnoYFUUYnKwqrirCVwM7EiqKl0UFgVjcryVjchZGJ68x0ii3rF6tgBA3wkX59fxXpz151pe0txuYn6zWuHRa3wXbo356K5v0HJVA1lQZFPqNpUGTavdgeXMwFUVxVq1MQiIpAREQBERAEREAREQBERAEREAREQBERAERFBAREQBERAEREAREQBERAEREAREQBERAVCzM2rCFlZtUMsidBtC6TRqoipcWgmndljbmubX4iFzUB1rpdF2xSY1TMma1zHEjK8XB8U2XFqK2Ozsw/qR3keOYc7ZUX/AOR3cpLcXoTsn/Ce5UZQ0Y2UkH3YWZtHS+rRdgLwns+J6TT9SgxSj9N+Eq7wnR+m/CVeKWm9Xi7AVeC0/oI+yFXykVEx+E6P034SnhOk9L+ErJwan9BH2QnBqf0EfZCeUVEs8J0npfwlVGJUnpfwlX8Fp/QR9kK5tLT+gj7IUraQ9pRmIUpOqX8JUqKspzsk9xVkdLB6GPshS4aaK4AhZf8AtC3hFMwm4o2GFBk7zI03azm41t1ipYGwQNja0DjNuVZl7WKGyNHj5J75WWSyNijc9xsAtWaiMkku1nmU2r8azMtxtOpRd6Ho/cs8jt0XxpJWzLRSsdMWg3JCnKDTsDJmkMtxXspy0xfpKZP1GCutwSQnY0XXOyVcA2v9xXUSND2OaRcEWXOyU8VyDEzsrm1UVaZ0aZrlMiCsp7/Se4rPDVQOcGh+sm2wqgp4b/RM7IUqjp4jUx2jZ5V9i5IRTdHXNpKzfNFgByBFVWvOVjncguvX6HkHOVldBv8AITJ9Y8RWvkxClG2X8JU2WKI3JjYb/ZUSSngP8GPsheJlabs9rFFJURXYlSel/CVacTo/S/hKymmp/QR9kK001P6CPshcz2nSlEx+E6P034SnhOj9N+ErJwan9BH2QnBaf0EfZCjyk1ExHFKP034SsTsWoRtn/Ce5STS03oIuwFY6kpTtpouwFPlFIgyY3hzdtT+B3cuJ0qq4KzEzNTvzs3trb2I1i/Ku9fQ0Z20kJ/8AxhcFpeyGLGHRwMYxojbdrAAAV2aXb4nBnmvYcrUbVCk2qZOdqhP2r24dDypmIq1VKotTIIiIQEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQFQsrNqwhZGFQyyJsJ1rd4PUikr6eoc0vETw4tB2rQxHWFtKKUxSxyA2LHBwPJY3XNlVpo6cTpnfxaUxO/k5R/zhS2aRxu/lZO0FtI3B7Q5o1OFxccqzN6F4EpQ935nrU/VmrGPxn+Xf2grvDrPV39oLahV9ircexHBqfDsfq7+0FXw7H6u/tBbbVyJq5EuPYcGqGOMP8ALv7QWZmMsP8AAf2gtiBzLKwcytHb2KSaIkOKNdb5l3WF0GCO4S90u9lrWbCTtKiQtuQALk7F0VPEIYWsHFt6V6OmgpO66HnanJSpepkVVRYZqpkT8pBJ5l6Dkoq2eek3wjMiieEI/Nd7lTwhH5jvcqeLDuX8KfYmKqiCujP1XKSxwewOGwhWjOMujKuLj1Krm6+qEFXLGYybO5V0i1eIttUX5Qsc6W22a4HUjR+EG3+id1rZ4NUCersGEZWk3JVlgtjhjfLd0Bc2FJzXB1ZpVBmwUTE5hT0EshF7C1ulS1BxR1qcN5XLuyOoNnDjVzSOVmxVjf4TutQpMaYP4D+0Fu5Coz14k5R7HtwSNM7HI/V39oK3w7H6u/tBbc9Cpq5FjcexsqNR4dj9Xf2gnh1nq7+0Ft/YqexRcexPBpzj8Y/l39oLE/SKNv8AKydoLeGysdZSpQ7Cjm5dKYm3/wAJL2wuNx2sbXYjNUtYWB9vFJuRYAfBepOsvJsXn3/EKmW5OeRxBItqvqXfo9rk2lRhqLUeWaicqG/apMx1lRXlexE8uTMZVFUqi0MgiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiICiIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgKhXtViuCMlEmIrYQOWsjOtTYXLGaNoM7nDcZxg0kTYKUSRMaGNeIXOvbVtutlHiuNHyqIj/wDA7vULQWszQ1FITraRI3oOo/Bdg0868LPKMJtbUevjTlFOzSNxLFztpPyXLIMRxX1X8ly3YKuWG9di1Gj8IYr6r+S5VGIYr6r+UVu761UFRvXYGnbX4p6r+UVKircRO2n/ACitiCs0V3ODW6yTYLSMlfQzkTNHBU1Er5aiMMZHqb4pFyujWGliEEDYwRqGs8pWa45V7eKOyNHh5Z75tlk8gihfI69mi+pcnPiFY57nbydZv5BW8xapAywtOva74LUPkXLqMyT2nVpsXG5kB2IV3FAfuyqDEK70B+7Kll/OqB/OuPxl2O3YWR11ZxwnsFdNhMz5qBjpG5XAkEWstCyRbrB5M0UjSdhBXXp8qc6OTUw8lmxWox580ccT4WZtZB1XW3uOVRMTF6Nxv5JBXZl/QzixOpo5nhdZ6H8BXQ4IZH0OeZuVznHVa2parOt9RgNo4gfNuuXTtSkdWp4ikSFz+klVPFJCyCMu8Uk+KSt/ccq0OLSXrXAfVAC21E9uMx00byHNTV2I8VP+WVDfiGKA6qb8orfvcsJK8eWRdj2Yo0JxDFfVfynKnhDFfVfyXLekql1nvXY0NF4RxX1X8lyeEMV9V/Jct6l03rsDn3Yli/qn5LlHkxTGhsovyHLpiVjcVZZI+6Tts46sxvGooHukowyO3jOdA4AX1bbriZ3LvtN6wRYbHTA+NM+56G/vZeeTuXq6RJx3JUcOpdOrIkp1qM5ZpDrWBy9JHnyLSqKpVFYoEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAFcFaqhAZmFSona1CaVIjcqSRpFm6w+qmp5Q+nldE8jLma62o8662Kl0k+tJP8AfjvXCwuXpujOKR1mERiWRrZofm3guAvbYepeZq7gtyVno6dqXDZGZTY/xvm++HeszafHeN833w71vWzxelZ2wsgmi9IztBea8suyOval6mhFPjfny/ejvVwp8b8+X70d63wmj9IztBV32P0jO0FHiPsDRNgxofWl+9Hes7IsYG10v3o71txLH6RnaCqJo/SM7QUrK+xVo1zWYuNrpfvB3q/Li1vKk+8HetgJo/SM7QVd/j9IztBX8Z9imxGrczFvOk+8HesL48YOx0v3o71uTNH6RnaCtM0fpGdoKHlfYlRRojDjV/Kl+9HeghxrzpfvR3reb7H6RnaCpvsfpGdoKvivsWo1LIsY43S/ejvWdjMXH1pPvB3rYiaP0jO0FcJo/SM7QVllfYq4ogAYt50n3g71QtxbzpPvB3rY7/H6RnaCb/H6RnaCt4z7FdiNbkxbzpPvB3oG4t50n3g71st/j9IztBN/j9IztBPGfYnYjWluLedJ94O9Ynx4ufrS/eDvW236P0jO0FTfo/SM7QUPM+wUUaN8OMnY6X70d6xGDGvPl+9Het+ZY/SM7QVN9j9IztBUeV9jRI580+N+dL96O9U4PjfnS/ejvXQb7H6RnaCb7H6RnaCjxH2JOf4PjfnzfejvVrqfHOJ833w710Rlj9IztBWmaL0jO0E8R9hRzL6fH+J833w71FlpdJD5L5/vx3rrHTxelZ2wtZjuKRUOFyzMkY6UjLGA4Hxj3bVpDJJtJRRDjGrbPO8TqamWctq5nyyR3Zdz81tesArUTOUiZ/OoMrl7mONI8nJK2YnlYirnFWFdCOdhURFJAREQBERAEREAREQBERAEREAREQBERAEREAREQgIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCqqIgLgVlYVhCvaVDLInRPWwpSHyMa5zWgkDM7YOcrURuUuJ6wnE3hKjuItF60AHfaYjlDj3KUzRqsH8Sn6z3LDo5pJTx4e2nxGUsfFZrHZSczeLYOJbtukWFH+a/Ld3Lx8ks6k1XyPUh4TVpmvbo7V+kg6z3K8aPVfnwdZ7lsm49hh2VP4HdyvGOYaf5j8Du5Y78vb5F6j3NYNH6rz4Os9yqNH6vz4Os9y2nhvDvWPwO7k8N4d6x+B3cm/L2FI1fgCr8+DrPcngCr8+DrPctr4aw71j8Du5U8N4d6x+B3cm/L2FI1fgCr8+DrPcnyfqvSQdZ7ltPDWHesfgd3J4aw71j8Du5N+XsKRqvk/Vekg6z3J8n6r0kHWe5bXw1h3rH4HdyeGsO9Y/A7uTfl7fIcGr+T9X58HWe5PAFV58HWe5bTw1h3rH4HdyeG8O9Y/A7uTfl7fIUjV+AKvz4Os9yeAKrz4Os9y2nhvDvWPwO7k8N4d6x+B3cm/L2FI1ngCr8+DrPcqeAKvz4Os9y2nhvDvWPwO7k8N4d6x+B3cm/L2FI1fgCr8+DrPcnyfqvPg6z3LaeG8O9Y/A7uTw1h3rH4Hdyb8vb5Ckar5P1XpIOs9yp8n6rz4Os9y23hrDvWPwO7k8NYd6x+B3cm/L2+RPBqfk9V+fB1nuVDo9V+fB1nuW38N4d6x+B3crTjmHesfgd3Jvy9hwag6O1fpIOs9ywv0brD/Ep+s9y3Tsewwban8Du5Y3aQ4UNtV+B3crKebt8iKh6s0Emi1c7ZJTdZ7lytc0QVEkQex5Y4tL2bD0Fdnjuk9KMOfHh02eeTxb5SMg4zrHsXn0r136bxJczOTUOC4iYpXqK9yvkcsDivRijz5MoSrUKotDNhERCAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCuBVqqhJlaVIjeogKyMcqNF0zZxSLrMFwOLE6Fs8VflcDZ8ZjuWHrXExvW4wXFJcMrW1EXjDY9hNg4ci5M8JOPkfJ1YZxUvN0O0ZoqR/PflfusrdGP85+V+6iM0zgOyil+8CzN0vgP8nJ2wvMa1P8AtHoXh9CQNGv85+X+6qNGv85+X+6xt0rhP8pJ2wrxpTD6rJ2wqVnJuBd8mv8AOfl/unya/wA5+X+6p8qIfVZO2FX5Tw+qydsJ+ePIPk0fXPy/3T5NH1z8v91X5TReqydsJ8povVZO2E/P/wBonylPk0fXPy/3T5NH1z8v91X5TReqSdsJ8povVJO2E/P/ANoeUp8mj65+X+6fJo+ufl/uq/KaL1WTthPlNF6pJ2wn5/8AtDylPk0fXPy/3T5NH1z8v91X5TReqSdsJ8povVZO2E/P/wBoeUp8mj65+X+6fJo+ufl/uq/KaL1STthPlNF6rJ2wn5/+0PKU+TR9c/L/AHT5Nf5z8v8AdV+U0XqsnbCp8p4fVZO2E/P/ANoeQfJr/Ofl/uqfJr/Ofl/uq/KiH1WTthWnSmEfysnbCfnkXAHRr/Ofl/urHaM3/nPyv3Q6Vwj+Uk7YWN2l8A/k5O2FKWo/2heP1KP0WJ/nfyv3WtxXAIsPoZKmfENTdjd61uPEBrUx+mcA/kpfvAuVx7GJMVrN9cMkbRaOO98o7yujDDUOXm4X8GOSeFR45ZrpZFDkerpHqM9y9WMTzZSLXOWMlVJVq1SMmwqIikqEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAVCuaVZdVBQkzsdZSI5FCBWVr1RoumbSCVokaZASy/jAGxI6V22FYLhGJUonpaipsDZzHObmYeQ6l54ySy2GH4jUUNQ2ellMbx1EchHGuTNilJeV0zrw5YxfmVo9EbovQj+NUdodyvGjNF6Wo7Q7lzLNMcSP1ab7s96zN0uxE/Vp+we9ee8Oo7nasuF9EdGNGqL0s/aHcq/Jui9LP2h3LQN0sxA/Vg7B71kGlNefqwdg96p4WfuTvxm8+TdH6WftDuT5N0fpZ+0O5aUaUV/mwdg96r8qK/wA2DsHvUeHn7k78Zufk3R+ln7Q7k+TdH6WfrHctN8p6/wA2DsHvVflNX+bB2D3p4efuN0DcfJui9LP1juT5N0XpZ+sdy0/ymr/Ng7B71X5TV/mwdg96eHn7k7oG3+TdF6WftDuT5N0fpZ+0O5af5TV/mwdg96fKav8ANg7B708PP3I3QNx8m6P0s/aHcnybo/Sz9ody03ynr/Ng7B70+U9f5sHYPenh5+43QNz8m6P0s/aHcqfJui9LP2h3LTHSiv8ANg7B71adKa8fVg7B708PP3G/Gbo6NUXpZ+0O5WnRmi9LUdody0btK8QH1YOwe9YnaXYiPq0/YPerLFqO5HiYvU3rtF6E/wAWo7Q7lBxLAsJoKR1RVVNS1g1Czm3ceQatZWqfpjiQ+rT/AHZ71ocTxSpxGoM1VJmdsAGprRyALbHgzt+aXBlPNiS8q5MdVLGZnmAPbFfxQ83NuchQpJFbJJdYHPXpxjR58pWVe5YiULlZdapGLYVEuisVCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiICoKuBViISZmuWZkiigq8OVGiyZOZItrhVZRQy2xCjFRETrc15a5vRY2K0DXrM2RZThuVG0J07PTcPw/R3EI89HG2S21u+ODm9IupwwDCvVfzHd68sgqXwyNkie5j27HNNiFsW47if9QqfvCvPnpcl+WZ3R1OOvNE9D8A4X6t+Y7vVfAOF+rfmO7158McxL+oVH3hV4xzEv6hUfeFZ/hc3vfUv+Ixe6d/4Bwv1b8x3eq+AcL9W/Md3rgRjeI/1Co+8KuGN4j6/UfeFR+Gze99SfHx9jvPAWF+rfjd3qvgLDPVvzHd64QY1iPr9R94VXw1iPr9R94VH4bL731HjY+x3PgLC/VvzHd6eAsL9W/Md3rhfDWI+v1H3hVpxvEfX6j7wqfw2X3vqPHx9ju/AOF+rfjd3p4Bwv1b8x3euCON4j6/UfeFWnHMS/qFR94U/DZveI8fH7p33gDC/VvzHd6tOAYV6r+Y7vXAHHMS/qFR94VY7HcT/qFT94Vb8Lm9/wCo/EYvdO3rsM0foYt8q42RN4ryuuegXuVxmL1uHyvLMNo95jB+ke9xc72XsAtZU1UtRKZZ5XySHa55uVFdIurDp3DmUmzmy51LiKoyvlUd8isc9Yy5dqicjkXOcsZKoSrSrpGbZUlURFJUIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIqIgKoqIgKoqIgKoqJZAVRLJZAESyWQBFSyWQFUVEQFUVEQFUVEsgKollSyAqiolkBVFREBVVBVqqhJeHK8OWFVuoomyQHrIJFFBVQ5VospEwSq4SqGHKocq7SdxvabGpoRZ1PRzD/1aZh94AWzg0lphbfsDoXC31G5dftBXJB6uD1lLBCXVG0c849GdrFpLhBB37A4geLIGH9QFk+UuB/0QdiNcQHpnWT0sPj/ZotTP/UdpLpLg4b81gcZdf67WAe4FRZtJqQ23nAqJvLnAP6ALlTJzqwvUrS41/wDSHqZs3VRjcsos2moodVvm6ZoPWbrWumLnEk6yb8iil6tL1vHGo9DGWRy6kkyqwyLAXKhKvtKORlL1jLlYSqFWSKtlS5WkoqKSti6KiKSCqKiICqKiICqKiICqKiICqKiWQFUVLJZAVRUsiAqioiAqipZEBVFREBVFREBVFREBVFREAREQBERAFWyAK4BQSUsq2Vwarw1RZNGPKmVZgxVyKLJowZUyqRkVMiWNpgyqllnLFYWqbFGKypZZC1UyqbIossq2VbK4NSyKLLKtleGq4NUWTRisUss2RULUsmjDZLLIWqhalkUWWSyuyquVTYossllkyplUWKMdkWTKqZUsUWKquslkFFAqi6rlVwahNFoVyqGquVRZNFLpdVyqllAKXKoSqkKhCkgtuqXVbJZSQU1prV2VXBqWKMetLFZcqZEsmjDYpZZcqZUsUYbIQsharS1LIossqK4qhCkgoiIpICIiAKtkAVQoJFksrg1XhqiyaMdkssuVVyJZNGGypZZi1WlqWRRjslleWplU2KLLJZX5VXKosUY7cyWWTKmVLFGKyWV5CtspILUVSFRAERFJAREQBVCoqhAVCyNCtaFmY1VZZINasrWK+KMvcGsaXOJsABclbOnwbEpgd6w6rkttyU7zbqCycldGqjxZrWxq8RLcNwDFv6VXf6Z/csgwDFf6VW/6Z/cqORZJGk3rmVDEt74BxX+l1v8Apn9ytdgWKAXOF1oHPTP7k3E0jQmNY3MW1no54TaWGSM8j2Efqor4+ZWUg4MgOYrC1THRrGWK6kZOJHyq4MWUMV7Y0sJGNrFeI1LgpJZr7zE+S23I0m3Up7MCxVzQ5uF1pB2EUz9fuVN/oX20rZpt75laY1vvAGL/ANKrv9M/uVjsAxYD/hVd/pn9ybhSNCWKwtWwmppYxeSJ7Bs8ZpCjuYrWRKDXUjZVcGrLkV8cTnuDWNLnHUABclTuI2mAMVci2sWC4nMCYsNq5ANuSnebdQWTwBjH9Jr/APSv7lXdfQVXU0uRULVt58FxOCMvmw2sjYNrn072jrIUGSF8bsr2OaeRwspsna2rIuVA1Z8iqGKdxWjEGK4MWwgwytny7xRVEmYXbkhc6/RYKWMAxf8ApNd/pX9ypvT6FttdTTCNV3tboYBiw/8AKq7/AEz+5RHUsrSA6J4JNgC06ym4uoX0IBjVpYtxHg+IzX3nD6qS23JA426grjgGL/0mu/0r+5FK+hVxrhmiLFaWrczYJikMZklwysjYNrn07wB7bLXyQvjdaRjmHkcLKyZG11ZFyqoas2RXNZfiTcRRhDFeGLZQ4RiMxtFh9VIQL2ZA4/oFIGAYv/Sa7/Sv7lXdfQnbXU0wjVd7W4fgeKRsL5MMrGtaLlzqd4A9yjcFlzhm9PzO2DKblRuLqDatGvMatLFuo8GxKYEw4dVyAG12U7z+gR2AYv8A0mu/0r+5SpWVao0TmLG5q3NRg2JwMzz4bVxMvbM+ne0e8LXSxOY4te0tcOIixV0yri6siOCsKzOCxEK6M2WIqlUVioQIqhAVCvaFRoWZrVVsskUa1ZWsV7GKZT0U8zbwwSSAG12MJ/RZSkl1NYxbIYjVd75luhgGLf0qu/0z+5XeAMW/pVd/pn9yruJpGhLFYWLeyYFirGFz8LrWtAuSaZ4A9y10tO+O2eNzb7MzSFZSG1tWiAWqmVSSxW5FaylGIMVQxSYoHyvDIo3PcdjWtJKnRYJikrc0WGVj28rad5H6KNyui23izU5FaWrdeAMY/pNf/pZO5YKjB8Rp2h0+HVcTSbAyQPaD1hLISvhGpLVjIUqSNzHFrmlrhtBFisDgrplWqMRVqvcFaVYoUREUkBERAArhtVo2q9qhhGRgUiNqxMClRNWcmaxRvdEYN8x2J1vo2uf7rfFe8aJxZMFa7jke53w+C8Z0Kh/xFVNbyWBvWb/Be6YPFvOD0sfGIwT7da8+Hn1TfZHXn8mkiu7JqIhIG0ruPLCWS45UQGKopoKlhZUQslYdoe0FcVpLuf0NZE+bDYmxzAX3q9g7oPEfcu7VCps2xZ54n5X/AB6HzRiuEy0Mjrh2Vrsrg4WLTyFassXs+6NhUbJ4q1rBkqAY5RyuA1Hq/ReSVEG9TvjO1psokq5R6mbFCWOOfGqUvTsyEGLKyO/EsgjW70boBU4gJXi8UHjHnPEPj7Fz5MqhFyZz48bnJRR2ug+BW3ime3/1ag/D9B1r1MCwsNi02jNBwTDRI8Wln8Y8w4h/vlW5VdLjcYbpdZcmOsyqeTbHpHhBCqqi6jjPE9OaPesSxSECwEm+NHMbO+K4JzF65ui0uXHA+2qogF+kXHcvLHssbHamR9Ge/qvzMWLL3jX9ETIt5ojBnxxj7fRsc74fFavIun0Nhs+qmtsa1g/VceqntwyOfTQvLE9j0Vi3vA43HbI5zvfb4LcqLhUW8YVSx+bG2/UpS3wx244r4Hm55b8kpfE0Oms286LVQ45MrB7SF4Pjxz14HmsA+K9l3R58uF0sAP0k2bqH7rxrEBvldK77VupbSdQPXxR2ez//ACl9DV5Fkhg32ZkYGt7g3rKz72p+CQb5jFKLag/MfZrXPPJti2csIXJI9e0LgHDJngao4g0e0/suyXOaGxWoJ5T9eS3UP3XRrPRR24F8THXS3aiXw4KOIa0uJ1DWV4sHcJxrfbanTPl/U/FeuY5PwbA62bjZC63TZeSYU3/FOd5jLdZ/Za6mWzTzZ6nsiNYsk/2R6ZojFkwgya7ySE9Wpb2ygYHFvOC0rLa97Dj7dfxWwTBHbiivgeLqJb80pfE02lswg0Yrncbo8g9pt8V4FpCc1XEzzWfqV7VuiT73gMcQ2yzDqAJ7l4jixz4hKfNs3qC3bqB6uBbPZ7fvS+hrcq2GBQb9jVIwi43wOPQNfwUTKt9olDmxjPb6ONx69XxXLnntxyfwMMMN2SKPY9DI7UlTMfryBt+gfuulstRovFveBwnYXlzusrbqdNHbhivgcmrlvzyfxIONTCnwWtlP1IHn3Lx/DmZ8UYT/AA4nHrsF6dpzPvOi9QBtlc1nWf2XnGEMvLUP4/FYP1+KayW3TS+J7XsuO3TSl3f05PUtG4t6wOn5X3efaVtbLBQxCGhgi8yNo9ykLTFHbBR+B4GWW/JKXdnNaeTCLRmRnHLIxg67/BeCaQuz4m4ea0N+PxXtG6TPanoacHynuefYLfFeI4k7fK6d/K8rZ8RPXS2ezor3pN/8GreFhcpEgWB6lHlsxFUVxVquUKhXNCtAWRoUMlF7ApEbVZG1SomLOTNYozU0D5ZWRxtzPeQ1o5SV7NoPgrGPiZa8NKMzj5z/AP8AetcBohhxkndWObcM8WMW2uP+/evccFoRQYbHER84fGkP2j/uy8+X5+dR9I9f3OyUvAwN+suF+xPsiqi7zyS1zQ5pB1gixXgGlFIYhPERrgnLfeQvoBeP6e0m943iLANUgEo9ov8AqCrLo0ex7Le5ZcXeP0PNXMVMilOYrMix3HNR0GhMP+MqZreRGGg9J/Ze7YJFvODUrDt3sE+3X8V45oZTngUhA1zTBo6gPivb42hkTWDY0ALlwebUTl24NNX5cGOPe2XLkt0SYMwOGLjknHuBK61ef7pE96uhgvqaxzz7SB8F6EepT2ZDfq4fDn+jxvHHb5is55CG9QWpeFsKt2+TyP8AOcT71BkRO2RqJb8kpd2yO5WFZHLGVojlZRERSQEREACyNVgWRgVWSjPGFMiCixhTYRrCxkzaB3WhdOTQGw1zTZR7h8V7cxoZG1o2NFl5XoLS3GFx22nfD7yvVVw6TzTyT+JvrnUccOy+oXn26PUHh9HA1xGSNzzY8pt8F6CvKdOp990lqQDqiY1nuv8AFejHjkv7Iinqdz/xTZy+/TBxc2WQG/E8rpdHMcr4i61Q8ujsbONw4chC5iy3WAU73Bxa0l0rgxgHGvFzyaja6nbjSnOpdPU9gpZhUUsU7RYSMDrdKzLDSQ8Ho4YfRsDeoLMvWjdKz56VW66HMboDQdGyTtbMwj3heK4mz/HPPKB+i9h3RqkMwqmpgfGllzW5mjvIXkNYc9XIeeynI6gj3cSr2er9ZENrLmwF16XoXgl3wU726m/Ozn4fBcfo/Rb/AFu+vF44fG6Txd69n0aoOB4a1722lm8d3MOILzpLxsqx+i5ZlKXgYXP1fCNwBYIqrW4/iAwzBqiqv47W2YOVx1BekjyIQeSSjHqybTzx1EZfC7M0OLbjlBsfeFkXN6BSul0abnJJbM8XPHrv8V0il8M0z4/Byyx9nRxO6TBeloqkDyHuYT0i/wAF5DWR5KqRv2ivc9OIN/0XqHDbE5snUdfuK8WxJlqm/nAFVyfos9jE/E9nr/tf1NblXZ6H02ajaLa5p7foO9cllXo+hNNebDI7bPnD7yvN1L3KMO7RXB5d0+yZ6c0BrQBsGpVQIV6Z4Z51ujz5sUpYL6ooS4+0/svMXtzPLuU3XommlHiNZj9XJBQ1MrGtaxjmROINhxauUlcn4Axf+lVv+nd3LPM+Eke/klCOmxY0/S/7NLva3GjUN8SL7eRGffqVfAGMf0qt/wBO7uW6wDBsRgbO+XD6ljjYAOhcPguHUOXhOkZ4HDxFbPTdGYt6wKDlfd59pW1WChi3ihgitbJG0HqWdd2OO2CXwPIyy35JS7s53TqfedGJm31yvbH77/BcBg8ZeHkDW94aP9+1dZukz2pKKnB8uRzyOgW+K0mi0G+VdEwjU6XMei9/gsNd/wBKMO7PotD+Vod3dt/0emxMEcTGDY1oAV6IurofMnA7pM96ihp76g10h9pA+BXkNQc88j/OcSvSN0KpzY/OL6oIWt6NV/ivNiEyOkke/lWzSYYfBv8Asxga11GiEVhVTf2tHvK5sBdvobTZ6SFttc8/uuAvO1b/AC67melX5m7seu4dFvGHU8XmxtHuUlALCyL0YqlR4snubbOM3SZ8tDRwA+XKXH2D91zOjcG+vgZb6af3XA+C2W6NPmxinivqiguekn9grtDYL4hRNI8hheervK5NdzGGPuz6bD+ToIv4NnoqqqBF2HzB5nujVN8aYy+qCnv7Tc9y8hmNySePWvRNPKrfMYxR9/JdvY9gAXncvGpn6I97VrZgw4+yv+yHIo71IkUd6tE8mRiKoqlAFczLmhZmBY2hSI2qrZdIyxNU+kgfNMyKMXe8hrRzqNE1dfohh5fM6rc2+U5IxyuO3/fOuPPl8ODkdeDF4klE77QnB2NkiFrw0gBJ85/+9a79QcGoRh+HRw28c+M88ripyabF4ePnq+Wc+rzeLkbXRcIoSGgk6gNqtp5o6injmidmjkaHNPKCtHpliPg/AJQx1pqj5pnt2nqUjRWQyaMYe48UQHVqXTXFlXgksHjPo3Rt151uj04bidLPbVLCWHpB/deirkN0anz4RTzga4prE8zh3gKY9Tp9lz2auPx4/s8Vkjyvc3kNljy61Pro8tVJzm6jZeRcrdOjfLDZNx7M9A0HpbjDI7eU/fD1k/BerrgtCqbLiELbaoIPgAu9WOi5jKfdmHtF1kjDsgV5Puh1WbHasg6oIQwdNr/FesFeGaZ1W/1eJTA6pJy0dF7foF6EfVm3slbZ5MnaLOGlUSRS5VEkVYnHIju2rGVkesRWqMWERFYgIqIhBcFlYsbVlYqsuiTEFOhbc2ChxBbbCYt+xGmj86Rt+tc2R0mzoxq2kew6E02WvjFtUEFv0C7tctoXFqq5rbS1o/VdUufRKsKfce0JXna7Uii4TFdCa3EMRqqnhsDRNIXAFrtQ5F3Z2ouz0owwajJgvY+vB57T7nkoeDUV7CORjCuqwjAKTDC17LyStFmuIsG9AW4RYrBjUt1ciWpyyjtvgIVQuABJ1ALhdMdLomwyUOHS3zeLLO06rcbW8vStqJ0+nnqJ7Y/y/RHPabYw2uxeR8TrwwDeoiNjjxnr/RcZlJPKT71nqJTK++xo2BTsCpN/rN+ePm4dfSeJcmozJK/RHt5HHI44cf6Y8L/2dfodg2eaGB7fFZ85MeU8nwXpYFlqNG6DgWGtc8Wlm8d/NyBbhTpcbhC5dXyeRrMyyZKj0XCKLz7dBxEz10GGQnVF48n9x2D2D9V3dXOKaklnLHP3tpdlaLk8wC8gq6fFamufVS0NUZJJM7vmHcvQupy2Rcux1ey4wjN559I9P3O+0HtHh88A/hvB6x+y6dcpojHPDVVDJYZY2vYCC5hAuDz9K6vjXNpZSliTl1OXXV+Ik0+pExWnFVhNVAf4kTm+5eEYiy4Y47dYK+gjsXh2kNNweurILW3qdwHRfuK6ZcwaO/2a9+HLj+Cf9GgDLkAcepes6FwWxEm2qGGw9wXmNBFvmIQM4i8XXr2hcfzVVMR5Tg0ezX8V5b82ohH+RN7NNN9+Dp1VUQkAXJsF6h4gsitErDse3rCb4zz29aCi5LK3fGec3rVQ9pNgQegoCqIhQHm26LPnxuGIHVFBf2knuU3Q2D/vOLV9FCT7bAfFaHSqXhWllWNoEjYx7AB3rr9C4vHq5uQNaPeVx6nzZ8cP5Pp8/wCT7PjH/t+p1ioVVYqmQQ00sp2MYXdQXYfMJW6PFtLqjf8AE8SlvfNMWjoBt8FyRGtbrFZC+ME7XvLj/v2rUkLPM/NR9Hr1tyRgv8UkYwF6doPTf4jDYyPIbvh6ifivNmMzPa0bXEBew6GQAV8jraooso9pt8FwZvNkxx+P0OeHkw5JfCv7O1VFVUJsLlemeIeS6ZTcJ0orAD5LmxD2AD9brqdDIRw6d9tUcYaPaf2XETScLx18p175UOf7Lkr0bQyLLQzy+fJbqH7rjz+bVQj2Vn0+v/K0qh2SR0So5wa0uOoAXKqoGOz8GwKum82F1um1l2HzUIuclFep4fpHUGZsshOuaYu95K5WUbVv8aP0TOQErRSjWom/Oe77Sd53FeiSIMgUd4UuQKM8K8WeTIwkIAr7KoCvZSi5gUqJuxYY2qZE1ZSZpFEqjgfPMyKMXe8hoHOvZNCcHY2SMht4aRo1+c//AHr6lwGh+Hl8rqstvY5IhyuO3u9q9vweiFBh0cGrPa7zyuO1efXj569I/U7Jy8DBfrL6E1EUDGquSiwqeeCJ8swbaNjGlxLjs1Begjy4xcpKK9TgdMq7wnpCKWN14qb5sf3fWPw9i7LRJwOBMYNkb3N+PxXmkNFiIrY5H0NWSX3c4wu1328S9E0QbNFTVEU0UkdnhwztIvcc/QuWeR/iVBdKPf16xx0yxQf6K+50S02l9PwjRitaBctZnHsN1uViqohPSTQnZIwtPtFl1rhnhYZ+HkjPs0z5/wARZ8813K1YKOHfa2GPzpAPep2IxlrQHbWOLT/v2JgkefFYjxNBd7lx6p7HJn0Wqx//AKq70eqaFxeNVzf2tH6rqlotEYsmDl/HJIT1avgt6p0kduCJ4mtlu1EmYquUQUk0x2Rsc7qF18+Y/KTBGCdb3Fx/37V7hpbPwfRiudfW6PIPabfFeDY8+9RGzzWfquvpFnfols0eWfdpGjlKiSKTKVEkKiJ58jC5YztV7lYVsjFhFRFJARSODS+jd2SgppfRv7JQv4cuxiaszFc2mk9G/slZWU8no3dkqrLrHLsZIl0eikW+Y1EeKNrne63xWiigk8x3ZK6zQ6AtqKmZzSLMDRccpv8ABcGre3FJnbpcbeWNnsmiUW94MH8ckjnfD4LeKBg0W84PSx7CIwT0nX8VOWuCO3FFfA8/PLfllL4kPFcQgwuhfV1Obe2EAhgudZstPT6Z4XUZsjagZdt4x3qNujT5MGghB1yzA+wAnuXneGyujxKxBySDLs6lGolKGLdDqenptFiyadZJ3bdfwe3xvbJG17DdrhcHmV60mitXwjCWxuN3wHIejiW7VsU1kgpL1PKy43im4P0OV0/iqXYE2WCV7Y43/OtabBzTq19Bt1ryOrDhMbkkbQvfa6mZWUM1NKLslYWH2rw/E6SSGd8T2nfYXljhbkKvkW6HHoezopeLpJY11i7/AHRqwCSABcnYF6Hodg+eeGF7bsj+cmPKeT/fIuSwWiL6vfpGnLFrFxtPEvYdHKDgOGNzi0svjv5uQLzNvjZlD0XLK5J+BhcvV8L/AJNqERWSSMiYXyOaxg2ucbAL1DxC9FGGIUR2VcH3re9OH0frcH3re9Cdr7ElAo4raV3k1MJ6JApCiyKa6g7F5Rp7Tb3pHU2FhMxrx1W/UL1dcBuk09qmhqbeUx0ZPQbj9Srx5dHq+yJVqdr/AMk0cLgTM2JtPmNLvh8V7BopFveCMcRrke53vt8F5XgMJZNUSEHUA0dd17FhMW8YVSx8YjF+q68vAr1MvgjTW3j06g/V/QlrRaaT7xotV2NjIAwe0j4XW9XH7o8+XCqWC+uSbNbmA/cL1I8s4dDDxNTCPxPLK6VwnADjqHKo+/P893WVWrD3VLyGuIvbYsIjk8x3UVyzTcmz1NS3LNJ/Ezxve97WhzvGIG0r1fQyG9dM/ijiDR7T+y8swqFz8Tp2lpsH3Nxya17DoZFlo6iU/XkDeofuuSm9RCPbkyyPZppt+tI6RUcQ1pJ1AayqqFjc/BcErZr2yQuI6bal6aPHhHdJRXqeSiXhONulOsySvf8AqV6ToezLhD38b5T7rBeW0LsuIwC2qxHuXqeiDw7B3NG1krgfbYrjm71vPY+k9r8YnFdE0vkb5anSeUw6NYg9u3eSOvV8VtlGxClZXUE9LIbNmYWk8l+Ndq6nzuKSjkjKXRNHgeI63sHIFCLVv8dweroKgxVURa9hNnW8V45QVrIKKeoeGRRlxPUFzZ/LJt9D6DVxc8rnHlPoMIpzPicIt4rTnd0Bex6H0xjoJahwtvz7N6B+91zWi2iMoaHztMcbrF7yLF3M0cnOvRIo2QxNjjaGsYLNA4gufDB5Mvivouh5+pyxhi8KLtvqZFCxeoFLhFXOf4cLj7bKauS3QcQFPg7aJrvnKp2scjBrPvsvRStnHpcTzZ4wXqzgMNbmrQT9RhPwXq2jMW9YHBq1vu/rK8twdpLqiQg8TRfrXsFDFvFDBFsyRtHuXDB79XOXZUex7XybkkvV/TgkLm9O5960YlbfXK9rPff4LpFxG6TPaloae/lPc8joFviu+PU8z2fDfqoL4/Tk8oxU5qojzWgLVStW3qo3Pne7KdZ5FDkp3eaepc7bcmzu1Nzyyl8TUyNUZ7VtJKd/mHqUd9K/iY7qWsbON45djXlqq1qlmlk9G7slVFLJ6N3ZKuU8OXYxRtU+jgfPPHDELve4NAWOOmk8x3ZK6zRDDHGZ1U+Ml197iBG0nafguXUZPDg5HRhwuckmegaE4Qxkkbg35mkAAPnP5fiu7UPCaJtBh0UA8oC7zyuO1TE02Lw4U+r5ZyarN42RtdFwgixyzRQNzTSMjbe13uAHvWLh9HxVcH3re9dBz02SUUfh9H63B963vVWVdM9wDKiJxOwB4N1FpDazOEKBFJB4vpXTcHxnEIQLBsxcOg6/iomjrP8AEzSeawDrP7LpN0KmDNIC+2qeEH2i47lp9HYHCB+oh0kgaL9XxXF7Q/6d9z6v/qLFl/7foesYJFvODUrOPewT7dfxU9WxMEcTGDY1oA9ivXXCO2KR8tOW6Tl3OT3RJ97wKKEHXLMOoAnuXiGMPzYhLyNs3qC9b3SZ71VDT31Na55HSbfArx+rZJJPI/I7xnE+SVeX6Uj21Fx9nwS9W3/wa2UqI8qdJBJ5juyVHfTyejf2SpijzZQl2IblYpJp5fRv7JVvBpfRv7JWiM3jl2MCKRwaX0buyUUkeHLsbO1V62z75AKr1tv3yjcDPp4PvFUUZ9PB94pO+5dn/ZLAqvW2ffLIwVXrbfvlCFGfTwfeLKykPpoO2oZKcuz/ALNhHwn1pv3y7DRSGR1G7fH53SyhoIdm5AuGjpCP40HbXp2g1JlGGQmxu7fHW2bSV5uv5go92jqwtxubXRHqjGBkbWDY0AK5LjlVCQutHz55/ukT3rqKnvqZG55HSbfBcGHTh12ztGu4G+Lp9PKjfNJKmzhaGNrBc6tl/iuQjcb/AE8MY+xZTkjaSPqFHZpcUPhf9npOh1fkr42k+JUssbHVm4viu8XjWj9UWAtZLnfE4Pab3/3rXr1HUMqaSKdh8WRocuDS+SUsT9On7Hl+0sfmjkXqZ15pp9QGkxttXGLMqm3v9saj7rL0u45Vz2mtCK3R6ZzQDJTfPN9m33XXoRfJn7Oz+DqIt9Hw/wCTnNE8N4XVQh9nRxASSG2oniH++ReiLSaJ4ecOwKFsv00ozv5r7B7At3cLmw4fCu+W2U12ZZczUei4QXDbomKgMiwyJ3lfOTdHEPj1Ls6upipKSWomdaOJpc48wXieM17q+snqKh4Ek7i6xcBYcQ+C6Y9zq9l4U5vPLpH6+hg23JnY0cQaQrryNbmZlI85z7rXjMTaHeAf7sxWNzXufaWojHS6/uWbVndKbbto6XB5HOZKHuY5wIIDbal7BRy79Rwy+ewO9y8RwBzGVrmMe12dh157k25l6/o3LvuB0+vWwFh9hXHi8mplHurOPXrdhjLszarld0Kn33AGTAa4Zmn2HV3Lqr861WksHCtHa6Lad6Lh0jX8F3x6nn6TJ4eohL4o83wSIyANvffJQ0c2wL11oDWho2AWXluhjd+xeCPibJn6hf4L1K65cUHHLkb7no+2XWZQ/n+wvO90efNidJBf6OIuPtP7L0MleTad1Ik0irTcWia1ms2GofuuyHUz9jxvU7vdTZyZFQSXb+Ay+3PqCvMrmMyxzNceNz5P0C185kmPjTw2GxofqCtjpXHxnSx5Adbg69lSux1uTvhG/wAAbK6vLpJQ9rWE2D77dS9g0Zi3rAoOV939ZXk2jbGCOd0WUtFmgg3JO3WvZ6CMQ4fTxD6kbR7lw41u1Un2SRz697cEY92SFz2nU+86Lztvrlc1nvuf0XQ3XFbpFRaiooAfLkc8joFvivQj1OP2fDxNVBfH6cnnL5JWVAdHK1uWxsX29y9C0PxNkdTvbnARVIFjfUHf71Ly+SMy1byJI9btmbWp1HiL6SpJbJE6A28TfLEW4xzrj1GOTkskOqPaztZXOMujZ73dVXH6OaXUtVG2GpnaXDUJAf8AqHxXWskbIwOY4OadhBuFtjyRyLg+dy4Z4nUiksUcrMsrGvaeJwuFjipKaE3hp4o/7WALOi0M7fQKqpdabGNJcNwljt+nbJKP4UZBPt4h7ULY8c8j2wVs2NdWQUNJJU1MgZEwXJP6DnXkOOYq/F8TlqZniMHVG0keI3iCaQaR1WOS332NrG644Wuu1vPznnXMuY4uLnTREnaS9S3tXB72mxLRxvrN/L7nZ6O075DTxvdmMsw13vquvWQvN9C6f/GUDDY72zOeq/xXo4I5VwaPnfPuzh9pS88Y9kXLFLBDMQZYo3kbMzQbLJcJddx5l10MPBKb1eL7sKnBKb1eL7sLPccqX50JtmDgdL6tD92FyG6HFTQ4XSiOCJkj5tTmsANgDf4Ltrrz7dInvXUUF/Ijc8+02+CtDqej7Li56uC/n5HmNcJBVvdDUtaL+SXWsqfP2G/OaOQtly/so9TDFK98gnja5xJsXgg+1WxQzxsu2aMMP2rhXPRlJvI3XzJ8EM8k7GQVWZ7jYNc669U0NwwOnEzheKmADTyu5fiuC0WoM8hqiyMvJ3uMxnaTt7l7RhVG2gw+KBtszRdx5Xca86f5+o2+kfqY6rL4WGl1l9CYEKX51AxrEWYXhM9W+xLG+IOVx2DrXYeJCLnJRj1Zw26BioqcRZQRuG9U2t+vUXnuH6rj2uc42+bP9r7K2umlnlcczHveS6TPxk61Cyxk+M6Nh+zJ8CpmvRH1E4rDCOCPSPX9/U2Otn8UNPI+xW7wKcsMUhLC6KUG7ekFckXuYQGVTHD7TlvMAL8s7Xb3rsQWcfEuDWxfhWvQjG90ttHtjTcXGwoVFw2YT4ZTS38qNpPUpVxyrti9yTPl5La2mcPukwXioakDY50ZPSLj9CtRotAZKuhjcc15cx6L3+C6zTuDftGZXDWYXtk99j+q5/QFu+17SdkLXH/fWsNVDfCH7o+i0+T/APmt+7a/s9EVClxyql10Hzh5XugVGfSGoAcPmYmsFzqBtf4rz6Q1PrTfvV0+l0xqsQxF7XAb5OWguNtV7fBcjJQS2uXR25cy0a6I+m1EZQx48aXSKLX8K9ab98sLhVett++Vj6Q+mg7awuoz6aD7xWRwvd2f9mUir9bb98qWqvW2/fLAaM+ng+8VvAz6eDtqxS5dn/ZJtVets++RRuBn08H3iILl2f8AZhjp5pPIjcegLMKKRv0j44/7ndylCqkb9JWN6GNzKvhIM8kyP/uIA9wTghY8K6sjiKBnlSPeeRrbe8rNEGuI3qlc/ncSf0VeG1k30TLDla34lXNqKpn0tSyPmJBPUFBdKCfH0/8AZnbvzBrdDD0Wv7rlTqbGKyjLDBiVU0sN272bW6CVrhiOT+NJJ0NDQjsUmf4rAB0C5VJRjLqaOcEqTOij0w0hcbQ4lWOPPJm+CudpTpJe8mNTx82+D9AFzzamtAu+Texyvs1X8PLPLqXPPJG0fqVFFVHFXK+SJdTXyVD3vqqqeoe83eTqzHnusDJyXWhgF+cFxWF2KyWswe12sqyOtrJT825xHMBYKKLPJFuk7NjHUVcLw/hG8EfaseoKfDpPi1LGI4cWrcg2Na/KFpBWSs+lqmtPI0Bx9yqcVLRZl3nlfb9Ao2Ru/UluDVSf9m++WOkL/FZidSL8jrlUm0gx6eF0VVi9RvbxZzHybRyWC53wlUF2qS1+IAKQ2qqgLySiMfbsD1bUozisbdr6G7j0qxiCNrI8WrXNaLNGewA/VUfpjpC8gNxWpHM1y0jsSyDVK+Q9AaO9YH4pOXXD8vMAooiXhf6je1WPY5UwGKuxaoMTtrJH3v7AtVLUsLszs8zvOebDqCwR1lXJcsc4gbTYWHtVXV5j+kqC93mxgfqrJF1KKjUXSD6qV/ig2B+qwWCqI3CxlcIweXb1KPLisznDIcgHJrVgxKpJ+kNzzBNqKb8d8ts2ENYKaQPpswkbse47PYp0Gk+O07SynxSpjaTfK19hdaoVU7Beefe/s2BcfZ3qkmLPy5YyR9p1iSquEbsmTi1Unx2OiZpRpEG5psbq42nlfrPssranSzGpoHwHE6p0bxZ2d9y4LnBidQf4p6gpEFTVzXLZLNG1xsAFNERWNvyr5EunxjEaWQPpayaJ4OpzHWK2rNJtIQ0PnxusjZxDPrPQLLRS4mImZY3mR3G8iw9gUQ4pUelPUFCiky03j3XN2zoqjTPHyMsWK1bGjjz3J9y0VViFZVueaiollLzmcXuvc86wjEKlxsJDr5gpTqt9Ky9RJmkOyMW1c5VkiI7Xbi6+RjhhDWb7UEtZxDjcsVTVOk8UDLGPJYNgWF+K1BJ+cI6AFYMSqSfpT1BWpFXkx1tiyVSV9ZS5hTVEkQd5QYbXXRUmlOPxQCWbGaze26mMz+V+y0FHUzyXkllLYmeU6w6linxWYyEsdkbxDVqVVCKdkrYopyd9jeP0x0jLiRjNWOYP/ZQqvHcVrntfWYhUTuaLAvfewWr8J1HpT1BXsxGoJ+kPUFFGcXCMri6ZNheY4JJT5R8RvSdvuUYyG6yVeITRPEbZPGYLONtpUXwnUelPUEcUaTlBeWyTHM9jg5ri1w2EGxXQ4fpHi1DRufTV0rSHgazfVZcw3E6i/wBKeoKayvlNC6QyeMHgXsNllR44vqTjlF2rOqZuj6RsFjPA/ndAPgrnbpGkbhYS0zedtOPiVxRxOe/0p6gnhOf0p6glUY7cN3/wdRX6VY3iFIXTYjNqNntZ4otxaguclnkkdd73OPOVdS4jI+UMfIbP1A2Go8RWCXEKhji0yEEGx1BWqzeUo7eHwXxzvY8OaSCNhUue08RnjFj9dttnOtZ4TqPSnqCyRYrMHgufmA2g21qVFdCsckK2tmxpcbxSjcw01fPEWCzcjrWHItjBpjpA14LsWqnDjBft9y09TVTBgmhkJidzDxTyKJ4TqAfpT1BV2KPQTUFLzO/4OtfpPj0jDJT4xVkDW5heLt9yjfK3SEf+cVfb/Zc+3FJ/SnqCnMrXVLBvUmSUfUNrO6E22So4cnT6G2i0wx5up+KVT2n7etXSaS6QPaX02NVjmja3P4w9y5ySvqWOIMhBG0EBYjik/pT1BEu5H5K4kvkbp2l2kgP/ABms7f7KFU45X1r3Or6qaoc4WL3O8a3SsMWJ525JXFh4ntH6hYqioq4hm33Mw7HtAIKulRMVGHmg/kYnwF4Jgdvg83Y4ezuWGOWWJ12OLTx2R2JVIP0p6gskWKyC4lJcDxiwIVuCm7G3w6J1Ji1TTsyRTSwC97wuy6+W2xbUaUaSOHzOO1cnNvlndVlohVTSa6eoLz5hADv3WE4jUtNjIQRxEDUq7Ip2Xk4NLfydC3TDSRjteMVdxxOd+ysq9JMTxCMMrq+qe0G4Ge4B5bLSR4rM113uzjkIWbwgZPIqDGeR4BHXZEiMfhxdxfP7GR2+SSF8cu+u23vZ3UrDVTNOWUZrcUjbrFLV1kYu5xy8TgAR1rCMTqA65kvzEBKLOcU+rJYkhfta6M/Z8YLPTSVED89HUWda3iOynqKiNxTP5T3xnlaA4dW1XcKqnC8U4lH2bX6tqOCapllKHVP+jeQaV4/SRiBuIVDWN2NzWssw0uxp3/nFcz/nDh+i5jwjUtdYyG44iApDcWcRZ4LedncVCilwUXhN8/Q3lRj2N1kJhlxaaojO1hk2+wrDT47idA75meWF2y7CWFavhsj/AKKqBPI8Bp7lZJWVkYu9zgOWwI61DijTdGMdsenyN/8AK3GnbMarmdLw4foqHSjSI33vHKiS/FvgB6iFoW4rJazwDzt1FDX5/JqHMPI9oI6wrJIolhf/AMMlXWTyDLVxucL32lqih8f8OWWI9Fx7lc+orCCWSiQfYIPuWIYnPGcsgB/uFirpFpTTlcmy9xmfskim5nWv77KPK0Nvv1IW87CR+yynEc/8SSM9AcO9WmpqXfRVTH81wD1FXIbg1w7Iu9wP2SSMPI5t/wBFTgb3fRyRv6HW/VSRWVsOuRhI+0z4hV8J5vKzt/tII6iE4M9uJ9WQJKaaPy43D2Ip5q5HfR1g6HtyonBm8WO+H9P/AGYuCNb/AAaiQ/25QhZO36Kk3vnyEnrKt4XGzZJPIf7soVrsSmtaOzBzaz1lOC27EvX+ipgrZ3Wc2U/3agsgw57fpCRzMYXFRBUVD36pJCTxAlSBwoC8sxiH23ke7ahEXjfo2Zd4DPIpJXnlkBt1BDwwCzI3xjkYzKsZqo49s80p+y4tCtdic1rRnIOY3PWVHBZyxpda/YvZSVMjvo3X5Xav1WXgWT6TfHHkjYf1KgcKmJvvr+0VnjdVvbmzPa3znPsPeo4KxljfRNkjLIz6KkIPnOaXHuWOVlZIPHbK4chBsqcJZH5dRLIeRhIHWVY/EpcuWI5By3JPWVNImUsdcsyRUVQ/+GWgcbtSy8FEe2OWU8zS0d614q5vSv7RWWKWqlNo3SO5bOOpRSKxlj6JOyZeqGqKB0Q+ww369qwGCoJJMUlzytKrvu9fTVT3O82NxPv2KyTEpAC2IljT9ok9ZSkWk4f5Mzx0M7m5nNLG8pBv1bVeYd78imkkd5z2m3V3rW8Mm9K/tFXNqZ3EASSEnYA4pSKrJi9ESpW1cvlslIHFlIA9iwGlnP8ACk7JWXO+IXqZ3s+wHEu/ZY5cRky5IiWN/uJJ9qUhLw+smzLHh8mXPK1zW8gbdx9iuImjFqenfH9rKS4+3i9igcMm9K/tFVbUzH+K/tFOCqyYlxFMzGnqCTeKS5+yVVtJUE/Qv7JWaETZBJUTvij4iXG56AqT4mQze4C5reNzjdxSkX2Y0rlaJMdEIGh8zHyO4o2D9Ssc7qqUBu9PawbGNaQAtca2b0r+0UFXMT9K/tFOCHmx1UeCQaeoP8GTslXMo53PA3p9yeMWVaU1ExJ317WN1ucXGwV9TiAYww073lvG8uN3dybUSoY63SJO9Oo2Wijc+YjW8NNm9C18kNQ9xJikJPGWlYDWzH+K/tFW8Lm9K/tFOCs8uOXHNGXgk5/gydkrNT0Ez5A0xuYDtLhsWKCWolkDWSSFx2DMVKrKs08fB45XOcNb332nkCmkTCOKtzujJVtlLWwwwyCJmzxT4x5VBNNOf4MnZKxGsmv9K/tFU4XN6V/aKjgpPJjm7dmbgs/oZOyVLoqaRs2+PidaMF1i3aeIKA2qmJ+lf2ipk1TJFRxt3x2eTxycx2cSJItj8P8AV2McsFQ9xJikJJufFKs4LP6GTslYTWTX+lf2iqcLm9K/tFKRm5Ym/UkNpp7/AEMnZKnMhl8HPbvb82+A2ynkWrFXNf6V/aKmtqZPBr3b46++AXzHkSka4nj5q+hjNNPf6KTslODz+hk7JUc1kt/pX9oqnDJvSv7RVaRluxfEltgnB+ik7JWetgllLZWxPu9t3AN2HjWt4ZLf6V/aKmU1TJNBLHvjs4GdpzG+raOpWSRrjljktphNLP6GTslUFNUA/QydkrG+rmB+lf2ireGTelf2iopGV4l3NpRiWMlksL3RP1OGQ9ax1NDLHIQxrnt2ggLXismB+lf2ip9FWmRpgmkcA/yX31tPcppM3jPFkWxmLg04/gydkrIyKoaRaKQEfZKxVMtRBIWPkkBH2isHDJvSv7RUUjJuEHXJug11UwMqI3tkAs2TKdfMVBmo52vLd6cbcYFwogrZvSv7RUulxHxd6nc4sJ8oE3alJmu/Fk4fUxcHqB/Bk7JWaDhcJOWN+U7WlhIPsVtVv8QD2zPfG7yXtcbFQzVzA/Sv7RU0kUbjifqbN9G2oaXRRPhk8xwOU9BUJ1FUBxG8v9jVgFbN6V/aKl0+JuDd7mu9nLezh7VPBO7DkfPBjFNUD+DJ2SpLRO4Bs9O+UDjLSHD2qkglewyUs75WcYzHM3pChGpnB+lf2io4D24+5NkoHlpfCHkcbXNs4d6wcGqPRP7JWDhk3pX9orPFiMjW5JCXs53EEdBSkV3YZP1RfGyriPiMlbzZTZZd5Mv0tLIx3nRt+Cx53Ta6eoeT5jnWd7OVRnz1DHEOkkaRxFxUl24xXPKJUmHzNbmYC9vMCD1FYhTVG3epOyVH4ZN6V/aKzxYlKGhsjs7eckHrCUim7C36olNNWRaSF0o5HsJ9+1XcGEn8KWI/2lw71g39sn0dS9jvNkcf1WOWSqi8t0gB2HMbH2qKRruilzyiRLRVDBcMLhyt1+5UjZVx+QyVvQCoZq5vSv7RWaPE5Q0NkOdvOSD1hKRRTxX6olESv+lpC4+cGlp9yoaPP5AlYeSRh/ULDwpknkzyxO5HOLh1hWvNW1uYPe9vnMeXBKRo3B+ll0lFUxu+jcedutVbwwCzo3vHI9mb9VENVN6V/aKzMxOYNyvOcc+o9YU8Ganiv1Rl3jP5dHI08sYP6FUOHOdrjLuh7C09yt4VHJ/FmiPO4uHeh4Q4XhnMo+w836tqkv8Alv0spwesgdZrZB/brHuV4bUO+lpd85zHY9YUV89Qx1nPkBHESVlZiU4FnkPHP3hOCiljTq2jLwVrttPPGeYZgit4ZG/a+ePofmCJwX/KZg4Jk+mlZHzXzHqCZqaPyY3yHlebDqCy56I/w5u0FkiippfIhnI5cwt1oZqC/wAaIjquW2VhEbeRgssBzHWVs5I6CNpzOeXea14Pv2KkdTRRjxYH384kEoQ8Tb80kQoqaWUXa05fOOodaybzBH9LLnPmxi/vKkS1NLKbyCd3S8LHnoj/AA5u0FA2QXRox8JEf0ETWfaPjO6yo8kskjrvc5x5SbrYRx0sjrMhnceZwV0kVBEPHL83mtcD1pQeOUl+pUasBxUhlHJlDpSImnjebX9m1TI6ujibaOKRp84EX61ifNRucS5s5J4y8IQsUF1lZjzU8PkMMzuV+pvUsUtTLILOd4o2NGoD2LPnoj/Dm7QV8bKSR4ayKdxPEHBBtcuE0a67irmRue4Na0knYAFs5IqCIeOX5/NDwSgrKRseSOOVg4y1wBPSUojwEn5pIjCmZFrqH2PmM1n28QWy0cozjOkNFhUB4M2pkyukYMzg2xJNzzBQDJReZN2gu13JKamqNNWzRRy3pqeSS7nAgXs0f9SETqMXtaJulG5fBg+jddidPik9RJTM3ze3wtAcLi+sHkK80oaKoxCvgo6VhfPPII2N5STZfR7Jo8ah0nw113NjldTEX5YW7PbdcRuXYBS0rqnSKsaY46RjmMMjgcpA8d3sGr2lQjnjFuLk30FTuQ0NJQTVEuNTkwxOe60Dbahc8ezUtToRoRR41hFViE1bJFweQtDmxBzdTcxOs8V13WO4tvm5XWYpMHMFdCXNbfWGyOs0dkha7R50WE7i1TWND2Nmhml1nX4xyD4ITCThG0+bPFKid80hc55dyE8i7Sv0Ep6Lc6j0kmxCbhEkMcjafe25bvcABe99huuTYKKR7Y2xTFziGgZhtOpex7qjoKDQvDMMcHFjpWMDWmxtGzvsjLTi3JK+p5rodoRiWlT3yQOZT0cTsr6iQEi/I0DaV243IaQsIp8eMkzfKaYW29xuFv8AQQ0VfoA3B6SoNLVb09kjMw31pcT41uO65uo0Q0l0bxEYrhTeFSQg2NO4E5bWN43DX0a0EYJNpypo42swaui0sg0cqWcHc6oZEAzWCHEWeOXVrWfdC0Tp9E6qigp66WqfUMc92+RhuUAgDYenqW70QxGXSjdMoKzEM76mBrnF2VrQAxptcAcpXQY7RUmkW7FS4fUsdJHRUzZJG3GUgePYjnLmhBkbcuX6HI6LbmGKY3SMra6duH0sgzMzsLpHt5cuqw6Vu6/cdIpXSYVjLZ5WjyJow0OPJmaTb2q/dW0mc7FTgMUk0cEDGunETsudzhcA8wFtXOub0X0hOiczqynY97J2Fhp5H2a7kdq4x8UoQwynHcmaKpgkwffaedmSuBLJGnbHzdK07ySV0OkWN0uO41PiU1K6GSe2Zkb9VwAL6+havPQ+jm7QUm01uSVpECxSxXb6B6K0elWKzRPM8VLTMD5nBwubmwaNXHY6+ZdRp7oDgeDaPPxTD2zxGnc0PjMpcHhxtx7DcqDncYqW2zymjgM07WbATrPIONKyUzTucNmxo5BxLZRmlhpnShkoEniC7hcjjsojn0JP0c3aCk6niUYbbR2Ohu59S6TaMyYl4SmhnZI+MxNia4XAuNd767hefFrgbEWI2r2jcTroHQYrRQh4DHxzWcQdt2n9AuRpNGqfEt0eowQRShrKqQzHMLNja6591h7VByKK3NN9DPhm59TO0HOkWM4jNSN3p0zYmRNdduxu07XausK+g0Lgl3M5sfqa2WJwjfM2ERgg5SWtF78epbvddx+lYafR2LMI4WtlmbEQANXiM9g19S2ule9YRuPUdG5r2tljgiLQdevxz+hQmNpKn1OL0G3P4dJ8FnxCqxCWkbHMY2hkbXAgAEm5POt67choZ43Cg0iL5ANWaJrh7crrra4UYsI3EJ6gB7WzU8r9Z1/OOyj3WXkuG1sNBiEFTQmohnieCxzHgG99iiiFDc3yU0k0dxDRrFDRYixoJGaORhuyRvKD8OJeg4BuZ0kuBYfi1ZjUtI+eJspa6Nga3NsFyeRbfdkip5sIwh08bjO6pMbA0gEZm6x0Xsug0u0ZqcZ0VpMHoSxrYXR5s7soysbYDYeOyELindHHS7l+Aufc6UBoJuPotnaXmFPhVRiGNnDsKjfVSOlcyIAa3AHaeIC2snYu6x7c+q8HwKWvrnQGClbrDJCXEEgAeTyldHuW0NDhWi2IaRvjcC4PGZxBIjjFyB0n9ApNMkFFblKzVUG464UzX4tjTIJHfUhjDgDyZnEX6lotL9zvENGqQ18FQ2uoWm0j2syvjvsLhyc4Wmx7Hjj+JSVuIvqJHON2szjLGOJrRxAL1bQGfwluY1sVYZJKaMTwtMrsxyBl7X5ASbIVcHBXZ49ERW04heQJ2D5tx+sORa6WNzHEEWIOsKbHNRtLSGTgixBzBTHcFrWvlySF7BraCASOVWqzteNZY9VZorFBcL1Lc/0Cw3HqF2KYiJ+Db4Y4oWyWz22kka7X1alA3SNFMJ0YqaOSj3/eKsOG9GS5YW22E67a1U49q37bOIpap8QLSA+N2pzDsKyVFI10RnpSXxja36zelUz0Po5u0FLw19NJiFPDAybPLI2MDMNdyBb3qx1RUXHbNqjvaLcow+TB6Otr8ckpXTxMe5ro2BrXObfKCSEk3MdH4onyHSoWY0uNhFxC/nLr90XAK3HMGo6HD6ffmwy53N31rNQbYbeleUY5odW4DQisxOgMUBeGBzamNxzHYLDoVKOSOPcr3JE/c90LZpJQVddLiE1GynlDGmOMOzeLc3uehcq+SmqpHNk8R17NlA8ocRIXruh5hwjcerK5jXsbJHPNrIufqD9F4611Hqa2Ock6h4wUo1xNptNqjr6zQGnpNz75RTYhLv5hbI2BsbcpLnWAve+w3UvQ7czg0g0bhxOoxKamdM54axsTXCwNgbk8y6zdHnhwbQDDqBzSWudFFl1awxlz7wFs4KxmjW55hErW5GtEAc2/E92Zw6iUMnHck0+W+h4FiNFUYZidTQ1Tcs1PI6N45wdvxXdYjobFh+55Dj9XXSSyvhie2ndGLAvIsA699hW33W8ApziNJjMUb3trS2CR0ZFs/wBQ+0fotrutywUGh+HYc8PyOmawNabao2fuEJi2qp9Txs08U30D7O9G82PsPGoskL43Fr2lpHEQpokoR/Dm7QWYVlJveR8cr28Qe4G3QpOjw4S9UmaoZgs0NRLFqY4gHaNoPsU+OOglGovDvNc8D3qyWOkjdlfDO087glELDKPKkYc8E30jDG7zo9nUrXUbyC6FzZW/Z2j2LJmoh/Dm7QVzZqJpBDJwRxh4Qtti/wBTRBLXNOu6qyR7HXa4tPKDZbJ9ZSSMyyRSPPnOIuPaqRR4fKNRkDuRzgL+1KI8FX5ZIiipL9U8bZOe1ndYVd6p5Po5TGeSQausKRLFSxGz4Z29LgseaiH8ObtBCXFr9TRHkpZYxmy3b5zdY61i8YLYR1FLGbxidp5nhXSVVFIPHgeXecCAfcpIeKD5UiIyqmAyuIe3keMyuz08nlxOjPLGdXUVKiZh8jdRe13mucB70khpohd0E4HLmBHWhZY5VbaaIvBQ/wChmY/mPin3osuaiH8ObtBEI2Q9fr9jCaiGP6KG586Q392xYZaqWQWe8kcnF1LDYlZI4XyOysaXHkAuoOffOXCLC4lACVKFMyMfPyhp81njHuThTY9VPGGfad4zkJ2V+plI6WQtzPtGzznmyvzU0I1AzO5T4re8qLJK97sz3Fx5SbrGSShG9R/SiTLWSyNyl2VnmtFgo5eSqAErLFA+R2VjS48gUFblNmPWVkjjfI4NY0udyBSBFBB9M/O7zGHV7T3KySreWljAI2H6rNXWeNSW2KP6mZN5ih/8RJd3o2G59p4lZJWOylkYEcfmt4+k8ailxKtQPI1xHgvLyVbcoASpFPSyTvyxtuePkCFIxlN0jC0Er13cOoXNfitdI2wIjhaT0lx+C8z/AMNSDVaeX8LT8VtMI03xvBaWenw+eJsczsz88Icb2tqJ2Iy84KMab5PR9zPGoqzS/SKFg/8AESGpBcfKs8j9CFB3R61mjeh9Fonh8l6iqBdO4bSwuJPaceoLzLAcexDR/EuH4ZI1k+QxkvYHgg2vqPQFTE8cr8Vxs4tXStlq8zXXyANGW1hl2W1bFUyk3J2et7rLhhm53hmGNsC6WKK3Mxlz77KXFQP0k3FaWhweRm/Opo2gF1gXscC5pPESQesLyXSTSzF9J2U7MVlje2nLiwRxBms2ve23YrtGMaxvBpneB618DHm8jTZ0Z5yDq+KURGEpcI6nQ/c1xp+O01RjVNwOkp5GyOD3tLpCDcNABPGNqn7q+P0VRpBSUMcgeaMkSvGsRucRm9oAC0GMbomkFVTGlbiJY0iz3wxtjLugjWFxD3lxJJuVJrTxSu+T1XSrc0qKalgrtFp6qvlLszw6RodlIu1zCLX/AP0ul3NKPSqgp6t2k9RKykDBvMdTKHvYRrLr3Nm25SvJ8F050jwSlbTUWIE07NTYpmCRrei+zoVuN6b6RY5Tupq/EXcHd5UUTRG13TbaoMXul1PQNzfg+KbpmkuLUbRwYZhEQNRzv2+0NJ9qg4DjsDN3LEp6iQNiqpJaRj3HUCLBvWWW9q4nRrSzFtGmztwmSGPhBaZC+EPJte23ZtUGCN9ZVSzzPtdxkleec3KUWhjc3SPUdOdBcVrtLqjFaGnNXT1Aa4sa8BzXgAEEEjVqvdW0WgdBQYJV4vpzKYsou2KGe29t8248pxOoALlYt0fSSiZvFLXB0LBlYJ42yEDpOtc9jmkWL4/K1+LV0tQGG7GHUxvQ0agpLylKK2J8GvqHxvqZHQMMcReSxhdctbfUL8epY7lURDM6PQ3S2r0TxGWop4WVEU7AyaF5LcwBuCCNhGvrWx0v08xHSxkVJvDKSja4O3mNxcXu4i48duSy4xTqBojzzuGqJtxzniRI0xw3SGIPDXthafFibl9vH71BuVfI4ucSdZKxoxklulZ6BuM1u8abGnJ8WqpnstykWcP0K9M4FS6L1+lGlNcBaYtdGOMtDW6hzuebewLwDCMSqsHxSDEKF4ZUwElhc3MNYtrHHtW40g03x7SHD20WJVEbqcPDy2OEMuRsvbbtUGTTs1pnqce0lElS7PUV9UMx53OAt0a7L1ndtmEWB4bRx6hvzn25mtyj9V45h1ZNh+I09bTZRNTyCRhc3MMw2XHGuhx3SXE9IaaOqxSSOSSneGx5Ig0AbdYG3WpNccbd9kz1PTDB8Rk3L6LBsJo5KmfLAx7I7XDWi5OvnHvXH6FbmmLvxqnrMepxSUdO8SGJ7gXykawLAmwvtJWrO6ppUNQqaW3/APlYtbi+nmkuL0zqeqxJ7IHizo4GCIOHPbWVHJlTOz0rxiHSndRwPCaKQS0lHUtDntNw9+YOfblADbda3G6pTaT1uIYezR2GvMTInulfSvLQXF2oGxGwD3rxzBsVqsExWHEaAsbUQ3yF7A4C4I2HmK6r/tU0r9Zpf9KxCKZHq6LS2jpXOx5mJtoHkRv4TK5zLnZqJ5V6DuebzjO5xiGj2+iOpi36F/KA+5a63JcnqXmmO6cY7pBh4ocSnhdAJBJaOFrDcXtrHSocOI1uHzQYnhtTJTVAGRz4zY3HLyg8hU+h0Jb8ddjdQbmOlclfweSijijzWNQ6Zu925RY3PUu40yrqHQfc+j0boZg+tqIjH9rK76SQjivrA6eZcJNum6WyQb14RYw2tnZTsDuuy5OqqZ6ypfUVU0k00hu+SRxc5x5yVBhT9TFcrPTVD4ZWvYbEKOqqS8ZOLtHpGjGnlVo7hT44aJlZSOeX5DIWOiedusA6jtXJ6WaTYhpPigq6/KxrG5IoY75Y283KTxla6iqTDJsDmOFnNPGFfXUwZaSI5oX62nk5lJvOCyLxI9fUg3K6Pc9peG6e4PCRdoqBIehgLvgucIsVsMCxmswHE2YhhzmNqGNc1pewPABFjqKg5nZ6duq6W4vhOk1PRYViEtKxtM18gjt4znE7bjkC4qu0kxLSKjZR4riMsmR4ewPtlLrW1249ZWlxzGK3HsUkxDEXtfUSNa0lrA0WAsLAKC1xCI0xyUOqPeqTDZcc3GIsLw1zG1Jpmx2cbDO193NJ4r2964nRXczxybHKeTGabgVHDI17872udJY3ytAJ222rQaO6VYngxcykrJIGu22AcPa06itljOnWlk8JhfiW9wvFs9NE2MuH9w1hKJlidbodPobrdgxWPFtI8OwOjkD3U77SlpuBI8gZekDb0rc7tVQKPRzCsPjNg6e9vsxssP8AqC8cpKuaixCCsiIM0MglaXjMMwNxcHbrWy0k0oxXSaSnfi0schpw4R5IwwC9r7OhQYpNM9c3P66HS7QZuG17s9Rh8sYcSbmzXB0buoFvsWk3b3yT4hhsEYu2GF8jgOIudYf9K860d0jxPRurlqcKmbG+VmR4ewPaRe+wq/F9I8SxrFBiFfM01AYIwWMDBlHFYdKkvCt3m6GocCFbcrZ56erHzgEMvnDyT08ii1NJJA6z26jsI2FSayxNK48ojh5CkxVb2tyOs+PzXax7ORRSCFRQZxnKPQn73DP9C/e3n6jzt6D3qNLE+J2V7S08hWMOIUmKrkY3IbPZ5rxcKTTdGXXgjawgeQpmSCf6N29P8158U9B71gmp5InWe0g8XOhVwa5XQuiq5YxZrvF806x1LMH083ltMLuVmsdSgkEICQgWWS4ZLfSSZc0ZEreVhv7tqjEEKrJHMN2kg8oNlJFUJNVRG2T7Wx3WhPkl8CKHELJFUyR+Q8t6DtWbeIpR8zKL+ZJqPXsWCWCSJ1nsLTzhBtnHlEjhMUn00Lb+dGcp6tiKEQQiDxH6o3Yw9kQvZszv7w1veVZJDVOblBjYzzWPAC1O+FM6WbPNDolX8/YnGgn5GdsKng6f7HbChhx5FmhiklNo2F1tptqCFU4SfEfn9jN4NnPEzthXDC59uVhA2+OFb8xB9I4Sv81mwdJ7limrHyNyizWcTGiwTgs1iiuV8ydHhoY0OeWyHzWvAHWksFS5mRgjZH5rXgD28q1W+FUz8yEeNjSpRr+fsTjh8/2O2FTwdNyM7YULPzK4ElCm7G/T5/Yl+DZuRnbCuGGTniZ2wraelfI3fHkRxDa92xZX1kVO0tpW+NbXI4a/YOJTwbKGNK5KjNBheXXUEC31A4XPtV08VQ9m9xtjjiH1WvGvpWofM5ziSSTylWb4otEePjSqKJxoJz5nbCp4Om5GdsKFn5kz8yGW/H2+f2Jvg6b7H3gQYbPyM7YURpJK2MMDIIhNViw+rHxu/ZDSEYT9Pn9isGFPzAylrGcuYG6z1EUzo96hayOEcWcXPOVrqqsfO7XYNHktGwKKZCptFnlxQ8sUTjh858z7wKng6fkZ2woWdM/MoMd+Pt8/sTfB0/2O2E8Gz8jO2FCz8yywh0jw1ouSbAISnjbpR+f2JkWFzFw1Ntx+MDZS6mnkELaeny72NpzgZio88raKAwRkGVw+ccDs5lrHSXKnobynjxLalz68k04fOeJnbCt8HT8jO2FDz8yZ+ZQc+/H2+f2Jng6f7HbCeDp/sfeBQ8/MmdBuxdvn9ic3DZr7GdsKVJRyto2QtyXJzPu8beL3KDRM32dod5I1uPMNqsqqgyzPefrHUOQKTVSxxhddfiZjh05P1O2E8HT/AGPvAoWfmTPzKDLfi7fP7EzwdP8AY7YVfB0/2O2FCz8yZ+ZBuxdvn9iaMOnvsZ2wpjaKUYe+PxcxkB8sci04frU9rv8Aup//ALo/RSjXFLHzS9O5YcOmvsZ2wng6fkZ94FDL9apn5lBluxdvn9iZ4On+x2wng6f7HbCh5+ZM/Mg3Yu3z+xNGHTg7GdsKXBRymnlhfks4XbZ4PjBafPzLLBO6ORr26i03CcF4ZMafT5kl2GzX2M7YVPB0/wBj7wKleA2bMweJIM7egqHnQifhxlVfP7EzwdP9jthV8HT/AGO2FCz8yZ+ZCm7F2+f2Jow6cH6nbCnUkEjWOhmymF+0ZwbHlC0mdVEliiZpDLCDtL5/Y2M2FzB5y5S3iJcBdYvBs/2O2FmpZ21MPBpiAf4bydh5OhQp2Pikcx7bOG0KS81irclx+5m8HT/Y7YVfBs3Iz7wKFn5kz8ygx3Yu3z+xOGHzjzO2FMpoZ42mORrHxO2sLx7lpc/Mm+JZaGWEHaXz+xtp8LcXEwFrmc7hqUc4bOOJnbCw01W+B92HbtB2FTJIo6uMy0os/wCtF3KeDWsWRXFc9jB4Om+x94E8HTcjO2FFfcHYrM/MoMHLGv8AH5/YnDD5x5nbCl08VTE0scI3xnaxzwQtNn5k3xLLRywi7S+f2NzPhjXjNAQCf4ZcDboKinC5wdjB/wA4UJsxabjUQp8dbHM0Mq25rbJB5Q71PBopYcj5VGPwbPyM7YTwdN9jthVnpXNZvkREsXnN4ukKGSRxKCk1CD5j8/sTBh848zthSIqeqY3Id7cw7WOeCFqc/MmdCI5YR6L5/Y278ObICW5YneaXgjrUc4XPa+VluXOFB3wrPDWSRjKCC07WuFwfYnBbxMMnyjL4Nn5GdsJ4On+x94EvTz+Sd5fyHW0+3iWKaCSLW9lgdjhrB9qcBxxpWlf8/YzCgn5GdsLPFBVRty3Y5nG1zwQtWXEcSpnQqskI9F8/sbngDJRra2F3KHgt6toRabfCiWi3jYn1iWgErNDTySnxG3A2nYB0lZ700P8A67+po+JWGapfIMpNmDY1osB7FBjsjH9Rmy08HlHfn8jdTR7eNYpqqSQZSQGDY1osB7FHJJVEKvI+i4KkkqiIhmFUC6uawuI1KfHRtiaH1bt7bxNHlFDSGOU+hEgp5Jn5Y2lxU3JTUf0lp5h9UeSOnlWKet8QxwN3qLkG09JUJziVJruhj/TyzPUVUkzrvdqGwDYOgKOSSqIoMJTcnbCIg1oVCyxROe4BoJJ2ALJTUz55MrG3O08ymPnio2mOmOaT60vcpN4YuN0uEVDYqBoLwJKjzdoZ08618875Xlz3Fzjxqx7y43JVigjJlvyx4QREQxL2xSOF2xvcOUNJQxSNF3RvA5S0r3DR2obo/uZUtXIwuENKZ3MBsXFxJt7woGDbpFFiuJwUE9BNBwh4Y15kD23OwEWXlfjssnJwx2ovrZ0eDFVb5Z46xtytowCgpw9wHCHjxQR5A5eld3uj4Ph2GT02LQQtifK4sfEwANe61w63Fx39i4vR/DZdI9I6ejJJa92aZ3msG33avau3FqYZMPjdEaKPg/8Akal7JnnNvbzfXfKVgX0pT1dPHXnDIPFdTwMkyDY1hJa0e5fPukdJwHSTEaW1hHUPA6L3HuK59JrfxMnFxr1McuPbzdmvaxzzZjXOPMLqjmlps4EHkIsvT9xumNsVq+Xe4h7yfguK0zquGaY4rNe44Q5gPM3xR+i1hqN+eWJLp6lHCoKXc0rWuebMaXHkAurixzX5XNLTyEWXfbj9Pnx+tqvQ02UHnc4fAFNI74ruvQ098zY54YvY0Bx+Kh6qs0sVdFdlo47ipdzkAx9Nh7nOY5rpjlF2kahtWucbler7sVWRh+G0t/pJXykdAsP+orzbAqY1uP4fTWvvtQxp6MwurYNR42HxWq6ls3ElFEN0cjRd0bmjlLSEEUhbmEby3lDTZes7sVUW4NQU2b6WodIRzNb/APZT4icI3IL3LXDDyf8Amk//AKXMte3ihPb+p0PB8zV9DxRERemc5VoJcAASTxBbJsUgwp943j50fVPItlueU3CdOMOFtUbzKf8AlaT+tl7lOGVcVTRl1yY8jweR4K83Va/8NkUNtnXghabPml21VbG94uxjnDmaSr5IZG1JgykyNfkygayb2t1r3zRTC49HsEo8OJtUyh0ktvrPtd3sGoLXV6taaKdW2ZY8e9s8Aex7PLa5vSLK1d5uu1Rm0np6e9xBTDrcSe5a/c6wPwxpIySZmako7SyX2OP1W+06+gFXjqV+H8aSriyrh59qOXMMoBJieAOMtKsGor6OfPDisGKULHFxjzU0uv6zmX/+S+cnsdG8scLOacpHOFnpNW9Tdxpr/ktkx+HXNk5vz+Hlu18JuOdp2qzwXiBi30UFUY9ufeXW67L1Dc9wOiwzRzw/iDGumkjdKHOFxFGOQcptfqVv/afGzFhBPhr46YvDTJv13NB47Wt7LrOWsySlKOGG7b1dm8oKUVKTo8lIsbFXCGUgERPIOwhpXou6lBgs8FPiOHVFI+sMm9zCCRpL2kEhxA4wRt51lw3dOp6HDaWjZhMxEETYwROBewAvsWi1WSeJTxwvuulGHhpSakzzbeJvRSdgqhhlAJMTwBxlpX0JpDjwwLATiU0L5Ddjd6D7G7uK/NrXnekW6OzGMBq8Piw+SB1Q0NzumDgBcE6rcyxwa3Nn5jj4urstPFGHWRwMbJCAWxvI5Q0lbQRSV9PZ0bxUMGo5D447161o9UN0f3M6arlYXNhpTO5gNi4uJNveFohusQE68Im/1A7lMdbmySkseO0nXU1go41Un19Dy2WJ8Z8djm/3AhN5l271J2Cuz0mxb5ZVtDJTwPi3siExOfmPjO2r0nSrSOLRbDKeZ0DqgPkETWNfl1AbfcOtXy6vJj2R2eaXpZR4Fy2+DwF0b2C72OaOdpCtXuOjWmGH6WTzUMtC6ORsZfvc1pGvbsP6rzPT7CKfBdKZqejbkp5GNlYzzM20dFwVODVvJleLJHazOeNKO5O0c0ssMzo3hzXEOGwhYkXeZptO0ba8Ve3XaOott2B/7rXzQuieWvbZw2hWNeQVsYqiOpYIqs6x5MvGOlT1Om45lT4Zq0UqqpXwPs4ajrBGwqKRZQc8ouLphVBsqIhUkU9TJC7NG4g/qpn+GrOSCY9k9y1auDiENoZWlT5RnqKWSB1ntI5OQqORZTaetLG73I0SxeY7i6ORZH0kc7c9I7NxmN3lDvUlnjjPmH9GtRZHxua4gggjaCsag52mioJCzw1MkXku1Ha06wfYo6IWUnHoTv8ADz/+g/rafiFhmppIrFzfFOxwNwfasAJCzw1MkV8rtR2tOsH2Iaboy/UYCCEU3NTT+U3eX8rdberiRKHhX0ZDyuTKVO4VT+qR9opwqn9Tj7RUk+HD3vqQcpTKeRThU05/k4+0VmhfFK8NZRMcTxBxQlYYt8S+prAwkqVTUMkoLtTYxte7UAthKaOnZZ8LDL5rHEgdJWGXEmSAB9OwgbBmIASjZYceN+eRa6WGlFqVuaT0rh+gUGV75HFziSTtJUo1dOf5SPtFU4VT+qR9ooVntlxu4/kg5SmUqdwqn9Tj7RThVP6nH2ihl4cPe+pBylMpU7hVP6nH2irm1FOf5OPtFB4UPe+prwwlTKSiMoL3kMib5TzxLYMbTNg32enZG0+SASS5YZcSjewMdTsLW7BmNglG8cGOHM2YqipDYzDTAsi4zxu6Vr3BxKnGrpz/ACkfaKpwqn9Uj7RQpOpvmX1IOUplKncKp/U4+0U4VT+px9ooZ+HD3vqQcpVWxOe4MaLucbD2qbwqn9Tj7RWz0aEFdpLh1MKRg3yoZc5jsBuf0VJtRi5dgsUPe+p6/jeBy4lol4Gpp2wExxx53NLgA22qw6Fzujm55DguJR4jiGIMm4Mc7GhmRoI43EniUndFrpYGYfBDI9hkc+R7mSFlmgAbR0qZohXwaQ6KSUs5MgjzU0uc3JaRqJ9h9y+Zj4+PS+IpeWT57na8cbUn1OD3SdIYMZxGGloH75S0gPzg2PedpHMLWv0rqdzHB2YVgEuL1lmSVTc2Z31IW6/frPUuMwnBeHaX+BZKNrTFK4TuDj4rGnWfbxdIXpOlOlVJorHSQcFM75GnLCx4ZkYNQOw9HsXZqko44aXBzfP8fcySW5zbOY0FxqTFd0PFaqTMG1cDt7aeJrXDKOpc9uoUfB9NJ5ALCoiZL7bZT72rs8F3RqfFMYpaDwY+E1EgjEhmBsTs1ZVB3WY44pcNrHwNkzNfESSRa1iP1KYXKGtipR22q630/wDhVxjLH1NpuV04pdDTUPIbv075C46tTbC/uKhzaMaDTzSTSYoC+Rxc48PbrJNzxLZh7cJ3Kd83sMtQ3yA8b/8A+l4/wmn9Tj7RTT4ZajJkyRm48+hZqEUouj2/RTBcFwqGd+BTb9HO4CR+/CQXbxXHSuG0OjOJ7plXiLhdjJZpQem4HuK6nQ5zMP3OhWCMRAxy1BAPTb3NC5zc8rqen0l4I9rYpJ6c5df17g5faAsscZKOoldtcWaKMaT7EHddqDLpHS042QUwv0uJP6ALWbm1KajTeiJHiwh8p9jTb3kLsNONFcRxDGjX4fRRVjZWNa4GXI5hAtxkCy2WhejBwFs2IYi2CCpdGW2a+7YmbSS7ZfV7lstTihoVGMuaqvWzJ4bnubOX3WpHVWkWG0Mesth2c73W+AXSbpjxRaCto2G2eSKEDmbr/wDiFypxKn0k3TKZ0UDZIjUMbG8k3LGa729hK7LT7CMRxmno4aCkjqWse58meUMsbAD4rNpYp4Mc3VcslRUtzT6niGUplK7Sr0Pxijo5qqowqnbDCwve7hINgBc8a5nhVP6nH2ivchkhkVwdmDwxXWX1Ov3IqUv0iq6kjVBTEDpc4D9AV3+EVu/aY49Bm1RCENHQ3X7ytDuTRRvw6vqmQtj3yZsWok3yi/8A8lE0SxVk+ndbIGhrauaVl7+Va5H/AErw9TDxsuZ+6vudWKKjGrMej+jjZ91DFqiRl6agqDI0EajI7W0ey5PsC6jB68YtpjissTs1Ph8TaWMjYXl2Z562gexU0qxGn0YwSurYQOF1svicRc8tAv7Gi6g7l7GN0anq97Ee/VDibEm4aAL6/aufJKWXC80vhFf8kRiovan8TzjT2c1em2JvBuGSCIf8oA+C9M0co4tDdBX1VW20+9monHGXkeKz9B1rkNDKKLSPS6erlpWGCGQ1EjySczi4lo9p1+xdfpTp1S4BigoeCOq5QwPkLZA0MJ2DYddta6tVuns0uNXSTaKRjGLc7NXuTV0tUMZNS4umknbUOJ4y69/0XnullGaLSzE4ALNbUOLRzE5h+q9V0X05g0hxfgDaB1M4xueHGUOvbitYLmtPIaKDT6lNdTtdTVQidK8uI8W+V2zmCtppyhq5747bXTr0IlCMoLkm6D6Z4azA4cJxh4p3QMMTZHtvHIziB5Drtr1LZV+g2j2ORGow2o3kkWD6eQSM6v3Ci6S6B0zaOOTR7D2Pma4543THx28ViTZW6DaOYth+K8LrKVtBCGkFglzOkNtQsDs49aylLDtlnwZNr7fY1jHjbI850iwCq0fxV1FVZXas8cjNj2njHcsOBUhrMew+mtffahjT0Zhddlum4rST6Qx0zImTmkiyPdmOpxNyNXJqULc9ENXpjRhtKxu9B8uYOJtZp+JXqRyyek8SfWjm8KG6rOo3YKjLgtDTNNt9qC8jma3/AOy8lbE57gxou5xsOkr0fdWrohjVFSvibLvVPn1ki2Z3/wBVzGjQgrtJcOphSM+cqGXOY7Abn9FloV4WkUn8WWyQjKfLPYcVo8MGjLMNxaoFPRmOOEuMojvlAsLn+1cmNFtAbj/vVv8Ar29y3en2E4hjNFSQUFIypDZXSSB8oZbVYfqVw50Gx0Ak4PT2H+ZHevN0kYPHbzbW30NpxTfK+pB0Sgjl3QqaGjzcGbUuLLm/iNuRc8ewL0nTXReo0njo2Q1kdOyAucQ+MuzE25OhcbuXsiqNJ5ZG07GcHp3HM1xOskN71I040inpNMH08MsjWQMjBySEa7ZtmzjC6c0cmTWRjjlTiuohGGym+Gb/AEb0aw/QmCpxHEMQY+RzMhlcMjWN22aNpJsvLtK8WOO6RVNe1pbE4hsTTtDALD28ftXr2kEMOkmg5qIo2zExCpiH2gNY6swXi5qaf1OPtFX9nLxJSy5Hc+hTJCKSjdIg5SmUqdwqn9Tj7RThVP6nH2ivYMPDh731IOUqrQ4FTeFU/qcfaKcKp/U4+0UHhw976laapszep275CeLjb0KlVRZG77Ec8JOpw4uYqoq6cfykfaKzRYlHGCGU7AHbRmNihuvDkts5fU1RYQUylbwimlg32CnY/KPGYSbhQ3TwA/8Ag4+0Uozlp1HrL6mvylMpU7hVP6nH2inCqf1OPtFCnhw976kHKVkY57SCCQRsIUrhVP6pH2inCqf1OPtFCVCK6S+plbPHUNDatpzcUrRrHTyrDUUD4252ESRnY9vx5FcKunH8pH2is0WJMivvdO1t9vjHWhv+XNVN/U1ZjIVMp5Fu4X0VQD8yxkvI4kNPtWGcxwvLZKFgP9xSjN6dJXu4NVlKZSp5qacfycfaKpwqn9Tj7RQz8OHvfUggFFO4VT+px9oog8OHvfU1+tXNaSVJpqOSY3aLNG1x1AKRv0FJ9ABLKP4jhqHQFBEcXFy4RbFRhjBJUv3pnEPrO6AqS1uVhipm73Hxn6zukqLNO+Vxc9xceUlYSbqSzyqKqBc55KtuVRFBzt2Vul1REBW6XRZ6enfNIGMaSShMYuTpFkbHOIABJPIti2OKiaHzgPm2tj4h0o6SKhaWwkPn1gv4m9C10khe4kkknaSp6HT5cPxf0MlTUyTSF0jiSfco5JRUUHNKTk7ZW6XVEQgrdLqiICt1scEqqyhxSGqw9wbUxk5HOaHAarHUdWxQY2FxAG1bN7m0EGRpHCHjxj5o5FDSkqfQ2xQvzPoifpLpBW4o6OOrnErom5S9rA2/HawUHBdI8UwJ0xwyoEW/2zh0YeDbZt6VqnuuVYqeHBx2Vx2IyZXKVo6Cn0xxqnxSqxGKeFtXVNa2WTg7NYGzVbV8VrsYxatxmvNZiM2+zFobcNDQANgAGoKAiRxY4vclyZuTfFmalqZaSrhqYHZZYXh7HWvYg3C2uN6U4vjtMyDE52SxsfnaGxNYQbW2gLSIpeOEpKTXKCbSo3+IaXY1iOEnDaqpY6ks1uRsLW6m7BcC/EFobqiq0XKQhGCqKoNtvk6mh0oxiTChhT6hgw+OHI5ghaDkHFe11z0tRIanfmvLZM2YOabEHispH0GHfanP4R+617jcqY44wT2qrN8kmoqJ19HujaR00IjdPBUWFg6aK7usEXWtxvS3Gsbi3mtqyINphiaGMPSBt9q0KLKOmwxluUVZi5yapsm4VidVhOIR1tC9rKiO+VzmB1rix1FdB/2iaT+vRf6aPuXJIrTw48jucUyFKS6M6Wv040gxChmo6qsjdBM3I8NgY0kdIC5u6oitDHDGqgqDk31N/g2luM4NQmjw6oZFAXF5Bha43O3WRdYsOrqjD4m1tLJkqIqgPY4gHXY8R6VphtWwb/wp/wD7o/RFjgr469fib4W+f2Zlx3SHE8dkhdidQJd5BDA1gYBfbqCk4fpfjWHYSMNo6lkdKA4Zd5aT4176yL8a0LtqoqvDjcVHaqRjud3ZvME0pxfAqV9Phk8cUb353Xha4k2ttIWrrqyor62arq5DJPM4ve46rkqOisscIyckuWRubVWTcJxOrwjEI62gkEc8YIa4tDhrFjqKkY5j+I49LFJiczZXwtLWFsbWWBN+JapEeODlvrnuLdUdNhGnOPYTTNp4aps0DBZjJ2Z8o5Adtua6k1m6FpDWxmPhMdO07eDx5SfablcgqjasnpsLlucVZZZJL1J+IjNIJ2+TMM/t4/eq4LjNdgda6qw6RsczmFhc5gfqJB2HoSE79QPj+tH47ejjCgOFit5RUlTXBfL1U16k3F8WrMZrzWYhKJJy0NLg0NFhs1BWYZiNTheIRVtE9rKiIksc5ocBcW2HVxqGijZFR21wY27s63/tE0n9di/00fcrX7oWkz43MdWx2cCDanYNvsXKIsfwuD3F/RfxJ9za4HpBiOAyTPwyZkTpgGvLo2vuBs2hRcQxCpxLEJq2skD6iZ2Z7g0C52bAoiLVQipbkuStuqOs0e0vxTDaRtBBUtZT3OTNG12QnpGxc9WxSR1DxIACTfULDXyKM11itpA9tbAIJCBK36Nx4+YpHHCLbiqbOmDWWOx9fQ1SXWSWMseWuFiNoKxK5zNNOit0uqIhBW6XKoiAzwVD4nhzHFrhxhbDLFXi7LR1G0t4n9HOtQsjHlpBBsRyJZtjy15ZcouljcxxDgQRtBWLWtoyeKsYI6k5ZALNl71EqqZ8Eha8a+I8RQmePjdHlEa6XQiyohgVulyqIgL2vIU2CtOTep277FyHaOgrXqt0LwySg+DZSUbZWGSkdvjeNh8od6gPYWlXRTOjcHNJDhsIKnCohqhaqGV9tUrR+oQ28mTpw/kazWimVFE+IZtTozse3YUQxlCUXTKVNbJNqNmsGxjdQCilxKtRCJTlJ2wiIhQIiIAqgXVWtup9NSNEe/VJyRDZyu6ENIY3N8GOkpHTEnU1g8p52BZpqtkUZhpBlafKf9ZyxVdWZAI42hkTfJYPioRN1JrKaxrbD+yrnElWoig5+oREQgIiIArmtuVQC5Wyo4GMiNTUD5tvktv5RQ1xwc2XwMbQwCeQfPOHzbSNnOVrppHSPLnEkk3JKyVVQ6eZz3nWfco6llsuRPyx6IoiIoMAiIgCIiALPTRGWZrG7XGywjap9IN5ppZ+O2RnSf2Q1xR3S5MdfKJJzk8hoyt6AoaueblWoVnLdJsIiIUCIiAIiICo2rYM/wCEv/8AdH6LXjatgz/hL/8A3R+ilG+H1/ZmvdtVFV21UUGLCIiEBERAEREBKopt6qGOOy9j0capWQ71O9g1gHUeUcSwNNip83z9DHLtdH4jujiQ6I+aDj2NciqdRVEMAiIhAREQBZI3lrgQSCOMLGqoSnTNs4DEKcvb/wCIjHjC3ljl6Vq3tylZKeZ0MrXtNi03Cm1cTKiHhUAA9Iy/knlU9TqaWaNrqjVornCxVqg5QiIhAREQFzXEFbCnq2ujENSM8XEeNvQtaqg2Q0hkcHwTaujMQD2HPE7Y8KERYqZSVbobtID43eUx2wrNPSMkjM1LdzONvG1DVwWRbof0axFc5tirUOfoEREICqCQqIhJLpqySA+IfFO1p1gooiIaxzziqTCIiGIREQBXMbmICIhaKtm0jp46RgkqhmefJi+JUOqqnzvzPPMANgRFLOrP5PJHoRibqiIoOQIiIQEREAVURATqGlEpL5DliYLud8FSuqd9ks0ZY26mNHEERT6HZPyYlXqQr3VERQcYREQBERAEREBext3BTa470yOnB1Rjxv7jtRFJ0R4xtkA7VREUHOEREAREQBERAVG1bBn/AAl//uj9ERSjfD6/szXu2qiIoMWEREICIiAIiICqnYe4Oe6F5s2UZSeQ8SIhthfnREmYWPLSLEGxCxoiGclUmEREKhERAEREBVS6KpdBKHAXadTmnjCIhpCTjK0Za6ma0CaE3hk8nm5lryiKWaaiKUuCiIig5wiIgCIiAqs9NUPhlD2GxHvRELxk4u0TnQxVzC+ABkwGuPidzhayRhY4gixG0FEUs6M0U8an6ssREUHIEREAREQH/9k=",
        "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAABAAEFAQEAAAAAAAAAAAAAAAUBAwQGBwII/8QAVRAAAQMDAAUFDAYFCAkDBQEAAQACAwQFEQYSEyExB0FRYdEUIjJUcYGRkpOhscEVFkJSU+EjM0NVYiQ0NXOClLLwJSY2RGNydKKjF0XCZNLi8fKE/8QAGgEBAAMBAQEAAAAAAAAAAAAAAAECAwQFBv/EADQRAAICAQMDAgMHBAIDAQAAAAABAhEDBBIhEzFRIkEFFGEjMlJxkaGxM0KB4cHRJGLwcv/aAAwDAQACEQMRAD8A5CiIqmgREQBERAEREARFUDKEgDKzqOlMuXvdqQs3vefh5VSjpNrl7zqQs8N55uryqtZViQCKIakDPBb09Z61Ru+EdEIKK3SMg11Ow6rKOMtG4F3EqrbjDn+ZwqJLiqaxTYh8xJM2GWqppJY6gPjZqHWIAOu444KCmfrPc7GMknC8a5wvJOVKjRXLmeQIiKxgEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQFzZps1I93w+JQp3fD4lCqW/B09PH+IjtmU2ake74fEoU7vh8ShS34HTx/iI7ZpsypHu+HxKFO74fEoUt+B08f4iO2abNSPd8PiUKd3w+JQpb8Dp4/xEcI1l0lJtSXvOpCze95+HlV7u+HxKFWKqtMzWsa1scbeDG8M9KW2So4483ZWsqxIBFENSFngt6es9awSco45VFZKjGc3J2wiIpMwiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIOKA9tYSvRiOFLWGGN7qiQxtmkhhL443DIcc9HPjip6op7dV25lRUziNwcAZGQau8jwcc+OlYTzbZVRooWjSNmVQtIWymis2f6Tk9iVZq7TC6ldUW6oNSyP9YNXDm9eOhSsyI2s19MFZGxOVJU1ir6iFssVOSx28EkDPpV3OMe7KpNkLgpgqf8Aq5cfFj6ze1Pq5cfFj6ze1V60PJbayAwUwVP/AFcuPix9Zvan1cuPix9Zvao60PI2sgMFFP8A1cuPix9ZvaidaHkbWQOselNY9Koi2KldY9Kax6VREBXWPSmselURAV1j0prFURAV1iqZREAREQgIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiKoaSgL9PUSQSNkie5j27w5pwQsiqudTVkGomfIRw1jwWBqkKmCq7U3ZNsvbUk8VnW2smpalssLsOHEHgR0FR8cZJU9b6OGkphX3Afo/2UPPKexUyNJUy0bslxb6N0P0psH7LU1zTY4u/+1a/cLhUVFQ6V8jgTuDWkgAdAV43uqNf3Vr4eNwb9nV+7joVyvpIa2mdX29uGj9dAOMZ6R1LCEXB+ss3fYie7JfxH+sU7sl/Ff65WO+MgrxqFdO2JS2Zfdkv4r/XKd2S/iv9crE1CmoU2oWzL7sl/Ff65RYmoUTahbPKIiuVCIiAIiIAiIgCJgphCQiIhAREQBERAEREAREQBERAEREAREQBERAEREJCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIhAREQBERAEREAREQBERAEREAREQAcVK2uijqGzTTvcyCBoc8tGScnAAUUNxUlba/uQvDmNlikbqyRu3Aj5FUyXXBZVfJN1WjUhiZJRxyEO4xylusOvI3ELCOjlxz/ADY+s3tXisvG0hbDTsMELTrY2hcXHrKjzWy5/Wv9YrCKy13LNxJqG2MtrTVXVgAb+rgyCZD2KJuVfLWVBlmdvO4AcGjoCxpKh7/Cc4+U5VgnJWsYO7l3Kt+yK6xypG21c1LUNlhdhw3EHgR0FYEbCSthpKWG2UzauvYHyvH6Gndz/wATupMjSVCNmQ+ntFWdt3Q+lc/e6IR6waefB6F4+jbR+8pPYlefp6Ibvoyj9VPp+L92Unqrm25Pr+xpcT19G2j95SexKfRto/eUnsSvP0/F+7KT1U+n4v3ZSeqlZfr+wuJ6+jbR+8pPYlF5+n4v3ZSeqiVl+v7C4mroiLuMgiIhAVWjKNblZ9HSB7TNMdSBnF3T1BQ3RpCDm6RYipJpG6zInuHDICuCgqPwJPVV2e4SF2IXGKNow1rTjAVoV9R+PJ6yr6jasS4dmULc2OASVIlbn7jfBHWsGrgMExYTkbiD0g8FmtuWtBs6hrpB1PIz5elYNVO6eZ0jsDPADgB0JG75Jy9Lb6THREVzkCIikBERAEREAREQBERAEREAREQBeg3Ko0ZKyYmZVWy8Y2WdRNRTENnq5aM1UcOYQCS7WHNx3LF2PUq7kzd4JJK0YOomopejtdTWl4potcsxrd8BjPlVmSldFK6ORuHsJa4dBCbkHgkldcEdqJqKSp6KSonbDCzWkfwGcZXurt09HKI6mPUeRrAZB3eZNy7DoSrdXBFaiaiztisuqs9XSQtlqIdRjjgHWB3+ZNyCwSabSIbUTUWdsVlx2erlpDVRw5hAJLtYcBx3I5JCOCUuyIbUTUWdsepZNJa6mtLxTRa5ZjW74DGfKm6hHDKTpIiNRNRSMlK6KV0cjcPYSHDoIVaeikqZ2wwt1pH8BnGU3EdF3VEbqJqKVq7dPRyiOoj1HEawGQd3mVjYpuJeFp00YOomopmqs9XSQtlqIdRjjgHWB3+ZYmx6kUkxLBKLpqjB1F5LcKbZZ6uWjNVHDmEAku1hwHHco2SPCKSZWeGUVbRiFF6eMFeVcwYREUkBERAEREAREQBERAEREAQFF6a3WKgFMlUUrT2WtqKfbRU7nMPA7gXeQcSsN9OQeCqpxb4JpmMrkceSrjYN+9TtLTQ2unbWVrA6ZwzBAf8AE7qVZzSJSspS00Nrp21lcwOmcMwQH/E7qURW1ktTO+WZ5c9x3lK6slqZ3yzPLnu4lYROVEIc3LuG/ZFS8lNYqiLUqV1imsVREJK6xRURASH0bVfgP9yfRtV+A/3K9sq77s/pKbKu+7P6Ss7Z29OHhln6NqvwH+5BbKr8B6v7Ou+7P71dhjnGX1UksUTeJLiCeoKNzJWKDfZnmltUrpMzMcxg3npPUF6rIKubAbTuZEzwGDm/NY9XcZJZO8c5jBua0O+KsNrJg4ESvyP4ilSfIc8UVtVmM8EFW1LyMZXxmWIBtQBl7B9rrCi3sIKunZzZIbeV2PGSiIrGQRF7YzJQJWeQCqhhUm2jp4GN7slcyRwzqMGcDrVRHbc/rpvVVNxv0H7tEaIieAJ8i8ubhbFG2IUR7ifLrAne1vfE82epRd0x3QOG01BtMcNbnRStlsmBQjdkeiIrnKERFICIiAIiIAiIoBcj3lZ9OzKwYhvUpSNJwqSZ04VbNvtrP9VHj/hyfNazswtstrP9V3j+CT5rXtkVzRfLPZzpOMPyJXRVmJKnyN+JURcY83Gp/rXfFT2jLMPqfI34lRdfGe76j+sd8UT9TJml0Iot2OPF4pj/ABH4FZWk7M3GP+qHxKWaMi7U/lPwKyNI4818f9UPiUv1hJfLtfU17Z7ito0kZm1xD/iN/wAJUFsjhbJpCzNti/rB8CknyhhSWOZqGzC2i3s/1WkH8EnzUFsjngtkoWEaNSD+CT5pN8DTJKT/ACNQ2a2DRVmJKnyN+JUVsj0Kc0ZjIfU+RvxKmb9JXTJLKiBuEebjU/1rvir1jjxeKY/xH4FXK+M/SFR/Wu+KvWaMi7U/lPwKN+krGK6qf1Gk7M3GP+qHxKhtnuK2HSOMmvj/AKofEqJ2RxwSL9JOaKeVsndJGZtcP9Y3/CVrGzC27SBmbZF/WD4Fa3syog6RbVJPITlCzGisg/4cnzWl1DMBb1RMxoxIP+HJ81plUwgK2N8sz1a9EPyIiUK0r8w3lWF0o8SXcIiKxQIiIAiIgCIvcbclQDzqlUwVtVHYIZSIJHzGpLA92o0FsYPDOd58yxpdHLgHENpnOAOAQRg+9YrPC6svsZryKbfo/cQ0k0j9wzxHaomSIt5lpGcZdirTRaVyI71bQHCsDdqSrpnTx1glpQwRMaWTE60JHHVHP5ulYlTfaczPLbdSuaXEgvbvPWVrAkI515LyVzrArtlt7Ni+nomnLbZRgjgdVQ9bWy1U7ppnlz3HeViaxVFpHHGPKIcmwTkoiLQqERFICIiAIiICbxceif0pi49E/pWD3XUfjSesU7rqPxpPWKy2s7urHyzNxcf+P6VblgrpRiRkzwOGd6xe66j8aT1iq911H40nrFKZDyQfez0aCqP7B/oT6PqfwH+hee66j8aT1inddR+NJ6xU+op9l9S/DSVcbw5sMgcN4ICy6mifVRGYQmOYeG3GA7rCjRV1H40nrFe2VtQHA7aTd/EVDT7mkZ46280WKimkhdiRhacZwQschbPE+G502zkAbK3o5usKOktVSJCBEXAHiOBRT8lcmnfeHKIxkZJ4KTaxtvjEkgDqlw7xh+x1nrUhQ27uaPbSMLpfssHN+ajbhE0sM7C/wy14fxBUbtzov0XihufcwJZnPeXOcS4nJJVvXK8nii1o4nJtl1szm72uIPUcLw52V5RKI3NhERCAiIpAREUAImCq6pQmiiq1uV6DCsmCAk8FDdCmVp4iSNym6KmJxuVKGjyRuW5WPRqsrY2yMjEcJ/aSbgfIOJXFlzqPc6cXBct1PjR1wx9h/wA1C9ydS6LT6Puioe5jO05BBcGnnWP9Uh45/wCL81w/Mx8nozzRkkjWrBTar593M35qOrKXNbOcftHfFb9SaPGkLi2oD9bHFmMKzJoqJJHPNWAXEnGz4e9PmY97Es8XBI0y1UpFyhOOc/Aq/fabWrWHH7MfErboNGNhM2VtUHFvMY8fNe6rRvuqQPdUhhAxgMz80+Zj3sLNHpuJzvuQ9Cnr3T61vjGPtj4FT/1SHjn/AIvzWVU2E1MQjdO1gBzkNynzMfIhniotHOO5D0Keo6fFge3H2X/NT/1SHjn/AIvzWVHYDHSGnE7S0gjW1enqR6mL9xjzRi2c47kPQpiwU2q+fdzN+a2X6pDxz/xfmsik0dNIXltQH62OLMYT5mL9yMeaMZWaDWUua2c4/aO+Ku2qlIuUJxzn4FbpJoqJJHPNWAXEnGzzj3qsGjGwmbK2qDi3mMeM+9Pmo9rIWZbrNRvtNrVrDj9mPiVGdyHHBdEqtG+6pA91SGEDGAzPzVj6pDxz/wAX5p8zFcWJ5k5NkBe6fWt8Yx9sfAqB7k6l0epsJqYhG6drADnIblYv1Sb45/4vzRamC9y2XNGUrNdpqcjR6QY+w/5rTaymODuXXW6PuZRupmztIII1i3HHqWq3nRespInSajZogMl8e/HlHFaY9TG+5TNlU4pI5fUwkE7lhObgraK6j47lBVEBaeC9KE7PLmnZhIvZYcrzqlbWUplEVSMKiEBERSAr0Hhb1ZV2B2q8HoVX2CN2pROYI5paRr6prBqjujVdI0cCWcSoGprKh8rnunfrOJJw8hTNNdaWOpkrRUxhsuHPhdGTICBwaeHnWDLpJOXEiGmAzuzFlcMYyt8GzaruYEdZUMka5tRJrNOR35Kz6iCO8wOqKdoZWtGZYhwkH3m9apHpA+RwbU01O+F257Wx4JHlXmqpjSOjraCVzqdxzHIOLD0HrV3afamQa/LGWk7laW0VNPHeIXVFO0MrWDMsQ4SfxN6+pa7LGWnguiE9xRqiyiYKYK0KhEwUwUARMFMFAETBTBQBEwUwUARMFEBLbO3fjTeqmzt3403qqL1ymuVTa/J09ZfhRKbO3fjTeqmzt3403qqL1ymuU2vyOsvwolNnbvxpvVTZ278ab1VF65TXKbX5HWX4USmzt3403qpqW78ab1VF65TXKbfqOsvwomY3UDHAtqJwRzhqzobhTMYIxM9xzuc9vgrWNcqokKhws0jqnHsiZlqailnc2Ul4cN4LjgjpB5lg1dXtWhjGCNgOcA5yeknnV6mqGTRCmqj3n2JOdh7F4kt1SHkCJzgOdo3FEku5M3Ka9PKI48UwVIMt1STjYPHlCyZLdE1whzKJXZ1XkDVcehW3IwWCbV0QyL09uCvKsYNUERFICIiAL01uV5HFXoxvUMtFWz2yPPMrzYCeZS1jtBuQlImEezxxbnOc9im26Lkf7232Z7VjLIk6PSxaPJOKklwanHTZPBSdHR5I3Kfj0ZIP86b7M9qk6TR4tx/KAf7H5rCeVUaPRTj7GRohYY66d0tQ3NPDjLfvHmHk6Vtl5vkVrxBDGHzBo3cGsHNnHwV/R2mbSWoRg5Ou4uOMZK55dqt8s8s0hy57i4ryaebK79jlktrolZtK7iHEioa3PMI24HuWOdLrl41/429i0urrSHHesB1e7PFd0dLFrsZPJR0L633Lxsezb2J9b7l42PUb2Lnfd56U7vPSrfKR8EdQ6J9b7l42PZt7E+t9y8bHs29i533celO7z0p8pHwOodE+t9y8bHs29ifW+5eNj2bexc77vPSnd56U+Uj4HUOifW+5eNj2bexPrfcvGx7NvYud93npTu89KfKR8DqHRPrfcvGx7NvYn1vuXjY9RvYud93npTu89KfKR8DqHRPrfcvGx7NvYn1vuXjY9RvYud93npTu89JT5SPgdQ6J9b7l42PZt7E+t9y8bHs29i533eelO7z0p8pHwOodE+t9y8bHqN7FUaX3Lxr/AMbexc67vPSqivOfCT5SPgdQ6VFpXcS4HukHqLG9i2WyaQMr5G09QwMnd4Lm+C7sK49SVxLhvWx26qcHNexxDmnWBHMQubLpopdi8ZWT2mVhipnCrpWhsMpw5g4Ndx3dRWgVtHgncu13aMVtheH4btGNd5DuK0Wr0f1s/p2+p+anS5Xt5OjHheTlI5zJTb+CsugI5lvEujJJ/nLfZntVh2i5P+9N9me1eksqNvkMj7I0h8WFZc1bLe7MbbBHIZhJruLcBmMbsrXpBvW0ZblaODPhliltkiwiHiiucoQHCIgPe0PSvJcSqIlA9NeQVLWq5mlc5j2iWnk3SxHg4dqh1VriCqyipKmSnRslTTmkdHW0EpdTuOY5BxYeg9auzU8d6jM1M1rK5o/SxDcJP4go21XN1K5zHtEtPJuliPBw7Vl11J3OGVdFI59LJ4EgOC0/dPQVzNNOvfyaXZZOj1x8Uf6R2p9Xrj4o/wBI7VY7pn/Hk9oe1O6p/wAeT2h7Va8nlFfSX/q9cfFH+kdqfV64+KP9I7VY7qn/AB5PaHtTumf8eT2h7UvJ5HpL/wBXrj4o/wBI7U+r1x8Uf6R2qx3TP+PJ7Q9qd1T/AI8ntD2peTyPSX/q9cfFH+kdqfV64+KP9I7VY7pn/Hk9oe1O6Z/x5PaHtS8nkekv/V64+KP9I7U+r1x8Uf6R2qx3VP8Ajye0PandM/48ntD2peTyPSX/AKvXHxR/pHaisd0z/jye0PaiXk8j0kSiIuooEREAREQBERAEREBVrsLIbWTNaGtmeAOADisZFDVllJx7GY2unH7aT1isqS56wD9kNsBucXEgdYHMVEplV2o0WeaXc9POSvKIrGL5CIikBERABxV+PirA4q/FxVWXh3JSiqJoM7GV8etx1HEZUlHXVfjU3tCsG20NTWa3c0Rk1Ma2CBjPlUoyz3AcaZ3rDtWEnGz1sMcjimrouwVtUT/OZvXKmKKqqDxnkP8AbKjYbVXAjNO70jtUvR26rGMwEecdq5slUbSWT3s6Bo+4uscDnElx1sk8+8rld1ce+XVbCx0dlhY8Yc3WBHRvK5PdvtLh0/8AUkebk9zVK151jvUcXnKzq3wio88V7kFwcbK6x6U1j0qiK5BXWPSmselUC9AJQGselNYr2GZXsRnoSgWtYqmsVf2R6F5MZSgWtY9Kax6V6LF5ISgU1j0prHpTCqAlAax6U1ivQYvWzSgW9YprHKuFi8lu9KBm0bzrBbXbHEt8y1KkHfBbXa/B8y4s/Y2x9zrVaSNGpCDginBBHNuC57W1VQM4nk9crodY0u0bcxoy51O0AdJwFoVZbqt2cQk+cLzNN7noYVL2ICetqgT/ACmX1ysSSuq+aqm9oVIz2quJOKd3pHasR9nuB4UzvWHavUjtOpxy17kRW1M87Q2aaSQA5Ac4nCipeKmbjQVVIxr6iExtccAkjefMoaXiuiFex5moUk/V3Mc8UQ8UWhxBERSAiIgCIiAq12CpS3Xaeh1hEWlr/CY8ZaevCikyqSipKmE6Nj+slR+DS+y/NV+sdR+DS+y/Na3kpkrPoQ8Ft7Nk+sdR+DS+y/NPrHUfg0vsvzWt5KZKdCHgb2bJ9Y6j8Gl9l+afWOo/BpfZfmtbyUyU6EPA3s2T6x1H4NL7L80+sdR+DS+y/Na3kpkp0IeBvZsn1jqPwaX2X5p9Y6j8Gl9l+a1vJTJToQ8DezZPrHUfg0vsvzRa3konQh4G9lERFuVCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgKjir8XFWAr0XFQy8e5PWe5zW/abFsbtpjOuCeGe1TLNIas/s4fVPatYg5lnR8OK55RjdnrYc2SMUk+DYob9VE/q4fQe1S1JeKh3FkXoPatTg4jepqi5t65siVG0suR92dMschls8crgAX6xIHDiR8lye7cHLq2jv9A0/9r/EVyi7faXDpv6kjzsjuzUq3wio88Vn1vhFR54r3YdjiYVVRVAVyD0ArzGZXmNuSs6nhzhCDzHBnmWSylJ5lIUtIXkANJJ3ADnW9w8m94LGucaVpIzgynI/7UFnOO5D0KzJTY5l1I8nF2x4dJ7Q/wD2rErOTm8RU8sxdSFsbC4gSHJwM7u9Qizl0kWFjPbgqcqYMDOFGTR4KEmJhXGMyqhu9ZUEWUB5ZDnmV0QdSmbJZ57rcYaKlDdtMcN1jgbhnefMtwHJje8eHRe1d/8Aags5o6DqWO+PBXS63k2vNNSTVEklEI4mF7sSu4AZP2VoM0WOZBZYpRh4W0WzwfMtcgbh4Wx2zwfMuPUdjfH3Ot1TizR0yDGWQNcM9QC0iru87c4ZH6D2rdq7/ZiT/ph8AucVvOvK03uehhlKPYsz32qBP6OH0HtWM/SGrH7OH1T2rCqMZO9YcnlXqRjE6nmypcM9Xe6z3CJkczI2hjtYagI5sdKgJTvWfOo+XiuiCS7Hmaicpu5MsHiiHiqLU4giIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAqFei4hWQr0XFQy8e5s2jlxgoBPt2PdtNXV1Wg4xnp8qn23+iPCGX1G9q0qBZ0a55QTdns4NROMFFG3xXyjJ/UyeqO1SlLdqV2MRv9Udq0iDipqi5lzZIpI1lnm+506zPEtrZI0ENeXEA+XHyXJLvwcur6O/0DT+R3+IrlF24OXFpv6kjzMju2ajW+EVHnipCt8IqPPFe5DscTCuMC8AK/E3JVyDIgjyQpijgyRuWHSRZI3LYrdTFzmhrSSTgAc6EG3cnljFZdhVzMzBSYdvHF/2R8/MF1hRejlrbabNDTYG1I1pT0uPHs8ylFJQqvL2hzC1wyCMEKzSVAqWPe3wWvLR14V9AfPN6ojTVtRARvikcz0HC1ypjw4ro+nlJsNJKzA3SESDzjtytCq2d8VBZEW1nfKQpYskblYazvlJ0Ue8ISbzyYUWvpMJsfqIHO85w35ldfXPuS6mDW11QRv7yMe8n5LoKkqyB03n2GiFxIOC+LZj+0QPmuAVkeCV23lLm1NHooeeWcegAnsXF64byoJRHRjv1sFs8HzKAZ4an7b4K49R2OjH3Ot1DgywB58FkLXHyABajVXWmbnMb/VHatsrv9mJP+mHwC5xW868rTc2ejgyOPYvzXujB3xSeqO1Y7r/RD9jL6je1QlRxKw5F6kYI7PmZpGXpDdKevpoo4I3tcx5cS5oG7GOZatLxKkJ+dR8q6IKlR5WpyPJLdIsHiqKp4qi1OEIiIAiq0ZKzqW21VUxzqenkkDeJa3OFDkl3FWYCLJfTOaSCCCOIIVswkcyWhRaRenNIXlSAiIgCIiAIiIAiIBlAEXsMJTZlLB4Re9mUUWDwiIpAREQBERAEREAREQBERAEREAREQBERAEREBUK/FxCsBXouKhl49zZtHaegn2/d7mt1dXU1pNXpz8lPtobJzSR+3/NaVAs6MrmlFt3Z7ODNGMFFxTNvio7ODukj9v8AmpSlpbYPBez2v5rSIOIU1Rcy58ipGssqf9qOnWYMba2NiOYwTq4OefpXJLvwcur6O/0DT+R3+IrlF2+0uHTf1JHmZHdmo1vhFYHOs+t8IrBA3r3YdjiZ6YFm08eSseJuSpSkiyQrlTPoYckbl0fk9s/dVy7rlbmGlwR1v5vRx9C0y20znvY1rS5ziAAOcruWj1sbabRDSjGuBrSEc7jx7PMpIZJLDutT3LQPeDhzu9b5Ss1appJWbSuEDT3sI3/8xQqSejj9ajlb91/yCl1r2ismTUs/5XfFbEgOb8plNivppwN0kRafKD+a5jWM3ldn5RqfaWaCcDfFLjzOH5BchrI++KgsiIazv1LULN4WE1nfqVoWbwhJ17k+g2OjYeRvllc7zDA+S2dRmjUHc2jlDERg7EOPlO/5qT5lJQ57ynz5moqfPgsc8+cgfIrlNed5XQOUSo2mkUzAd0UbWe7PzXOq528qCyMSM9+tgtng+Za5Ee/WxWzwfMuPUdjox9zrlQGnR8B/gGFodvxuwMrUaqlthzrPZ7X81tld/sxJ/wBMPgFzitPFeVpvc9HBNR9i/NR2cnfJH7f81juobIeMkft/zUJUcSsOReoovydnXil91GXpDTW6GnidQvY55eQ7Vl1t2Fq0vEqQn51HyrogqVHlamanK0qLB4qiqeKotThCIiA9xnBGVt9tkbLTURh2ckcEZbLC6bZ4dnw1poOFcEhAWWTHvVFoujbbjdLYayQmgjqDnfLrkax6ViC5Wwn+iI8f1hWuOkJ50DyCqLAkv9k72TV0t0YhFZQkyUjz54z90qFezBUna7k+jkO4SQvGJIncHBX7pboxCKyiJkpHnzxn7pUxk4PbINXyiDa3JUhTWqrqYTLBTSPYOLmt/wA5WK1uq7etuoZopDTVDHU7oooWsMcsupsnDi7HP07lOWbiuCIqzUnU7gcYXgwkcy2mtu9vdVSFtthlBcf0jiQXdfBY7bpbnEB1og1efDt+FVZJ190navJrbmkLypu6W1kTG1NI7a0cngv52n7p61DmMgrWM1JWVao8tGSpC3W+WtqBFEMniSeDR0lLdQS1lQIom7+JJ4NHSVIV9bDSUxoLccx/tZueU9ipObvbHuSl7svOisMJMbpKqRzdxezGq49IVP8AQH/1nuWvPlJK87QqOk/LJ3fQ2P8A0B/9Z7kWubQonSfljd9DwiItzMIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAqOKvRcVYHFX4uKhl49zYbFazchLiYR7PHFuc5z2KcZo28f7032Z7Vq1FUTQZ2Mr49bjqOIypKOuq/GpvaFc0lK+Ge1gnhUEpR5Ngh0fcD/OW+oe1StJZXNx+nHqfmtVgrarI/lM3rlTNFVVB4zyH+2Vz5Lrk1lPF7ROj2SPY2mOInOoXDPTvz81yW7cHLrGj7i6xwOcSXHWyTz7yuUXbg5cOm/qSPMyVzRqFb4RWG0b1m1g78rHibly92HY4mZFPHkhTtBBnG5R9JFkjctltdK572MY0uc4gADnJVypuvJ9Z+6K81srcxU29ued54ejj6F01R1itzbXaYaUY1mjMh6XHipFSULFZUNpaSWd3Bjc46TzBaBI90kjnvOXOJJPWtl0kmkkLKaNjy0d88hpO/mC14082f1UnqFASuiz9W5Paftxn3ELbVptkbLDdYHGN4BJactPOFuKAh9LafujRmsbjJazXH9k5XFa2PeV36piE9NLCeEjC0+cYXDa6Ese5pG9pwfMhKIUM79StvhMkrIwN73Bo85wsUR98th0Uptvf6GPGRtQ4+Qb/koJOxQxiKFkbeDGho8y9IrVVLsKSaY8I2Od6BlSVOK6VVPdF6rpQch0zseQHA+C0ytd3xU/cZC4uceJ3la1WO3lQXRahPfhbJbPB8y1mA9+tltZ70eRceo7G2PuddqW7TR7Z5xrwNbnoyAtMq7M52f049T81uNaS3Rl5BwRTAgjm3Bc+raqoGcTyD+2V5Wm9z0sDil6kWZtH3E/zlvqHtWM/RxxH86b7M9qxKitqsnFTL65WG+uqxn+VTe0K9SKl5OzfhrmJ5vlodboI5DOJNd2rgMxjdnpWty8SpWtqZ52gTTSSAHIDnE4UVKd66IXXJ5WpcHK4KkWDxVFU8VRanCEREICIiAIiID01xBUpa7k+jkO4SQvGJIncHhRKq12CqyipKmSnRO3K3RiIVlCTJSPPnjP3SozVcFlWy5vopHbhJE8YkidweFINudsP/ALRH7QrC5x4qy/DIYRSPPA5TYvaeBW52mspNg6eitzRI14a9kZ1nBp+0OlXrlUWhkjH1lITLI3OCzvgObIzuWfXkpVtLbFXc1m11b6VzmPZtaeTdLEeDh0+VZktgdNPG+hdtKaXe15+x0h3kWYK/R8f7m71PzXtt+t8LXQU1F+gf4YJxnp3b1Rzm3cYslJdmyMr546WmNDb87M/rZueU9igZGOJW51zrdFAyohtsU9PJwkDyMHoI5io41tuz/REftCr48jS4REl9TWtiehNiehbJ3bbv3PH7Qp3bbv3PH7QrXqy/D/BXavJrexPQi2Tu23fueP2hROrL8P8AA2ryaqiIugzCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgA4q/FxVgcVfi4qGXh3Ji20NTWa3c0Rk1Ma2CBjPlUqyz3AcaV3rDtUfZ7nNbxJsWxu2mM64J4Z7VNM0hqzxjh9U9q557r4PawLBsW5uxBaq4EZpnekdqmKO3VYxmAjzjtWBDfqon9XD6D2qWpLxUO4sj9B7VzZLrk1msPs2b1YWOjssLHjDm6wI6N5XJ7r9pdZschls8UrgA5+sTjhxI+S5PdftLh039SR5mSuaNTqh35XmnZkq9UDv17pWZcF7sOxwsk6CHJG5dM5PLRt6010rcx03g553nsHyWiWundLJHHG0ue8hrWjnJ4Lu1jtzLVaYKRuNZoy89LjxK0KMz1VFDXXSGktlTsJWSPfqhx1Mbs+UoQTCqtVdpvb2nfT1Hob2qg05t5P8AN6j0N7UBtSqtZZplQv4QT/8Ab2rYKSoZVUsU8edSRocM8UBdXItJqXYXysjxgbUkeQ7/AJrry5xp5Bs72JOaWJrvON3yQlGliPvlt+gFPr38SY3RROd6cD5rWdXet65O4P57P/ysHvJ+SBm8KG0sn7n0Yrn5wXR6g/tHHzUytR5RqjZWCOLO+WYegAnsQg5FcXcVrlW7eVOXB/Fa/UneoLinPfhbPa/BHkWrUx78LaLX4HmXHqOxtj7nXaxpfo05jRlzqdoA6TgLQay3VZziE+kLfqpxj0cLxxZA1wz1ALSKu71Dc4ZH6D2rytN7npYFCvUa/Paq4k4p3ekdqxX2e4HhTO9Ydqk579VAn9HD6D2rFfpDVj9nD6p7V6i3HZWCuWyCuNBVUjGvqITG1xwCSN58yhpeK2C8XWe4QsjmZG0MdrDUB6MdK1+U710QuuTytSoKXo7GOeKIeKLU4AiIgCIiAIiIAiIgAOF6DyvKIDIhqpInB0b3McOdpwUkqXvcXOcXOO8knJKx0UbV3JsuGV3SglIPFW0SkRZL2y7Poy9rmtlgkGJIn8HLP+maH90U/rHsWsgkKusVnLFFuyyk0bL9MUP7op/WPYn0xQ/uin9Y9i1vWKaxVehEnezZPpih/dFP6x7EWt6xROhEb2eURFuUCIiAIiIAiJhAEVdUqoYShNM8ovRYQvKBqgiIhAREQBERAEREAHFX4uKsDir8XFQy8O5nwcyz48dKyNHLjBQCfbse7aaurqtB4Z6fKp9t/oiP1MvqN7Vzyk77HtYMWNwTc6ZCQYyN6mqLmWTFfKMndFJ6o7VKUt2pXYxG/wBUdq5sjddjWWOC7SNt0d/oGn/tf4iuVXX7S6zZniW1skaCGvLiAfLj5Lk11+0uHTf1JHmZOLNZn8NZFIN4WPP4aybeySeoighaXyyODGNHOScAL3Ydjhl3OncmNo7qrn3GVv6Km72PPO89g+IXU1GaPWyKzWSmoWFpMbe/cPtPO9x9Kk9YdI9K0MyxXVUdFRzVMxxHEwucuOXO6vqquWold38ji49XUto5Tb6Imw2qF4y79LNg832R8/QuXVNWTnehKJGWu3nevLK7fxWvyVRzxXllSc8VBJuVNW8N66voZU906OQHOTG5zD5j2FcGpqsjG9dZ5K60T26upy7fHK14HU4Y/wDipIZvy0nlFixBRVAHBzoyfKMj4FbrrDpC1nlAi2mik8gIzA9knmzg/FCDmeuMrpmgMWpo8ZcfrZXOz1DA+S5H3QAeK7XopF3PotbmOwCYQ8+V2/5oSyYXOOVOqxPQ02fBY6Q+cgfIro2sOkelcX5Ta4S6WTxh2RBGxnuyfigRpddJklQs7u+WdVSZyoyV2SoLF+l8ILabX4A8i1Wk8ILa7V4HmXHqOxvj7nW67/ZeT/ph8AucVvOuk1DgzR8PO8Nha4+gLUaq7Uzc5jf6oXlab3PRwRi1y6NIqOJ3rDk8q2+a90YJzFJ6o7Vjuv8ARD9jL6je1eopPwdnSxtffNKn51Hy8VtOkVzp6+niZBG9rmPLiXNA3YxzLVpeK6INtcnlamMYyqLsxzxRDxRanAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAERVAyUAaMlZ1JR7VrpJHbOFvhPPwCUdKJAZZXakDPCd09Q61Ssq9qQxg1IWbmMHN+ao3fCOiMFBbpGR3PQeNu9msqigott+jnMj8HVBZw6+tQReVVspacgkEI4vyXjnine1EvXgupZXTEu1XgRPc3Vc7p8yhXcVdlnklOZHucelxyrKmKoyy5FN2giIrGIREQBERAEREAHFX4uKsDir8XFQy8e5nwcyz41kaOU9BPt+73Nbq6uprSanTn5KfbQ2Tmkj9v+a55TSdHtYNO5QUrRCQcQpqi5lkxUdnB3SR+3/NSdLS2wY1Xs9r+a5ckrRrLA17o27R3+gaf+1/iK5VdftLrNmDG2tjYt8YLtXBzz9K5LdeDlxab+pI8vIqtGr1Jw9eYZcHivNWe/KxWyYK92HY4mTcVSR9o+lX+7Djwj6VBtmI516256Vcgk5aonnysKafPOsZ0xPOrL5MoC4+U5VGynKxyUBQElDPjnWdFVEcCoNj8K+2Y9KAnhWHHhH0ry6rJ+0fSoYTnpTbnpQEv3V1qoqz94+lQ23PSq7c9KAl3VZx4R9KxZqgnnWCZj0q2+UlAe5pMrFcclVc7Ktk70BmUnhBbXavAHkWqUfhBbZavA8y49R2Nsfc63Xf7Lyf8ATD4Bc4reddJqA06Phr/AMLQ7fjdgZWo1VLbDnWez2v5rytNxZ6WCDkaRUcSsOTgtvmo7OTvkj9v+ax3UNk55I/b/AJr1IzR2PTSa7o0qfnUdLxW1aRU1uhp4nUL2OeXkO1ZdbdhatLxXRB2rPK1MHjltZjniiFFqcAREQBERAEREAREQBERAEREAREQBERAEREAREQFdUpqlSvc9B4272adz0HjbvZqu46Og/K/VEVqlNUqV7noPG3ezTYUHjbvZpuHQflfqiLDSs2jpBIDLKdSBnhO6eodaviG3g5NW8jo1Fj1lXtsMYNSFm5jBzeXrUXfYlQjj5lyKyr2pDGDUhZuYwc3X5Vgk5QnKKyVGM5uTthERSUCIiAIiIAiIgCIiAIiIAOKvRcVZHFX4uKhl49zPpys+NerFazchLqzCPZ44tznOexTrdG3D/em+zPaueU0nR7GDBklFSS4IyDiFNUR4KsWj7gf5y31D2qUpLM5uP5QPU/Nc2SSaNpYci9jddHf6Bp/7X+IrlN2+0us2OPZWiOLOtqFwz078/NcsukROsuHT8ZJHm5E1aNLrfCKwM71L1tOdY7lHGnOeC9yElRxNFrWVdde9g7oTYO6FfciKLZcvJKvbA9CbA9CbkKLGUyr+wPQmwPQm5Ci0Cq6yubA9BTYHoTchR4101172DuhNg7oTchR4101yvewd0JsHdCbkKPGuvOsruwPQmwPQm5CiySqK/sD0Kopzngm5Ci9R+EFtlr8DzLXKOnOsNy2q2xYb5lxZ3wbY1ydUrv8AZiT/AKYfALnFbzrpNUzX0eMeca8DW56MgLSquzudn+UAf2PzXm6b3PQwQlLsafUcSsOTnWzzaPucf5y31D2rGfo44j+dN9me1emppHW9Pla7Gp1B3FR0vFbJfLSbdBHI6YSa7tXAbjG7PStbl4rpg0+x5ephLHKpdyweKIUWhwhERAEREAREQBERAEREAREQBERAEREAREQBERAetcprleUQm2etcprleUQWz1rleScoiCwiIhAREQBERAEREAREQBERAEREACusOCrSqDhGSnRKUlZNT52Mz49bjqOIys9l1q/G5vaFQDX4XsS9azcEzrhqJRVWbJFdarP86m9oVKUd0qCRmplP9srS2TnPFZ9LVkEb1jPHaNfmZP3O2aHXAVVvkhe4ulidnvjkkFa5pHa3UlfI0N/RPJdGcbsHm8y16x3iahqmT078PbuIPBw5wepdOoLtbr3SiN+zL3eFBLxz1dPlC8fJGWGe5dmUvccpqbfrE7lhutm/guvv0Ytj3E6kjc8wkOF5Oids+5N7T8lqtYkVcEcg+jD0J9GHoXXvqnaxxbN7T8lX6p2v7k/tPyU/OojYjkH0YehPow9C699U7X9yb2n5J9U7Wfsze0/JPnUNiOQ/Rh6E+jD0Lr/1Ttf3J/afkqfVO1/dm9p+SfOobEch+jD0J9GHoXX/AKp2v7k/tPyVPqna/uze0/JPnUNiOQ/Rh6E+jD0Lr/1Ttf3J/afkqfVO187ZvafknzqGxHIfow9CfRh6F1/6p2v7k/tPyVPqna/uTe0/JPnUNiOQ/Rh6E+jD0Lr31Ttf3Zvafkq/VO1/cn9p+SfOobEcg+jD0Kotm/guu/VO1/dm9p+SqNE7X9yb2n5J86hsRy2nt+qRuWx2O1vrKyOFoOrnL3fdbzrcW6L2xrh3kpxzGTirtVX2yx0pYCxhAyIY/CcevtKynqHPiK5LKNFjSqtbRWbZsOq+UhjA04wBvPwx51zatulQCcVEvrlXr/e5rhVOmncBzMYODB0BanV1eSd66tLgcY8lll2diQlutVn+dTeuVjvulXzVc3tCoZ85J4rwZuteioIl6qXkzqutnnaGzTySAHIDnE4UdI7Ko6TKtk5WiVHLkyObtlDxREVjEIiIAiIgCIg3lAEWfb7fJWOcGFrWsGs97zhrR1lX6y1S0oY4lkkb86kkZy044qjyRTonayJRZJpyOZW3xEcytuQotIhGEUkBERAEREAREQBERAEVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQHrJV2KQgqwq5RqwTVHVEEb1sFFWZAyVpkDyCFMUcxGFzZMaZ1YeWdNoKpxshfruyGOwc7xjKjfpKbxiX2hVq2zH6tOP8EnzUF3SelcaxJs9bLBKMfyN0s9Y+V02vI9+AMazielYVTcZW1UrRPIAHkAB56VhaOTlz6jfzN+ajK6pIrqgZ/aO+KLCroSgukmbHb6+WSuia6aRwJOQXkjgr12rpIqprWSvaCwHDXEc5Wt2ioJukA6z8CsjSCoLa5n9WPiU6Kugsa6Tf1M76Smx/OJfaHtUtdat0VGxzJHNJcBlpI5itH7pOOK2G/TltuiP8Y+BR4UmMeNOEiv0lN4xL7QqWpqtzrO6QvcXaru+JOefnWj90npWw0U5Ojrz/BJ80eFIYYJt/kV+kpvGJfaFSVnrHyum15HvwBjWcT0rS+6T0qa0cnLn1G/mb8SjwpIjDBOaRmVNxlbVStE8gAeQAHnpVy318sldE100jgScgvJHArXK6pIrqjf+0d8VdtFQTdIBnnPwKdFVZCgt9GyXaukiqmtZK9oLAcNcRzlYP0lNj+cS+0PasHSCoLa5gz+zHxKi+6T0osKasZIJTaN4utW6KjY5kjmkuAy1xHMon6Sm8Yl9oe1Uv05bboj/ABj4Fa93SelFhTLZsaUjdoatzrK+Rz3F2o/vi4k8/OtPrazAO9TNJMTo3If4JPmtLq5iRxV8eJWZ6mG2MfyLNbVFxO9RMspceK9VEhJWMTld0YUjxpvkqSVTKoi0KFUVEQFUVEQFUVEQFUVEQFUHFURATdpqoG089LUvMbJi1wkDdbVc3hkdG9TFbpG+ONkdNM2V4yXymLVB6AB81pwdhC8nnWMsEZO2XU2lRsX1lr8+HF7MK62eK+R7GpLIq4fqpQMNf/CVq+sVdilIKh4Yr7vDG5+5dqqaSCV0crCx7Tgg8yxSMLZoZYr1A2nqXBlc0YimPCT+F3X1qDqqaSCZ0crC17Tgg8yvCd8PuQ17oxUQ7iqLQqVRURAVRURAVRURAERFICIiAIiIAiIgCKuFRAEREAREQBERAEREAREQBERAEREAREQFyLipKldwUYwrMgfhUkjoxOmb9bXf6rPP8EnzWt66lbfcaRmjL4H1EbZiyQBhO/fnC17bLnhHlnsZ8kdsKfsbVou7MlT5G/EqJuD/APSFT/Wu+Kv6NV9NTvqDUzsiDg3V1jjPFRddUNfX1D2ODmOkcQRzjKJepkzyR6EeSTsrs3en8p+BWTpK7Fwj/qh8Somz1UcV1gkme1jGk5c47huKyNIq2Cor4308rZGiIAlpzvyUr1hZI/Lvn3MbX3LZtI3YtcX9Y34Fabtt3FbHf7jST22JkFRHI8PBLWneNxSS5Qw5I9OdsiNfetmoHf6sSH+CT5rTdstjobjSM0afC+ojbMWSAMJ3784Sa4GmyR3O37ERrqe0XdmSp8jfiVqu261N6NV9PTvqDUzsiDg3GscZ4pNekrpsi6qssXB/+kKn+td8Vesrv9L0/wDzH4FRldUNfX1D2ODmukcQRzjKvWeqjiutPJM8MY0nLnHcNxUtekrHIur/AJJbSV2LhH/VD4lRGvuWTpFWwVFex9PK2RoiAJacjOSonbbkjH0k58i6ro3PSJ2LZF/WD4Fazr71L6QXGkntsTIKiOR4eCQ07wMFa5tutRBcFtVkj1ODcaF3+q8h/wCHJ81pdU7ctlorjSM0akhfURtmLJAGE79+cLUp5MhTjXLM9XOLhCn7GHLxVlXJDvVtdKPFl3CIikqEREAREQBERAEREAREQBERAEREBeikLTxWwwzRXqBtPUuDK5gxFMeEg+67r61rCuxyFpWc4buV3LJ0ZNRRyRSujkYWvacEEcFa7nPQVLx6SXBrGt2rHYGMujBJ869/Wav+/F7MLO8ngmokL3Oegp3Oegqa+s1f9+L2QT6zV/34vZBN2Tx+4qJC9znoKdznoKmvrNX/AH4vZBPrNX/fi9kE3ZPH7iokL3Oegopr6zV/34vZBE3ZPH7iomuIiLoKBERAF6Dco1uVJU8EdPEKmqGQf1cfO7r8iq3RpCDkzFbRzuaCIZCDwIaV7bQz/gyeqVckuNS55Imc3PM04AVBcKnxh/pUeo2SwryZD7bG0tidI8TO3AlneE9GVFSNLXEHcRxUu+5teGvfG50rPBy7vQenCiZCXOJO8neSkb9yM3T/ALC2irhMK5zFEVcJhAUREQBERAETCrhAURVwmEBREwiAIiYQFQcFXWPwrOFUZCgsnRlCXcm2WNkpkqKL72ZW2KptljZPQmSlDqMytsm2WLlMpQ6jMnaqu2PSsXKrlKHUZkbVV2x6VjZVMpQ6jMnbKu2KxcpkpQ6jMnbJtisbJTJSh1GZO2TarGymUob2ZW2PSqbVY2UylDezJM27irb35VrKJRDm2UccqirhUVjMIiIAiIgCIiAIiIAiJhAEVcJhAURVwqYQBERAETCYQFclMlUwmEBXWKaxVEQFdYprFURAV1iioiAIsvuKf8CT1SncU/4EnqlRaNOnLwYi9NbkrK7in/Bk9UrJgpmU0e3q2/8AJEeLj19ShyRaOGTfJSmp2QRCpqhkfs4+dx7FjVNQ+eUveck+gdSVNQ+eUveck+gDoVjGVCXuyZzVbY9im8qoC9BquBimzEtAKuqr4jXoRqu4UY2qqaqytmhjTcKMTVVNVZRjVssU2KLGFTCulqoWq1gt4VcL1heg1LB4wmqroYvQYosFnVVNVZGzVCxRYosYVMK8WryWqbBbwmFc1UDVNg8YTCuaqrqqLBawqYV7VVNVLBawmFc1U1VNg8YTVV0NXoMUWCzqpqq/s02aixRY1U1Vf1FTUSxRYwqYV4tVNVTYLWEwrmqq6qWC3hV1VcDV6DEsFnVTVV/Zps1FiixqqmqsjZqhYlgsYVFeLV4LVNgt4VF7IXkqSCiIikBERAFXCBegFAKYVcL0Gr2GqLJLeqmqrwjVdmosGPqphXyxeS1TYLOEVwtTVU2C3hVwvYavWqosFrCphXtVULUsFpUwrhC8kKQeEVSqKSAiIgM76RqfGJPSn0jVfjv9KwMlMqu1GvWn5M/6Rqvx3+lWZZ5Jna0jy52MZKx16CUkVeSUuGz0N69taqNCvxtyobKhjFfZGrkELpHtYxpc5xwGtGSSpaGx3N/g22sdjop3n5LKU+aLURbYl7EPUptlhuvPa63+7P7FcFhun7srP7u/sVHJk8EDsepUMPUth+grn+7Kz+7v7F5dYrmBk22sH/8Anf2KNzJpGuuiVl0XUpqeimiOJYZGHocwj4rEki6lKmHFoi3Rq2WKQfErLo1qpFKMQM6l7bGr4jVxkfUjkKLLY1cEXUs+loaipyKenll1eOzYXY9Cz2WG6kAi11pB/wDp39iz380Wog9ivBi6lsP0Bdf3XW/3Z/YvD7BdQP6Lrf7s/sTcyDXnRq2Y1JzUskYzJE9gzjvmkLGdGrKRLi13MPUXoMWRs1cigfI9rI2Oe9xwGtGST5FO4rRiiNV2amI7HdHjvLZWux0U7z8lc+r93/dNd/dn9ihSvsTRBGNeSxTU1luULC+a21cbB9p9O8D0kLBkgfG7VexzT0OGCp3Da6swdRegxZGzXoRqdxFFhsa9iLqUpBZ7hM1roqCqkDhlpZA45HVgLJbYLt+6q7+7P7FTffYmqIURdSrslOCwXXntdb/dn9ixjRyhwaYXhxOANU7z0KrlXcsot9iLMXUvJjU82yXJ+dS3VbsdFO8/JeXWC7fuqu/uz+xSpXyiGqIAxrwY1Nz2S5xRl8ttrGMHFzqd4A8+FHywPjdiRjmHocMK+4bXVmFqKojWRqL22PJ3DJTcVoxxGvYi6lLRWS5vPeW2sd5Kd5+SvtsF2/dVb/dn9iruvsTVEKIupV2XUpt1jucbC99trGtaMkup3gD3LHFFM6RrGwvL3eC0NOT5Aquddyyi2rRFmLqXgx9SnhY7m8ZZbaxw6qd5+S8usF2/dVd/dn9ilSvsVaNfdGrTm4U5U2a5QM15rdVxtzjWfTvaPSQoyaJ0bi17S1w5nDBWikNrqzBcFbIWQ9qsuC0TKlsqi9FeVYqFUKi9gICoCuNaqNCvxsyqtlijGK82PqV2OPKkKW3VVQwup6aaVoOCY4y4Z8wWMppdyyRHCLqVdkp5tguv7rrf7s/sVfoC6/uut/uz+xV3MUa8YupW3RrYZLFdGNLn2ysa0DJJp3gD3KNmpnx42kbm54azcKVIna2rRGFipqLMdGvOzV9xWjHEa9CNZcFLLPII4YnyvPBrGlxPmCz2WK6vGWWutcOkUzz8lXfzRNENs15ManfoC7/umu/ur+xY9RZ7jTtDp7fVxNJwC+B7QfSFNhK+EQrm4VtwWbLG5ji1zS0jiCMELGeFdOyGqMcheSrjgrZVypRERSQEREBUcV7aF4CuNChkl1gWVE3grMYWbC1ZSZZG0aAU210ogeRkQsfJ7sD4rutobq0QJ+04lci5Nqf+VVtQR4MbWA+U5+S7JRM1KOJv8IXBh9esk/CNcnGJLyy+iISBxK9U5QiZRAWp6eGojLJ4mStPEPaCtN0i0DoqyJ8tuibHKN+yzgO8h5j7lvCoqygpdzXHmnifpf8Aj2PnC62mSikdlrtVp1XBwwWnoKinRrsnKFa42zRVjWDUqAY5R0kDcfR8FyqopzFO+M79U4XHbjJxZ36jFB4458faXt4ZHCNX44skYGVebH1LZdDbUKy6ieRuYabDzngXfZHz8yplyrHFyZyxjudG9aFWTuG3wU7m4kd+lnPX0ebcFvQG5YVrp9jTazh38m8+TmWaFposThj3y+9LlmeaalKl2QwhVVRdpica02pNncLnCBuEm0aPLv8AmtDfGus8oNMBeg/G6eAZ8oyOxcxfHg4wuD7smj2dZ68WLJ5VfoYOzWzaAUu00mjkxuhie/z4wPioTZ9S3Xk7p8S11Rjg1rAfOSfgFhqp7cMjixRuaOr2lmrQtJ+0SVmq1SM2dJE3oaFdXoYI7MUY/Q5pu5NkFpjNsdGarpk1WDzkLht+/SVzR91gHzXYeUOfVtlLAP2kusfMPzXIa9u0rJXdePQsMsvtD1YLZ8P/AP1L+CI2SvU1MZqiOIDfI8N9JwsjZKW0apdtpDRNIyGyB582/wCSznk2xbOGMbdHZLHGGyuA8GNgaP8APmU2o2yMxTyPP2nYUkr/AA+O3Tx+vJnqHeRlHENaXHgN65Nbv5XpIyUjcZXy/Ej4hdNvU/c1lrJudkLseXG5c50WjzWzSfcjx6T+Sz+IT24z1Phy24Ms/NI6JZ26tHrH7Tis9Y9AzUooh/Dn0rIXVpobMMY/Q8jI7m2RGlU2w0brXc7o9Qec4XCdIjr1UTfus+JXZdP59nY44hxlmA8wBPYuMXXv7hIejA9yzyv7Q9TGtnw9/wDtL+CJ1FL6MUoqNI6CMjI2wcfIN/yWCGLaNAqfX0g2mN0ULnec4HzWGee3FJ/Q4oK5JHYbK39DI853uwpNYdqZq0DP4iSsxdOjjs08F9DLM7yNmFeJhT2eslP2YXH3LmOjcWve2vP7GFxz1nA7Vvums2x0anAO+VzWek/ktP0Uj31cuOOqwe8/NcnxGdQaPW0a26OcvLS/Tk6HbGatDH0u3rLXiBupBGz7rQFcXoYY7McY+EeNN3Js1zTibZaNyM55ZGsHpz8lwfSN2vdHD7jGt+fzXZ+USbFPRU4PhPc8+YY+a4ndHbSunf0vKxk/tT1a2fD4r8UmyHkCx3DesuULFet4nmMtFeDxXty8860KgK40LyArrAoZJ7jbvWXExW4mrOgj4LGUi6Rfo6WSeeOGJutJI4NaOkld10UtEdDSQUzN8dO3Lj95/OfSuf6AWnaVL7hI3LYu8i63HifMPiuxUUAp6ZrD4R3u8q4EvmNQo/2x5f5+xq308d+7MjCYVUXrHIeXNDgQd4IwVwjSekMYmiI3wTFvvIXeFyXTml1L1cGY3SASDzjPxXNqFwmet8N9ccuLzH+Dm7o968bNZz4+pUbDk8FluOGjaeTWm/0hW1GPAiDAfKc/JdooWalFEOfVyuZ6AUhitc0hGDPNgdYAx8yupMGqwAcwwsNJ69Tkn4pFs3GOKKrVeUCbUssMXPJMPcCVtRWicok2aqigz4LHPPnIHyXoZnWNmvw2G/VQXjn9Djd9O0us56CG+gKHkatlq7ZWSTSP7ll75xPgFYMlnrfFJvUKwhkil3KZ255JS8tkA4K2Qpt9mrfE5vUKtGzV3ic3qFbrJHyYbWQ6KW+hq7xOb1CinqR8kbWRCLI2DvuO9BTYP+470FXtE7JFkK6wL2Kd/wBx3oKvR07/ALjvQVDaJUGVhbwUnTRE43K1S0kj3ta1hyepTUT20Y2cBBk+3Jj3Bc05G0MfvLsb1yfUpjtEj8b5p8eYADtXU2jVaAOYYWkaGxudbbdr73PG0O7pJK3dc2gW6WSfl1+hXU0tsUFofKFUHu6jga4jVjc84PScfJb4uYaaTbbSacA5ETWs92fmuzUOsZ1fCop6jc/ZNkE2WZhyyWRp6nkLbtGLxVyseySVznxYIJPhA9K1HC2TRamfspZdU5lcGM68fmvEzSajce5WPqlydFieJImvH2mgq4rULNnCxn3WgK4voY3tV9zznV8Gt6eNB0dJPFszMe9cduLM1jz0gLrPKFUBlspqcHfLLrY6gO0hcrqe/qXnrwuLO/tD2I8fD0n7yMNkeSABknmC6xojZhSUcNO5vf8A6yY9fR8AtL0TtvdVy28jcxU/fHPO7mHz8y65bKfY0wLh3795+S41H5jMsfsuWcbfTg5e7M1CqqOvteLbaKiqz3zW4YOlx3Be03Ss5IQc5KMe7MyCaOeMvicHNDi3I6QcH3hXFr2g0jpNHG6+SWyvGTz78/NbCojLdFMvnx9LLKHhmm8okGaWiqAPAe5hPlGfkuU1cWrUSD+Jdp01g22jU5AyYnNk9B3+4rkFcz9PnpC4s/GQ9SP2mgX/AKy/kjdRdD0DptW0F2N8859AwO1aIGb11TQ6n2dvt0eN+rrnz5K4dT6lGHlo5cfFvwjdAMDARAhXunAc/wCUKfWudLDndHEXHzn8lzt7NZxJ5zlb3pfSXCs0gqXw0dRJG1rWNc2JxBwObzkrWzY7r+7Kv2Duxebl3ObdHs55RWnxY0/a/wBSF2W9bDoZT5vLpSP1cRPnOB2qx9BXX92VnsHdi2TRO1VlM2pkno543O1WgPjIJG8rl1G7pOkcmNrcuTfrWzVoI/4slZa8U7NSCNn3WgL2vXwx2Y4x8I45u5Nmv6bTbHRqZud8r2s9+fktZ0Vi/ksz+eSQNHmH5qU5RJsUlHAD4cjnkeQY+a8aKw4pKNuPDdrn05+S8v4j6pKHlpHt4fs9An5bf6G6MaGsDRwAwqohXsJUjwjReUWbNRRQfda5585A+RXKKg6873fecSuhae1GtfphndBC1vk3Z+a564Lgm7yNns51s0uGH0b/AFLQbvW78n0GBWzkfdYPeexaYBvXSNA6bFmYcb55yfNuHyXHrH9ntXvSOXF96zotMzZ00behoCuphF7UVtSRwN27NP5RJtWho4AfDkLiPIPzWDonB/IYt362YnzZx8lb5QZ9a708Wf1UOT5SfyUvozBqR0cZHgRhx9GfmvH1vryxh5aPe/p6GC82za1VUVV7R4JzflBqM3ljM7oIM+cknsXI6jeSTxO9dE04qdpd7m/PgnZjzABc8qOdcKdzbPZ1now4cfhX+pHzc6w38VmTLEfxXTE8tllyoFU8UA3rQqemhZEbVaYFlxNVJMlF6Fm9StDTPqJ44Ym60kjg1o6ysOBnBb9oDatpO+4SNyI+8i63HifMN3nXFqMvTg5G0I7nRv8Aovao6SnhgYMx07d5+87p9O9bOseig7npms+1xd5VkLbSYeli57vlmWWe+XHYoSGgk7gOJXmCZlRAyaI60cjQ5p6QVC6X3DuCxShjsSz/AKJnn4n0LI0YeX6N0BO79EB6Ny6N63bSzwNYOs+zdEqufcodPq3KmmxuliLT5QfzXQVqfKDBr2mnnA3xTYPkI/IKmZXBnT8Mns1Ub9+P1OQOhw8jHA4UhQ0MYjNTV97Tt4DneegLMjo48vqak6sAPAcXnoCw66qfUyZIDWgYYwcGhea5N8IZIdObj4Z0fRYbWjoXagYH9+GjgBnI9y3Ra5o5T7LYR4/Uwge4BbGtfhq+zlLyzDUv1JeECuXae1Wb7UkHdBE1oPQcZ+a6iVxTS+p21XcZgd0kxA8mcfALq1D9KR2fC/TLJk8RZrE10rB/vUvrlYUt3rR/vc3rlWpzxUfKVSOOPg4m2Zj7xXeOTeuVaN5rvHJvXKjnnerLit1jj4KbmSv0zXeOTeuUUQinpx8EbmSf0rV/jH1Qn0rV/jH1QsPZO6D6EETs8D6FO2J0dTL5ZntulWT+uPqhZtLW1s0jWMkJceoKKp6aSSRrGNJceG5STpWUkZgp3ZkO6SQfAKkkvY0hPJ96TdEua8xFsQcJXA9+48D1BenU7XNEtP30bt2Odp6CoKJxytj0b1pLtSwt3iWVrXA8CMrmyelNk9XqOpHZNHafYmGMcIYQ33ALY1E2Ru6Z/kAUso+HRrTp+bZzah3kBWk3DQ+srbnUVXdkIEshcAWncDwW7Iu2cIzVMriz5MN7H3VGlU2g+q8OqqsPA+yxpGfOtoobZBRtbqDJaMN3YA8gWaixjpcUZbq5KvLJqrCFULgASdwC0nSzSqMRSUVtkyXd7LM07sdDe1bTmoK2XwYJ55bY/wCX7IgdMbs2vu0j4nZhgGzjPT0n0/BaoGlzgACSTwHOr0ry89AHAKY0WoO6bh3RIMxU+/fzu5u1eTly0nNno55xm44sf3Y8L/lm46K2kU1NDTuG8fpJj0no+S3HCw7ZT7CmBcO/fvPyWauzRYXjx7pd5cs83NPdKl2RRaHp3XGpuFPbITnUIc8DnceA9HxW7Vc3c9LLMWOfs2l2q0ZJ6gFyx0FyqLi+smo6naOk1z+hdxz5FfVTahSO34cowlLPP+3t+Z0HRqJtNbzTs4R4+CmFEWcPZLIHsc0Obne0hS6poZOWCO7vz/Jx6h3lb8mLdIO6bXVQHftInN9y4nWNyGE8eBXdiuMXun7nuFXBjGzmcB5MqdUuzPQ0HrwZcf0T/QhWxlzg0cScLsVghEcrWgboog34BcttUO2u1LHjcZW58xz8l1yyN7yV/SQF50Vv1OOPjk5nxikyVCqqISAMncF7pwhF5EjDwc30quu37w9KiwVTCprt+8PSge0nAIPnS0CqIh4KQc75QJte9QxD9lD7yT2LYdHodR8LMfqovlhalpA7uzTGZo3jbNj8wwO1bzZGd9M/yBeNk+01kF9b/Q93VfZ6THD6fyTCoVVWqiQQ08kp4MaXegL2Twkr4OPaVVG3udwkzkOmLR5AcfJau5u9S9xeXsyeL3FxUaWry7ttnt/EeMqgv7UkWmt3rreh9NsqG3RY4Rh58p3/ADXK4ojJI1g4uIA867TYYgyUgDdHGGj4fJc+T15scPr/AAcS4hJk8qFVVCcDK9w4TlulUndWlVS0cz2xDzAD4reLHGBM8jgxoaP8+Zc/p3d26TbQ7w+odJ5skrpFkZiCR/3nYXir7TWR+ls974h9nijj8JIklRzg1pJ4AZKqsG9z9zWStm+7C7HlwvZbpWeHCLlJRXucW0gnMzZZCd80pd7yVqs44rYbud0bOgEqBnHFefjZ63xJ3qHFeySIyYLEeFnytWI9u9dcWeYzGI3qrQvervXprVpZU9RtWbCzgrETVnwM4LGTLpGbb6WSpqIoIW60kjg1o6yu46MWuOkghhjH6OnaBn7zun071oGgFqL5X3GRuQz9HD1uPE/Lzrr1FAKembHz8XHrXBGPzGor2j/JtJ9PH9WX0RYN4q5KK1zzwxvllDcRsY0uJceG4L1m6VnLGLlJRXuaRpTUm76SsoonZigOz3dPFx+XmW7WXAtzGNGGsJaB0Bc8s9NWw14mloqgl5wXOiduyePBdAsweyKRj2Ob32RkYXlY8k3q1a4aZ6+vcFjWGD4h/PuSQURpZB3Ro1WNAyWs1x5jlS6t1UQnpZYiMiRhafOML1WrVHlYp9PJGXhnDqpztVrcnVHAdCtUEPdFypovvytHvWTVRkd6eLSQVlaNQa99gJG6MOf6B+a8XJLbFs9fXQrUv68nUbI3fM/yAKWWBZ2atFn7ziVnrv0Mdunijys7vIy1VyiCllmPCNhd6AuCX2TMLATve4uP+fOu1aVTbDRutcDguj1B5zj5rhl9f+nYz7rfipzu5pHo6X0aLLPy0iCnPFYEpWZOeKwZTvV4HnMxnq0VcerZW6KFERFJBKfS1V+IPVCqLtVfiD1QopVCrtRv18nklXXSpewtMm4jBwAFYY7JWK1ZEXFVaSKyySn3ZnQLb9BYdrpHAeaJjn+7HzWoQLoHJtDrVdbPjcyNrAfKc/JcGsltwyZpiVzR12zs1aIH7ziVnKxRM1KKJv8ACFfXZp47MMY/Q58j3TbMS6XCG2UT6qp1tm0gEMGScnCwKHSShro3PhbMA04OswD5qO5QZ9SzwQg75ZgfMAT2LUtH68Q1zadx7yTvR1HmXPq8+THew9HFpcT0yyz7t0dXaQ5oLTkEZXpYFpm2lIGk74zq+bmWeurDkWXGpr3PNnHbJo1jTuKodZBLBK9scb/0rWnAc07t/kOPSuXzZDzk+RdvraZlZRTU0gy2VhafOuL3CB9PNJFKMPieWO8xXNqY8pnraZ9XRygu8Xf+DDALnANGSTgAc66ZovahTwQwEZLe/lPS7o+XmWnaLUPdNeah4/Rwbx1u5vRxXVbZT7CmGR3797lwwh186h7Ll/8AByylshfuzLCKq8SSMiYXyOa1o4uccAL3DhPSLF+kKLxun9q3tT6QovHKf2re1RaFMykCsx1VPIMxzxPHDLXgq8iafYA8Fy/Ten2WkdQQMCVjXj0YPwXUFonKJBipoqgDwmujPmOR8SsdQrgen8Kl/wCRtf8AcmjWNF4te9MdjdGxzvl811W0M1aFp+8SVzjRCL9PVykeCAwenPyXTqNmzpIm9DQvN0i3aqT8IxzrZDb9S8oTTGfY6M1WDgyAMHnKm1qXKFPq2umgzvkm1sdQH5r1cjqDZTRQ6mphH6nNqiVwkxrEYHSrW3d993pKsVUv8of1HCs7XrXmUdOqnvzyf1JGJ75JWMD3Zc4NG88665Y4wJ3kcGM1R/nzLkmj7e6L7Rx8RtA4+Qb/AJLsdkZiCR/3nY9Czgt2qhHxbMZOsTZJo4hoJPAcUWHeZ+5rNWTZxqQuI8uNy9pulZyRjukkvc5nbn91aS7U/akfJ8SukWZuKMnpcVzCxSCO+UzT9oOb7l0+zuzREc4cV42DnWc+D2vir5cV7Uv2JFRekspi0dr3N47Ej07vmpRY1fTNraGelkOGysLSejK9mStM8fFJRyRcuyaOH1m9zR1LFLVNXm11VvqHQ1URa5vB2Nzh0grCo6GprZQylic8855h5SvIfp7nra5OWZzXKfZl3R+kNVeqdoGWsdtHdQG/44XXrNEW075D9s7vIFAaM6MmigzJ4T8GSTGM9Q6lt7GtY0NaMNAwArabFLJl60lSXb/s8/LNRjsXc9rDus4prVVzE42cTj7lmLVdPK8QWltG0/pKl28fwjeffgL05y2xbK6bE82aMF7s1HRqPWuZefsRk+nd2rplrZq0Ef8AFkrnmibdYVc3W1g+K6VTt1II2fdaAvK0a3amcvCo7vieVZJtrz/BdWvabz7LRuVud8r2s9+fktgWmcos4FNRQZ8J7nkeQY+a9TK6gzl0EN+qgvr/ABycxuXfTnqGFEzM4qVqiHSvOedYEwHSuCDNdTLfmlL6kVMxYcjFJzNCw5GjPELpizlaMMt3qrG71dLVVo3rSypciapS30slVVRU8LcySuDWjrKwIgug8nlqL3vuUjc4/RwjpPOfl6VyajL04ORrjjudHQtGbZHSQQxRj9FTNAB+87p+a2RWaOAU9M2Pn4k9avLfSYejiSfd8syyz3ytdgityzRwt1ppGRtzjWe4Ae9WfpCi8cg9q3tXTaMqfcykWN9IUXjkHtW9quR1EMgBjmjeDwLXA5TcvIouoURSDlF0pGR6UVVNIO8dM7HNx3j4rM0foWwVc0omjkIZq97zZP5L3p1EYNIhMzcZYmuBHSMjsTRJhdRSyc8kuqPMPzXga5ONpH0Gf1xxZPMf4OgULNSiiH8OVkKjGhrQBzDCqvcxx2wUfB4EnbbNW5QJ9nZIogd8sw9ABPYuLXiTWrperA9AXV+UWfNTRQZ3Na5585x8iuO1smvNI77ziVyz5ys9eXo0EF+JtmBOeKwZSsuYrCkK3ijzGWXLweK9uVtaoqERFJAVQqKoQFxqvxrHar7CqMlGdEV1Tk2p8WWaXG+ao1R5AAPiSuTxO4LuHJ7TbOwWtp4vBlPnJPYvM1yuMYeWkdOHht+EdAa0NaAOAGFVMhUJHSvVSOM0PlEnzW0cGdzI3PPnOPkueipc2XXYcODsg9a2zT2qzfas53QxBo9GfmtA23WvOyLfNntaj7PTYYfS/wBTtujVe2oZBM095UMBx0H/APeVsoXKNAblr001IXd/A4SM8h4+/wCK6nDK2WFkjTucMqNBLbuwv27fkzztQrqa9y4ub6e2/YXbuhrf0dUzJ/5huPyXSMjpUDplQitsEzmjMlP+lb5Bx92V3Zo7oM1+H5lizrd2fD/yRuidtZFSU8bcOaGiSRw+0T/n3LcFEaMUb6Kw08cx/SubrO6s7wPMFL5HSsdJg6MOe75ZjqZJ5Go9lwgtJ5QLoGxx22N3H9JN5OYfNbhV1MdLSS1EzsRxtLnHyLiOkl0fU1Es0h/S1Di4job0fAK+eVLavc6/h+NJvPPtH+fYwpZw+QnAxzbl52jegehRxn61Tb9a49hjPI5ycn3Z0HQmcPhq4d2Wua8DyjHyXUYHa8LH/eaCuK6B1eL3JCT+thOPKCD2rsVsfr0Ee/hu9CrpPRqZx8qyubnGmZa1jT6DaWFsoG+GVp8x3fNbPkdKi9I4BU6P1sW4nZFw8o3/ACXp5FcWimkn088JfVGn6JwfyR5HGWb5Adq6IBgAdC59oM7aSuiJ8GQP935LoOR0rz9BCpZJP3Z1/E1tzuP/ANyCuf8AKHODcaWHO6OIuI8p/JdAyOlcn0+qta81787oowweYdpXZnfoon4Uvt3P8KbNEkm1nl2eJyvG1WI6VedqufYcjlbs3TQRm2vrpOIihcfOcBdjtbNSgj/iyVybk1j1o6+oPSyMe89i7DTtDKeNnQ0BY6ZXq5vwki2V1iS8lwKA02n2OjU7eeVzWe/PyU9nrWncoc+KOjgB8OQvPmGPmvRyuoMnQQ36mC+v8cnOJap1PXskjPfxEOHl4rqujdyiqYo5Y3fopxu6ndHyXFqufWq5TndrEKSsGkMtpnIIMlM85fHn3joK8meOSkskO6/c6NRkWTLO+zZ3tVWu2DSaiucA1Khrzjn3OHlHHzrYGuDm5aQR0hepizQyq138e550oOD5KSxslbqysa9p5nDIXiKmgh3QwxxjjhrQFdRa0mVt9gqqih7vpHbbUx22na+UfsoyCfPzBG0lbLQxyyOoqyQrauGipJKipeGRMGST8PKuQ6RXl9xuElQ84Lt0bM+A3mC8aSaXT3abiBG095G3wW9fWetay6cucXOdk8SVxZZvJwux6eNx0kHtdzf7L/s6ZoXDm1QnnmmJ82cfJdDC0/RCDZ0VujPFsIcfKRn5rcAR0rH4crU5+WcepfMV9CqtSwRSkGWJjyOGs0HCuZCbl6hy3RY7jpvF4vZhO46XxaH2YV/ITI6VFIWzHNFS89ND7Mdi1LT+mo4rZTBlLCJHS7iIwDgA55vIt1JHStC5Q5wa2jhzuZG5585x8llm4gz0Phsd+qimcau4Z9KVGzaGtDsYAwFiNXuok2k8kh+04n3q2DvVF2Mcst2ST8szrdTS1tbDSwDMsrw1vnXfNGbZFSU8MMQ/Q0zQ1vW7p+a5vyaWnXdLdJG53mGDy/aPy9K7LSQtp6dkYxkDeekrjUevqa9ofyS308f1ZfQ8EyFg3m4MttrnqnEEsb3o6XHgF6jdKzmjFzkox7s0jT66iatFGx36KlGs/reewfFaE6YOcSQMnqVy91znSlrn60jzryHpJURt150rm9x6+raxKOnj2j3/AD9ySEjegehb5oVUB1rbwzDMR5OBXMRP1rdOT6q13V1OTzNePeD8lyaqDWPd4OXE7lR2EHIRWqV4kpY3Z4tCu5HSvbi90Uzhap0aVyiQZioqgDg5zCfLgj4FedEoA2io2feeXn0kqW03h22jcrhxie1/vx81G6Cu2sDQf2JcP8+leZrMbllgvLR7UJbvh6f4W1+puioUyOlUJHSvVPEOZacyOqNIpoo97o4msaOvGfmuX1kbmOc1wLXA4IPMVuemFYXVtwna4gunLWkHrx8lAOmp7tEO6JWQVbB+sdubIOvrXnbnucvY9rXLbDFi8RX7mryg5WK8FbO+zwn/ANzo/WVl1khP/ulH6y3jmieY4s1gtK86pWymxwfvSj9ZefoOH96UfrK/WiV2M1vVKLZPoOH96UfrIp60RsZrSAqiLcoXAVdaVYBXsFVZJlxvwpuh0jvFFBHDSXOphjj8BrH7m+Ra81yutes5QT7lk6NrbplpH++6z1x2L2NMtIv31WeuOxaqJF6EhVaY4JiputZVOe6pqpJTIcvL3Z1j1rG23WsHXKrrFV2F3KUu7JWkuNRRzbaknfDJjGsw4OFKR6XX9jQ1l4qgOgPWrbQjnXoS9ajYk7Xci/Y2saYaQfvmr9cdi8y6VXyeF0U12qnxvGHNL9xC1gSr0JUphOuUbOzSy+xxtYy71TWtGANfgEOmGkH75q/X/JawZeteTKiTHBsNVpReqqExVF1qZIzxa5+4qJmq5JX60jy53SSsF0vWrZlU7bJ3tLanwZhm6023WsEyqm0U7CtktS101LO2anldFKzwXsOCFLxaXX6Nuqy71TR0B61QSr2JetR01d+4v2NtGmOkH75q/X/JUl0rvs0To5btVPY8Yc0v3ELVhL1r1tUpkrgn6a/3OjJNLXzwknJ1HYWQdMNIf3zV+v8AktY2q8mVRGG3sTKTk7lybK7THSL99VfrjsURV3Ssqi81NVLKXnWdruzk9ajjKrbpFbbfchSce3BfMiptFjF6prq20rZMUF4r7eHihrJacP8ACEbsZUm3TLSIAD6brPX/ACWrCRexIo2JO0Tdm1DTLSL99VnrjsWLV6QXWteH1dwnmc0YBe/OAoESJtetQ4t9yYycXceDP2xJ3lVE3Wo/a9aqJetRsFkrFUvjeHxvLHDg5pwQp2h0wvlGAIbjIQOZ4DvitQEvWrgmVHjT5J3G/s5R9IAN81M7ywDtVX8o+kBG6Wmb1tgHzK0ITdabbrU+pe5HHg2mu0wvla0ie4y6p4tZho9AUJLVvkOZHl3lKjzN1rwZk233L9SVVfBmmbrXnbLBMvWqbXrU7Clmx02kl3pmMZT3OpjawYaGv4DoWW3TDSD98VfrjsWpiXrXsS9ahQ29uBd9zbRpdf8A98VXrjsVfrdfv3xVev8AktUE3WvW260qXkcG0HS6/wD74qvX/JW3aX6Qc15q/X/Ja0ZuteHS9aJPyODYX6Y6Rc16q/XHYoyuvlzrJHPqrhPM8jVJe/Jx0KNdIrLnq9X3Ck4u48Htzl51laLl511eitkzb73c7fEYqGvnp4y7WLY34GelSbdMtI/33WeuOxasHr2JFXYlyibvubUNMtIv31WeuOxWavSa81jAyrudTMxpyGvfkArXRIhl61DTZMZbXaM+Spc95c9xc48SVbM3WsIyrztU2Bybdsz9t1rKorlU0U21o6h8MmMazDg4UNtV6Eqh401TI3G2R6X39jQ1t4qwBza/5K4NMNIP3zV+v+S1NsvWvYlTa0qQ4ZstRpPeqqExVF0qZY3cWufuK8U2kV2pG4pbjUQjoY7C17bJtVVwt2y+9qO2+DZzphpD++av1/yVp+mOkWMfTVZ6/wCS1syq26TrV0mU4Myqr6iobiad8gBzhxzvWG6cjnVp0itOcrKKEpyk7bLrqgq0Zz0q04rwStFFFbLpnPSm2PSrCop2ogv7Y9KKwiUgERFYgqF6BXhVyoBcBXsOVkK9EwucAASTwAUMslZejBc4AAkncAFIig1QBLUwsfztcd4VvLbdHzOq3DyiMdqjnzEuJJyTxJVOX2Oio416uWS7aKPxyD1llyxRQuiiayGRryAR9s558rXBNvWQ241DYtm2VwbjHWPOocGaQzY0nwKjEcz2tdkNcQD0q0Hqy5+SgyVejkbt8GQJFXaKyAVcjifI8NY0uceAAUUgk2etoqGRVqKaanxtWFueGedYxKJWJJxdMvF68F6t6yplWorZcLymsVaymUoF4PXoPWPlV1koGSHqu0WNrKusooWZG0VC9WNZNZKFl0vXkuVvWVNZKBc1lTWVvKZU0C6HKusrWU1koF7XTXVnWTWShZe11UPVjWTWUULMgPXsSLF1lXWShZlbVV2qxdZNdRtJsyTKvJkWOXKmsp2iy/rqmurOsmslEWXw9ehIsbWVQ5KFmUJF62qxNZNdRtJsy9qvJkWNrprJtFl4vXgvVvWVC5TRFnsuTWVvKplTQLusvWurOU1koF/XVNdWtZU1koF0vVNYq3lUylAuay9B6s5VcpQL4evQkWNrKusooWZO0TaLH1k1komy+XryXqzrJlKIPZcvJyvTGklTVNYKiWnZK+SGAP3tEr9UkdOFWU4x7kpNkCQVQgrY/q9J45R+1T6uyeOUftVXrQ8k7Wa3qlNUrZPq7J45R+1T6uyeOUftVPWh5Gxmt6pRbJ9XZPHKP2qJ1oeRsZrWCmCpb6Oj8cp/Sn0dH45T+lX3o1+XmROCq6pUr9HR+OU/pT6Oj8cp/Sm9D5eZHRxlzgACSTuAUnlttj5nVbh5RGO1NaGgYTE9ktQ7g5u8MHaouSQucSTkniSo+8W4wr6/wVkkLnEk5J4kq1lMqiuczdlcplF6a3JQLkq0ZUlBTxQQCerbkO8CPOC7r8iU8EdNCKiqGSf1cR+11nqWHU1D55S+R2XH3Kj54OhJYlcu5nd1UI/3L/vKyaSsotctEAi1mkaxefRnmUBrFVDyjgmTHUtO6RL1r446aSIOYS+QOaxjtYMHlUQ470LiV5VlGjLLk3uxlMqiKTIrldZsfJEyts1HU3G5z01VPGHuhbC0hmd4GSeOMZWqcmejv1g0ri27Naio8Tz54HB71vnPuBXU2aR92csLbTE/MFLRSxHHAynVc70AY9KskVbOEXKldQXSronnLqeZ8RJGM6pIz7lueiOgdPfdE6u9VlfNStgdJhjI2uBaxoJOSfKPMo7lQo+4+UG5gDDZnNnb/aaCffldApf9DcgD3nvXz0jj55X4HuISiW+DiYPBS+jmj9y0kuPcdrh13Aa0kjjhkY6XH/JKiPgu5WZ0eg3JB9JxRtNbURNmJI8KSTcwHqAI9B6VCQbIyDkbiEQbV34iocNzY4BjPVl2StJ0z0KuGicsbp3sqaOY6sdRGCBn7rgeBWv1dfWVlc6tqqqWWqc7WMrnnWz1Hm8y2vSDlCrb9oq2z1lDDlojJqddxeXM+1jhk78+VOByjJh0Epzybu0nqK+aOXYOlbAIwWnvtVoznO/d6VoWV9EXXRqsuPJhR2C3viim2EDXmUkDAAc7gDzrRKTkfvcdZA+oq6EwtkaZA1z86oIzjvehS0QmR2meglNoxozSXH6QlmqKh7GbF0YABLS47853YWo2W21F5vNLbqUZlqJAwHmaOcnqAyfMuocu9X/Q9E07v0kxHoaPmnI3ZI6OgrNJ6/DGBjmQud9ljd8j/djzFK5JvgxdI+SqmtOjtfcaa6zzy0sRk2boWgOAxneD0LUNCNHaTSO51FPXXFtBDDDriQ6vfHIAHfEda6voHdHaW2LSU1Gf5VVSBrT9lj4wGjzALgj2GN5Y8Yc06pHWEdEI7DByRWmpaXU+kUszQcExxxuA9Dlg1/JrYKS31NSNKA8wxOk1AIsuwCceEpnk3xaOSS43I96X90TZ/wCVuqPeFxHHUPQnAVlcq/Q0s9fXQUdKwvnnkEcbRzknAWOuqci2j4lrKjSCqaBFTZipy7hrkd87zDd51FFmzIuXJFT0dmq6mK7zS1FPA6QR7FoDiGk4znODhclzuXf9Ab+3SW9aTvJJgdNGIWnmi1XMHpxnzrhNXTihu89NM0kU87o3t5yGuwR7lLRCZu+ivJjX3m3MuNxq2W6jkbrx6zdZ7m/exkBo8qk7pyRyCgfUWK7srXtBIiewN18cwc0kZ8q3TSa1Q6e6JU7LFdI44Q4SN1d7HADAY8DeMf5C5z3BpvycU1RPSiMUUpbtJog2aMEcCQRlvHGcJSIs0+zWavvV3ZbbfAX1Lych24MA4lx5gF0qDkfp2RsZX6QtZVPG5kcTcZ6tZ2T6Fg8jt4oo9JboblNHFWV7QYnvw0OOsS5o5gTkHHUs7TLkyvdwvlXdbfXRVW3kMjY53FkjehoPDA5uCUGzTdNdCq7RKWJ00rKmjnJbHOwFvfD7LhzHCkqrQSnpOThmks1fMJnwskbT7MauXOwBnOeByo7S2+6U1MbbDpH3joHNcI3Qta7IGAdYcRv4866DysOFs5ObXbG7taSKLHVGzJ9+E4Js5/oboNctKy+aF7KWhjdquqJATk9DQOJ9y3CTkfppYXtodIRJUM4h0TS3PXquyFOaCvor9yXtsturu5awQPhm1D+kjcXEl2OJB6esrT/qPpjodXG62Yw1TomuBdT984tI35jcN/vSiLNct2isrtN26PXidtC5pdtZcggANLgQTgEHdjyrfIOSWz1Li2n0kfM5oyRGyNxHocuXX2811+ubq66SNkqC0MJbGGDA4bguo8hFIG094rnDAL44geoAuPxCIl2eH8ldijkMcmlOo9pw5rhECD1jWXOrRZH3nSqOz0Ehc2SdzBKRwjBOXkeQZWFeKru69V1Wd+3qJJMnrcSuscklohsujlbpTchqCSN2zJ+zC3e4j/mIx5utRVjsRWlnJhT2PRqsulLc56h9MA4xvia0EawB3g8wOVzHeTgDJ5l3fRCsl0s5Pb/3RkzVU9SC082s0OaPNuC4zo3Rmv0ltlJjO2qo2kdWsM+7KloJnQrxyTCi0bqK6kuM09XDBtdg6EAOwMuAIOeGfQubWqjdcbvR0LCQamZkQIGcaxAyvpG4X5lHpvbLPI4BldTSuaD98OGr6QHBc0t+i30Vy30tIyPFIHurIOjU1SQPM7d5kaITIjTXQel0buVoo4LjJO+vkLXOlY1gjbrNbnj1n0LZYuSiyTSiKHScyPPBrGxOJ8wcoPlrq9tplDTA97TUjAR1uJcfdhW+Rek2+mzqgt3UtK9+ccCcNHxKVyOaNhn5J7LTyalRpM6J+M6sjI2nHkLlzXSi20tn0hqrfQ1Zq4YC0CbA74loJ4EjnwpflSqu6+UK587YXNhH9loB9+VqKhkorlMqiISVymVREBXKZVF6DSVAKZTK9GM9CpqlCRlXI2ZKpHGSVP0VJDQUza64N1id8EB4vPSepUnNRJSsrRUkNBTNrrg3JO+CA8XnpPUoyur5auodNO7WefQB0DqXm4V0tXUOmmdrPd6AOgdSwCclVhDndLuS37Iv7bqCbbqCx0WlIrZkbbqCbbqCx0TagZG26gix0TagZG9N6z+6qHxL/vKd1UPiX/eVW34Onpx/Ev3MDem9Z/dVD4l/3lO6qHxL/vKW/A6cfxL9yOIJXnUKk+6qHxL/ALyndVD4l/3lTufgjpR/Ev3IzUPQmoehSfdVD4l/3lO6qHxL/vKbn4HSh+JfuRoYcqRp4GU0Taiqbkn9XGftdZ6l6bVUYILaIZHDL15ENRcHvl3HpLjgDqChu+5eEFH7vLMOpqJJ5S+Q5cfcrGCVKfRM+eMfrrJp7UWMc6VrJHDwW6+B5ym9JEdDJN8kCQvKka6GMRRzxN1BJkFmc4I6OpR54q6dnPODg6ZRERSUCIrtLO6mqoqhjWOdE8PAe3WaSDneOcIDu+ikFHyfcnf0jdWvbNOWzTtYAXlztzGAHnA+ajrJphoNNpLSuoLHNT3Gpm1GVLoGghzzgknXPHPvXNdI9Mr1pLTQ090qI3xRPL2tjiDAXYxk44/moOmnkpqqKohOrLE8PYegg5CmytHSuXKi1NILdWNH84pjGestd2OCnuVQi1cmdstjdxc+GLA6GMyfeAuaX/TK8aQmlNzkgkNLJtItWBrcHdxxxG4bl40k0uvGk0dPHdZo3tp3OcwRxBm84znHHggogF3mSk+u/JBSU9slj7pjiiAa52AJIhgsPRkfELgylbHpDdrBO6W01slOX+G0YLX+Vp3FESzaLHyW6Q1lyjZc6XuGkDhtZHyNLi3nDQCcle9MLFo7R6W2yxaPtkfUOqGMqnOmMgaXOADPLxJUbcOUbSqvp3QPuWxY4Yd3PG2MnzgZ9C1y23Cottzgr6Zze6IJNowvbrDW6SDxTgcnXuWu71VvjtNJQVU1M55kkcYZCwlow0A4PlWqcmVfdrlp5QRVFzrZYI9eWRj6h7mkNaeIJ6cLWdI9I7lpLVxVN1lY+SKPZs1IwwAZzwHlXjR+/V+jtwdW2x0bJ3RmPWkjD9xxncfIhFcG88pdNPpDypUlmpDmQQxQ55m5y9zj5Ac+Zb1pLfdG9ELRR2K400tRSyQajaeJgd+jbgZdkjifScrjNNpleKbSSpvsckBuFQ3UfI+BrgBuG4c24BR9+vVdf7m6vucoknc0My1oaABwAA4JYo7loBpBovcayrpNGrY+ge1gmlBiDA8A4HBx3jPvXFtM6L6O0zu9MBhrKp5aP4SdYe4qzo9frho7cHVtrkYyZ0ZjJewPBacHgfIrN7u1XfLrLcLgWOqJQA8sYGA4GBuHUEJ7HX7z/ofkEggHevmpYmY65Hax9xK4kthvWmV5vdnhtlfLCaSFzXMbHCGHvRgbx1Fa6jCMm30c9xuFPRUrNeeokEbG9JJXf7pcrDoDotQWmvikngkjdDsomgmTd37iCRuJPvXCLHeKuxXRlwoNkKmMEMdJGHhuRgkA86u6Q6Q3LSOuZV3WZskjGCNoYwMa0ZzuA6yi4D5OzaC6R6JV14lodHLTJQVMsRe9xiawPDebc49K0u7aN0Vx5aKy0180lNBWPMrHRkAlzmawG8Y3nK0ix3itsN0juFukayojDmguYHDBGDuKuX2/3C/XVtxr5Gd1NY1ofEwR41SSDu59/FLIo3O/cnmkFjvIdoqKyopXNBZNFMGyNPOHYI51vomuFn5LKx+mNQ2aqMEjCHODidYEMYSPCdv/AM4XK6TlL0rpoBF9ItmAGA6aFr3ekjeoS+aRXe/ytfdq6So1PAYcBjfI0bkFM3PRjk8odItBjc6StnNzxIwQlzRGJGncDuyMjHPzrM0GsGnlt0gpmyd00dvjkG3bPMHRlg4gNyck82Fz+x6QXawTultNbJTl/htGC1/ladxU7VcpmllTAYvpFsIIwXQwMY704Qcm4co5pbtyl6N2qHVfPFI1tRjmDnhwafMCfOrfLZUxTXmxUE0hZANaWVw4tDnBufMAVzC2Xestl5iutPIHVkby8SSjXy4ggk54ner2kN/uGkVwbW3SRj5mxiMFjAwBoJPAeUpYo37SfktqLdDTVWictVWuydoDI0PA+y5pGMj8lt3JtS6UW6hq36VVMjKZrQYWVMoe+PGS5xOThuOkrklm070ks1Kylo7iXU7BhkczGyBo6BneB1K3fNNdIb7TmnuFxead3hQxNEbHeUDj504HJH6RVUFbpJcqqkaG081TI+MAY70uOD811zQDFo5HbhcSNUyNqJgfINQe8LiXOth+uV5+q/1fEsTbfs9nqiEB2M58LjxQlmFozZZr/pBR2yHIMz+/ePsMG9zvMMruOl2kmjOjdLT2G6UUlTTvgbimiYHNaxpw3WyR0e5cR0d0juGjdXLU2swsmlZqF8kQeQ3OcDPD8ljXq7Vl7uktwuMokqJcZIbqgADAAHMEXAas71yf37Rq5mspdG7c+gbFqyysdGGB+d2dzj0LnWhVoMPLM+kLcNoKid+OpudX4hano5pHctGquWptUrGSSx7N+vGHgjOeB8iyqTTG8UmkdVfIJIBX1TdWRxgaW43cBwHghLIo2Plauk0PKNDJSyFstvhi2ZHM/wAP5hdZtDqTSFto0lgwHimewAc2vjWb5nNK+brvc6q83We4V7w+onILy1uqNwA3Dm3BTOj+nF+0dt5orbURtpzIZA2SEPwTjOM8OCWGinKLV926f3iUHLWz7IeRgDfkt75CKTDLxXOG4mOEH0uPyXJKqeSqqpqmY60szy95xjJJyfipyw6Y3nR+2zUNslhjhmcXv1oQ5xJGOJ6ghPsRl8qzXX2vqyc7epkkHkLjhYKqqKAEREJCIiAqOKlrNSRVD5Xz6xigjMjmtOC7mx71ErMoa2WjnEsLgHAEEEZBB4gjoVJpuPBKfPJtEtjp6uiZPTbCnecEt2xc3BHOTwKwDo7Jn+d0ftVg1d3fUQiERxQxA62pEzVBPSVHmffwCwjDJ5LuUTYmUNLagamtlhqHN/VQxOzrO6+oKFuFdLV1Dppn6z3egDoHUsR0pKtk5WscdO3yyrl7IE5KoiLUqEREAREQBERAetYprFUwUwUHJXWKaxVMFMFByV1imsUDSV7EaglJs8ZKqMlXGxZUpTWiRwa6UhjecZ75Q5JGuPDOb4MWjpdrmSR2pCzwn/IdaVlXtcRxt1IWeCz5nrVa6p18Rxt1IWeCz5nrUeTkqEr5Zec1BbYlzab1fgrHw5DdUtdxa4ZBWEitSMVkknaMqpqnzuBfjAGA0DAA6ljKiKUqKyk5O2EREKhERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAVcqiICuVREQkIiqBlCABlXY4XPIABJPMF6ghdI9rWtLnE4AA3krYRs7FD9l9yePKIAfn/AJ8uc51wu5dKyDFHL+E/1Cnccv4T/VKlDpJcvGj6rexU+sly8ZPqt7FneXwv/v8ABNRIzuOX8J/qlO45fwn+qVJ/WS5eMn1W9ifWS5eMn1W9iXl8L9f9CokZ3HL+E/1Sik/rJcvGT6rexEvL4X6/6FRMX6In6YvXT6In6YvXUfrprrWpeTbfi8fuSH0RP0x+uqi0Tnni9dR4dlZ1HBtAZZTqQM8J3T1DrUO17l4dObpR/cyYLO/aAzOY2PnLXZKzTHM06sUFKGDc0EgnCh6ytMpDGN1IWeAwf54rCMpyq7ZPuadbHj4ijZmmSM607KVkY3uIGSrFRcKeTUeZCGxu1tmGd8T5eC18yFeS4lSsZD1bqki5USGSVzzxcSVYVd5Rao4W7dlEREKhERAEREAREQBEVUB6bFI4ZbG8jpDSVUxStGTG8DpLSu4aO1DdHuTKlq5GFwhpTO5gOC4uJOPeFH2blJorrc4KCegmg7oeGNeZA9useGRheb87kk5OGO0vezo6MVVy5ZxtF0blYsdHQyUlxo4WQOqHOjmYwYDiBkOx08crUNF7M++3+moG5Ebna0zh9lg3uPy8668eohkw9XsjOUHGW0jBDKQCInkHnDSra+laerp4682yDvXU8DJNQcGsJLWj3L590jpO4dJLjS4wIqh4Hkzke4rDS6z5iTi41RbJi2K7I5rHPOGNc49QyqOaWnDgQegjC6hyNUxxdavp2cQPpJ+S0rTSq7s0xus2cjuhzAepvej4LWGo355Yq7e5VwqCl5IVrXPOGNLj0AZRzHNdhzXA9BGFv/I/Ta9/rar8Gm1Qetzh8gVTSQm7csEFNnWayeGLzNAJ+ah6ms0sddldkrH6FLyaE6ORgy9jmjpLSF5XV+WSrIoLbS6x/STPlI8gwP8AEVzew03dt/t9NjO1qGNPk1hn3K2DP1cPVaoicNstphOjkYMuje0dJaQgikLdYRvLekNOF1rliqi2y0FNrfrahzyOprf/AMlnxE2jkfzktcLeT/ak/wD6XMtdeKE9v3nXc06PqavscTREXonOVAJIABJPMF7MMoGTE8AfwlbDyeU3dOnFtGN0bzKf7LSfjhdzn1KuKpoi7JdHqPBPM8EBefqtd8vNR22b48O9XZ8zr22N7xljHOA6Gkr0+CRtSafVJka/U1QN5OcYXfdE7XHo7Y6K3E4qZQ6SXH2n4y7zDcFrqtUtPFOrbK48bmz5/ex7Ma7XNz0jCot85XaozaT09PnIgph6XEn4YUdyc2P6Y0kZLMzWpKPEsmeDj9lvnO/yAq0dQuh1pKuLIcPXsRq5hlAJMTwBzlpVtfSD54brBdKFji7Z61NLv+05gP8A8l84vY6N7mOGHNOqfKFTS6r5i7VNf8lsmPZXJRZYtdxMW1FBVGPGdcQOx6cLp/J9YKC2aN/WG4xtfM6N0zXPbrbKMZ4DpOM58it0/KtDJcmRyWx8dI54btNtl7R0kYx5srOWrySlKOGG7b3JWJJJydWcpII4r2IZSARE8g8CGldF5UoLNUU9PcbdUUj6wybOUQSNJe0g4cQOcY49auW3lPp6G20tGy0zEQRNjBE4GcADoWi1OSeNTxwtv27UR00pNSZzbYTfhSeoUMMrQSYngDnLSvoTSK/NsVhNymhfIcsbsg/By7mz1b1zvSLlHZeLDV2+K3ywOqGhpe6YOAGQTux1LLBrMubmOPi+9lp4ow7y5OfNikcMtjeR0hpKrsJvwpPUK7ho7UN0f5MqarkY5whpTO5gOC4uJOPeFA/+rMP7om/vA7EjrMs5SWPHaTruOlFJbpHK3sezw2ObnpGF62Mv4UnqFbPpVpEdMb1b2x0z4GtxCGOfrElzt5+C6tpXpHForbKeZ8Dp9eQQtja/V3AcfcPSr5dVPHsjs9UvayI41K3fCOAujewZexzR1tIXhdy0a0wt+lk81BLQujkbGX7ObEjXt4Hm61zLT+0U9l0qmp6NupTyMbKxn3NbOR5MgqcOqc8jxTjtZE8aUdydo1pERdpiEREAREQBEXtjclCTzhFPU1hkljZrTwxzSNDmROJ1iDwzgbvOsGW3zRvLXRPBacEapWayxbqydrI8DKvwQukeGtaXOJwABvKyGUUpcAIpCScAahUydnYofsvuTx5RCD/8v8+WJZPZdyVHyU/R2KH7L7k8eUQA/wDy/wA+XX55nPe5znFzickk7yUnmdI9znOLnE5JJySVYJykIVy+4k7BJTJ6VRFqVK5PSmT0qiIQVyelFREBK/RNV+CfSE+iar8E+kLJ+nJvuR+g9qp9Nzfcj9B7Vjcz0tum8spTWiUyjbNLGDed4yeoK5V01VNhjICyJm5jAR6fKsSe7VEjgQ/UxzM3KybjU/jyespqT5I6mGK2qy6bXVH9ifSFQ2qr/Ad6Qq09znZIHOkc8c7XHcVfqsui7oppHmE8RrHLD0FLkmVUcUlasxvour/Ad6Qn0XV/gO9IVh1RKP2j/WKp3TJ+I/1ireoybxeGZH0XV/gO9IXiS3VMbC98Lg0cTuVnuqT8R/rFXYK2aOUPbI4kcxJIKeoXhfkxHNwvClamCOohNTSjAH6yPnaexRrm4Vk7MsmNwZ4REUmQREUgIiKAF6YwveGNGXOOB5SvKldFqXu3Sm2U5GQ+pZkdQOT7golLbFvwSlbo7dfLFLctEvoWmmbATHHHruaXABuN2B5FrejvJ3DZbpHcrjcGTdzHXY0M1GgjncSeZeOVu51FJS22ClqJYXyyPkcY3lpIAA5usqS0Frm6R6EOpK55lfGHUs5ccktI3E+Y+5fOR62PTb1L0yfJ3vZLJTXKNH5S9I6e93OGloJBJS0gP6QcHvPEjqGMZ8q2zkws7LVo9LeKzDJKtusHO+xC3f7959C59ZtGp63TEWSYEbGZwqHDmY07z5xw8oXVtK9K6PRSOkg7kM75GkNhY8M1GN3A8D5PMurU+nHDS4eb/j/Zlj5k8kzWdBL3JduUS61MmsG1cDtm08zWuGqPQte5UaXubTWeQDAqImS+fGqfe1blZOUinut5paD6LfAaiQRiQzghpPDdqqK5Y6XE1rrQNxa+Jx8hDh8SpwuUNYt0dtqu99hJJ4nTvkneSqAUuhhqHYaJp3yFx3DDcDPuKwptGdBZ5pJpLo0vkcXOPd7d5JyeZZ7P9EckGR3rxb8/2pP/AOlxPHUmDFLPkyZIzcefYTkoRjFqz6A0TstktcM77FNto53ASP2wkGW82Rw4rn2h5+lOVeorD3wZJPMD1b2j4hbZoQBa+TIVTu9JimqT78e5oWm8k9XFDpZLHM4CSpp3MjJ53ZDsefBWWOMks8rt9izauC7FzleqdppLS0wO6CmBPlc4n4AKM5NabunTiiOMiEPlPmace8hbPygaG3e6383G2RNqI5Y2tczaBrmFoxz8QpXQLRGTRttRcbrJE2pfHq6odlsTOJJdwzuHkwtlqMUNGoxlzVV9WU2SeW2uDXuVuV1TpHbaCPeWw8Ot7sfILZOU2RtDoI2kacCSSKEDqbv/APiFpj61mk/KtSyw99TGpY2PPOxm/PnwT51uvKRY7rf6WhgtcLZGxyPkk1pA3fgAcfOs5JY5YITdVyy6uSnJHFEW0VmgekNFRzVVRSxNhhYXvdt2nAAyedauvZhkhkVwdnI4uPdG/wDJBTbTSKrqSN0FMQD1ucB8AVvVmuIn070hpNbOyjg1R5GkH3uWv8jlNq2y41RH62ZsYPU0ZP8AiUVobdNryrV0hd3tc+dg8xy3/CvF1EetlzP8KX/Z1we2MfqzN0e0cbPyo3eokZmmt9QZGgjcZHb2jzZJ8wW0Wa4C76ZXWWJ2tTW6JtLGRwLy4uefS0DzLxpZcIdGLDca2nOKyvl/R9JeWhufI0DKjuSWDYaLVFVJxnqXOJPOGgDtWOSTy4nmf0iv+S8VtkoL8znmn1T3Xpvc3A5DJREP7IA+S6do5SRaG6CPqqtoE+z7onHOXkd6z4D0rRdCLV9YtNZq+dutSwSuqZCeDnFxLW+nf5At40q08pdH7qKDuN1XKGB8hbKGhhPAcDvxv866dS5S2abGrpJv/BnjpXkkRnJLXy1YvRqHF00k7Z3E85dnPvC55pbSdw6WXSnAw1tQ4tHUTrD4rquiuncGkN37gbb30zjG54eZQ7OMbsYC1LlCo6aLlGo5K0fyOqELpsHHeg6rt/kCtp5yhq5bo1a7fkRNJ41TsltBtNrWyxwWi8vbTvhYY2ySNzHIzmB6Dvxv3LOq9ANGrxC6otNQYNbeHU0okjz/AMp4ekLB0t5O4DQxSaM0oEzHHaRumJ12kbsFxx/+1Z5PtEL5bL62vr2mjgY1wMWuC6XIwAQDw59/QsZSxbZZ8OTa/H+iyUrUJxs0XSOw1Wj11dRVeq7vdeORnCRp5x2KzYabuy/2+lxna1DGnyawytp5V7jBWaSxU0Dg80cOzkcPvk5I825YHJtTd06cURIyIQ+U+Zpx7yF6ccsnpepPvRzuK6m1G58sVTqWWgpmnG2qC/HU1v8A+S5Ixpe8MaMuccAeVdA5YanXvlDSg7oacvPlc4/Jq1LRal7t0ptlORkPqWZHUDk+4LPRLp6VN/Vls3qyUdwu1HbBoyy23epbTUZZHCXGUR51QMDJ/wCVal9V9AM/0sz+/t7FLco9lul+oKOntcLZQyV0kmtIG43YHHylc+PJ1pKASaOLA/47O1efpVF47eXa37cG+S91bbLOitJBU8otJDSAmlZVufHk5Oowkjfz8Aun6b6LVOk8dGyGsjp2U5c5wfGXaxOOjyLQ+Sal2mlssxAIpqZ5z1khvavfKPe62DTR0dFWTxNpo4xqskIbrY1t4G7nC6M0cmTVqON04ozg1HE3Jd2bdo3o1b9CYKm43G4sdI5mo6V41Gtbxw0cSThct0svP09pFU17WlsTiGxNPEMG4efn866zpHDHpXyeGpgaHSOhbVRAcQ9o74f4guGq+gXUlLLN3PsyM3pSiuwREXqHMEREAREQBXIzg71bVQjJNvpLzTNkFU6eaGcsayWNjA4SavQTw4LFn0lr3SOMc+o0nc0NBwOjgtb1yqFxKwWCF20X3snjpJcsfzo+o3sURNO6R5c5xc5xySTklWMqi0jjjHsirk2VJVFVemMJKuVKNaSroiUrarYJ2uqKl2ypIvDk6eodazX31sTiymoaZsLdzA+PJx1lYvI7qKsuo+TXtj5E2PkU99YZPE6P2SfWGTxOj9ko35PBNR8kDsfIinvrDJ4nR+yRN+TwKj5NayUyVRFuUKqiIhBUHCy6OqdBJrN3g7nNPBwWGqg4UNWXjJxdokqumY6LuimyYTxHOw9BUc5pBWVR1ToJNZu8Hc5p4OCyZ6MStE1GC+N3Fo3lh6FW9vDN3BZFuj38EUvQyszuCoz+ok9VZUVtxCZKhkoA+yxu/wApzwClyRSOCbfYwaaofBKHxnBHoI6CsuogjqIjU0owB+sj52np8ixqunEDmljtaN7dZpxjcvNLUvglD4zgj0EdBUVfKLp7fRPsWHNwV5wpeSkbWN21G3efDizvaexWRa6r8B3pCncirwSvhWR2CmFNw2tzInSVEL3EfYaQN3SSsGtgZHs3xEmORus3W4jpCKabEsEoxtmCiqqKxzhZdsuFTarhFXUT2sqIiSxzmhwGRjgd3OsREaTVMnsSl8v1xv00UtzmbK+JpazVjDAATnmXqx6RXSwmY2yoEW2ADw5geDjhx8qiUVOnDbsrjwTud3ZsFPpheqe6VVxhnhbV1TWtlk7nZ3wHDdjd81G3i7Vt6rzWXGbazFobkNDQAOAAG4LBRFjhF2lyHJtU2XqWolpKuGpp3assLw9jsZwQchSt70pu9+pmU9znZLHG/XaGxNYQcY4gKERS4RbUmuURbSonrhpderjaTbaqpY6kIa3UbC1u5vAZAzzBQSoiRhGCqKoNt9yeOl16Nj+iO6WCi2Wx1BC0HV6M4yoNj3xva+NxY9py1zTgg9IK8okYRje1VYbb7m4UfKNpHTQiN08FRgYDp4su9IIyoy96W3q9xbGtqyIDxhiaGMPlA4+dQSLOOnwxluUVZZzk1TZmWq5VVouEddQvayojzqucwOxkYO4rYf8A1E0n8ei/uzOxakitPDjm7lFMhSlHszZa/TjSC4UE1HVVkboJm6j2iBjSR5QFrSIrQxwxqoqg5OXcnrPpbebLQGjt1RHFAXF5Bha45PHeRlRdBX1NuuMVdSSalRE/XY4gHf5CsVFCxwV8d+43Mlb5pDc78+F1zqBLsQQwNYGAZ47gsq36X3q22kW2jqWR0oDhq7FpPfZzvIzzqARR0se1R2qhud3ZOWTSm7WKlfT2yeOKN79d2YWuJOMcSFF11ZPX1s1XVyGSeZxe9x5yVjorKEVJyS5ZFtqjNtNzq7RcY62gkEdRGCGuLQ4bxg7ir98v9xv0sUlzlZK+FpawtjazAJzzcVFomyLlurkW6o2a0acX600zKeGqbNAwYYydmvqjoB446sq9cOULSKthdEKmOma4YPc8eqfTvI8y1NFm9NhctzirLdSdVZUkkkkkk7ySpCy3musdY6qtsjY5nMLC5zA/cSDwPkUci1cVJU+xVNrlGdd7tWXmvNZcJRJOWhpcGBowOG4LxbLhU2q4RV1E9rKiIksc5ocBkY4HyrERNsdu2uBbuzbf/UTSfx2L+7M7F5fyhaTSRuY6ujw4EHFOwcfMtURZfLYfwL9C3Un5JWx6QXKwyTPtkzInTANeXRtfkDhx4LEuVfUXO4TVtY8PqJjrPcABk4xwCxUWihFS3JclbdUbBadMb5Z6BlFQ1TGU7CS1roWvxned5CgXuL3uccAuJO4YC8okYRi20u5LbfDCIisVCIiAIiIAiIgCqg3lZ9Bbp61zhCwENGXOcQ1rfKSoclHlkpWYCAZUjV22akkDJmgEjLSCCHDpB51bhpS54a0ZJOABzqu9VZNMtQU7pHBrQSScADnWzW/RipdM3utuzi4uw4E+QKRtdthtVO6pqnNbM0Zc47xEOgdLioK8Xl9VKBHmOFngMz7z0lcryTyOodjRRUVbJW5W241WrFFTNipot0cQkG7rPWot2jtyJ/Ut9oFEGreT4bvSVTup/wB93pKvHHkiqTIcosl/q3cvwW+0CfVu5fgt9oFEd1P++70lO6n/AH3esVbbk8kXEl/q3cvwW+0CKI7qf993rFE25PIuJhoiLoMwiIgCIiAqDhX4amSInZyOZnjg4WOiNWWUnHsZwr6n8eT1lkQ3RwidHOXyNPOH4Pkz0KJVcqrgjWOea9zKq6nbubhoYxo1WtHMFi5RUVkqMpScnbLrJXM8FxHkOFdFTJ+I/wBYrFRRSJU5L3JKC4OYwskG1Yd+HOPxWPVVJncCQGtaMNa3gAsZURRS5LPLKSpsIiKTIIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiICqqGko0ZK2C1WyCWCKWoEjzPIY4o4yGkkcSSeCpOagrZZKyADSCp+0TwuonUssrIXbVsrXSAlrsfZOFlVmjFS2X+Ss14yARrOAI6irDdHbk0/qW+0CxlkhOPcuoyiyWqby0GKGCKmqHgYcWxd7kng0K7WXQW6naJIKbu52/UYzAjHWelRbiyxxZfqvuLhuHEQjp6ytdqKh8sjnvcXOcckk7yVjDCpfl/JZyaJK63qevIEha1jeDGDAz0+VQz3lxXkklUXbGCiqRi233CIisQEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAemnBUvQXRsFPsJ4Gzwh2s0FxaWnqIRFScVJclk6PNddJKqUOOI2taGsYwnDQsM1T/vu9JRFChFcIW2Wnyl3E5VonKItEQUREQgIiIAiIgCIiA//9k=",
    ][n - 1];
}
