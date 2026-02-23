/** @param {NS} ns **/
export async function main(ns) {
    const p = ns.getPlayer();

    // If no TOR, that's always the next software purchase
    if (!p.tor) {
        ns.tprint(JSON.stringify({
            label: "TOR Router",
            cost: 200000,
            description: "Unlocks access to the darkweb market."
        }));
        return;
    }

    // Ordered list of darkweb programs
    const programs = [
        { file: "BruteSSH.exe",     cost: 500000,    desc: "Opens SSH port (1/5)." },
        { file: "FTPCrack.exe",     cost: 1500000,   desc: "Opens FTP port (2/5)." },
        { file: "relaySMTP.exe",    cost: 5000000,   desc: "Opens SMTP port (3/5)." },
        { file: "HTTPWorm.exe",     cost: 30000000,  desc: "Opens HTTP port (4/5)." },
        { file: "SQLInject.exe",    cost: 250000000, desc: "Opens SQL port (5/5)." }
    ];

    for (const prog of programs) {
        if (!ns.fileExists(prog.file, "home")) {
            ns.tprint(JSON.stringify({
                label: prog.file,
                cost: prog.cost,
                description: prog.desc
            }));
            return;
        }
    }

    // If all programs purchased
    ns.tprint(JSON.stringify({
        label: null,
        cost: 0,
        description: "All darkweb software purchased."
    }));
}
