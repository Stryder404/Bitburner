/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: TOR Router Purchase (Singularity)
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running check.tor.js");

    const key = ns.getScriptName();
    let state = loadState(ns);

    // Already owned
    if (ns.getPlayer().tor) {
        state[key] = {
            canPurchase: false,
            reason: "already-owned",
            cost: Infinity,
            ram: 0,
            singularity: true
        };
        return saveState(ns, state);
    }

    const cost = 200000;
    const money = ns.getServerMoneyAvailable("home");

    state[key] = {
        canPurchase: cost <= money,
        reason: cost <= money ? "ok" : "insufficient-funds",
        cost,
        ram: 0,
        singularity: true
    };

    saveState(ns, state);
    log(ns, "CHECK", "Completed check.tor.js");
}

function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
