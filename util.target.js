/** @param {NS} ns **/
import { scanAllServers } from "util.scanner.js";
import { log } from "util.logger.js";

/**
 * Returns all valid targets, guaranteed to never return an empty array.
 * If no valid servers exist, falls back to ["n00dles"].
 */
export function getAllValidTargets(ns) {
    const player = ns.getPlayer();
    const servers = scanAllServers(ns);

    const valid = servers
        .filter(h => h !== "home")
        .filter(h => ns.hasRootAccess(h))
        .filter(h => ns.getServerMaxMoney(h) > 0)
        .filter(h => ns.getServerRequiredHackingLevel(h) <= player.hacking);

    if (valid.length === 0) {
        log(ns, "UTIL", "No valid targets found — falling back to n00dles");
        return ["n00dles"];
    }

    return valid;
}

/**
 * Returns the top N targets by max money.
 * Always returns at least one target due to fallback logic.
 */
export function getTopTargets(ns, count = 1) {
    const targets = getAllValidTargets(ns)
        .map(h => ({ host: h, money: ns.getServerMaxMoney(h) }))
        .sort((a, b) => b.money - a.money)
        .slice(0, count)
        .map(o => o.host);

    log(ns, "UTIL", `Top ${count} targets: ${targets.join(", ")}`);
    return targets;
}

/**
 * Returns all valid targets sorted by max money.
 * Always returns at least one target due to fallback logic.
 */
export function getUnlimitedTargets(ns) {
    const targets = getAllValidTargets(ns)
        .map(h => ({ host: h, money: ns.getServerMaxMoney(h) }))
        .sort((a, b) => b.money - a.money)
        .map(o => o.host);

    log(ns, "UTIL", `Unlimited targets: ${targets.length} servers`);
    return targets;
}
