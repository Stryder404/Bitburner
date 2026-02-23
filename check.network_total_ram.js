/** @param {NS} ns **/
export async function main(ns) {
    ns.ui.openTail() // opens log

    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s));

    let totalRam = 0;

    for (const s of servers) {
        totalRam += ns.getServerMaxRam(s);
    }

    ns.tprint(JSON.stringify({
        totalNetworkRam: totalRam
    }));

    ns.print('totalNetworkRam: ', totalRam);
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
