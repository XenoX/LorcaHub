import { describe, it, expect } from 'vitest';
import { maxCardinalityMatching } from './maxCardinalityMatching';

// Référence par force brute pour les petits graphes
const bruteForceMaxMatching = (n: number, edges: boolean[][]): number => {
  const solve = (used: boolean[]): number => {
    const i = used.indexOf(false);
    if (i === -1) return 0;
    used[i] = true;
    let best = solve(used); // i reste seul
    for (let j = i + 1; j < n; j++) {
      if (!used[j] && edges[i][j]) {
        used[j] = true;
        best = Math.max(best, 1 + solve(used));
        used[j] = false;
      }
    }
    used[i] = false;
    return best;
  };
  return solve(new Array<boolean>(n).fill(false));
};

describe('maxCardinalityMatching', () => {
  it('returns a valid maximum matching on random graphs', () => {
    for (let attempt = 0; attempt < 300; attempt++) {
      const n = 1 + Math.floor(Math.random() * 10);
      const density = Math.random();
      const edges = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.random() < density) edges[i][j] = edges[j][i] = true;
        }
      }
      const adjacency = edges.map((row) => row.flatMap((e, j) => (e ? [j] : [])));

      const match = maxCardinalityMatching(n, adjacency);

      match.forEach((partner, v) => {
        if (partner !== -1) {
          expect(match[partner]).toBe(v);
          expect(edges[v][partner]).toBe(true);
        }
      });
      const size = match.filter((m) => m !== -1).length / 2;
      expect(size).toBe(bruteForceMaxMatching(n, edges));
    }
  });

  it('handles odd cycles (blossoms)', () => {
    // Triangle 0-1-2 relié à 3, lui-même relié à 4 et 5 relié à 0 : couplage parfait de taille 3
    const edges: [number, number][] = [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [0, 5]];
    const adjacency: number[][] = Array.from({ length: 6 }, () => []);
    edges.forEach(([a, b]) => {
      adjacency[a].push(b);
      adjacency[b].push(a);
    });

    const match = maxCardinalityMatching(6, adjacency);

    expect(match.every((m) => m !== -1)).toBe(true);
  });
});
