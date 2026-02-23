/** @param {NS} ns **/

/**
 * =====================================================================
 *  PURE NETWORK SCANNER — util.scanner.js
 * =====================================================================
 *
 *  Responsibilities:
 *    ✔ Perform a full DFS traversal of the network
 *    ✔ Return a list of all discovered hostnames
 *
 *  Notes:
 *    - This module is intentionally pure:
 *        • No metadata gathering
 *        • No JSON writing
 *        • No rooting
 *        • No side effects
 *    - _main.js uses this list to build server_list.json.
 *    - This keeps RAM usage minimal and responsibilities clean.
 *
 * =====================================================================
 */

export function scanAllServers(ns) {
    const visited = new Set(["home"]);
    const stack = ["home"];

    while (stack.length > 0) {
        const host = stack.pop();

        // ns.scan() returns immediate neighbors of the host
        for (const neighbor of ns.scan(host)) {
            if (!visited.has(neighbor)) {
                visited.add(neighbor);
                stack.push(neighbor);
            }
        }
    }

    return Array.from(visited);
}
