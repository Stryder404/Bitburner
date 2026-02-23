/** @param {NS} ns **/
export async function main(ns) {
    ns.disableLog("ALL");

    //
    // --- HOME-ONLY, SINGLE-INSTANCE ---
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
    // --- MAIN HUD LOOP ---
    //
    while (true) {
        ns.clearLog();

        //
        // --- FETCH CHECK SCRIPT RESULTS ---
        //
        const income = runCheck(ns, "check.income.js");
        const wallet = runCheck(ns, "check.wallet.js");
        const software = runCheck(ns, "check.next_software.js");
        const root = runCheck(ns, "check.next_root_target.js");

        //
        // --- DISPLAY ---
        //
        ns.print("=== STAT HUD ===");

        ns.print(`Money/sec: ${income?.income ?? "N/A"}`);
        ns.print(`Wallet:    ${wallet?.money ?? "N/A"}`);
        ns.print("");

        ns.print("Next software purchase:");
        if (software?.label) {
            ns.print(`  What:   ${software.label}`);
            ns.print(`  Cost:   ${software.cost}`);
            ns.print(`  Detail: ${software.description}`);
        } else {
            ns.print("  All software purchased.");
        }

        ns.print("");
        ns.print("Next root target:");
        if (root?.host) {
            ns.print(`  Host:    ${root.host}`);
            ns.print(`  ReqHack: ${root.requiredHacking}`);
            ns.print(`  Ports:   ${root.ports}`);
        } else {
            ns.print("  None");
        }

        await ns.sleep(1000);
    }
}

//
// --- HELPER: RUN CHECK SCRIPT AND PARSE JSON ---
//
function runCheck(ns, script) {
    const temp = `/temp/${script}.txt`;

    // Run the check script and redirect output to a temp file
    const pid = ns.run(script, 1, temp);
    if (pid === 0) return null;

    // Wait for script to finish
    for (let i = 0; i < 20; i++) {
        if (!ns.isRunning(pid)) break;
        ns.sleep(5);
    }

    // Read result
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
