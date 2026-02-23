/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Buy New Personal Server
 * ---------------------------------
 * Performs exactly one purchase of a new pserver.
 * The upgrade manager determines RAM size and eligibility.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Purchasing new pserver");

    // Determine RAM from the smallest affordable tier
    // (Upgrade manager ensures this is valid)
    let ram = 2;
    while (ns.getPurchasedServerCost(ram * 2) <= ns.getServerMoneyAvailable("home")) {
        ram *= 2;
    }

    ns.purchaseServer("pserv", ram);

    log(ns, "PURCHASE", `Purchased pserver with ${ram}GB RAM`);
}
