/** @param {NS} ns **/
import { log } from "util.logger.js";
import { scanAllServers } from "util.scanner.js";

const SERVER_LIST_FILE = "server_list.json";

/**
 * =====================================================================
 *  MASTER SUPERVISOR — _main.js
 * =====================================================================
 *
 *  Startup order:
 *
 *    1. Launch logger (if enabled)
 *
 *    2. INITIAL MAINTENANCE CYCLE:
 *         • Scan network
 *         • Build full metadata
 *         • Write server_list.json
 *         • Run auto-root
 *         • Wait for auto-root to finish
 *         • Run tier check
 *         • Wait for tier check to finish
 *
 *    3. Launch file purge
 *    4. Wait for file purge to finish
 *
 *    5. Launch file sync
 *    6. Wait for file sync to finish
 *
 *    7. Launch orchestrator
 *    8. Wait 2 seconds
 *    9. Confirm orchestrator launched
 *         → If not running:
 *               wait 1 second
 *               terminate
 *
 *  Main loop:
 *
 *    - Every tick:
 *         • Ensure orchestrator is running
 *
 *    - Every 60 seconds:
 *         • Repeat full maintenance cycle
 *
 * =====================================================================
 */

export async function main(ns) {
    ns.disableLog("ALL");

    // ------------------------------------------------------------
    // 1. OPTIONAL LOGGER
    // ------------------------------------------------------------
    const flags = ns.flags([["log", false]]);
    if (flags.log && !isRunningAnywhere(ns, "util.logger.js")) {
        log(ns, "MAIN", "[INIT] Launching logger");
        ns.exec("util.logger.js", "home");
        ns.tail("util.logger.js", "home");
    }

    // ------------------------------------------------------------
    // 2. INITIAL MAINTENANCE CYCLE
    // ------------------------------------------------------------
    log(ns, "MAIN", "=== INITIAL MAINTENANCE CYCLE START ===");
    await runFullMaintenanceCycle(ns);
    log(ns, "MAIN", "=== INITIAL MAINTENANCE CYCLE COMPLETE ===");

    // ------------------------------------------------------------
    // 3. LAUNCH FILE PURGE
    // ------------------------------------------------------------
    log(ns, "PURGE", "[INIT] Launching file purge");
    ns.exec("util.file_purge.js", "home");

    // ------------------------------------------------------------
    // 4. WAIT FOR FILE PURGE
    // ------------------------------------------------------------
    log(ns, "PURGE", "[INIT] Waiting for file purge to finish...");
    while (isRunningAnywhere(ns, "util.file_purge.js")) {
        await ns.sleep(200);
    }
    log(ns, "PURGE", "[INIT] File purge complete");

    // ------------------------------------------------------------
    // 5. LAUNCH FILE SYNC
    // ------------------------------------------------------------
    log(ns, "SYNC", "[INIT] Launching file sync");
    ns.exec("util.file_sync.js", "home");

    // ------------------------------------------------------------
    // 6. WAIT FOR FILE SYNC
    // ------------------------------------------------------------
    log(ns, "SYNC", "[INIT] Waiting for file sync to finish...");
    while (isRunningAnywhere(ns, "util.file_sync.js")) {
        await ns.sleep(200);
    }
    log(ns, "SYNC", "[INIT] File sync complete");

    // ------------------------------------------------------------
    // 7. LAUNCH ORCHESTRATOR
    // ------------------------------------------------------------
    const tier = ns.read("tier.txt") || "basic";
    const orchestrator = `orchestrator.${tier}.js`;

    const orchHost = pickOrchestratorHost(ns, orchestrator);
    if (orchHost) {
        log(ns, "ORCH", `[INIT] Launching orchestrator '${orchestrator}' on ${orchHost}`);
        ns.exec(orchestrator, orchHost);
    } else {
        log(ns, "ORCH", `[ERROR] No suitable host found for '${orchestrator}'`);
        ns.exit();
    }

    // ------------------------------------------------------------
    // 8. WAIT 2 SECONDS
    // ------------------------------------------------------------
    await ns.sleep(2000);

    // ------------------------------------------------------------
    // 9. CONFIRM ORCHESTRATOR LAUNCHED
    // ------------------------------------------------------------
    if (isRunningAnywhere(ns, orchestrator)) {
        log(ns, "ORCH", `[ORCH] Confirmed orchestrator '${orchestrator}' is running`);
    } else {
        log(ns, "ORCH", `[ERROR] Orchestrator failed to launch — retrying in 1s`);
        await ns.sleep(1000);

        if (!isRunningAnywhere(ns, orchestrator)) {
            log(ns, "ORCH", `[ERROR] Orchestrator still not running — terminating supervisor`);
            ns.exit();
        }
    }

    // ------------------------------------------------------------
    // 10. MAIN LOOP
    // ------------------------------------------------------------
    let lastCycle = Date.now();

    while (true) {

        // --------------------------------------------------------
        // ALWAYS RUNNING: ENSURE ORCHESTRATOR IS RUNNING
        // --------------------------------------------------------
        const tierNow = ns.read("tier.txt") || "basic";
        const orchNow = `orchestrator.${tierNow}.js`;

        if (!isRunningAnywhere(ns, orchNow)) {
            const host = pickOrchestratorHost(ns, orchNow);

            if (host) {
                log(ns, "ORCH", `[ORCH] Relaunching orchestrator '${orchNow}' on ${host}`);
                ns.exec(orchNow, host);
            } else {
                log(ns, "ORCH", `[WARN] No suitable host found for '${orchNow}' — retrying next tick`);
            }
        }

        // --------------------------------------------------------
        // 60-SECOND MAINTENANCE CYCLE
        // --------------------------------------------------------
        if (Date.now() - lastCycle >= 60000) {
            lastCycle = Date.now();

            log(ns, "MAIN", "=== 60-SECOND MAINTENANCE CYCLE START ===");
            await runFullMaintenanceCycle(ns);
            log(ns, "MAIN", "=== 60-SECOND MAINTENANCE CYCLE COMPLETE ===");
        }

        await ns.sleep(1000);
    }
}

