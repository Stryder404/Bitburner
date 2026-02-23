/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Home — RAM Upgrade (Singularity)
 * ------------------------------------------
 * Performs exactly one home RAM upgrade.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Upgrading home RAM");

    ns.upgradeHomeRam();

    log(ns, "PURCHASE", "Completed home RAM upgrade");
}
