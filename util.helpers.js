/** @param {NS} ns **/

export function unique(arr) {
    return [...new Set(arr)];
}

export function sortByMoney(ns, servers) {
    return servers
        .map(h => ({ host: h, money: ns.getServerMaxMoney(h) }))
        .sort((a, b) => b.money - a.money)
        .map(o => o.host);
}

export function sleep(ns, ms) {
    return ns.sleep(ms);
}
