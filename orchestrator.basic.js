/** @param {NS} ns **/
import { getTopTargets } from "util.target.js";
import { log } from "util.logger.js";
import { scanAllServers } from "util.scanner.js";

/**
 * =====================================================================
 *  BASIC ORCHESTRATOR — orchestrator.basic.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Enforce NETWORK-WIDE single instance
 *    ✔ Resolve top target
 *    ✔ Launch distributor.basic.js on the BEST server
 *    ✔ Avoid blacklisted servers (home, pserver-0, special servers)
 *    ✔ Log all major actions
 *
 *  Notes:
 *    - No RAM restrictions
 *    - No per-host restrictions
 *    - No home-only logic
 *    - Distributor is NOT tied to orchestrator host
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

function pickDistributorHost(ns, scriptName) {
    const ramCost = ns.getScriptRam(scriptName);

    // 1. Prefer pserver-0 (if not blacklisted)
    if (ns.serverExists("pserver-0") &&
        ns.hasRootAccess("pserver-0") &&
        !isBlacklisted(ns, "pserver-0")) {

        const free = ns.getServerMaxRam("pserver-0") - ns.getServerUsedRam("pserver-0");
        if (free >= ramCost) return "pserver-0";
    }

    // 2. Best-fit rooted server (excluding special servers)
    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .filter(s => !isBlacklisted(ns, s));

    let best = null;
    let bestDelta = Infinity;

    for (const s of servers) {
        const max = ns.getServerMaxRam(s);
        const free = max - ns.getServerUsedRam(s);

        if (free >= ramCost) {
            const delta = Math.abs(max - ramCost);
            if (delta < bestDelta) {
                bestDelta = delta;
                best = s;
            }
        }
    }

    return best;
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

    log(ns, "ORCH", `=== Basic orchestrator starting on ${host} ===`);

    while (true) {
        
        // Supervisor guard: ensure _main.js is running on home
        if (!ns.ps("home").some(p => p.filename === "_main.js")) {
            ns.exit();
        }
        
        // --------------------------------------------------------
        // 1. Resolve top target
        // --------------------------------------------------------
        const [target] = getTopTargets(ns, 1);

        if (!target) {
            log(ns, "ORCH", `[ORCH] No valid target found — retrying`);
            await ns.sleep(2000);
            continue;
        }

        log(ns, "ORCH", `[ORCH] Resolved target: ${target}`);

        // --------------------------------------------------------
        // 2. Determine best server to run distributor.basic.js
        // --------------------------------------------------------
        const distributorHost = pickDistributorHost(ns, "distributor.basic.js");

        if (!distributorHost) {
            log(ns, "ORCH", `[ORCH] No suitable host found for distributor.basic.js — retrying`);
            await ns.sleep(2000);
            continue;
        }

        // --------------------------------------------------------
        // 3. Launch distributor if not already running on that host
        // --------------------------------------------------------
        if (!ns.isRunning("distributor.basic.js", distributorHost)) {
            log(ns, "ORCH",
                `[ORCH] Launching distributor.basic.js on ${distributorHost} for target ${target}`);
            ns.exec("distributor.basic.js", distributorHost, 1, target);
        }

        await ns.sleep(2000);
    }
}
