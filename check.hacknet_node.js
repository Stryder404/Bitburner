/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: Hacknet — Buy New Node
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running check.hacknet_node.js");

    const key = ns.getScriptName();
    let state = loadState(ns);

    const cost = ns.hacknet.getPurchaseNodeCost();
    const money = ns.getServerMoneyAvailable("home");

    state[key] = {
        canPurchase: cost <= money,
        reason: cost <= money ? "ok" : "insufficient-funds",
        cost,
        ram: 0,
        singularity: false
    };

    saveState(ns, state);
    log(ns, "CHECK", "Completed check.hacknet_node.js");
}

function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
