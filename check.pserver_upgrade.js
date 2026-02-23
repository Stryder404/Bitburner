/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * CHECK: Upgrade Existing Personal Server
 * ---------------------------------------
 * Determines whether the smallest pserver can be upgraded.
 */

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "CHECK", "Running check.pserver_upgrade.js");

    const key = ns.getScriptName();
    let state = loadState(ns);

    const servers = ns.getPurchasedServers();

    if (servers.length === 0) {
        state[key] = {
            canPurchase: false,
            reason: "no-servers",
            cost: Infinity,
            ram: 0,
            singularity: false
        };
        return saveState(ns, state);
    }

    // Find smallest RAM server
    let smallest = Infinity;
    for (const s of servers) {
        smallest = Math.min(smallest, ns.getServerMaxRam(s));
    }

    const nextRam = smallest * 2;
    const maxRam = ns.getPurchasedServerMaxRam();

    if (nextRam > maxRam) {
        state[key] = {
            canPurchase: false,
            reason: "maxed-out",
            cost: Infinity,
            ram: smallest,
            singularity: false
        };
        return saveState(ns, state);
    }

    const cost = ns.getPurchasedServerCost(nextRam);

    state[key] = {
        canPurchase: true,
        reason: "ok",
        cost,
        ram: nextRam,
        singularity: false
    };

    saveState(ns, state);
    log(ns, "CHECK", "Completed check.pserver_upgrade.js");
}

function loadState(ns) { try { return JSON.parse(ns.read("upgrade_state.json") || "{}"); } catch { return {}; } }
function saveState(ns, state) { ns.write("upgrade_state.json", JSON.stringify(state, null, 2), "w"); }
