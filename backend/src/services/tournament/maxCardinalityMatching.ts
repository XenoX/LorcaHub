/**
 * Couplage de cardinalité maximale dans un graphe quelconque (algorithme d'Edmonds, "blossom").
 * Complexité O(n³), suffisant pour la taille d'un tournoi.
 *
 * @param n Nombre de sommets (0..n-1)
 * @param adjacency Liste d'adjacence (graphe non orienté : chaque arête doit apparaître dans les deux sens)
 * @returns Tableau `match` où match[v] est le partenaire de v, ou -1 si v n'est pas couplé
 */
export function maxCardinalityMatching(n: number, adjacency: number[][]): number[] {
  const match = new Array<number>(n).fill(-1);
  const parent = new Array<number>(n).fill(-1);
  const base = new Array<number>(n).fill(0);
  const used = new Array<boolean>(n).fill(false);
  const inBlossom = new Array<boolean>(n).fill(false);

  // Couplage initial glouton pour accélérer
  for (let v = 0; v < n; v++) {
    if (match[v] !== -1) continue;
    const u = adjacency[v].find((to) => match[to] === -1);
    if (u !== undefined) {
      match[v] = u;
      match[u] = v;
    }
  }

  const lowestCommonAncestor = (a: number, b: number): number => {
    const seen = new Array<boolean>(n).fill(false);
    for (;;) {
      a = base[a];
      seen[a] = true;
      if (match[a] === -1) break;
      a = parent[match[a]];
    }
    for (;;) {
      b = base[b];
      if (seen[b]) return b;
      b = parent[match[b]];
    }
  };

  const markPath = (v: number, blossomBase: number, child: number): void => {
    while (base[v] !== blossomBase) {
      inBlossom[base[v]] = true;
      inBlossom[base[match[v]]] = true;
      parent[v] = child;
      child = match[v];
      v = parent[match[v]];
    }
  };

  const findAugmentingPath = (root: number): number => {
    used.fill(false);
    parent.fill(-1);
    for (let i = 0; i < n; i++) base[i] = i;

    used[root] = true;
    const queue: number[] = [root];
    let head = 0;

    while (head < queue.length) {
      const v = queue[head++];
      for (const to of adjacency[v]) {
        if (base[v] === base[to] || match[v] === to) continue;

        if (to === root || (match[to] !== -1 && parent[match[to]] !== -1)) {
          // Cycle impair : contracter la fleur
          const blossomBase = lowestCommonAncestor(v, to);
          inBlossom.fill(false);
          markPath(v, blossomBase, to);
          markPath(to, blossomBase, v);
          for (let i = 0; i < n; i++) {
            if (inBlossom[base[i]]) {
              base[i] = blossomBase;
              if (!used[i]) {
                used[i] = true;
                queue.push(i);
              }
            }
          }
        } else if (parent[to] === -1) {
          parent[to] = v;
          if (match[to] === -1) return to;
          used[match[to]] = true;
          queue.push(match[to]);
        }
      }
    }
    return -1;
  };

  for (let v = 0; v < n; v++) {
    if (match[v] !== -1) continue;
    let u = findAugmentingPath(v);
    // Inverser le chemin augmentant
    while (u !== -1) {
      const pv = parent[u];
      const ppv = match[pv];
      match[u] = pv;
      match[pv] = u;
      u = ppv;
    }
  }

  return match;
}
