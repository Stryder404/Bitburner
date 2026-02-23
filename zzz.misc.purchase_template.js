/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * PURCHASE TEMPLATE
 * -----------------
 * This script performs exactly ONE purchase action.
 *
 * Responsibilities:
 *   ✔ Perform the purchase action ONLY
 *   ✔ Log start and completion using util.logger.js
 *   ✔ Never compute cost
 *   ✔ Never compute eligibility
 *   ✔ Never check affordability
 *   ✔ Never check RAM availability
 *   ✔ Never write to upgrade_state.json
 *   ✔ Never print to terminal
 *   ✔ Never enforce single-instance logic
 *
 * The upgrade manager guarantees:
 *   - Eligibility (canPurchase = true)
 *   - Affordability (player has enough money)
 *   - RAM availability on the chosen server
 *   - Singularity safety (home-only when required)
 *
 * Replace the placeholder purchase action with the actual call:
 *   - ns.purchaseServer(...)
 *   - ns.hacknet.purchaseNode()
 *   - ns.upgradeHomeRam()
 *   - ns.purchaseTor()
 *   - etc.
 */

export async function main(ns) {
    ns.disableLog("ALL");

    log(ns, "PURCHASE", `Starting ${ns.getScriptName()} purchase`);

    //
    // --- PERFORM PURCHASE ACTION HERE ---
    //
    // Example placeholder:
    // ns.hacknet.purchaseNode();
    //
    // Replace with the correct purchase call for this script.
    //

    // <purchase action goes here>

    //
    // --- COMPLETION LOG ---
    //
    log(ns, "PURCHASE", `Completed ${ns.getScriptName()} purchase`);
}
