/** @param {NS} ns **/
export async function main(ns) {
    const target = ns.args[0] || getBestTarget(ns);

    if (!target) {
        ns.tprint(JSON.stringify({
            target: null,
            isReady: false,
            reason: "No valid targets found"
        }));
        return;
    }

    const moneyNow = ns.getServerMoneyAvailable(target);
    const moneyMax = ns.getServerMaxMoney(target);
    const secNow = ns.getServerSecurityLevel(target);
    const secMin = ns.getServerMinSecurityLevel(target);

    const moneyPct = moneyMax > 0 ? moneyNow / moneyMax : 0;
    const securityDelta = secNow - secMin;

    const weakenTime = ns.getWeakenTime(target);
    const growTime = ns.getGrowTime(target);
    const hackTime = ns.getHackTime(target);

    // Batch readiness rules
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

    ns.tprint(JSON.stringify({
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
    }));
}

function getBestTarget(ns) {
    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .filter(s => ns.getServerMaxMoney(s) > 0);

    if (servers.length === 0) return null;

    // Sort by max money descending
    servers.sort((a, b) => ns.getServerMaxMoney(b) - ns.getServerMaxMoney(a));

    return servers[0];
}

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
