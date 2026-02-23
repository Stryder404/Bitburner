/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Hacknet — Core Upgrade
 * --------------------------------
 * Upgrades the cheapest Hacknet core tier.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Upgrading Hacknet core");

    const nodes = ns.hacknet.numNodes();
    if (nodes === 0) return;

    let cheapest = 0;
    let cheapestCost = Infinity;

    for (let i = 0; i < nodes; i++) {
        const cost = ns.hacknet.getCoreUpgradeCost(i, 1);
        if (cost < cheapestCost) {
            cheapestCost = cost;
            cheapest = i;
        }
    }

    ns.hacknet.upgradeCore(cheapest, 1);

    log(ns, "PURCHASE", `Upgraded Hacknet node ${cheapest} core`);
}
