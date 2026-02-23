/** @param {NS} ns **/
import { getTimings, distributeWork } from "util.hacking.js";;
import { log } from "util.logger.js";

export async function main(ns) {
    ns.disableLog("ALL");

    const batchOffsets = JSON.parse(ns.read("batch_timing.json"));

    // Prevent duplicate distributor on same host
    const others = ns.ps(ns.getHostname()).filter(
        p => p.filename === ns.getScriptName() && p.pid !== ns.pid
    );
    if (others.length > 0) return;

    // RAM sanity check
    const ram = ns.getServerMaxRam(ns.getHostname());
    if (ram < 4) {
        log(ns, "DIST", `Insufficient RAM on ${ns.getHostname()} (${ram}GB) — exiting`);
        return;
    }

    const targets = ns.args;
    if (targets.length === 0) {
        log(ns, "DIST", "Endgame distributor started with no targets — exiting");
        return;
    }

    log(ns, "DIST", `Endgame distributor on ${ns.getHostname()} for ${targets.length} targets`);

    while (true) {
        for (const target of targets) {
            const { weaken, grow, hack } = getTimings(ns, target);
            const { weaken: wOff, grow: gOff, hack: hOff } = batchOffsets();
            const now = Date.now();

            log(ns, "DIST", `Scheduling distributed HWG batch on ${target}`);

            distributeWork(ns, "hack.heist.js", 1, target, now + hack + hOff);
            distributeWork(ns, "hack.grow_money.js", 1, target, now + grow + gOff);
            distributeWork(ns, "hack.weaken_security.js", 1, target, now + weaken + wOff);
        }

        await ns.sleep(100);
    }
}
