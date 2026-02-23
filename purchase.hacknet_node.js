/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Hacknet — Buy New Node
 * --------------------------------
 * Performs exactly one Hacknet node purchase.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Purchasing Hacknet node");

    ns.hacknet.purchaseNode();

    log(ns, "PURCHASE", "Completed Hacknet node purchase");
}
