/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: Hacknet — Core Upgrade
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running hacknet core check");

    const key = ns.getScriptName();
    let state = loadState(ns);

    const nodes = ns.hacknet.numNodes();
    if (nodes === 0) {
        state[key] = { canPurchase: false, reason: "no-nodes", cost: Infinity, ram: 0 };
        return saveState(ns, state);
    }

    let cheapest = Infinity;
    for (let i = 0; i < nodes; i++) {
        cheapest = Math.min(cheapest, ns.hacknet.getCoreUpgradeCost(i, 1));
    }

    const money = ns.getServerMoneyAvailable("home");

    state[key] = {
        canPurchase: cheapest <= money,
        reason: cheapest <= money ? "ok" : "insufficient-funds",
        cost: cheapest,
        ram: 0
    };

    saveState(ns, state);
}

//
// --- HELPERS ---
function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
