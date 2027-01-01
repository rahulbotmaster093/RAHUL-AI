import { AsyncLocalStorage } from "node:async_hooks";
import _0x1f08dd from "fs";
import _0x5347b6 from "path";
import _0x34966f from "os";
import _0x4f756d from "zlib";
import _0x5b7b28 from "http";
import _0x1af6c2 from "crypto";
import { spawn } from "child_process";
import { createRequire } from "module";
import _0x59e285 from "pino";
const require = createRequire(import.meta.url);
let FFMPEG_BIN = String(process.env.FFMPEG_PATH || "ffmpeg").trim();
try {
  const bundledFfmpeg = require("ffmpeg-static");
  if (bundledFfmpeg) {
    FFMPEG_BIN = bundledFfmpeg;
  }
} catch {}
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
const BOT_RELEASE = "V1.4.10";
const CHANGELOG = [
  "Menu photo shows the full banner; footer removed",
  "New YTDL API added for video, song and AutoDL",
  "Video 'broken file' error fixed",
  "All existing commands retained",
];
const updater = (() => {
  const _0x3f1aca = Number(process.env.UPDATE_CHECK_MS || 180000);
  let _0x2b2f48 = String(process.env.RENDER_GIT_COMMIT || "").trim();
  let _0x15ecfa = "";
  let _0xcc1c75 = null;
  async function _0x1868e1(_0x4840b2) {
    const _0x5d4615 = await fetch(
      `https://github.com/${_0x4840b2}/commits/main.atom`,
      {
        headers: {
          "User-Agent": "RAHUL-AI",
        },
        signal: AbortSignal.timeout(20000),
      },
    );
    if (!_0x5d4615.ok) {
      throw new Error(`GitHub HTTP ${_0x5d4615.status}`);
    }
    const _0xf3f336 = (await _0x5d4615.text()).split("<entry>")[1] || "";
    const _0xe6ddd9 = _0xf3f336.match(/Commit\/([0-9a-f]{40})/)?.[1];
    if (!_0xe6ddd9) {
      throw new Error("GitHub feed could not be read");
    }
    const _0x33a194 = (_0x5e9b30) =>
      _0x5e9b30
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&");
    const _0x3ec2a6 = _0x33a194(
      _0xf3f336.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "",
    ).trim();
    return {
      sha: _0xe6ddd9,
      message: _0x3ec2a6,
      date:
        Date.parse(_0xf3f336.match(/<updated>(.*?)<\/updated>/)?.[1] || "") ||
        0,
    };
  }
  async function _0x3c60dc(_0x1ccdc9) {
    return _0x1868e1(_0x1ccdc9);
  }
  async function _0x30e5a6(_0x3592f3) {
    const _0x4d86c5 = await _0x3c60dc(_0x3592f3);
    if (!_0x2b2f48) {
      _0x2b2f48 = _0x4d86c5.sha;
    }
    return {
      ..._0x4d86c5,
      running: _0x2b2f48,
      isNew: _0x4d86c5.sha !== _0x2b2f48,
    };
  }
  async function _0x455633() {
    const _0x119e09 = String(process.env.RENDER_DEPLOY_HOOK || "").trim();
    if (!_0x119e09) {
      return {
        ok: false,
        reason:
          "Add RENDER_DEPLOY_HOOK in Render → Environment (copy it from Render → Settings → Deploy Hook).",
      };
    }
    const _0x30b9e3 = await fetch(_0x119e09, {
      method: "POST",
      signal: AbortSignal.timeout(30000),
    });
    if (!_0x30b9e3.ok) {
      return {
        ok: false,
        reason: `Render HTTP ${_0x30b9e3.status} (check RENDER_DEPLOY_HOOK)`,
      };
    }
    return {
      ok: true,
    };
  }
  function _0x43e3e7({
    repo: _0x43f6b5,
    isEnabled: _0x6c9a9,
    notify: _0x4b70d8,
  }) {
    if (_0xcc1c75) {
      return;
    }
    const _0x352b0b = async () => {
      if (!_0x6c9a9()) {
        return;
      }
      try {
        const _0x265d7e = await _0x30e5a6(_0x43f6b5);
        const _0x53ca6a = !_0x265d7e.isNew;
        const _0x3c4ce6 = `${_0x53ca6a ? "done" : "new"}:${_0x265d7e.sha}`;
        if (
          _0x3c4ce6 !== _0x15ecfa &&
          (await _0x4b70d8({
            ..._0x265d7e,
            deployed: _0x53ca6a,
            key: _0x3c4ce6,
          }))
        ) {
          _0x15ecfa = _0x3c4ce6;
        }
      } catch (_0x559375) {
        console.log("[UPDATE] Check fail:", _0x559375?.message || _0x559375);
      }
    };
    _0xcc1c75 = setInterval(_0x352b0b, _0x3f1aca);
    _0xcc1c75.unref?.();
    setTimeout(_0x352b0b, 30000).unref?.();
  }
  const _0x23b0b2 = {
    updateStatus: _0x30e5a6,
    redeploy: _0x455633,
    startUpdateWatcher: _0x43e3e7,
  };
  return _0x23b0b2;
})();
console.log(`[FFMPEG] binary: ${FFMPEG_BIN}`);
const DATA_DIR = _0x5347b6.resolve(
  String(
    process.env.RAHUL_DATA_DIR || _0x5347b6.join(process.cwd(), "data"),
  ).trim(),
);
const CONFIG = {
  DATA_DIR: DATA_DIR,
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
  PAIR_API_URL: String(
    process.env.PAIR_API_URL || "https://rahul-ai-pair.onrender.com/pair",
  ).replace(/\/+$/, ""),
  SETTINGS_FILE: _0x5347b6.join(DATA_DIR, "rahul-ai-settings.json"),
  STARTUP_LOCK_FILE: _0x5347b6.join(
    _0x34966f.tmpdir(),
    "rahul-ai-startup-once.lock",
  ),
  STARTUP_TTL_MS: Number(process.env.STARTUP_TTL_MS || 600000),
  AUTH_DIR: _0x5347b6.join(DATA_DIR, "rahul-ai-auth"),
  EXTRA_SESSIONS_DIR: _0x5347b6.join(DATA_DIR, "rahul-ai-sessions"),
};
try {
  _0x1f08dd.mkdirSync(CONFIG.DATA_DIR, {
    recursive: true,
  });
} catch (_0x26c47c) {
  console.log(
    "[STORAGE] Data directory unavailable:",
    _0x26c47c?.message || _0x26c47c,
  );
}
function migrateLegacyDirectory(_0x3af384, _0x5b73c7) {
  try {
    if (
      _0x3af384 !== _0x5b73c7 &&
      _0x1f08dd.existsSync(_0x3af384) &&
      !_0x1f08dd.existsSync(_0x5b73c7)
    ) {
      _0x1f08dd.mkdirSync(_0x5347b6.dirname(_0x5b73c7), {
        recursive: true,
      });
      _0x1f08dd.cpSync(_0x3af384, _0x5b73c7, {
        recursive: true,
      });
    }
  } catch (_0x5b6c2f) {
    console.log(
      "[STORAGE] Legacy directory migration skipped:",
      _0x5b6c2f?.message || _0x5b6c2f,
    );
  }
}
migrateLegacyDirectory(
  _0x5347b6.join(_0x34966f.tmpdir(), "rahul-ai-auth"),
  CONFIG.AUTH_DIR,
);
migrateLegacyDirectory(
  _0x5347b6.join(_0x34966f.tmpdir(), "rahul-ai-sessions"),
  CONFIG.EXTRA_SESSIONS_DIR,
);
const _0xb5819f = {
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
  tableImage: "",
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
const DEFAULT_SETTINGS = _0xb5819f;
const MENU_STYLES = [
  "default",
  "big",
  "small",
  "image",
  "text",
  "compact",
  "card",
];
const AUTO_REACT_EMOJIS = [
  "😂",
  "😀",
  "😅",
  "😃",
  "🌹",
  "🌷",
  "💮",
  "🌸",
  "❤️",
  "💯",
  "💥",
];
const THEME_ADJECTIVES = [
  "Cyber",
  "Neon",
  "Royal",
  "Obsidian",
  "Crimson",
  "Emerald",
  "Solar",
  "Lunar",
  "Velvet",
  "Phantom",
  "Aurora",
  "Titan",
  "Frost",
  "Ember",
  "Quantum",
  "Shadow",
  "Golden",
  "Cobalt",
  "Sakura",
  "Matrix",
];
const THEME_ARCHETYPES = [
  "Frame",
  "Pulse",
  "Vault",
  "Grid",
  "Monolith",
  "Wave",
  "Prism",
  "Core",
  "Drift",
  "Crown",
  "Forge",
  "Nexus",
  "Echo",
  "Orbit",
  "Spark",
  "Bastion",
  "Mirage",
  "Nova",
  "Cipher",
  "Zenith",
  "Horizon",
  "Vortex",
  "Relic",
  "Flux",
  "Beacon",
  "Harbor",
  "PrismX",
  "Strata",
  "Aegis",
  "Solstice",
  "Helios",
  "Valkyrie",
  "Kuro",
  "Shiro",
  "Astra",
  "Rift",
  "Glacier",
  "Magma",
  "Cinder",
  "Lotus",
  "Mirai",
  "Onyx",
  "Quartz",
  "Amber",
  "Jade",
  "Indigo",
  "Coral",
  "Ivory",
  "Slate",
  "Chrome",
];
const THEME_ICONS = [
  "⚡",
  "🔥",
  "💎",
  "🌌",
  "🐉",
  "👑",
  "🛰️",
  "🎭",
  "🪩",
  "🧿",
  "⚔️",
  "🌸",
  "🧊",
  "🌋",
  "✨",
];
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
const THEMES = Array.from(
  {
    length: 100,
  },
  (_0x6187bd, _0x4e566c) => {
    const _0xf220b8 = _0x4e566c + 1;
    const _0x433f07 = THEME_ADJECTIVES[_0x4e566c % THEME_ADJECTIVES.length];
    const _0x2d255e =
      THEME_ARCHETYPES[
        Math.floor(_0x4e566c / THEME_ADJECTIVES.length) %
          THEME_ARCHETYPES.length
      ];
    const _0x50d999 = THEME_ICONS[_0x4e566c % THEME_ICONS.length];
    const [_0x1fe510, _0x1d161a, _0x2d95c4] =
      THEME_FRAMES[_0x4e566c % THEME_FRAMES.length];
    const _0x4e86c8 = THEME_BULLETS[(_0x4e566c * 3) % THEME_BULLETS.length];
    const _0x1e0a17 = ["classic", "minimal", "grid", "inline", "banner"][
      _0x4e566c % 5
    ];
    return {
      id: _0xf220b8,
      name: `${_0x433f07} ${_0x2d255e}`,
      icon: _0x50d999,
      top: _0x1fe510,
      pipe: _0x1d161a,
      bottom: _0x2d95c4,
      bullet: _0x4e86c8,
      layout: _0x1e0a17,
    };
  },
);
function getActiveTheme() {
  const _0x19d440 = Number(settings.themeId) || 1;
  return THEMES.find((_0x4c2c69) => _0x4c2c69.id === _0x19d440) || THEMES[0];
}
function normalizeAlwaysOnline(_0x3497a3) {
  if (typeof _0x3497a3 === "boolean") {
    return _0x3497a3;
  }
  if (typeof _0x3497a3 === "number") {
    return _0x3497a3 !== 0;
  }
  return /^(?:1|true|on|yes|enabled)$/i.test(String(_0x3497a3 ?? "").trim());
}
function normalizePrefix(_0x546351) {
  for (const _0x156fc5 of [_0x546351, DEFAULT_SETTINGS.prefix, "."]) {
    const _0x10f0e8 = String(_0x156fc5 ?? "").trim();
    if (/^[^\p{L}\p{N}\s]{1,5}$/u.test(_0x10f0e8)) {
      return _0x10f0e8;
    }
  }
  return ".";
}
function loadSettings() {
  try {
    const _0x4713bf = _0x5347b6.join(
      _0x34966f.tmpdir(),
      "rahul-ai-settings.json",
    );
    if (
      !_0x1f08dd.existsSync(CONFIG.SETTINGS_FILE) &&
      _0x4713bf !== CONFIG.SETTINGS_FILE &&
      _0x1f08dd.existsSync(_0x4713bf)
    ) {
      _0x1f08dd.mkdirSync(_0x5347b6.dirname(CONFIG.SETTINGS_FILE), {
        recursive: true,
      });
      _0x1f08dd.copyFileSync(_0x4713bf, CONFIG.SETTINGS_FILE);
    }
    if (_0x1f08dd.existsSync(CONFIG.SETTINGS_FILE)) {
      const _0x3afdde = JSON.parse(
        _0x1f08dd.readFileSync(CONFIG.SETTINGS_FILE, "utf8"),
      );
      const _0x3903f3 = {
        ...DEFAULT_SETTINGS,
        ..._0x3afdde,
      };
      return _0x3903f3;
    }
  } catch {}
  const _0x5107b9 = {
    ...DEFAULT_SETTINGS,
  };
  return _0x5107b9;
}
function saveSettings(_0x4015b6) {
  try {
    _0x1f08dd.mkdirSync(_0x5347b6.dirname(CONFIG.SETTINGS_FILE), {
      recursive: true,
    });
    _0x1f08dd.writeFileSync(
      CONFIG.SETTINGS_FILE,
      JSON.stringify(_0x4015b6, null, 2),
    );
  } catch (_0x19e8c4) {
    console.log("[SETTINGS] Save failed:", _0x19e8c4?.message || _0x19e8c4);
  }
}
function storageStatus() {
  return "✅ Settings saved locally (a redeploy on Render resets them).";
}
async function leaveOldSettingsGroup(_0x6418dc) {
  try {
    const _0x1c7f06 = Object.values(
      await _0x6418dc.groupFetchAllParticipating(),
    );
    for (const _0x144420 of _0x1c7f06) {
      if (
        _0x144420.subject === "RAHUL AI SETTINGS" &&
        _0x144420.participants?.length === 1 &&
        String(_0x144420.desc || "").startsWith("RAHULCFG:")
      ) {
        await _0x6418dc.groupLeave(_0x144420.id);
      }
    }
  } catch (_0x39dac3) {
    console.log("[CLEANUP]", _0x39dac3?.message || _0x39dac3);
  }
}
const _0x12beac = {
  ...DEFAULT_SETTINGS,
};
const BASE_SETTINGS = _0x12beac;
for (const [env, key] of [
  ["BOT_NAME", "botName"],
  ["OWNER_NAME", "ownerName"],
  ["OWNER_NUMBER", "ownerNumber"],
  ["BOT_IMAGE", "menuImage"],
  ["BOT_IMAGE", "aliveImage"],
  ["PREFIX", "prefix"],
]) {
  const value = String(process.env[env] || "").trim();
  if (value) {
    DEFAULT_SETTINGS[key] = value;
  }
}
if (process.env.BOT_IMAGE) {
  DEFAULT_SETTINGS.menuImageMode = "default";
}
if (process.env.PREFIX) {
  DEFAULT_SETTINGS.noprefix = false;
}
try {
  if (process.env.BOT_SETTINGS) {
    Object.assign(DEFAULT_SETTINGS, JSON.parse(process.env.BOT_SETTINGS));
  }
} catch (_0x101492) {
  console.log(
    "[SETTINGS] BOT_SETTINGS is invalid:",
    _0x101492?.message || _0x101492,
  );
}
let settings = loadSettings();
settings.alwaysonline = normalizeAlwaysOnline(settings.alwaysonline);
settings.prefix = normalizePrefix(settings.prefix);
const OLD_IMAGE_IDS = ["9bbEXsGeGi", "JrOBWN6WS4", "temp-1797953937430-n9m5f7"];
for (const key of ["menuImage", "aliveImage"]) {
  if (
    OLD_IMAGE_IDS.some((_0x156bd8) =>
      String(settings[key] || "").includes(_0x156bd8),
    )
  ) {
    settings[key] = DEFAULT_SETTINGS[key];
  }
}
function syncConfigFromSettings() {
  settings.prefix = normalizePrefix(settings.prefix);
  CONFIG.PREFIX = settings.prefix;
  if (settings.botName) {
    CONFIG.BOT_NAME = String(settings.botName);
  }
  if (settings.ownerName) {
    CONFIG.OWNER_NAME = String(settings.ownerName);
  }
  if (typeof settings.ownerNumber === "string") {
    CONFIG.OWNER_NUMBER = settings.ownerNumber.trim();
  }
  if (settings.menuImage) {
    CONFIG.MENU_IMAGE = String(settings.menuImage);
  }
  if (settings.aliveImage) {
    CONFIG.ALIVE_IMAGE = String(settings.aliveImage);
  }
  CONFIG.STARTUP_IMAGE = CONFIG.MENU_HEADER_IMAGE = CONFIG.MENU_IMAGE;
  settings.menuStyle = "default";
  settings.themeId = 1;
}
syncConfigFromSettings();
const startTime = Date.now();
const logger = _0x59e285({
  level: "silent",
});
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
function syncAlwaysOnlinePresence(_0x3fead3) {
  if (!_0x3fead3 || typeof _0x3fead3.sendPresenceUpdate !== "function") {
    return Promise.resolve();
  }
  const _0x236dce = presenceUpdateQueues.get(_0x3fead3) || Promise.resolve();
  const _0x42dd34 = _0x236dce
    .catch(() => {})
    .then(() => {
      const _0x54eb72 =
        settings.alwaysonline === true ? "available" : "unavailable";
      return _0x3fead3.sendPresenceUpdate(_0x54eb72);
    })
    .catch(() => {});
  presenceUpdateQueues.set(_0x3fead3, _0x42dd34);
  return _0x42dd34;
}
async function syncAllAlwaysOnlinePresence() {
  const _0x53db43 = new Set(
    [
      activeSock,
      ...Array.from(extraSockets.values(), (_0x3f0e95) => _0x3f0e95.sock),
    ].filter(Boolean),
  );
  await Promise.all(Array.from(_0x53db43, syncAlwaysOnlinePresence));
}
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
  ["autobgm", "🎼 AutoBGM"],
  ["autovoice", "🎤 AutoVoice"],
];
function menuButtons(_0xab53d9 = 1) {
  const _0xdaea07 = CONFIG.PREFIX;
  const _0x3a3330 = (_0x36ee93, _0x43fa1f) => ({
    id: `${_0xdaea07}${_0x36ee93}`,
    text: `${_0x43fa1f} ${dp()}${_0x36ee93}`,
  });
  const _0x31c2f1 = {
    id: `${_0xdaea07}menu`,
    text: "🏠 Main Menu",
  };
  const _0x21257a = {
    1: [
      {
        id: `${_0xdaea07}menu2`,
        text: "🎵 Media Commands",
      },
      {
        id: `${_0xdaea07}settings`,
        text: "⚙️ Settings",
      },
      {
        id: `${_0xdaea07}allcmd`,
        text: "📜 All Commands List",
      },
    ],
    2: [
      _0x3a3330("play", "🎶"),
      _0x3a3330("ytplay", "▶️"),
      _0x3a3330("song", "🎧"),
      _0x3a3330("music", "🎼"),
      _0x3a3330("video", "🎬"),
      _0x3a3330("yts2", "🔎"),
      _0x3a3330("ytmp3", "🎙️"),
      _0x3a3330("ytmp4", "🎞️"),
      _0x3a3330("fb", "📘"),
      _0x3a3330("mp3", "🎚️"),
      _0x3a3330("image", "🖼️"),
      _0x3a3330("logo", "✨"),
      _0x3a3330("tourl", "☁️"),
      _0x3a3330("pair", "🔐"),
      _0x3a3330("status", "📸"),
      _0x31c2f1,
    ],
  };
  return _0x21257a[_0xab53d9];
}
async function sendPollButtons(
  _0x4abc67,
  _0x2e0e4e,
  _0x1566a2,
  _0x306c2d = "",
) {
  const _0x3dd72f = _0x1566a2.slice(0, 12);
  if (_0x3dd72f.length < 2) {
    _0x3dd72f.push({
      id: `${CONFIG.PREFIX}settings`,
      text: "⚙️ Settings",
    });
  }
  const _0x51396e = await _0x4abc67.sendMessage(_0x2e0e4e, {
    poll: {
      name: _0x306c2d || `⚡ ${CONFIG.BOT_NAME} ┃ Tap one option 👇`,
      values: _0x3dd72f.map((_0x13f6af) => _0x13f6af.text),
      selectableCount: 1,
    },
  });
  const _0x1e8da7 = _0x51396e?.message?.messageContextInfo?.messageSecret;
  if (_0x51396e?.key?.id && _0x1e8da7) {
    const _0x3edb4b = {
      secret: _0x1e8da7,
      options: _0x3dd72f,
    };
    pollButtons.set(_0x51396e.key.id, _0x3edb4b);
    if (pollButtons.size > 200) {
      pollButtons.delete(pollButtons.keys().next().value);
    }
  }
  return _0x51396e;
}
function readPollTap(_0xe9702b, _0x4b7e12) {
  const _0x4ffd00 = _0x4b7e12.message?.pollUpdateMessage;
  const _0x363277 = _0x4ffd00?.pollCreationMessageKey?.id;
  const _0x2b472b = pollButtons.get(_0x363277);
  if (!_0x2b472b) {
    return "";
  }
  const _0x482ffb = (_0x8a3cdc) => [
    ...new Set(
      _0x8a3cdc
        .filter(Boolean)
        .map((_0xf7cf17) => jidNormalizedUser(_0xf7cf17)),
    ),
  ];
  const _0x1d9496 = [_0xe9702b.user?.id, _0xe9702b.user?.lid];
  const _0x2fa47a = _0x482ffb(_0x1d9496);
  const _0x3bd2b7 = _0x482ffb(
    _0x4b7e12.key.fromMe
      ? _0x1d9496
      : [
          _0x4b7e12.key.participant,
          _0x4b7e12.key.participantAlt,
          _0x4b7e12.key.remoteJid,
          _0x4b7e12.key.remoteJidAlt,
        ],
  );
  for (const _0x26e019 of _0x2fa47a) {
    for (const _0x3577e8 of _0x3bd2b7) {
      try {
        const _0x30d48a = {
          pollCreatorJid: _0x26e019,
          pollMsgId: _0x363277,
          pollEncKey: _0x2b472b.secret,
          voterJid: _0x3577e8,
        };
        const _0x2462ad = decryptPollVote(_0x4ffd00.vote, _0x30d48a);
        const _0x1e9d9e = _0x2462ad.selectedOptions?.[0];
        if (!_0x1e9d9e) {
          return "";
        }
        const _0x468c83 = Buffer.from(_0x1e9d9e).toString("hex");
        const _0x2442b6 = _0x2b472b.options.find(
          (_0x199ffe) =>
            _0x1af6c2
              .createHash("sha256")
              .update(_0x199ffe.text)
              .digest("hex") === _0x468c83,
        );
        return _0x2442b6?.id || "";
      } catch {}
    }
  }
  return "";
}
function menuSections() {
  const _0x3598c9 = CONFIG.PREFIX;
  const _0x193804 = (_0x1a5a48, _0x60de01) => ({
    id: `${_0x3598c9}${_0x1a5a48}`,
    title: `${dp()}${_0x1a5a48}`,
    description: _0x60de01,
  });
  return [
    {
      title: "MENUS",
      rows: [
        _0x193804("menu", "Main menu"),
        _0x193804("menu2", "Swipe card menu"),
        _0x193804("menu3", "Tap to run menu"),
        _0x193804("allcmd", "All commands list"),
        _0x193804("status", "Status reply info"),
        _0x193804("alive", "Bot alive status"),
        _0x193804("repo", "GitHub repo"),
        _0x193804("listcmd", "Command list"),
      ],
    },
    {
      title: "SETTINGS",
      rows: [
        _0x193804("setup", "Owner, bot name, image"),
        _0x193804("settings", "Settings panel (ON/OFF toggles)"),
        _0x193804("setprefix", "Change prefix"),
        _0x193804("setimg", "Change menu image"),
        _0x193804("setaliveimg", "Change alive image"),
        _0x193804("setping", "Change ping style"),
        _0x193804("botname", "Change bot name"),
        _0x193804("ownername", "Change owner name"),
        _0x193804("setownernumber", "Set owner number"),
        _0x193804("mode public", "For everyone"),
        _0x193804("mode private", "Owner only"),
        _0x193804("btnmode on", "Buttons on"),
        _0x193804("btnmode off", "Buttons off, number menu"),
      ],
    },
    {
      title: "MEDIA & NEW TOOLS",
      rows: [
        _0x193804("play", "Play song"),
        _0x193804("ytplay", "YT play"),
        _0x193804("song", "Song search"),
        _0x193804("music", "Music API"),
        _0x193804("video", "Video API"),
        _0x193804("yts2", "YouTube search API"),
        _0x193804("ytmp3", "YouTube to MP3"),
        _0x193804("ytmp4", "YouTube to MP4"),
        _0x193804("ymp4", "YT MP4 alias"),
        _0x193804("fb", "Facebook DL"),
        _0x193804("mp3", "Video to MP3"),
        _0x193804("image", "AI image"),
        _0x193804("logo", "AI logo maker"),
        _0x193804("tourl", "Upload media to URL"),
        _0x193804("tts", "Text to speech"),
        _0x193804("calc", "Calculator"),
        _0x193804("qr", "QR generator"),
        _0x193804("short", "URL shortener"),
        _0x193804("quote", "Random quote"),
        _0x193804("dice", "Roll dice"),
        _0x193804("coin", "Flip coin"),
        _0x193804("fact", "Random fact"),
        _0x193804("joke", "Random joke"),
        _0x193804("time", "Current time"),
        _0x193804("base64", "Encode/decode base64"),
        _0x193804("hash", "SHA256 hash"),
        _0x193804("uuid", "Generate UUID"),
        _0x193804("reverse", "Reverse text"),
        _0x193804("translate", "Translate text"),
        _0x193804("password", "Random password"),
        _0x193804("bmi", "BMI calculator"),
        _0x193804("age", "Age calculator"),
        _0x193804("emojimix", "Emoji combo"),
        _0x193804("sticker", "Image to sticker"),
        _0x193804("toimg", "Sticker to image"),
        _0x193804("weather", "City weather"),
        _0x193804("wiki", "Wikipedia"),
        _0x193804("define", "Word meaning"),
        _0x193804("remind", "Reminder"),
        _0x193804("poll", "Create poll"),
        _0x193804("groupinfo", "Group details"),
        _0x193804("afk", "Away reply"),
        _0x193804("autoread on", "Auto read"),
        _0x193804("autobgm on", "Music with commands"),
        _0x193804("autovoice on", "Voice reply to greetings"),
        _0x193804("stats", "Bot stats"),
        _0x193804("pair", "Pairing code"),
        _0x193804("creact", "Channel react"),
        _0x193804("update", "GitHub update"),
        _0x193804("update now", "Update install"),
        _0x193804("clear", "Delete all chats"),
        _0x193804("delete p", "Deleted messages to me"),
        _0x193804("delete g", "Deleted messages in same chat"),
        _0x193804("delete off", "Antidelete off"),
        _0x193804("autoping on", "Ping style changes every time"),
        _0x193804("autoping off", "Fixed ping style"),
        _0x193804("restart", "Restart bot"),
      ],
    },
    {
      title: "SYSTEM & CONNECT",
      rows: [
        _0x193804("ping", "Speed"),
        _0x193804("ping2", "RAM / uptime"),
        _0x193804("ping3", "Neon diagnostics"),
        _0x193804("uptime", "Live uptime"),
        _0x193804("sysinfo", "System info"),
        _0x193804("owner", "Owner info"),
        _0x193804("jid", "Chat JID"),
        _0x193804("broadcast", "Owner broadcast"),
      ],
    },
  ];
}
const buttonJs = {
  buildSettingsButtons(_0x47a407 = settings) {
    return [
      ...TOGGLES.slice(0, 6).map(([_0xb4c49, _0x12ef9f]) => ({
        id: `toggle_${_0xb4c49}`,
        text: `${_0x12ef9f}: ${_0x47a407[_0xb4c49] ? "ON ✅" : "OFF ❌"}`,
      })),
      {
        id: `${CONFIG.PREFIX}mode ${_0x47a407.mode === "public" ? "private" : "public"}`,
        text: `Mode: ${_0x47a407.mode.toUpperCase()}`,
      },
      {
        id: `${CONFIG.PREFIX}menu`,
        text: "🏠 Menu",
      },
      {
        id: `${CONFIG.PREFIX}allcmd`,
        text: "📜 AllCmd",
      },
      {
        id: `${CONFIG.PREFIX}btnmode off`,
        text: "🔢 Number Menu",
      },
    ];
  },
  async send(
    _0x354838,
    _0x16abbf,
    _0x3854b3,
    {
      text = "",
      imageUrl = "",
      footer = "",
      buttons = [],
      list = false,
      title = "",
      page = 1,
    },
  ) {
    const _0x355dc5 = title || text;
    if (
      settings.buttons &&
      (list || buttons.length) &&
      _0x355dc5.length <= 255
    ) {
      try {
        return await sendPollButtons(
          _0x354838,
          _0x16abbf,
          list ? menuButtons(page) : buttons,
          _0x355dc5,
        );
      } catch (_0x2782f0) {
        console.log(
          "[BUTTONS] Poll send failed:",
          _0x2782f0?.message || _0x2782f0,
        );
      }
    }
    const _0x20f5a = footer || `★ ${CONFIG.BOT_NAME} ★ ${CONFIG.OWNER_NAME} ★`;
    const _0x48c5e9 = list
      ? menuSections().flatMap((_0xc11bf6) =>
          _0xc11bf6.rows.map((_0x1c3990) => ({
            id: _0x1c3990.id,
            text: _0x1c3990.title,
          })),
        )
      : buttons;
    const _0xde7cea = text
      ? `${text}

_${_0x20f5a}_`
      : `_${_0x20f5a}_`;
    const _0x2939a1 = _0x3854b3
      ? {
          quoted: _0x3854b3,
        }
      : undefined;
    let _0x2e653c;
    if (imageUrl && settings.menuStyle !== "text") {
      try {
        const _0x4b244d = {
          url: imageUrl,
        };
        const _0x817835 = {
          image: _0x4b244d,
          caption: _0xde7cea,
        };
        _0x2e653c = await _0x354838.sendMessage(
          _0x16abbf,
          _0x817835,
          _0x2939a1,
        );
      } catch (_0x378866) {
        console.log(
          "[MEDIA] Image send failed, sending text:",
          _0x378866?.message || _0x378866,
        );
      }
    }
    const _0x1a6a85 = {
      text: _0xde7cea,
    };
    if (!_0x2e653c) {
      _0x2e653c = await _0x354838.sendMessage(_0x16abbf, _0x1a6a85, _0x2939a1);
    }
    if (_0x2e653c?.key?.id && _0x48c5e9.length) {
      numberMenus.set(
        _0x2e653c.key.id,
        _0x48c5e9.map((_0x336a4d) => _0x336a4d.id),
      );
      if (numberMenus.size > 200) {
        numberMenus.delete(numberMenus.keys().next().value);
      }
    }
    return _0x2e653c;
  },
};
function getStartupKey(_0x190fe8) {
  const _0x1e4cb4 = String(_0x190fe8 || "")
    .split(":")[0]
    .split("@")[0];
  const _0x2ffaa2 = CONFIG.SESSION_ID
    ? _0x1af6c2
        .createHash("sha256")
        .update(CONFIG.SESSION_ID)
        .digest("hex")
        .slice(0, 12)
    : "nosid";
  return `${_0x1e4cb4}:${_0x2ffaa2}`;
}
function claimStartupMessageSlot(_0x28337a) {
  if (!_0x28337a || startupSentGlobal) {
    return false;
  }
  const _0xae9f48 = getStartupKey(_0x28337a);
  startupSentGlobal = true;
  try {
    ensureDir(_0x5347b6.dirname(CONFIG.STARTUP_LOCK_FILE));
    const _0x436c2c = _0x1f08dd.existsSync(CONFIG.STARTUP_LOCK_FILE)
      ? JSON.parse(_0x1f08dd.readFileSync(CONFIG.STARTUP_LOCK_FILE, "utf8"))
      : {};
    const _0x3fecc5 = Number(_0x436c2c?.[_0xae9f48] || 0);
    if (_0x3fecc5 && Date.now() - _0x3fecc5 < CONFIG.STARTUP_TTL_MS) {
      return false;
    }
    _0x436c2c[_0xae9f48] = Date.now();
    _0x1f08dd.writeFileSync(
      CONFIG.STARTUP_LOCK_FILE,
      JSON.stringify(_0x436c2c),
    );
    return true;
  } catch {
    return true;
  }
}
const LED_PALETTE = [
  "[38;5;196m",
  "[38;5;208m",
  "[38;5;226m",
  "[38;5;46m",
  "[38;5;51m",
  "[38;5;21m",
  "[38;5;129m",
  "[38;5;201m",
];
const RESET = "[0m";
const BOLD = "[1m";
function printLedBanner(_0x37ec5c = 0, _0x39a1b0 = null) {
  const _0x278f5 = LED_PALETTE[_0x37ec5c % LED_PALETTE.length];
  const _0xa94d11 = LED_PALETTE[(_0x37ec5c + 2) % LED_PALETTE.length];
  const _0x4aa040 = LED_PALETTE[(_0x37ec5c + 4) % LED_PALETTE.length];
  const _0x4664a9 = "═".repeat(52);
  const _0x3d7b49 = (_0x39a1b0 || (isConnected ? "ONLINE" : "BOOTING")).padEnd(
    10,
  );
  const _0x4cc94e = [
    `${_0x278f5}${BOLD}╔${_0x4664a9}╗${RESET}`,
    `${_0xa94d11}${BOLD}║  ${_0x4aa040}██████╗  █████╗ ██╗  ██╗██╗   ██╗██╗      █████╗ ██╗${_0xa94d11}  ║${RESET}`,
    `${_0xa94d11}${BOLD}║  ${_0x4aa040}██╔══██╗██╔══██╗██║  ██║██║   ██║██║     ██╔══██╗██║${_0xa94d11}  ║${RESET}`,
    `${_0x4aa040}${BOLD}║  ${_0x278f5}██████╔╝███████║███████║██║   ██║██║     ███████║██║${_0x4aa040}  ║${RESET}`,
    `${_0x4aa040}${BOLD}║  ${_0x278f5}██╔══██╗██╔══██║██╔══██║██║   ██║██║     ██╔══██║██║${_0x4aa040}  ║${RESET}`,
    `${_0x278f5}${BOLD}║  ${_0xa94d11}██║  ██║██║  ██║██║  ██║╚██████╔╝███████╗██║  ██║██║${_0x278f5}  ║${RESET}`,
    `${_0x278f5}${BOLD}║  ${_0xa94d11}╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝${_0x278f5}  ║${RESET}`,
    `${_0xa94d11}${BOLD}║   OWNER: ${CONFIG.OWNER_NAME.padEnd(16)} STATUS: ${_0x3d7b49}   ║${RESET}`,
    `${_0x4aa040}${BOLD}╚${_0x4664a9}╝${RESET}`,
  ];
  console.log("\n" + _0x4cc94e.join("\n") + "\n");
}
function startHealthServer() {
  const _0x5f59cd = _0x5b7b28.createServer((_0x4df494, _0x1bd520) => {
    const _0x4f40ee = (_0x4df494.url || "/").split("?")[0];
    if (
      _0x4f40ee === "/" ||
      _0x4f40ee === "/health" ||
      _0x4f40ee === "/healthz"
    ) {
      _0x1bd520.writeHead(200, {
        "Content-Type": "application/json",
      });
      _0x1bd520.end(
        JSON.stringify({
          status: "ok",
          healthy: true,
          bot: CONFIG.BOT_NAME,
          owner: CONFIG.OWNER_NAME,
          noprefix: settings.noprefix,
          connected: isConnected,
          extraSessions: extraSockets.size,
          reconnectAttempts: reconnectAttempts,
          uptimeSec: Math.floor((Date.now() - startTime) / 1000),
        }),
      );
      return;
    }
    _0x1bd520.writeHead(200, {
      "Content-Type": "text/plain",
    });
    _0x1bd520.end("OK");
  });
  _0x5f59cd.on("error", (_0x38e17b) =>
    console.log("[HEALTH] Server error:", _0x38e17b?.message || _0x38e17b),
  );
  _0x5f59cd.listen(CONFIG.PORT, "0.0.0.0", () =>
    console.log(`[HEALTH] Listening on port ${CONFIG.PORT}`),
  );
}
function ensureDir(_0x37e44f) {
  _0x1f08dd.mkdirSync(_0x37e44f, {
    recursive: true,
  });
}
function normalizeJid(_0x1a71dd = "") {
  if (!_0x1a71dd) {
    return "";
  }
  if (_0x1a71dd.endsWith("@lid")) {
    return _0x1a71dd;
  }
  try {
    return jidNormalizedUser(_0x1a71dd);
  } catch {
    return _0x1a71dd;
  }
}
function unwrapMessageNode(_0x3b1554) {
  if (!_0x3b1554) {
    return null;
  }
  let _0x27756f = _0x3b1554;
  for (let _0x535a5f = 0; _0x535a5f < 5; _0x535a5f++) {
    const _0x1d5c96 =
      _0x27756f.ephemeralMessage?.message ||
      _0x27756f.viewOnceMessage?.message ||
      _0x27756f.viewOnceMessageV2?.message ||
      _0x27756f.viewOnceMessageV2Extension?.message ||
      _0x27756f.documentWithCaptionMessage?.message;
    if (!_0x1d5c96) {
      break;
    }
    _0x27756f = _0x1d5c96;
  }
  return _0x27756f;
}
function extractText(_0x112ee2) {
  const _0x50f23f = unwrapMessageNode(_0x112ee2?.message);
  if (!_0x50f23f) {
    return "";
  }
  let _0x54f41c = "";
  const _0x1c4706 =
    _0x50f23f.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (_0x1c4706) {
    try {
      _0x54f41c = JSON.parse(_0x1c4706)?.id || "";
    } catch {}
  }
  return (
    _0x54f41c ||
    _0x50f23f.buttonsResponseMessage?.selectedButtonId ||
    _0x50f23f.templateButtonReplyMessage?.selectedId ||
    _0x50f23f.conversation ||
    _0x50f23f.extendedTextMessage?.text ||
    _0x50f23f.imageMessage?.caption ||
    _0x50f23f.videoMessage?.caption ||
    ""
  ).trim();
}
function unwrapQuotedMessage(_0xd25a1e) {
  const _0x14966f = _0xd25a1e?.message?.extendedTextMessage?.contextInfo;
  return unwrapMessageNode(_0x14966f?.quotedMessage || null);
}
async function downloadQuotedOrCurrentBuffer(_0x6597b5) {
  const _0x5dece8 = unwrapQuotedMessage(_0x6597b5);
  const _0x26eb19 = _0x5dece8 || unwrapMessageNode(_0x6597b5?.message);
  if (!_0x26eb19) {
    return null;
  }
  const _0x2bdbc7 = [
    ["imageMessage", "image"],
    ["videoMessage", "video"],
    ["audioMessage", "audio"],
    ["documentMessage", "document"],
    ["stickerMessage", "sticker"],
  ];
  for (const [_0x1c053f, _0x4c8975] of _0x2bdbc7) {
    const _0x5ede77 = _0x26eb19[_0x1c053f];
    if (_0x5ede77) {
      const _0x51a6ce = await downloadContentFromMessage(_0x5ede77, _0x4c8975);
      const _0x26c4ad = [];
      for await (const _0x3576b9 of _0x51a6ce) {
        _0x26c4ad.push(_0x3576b9);
      }
      return {
        buffer: Buffer.concat(_0x26c4ad),
        mimetype: _0x5ede77.mimetype || "application/octet-stream",
        mediaType: _0x4c8975,
        caption: _0x5ede77.caption || "",
      };
    }
  }
  return null;
}
function isViewOnceMsg(_0x4a0898) {
  const _0x4ebc96 = _0x4a0898?.message;
  if (!_0x4ebc96) {
    return false;
  }
  if (
    _0x4ebc96.viewOnceMessage ||
    _0x4ebc96.viewOnceMessageV2 ||
    _0x4ebc96.viewOnceMessageV2Extension
  ) {
    return true;
  }
  const _0x425a9f = _0x4ebc96.ephemeralMessage?.message;
  return Boolean(
    _0x425a9f?.viewOnceMessage ||
    _0x425a9f?.viewOnceMessageV2 ||
    _0x425a9f?.viewOnceMessageV2Extension,
  );
}
function formatUptime(_0x20b464) {
  const _0x29f2cd = Math.floor(_0x20b464 / 1000);
  const _0x408edf = Math.floor(_0x29f2cd / 3600);
  const _0x23e0e9 = Math.floor((_0x29f2cd % 3600) / 60);
  const _0x2e00cc = _0x29f2cd % 60;
  return `${_0x408edf}h ${_0x23e0e9}m ${_0x2e00cc}s`;
}
let ytdlpJob = null;
function getYtdlp() {
  if (!ytdlpJob) {
    ytdlpJob = (async () => {
      if (await spawnCmd("yt-dlp", ["--version"], 15000)) {
        return "yt-dlp";
      }
      const _0xd77a8d = _0x5347b6.join(_0x34966f.tmpdir(), "rahul-yt-dlp");
      if (await spawnCmd(_0xd77a8d, ["--version"], 30000)) {
        return _0xd77a8d;
      }
      const _0x437aca =
        process.platform === "win32"
          ? "yt-dlp.exe"
          : process.arch === "arm64"
            ? "yt-dlp_linux_aarch64"
            : "yt-dlp_linux";
      const _0x27c224 = await fetch(
        `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${_0x437aca}`,
        {
          signal: AbortSignal.timeout(120000),
        },
      );
      if (!_0x27c224.ok) {
        throw new Error(`yt-dlp download HTTP ${_0x27c224.status}`);
      }
      _0x1f08dd.writeFileSync(
        `${_0xd77a8d}.part`,
        Buffer.from(await _0x27c224.arrayBuffer()),
        {
          mode: 493,
        },
      );
      _0x1f08dd.renameSync(`${_0xd77a8d}.part`, _0xd77a8d);
      console.log("[YTDLP] Ready");
      return _0xd77a8d;
    })().catch((_0x26f1d1) => {
      console.log("[YTDLP]", _0x26f1d1?.message || _0x26f1d1);
      ytdlpJob = null;
      return null;
    });
  }
  return ytdlpJob;
}
let ffmpegJob = null;
function ensureFfmpeg() {
  if (!ffmpegJob) {
    ffmpegJob = (async () => {
      if (await spawnCmd(FFMPEG_BIN, ["-version"], 15000)) {
        return true;
      }
      const _0xc22130 = _0x5347b6.join(_0x34966f.tmpdir(), "rahul-ffmpeg");
      if (!(await spawnCmd(_0xc22130, ["-version"], 30000))) {
        const _0x42b927 = process.arch === "arm64" ? "arm64" : "x64";
        const _0xf44b3f = await fetch(
          `https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-${_0x42b927}`,
          {
            signal: AbortSignal.timeout(180000),
          },
        );
        if (!_0xf44b3f.ok) {
          throw new Error(`ffmpeg download HTTP ${_0xf44b3f.status}`);
        }
        _0x1f08dd.writeFileSync(
          `${_0xc22130}.part`,
          Buffer.from(await _0xf44b3f.arrayBuffer()),
          {
            mode: 493,
          },
        );
        _0x1f08dd.renameSync(`${_0xc22130}.part`, _0xc22130);
      }
      FFMPEG_BIN = _0xc22130;
      console.log("[FFMPEG] Ready");
      return true;
    })().catch((_0x47d2d1) => {
      console.log("[FFMPEG]", _0x47d2d1?.message || _0x47d2d1);
      ffmpegJob = null;
      return false;
    });
  }
  return ffmpegJob;
}
async function runCmd(_0x3978e2, _0x4b56ef, _0x318ee4 = 45000) {
  if (_0x3978e2 !== "yt-dlp") {
    return spawnCmd(_0x3978e2, _0x4b56ef, _0x318ee4);
  }
  const _0x15a324 = await getYtdlp();
  if (!_0x15a324) {
    return null;
  }
  const _0x47598c = [
    "--js-runtimes",
    `node:${process.execPath}`,
    "--socket-timeout",
    "15",
  ];
  if (process.env.YTDLP_COOKIES) {
    const _0x31c470 = _0x5347b6.join(_0x34966f.tmpdir(), "rahul-cookies.txt");
    try {
      _0x1f08dd.writeFileSync(_0x31c470, process.env.YTDLP_COOKIES);
      _0x47598c.push("--cookies", _0x31c470);
    } catch {}
  }
  return spawnCmd(_0x15a324, [..._0x47598c, ..._0x4b56ef], _0x318ee4);
}
function spawnCmd(_0x6abc17, _0x2ae60a, _0x295058 = 45000) {
  return new Promise((_0x1f879e) => {
    const _0xc3c798 = spawn(_0x6abc17, _0x2ae60a);
    const _0x599267 = [];
    let _0x1041ea = false;
    const _0x2b7c5f = setTimeout(() => {
      if (!_0x1041ea) {
        _0x1041ea = true;
        try {
          _0xc3c798.kill("SIGKILL");
        } catch {}
        _0x1f879e(null);
      }
    }, _0x295058);
    _0xc3c798.stdout.on("data", (_0x56a359) => _0x599267.push(_0x56a359));
    _0xc3c798.stderr.on("data", (_0x27738e) => {
      const _0x212e58 = String(_0x27738e).trim();
      if (
        _0x212e58 &&
        (/^ERROR/m.test(_0x212e58) ||
          /instagram|login|cookie|extractor|http error|403|429/i.test(
            _0x212e58,
          ))
      ) {
        console.log("[CMD]", _0x212e58.slice(-900));
      }
    });
    _0xc3c798.on("error", (_0x93c49a) => {
      console.log(
        `[CMD] ${_0x6abc17} did not start:`,
        _0x93c49a?.message || _0x93c49a,
      );
      if (!_0x1041ea) {
        _0x1041ea = true;
        clearTimeout(_0x2b7c5f);
        _0x1f879e(null);
      }
    });
    _0xc3c798.on("close", (_0xd78b3f) => {
      if (_0x1041ea) {
        return;
      }
      _0x1041ea = true;
      clearTimeout(_0x2b7c5f);
      _0x1f879e(_0xd78b3f === 0 ? Buffer.concat(_0x599267) : null);
    });
  });
}
async function convertVideoToMp3(_0x287fe0) {
  await ensureFfmpeg();
  return new Promise((_0x42a269) => {
    const _0x510d23 = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-in-${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`,
    );
    const _0x37e2e4 = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`,
    );
    _0x1f08dd.writeFileSync(_0x510d23, _0x287fe0);
    const _0x811e51 = spawn(FFMPEG_BIN, [
      "-y",
      "-i",
      _0x510d23,
      "-vn",
      "-acodec",
      "libmp3lame",
      "-ab",
      "128k",
      _0x37e2e4,
    ]);
    _0x811e51.on("error", () => {
      try {
        _0x1f08dd.unlinkSync(_0x510d23);
      } catch {}
      _0x42a269(null);
    });
    _0x811e51.on("close", (_0x48b6f3) => {
      try {
        _0x1f08dd.unlinkSync(_0x510d23);
      } catch {}
      if (_0x48b6f3 === 0 && _0x1f08dd.existsSync(_0x37e2e4)) {
        const _0x150667 = _0x1f08dd.readFileSync(_0x37e2e4);
        try {
          _0x1f08dd.unlinkSync(_0x37e2e4);
        } catch {}
        _0x42a269(_0x150667);
      } else {
        try {
          _0x1f08dd.unlinkSync(_0x37e2e4);
        } catch {}
        _0x42a269(null);
      }
    });
  });
}
async function toWhatsAppMp4(_0x535b4f) {
  await ensureFfmpeg();
  return new Promise((_0x5ee8cf) => {
    if (!Buffer.isBuffer(_0x535b4f) || _0x535b4f.length < 4096) {
      return _0x5ee8cf(null);
    }
    const _0x340a9a = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-wa-${Date.now()}-${_0x1af6c2.randomBytes(4).toString("hex")}`,
    );
    const _0x468961 = `${_0x340a9a}.mp4`;
    const _0x11788e = () => {
      for (const _0x2bc98f of [_0x340a9a, _0x468961]) {
        try {
          _0x1f08dd.unlinkSync(_0x2bc98f);
        } catch {}
      }
    };
    try {
      _0x1f08dd.writeFileSync(_0x340a9a, _0x535b4f);
    } catch {
      return _0x5ee8cf(null);
    }
    const _0x4db856 = (_0x397e13, _0x44c24d) => {
      let _0x1b845d = "";
      let _0x5dcf49;
      try {
        _0x5dcf49 = spawn(FFMPEG_BIN, _0x397e13);
      } catch (_0x20519d) {
        return _0x44c24d(1, _0x1b845d, _0x20519d);
      }
      const _0x196fc8 = setTimeout(() => {
        try {
          _0x5dcf49.kill("SIGKILL");
        } catch {}
      }, 480000);
      let _0x5d378c = null;
      _0x5dcf49.stderr.on("data", (_0x559ba9) => {
        if (_0x1b845d.length < 20000) {
          _0x1b845d += _0x559ba9;
        }
      });
      _0x5dcf49.on("error", (_0x9dbefb) => {
        _0x5d378c = _0x9dbefb;
      });
      _0x5dcf49.on("close", (_0x24d50d) => {
        clearTimeout(_0x196fc8);
        _0x44c24d(_0x24d50d, _0x1b845d, _0x5d378c);
      });
    };
    _0x4db856(
      ["-hide_banner", "-i", _0x340a9a],
      (_0x1ec234, _0x258363, _0x1e88d1) => {
        if (_0x1e88d1?.code === "ENOENT") {
          _0x11788e();
          return _0x5ee8cf(_0x535b4f);
        }
        if (
          (_0x1e88d1 || !/Input #/.test(_0x258363)) &&
          _0x535b4f.subarray(4, 8).toString("ascii") === "ftyp" &&
          _0x535b4f.includes("avc1")
        ) {
          console.log(
            "[FFMPEG] could not check video:",
            _0x1e88d1?.message || _0x258363.slice(-300),
          );
          _0x11788e();
          return _0x5ee8cf(_0x535b4f);
        }
        const _0x1bf2b7 = _0x258363
          .split("\n")
          .find(
            (_0x90a3c1) =>
              /Stream #.*Video:/.test(_0x90a3c1) &&
              !/attached pic/.test(_0x90a3c1),
          );
        if (!_0x1bf2b7) {
          _0x11788e();
          return _0x5ee8cf(null);
        }
        const _0x2098b6 = _0x258363
          .split("\n")
          .find((_0x2aef07) => /Stream #.*Audio:/.test(_0x2aef07));
        const _0x11903d =
          /Video: h264/.test(_0x1bf2b7) && /yuv420p/.test(_0x1bf2b7);
        const _0x31b06b = !_0x2098b6 || /Audio: aac/.test(_0x2098b6);
        const _0x1f77c8 = [
          "-y",
          "-i",
          _0x340a9a,
          "-map",
          "0:V:0",
          "-map",
          "0:a:0?",
          ...(_0x11903d
            ? ["-c:v", "copy"]
            : [
                "-c:v",
                "libx264",
                "-preset",
                "ultrafast",
                "-threads",
                "1",
                "-crf",
                "28",
                "-pix_fmt",
                "yuv420p",
                "-vf",
                "scale=w=min(854\\,iw):h=min(854\\,ih):force_original_aspect_ratio=decrease:force_divisible_by=2",
              ]),
          ...(_0x31b06b ? ["-c:a", "copy"] : ["-c:a", "aac", "-b:a", "128k"]),
          "-movflags",
          "+faststart",
          _0x468961,
        ];
        _0x4db856(_0x1f77c8, (_0x4fff3b) => {
          let _0x430974 = null;
          if (_0x4fff3b === 0) {
            try {
              _0x430974 = _0x1f08dd.readFileSync(_0x468961);
            } catch {}
          }
          _0x11788e();
          if (!_0x430974) {
            console.log("[FFMPEG] failed, code", _0x4fff3b);
          }
          _0x5ee8cf(
            _0x430974 || (/Video: h264/.test(_0x1bf2b7) ? _0x535b4f : null),
          );
        });
      },
    );
  });
}
async function sendVideoSafe(
  _0x4ee24a,
  _0x121bdc,
  _0x22177f,
  _0x152982 = {},
  _0x43049a = {},
) {
  const _0x3cec20 = await toWhatsAppMp4(_0x22177f);
  if (!_0x3cec20) {
    await _0x4ee24a
      .sendMessage(
        _0x121bdc,
        {
          text: "❌ Video download failed: the server returned a broken video file. Please try again or use another link.",
        },
        _0x43049a,
      )
      .catch(() => {});
    return false;
  }
  const _0x438625 = {
    video: _0x3cec20,
    mimetype: "video/mp4",
    ..._0x152982,
  };
  await _0x4ee24a.sendMessage(_0x121bdc, _0x438625, _0x43049a);
  return true;
}
async function uploadToUrl(_0x3a4a00) {
  const _0x131b0f = String(_0x3a4a00.mimetype || "application/octet-stream")
    .split(";")[0]
    .trim();
  const _0x42ce68 =
    {
      "audio/mpeg": "mp3",
      "audio/mp4": "m4a",
      "audio/ogg": "ogg",
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "video/mp4": "mp4",
      "application/pdf": "pdf",
    }[_0x131b0f] || "bin";
  const _0x2dc2cd = () =>
    new Blob([_0x3a4a00.buffer], {
      type: _0x131b0f,
    });
  const _0x3b158c = [];
  if (/^(image|video)\//.test(_0x131b0f)) {
    _0x3b158c.push(async () => {
      const _0x19fa77 = await fetch("https://sam-cdn.zone.id/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
        },
        body: _0x3a4a00.buffer,
        signal: AbortSignal.timeout(60000),
      });
      const _0x5ca33f = await _0x19fa77.json().catch(() => ({}));
      const _0x567803 =
        typeof _0x5ca33f.upload === "string"
          ? _0x5ca33f.upload
          : _0x5ca33f.upload?.url;
      if (!_0x19fa77.ok || !_0x5ca33f?.success || !_0x567803) {
        throw new Error(_0x5ca33f?.error || `sam-cdn HTTP ${_0x19fa77.status}`);
      }
      const _0x31539e = {
        url: _0x567803,
      };
      return _0x31539e;
    });
  }
  _0x3b158c.push(async () => {
    const _0x5667a4 = new FormData();
    _0x5667a4.append("reqtype", "fileupload");
    _0x5667a4.append("fileToUpload", _0x2dc2cd(), `file.${_0x42ce68}`);
    const _0x268004 = await fetch("https://catbox.moe/user/api.php", {
      method: "POST",
      body: _0x5667a4,
      signal: AbortSignal.timeout(60000),
    });
    const _0x2de0d2 = (await _0x268004.text()).trim();
    if (!_0x268004.ok || !_0x2de0d2.startsWith("https://")) {
      throw new Error(`catbox HTTP ${_0x268004.status}`);
    }
    const _0x3d4fcc = {
      url: _0x2de0d2,
    };
    return _0x3d4fcc;
  });
  _0x3b158c.push(async () => {
    const _0x96170f = new FormData();
    _0x96170f.append("files[]", _0x2dc2cd(), `file.${_0x42ce68}`);
    const _0x3a1929 = await fetch("https://uguu.se/upload", {
      method: "POST",
      body: _0x96170f,
      signal: AbortSignal.timeout(60000),
    });
    const _0x12cb8e = (await _0x3a1929.json().catch(() => ({})))?.files?.[0]
      ?.url;
    if (!_0x3a1929.ok || !_0x12cb8e) {
      throw new Error(`uguu HTTP ${_0x3a1929.status}`);
    }
    const _0x727e99 = {
      url: _0x12cb8e,
      note: "This link expires after a few hours.",
    };
    return _0x727e99;
  });
  let _0x567d72;
  for (const _0x2e1bb6 of _0x3b158c) {
    try {
      return await _0x2e1bb6();
    } catch (_0x562662) {
      _0x567d72 = _0x562662;
      console.log("[TOURL]", _0x562662?.message || _0x562662);
    }
  }
  throw _0x567d72;
}
async function transcodeToCleanMp3(_0x490321) {
  await ensureFfmpeg();
  return new Promise((_0xcf4a31) => {
    const _0x1e31a6 =
      _0x490321?.subarray(4, 8).toString("ascii") === "ftyp" ? "mp4" : "bin";
    const _0x39d517 = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-aud-in-${Date.now()}-${Math.random().toString(36).slice(2)}.${_0x1e31a6}`,
    );
    const _0x2f57b6 = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-aud-out-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`,
    );
    _0x1f08dd.writeFileSync(_0x39d517, _0x490321);
    const _0x4cede6 = spawn(FFMPEG_BIN, [
      "-y",
      "-i",
      _0x39d517,
      "-vn",
      "-ar",
      "44100",
      "-ac",
      "2",
      "-acodec",
      "libmp3lame",
      "-b:a",
      "128k",
      _0x2f57b6,
    ]);
    _0x4cede6.on("error", () => {
      try {
        _0x1f08dd.unlinkSync(_0x39d517);
      } catch {}
      _0xcf4a31(null);
    });
    _0x4cede6.on("close", (_0x2581ce) => {
      try {
        _0x1f08dd.unlinkSync(_0x39d517);
      } catch {}
      if (_0x2581ce === 0 && _0x1f08dd.existsSync(_0x2f57b6)) {
        const _0x2a0081 = _0x1f08dd.readFileSync(_0x2f57b6);
        try {
          _0x1f08dd.unlinkSync(_0x2f57b6);
        } catch {}
        _0xcf4a31(isValidAudioBuffer(_0x2a0081, 1024) ? _0x2a0081 : null);
      } else {
        try {
          _0x1f08dd.unlinkSync(_0x2f57b6);
        } catch {}
        _0xcf4a31(null);
      }
    });
  });
}
function isValidAudioBuffer(_0xb87238, _0x1df724 = 8192) {
  if (!Buffer.isBuffer(_0xb87238) || _0xb87238.length < _0x1df724) {
    return false;
  }
  const _0x1374f7 = _0xb87238
    .subarray(0, 64)
    .toString("utf8")
    .trim()
    .toLowerCase();
  if (
    _0x1374f7.startsWith("<!doctype") ||
    _0x1374f7.startsWith("<html") ||
    _0x1374f7.startsWith("{") ||
    _0x1374f7.startsWith("[")
  ) {
    return false;
  }
  const _0x1d119d =
    _0xb87238.subarray(0, 3).toString("ascii") === "ID3" ||
    (_0xb87238[0] === 255 && (_0xb87238[1] & 224) === 224);
  const _0x154aaf = _0xb87238.subarray(0, 4).toString("ascii") === "OggS";
  const _0x1bfb73 = _0xb87238.subarray(0, 4).toString("ascii") === "RIFF";
  const _0x38db3d = _0xb87238.subarray(0, 4).toString("ascii") === "fLaC";
  const _0xa5d40d = _0xb87238.subarray(4, 8).toString("ascii") === "ftyp";
  const _0x318801 =
    _0xb87238[0] === 26 &&
    _0xb87238[1] === 69 &&
    _0xb87238[2] === 223 &&
    _0xb87238[3] === 163;
  return (
    _0x1d119d || _0x154aaf || _0x1bfb73 || _0x38db3d || _0xa5d40d || _0x318801
  );
}
function isValidMediaBuffer(_0x29ed11, _0x4ce2ce = 16384) {
  if (!Buffer.isBuffer(_0x29ed11) || _0x29ed11.length < _0x4ce2ce) {
    return false;
  }
  const _0x4c267b = _0x29ed11
    .subarray(0, 128)
    .toString("utf8")
    .trim()
    .toLowerCase();
  if (
    _0x4c267b.startsWith("<!doctype") ||
    _0x4c267b.startsWith("<html") ||
    _0x4c267b.startsWith("{") ||
    _0x4c267b.startsWith("[")
  ) {
    return false;
  }
  return isValidAudioBuffer(_0x29ed11, _0x4ce2ce) || _0x29ed11.length >= 65536;
}
async function fetchTtsAudioBuffer(_0x24159c) {
  const _0x15f396 = String(_0x24159c || "")
    .trim()
    .slice(0, 200);
  const _0x5a5d95 = [
    `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(_0x15f396)}&tl=en&client=tw-ob`,
    `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(_0x15f396)}&tl=hi&client=tw-ob`,
    `https://api.streamelements.com/kappa/v2/speech?voice=Brian&text=${encodeURIComponent(_0x15f396)}`,
  ];
  for (const _0x49aa5b of _0x5a5d95) {
    try {
      const _0x3a9a52 = await fetch(_0x49aa5b, {
        headers: {
          "User-Agent": "Mozilla/5.0",
          Referer: "https://translate.google.com/",
        },
      });
      if (!_0x3a9a52.ok) {
        continue;
      }
      const _0x2e6fc6 = (
        _0x3a9a52.headers.get("content-type") || ""
      ).toLowerCase();
      if (
        _0x2e6fc6.includes("text/html") ||
        _0x2e6fc6.includes("application/json")
      ) {
        continue;
      }
      const _0x5e4895 = Buffer.from(await _0x3a9a52.arrayBuffer());
      if (!isValidAudioBuffer(_0x5e4895, 1024)) {
        continue;
      }
      const _0x4c857 = await transcodeToCleanMp3(_0x5e4895);
      if (_0x4c857) {
        return _0x4c857;
      }
      if (
        _0x2e6fc6.includes("audio") ||
        _0x5e4895.subarray(0, 3).toString("ascii") === "ID3" ||
        (_0x5e4895[0] === 255 && (_0x5e4895[1] & 224) === 224)
      ) {
        return _0x5e4895;
      }
    } catch {}
  }
  return null;
}
async function markStatusViewed(_0x16d6be, _0xe5cd5f) {
  const _0x3ccc98 = _0xe5cd5f?.key;
  if (!_0x3ccc98?.id || viewedStatusIds.has(_0x3ccc98.id)) {
    return;
  }
  const _0x3a781f = normalizeJid(
    _0x3ccc98.participant || _0xe5cd5f.participant || "",
  );
  const _0x54e59a = {
    remoteJid: "status@broadcast",
    id: _0x3ccc98.id,
    fromMe: Boolean(_0x3ccc98.fromMe),
    ...(_0x3a781f
      ? {
          participant: _0x3a781f,
        }
      : {}),
  };
  try {
    await _0x16d6be.readMessages([_0x54e59a]);
  } catch {}
  if (typeof _0x16d6be.sendReadReceipt === "function" && _0x3a781f) {
    try {
      await _0x16d6be.sendReadReceipt("status@broadcast", _0x3a781f, [
        _0x3ccc98.id,
      ]);
    } catch {}
  }
  viewedStatusIds.add(_0x3ccc98.id);
  if (viewedStatusIds.size > 5000) {
    viewedStatusIds.delete(viewedStatusIds.values().next().value);
  }
}
async function askGeminiChatbot(_0x17aeac) {
  if (!CONFIG.GEMINI_API_KEY) {
    return `🤖 *${CONFIG.BOT_NAME} Gemini Chatbot* is ON, but the \`GEMINI_API_KEY\` env variable is not set.`;
  }
  const _0x20a9ef = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CONFIG.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(CONFIG.GEMINI_API_KEY)}`;
  const _0x16973d = {
    text: _0x17aeac,
  };
  const _0x20a711 = {
    role: "user",
    parts: [_0x16973d],
  };
  const _0x3b235c = await fetch(_0x20a9ef, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: `You are ${CONFIG.BOT_NAME}, a helpful WhatsApp assistant owned by ${CONFIG.OWNER_NAME}. Reply concisely in the same language as the user.`,
          },
        ],
      },
      contents: [_0x20a711],
    }),
  });
  const _0x343fd6 = await _0x3b235c.json().catch(() => null);
  return (
    _0x343fd6?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
    "🤖 Gemini did not reply."
  );
}
async function reactToChannelLink(_0x36b1ec, _0xd813e8, _0x5ca9f4 = "❤️") {
  const _0x48c959 = String(_0xd813e8 || "").match(
    /whatsapp\.com\/channel\/([A-Za-z0-9]+)(?:\/(\d+))?/i,
  );
  if (!_0x48c959) {
    return {
      ok: false,
      reason: "Invalid WhatsApp channel post link.",
    };
  }
  const [, _0x2a5add, _0x47a48b] = _0x48c959;
  if (!_0x47a48b) {
    return {
      ok: false,
      reason: "Channel post message ID missing in link.",
    };
  }
  let _0x1048c7 = "";
  if (typeof _0x36b1ec.newsletterMetadata === "function") {
    try {
      const _0x554ba5 = await _0x36b1ec.newsletterMetadata("invite", _0x2a5add);
      _0x1048c7 = _0x554ba5?.id || _0x554ba5?.thread_metadata?.id || "";
    } catch {}
  }
  if (_0x1048c7 && typeof _0x36b1ec.newsletterReactMessage === "function") {
    try {
      await _0x36b1ec.newsletterReactMessage(
        _0x1048c7,
        String(_0x47a48b),
        _0x5ca9f4,
      );
      const _0x342011 = {
        ok: true,
        jid: _0x1048c7,
        messageId: _0x47a48b,
        emoji: _0x5ca9f4,
      };
      return _0x342011;
    } catch (_0x4b4700) {
      const _0x3e209f = {
        ok: false,
        reason: _0x4b4700?.message || "newsletterReactMessage failed",
      };
      return _0x3e209f;
    }
  }
  return {
    ok: false,
    reason: "Baileys build does not support channel reaction on this account.",
  };
}
async function hydrateSessionIntoDir(_0x4a8f9b, _0x666aff, _0x26eebd = false) {
  ensureDir(_0x666aff);
  const _0x391311 = _0x5347b6.join(_0x666aff, "creds.json");
  if (!_0x26eebd && _0x1f08dd.existsSync(_0x391311)) {
    return true;
  }
  const _0x3e559c = String(_0x4a8f9b || "").trim();
  const _0xe60168 = ["RAHUL", "AI"].join("-") + "~";
  const _0x2797ca = ["RAHUL", "AI", "S"].join("-") + "~";
  if (!_0x3e559c || !_0x3e559c.startsWith(_0xe60168)) {
    return false;
  }
  if (_0x3e559c.startsWith(_0x2797ca)) {
    const _0x482286 = _0x3e559c.slice(_0x2797ca.length).trim();
    try {
      const _0x52f0c7 = await fetch(
        `${CONFIG.PAIR_API_URL}/session/${encodeURIComponent(_0x482286)}`,
      );
      if (_0x52f0c7.ok) {
        const _0x23ac3f = await _0x52f0c7.json();
        if (_0x23ac3f?.data) {
          const _0xc072ee = _0x4f756d.inflateRawSync(
            Buffer.from(_0x23ac3f.data, "base64url"),
          );
          _0x1f08dd.writeFileSync(_0x391311, _0xc072ee);
          return true;
        }
      }
    } catch (_0xaa4a9) {
      console.log(
        "[SESSION] Short session hydrate failed:",
        _0xaa4a9?.message || _0xaa4a9,
      );
    }
    return false;
  }
  const _0x3ad4cd = _0x3e559c.slice(_0xe60168.length).trim();
  if (!_0x3ad4cd.includes("#")) {
    return false;
  }
  try {
    const _0x21bfe7 = await import("megajs");
    const _0x49f34f = _0x21bfe7.File || _0x21bfe7.default?.File;
    if (!_0x49f34f) {
      return false;
    }
    const _0x5bdb20 = _0x49f34f.fromURL(`https://mega.nz/file/${_0x3ad4cd}`);
    await _0x5bdb20.loadAttributes();
    const _0x21735d = await _0x5bdb20.downloadBuffer();
    _0x1f08dd.writeFileSync(_0x391311, _0x21735d);
    return true;
  } catch (_0x593266) {
    console.log(
      "[SESSION] MEGA hydrate skipped/failed:",
      _0x593266?.message || _0x593266,
    );
    return false;
  }
}
async function hydrateSessionFromEnv() {
  return hydrateSessionIntoDir(CONFIG.SESSION_ID, CONFIG.AUTH_DIR, false);
}
async function startExtraSession(
  _0x48a8f6,
  _0x4b1fa3,
  _0xf57a98 = null,
  _0x52511e = null,
) {
  const _0x4d7641 = _0x5347b6.join(CONFIG.EXTRA_SESSIONS_DIR, _0x4b1fa3);
  const _0x3227f5 = await hydrateSessionIntoDir(_0x48a8f6, _0x4d7641, true);
  if (!_0x3227f5) {
    if (_0xf57a98 && activeSock) {
      await activeSock
        .sendMessage(
          _0xf57a98,
          {
            text: "❌ Session could not be loaded. Check the `RAHUL-AI~...` format.",
          },
          _0x52511e
            ? {
                quoted: _0x52511e,
              }
            : undefined,
        )
        .catch(() => {});
    }
    return false;
  }
  const _0x38e139 = extraSockets.get(_0x4b1fa3);
  if (_0x38e139?.reconnectTimer) {
    clearTimeout(_0x38e139.reconnectTimer);
  }
  if (_0x38e139?.sock) {
    try {
      _0x38e139.sock.ev.removeAllListeners();
    } catch {}
    try {
      _0x38e139.sock.ws?.close();
    } catch {}
  }
  const { state: _0x45cb94, saveCreds: _0x495cff } =
    await useMultiFileAuthState(_0x4d7641);
  let _0x40e074;
  try {
    ({ version: _0x40e074 } = await fetchLatestBaileysVersion());
  } catch {}
  const _0x596835 = makeWASocket({
    ...(_0x40e074
      ? {
          version: _0x40e074,
        }
      : {}),
    auth: {
      creds: _0x45cb94.creds,
      keys: makeCacheableSignalKeyStore(_0x45cb94.keys, logger),
    },
    logger: logger,
    printQRInTerminal: false,
    browser: Browsers.ubuntu("Chrome"),
    markOnlineOnConnect: settings.alwaysonline,
    syncFullHistory: false,
    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
  });
  const _0x2cbc08 = {
    sock: _0x596835,
    reconnectTimer: null,
    sessionId: _0x48a8f6,
  };
  const _0x561a92 = _0x2cbc08;
  extraSockets.set(_0x4b1fa3, _0x561a92);
  _0x596835.ev.on("creds.update", _0x495cff);
  _0x596835.ev.on(
    "connection.update",
    async ({ connection: _0x23f6c3, lastDisconnect: _0x1b9138 }) => {
      if (_0x23f6c3 === "open") {
        await syncAlwaysOnlinePresence(_0x596835);
        if (_0xf57a98 && activeSock) {
          await buttonJs
            .send(activeSock, _0xf57a98, _0x52511e, {
              text: `✅ *${CONFIG.BOT_NAME} EXTRA SESSION CONNECTED*
🔑 ID: \`${_0x4b1fa3}\``,
              buttons: [
                {
                  id: "cmd_ping",
                  text: "🏓 Ping",
                },
                {
                  id: "cmd_settings",
                  text: "⚙️ Settings",
                },
              ],
            })
            .catch(() => {});
        }
      }
      if (_0x23f6c3 === "close") {
        const _0x35cd9a =
          _0x1b9138?.error?.output?.statusCode ??
          _0x1b9138?.error?.statusCode ??
          null;
        if (_0x35cd9a === DisconnectReason.loggedOut || _0x35cd9a === 401) {
          extraSockets.delete(_0x4b1fa3);
          return;
        }
        if (shuttingDown) {
          return;
        }
        _0x561a92.reconnectTimer = setTimeout(
          () => {
            startExtraSession(_0x48a8f6, _0x4b1fa3).catch(() => {});
          },
          _0x35cd9a === CONFLICT_CODE ? 120000 : 5000,
        );
      }
    },
  );
  attachMessageHandlers(_0x596835, {
    isExtra: true,
  });
  return true;
}
async function connectWithSessionId(
  _0xd75c13,
  _0x251890,
  _0x49b98b,
  _0x3e687b,
) {
  const _0x1c8e77 = String(_0x3e687b || "").trim();
  if (!_0x1c8e77) {
    return buttonJs.send(_0xd75c13, _0x251890, _0x49b98b, {
      text: "❌ Session ID is empty.",
      buttons: [
        {
          id: "cmd_menu",
          text: "📋 Menu",
        },
      ],
    });
  }
  if (!CONFIG.SESSION_ID) {
    CONFIG.SESSION_ID = _0x1c8e77;
    process.env.SESSION_ID = _0x1c8e77;
    startupSentGlobal = false;
    await hydrateSessionIntoDir(_0x1c8e77, CONFIG.AUTH_DIR, true);
    const _0x19ae4c = {
      quoted: _0x49b98b,
    };
    await _0xd75c13.sendMessage(
      _0x251890,
      {
        text: `✅ *${CONFIG.BOT_NAME} PRIMARY CONNECTED*`,
      },
      _0x19ae4c,
    );
    startBot().catch(() => {});
    return;
  }
  if (_0x1c8e77 === CONFIG.SESSION_ID) {
    const _0x7febe8 = {
      quoted: _0x49b98b,
    };
    await _0xd75c13.sendMessage(
      _0x251890,
      {
        text: "✅ This session is already connected.",
      },
      _0x7febe8,
    );
    return;
  }
  const _0x6e7cff = _0x1af6c2
    .createHash("sha256")
    .update(_0x1c8e77)
    .digest("hex")
    .slice(0, 12);
  const _0x5bd101 = {
    quoted: _0x49b98b,
  };
  await _0xd75c13.sendMessage(
    _0x251890,
    {
      text: `⚡ *${CONFIG.BOT_NAME} MULTI-CONNECT*
Session (\`${_0x6e7cff}\`) connecting...`,
    },
    _0x5bd101,
  );
  await startExtraSession(_0x1c8e77, _0x6e7cff, _0x251890, _0x49b98b);
}
const knownUsers = new Set();
const lastMessages = new Map();
const chatsFile = () => _0x5347b6.join(CONFIG.AUTH_DIR, "rahul-chats.json");
let chatsTimer = null;
function loadChats() {
  try {
    for (const [_0x5de954, _0x4cb85c] of JSON.parse(
      _0x1f08dd.readFileSync(chatsFile(), "utf8"),
    )) {
      if (!lastMessages.has(_0x5de954)) {
        lastMessages.set(_0x5de954, _0x4cb85c);
      }
    }
  } catch {}
}
function rememberChat(_0x98017f) {
  const _0x3f0f1c = _0x98017f?.key?.remoteJid;
  if (
    !_0x3f0f1c ||
    _0x3f0f1c === "status@broadcast" ||
    _0x3f0f1c.endsWith("@newsletter")
  ) {
    return;
  }
  const _0x540b68 = Number(_0x98017f.messageTimestamp || 0);
  if (_0x540b68 < Number(lastMessages.get(_0x3f0f1c)?.messageTimestamp || 0)) {
    return;
  }
  const _0x4f185a = {
    key: _0x98017f.key,
    messageTimestamp: _0x540b68,
  };
  lastMessages.set(_0x3f0f1c, _0x4f185a);
  if (!chatsTimer) {
    chatsTimer = setTimeout(() => {
      chatsTimer = null;
      try {
        _0x1f08dd.writeFileSync(chatsFile(), JSON.stringify([...lastMessages]));
      } catch {}
    }, 5000);
  }
}
async function requestAppStateKeys(_0x431226, _0x315ddc) {
  const _0x2e2b9a = String(_0x431226.user?.id || "").split(/[:@]/)[0];
  if (!_0x2e2b9a || !_0x315ddc.length) {
    return;
  }
  await _0x431226.relayMessage(
    `${_0x2e2b9a}@s.whatsapp.net`,
    {
      protocolMessage: {
        type: proto.Message.ProtocolMessage.Type.APP_STATE_SYNC_KEY_REQUEST,
        appStateSyncKeyRequest: {
          keyIds: _0x315ddc.map((_0x615efa) => ({
            keyId: Buffer.from(_0x615efa, "base64"),
          })),
        },
      },
    },
    {
      additionalAttributes: {
        category: "peer",
        push_priority: "high_force",
      },
    },
  );
}
async function syncChatState(_0x47d094) {
  const _0x26d559 = _0x47d094.authState.keys;
  const _0xc489b3 = _0x26d559.get;
  const _0x47f2e3 = new Set();
  _0x26d559.get = async (_0x145593, _0x3b410d) => {
    const _0x3926a6 = await _0xc489b3.call(_0x26d559, _0x145593, _0x3b410d);
    if (_0x145593 === "app-state-sync-key") {
      for (const _0x423924 of _0x3b410d) {
        if (!_0x3926a6?.[_0x423924]) {
          _0x47f2e3.add(_0x423924);
        }
      }
    }
    return _0x3926a6;
  };
  try {
    for (let _0x5e5727 = 0; _0x5e5727 < 5; _0x5e5727++) {
      _0x47f2e3.clear();
      await _0x26d559.set({
        "app-state-sync-version": {
          regular_high: null,
        },
      });
      await _0x47d094
        .resyncAppState(["regular_high"], false)
        .catch((_0xfe489d) =>
          console.log("[SYNC]", _0xfe489d?.message || _0xfe489d),
        );
      const _0x395987 = await _0xc489b3.call(
        _0x26d559,
        "app-state-sync-version",
        ["regular_high"],
      );
      if (_0x395987?.regular_high) {
        return {
          ok: true,
        };
      }
      if (!_0x47f2e3.size) {
        return {
          ok: false,
          reason: "WhatsApp chat data could not be read",
        };
      }
      const _0x3cbf17 = [..._0x47f2e3];
      await requestAppStateKeys(_0x47d094, _0x3cbf17);
      let _0x39d856 = false;
      for (let _0x40b9d4 = 0; _0x40b9d4 < 20 && !_0x39d856; _0x40b9d4++) {
        await new Promise((_0x58a00a) => setTimeout(_0x58a00a, 1000));
        const _0x21cbfc = await _0xc489b3.call(
          _0x26d559,
          "app-state-sync-key",
          _0x3cbf17,
        );
        _0x39d856 = _0x3cbf17.some((_0x10f2f8) => _0x21cbfc?.[_0x10f2f8]);
      }
      if (!_0x39d856) {
        return {
          ok: false,
          reason: "the phone did not send the sync key",
        };
      }
    }
    return {
      ok: false,
      reason: "some sync keys are still missing",
    };
  } finally {
    _0x26d559.get = _0xc489b3;
  }
}
async function clearAllChats(_0x4f6d5b) {
  let _0x119d6b = 0;
  let _0x40893a = 0;
  let _0x48f1b6 = "";
  for (const [_0x452abc, _0x174f6c] of [...lastMessages]) {
    try {
      const _0x449242 = {
        delete: true,
        lastMessages: [_0x174f6c],
      };
      await _0x4f6d5b.chatModify(_0x449242, _0x452abc);
      lastMessages.delete(_0x452abc);
      _0x119d6b++;
    } catch (_0x57fe1c) {
      _0x40893a++;
      _0x48f1b6 = _0x57fe1c?.message || "error";
    }
    await new Promise((_0x3a9e0c) => setTimeout(_0x3a9e0c, 400));
  }
  try {
    _0x1f08dd.writeFileSync(chatsFile(), JSON.stringify([...lastMessages]));
  } catch {}
  const _0x1ecbd5 = {
    done: _0x119d6b,
    failed: _0x40893a,
    error: _0x48f1b6,
  };
  return _0x1ecbd5;
}
const messageStore = new Map();
const ownKeys = new Map();
const ownKeysFile = _0x5347b6.join(CONFIG.DATA_DIR, "rahul-ai-own-keys.json");
try {
  for (const [jid, keys] of JSON.parse(
    _0x1f08dd.readFileSync(ownKeysFile, "utf8"),
  )) {
    ownKeys.set(jid, new Map(keys));
  }
} catch {}
let ownKeysTimer = null;
function saveOwnKeys() {
  if (!ownKeysTimer) {
    ownKeysTimer = setTimeout(() => {
      ownKeysTimer = null;
      try {
        _0x1f08dd.writeFileSync(
          ownKeysFile,
          JSON.stringify(
            [...ownKeys].map(([_0x4ddb08, _0x4cd84c]) => [
              _0x4ddb08,
              [..._0x4cd84c],
            ]),
          ),
        );
      } catch {}
    }, 1000);
  }
}
function trackRelayed(_0x2861dd) {
  const _0x48f965 = _0x2861dd.relayMessage;
  _0x2861dd.relayMessage = async (_0x4c17c3, _0xb614a3, _0x5a68be) => {
    const _0x5610af = await _0x48f965(_0x4c17c3, _0xb614a3, _0x5a68be);
    if (_0x5a68be?.additionalAttributes?.category !== "peer") {
      rememberOwnKey({
        key: {
          remoteJid: _0x4c17c3,
          fromMe: true,
          id: _0x5a68be?.messageId || _0x5610af,
        },
        message: _0xb614a3,
      });
    }
    return _0x5610af;
  };
}
function rememberOwnKey(_0xfdd90e) {
  const _0x532581 = _0xfdd90e?.key?.remoteJid;
  if (
    !_0x532581 ||
    !_0xfdd90e.key.fromMe ||
    !_0xfdd90e.message ||
    unwrapMessageNode(_0xfdd90e.message)?.protocolMessage ||
    _0xfdd90e.message.reactionMessage
  ) {
    return;
  }
  const _0xf1d835 = ownKeys.get(_0x532581) || new Map();
  _0xf1d835.set(_0xfdd90e.key.id, _0xfdd90e.key);
  if (_0xf1d835.size > 500) {
    _0xf1d835.delete(_0xf1d835.keys().next().value);
  }
  ownKeys.set(_0x532581, _0xf1d835);
  saveOwnKeys();
}
async function handleAntiDelete(_0x6e83b6, _0x1f0c46) {
  const _0x2066f9 = _0x1f0c46.key.remoteJid || "";
  if (_0x2066f9.endsWith("@newsletter")) {
    return;
  }
  const _0x43a9fc = unwrapMessageNode(_0x1f0c46.message)?.protocolMessage;
  if (!_0x43a9fc) {
    messageStore.set(`${_0x2066f9}|${_0x1f0c46.key.id}`, _0x1f0c46);
    if (messageStore.size > 1000) {
      messageStore.delete(messageStore.keys().next().value);
    }
    return;
  }
  const [_0x4129b7 = "off", _0x6882bb = ""] = String(
    settings.antiDelete || "off",
  ).split(" ");
  if (
    _0x4129b7 === "off" ||
    _0x1f0c46.key.fromMe ||
    (_0x43a9fc.type !== 0 && _0x43a9fc.type !== "REVOKE")
  ) {
    return;
  }
  const _0x1e509a = messageStore.get(`${_0x2066f9}|${_0x43a9fc.key?.id}`);
  if (!_0x1e509a || _0x1e509a.key.fromMe) {
    return;
  }
  const _0x5e1945 = _0x2066f9.endsWith("@g.us");
  if ((_0x6882bb === "pm" || _0x6882bb === "no-gm") && _0x5e1945) {
    return;
  }
  if ((_0x6882bb === "gm" || _0x6882bb === "no-pm") && !_0x5e1945) {
    return;
  }
  const _0x42a189 =
    _0x4129b7 === "p"
      ? normalizeJid(_0x6e83b6.user?.id || "")
      : _0x4129b7 === "g"
        ? _0x2066f9
        : _0x4129b7;
  let _0x5e3aa8 = proto.Message.decode(
    proto.Message.encode(unwrapMessageNode(_0x1e509a.message)).finish(),
  );
  if (_0x5e3aa8.conversation) {
    _0x5e3aa8 = proto.Message.fromObject({
      extendedTextMessage: {
        text: _0x5e3aa8.conversation,
      },
    });
  }
  const _0x31fded = Object.keys(_0x5e3aa8).find(
    (_0x49f2cb) =>
      _0x49f2cb !== "messageContextInfo" &&
      _0x49f2cb !== "senderKeyDistributionMessage" &&
      _0x5e3aa8[_0x49f2cb],
  );
  if (!_0x31fded) {
    return;
  }
  if (_0x5e3aa8[_0x31fded].contextInfo) {
    _0x5e3aa8[_0x31fded].contextInfo = null;
  }
  const _0x471259 = {
    [_0x31fded]: _0x5e3aa8[_0x31fded],
  };
  const _0x5b1ff4 = {
    userJid: _0x6e83b6.user?.id,
    quoted: _0x1e509a,
  };
  const _0x311da4 = generateWAMessageFromContent(
    _0x42a189,
    _0x471259,
    _0x5b1ff4,
  );
  await _0x6e83b6.relayMessage(_0x42a189, _0x311da4.message, {
    messageId: _0x311da4.key.id,
  });
}
function box(_0x37a4f4, _0x58daa0) {
  const _0x35f0bd = getActiveTheme();
  if (settings.menuStyle === "small" || settings.menuStyle === "compact") {
    return `[${_0x35f0bd.icon} ${_0x37a4f4}] ${_0x58daa0.join(" · ")}`;
  }
  if (settings.menuStyle === "text") {
    return `*${_0x37a4f4}*
${_0x58daa0.map((_0x2b1c5a) => `- ${_0x2b1c5a}`).join("\n")}`;
  }
  if (settings.menuStyle === "card") {
    return `┌─ ${_0x35f0bd.icon} *${_0x37a4f4}* ─┐
${_0x58daa0.map((_0x2db44d) => `│ ${_0x35f0bd.bullet} ${_0x2db44d}`).join("\n")}
└────────────┘`;
  }
  if (_0x35f0bd.layout === "inline") {
    return `${_0x35f0bd.top}${_0x37a4f4} — ${_0x58daa0.join(" | ")}`;
  } else {
    return [
      `${_0x35f0bd.top}*${_0x37a4f4}*`,
      ..._0x58daa0.map((_0x10a8c) => `${_0x35f0bd.pipe}${_0x10a8c}`),
      `${_0x35f0bd.bottom}`,
    ].join("\n");
  }
}
function banner() {
  const _0x14aa58 = getActiveTheme();
  if (settings.menuStyle === "small") {
    return `${_0x14aa58.icon} *${CONFIG.BOT_NAME}*`;
  }
  if (settings.menuStyle === "big") {
    return `╔════════════════════╗
  ${_0x14aa58.icon} *${CONFIG.BOT_NAME}*
╚════════════════════╝`;
  }
  return `${_0x14aa58.icon} *${CONFIG.BOT_NAME}*`;
}
function cmds(_0x301218) {
  const _0x1a4d36 = getActiveTheme();
  return _0x301218.map(
    (_0x12ca5d) => `${_0x1a4d36.bullet} ${dp()}${_0x12ca5d}`,
  );
}
async function sendBoxMenu(_0x2aa663, _0x14125a, _0xd72b3b) {
  const _0x43d966 = (_0x3104a9) => Math.round(_0x3104a9 / 1024 / 1024);
  const _0x150db6 = [
    banner(),
    "",
    `👑 *Owner:* ${CONFIG.OWNER_NAME}`,
    ...(CONFIG.OWNER_NUMBER ? [`📱 *Owner No:* ${CONFIG.OWNER_NUMBER}`] : []),
    `👤 *User:* ${_0xd72b3b}`,
    `💾 *Free RAM:* ${_0x43d966(_0x34966f.freemem())} MB of ${_0x43d966(_0x34966f.totalmem())} MB`,
    `👥 *Users:* ${knownUsers.size}`,
  ].join("\n");
  const _0x253ce0 = [
    [
      "GENERAL",
      [
        "menu",
        "menutheme",
        "menu2",
        "allcmd",
        "status",
        "alive",
        "repo",
        "listcmd",
      ],
    ],
    [
      "SETTINGS",
      [
        "setup",
        "settings",
        "setprefix",
        "setimg",
        "setaliveimg",
        "setping",
        "botname",
        "ownername",
        "setownernumber",
        "mode",
        "btnmode",
        "autoping",
        "autoread",
        "menutable",
        "menuimg",
      ],
    ],
    [
      "SYSTEM",
      [
        "ping",
        "ping2",
        "ping3",
        "uptime",
        "sysinfo",
        "owner",
        "jid",
        "broadcast",
        "stats",
        "time",
      ],
    ],
    [
      "MEDIA & TOOLS",
      [
        "play",
        "ytplay",
        "song",
        "music",
        "video",
        "yts2",
        "ytmp3",
        "ytmp4",
        "ymp4",
        "fb",
        "mp3",
        "image",
        "logo",
        "tourl",
        "tts",
        "calc",
        "qr",
        "short",
        "quote",
        "dice",
        "coin",
        "fact",
        "joke",
        "base64",
        "hash",
        "uuid",
        "reverse",
        "translate",
        "password",
        "bmi",
        "age",
        "emojimix",
        "creact",
        "update",
        "restart",
        "clear",
        "sticker",
        "toimg",
        "weather",
        "wiki",
        "define",
        "remind",
        "poll",
        "groupinfo",
        "afk",
        "menu3",
      ],
    ],
    ["CONNECT", ["pair"]],
    ["STATUS REPLY", ["send", "sent", "give"]],
  ];
  const _0x4b02f0 = [
    _0x150db6,
    ..._0x253ce0.map(([_0x50cc26, _0x3ee4c8]) => box(_0x50cc26, _0x3ee4c8)),
    `Prefix: ${CONFIG.PREFIX} (${settings.noprefix ? "NoPrefix ON" : "Prefix ON"})`,
  ].join("\n\n");
  if (settings.menuStyle === "text") {
    const _0x4d9b3d = {
      text: _0x4b02f0,
    };
    await _0x2aa663.sendMessage(_0x14125a, _0x4d9b3d);
    return true;
  }
  try {
    const _0x291482 = {
      url: CONFIG.MENU_IMAGE,
    };
    const _0x2d3210 = {
      image: _0x291482,
      caption: _0x4b02f0,
    };
    await _0x2aa663.sendMessage(_0x14125a, _0x2d3210);
  } catch {
    const _0x3ee431 = {
      text: _0x4b02f0,
    };
    await _0x2aa663.sendMessage(_0x14125a, _0x3ee431);
  }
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
    box(
      "🏠 MAIN",
      cmds([
        "menu",
        "menu2",
        "allcmd",
        "alive",
        "repo",
        "listcmd",
        "autoping on/off",
        "autoread on/off",
        "autoupdate on/off",
        "menu3",
        "sticker",
        "toimg",
        "weather",
        "wiki",
        "define",
        "remind",
        "poll",
        "groupinfo",
        "afk",
        "menutable on/off",
        "menuimg default/multi",
        "clear",
        "update now",
        "setup",
        "settings",
        "setprefix",
        "setimg",
        "setaliveimg",
        "setping",
        "botname",
        "ownername",
        "setownernumber",
        "mode",
        "btnmode",
        "ping",
        "ping2",
        "ping3",
        "uptime",
        "sysinfo",
        "stats",
        "time",
        "owner",
        "jid",
        "broadcast",
      ]),
    ),
    box(
      "🎵 MEDIA & TOOLS",
      cmds([
        "play",
        "ytplay",
        "song",
        "music",
        "video",
        "yts2",
        "ytmp3",
        "ytmp4",
        "ymp4",
        "fb",
        "mp3",
        "image",
        "logo",
        "tourl",
        "tts",
        "calc",
        "qr",
        "short",
        "quote",
        "dice",
        "coin",
        "fact",
        "joke",
        "base64",
        "hash",
        "uuid",
        "reverse",
        "translate",
        "password",
        "bmi",
        "age",
        "emojimix",
        "creact",
        "pair",
        "update",
        "restart",
      ]),
    ),
    box("🔗 CONNECT", [...cmds(["pair"]), "➤ rahulai=<SID>"]),
    box("📸 STATUS REPLY", ["➤ send  ➤ sent  ➤ give"]),
  ].join("\n\n");
}
function buildMenu2() {
  const _0x1919ed = CONFIG.PREFIX;
  const _0x476870 = getActiveTheme();
  const _0x551b62 = (_0x218bc4, _0x1b6f4a) =>
    box(
      _0x218bc4,
      _0x1b6f4a.map(
        ([_0x22a735, _0x2d01d5]) =>
          `${_0x476870.bullet} *${dp()}${_0x22a735}* — _${_0x2d01d5}_`,
      ),
    );
  return [
    banner(),
    _0x551b62("GENERAL", [
      ["menu / menu2", "Command menus"],
      ["allcmd", "All commands list"],
      ["alive", "Alive status + image"],
      ["repo / listcmd", "Repo link & command list"],
      ["autoping on|off", "Changing ping styles"],
      ["autoread on|off", "Mark messages read"],
      ["menu3", "Tap to run menu"],
      ["sticker / toimg", "Image and sticker"],
      ["weather / wiki / define", "Lookups"],
      ["remind / poll / groupinfo / afk", "Utilities"],
      ["menutable on|off", "Table menu"],
      ["menuimg default|multi", "Card images"],
      ["update now / autoupdate on|off", "Updates"],
      ["clear", "Delete all chats"],
      ["delete p|g|jid|off", "Deleted messages"],
      ["settings", "Live ON/OFF toggles"],
      ["setprefix / setimg / setaliveimg / setping", "Customize bot"],
      ["ping / ping2 / ping3 / stats / uptime / sysinfo / time", "Diagnostics"],
      ["creact <link> [emoji]", "Channel react"],
      ["update / restart", "Repo & restart"],
    ]),
    _0x551b62("MEDIA & NEW TOOLS", [
      ["play / ytplay / song / music <q>", "Audio/song download"],
      ["video <q>", "Video download"],
      ["yts2 <q>", "YouTube search"],
      ["ytmp3 / ytmp4 / ymp4 <url>", "YT audio/video DL"],
      ["fb <url>", "Facebook DL"],
      ["tourl", "Media -> URL"],
      ["mp3", "Video -> MP3"],
      ["image / logo", "AI image & logo"],
      [
        "tts / calc / qr / short / quote / dice / coin / fact / joke",
        "Extra utilities",
      ],
      [
        "base64 / hash / uuid / reverse / translate / password / bmi / age / emojimix",
        "Text & dev tools",
      ],
    ]),
  ].join("\n\n");
}
function dp() {
  if (settings.noprefix) {
    return "";
  } else {
    return CONFIG.PREFIX;
  }
}
const MENU2_CARDS = [
  [
    "MAIN",
    [
      "menu",
      "menutheme",
      "menu2",
      "menu3",
      "allcmd",
      "listcmd",
      "list2",
      "alive",
      "status",
      "repo",
      "owner",
      "jid",
      "uptime",
    ],
  ],
  [
    "DOWNLOAD",
    [
      "play",
      "ytplay",
      "song",
      "music",
      "video",
      "ytmp3",
      "ytmp4",
      "ymp4",
      "fb",
    ],
  ],
  [
    "SEARCH & AI",
    [
      "yts2",
      "image",
      "logo",
      "chatbot",
      "translate",
      "tr",
      "weather",
      "wiki",
      "define",
    ],
  ],
  [
    "CONVERT",
    [
      "mp3",
      "tts",
      "tourl",
      "upload",
      "geturl",
      "uguu",
      "base64",
      "hash",
      "reverse",
      "sticker",
      "toimg",
    ],
  ],
  [
    "TOOLS",
    [
      "calc",
      "qr",
      "short",
      "uuid",
      "password",
      "pass",
      "bmi",
      "age",
      "time",
      "remind",
      "poll",
    ],
  ],
  [
    "FUN",
    [
      "quote",
      "q",
      "fact",
      "joke",
      "dice",
      "coin",
      "emojimix",
      "creact",
      "channelreact",
    ],
  ],
  [
    "SETTINGS",
    [
      "setup",
      "settings",
      "mode",
      "btnmode",
      "setprefix",
      "noprefix",
      "setimg",
      "setaliveimg",
      "setping",
      "botname",
      "ownername",
      "setownernumber",
      "setowner",
      "menutable on/off",
      "menuimg default/multi",
    ],
  ],
  [
    "AUTO",
    [
      "autobgm on/off",
      "autovoice on/off",
      "setvoice",
      "fullpp",
      "backup",
      "commandreact on/off",
      "dl",
      "block",
      "unblock",
      "tomp3",
      "autostatusview",
      "alwaysonline",
      "autoreact",
      "autovv",
      "autoping on/off",
      "autoread on/off",
      "autoupdate on/off",
      "delete p/g/off",
    ],
  ],
  [
    "SYSTEM",
    [
      "ping",
      "ping2",
      "ping3",
      "sysinfo",
      "stats",
      "broadcast",
      "update",
      "update now",
      "clear",
      "groupinfo",
      "afk",
      "restart",
    ],
  ],
  ["CONNECT", ["pair", "rahulai=<SID>", "send", "sent", "give"]],
];
function smallCaps(_0x16120f) {
  const _0x1bb206 = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
  return String(_0x16120f).replace(
    /[a-z]/gi,
    (_0x4fa259) => _0x1bb206[_0x4fa259.toLowerCase().charCodeAt(0) - 97],
  );
}
function menu2CardText(_0x1a0d5f, _0x28599e) {
  return [
    `┌───⬟ ${smallCaps(_0x1a0d5f)} ${smallCaps("command list")} ⬟───`,
    "",
    ..._0x28599e.map((_0x350e2e) => `│ ⬡ ${dp()}${smallCaps(_0x350e2e)}`),
    "",
    `│ ${smallCaps("total commands list")} : ${_0x28599e.length}`,
    "└────────────────⬟",
  ].join("\n");
}
function singleMenuCards() {
  return MENU2_CARDS.map(([_0x33fd0c, _0x4c42aa]) => [
    _0x33fd0c,
    _0x33fd0c === "MAIN"
      ? [..._0x4c42aa, "menutable", "menulist", "cat"]
      : _0x4c42aa,
  ]);
}
const CDN = "https://sam-cdn.zone.id/files";
const localImage = (_0x23609a) => `embedded:${_0x23609a}`;
const CARD_IMAGES = [
  `${CDN}/oTB4uXf5mw.jpg`,
  localImage(1),
  `${CDN}/ISyLzgyCTB.jpg`,
  localImage(2),
  `${CDN}/auK2ZZqdOB.jpg`,
  localImage(3),
  `${CDN}/004V5RZw8w.jpg`,
  localImage(4),
  `${CDN}/Qs4Mj8PgQf.jpg`,
  localImage(5),
];
const imageCache = new WeakMap();
async function prepareImage(_0xf6f8c7, _0x5dd6ac) {
  let _0x30f8b1 = imageCache.get(_0xf6f8c7);
  if (!_0x30f8b1) {
    imageCache.set(_0xf6f8c7, (_0x30f8b1 = new Map()));
  }
  const _0x4e81f6 = String(_0x5dd6ac);
  const _0xce800e = _0x30f8b1.get(_0x4e81f6);
  if (_0xce800e && Date.now() - _0xce800e.at < 3600000) {
    return _0xce800e.imageMessage;
  }
  const _0x3a8d56 = {
    url: _0x5dd6ac,
  };
  const _0xc4978c = _0x4e81f6.startsWith("embedded:")
    ? Buffer.from(embeddedImage(Number(_0x4e81f6.slice(9))), "base64")
    : _0x3a8d56;
  const _0x23c425 = {
    image: _0xc4978c,
  };
  const _0x348384 = {
    upload: _0xf6f8c7.waUploadToServer,
  };
  const { imageMessage: _0x51eac7 } = await prepareWAMessageMedia(
    _0x23c425,
    _0x348384,
  );
  _0x30f8b1.set(_0x4e81f6, {
    imageMessage: _0x51eac7,
    at: Date.now(),
  });
  return _0x51eac7;
}
async function cardImages(_0xf56260, _0xff8f6c) {
  const _0x14e83c = () => prepareImage(_0xf56260, CONFIG.MENU_IMAGE);
  if (settings.menuImageMode === "default") {
    const _0x266580 = await _0x14e83c();
    return Array(_0xff8f6c).fill(_0x266580);
  }
  const _0x333ba9 = {
    length: _0xff8f6c,
  };
  return Promise.all(
    Array.from(_0x333ba9, (_0x510a32, _0x56931a) =>
      prepareImage(
        _0xf56260,
        CARD_IMAGES[_0x56931a % CARD_IMAGES.length],
      ).catch((_0x5e3c89) => {
        console.log(
          `[MENU] Image ${_0x56931a + 1} fail:`,
          _0x5e3c89?.message || _0x5e3c89,
        );
        return _0x14e83c();
      }),
    ),
  );
}
async function sendThemedCards(
  _0x542814,
  _0x20f031,
  _0xe04d01,
  _0x5ecc63,
  _0x4dc6de,
) {
  const _0x27bdc8 = (_0x59b905) => {
    if (_0x59b905.startsWith("toggle_")) {
      const _0x1f0002 = _0x59b905.slice(7);
      return `${dp()}${_0x1f0002} ${settings[_0x1f0002] ? "off" : "on"}`;
    }
    return `${dp()}${_0x59b905.startsWith(CONFIG.PREFIX) ? _0x59b905.slice(CONFIG.PREFIX.length) : _0x59b905}`;
  };
  const _0x539e87 = String(_0x5ecc63).replace(/\s*— swipe ➡️/, "");
  const _0x4f86f1 = _0x4dc6de.map((_0x4ab2c6) => {
    const [_0x162b21, ..._0x47502a] = _0x4ab2c6.text.split("\n");
    const _0x1e3206 = (_0x4ab2c6.buttons || []).map((_0x4a799c) =>
      JSON.parse(_0x4a799c.buttonParamsJson),
    );
    return {
      name: _0x162b21.replace(/[┌─⬟]/g, "").trim(),
      lines: _0x47502a
        .filter((_0x2fdeb4) => !_0x2fdeb4.startsWith("└"))
        .map((_0xe4bc14) => _0xe4bc14.replace(/^│\s?/, ""))
        .filter((_0x5f4f01) => _0x5f4f01.trim()),
      buttons: _0x1e3206,
      commands: _0x1e3206.map((_0x1ad3e9) => _0x27bdc8(_0x1ad3e9.id)),
    };
  });
  const _0x5277d3 = _0x4f86f1.flatMap((_0x2e0b7f) => _0x2e0b7f.buttons);
  const _0x1ec5a5 = [
    _0x539e87,
    ..._0x4f86f1.map((_0x204f20) =>
      [`*${_0x204f20.name}*`, ..._0x204f20.lines].join("\n"),
    ),
  ].join("\n\n");
  if (_0xe04d01 === "button") {
    if (_0x1ec5a5.length > 255) {
      await _0x542814.sendMessage(_0x20f031, {
        text: _0x1ec5a5,
      });
    }
    const _0x1cb939 = _0x5277d3.map((_0x18e633) => ({
      id: _0x18e633.id,
      text: _0x18e633.display_text,
    }));
    for (let _0x1cd871 = 0; _0x1cd871 < _0x1cb939.length; _0x1cd871 += 12) {
      await sendPollButtons(
        _0x542814,
        _0x20f031,
        _0x1cb939.slice(_0x1cd871, _0x1cd871 + 12),
        _0x1ec5a5.length > 255 ? _0x539e87 : _0x1ec5a5,
      );
    }
    return;
  }
  if (["list", "dashboard", "tap"].includes(_0xe04d01)) {
    const _0x508080 = await prepareImage(_0x542814, CONFIG.MENU_IMAGE);
    const _0x5b9571 =
      _0xe04d01 === "dashboard"
        ? _0x4dc6de.flatMap((_0x37851a) => _0x37851a.buttons || [])
        : [
            {
              name: "single_select",
              buttonParamsJson: JSON.stringify({
                title: "📂 Options",
                sections: _0x4f86f1
                  .filter((_0x268458) => _0x268458.buttons.length)
                  .map((_0x3b36fc) => ({
                    title: _0x3b36fc.name,
                    rows: _0x3b36fc.buttons.map((_0x5ec547) => ({
                      id: _0x5ec547.id,
                      title: _0x5ec547.display_text,
                    })),
                  })),
              }),
            },
          ];
    return sendInteractive(
      _0x542814,
      _0x20f031,
      _0x508080,
      _0x1ec5a5,
      _0x5b9571,
    );
  }
  const _0xb89726 =
    _0xe04d01 === "simple"
      ? [
          banner(),
          _0x539e87,
          ..._0x4f86f1.map((_0x46b9d8) =>
            box(_0x46b9d8.name, [
              ..._0x46b9d8.lines,
              ...cmds(
                _0x46b9d8.commands.map((_0x5dc96c) =>
                  _0x5dc96c.slice(dp().length),
                ),
              ),
            ]),
          ),
        ]
      : _0xe04d01 === "simple1"
        ? [
            "🤖 *RAHUL AI*",
            _0x539e87,
            ..._0x4f86f1.map((_0x21c4f2) =>
              [
                `*╭─〔 ${boldSans(_0x21c4f2.name)} 〕*`,
                ..._0x21c4f2.lines.map((_0x48696d) => `*│* ${_0x48696d}`),
                ..._0x21c4f2.commands.map(
                  (_0x230d62, _0x1cd2a3) =>
                    `*│* \`${String(_0x1cd2a3 + 1).padStart(2, "0")}\` ${_0x230d62}`,
                ),
                "*╰───────────◆*",
              ].join("\n"),
            ),
          ]
        : [
            _0x539e87,
            ..._0x4f86f1.map((_0x473a4f) =>
              [
                `┌──〔 ${_0x473a4f.name} 〕`,
                ..._0x473a4f.lines.map((_0x4ad4f2) => `│ ${_0x4ad4f2}`),
                ..._0x473a4f.commands.map((_0x5e7535) => `│ • ${_0x5e7535}`),
                "└──────────────◇",
              ].join("\n"),
            ),
          ];
  if (["canvas", "text", "list2"].includes(_0xe04d01)) {
    return _0x542814.sendMessage(_0x20f031, {
      text: [
        _0x1ec5a5,
        ..._0x4f86f1.map((_0x1b0113) => _0x1b0113.commands.join("\n")),
      ].join("\n\n"),
    });
  }
  return _0x542814.sendMessage(_0x20f031, {
    text: _0xb89726.join("\n\n"),
    themed: true,
  });
}
async function sendCarousel(
  _0x579290,
  _0x151f3b,
  _0xcd01e3,
  _0x5dc88e,
  _0x32d8ca,
) {
  const _0x208bc0 = currentMenuTheme();
  if (_0x208bc0 !== "card") {
    return sendThemedCards(
      _0x579290,
      _0x151f3b,
      _0x208bc0,
      _0xcd01e3,
      _0x5dc88e,
    );
  }
  const _0x160016 = await cardImages(_0x579290, _0x5dc88e.length);
  if (_0x32d8ca) {
    _0x160016[0] = await prepareImage(_0x579290, _0x32d8ca).catch(
      () => _0x160016[0],
    );
  }
  const _0x27ae92 = {
    text: _0xcd01e3,
  };
  const _0x4f3b7f = proto.Message.fromObject({
    interactiveMessage: {
      body: _0x27ae92,
      carouselMessage: {
        messageVersion: 1,
        cards: _0x5dc88e.map((_0x4e37d2, _0x5aff5d) => ({
          header: {
            hasMediaAttachment: true,
            imageMessage: _0x160016[_0x5aff5d],
          },
          body: {
            text: _0x4e37d2.text,
          },
          footer: {
            text: `${smallCaps("powered by")}
${smallCaps(CONFIG.OWNER_NAME)}`,
          },
          nativeFlowMessage: {
            buttons: _0x4e37d2.buttons || [],
          },
        })),
      },
    },
  });
  const _0x3556b7 = {
    additionalNodes: NATIVE_FLOW_NODES,
  };
  await _0x579290.relayMessage(_0x151f3b, _0x4f3b7f, _0x3556b7);
}
async function sendCarouselMenu(_0xbe7a20, _0x3e26a1) {
  try {
    await sendCarousel(
      _0xbe7a20,
      _0x3e26a1,
      smallCaps(CONFIG.BOT_NAME),
      singleMenuCards().map(([_0x4f8c40, _0x3a6354]) => ({
        text: menu2CardText(_0x4f8c40, _0x3a6354),
      })),
    );
  } catch (_0x12f9c2) {
    console.log("[MENU] Carousel failed:", _0x12f9c2?.message || _0x12f9c2);
    const _0x28dc6a = singleMenuCards()
      .map(([_0x150214, _0x4b42b7]) => menu2CardText(_0x150214, _0x4b42b7))
      .join("\n\n");
    const _0x2aa79b = {
      text: _0x28dc6a,
    };
    await _0xbe7a20.sendMessage(_0x3e26a1, _0x2aa79b);
  }
}
function quickButton(_0x5bce06, _0x5ac0cb) {
  const _0x30ca12 = _0x5ac0cb.startsWith("toggle_")
    ? _0x5ac0cb
    : `${CONFIG.PREFIX}${_0x5ac0cb}`;
  const _0xb37c77 = {
    display_text: _0x5bce06,
    id: _0x30ca12,
  };
  return {
    name: "quick_reply",
    buttonParamsJson: JSON.stringify(_0xb37c77),
  };
}
async function sendSettingsCards(_0xd7a0f2, _0x129a31, _0x42d598) {
  const _0x5beb38 = (_0x325286) => (_0x325286 ? "🟢 ON" : "🔴 OFF");
  const _0x47af66 = (_0x32afd3) =>
    TOGGLES.find(([_0x4f5063]) => _0x4f5063 === _0x32afd3)[1];
  const _0x5cd287 = (_0x2b72da, _0x307ac1) => ({
    text: [
      `┌───⬟ ${smallCaps(_0x2b72da)} ⬟───`,
      "",
      ..._0x307ac1.map(
        (_0x1be38b) =>
          `│ ${_0x47af66(_0x1be38b)} : ${_0x5beb38(settings[_0x1be38b])}`,
      ),
      "",
      "└────────────────⬟",
    ].join("\n"),
    buttons: _0x307ac1.map((_0x4cff2b) =>
      quickButton(
        `${_0x47af66(_0x4cff2b)} ${settings[_0x4cff2b] ? "turn OFF" : "turn ON"}`,
        `toggle_${_0x4cff2b}`,
      ),
    ),
  });
  const _0x6d2c97 = settings.mode === "public" ? "private" : "public";
  const _0x34eb91 = settings.menuImageMode === "default" ? "multi" : "default";
  await sendCarousel(
    _0xd7a0f2,
    _0x129a31,
    `${
      _0x42d598
        ? `✅ ${_0x42d598}

`
        : ""
    }⚙️ ${CONFIG.BOT_NAME} Settings — swipe ➡️`,
    [
      _0x5cd287("status", ["autostatusview", "alwaysonline", "autoreact"]),
      _0x5cd287("media", ["autovv", "autoread"]),
      _0x5cd287("chat", ["noprefix", "chatbot", "autoupdate"]),
      _0x5cd287("ping", ["autoping"]),
      {
        text: [
          `┌───⬟ ${smallCaps("mode and menu")} ⬟───`,
          "",
          `│ 📶 Mode : ${settings.mode.toUpperCase()}`,
          `│ 📊 MenuTable : ${_0x5beb38(settings.menutable)}`,
          `│ 🖼️ MenuImg : ${settings.menuImageMode.toUpperCase()}`,
          "",
          "└────────────────⬟",
        ].join("\n"),
        buttons: [
          quickButton(`📶 Mode ${_0x6d2c97}`, `mode ${_0x6d2c97}`),
          quickButton(
            `📊 Table ${settings.menutable ? "OFF" : "ON"}`,
            `menutable ${settings.menutable ? "off" : "on"}`,
          ),
          quickButton(`🖼️ Img ${_0x34eb91}`, `menuimg ${_0x34eb91}`),
        ],
      },
    ],
  );
}
async function sendUpdateCards(_0x4f303b, _0x3e646e, _0x8078f5, _0x3711c2) {
  const _0x144f54 =
    _0x3711c2 === "new"
      ? "🆕 Update available"
      : _0x3711c2 === "updated"
        ? "✅ Update completed"
        : "✅ RAHUL AI is up to date";
  const _0x5697b0 = BOT_RELEASE;
  const _0x301b80 = String(_0x8078f5?.message || "").trim();
  const _0x5447cf = [_0x144f54, `🤖 ${CONFIG.BOT_NAME} | ${_0x5697b0}`];
  if (_0x301b80 && _0x3711c2 === "new") {
    _0x5447cf.push(_0x301b80.slice(0, 180));
  }
  if (_0x3711c2 === "new") {
    _0x5447cf.push(`Use ${CONFIG.PREFIX}update now to install.`);
  }
  await _0x4f303b.sendMessage(_0x3e646e, {
    text: _0x5447cf.join("\n"),
  });
}
function buildListCmd() {
  const _0x52f5f4 = [
    "🏠",
    "📥",
    "🔎",
    "🔄",
    "🛠️",
    "🎉",
    "⚙️",
    "🤖",
    "📡",
    "🔗",
  ];
  let _0xf39f6a = 0;
  const _0xf41168 = singleMenuCards().map(([_0x38debe, _0x2b867e], _0x1f211b) =>
    [
      `*╭─〔 ${_0x52f5f4[_0x1f211b]} ${boldSans(_0x38debe)} 〕*`,
      ..._0x2b867e.map(
        (_0x139cca) =>
          `*│* \`${String(++_0xf39f6a).padStart(2, "0")}\` ${dp()}${_0x139cca}`,
      ),
      "*╰───────────◆*",
    ].join("\n"),
  );
  return [
    `📜 *${CONFIG.BOT_NAME} COMMAND LIST*`,
    ..._0xf41168,
    `_Total: ${_0xf39f6a} commands_`,
  ].join("\n\n");
}
function buildListCmd2() {
  const _0x2bb9f9 = [
    "🏠",
    "📥",
    "🔎",
    "🔄",
    "🛠️",
    "🎉",
    "⚙️",
    "🤖",
    "📡",
    "🔗",
  ];
  let _0x3b0c00 = 0;
  const _0x4a6be5 = singleMenuCards().map(([_0x2c9bac, _0x334c24], _0x17747b) =>
    [
      `┌──〔 ${_0x2bb9f9[_0x17747b] || "📌"} ${_0x2c9bac} 〕`,
      ..._0x334c24.map(
        (_0x2b692f) =>
          `│ ${String(++_0x3b0c00).padStart(2, "0")} • ${dp()}${_0x2b692f}`,
      ),
      "└──────────────◇",
    ].join("\n"),
  );
  return [
    `📜 *${CONFIG.BOT_NAME} | LIST 2*`,
    ..._0x4a6be5,
    `_Total: ${_0x3b0c00} commands_`,
  ].join("\n\n");
}
const NATIVE_FLOW_NODES = [
  {
    tag: "biz",
    attrs: {},
    content: [
      {
        tag: "interactive",
        attrs: {
          type: "native_flow",
          v: "1",
        },
        content: [
          {
            tag: "native_flow",
            attrs: {
              v: "9",
              name: "mixed",
            },
          },
        ],
      },
    ],
  },
];
function allCategories() {
  const _0x2d4e54 = [
    "🏠",
    "📥",
    "🔎",
    "🔄",
    "🛠️",
    "🎉",
    "⚙️",
    "🤖",
    "📡",
    "🔗",
  ];
  return singleMenuCards().map(([_0x23fcf3, _0x363843], _0x5839fc) => ({
    title: _0x23fcf3,
    emoji: _0x2d4e54[_0x5839fc],
    list: _0x363843,
  }));
}
function boldSans(_0x249f4c) {
  return String(_0x249f4c).replace(/[A-Z0-9]/g, (_0x568eba) =>
    String.fromCodePoint(
      _0x568eba >= "A"
        ? 120276 + _0x568eba.charCodeAt(0) - 65
        : 120812 + Number(_0x568eba),
    ),
  );
}
async function sendMenu2List(_0x47a8f6, _0x3ccd50, _0x3060e7) {
  const _0x246ceb = allCategories();
  const _0x366217 = _0x246ceb.reduce(
    (_0x5d18c2, _0xb6be0b) => _0x5d18c2 + _0xb6be0b.list.length,
    0,
  );
  const _0x29e625 = [
    `╔═══❰ ⚡ ${boldSans(CONFIG.BOT_NAME.toUpperCase())} ⚡ ❱═══╗`,
    `┃ 👤 User   : ${_0x3060e7}`,
    `┃ 👑 Owner  : ${CONFIG.OWNER_NAME}`,
    `┃ ⏱ Uptime : ${formatUptime(Date.now() - startTime)}`,
    `┃ 📶 Mode   : ${settings.mode.toUpperCase()}`,
    `┃ 📦 Total  : ${_0x366217}`,
    "╚════════════════════╝",
    "",
    ..._0x246ceb.map(
      (_0x151f39, _0x2cc2f9) =>
        `${_0x151f39.emoji} ${boldSans(String(_0x2cc2f9 + 1).padStart(2, "0"))} │ ${_0x151f39.title} (${_0x151f39.list.length})`,
    ),
    "",
    "👉 Tap a button below",
  ].join("\n");
  try {
    const _0x19eeb7 = {
      url: CONFIG.MENU_IMAGE,
    };
    const _0xda0d3e = {
      image: _0x19eeb7,
    };
    const _0x2f25ee = {
      upload: _0x47a8f6.waUploadToServer,
    };
    const { imageMessage: _0x5b9032 } = await prepareWAMessageMedia(
      _0xda0d3e,
      _0x2f25ee,
    );
    const _0x1c33e0 = _0x246ceb.map((_0x16a4e9, _0x1248be) => ({
      id: `${CONFIG.PREFIX}cat ${_0x1248be + 1}`,
      title: `${_0x16a4e9.emoji} ${_0x16a4e9.title}`,
      description: `${_0x16a4e9.list.length} commands`,
    }));
    const _0x5c8d24 = (_0x3e6156, _0x21e263) => ({
      name: "quick_reply",
      buttonParamsJson: JSON.stringify({
        display_text: _0x3e6156,
        id: `${CONFIG.PREFIX}${_0x21e263}`,
      }),
    });
    const _0x1ec74e = {
      hasMediaAttachment: true,
      imageMessage: _0x5b9032,
    };
    const _0x57111f = {
      text: _0x29e625,
    };
    const _0x274464 = proto.Message.fromObject({
      interactiveMessage: {
        header: _0x1ec74e,
        body: _0x57111f,
        footer: {
          text: `${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)}`,
        },
        nativeFlowMessage: {
          buttons: [
            {
              name: "single_select",
              buttonParamsJson: JSON.stringify({
                title: "📂 Category",
                sections: [
                  {
                    title: "COMMAND CATEGORIES",
                    rows: _0x1c33e0,
                  },
                ],
              }),
            },
            _0x5c8d24("🏓 Ping", "ping"),
            _0x5c8d24("⚙️ Settings", "settings"),
          ],
        },
      },
    });
    const _0x3a499d = {
      additionalNodes: NATIVE_FLOW_NODES,
    };
    await _0x47a8f6.relayMessage(_0x3ccd50, _0x274464, _0x3a499d);
  } catch (_0x5466c2) {
    console.log("[MENU2] List menu failed:", _0x5466c2?.message || _0x5466c2);
    try {
      const _0x288b32 = {
        url: CONFIG.MENU_IMAGE,
      };
      const _0x3bd56e = {
        image: _0x288b32,
        caption: _0x29e625,
      };
      await _0x47a8f6.sendMessage(_0x3ccd50, _0x3bd56e);
    } catch {
      const _0x153905 = {
        text: _0x29e625,
      };
      await _0x47a8f6.sendMessage(_0x3ccd50, _0x153905);
    }
  }
}
async function sendMenu2Dash(_0x326c61, _0x4d5299, _0x4141ce) {
  const _0x2fefd8 = allCategories();
  const _0x5dc097 = _0x2fefd8.reduce(
    (_0x3b88ba, _0x24ae78) => _0x3b88ba + _0x24ae78.list.length,
    0,
  );
  const _0x206187 = [
    "╭━━━━━━━━━━━━━━━━━╮",
    `     ⚡ *${boldSans(CONFIG.BOT_NAME.toUpperCase())}* ⚡`,
    "╰━━━━━━━━━━━━━━━━━╯",
    "",
    `👋 Hello *${_0x4141ce}*`,
    "```",
    `OWNER  : ${CONFIG.OWNER_NAME}`,
    `UPTIME : ${formatUptime(Date.now() - startTime)}`,
    `MODE   : ${settings.mode.toUpperCase()}`,
    `CMDS   : ${_0x5dc097}`,
    "```",
    ..._0x2fefd8.flatMap((_0xe5d0a2) => [
      `${_0xe5d0a2.emoji} *${boldSans(_0xe5d0a2.title)}*`,
      `> ${_0xe5d0a2.list.map((_0x3a095a) => `${dp()}${_0x3a095a}`).join("  •  ")}`,
      "",
    ]),
    `✦ ${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)} ✦`,
  ].join("\n");
  try {
    const _0x1a269e = await prepareImage(
      _0x326c61,
      settings.menuImageMode === "default" ? CONFIG.MENU_IMAGE : CARD_IMAGES[0],
    );
    const _0x3361cd = _0x2fefd8.map((_0x94642e, _0xe7dd9c) => ({
      id: `${CONFIG.PREFIX}cat ${_0xe7dd9c + 1}`,
      title: `${_0x94642e.emoji} ${_0x94642e.title}`,
      description: `${_0x94642e.list.length} commands`,
    }));
    const _0x303c81 = {
      hasMediaAttachment: true,
      imageMessage: _0x1a269e,
    };
    const _0x1e6779 = {
      text: _0x206187,
    };
    const _0x125829 = proto.Message.fromObject({
      interactiveMessage: {
        header: _0x303c81,
        body: _0x1e6779,
        footer: {
          text: `${smallCaps("tap below")} 👇`,
        },
        nativeFlowMessage: {
          buttons: [
            {
              name: "single_select",
              buttonParamsJson: JSON.stringify({
                title: "📂 Category",
                sections: [
                  {
                    title: "COMMAND CATEGORIES",
                    rows: _0x3361cd,
                  },
                ],
              }),
            },
            quickButton("⚙️ Settings", "settings"),
            quickButton("📜 List", "listcmd"),
            {
              name: "cta_url",
              buttonParamsJson: JSON.stringify({
                display_text: "💻 Repo",
                url: `https://github.com/${CONFIG.GITHUB_REPO}`,
              }),
            },
          ],
        },
      },
    });
    const _0x2d3020 = {
      additionalNodes: NATIVE_FLOW_NODES,
    };
    await _0x326c61.relayMessage(_0x4d5299, _0x125829, _0x2d3020);
  } catch (_0x3910e4) {
    console.log("[MENU2] Dashboard failed:", _0x3910e4?.message || _0x3910e4);
    try {
      const _0xd3f8f9 = {
        url: CONFIG.MENU_IMAGE,
      };
      const _0x4aa9a1 = {
        image: _0xd3f8f9,
        caption: _0x206187,
      };
      await _0x326c61.sendMessage(_0x4d5299, _0x4aa9a1);
    } catch {
      const _0xb1d142 = {
        text: _0x206187,
      };
      await _0x326c61.sendMessage(_0x4d5299, _0xb1d142);
    }
  }
}
async function sendMenu3(_0x5c5fb9, _0x189e58, _0x2c1a33) {
  const _0x3076a1 = allCategories();
  const _0x304dd7 = (_0x2f86ca) => {
    if (/[<=]/.test(_0x2f86ca) || _0x2f86ca === "clear") {
      return [];
    }
    const [_0x519333, _0x5bb020] = _0x2f86ca.split(" ");
    if (_0x5bb020?.includes("/")) {
      return _0x5bb020
        .split("/")
        .map((_0x4cbf17) => `${_0x519333} ${_0x4cbf17}`);
    } else {
      return [_0x2f86ca];
    }
  };
  const _0x2cab63 = (_0x34509b, _0x5c5807) => ({
    name: "single_select",
    buttonParamsJson: JSON.stringify({
      title: _0x34509b,
      sections: _0x3076a1
        .filter((_0x50d951) => _0x5c5807.includes(_0x50d951.title))
        .map((_0x3ab5a4) => ({
          title: `${_0x3ab5a4.emoji} ${_0x3ab5a4.title}`,
          rows: _0x3ab5a4.list.flatMap(_0x304dd7).map((_0x15c915) => ({
            id: `${CONFIG.PREFIX}${_0x15c915}`,
            title: `${dp()}${_0x15c915}`,
          })),
        })),
    }),
  });
  const _0x5df155 = [
    `『 ⚡ *${boldSans(CONFIG.BOT_NAME.toUpperCase())}* ⚡ 』`,
    "_Tap a button, pick a command, it runs instantly_",
    "",
    `👤 *${_0x2c1a33}*`,
    `👑 ${CONFIG.OWNER_NAME}`,
    `⏱ ${formatUptime(Date.now() - startTime)}   📶 ${settings.mode.toUpperCase()}`,
    "",
    ..._0x3076a1.map(
      (_0x2c5bc8) =>
        `${_0x2c5bc8.emoji} ${boldSans(_0x2c5bc8.title)} ▸ *${_0x2c5bc8.list.length}*`,
    ),
  ].join("\n");
  try {
    const _0x581393 = await prepareImage(
      _0x5c5fb9,
      settings.menuImageMode === "default" ? CONFIG.MENU_IMAGE : CARD_IMAGES[2],
    );
    await sendInteractive(_0x5c5fb9, _0x189e58, _0x581393, _0x5df155, [
      _0x2cab63("📥 Media & Search", ["DOWNLOAD", "SEARCH & AI", "CONVERT"]),
      _0x2cab63("🎉 Tools & Fun", ["MAIN", "TOOLS", "FUN", "CONNECT"]),
      _0x2cab63("⚙️ Settings & System", ["SETTINGS", "AUTO", "SYSTEM"]),
      {
        name: "cta_url",
        buttonParamsJson: JSON.stringify({
          display_text: "💻 Repo",
          url: `https://github.com/${CONFIG.GITHUB_REPO}`,
        }),
      },
    ]);
  } catch (_0x1acb47) {
    console.log("[MENU3] Failed:", _0x1acb47?.message || _0x1acb47);
    await _0x5c5fb9.sendMessage(_0x189e58, {
      text: `${_0x5df155}

${buildListCmd()}`,
    });
  }
}
async function sendInteractive(
  _0x277288,
  _0x35eb71,
  _0x497f96,
  _0x4c7ad7,
  _0x2f5f20,
) {
  const _0x18aafa = {
    hasMediaAttachment: true,
    imageMessage: _0x497f96,
  };
  const _0x59c90a = {
    text: _0x4c7ad7,
  };
  const _0x14d44f = {
    buttons: _0x2f5f20,
  };
  const _0x30f794 = proto.Message.fromObject({
    interactiveMessage: {
      header: _0x18aafa,
      body: _0x59c90a,
      footer: {
        text: `${smallCaps("powered by")} ${smallCaps(CONFIG.OWNER_NAME)}`,
      },
      nativeFlowMessage: _0x14d44f,
    },
  });
  const _0x1e2ed0 = {
    additionalNodes: NATIVE_FLOW_NODES,
  };
  await _0x277288.relayMessage(_0x35eb71, _0x30f794, _0x1e2ed0);
}
const PING_STYLES = [
  (_0x938936) => `⚡ ${_0x938936.bot} PONG ⚡

🚀 Speed : ${_0x938936.ms}ms
⏱ Uptime : ${_0x938936.up}`,
  (_0x2ec77d) => `╭───〔 🏓 PING 〕
│ ${_0x2ec77d.bot}
│ ${_0x2ec77d.ms} ms
│ ${_0x2ec77d.up}
╰───────────◆`,
  (_0x1c9bc5) => `▰▰▰▰▰▰▰▱ ${_0x1c9bc5.ms}ms

📶 Signal strong
🤖 ${_0x1c9bc5.bot} is ready`,
  (_0x3fdac9) => `🛰️ SATELLITE LINK

📡 Latency » ${_0x3fdac9.ms}ms
🔋 Online » ${_0x3fdac9.up}`,
  (_0x16138b) => `『 ${boldSans(_0x16138b.bot.toUpperCase())} 』

💨 Response in ${_0x16138b.ms} milliseconds`,
  (_0x2ecac2) => `🔥 TURBO MODE

🏎️ ${_0x2ecac2.ms}ms
🧠 RAM ${_0x2ecac2.ram} MB`,
];
let pingIndex = 0;
const SHORT_PING_STYLES = [
  (_0x511d6c) => `⚡ Pong! ${_0x511d6c.ms}ms`,
  (_0x34e329) => `🚀 ${_0x34e329.ms}ms`,
  (_0x3a7193) => `🏓 ${_0x3a7193.bot} | ${_0x3a7193.ms}ms`,
  (_0x538eee) => `📶 ${_0x538eee.ms}ms | ⏱ ${_0x538eee.up}`,
];
function cardBox(_0x67ab67, _0x508213) {
  return [
    `┌───⬟ ${smallCaps(_0x67ab67)} ⬟───`,
    "",
    ..._0x508213.map((_0x17d37a) => (_0x17d37a ? `│ ${_0x17d37a}` : "│")),
    "",
    "└────────────────⬟",
  ].join("\n");
}
async function sendPing(_0xe28598, _0x11e43f, _0x8f45a7, _0xe755c3 = false) {
  const _0x19a926 = {
    bot: CONFIG.BOT_NAME,
    ms: _0x8f45a7,
    up: formatUptime(Date.now() - startTime),
    ram: (process.memoryUsage().rss / 1024 / 1024).toFixed(1),
  };
  let _0x353618;
  if (settings.autoping) {
    _0x353618 = PING_STYLES[pingIndex++ % PING_STYLES.length](_0x19a926);
  } else {
    _0x353618 = String(settings.pingStyle || "⚡ {bot} Pong! | {ms}ms")
      .replace(/\{bot\}/gi, _0x19a926.bot)
      .replace(/\{ms\}/gi, String(_0x8f45a7))
      .replace(/\{uptime\}/gi, _0x19a926.up);
  }
  const _0x3e34b7 = settings.autoping ? "off" : "on";
  if (!_0xe755c3) {
    const _0x203ef7 = settings.autoping
      ? SHORT_PING_STYLES[pingIndex % SHORT_PING_STYLES.length](_0x19a926)
      : _0x353618;
    const _0xeff7d5 = {
      text: _0x203ef7,
    };
    await _0xe28598.sendMessage(_0x11e43f, _0xeff7d5);
    return;
  }
  try {
    await sendCarousel(_0xe28598, _0x11e43f, smallCaps(CONFIG.BOT_NAME), [
      {
        text: cardBox("ping", _0x353618.split("\n")),
        buttons: [
          quickButton("🏓 Ping again", "ping"),
          quickButton(
            `🔁 AutoPing ${_0x3e34b7.toUpperCase()}`,
            `autoping ${_0x3e34b7}`,
          ),
        ],
      },
      {
        text: cardBox("system", [
          `💾 RAM : ${_0x19a926.ram} MB`,
          `⏱ Uptime : ${_0x19a926.up}`,
          `📶 Mode : ${settings.mode.toUpperCase()}`,
        ]),
        buttons: [quickButton("📋 Menu", "menu")],
      },
    ]);
  } catch (_0x39225d) {
    console.log("[PING] Card failed:", _0x39225d?.message || _0x39225d);
    const _0x322ba2 = {
      text: _0x353618,
    };
    await _0xe28598.sendMessage(_0x11e43f, _0x322ba2);
  }
}
async function sendAlive(_0xbb513d, _0x537526, _0x2ae645) {
  const _0x35da1c = (_0x1bdecc) => (_0x1bdecc ? "ON" : "OFF");
  const _0x48358d = [
    `💚 ${CONFIG.BOT_NAME} IS ALIVE`,
    `👑 Owner : ${CONFIG.OWNER_NAME}`,
    `⏱ Uptime : ${formatUptime(Date.now() - startTime)}`,
    `📶 Mode : ${settings.mode.toUpperCase()}`,
  ];
  const _0x44e331 = [
    `🔓 NoPrefix : ${_0x35da1c(settings.noprefix)}`,
    `🤖 Chatbot : ${_0x35da1c(settings.chatbot)}`,
    `👁️ AutoVV : ${_0x35da1c(settings.autovv)}`,
    `🏓 AutoPing : ${_0x35da1c(settings.autoping)}`,
  ];
  try {
    await sendCarousel(
      _0xbb513d,
      _0x537526,
      smallCaps(CONFIG.BOT_NAME),
      [
        {
          text: cardBox("alive", _0x48358d),
          buttons: [
            quickButton("📋 Menu", "menu"),
            quickButton("🏓 Ping", "ping"),
          ],
        },
        {
          text: cardBox("features", _0x44e331),
          buttons: [quickButton("⚙️ Settings", "settings")],
        },
      ],
      CONFIG.ALIVE_IMAGE,
    );
  } catch (_0x2bc6c5) {
    console.log("[ALIVE] Card failed:", _0x2bc6c5?.message || _0x2bc6c5);
    const _0x4d7ea6 = {
      quoted: _0x2ae645,
    };
    await _0xbb513d.sendMessage(
      _0x537526,
      {
        text: [..._0x48358d, ..._0x44e331].join("\n"),
      },
      _0x4d7ea6,
    );
  }
}
function menuTitle(_0x3dd663) {
  const _0x49e523 = {
    1: "🏠 Main Menu",
    2: "🎵 Media Commands",
  }[_0x3dd663];
  return `⚡ ${CONFIG.BOT_NAME} ⚡
${_0x49e523}
📶 ${settings.mode.toUpperCase()} · ⏱ ${formatUptime(Date.now() - startTime)}
👇 Tap here`;
}
async function sendSettings(_0x282ed1, _0x4d25b8, _0xba8edb, _0x592476 = "") {
  {
    try {
      return await sendSettingsCards(_0x282ed1, _0x4d25b8, _0x592476);
    } catch (_0x562f98) {
      console.log("[SETTINGS] Cards failed:", _0x562f98?.message || _0x562f98);
    }
  }
  await buttonJs.send(_0x282ed1, _0x4d25b8, _0xba8edb, {
    title: `${
      _0x592476
        ? `✅ ${_0x592476}

`
        : ""
    }⚙️ ${CONFIG.BOT_NAME} Settings
👇 Tap to turn ON/OFF`,
    text:
      (_0x592476
        ? `✅ ${_0x592476}

`
        : "") + buildSettingsText(),
    buttons: buttonJs.buildSettingsButtons(settings),
  });
}
function buildSettingsText() {
  const _0x20e747 = (_0x350d52) => (_0x350d52 ? "🟢 ON" : "🔴 OFF");
  return [
    banner(),
    box("STATUS", [
      `🤖 Bot : *${CONFIG.BOT_NAME}*`,
      `👑 Owner : *${CONFIG.OWNER_NAME}*`,
      `📶 Mode : *${settings.mode.toUpperCase()}*`,
      `🔤 Prefix : *${CONFIG.PREFIX}*`,
    ]),
    box(
      "TOGGLES",
      TOGGLES.map(
        ([_0x2c5030, _0xae75bb]) =>
          `${_0xae75bb} : *${_0x20e747(settings[_0x2c5030])}*`,
      ),
    ),
  ].join("\n\n");
}
const replyContext = new AsyncLocalStorage();
const UNTHEMED_COMMANDS = new Set([
  "backup",
  "menu",
  "menu2",
  "menu3",
  "menulist",
  "menutable",
  "allcmd",
  "listcmd",
  "list2",
  "pair",
  "rahulai",
  "play",
  "ytplay",
  "ytmp3",
]);
function plainLines(_0x14ee95) {
  const _0x24abb2 = _0x14ee95
    .split("\n")
    .filter(
      (_0x5f7d5c) => !/^[\s*]*[┌└╭╰╔╚├][─━═┄\s*⬟◇┐┘╮╯╗╝┤]*$/.test(_0x5f7d5c),
    )
    .map((_0x321bfc) =>
      _0x321bfc
        .replace(/^\s*\*?[│┃║]\*?\s?/, "")
        .replace(/^\s*\*?[┌╭╔└╰╚][─━═┄]*\s*/, "")
        .replace(/\s*[─━═┄⬟◇┐╮╗]+\*?$/, ""),
    );
  return _0x24abb2.join("\n").trim().split("\n");
}
async function sendThemedReply(
  _0x5cccc7,
  _0x562692,
  _0x2a11e8,
  _0xb06d59,
  _0x426797,
  _0x31f22c,
) {
  const _0x486946 = currentMenuTheme();
  const _0x369470 = _0x2a11e8.toUpperCase();
  const _0x4b9860 = plainLines(_0x426797.text);
  const _0x4e871e = _0x4b9860.join("\n");
  const _0x5c71a1 = {
    simple: `*${_0x369470}*

${_0x4e871e}`,
    simple1: [
      `*╭─〔 ${boldSans(_0x369470)} 〕*`,
      ..._0x4b9860.map((_0x4dffe5) => `*│* ${_0x4dffe5}`),
      "*╰──────────────*",
    ].join("\n"),
    list2: [
      `┌──〔 📌 ${_0x369470} 〕`,
      ..._0x4b9860.map((_0x194c77) => `│ ${_0x194c77}`),
      "└──────────────◇",
    ].join("\n"),
  };
  const _0xbd2a23 = () =>
    _0x562692(
      _0xb06d59,
      {
        ..._0x426797,
        text:
          _0x5c71a1[_0x486946] ||
          `*${_0x369470}*

${_0x4e871e}`,
      },
      _0x31f22c,
    );
  if (_0x5c71a1[_0x486946] || _0x426797.edit || _0x426797.mentions) {
    return _0xbd2a23();
  }
  try {
    if (_0x486946 === "canvas") {
      const _0x200d14 = _0x1af6c2.randomBytes(10).toString("hex").toUpperCase();
      const _0x2a766f = buildTableMessage("", null);
      const _0x275d3e = {
        items: [_0x369470],
        isHeading: true,
      };
      const _0x1bc344 = [
        _0x275d3e,
        ..._0x4b9860
          .filter((_0x35230d) => _0x35230d.trim())
          .map((_0x4d0dbf) => ({
            items: [_0x4d0dbf.replace(/[*_`]/g, "")],
          })),
      ];
      const _0x582382 = {
        title: _0x369470,
        rows: _0x1bc344,
      };
      const _0x3aff74 = {
        messageType: 4,
        tableMetadata: _0x582382,
      };
      _0x2a766f.botForwardedMessage.message.richResponseMessage.submessages = [
        {
          messageType: 2,
          messageText: `# ${CONFIG.BOT_NAME}`,
        },
        _0x3aff74,
      ];
      const _0x31f634 = {
        messageId: _0x200d14,
      };
      await _0x5cccc7.relayMessage(_0xb06d59, _0x2a766f, _0x31f634);
      const _0x6fca96 = {
        remoteJid: _0xb06d59,
        id: _0x200d14,
        fromMe: true,
      };
      const _0x42732a = {
        key: _0x6fca96,
      };
      return _0x42732a;
    }
    const _0x4a893d = `*${_0x369470}*

${_0x4e871e}`;
    const _0x436672 = CONFIG.PREFIX;
    if (_0x486946 === "button") {
      if (_0x4a893d.length > 255) {
        await _0x562692(
          _0xb06d59,
          {
            text: _0x4a893d,
          },
          _0x31f22c,
        );
      }
      return await sendPollButtons(
        _0x5cccc7,
        _0xb06d59,
        [
          {
            id: `${_0x436672}menu`,
            text: "🏠 Menu",
          },
          {
            id: `${_0x436672}settings`,
            text: "⚙️ Settings",
          },
        ],
        _0x4a893d.length > 255 ? `⚡ ${_0x369470}` : _0x4a893d,
      );
    }
    const _0x5a12db =
      _0x486946 === "list"
        ? [
            {
              name: "single_select",
              buttonParamsJson: JSON.stringify({
                title: "📂 Options",
                sections: [
                  {
                    title: "Options",
                    rows: [
                      {
                        id: `${_0x436672}menu`,
                        title: "🏠 Menu",
                      },
                      {
                        id: `${_0x436672}settings`,
                        title: "⚙️ Settings",
                      },
                    ],
                  },
                ],
              }),
            },
          ]
        : [
            quickButton("🏠 Menu", "menu"),
            quickButton("⚙️ Settings", "settings"),
          ];
    return await sendInteractive(
      _0x5cccc7,
      _0xb06d59,
      await prepareImage(_0x5cccc7, CONFIG.MENU_IMAGE),
      _0x4a893d,
      _0x5a12db,
    );
  } catch (_0x24dad8) {
    console.log("[THEME]", _0x24dad8?.message || _0x24dad8);
    return _0xbd2a23();
  }
}
function enableThemedReplies(_0x2b7a4d) {
  if (_0x2b7a4d.themedReplies) {
    return;
  }
  _0x2b7a4d.themedReplies = true;
  const _0x2236a1 = _0x2b7a4d.sendMessage.bind(_0x2b7a4d);
  _0x2b7a4d.sendMessage = (_0x258bcb, _0xa9a733, _0x3d02d5) => {
    const _0x44e636 = replyContext.getStore();
    if (_0xa9a733?.themed) {
      const { themed: _0x54c1e5, ..._0xbef5eb } = _0xa9a733;
      return _0x2236a1(_0x258bcb, _0xbef5eb, _0x3d02d5);
    }
    if (
      !_0x44e636 ||
      typeof _0xa9a733?.text !== "string" ||
      _0xa9a733.text.includes("```")
    ) {
      return _0x2236a1(_0x258bcb, _0xa9a733, _0x3d02d5);
    }
    return sendThemedReply(
      _0x2b7a4d,
      _0x2236a1,
      _0x44e636,
      _0x258bcb,
      _0xa9a733,
      _0x3d02d5,
    );
  };
}
const COMMAND_REACTS = {
  play: "🎧",
  ytplay: "🎧",
  song: "🎵",
  music: "🎼",
  video: "🎬",
  yts2: "🔎",
  ytmp3: "🎙️",
  ytmp4: "📥",
  ymp4: "📥",
  fb: "📘",
  mp3: "🎶",
  menu: "📜",
  menu2: "📜",
  menu3: "📜",
  allcmd: "📜",
  menulist: "📜",
  listcmd: "📜",
  list2: "📜",
  ping: "🏓",
  ping2: "🛰️",
  ping3: "🚀",
  alive: "💚",
  uptime: "⏱️",
  settings: "⚙️",
  update: "🔄",
  restart: "♻️",
  sticker: "🖼️",
  toimg: "🖼️",
  image: "🖼️",
  logo: "🎨",
  weather: "🌦️",
  wiki: "📚",
  define: "📖",
  translate: "🌐",
  tr: "🌐",
  tts: "🗣️",
  calc: "🧮",
  qr: "🔳",
  short: "🔗",
  tourl: "☁️",
  upload: "☁️",
  geturl: "☁️",
  uguu: "☁️",
  quote: "💬",
  q: "💬",
  fact: "💡",
  joke: "😂",
  dice: "🎲",
  coin: "🪙",
  owner: "👑",
  pair: "🔑",
};
const commandReact = (_0x10f5ad) => COMMAND_REACTS[_0x10f5ad] || "⚡";
const AUTODL_HOSTS =
  /(^|\.)(instagram\.com|facebook\.com|fb\.watch|fb\.com|tiktok\.com|twitter\.com|x\.com|youtube\.com|youtu\.be)$/i;
function findSocialLink(_0x3d2490 = "") {
  for (const _0x3b00cc of _0x3d2490.match(/https?:\/\/[^\s]+/gi) || []) {
    const _0x3bcbd1 = _0x3b00cc.replace(/[)>\].,]+$/, "");
    try {
      const { hostname: _0x54c6a1 } = new URL(_0x3bcbd1);
      if (
        AUTODL_HOSTS.test(_0x54c6a1) &&
        (!isYouTube(_0x3bcbd1) || youtubeId(_0x3bcbd1))
      ) {
        return _0x3bcbd1;
      }
    } catch {}
  }
  return null;
}
function extractFirstUrl(_0xb8818d = "") {
  const _0x2273f0 = _0xb8818d.match(/https?:\/\/[^\s]+/i);
  if (_0x2273f0) {
    return _0x2273f0[0].replace(/[)>\].,]+$/, "");
  } else {
    return null;
  }
}
const isYouTube = (_0x1955f1) =>
  /^https?:\/\/([\w-]+\.)*(youtube\.com|youtu\.be)\//i.test(String(_0x1955f1));
const youtubeId = (_0x23dcac) =>
  String(_0x23dcac).match(
    /(?:youtu\.be\/|shorts\/|live\/|embed\/|[?&]v=)([\w-]{11})/,
  )?.[1] || "";
function youtubeWatchUrl(_0x41ea8d) {
  const _0x499275 = youtubeId(_0x41ea8d);
  if (_0x499275 && isYouTube(_0x41ea8d)) {
    return `https://www.youtube.com/watch?v=${_0x499275}`;
  } else {
    return _0x41ea8d;
  }
}
const sayanCache = new Map();
async function sayanInfo(_0x10c75c, _0x5ebf7d) {
  const _0x633ac0 = `${_0x10c75c}:${_0x5ebf7d}`;
  const _0x18093c = sayanCache.get(_0x633ac0);
  if (_0x18093c && Date.now() - _0x18093c.at < 120000) {
    return _0x18093c.data;
  }
  try {
    const _0x30de53 = await fetch(
      `${CONFIG.SAYAN_API_URL}/${_0x10c75c}?query=${encodeURIComponent(_0x5ebf7d)}`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "RAHUL-AI",
        },
        signal: AbortSignal.timeout(45000),
      },
    );
    if (!_0x30de53.ok) {
      throw new Error(`API HTTP ${_0x30de53.status}`);
    }
    const _0x329ce2 = await _0x30de53.json();
    if (_0x329ce2?.status !== "success" || !_0x329ce2.url) {
      throw new Error(
        String(_0x329ce2?.message || _0x329ce2?.error || "API gave no link"),
      );
    }
    sayanCache.set(_0x633ac0, {
      data: _0x329ce2,
      at: Date.now(),
    });
    if (sayanCache.size > 50) {
      sayanCache.delete(sayanCache.keys().next().value);
    }
    return _0x329ce2;
  } catch (_0x192134) {
    lastSayanError = `${_0x10c75c}: ${_0x192134?.message || _0x192134}`.slice(
      0,
      300,
    );
    console.log("[SAYAN]", lastSayanError);
    return null;
  }
}
async function abzDownload(_0x4407f5, _0x40b39d) {
  try {
    const _0x5ccc50 = await fetch(
      `${CONFIG.YTDL_API_URL}${encodeURIComponent(_0x4407f5)}`,
      {
        headers: {
          "User-Agent": "RAHUL-AI",
        },
        signal: AbortSignal.timeout(60000),
      },
    );
    if (!_0x5ccc50.ok) {
      throw new Error(`API HTTP ${_0x5ccc50.status}`);
    }
    const _0x12cddb = (
      _0x5ccc50.headers.get("content-type") || ""
    ).toLowerCase();
    let _0x56018c = [];
    let _0xa1b098 = [];
    let _0x5d10b7 = "";
    if (/^(video|audio)\/|octet-stream/.test(_0x12cddb)) {
      await _0x5ccc50.body?.cancel();
      const _0x1ad928 = `${CONFIG.YTDL_API_URL}${encodeURIComponent(_0x4407f5)}`;
      if (_0x12cddb.startsWith("audio/")) {
        _0xa1b098 = [_0x1ad928];
      } else {
        _0x56018c = [_0x1ad928];
      }
    } else {
      const _0x202e06 = await _0x5ccc50.text();
      let _0xe2ce0a = _0x202e06;
      try {
        _0xe2ce0a = JSON.parse(_0x202e06);
      } catch {}
      ({ video: _0x56018c, audio: _0xa1b098 } = collectSayanLinks(_0xe2ce0a));
      _0x5d10b7 =
        _0xe2ce0a?.title ||
        _0xe2ce0a?.result?.title ||
        _0xe2ce0a?.data?.title ||
        "";
      if (!_0x56018c.length && !_0xa1b098.length) {
        console.log("[YTDL API] no links:", _0x202e06.slice(0, 300));
      }
    }
    if (_0x40b39d === "audio") {
      for (const _0xc2ea80 of _0xa1b098.slice(0, 3)) {
        const _0x4acf1a = await downloadSayanMedia(_0xc2ea80, "audio");
        if (_0x4acf1a) {
          return {
            ..._0x4acf1a,
            title: _0x5d10b7,
          };
        }
      }
    }
    for (const _0x5a41bb of _0x56018c.slice(0, 3)) {
      const _0x38fdb6 = await downloadSayanMedia(_0x5a41bb, "video");
      if (!_0x38fdb6) {
        continue;
      }
      const _0x24f694 = {
        ..._0x38fdb6,
      };
      _0x24f694.title = _0x5d10b7;
      if (_0x40b39d === "video") {
        return _0x24f694;
      }
      const _0x4d82be = await audioFromVideo(_0x38fdb6.buffer);
      if (_0x4d82be) {
        return {
          ..._0x4d82be,
          isAudio: true,
          title: _0x5d10b7,
        };
      }
    }
    lastSayanError = "ytdl: no usable file";
  } catch (_0x3aed04) {
    lastSayanError = `ytdl: ${_0x3aed04?.message || _0x3aed04}`.slice(0, 300);
    console.log("[YTDL API]", lastSayanError);
  }
  return null;
}
async function sayanYouTube(
  _0x3d5804,
  _0x3f2022,
  _0x52676e = _0x3f2022 === "audio" ? ["play", "music"] : ["video"],
) {
  lastSayanError = "";
  const _0x218cd8 = isYouTube(_0x3d5804) ? youtubeId(_0x3d5804) : "";
  const _0x4e7d96 = [
    {
      q: _0x3d5804,
      strict: Boolean(_0x218cd8),
    },
  ];
  if (_0x218cd8) {
    _0x4e7d96[0].q = youtubeWatchUrl(_0x3d5804);
    const _0x34c37d = {
      q: _0x218cd8,
      strict: true,
    };
    _0x4e7d96.push(_0x34c37d);
    let _0x5197e9 = songTitles.get(_0x218cd8);
    if (!_0x5197e9) {
      try {
        const _0x4488cf = await fetch(
          `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(_0x4e7d96[0].q)}`,
          {
            signal: AbortSignal.timeout(8000),
          },
        );
        _0x5197e9 = _0x4488cf.ok ? (await _0x4488cf.json()).title : "";
      } catch {}
    }
    if (_0x5197e9) {
      _0x4e7d96.push({
        q: _0x5197e9,
        strict: false,
      });
    }
  }
  const _0x2d5ec0 = async (_0x5d4f19) => {
    if (!_0x5d4f19 || _0x3f2022 !== "video") {
      return _0x5d4f19;
    }
    const _0x334b45 = await toWhatsAppMp4(_0x5d4f19.buffer);
    if (_0x334b45) {
      return {
        ..._0x5d4f19,
        buffer: _0x334b45,
      };
    } else {
      return null;
    }
  };
  const _0x30d2d1 = async () => {
    let _0x5371a7 = _0x218cd8;
    let _0x4c0bce = "";
    if (!_0x5371a7) {
      const _0x30febc = await sayanInfo(_0x52676e[0], _0x3d5804);
      _0x5371a7 = _0x30febc?.videoId || "";
      _0x4c0bce = _0x30febc?.title || "";
    }
    if (!_0x5371a7) {
      return null;
    }
    const _0x23aaa2 = await _0x2d5ec0(
      await abzDownload(
        `https://www.youtube.com/watch?v=${_0x5371a7}`,
        _0x3f2022,
      ),
    );
    if (_0x23aaa2) {
      return {
        ..._0x23aaa2,
        title: _0x23aaa2.title || _0x4c0bce || songTitles.get(_0x5371a7),
        videoId: _0x5371a7,
      };
    } else {
      return null;
    }
  };
  if (_0x3f2022 === "video") {
    const _0x43fb1f = await _0x30d2d1();
    if (_0x43fb1f) {
      return _0x43fb1f;
    }
  }
  for (const _0x31f873 of _0x52676e) {
    for (const { q: _0x586665, strict: _0x3e93b5 } of _0x4e7d96) {
      const _0x152364 = await sayanInfo(_0x31f873, _0x586665);
      if (!_0x152364 || (_0x3e93b5 && _0x152364.videoId !== _0x218cd8)) {
        continue;
      }
      const _0x1f16d5 = await _0x2d5ec0(
        await downloadSayanMedia(_0x152364.url, _0x3f2022),
      );
      if (_0x1f16d5) {
        return {
          ..._0x1f16d5,
          title: _0x152364.title,
          videoId: _0x152364.videoId,
        };
      }
      sayanCache.delete(`${_0x31f873}:${_0x586665}`);
      lastSayanError = `${_0x31f873}: file download failed`;
    }
  }
  if (_0x3f2022 === "audio") {
    return _0x30d2d1();
  } else {
    return null;
  }
}
function hasVideoTrack(_0x2f7cb5) {
  if (!Buffer.isBuffer(_0x2f7cb5) || _0x2f7cb5.length <= 16384) {
    return false;
  }
  if (_0x2f7cb5[0] === 26 && _0x2f7cb5[1] === 69) {
    return true;
  }
  return (
    _0x2f7cb5.subarray(4, 8).toString("ascii") === "ftyp" &&
    _0x2f7cb5.includes("vide")
  );
}
function collectSayanLinks(_0x4ad756) {
  const _0x508e81 = {
    video: [],
    audio: [],
    image: [],
  };
  const _0x23591f = new Set();
  const _0x451701 = (_0x34398a, _0x608830 = "") => {
    if (typeof _0x34398a !== "string") {
      return;
    }
    const _0x28ee15 =
      _0x34398a.replace(/\\\//g, "/").match(/https?:\/\/[^\s"'<>]+/gi) || [];
    for (let _0x4b2c90 of _0x28ee15) {
      _0x4b2c90 = _0x4b2c90.replace(/[),.;\]}]+$/, "");
      if (!/^https?:\/\//i.test(_0x4b2c90) || _0x23591f.has(_0x4b2c90)) {
        continue;
      }
      const _0xb19822 = _0x608830.toLowerCase();
      const _0x3c69f8 = _0x4b2c90.toLowerCase();
      const _0x4a6dfe = /\.(jpe?g|png|webp|gif)(?:[?#]|$)/i.test(_0x3c69f8);
      const _0x3144da =
        /(thumbnail|thumb|avatar|profile|cover|poster|preview)/i.test(
          _0xb19822,
        );
      if (_0x3144da) {
        continue;
      }
      _0x23591f.add(_0x4b2c90);
      if (_0x4a6dfe) {
        _0x508e81.image.push(_0x4b2c90);
        continue;
      }
      const _0xab1854 =
        /(audio|mp3|music|sound|m4a|aac|ogg)/i.test(_0xb19822) ||
        /\.(mp3|m4a|aac|ogg|wav|flac)(?:[?#]|$)/i.test(_0x3c69f8);
      if (_0xab1854) {
        _0x508e81.audio.push(_0x4b2c90);
      } else {
        _0x508e81.video.push(_0x4b2c90);
      }
    }
  };
  const _0x3f6235 = (_0x497867, _0x4b977f = "", _0x1cc80c = 0) => {
    if (_0x1cc80c > 10 || _0x497867 == null) {
      return;
    }
    if (typeof _0x497867 === "string") {
      _0x451701(_0x497867, _0x4b977f);
      if (/^[\s]*[{[]/.test(_0x497867)) {
        try {
          _0x3f6235(JSON.parse(_0x497867), _0x4b977f, _0x1cc80c + 1);
        } catch {}
      }
      return;
    }
    if (Array.isArray(_0x497867)) {
      for (const _0x3d450e of _0x497867) {
        _0x3f6235(_0x3d450e, _0x4b977f, _0x1cc80c + 1);
      }
      return;
    }
    if (typeof _0x497867 === "object") {
      for (const [_0x50c2c0, _0x4bdb3c] of Object.entries(_0x497867)) {
        _0x3f6235(_0x4bdb3c, `${_0x4b977f}.${_0x50c2c0}`, _0x1cc80c + 1);
      }
    }
  };
  _0x3f6235(_0x4ad756);
  return _0x508e81;
}
async function downloadSayanMedia(_0x50adeb, _0x956e17 = "video") {
  try {
    const _0x144c4d = await fetch(_0x50adeb, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RAHUL-AI/1.0)",
        Accept: "*/*",
      },
      signal: AbortSignal.timeout(180000),
    });
    if (!_0x144c4d.ok) {
      throw new Error(`media HTTP ${_0x144c4d.status}`);
    }
    const _0x311562 = Number(_0x144c4d.headers.get("content-length") || 0);
    if (_0x311562 > 94371840) {
      await _0x144c4d.body?.cancel();
      throw new Error("media exceeds 90 MB limit");
    }
    const _0x55dbf3 = Buffer.from(await _0x144c4d.arrayBuffer());
    if (_0x55dbf3.length < 4096 || _0x55dbf3.length > 94371840) {
      return null;
    }
    if (_0x956e17 === "video") {
      if (hasVideoTrack(_0x55dbf3)) {
        return {
          buffer: _0x55dbf3,
          isAudio: false,
        };
      } else {
        return null;
      }
    }
    if (!isValidAudioBuffer(_0x55dbf3)) {
      return null;
    }
    if (
      _0x55dbf3.subarray(4, 8).toString("ascii") === "ftyp" &&
      !hasVideoTrack(_0x55dbf3)
    ) {
      const _0x4cfcac = {
        buffer: _0x55dbf3,
        mimetype: "audio/mp4",
        isAudio: true,
      };
      return _0x4cfcac;
    }
    if (
      _0x55dbf3.subarray(0, 3).toString("ascii") === "ID3" ||
      (_0x55dbf3[0] === 255 && (_0x55dbf3[1] & 224) === 224)
    ) {
      const _0x39e14d = {
        buffer: _0x55dbf3,
        mimetype: "audio/mpeg",
        isAudio: true,
      };
      return _0x39e14d;
    }
    const _0x2bf6cc = await transcodeToCleanMp3(_0x55dbf3).catch(() => null);
    if (_0x2bf6cc) {
      return {
        buffer: _0x2bf6cc,
        mimetype: "audio/mpeg",
        isAudio: true,
      };
    } else {
      return null;
    }
  } catch (_0x4d0a3b) {
    console.log(`[SAYAN MEDIA] ${_0x956e17}:`, _0x4d0a3b?.message || _0x4d0a3b);
    return null;
  }
}
async function downloadImage(_0x3fb206) {
  try {
    const _0x6c3adf = await fetch(_0x3fb206, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
      signal: AbortSignal.timeout(30000),
    });
    if (
      !_0x6c3adf.ok ||
      !(_0x6c3adf.headers.get("content-type") || "").startsWith("image/")
    ) {
      return null;
    }
    const _0x3a30b9 = Buffer.from(await _0x6c3adf.arrayBuffer());
    if (_0x3a30b9.length > 4096 && _0x3a30b9.length <= 16777216) {
      return _0x3a30b9;
    } else {
      return null;
    }
  } catch {
    return null;
  }
}
let lastSayanError = "";
async function sayanMedia(_0x4ca466, _0x4e92ae = "auto") {
  lastSayanError = "";
  let _0x1c4792 = String(_0x4ca466).trim();
  try {
    const _0xe29a0d = new URL(_0x1c4792);
    if (/(^|\.)instagram\.com$/i.test(_0xe29a0d.hostname)) {
      const _0x1c6981 = _0xe29a0d.pathname.match(
        /^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i,
      );
      if (_0x1c6981 && !_0xe29a0d.pathname.startsWith("/share/")) {
        _0x1c4792 = `https://www.instagram.com/${_0x1c6981[1]}/${_0x1c6981[2]}/`;
      }
    }
  } catch {
    return null;
  }
  const _0x26cf79 = `${CONFIG.SAYAN_API_URL}/insta?url=${encodeURIComponent(_0x1c4792)}`;
  try {
    const _0x166e9d = await fetch(_0x26cf79, {
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent": "RAHUL-AI",
      },
      signal: AbortSignal.timeout(45000),
    });
    if (!_0x166e9d.ok) {
      throw new Error(`API HTTP ${_0x166e9d.status}`);
    }
    const _0x4cd561 = (
      _0x166e9d.headers.get("content-type") || ""
    ).toLowerCase();
    if (_0x4cd561.startsWith("video/") || _0x4cd561.startsWith("audio/")) {
      const _0x5167b5 = Buffer.from(await _0x166e9d.arrayBuffer());
      if (_0x5167b5.length > 4096 && _0x5167b5.length <= 94371840) {
        if (
          _0x4cd561.startsWith("video/") &&
          hasVideoTrack(_0x5167b5) &&
          _0x4e92ae !== "audio"
        ) {
          const _0x202315 = {
            buffer: _0x5167b5,
            isAudio: false,
          };
          return _0x202315;
        }
        if (_0x4cd561.startsWith("audio/") && isValidAudioBuffer(_0x5167b5)) {
          return {
            buffer: _0x5167b5,
            isAudio: true,
            mimetype: _0x4cd561.split(";")[0],
          };
        }
        if (
          _0x4cd561.startsWith("video/") &&
          _0x4e92ae === "audio" &&
          hasVideoTrack(_0x5167b5)
        ) {
          const _0x424016 = await transcodeToCleanMp3(_0x5167b5).catch(
            () => null,
          );
          if (_0x424016) {
            return {
              buffer: _0x424016,
              isAudio: true,
              mimetype: "audio/mpeg",
            };
          }
        }
      }
      throw new Error("API returned an invalid media file");
    }
    let _0x249af4;
    const _0x430016 = await _0x166e9d.text();
    try {
      _0x249af4 = JSON.parse(_0x430016);
    } catch {
      _0x249af4 = _0x430016;
    }
    if (
      _0x249af4 &&
      typeof _0x249af4 === "object" &&
      (_0x249af4.success === false ||
        _0x249af4.status === false ||
        _0x249af4.error)
    ) {
      throw new Error(
        String(_0x249af4.message || _0x249af4.error || "API reported failure"),
      );
    }
    const _0x36f992 = collectSayanLinks(_0x249af4);
    if (_0x4e92ae === "audio") {
      for (const _0x4c1715 of _0x36f992.audio.slice(0, 4)) {
        const _0x317825 = await downloadSayanMedia(_0x4c1715, "audio");
        if (_0x317825) {
          return _0x317825;
        }
      }
    }
    for (const _0x42ef58 of _0x36f992.video.slice(0, 5)) {
      const _0x353c8b = await downloadSayanMedia(_0x42ef58, "video");
      if (!_0x353c8b) {
        continue;
      }
      if (_0x4e92ae !== "audio") {
        return _0x353c8b;
      }
      const _0x2c2ed8 = await transcodeToCleanMp3(_0x353c8b.buffer).catch(
        () => null,
      );
      if (_0x2c2ed8) {
        return {
          buffer: _0x2c2ed8,
          isAudio: true,
          mimetype: "audio/mpeg",
        };
      }
    }
    if (_0x4e92ae === "auto" && !_0x36f992.video.length) {
      const _0x4268d6 = [];
      for (const _0x438231 of _0x36f992.image.slice(0, 10)) {
        const _0xd1f2fd = await downloadImage(_0x438231);
        if (_0xd1f2fd) {
          _0x4268d6.push(_0xd1f2fd);
        }
      }
      if (_0x4268d6.length) {
        return {
          buffer: _0x4268d6[0],
          images: _0x4268d6,
          isImage: true,
        };
      }
    }
    for (const _0x2a465a of _0x36f992.audio.slice(0, 4)) {
      const _0x502462 = await downloadSayanMedia(_0x2a465a, "audio");
      if (_0x502462) {
        return _0x502462;
      }
    }
    throw new Error(`no media in response: ${_0x430016.slice(0, 200)}`);
  } catch (_0x48bf8b) {
    lastSayanError = String(_0x48bf8b?.message || _0x48bf8b).slice(0, 300);
    console.log(
      "[SAYAN API]:",
      _0x48bf8b?.stack || _0x48bf8b?.message || _0x48bf8b,
    );
    return null;
  }
}
async function fetchMediaFromUrl(_0x39507a, _0x457e85 = "auto") {
  if (isYouTube(_0x39507a)) {
    return sayanYouTube(_0x39507a, _0x457e85 === "audio" ? "audio" : "video");
  }
  lastSayanError = "";
  if (
    /instagram\.com|facebook\.com|fb\.watch|fb\.com|tiktok\.com|twitter\.com|\/\/(www\.)?x\.com/i.test(
      _0x39507a,
    )
  ) {
    const _0x24a921 = await sayanMedia(_0x39507a, _0x457e85);
    if (_0x24a921) {
      return _0x24a921;
    }
  }
  const _0x25e12d = _0x5347b6.join(
    _0x34966f.tmpdir(),
    `rahul-yt-${Date.now()}-${_0x1af6c2.randomBytes(3).toString("hex")}`,
  );
  if (_0x457e85 === "audio") {
    const _0x4744e1 = `${_0x25e12d}.mp3`;
    const _0x367c05 = await runCmd(
      "yt-dlp",
      [
        "--no-playlist",
        "-x",
        "--audio-format",
        "mp3",
        "-o",
        `${_0x25e12d}.%(ext)s`,
        _0x39507a,
      ],
      120000,
    );
    if (_0x367c05 && _0x1f08dd.existsSync(_0x4744e1)) {
      const _0xd2be94 = _0x1f08dd.readFileSync(_0x4744e1);
      try {
        _0x1f08dd.unlinkSync(_0x4744e1);
      } catch {}
      if (isValidAudioBuffer(_0xd2be94, 1024)) {
        return {
          buffer: _0xd2be94,
          isAudio: true,
        };
      }
    }
  } else {
    const _0x150549 = `${_0x25e12d}.mp4`;
    const _0x5db12a = await runCmd(
      "yt-dlp",
      [
        "--no-playlist",
        "-f",
        "bv*[vcodec^=avc1][height<=720]+ba[ext=m4a]/b[vcodec^=avc1][ext=mp4]/b[ext=mp4]/b",
        "--merge-output-format",
        "mp4",
        "-o",
        _0x150549,
        _0x39507a,
      ],
      120000,
    );
    if (_0x5db12a && _0x1f08dd.existsSync(_0x150549)) {
      const _0x4a3bb0 = _0x1f08dd.readFileSync(_0x150549);
      try {
        _0x1f08dd.unlinkSync(_0x150549);
      } catch {}
      if (hasVideoTrack(_0x4a3bb0)) {
        return {
          buffer: _0x4a3bb0,
          isAudio: false,
        };
      }
    }
  }
  return null;
}
async function runSocialDownload(
  _0x47e504,
  _0x103339,
  _0x1734d8,
  _0x306664,
  _0x22ac42 = false,
) {
  const _0x173a7f = `${_0x103339}:${_0x306664}`;
  const _0x2a402a = socialDownloadDedupe.get(_0x173a7f) || 0;
  if (Date.now() - _0x2a402a < 12000) {
    return;
  }
  if (socialDownloadDedupe.size > 1000) {
    socialDownloadDedupe.clear();
  }
  socialDownloadDedupe.set(_0x173a7f, Date.now());
  try {
    const _0x35298d = /youtube\.com|youtu\.be/i.test(_0x306664);
    const _0x3b1eae = await fetchMediaFromUrl(_0x306664, "auto");
    let _0x33d346 = false;
    let _0x529fa9 = null;
    if (_0x3b1eae?.isImage) {
      for (const _0x3d2872 of _0x3b1eae.images) {
        const _0x468f27 = {
          image: _0x3d2872,
        };
        const _0x27ba47 = {
          quoted: _0x1734d8,
        };
        await _0x47e504.sendMessage(_0x103339, _0x468f27, _0x27ba47);
        _0x33d346 = true;
      }
    } else if (_0x3b1eae?.buffer && !_0x3b1eae.isAudio) {
      const _0x5950b0 = {
        quoted: _0x1734d8,
      };
      const _0x19873a = await sendVideoSafe(
        _0x47e504,
        _0x103339,
        _0x3b1eae.buffer,
        {},
        _0x5950b0,
      );
      _0x33d346 = Boolean(_0x19873a);
      if (_0x19873a) {
        _0x529fa9 = await audioFromVideo(_0x3b1eae.buffer).catch(
          (_0x47c4a2) => {
            console.log(
              "[SOCIAL-DOWNLOAD][AUDIO-EXTRACT]",
              _0x47c4a2?.message || _0x47c4a2,
            );
            return null;
          },
        );
      }
    } else if (_0x3b1eae?.buffer && _0x3b1eae.isAudio) {
      const _0x36338f = {
        audio: _0x3b1eae.buffer,
        mimetype: _0x3b1eae.mimetype || "audio/mpeg",
        ptt: false,
      };
      const _0x293810 = {
        quoted: _0x1734d8,
      };
      await _0x47e504.sendMessage(_0x103339, _0x36338f, _0x293810);
      _0x33d346 = true;
    }
    if (_0x35298d && _0x33d346 && !_0x529fa9?.buffer) {
      _0x529fa9 = await sayanYouTube(_0x306664, "audio").catch(() => null);
    }
    if (_0x529fa9?.buffer) {
      const _0x23c0c3 = {
        audio: _0x529fa9.buffer,
        mimetype: _0x529fa9.mimetype || "audio/mpeg",
        ptt: false,
      };
      const _0x1d2f3c = {
        quoted: _0x1734d8,
      };
      await _0x47e504.sendMessage(_0x103339, _0x23c0c3, _0x1d2f3c);
      _0x33d346 = true;
    }
    if (!_0x33d346 && _0x22ac42) {
      const _0x36b4ac = `⚠️ Could not retrieve this media.${
        lastSayanError
          ? `
API error: ${lastSayanError}`
          : ""
      }`;
      const _0x10feea = {
        text: _0x36b4ac,
      };
      const _0x1ce7c9 = {
        quoted: _0x1734d8,
      };
      await _0x47e504
        .sendMessage(_0x103339, _0x10feea, _0x1ce7c9)
        .catch(() => {});
    }
  } catch (_0x309cfb) {
    console.log(
      "[SOCIAL-DOWNLOAD]",
      _0x309cfb?.stack || _0x309cfb?.message || _0x309cfb,
    );
    const _0x1f74c0 = {
      quoted: _0x1734d8,
    };
    if (_0x22ac42) {
      await _0x47e504
        .sendMessage(
          _0x103339,
          {
            text: "⚠️ Download failed. Check server logs and make sure the link is public.",
          },
          _0x1f74c0,
        )
        .catch(() => {});
    }
  }
}
const searchCache = new Map();
async function fetchYts2Results(_0x41fd3a) {
  const _0x2f4e51 = String(_0x41fd3a).trim().toLowerCase();
  const _0xdc8cfa = searchCache.get(_0x2f4e51);
  if (_0xdc8cfa && Date.now() - _0xdc8cfa.at < 1800000) {
    return _0xdc8cfa.items;
  }
  let _0x2fab9e = [];
  {
    const _0x4c6af6 = await runCmd(
      "yt-dlp",
      ["--flat-playlist", "--no-warnings", "-J", `ytsearch6:${_0x41fd3a}`],
      30000,
    );
    try {
      _0x2fab9e = (JSON.parse(_0x4c6af6.toString()).entries || []).map(
        (_0x33b7eb) => ({
          videoId: _0x33b7eb.id,
          url: `https://youtu.be/${_0x33b7eb.id}`,
          title: _0x33b7eb.title,
          duration: _0x33b7eb.duration
            ? `${Math.floor(_0x33b7eb.duration / 60)}:${String(Math.floor(_0x33b7eb.duration % 60)).padStart(2, "0")}`
            : "",
          views: _0x33b7eb.view_count || "",
          thumbnail: `https://i.ytimg.com/vi/${_0x33b7eb.id}/mqdefault.jpg`,
        }),
      );
    } catch {}
  }
  if (!_0x2fab9e.length) {
    const _0x23c413 = await sayanInfo("play", _0x41fd3a);
    if (_0x23c413) {
      _0x2fab9e = [
        {
          videoId: _0x23c413.videoId,
          url: `https://youtu.be/${_0x23c413.videoId}`,
          title: _0x23c413.title,
          duration: _0x23c413.duration,
          views: _0x23c413.views,
          thumbnail: _0x23c413.thumbnail,
        },
      ];
    }
  }
  if (_0x2fab9e.length) {
    searchCache.set(_0x2f4e51, {
      items: _0x2fab9e,
      at: Date.now(),
    });
    if (searchCache.size > 100) {
      searchCache.delete(searchCache.keys().next().value);
    }
  }
  return _0x2fab9e;
}
const audioCache = new Map();
function tryFallbackAudioByWatchUrl(_0x131c1e) {
  if (!_0x131c1e) {
    return Promise.resolve(null);
  }
  const _0x36bb0c =
    _0x131c1e.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1] || _0x131c1e;
  const _0x1cba4e = audioCache.get(_0x36bb0c);
  if (_0x1cba4e && Date.now() - _0x1cba4e.at < 600000) {
    return _0x1cba4e.job;
  }
  const _0x451e51 = fastAudio(_0x131c1e)
    .catch(() => null)
    .then((_0x109aea) => {
      if (!_0x109aea) {
        audioCache.delete(_0x36bb0c);
      }
      return _0x109aea;
    });
  audioCache.set(_0x36bb0c, {
    job: _0x451e51,
    at: Date.now(),
  });
  if (audioCache.size > 8) {
    audioCache.delete(audioCache.keys().next().value);
  }
  return _0x451e51;
}
const songTitles = new Map();
const videoKey = (_0x112bd8) =>
  _0x112bd8.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1] || _0x112bd8;
function rememberTitle(_0x48b806, _0xa209e5) {
  if (!_0x48b806 || !_0xa209e5) {
    return;
  }
  songTitles.set(videoKey(_0x48b806), _0xa209e5);
  if (songTitles.size > 200) {
    songTitles.delete(songTitles.keys().next().value);
  }
}
async function audioFromVideo(_0x370478) {
  const _0x17d2c5 = await ffmpegConvert(_0x370478, "m4a", [
    "-vn",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
  ]);
  if (_0x17d2c5 && isValidAudioBuffer(_0x17d2c5)) {
    return {
      buffer: _0x17d2c5,
      mimetype: "audio/mp4",
    };
  }
  const _0x3fdfc = await transcodeToCleanMp3(_0x370478);
  if (_0x3fdfc) {
    return {
      buffer: _0x3fdfc,
      mimetype: "audio/mpeg",
    };
  } else {
    return null;
  }
}
async function fastAudio(_0x3f4290) {
  const _0x1e788b = isYouTube(_0x3f4290)
    ? sayanYouTube(_0x3f4290, "audio")
    : fetchMediaFromUrl(_0x3f4290, "audio");
  const _0x45e334 = await Promise.race([
    _0x1e788b,
    new Promise((_0x33ddb1) => setTimeout(_0x33ddb1, 180000, null).unref()),
  ]);
  if (_0x45e334?.buffer) {
    return {
      buffer: _0x45e334.buffer,
      mimetype: _0x45e334.mimetype || "audio/mpeg",
    };
  } else {
    return null;
  }
}
async function handleYts2Search(_0x9b5f6b, _0x35a1c6, _0x567fcd, _0x1c31e6) {
  const _0x373125 = (_0x483860) =>
    _0x9b5f6b.sendMessage(
      _0x35a1c6,
      {
        text: _0x483860,
      },
      {
        quoted: _0x567fcd,
      },
    );
  try {
    const _0x17cef4 = await fetchYts2Results(_0x1c31e6);
    if (!_0x17cef4.length) {
      return _0x373125(`❌ No yts2 results for: *${_0x1c31e6}*`);
    }
    const _0xaf4641 = _0x17cef4.slice(0, 6).map((_0x32a759, _0x2bb2dc) => {
      const _0x206a67 = _0x32a759.title || _0x32a759.name || "Untitled";
      const _0x5ce532 =
        _0x32a759.timestamp ||
        _0x32a759.duration ||
        _0x32a759.durationText ||
        "";
      const _0x30f9ab = _0x32a759.views || _0x32a759.viewCount || "";
      const _0x3e31e2 =
        _0x32a759.url ||
        _0x32a759.link ||
        (_0x32a759.videoId ? `https://youtu.be/${_0x32a759.videoId}` : "");
      return [
        `${_0x2bb2dc + 1}. *${_0x206a67}*`,
        _0x5ce532 || _0x30f9ab
          ? `   ⏱ ${_0x5ce532 || "-"} · 👁 ${_0x30f9ab || "-"}`
          : "",
        _0x3e31e2 ? `   🔗 ${_0x3e31e2}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    });
    await _0x373125(`🔎 *${CONFIG.BOT_NAME} YTS2 SEARCH*
Query: *${_0x1c31e6}*

${_0xaf4641.join("\n\n")}`);
  } catch (_0x512cb8) {
    await _0x373125(`❌ YTS2 API error: ${_0x512cb8?.message || "error"}`);
  }
}
async function handlePlayCommand(_0x207ac6, _0x2f8ff4, _0x2975e0, _0x17dc2e) {
  const _0x55ebee = (_0x51ace3) =>
    _0x207ac6.sendMessage(
      _0x2f8ff4,
      {
        text: _0x51ace3,
      },
      {
        quoted: _0x2975e0,
      },
    );
  const _0x502125 = {
    text: "🎧",
    key: _0x2975e0.key,
  };
  const _0x3500a3 = {
    react: _0x502125,
  };
  _0x207ac6.sendMessage(_0x2f8ff4, _0x3500a3).catch(() => {});
  const _0x4ffa2a = CONFIG.PREFIX;
  let _0x4e24c3 = _0x17dc2e;
  let _0x142b22 = "YouTube Video";
  let _0x4085b9 = null;
  const _0x2da0c6 = extractFirstUrl(_0x17dc2e);
  if (_0x2da0c6 && isYouTube(_0x2da0c6)) {
    _0x4e24c3 = _0x2da0c6;
    const _0xc59a78 = youtubeId(_0x2da0c6);
    const _0xd27d14 = _0xc59a78
      ? await sayanInfo("play", youtubeWatchUrl(_0x2da0c6))
      : null;
    if (_0xd27d14 && _0xd27d14.videoId === _0xc59a78) {
      _0x142b22 = _0xd27d14.title || _0x142b22;
      _0x4085b9 = _0xd27d14.thumbnail || null;
      rememberTitle(_0x4e24c3, _0x142b22);
    } else if (_0xc59a78) {
      _0x4085b9 = `https://i.ytimg.com/vi/${_0xc59a78}/mqdefault.jpg`;
    }
  } else {
    const _0x4beb1a = await sayanInfo("play", _0x17dc2e);
    if (!_0x4beb1a?.videoId) {
      return _0x55ebee(
        `❌ Play search failed.${
          lastSayanError
            ? `
${lastSayanError}`
            : ""
        }`,
      );
    }
    _0x4e24c3 = `https://youtu.be/${_0x4beb1a.videoId}`;
    _0x142b22 = _0x4beb1a.title || _0x142b22;
    _0x4085b9 = _0x4beb1a.thumbnail || null;
    rememberTitle(_0x4e24c3, _0x142b22);
  }
  const _0x429d8e = {
    text: "🎵",
    key: _0x2975e0.key,
  };
  const _0x583980 = {
    react: _0x429d8e,
  };
  _0x207ac6.sendMessage(_0x2f8ff4, _0x583980).catch(() => {});
  if (/^https?:/i.test(_0x4e24c3)) {
    tryFallbackAudioByWatchUrl(_0x4e24c3).catch(() => {});
  }
  try {
    await sendCarousel(
      _0x207ac6,
      _0x2f8ff4,
      `🎵 ${_0x142b22}`,
      [
        {
          text: cardBox("mp3 audio", [
            `🎧 ${_0x142b22}`,
            "",
            "Tap below for the song",
          ]),
          buttons: [quickButton("🎙️ Download MP3", `ytmp3 ${_0x4e24c3}`)],
        },
        {
          text: cardBox("mp4 video", [
            `🎬 ${_0x142b22}`,
            "",
            "Tap below for the video",
          ]),
          buttons: [quickButton("🎞️ Download MP4", `ymp4 ${_0x4e24c3}`)],
        },
      ],
      _0x4085b9 || undefined,
    );
    return;
  } catch (_0xd7a774) {
    console.log("[PLAY] Card failed:", _0xd7a774?.message || _0xd7a774);
  }
  let _0x8e47cc = null;
  try {
    if (_0x4085b9) {
      const _0x206e94 = await fetch(_0x4085b9);
      if (_0x206e94.ok) {
        _0x8e47cc = Buffer.from(await _0x206e94.arrayBuffer());
      }
    }
  } catch {}
  try {
    await _0x207ac6.relayMessage(
      _0x2f8ff4,
      {
        buttonsMessage: {
          text: `🎬 *${_0x142b22}*

Choose a format to download:`,
          contentText: `🎬 *${_0x142b22}*

Choose a format to download:`,
          footerText: `「 ${CONFIG.BOT_NAME} 」`,
          locationMessage: {
            name: _0x142b22,
            address: "YouTube Download",
            ...(_0x8e47cc
              ? {
                  jpegThumbnail: _0x8e47cc,
                }
              : {}),
          },
          buttons: [
            {
              buttonId: `${_0x4ffa2a}ytmp3 ${_0x4e24c3}`,
              buttonText: {
                displayText: "MP3",
              },
              type: 1,
            },
            {
              buttonId: `${_0x4ffa2a}ymp4 ${_0x4e24c3}`,
              buttonText: {
                displayText: "MP4",
              },
              type: 1,
            },
          ],
          headerType: 6,
        },
      },
      {
        additionalNodes: [
          {
            tag: "biz",
            attrs: {},
            content: [
              {
                tag: "interactive",
                attrs: {
                  type: "native_flow",
                  v: "1",
                },
                content: [
                  {
                    tag: "native_flow",
                    attrs: {
                      v: "9",
                      name: "mixed",
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    );
  } catch {
    await buttonJs.send(_0x207ac6, _0x2f8ff4, _0x2975e0, {
      imageUrl: _0x4085b9 || CONFIG.MENU_IMAGE,
      title: `🎬 ${_0x142b22}`,
      text: `🎬 *${_0x142b22}*
🔗 ${_0x4e24c3}

For MP3: \`${dp()}ytmp3 ${_0x4e24c3}\`
For MP4: \`${dp()}ymp4 ${_0x4e24c3}\``,
      buttons: [
        {
          id: `${_0x4ffa2a}ytmp3 ${_0x4e24c3}`,
          text: "🎙️ MP3",
        },
        {
          id: `${_0x4ffa2a}ymp4 ${_0x4e24c3}`,
          text: "🎞️ MP4",
        },
      ],
    });
  }
}
async function handleNexusMedia(
  _0x4b00a1,
  _0x87fa88,
  _0x2fd6dc,
  _0x51fb82,
  _0x153142,
) {
  const _0x5bb668 = (_0x339136) =>
    _0x4b00a1.sendMessage(
      _0x87fa88,
      {
        text: _0x339136,
      },
      {
        quoted: _0x2fd6dc,
      },
    );
  const _0xe50f8d = _0x51fb82 === "video" ? "video" : "audio";
  const _0xe8bbde = extractFirstUrl(_0x153142);
  const _0x78047a =
    _0x51fb82 === "video"
      ? ["video"]
      : _0x51fb82 === "music"
        ? ["music", "play"]
        : ["play", "music"];
  const _0x196ab0 =
    _0xe8bbde && !isYouTube(_0xe8bbde)
      ? await fetchMediaFromUrl(_0xe8bbde, _0xe50f8d)
      : await sayanYouTube(_0xe8bbde || _0x153142, _0xe50f8d, _0x78047a);
  if (_0x196ab0?.buffer && isValidMediaBuffer(_0x196ab0.buffer)) {
    if (_0x196ab0.videoId) {
      rememberTitle(`https://youtu.be/${_0x196ab0.videoId}`, _0x196ab0.title);
    }
    const _0x1ce5aa = {
      quoted: _0x2fd6dc,
    };
    const _0x165f18 = {
      quoted: _0x2fd6dc,
    };
    if (_0xe50f8d === "video") {
      await sendVideoSafe(
        _0x4b00a1,
        _0x87fa88,
        _0x196ab0.buffer,
        {},
        _0x1ce5aa,
      );
    } else {
      await _0x4b00a1.sendMessage(
        _0x87fa88,
        {
          audio: _0x196ab0.buffer,
          mimetype: _0x196ab0.mimetype || "audio/mpeg",
          ptt: false,
        },
        _0x165f18,
      );
    }
    return;
  }
  await _0x5bb668(
    `❌ ${_0x51fb82.toUpperCase()} download failed.${
      lastSayanError
        ? `
${lastSayanError}`
        : ""
    }`,
  );
}
async function ffmpegConvert(_0xb5d6f8, _0x4f0df8, _0x396830) {
  await ensureFfmpeg();
  return new Promise((_0xe71c55) => {
    const _0x42d083 = _0x5347b6.join(
      _0x34966f.tmpdir(),
      `rahul-conv-${Date.now()}-${_0x1af6c2.randomBytes(4).toString("hex")}`,
    );
    const _0x349cbc = `${_0x42d083}.${_0x4f0df8}`;
    const _0x54b904 = () => {
      for (const _0x1cae9d of [_0x42d083, _0x349cbc]) {
        try {
          _0x1f08dd.unlinkSync(_0x1cae9d);
        } catch {}
      }
    };
    try {
      _0x1f08dd.writeFileSync(_0x42d083, _0xb5d6f8);
    } catch {
      return _0xe71c55(null);
    }
    const _0x35f604 = spawn(
      FFMPEG_BIN,
      ["-y", "-i", _0x42d083, ..._0x396830, _0x349cbc],
      {
        stdio: "ignore",
      },
    );
    _0x35f604.on("error", () => {
      _0x54b904();
      _0xe71c55(null);
    });
    _0x35f604.on("close", (_0x440c99) => {
      let _0x3b6efd = null;
      if (_0x440c99 === 0) {
        try {
          _0x3b6efd = _0x1f08dd.readFileSync(_0x349cbc);
        } catch {}
      }
      _0x54b904();
      _0xe71c55(_0x3b6efd);
    });
  });
}
async function updateFullPP(_0x3436ae, _0x5a4d56) {
  const _0xc6052a = [
    "scale=324:720:force_original_aspect_ratio=decrease,format=yuvj420p",
    "split[a][b];[a]scale=640:640:force_original_aspect_ratio=increase,crop=640:640,boxblur=20[bg];[b]scale=640:640:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,format=yuvj420p",
  ];
  let _0x174106 = new Error("could not process the image");
  for (const _0x25a205 of _0xc6052a) {
    const _0x99f493 = await ffmpegConvert(_0x5a4d56, "jpg", [
      "-filter_complex",
      _0x25a205,
      "-frames:v",
      "1",
      "-map_metadata",
      "-1",
      "-fflags",
      "+bitexact",
      "-flags:v",
      "+bitexact",
      "-q:v",
      "5",
    ]);
    if (!_0x99f493) {
      continue;
    }
    try {
      const _0x2ade1a = {
        tag: "picture",
        attrs: {},
        content: _0x99f493,
      };
      _0x2ade1a.attrs.type = "image";
      const _0x309a27 = {
        tag: "iq",
        attrs: {
          to: "@s.whatsapp.net",
          type: "set",
          xmlns: "w:profile:picture",
        },
        content: [_0x2ade1a],
      };
      return await _0x3436ae.query(_0x309a27);
    } catch (_0x571384) {
      _0x174106 = _0x571384;
      console.log("[FULLPP]", _0x571384?.message || _0x571384);
    }
  }
  const _0x9bc1f2 = await ffmpegConvert(_0x5a4d56, "jpg", [
    "-filter_complex",
    _0xc6052a[1],
    "-frames:v",
    "1",
  ]);
  if (_0x9bc1f2) {
    try {
      return await _0x3436ae.updateProfilePicture(
        String(_0x3436ae.user?.id || "").split(/[:@]/)[0] + "@s.whatsapp.net",
        _0x9bc1f2,
      );
    } catch (_0x3d9248) {
      _0x174106 = _0x3d9248;
    }
  }
  throw _0x174106;
}
async function getJson(_0x3cafdf) {
  const _0x5dece5 = await fetch(_0x3cafdf, {
    headers: {
      "User-Agent": "RAHUL-AI-Bot",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!_0x5dece5.ok) {
    throw new Error(`HTTP ${_0x5dece5.status}`);
  }
  return _0x5dece5.json();
}
const afkReplied = new Map();
function scheduleReconnect(_0x7c7828) {
  if (reconnectTimer || shuttingDown) {
    return;
  }
  reconnectAttempts += 1;
  let _0x380d80 = Math.min(
    Math.pow(1.5, Math.min(reconnectAttempts - 1, 5)) * 2000,
    15000,
  );
  if (_0x7c7828 === CONFLICT_CODE) {
    conflictCount += 1;
    _0x380d80 = Math.min(conflictCount * 30000, 300000);
    console.log(
      `[${CONFIG.BOT_NAME}] 440: This SESSION_ID is also running somewhere else.`,
    );
  }
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot().catch(() => scheduleReconnect("retry"));
  }, _0x380d80);
}
function startKeepAlive() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
  }
  keepAliveTimer = setInterval(() => {
    if (isConnected && activeSock && settings.alwaysonline) {
      syncAlwaysOnlinePresence(activeSock);
    }
  }, 45000);
}
const KNOWN_COMMANDS = new Set([
  "setup",
  "menu",
  "menu2",
  "btnmode",
  "status",
  "mp3",
  "settings",
  "allcmd",
  "ping",
  "ping2",
  "ping3",
  "setping",
  "mode",
  "setprefix",
  "noprefix",
  "setimg",
  "setaliveimg",
  "botname",
  "ownername",
  "setownernumber",
  "setowner",
  "changecaption",
  "menutheme",
  "autobgm",
  "autovoice",
  "setvoice",
  "fullpp",
  "backup",
  "commandreact",
  "dl",
  "block",
  "unblock",
  "tomp3",
  "autostatusview",
  "alwaysonline",
  "autoreact",
  "autodl",
  "list2",
  "chatbot",
  "autovv",
  "alive",
  "creact",
  "repo",
  "listcmd",
  "autoupdate",
  "delete",
  "clear",
  "menuimg",
  "menu3",
  "autoping",
  "autoread",
  "sticker",
  "toimg",
  "weather",
  "wiki",
  "define",
  "remind",
  "poll",
  "groupinfo",
  "afk",
  "channelreact",
  "update",
  "restart",
  "uptime",
  "sysinfo",
  "owner",
  "jid",
  "broadcast",
  "play",
  "ytplay",
  "song",
  "music",
  "video",
  "yts2",
  "ytmp3",
  "ytmp4",
  "ymp4",
  "fb",
  "image",
  "logo",
  "pair",
  "rahulai",
  "tourl",
  "upload",
  "geturl",
  "uguu",
  "tts",
  "calc",
  "qr",
  "short",
  "quote",
  "q",
  "stats",
  "dice",
  "coin",
  "fact",
  "joke",
  "time",
  "base64",
  "hash",
  "uuid",
  "reverse",
  "translate",
  "tr",
  "password",
  "pass",
  "bmi",
  "age",
  "emojimix",
  "menutable",
  "cat",
  "menulist",
]);
const MENU_THEMES = {
  canvas: "Canvas table menu",
  list2: "Alternate command list",
  card: "Swipe card menu",
  simple: "Simple text menu",
  simple1: "Numbered menu (RAHUL AI)",
  button: "Button menu",
  list: "Category list menu",
  dashboard: "Dashboard menu",
  tap: "Tap to run menu",
};
const currentMenuTheme = () =>
  settings.menuTheme === "simple2"
    ? "simple1"
    : settings.menuTheme === "nova"
      ? "canvas"
      : MENU_THEMES[settings.menuTheme]
        ? settings.menuTheme
        : "canvas";
async function sendSimple1Menu(_0x3d931f, _0x249194) {
  const _0x1d37b2 = buildListCmd().split("\n\n").slice(1).join("\n\n");
  return _0x3d931f.sendMessage(_0x249194, {
    text: `🤖 *RAHUL AI*

${_0x1d37b2}`,
  });
}
const CANVAS_MENU_COLUMNS = [
  [
    "GENERAL",
    [
      "menu",
      "menutheme",
      "menu2",
      "menu3",
      "allcmd",
      "listcmd",
      "list2",
      "alive",
      "status",
      "repo",
      "owner",
      "jid",
      "uptime",
      "setup",
      "settings",
      "mode",
      "btnmode",
      "setprefix",
      "noprefix",
      "setimg",
      "setaliveimg",
      "setping",
    ],
  ],
  [
    "CMD",
    [
      "play",
      "ytplay",
      "song",
      "music",
      "video",
      "ytmp3",
      "ytmp4",
      "ymp4",
      "fb",
      "yts2",
      "image",
      "logo",
      "chatbot",
      "translate",
      "tr",
      "weather",
      "wiki",
      "define",
      "mp3",
      "tts",
      "tourl",
      "upload",
    ],
  ],
];
function menuColumns() {
  const _0x4259d1 = CANVAS_MENU_COLUMNS.flatMap(([, _0x427457]) => _0x427457);
  const _0x3ac483 = Math.ceil(_0x4259d1.length / 3);
  const _0x174bdd = [0, 1, 2].map((_0x1c8ab7) =>
    _0x4259d1.slice(_0x1c8ab7 * _0x3ac483, (_0x1c8ab7 + 1) * _0x3ac483),
  );
  const _0x556575 = {
    length: _0x3ac483,
  };
  return Array.from(_0x556575, (_0x27cfe2, _0x3b9f1a) =>
    _0x174bdd.map((_0x381a30) => _0x381a30[_0x3b9f1a] || ""),
  );
}
const TABLE_MENU_IMAGE = "https://sam-cdn.zone.id/files/dKSoQFFEHv.jpg";
let tableImageCache = {
  source: "",
  image: null,
  at: 0,
};
async function uploadPlainImage(_0x2131de, _0x50daa) {
  const _0x10a1f0 = _0x1af6c2
    .createHash("sha256")
    .update(_0x50daa)
    .digest("base64url");
  const _0x2d7c5f = await _0x2131de.refreshMediaConn(false);
  let _0x40822e = new Error("no upload host");
  for (const { hostname: _0x31eff2 } of _0x2d7c5f.hosts) {
    try {
      const _0x524fbf = await fetch(
        `https://${_0x31eff2}/newsletter/newsletter-image/${_0x10a1f0}?auth=${encodeURIComponent(_0x2d7c5f.auth)}&token=${_0x10a1f0}`,
        {
          method: "POST",
          body: _0x50daa,
          headers: {
            "Content-Type": "application/octet-stream",
            Origin: "https://web.whatsapp.com",
          },
          signal: AbortSignal.timeout(30000),
        },
      );
      const _0x533904 = await _0x524fbf.json();
      if (!_0x533904.direct_path) {
        throw new Error("menu image upload refused");
      }
      return (
        _0x533904.url || `https://mmg.whatsapp.net${_0x533904.direct_path}`
      );
    } catch (_0x32359c) {
      _0x40822e = _0x32359c;
    }
  }
  throw _0x40822e;
}
async function squareJpeg(_0x49b290, _0x499efd, _0x25a983) {
  try {
    const { loadImage: _0x2c7aa2, createCanvas: _0xe7b2a2 } =
      await import("@napi-rs/canvas");
    const _0x205b45 = await _0x2c7aa2(_0x49b290);
    const _0xf4b9b8 = Math.min(
      _0x499efd,
      Math.max(_0x205b45.width, _0x205b45.height),
    );
    const _0x20a992 = _0xe7b2a2(_0xf4b9b8, _0xf4b9b8);
    const _0x5c9fbe = _0x20a992.getContext("2d");
    const _0x1d5540 = (_0x46e881) =>
      _0x5c9fbe.drawImage(
        _0x205b45,
        (_0xf4b9b8 - _0x205b45.width * _0x46e881) / 2,
        (_0xf4b9b8 - _0x205b45.height * _0x46e881) / 2,
        _0x205b45.width * _0x46e881,
        _0x205b45.height * _0x46e881,
      );
    _0x1d5540(
      Math.max(_0xf4b9b8 / _0x205b45.width, _0xf4b9b8 / _0x205b45.height),
    );
    _0x5c9fbe.fillStyle = "rgba(0,0,0,0.7)";
    _0x5c9fbe.fillRect(0, 0, _0xf4b9b8, _0xf4b9b8);
    _0x1d5540(
      Math.min(_0xf4b9b8 / _0x205b45.width, _0xf4b9b8 / _0x205b45.height),
    );
    return _0x20a992.toBuffer("image/jpeg", _0x25a983);
  } catch (_0x23113f) {
    console.log("[MENUTHEME] resize:", _0x23113f?.message || _0x23113f);
    return _0x49b290;
  }
}
async function uploadTableImage(_0x451501) {
  const _0x503a6c = settings.tableImage || TABLE_MENU_IMAGE;
  if (
    tableImageCache.source === _0x503a6c &&
    Date.now() - tableImageCache.at < 3600000
  ) {
    return tableImageCache.image;
  }
  const _0x3d8139 = await fetch(_0x503a6c, {
    signal: AbortSignal.timeout(20000),
  });
  if (!_0x3d8139.ok) {
    throw new Error(`menu image HTTP ${_0x3d8139.status}`);
  }
  const _0x5078f4 = Buffer.from(await _0x3d8139.arrayBuffer());
  const _0x591178 = await uploadPlainImage(
    _0x451501,
    await squareJpeg(_0x5078f4, 600, 88),
  );
  const _0x540243 = await uploadPlainImage(
    _0x451501,
    await squareJpeg(_0x5078f4, 1600, 92),
  );
  const _0x93dcae = {
    preview: _0x591178,
    full: _0x540243,
  };
  tableImageCache = {
    source: _0x503a6c,
    image: _0x93dcae,
    at: Date.now(),
  };
  return tableImageCache.image;
}
function buildTableMessage(_0x38f3d2, _0x3e0ace) {
  const _0x16a2bf = `# ${CONFIG.BOT_NAME}`;
  const _0x5f3036 = MENU2_CARDS.map(([_0x33707d, _0x27a5f6]) => {
    const _0x29378a = {
      items: [_0x33707d, "", ""],
      isHeading: true,
    };
    const _0x477ee8 = [_0x29378a];
    for (let _0x50802c = 0; _0x50802c < _0x27a5f6.length; _0x50802c += 3) {
      _0x477ee8.push({
        items: [0, 1, 2].map((_0x3ba40a) =>
          _0x27a5f6[_0x50802c + _0x3ba40a]
            ? `${dp()}${_0x27a5f6[_0x50802c + _0x3ba40a]}`
            : "",
        ),
      });
    }
    const _0x5f1194 = {
      title: _0x33707d,
      rows: _0x477ee8,
    };
    const _0x390834 = {
      messageType: 4,
      tableMetadata: _0x5f1194,
    };
    return _0x390834;
  });
  const _0x4da0b6 = {
    messageType: 2,
    messageText: _0x16a2bf,
  };
  const _0x2c5d83 = [
    _0x3e0ace && {
      messageType: 3,
      imageMetadata: {
        imageUrl: {
          imagePreviewUrl: _0x3e0ace.preview,
          imageHighResUrl: _0x3e0ace.full,
        },
        imageText: "photo",
        alignment: 2,
      },
    },
    _0x4da0b6,
    ..._0x5f3036,
  ].filter(Boolean);
  const _0xfad256 = {
    messageType: 1,
    submessages: _0x2c5d83,
    contextInfo: {
      forwardingScore: 2,
      isForwarded: true,
      forwardedAiBotMessageInfo: {
        botJid: "0@bot",
      },
      forwardOrigin: 4,
      botMessageSharingInfo: {
        botEntryPointOrigin: 1,
        forwardScore: 2,
      },
    },
  };
  const _0x197549 = {
    richResponseMessage: _0xfad256,
  };
  const _0x3c22fa = {
    message: _0x197549,
  };
  return {
    messageContextInfo: {
      messageSecret: _0x1af6c2.randomBytes(32),
      deviceListMetadataVersion: 2,
    },
    botForwardedMessage: _0x3c22fa,
  };
}
async function sendNativeMenu(_0xb93fd4, _0x57ac49, _0x299e4f) {
  const _0x17bdda = _0x1af6c2.randomBytes(10).toString("hex").toUpperCase();
  let _0xfc458d = null;
  try {
    _0xfc458d = await uploadTableImage(_0xb93fd4);
  } catch (_0x4e1a4c) {
    console.log("[MENUTHEME] image:", _0x4e1a4c?.message || _0x4e1a4c);
  }
  const _0x173154 = {
    messageId: _0x17bdda,
  };
  await _0xb93fd4.relayMessage(
    _0x57ac49,
    buildTableMessage(_0x299e4f, _0xfc458d),
    _0x173154,
  );
  const _0x5cafd3 = {
    remoteJid: _0x57ac49,
    id: _0x17bdda,
    fromMe: true,
  };
  const _0x28ede2 = {
    key: _0x5cafd3,
  };
  return _0x28ede2;
}
async function sendThemedMenu(_0x66b455, _0x1e3e5b, _0x54d069) {
  const _0x66b5a2 = currentMenuTheme();
  try {
    if (_0x66b5a2 === "canvas") {
      return await sendNativeMenu(_0x66b455, _0x1e3e5b, _0x54d069);
    }
    if (_0x66b5a2 === "simple") {
      return await _0x66b455.sendMessage(_0x1e3e5b, {
        text: buildMenu(),
      });
    }
    if (_0x66b5a2 === "list2") {
      return await _0x66b455.sendMessage(_0x1e3e5b, {
        text: buildListCmd2(),
      });
    }
    if (_0x66b5a2 === "simple1") {
      return await sendSimple1Menu(_0x66b455, _0x1e3e5b);
    }
    if (_0x66b5a2 === "button") {
      return await sendPollButtons(
        _0x66b455,
        _0x1e3e5b,
        menuButtons(1),
        menuTitle(1),
      );
    }
    if (_0x66b5a2 === "list") {
      return await sendMenu2List(_0x66b455, _0x1e3e5b, _0x54d069);
    }
    if (_0x66b5a2 === "dashboard") {
      return await sendMenu2Dash(_0x66b455, _0x1e3e5b, _0x54d069);
    }
    if (_0x66b5a2 === "tap") {
      return await sendMenu3(_0x66b455, _0x1e3e5b, _0x54d069);
    }
    if (_0x66b5a2 === "card") {
      return await sendCarouselMenu(_0x66b455, _0x1e3e5b);
    }
    return await sendNativeMenu(_0x66b455, _0x1e3e5b, _0x54d069);
  } catch (_0x18f127) {
    console.log("[MENUTHEME]", _0x18f127?.message || _0x18f127);
    return _0x66b455.sendMessage(_0x1e3e5b, {
      text: buildMenu(),
    });
  }
}
const sessionUser = (_0x16ed2f) =>
  String(_0x16ed2f.user?.id || "").split(/[:@]/)[0];
const getMode = (_0x4806b5, _0x458608) =>
  _0x458608
    ? settings.sessionModes?.[sessionUser(_0x4806b5)] || "public"
    : settings.mode;
function isOwnerNumber(_0xd43045) {
  const _0x134bbe = String(CONFIG.OWNER_NUMBER || "").replace(/\D/g, "");
  if (!_0x134bbe || _0xd43045.key.fromMe) {
    return false;
  }
  const _0xc25d1e = _0xd43045.key;
  const _0x240a34 =
    _0xc25d1e.participant || _0xc25d1e.participantAlt || _0xc25d1e.participantPn
      ? [
          _0xc25d1e.participant,
          _0xc25d1e.participantAlt,
          _0xc25d1e.participantPn,
        ]
      : [_0xc25d1e.remoteJid, _0xc25d1e.remoteJidAlt, _0xc25d1e.senderPn];
  return _0x240a34.some(
    (_0x505e67) => String(_0x505e67 || "").split(/[:@]/)[0] === _0x134bbe,
  );
}
const ADMIN_COMMANDS = new Set([
  "setup",
  "setprefix",
  "noprefix",
  "setimg",
  "setaliveimg",
  "setping",
  "botname",
  "ownername",
  "setownernumber",
  "setowner",
  "changecaption",
  "btnmode",
  "menutable",
  "menuimg",
  "menutheme",
  "settings",
  "autostatusview",
  "alwaysonline",
  "autoreact",
  "autodl",
  "autoping",
  "autoread",
  "autoupdate",
  "delete",
  "autobgm",
  "autovoice",
  "chatbot",
  "autovv",
  "broadcast",
  "restart",
  "update",
  "afk",
  "setvoice",
  "fullpp",
  "backup",
  "commandreact",
  "dl",
  "block",
  "unblock",
]);
const soundCache = new Map();
async function downloadSound(_0x14b0eb) {
  if (soundCache.has(_0x14b0eb)) {
    return soundCache.get(_0x14b0eb);
  }
  const _0x11ed5c = await fetch(_0x14b0eb, {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!_0x11ed5c.ok) {
    throw new Error(`audio HTTP ${_0x11ed5c.status}`);
  }
  const _0x18e98c = Buffer.from(await _0x11ed5c.arrayBuffer());
  if (!isValidAudioBuffer(_0x18e98c, 1024)) {
    throw new Error("link is not an audio file");
  }
  if (soundCache.size > 20) {
    soundCache.clear();
  }
  soundCache.set(_0x14b0eb, _0x18e98c);
  return _0x18e98c;
}
async function sendBgm(_0x4d0bb7, _0x18b3da, _0x11572d) {
  try {
    const _0x472980 = await downloadSound(settings.bgmUrl);
    const _0x3074ca = {
      audio: _0x472980,
      mimetype: "audio/mpeg",
      ptt: false,
    };
    const _0x153c48 = {
      quoted: _0x11572d,
    };
    await _0x4d0bb7.sendMessage(_0x18b3da, _0x3074ca, _0x153c48);
  } catch (_0x415e17) {
    console.log("[AUTOBGM]", _0x415e17?.message || _0x415e17);
  }
}
const VOICE_LINES = [
  [/^(good ?(morning|moring|mrng)|gm)$/, "Good morning! Have a lovely day."],
  [/^(good ?(night|nite|nyt)|gn)$/, "Good night! Sweet dreams."],
  [/^(good ?afternoon)$/, "Good afternoon! Did you have your lunch?"],
  [/^(good ?evening)$/, "Good evening! How was your day?"],
  [
    /^((h+i+|h+e+y+|h+e+l+o+) )?how (are|r) (you|u)$/,
    "I am fine, thank you! How are you?",
  ],
  [/^(h+i+|h+e+y+|h+e+l+o+)$/, "Hiii! How are you?"],
  [/^bab(y+|u)$/, "Yes baby, tell me."],
];
const voiceKey = (_0xa6f366) =>
  String(_0xa6f366 || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ")
    .replace(/ +/g, " ")
    .trim();
function customVoiceFor(_0x3757d9) {
  const _0x11115b = voiceKey(_0x3757d9);
  if (_0x11115b) {
    return (settings.customVoices || []).find(
      (_0x44f3d8) => _0x44f3d8.word === _0x11115b,
    );
  } else {
    return undefined;
  }
}
function voiceLineFor(_0x17e574) {
  const _0x2bce05 = String(_0x17e574 || "")
    .toLowerCase()
    .replace(/[^a-z ]+/g, " ")
    .replace(/ +/g, " ")
    .trim()
    .replace(/ (baby|dear|jaan|ji|bro|rahul)$/, "");
  return (
    VOICE_LINES.find(([_0x4be1ba]) => _0x4be1ba.test(_0x2bce05))?.[1] || ""
  );
}
const GIRL_VOICES = [
  "en-IN-NeerjaNeural",
  "en-US-AvaNeural",
  "en-GB-SoniaNeural",
  "en-US-EmmaNeural",
  "hi-IN-SwaraNeural",
  "en-AU-NatashaNeural",
  "en-US-JennyNeural",
  "en-GB-LibbyNeural",
];
let voiceTurn = Math.floor(Math.random() * GIRL_VOICES.length);
async function edgeTts(_0x444a07, _0x6b306f) {
  const { default: _0x3dd80f } = await import("ws");
  const _0x1cb137 = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
  let _0x5dcb72 = Math.floor(Date.now() / 1000) + 11644473600;
  _0x5dcb72 -= _0x5dcb72 % 300;
  const _0x5d2570 = _0x1af6c2
    .createHash("sha256")
    .update(`${BigInt(_0x5dcb72) * 0x989680n}${_0x1cb137}`)
    .digest("hex")
    .toUpperCase();
  const _0x5bd900 = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${_0x1cb137}&Sec-MS-GEC=${_0x5d2570}&Sec-MS-GEC-Version=1-143.0.3650.75&ConnectionId=${_0x1af6c2.randomBytes(16).toString("hex")}`;
  return new Promise((_0x47487e, _0x59d7c7) => {
    const _0x1c2c40 = new _0x3dd80f(_0x5bd900, {
      headers: {
        Origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0",
        Cookie: `muid=${_0x1af6c2.randomBytes(16).toString("hex").toUpperCase()};`,
      },
    });
    const _0x42080a = [];
    let _0x35fbe5 = false;
    const _0x34c23e = (_0x3df55d) => {
      if (_0x35fbe5) {
        return;
      }
      _0x35fbe5 = true;
      clearTimeout(_0x1c23da);
      try {
        _0x1c2c40.close();
      } catch {}
      if (_0x3df55d || !_0x42080a.length) {
        _0x59d7c7(_0x3df55d || new Error("no audio"));
      } else {
        _0x47487e(Buffer.concat(_0x42080a));
      }
    };
    const _0x1c23da = setTimeout(
      () => _0x34c23e(new Error("voice timeout")),
      15000,
    );
    _0x1c2c40.on("open", () => {
      const _0x32ccb2 = new Date().toString();
      _0x1c2c40.send(`X-Timestamp:${_0x32ccb2}\r
Content-Type:application/json; charset=utf-8\r
Path:speech.config\r
\r
{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}`);
      const _0xde629b = _0x444a07.replace(/[<>&"']/g, " ");
      _0x1c2c40.send(`X-RequestId:${_0x1af6c2.randomBytes(16).toString("hex")}\r
Content-Type:application/ssml+xml\r
X-Timestamp:${_0x32ccb2}Z\r
Path:ssml\r
\r
<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='${_0x6b306f}'><prosody pitch='+12Hz' rate='+0%'>${_0xde629b}</prosody></voice></speak>`);
    });
    _0x1c2c40.on("message", (_0x277c3d, _0x1f6a95) => {
      if (_0x1f6a95) {
        const _0x221aa4 = _0x277c3d.readUInt16BE(0);
        if (
          _0x277c3d
            .subarray(2, 2 + _0x221aa4)
            .toString()
            .includes("Path:audio")
        ) {
          const _0x5bdcff = _0x277c3d.subarray(2 + _0x221aa4);
          if (_0x5bdcff.length) {
            _0x42080a.push(_0x5bdcff);
          }
        }
      } else if (_0x277c3d.toString().includes("Path:turn.end")) {
        _0x34c23e();
      }
    });
    _0x1c2c40.on("error", _0x34c23e);
    _0x1c2c40.on("close", () =>
      _0x34c23e(
        _0x42080a.length ? undefined : new Error("voice connection closed"),
      ),
    );
  });
}
async function girlVoice(_0x2af1d2) {
  const _0x208b90 = voiceTurn++;
  try {
    return await edgeTts(
      _0x2af1d2,
      GIRL_VOICES[_0x208b90 % GIRL_VOICES.length],
    );
  } catch (_0x3b6e5f) {
    console.log("[AUTOVOICE] Edge voice:", _0x3b6e5f?.message || _0x3b6e5f);
  }
  const _0x300b61 = ["en-IN", "en-GB", "en-US", "en-AU"];
  const _0x5388c6 = [1.12, 1.22, 1.3];
  let _0x1036ce = null;
  try {
    const _0x11c785 = await fetch(
      `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(_0x2af1d2)}&tl=${_0x300b61[_0x208b90 % _0x300b61.length]}&client=tw-ob`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0",
        },
        signal: AbortSignal.timeout(15000),
      },
    );
    if (_0x11c785.ok) {
      _0x1036ce = Buffer.from(await _0x11c785.arrayBuffer());
    }
  } catch {}
  if (!_0x1036ce || !isValidAudioBuffer(_0x1036ce, 1024)) {
    _0x1036ce = await fetchTtsAudioBuffer(_0x2af1d2);
  }
  if (!_0x1036ce) {
    return null;
  }
  const _0x51667d = _0x5388c6[_0x208b90 % _0x5388c6.length];
  const _0x4d071c = await ffmpegConvert(_0x1036ce, "mp3", [
    "-af",
    `aresample=44100,asetrate=${Math.round(_0x51667d * 44100)},aresample=48000,atempo=${(1.06 / _0x51667d).toFixed(2)}`,
    "-vn",
  ]);
  return _0x4d071c || _0x1036ce;
}
const voiceSentAt = new Map();
async function sendAutoVoice(
  _0x626b76,
  _0x551c73,
  _0x50d32b,
  _0x405a8f,
  _0x1b9807 = settings.voiceUrl,
) {
  const _0x2439ef = `${sessionUser(_0x626b76)}:${_0x551c73}:${_0x405a8f}`;
  if (Date.now() - (voiceSentAt.get(_0x2439ef) || 0) < 3000) {
    return;
  }
  if (voiceSentAt.size > 500) {
    voiceSentAt.clear();
  }
  voiceSentAt.set(_0x2439ef, Date.now());
  try {
    const _0x56c303 = _0x1b9807
      ? await downloadSound(_0x1b9807)
      : await girlVoice(_0x405a8f);
    if (!_0x56c303) {
      throw new Error("no voice audio");
    }
    const _0xc9de6f = await ffmpegConvert(_0x56c303, "ogg", [
      "-vn",
      "-ac",
      "1",
      "-c:a",
      "libopus",
    ]);
    const _0x5d1646 = {
      audio: _0x56c303,
      mimetype: "audio/mpeg",
      ptt: false,
    };
    const _0x46ec3b = {
      quoted: _0x50d32b,
    };
    await _0x626b76.sendMessage(
      _0x551c73,
      _0xc9de6f
        ? {
            audio: _0xc9de6f,
            mimetype: "audio/ogg; codecs=opus",
            ptt: true,
          }
        : _0x5d1646,
      _0x46ec3b,
    );
  } catch (_0x3c6a31) {
    console.log("[AUTOVOICE]", _0x3c6a31?.message || _0x3c6a31);
  }
}
async function runSetup(_0x797ed2, _0x2e389f, _0x2c0518, _0x2ed88b) {
  const _0x32431e = (_0x4fba66) =>
    _0x797ed2.sendMessage(
      _0x2e389f,
      {
        text: _0x4fba66,
      },
      {
        quoted: _0x2c0518,
      },
    );
  const _0xee5858 = dp();
  const [_0x539284, ..._0x367141] = _0x2ed88b.split(/\s+/);
  const _0x2ef4c8 = (_0x539284 || "").toLowerCase();
  const _0x4c85fb = _0x367141.join(" ").trim();
  const _0x586f73 = {};
  if (_0x2ef4c8 === "owner" && _0x4c85fb) {
    _0x586f73.ownerName = _0x4c85fb;
  } else if (_0x2ef4c8 === "bot" && _0x4c85fb) {
    _0x586f73.botName = _0x4c85fb;
  } else if (_0x2ef4c8 === "number") {
    let _0x3d6710 = _0x4c85fb.replace(/\D/g, "");
    if (_0x3d6710.length === 10) {
      _0x3d6710 = `91${_0x3d6710}`;
    }
    if (_0x3d6710.length < 7) {
      return _0x32431e(`Usage: ${_0xee5858}setup number 919356730236`);
    }
    _0x586f73.ownerNumber = _0x3d6710;
  } else if (_0x2ef4c8 === "image") {
    let _0x1263e9 = extractFirstUrl(_0x4c85fb);
    if (!_0x1263e9) {
      const _0x1f7dc5 = await downloadQuotedOrCurrentBuffer(_0x2c0518);
      if (_0x1f7dc5?.mediaType !== "image") {
        return _0x32431e(
          `Reply to a photo with ${_0xee5858}setup image (or ${_0xee5858}setup image <link>)`,
        );
      }
      const _0x2f9fcc = await uploadToUrl(_0x1f7dc5).catch(() => null);
      if (!_0x2f9fcc || _0x2f9fcc.note) {
        return _0x32431e("❌ Image upload failed. Please try again.");
      }
      _0x1263e9 = _0x2f9fcc.url;
    }
    const _0x13bd78 = {
      menuImage: _0x1263e9,
      tableImage: _0x1263e9,
      aliveImage: _0x1263e9,
      menuImageMode: "default",
    };
    Object.assign(_0x586f73, _0x13bd78);
  } else if (
    _0x2ef4c8 === "prefix" &&
    /^[^\p{L}\p{N}\s]{1,5}$/u.test(_0x4c85fb)
  ) {
    const _0x4a7bdb = {
      prefix: _0x4c85fb,
      noprefix: false,
    };
    Object.assign(_0x586f73, _0x4a7bdb);
  } else if (_0x2ef4c8) {
    return _0x32431e(
      `Usage: ${_0xee5858}setup owner | bot | number | image | prefix`,
    );
  }
  Object.assign(settings, _0x586f73);
  syncConfigFromSettings();
  saveSettings(settings);
  const _0x3c9bdc = storageStatus();
  await _0x32431e(
    [
      `⚙️ *SETUP*${_0x2ef4c8 ? " — updated ✅" : ""}`,
      "",
      `👑 Owner name : ${CONFIG.OWNER_NAME}`,
      `🤖 Bot name : ${CONFIG.BOT_NAME}`,
      `📱 Owner number : ${CONFIG.OWNER_NUMBER || "Not set"}`,
      `🖼️ Bot image : ${CONFIG.MENU_IMAGE}`,
      "",
      _0x3c9bdc,
      "",
      "*Change:*",
      `${_0xee5858}setup owner Rahul`,
      `${_0xee5858}setup bot RAHUL AI`,
      `${_0xee5858}setup number 919356730236`,
      `${_0xee5858}setup image  (reply to a photo)`,
      `${_0xee5858}setup prefix !`,
    ].join("\n"),
  );
}
function attachMessageHandlers(_0x4b5d0d, { isExtra = false } = {}) {
  if (!isExtra) {
    loadChats();
    ensureFfmpeg();
    trackRelayed(_0x4b5d0d);
    _0x4b5d0d.ev.on("messaging-history.set", ({ messages: _0x3b816d }) => {
      for (const _0x2992d9 of _0x3b816d || []) {
        rememberChat(_0x2992d9);
      }
    });
  }
  _0x4b5d0d.ev.on(
    "messages.upsert",
    async ({ messages: _0x2fb5a7, type: _0x3af27d }) => {
      if (!Array.isArray(_0x2fb5a7) || _0x2fb5a7.length === 0) {
        return;
      }
      for (let _0x449f6e of _0x2fb5a7) {
        replyContext.enterWith("");
        if (!_0x449f6e?.message) {
          continue;
        }
        const _0x3804d8 = _0x449f6e.key.remoteJid || "";
        if (_0x3804d8 === "status@broadcast") {
          if (settings.autostatusview) {
            await markStatusViewed(_0x4b5d0d, _0x449f6e);
          }
          continue;
        }
        if (!isExtra) {
          rememberChat(_0x449f6e);
          rememberOwnKey(_0x449f6e);
        }
        if (_0x3af27d !== "notify") {
          continue;
        }
        const _0x279f95 = _0x449f6e;
        if (!isExtra) {
          await handleAntiDelete(_0x4b5d0d, _0x449f6e).catch((_0x13170c) =>
            console.log("[ANTIDELETE]", _0x13170c?.message || _0x13170c),
          );
        }
        const _0x296ded = unwrapMessageNode(_0x449f6e.message);
        const _0x312599 = Boolean(
          _0x296ded?.buttonsResponseMessage ||
          _0x296ded?.templateButtonReplyMessage ||
          _0x296ded?.interactiveResponseMessage,
        );
        const _0x208d12 = Boolean(_0x449f6e.message.pollUpdateMessage);
        if (_0x208d12) {
          const _0x30b5ba = readPollTap(_0x4b5d0d, _0x449f6e);
          if (!_0x30b5ba) {
            continue;
          }
          if (
            getMode(_0x4b5d0d, isExtra) === "private" &&
            !_0x449f6e.key.fromMe &&
            (!!isExtra || !isOwnerNumber(_0x449f6e))
          ) {
            continue;
          }
          if (/^(toggle_|\.menu|\.settings|\.mode )/.test(_0x30b5ba)) {
            const _0x3d4770 =
              _0x449f6e.message.pollUpdateMessage.pollCreationMessageKey.id;
            pollButtons.delete(_0x3d4770);
            await _0x4b5d0d
              .sendMessage(_0x3804d8, {
                delete: {
                  remoteJid: _0x3804d8,
                  id: _0x3d4770,
                  fromMe: true,
                },
              })
              .catch(() => {});
          }
          const _0x2a8d55 = {
            conversation: _0x30b5ba,
          };
          _0x449f6e = {
            key: _0x449f6e.key,
            pushName: _0x449f6e.pushName,
            message: _0x2a8d55,
          };
        }
        const _0x545930 = normalizeJid(
          _0x449f6e.key.fromMe
            ? _0x4b5d0d.user?.id
            : _0x449f6e.key.participant || _0x3804d8,
        );
        let _0x365f1c = extractText(_0x449f6e);
        let _0x28b6a8 = _0x208d12 || _0x312599;
        const _0x300f6b =
          _0x449f6e.message?.extendedTextMessage?.contextInfo?.stanzaId;
        if (/^\d{1,2}$/.test(_0x365f1c) && numberMenus.has(_0x300f6b)) {
          const _0x497582 = numberMenus.get(_0x300f6b)[Number(_0x365f1c) - 1];
          if (_0x497582) {
            _0x365f1c = _0x497582;
            _0x28b6a8 = true;
          }
        }
        const _0x283a45 =
          !isExtra && Boolean(_0x449f6e.key.fromMe || isOwnerNumber(_0x449f6e));
        const _0x38c4e2 = Boolean(_0x449f6e.key.fromMe) || _0x283a45;
        const _0x587308 =
          _0x38c4e2 || getMode(_0x4b5d0d, isExtra) !== "private";
        if (!_0x449f6e.key.fromMe) {
          knownUsers.add(_0x545930);
        }
        if (settings.autoread && !_0x449f6e.key.fromMe) {
          _0x4b5d0d.readMessages([_0x449f6e.key]).catch(() => {});
        }
        if (
          settings.afk &&
          !isExtra &&
          !_0x449f6e.key.fromMe &&
          !_0x3804d8.endsWith("@g.us") &&
          !_0x3804d8.endsWith("@newsletter") &&
          Date.now() - (afkReplied.get(_0x3804d8) || 0) > 600000
        ) {
          afkReplied.set(_0x3804d8, Date.now());
          const _0x1d1739 = {
            quoted: _0x449f6e,
          };
          await _0x4b5d0d
            .sendMessage(
              _0x3804d8,
              {
                text: `💤 *${CONFIG.OWNER_NAME} is away*
${settings.afk}`,
              },
              _0x1d1739,
            )
            .catch(() => {});
        }
        if (
          settings.autovv &&
          !_0x449f6e.key.fromMe &&
          isViewOnceMsg(_0x449f6e)
        ) {
          try {
            const _0x400d59 = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            const _0x536db2 = normalizeJid(_0x4b5d0d.user?.id || _0x3804d8);
            if (_0x400d59?.buffer && _0x536db2) {
              const _0x1deb8f = `👁️ *${CONFIG.BOT_NAME} AutoVV*
From: ${_0x545930}
${_0x400d59.caption || ""}`.trim();
              if (_0x400d59.mediaType === "image") {
                await _0x4b5d0d
                  .sendMessage(_0x536db2, {
                    image: _0x400d59.buffer,
                    caption: _0x1deb8f,
                  })
                  .catch(() => {});
              } else if (_0x400d59.mediaType === "video") {
                await _0x4b5d0d
                  .sendMessage(_0x536db2, {
                    video: _0x400d59.buffer,
                    caption: _0x1deb8f,
                  })
                  .catch(() => {});
              }
            }
          } catch {}
        }
        const _0x21743b = {
          toggle_autostatusview: "autostatusview",
          toggle_autoreact: "autoreact",
          toggle_autodl: "autodl",
          toggle_alwaysonline: "alwaysonline",
          toggle_autoping: "autoping",
          toggle_autoread: "autoread",
          toggle_noprefix: "noprefix",
          toggle_chatbot: "chatbot",
          toggle_autovv: "autovv",
          toggle_autoupdate: "autoupdate",
          toggle_autobgm: "autobgm",
          toggle_autovoice: "autovoice",
        };
        if (_0x21743b[_0x365f1c]) {
          if (!_0x283a45) {
            continue;
          }
          const _0x18cae3 = _0x21743b[_0x365f1c];
          settings[_0x18cae3] = !settings[_0x18cae3];
          saveSettings(settings);
          if (_0x18cae3 === "alwaysonline") {
            await syncAllAlwaysOnlinePresence();
          }
          const _0x1c1025 =
            TOGGLES.find(([_0x194b8f]) => _0x194b8f === _0x18cae3)?.[1] ||
            _0x18cae3;
          await sendSettings(
            _0x4b5d0d,
            _0x3804d8,
            _0x449f6e,
            `${_0x1c1025}: ${settings[_0x18cae3] ? "ON ✅" : "OFF ❌"}`,
          );
          continue;
        }
        const _0x73fdda = {
          cmd_menu: `${CONFIG.PREFIX}menu`,
          cmd_menu2: `${CONFIG.PREFIX}menu2`,
          cmd_ping: `${CONFIG.PREFIX}ping`,
          cmd_ping2: `${CONFIG.PREFIX}ping2`,
          cmd_settings: `${CONFIG.PREFIX}settings`,
        };
        const _0x465d92 = _0x73fdda[_0x365f1c] || _0x365f1c;
        if (settings.alwaysonline) {
          syncAlwaysOnlinePresence(_0x4b5d0d);
        }
        if (settings.autoreact && !_0x449f6e.key.fromMe && !_0x208d12) {
          const _0x15cfdf =
            AUTO_REACT_EMOJIS[
              Math.floor(Math.random() * AUTO_REACT_EMOJIS.length)
            ];
          const _0x45f37c = {
            text: _0x15cfdf,
            key: _0x449f6e.key,
          };
          const _0x2b51b9 = {
            react: _0x45f37c,
          };
          _0x4b5d0d.sendMessage(_0x3804d8, _0x2b51b9).catch(() => {});
        }
        const _0x28de78 = _0x465d92.match(/^rahulai\s*=\s*(.+)$/i);
        if (_0x28de78) {
          if (!_0x587308) {
            continue;
          }
          await connectWithSessionId(
            _0x4b5d0d,
            _0x3804d8,
            _0x449f6e,
            _0x28de78[1],
          );
          continue;
        }
        const _0x43ed11 =
          _0x449f6e.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const _0x7f77af =
          Boolean(_0x43ed11) &&
          (_0x449f6e.message?.extendedTextMessage?.contextInfo?.remoteJid ===
            "status@broadcast" ||
            Boolean(_0x43ed11.videoMessage || _0x43ed11.imageMessage));
        if (
          _0x587308 &&
          _0x7f77af &&
          /^(send|sent|give)$/i.test(_0x465d92.trim())
        ) {
          try {
            if (_0x43ed11.videoMessage) {
              const _0xb1760b = await downloadContentFromMessage(
                _0x43ed11.videoMessage,
                "video",
              );
              const _0x4e243e = [];
              for await (const _0xd44648 of _0xb1760b) {
                _0x4e243e.push(_0xd44648);
              }
              const _0x596371 = Buffer.concat(_0x4e243e);
              const _0x2b6b70 = String(
                _0x43ed11.videoMessage.caption || settings.statusCaption || "",
              ).trim();
              const _0x59aa9a = {
                video: _0x596371,
                ...(_0x2b6b70
                  ? {
                      caption: _0x2b6b70,
                    }
                  : {}),
              };
              const _0x44e4c4 = {
                quoted: _0x449f6e,
              };
              await _0x4b5d0d.sendMessage(_0x3804d8, _0x59aa9a, _0x44e4c4);
              const _0x1c704d = await convertVideoToMp3(_0x596371);
              const _0x148096 = {
                quoted: _0x449f6e,
              };
              if (_0x1c704d) {
                await _0x4b5d0d.sendMessage(
                  _0x3804d8,
                  {
                    audio: _0x1c704d,
                    mimetype: "audio/mpeg",
                    ptt: false,
                  },
                  _0x148096,
                );
              }
            } else if (_0x43ed11.imageMessage) {
              const _0x384c2e = await downloadContentFromMessage(
                _0x43ed11.imageMessage,
                "image",
              );
              const _0x151cc5 = [];
              for await (const _0x3c1f19 of _0x384c2e) {
                _0x151cc5.push(_0x3c1f19);
              }
              const _0x28951e = String(
                _0x43ed11.imageMessage.caption || settings.statusCaption || "",
              ).trim();
              const _0x18f36b = {
                quoted: _0x449f6e,
              };
              await _0x4b5d0d.sendMessage(
                _0x3804d8,
                {
                  image: Buffer.concat(_0x151cc5),
                  ...(_0x28951e
                    ? {
                        caption: _0x28951e,
                      }
                    : {}),
                },
                _0x18f36b,
              );
            }
          } catch {}
          continue;
        }
        if (settings.autovoice && /@(s\.whatsapp\.net|lid)$/.test(_0x3804d8)) {
          const _0x3499b4 = [_0x4b5d0d.user?.id, _0x4b5d0d.user?.lid].map(
            (_0x3f8ff2) => String(_0x3f8ff2 || "").split(/[:@]/)[0],
          );
          const _0x29c8e3 =
            !_0x449f6e.key.fromMe ||
            _0x3499b4.includes(_0x3804d8.split("@")[0]);
          const _0x2ed297 = _0x29c8e3 && customVoiceFor(_0x465d92);
          if (_0x2ed297) {
            sendAutoVoice(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e,
              _0x2ed297.word,
              _0x2ed297.url,
            );
            continue;
          }
          const _0x4489c3 = _0x29c8e3 && voiceLineFor(_0x465d92);
          if (_0x4489c3) {
            sendAutoVoice(_0x4b5d0d, _0x3804d8, _0x449f6e, _0x4489c3);
            continue;
          }
        }
        let _0x296c0c = _0x465d92.startsWith(CONFIG.PREFIX);
        let _0x52234f = _0x296c0c
          ? _0x465d92.slice(CONFIG.PREFIX.length).trim()
          : _0x465d92.trim();
        const _0x53aa69 =
          _0x283a45 &&
          _0x465d92
            .trim()
            .match(/^[^\p{L}\p{N}\s]{0,5}((?:setprefix|noprefix)(?:\s.*)?)$/iu);
        if (_0x53aa69) {
          _0x52234f = _0x53aa69[1];
        } else if (_0x28b6a8 && !_0x296c0c) {
          _0x52234f = _0x52234f.replace(/^[^\p{L}\p{N}\s]+/u, "");
        }
        _0x52234f = _0x52234f.replace(/^setvoice\s*=\s*/i, "setvoice ");
        const [_0x4cb363, ..._0x59828f] = _0x52234f.split(/\s+/);
        let _0x32f1b3 = (_0x4cb363 || "").toLowerCase();
        if (
          _0x32f1b3 === "menu" &&
          (_0x59828f[0] === "2" || _0x59828f[0] === "3")
        ) {
          _0x32f1b3 += _0x59828f[0];
        }
        const _0xf3d5b9 =
          KNOWN_COMMANDS.has(_0x32f1b3) &&
          (Boolean(_0x53aa69) ||
            _0x28b6a8 ||
            Boolean(_0x73fdda[_0x365f1c]) ||
            settings.noprefix !== _0x296c0c);
        const _0x4cfb46 = unwrapMessageNode(_0x449f6e.message);
        if (
          settings.autodl &&
          !_0xf3d5b9 &&
          _0x587308 &&
          !_0x3804d8.endsWith("@newsletter") &&
          !_0x4cfb46?.imageMessage &&
          !_0x4cfb46?.videoMessage
        ) {
          const _0xdaa5ee = findSocialLink(_0x465d92);
          if (_0xdaa5ee) {
            const _0x23a538 = {
              text: "⏳",
              key: _0x449f6e.key,
            };
            const _0x12efab = {
              react: _0x23a538,
            };
            _0x4b5d0d.sendMessage(_0x3804d8, _0x12efab).catch(() => {});
            runSocialDownload(_0x4b5d0d, _0x3804d8, _0x449f6e, _0xdaa5ee, true)
              .then(() =>
                _0x4b5d0d.sendMessage(_0x3804d8, {
                  react: {
                    text: "📥",
                    key: _0x449f6e.key,
                  },
                }),
              )
              .catch(() => {});
            continue;
          }
        }
        if (!_0x53aa69 && !_0x28b6a8 && !_0x73fdda[_0x365f1c]) {
          if (settings.noprefix && _0x296c0c) {
            continue;
          }
          if (!settings.noprefix && !_0x296c0c) {
            continue;
          }
        }
        if (
          !KNOWN_COMMANDS.has(_0x32f1b3) &&
          settings.chatbot &&
          !_0x449f6e.key.fromMe &&
          _0x465d92.trim()
        ) {
          if (!_0x587308) {
            continue;
          }
          try {
            const _0x21f75a = await askGeminiChatbot(_0x465d92.trim());
            const _0x5382ce = {
              text: _0x21f75a,
            };
            const _0x413f06 = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d
              .sendMessage(_0x3804d8, _0x5382ce, _0x413f06)
              .catch(() => {});
          } catch {}
          continue;
        }
        if (!KNOWN_COMMANDS.has(_0x32f1b3)) {
          continue;
        }
        if (!_0x587308) {
          continue;
        }
        const _0x3e40e1 = _0x59828f.join(" ").trim();
        enableThemedReplies(_0x4b5d0d);
        replyContext.enterWith(
          UNTHEMED_COMMANDS.has(_0x32f1b3) ? "" : _0x32f1b3,
        );
        const _0x5b079b = (_0x3b076a) =>
          _0x4b5d0d.sendMessage(
            _0x3804d8,
            {
              text: _0x3b076a,
            },
            {
              quoted: _0x449f6e,
            },
          );
        if (ADMIN_COMMANDS.has(_0x32f1b3) && !_0x283a45) {
          if (!isExtra) {
            await _0x5b079b("❌ Owner only command.");
          }
          continue;
        }
        if (_0x32f1b3 === "mode" && !_0x38c4e2) {
          if (!isExtra) {
            await _0x5b079b("❌ Owner only command.");
          }
          continue;
        }
        if (settings.commandReact) {
          _0x4b5d0d
            .sendMessage(_0x3804d8, {
              react: {
                text: commandReact(_0x32f1b3),
                key: _0x449f6e.key,
              },
            })
            .catch(() => {});
        }
        if (
          settings.autobgm &&
          _0x32f1b3 !== "autobgm" &&
          _0x32f1b3 !== "autovoice"
        ) {
          sendBgm(_0x4b5d0d, _0x3804d8, _0x449f6e);
        }
        switch (_0x32f1b3) {
          case "autobgm":
          case "autovoice": {
            const _0xdbce66 = (_0x59828f[0] || "").toLowerCase();
            const _0x27a15b = _0x32f1b3 === "autobgm" ? "bgmUrl" : "voiceUrl";
            if (_0xdbce66 === "set") {
              const _0x1315ae = extractFirstUrl(_0x3e40e1);
              if (!_0x1315ae) {
                return _0x5b079b(`Usage: ${dp()}${_0x32f1b3} set <mp3 link>`);
              }
              settings[_0x27a15b] = _0x1315ae;
              saveSettings(settings);
              await _0x5b079b(`✅ ${_0x32f1b3} audio saved.`);
              break;
            }
            if (!["on", "off"].includes(_0xdbce66)) {
              return _0x5b079b(
                `Usage: ${dp()}${_0x32f1b3} on | off | set <mp3 link>`,
              );
            }
            settings[_0x32f1b3] = _0xdbce66 === "on";
            saveSettings(settings);
            await _0x5b079b(
              `✅ *${_0x32f1b3}* is now *${_0xdbce66.toUpperCase()}*`,
            );
            break;
          }
          case "backup": {
            const _0x260d27 = Object.fromEntries(
              Object.entries(settings).filter(
                ([_0x1e56fd, _0x3d2e4d]) =>
                  _0x1e56fd === "prefix" ||
                  _0x1e56fd === "noprefix" ||
                  JSON.stringify(_0x3d2e4d) !==
                    JSON.stringify(BASE_SETTINGS[_0x1e56fd]),
              ),
            );
            await _0x5b079b(
              "In Render → Environment, create a variable named BOT_SETTINGS and paste the whole message below as its value 👇",
            );
            await _0x5b079b(JSON.stringify(_0x260d27));
            break;
          }
          case "commandreact": {
            const _0x2d4841 = (_0x59828f[0] || "").toLowerCase();
            if (!["on", "off"].includes(_0x2d4841)) {
              return _0x5b079b(`Usage: ${dp()}commandreact on | off`);
            }
            settings.commandReact = _0x2d4841 === "on";
            saveSettings(settings);
            await _0x5b079b(
              `✅ Command react is now *${_0x2d4841.toUpperCase()}*`,
            );
            break;
          }
          case "setvoice": {
            const _0x46f69e = settings.customVoices || [];
            if (_0x59828f[0]?.toLowerCase() === "list") {
              return _0x5b079b(
                _0x46f69e.length
                  ? _0x46f69e
                      .map(
                        (_0x3a2ee8) =>
                          `🎤 ${_0x3a2ee8.word} → ${_0x3a2ee8.url}`,
                      )
                      .join("\n")
                  : "No custom voice is set.",
              );
            }
            if (_0x59828f[0]?.toLowerCase() === "del") {
              const _0x3a61c8 = voiceKey(_0x59828f.slice(1).join(" "));
              settings.customVoices = _0x46f69e.filter(
                (_0x24a495) => _0x24a495.word !== _0x3a61c8,
              );
              saveSettings(settings);
              return _0x5b079b(
                _0x46f69e.length > settings.customVoices.length
                  ? `✅ Voice removed: ${_0x3a61c8}`
                  : "That message is not set.",
              );
            }
            const _0x51f87a = extractFirstUrl(_0x3e40e1);
            const _0x89b8f3 = _0x51f87a
              ? _0x3e40e1
                  .replace(_0x51f87a, "")
                  .split(",")
                  .map(voiceKey)
                  .filter(Boolean)
              : [];
            if (!_0x89b8f3.length) {
              return _0x5b079b(`Usage:
${dp()}setvoice <mp3 url> hi, hello
${dp()}setvoice list
${dp()}setvoice del hi`);
            }
            settings.customVoices = [
              ..._0x46f69e.filter(
                (_0x209998) => !_0x89b8f3.includes(_0x209998.word),
              ),
              ..._0x89b8f3.map((_0x2e8d38) => ({
                word: _0x2e8d38,
                url: _0x51f87a,
              })),
            ];
            saveSettings(settings);
            await _0x5b079b(
              `✅ Voice saved: ${_0x89b8f3.join(", ")}${
                settings.autovoice
                  ? ""
                  : `
Now type ${dp()}autovoice on.`
              }`,
            );
            break;
          }
          case "fullpp": {
            const _0x32255a = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            if (
              !_0x32255a?.buffer ||
              !_0x32255a.mimetype.startsWith("image/")
            ) {
              return _0x5b079b("Reply to an Image");
            }
            try {
              await updateFullPP(_0x4b5d0d, _0x32255a.buffer);
              await _0x5b079b("Profile Picture Updated");
              const _0x4960cd = await _0x4b5d0d
                .profilePictureUrl(
                  String(_0x4b5d0d.user?.id || "").split(/[:@]/)[0] +
                    "@s.whatsapp.net",
                  "image",
                )
                .catch(() => "");
              if (_0x4960cd) {
                await _0x4b5d0d
                  .sendMessage(_0x3804d8, {
                    image: {
                      url: _0x4960cd,
                    },
                    caption: "Current profile picture on the server",
                  })
                  .catch(() => {});
              }
            } catch (_0x709578) {
              console.log("[FULLPP]", _0x709578?.message || _0x709578);
              await _0x5b079b(
                "Failed to update profile picture: " +
                  (_0x709578?.message || _0x709578),
              );
            }
            break;
          }
          case "alive": {
            await sendAlive(_0x4b5d0d, _0x3804d8, _0x449f6e);
            break;
          }
          case "setaliveimg": {
            const _0x301a9b = extractFirstUrl(_0x3e40e1);
            if (_0x301a9b) {
              settings.aliveImage = _0x301a9b;
              saveSettings(settings);
              syncConfigFromSettings();
              await _0x5b079b(`✅ Alive image updated:
${_0x301a9b}`);
              break;
            }
            const _0x211071 = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            if (!_0x211071?.buffer) {
              return _0x5b079b(
                "Usage: setaliveimg <url> (or reply to an image)",
              );
            }
            const _0x27433c = {
              method: "POST",
              headers: {
                "Content-Type": "application/octet-stream",
              },
              body: _0x211071.buffer,
            };
            const _0x18245e = await fetch(
              "https://sam-cdn.zone.id/upload",
              _0x27433c,
            );
            const _0x519ac9 = await _0x18245e.json().catch(() => ({}));
            const _0x57cf67 =
              typeof _0x519ac9.upload === "string"
                ? _0x519ac9.upload
                : _0x519ac9.upload?.url;
            if (!_0x18245e.ok || !_0x519ac9?.success || !_0x57cf67) {
              return _0x5b079b("❌ Alive image upload failed.");
            }
            settings.aliveImage = _0x57cf67;
            saveSettings(settings);
            syncConfigFromSettings();
            await _0x5b079b(`✅ Alive image uploaded & updated:
${_0x57cf67}`);
            break;
          }
          case "ping3": {
            const _0x543c2c = Date.now();
            const _0x28d219 = {
              text: "🚀",
              key: _0x449f6e.key,
            };
            const _0x162f93 = {
              react: _0x28d219,
            };
            if (settings.commandReact) {
              await _0x4b5d0d.sendMessage(_0x3804d8, _0x162f93).catch(() => {});
            }
            const _0x1ee808 = Date.now() - _0x543c2c;
            await _0x5b079b(`╭───🚀 *${CONFIG.BOT_NAME} PING3*
│ ⚡ Speed   : *${_0x1ee808}ms*
│ ⏱ Uptime  : *${formatUptime(Date.now() - startTime)}*
│ 💾 RSS RAM : *${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB*
╰───────────────`);
            break;
          }
          case "setping": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: setping ⚡ {bot} | {ms}ms | {uptime}");
            }
            settings.pingStyle = _0x3e40e1;
            saveSettings(settings);
            await _0x5b079b(`✅ Ping style saved:
\`${_0x3e40e1}\``);
            break;
          }
          case "chatbot":
          case "autovv": {
            const _0x29d884 = (_0x59828f[0] || "").toLowerCase();
            if (!["on", "off"].includes(_0x29d884)) {
              return _0x5b079b(`Usage: ${_0x32f1b3} on | off`);
            }
            settings[_0x32f1b3] = _0x29d884 === "on";
            saveSettings(settings);
            await _0x5b079b(
              `✅ *${_0x32f1b3}* is now *${_0x29d884.toUpperCase()}*`,
            );
            break;
          }
          case "creact":
          case "channelreact": {
            const _0x1599dd = _0x59828f[0] || "";
            const _0x1f3433 = _0x59828f[1] || "❤️";
            if (!_0x1599dd) {
              return _0x5b079b(
                "Usage: creact <whatsapp_channel_post_link> [emoji]",
              );
            }
            const _0x34bb3f = await reactToChannelLink(
              _0x4b5d0d,
              _0x1599dd,
              _0x1f3433,
            );
            await _0x5b079b(
              _0x34bb3f.ok
                ? `✅ Channel post react sent (${_0x34bb3f.emoji}).`
                : `⚠️ Channel react info: ${_0x34bb3f.reason}`,
            );
            break;
          }
          case "update": {
            const _0x4ff3c0 = (_0x59828f[0] || "").toLowerCase();
            try {
              if (_0x4ff3c0 === "now") {
                if (!_0x283a45) {
                  return _0x5b079b("❌ Owner only command.");
                }
                await _0x5b079b("🔄 Starting the update...");
                const _0x415b32 = await updater.redeploy();
                await _0x5b079b(
                  _0x415b32.ok
                    ? "✅ Render redeploy started. The bot will run the new code in 2-5 minutes."
                    : `⚠️ ${_0x415b32.reason}`,
                );
                if (_0x415b32.ok) {
                  settings.pendingUpdate = Date.now();
                  saveSettings(settings);
                  setTimeout(() => {
                    _0x5b079b(
                      "⚠️ Bot has not restarted. Check Render → Logs.",
                    ).catch(() => {});
                  }, 600000).unref();
                }
                break;
              }
              await _0x5b079b(
                `🔄 Checking GitHub repo *${CONFIG.GITHUB_REPO_LABEL}*...`,
              );
              const _0x337c7e = await updater.updateStatus(CONFIG.GITHUB_REPO);
              await sendUpdateCards(
                _0x4b5d0d,
                _0x3804d8,
                _0x337c7e,
                _0x337c7e.isNew ? "new" : "latest",
              );
            } catch (_0x22476f) {
              await _0x5b079b(
                `❌ Update failed: ${_0x22476f?.message || "error"}`,
              );
            }
            break;
          }
          case "sticker": {
            const _0x2a047e = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            if (
              !_0x2a047e ||
              !["image", "video"].includes(_0x2a047e.mediaType)
            ) {
              return _0x5b079b(
                `Reply to an image or short video with ${dp()}sticker`,
              );
            }
            const _0x3e71ed = await ffmpegConvert(_0x2a047e.buffer, "webp", [
              "-t",
              "6",
              "-vf",
              `scale=512:512:force_original_aspect_ratio=decrease,${_0x2a047e.mediaType === "video" ? "fps=12," : ""}format=rgba,pad=512:512:-1:-1:color=#00000000`,
              "-loop",
              "0",
              "-an",
              "-c:v",
              "libwebp",
              "-q:v",
              "60",
            ]);
            if (!_0x3e71ed) {
              return _0x5b079b("❌ Sticker conversion failed.");
            }
            const _0x4192ef = {
              sticker: _0x3e71ed,
            };
            const _0x475ff8 = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d.sendMessage(_0x3804d8, _0x4192ef, _0x475ff8);
            break;
          }
          case "toimg": {
            const _0x324f36 = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            if (_0x324f36?.mediaType !== "sticker") {
              return _0x5b079b(`Reply to a sticker with ${dp()}toimg`);
            }
            const _0x162795 = await ffmpegConvert(_0x324f36.buffer, "png", [
              "-frames:v",
              "1",
            ]);
            if (!_0x162795) {
              return _0x5b079b(
                "❌ Could not convert (animated stickers are not supported).",
              );
            }
            const _0xce1a13 = {
              image: _0x162795,
            };
            const _0x2e540d = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d.sendMessage(_0x3804d8, _0xce1a13, _0x2e540d);
            break;
          }
          case "weather": {
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${dp()}weather <city>`);
            }
            try {
              const _0x52a205 = await getJson(
                `https://wttr.in/${encodeURIComponent(_0x3e40e1)}?format=j1`,
              );
              const _0x49f69d = _0x52a205.current_condition[0];
              await _0x5b079b(`🌦️ *Weather: ${_0x3e40e1}*
🌡️ ${_0x49f69d.temp_C}°C (feels ${_0x49f69d.FeelsLikeC}°C)
☁️ ${_0x49f69d.weatherDesc?.[0]?.value}
💧 Humidity ${_0x49f69d.humidity}%
💨 Wind ${_0x49f69d.windspeedKmph} km/h`);
            } catch {
              await _0x5b079b("❌ Weather not found. Try again.");
            }
            break;
          }
          case "wiki": {
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${dp()}wiki <topic>`);
            }
            try {
              const _0x1ed1dc = await getJson(
                `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(_0x3e40e1.replace(/ /g, "_"))}`,
              );
              await _0x5b079b(`📚 *${_0x1ed1dc.title}*

${_0x1ed1dc.extract}

${_0x1ed1dc.content_urls?.mobile?.page || ""}`);
            } catch {
              await _0x5b079b("❌ Nothing found on Wikipedia.");
            }
            break;
          }
          case "define": {
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${dp()}define <english word>`);
            }
            try {
              const [_0x29d8d4] = await getJson(
                `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(_0x3e40e1)}`,
              );
              const _0x2ac178 = _0x29d8d4.meanings
                .slice(0, 3)
                .map(
                  (_0x5c5c6a) =>
                    `• _${_0x5c5c6a.partOfSpeech}_: ${_0x5c5c6a.definitions[0].definition}`,
                );
              await _0x5b079b(`📖 *${_0x29d8d4.word}* ${_0x29d8d4.phonetic || ""}

${_0x2ac178.join("\n")}`);
            } catch {
              await _0x5b079b("❌ Word not found.");
            }
            break;
          }
          case "remind": {
            const _0x34d2c9 = Number(_0x59828f[0]);
            const _0x4295d7 = _0x59828f.slice(1).join(" ").trim();
            if (!(_0x34d2c9 > 0) || !(_0x34d2c9 <= 1440) || !_0x4295d7) {
              return _0x5b079b(`Usage: ${dp()}remind <minutes 1-1440> <text>`);
            }
            setTimeout(() => {
              const _0x496757 = {
                quoted: _0x449f6e,
              };
              _0x4b5d0d
                .sendMessage(
                  _0x3804d8,
                  {
                    text: `⏰ *Reminder:* ${_0x4295d7}`,
                  },
                  _0x496757,
                )
                .catch(() => {});
            }, _0x34d2c9 * 60000);
            await _0x5b079b(
              `✅ I will remind you in ${_0x34d2c9} minute(s). A bot restart cancels reminders.`,
            );
            break;
          }
          case "poll": {
            const [_0x610f02, ..._0x589b2d] = _0x3e40e1
              .split("|")
              .map((_0x5360b2) => _0x5360b2.trim())
              .filter(Boolean);
            if (_0x589b2d.length < 2) {
              return _0x5b079b(
                `Usage: ${dp()}poll Question | Option 1 | Option 2`,
              );
            }
            await _0x4b5d0d.sendMessage(_0x3804d8, {
              poll: {
                name: _0x610f02,
                values: [...new Set(_0x589b2d)].slice(0, 12),
                selectableCount: 1,
              },
            });
            break;
          }
          case "groupinfo": {
            if (!_0x3804d8.endsWith("@g.us")) {
              return _0x5b079b("❌ Use this inside a group.");
            }
            try {
              const _0x4acb6b = await _0x4b5d0d.groupMetadata(_0x3804d8);
              const _0x248a3a = _0x4acb6b.participants.filter(
                (_0x58e8c) => _0x58e8c.admin,
              ).length;
              await _0x5b079b(
                `👥 *${_0x4acb6b.subject}*
• Members: ${_0x4acb6b.participants.length}
• Admins: ${_0x248a3a}
• Created: ${_0x4acb6b.creation ? new Date(_0x4acb6b.creation * 1000).toLocaleDateString("en-IN") : "-"}

${_0x4acb6b.desc || ""}`.trim(),
              );
            } catch (_0x2658b2) {
              await _0x5b079b(
                `❌ Could not read group info: ${_0x2658b2?.message || "error"}`,
              );
            }
            break;
          }
          case "afk": {
            if (!_0x449f6e.key.fromMe && (!_0x38c4e2 || !!isExtra)) {
              return _0x5b079b("❌ Owner only command.");
            }
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${dp()}afk <reason> | ${dp()}afk off`);
            }
            settings.afk = _0x3e40e1.toLowerCase() === "off" ? "" : _0x3e40e1;
            saveSettings(settings);
            afkReplied.clear();
            await _0x5b079b(
              settings.afk
                ? `💤 AFK is *ON*: ${settings.afk}`
                : "✅ AFK is *OFF*",
            );
            break;
          }
          case "repo": {
            await _0x5b079b(`💻 *${CONFIG.BOT_NAME} REPO*
https://github.com/${CONFIG.GITHUB_REPO}

⭐ Star and 🍴 Fork it`);
            break;
          }
          case "listcmd": {
            await _0x5b079b(buildListCmd());
            break;
          }
          case "list2": {
            await _0x5b079b(buildListCmd2());
            break;
          }
          case "clear": {
            if (isExtra || !_0x38c4e2) {
              return _0x5b079b("❌ Owner only command.");
            }
            if (_0x3e40e1) {
              break;
            }
            let _0x270697 = await clearAllChats(_0x4b5d0d);
            let _0x59546c = "";
            if (/not synchronized/i.test(_0x270697.error)) {
              await _0x5b079b(
                "⏳ Syncing chat data. Keep WhatsApp open on your phone...",
              );
              const _0x4c55fd = await syncChatState(_0x4b5d0d).catch(
                (_0x5be94d) => ({
                  ok: false,
                  reason: _0x5be94d?.message || String(_0x5be94d),
                }),
              );
              if (_0x4c55fd.ok) {
                const _0x316878 = await clearAllChats(_0x4b5d0d);
                _0x270697 = {
                  done: _0x270697.done + _0x316878.done,
                  failed: _0x316878.failed,
                  error: _0x316878.error,
                };
              } else {
                _0x59546c = `
Reason: ${_0x4c55fd.reason}`;
              }
            }
            await _0x4b5d0d
              .sendMessage(normalizeJid(_0x4b5d0d.user?.id || ""), {
                text: `🧹 ${_0x270697.done} chats deleted.${
                  _0x270697.failed
                    ? `
❌ ${_0x270697.failed} failed: ${_0x270697.error}`
                    : ""
                }${_0x59546c}`,
              })
              .catch(() => {});
            break;
          }
          case "dl": {
            if (isExtra || !_0x38c4e2) {
              return _0x5b079b("❌ Owner only command.");
            }
            if (_0x3e40e1) {
              break;
            }
            if (_0x3804d8.endsWith("@g.us")) {
              return _0x5b079b("dl works only in private chats.");
            }
            const _0x198724 = [...(ownKeys.get(_0x3804d8)?.values() || [])];
            if (
              _0x449f6e.key.fromMe &&
              !_0x198724.some((_0x150a9e) => _0x150a9e.id === _0x449f6e.key.id)
            ) {
              _0x198724.push(_0x449f6e.key);
            }
            for (const _0x27af6b of _0x198724) {
              const _0x292643 = {
                delete: _0x27af6b,
              };
              await _0x4b5d0d
                .sendMessage(_0x3804d8, _0x292643)
                .catch((_0x1537f0) =>
                  console.log("[DL]", _0x1537f0?.message || _0x1537f0),
                );
              await new Promise((_0x467668) => setTimeout(_0x467668, 300));
            }
            ownKeys.delete(_0x3804d8);
            saveOwnKeys();
            const _0x446a4b = () =>
              _0x4b5d0d.chatModify(
                {
                  delete: true,
                  lastMessages: [
                    {
                      key: _0x449f6e.key,
                      messageTimestamp: _0x449f6e.messageTimestamp,
                    },
                  ],
                },
                _0x3804d8,
              );
            try {
              try {
                await _0x446a4b();
              } catch (_0x207a6a) {
                if (!/not synchronized/i.test(_0x207a6a?.message || "")) {
                  throw _0x207a6a;
                }
                const _0x31e171 = await syncChatState(_0x4b5d0d);
                if (!_0x31e171.ok) {
                  throw new Error(_0x31e171.reason);
                }
                await _0x446a4b();
              }
              lastMessages.delete(_0x3804d8);
            } catch (_0x51ee36) {
              console.log("[DL]", _0x51ee36?.message || _0x51ee36);
              await _0x4b5d0d
                .sendMessage(normalizeJid(_0x4b5d0d.user?.id || ""), {
                  text: `dl: could not delete the chat: ${_0x51ee36?.message || _0x51ee36}`,
                })
                .catch(() => {});
            }
            break;
          }
          case "restart": {
            await _0x5b079b(`♻️ Restarting *${CONFIG.BOT_NAME}*...`);
            shutdown();
            break;
          }
          case "uptime": {
            await _0x5b079b(
              `⏱ *${CONFIG.BOT_NAME} Uptime:* ${formatUptime(Date.now() - startTime)}`,
            );
            break;
          }
          case "sysinfo": {
            const _0x2f527c = (_0x591da8) =>
              (_0x591da8 / 1024 / 1024).toFixed(1);
            await _0x5b079b(`🖥️ *${CONFIG.BOT_NAME} SYSINFO*
• Platform: ${_0x34966f.platform()} (${_0x34966f.arch()})
• CPUs: ${_0x34966f.cpus().length}
• RAM: ${_0x2f527c(_0x34966f.totalmem() - _0x34966f.freemem())} / ${_0x2f527c(_0x34966f.totalmem())} MB
• Node: ${process.version}`);
            break;
          }
          case "stats": {
            const _0x425fc0 = (_0x1fd448) =>
              (_0x1fd448 / 1024 / 1024).toFixed(1);
            await _0x5b079b(`📊 *${CONFIG.BOT_NAME} STATS*
• Users: ${knownUsers.size}
• Extra Sessions: ${extraSockets.size}
• RSS: ${_0x425fc0(process.memoryUsage().rss)} MB
• Uptime: ${formatUptime(Date.now() - startTime)}`);
            break;
          }
          case "time": {
            await _0x5b079b(
              `🕒 *Time:* ${new Date().toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}`,
            );
            break;
          }
          case "owner": {
            await _0x5b079b(`👑 *Owner:* ${CONFIG.OWNER_NAME}
📱 *Number:* ${CONFIG.OWNER_NUMBER || "Not set"}
🤖 *Bot:* ${CONFIG.BOT_NAME}`);
            break;
          }
          case "jid": {
            await _0x5b079b(`🆔 *Chat JID:* \`${_0x3804d8}\`
👤 *Sender:* \`${_0x545930}\``);
            break;
          }
          case "broadcast": {
            if (!_0x38c4e2) {
              return _0x5b079b("❌ Owner only command.");
            }
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: broadcast <message>");
            }
            let _0x2fcf91 = 0;
            for (const _0x3381ca of knownUsers) {
              if (!_0x3381ca || _0x3381ca.endsWith("@broadcast")) {
                continue;
              }
              try {
                await _0x4b5d0d.sendMessage(_0x3381ca, {
                  text: `📢 *${CONFIG.BOT_NAME} BROADCAST*

${_0x3e40e1}`,
                });
                _0x2fcf91 += 1;
              } catch {}
            }
            await _0x5b079b(`✅ Broadcast sent to *${_0x2fcf91}* users.`);
            break;
          }
          case "changecaption": {
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${dp()}changecaption <caption>
To clear: ${dp()}changecaption clear`);
            }
            settings.statusCaption = /^clear$/i.test(_0x3e40e1)
              ? ""
              : _0x3e40e1;
            saveSettings(settings);
            await _0x5b079b(
              settings.statusCaption
                ? "✅ Status sender caption saved."
                : "✅ Status sender caption cleared.",
            );
            break;
          }
          case "setprefix": {
            const _0x117b13 = (_0x59828f[0] || "").trim();
            if (/^false$/i.test(_0x117b13)) {
              settings.noprefix = true;
              saveSettings(settings);
              await _0x5b079b(`${storageStatus()}
✅ No-prefix mode is ON. Saved prefix \`${CONFIG.PREFIX}\` is unchanged. Use \`setprefix <symbol>\` to change it.`);
              break;
            }
            if (!/^[^\p{L}\p{N}\s]{1,5}$/u.test(_0x117b13)) {
              return _0x5b079b(
                "Usage: setprefix <symbol> | setprefix false\nExample: setprefix . , * & ^ ; ? @ ! × + / _ > [ ]",
              );
            }
            CONFIG.PREFIX = _0x117b13;
            settings.prefix = _0x117b13;
            settings.noprefix = false;
            saveSettings(settings);
            await _0x5b079b(`${storageStatus()}
✅ Prefix set: \`${_0x117b13}\`
Now type: \`${_0x117b13}menu\`
To use commands without prefix: setprefix false`);
            break;
          }
          case "noprefix": {
            const _0x466c49 = (_0x59828f[0] || "").toLowerCase();
            if (!["on", "off"].includes(_0x466c49)) {
              return _0x5b079b("Usage: noprefix on | off");
            }
            settings.noprefix = _0x466c49 === "on";
            saveSettings(settings);
            await _0x5b079b(
              `✅ No-prefix mode is now *${_0x466c49.toUpperCase()}*`,
            );
            break;
          }
          case "setimg": {
            const _0x3279fe = extractFirstUrl(_0x3e40e1);
            if (_0x3279fe) {
              settings.menuImage = _0x3279fe;
              settings.tableImage = _0x3279fe;
              saveSettings(settings);
              syncConfigFromSettings();
              await _0x5b079b(`✅ Menu image updated:
${_0x3279fe}`);
              break;
            }
            const _0x5ad325 = await downloadQuotedOrCurrentBuffer(_0x449f6e);
            if (!_0x5ad325?.buffer) {
              return _0x5b079b(
                "Usage: setimg <image_url> (or reply to an image)",
              );
            }
            const _0xb82560 = await fetch("https://sam-cdn.zone.id/upload", {
              method: "POST",
              headers: {
                "Content-Type": "application/octet-stream",
              },
              body: _0x5ad325.buffer,
            });
            const _0x116fc8 = await _0xb82560.json().catch(() => ({}));
            const _0x42532f =
              typeof _0x116fc8.upload === "string"
                ? _0x116fc8.upload
                : _0x116fc8.upload?.url;
            if (!_0xb82560.ok || !_0x116fc8?.success || !_0x42532f) {
              return _0x5b079b("❌ setimg failed.");
            }
            settings.menuImage = _0x42532f;
            settings.tableImage = _0x42532f;
            saveSettings(settings);
            syncConfigFromSettings();
            await _0x5b079b(`✅ Menu image uploaded & updated:
${_0x42532f}`);
            break;
          }
          case "setup": {
            await runSetup(_0x4b5d0d, _0x3804d8, _0x449f6e, _0x3e40e1);
            break;
          }
          case "botname": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: botname <name>");
            }
            settings.botName = _0x3e40e1;
            saveSettings(settings);
            syncConfigFromSettings();
            await _0x5b079b(`✅ Bot name updated to *${CONFIG.BOT_NAME}*`);
            break;
          }
          case "ownername": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: ownername <name>");
            }
            settings.ownerName = _0x3e40e1;
            saveSettings(settings);
            syncConfigFromSettings();
            await _0x5b079b(`✅ Owner name updated to *${CONFIG.OWNER_NAME}*`);
            break;
          }
          case "setowner":
          case "setownernumber": {
            const _0x3e8ca0 =
              _0x449f6e.message?.extendedTextMessage?.contextInfo;
            let _0x50118e =
              _0x3e40e1.replace(/\D/g, "") ||
              String(
                _0x3e8ca0?.mentionedJid?.[0] || _0x3e8ca0?.participant || "",
              ).split(/[:@]/)[0];
            if (_0x50118e.length === 10) {
              _0x50118e = `91${_0x50118e}`;
            }
            if (_0x50118e.length < 7) {
              return _0x5b079b(
                `Usage: ${_0x32f1b3} 919356730236 (or reply to the person's message)`,
              );
            }
            settings.ownerNumber = _0x50118e;
            saveSettings(settings);
            syncConfigFromSettings();
            await _0x5b079b(
              `✅ Owner number updated to *${CONFIG.OWNER_NUMBER}*`,
            );
            break;
          }
          case "tourl":
          case "upload":
          case "geturl":
          case "uguu": {
            try {
              const _0x5cfe88 = await downloadQuotedOrCurrentBuffer(_0x449f6e);
              if (!_0x5cfe88?.buffer) {
                await _0x5b079b(
                  "❌ Reply to an image, video, or audio with tourl",
                );
                break;
              }
              const _0x1fd389 = await uploadToUrl(_0x5cfe88);
              await _0x5b079b(
                `✅ *URL:* ${_0x1fd389.url}${
                  _0x1fd389.note
                    ? `
⚠️ ${_0x1fd389.note}`
                    : ""
                }`,
              );
            } catch (_0x4f5075) {
              await _0x5b079b(
                `❌ Upload failed: ${_0x4f5075?.message || "error"}`,
              );
            }
            break;
          }
          case "menu": {
            await sendThemedMenu(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e.pushName || _0x545930.split("@")[0],
            );
            break;
          }
          case "menutheme": {
            const _0x5abb32 = (_0x59828f[0] || "").toLowerCase();
            const _0x5193bc =
              _0x5abb32 === "new" || _0x5abb32 === "nova"
                ? "canvas"
                : _0x5abb32;
            const _0x2e146d =
              _0x5193bc === "simple" && ["1", "2"].includes(_0x59828f[1])
                ? `simple${_0x59828f[1]}`
                : _0x5193bc.replace(/menu$/, "");
            if (!MENU_THEMES[_0x2e146d]) {
              return _0x5b079b(`🎨 Current: *${currentMenuTheme()}*

${Object.entries(MENU_THEMES)
  .map(
    ([_0x351dee, _0x4c9f50]) => `${dp()}menutheme ${_0x351dee} - ${_0x4c9f50}`,
  )
  .join("\n")}`);
            }
            settings.menuTheme = _0x2e146d;
            settings.menutable = false;
            saveSettings(settings);
            await _0x5b079b(
              `✅ Menu theme: *${MENU_THEMES[_0x2e146d]}*. Send ${dp()}menu`,
            );
            break;
          }
          case "menu2": {
            await sendMenu2Dash(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e.pushName || _0x545930.split("@")[0],
            );
            break;
          }
          case "menu3": {
            await sendMenu3(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e.pushName || _0x545930.split("@")[0],
            );
            break;
          }
          case "menulist": {
            await sendMenu2List(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e.pushName || _0x545930.split("@")[0],
            );
            break;
          }
          case "menuimg": {
            let _0x1ec43a = (_0x59828f[0] || "").toLowerCase();
            if (_0x1ec43a === "defalut") {
              _0x1ec43a = "default";
            }
            if (!["default", "multi"].includes(_0x1ec43a)) {
              return _0x5b079b(`Usage: ${dp()}menuimg default | multi`);
            }
            settings.menuImageMode = _0x1ec43a;
            saveSettings(settings);
            await _0x5b079b(
              _0x1ec43a === "default"
                ? "✅ *One image* on all cards (change it with setimg)"
                : "✅ A *different image* on every card",
            );
            break;
          }
          case "menutable": {
            const _0x24baad = (_0x59828f[0] || "").toLowerCase();
            if (["on", "off"].includes(_0x24baad)) {
              settings.menutable = false;
              settings.menuTheme = _0x24baad === "on" ? "canvas" : "card";
              saveSettings(settings);
              await _0x5b079b(
                `✅ Menu theme set to *${_0x24baad === "on" ? MENU_THEMES.canvas : MENU_THEMES.card}* — send *${dp()}menu*`,
              );
              break;
            }
            await sendThemedMenu(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e.pushName || _0x545930.split("@")[0],
            );
            break;
          }
          case "cat": {
            const _0x205b55 = allCategories();
            const _0x4e7c65 = _0x205b55[Number(_0x59828f[0]) - 1];
            if (!_0x4e7c65) {
              return _0x5b079b(`Usage: ${dp()}cat 1-${_0x205b55.length}`);
            }
            await _0x5b079b(menu2CardText(_0x4e7c65.title, _0x4e7c65.list));
            break;
          }
          case "btnmode": {
            const _0x1a8c9d = (_0x59828f[0] || "").toLowerCase();
            if (!["on", "off"].includes(_0x1a8c9d)) {
              return _0x5b079b("Usage: btnmode on | off");
            }
            settings.buttons = _0x1a8c9d === "on";
            saveSettings(settings);
            if (settings.buttons) {
              await sendPollButtons(
                _0x4b5d0d,
                _0x3804d8,
                menuButtons(),
                `✅ Buttons ON

${menuTitle(1)}`,
              );
            } else {
              await _0x5b079b("✅ Buttons *OFF*");
            }
            break;
          }
          case "status": {
            await _0x5b079b(
              "📸 Reply to a status with *send*, *sent* or *give*.",
            );
            break;
          }
          case "delete": {
            if (isExtra) {
              return _0x5b079b("❌ Owner only command.");
            }
            const _0x4ce096 = `Usage: ${dp()}delete p | g | <number/group jid> | off
Scope (optional): pm | gm | no-pm | no-gm
Now: ${settings.antiDelete}`;
            let _0x4dad11 = (_0x59828f[0] || "").toLowerCase();
            const _0x3067b9 = (_0x59828f[1] || "").toLowerCase();
            if (_0x4dad11 === "false") {
              _0x4dad11 = "off";
            }
            if (
              _0x3067b9 &&
              !["pm", "gm", "no-pm", "no-gm"].includes(_0x3067b9)
            ) {
              return _0x5b079b(_0x4ce096);
            }
            if (!["p", "g", "off"].includes(_0x4dad11)) {
              if (/^[\d-]+@g\.us$/.test(_0x4dad11)) {
                try {
                  await _0x4b5d0d.groupMetadata(_0x4dad11);
                } catch {
                  return _0x5b079b("❌ Invalid JID");
                }
              } else if (/^\+?\d{8,15}(@s\.whatsapp\.net)?$/.test(_0x4dad11)) {
                const _0x46a8f1 = await _0x4b5d0d
                  .onWhatsApp(_0x4dad11.replace(/\D/g, ""))
                  .catch(() => []);
                if (!_0x46a8f1?.[0]?.exists) {
                  return _0x5b079b("❌ Invalid JID");
                }
                _0x4dad11 = _0x46a8f1[0].jid;
              } else {
                return _0x5b079b(_0x4ce096);
              }
            }
            settings.antiDelete =
              _0x4dad11 === "off" ? "off" : `${_0x4dad11} ${_0x3067b9}`.trim();
            saveSettings(settings);
            const _0x37daa4 =
              _0x4dad11 === "p"
                ? "your own chat"
                : _0x4dad11 === "g"
                  ? "the same chat"
                  : _0x4dad11;
            await _0x5b079b(
              _0x4dad11 === "off"
                ? "✅ Antidelete is OFF"
                : `✅ Deleted messages will be sent to ${_0x37daa4}${_0x3067b9 ? ` (${_0x3067b9})` : ""}`,
            );
            break;
          }
          case "mp3":
          case "tomp3": {
            const _0x1339ff = await downloadQuotedOrCurrentBuffer(
              _0x449f6e,
            ).catch(() => null);
            if (
              !_0x1339ff?.buffer ||
              !/^(audio|video)\//.test(_0x1339ff.mimetype)
            ) {
              return _0x5b079b(
                "Reply to an audio or video message to convert to MP3!",
              );
            }
            const _0x136503 = async (_0x44d8a7) => {
              const _0x520172 = {
                text: _0x44d8a7,
                key: _0x449f6e.key,
              };
              const _0x23a05d = {
                react: _0x520172,
              };
              if (settings.commandReact) {
                await _0x4b5d0d
                  .sendMessage(_0x3804d8, _0x23a05d)
                  .catch(() => {});
              }
            };
            await _0x136503("⏳");
            const [_0x1778a8, _0x5680c9] = _0x3e40e1
              .split("|")
              .map((_0x58bc16) => _0x58bc16.trim());
            const _0x45dd6d = [
              ...(_0x1778a8 ? ["-metadata", `title=${_0x1778a8}`] : []),
              ...(_0x5680c9 ? ["-metadata", `artist=${_0x5680c9}`] : []),
            ];
            const _0x4b1f8f = await ffmpegConvert(_0x1339ff.buffer, "mp3", [
              "-vn",
              "-c:a",
              "libmp3lame",
              "-b:a",
              "128k",
              ..._0x45dd6d,
            ]);
            if (!_0x4b1f8f) {
              await _0x136503("❌");
              return _0x5b079b(
                "Failed to convert audio. Check that the file has audio.",
              );
            }
            const _0x51f99b = {
              audio: _0x4b1f8f,
              mimetype: "audio/mpeg",
            };
            const _0x43b90e = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d.sendMessage(_0x3804d8, _0x51f99b, _0x43b90e);
            await _0x136503("✅");
            break;
          }
          case "block":
          case "unblock": {
            try {
              const _0x336593 =
                _0x449f6e.message?.extendedTextMessage?.contextInfo;
              const _0xf11815 =
                _0x336593?.participant ||
                _0x336593?.mentionedJid?.[0] ||
                (_0x3804d8.endsWith("@g.us") ? "" : _0x3804d8);
              if (!_0xf11815) {
                return _0x5b079b(
                  `In a group, reply to the user's message with ${dp()}${_0x32f1b3}.`,
                );
              }
              const _0x2788de = [_0x4b5d0d.user?.id, _0x4b5d0d.user?.lid].map(
                (_0x1e694e) => String(_0x1e694e || "").split(/[:@]/)[0],
              );
              if (_0x2788de.includes(_0xf11815.split(/[:@]/)[0])) {
                return _0x5b079b(`You cannot ${_0x32f1b3} yourself.`);
              }
              await _0x4b5d0d.updateBlockStatus(_0xf11815, _0x32f1b3);
              await _0x5b079b(_0x32f1b3 === "block" ? "blocked" : "unblocked");
            } catch (_0x1b672c) {
              console.log("[BLOCK]", _0x1b672c?.message || _0x1b672c);
              await _0x5b079b(
                `Failed to ${_0x32f1b3}: ${_0x1b672c?.message || _0x1b672c}`,
              );
            }
            break;
          }
          case "settings": {
            await sendSettings(_0x4b5d0d, _0x3804d8, _0x449f6e);
            break;
          }
          case "allcmd": {
            await _0x5b079b(buildMenu());
            break;
          }
          case "ping": {
            const _0x220ed8 = Date.now();
            const _0x417030 = {
              text: "🏓",
              key: _0x449f6e.key,
            };
            const _0x26c17d = {
              react: _0x417030,
            };
            if (settings.commandReact) {
              await _0x4b5d0d.sendMessage(_0x3804d8, _0x26c17d).catch(() => {});
            }
            await sendPing(_0x4b5d0d, _0x3804d8, Date.now() - _0x220ed8, true);
            break;
          }
          case "ping2": {
            const _0x838936 = (process.memoryUsage().rss / 1024 / 1024).toFixed(
              1,
            );
            await _0x5b079b(`🛰️ *${CONFIG.BOT_NAME} DIAGNOSTICS*
• Uptime: ${formatUptime(Date.now() - startTime)}
• RAM: ${_0x838936} MB
• Mode: ${settings.mode.toUpperCase()}
• NoPrefix: ${settings.noprefix ? "ON" : "OFF"}`);
            break;
          }
          case "mode": {
            const _0x1c1440 = (_0x59828f[0] || "").toLowerCase();
            if (!["public", "private"].includes(_0x1c1440)) {
              return _0x5b079b("Usage: mode public | private");
            }
            if (isExtra) {
              settings.sessionModes = {
                ...settings.sessionModes,
                [sessionUser(_0x4b5d0d)]: _0x1c1440,
              };
            } else {
              settings.mode = _0x1c1440;
            }
            saveSettings(settings);
            await _0x5b079b(`✅ Mode set to *${_0x1c1440.toUpperCase()}*`);
            break;
          }
          case "autostatusview":
          case "alwaysonline":
          case "autoreact":
          case "autodl":
          case "autoping":
          case "autoread":
          case "autoupdate": {
            const _0xb1e9d8 = (_0x59828f[0] || "").toLowerCase();
            if (!["on", "off"].includes(_0xb1e9d8)) {
              return _0x5b079b(`Usage: ${_0x32f1b3} on | off`);
            }
            settings[_0x32f1b3] = _0xb1e9d8 === "on";
            saveSettings(settings);
            if (_0x32f1b3 === "alwaysonline") {
              await syncAllAlwaysOnlinePresence();
            }
            await _0x5b079b(
              `✅ *${_0x32f1b3}* is now *${_0xb1e9d8.toUpperCase()}*`,
            );
            break;
          }
          case "yts2": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: yts2 <query>");
            }
            await _0x5b079b(`🔎 Searching *${_0x3e40e1}*...`);
            await handleYts2Search(_0x4b5d0d, _0x3804d8, _0x449f6e, _0x3e40e1);
            break;
          }
          case "play":
          case "ytplay": {
            if (!_0x3e40e1) {
              return _0x5b079b(
                `Usage: ${dp()}play <youtube link or search query>`,
              );
            }
            await handlePlayCommand(_0x4b5d0d, _0x3804d8, _0x449f6e, _0x3e40e1);
            break;
          }
          case "song": {
            if (!_0x3e40e1) {
              return _0x5b079b(`Usage: ${_0x32f1b3} <song name>`);
            }
            _0x5b079b(`🎶 Searching *${_0x3e40e1}*...`).catch(() => {});
            await handleNexusMedia(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e,
              "song",
              _0x3e40e1,
            );
            break;
          }
          case "music": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: music <song name>");
            }
            _0x5b079b(`🎼 Fetching music for *${_0x3e40e1}*...`).catch(
              () => {},
            );
            await handleNexusMedia(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e,
              "music",
              _0x3e40e1,
            );
            break;
          }
          case "video": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: video <query>");
            }
            await _0x5b079b(`🎬 Fetching video for *${_0x3e40e1}*...`);
            await handleNexusMedia(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e,
              "video",
              _0x3e40e1,
            );
            break;
          }
          case "ytmp3": {
            const _0xc9ea2d = extractFirstUrl(_0x3e40e1);
            if (!_0xc9ea2d) {
              return _0x5b079b("Usage: ytmp3 <youtube_url>");
            }
            _0x5b079b("🎙️ Downloading MP3...").catch(() => {});
            const _0x2335d6 = await tryFallbackAudioByWatchUrl(_0xc9ea2d);
            if (!_0x2335d6?.buffer) {
              return _0x5b079b(
                `❌ MP3 download failed.${
                  lastSayanError
                    ? `
${lastSayanError}`
                    : ""
                }`,
              );
            }
            const _0x5d17a0 = {
              audio: _0x2335d6.buffer,
              mimetype: _0x2335d6.mimetype,
              ptt: false,
            };
            const _0x353227 = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d.sendMessage(_0x3804d8, _0x5d17a0, _0x353227);
            break;
          }
          case "ytmp4":
          case "ymp4": {
            const _0xc86f8f = extractFirstUrl(_0x3e40e1);
            if (!_0xc86f8f) {
              return _0x5b079b(`Usage: ${_0x32f1b3} <url>`);
            }
            await _0x5b079b(`📥 Downloading ${_0x32f1b3.toUpperCase()}...`);
            const _0x2b4e05 = await fetchMediaFromUrl(_0xc86f8f, "video");
            if (!_0x2b4e05?.buffer) {
              return _0x5b079b(
                `❌ MP4 download failed. Try another public link.${
                  lastSayanError
                    ? `
${lastSayanError}`
                    : ""
                }`,
              );
            }
            const _0x49dba3 = {
              quoted: _0x449f6e,
            };
            await sendVideoSafe(
              _0x4b5d0d,
              _0x3804d8,
              _0x2b4e05.buffer,
              {},
              _0x49dba3,
            );
            break;
          }
          case "fb": {
            const _0x4b2c22 = extractFirstUrl(_0x3e40e1);
            if (!_0x4b2c22) {
              return _0x5b079b("Usage: fb <url>");
            }
            await _0x5b079b("📥 Downloading FB...");
            const _0x3ba74d = await fetchMediaFromUrl(_0x4b2c22, "video");
            if (_0x3ba74d?.buffer) {
              const _0x4da82e = {
                quoted: _0x449f6e,
              };
              await sendVideoSafe(
                _0x4b5d0d,
                _0x3804d8,
                _0x3ba74d.buffer,
                {
                  caption: `📘 *${CONFIG.BOT_NAME}* FB`,
                },
                _0x4da82e,
              );
            } else {
              await runSocialDownload(
                _0x4b5d0d,
                _0x3804d8,
                _0x449f6e,
                _0x4b2c22,
                true,
              );
            }
            break;
          }
          case "image": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: image <prompt>");
            }
            const _0x56610d = `https://image.pollinations.ai/prompt/${encodeURIComponent(_0x3e40e1)}?nologo=true`;
            try {
              const _0x1658d0 = {
                url: _0x56610d,
              };
              const _0x2296e0 = {
                quoted: _0x449f6e,
              };
              await _0x4b5d0d.sendMessage(
                _0x3804d8,
                {
                  image: _0x1658d0,
                  caption: `🖼️ *${CONFIG.BOT_NAME}* — ${_0x3e40e1}`,
                },
                _0x2296e0,
              );
            } catch {
              await _0x5b079b("❌ Image generation failed.");
            }
            break;
          }
          case "logo": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: logo <text>");
            }
            const _0x533951 = `https://image.pollinations.ai/prompt/${encodeURIComponent(`modern vector esport gaming logo emblem for "${_0x3e40e1}", neon glowing edges, dark background, ultra sharp`)}?nologo=true`;
            try {
              const _0x247687 = {
                url: _0x533951,
              };
              const _0x621b6b = {
                quoted: _0x449f6e,
              };
              await _0x4b5d0d.sendMessage(
                _0x3804d8,
                {
                  image: _0x247687,
                  caption: `✨ *${CONFIG.BOT_NAME} LOGO* — *${_0x3e40e1}*`,
                },
                _0x621b6b,
              );
            } catch {
              await _0x5b079b("❌ Logo generation failed.");
            }
            break;
          }
          case "rahulai": {
            if (!_0x3e40e1) {
              return _0x5b079b(
                `Usage: ${dp()}rahulai <SESSION_ID> (or rahulai=<SESSION_ID>)`,
              );
            }
            await connectWithSessionId(
              _0x4b5d0d,
              _0x3804d8,
              _0x449f6e,
              _0x3e40e1,
            );
            break;
          }
          case "pair": {
            const _0x5630b0 = (_0x3e40e1 || "").replace(/\D/g, "");
            if (!_0x5630b0) {
              return _0x5b079b("Usage: pair 919356730236");
            }
            try {
              const _0x2d3f38 = await fetch(
                `${CONFIG.PAIR_API_URL}?number=${encodeURIComponent(_0x5630b0)}`,
              );
              const _0x3c1bc1 = await _0x2d3f38.json();
              await _0x5b079b(
                _0x2d3f38.ok && _0x3c1bc1?.code
                  ? `🔐 *PAIR CODE:* *${_0x3c1bc1.code}*`
                  : `❌ ${_0x3c1bc1?.error || "Failed"}`,
              );
            } catch (_0x428bc6) {
              await _0x5b079b(
                `❌ Pair API error: ${_0x428bc6?.message || "error"}`,
              );
            }
            break;
          }
          case "tts": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: tts <text>");
            }
            const _0x417e56 = await fetchTtsAudioBuffer(_0x3e40e1);
            if (!_0x417e56) {
              return _0x5b079b("❌ Could not generate TTS audio.");
            }
            const _0x265ab8 = {
              audio: _0x417e56,
              mimetype: "audio/mpeg",
              ptt: false,
            };
            const _0x2c00b6 = {
              quoted: _0x449f6e,
            };
            await _0x4b5d0d.sendMessage(_0x3804d8, _0x265ab8, _0x2c00b6);
            break;
          }
          case "calc": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: calc 2+2*5");
            }
            const _0x540c57 = _0x3e40e1.replace(/[^0-9+\-*/().%\s]/g, "");
            if (!_0x540c57.trim()) {
              return _0x5b079b("❌ Invalid expression.");
            }
            try {
              const _0x57845e = Function(
                `"use strict"; return (${_0x540c57});`,
              )();
              await _0x5b079b(`🧮 *${_0x540c57}* = *${_0x57845e}*`);
            } catch {
              await _0x5b079b("❌ Math error.");
            }
            break;
          }
          case "qr": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: qr <text or url>");
            }
            const _0x1d4afe = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(_0x3e40e1)}`;
            try {
              const _0xb108b8 = {
                url: _0x1d4afe,
              };
              const _0xcb1b21 = {
                quoted: _0x449f6e,
              };
              await _0x4b5d0d.sendMessage(
                _0x3804d8,
                {
                  image: _0xb108b8,
                  caption: `🔳 *QR:* ${_0x3e40e1}`,
                },
                _0xcb1b21,
              );
            } catch {
              await _0x5b079b("❌ QR failed.");
            }
            break;
          }
          case "short": {
            const _0x30caff = extractFirstUrl(_0x3e40e1);
            if (!_0x30caff) {
              return _0x5b079b("Usage: short <url>");
            }
            try {
              const _0x4cc3c1 = await fetch(
                `https://tinyurl.com/api-create.php?url=${encodeURIComponent(_0x30caff)}`,
              );
              const _0x3e200a = (await _0x4cc3c1.text()).trim();
              await _0x5b079b(
                _0x3e200a.startsWith("http")
                  ? `🔗 *Short URL:* ${_0x3e200a}`
                  : "❌ Shorten failed.",
              );
            } catch {
              await _0x5b079b("❌ Shortener error.");
            }
            break;
          }
          case "quote":
          case "q": {
            const _0xeba527 = [
              "Consistency beats motivation every single day.",
              "Build in silence, let your results make the noise.",
              "Small progress each day adds up to big results.",
            ];
            await _0x5b079b(
              `💬 *${_0xeba527[Math.floor(Math.random() * _0xeba527.length)]}*`,
            );
            break;
          }
          case "dice": {
            await _0x5b079b(
              `🎲 Rolled: *${Math.floor(Math.random() * 6) + 1}*`,
            );
            break;
          }
          case "coin": {
            await _0x5b079b(
              `🪙 Flipped: *${Math.random() < 0.5 ? "Heads" : "Tails"}*`,
            );
            break;
          }
          case "fact": {
            const _0x3a4d8e = [
              "Honey never spoils.",
              "Octopuses have three hearts.",
              "Bananas are berries, strawberries are not.",
            ];
            await _0x5b079b(
              `💡 *Fact:* ${_0x3a4d8e[Math.floor(Math.random() * _0x3a4d8e.length)]}`,
            );
            break;
          }
          case "joke": {
            const _0x12141c = [
              "Why do programmers prefer dark mode? Because light attracts bugs.",
              "I told my computer I needed a break, and it froze.",
            ];
            await _0x5b079b(
              `😂 *Joke:* ${_0x12141c[Math.floor(Math.random() * _0x12141c.length)]}`,
            );
            break;
          }
          case "base64": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: base64 encode|decode <text>");
            }
            const [_0x5ebb63, ..._0x901537] = _0x3e40e1.split(/\s+/);
            const _0x452f11 = _0x901537.join(" ");
            if (!_0x452f11) {
              return _0x5b079b("Usage: base64 encode|decode <text>");
            }
            if (_0x5ebb63?.toLowerCase() === "decode") {
              await _0x5b079b(
                Buffer.from(_0x452f11, "base64").toString("utf8"),
              );
            } else {
              await _0x5b079b(
                Buffer.from(_0x452f11, "utf8").toString("base64"),
              );
            }
            break;
          }
          case "hash": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: hash <text>");
            }
            await _0x5b079b(
              `🔐 SHA256: \`${_0x1af6c2.createHash("sha256").update(_0x3e40e1).digest("hex")}\``,
            );
            break;
          }
          case "uuid": {
            await _0x5b079b(`🆔 \`${_0x1af6c2.randomUUID()}\``);
            break;
          }
          case "reverse": {
            if (!_0x3e40e1) {
              return _0x5b079b("Usage: reverse <text>");
            }
            await _0x5b079b(_0x3e40e1.split("").reverse().join(""));
            break;
          }
          case "translate":
          case "tr": {
            const _0x398778 = (_0x59828f[0] || "").toLowerCase();
            const _0x22a355 = _0x59828f.slice(1).join(" ").trim();
            if (!_0x398778 || !_0x22a355) {
              return _0x5b079b(
                "Usage: translate <lang> <text> (e.g. translate mr hello)",
              );
            }
            try {
              const _0x2cf807 = await fetch(
                `https://api.mymemory.translated.net/get?q=${encodeURIComponent(_0x22a355)}&langpair=auto|${encodeURIComponent(_0x398778)}`,
              );
              const _0x36420f = await _0x2cf807.json();
              const _0x29fa63 = _0x36420f?.responseData?.translatedText || "";
              await _0x5b079b(
                _0x29fa63
                  ? `🌐 *Translated (${_0x398778}):* ${_0x29fa63}`
                  : "❌ Translation failed.",
              );
            } catch {
              await _0x5b079b("❌ Translation error.");
            }
            break;
          }
          case "password":
          case "pass": {
            const _0x47d978 = Math.max(
              6,
              Math.min(32, Number(_0x59828f[0]) || 12),
            );
            const _0x190d02 =
              "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
            const _0x3c7d92 = _0x1af6c2.randomBytes(_0x47d978);
            let _0x1f0278 = "";
            for (let _0x55b6df = 0; _0x55b6df < _0x47d978; _0x55b6df++) {
              _0x1f0278 += _0x190d02[_0x3c7d92[_0x55b6df] % _0x190d02.length];
            }
            await _0x5b079b(`🔑 *Password:* \`${_0x1f0278}\``);
            break;
          }
          case "bmi": {
            const _0x4f0808 = Number(_0x59828f[0]);
            const _0x155622 = Number(_0x59828f[1]);
            if (!_0x4f0808 || !_0x155622) {
              return _0x5b079b("Usage: bmi <kg> <cm> (e.g. bmi 70 175)");
            }
            const _0x3ccb69 = _0x155622 / 100;
            const _0x57a83a = (_0x4f0808 / (_0x3ccb69 * _0x3ccb69)).toFixed(1);
            await _0x5b079b(`⚖️ *BMI:* *${_0x57a83a}*`);
            break;
          }
          case "age": {
            const _0x5c349c = new Date(_0x59828f[0] || "");
            if (Number.isNaN(_0x5c349c.getTime())) {
              return _0x5b079b("Usage: age YYYY-MM-DD");
            }
            const _0x5df8b0 = new Date();
            let _0x55e292 = _0x5df8b0.getFullYear() - _0x5c349c.getFullYear();
            const _0x3bb98a = _0x5df8b0.getMonth() - _0x5c349c.getMonth();
            if (
              _0x3bb98a < 0 ||
              (_0x3bb98a === 0 && _0x5df8b0.getDate() < _0x5c349c.getDate())
            ) {
              _0x55e292--;
            }
            await _0x5b079b(`🎂 *Age:* *${_0x55e292}* years`);
            break;
          }
          case "emojimix": {
            const _0x4e19dd = _0x3e40e1.split(/\s+/);
            if (_0x4e19dd.length < 2) {
              return _0x5b079b("Usage: emojimix 😂 🔥");
            }
            await _0x5b079b(
              `✨ *Emoji Mix:* ${_0x4e19dd[0]} + ${_0x4e19dd[1]} = 🎭`,
            );
            break;
          }
          default:
            break;
        }
      }
    },
  );
}
async function startBot() {
  if (isStarting) {
    return;
  }
  isStarting = true;
  try {
    await hydrateSessionFromEnv();
    if (activeSock) {
      try {
        activeSock.ev.removeAllListeners();
      } catch {}
      try {
        activeSock.ws?.close();
      } catch {}
      activeSock = null;
    }
    const { state: _0x42638c, saveCreds: _0x26fdaf } =
      await useMultiFileAuthState(CONFIG.AUTH_DIR);
    let _0x36b056;
    try {
      ({ version: _0x36b056 } = await fetchLatestBaileysVersion());
    } catch {}
    const _0x5b6773 = makeWASocket({
      ...(_0x36b056
        ? {
            version: _0x36b056,
          }
        : {}),
      auth: {
        creds: _0x42638c.creds,
        keys: makeCacheableSignalKeyStore(_0x42638c.keys, logger),
      },
      logger: logger,
      printQRInTerminal: false,
      browser: Browsers.ubuntu("Chrome"),
      markOnlineOnConnect: settings.alwaysonline,
      syncFullHistory: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      keepAliveIntervalMs: 25000,
    });
    activeSock = _0x5b6773;
    _0x5b6773.ev.on("creds.update", _0x26fdaf);
    _0x5b6773.ev.on(
      "connection.update",
      async ({ connection: _0x2a3f1d, lastDisconnect: _0x4efb4a }) => {
        if (_0x5b6773 !== activeSock) {
          return;
        }
        if (_0x2a3f1d === "open") {
          isConnected = true;
          openedAt = Date.now();
          isStarting = false;
          reconnectAttempts = 0;
          if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
          startKeepAlive();
          cardImages(_0x5b6773, 10).catch(() => {});
          await leaveOldSettingsGroup(_0x5b6773);
          printLedBanner(Math.floor(Date.now() / 1000) % 8, "ONLINE");
          await syncAlwaysOnlinePresence(_0x5b6773);
          const _0x291515 = normalizeJid(_0x5b6773.user?.id || "");
          const _0x15861e = String(process.env.RENDER_GIT_COMMIT || "");
          const _0x19a823 =
            Date.now() - (settings.pendingUpdate || 0) < 1800000;
          const _0x38f134 = Boolean(
            _0x19a823 || (_0x15861e && settings.lastCommit !== _0x15861e),
          );
          if (_0x38f134) {
            settings.pendingUpdate = 0;
            if (_0x15861e) {
              settings.lastCommit = _0x15861e;
            }
            saveSettings(settings);
            await _0x5b6773
              .sendMessage(_0x291515, {
                text: `✅ ${CONFIG.BOT_NAME} updated and online.
🔖 ${BOT_RELEASE}`,
              })
              .catch(() => {});
          } else if (claimStartupMessageSlot(_0x291515)) {
            await _0x5b6773
              .sendMessage(_0x291515, {
                text: `🚀 ${CONFIG.BOT_NAME} is online.
Prefix: ${CONFIG.PREFIX} | Mode: ${String(settings.mode).toUpperCase()}`,
              })
              .catch(() => {});
          }
        }
        if (_0x2a3f1d === "close") {
          isConnected = false;
          isStarting = false;
          const _0x4f0de0 =
            _0x4efb4a?.error?.output?.statusCode ??
            _0x4efb4a?.error?.statusCode ??
            null;
          const _0x1cafc8 =
            _0x4f0de0 === DisconnectReason.loggedOut || _0x4f0de0 === 401;
          printLedBanner(
            Math.floor(Date.now() / 1000) % 8,
            `RECONN-${_0x4f0de0 || "ERR"}`,
          );
          if (_0x1cafc8) {
            return;
          }
          if (openedAt && Date.now() - openedAt > 120000) {
            conflictCount = 0;
          }
          openedAt = 0;
          scheduleReconnect(_0x4f0de0);
        }
      },
    );
    attachMessageHandlers(_0x5b6773, {
      isExtra: false,
    });
    updater.startUpdateWatcher({
      repo: CONFIG.GITHUB_REPO,
      isEnabled: () => settings.autoupdate,
      notify: async (_0x1fed22) => {
        if (!isConnected || !activeSock?.user?.id) {
          return false;
        }
        const _0x2790e6 = Array.isArray(settings.updateNotified)
          ? settings.updateNotified
          : [];
        if (_0x2790e6.includes(_0x1fed22.key)) {
          return true;
        }
        if (_0x1fed22.deployed && Date.now() - _0x1fed22.date > 1800000) {
          return true;
        }
        await sendUpdateCards(
          activeSock,
          normalizeJid(activeSock.user.id),
          _0x1fed22,
          _0x1fed22.deployed ? "updated" : "new",
        );
        settings.updateNotified = [..._0x2790e6, _0x1fed22.key].slice(-20);
        saveSettings(settings);
        return true;
      },
    });
  } catch (_0x4880c9) {
    isStarting = false;
    console.log("[BOOT] Error:", _0x4880c9?.message || _0x4880c9);
    scheduleReconnect("boot");
  }
}
process.on("uncaughtException", (_0x34cef7) =>
  console.log("[UNCAUGHT]", _0x34cef7?.message || _0x34cef7),
);
process.on("unhandledRejection", (_0x2c531e) =>
  console.log("[UNHANDLED]", _0x2c531e?.message || _0x2c531e),
);
function shutdown() {
  shuttingDown = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
  }
  for (const {
    sock: _0x3275bc,
    reconnectTimer: _0x5983c9,
  } of extraSockets.values()) {
    if (_0x5983c9) {
      clearTimeout(_0x5983c9);
    }
    try {
      _0x3275bc.ws?.close();
    } catch {}
  }
  try {
    activeSock?.ws?.close();
  } catch {}
  setTimeout(() => process.exit(0), 500);
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
startHealthServer();
printLedBanner(0, "BOOTING");
getYtdlp();
startBot();
function embeddedImage(_0x177161) {
  return [
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAABAAEFAQEAAAAAAAAAAAAAAAYBAwQFBwII/8QAURAAAQMDAQMIBwQFCAgFBQEAAQACAwQFEQYSITEHE0FRYXGBkRQiMqGxwdEjQlLhFVVicvAWJDNDU5KTlCU0VGNzgrLxFzU2osJERdLi8ib/xAAbAQEAAgMBAQAAAAAAAAAAAAAAAQIDBAUGB//EADkRAAIBAwIFAgMGBgEFAQEAAAABAgMEERIhBRMxQVEyYSJxkRQjQlKBoRUzscHR8DQGJGLh8UNj/9oADAMBAAIRAxEAPwDkCIi2SAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiYVcICiKuyq7KDJ5RetgpsFCMo8ovWwU2UGTyirsphCSiJhEAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREATCqFca3KEN4PAavQYVkMiyshkHYrJGKVRIwhEV7EJ6ls4KGWZwEML5D1MaT8FuKbSl2mI/mnNDrlcG4+asoN9DVqXdOn6pJEXEHYvQg7FOIND1btkz1UEYPENBcR8Fmx6Gh2ftK55d+xGMe8rIqMvBpT4tbR/H/U53zHYq+jrpcWiaAMw+ape7rGB7sL3/Iq2/jqv7w+ityJGF8at/L+hzD0c9SoYF06TRNvLCGTVLXdBJBx4YWM/Q0GwebrpA7o2oxj4qORIsuM2z/F+zOcGDsXgwnqU+n0PUgnmKuF4x95paSfetbU6Su0PCmEo64nh3u4qrpSXY2qfErefSaIgYj1LwYyt3U2+encWzwSREfjYQsR1P2LG4m7GunujWlqphZroFZdER0KuDMqiZjorjmYXghQXTKIiISEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAemrNoaeSqqYoIW7Usjg1jeslYbVlU0jopWSMcWuYQ5pHQQpRiqZxsTm3aHqHAOr6lkI/BH67vPh8Vv47JYbVHt1DIiW79upfk+X5KH1mrrrWjDZW0zCMFsIwT4netQ+Z8jy+RznuPFzjkra104+lHn3ZXtw/vqmF4X+f8A6dEn1VaaMc3TB8obwELNlvmcLV1GtpSCKajjZ1GR5d7hhQ0vK85Kh1pM2KXBKC3ay/ckU+rLtLkNnZED/ZxgY8TlYUt+ukpBfXz5G7c/Z+C1W9U7yq65PudGHDKUekF9DNlr6qV+3LUzPd1mQrx6XP8A28v98/VYwGeG9Nk9RVcs2FYrwZbK+pjeHx1MzXDgRIVlR325xu2mV9Rntfn4rVEY4qg7CpyykrCL6x/YkUGq7tFjNQ2UA5xIwHPitjT62nAxUUcUnaxxb9VDd6ZKsqkl3NOpwihPrBHR6fVtrqfs6hskIO77Roc3xwrrrTYLtHtQMgJP3qd2yfL8lzQOIVxkpY4OaSHDgQcFX5ufUsnPnwflvNGTiyW12iJBl1DUtf8AsSjZPmNyjFxs9ZQOLaunfGOAdjLT3HgtrQaouVIQDP6RGPuzet7+KktDqu3VsfNVzOYc7cQ8bbD4/UJinLpsYuZf2vrWte3U5m+DsWO+EjoXVa/SttuDDNRuEDncHRnaYfD6KG3fT9bbMuni2os4ErN7fy8VjnScTdtuJUqzwnh+GRVzMLwQtlJAsV8WOhYGjrRqJmMi9ubhecKDJkoiIhIREQBERAEREAREQBERAEREAREQBERAEREAREQBERAVREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBAF6a3KutjymCyi2eGtV5jV7ZEtrb7NV1pBii2WdMj9zfz8FeMW+hnp28qjwlkwGArIhhlmdsxRveeprSVKqTTlHTt26p5mI47XqsV2S82yhZzdPh+PuwN3efBbCpY3k8HSjw6MFmtJRNJT6dr5gC9rIR/vHb/ILZwaXhH9PUSPPUxob9Vh1Opqp5xTxRxN6z6x+i1c9xrKg/bVMjh1bWB5BM04+5fXZUei1EqFrs9MftGxZ4jnZfzVPS7FTj1HUw2uOxHtfJQ1N6c3HRFHxKEfRBImRvtrh9WMnB3/ZxYHyVP5RW7rm/w/zUO3pgpzpFf4vP2JkL9a5fUkLtn9uLI+aem2OoGHupsDf68ez8lDd6b05z7oLizfqSZMjbrLVf0YhyfW+ykwcdwKsT6Xp3b4Z5Iz1OAcPkon4LJgr6unP2NTKzsDsj3pzIvrEur23qeumv0NhUacrosmPm5gPwuwfIrVTQTQO2Zonxnqc0hbin1LVxkc+yOZvdsn3fRbWG+26rj5upHN54tlblvmmmnLo8E8i0r+iWH7kPyQvQeQpbU6foapvOUruZJ4Fh2mHw/NR+vs9ZREl8fOR/jj3jx6lWVOUTRuOGTgs4yvYrbrpV2+TbpJ3R54t4tPeOCmNq1ZS1TeZuTGwPIxtYyx3f1LnuV6a8hIzcTzl5wunW9S389zoF40nS1jDPbS2GQjIYP6N3d1fBQW4W6oopjDVQujeN+HdPaD0rZWe/VlscBE/bhzl0L/ZPd1eCmkFTa9T0Rikbl7d5jccPYesH+O1XxCp02ZyeZc8PeKvxQ890cmkhx0LGczCmOoNN1FscZG5lpSd0gHs9Qd/GFG5YVryg08M7lvcwqx1ReUa4jCK89mFaIwsZuJ5KIiIWCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIqgZQFAMq41mVVjMrJjjUpGWMMniONbG32yorpNinjzj2nHc1veVt7Pp184bNWh0cXQzg53f1Bbauu1HaY/RqaNrpGjdGzc1vef4K2I0tsy2R1qNkox5lZ4X7nmisVDQR89VubK5u8uk3Mb4fVWa7UscZLKGPnCN22/cPAKOV1xqK2TaqJC7HBo3AdwWKHZUurjaGwq38aa00VhfuZlXXVNY8momc/9ng0eHBY+8qrW5W5tunrjXtD4YCyM/1kh2R4daphyZwLm/UfinL6mnDSV6EantFouljANZO+Y9LY/Ub58Vm7enrOdkeixyN3bhtv+Z6FkVF99jhVONRk9NJOT9jn9Pbaup/1elmlHW1hK2UOlrtL/wDS7AIzmR4CklRrOgjGIIZ5u/DAtdLraoIIho4W79xc8u3d25TpprqzF9q4hU9NNL5sxYtG3J4O26njI4AvznyCufyKr/7em/vO+ity6xubyNjmI8cQI858yrf8rrt/aw/4QT7ojHE3vmJdl0ZcmNyx9PIc8A8j4hY0ulbtHjFKH5/BI04V+LWNzY7L+YkGOBjx8CsqLW1SB9rRwvOeLXFu73p90xq4nDtFkcqLZW04zPSTRjGcujOMLELFP6fWdC/dPTzxZ6sPHyWWKrT13OHmmke7okbsP89ycuL6MsuJXNL+bSfzW5zMtKpvC6FWaNo5W7VJNJA7oDvXafmozcdNXGha574ediHF8R2gO8cQqSpyib9txejVeFLD8M1NLV1FI/ap5XRnqB3HvHBb+h1MCQ2tj2f95H8x9FHHMIJXgjCiM5R6HobbiM6fpZMqmz2+5R89TOaxzuEkWC094UZuFtqaB+J2eqfZe3e0q1SVk9HLzlPIWO6eo946VKbfeqW4M9HrGNZI4YId7D/P4LJ8FT2Z1M214sP4ZfsQ8EhX6eokgmZLC9zJGHLXNOCCt3d9PGMOmoAXNG90R3kd3X3KNklpIO4jisUouD3ONeWMqbxJHRLBqaKu2aS4hrZneq1+PVk7D1E+S12pNKmIOqrYxz485fCN5Z2jrChzJVM9M6oELGUdxeTGCBHMfu9juzt6FljNTWmR5GvaVLOfNtv1j/gg80XYsKRmCul6p02JWvr7cwEn1pYm9P7TfmFAZolhnBxeGdSzvIXENUf/AIa0hUV6RmCrJGFhOknkIiIWCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiqAgAGVdYzKMZlZkELnva1jS5zjgADeSrJGWEG2Ughc9wa1pc4nAA4kqZ2ixxUEfpVcWOkDc4d7Mf1KvWu109ppvSapzeea3LpDwYOoKP3q9SVzyyMllMODPxdpWyoqmsy6ncp0qdnHXV3l2RmXnULpNuChdsx8HS9Lu7qCjMku9eJJFjuflYZzcnuc24up1ZZky9t71srJRG53KKjbMyIyZw5/YM471pg5ZNLUPgmjmicWyRuDmuHQRwVU99zl19UotReGdWo7LZ7DAKiocxz2/105HH9kfwVr7lrWNuWW6Evdn+kl3DwHHzUEq7lU1s5mq53yyHpceHd1LHdN2rO63aOxwYcK1S13Etb/Y3dffK+ucTUVTy38DTstHgFrudWFzuVl0NJU1z3NpYnSFu92OAWLU5M7VCzW0YL6HrbJTJW7p9MVTsGeaKMdIblx+i2EOmKZuDLNNJjjgBoWVUps7VPhNWS3jgieSm9TIWO1Q75Bx4c5Ljy4J+i7L+GL/H/NTyZeTY/hEu7RDd6rkqYmyWmbdG3eOPNzZ+qtS6YpHZMUs0fVnDgnJkVlwip2wyJhxXoPK3k+mKhuTBPHIOpwLStXVW2tpQTNTvDfxAZHmFRwkuqNGrw2pD1RL9Dd62hcDTVMjB+EnLT4HcpNbtZjcy4wb/AO0h+bfooOqhxCRnKPQ4lzwulV9Uf8nTai22fUEJniLC8/1sJw4fvD6qJXjTFbb8yRj0iD8cY3jvHQtPS1c1NKJaeV8Ug4OYcFTCzavB2YrmMHhz7B8R8wsuqE+uzOQ6F3YvNJ6o+H1/T/f0IQ5mF44Lo1303R3OP0q3uZFK8bQLN8cnlw7woJXUU9HUOgqY3RyN4tKxzg4nVseJwrrZ4a7dzPtF/kpS2CrzJBwDvvM+oWVqSloJqAXGOVrHn2XMGRKT0d/aoxICFjySOLAwuOyCSBncD0qOY9OlnpYcQ1UXTmsrt7DbwVfil7VgOdvXpj8FYcnKqxUjoOktQmF7KCskHMHdHI4+weru+Cvav097VfQxbt5nY3o/aA+PmoLBKugaQvonY221jtp+CInuOdofhPyWzCSmtMjzd3Qna1PtNH9V5OezRdiwpGYKnGrbELfUCopmYpJTuA37Duru6lEZ48LDOLi8M7FrcxrQU49GYBCL29uCvCxG+nkIiISEREAREQBERAEREAREQBERAEREAREQBERCAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAFdY3K8tGVkxMUpGSEcnuGPJAAyT0BTex2qO3U3pdWA2fZJO1/Vj6/9lhaXtW0W107fVB+xaRxP4vorGpLv6TIaWnd9gw+s4H2z9AtqCUI6mdy3pxtqfOqdeyMW93h9fLssyynYfVb19pWjkkSWRYznZWCUnJ5Zy69eVSTlJ7lXOyrZKIsZqN5Kgr0HYXhEKlzbKptFeF6DVJGEemnetrZrlJbaozMYJNpuyWk4BWtYw5WTHGVaOU8oyU67pSUovdG7l1FcZidmRsLepjfmVhyVlTNnnaiV+Rg5ed6sMjKuCNZNUn1ZepxCcvVJs8E54703dQ8lmxW6rmcRFSzPIGSBGVd/Q1x/2Cp/wimGarv4p7s1vDhu7leiqqiHHNTyMxw2XkYV+a21kOOdpJ2Z4ZjO9YzoyDg7j2pujJC+7xZsIL/cIiMzCUDokaD7+K2tNqeJxxUwOj/ajO0PJRgsIXkgqyqSXc6NHilWP4iaOpLVdml8fNud0uiOy4d4+oWlr9O1MGX0p5+PqG5w8OlaZr3MeHMcWuHAg4IW8oNRzw4ZVt59n4hucPqr6oT9Swb6uLa5WKscPyjRODmuIcCCDgg9Cq1+FM5qW3XuAyRlpf8A2jBhzT2j6qMXK2VFvkxKNqM+zI3gfoexUlTcd10NK64c4LVHdeTMst8qrXL9k7bhJ9aJx9U9o6j2qbA2zVFu4Zc3OAcCSI9f8biuXg4Wbb6+ahqmVFO8tkb5EdR7FMKmNn0PJX3DdT5lP4Zrv/kv3uzVNrn2J2gsd7EjeDvoexaKZhXVaCvotS219NURhsoHrxZ3jqc0qEX+yTWqpLJBtRO3xyAbnD5FROntldDHZX0pSdGttNfv8iLPBC85wsuaPCxXDBWu0dyMtSLsb8FbCmncx7XNcQ5pyCOgrUg4KyYZMKUzHUhlHWLNcINQ2d9NWAOlDdmZufa6nDx8ioHe7ZLba6SmlGcb2O/E3oKpZblJbq6Opi3lp9ZufaHSFPL/AEEV9sjKmlO1IxvORHrGN7f46Qtr+ZH3R5vfh9x//OX7P/f92OTzMwVjOC2lRH2LAkbgrVaPS055RZRCiqZgiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAKoCorjAhKWS5EzJW6sltNfWNj3iJvrSO6h+a1sLFPKCGKy2R0kwO3jbl6y7oA+C2KUMvfodaxt1UlmXRdSxqK4toaQUdN6kj249XdsM4eZ+qhMr1k11VJU1Ek0py95yfotdI7JUVJ6mUvLl1Z57djw92VbJVSVRYTmN5CIiggKoCAK9HHlTgq3g8sZlZEcOVdihUosWl6m4NbNKeYpj94j1ndw+ayRg5dDSuLqFGOqbwiPU9I+WRscTHPe7cGtGSVJrbo6uqGh9SW0rD0O3u8ujxUpJtGmqUDcx56B60j/AOPAKO3HWNVNllExtMzPtH1nn5BZ9EIeo432u6u3/wBvHC8v/f8AJvINL2eiZt1OZcfenfst8hgL0bxp+3jYhdCN2PsItrd3gLn1TWTVLy+omfK7re4lY7pCnNS9KLx4VUq71qjZ0GXWlAG+pDUPd1HA+as/y3pv9im/xGrn7pSrZm7VXnTMv8Ft11j+7Okxa1oSDzkFRGeoYd8wslt8sNf6kz4t/RPFjj2kLlgn7VcbUdqlV5dzHLg9FejK+TOmy6bstfHt0oDM79qnkyPLeFobho6sga59JI2pYPu+y/y4FRimrZYJA+CV0b/xMdgqSW3WNbBhtUG1TOt3quHj0+KnVCXVYMfIvbfenPUvDI9UU0tPKY5o3RyDi14wQrBBC6fFU2jUlMYntD3gew8bMjO4/RRi96VnomvnpCZ6cbyMeuwdo6fBRKljdbo27XiqcuXVWmXuRumqZqWYSwSFjx0j59alltu9Pc4/RqpjWyuGCxwy1/d29iiDmYXkHBVIzcT1lnfyp7dV4NzerK6iHP0+0+n6c8Wd/Z2rTA4KlVivQnDaSscOc4Me77/Ye34rB1BaDTPNTTM/m7vaaPuH6K8oJrVE27q0p1qfOo9O68GuoayWkqo54HbMkZyD8l0Snmo9UWVzJGlpBG20HfG/oIXMAcFbSzXOW2VzKiLeOD2dDm9IUU56dn0PF8RsXUWuG0l0ZjXe2y2+tkppx6zeB6HDoIWmljwus3u3wags7KmkIdKG7cLuk9bT/HFcyqYS1xBBBBwQehVqQ0scPvOfD4tpLqjVkYK9Mdgr1I3BVpYDsLdGfBJjCnmh7rsvdbpn4a/1oc/i6R48VzuJ2CtnRTvilZJG4tewhzT1ELLTlpeTm3tsq9NwZIdZWr0S4mojaBBUkuGOh3SPmohOzGV1qpZHqPTO1GBtyN22fsyDo+I8Vy6ojxnI3q9aOHldzU4XcSnDRP1R2Zq3DevKvStwVZK12d1PIREUFgiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgKgZWRE3KtMCy4m7lZGWnHLN7pigFTXiSRuYoPWP73QPn4LK1XcC+YUcbvUj9Z/a7q8B8VtrbG21af52Ro2tgyvHWTwHwChFXM+WV8khy97i5x7StmXwQUfJ26z+zWyprrLdmNK5YrjvVyRytFarOFN5ZRERQUC9AKgV2NuSpIbweo2ZWbBDkgAZK8wRcF0PStgZSQtuNc3EuNqNjxgRj8R7fgs1ODkzl3t5G3hqf6LyeNPaVZCxtXdGgvxlsDuDe13b2dCrfdVtjzT2pwc7g6fG4fu/Va3Umo31r3U1G8spBuJG4y9/Z2KMOflZZTUVpic+2salzPnXO/hdkXZp3yyOfI8ve45LnHJKskkoxjnvDWguc44AAySpBbtNSSASVrjE0/wBW32vE9CxKLk9j1drYSqbRRH2sc9wa0FzjwAGSthBYbjPvEHNg9Mh2fdxUndPa7QzYZsNf+GMbTz3n6rWVOpZCCKana3tkO0fILJohH1M6ys7aj/Nlv4Rqrlp+ooaB1TJLE4MxtNbnIycKPvJC31fdq6shfFNKOafjLGsAH1WlkYsE3HPwnPuuS5fdLb3MYuKqHlVc1WyFQ0sIvNlV9k3asIL20lTko4Jm1hnLXBzXFrhvBBwQprYdWEFsF0dlvBs/SP3vquexuKzIXncskKji9jn3VlTrx0zR0G/aahr4zWWzYbK4bWw32Zc78jqPuKgUsTo3ua5pa5pwQRggqRadv8tukbDOXSUZ3FnEs7W/Rb/UdkiutJ6fQ4dUbAcNnhM36/8AZZmlUWY9TmULirY1FSrPMX0f9mc64FS2wXMVsJo6o7UoaQC777ervUWkYWnhheYpHwytkjcWvYctI6CscJODPaWF46cs9u5n3u2G31XqZMD98Z447Cte04KmsL4b7Zi1+5x3Ox9x46f461DaiF9PUPhlGHsOCFapHG66Mz8QtYrFSHpZKdG3c09UKCZ32M59T9l/5/HCa3tIhqBXwMxHMcSYG4P6/H4hRaNxB4rpVvmj1Dpoxzkbbm83Iepw4O+BVofHHSzwd7B2dwriPR7S/wAnJ548FYbhgrdV9M+nnkhlbiSNxa4doWqlbgrWkjv0pqSLTTvWbA/gsHgVfhdvUIyTWUdD0HcMSTUDyMPHOR944jy3+C1esbf6JeHva0CKoHONx0HpHn8VqbVVupK2CpZxieHd46VPdX0zK7T4qohtcziVp/ZPH4g+C2l8dPHg83VTtb6M10ns/mcsnbvWK4LY1DN5WBIMFarPR05ZRbREVTMEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAFUKi9N4oC7GFurJSel3KGIj1c7T+4bytTCFMNH0wzPUkbxiNvxPyWalHVJI6VjS5lWKL2rqrYp4qZp3yHbd3Dh7/goXM5bnUNT6Rdp3A+qw7De4bvjlaGV29TVlqkXv6vMqtlpx3rwqniqLCcphVVFUKAemDJWZBHlWIm5K3FqopK2shpovbkdgHq6z4K8Vk1a1RRTbJFo6xisn9MqWZp4neq0/fd9BuWZrC+FznW6lk9Uf07mn2j+H6rb3aqi0/YGQ0uGybPNxDpJ6XfPvIXN5XkuJJJJ3klbUnojpXU4FpTd9XdxP0r0r+55e7JXulppqucRQML3no6u9W4o3zStjjaXPccNaOkqaUdNTWK3Olmdl5xtuHFx6GhY4Q1Pfoe5sLLmby2iurKUVBR2Wl5+oe0y49aQ9fU0fwVqbjfZ6lzo6YmGHhu9pw7T0dywLjcJbhUc5LuaNzGDg0fXtWPG0kpOr2j0Nu4vEly6W0T01pKuCInoWTTU7nkAAkncAOlTmHk5vBY1znUrcjODKcj/ANq1nM5UptnO3U56ljS056l1E8nN2I9uk/xD/wDisSs5ObxFTyzF1IWxsLiGyHJwM7vVVNSMbbOXSQ46FjPbgreVMGBnC1kseCrIqYgG9XGMyqhm9ZUMeSpB5jiKyo4iFtLJaJ7rcYaKlDeemJDds4G4Z3+SmDeTK9j79F/iu/8AxVdSRDWSCRtIUp0reTSyijqn/wA3kPqOcd0bvoVnVXJ1eaWllqJJKMRxML3YlPADJ+6ohjAWWnUw8o593axrQcZIkOsrIInuuNO3DHn7ZoHBx+94/FQx7cFdL0/Wx3e0PpKvEkkbdiRp4ub0H+OkKB3qgfbbjLSyHOwfVd+Jp4FbFRL1LuaPDLicJO3qeqP7orYq/wBBr27RxFLhsnZ1HwW11VQgsZWxt3j1JMdPUfl5KL53qaWadtzshhnIc5oMT89IxuP8dSmn8ScGe8spq4pSoS+aIaDgqTaNuHot2ED3YiqfUOTwd0H5eKjc8ToJ3xP9pji0+C9wvLXBzThwOQe1YotxZ5jiFsqkJQl3JTru37FVHXMA2ZhsP/eHA+I+Cgs7N5XWK9rb7pMyNGXvj5xo6nt4j4hcuqG9KvWjvldzkcKrN0+XLrF4Na4b16jOCkg3rw071rHe6o2VO5dO0tM24aa9Hm37G1C793o9x9y5XA7eFOdBVWzWz0p4Sx7Q39LfyK2KLxLBwuLUtVByXWO5FbhTup6iWF/tRuLT4HC1Mo3qZa1pRBfpXDhM0SePA/BRGcb1jmsNo37OrzKcZ+UYqoqlUWM6AREUEhERAEREAREQBERAEREAREQBFXCYQgoirhMICiKuEwgKIq4TCAoirhMICiKuEwgKIq4TCAoirhMICi9s4ryrkYUlo9TKhCnlnAodONlcMHYdMc+74BQaBpOAOJ3BTm/EUunjCBjIZEAN/f8ABbVHZNnd4etEZ1PCIPO4kknid5WDIVlTFYj+K1mciq8stoq4VcKprnle2jeqbKuxt3qSHsjIgZldA0Hb8CavcP8AdR/En4DzUHpmcF1A4sekdwDZI4cd8jvzPuWzRW+X2PP8Vqy0KlHrJ4Ihqq4enXiXZdtQw/Zx44buJ81oDvKuSHtXuip3VVZFA3jI7GeodJVG3JnbsLZRjGEfkSHS9vDIjXSgZdkR5HAdJWrvlzNfVYYfsIzhg6+1bzUFQ2gtTKaA7DpBsNA6Gjj9PFQ47yslR6VoR6a7mqFNUI/qem7ythSQ5IWLTx5ct9bqYvc0NaSScADpK1Gzhyllku5PbGKy7CrlZmCkw7f0v+6Pn5Lq61enLW202aGmwOdI2pSOlx4/TwW0Wu3lkFV5e0PYWuGQRghWaSoFSx72+y15aO3CvqAfPV5ojTVlRARvikczyOFHKmPBK6PrykEOo6zdukIkHiPrlQOrj9YrOmVNW1nrLPpYskKw1nrLZ0Ue8KQTjkxotvUwmxuggc7xOB8yuvKAcl9MGtrqgjf6jB7yfkugLDLqSjQ61n5jSNwIOC+Pmx/zED5rhM42SV2TlJm2NPxQg75Zx5AE/RccrDglXp7FZrJdstx/R12hmLsRk7En7p4/XwUg17Q87QRV8eCYTsPwOLTwPgfioJNJvKuVt7uFXSspp6p7oGNDRGNwwBgZxx8VtxqJRcWcetZylcwrQeMdfdGIXb1vdLVXNXLmSfVnbs+I3j5qNh+SsukmMM8creMbg4eCiEsNM9LZVHTmpeDe6qpubuDJ2j1Zm7+8bvhhaVhwVLtSRtqLM2dm/Yc14I6ju+YUQHFZKixIzcVpJVW133OgaGqzLbpqZxyYX7Tc9TvzB81DL9Seh3Wqp9+GSHZz1HePcVu9ET83ezHk4mic3xG8fAqmu6fYu7JQN00QJIHSN30VpfFTT8HhaX3PEJR7SWSDzDerHArLnG8rEPFarPSQeUZEJ3hSTTFQIL7RyHgZA07s8d3zUZiO9bSjkMb2vGctIdu7FeDwzUuYKcHHyTXX8GYqOo3ZBdGd/iPmue1A3rqer2io006XhsuZIBx4/wDdcwqBxWWuviOZwebdBJ9m0a9/FeFceN68YWsegRRFXCYUElEVcJhAURVwmEBRFXCYQFEVcJhAURVwmEBRFXCIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAK9GFZV+LipRePU2lqj524UzAAdqRu49O9SfV8mKKCMOxtSEkdeB+a0GnmF95pQOh+15AlbbWLxt0rN+Q1zvgPktmO1NndofDZzZEpisV3FZMyxXcVrs4lTqAFda3K8MCyY2ZCJCEclDTyNbtOjeG4zktOML1Gzep3fMxaYdG4lpLI2Y7d273FQtrd6yzhoeDZvrZW7UU87ZNpYKX0q70kBBLXSjaHYN5Uv13U7FDT0wODK8vI7Bw959y0eiotvUEbi0kRsc7PUcYHxWXruQm6QR7WQyHOOokn6BZY7U2eLrfecRhH8qyRN/Fb7SUAdVzzkf0bA0d5/ILQHiphpVgbanP6XSknwwFWksyPc8Jpp1U323NJqSoM92kYHZbCAwdh6fetUxuSr07jLPJI7i9xcd+eJXuCPLlhqSy2zFdVNc3LyZVHDkjcujcn1n9KuPpcjcw0uCM9L+jy4+ShtupnPe1rWlziQAB0ldw0/bW2m0Q0oA28bUhHS48fp4LWkzTNksO61PotA94OHO9VveVmqKakrOcrhA0+rCN/7xVESbPTj80crfwyfILcKO6Wky6pZ+674qRIwc45S6bFfTTgbpIi0ntB/NcxrGbyuzco1PzlmgnA3xS4Pc4fkFyOtZvKyR6EM1DWestrQs3hYTWeuttRM3hWIOucn0HM6b28b5ZXO8BgfJShavTUHo2naGIjB5kOPed/zWzWB9Sxz7lOnzNRU+fZY558SB8iuVV7t5U/5Q6jnNRTNzuijaz3Z+a51Xu3lZo9CrNVO7eVhver853rFcrlcHtrt6y4SsFnFZkJVkbFLqT2mJrNKgO4mBzcu37253+5Q3tUw0s/bs+znJbI4EdWcFRB7SyRzXDBaSCFs1N0mdbiK1Uac/Y2mn5TFfKJ4x/TNG/t3fNSXX8OaWjlAPqvcwnoGQD8lDaVwZPG53BrwT3Aqfa4aZLCHt9lszXHuII+amG8Gj57erRfUpecr/fqcvqBvKwncVn1HErAfxWqzv0uh7iO9bGmK1sfFbCmKmJWstjp78VWhjsHANGOP7I3/AAXMakcV06zfznRbI2+rmB8eT2Z3rmVR7K2a3RM4XC/hnVj4ka2Tirauy8VaWoejj0CIigsEREAREQBERAEREAREQBERAEVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQFUVEQHoK9FxCsBX4uIUovDqSDTP8A51T/APN/0lZ+sf8AW6b/AIR+KwNMn/TdPv8Axf8ASVn6x/1qmP8Auj8VtL+Uzu0/+DL5/wCCJzLGPFZM3FYx4rWZw59T2zis2AcFhR8VnQHgpiZKXUnGpx/oU/8AEZ81DQN6mWo/tLGXM9Zu2x2R1dfvUOHFbFb1HR4v/M/Qleg//N5v+Af+oKxrT/1BJ/wmfBXdCva29PaTvfC4N8CCvOto3Nvu2cYfE0jwyPkp/wDy/U8AtuJvP5SMdKmtmH/+Zb/w5P8A5KGAb1NdPjntPtjG44ezJ8fqopdWe+4S/ifyIgxmcdy2FJDkjcrcMPBbm3UrnyMYxpc5xAAHSVqyOfV6kx5PrOKivNZK37Km3tz0vPDy4+S6YtdY7c212mGlaBtAZkPW48VsVrN5ZiLFZUNpaSWd3Bjc46z0BQGR7pJHPecucSSe1STUk0khZTRMeWj1nkNJ39AUeNPNn+ik/uFSiDa6Xfs3F7fxxn3EKWqHWRksN1gcY3gElpJaekKYKGSafVlP6RpqsbjJazbHgcri9ZHvK75UxCemlhPCRhafEYXD66Ete5pG9pwVaBDNI2P11tbfCZJGRgb3uDR47liiP1lItK03P3+hjxkc6HHuG/5K7IOwQxiKFkbeDGho8F6RWqqXmKSaY8I2F3kMrCWOLapqfSL1XS53OmdjuBwPgoXXO3lSG4yFxc48TvKjNY7eVnRU1sx3rHKuyneVZKsQem8VlwrEbxWXCrIzU+pN9If6hL/xvkFGav8A1uf/AIjviVJ9ItLbbI4jAM249wCi9S4OqpXNOQXuIPXvWzP0ROvef8SmVjXRNYf+mH/vR/Fc7iBJAAyScALoesSG6aeHHBL4wAe9TT9Mj57xL/k0fn/g5hU8SsCTis+p4rAfxWszvUugj4rYU6wI+Kz6ZERV6HT9Mf8ApNn7svxK5pP7I7l0zTH/AKSZ+7J8SuZz+yO5bNX0xODw7/kVvn/k10vFWVdl4q0tRnpI9AioigsVRURAVRURAVRURAVRURAVRURAVRURAEVUQgoiqiAoiqiAoiqiAoiqiAoiqiAoiqiAoiqiABXo+Ksq7Gd6lF49Td2Jwbd6QuIA50byt7rFruapXY9UFwz27voozRSc1URSYzsPa7B7Cpfqxgfa2SDJ2JRjHDBB/JbUN6bR3rb4rSpEgkwWK7isyYLEfxWsziVOpVnFZsO8YWE071lwlSiaT3J7W4qNKl+9oMDXjp4Y+ihvSpjp9wqtPiHqD4jj+O1Q9zS0lp4jcVsVN8M63ElrhCflG80lNzOoaUkgB5MZz2j64W215DippJwDhzCwnPSDn5qK0U7qeqinYfWjeHDfjgV0DV0Aq7AJ4/W5pzZAR+E7j8QpjvBo+fXf3V9Tqdnsc6A9ZTDSMm1SzQk72PDgM9B/7KKBu9SDTE3M3FrSfVlGwe/oWODxI9lw2toqJnuWk5mvmjxua843dHEKb6BtHPVxrZW/Z0/s9rz9B8lqbjQufWQyRNLnS4Zj9roC6dZrey2WuGlbgloy8jpceJWtW2eBdR0VGjOVVRai6ahpLZU8xKyR79kOOxjd5la5qm3VVFna3t7eNPUeTfqvI1xbz/8AT1Hk36qcMEqVVGmaxoX8IJ//AG/Vb+lqGVVLHPHnZkaHDKYBdXI9TUvMXusjAwBKSO47/muuLnWu4ObvYk6JYmu8Ru+QUx6kMhgj9ZS3QNPt34SY3RROd54HzUa2fWU65PIP9dn6tlg95PyVpPYhE3Wn1ZP6PpmueDguj2B/zHHzW4US5RajmrBHFnBlmHkAT9FRdSxyO4u4qOVZ3lbu4P3laCpdklZ0UMGTirSuPO9W1Yg9sG9ZcIWLGFmwjAVkbFJbk508BDp9sm8+28j5e5Q7jv61MqzFFpYxkbxC2PB6z/3KhvStirskjqcTeinCHhGbbInTXCmjbgF8rQM94U015I0WmFhztPnyPAHPxUa0rBz9/pQcYY4vOewZW31/P69HBk7mueRjrOB8CpjtTbPn10+Zf04+MsgdQd5WC/isyoO8rDdxWsz0FPoeo+K2NMOCwIhvWxpxuSJSs9jplCC3QzQRg+hv7OgrmVRwXTLx/NtFvjdvIp2R5HWcBcxqTxWxW7L2OFwr4nUn5kzAk4q0rknFW1qs9JHoURVRQSURVRAURVRAURVRAURVRAURVRAURVRAEREAREQBERAEREAREQBERAEREAREQBXIzvVtem8VJK6mdCcjCnlV/PtLFwGS6AP6t4/7FQCEqdaWmE1pdC7fzby09x3/AFWzReW15O7w2Sk5U33RCJgsN43raV0BgqZYSN8bi3yWue3esEkcqtHS8MtN4rJhO9WQ1XoxhQjDCWGS/R9R609MTxAe0e4/Ja+/U/o93nAGGvO23uP55WLZ6r0O4wTHOyHYdjqO4qR6rpecpo6pu8xnZcc/dPD3/FbK+Kn8jur7+za7xIuw4K6RpqZlz016NLg7DTA8dmNx8j7lzUbipLo24CkuwhkOIqkbB37g77p+XiopSxI8Pxe2c6Tceq3RraimfTVUkEoxJG4tPgsqjy1wIOCOBW91hbSydtwib6j8Nlx0O6D4/JaOijklqI4Yml0kjg1rR0k8FjqR0vBtcOulVpqa/wBZ1nRsTbjGytkaCIjw/wB5/G/xUyWusVujtNop6NhBLG+u78TjxPmtjtDrC05yc3k69WpKrLUyxW1MdFRy1MxxHE0ucuPXO6PqaqWold68ji49nYpZyj3kRxxWyF+932k2D0fdHz8ly6rqTv3qYx2yYmngzZa7fxXlldv4rQS1J2uK8sqTnir4KExpq3hvXVtG1IqdOQnOTG5zD4H81wemq8Y3rrHJZWie3V1OXb45WvA7HDH/AMVSS2JRPFC+UWLEFFUY4OdGT3jI+BU0yOsKM8oEXOaVnkGMwPZJ78H4qi6ljmm2MrpmgotjTxlxvllcfAbvkuR+kAHiu1aVi9H0vb2HAJhDz3u3/NXl0IRuFznlSqsT0NNn2WOkPiQPkui5HWFxnlMrhLqyaMOyII2M92T8VWPUMhddJklaWd2SVnVUuSVrJXZKzIqWHcVQI5VaN6sEXYhvW5s1N6TcqeLGWl4Lu4bz8Fq4WqYaQpP6WrcP92z4n5LNTjqkkdOypcyqkXtW1GzTwU4O97i9w7Bw9/wUXbvKz77VelXWVzTljPUb3D88rCjG9WqPMmYuKV9dWTRLtB0+aupqTwjjDB3k/ktZrOp56/ztHCICPyG/3lSvTETLfpoVEoxth07+7o9w965zXTunmklecukcXHvJyrz+GCR4q1++valTstjXTHeVjHirsp3q0OK1WejgsIvQjetzaYDUV1PCM5fI1u4Z6VqoG7wpXoyn56/QOxkRAyHwG73kLJBZeDSvKnLpyl4RJdczc3ZWRAkc7MOB6ACfouaVB3lTbX1Rmspqf+zjLz/zH8lBZzvKvWeZM0eEU9NvH33MV/FeF6dxXla53kERFACIiAIiIAiIgCIiAIiIAiIgCIikBERAEREAREQBERAEREAREQBERAFVvFURCTJiKlGk6jm7i6En1ZmYx2jePmonGd62NHO6CeOVntMcHDwWSEtLTN60q8uopeDd6rpubuImA9WZufEbj8lHHs3qeXyFlwsYqIhksAlZ3Y3jy+ChTm71kqxxI2eJUtNRtdHuXrTaKq7VJho2BzmjacXOwGjrK93O1TWuvfS1GyXtAIc3g4HpCy9O136Mu8NSf6POzJ+6dx+vgpdra2ipoGXCIAvh3PI6WHp8D8UjBODa6njq15Ohdxpy9MunzOfNGFNbNMy52UwTbyxvNSDs6D/HUoa5uCthZK80Fe1zj9lJ6snd1+CU5aXues4bcqE8S6PZmJVQPpamSCT243YPb2qkTsFSbU9v52EVsIBcwYkx0t6D4fBRUHBScdLwYuIWvLm4nTbHWRX2xvgqsOka3m5R09jvd5hROvpJbdWvp5vabvDh94dBWDZ7lLba5lREc43OaeDm9IU9uFJTahtMc9M/D8F0TyOnpaVf+ZH3R4rL4dcZfol+zIbHUFv3j5qQWa+NjAp6qTDPuPcfZ7D2KJT85BK+KVpZIw4c13EFWfSMdKwL4WettLlxakiZ3u3Ok2qijGc73Rj4j6KHVLjkg5BHQVtLVqF9Lsw1GZIOAPSz6jsW2qqGgvEXpELwHu/rI+k/tD+CsuhT3idl29O6Wqls/BBJc5VoOIK3VfY62l9Yx86z8ce/zHELVGNYXBrqc2pbzg8SWD3FKQs2KoI4ErADcK43KppMHLZtBVOx7R81Q1JP3j5rABKF27emknlszDUHrQVZH3j5rBmbLE1pkY9geMtLmkZHYsd0vaoaKSi47M2rqs/iPmsSaoz0rCM3arTpcpgoe5pMrFeclVc7Ktk5UkFOJV2NuSvLW5KyYmKUjLCOWZFLC6WVkcYy95DWjtU5q3ss1iDIyNoN2GdrjxPxK1ulbbxrpW9kWfefl5rB1DX+mV5ZGQYYctbjpPSVtR+CGe7O5S/7W3dR+qXQ1Sz7VRvrq+GmZxkdg9g6T5ZWCwZKnGh7dsxyXCRu932cWer7x+XmqQjqlg8dxO7VGlKX0+Zl6yq20djbSxENM5DAOpg4/ILmlQ9SHVdyFfd5HRnMUQ5tnaBxPiVF5nZKVZZZq8Mt3SorPV7ssPOSqMGSqHeVcjGSsB2OiMqnauh6CpNmmqaoje9wjb4bz8QoHTs3cF06MfoPSOTukjhyf33fmfctmit8+Dz/ABao3TVKPWTwQbU1V6Ve6uUHLdvZbv6Bu+Sjkx3rNqX8cnK18hyVhk8s61tTUIqK7FoqiIsZuBERAEREAREQBERAEREAREQBERAVREQBERAEREAREQBERAEREAREQBERAEREB6aVlQuWGFfjdgqUZIPDJ3pSsE1G+jfjai3tB6WniPP4rQXWj9CuEsOMMByztaeCsWqtdRVsc7d+yfWHWOkKV6ho2VtubVwes+Nu0CPvMP8AGfNbS+OHujupfarXH4o/0IizcV0TSdfHcbQ6hqPWkhbsOafvRncPp5LnXArY2e4yW2vjqY9+zuc38TTxCpTlpZ4vilnzqbS6rdfM9Xq3Pttwkpn7wN7HfiaeBWsO4rpV9oIr7ZmVNIQ+VrduE9Lh0t/jpXOZWFriCCCOIKmpHSynDL3mw+L1LZkm03chPB6DUEF7R6hd95vV4fBai+Ww2+qzGCYJN7Dxx2Fa6KR8UrZI3Fr2HLSOgqZUVVT3y2ugn3S4+0aNxB/EFaL1rS+p7ajON7R5UvUuhDAcFbqwX6W01G/MlM8/aR/MdqwLnb5rfUc3Lvad7HgbnD6rXkkLFlxZ568slLNOaOjaipLZdbP+lG1LIi1mWTjg7qa4cc9HWFzZ8qq+eTmea5x3N7W1sZ3Z68daxHuKipPU8mhZW0rWLg5ZXb2RkCZZNLXTU0gkgldG7raeP1Wq2t69tkwqJ4OvTquO6JrQ6p4NrIc/7yP6LY+kWW5YD3QOceG2Nh3yXPWyq6JetZlWffc6lPiU8YmlJe5O36et0ozFzjNreCyTI8F4GmKX+2n930ULZUOY4Fj3NI4EHCu+nT/7RL/iH6qeZB9UZPtds+tMmcenqCMAyGV+N52n4GPBeudstt3tNOxwHR67vmoK+pe92Xvc49biSrTpdyc1LoiHfU4fy6aRvtR3mmuLI44In/ZuJEjt3hjyUbe9HvyrLisMpanlnLuK0q03OXU9FyoXLwioapXKq0ZVWtyr8cakvGORGzetzZLY64VYZvETd8juodQ7SrFtt81bUCGFu/i5x4NHWVMJJKWwWsRt9Z5zstPF7us9iz04Z3fQ69nbJ/eVNootX64MoKNtHTerK9uBs/cb9VEOK91E0lRO+aZ21I85cUjbkqJy1M0uIXnNlnt2Mu2UUlfWxU0PtSHGegDpJU7v9ZFZbA2mpjsyOZzUQ6QOl38dJXjTFsZa7a6tq8RzSM2nF27m2ccfM+Chmobq653B8xyI2+rE3qb+fFZf5cPdnipN391heiH7s1FQ/oWBI7JV6Z+SsVxytVs9FTjhADesqBm8KxG3es+nZwRIVJYRvtK281t4haR9nEecf3Do88Lf68rg2KChad7jzr9/gB8SszR1CKKzuq5gGun9baPQwcPmVCL3Xur7jPVO3B7vVHUOAHktl/BTx5POw/7q+cvww/qamodvKwnner8zslY54rVZ6SCwiiIigyBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAF6YV5QISmZkT1M9K3EPiNDK71m74s9I6QoNG7BWdSzvilZJG7Ze05aR0FZac9LydGzuHRmpG3vtv9BrfsweZk9ZnZ1ha1pwVNI3QX6zkEhrjud/u39f8dBUPqaeSmqHwzN2XsOCFkqRw8roZOIWqX3kPSyTaRvfocwo6l+KeU+q4ndG76FZesLHgvuNMzcT9uwDgfxfVQtjsFTvSl+FRGKCukzLwic774/Ce34q0GpLSzwt7QqWtX7TSXzXkgj24K90lTLSVLJ4Th7DuzwPYpJqiwOopX1dK3NK87wB/Rnq7lGHNwscouLO3Y30akVODJnT1NHfqJ8MjNlw3uYTvafxAqL3W0z2+T1xtxH2ZANx7D1FYsE0tPM2WF7mPbwcOKlttvNPcY/RqxrGyuGMOHqP8+B7Fkyqmz6nqoVaV9FRqbT8+SDSMWO9pUxuum3szJQZe3piPtDuPSozLCWuLXNIcDggjeFhnBxe5zq9pOk8SRryF54LKfErZjWPBpODRaDl6D0LF52VBG6Pe2q84VbwmEGWey9ULl5wU2UGWCVRewxegwqRhsthquNZlXWxK+yLoxvKnBkjTbLUca2lrtc9fLswtwwe1IR6rfz7FtLVpyWXElaHRR/g+876LbV90pbTCKamYx0rRujbwb2k9fvWeNPG8uh16FmoR5lbZf1Pbn0Wn7e1oBc53QPakPX3KJV9ZLXVTp5iNo7gBwaOgLxU1M1VMZZ5C956T0dg7Fba3Kic9Wy6Gre3+taI7RXYMbkqW6RsfpEja6qb9gw/ZsI9t3X3D4rE03Yn3KcTTAtpIz6x/Gfwj5lb/U98Zbaf0KhcG1BAB2Buib1dh+CvCKS1SPFX13OtP7PR9T6vwjXayvgkc63Uz8saftnA+0fw+HxUGnkznerk8pJJJyT0rBkfkrDObk8nQs7WNCmoRPL3ZK8gZKpxKuxtyVjOg9kXYWZK39gtjrjcYoADse1IR0NHH6LVQR9a6Xpy3x2ezPqar1JJG85IfwtG8D+OlZqUNTOPxG65NP4er2RZ1jcG0VrbRQENfOMED7sY+vDzXN6h/FbO93B9wuE1S/I2z6rfwt6AtHM/JSrPUy3D7XkUlF9er+Zaed6tqpO9UWA662CIiEhERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREBUFZEb8LGXtpUotGWGb6zXJ9BViQZMbt0jesfVSm7UEV2omVNI5pkDcscB7Y6j/HFQCJ6kFivLqF4ilJdTOO8dLD1j6LYpzWNMuh2bS5g48mr6X+xrXAtcQQQRuIPQvUby0gg4Kll7s7a5npVJjn8ZIHCQfX4qIuaWuIIIIOCD0KsouLNG+snTeH0J7pzUMdbF6DcnN50jZa9/CQdR7fisLUemXQmSrt7Mw8XxDizu6x8FEGOwphp/VRiDKa5EmMYa2bpb+91jtWSMlJYkeNr2lW0qOtb/qv8EQezC8cF0S86cprmz0ugcyOV42t3sSdvYe1QetoZ6OodDUxOjkHQentHWFSUHE6VlxKFZbPfx3M623+ela2KoBniG4En1mjsPT4reOjtd7iLhsveBxHqyN71Ci3Cqx743h7HFrhwIOCFMajWz3R6m34m9Oip8S9zc1umamPLqVzZ2dA9l30WhnpnxPLJY3Md1OGCt7R6iq4cCoDahv7W53mtxHe7ZWM2akbH7MzMjz3qdMJdHg2uVaV94S0vwyBuhXgxKfvsdqq/XhGznfmGTI8t6wpdKN381Vkbtwezp8FDoy7GKXDKv4cMhnNKnNKVSaWqxjYmhf15yMe5eP5L134oP75+ipypeDA7Ct+VkY5pehEpRHparJO3LCzq3k/JZMWlBkc9V94Yz6qVRk+xePDqz/CRERdivQ07pHhsbHPd1NGSprHYLZTDany7AzmV+B27ty9SXi1ULC2n2XH8MDMe/grqlj1M2Fw9Q3qySNJRaaq5cOqNmnZ+1vd5fVb2KltlljEjy1r/wAcm957h9Fp6zUlTLltMxsDev2nefALSyyyTSF8r3PeeLnHJU6oR9KDuba2X3Sy/LN1ctRTTh0VGDDGd2394j5LRElxz0lVDSVk0tLLUzthgjdJI7g1oyVjbcnucW6v5VHqmyw1mVJ9O6bkrHMqq1pZS8Q3g6T6DtW2sul4aQCouWxJI0Z5v7jO0np+Cxr/AKsDQ+ntbsng6f8A/H6rKoKO8zyte+qXUnStv1fZGZqC/QWmm9Ct2wJwMAMA2YR9exc6qZ3Pe5z3FznHJJOSSqTTZJJOSVhSSZWGdRyZv2dlG3jhbvu/IkflWScoTlVa3KxHTSSKsblZcEecLxDHvW9sdqkuVcyCPc3i934W9JVoxyzWr1owi5N7I22j7L6ZVCrnbmnhO4H77uruHFZetrwHEW6nflrTmYg8T0N8FuL1cIdP2iOnpABKW7MLTvx1uP8AG8rmdTMXOLnOJJOSSd5WxNqEdKOHawleV/tE/SvSv7lmeRYTzkq5I7JVkrVZ6OEcIoiIoMoREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQFxrsLIjkWICvbXYUovGWGSmyXx9EWwzEvps8OJZ3dnYt3dbRFcovS6Rzeec3IIPqyfn2qBxyLdWe8zW9+B9pC72oyfeOorYhUWNMuh2be6jKPKrbx/oYk0MkEro5Wlj2nBaeIXlrsKayw0F+pOcjcNsDc8bnMPUQotcbbUUEuzM3LD7MjfZP0PYolBx3XQ1rzh7itUd4+TNs19qrW/EbuchJy6Jx3Hu6ipnT11p1FT8xI0F+MmKTc5v7p+i5kMhXGSFrgQcEcCFMajjs+h5S84XGo9cfhl5RLbpo+WPMlufzzf7N+5w7jwKi89NJBIY5o3Rvbxa4YIW+teq6yl2WVP8AOohu9Y4eB2Hp8VJIrpZb1CIqjm8/2dR6pHcfoVfTCfR4NBXF5abVY6l5RzYtIVMEKfV2jaaR21Rzugz9142x58VoavS10gJ2YBO0feidn3cVR05LsdGhxejPpLD99jQMe5jg5hLXDpBwVmRXWvhxsVcuBvw520Perc1JNAcTRSR9PrsLfirOwqbo61O/a3izZR6huLM5lY/P4oxu8l7/AJSXDrh/w/zWq2CqbBVtcvJtLidVfjZtJNQ3F4GJWM/djG/zWNNd7hMCH1cmD0NOyPcsXYKrzahyk+5SXEqkusmeZHvkdtSOc93W45K871kQ0ssxxDE+Q9TGl3wW2pNM3SowfR+aafvSnZ93FQotmhW4hCG85YNEGkq7FA+R4ZGxz3ng1oySptRaMhY4OrKh0vWyIbI8+Kz311ksMTmRGJr+lkPrPJ7T9SsqpP8AFscarxdTeminJ+xoLXpGom2ZK93o8f4BvefkFIJJ7Rpun5sAMeRnYb60j+/89yjd11hVT7UdEPRo/wAXF58ejwUVnqXPcXOcXOJySTklTrjD0mBWlzdvNxLC8L+5vL5qOquRMeeZp+iJp4956VHZZu1WpJsqw5+Vryk3uztULaFKKjFYR6e/PSrROVTivbW5VDbSSKNblZEUeUiiytnQUUtVOyGnjL5HnAaFZLJhqVVFZZ6tlBNW1UdPTs2pHnd1DrJ7F0SGOj0xZSZHhz+JOMGV/UOz4LzbqCj01bH1FS9plI+0k6Sfwt/jeoRfrzLdKvnJPVjbkRxj7o+q2Viks9zz0nLiVTTH+WuvuzGutxmr6t9TUOBe7oHADoAWnlkyvUsmVjOdla0nk9BRpKCSXQo45XlEVDZCIiEhERAEREAREQBERAEREAREQBERAEREAREQgIiIAiIgCJhVwgKIq4TCAoirhMICiKuEwgKImEQBERAEVcJhAURVwmEBRVBTCphAe2uwr7JFjKoJUl4ywbairpqWYS08hY/s6ewjpUvt18pbhH6PWNZG9wwQ72H+fzXP2PIWQyRZYVHE6Ntezo7Lp4JhcdNhxL6BwH+6efgfqo5NBJBKY5mOY8cWuGFmW6+1dGAzb52IfceeHcehSOC5Wy7NEU7W7fQyYY39hWXEJ9NmbrpW136Hpl4IbkhehIpLW6YaSXUcuz+xJvHmtBWW6so8mene1o+8BlvmFSUJR6nLueG1KfVGVRXyvosCnqntaPuOO03yK3tJrWZoAq6VknW6M7J8t4UIL8dKoJcdKhVJLozz9fh1Gp6oo6dDq61zt2ZxLHniHs2h7lcE2mqwEE0JLvWO00MPnuXLxP2r2J+1ZFWfc574RCPok4/JnTf0Rp6pGY2U5Ddx5qbHnvT+T1i/s2/5g/Vc054FOeHYnNj4K/w6sulZ/wC/qdL/AENp+mG3IyAA7vtJ8j4pt6aowG5oW53jcH/Vc054DqXkz9qc1dkP4ZOXrqyZ0qXVlpp24g5yTpxHHsjPjhaqr1s85FJSMZ1OldtHyCg5nKtumPWqutJmanwi3i8tZ+Zvq7UFxrAWzVT9j8DPVHkFqHz9qxHSnrVsvJWJybOnTt4QWIrBffNlWHSErwTlUwq5NhRSBJKYXoMJV5kWSoJcki21mSsiKHsV6KBSSw6anuJbLLmGl/GRvd+79VkjBt4Rp17mFKLlJ4RrLTap7hVNgp2ZP3nH2WjrJU/pae36YthfNINt258mPWkPUB1dnmlXXW3TdEIImDbIy2Jp9Z37Tj81ALtdam41BlqZC4/daODR1ALPtS+ZxMVuJS3+Gn+7L9+vU10quckOzE3dHGDuaPme1aGWXKpLLlYznZWvKTbyd+hQjTioxWEg52VbKqSqLGbSWAiIhIRFXCAoirhMICiKuEwgKImEwgCJhVwgKIq4VMIAiIgCIiAIiIAiqiAoiqiAphekXoBCDzhVwvYavYapKtlrZVdlXgxethTgrqMfZTZWRzfYqFiYGsxy1UwsgsXgtQnUWcJhXC1UwoLZPGEwvWFUNQZPOEwrgavWwmCNRZ2Uwr+wqFqEaizhUwrxavJahOS3hML3hVwhOTwF7aVXZVdlApYPbX4V5sixsL0CrZMsarRu6K9VtJgRzFzB9yT1h9Qt5S6pp3txVxPid+JnrA/NQoOK9bWVkVSUTepcRq0tk9jJu1Q2puVRNE0CNz/UDRgYG4LXklXTkrzsrG3k59Wprk5PueMlV2ivWwmyoMOUU2im2VXZVC1CNim2VQuKqWqhahOx5LiqZK9bK9BiE5RbwVUMKyGRZV9kGehMFXUSMNsRV1sJ6lnMpuxbChtVTWP2aaB8m/BIG4d54BXUcmvO4UVls1EdP2LY0FsqK2bmqWF0junA3DvPQpfbdHsaQ+4SbX+6iPxP0WwrLvbLLAYKVjHPH9TD8z/BWZUsby2ORV4nreigtT/YxbVpWlomie4ubM9u/ZO6NvfnirN81ZHC0wWsh7+BmI9Vv7o6fgo9eL7WXIlsr9iHoiZub49a0UsqOoksRIo2M6slUuXqfjsi5VVT5ZXSSvL3uOXOJySVgSSHKSPyrDitds71OmkUc7K8lEVDOkURVRCSirhVVQEIyUVcL0Gr2GqSrZa2U2Ve2FXYQjUWMJhXixeS1CdRawmFcLVTCE5PGFXC97KrsoRkt4VMK7soWoMlrCorhC8kISmeEXoqigsURVRAEREAQIqhCD0AvbWqjQrzGq2CjYa1XWsXuGJz3BrGlzjuAAyStnDZrlLnm7dVvxx2YHnHuVku5rynvg1rY17ES3DbDdf1XW/5Z/0VwWK6/qut/wAs/wCinYxOUvBpOa7FQxLe/oK6fqut/wAs/wCi8usd0AybZWDvp3/RNiNUvBoXRq26NbaajniOJYJIz+0wj4rEfGjRkUmuqMBzF4LVmOjVssVcGRTMbZXoMV4MXtrEwS5loMXsR9izaejmnzzEMkmOOwwnHks5liurmhzbZWkHgRTP+inGDE6mXhGm5teTGt9+gbr+q63/ACz/AKLw6w3bH/ldb/ln/RNgpPwaEsXgtWwmpZYhmSJ7BnHrNIWO5iYMmXHZrBjbKqGK/sL3HC6R4Yxpc5xwA0ZJUYDmY4Yq7C2sdlucgJjttW/HHZp3n5K5+gLv+qa7/LP+idCFPO6NKWLyW9i3E1lucMZfNbayNg4ufTvA8yFgyQvjdsyMc13U4YKYLZljONjFwqgK7sL0GJgay0Gr0GLYwWqum2eZoqmTaGRsQuOfILJFgu36qrv8s/6KcY6mPXnoacRqvNrdfoG7Dja63/LP+ixTRzNIDoXgk4ALSMnqUpZ6EapYzg13NqhjW5ZZrjLnmrfVPxx2YHHHkEdYbt+qq7/LP+ihpIiM3JZRoyxeS1biay3OKMvlttYxg4udTvAHjhYMsD43YkY5h6nDCjBmTljONjEDVcYzevewr0bMngpSKynsZNBb6isk2KaF8rukNGcd/UpJRaRrXgGodHAOkE7TvIfVeNMuuFtqJnNtlXO2SPBYyJ3HO48O9bee4ailGIrVUQDrFM9x8yFmioJfEca4ndzniilp8mVTacttE3nKg87j70pAb5JV6goKKPmqRolLeDYxssHj9FHqqjvEuZaqkrnADJdJC/A925a50cpeGCN5c7gNk5KvzF+E1lw+c/jrty/ZGbcr/XVgcwyc1EfuR7vM8StHI9bEWu5SgmK31bwOlsDz8ArT7Jdz/wDaq7/LP+iwylnqzp0KUYL4FsaiVxWK8rbVNnucLNua3Vcbc42n07wPeFrZonRu2XtLXDocMFUe50IRaWcGI5WyFeeFacFRmaLPCKp4qigyBAiqAgKgL21qNCusarYMcmGtVxsauMYs2noaidu1DTyyNzjLGE7/AAVkjXnUS6mEI+xV5tboWG6/qut/yz/oqmw3X9V1v+Wf9E2Kan4NEY1bLFvZLFdGNLn2ysa0DJJp3gD3LXy08keOcjc3PDaaRlMGROWM42MAtVNlZJYvOwowW1lkNXoMWTDTyTPDIY3SPP3WtJKzY7JdJG7UdsrHjrbTvI+CYK698Gp2FQtW6/QF3/VNd/ln/RWKi0XKnaHT26riBOAXwPaD5hNiycm8JGpLVbIWVLG5ji1zS1w4gjBCsOChoumWSF5XsryoMqKIiKCQiIgC9BeQrjVJDPbAsmNqssCyomqyNebJDoyDnL/E7G6Jrn+7HzXdNNR7FqDjxe8n5fJce0LB9vVTn7rA0eJz8l221R81a6dh3HYBPjvVq/w0UvLObaLmcRlL8scfUywiISBxK0D0ARMjrRAWp6eGojLJ4WSNPEPaCodqPQdDWRPlt8LY5Rv5vOA7uPQfcpuqFXjOUHsZIVZQ914fT6HzddrRJQyO3OLGu2TtDBaeorVOZvXZ+UG1xtmjrAwbFQDHKOs9B8vguS1NOYZ3xn7pwt5YlFSRh4jbQpQhcUdoy7eH4/wYIYrscWTwV0M3rfaXtwqriJpBmKD1jnpd0D5qYxy8HDrV1Sg5vsTXRVj5qKCmc3BP2s5+XyXSgAAAOC1OnqL0ahEjxiSb1j2DoC2y1bipqnhdEbXC7d0qPMn6p7v+yCFVVFrnUONa4pObrbnCBuD+cb47/moA5i67ygUwF52sbqiAZ7xkfRcrezBI6l0vVCLMvGfijRreY4+hibC3+jKfbvzX43RRud48PmtTsKV6Jhw+rmxwa1o95VqcczR5a+q6befyOu6ci2LQxx4vcXe/HyW1WNbY+ZttPH1RjKylzqktU2zt2lPlW8IeEjRaxm5rTVUP7TZYPEhcM1CecuDR+BgHxK7FygzbNtpYR/WS7R8B+a45cvtK+Z37WPJblFYpfM6d3LlcMS/NL+hqubV2ngMs8cYG97g3zKvc2tjYKfnb3SjG4P2j4b1dLLPL1K2mDl4Ov6UhAqpXdEUYaP48FKgtDpSPFJNL0ufjyH5rfLVunmqzZ4PDRZw98v8Aco4hrS48BvXIGO9JvbZCPamdL8T811O9T+jWWsm6Wwux34XLrQzNW534I8eZ/JZ7OPVnZuanI4Rc1PKUfrt/c6LpiPZthf0veT8luVhWePmrTTt6SzJ8d6zVqVpaqjZoWNPl21OPsjUapl5nTda4/ej2B4nC4RqR23WRM/Cz4ldn19NzdkjiHGWYeQyfouKXg85cpT+HDfILaorFL5s69xLlcLf/AJS/oarZW00/T89fKNhGRzgce4b/AJLC2VIdHQbd55zG6ONx89yywWZJHk7qpooyl7HYNKs/m88p+88DyH5rfrV6dj5u0RE8Xku962q0q71VZM6PDafLtKcfb+u5hXiXmLPWSn7sLj7lyi1s27qwn+qicfPA+q6NrSbmdNzgHfI5rPM/koBZWZmqZP3WD3n5rcs47ZN3ilTkcDrPvNqP9zpVgj5u0Q/t5d5lbJWaOPmqOGMfdYB7lfXPm9UmzFb0+XRhDwkR3W83NackZ0yyNaPPPyXB9SO27q4fgY1vz+a7PyhzfYUVOPvPc8+Ax81xK6P52vnf1vP0W5TWKPzOpdPl8OhH80s/Q1TwrDlkyBY71VnHgy0VReivKgyoL2AqAK40IQ2e2BZEbF4jasuJiujWnIu0tO+aZkUbcve4NaOsldp0bZ2QiGIDMVMAXH8T/wDvvUB0ZbecndWvbkR+pH2uPT/HWu02mjFFQsjPtn1nntV6kuVTz3ZzIR+2Xah+GG7+fZGciqi5x6M8uAcC08DuK4RqmkMbJoiN8E5b7yPou8Fcl11S7F3uLMbpBzg8Rn4hbdq93E6NmuZSrUvMf3RzVzF52FlOavOwsuDyqmSPQkH88qp/wRho8T+S7daI+btVM3fnYBPjvXJdEU5FvlcBvmm2R4DHzXZY27ETWjg0AKtztTijDw77y8rVPCSPSi2v5diywxdMkw9wJUpKgnKFNmqooM7msc8+JA+S16CzUR67h0NV1D23+hxy/O5y7TnqIb5Bah4WwrHc5USyH7zifesGQLZl1OPVqcytKflsx3K2VccrZWMsiiIigsEREBUK40LwFcYFKKyL8YWZC1Y0QWbCFdGnUZPtEU/+jXOA3zTYHhgfNdkY0Nja0cAMLmmiKbFPbI8e0ecPvK6YFF08KMfY1OELVOtV8vH0CgnKDUH06kga7GxG55wes4+Sna5hrafndQ1ODuiY1nuz81jtlmpk9fw3EazqPpFNkW56YPLmyyNOehxUo03e60Bw59xdFg+schw7Qorhb7TlO8se8NJdK4MYOtdCKTeH0PnFzVnhzi/izsdXppRPTRzDcHtDsK6rNLFzFLFF+Bgary47xnY9nT1aFq6kb120HT2TxbMzHwXGrqwenvPWAfcuu8oNQG2ympwfWkl2vAD8wuSVp26yR3RnHkt+ivuv1Nq/lo4XFPvLb6GE2PJAA3ldO0fZtlsFO5vD7SY9vV8lD9OUPpFdzzx9nD63e7o+q7DYKL0WgD3jEs3rO7B0BXnLlU3Lu+h46FP7Xcxpfhju/wCyNqBhFVa6+V4ttpqKnPrNbhg63HcFzUm3hHrIQc5KMerMyCaOeMvidtNDi3I6wcH3hXCo9oeR0mnW7ZJLZXjJ6d+fmpCpnHTJovWp8qpKHh4IdyhQZpqOoA9l7mE94z8lyKti2KuVuPvFdw1nBz2m5zjfE5snkfzXG7pHiq2vxNBW9ReaXyLX65nC4y/JLH6M1ewpxo2n/wBHgY3zT4+AUNDV0rRlNgW2Mjo2z7ys0PhzLwjxN395op/mkkdFaA1oaOAGF6VAhXJPXkA5QZ83KmhzujiLj4n8lzF7dp7nHiTldE1jS19XfKp8FHUSMa0MYWROIOB0eZUSNiu36rrP8B30XSg0qcVkjjc8UaFKG+E2/wBTTc32Ld6Vgzc3SY3MjPv3Lz+gbt+q6z/Ad9FvdOWivp2zvmoaiNzsAB0Thn3LJBx1Lc8ldKpyZJRZ0fT0fN2eHrflx8StkrNHHzVHDHjGywD3K8VzKj1TbPT21PlUYQ8JGg1rNzWm5m53yvaz35+ShFlj2myHpe8NHl+akvKHNiko4Afae55HcMfNarTMO3JRtI9uTaPnn5Lo2vw0tXzHHHp4TTorrUmvojocTBHExg4NaAvaIVyzMlhYINyhzZqKKDoDXPPicfIrkVQecqJH/icSuka+qdq+T790EIb3bs/Nc2cOtdKCxTijLxeWi2oUvZv6lsDepZouHDaubH4WD4qLgKeaMps2+IAb5pvmAslLaWfB46/k3R0ru0jqdBHzVBBH+GMD3LIQDAARcpvLyerhFQiorsRDlCmxRUkAPtyFx8B+aj+nIecETf7af3Zx8lncoE4ddoIs7oocnvJ/JXdJQfzmiYR7LNs9+M/NdSh8FHPszD/1B/w7S2/PLP8Av1J4NyqqKq5RsHOOUCozeGtzuggz55PyC5DOckk9O9dF1zU85c7m/Psnmx4YC51N0ro4xCKM/F3ohQpeI5+phSLHesmRYz1iZzIFoqiqeKAKDMemhXmNXhoWRG1SjFJl2Nu9bCjp3zTMijbl7yGgdqxYWKZaMtxfM6te3Oz6kY63Hif461mhHU8HMu66o03Inuj7QyMxMAzFTDefxO/jepusK1UYoqFkWPXPrPPaVmrUr1OZPK6G9w62dvQSl6nu/myhIAJO4DivMErJ4GTRHaY9oc09YK02rrh6BY5Ax2JZ/smePE+Sv6YeX6boSf7IDy3LHoejUdd0WqKqvu8G1KgHKDT4uVNNjdLEWnwP5qfqKcoEG3aqecDfHNjwI/ILJbvFRGxw2ajdRz32+pxeWPZe5vUcK3srYV8ezVydROfNYuzk4W61ueUuIujWnTfZtHRNE0uKe3R49p22fPPyXTVC9I0+xVwNA3Qw/IBTRa92/jUfCHBVmlOp+aTBXLtf1ObzVEHdBCGjvxn5rqK4prKp56ouMoO6SYtHdnHyVbZfE37HrbB8tVav5Ysgkqw5FmSrDkWRnnKZjvVsq4/irZVDaieURFBcIiDipIPQV5itNV5ilFJGREOCz4G5IA4lYUQW5s0XPXOlixnalbnzWSKyzQry0xbOw6Rp9iriaBughx7gFM1HNKR/6zL3N+akaw3bzVa8E8Fhps1J922CoRdNHVlfX1NR6ZC0TSFwBa7cOpTcosEKkobxO3GrKEZRXSSw/kQGn5P3h4NTWscPwsYRlSm2WSmt4a5vryNGGkjAb3BbVFeVepJYbOdCwt4TU1HdDCoThVLgASTgDpUI1bqqJkMlHb5c59WSZp3Y6m9feqQpubwjpUqTqvwl1b6Je5odZ3dtZc5JI3ZihHNRftHpPn8FCw0udgbyfesipmMz88GjgFsNPUfP1nPPH2cO/vd0Lpxj0iji8a4lTqtRp+iCwvfy/wBSX6Rs4zDA4bm/aTHrPV8l0IDC1dhovRKBrnjEsvrO7OoLarRuamueF0RPC7Z0KGqfqlu/8FFA9d15nroLdEciP1n4/EeA8viptVzej0ss2w5+w0u2WjJPYAuT1cFzqK11TJRVRkkk23HmXdfcrW0Vq1Psd+3qRtqdS6l+BbLy30J5o7EdDLAPuOB8x+SkSjWmGyxVMzZIpGB7AQXMIG4/mpKFW5S5rwcThtWda2U6nq3z9TFucAqbXVQH+sic33Lh9zZlsbiN4yCu9HguLahpuYq6uHH9FMcd2fzWW1e0kdyMebYXFP2T+hHms2nBo4k4XW9JwBtdw3RRYHuC5jbouduVOzreM+G9dc0pH9nUyEcSGj+PFZ6j00ZM8NSXMvqUfGWSFECEgDJ3Bcs9aEwvIkYfvN81XbZ+IeaArhMKm238Q80D2k7iD3FCMlQERDwQk55r+favEUQO6KHPiSfos/ScGK6EdEUWfdj5rQ6mk9K1TUgHI5xsY8MD6qXaUj9epk6gGj4rqei2fyNfje9zZW/hOT/39CSqhVVaqJBDTySHgxpd5Bcs2EsvBx3V1Rz1fcZc+3MWjuBx8lESFvLxIXxtzxe8uP8AHitOWrqyWMIx/wDUE8Xapr8MUi2Auo6MpsG3R49lm2fLPzXNI2F8jWD7xAXYtJwgVjiBuiiDR8PkjemnJ+x5aa5lzRp++foS1UKqqE4GSuUetOV6vl9J1HVgHg5sQ8gPiVKtKRfzyV2NzIw0ef5KFSv9Lvhk4iSoc/wySuhaUjxSTSfifjyH5rqVfgt8fJGtxr4uLW9D8kMm9wqOcGtJPADKqsG9zej2Ssl6Wwux5YXMSy8G3COqSiu5xbUk5ljlkJ3zTF3vJUTmCkN8P9CzqBK0Eo4rp1OuCnGqilfSivwpL9jAk6VjvCy5Asd4WBmjBlgjeqgL0QqtaoMuT0wLKiarUbVlwtVkjBUkZdFTvnnjhiGXvcGgLs2kLSyMxNDcxUrRv/E7+N6gWjLcXyOrHNzg7EQ6yeJ+S7Na6QUVDHF97GXnrKvUly6fuzmUofa7xJ+mG7+fYzAiLBvFVJR2ueaGN8kobhjWNLiXHcNwXPSy8HpoxcpKK7kH1bWG5agFLG7MVP8AZjv+8fl4KX6ZcP0Oxg4MeWgdS5xDR3AV8T3UdUfXy5xhd0+C6DphsscE8csb2YcCNppHR+S6FaMVQwuxr8Qu3/EqdrT9EItezl1bN6tRquD0jTdY0DJazbHgcrbhW6qIT0ssR3iRhb5jC0IvTJM2qU+XUjPwzgtzZ9s13W1WKGHna+CP8UgHvWfc4y1oDuLHFp/jwSwRbd3iPQwF3uXWxmRyP+oo8i9qtd1n6r/J1LSkfrVMvc0fFSRabTEexbC/8byfLctyudcvVVkTwqny7OmvKz9S1VSiCllmPCNhd5BcE1DKTBGCcl7y4/x4rtWqZuY03WuB3uZsDxOFwvUD81MbPwsz5lZrdYg2d9vl8NrS/M0jRTFYciypSsSQqWcCmiw4q2V7crZVDaQREQsECKoQHpqvsVlvFXmKUY5GXFxUm0hFzl8iON0bXO92PmozEpnoWLNRVTfhYGjxOfks9JZkjkcQlot5v2Ow6Zj2LVt9L3k/JbdYdpj5q1UzOnYBPed6zFoVZaqjZ17Ony7aEfCRiXOvhttE+qqNrm2YBDBknJwtVTatttTtc22o9TGQWAfNYvKBPsWiCHP9LMM9wGfouf2uq5q8FhPqyep49C2aFCE45kZ+JN2vDVcU/W5YXjC6naI3h7GvactcMgr2tRpyp5+2iMn1oTs+HQtutWcHCTizHb1lXoxqLuiMa6jqHWUSwSPayN/2rWnAc07t/cVyesDhUHaJI4jPUu71tMyropqeQZbKwtPiuKXemfBI9kgxJC8scty2lmDj4N64p/aeGThHrB6vmu/0NYASQAMk7gF0XSVoG1DC4ZbH9pKes9SiGnqTn6wzvH2cO8druhddsNH6JQNLxiWX1ndnUFlqT5dNvuzxdCj9qulTfpju/wCyNlhVReJJGRML5HNa0cS44AXLPWnpUwsY3GhHGspx3yt+qp+kqD/bab/Gb9VOGQ2lszLQLHZW0jxllVC4cN0gKyAowE0+gXLtcU/N36p3bpmB48sfJdRUF5Q4MVNFUY3Oa5hPcc/MrZtnipjydLhuJVnTfSSa/YhGno9u6td+Bhd8vmut6bj2LSw43vcXfL5LmGm4tmeqfj2cN9/5Lrdsi5q207OBDBlbFy8UkvLPE8Ppv+IVM/hWP3MpaXWE3M6aqt+C/DB4kLdKJcoM+zbKaDO+SXOOwD81pUVmokevsoa7mEfc5jcJnCcNDjub1rF55343eZXiuk2quXsOPJY+2uk3ued4lN1byrNeWZ0T3ySMYHu9YgcSur6Vi/nkj+iOPZ8/+y5TZW89d6ZnRt5PhvXY9KR4pZ5D954HkPzVarxRkzmUYud/Tj4yzfBHEAEngN6LDvE/o1nrJs4LIXEd+Ny5iWXg9bGOqSiu5y1knpN7Mp37crn/ABK6JpZmzbXu6XSH3LmNDIGXemYekOHuXT9LvDrY5vS2Qrp3P8nC8mlxSalx9x/LBJf7+pulq9SSGLTtc5vHmiPPd81tFjV9M2soZ6Z5w2VhaT1ZXMi8NNm/Sko1It9E0cLue+SNvQAsAtUgv9oq6Kcx1ERa9mQDjc8dYK1NLRz1cmxBGXHOCegd5XWe+6OZx6MoXs6r9Mt0+2MFyy0xnusIxlrHbbu4LsGl4CyjkncMc47A7h+ajmmNKyRRh0oLQ7e95GC7sA6lPYo2xRtjjaGtaMADoWvcVEoaF1Obw+3nVuPtEliKWF7+5cWHdZxTWqqmJ9iJx9yzFFtd1wgtTaRp+0qXbx+yN59+Fp046ppHqLak6taMF3ZBrU3ar2k/cYT57l0/T8fN2eHrdl3mVzSxfaPqpRvGQwHu3rq9FHzNHDH+FgHuW/dv7tL3OPUrK743cVl0ilFf7+hfUe1tNzWm5W53yvaz35+SkChvKHMBTUUGfae55HcMfNaVFZqI7thDXcwXv/Tc5ZdjtVZH4WgLUStW0rHB9RIc8XFYEgHWFvy3Z528rc27qT8t/wBTXyNWM9qzpAOsLGeB1hYmiYSMYtVWtVwhAFUzaj3G3ethRU76iojgiGXyODQFhxhTXRNtL3urXNyc83EOs9J+SywjqeDQu63JpuX+5OgaQtTIjGGt+xpWgD9p3X81MwsS2UgoqGOEe0Blx6z0rLWnXqcyeV0N/h9t9moJS9T3fzYRW5Zo4W7U0jY25xlzgArJuNCNxrKcH/it+qw4Zv8ARZMrCLE/SVB/t1N/jN+quR1dNIRzdRE/PDZeDlThldUV3L4QoEUFjj2qqbmLrXxAYDZS4dx3/NY2mI81M8h+6wDzP5KQ69p9i+F4G6eEHxGR9FqtLxE0khxvkk2R/HiuxSepRl7Gh/1YtVGjWX4o4/VP/wBnUbPHzVqp29OwCfHes1eYmBkTWDg0ABelyJPVJs26UOXTjDwkiL6+m2LLFEOMsw8gCfouKXqTbuMv7OG+QXWuUOfNTRQZ3Na558Tj5FcZrJOcnkf+JxPvW9TWKSN6/ejh9KH5m39NjClKxZFkSFYr1VnGgi05eDxXsrwqmwgiIhJVAiBAe2q9GrI4q6wqUY5GXGV0TQkBNse7pmmwPDA+a5xGV1/QVNs0NrYR7R5w+ZKz0njMvCOJxNaoRp/mkkdOjaGRtaOAGF6TIVMjrXMPSJYIJyhzZrKODO5kbnkd5x8lzQ1BE3ONOHbW0D4qa69qs3qrcDuhiDR5Z+a51zq6cPhpxRbjaxbW9L2b+p2HSNwa+eJ4PqVLMf8AN/GVNguMaMryYpIA714XCRncfz+K7DSztqKWOZpGHtBWG7jnE13ODweejXbP8Lyvky8uca9twiuhnAxHVMyf3huPyK6PntWh1jRCssMrmjMlP9q3uHH3LBQnpmj1VjUUKyUvTLZ/Jkd0hamnmI9zmRjnJCPvH+PgugBafS9AaCyQtl/ppBtu7M8B4BbjI61a4qcye3RHHtbKNlrinltvf+n7BQrX9zDY47dG7cRzk3d0D5qX1dTHS0stRM4COJpc49y4jqe6PqJ5ZZD9rUuLiOpvV8Apt4ZlqfRHatNNJSup9IL6vsauoqBLM5+BjO7d0K3tt6h5LC53tTnVt5PI1dVabqT6t5JnpSUOhqYxjLXBw/jwXYaSTnaSGT8TAfcuFaPqMXV8RP8ASRH3b12iwS85Z4Mne0FvkVjuVmlF+DHw37u9qQ8pP6GyUZ15BztibKBvhlafA7vmpNntWs1FAKiwVsY3nmi4d43/ACWlTemaZ6u1ny68Je6OfWCnyHAcZph8guptGywNHADC5vo8c9cYo87mybfuz8l0nPatu8e8Uc1WrocQum+8v7Z/uFAeUGfNxpYc7o4i4+J/JT3I61ynX1Vm7XB4O6KMMHl+axWyzPPg7nDPhrOo/wAKbOfyzbUjnZ4kleOcWMXqgk7VsZPJuOptslOkG87d3P6I4ifPcu0afj5u0RH8ZLveuP6FZmKsnx0tYPeV2yijEVDBH+FgHuVbh4pJeWYLCOq/qS/KkvqXwtDrWfmdNTtHGVzWe/PyW9yFD+UKfFHRwA+3IXnwGPmtWis1Ej1tjDXcwXv/AE3OZVlS6G4sew+tFgjv4rpekbrE97SHfZVIGOx3V8lyGtm2q2Y53bRCzbNepLbLggvgcfWZnh2jtXRbUk4y6M8txPXO+lc0/UpP9V4+h9CKqiWnNW0ldA1kk4cRu2+kfvD5qVMe17A5jg5p4EHK5k6cqbwzqW9zTuI5i9+67opLGyVuzIxr2nocMheI6SniP2UEbP3WAK8iplmy91hgKqplae76jt1qjdz07Xyj+rYcnx6ApUXJ4RaEJTeIrJsK2rhoqWSoqXhkbBkn5d65Bqa9vr66Sd5w9+5jPwM6Fb1LrCa6zYaRzbT6jB7Le3tPaos6YucXOdlx3klb1Kmqay+pNe8hZ05QovNR7NrpFe3lk/0jBt0dO3G+ab54+S6qOC5/oynw63sO7YjDz5Z+a6ACFW8e8Y+x57gscxq1PMv6FValgilIMsTHkcNpoKuZCZC0jvZwWPQ6X/Zof8MfRPQqX/Zof8MfRX93WmR1plkYRjmipP8AZYf8MfRRPX1NRxW2mDKWBsjpdxEYBwAc9HcppkKB8oU4NbRw53Mjc8+J/JZ7dZqI6HDYKd1H6nGrvsfpWoEbQ1ofjAG5YY4q5USc5USScdpxPvVsFbD6nDry11ZSXdszKGnkq6qKnhGXyODQu36PtUcXN7LfsaVoa3td1/Nc50HbS9z69zcknmoR29J+S7dbqVtHRRwjGQMuPWelTUly6fu/6HLpw+13mPw0938+30MoIUz2rBvFwZbbXPVOIJY31R1uPALQSy8I9HGLnJRj1ZCdfXZslX6I132NKNp/a8/QfFc5fMHvc9wGSc8FlX+uc+Xm3P2pHnbkPWStNzq6aSglFdjFxqotUbSHSHX3l3M3bb1DyUy0jUD0ON27MM3zBUA51SrRdRtelwk9DXj4fRXpvMsHkr2m40dS7YZ28EEAjgUKxrfKJrfBJnO0wZ8lk5XJaw8HroSU4qS7kL5Q4PsqKoA4Ocw+O8fBazStMNqjjIyHSlx8yVJ9bQ89pyVw4xPa/wB+D8Vo9DjnKpuf6oO/j3roUJ4oN+Mk8Vou54fQ/wDGok/kyeqiZ7VQkda5xJzDlAqv9M1RzughDe7dn5rlMjlOdbVXOTXKXP8ASTFo7s4+SgEjsrov4YpexscY+F0aX5Y/1LUhWO8q68qw5YmcuKPBVFUqigyoIiISEREIPQVxpVoL0CpKsyWOwttRX660TI2UtwnhbH7AY7Gz3LSNcrjXKUzDOCl1RJxrLUf66rP8T8l7/ljqL9dVn9/8lGA9V20xHwQ9Xk2tTdKyrc81NVLKZDlxe7O0e1Y3OrD21XbVskT1T3k8mxpq2ell52nldG/GNppwVtIdV32GMMiu1Uxo4AP3KNiRVEiZzszEqeHqXUlH8r9Qfrmr/vrzNqq+zwuimu1U+N4w5pfuIUbEirzijEfBbM10ZJWasv0cbWMvFWGtGAOc4BDq/UH65q/76jfOLyZExHwR8fk39Vqi91UJiqLrVSRni1z9xWqmqpJn7cry93WSsMydq8F6nOFhGTM3HS28GSZUEqxC9NtRkjlmwp6uWnmbLBI6ORvBzTghbaDVd8gZsw3WqY0nOGv3KNCRehIpzlYZTlpPUupKRrDUP65q/wC/+SpLqu+zROjlu9W5jxhwMnEKNCTtVecKjEfBPxrubunvtypX7dPXTRO45a7BWUdYah/XNX/f/JRrnFQyKXh9R8bbbe7JGdY6i/XVZ/f/ACWpq7pWVZeamqll2zl227OT2rAL1bL1CwuhljKolhN7l4vVNtWC9U2kyRpNnRXOsog4UlTJCHe0GHGVtW6x1E1oAvVYAOH2n5KMh69B6PfqVUNLyupJv5Y6i/XVZ/f/ACWNV6guta8Oq7jUTOaMAvfnAWj2020WF0LKVSLypNGZzuTvKqJVhba9CRTkxumZ8c7mODmOLXDgQcELdUOqrzRY9Hr5AB0O3/FRgSL2JFOTG6KbyTuPlH1C0YM9O796AfJen8pGoSN0tM3tEA+ZUEEvanOqumPgupVF0ZJ67WF9rQRPcZNk8Wsw0e5aSapklOZJHPPacrCMq8GRWzjoWc6s1iUngyjIqc4sQyKnOdqZKcs31LqC6UoYKa4TxbAw3ZfjAWYNX6g/XNX/AH1FhIvYkUPD6hQcFiOxKRq7UH64q/7/AOSr/K6//rir/v8A5KLiVeud7UxHwR8fkkp1dqD9cVf9/wDJeHav1D+uav8AvqOmXtXgyJiPgla/JIHaw1EP/vVZ/ifktbW3y6Vkjn1Vwnmc4bJL35OOpa1z1bc9RsuhnhKpHdSZ6JVNpWy5U2lGRpNnRXavoY9ikrJYWE7WGOwM9a2rdZaj/XVZ/ifkowHL2HqXv1KqGltx2yScax1F+uqz/E/JWKvUt5rGBlVdKmVrTkNe/IytDtoZEWF0JTmnlNmXJUOkeXvcXOPEkrwZe1YpeqbanJXQ28syxL2rIpK6ekl5ymmfE/GNppxuWs21USJkrKkmsMk8OrL9EwMju9Uxg4AP3BXP5Yah/XNX/f8AyUXEi9CRRhPsEpJYTJHUaovdVCYqi61UkZ4tc/cVaptQXWkOaW4TxH9h2FoucKc4pT2wHra0tvBJDrDUP65q/wDE/JeH6x1Fgj9NVn+Io6ZO1eC9VxHwWWvyZVTXVNS3ZnnfIAc4cc71hPcqOerbnKW8mVuU3mTyyjirZKqSvBVTIkUKIigsEREAREQBVBVFVAegV6DlbVcqSuC6HJtK3lMpkjBc2k2lbymUyNJd2lUOVnKrtJkaS9tqu2rG0q7SZI0l7bVNtWtpU2kyNJcL1QuXjaXnKZJUS5tKm0vGUyhOC4HL0HKzlVyhGC9tqu2rO0m0mSNJe20L1Z2k2kyNJcLlQuVvKZTJOk9FyZXjKZQnBc2lXaVrKrlMjBc2k2lbymUyRpLm0q7StZTKZGkvBy9B6sbSbSZI0mRtqu2sfaTaTJGgvl68l6tbSptJknSXdtU21a2kymSdJe2lUPVnKbSZI0mQHqu2sfaVdpTkjQX9tUL1Z2lTaUZGkuly8Fy8bSoSmSVE9lypleMplC2C5tKu0rWVXKZIwXdpU2lbymUyNJ72lTaXjKZQnB72lUOVvKZQYLweq7Ss5VdpMkaS9tptqztJtJkjSXS9ULlb2lTKZJ0nsuXglUyiglIEryqqiFgiIgCIiAIiIAiIgCqqIgKoqIgKplURAVRURAVz2oqIgNlY7NXX66R0Fti5yZ+8knDWNHFzj0BdHh5I6drGR1uoAyqcNzI4m48Np2SsLkXuVvo7pcKarljiqqljBC6Q4DgCctB694OOxZOrOTO91d5q7nb62OrM0hla2Z5jkbk5ABO7d0bwqN7lkiIay0dXaUqIvSJGVFLOSIp2AjJHEEdBUusXJVT3OxUNfUXWohkqYWyujbC0huRnGSVFNVXzU9wcyyah9WSGRpEboWscHEbIORxBz4rtlXUttVfpq2NOy2ZzocdjITj34RtkpI+eb3b3Wq+Vtuc4vNNM6LaIxtAHcfEKcaP5NBfrBFcq6vmpOfcTFGyIOywbg45PSc+Cuav00+78sHoEeWx1rY55XD7rA3Dz/wC3zK6bQ1Ucup5bVRgMprXSMa5reDXvPqt8GN96N7EJHA9YWaHT+pJ7XT1L6hsLWFz3tDTkjOMDvC3Og9DHVMFVVVNU+kpYHBjXtYHF7+JG/oAx5rVaodNete3EUzTJLUVroomjpOdkD3LpesJ4tE8ntDZaJ+Kichhe3iQCHSv8Tu8VLewxuc+17pRmk7lS08VVJUxVEJkD3sDSCHYI3eHmsXRWnhqfUDbc+d8EfNPkdIxocQBjoPaV0PlspxUWS03Fo3MmczPY9ocP+la3kPpNu6XWsI3RwsiB/edk/wDSoz8IxuZbuSmztnMDtSvbNnHNlkYdnu2sqKa20JV6VhjqxUCropHbHOBmy5jugOHbg7ws3UGi9UXvWFxqo7VJHHUVLiyaVzWtDc4BznPABSrlZrorfouissk3PVkpjzk+sWsG957zj3omycI0tp5N7PW2ujqKjUginniY90Q5s7JcAcb3Z6VsJ+Sa00waajUUsO1w5yONue7JXOtHUYrtY2inLQQ+qYXbugHaPuCm3LhVc5eLXSZzzcD5SO1zsf8AxTfOMkbEX1tp6g07WUsFvufp/PRl73Ybhm/AHqk9qw9I2aLUGpKa1z1D6ds4diRjQ4ghpI3HuWkwBwCkOgZ/R9eWZ+cZqQz+8C35q3REdy5rnTcelr3HQxVL6lj4Gyh72Bp3kjGB3KSae5MhdNLQ3Wrr5qeaaN0rIWxNI2d+zkk9OM+K2vKVZX3vlBsFFGDiqhLHuH3WNeS4+RKnlDcYJdS1lkpwBDQUkWWjoLiRjwaG+ao3sWwfO+n7VLfL7R2yIlrqiQNc7GdhvFx8ACpfedBUNBqyz2Knuc809e4ulLomjmmb9+47zuPktzyRWVtPW3a9VYDGU7n08bncBg5e7wGB5rG0RXP1Nyu1V4cDzccUj4gfus3MYPI+9S2Rgimu9N0+lrxBQ09ZJVF8AlcZGBuzkkAbu5NC6Ybqq8TUctQ+njigMpkYwOOcgAYPf7lP9ccn161Hqea401RSMgdGxkbZHO2gGjsHXlbXk40XWaVnr5rjNBI+oaxjOZJOGgknOQOxM7DG5xrU1ths2o622087p46aTY5x7QCTgZ3Dt3eCkWhNCHVFHU1lVVyUlNE8RxuYwOL3cXcegbvNR2tE991XUCmbzk9dWO5sdZc44XV9Z1cGjNFWux0LsSSvY1zhuJY1wdI4953eKlt9Akc713pdulbvBSxVL6iKaHnGvewNOckEbu73rdaY0Harxp+muFbf20k020TD9n6oBIHE56MrfcuFKJKG03Bo3NkfET2OAcPgVySlgNVWQU7WgumkbGN3WQPmiy0O51qXkltcMQlm1DLHGcYe+ONoOeG8lRPWmkrdp+mo3W67uuM9TKWc20MOBj9knfkgKYctczaew2m3M9l0xdjsY3ZH/Uua6Pq6O36utdXcMClhqA6R2M7PUfA4PgoWeoeCZ2nknqJKJtTfbnHb9oZ5prQ5zexxJAB7BlYuqeTKqs9rkuVurm19NE3bkaWbLw3pcMEggKa690hU6xZR1lrucJjijIbE8l0T8nO0HNzv6FAa6o1nom0G0VIbFb59trXbDZWO2h6wDuju3Im33GEQfK6lYeSllfZKSruFympaioZzhhbE07IO8DeeOMHxUV5PNP8A8oNUwRSszR02JqjqLQdzfE4HdldTl1EKjlcpLPE77GmpZWPA4GVzQ4+QAHmpk32CRxC7UTrbeKyhe4k00z4skYzg4ypvo/k8pr/ppt2rLnLRtc94wI2loa04yST3rVcqdJ6Jr+vOMNqAyceLRn3groFRR1VNyHQ0VFTSz1M9LGObhYXuPOO2nHA7CUb2QS3NV/4TUFTC827UfPSN/wB2xzR37LsqBt01Vxazh09W/ZTvqGxOez1hsn7zesY3qaclGmL1RakdcqyknoqVkLmESt2DKTwGzxwOKzKaeC+cu4mpi2SGhiI227w5zGEE/wB52PBRloYR5n5KLPTvDKjUj4nuGQ2RkbSR3Fy0mreTSosdqkudBWitpohtStczZe1v4hgkELJ5ULTebxrd3oVqrKiGKCOJkjIHFhOMnDuHEqUVgk0ryNuo7tIDVupnQNYXZ9d5OGDr2QfcmX5Jwjhy6FpDk8pr9plt3rbpJRtc94wI2loa04yST3rnnDuXe6Gx1lVyO01ot/Ntqqmjb/SO2WjbdtOycHoJUyeCEiOt5KLbVRvFu1IJpGj+zY8Dv2XZXNr3aaqx3iottaGieB2CWnIcCMgjsIXVtF6KqtG1dRfLzMHmOFzGwUTHykg8ScDfw4YWm0y+LW/KtPdaiDZpaZgmZE/fubhsYd47z3KEw0YuneSy5XOkZV3SpbboXjabGWbUmOsjcG+O9Z125I546N01mubayRozzUrAzb7A4EjPetfyr6mq63UM9ngmeyhoyGPY12Ockxlxd14zgDvVzkXq6lmqKijZI70WSmc97M+qHAjBx0HeQm+MjboRnSlhiveoHW64Vf6PZHG90j34BaW4GzhxG/JU+g5JrTU7Xo2opJtnjzccbsd+CoVylRRRcoF2bEAGmRrnDH3i0E+9T7kbibRaSutyeAA6YnP7MbM/ElHnGQsGBLyY2GJry/VOCwHIxFkY/wCZcpJGTs5LejPUvUrzPM+Z+C6RxeTjpJyvCskyGVymVRFJBXKZ7VREBXKKiICqKiIAiIgCIiAIiIBlMoiAZTKIgGUyiIBlMoiAZTKIgGUyiIBlMoiA6NYOT2iv+hm3ShrJnXNzXgQlzRGJGu9k7sjdjp6VnaEseubff6Zs5qaS2xv+3bUTBzHN6QG5O/uXP7HqG7WCV77VWyU+37bBhzHd7TuW6q+UjVVVAYjcWwgjBdBC1jvPCq0y2US/XBpbtyr6et0Oy+WBzG1BHR6+3snuA96u8pd49C1/pgh2BSuEz/8AmeAfcCuWWq71lpu8dzpJGmrjLnB8rdveQQSc8TvXq+3uvv8AcfTrlI18+wGAsYGAAcNw700jJ9BX11HYZ7hqmpw58VE2nY3rw5xAH7xLR4KNclc8p03e79Wv2pqmqkle89OwzJ8MkrmF+1je9QUEVHcqlj4I3B4ayIMyQMAnHFKHWF5oNPSWWlmhZRSNe1zeZBcQ/O163HpUaXgZRMOR6xmvu1TqGrb9nA4thLumV29zvAHzK2l71zoa4V7hc7PNXvgJiZK6FrgQCfZ9Yblz+i1tfKCw/oejmhho+bczDYG7eHZydrjnfxUcU4z1GfB3fWz6W/cksldQRubTtjjqIWuGC1rXYx4DIWv5I2C3aGulzeMbUr357I2fXK5zS6zvVLpx1jimhNA6N0ZY6FrnbLs5G1x6V5o9X3ii05JY6eWJtDIx7HN5kFxDva9bj0qMPGBlHR+TDW1xvl3qaC8zslkdFztORG1nA+sN3HcQfArn/KHQ1Fv1vcIqmWSbnH87E+RxcSx28DJ6t48FpbTcqqz3OC4UEgjqISSxxGRvGDkdIwVlah1FcNR1MVRdHRPliZsNdHEGbs5wccVOMMjOxIeSGl9I15DKRkU0EkvccbI/6lZ5V6v0nX9a0HIp2RwjwaCfeVpNPaiuOnKqWotb4mSys2HGSIP3ZzuysK411Rc7jUV1W4OqKh5fIQMAk9nQmN8jOxjZWdZJ/Rr9b5845upjd5OCwVVpLXBzTgg5CsQfTV2ipqK5SaiqyOboKGRg7MuDj5gAeK5tySXWa4a7vFTUnM1ZAZnd4eDjwBwopeteagvdskt9fUxGnkILxHC1hODkDI6MrVWG+V+n7ia62PYycxmMl7A8bJxnce4KijsWzudY15Us0pyfttFM8CpuEkgcW8cOcXyH3hvitbyG0uZbvWuG4COEHvJcfgFzzUOoblqOrjqbrM2R8TNhgYwMaBnPAdqyrBq+8aeopqS1ywxxTP237cIcScY4nsTDwM7i96ku1Rfa+aG6VscT6iQsYypeA1u0cAAHhhdQ0PWVVNyVV91rameeQiola+aQvIDW7IwSesLiGd637dX3lumTYGywtt5YYywQjawTk+tx4qWiEyZcjNg52qnv9U3EdODFTl3DbI9d3gN3iVsLzrnQtyri+5WaeukizG2V0DXAtBPD1uHSoDTa2vlLp/8AQtNNDFRc06LDIGh2HcfW45OTvUcTTl7k58HdeUB1PfOSn9IUTHCBoiqYmuGC1udnHkVyvQNJ6brq0QkZAqBI7uaC75JFrK9RaaNhbNCbeYnRbDoQXbJyfa49K1tkvFZYrmy4W9zG1DGlrXPYHgZGDuKJNINk55bKvndS0NLn+gpdo973E/ABafk70xbdU19ZS3CqngfDG2SNsJaC4Zw7iDw3eaj97vFbfbm+vuL2vqHta0lrA0YAwNwWLR1dTQVcdVRTyQTxnLJI3YITGxGdycP0XrOy3uWKxMqxAJDzNRDUBrXNzuLt4APXkKZ8pdUaPk0io7vNHNcp+abloxtSNIL3AdQwd/b2rn7eUzVbYeb9Picce26mYXeeFHa28XC4XNlfcal1XUMcCDP6w3HIGOGOxRh9yco7Lo+mpdC8n77tdWuZNUbM8waMv37mMAPTg+ZK19q1hoaXUVPNSWSaG4TzgNqXQNBD3nGSdrpzv71zvUGsb3qKkjpbnURuhjfthscQZk4xvxx4laKGV8MzJYzh8bg5p6iDkJp8jJ0/lrt7nXy0VDG76mN1PntDhj/qUp5QdSVej7LbI7W2HnXu5rErNoBjGDoz14XJ7xrW93qSjfcJKeR1HMJotmBrcOHX1jsWNqPVF11K6B11ljkNOHCPm4gzGcZ4ceATD2yMo2l25RtS3SlfTvq2U8Txh4po9guHVtbz5KQ8h9Jzl5udXjdFAyIHqLnZ+DVzBb3TurbvpuKeO1SQxidwc/bhDySBgcVLW2xCfklt75Ur9T3mupqIUYp4p3xxF0O0dkEgb87+ChF8v90v9U2e61b53N3MbuDWDsaNwWte90kjnvOXOJcT1kqilJINnqKN00rIm+1I4NHeThd25S7fdZdLW+3WOlqJnMlaH+j5y1rGYGcdp9y4ZSzvpauGpi2eche17doZGQcjI6VMf/FLVX+00v8AlWqGn2CZOOSuy6itclbPe3TwU0jA2KCeXaO0Dkvxk7O7d49i0+iLxb4uVm9sp3MZT3Bz2U7hua5wdnd3+thQ+7681Jd6V1NVXEsgeMPZAwRhw6jjfhRpri1wc0kEHIIOCFGnyTk6Rrbk/v1RqqsrLZSel01XKZWubI0FhPEOBI6elSbSNip+T7T9beL/ADRiqlaA5rHZ2QN4jafvOJ+XUue0nKNqqlphC25CVrRgOmha9w8SM+a0d4vl0vk4mutbLUub7IccNb3NG4JhvYZRau1wlut3q7hUf0tTK6Rw6snh4DA8F1y2f6I5B5pvZfPSyPz2yP2R7iFxdb+t1fea3Tsdknlh9AjaxrWMhDThvDepaITNAmURWIGUyiIBlMoiAZTKIgGUyiIBlMoiAZTKIgGUREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAFVUVUB6bHI4ZbG9w6w0lDFI0ZdG8DrLSu1afqG2Dk1pquRhcIaYzuYDguLiTjPiFg2flGo7pc4KGegmg594Y15kD25PDIwuT9vqycnCnlRb3ybf2eCxqlhs5Ai6Fyp2SjoZKS40cTIXVDnRysYMAkDIdjr45UT01aH3y/U1C3Ije7alcPusG9x+XityldQq0Od0RhlScZ6DWCKQjIjeR1hpXlfRkFXTx1xtsPqvggZJsDg1pJa0e5cD1DS+g6iuNNjAjqHgd2cj3FYLO++0ycXHGNy9ahy0nnJgNa525rXO7hlUcC04cCD1EYXTOR+mOLpVdfNxA+ZPyUM1jU+l6vuk2cj0hzQexvq/JZqdzruJUUvT3Kyp6aannqadrXOOGtLj1AZRzXNOHNcD1EYU75JKfbv1ZU7/sabZB7XOHyCpqP/SnK3DTZ2msnhi8G4cfmqO7xXlSx6VnJKpfApZ6sgzo3tGXMc0dZaQvK6lywVRFDbaXaP2kr5SM9QwP+orndjpvTL9QU2M87UMae7aGVe3uedQ5zWOv7FalPRPQjDdG9oy5jmjrLSEEby3aDHkdYacLqvK9VFtnoKba/pagvI7Gt/wD2WdETaOSPOS1wt5OP2n//ANLVXEG6UKmn1PBl+z/E456I40qJw3IuqapUAk4AyT0BejFIBkxvA7WFSDQFN6Tra3DG6N5lP/K0n44XbZtirjqaMuyXR7DwT0OBAXLvOIfZqihpztk2aNvzY6snzgqtY93sMc791pK9Ohe2oMGyTI1+xsjiTnGPNd30rbI9P2SjtxOKmUGSUj7z8Zd4DcFmvLxW0E8ZbK0aLqto4M5jme01ze8EKinHKzUmbU1PBnIgph09LiT9Fgcntk/S+o2STM2qWjxLJngT91vid/grxuV9n581jbJV0vvNCIwYpAMmN4HWWleF9EvnhusFzoWOLub2qeXf95zM4/8AcvnhzHMeWO9pp2T3hY7O8dzqzHDX9y1ajysYecnlZYtteYudFDVGPGdvmHY88LpegbFQW3Tv8oLhG2SZ8bpmuc3a5qMZ4DrOM57lbg5UopLixkltfHSueBznPZe0dZGMeGVine1JTlGhDUo9XkuqEUk5yxk5cvQikIyI3kdYaV0LlOgs88EFxt9TSvqzJzcogkaS9pG5xA6Rjj2q5buUunobbTUbLVMRBE2METgZwMdSyK6qzpKpTp5fddMFeVGM3GUjnXMy/wBlJ/cKoYpACTG8AdJaV37UN9FisRuU0L5DtMbzQfg5d0Z7N659qHlEZd7FVW+O3ywOqGhpe6YOAGQTux2LFb31avhxp7ZxnJepQhT6y3IE2ORwy2N5HWGkqvMy/wBlJ/cK7Tp+obYOTWmq5GFwhpjO5gONouOcZ8QtJ/4qw/qmb/MD6JG+rVJSVKnlJ46kOhCKWqWMnL3Mc322ub3jC9CGU8In/wBwqSaov51deaBsdO+BrQIQxz9rJc7efgupap1DHpe2wTOgdPtyCJrGv2dwHH3DzV6t5Up6I6Pil2yRCjGWXq2RwdzHsGXtc0dbgQvK7ZpvV1BqqeahlonRyNj2yybEjXt4H4rm2u7TT2bVE1PRt2KeRjZWM/BnOR3ZBVre8lUqujUhpkRUoqMdcXlEcREXQNcIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIqogKIqogKIqogKIqogKIqogKIqogKIqogKIqogKIqogKKrWl7gxvtOOB3lFs9M0vpmprbTkZD6lmR2A5PuCpOWmLl4JistI7Re7JLcdKfoemmbATHHHtuaXABuN2B3KO6f5PorNc47jcbgyb0Y7bWtZsNBHS4k9C8cq9ynpae3QUtRLC+SR8jjG8tJAAHR2lbHQ9a3UOinUla4yvjDqaYuOSWkbifA+5eWjz6drzFLEZPfydR8uVXS1uiFco+ooL1coaahk5ylpAftBwe88SOwYxnvUq5NLQy12CW71eGSVTdoOd9yFu/37z5KA2jTk9bq4WWUEc1K4VDupjTvPiMY7wupap1TSaWjpIBSmd8jTswseGbDG7geB7vBbt2tNOFpQ3zv+n/sw0t5OrMjWh70+68oN0qZMhtXA7m2noa1w2R5LQcplL6PrOaQDDaiJkvjjB97VMLNyiwXO8UlB+jHwekSCMSGYENJ4btlavlepsTWysA4tfE49xDh8SlBzhexUo6crGM56f/BNKVB4ecM3fJdAKbR5qH4bz075CTwwMDPuKwptNaHmmfLJdAXyOLnH09u8k5Kz2/6J5JM+y8W/P/M//wDpcax0AJbUZ3FWrUjNx37CpNU4xi1nY7xpWzWW2RTvscxmjncBI/nhKMt6MjhxUB0if0pyp1FYfWa2SebPm0fEKVaKAtfJsKp24mOaoJ88e4BRDkrqoodUyRzuAkqadzIyel2Q7Hjg+SxU4yUbiWctbZLyazTXTuXOVmp5zUlNTg7oKYZ73En4ALW8nNN6RrWiJG6EPlPg0495CkuvdH3a6X83C2xtqGSxta5nOBrmEDHTxC2ehdJyadE9xuskbah8ezsh2WxM4kl3Xu9yzq6pU7BQjLfGMd8sx8qcq+WtjQcq8pqdQW6hZvLYeHa92PkFIuUqQUWh20jDjnJIoQOxu/8A+IUPfWM1LypU00XrU7qljY89LGb8+OCfFTLlFst0vtNQwWyFsjY5Hvk2pA3fgAcfFYZJUp29Obxjdl1mSqSjvnY42qKS1ehr/R0c1VUUsTYYWF7zz7TgAZKja79OrCqsweTQlGUfUidcktNzmoaupI3QU2Ae1zgPgCpxZ7gJ9c6gpdrPMsg2R3Ag+9y0PJDTbNuuFSR/STNjB7GjP/yWq0hc+c5Ua2Qu9WtdMweBy3/pXAuoc+tWf5Uv7M36T0Qh7szLBp5s/Kbdp5GZp6CoMjQRuL3b2jwyT4BSez3AXbWF1lidtU1vibSxkcC8kuefNoHgvGqq+HTVjuFZTnFZXy/Z9e2Whue4AZWu5KYOZ0xUVT+M1S5xJ6Q0AfVa9SUq1F15e0V/cyRShNQXzZANd1PpWtLk8HIZIIx/ygD5FdK09SRaP0M+qq24n5v0icdJeR6rPgPNQfRVrOodZTV1Q3apoJXVMmeDnFxLW+e/wU21RrmmsF0FD6G6rlDA+QtlDQwngOB343+K27tynotaazhJsxUklqqyeM9DW8lNdLVfpg1Di6Z87Z3E9JdnPvCgGqqX0LVVzpwMBtQ4tHYTtD4rqGl9cQ6gu3oDaB9M4xueHmUOzjG7GB1qKa+o6aLlDpZK0fzSqELpt+PVB2Xb+4K1tOcLyeuOnK6fIipFSorDzhm10TrO2MskNpu7xA6FpjbI9uY5GdAPUd+N+5Z1VoPTl3hdPaZzBtcHU0okjH/KeHmFg6r5PoTRRSaaphzzHHnI3TE7bSN2CTj/ALqzoHSV6tt9bX1zTRwMa4GPbBdLkYAIHR07+pYZSo6ZXFCo4vx/6LpTyqc45XkhOobHU6fujqKr2XbtuORvB7esfRWbHTGsvtBTAZ52oY0920MqT8qdwhrNRxU8Dg40cPNyOH4ickeG5YPJ1Teka2oiRkQh8p8GnHvIXWjWm7Tmz64NRwXO0rpkmHK7U7FnoaYHHO1Bfjsa3/8AZcpa0vcGN3ucdkd5U95W6nbvlDTA7oacuPe530CimmaX0zU1tpyMh9SzI7Acn3BYrBcqzUn7stX+Ktg7VdaS2DTbLddqhtPRljIS4yiPOyBgZP7qin8mNBZ/81b/AJ9v0W15RLNc77Q0dPbIWyBkrpJNqQN6MDj3lQE8n2pACTRxY/47FzLOMHS1OtpbfTKNqs3qxoyWtL0sFRyg0kNKCaZlW58eTk7DMkb+ngF0rWml6nUzKNkNXHTspy5zg+Mu2icdXcoPyV0vOarlmIyKemcc9pIb9V75RLzWwayfHR1c0TaaOMBrJCBtY2t4HeFtV41Kt7GNKWHGPUxU3GNFuS6slmndN0Gi4Ki43C4MdI5mwZXDYa1vHDRxJOFzDVN3/Tmoamva0ticQ2Jp4hgGB49Piuq6ihZqnk/NRA3MjoW1UQ6ntGSP+oLiivw1cyU6tR5n0fsVuXpShHoURVRdk0yiKqICiKqICiKqICiKqICiKqICiKqICiKqICiKqICiKqIAiIhAREQBERAEREAREQBERAEREAREQBERAFlW2vqLXXxVtG8MqIiSxzmhwGRjge9YqKGlJYZKbTyjZXq+XC+TRS3KZsr4mlrNlgZgE56F6suoLnYjMbZUCLngA8OjDwccOPetWipyqejRjbwTrlnVnc30GrbzT3OpuMM8Laqqa1ssno7PWA4bsbvmtddrpWXiuNXcJudmLQ3IaGgAcAANwWEiiNGnGWpRWSXOTWGy7S1EtLVRVMDtmWF4ex2M4IOQtpetTXa+UzILnOyWNj9tobE1hBxjiB2rTIrSpwlJSa3RCk0sI3lfqu83C1m3VVSx1IQ1uw2FrdzeG8DPQFo0RIU4U1iKwHJy6s3h1Xef0L+ifSWCi5rmdgQtB2erOMrSse6N7XscWvaQQ5pwQesLyiRpwhnSsZDk31ZLaTlC1DTQiN08NRgYDposu8wRla286qvN6iMVbVnmD/UxNDGHvA4+K0iLFG1oRlqUFks6s2sNmXa7jU2qvjraJ7WVEedlzmBwGRg7it//AOIOpf8AbYv8sz6KKorToUqjzOKZEak4rCZIq7Wt/r6GakqqtjoJm7DwIGNJHeAo6iK1OlCmsQWCJSlLqzd2nVV4s1CaS31DIoS4vIMLXHJ47yMrW0NbUUFwiraWTYqInbbHEA4Pce9YyIqUFnC69fca5PG/Q2l6v1yvj4nXOoEvMghgawMAzx3BZFBqy82+1/o6kqWR0wDhs8y0n1s53kZ6Vo0Ucmm4qGlYROuWc53NzZtTXWx0r6e2TRxRvdtuzC1xJxjiQtbW1c9dWzVdVIZJ5nFz3HdkqwilU4Rk5Jbshyk1hsy7Xcqq017K2gkEdRGCGuLQ4bxg7isi9X24XyWKS5yslfE0tYWxtZgE56FrEUunBy1438jU8YzsSO061vtqp208FU2WBgw1k7NvZHUDxx2ZV6v19qGthdF6THTNcME08ewT47yPBRZFidrQctTgs/ItzamMZKkkkkkkniSs+z3etstY6qt0jY5nMLC5zA/cSDwPcteizSipLTJbFE2nlGbdrpWXiuNZcJRJOWhpcGhowOG4Lxba+otdfFW0bwyoiJLHOaHAZGOBWKiKEVHRjYannPclX/iDqX/bYv8ALM+i8v19qR7HMdWx4cCDinYOPgouiwfZKH5F9DJzqnk2dkvtxsT5X2yZkTpmhry6Nr8gcOKxbhXVFyr5qyseHzzO2nuDQMnhwHBYyLMqcFLWlv5Kam1jOxvrVq692mgbR0NUxlOwkta6Fr8ZOTvIWie4ve5xxlxJOBgKiJGnCDbisNhyk1hsIiK5UIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiID//Z",
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAABAAEFAQEAAAAAAAAAAAAAAAECAwQFBgcI/8QAURAAAQMCBAMDCQQGBwYEBQUAAQACAwQRBQYSIRMxQVFhcQcUIjKBkaHB0SNSseEVM0JVkvAWJFNUYoKUFyVDcpOiNLLC8Qg2hOLyNURkdNL/xAAaAQEBAAMBAQAAAAAAAAAAAAAAAQIDBQQG/8QAMxEBAAICAAQFAgYCAQQDAAAAAAECAxEEEiExBRMiQVEyYRQjQlKRsXGBoRUzweFi8PH/2gAMAwEAAhEDEQA/APHURFuQREQEREBERAREQFtMvYS7G8Ygw+OWOJ87tIfK6zRt1WrVbHuYbtNkGXjFAcMxOejdIyR0MhYXRuu0kG1wexYKqe9zzdxuVSgIiICIsmlpJKpsxj02hjMjtTw30Ra9rnc78hugxkUkWNlCAiIgKoNcRcAqldzlapytHlrEWY1A99e5v9Xc2/ZtbsN+ZPRBw6hXJrcV2nldW0HVZEzNHljFjVy0rahpYW6b2Iv1B6H5ErT49iDcUxaorGxMiEzy8RsFmtueQWtVTLahfkgpRZFcac1Uho2SMgJ+zbK4OcB3kbErHQEREBERAREQEREBERAREQEREBERAREQERVN57oIULJrZaeWoc+lgMERAtGXl9thfc99z7VjICIiAsmkhhl4nHnEOmNzm3YXa3Dk3blft5LGU3QDsVCIgIiICIiAiIgIiICK9T00tQ7TCxz3djRcq29hY6zuaClERAREQEREBERAUgE8lCv0dXNRVUdTTPMc0btTHC2x9qCyRY7qFU52oklUoCIiAiIgIiIJHNdrhOTqeuyVW427EYo5KckCE8zboT0J6dq4lXm1MrY9AeQ3sQW3jS8gdCqVJ3N1CAiIgKQSEWYMMqzRGr4Enm+rTxNJ037L8r9yDDUKTsVCAiIgKoBxGypWRBWTwU88MTy2OdobI2w9IA3HxCCwoUlQgLNwmOnlxGFlXIY4HPAe8C5a2+5t12WEpBINwg67P2HYDh9fEzL1X5zCYwXnVqDXePXbfuXIKpz3O9YkqlAREQEREBERAREQEREBERAREQEREGTFTNkpJpjNE0xlv2bnWc+5/ZHW3VY6XPaoQEREBEVWk2vY2QUoiICIiAiIgK42J7m3DTZW13GVsx4PhmWsSoq/DGVNTUNtHIbbbWseoAO+yDiCLGxUK5M4OlcRyJVtAREQEREG5y1mCsy5iIrqAsEwaW+m3ULHnstZVTuqKh8r/WeS4+JVlEBERAREQEREGTHSPko5akOZoic1rgXgOOq9rN5nl05Ise5tZEEIpVTGOe4NaLkoKEWRVUk9JJoqInxv6te0gj2FWEEIpRBCKbFLIIRSiCEUoghFKIIRSiADYgrr2Z3qm5LOXRDFwCf1mn0rXvbs59efRcgiDoIMqYpVYDNjMVO40UZOp9x7TbmQOp6Ln3DS4g9FvKfNGKU+BS4RFUvbRSm7oxyPzA7R1WkJLiSeqClFKIIRSiCEUoghFNl1VHkrEKvKk2PR8PzaK9wXekQOZA7Ag5RFU5pa4jsUIIRSiCEUoghFKIIRSiCEUoghFKIIRSiCEUoghFKIIRSiAOa6N2I4McotohhxGKCbUavXsWfdt/PaucRAPNQpRBCKUQQilEEIpRBCKUQQilEFUbdcgb2rrMeyTVYNluixeaaF0dUBZjXbtuLjx27OS5JpLSCOYWXPiVXUU0dPLPI+KIEMYXEht+dh0QYahSiABdCLK7S1ElJUxzwnTJE4PYbA2INxsdiqZZHSyOe7dziSfEoLaKUQQilEEIpRAV2mndTzslYbOYQ4HsIVpFVbfMWP1uYcQNbiL2vnLQ27WhosOWwWoRFAREVGxwI0AxanOKiQ0escYR+tp62VWYDhxxeoOECQUWs8ESetp71rFmUWG1deJPNIJJuG0vfoYXaWjmTboojDRVOaWuIPMKlVRERBIBcbAXKlzHN9YWWyy9U0dLjNNNiEHHpWSAyRXtqHULaZ6xLCMTxt0+CUvm1MWgadIbqPU6RsPDuURy6IiqiIiAiyfM5PMRV+jwjJw/XF9Vr8udrdeSpNJMIBMY3cMmwdba/igsIiICIiAiIgLYxY1XxYa+gjqZW0shDnRBx0uI6kLXIgkm5uVCIgIiICIiAiIgIiICIiAiIgIiICIiAiIgIiICIiAikC5UuY5ltQIvvugpREQETmdlJBCCEREBERAREQEWTLSSRUkNQ7Tw5i4Ms8E+ibG4vcc+vNYyAiK6YJAzVpOlBaREQX46WaVhcxhLW7kgclZIINiLFdllTOTMAwXEKE0MNQatltT+m1t+0dbdq4+ZwfK5w6qIoREVUREQEREBFUGEi9tlSgIOaIgyZ6R8NPBM5zC2dpc0NeCQASNwNxuOqzcEzBiGB8c4dO6EzxmOQgA3afH8VqiSQoQVPdrcSqURAREQEREG6wHLdfjsVW+hjDxSRGWW7g2ze6/M7Fad7dDyFep62opmvbDK9ge3S7S4jUOw9oVhzi5xJ5oiEREVIcQt7NmWulyxFgbizzOKUytGgatRv19pWhWS2eEULoTTtMpeHCbUbgWILbcrG9789kGMiIgIiICIiAiIgIiICIiAiIgIiICIigIiKgiIgIiICIsmSjmjo4qpzQIpXOaw6huW2vtzHMIMZERAREQEREEg2N1eqaqeqcx1RK+RzGNjaXm9mtFgPABWEQEREEg2Kv1lXNWSCSdwc4MawHSBs0WHLuCx0QEREBERAREQTqNrKERBLTZwK7apzbQzZChwNuGxNnjfqNRt23v26jyPcuIRRNJO5UK4yJ7xdrbhUEEGx5qqhERAWU2OnNC55mcKgPAbHo2LbG51X53ttbqsVEBERQERFRkR1k8dJLSskcIJXNc9gOzi29ifC5WOiICKSCOYUICIiAi6Kiyhilbl+fGIINVJBfU64vtzIHUDquec0tcQeiCEREBERAREQEREBERAREQEREBFIFzshFkEIiICIiAiKbFBCKQ1VBiaFCmyuCMqoRFXQs2SyyOEnCKvKMeyWWQYlSYipyiwq44nyeo26qMa6fIuP02XMX87q6NtU3QWgG12k9Rfa/TwJU0OVexzHWcLFUrZY7Vx4hi1RVQwMgZLIXiJnqsueQWusghSXGyhEBERAREQEREBERAREQEREBERBUwgOueSvVskEtVI+lhMELjdkZeX6R2XPNY6ICIiApAuVCkGxQS9jmesCPFUq/VVU9XIH1Er5XhrWBzzc6QLAeAAsrCDtck5nw3AqOvjr8MjrHVEWlhdbbuN/2T1tvsuQqXtknc5osCVZRQERFQREQZEdHPJSS1TI3Ogic1r3gbNLr2B8bFFZD3Btr7IgpRSrop5TTmcRvMTXBpfpOkOIuBflewKCys3CfNhiMPngcafWOJo9bTfe3fZYackHX5/dlx1fD/RlrhBwxr521d19+XPvXHqoknmVCCFKIg3NLmXE6XBpsLhqpGUcxu+MHY/z8Vp3EucSeZUIghFKIIRSiCEUogWSyv0U8dPVRyywMnY11zFISGvHYbEFWnnU4kbIKEUoghFKIIRSiCphs66u1tS+sqpKiRrGvkdqIYwMbfuA2CUczIKqOWWFk7GOBdE++l47DbeytSODnkgWB6DogoRSiCFNkVbWq6FICzJJIn0kMTKdrJGF2uUOJMlztcchbuVpkd1kRw3WUVXTHbHdZEdK94uGrJjg7l0eA4t+iqOthFJBN51Fwy6VtyzvH89As+RdOXFOQdwrgp+5biDD6mreTTU8ktzza24962kGVcRkF3siiG3rv39wutsYpn2ZRVywpyeik0xHMLuaTKL2TAz1UegdGsO62mO5coK6rEmHgUUWgDhhurfqeay8m29aXll5iafuVDqfuXcyZPkFuFWMPbrYR+F1hz5UxBl+GIpRf9l9j47qzhn4TllxzoO5WXQ9y6Krwuqpd6imkjHa5u3v5LBfAtU49JppnRq05q3TKZjpWtkdoYSA51r2HU26rGrKaNk72wv4kYcQ1+nTqF9jbotc1Y6ashRZZD47K0WrXMC2imyKIhFKyKKOCWqjZVTGCFzrPkDC/SO2w5oMdQq3gB1hyVKCEUoghFKIIRVaTZQghFKIIRSiCFXFG6WQMbuTyVKrikdFIHtNiDcIMvFcIrcJqBBiFPJTylodokbY2PIrAWxxjGa7GakVGI1D6iYNDdbzc2HILXoIRSiCEUoghFKIIRSiCEUogK4J5BCYg93DJ1FtzYntt2q2iKIiICIiAiIgIiICIiAiIgIiICIiAiIgIiICIiAiIgKQFAVxrbqg1t1fjiuqoo7lZsMPctlarEKIoe5ZccNuazsNw2orphFTR6j1J2DfE9F3GG4LRYVFxpS18rRd0smwb4X5eK9NMUyziu3NYZlmrqg18w82iO93j0j4D6rpaXAsMw+LiSsbIW7mSc7D2cgtfieamsJjw9oef7V429g+q5esxCoqn66mZ8h6ajsPAdFt3SnZluIdtU5jw2maWRPMxbybE30ffyWrnzfJq+wpI2i/7biTb2WXIOn71GqR0TpA1xY0gOcBsCeVysJzSnNLopM0Yk5thJGzvbGL/ABVv+kmKf3r/ALG/RcyajvUecd6w82fljzS6uPNGJNBBljf3ujHyWZBm6YH7eljeNvUcWnv7VxIqO9VtqO9WMs/K80vSKbM2HTgNlL4CeYe2494V2fB8KxKLiRsjGrlLAQPw2XnDZ+9ZdLXTU0munmfG7tYbLZGXfdebfducSytVU4L6Y+cxjo0WcPZ19i5uWDc7bhdlhmaiS2PEWgj+1YN/aPotrXYXQYzTiZhaHuHozx238e32qzjrfrVeWJ7PLJYe5YkkVl0+KYVUYfNoqGbH1XjdrvA/JaiaHnsvLammuYadzbKghZssVliubZaJhitopIULEEREBERAREQZD6yV9FHSucODG9z2t0jYmwO/PoFjoiAiIgIiICIpsQghERAREQEREBERAREQEREBERAREQEREBVRtDngE2B6noqUQX6yFkFVJFFMydjHENlZfS8dovvZWE5ogIiICIiAiIgIiICLd5Wy9U5kxRtFSFjXkFxc82DQOZKxcdwqfBcVnoKoATQu0uANwg1yIiAiIgIiqaFRLRdZMUd1REy5WfBEtlYVXBFyW9wTCJcSqNDPQib+skt6vd4q1g+Gy4hVtgi26vcf2R2r0egpqem83oKbQx0h0xMc62o2uST816qUiI5p7M4j3lhSy0GAUAaG6Gk+ixu7nnt/NcZi2M1GIyXldpjHqxNPoj6lZGaI6qHEHurZY5JCXNHDeHBoaSLWHIbdVzU03NW+XcdOxNtrkkyxZJ+9WZJbqw5915puw2vOmUislbC+FsjhG8guYHGziOVx1tcrGsSp0ErXNkDIVHEKq4Z7FSYypsTxCqhKVZIIVPJNjMbMsiOdawOV5jllFlbeOa622F4pUYfNrp3+ifWjPqu8VzkTys6F63VvpYl6VR1dDjtE6N8Yda3EifzB7R9VyGPYJJhs1xd9O8+g/s7j3/isahqZaWoZNC8se07H5eC9Hp6vC8ZwNsZaTUkWnhdyA7R9V6JtF4iJ7s98zyCeJYEsdl1mO4U/Dqsxn0on3Mbu0fVaCeLmvPemmEww8Pggmr4o6qThQueA99r6Rfc262CzM0UeG0OMSwYRWGspG20TFttW2/xWPDRvqHvEbmNLGOedbw3ZoubX5nu6rBkB1G5uvPMMVtERYgiIgIiICIiAiIgIiIA5rInq5J6eCF+nRA0tZZgBsTc3I3O56rHRAREQERS1pc6zRcoIWUxtL5lIXukFTqGhoaNJbvck3vflb2q1LBJEAXtIurSAiIgIiICIiAilEEIpRBCkAkckXQZTwqpxytfhdGynM1QzZ0+2gN9K7T0O1tuiDnkWTXU7qWrkgfbVG4tNjcXBsd1joIRSiCEUogiyktIQGxusiqq5Krh8XT9nG2Nulgb6I5cuZ7+aoxkUooIRSiDLw7EarDaltRRTPhmYbtex1iParVXUzVc7pp3ufI43c5xuSVZWVQYfVYjUNgo4XzSu9VjGlxPsCIxEV6ogkp5THK0tc02IItZWkVCKUQAFdY087K23mtlHLGaJsIgYJA8uMu+oggDTztYWvyvusogUwR8ltKWBz3tYxpc5xAAHUrGp2cl2WT8OEkzq2VvoxHTH3u6n2D8V6sdNyziNt5htHBgeEudK4Bwbrmf2nsH4LjMUxWasrXVDiW9GNv6jexb7M9dFO6Sj45YIBqIDb8R9x6N+lgSfFcVUSc91tyXj6YZWn2U1VS55JcbrXSyXKmaRYxNyvHazXMpJJVbGXUMbcrNghuRstcyiiOAnosplKT0WfSUheQGtJJ2AA5rvIfJvjHDa5xpWki9jKbj/ALVhMjzfzQ9isyUxHReqx+TnEw9pkdSllxqAlN7df2Vi4l5OsUjZPPEabhMDnBplJdpG9vV3Nk5oR5VJDbosZ7N1vKmCwvZa2aOxWSsINV6NpKkM3WTDHchBMUZWbFGQs/BMInxXEYKGlDeNMbN1mw2F9z7F2TfJnjYG8lF/1Xf/AOU5tDiYwQs+gq5aKqZPCfSbzHaOoK6ap8nuMUtLLPLJR8OJhe60p5AX+6uTHJb8eT4ZRLuqmGnx3BwWmweNTD1Y4dv4Fec11LJBNJDK3TIw6XDsK6bLWI+a1nm8jvsZzYf4XdD8lfzlhwLW18bd9mS/I/L3L121eu2yesbeezMIWBIN1uKhnNa2Zq8d4apYhG6hVOChakQilFBCKUQQilEEIpRBLGOkeGsBLibAAXJKmSN8T3MkaWuabEEWIPYkcjopGvjcWuabgg2IPapllfNK6SVznvcSXOcbkk8ySqLaKUUEIpRBCyKGYU9VHK5ocGuB0uGx7irCIOvz1muDMz6V0NBHS8CLQdO5d+Q6DouPVTQXEAblVvhkjF3NICItIpRFQilEEIpRARZMlHLHRxVTm2ilc5rDqG5ba+3McwsZAREQFchnkhdqjcWntBsraIKnvL3Xcd1SiICIiAiIgIiWQEU2TSqiEU2UWUBb7KWZKjLOJ+eUzGPcWljmvGzgenaOQ5LQoithjeJy4vik9dUW4s7y92kWFz3LXoiAiIOaC4wLNgasWIbrYUzVtrCwzqaMuLQ0XJNgO0r0gBmC4BzuYI+dubz+ZXIZWpPOMZh1C7YryO9nL42W6zpVFsNPStPrEyO37Nh817sfprNm2vSNuQqZXPc573Xc4kk9pWrqH81l1D+a1k7t15by1ysyOuVS0XKg7lXYm3K88yxX4I7lbijguRssOkiuRsuiw6mLnNDW3JNgB1WMjr/J5gYq8WFXKy8NJZ2/V/7I+fuXq61eXMLbhODQ01hxCNUp7XHn9PYtotUztEql7Q9ha4XBFiFZpKgVLHvb6rXlo77K+eSg8AxbD4qeSrikeWzQyljWBmxAJB36dPeuVqYrOK9Hz5ScHMlZYbSESD2j63XCVTLOK3RKtUGeks+liuRslS6Oao1QwNgbYDQ1xIuAATc77nf2rrcGypU1eX5cWY6MRRX9Eu3NudvBJG48mFFrzMJrfqIHO9ps35levLgfJhS6PP5yN/QjB95PyXfrVbujRZ0n4GUsQcDYvj4Y/wAxA+a8OlFiV6/5SZ9GX4oess49wBP0XkFSbErbj6LC0Hb7Gy7yikZjGAgSneVhjkNuThtf8CvPdW66jJtURPPSk7Pbrb4jY/A/BdHDbrptpLlK2B0M0kUgs9ji13iFqKhnNdnnClEOLGVo9Gdof7RsfkuTqGrXkrqdMZjTVvG6tLIlCxzzXllgIiLEEREBERARTZNKqIRTZRZFERFAWTG6mFFK18bzUFzeG8Ps1o31XFt77W32WMiAiqaxzvVBKpIINigu00jY52ucLgFdfnXNdFmCjoIqXDY6R1NHocW235bD/CLbeK4tEQRERRERAREQTc2UKVVEA6QA8rqiiyLt8x5cwfD8qYdiFHibKiqqBeSIW22ubDmLHY35riUEIpRBCKUQQilEEIpRAAVQF1AV6Nt0YzOkNZdVcNZMcd1nPwuqZRMq3QPFO/Zsltllp57ZorPWWmcyytkWWwkht0WLIyymmyt9schQqnDdQo3IRSiCFdigkkF2tJCtrtMk5qosApK+Kqw6OrdUx6Gl1tuex/wm+/gg5SNpDrEbrZU7eSxHvElQ57RYErPpwt1GUO2yTBaKqnI5lrAfifktTmmfjY3PvcR2jHsG/wAbrpMoR6MFa4ttrlcb9o2C5Gq/rGKzOkcLPldd3t5r2X6UhsnpVo6hy10p3XoOdMDwXCKKE0WIGqnljDgG6S0dpNuQPQc9t156/mvDNt9Wra20XKzaeO5WPE25W1o4rkbLUjOoYb2XpHk9wfzrEvO5W3hpbEX6v6e7n7lxmG0znva1rS5xNgB1K9xy/hjcJwiGlFtYGqQjq48/p7FhaUbJYeK1PmtBI8Gz3ei3xKzVyuZKviVrYGn0Yhv/AMxWuBssuPvRyt+7J8gtuueytJc1LP8Ald+K6FWR5x5TKa1fTTgbSRFpPeD+a8xrGblez+Uan4mDQTgbxS2Pg4fkF5FWM3Kzr2VqGs9JdBhtbUx0zqZkz2wvILmBxsbdoWoaz0ltKFm4WQ9e8n0HCy5xCN5pXO9gsPkuoWry1B5tlyhiIseCHHxO/wA1s1pnujz3ynVF5qKnv6rHPPtIHyK8vq3ekV3flDqOLmKZoO0UbWfC/wA157Vu9IrbRYWQ7dbbAajgYxSyE2brDXE9h2+a0gd6Sy6d5Y9r2mxaQQfBe3HOmcOyzpBrw6Ga28cmknuI+oXAVDea9MzKwS5fqCBqsGvBHTcb+6682qQt2aOrK/dqZhusV3NZk43WI7mvDZqUopRYiEUogiyrAuoaFfjZdGNp0paxVcNZUcV1nQ4VVz0klTFTvdBELveBsPqsoh5r5q17y0rmWVshbCSKyxZG2U020vtjkKFU5Qo3IRSiDssh4vgOFvqjjtB52JItMfoh1j1Fj29vRcrXvjkq5Hwt0sLiWtvew7FjohpCKUQQilEEIpRBCKUQE5IiCt0r3NsXEhUIiAiIgJY2ug5rIlqeJSQwcKJvCLvTayznXP7R62tt2IMdS3moRBkVsUMM2mnnE7NIOsMLdyASLHsNx7FjoiCWrKhCxWrLhO6sNd+zYU7L2716q6JlLhTo2MDmQwWDXDY2b1XltOeS9OwirZiOExvcdR06JQe22/vW/H7vlvF+b0W9ol5rLFcXtzWBPF3Lp8Vw59DVOieCWc2Ot6wWnnh57LXMOrgzxaImJ6NHIyxVktWzlh7ljPiPYsNOlTJEsSyK86Mra5by7VZhxJtFRhvEILiXmwaBzJUbYtDSKpq2GMYTPhGKy0NW3TLC7S8A3WyxTDsIp8Aw+posQM9bMCamDRbhHpui7aiHmFs6ZauHmtpTdFvoyh6Tlr/5ep/B3/mK4U1Aigmj4cbjJaz3D0mWN/RPS67nK7g/AIGtO7S5p8bn6rgaphZI9jubXEG3cV68nWsNlu0NXVyPfsSbLBIuVmzjdY4Zdy8Nmpcp47kbLeUEFyNlr6OK5C6bC6Vz3sYxpc5xAAHUlaZR2nk+wcVGIGslb9lTbtv1f093P3L01a7A8OZheEw0rQNQF5D2uPNbFapnaLFZUNpaSWd3Jjb27T0C4GWR8srpHm7nG5K6TMk0khZTRseWj0nkNJ36Bc8aea/6qT+AqwNrlZ+nEntP7cZ+BC61cbgjJIcVgcY3gElpu09QuxUkafNtP5xlqsaBctZrHsN14tWx7le+1MQnppYTykYWn2iy8OroS17mkbtNisqjSNj9JbbD4TJIyMDd7g0e3ZYgj9JdFlWm4+P0Mdrjihx8Bv8AJZSr2GGMRQsjbyY0NHsVSK1VS8CkmmPKNjne4XWpHiuaqjzjGq6UG4dM63gDYfguOqnekVvsRkLi5x5ncrnak3cVvqq0w7rMj9U+Cwo+azoRcW7V6qM4eh4j/wDK0v8A/VH4Beb1PVek4x9jlqdrzuIAzbffYLzap6r0ZvZldq5+ZWG/msyfmsRwXhs1SoRSGqoMWCbUWUgK62Mq4yLuV0xm8QtsZdZkMXJVRQrOhh7lYh5cuUhh25L03DLT4NS62ANfCAWgbcrFcPh1DJWVLYIRufWP3R1JXc1c8WF4UX8mRM0sHabbBb8ca6vmvE8nmTXHXvt5hXQCGeWMbhjy0HwNlqpgtrVPLnOc43cTcntK1cx5rTL6PBvUbYjlSqnKlYPdAiIiiIiAiIgIBcog2QXqilnpmxGeJ8YlYJI9QtqaeRHdsVZVTnucAHEm2wVKAiIgIiICIjRdwHagJYre4hlqtoMAosXmDPNawkREPBJt2jotW+aJ1FHCIGtla4l0ocbuBtYEctrH3oIoqhlNUNlfBHOBf7OUEtNxbexHj7FbiifUTsihY58jyGta0XLidgAO1W1LHuY4OYSHA3BBsQgmWN8Ujo5Glr2ktc0ixBHMKlS9xe4ucSSdyT1UICIiCQr8Tt1jhXI3WcFYY2jbaQSWtdbzB8Umw+oEsRu07PYTs4Ln5qqKV7DDA2ENY1pDXE6iBu7fqefYr0M3esolz8+CLxMTHR6m11DjdD0kbzI5OjPyXL4rgFTR3fGOND95o3HiFpqKulppmywSFjx1BXWYdmmOSzK5mh39owbe0dFu3Fu7gTgz8HbeL1V+HHSQ3WM+n7l6XUYXhuKR8ZjW+lvxYSBfx6LR1eVallzTSMmb2H0XfRYzSXpw+JY56W6T93Evp+5XsOq6vC6ptRRTPhmb6r2GxC2lVQT0ztNRC+M/4m2+Kx2QN4g1DZa5h1KcRE9paqufUVdQ+epc58jyXOc43JPasbQ7kSvQ80RZddg9CMHY8VIb9sXX7Ovffs2suONPvyUiHo86IlhxRnsWxp28ldaI/MxFwG8TXq4tze1rabcrde1XYYu5baN1csO0ydJqwuSPa8cpPfuAVy2NU/BxWrjsQBI4i++x3H4roMnv0Vc0B5SM1DxH5FWc20ejExMBtMwH2jY/JeqetIejniabcVNHurccXpcls5YN+SRU3pcl47w188K6GDcbL0vyeYRx6410rfsqf1b9Xn6D5Li8NpHSSsjjaXPeQ1oHUnkvb8Ew5mF4VBSNtdou8jq48yvNadETtnqUWoxPH6XDangSske/Tc6Lbe8rWrbKVzDs6UDedPUf9v1VIztQH/8Ab1Hub9VdSm3UKVzbM30T+UE/ub9VvqWdlTSxzx30yNDhfmppV1eRZmpeBjlZGBYCUkeB3+a9eXnWeqbRjfEttLE13tG3yWVe44oR+kuuyDT68fEltoonO99h81zoj9Jdz5Pae3nk/wDysHxJ+SynsbdqtPmyfzfLFc4GxdHoH+Y2+a3C5TyhTaMBjiB3lmHuAJ+iwjuPIMQdzWin3ct5XC5K1MkZLlvrCc8MeJu62mHwGarhiAJ1va2w7yrNLSPlcAxpJ7AF0WWaAvxiMvG0ILzf3D4levHHVlW8TLd5rk4eCSMFvtHtaL+N9vcvPKhvNd1nB9xTU475CPgPmuPniWzNO5MmWIlpJWbrHMRuts+DfkrYp+5eSYeW2aGvEPcrjYO5bBtP3K82n7lNNNs7Xsp+5X2U/ctlTUMtQ/TBE+R3Yxt1u6TK1XJZ1Q5kDez1ne4LKKzLyZuMx4/qtpzccNlvMKwOprbODeFD1keOfgOq6alwbDsOj4sjWuLdzJMRYfILCxHNEEN2UTeM4ba3bNHh1K2csR3cu/G5M88uCu/u2UUVDglCSXBjf2nH1nn+ei4vG8XlxGfU70Ym/q478u/xWJX4hPVzGWolL3dL8h3AdFrJpu9Y2vvpD08JwPJbzLzu0qaiTmtfK7dXJZLrGcVql3sdNKHKEKLF6BEVcUMkzi2JjnkAmzQSbDclBQiEWKICIiAiIgIiICIiAiIgINiiIL8lVNJC2J8jixvJpOwVhFXHG6R1mC5QUIqnscx1nCxVKAiIgIiICkKEQXGusr8clliqQ6yu2Nq7bOOayyo51p2yK8yW3VWJea+HboKSumppA+nmfG7tabLoaPNc7AG1UTZR95vou+i4Zk/eshlR3rOLTHZz8/BY8n1VemU2OYbVt0ulEZP7MwsPfyVU2C4bVN1iBrdX7cRt+Gy85ZUd6yqetlhOqGV8Z/wuIWzzN94cy3htqTvFaYdVUZVjdc09U5vYJG3+IWtnyzXx3LGxyj/A/f3FU02Za+K2uRsw7JG7+8LZ0+a2EAVFKQepjd8inolr1x+L4t/9/wBNFJhlXATxaWVoG19Bt70jisbEWPYV10GYcOk5zOiNv22Efgs+OooKoXElPKL9S07+1ZRWPaWVePzU/wC5SXK4a/zWuhn6McL+HX4LqMyUQqcN4jRd0J1C3Udfr7Fd/RdC+39VYLfduPwWexjWwCG14w3TYm+3YtkTqNPfh8Vxamttw83dTXPJVxU2/Jdc/LsJd6E72jsLQVSzLkpNmTsc47AaSLrTaGyvHY7T3ZuQMI4ta6ulb9nT7Mv1efoPxXoqwcIoY8NwyGlYQSwekfvOPMrNuO0LwWncuzSNR1WquojpaWWolNmRtLivKsRrZKmplnkPpyOLj3dy7POM1RLDHR0rC8H05CCPYPmuDno6wkjzaX+FbKUnW3ly8VStuXfZhyzG/NUNmN+aqkoa3n5rN/AVZbDNf9TJ/AVs5JaI4us9pbKnm716ZlSfjYBD2xucz4/mvLIY5h/wpP4CvQchyu8yqoXhzdMgcNQtzH5LXeuoejDnre2turXI58gvFSTgcnOYT47j8CuuuO0LR5vh42ASFo1Oje14A3PO3zWqvd6bzqsy840br0LJMPDwMvtvLK4+7b5LhhS1JFxTy2/5SvScBh83wOkicNLhGCQehO/zWy8ahow5YyW6S2S4PyjTapqOD7rXPPtIHyXd3HaFwGb6Sqrsbe6JrSxjGsBLgO8/isaRuWXEZa4qbtOnntVFclYRprnkutOX6t4uXRNPYXfQKWZZlIu6ojB7NJK9daS5VuPxR+pp8Bq5sIr2VdO1pkZe2ptxuLLqsAgc9k9dKAJKl5Owttf6kqxHluJpGuoeR1swBbtjGxUzYGDSxrdItzst9Yis7WnieGs7mXE41J51ic8g3aDpb4DZaiWME2Xf/oqgZf8AqzTf71z+KiV9FRglxp4b2+6PBJ6vFk8U5p9NZl5+zDaqY/ZU0r97bMPNZkOWsQk3dGyIf43/ACC6WfMGHRj9e6Q9jGk/itbPmuIXFPTOcehkdb4BYctY7y8/4njMn0U1/lEGVGCxqKontEbLfErZQ4HhtMNRgD7ftSuv+S5upzNXybMeyEf4G7+8rU1NfNUEmeZ8h/xOupzVjtCxwvF5frvr/Dup8Zw2jZpEzHf4IRf8NlpazNcpuKSBsY+8/wBI+7kuUfUd6sPqO9Yzkl6cXheKvW0bn7tjWYhPVP1VEz5D/iOw9iwJJ+9Yr5+9Y75u9YTLrY+HisaiF+SdYskl1bdJdWy66x29lccQlzrqglFCxbojQiIgK7BPLTvLoZHxuLS0ljiDYixG3QhWkQDuUREBX4aOedjnxRuc1ou4gXsO0qwuwyjnJ2XMNrqVtJDP50y2qQeqbEb9o35IOQc0tdY8woVyd4klc4DmraAiIgIiIJG5V6elngihkliexkzdcbnCwe25Fx2i4IVlVOe5wAJJA5dyqqEREBbPL+LS4Ji8GIQMjfJA7U1sjbtPTcLWIiM3F69+J4lPWStY187y9wY2wBJvsFhIiAiIiiIiCVC3mUqPD6/Hqenxao83pHus+Ts9vS/K/RV5xocNw/Hp6fCKnzilYfQfe/TcX62O1+qiNAiIqqQVUHKhETS82RXGy96xkuUYzWJZ7Z+9XW1HetaHKoSK7apxRLbNqO9Xm1HetMJVcEx7VdtU4G6bU96yI6kLQNnParrKjvViWqcDqqaukjtole3e/ouIW+wvHJ46phqJ3yQk+mHG+3auChqu9bKnquW621s1/hq73MPWKt8raQyUmlz2jUAdw4dy07MflDfShjJ7QSFiZXxkPa2infuP1Tif+36KrHqJ0L3VcDfsnbyAfsnt8Fumu43DLJwGG8c1as4ZhYBvTu9j/wAlWcxUw/4cvw+q5B89ljyVFuq0zEw8luBp8O2fmGh+9J/Arf6ew4tuZy3uLDdcHJVHtWO6q71OaYea/h1J+XoJx3Db/wDif+x30V0YvQf32L+JeampQVXer5ktE+F19pl6c3F6H++xfxK83F6H++RfxLy9tX3q62t71Juzr4dEe8vTv0tQ/wB7i/iT9LUP97i/iXmnn3eo8+71jzM/wH3l6Mccw+//AIj/ALT9EOO0ABInJ7g0rznz3vQVnerzMo8Pr8y9COYaH70v8CsuzHS3No5T37b/ABXDCqv1VbZ7qxMs48PpPfbsDmOMk2pnW6XePoqDmCUt9GCNp7S4lcwyW63mBUDquUTzN/q7Dtf9s9ngttYmW6nhuOZ+l0uHSTzUjZqkNaX7ta0WsO0+K5rGcbldVvbSzuZC02Gg21d6y8zYyKeI0kDvtXj0yP2W9niVw9RVc91bajo9d+DxVjlrWGdU4hLISZJnuubnU4lYVTXvlLeI9zi1oa3Ub2A5DwWsmqe9Yj6gnqvPNkjh9dIbJ9T3qy6p71rTOVQZisNtkYGe6o71adUd6wjKVQZCm26MMQynT96tOl71jlyjUpttjHENlhNOyvxOCmlnZAyV4aZZD6LLnme5V5iw+LCsXno4KqOrZE7SJovVd4LVBxabgo5xcbk3UZxVBKhERRERFEREBERARFIaSghFKhAREQEREBERAREQEREBERAREQEREEgXKyKmlfTxwve5hE0fEbpeHEC5G9uR25HdYykknmglri03abI5xcbuN1SiAiIgIiICIiApUIgm6m6pRBWHKoPKtIiaZcctis2CotbdalpV+N9lnEnLDoaaqIIINiDcFd/gOOsxGPzepIFSB15SD69oXlcMy2NPUOY5rmOLXNNwQbEFeml9Mqxp2GO4S6lJqKRpdTn1mjcx/l+C5uRxK6vA8yMqQ2Cuc2ObkJOTXePYfgpxfLjKjVNQaYpDziOzT4di22pFo3VZxxPWHESuKxnvK2FVSywSmOeN0bxza4WKw5Il57UapxQxXSFU8UhXHxFVU9DLVSFkLdTg1z7EgbAXPPuC1zVjOKFnjEKeOe1W3RkFU6CsdJ5UL/HPap457VYDCqxGVdL5ULwmJV2N5ceastjKvxxkLKKrGKGZPC+lqHQyOYXMNiWPDh7CNirkblbggkmkbHExz3u5NaLkrrsJyzwtE+Ii5O7YRy9p6+C3Ux7ZxihiYFhL65wmnBZTA+Bf3Du71u8axmHCqYQwBpnLbMjHJg7T9Fi41mCGgaYKPTJONu1rPqe5cNVVT5ZXySvL3uN3OJ3JW20xSNQ2csVjULlXVvkkfI9xc9xJcT1K1k9Re+6ommvfdYckhK8trMJrCZJblWS8qlzlQtMymoVlyjUqUUNJuihEUREQEREBERAREQEREBERAWTT1ctPDPFG4Bs7NEg0g3FwevLcDksZEEncqFfjpZpIy9jCWjmQOSskEGx5oIREQEREBERARSiCEUoghFKIIRSiCEUoghFKIIRSiCEUoghFKIIRSiCEUoghFK3GV8PpMSxympa6pbTQSPDXyu/ZH87e1BplfipZpo3PjY5zWi7iBew71u854VQ4Rjs1Jh1UKmBlrPBBsbbgkbEjtCtYNmStwfDq6jpSwRV0fDm1MBNt+XZzKDRkEGx5qoFHnU4ntVKDIY+yy4pbW3WBFYyAFdHj2GYfh9FQS0OJx1klRDrlYwWMLvun+eizi2l2sRTbLo8IzJUUbRFODUQDkCfSb4H5FcXHLbqsuOfvW+l5hlEvUWSYZjlPp9Caw9U7PZ81p67KZsXUM2r/AAS7H2H6rkYalzHBzHFrhyLTYhb6hzRW07WtlLahg+/63vC389bfUz3E92vq8Jq6W/nFNIwD9q12+8bLC4XYu7pc0UEwtOJIHHnqGpvvH0WVbBq/0rUcpve/og3PxTy6z2k5Yns83MF1T5uF6M/LuFvbZsDmntbIbqj+i+G/dn/6n5KeTKcjz0QKtsAvuvQmZcwuNtnQPdfq+Q/krnCwahNy2kiINruIJuPHqr5Pycri4sFqpY4X08fGEjdXob6d7Wd2Ha63NDlOQ2dWzCMfcj3Pv5LZVOZ8OhbaIvnI5BjbD3laOuzVWTAtgDKdp6t3d7ykRSvfquoh0wbhmBwXOiG45nd7/mVzmMZpqKtnBptUEQFr6vSI+XsWib5xWyyFuqWRrC9xLrnS0XJue5a6WaxO6wtl9oSbLssyw5ZVbkm71jPfdee1mG1T5Lqw4oSqVqmUFClFEQilEEIpRBCKUQQilEEIq2sc71RdQRY2IQUqRzREGRNTxx0sMjZ2PfIHao2g3jsbC9xbfnssZVXUIIRSiCEUog7LLOcmYJl3EMNNDDOatttb+m1tx1HUDtXHyuD5C4dVSiaEIpRAAuhFjur1JUy0dVHUQO0yxODmGwNiO47K29xe4uPMm5QUIpRARSiCEUoghFKIIRSiCEUoghFKIIRZFPST1F+DG59hc6Rew7VZewsdZ3NBSilEEIpRBCKUQZdPhtVU08k8ML3xxC73NaSGjtJ6LEc0tJB5hdbl7OlVgeBVuGwQxPZVA3c9ty0kWJ79uhXKSO1yF3agoVTXOYbtNioRBL3uefSN1SpRBCKUQQqzI47EkqlFRW19leZIQsZSCrEqz2TWWfQOilnayecQxm95C0utttsO/ZaQOKrbIR1WUWNtwJwCqxOCtQJT2q4Ju9ZxddtxHVvjJMcjmE9WuIVzz+f+8zf9Q/VaUTd6njd6y8xdttJVvktxJXvty1OJsrJnC1xm71SZu9TnTbPdOrL5+9YbpT2q06QrGbm2W6oI5FY75SVZLiqCVhNk2rc9WyURYohFKKCEUoghFKIIRSiCEUoghFKIOtyFiGA0FfK/MFJ5xCYyGDTqDXeHXbbuXO4rJTy4hM+kYY4HPJY0m5a2+wv1WIiCEUoghFKIIRSiCEUoghFKIIRTa66Ciy551lmsxfzynjFK9rTA91pH3tyHt+B7EHPIpcLOIRBCKUQEREBERAREQEREBERAREQdZkrN7sruqXNpIp+PHo9Pa3Zv2do6rmqyfziqklsBrcTYCwCsIgIiICIiAiIgIiICIiAiIgIiICIpBsUAgjmoWRV1T6qQPe1jSGNZ6DA0WAsNh1259VjoJseiXV+CpEVPNGYYnmVoAc9t3Msb3aeh6eCxzzVEhyq1qhEFetV+na9jZWm21C/JdzU1eW4MgwU1PE2bFpn6pZHMIdDboD1BH4kps24oEuNhzUyMfH64IXQyxYFDlqlqaeqlfixlImgLPQa3exB93XqexYmZ8xT5irI6ipihjfHE2ICFmkWH/umzbSlyi6hEBERQVMYXuDWjdXqqiqKQgVET4yQCA5pBseR3SgqTSVkU7QCY3BwDhcXBvuF0OdM2y5pnglmp4oeDHoAZ13uSSfw6IOWREQEREBERAREQEW3y0cLGLwnGxKaG/wBqIvWtba3tssXFjSnEZvMA8U2s8LX62m+1++yDCRVaHAXsbKGtLjYIIRSRY7qEAc1kVFOIYYXiaJ/FZqLWOuWbkWd2Ha/gVjqSSUEIiICIiAiIgIiIJabFZVZWecTOfHDHA0gfZxAho2A2uTz5+1YiICIiAiIgIuhwnCcOq8AxCsqcSjp6qnAMNO4XM1+xc+8WcQEVCIiAiIgIiWVBEspsghFNksghEsiAiIgIiKAiJZUFkySU5o4mMhLZmucXyaydYNrC3S2/jdY1kQEREBERAREQEREBERAREsgIlksgKbntUWSyCbntUIiAiIgIiWQESyWQESyWQEG5REGRU03AjhdxY38VmuzH3LdyLO7Dty8FjqSSRuoUBERAUg7i6hEHRVWNUU2VqbDI8NhjqopC91WPXeDfY+/4BaOlqZqSpjqKeR0csbg5j282kciFZRE0qe4veXONyTclUoiqiJZLICJZEBERAREQEREBERQEREBERBUHuAsCbKlEQEREBTZAFUAqIU2VQaqg1XQt2U6VdDFVoV0ENHNPFLJFG57IW65C0XDG3AuewXICsFtislupoIBIB596pLE0MfSosr5YqS1TQs2SyuFqpITQpsllVZSAmhTZTZVhqq0JoWrJZXdCjQmhasllcLVGlNC3ZTZVaVIamhRZLFdJk3D8NxDHIYMXqfN6V19T7236C/S/asfNFFQ0eN1EGGVHnFKx9o5O0fPsv1U99DR2SyuaVGlXQt2U2VelNKaFFlNlXpU6E0LdksruhNKujS1ZLK7oQtU0LNksrmlRpTQosllXpTSmhRZTZV6VOlNC3ZLK7oTQroWrJZXdCjSmhasoV0tVJCgosoVVlBCghERQERb7KGE0uM47BR1tU2mikNjIfwF9rnkiNCllvM14XTYRjtRR0dS2piidYSN693iOXsWlAVVFlNlUGqoNVFFksruhNCuhasosrpYoLVNC3ZRZXNKjSmhTZLKsNU6U0LdksrmlC1NC0llWQqbIKUUkKFAREUBFKKiFIRSEEhVgKAFda1ZRANarjWKuKMvcGtaSTsABclbKnwjEZgeDh9XJbnogcbe4LOI6bVrhGqxGtw3AcW/dVd/pn/RVjAcV/dVb/pn/AEV6K0vCUGNbz9A4t+6q3/TP+ih2BYqBvhdaP/pn/RXoNCY1Q5i2s1BUw/rqaaP/AJ43D8QsR0anKxiYntLBLVQWrLcxWyxY6VY0qoNVwMVxrEiBaDFWGLKgpZZb8KJ8luehpNvctgzAsVe0ObhdaWkXBFM8g/BZcuu6tNw1BjXQ02BYiyojdPg9fJEHAvYIHtLh1F9OytTYFihe4swmuDbmwNM82HuU6I0BYqC1bGejnhF5oJYxe13sLfxWKWKTCRMW6xLH0qQ1XtCrZE57g1rS5x2AAuSmlWW3abtNlLgXG5uVsocHxKYEw4dVyAc9ED3W9wV39AYx+6a7/Sv+iTGu402hRoNr2W3lwTFImF0mGVrGjq6neB+CoY18Ub6SWmYx8jmnXK0tcy1+RPIG+/gmk3G9b6tVpQNWXVUxp6mSJzmOLHFpcxwc027COY71bDE0q0GqsMWdBhtbOWiCjqJC7caInOv4WCyxgGL/ALprv9K/6K613GnDFPDW5/QOLDnhVd/pn/RY8lFUR24lPKy5sNTCLnsViN9kmYjpMtcY1SWLcRYRiE9+DQVUlueiBzre4LcsyTikmASYl5tICyTRwDE7inluG25bqTqO6uMLF0OV8pVuZDOKMxjgt1OL3WFzyHiViS4HisbS5+GVrWjmXUzwPwSlrcRwd7xA+ele9ha612EtPyWMxuOjGZjet9Wsq6Z1NUvieLOYSCO8K0GrIkLpHlzuZUBlzsrpktBiqDFsYMJxCckQ0FVIQLkMgcfwCyBgGL/umu/0r/orrXcajh9yaF0EWDV0dNN5xg9cXFo0P4L2hhvuT6O+23Ra99HO17WOgka53qtLCCfBWI32Tcb1trixQWLcR4PiMzS6HDquQDYlkD3fgFJwDF/3TXf6V/0UmIhWjLVQWrcTYLikTdUuGVjG9rqd4H4LXTQvieWSscx45tcCD7ljpOaN631YhCoV5wVshYzCrZRVFQoiFXG9zDdpsVSpCCpznPN3G5VTGOds0XUALp8k1WFUWNRy41T8emAN22vY9CR1HcqOd0EGxFlWGLcZgloqnGaiXDYTDSueTGwn1QsaCkmmF4oZJBe12MJ/BbK1mVhhiNTw122F5aY/BK2Suo8RjrmgebRtpHlrz1v6P0Wrp8u4lJVNY/DaxjC62p1M+w7zsnQ25ssVBYvQc35IlwfgGiE9Y17NTyyBx0EdtunYuLnpZobcaF8d+Wtpbf3qRq0bhOaN62wC1RpWQWKNCaVaDVIYsiKB8rwyNjnuPINBJWbFguJzM1xYbWSN7W07yPgE102NVpUFq3P6Axj901/+lf8ARWpsGxOEXlw2sjB2BfTvH4hOiTMRG5agtVDgsqWJ0byyRjmOHNrhYhWHBSYN77LJVKuFUFYCEUog2tFl/Ea7Dp66mpZJKanF5ZGtuGrVuaWuIPMLosJzfiWFYJU4ZSyhtPUA6gW3IuLGx6XGxXPPdreXHqgpVQVI5qtqqq2hZEbbq0wLNpNLZWlwuFnEDb5Xpy7GonEbRtc74W+a92yfFw8Ca885ZHO+XyXmNLVYfX4jJU4ZQNoomQNjLA693cyfgvXcEh4GC0kZ5iIE+J3+a2Z55eGiPmS30s5FKgkDmVzWsRLogtywxzMLZY2vaejhdcnmHJGHYhE59PTsbJb1RtfwPT8F2KhZVvNZ6NOXBTLHXv8AMd/5fOWPZflwt7nt1Pg1aSSPSYew/VaIsXvGdMNic5sxYDHUAxyjtPb7vwXi1bSmlrJoHbmNxbftXurMXjbRwXEXm9+Hy9bV9/mPlgBiuMjvyCuBi3OX6EVFcJHj7OH0j3noFtpSbW1Dp6dlkjAtUkFO9u362oPy/Ae9ergWAA2C0mVcP8ywwSyC01R6bu4dB/Pat2vLxeSL35a9o6Ndp3IhUqF5GLynPlJ9licVvVdxG++/1XlzmL2/OtMHV7hbaeCx8dx9F4w+OxLTzGxXQp6qxLl+F+jJmw/Ft/yxNC3WVodWMtfb9Wxzvl81rdC6PKkVn1MtuTQ0fivRgrvJDtR3eyZRh4eARuPORzn/ABt8lu1iYRDwMIpIuWmJt/Gyy1y8tubJa33ap7tTmWTh4HP2vs0e0rwzOL+JjLWj/hxAe8kr2fOUtqGCIftyX9w/NeJY47jYxVP5jXpHs2XpwR6HJp+Z4nM/tr/bTFlyrkMJklYwDdzgPer2hZ2DwcTFaYW2D9R9m631ruYh29PWsjQDz2eS20UQYPafyXbLmckQ6cPqJiPXlt7h+a6ZeXjLc2e32a790ONmknovKcUfxqppP7c5k91z9F6bicvAwypk+7Gbe5eXT71TB91hPvP5LbwVd3cjifzOOwY/jcu8ybFowUyHnJK4+wbfJb9a/AIuBgdGy2/DDj7d/mtivLntz5bT93Wnu1uPycLBKo9rNPv2Xhedn68Sgj+5Ff3n8l7PnCXRhbI/7SQfDdeHZkfxccqD0ZZg9gW/BHociPzPFI/+Nf7aTQs/BoOLi9Ky1xxAT7N/kpw6iNbVNhEkURdf05X6WgAXJJ9i2WWoB+ly7mI4yffsvTiru8Q7kd3sGR4iKOqmP7cgaPYPzXULTZUi4WX4D1kLn+8rdLw8TbmzWn7tdussTE5OFhtTIf2Y3H4LyqqGvEqcf2cb3e+w+q9IzRLw8ElHV5a34rzc+liE7h+y1rB8T816uBruzkW/M8Tx1/bWZek5Xi4WAU3a8F59pW2Vihi4FBTxfcja34LIXhyW5rzb5l1p7tLmqXRgr29ZHtb8b/JeC5yk4uPvH9nG1vwv817ZnOT7KlhHVxcfdb5rwfG5OPi9XLzDpXW8Bt8l6cUehyMX5nid5/bWI/lqHhWXLIkCsOVl2lsqFJULFALJo6WasqY6emjdJNIdLGN5uPYscK7GS03CCvRpdYq9G1UNFzusmNiziFXaeF0sjGMF3uNgO9ewZFwVomiFrw0gDnH7z/53XB5VoC+c1Tm30ejGO1x/n4r3HA8PGHYXHCR9ofSkPa4/zZb8lvJw797dP9LM6hsUUouU1KXC4IPI7LxbPFKRQvaRvTz29m4+i9qK80zzSXlxKK3rs4g91/xC9HDz1mHI8R/LyYc3xb+3kTmbqnQspzFSGXK9WncbzJ8P9bqJreqwNB8T+S93wKHg4JRsPPhgn27/ADXj+WaLhUg0vZIahzT6Bvp6WPevbYmCOJjByaAPcpxc6w0r89Uv2hUufzhJpwyNgO75R8AV0C5LOUv9YpYr7NaXH+fYvFijd4cnxS/Jwl/v0/l4lmmTjZgqz91wZ7gAtE8LY18nGrJ5TzfI53vKwHr12dDh6eXhrT4iFhyoKuOVsrW3IREUQREQSFW1UBXGhWFXowsuILGjG6zIRyW2qu0yhTl1GbDeaYNHwHzXuTGhjGtHJosF5PkWm1S4XHbm7iH4u+S9ZTjZ1FKfZL+wuSzlN/WqeIOtoYXH2n8l1q8+zjUXxGqdf9VGG/D815cEbu43i0z+HikfqmIcG+eYzPeJZAS4nZ5XQZfx3EIHHTUPJjsbOdcOHYQucsttglO999DSXyuDGAdV2MdYmdT2dutYrEQ9kpJxU0kM7RYSMDgPEK+rFHB5tRQwf2bA33BXlwp1udNLSZtaDg1zzEjbLxTMjB+mpSOrWk+5eyZxmDaGGEHd8l7dwH5rxrGJBNi1Q4cg7SPZsvbw8elysXq8UtMe1ev8ta1lzsF6NkvBOJPBA9vot+1nPy/ALkcEpONV8V49CLc956L2fK+H+Y4W18jbTT+m6/MDoP57V6r38nFNveekO3M6hugLIpWFi1WKLDpp7+kBZve48lyIjc6ebJeMdZvbtDJhkZKwujN2glt+8GxVa0uVJC/BrE3LZHC/tv8ANbpLRyzphw+XzsVcnzDmc5xXgppgPVcWn27/ACXi+KwcHE6llthISPA7/Ne75ni4uCSkDeMh/wAfzXjGZItOKa/7RgPyXt4ed108GL8vxO0fvrv+Gi0rrsp0xfTMaBvNOB+AXMaV6Dkim1VmGsty+0PxK9uL081viJdzs9TaA1oA5DZECFcRocfnOb+uwR32jjLj7T+S8elHEle883OJ95XqubYK2orax8FLPLaPQzRGTfbp71wH6Axj91Vv+nd9F0cU1ikdXN8PrM8Rny2jvOo/00wjuV0uD4JPBTRYpIAIZC6OO53J67dnNYYwDGL/AP6VW/6d30W+wqhxrzJ0E9FWNiY67GOicACRuRt4L0Y5rzx1h2IejZWi4WX6ftfd59pW3Vigi4FBTw2toja0+5X1yclua82+Zap7tPmmXh4JIOsjmt+N/kvPQ0y1j2jmS1g/n2rtc5S2p6WEH1nlx9g/NcrgMXnGNUzbXD59R8Ab/JdHgvTWbfG3Kw/meJ2n9tf7emxMEcTGDk1oA9iqRCuW6jlM5y3mpYexpcfwXiuJFslfUPa8PDpHEOAtfderZ2qdNbUuvtDBYeNr/NeRkdq6GKNUhy+A/M4vPk+8R/C224Oy6PK0e1TKeezR+K58BdllGm4kEDLbzT29lwF68HS+/h24ew4bFwMMpovuRNHwWUoARcWZ3O2hzec5LUtNEP2nl3uH5ri8Ji85xJjefGqbey4H4BdLnKcefxtvtFFqPtP5LU5Ng4mL0dx6jTIfd9SupwvoxWt8RLl8H6+PzZPiIh6SpUBSuU6jiM6VAbX7naCHUfifovDpbvcTzLjder56qd8UkvyHDHwC8vp3xx1THSt1MBFxe1wvfWNUhyvDPXlz5fm2v4a6Zjm+sLLFcu2z1iuCYk6mOC0XmoZHpk2AuegsOzt6rinLDe3ZWioCkrJw6mFVWRQlzWa3BupxsBc8yexQWAFdYF1OdMqMyzUwRNq46nix67tFiPEdnYeq5pjVa9SF2NqzqWF0srI2C7nkADvWPE1dTlahL5TUlpOn0Ix2uP8APxXpxU57aZRDvcjYM3ziMlt4aQA3+8/+d/cvQ1gYJQDDsMigt9p60h7XHn9FsF4uJy+bkmY7R0hrtO5UkgAk7AKIpGzRMkjN2PFwe0LV5jrPNMKeGm0k3oN9vP4K9gL9eB0h7GW92y08vp5nkjPE8ROGPaNtguOznAPPIZCNpYy0+z/3XYrns4xasPhlHNklvYQs8U6vDzeK05+Etr26/wAPCZojHK9h5tcR7lb07ra41Dw8WqBbYu1D27rX6V0HTwX8zFW/zES7vJFNrlwyMj1pOIfeT8l62vPsjU1sUiFtoID+AHzXoK08fP5kV+IZX7hXnueKrTVVkgP6mCw7jb6lehFeRZ5qtVNiEgP62XQPC/0C8+CPVtxfFPXGLF+60PMpBssWRZcqxJF6bO4sOVsq45WytUohERRBERFVBXWK0FeYsoF+MbrNhF9h1WJEFtMLj4tfTx/ekH4rdSNzpYeuZGprYmzbaCD47D6rv1yeRotqyftLWD4ldatPHW3nmPhjfugrkMYyrVYjJUubVxMMz9W7SbC/JdeUXmpeaTuHly4KZprN/wBM7j/LzyDydy6gZ6+MjsbGfquqwfLtHhZD23lmaLBzhYN8B0W5siztxGS0a30ejmkQoSALlclmjMsFPTvgp5QAdnyD8G9pWulJvOoebPxFcFdz39o95n7NLnHGGOnmmY4FkQ4cX+I9vv8AwXm9i53Uk/FZ2JVz66fUfRjbsxvZ+au4NS8Wq4rh6EW/t6Lq4sfasMfD+GvirbJl+u87n7fEOsybg3GqYYXtuyP7WY9p7Pl716hZafLGH+Y4W1z22mn9N/d2D3LcrxcXljJk1HaOkPZadyhchnCuD6iOkafRi9N/ieXw/FdVUS8GnklLXO0NJs0XJXmmL0+KVQknbR1Di54dIRGdt9h3rHh6xNty5PiHNm5OGp+qev2iO7qckS6qOqjP7Mod7x+S6dchkyOogrKlk0EsbXxggvYQLg9/iuvV4uIjNOuzqcsU9Ne0LFfFx6Coi+/GR8F4vmeK7KeW3Ilp/Fe3nkvI82U2iOqjt+pmuPC/0Ky4aesw5PGfl8Xgy/eY/lxgZcgduy9UyPTj9KONtoYbD22C81oo+JWwt7Xhet5Gi+xq5iPWc1o9gv8ANe7JPLw95/07lvpdUilQSALlcZpLIqRIw8nD3qdbfvD3onRKKNbfvD3oHNPIg+1FShUqCg4vOU3+8WNvtFFf33PyWHkqHXjEbj/woi72nb5q1mmXi4nWEH9oRj4BbbI0Pp1k3YGsHxK6lPRwtp+zl+G+vLny/Ntfw7BQVKtzPEcL3nk1pPwXLdOZ1G3lWdKjUzEH39eTQPfb5Lz/AElx2F11maZSaWJpO8khcfd+awsuiipq2CrxJjJaUSaXxhw1cr309R+PJdOPTVzfBo3w9sk/qtMtBoLTuLL0jI1Netw1lvUbxD7ifmuTzHLQVmMyPwuHhU73AMba3tt08F6JkeAfpGV9toodI9p/JbonWG9vt/bs+0u5UFSoJsLrjNLzrN03ExCtIPICMe4D8SthkeG9fUSW2jiDR7T+S0GLy8eqLv7Wov7Lk/JddkeLTh9RMf25be4fmurPo4W331Dl+E+rHky/utLplDjZpJ5BSsTFJeDhdTJ92M29y5cRudOje3JWbT7PIc51BfQvN9557/iVwUq67N77mmi7A5x/BcnKF0tdHh8HrrhItP6pmf8AlgyKw5ZUgWO4LVLqrJCrjJY4FpsUIUgLEX3zyz24jy63aVcjarTGrKias4hWVSQumlZHGLveQAF69kbB2cdj7XhpALH7z/539y4HKtAZJTUltyDojHaT/Nl7jg1CMOw2Kn2121PPa481uy28nD97f0TOoZyIsTEqh9NQSyxMc+QCzGtaTueS5URvo0XtFKzafZyGaa7zjEjG03jgGkd7uq32UJOJgTB1ZI5vxv8ANcHXQYg6rha2jqnNDtT3CFxuT7F2eTGzRUtTDPFJHZ4c3Wwtvcd/gujkpWOG6d4l4PDsVppbiL/Ved/69nSrW5hi42CVIAuWt1D2G62SoqIxLTyRnk9pb7wufWdTEvZmp5mO1PmJeF5litWxyAeuy3uK1VLFxKuFn3ngfFdFmaE+bxOPON5af59i1OER6sSjP3bu+C7GONzDz+EX5+Dpv26fw9SyNF6VZN/ysHxP0XXrn8mRcPBC/rJK4+7b5Lfrn8Xbmz2l77d1uok4VPJIeTGF3uC8PznMfNII77vkLj7B+a9jzBLwsEqj1LNI9uy8OzlLqr4Y/uR395/JZcPHSZcfP+Z4jip+2Jly8pWI9bShpDXV8NMHtY6V4YHPNmi5tuexRmTCXYLis1DJLHK+I2L4nXadr/NbLS7bSuVBVbuatla5QREUEoiDmqKmq8xWm81dYsoVkxLoMtR8TF4z0Y0u+H5rQRrqcoR3nqJT+ywN95v8l6cEbvCw9mydFw8DD7byyOd8vkt+tfgcPAwWkj6iIE+J3+az1zs1ubLafu1T1lj19ZFQ0rqibVobYeiLndaY5vwwSOYW1GptifQHX2qc4y6cNijB9eT8AvMfOrY/K0n0XHh+0cvivRw2CmT63gx57346cP6Yjf8At7ZG9skbXsN2uAIPaFWtFlKs85wdsbjd9OdB8OY/nuW9XlyUnHeaz7PfMaloc2MmOFiSJ7gxjvtGg2BB7V5DjTZGYjIJHOcDuy55A9F7rVQtqaWWB49GRpaV49mijdGzW4WfA8sf4f8Av+K9XDW6acm8+R4hTJPa8a/xLmwCTYbkrvsm4PxquKJ7bxxfaTd57Pf+C5HBqfjVJlcPQi38T0XsmWcP8wwtuttppvTf3dg9gXry38nFNveekO3adQ24RFS97Y2Fz3BrRzJNlx2nslSsV2IUTTZ1XAD3ytHzT9JUH99p/wDrN+qupSOvWGUix219G/1KqB3hK0/NZCmpUPJefZzpr11W0DaWLUPG35L0FcnnOK09NNbZzSw/j81uwTq7leLRP4fnj9MxLzDB2asQafutJXsGUYuHgMbiN5Huf8bfJeVYTFwquruP1Z0fEr2TCIeBhFJFyLYm38bXXv4udYKx8y7E2i1ImPdmLV5kl4WBz72L7NHtK2i53OUumhgi6vkv7h+a5uON2h4OPyeXwt7fZ5XmGd36QawOI0MHI9q1XGf993vKuYzNxMWqTfYP0j2bLB1rqQ38DTy+Fx1+0M1kj3Pa0PdckD1ivUskRE4hPIbkRxBo9p/JeWYWOLiUDf8AFc+zdexZHi00NTN9+QN9w/NXLPLw9p+ej12+l06OIAueQUrFxOXgYZUy8tMbreNlyIjfR5725KzafZ5piUvFqtR/4sxd+JXZ5LjDcGe/q+Un3ABefVswbiVHETzDj8LL0LJkgdgrmDmyVwPtsV1M3Theny5/hFZjgotP6pmXQrAxx5jwWrcOfDI9+yz1Yq4G1NJLA/1ZGlt1y46S92as2x2rXvMS8RzOSamBnQMJ+P5LRm/auxzVgtVE4a4zxIrjYbPb2jtXLwUs1RJoijLnXse7xXWr6o6PN4Tav4WuPtavSYVYXAZsQiHMNOo+AXsOSqV0WHy1DhbjPs3wH53XM5WyhO4NfUNdFE6xe8ixd3NHZ3r0eGJkMLYomhrGCzQOgWricta4/Kies93RtPTS4sbEJhBh9RL9yMn4LJXP5tqxFh7aZp9OY7j/AAjmufSOa0Q8XF5Yw4LXn2hwVQb1cLfutc78B9V6LlaLhZfp9t33efaV5lBL5xW1MjTdrbRtPh+a9coIuBQU8VraI2t+C6XFzy4K1+ZY8BhnBwdKT37/AM9WStNmmXh4JI2+8jmt+N/ktyuYznLaGlhv6zi63gLfNc/HG7ww8RvycJeft/fR5JmZ/ExVzfuMDfn81oJWrb4pIJcRqH3G7zb2bLWyAdq6Mw9fB4/L4elfiIYEjVjuas2QDtCx3gdoWuYehjaVLWq4QgG6w0K42rNpIXzTMijF3vNgsWMLrMpUDpJDVaS434cQ7Sef0W/FTmtpYegZGwhgmZJp+xpAA2/7T+35+5d+sLB6FuH4bFTj1gLvPa481mrxcTl83JMx2js12nciKiSVkTdUj2sb2uNlYdiNC11nVlOD2GVo+a8+mG43plIsX9J0H99pv+s36quOtpZCBHUwvvsNMgN01Kr6FAiDyzOFNofXxgepJrHvv81zmBM/rEsn3W295/Jd5nOnBxF+208Px3H0XG4BCXQuFt5JA35fNdnhJ3qXM8J9F82H4tv+XrmAxcDA6NlrHhhx9u/zWxVETBHExg5NaGj2Ktci1ua0z8unLQZwl0YXHGOckg+G68NzLLxcbqCOTSGD2BeyZzl+3pYr7NaXn32+S8Lr5uNWTy39d7nfFezDGqOVw35niOW/7YiP56sNzy03abFI3QSCU1T5ARGTHoaDd/QG52HPdW5CsZ5SXaUP9bZUKoqlYIIiICBECCsK6xWgrjVYVkxldzk2AuonEc5pg0fAfNcIwr1PIFNqGFMI9Z3EPvJ+S9nDzqZt8QsPXI2BkbWN5NAAVSXCi47Vx2lyWc5b1VNFfZrC4+0/kvIZaguqXyg7l5cD7V6Rneq0VVbIDtDDYe7815QJF0cPprDl+Hevis+X7xH8PWcj4kBXR7/Z1bLf5huPmF6EvCsqVzmtdG11pIXiRnv+q9uo6hlVRxVDD6MjA4KcbXc1yx7uxePdfXDZ0w4Gre632dUw3/5h/IXc3WozLSipwiRw9eH7Qezn8F48VuWzl+I4Zy8PM1716x/pxeTcG4tXFE8Xjg+0lPaeg9/4L0tarLtCKHDG6gBLL6b/AJD3La3C28Tm82/TtD20yTkpW1o1MxAuWzjXtZG2jDgBbiSnsHQfNdJUTsp6eSaR1mRtLivHM54u9zXgu+2qnEnfkz+dljgpu23O8Qva/Lw1O9/+I92klr458V85mhbLFqFo3bAtHTbdb2qp8A/opHPFN/vIu3j7N+Vuy3VcQZVPHda2o2Xtnr7uvTHXHSKV7Q6jL0gLJ2AC7SHDb+exe3UUvHooJb31xtd7wvAcsz/7xfGT68Z+G69uyxNxcAprndgLD7Cpxcc2GtviWV+zbLRZui14S2Qc45Affst7cdqwMaiE+D1TOZ4ZI8Rv8lzqTq0S8HGY/M4e9ftLzOlpf94PaOc8zbe2w+q9aaA1oaOQFgvO8Ei42P0Y6B+o+wXXooItzXt4y+4pH2Tgcnm8Jjn7f10Fx+cph55Ay+0cZcfafyXYEjtXm+eqvTNiMg/4UWgeNvqV5sEet5PFp3gjHH6piHls03EmfIT6zi73lV0cMtZUsggaXyPIa1oFySsAvV+hrpaKqjqIHlkkbg5rhzBC9sy7cRqNQ6qiwWswrHDDXxGORkRdYm977Agjn1XruVYuFl+nNt5LvPtK8qwvF6zHKiprq6TiSANjbsAABc2AHJey4fEIMOp4vuRtHwU4mZjh6xPvKW+lkLUZol4eByjrI5rfj+S291zWcpf6tTQj9p5d7h+a8GON3hzfEb+Xwl5+399HlOPVJZjILDvE1tvHmu8yRi8YqAwutDVAW7njp8vcvLsWqOLi1U4HbiED2bfJXMLxWSgk6vicfSbfl3jvXVia2rNLdperg8fl8NSn2h9GKVxeWM50lZAyGrmGobCXr/mHQ967GORsjA+Nwc08iDcFcvJitinVm2YmCRjJG6ZGtcOwi6tx0sEbtTII2ntDAFeRa9sdRvaUUXWsxPHKHDY3OnnaXAeq0j4norETPSGN8lMcbvOmbVVEVLTvmncGsYLkryrNuPulmkcDaaQWY0H9WxWMzZ4dWyFlMQ4D1beo3v8A8RXEyVD5JHSSOLnuNyT1Xtw4uTrPd4fJvxuSLZI1jjrET3mfv9naZVg4zaVlv104917fJeyLzHI1Peuw5p/Yj1n3X+a9OuFlx8+qtfiHVv3SrckUchBkja63LU26rulwue1TG+6x5nS/3aH/AKYTzKl/u0P/AEx9FfuEuE3Ksc0VJ/dYf+mPoudzfS0TKKANpYA90mx4bb2tv0XVEhcjnKYedU0d9mMLz7T+S24tzeHN8UvycJfXv0/5eH5hEf6erBCxrGCSwDRYbDf4rXBXquXjVU0pPrvc73lWQV63Sw1mmKtZ9ohk0kL6iojhiF3vdpC9oyLg7Gysk0/Y0jQGX/af2/P2rzrJuHmSR1WW3cTw4h2k8z8l7thNEzD8Oip22u0Xee1x5rZlt5OH72/ptmdQzQhS4WLiVYyioJahxF2j0R2noFy4jfRoveKVm1u0OTzpijBI6Iu+xpm6n97uz+e1eTz1BnnfLIAXPNzstzm/EnOkbS67vceJKfHkPn7ly3FXTpEUrp4PDKTfm4q/e/b7R7M3WOwe5dTleoDI4ZBYGGcH4grihL3rpcsyMdDOwH0tjb4L04Z3fU+7sQ94BBFxyKLFwuYT4XSy3vqiaT42WVcLiTGp00OYzlF6FLNbkS0/j8lyuXKO2L0sFtjUF58Lk/gF3GaYuJgsjhzjc13xt81zuVIteYA8/wDDic75fNdDhsnLitP2lysM+V4leP3V3/DvFBS47VFwuc6rz/PFVoqqx99oILDxtf5rxaRy9Mz7VXpMRkv+tl0D3/kvL5HLoV6ViHL8K9c5sv7rT/wtSFWHFXHlWXLCXZUlQpKhYoIiIFkCIgqCrarYVQKoyGlbOixnEqIRikrp4RH6mh9tPgtQCqw5ZxMwrphnLMn77rP+oPoqhnHMf77rP4x9FzQep1qar8Gm2qsZxCsa8VVbNMHm7tbr38Vh8RYutNay2xrWtPpjTPgq5aeTiQSOjfa12mxW1p81Y7TxCKDF6qOMcmh+wWLgGA1mO+cCiDCaeIyv1PDfRC1TzoeRdObfSWTpP6YZi/fVZ/H+SiTNmPSxujkxircxwsQX8wuca8k2CuOa9ou4EBNV+EmImNS6BubswMaGtxmrDQLAcTkhzhmL99Vn8f5KxR4E+qy7V4s2ogbHTODXRufZ7r9g9v49i0Tn2JCnpn2I17N/PmvHp4zHNi9W9h5tL9itTU1c1TKZKiV0j7W1ONysrBMEr8cndDh8LpXtbqIBAsPErWVcUlNO+GVpa9hIcCLEHsViYjpCctebm11VmRQJFjF6a05mTOgqJIpWyQvcx45OadwttT5nxylj0U+K1UbCb6Wv2uueimMcjXCxIIIuLhXaiqdUVEkzw0OkcXENaGi5N9gNgE5txqew6L+mGYv31Wfxj6KTm/H3NLZMXqntPNrn7Hx2XMiRTxE1X4SYiekt4zH8UimbLDXzxvbyc11iFkHOGYv31Wfx/kub4igvVnU90rWtY1WNQ6I5xzH++6z+MfRa2sxjEKxr21dbNMHm7g917nvWtL1QXrHpHYtSttbjsul6jUrJcmpNsmfS19TSBwpqiSIO56Ta62zM4ZiawNbjVYGgWA4n5Lmw5VByTO41I6UZyzH++6z/AKg+isVGZMZqnA1GKVMpAsC5/JaLWmtI1HaGNqVvGrRuGUZSTcm5PapEixNanWstsmcyZzHBzXFrhyINitvQZnxig/8AC4hKwdl7hc4HqsSK83TSu6j8pGY2CxqIH974B8rKt3lKzERtLSjwg/NcJxE4ix5afDHUOqrc7Y/WAiXEXtB5iNoaPgtDUVk1Q7VPM+Q/4nXWEZFQZFekdmMY6RO4jqyTIo4ixS9NaczY3VJjmJUbmOpa6eIsFmlr+QWcM4Zh/fNX/H+S5gPVQkSZi3dHUDN+Yf3zV/x/kp/pfmD981f8f5LmBIp4iar8HR0pzfmH981f8f5Kh2b8xfvqs/j/ACXO8RUl6mq/B0dA7OGY/wB91n8f5LAq8w4xVlxqcTqZS4aSXP5jsWrc9Wy5TUR2Y2pW8atG0kqLqguUalNsnX5FpKjFMWZQRYk+iY677h3Udg7VlY9mHMOFYtUUceYqmZsLy0SMkuHfBclQVzqN73NYx5cwts8XtcWuO8dFakmdI8ucblJ6z1T3dF/THMf77rP4x9FbqM0Y5UsDajFqqRoNwHP2uuf1prV6R7JatbRqY6MyaofNK6SV7nvcblzjclWjIscvUa1eZlEREahkiRX6esmp5NcEro3WtdpstfrUh6RaYHSQZrx6CIRw4vVMjbyaH7BXv6YZi/fVZ/H+S5cPVQkTpPWYHRzZqx2eIxzYvVPYebS/YqzBmHFqeXiQYlURvtbU19jZaPiJxFYmIjUMeSvNza6ukOcMxfvqs/jH0VyLNuOPhmM2P1zHhl4wDfWbjYnptc3XLF6pL1jMV+GWoZtbiVZWNDKmqlmaDcB7r79q17nKHPVsuUmWNa1pGqxpDiqCpJVJWLJSUsiKIWREQEREEqVSpQVgqQVbupuqLgcp1K3dLptVzUmpW7pdXaMqCrmgBET3N1CxsbXHYrZkLnEkqzdLpsZUEobK0nkF1+acz4di2DYfS0eHR0stOyz3ttvtyHd133uuH1JqU7jKFQ8N0g7K2X3Vm6aldq3mA5jr8BnfNh83De9ul2wII8CtZWVclXUvmlcXPe4uc47kk8ysW6XURVdLqi6XTYuBykOVq6m6bVe1KdasXU6ldi9rUala1JqTYuFyp1Ki6XTabVXS6oul1BcumpW7qbptVzUmpW7rJw+mdW1sVOwta6V4YC42Fybbnom02tak1LZZkwWbAMWloKiSOSSK13Ruu03F1qbps2vBykPVi6kFXa7X9aa1Z1JqTYvF6jVcqzqS6bGZPTyQQQzP06JmlzLOBNgbG4HLcdVj6lbLyVF02i6HKoPVi6m6bVf1qdasak1JsX9auRRyz6uFG5+hpe7S0mzRzJ7u9YmpVx1EkWrhvc3U0tOkkXB5jwTYqc6xVBcqC66i6bFV0uqbqFEXLqdSt3S6Kuak1K3dLq7RXqRpuVbul1NjLrYo6epfHFOydjTtJHfS7wuAVYDlbul02LocqtSs3S6uxe1prVrUmpNqu61SXK3dLpsVkqklU3S6iBUIoUBERAREQSiIgIiICIiAiIgIiIKmtc71RdQbg2K3mVsWo8IxA1Fdh0VfGY3N4UvK568j/JWnqXtknc5rQ0E3AHRBbuszCMOqcYxWnw+iDTUTu0sD3WHK+59iwl3XkfpPOM8slI2pqeSS/ebNH/mKTOoSekJHkpzSRcMov9T+S5rMeAV+W8QZRYlwhO6MSARP1ixJA6c9l2+a8CztX5qxGpoIK4Ukkx4PDqQ1ukWAsNW3JavIGA1WP51vipkmjw12qo4ry+7mmzWXP+Ie4FYxM95lIn3YVb5PswUWByYrUxQNp44RM9vGu8N2Pq2578lygBJAAuTsAF9AYZi7c1VmbcOY/XTRNFPF3gsc1xHi4H4LyDIc1DSZ2w2XFnMZBHIbuf6rX2IaT3arJEz7kSzqDybZpraUTiijga4XDZ5QxxHh09q0dfgGKYbjEWGV1K6Grlc1sbXG4fqNgQRsRdes51y/m7EsV/SeX8XL6QNaYoIqkx6SBvb9l1zve689zrmPG8UrKalxujZRVmHuNtDSx4Jtve/cDskTMkTMtgfJRmgc2UX+p/JWK3yZ5joKCorKhtG2GCN0jyKi+wFz0XVeRw100+J19dVVE0McTWN4srnAG5ceZ7AvNMSxjEaqrqjJXVJjmkeTGZnabEk2te1kibbOu2sul0W8yfl6TM2YI8PZLwY9JklktctYOdh27ge1ZbZNHdLr0byhZBocuYLDiOHVU7m8VsUkc7gSbg2IIA7OS85SJ2kTsXW4X5O8zYnSNqYqJsMTxqZ5xIIy4dtufvWnytLRQZpwyXFCBRsqGulLhcAdp7r2uvXs8YHmbHKmGvy3jANI2MaYYqkx3d1cHDZ19uZ2WMzomdPH8dwHE8v1Qp8VpXQOcNTHXDmvHaCNit4fJzmIYQcSMdLwBBx7cf09OnVytzt0V7NeMZgxaXD8vZhoY4KmGVgDtBEjy4ab3vY353HVe0GpjOYBge2g4cX6e7Xo/BSbTDGZmHzPSwS1dVDT07DJNM8MY0c3EmwC6bHMg45gWFS4jiApBTxFodon1OuTYWFu9dF5M8AZRYliePYk3+r4QZI49ub231H2D4uW38qtdMfJ/hcdRtPWzMkkb2WaXW9moD2Kzad6hd9Xk+E4bVYxikGH0LA+ondZoJsBtcknoAFtsxZTxjK8dPNiTYQ2dxawxS69wL77LtPJhh8OB5cxHN+ItsGxubAD9wcyP+Z1m+xXs3SS475GcOxWc654pGSSO8XOY78QnNOzfVxGC5crM0Ax4U9slVE0vnE50MaL2bZ29yd77Cy2c3kszTFEXiClkI/ZZUi58LgLpPI5TyRZfx2uhY58zyI4mt5uLWEgD2uCyMkYVm2PNQrsTinoMOEZ4sEs5cx502AALiee9+ikzO0mXmuC5ZxXGcamwqlgDKyBrnSsndo0WIBB253K6H/ZTmm9tFF/qfyWszrjIqc84nW4TUvjje8RiWF5bxA0AE3HMEhdxFV1VB5C3VUlVMaqrvpldIS8a5LCxvfkFZmVmZcHmTJmMZaooqrFBTtjlk4beHNqJNieVu5c5dX6mtq6pobVVc87Wm4EsrnAH2lY6yjfuyTdRddn5PcltzVUVE1XO+GipiGu4dtb3HewJ5bcz4K35RMp0+VcTpWUVQ+Wmqo3Oa2UgvYWkAgkcxuPipvrpNxvTkFtcu4BX5jxB1FhrYzK2MyHiP0gAEDn7Vql6n5Eaa1TjFeWk8OJkYsNzclxA/hCTOoJnUNLJ5K80sYXCKkfbo2pFz7wuNraSpoKyWkrYXw1ELtL43ixaV6RkajzhNnWKrqmYjT0XFc+o851tY5pv6Ia7nzFrclszh9Dmjyz1Di1k1LhsDDKObZJG7AHtAJ/7VOaY7pvThsHyDmTF6VtTT0IigeLsfUSCPUO0A729i12P5bxfL0rGYrSGJsmzJGuDmO8HDr3Lo8855xatzBU0+G101JQ00hjjbA8sLy02LiRubnkOxdNFWT5g8iFfUYw8zTQa9Ez/WcWOGk37d7XTcm5efT5TxWDK0eYHiA0EgaQWy3fYmw9G3aoy1lPFszCodhccRbAWh7pZNAueQG252XeU7vOv/h8mbz4DXD+GYH5roclQx5ZwrAcHkaBXYpxKmYdRZmr4eiPepzSbeI02F1lVjbMJgYHVj5jAG321A2O/Zsd1vHZDxsZhZgv9UdWugNQWtnu1rL23Ntiu2yXgscGf8zY1WWZT4dPM1jjyDnEucfY38VX5MayTHs65gx+YH02tZGD+y0u2b7GsCs2kmXL/wCyjNP9nRf6n8lpm5Nxd+an5ea2nNeyPiOHF9ACwPrW7CF2NbkLPFRXVFQMVjY2WRzwBXSANBJPZsqfIzDLUZnxSuqZHTPhgEZke4uJLndp7mqbnXc21DvJVmlrC7hUbu4VI3+C5d2B4lHj8eCz0zoa98rYhHIbbu5G/Z3r0XA8FztLnttdOK2kojVulkMs3oGPUTpDbm9xtay2FU+mxry3UPmxbI3DYftXtNwXtDja/cXAeKc0m3J/7Kc0nkyiP/1P5LU4jknGcOxygwmobT+d19+C1ktxt1Jtsuzz3gmcMQzXVVGExVho7MbHwqjQ0gNFzbUOt1qfJzR18vlMZHir5n1OHRyl4lkLyx1tNr3PVybk3OnHY9gtZgGKOw+v4XnDWtcRE/UADuN1l0+VcUnytLmBggFBFfUXSWcbEDZtu0q/5QKsVme8XlBu1s5jHgwBvyXa5h/3V5CsMpRs+r4dx26iZD+AV3PQ24OfKuJwZWizBKIG0EttH2npm5IHo27lo16x5Sf92eTfLuFDYu4eof8AJHc/Fy8nVidrE7EuiKqXS6IgXREQEREBERAREQEREBERUEREBERAREQEREBERAXqnkUgELcbxKRvoRRsZfuF3n8AvK1ehq6mCN8cFTNFG/1mskc0O8QDusZjcJMbhvH53zPJK5zMcrQHOJDRJyudgNl6dh89P5O8hw1OKQvmxCvl4k0YOl8j3C5Fz91vPvv2rxAEtILSQRyI6K9UVdVVafOqmafT6vFkc+3hcqTUmNvaPJ9mfAMQx2WhwfL4wuaSEyOe1zTxA0jbbxuuZwTLWA1ufsfwfG3SMlZO51I1svD1AuJIHabEWC86hmmp5BJBLJE8bao3Fp94WTR1dsSZU1hdUEPDn8RxJfboTz7k5ddk09Ry1kDMWBY/FUDGY4MNhk1PMcrvtGDoWEWFxzvyXJ+VLGKPGM3F+HvbLFTQthMrOT3Akmx6gXtdV59zTSY/LB+joZaaFkQY9hkNnHwBttyC4pWI95WI95ev5EqH4b5JMZxF17XlLOy4aGj4leRPcXPJKuCrqW0xphUzCA84hIdB/wAt7KykRoiNC2WA41W4BiseIYc9rZmAtIcLtc08wR2LWoqroM0ZvxbM7ohiD42QRG7IIW6WA9vaT4rn0RNDqfJ/huCYvj7qHHnuY2SP7AiXhgvvyv3i9l2OG+TfMOE5hE2HYuylw5s2oSMkcHFl72LLWJttvsvJVkOrqx0PBdV1Bi5aDM4t911JiUmJes4/XUWYvK7l+joHNnbQuJlkj9IXBLyAetrD2lZD8W0+XpkOqzfNRSEd5Zr/ABsvGoZpaeUSQSvikGwdG4tI9oUmpnNT5wZ5TPe/F1nXftvzU5U5XvtbNRUuK02VKes81NYZZ6l4A1O1knQL8i4k+wd65/yn0E+OZqy7l+kBDnMc42HqNJALj4NaV5J51VOqOOZ5XTbHiF5LtuW/NVuxCudUCc1lRxg3TxOM7Vbsve9u5OXRFdPZ84ZnwDLcdPlupwg4hTxwsJg1ANjA9UEHmdrqqirMPzT5L8ZhwjDfMIYmSMbTgggOADwRbtK8PllknldJNI+SR3N73FxPiSrkFZVU7HMp6maJj/WbHI5oPiAd05TlerYJUz5f8hsuIUr3QVNQ9z45BzBdIGgj2BZmWq2rzt5MsUoKioklxKIOYZAbOd+0y9u2xb7F446rqXUwp3VExgbyiMhLB/lvZKerqaUuNNUTQ6vW4UjmX8bFOU5VlwLbgggjmD0PYvWfKSDhfk3y9hW7S7h6hyvojufi5eTkkuLiSSTckndXairqakNFTUzTBnq8SQut4XOyswswsoiLJW/ytmzE8ryznDjE+OcDiRTNu0kcjtuCsPH8cxDMGJOrcTmEkttLWtFmsb2NHQLWKbFTUGkL1zIU0uB+SXGcYi9GZz5HxuLbi7QGN+JK8jV4VdSKXzYVMwg/suI7R2+reykxtJjboq7ygZprqd0EuKvYxws7gxtjJHiBdbLyTY7S4PmiSOukbFFWRcMSvNg14ddtz0B3F1wqJqDT1TEfJLX1ONzz0uIUzcPmlMge8OL2Am9rAWNr9qs5+xvDMKyxBk/AZRMyOwqZWkECxvYkbFxdubcl5wKyqEHAFVOIeXDErtPuvZWE18mvl7P5K6aPF/J9WYbOCY/PCHC17t9B1vbYrUNzD+lvLhRyxPvSwzGkhty06XAkeLr/AAXm0FZV0zHNpqqeFrjciOVzQfcVajkfFI2SN7mPabhzXEEHtBCnKnK9n8qFbHgGWJ8OpjpqcZqpJZeh0Egu/wDS33qjyT4dO7IeKyU5DJ6yV7I3m4AIZpBv4krx6oqaipcHVM8szgLAySF5A7NyszDcbxLDLCiraiEC9gyVwAvz2vZOXpo5emnZVXk5zfBDJK6rZwo2Fziax3IC5W28mLjhfk8zBjIu13pljrfcj2+Ll5pNi+JTatdfVFrhYtM77EeF1jsq6llM6nZUTNgdziEhDT4i9k1JqXsPkzx6szRheLYPi9ZLNVFl2S3s8McNJsR2Gx9q1fkewuelzdjDaljhJQxcB9xycX2PwaV5jBUT00mummkheRbVG8tNvEK4yvrI5JHx1lQ18u8jmzOBf4m+/tTl+DldFiuecxS4rVPpsZq4oDM/hsY+wa3UbD3Lb+SjG4KfOdVJilQBPXxFrZpXetJqDrE9psvPUV5YXXR6vW+Seuq8xVFTJiMDcOmmdK59ncTSTci1rX353VnP+KUWNY5geWcIe2anppmRvdGdTdRs0NB62aD7SvN3V9Y6DgOqpzFa2gyuLfdeyswyvglbJE4sew3a5psQe4hNJp7h5S8o4xmeroP0WIDBSxvB4kmk6iR0t2ALyXMuW8QyzWQ0uJ8ISyx8Rojfq2vbfbuU1+aMZr2QtnxKqIhZoZplLbD2Wv4ndaqeonqXh9TNJM8CwdI8uNuy5SImFiJhaREVUREVBERAREQEREBERAREQEREBEXSZVylW5mM4ojGOC3U4vdYXPIeJU7Dm0V6rgdTVL4XizmEtI7wrKoIiICIiAiIgIiIJHPdZFUKYNi82dI4mMGTW0Cz+oFjuOW6xkQEREBERAREQEREBERARFvcu5XxHMJmGHRcTgt1Pu4ADsG/U9AoNEiu1MLqed0UgIc02IPQq0qOxyLT5bmdVf0jmdG0RfZWJAJ68uvYORXLVwiFXIICTHqOknnborAcRyJCjmpoERFQREQEREBZNIKYuf506RrdDtPDaCS63og3PK/NYyIMikmjp6tkskDJ2NdcxPJ0uHYbWKqpqiOGZz5KdkzS1zQ15NgSLA7HmOY8FioglxuVCIgIiICIiAiIgIiICIiAiIgIiICIiAiIgIiICIiAiIgIiICIiAiKbHsQQiIgIpRFQs/DcWrcMLzRVEkBe0scY3FtweYWCiCqSR0jy5x3KoUoghFKIIRSiCY2OkdpaLlVSwvhdpkaWkdCFfwytfh9fDVxaTJC8PbqFxcG4uFk5gxifHcVmr6oME0pBcGN0jlbl7FBq0UoqIRSiCEUoghFKIKmxyOF2xvI7Q0lDFKBcxvA7S0r2rL87cA8m1NVyMLhDTGdzAbai4k2+IVnB8/Ybik0VNNBNBNNII2NdZ7TftPTfbkuR/1DLabTjx7is99t/lVjW57vGEXoXlSwSkopKTEKOJkLqhzo5WMFg4gXDrdvO65LLWEPxzHqahbcMc7VK4fssHrH5e1e3FxVMuDzu0NdqTFuVrRFIRcRvIPUNKoX0ZBVU8dccNh9F0EDJNA5NYSWtHwXgmYaTzLMWIU1rCOoeB4XuPgV5+D478VaazXWurLJj5I3tgNa5xs1rnHuF1tcHx7EsCdL5hUSU75G6H6drj2rtfJBTkDFKrt4cQPvJ+S43OFT55m/FJr3HnDmg9zfRH4LdTiefiLYdfT7sZpqkW+WqkfJUTFxDnOO5sLlUOa5rrOaQewiy7vySU+vHq2p6Q0+kHvc4fIKMx3xXytw019TWTwxextnH5rGeL1nti19Mb2sY/TEuIbTyuIAjeL8rtIVMsT4naXtIPYV675RsamwqbBpactMsdQ6cB4uLtFhcf5ivPvO5syZxp5qhrRLWVbC8MbYbkXsPBZ8PxPnYPOmNd/+EtTlvytE6N7RdzHAdpaQgjeW6gxxHaGmy9V8rtUW4RQ0wd+tqC8jua3/AO5Z0ROEeSS9y1ww8n/M/wD/ACXljxGZxUycv1TrTPyvVMb7PGkU2RdVpACTYAknoFUYpALmN4A7WldBkCm85zrhw6RvMp/ytJ/Gy9sm0VcdTRl1yY9DwexwIC5fGeIfhskU5d+7djxc8bfOCqax7x6DHO8Gkqp0L21Bg0kyNfo0gbk3tb3r3bKuGR5fwWjw4m1TKDJLb9p9ru9g2C28ZxkcLSJ1uZY48fPLwdzHM9Zrm+IIVK7nysVJlzNT097iCmHvcSfosDyfYJ+l8xMkmbqpaO0sl+Tj+y337+xZ14mPw3n3jXTaTT18sOYMUgFzG8DtLSqF9EPmhxSDE6Fji4x6qeXf9pzL/wDqXzy5hY8sds5p0nxC18Fxk8VzRNdTGv8AlcmPk0pWWMNrzFxRQ1RjtfXwXW99l6VkLAqHDcvf0gxGNr5nMdK1zm6uFGL8h2m17+Cog8qMUmIMjkw18dK5wHE413tHaRa3sutduNyWvauCnNFe87ZRjiIibTp5bZbily7iNVg0+KQ07nUkBAkf2E93M8xy7V1nlOgweeCDEMPqKV9WZOHKIJGkvba4cQOotz71dw/ylU9Fh9LSNwmVwgibGDxxvYW7Fsjist8VcmPHvfeO2mPlxFtTLzowygkcKT+AqDFIASY3gDqWle+5gxwYHgRxGaF8huxvCD7G7ul+7def5g8obMXwKqw+KgkhdUNDdbpg4AXBO1u5aeH47Pn61x9N63tlbHWveXBNjkcLtjeR2hpKcGX+yk/gK93yNSSQZOwyCIfaPh4libAlxLvmudrPKWyjqpKeTCpS+Nxa61QCLg27Erx2bJa0Yse4iddycdY1uXlLo3strY5t+0WU8KU8on/wFdRmfMP9LcUoI46UwNaREGudqJLnC+69PzRmGLLGGwTOgdPrkETWNfp2A5/D4rPLxmTFyV5PVb22lccTud9IeDuY9gu9jmjvBCpXteXM20GappqGWidHI2Mv4c1pGvbyP4rzfPeE0+D5omp6NuiCRjZWM+5e9x4XBWfD8ZbJlnDkpy27lscRXmidw5xFKLoNSEUoghFKIIRSiCEUoghFKWQQiyBRzmjNXw3cAP4Zkttqte3jbdWEEIpRBCyZalslJFCIYmmMu+0a2zn3P7R626LHRBCKuNoc8AuDQTzPREFKIiAiIgIiICIiAiIgIiILkEYlmYwuazU4DU42AueZ7lNTEIZ5Iw9kgY4t1sN2useYPYrV7ck580BERAREQFLWl7gxu7nGw8SoWzyzTeeZmw2ntcPqWX8Abn4BY3ty0m0+yxG509nxrBJcRyocHppmwExxx63NLgA221h4Lncv+T+LB8SjxHEcQZN5sdbWhmhoI6uJPRU+VbEp6Wmw6ClqJIXyPfI4xvLSQAB07ytjkitbmDJbqStcZXxh1NMXG5c0jYn2H4L5Wv4jHwnmRbVbT16dXsnlm+tdYcV5RsxQYziUNNQvElLSA/aDk955kdwta/iup8muEMwvAJcXq7MfVN1Bzv2IW/Xc+5cFhGXJ63NwwWUEcKVwnd2Madz7Ra3iF6lmnNNJlaOkgFKZ3yNOmFjwzQwbA8j4exezi/TipwmDrvr/AK/9sKdZm9nNZHxp+K+UHFKmS4bVwnhtPRrXDSPctB5TKXzfOU7wLNqImSjxtY/guvwbyiQYnjFLQfox8HnEgYJDMCGk92lavyvU1psMrAObXxOPgQ4fiUwWvTjqxavLuNa3vt/+FtTj6Ttu/JfAKbJ5qH2aJp3yFx2Fm2F/gVhzZayRNM+V+KNL5HFzj5+3ck3PRZzL4T5Jb+q4Yff/ADSf/kvG7DlZOGw34jLly1vNevsl7RSsRMPeMq4PguGRTvwOYzRzuAkfxhILt6XHLmuBykf0n5UqisPpNbJPMD72j8QuqyWBhnk2FUfRJjmqD8bfABcf5K6qKHNMkczgJKmncxhPV1wbe2x9y1Y62ivEW3uY6bZTMemF7yr1XEzDTUwO0FMCfFxJ/ABazydU/nGdaI2uIQ+U+xpt8SF0ufMn4tiePHEMNjbURysa1zNYa5hAt16LZ5FypJl5s+I4pJG2pfHp0h12xM5kl3bsPct8cVhx8BFK2661r7yx5LTl3LS+VWOeqxfD4o43mJjNGvSdOt52F+2wBW98pMjaLI7aRhtxJIoQO5u//pC5J+IDMnlNpnQuc6kdVMDBfYsYOdu+xPtXX+UTBcUx2moYcMhbI2N73yapA3ewA5+1arRXFfh8d51rrKxu0WmHjaLpKvI+P0dJNVVFLE2GFhe93HabAC5XNrv48uPLG6Tt5prMd3deSam4mYauoI2hprA97nAfgCu3wfEBNnnMFLq/VMg0jwBB+LlofJDTacNxGpI/WTNjB7mi/wD6lq8oYnxPKjWyF3o1rpmD2G7f/KuBxVPPzZ5/bWP/ABL1UnlrX7szAMvNm8puKzyMvT0FQZGgjYvdu0ey5PsC6bB68Ytm/FJYnaqfD4m0sZHIvJJefe0D2KjNVfDlrA8QrKcgVldL9meustDb+DQLrX+SqAQ5YqKp/Oapc4k9Q0AfVebLa2bDOe3xFY/8so9NuX/bgM9VHnWdMSeDcMkEY/ygD5L0nL1JFk/I76qrbafhmonHUvI9Fn4D3riMl4X/AEhzlNXTt1U0ErqiQnk5xcS0e/f2Lts0Z5psBxQUPmbquUMD5C2QNDCeQ5He2/tXs4ubX5OExxvURMsKajd5a3yVV0lUMZ84cXTPnbO4nqXXv8QuAzVS+ZZqxOnAsG1Di0dx9IfivUMsZ4hx/FvMG4e+mcY3PDzKHXt0sAFymfqSmi8odLJWD+qVQidNvb0QdLt/ALLhclqcZfnry7jeu/ZLxE441LaZKznhjMEhwnF3iB0LeG18jbxyM7D2He2+yz6rImXMXidPhM/A1bh1NKJIx/lPL3hYOavJ/CaKKTLdMOMxx4kbpidbSNrFxt/7qzkLKeNYbjja+uaaSBjXAx6wTLcWAIHTrv2LTa2HltxGDJNZ+P8A0yiLbito24nMOB1OAYo6jqtLttUcjeT2nqPorOCU3nmO0FNa/FqGNPhqF10/lSxCGszJFTwODvM4tEhH3ibkezZYPk6pvOM60RIuIQ+U+xpt8SF1q5rzwfm376aJrHPqHYeVyo04RQ0zT+tqC8jua3/7l5UGOc4MaPScbDxK7/yqVpZmHD4mWJp4eJYi4uXdR19VctgTHYpm6ga9rbzVbXPDWho9bUbAbAc9lq8P/K4OLT95ZZeuTT2mtjoqTAoqSurPM4BGyHiCbhHYcg72Lkn5byLI+7sVbc//AM9v0Wy8oeD4njlDR0+GQtkDJXSSapA3pYc/Ergz5P8AMYFzRxf9dq5fB1pOPmnNyzM9tw3ZN7+nazlelgqPKDSQ0oJpmVbnsub+gy5G/XkF6VnTLFRmVlIyGrjp2U5c5wfGXaibdnguH8ldNxM1yzEbU9O437yQ36qvyh4zWwZxfHR1c0TaaOMaWSEN1W1bj2herPXJl42tcVtTWvdhXUY5mfd1eXcuYfkyCoxHEMQY6RzNBlcNDWt52aOZJsvMs0Yv+nMwVNc1pbE4hsTTzDBsPb19q9TzFDHmnIBqYGgyOhbUxAdHtG4/8wXiqz8NjzLXzZJ3ftP2TL0iKx2ERF2nnEUsaXODR1W6xHLOJ4dhVPiFVTPjpqgXjeev07d+abGkREQEREBERARVMGp4BW9xzBKbDcMw+phxGCqfVxa3xxHeI7bO9/wKbNtG0vd6Ld+5VxwF0zGPLWBxA1ONgL9T3LKwSqgo8Vp56qBs8Mbw58TjYPAPJbjPGNYdjWL+c4XRili0BpFgC4jqQNh2bdib6o5yoiEM74w9kgY4t1sN2useYPYrSXuiKK6IJCzXpOntVpb6HMk8WV5cDEUJgllEpeWemCLcj7E2NCiHmiAiIgIiICIiAiIgIiICIiAiIgIiICIiAsrDa+pwyviraN4ZPFcsc5ocBcW5HxWKikxFo1I2WNY5iGOTRS4lM2V8TS1mlgbYE36KrBcfxPAzMcMnEXGADw5geDblsfFatFh5WPk5OWNfC80723sGbcZp8TqcQhnhbVVLWtlk83Z6QHLa2y1+LYpWYxXGrxCbizFobcNDQAOQAGwWEiVw4625orG1m0yu0tRLS1UVTA7TLC8PY617EG4W0xrM2LY5TMgxKdksbH62hsTWkG1uYC0yrjifJ6gurOOlrRaY6wm5iNNzX5rxnEMKOHVVSx1KQ1uhsLW7N5bgX6BaNXHwSMYHOaQ0mwNtiVbSmOmONVjRMzPdvDmvGf0L+ifOWCi4XB0CFoOnsva60rHuje17HFr2m7XNNiD2gqlErjpTfLGtkzMuspPKFmGmhEbp4aiwsHTRXd7wRda7Gc1YzjUZiras8A84YmhjD4gc/atIi1V4XBW3NFI3/hZvaY1tl4ZiNVhVfHW0T2snjvpc5gda4sdit9/tAzL/AH2L/TM+i5ZFnfBiyTu9YmSLTHaXQ12dMfr6GakqqtjoZm6XgQMaSPEBc8i6DLlHg1VBWnF619K6OEupw1mrW/sP8+1WmOmKNUjX+EtaZ7rWE5qxjB6E0mH1DIoS4usYWuNzz3IutbQ11RQV8VbSyaKiJ2tjiAbHwPirMoAkNuSoSMWONzEd+/3Ny2eNY9iWOPhdidQJeCCGBrAwC/PYLJoM14zh2FjDqSpZHTAOGngtJ9K99yL9Vo0U8nFyxTljULzTve25wbM+K4HSvp8Nmjije7W68LXEm1uZC1tbVz11bNV1UhknmcXvcepKsLosqZUrMzSzR0RjaYWanGR1h2AeJKsY6VtN4jUz7pNp11ajC8RqsJr462hkEc8YIa4tDhuLHYq/jWO4hjksUmJSslfE0tYWxtZYE36c1iVtM+kq5IJBZ8bi1w7CDYqwrOOk259dfk3OtOjwnOuO4VTtp4alssDBZrJ2a9I7Aedu66vV+fswVsLohUx07XCx83j0n37kexcsi1TwmCbc00jf+GXPbWtpJJJJJJPMlZ2D4vW4LWOqsOkbHM5hYXOYH7Eg8j4LARb7VraOW0dGMTpm4tilZjFc6sxCQSTloaXBoaLDlsFRhtfU4ZXxVtG8MniJLHOaHAXFuR8ViopyV5eTXQ3O9up/2gZl/vsX+nZ9FD8/ZkexzHVsdnAg2p2Dn7Fy6LT+E4f9kfwy57fLZ4JjuI4E+V+GStidM0NeXRtfcDlzWLiFbUYjXzVlY/XPMdT3AAXPLkOSycAgoajFoIsTndBSOeBLK0XLR2qnHIaODFZ48OmM9K15EUjhYub0NltjHSL80R1+WPNPZm4Vm7G8JoG0dDVMZTsJLWuha61+e5C0b3F73ONgXEk2FgoRK46UmZrGpkmZkREWaJY7S4OHRbzEs04niWEU+HVVQ59NTj0GkDssLnrYbC/JaJEBERARZDqSZlGyqcwiGRxY11xuRYkfELHQEREAbFVOe5wsSqUQX4aSeeCaaKNzo4Gh0jgNmAmwJ9psrB5qoOIFgVSgK9Sw+cVMcOtketwbrkdpa2/UnoFZQG3JBXKzhyObcGxtcG4PgqEJvzRAREQEREUREQEREBERAREQERVMOl4J7UFRhkDdRabK2u1xXM+G1eS6PCYcNjiqoDd04tv2kdbnrdcUeaQkCIiKIiICIiAiIgIiycPpxVVkcJc1mtwbqcbAXPMnsQYy3eWMwT5erzV00UMkhjcy0rNQsVsM75VblmogibVx1PFj13aLEeI7Ow9VyidJhO8Muqrpqhgic93CDy9sd/Ra48yB0vYe5YiLcYfl6vxDCavEaaLVTUYBmdqA037uqHZp0UuGlxHYoRRERAREQFkupnMomVHEj0vcWhgeNQtbct5gb7HrusZSCeROyCEWTPFAynhdFMXyPaTIzQRoN9hfrtusZAREQFnYbi1bhj3PoaiSB7mlpdG4tJB5hYKIK5ZHSvLnG5KoREBERAREQEREBERABI5FCSeaIgkAuNhuVU+J7BdzbBV0kjYqlj3tDmg3IPVdXnbMmHY7HRigw5lGYItLtNt+7boOnXdEcciIiiIiAiIgnUbWUIiAiIgIiICIiAiIgIiICKQCeiIIREQEREBERAREQF0eTcDdjuJOpI2ROe6J5bxZCwNNtjccyOxEUnpCT2aSupzTVUkTrXaSDY3WOiKkCIiKIiICIiAiIgIiICqY4sddpsURBcmqJZ7cV5dbtK6jIeHYHiFdKzHqrzeJsZLDq0hzvHptv3oik9mM9nO4rHBFiEzKV5kha8hjiLFwvsbdFTBX1MFPJBFM9kUoAexriA63K46oiqsYm5uoREUREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQEREBERAREQZEFUYYJogyNwmaGkuYCW2N/RPQ7dOiIiD//Z",
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAAAAQUBAQEAAAAAAAAAAAAAAAEDBAUGAgcI/8QAUhAAAQMCBAMEBwYBBwoEBAcAAQACAwQRBQYSIRMxQSJRYXEHFDKBkaHBI0JSsdHhFSQzVWKSlPAWFyVTVHKCk7LxQ6LC0jVj4vI0REVWc3Sj/8QAGgEBAAMBAQEAAAAAAAAAAAAAAAECAwQFBv/EADQRAAICAQQABQEHBAEFAQAAAAABAhEDBBIhMQUTIkFRYRQjMnGBkbFCUqHBYiQl0eHwM//aAAwDAQACEQMRAD8A8fYbOCuXSRVEGkEiNpBO1tO3Id5KpBzUoVDxw9IAazcDvPeVVownHcd17JQQXs0NtZre4dyhKVV1RnAGkNAJNh3lRURaFpcghCFJYEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgLDDI2mTivIDGb3PepFfZ9EHa2vIeblviqyN0hYWNJ08yAl1SFhaCdPMjoorkxcLlusZKEFCk2BAQgICyjlgkpY45HlhZfkL3TFbO2V4DPYaNIunaOhMzOI94ZHe1z1UergNPLpJB2uCOqqqsxjt3UmR0IQrGwIQhACEIQDkLNcjW3tc2up9RDFHFpLXA72d3lQacsEg4gu3rZTZ6iNtOY2uLyRbfoofZlO9yorTzTkMLpnhrAXOJsAAmzzV1lwvireO2EytiaS4DmB3o3SLZJbItkaswmqpIWSTROa1w6jl4FV1t1ssfaW4c6SGeThOIY+N/fa/NY481EXaM9PkeSNs0eAQtGHYhO5oOmHS24vYlORRNhy3WSuaNUkjWNJG46mygYPivqUcsUkLZoZQNbCbcvFdYri5qoGU8MLYIGG4Y03ue8lVp2c8oZHka9rKZ/tFcoPNC0O8EIQgBCEIAQhCAEIQgBCEIBWOLSCOiVzyWgdy7p2B8rQRtfdcygB7rbC6EcXRwhCEJBCEICXRMFzIbWHK/euqwXjjJIJ5EhRQ9+nTfs9yVzn6Q0nYdFFclNvqsb6ru3Y8brhdhwtYhSXYOFmBcJXOukQAhCEAIQhAOQtDpACeZWgnpKenpSHQOdGf/ABGm55c1Q0r2Mna6RupoO471dSV9NDSlsBe4uaQGnkL96pKzmzbnJUUL9nFcpXm5SK50oEIQgBCEIAQhCAEIQgCxtdFtrrv/AMPzKH7NAQizhCEISCEIQAhCEAIQhACEIQAhCEBZYYNMc8n4Yz813E3h4dUP/EQ0KHSVT6ckssQRYgjYrqprJJ2hps1o5NaLBVp2YOEnL6EV3NIjqhWNwQOaEBAaDDw8UoALJIyCSD90qqxHhiqeIT2Adly1kwgLwHcMmxPS64khkEbZHNIa7ke9VS5MYwqTdjKEIVjYEIQgBCEIDpjS5wA5lSpaRzA2xDiTpsO9RWEtcCOYVmyQuexkj/tHbE/hH6qGZybXRXSsEby3UHW5kKRQVk1JKJIHlrvDqElbGyNzdAIJFy0m9lZZYgbJiGuRoc2NjnkEXGwUN8FckksbbIeI4pU1rvtnktB2b0Crk/V7yuNuZumApReEUo8I0eXMNp6plTNVte6OGPVZjrEm6dx3C6SHDYaylbJHxHlpjkNz5hGCYtFh2EVHDl01T3t0i19hz8FxmfE4cQMEsMxceHZ8e/Yd1WfO44fvXqPoZo80IPNC1PRBCEIAQhCAEIQgBCEIAQhCAeppGxyandySYxn2NV/FcxRmR4a3mVKfSt4b9EmpzOYsoKNpMhIQRYoUlwQhCAm0rQyF8pAJGwv3rqrs6njeQA835DmmIKgxsc0tDmnoVzUTOldvsBsAOiiuTPa91jKfhiDm6nXtfomFJhIDbh1j1upZaXQzK1od2TcLhOTODpCW8k2hK6BCEISCEIQHcTNbw0cybBWFbh4p6WOXjB5cSLNG3xVfGbPCtMTkaKSkia4HTHc2PUqr7MpuW5JFQhKkVjUEIQgBCEIAQhCAEIQgOmkjYJHXJ3UinDdPTV4puf2t22PVLKp8jSEIQsCEIQAhCEAIQhACEIQAhCEBZYZBHIJnyNDmsjJse9dQU8fqNTK9oJaAGk9Cm8Pq2QCRkrS5kgsbcwu6usiNNwKdjmsJ1OLjuSqu7OeW9yorXAXSJSkVjoBdNHaXKUGxQF+wU7MLgZOXt1kuGkApjF+Gynpoo76Q0uF+e6r3TyysY1xu1gs3wC5qJ5JiDKbkCw8lVLk5442pXYwhCFY6AQhKgEQnOHtz3XCCwHNP+rzcDjaDo/EkpITNO1g5uKv5owaaaJunQ2OzQDc7KrdGOTJtaRmiSTurfBcSZQcXXDxRIzQRq02CqX+0rjLlBHXYg2OYHhhpc6xsbAJKq5Gbb5b3dEbE56edzTTU3AAG/bLrquWsxDC6F2EzVVMyWIxOAtI64dfuWVcLOISLTXBGCcZx9PsJc2RclIhWNwQhCAEIQgBCEIAQhCAEIQgBCEICTRPaydpcbDv7k+9zIYpAHhzn7bdAocTHSPDW8ybBOCnkdNwgO1e3NQzOSV8sYO5SLpzdLiD0XKk0BCEICbQQxSyBslyTyAUeoa0TODBZoOyeoZWQy6332Bt5qM83ddR7lEnuOU/FA57NQIA5blMjmp8WgU8bX37R6IyZulwQ5YnRus5NqRVuJlLbWDdgo6lEx5QIQhCQQhCA6YC51grT+D1ZpTMYzyuG9SO9QqGN0lVGxgBcXbAnqtZUAzUr5HCSmmYHOLgdrjZUk6ZzZsrhJJGMcLGy5XcvtlcK50oEIQgBCEIAQhCAEISoB6OVoZYtvZNyP1uunWQ3p9e5N7BEkQZC1xvqJUFLVkdCEKS4IQhACEIQAhCEAIQhACEJUBNw+kFSZNTi1rGFxIUN4sVcYRoNJUtMjGPe0NGt1lX1sPBl08Rj9r3YbhVT5MYzbm0yKhCFY2BK0XKRKDY3QF7TsZR4fFMI2vllJsXC4ACjY5HHHUjQ0N1MDnAdCuqfE2tpmRywNl4fsEm1lAq6h9TM6SQ9pxVEnZzQhLfbI6EJVc6REo5oRZAOn2d7Jo804Inlt7GybI3QhDsE0kL9UTtJta6cZNLGS5jrEixXeGRCStiafxC6vKpumGd1Q2PhWIjsBe/RVbpmGTIoyqjLk7q/y5Xw0HrMsj9MnCIj2vcqhf7SsMGw5+I1jKeNwaXXOo8hYXUyquS2ZRlje7ot8axeOvwmnBmPHYSHstse49yy55laHEMBNPRPqYqmKdkZAfouC34rPOFjZRCq4Kaby1GodCIQhWOkEIQgBCEIAQhCAEIQgBCEIAQhCAm4YAappPS5U2CWB0kj2RkOa0uJLrqpjc8HsEgnbZOESxtPtNB2PS6q0YyhufY1IbuXCU80isbAhCXqgJNJSunJNw1rRdzjyC7q6Pgsa9rw9juRCk0NpKGWJrmiQuBsTa4XGISNbBFTtcHFly4jldVt2Yb5OdFauwHlt97BcDcqxiaz1ICR2kOdfldS2aylRAc15Gog271wrCrDWU0TGm4NzeygKVyIu1YiEIQsCEIQHcbi1wLTYjkp89bVzwBkkji0C1r8/NMYfDx6qOP8TgFqontNfJRhjBSsYQW6R0HNUk6OXNkUX1ZjHXvuuU9UACQ6eV9kyrnSnaBCEIAQhCAEIQgBKEiEBLE2iBjWOsetklRKHsYNVyBuuI4XPY5w5NCSaIxO0u5qClKxpIhCkuCEIQAhCEAIQhACEIQAhCEB0HEIJJXKEAIQhACVoubJF03YoC09SjbhMc5B4j5CBvtYLmuo44KKmeAeJI0udv06KbTz0k+HwwzyuidETybfVdRMVqWVMrRECIo2hjb87KiuzljKblT+pV2ShqebGSnmQHuWyRu5pEUM8F22IkiwU5tOe5dinN9grbDJ5kMFhLerXBQXtN1bPjeW2KiyQEdFXY0RDIhqhqPVZxKG6iOhKedXF1G+BzbhztQN+RXMFKZZmsFgXG1ybBW1Vg8UcU7wW9lo03fyPW6zkkmJ5Malz2Zs81rMlM/lM8rQHOZCdIPUlZV7bFSKQTPkDIg4ucbAN5lJK0XzQ8zG43RsMffwsC4czY6eV0lxDEdnDvIWGfu5TsRp6qkk4dVG+N5F7O52UBRFUiumxrHDh2IhCFY6AQhKhIiEqRCAQhCAEIQgBCEIAQhCEk/CWB9bHfobqyqH6qSoIk4wPS3sqoo6h1NLraATa1inp62SSIxhrWNPMNFrqrTs55wlKdkF3NcpTzSKx0AhCEIJNPBLO7TE0uPgm5mOjkLHizmmxCsMFe71prQbM9pw77BQap+uZ7u8kqPczUnvaGU8ZXujazo3kmRzVtRw/wAj1iFsji7qL2CMmclFWyullc8NDvuiwTKnYlHGyUBgDTbtAcgVBUotF2rQIQhCQQhCAeppnQytew2c03BVrU43JLE9rYo43SCz3tG7lWUcXFnYz8RAU7HqeGmxCSKBuljLC17723VXVmMlCU0muSrcbuXKVIrGwIQhACEIQAhCEAJRzSJUBa0j2tp2jW4FzrbBRK6USTmxJA7+i4giklOlgJ8ui4mjdG8h4II71FcmailKxtIhCk0BCEIAQhCAEIQgBCEIAQhCAEIS2QCJbJQF21hKmhZwAu2sJKdZESpUMG42VlEylkSJuF4OamMSyvEcV7XPM99k1W4c6ln4ZLXbXBadiFqcHgkZQtAMcsTgSWnbSe5QMQp4fXHiC2i+ymEW2eYtTJ5Gr4KSOn8FLjpvBWVFh09VJop4nSHw5DzK01DldjNL62TUescfL4rshhcujn1Gux4vxMylNh8tQ/RBE6R3c0XV2zKdUafW50Yk6Rk/Xldau9JhtN/4cEQ91/1Vacy0on0iKQx39vb8l0+Tjj+JnkvXanM7wx4MtWYXJDMGzRmM8gHC1/JVlXTjiusF6fFNSYhCdDo5o+rT093RU1flmKXU+kkMbjvofuPjzCzlp/ePJrg8SSlty8MwlIxsNSx72gtB3uL7J6vrWyUj2BjNT3m/Z6dD5qznwiogqGxTxFhcbB3MH3riowUBkmiVrnMFy2xC454knyeqs+OTUmzHSRm6n4G+aKvYIHaHvOi452J6JyamsTsmoTJSzsliNnsOpptexWUocHoPIpwaJecpBJjUwHJlmD3BZyysa2SSpmfLKdT3m5PeVCcyyzUaVGuBbIKPwNIXRCSyk3ETjQNNyE2nA+zRZQGI8AWsuF28guuFwgBCEIAQhCAEIQgBCEICdhkLZ6yJjhdpO4VpWUsLaWZz6dsVto3A7kqswupjpqniSAkAECylVFdA2lkigDyZPac9Ud2c2RTc+CofzXK6cblDRcq50nKF05uk2SDmgHoJZIiTG4tJFiR3JpxuVb0DAzC6uS25AYPeqmQWcVCZSMk2zkc1PZWaIoWsBGg3PioA3KsqWkidS8aYvHa0jSjoZNqXJEq5WyzOewEBxvYqOptfTNp5Q1riQWg78woSlExacVQIQhCwIQhAT8Jlihr4ZJr6GvBNhdT8YkoKgyzwzSume6+lzLD4qopozLK1o6my0smXYuI6BlYDUNbfQYyBy71R0mcuWUITUm+TKHmhOSs0PI7k2rnUuQQhCAEIQgBCEIAQOaEIC4oCGQaXtc0Ou4OHVRMSD2zaXP1WAsfBJBWSwxlrTt08FHle6Rxc8kk9SqpcmUYNTsbQhCsaghCEAIQhACEIQAhCVAIiy6AXbWXU0Q3RwGrtrCU8yK6kxwX6KyiZSyJEVkRKkRwE9FMipuWymR0/gtYwOWechRU3gpcVP4K4w/BausIMURDD992zfitPQZcpKcB1R9vJ47NHu6rphgcjy9R4hjxdvkzmF4VWVgLaeNxYfacdmjzKv6LLUMRDq13FePuDZo/VXzqmnpIQ15DAB2WtG/wCzOOY/UxTvhg0xgbaubv2WyWPG+eWeX52o1TrHwi8nqaPDYgJHxwt6MaNz7gs/iGZ3uuyiZoH437n3DosxPVOe8vkeXOPMk3JUOSpVZ6hvhcHXg8MhF7p+pllUVsk0hfNI6R3e43TIqN+aqn1PikiqBxBqdZvVczyHqrT0uDTUkhjAkY9zJLEtLTYhWtBmaWMhlY3it/ENnD9VlGYkzijYaRsD1smvWQXmx2vsrY8zT4Zy5NHHIqmj1ShrqOv2hlbJ1LHDf4FM4hg8U8EogtC93dyPmvPKepcHAscQRyIO4WmpsdrqUMFZHxWHkXbO+P6rp82E+JnlZNDkwO8L/QqMSweqpHEzRHR+Nu7fiqmSn8F6bTYhS1Y0h4a8jeKTY/DqoVdl6jqQXRAwSd7fZ+CSwKSuLNcXiTg9uZUzzSWm8FEkp/Ba/EMCq6S5fFrjH32bj9lTyU9+i5JYmuz2sWqjJXF2UD4SEy6MhXUlN4KLJT2WLgd0MyZWFq6Ef2ZdfkpD4bHkuuETAALc+9ZNUbbyCULt7CHELmyg0sSyE41o0gnquXCxsgs5QhCAEIQgBCEIB+mi40zWFwaDzLuQUrE6NlLwwyQv1t1biyhwH7QX23U/GpmyVdmODmtaGgg+Cq7sylu3quirXTPaC5ShWNRX7uK5HNduY5oBItdcIC0pMQbDSGB0DZGl1zckKFVPbJKXMjEbT90Hkp+GUcUkUtRUX4UQGzebieicxOkgbRw1NO0sDyQWk3sQqWrOdShHJSKZvNXlNM1tFE1lQyNwJLr81R9VKZTSOpTMCNAOnnvdWaNMkVJcneJSxy1BdFuOp7z3qCpUlLI2mbO62lxsN91FRFoUlSBCEKSwIQhAWWBhrsTpw8gDiC5JsFqpsSimhxB1OIo6hl9L+r28jz6rDRgl1grH+GVhYDw+cXF5j2e9Ukk2cmbFCUlKTK+Z2qQlNrp4IduuVc610CEIQAhCEAIQhACUc0iUICybG1uFhxaNT37G29gkq2NjoIBpGp13E23SU9YwU4ili1tabt3smKypdO8EgNAFg0dAq1yYJS3ckVCEKxuCEIQAhCEAIQhAKumtukaFIiZcqyRWToI47qVFBfonYIb9FYwU3Kw3W0YWcWXNRFipvBS46eyv8Py5V1ADntEMZ6v5/BaagwajogCI+LJ+OQX+A5BdcNO2eNqPEsePi7f0Mnh2A1VZZwZw4j99+w9w6rT0GAUdIQ5448nQvGw9y7rscoqTUOJxZB91m/z5LM4hmGrqSWtfwY/wxm3xK2+7x/VnBer1fXpiaqvxejoQWySB0g5Rs3Pv7lmsRzJUz3ZB9hH/VPaPv8A0WekqPFRJKnfmsZ52zu0/huOHLVsvI8YqIYXMbId+RPRVNVVvkeXOcSTuSeqn4VVUopyJNLpC4gsLLl4tsB3bqLWwPio5GwxF5H89KBcN/qg+HUrieTk7scIxnVFVJUeKjPmJ6pmR51JouVXKz1I4kh10qRryTsmbp2mGqdg7yFRs1cUkTJIXRStZe5IHzSy3glLNV7KR6y11dw9EZAdbURuq6rl11Dz3uKiMmYRTk+SxpKrRK13OxB3WniqhUCI6A1z3ExsJvcnm4+AWFieb7KxZW1DZhNrOsWsR0Wm458+mUujQVZMT2v4ok1jUHe9WOHZiqqazJDx4vwvO48isjLiEs79Ur7nknIqldGPK4nJk0inGpqz1CgxqjrbND+FIfuP2v5Hqua/A6Osu7TwZfxMHPzC88jqPFXWH49WUlgJOJGPuSbj3dy7I5lJVNHkZPD54nuwSo7xHL9VS3c1vGiH3mDl5hUclP4Lf0OP0VVpD3cCQ/dfy9xT9dhNHXNvJGGvPKRmx/dJYYy5iyIa/Jhe3PGvqeXS03goz6Z2kuA2C2tflqqh1PhAnjH4fa+Cp307WQkSNIudx1XJkxOPZ7GHWRmri7MvJA4N1W25XUZzbFaCtia2FoaDYm+6ppWWK5nE9PFl3IavYCxCbeQSbJwROcLjl4pt7S11jzWZ0KjlCEISCEIQAhCEAt7IJukQgBOwM1PF+Q5ppdtc4AgHY80DJE4vFc22PRReq71ODSL7FcIiIqi5w2spxRS01SXNa4hwc0XsmcUrY5mxwwAiGIWGrmT1K5wvDjXPtxGxi9rnqT0AUWth4FQ+MO1aXEX71VJWYKMPMfyMt9pXkUsUGFwiWISCRxdYmyohzT9pXRB3aLG7X6BS1ZpkhuossWez1SmYxgYC0u035XVMnpGymMOeHFvIE8kwiVInHHaqBCEKS4IQhATsKY19dEHOY0ahu8Xb71v62aGGmqnB9IDGwR2MfI/hPh3BebwucyQOYbOBuFOmqKyWJ4kkeWyO1uv1Pes5RtnFqMPmTTsgznVKSml06+o3SLQ7FwhEJUISIhKhAIu2gaSSuV01wAIPJCGFuwT4rldOdcWA2SDmgLfC6GOWHjyhzgHW0t+qh4hHCyUcAktIuQRuD3Kww2Wnjg1CZ0TwDqvuD3FQcUqGVFU58Y25efiqK7OeDk8jvogpEqFc6REJUIBEJUIBEqEIDtg3U6nZeyhx81YUo3C0h2YZXwXmCULKyuhp5H8NshtqAuvQaHCqKgAdFENYH8483P7LDYI/hYjTPBAtI3n5rd4wziYVUCxNm3AHgV6mBJRbrk+S8SnN5Yw3UmR67HKamu2I8eQdGnYe9ZjEsaq6tpa+TRH+Bmw9/eos77AqrqJrXVMmWTOnS6LHB2lbO5Z7dVDlqPFRppyor5brjlM9rHgJMk6jPmKZc8lcE3KxcjrjjSLGkrzTMeWN+1cLNff2R1sO/wAVLGNBmHiARfaBjmB+razjvt3rrL+FR1jpJaq4p4m3cQbEk8go2PUDaLEpYYwdDT2b77LJtN0Y/dTybPcqnm7iVzYp0MXYjPcrHYMWQAVI4R7kscJc8ADcoQ2cx000kbnsYS1vM9yYIIO61UVOImMhBbp0nVvuSfBZqdumQjuKhOzLHk3tk3AoRNidOwi4LxdauuBZTVbqxkIgIIiAA1X6clkcKrfUatswZrLb2F7KU7E3uw6WlfHqD3amuv7JVWm2c+bFOeRNdFa91nmy7ZIQmtJJuug0rVOjrceCZHMQpUdR4qsFwu2vIV1MwnhTLyKov1Vxh2MVVJtFLdn4H7tWSimII3VjTzcl0QyNPg8/Pp1JU1Z6HQY9T1ADZxwJD1O7T7+il1mH0eIMvNG13c9psfiFhYH3AW3y+0MwiM2ILyXb+f7Luxz38SPnNVp1p/vMbow2YaFtFWup45TI1rQdxYi/RZmoZYlbbMV5MTqi0ajqsSOgA5LH1Y3K4MqVuj6PQzbgr7IkjCWMDeSjzkGQ2XchcB1so55rjo9aCEQlQhoIhKhAIhKhAIhKhAIpdE0F5JtsOqip+CURhwLbg7c0ZWVtD1QPsAXaSSebVCT802tgaGhrRvZMIhFUi5y65ra8PcQBG1ztz4Ksqn8SVzu83XdLTTVD9ELC42Jt4DmiopZYWRvkaQ2QXae8KvuUSisjd8kYDdXYZpwOMD/xJbn3KkVhSYjPTxaGEFnOzm3spaGVNpUSMSHCw+khOx0l5HmqdP1VTJUSF8rruKYRKkTji4xpiISoUmgiEqEBOwmHj10Uf4ngfNeh1L/tqtvFjniZGf5MGi+w8V53hdWaKtinDA8xu1Bp5FXdTmOR0UvBpYYZJQQ+Rty43581nNNs87VYp5JqujOVNuKbJpdSO1OuuVoeguECEIQkEIQgBdsZqa53cFwn4i0xuaSAT3oyGcaPsy7xsm+qekIEYYDfe5TTfaCBFlR4e6enMxlZGwO03fdR66jfSyBryDcXBB2IV9RMcMJhDIGzanFxDuQVXjr2mtIa/UAALX2HgqJts5ceSUslexVIQhXOsEIQgBCEIAQhCAdj5qwpeYVbGd1YUx3C0h2c+VcF9Ru0lru43XpMwE1E++wfGeXiF5jSnYL0rCn8TC6VwFgYwPht9F6mnfaPk/FVW2Xwzz2pd2VTVTtyrvEmcOpmZe+l7hf3qhquZXJkPb01Pkr5XbpklOS80yuRnrRXALpntC65XTRc7Kpc19Ni1FRYXDSxRtqC8a5bktGru8VEzFVU9dVRzU7r6oxrFjse5NYVgslXAZ3yxwwg6dch2J7gnK3CpaGp4MtjsCC3kR3rNJWcOOGJZeHyVkcF+ilMpSein0lGXkANJJNgB1W9h9HGLmNhJpWki5BkNx/5Vod9HmxpD3LkQuieHM2cORXqDvRxipGz6T/mH/2qNUejjF4oZJS6lLWNLiGyG5t3dlCGuDzN7pWy8QOOu97qBMHOcXO3J3K21dhrZKptnRgCw03sVnMZYPXZdIAANtlVMxhNN8Ii4TSiqr4YnDZ7wD5LT1WD0IgqbQSwcIHTI59w491iqXL00NNiUctQ7Sxlze197bK/nr6b1OeNtRJUvmFgHNIDPHdVldnNm8x5Uo9GU4FnWsuxTnuV5g+ET4vicNFShvGmJDdZsNgTufctcPRhjdvbov8Amu/9q0O9I8zdCR0TL2WXpVb6NsZpqSaokkohHEwvdaV3IC5+6sDPF1spDRBaSCp1M43CiFtnKVTjcLSBy5kqLmmdsF6LhjRHhtM0dI2nf4rzmkbqLW95svSp7Q0ErjvojPvsF6en92fKeKcuMV7swFfVEyzO0i7nucN+Vys3VG7ir6sY1tI1x9olZ6pPaK4sjPc0qXsM1W1PG3v3UAqY+oNgC1psLbhRDzXIetBNLkRCEIXBCEIAQhCAEIQgBSaKJssh1i7QCSoyl0szYWSG9nEWajKSuuDueGP1YyMa5pBtYnmoPVTaqoE0UfaOocwoShCF1yavLTY2UlRK50ANrXk5i+2/gU1mmRgMMLOD2G76BuPDyVHBUTMidHG4hjiC4d9uS5qpZp5HSTOLnu5k9VXbzZzrC/O3tkfqr7BWUz4peJCHuYxzi524HdYKhVhRVraelqGaSXyt0gjorS6NssXKNIhzW17JtdPN3XXKk0QIQhCQQgIQEvD4ePVRx29pwHxK3lTgmHMdPHJQuhgjYT6zxDzt0B5rF4HUQ02JwS1BIjY8OdYXOy1NTj1BGKqWGWeeSdrmhj22Y26ynd8Hm6vzXkShZiKhobKQE0nJnankptanoroEIQhIIQhAC7ZG5zXEcgLlcKXAL08gbuTbZGVk6Qxw3Fhf0C46qVKOHTBp2cTeyit3ciCdkpjZ+AZGh/DBsSOQTb4ZeEJXMOgm2q211f0zKduBxtqHuYJJC67W3vZNYwIosNpYoSSw3eCRYqm7k51muVJe5nkIPNCudQIQhACEIQAhCEB0zmp1OdwoLeamQHdXj2ZZFwXdKdgvQstycTBYxvdjnN387/Vec0h5LeZRk1UM0eq+mQG3mP2XpaZ+o+X8VjeJv4ZQZjjLMXqQbbu1beIusxVjcrZ5ti04mH2A1xg7dbbLIVY5rHMqkzt0E92OL+hTyjdMKVMN1GPNcTPdh0InoB9oLpoBSIm7qpY3dHTGtwOhZTOZpjLuLdwGknqVzi746mvAiOqONoja4dbLO0ZdsFf0EDpHtAaXEmwA6lVUaZzY9Psnub/+ZrvR5gYrMWFXKy8FJZ2/V/3R9fgvWFV5cwtuE4NDTWHEtrlPe48/09ytFc7UKuXNDmlpFwRYpmkqBUse9vsteWjxsnyhJ4Ji7HUmLThzLmKVzbeRIWTrwXyuceZN16fnbDLZiqdDHaZCHk27xusDjVOyKrkZGLNabd6r7mHpUqRVUNK6pqWRN2L3BqvabBnnE/VA8Eh2nXbZNZajacWhLrWaS438AtThNcyerlcYYW6GudrDbH4qrbs58uSam1FexYejjDtObC/Yimieb+Js36letLCejWC7q+qPM6GA/En6Ldq6O2HXJQ53n4GUMRINi+Lhj/iIH1Xz/WR2JXt/pLn0Zfig6yzj4AE/nZeL1w3KkMpXN7SkU43CbeO0pFON1rDs4s74LzBYzJiVK0WuZG8/NbjGZWswio1Ei4tceJWTytFrxeE2BDAXG/ktJmKxwvSX6A94B2vfqvSx8Y2z5PWPdqoR/wDuzC4lM1zQxg7LRtdZ+oO5V7icJisdQLXC4IWfqDuVwTZ9HpUq4FibEYu1Yk3uDz8LJiWMRs0gXd9493gkZKIwSPb6HuThqW+r6ADe1vDnzXK7s70mmQ0IPNCk1BCEoFygEQneH+SaKEWCEIQkF0xpc6wXKn4a1geZpPZj396huisntVnFVRup42uLgb7G3RQ+quKp8ctC8seXWfqNxbmqjqiZXHJtcmpytRMeyad8cri1hDdDQQbixt47rjNFPDTw0scbJGljLDUAARz+O6raHFJaWklhZe0hB1BxFrdyZxTEJK+pdK+4B5NvcNVKe6zmWLI8259EDqrTB8PFZMeIS2JjS57h0CrW+0tLRVlHRYW2N32r5t5Ax1iB0F1aTpcG2eUlGo9lTjFE2irHRMJLQAQTzIIVcrzMFRBVPhlhcDeMBwvctPcVRqY9FsLbgnLsEIQpNQQhCAUEhGonqkQgBCEIAQhCAEIQgBORl4PZJv4JtT8PLW31XBdsHW5IysnSIsoeHWfe/imwbFTsQ1dnUQ5puWkKB1RCLtWTHVU0kMcTjdkfsgCy5qamaoawSG4Y3S3a1grPBXUjYXGbRr1i4c3US3uHjdFRSGGnkEUJdIf5xwFxGPw+feqWrMN8VKqKIoXThYrmyudIIRZCAEIQgBCEIBW81KgO6ijmpEJ3Vomc+i5pDyW0yfJ9tUR3G7A63kf3WHpDyWtypJpxVo27bHN3+P0XfgfqR8/4jC8UkTs4R700tuYc0n5rE1Y5r0HNjA7DY32N2yfmCsDVjmrahepmPhcrwopZxuoh5qbUDdRCN158j6XG+BWBTaeO5UeJtyrWkiuRsqGpPoYL2Xo/o9wf1rEvW5W3hpbEX6v6fDn8FjMNpnPcxrWlziQAB1K9yy9hjcJweGlFtYGqQjq48/09ykskWSh4rU+rUEjwbOd2W+ZUxZbMlWZK1sDT2Yhv/vFCWWWXH6qOVv4X/QK3Wfys/eoYe5rvzWhQGCz8OBidJO5xbHJGQ63Ug/uF5Xip4k73d5JXtGfKIVWFQvuA6OSwJ5bj9l47XxWeQo9zNpbiojaddgtBRUFSKYVHDdwvxdFBwujdU1rImjdzreS9AEDfVJoGaOEyIBgDgTtvyVW6OfLl2SSRqPR/BwcuayN5ZnO9wsPotQqzLkHq+X6KO1vsg4+/f6qyVzsXR576T57zUVPf2WOefeQPoV5TXncr0D0iVHEzFMy+0UbWfK/1XnVa7tFCrIB3cpVMOSidVOphyW+NHn6hmtyfFesmkI2ZHYHuJP7K0zLMyOGnY8Bwc4kg/mo2UIwKepksblzW/JRs1631bNIGmOMXPmSvQfGE+Vf3mur4/wDBmcaeTMRcaQOzbuWdm3KuayN/CMhHYva/iqSU9pedM+o0yqNDsVC+WHXY3JFvLvUerh4Ezmb2HK6soKmBsUTSAOZPa5FVdTIJJXOAsCeV7rmV2dcHJy5GUIQrGwJW80iBuhA654sbJpO8J1vddNHZAqBCEISCcja5xAaLk9Am1Z4U0AyvAu5jCW+ahlJy2xsizU00LQZGOaDyuo3VXEzi3C3cS5L39m6qfvIuSMcnJcl3hlDDLhVdUTN1GJg0b2s4qlkFnlaTC6uhGCS0tTM+J8jw4lserYclR4g2BtS4U0jpI+jnN0k+5VXZlilLfJMihTaailngllaRpiALr+JsoTfaW1wOVkeFRNE5a6WXSBw72PUfupk6ROfI8cbRla6kkpJjFKQXAA7G/MXUNXeZKptRiD9Emtrdh2bW8FSKV0aYm5QTfYIQhSaAhCEAISoQCISoAugEQuywgHwXKECISoQkRSqapdECLAt52KjKbTxNNLM9zQSAAPAqGUnVckeed0rru6cgOiZXThYpALmykskkuCXRVIp9Tw28tuw7o3x81OhxYR0fDLCZBqs7Vt2uZI6ld4fh0BojV1jniPVpa1nNxTWNUEdHJGYHExSsD26uYVOG6OZyxzntZUuN3LsgaWglN9V0SSrnTQsm1h3BNrokk3KRAhEJUISIhKhAIOafiO6ZTsXNSisui1pTyWkwCTRitK61/tAPjt9VmKU7hXdC/RIx/wCFwO3muzE6PH1cd0Wjd5gj14LPv7NnfArzurHNenV7eNh1Q0G2uJ1r+S80qhsurUrmzx/CZehr6lJUDdRNO6n1Dd1Gay7l5kj6vE+B2njuQr2gguRsq+jiuRstLhdK6R7GMaXOcQAB1Kobm19HuDiorzWyt+ypt236vPL4c/gvTFX4FhzMLwmGlAGoC8hHVx5qxQuhisqG0tJLO7kxt7d56BYWWQvlLpO05xuT4laDMs0khZTRMeWjtPIaTv0Cz/q83PhSf2ChDLbLUmnFJGfiiPyIWrWOwVksOKwPMbwCS0ktPULYISuiszJCyfAKtrxcNZr+G68Sr2dsr3ypiE9NLEeUjC0+8WXh1fAWSOa4btNihVrmysoppqWfXA7S8i1wOiuMMkqBM1sTiHSdjzubKvpY2CoaZBdtxfyW6wenhrcVoxHpLI5tWoM07cw35Kr7MJNKSTXZ6JEwRRMjbyY0NHuXSVM1UvApJpjyjY53wF1Y6jxTNVT6xjVdKDs6Z1vIGw/JY2sd2ir/ABKQuLnHmdys5VG7ihmxhvtKxpRyVfH7Ss6Ucl04zzNQze5YZowYOue29x+n0VXmAl89Rpab6w0+4BX2CsLMHpGk37APx3+qxtdUyurqh8TnN1yOsL+K7s3GNI+Z0q8zUzkVuLHhUUUR2du4hZmY3crbEXyOe7iEl197qpd7a8yR9Xpo7Yj0NBLLEJAWgE2Gp1lGqIXwSFjxYhXkLYTDSwy31EahYqpxGR0lU8uFiDa3csE22bQnKUqIaEqFY6BF3H7YuuUoQgmPeA13aO23JQjzXZa69iDfuXLgWmxFiiIiqOUJUIWET0E0kTtUbi094TSs8IYOJJI4AhkZO6hlJtKNshT1EkzryOLj4pjqnJR2lwOakskkuC2w3DHVdJVT8TQ2BmrlfUe5dMwhz8LqKx0mkRODQ23tEq3warZQZdnmtG58kwYGPF7gDuTmLYg2bLMR0xMdNMbtjAbsPBZbnZ57y5fMpLizGkWcpdN6zJpbDxCRuA2+3io3tSLU0l6LAIpIDplqHnU9vOw6K8nSOrNk2JcdmZqI5GPIlBDuoI3TC0maiDNT6rcYQt4h8VnFMXaLYp74KQiEqFJqIDZCVCEAhCEJBdM9oLlAQgdc7s7E7ppdFjt9uXNcoECEIQkAp9PPCKV0UmrtG/ZsoCfpIHTzNjb1KhlJpNcnE2jiHh30/wBbmuGmzgptfSCnc3Q4ua4XuoI5onYi1KNo01JVUc+FQ088/AdE4k9knUCq7Gq5lXUgxAiJjQxgPcE7h2DvqqQ1BnihjDtN5CdyouK4dLQTBkha7UNTXNNwQqqrOaCxrJw+Sv6qTHE0sbci5KjDYqQ2ewHPYKzOmV+w1KAHm3JcJXEuNykUlkCEIQkEIQgBOR802u2c1KIfRY0x3CuaU7KjpzuFc0h5Lpxs8zUI9OonieggeTq1xi5PXZec10ZZI9h5tcQbea3mAScTBac6rloLfKxWPxyLhYnVM02AkJA8Duu/NzBM+d8P9GfJAzc7d03HHdylzN3RDH2l5cz6zC+CZQw7jZem+jzCOPWmtlb9lT+zfq8/oPosJhdO6WVkcbS57yGtaOpPJe7YHhzcLwmCkbbU0Xee9x5lZnYkT0qFTYrmGkwyp4ErJHv0hx0W2v5lCxcIWWdnfD286eo/8v6pBnjDz/8Al6j4N/VCLNVZKs0zONC/lBP8G/qr+lqGVVLFPHfTI0OF+aEjq8jzRTcHG6yO1gJCR5Hf6r11ecZ8g4eNiTpLE13vFx9EIZjGR2etvkkmoxttm6I4IXFredr2F/PdZqgpxPVxxnk5wBW7ybSRw1eISRghgLY23N+8lR7mVpzo1qps2T+r5Yrn3sXR6B/xG31Vysj6RqjhYBHFfeWYfAAn9FJseRYi7mqCc3cVb17+apZTdyIxl0LD7StaZqrIB2leYXFxauCPTq1vaLd+668aPJ1MqTZ6G21PRC+wij30+AWLo3MIeS4CVxvdw6dVrsWk4WFVTw7T9mQD57LDCuEMRY+NrwL6brq1XSR8/wCHRcoyl8sq8fL+MBI1ocB7TfveKzrzZytsUqXVMpe6w6ADkAqh27l5kj63Tx2wSY410zgHAuOnYHuTUuvWdd9XW/NaSgpm+oxh0JOtwce38D+ypsWINbIQ3Sb7gm+6yTtl4ZFKVJEFCEKx0Au4ReRo7yuErTY7IQyaW6qzlsCokx1SOPeU66okLbX+SjlQisU/cEIQpLgp1DWNp2SNdGHh4sd7KCpmHQMnqWsedrE2HM2HJQyk628nFXLHK4GOIRgDkDe6jK4qKKFkxdu2JrQXi9zq/CPFVcgHENhYX2CJlYSTVIcpo5J5GxxglzjYAdSpOI4fVYe8R1UZjcRcA25K/wAm0LOI+ul0hkAszWbAvPLdP5wiLsPoZnOY99nMc5jtQJvfn8VTd6qOV6n79Y10YkbFW1DjNVSU3CjLSy9wHt1WPgqoDtLRR0kTctCV0bTLLPZrrbgAK0qOjO4UlJXZSVc8tTK6WVxc5xuSVGWhxSmhp8DobRtEsmp7nW3I6LPHmpi7LYpqceAQhCk1OowC4AmwuhcoQq1YIQhCQTkIu8cvem100lpuOaB9EqWwjcbN3KhrouJAB5BcoiIqgQhCEgFa4dJDTQOlebud2QAd7KrUiGnklje5g7LBc3KhlMiUlTJuISwy0cJiPs3GkndVbPbCfFNI6B8o9hnPdR+RRcEQSSpG1w99LDg9FFVM1NnkLr6rW3tdU2Z5nuxJ8bwGiLsMA5aeiiUFJV1rwyBjn27r2b+iYroJqeZzKhrmvHMO5qiXJzY8UY5bvkiDmpcUDOEHyE2I6BRRzVhC5jY7iTs9QVdnVNv2IMrQ15DTcd64Tkxa6RxaLC6bUl10CEIQAhKBdK5tgCgOV03muUo5qQybAd1cUh5KlgO6t6Q8lvjODULg9BypJqwx7LjsSHbruAqbNEenFnkAgPa13ntb6Kfk+Tapjt0a6/xCbzdH/KYJN+0wj4H916MucKPmMfo10l8mQlbulgb2gu5hulpI5J6mOGFhfLI4MY0dSTYBeZPs+qwPg9G9GWEes1z8RlbeKm2Zfq8/oPzC9SVZl7DIsGwWmoYyCY29tw+887uPxVnqHeFkeguBiuqo6KjmqZjaOJhc5eOYnir6qqlqJXduRxcfDwWo9JuOiJsOFQv7TvtZrHp90fX4Ly6pq+e6ENlm+uu7mpYkLmR6dN7bm9lkXVXa5qQcR1zNdYhoAFrqrMpXfBsHVQY9rRYWAuvTsm1PrOXIDfeNzmH3H9CvDBX8SUu5A9F6p6K60TYdXU5d/NyteB4OFv8A0qUXh1yb1Yn0jRWgoqgDk50ZPmLj8itrcd4WZ9IEXEypPILXgeyT52P5qS7PP8Mq201ZHI8XDTuAvS8qNi/hTpoHFzZpXOuRbw+i8cgkMkrWN3JNgva8u03qWAUdO5zS5kfaIPU7n81HuZJLffuWi849KdXaehpr+yx0h95A+hXo2od4Xi/pMrhLm2eMOuII2R/K5/NSavoxlbJclVbjdykVMlyVFBu5SjGb4JdON1pctx68XpgQSAS74BZ2mHJa7KUerEXP37EZ+dgu3ArkjwdfPbjk/oXeZZNGDPFx23tbv53+ixskDDh0krh2tQa3dajNr7UcDLc3k38h+6zPrVOaMwTlzbO1AtF1pqn6jz/DotYU18lRXU8ceFxy6ftHvO9+gWfce0rzGaxkwZFCCIoxYX5nxVHa715rPp9Omo2yXHXSxtjDQ37MG23eojyXG5V2zDTLhkDoogZHElzutuij4rTMpoKePQGyaSXnvVE0WjkhupdlShKkVjcF3EzXIGjqbLhdxPLJA4dDdA+ixayLimERjSBu7qq14s42Ux9U2zixml7hubqEdyqozgn7iIQhWNATtORxGhztLb7m17JtS8Po31k4jZYbXJPIBQyJNJWydT1sJkLXHhsY0iK41WPefFV9fLHLVvfE2zSdhaynYjhrKeASxTNkAsHDkbnr5KotcqI12Y41F+qJPjr6oUYphI7gB2oM6X70S1tVLRtpnyEwsdqDOgK0uV6Nj8GxF73xx8RrYg+TYC6drKKLDsrVWmWGYzytbqjNxt0VNyujmeoxqe3bzZhxs7daGgxelGHMpa2ndI2NxcwsdY796z7raytDgWEUtbC589QWuDXO0MG4A6kq8qrk6NRs2XMgYzifr0rdLBHFG3Qxg6BVSdnaGyEBNqUqRtCKjGkIhCFJYVltQvyQkQhDVioQhCQT1K3VM0HvTKdgk4T9RF0Il1wcy/zjj4rhOyvY4dlmk+d00gXQrRc2XbwNOw6rlrtN+9KX3aQUHNnA5q6w90cWGzPlbqa5wbYG11Sp5jpHM4bS4tvfSO9Q0UyR3Ki2qnxDCbwsLBJJyJvyVIN3JySSTSI3F1m8mnomhsUSoY4bUbfLjxDhojnjlibITI2VvJwAVNmhssdcIppuLoYA11rHT0um8OxusoqZ0MT+xbsggHSe8KurJ5qmZ0kzi57juSqKPqs5ceGUczm+iMpUNK+Rmq4DelzzUYc1bQNJhayRgc22zge9XbOrJKlwVcsZjeWuFiFwnamwmcAbgHmmlJddAhCEJBdPPIeC5XfDdpvY2Qg4QEIQkkwndWtIeSqIjurOldyW0GcedcGzylJpxMtt7cZHlaxVnm1l6Onff2XkW8x+yoMty6MXpiSbOdpNvEWWqzEzXg8h27Lmu387fVenDnE0fK6j0a2EvkwE43UQv0lT6hnNV0wIK4MkT6PTzHmVJH3j8U964be0fiqlzyFwZSudo9FSLKWrJ6qDNPc81HfKe9MPfdVLDpkJdzVrTU8TKYSzFx1NvtyCog7tK9pqiCGEObORHt2HbnxCrIwzNpKiO6RscpDHamg7HvUqGqI5H5qollDpXOaLAm4CVstuqsbR6L4Vht7R+KR1YT94/FUwnPejjnvUkl3BWFkoc11iDcELWwYg+Sogp6qo/lMuz3XA4TT0/wB49V51C90jw1tyT3KfW0tbh8cb6mF8QkF26trqkkmc+aMZtK6Zf5hdDTvibFqje5l3xl+otN9t/JZqaoLuqiSVLn8ymi8lWSpGsE4xpuzuR9yljFymmgkqXBHchaRRnklSJtK3ktrk+OwqZL9Gtt8SslTR8lucrx6MMc647ch+QAXoaePqR834nP7llbm996qBlvZjJ+J/ZZtlGahr3ueI4m83uVzmmXVi8gubMa1u/Tb91CZaowvhRvY17ZLuDnW271lqZcs00icMETO4vQmkc06w9jxqa4dQqgGzle4/UxvMUETg5kLNOodT1VCBdy4Ls9/A24JyLKormyRwMjDg2Nmk36lNYlVtqpWlgIa1oaAVOpcNpzRRTVEkjTKSAGNBUDFKQUdW+IO1AdVRVZEHjcqXaISEIVzpBdRt1OA71ynIC0St4l9N97IQ+iyfSQRRaZC4OP3rbclVO2cQrmSeKOmLTLxAWnS0hUzjcqsTLFbuxEIQrGwK4wEO4znQzNZK0dlruT/BU6k0cU8sobA0ueNwB4KH0Z5FcWi7zCYeE0kME+r7h+74rN37SliCefWWtLtALnnuHeohFjZRFUiuKKhHbZcwYu+PB3UDIwA6XiF99ztysiqxh82EQ0PDDRG8vL77uJUzKlBQ1tW2OsD3uc7SyNuwO25JVTjMcUWIztpxpiEhDRe9hdQqboxj5byuFcrkgXuVocDq4abDq9z5GtldDojaTu6/OyzwV5guBz4i3WHNjgDgHPcbe4d5UyquTXPs2et0immOp5K4VljGGS4bUcOWxDhqa5puHDvVapTtGsJKUU0CEIUlhWguNghLG/Q8OFtjfdCgq2/Y5QhCksCdpoxJM1p5E7ppP0kgimDnckZErrgcjgY+oc3fQLqK8AONlOdJDE15jcXOcLDa1lBcblQisbZ1EzW6113Kxgbsdx0SQ2vubHoV3O9pFr3N+ae4bdkdW+AvIqmsAG+5dbewVQpNHUvpnl8YBJaRv4o+iMkd0WkJXP4lTI/8TiVHC6fcm5XKlF4qlRpsuuoWQONRwzJrF2vZqLmW5N8SUVdCaekmbBTmSU7yuDdQhbz037+8qow+tbRl0gZea1o3E7MPfbqe5WcGOtiw/hcNxmGvS/Xt2hYkjqVm07OKcMinujyZ9ws5OtdLwyG6tPVNPN37KxikP8Ok5ACzRYK7OqTpFYee6EruaRSaAhCEB3EAZAD3p8E63k8gFFGx2TjnPc3ckhQyrVjZ5oQhSWHIzurCmdYhVrVLhfYhXi6MMkbRpcLn4dXA/Vp0vab9269FroPWaKaAWu9thflfovKKaW1t1rMHzHLAGxVd5YuQd95v6r0cGRJNP3Pm/ENLObU4dog11JNTSGOdhY7p3HyPVVU8XgvS2uo8TpLjRNE7n3g/mCs3iuXZYdUlJeaLnp+8P1VsmHi1yZ6bXpvbPhmIliIUR7SFeTQc9lBmg8Fwyge9jzFU66aKnSw2UZ8axaOyM0xkblWcWGyPhY7ixtLxdocbEqAxvaWlbweLFA5l5I4wW77X7rLOTaKZpuNUZueJ0ErmPFnNNiuNSdrZXS1D3v8AaJ3UdWRtG65HNaNabQELFhhlTJT1jJYnaXsN2nuK02dJiBQwPcXPjpmlxJubncrHROLHXCnVtbUYhNxaqQySEAXI6Dkq7bdnLkx3ljP4IYuU6xhK7jhJUyKDwW8Y2TPKkMxQ+CsIIeWychg8Fo8Ky/NUaZJwYYfH2j5DounHjbfB5mo1UYK5OiuoqWSeQRwxl7z0C3GF0rqPD4oX21i5dp7yUrI6TDKQkaIYm83HmT9Ss5jGZHyB0VDeNnIyH2j5dy7Uo4Vb7PBnLLrntgqj8lPj0/ExSqcHahxCAfAbKmkimfA+VrSY2WDj3XXdRNqcSTclTo2l2XncNpcXzdqwvay8zNP3PoccfKil+hnZ6Wb1b1gtPCLtId4qEzZ60eMj1bCKSmcLPN5HNPMX5LN/eXMnZ6WGTnGzWwVLI6SlbFWQxtYwawTcrP4tLFLWyvh9gnZO0+G1M1K6doAjaCbuNr27lWvFnKsUrK4scYybTEQhCudIJWAucAOZSLqM2cCgJVRSSQQte8jc2sDuoasq86aSmZ/V1H3qtUIpjba5BCEKS4K9y83tVD2i7mQmwColIpKiWnlD4XFrh1Chq0ZZYuUGkXcEZpsIrJXgtMgDG32v3rPPN3lTKysqakDjyufblfooPVRFEYoONt+5fZWxCnw+uM9S4gNjdpsL9ojZVFXJxZi49Tcq0wrBnV1DV1HF4baZgdu2+onou2YGXYRVVz5A0Qua0N031E+Ki0nZlvxRyOV88Iom+0F6BlllRHhTPso6mnk1PDWntMda1vBYBw0uVhh9RWAOhpXSXkGktZe5SatE6nE8sKTJua44YMTfFTvLmNA2Lr6T1F1QKTWRzRyubO1zXjmHCxCjK0VSNcUdsErsEIQpNQCF3CWtkaX7gHdChsq5NexwhCFJYF3EwveGt5k2C4XcTi14LeYOyEMfkpXMLACH6jYW70xKzQ8tDg63UKya8vkbG93bcO0R90dw8VDrI2RvAbcXFyCb2VUzOMndMYjY57rNFyU5JA5jdRsR4FOUn37e1p2XUn2dNpds5xvZSS5O6Iat8LpIjBLUztLmR2Abe2olVHVW+HV0MdLJTVLXFjyHAs5gqJdEZd23gcxSng9SgqYYxEXkgtB22VIeassSrW1AZHE0shjFmgnfzKrVMRhTUeQQhCk1BPiZ/A4QA03umBzVpTRwOpNw1zyDt96/SyhlJtLsqyCgKbURCOPQ1tzftP6X7goY5qU7JUrQ5oFwN7poixTuvci+3RNHmgR1HbWL8r7qwk/mSWBrmW5dygRPLHhw6J+SouyzWgXG5UMrJNsinmhBQpNBQU6x1kylBUkNWWEMtlPgn5bqla+ykRzW6rWMqOXJis09BiE1LKJIJCx3XuPmthhePwVdo6i0M3Q37Lv0XmkM/LdToqjxXXjzOJ4+q0MMq5XPyeh4nglNXXeBwp/xNGx8wsdiWFz0UmidlgfZcOTvIqdhOPz0lo5TxoPwk7jyK1cFRR4nTEMLZWH2mOG48wuioZeuGeWp6jROpeqJ5hNT89lBlg8Fv8Vy25t5KDtt6xE7jyPVZaenLXFrmkOGxBG4XJkxOPZ7Om1kMquLM+6IgokZMxrZHahq9lxvurR1P2uSexeDTFTxAexGPmuWUaZ6Czq0jNuuTuubKQ+OxXHDVKOtSQ2Au2sunGxqRHDdSo2VlNIajiupUUHgpENP4KdDT3IAFyVtGBx5M1EeGn8FaYfh09XKI6eMuPU9B5lXWFZbkl0y1l4o+YYPad+i0b5KPC6UX0QRDkANz9SV248HFy4R4ep8QSezHyyFhmA09GWyS/bTDqR2WnwCXFccp6K8cdpZx90HZvmfoqPFswy1IdFTEww94Pad5nos5NP4q8s0YKoGOLQ5M0t+d39CfiOJz1kuueTURyaNg3yCqZ6jxTE1R4qHJMT1XDPJZ72HTqKSSO5pbnmuqbEKmnuKeV7L89JUFz7laDLVEC6SskZqZA27Ra+p3Rc05cHVk244XJFFVzTTPL5nOc48ySow5rR5shDauOUNA4sTXHa26znVVi7RrhmpwTRoKGQswOskLidmxtv0VDIbvKmUsFVUMMUIe5p3LReyiSxuY4hwII6FQuGMaUZPk4QhCsbAgGyEIBXPLuZJSIQgBCEIAV3gFLFJJLNMwPZAwvLT1PRUissKxF1E93YEjHt0vY7qFEujLMpODUey3rXNqsDkmmjjbIyQNYWtA9yzFu2rPEcSdUxMhZG2GFm4Y3v7yqq+91EVRTBBxjybnAa2PDsrVFRaJ75ZmsDJACCAO5O41iTZ8pQu0wxunmJLIgG7DvCwgkcEGQkKuzmzF6OLnvb5uxD2pFuMn4c+OjnxBkRfKGlkIA69SsMw2ddW78cqX0cFNcMigFmhgtfxPeVMk2qRpqcc8kdsS0z1T6MUElrGSNrj52sfyWTVliWLT4hHAyfSeCzQ0gb28e9VqmKaVMvp4Sx41GXaBCEKxuCF1GQHAuFxfcX5oQhs5QhCEggc9kKRRwmedrB1KEN0rAwSthEpaQw/eTDiSd1o6uO9HMwW0NaNFjfks64doqqdmWKe8WMOJ7IJPgupGPG7wR5qThzRrc4m1m8+5O1Z0UwY5+suNwfBL5Jc/VRWKZh1I+rqWRN5uPPuUTqtDgs1NQ0j6iV15H9hrWkagOpSTpDNJxjx2QsYw5tE6PhyGRj23BIt1VUtHjM9NUYbTGB27CW6XOBcB4rOHmkeuSuCUpQ9XYIQhWNwCkwziKM6QeIdr9w8PFR2i5VvDh8Hq8L5XyB0vINF1DZnklGK5GJaxhpOE0G5aGkdOfNV/MqRXQer1D4g7VpPNMMHaCIQSStDnANh2hc9E04WO6mEt1Gw7TRsobjclETFtnUTdTwL2uVYTQRRxFrmu8HKBAWiQaxdvVT5J42QFjXF122APRQys7tUVruaRKdykVjUEIQgFBXTXWXCFJHZJZJZSop7dVXAp6M9klWUqMpwTLiGo8VZUlbJBK2SGQseORBWdjks29+qkxT+K3jkOHJgTR6NheYopyIq0NjfyDx7J8+5WGI4VS4izU8aZLbSM5/uvN4p/FXmFY3UURDQ7iQ9Y3H8u5dsMykqmeFn0Esct+B0xvEsIqKCT7VgdGeUjeR/RRZ6ieRhBDDtb2At7RV9JiUREZDiR2onjce7qotXgUTe1SQsJcbuY/u8FXJgTVx5Ixa5p7cypo8ylpt+SZ9XPctNidEIaySMNLdJ5HooXq3guXyz2oam42VUdPvyUyGn8FNipS54axpc4nYAblaXC8t8pK/sj/VA7nzK0hhcnwc+o1kMauTKPDcKqK6TTAzsj2nn2QtjhmDU1AA+3Em/G4cvIdE/U1VHhlOBIWxNt2Y2jc+QWTxbHp6y7GExQfhadz5ldVQxd8s8hz1GtdR9MS8xTMENKTHS2mlHN33R+qyFbXy1MpknkL3nqeihyz+Kgyz891z5Mzl2eppdDDEvSufkkTVHioMs9+qZklv1Udz7rklM9fHhSHHykphzrpCVysmzpUUjoHdXMGNTwUMVNTAw6CS57HG7j4qlAuVqsDwyCXC5amalfUPDw1rWuI8+SpKl2Y6hwjG5KypxPFJK6CFkre3ECC+9y7zVYzdyvMx0VNSzRinBYXMu+MuvoPddUTdnJGq4L4XFwuK4NpgzmtwxsAc+mlsXai3Z19gfms9jxl/iUon08QGxLRYFS6XHKmGkEQa15aAGOc25aFT1U0k8zpJSS5xuSeqrFNMww4pRyOTGEIQtDtBCEIAQhCAEIQgBXWXqGKsqnCdpMbGFxANuSpQr7AsQioYKp5eWzOYGx2HW6rK64MM+7Y9vZJxLDqP+Emqgikhc14bpe6+ryWZdsVocbxRlfQ0x4rjM0ESNINvNZ081ELrkrplJR9QIQhXOkEIQgBCEIAQhCAEJyGMySNaOZNkKLoq5JdnCEiFJIqep5pISTGbEi10wp+ExCWuiBFxe5CMrNpRbY0yaWMO0mwcLHxCjE7rR1jWmjnc9sTgNmcMC7fMrOu9pVi7KYpqXNDkUzmMc1v3tilkle+NrXcm8k7Qwtke50nsMFz4p+ZsclG6QRhha6wt1U3yS5JSorVMpqSaohlkjtpibqdc22US3aWjwyF5wCrMbC50jmsAaLnxUSdEZZ7I2Z1xINiVwnqmJ8UpbI0td3OFimVY0XQqEiEJO4/aC0jKhjGQhlVE2NjAHC9yVmRzU2KjmlpzK22kAnc7m3OyrJGOWClVsbrpGSVMjoxZhNwowT76d7YeKbBpNhc8/JMDmpRpGqpHZY/Tqsbd64UuVxNI253JURSiYuxWNLnADmppoHaSNbdYFyzqmaJzW1LC/kCrB32D5Znub2gdIB53VWzOcmnSKdwsUJXm5XKsaioSIQCoSIQCrtrhpsU2nI2autkIZ0X8gOS7ZJZNGMgm52C5BUpkUmWEU1uqmw1HiqVr7KRHKQtYzOeeJM0dLVujka9jy1w3BBsQtjhuZo3hjK1tnWtxRy94Xm8E13AXWqo6aFlG2acvOtt+yNmj9VvHM4nj6zTY5L1o2FZR02JRAyAOJHZkad/j1VC7LtQKoRtewxHfiHp7u9VtNi0uHVLm08vEhv7LuTh9FoWZloDSGVxcJRtwrbk+B5WXYp48nL4PJeLVabjHyn/gm0OHU2HsLmAF9u1I7n+yrMUzHHDqjobPdyMh5Dy71Q4pjlRXEhztEXSNp29/eqWWo8VSedJVE6MHh7lLfmdsl1VY+aR0kry955klV81R4qPLP4qHJLfquKUz3sWCh6Wa/VRXyXXDn3TZKxcjtjjSOnOuuCUJFU1oEIQoB03ZwWsw7EaFmDRU8lVLDIHlztDCb+9ZIc1c4VhL6yJ80krYYI/akfvv3AdVWVe5z6iMJRuToMw4hFXVTXQg6GMDAXc3W6lVDBd4CtMZwp2HujIkbLHK3Ux7eRCq2HS66RquC2Hb5a2dGxw+gY3CKZ7aBlRJKSXFwOw6bqjzFBT0+JSR0wAYLXAN7HqFYRY+2J9Hw2vEUMYa9v4u9UVfKyapkdECIy4lodzAVYp3yc+CGRZG5EVCRC0O4VCRCAVCRCAVCRCAFaYNhzsRqeE14Z2S4uIuAAqwLV5RaQ2rkYGue2LS1rjsSf+yrJ0jDUTcMbaIOI4L6vQmphqY54w7S7SCLH3qiIsVscxSBmExRSmOObWTwojtbvI71jnc0g21yV005ThcgQkQrHSKhIhAKhIhAKhIhAdMeWkFpsR1CENaXOAAuT0CE4Ide5yhKhCRFMw+qFLPxCzVsRa9lET1LGJZ2MJ0hzgLnojKySa5Js9e11O6KGERh/tG9yVWHcq5qcOjDmCPUzYl+s30gHn71WVLWCU8IEM6XO6rGvYzxuNekcpKgQlwc3U1wsQlqKhr4xHE3SwG+53JS4fTColLXkhoBJIT1TRxClM0LnWBsQ4JxYbgplbfdWFHUVjYyynklDedmE/RQLbrW5aYIsNq5uLwS7SwPteySdIjPNQhdWZqr47pC+cvLzzL73+airV5nOqlpAXcXskiY83rLEbpF2icM98Lo5QlsiysbAOauKGod6sWyWELAQX27W/3R5qnsuxI4NDdR0g3AuoaspOO5UXFbTiSlM5cWkMBa0DsgE7AeKpTsU46eR0YYXuLBybfYJsc0SoiEXFcnTnucwNPIck2rCUM9SBawC7rDvUAjdEy0XYrASQBzTzoZeLwi06+Vl1QMDqqMHq4KzZGTib5XAhrCSSQob5KTntZSvYWOLXCxGxC4T051SOd3m6asrGi6EQlsiyEiIS2RZAInIiQdjYdVxZORxOkNmi6EOqHBpeLnkPH5qOeaclidGbOCbsoQQXXQcubIspJJUElni5Wxoq6lp6YPZVOERteNwub23CwzAS4WV3RYVUVEDZNTI2v2ZrdbV5I38nHqMcJL1Ojqoqw+d7mCwJJA7lz614qBVRSU07o5BZzTYhNcVaqfAWGLXBYPqb9VGkmv1UYyHvXBcVDmaRxJDj5LpkuSG6Syo2bJJBdIlsiygsIhLZFkAiEtkWQCt9oLY4Y1lXl1tPBLG2Vkxc9r3Btx0KxoG6nw0lS+jkqGMJhiIDnXG11WSswzwU0uaLLM1ZFIYKWneJGU8ejWORPVZ4bldPJLt1yOalKkXx41jjtRoKDCKefDJqiSo7bIy/Qwcu65VDILPIV9Q1UUOXqxpkaJZXNaGX3I6lUMhu8lRG7Zni3bpWcISoVjoEQlQgEQlsiyARCWyLIAU3D6aoqpRFTML3ncAKFZavJ7GMfUzyO0tjhN3Wva+yrJ0jHPPZjbRUYhhldSRh1TA+Np2uRsqs81tsffHSYJHTRPfM2oIkEjuVh0CxTtyUg7RTTZHkhbOUJbIsrHSIhLZFkAiEtkIBEJUIBWOLHBzTYjcFCRCENJghCEJBdMNnc1yumNLnbIGW0FVA2WOIm8IN3OI9p3S/go+JSxSTNMek2aA5zRYOPen5cKlioBUucN7HT1AKrCDdUVdmEFBvdFk/DZmwMmeXDXps0Hqna+obNTRaXAfiYOh71EpKZ9Q/Qy17X3XJYQbJXJDjHffuMgbq6w/FZKWkNOIIpGF2o62k7qrDN1psvYfFJS1M0tMJywAMYb8/ckmq5KaicFD1FJiddPWvaZbBrRZrWiwAVdpWszBQ08NLTyMgFPM++qMHp3rNmNIvgYckZQ9KojFqTSpBYuC1WOjcM2SJ0tXOlCbOEo5rrSumMuUFnb5dUDGAW0/NM2U6qp2xFrW3vpBN+9R9CIpGSrg4ZdrgQTdS5J6mSGz3uLOS5p42mVusdm+/kr+pbakcYWRSQ2PZtawVWzLJkSkuDKOBvuksn3t7S40qx0JjdkWXelLpQWN2RZO6UaUFjVt1NpAQzdt2k8wo+lORvey+kqGVlygq26SBckWuAeijWTz9Tjd25XOlSiVwhuyWyc0rrQgs5hb2xdbGSmdNLRSRkCljjaS++zbblZFrTfZTWQ1Lqcua15iHMgGwVZKzmzR307o4xmoFTiE0rPZc7byVfupb6eTQZC06b21W2umSxSujaFJUhkpLJ0tSEKbL2N2RZOaUaUJsbsl0pwNXWlLIsZ0pdKe0I0IRuGNKLJ/QkLEJsaa3tBayOEsycQxpLp5+gvsAsuBYq4ocUxKOFlPTTyNaNmtbbqqy5OfPGUktvsUk7CyQhwIPimwLmymYhx3VMj6kkylx1k87qPCPtBdWT4OiLuNlxQ4BVVdG2dromscSG65NNyFXYjRTUNS6Gdul7eYut1TQhuGYbCaJ1QNOskEgNJKymaH6sZqLy8Szravp7lnGTbOLBnnkytPopEIQtT0ASoSgIQJZLZdhq7DVBFjWlGlPaEuhCNwxZTaSrqYYZIYXlrJQA8AcwmCxXuV2UoxFrqsN0AHTqFxq6XUN8GWWajBtqyurJ6x1JFBOXcJvajaRyv1VYRut5mxsraECWKGSMuAZMzYtIG496w7m7qIu0V02RThdUN2RZOaUulWOixqyLJ3SkLUFjVkLstXJCkmzlCVIhIIQhACEIQArLBqZtRVtD/AGG9p58FWp2LUTZqhlJq40jWzTU9XTVgikLiWAhpbYNt3LLOb2zZSXUtTG15fG4aLavC/JMtbuqpUc+KCx3TLTB4iWzuaCXCOwt3lRpqaSJ4EjC0nlcLqm4uoNi1lztgG3ufgrJmE4pObtw+sktztA82+Sj3KW1P8yqZHvyV9Q14pcMdDFrbM6QO1DYWAXDcBxX+i63+7P8A0VjQZbr5S4z0NZGxguf5O658ALKHyZ5eV6kVmNVMddM2WNrg4sAeD3+CqTEtfJletZNMDSVRij5ObA4l3dYWVbJgWJj/APTKy3/9d/6IiMbpUkZ90SadGrmfD6mL+dppmf70ZH5hQ3xb2srcmyyFc5i4LVNdGmixSaqRG0p6Bo4g1cr7roMTjI90DlwSatkUrnSNlB22bYqJwlaw4ZUTRaoo3SEAEtY0kgHlyUr/ACfxTQ1ww2sdqFxanedvgqpmEZrpclPTEwzNkaBcd6mVNaHQlkUQZqbZx+inw5fxR0jQ7DKwAkbmnf8AopUmWq41uhuHVfB1WvwX8vOyFZNXyjIPZvyTZYrnEaCWnleXQSRx6iGlzSPmVXOYrddm0MikrRG0JQxPaPBORwukeGMYXOcbANFyUsvuI4Yl0K2jwTE5ATHhtY+3PTTvP0Xf8Axf+ia7+7P/AEUWQpXyilLE/S6GX1bHaxtdWEmB4pG3VJhlYxo6up3gfkoroZaaS0sTmPtsHtII8bKadEOXscuhN3ljO0ef9Ud3moZZupzJSxpGm5vcEnqmdFyoEW0MBi7EasYMJr5tJhoamQOF26IXOv5WClDAMW/oqu/uz/0S7G++inZHutHQTNloeBpLNMZa95PZDSbk27+ijjAcW64XW/3Z/wCiXgVkUDYnQSMYXcjGQXH6qGmznzcpJhidHI6lEjNLIYwNMd+0AeRPiVQujsVqJKfGKqDgtoKl7QBfRTOJNuVyAoLsBxYn/wCFV392f+iRLYXLbyURYuSxXUuB4pG0ufhla1o5l1O8D8lAnppYH6Zonxu52e0g/NW57N99OmQ9CUMT2jwXTY7nYJZO4ZDPBdCNWkWDYjIbR4dVvPPswPP0T4wDFv6Krv7s/wDRRd9Fd18ophGl4Xgro4FijGlz8MrGgcyad4A+SYdQ1DZGsdBKHv8AZaWG58gnPZR5K4ZVmNcliu2YLiUgJjw6reB+Gnefoh2A4t/RVd/dn/oiLKV8ooSzdbPKAp2QSAlsdS5wLXPbe7RzAPRUcuC4pENUmGVjG97qd4H5KyoMYfh9MaSrpA7hgljZGlpBPTy5qJJtHPqbnDauyHnDjetsbUxRNkDPbj5SDoVmBs7ZW+NYhLiNSZZQBtpa1osGgcgFVsbeQBWiqR06eLhjSZYQVOIyx8OKWdwA9lrnHbyVdUB4edd79braxmTDsJoI6PsS1I4j3NG7jfYKnzlw/wCMyaAA7S3Xb8Vt1WMuTPDmUslJfP8AgziVIugtDuABOBqRoT7GqCjYjWJ1rF2xinU1BUTt1QU8sgBsSyMuHyVWzCU0uyCI0vD8FdjAcV/out/uz/0XX8BxX+i63+7P/RCu5lAY1aYLiAoHvbJE2SGUAPa4dPBPvwLFWtLnYXWgDmTTP/RPYRgklTXRx1MbomXu4Pu0kdbX5lGuDPLOKjUyNjeMOrmCGOJsUIcXaR1J6lUBbcrYYxgcVJhgmaY9ZkNrSX7PQDv8VlzHuojVcDTzg4ejoYDF0GKVDTyTSBkMbpHnk1jST8lNjwTFJG3jwyscO9tO8/RTZvv5oqNHgkLFd/wDF/6Jrv7q/wDRMzYLikQBlw2sYDyLqd4/MKexurllM5qbIUyaJ8TyyRjmOHNrhYhR3hSaRlYwUi7cFwVJohWEBwuLi6FyhKDVghCEAoVrgULZq+NrmscL8nmwP7qqClUc0kErZIjZzdwVD6KZE3FpGvxMxtoJ3hkBMj7XDrk26+azDRdy7dUTSxNjc67GkkDz5pY27qiVI5McPLVNmhyVT8TMMLiNomOf8rfVe65dj0YYHdXvJ+i8fyDB/KKucj2WNYPeb/Re14ZHwsNp2nmGAn3qkOcrfwY6b7zXSl/av5JSEIJA5ldB7YIsi47whANywxysLZY2vaejhdZbH8lYfXxOfBTsbJb2eV/I9FrkhV4zcejDNp8eZVJc/Pv+5874/l+XDHuezU+AGxuO0w9xVC5i93zjh0Ti2UsBjnBZIO8/4/JeMV1IaWsmgduY3EX7x0Vs+OKiskOn/hnjYck4ZJYMj5j7/KK4R+CeijNxYJ1sav8AKuG+tYkJpBeKn7Rv1d0H19y45SpWbZcyxwcmbnJ2DuZDT08g7VuJMfp9F6IBYABVeA0nq1EJHj7SXtHwHRWitijSt9s6fDsDxYt8vxS5YIKVItT0Ty3PVJeHEogPZdxG/G68uczde3Zxpg6ucLbTw2PnuF42+MtJaeY2K6NXzGE/lfwfNab7rNlxfEr/AHIWhaHJVPrzAx5G0Ubne/l9VT6N1rsjQ2krJ7cmtYPmfovOyOos21eTbgkeuZej0YUx3V7i76KzUfDo+Fh8DO5gUhbwVRSPY00PLwwj8JFVmOTh4LP/AF7NHvK8azPE2pxaziLRQgbnqd16zm6W1FBF+OS/wH7ryLE6kOxKqNgftNIuL7DZdc/TpfzZ4eqk5eIOv6Y/yUVXStiLQLXtvY9U3T05lnjjA3e4N+JU2qdxZSQNumyl5fp+LjlILbCTUfdv9F57dI3lkcYNs9gyvCBUyEco4w0f49y06pMsR2pZpOrn2+AV2rYVUEdfhkNulj9eRHGzST0Xm8rxNXhxAOuRz9+nMr0DE5eDhlTJ1bGbfBefU9jUWI3azn5n9l2J7NNkl+h5Xjk/Xjh+bNnluPThxfv23n5bK3UPCY+FhcDepbc+/dTFywVRSPd0kPLwQj9EV+PScLBqk97NPx2Xh2d368Sgj/BFc+8/svZc2y6MMZH/AKyQfLdeI5lfxscqDzDLMHuC7X6dL+bPI1Mt/iKX9sf5KPSrPL1Nx8eomEXHFDj5Df6KGGrRZLg143xLbRROPx2+q86bqLNNRk24pP6HsGWGfyeeQ/ecB8P+6vVW4BHowmM9Xku+aslfGqgj0NDDZpoL6fzyRsSk4WHVDz92Nx+S82Y3Xi8H/wAqJ7r+JIH6re5lk4eCyjq8hvzWGohqrql/4WsYPmfqurI9mjk/l0eD4zO9RGPxH+eDfYHHw8Kh73XcfeVYJmkj4VJFH+FgHyT654qkkfSYIbMUY/CRTZnk0YO9vV72t+d/ovK8SwyPEcQq5pXxfZRNjZqfbS7nc+G69IzhL9lTQ97i76fVeYOx6GGSdjhGS6p3Jjv2B1PeV1ZbjpUvlnz2rlOeuls/pSX+zOZowyHD542Qln82NQDrnV1J7rrN30uur7MeIjEK6SVoaGXIbZtrjpfxVGG6n2XHHrk9XT7ljW/suKTMFbT0jIWCNwj9hzmXczyKpauaSeZ0kri5zjck9StdR0dJh+GU09RStqZ6m7g152a39VU5roYKLFXx040sLQ7Tf2bjkoTV8FMOTH5jUV2UAXbQuQE6wK52tnbGqTExNxtUyJihmE5D1LTvmmZFG3U97g1o7yV7Xk7B2U7IYWi8VMLuP4n/APdYHJOGcSodXPbdsfYj8XHmfcPzXtGFUgo6FkZHbPaefFYpb517I4YR+1alR/phy/z9iYhKhdJ7py4XBB5HZeXYw9uHieSQAmBzmtuL2PIL1JeeZtoeNW1lNcN41nA917H811adbozh8o8HxqCrHkfs6/Rnn2O4myrp4IYmRgNaC4tZazuoHgs7p3Whr8Hkp6TjuJtxCy2kjl1VPosV56LYXFRqJpMgwfy6rnt7EYaPef2XtuFR8PDKdv8AUBPv3XlGRae2HSvtvNNpHuFvqvYY26I2tHQAKuPmcmW0Hr1WSfxSOlQ5tk04bGzq+QfIK+Kyub5QZ6aI8mtLj/j3L0NLHdmR0eKz2aOf14/c8SzXJxswVTvwkM+ACoXhWeISGetnlPN8jnfNV0gXPOW6bZGnjsxxj8JEZwTZTr00VU60OU8Rmmawc3EAIXEbyxwc0kEHYhCOyslJvhnCEIUlzpqt8vwCbEoGuAI1XIPgqgKxwurfR1LZmAEt6HqofRllTcGkX+HRMfis8zmN0MD32tsqy15FMkxVhhkZTU7YeL7bgbk+CiRbuusziipK2z0DItP/AKMe4Deaaw91h+q9hY3Sxre4WXnGRqa1Hhkdt3faH4kr0hRh5cmPC1ullyfLr9gKymbpf5VTxA+ywuNvE/stWsJmucuxOpLbkxsDRbvt+69HSL7zc/ZMnxqe3S7V7tIz1ZJLT0IaZHslkkL/AGjcBWGW8are20zOc6Ox3Nw4eKzUnEkd2tTnHv3Kust0z9Mjw0kyODWDv/wV5WST79zxpt44XF8+x6lTyienjlGwe0FOpqli4NNFF+BoCdXUrrk+vhe1buymzU0HB7nmJG2XjGY2D+NSkdWtJ+C9gzdMG0UMIO7339wH7rx7GHibFahw5B2ke7ZdWTjSq/dnz2od+IuvaKK1sdzsLkr1HJ+DCOOGnc3cfaTHx7vosblqg9Zr+M8fZQdrzd0H1XsOBUfq1CHvFpJe0fAdAvMrfPb7IQh9p1Cx+0eX/pFmNghKoWK1YosPmmv2gLN8zyXXFOTSR9BOcccHOXSJMUjJWF0ZuASL+INinFTZWeX4QA43LZHD53+quCrZI7JOPwZ6fL52GOT5Rm84RXhppgPZcWn37/ReN4rBwsSqGdA8ke/de5Zli4uCynrGQ75/uvHsxxacT1/6xgP0W2T1aVP4Z4WoXl+IP/kk/wBih0brdZKp/wDRw23mn+Ww/VYzTuvTMmU2mLDYyOms/Mry580imp9e3H8tHoTQGtAHICyEIXWfTmRzhN/LIWX2jjLj7z+y8rbTmpme8uA1OJ369V6TmuCsnrKt8NLPJZmhmiMm+3T4rG0uC4ox5c7DasWabXgd+i31TrHjivg+WrJLU5slPuuvgz8kWl5HcVdZTgvirpLfzcZPx2XLsDxYm/8AC6z/AJDv0V7lrCK+nbUPmoqiNzrNAfEQSPgvOmntZfULJ5TpM9GwGPh4TF3uu75qwKapI+FSRR2sWsAPwTq6IqopH0GCHl4ox+EiozNJw8Fkb1kcG/P9lkaWK7iRzeQ3/HxWizhLaCmiB9pxcR5D91UYOwTVlK0bgvB+C31Hp0kY/wBzPlvE352vUF7Uv3NxGwMjawcmgBdIQsj65KlRls4S3mpougBcfyXita/jVs8v45HH5r1jOVRprKl19oYbfK/1XkjgujU+nDjj+p81CW/WZp/Wv2GwFrskQ2FZNb8LB8ysq0brfZKpr4bELbzT/UD6LzMn4aGsbeLavdpHqNDHwqGBn4WAfJPoAAFkLqSo+kjHbFJexnc4SWpqeL8Ty4+4fus3gkfFmH/zqg/C4H0Vtm+YevxtvtHFc+//ALKPlWEmoowR7LNZ87X+q11XGDHD5dnyWq++8RcfqkbgCyVIlWZ9eYvOM4bXc9oYb/mV5K3DXT4ZUVzpNIY8DTb2iV6Fnep3xOS/IcMfILLUDGVmXzSwyxtmE2tzXu03FtlvrHthjh9D5SGR+dlyr3lX6IzVXhJjwZlc6QduQsDLd3W6ob6JLrX5nqIYqGkw+GVshgBMjmG41HuWPILn+a5I8o9fTSlOFyNRT49QuoaVtZTSSS0oszS4Brh0us9i1fJiFbJUSe08326eCvMMyxPWYZ6zok1Pe0MAtYtPNyqsew3+G4lLTjVpaewXWu4dCoW2+CMPkrI1Hsq2hPsam2BSY2q51SY7E1WNHTvnmjijbqe9wa0eJUWFnJbXJOGl8zq17bhnYi25uPM/471lOW1WcGpzeXByN7lDCGQiGMC8VM0XP4nd/wBVtAoeGUgo6Jkf3ub/ADUxXxx2xO3Q6d4MKUvxPl/mITYXJ2HNJFI2WJskZuxwuD3hVmYav1XC3hptJL2G/X5J7A368FpT3Mt8Nl0eW1j3/U0Woi9Q8C7Sv/JPWSzdFprYJR99lvgf3WtVBm6LVQQy9WSW9xC10kqzL6nL4tj36Of05/Y81zJUt9VipxJKXEaiHOuCL9fFZMtuVfYnQzSYjVcJhc1v2ht0HeqhzCDbquGcdk3H4PN0zisao9EyRS2o8OZbd7uIfiSvSljsp0+ipgYBtDDb5ALYquDps7vCVeKU/lsCsBnWp01NZID/ADMNh52v+ZW/Xk+eKnVS4hID/Oy6B5X/AEC9LS+ndP4RTxh3DHj/ALpI8xlUORTJuqhyFcCOmBGeminXpoqx0o5QhCkkVCEIDpvNWWF0bqyrjhbsXm1+5VzVdYBVx0deySUHRYg25i6qzHM2oPb2XP8ADaKSnqBTGTiQN1anEWdbwVZGztWHM7Kzlq6WnpJoqWV0r5ti4tsGt7kxg8XrGK0sf4pW/ms74s89SkotyPY8p0/DqYmAbQwgfIBa9Z/K8f8A+Il8mj81oFOBeg6vCo1pU/m2BWYrcuVNVVzTCqYziPLhYG4WnKF0xnKCaXudWo0uLUpLIrrkyDcnuM0kklSy8h30tOw7leYbg1NQBpb2ntFmkiwb5BWaLLFQinZTHosGOSko8oEEouALnZZTMuY4YIHw08oAOz5B+Te8raGNzdIvqdTDTQ3S/Re7KfN2LNdNLM1wLIhw4v6x7/8AHcvO7Fzu9xPxKm4jWvrZtRGmNuzG9ymZcovWK7jPF44d/N3T9VTVZoypR/DE+bi5QUs2T8UuX/pGvylg+gQwOHs/aTHvPd9FvwLDZVuB0fqtCHOFpJe07w7grNZYo7Y89s93w/A8WHdL8UuWIsnmus4lTHSMO0fad5nl/jxWnnl4MD5C0u0NJs0XJXm+LNxCWbieqVDnyP1uIicbb8uS7sDUFLK/br8zl8XyTeNYIdy7/I2GVnAUs0Q+64H5fsr1Z3LbZYqmZskUjA5oILmkdVoguLHJyjb7Orwxv7LFP24GK6Lj0E8X42EfJeO5ljuyCS3Ilp/Ne0nkvKc1U2iOqjt/MzXHlf8Add2L1Yckf1ODxaO3NiyfmjGhmogDmdl67laHTVgW2iit+QXl+GxcXE6Zlucgv7t167lhn2dRJ3kNXlLnIkY41v1eOPxbL5KkQTYXK6z6ULIsueIz8Q+KOIz8Q+KEWjpFlzxGfiHxSh7SbAg+RQWhUFCChJjs3y3xBjekcV/j/wBl1leH+XRD/Vx3+VlAzDJxsYqQOWsMHyCvcrx9uokt0DQtdXx5UPhWfIYfv/E2/wDl/BokiVNzP4cMjz91pKyPrm6Vnl+cqjVHXvv7cmgfG30WAIWszRKTSxNJ3fIXH4fusuWrbXOsqj8JHymhe6Ep/wBzbGwF6nkym0sw6O3ss1n4X+q8xjjL3taObiAvZMrQhtW6w2ij0j8vovPlzKKN5LzM+KH1v9jVJClSE2F11H0p59mqXi4jWaT3Rj5D6q7yvEPW5XAbMj0j/HuWarn+sYgHc+JUavcLn6LYZYZalmkI9p9vgFprf/2hD4R8hoPvtdv+rZdpHGzST0CVRcUk4OGVMnVsZt8FSKtpH1k5bIOT9jyXOVQXUDzfeae/5lYSSRzVrM3PuaaLuDnH8lkpgtda7zNfB834cvuU372yDO9zjuVHbtIFJlao5bdy5j2Y9G8wrFsOhoaCJwjYe1I8mU9hwHM+JtyWNxiqbWV0krGaGuNw3UTb3lWlBlysrKJtQx8LI3khvEk0k2VXiWHzYfVugqG6ZG897qkUkzkwRxRyPa7ZEY1SompqNqmQtVmdM2S6KnfPPHDELvkcGtHivaMo4UyERMa28VM0b/id3/VYHJOGl8jq57b6Tw4h3k8z9PevZcMpRR0TIvvWu495WSW+f0Rw4ofadSl/TDn9fYlhF0KLiNQ+moZZI2OfIBZrWi+66krdI9yclCLk/YyuY6r1vFeE09iHsDz6q/y67VhTR+F5Cws8Nd/EIAKSpID9T3cJ3X3La5bEjIZo5Y3ss4EamkdFfUzrLHFHqK/yfM+HSyS1ryzX47/9F0q/H4uLgtQALlrdQ9xurBcTs4sEkZ5PaW/EKsJbZJn0eaHmYpQ+U0eV1wbDR1cxIBkY2MfFZalh42JQRge3I0fNX+YY3Npmc+y8tP8Aj3Kty/FrxqIn7gLvl+6a5bM0n+p8jpZbdO5fH+j1LK8faqJfJo/NaFVGXI9GGl/V7yfhsrdYYlUEfSeHQ2aWC+l/uN1Egip5JDya0n5LxTOU38jgYTu+QuPuH7r1/HpeFg1Sepbp+Oy8SzlLqroYr+xHf4n9l3w9Omm/mkcGve/W4ofCbMrMeahyKVMVDkK4Ud0Bh6bK7emyrHQgQhCEghCUKQdNU2ihdNMyNgu5xAA8VDaptDI+Kdj4yQ9pBaR3qGZTuuC6kwqSJ0TWPbNxCWjRfmDYhXGV6UDMcbQ4PELXOLm8r2t+ZXFNM6aeOnnk+3eCHloA0DnpHieqvMtUkcOI1EkbXNtC0Oa43LSTe3yC55v0s8XUZZLFJS+D1DLkejDNXV7yforVRMLj4WGU7P6gJ9+6lreCqKR72lh5eCEfoiPXVcdFTOnm1aG2HZFzuqxmZaGQuDWzdm17tH6rjN0unD4o7+3J+QWHpcRhbXPpjfW+W1+g22W+WKhp/MXdnka3xDPi1Dx4qpKz1SNwexr2m4cLgrtVWXqnjYeGE9qI6fd0VqsYvckz2cGVZsUci90UeaWTHDQ+J7g1rvtGg7EHvXk2MNkbiDw9xcDu255DuXt9VC2oppIXjsvaWryPMtI5jNbhZ8Lyx/l/3XXXmaZxXceTwvEYPFq45PaSr9UZ0AkgAXJ2AXo2U8IDeDA4XDPtJT3nu+nuWQy5R+sVpnePs4dx4u6fqvW8Eo/VaFpcLSSdp30C8xLfOvgjDi+06hQ/pjy/9IsUIXL3tjaXPcGtHMk2XUfR9HSFGNfRt2dVwNPjI0fVJ/EqH/baf/mt/VCNy+SUhMMraV4uyphcOXZkBT4QlNPoFgc4U966raBtLHqHw/Zb5ZbOEVp6aa2zmlh92/1XVpH95tfumjyPGYXpdy/paZ53l2PXizXfgYXfT6r1nL0ejC2m3tuLvp9F5pl2Dh1laSPYOj5k/QL1bDo+Fh1OzuYLrzYL71/Q5vDlv1Up/C/kkqszFLw8Fn3sXWaPeVZlZ/N0tqGCLq+S/wAB+67sEd2WKPU8QyeXpckvp/J5hj9Q719rA4jSwcj3qDDWTR30yO38VxjE+vFqg32D9I92yew5jXRSPLXnawsPy8Vz6iW7LJ/U8LFHZhjfwciWWaZrS95LnAe0eq9VyxF/K5HdI4w0f49y84p4muxqiiaHbEE3HQbr1LK8dqaaQ/efb4D91zrnIjTTrzNXjXxbLxDiALnkEKNiUvBw2okvbTGbfBdaVuj6SctkXJ+x59PJxsQa6/8AOSud+ZWyy0y2Hud+KQrAPmDMYooifaD/AMrBegZaeDhrm9WvKtq3err4R8n4Ov8AqFJ+6b/yXCgY08x4PVOHPhkfHZT0xVwNqaWWB2wkaWqINKSbPqc0XLHKMe2meL5lJNRAzoGE/P8AZUhatfmfB6mNw1RniRXHLZze8d6zdNRVFXLw4InOdexNrAeZU61PzXL2Z8vpXsxKMuGuxzBKY1GLQNtdrHa3eQXsGWoCylkmcP5x1h5BZzLGVnwx6pQWh+8khFi7wHgt1FG2KNrGCzWiwAXJji3Lcz0tFglkzefJUl1/5HFGxCXg0FRKfuxk/JSVQ5qqxFQCnae3Mdx/VC7MUN81E9LV5lgwTm/ZGNi7WIRD8DHO+Nh+q3+BR8PCYtt3Xd8SvPMLkFRV1kzd2tLYmnyuT8yvTaOPhUkMf4WALPNNZNVOS/I8HwTE1kbfsv55H1T5nk0YM9t93ua353+iuFms4S2hpor83F3wFvqt9PHdlij2PEp+XpMj+n88HlGZn68Uc3oxgb9fqs/K1XOKvEuIVD783m3u2VZKAufNLdlk/qeXpVsxRj9Ctlamo2fai6lytCjnZ2xF1Q9BPg9DpYA3CsMhNE+oGjWSCQGknqshmx2rG6gcXi2dbV9Pcm/W8RFMCJqgReyDrdp8lCmhmAbJIxwa7cEjn5KiVM5MGF45uTYzG1WNDTvqaiOCIXfI4NaFCjC2+RsNL3vrnNub8OEd56n6JOW1WaanL5cHI9ByjhTIRE1g+xpmgA/id3/VbBRcOpRSUTIh7VruPeeqlK+OO2J26LT+RhSfb5f5ghcSSMibqke1je9xsmDiFE02dWU4PcZW/qtDs3K6slIUX+JUH+20/wDzm/qu2VdPJbhzxPvy0vBuhG5fI+EFAQULHmmaKcMmro7bNeXD43+qpcsRj1yeTo1gb8T+y1+b6f8A0i+w2mi+fL9FnMqxE0krrbyS6fh/3V/EOYQn8o+JyLypZsX/AC/k9NwmPhYZTt/qXPvU1cRsDImsHJoAXSzSpUfZ447IKPwiizbJpw1kY/8AEkHy3XiGZpeJjdRvs0hnwC9jzhL9vTRX2a0uPxsvDMRm41ZPLf25HH5rqy+nTRXy7PBk/M8QyP8AtSX+yvlKiSFSZSoryuNHpwQy5cLty4VjZAhCEJFQEICA7an4zYphqdYVDKSJ8Mrgbgr0XIcRfhckh5zT6QfIAfUrzSMr2LINNpw3C2Ee2eIfeSVhl5SXyeTr43GMF/U0j0tjQxjWjkBZdIuO9ISF0nv9GVzhLepp477NYXH3n9l5NJVONS6VrrO1lwPvuvRM6VOiprZL7Qw2Hnb915TxV0arjFjj+p8xFebqs0/rX7HsmU8QbJJDID2Klnwd/wB7hbILxvJOIEwyU+rtwOEjPI/v+a9fppmz00crTs9oK4MLq4/B6Hhk9u/A/wCl2vyY6sTnHD2+tPJH2dSw3/3h/gLbX8VU5jphU4VI4Dtw9se7n8l36eahkV9Pg38TwPNppV2uV+hmspYS1vBhIBbGNcp/E7/H5LdhVmA0fqmGsD/5yTtO+gVncLlWNY20ueR4dgeHCnL8UuWCzGbq8NjbSB1hbXKfDoPqtFUTsgp5JZHWYxpJXkWcMWcQ4F321U658G/42XXp0o3ll1H+TDxXM9i08O5/x7lZiTXyufVv0hpdpa3qB0VXrbfkPgn6mfRhMAJ3e4uVSZt1wSbm3J+5yYsdRr4NtlGUOhqYxa7XBw94t9F67SycWlik/EwH5Lw/JtSP4nJFf+ciPyN17LgcvEwqG53bdvwKpj4yNG2gezVTh8pMsFR5ri14W2TrHID8dleX8VBxmITYRUs66CR5jdd2GW3JF/U9PWY/N004/RmEwultPLYbzzA/ID9V6S0aWgDoLLC4AwS4lCzoH6vgLrdA7c1nkhsz5PzPJ8CTeKU378fsCyWcJR63Cy+0cZcfef2WsJ8V53neq0SYhID/ADUWkfD911aTjI5fCZ0eMy/6ZQX9TSPMJp+JM+Qn2nE/Ep6CudHEY23sXA3uqsvVrh0MT6WWaVhfpIAAJC85/JnKMYx5LvK8jqvHXzO+5GXW7r2C9hwGPh4VF/Xu75rzDK9LHE2eeNjmcQNbpcb25les0bBFRwx/hYB8lTHzkbK+HpT1U5L2SQ+qnM0vDwWQdZHBvzVrcd6zub5f5PTxA+08u+A/dehp47ssUd/iOTy9Jkf0/ng8vxurdFjTXMPahDSPPmvQ8qYpFIWOa77KpG3g7u+i8kxaoEmLVTr7cQge7ZScFxyXDJiLF8Dzd7L/ADHiuTUNyzOa+TxcWKeKOPJDuP8An5R9BXSrKZdzXR18LWOnDiPvdR/vD6rUMe17A5jg4HqDdWjJSXB9Fh1EM6uPfx7oJGMkbpe0OHcRdcMpoIzdkMbT3hoCdQrGrim7aBKkuq3EsbocOjc6aZpcPugj59ymMXJ0iuTLDFHdN0iZU1EdNTvmmdpY0XJXl+a8eMkzyDaaQWY2/wDNtUfMudjWPLKYh1vZt7DfHxKxclQ6SR0kjy57jckncrZ5Fgi1F3J/4PC1E562STVQX7t/+D0HKEGuhgHWaa/uvb6L1Eclgsm0+kYcw/cjDz8L/VbwFcOH3Z0eExuOSfy/4Ok3JFHIQXxtdb8Quu7+KLrc9hpPsY9Tpf8AZ4v+WEep0v8As0P/ACwn7jvRfxQbV8Ec0VJ/ssP/ACx+ioM2UtGyjgDaWAPdJsRGL2t5LTkrJ5vlHrNPHfZjC4/H9l06VbsyPN8Vl5ejm178f5PPsyxsbR0sETWta6R8mkCwvyVVmy0MdDSf6inFx3ErmHMlc3WxjY5Wh7nM1x6i256KixCrmq6l0tQ8ukcbklcUvVNv6nnabBOO1S9haGnkq6uKnhF5JHBrV7jlHCo4GxhjfsaVoa3+s7v+q85yBhnEdJiD23N+FCPHqfp8V7Xh9M2ko44Ra4F3HvPVZpb5/RHRjh9p1Vf0w/n2/YlBBRcd6i4jVtoqGWdxF2jsjvPRdKTk6R7M5xhFyl0jLZwxNgkdGXfY0w1P8Xf4/NeVz1BnnfK8DU83Oyt83YkS9tLqu954kp/L9Vl+MtdXJKsUel/J81gUs8paifcuvy9idrb3D4LaZQqB6iwi14ZvqCvPeMtZkio1GshJ6NePmP0XnZF6bGrg44ty9uT2xpuLjkUKPQSiWhgffmwfkpBPiupO0fTRluin8mazhF2Kaa3Ilp/NUmXKQMnp4bc5i8+VyfyWpzNHxMGe4c43Nd9PqqbK7Q/EGk/ca4rfMt+mj9JHy+sxf9zjH2lT/Y2KQov4pCQsT6owWdarh1VW++0MFvfa/wBV4vK5emZ8qv5FiMl/52XQPjb6Ly2Ry6dXxsh8I+c0X3k8uX5k/wDA1IVGenXlMOK5EevFHBSJSkUmgIQhCQQhCA6BTjSmgu2lCrJDHK4osfxWijYylxCohbH7Aa+2nyVE1ycDlVqzKUE+zUDOWY/6brP7f7Lv/LHMX9NVn9v9lmA/xS8RCHu+S5qsaxCsa9tVWzSh5u7W69/NQ+KoXEKOIUdvszWNLpFnS109JMJaaZ8UlrammxsrSLNmOxMDI8XqmNHIB+yzIkXQkVa9woU7XZqRm/MH9M1f9v8AZJJmvHpY3MkxercxwsQX81mRKuhKp5DUnw2aVubcfY0NbjFWGgWA18kHN+YP6Zq/7f7LNcVcmROQt3yaGfNeOzRlkuLVT2Hm0v2VXUVk9VNxJ5XSPtbU43UAyLqB2qQDvNlNuqshwt7n2TZRMwNEjXN1C7b9QmphJA/RK0tcOhFlc10RlxiGEAlrQxvLoqjG6gSYlO5puNVh7tlRcmWOW9pBT1ktPM2WCR0cjeTmmxCtoc147C3TFi1UxvOwesyJF0JFavc28tJ7l2aoZwzB/TNX/b/ZI/NmPSMLH4vVua4WIL+azIlS8ROSWpPhsv4sw4rC8OixGdjhyLXWTxzhmH+mav8At/ss1xEhkTlu2UhDYqjwaM5xzF0xqs/t/sq2sxnEKxj2VVbNK15u4Pde58VVmRcF6lNrpmjhurdyP8TdWtLiYp6BrInkS8S7tuiodSnU1IZaOafXpEVtrc7qGiuSEWvUWlRjdRFUPkw+rmibIAXBptunW5xzEAAMarLDkOIqc0hGHmqL7DXoDbc1D12KhJexGOMY/gNOM45i/pqs/wCZ+yZnzLjNSQ6oxOpkIFgXP5LP8RHEKsm1ymWlHeqlyiaZiSSTclKJVB4iUSKKGwsY53MeHMcWuHItNiFdUOa8aorCDEJQB0dZ35rLiVdiVRRm8auzeM9I+YWixmp3f70A/VdO9JGYSNpKYeUH7rBiXxS8VTyXufVs1dbnXH6sESYg5oPRjQ0fJUNRWzVDtU8z5D/WddQDL4rgyqXKTVWZ+Um7fZLMqTiqGZEnEVaNNhf0uYMVpQwU2I1EQYLN0v5BTBm/MH9M1f8Ab/ZZUSLsSolXRCg4cR4NSM3Y/wD0xV/2/wBl1/ldj/8ATFX/AG/2WXEvil4qcj1/JpTm7MH9MVf9v9lw7N2Yf6Zq/wC3+yzplXBkU8krf8mgdnDMXTGqz+3+yhVGYcYq3n1nEqiXUNJLn8wqh0i5bJZ9ypTa6ZMo71UuT0TLVDTDCG1EEEVRVdrUHndu1gAPHvWSzEIG4lIKendTsGxid909Ve4bmDC4cPa6WmcyojY1hETgBJY3v8t1lsbxI4jiM1S4Bpkdew6LOKdnDp4ZPOlKV0d0OL4hQx8OjrJoWX1aWOsL96tG5xzH/TdZ/wAz9lmA5dh6vVHoKO3lGnGccxf01Wf2/wBk3PmnHKhobPitVI0G4Dn7LOiRBkUptcpkSi5Kn0TpqqSaV0kshe9xuXONyU0ZfFRTIueJ4p2FBLhEzi+KkUlfUUkvEppnxPtbUw22VXr8V0JFFEPGmqZp4s2Y9EwMjxera0cgHp0ZwzB/TNX/AG/2WWEi6EqCpJUmaWbNWOTxmObFqp7DzaX7JuHMeLwO1Q4lURu72vss/wAVHFS3VFHjuW59mlOcMw/0zV/2/wBk27OGYrf/ABqs/wCZ+yzpk8U26ROTRbvkn1uKVtYwMqqqSVoNwHOvuq57ly56bc5Wbb5ZaEFFUkI4ptxSuK4KGyQhQhCksCEIQAhCEALoLlKhB2CugU1dLdQRQ7qS6k1dF0Iod1I1Jq6LoKHtSUPTF0upCKHw9LrUfUl1KKG0f1pC9M6kmpKG0dL0Nk0m6aulYNTgFIotxjVcYOGJja1r2F/iquR5c7dbHB8Phho4o542umqgT2hctbbZY+rZw5nN7jZUi02c+GcJSaijkOShyZulurnTQ/rS60xqRqQih/Wk1pnUjUg2jpcuS5N3RdCaOwd1oMN0T4TLTskY2UyBxDnWuFm7qXR089S4tgYXkC+3RQ0Z5YKUe6LbFJY4aKGkZI17mkueWm4BPRUmrdOmmndI9mg6mAlwO1rc7qKTYokMcFFUmO6kak1dF1JpQ7qQHJq6LoKHw9dB6j6kupCNpI1+KNaj6kalFEbR8vSF6Z1JNSknaO60a0zdF0JofD0oemNSNSEbSSH+KXWo2pLqUURtJGtIXpjUk1INo8XLguTepJdSSkOaz3pNS4ukuhNDl10HJq6LoKHdSNSaui6ChwuSak3dF0FDmpKHJq6LoKHw5LrTF0upCKH9aNaY1I1INo8XrkuTepJdBR2SuSVzdJdC1ClcoQpJBCEISCEIQAhCEAIQhACEIQBdF0IQgLouhCALpbpEISLdF0iEIFui6RP0MkUWIU0lQ3XCyVjpG97Q4Ej4ITRvMuei+txLD2V+LVrMNp5GhzGFup5aeRNyA337qwr/AEWPpKX13CcRGIsjGswloa6QDmGuBIv4LX5xwMZ7wCldguKxCFjzI213RyXGwdbcEfqvP2U2dfR7TSth4baGaQF0sbWzR6uQ57tv5C6s0iZJVyTMjxz5qxqqiNQ+lpaaMP0tYHczYN39/wAFZ13o1wSarldJmYRPLzdh4XZPd7StvRVhQoaOvqpHaqiokZxLCwGxdb/zLK4l6KcwVmIVNV6xQXmldIbvdfck/h8VWMVVpGOHHjSUoLszueMtYdluSjZh+K/xB04cX7MswC1vZJ53PwU3Kfo3xTH6VlbUStoKJ4uxz2lz5B3hvd4lQ8Byq5/pGhy/XOjkEEx9ZMRu0taNThv8FrPTBmWpp6uLL9BK6CFsTZKjhnSXX9lm3QAXt4q1Ls3r3Cs9D4NM52GY22WZo9maIBpPddpNlgcNwCpqM30+AVjX01Q+oEMu1yzvI79t11lPMtXljFvXKVola5hZJA55DH35Xt1B3WyyXiT82elhmLzUsdO6Glc9zIySLtboBuf94JwxwzN59yzT5VxOmo6eskqnSw8VxkYG6dyBy8ijIWVWZsxOqp5aqSmjgh4hexgcSS4ADf3qT6War1nP9WwG4p444R7m3Pzctd6D6ZsOG4viDxYOlZHfwa0uP5pSsilZj8KyfDiXpArMvR1sop6XiaqgRguOm3TlzNlq3eijB2zmB2ZXia9uGWR6r+Wq649DzTXZmx/Fn83i1/F7y4/IKlzBkvNGN5wxGqjwqSOOoqXFk0rmtaG3sDe9+QCVwTwQs7ZDq8qxR1bahtXRSP0cQM0uY7oHDxtzWh9H+TIMUyz/ABOrrHwslkI0aBYBh2Nye+6tvS1XRYfkuiwWSbjVkpjvc9otjG7z5m3zVthuCVdR6IKXCaFzI6mpo27yEho1u1OvbwJ+KbU2VlBSVMq5vR/hFRE5ozFbiPLnuaIzrPO3tfJeU5loKfC8fq6GkqTUwwP0tm27Wwvy25lbaT0cZkw+gqZfXqFkLGOkk0vdyAufu9y81c7Vuq1XsUjHbxVGnyHlZua8WqKWWpfTRQw8QvYwON9QAFj7/grPPuQ4sq4XTVlPXS1TZZuE8SRhunYkHY+BWk9BtMGUuL1zxsXxxA+ABcfzCnZnk/j/AKFhXk6nsDZ7n+rIWn5Eq1cGtcHluUsAmzLmCHDonmOMgvmlAvw2DmfyA81rs4ejmiy5lufE24rUTPjcxrI3QtaHFzrcwfNXWSqRuUfR5VY9Owev4g0cBp57nTE33k6j4J30zTOpco4Zh+sl8k4uTzOhn6kJSoVwZF2RqeL0cjM09fMyV0AlbAI26SS7S0XvffZYqCN09TFCz2pHhg8ybL2T0l2wr0XYdho7Jc6CG3+43UfmF5pkWk9ezvg8BFx6y17vJva+ihrkhouc/wCS6bKVLRvixCWqlqXubofG1oAaOex7yE5m/I1PlvLFJiRxCWWonexnBdG0NBLS473vtZXvpUJxLPuAYSO1cMuPGSTf5NTnpzqrMwiiadryTEfBo+qlpE0jzTAaBmK47R0Es4p455Qx8pt2B1O+y9Mg9FOD1D9FPmV8r7X0xsjcbeQcvIl6h6DqMPxfFKzSPs4GRA26udc/9KhEKiXL6K8FhlMcuZzHI3m17Ymke4uWdyxkimx/MuMYfHiMraXD3aWTsja4yHUQNr26ErP5xqhX5xxep5h9U8NPgDpHyC9M9CsLaXLmLYi8WDpgL+EbLn/qUqmyeLPKMapIsPxutooJXTRU8zomyOABdpNr2CvchZUZmzEaqCaqkpoqeEPL2MDiSXWA39/wWYqZnVFTLO43dK9zyfM3+q9e9CFOIcJxfEHiwdKyO/gxpcf+pQlbIS5G/wDNLhjnmOLMTzKNtJjjJv5B11is4ZLxHKr431D2VFHK7SyojBAv+FwPIrPVlS6pxOesBIfLM6XUNjcuJ5+9ey4vPJiXoJFViTjJOaWN+t3MuEgDXeZCnhk0mZLJOQIMyYBJidXiMtI1szmANjaRpaBckk+J+Cuf82GA/wD7qH/+X/uWhyvg9TN6HY8PoixlVXUshaXkhoMjjubeCw8nojx6ON0jqjDw1jS4nW7kP+FKFESjyfh1X6QZsuRYtI+BkRcypYxrtTg0OI526n4Kpztl4ZYzAcPZO+eMxNkZI9oaSDe+w8QVzkSsFBnjCJ72b6w1jj0s7s/VbP040mnEsJqwP5yF8R82uBH/AFKK4HsZfImUn5sxGoifO+npaePVJK1gcdRPZaAe/c+5TKHJtFiHpAqMvUeIzPp6aNxlqeG2+po3AF7WuQPitzS6fR56LDM8BuJ1I1WPMzPGw/4W/kVRehCmdNi+LVzyXObEyPUeZL3XP/SppCjFZqwNmC5pmweimlrHRljQSyznOcAbADzC2GDeiStnpGz4ziDKAkX4TGB7m/7xJAB8N1a5EoY8a9JOYcdmaHimqHMgv0cSQD7mt+axHpAzPVY/mCpjEzxh9PIY4IQbNIBtqI6k2v8ABKXYpdl9mL0VVmH4fJWYTXCvZG0vdE6PS8tHMtsSD5LM5Hy43NOOuoJKh9PG2F0rpGNDiLEACx81Nyhn6vyvQzUkdOyshe8PY2aRw4e29rd+y1XoVgE+J45iXDDAdMbWjk3U4uIHwCUmxSYsnoswSKR0cuZyx7TYtc2IEeYLllc75UwzLdJSSUOMevyTyFpYNHZAF79klaLH/RfmDFcwV+ICehDamd8jQ57rgE7A9nusvPsw4LUZfxmXDat8T54g0uMRJbuLgbgdCjDK1CEKpUW6LpEIQLdF0iEAt0l0IQkEIQgBCEIAQhCAEIQgBCVCECISoQCISoQCISoQCISoQCISoQCISoQCLR5FwOhzDmRuG4hUywMkic6MxEBznjcDcHpf4LOrqKWSGVksL3RyMIc17DYtI6goSb/F8hZlwPHH/wCTLayakNjFPDMGv5bh1iN7+5b7EKiswj0XTf5Uzsnr3QujNyCXvcew245kbXPgvMKf0lZrghEf8QZLYW1SwMc742VHiuN4pj1U2XFa2Wpc32A42azyaNgrWiW1R7nlyR4yBLXYfFJNNUMkljY0dpzvZAHwXl8+E+kCSQlsONC56TvH/qV1heNZmw7C6SgpMQoI2xxARQvgBdbnzIVTU+kvNlPM6N9RTBzTYj1VvMKqlF8IwwzxOowfREyFXuwn0jwSYu9zJHvkp53zOuWvcLXcT42BWq9JmR8ZxTMZxTCaf1qOaNjZI2va1zHNFuRIuCLLymomkqamWeY6pJXl7zbmSbn81pMMz/mbDKVtNBiJkiYLMbPG2TSO4E7qb9mb38mqwD0b0lBhFViWdpOBGxtxHHNbhjqXEcyeQATXogqaAZ0xRlOwwsqID6rHI67tIffTfqbWPuKxGN5kxjHnN/itdJOxpu2PZrGnwaNveqyCaWnnZNBI+KWM6mPY6zmnvBS+RZ6HnHIWY63OFfVUdIKmnq5jIyUSNAaD0dc3FlrHww+j30Xz01RUMfXTteBp+/M8Ws3vDR18PFeexekvNcUAj/iDH2Ftb6dhd8bLOYri2IYxV+s4nVy1U1rB0h5DuA5AeSm17C0es+iJjcOyLimJOHOV77nujZ+t0ejDO2I45i9TQYzOyWR0XFpyI2s5HtDbnsQfcV5xR5vxiiy5JgdPLC2hkY9jm8EaiHe12ufVVmE4lVYPicGIUEgjqITdjiLjcWNx1Fim4my8z9hlVTZ9raWaWWYzyh0L5HFxLH+yL+F7e5e0ZopcSbgFNR4KJGzRlrdUZI0ta23ReF4vmrFMZxWjxGvdA+ppLcNzYQ0bO1AEdd1qaf0p48I7TCmkf+LhBvyChvsyyU4tHWa6LNbKEukZiXAihJqJeK4MI63F+S83stnjnpCx7FcPqaGeSBtNUN0PayEA28+axt91XojHFQikj2fI/wDoj0N19fydIyomB79tDfyR6Nom496L6zBpZNIbK+Bx6hrrO/VebnN+MHLH8A4sQw/Rw9AhAda9/a581zl3NmL5bjnZhU0cbZyHPEkQfuNgRflzV7NrR6JmrEmYv6ScBy1R2FHQVLHStbyLxvb/AIWi3vKg+mSuj/yowWCXeKnZxpB4OeL/ACavPcMxuuwzGxi1NI01oc53EkYH3Lr3Nj13KMdxuux/ETXYlI18+gMuxgaABy2Hmosiz2X0oYDX5nwXD5sEDakQvdJw2vA4jXNFnNJ2NrfNVHo1yLiGDYq7GscaymMMbmxQl4JFxYucRsABf4rA4JnTMGB0wpqCvcKcezDKwSNb5A8vckxrOeYMcpzT1+IPNO72oYmiNjvMDn71Nrsm0a3D66LM/pxhrKc66WBxMbvxNjYbH3ndSPSpgOO41mmKTD8Lqaimgpmsa+NtwSSSfzC89wHHK7L+IGtw10bJzGY7yRh4sbX2PktH/nRzV/tNL/dWqL4Fr3MziuB4pg3C/ilDNScW/D4otqta9viF6v6H2DD8lYpiTxbVM91/CNn6krzDMWZcTzJLBJissb3QNLWcOMMABO/LyT9Fm/GaHLsmCU0sLKGRr2ubwQXEP9rtc+qJ0yE0mUL3ulkdI43c8lxPid17PgP+h/QVUVHsvmp5pAfF7tI+Vl4ur+qzfjFVltmBSywjD2MYwMbCA6zSCO1z5hE6CZn7dF7jkWkqaf0PzmjhdLVVcdQ+NjebnOu1v5Lw9azDfSHmLC8Np6Cjnp2U9OwMjBpmkgefVE6CY/hHo0zJXVkcdXRmgp7jXNM5uw62ANyVpvSvi9JQYHR5TwxwJjDOK1pvoY0dhp8Sd/d4rJ1npHzVVwmI4iIWu2JghbG74gXCyzZ5BUioc4vlDw8uf2rm97m/NLXsLR7vnShxiHIOH4bl+KpdUsMMbvVXFrmtazfcEbXsvMqnCs+RUsslSzGWwMYXSF879IaBvftcrKR/nSzV/tNL/dWqPX+kbMmIYfUUdTUU5hqIzHIG07WktIsd+iltEtoycMjoJo5mGzo3B7T4g3C+jMcwaLM0uXat7Q6mgn9akB6tLLge92lfOK11H6Rsy0eHQ0VPVQthhjETCadpcABYb9/ioTohMmelnMH8XzMaGB+qkw68YsdnSH2z9Pctb6ImDD8jYpibxbVM99/CNn63XjLnFzi5xJcTck9VfUeb8YosuSYHTywsoZGPY5vBGoh3tdrn1RPmxfJufQlikXrOKYfM8CoqC2oYCd32uHAeO4Kz+L+jTMjManjo6MVNM+Rzo52ytDdJNxe5uD3rF0881NUMnp5XxTRnUx7HFrmnvBC1kfpLzWyn4X8QY4gW1vp2F/xslr3Fr3L3G8mYDlXJgqMbkfPjMjSImRTFrXSHkAOrW9T+qv8A0SU8lLkCuq4oy+aeaV0bWjdxaywA99147iWJVuK1bqrEaqWpndtrkdcgdw7h4BX2DZ9x/BcLiw/D5qdlPFfSHU7XHc3NyefNE1YtEr+DekK1zFjl+v27/wD3LL4pHXRYlPHinG9dY60vGcXPBt1J8LLWf50c1f7TS/3VqyOI1s+JYhUVtW4OnqHmSRwFgSfDojDaIyEqFBURCVCARCVCARCVCARCVCARCVCARCVCARCVCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAUrD2cSqjZ1c4BRV3GXBw081DIkrVHpElRTurqlsMIdV0sd4y5xINh3eC88rZTLUPe43LiSSn5YauIsMrZGGQamk3God6Yq6aamlLKiN0bxuWuFiqRSRy6fDHE+HdkdCELQ6wQhCAEIQgBCEIAHNabAqCnkw+oqamF02gta1ocRufJZpuzgtJQYyyhwhkUEjmzmXU/ba3ddUldcHNqd7hUBvMNBT00VPLAx0RlaSY3G5Czyusw1sNbWmaB7nNc0XDhbSe5UqmPRfApLGt3YIQhWNgQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBP0bdU7QepsmF1G4sdcKCJK1RuMTpTPmGmgawlsbY2cug5rP5nmE2M1L2m412B8tl1/lJiPq3B9Yda1r2Gq3nzVNI8vdclUjFrs48GGcJJy9uBBHI4XbG8jvDSUpikAuY3gd5aV7Xl+obgHo1pquRhcIaYzuYDYuLiTa/vCgYP6RaPFMThoZ6CWDjuDGvLw9tzyuLLh+2ZG5OGO0vqez9ngq3Sps8gQvQvSpglHRSUmI0cTIXVDnRysYLBxAuHW7+d1k8s4O/HMepqFtxG52qVw+6we0fp711Y88cmLzekYTxOM9hWCKUi4jeQeoaVwvo2Crp4684bD2XQQMk0Dk1pJa0fJeB5hpPUsxYjTWsI6h4Hle4+RWOl1f2iTjto0zYPLSadle1jn7Ma53kLocC02c0g9xFl6X6H6Y2xSq6nhxA/En6LG5xqfW834pNe49Yc0Hwb2R+S1hn35pYq6KSx7canfZTNa57rNaXHuAurWlwp82H1NS9xjEAFmlpu4laf0SU+rHqyp3+xp9IPi5w+gK0WJSR4pm2ahEreJHVQtc1x3LWgE2991nPU1leOulZlmxyjijNPtpHm8mEvZhDq17i37ThhhaRfxuqkjdeselmr04dQ0195JXSHfuFvqvNcEpvXcfoKf/W1DGny1C6vp8zy4vMaotLE8eRwuyE6N7RdzHgd5aQgRvLdQY8t7w02Xq3peqi3B6Cm1fztQXkeDW//AFKdEThHojvctcMPJ/4n/wD3LBa28cZ7fxOjo+zre430jxlCLWCF6JyAASQACSegXZilAuYn27ywrQZApvWc7YcLbRvMp/4Wk/nZe2z6KuOpoy65dHoeD3OBAXn6nW/Z5qNWdWHT+bG7Pm9dNje4dljneTSV06B7Z3QaSZGv0aQNyb2svd8q4ZHl/BKPDibVMoMkpH3n2u73DYLTVapaeKdW2Vw4XlbR4M5jme0xzfMELlbn0s1JmzNT097iCmHxcSf0UD0e4J/F8xMkmZelo7SyXGxP3W/Hf3K8c68jzpKuLKvF95sRmDFKBcxPA7y0rhfRL54cVgxOhY4u4eqnl3+85l//AFL54cwseWO9pp0nzCppdT9ou1TRbNh8qqd2cqWMMxAxcUUFSY7X18F1vjZel5BwKgw3Lv8AlBiMbXzPjdM1zm6uFGL8h3m17+Sbg9KMUmIsZJhr46VzwOJxrvaO8i1vddZy1WSUpLFC67LLBFRTnKrPLV2IpSARG8g9Q0r0H0nwYPPBBiGH1NK+rMnDlEEjSXtI2cQOotz8U7h3pLp6HDqajZhUxEETYwROBewt3K61E541PHC/p1RXyoxm4ykec8GX/VSf2CgxSgEmN4A5ktK9+zDjowLAjiU0L5DqY3hB9jd3S/huvPsw+kRmL4FVYfHh8sLqhoaZHTBwAuCdreCzw6vLm5jj4+bL5MEMfDlyYERyOF2xvI7w0lLwZf8AVSf2Cva8v1DcA9GtNVyMLhDTGdzAbai43t8wqP8Azqw/0TN/eB+iLV5ZykseO0nXYeCEUt0qs8vcx7fbY5t/xAhKIZTuIn/2CtNmjHzm7GcPaymfA1oEIY5+q5c7c/kvUc05hjyxhsEzoHz65BE1jX6dgOfy+avk1U8eyOz1S9rIhhjLc93CPB3MewXexzR4ghcr2zLmbqDNU81DJROjkawvLJrSNe3kfzXm2e8Jp8HzRNT0bdFPIxsrGfg1XuPK4KnDqXPI8c47WVyYVGO+LtGcQhC7TnBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBdNaXuDG7ucbDzK5Vplml9czNhtORcPqWXHgDc/IKspbYtloq2ke0Y3gkuI5U/g9NM2AmOOPW5pcA1ttrDyWdy96PosGxKPEcRxBk3qx1ta1mhoI6uJPRcelfEp6Wmw6GlqJYXySPkcY3lpIAA6eJVjketbmHJTqStcZXxh1NOXG5II2J9x+S+ej52PTb1L0yfJ6j8uWXa1yjFekfMUGM4lDS0LxJS0gP2g5PeeZHgALX81qvRphDMLwCXF6uzJKpuoOd9yFu/z3PwWBwjLk9bm8YLKCOFK4VDu5jTufeLW8wvUs05ppMrR0kApTO+Rp0wseGaGN2B5Hy9y6tT6ccNNh5v8AgxxcyebIZrI+NPxX0g4pUyXDauF3DaejWuGkfBUPpMpfV85zSAWbURMl99rH5tWvwb0i0+J4xSUH8MfB6xIIxIZgQ0nltZVfpfprTYZWAc2vicfIhw/Mpicoatbo7bVfPQyJSwOnfJd+i6AU2TzUPIbxp3yEnlYWF/kVDmy1keaZ8z8TBfI4ucfX27km5U5v+ifRJf2XjD7/APE//wC5eNW6BMGKWbJkyRm1z7DJNY4xi1fB7xlXBsFwyKd+BzGaOdwEj+MJBdvS45c1g8ovOJ+lGoqvaa2Sea/xaPzC1OSgML9GwqjsTHNUE/G3yAWP9FdXFDmmSOdwElTTuZGT1dcOt77FZwjJLPK7a4LSabxqq9x30sVXEzHTU4O0FMCR4uJP5AKs9HNN6xnWiJG0IfKfc02+ZC0ufcn4timPHEMNjbUMlja1zNYa5hAt16K0yLlOTLrZ8RxWSNtQ+PTpDrtiZzJLu/b5LVajFDRqMXzVV9WU8qcs9tcWZ/0rympzDh1Czcth5eL3W+gWi9JUjaLI7aRhtxJIoQPBu/8A6Qse+tZmX0pU00V3U5qWNjv1Yze/vsT71svSLguKY7TUMGGQtkbG9z5NUgbvYAc/eqNLHLDCfFcsurksko+/B42kWlq8jY/R0k1TUU0TYoWF73cdpsALlZpexDJDJzF2efKEo/iRvPRLTcTMNVUEbQ01r+LnAfkCtvg+ICfPOYKXV/Msg0jyBB+blQ+iGm04biFSR/OTNjB8Gi//AKlVZQxPi+lGtkLuzWumYPcbt/6V42oj5uXK/hf+z0MT2Qh9WTcAy82f0m4tUSMvT0FQZGgjYvdu0e65PuC02D4gMWzhissTtVNh8TaWMjkXk3efi0D3LjNdfDlrA8QrKc2rK+X7Pv1lobfyAF1XeimAQ5YqKp/Oapc4k9Q0AfqscknkxPM/pFf7NIpQmoL82YHPdT61nTEng3DJBGP+EAfRek5epIsn5GfVVbbT6PWJx1LyOyz8h8ViMlYWcw5ymrqhuqmgldUyE8nOLiWt+O/uW2zRnmmwDFBQ+pvq5QwPkLZQ0MJ5Dkd7b+9dOp3S2aaCukmzHDS3ZZOr6Kz0U10tV/GDUOLpnztncT1Lr3+YWAzVS+pZqxOnAsG1Di0eBOofmvUMr54gzBi/qDaB9M4xueHmUOva21rDvWUz9SU8XpDpJK0WpKoQum3t2QdLt/IK2CcoaqW+NWuvyIyxUsKp3TLXJOc8MZgkOE4u8QOhaY2yPbeORnQHuO9t9lOqsh5cxeJ0+FTmAu3DqaUSR/2Ty+IUHNfo+hNFFJlqmHGa48SN0xOtpG1iTb/umcg5SxrDccbX1zTRwMa4GPWC6W4sAQDy679yxk8W2WfDPa/j/wBF0p2seSNr5MTmHA6nL+KOo6vS7s645G8ntPX9kzgdN65jtBTWvxahjSPDULrT+lPEIazMcVPA4PNHDw5HD8RNyPdsoPo6pvWM60RIuIQ+U+5pt8yF6Ucsvs3mT7o5XBedtj1ZsPS7U6MHoaYH+dqC+3g1v/1LylrS9wY3dzjpHmVvfS5U68coaYHaGnLiPFzv0CymWaX1zM2G05Fw+pZceANz8gs9EvL0qf5stn9Waj2rFaTDBltmHYtUNp6MxshLjKI76QLC/wDwrKDLGQrj/Srf7+39Fa+kTBsTx2ho6fDIWyBkrpJNUgb0sOfmVgj6PsyAEmjiA/8A52Lz9KovHby7W/Y6czalWyxnK9LBUekKkhpQTTMq3PjubnQy5G/XkF6VnTK9TmZlGyGrjp2U5c5wfGXXJt3eSw/orpTJmuWYi4p6Zxv4khv6rv0iY1WwZxdHR1c0TaaOMBrJCBqtq3A8wunNGeTVqON04ozxuMcLcl2zWZdy5QZLgqMRxDEGOkczQZXDQ1redmjmSbLzDNOMfxzMNTXtaWxOIbE08wwbD39fevVcxQszT6PzUwN1SOhbUxAdHtFyP+oLxNW0C3yllm7n0V1PpShHoEIQvUOIEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAEIQgBCEIAQhCAFLw2vqMLr4q2jeGVERJY5zQ4C4tyPmoiFDSapkptO0WeNY5iGOTRS4lM2V8TS1mlgaACb9F1guYMTwIzHDKgRcYDWHMDwbcufmqpCr5cNuyuPgnfK918l9Bm7GafFKnEYZ4W1VU1rZZOAztActrbKvxbFKzGK41eITcWYtDbhoaAByAA2CgoULHCLtLkOcmqbHaWolpKqKpgdplheHsda9iDcK1xrM2LY7TMgxOdksbH62hsTWEG1uYCpUKXCLak1ygpNKky9r82YziGFnDqqpY6ks1uhsLW7N5C4F+io0iFMYRgqiqDk5csvTmvGf4L/CfWWCi4XB0CFoOnuva6pGPdG9r2OLXtN2uabEHvC5QojCMbpdhyb7ZraT0h5hpoRG6eGosLB00V3fEEXVdjWasZxqLhVtWeAecMTQxh8wOfvVGhUjgxRluUVZZ5ZtU2TMLxGpwrEI62ie1lRHfS5zA4C4sdir7/ODmX/bYv7sz9FlUKZ4sc3copkRyTiqTNHXZ1x+voZqOqq43QzN0vAgY0keYCzqRCtCEIKoqiJSlLtl5hGasYwahNJh9QyOEuLyDC1xuee5CrKGuqKDEIq2lk0VETtbHEA2PkfNRkIoQV8d9jfLjnotMax/EsdfC7EqgS8EEMDWBgF+ewUmgzZjOHYX/DqSpZHTAOGngtJ7V77kX6qiQo8qDjtpUTvld3yXWDZnxXA6V9Phs0cUb3a3Xha4k2tzIVbW1c9dWzVdVIZJ5nFz3EWuSo6FKhFSckuWQ5SapsmYXiVVhNeytoZBHPGCGuLQ4bix2KfxrHcQx2WKTE5WSvhaWsLY2ssCb9OarEJsi5bq5G51V8GkwnOuO4VTtp4KpssDBZjJ2a9I7gedvenq/P2Ya2F0XrMdM1wsTTx6T8dyPcsqhZvT4XLc4qy3m5KqxSSSSSSTzJU/B8YrcFrHVWHSNjmcwsLnMD9iQeR8lXoWrSkqa4KJtO0TsWxSsxiuNZiEgknc0NLg0NFhy2C4w2vqMLr4q2je1lRESWOc0OAuLcj5qIhNsdu2uBud37mq/wA4OZf9ti/uzP0SPz/mR7HMdWx2cCD/ACdg2PuWWQsvs+H+xfsaedk+S0wTHsRwJ8r8MmZE6Zoa8uja+4HLmomI11RiVfNWVjw+eZ2p7g0C55chyUZC0UIqW5Lko5Nqr4L7Cs3Y3hFA2ioapjKdhJa10LX2ubnchUb3F73ONruJJsLBcoSMIxbaXYcpNU2CEIVyoIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhACEIQAhCEAIQhAf/Z",
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHCAkIBgoJCAkMCwoMDxoRDw4ODx8WGBMaJSEnJiQhJCMpLjsyKSw4LCMkM0Y0OD0/QkNCKDFITUhATTtBQj//2wBDAQsMDA8NDx4RER4/KiQqPz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz//wAARCAJYAlgDASIAAhEBAxEB/8QAHAABAAEFAQEAAAAAAAAAAAAAAAQBAgMFBgcI/8QAUhAAAQMCAgMKCQoEBAMIAwEAAQACAwQRBRIGITEHExRBUWFxkZLRFSIyUlNUgaHBFiMzQmKToqOx4UNEVXIkZJTwNYKyFyU0RWNzwuKD8fJ0/8QAGgEBAAMBAQEAAAAAAAAAAAAAAAECAwQFBv/EADYRAAICAQMCAwYGAgEFAQEAAAABAhEDBBIhMVETIkEFUmGhseEUIzJxgZFC8MEzYnLR8SQl/9oADAMBAAIRAxEAPwDyRERdJuEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAERFACIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiIAiIgCIiAIiWQBEslkJCJZLIQEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBEVQEBRLK8NVwYosmjGAqhqzCNXiJRZaiPlVcilCJXCFRuJ2kTImRTBDzKu88yjcTtIWRMqm7zzK0wpuG0hZUyqWYuZWGIqdxXaRrKllnMasLFayKMVkV5arSFJBREsiEBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREAREQBERAEREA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",
  ][_0x177161 - 1];
}
