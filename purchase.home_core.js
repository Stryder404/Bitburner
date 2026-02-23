/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE: Home — Core Upgrade (Singularity)
 * -------------------------------------------
 * Performs exactly one home core upgrade.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "PURCHASE", "Upgrading home cores");

    ns.upgradeHomeCores();

    log(ns, "PURCHASE", "Completed home core upgrade");
}
