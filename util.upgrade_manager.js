/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * ================================================================
 *  UPGRADE MANAGER — ORIGINAL JSON-DRIVEN VERSION (RESTORED)
 * ================================================================
 *
 *  This version predates the singularity-aware rewrite.
 *  Behavior:
 *    - Uses a hardcoded `homeOnly` set to determine Singularity scripts
 *    - Check scripts DO NOT include a `singularity` flag
 *    - RAM gating is based on filename membership in `homeOnly`
 *    - JSON entries contain: canPurchase, reason, cost, ram
 *    - No purge logic
 *    - No JSON-driven singularity routing
 *
 *  Loop:
 *    1. Run all check scripts
 *    2. Read upgrade_state.json
 *    3. Sort upgrades by cost
 *    4. Run exactly one purchase script
 *    5. Repeat forever
 *
 * ================================================================
 */

export async function main(ns) {
    ns.disableLog("ALL");

    // ------------------------------------------------------------
    // SINGLE INSTANCE ENFORCEMENT
    // ------------------------------------------------------------
    const scriptName = ns.getScriptName();
    const running = ns.ps("home").filter(p => p.filename === scriptName);

    if (running.length > 1) {
        log(ns, "UPGRADE", "Another upgrade manager instance detected — exiting.");
        return;
    }

    log(ns, "UPGRADE", "Upgrade Manager (pre‑singularity version) started.");

    // ------------------------------------------------------------
    // CHECK SCRIPT DEFINITIONS
    // ------------------------------------------------------------
    const checkScripts = [
        "check.pserver.js",
        "check.pserver_upgrade.js",
        "check.hacknet_node.js",
        "check.hacknet_level.js",
        "check.hacknet_ram.js",
        "check.hacknet_core.js",
        "check.home_ram.js",
        "check.home_core.js",
        "check.tor.js"
    ];

    // ------------------------------------------------------------
    // PURCHASE SCRIPT MAPPING
    // ------------------------------------------------------------
    const purchaseScripts = {
        "check.pserver.js": "purchase.pserver.js",
        "check.pserver_upgrade.js": "purchase.pserver_upgrade.js",
        "check.hacknet_node.js": "purchase.hacknet_node.js",
        "check.hacknet_level.js": "purchase.hacknet_level.js",
        "check.hacknet_ram.js": "purchase.hacknet_ram.js",
        "check.hacknet_core.js": "purchase.hacknet_core.js",
        "check.home_ram.js": "purchase.home_ram.js",
        "check.home_core.js": "purchase.home_core.js",
        "check.tor.js": "purchase.tor.js"
    };

    // ------------------------------------------------------------
    // HARD-CODED SINGULARITY SCRIPTS (HOME ONLY)
    // ------------------------------------------------------------
    const homeOnly = new Set([
        "check.home_ram.js",
        "check.home_core.js",
        "check.tor.js",
        "purchase.home_ram.js",
        "purchase.home_core.js",
        "purchase.tor.js"
    ]);

    // ------------------------------------------------------------
    // NETWORK SCANNER
    // ------------------------------------------------------------
    function scanAllServers() {
        const visited = new Set(["home"]);
        const stack = ["home"];

        while (stack.length > 0) {
            const host = stack.pop();
            for (const next of ns.scan(host)) {
                if (!visited.has(next)) {
                    visited.add(next);
                    stack.push(next);
                }
            }
        }

        return [...visited];
    }

    // ------------------------------------------------------------
    // MAIN LOOP
    // ------------------------------------------------------------
    while (true) {

        /**
         * ============================================================
         *  PHASE 1 — RUN ALL CHECK SCRIPTS
         * ============================================================
         */

        for (const checkFile of checkScripts) {
            const ramCost = ns.getScriptRam(checkFile);
            let target = null;

            // --------------------------------------------------------
            // SINGULARITY CHECKS — HOME ONLY
            // --------------------------------------------------------
            if (homeOnly.has(checkFile)) {
                const homeMax = ns.getServerMaxRam("home");
                const homeFree = homeMax - ns.getServerUsedRam("home");

                if (homeMax < ramCost) {
                    log(ns, "UPGRADE", `Skipping ${checkFile} — home lacks total RAM`);
                    continue;
                }

                if (homeFree < ramCost) {
                    log(ns, "UPGRADE", `Skipping ${checkFile} — home lacks free RAM`);
                    continue;
                }

                target = "home";
            }

            // --------------------------------------------------------
            // NON-SINGULARITY CHECKS — ANY SERVER
            // --------------------------------------------------------
            else {
                const servers = scanAllServers().filter(s => ns.hasRootAccess(s));

                target = servers.find(s => {
                    const free = ns.getServerMaxRam(s) - ns.getServerUsedRam(s);
                    return free >= ramCost;
                });

                if (!target) {
                    log(ns, "UPGRADE", `Skipping ${checkFile} — no server has enough free RAM`);
                    continue;
                }
            }

            // --------------------------------------------------------
            // EXECUTE CHECK SCRIPT
            // --------------------------------------------------------
            const pid = ns.exec(checkFile, target, 1);

            if (!pid) {
                log(ns, "UPGRADE", `Failed to launch ${checkFile} on ${target}`);
            }

            await ns.sleep(50);
        }

        /**
         * ============================================================
         *  PHASE 2 — READ upgrade_state.json AND SORT BY COST
         * ============================================================
         */

        let state = {};
        try {
            state = JSON.parse(ns.read("upgrade_state.json") || "{}");
        } catch {
            state = {};
        }

        const entries = Object.entries(state)
            .map(([key, data]) => ({ key, ...data }))
            .filter(e => typeof e.cost === "number" && isFinite(e.cost))
            .sort((a, b) => a.cost - b.cost);

        if (entries.length === 0) {
            log(ns, "UPGRADE", "No valid upgrades in upgrade_state.json. Sleeping...");
            await ns.sleep(5000);
            continue;
        }

        /**
         * ============================================================
         *  PHASE 3 — RUN EXACTLY ONE PURCHASE SCRIPT
         * ============================================================
         */

        const entry = entries[0];
        const { key, cost } = entry;

        const purchaseFile = purchaseScripts[key];

        if (!purchaseFile) {
            log(ns, "UPGRADE", `No purchase script mapped for ${key} — skipping.`);
            await ns.sleep(2000);
            continue;
        }

        const ramCost = ns.getScriptRam(purchaseFile);

        // ------------------------------------------------------------
        // SINGULARITY PURCHASE — HOME ONLY
        // ------------------------------------------------------------
        if (homeOnly.has(purchaseFile)) {
            const homeMax = ns.getServerMaxRam("home");
            const homeFree = homeMax - ns.getServerUsedRam("home");

            if (homeMax < ramCost) {
                log(ns, "UPGRADE", `Skipping purchase ${purchaseFile} — home lacks total RAM`);
                await ns.sleep(2000);
                continue;
            }

            if (homeFree < ramCost) {
                log(ns, "UPGRADE", `Skipping purchase ${purchaseFile} — home lacks free RAM`);
                await ns.sleep(2000);
                continue;
            }

            log(ns, "UPGRADE", `Purchasing via ${purchaseFile} (cost ${cost}) on home`);
            ns.exec(purchaseFile, "home", 1);
        }

        // ------------------------------------------------------------
        // NON-SINGULARITY PURCHASE — ANY SERVER
        // ------------------------------------------------------------
        else {
            const servers = scanAllServers().filter(s => ns.hasRootAccess(s));

            const target = servers.find(s => {
                const free = ns.getServerMaxRam(s) - ns.getServerUsedRam(s);
                return free >= ramCost;
            });

            if (!target) {
                log(ns, "UPGRADE", `Skipping purchase ${purchaseFile} — no server has enough free RAM`);
                await ns.sleep(2000);
                continue;
            }

            log(ns, "UPGRADE", `Purchasing via ${purchaseFile} (cost ${cost}) on ${target}`);
            ns.exec(purchaseFile, target, 1);
        }

        // --------------------------------------------------------
        // END OF LOOP
        // --------------------------------------------------------
        await ns.sleep(2000);
    }
}
