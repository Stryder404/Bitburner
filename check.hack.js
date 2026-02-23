/** @param {NS} ns **/
export async function main(ns) {
    ns.tprint("Host:", ns.getHostname());
    ns.tprint("Hacking:", ns.getPlayer().hacking);
}
