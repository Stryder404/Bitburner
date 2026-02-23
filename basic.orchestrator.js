/** @param {NS} ns **/
import { getTopTargets } from "util.target.js";
import { log } from "util.logger.js";
import { scanAllServers } from "util.scanner.js";

/**
 * =====================================================================
 *  BASIC ORCHESTRATOR — basic.orchestrator.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Run on ANY non-home host selected by _main.js
 *    ✔ Enforce NETWORK-WIDE single instance
 *    ✔ Resolve top target
 *    ✔ Launch distributor on the BEST server (not this host)
 *    ✔ Log all major actions
 *
 *  Notes:
 *    - No RAM restrictions
 *    - No per-host single-instance restriction
 *    - No home-only logic
 *    - No distributor-on-same-host restriction
 *
 * =====================================================================
 */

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
        if (running.length > 0) {
            // Another orchestrator is already running somewhere
            return;
        }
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
            log(ns, "ORCH", "[ORCH] No valid target found — retrying");
            await ns.sleep(2000);
            continue;
        }

        log(ns, "ORCH", `[ORCH] Resolved target: ${target}`);

        // --------------------------------------------------------
        // 2. Determine best server to run distributor
        // --------------------------------------------------------
        const distributorHost = pickDistributorHost(ns, "basic.distributor.js");

        if (!distributorHost) {
            log(ns, "ORCH", `[ORCH] No suitable host found for distributor — retrying`);
            await ns.sleep(2000);
            continue;
        }

        // --------------------------------------------------------
        // 3. Launch distributor if not already running on that host
        // --------------------------------------------------------
        if (!ns.isRunning("basic.distributor.js", distributorHost)) {
            log(ns, "ORCH", `[ORCH] Launching basic.distributor.js on ${distributorHost} for target ${target}`);
            ns.exec("basic.distributor.js", distributorHost, 1, target);
        }

        await ns.sleep(2000);
    }
}

/**
 * =====================================================================
 *  DISTRIBUTOR HOST SELECTION
 * =====================================================================
 *
 *  Uses the same logic as orchestrator placement:
 *    ✔ Prefer pserver-0
 *    ✔ Otherwise best-fit rooted server
 *    ✔ Exclude special servers
 *    ✔ Exclude home
 *
 * =====================================================================
 */

const SPECIAL_SERVERS = new Set([
    "home",
    "darkweb",
    "CSEC",
    "avmnite-02h",
    "I.I.I.I",
    "run4theh111z"
]);

function isSpecialServer(ns, host) {
    if (SPECIAL_SERVERS.has(host)) return true;
    if (ns.getServerMaxRam(host) === 0) return true;
    return false;
}

function pickDistributorHost(ns, scriptName) {
    const ramCost = ns.getScriptRam(scriptName);

    // 1. Prefer pserver-0
    if (ns.serverExists("pserver-0") && ns.hasRootAccess("pserver-0")) {
        const free = ns.getServerMaxRam("pserver-0") - ns.getServerUsedRam("pserver-0");
        if (free >= ramCost) return "pserver-0";
    }

    // 2. Best-fit rooted server (excluding special servers)
    const servers = scanAllServers(ns)
        .filter(s => !isSpecialServer(ns, s))
        .filter(s => ns.hasRootAccess(s));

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
