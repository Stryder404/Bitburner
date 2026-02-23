/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Hacknet — RAM Upgrade
 * -------------------------------
 * Upgrades the cheapest Hacknet RAM tier.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Upgrading Hacknet RAM");

    const nodes = ns.hacknet.numNodes();
    if (nodes === 0) return;

    let cheapest = 0;
    let cheapestCost = Infinity;

    for (let i = 0; i < nodes; i++) {
        const cost = ns.hacknet.getRamUpgradeCost(i, 1);
        if (cost < cheapestCost) {
            cheapestCost = cost;
            cheapest = i;
        }
    }

    ns.hacknet.upgradeRam(cheapest, 1);

    log(ns, "PURCHASE", `Upgraded Hacknet node ${cheapest} RAM`);
}
