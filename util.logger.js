/** @param {NS} ns **/

const COLORS = {
    RESET: "\x1b[0m",
    TS: "\x1b[36m",

    MAIN: "\x1b[97m",
    ORCH: "\x1b[35m",
    DIST: "\x1b[33m",
    AUTO: "\x1b[34m",
    TIER: "\x1b[32m",
    SCAN: "\x1b[36m",
    ROOT: "\x1b[34m",

    PURGE: "\x1b[31m",
    SYNC: "\x1b[96m",
    FILE: "\x1b[37m",

    INFO: "\x1b[90m",
    WARN: "\x1b[33m",
    ERROR: "\x1b[91m",
};

export async function main(ns) {
    ns.disableLog("ALL");

    const FILTER_FILE = "log.filter.txt";
    const LOG_FILE = "log.stream.txt";

    // Tail the logger script itself
    ns.tail();

    while (true) {
        const raw = ns.read(FILTER_FILE);
        const whitelist = new Set();

        if (raw) {
            for (const line of raw.split("\n")) {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith("#")) continue;
                whitelist.add(trimmed.toUpperCase());
            }
        }

        const stream = ns.read(LOG_FILE);
        if (!stream) {
            await ns.sleep(200);
            continue;
        }

        const lines = stream.split("\n");
        const filtered = [];

        for (const line of lines) {
            if (!line.trim()) continue;

            const tagMatch = line.match(/^

\[([A-Z0-9_]+)\]

/);
            if (!tagMatch) continue;

            const tag = tagMatch[1];

            if (whitelist.has(tag)) {
                filtered.push(applyColor(tag, line));
            }
        }

        ns.clearLog();
        for (const line of filtered) {
            ns.print(line);
        }

        await ns.sleep(200);
    }
}

function applyColor(tag, line) {
    const color = COLORS[tag] || COLORS.INFO;
    return `${color}${line}${COLORS.RESET}`;
}

export function log(ns, tag, message) {
    const LOG_FILE = "log.stream.txt";

    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    const ts = `${hh}:${mm}:${ss}`;

    const line = `[${tag}] ${COLORS.TS}${ts}${COLORS.RESET} ${message}\n`;
    ns.write(LOG_FILE, line, "a");
}
