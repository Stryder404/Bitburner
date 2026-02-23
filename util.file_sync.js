/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * =====================================================================
 *  FILE SYNC ENGINE — util.file_sync.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Discover entire network (inline DFS)
 *    ✔ Identify rooted servers
 *    ✔ Copy ALL .js files from home → each rooted server
 *    ✔ Provide detailed, bracketed lifecycle logging
 *
 *  Notes:
 *    - Must run AFTER util.file_purge.js
 *    - Must include supervisor guard
 *    - Must remain extremely low RAM
 * =====================================================================
 */

export async function main(ns) {
    ns.disableLog("ALL");

    // -----------------------------------------------------------------
    // SUPERVISOR GUARD
    // -----------------------------------------------------------------
    if (!ns.ps("home").some(p => p.filename === "_main.js")) {
        ns.exit();
    }

    const start = Date.now();
    log(ns, "SYNC", "=== [SYNC] Starting distributed file sync ===");

    // -----------------------------------------------------------------
    // 1. NETWORK DISCOVERY (INLINE DFS)
    // -----------------------------------------------------------------
    log(ns, "SYNC", "[SCAN] Beginning DFS network discovery...");

    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
        const host = stack.pop();

        log(ns, "SYNC", `[SCAN] Exploring ${host}`);

        for (const next of ns.scan(host)) {
            if (!visited.has(next)) {
                visited.add(next);
                stack.push(next);
                log(ns, "SYNC", `[SCAN]   → Found ${next}`);
            }
        }
    }

    log(ns, "SYNC", `[SCAN] Network discovery complete — ${visited.size} servers found`);

    // -----------------------------------------------------------------
    // 2. FILTER ROOTED SERVERS
    // -----------------------------------------------------------------
    const servers = [...visited].filter(s => ns.hasRootAccess(s));
    log(ns, "SYNC", `[SCAN] ${servers.length} servers have root access`);

    // -----------------------------------------------------------------
    // 3. GATHER FILES TO SYNC
    // -----------------------------------------------------------------
    const files = ns.ls("home", ".js");
    log(ns, "SYNC", `[FILES] ${files.length} .js files found on home`);

    if (files.length === 0) {
        log(ns, "SYNC", "[WARN] No .js files found on home — nothing to sync");
        log(ns, "SYNC", "=== [SYNC] Finished (no files) ===");
        return;
    }

    // -----------------------------------------------------------------
    // 4. SYNC FILES TO ALL ROOTED SERVERS
    // -----------------------------------------------------------------
    for (const server of servers) {
        if (server === "home") continue;

        const t0 = Date.now();
        log(ns, "SYNC", `[SYNC] → Syncing ${server}`);

        try {
            await ns.scp(files, server);
            log(ns, "SYNC", `[COPY]   ✓ Copied ${files.length} files to ${server}`);
        } catch (err) {
            log(ns, "SYNC", `[ERROR] SCP failed on ${server}: ${String(err)}`);
        }

        const dt = ((Date.now() - t0) / 1000).toFixed(2);
        log(ns, "SYNC", `[SYNC] ← ${server} sync complete (${dt}s)`);
    }

    // -----------------------------------------------------------------
    // 5. SUMMARY
    // -----------------------------------------------------------------
    const total = ((Date.now() - start) / 1000).toFixed(2);
    log(ns, "SYNC", `=== [SYNC] Finished in ${total}s ===`);
}
