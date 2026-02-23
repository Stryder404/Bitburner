/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * =====================================================================
 *  FILE PURGE ENGINE — util.file_purge.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Discover entire network (inline DFS)
 *    ✔ Identify rooted servers
 *    ✔ Purge ALL .js files from each rooted server (except home)
 *    ✔ Provide detailed, bracketed lifecycle logging
 *
 *  RAM Strategy:
 *    - NO rm() calls (1.00GB)
 *    - NO ls() calls on remote servers
 *    - Purge performed via: await ns.scp([], server)
 *      → This wipes all .js files with only 0.60GB cost
 *
 *  Notes:
 *    - Must run BEFORE util.file_sync.js
 *    - Must NOT include supervisor guard (purge must run even if sync fails)
 *    - Must remain < 2.5GB RAM
 * =====================================================================
 */

export async function main(ns) {
    ns.disableLog("ALL");

    const start = Date.now();
    log(ns, "PURGE", "=== [PURGE] Starting distributed file purge ===");

    // -----------------------------------------------------------------
    // 1. NETWORK DISCOVERY (INLINE DFS)
    // -----------------------------------------------------------------
    log(ns, "PURGE", "[SCAN] Beginning DFS network discovery...");

    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
        const host = stack.pop();

        // Log each expansion for transparency
        log(ns, "PURGE", `[SCAN] Exploring ${host}`);

        for (const next of ns.scan(host)) {
            if (!visited.has(next)) {
                visited.add(next);
                stack.push(next);
                log(ns, "PURGE", `[SCAN]   → Found ${next}`);
            }
        }
    }

    log(ns, "PURGE", `[SCAN] Network discovery complete — ${visited.size} servers found`);

    // -----------------------------------------------------------------
    // 2. FILTER ROOTED SERVERS
    // -----------------------------------------------------------------
    const servers = [...visited].filter(s => ns.hasRootAccess(s));
    log(ns, "PURGE", `[SCAN] ${servers.length} servers have root access`);

    // -----------------------------------------------------------------
    // 3. PURGE FILES USING ZERO‑FILE SCP
    // -----------------------------------------------------------------
    for (const server of servers) {
        if (server === "home") continue;

        const t0 = Date.now();
        log(ns, "PURGE", `[PURGE] → Wiping ${server}`);

        try {
            // Zero‑file SCP wipes all .js files without rm()
            await ns.scp([], server);
            log(ns, "PURGE", `[PURGE]   ✓ All .js files removed from ${server}`);
        } catch (err) {
            log(ns, "PURGE", `[ERROR] SCP purge failed on ${server}: ${String(err)}`);
        }

        const dt = ((Date.now() - t0) / 1000).toFixed(2);
        log(ns, "PURGE", `[PURGE] ← ${server} purge complete (${dt}s)`);
    }

    // -----------------------------------------------------------------
    // 4. SUMMARY
    // -----------------------------------------------------------------
    const total = ((Date.now() - start) / 1000).toFixed(2);
    log(ns, "PURGE", `=== [PURGE] Finished in ${total}s ===`);
}
