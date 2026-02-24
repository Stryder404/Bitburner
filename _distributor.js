/** @param {NS} ns **/

import { log } from "util.logger.js";
import { scanAllServers } from "util.scanner.js";

const ORCH_PORT = 1;

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "DIST", "Distributor starting");

    const handle = ns.getPortHandle(ORCH_PORT);
    let currentPlan = null;

    while (true) {
        // Drain all pending messages; keep only the latest plan
        while (!handle.empty()) {
            const raw = handle.read();
            try {
                const parsed = JSON.parse(String(raw));
                currentPlan = parsed;
                log(ns, "DIST", `Received new plan: tier='${parsed.tier}' target='${parsed.target}'`);
            } catch (e) {
                log(ns, "DIST", `Failed to parse plan: ${String(raw)}`);
            }
        }

        if (currentPlan) {
            await applyBatchPlan(ns, currentPlan);
        }

        await ns.sleep(100);
    }
}

/**
 * Apply the current batch plan:
 *  - allocate RAM
 *  - launch HWGW batches
 *  - maintain batch health
 *
 * For now this is a minimal stub that just launches one HWGW batch.
 * You can expand this into a full rolling-batch engine.
 */
async function applyBatchPlan(ns, plan) {
    const { target, timings, threads } = plan;
    const { weakenTime, growTime, hackTime, batchSpacing } = timings;
    const { hack, grow, weaken } = threads;

    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .filter(s => ns.getServerMaxRam(s) > 0);

    if (servers.length === 0) {
        log(ns, "DIST", "No rooted servers with RAM available");
        await ns.sleep(500);
        return;
    }

    const host = pickBestHost(ns, servers, plan);
    if (!host) {
        log(ns, "DIST", "No host with enough RAM for a single batch");
        await ns.sleep(500);
        return;
    }

    // This assumes your hack/grow/weaken scripts accept:
    //   args: [target, delayMs]
    // and internally do: await ns.sleep(delayMs); then ns.hack/grow/weaken(target)
    const now = Date.now();

    const hackDelay   = 0;
    const growDelay   = (weakenTime - growTime) + batchSpacing;
    const weakenDelay = (weakenTime - hackTime) + batchSpacing * 2;

    log(ns, "DIST", `Launching HWGW batch on ${host} → ${target}`);

    ns.exec("hack.js",   host, hack,   target, hackDelay,   now);
    ns.exec("grow.js",   host, grow,   target, growDelay,   now);
    ns.exec("weaken.js", host, weaken, target, weakenDelay, now);

    // Minimal: wait for this batch window to complete before doing more.
    // You can evolve this into a rolling multi-batch scheduler.
    const batchWindow = weakenTime + batchSpacing * 3;
    await ns.sleep(batchWindow);
}

function pickBestHost(ns, servers, plan) {
    const { threads } = plan;
    const ramHack   = ns.getScriptRam("hack.js");
    const ramGrow   = ns.getScriptRam("grow.js");
    const ramWeaken = ns.getScriptRam("weaken.js");

    const needed =
        threads.hack   * ramHack +
        threads.grow   * ramGrow +
        threads.weaken * ramWeaken;

    let best = null;
    let bestDelta = Infinity;

    for (const s of servers) {
        const free = ns.getServerMaxRam(s) - ns.getServerUsedRam(s);
        if (free >= needed) {
            const delta = free - needed;
            if (delta < bestDelta) {
                bestDelta = delta;
                best = s;
            }
        }
    }

    return best;
}
