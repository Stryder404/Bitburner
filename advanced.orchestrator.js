/** @param {NS} ns **/
import { log } from "util.logger.js";

const UPGRADE_MANAGER = "util.upgrade_manager.js";
const DISTRIBUTOR = "advanced.distributor.js";

export async function main(ns) {
    ns.disableLog("ALL");
    log(ns, "ORCH", `advanced.orchestrator started on ${ns.getHostname()} (pid ${ns.pid})`);

    while (true) {
        const upgradeOk = ensureUpgradeManagerRunning(ns);
        if (!upgradeOk) {
            log(ns, "ORCH", `Upgrade manager not running; skipping distributor launch this loop.`);
        } else {
            ensureDistributorRunning(ns);
        }

        // --- ADVANCED-TIER HACKING LOGIC HERE ---

        await ns.sleep(400);
    }
}

function ensureUpgradeManagerRunning(ns) {
    if (isRunningAnywhere(ns, UPGRADE_MANAGER)) return true;

    const ramNeeded = ns.getScriptRam(UPGRADE_MANAGER);
    const server = getPreferredServer(ns, ramNeeded);

    if (!server) {
        log(ns, "ORCH", `No server has enough RAM to launch ${UPGRADE_MANAGER} (${ramNeeded}GB).`);
        return false;
    }

    if (!ns.fileExists(UPGRADE_MANAGER, server)) {
        log(ns, "ORCH", `${UPGRADE_MANAGER} missing on ${server}.`);
        return false;
    }

    if (!ns.hasRootAccess(server)) {
        log(ns, "ORCH", `No root access on ${server} for ${UPGRADE_MANAGER}.`);
        return false;
    }

    const pid = ns.exec(UPGRADE_MANAGER, server, 1);
    if (pid === 0) {
        log(ns, "ORCH", `Failed to exec ${UPGRADE_MANAGER} on ${server}.`);
        return false;
    }

    log(ns, "ORCH", `Launched ${UPGRADE_MANAGER} on ${server} (pid ${pid}).`);
    return true;
}

function ensureDistributorRunning(ns) {
    if (isRunningAnywhere(ns, DISTRIBUTOR)) return;

    const ramNeeded = ns.getScriptRam(DISTRIBUTOR);
    const server = getPreferredServer(ns, ramNeeded);

    if (!server) {
        log(ns, "ORCH", `No server has enough RAM to launch ${DISTRIBUTOR} (${ramNeeded}GB).`);
        return;
    }

    if (!ns.fileExists(DISTRIBUTOR, server)) {
        log(ns, "ORCH", `${DISTRIBUTOR} missing on ${server}.`);
        return;
    }

    if (!ns.hasRootAccess(server)) {
        log(ns, "ORCH", `No root access on ${server} for ${DISTRIBUTOR}.`);
        return;
    }

    const pid = ns.exec(DISTRIBUTOR, server, 1);
    if (pid === 0) log(ns, "DIST", `Failed to exec ${DISTRIBUTOR} on ${server}.`);
    else log(ns, "DIST", `Launched ${DISTRIBUTOR} on ${server} (pid ${pid}).`);
}

function isRunningAnywhere(ns, script) {
    for (const s of scanAll(ns)) {
        try {
            if (!ns.hasRootAccess(s)) continue;
            for (const p of ns.ps(s))
                if (p.filename === script) return true;
        } catch {}
    }
    return false;
}

function getPreferredServer(ns, ramNeeded) {
    if (ns.serverExists("pserver-0")) {
        const free = ns.getServerMaxRam("pserver-0") - ns.getServerUsedRam("pserver-0");
        if (free >= ramNeeded) return "pserver-0";
    }

    const homeFree = ns.getServerMaxRam("home") - ns.getServerUsedRam("home");
    if (homeFree >= ramNeeded) return "home";

    for (const s of scanAll(ns)) {
        if (s === "home" || s === "pserver-0") continue;
        if (!ns.hasRootAccess(s)) continue;

        const free = ns.getServerMaxRam(s) - ns.getServerUsedRam(s);
        if (free >= ramNeeded) return s;
    }

    return null;
}

function scanAll(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];
    while (stack.length) {
        const host = stack.pop();
        for (const next of ns.scan(host))
            if (!visited.has(next)) { visited.add(next); stack.push(next); }
    }
    return [...visited];
}
