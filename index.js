import fs from "fs";
import path from "path";
import os from "os";
import http from "http";
import crypto from "crypto";
import vm from "vm";
import { createRequire } from "module";
import { fileURLToPath } from "url";

// ===================== BANNER (UNENCRYPTED) =====================
const LED_PALETTE = [
    "\x1b[38;5;196m", "\x1b[38;5;208m", "\x1b[38;5;226m", "\x1b[38;5;46m",
    "\x1b[38;5;51m", "\x1b[38;5;21m", "\x1b[38;5;129m", "\x1b[38;5;201m",
];
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

function printLedBanner(frame = 0, statusLabel = "LOCKED") {
    const c1 = LED_PALETTE[frame % LED_PALETTE.length];
    const c2 = LED_PALETTE[(frame + 2) % LED_PALETTE.length];
    const c3 = LED_PALETTE[(frame + 4) % LED_PALETTE.length];
    const bar = "═".repeat(52);
    const stateText = String(statusLabel).padEnd(10);
    const lines = [
        `${c1}${BOLD}╔${bar}╗${RESET}`,
        `${c2}${BOLD}║  ${c3}██████╗  █████╗ ██╗  ██╗██╗   ██╗██╗      █████╗ ██╗${c2}  ║${RESET}`,
        `${c2}${BOLD}║  ${c3}██╔══██╗██╔══██╗██║  ██║██║   ██║██║     ██╔══██╗██║${c2}  ║${RESET}`,
        `${c3}${BOLD}║  ${c1}██████╔╝███████║███████║██║   ██║██║     ███████║██║${c3}  ║${RESET}`,
        `${c3}${BOLD}║  ${c1}██╔══██╗██╔══██║██╔══██║██║   ██║██║     ██╔══██║██║${c3}  ║${RESET}`,
        `${c1}${BOLD}║  ${c2}██║  ██║██║  ██║██║  ██║╚██████╔╝███████╗██║  ██║██║${c1}  ║${RESET}`,
        `${c1}${BOLD}║  ${c2}╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝  ╚═╝╚═╝${c1}  ║${RESET}`,
        `${c2}${BOLD}║   OWNER: RAHUL MASTER     STATUS: ${stateText}   ║${RESET}`,
        `${c3}${BOLD}╚${bar}╝${RESET}`,
    ];
    console.log("\n" + lines.join("\n") + "\n");
}

// ===================== OBFUSCATED SHIELDED LOADER =====================
const _0x = [
    "726168756c2d636f72652e656e63",
    "524148554c5f454e435f56313a",
    "736861323536",
    "6165732d3235362d67636d",
    "524148554c5f454e435f4b4559",
    "524148554c5f454e435f5041594c4f4144",
];
const _h = (i) => Buffer.from(_0x[i], "hex").toString("utf8");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const _f = path.join(__dirname, _h(0));

function _d(s, k) {
    if (!s || !k) return null;
    const p = _h(1);
    const b = Buffer.from(s.startsWith(p) ? s.slice(p.length) : s, "base64");
    if (b.length < 33) return null;
    const d = crypto.createDecipheriv(_h(3), crypto.createHash(_h(2)).update(k).digest(), b.subarray(0, 16));
    d.setAuthTag(b.subarray(16, 32));
    return Buffer.concat([d.update(b.subarray(32)), d.final()]).toString("utf8");
}

function _srv(state) {
    const port = Number(process.env.PORT || 8000);
    http.createServer((_, res) => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: state, bot: "RAHUL AI", owner: "RAHUL MASTER" }));
    }).listen(port, "0.0.0.0", () => console.log(`[HEALTH] ${state} :${port}`));
}

function _toCjs(src) {
    return src
        .replace(/^import\s+(.+?)\s+from\s+["'](.+?)["'];?$/gm, (_, spec, mod) => `const ${spec} = require("${mod}");`)
        .replace(/new URL\(import\.meta\.url\)\.pathname/g, "__filename");
}

async function _boot() {
    printLedBanner(0, "BOOTING");
    const key = String(process.env[_h(4)] || "").trim();
    let blob = String(process.env[_h(5)] || "").trim();
    if (!blob && fs.existsSync(_f)) blob = fs.readFileSync(_f, "utf8").trim();

    if (!blob || !key) {
        printLedBanner(1, "KEY-NEEDED");
        _srv("locked");
        return;
    }

    let code = "";
    try {
        code = _d(blob, key);
        if (!code) throw new Error("bad_payload");
    } catch (e) {
        printLedBanner(2, "DECRYPT-ERR");
        console.log("[LOCK]", e?.message || e);
        _srv("error");
        return;
    }

    const req = createRequire(import.meta.url);
    const ctx = vm.createContext({
        require: req,
        module: { exports: {} },
        exports: {},
        console,
        process,
        Buffer,
        URL,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        fetch,
        __filename: path.join(os.tmpdir(), "rahul-ai-rt.js"),
        __dirname: os.tmpdir(),
    });

    printLedBanner(4, "ONLINE");
    new vm.Script(_toCjs(code), { filename: "rahul-ai.vm.js" }).runInContext(ctx);
}

_boot().catch((e) => console.log("[BOOT]", e?.message || e));
