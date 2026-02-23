/** @param {NS} ns **/
import { getTimings, distributeWork } from "util.hacking.js";
import { log } from "util.logger.js";
import { scanAllServers } from "util.scanner.js";

/**
 * =====================================================================
 *  BASIC DISTRIBUTOR — distributor.basic.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Enforce NETWORK-WIDE single instance
 *    ✔ Load batch offsets from batch_timing.json
 *    ✔ Schedule HWGW batches using distributeWork()
 *    ✔ Avoid blacklisted servers (home, pserver-0, special servers)
 *    ✔ Log all major actions
 *
 * =====================================================================
 */

const SPECIAL_SERVERS = new Set([
    "home",
    "pserver-0",
    "darkweb",
    "CSEC",
    "avmnite-02h",
    "I.I.I.I",
    "run4theh111z"
]);

function isBlacklisted(ns, host) {
    if (SPECIAL_SERVERS.has(host)) return true;
    if (ns.getServerMaxRam(host) === 0) return true;
    return false;
}

export async function main(ns) {
    ns.disableLog("ALL");

    const scriptName = ns.getScriptName();
    const host = ns.getHostname();

    // ------------------------------------------------------------
    // NETWORK-WIDE SINGLE INSTANCE
    // ------------------------------------------------------------
    const servers = scanAllServers(ns);
    for (const s of servers) {
        const running = ns.ps(s).filter(p => p.filename === scriptName && p.pid !== ns.pid);
        if (running.length > 0) return;
    }

    // ------------------------------------------------------------
    // LOAD BATCH OFFSETS
    // ------------------------------------------------------------
    const raw = ns.read("batch_timing.json");
    if (!raw) {
        log(ns, "DIST", `[DIST] ERROR: batch_timing.json missing — exiting`);
        return;
    }

    const batchOffsets = JSON.parse(raw);

    // ------------------------------------------------------------
    // TARGET ARGUMENT
    // ------------------------------------------------------------
    const target = ns.args[0];
    if (!target) {
        log(ns, "DIST", `[DIST] Distributor started with no target — exiting`);
        return;
    }

    // ------------------------------------------------------------
    // BLACKLIST CHECK
    // ------------------------------------------------------------
    if (isBlacklisted(ns, target)) {
        log(ns, "DIST", `[DIST] Target ${target} is blacklisted — exiting`);
        return;
    }

    log(ns, "DIST", `=== Basic distributor starting on ${host} for ${target} ===`);

    while (true) {
        
        // Supervisor guard: ensure _main.js is running on home
        if (!ns.ps("home").some(p => p.filename === "_main.js")) {
            ns.exit();
        }
        
        // --------------------------------------------------------
        // 1. Get timings
        // --------------------------------------------------------
        const { weaken, grow, hack } = getTimings(ns, target);

        // --------------------------------------------------------
        // 2. Get offsets (fixed: no parentheses)
        // --------------------------------------------------------
        const { weaken: wOff, grow: gOff, hack: hOff } = batchOffsets;

        const now = Date.now();

        log(ns, "DIST", `[DIST] Scheduling HWGW batch on ${target}`);

        // --------------------------------------------------------
        // 3. Schedule distributed work
        // --------------------------------------------------------
        distributeWork(ns, "hack.heist.js", 1, target, now + hack + hOff);
        distributeWork(ns, "hack.grow_money.js", 1, target, now + grow + gOff);
        distributeWork(ns, "hack.weaken_security.js", 1, target, now + weaken + wOff);

        await ns.sleep(200);
    }
}
