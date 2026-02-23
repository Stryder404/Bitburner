/** @param {NS} ns **/
export async function main(ns) {
    //
    // --- HOME-ONLY ---
    //
    if (ns.getHostname() !== "home") {
        ns.tprint(JSON.stringify({
            error: "check.software_status.js must run on home",
            host: ns.getHostname()
        }));
        return;
    }

    //
    // --- SOFTWARE CHECKS ---
    //
    const software = {
        BruteSSH: ns.fileExists("BruteSSH.exe", "home"),
        FTPCrack: ns.fileExists("FTPCrack.exe", "home"),
        relaySMTP: ns.fileExists("relaySMTP.exe", "home"),
        HTTPWorm: ns.fileExists("HTTPWorm.exe", "home"),
        SQLInject: ns.fileExists("SQLInject.exe", "home")
    };

    //
    // --- NETWORK RAM ---
    //
    const networkRam = getNetworkRam(ns);

    //
    // --- OUTPUT ---
    //
    ns.tprint(JSON.stringify({
        software,
        networkRam
    }));
}

//
// --- NETWORK RAM CALCULATION ---
//
function getNetworkRam(ns) {
    const servers = scanAllServers(ns).filter(s => ns.hasRootAccess(s));
    let total = 0;
    for (const s of servers) {
        total += ns.getServerMaxRam(s);
    }
    return total;
}

//
// --- NETWORK SCAN ---
//
function scanAllServers(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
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
