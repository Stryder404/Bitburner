/** @param {NS} ns **/
export async function main(ns) {
    const money = ns.getPlayer().money;
    ns.tprint(JSON.stringify({ money }));
}
