/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: TOR Router (Singularity)
 * ----------------------------------
 * Performs exactly one TOR purchase.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Purchasing TOR router");

    ns.purchaseTor();

    log(ns, "PURCHASE", "Completed TOR purchase");
}
