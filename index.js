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

let _healthServer = null;
let _healthState = "booting";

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
    _healthState = state;
    if (_healthServer) return;
    const port = Number(process.env.PORT || 8000);
    _healthServer = http.createServer((_, res) => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: _healthState, bot: "RAHUL AI", owner: "RAHUL MASTER" }));
    });
    _healthServer.on("error", (e) => console.log("[HEALTH-ERR]", e?.message || e));
    _healthServer.listen(port, "0.0.0.0", () => console.log(`[HEALTH] ${_healthState} :${port}`));
}

function _toCjs(src) {
    let out = src;
    // import * as X from "mod"
    out = out.replace(/^\s*import\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+["'](.+?)["'];?\s*$/gm, "const $1 = require('$2');");
    // import Default, { a, b as c } from "mod"
    out = out.replace(/^\s*import\s+([A-Za-z_$][\w$]*)\s*,\s*(\{[\s\S]*?\})\s+from\s+["'](.+?)["'];?\s*$/gm, (_, defName, named, mod) => {
        const cleanNamed = named.replace(/\s+as\s+/g, ": ");
        return `const __m_${defName} = require('${mod}'); const ${defName} = __m_${defName}?.default ?? __m_${defName}; const ${cleanNamed} = __m_${defName};`;
    });
    // import { a, b as c } from "mod"
    out = out.replace(/^\s*import\s+(\{[\s\S]*?\})\s+from\s+["'](.+?)["'];?\s*$/gm, (_, named, mod) => {
        const cleanNamed = named.replace(/\s+as\s+/g, ": ");
        return `const ${cleanNamed} = require('${mod}');`;
    });
    // import Default from "mod"
    out = out.replace(/^\s*import\s+([A-Za-z_$][\w$]*)\s+from\s+["'](.+?)["'];?\s*$/gm, (_, defName, mod) => {
        return `const __m_${defName} = require('${mod}'); const ${defName} = __m_${defName}?.default ?? __m_${defName};`;
    });
    // Basic exports
    out = out.replace(/^\s*export\s+default\s+/gm, "module.exports = ");
    out = out.replace(/^\s*export\s+(async\s+function|function|const|let|var|class)\s+/gm, "$1 ");
    // import.meta helpers
    out = out.replace(/new URL\(import\.meta\.url\)\.pathname/g, "__filename");
    out = out.replace(/import\.meta\.url/g, "require('url').pathToFileURL(__filename).href");
    return out;
}

process.on("unhandledRejection", (e) => console.log("[UNHANDLED]", e?.stack || e?.message || e));
process.on("uncaughtException", (e) => console.log("[UNCAUGHT]", e?.stack || e?.message || e));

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
    const rtDir = path.join(os.tmpdir(), "rahul-ai-rt");
    fs.mkdirSync(rtDir, { recursive: true });
    const rtFile = path.join(rtDir, "rahul-ai-rt.js");

    const ctx = vm.createContext({
        require: req,
        module: { exports: {} },
        exports: {},
        console,
        process,
        Buffer,
        URL,
        URLSearchParams,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        setImmediate,
        clearImmediate,
        fetch,
        __filename: rtFile,
        __dirname: rtDir,
    });

    _srv("starting");
    try {
        const transformed = _toCjs(code);
        new vm.Script(transformed, { filename: "rahul-ai.vm.js" }).runInContext(ctx);
        printLedBanner(4, "ONLINE");
        _healthState = "online";
    } catch (e) {
        printLedBanner(2, "VM-ERR");
        console.log("[VM]", e?.stack || e?.message || e);
        _srv("vm_error");
    }
}

_boot().catch((e) => {
    console.log("[BOOT]", e?.stack || e?.message || e);
    _srv("boot_error");
});