/**
 * =====================================================================
 *  FULL MAINTENANCE CYCLE
 * =====================================================================
 */
async function runFullMaintenanceCycle(ns) {

    // 1. Scan network
    log(ns, "SCAN", "[CYCLE] Scanning network...");
    const servers = scanAllServers(ns);
    log(ns, "SCAN", `[CYCLE] Discovered ${servers.length} servers`);

    // 2. Build metadata
    log(ns, "FILE", "[CYCLE] Building full metadata...");
    const meta = [];
    for (const host of servers) {
        meta.push({
            hostname: host,
            requiredPorts: ns.getServerNumPortsRequired(host),
            requiredHack: ns.getServerRequiredHackingLevel(host),
            hasRoot: ns.hasRootAccess(host),
            maxRam: ns.getServerMaxRam(host),
            maxMoney: ns.getServerMaxMoney(host),
            minSecurity: ns.getServerMinSecurityLevel(host),
        });
    }

    // 3. Write server_list.json
    log(ns, "FILE", "[CYCLE] Writing server_list.json");
    ns.write(SERVER_LIST_FILE, JSON.stringify(meta, null, 2), "w");

    // 4. Auto-root
    log(ns, "AUTO", "[CYCLE] Launching auto-root");
    ns.exec("util.auto_root.js", "home");

    // 5. Wait for auto-root
    log(ns, "AUTO", "[CYCLE] Waiting for auto-root to finish...");
    while (isRunningAnywhere(ns, "util.auto_root.js")) {
        await ns.sleep(200);
    }

    // 6. Tier check
    log(ns, "TIER", "[CYCLE] Running tier check");
    ns.exec("check.tier.js", "home");

    // 7. Wait for tier check
    log(ns, "TIER", "[CYCLE] Waiting for tier check to finish...");
    while (isRunningAnywhere(ns, "check.tier.js")) {
        await ns.sleep(200);
    }
}

/**
 * =====================================================================
 *  ORCHESTRATOR HOST SELECTION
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

function pickOrchestratorHost(ns, scriptName) {
    const ramCost = ns.getScriptRam(scriptName);

    // Prefer pserver-0
    if (ns.serverExists("pserver-0") && ns.hasRootAccess("pserver-0")) {
        const free = ns.getServerMaxRam("pserver-0") - ns.getServerUsedRam("pserver-0");
        if (free >= ramCost) return "pserver-0";
    }

    // Best-fit rooted server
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

/**
 * Check if a script is running anywhere on the network.
 */
function isRunningAnywhere(ns, script) {
    const servers = scanAllServers(ns);
    for (const s of servers) {
        if (ns.ps(s).some(p => p.filename === script)) return true;
    }
    return false;
}
