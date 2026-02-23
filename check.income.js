/** @param {NS} ns **/
export async function main(ns) {
    const income = ns.getTotalScriptIncome()[0];
    ns.tprint(JSON.stringify({ income }));
}
