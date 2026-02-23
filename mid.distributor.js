/** @param {NS} ns **/
import { getTimings, distributeWork } from "util.hacking.js";;
import { log } from "util.logger.js";

export async function main(ns) {
    ns.disableLog("ALL");

    const batchOffsets = JSON.parse(ns.read("batch_timing.json"));

    if (alreadyRunning(ns)) return;

    const target = ns.args[0];
    if (!target) {
        log(ns, "DIST", "Distributor started with no target — exiting");
        return;
    }

    log(ns, "DIST", `Mid distributor starting on ${ns.getHostname()} for ${target}`);

    while (true) {
        const servers = scanAll(ns).filter(s => ns.hasRootAccess(s));

        const { weaken, grow, hack } = getTimings(ns, target);
        const { weaken: wOff, grow: gOff, hack: hOff } = batchOffsets();
        const now = Date.now();

        deploy(ns, servers, "hack.heist.js", target, now + hack + hOff);
        deploy(ns, servers, "hack.grow_money.js", target, now + grow + gOff);
        deploy(ns, servers, "hack.weaken_security.js", target, now + weaken + wOff);

        await ns.sleep(200);
    }
}

function deploy(ns, servers, script, target, execTime) {
    const ramPerThread = ns.getScriptRam(script);

    for (const server of servers) {
        const free = ns.getServerMaxRam(server) - ns.getServerUsedRam(server);
        const threads = Math.floor(free / ramPerThread);
        if (threads <= 0) continue;

        log(ns, "DIST", `Deploying ${threads} threads of ${script} to ${server} for ${target}`);
        ns.exec(script, server, threads, target, execTime);
    }
}

function alreadyRunning(ns) {
    const servers = scanAll(ns);
    for (const s of servers) {
        for (const p of ns.ps(s)) {
            if (p.filename === ns.getScriptName() && p.pid !== ns.pid) return true;
        }
    }
    return false;
}

function scanAll(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];
    while (stack.length) {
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
