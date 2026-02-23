/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * =====================================================================
 *  FULL NETWORK SYNC ENGINE — util.sync_distributed.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Discover entire network (inline DFS)
 *    ✔ Identify rooted servers
 *    ✔ Purge ALL .js files on each rooted server (except home)
 *    ✔ Copy ALL .js files from home → each rooted server
 *    ✔ Provide detailed, bracketed, color-coded logging
 *    ✔ Exit cleanly when complete
 *
 *  Design Notes:
 *    - Must be fully independent (no reliance on server_list.json)
 *    - Must always run correctly even if other subsystems are broken
 *    - Must not leave stale files on any server
 *    - Must be safe to run at any time
 * =====================================================================
 */

export async function main(ns) {
    ns.disableLog("ALL");

    // -----------------------------------------------------------------
    // SUPERVISOR GUARD
    // -----------------------------------------------------------------
    // Ensures no subsystem runs without _main.js supervising.
    if (!ns.ps("home").some(p => p.filename === "_main.js")) {
        ns.exit();
    }

    const start = Date.now();
    log(ns, "SYNC", "=== [SYNC] Distributed sync starting ===");

    // -----------------------------------------------------------------
    // 1. NETWORK DISCOVERY (INLINE DFS)
    // -----------------------------------------------------------------
    log(ns, "SYNC", "[SCAN] Discovering network via DFS...");

    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
        const host = stack.pop();
        try {
            for (const next of ns.scan(host)) {
                if (!visited.has(next)) {
                    visited.add(next);
                    stack.push(next);
                }
            }
        } catch (err) {
            log(ns, "SYNC", `[ERROR] Failed scanning ${host}: ${String(err)}`);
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
        log(ns, "SYNC", "=== [SYNC] Distributed sync finished (no files) ===");
        return;
    }

    // -----------------------------------------------------------------
    // 4. PURGE + SYNC ALL ROOTED SERVERS
    // -----------------------------------------------------------------
    for (const server of servers) {
        if (server === "home") continue;

        const t0 = Date.now();
        log(ns, "SYNC", `[SYNC] → Processing ${server}`);

        // -------------------------
        // PURGE REMOTE FILES
        // -------------------------
        try {
            const remoteFiles = ns.ls(server, ".js");
            log(ns, "SYNC", `[PURGE] ${server} has ${remoteFiles.length} .js files to remove`);

            for (const f of remoteFiles) {
                const ok = ns.rm(f, server);
                if (!ok) {
                    log(ns, "SYNC", `[WARN] Failed to remove ${f} on ${server}`);
                }
            }
        } catch (err) {
            log(ns, "SYNC", `[ERROR] Purge failed on ${server}: ${String(err)}`);
        }

        // -------------------------
        // COPY FILES FROM HOME
        // -------------------------
        try {
            await ns.scp(files, server);
            log(ns, "SYNC", `[COPY] Copied ${files.length} files to ${server}`);
        } catch (err) {
            log(ns, "SYNC", `[ERROR] SCP failed on ${server}: ${String(err)}`);
        }

        const dt = ((Date.now() - t0) / 1000).toFixed(2);
        log(ns, "SYNC", `[SYNC] ← ${server} complete (${dt}s)`);
    }

    // -----------------------------------------------------------------
    // 5. SUMMARY + EXIT
    // -----------------------------------------------------------------
    const total = ((Date.now() - start) / 1000).toFixed(2);
    log(ns, "SYNC", `=== [SYNC] Distributed sync finished in ${total}s ===`);
}
