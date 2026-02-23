/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: Purchase New Personal Server
 * -----------------------------------
 * Determines whether the player can buy a new pserver.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running check.pserver.js");

    const key = ns.getScriptName();
    let state = loadState(ns);

    const existing = ns.getPurchasedServers().length;
    const limit = ns.getPurchasedServerLimit();

    if (existing >= limit) {
        state[key] = {
            canPurchase: false,
            reason: "limit-reached",
            cost: Infinity,
            ram: 0,
            singularity: false
        };
        return saveState(ns, state);
    }

    // Determine smallest RAM tier the player can afford
    let ram = 2;
    let cost = ns.getPurchasedServerCost(ram);

    while (cost > ns.getServerMoneyAvailable("home")) {
        ram *= 2;
        cost = ns.getPurchasedServerCost(ram);

        if (ram > ns.getPurchasedServerMaxRam()) {
            state[key] = {
                canPurchase: false,
                reason: "insufficient-funds",
                cost: Infinity,
                ram: 0,
                singularity: false
            };
            return saveState(ns, state);
        }
    }

    state[key] = {
        canPurchase: true,
        reason: "ok",
        cost,
        ram,
        singularity: false
    };

    saveState(ns, state);
    log(ns, "CHECK", "Completed check.pserver.js");
}

function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
