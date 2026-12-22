import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import http from "http";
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
    AUTH_DIR: path.join(os.tmpdir(), "rahul-ai-auth"),
};

const DEFAULT_SETTINGS = {
    autostatusview: true,
    alwaysonline: false,
    mode: "public", // "public" | "private"
    autodl: true,
    autoreact: true,
    autobgm: false,
};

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

// ===================== KOYEB HEALTH SERVER =====================
function startHealthServer() {
    const server = http.createServer((req, res) => {
        const urlPath = (req.url || "/").split("?")[0];
        if (urlPath === "/" || urlPath === "/health" || urlPath === "/healthz") {
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(
                JSON.stringify({
                    status: "ok",
                    bot: CONFIG.BOT_NAME,
                    connected: isConnected,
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

// ===================== SESSION LOADER (ENV-BACKED) =====================
async function hydrateSessionFromEnv() {
    ensureDir(CONFIG.AUTH_DIR);
    const credsPath = path.join(CONFIG.AUTH_DIR, "creds.json");
    if (fs.existsSync(credsPath)) return;

    const sid = CONFIG.SESSION_ID;
    const prefix = ["RAHUL", "AI"].join("-") + "~";
    const shortPrefix = ["RAHUL", "AI", "S"].join("-") + "~";
    if (!sid || !sid.startsWith(prefix)) return;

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
                }
            }
        } catch (err) {
            console.log("[SESSION] Short session hydrate failed:", err?.message || err);
        }
        return;
    }

    const payload = sid.slice(prefix.length).trim();
    if (!payload.includes("#")) return;

    try {
        const megaMod = await import("megajs");
        const File = megaMod.File || megaMod.default?.File;
        if (!File) return;
        const file = File.fromURL(`https://mega.nz/file/${payload}`);
        await file.loadAttributes();
        const buf = await file.downloadBuffer();
        fs.writeFileSync(credsPath, buf);
        console.log("[SESSION] Hydrated creds.json from MEGA.");
    } catch (err) {
        console.log("[SESSION] MEGA hydrate skipped/failed:", err?.message || err);
    }
}

// ===================== MENUS & SETTINGS TEXT =====================
function buildMenu1() {
    const p = CONFIG.PREFIX;
    return [
        `⚡ *${CONFIG.BOT_NAME}* · *${CONFIG.OWNER_NAME}*`,
        `Mode: ${settings.mode.toUpperCase()} | Up: ${formatUptime(Date.now() - startTime)}`,
        `──────────────────────`,
        `• ${p}menu · ${p}menu2 · ${p}settings`,
        `• ${p}ping · ${p}ping2 · ${p}mode <pub/priv>`,
        `• ${p}autostatusview · ${p}alwaysonline`,
        `• ${p}autodl · ${p}autoreact · ${p}autobgm`,
        `• ${p}play · ${p}song · ${p}mp3 · ${p}image`,
        `• ${p}pair <number>`,
        `• Status reply: send / sent / give`,
    ].join("\n");
}

function buildMenu2() {
    const p = CONFIG.PREFIX;
    return [
        `✦ *${CONFIG.BOT_NAME} NEXUS* ✦`,
        `Owner : ${CONFIG.OWNER_NAME}  |  Prefix : \`${p}\``,
        ``,
        `[CORE]  ${p}menu  ${p}menu2  ${p}settings  ${p}mode`,
        `[STATS] ${p}ping  ${p}ping2`,
        `[AUTO]  ${p}autostatusview  ${p}alwaysonline  ${p}autodl  ${p}autoreact  ${p}autobgm`,
        `[MEDIA] ${p}play  ${p}song  ${p}mp3  ${p}image  ${p}pair`,
        `[STORY] Reply video/image status -> send / sent / give`,
    ].join("\n");
}

function buildMenuContextInfo(title, body) {
    return {
        externalAdReply: {
            title,
            body,
            mediaType: 1,
            renderLargerThumbnail: false,
            showAdAttribution: false,
            thumbnailUrl: CONFIG.MENU_IMAGE,
            sourceUrl: CONFIG.MENU_IMAGE,
        },
    };
}

function buildSettingsText() {
    const flag = (v) => (v ? "ON ✅" : "OFF ❌");
    return [
        `⚙️ *${CONFIG.BOT_NAME} SETTINGS*`,
        `━━━━━━━━━━━━━━━━━━━━`,
        `• *Mode:* ${settings.mode.toUpperCase()}`,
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

// ===================== MAIN SOCKET =====================
async function startBot() {
    await hydrateSessionFromEnv();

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
    });

    sock.ev.on("creds.update", saveCreds);

    let startupSent = false;

    sock.ev.on("connection.update", async ({ connection, lastDisconnect }) => {
        if (connection === "open") {
            isConnected = true;
            console.log(`[${CONFIG.BOT_NAME}] Connected successfully!`);
            if (settings.alwaysonline) {
                try { await sock.sendPresenceUpdate("available"); } catch {}
            }

            if (!startupSent) {
                startupSent = true;
                const ownerJid = normalizeJid(sock.user?.id || "");
                if (ownerJid) {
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
        }

        if (connection === "close") {
            isConnected = false;
            const code =
                lastDisconnect?.error?.output?.statusCode ??
                lastDisconnect?.error?.statusCode ??
                null;
            const loggedOut = code === DisconnectReason.loggedOut || code === 401;
            console.log(`[${CONFIG.BOT_NAME}] Disconnected (${code})`);
            if (!loggedOut) {
                setTimeout(() => startBot(), 3000);
            }
        }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
        if (type !== "notify") return;
        const msg = messages?.[0];
        if (!msg?.message) return;

        const remoteJid = msg.key.remoteJid || "";
        const isStatus = remoteJid === "status@broadcast";
        const senderJid = normalizeJid(msg.key.fromMe ? sock.user?.id : (msg.key.participant || remoteJid));
        const body = extractText(msg);

        // 1) Auto Status View
        if (isStatus && settings.autostatusview) {
            try {
                await sock.readMessages([msg.key]);
            } catch {}
            return;
        }

        // Always-online presence tick
        if (settings.alwaysonline) {
            sock.sendPresenceUpdate("available").catch(() => {});
        }

        // 2) Auto React (skip status)
        if (!isStatus && settings.autoreact && !msg.key.fromMe) {
            const emojis = ["⚡", "🔥", "✨", "🤖", "👍"];
            const pick = emojis[Math.floor(Math.random() * emojis.length)];
            sock.sendMessage(remoteJid, { react: { text: pick, key: msg.key } }).catch(() => {});
        }

        // 3) Status Reply Media Sender ("send", "sent", "give" -> Video/Image + MP3, NO caption)
        const quotedStatus = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const isReplyToStatus =
            !isStatus &&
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
            return;
        }

        // 4) Auto BGM (when enabled in chat)
        if (!isStatus && settings.autobgm && !body.startsWith(CONFIG.PREFIX) && !msg.key.fromMe) {
            if (Math.random() < 0.15) {
                await sock.sendMessage(remoteJid, { text: `🎵 *${CONFIG.BOT_NAME}* AutoBGM active!` }).catch(() => {});
            }
        }

        // 5) AutoDL (ONLY in normal chats, NEVER on status@broadcast)
        if (!isStatus && settings.autodl && !body.startsWith(CONFIG.PREFIX)) {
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
        if (!body.startsWith(CONFIG.PREFIX)) return;

        const botJid = normalizeJid(sock.user?.id || "");
        const isOwner = msg.key.fromMe || senderJid === botJid;
        if (settings.mode === "private" && !isOwner) return;

        const withoutPrefix = body.slice(CONFIG.PREFIX.length).trim();
        const [cmdRaw, ...args] = withoutPrefix.split(/\s+/);
        const cmd = (cmdRaw || "").toLowerCase();
        const query = args.join(" ").trim();

        const reply = (text) => sock.sendMessage(remoteJid, { text }, { quoted: msg });

        switch (cmd) {
            case "menu": {
                await sock.sendMessage(remoteJid, {
                    text: buildMenu1(),
                    contextInfo: buildMenuContextInfo(CONFIG.BOT_NAME, `Owner: ${CONFIG.OWNER_NAME}`),
                }, { quoted: msg });
                break;
            }

            case "menu2": {
                await sock.sendMessage(remoteJid, {
                    text: buildMenu2(),
                    contextInfo: buildMenuContextInfo(`${CONFIG.BOT_NAME} V2`, `Prefix: ${CONFIG.PREFIX}`),
                }, { quoted: msg });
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
    });
}

startHealthServer();
startBot().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
