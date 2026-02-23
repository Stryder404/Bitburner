/** @param {NS} ns **/
import { log } from "util.logger.js";

/**
 * HACKING UTILITIES
 * -----------------
 * Contains:
 *  - getTimings: returns weaken/grow/hack times
 *  - distributeWork: spreads threads across all rooted servers
 *  - scanAllServers: shared network scanner
 */

/**
 * Return weaken/grow/hack times for a target.
 */
export function getTimings(ns, target) {
    const timings = {
        weaken: ns.getWeakenTime(target),
        grow: ns.getGrowTime(target),
        hack: ns.getHackTime(target)
    };

    log(ns, "UTIL", `Timings for ${target}: W=${timings.weaken}, G=${timings.grow}, H=${timings.hack}`);
    return timings;
}

/**
 * Distributed thread allocator.
 * Launches a script across ALL rooted servers, filling RAM everywhere.
 */
export function distributeWork(ns, script, threadsNeeded, ...args) {
    const servers = scanAllServers(ns)
        .filter(s => ns.hasRootAccess(s))
        .filter(s => ns.getServerMaxRam(s) > 0);

    let threadsRemaining = threadsNeeded;
    const scriptRam = ns.getScriptRam(script);

    for (const server of servers) {
        const free = ns.getServerMaxRam(server) - ns.getServerUsedRam(server);
        const possible = Math.floor(free / scriptRam);
        if (possible <= 0) continue;

        const toRun = Math.min(possible, threadsRemaining);

        if (toRun > 0) {
            ns.exec(script, server, toRun, ...args);
            threadsRemaining -= toRun;
        }

        if (threadsRemaining <= 0) break;
    }

    return threadsRemaining;
}

/**
 * Network scanner used by distributeWork.
 */
export function scanAllServers(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
        const host = stack.pop();
        for (const next of ns.scan(host)) {
            if (!visited.has(next)) {
                visited.add(next);
                stack.push(next);
            }
        }
    }

    return [...visited];
}
