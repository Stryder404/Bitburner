/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");

    //
    // --- HOME-ONLY, SINGLE INSTANCE ---
    //
    if (ns.getHostname() !== "home") return;
    const others = ns.ps("home").filter(
        p => p.filename === ns.getScriptName() && p.pid !== ns.pid
    );
    if (others.length > 0) return;

    //
    // --- OPEN HUD WINDOW ---
    //
    ns.ui.openTail();
    ns.clearLog();

    //
    // --- MAIN LOOP ---
    //
    while (true) {
        ns.clearLog();

        //
        // --- FETCH MULTI-TARGET BATCH HEALTH ---
        //
        const results = runCheck(ns, "check.multi_batch_health.js");

        ns.print("=== BATCH HEALTH DASHBOARD ===");

        if (!results || results.length === 0) {
            ns.print("No batch health data available.");
            await ns.sleep(1000);
            continue;
        }

        //
        // --- DISPLAY TABLE ---
        //
        for (const r of results) {
            ns.print(`Target: ${r.target}`);
            ns.print(`  Money%:        ${(r.moneyPct * 100).toFixed(1)}%`);
            ns.print(`  Sec Delta:     ${r.securityDelta.toFixed(2)}`);
            ns.print(`  Ready:         ${r.isReady}`);
            ns.print(`  Reason:        ${r.reason}`);
            ns.print(`  Timings:`);
            ns.print(`    Hack:   ${r.timings.hack}`);
            ns.print(`    Grow:   ${r.timings.grow}`);
            ns.print(`    Weaken: ${r.timings.weaken}`);
            ns.print("");
        }

        await ns.sleep(1000);
    }
}

//
// --- HELPER: RUN CHECK SCRIPT AND PARSE JSON ---
//
function runCheck(ns, script) {
    const temp = `/temp/${script}.txt`;

    const pid = ns.run(script, 1, temp);
    if (pid === 0) return null;

    // Wait for script to finish
    for (let i = 0; i < 20; i++) {
        if (!ns.isRunning(pid)) break;
        ns.sleep(5);
    }

    if (!ns.fileExists(temp)) return null;

    try {
        const data = JSON.parse(ns.read(temp));
        ns.rm(temp);
        return data;
    } catch {
        ns.rm(temp);
        return null;
    }
}
