/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Upgrade Existing Personal Server
 * ------------------------------------------
 * Upgrades the smallest-RAM pserver to the next tier.
 * Upgrade manager ensures eligibility and affordability.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Upgrading pserver");

    const servers = ns.getPurchasedServers();
    if (servers.length === 0) return;

    // Find smallest RAM server
    let smallest = servers[0];
    for (const s of servers) {
        if (ns.getServerMaxRam(s) < ns.getServerMaxRam(smallest)) {
            smallest = s;
        }
    }

    const currentRam = ns.getServerMaxRam(smallest);
    const newRam = currentRam * 2;

    // Delete and replace
    ns.deleteServer(smallest);
    ns.purchaseServer("pserv", newRam);

    log(ns, "PURCHASE", `Upgraded pserver from ${currentRam}GB → ${newRam}GB`);
}
