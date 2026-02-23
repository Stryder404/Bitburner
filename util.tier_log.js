/** @param {NS} ns **/
export async function main(ns) {
    // --- SOFTWARE ---
    const hasBrute = ns.fileExists("BruteSSH.exe", "home");
    const hasFTP = ns.fileExists("FTPCrack.exe", "home");
    const hasSMTP = ns.fileExists("relaySMTP.exe", "home");
    const hasHTTP = ns.fileExists("HTTPWorm.exe", "home");
    const hasSQL = ns.fileExists("SQLInject.exe", "home");

    // --- NETWORK RAM ---
    const netRam = getNetworkRam(ns);

    // --- TIER LOGIC ---
    let tier = "basic";
    if (hasBrute && netRam >= 58) tier = "mid";
    if (hasBrute && hasFTP && netRam >= 128) tier = "advanced";
    if (hasBrute && hasFTP && hasSMTP && hasHTTP && hasSQL && netRam >= 512) tier = "endgame";

    // ⭐ MACHINE-READABLE OUTPUT (LOGS ONLY)
    ns.print(tier);

    // ⭐ Keep alive long enough for _main.js to read logs
    await ns.sleep(10);
}

function getNetworkRam(ns) {
    return scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .reduce((sum, s) => sum + ns.getServerMaxRam(s), 0);
}

function scanAllServers(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];
    while (stack.length) {
        const host = stack.pop();
        for (const n of ns.scan(host)) {
            if (!visited.has(n)) {
                visited.add(n);
                stack.push(n);
            }
        }
    }
    return [...visited];
}
