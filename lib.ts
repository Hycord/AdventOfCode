// Small helpers for solutions. Import with: import { lines, ints, grid } from "../../../lib";

/** Split into lines. */
export const lines = (s: string) => s.split("\n");

/** Split into columns */
export const column = (s: string) => s.split(",");

/** Split into blank-line-separated blocks. */
export const blocks = (s: string) => s.split(/\n\s*\n/);

/** Every integer in a string, including negatives. */
export const ints = (s: string) => (s.match(/-?\d+/g) ?? []).map(Number);

/** Character grid: grid[y][x]. */
export const grid = (s: string) => lines(s).map((l) => [...l]);

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const product = (xs: number[]) => xs.reduce((a, b) => a * b, 1);

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** Positive modulo. */
export const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Orthogonal directions as [dx, dy]: up, right, down, left. */
export const DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
export const DIRS8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]] as const;

/** Map keyed by "x,y". */
export const key = (x: number, y: number) => `${x},${y}`;

export function memo<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const cache = new Map<string, R>();
  return (...args) => {
    const k = JSON.stringify(args);
    if (!cache.has(k)) cache.set(k, fn(...args));
    return cache.get(k)!;
  };
}
