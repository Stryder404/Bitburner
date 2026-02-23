/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: Home — RAM Upgrade (Singularity)
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running check.home_ram.js");

    const key = ns.getScriptName();
    let state = loadState(ns);

    const cost = ns.getUpgradeHomeRamCost();
    const money = ns.getServerMoneyAvailable("home");

    state[key] = {
        canPurchase: cost <= money,
        reason: cost <= money ? "ok" : "insufficient-funds",
        cost,
        ram: 0,
        singularity: true
    };

    saveState(ns, state);
    log(ns, "CHECK", "Completed check.home_ram.js");
}

function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
