/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK TEMPLATE
 * --------------
 * This script evaluates whether a specific upgrade is currently possible.
 *
 * Responsibilities:
 *   ✔ Load upgrade_state.json
 *   ✔ Compute cost and eligibility for THIS upgrade only
 *   ✔ Write a JSON entry under the key = this script's filename
 *   ✔ Include a `singularity` boolean indicating home-only execution
 *   ✔ Never compute affordability beyond what the check requires
 *   ✔ Never write terminal output
 *   ✔ Never write logs except through util.logger.js
 *   ✔ Never perform the purchase
 *   ✔ Never check RAM availability (upgrade manager handles that)
 *   ✔ Never enforce single-instance logic
 *
 * JSON Format:
 *   state["check.<name>.js"] = {
 *       canPurchase: boolean,
 *       reason: string,
 *       cost: number,
 *       ram: number | 0,
 *       singularity: boolean
 *   }
 *
 * The upgrade manager will:
 *   - Read this JSON
 *   - Sort upgrades by cost
 *   - Use `singularity` to decide where to run checks/purchases
 *   - Run exactly one purchase script per loop
 */

export async function main(ns) {
    ns.disableLog("ALL");

    log(ns, "CHECK", `Running ${ns.getScriptName()} check`);

    //
    // --- LOAD EXISTING STATE ---
    //
    const key = ns.getScriptName();
    let state = loadState(ns);

    //
    // --- PERFORM CHECK LOGIC HERE ---
    //
    // Replace this placeholder logic with the actual upgrade logic.
    //
    // const cost = <compute cost>;
    // const canPurchase = <true/false>;
    // const reason = <string>;
    // const ram = <ram tier or 0>;
    // const singularity = <true/false>;
    //
    // Placeholder defaults:
    const cost = Infinity;
    const canPurchase = false;
    const reason = "not-implemented";
    const ram = 0;
    const singularity = false;   // Set to true for home-only (Singularity) upgrades

    //
    // --- WRITE RESULT TO JSON ---
    //
    state[key] = {
        canPurchase,
        reason,
        cost,
        ram,
        singularity
    };

    saveState(ns, state);

    log(ns, "CHECK", `Completed ${ns.getScriptName()} check`);
}

//
// --- HELPERS ---
//

/**
 * Loads upgrade_state.json safely.
 */
function loadState(ns) {
    try {
        return JSON.parse(ns.read("upgrade_state.json") || "{}");
    } catch {
        return {};
    }
}

/**
 * Writes upgrade_state.json safely.
 */
function saveState(ns, state) {
    ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w");
}
