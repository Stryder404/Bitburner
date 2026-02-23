/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");

    /**
     * ================================================================
     *  DEBUG FLAG
     * ================================================================
     *
     *  Usage:
     *      run check.tier.js --debug
     *
     *  If the user includes "--debug" in the script arguments,
     *  verbose diagnostic output will be printed to the terminal.
     *
     * ================================================================
     */
    const debug = ns.args.includes("--debug");

    /**
     * ================================================================
     *  SOFTWARE CHECKS
     * ================================================================
     *
     *  These determine which hacking tools the player owns.
     *  Tool availability influences tier progression.
     *
     * ================================================================
     */
    const hasBrute = ns.fileExists("BruteSSH.exe", "home");
    const hasFTP   = ns.fileExists("FTPCrack.exe", "home");
    const hasSMTP  = ns.fileExists("relaySMTP.exe", "home");
    const hasHTTP  = ns.fileExists("HTTPWorm.exe", "home");
    const hasSQL   = ns.fileExists("SQLInject.exe", "home");

    /**
     * ================================================================
     *  NETWORK RAM
     * ================================================================
     *
     *  Total RAM across all rooted servers.
     *  Used to determine whether the network is large enough
     *  to support higher-tier automation.
     *
     * ================================================================
     */
    const netRam = getNetworkRam(ns);

    /**
     * ================================================================
     *  TIER LOGIC
     * ================================================================
     *
     *  Tier thresholds are based on:
     *    - Available hacking tools
     *    - Total network RAM
     *
     *  Tiers:
     *    basic     → minimal tools, minimal RAM
     *    mid       → BruteSSH + moderate RAM
     *    advanced  → BruteSSH + FTPCrack + higher RAM
     *    endgame   → all tools + very large RAM pool
     *
     * ================================================================
     */
    let tier = "basic";

    if (hasBrute && netRam >= 58)
        tier = "mid";

    if (hasBrute && hasFTP && netRam >= 128)
        tier = "advanced";

    if (hasBrute && hasFTP && hasSMTP && hasHTTP && hasSQL && netRam >= 512)
        tier = "endgame";

    /**
     * ================================================================
     *  DEBUG OUTPUT (OPTIONAL)
     * ================================================================
     */
    if (debug) {
        ns.tprint("=== DEBUG: check.tier.js ===");
        ns.tprint(`Tier computed: ${tier}`);
        ns.tprint(`Network RAM: ${netRam}`);
        ns.tprint(`Tools: Brute=${hasBrute}, FTP=${hasFTP}, SMTP=${hasSMTP}, HTTP=${hasHTTP}, SQL=${hasSQL}`);
    }

    /**
     * ================================================================
     *  WRITE TIER TO FILE
     * ================================================================
     *
     *  The tier is written to tier.txt for other scripts to consume.
     *  This file is overwritten each run.
     *
     * ================================================================
     */
    ns.write("tier.txt", tier, "w");

    // Allow the write to flush
    await ns.sleep(10);
}

/**
 * ================================================================
 *  NETWORK RAM CALCULATION
 * ================================================================
 *
 *  Sums the maximum RAM of all rooted servers.
 *
 * ================================================================
 */
function getNetworkRam(ns) {
    return scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .reduce((sum, s) => sum + ns.getServerMaxRam(s), 0);
}

/**
 * ================================================================
 *  NETWORK SCANNER
 * ================================================================
 *
 *  Returns a list of all servers reachable from home.
 *
 * ================================================================
 */
function scanAllServers(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length) {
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
