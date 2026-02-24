/** @param {NS} ns **/

import { log } from "util.logger.js";

const ORCH_PORT = 1;          // orchestrator → distributor
const PLAN_TTL_MS = 5000;     // how often to refresh the plan

export async function main(ns) {
    ns.disableLog("ALL");
    ns.clearPort(ORCH_PORT);

    log(ns, "ORCH", "Orchestrator starting");

    while (true) {
        const tier = (ns.read("tier.txt") || "basic").trim();
        const plan = buildBatchPlanForTier(ns, tier);

        if (plan) {
            const handle = ns.getPortHandle(ORCH_PORT);
            // Clear any stale plans and push the latest
            while (!handle.empty()) handle.read();
            handle.write(JSON.stringify(plan));
            log(ns, "ORCH", `Pushed batch plan for tier='${tier}' target='${plan.target}'`);
        } else {
            log(ns, "ORCH", `No plan generated for tier='${tier}'`);
        }

        await ns.sleep(PLAN_TTL_MS);
    }
}

/**
 * Build a batch plan for the current tier.
 * This is where you plug in full HWGW math.
 */
function buildBatchPlanForTier(ns, tier) {
    // Example: single-target, simple placeholder plan
    // Replace this with your real HWGW calculations.
    const target = "n00dles";

    const weakenTime = ns.getWeakenTime(target);
    const growTime   = ns.getGrowTime(target);
    const hackTime   = ns.getHackTime(target);

    const batchSpacing = 200; // ms between operations
    const maxBatches   = 10;

    const hackThreads   = 10;
    const growThreads   = 30;
    const weakenThreads = 20; // could be split into two weaks if you like

    return {
        tier,
        target,
        timings: {
            weakenTime,
            growTime,
            hackTime,
            batchSpacing,
        },
        threads: {
            hack: hackThreads,
            grow: growThreads,
            weaken: weakenThreads,
        },
        maxBatches,
        mode: "HWGW",
    };
}
