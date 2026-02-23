/** @param {NS} ns **/
import { log } from "util.logger.js";

export async function main(ns) {
    const ram = ns.getServerMaxRam(ns.getHostname());
    if (ram < 2) return;

    const target = ns.args[0];
    const execTime = ns.args[1];

    if (!target) return;

    if (execTime && execTime > Date.now()) {
        await ns.sleep(execTime - Date.now());
    }

    log(ns, "GROW", `GROW on ${target} from ${ns.getHostname()}`);
    await ns.grow(target);
}
