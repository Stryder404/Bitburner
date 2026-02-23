/** @param {NS} ns */
export async function main(ns) {
  const p = ns.getPlayer();
  ns.tprint("Player object keys:", Object.keys(p));
}