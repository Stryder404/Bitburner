/** @param {NS} ns **/
export async function main(ns) {
    const targets = ns.args.length > 0
        ? ns.args
        : getTopTargets(ns, 5); // fallback: top 5 servers

    const results = [];

    for (const target of targets) {
        const moneyNow = ns.getServerMoneyAvailable(target);
        const moneyMax = ns.getServerMaxMoney(target);
        const secNow = ns.getServerSecurityLevel(target);
        const secMin = ns.getServerMinSecurityLevel(target);

        const moneyPct = moneyMax > 0 ? moneyNow / moneyMax : 0;
        const securityDelta = secNow - secMin;

        const weakenTime = ns.getWeakenTime(target);
        const growTime = ns.getGrowTime(target);
        const hackTime = ns.getHackTime(target);

        let isReady = true;
        let reason = "OK";

        if (moneyPct < 0.95) {
            isReady = false;
            reason = "Money not fully grown";
        }

        if (securityDelta > 1) {
            isReady = false;
            reason = "Security too high";
        }

        results.push({
            target,
            moneyPct,
            securityDelta,
            isReady,
            reason,
            timings: {
                weaken: weakenTime,
                grow: growTime,
                hack: hackTime
            }
        });
    }

    ns.tprint(JSON.stringify(results));
}

//
// --- AUTO‑TARGET SELECTION (same logic as your orchestrator) ---
//
function getTopTargets(ns, count) {
    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .filter(s => ns.getServerMaxMoney(s) > 0);

    servers.sort((a, b) =>
        ns.getServerMaxMoney(b) - ns.getServerMaxMoney(a)
    );

    return servers.slice(0, count);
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
